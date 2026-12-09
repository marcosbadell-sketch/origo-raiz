import {
  BODY_ZONES,
  type ActiveTrainingLevel,
  type BodyCheckIn,
  type BodyZone,
  type Exercise,
  type SessionPhase,
  type StoppingCriterion,
  type WorkoutBlock,
  type WorkoutSessionLog,
} from '../types/domain'
import {
  evaluateFitnessTestHistory,
  type FitnessTestEntry,
} from './fitnessTest'
import {
  computeSessionAverageRpe,
  isValidRetestPreset,
  parseSessionBlockReps,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRetestMarker,
  parseSessionRunQuality,
  type RetestPreset,
  type RunEffortQuality,
} from './sessionIntensity'
import { parseStrictIsoMs } from './timeZoneDay'
import {
  ELASTIC_LOWER_BODY_ZONES,
  type ExerciseSafetyCheck,
} from './trafficLight'

const MS_PER_DAY = 86_400_000

/** Techos defensivos alineados con huntTimer.ts (OQ1 — Etapa 4) */
export const MAX_CALIBRATED_DURATION_BY_CRITERION: Readonly<
  Record<StoppingCriterion, number>
> = {
  elastic_freshness: 45,
  velocity_drop: 120,
  technical_limit: 150,
  breath_flow: 180,
}

export const MIN_CALIBRATED_BLOCK_SEC = 15
export const SHORT_SPRINT_BASE_THRESHOLD_SEC = 45
export const SHORT_SPRINT_MAX_CALIBRATED_SEC = 60

export const MULTIPLIER_BOUNDS_BY_CRITERION: Readonly<
  Record<StoppingCriterion, { min: number; max: number }>
> = {
  elastic_freshness: { min: 0.7, max: 1.15 },
  velocity_drop: { min: 0.7, max: 1.15 },
  technical_limit: { min: 0.7, max: 1.25 },
  breath_flow: { min: 0.75, max: 1.25 },
}

export const WEEKLY_IMPACT_MIN_STEP = 1.1
export const WEEKLY_IMPACT_MAX_STEP = 1.15
export const WEEKLY_IMPACT_MAINTENANCE_CEILING = 1.05
export const WEEKLY_IMPACT_DELOAD_CEILING = 0.9

export const CALIBRATION_WINDOW_DAYS = 28
export const CALIBRATION_MAX_SESSIONS = 12
export const CHECKIN_JOINT_BRAKE_DAYS = 7
export const RETEST_DEFAULT_SESSIONS = 2

export const RETEST_PRESET_FACTORS: Readonly<Record<RetestPreset, number>> = {
  neutral: 1.0,
  gentle_return: 0.85,
  controlled_step_up: 1.1,
}

export interface CalibrationBaselineConfig {
  /** Marca ISO 8601 a partir de la cual se construye la línea base activa sin borrar historial */
  baseline_started_at: string | null
  preset: RetestPreset
  /** Factor inicial acotado (neutral=1.0, gentle_return=0.85, controlled_step_up=1.10) */
  manual_factor: number
  /** Sesiones activas restantes en la ventana de retesteo (0..2) */
  retest_remaining_sessions: number
  reason: string | null
}

export type ImpactConsolidationStatus =
  | 'initial_ramp'
  | 'progressing'
  | 'maintaining'
  | 'deloading'

export type CalibrationStatus =
  | 'baseline_neutral'
  | 'retest_active'
  | 'progressing'
  | 'maintaining'
  | 'deloading'

export interface ImpactBudgetSummary {
  status: ImpactConsolidationStatus
  current_7d_impact_sec: number
  previous_7d_impact_sec: number
  weekly_impact_ceiling_sec: number | null
  remaining_weekly_impact_budget_sec: number | null
  allowed_weekly_step_pct: number
  consolidation_ready: boolean
  blockers: string[]
}

export interface CalibrationSignals {
  avg_main_adherence_ratio: number | null
  avg_rpe: number | null
  recent_negative_feelings: number
  recent_vital_feelings: number
  avg_run_quality_score: number | null
  avg_pace_drops: number | null
  reps_trend_pct: number | null
  lower_body_joint_brake_active: boolean
  any_joint_brake_active: boolean
}

export interface ProgressiveCalibrationSummary {
  status: CalibrationStatus
  active_sessions_analyzed: number
  baseline_started_at: string | null
  retest_active: boolean
  retest_preset: RetestPreset | null
  retest_remaining_sessions: number
  days_since_last_active: number | null
  detraining_damping_applied: boolean
  multipliers_by_criterion: Record<StoppingCriterion, number>
  impact_budget: ImpactBudgetSummary
  signals: CalibrationSignals
  explanation: string
  reasons: string[]
  /** Resumen opcional de modulación aportada por el último Test de Estado Físico */
  fitness_test_summary?: string | null
}

export interface ProgressiveCalibrationInput {
  recent_sessions: readonly WorkoutSessionLog[]
  recent_check_ins: readonly BodyCheckIn[]
  catalog: readonly Exercise[]
  now_iso: string
  baseline_config?: CalibrationBaselineConfig | null
  cumulative_fatigue_score?: number
  /** Historial opcional de Tests de Estado Físico para calibrar dureza de forma acotada */
  fitness_tests?: readonly FitnessTestEntry[]
}

export interface CalibratedDurationParams {
  exercise: Exercise
  level: ActiveTrainingLevel
  phase: SessionPhase
  safety: ExerciseSafetyCheck
  baseDurationSec: number
  calibration: ProgressiveCalibrationSummary
  remainingImpactBudgetSec: number | null
}

export interface CalibratedDurationOutcome {
  duration_sec: number
  delta_sec: number
  impact_budget_capped: boolean
  impact_consumed_sec: number
  note: string | null
}

const RUN_QUALITY_NUMERIC: Readonly<Record<RunEffortQuality, number>> = {
  sharp: 3,
  moderate_drop: 2,
  heavy_drop: 1,
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100
}

function clampMultiplier(
  criterion: StoppingCriterion,
  value: number,
): number {
  const bounds = MULTIPLIER_BOUNDS_BY_CRITERION[criterion]
  return roundToTwoDecimals(Math.min(bounds.max, Math.max(bounds.min, value)))
}

export function createBaselineConfigFromPreset(
  preset: RetestPreset,
  nowIso: string,
  reason: string | null = null,
): CalibrationBaselineConfig {
  parseStrictIsoMs(nowIso)
  return {
    baseline_started_at: nowIso,
    preset,
    manual_factor: RETEST_PRESET_FACTORS[preset],
    retest_remaining_sessions: RETEST_DEFAULT_SESSIONS,
    reason: reason?.trim() ? reason.trim().slice(0, 160) : null,
  }
}

export function isHighImpactExercise(exercise: Exercise): boolean {
  return (
    exercise.stopping_criterion === 'elastic_freshness' ||
    exercise.origin === 'ancestral_elastic' ||
    ((exercise.involved_zones.knees === 3 ||
      exercise.involved_zones.ankles === 3) &&
      (exercise.stopping_criterion === 'velocity_drop' ||
        exercise.primary_pattern === 'locomotion' ||
        exercise.primary_pattern === 'squat'))
  )
}

export function isHighImpactBlock(
  block: Pick<WorkoutBlock, 'phase' | 'stopping_criterion' | 'exercise_id'>,
  exercise: Exercise | undefined,
): boolean {
  if (block.stopping_criterion === 'elastic_freshness') {
    return true
  }
  if (!exercise) {
    return false
  }
  if (exercise.origin === 'ancestral_elastic') {
    return true
  }
  return block.phase === 'main_event' && isHighImpactExercise(exercise)
}

function computeSessionMainAdherence(session: WorkoutSessionLog): number | null {
  let planned = 0
  let actual = 0
  for (const block of session.blocks) {
    if (block.phase !== 'main_event') {
      continue
    }
    planned += Math.max(0, block.planned_duration_sec)
    if (block.completed === false) {
      continue
    }
    actual += Math.max(0, block.actual_duration_sec ?? block.planned_duration_sec)
  }
  if (planned <= 0) {
    return null
  }
  return Math.min(1.1, actual / planned)
}

function computeSessionImpactSeconds(
  session: WorkoutSessionLog,
  catalogById: ReadonlyMap<string, Exercise>,
): number {
  let totalSec = 0
  for (const block of session.blocks) {
    if (block.completed === false) {
      continue
    }
    const exercise = catalogById.get(block.exercise_id)
    if (!isHighImpactBlock(block, exercise)) {
      continue
    }
    totalSec += Math.max(
      0,
      block.actual_duration_sec ?? block.planned_duration_sec,
    )
  }
  return Math.round(totalSec)
}

function computeRepsTrendPct(
  chronologicalAsc: readonly WorkoutSessionLog[],
): number | null {
  if (chronologicalAsc.length < 2) {
    return null
  }

  const splitIndex = Math.floor(chronologicalAsc.length / 2)
  const earlier = chronologicalAsc.slice(0, splitIndex)
  const recent = chronologicalAsc.slice(splitIndex)

  // Prioridad: ejercicios comunes en block_reps
  const earlierByEx = new Map<string, number[]>()
  const recentByEx = new Map<string, number[]>()

  for (const s of earlier) {
    const reps = parseSessionBlockReps(s.notes)
    for (const [id, count] of Object.entries(reps)) {
      const list = earlierByEx.get(id) ?? []
      list.push(count)
      earlierByEx.set(id, list)
    }
  }
  for (const s of recent) {
    const reps = parseSessionBlockReps(s.notes)
    for (const [id, count] of Object.entries(reps)) {
      const list = recentByEx.get(id) ?? []
      list.push(count)
      recentByEx.set(id, list)
    }
  }

  let earlierMatchedSum = 0
  let recentMatchedSum = 0
  let matchedCount = 0
  for (const [id, recentList] of recentByEx.entries()) {
    const earlierList = earlierByEx.get(id)
    if (!earlierList || earlierList.length === 0) {
      continue
    }
    const avgEarlier =
      earlierList.reduce((sum, n) => sum + n, 0) / earlierList.length
    const avgRecent =
      recentList.reduce((sum, n) => sum + n, 0) / recentList.length
    earlierMatchedSum += avgEarlier
    recentMatchedSum += avgRecent
    matchedCount += 1
  }

  if (matchedCount > 0 && earlierMatchedSum > 0) {
    return Math.round(
      ((recentMatchedSum - earlierMatchedSum) / earlierMatchedSum) * 100,
    )
  }

  // Respaldo: main_event_reps acumulados
  const earlierTotals = earlier
    .map((s) => parseSessionIntensityNotes(s.notes).main_event_reps)
    .filter((n): n is number => n !== null)
  const recentTotals = recent
    .map((s) => parseSessionIntensityNotes(s.notes).main_event_reps)
    .filter((n): n is number => n !== null)

  if (earlierTotals.length > 0 && recentTotals.length > 0) {
    const avgEarlier =
      earlierTotals.reduce((sum, n) => sum + n, 0) / earlierTotals.length
    const avgRecent =
      recentTotals.reduce((sum, n) => sum + n, 0) / recentTotals.length
    if (avgEarlier > 0) {
      return Math.round(((avgRecent - avgEarlier) / avgEarlier) * 100)
    }
  }

  return null
}

function summarizeJointBrakes(
  checkIns: readonly BodyCheckIn[],
  nowMs: number,
): { lowerBodyBrake: boolean; anyBrake: boolean; affectedZones: BodyZone[] } {
  const cutoffMs = nowMs - CHECKIN_JOINT_BRAKE_DAYS * MS_PER_DAY
  const lowerSet = new Set<BodyZone>(ELASTIC_LOWER_BODY_ZONES)
  const affected = new Set<BodyZone>()
  let lowerBodyBrake = false
  let anyBrake = false

  for (const ci of checkIns) {
    const ms = Date.parse(ci.date)
    if (Number.isNaN(ms) || ms > nowMs || ms < cutoffMs) {
      continue
    }
    for (const zone of BODY_ZONES) {
      const status = ci.zones_status[zone]
      if (status >= 2) {
        anyBrake = true
        affected.add(zone)
        if (lowerSet.has(zone)) {
          lowerBodyBrake = true
        }
      }
    }
  }

  return {
    lowerBodyBrake,
    anyBrake,
    affectedZones: [...affected],
  }
}

export function evaluateProgressiveCalibration(
  input: ProgressiveCalibrationInput,
): ProgressiveCalibrationSummary {
  const nowMs = parseStrictIsoMs(input.now_iso)
  const catalogById = new Map<string, Exercise>(
    input.catalog.map((exercise) => [exercise.id, exercise]),
  )
  const fatigueScore = input.cumulative_fatigue_score ?? 0

  const validActiveDesc: Array<{ session: WorkoutSessionLog; ms: number }> = []
  for (const session of input.recent_sessions) {
    if (session.level_executed < 1) {
      continue
    }
    const ms = Date.parse(session.date)
    if (!Number.isNaN(ms) && ms <= nowMs) {
      validActiveDesc.push({ session, ms })
    }
  }

  validActiveDesc.sort((a, b) => {
    const diff = b.ms - a.ms
    if (diff !== 0) {
      return diff
    }
    return b.session.id.localeCompare(a.session.id)
  })

  // Determinar punto de anclaje de línea base (prioridad config explícita; respaldo marcador [origo:retest])
  let baselineStartedAt: string | null = null
  let baselineStartMs: number | null = null
  let effectivePreset: RetestPreset | null = null
  let manualFactor = 1.0
  let retestRemaining = 0

  if (input.baseline_config) {
    const rawStart = input.baseline_config.baseline_started_at
    if (rawStart !== null) {
      const parsedStart = Date.parse(rawStart)
      if (!Number.isNaN(parsedStart) && parsedStart <= nowMs) {
        baselineStartedAt = rawStart
        baselineStartMs = parsedStart
      }
    }
    if (isValidRetestPreset(input.baseline_config.preset)) {
      effectivePreset = input.baseline_config.preset
    }
    if (
      typeof input.baseline_config.manual_factor === 'number' &&
      Number.isFinite(input.baseline_config.manual_factor)
    ) {
      manualFactor = Math.min(
        1.15,
        Math.max(0.75, input.baseline_config.manual_factor),
      )
    }
    if (
      Number.isInteger(input.baseline_config.retest_remaining_sessions) &&
      input.baseline_config.retest_remaining_sessions > 0
    ) {
      retestRemaining = Math.min(
        RETEST_DEFAULT_SESSIONS,
        input.baseline_config.retest_remaining_sessions,
      )
    }
  } else {
    const latestRetestEntry = validActiveDesc.find(
      ({ session }) => parseSessionRetestMarker(session.notes) !== null,
    )
    if (latestRetestEntry) {
      baselineStartedAt = latestRetestEntry.session.date
      baselineStartMs = latestRetestEntry.ms
      effectivePreset = parseSessionRetestMarker(
        latestRetestEntry.session.notes,
      )
    }
  }

  // Sesiones dentro de la ventana de calibración activa
  const windowCutoffMs = nowMs - CALIBRATION_WINDOW_DAYS * MS_PER_DAY
  const activeCutoffMs =
    baselineStartMs !== null
      ? Math.max(windowCutoffMs, baselineStartMs)
      : windowCutoffMs

  const calibrationEntriesDesc = validActiveDesc
    .filter(({ ms }) => ms >= activeCutoffMs)
    .slice(0, CALIBRATION_MAX_SESSIONS)

  const calibrationSessionsAsc = [...calibrationEntriesDesc]
    .reverse()
    .map((entry) => entry.session)

  // Impacto semanal siempre auditado sobre historial real (protección tendinosa nunca ciega al retest)
  const sevenDaysAgoMs = nowMs - 7 * MS_PER_DAY
  const fourteenDaysAgoMs = nowMs - 14 * MS_PER_DAY
  let current7dImpactSec = 0
  let previous7dImpactSec = 0

  for (const { session, ms } of validActiveDesc) {
    if (ms > sevenDaysAgoMs && ms <= nowMs) {
      current7dImpactSec += computeSessionImpactSeconds(session, catalogById)
    } else if (ms > fourteenDaysAgoMs && ms <= sevenDaysAgoMs) {
      previous7dImpactSec += computeSessionImpactSeconds(session, catalogById)
    }
  }

  const jointBrakes = summarizeJointBrakes(input.recent_check_ins, nowMs)
  const latestAnyActive = validActiveDesc[0]
  const daysSinceLastActive =
    latestAnyActive !== undefined
      ? Math.round(((nowMs - latestAnyActive.ms) / MS_PER_DAY) * 10) / 10
      : null

  // Señales de la ventana activa
  const adherenceValues = calibrationSessionsAsc
    .map(computeSessionMainAdherence)
    .filter((v): v is number => v !== null)
  const avgMainAdherence =
    adherenceValues.length > 0
      ? roundToTwoDecimals(
          adherenceValues.reduce((sum, v) => sum + v, 0) /
            adherenceValues.length,
        )
      : null

  const rpeValues = calibrationSessionsAsc
    .map((s) => computeSessionAverageRpe(s.blocks))
    .filter((v): v is number => v !== null)
  const avgRpe =
    rpeValues.length > 0
      ? Math.round(
          (rpeValues.reduce((sum, v) => sum + v, 0) / rpeValues.length) * 10,
        ) / 10
      : null

  const lastThreeSessions = calibrationEntriesDesc
    .slice(0, 3)
    .map((e) => e.session)
  const recentNegativeFeelings = lastThreeSessions.filter(
    (s) =>
      s.post_session_feeling === 'fatigued' ||
      s.post_session_feeling === 'depleted',
  ).length
  const latestIsDepleted =
    lastThreeSessions[0]?.post_session_feeling === 'depleted'
  const recentVitalFeelings = lastThreeSessions.filter(
    (s) =>
      s.post_session_feeling === 'vital_elastic' ||
      s.post_session_feeling === 'energized',
  ).length

  const runQualityScores: number[] = []
  const paceDropCounts: number[] = []
  for (const s of calibrationSessionsAsc) {
    const qualities = Object.values(parseSessionRunQuality(s.notes))
    if (qualities.length > 0) {
      runQualityScores.push(
        qualities.reduce((sum, q) => sum + RUN_QUALITY_NUMERIC[q], 0) /
          qualities.length,
      )
    }
    const drops = Object.values(parseSessionPaceDrops(s.notes))
    if (drops.length > 0) {
      paceDropCounts.push(drops.reduce((sum, n) => sum + n, 0))
    }
  }
  const avgRunQualityScore =
    runQualityScores.length > 0
      ? roundToTwoDecimals(
          runQualityScores.reduce((sum, v) => sum + v, 0) /
            runQualityScores.length,
        )
      : null
  const avgPaceDrops =
    paceDropCounts.length > 0
      ? Math.round(
          (paceDropCounts.reduce((sum, v) => sum + v, 0) /
            paceDropCounts.length) *
            10,
        ) / 10
      : null

  const repsTrendPct = computeRepsTrendPct(calibrationSessionsAsc)

  const signals: CalibrationSignals = {
    avg_main_adherence_ratio: avgMainAdherence,
    avg_rpe: avgRpe,
    recent_negative_feelings: recentNegativeFeelings,
    recent_vital_feelings: recentVitalFeelings,
    avg_run_quality_score: avgRunQualityScore,
    avg_pace_drops: avgPaceDrops,
    reps_trend_pct: repsTrendPct,
    lower_body_joint_brake_active: jointBrakes.lowerBodyBrake,
    any_joint_brake_active: jointBrakes.anyBrake,
  }

  // Evaluar puerta de consolidación para impactos (+10–15 % semanal)
  const impactBlockers: string[] = []
  if (calibrationSessionsAsc.length < 2) {
    impactBlockers.push('Faltan al menos 2 sesiones activas en la línea base.')
  }
  if (avgMainAdherence !== null && avgMainAdherence < 0.85) {
    impactBlockers.push(
      `Adherencia en Evento Principal (${Math.round(avgMainAdherence * 100)} %) por debajo del 85 %.`,
    )
  }
  if (recentNegativeFeelings > 0) {
    impactBlockers.push(
      'Sensación reciente de fatiga o agotamiento post-sesión.',
    )
  }
  if (avgRunQualityScore !== null && avgRunQualityScore < 2.2) {
    impactBlockers.push('Caída de calidad o velocidad en carrera reciente.')
  }
  if (avgPaceDrops !== null && avgPaceDrops > 1) {
    impactBlockers.push('Cortes de ritmo elevados en bloques de carrera.')
  }
  if (jointBrakes.lowerBodyBrake) {
    impactBlockers.push(
      'Freno articular reciente (Naranja/Rojo) en tren inferior o lumbar.',
    )
  }
  if (fatigueScore >= 45) {
    impactBlockers.push(`Fatiga acumulada 72 h elevada (${fatigueScore}/100).`)
  }
  if (daysSinceLastActive !== null && daysSinceLastActive > 14) {
    impactBlockers.push(
      `Pausa de ${Math.round(daysSinceLastActive)} días sin sesiones activas.`,
    )
  }

  const impactConsolidationReady = impactBlockers.length === 0
  const hasFatigueOrBrakeDeload =
    latestIsDepleted ||
    recentNegativeFeelings >= 2 ||
    (avgMainAdherence !== null && avgMainAdherence < 0.72) ||
    (avgRpe !== null && avgRpe >= 9) ||
    (avgRunQualityScore !== null && avgRunQualityScore < 1.5) ||
    fatigueScore >= 55

  let impactStatus: ImpactConsolidationStatus
  let weeklyImpactCeilingSec: number | null = null
  let allowedWeeklyStepPct = 0

  if (previous7dImpactSec === 0) {
    impactStatus = hasFatigueOrBrakeDeload ? 'deloading' : 'initial_ramp'
    allowedWeeklyStepPct = hasFatigueOrBrakeDeload ? -10 : 0
    weeklyImpactCeilingSec = null
  } else if (hasFatigueOrBrakeDeload || jointBrakes.lowerBodyBrake) {
    impactStatus = 'deloading'
    allowedWeeklyStepPct = -10
    weeklyImpactCeilingSec = Math.max(
      MIN_CALIBRATED_BLOCK_SEC,
      Math.round(previous7dImpactSec * WEEKLY_IMPACT_DELOAD_CEILING),
    )
  } else if (impactConsolidationReady) {
    impactStatus = 'progressing'
    const strongConsolidation =
      calibrationSessionsAsc.length >= 4 &&
      recentVitalFeelings >= 2 &&
      (avgRpe === null || avgRpe <= 7.0)
    const stepFactor = strongConsolidation
      ? WEEKLY_IMPACT_MAX_STEP
      : WEEKLY_IMPACT_MIN_STEP
    allowedWeeklyStepPct = Math.round((stepFactor - 1) * 100)
    weeklyImpactCeilingSec = Math.max(
      MIN_CALIBRATED_BLOCK_SEC,
      Math.round(previous7dImpactSec * stepFactor),
    )
  } else {
    impactStatus = 'maintaining'
    allowedWeeklyStepPct = 0
    weeklyImpactCeilingSec = Math.max(
      MIN_CALIBRATED_BLOCK_SEC,
      Math.round(previous7dImpactSec * WEEKLY_IMPACT_MAINTENANCE_CEILING),
    )
  }

  const remainingWeeklyImpactBudgetSec =
    weeklyImpactCeilingSec !== null
      ? Math.max(0, weeklyImpactCeilingSec - current7dImpactSec)
      : null

  const impactBudget: ImpactBudgetSummary = {
    status: impactStatus,
    current_7d_impact_sec: current7dImpactSec,
    previous_7d_impact_sec: previous7dImpactSec,
    weekly_impact_ceiling_sec: weeklyImpactCeilingSec,
    remaining_weekly_impact_budget_sec: remainingWeeklyImpactBudgetSec,
    allowed_weekly_step_pct: allowedWeeklyStepPct,
    consolidation_ready: impactConsolidationReady,
    blockers: impactBlockers,
  }

  // Cálculo de multiplicadores por criterio de parada
  const reasons: string[] = []
  let status: CalibrationStatus = 'baseline_neutral'
  let elasticMult = 1.0
  let velocityMult = 1.0
  let technicalMult = 1.0
  let breathMult = 1.0

  const isRetestWindowActive =
    retestRemaining > 0 && calibrationSessionsAsc.length < RETEST_DEFAULT_SESSIONS

  if (isRetestWindowActive) {
    status = 'retest_active'
    if (effectivePreset === 'gentle_return') {
      elasticMult = manualFactor
      velocityMult = manualFactor
      technicalMult = manualFactor
      breathMult = Math.max(0.85, manualFactor)
      reasons.push(
        `Retesteo en modo Retorno suave (${Math.round(manualFactor * 100)} %): reconstruyendo base sin borrar historial.`,
      )
    } else if (effectivePreset === 'controlled_step_up') {
      // OQ2: +10 % solo en technical_limit y breath_flow, nunca en elastic_freshness ni velocity_drop
      const safeStepUp =
        hasFatigueOrBrakeDeload || jointBrakes.anyBrake || fatigueScore >= 45
          ? 1.0
          : Math.min(1.1, Math.max(1.0, manualFactor))
      elasticMult = 1.0
      velocityMult = 1.0
      technicalMult = safeStepUp
      breathMult = safeStepUp
      reasons.push(
        safeStepUp > 1.0
          ? 'Retesteo con ajuste al alza controlado (+10 % solo en control técnico y flujo; frescura tendinosa y neural protegidas).'
          : 'Ajuste al alza retenido temporalmente por fatiga o freno articular activo.',
      )
    } else {
      reasons.push(
        `Retesteo en Base neutra (100 %): quedan ${retestRemaining} sesión${retestRemaining === 1 ? '' : 'es'} de referencia.`,
      )
    }
  } else if (calibrationSessionsAsc.length < 2) {
    status = 'baseline_neutral'
    reasons.push(
      'Línea base neutra (100 %): se requieren al menos 2 sesiones activas comparables para ajustar duraciones automáticamente.',
    )
  } else if (hasFatigueOrBrakeDeload) {
    status = 'deloading'
    const deepDeload =
      latestIsDepleted ||
      recentNegativeFeelings >= 2 ||
      (avgMainAdherence !== null && avgMainAdherence < 0.65)
    const factor = deepDeload ? 0.85 : 0.9
    elasticMult = factor
    velocityMult = factor
    technicalMult = factor
    breathMult = deepDeload ? 0.9 : 0.95
    if (latestIsDepleted || recentNegativeFeelings >= 2) {
      reasons.push(
        `Descarga protectora (${Math.round((factor - 1) * 100)} %): acumulación de sesiones fatigadas o agotadas.`,
      )
    }
    if (avgMainAdherence !== null && avgMainAdherence < 0.72) {
      reasons.push(
        `Ajuste a la baja por adherencia real en Evento Principal (${Math.round(avgMainAdherence * 100)} %).`,
      )
    }
    if (avgRpe !== null && avgRpe >= 9) {
      reasons.push(`Descarga por RPE medio muy alto (${avgRpe}/10).`)
    }
    if (avgRunQualityScore !== null && avgRunQualityScore < 1.5) {
      reasons.push('Descarga por caída acusada de velocidad/técnica en carrera.')
    }
  } else {
    // Evaluar consolidación general
    const generalConsolidated =
      (avgMainAdherence === null || avgMainAdherence >= 0.85) &&
      recentNegativeFeelings === 0 &&
      (avgRpe === null || avgRpe <= 7.8) &&
      !jointBrakes.anyBrake &&
      fatigueScore < 45

    if (generalConsolidated) {
      status = 'progressing'
      const sessionSpanDays =
        calibrationEntriesDesc.length >= 2
          ? (calibrationEntriesDesc[0].ms -
              calibrationEntriesDesc[calibrationEntriesDesc.length - 1].ms) /
            MS_PER_DAY
          : 0
      const strongSignals =
        recentVitalFeelings >= 2 ||
        (repsTrendPct !== null && repsTrendPct >= 5) ||
        (avgRpe !== null && avgRpe <= 6.8)

      // technical_limit y breath_flow progresan orgánicamente hasta 1.25x tras consolidación sostenida
      if (calibrationSessionsAsc.length >= 6 && sessionSpanDays >= 14 && strongSignals) {
        technicalMult = 1.2
        breathMult = 1.2
      } else if (calibrationSessionsAsc.length >= 4 && strongSignals) {
        technicalMult = 1.15
        breathMult = 1.15
      } else {
        technicalMult = 1.1
        breathMult = 1.1
      }

      // velocity_drop solo escala de forma muy acotada si la calidad de carrera/velocidad es limpia
      const cleanSpeedQuality =
        (avgRunQualityScore === null || avgRunQualityScore >= 2.5) &&
        (avgPaceDrops === null || avgPaceDrops <= 0.5)
      velocityMult = cleanSpeedQuality
        ? strongSignals && calibrationSessionsAsc.length >= 4
          ? 1.12
          : 1.08
        : 1.0

      // elastic_freshness solo progresa +10–15 % si pasa la puerta tendinosa
      if (impactConsolidationReady) {
        elasticMult =
          calibrationSessionsAsc.length >= 4 && strongSignals ? 1.15 : 1.1
      } else {
        elasticMult = 1.0
      }

      reasons.push(
        `Consolidación verificada (${calibrationSessionsAsc.length} sesiones con adherencia ${Math.round((avgMainAdherence ?? 1) * 100)} % sin signos de sobrecarga).`,
      )
      if (impactConsolidationReady) {
        reasons.push(
          `Progresión tendinosa acotada (+${Math.round((elasticMult - 1) * 100)} % en impactos, respetando techo de frescura).`,
        )
      }
    } else {
      status = 'maintaining'
      reasons.push(
        'Mantenimiento estable (100 %): consolidando el volumen actual antes de progresar.',
      )
      if (jointBrakes.anyBrake) {
        reasons.push(
          'Progresión pausada por frenos articulares recientes en check-ins.',
        )
      }
    }
  }

  // Atenuación automática por inactividad prolongada (nunca prescribir picos tras un parón)
  let detrainingDampingApplied = false
  if (daysSinceLastActive !== null && daysSinceLastActive > 21) {
    detrainingDampingApplied = true
    elasticMult = Math.min(elasticMult, 0.9)
    velocityMult = Math.min(velocityMult, 0.9)
    technicalMult = Math.min(technicalMult, 0.9)
    breathMult = Math.min(breathMult, 0.95)
    if (status === 'progressing' || status === 'maintaining') {
      status = 'deloading'
    }
    reasons.push(
      `Retorno tras ${Math.round(daysSinceLastActive)} días sin entrenar: tiempos atenuados para reactivar tendones con seguridad.`,
    )
  } else if (daysSinceLastActive !== null && daysSinceLastActive > 14) {
    detrainingDampingApplied = true
    elasticMult = Math.min(elasticMult, 1.0)
    velocityMult = Math.min(velocityMult, 1.0)
    technicalMult = Math.min(technicalMult, 1.0)
    breathMult = Math.min(breathMult, 1.0)
    if (status === 'progressing') {
      status = 'maintaining'
    }
    reasons.push(
      `Pausa de ${Math.round(daysSinceLastActive)} días: progresión contenida a 100 % hasta retomar continuidad.`,
    )
  }

  // Modulación acotada opcional desde el Test de Estado Físico (fuerza, velocidad, cardio)
  const fitnessEval = evaluateFitnessTestHistory(
    input.fitness_tests ?? [],
    input.now_iso,
  )
  let fitnessTestSummary: string | null = fitnessEval.calibration_impact.summary

  if (fitnessEval.calibration_impact.applied && !isRetestWindowActive) {
    const fitMults = fitnessEval.calibration_impact.multipliers
    const canScaleUpFromTest =
      !hasFatigueOrBrakeDeload &&
      !jointBrakes.anyBrake &&
      fatigueScore < 45 &&
      !detrainingDampingApplied

    const applyFitFactor = (base: number, factor: number): number => {
      if (factor < 1) {
        return base * factor
      }
      if (factor > 1 && canScaleUpFromTest) {
        return base * factor
      }
      return base
    }

    elasticMult = applyFitFactor(elasticMult, fitMults.elastic_freshness)
    velocityMult = applyFitFactor(velocityMult, fitMults.velocity_drop)
    technicalMult = applyFitFactor(technicalMult, fitMults.technical_limit)
    breathMult = applyFitFactor(breathMult, fitMults.breath_flow)

    if (status === 'baseline_neutral') {
      if (technicalMult < 0.99 || velocityMult < 0.99) {
        status = 'deloading'
      } else if (technicalMult > 1.01 || velocityMult > 1.01) {
        status = 'progressing'
      }
    }
    if (fitnessTestSummary !== null) {
      reasons.push(fitnessTestSummary)
    }
  } else if (isRetestWindowActive && fitnessEval.calibration_impact.applied) {
    fitnessTestSummary =
      'Test físico registrado en segundo plano mientras dura tu ventana de retesteo manual.'
  }

  const multipliers_by_criterion: Record<StoppingCriterion, number> = {
    elastic_freshness: clampMultiplier('elastic_freshness', elasticMult),
    velocity_drop: clampMultiplier('velocity_drop', velocityMult),
    technical_limit: clampMultiplier('technical_limit', technicalMult),
    breath_flow: clampMultiplier('breath_flow', breathMult),
  }

  let explanation: string
  switch (status) {
    case 'retest_active':
      explanation =
        'Línea base en retesteo activo: las duraciones se calibran desde tu punto de partida elegido conservando todo tu historial.'
      break
    case 'progressing':
      explanation =
        'Progresión orgánica activa: tu adherencia y recuperación permiten avanzar de forma acotada respetando la frescura tendinosa (+10–15 % máx. semanal en impactos).'
      break
    case 'deloading':
      explanation =
        'Descarga inteligente activa: se reducen duraciones e impactos para estimular sin aniquilar y proteger tendones y SNC.'
      break
    case 'maintaining':
      explanation =
        'Calibración estable: mantenemos la carga actual hasta consolidar recuperación limpia y técnica sostenida.'
      break
    case 'baseline_neutral':
      explanation =
        'Calibración en base neutra (100 %): a partir de 2 sesiones activas comparables se ajustarán automáticamente duraciones e impactos.'
      break
  }

  return {
    status,
    active_sessions_analyzed: calibrationSessionsAsc.length,
    baseline_started_at: baselineStartedAt,
    retest_active: isRetestWindowActive,
    retest_preset: effectivePreset,
    retest_remaining_sessions: isRetestWindowActive ? retestRemaining : 0,
    days_since_last_active: daysSinceLastActive,
    detraining_damping_applied: detrainingDampingApplied,
    multipliers_by_criterion,
    impact_budget: impactBudget,
    signals,
    explanation,
    reasons,
    fitness_test_summary: fitnessTestSummary,
  }
}

export function applyProgressiveCalibrationToDuration(
  params: CalibratedDurationParams,
): CalibratedDurationOutcome {
  const {
    exercise,
    level,
    phase,
    safety,
    baseDurationSec,
    calibration,
    remainingImpactBudgetSec,
  } = params

  const criterion = exercise.stopping_criterion
  const rawMultiplier = calibration.multipliers_by_criterion[criterion]

  // Modulación por nivel y semáforo Amarillo (nunca escalar al alza sobre zonas en Amarillo ni en Nivel 1 de alto impacto)
  let effectiveMultiplier = rawMultiplier
  if (level === 1) {
    if (criterion === 'elastic_freshness' || criterion === 'velocity_drop') {
      effectiveMultiplier = Math.min(1.0, effectiveMultiplier)
    } else {
      effectiveMultiplier = Math.min(1.15, Math.max(0.8, effectiveMultiplier))
    }
  }
  if (
    phase === 'main_event' &&
    safety.yellow_affected_zones.length > 0 &&
    effectiveMultiplier > 1.0
  ) {
    effectiveMultiplier = 1.0
  }

  const maxCriterionSec =
    criterion === 'velocity_drop' &&
    exercise.default_duration_sec <= SHORT_SPRINT_BASE_THRESHOLD_SEC
      ? SHORT_SPRINT_MAX_CALIBRATED_SEC
      : MAX_CALIBRATED_DURATION_BY_CRITERION[criterion]

  let calibratedSec = Math.round(baseDurationSec * effectiveMultiplier)
  calibratedSec = Math.min(
    maxCriterionSec,
    Math.max(MIN_CALIBRATED_BLOCK_SEC, calibratedSec),
  )

  const blockIsImpact = isHighImpactBlock(
    {
      phase,
      stopping_criterion: criterion,
      exercise_id: exercise.id,
    },
    exercise,
  )

  let impactBudgetCapped = false
  if (blockIsImpact && remainingImpactBudgetSec !== null) {
    const allowedSec = Math.max(
      MIN_CALIBRATED_BLOCK_SEC,
      Math.round(remainingImpactBudgetSec),
    )
    if (calibratedSec > allowedSec) {
      calibratedSec = allowedSec
      impactBudgetCapped = true
    }
  }

  const deltaSec = calibratedSec - baseDurationSec
  let note: string | null = null
  if (impactBudgetCapped) {
    note = `Acotado a ${calibratedSec} s por progresión asimétrica de impactos (+15 % máx. semanal).`
  } else if (deltaSec !== 0) {
    const pct = Math.round((deltaSec / Math.max(1, baseDurationSec)) * 100)
    const sign = pct > 0 ? '+' : ''
    note = calibration.retest_active
      ? `Duración ajustada (${sign}${pct} %) por retesteo de línea base.`
      : deltaSec > 0
        ? `Duración calibrada (${sign}${pct} %) por consolidación progresiva.`
        : `Duración ajustada (${sign}${pct} %) para estimular sin sobrecargar.`
  }

  return {
    duration_sec: calibratedSec,
    delta_sec: deltaSec,
    impact_budget_capped: impactBudgetCapped,
    impact_consumed_sec: blockIsImpact ? calibratedSec : 0,
    note,
  }
}
