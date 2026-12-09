import {
  BODY_ZONES,
  type ActiveTrainingLevel,
  type BodyCheckIn,
  type BodyZone,
  type Exercise,
  type PostSessionFeeling,
  type TrainingLevel,
  type WorkoutSessionLog,
} from '../types/domain'
import {
  computeSessionAverageRpe,
  parseSessionIntensityNotes,
} from './sessionIntensity'
import {
  shiftCalendarDay,
  toCalendarDayInTimeZone,
} from './timeZoneDay'
import { summarizeTrafficLight } from './trafficLight'

export const LEVEL3_HARD_MIN_HOURS = 48
export const LEVEL3_OPTIMAL_HOURS = 72
export const LEVEL3_MAX_PER_7_DAYS = 3
export const CONSECUTIVE_ACTIVE_DAYS_LIMIT = 6

export const FATIGUE_EXTEND_72H_THRESHOLD = 45
export const FATIGUE_MODERATE_THRESHOLD = 55
export const FATIGUE_BLOCK_LEVEL3_THRESHOLD = 60
export const FATIGUE_FORCE_LEVEL1_THRESHOLD = 70

export const RECENCY_WEIGHTS = {
  under24h: 0.72,
  under48h: 0.6,
  upTo72h: 0.5,
} as const

export const REP_THRESHOLDS_BY_LEVEL: Readonly<
  Record<ActiveTrainingLevel, { low: number; high: number }>
> = {
  1: { low: 15, high: 40 },
  2: { low: 25, high: 60 },
  3: { low: 20, high: 50 },
}

const MS_PER_HOUR = 3_600_000
const HOURS_PER_WEEK = 168

const RECOVERY_MODIFIER_BY_FEELING: Readonly<Record<PostSessionFeeling, number>> = {
  depleted: 22,
  fatigued: 14,
  steady: 0,
  energized: -3,
  vital_elastic: -6,
}

export type Level3WindowStatus =
  | 'available'
  | 'blocked_by_hibernation'
  | 'blocked_by_traffic_light'
  | 'blocked_under_48h'
  | 'extended_to_72h_by_fatigue'
  | 'extended_to_72h_by_readiness'
  | 'blocked_weekly_cap'
  | 'blocked_by_fatigue'
  | 'blocked_by_readiness'

export interface CumulativeFatigueSummary {
  /** Puntuación determinista acotada [0..100] sobre sesiones activas de las últimas 72 h */
  score: number
  /** Suma ponderada por recencyWeight y redondeada de la carga sistémica */
  systemic_load: number
  /** Suma ponderada por recencyWeight y redondeada de la carga mecánica/excéntrica */
  eccentric_impact_load: number
  /** Suma ponderada por recencyWeight y redondeada del ajuste por intensidad real (RPE y repeticiones opcionales; 0 si no constan) */
  real_intensity_load: number
  /** Suma ponderada por recencyWeight y redondeada del modificador de recuperación (sensación y descompresión) */
  recovery_modifier: number
  /** Carga residual por zona corporal en las últimas 48 h, acotada a [0..6] por zona */
  zone_residual_load: Record<BodyZone, number>
  /** Motivos legibles en español que explican el agotamiento o descarga detectados */
  factors: string[]
}

export interface BiologicalRhythmInput {
  /** Subconjunto mínimo del check-in; permite evaluación reactiva en UI antes de persistir BodyCheckIn */
  check_in: Pick<BodyCheckIn, 'sleep_quality' | 'perceived_energy' | 'zones_status'>
  recent_sessions: readonly WorkoutSessionLog[]
  catalog: readonly Exercise[]
  /** Marca temporal ISO 8601 inyectada por el llamador para determinismo absoluto */
  now_iso: string
  /** Zona horaria IANA opcional para agrupar días activos consecutivos (respaldo determinista UTC) */
  time_zone?: string | null
}

export interface BiologicalRhythmEvaluation {
  recommended_level: TrainingLevel
  max_allowed_level: TrainingLevel
  /** Invariante: level3_window_status === 'available' si y solo si max_allowed_level === 3 */
  level3_window_status: Level3WindowStatus
  /** Horas exactas (float sin redondear: (nowMs - lastL3Ms) / 3_600_000) desde la última sesión Nivel 3; null si no existe */
  hours_since_last_level3: number | null
  /** Horas restantes hasta desbloqueo temporal de Nivel 3 (48 h si <48 h; 72 h si extendida en 48–72 h; null fuera de ventana temporal) */
  hours_remaining_for_level3: number | null
  level3_sessions_last_7_days: number
  consecutive_active_days: number
  cumulative_fatigue: CumulativeFatigueSummary
  /** Explicación principal en español orientada al usuario */
  biological_reason: string
  /** Códigos máquina estables de reglas disparadas */
  triggered_rules: string[]
}

interface TimedSession {
  session: WorkoutSessionLog
  ms: number
}

function parseNowMs(nowIso: string): number {
  const ms = Date.parse(nowIso)
  if (Number.isNaN(ms)) {
    throw new RangeError(`Marca temporal ISO inválida: "${nowIso}".`)
  }
  return ms
}

export function toUtcCalendarDay(iso: string): string {
  const ms = parseNowMs(iso)
  return new Date(ms).toISOString().slice(0, 10)
}

function getSortedValidSessions(
  recentSessions: readonly WorkoutSessionLog[],
  nowMs: number,
): TimedSession[] {
  const valid: TimedSession[] = []
  for (const session of recentSessions) {
    const ms = Date.parse(session.date)
    if (!Number.isNaN(ms) && ms <= nowMs) {
      valid.push({ session, ms })
    }
  }

  valid.sort((a, b) => {
    const timeDiff = b.ms - a.ms
    if (timeDiff !== 0) {
      return timeDiff
    }
    return b.session.id.localeCompare(a.session.id)
  })

  return valid
}

function createZeroZoneResidualMap(): Record<BodyZone, number> {
  return {
    neck: 0,
    shoulders: 0,
    elbows: 0,
    wrists: 0,
    lower_back: 0,
    hips: 0,
    knees: 0,
    ankles: 0,
    posterior_chain: 0,
    core: 0,
  }
}

export function countConsecutiveActiveDays(
  recentSessions: readonly WorkoutSessionLog[],
  nowIso: string,
  timeZone?: string | null,
): number {
  const nowMs = parseNowMs(nowIso)
  const todayDay = toCalendarDayInTimeZone(nowIso, timeZone)
  const activeDays = new Set<string>()

  for (const session of recentSessions) {
    if (session.level_executed < 1) {
      continue
    }
    const ms = Date.parse(session.date)
    if (!Number.isNaN(ms) && ms <= nowMs) {
      activeDays.add(toCalendarDayInTimeZone(session.date, timeZone))
    }
  }

  let offsetDays = activeDays.has(todayDay) ? 0 : 1
  let streak = 0

  while (true) {
    const probeDay = shiftCalendarDay(todayDay, -offsetDays)
    if (!activeDays.has(probeDay)) {
      break
    }
    streak += 1
    offsetDays += 1
  }

  return streak
}

export function computeCumulativeFatigue(
  recentSessions: readonly WorkoutSessionLog[],
  catalogById: ReadonlyMap<string, Exercise>,
  nowIso: string,
): CumulativeFatigueSummary {
  const nowMs = parseNowMs(nowIso)
  const sortedValid = getSortedValidSessions(recentSessions, nowMs)
  const zone_residual_load = createZeroZoneResidualMap()
  const factors: string[] = []

  let weightedTotal = 0
  let weightedSystemic = 0
  let weightedEccentric = 0
  let weightedRealIntensity = 0
  let weightedRecovery = 0

  for (const { session, ms } of sortedValid) {
    if (session.level_executed === 0) {
      continue
    }

    const hoursAgo = (nowMs - ms) / MS_PER_HOUR
    if (hoursAgo < 0 || hoursAgo >= LEVEL3_OPTIMAL_HOURS) {
      continue
    }

    const recencyWeight =
      hoursAgo < 24
        ? RECENCY_WEIGHTS.under24h
        : hoursAgo < 48
          ? RECENCY_WEIGHTS.under48h
          : RECENCY_WEIGHTS.upTo72h

    const mainBlocks = session.blocks.filter((b) => b.phase === 'main_event')
    const effectiveBlocks =
      mainBlocks.length > 0 ? mainBlocks : session.blocks

    const mainEventSec = effectiveBlocks.reduce(
      (sum, block) =>
        sum + Math.max(0, block.actual_duration_sec ?? block.planned_duration_sec),
      0,
    )
    const mainMin = mainEventSec / 60

    let sessionSystemic: number
    if (session.level_executed === 1) {
      sessionSystemic = 4 + Math.min(6, mainMin * 0.8)
    } else if (session.level_executed === 2) {
      sessionSystemic = 22 + Math.min(16, mainMin * 1.4)
    } else {
      sessionSystemic = 40 + Math.min(18, mainMin * 1.4)
    }

    let rawEccentric = 0
    for (const block of effectiveBlocks) {
      const exercise = catalogById.get(block.exercise_id)
      if (exercise) {
        for (const zone of BODY_ZONES) {
          if (exercise.involved_zones[zone] === 3) {
            rawEccentric += 4
          }
        }
      }
      if (block.stopping_criterion === 'velocity_drop') {
        rawEccentric += 6
      } else if (block.stopping_criterion === 'elastic_freshness') {
        rawEccentric += 5
      }
    }
    const sessionEccentric = Math.min(30, rawEccentric)

    let rpeAdj = 0
    const avgRpe = computeSessionAverageRpe(session.blocks)
    const roundedRpe = avgRpe !== null ? Math.round(avgRpe) : null
    if (roundedRpe !== null) {
      if (roundedRpe >= 8) {
        rpeAdj = (roundedRpe - 7) * 7
      } else if (roundedRpe <= 5) {
        rpeAdj = -5
      }
    }

    let repsAdj = 0
    const { main_event_reps: mainEventReps } = parseSessionIntensityNotes(
      session.notes,
    )
    const repThresholds = REP_THRESHOLDS_BY_LEVEL[session.level_executed]
    if (mainEventReps !== null) {
      if (mainEventReps >= repThresholds.high) {
        repsAdj = Math.min(
          18,
          10 + Math.round(((mainEventReps - repThresholds.high) / 10) * 3),
        )
      } else if (mainEventReps <= repThresholds.low) {
        repsAdj = -6
      }
    }

    const sessionRealIntensity = Math.max(-11, Math.min(39, rpeAdj + repsAdj))

    const feelingMod = RECOVERY_MODIFIER_BY_FEELING[session.post_session_feeling]
    const decompressionMod = session.completed_decompression ? 0 : 12
    const sessionRecovery = feelingMod + decompressionMod

    const sessionTotal = Math.max(
      0,
      sessionSystemic + sessionEccentric + sessionRealIntensity + sessionRecovery,
    )

    weightedTotal += sessionTotal * recencyWeight
    weightedSystemic += sessionSystemic * recencyWeight
    weightedEccentric += sessionEccentric * recencyWeight
    weightedRealIntensity += sessionRealIntensity * recencyWeight
    weightedRecovery += sessionRecovery * recencyWeight

    const roundedHours = Math.max(1, Math.round(hoursAgo))
    if (mainEventReps !== null && mainEventReps >= repThresholds.high) {
      factors.push(
        `Alto volumen acumulado (${mainEventReps} rep.) en sesión Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    }
    if (roundedRpe !== null && roundedRpe >= 8) {
      factors.push(
        `Esfuerzo percibido alto (RPE ${roundedRpe}) en sesión Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    }
    if (session.post_session_feeling === 'depleted') {
      factors.push(
        `Salida agotada en sesión Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    } else if (session.post_session_feeling === 'fatigued') {
      factors.push(
        `Fatiga post-sesión registrada en Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    }
    if (!session.completed_decompression) {
      factors.push(
        `Sin Descompresión Felina completada en sesión Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    }
    if (sessionEccentric >= 20) {
      factors.push(
        `Alta demanda excéntrica/velocidad en sesión Nivel ${session.level_executed} hace ${roundedHours} h.`,
      )
    }

    if (hoursAgo < LEVEL3_HARD_MIN_HOURS) {
      const zoneWeight = hoursAgo < 24 ? 1.0 : 0.6
      for (const block of mainBlocks) {
        const exercise = catalogById.get(block.exercise_id)
        if (!exercise) {
          continue
        }
        for (const zone of BODY_ZONES) {
          const impact = exercise.involved_zones[zone]
          if (impact >= 2) {
            zone_residual_load[zone] = Math.min(
              6,
              zone_residual_load[zone] + impact * zoneWeight,
            )
          }
        }
      }
    }
  }

  const score = Math.max(0, Math.min(100, Math.round(weightedTotal)))

  return {
    score,
    systemic_load: Math.round(weightedSystemic),
    eccentric_impact_load: Math.round(weightedEccentric),
    real_intensity_load: Math.round(weightedRealIntensity),
    recovery_modifier: Math.round(weightedRecovery),
    zone_residual_load,
    factors,
  }
}

function buildBiologicalReason(params: {
  maxAllowedLevel: TrainingLevel
  windowStatus: Level3WindowStatus
  triggeredRules: readonly string[]
  hoursSinceLastL3: number | null
  hoursRemainingL3: number | null
  consecutiveDays: number
  redCount: number
  orangeCount: number
  fatigueScore: number
  level3Last7Days: number
}): string {
  const {
    maxAllowedLevel,
    windowStatus,
    triggeredRules,
    hoursSinceLastL3,
    hoursRemainingL3,
    consecutiveDays,
    redCount,
    orangeCount,
    fatigueScore,
    level3Last7Days,
  } = params

  if (maxAllowedLevel === 0) {
    if (triggeredRules.includes('consecutive_6_days')) {
      return `Hibernación obligatoria (Nivel 0): acumulas ${consecutiveDays} días consecutivos activos. El sistema nervioso central y el tejido conectivo necesitan reposo total hoy.`
    }
    if (triggeredRules.includes('red_zones_massive')) {
      return `Hibernación obligatoria (Nivel 0): has marcado ${redCount} zonas en Rojo (dolor agudo/lesión). Se prescribe descanso total sin carga.`
    }
    if (triggeredRules.includes('red_zones_plus_fatigue')) {
      return `Hibernación obligatoria (Nivel 0): combinas ${redCount} zonas en Rojo con sueño bajo o fatiga acumulada (${fatigueScore}/100). Prioriza recuperación total hoy.`
    }
    return 'Hibernación obligatoria (Nivel 0): sueño crítico combinado con energía muy baja. Hoy el mayor estímulo biológico es descansar.'
  }

  switch (windowStatus) {
    case 'available':
      return 'Ritmo biológico en verde: ventana de recuperación despejada, sueño/energía óptimos y sin frenos articulares. Nivel 3 ("La Caza") disponible en bloque único.'
    case 'blocked_by_traffic_light':
      if (redCount >= 3) {
        return `Nivel 1 recomendado: ${redCount} zonas en Rojo bloquean cualquier carga sobre esas articulaciones. Sesión suave sin impacto en zonas afectadas.`
      }
      if (redCount >= 1) {
        return `Nivel 2 máximo: ${redCount} zona${redCount > 1 ? 's' : ''} en Rojo bloquea "La Caza" y exige impacto cero en las áreas lesionadas.`
      }
      return `Nivel 1 recomendado: ${orangeCount} zonas en Naranja requieren descarga, movilidad suave y flushing en lugar de alta intensidad.`
    case 'blocked_under_48h': {
      const elapsed = hoursSinceLastL3 !== null ? Math.floor(hoursSinceLastL3) : 0
      const remaining = hoursRemainingL3 ?? 48
      return `Nivel ${maxAllowedLevel} recomendado: tu última sesión de "La Caza" fue hace ${elapsed} h (separación mínima obligatoria 48 h; restan ~${remaining} h para completar la ventana base de recuperación de SNC y tendones).`
    }
    case 'extended_to_72h_by_fatigue': {
      const elapsed = hoursSinceLastL3 !== null ? Math.floor(hoursSinceLastL3) : 48
      const remaining = hoursRemainingL3 ?? 24
      return `Nivel ${maxAllowedLevel} recomendado: pasaron ${elapsed} h desde "La Caza", pero la fatiga acumulada (${fatigueScore}/100) o salida agotada extiende la ventana de recuperación a 72 h (restan ~${remaining} h).`
    }
    case 'extended_to_72h_by_readiness': {
      const elapsed = hoursSinceLastL3 !== null ? Math.floor(hoursSinceLastL3) : 48
      const remaining = hoursRemainingL3 ?? 24
      return `Nivel ${maxAllowedLevel} recomendado: pasaron ${elapsed} h desde "La Caza", pero sueño/energía subóptimos o zonas en Naranja extienden el margen de seguridad a 72 h (restan ~${remaining} h).`
    }
    case 'blocked_weekly_cap':
      return `Nivel ${maxAllowedLevel} recomendado: ya completaste ${level3Last7Days} sesiones de "La Caza" en los últimos 7 días (límite biológico semanal).`
    case 'blocked_by_fatigue':
      return `Nivel ${maxAllowedLevel} recomendado: la fatiga sistémica acumulada (${fatigueScore}/100) o el agotamiento reciente desaconsejan alta intensidad hoy.`
    case 'blocked_by_readiness':
      return `Nivel ${maxAllowedLevel} recomendado: tu nivel actual de sueño y energía sugiere estimular sin aniquilar hoy y reservar "La Caza" para un día fresco.`
    case 'blocked_by_hibernation':
      return 'Hibernación obligatoria (Nivel 0): prioriza descanso total hoy.'
  }
}

export function evaluateBiologicalRhythm(
  input: BiologicalRhythmInput,
): BiologicalRhythmEvaluation {
  const nowMs = parseNowMs(input.now_iso)
  const catalogById = new Map<string, Exercise>(
    input.catalog.map((exercise) => [exercise.id, exercise]),
  )

  const trafficLight = summarizeTrafficLight(input.check_in.zones_status)
  const redCount = trafficLight.red_zones.length
  const orangeCount = trafficLight.orange_zones.length
  const sleep = input.check_in.sleep_quality
  const energy = input.check_in.perceived_energy

  const consecutive_active_days = countConsecutiveActiveDays(
    input.recent_sessions,
    input.now_iso,
    input.time_zone,
  )
  const cumulative_fatigue = computeCumulativeFatigue(
    input.recent_sessions,
    catalogById,
    input.now_iso,
  )

  const sortedValid = getSortedValidSessions(input.recent_sessions, nowMs)
  const lastActiveEntry = sortedValid.find(
    (entry) => entry.session.level_executed >= 1,
  )
  const lastLevel3Entry = sortedValid.find(
    (entry) => entry.session.level_executed === 3,
  )

  const hours_since_last_level3 =
    lastLevel3Entry !== undefined
      ? (nowMs - lastLevel3Entry.ms) / MS_PER_HOUR
      : null

  const level3_sessions_last_7_days = sortedValid.filter(
    (entry) =>
      entry.session.level_executed === 3 &&
      (nowMs - entry.ms) / MS_PER_HOUR < HOURS_PER_WEEK,
  ).length

  let maxAllowedLevel: TrainingLevel = 3
  const triggered_rules: string[] = []

  const applyCap = (cap: TrainingLevel, ruleCode: string): TrainingLevel => {
    if (!triggered_rules.includes(ruleCode)) {
      triggered_rules.push(ruleCode)
    }
    return cap < maxAllowedLevel ? cap : maxAllowedLevel
  }

  // 1. Frenos absolutos a Nivel 0 (Hibernación)
  if (consecutive_active_days >= CONSECUTIVE_ACTIVE_DAYS_LIMIT) {
    maxAllowedLevel = applyCap(0, 'consecutive_6_days')
  }

  const isCriticalSleepEnergy = sleep === 1 && energy <= 2
  if (isCriticalSleepEnergy) {
    maxAllowedLevel = applyCap(0, 'critical_sleep_energy')
  }

  const isMassiveRed = redCount >= 5
  const isRedPlusFatigue =
    !isMassiveRed &&
    redCount >= 3 &&
    (sleep <= 2 || cumulative_fatigue.score >= FATIGUE_MODERATE_THRESHOLD)

  if (isMassiveRed) {
    maxAllowedLevel = applyCap(0, 'red_zones_massive')
  } else if (isRedPlusFatigue) {
    maxAllowedLevel = applyCap(0, 'red_zones_plus_fatigue')
  }

  // 2. Frenos a Nivel 1 (Forrajeo y Suelo de Bebé)
  if (redCount >= 3 && !isMassiveRed && !isRedPlusFatigue) {
    maxAllowedLevel = applyCap(1, 'red_zones_3_or_more')
  }

  if (orangeCount >= 3) {
    maxAllowedLevel = applyCap(1, 'orange_zones_3_or_more')
  }

  const isLowSleepOrEnergyL1 =
    !isCriticalSleepEnergy &&
    (sleep === 1 || energy === 1 || (sleep <= 2 && energy <= 2))
  if (isLowSleepOrEnergyL1) {
    maxAllowedLevel = applyCap(1, 'low_sleep_or_energy_l1')
  }

  if (cumulative_fatigue.score >= FATIGUE_FORCE_LEVEL1_THRESHOLD) {
    maxAllowedLevel = applyCap(1, 'fatigue_force_l1')
  }

  const recentDepletedUnder24h =
    lastActiveEntry !== undefined &&
    (nowMs - lastActiveEntry.ms) / MS_PER_HOUR < 24 &&
    lastActiveEntry.session.post_session_feeling === 'depleted'
  if (recentDepletedUnder24h) {
    maxAllowedLevel = applyCap(1, 'recent_depleted_under_24h')
  }

  // 3. Frenos de Ventana 48–72 h, Fatiga, Semáforo y Preparación sobre Nivel 3
  if (redCount >= 1 && redCount < 3) {
    maxAllowedLevel = applyCap(2, 'red_zones_block_l3')
  }

  let extended72hByFatigue = false
  let extended72hByReadiness = false

  if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_HARD_MIN_HOURS
  ) {
    maxAllowedLevel = applyCap(2, 'l3_under_48h')
    // Dos `if` independientes para emitir ambos códigos si coinciden
    if (cumulative_fatigue.score >= FATIGUE_MODERATE_THRESHOLD) {
      maxAllowedLevel = applyCap(1, 'l3_under_48h_moderate_fatigue')
    }
    if (
      hours_since_last_level3 < 24 &&
      lastLevel3Entry !== undefined &&
      (lastLevel3Entry.session.post_session_feeling === 'fatigued' ||
        lastLevel3Entry.session.post_session_feeling === 'depleted')
    ) {
      maxAllowedLevel = applyCap(1, 'l3_under_24h_fatigued')
    }
  } else if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_OPTIMAL_HOURS
  ) {
    const failedByFatigue =
      cumulative_fatigue.score >= FATIGUE_EXTEND_72H_THRESHOLD ||
      lastLevel3Entry?.session.post_session_feeling === 'depleted'
    const failedByReadiness =
      sleep < 4 || energy < 4 || orangeCount > 0 || redCount > 0

    if (failedByFatigue) {
      extended72hByFatigue = true
      maxAllowedLevel = applyCap(
        cumulative_fatigue.score >= FATIGUE_FORCE_LEVEL1_THRESHOLD ? 1 : 2,
        'fatigue_extend_72h',
      )
    }
    if (failedByReadiness) {
      extended72hByReadiness = true
      maxAllowedLevel = applyCap(2, 'readiness_extend_72h')
    }
  }

  if (level3_sessions_last_7_days >= LEVEL3_MAX_PER_7_DAYS) {
    maxAllowedLevel = applyCap(2, 'l3_weekly_cap')
  }

  if (cumulative_fatigue.score >= FATIGUE_BLOCK_LEVEL3_THRESHOLD) {
    maxAllowedLevel = applyCap(2, 'fatigue_block_l3')
  }

  const isModerateSleepOrEnergyL2 =
    !isCriticalSleepEnergy &&
    !isLowSleepOrEnergyL1 &&
    (sleep === 2 || energy === 2)
  if (isModerateSleepOrEnergyL2) {
    maxAllowedLevel = applyCap(2, 'moderate_sleep_or_energy_l2')
  }

  // 4. Precedencia determinista de level3_window_status (invariante: 'available' <=> maxAllowedLevel === 3)
  let level3_window_status: Level3WindowStatus
  if (maxAllowedLevel === 0) {
    level3_window_status = 'blocked_by_hibernation'
  } else if (redCount >= 1 || orangeCount >= 3) {
    level3_window_status = 'blocked_by_traffic_light'
  } else if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_HARD_MIN_HOURS
  ) {
    level3_window_status = 'blocked_under_48h'
  } else if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_OPTIMAL_HOURS &&
    extended72hByFatigue
  ) {
    level3_window_status = 'extended_to_72h_by_fatigue'
  } else if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_OPTIMAL_HOURS &&
    extended72hByReadiness
  ) {
    level3_window_status = 'extended_to_72h_by_readiness'
  } else if (level3_sessions_last_7_days >= LEVEL3_MAX_PER_7_DAYS) {
    level3_window_status = 'blocked_weekly_cap'
  } else if (
    cumulative_fatigue.score >= FATIGUE_BLOCK_LEVEL3_THRESHOLD ||
    recentDepletedUnder24h
  ) {
    level3_window_status = 'blocked_by_fatigue'
  } else if (maxAllowedLevel < 3) {
    level3_window_status = 'blocked_by_readiness'
  } else {
    level3_window_status = 'available'
  }

  let hours_remaining_for_level3: number | null = null
  if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_HARD_MIN_HOURS
  ) {
    hours_remaining_for_level3 = Math.ceil(
      LEVEL3_HARD_MIN_HOURS - hours_since_last_level3,
    )
  } else if (
    hours_since_last_level3 !== null &&
    hours_since_last_level3 < LEVEL3_OPTIMAL_HOURS &&
    (extended72hByFatigue || extended72hByReadiness)
  ) {
    hours_remaining_for_level3 = Math.ceil(
      LEVEL3_OPTIMAL_HOURS - hours_since_last_level3,
    )
  }

  const biological_reason = buildBiologicalReason({
    maxAllowedLevel,
    windowStatus: level3_window_status,
    triggeredRules: triggered_rules,
    hoursSinceLastL3: hours_since_last_level3,
    hoursRemainingL3: hours_remaining_for_level3,
    consecutiveDays: consecutive_active_days,
    redCount,
    orangeCount,
    fatigueScore: cumulative_fatigue.score,
    level3Last7Days: level3_sessions_last_7_days,
  })

  return {
    recommended_level: maxAllowedLevel,
    max_allowed_level: maxAllowedLevel,
    level3_window_status,
    hours_since_last_level3,
    hours_remaining_for_level3,
    level3_sessions_last_7_days,
    consecutive_active_days,
    cumulative_fatigue,
    biological_reason,
    triggered_rules,
  }
}
