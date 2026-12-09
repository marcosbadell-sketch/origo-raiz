import { describe, expect, it } from 'vitest'
import type {
  BodyCheckIn,
  BodyZone,
  BodyZoneStatusMap,
  PostSessionFeeling,
  RpeScale,
  TrainingLevel,
  WorkoutSessionLog,
  ZoneStatus,
} from '../types/domain'
import {
  buildBiologicalRhythmCalendar,
  buildDiscomfortHeatmap,
  computeMobilityDecompressionStreak,
  isSessionMobilityDecompressionComplete,
} from './ancestralAnalytics'
import { evaluateLongitudinalDiagnostics } from './physicalDiagnostics'
import {
  encodeSessionIntensityNotes,
  type RunEffortQuality,
} from './sessionIntensity'

const NOW_ISO = '2026-12-20T12:00:00.000Z'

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
  overrides: Partial<Record<BodyZone, ZoneStatus>> = {},
): BodyCheckIn {
  return {
    id,
    date,
    sleep_quality: 4,
    perceived_energy: 4,
    zones_status: makeZones(overrides),
  }
}

function daysBefore(baseIso: string, days: number): string {
  return new Date(Date.parse(baseIso) - days * 86_400_000).toISOString()
}

function makeSession(params: {
  id: string
  date: string
  level: TrainingLevel
  mainPlanned?: number
  mainActual?: number
  stalkingCompleted?: boolean
  decompressionCompleted?: boolean
  rpe?: RpeScale
  feeling?: PostSessionFeeling
  blockReps?: Record<string, number>
  paceDrops?: Record<string, number>
  runQuality?: Record<string, RunEffortQuality>
}): WorkoutSessionLog {
  const {
    id,
    date,
    level,
    mainPlanned = 90,
    mainActual = 90,
    stalkingCompleted = true,
    decompressionCompleted = true,
    rpe = 6,
    feeling = 'steady',
    blockReps,
    paceDrops,
    runQuality,
  } = params

  if (level === 0) {
    return {
      id,
      date,
      level_executed: 0,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: feeling,
    }
  }

  const notes = encodeSessionIntensityNotes(
    undefined,
    null,
    blockReps ?? null,
    paceDrops ?? null,
    runQuality ?? null,
  )

  return {
    id,
    date,
    level_executed: level,
    blocks: [
      {
        phase: 'stalking_dns',
        exercise_id: 'dns-quadruped-rocking',
        planned_duration_sec: 60,
        actual_duration_sec: stalkingCompleted ? 60 : 0,
        stopping_criterion: 'breath_flow',
        completed: stalkingCompleted,
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-hindu-pushups',
        planned_duration_sec: mainPlanned,
        actual_duration_sec: mainActual,
        stopping_criterion: 'technical_limit',
        rpe,
        completed: true,
      },
      {
        phase: 'feline_decompression',
        exercise_id: 'feline-cat-cow',
        planned_duration_sec: 60,
        actual_duration_sec: decompressionCompleted ? 60 : 0,
        stopping_criterion: 'breath_flow',
        completed: decompressionCompleted,
      },
    ],
    completed_decompression: decompressionCompleted,
    post_session_feeling: feeling,
    ...(notes !== undefined ? { notes } : {}),
  }
}

describe('ORIGO (RAÍZ) — Hito 2 Etapa 4: Diagnóstico Longitudinal y Analítica Ancestral', () => {
  it('detecta trayectoria "improving" cuando mejoran tiempos reales, repeticiones, velocidad y sensación vital', () => {
    const sessions: WorkoutSessionLog[] = [
      makeSession({
        id: 'imp-1',
        date: daysBefore(NOW_ISO, 18),
        level: 2,
        mainActual: 70,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 14 },
        paceDrops: { 'leon-predator-sprint': 2 },
        runQuality: { 'leon-predator-sprint': 'moderate_drop' },
      }),
      makeSession({
        id: 'imp-2',
        date: daysBefore(NOW_ISO, 14),
        level: 3,
        mainActual: 72,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 15 },
        paceDrops: { 'leon-predator-sprint': 2 },
        runQuality: { 'leon-predator-sprint': 'moderate_drop' },
      }),
      makeSession({
        id: 'imp-3',
        date: daysBefore(NOW_ISO, 8),
        level: 2,
        mainActual: 88,
        rpe: 6,
        feeling: 'energized',
        blockReps: { 'leon-hindu-pushups': 19 },
        paceDrops: { 'leon-predator-sprint': 0 },
        runQuality: { 'leon-predator-sprint': 'sharp' },
      }),
      makeSession({
        id: 'imp-4',
        date: daysBefore(NOW_ISO, 4),
        level: 3,
        mainActual: 90,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 21 },
        paceDrops: { 'leon-predator-sprint': 0 },
        runQuality: { 'leon-predator-sprint': 'sharp' },
      }),
      makeSession({
        id: 'imp-5',
        date: daysBefore(NOW_ISO, 1),
        level: 2,
        mainActual: 90,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 22 },
        paceDrops: { 'leon-predator-sprint': 0 },
        runQuality: { 'leon-predator-sprint': 'sharp' },
      }),
    ]

    const report = evaluateLongitudinalDiagnostics({
      sessions,
      check_ins: [],
      now_iso: NOW_ISO,
    })

    expect(report.status).toBe('improving')
    expect(report.suggest_recalibration).toBe(false)
    expect(report.metrics.reps_delta_pct).toBeGreaterThanOrEqual(20)
    expect(report.early_warnings).toHaveLength(0)
  })

  it('detecta trayectoria "declining_or_fatigued", alertas de sobrecarga/RPE/descompresión y sugiere recalibración', () => {
    const sessions: WorkoutSessionLog[] = [
      makeSession({
        id: 'ov-1',
        date: daysBefore(NOW_ISO, 15),
        level: 2,
        mainActual: 90,
        rpe: 6,
        feeling: 'vital_elastic',
        blockReps: { 'leon-hindu-pushups': 20 },
      }),
      makeSession({
        id: 'ov-2',
        date: daysBefore(NOW_ISO, 11),
        level: 3,
        mainActual: 88,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 19 },
      }),
      makeSession({
        id: 'ov-3',
        date: daysBefore(NOW_ISO, 6),
        level: 3,
        mainActual: 60,
        rpe: 9,
        feeling: 'fatigued',
        decompressionCompleted: false,
        blockReps: { 'leon-hindu-pushups': 14 },
        paceDrops: { 'leon-predator-sprint': 4 },
        runQuality: { 'leon-predator-sprint': 'heavy_drop' },
      }),
      makeSession({
        id: 'ov-4',
        date: daysBefore(NOW_ISO, 2),
        level: 2,
        mainActual: 58,
        rpe: 9,
        feeling: 'depleted',
        decompressionCompleted: false,
        blockReps: { 'leon-hindu-pushups': 13 },
        paceDrops: { 'leon-predator-sprint': 4 },
        runQuality: { 'leon-predator-sprint': 'heavy_drop' },
      }),
    ]

    const report = evaluateLongitudinalDiagnostics({
      sessions,
      check_ins: [],
      now_iso: NOW_ISO,
    })

    expect(report.status).toBe('declining_or_fatigued')
    expect(report.suggest_recalibration).toBe(true)
    const codes = report.early_warnings.map((w) => w.code)
    expect(codes).toContain('overload_fatigue')
    expect(codes).toContain('rpe_drift')
    expect(codes).toContain('run_quality_drop')
    expect(codes).toContain('decompression_gap')
    expect(codes).toContain('recalibration_suggested')
  })

  it('detecta alerta temprana de estancamiento ("stagnation") cuando el historial es plano sin fatiga', () => {
    const flatSessions: WorkoutSessionLog[] = [
      makeSession({
        id: 'st-1',
        date: daysBefore(NOW_ISO, 20),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeSession({
        id: 'st-2',
        date: daysBefore(NOW_ISO, 16),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeSession({
        id: 'st-3',
        date: daysBefore(NOW_ISO, 12),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeSession({
        id: 'st-4',
        date: daysBefore(NOW_ISO, 8),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeSession({
        id: 'st-5',
        date: daysBefore(NOW_ISO, 4),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
      makeSession({
        id: 'st-6',
        date: daysBefore(NOW_ISO, 1),
        level: 2,
        mainActual: 78,
        rpe: 7,
        feeling: 'steady',
        blockReps: { 'leon-hindu-pushups': 16 },
      }),
    ]

    const report = evaluateLongitudinalDiagnostics({
      sessions: flatSessions,
      check_ins: [],
      now_iso: NOW_ISO,
    })

    expect(report.status).toBe('steady')
    expect(report.early_warnings.some((w) => w.code === 'stagnation')).toBe(
      true,
    )
    expect(report.suggest_recalibration).toBe(true)
  })

  it('construye el calendario de ritmos biológicos con ventanas 48–72 h y agrupación por zona horaria local', () => {
    // 2026-12-15T23:30:00Z -> 15 dic en UTC, pero 16 dic en Europe/Madrid
    const l3First = makeSession({
      id: 'cal-l3-1',
      date: '2026-12-15T23:30:00.000Z',
      level: 3,
    })
    // 72 h después -> respeta 48 h y 72 h
    const l3Second = makeSession({
      id: 'cal-l3-2',
      date: '2026-12-18T23:30:00.000Z',
      level: 3,
    })
    const l1Mid = makeSession({
      id: 'cal-l1',
      date: '2026-12-17T10:00:00.000Z',
      level: 1,
    })
    const l0Rest = makeSession({
      id: 'cal-l0',
      date: '2026-12-14T10:00:00.000Z',
      level: 0,
    })

    const calUtc = buildBiologicalRhythmCalendar({
      sessions: [l0Rest, l3First, l1Mid, l3Second],
      check_ins: [],
      now_iso: NOW_ISO,
      time_zone: 'UTC',
      range_days: 28,
    })
    const calMadrid = buildBiologicalRhythmCalendar({
      sessions: [l0Rest, l3First, l1Mid, l3Second],
      check_ins: [],
      now_iso: NOW_ISO,
      time_zone: 'Europe/Madrid',
      range_days: 28,
    })

    expect(calUtc.days).toHaveLength(28)
    expect(calUtc.days.find((d) => d.day === '2026-12-15')?.highest_level).toBe(
      3,
    )
    expect(
      calMadrid.days.find((d) => d.day === '2026-12-16')?.highest_level,
    ).toBe(3)
    // Día siguiente al N3 (17 dic en Madrid, +24 h) queda en banda hard_48h
    expect(
      calMadrid.days.find((d) => d.day === '2026-12-17')?.l3_recovery_band,
    ).toBe('hard_48h')
    // 18 dic (+48 h en Madrid) pasa a margen tendinoso 48–72 h ('optimal_72h')
    expect(
      calMadrid.days.find((d) => d.day === '2026-12-18')?.l3_recovery_band,
    ).toBe('optimal_72h')
    // 19 dic (+72 h) despejado y ejecuta 2.º N3 -> 'none'; 20 dic (+24 h del 2.º N3) -> hard_48h
    expect(
      calMadrid.days.find((d) => d.day === '2026-12-19')?.l3_recovery_band,
    ).toBe('none')
    expect(
      calMadrid.days.find((d) => d.day === '2026-12-20')?.l3_recovery_band,
    ).toBe('hard_48h')
    expect(calMadrid.level_distribution).toEqual({
      level0: 1,
      level1: 1,
      level2: 0,
      level3: 2,
      total: 4,
    })
    expect(calMadrid.level3_spacing.compliance_48h_pct).toBe(100)
    expect(calMadrid.level3_spacing.respected_72h_count).toBe(1)
    expect(calMadrid.level3_spacing.avg_hours_between_l3).toBe(72)
  })

  it('calcula la racha de movilidad/descompresión (stalking_dns + feline_decompression) sin romperla por Nivel 0', () => {
    const sessions: WorkoutSessionLog[] = [
      makeSession({ id: 'm-1', date: daysBefore(NOW_ISO, 10), level: 2 }),
      makeSession({
        id: 'm-2',
        date: daysBefore(NOW_ISO, 8),
        level: 2,
        stalkingCompleted: false, // rompe racha previa
      }),
      makeSession({ id: 'm-3', date: daysBefore(NOW_ISO, 6), level: 3 }),
      makeSession({ id: 'm-4', date: daysBefore(NOW_ISO, 5), level: 0 }), // Hibernación NO rompe racha
      makeSession({ id: 'm-5', date: daysBefore(NOW_ISO, 3), level: 1 }),
      makeSession({ id: 'm-6', date: daysBefore(NOW_ISO, 1), level: 2 }),
    ]

    expect(isSessionMobilityDecompressionComplete(sessions[1])).toBe(false)
    expect(isSessionMobilityDecompressionComplete(sessions[2])).toBe(true)

    const streak = computeMobilityDecompressionStreak({
      sessions,
      now_iso: NOW_ISO,
      time_zone: 'Europe/Madrid',
    })

    expect(streak.current_session_streak).toBe(3)
    expect(streak.best_session_streak).toBe(3)
    expect(streak.active_sessions_last_28d).toBe(5)
    expect(streak.complete_sessions_last_28d).toBe(4)
    expect(streak.compliance_pct_last_28d).toBe(80)
    expect(streak.last_session_complete).toBe(true)
  })

  it('agrega el mapa de calor de molestias recurrentes en las 10 zonas corporales con tendencia y severidad', () => {
    const checkIns: BodyCheckIn[] = [
      makeCheckIn('hm-1', daysBefore(NOW_ISO, 20), { knees: 1 }),
      makeCheckIn('hm-2', daysBefore(NOW_ISO, 15), { knees: 2, wrists: 1 }),
      makeCheckIn('hm-3', daysBefore(NOW_ISO, 9), { knees: 2, lower_back: 1 }),
      makeCheckIn('hm-4', daysBefore(NOW_ISO, 4), { knees: 3 }),
      makeCheckIn('hm-5', daysBefore(NOW_ISO, 1), { knees: 3 }),
      // Fuera de ventana de 30 días -> ignorado cuando window_days=30
      makeCheckIn('hm-old', daysBefore(NOW_ISO, 45), { shoulders: 3 }),
    ]

    const heatmap30 = buildDiscomfortHeatmap({
      check_ins: checkIns,
      now_iso: NOW_ISO,
      window_days: 30,
      time_zone: 'UTC',
    })

    expect(heatmap30.total_check_ins).toBe(5)
    expect(heatmap30.ranked_zones[0].zone).toBe('knees')
    expect(heatmap30.zones.knees.orange_count).toBe(2)
    expect(heatmap30.zones.knees.red_count).toBe(2)
    expect(heatmap30.zones.knees.heat_level).toBe(4)
    expect(heatmap30.zones.knees.trend).toBe('worsening')
    expect(heatmap30.zones.shoulders.red_count).toBe(0)
    expect(heatmap30.recurrent_alert_zones).toContain('knees')

    const heatmapAll = buildDiscomfortHeatmap({
      check_ins: checkIns,
      now_iso: NOW_ISO,
      window_days: 'all',
      time_zone: 'UTC',
    })
    expect(heatmapAll.total_check_ins).toBe(6)
    expect(heatmapAll.zones.shoulders.red_count).toBe(1)
  })

  it('puebla métricas de carrera incluso en la primera sesión (base inicial) y alinea ventanas de mapa de calor al día local', () => {
    const singleRun = evaluateLongitudinalDiagnostics({
      sessions: [
        makeSession({
          id: 'single-run',
          date: daysBefore(NOW_ISO, 1),
          level: 3,
          paceDrops: { 'leon-predator-sprint': 1 },
          runQuality: { 'leon-predator-sprint': 'sharp' },
        }),
      ],
      check_ins: [],
      now_iso: NOW_ISO,
    })

    expect(singleRun.status).toBe('insufficient_data')
    expect(singleRun.metrics.recent_avg_pace_drops).toBe(1)
    expect(singleRun.metrics.recent_avg_run_quality).toBe(3)

    // 2026-12-06T23:30:00Z -> en UTC es 6 dic (fuera de ventana de 14 días 7..20 dic),
    // pero en Europe/Madrid es 7 dic (incluido en ventana local de 14 días 7..20 dic)
    const borderCheckIn = makeCheckIn('ci-tz-border', '2026-12-06T23:30:00.000Z', {
      ankles: 2,
    })
    const utc14 = buildDiscomfortHeatmap({
      check_ins: [borderCheckIn],
      now_iso: NOW_ISO,
      window_days: 14,
      time_zone: 'UTC',
    })
    const madrid14 = buildDiscomfortHeatmap({
      check_ins: [borderCheckIn],
      now_iso: NOW_ISO,
      window_days: 14,
      time_zone: 'Europe/Madrid',
    })
    expect(utc14.total_check_ins).toBe(0)
    expect(madrid14.total_check_ins).toBe(1)
    expect(madrid14.zones.ankles.orange_count).toBe(1)
    expect(madrid14.zones.ankles.last_affected_day).toBe('2026-12-07')
  })
})
