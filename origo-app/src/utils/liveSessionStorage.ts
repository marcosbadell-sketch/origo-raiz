import {
  clampSafeBlockDuration,
  getBlockCaptureMode,
  getPrepDurationSec,
  type CountdownSecond,
  type HuntBlockCaptureMode,
  type HuntBlockOutcome,
  type HuntBlockRuntime,
  type HuntSessionState,
  type HuntTimerStatus,
} from '../engine/huntTimer'
import {
  isValidBlockGpsMetric,
  isValidBlockReps,
  isValidPaceDrops,
  isValidRunEffortQuality,
  MAX_BLOCK_REPS_ENTRIES,
  MAX_GPS_METRICS_ENTRIES,
  MAX_PACE_DROPS_ENTRIES,
  MAX_RUN_QUALITY_ENTRIES,
  type BlockGpsMetricsMap,
  type BlockPaceDropsMap,
  type BlockRepsMap,
  type BlockRunQualityMap,
} from '../engine/sessionIntensity'
import type {
  BlockSelectionSource,
  GeneratedBlockTrace,
  GeneratedSessionPlan,
} from '../engine/workoutGenerator'
import {
  BODY_ZONES,
  SESSION_PHASES,
  STOPPING_CRITERIA,
  type ActiveTrainingLevel,
  type BodyZone,
  type RpeScale,
  type SessionPhase,
  type StoppingCriterion,
  type WorkoutBlock,
} from '../types/domain'
import type { LiveSessionPreferences } from './outdoorFeedback'

export type { LiveSessionPreferences } from './outdoorFeedback'

export const LIVE_SESSION_STORAGE_KEY = 'origo:live-session:v1'
export const LIVE_SESSION_TTL_MS = 4 * 60 * 60 * 1000
export const LIVE_SESSION_FUTURE_SKEW_MS = 60 * 1000
export const MAX_LIVE_SESSION_BYTES = 64 * 1024

/** Fin del año UTC 9999 (garantiza ISO 8601 con año de 4 dígitos compatible con STRICT_ISO_REGEX) */
const MAX_FOUR_DIGIT_YEAR_EPOCH_MS = 253_402_300_799_999

export interface LiveSessionSnapshotV1 {
  schema_version: 1
  saved_at_ms: number
  plan: GeneratedSessionPlan
  timer_state: HuntSessionState
  preferences: LiveSessionPreferences
}

const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
])

const BLOCK_KEY_REGEX = /^[a-z0-9][a-z0-9_-]{0,63}$/

const SESSION_PHASE_SET: ReadonlySet<string> = new Set(SESSION_PHASES)
const STOPPING_CRITERION_SET: ReadonlySet<string> = new Set(STOPPING_CRITERIA)
const BODY_ZONE_SET: ReadonlySet<string> = new Set(BODY_ZONES)

const VALID_STATUS_RECORD: Record<HuntTimerStatus, true> = {
  preparing: true,
  ready: true,
  running: true,
  paused: true,
  phase_review: true,
  ceiling_reached: true,
  completed: true,
  ended_early: true,
}
const VALID_HUNT_STATUSES: ReadonlySet<string> = new Set(
  Object.keys(VALID_STATUS_RECORD),
)

const VALID_CAPTURE_MODE_RECORD: Record<HuntBlockCaptureMode, true> = {
  none: true,
  reps: true,
  pace_drops: true,
}
const VALID_CAPTURE_MODES: ReadonlySet<string> = new Set(
  Object.keys(VALID_CAPTURE_MODE_RECORD),
)

const VALID_SELECTION_SOURCE_RECORD: Record<BlockSelectionSource, true> = {
  direct_slot: true,
  substitute_zone_map: true,
  substitute_regression: true,
  substitute_same_pattern: true,
  substitute_global_safe: true,
  orange_flushing: true,
  yellow_l3_mobility: true,
}
const VALID_SELECTION_SOURCES: ReadonlySet<string> = new Set(
  Object.keys(VALID_SELECTION_SOURCE_RECORD),
)

function getDefaultLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
    return null
  } catch {
    return null
  }
}

function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function hasForbiddenKeysRecursive(
  value: unknown,
  seen: Set<unknown> = new Set(),
): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  if (seen.has(value)) {
    return false
  }
  seen.add(value)

  if (Array.isArray(value)) {
    for (const item of value) {
      if (hasForbiddenKeysRecursive(item, seen)) {
        return true
      }
    }
    return false
  }

  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) {
      return true
    }
    if (hasForbiddenKeysRecursive((value as Record<string, unknown>)[key], seen)) {
      return true
    }
  }

  return false
}

function isValidEpochMs(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_FOUR_DIGIT_YEAR_EPOCH_MS
  )
}

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIntegerInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  )
}

function validateCapturedMap(
  raw: unknown,
  maxEntries: number,
  isValidValue: (value: unknown) => value is number,
): Record<string, number> | null {
  if (raw === undefined) {
    return {}
  }
  if (!isPlainObject(raw)) {
    return null
  }
  const entries = Object.entries(raw)
  if (entries.length > maxEntries) {
    return null
  }
  const clean: Record<string, number> = {}
  for (const [key, value] of entries) {
    if (!BLOCK_KEY_REGEX.test(key) || !isValidValue(value)) {
      return null
    }
    clean[key] = value
  }
  return clean
}

function validateCapturedRunQualityMap(raw: unknown): BlockRunQualityMap | null {
  if (raw === undefined) {
    return {}
  }
  if (!isPlainObject(raw)) {
    return null
  }
  const entries = Object.entries(raw)
  if (entries.length > MAX_RUN_QUALITY_ENTRIES) {
    return null
  }
  const clean: BlockRunQualityMap = {}
  for (const [key, value] of entries) {
    if (!BLOCK_KEY_REGEX.test(key) || !isValidRunEffortQuality(value)) {
      return null
    }
    clean[key] = value
  }
  return clean
}

function validateWorkoutBlock(raw: unknown): WorkoutBlock | null {
  if (!isPlainObject(raw)) {
    return null
  }
  if (typeof raw.phase !== 'string' || !SESSION_PHASE_SET.has(raw.phase)) {
    return null
  }
  if (!isNonEmptyTrimmedString(raw.exercise_id)) {
    return null
  }
  if (
    typeof raw.planned_duration_sec !== 'number' ||
    !Number.isFinite(raw.planned_duration_sec) ||
    raw.planned_duration_sec <= 0
  ) {
    return null
  }
  if (
    raw.actual_duration_sec !== undefined &&
    (typeof raw.actual_duration_sec !== 'number' ||
      !Number.isFinite(raw.actual_duration_sec) ||
      raw.actual_duration_sec < 0)
  ) {
    return null
  }
  if (
    typeof raw.stopping_criterion !== 'string' ||
    !STOPPING_CRITERION_SET.has(raw.stopping_criterion)
  ) {
    return null
  }
  if (raw.rpe !== undefined && !isIntegerInRange(raw.rpe, 1, 10)) {
    return null
  }
  if (
    raw.substituted_from_id !== undefined &&
    !isNonEmptyTrimmedString(raw.substituted_from_id)
  ) {
    return null
  }
  if (raw.adaptation_note !== undefined && typeof raw.adaptation_note !== 'string') {
    return null
  }
  if (raw.completed !== undefined && typeof raw.completed !== 'boolean') {
    return null
  }

  return {
    phase: raw.phase as SessionPhase,
    exercise_id: raw.exercise_id.trim(),
    planned_duration_sec: raw.planned_duration_sec,
    ...(raw.actual_duration_sec !== undefined
      ? { actual_duration_sec: raw.actual_duration_sec }
      : {}),
    stopping_criterion: raw.stopping_criterion as StoppingCriterion,
    ...(raw.rpe !== undefined ? { rpe: raw.rpe as RpeScale } : {}),
    ...(raw.substituted_from_id !== undefined
      ? { substituted_from_id: raw.substituted_from_id.trim() }
      : {}),
    ...(raw.adaptation_note !== undefined
      ? { adaptation_note: raw.adaptation_note }
      : {}),
    ...(raw.completed !== undefined ? { completed: raw.completed } : {}),
  }
}

function validateBlockTrace(raw: unknown): GeneratedBlockTrace | null {
  if (!isPlainObject(raw)) {
    return null
  }
  if (typeof raw.phase !== 'string' || !SESSION_PHASE_SET.has(raw.phase)) {
    return null
  }
  if (typeof raw.slot_label !== 'string') {
    return null
  }
  if (!isNonEmptyTrimmedString(raw.exercise_id)) {
    return null
  }
  if (
    typeof raw.selection_source !== 'string' ||
    !VALID_SELECTION_SOURCES.has(raw.selection_source)
  ) {
    return null
  }
  if (
    raw.substituted_from_id !== undefined &&
    !isNonEmptyTrimmedString(raw.substituted_from_id)
  ) {
    return null
  }
  if (!Array.isArray(raw.triggered_by_zones)) {
    return null
  }
  const cleanZones: BodyZone[] = []
  for (const zone of raw.triggered_by_zones) {
    if (typeof zone !== 'string' || !BODY_ZONE_SET.has(zone)) {
      return null
    }
    cleanZones.push(zone as BodyZone)
  }
  if (typeof raw.reason !== 'string') {
    return null
  }

  return {
    phase: raw.phase as SessionPhase,
    slot_label: raw.slot_label,
    exercise_id: raw.exercise_id.trim(),
    selection_source: raw.selection_source as BlockSelectionSource,
    ...(raw.substituted_from_id !== undefined
      ? { substituted_from_id: raw.substituted_from_id.trim() }
      : {}),
    triggered_by_zones: cleanZones,
    reason: raw.reason,
  }
}

export function clearLiveSessionSnapshot(storage?: Storage): void {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage) {
    return
  }
  try {
    targetStorage.removeItem(LIVE_SESSION_STORAGE_KEY)
  } catch {
    // Degradación silenciosa
  }
}

export function saveLiveSessionSnapshot(
  snapshot: LiveSessionSnapshotV1,
  storage?: Storage,
): boolean {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage) {
    return false
  }
  try {
    const serialized = JSON.stringify(snapshot)
    if (getUtf8ByteLength(serialized) > MAX_LIVE_SESSION_BYTES) {
      return false
    }
    targetStorage.setItem(LIVE_SESSION_STORAGE_KEY, serialized)
    return true
  } catch {
    return false
  }
}

export function loadLiveSessionSnapshot(
  nowMs: number,
  storage?: Storage,
): LiveSessionSnapshotV1 | null {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage || !Number.isFinite(nowMs)) {
    return null
  }

  let raw: string | null
  try {
    raw = targetStorage.getItem(LIVE_SESSION_STORAGE_KEY)
  } catch {
    return null
  }

  if (typeof raw !== 'string' || raw.length === 0) {
    return null
  }

  const failAndClear = (): null => {
    clearLiveSessionSnapshot(targetStorage)
    return null
  }

  if (getUtf8ByteLength(raw) > MAX_LIVE_SESSION_BYTES) {
    return failAndClear()
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return failAndClear()
  }

  if (!isPlainObject(parsed) || hasForbiddenKeysRecursive(parsed)) {
    return failAndClear()
  }

  if (parsed.schema_version !== 1) {
    return failAndClear()
  }

  if (!isValidEpochMs(parsed.saved_at_ms)) {
    return failAndClear()
  }

  const ageMs = nowMs - parsed.saved_at_ms
  if (ageMs < -LIVE_SESSION_FUTURE_SKEW_MS || ageMs > LIVE_SESSION_TTL_MS) {
    return failAndClear()
  }

  const rawPrefs = parsed.preferences
  if (
    !isPlainObject(rawPrefs) ||
    typeof rawPrefs.sound_enabled !== 'boolean' ||
    typeof rawPrefs.vibration_enabled !== 'boolean' ||
    typeof rawPrefs.voice_enabled !== 'boolean'
  ) {
    return failAndClear()
  }

  const rawPlan = parsed.plan
  const rawTimer = parsed.timer_state
  if (
    !isPlainObject(rawPlan) ||
    !isPlainObject(rawPlan.rhythm) ||
    !isPlainObject(rawTimer)
  ) {
    return failAndClear()
  }

  if (
    !isNonEmptyTrimmedString(rawTimer.session_id) ||
    !isNonEmptyTrimmedString(rawTimer.plan_generated_at) ||
    !isNonEmptyTrimmedString(rawPlan.generated_at) ||
    rawTimer.plan_generated_at !== rawPlan.generated_at
  ) {
    return failAndClear()
  }

  if (
    !isIntegerInRange(rawTimer.level_executed, 1, 3) ||
    rawPlan.effective_level !== rawTimer.level_executed
  ) {
    return failAndClear()
  }

  if (
    rawTimer.check_in_id !== undefined &&
    !isNonEmptyTrimmedString(rawTimer.check_in_id)
  ) {
    return failAndClear()
  }

  if (
    rawTimer.equipment_profile_id !== undefined &&
    !isNonEmptyTrimmedString(rawTimer.equipment_profile_id)
  ) {
    return failAndClear()
  }

  if (
    typeof rawTimer.status !== 'string' ||
    !VALID_HUNT_STATUSES.has(rawTimer.status)
  ) {
    return failAndClear()
  }
  const status = rawTimer.status as HuntTimerStatus

  let pausedFrom: 'preparing' | 'running' | null
  if (status === 'paused') {
    if (rawTimer.paused_from !== 'preparing' && rawTimer.paused_from !== 'running') {
      return failAndClear()
    }
    pausedFrom = rawTimer.paused_from
  } else {
    if (rawTimer.paused_from !== null) {
      return failAndClear()
    }
    pausedFrom = null
  }

  let segmentStartedAtMs: number | null
  if (status === 'preparing' || status === 'running') {
    if (!isValidEpochMs(rawTimer.segment_started_at_ms)) {
      return failAndClear()
    }
    segmentStartedAtMs = rawTimer.segment_started_at_ms
  } else {
    if (rawTimer.segment_started_at_ms !== null) {
      return failAndClear()
    }
    segmentStartedAtMs = null
  }

  if (
    typeof rawTimer.accumulated_ms !== 'number' ||
    !Number.isFinite(rawTimer.accumulated_ms) ||
    rawTimer.accumulated_ms < 0
  ) {
    return failAndClear()
  }

  if (typeof rawTimer.halfway_cue_fired !== 'boolean') {
    return failAndClear()
  }

  let lastCountdownCueSec: CountdownSecond | null
  if (rawTimer.last_countdown_cue_sec === null) {
    lastCountdownCueSec = null
  } else if (isIntegerInRange(rawTimer.last_countdown_cue_sec, 1, 5)) {
    lastCountdownCueSec = rawTimer.last_countdown_cue_sec as CountdownSecond
  } else {
    return failAndClear()
  }

  const capturedReps = validateCapturedMap(
    rawTimer.captured_block_reps,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )
  const capturedPaceDrops = validateCapturedMap(
    rawTimer.captured_block_pace_drops,
    MAX_PACE_DROPS_ENTRIES,
    isValidPaceDrops,
  )
  const capturedRunQuality = validateCapturedRunQualityMap(
    rawTimer.captured_run_quality,
  )
  let capturedBlockGps: BlockGpsMetricsMap | null = {}
  if (rawTimer.captured_block_gps !== undefined) {
    if (!isPlainObject(rawTimer.captured_block_gps)) {
      capturedBlockGps = null
    } else {
      const gpsEntries = Object.entries(rawTimer.captured_block_gps)
      if (gpsEntries.length > MAX_GPS_METRICS_ENTRIES) {
        capturedBlockGps = null
      } else {
        const cleanGps: BlockGpsMetricsMap = {}
        for (const [key, val] of gpsEntries) {
          if (
            FORBIDDEN_KEYS.has(key) ||
            !BLOCK_KEY_REGEX.test(key) ||
            !isValidBlockGpsMetric(val)
          ) {
            capturedBlockGps = null
            break
          }
          cleanGps[key] = {
            distance_m: val.distance_m,
            duration_sec: val.duration_sec,
          }
        }
        if (capturedBlockGps !== null) {
          capturedBlockGps = cleanGps
        }
      }
    }
  }
  if (
    capturedReps === null ||
    capturedPaceDrops === null ||
    capturedRunQuality === null ||
    capturedBlockGps === null
  ) {
    return failAndClear()
  }

  if (!isValidEpochMs(rawTimer.started_at_ms)) {
    return failAndClear()
  }

  let finishedAtMs: number | null
  if (status === 'completed' || status === 'ended_early') {
    if (!isValidEpochMs(rawTimer.finished_at_ms)) {
      return failAndClear()
    }
    finishedAtMs = rawTimer.finished_at_ms
  } else {
    if (rawTimer.finished_at_ms !== null) {
      return failAndClear()
    }
    finishedAtMs = null
  }

  if (
    !Array.isArray(rawTimer.items) ||
    !Array.isArray(rawPlan.blocks) ||
    !Array.isArray(rawPlan.traces) ||
    rawTimer.items.length < 1 ||
    rawPlan.blocks.length !== rawTimer.items.length ||
    rawPlan.traces.length !== rawTimer.items.length
  ) {
    return failAndClear()
  }

  if (!isIntegerInRange(rawTimer.current_index, 0, rawTimer.items.length - 1)) {
    return failAndClear()
  }
  const currentIndex = rawTimer.current_index

  const sanitizedItems: HuntBlockRuntime[] = []
  const sanitizedPlanBlocks: WorkoutBlock[] = []
  const sanitizedPlanTraces: GeneratedBlockTrace[] = []
  let recalculatedDurationSec = 0

  for (let i = 0; i < rawTimer.items.length; i += 1) {
    const rawItem = rawTimer.items[i]
    if (!isPlainObject(rawItem)) {
      return failAndClear()
    }

    const plannedBlock = validateWorkoutBlock(rawItem.planned_block)
    const planBlock = validateWorkoutBlock(rawPlan.blocks[i])
    const itemTrace = validateBlockTrace(rawItem.trace)
    const planTrace = validateBlockTrace(rawPlan.traces[i])

    if (!plannedBlock || !planBlock || !itemTrace || !planTrace) {
      return failAndClear()
    }

    if (
      plannedBlock.exercise_id !== planBlock.exercise_id ||
      plannedBlock.exercise_id !== itemTrace.exercise_id ||
      plannedBlock.exercise_id !== planTrace.exercise_id ||
      plannedBlock.phase !== planBlock.phase ||
      plannedBlock.phase !== itemTrace.phase ||
      plannedBlock.phase !== planTrace.phase ||
      plannedBlock.stopping_criterion !== planBlock.stopping_criterion
    ) {
      return failAndClear()
    }

    let captureMode: HuntBlockCaptureMode
    if (rawItem.capture_mode === undefined) {
      captureMode = getBlockCaptureMode(
        plannedBlock.exercise_id,
        plannedBlock.phase,
      )
    } else if (
      typeof rawItem.capture_mode === 'string' &&
      VALID_CAPTURE_MODES.has(rawItem.capture_mode)
    ) {
      captureMode = rawItem.capture_mode as HuntBlockCaptureMode
    } else {
      return failAndClear()
    }

    let sanitizedOutcome: HuntBlockOutcome | null
    if (rawItem.outcome === null) {
      sanitizedOutcome = null
    } else if (
      isPlainObject(rawItem.outcome) &&
      typeof rawItem.outcome.completed === 'boolean' &&
      typeof rawItem.outcome.actual_duration_sec === 'number' &&
      Number.isFinite(rawItem.outcome.actual_duration_sec) &&
      rawItem.outcome.actual_duration_sec >= 0
    ) {
      sanitizedOutcome = {
        completed: rawItem.outcome.completed,
        actual_duration_sec: rawItem.outcome.actual_duration_sec,
      }
    } else {
      return failAndClear()
    }

    const sanitizedPlannedSec = clampSafeBlockDuration(
      plannedBlock.planned_duration_sec,
      plannedBlock.stopping_criterion,
    )

    const cleanPlannedBlock: WorkoutBlock = {
      ...plannedBlock,
      planned_duration_sec: sanitizedPlannedSec,
    }
    const cleanPlanBlock: WorkoutBlock = {
      ...planBlock,
      planned_duration_sec: sanitizedPlannedSec,
    }

    if (sanitizedOutcome !== null) {
      sanitizedOutcome = {
        completed: sanitizedOutcome.completed,
        actual_duration_sec: Math.min(
          sanitizedPlannedSec,
          Math.round(sanitizedOutcome.actual_duration_sec),
        ),
      }
    }

    recalculatedDurationSec += sanitizedPlannedSec
    sanitizedItems.push({
      planned_block: cleanPlannedBlock,
      trace: itemTrace,
      capture_mode: captureMode,
      outcome: sanitizedOutcome,
    })
    sanitizedPlanBlocks.push(cleanPlanBlock)
    sanitizedPlanTraces.push(planTrace)
  }

  const currentItem = sanitizedItems[currentIndex]
  const nextItemAfterCurrent = sanitizedItems[currentIndex + 1]
  const isEndOfCurrentPhase =
    nextItemAfterCurrent === undefined ||
    nextItemAfterCurrent.planned_block.phase !== currentItem.planned_block.phase

  if (
    status === 'ceiling_reached' &&
    currentItem.planned_block.phase !== 'main_event'
  ) {
    return failAndClear()
  }
  if (
    status === 'phase_review' &&
    (!isEndOfCurrentPhase || currentItem.outcome === null)
  ) {
    return failAndClear()
  }

  let sanitizedAccumulatedMs: number
  if (
    status === 'ready' ||
    status === 'phase_review' ||
    status === 'completed' ||
    status === 'ended_early'
  ) {
    sanitizedAccumulatedMs = 0
  } else {
    const isPrep =
      status === 'preparing' ||
      (status === 'paused' && pausedFrom === 'preparing')
    const targetSec = isPrep
      ? getPrepDurationSec(currentItem.planned_block.phase)
      : currentItem.planned_block.planned_duration_sec
    sanitizedAccumulatedMs = Math.min(targetSec * 1000, rawTimer.accumulated_ms)
  }

  const sanitizedPlan: GeneratedSessionPlan = {
    ...(rawPlan as unknown as GeneratedSessionPlan),
    blocks: sanitizedPlanBlocks,
    traces: sanitizedPlanTraces,
    estimated_duration_sec: recalculatedDurationSec,
  }

  const sanitizedTimerState: HuntSessionState = {
    session_id: rawTimer.session_id.trim(),
    level_executed: rawTimer.level_executed as ActiveTrainingLevel,
    ...(rawTimer.check_in_id !== undefined
      ? { check_in_id: rawTimer.check_in_id.trim() }
      : {}),
    ...(rawTimer.equipment_profile_id !== undefined
      ? { equipment_profile_id: rawTimer.equipment_profile_id.trim() }
      : {}),
    plan_generated_at: rawTimer.plan_generated_at,
    items: sanitizedItems,
    current_index: currentIndex,
    status,
    paused_from: pausedFrom,
    segment_started_at_ms: segmentStartedAtMs,
    accumulated_ms: sanitizedAccumulatedMs,
    halfway_cue_fired: rawTimer.halfway_cue_fired,
    last_countdown_cue_sec: lastCountdownCueSec,
    captured_block_reps: capturedReps as BlockRepsMap,
    captured_block_pace_drops: capturedPaceDrops as BlockPaceDropsMap,
    captured_run_quality: capturedRunQuality,
    captured_block_gps: capturedBlockGps,
    started_at_ms: rawTimer.started_at_ms,
    finished_at_ms: finishedAtMs,
  }

  return {
    schema_version: 1,
    saved_at_ms: parsed.saved_at_ms,
    plan: sanitizedPlan,
    timer_state: sanitizedTimerState,
    preferences: {
      sound_enabled: rawPrefs.sound_enabled,
      vibration_enabled: rawPrefs.vibration_enabled,
      voice_enabled: rawPrefs.voice_enabled,
    },
  }
}

export function hydrateRecoveredSession(
  snapshot: LiveSessionSnapshotV1,
): HuntSessionState {
  const timerState = snapshot.timer_state

  if (timerState.status === 'running' || timerState.status === 'preparing') {
    const currentItem = timerState.items[timerState.current_index]
    const targetSec =
      timerState.status === 'preparing'
        ? getPrepDurationSec(currentItem.planned_block.phase)
        : currentItem.planned_block.planned_duration_sec
    const targetMs = targetSec * 1000
    const deltaMs =
      timerState.segment_started_at_ms !== null
        ? Math.max(0, snapshot.saved_at_ms - timerState.segment_started_at_ms)
        : 0
    const consolidatedMs = timerState.accumulated_ms + deltaMs

    if (timerState.status === 'running' && consolidatedMs >= targetMs) {
      const updatedItems = timerState.items.map((item, idx) =>
        idx === timerState.current_index
          ? {
              ...item,
              outcome: {
                completed: true,
                actual_duration_sec: currentItem.planned_block.planned_duration_sec,
              },
            }
          : item,
      )
      const nextIndex = timerState.current_index + 1
      const nextItem = updatedItems[nextIndex]
      const isEndOfPhase =
        nextItem === undefined ||
        nextItem.planned_block.phase !== currentItem.planned_block.phase

      if (isEndOfPhase) {
        return {
          ...timerState,
          items: updatedItems,
          status: 'phase_review',
          paused_from: null,
          segment_started_at_ms: null,
          accumulated_ms: 0,
          halfway_cue_fired: false,
          last_countdown_cue_sec: null,
        }
      }

      return {
        ...timerState,
        items: updatedItems,
        current_index: nextIndex,
        status: 'paused',
        paused_from: 'preparing',
        segment_started_at_ms: null,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
      }
    }

    if (timerState.status === 'preparing' && consolidatedMs >= targetMs) {
      return {
        ...timerState,
        status: 'paused',
        paused_from: 'running',
        segment_started_at_ms: null,
        accumulated_ms: 0,
        halfway_cue_fired: false,
        last_countdown_cue_sec: null,
      }
    }

    return {
      ...timerState,
      status: 'paused',
      paused_from: timerState.status,
      segment_started_at_ms: null,
      accumulated_ms: Math.min(targetMs, consolidatedMs),
    }
  }

  return {
    ...timerState,
    segment_started_at_ms: null,
  }
}
