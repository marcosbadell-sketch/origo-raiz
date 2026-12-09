import { describe, expect, it } from 'vitest'
import { EXERCISES, getExerciseById } from '../data/exercises'
import type {
  BodyCheckIn,
  BodyZone,
  BodyZoneStatusMap,
  PostSessionFeeling,
  RpeScale,
  WorkoutSessionLog,
  ZoneStatus,
} from '../types/domain'
import { countConsecutiveActiveDays } from './biologicalRhythm'
import {
  applyProgressiveCalibrationToDuration,
  createBaselineConfigFromPreset,
  evaluateProgressiveCalibration,
  MAX_CALIBRATED_DURATION_BY_CRITERION,
  SHORT_SPRINT_MAX_CALIBRATED_SEC,
} from './progressiveCalibration'
import {
  encodeSessionIntensityNotes,
  parseSessionIntensityNotes,
  parseSessionRetestMarker,
  type RunEffortQuality,
} from './sessionIntensity'
import {
  diffCalendarDays,
  isValidIanaTimeZone,
  shiftCalendarDay,
  toCalendarDayInTimeZone,
} from './timeZoneDay'
import { evaluateExerciseSafety, summarizeTrafficLight } from './trafficLight'
import { generateDailySession } from './workoutGenerator'

const NOW_ISO = '2026-12-15T10:00:00.000Z'

function makeZones(
  overrides: Partial<Record<BodyZone, ZoneStatus>> = {},
): BodyZoneStatusMap {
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
    ...overrides,
  }
}

function makeCheckIn(
  id: string,
  date: string,
  zonesOverrides: Partial<Record<BodyZone, ZoneStatus>> = {},
): BodyCheckIn {
  return {
    id,
    date,
    sleep_quality: 5,
    perceived_energy: 5,
    zones_status: makeZones(zonesOverrides),
  }
}

function daysBefore(baseIso: string, days: number): string {
  return new Date(Date.parse(baseIso) - days * 86_400_000).toISOString()
}

function makeActiveSession(params: {
  id: string
  date: string
  level?: 1 | 2 | 3
  elasticActualSec?: number
  mainPlannedSec?: number
  mainActualSec?: number
  rpe?: RpeScale
  feeling?: PostSessionFeeling
  completedDecompression?: boolean
  blockReps?: Record<string, number>
  paceDrops?: Record<string, number>
  runQuality?: Record<string, RunEffortQuality>
  retestPreset?: 'neutral' | 'gentle_return' | 'controlled_step_up'
  userNotes?: string
}): WorkoutSessionLog {
  const {
    id,
    date,
    level = 2,
    elasticActualSec,
    mainPlannedSec = 90,
    mainActualSec = 90,
    rpe = 6,
    feeling = 'vital_elastic',
    completedDecompression = true,
    blockReps,
    paceDrops,
    runQuality,
    retestPreset,
    userNotes,
  } = params

  const blocks: WorkoutSessionLog['blocks'] = [
    {
      phase: 'stalking_dns',
      exercise_id: 'dns-quadruped-rocking',
      planned_duration_sec: 60,
      actual_duration_sec: 60,
      stopping_criterion: 'breath_flow',
      completed: true,
    },
  ]

  if (elasticActualSec !== undefined) {
    blocks.push({
      phase: 'main_event',
      exercise_id: 'elastic-adumu-jumps',
      planned_duration_sec: 35,
      actual_duration_sec: elasticActualSec,
      stopping_criterion: 'elastic_freshness',
      rpe,
      completed: true,
    })
  }

  blocks.push(
    {
      phase: 'main_event',
      exercise_id: 'leon-hindu-pushups',
      planned_duration_sec: mainPlannedSec,
      actual_duration_sec: mainActualSec,
      stopping_criterion: 'technical_limit',
      rpe,
      completed: true,
    },
    {
      phase: 'feline_decompression',
      exercise_id: 'feline-cat-cow',
      planned_duration_sec: 60,
      actual_duration_sec: completedDecompression ? 60 : 0,
      stopping_criterion: 'breath_flow',
      completed: completedDecompression,
    },
  )

  const notes = encodeSessionIntensityNotes(
    userNotes,
    null,
    blockReps ?? null,
    paceDrops ?? null,
    runQuality ?? null,
    retestPreset ?? null,
  )

  return {
    id,
    date,
    level_executed: level,
    blocks,
    completed_decompression: completedDecompression,
    post_session_feeling: feeling,
    ...(notes !== undefined ? { notes } : {}),
  }
}

describe('ORIGO (RAÍZ) — Hito 1 Etapa 4: Calibración Progresiva, Impactos (+10–15 %) y Zona Horaria', () => {
  it('mantiene línea base neutra (1.0×) con 0 o 1 sesión activa y garantiza compatibilidad total', () => {
    const empty = evaluateProgressiveCalibration({
      recent_sessions: [],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })
    expect(empty.status).toBe('baseline_neutral')
    expect(empty.multipliers_by_criterion).toEqual({
      elastic_freshness: 1,
      velocity_drop: 1,
      technical_limit: 1,
      breath_flow: 1,
    })
    expect(empty.impact_budget.weekly_impact_ceiling_sec).toBeNull()

    const oneSession = evaluateProgressiveCalibration({
      recent_sessions: [
        makeActiveSession({ id: 's-1', date: daysBefore(NOW_ISO, 3) }),
      ],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })
    expect(oneSession.status).toBe('baseline_neutral')
    expect(oneSession.multipliers_by_criterion.technical_limit).toBe(1)
  })

  it('progresa de forma acotada (+10–15 %) cuando existe consolidación real sin fatiga ni frenos articulares y respeta techos por criterio', () => {
    const consolidatedSessions: WorkoutSessionLog[] = [
      makeActiveSession({
        id: 'c-1',
        date: daysBefore(NOW_ISO, 12),
        elasticActualSec: 35,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeActiveSession({
        id: 'c-2',
        date: daysBefore(NOW_ISO, 9),
        elasticActualSec: 35,
        rpe: 6,
        feeling: 'energized',
        blockReps: { 'leon-hindu-pushups': 18 },
      }),
      makeActiveSession({
        id: 'c-3',
        date: daysBefore(NOW_ISO, 6),
        elasticActualSec: 35,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 20 },
      }),
      makeActiveSession({
        id: 'c-4',
        date: daysBefore(NOW_ISO, 3),
        elasticActualSec: 35,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 22 },
      }),
    ]

    const cal = evaluateProgressiveCalibration({
      recent_sessions: consolidatedSessions,
      recent_check_ins: [makeCheckIn('ci-green', daysBefore(NOW_ISO, 2))],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      cumulative_fatigue_score: 18,
    })

    expect(cal.status).toBe('progressing')
    expect(cal.impact_budget.status).toBe('progressing')
    expect(cal.impact_budget.consolidation_ready).toBe(true)
    expect(cal.impact_budget.previous_7d_impact_sec).toBe(70)
    expect(cal.impact_budget.current_7d_impact_sec).toBe(70)
    // Techo +15 % sobre 70 s = 81 s -> presupuesto restante 11 s
    expect(cal.impact_budget.weekly_impact_ceiling_sec).toBe(81)
    expect(cal.impact_budget.remaining_weekly_impact_budget_sec).toBe(11)
    expect(cal.multipliers_by_criterion.elastic_freshness).toBeGreaterThanOrEqual(
      1.1,
    )
    expect(cal.multipliers_by_criterion.elastic_freshness).toBeLessThanOrEqual(
      1.15,
    )
    expect(cal.multipliers_by_criterion.technical_limit).toBeGreaterThanOrEqual(
      1.1,
    )
    expect(cal.multipliers_by_criterion.technical_limit).toBeLessThanOrEqual(
      1.25,
    )

    // Verificar techos estrictos (OQ1): sprint nunca supera 45 s en elastic_freshness ni 60 s en sprint corto velocity_drop
    const greenTl = summarizeTrafficLight(makeZones())
    const sprint = getExerciseById('leon-predator-sprint')!
    const hillSprint = getExerciseById('equip-hill-predator-sprint')!
    const adumu = getExerciseById('elastic-adumu-jumps')!
    const pullups = getExerciseById('leon-pullups-passive-hang')!

    const sprintCal = applyProgressiveCalibrationToDuration({
      exercise: sprint,
      level: 3,
      phase: 'main_event',
      safety: evaluateExerciseSafety(sprint, greenTl, 3),
      baseDurationSec: 45,
      calibration: cal,
      remainingImpactBudgetSec: null,
    })
    expect(sprintCal.duration_sec).toBeLessThanOrEqual(
      MAX_CALIBRATED_DURATION_BY_CRITERION.elastic_freshness,
    )

    const hillCal = applyProgressiveCalibrationToDuration({
      exercise: hillSprint,
      level: 3,
      phase: 'main_event',
      safety: evaluateExerciseSafety(hillSprint, greenTl, 3),
      baseDurationSec: 55,
      calibration: cal,
      remainingImpactBudgetSec: null,
    })
    expect(hillCal.duration_sec).toBeLessThanOrEqual(
      SHORT_SPRINT_MAX_CALIBRATED_SEC,
    )

    // Adumu (35 s) sí progresa de forma acotada dentro de 45 s cuando hay presupuesto semanal
    const adumuCal = applyProgressiveCalibrationToDuration({
      exercise: adumu,
      level: 3,
      phase: 'main_event',
      safety: evaluateExerciseSafety(adumu, greenTl, 3),
      baseDurationSec: 35,
      calibration: cal,
      remainingImpactBudgetSec: 45,
    })
    expect(adumuCal.duration_sec).toBeGreaterThan(35)
    expect(adumuCal.duration_sec).toBeLessThanOrEqual(45)

    // technical_limit respetando 150 s (OQ1)
    const pullCal = applyProgressiveCalibrationToDuration({
      exercise: pullups,
      level: 3,
      phase: 'main_event',
      safety: evaluateExerciseSafety(pullups, greenTl, 3),
      baseDurationSec: 140,
      calibration: cal,
      remainingImpactBudgetSec: null,
    })
    expect(pullCal.duration_sec).toBeLessThanOrEqual(
      MAX_CALIBRATED_DURATION_BY_CRITERION.technical_limit,
    )
  })

  it('omite Slot 0 elástico en generateDailySession cuando el presupuesto semanal asimétrico de impactos (+15 %) está cubierto', () => {
    const sessions: WorkoutSessionLog[] = [
      // Semana previa: 40 s de impacto -> techo semanal +15 % = 46 s
      makeActiveSession({
        id: 'imp-prev',
        date: daysBefore(NOW_ISO, 10),
        elasticActualSec: 40,
      }),
      // Semana actual: ya acumuló 40 s -> quedan solo 6 s (< 15 s mínimo)
      makeActiveSession({
        id: 'imp-cur',
        date: daysBefore(NOW_ISO, 4),
        elasticActualSec: 40,
      }),
    ]

    const plan = generateDailySession({
      check_in: makeCheckIn('ci-now', NOW_ISO),
      recent_sessions: sessions,
      recent_check_ins: [makeCheckIn('ci-prev', daysBefore(NOW_ISO, 4))],
      available_equipment: ['none', 'pullup_bar'],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })

    expect(plan.effective_level).toBe(3)
    expect(
      plan.blocks.some((b) => b.stopping_criterion === 'elastic_freshness'),
    ).toBe(false)
    expect(
      plan.adaptations_summary.some((msg) =>
        msg.toLowerCase().includes('progresión asimétrica de impactos'),
      ),
    ).toBe(true)
  })

  it('frena impactos ante check-in Naranja/Rojo en tren inferior y descarga ante fatiga, baja adherencia o caída acusada en carrera', () => {
    const fatiguedSessions: WorkoutSessionLog[] = [
      makeActiveSession({
        id: 'f-1',
        date: daysBefore(NOW_ISO, 10),
        elasticActualSec: 35,
        mainPlannedSec: 90,
        mainActualSec: 55,
        rpe: 9,
        feeling: 'fatigued',
        runQuality: { 'leon-predator-sprint': 'heavy_drop' },
      }),
      makeActiveSession({
        id: 'f-2',
        date: daysBefore(NOW_ISO, 4),
        elasticActualSec: 20,
        mainPlannedSec: 90,
        mainActualSec: 50,
        rpe: 9,
        feeling: 'depleted',
        runQuality: { 'leon-predator-sprint': 'heavy_drop' },
      }),
    ]

    const cal = evaluateProgressiveCalibration({
      recent_sessions: fatiguedSessions,
      recent_check_ins: [
        makeCheckIn('ci-knee', daysBefore(NOW_ISO, 2), { knees: 2 }),
      ],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })

    expect(cal.status).toBe('deloading')
    expect(cal.impact_budget.status).toBe('deloading')
    expect(cal.impact_budget.consolidation_ready).toBe(false)
    expect(cal.signals.lower_body_joint_brake_active).toBe(true)
    expect(cal.multipliers_by_criterion.elastic_freshness).toBeLessThan(1)
    expect(cal.multipliers_by_criterion.velocity_drop).toBeLessThan(1)
    expect(cal.multipliers_by_criterion.technical_limit).toBeLessThan(1)
  })

  it('aplica atenuación por inactividad prolongada (> 14 d y > 21 d) para evitar picos tras un parón', () => {
    const oldConsolidated: WorkoutSessionLog[] = [
      makeActiveSession({ id: 'old-1', date: daysBefore(NOW_ISO, 27) }),
      makeActiveSession({ id: 'old-2', date: daysBefore(NOW_ISO, 23) }),
    ]

    const cal = evaluateProgressiveCalibration({
      recent_sessions: oldConsolidated,
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })

    expect(cal.detraining_damping_applied).toBe(true)
    expect(cal.multipliers_by_criterion.elastic_freshness).toBeLessThanOrEqual(
      0.9,
    )
    expect(cal.multipliers_by_criterion.technical_limit).toBeLessThanOrEqual(
      0.9,
    )
  })

  it('soporta los 3 modos de Retesteo / Recalibración sin borrar historial y protege frescura en controlled_step_up (OQ2)', () => {
    const overloadedHistory: WorkoutSessionLog[] = [
      makeActiveSession({
        id: 'old-ov-1',
        date: daysBefore(NOW_ISO, 8),
        mainActualSec: 45,
        feeling: 'depleted',
        rpe: 10,
      }),
      makeActiveSession({
        id: 'old-ov-2',
        date: daysBefore(NOW_ISO, 5),
        mainActualSec: 50,
        feeling: 'fatigued',
        rpe: 9,
      }),
    ]

    // 1. Retorno suave (-15 %) ignora historial previo para la línea base activa sin borrarlo
    const gentleBaseline = createBaselineConfigFromPreset(
      'gentle_return',
      NOW_ISO,
      'Vuelta tras viaje',
    )
    const gentleCal = evaluateProgressiveCalibration({
      recent_sessions: overloadedHistory,
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      baseline_config: gentleBaseline,
    })
    expect(gentleCal.status).toBe('retest_active')
    expect(gentleCal.active_sessions_analyzed).toBe(0)
    expect(gentleCal.multipliers_by_criterion.technical_limit).toBe(0.85)
    expect(gentleCal.multipliers_by_criterion.elastic_freshness).toBe(0.85)

    // 2. Ajuste al alza controlado (+10 % SOLO en technical_limit y breath_flow, nunca en elastic_freshness ni velocity_drop)
    const stepUpBaseline = createBaselineConfigFromPreset(
      'controlled_step_up',
      NOW_ISO,
      'Sesiones demasiado cortas',
    )
    const stepUpCal = evaluateProgressiveCalibration({
      recent_sessions: overloadedHistory,
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      baseline_config: stepUpBaseline,
    })
    expect(stepUpCal.status).toBe('retest_active')
    expect(stepUpCal.multipliers_by_criterion.technical_limit).toBe(1.1)
    expect(stepUpCal.multipliers_by_criterion.breath_flow).toBe(1.1)
    expect(stepUpCal.multipliers_by_criterion.elastic_freshness).toBe(1.0)
    expect(stepUpCal.multipliers_by_criterion.velocity_drop).toBe(1.0)

    // 3. Portabilidad de marcador [origo:retest v=1] en sessionIntensity.ts sin ensuciar user_notes
    const encoded = encodeSessionIntensityNotes(
      'Sensación ligera',
      25,
      { 'leon-hindu-pushups': 25 },
      null,
      null,
      'gentle_return',
    )
    expect(encoded).toContain('[origo:retest v=1 preset=gentle_return]')
    expect(parseSessionRetestMarker(encoded)).toBe('gentle_return')
    expect(parseSessionIntensityNotes(encoded)).toEqual({
      user_notes: 'Sensación ligera',
      main_event_reps: 25,
    })
  })

  it('soporta zona horaria IANA determinista en timeZoneDay y countConsecutiveActiveDays con respaldo UTC (OQ3)', () => {
    expect(isValidIanaTimeZone('Europe/Madrid')).toBe(true)
    expect(isValidIanaTimeZone('America/New_York')).toBe(true)
    expect(isValidIanaTimeZone('UTC')).toBe(true)
    expect(isValidIanaTimeZone('Invalid/Zone_XYZ')).toBe(false)

    // 2026-12-10T23:30:00Z es 2026-12-10 en UTC, pero ya es 2026-12-11 en Europe/Madrid (+01:00)
    const lateUtcIso = '2026-12-10T23:30:00.000Z'
    expect(toCalendarDayInTimeZone(lateUtcIso, 'UTC')).toBe('2026-12-10')
    expect(toCalendarDayInTimeZone(lateUtcIso, 'Europe/Madrid')).toBe(
      '2026-12-11',
    )
    expect(shiftCalendarDay('2026-12-01', -1)).toBe('2026-11-30')
    expect(diffCalendarDays('2026-12-01', '2026-12-11')).toBe(10)

    // Dos sesiones: una el 2026-12-09 23:30Z (10 dic en Madrid) y otra el 2026-12-10 23:30Z (11 dic en Madrid)
    const tzSessions: WorkoutSessionLog[] = [
      makeActiveSession({ id: 'tz-1', date: '2026-12-09T23:30:00.000Z' }),
      makeActiveSession({ id: 'tz-2', date: '2026-12-10T23:30:00.000Z' }),
    ]
    // El 11 dic a las 10:00Z (11:00 en Madrid):
    // En UTC: sesiones en días 09 y 10 -> racha de 2 (ayer y anteayer)
    // En America/Los_Angeles (-08:00): sesiones en 09 15:30 y 10 15:30; ahora es 11 02:00 -> racha de 2
    expect(
      countConsecutiveActiveDays(tzSessions, '2026-12-11T10:00:00.000Z', 'UTC'),
    ).toBe(2)
    expect(
      countConsecutiveActiveDays(
        tzSessions,
        '2026-12-11T10:00:00.000Z',
        'Europe/Madrid',
      ),
    ).toBe(2)
  })
})
