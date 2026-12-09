import { getExerciseById } from '../data/exercises'
import type {
  ActiveTrainingLevel,
  PostSessionFeeling,
  RpeScale,
  SessionPhase,
  StoppingCriterion,
  WorkoutBlock,
  WorkoutSessionLog,
} from '../types/domain'
import { REP_THRESHOLDS_BY_LEVEL } from './biologicalRhythm'
import {
  computeSessionAverageRpe,
  isRepBasedBlock,
  isRunPaceDropBlock,
  isSideSwitchExercise,
  isValidBlockGpsMetric,
  isValidBlockReps,
  isValidPaceDrops,
  isValidRunEffortQuality,
  MAX_BLOCK_REPS_ENTRIES,
  MAX_GPS_METRICS_ENTRIES,
  MAX_PACE_DROPS_ENTRIES,
  MAX_RUN_QUALITY_ENTRIES,
  parseSessionBlockReps,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRunQuality,
  resolveMainEventRepsFromBlocks,
  SIDE_SWITCH_EXERCISE_IDS,
  type BlockGpsMetric,
  type BlockGpsMetricsMap,
  type BlockPaceDropsMap,
  type BlockRepsMap,
  type BlockRunQualityMap,
  type RunEffortQuality,
} from './sessionIntensity'
import type { GeneratedBlockTrace, GeneratedSessionPlan } from './workoutGenerator'

export { isSideSwitchExercise, SIDE_SWITCH_EXERCISE_IDS }

/** Cuenta atrás uniforme de arranque (5, 4, 3, 2, 1 -> Go) tras pulsar "Empezar bloque" en las 3 fases */
export const BLOCK_PREP_DURATION_SEC = 5
export const FLOW_PREP_DURATION_SEC = BLOCK_PREP_DURATION_SEC
export const MAIN_EVENT_PREP_DURATION_SEC = BLOCK_PREP_DURATION_SEC
export const PREP_TRANSITION_MAX_OVERSHOOT_MS = 1_500
export const HALFWAY_CUE_MIN_BLOCK_SEC = 30
export const COUNTDOWN_WARNING_SEC = 5

export const MAX_SAFE_BLOCK_DURATION_SEC: Readonly<Record<StoppingCriterion, number>> = {
  elastic_freshness: 45,
  velocity_drop: 120,
  technical_limit: 150,
  breath_flow: 180,
}

export type HuntTimerStatus =
  | 'preparing'
  | 'ready'
  | 'running'
  | 'paused'
  | 'phase_review'
  | 'ceiling_reached'
  | 'completed'
  | 'ended_early'

export type HuntBlockCaptureMode = 'none' | 'reps' | 'pace_drops'

export type HuntCueKind =
  | 'prep_countdown_tick'
  | 'block_start'
  | 'halfway_switch_side'
  | 'block_countdown_tick'
  | 'block_next'
  | 'phase_change'
  | 'main_ceiling_reached'
  | 'session_complete'

export const HUNT_CUE_PRECEDENCE: readonly HuntCueKind[] = [
  'session_complete',
  'main_ceiling_reached',
  'phase_change',
  'block_next',
  'block_start',
  'halfway_switch_side',
  'block_countdown_tick',
  'prep_countdown_tick',
]

export type CountdownSecond = 1 | 2 | 3 | 4 | 5

export interface HuntCueEvent {
  kind: HuntCueKind
  /** Presente únicamente en prep_countdown_tick y block_countdown_tick */
  countdown_sec?: CountdownSecond
  /** Etiqueta vocal corta ("5".."1", "Go", "Siguiente", "Finalizado", "Cambio de lado") */
  label: string
}

export interface CreateHuntSessionParams {
  plan: GeneratedSessionPlan
  sessionId: string
  nowMs: number
  /** Procede exclusivamente del check-in persistido en Dexie; nunca hace fallback a plan.check_in_id */
  checkInId?: string
  equipmentProfileId?: string
}

export interface HuntBlockOutcome {
  completed: boolean
  /** Segundos enteros reales en [0, planned_block.planned_duration_sec] */
  actual_duration_sec: number
}

export interface HuntBlockRuntime {
  planned_block: WorkoutBlock
  trace: GeneratedBlockTrace
  capture_mode: HuntBlockCaptureMode
  outcome: HuntBlockOutcome | null
}

export interface HuntPhaseReviewCapture {
  block_reps?: Readonly<BlockRepsMap> | null
  block_pace_drops?: Readonly<BlockPaceDropsMap> | null
  block_run_quality?: Readonly<BlockRunQualityMap> | null
}

export type PhaseReviewStartMode = 'countdown' | 'immediate' | 'ready'

export interface HuntPhaseReviewSummary {
  phase: SessionPhase
  next_phase: SessionPhase | null
  total_blocks: number
  completed_blocks: number
  skipped_blocks: number
  actual_duration_sec: number
  rep_items: HuntBlockRuntime[]
  run_items: HuntBlockRuntime[]
  has_capture_questions: boolean
}

export interface HuntSessionState {
  /** ID fijo generado al arrancar el cronómetro para upsert idempotente (OQ1) */
  session_id: string
  level_executed: ActiveTrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  plan_generated_at: string
  items: HuntBlockRuntime[]
  current_index: number
  status: HuntTimerStatus
  /** No nulo si y solo si status === 'paused'; permite reanudar exactamente en 'preparing' o 'running' */
  paused_from: 'preparing' | 'running' | null
  /** Epoch ms de inicio del tramo activo actual; no nulo si y solo si status === 'preparing' | 'running' */
  segment_started_at_ms: number | null
  /** Milisegundos acumulados en el tramo actual antes de segment_started_at_ms */
  accumulated_ms: number
  halfway_cue_fired: boolean
  /** Último segundo emitido en [1..5] para el tramo actual; null si aún no se emitió */
  last_countdown_cue_sec: CountdownSecond | null
  /** Repeticiones capturadas al cierre de cada fase para bloques elegibles completados */
  captured_block_reps: BlockRepsMap
  /** Cortes de esfuerzo/velocidad máxima capturados al cierre de fase en bloques de carrera */
  captured_block_pace_drops: BlockPaceDropsMap
  /** Calidad/tolerancia al esfuerzo en carrera capturada al cierre de fase */
  captured_run_quality: BlockRunQualityMap
  /** Distancia/tiempo GPS local capturados en bloques de carrera/sprint de Evento Principal */
  captured_block_gps?: BlockGpsMetricsMap
  started_at_ms: number
  /** Epoch ms único de finalización; no nulo si y solo si status === 'completed' | 'ended_early' */
  finished_at_ms: number | null
}

export interface HuntTransitionResult {
  state: HuntSessionState
  cues: HuntCueEvent[]
}

export interface HuntClockSnapshot {
  /** Segundos enteros visibles en el contador principal MM:SS (0 en phase_review/ceiling_reached/completed/ended_early) */
  display_remaining_sec: number
  /** Segundos enteros transcurridos en el tramo actual */
  elapsed_sec: number
  /** Duración total del tramo actual */
  target_sec: number
  /** Progreso normalizado [0..1] para barra visual */
  progress_ratio: number
}

export interface HuntClosingAdjustments {
  post_session_feeling: PostSessionFeeling
  session_rpe: RpeScale | null
  main_event_reps: number | null
  block_reps: BlockRepsMap | null
  block_pace_drops: BlockPaceDropsMap | null
  block_run_quality: BlockRunQualityMap | null
  block_gps_metrics?: BlockGpsMetricsMap | null
  notes: string
}

export interface HuntResolvedMainEventReps {
  main_event_reps: number | null
  complete_coverage: boolean
  raw_sum: number
}

/** Estructuralmente asignable a WorkoutSessionLogInput sin importar desde origo-app/src/db/ */
export interface HuntSessionLogPayload {
  id: string
  date: string
  level_executed: ActiveTrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  blocks: WorkoutBlock[]
  completed_decompression: boolean
  post_session_feeling: PostSessionFeeling
  notes?: string
  main_event_reps: number | null
  block_reps: BlockRepsMap | null
  block_pace_drops: BlockPaceDropsMap | null
  block_run_quality: BlockRunQualityMap | null
  block_gps_metrics?: BlockGpsMetricsMap | null
  session_rpe: RpeScale | null
}

export type SessionComparisonVerdict =
  | 'baseline'
  | 'improved'
  | 'steady'
  | 'fatigued_or_declining'

export interface SessionComparisonSignal {
  label: string
  value: string
  delta: string
  tone: 'positive' | 'neutral' | 'caution'
}

export interface SessionPerformanceComparison {
  verdict: SessionComparisonVerdict
  headline: string
  summary: string
  comparable_count: number
  comparable_scope: 'first_session' | 'same_level' | 'all_active'
  current_main_actual_sec: number
  current_main_planned_sec: number
  duration_adherence_pct: number
  signals: SessionComparisonSignal[]
}

export interface SessionComparisonInput {
  id: string
  level_executed: ActiveTrainingLevel
  blocks: readonly WorkoutBlock[]
  post_session_feeling: PostSessionFeeling
  session_rpe: RpeScale | null
  main_event_reps: number | null
  block_reps: BlockRepsMap | null
  block_pace_drops: BlockPaceDropsMap | null
  block_run_quality: BlockRunQualityMap | null
  completed_decompression: boolean
}

const CUE_PRIORITY_MAP: ReadonlyMap<HuntCueKind, number> = new Map(
  HUNT_CUE_PRECEDENCE.map((kind, idx) => [kind, idx]),
)

const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
])

const FEELING_VITALITY_SCORE: Readonly<Record<PostSessionFeeling, number>> = {
  vital_elastic: 5,
  energized: 4,
  steady: 3,
  fatigued: 2,
  depleted: 1,
}

const RUN_QUALITY_SCORE: Readonly<Record<RunEffortQuality, number>> = {
  sharp: 3,
  moderate_drop: 2,
  heavy_drop: 1,
}

function formatRunQualityAvgLabel(score: number): string {
  if (score >= 2.5) {
    return 'Velocidad y técnica sólidas'
  }
  if (score >= 1.5) {
    return 'Caída moderada de velocidad'
  }
  return 'Caída acusada / fatiga técnica'
}

function compareAscii(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function selectHighestPriorityCue(cues: readonly HuntCueEvent[]): HuntCueEvent[] {
  if (cues.length <= 1) {
    return cues.length === 1 ? [cues[0]] : []
  }

  let best = cues[0]
  let bestRank = CUE_PRIORITY_MAP.get(best.kind) ?? Number.MAX_SAFE_INTEGER

  for (let i = 1; i < cues.length; i += 1) {
    const candidate = cues[i]
    const rank = CUE_PRIORITY_MAP.get(candidate.kind) ?? Number.MAX_SAFE_INTEGER
    if (rank < bestRank) {
      best = candidate
      bestRank = rank
    }
  }

  return [best]
}

function isActiveTrainingLevel(level: number): level is ActiveTrainingLevel {
  return level === 1 || level === 2 || level === 3
}

/**
 * Avanza tras cerrar o saltar un bloque:
 * - Si el siguiente bloque pertenece a la MISMA fase: encadena de forma fluida con cuenta atrás
 *   `5, 4, 3, 2, 1 -> Go` (o en pausa segura si despertó tras un salto largo en segundo plano).
 * - Si el bloque era el ÚLTIMO de su fase (`stalking_dns`, `main_event` o `feline_decompression`):
 *   se detiene obligatoriamente en `'phase_review'` para mostrar el cierre de fase y exigir
 *   arranque manual de la siguiente fase (o confirmar el cierre global tras Fase 3).
 */
function advanceFromIndex(
  state: HuntSessionState,
  updatedItems: HuntBlockRuntime[],
  transitionMs: number,
  mode: 'complete' | 'skip',
  isStaleWake = false,
): HuntTransitionResult {
  const currentPhase = updatedItems[state.current_index].planned_block.phase
  const nextIndex = state.current_index + 1
  const nextItem = updatedItems[nextIndex]
  const isEndOfPhase =
    nextItem === undefined || nextItem.planned_block.phase !== currentPhase

  if (isEndOfPhase) {
    const phaseReviewState: HuntSessionState = {
      ...state,
      items: updatedItems,
      status: 'phase_review',
      paused_from: null,
      segment_started_at_ms: null,
      accumulated_ms: 0,
      halfway_cue_fired: false,
      last_countdown_cue_sec: null,
      finished_at_ms: null,
    }

    if (isStaleWake || mode === 'skip') {
      return { state: phaseReviewState, cues: [] }
    }

    if (nextItem === undefined) {
      return {
        state: phaseReviewState,
        cues: [{ kind: 'session_complete', label: 'Finalizado' }],
      }
    }

    return {
      state: phaseReviewState,
      cues: [{ kind: 'phase_change', label: 'Siguiente' }],
    }
  }

  // Mismo bloque dentro de la misma fase -> transición fluida (o pausa segura si despertó en segundo plano)
  if (isStaleWake) {
    return {
      state: {
        ...state,
        items: updatedItems,
        current_index: nextIndex,
        status: 'paused',
        paused_from: 'preparing',
        segment_started_at_ms: null,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
        finished_at_ms: null,
      },
      cues: [],
    }
  }

  const nextState: HuntSessionState = {
    ...state,
    items: updatedItems,
    current_index: nextIndex,
    status: 'preparing',
    paused_from: null,
    segment_started_at_ms: transitionMs,
    accumulated_ms: 0,
    halfway_cue_fired: false,
    last_countdown_cue_sec: 5,
    finished_at_ms: null,
  }

  if (mode === 'complete') {
    return {
      state: nextState,
      cues: [{ kind: 'block_next', label: 'Siguiente' }],
    }
  }

  return {
    state: nextState,
    cues: [{ kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' }],
  }
}

function getCompletedMainEventIds(state: HuntSessionState): Set<string> {
  const ids = new Set<string>()
  for (const item of state.items) {
    if (
      item.planned_block.phase === 'main_event' &&
      item.outcome?.completed === true
    ) {
      ids.add(item.planned_block.exercise_id)
    }
  }
  return ids
}

function sanitizeHuntNumericMap(
  allowedIds: ReadonlySet<string>,
  rawMap: Readonly<Record<string, number>> | null | undefined,
  maxEntries: number,
  isValidValue: (value: unknown) => value is number,
): Record<string, number> | null {
  if (!isPlainRecord(rawMap) || allowedIds.size === 0) {
    return null
  }

  const validEntries: Array<[string, number]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      allowedIds.has(key) &&
      isValidValue(value)
    ) {
      validEntries.push([key, value])
    }
  }

  if (validEntries.length === 0) {
    return null
  }

  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, maxEntries)
  const clean: Record<string, number> = {}
  for (const [key, count] of capped) {
    clean[key] = count
  }

  return clean
}

function sanitizeHuntRunQualityMap(
  allowedIds: ReadonlySet<string>,
  rawMap: Readonly<BlockRunQualityMap> | null | undefined,
): BlockRunQualityMap | null {
  if (!isPlainRecord(rawMap) || allowedIds.size === 0) {
    return null
  }

  const validEntries: Array<[string, RunEffortQuality]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      allowedIds.has(key) &&
      isValidRunEffortQuality(value)
    ) {
      validEntries.push([key, value])
    }
  }

  if (validEntries.length === 0) {
    return null
  }

  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, MAX_RUN_QUALITY_ENTRIES)
  const clean: BlockRunQualityMap = {}
  for (const [key, quality] of capped) {
    clean[key] = quality
  }

  return clean
}

function sanitizeHuntGpsMetricsMap(
  allowedIds: ReadonlySet<string>,
  rawMap: Readonly<BlockGpsMetricsMap> | null | undefined,
): BlockGpsMetricsMap | null {
  if (!isPlainRecord(rawMap) || allowedIds.size === 0) {
    return null
  }
  const validEntries: Array<[string, BlockGpsMetric]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      allowedIds.has(key) &&
      isValidBlockGpsMetric(value)
    ) {
      validEntries.push([
        key,
        { distance_m: value.distance_m, duration_sec: value.duration_sec },
      ])
    }
  }
  if (validEntries.length === 0) {
    return null
  }
  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, MAX_GPS_METRICS_ENTRIES)
  const clean: BlockGpsMetricsMap = {}
  for (const [key, metric] of capped) {
    clean[key] = metric
  }
  return clean
}

export function recordCapturedBlockGps(
  state: HuntSessionState,
  exerciseId: string,
  metric: BlockGpsMetric,
): HuntSessionState {
  if (
    FORBIDDEN_KEYS.has(exerciseId) ||
    !isValidBlockGpsMetric(metric)
  ) {
    return state
  }
  const hasMainBlock = state.items.some(
    (item) =>
      item.planned_block.phase === 'main_event' &&
      item.planned_block.exercise_id === exerciseId,
  )
  if (!hasMainBlock) {
    return state
  }
  const prev = state.captured_block_gps ?? {}
  return {
    ...state,
    captured_block_gps: {
      ...prev,
      [exerciseId]: {
        distance_m: metric.distance_m,
        duration_sec: metric.duration_sec,
      },
    },
  }
}

export function getPhaseReviewSummary(
  state: HuntSessionState,
): HuntPhaseReviewSummary | null {
  const currentItem = state.items[state.current_index]
  if (!currentItem) {
    return null
  }

  const phase = currentItem.planned_block.phase
  const phaseItems = state.items.filter(
    (item) => item.planned_block.phase === phase,
  )
  const completedItems = phaseItems.filter(
    (item) => item.outcome?.completed === true,
  )
  const actualDurationSec = phaseItems.reduce(
    (sum, item) => sum + (item.outcome?.actual_duration_sec ?? 0),
    0,
  )
  const repItems = completedItems.filter((item) => item.capture_mode === 'reps')
  const runItems = completedItems.filter(
    (item) => item.capture_mode === 'pace_drops',
  )
  const nextItem = state.items[state.current_index + 1]

  return {
    phase,
    next_phase: nextItem ? nextItem.planned_block.phase : null,
    total_blocks: phaseItems.length,
    completed_blocks: completedItems.length,
    skipped_blocks: phaseItems.length - completedItems.length,
    actual_duration_sec: actualDurationSec,
    rep_items: repItems,
    run_items: runItems,
    has_capture_questions: repItems.length > 0 || runItems.length > 0,
  }
}

export function getBlockCaptureMode(
  exerciseId: string,
  phase: SessionPhase,
): HuntBlockCaptureMode {
  if (phase !== 'main_event') {
    return 'none'
  }
  const exercise = getExerciseById(exerciseId)
  if (!exercise) {
    return 'none'
  }
  if (isRepBasedBlock(exercise, phase)) {
    return 'reps'
  }
  if (isRunPaceDropBlock(exercise, phase)) {
    return 'pace_drops'
  }
  return 'none'
}

export function getPrepDurationSec(_phase: SessionPhase): number {
  return BLOCK_PREP_DURATION_SEC
}

export function clampSafeBlockDuration(
  plannedDurationSec: number,
  stoppingCriterion: StoppingCriterion,
): number {
  if (!Number.isFinite(plannedDurationSec) || plannedDurationSec <= 0) {
    return 1
  }
  const maxAllowed = MAX_SAFE_BLOCK_DURATION_SEC[stoppingCriterion]
  return Math.min(maxAllowed, Math.max(1, Math.round(plannedDurationSec)))
}

export function createHuntSessionState(
  params: CreateHuntSessionParams,
): HuntSessionState {
  const { plan, sessionId, nowMs, checkInId, equipmentProfileId } = params

  if (!isActiveTrainingLevel(plan.effective_level)) {
    throw new RangeError(
      'No se puede iniciar el Cronómetro de Caza en Nivel 0 (Hibernación).',
    )
  }

  if (plan.blocks.length < 1) {
    throw new RangeError(
      'El plan de sesión debe contener al menos un bloque ejecutable.',
    )
  }

  if (plan.traces.length !== plan.blocks.length) {
    throw new RangeError(
      'El número de trazas del plan no coincide con el número de bloques.',
    )
  }

  const trimmedSessionId = sessionId.trim()
  if (trimmedSessionId.length === 0) {
    throw new RangeError('sessionId no puede estar vacío.')
  }

  if (!Number.isFinite(nowMs)) {
    throw new RangeError('nowMs debe ser un número finito.')
  }

  const items: HuntBlockRuntime[] = plan.blocks.map((block, index) => {
    const trace = plan.traces[index]
    const sanitizedDuration = clampSafeBlockDuration(
      block.planned_duration_sec,
      block.stopping_criterion,
    )

    return {
      planned_block: {
        ...block,
        planned_duration_sec: sanitizedDuration,
      },
      trace: {
        ...trace,
        triggered_by_zones: [...trace.triggered_by_zones],
      },
      capture_mode: getBlockCaptureMode(block.exercise_id, block.phase),
      outcome: null,
    }
  })

  const trimmedCheckInId = checkInId?.trim()
  const trimmedEquipId = equipmentProfileId?.trim()

  return {
    session_id: trimmedSessionId,
    level_executed: plan.effective_level,
    ...(trimmedCheckInId ? { check_in_id: trimmedCheckInId } : {}),
    ...(trimmedEquipId ? { equipment_profile_id: trimmedEquipId } : {}),
    plan_generated_at: plan.generated_at,
    items,
    current_index: 0,
    status: 'ready',
    paused_from: null,
    segment_started_at_ms: null,
    accumulated_ms: 0,
    halfway_cue_fired: false,
    last_countdown_cue_sec: null,
    captured_block_reps: {},
    captured_block_pace_drops: {},
    captured_run_quality: {},
    captured_block_gps: {},
    started_at_ms: nowMs,
    finished_at_ms: null,
  }
}

export function tickHuntSession(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  if (
    (state.status !== 'preparing' && state.status !== 'running') ||
    state.segment_started_at_ms === null ||
    !Number.isFinite(nowMs)
  ) {
    return { state, cues: [] }
  }

  const currentItem = state.items[state.current_index]
  if (!currentItem) {
    return { state, cues: [] }
  }

  const effectiveNowMs = Math.max(nowMs, state.segment_started_at_ms)
  let workingState: HuntSessionState = state
  const pendingCues: HuntCueEvent[] = []

  if (workingState.status === 'preparing') {
    const prepSec = getPrepDurationSec(currentItem.planned_block.phase)
    const targetMs = prepSec * 1000
    const segmentStart = workingState.segment_started_at_ms!
    const elapsedMs = workingState.accumulated_ms + (effectiveNowMs - segmentStart)

    if (elapsedMs < targetMs) {
      const remainingSec = Math.ceil((targetMs - elapsedMs) / 1000)
      if (
        remainingSec >= 1 &&
        remainingSec <= COUNTDOWN_WARNING_SEC &&
        (workingState.last_countdown_cue_sec === null ||
          remainingSec < workingState.last_countdown_cue_sec)
      ) {
        const countdownSec = remainingSec as CountdownSecond
        workingState = {
          ...workingState,
          last_countdown_cue_sec: countdownSec,
        }
        pendingCues.push({
          kind: 'prep_countdown_tick',
          countdown_sec: countdownSec,
          label: String(countdownSec),
        })
      }

      return {
        state: workingState,
        cues: selectHighestPriorityCue(pendingCues),
      }
    }

    const transitionMs = segmentStart + Math.max(0, targetMs - workingState.accumulated_ms)
    const overshootMs = effectiveNowMs - transitionMs
    const plannedSec = currentItem.planned_block.planned_duration_sec

    if (
      overshootMs > PREP_TRANSITION_MAX_OVERSHOOT_MS ||
      overshootMs >= plannedSec * 1000
    ) {
      return {
        state: {
          ...workingState,
          status: 'paused',
          paused_from: 'running',
          accumulated_ms: 0,
          segment_started_at_ms: null,
          halfway_cue_fired: false,
          last_countdown_cue_sec: null,
        },
        cues: [],
      }
    }

    workingState = {
      ...workingState,
      status: 'running',
      paused_from: null,
      accumulated_ms: 0,
      segment_started_at_ms: transitionMs,
      halfway_cue_fired: false,
      last_countdown_cue_sec: null,
    }
    pendingCues.push({ kind: 'block_start', label: 'Go' })
  }

  // Rama 'running' (entrada directa o transición limpia desde 'preparing')
  const plannedSec = currentItem.planned_block.planned_duration_sec
  const targetMs = plannedSec * 1000
  const runSegmentStart = workingState.segment_started_at_ms!
  const runEffectiveNowMs = Math.max(effectiveNowMs, runSegmentStart)
  const elapsedMs = workingState.accumulated_ms + (runEffectiveNowMs - runSegmentStart)

  if (elapsedMs < targetMs) {
    const remainingSec = Math.ceil((targetMs - elapsedMs) / 1000)
    const maxWarn = Math.min(COUNTDOWN_WARNING_SEC, plannedSec)

    if (
      isSideSwitchExercise(currentItem.planned_block.exercise_id) &&
      plannedSec >= HALFWAY_CUE_MIN_BLOCK_SEC &&
      !workingState.halfway_cue_fired &&
      elapsedMs >= targetMs / 2 &&
      remainingSec > COUNTDOWN_WARNING_SEC
    ) {
      workingState = {
        ...workingState,
        halfway_cue_fired: true,
      }
      pendingCues.push({
        kind: 'halfway_switch_side',
        label: 'Cambio de lado',
      })
    }

    if (
      remainingSec >= 1 &&
      remainingSec <= maxWarn &&
      (workingState.last_countdown_cue_sec === null ||
        remainingSec < workingState.last_countdown_cue_sec)
    ) {
      const countdownSec = remainingSec as CountdownSecond
      workingState = {
        ...workingState,
        last_countdown_cue_sec: countdownSec,
      }
      pendingCues.push({
        kind: 'block_countdown_tick',
        countdown_sec: countdownSec,
        label: String(countdownSec),
      })
    }

    return {
      state: workingState,
      cues: selectHighestPriorityCue(pendingCues),
    }
  }

  // Bloque completado al llegar a 00:00 (tiempo real congelado en plannedSec sin tiempo extra)
  const transitionMs =
    runSegmentStart + Math.max(0, targetMs - workingState.accumulated_ms)
  const isStaleWake =
    runEffectiveNowMs - transitionMs > PREP_TRANSITION_MAX_OVERSHOOT_MS
  const updatedItems = workingState.items.map((item, idx) =>
    idx === workingState.current_index
      ? {
          ...item,
          outcome: {
            completed: true,
            actual_duration_sec: plannedSec,
          },
        }
      : item,
  )

  const advanced = advanceFromIndex(
    workingState,
    updatedItems,
    transitionMs,
    'complete',
    isStaleWake,
  )

  pendingCues.push(...advanced.cues)
  return {
    state: advanced.state,
    cues: isStaleWake ? [] : selectHighestPriorityCue(pendingCues),
  }
}

export function beginBlockCountdown(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  const currentItem = state.items[state.current_index]
  if (state.status !== 'ready' || !currentItem || !Number.isFinite(nowMs)) {
    return { state, cues: [] }
  }

  return {
    state: {
      ...state,
      status: 'preparing',
      paused_from: null,
      segment_started_at_ms: nowMs,
      accumulated_ms: 0,
      halfway_cue_fired: false,
      last_countdown_cue_sec: 5,
    },
    cues: [{ kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' }],
  }
}

export function startBlockNow(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  const canStartNow =
    state.status === 'preparing' ||
    state.status === 'ready' ||
    (state.status === 'paused' && state.paused_from === 'preparing')

  if (!canStartNow || !Number.isFinite(nowMs) || !state.items[state.current_index]) {
    return { state, cues: [] }
  }

  return {
    state: {
      ...state,
      status: 'running',
      paused_from: null,
      segment_started_at_ms: nowMs,
      accumulated_ms: 0,
      halfway_cue_fired: false,
      last_countdown_cue_sec: null,
    },
    cues: [{ kind: 'block_start', label: 'Go' }],
  }
}

export function pauseHuntSession(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  if (
    (state.status !== 'preparing' && state.status !== 'running') ||
    state.segment_started_at_ms === null ||
    !Number.isFinite(nowMs)
  ) {
    return { state, cues: [] }
  }

  const currentItem = state.items[state.current_index]
  if (!currentItem) {
    return { state, cues: [] }
  }

  const targetSec =
    state.status === 'preparing'
      ? getPrepDurationSec(currentItem.planned_block.phase)
      : currentItem.planned_block.planned_duration_sec
  const targetMs = targetSec * 1000
  const accumulatedMs = Math.min(
    targetMs,
    state.accumulated_ms + Math.max(0, nowMs - state.segment_started_at_ms),
  )

  return {
    state: {
      ...state,
      status: 'paused',
      paused_from: state.status,
      segment_started_at_ms: null,
      accumulated_ms: accumulatedMs,
    },
    cues: [],
  }
}

export function resumeHuntSession(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  if (
    state.status !== 'paused' ||
    state.paused_from === null ||
    !Number.isFinite(nowMs)
  ) {
    return { state, cues: [] }
  }

  return {
    state: {
      ...state,
      status: state.paused_from,
      paused_from: null,
      segment_started_at_ms: nowMs,
    },
    cues: [],
  }
}

export function completeCurrentBlock(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  const canComplete =
    state.status === 'running' ||
    (state.status === 'paused' && state.paused_from === 'running') ||
    state.status === 'ceiling_reached'

  const currentItem = state.items[state.current_index]
  if (!canComplete || !currentItem || !Number.isFinite(nowMs)) {
    return { state, cues: [] }
  }

  const plannedSec = currentItem.planned_block.planned_duration_sec
  let actualSec: number

  if (state.status === 'ceiling_reached') {
    actualSec = plannedSec
  } else {
    const deltaMs =
      state.status === 'running' && state.segment_started_at_ms !== null
        ? Math.max(0, nowMs - state.segment_started_at_ms)
        : 0
    const totalMs = state.accumulated_ms + deltaMs
    actualSec = Math.min(plannedSec, Math.max(1, Math.round(totalMs / 1000)))
  }

  const updatedItems = state.items.map((item, idx) =>
    idx === state.current_index
      ? {
          ...item,
          outcome: {
            completed: true,
            actual_duration_sec: actualSec,
          },
        }
      : item,
  )

  return advanceFromIndex(state, updatedItems, nowMs, 'complete')
}

export function confirmPhaseReview(
  state: HuntSessionState,
  nowMs: number,
  capture?: HuntPhaseReviewCapture,
  startMode: PhaseReviewStartMode = 'countdown',
): HuntTransitionResult {
  const currentItem = state.items[state.current_index]
  if (
    state.status !== 'phase_review' ||
    !currentItem ||
    !Number.isFinite(nowMs)
  ) {
    return { state, cues: [] }
  }

  const summary = getPhaseReviewSummary(state)
  const eligibleRepIds = new Set(
    (summary?.rep_items ?? []).map((item) => item.planned_block.exercise_id),
  )
  const eligibleRunIds = new Set(
    (summary?.run_items ?? []).map((item) => item.planned_block.exercise_id),
  )

  let nextCapturedReps = state.captured_block_reps
  if (capture?.block_reps !== undefined) {
    if (capture.block_reps === null) {
      const cleaned = { ...state.captured_block_reps }
      for (const id of eligibleRepIds) {
        delete cleaned[id]
      }
      nextCapturedReps = cleaned
    } else {
      const sanitized = sanitizeHuntNumericMap(
        eligibleRepIds,
        capture.block_reps,
        MAX_BLOCK_REPS_ENTRIES,
        isValidBlockReps,
      )
      const merged = { ...state.captured_block_reps }
      for (const id of eligibleRepIds) {
        delete merged[id]
      }
      if (sanitized !== null) {
        for (const [id, count] of Object.entries(sanitized)) {
          merged[id] = count
        }
      }
      nextCapturedReps = merged
    }
  }

  let nextCapturedPaceDrops = state.captured_block_pace_drops
  if (capture?.block_pace_drops !== undefined) {
    if (capture.block_pace_drops === null) {
      const cleaned = { ...state.captured_block_pace_drops }
      for (const id of eligibleRunIds) {
        delete cleaned[id]
      }
      nextCapturedPaceDrops = cleaned
    } else {
      const sanitized = sanitizeHuntNumericMap(
        eligibleRunIds,
        capture.block_pace_drops,
        MAX_PACE_DROPS_ENTRIES,
        isValidPaceDrops,
      )
      const merged = { ...state.captured_block_pace_drops }
      for (const id of eligibleRunIds) {
        delete merged[id]
      }
      if (sanitized !== null) {
        for (const [id, count] of Object.entries(sanitized)) {
          merged[id] = count
        }
      }
      nextCapturedPaceDrops = merged
    }
  }

  let nextCapturedRunQuality = state.captured_run_quality
  if (capture?.block_run_quality !== undefined) {
    if (capture.block_run_quality === null) {
      const cleaned = { ...state.captured_run_quality }
      for (const id of eligibleRunIds) {
        delete cleaned[id]
      }
      nextCapturedRunQuality = cleaned
    } else {
      const sanitized = sanitizeHuntRunQualityMap(
        eligibleRunIds,
        capture.block_run_quality,
      )
      const merged = { ...state.captured_run_quality }
      for (const id of eligibleRunIds) {
        delete merged[id]
      }
      if (sanitized !== null) {
        for (const [id, quality] of Object.entries(sanitized)) {
          merged[id] = quality
        }
      }
      nextCapturedRunQuality = merged
    }
  }

  const nextIndex = state.current_index + 1
  if (nextIndex >= state.items.length) {
    return {
      state: {
        ...state,
        captured_block_reps: nextCapturedReps,
        captured_block_pace_drops: nextCapturedPaceDrops,
        captured_run_quality: nextCapturedRunQuality,
        status: 'completed',
        paused_from: null,
        segment_started_at_ms: null,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
        finished_at_ms: nowMs,
      },
      cues: [],
    }
  }

  if (startMode === 'immediate') {
    return {
      state: {
        ...state,
        current_index: nextIndex,
        captured_block_reps: nextCapturedReps,
        captured_block_pace_drops: nextCapturedPaceDrops,
        captured_run_quality: nextCapturedRunQuality,
        status: 'running',
        paused_from: null,
        segment_started_at_ms: nowMs,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
        finished_at_ms: null,
      },
      cues: [{ kind: 'block_start', label: 'Go' }],
    }
  }

  if (startMode === 'ready') {
    return {
      state: {
        ...state,
        current_index: nextIndex,
        captured_block_reps: nextCapturedReps,
        captured_block_pace_drops: nextCapturedPaceDrops,
        captured_run_quality: nextCapturedRunQuality,
        status: 'ready',
        paused_from: null,
        segment_started_at_ms: null,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
        finished_at_ms: null,
      },
      cues: [],
    }
  }

  return {
    state: {
      ...state,
      current_index: nextIndex,
      captured_block_reps: nextCapturedReps,
      captured_block_pace_drops: nextCapturedPaceDrops,
      captured_run_quality: nextCapturedRunQuality,
      status: 'preparing',
      paused_from: null,
      segment_started_at_ms: nowMs,
      accumulated_ms: 0,
      halfway_cue_fired: false,
      last_countdown_cue_sec: 5,
      finished_at_ms: null,
    },
    cues: [{ kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' }],
  }
}

export function skipCurrentBlock(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  const canSkip =
    state.status === 'ready' ||
    state.status === 'preparing' ||
    state.status === 'running' ||
    state.status === 'paused' ||
    state.status === 'ceiling_reached'
  const currentItem = state.items[state.current_index]

  if (!canSkip || !currentItem || !Number.isFinite(nowMs)) {
    return { state, cues: [] }
  }

  const updatedItems = state.items.map((item, idx) =>
    idx === state.current_index
      ? {
          ...item,
          outcome: {
            completed: false,
            actual_duration_sec: 0,
          },
        }
      : item,
  )

  return advanceFromIndex(state, updatedItems, nowMs, 'skip')
}

export function endSessionEarly(
  state: HuntSessionState,
  nowMs: number,
): HuntTransitionResult {
  const isTerminal =
    state.status === 'completed' || state.status === 'ended_early'

  if (isTerminal || !hasCompletedMainEventBlock(state) || !Number.isFinite(nowMs)) {
    return { state, cues: [] }
  }

  const isCeilingMain =
    state.status === 'ceiling_reached' &&
    state.items[state.current_index]?.planned_block.phase === 'main_event'

  const updatedItems = state.items.map((item, idx) => {
    if (isCeilingMain && idx === state.current_index) {
      return {
        ...item,
        outcome: {
          completed: true,
          actual_duration_sec: item.planned_block.planned_duration_sec,
        },
      }
    }

    if (item.outcome === null) {
      return {
        ...item,
        outcome: {
          completed: false,
          actual_duration_sec: 0,
        },
      }
    }

    return item
  })

  return {
    state: {
      ...state,
      items: updatedItems,
      status: 'ended_early',
      paused_from: null,
      segment_started_at_ms: null,
      accumulated_ms: 0,
      halfway_cue_fired: false,
      last_countdown_cue_sec: null,
      finished_at_ms: nowMs,
    },
    cues: [],
  }
}

export function getHuntClockSnapshot(
  state: HuntSessionState,
  nowMs: number,
): HuntClockSnapshot {
  const currentItem = state.items[state.current_index]
  if (
    state.status === 'completed' ||
    state.status === 'ended_early' ||
    !currentItem
  ) {
    return {
      display_remaining_sec: 0,
      elapsed_sec: 0,
      target_sec: 0,
      progress_ratio: 1,
    }
  }

  const isPrepTarget =
    state.status === 'preparing' ||
    (state.status === 'paused' && state.paused_from === 'preparing')
  const targetSec = isPrepTarget
    ? getPrepDurationSec(currentItem.planned_block.phase)
    : currentItem.planned_block.planned_duration_sec

  if (state.status === 'ready') {
    return {
      display_remaining_sec: targetSec,
      elapsed_sec: 0,
      target_sec: targetSec,
      progress_ratio: 0,
    }
  }

  if (state.status === 'phase_review') {
    return {
      display_remaining_sec: 0,
      elapsed_sec: currentItem.outcome?.actual_duration_sec ?? targetSec,
      target_sec: targetSec,
      progress_ratio: 1,
    }
  }

  if (state.status === 'ceiling_reached') {
    return {
      display_remaining_sec: 0,
      elapsed_sec: targetSec,
      target_sec: targetSec,
      progress_ratio: 1,
    }
  }

  const targetMs = targetSec * 1000
  const safeNowMs = Number.isFinite(nowMs)
    ? nowMs
    : (state.segment_started_at_ms ?? 0)
  const deltaMs =
    state.segment_started_at_ms !== null
      ? Math.max(0, safeNowMs - state.segment_started_at_ms)
      : 0
  const elapsedMs = Math.min(targetMs, Math.max(0, state.accumulated_ms) + deltaMs)
  const remainingMs = Math.max(0, targetMs - elapsedMs)

  return {
    display_remaining_sec: Math.ceil(remainingMs / 1000),
    elapsed_sec: Math.floor(elapsedMs / 1000),
    target_sec: targetSec,
    progress_ratio: targetMs > 0 ? elapsedMs / targetMs : 1,
  }
}

export function hasCompletedMainEventBlock(state: HuntSessionState): boolean {
  if (
    state.items.some(
      (item) =>
        item.planned_block.phase === 'main_event' &&
        item.outcome?.completed === true,
    )
  ) {
    return true
  }

  return (
    state.status === 'ceiling_reached' &&
    state.items[state.current_index]?.planned_block.phase === 'main_event'
  )
}

export function shouldAutoSaveOnCompletion(state: HuntSessionState): boolean {
  if (state.level_executed === 1) {
    return state.items.some((item) => item.outcome?.completed === true)
  }
  return hasCompletedMainEventBlock(state)
}

export function computeCompletedDecompression(
  items: readonly HuntBlockRuntime[],
): boolean {
  const f3 = items.filter(
    (item) => item.planned_block.phase === 'feline_decompression',
  )
  return f3.length > 0 && f3.every((item) => item.outcome?.completed === true)
}

export function resolveHuntMainEventReps(
  state: HuntSessionState,
  blockReps: Readonly<BlockRepsMap> | null | undefined,
  manualTotal?: number | null,
): HuntResolvedMainEventReps {
  const completedMainIds = getCompletedMainEventIds(state)
  const cleanBlockReps = sanitizeHuntNumericMap(
    completedMainIds,
    blockReps,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )

  let rawSum = 0
  if (cleanBlockReps !== null) {
    for (const count of Object.values(cleanBlockReps)) {
      rawSum += count
    }
  }

  const completeCoverage =
    completedMainIds.size > 0 &&
    cleanBlockReps !== null &&
    [...completedMainIds].every((id) => cleanBlockReps[id] !== undefined)

  const mainEventReps = resolveMainEventRepsFromBlocks(
    cleanBlockReps,
    manualTotal ?? null,
    {
      completeCoverage,
      minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[state.level_executed].high,
    },
  )

  return {
    main_event_reps: mainEventReps,
    complete_coverage: completeCoverage,
    raw_sum: rawSum,
  }
}

export function buildWorkoutSessionLogInput(
  state: HuntSessionState,
  finishedIso: string,
  adjustments?: Partial<HuntClosingAdjustments>,
): HuntSessionLogPayload {
  const completedMainIds = getCompletedMainEventIds(state)
  const rawBlockReps =
    adjustments?.block_reps !== undefined
      ? adjustments.block_reps
      : state.captured_block_reps
  const rawBlockPaceDrops =
    adjustments?.block_pace_drops !== undefined
      ? adjustments.block_pace_drops
      : state.captured_block_pace_drops
  const rawBlockRunQuality =
    adjustments?.block_run_quality !== undefined
      ? adjustments.block_run_quality
      : state.captured_run_quality
  const rawBlockGps =
    adjustments?.block_gps_metrics !== undefined
      ? adjustments.block_gps_metrics
      : (state.captured_block_gps ?? {})

  const cleanBlockReps = sanitizeHuntNumericMap(
    completedMainIds,
    rawBlockReps,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )
  const cleanBlockPaceDrops = sanitizeHuntNumericMap(
    completedMainIds,
    rawBlockPaceDrops,
    MAX_PACE_DROPS_ENTRIES,
    isValidPaceDrops,
  )
  const cleanBlockRunQuality = sanitizeHuntRunQualityMap(
    completedMainIds,
    rawBlockRunQuality,
  )
  const cleanBlockGps = sanitizeHuntGpsMetricsMap(completedMainIds, rawBlockGps)
  const resolvedReps = resolveHuntMainEventReps(
    state,
    cleanBlockReps,
    adjustments?.main_event_reps ?? null,
  )

  const blocks: WorkoutBlock[] = state.items.map((item) => {
    const planned = item.planned_block
    const block: WorkoutBlock = {
      phase: planned.phase,
      exercise_id: planned.exercise_id,
      planned_duration_sec: planned.planned_duration_sec,
      actual_duration_sec: item.outcome?.actual_duration_sec ?? 0,
      stopping_criterion: planned.stopping_criterion,
      completed: item.outcome?.completed ?? false,
    }
    if (planned.substituted_from_id !== undefined) {
      block.substituted_from_id = planned.substituted_from_id
    }
    if (planned.adaptation_note !== undefined) {
      block.adaptation_note = planned.adaptation_note
    }
    return block
  })

  const trimmedNotes = adjustments?.notes?.trim() ?? ''

  return {
    id: state.session_id,
    date: finishedIso,
    level_executed: state.level_executed,
    ...(state.check_in_id !== undefined ? { check_in_id: state.check_in_id } : {}),
    ...(state.equipment_profile_id !== undefined
      ? { equipment_profile_id: state.equipment_profile_id }
      : {}),
    blocks,
    completed_decompression: computeCompletedDecompression(state.items),
    post_session_feeling: adjustments?.post_session_feeling ?? 'steady',
    ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
    main_event_reps: resolvedReps.main_event_reps,
    block_reps: cleanBlockReps,
    block_pace_drops: cleanBlockPaceDrops,
    block_run_quality: cleanBlockRunQuality,
    ...(cleanBlockGps !== null ? { block_gps_metrics: cleanBlockGps } : {}),
    session_rpe: adjustments?.session_rpe ?? null,
  }
}

function summarizeMainEventDurations(blocks: readonly WorkoutBlock[]): {
  actualSec: number
  plannedSec: number
  ratio: number
} {
  let actualSec = 0
  let plannedSec = 0
  for (const block of blocks) {
    if (block.phase !== 'main_event') {
      continue
    }
    plannedSec += Math.max(0, block.planned_duration_sec)
    if (block.completed === false) {
      continue
    }
    actualSec += Math.max(
      0,
      block.actual_duration_sec ?? block.planned_duration_sec,
    )
  }
  const ratio = plannedSec > 0 ? actualSec / plannedSec : 1
  return { actualSec, plannedSec, ratio }
}

/**
 * Compara de forma pura y determinista la sesión recién completada frente al historial
 * reciente de `workoutSessions` en IndexedDB (tiempos reales vs. planificados, repeticiones,
 * cortes de esfuerzo en carrera, RPE y sensación post-sesión).
 */
export function evaluateSessionPerformanceComparison(
  current: SessionComparisonInput,
  recentSessions: readonly WorkoutSessionLog[],
): SessionPerformanceComparison {
  const activeHistory = recentSessions.filter(
    (s) => s.id !== current.id && s.level_executed >= 1,
  )
  const sameLevelHistory = activeHistory
    .filter((s) => s.level_executed === current.level_executed)
    .slice(0, 5)
  const comparable =
    sameLevelHistory.length > 0 ? sameLevelHistory : activeHistory.slice(0, 5)
  const comparableScope: 'first_session' | 'same_level' | 'all_active' =
    comparable.length === 0
      ? 'first_session'
      : sameLevelHistory.length > 0
        ? 'same_level'
        : 'all_active'

  const curDur = summarizeMainEventDurations(current.blocks)
  const durationAdherencePct = Math.round(curDur.ratio * 100)
  const signals: SessionComparisonSignal[] = []

  // Primera referencia sin sesiones previas comparables
  if (comparable.length === 0) {
    signals.push({
      label: 'Tiempo real en Evento Principal',
      value: `${curDur.actualSec} s / ${curDur.plannedSec} s (${durationAdherencePct} %)`,
      delta: 'Primera referencia',
      tone: durationAdherencePct >= 80 ? 'positive' : 'neutral',
    })

    if (current.block_reps && Object.keys(current.block_reps).length > 0) {
      const totalReps = Object.values(current.block_reps).reduce(
        (sum, n) => sum + n,
        0,
      )
      signals.push({
        label: 'Repeticiones registradas',
        value: `${totalReps} rep. (${Object.keys(current.block_reps).length} bloque${Object.keys(current.block_reps).length === 1 ? '' : 's'})`,
        delta: 'Base inicial',
        tone: 'neutral',
      })
    }

    if (
      current.block_pace_drops &&
      Object.keys(current.block_pace_drops).length > 0
    ) {
      const totalDrops = Object.values(current.block_pace_drops).reduce(
        (sum, n) => sum + n,
        0,
      )
      signals.push({
        label: 'Cortes de ritmo en carrera',
        value: `${totalDrops} ${totalDrops === 1 ? 'corte' : 'cortes'}`,
        delta:
          totalDrops === 0
            ? 'Velocidad máxima sostenida'
            : 'Base inicial de velocidad',
        tone: totalDrops === 0 ? 'positive' : totalDrops >= 3 ? 'caution' : 'neutral',
      })
    }

    if (
      current.block_run_quality &&
      Object.keys(current.block_run_quality).length > 0
    ) {
      const scores = Object.values(current.block_run_quality).map(
        (q) => RUN_QUALITY_SCORE[q],
      )
      const avgQuality =
        scores.reduce((sum, n) => sum + n, 0) / scores.length
      signals.push({
        label: 'Calidad y tolerancia en carrera',
        value: formatRunQualityAvgLabel(avgQuality),
        delta: 'Base inicial de calidad de velocidad',
        tone:
          avgQuality >= 2.5
            ? 'positive'
            : avgQuality < 1.5
              ? 'caution'
              : 'neutral',
      })
    }

    if (!current.completed_decompression) {
      signals.push({
        label: 'Descompresión Felina',
        value: 'Incompleta',
        delta: 'Recuerda cerrar Fase 3 para acelerar recuperación',
        tone: 'caution',
      })
    }

    return {
      verdict: 'baseline',
      headline: 'Primera referencia registrada',
      summary:
        'A partir de tu próxima sesión comparable evaluaremos evolución de tiempos reales, repeticiones, cortes en carrera, RPE y sensación vital.',
      comparable_count: 0,
      comparable_scope: comparableScope,
      current_main_actual_sec: curDur.actualSec,
      current_main_planned_sec: curDur.plannedSec,
      duration_adherence_pct: durationAdherencePct,
      signals,
    }
  }

  let positivePoints = 0
  let cautionPoints = 0

  // 1. Adherencia temporal real vs. planificada
  const avgBaseDurRatio =
    comparable.reduce(
      (sum, s) => sum + summarizeMainEventDurations(s.blocks).ratio,
      0,
    ) / comparable.length
  const durDeltaPct = Math.round((curDur.ratio - avgBaseDurRatio) * 100)
  const durTone: SessionComparisonSignal['tone'] =
    durDeltaPct >= 8
      ? 'positive'
      : durDeltaPct <= -12 || curDur.ratio < 0.7
        ? 'caution'
        : 'neutral'
  if (durTone === 'positive') positivePoints += 1
  if (durTone === 'caution') cautionPoints += 1

  signals.push({
    label: 'Tiempo real vs. planificado (Evento Principal)',
    value: `${curDur.actualSec} s / ${curDur.plannedSec} s (${durationAdherencePct} %)`,
    delta:
      durDeltaPct > 0
        ? `+${durDeltaPct} % frente a tu media previa`
        : durDeltaPct < 0
          ? `${durDeltaPct} % frente a tu media previa`
          : 'Igual que tu media previa',
    tone: durTone,
  })

  // 2. Repeticiones comparables (prioridad ejercicios comunes en block_reps, fallback main_event_reps)
  const curRepsMap = current.block_reps ?? {}
  const curRepIds = Object.keys(curRepsMap)
  let matchedRepCount = 0
  let curMatchedRepsSum = 0
  let baseMatchedRepsSum = 0

  for (const exId of curRepIds) {
    const priorValues: number[] = []
    for (const s of comparable) {
      const priorMap = parseSessionBlockReps(s.notes)
      if (priorMap[exId] !== undefined) {
        priorValues.push(priorMap[exId])
      }
    }
    if (priorValues.length > 0) {
      matchedRepCount += 1
      curMatchedRepsSum += curRepsMap[exId]
      baseMatchedRepsSum +=
        priorValues.reduce((sum, n) => sum + n, 0) / priorValues.length
    }
  }

  if (matchedRepCount > 0 && baseMatchedRepsSum > 0) {
    const deltaReps = Math.round(curMatchedRepsSum - baseMatchedRepsSum)
    const pctChange = (curMatchedRepsSum - baseMatchedRepsSum) / baseMatchedRepsSum
    const repTone: SessionComparisonSignal['tone'] =
      pctChange >= 0.05 && deltaReps >= 1
        ? 'positive'
        : pctChange <= -0.08 && deltaReps <= -1
          ? 'caution'
          : 'neutral'
    if (repTone === 'positive') positivePoints += 2
    if (repTone === 'caution') cautionPoints += 2

    signals.push({
      label: `Repeticiones en ejercicios comunes (${matchedRepCount})`,
      value: `${curMatchedRepsSum} rep.`,
      delta:
        deltaReps > 0
          ? `+${deltaReps} rep. frente a media previa (${Math.round(baseMatchedRepsSum)})`
          : deltaReps < 0
            ? `${deltaReps} rep. frente a media previa (${Math.round(baseMatchedRepsSum)})`
            : `Estable frente a media previa (${Math.round(baseMatchedRepsSum)})`,
      tone: repTone,
    })
  } else if (current.main_event_reps !== null) {
    const priorTotals = comparable
      .map((s) => parseSessionIntensityNotes(s.notes).main_event_reps)
      .filter((n): n is number => n !== null)
    if (priorTotals.length > 0) {
      const baseAvg =
        priorTotals.reduce((sum, n) => sum + n, 0) / priorTotals.length
      const deltaReps = Math.round(current.main_event_reps - baseAvg)
      const pctChange = baseAvg > 0 ? (current.main_event_reps - baseAvg) / baseAvg : 0
      const repTone: SessionComparisonSignal['tone'] =
        pctChange >= 0.08
          ? 'positive'
          : pctChange <= -0.1
            ? 'caution'
            : 'neutral'
      if (repTone === 'positive') positivePoints += 1
      if (repTone === 'caution') cautionPoints += 1

      signals.push({
        label: 'Repeticiones acumuladas',
        value: `${current.main_event_reps} rep.`,
        delta:
          deltaReps > 0
            ? `+${deltaReps} rep. frente a media previa (${Math.round(baseAvg)})`
            : deltaReps < 0
              ? `${deltaReps} rep. frente a media previa (${Math.round(baseAvg)})`
              : `Estable (${Math.round(baseAvg)} rep.)`,
        tone: repTone,
      })
    }
  }

  // 3. Cortes de esfuerzo en carrera / desplazamiento de velocidad (menos cortes = mejor capacidad)
  const curDropsMap = current.block_pace_drops ?? {}
  const curDropIds = Object.keys(curDropsMap)
  if (curDropIds.length > 0) {
    const curTotalDrops = Object.values(curDropsMap).reduce(
      (sum, n) => sum + n,
      0,
    )
    let matchedDropBlocks = 0
    let curMatchedDrops = 0
    let baseMatchedDrops = 0

    for (const exId of curDropIds) {
      const priorValues: number[] = []
      for (const s of comparable) {
        const priorMap = parseSessionPaceDrops(s.notes)
        if (priorMap[exId] !== undefined) {
          priorValues.push(priorMap[exId])
        }
      }
      if (priorValues.length > 0) {
        matchedDropBlocks += 1
        curMatchedDrops += curDropsMap[exId]
        baseMatchedDrops +=
          priorValues.reduce((sum, n) => sum + n, 0) / priorValues.length
      }
    }

    if (matchedDropBlocks > 0) {
      const dropDelta =
        Math.round((curMatchedDrops - baseMatchedDrops) * 10) / 10
      const dropTone: SessionComparisonSignal['tone'] =
        dropDelta <= -0.5 || (curMatchedDrops === 0 && baseMatchedDrops === 0)
          ? 'positive'
          : dropDelta >= 1
            ? 'caution'
            : 'neutral'
      if (dropDelta <= -0.5) positivePoints += 2
      else if (curMatchedDrops === 0 && baseMatchedDrops === 0) positivePoints += 1
      else if (dropDelta >= 1) cautionPoints += 2

      signals.push({
        label: 'Cortes de ritmo en carrera',
        value: `${curMatchedDrops} ${curMatchedDrops === 1 ? 'corte' : 'cortes'}`,
        delta:
          dropDelta < 0
            ? `${dropDelta} cortes menos que tu media previa (mejor velocidad sostenida)`
            : dropDelta > 0
              ? `+${dropDelta} cortes más que tu media previa (mayor fatiga en velocidad)`
              : curMatchedDrops === 0
                ? 'Velocidad máxima sostenida sin cortes'
                : 'Igual que tu media previa',
        tone: dropTone,
      })
    } else {
      const dropTone: SessionComparisonSignal['tone'] =
        curTotalDrops === 0
          ? 'positive'
          : curTotalDrops >= 3
            ? 'caution'
            : 'neutral'
      if (dropTone === 'positive') positivePoints += 1
      if (dropTone === 'caution') cautionPoints += 1
      signals.push({
        label: 'Cortes de ritmo en carrera',
        value: `${curTotalDrops} ${curTotalDrops === 1 ? 'corte' : 'cortes'}`,
        delta:
          curTotalDrops === 0
            ? 'Sin cortes de esfuerzo máximo'
            : 'Primer registro de carrera para comparar',
        tone: dropTone,
      })
    }
  }

  // 3b. Calidad y percepción de caída de velocidad/técnica en carrera
  const curQualityMap = current.block_run_quality ?? {}
  const curQualityValues = Object.values(curQualityMap)
  if (curQualityValues.length > 0) {
    const curAvgQuality =
      curQualityValues.reduce((sum, q) => sum + RUN_QUALITY_SCORE[q], 0) /
      curQualityValues.length
    const priorQualityScores: number[] = []
    for (const s of comparable) {
      const priorMap = parseSessionRunQuality(s.notes)
      const vals = Object.values(priorMap)
      if (vals.length > 0) {
        priorQualityScores.push(
          vals.reduce((sum, q) => sum + RUN_QUALITY_SCORE[q], 0) / vals.length,
        )
      }
    }

    if (priorQualityScores.length > 0) {
      const baseAvgQuality =
        priorQualityScores.reduce((sum, n) => sum + n, 0) /
        priorQualityScores.length
      const deltaQuality = curAvgQuality - baseAvgQuality
      const qualityTone: SessionComparisonSignal['tone'] =
        deltaQuality >= 0.45 || (curAvgQuality >= 2.75 && baseAvgQuality >= 2.75)
          ? 'positive'
          : deltaQuality <= -0.45 || curAvgQuality < 1.5
            ? 'caution'
            : 'neutral'
      if (deltaQuality >= 0.45) positivePoints += 1
      else if (deltaQuality <= -0.45 || curAvgQuality < 1.5) cautionPoints += 1

      signals.push({
        label: 'Calidad y tolerancia en carrera',
        value: formatRunQualityAvgLabel(curAvgQuality),
        delta:
          deltaQuality >= 0.45
            ? 'Mejor control técnico/velocidad que tu media previa'
            : deltaQuality <= -0.45
              ? 'Mayor caída de velocidad/técnica frente a tu media previa'
              : 'Consistente con tu calidad de carrera previa',
        tone: qualityTone,
      })
    } else {
      const qualityTone: SessionComparisonSignal['tone'] =
        curAvgQuality >= 2.5
          ? 'positive'
          : curAvgQuality < 1.5
            ? 'caution'
            : 'neutral'
      if (qualityTone === 'positive') positivePoints += 1
      if (qualityTone === 'caution') cautionPoints += 1
      signals.push({
        label: 'Calidad y tolerancia en carrera',
        value: formatRunQualityAvgLabel(curAvgQuality),
        delta:
          qualityTone === 'positive'
            ? 'Respuesta elástica limpia en carrera'
            : qualityTone === 'caution'
              ? 'Caída acusada de velocidad/técnica'
              : 'Referencia inicial de calidad en carrera',
        tone: qualityTone,
      })
    }
  }

  // 4. RPE percibido frente a media comparable
  if (current.session_rpe !== null) {
    const priorRpes = comparable
      .map((s) => computeSessionAverageRpe(s.blocks))
      .filter((r): r is number => r !== null)
    if (priorRpes.length > 0) {
      const baseAvgRpe =
        Math.round(
          (priorRpes.reduce((sum, n) => sum + n, 0) / priorRpes.length) * 10,
        ) / 10
      const rpeDelta = Math.round((current.session_rpe - baseAvgRpe) * 10) / 10
      const rpeTone: SessionComparisonSignal['tone'] =
        rpeDelta <= -0.8 && cautionPoints === 0
          ? 'positive'
          : rpeDelta >= 1.2 || current.session_rpe >= 9
            ? 'caution'
            : 'neutral'
      if (rpeTone === 'positive') positivePoints += 1
      if (rpeTone === 'caution') cautionPoints += 1

      signals.push({
        label: 'Esfuerzo percibido (RPE)',
        value: `RPE ${current.session_rpe}`,
        delta:
          rpeDelta < 0
            ? `${rpeDelta} frente a media previa (${baseAvgRpe})`
            : rpeDelta > 0
              ? `+${rpeDelta} frente a media previa (${baseAvgRpe})`
              : `Igual que media previa (${baseAvgRpe})`,
        tone: rpeTone,
      })
    }
  }

  // 5. Sensación post-sesión y descompresión
  const curVitality = FEELING_VITALITY_SCORE[current.post_session_feeling]
  const avgBaseVitality =
    comparable.reduce(
      (sum, s) => sum + FEELING_VITALITY_SCORE[s.post_session_feeling],
      0,
    ) / comparable.length
  const vitalityDelta = curVitality - avgBaseVitality

  if (current.post_session_feeling === 'depleted') {
    cautionPoints += 2
    signals.push({
      label: 'Sensación al finalizar',
      value: 'Agotado',
      delta: 'Señal clara de sobrecarga — prioriza recuperación',
      tone: 'caution',
    })
  } else if (current.post_session_feeling === 'fatigued') {
    cautionPoints += 1
    signals.push({
      label: 'Sensación al finalizar',
      value: 'Fatigado',
      delta: 'Fatiga acumulada frente a tu rango habitual',
      tone: 'caution',
    })
  } else if (vitalityDelta >= 0.75) {
    positivePoints += 1
    signals.push({
      label: 'Sensación al finalizar',
      value:
        current.post_session_feeling === 'vital_elastic'
          ? 'Vital y elástico'
          : 'Energizado',
      delta: 'Mejor sensación vital que tu media reciente',
      tone: 'positive',
    })
  }

  if (!current.completed_decompression) {
    cautionPoints += 1
    signals.push({
      label: 'Descompresión Felina',
      value: 'Incompleta',
      delta: 'Penalización de recuperación activa en el motor biológico',
      tone: 'caution',
    })
  }

  let verdict: SessionComparisonVerdict
  let headline: string
  let summary: string

  if (
    (cautionPoints >= 2 && cautionPoints > positivePoints) ||
    (cautionPoints >= 1 && positivePoints === 0)
  ) {
    verdict = 'fatigued_or_declining'
    headline = 'Señales de fatiga o retroceso'
    summary = `Comparado con tus últimas ${comparable.length} sesiones${comparableScope === 'same_level' ? ` de Nivel ${current.level_executed}` : ''}, aparecen señales de desgaste o menor capacidad. Respeta la ventana de recuperación antes de volver a exigir el máximo.`
  } else if (positivePoints >= 2 && positivePoints > cautionPoints) {
    verdict = 'improved'
    headline = 'Mejora física frente a tu historial'
    summary = `Comparado con tus últimas ${comparable.length} sesiones${comparableScope === 'same_level' ? ` de Nivel ${current.level_executed}` : ''}, sostienes mejor rendimiento o calidad con buen control del esfuerzo.`
  } else {
    verdict = 'steady'
    headline = 'En buen rango y consistente'
    summary = `Tu ejecución se mantiene estable frente a tus últimas ${comparable.length} sesiones${comparableScope === 'same_level' ? ` de Nivel ${current.level_executed}` : ''}, estimulando sin señales de sobrefatiga.`
  }

  return {
    verdict,
    headline,
    summary,
    comparable_count: comparable.length,
    comparable_scope: comparableScope,
    current_main_actual_sec: curDur.actualSec,
    current_main_planned_sec: curDur.plannedSec,
    duration_adherence_pct: durationAdherencePct,
    signals,
  }
}
