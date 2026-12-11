import {
  AlertTriangle,
  BookOpen,
  Check,
  Compass,
  Copy,
  Dumbbell,
  ExternalLink,
  LogOut,
  MapPin,
  MapPinOff,
  MessageSquare,
  MessageSquareOff,
  Pause,
  Play,
  ShieldAlert,
  SkipForward,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getExerciseExecutionGuide } from '../data/exerciseGuides'
import { getExerciseById } from '../data/exercises'
import type { DbActionResult } from '../db/database'
import {
  beginBlockCountdown,
  buildWorkoutSessionLogInput,
  completeCurrentBlock,
  confirmPhaseReview,
  endSessionEarly,
  getHuntClockSnapshot,
  getPhaseReviewSummary,
  hasCompletedMainEventBlock,
  HUNT_CUE_PRECEDENCE,
  pauseHuntSession,
  recordCapturedBlockGps,
  resumeHuntSession,
  shouldAutoSaveOnCompletion,
  skipCurrentBlock,
  startBlockNow,
  tickHuntSession,
  type HuntCueEvent,
  type HuntCueKind,
  type HuntPhaseReviewCapture,
  type HuntSessionLogPayload,
  type HuntSessionState,
  type HuntTransitionResult,
  type PhaseReviewStartMode,
} from '../engine/huntTimer'
import {
  MAX_BLOCK_REPS,
  MAX_PACE_DROPS,
  MIN_BLOCK_REPS,
  MIN_PACE_DROPS,
  RUN_EFFORT_QUALITIES,
  type BlockPaceDropsMap,
  type BlockRepsMap,
  type BlockRunQualityMap,
} from '../engine/sessionIntensity'
import type { GeneratedSessionPlan } from '../engine/workoutGenerator'
import {
  clearWorkoutBlockGpsAnchor,
  createWorkoutBlockGpsTrack,
  finalizeWorkoutBlockGpsMetric,
  formatGpsPaceMinPerKm,
  formatGpsSpeedKmh,
  getWorkoutBlockMaxGpsAccuracyM,
  isGpsEligibleWorkoutBlock,
  processWorkoutBlockGpsSample,
  type WorkoutBlockGpsTrack,
} from '../engine/workoutGps'
import {
  SESSION_PHASES,
  type BodyCheckIn,
  type Exercise,
  type SessionPhase,
  type WorkoutSessionLog,
} from '../types/domain'
import {
  isGeolocationSupported,
  startLocalGpsWatch,
} from '../utils/gpsTracker'
import {
  clearLiveSessionSnapshot,
  saveLiveSessionSnapshot,
} from '../utils/liveSessionStorage'
import {
  createOutdoorFeedbackController,
  DEFAULT_LIVE_SESSION_PREFERENCES,
  hasLocalSpanishVoiceSupport,
  suspendOutdoorAudio,
  unlockOutdoorAudio,
  type LiveSessionPreferences,
  type OutdoorFeedbackController,
} from '../utils/outdoorFeedback'
import { ExerciseVisualGuide } from './ExerciseVisualGuide'
import {
  HuntClosingView,
  type HuntAutoSaveStatus,
  type HuntClosingFormInput,
} from './HuntClosingView'
import {
  buildFreeleticsSearchUrl,
  EQUIPMENT_LABELS,
  SESSION_PHASE_LABELS,
  STOPPING_CRITERION_LABELS,
} from './libraryMeta'
import {
  formatClockMmSs,
  formatDurationMinSec,
  HUNT_STATUS_LABELS,
  RUN_EFFORT_QUALITY_META,
  TRAINING_LEVEL_FULL_META,
} from './sessionMeta'

export interface HuntTimerOverlayProps {
  plan: GeneratedSessionPlan
  initialState: HuntSessionState
  initialPreferences?: LiveSessionPreferences
  recentSessions: readonly WorkoutSessionLog[]
  recentCheckIns?: readonly BodyCheckIn[]
  baselineStartedAt?: string | null
  readOnlyMode: boolean
  isBackgroundInert?: boolean
  onPersistSession: (
    payload: HuntSessionLogPayload,
  ) => Promise<DbActionResult<WorkoutSessionLog>>
  onInspectExercise: (exercise: Exercise) => void
  onExitOverlay: () => void
}

interface VisualCueBanner {
  text: string
  tone: 'countdown' | 'go' | 'next' | 'finish' | 'info'
}

const CUE_PRIORITY_MAP: ReadonlyMap<HuntCueKind, number> = new Map(
  HUNT_CUE_PRECEDENCE.map((kind, idx) => [kind, idx]),
)

const ACTIVE_WAKELOCK_STATUSES = new Set([
  'preparing',
  'ready',
  'running',
  'phase_review',
  'ceiling_reached',
])

const QUICK_PACE_DROP_OPTIONS = [0, 1, 2, 3, 4] as const

const PHASE_ACTION_SHORT_LABELS: Readonly<Record<SessionPhase, string>> = {
  stalking_dns: 'Fase 1: Acecho DNS',
  main_event: 'Fase 2: Evento Principal',
  feline_decompression: 'Fase 3: Descompresión',
}

function toStringDraftMap(
  map: Readonly<Record<string, number>>,
): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [key, val] of Object.entries(map)) {
    result[key] = String(val)
  }
  return result
}

function isTerminalStatus(status: HuntSessionState['status']): boolean {
  return status === 'completed' || status === 'ended_early'
}

function mapTopCueToBanner(cues: readonly HuntCueEvent[]): VisualCueBanner | null {
  if (cues.length === 0) {
    return null
  }
  let top = cues[0]
  let topRank = CUE_PRIORITY_MAP.get(top.kind) ?? Number.MAX_SAFE_INTEGER
  for (let i = 1; i < cues.length; i += 1) {
    const rank = CUE_PRIORITY_MAP.get(cues[i].kind) ?? Number.MAX_SAFE_INTEGER
    if (rank < topRank) {
      top = cues[i]
      topRank = rank
    }
  }

  switch (top.kind) {
    case 'block_start':
      return { text: '¡GO!', tone: 'go' }
    case 'block_next':
    case 'phase_change':
      return { text: 'SIGUIENTE', tone: 'next' }
    case 'main_ceiling_reached':
    case 'session_complete':
      return { text: 'FINALIZADO', tone: 'finish' }
    case 'halfway_switch_side':
      return { text: 'CAMBIO DE LADO', tone: 'info' }
    case 'prep_countdown_tick':
    case 'block_countdown_tick':
      return { text: top.label, tone: 'countdown' }
  }
}

export function HuntTimerOverlay({
  plan,
  initialState,
  initialPreferences = DEFAULT_LIVE_SESSION_PREFERENCES,
  recentSessions,
  recentCheckIns = [],
  baselineStartedAt = null,
  readOnlyMode,
  isBackgroundInert = false,
  onPersistSession,
  onInspectExercise,
  onExitOverlay,
}: HuntTimerOverlayProps) {
  const [state, setState] = useState<HuntSessionState>(initialState)
  const [preferences, setPreferences] = useState<LiveSessionPreferences>(() => ({
    ...initialPreferences,
  }))
  const [clockNowMs, setClockNowMs] = useState<number>(() => Date.now())

  const [voiceSupported, setVoiceSupported] = useState<boolean>(() =>
    hasLocalSpanishVoiceSupport(),
  )
  const [vibrationSupported, setVibrationSupported] = useState<boolean>(
    () =>
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function',
  )
  const [gpsHardwareAvailable] = useState<boolean>(() =>
    isGeolocationSupported(),
  )
  const [gpsTrackingEnabled, setGpsTrackingEnabled] = useState<boolean>(() =>
    isGeolocationSupported(),
  )
  const [gpsRuntimeError, setGpsRuntimeError] = useState<string | null>(null)
  const [blockGpsState, setBlockGpsState] = useState<{
    blockIndex: number
    track: WorkoutBlockGpsTrack
  } | null>(null)
  const [hasRecoverySnapshot, setHasRecoverySnapshot] = useState<boolean>(
    () => !isTerminalStatus(initialState.status),
  )

  const [visualBanner, setVisualBanner] = useState<VisualCueBanner | null>(null)
  const [primaryGuardActive, setPrimaryGuardActive] = useState(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState<{
    exerciseId: string
    status: 'copied' | 'fallback'
  } | null>(null)

  // Borradores opcionales de cierre de fase (repeticiones, cortes de ritmo y calidad de carrera)
  const [phaseRepsDraft, setPhaseRepsDraft] = useState<Record<string, string>>(
    () => toStringDraftMap(initialState.captured_block_reps),
  )
  const [phasePaceDropsDraft, setPhasePaceDropsDraft] = useState<
    Record<string, string>
  >(() => toStringDraftMap(initialState.captured_block_pace_drops))
  const [phaseRunQualityDraft, setPhaseRunQualityDraft] =
    useState<BlockRunQualityMap>(() => ({ ...initialState.captured_run_quality }))
  const [phaseContextKey, setPhaseContextKey] = useState(
    `${initialState.current_index}-${initialState.status}`,
  )

  const currentContextKey = `${state.current_index}-${state.status}`
  if (currentContextKey !== phaseContextKey) {
    setPhaseContextKey(currentContextKey)
    if (state.status === 'phase_review') {
      setPhaseRepsDraft(toStringDraftMap(state.captured_block_reps))
      setPhasePaceDropsDraft(toStringDraftMap(state.captured_block_pace_drops))
      setPhaseRunQualityDraft({ ...state.captured_run_quality })
    } else {
      setPhaseRepsDraft({})
      setPhasePaceDropsDraft({})
      setPhaseRunQualityDraft({})
    }
  }

  const [autoSaveStatus, setAutoSaveStatus] = useState<HuntAutoSaveStatus>(
    () => {
      if (!isTerminalStatus(initialState.status)) {
        return 'saving'
      }
      if (!shouldAutoSaveOnCompletion(initialState)) {
        return 'skipped_empty'
      }
      return readOnlyMode ? 'readonly' : 'saving'
    },
  )
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [hasSavedAdjustments, setHasSavedAdjustments] = useState(false)

  const overlayRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<OutdoorFeedbackController | null>(null)
  const stateRef = useRef<HuntSessionState>(initialState)
  const preferencesRef = useRef<LiveSessionPreferences>(initialPreferences)
  const isPersistedRef = useRef(false)
  const isMountedRef = useRef(true)
  const isPersistingRef = useRef(false)
  const hasWarmedVoiceRef = useRef(false)
  const autoSaveTriggeredForSessionIdRef = useRef<string | null>(null)
  const flashTimeoutRef = useRef<number | null>(null)
  const primaryGuardTimeoutRef = useRef<number | null>(null)
  const blockGpsTrackRef = useRef<{
    blockIndex: number
    track: WorkoutBlockGpsTrack
  } | null>(null)

  // Mantener isMountedRef sincronizado (resistente a React 19 <StrictMode>)
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // Traslado y restauración de foco + bloqueo de scroll de fondo
  useEffect(() => {
    const previousActive =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    overlayRef.current?.focus()

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = prevOverflow
      if (previousActive && document.contains(previousActive)) {
        previousActive.focus()
      }
    }
  }, [])

  // Ciclo del controlador sensorial offline (sin suspender AudioContext en <StrictMode> cleanup)
  useEffect(() => {
    const controller = createOutdoorFeedbackController({
      onVoiceSupportChange: (supported) => {
        if (isMountedRef.current) {
          setVoiceSupported(supported)
        }
      },
    })
    controllerRef.current = controller
    setVoiceSupported(controller.isVoiceSupported())
    setVibrationSupported(controller.isVibrationSupported())

    return () => {
      controller.dispose()
      if (controllerRef.current === controller) {
        controllerRef.current = null
      }
    }
  }, [])

  // Limpiar temporizadores UI al desmontar
  useEffect(() => {
    return () => {
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current)
      }
      if (primaryGuardTimeoutRef.current !== null) {
        window.clearTimeout(primaryGuardTimeoutRef.current)
      }
    }
  }, [])

  const writeSnapshotIfAllowed = useCallback(
    (
      timerState: HuntSessionState,
      prefs: LiveSessionPreferences,
      nowMs: number,
    ): boolean => {
      if (isPersistedRef.current) {
        return false
      }
      const isEmptyTerminal =
        isTerminalStatus(timerState.status) &&
        !shouldAutoSaveOnCompletion(timerState)
      if (isEmptyTerminal) {
        return false
      }
      const saved = saveLiveSessionSnapshot({
        schema_version: 1,
        saved_at_ms: nowMs,
        plan,
        timer_state: timerState,
        preferences: prefs,
      })
      if (isMountedRef.current) {
        setHasRecoverySnapshot(saved)
      }
      return saved
    },
    [plan],
  )

  // Volcado inicial en montaje si la sesión no es terminal
  useEffect(() => {
    if (!isTerminalStatus(stateRef.current.status)) {
      writeSnapshotIfAllowed(
        stateRef.current,
        preferencesRef.current,
        Date.now(),
      )
    }
  }, [writeSnapshotIfAllowed])

  const triggerVisualFlash = useCallback((cues: readonly HuntCueEvent[]) => {
    const banner = mapTopCueToBanner(cues)
    if (!banner) {
      return
    }
    setVisualBanner(banner)
    if (flashTimeoutRef.current !== null) {
      window.clearTimeout(flashTimeoutRef.current)
    }
    flashTimeoutRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setVisualBanner(null)
      }
    }, 1400)
  }, [])

  const armPrimaryButtonGuard = useCallback(() => {
    setPrimaryGuardActive(true)
    if (primaryGuardTimeoutRef.current !== null) {
      window.clearTimeout(primaryGuardTimeoutRef.current)
    }
    primaryGuardTimeoutRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setPrimaryGuardActive(false)
      }
    }, 400)
  }, [])

  const applyTransition = useCallback(
    (result: HuntTransitionResult, nowMs: number): boolean => {
      const prev = stateRef.current
      let next = result.state

      const prevItem = prev.items[prev.current_index]
      const nextPrevItem = next.items[prev.current_index]
      const activeTrackEntry = blockGpsTrackRef.current

      if (
        prevItem &&
        activeTrackEntry &&
        activeTrackEntry.blockIndex === prev.current_index
      ) {
        const justCompletedBlock =
          prevItem.outcome === null && nextPrevItem?.outcome?.completed === true
        const justHitCeiling =
          prev.status === 'running' &&
          next.status === 'ceiling_reached' &&
          next.current_index === prev.current_index

        if (justCompletedBlock || justHitCeiling) {
          const actualSec =
            nextPrevItem?.outcome?.actual_duration_sec ??
            prevItem.planned_block.planned_duration_sec
          const metric = finalizeWorkoutBlockGpsMetric(
            activeTrackEntry.track,
            actualSec,
          )
          if (metric !== null) {
            next = recordCapturedBlockGps(
              next,
              prevItem.planned_block.exercise_id,
              metric,
            )
          }
        }
      }

      if (
        next.status === 'paused' &&
        blockGpsTrackRef.current?.blockIndex === next.current_index
      ) {
        const clearedTrack = clearWorkoutBlockGpsAnchor(
          blockGpsTrackRef.current.track,
        )
        blockGpsTrackRef.current = {
          blockIndex: next.current_index,
          track: clearedTrack,
        }
        setBlockGpsState({
          blockIndex: next.current_index,
          track: clearedTrack,
        })
      }

      if (
        next.current_index !== prev.current_index ||
        next.status === 'phase_review' ||
        isTerminalStatus(next.status)
      ) {
        blockGpsTrackRef.current = null
        setBlockGpsState(null)
        setGpsRuntimeError(null)
      }

      stateRef.current = next
      setState(next)
      setClockNowMs(nowMs)

      if (result.cues.length > 0) {
        controllerRef.current?.playCues(result.cues, preferencesRef.current)
        triggerVisualFlash(result.cues)
      }

      if (
        next.status !== prev.status ||
        next.current_index !== prev.current_index
      ) {
        armPrimaryButtonGuard()
      }

      const discreteChange =
        next.status !== prev.status ||
        next.current_index !== prev.current_index ||
        next.segment_started_at_ms !== prev.segment_started_at_ms ||
        next.captured_block_reps !== prev.captured_block_reps ||
        next.captured_block_pace_drops !== prev.captured_block_pace_drops ||
        next.captured_run_quality !== prev.captured_run_quality ||
        next.captured_block_gps !== prev.captured_block_gps

      if (discreteChange) {
        const entersSkippedEmpty =
          isTerminalStatus(next.status) && !shouldAutoSaveOnCompletion(next)
        if (!isPersistedRef.current && !entersSkippedEmpty) {
          writeSnapshotIfAllowed(next, preferencesRef.current, nowMs)
          return true
        }
      }

      return false
    },
    [armPrimaryButtonGuard, triggerVisualFlash, writeSnapshotIfAllowed],
  )

  const runUserTransition = useCallback(
    (
      transitionFn: (
        current: HuntSessionState,
        nowMs: number,
      ) => HuntTransitionResult,
    ): boolean => {
      unlockOutdoorAudio()
      const now = Date.now()
      const result = transitionFn(stateRef.current, now)

      if (
        preferencesRef.current.voice_enabled &&
        voiceSupported &&
        !hasWarmedVoiceRef.current
      ) {
        if (result.cues.length === 0) {
          controllerRef.current?.warmupVoice()
        }
        hasWarmedVoiceRef.current = true
      }

      if (result.state !== stateRef.current || result.cues.length > 0) {
        return applyTransition(result, now)
      }
      setClockNowMs(now)
      return false
    },
    [applyTransition, voiceSupported],
  )

  // Intervalo de 250 ms activo ÚNICAMENTE en 'preparing' o 'running'
  useEffect(() => {
    if (state.status !== 'preparing' && state.status !== 'running') {
      return
    }
    const intervalId = window.setInterval(() => {
      const now = Date.now()
      const res = tickHuntSession(stateRef.current, now)
      if (res.state !== stateRef.current || res.cues.length > 0) {
        applyTransition(res, now)
      } else {
        setClockNowMs(now)
      }
    }, 250)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [state.status, applyTransition])

  // Gestión reactiva de Wake Lock según estado activo
  useEffect(() => {
    if (ACTIVE_WAKELOCK_STATUSES.has(state.status)) {
      void controllerRef.current?.acquireWakeLock()
    } else {
      void controllerRef.current?.releaseWakeLock()
    }
  }, [state.status])

  // Medición GPS local opcional y 100 % offline únicamente en bloques de carrera/sprint
  const activeRuntimeItem = state.items[state.current_index] ?? null
  const activeRuntimeBlock = activeRuntimeItem?.planned_block ?? null
  const activeRuntimeExercise = activeRuntimeBlock
    ? getExerciseById(activeRuntimeBlock.exercise_id)
    : undefined
  const isCurrentBlockGpsEligible =
    activeRuntimeBlock !== null &&
    isGpsEligibleWorkoutBlock(activeRuntimeBlock, activeRuntimeExercise)
  const shouldWatchGps =
    gpsTrackingEnabled &&
    isCurrentBlockGpsEligible &&
    (state.status === 'ready' ||
      state.status === 'preparing' ||
      state.status === 'running' ||
      state.status === 'paused')
  const gpsWatchBlockIndex = state.current_index
  const gpsWatchExerciseId = activeRuntimeBlock?.exercise_id ?? null
  const gpsWatchPlannedSec = activeRuntimeBlock?.planned_duration_sec ?? 0

  useEffect(() => {
    if (!shouldWatchGps || gpsWatchExerciseId === null) {
      return
    }
    const exercise = getExerciseById(gpsWatchExerciseId)
    const maxAccuracyM = getWorkoutBlockMaxGpsAccuracyM(
      exercise,
      gpsWatchPlannedSec,
    )

    const stopWatch = startLocalGpsWatch({
      onSample: (sample) => {
        if (!isMountedRef.current) {
          return
        }
        const liveState = stateRef.current
        if (liveState.current_index !== gpsWatchBlockIndex) {
          return
        }
        const baseTrack =
          blockGpsTrackRef.current &&
          blockGpsTrackRef.current.blockIndex === gpsWatchBlockIndex
            ? blockGpsTrackRef.current.track
            : createWorkoutBlockGpsTrack(gpsWatchExerciseId, maxAccuracyM)
        const nextTrack = processWorkoutBlockGpsSample(
          baseTrack,
          sample,
          liveState.status === 'running',
        )
        blockGpsTrackRef.current = {
          blockIndex: gpsWatchBlockIndex,
          track: nextTrack,
        }
        setBlockGpsState({
          blockIndex: gpsWatchBlockIndex,
          track: nextTrack,
        })
        setGpsRuntimeError(null)
      },
      onError: (err) => {
        if (!isMountedRef.current) {
          return
        }
        setGpsRuntimeError(err.message)
        if (err.code === 'unsupported' || err.code === 'permission_denied') {
          setGpsTrackingEnabled(false)
        }
      },
    })

    return () => {
      stopWatch()
    }
  }, [
    shouldWatchGps,
    gpsWatchBlockIndex,
    gpsWatchExerciseId,
    gpsWatchPlannedSec,
  ])

  // Visibilidad y pagehide: guardar al ocultarse; ejecutar tick antes de Wake Lock al volver
  useEffect(() => {
    const handleBackgroundSave = () => {
      writeSnapshotIfAllowed(
        stateRef.current,
        preferencesRef.current,
        Date.now(),
      )
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBackgroundSave()
        return
      }
      if (document.visibilityState === 'visible') {
        unlockOutdoorAudio()
        const now = Date.now()
        const tickRes = tickHuntSession(stateRef.current, now)
        if (tickRes.state !== stateRef.current || tickRes.cues.length > 0) {
          applyTransition(tickRes, now)
        } else {
          setClockNowMs(now)
        }
        if (ACTIVE_WAKELOCK_STATUSES.has(stateRef.current.status)) {
          void controllerRef.current?.acquireWakeLock()
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handleBackgroundSave)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handleBackgroundSave)
    }
  }, [applyTransition, writeSnapshotIfAllowed])

  // Escape para cerrar el diálogo interno de salida solo cuando !isBackgroundInert
  useEffect(() => {
    if (!showExitDialog || isBackgroundInert) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setShowExitDialog(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [showExitDialog, isBackgroundInert])

  const isTerminal = isTerminalStatus(state.status)
  const finishedIso =
    state.finished_at_ms !== null
      ? new Date(state.finished_at_ms).toISOString()
      : new Date(state.started_at_ms).toISOString()

  // Autoguardado automático único y serializado al entrar en 'completed' o 'ended_early'
  useEffect(() => {
    if (!isTerminal) {
      return
    }
    if (autoSaveTriggeredForSessionIdRef.current === state.session_id) {
      return
    }
    autoSaveTriggeredForSessionIdRef.current = state.session_id

    const currentState = stateRef.current
    const iso =
      currentState.finished_at_ms !== null
        ? new Date(currentState.finished_at_ms).toISOString()
        : new Date(currentState.started_at_ms).toISOString()

    const shouldSave = shouldAutoSaveOnCompletion(currentState)
    if (!shouldSave) {
      isPersistedRef.current = true
      clearLiveSessionSnapshot()
    } else if (readOnlyMode) {
      saveLiveSessionSnapshot({
        schema_version: 1,
        saved_at_ms: Date.now(),
        plan,
        timer_state: currentState,
        preferences: preferencesRef.current,
      })
    }

    const performTerminalSync = async () => {
      await Promise.resolve()
      if (!isMountedRef.current) {
        return
      }

      setShowExitDialog(false)

      if (!shouldSave) {
        setHasRecoverySnapshot(false)
        setSaveError(null)
        setAutoSaveStatus('skipped_empty')
        return
      }

      if (readOnlyMode) {
        const saved = writeSnapshotIfAllowed(
          currentState,
          preferencesRef.current,
          Date.now(),
        )
        setHasRecoverySnapshot(saved)
        setSaveError(null)
        setAutoSaveStatus('readonly')
        return
      }

      if (isPersistingRef.current) {
        return
      }
      isPersistingRef.current = true
      setAutoSaveStatus('saving')
      setSaveError(null)

      const payload = buildWorkoutSessionLogInput(currentState, iso)
      const result = await onPersistSession(payload)
      isPersistingRef.current = false

      if (!isMountedRef.current) {
        return
      }

      if (result.ok) {
        isPersistedRef.current = true
        clearLiveSessionSnapshot()
        setHasRecoverySnapshot(false)
        setSaveError(null)
        setAutoSaveStatus('saved')
      } else {
        writeSnapshotIfAllowed(
          stateRef.current,
          preferencesRef.current,
          Date.now(),
        )
        setSaveError(result.error)
        setAutoSaveStatus('error')
      }
    }

    void performTerminalSync()
  }, [
    isTerminal,
    plan,
    state.session_id,
    readOnlyMode,
    onPersistSession,
    writeSnapshotIfAllowed,
  ])

  const handleRetryAutoSave = useCallback(async () => {
    if (isPersistingRef.current || readOnlyMode) {
      return
    }
    isPersistingRef.current = true
    setIsUpdating(true)
    setAutoSaveStatus('saving')
    setSaveError(null)

    const currentState = stateRef.current
    const iso =
      currentState.finished_at_ms !== null
        ? new Date(currentState.finished_at_ms).toISOString()
        : new Date(currentState.started_at_ms).toISOString()

    const result = await onPersistSession(
      buildWorkoutSessionLogInput(currentState, iso),
    )
    isPersistingRef.current = false

    if (!isMountedRef.current) {
      return
    }

    setIsUpdating(false)
    if (result.ok) {
      isPersistedRef.current = true
      clearLiveSessionSnapshot()
      setHasRecoverySnapshot(false)
      setSaveError(null)
      setAutoSaveStatus('saved')
    } else {
      writeSnapshotIfAllowed(currentState, preferencesRef.current, Date.now())
      setSaveError(result.error)
      setAutoSaveStatus('error')
    }
  }, [onPersistSession, readOnlyMode, writeSnapshotIfAllowed])

  const handleSaveAdjustments = useCallback(
    async (adjustments: HuntClosingFormInput) => {
      if (isPersistingRef.current || readOnlyMode) {
        return
      }
      isPersistingRef.current = true
      setIsUpdating(true)
      setSaveError(null)

      const currentState = stateRef.current
      const iso =
        currentState.finished_at_ms !== null
          ? new Date(currentState.finished_at_ms).toISOString()
          : new Date(currentState.started_at_ms).toISOString()

      const payload = buildWorkoutSessionLogInput(currentState, iso, adjustments)
      const result = await onPersistSession(payload)
      isPersistingRef.current = false

      if (!isMountedRef.current) {
        return
      }

      setIsUpdating(false)
      if (result.ok) {
        isPersistedRef.current = true
        clearLiveSessionSnapshot()
        setHasRecoverySnapshot(false)
        setSaveError(null)
        setHasSavedAdjustments(true)
        setAutoSaveStatus('saved')
      } else {
        setSaveError(result.error)
        if (autoSaveStatus === 'saved') {
          setHasSavedAdjustments(false)
        } else {
          writeSnapshotIfAllowed(currentState, preferencesRef.current, Date.now())
          setAutoSaveStatus('error')
        }
      }
    },
    [autoSaveStatus, onPersistSession, readOnlyMode, writeSnapshotIfAllowed],
  )

  const handleCloseAndReturn = useCallback(() => {
    suspendOutdoorAudio()
    onExitOverlay()
  }, [onExitOverlay])

  const handleExitKeepingSnapshot = useCallback(() => {
    suspendOutdoorAudio()
    onExitOverlay()
  }, [onExitOverlay])

  const handleDiscardUnsaved = useCallback(() => {
    isPersistedRef.current = true
    clearLiveSessionSnapshot()
    setHasRecoverySnapshot(false)
    suspendOutdoorAudio()
    onExitOverlay()
  }, [onExitOverlay])

  const updatePreferences = useCallback(
    (updater: (prev: LiveSessionPreferences) => LiveSessionPreferences) => {
      unlockOutdoorAudio()
      const nextPrefs = updater(preferencesRef.current)
      preferencesRef.current = nextPrefs
      setPreferences(nextPrefs)
      writeSnapshotIfAllowed(stateRef.current, nextPrefs, Date.now())
      return nextPrefs
    },
    [writeSnapshotIfAllowed],
  )

  const handleToggleSound = () => {
    updatePreferences((prev) => ({
      ...prev,
      sound_enabled: !prev.sound_enabled,
    }))
  }

  const handleToggleVoice = () => {
    if (!voiceSupported) {
      return
    }
    const nextPrefs = updatePreferences((prev) => ({
      ...prev,
      voice_enabled: !prev.voice_enabled,
    }))
    if (nextPrefs.voice_enabled) {
      controllerRef.current?.warmupVoice()
      hasWarmedVoiceRef.current = true
    }
  }

  const handleToggleVibration = () => {
    if (!vibrationSupported) {
      return
    }
    updatePreferences((prev) => ({
      ...prev,
      vibration_enabled: !prev.vibration_enabled,
    }))
  }

  const handleToggleGps = () => {
    if (!gpsHardwareAvailable) {
      return
    }
    const nextEnabled = !gpsTrackingEnabled
    setGpsRuntimeError(null)
    if (!nextEnabled && blockGpsTrackRef.current !== null) {
      const clearedTrack = clearWorkoutBlockGpsAnchor(
        blockGpsTrackRef.current.track,
      )
      const nextEntry = {
        blockIndex: blockGpsTrackRef.current.blockIndex,
        track: clearedTrack,
      }
      blockGpsTrackRef.current = nextEntry
      setBlockGpsState(nextEntry)
    }
    setGpsTrackingEnabled(nextEnabled)
  }

  const handleOpenExitDialog = () => {
    if (
      stateRef.current.status === 'running' ||
      stateRef.current.status === 'preparing'
    ) {
      runUserTransition(pauseHuntSession)
    } else {
      unlockOutdoorAudio()
    }
    setShowExitDialog(true)
  }

  const handleConfirmPartialSave = () => {
    setShowExitDialog(false)
    runUserTransition(endSessionEarly)
  }

  if (state.status === 'completed' || state.status === 'ended_early') {
    return (
      <div
        ref={overlayRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Cronómetro de Caza en vivo"
        inert={isBackgroundInert || undefined}
        className="safe-inset fixed inset-0 z-40 overflow-y-auto bg-neutral-950 text-neutral-50 outline-none"
      >
        <HuntClosingView
          state={state}
          finishedIso={finishedIso}
          recentSessions={recentSessions}
          recentCheckIns={recentCheckIns}
          baselineStartedAt={baselineStartedAt}
          readOnlyMode={readOnlyMode}
          hasRecoverySnapshot={hasRecoverySnapshot}
          autoSaveStatus={autoSaveStatus}
          saveError={saveError}
          isUpdating={isUpdating}
          hasSavedAdjustments={hasSavedAdjustments}
          onRetryAutoSave={handleRetryAutoSave}
          onSaveAdjustments={handleSaveAdjustments}
          onCloseAndReturn={handleCloseAndReturn}
          onExitKeepingSnapshot={handleExitKeepingSnapshot}
          onDiscardUnsaved={handleDiscardUnsaved}
        />
      </div>
    )
  }

  const currentItem = state.items[state.current_index]
  const currentBlock = currentItem.planned_block
  const currentExercise = getExerciseById(currentBlock.exercise_id)
  const currentGuide = currentExercise
    ? getExerciseExecutionGuide(currentExercise.id)
    : undefined
  const substitutedFrom = currentBlock.substituted_from_id
    ? getExerciseById(currentBlock.substituted_from_id)
    : undefined
  const nextItem = state.items[state.current_index + 1] ?? null
  const nextExercise = nextItem
    ? getExerciseById(nextItem.planned_block.exercise_id)
    : undefined

  const clockSnapshot = getHuntClockSnapshot(state, clockNowMs)
  const levelMeta = TRAINING_LEVEL_FULL_META[state.level_executed]
  const stopping = STOPPING_CRITERION_LABELS[currentBlock.stopping_criterion]
  const canSavePartial = hasCompletedMainEventBlock(state)
  const hasFreeleticsTerm = Boolean(currentExercise?.freeletics_term)
  const activeCopyStatus =
    copyFeedback && copyFeedback.exerciseId === currentBlock.exercise_id
      ? copyFeedback.status
      : null

  // Resumen y validación de captura en pantalla de cierre de fase (`status === 'phase_review'`)
  const phaseSummary =
    state.status === 'phase_review' ? getPhaseReviewSummary(state) : null

  const parsedPhaseReps: BlockRepsMap = {}
  const phaseRepsErrors: Record<string, string> = {}
  const parsedPhasePaceDrops: BlockPaceDropsMap = {}
  const phasePaceDropsErrors: Record<string, string> = {}
  const parsedPhaseRunQuality: BlockRunQualityMap = {}

  if (phaseSummary) {
    for (const item of phaseSummary.rep_items) {
      const id = item.planned_block.exercise_id
      const raw = (phaseRepsDraft[id] ?? '').trim()
      if (raw.length === 0) {
        continue
      }
      if (!/^\d+$/.test(raw)) {
        phaseRepsErrors[id] =
          `Introduce un entero entre ${MIN_BLOCK_REPS} y ${MAX_BLOCK_REPS}.`
        continue
      }
      const num = Number(raw)
      if (num < MIN_BLOCK_REPS || num > MAX_BLOCK_REPS) {
        phaseRepsErrors[id] =
          `Debe estar entre ${MIN_BLOCK_REPS} y ${MAX_BLOCK_REPS}.`
        continue
      }
      parsedPhaseReps[id] = num
    }

    for (const item of phaseSummary.run_items) {
      const id = item.planned_block.exercise_id
      const raw = (phasePaceDropsDraft[id] ?? '').trim()
      if (raw.length > 0) {
        if (!/^\d+$/.test(raw)) {
          phasePaceDropsErrors[id] =
            `Introduce un entero entre ${MIN_PACE_DROPS} y ${MAX_PACE_DROPS}.`
        } else {
          const num = Number(raw)
          if (num < MIN_PACE_DROPS || num > MAX_PACE_DROPS) {
            phasePaceDropsErrors[id] =
              `Debe estar entre ${MIN_PACE_DROPS} y ${MAX_PACE_DROPS}.`
          } else {
            parsedPhasePaceDrops[id] = num
          }
        }
      }

      const selectedQuality = phaseRunQualityDraft[id]
      if (selectedQuality !== undefined) {
        parsedPhaseRunQuality[id] = selectedQuality
      }
    }
  }

  const hasPhaseValidationError =
    Object.keys(phaseRepsErrors).length > 0 ||
    Object.keys(phasePaceDropsErrors).length > 0
  const hasAnyPhaseInput =
    Object.keys(parsedPhaseReps).length > 0 ||
    Object.keys(parsedPhasePaceDrops).length > 0 ||
    Object.keys(parsedPhaseRunQuality).length > 0

  const handleConfirmPhaseAndProceed = (
    startMode: PhaseReviewStartMode,
    includeCapture: boolean,
  ) => {
    if (includeCapture && hasPhaseValidationError) {
      return
    }
    const capturePayload: HuntPhaseReviewCapture | undefined = includeCapture
      ? {
          block_reps:
            Object.keys(parsedPhaseReps).length > 0 ? parsedPhaseReps : null,
          block_pace_drops:
            Object.keys(parsedPhasePaceDrops).length > 0
              ? parsedPhasePaceDrops
              : null,
          block_run_quality:
            Object.keys(parsedPhaseRunQuality).length > 0
              ? parsedPhaseRunQuality
              : null,
        }
      : undefined
    runUserTransition((current, now) =>
      confirmPhaseReview(current, now, capturePayload, startMode),
    )
  }

  const handleInspectSteps = () => {
    if (!currentExercise) {
      return
    }
    if (
      stateRef.current.status === 'running' ||
      stateRef.current.status === 'preparing'
    ) {
      runUserTransition(pauseHuntSession)
    } else {
      unlockOutdoorAudio()
    }
    onInspectExercise(currentExercise)
  }

  const handleFreeleticsLinkClick = () => {
    unlockOutdoorAudio()
    let alreadySaved = false
    if (
      stateRef.current.status === 'running' ||
      stateRef.current.status === 'preparing'
    ) {
      alreadySaved = runUserTransition(pauseHuntSession)
    }
    if (!alreadySaved && !isPersistedRef.current) {
      writeSnapshotIfAllowed(
        stateRef.current,
        preferencesRef.current,
        Date.now(),
      )
    }
  }

  const handleCopyFreeleticsTerm = async () => {
    const term = currentExercise?.freeletics_term
    if (!term) {
      return
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(term)
        setCopyFeedback({ exerciseId: currentBlock.exercise_id, status: 'copied' })
      } else {
        setCopyFeedback({
          exerciseId: currentBlock.exercise_id,
          status: 'fallback',
        })
      }
    } catch {
      setCopyFeedback({
        exerciseId: currentBlock.exercise_id,
        status: 'fallback',
      })
    }
  }

  // Matriz exacta de controles inferiores
  let primaryLabel = ''
  let primaryHandler: () => void = () => undefined
  let secondary1Label = ''
  let secondary1Handler: () => void = () => undefined
  let secondary1Disabled = false

  switch (state.status) {
    case 'ready':
      primaryLabel = `Empezar ${PHASE_ACTION_SHORT_LABELS[currentBlock.phase]} (5 s)`
      primaryHandler = () => runUserTransition(beginBlockCountdown)
      secondary1Label = 'Empezar ya'
      secondary1Handler = () => runUserTransition(startBlockNow)
      break
    case 'preparing':
      primaryLabel = 'Empezar ya'
      primaryHandler = () => runUserTransition(startBlockNow)
      secondary1Label = 'Pausar'
      secondary1Handler = () => runUserTransition(pauseHuntSession)
      break
    case 'running':
      primaryLabel = 'Siguiente / Terminar bloque'
      primaryHandler = () => runUserTransition(completeCurrentBlock)
      secondary1Label = 'Pausar'
      secondary1Handler = () => runUserTransition(pauseHuntSession)
      break
    case 'paused':
      if (state.paused_from === 'preparing') {
        primaryLabel = 'Reanudar cuenta atrás'
        primaryHandler = () => runUserTransition(resumeHuntSession)
        secondary1Label = 'Empezar ya'
        secondary1Handler = () => runUserTransition(startBlockNow)
      } else {
        primaryLabel = 'Reanudar'
        primaryHandler = () => runUserTransition(resumeHuntSession)
        secondary1Label = 'Terminar bloque'
        secondary1Handler = () => runUserTransition(completeCurrentBlock)
      }
      break
    case 'ceiling_reached':
      primaryLabel = 'Siguiente / Terminar bloque'
      primaryHandler = () => runUserTransition(completeCurrentBlock)
      secondary1Label = 'Pausar'
      secondary1Handler = () => undefined
      secondary1Disabled = true
      break
    case 'phase_review': {
      const nextPhase = phaseSummary?.next_phase ?? null
      if (nextPhase !== null) {
        const nextPhaseTitle = PHASE_ACTION_SHORT_LABELS[nextPhase]
        primaryLabel = hasAnyPhaseInput
          ? `Guardar y empezar ${nextPhaseTitle} (5 s)`
          : `Empezar ${nextPhaseTitle} (5 s)`
      } else {
        primaryLabel = hasAnyPhaseInput
          ? 'Guardar y ver cierre de sesión'
          : 'Ver cierre y comparativa física'
      }
      primaryHandler = () => handleConfirmPhaseAndProceed('countdown', true)
      break
    }
  }

  const currentPhaseIdx = SESSION_PHASES.indexOf(currentBlock.phase)
  const activeGpsTrack =
    blockGpsState !== null && blockGpsState.blockIndex === state.current_index
      ? blockGpsState.track
      : null
  const gpsRunningElapsedSec =
    state.status === 'running' ||
    (state.status === 'paused' && state.paused_from === 'running') ||
    state.status === 'ceiling_reached'
      ? clockSnapshot.elapsed_sec
      : 0
  const gpsDistanceRoundedM = activeGpsTrack
    ? Math.round(activeGpsTrack.distance_m)
    : 0
  const liveGpsPace =
    activeGpsTrack !== null
      ? formatGpsPaceMinPerKm(activeGpsTrack.distance_m, gpsRunningElapsedSec)
      : null
  const liveGpsSpeed =
    activeGpsTrack !== null
      ? formatGpsSpeedKmh(activeGpsTrack.distance_m, gpsRunningElapsedSec)
      : null
  const gpsAccuracyBadge = !gpsHardwareAvailable
    ? {
        label: 'Sin GPS en dispositivo',
        classes: 'border-neutral-700 bg-neutral-900 text-neutral-400',
      }
    : !gpsTrackingEnabled
      ? {
          label: 'Solo cronómetro',
          classes: 'border-neutral-700 bg-neutral-900 text-neutral-300',
        }
      : activeGpsTrack === null || activeGpsTrack.accuracy_status === 'waiting'
        ? {
            label: 'Buscando GPS local...',
            classes: 'border-sky-500/50 bg-sky-950/40 text-sky-200',
          }
        : activeGpsTrack.accuracy_status === 'good'
          ? {
              label: `GPS ±${activeGpsTrack.latest_accuracy_m ?? 0} m`,
              classes:
                'border-emerald-500/60 bg-emerald-950/40 text-emerald-200',
            }
          : activeGpsTrack.accuracy_status === 'marginal'
            ? {
                label: `GPS ±${activeGpsTrack.latest_accuracy_m ?? 0} m`,
                classes: 'border-amber-500/60 bg-amber-950/40 text-amber-200',
              }
            : {
                label: `Señal débil (±${activeGpsTrack.latest_accuracy_m ?? 0} m)`,
                classes:
                  'border-orange-500/60 bg-orange-950/40 text-orange-200',
              }

  const bannerClasses =
    visualBanner?.tone === 'go'
      ? 'border-emerald-400 bg-emerald-500 text-neutral-950'
      : visualBanner?.tone === 'finish'
        ? 'border-orange-300 bg-orange-500 text-neutral-950'
        : visualBanner?.tone === 'next'
          ? 'border-amber-300 bg-amber-400 text-neutral-950'
          : visualBanner?.tone === 'countdown'
            ? 'border-amber-400 bg-amber-950/90 text-amber-200'
            : 'border-sky-400 bg-sky-950/90 text-sky-200'

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Cronómetro de Caza en vivo"
      inert={isBackgroundInert || undefined}
      className="safe-inset fixed inset-0 z-40 flex flex-col overflow-y-auto bg-neutral-950 text-neutral-50 outline-none"
    >
      <div
        inert={showExitDialog || undefined}
        className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5"
      >
        {/* Cabecera */}
        <header className="space-y-3 border-b border-neutral-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-black ${levelMeta.badgeClasses}`}
              >
                {levelMeta.shortLabel}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {SESSION_PHASE_LABELS[currentBlock.phase]}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Activar o silenciar sonido"
                aria-pressed={preferences.sound_enabled}
                onClick={handleToggleSound}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition-colors ${
                  preferences.sound_enabled
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-400'
                }`}
              >
                {preferences.sound_enabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                disabled={!voiceSupported}
                aria-label={
                  voiceSupported
                    ? 'Activar o desactivar voz local offline'
                    : 'Voz local en español no disponible en este dispositivo'
                }
                aria-pressed={voiceSupported && preferences.voice_enabled}
                title={
                  voiceSupported
                    ? 'Voz local offline'
                    : 'Sin voz española local offline'
                }
                onClick={handleToggleVoice}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                  voiceSupported && preferences.voice_enabled
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-300'
                }`}
              >
                {voiceSupported && preferences.voice_enabled ? (
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MessageSquareOff className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Voz</span>
              </button>

              <button
                type="button"
                disabled={!vibrationSupported}
                aria-label={
                  vibrationSupported
                    ? 'Activar o desactivar vibración'
                    : 'Vibración no disponible en este dispositivo'
                }
                aria-pressed={
                  vibrationSupported && preferences.vibration_enabled
                }
                onClick={handleToggleVibration}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                  vibrationSupported && preferences.vibration_enabled
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-400'
                }`}
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleOpenExitDialog}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-950/40 px-3 text-xs font-bold text-rose-200 hover:bg-rose-950/70"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Salir
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
              <span>
                Bloque {state.current_index + 1}/{state.items.length}
              </span>
              <span className="text-neutral-400">
                {currentItem.trace.slot_label}
              </span>
            </div>
            <div
              className="grid grid-cols-3 gap-1.5"
              aria-label="Progreso de las 3 fases"
            >
              {SESSION_PHASES.map((phase, idx) => (
                <div
                  key={phase}
                  className={`h-2 rounded-full ${
                    idx < currentPhaseIdx
                      ? 'bg-emerald-400'
                      : idx === currentPhaseIdx
                        ? 'bg-amber-400'
                        : 'bg-neutral-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </header>

        {/* Panel central: cierre de fase (espera manual + parametrización) O reloj en vivo */}
        {state.status === 'phase_review' && phaseSummary ? (
          <main className="flex flex-1 flex-col justify-center gap-4 py-2">
            <div className="space-y-4 rounded-3xl border-2 border-emerald-500/60 bg-neutral-900 p-5 sm:p-6">
              <div className="space-y-2 text-center">
                <span className="inline-block rounded-full border border-emerald-400/60 bg-emerald-500/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-200">
                  Fase completada ·{' '}
                  {formatDurationMinSec(phaseSummary.actual_duration_sec)}
                </span>
                <h2 className="text-2xl font-black text-neutral-50 sm:text-3xl">
                  {SESSION_PHASE_LABELS[phaseSummary.phase]}
                </h2>
                <p className="text-xs font-semibold text-neutral-300">
                  {phaseSummary.completed_blocks}/{phaseSummary.total_blocks}{' '}
                  bloques completados
                  {phaseSummary.skipped_blocks > 0
                    ? ` · ${phaseSummary.skipped_blocks} saltados`
                    : ''}
                </p>
              </div>

              {phaseSummary.rep_items.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Repeticiones realizadas en esta fase (opcional)
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Estimular, No Aniquilar: anota las repeticiones limpias de
                      cada ejercicio de repeticiones completado.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {phaseSummary.rep_items.map((item) => {
                      const id = item.planned_block.exercise_id
                      const exercise = getExerciseById(id)
                      const error = phaseRepsErrors[id] ?? null
                      const inputId = `phase-review-reps-${id}`

                      return (
                        <div key={id} className="space-y-1">
                          <label
                            htmlFor={inputId}
                            className="flex items-center justify-between gap-2 text-xs font-bold text-neutral-100"
                          >
                            <span>{exercise?.name ?? id}</span>
                            <span className="font-normal text-neutral-400">
                              {formatDurationMinSec(
                                item.outcome?.actual_duration_sec ?? 0,
                              )}
                            </span>
                          </label>
                          <input
                            id={inputId}
                            type="text"
                            inputMode="numeric"
                            value={phaseRepsDraft[id] ?? ''}
                            onChange={(event) =>
                              setPhaseRepsDraft((prev) => ({
                                ...prev,
                                [id]: event.target.value,
                              }))
                            }
                            placeholder="Ej. 18 (1–500, opcional)"
                            aria-invalid={error !== null}
                            className="min-h-12 w-full rounded-xl border-2 border-neutral-700 bg-neutral-900 px-3.5 py-2 font-mono text-lg font-bold text-neutral-50 placeholder:text-neutral-600 focus:border-amber-400 focus:outline-none"
                          />
                          {error && (
                            <p
                              role="alert"
                              className="text-xs font-semibold text-rose-300"
                            >
                              {error}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {phaseSummary.run_items.length > 0 && (
                <div className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                      Calidad y tolerancia en carrera (opcional)
                    </h3>
                    <p className="text-xs text-neutral-400">
                      Parametriza cuántas veces bajaste el ritmo máximo y cómo
                      sentiste la caída de velocidad o técnica.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {phaseSummary.run_items.map((item) => {
                      const id = item.planned_block.exercise_id
                      const exercise = getExerciseById(id)
                      const error = phasePaceDropsErrors[id] ?? null
                      const rawDraft = (phasePaceDropsDraft[id] ?? '').trim()
                      const selectedQuality = phaseRunQualityDraft[id] ?? null
                      const inputId = `phase-review-pace-drops-${id}`

                      return (
                        <div
                          key={id}
                          className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900/70 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-neutral-100">
                            <span>{exercise?.name ?? id}</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {state.captured_block_gps?.[id] && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/50 bg-sky-950/45 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                                  <MapPin
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  GPS: {state.captured_block_gps[id].distance_m} m
                                  {formatGpsPaceMinPerKm(
                                    state.captured_block_gps[id].distance_m,
                                    state.captured_block_gps[id].duration_sec,
                                  )
                                    ? ` · ${formatGpsPaceMinPerKm(
                                        state.captured_block_gps[id].distance_m,
                                        state.captured_block_gps[id].duration_sec,
                                      )}`
                                    : ''}
                                </span>
                              )}
                              <span className="font-normal text-neutral-400">
                                {formatDurationMinSec(
                                  item.outcome?.actual_duration_sec ?? 0,
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label
                              htmlFor={inputId}
                              className="block text-xs font-semibold text-sky-200"
                            >
                              Veces que bajaste el ritmo / cortaste velocidad
                              máxima
                            </label>
                            <div
                              role="group"
                              aria-label={`Cortes de esfuerzo en ${exercise?.name ?? id}`}
                              className="grid grid-cols-5 gap-1.5"
                            >
                              {QUICK_PACE_DROP_OPTIONS.map((val) => {
                                const active = rawDraft === String(val)
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setPhasePaceDropsDraft((prev) => ({
                                        ...prev,
                                        [id]: String(val),
                                      }))
                                    }
                                    className={`min-h-11 rounded-xl border-2 text-sm font-black transition-colors ${
                                      active
                                        ? 'border-sky-400 bg-sky-400 text-neutral-950'
                                        : 'border-neutral-700 bg-neutral-950 text-neutral-100 hover:border-sky-400'
                                    }`}
                                  >
                                    {val}
                                  </button>
                                )
                              })}
                            </div>

                            <input
                              id={inputId}
                              type="text"
                              inputMode="numeric"
                              value={phasePaceDropsDraft[id] ?? ''}
                              onChange={(event) =>
                                setPhasePaceDropsDraft((prev) => ({
                                  ...prev,
                                  [id]: event.target.value,
                                }))
                              }
                              placeholder="0 = sin cortes (0–50)"
                              aria-invalid={error !== null}
                              className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono text-base font-bold text-neutral-50 placeholder:text-neutral-600 focus:border-sky-400 focus:outline-none"
                            />
                            {error && (
                              <p
                                role="alert"
                                className="text-xs font-semibold text-rose-300"
                              >
                                {error}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <span className="block text-xs font-semibold text-neutral-300">
                              Percepción de caída de velocidad / técnica
                            </span>
                            <div
                              role="group"
                              aria-label={`Calidad de carrera en ${exercise?.name ?? id}`}
                              className="grid grid-cols-1 gap-1.5 sm:grid-cols-3"
                            >
                              {RUN_EFFORT_QUALITIES.map((quality) => {
                                const active = selectedQuality === quality
                                const meta = RUN_EFFORT_QUALITY_META[quality]
                                return (
                                  <button
                                    key={quality}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setPhaseRunQualityDraft((prev) => {
                                        const next = { ...prev }
                                        if (prev[id] === quality) {
                                          delete next[id]
                                        } else {
                                          next[id] = quality
                                        }
                                        return next
                                      })
                                    }
                                    className={`min-h-11 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                                      active
                                        ? 'border-emerald-400 bg-emerald-400/20 font-black text-emerald-100'
                                        : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
                                    }`}
                                  >
                                    <span className="block font-bold">
                                      {meta.shortLabel}
                                    </span>
                                    <span className="block text-[11px] font-normal text-neutral-400">
                                      {meta.description}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {!phaseSummary.has_capture_questions && (
                <p className="rounded-2xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-center text-xs leading-relaxed text-neutral-300">
                  {phaseSummary.next_phase !== null
                    ? 'Toma aire y recolócate con calma. Esta fase no requiere datos extra; la siguiente fase no arrancará hasta que pulses Empezar.'
                    : 'Descompresión Felina finalizada. Pulsa el botón inferior para registrar tu RPE, sensación y ver la comparativa de tu estado físico.'}
                </p>
              )}

              {phaseSummary.next_phase !== null && nextItem && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 px-3.5 py-2.5 text-xs text-neutral-200">
                  <span className="font-bold text-amber-300">
                    Siguiente fase (espera manual):{' '}
                  </span>
                  <strong>{SESSION_PHASE_LABELS[phaseSummary.next_phase]}</strong>
                  <span className="block text-neutral-400">
                    Primer bloque:{' '}
                    {nextExercise?.name ?? nextItem.planned_block.exercise_id} ·{' '}
                    {formatDurationMinSec(
                      nextItem.planned_block.planned_duration_sec,
                    )}
                  </span>
                </div>
              )}
            </div>
          </main>
        ) : (
          <main className="flex flex-1 flex-col justify-center gap-4 py-1">
            <div className="space-y-2 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-300">
                  {HUNT_STATUS_LABELS[state.status]}
                </span>
                {state.status === 'preparing' && (
                  <span className="rounded-full border border-amber-500/50 bg-amber-950/50 px-3 py-1 text-xs font-bold text-amber-200">
                    Prepárate ({clockSnapshot.target_sec} s)
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-black leading-tight text-neutral-50 sm:text-3xl">
                {currentExercise?.name ?? currentBlock.exercise_id}
              </h2>

              {currentExercise && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {currentExercise.required_equipment.map((eq) => (
                    <span
                      key={eq}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 text-xs font-semibold text-neutral-300"
                    >
                      <Dumbbell
                        className="h-3.5 w-3.5 text-amber-400"
                        aria-hidden="true"
                      />
                      {EQUIPMENT_LABELS[eq]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {state.status === 'ready' && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 text-center text-xs font-semibold text-emerald-200">
                Colócate y pulsa Empezar para arrancar {PHASE_ACTION_SHORT_LABELS[currentBlock.phase]}. Dentro de la fase los bloques se encadenan con cuenta atrás 5..1 → Go.
              </div>
            )}

            {/* Contador principal, animación SVG en vivo y destello de cuenta atrás / señal */}
            <div className="space-y-3 rounded-3xl border border-neutral-800 bg-neutral-900/90 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <div className="flex w-full flex-1 flex-col items-center space-y-2.5 text-center">
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex min-h-10 items-center justify-center"
                  >
                    {visualBanner && (
                      <span
                        className={`inline-block rounded-2xl border-2 px-5 py-1 text-2xl font-black tracking-wider shadow-lg sm:text-3xl ${bannerClasses}`}
                      >
                        {visualBanner.text}
                      </span>
                    )}
                  </div>

                  <p
                    aria-label={`Tiempo restante ${formatClockMmSs(clockSnapshot.display_remaining_sec)}`}
                    className="font-mono text-6xl font-black tracking-tight tabular-nums text-neutral-50 sm:text-7xl"
                  >
                    {formatClockMmSs(clockSnapshot.display_remaining_sec)}
                  </p>

                  <div className="mx-auto h-2.5 w-full max-w-sm overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className={`h-full transition-all duration-150 ${
                        state.status === 'ceiling_reached'
                          ? 'bg-orange-400'
                          : state.status === 'preparing'
                            ? 'bg-sky-400'
                            : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, Math.round(clockSnapshot.progress_ratio * 100)))}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs font-semibold text-neutral-400">
                    {state.status === 'ceiling_reached'
                      ? `Techo alcanzado (${formatDurationMinSec(currentBlock.planned_duration_sec)}) · tiempo real congelado sin tiempo extra`
                      : `Objetivo del tramo: ${formatDurationMinSec(clockSnapshot.target_sec)}`}
                  </p>
                </div>

                {currentExercise && (
                  <ExerciseVisualGuide
                    exercise={currentExercise}
                    variant="live"
                    className="shrink-0"
                  />
                )}
              </div>

              {isCurrentBlockGpsEligible && (
                <div
                  role="region"
                  aria-label="Medición GPS local del bloque de carrera"
                  className="space-y-2 rounded-2xl border border-sky-500/35 bg-neutral-950/90 p-3 text-left"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-xs font-black text-sky-200">
                        {gpsTrackingEnabled ? (
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-sky-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <MapPinOff
                            className="h-3.5 w-3.5 shrink-0 text-neutral-400"
                            aria-hidden="true"
                          />
                        )}
                        GPS local carrera
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${gpsAccuracyBadge.classes}`}
                      >
                        {gpsAccuracyBadge.label}
                      </span>
                    </div>

                    {gpsHardwareAvailable && (
                      <button
                        type="button"
                        aria-pressed={gpsTrackingEnabled}
                        onClick={handleToggleGps}
                        className={`min-h-9 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          gpsTrackingEnabled
                            ? 'border-sky-400/70 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                            : 'border-neutral-700 bg-neutral-900 text-neutral-300 hover:border-sky-400'
                        }`}
                      >
                        {gpsTrackingEnabled
                          ? 'GPS local activo'
                          : 'Activar GPS local'}
                      </button>
                    )}
                  </div>

                  {(gpsTrackingEnabled || gpsDistanceRoundedM > 0) && (
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 px-2 py-1.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                          Distancia
                        </span>
                        <strong className="font-mono text-sm font-black text-sky-200">
                          {gpsDistanceRoundedM >= 1000
                            ? `${(gpsDistanceRoundedM / 1000).toFixed(2)} km`
                            : `${gpsDistanceRoundedM} m`}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 px-2 py-1.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                          Ritmo
                        </span>
                        <strong className="font-mono text-sm font-black text-neutral-100">
                          {liveGpsPace ?? '—'}
                        </strong>
                      </div>
                      <div className="rounded-xl border border-neutral-800 bg-neutral-900/90 px-2 py-1.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                          Velocidad
                        </span>
                        <strong className="font-mono text-sm font-black text-neutral-100">
                          {liveGpsSpeed ?? '—'}
                        </strong>
                      </div>
                    </div>
                  )}

                  {(gpsRuntimeError || activeGpsTrack?.warning) && (
                    <p
                      role="status"
                      className="text-[11px] leading-snug font-medium text-amber-200"
                    >
                      {gpsRuntimeError ?? activeGpsTrack?.warning}
                    </p>
                  )}

                  {!gpsTrackingEnabled && !gpsRuntimeError && (
                    <p className="text-[11px] text-neutral-400">
                      Respaldo sin GPS activo: el cronómetro registra tu tiempo
                      normalmente sin requerir ubicación.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Posición inicial rápida en espera o pausa */}
            {currentGuide &&
              (state.status === 'ready' || state.status === 'paused') && (
                <div className="rounded-2xl border border-sky-500/40 bg-sky-950/20 px-4 py-3 text-xs">
                  <div className="flex items-center gap-1.5 font-black text-sky-300">
                    <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Posición inicial
                  </div>
                  <p className="mt-1 leading-relaxed text-neutral-100">
                    {currentGuide.starting_position}
                  </p>
                </div>
              )}

            {/* Criterio de parada */}
            <div className="rounded-2xl border border-amber-500/40 bg-amber-950/25 px-4 py-3 text-xs">
              <div className="flex items-center gap-1.5 font-black text-amber-300">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                Criterio de parada: {stopping.title}
              </div>
              <p className="mt-1 leading-relaxed text-neutral-200">
                {currentGuide?.stop_signal ?? stopping.guidance}
              </p>
            </div>

            {/* Aviso de sustitución o adaptación */}
            {(substitutedFrom || currentBlock.adaptation_note) && (
              <div className="rounded-2xl border border-orange-500/45 bg-orange-950/30 px-4 py-2.5 text-xs text-orange-100">
                {substitutedFrom && (
                  <p className="font-bold text-orange-300">
                    Sustitución aplicada desde: {substitutedFrom.name}
                  </p>
                )}
                {currentBlock.adaptation_note && (
                  <p className="mt-0.5 text-neutral-200">
                    {currentBlock.adaptation_note}
                  </p>
                )}
              </div>
            )}

            {/* Vista previa del próximo bloque en estados de transición */}
            {(state.status === 'preparing' ||
              state.status === 'ready' ||
              state.status === 'ceiling_reached') &&
              nextItem && (
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 px-3.5 py-2 text-xs text-neutral-300">
                  <span className="font-bold text-neutral-400">Siguiente: </span>
                  <strong className="text-neutral-100">
                    {nextExercise?.name ?? nextItem.planned_block.exercise_id}
                  </strong>{' '}
                  · {formatDurationMinSec(nextItem.planned_block.planned_duration_sec)}
                </div>
              )}

            {/* Accesos rápidos: Ver pasos + Referencia Freeletics */}
            <div className="flex flex-wrap items-center gap-2">
              {currentExercise && (
                <button
                  type="button"
                  onClick={handleInspectSteps}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-xs font-bold text-amber-300 hover:border-amber-400"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {currentGuide ? 'Ver guía paso a paso' : 'Ver pasos'}
                </button>
              )}

              {hasFreeleticsTerm && currentExercise?.freeletics_term && (
                <>
                  <a
                    href={buildFreeleticsSearchUrl(currentExercise.freeletics_term)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleFreeleticsLinkClick}
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-xs font-bold text-neutral-100 hover:border-amber-400"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Referencia Freeletics (requiere conexión)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyFreeleticsTerm()}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-bold text-neutral-200 hover:border-amber-400"
                  >
                    {activeCopyStatus === 'copied' ? (
                      <>
                        <Check
                          className="h-4 w-4 text-emerald-400"
                          aria-hidden="true"
                        />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copiar término
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            {activeCopyStatus === 'fallback' && currentExercise?.freeletics_term && (
              <div className="space-y-1 rounded-xl border border-neutral-700 bg-neutral-900 p-3 text-xs">
                <p className="font-semibold text-neutral-300">
                  Portapapeles no disponible — copia manualmente el término:
                </p>
                <input
                  type="text"
                  readOnly
                  value={currentExercise.freeletics_term}
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label="Término de referencia Freeletics"
                  className="min-h-11 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 font-mono text-xs text-amber-200"
                />
              </div>
            )}
          </main>
        )}

        {/* Controles inferiores */}
        <footer className="space-y-2.5 border-t border-neutral-800 pt-3">
          {state.status === 'phase_review' && phaseSummary ? (
            <>
              <button
                type="button"
                disabled={primaryGuardActive || hasPhaseValidationError}
                onClick={primaryHandler}
                className="inline-flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-4 text-lg font-black text-neutral-950 shadow-lg transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {phaseSummary.next_phase !== null ? (
                  <Play className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Check className="h-5 w-5" aria-hidden="true" />
                )}
                {primaryLabel}
              </button>

              {phaseSummary.next_phase !== null ? (
                <button
                  type="button"
                  disabled={primaryGuardActive}
                  onClick={() =>
                    handleConfirmPhaseAndProceed(
                      phaseSummary.has_capture_questions
                        ? 'countdown'
                        : 'immediate',
                      false,
                    )
                  }
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm font-bold text-neutral-200 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {phaseSummary.has_capture_questions
                    ? `Empezar ${PHASE_ACTION_SHORT_LABELS[phaseSummary.next_phase]} sin anotar (5 s)`
                    : `Empezar ${PHASE_ACTION_SHORT_LABELS[phaseSummary.next_phase]} ya`}
                </button>
              ) : (
                phaseSummary.has_capture_questions && (
                  <button
                    type="button"
                    disabled={primaryGuardActive}
                    onClick={() =>
                      handleConfirmPhaseAndProceed('countdown', false)
                    }
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm font-bold text-neutral-200 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Continuar al cierre sin anotar
                  </button>
                )
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={primaryGuardActive}
                onClick={primaryHandler}
                className="inline-flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-4 text-lg font-black text-neutral-950 shadow-lg transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                {primaryLabel}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={secondary1Disabled}
                  onClick={secondary1Handler}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm font-bold text-neutral-100 hover:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  {secondary1Label}
                </button>

                <button
                  type="button"
                  onClick={() => runUserTransition(skipCurrentBlock)}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm font-bold text-neutral-200 hover:border-amber-400"
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                  Saltar bloque
                </button>
              </div>
            </>
          )}
        </footer>
      </div>

      {/* Diálogo contextual de salida anticipada (OQ3b) */}
      {showExitDialog && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Salir del Cronómetro de Caza"
            className="w-full max-w-md space-y-4 rounded-2xl border-2 border-neutral-700 bg-neutral-900 p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="text-lg font-black text-neutral-50">
                  ¿Salir del Cronómetro de Caza?
                </h3>
                <p className="text-sm leading-relaxed text-neutral-300">
                  {canSavePartial
                    ? 'Ya completaste al menos un bloque del Evento Principal. Puedes guardar esta sesión parcial (sin descompresión completa) para proteger tu ritmo biológico, o descartarla.'
                    : 'Aún no has completado ningún bloque del Evento Principal. Para evitar falsos bloqueos de 48–72 h, puedes volver al cronómetro o descartar sin guardar.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {canSavePartial && (
                <button
                  type="button"
                  onClick={handleConfirmPartialSave}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-neutral-950 hover:bg-amber-300"
                >
                  Guardar sesión parcial
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowExitDialog(false)}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-neutral-600 bg-neutral-950 px-4 py-3 text-sm font-bold text-neutral-100 hover:border-amber-400"
              >
                Volver al cronómetro
              </button>

              <button
                type="button"
                onClick={handleDiscardUnsaved}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-rose-500/60 bg-rose-950/30 px-4 py-3 text-sm font-bold text-rose-200 hover:bg-rose-950/60"
              >
                Descartar sin guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
