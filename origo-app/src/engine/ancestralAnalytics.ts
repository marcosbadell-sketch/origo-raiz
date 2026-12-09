import {
  BODY_ZONES,
  type BodyCheckIn,
  type BodyZone,
  type TrainingLevel,
  type WorkoutSessionLog,
  type ZoneStatus,
} from '../types/domain'
import {
  LEVEL3_HARD_MIN_HOURS,
  LEVEL3_OPTIMAL_HOURS,
} from './biologicalRhythm'
import {
  diffCalendarDays,
  parseStrictIsoMs,
  resolveEffectiveTimeZone,
  shiftCalendarDay,
  toCalendarDayInTimeZone,
} from './timeZoneDay'

const MS_PER_HOUR = 3_600_000

export const COMMON_IANA_TIME_ZONES: readonly {
  id: string
  label: string
}[] = [
  { id: 'Europe/Madrid', label: 'Europa / Madrid (CET/CEST)' },
  { id: 'Atlantic/Canary', label: 'Islas Canarias (WET/WEST)' },
  { id: 'Europe/London', label: 'Europa / Londres (GMT/BST)' },
  { id: 'Europe/Paris', label: 'Europa / París (CET/CEST)' },
  { id: 'America/Mexico_City', label: 'América / Ciudad de México' },
  { id: 'America/Bogota', label: 'América / Bogotá' },
  { id: 'America/Lima', label: 'América / Lima' },
  { id: 'America/Santiago', label: 'América / Santiago' },
  { id: 'America/Argentina/Buenos_Aires', label: 'América / Buenos Aires' },
  { id: 'America/New_York', label: 'América / Nueva York' },
  { id: 'America/Los_Angeles', label: 'América / Los Ángeles' },
  { id: 'UTC', label: 'UTC (Estándar universal)' },
]

export type CalendarRangeDays = 28 | 56 | 84
export type HeatmapWindowDays = 14 | 30 | 90 | 'all'
export type Level3RecoveryBand = 'none' | 'hard_48h' | 'optimal_72h'

export interface CalendarDayCell {
  /** Día calendario local YYYY-MM-DD */
  day: string
  /** Día de la semana ISO (1 = Lunes .. 7 = Domingo) */
  weekday_iso: 1 | 2 | 3 | 4 | 5 | 6 | 7
  is_today: boolean
  highest_level: TrainingLevel | null
  sessions: WorkoutSessionLog[]
  check_ins: BodyCheckIn[]
  max_zone_status: ZoneStatus | null
  /** Ventana de recuperación post-La Caza (48 h obligatoria / 48–72 h margen tendinoso) */
  l3_recovery_band: Level3RecoveryBand
  /** true = Acecho + Descompresión completos; false = incompletos en día activo; null = sin sesión activa */
  mobility_complete: boolean | null
}

export interface Level3SpacingSummary {
  total_l3_sessions: number
  pairs_evaluated: number
  respected_48h_count: number
  respected_72h_count: number
  compliance_48h_pct: number | null
  avg_hours_between_l3: number | null
}

export interface BiologicalCalendarReport {
  time_zone: string
  today_day: string
  start_day: string
  end_day: string
  range_days: CalendarRangeDays
  days: CalendarDayCell[]
  level_distribution: {
    level0: number
    level1: number
    level2: number
    level3: number
    total: number
  }
  level3_spacing: Level3SpacingSummary
}

export interface MobilityDecompressionStreak {
  time_zone: string
  /** Sesiones activas consecutivas con Fase 1 (stalking_dns) + Fase 3 (feline_decompression) completas; Nivel 0 no rompe racha */
  current_session_streak: number
  best_session_streak: number
  active_days_last_28d: number
  complete_days_last_28d: number
  active_sessions_last_28d: number
  complete_sessions_last_28d: number
  compliance_pct_last_28d: number | null
  last_session_complete: boolean | null
  last_complete_day: string | null
}

export interface ZoneHeatmapStats {
  zone: BodyZone
  total_check_ins: number
  green_count: number
  yellow_count: number
  orange_count: number
  red_count: number
  discomfort_count: number
  severe_count: number
  discomfort_pct: number
  severe_pct: number
  weighted_score: number
  /** Nivel visual normalizado 0..4 (0 = siempre Verde .. 4 = molestias severas muy frecuentes) */
  heat_level: 0 | 1 | 2 | 3 | 4
  max_status_seen: ZoneStatus
  last_affected_day: string | null
  trend: 'improving' | 'stable' | 'worsening'
}

export interface DiscomfortHeatmapReport {
  time_zone: string
  window_days: HeatmapWindowDays
  total_check_ins: number
  zones: Record<BodyZone, ZoneHeatmapStats>
  ranked_zones: ZoneHeatmapStats[]
  recurrent_alert_zones: BodyZone[]
}

function getIsoWeekday(calendarDay: string): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const year = Number(calendarDay.slice(0, 4))
  const month = Number(calendarDay.slice(5, 7))
  const day = Number(calendarDay.slice(8, 10))
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return (utcDay === 0 ? 7 : utcDay) as 1 | 2 | 3 | 4 | 5 | 6 | 7
}

export function isSessionMobilityDecompressionComplete(
  session: WorkoutSessionLog,
): boolean {
  if (session.level_executed < 1) {
    return false
  }
  if (!session.completed_decompression) {
    return false
  }
  const stalkingBlocks = session.blocks.filter((b) => b.phase === 'stalking_dns')
  if (stalkingBlocks.length === 0) {
    return false
  }
  const allStalkingCompleted = stalkingBlocks.every(
    (b) => b.completed !== false,
  )
  if (!allStalkingCompleted) {
    return false
  }
  const decompressionBlocks = session.blocks.filter(
    (b) => b.phase === 'feline_decompression',
  )
  if (
    decompressionBlocks.length > 0 &&
    !decompressionBlocks.some((b) => b.completed !== false)
  ) {
    return false
  }
  return true
}

export function buildBiologicalRhythmCalendar(input: {
  sessions: readonly WorkoutSessionLog[]
  check_ins: readonly BodyCheckIn[]
  now_iso: string
  time_zone?: string | null
  range_days?: CalendarRangeDays
}): BiologicalCalendarReport {
  const nowMs = parseStrictIsoMs(input.now_iso)
  const effectiveTz = resolveEffectiveTimeZone(input.time_zone)
  const rangeDays: CalendarRangeDays = input.range_days ?? 28
  const todayDay = toCalendarDayInTimeZone(input.now_iso, effectiveTz)
  const startDay = shiftCalendarDay(todayDay, -(rangeDays - 1))

  const validSessionsAsc: Array<{
    session: WorkoutSessionLog
    ms: number
    day: string
  }> = []
  for (const session of input.sessions) {
    const ms = Date.parse(session.date)
    if (Number.isNaN(ms) || ms > nowMs) {
      continue
    }
    validSessionsAsc.push({
      session,
      ms,
      day: toCalendarDayInTimeZone(session.date, effectiveTz),
    })
  }
  validSessionsAsc.sort((a, b) => {
    const diff = a.ms - b.ms
    if (diff !== 0) return diff
    return a.session.id.localeCompare(b.session.id)
  })

  const sessionsByDay = new Map<string, WorkoutSessionLog[]>()
  const l3Days = new Set<string>()
  for (const entry of validSessionsAsc) {
    const list = sessionsByDay.get(entry.day) ?? []
    list.push(entry.session)
    sessionsByDay.set(entry.day, list)
    if (entry.session.level_executed === 3) {
      l3Days.add(entry.day)
    }
  }

  const validCheckInsAsc: Array<{
    checkIn: BodyCheckIn
    ms: number
    day: string
  }> = []
  for (const ci of input.check_ins) {
    const ms = Date.parse(ci.date)
    if (Number.isNaN(ms) || ms > nowMs) {
      continue
    }
    validCheckInsAsc.push({
      checkIn: ci,
      ms,
      day: toCalendarDayInTimeZone(ci.date, effectiveTz),
    })
  }
  validCheckInsAsc.sort((a, b) => {
    const diff = a.ms - b.ms
    if (diff !== 0) return diff
    return a.checkIn.id.localeCompare(b.checkIn.id)
  })

  const checkInsByDay = new Map<string, BodyCheckIn[]>()
  for (const entry of validCheckInsAsc) {
    const list = checkInsByDay.get(entry.day) ?? []
    list.push(entry.checkIn)
    checkInsByDay.set(entry.day, list)
  }

  // Bandas de recuperación 48–72 h post-La Caza:
  // D+1 (~24 h): bloqueo obligatorio < 48 h ('hard_48h')
  // D+2 (~48 h): margen de seguridad 48–72 h ('optimal_72h')
  // D+3 (>= 72 h): ventana despejada ('none')
  const recoveryBandByDay = new Map<string, Level3RecoveryBand>()
  for (const l3Day of l3Days) {
    const plus1 = shiftCalendarDay(l3Day, 1)
    const plus2 = shiftCalendarDay(l3Day, 2)

    recoveryBandByDay.set(plus1, 'hard_48h')
    if (recoveryBandByDay.get(plus2) !== 'hard_48h') {
      recoveryBandByDay.set(plus2, 'optimal_72h')
    }
  }

  const days: CalendarDayCell[] = []
  const distribution = { level0: 0, level1: 0, level2: 0, level3: 0, total: 0 }

  for (let offset = 0; offset < rangeDays; offset += 1) {
    const day = shiftCalendarDay(startDay, offset)
    const daySessions = sessionsByDay.get(day) ?? []
    const dayCheckIns = checkInsByDay.get(day) ?? []

    let highestLevel: TrainingLevel | null = null
    for (const s of daySessions) {
      distribution.total += 1
      if (s.level_executed === 0) distribution.level0 += 1
      else if (s.level_executed === 1) distribution.level1 += 1
      else if (s.level_executed === 2) distribution.level2 += 1
      else distribution.level3 += 1

      if (highestLevel === null || s.level_executed > highestLevel) {
        highestLevel = s.level_executed
      }
    }

    let maxZoneStatus: ZoneStatus | null = null
    for (const ci of dayCheckIns) {
      for (const zone of BODY_ZONES) {
        const st = ci.zones_status[zone]
        if (maxZoneStatus === null || st > maxZoneStatus) {
          maxZoneStatus = st
        }
      }
    }

    const activeDaySessions = daySessions.filter((s) => s.level_executed >= 1)
    let mobilityComplete: boolean | null = null
    if (activeDaySessions.length > 0) {
      mobilityComplete = activeDaySessions.every(
        isSessionMobilityDecompressionComplete,
      )
    }

    days.push({
      day,
      weekday_iso: getIsoWeekday(day),
      is_today: day === todayDay,
      highest_level: highestLevel,
      sessions: daySessions,
      check_ins: dayCheckIns,
      max_zone_status: maxZoneStatus,
      l3_recovery_band:
        highestLevel === 3
          ? 'none'
          : (recoveryBandByDay.get(day) ?? 'none'),
      mobility_complete: mobilityComplete,
    })
  }

  // Estadísticas de separación real 48–72 h entre sesiones Nivel 3 (La Caza) en el rango seleccionado
  const l3InRange = validSessionsAsc.filter(
    (entry) =>
      entry.session.level_executed === 3 &&
      diffCalendarDays(startDay, entry.day) >= 0 &&
      diffCalendarDays(entry.day, todayDay) >= 0,
  )

  let pairsEvaluated = 0
  let respected48h = 0
  let respected72h = 0
  let totalGapHours = 0

  for (let i = 1; i < l3InRange.length; i += 1) {
    const gapHours = (l3InRange[i].ms - l3InRange[i - 1].ms) / MS_PER_HOUR
    pairsEvaluated += 1
    totalGapHours += gapHours
    if (gapHours >= LEVEL3_HARD_MIN_HOURS) {
      respected48h += 1
    }
    if (gapHours >= LEVEL3_OPTIMAL_HOURS) {
      respected72h += 1
    }
  }

  const level3Spacing: Level3SpacingSummary = {
    total_l3_sessions: l3InRange.length,
    pairs_evaluated: pairsEvaluated,
    respected_48h_count: respected48h,
    respected_72h_count: respected72h,
    compliance_48h_pct:
      pairsEvaluated > 0
        ? Math.round((respected48h / pairsEvaluated) * 100)
        : null,
    avg_hours_between_l3:
      pairsEvaluated > 0 ? Math.round(totalGapHours / pairsEvaluated) : null,
  }

  return {
    time_zone: effectiveTz,
    today_day: todayDay,
    start_day: startDay,
    end_day: todayDay,
    range_days: rangeDays,
    days,
    level_distribution: distribution,
    level3_spacing: level3Spacing,
  }
}

export function computeMobilityDecompressionStreak(input: {
  sessions: readonly WorkoutSessionLog[]
  now_iso: string
  time_zone?: string | null
}): MobilityDecompressionStreak {
  const nowMs = parseStrictIsoMs(input.now_iso)
  const effectiveTz = resolveEffectiveTimeZone(input.time_zone)
  const todayDay = toCalendarDayInTimeZone(input.now_iso, effectiveTz)
  const start28d = shiftCalendarDay(todayDay, -27)

  const activeAsc: Array<{
    session: WorkoutSessionLog
    ms: number
    day: string
    complete: boolean
  }> = []

  for (const session of input.sessions) {
    // Nivel 0 (Hibernación) es descanso biológico y nunca rompe la racha
    if (session.level_executed < 1) {
      continue
    }
    const ms = Date.parse(session.date)
    if (Number.isNaN(ms) || ms > nowMs) {
      continue
    }
    activeAsc.push({
      session,
      ms,
      day: toCalendarDayInTimeZone(session.date, effectiveTz),
      complete: isSessionMobilityDecompressionComplete(session),
    })
  }

  activeAsc.sort((a, b) => {
    const diff = a.ms - b.ms
    if (diff !== 0) return diff
    return a.session.id.localeCompare(b.session.id)
  })

  let bestStreak = 0
  let running = 0
  let lastCompleteDay: string | null = null

  const activeDays28 = new Set<string>()
  const completeDays28 = new Set<string>()
  let activeSessions28 = 0
  let completeSessions28 = 0

  for (const entry of activeAsc) {
    if (entry.complete) {
      running += 1
      if (running > bestStreak) {
        bestStreak = running
      }
      lastCompleteDay = entry.day
    } else {
      running = 0
    }

    if (
      diffCalendarDays(start28d, entry.day) >= 0 &&
      diffCalendarDays(entry.day, todayDay) >= 0
    ) {
      activeSessions28 += 1
      activeDays28.add(entry.day)
      if (entry.complete) {
        completeSessions28 += 1
        completeDays28.add(entry.day)
      }
    }
  }

  const lastEntry = activeAsc[activeAsc.length - 1]
  return {
    time_zone: effectiveTz,
    current_session_streak: running,
    best_session_streak: bestStreak,
    active_days_last_28d: activeDays28.size,
    complete_days_last_28d: completeDays28.size,
    active_sessions_last_28d: activeSessions28,
    complete_sessions_last_28d: completeSessions28,
    compliance_pct_last_28d:
      activeSessions28 > 0
        ? Math.round((completeSessions28 / activeSessions28) * 100)
        : null,
    last_session_complete: lastEntry ? lastEntry.complete : null,
    last_complete_day: lastCompleteDay,
  }
}

export function buildDiscomfortHeatmap(input: {
  check_ins: readonly BodyCheckIn[]
  now_iso: string
  window_days?: HeatmapWindowDays
  time_zone?: string | null
}): DiscomfortHeatmapReport {
  const nowMs = parseStrictIsoMs(input.now_iso)
  const effectiveTz = resolveEffectiveTimeZone(input.time_zone)
  const windowDays: HeatmapWindowDays = input.window_days ?? 30
  const todayDay = toCalendarDayInTimeZone(input.now_iso, effectiveTz)
  const startDay =
    windowDays === 'all' ? null : shiftCalendarDay(todayDay, -(windowDays - 1))

  const validAsc: Array<{ checkIn: BodyCheckIn; ms: number; day: string }> = []
  for (const checkIn of input.check_ins) {
    const ms = Date.parse(checkIn.date)
    if (Number.isNaN(ms) || ms > nowMs) {
      continue
    }
    const day = toCalendarDayInTimeZone(checkIn.date, effectiveTz)
    if (startDay !== null && diffCalendarDays(startDay, day) < 0) {
      continue
    }
    validAsc.push({
      checkIn,
      ms,
      day,
    })
  }

  validAsc.sort((a, b) => {
    const diff = a.ms - b.ms
    if (diff !== 0) return diff
    return a.checkIn.id.localeCompare(b.checkIn.id)
  })

  const total = validAsc.length
  const splitIdx = Math.floor(total / 2)
  const zones = {} as Record<BodyZone, ZoneHeatmapStats>

  for (const zone of BODY_ZONES) {
    let green = 0
    let yellow = 0
    let orange = 0
    let red = 0
    let maxStatus: ZoneStatus = 0
    let lastAffectedDay: string | null = null

    let earlierStatusSum = 0
    let recentStatusSum = 0

    validAsc.forEach(({ checkIn, day }, idx) => {
      const status = checkIn.zones_status[zone]
      if (status === 0) green += 1
      else if (status === 1) yellow += 1
      else if (status === 2) orange += 1
      else red += 1

      if (status > maxStatus) {
        maxStatus = status
      }
      if (status >= 1) {
        lastAffectedDay = day
      }

      if (idx < splitIdx) {
        earlierStatusSum += status
      } else {
        recentStatusSum += status
      }
    })

    const discomfortCount = yellow + orange + red
    const severeCount = orange + red
    const discomfortPct = total > 0 ? Math.round((discomfortCount / total) * 100) : 0
    const severePct = total > 0 ? Math.round((severeCount / total) * 100) : 0
    const weightedScore = yellow * 1 + orange * 3 + red * 6
    const avgWeighted = total > 0 ? weightedScore / total : 0

    let heatLevel: 0 | 1 | 2 | 3 | 4 = 0
    if (discomfortCount === 0) {
      heatLevel = 0
    } else if (red >= 2 || avgWeighted >= 2.6 || severePct >= 50) {
      heatLevel = 4
    } else if (red >= 1 || orange >= 2 || avgWeighted >= 1.4 || severePct >= 25) {
      heatLevel = 3
    } else if (orange >= 1 || discomfortPct >= 35 || avgWeighted >= 0.6) {
      heatLevel = 2
    } else {
      heatLevel = 1
    }

    let trend: 'improving' | 'stable' | 'worsening' = 'stable'
    if (total >= 4 && splitIdx > 0 && total - splitIdx > 0) {
      const earlierAvg = earlierStatusSum / splitIdx
      const recentAvg = recentStatusSum / (total - splitIdx)
      if (recentAvg - earlierAvg >= 0.35) {
        trend = 'worsening'
      } else if (earlierAvg - recentAvg >= 0.35) {
        trend = 'improving'
      }
    }

    zones[zone] = {
      zone,
      total_check_ins: total,
      green_count: green,
      yellow_count: yellow,
      orange_count: orange,
      red_count: red,
      discomfort_count: discomfortCount,
      severe_count: severeCount,
      discomfort_pct: discomfortPct,
      severe_pct: severePct,
      weighted_score: weightedScore,
      heat_level: heatLevel,
      max_status_seen: maxStatus,
      last_affected_day: lastAffectedDay,
      trend,
    }
  }

  const rankedZones = [...BODY_ZONES]
    .map((zone) => zones[zone])
    .sort((a, b) => {
      if (b.weighted_score !== a.weighted_score) {
        return b.weighted_score - a.weighted_score
      }
      if (b.severe_count !== a.severe_count) {
        return b.severe_count - a.severe_count
      }
      return BODY_ZONES.indexOf(a.zone) - BODY_ZONES.indexOf(b.zone)
    })

  const recurrentAlertZones = rankedZones
    .filter((z) => z.severe_count >= 2 || z.heat_level >= 3)
    .map((z) => z.zone)

  return {
    time_zone: effectiveTz,
    window_days: windowDays,
    total_check_ins: total,
    zones,
    ranked_zones: rankedZones,
    recurrent_alert_zones: recurrentAlertZones,
  }
}
