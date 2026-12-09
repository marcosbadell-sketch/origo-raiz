import { describe, expect, it } from 'vitest'
import { EXERCISES, getExerciseById } from '../data/exercises'
import type {
  BodyCheckIn,
  BodyZone,
  BodyZoneStatusMap,
  WorkoutBlock,
  WorkoutSessionLog,
  ZoneStatus,
} from '../types/domain'
import {
  evaluateBiologicalRhythm,
  REP_THRESHOLDS_BY_LEVEL,
} from './biologicalRhythm'
import {
  beginBlockCountdown,
  BLOCK_PREP_DURATION_SEC,
  buildWorkoutSessionLogInput,
  clampSafeBlockDuration,
  completeCurrentBlock,
  computeCompletedDecompression,
  confirmPhaseReview,
  createHuntSessionState,
  endSessionEarly,
  evaluateSessionPerformanceComparison,
  getBlockCaptureMode,
  getHuntClockSnapshot,
  getPhaseReviewSummary,
  getPrepDurationSec,
  hasCompletedMainEventBlock,
  HUNT_CUE_PRECEDENCE,
  MAX_SAFE_BLOCK_DURATION_SEC,
  pauseHuntSession,
  PREP_TRANSITION_MAX_OVERSHOOT_MS,
  resolveHuntMainEventReps,
  resumeHuntSession,
  shouldAutoSaveOnCompletion,
  skipCurrentBlock,
  startBlockNow,
  tickHuntSession,
  type HuntCueEvent,
  type HuntSessionState,
} from './huntTimer'
import {
  encodeSessionIntensityNotes,
  isRepBasedBlock,
  isRepBasedExercise,
  isRunPaceDropBlock,
  isRunPaceDropExercise,
  isSideSwitchExercise,
  isValidBlockReps,
  isValidPaceDrops,
  isValidRunEffortQuality,
  MAX_BLOCK_REPS_ENTRIES,
  parseSessionBlockReps,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRunQuality,
  resolveMainEventRepsFromBlocks,
  RUN_PACE_DROP_EXERCISE_IDS,
  SIDE_SWITCH_EXERCISE_IDS,
  TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS,
} from './sessionIntensity'
import {
  generateDailySession,
  type GeneratedBlockTrace,
  type GeneratedSessionPlan,
} from './workoutGenerator'

const BASE_ISO = '2026-12-07T10:00:00.000Z'
const BASE_MS = Date.parse(BASE_ISO)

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
    id: 'ci-hunt-1',
    date: BASE_ISO,
    sleep_quality: 5,
    perceived_energy: 5,
    zones_status: makeZones(),
    ...overrides,
  }
}

function makeCustomPlan(params: {
  level?: 0 | 1 | 2 | 3
  blocks: WorkoutBlock[]
  traces?: GeneratedBlockTrace[]
  generatedAt?: string
  checkInId?: string
}): GeneratedSessionPlan {
  const basePlan = generateDailySession({
    check_in: makeCheckIn({ id: params.checkInId ?? 'checkin-readonly-synthetic' }),
    recent_sessions: [],
    available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
    catalog: EXERCISES,
    now_iso: params.generatedAt ?? BASE_ISO,
  })

  const traces: GeneratedBlockTrace[] =
    params.traces ??
    params.blocks.map((block, index) => ({
      phase: block.phase,
      slot_label: `Bloque ${index + 1}`,
      exercise_id: block.exercise_id,
      selection_source: 'direct_slot',
      triggered_by_zones: [],
      reason: 'Bloque de prueba',
    }))

  const level = params.level ?? 3

  return {
    ...basePlan,
    generated_at: params.generatedAt ?? BASE_ISO,
    check_in_id: params.checkInId ?? 'checkin-readonly-synthetic',
    effective_level: level,
    blocks: params.blocks,
    traces,
    estimated_duration_sec: params.blocks.reduce(
      (sum, block) => sum + block.planned_duration_sec,
      0,
    ),
  }
}

function makeThreePhasePlan(): GeneratedSessionPlan {
  const blocks: WorkoutBlock[] = [
    {
      phase: 'stalking_dns',
      exercise_id: 'exp-dns-three-month-supine',
      planned_duration_sec: 30,
      stopping_criterion: 'breath_flow',
    },
    {
      phase: 'stalking_dns',
      exercise_id: 'dns-quadruped-rocking',
      planned_duration_sec: 15,
      stopping_criterion: 'breath_flow',
    },
    {
      phase: 'main_event',
      exercise_id: 'leon-predator-sprint',
      planned_duration_sec: 35,
      stopping_criterion: 'elastic_freshness',
    },
    {
      phase: 'main_event',
      exercise_id: 'leon-pullups-passive-hang',
      planned_duration_sec: 40,
      stopping_criterion: 'velocity_drop',
    },
    {
      phase: 'feline_decompression',
      exercise_id: 'feline-knight-psoas-lunge',
      planned_duration_sec: 20,
      stopping_criterion: 'breath_flow',
    },
    {
      phase: 'feline_decompression',
      exercise_id: 'feline-cat-cow-breath',
      planned_duration_sec: 20,
      stopping_criterion: 'breath_flow',
    },
  ]

  return makeCustomPlan({ level: 3, blocks })
}

function stepSeconds(
  initialState: HuntSessionState,
  startMs: number,
  secondsCount: number,
): { state: HuntSessionState; emitted: Array<{ sec: number; cues: HuntCueEvent[] }> } {
  let state = initialState
  const emitted: Array<{ sec: number; cues: HuntCueEvent[] }> = []

  for (let sec = 1; sec <= secondsCount; sec += 1) {
    const res = tickHuntSession(state, startMs + sec * 1000)
    state = res.state
    if (res.cues.length > 0) {
      emitted.push({ sec, cues: res.cues })
    }
  }

  return { state, emitted }
}

describe('ORIGO (RAÍZ) — Etapa 3: sessionIntensity (block_reps/pace_drops/run_quality), huntTimer por fases y comparativa', () => {
  describe('1. Clasificación de ejercicios y codecs block_reps / pace_drops / run_quality', () => {
    it('clasifica de forma mutuamente excluyente repeticiones (42), carrera/velocidad (5) y movilidad/isométricos', () => {
      expect(TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS.size).toBe(21)
      expect(RUN_PACE_DROP_EXERCISE_IDS.size).toBe(5)

      for (const id of TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS) {
        const found = getExerciseById(id)
        expect(found, `ID ${id} debe existir en EXERCISES`).toBeDefined()
        if (found) {
          expect(isRepBasedExercise(found)).toBe(false)
          expect(isRepBasedBlock(found, 'main_event')).toBe(false)
        }
      }

      for (const id of RUN_PACE_DROP_EXERCISE_IDS) {
        const found = getExerciseById(id)
        expect(found, `ID de carrera ${id} debe existir en EXERCISES`).toBeDefined()
        if (found) {
          expect(isRunPaceDropExercise(found)).toBe(true)
          expect(isRunPaceDropBlock(found, 'main_event')).toBe(true)
          expect(isRunPaceDropBlock(found, 'stalking_dns')).toBe(false)
          expect(isRunPaceDropBlock(found, 'feline_decompression')).toBe(false)
          expect(isRepBasedExercise(found)).toBe(false)
          expect(getBlockCaptureMode(found.id, 'main_event')).toBe('pace_drops')
        }
      }

      let repBasedCount = 0
      let runDropCount = 0
      for (const exercise of EXERCISES) {
        if (
          exercise.primary_pattern === 'mobility' ||
          exercise.origin === 'feline_stretch'
        ) {
          expect(isRepBasedExercise(exercise)).toBe(false)
          expect(isRunPaceDropExercise(exercise)).toBe(false)
        }

        expect(isRepBasedBlock(exercise, 'stalking_dns')).toBe(false)
        expect(isRepBasedBlock(exercise, 'feline_decompression')).toBe(false)
        expect(getBlockCaptureMode(exercise.id, 'stalking_dns')).toBe('none')
        expect(getBlockCaptureMode(exercise.id, 'feline_decompression')).toBe(
          'none',
        )

        if (isRepBasedExercise(exercise)) {
          repBasedCount += 1
          expect(isRunPaceDropExercise(exercise)).toBe(false)
          expect(getBlockCaptureMode(exercise.id, 'main_event')).toBe('reps')
        }
        if (isRunPaceDropExercise(exercise)) {
          runDropCount += 1
        }
      }

      expect(repBasedCount).toBe(42)
      expect(runDropCount).toBe(5)
      expect(getBlockCaptureMode('primal-offset-carry', 'main_event')).toBe('none')
    })

    it('codifica, decodifica block_reps + pace_drops + run_quality en orden ASCII y preserva parseSessionIntensityNotes', () => {
      expect(isValidBlockReps(1)).toBe(true)
      expect(isValidBlockReps(500)).toBe(true)
      expect(isValidBlockReps(0)).toBe(false)
      expect(isValidPaceDrops(0)).toBe(true)
      expect(isValidPaceDrops(50)).toBe(true)
      expect(isValidPaceDrops(-1)).toBe(false)
      expect(isValidPaceDrops(51)).toBe(false)
      expect(isValidRunEffortQuality('sharp')).toBe(true)
      expect(isValidRunEffortQuality('moderate_drop')).toBe(true)
      expect(isValidRunEffortQuality('heavy_drop')).toBe(true)
      expect(isValidRunEffortQuality('invalid')).toBe(false)

      const largeMap: Record<string, number> = {}
      for (let i = MAX_BLOCK_REPS_ENTRIES; i >= 1; i -= 1) {
        const suffix = String(i).padStart(2, '0')
        const longId = `ex-${suffix}-${'a'.repeat(55)}`
        largeMap[longId] = i * 10
      }

      const encoded = encodeSessionIntensityNotes(
        'Párrafo 1\n\nPárrafo 2',
        420,
        largeMap,
        { 'leon-predator-sprint': 0, 'equip-hill-predator-sprint': 2 },
        {
          'leon-predator-sprint': 'sharp',
          'equip-hill-predator-sprint': 'moderate_drop',
        },
      )
      expect(encoded).toBeDefined()
      expect(encoded!.length).toBeGreaterThan(1000)

      // parseSessionIntensityNotes mantiene exactamente 2 campos y limpia los 4 marcadores
      expect(parseSessionIntensityNotes(encoded)).toEqual({
        user_notes: 'Párrafo 1\n\nPárrafo 2',
        main_event_reps: 420,
      })

      const decodedReps = parseSessionBlockReps(encoded)
      const repKeys = Object.keys(decodedReps)
      expect(repKeys).toHaveLength(16)
      expect(repKeys).toEqual([...repKeys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)))

      const decodedDrops = parseSessionPaceDrops(encoded)
      expect(decodedDrops).toEqual({
        'equip-hill-predator-sprint': 2,
        'leon-predator-sprint': 0,
      })

      const decodedQuality = parseSessionRunQuality(encoded)
      expect(decodedQuality).toEqual({
        'equip-hill-predator-sprint': 'moderate_drop',
        'leon-predator-sprint': 'sharp',
      })
      expect(Object.keys(decodedQuality)).toEqual([
        'equip-hill-predator-sprint',
        'leon-predator-sprint',
      ])

      // Idempotencia estricta y limpieza de los 4 marcadores
      const reEncoded = encodeSessionIntensityNotes(
        encoded,
        420,
        largeMap,
        decodedDrops,
        decodedQuality,
      )
      expect(reEncoded).toBe(encoded)
      expect(encodeSessionIntensityNotes(encoded, null, null, null, null)).toBe(
        'Párrafo 1\n\nPárrafo 2',
      )
    })

    it('aplica validación atómica todo-o-nada en block_reps/pace_drops/run_quality y resiste ReDoS O(n)', () => {
      const withCorrupt = [
        'Nota limpia',
        '[origo:block_reps v=1 ]',
        '[origo:pace_drops v=1 ]',
        '[origo:run_quality v=1 ]',
        '[origo:block_reps v=1 pullup=14,squat=28]',
        '[origo:block_reps v=1 pullup=14,pullup=20]',
        '[origo:pace_drops v=1 leon-predator-sprint=0]',
        '[origo:pace_drops v=1 leon-predator-sprint=51]',
        '[origo:run_quality v=1 leon-predator-sprint=sharp]',
        '[origo:run_quality v=1 leon-predator-sprint=invalid]',
        '[origo:run_quality v=1 __proto__=sharp]',
      ].join('\n')

      expect(parseSessionBlockReps(withCorrupt)).toEqual({
        pullup: 14,
        squat: 28,
      })
      expect(parseSessionPaceDrops(withCorrupt)).toEqual({
        'leon-predator-sprint': 0,
      })
      expect(parseSessionRunQuality(withCorrupt)).toEqual({
        'leon-predator-sprint': 'sharp',
      })
      expect(parseSessionIntensityNotes(withCorrupt)).toEqual({
        user_notes: 'Nota limpia',
        main_event_reps: null,
      })

      const unclosedQuality = '[origo:run_quality v=1 '.repeat(600)
      expect(parseSessionIntensityNotes(unclosedQuality).user_notes).toBe(
        unclosedQuality.trim(),
      )
      expect(parseSessionRunQuality(unclosedQuality)).toEqual({})
    })

    it('aplica resolveMainEventRepsFromBlocks con cobertura completa, tope 500 y protección parcial < high', () => {
      expect(resolveMainEventRepsFromBlocks({ a: 14, b: 28 }, null)).toBe(42)
      expect(
        resolveMainEventRepsFromBlocks({ a: 300, b: 280 }, null, {
          completeCoverage: true,
        }),
      ).toBe(500)
      expect(
        resolveMainEventRepsFromBlocks({ pullups: 14 }, null, {
          completeCoverage: false,
          minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[3].high,
        }),
      ).toBeNull()
      expect(
        resolveMainEventRepsFromBlocks({ jumps: 60 }, null, {
          completeCoverage: false,
          minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[3].high,
        }),
      ).toBe(60)
      expect(resolveMainEventRepsFromBlocks({}, 36)).toBe(36)
      expect(resolveMainEventRepsFromBlocks(null, 0)).toBeNull()
    })
  })

  describe('2. Validación de entrada, saneamiento de duración y reglas no-op', () => {
    it('lanza RangeError ante entradas inválidas, arranca en ready y nunca hereda plan.check_in_id', () => {
      const validPlan = makeThreePhasePlan()

      expect(() =>
        createHuntSessionState({
          plan: makeCustomPlan({ level: 0, blocks: [] }),
          sessionId: 'session-1',
          nowMs: BASE_MS,
        }),
      ).toThrow(RangeError)

      expect(() =>
        createHuntSessionState({
          plan: { ...validPlan, blocks: [], traces: [] },
          sessionId: 'session-1',
          nowMs: BASE_MS,
        }),
      ).toThrow(RangeError)

      expect(() =>
        createHuntSessionState({
          plan: { ...validPlan, traces: validPlan.traces.slice(0, 1) },
          sessionId: 'session-1',
          nowMs: BASE_MS,
        }),
      ).toThrow(RangeError)

      expect(() =>
        createHuntSessionState({
          plan: validPlan,
          sessionId: '   ',
          nowMs: BASE_MS,
        }),
      ).toThrow(RangeError)

      expect(() =>
        createHuntSessionState({
          plan: validPlan,
          sessionId: 'session-1',
          nowMs: Number.NaN,
        }),
      ).toThrow(RangeError)

      const state = createHuntSessionState({
        plan: validPlan,
        sessionId: '  session-clean  ',
        nowMs: BASE_MS,
      })
      expect(state.session_id).toBe('session-clean')
      expect(state.status).toBe('ready')
      expect(state.segment_started_at_ms).toBeNull()
      expect(state.check_in_id).toBeUndefined()
      expect(state.captured_block_reps).toEqual({})
      expect(state.captured_block_pace_drops).toEqual({})
      expect(state.captured_run_quality).toEqual({})
      expect(state.items[0].capture_mode).toBe('none')
      expect(state.items[2].capture_mode).toBe('pace_drops')
      expect(state.items[3].capture_mode).toBe('reps')
    })

    it('aplica clampSafeBlockDuration defensivamente y actúa como identidad en planes reales de Etapa 2', () => {
      expect(clampSafeBlockDuration(0, 'velocity_drop')).toBe(1)
      expect(clampSafeBlockDuration(-20, 'breath_flow')).toBe(1)
      expect(clampSafeBlockDuration(Number.NaN, 'technical_limit')).toBe(1)
      expect(clampSafeBlockDuration(999, 'elastic_freshness')).toBe(
        MAX_SAFE_BLOCK_DURATION_SEC.elastic_freshness,
      )
      expect(clampSafeBlockDuration(999, 'breath_flow')).toBe(
        MAX_SAFE_BLOCK_DURATION_SEC.breath_flow,
      )

      const plan = generateDailySession({
        check_in: makeCheckIn({ zones_status: makeZones({ hips: 1 }) }),
        recent_sessions: [],
        available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
        catalog: EXERCISES,
        now_iso: BASE_ISO,
        requested_level: 3,
      })
      for (const block of plan.blocks) {
        expect(
          clampSafeBlockDuration(
            block.planned_duration_sec,
            block.stopping_criterion,
          ),
        ).toBe(block.planned_duration_sec)
      }
    })

    it('devuelve no-op { state, cues: [] } fuera de estado válido', () => {
      const plan = makeThreePhasePlan()
      const init = createHuntSessionState({
        plan,
        sessionId: 'sess-noop',
        nowMs: BASE_MS,
      })

      expect(getPrepDurationSec('stalking_dns')).toBe(BLOCK_PREP_DURATION_SEC)
      expect(getPrepDurationSec('main_event')).toBe(BLOCK_PREP_DURATION_SEC)
      expect(getPrepDurationSec('feline_decompression')).toBe(BLOCK_PREP_DURATION_SEC)
      expect(pauseHuntSession(init, BASE_MS + 1_000)).toEqual({ state: init, cues: [] })
      expect(resumeHuntSession(init, BASE_MS + 1_000)).toEqual({ state: init, cues: [] })
      expect(completeCurrentBlock(init, BASE_MS + 1_000)).toEqual({ state: init, cues: [] })
      expect(confirmPhaseReview(init, BASE_MS + 1_000)).toEqual({ state: init, cues: [] })
      expect(endSessionEarly(init, BASE_MS + 1_000)).toEqual({ state: init, cues: [] })

      const prep = beginBlockCountdown(init, BASE_MS + 1_000).state
      expect(beginBlockCountdown(prep, BASE_MS + 1_500)).toEqual({ state: prep, cues: [] })
    })
  })

  describe('3. Encadenamiento fluido dentro de cada fase + parada manual phase_review al final de cada fase', () => {
    it('encadena bloques fluidamente dentro de Fases 1, 2 y 3 con 5..1->Go y exige arranque manual al final de cada fase', () => {
      const plan = makeThreePhasePlan()
      let state = createHuntSessionState({
        plan,
        sessionId: 'sess-phase-flow',
        nowMs: BASE_MS,
      })

      // Inicio manual Fase 1: ready -> beginBlockCountdown (5, 4, 3, 2, 1 -> Go)
      expect(state.status).toBe('ready')
      const beginPhase1 = beginBlockCountdown(state, BASE_MS + 2_000)
      expect(beginPhase1.state.status).toBe('preparing')
      expect(beginPhase1.cues).toEqual([
        { kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' },
      ])

      const prep0 = stepSeconds(beginPhase1.state, BASE_MS + 2_000, 5)
      state = prep0.state
      expect(state.status).toBe('running')
      expect(prep0.emitted).toEqual([
        { sec: 1, cues: [{ kind: 'prep_countdown_tick', countdown_sec: 4, label: '4' }] },
        { sec: 2, cues: [{ kind: 'prep_countdown_tick', countdown_sec: 3, label: '3' }] },
        { sec: 3, cues: [{ kind: 'prep_countdown_tick', countdown_sec: 2, label: '2' }] },
        { sec: 4, cues: [{ kind: 'prep_countdown_tick', countdown_sec: 1, label: '1' }] },
        { sec: 5, cues: [{ kind: 'block_start', label: 'Go' }] },
      ])

      // Bloque 0 de Fase 1 (exp-dns-three-month-supine, bilateral de 30 s) acaba en 00:00 -> NO emite halfway_switch_side y encadena a Bloque 1
      const run0 = stepSeconds(state, BASE_MS + 7_000, 30)
      state = run0.state
      expect(state.current_index).toBe(1)
      expect(state.status).toBe('preparing')
      expect(state.items[0].outcome).toEqual({ completed: true, actual_duration_sec: 30 })
      expect(run0.emitted.some((e) => e.cues[0].kind === 'halfway_switch_side')).toBe(
        false,
      )
      expect(run0.emitted[run0.emitted.length - 1].cues).toEqual([
        { kind: 'block_next', label: 'Siguiente' },
      ])

      // Cuenta atrás automática de Bloque 1 (4, 3, 2, 1 -> Go) sin toque manual
      const prep1 = stepSeconds(state, BASE_MS + 37_000, 5)
      state = prep1.state
      expect(state.status).toBe('running')
      expect(prep1.emitted[prep1.emitted.length - 1].cues).toEqual([
        { kind: 'block_start', label: 'Go' },
      ])

      // Bloque 1 (ÚLTIMO de Fase 1) termina -> SE DETIENE en 'phase_review' (sin arrancar Fase 2)
      const run1 = stepSeconds(state, BASE_MS + 42_000, 15)
      state = run1.state
      expect(state.current_index).toBe(1)
      expect(state.status).toBe('phase_review')
      expect(state.segment_started_at_ms).toBeNull()
      expect(run1.emitted[run1.emitted.length - 1].cues).toEqual([
        { kind: 'phase_change', label: 'Siguiente' },
      ])

      const phase1Summary = getPhaseReviewSummary(state)
      expect(phase1Summary?.phase).toBe('stalking_dns')
      expect(phase1Summary?.next_phase).toBe('main_event')
      expect(phase1Summary?.completed_blocks).toBe(2)
      expect(phase1Summary?.has_capture_questions).toBe(false)
      expect(phase1Summary?.rep_items).toHaveLength(0)
      expect(phase1Summary?.run_items).toHaveLength(0)

      // En phase_review no se puede saltar (espera confirmación de fase)
      expect(skipCurrentBlock(state, BASE_MS + 60_000)).toEqual({
        state,
        cues: [],
      })

      // Usuario pulsa "Empezar Fase 2: Evento Principal (5 s)" -> arranca cuenta atrás 5..1->Go de Bloque 2 (sprint)
      const startPhase2 = confirmPhaseReview(
        state,
        BASE_MS + 70_000,
        undefined,
        'countdown',
      )
      state = startPhase2.state
      expect(state.current_index).toBe(2)
      expect(state.status).toBe('preparing')
      expect(startPhase2.cues).toEqual([
        { kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' },
      ])

      state = stepSeconds(state, BASE_MS + 70_000, 5).state
      expect(state.status).toBe('running')

      // Bloque 2 (sprint en main_event) cortado temprano a los 22 s -> encadena FLUIDAMENTE a Bloque 3 (dominadas) en 'preparing'
      const cut2 = completeCurrentBlock(state, BASE_MS + 97_000)
      state = cut2.state
      expect(state.current_index).toBe(3)
      expect(state.status).toBe('preparing')
      expect(state.items[2].outcome).toEqual({ completed: true, actual_duration_sec: 22 })
      expect(cut2.cues).toEqual([{ kind: 'block_next', label: 'Siguiente' }])

      state = stepSeconds(state, BASE_MS + 97_000, 5).state
      expect(state.status).toBe('running')

      // Bloque 3 (ÚLTIMO de Fase 2, dominadas) llega a 00:00 -> SE DETIENE en 'phase_review' de Fase 2
      const run3 = stepSeconds(state, BASE_MS + 102_000, 40)
      state = run3.state
      expect(state.current_index).toBe(3)
      expect(state.status).toBe('phase_review')
      expect(state.items[3].outcome).toEqual({ completed: true, actual_duration_sec: 40 })
      expect(run3.emitted[run3.emitted.length - 1].cues).toEqual([
        { kind: 'phase_change', label: 'Siguiente' },
      ])

      const phase2Summary = getPhaseReviewSummary(state)
      expect(phase2Summary?.phase).toBe('main_event')
      expect(phase2Summary?.next_phase).toBe('feline_decompression')
      expect(phase2Summary?.has_capture_questions).toBe(true)
      expect(phase2Summary?.rep_items.map((i) => i.planned_block.exercise_id)).toEqual([
        'leon-pullups-passive-hang',
      ])
      expect(phase2Summary?.run_items.map((i) => i.planned_block.exercise_id)).toEqual([
        'leon-predator-sprint',
      ])

      // Usuario parametriza Fase 2 (16 dominadas + 1 corte + calidad 'sharp') y pulsa "Empezar Fase 3"
      const startPhase3 = confirmPhaseReview(
        state,
        BASE_MS + 150_000,
        {
          block_reps: { 'leon-pullups-passive-hang': 16 },
          block_pace_drops: { 'leon-predator-sprint': 1 },
          block_run_quality: { 'leon-predator-sprint': 'sharp' },
        },
        'countdown',
      )
      state = startPhase3.state
      expect(state.current_index).toBe(4)
      expect(state.status).toBe('preparing')
      expect(state.captured_block_reps).toEqual({ 'leon-pullups-passive-hang': 16 })
      expect(state.captured_block_pace_drops).toEqual({ 'leon-predator-sprint': 1 })
      expect(state.captured_run_quality).toEqual({ 'leon-predator-sprint': 'sharp' })

      // Fase 3 encadena fluidamente Bloque 4 -> Bloque 5 y se detiene en phase_review de Fase 3 antes del cierre global
      state = stepSeconds(state, BASE_MS + 150_000, 5).state // Go Bloque 4
      state = stepSeconds(state, BASE_MS + 155_000, 20).state // Fin Bloque 4 -> preparing Bloque 5
      expect(state.current_index).toBe(5)
      expect(state.status).toBe('preparing')

      state = stepSeconds(state, BASE_MS + 175_000, 5).state // Go Bloque 5
      const finish5 = stepSeconds(state, BASE_MS + 180_000, 20)
      state = finish5.state
      expect(state.current_index).toBe(5)
      expect(state.status).toBe('phase_review')
      expect(finish5.emitted[finish5.emitted.length - 1].cues).toEqual([
        { kind: 'session_complete', label: 'Finalizado' },
      ])

      const phase3Summary = getPhaseReviewSummary(state)
      expect(phase3Summary?.phase).toBe('feline_decompression')
      expect(phase3Summary?.next_phase).toBeNull()
      expect(phase3Summary?.has_capture_questions).toBe(false)

      // Confirmar cierre de Fase 3 -> 'completed' con todas las capturas de Fase 2 preservadas
      const completedRes = confirmPhaseReview(state, BASE_MS + 205_000)
      state = completedRes.state
      expect(state.status).toBe('completed')
      expect(state.finished_at_ms).toBe(BASE_MS + 205_000)

      const autoPayload = buildWorkoutSessionLogInput(
        state,
        new Date(state.finished_at_ms!).toISOString(),
      )
      expect(autoPayload.block_reps).toEqual({ 'leon-pullups-passive-hang': 16 })
      expect(autoPayload.block_pace_drops).toEqual({ 'leon-predator-sprint': 1 })
      expect(autoPayload.block_run_quality).toEqual({ 'leon-predator-sprint': 'sharp' })
      // Sesión mixta (sprint + dominadas) con 16 < 50 -> main_event_reps: null para evitar -6
      expect(autoPayload.main_event_reps).toBeNull()
      expect(autoPayload.completed_decompression).toBe(true)
    })

    it('al saltar el último bloque de una fase detiene en phase_review excluyendo bloques saltados de las preguntas', () => {
      const plan = makeThreePhasePlan()
      let state = createHuntSessionState({
        plan,
        sessionId: 'sess-skip-phase',
        nowMs: BASE_MS,
      })

      // Saltar Bloque 0 de Fase 1 -> encadena a Bloque 1 en 'preparing'
      state = skipCurrentBlock(state, BASE_MS + 1_000).state
      expect(state.current_index).toBe(1)
      expect(state.status).toBe('preparing')

      // Saltar Bloque 1 (último de Fase 1) -> detiene en phase_review (sin saltar a Fase 2)
      state = skipCurrentBlock(state, BASE_MS + 2_000).state
      expect(state.status).toBe('phase_review')
      expect(getPhaseReviewSummary(state)?.completed_blocks).toBe(0)

      // Arrancar Fase 2 inmediato -> saltar sprint (Bloque 2), completar dominadas (Bloque 3)
      state = confirmPhaseReview(state, BASE_MS + 3_000, undefined, 'immediate').state
      expect(state.current_index).toBe(2)
      expect(state.status).toBe('running')

      state = skipCurrentBlock(state, BASE_MS + 4_000).state // sprint saltado -> preparing dominadas
      expect(state.current_index).toBe(3)
      expect(state.status).toBe('preparing')

      state = startBlockNow(state, BASE_MS + 5_000).state
      state = completeCurrentBlock(state, BASE_MS + 25_000).state
      expect(state.status).toBe('phase_review')

      // Solo dominadas completadas aparece en preguntas (sprint fue saltado -> run_items vacío)
      const summary = getPhaseReviewSummary(state)
      expect(summary?.rep_items.map((i) => i.planned_block.exercise_id)).toEqual([
        'leon-pullups-passive-hang',
      ])
      expect(summary?.run_items).toHaveLength(0)

      // Continuar sin anotar -> captured_block_reps vacío
      const nextPhase = confirmPhaseReview(state, BASE_MS + 28_000).state
      expect(nextPhase.current_index).toBe(4)
      expect(nextPhase.status).toBe('preparing')
      expect(nextPhase.captured_block_reps).toEqual({})
    })

    it('emite halfway_switch_side únicamente en ejercicios unilaterales/de dos lados (>= 30 s) y nunca en simétricos o bilaterales', () => {
      expect(SIDE_SWITCH_EXERCISE_IDS.size).toBe(20)
      for (const id of SIDE_SWITCH_EXERCISE_IDS) {
        const found = getExerciseById(id)
        expect(found, `ID unilateral ${id} debe existir en EXERCISES`).toBeDefined()
        if (found) {
          expect(isSideSwitchExercise(found)).toBe(true)
          expect(isSideSwitchExercise(found.id)).toBe(true)
        }
      }

      // Ejercicios simétricos, bilaterales o alternos continuos -> false
      const nonSideSwitchIds = [
        'leon-pullups-passive-hang',
        'leon-continuous-squats',
        'leon-explosive-pushups-plank',
        'leon-predator-sprint',
        'leon-split-lunges',
        'leon-climbers',
        'exp-dns-three-month-supine',
        'dns-quadruped-rocking',
        'exp-dns-dead-bug-press',
        'feline-cat-cow-breath',
        'feline-active-child-pose',
        'elastic-adumu-jumps',
      ]
      for (const id of nonSideSwitchIds) {
        const found = getExerciseById(id)
        expect(found, `ID simétrico ${id} debe existir en EXERCISES`).toBeDefined()
        expect(isSideSwitchExercise(id)).toBe(false)
        if (found) {
          expect(isSideSwitchExercise(found)).toBe(false)
        }
      }

      // Plan con 1 unilateral (>= 30 s), 1 bilateral (>= 30 s) y 1 unilateral corto (< 30 s)
      const sidePlan = makeCustomPlan({
        level: 2,
        blocks: [
          {
            phase: 'main_event',
            exercise_id: 'primal-offset-carry',
            planned_duration_sec: 40,
            stopping_criterion: 'technical_limit',
          },
          {
            phase: 'main_event',
            exercise_id: 'leon-pullups-passive-hang',
            planned_duration_sec: 40,
            stopping_criterion: 'velocity_drop',
          },
          {
            phase: 'feline_decompression',
            exercise_id: 'feline-knight-psoas-lunge',
            planned_duration_sec: 20,
            stopping_criterion: 'breath_flow',
          },
        ],
      })

      let state = createHuntSessionState({
        plan: sidePlan,
        sessionId: 'sess-side-switch-test',
        nowMs: BASE_MS,
      })

      // 1) Bloque unilateral de 40 s -> emite exactamente 1 'halfway_switch_side' a los 20 s
      state = startBlockNow(state, BASE_MS).state
      const unilateralRun = stepSeconds(state, BASE_MS, 40)
      const unilateralHalfway = unilateralRun.emitted.filter(
        (entry) => entry.cues[0].kind === 'halfway_switch_side',
      )
      expect(unilateralHalfway).toEqual([
        {
          sec: 20,
          cues: [{ kind: 'halfway_switch_side', label: 'Cambio de lado' }],
        },
      ])

      // 2) Bloque bilateral de 40 s (dominadas) -> nunca emite 'halfway_switch_side'
      state = stepSeconds(unilateralRun.state, BASE_MS + 40_000, 5).state
      expect(state.status).toBe('running')
      const bilateralRun = stepSeconds(state, BASE_MS + 45_000, 40)
      expect(
        bilateralRun.emitted.some(
          (entry) => entry.cues[0].kind === 'halfway_switch_side',
        ),
      ).toBe(false)
      expect(bilateralRun.state.status).toBe('phase_review')

      // 3) Bloque unilateral corto (< 30 s) -> respeta HALFWAY_CUE_MIN_BLOCK_SEC y no emite aviso
      state = confirmPhaseReview(
        bilateralRun.state,
        BASE_MS + 90_000,
        undefined,
        'immediate',
      ).state
      const shortUnilateralRun = stepSeconds(state, BASE_MS + 90_000, 20)
      expect(
        shortUnilateralRun.emitted.some(
          (entry) => entry.cues[0].kind === 'halfway_switch_side',
        ),
      ).toBe(false)
    })
  })

  describe('4. Pausa, saltos en segundo plano, reloj retrógrado y getHuntClockSnapshot', () => {
    it('preserva target_sec de 5 s durante pausa en preparing, congela saltos largos y respeta precedencia', () => {
      const plan = makeThreePhasePlan()
      const init = createHuntSessionState({
        plan,
        sessionId: 'sess-pause-bg',
        nowMs: BASE_MS,
      })

      const prep5 = beginBlockCountdown(init, BASE_MS).state
      const pausedPrep5 = pauseHuntSession(prep5, BASE_MS + 2_000).state
      expect(getHuntClockSnapshot(pausedPrep5, BASE_MS + 30_000)).toEqual({
        display_remaining_sec: 3,
        elapsed_sec: 2,
        target_sec: 5,
        progress_ratio: 2 / 5,
      })

      // Salto +300 s durante preparing -> congela en pausa sin auto-completar
      const bgPrep = tickHuntSession(prep5, BASE_MS + 300_000)
      expect(bgPrep.cues).toEqual([])
      expect(bgPrep.state.status).toBe('paused')
      expect(bgPrep.state.paused_from).toBe('running')
      expect(bgPrep.state.accumulated_ms).toBe(0)

      // Salto +300 s durante running en mitad de Fase 1 -> completa Bloque 0 y pausa antes de Bloque 1 (sin cascada)
      const run0 = startBlockNow(init, BASE_MS).state
      const bgRun0 = tickHuntSession(run0, BASE_MS + 300_000)
      expect(bgRun0.cues).toEqual([])
      expect(bgRun0.state.current_index).toBe(1)
      expect(bgRun0.state.status).toBe('paused')
      expect(bgRun0.state.paused_from).toBe('preparing')
      expect(bgRun0.state.items[0].outcome).toEqual({
        completed: true,
        actual_duration_sec: 30,
      })

      // Overshoot limpio dentro de PREP_TRANSITION_MAX_OVERSHOOT_MS
      const resumed = resumeHuntSession(pausedPrep5, BASE_MS + 10_000).state
      const cleanOver = tickHuntSession(
        resumed,
        BASE_MS + 13_000 + PREP_TRANSITION_MAX_OVERSHOOT_MS - 100,
      )
      expect(cleanOver.state.status).toBe('running')
      expect(cleanOver.cues).toEqual([{ kind: 'block_start', label: 'Go' }])

      // Reloj retrógrado: no rompe el snapshot
      const retroSnap = getHuntClockSnapshot(cleanOver.state, BASE_MS - 50_000)
      expect(retroSnap.display_remaining_sec).toBe(30)
      expect(retroSnap.elapsed_sec).toBe(0)

      expect(HUNT_CUE_PRECEDENCE[0]).toBe('session_complete')
      expect(HUNT_CUE_PRECEDENCE[HUNT_CUE_PRECEDENCE.length - 1]).toBe(
        'prep_countdown_tick',
      )
    })
  })

  describe('5. Salida anticipada, seguridad biológica y comparativa de estado físico', () => {
    it('permite endSessionEarly desde phase_review conservando bloques completados y protege contra -6 en biologicalRhythm', () => {
      const plan = makeThreePhasePlan()
      let state = createHuntSessionState({
        plan,
        sessionId: 'sess-early-review',
        nowMs: BASE_MS,
      })

      // Saltar Fase 1 -> entrar en Fase 2
      state = skipCurrentBlock(state, BASE_MS + 1_000).state
      state = skipCurrentBlock(state, BASE_MS + 2_000).state
      expect(state.status).toBe('phase_review')
      expect(hasCompletedMainEventBlock(state)).toBe(false)
      expect(shouldAutoSaveOnCompletion(state)).toBe(false)

      state = confirmPhaseReview(state, BASE_MS + 3_000, undefined, 'immediate').state
      // Completar sprint (Bloque 2) y dominadas (Bloque 3) -> phase_review de Fase 2
      state = completeCurrentBlock(state, BASE_MS + 38_000).state
      state = startBlockNow(state, BASE_MS + 40_000).state
      state = completeCurrentBlock(state, BASE_MS + 80_000).state
      expect(state.status).toBe('phase_review')
      expect(hasCompletedMainEventBlock(state)).toBe(true)

      // Salida anticipada desde phase_review de Fase 2 -> conserva Fase 2 completa y marca Fase 3 incompleta
      const ended = endSessionEarly(state, BASE_MS + 82_000).state
      expect(ended.status).toBe('ended_early')
      expect(ended.items[2].outcome).toEqual({ completed: true, actual_duration_sec: 35 })
      expect(ended.items[3].outcome).toEqual({ completed: true, actual_duration_sec: 40 })
      expect(ended.items[4].outcome).toEqual({ completed: false, actual_duration_sec: 0 })
      expect(computeCompletedDecompression(ended.items)).toBe(false)
      expect(shouldAutoSaveOnCompletion(ended)).toBe(true)

      // Protección biológica -6 en sesión mixta con 14 dominadas + 0 cortes + calidad sharp
      const mixedPlan = makeCustomPlan({
        level: 3,
        blocks: [
          {
            phase: 'main_event',
            exercise_id: 'leon-predator-sprint',
            planned_duration_sec: 30,
            stopping_criterion: 'elastic_freshness',
          },
          {
            phase: 'main_event',
            exercise_id: 'leon-pullups-passive-hang',
            planned_duration_sec: 120,
            stopping_criterion: 'velocity_drop',
          },
        ],
      })
      let mixedState = createHuntSessionState({
        plan: mixedPlan,
        sessionId: 'sess-mix-bio',
        nowMs: BASE_MS,
      })
      mixedState = completeCurrentBlock(
        startBlockNow(mixedState, BASE_MS).state,
        BASE_MS + 30_000,
      ).state
      mixedState = completeCurrentBlock(
        startBlockNow(mixedState, BASE_MS + 35_000).state,
        BASE_MS + 155_000,
      ).state
      expect(mixedState.status).toBe('phase_review')
      mixedState = confirmPhaseReview(mixedState, BASE_MS + 160_000, {
        block_reps: { 'leon-pullups-passive-hang': 14 },
        block_pace_drops: { 'leon-predator-sprint': 0 },
        block_run_quality: { 'leon-predator-sprint': 'sharp' },
      }).state
      expect(mixedState.status).toBe('completed')

      const finishedIso = new Date(mixedState.finished_at_ms!).toISOString()
      const resolved = resolveHuntMainEventReps(mixedState, mixedState.captured_block_reps)
      expect(resolved).toEqual({
        main_event_reps: null,
        complete_coverage: false,
        raw_sum: 14,
      })

      const payload = buildWorkoutSessionLogInput(mixedState, finishedIso, {
        post_session_feeling: 'fatigued',
        session_rpe: 9,
      })
      expect(payload.main_event_reps).toBeNull()
      expect(payload.block_reps).toEqual({ 'leon-pullups-passive-hang': 14 })
      expect(payload.block_pace_drops).toEqual({ 'leon-predator-sprint': 0 })
      expect(payload.block_run_quality).toEqual({ 'leon-predator-sprint': 'sharp' })

      const logForRhythm: WorkoutSessionLog = {
        id: payload.id,
        date: payload.date,
        level_executed: 3,
        blocks: payload.blocks.map((b) => ({ ...b, rpe: 9 })),
        completed_decompression: false,
        post_session_feeling: 'fatigued',
        notes: encodeSessionIntensityNotes(
          payload.notes,
          payload.main_event_reps,
          payload.block_reps,
          payload.block_pace_drops,
          payload.block_run_quality,
        ),
      }
      const fiftyHoursLater = new Date(
        Date.parse(finishedIso) + 50 * 3_600_000,
      ).toISOString()
      const rhythm = evaluateBiologicalRhythm({
        check_in: makeCheckIn({ date: fiftyHoursLater }),
        recent_sessions: [logForRhythm],
        catalog: EXERCISES,
        now_iso: fiftyHoursLater,
      })
      expect(rhythm.level3_window_status).toBe('extended_to_72h_by_fatigue')
    })

    it('evalúa evaluateSessionPerformanceComparison integrando tiempos, repeticiones, cortes, calidad de carrera, RPE y sensación', () => {
      const sampleBlocks: WorkoutBlock[] = [
        {
          phase: 'main_event',
          exercise_id: 'leon-predator-sprint',
          planned_duration_sec: 35,
          actual_duration_sec: 35,
          stopping_criterion: 'elastic_freshness',
          completed: true,
        },
        {
          phase: 'main_event',
          exercise_id: 'leon-pullups-passive-hang',
          planned_duration_sec: 45,
          actual_duration_sec: 45,
          stopping_criterion: 'velocity_drop',
          completed: true,
        },
      ]

      // 1) Sin historial activo previo -> baseline con señal de calidad en carrera
      const baseline = evaluateSessionPerformanceComparison(
        {
          id: 'cur-1',
          level_executed: 3,
          blocks: sampleBlocks,
          post_session_feeling: 'steady',
          session_rpe: 7,
          main_event_reps: null,
          block_reps: { 'leon-pullups-passive-hang': 15 },
          block_pace_drops: { 'leon-predator-sprint': 0 },
          block_run_quality: { 'leon-predator-sprint': 'sharp' },
          completed_decompression: true,
        },
        [],
      )
      expect(baseline.verdict).toBe('baseline')
      expect(baseline.comparable_count).toBe(0)
      expect(
        baseline.signals.some((s) => s.label === 'Calidad y tolerancia en carrera'),
      ).toBe(true)

      const priorSessions: WorkoutSessionLog[] = [
        {
          id: 'prev-1',
          date: '2026-12-01T10:00:00.000Z',
          level_executed: 3,
          blocks: sampleBlocks.map((b) => ({
            ...b,
            actual_duration_sec: Math.round(b.planned_duration_sec * 0.9),
            rpe: 8,
          })),
          completed_decompression: true,
          post_session_feeling: 'steady',
          notes: encodeSessionIntensityNotes(
            undefined,
            null,
            { 'leon-pullups-passive-hang': 14 },
            { 'leon-predator-sprint': 2 },
            { 'leon-predator-sprint': 'moderate_drop' },
          ),
        },
        {
          id: 'prev-2',
          date: '2026-12-04T10:00:00.000Z',
          level_executed: 3,
          blocks: sampleBlocks.map((b) => ({
            ...b,
            actual_duration_sec: Math.round(b.planned_duration_sec * 0.9),
            rpe: 8,
          })),
          completed_decompression: true,
          post_session_feeling: 'steady',
          notes: encodeSessionIntensityNotes(
            undefined,
            null,
            { 'leon-pullups-passive-hang': 14 },
            { 'leon-predator-sprint': 2 },
            { 'leon-predator-sprint': 'moderate_drop' },
          ),
        },
      ]

      // 2) Mejora clara: 18 dominadas (+4), 0 cortes (-2), sharp vs moderate_drop, RPE 7, vital_elastic
      const improved = evaluateSessionPerformanceComparison(
        {
          id: 'cur-2',
          level_executed: 3,
          blocks: sampleBlocks,
          post_session_feeling: 'vital_elastic',
          session_rpe: 7,
          main_event_reps: null,
          block_reps: { 'leon-pullups-passive-hang': 18 },
          block_pace_drops: { 'leon-predator-sprint': 0 },
          block_run_quality: { 'leon-predator-sprint': 'sharp' },
          completed_decompression: true,
        },
        priorSessions,
      )
      expect(improved.verdict).toBe('improved')
      expect(improved.comparable_count).toBe(2)

      // 3) Estable / buen rango
      const steady = evaluateSessionPerformanceComparison(
        {
          id: 'cur-3',
          level_executed: 3,
          blocks: sampleBlocks.map((b) => ({
            ...b,
            actual_duration_sec: Math.round(b.planned_duration_sec * 0.9),
          })),
          post_session_feeling: 'steady',
          session_rpe: 8,
          main_event_reps: null,
          block_reps: { 'leon-pullups-passive-hang': 14 },
          block_pace_drops: { 'leon-predator-sprint': 2 },
          block_run_quality: { 'leon-predator-sprint': 'moderate_drop' },
          completed_decompression: true,
        },
        priorSessions,
      )
      expect(steady.verdict).toBe('steady')

      // 4) Fatiga o retroceso: menos reps, más cortes, heavy_drop, RPE 9, depleted
      const fatigued = evaluateSessionPerformanceComparison(
        {
          id: 'cur-4',
          level_executed: 3,
          blocks: sampleBlocks.map((b) => ({
            ...b,
            actual_duration_sec: Math.round(b.planned_duration_sec * 0.6),
          })),
          post_session_feeling: 'depleted',
          session_rpe: 9,
          main_event_reps: null,
          block_reps: { 'leon-pullups-passive-hang': 10 },
          block_pace_drops: { 'leon-predator-sprint': 4 },
          block_run_quality: { 'leon-predator-sprint': 'heavy_drop' },
          completed_decompression: false,
        },
        priorSessions,
      )
      expect(fatigued.verdict).toBe('fatigued_or_declining')
    })
  })
})
