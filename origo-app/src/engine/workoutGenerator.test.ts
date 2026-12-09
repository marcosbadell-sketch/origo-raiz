import { describe, expect, it } from 'vitest'
import { EXERCISES, getExerciseById } from '../data/exercises'
import {
  BODY_ZONES,
  STOPPING_CRITERIA,
  type ActiveTrainingLevel,
  type BodyCheckIn,
  type BodyZone,
  type BodyZoneStatusMap,
  type EquipmentType,
  type Exercise,
  type PostSessionFeeling,
  type RatingScale1To5,
  type RpeScale,
  type SessionPhase,
  type WorkoutBlock,
  type WorkoutSessionLog,
  type ZoneStatus,
} from '../types/domain'
import {
  computeCumulativeFatigue,
  countConsecutiveActiveDays,
  evaluateBiologicalRhythm,
  FATIGUE_EXTEND_72H_THRESHOLD,
  toUtcCalendarDay,
} from './biologicalRhythm'
import { isExerciseAvailableForEquipment } from './equipmentFilter'
import {
  computeSessionAverageRpe,
  encodeSessionIntensityNotes,
  isValidMainEventReps,
  parseSessionIntensityNotes,
} from './sessionIntensity'
import {
  computeAdjustedDurationSec,
  evaluateExerciseSafety,
  summarizeTrafficLight,
} from './trafficLight'
import {
  generateDailySession,
  HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID,
  MECHANICAL_VECTORS,
  selectMechanicalVector,
  type GeneratedSessionPlan,
} from './workoutGenerator'

const CATALOG_BY_ID: ReadonlyMap<string, Exercise> = new Map(
  EXERCISES.map((ex) => [ex.id, ex]),
)

const BASE_NOW = '2026-12-01T10:00:00.000Z'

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

function makeCheckIn(overrides: Partial<BodyCheckIn> = {}): BodyCheckIn {
  return {
    id: 'ci-test-1',
    date: BASE_NOW,
    sleep_quality: 5,
    perceived_energy: 5,
    zones_status: makeZones(),
    ...overrides,
  }
}

function hoursBefore(baseIso: string, hours: number): string {
  return new Date(Date.parse(baseIso) - hours * 3_600_000).toISOString()
}

function daysBefore(baseIso: string, days: number): string {
  return new Date(Date.parse(baseIso) - days * 86_400_000).toISOString()
}

/**
 * Crea una sesión realista Nivel 3 (~6 min de main_event con carga excéntrica alta)
 * usando ejercicios reales del catálogo para verificar calibración de fatiga acumulada.
 */
function makeRealisticLevel3Session(params: {
  id?: string
  date: string
  feeling?: PostSessionFeeling
  completedDecompression?: boolean
  rpe?: RpeScale
  reps?: number
  notes?: string
}): WorkoutSessionLog {
  const {
    id = 'sess-l3-real',
    date,
    feeling = 'steady',
    completedDecompression = true,
    rpe,
    reps,
    notes,
  } = params

  const generated = generateDailySession({
    check_in: makeCheckIn({ id: `ci-${id}`, date }),
    recent_sessions: [],
    available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
    catalog: EXERCISES,
    now_iso: date,
  })

  expect(generated.effective_level).toBe(3)

  const blocks: WorkoutBlock[] = generated.blocks.map((block) => ({
    ...block,
    completed: true,
    ...(rpe !== undefined && block.phase === 'main_event' ? { rpe } : {}),
  }))

  return {
    id,
    date,
    level_executed: 3,
    check_in_id: `ci-${id}`,
    equipment_profile_id: 'profile-parque',
    blocks,
    completed_decompression: completedDecompression,
    post_session_feeling: feeling,
    ...(reps !== undefined || notes !== undefined
      ? { notes: encodeSessionIntensityNotes(notes, reps) }
      : {}),
  }
}

function assertActiveSessionInvariants(
  plan: GeneratedSessionPlan,
  availableEquipment: readonly EquipmentType[],
): void {
  expect(plan.effective_level).toBeGreaterThanOrEqual(1)
  expect(plan.hibernation_guidance).toBeNull()
  expect(plan.blocks.length).toBeGreaterThanOrEqual(3)
  expect(plan.traces).toHaveLength(plan.blocks.length)

  const sumSec = plan.blocks.reduce(
    (sum, block) => sum + block.planned_duration_sec,
    0,
  )
  expect(plan.estimated_duration_sec).toBe(sumSec)

  // Orden estricto de 3 fases obligatorias
  const phaseOrder: Record<SessionPhase, number> = {
    stalking_dns: 0,
    main_event: 1,
    feline_decompression: 2,
  }
  const presentPhases = new Set<SessionPhase>()
  let lastOrder = -1
  const seenIds = new Set<string>()

  plan.blocks.forEach((block, index) => {
    const trace = plan.traces[index]
    expect(trace.phase).toBe(block.phase)
    expect(trace.exercise_id).toBe(block.exercise_id)

    const currentOrder = phaseOrder[block.phase]
    expect(currentOrder).toBeGreaterThanOrEqual(lastOrder)
    lastOrder = currentOrder
    presentPhases.add(block.phase)

    expect(seenIds.has(block.exercise_id)).toBe(false)
    seenIds.add(block.exercise_id)

    expect(STOPPING_CRITERIA).toContain(block.stopping_criterion)
    expect(block.planned_duration_sec).toBeGreaterThan(0)

    const ex = getExerciseById(block.exercise_id)
    expect(ex).toBeDefined()
    if (!ex) return

    expect(ex.is_whole_body).toBe(true)
    expect(isExerciseAvailableForEquipment(ex, availableEquipment)).toBe(true)
  })

  expect(presentPhases.has('stalking_dns')).toBe(true)
  expect(presentPhases.has('main_event')).toBe(true)
  expect(presentPhases.has('feline_decompression')).toBe(true)

  // Elasticidad únicamente en índice 0 de main_event (y nunca en Nivel 1)
  const mainBlocks = plan.blocks.filter((b) => b.phase === 'main_event')
  const nonMainElastic = plan.blocks.filter(
    (b) => b.phase !== 'main_event' && b.stopping_criterion === 'elastic_freshness',
  )
  expect(nonMainElastic).toHaveLength(0)

  const elasticIndices = mainBlocks
    .map((b, idx) => (b.stopping_criterion === 'elastic_freshness' ? idx : -1))
    .filter((idx) => idx >= 0)
  if (plan.effective_level === 1) {
    expect(elasticIndices).toHaveLength(0)
  } else {
    expect(elasticIndices.length).toBeLessThanOrEqual(1)
    if (elasticIndices.length === 1) {
      expect(elasticIndices[0]).toBe(0)
    }
  }
}

describe('ORIGO (RAÍZ) — Motor Determinista de Sesiones y Semáforo Corporal (Etapa 2)', () => {
  describe('1. Pureza arquitectónica y determinismo estricto', () => {
    it('mantiene todos los módulos de src/engine/ 100 % puros (sin React, DOM, Dexie ni reloj/azar)', () => {
      const rawModules = import.meta.glob<string>('./*.ts', {
        query: '?raw',
        import: 'default',
        eager: true,
      })

      const engineEntries = Object.entries(rawModules).filter(
        ([path]) => !path.endsWith('.test.ts'),
      )

      expect(engineEntries.length).toBeGreaterThanOrEqual(5)

      const forbiddenTokens = [
        'from \'react\'',
        'from "react"',
        'react-dom',
        'from \'dexie\'',
        'from "dexie"',
        'Date.now(',
        'Math.random(',
        'new Date()',
        'window.',
        'document.',
      ]

      for (const [path, source] of engineEntries) {
        const stripped = source
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\/\/.*$/gm, '')
        for (const token of forbiddenTokens) {
          expect(
            stripped.includes(token),
            `El módulo puro ${path} contiene el token prohibido "${token}"`,
          ).toBe(false)
        }
      }
    })

    it('produce salida profundamente idéntica (toEqual) para entradas idénticas e ignora fechas futuras o inválidas', () => {
      const checkIn = makeCheckIn({
        zones_status: makeZones({ knees: 2, shoulders: 1 }),
      })
      const futureSession: WorkoutSessionLog = {
        id: 'future-1',
        date: '2026-12-05T10:00:00.000Z',
        level_executed: 3,
        blocks: [],
        completed_decompression: true,
        post_session_feeling: 'depleted',
      }
      const badDateSession: WorkoutSessionLog = {
        id: 'bad-date',
        date: 'not-a-date',
        level_executed: 3,
        blocks: [],
        completed_decompression: true,
        post_session_feeling: 'depleted',
      }

      const planA = generateDailySession({
        check_in: checkIn,
        recent_sessions: [futureSession, badDateSession],
        available_equipment: ['none', 'pullup_bar'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      const planB = generateDailySession({
        check_in: checkIn,
        recent_sessions: [],
        available_equipment: ['none', 'pullup_bar'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })

      expect(planA).toEqual(planB)
      expect(planA.rhythm.hours_since_last_level3).toBeNull()
    })

    it('lanza RangeError explícito ante now_iso inválido en todos los puntos de entrada temporales', () => {
      expect(() => toUtcCalendarDay('invalid-iso')).toThrow(RangeError)
      expect(() => countConsecutiveActiveDays([], 'invalid-iso')).toThrow(
        RangeError,
      )
      expect(() =>
        computeCumulativeFatigue([], CATALOG_BY_ID, 'invalid-iso'),
      ).toThrow(RangeError)
      expect(() =>
        selectMechanicalVector([], CATALOG_BY_ID, 'invalid-iso'),
      ).toThrow(RangeError)
      expect(() =>
        evaluateBiologicalRhythm({
          check_in: makeCheckIn(),
          recent_sessions: [],
          catalog: EXERCISES,
          now_iso: 'invalid-iso',
        }),
      ).toThrow(RangeError)
      expect(() =>
        generateDailySession({
          check_in: makeCheckIn(),
          recent_sessions: [],
          available_equipment: ['none'],
          catalog: EXERCISES,
          now_iso: 'invalid-iso',
        }),
      ).toThrow(RangeError)
    })
  })

  describe('2. Codec sessionIntensity y computeSessionAverageRpe', () => {
    it('codifica, decodifica de forma idempotente y preserva saltos internos en user_notes', () => {
      expect(isValidMainEventReps(1)).toBe(true)
      expect(isValidMainEventReps(500)).toBe(true)
      expect(isValidMainEventReps(0)).toBe(false)
      expect(isValidMainEventReps(501)).toBe(false)
      expect(isValidMainEventReps(42.5)).toBe(false)

      const encoded1 = encodeSessionIntensityNotes(
        'Párrafo 1\n\nPárrafo 2',
        64,
      )
      expect(encoded1).toBe(
        'Párrafo 1\n\nPárrafo 2\n[origo:intensity v=1 reps=64]',
      )

      const encoded2 = encodeSessionIntensityNotes(encoded1, 72)
      expect(encoded2).toBe(
        'Párrafo 1\n\nPárrafo 2\n[origo:intensity v=1 reps=72]',
      )

      const parsed = parseSessionIntensityNotes(encoded2)
      expect(parsed).toEqual({
        user_notes: 'Párrafo 1\n\nPárrafo 2',
        main_event_reps: 72,
      })

      // Marcador en línea interior preserva el salto entre Línea 1 y Línea 2
      const interior = parseSessionIntensityNotes(
        'Línea 1\n[origo:intensity v=1 reps=45]\nLínea 2',
      )
      expect(interior).toEqual({
        user_notes: 'Línea 1\nLínea 2',
        main_event_reps: 45,
      })

      // Solo marcador sin texto libre
      const onlyMarker = encodeSessionIntensityNotes(undefined, 30)
      expect(onlyMarker).toBe('[origo:intensity v=1 reps=30]')
      expect(parseSessionIntensityNotes(onlyMarker)).toEqual({
        user_notes: '',
        main_event_reps: 30,
      })

      // Retrocompatibilidad sin marcador y valores inválidos en encode
      expect(parseSessionIntensityNotes('Nota heredada sin marcador')).toEqual({
        user_notes: 'Nota heredada sin marcador',
        main_event_reps: null,
      })
      expect(encodeSessionIntensityNotes(encoded2, null)).toBe(
        'Párrafo 1\n\nPárrafo 2',
      )
      expect(encodeSessionIntensityNotes(encoded2, 999)).toBe(
        'Párrafo 1\n\nPárrafo 2',
      )
      expect(encodeSessionIntensityNotes(onlyMarker, null)).toBeUndefined()
    })

    it('elimina marcadores cerrados corruptos y resiste prefijos sin cerrar en tiempo lineal O(n)', () => {
      const corrupted =
        'Nota limpia\n[origo:intensity v=1 reps=999]\n[origo:intensity v=1 reps=50abc]\n[origo:intensity v=1 reps=1e2]'
      expect(parseSessionIntensityNotes(corrupted)).toEqual({
        user_notes: 'Nota limpia',
        main_event_reps: null,
      })

      // Prueba ReDoS separada: cientos de prefijos sin cerrar en tiempo lineal sin eliminar texto no cerrado
      const unclosedSpam = '[origo:intensity v=1 reps='.repeat(600)
      const parsedUnclosed = parseSessionIntensityNotes(unclosedSpam)
      expect(parsedUnclosed.main_event_reps).toBeNull()
      expect(parsedUnclosed.user_notes).toBe(unclosedSpam)
    })

    it('calcula computeSessionAverageRpe priorizando main_event con fallback global', () => {
      const baseBlock: WorkoutBlock = {
        phase: 'stalking_dns',
        exercise_id: 'dns-3m-supine-breath',
        planned_duration_sec: 60,
        stopping_criterion: 'breath_flow',
      }

      expect(computeSessionAverageRpe([baseBlock])).toBeNull()
      expect(
        computeSessionAverageRpe([{ ...baseBlock, rpe: 4 }]),
      ).toBe(4)
      expect(
        computeSessionAverageRpe([
          { ...baseBlock, rpe: 3 },
          {
            ...baseBlock,
            phase: 'main_event',
            exercise_id: 'leon-hindu-pushups',
            rpe: 8,
          },
          {
            ...baseBlock,
            phase: 'main_event',
            exercise_id: 'leon-deep-squat-jumps',
            rpe: 9,
          },
        ]),
      ).toBe(8.5)
    })
  })

  describe('3. Ritmo Biológico, Fatiga Acumulada y Matriz 5 × 5', () => {
    it('cubre las 25 combinaciones de sueño × energía y garantiza el invariante available <=> max_allowed_level === 3', () => {
      const ratings: RatingScale1To5[] = [1, 2, 3, 4, 5]

      for (const sleep of ratings) {
        for (const energy of ratings) {
          const evalResult = evaluateBiologicalRhythm({
            check_in: {
              sleep_quality: sleep,
              perceived_energy: energy,
              zones_status: makeZones(),
            },
            recent_sessions: [],
            catalog: EXERCISES,
            now_iso: BASE_NOW,
          })

          let expectedLevel: 0 | 1 | 2 | 3
          if (sleep === 1 && energy <= 2) {
            expectedLevel = 0
          } else if (
            sleep === 1 ||
            energy === 1 ||
            (sleep <= 2 && energy <= 2)
          ) {
            expectedLevel = 1
          } else if (sleep === 2 || energy === 2) {
            expectedLevel = 2
          } else {
            expectedLevel = 3
          }

          expect(
            evalResult.max_allowed_level,
            `sleep=${sleep}, energy=${energy}`,
          ).toBe(expectedLevel)
          expect(evalResult.recommended_level).toBe(expectedLevel)
          expect(evalResult.level3_window_status === 'available').toBe(
            evalResult.max_allowed_level === 3,
          )
        }
      }
    })

    it('calibración < 24 h y 24–48 h tras Nivel 3: protege SNC y emite reglas independientes cuando coinciden', () => {
      // L3 hace 18 h con salida vital_elastic (sin reps/RPE) -> score < 55 -> Nivel 2
      const l3Vital18h = makeRealisticLevel3Session({
        id: 'l3-vital-18h',
        date: hoursBefore(BASE_NOW, 18),
        feeling: 'vital_elastic',
      })
      const eval18Vital = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: [l3Vital18h],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(eval18Vital.cumulative_fatigue.score).toBeLessThan(55)
      expect(eval18Vital.max_allowed_level).toBe(2)
      expect(eval18Vital.level3_window_status).toBe('blocked_under_48h')
      expect(eval18Vital.hours_remaining_for_level3).toBe(30)

      // L3 hace 30 h vital_elastic -> score < 55 -> Nivel 2
      const l3Vital30h = makeRealisticLevel3Session({
        id: 'l3-vital-30h',
        date: hoursBefore(BASE_NOW, 30),
        feeling: 'vital_elastic',
      })
      const eval30Vital = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: [l3Vital30h],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(eval30Vital.cumulative_fatigue.score).toBeLessThan(55)
      expect(eval30Vital.max_allowed_level).toBe(2)
      expect(eval30Vital.hours_remaining_for_level3).toBe(18)

      // L3 hace 18 h fatigued -> score >= 55 -> Nivel 1 emitiendo AMBOS códigos independientes
      const l3Fatigued18h = makeRealisticLevel3Session({
        id: 'l3-fatigued-18h',
        date: hoursBefore(BASE_NOW, 18),
        feeling: 'fatigued',
      })
      const eval18Fatigued = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: [l3Fatigued18h],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(eval18Fatigued.max_allowed_level).toBe(1)
      expect(eval18Fatigued.triggered_rules).toContain('l3_under_48h')
      expect(eval18Fatigued.triggered_rules).toContain(
        'l3_under_48h_moderate_fatigue',
      )
      expect(eval18Fatigued.triggered_rules).toContain('l3_under_24h_fatigued')

      // L3 hace 18 h con reps=75 y rpe=9 -> score >= 70 -> Nivel 1 (fatigue_force_l1)
      const l3Heavy18h = makeRealisticLevel3Session({
        id: 'l3-heavy-18h',
        date: hoursBefore(BASE_NOW, 18),
        feeling: 'steady',
        rpe: 9,
        reps: 75,
      })
      const eval18Heavy = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: [l3Heavy18h],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(eval18Heavy.cumulative_fatigue.score).toBeGreaterThanOrEqual(70)
      expect(eval18Heavy.max_allowed_level).toBe(1)
      expect(eval18Heavy.triggered_rules).toContain('fatigue_force_l1')
    })

    it('calibración en ventana 48–72 h (frontera FATIGUE_EXTEND_72H_THRESHOLD = 45): distingue carga real alta vs. agenda L-X-V fresca', () => {
      // Alta carga real hace 50 h -> extiende a 72 h
      const heavyScenarios: WorkoutSessionLog[] = [
        makeRealisticLevel3Session({
          id: 's-heavy-both',
          date: hoursBefore(BASE_NOW, 50),
          feeling: 'steady',
          rpe: 9,
          reps: 75,
        }),
        makeRealisticLevel3Session({
          id: 's-heavy-rpe',
          date: hoursBefore(BASE_NOW, 50),
          feeling: 'steady',
          rpe: 9,
        }),
        makeRealisticLevel3Session({
          id: 's-heavy-reps',
          date: hoursBefore(BASE_NOW, 50),
          feeling: 'steady',
          reps: 65,
        }),
        makeRealisticLevel3Session({
          id: 's-heavy-fatigued',
          date: hoursBefore(BASE_NOW, 50),
          feeling: 'fatigued',
        }),
      ]

      for (const session of heavyScenarios) {
        const res = evaluateBiologicalRhythm({
          check_in: makeCheckIn(),
          recent_sessions: [session],
          catalog: EXERCISES,
          now_iso: BASE_NOW,
        })
        expect(
          res.cumulative_fatigue.score,
          `Escenario ${session.id}`,
        ).toBeGreaterThanOrEqual(FATIGUE_EXTEND_72H_THRESHOLD)
        expect(res.level3_window_status).toBe('extended_to_72h_by_fatigue')
        expect(res.max_allowed_level).toBeLessThanOrEqual(2)
        expect(res.hours_remaining_for_level3).toBe(22)
      }

      // Baja carga real hace 50 h con recuperación óptima -> habilita Nivel 3
      const l3Light50h = makeRealisticLevel3Session({
        id: 's-light-50h',
        date: hoursBefore(BASE_NOW, 50),
        feeling: 'vital_elastic',
        rpe: 5,
        reps: 15,
      })
      const evalLight = evaluateBiologicalRhythm({
        check_in: makeCheckIn({ sleep_quality: 5, perceived_energy: 5 }),
        recent_sessions: [l3Light50h],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalLight.cumulative_fatigue.score).toBeLessThan(
        FATIGUE_EXTEND_72H_THRESHOLD,
      )
      expect(evalLight.level3_window_status).toBe('available')
      expect(evalLight.max_allowed_level).toBe(3)
      expect(evalLight.hours_remaining_for_level3).toBeNull()

      // Agenda L-X-V: L3 lunes (50 h, vital_elastic) + L1 martes suave (25 h, steady) -> habilita Nivel 3
      const l3Monday = makeRealisticLevel3Session({
        id: 'l3-mon',
        date: hoursBefore(BASE_NOW, 50),
        feeling: 'vital_elastic',
      })
      const l1TuesdayPlan = generateDailySession({
        check_in: makeCheckIn({ date: hoursBefore(BASE_NOW, 25) }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: hoursBefore(BASE_NOW, 25),
        requested_level: 1,
      })
      const l1Tuesday: WorkoutSessionLog = {
        id: 'l1-tue',
        date: hoursBefore(BASE_NOW, 25),
        level_executed: 1,
        blocks: l1TuesdayPlan.blocks.map((b) => ({ ...b, completed: true })),
        completed_decompression: true,
        post_session_feeling: 'steady',
      }

      const evalLxv = evaluateBiologicalRhythm({
        check_in: makeCheckIn({ sleep_quality: 4, perceived_energy: 4 }),
        recent_sessions: [l3Monday, l1Tuesday],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalLxv.cumulative_fatigue.score).toBeLessThan(
        FATIGUE_EXTEND_72H_THRESHOLD,
      )
      expect(evalLxv.level3_window_status).toBe('available')
      expect(evalLxv.max_allowed_level).toBe(3)

      // L3 hace 50 h sin reps/RPE pero sueño=3 -> extended_to_72h_by_readiness
      const evalReadiness = evaluateBiologicalRhythm({
        check_in: makeCheckIn({ sleep_quality: 3, perceived_energy: 5 }),
        recent_sessions: [l3Monday],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalReadiness.level3_window_status).toBe(
        'extended_to_72h_by_readiness',
      )
      expect(evalReadiness.max_allowed_level).toBe(2)
      expect(evalReadiness.hours_remaining_for_level3).toBe(22)
    })

    it('aplica sessionRealIntensity homogéneamente en Niveles 1..3 e ignora absolutamente Nivel 0', () => {
      const levels: ActiveTrainingLevel[] = [1, 2, 3]
      for (const level of levels) {
        const baseSession: WorkoutSessionLog = {
          id: `base-l${level}`,
          date: hoursBefore(BASE_NOW, 12),
          level_executed: level,
          blocks: [
            {
              phase: 'main_event',
              exercise_id: 'leon-hindu-pushups',
              planned_duration_sec: 120,
              stopping_criterion: 'technical_limit',
            },
          ],
          completed_decompression: true,
          post_session_feeling: 'steady',
        }
        const highSession: WorkoutSessionLog = {
          ...baseSession,
          id: `high-l${level}`,
          blocks: [{ ...baseSession.blocks[0], rpe: 9 }],
          notes: encodeSessionIntensityNotes('Sesión intensa', 80),
        }

        const fBase = computeCumulativeFatigue(
          [baseSession],
          CATALOG_BY_ID,
          BASE_NOW,
        )
        const fHigh = computeCumulativeFatigue(
          [highSession],
          CATALOG_BY_ID,
          BASE_NOW,
        )

        expect(fHigh.real_intensity_load).toBeGreaterThan(0)
        expect(fHigh.score).toBeGreaterThan(fBase.score)
      }

      // Nivel 0 Hibernación siempre aporta 0 incluso si viniera contaminado
      const level0Corrupt: WorkoutSessionLog = {
        id: 'hib-corrupt',
        date: hoursBefore(BASE_NOW, 5),
        level_executed: 0,
        blocks: [],
        completed_decompression: false,
        post_session_feeling: 'depleted',
        notes: '[origo:intensity v=1 reps=250]',
      }
      const f0 = computeCumulativeFatigue(
        [level0Corrupt],
        CATALOG_BY_ID,
        BASE_NOW,
      )
      expect(f0.score).toBe(0)
      expect(f0.real_intensity_load).toBe(0)
      expect(f0.systemic_load).toBe(0)
    })

    it('aplica tope semanal (3 en 168 h), 6 días consecutivos (D-6..D-1 y D-5..D) y límite de requested_level', () => {
      // 3 sesiones L3 dentro de (now - 168 h, now] bloquean L3
      const weeklySessions: WorkoutSessionLog[] = [
        makeRealisticLevel3Session({
          id: 'w1',
          date: hoursBefore(BASE_NOW, 73),
          feeling: 'vital_elastic',
        }),
        makeRealisticLevel3Session({
          id: 'w2',
          date: hoursBefore(BASE_NOW, 120),
          feeling: 'vital_elastic',
        }),
        makeRealisticLevel3Session({
          id: 'w3',
          date: hoursBefore(BASE_NOW, 167),
          feeling: 'vital_elastic',
        }),
      ]
      const evalCap = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: weeklySessions,
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalCap.level3_sessions_last_7_days).toBe(3)
      expect(evalCap.level3_window_status).toBe('blocked_weekly_cap')
      expect(evalCap.max_allowed_level).toBe(2)

      // La 3.ª sesión exactamente a las 168 h queda fuera de la ventana semiabierta
      const boundaryWeekly: WorkoutSessionLog[] = [
        weeklySessions[0],
        weeklySessions[1],
        makeRealisticLevel3Session({
          id: 'w3-exact-168',
          date: hoursBefore(BASE_NOW, 168),
          feeling: 'vital_elastic',
        }),
      ]
      const evalBoundary = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: boundaryWeekly,
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalBoundary.level3_sessions_last_7_days).toBe(2)
      expect(evalBoundary.level3_window_status).toBe('available')

      // 6 días consecutivos D-6..D-1 -> Nivel 0
      const streakPrev6: WorkoutSessionLog[] = [1, 2, 3, 4, 5, 6].map((d) => ({
        id: `day-${d}`,
        date: daysBefore(BASE_NOW, d),
        level_executed: 1,
        blocks: [],
        completed_decompression: true,
        post_session_feeling: 'vital_elastic',
      }))
      const evalStreakPrev = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: streakPrev6,
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalStreakPrev.consecutive_active_days).toBe(6)
      expect(evalStreakPrev.max_allowed_level).toBe(0)
      expect(evalStreakPrev.triggered_rules).toContain('consecutive_6_days')

      // 6 días consecutivos incluyendo hoy D-5..D -> Nivel 0
      const streakInclToday: WorkoutSessionLog[] = [0, 1, 2, 3, 4, 5].map(
        (d) => ({
          id: `day-t-${d}`,
          date:
            d === 0
              ? hoursBefore(BASE_NOW, 2)
              : daysBefore(BASE_NOW, d),
          level_executed: 1,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'vital_elastic',
        }),
      )
      const evalStreakToday = evaluateBiologicalRhythm({
        check_in: makeCheckIn(),
        recent_sessions: streakInclToday,
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(evalStreakToday.consecutive_active_days).toBe(6)
      expect(evalStreakToday.max_allowed_level).toBe(0)

      // requested_level nunca supera max_allowed_level
      const cappedPlan = generateDailySession({
        check_in: makeCheckIn({ sleep_quality: 1, perceived_energy: 2 }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
        requested_level: 3,
      })
      expect(cappedPlan.effective_level).toBe(0)
      expect(cappedPlan.blocks).toHaveLength(0)
      expect(cappedPlan.mechanical_vector).toBeNull()
    })
  })

  describe('4. Semáforo Corporal de 10 Zonas (Rojo, Naranja, Amarillo)', () => {
    it('garantiza impacto 0 y las 3 fases sin inanición para las 10 zonas individuales en Rojo con ["none"]', () => {
      const dates = [
        '2026-12-01T10:00:00.000Z',
        '2026-12-02T10:00:00.000Z',
        '2026-12-03T10:00:00.000Z',
      ]

      // Historial que penaliza los únicos candidatos de main_event para hips/core/lower_back
      const penalizingHistory: WorkoutSessionLog[] = [
        {
          id: 'pen-1',
          date: hoursBefore(dates[0], 26),
          level_executed: 1,
          blocks: [
            {
              phase: 'main_event',
              exercise_id: 'exp-contrology-breaststroke-glide',
              planned_duration_sec: 60,
              stopping_criterion: 'breath_flow',
            },
            {
              phase: 'main_event',
              exercise_id: 'mob-atg-ankle-knee-glide',
              planned_duration_sec: 60,
              stopping_criterion: 'breath_flow',
            },
          ],
          completed_decompression: true,
          post_session_feeling: 'vital_elastic',
        },
      ]

      for (const zone of BODY_ZONES) {
        for (const date of dates) {
          const plan = generateDailySession({
            check_in: makeCheckIn({
              date,
              zones_status: makeZones({ [zone]: 3 }),
            }),
            recent_sessions: penalizingHistory,
            available_equipment: ['none'],
            catalog: EXERCISES,
            now_iso: date,
          })

          expect(
            plan.effective_level,
            `Rojo único en ${zone} (${date})`,
          ).toBeGreaterThanOrEqual(1)
          expect(plan.effective_level).toBeLessThanOrEqual(2)
          assertActiveSessionInvariants(plan, ['none'])

          for (const block of plan.blocks) {
            const ex = getExerciseById(block.exercise_id)
            expect(ex?.involved_zones[zone]).toBe(0)
          }
        }
      }
    })

    it('degrada de forma segura a Nivel 0 (Hibernación) en pares de 2 zonas en Rojo sin cobertura y en 10 zonas en Rojo', () => {
      // Par sin cobertura con ['none']: shoulders + hips
      const pairPlan = generateDailySession({
        check_in: makeCheckIn({
          zones_status: makeZones({ shoulders: 3, hips: 3 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(pairPlan.recommended_level).toBe(2)
      expect(pairPlan.effective_level).toBe(0)
      expect(pairPlan.mechanical_vector).toBeNull()
      expect(pairPlan.blocks).toHaveLength(0)
      expect(pairPlan.traces).toHaveLength(0)
      expect(pairPlan.estimated_duration_sec).toBe(0)
      expect(pairPlan.hibernation_guidance?.optional_breath_exercise_id).toBe(
        HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID,
      )

      // 10 zonas en Rojo -> Nivel 0 directo sin crashear
      const allRedZones = makeZones(
        Object.fromEntries(BODY_ZONES.map((z) => [z, 3])) as Partial<
          Record<BodyZone, ZoneStatus>
        >,
      )
      const allRedPlan = generateDailySession({
        check_in: makeCheckIn({ zones_status: allRedZones }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(allRedPlan.effective_level).toBe(0)
      expect(allRedPlan.mechanical_vector).toBeNull()
      expect(allRedPlan.blocks).toHaveLength(0)
      expect(allRedPlan.traces).toHaveLength(0)
      expect(allRedPlan.hibernation_guidance?.optional_breath_exercise_id).toBe(
        HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID,
      )
    })

    it('distingue ramas de >= 3 zonas en Rojo: Nivel 1 con cobertura y buen sueño vs. Nivel 0 con sueño bajo o >= 5 Rojo', () => {
      // 3 zonas en Rojo con cobertura segura con ['none'] (neck + elbows + wrists)
      const threeRedCovered = generateDailySession({
        check_in: makeCheckIn({
          sleep_quality: 5,
          perceived_energy: 5,
          zones_status: makeZones({ neck: 3, elbows: 3, wrists: 3 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(threeRedCovered.recommended_level).toBe(1)
      expect(threeRedCovered.effective_level).toBe(1)
      expect(threeRedCovered.mechanical_vector).toBeNull()
      assertActiveSessionInvariants(threeRedCovered, ['none'])
      for (const block of threeRedCovered.blocks) {
        const ex = getExerciseById(block.exercise_id)
        expect(ex?.involved_zones.neck).toBe(0)
        expect(ex?.involved_zones.elbows).toBe(0)
        expect(ex?.involved_zones.wrists).toBe(0)
      }

      // Mismas 3 zonas en Rojo + sueño <= 2 -> Nivel 0
      const threeRedLowSleep = generateDailySession({
        check_in: makeCheckIn({
          sleep_quality: 2,
          perceived_energy: 4,
          zones_status: makeZones({ neck: 3, elbows: 3, wrists: 3 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(threeRedLowSleep.effective_level).toBe(0)
      expect(threeRedLowSleep.blocks).toHaveLength(0)

      // 5 zonas en Rojo -> Nivel 0
      const fiveRed = generateDailySession({
        check_in: makeCheckIn({
          zones_status: makeZones({
            neck: 3,
            elbows: 3,
            wrists: 3,
            ankles: 3,
            knees: 3,
          }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(fiveRed.effective_level).toBe(0)
      expect(fiveRed.blocks).toHaveLength(0)
    })

    it('en Naranja sustituye impacto >= 2, bloquea elásticos en la zona, añade flushing acotado y avisa si Rojo impide flushing', () => {
      const orangePlan = generateDailySession({
        check_in: makeCheckIn({
          zones_status: makeZones({ knees: 2, wrists: 2 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })

      assertActiveSessionInvariants(orangePlan, ['none'])

      for (const block of orangePlan.blocks) {
        const ex = getExerciseById(block.exercise_id)
        expect(ex).toBeDefined()
        if (!ex) continue
        expect(ex.involved_zones.knees).toBeLessThanOrEqual(1)
        expect(ex.involved_zones.wrists).toBeLessThanOrEqual(1)
        if (block.stopping_criterion === 'elastic_freshness') {
          expect(ex.involved_zones.knees).toBe(0)
          expect(ex.involved_zones.wrists).toBe(0)
        }
      }

      // Verificar cobertura de flushing (impact === 1) en stalking_dns o feline_decompression
      const flushingBlocks = orangePlan.blocks.filter(
        (b) => b.phase === 'stalking_dns' || b.phase === 'feline_decompression',
      )
      expect(
        flushingBlocks.some(
          (b) => getExerciseById(b.exercise_id)?.involved_zones.knees === 1,
        ),
      ).toBe(true)
      expect(
        flushingBlocks.some(
          (b) => getExerciseById(b.exercise_id)?.involved_zones.wrists === 1,
        ),
      ).toBe(true)

      const extraFlushingTraces = orangePlan.traces.filter(
        (t) => t.selection_source === 'orange_flushing',
      )
      expect(extraFlushingTraces.length).toBeLessThanOrEqual(3)

      // Combinación shoulders=3 + wrists=2 con ['none']: no existe flushing seguro para wrists con shoulders===0
      const blockedFlushPlan = generateDailySession({
        check_in: makeCheckIn({
          zones_status: makeZones({ shoulders: 3, wrists: 2 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      assertActiveSessionInvariants(blockedFlushPlan, ['none'])
      for (const block of blockedFlushPlan.blocks) {
        const ex = getExerciseById(block.exercise_id)
        expect(ex?.involved_zones.shoulders).toBe(0)
        expect(ex?.involved_zones.wrists).toBeLessThanOrEqual(1)
      }
      expect(
        blockedFlushPlan.adaptations_summary.some((msg) =>
          msg.toLowerCase().includes('flushing'),
        ),
      ).toBe(true)
    })

    it('en Amarillo aplica -15 % solo en main_event (Nivel 2) y en Nivel 3 evita excéntricos impact=3 y acota +60 s/bloque y +180 s/sesión', () => {
      // Nivel 2 (forzado por sueño=2): verificar computeAdjustedDurationSec -15 % solo en main_event
      const sampleMain = getExerciseById('leon-hindu-pushups')
      expect(sampleMain).toBeDefined()
      if (sampleMain) {
        const yellowShoulders = summarizeTrafficLight(
          makeZones({ shoulders: 1 }),
        )
        const safetyL2 = evaluateExerciseSafety(
          sampleMain,
          yellowShoulders,
          2,
        )
        expect(safetyL2.allowed).toBe(true)
        expect(safetyL2.yellow_affected_zones).toContain('shoulders')

        const durMainGreen = computeAdjustedDurationSec(
          sampleMain,
          2,
          'main_event',
          evaluateExerciseSafety(sampleMain, summarizeTrafficLight(makeZones()), 2),
        )
        const durMainYellow = computeAdjustedDurationSec(
          sampleMain,
          2,
          'main_event',
          safetyL2,
        )
        expect(durMainYellow).toBe(Math.max(30, Math.round(durMainGreen * 0.85)))

        const durStalkingYellow = computeAdjustedDurationSec(
          sampleMain,
          2,
          'stalking_dns',
          safetyL2,
        )
        expect(durStalkingYellow).toBe(sampleMain.default_duration_sec)
      }

      // Nivel 3 con 5 zonas en Amarillo: sin picos excéntricos impact=3, máx +60 s por bloque y máx +180 s total
      const yellowZonesL3 = makeZones({
        neck: 1,
        shoulders: 1,
        elbows: 1,
        wrists: 1,
        core: 1,
      })
      const planL3Yellow = generateDailySession({
        check_in: makeCheckIn({ zones_status: yellowZonesL3 }),
        recent_sessions: [],
        available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })

      expect(planL3Yellow.effective_level).toBe(3)
      assertActiveSessionInvariants(planL3Yellow, [
        'none',
        'pullup_bar',
        'hill_or_stairs',
      ])

      const yellowList: BodyZone[] = [
        'neck',
        'shoulders',
        'elbows',
        'wrists',
        'core',
      ]
      let totalYellowBonusSec = 0

      planL3Yellow.blocks.forEach((block, idx) => {
        const ex = getExerciseById(block.exercise_id)
        expect(ex).toBeDefined()
        if (!ex) return

        if (
          block.stopping_criterion === 'velocity_drop' ||
          block.stopping_criterion === 'elastic_freshness'
        ) {
          for (const yz of yellowList) {
            expect(ex.involved_zones[yz]).toBeLessThan(3)
          }
        }

        const trace = planL3Yellow.traces[idx]
        if (trace.selection_source === 'yellow_l3_mobility') {
          expect(block.planned_duration_sec).toBe(60)
          totalYellowBonusSec += 60
        } else if (
          block.phase !== 'main_event' &&
          block.planned_duration_sec > ex.default_duration_sec
        ) {
          const delta = block.planned_duration_sec - ex.default_duration_sec
          expect(delta).toBe(60)
          totalYellowBonusSec += delta
        }
      })

      expect(totalYellowBonusSec).toBeGreaterThan(0)
      expect(totalYellowBonusSec).toBeLessThanOrEqual(180)
    })
  })

  describe('5. Equipamiento, Rotación de Vectores, Frescura Elástica y Bloque Único', () => {
    it('respeta perfiles ["none"], Parque y ["none", "rope", "sled"], devuelve mechanical_vector null en N0/N1 y rota en N2/N3', () => {
      const profiles: EquipmentType[][] = [
        ['none'],
        ['none', 'pullup_bar', 'hill_or_stairs'],
        ['none', 'rope', 'sled'],
      ]

      for (const eq of profiles) {
        const planL3 = generateDailySession({
          check_in: makeCheckIn(),
          recent_sessions: [],
          available_equipment: eq,
          catalog: EXERCISES,
          now_iso: BASE_NOW,
        })
        expect(planL3.effective_level).toBe(3)
        expect(planL3.mechanical_vector).not.toBeNull()
        assertActiveSessionInvariants(planL3, eq)

        const planL1 = generateDailySession({
          check_in: makeCheckIn(),
          recent_sessions: [],
          available_equipment: eq,
          catalog: EXERCISES,
          now_iso: BASE_NOW,
          requested_level: 1,
        })
        expect(planL1.effective_level).toBe(1)
        expect(planL1.mechanical_vector).toBeNull()
        assertActiveSessionInvariants(planL1, eq)
        // Nivel 1 sin velocity_drop ni elastic_freshness
        for (const block of planL1.blocks) {
          expect(block.stopping_criterion).not.toBe('elastic_freshness')
          if (block.phase === 'main_event') {
            expect(block.stopping_criterion).not.toBe('velocity_drop')
          }
        }
      }

      // Rotación determinista entre sesiones consecutivas L2/L3
      const v1 = selectMechanicalVector([], CATALOG_BY_ID, BASE_NOW)
      expect(MECHANICAL_VECTORS).toContain(v1)

      const firstPlan = generateDailySession({
        check_in: makeCheckIn({ date: daysBefore(BASE_NOW, 4) }),
        recent_sessions: [],
        available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: daysBefore(BASE_NOW, 4),
      })
      const firstLog: WorkoutSessionLog = {
        id: 'rot-1',
        date: daysBefore(BASE_NOW, 4),
        level_executed: 3,
        blocks: firstPlan.blocks,
        completed_decompression: true,
        post_session_feeling: 'vital_elastic',
      }
      const nextVector = selectMechanicalVector(
        [firstLog],
        CATALOG_BY_ID,
        BASE_NOW,
      )
      expect(nextVector).not.toBe(firstPlan.mechanical_vector)

      // Fallback cuando los bloques no resuelven ningún patrón del vector
      const emptyLog: WorkoutSessionLog = {
        id: 'rot-empty',
        date: daysBefore(BASE_NOW, 4),
        level_executed: 2,
        blocks: [
          {
            phase: 'main_event',
            exercise_id: 'id-inexistente',
            planned_duration_sec: 60,
            stopping_criterion: 'technical_limit',
          },
        ],
        completed_decompression: true,
        post_session_feeling: 'steady',
      }
      expect(
        selectMechanicalVector([emptyLog], CATALOG_BY_ID, BASE_NOW),
      ).toBe(v1)
    })

    it('coloca elastic_freshness solo en índice 0 en fresco, omite Slot 0 si tren inferior Amarillo o core Naranja, y no infla sprints cortos', () => {
      // Tren inferior Verde + core Verde en Nivel 3 -> bloque elástico en índice 0 de main_event
      const freshL3 = generateDailySession({
        check_in: makeCheckIn(),
        recent_sessions: [],
        available_equipment: ['none', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      const mainFresh = freshL3.blocks.filter((b) => b.phase === 'main_event')
      expect(mainFresh[0].stopping_criterion).toBe('elastic_freshness')
      expect(mainFresh).toHaveLength(4)

      // Tren inferior en Amarillo en Nivel 2 -> 0 bloques elastic_freshness
      const yellowAnkleL2 = generateDailySession({
        check_in: makeCheckIn({
          sleep_quality: 2,
          perceived_energy: 4,
          zones_status: makeZones({ ankles: 1 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(yellowAnkleL2.effective_level).toBe(2)
      expect(
        yellowAnkleL2.blocks.some(
          (b) => b.stopping_criterion === 'elastic_freshness',
        ),
      ).toBe(false)

      // Core en Naranja con tren inferior Verde -> Slot 0 omitido limpiamente sin 4.º bloque extra
      const orangeCore = generateDailySession({
        check_in: makeCheckIn({
          zones_status: makeZones({ core: 2 }),
        }),
        recent_sessions: [],
        available_equipment: ['none'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      const mainOrangeCore = orangeCore.blocks.filter(
        (b) => b.phase === 'main_event',
      )
      expect(
        mainOrangeCore.some((b) => b.stopping_criterion === 'elastic_freshness'),
      ).toBe(false)
      expect(mainOrangeCore).toHaveLength(3)

      // Sprints cortos (<= 45 s o velocity_drop) no se inflan a 90 s en Nivel 3
      const hillSprint = getExerciseById('equip-hill-predator-sprint')
      expect(hillSprint).toBeDefined()
      if (hillSprint) {
        const durL3 = computeAdjustedDurationSec(
          hillSprint,
          3,
          'main_event',
          evaluateExerciseSafety(hillSprint, summarizeTrafficLight(makeZones()), 3),
        )
        expect(durL3).toBe(Math.min(120, Math.round(hillSprint.default_duration_sec * 1.4)))
        expect(durL3).toBeLessThan(90)
      }
    })

    it('evita que el tope residual (-30) degrade Nivel 3 a repetir ejercicios suaves de Nivel 1 tras una sesión reciente', () => {
      const l1Recent = generateDailySession({
        check_in: makeCheckIn({ date: hoursBefore(BASE_NOW, 20) }),
        recent_sessions: [],
        available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: hoursBefore(BASE_NOW, 20),
        requested_level: 1,
      })
      const l1Log: WorkoutSessionLog = {
        id: 'recent-l1',
        date: hoursBefore(BASE_NOW, 20),
        level_executed: 1,
        blocks: l1Recent.blocks,
        completed_decompression: true,
        post_session_feeling: 'vital_elastic',
      }
      const l1MainIds = new Set(
        l1Recent.blocks
          .filter((b) => b.phase === 'main_event')
          .map((b) => b.exercise_id),
      )

      const freshL3 = generateDailySession({
        check_in: makeCheckIn(),
        recent_sessions: [l1Log],
        available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: BASE_NOW,
      })
      expect(freshL3.effective_level).toBe(3)
      const l3Main = freshL3.blocks.filter((b) => b.phase === 'main_event')
      for (const block of l3Main) {
        expect(l1MainIds.has(block.exercise_id)).toBe(false)
      }
    })
  })
})
