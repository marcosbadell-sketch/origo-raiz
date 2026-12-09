import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import type { BodyCheckIn } from '../types/domain'
import {
  createDefaultEtapa4Preferences,
  deleteFitnessTestInPreferences,
  ETAPA4_PREFS_STORAGE_KEY,
  loadEtapa4Preferences,
  recordFitnessTestInPreferences,
  saveEtapa4Preferences,
} from '../utils/calibrationPreferencesStorage'
import {
  createEmptyFitnessTestMetrics,
  evaluateFitnessTestHistory,
  isValidFitnessTestEntry,
  type FitnessTestEntry,
} from './fitnessTest'
import { evaluateProgressiveCalibration } from './progressiveCalibration'
import { generateDailySession } from './workoutGenerator'

const NOW_ISO = '2026-12-09T10:00:00.000Z'

function makeCheckIn(): BodyCheckIn {
  return {
    id: 'ci-fit-1',
    date: NOW_ISO,
    sleep_quality: 5,
    perceived_energy: 5,
    zones_status: {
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
    },
  }
}

function makeTestEntry(
  id: string,
  date: string,
  overrides: Partial<FitnessTestEntry['metrics']>,
  notes: string | null = null,
): FitnessTestEntry {
  return {
    id,
    date,
    metrics: {
      ...createEmptyFitnessTestMetrics(),
      ...overrides,
    },
    notes,
  }
}

describe('ORIGO (RAÍZ) — Test de Estado Físico y Rendimiento (motor puro, calibración y persistencia)', () => {
  it('evalúa mejora real, mantenimiento y retroceso frente al test anterior respetando polaridad de tiempos y repeticiones', () => {
    const baseline = makeTestEntry('ft-1', '2026-11-10T10:00:00.000Z', {
      pushups_60s: 28,
      pullups_max: 6,
      sprint_50m_sec: 8.4,
      run_1km_sec: 315, // 5:15
    })
    const improved = makeTestEntry('ft-2', '2026-12-05T10:00:00.000Z', {
      pushups_60s: 36, // +8 rep. (mejor)
      pullups_max: 9, // +3 rep. (mejor)
      sprint_50m_sec: 7.7, // -0.7 s (mejor)
      run_1km_sec: 278, // 4:38 (-37 s, mejor)
    })

    const evalImproved = evaluateFitnessTestHistory(
      [baseline, improved],
      NOW_ISO,
    )
    expect(evalImproved.verdict).toBe('improving')
    expect(evalImproved.total_tests).toBe(2)
    expect(evalImproved.composite_delta).toBeGreaterThan(0)
    expect(evalImproved.metric_deltas).toHaveLength(4)
    expect(
      evalImproved.metric_deltas.every((delta) => delta.tone === 'improved'),
    ).toBe(true)
    expect(evalImproved.calibration_impact.applied).toBe(true)
    expect(
      evalImproved.calibration_impact.multipliers.technical_limit,
    ).toBeGreaterThan(1)
    // Frescura tendinosa protegida: elastic_freshness nunca sube por encima de 1.0 solo por el test
    expect(evalImproved.calibration_impact.multipliers.elastic_freshness).toBe(1)

    // Caso de retroceso: menos flexiones y tiempos más lentos -> veredicto declining y protección de carga
    const declined = makeTestEntry('ft-3', '2026-12-08T10:00:00.000Z', {
      pushups_60s: 24,
      sprint_50m_sec: 9.1,
      run_1km_sec: 345,
    })
    const evalDeclined = evaluateFitnessTestHistory(
      [improved, declined],
      NOW_ISO,
    )
    expect(evalDeclined.verdict).toBe('declining')
    expect(
      evalDeclined.calibration_impact.multipliers.technical_limit,
    ).toBeLessThan(1)
    expect(
      evalDeclined.calibration_impact.multipliers.velocity_drop,
    ).toBeLessThan(1)
  })

  it('integra el test físico en evaluateProgressiveCalibration y generateDailySession sin romper retrocompatibilidad ni frescura tendinosa', () => {
    const highLevelTest = makeTestEntry(
      'ft-strong',
      '2026-12-07T10:00:00.000Z',
      {
        pushups_60s: 55,
        pullups_max: 15,
        sprint_50m_sec: 6.9,
        run_1km_sec: 225,
      },
    )
    const baseLevelTest = makeTestEntry('ft-base', '2026-12-07T10:00:00.000Z', {
      pushups_60s: 12,
      sprint_50m_sec: 10.6,
      run_1km_sec: 440,
    })

    const calNeutral = evaluateProgressiveCalibration({
      recent_sessions: [],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
    })
    const calStrong = evaluateProgressiveCalibration({
      recent_sessions: [],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      fitness_tests: [highLevelTest],
    })
    const calBase = evaluateProgressiveCalibration({
      recent_sessions: [],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      fitness_tests: [baseLevelTest],
    })

    expect(calNeutral.multipliers_by_criterion.technical_limit).toBe(1)
    expect(calStrong.multipliers_by_criterion.technical_limit).toBeGreaterThan(
      1,
    )
    expect(calStrong.multipliers_by_criterion.elastic_freshness).toBe(1)
    expect(calBase.multipliers_by_criterion.technical_limit).toBeLessThan(1)

    // Integración en generateDailySession: sesión calibrada por test fuerte tiene mayor carga que base, respetando techos
    const planStrong = generateDailySession({
      check_in: makeCheckIn(),
      recent_sessions: [],
      available_equipment: ['none', 'pullup_bar'],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      fitness_tests: [highLevelTest],
    })
    const planBase = generateDailySession({
      check_in: makeCheckIn(),
      recent_sessions: [],
      available_equipment: ['none', 'pullup_bar'],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      fitness_tests: [baseLevelTest],
    })
    expect(planStrong.estimated_duration_sec).toBeGreaterThan(
      planBase.estimated_duration_sec,
    )

    // Test caducado (> 90 d) deja de modular la calibración
    const staleTest = makeTestEntry('ft-old', '2026-08-01T10:00:00.000Z', {
      pushups_60s: 60,
      sprint_50m_sec: 6.5,
      run_1km_sec: 210,
    })
    const calStale = evaluateProgressiveCalibration({
      recent_sessions: [],
      recent_check_ins: [],
      catalog: EXERCISES,
      now_iso: NOW_ISO,
      fitness_tests: [staleTest],
    })
    expect(calStale.multipliers_by_criterion.technical_limit).toBe(1)
  })

  it('persiste y valida tests en localStorage de forma retrocompatible con payloads v1 antiguos sin fitness_tests', () => {
    const store = new Map<string, string>()
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
      removeItem: (k: string) => {
        store.delete(k)
      },
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage

    // Payload antiguo v1 sin campo fitness_tests carga limpiamente
    mockStorage.setItem(
      ETAPA4_PREFS_STORAGE_KEY,
      JSON.stringify({
        schema_version: 1,
        analytics_timezone: 'Europe/Madrid',
        calibration_baseline: null,
        recalibration_log: [],
      }),
    )
    const loadedOld = loadEtapa4Preferences(mockStorage)
    expect(loadedOld.analytics_timezone).toBe('Europe/Madrid')
    expect(loadedOld.fitness_tests).toEqual([])

    // Payload de fitness_tests anterior (sin lunges_60s, plank_sec ni core_reps_60s) carga retrocompatiblemente
    mockStorage.setItem(
      ETAPA4_PREFS_STORAGE_KEY,
      JSON.stringify({
        schema_version: 1,
        analytics_timezone: 'Europe/Madrid',
        calibration_baseline: null,
        recalibration_log: [],
        fitness_tests: [
          {
            id: 'ft-legacy',
            date: '2026-12-01T09:00:00.000Z',
            metrics: {
              pushups_60s: 30,
              pullups_max: null,
              squats_60s: 42,
              sprint_50m_sec: 8.1,
              sprint_100m_sec: null,
              broad_jump_cm: null,
              vertical_jump_cm: null,
              run_1km_sec: 300,
              run_6min_meters: null,
              run_12min_meters: null,
            },
            notes: null,
          },
        ],
      }),
    )
    const loadedLegacyTest = loadEtapa4Preferences(mockStorage)
    expect(loadedLegacyTest.fitness_tests).toHaveLength(1)
    expect(loadedLegacyTest.fitness_tests[0].metrics.lunges_60s).toBeNull()
    expect(loadedLegacyTest.fitness_tests[0].metrics.plank_sec).toBeNull()
    expect(loadedLegacyTest.fitness_tests[0].metrics.core_reps_60s).toBeNull()

    // Guardar, recargar y borrar tests incluyendo pruebas de pierna y core
    const entry = makeTestEntry(
      'ft-save-1',
      '2026-12-09T09:00:00.000Z',
      {
        pushups_60s: 34,
        squats_60s: 48,
        lunges_60s: 38,
        plank_sec: 105,
        core_reps_60s: 42,
        sprint_50m_sec: 7.9,
        run_6min_meters: 1380,
      },
      'Parque seco',
    )
    expect(isValidFitnessTestEntry(entry)).toBe(true)

    const evaluatedNew = evaluateFitnessTestHistory([entry], NOW_ISO)
    expect(evaluatedNew.latest_scores.legs_score).toBeGreaterThan(60)
    expect(evaluatedNew.latest_scores.core_score).toBeGreaterThan(60)
    expect(evaluatedNew.latest_scores.strength_score).toBeGreaterThan(60)

    const withTest = recordFitnessTestInPreferences(
      createDefaultEtapa4Preferences(),
      entry,
    )
    expect(saveEtapa4Preferences(withTest, mockStorage)).toBe(true)

    const reloaded = loadEtapa4Preferences(mockStorage)
    expect(reloaded.fitness_tests).toHaveLength(1)
    expect(reloaded.fitness_tests[0].metrics.pushups_60s).toBe(34)
    expect(reloaded.fitness_tests[0].metrics.lunges_60s).toBe(38)
    expect(reloaded.fitness_tests[0].metrics.plank_sec).toBe(105)
    expect(reloaded.fitness_tests[0].metrics.core_reps_60s).toBe(42)
    expect(reloaded.fitness_tests[0].metrics.sprint_50m_sec).toBe(7.9)
    expect(reloaded.fitness_tests[0].metrics.run_6min_meters).toBe(1380)

    const afterDelete = deleteFitnessTestInPreferences(reloaded, 'ft-save-1')
    expect(afterDelete.fitness_tests).toHaveLength(0)

    // Test sin métricas o fuera de rango rechazado
    expect(isValidFitnessTestEntry(makeTestEntry('ft-empty', NOW_ISO, {}))).toBe(
      false,
    )
    expect(
      isValidFitnessTestEntry(
        makeTestEntry('ft-bad', NOW_ISO, { sprint_50m_sec: 2.1 }),
      ),
    ).toBe(false)
  })
})
