import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Dumbbell,
  History,
  MapPin,
  Play,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BodyTrafficLightSelector } from '../components/BodyTrafficLightSelector'
import { ExerciseDetailModal } from '../components/ExerciseDetailModal'
import { FitnessTestModal } from '../components/FitnessTestModal'
import { HuntTimerOverlay } from '../components/HuntTimerOverlay'
import { EQUIPMENT_LABELS } from '../components/libraryMeta'
import {
  createDefaultGreenZones,
  POST_SESSION_FEELING_LABELS,
  RETEST_PRESET_LABELS,
  RUN_EFFORT_QUALITY_META,
  TRAINING_LEVEL_FULL_META,
} from '../components/sessionMeta'
import {
  SessionPlanView,
  type SessionSavePayload,
} from '../components/SessionPlanView'
import { EXERCISES, getExerciseById } from '../data/exercises'
import {
  generateEntityId,
  listAllBodyCheckIns,
  listAllWorkoutSessions,
  origoDb,
  saveBodyCheckIn,
  saveWorkoutSessionLog,
  type DbActionResult,
} from '../db/database'
import { evaluateBiologicalRhythm } from '../engine/biologicalRhythm'
import {
  evaluateFitnessTestHistory,
  type FitnessTestEntry,
} from '../engine/fitnessTest'
import {
  createHuntSessionState,
  type HuntSessionLogPayload,
  type HuntSessionState,
} from '../engine/huntTimer'
import { evaluateLongitudinalDiagnostics } from '../engine/physicalDiagnostics'
import {
  evaluateProgressiveCalibration,
  type CalibrationBaselineConfig,
} from '../engine/progressiveCalibration'
import {
  computeSessionAverageRpe,
  parseSessionBlockReps,
  parseSessionGpsMetrics,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRetestMarker,
  parseSessionRunQuality,
  type RetestPreset,
} from '../engine/sessionIntensity'
import {
  generateDailySession,
  type GeneratedSessionPlan,
} from '../engine/workoutGenerator'
import { formatGpsPaceMinPerKm } from '../engine/workoutGps'
import {
  BODY_ZONES,
  type BodyCheckIn,
  type BodyZone,
  type BodyZoneStatusMap,
  type EquipmentType,
  type Exercise,
  type RatingScale1To5,
  type UserEquipmentProfile,
  type WorkoutSessionLog,
  type ZoneStatus,
} from '../types/domain'
import {
  resolveActiveAnalyticsTimeZone,
  type OrigoEtapa4PreferencesV1,
} from '../utils/calibrationPreferencesStorage'
import {
  clearLiveSessionSnapshot,
  hydrateRecoveredSession,
  loadLiveSessionSnapshot,
  saveLiveSessionSnapshot,
  type LiveSessionPreferences,
  type LiveSessionSnapshotV1,
} from '../utils/liveSessionStorage'
import {
  createDefaultLiveSessionPreferences,
  unlockOutdoorAudio,
} from '../utils/outdoorFeedback'

export interface TodaySessionPageProps {
  activeProfile: UserEquipmentProfile
  readOnlyMode: boolean
  historyRevision: number
  backupReplaceRevision: number
  etapa4Prefs: OrigoEtapa4PreferencesV1
  onOpenEquipmentTab: () => void
  onOpenEvolutionTab: () => void
  onConsumeRetestSession: () => void
  onSaveFitnessTest: (entry: FitnessTestEntry) => void
  onDeleteFitnessTest: (testId: string) => void
  onHistoryMutated: () => void
  onLiveSessionActiveChange: (active: boolean) => void
}

interface ActiveLiveSession {
  plan: GeneratedSessionPlan
  initialState: HuntSessionState
  initialPreferences: LiveSessionPreferences
}

function buildPlanInputSignature(params: {
  zonesStatus: BodyZoneStatusMap
  sleepQuality: RatingScale1To5
  perceivedEnergy: RatingScale1To5
  availableEquipment: readonly EquipmentType[]
  recentSessions: readonly WorkoutSessionLog[]
  calibrationBaseline: CalibrationBaselineConfig | null
  fitnessTests: readonly FitnessTestEntry[]
  timeZone: string
}): string {
  const zonesKey = BODY_ZONES.map((z) => params.zonesStatus[z]).join('')
  const eqKey = [...params.availableEquipment].sort().join(',')
  const sessionsKey = params.recentSessions
    .slice(0, 30)
    .map((s) => {
      const blocksKey = s.blocks
        .map(
          (b) =>
            `${b.exercise_id}:${b.actual_duration_sec ?? b.planned_duration_sec}:${b.rpe ?? ''}`,
        )
        .join(',')
      return `${s.id}:${s.date}:${s.level_executed}:${s.post_session_feeling}:${s.completed_decompression}:${s.notes ?? ''}:${blocksKey}`
    })
    .join('|')
  const calKey = params.calibrationBaseline
    ? `${params.calibrationBaseline.baseline_started_at ?? ''}:${params.calibrationBaseline.preset}:${params.calibrationBaseline.manual_factor}:${params.calibrationBaseline.retest_remaining_sessions}`
    : 'none'
  const testKey = params.fitnessTests
    .slice(0, 3)
    .map((t) => `${t.id}:${t.date}`)
    .join(',')

  return `${zonesKey}|${params.sleepQuality}|${params.perceivedEnergy}|${eqKey}|${calKey}|${testKey}|${params.timeZone}|${sessionsKey}`
}

function formatShortLocalDate(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) {
    return iso
  }
  return new Date(ms).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatShortEpochMs(ms: number): string {
  if (!Number.isFinite(ms)) {
    return ''
  }
  return new Date(ms).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function computeMonotonicIso(prevIso: string, candidateIso?: string): string {
  const prevMs = Date.parse(prevIso)
  const candMs = candidateIso ? Date.parse(candidateIso) : Number.NaN
  const maxMs = Math.max(
    Number.isNaN(prevMs) ? 0 : prevMs,
    Date.now(),
    Number.isNaN(candMs) ? 0 : candMs,
  )
  return new Date(maxMs).toISOString()
}

export function TodaySessionPage({
  activeProfile,
  readOnlyMode,
  historyRevision,
  backupReplaceRevision,
  etapa4Prefs,
  onOpenEquipmentTab,
  onOpenEvolutionTab,
  onConsumeRetestSession,
  onSaveFitnessTest,
  onDeleteFitnessTest,
  onHistoryMutated,
  onLiveSessionActiveChange,
}: TodaySessionPageProps) {
  const [zonesStatus, setZonesStatus] = useState<BodyZoneStatusMap>(() =>
    createDefaultGreenZones(),
  )
  const [sleepQuality, setSleepQuality] = useState<RatingScale1To5>(4)
  const [perceivedEnergy, setPerceivedEnergy] = useState<RatingScale1To5>(4)
  const [checkInNotes, setCheckInNotes] = useState('')

  const [previewNowIso, setPreviewNowIso] = useState<string>(() =>
    new Date().toISOString(),
  )
  const [allCheckIns, setAllCheckIns] = useState<BodyCheckIn[]>([])
  const [recentSessions, setRecentSessions] = useState<WorkoutSessionLog[]>([])
  const [historyLoadWarning, setHistoryLoadWarning] = useState<string | null>(
    null,
  )
  const latestCheckIn = allCheckIns[0] ?? null
  const activeTimeZone = resolveActiveAnalyticsTimeZone(etapa4Prefs)

  const [plan, setPlan] = useState<GeneratedSessionPlan | null>(null)
  const [planInputSignature, setPlanInputSignature] = useState<string | null>(
    null,
  )
  const [planEquipmentProfileId, setPlanEquipmentProfileId] = useState<
    string | undefined
  >(undefined)
  const [persistedCheckInId, setPersistedCheckInId] = useState<
    string | undefined
  >(undefined)
  const [checkInWarning, setCheckInWarning] = useState<string | null>(null)

  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [modalStack, setModalStack] = useState<Exercise[]>([])
  const [showFitnessTestModal, setShowFitnessTestModal] = useState(false)
  const planSectionRef = useRef<HTMLDivElement | null>(null)

  const [activeLiveSession, setActiveLiveSession] =
    useState<ActiveLiveSession | null>(null)
  const [recoverableSnapshot, setRecoverableSnapshot] =
    useState<LiveSessionSnapshotV1 | null>(null)
  const [prevBackupReplaceRevision, setPrevBackupReplaceRevision] = useState(
    backupReplaceRevision,
  )

  const historyLoadSeqRef = useRef(0)
  const hasLoadedHistoryRef = useRef(false)
  const recentSessionsRef = useRef<WorkoutSessionLog[]>([])
  const activeLiveSessionRef = useRef<ActiveLiveSession | null>(null)
  const consumedRetestSessionIdsRef = useRef<Set<string>>(new Set())
  const liveSessionRetestPresetRef = useRef<Map<string, RetestPreset>>(
    new Map(),
  )

  // Invalidar sesión en vivo, plan en memoria, modales e instantánea al recibir reemplazo completo de respaldo
  if (backupReplaceRevision !== prevBackupReplaceRevision) {
    setPrevBackupReplaceRevision(backupReplaceRevision)
    if (backupReplaceRevision > 0) {
      setActiveLiveSession(null)
      setPlan(null)
      setPlanInputSignature(null)
      setIsSaved(false)
      setModalStack([])
      setRecoverableSnapshot(null)
    }
  }

  useEffect(() => {
    if (backupReplaceRevision > 0) {
      consumedRetestSessionIdsRef.current.clear()
      liveSessionRetestPresetRef.current.clear()
    }
  }, [backupReplaceRevision])

  useEffect(() => {
    recentSessionsRef.current = recentSessions
  }, [recentSessions])

  useEffect(() => {
    activeLiveSessionRef.current = activeLiveSession
  }, [activeLiveSession])

  const syncRecoverableSnapshot = useCallback(
    (sessions: readonly WorkoutSessionLog[], liveActive: boolean) => {
      if (!hasLoadedHistoryRef.current || liveActive) {
        setRecoverableSnapshot(null)
        return
      }
      const snap = loadLiveSessionSnapshot(Date.now())
      if (!snap) {
        setRecoverableSnapshot(null)
        return
      }
      if (sessions.some((s) => s.id === snap.timer_state.session_id)) {
        clearLiveSessionSnapshot()
        setRecoverableSnapshot(null)
        return
      }
      setRecoverableSnapshot(snap)
    },
    [],
  )

  // Carga serializada del historial con guarda contra carreras de React 19 <StrictMode>
  useEffect(() => {
    let cancelled = false
    const seq = ++historyLoadSeqRef.current

    const loadHistory = async () => {
      let loadedSessions = recentSessionsRef.current
      try {
        if (readOnlyMode) {
          await Promise.resolve()
          if (!cancelled && seq === historyLoadSeqRef.current) {
            setPreviewNowIso((prev) => computeMonotonicIso(prev))
          }
          return
        }

        const [checkIns, sessions] = await Promise.all([
          listAllBodyCheckIns(origoDb),
          listAllWorkoutSessions(origoDb),
        ])
        loadedSessions = sessions
        if (!cancelled && seq === historyLoadSeqRef.current) {
          recentSessionsRef.current = sessions
          setAllCheckIns(checkIns)
          setRecentSessions(sessions)
          setPreviewNowIso((prev) => computeMonotonicIso(prev))
          setHistoryLoadWarning(null)
        }
      } catch {
        if (!cancelled && seq === historyLoadSeqRef.current) {
          setHistoryLoadWarning(
            'No se pudo leer el historial local de IndexedDB. El motor opera con los datos en memoria.',
          )
        }
      } finally {
        if (!cancelled && seq === historyLoadSeqRef.current) {
          hasLoadedHistoryRef.current = true
          syncRecoverableSnapshot(
            loadedSessions,
            activeLiveSessionRef.current !== null,
          )
        }
      }
    }

    void loadHistory()
    return () => {
      cancelled = true
    }
  }, [historyRevision, readOnlyMode, syncRecoverableSnapshot])

  // Sincronizar estado activo del overlay fullscreen con App.tsx
  useEffect(() => {
    onLiveSessionActiveChange(activeLiveSession !== null)
    return () => {
      onLiveSessionActiveChange(false)
    }
  }, [activeLiveSession, onLiveSessionActiveChange])

  // Limpieza defensiva de overflow cuando todos los overlays están cerrados
  useEffect(() => {
    if (
      activeLiveSession === null &&
      modalStack.length === 0 &&
      !showFitnessTestModal
    ) {
      document.body.style.overflow = ''
    }
  }, [activeLiveSession, modalStack.length, showFitnessTestModal])

  const liveRhythm = useMemo(
    () =>
      evaluateBiologicalRhythm({
        check_in: {
          sleep_quality: sleepQuality,
          perceived_energy: perceivedEnergy,
          zones_status: zonesStatus,
        },
        recent_sessions: recentSessions,
        catalog: EXERCISES,
        now_iso: previewNowIso,
        time_zone: activeTimeZone,
      }),
    [
      sleepQuality,
      perceivedEnergy,
      zonesStatus,
      recentSessions,
      previewNowIso,
      activeTimeZone,
    ],
  )

  const liveCalibration = useMemo(
    () =>
      evaluateProgressiveCalibration({
        recent_sessions: recentSessions,
        recent_check_ins: allCheckIns,
        catalog: EXERCISES,
        now_iso: previewNowIso,
        baseline_config: etapa4Prefs.calibration_baseline,
        cumulative_fatigue_score: liveRhythm.cumulative_fatigue.score,
        fitness_tests: etapa4Prefs.fitness_tests,
      }),
    [
      recentSessions,
      allCheckIns,
      previewNowIso,
      etapa4Prefs.calibration_baseline,
      etapa4Prefs.fitness_tests,
      liveRhythm.cumulative_fatigue.score,
    ],
  )

  const liveFitnessEvaluation = useMemo(
    () => evaluateFitnessTestHistory(etapa4Prefs.fitness_tests, previewNowIso),
    [etapa4Prefs.fitness_tests, previewNowIso],
  )

  const liveDiagnostics = useMemo(
    () =>
      evaluateLongitudinalDiagnostics({
        sessions: recentSessions,
        check_ins: allCheckIns,
        now_iso: previewNowIso,
        baseline_started_at:
          etapa4Prefs.calibration_baseline?.baseline_started_at ?? null,
        calibration: liveCalibration,
      }),
    [
      recentSessions,
      allCheckIns,
      previewNowIso,
      etapa4Prefs.calibration_baseline,
      liveCalibration,
    ],
  )

  const currentSignature = useMemo(
    () =>
      buildPlanInputSignature({
        zonesStatus,
        sleepQuality,
        perceivedEnergy,
        availableEquipment: activeProfile.available_equipment,
        recentSessions,
        calibrationBaseline: etapa4Prefs.calibration_baseline,
        fitnessTests: etapa4Prefs.fitness_tests,
        timeZone: activeTimeZone,
      }),
    [
      zonesStatus,
      sleepQuality,
      perceivedEnergy,
      activeProfile.available_equipment,
      recentSessions,
      etapa4Prefs.calibration_baseline,
      etapa4Prefs.fitness_tests,
      activeTimeZone,
    ],
  )

  const isStale =
    plan !== null && !isSaved && currentSignature !== planInputSignature

  const handleZoneChange = (zone: BodyZone, status: ZoneStatus) => {
    setZonesStatus((prev) => ({ ...prev, [zone]: status }))
  }

  const handleResetAllGreen = () => {
    setZonesStatus(createDefaultGreenZones())
  }

  const handleGenerateSession = async () => {
    setIsGenerating(true)
    const nowIso = new Date().toISOString()
    setPreviewNowIso((prev) => computeMonotonicIso(prev, nowIso))
    setIsSaved(false)
    setSaveError(null)
    setCheckInWarning(null)

    const trimmedNotes = checkInNotes.trim()
    let checkInForEngine: BodyCheckIn
    let savedCheckInId: string | undefined

    if (!readOnlyMode) {
      const saveRes = await saveBodyCheckIn(origoDb, {
        date: nowIso,
        sleep_quality: sleepQuality,
        perceived_energy: perceivedEnergy,
        zones_status: zonesStatus,
        ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
      })
      if (saveRes.ok) {
        checkInForEngine = saveRes.value
        savedCheckInId = saveRes.value.id
        setAllCheckIns((prev) => [
          saveRes.value,
          ...prev.filter((c) => c.id !== saveRes.value.id),
        ])
        onHistoryMutated()
      } else {
        checkInForEngine = {
          id: `checkin-readonly-${Date.now()}`,
          date: nowIso,
          sleep_quality: sleepQuality,
          perceived_energy: perceivedEnergy,
          zones_status: { ...zonesStatus },
          ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
        }
        savedCheckInId = undefined
        setCheckInWarning(
          `El check-in no pudo guardarse en disco (${saveRes.error}); sesión generada solo en memoria.`,
        )
      }
    } else {
      checkInForEngine = {
        id: `checkin-readonly-${Date.now()}`,
        date: nowIso,
        sleep_quality: sleepQuality,
        perceived_energy: perceivedEnergy,
        zones_status: { ...zonesStatus },
        ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
      }
      savedCheckInId = undefined
      setCheckInWarning(
        'Modo solo lectura activo: el check-in y la sesión se evalúan en memoria sin guardar en IndexedDB.',
      )
    }

    const checkInsForEngine: BodyCheckIn[] = [
      checkInForEngine,
      ...allCheckIns.filter((c) => c.id !== checkInForEngine.id),
    ]

    const generated = generateDailySession({
      check_in: checkInForEngine,
      recent_sessions: recentSessions,
      recent_check_ins: checkInsForEngine,
      available_equipment: activeProfile.available_equipment,
      catalog: EXERCISES,
      now_iso: nowIso,
      calibration_baseline: etapa4Prefs.calibration_baseline,
      fitness_tests: etapa4Prefs.fitness_tests,
      time_zone: activeTimeZone,
    })

    setPlan(generated)
    setPlanEquipmentProfileId(activeProfile.id)
    setPersistedCheckInId(savedCheckInId)
    setPlanInputSignature(currentSignature)
    setIsGenerating(false)
    window.requestAnimationFrame(() => {
      planSectionRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  const handleSaveSession = async (payload: SessionSavePayload) => {
    if (!plan || readOnlyMode || isSaving || isSaved) {
      return
    }
    setIsSaving(true)
    setSaveError(null)

    const confirmIso = new Date().toISOString()
    const isHibernation = plan.effective_level === 0
    const trimmedNotes = payload.notes.trim()

    const activeRetestPreset: RetestPreset | null =
      !isHibernation &&
      plan.calibration?.retest_active &&
      plan.calibration.retest_preset !== null
        ? plan.calibration.retest_preset
        : null
    const matchesActiveBaseline =
      plan.calibration?.baseline_started_at !== null &&
      plan.calibration?.baseline_started_at ===
        etapa4Prefs.calibration_baseline?.baseline_started_at &&
      (etapa4Prefs.calibration_baseline?.retest_remaining_sessions ?? 0) > 0

    const saveRes = await saveWorkoutSessionLog(origoDb, {
      date: confirmIso,
      level_executed: plan.effective_level,
      ...(persistedCheckInId !== undefined
        ? { check_in_id: persistedCheckInId }
        : {}),
      ...(planEquipmentProfileId !== undefined
        ? { equipment_profile_id: planEquipmentProfileId }
        : {}),
      blocks: isHibernation
        ? []
        : plan.blocks.map((block) => ({
            ...block,
            completed:
              block.phase === 'feline_decompression'
                ? payload.completed_decompression
                : true,
          })),
      completed_decompression: isHibernation
        ? true
        : payload.completed_decompression,
      post_session_feeling: payload.post_session_feeling,
      ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
      main_event_reps: isHibernation ? null : payload.main_event_reps,
      session_rpe: isHibernation ? null : payload.session_rpe,
      ...(activeRetestPreset !== null
        ? { retest_preset: activeRetestPreset }
        : {}),
    })

    if (!saveRes.ok) {
      setSaveError(saveRes.error)
      setIsSaving(false)
      return
    }

    if (
      activeRetestPreset !== null &&
      matchesActiveBaseline &&
      !consumedRetestSessionIdsRef.current.has(saveRes.value.id)
    ) {
      consumedRetestSessionIdsRef.current.add(saveRes.value.id)
      onConsumeRetestSession()
    }
    onHistoryMutated()

    const seq = ++historyLoadSeqRef.current
    try {
      const updatedSessions = await listAllWorkoutSessions(origoDb)
      if (seq === historyLoadSeqRef.current) {
        recentSessionsRef.current = updatedSessions
        setRecentSessions(updatedSessions)
        hasLoadedHistoryRef.current = true
      }
    } catch {
      if (seq === historyLoadSeqRef.current) {
        const optimistic = [saveRes.value, ...recentSessionsRef.current]
        recentSessionsRef.current = optimistic
        setRecentSessions(optimistic)
        hasLoadedHistoryRef.current = true
      }
    }

    const pendingSnap =
      recoverableSnapshot ?? loadLiveSessionSnapshot(Date.now())
    if (
      pendingSnap !== null &&
      pendingSnap.plan.generated_at === plan.generated_at
    ) {
      clearLiveSessionSnapshot()
      setRecoverableSnapshot(null)
    } else {
      syncRecoverableSnapshot(
        recentSessionsRef.current,
        activeLiveSessionRef.current !== null,
      )
    }

    setPreviewNowIso((prev) => computeMonotonicIso(prev, confirmIso))
    setIsSaved(true)
    setIsSaving(false)
  }

  const handleStartLiveTimer = () => {
    if (!plan || plan.effective_level < 1 || isSaved || isStale || isSaving) {
      return
    }

    unlockOutdoorAudio()
    setRecoverableSnapshot(null)

    const nowMs = Date.now()
    const sessionId = generateEntityId('session')
    if (
      plan.calibration?.retest_active &&
      plan.calibration.retest_preset !== null
    ) {
      liveSessionRetestPresetRef.current.set(
        sessionId,
        plan.calibration.retest_preset,
      )
    }
    const initialState = createHuntSessionState({
      plan,
      sessionId,
      nowMs,
      checkInId: persistedCheckInId,
      equipmentProfileId: planEquipmentProfileId,
    })
    const initialPreferences = createDefaultLiveSessionPreferences()

    saveLiveSessionSnapshot({
      schema_version: 1,
      saved_at_ms: nowMs,
      plan,
      timer_state: initialState,
      preferences: initialPreferences,
    })

    const nextLive: ActiveLiveSession = {
      plan,
      initialState,
      initialPreferences,
    }
    activeLiveSessionRef.current = nextLive
    setActiveLiveSession(nextLive)
  }

  const handleResumeRecoveredSession = () => {
    if (!recoverableSnapshot) {
      return
    }
    unlockOutdoorAudio()
    const hydratedState = hydrateRecoveredSession(recoverableSnapshot)
    const resumedPlan = recoverableSnapshot.plan
    // La voz arranca siempre activada por defecto al abrir o reabrir el cronómetro
    const resumedPreferences: LiveSessionPreferences = {
      ...recoverableSnapshot.preferences,
      voice_enabled: true,
    }
    setRecoverableSnapshot(null)
    const nextLive: ActiveLiveSession = {
      plan: resumedPlan,
      initialState: hydratedState,
      initialPreferences: resumedPreferences,
    }
    activeLiveSessionRef.current = nextLive
    setActiveLiveSession(nextLive)
  }

  const handleDiscardRecoveredSession = () => {
    clearLiveSessionSnapshot()
    setRecoverableSnapshot(null)
  }

  const handlePersistLiveSession = useCallback(
    async (
      payload: HuntSessionLogPayload,
    ): Promise<DbActionResult<WorkoutSessionLog>> => {
      const activePlan = activeLiveSessionRef.current?.plan ?? null
      const sessionPlanGeneratedAt = activePlan?.generated_at
      const mappedRetestPreset = liveSessionRetestPresetRef.current.get(
        payload.id,
      )
      const planRetestPreset =
        activePlan?.calibration?.retest_active &&
        activePlan.calibration.retest_preset !== null
          ? activePlan.calibration.retest_preset
          : undefined
      const effectiveRetestPreset = mappedRetestPreset ?? planRetestPreset
      if (effectiveRetestPreset !== undefined && mappedRetestPreset === undefined) {
        liveSessionRetestPresetRef.current.set(payload.id, effectiveRetestPreset)
      }
      const matchesCurrentBaseline =
        activePlan?.calibration?.baseline_started_at !== null &&
        activePlan?.calibration?.baseline_started_at ===
          etapa4Prefs.calibration_baseline?.baseline_started_at &&
        (etapa4Prefs.calibration_baseline?.retest_remaining_sessions ?? 0) > 0

      const saveRes = await saveWorkoutSessionLog(origoDb, {
        ...payload,
        ...(effectiveRetestPreset !== undefined
          ? { retest_preset: effectiveRetestPreset }
          : {}),
      })

      if (saveRes.ok) {
        if (
          effectiveRetestPreset !== undefined &&
          matchesCurrentBaseline &&
          !consumedRetestSessionIdsRef.current.has(payload.id)
        ) {
          consumedRetestSessionIdsRef.current.add(payload.id)
          onConsumeRetestSession()
        }
        onHistoryMutated()

        const seq = ++historyLoadSeqRef.current
        try {
          const updatedSessions = await listAllWorkoutSessions(origoDb)
          if (seq === historyLoadSeqRef.current) {
            recentSessionsRef.current = updatedSessions
            setRecentSessions(updatedSessions)
            hasLoadedHistoryRef.current = true
          }
        } catch {
          if (seq === historyLoadSeqRef.current) {
            const filtered = recentSessionsRef.current.filter(
              (s) => s.id !== saveRes.value.id,
            )
            const optimistic = [saveRes.value, ...filtered]
            recentSessionsRef.current = optimistic
            setRecentSessions(optimistic)
            hasLoadedHistoryRef.current = true
          }
        }

        setPreviewNowIso((prev) => computeMonotonicIso(prev, payload.date))
        if (plan !== null && sessionPlanGeneratedAt === plan.generated_at) {
          setIsSaved(true)
        }
      }

      return saveRes
    },
    [plan, etapa4Prefs.calibration_baseline, onConsumeRetestSession, onHistoryMutated],
  )

  const handleExitLiveOverlay = useCallback(() => {
    activeLiveSessionRef.current = null
    setActiveLiveSession(null)
    syncRecoverableSnapshot(recentSessionsRef.current, false)
  }, [syncRecoverableSnapshot])

  const openExerciseModal = useCallback((exercise: Exercise) => {
    setModalStack([exercise])
  }, [])

  const navigateModalToExercise = useCallback((target: Exercise) => {
    setModalStack((prev) => [...prev, target])
  }, [])

  const navigateModalBack = useCallback(() => {
    setModalStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
  }, [])

  const closeModal = useCallback(() => {
    setModalStack([])
  }, [])

  const currentModalExercise =
    modalStack.length > 0 ? modalStack[modalStack.length - 1] : null
  const previousModalExercise =
    modalStack.length > 1 ? modalStack[modalStack.length - 2] : null

  const liveLevelMeta = TRAINING_LEVEL_FULL_META[liveRhythm.recommended_level]

  return (
    <>
      <div
        inert={activeLiveSession !== null || undefined}
        className="space-y-6"
      >
        {recoverableSnapshot && (
          <section
            role="region"
            aria-label="Recuperar sesión en curso"
            className="flex flex-col gap-3 rounded-2xl border-2 border-emerald-400/70 bg-emerald-950/35 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <p className="text-sm font-black text-emerald-200">
                Sesión en curso detectada (
                {
                  TRAINING_LEVEL_FULL_META[
                    recoverableSnapshot.timer_state.level_executed
                  ].title
                }
                )
              </p>
              <p className="text-xs text-neutral-200">
                Bloque {recoverableSnapshot.timer_state.current_index + 1}/
                {recoverableSnapshot.timer_state.items.length} · Guardada el{' '}
                {formatShortEpochMs(recoverableSnapshot.saved_at_ms)}. Se
                reabrirá en pausa segura conservando el tiempo ya ejecutado.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResumeRecoveredSession}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-neutral-950 hover:bg-emerald-300"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Retomar sesión en curso
              </button>
              <button
                type="button"
                onClick={handleDiscardRecoveredSession}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-xs font-bold text-neutral-200 hover:border-rose-400 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Descartar
              </button>
            </div>
          </section>
        )}

        {/* Barra de acceso rápido bien anclada en Hoy: Generar sesión + Test de estado físico */}
        <section
          aria-label="Accesos rápidos de Hoy"
          className="flex flex-col gap-3 rounded-2xl border-2 border-amber-400/50 bg-neutral-900 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateSession}
              disabled={isGenerating}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-neutral-950 shadow-lg transition-colors hover:bg-amber-300 disabled:opacity-60 sm:flex-none"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isGenerating ? 'Generando sesión...' : 'Generar Sesión del Día'}
            </button>

            <button
              type="button"
              onClick={() => setShowFitnessTestModal(true)}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-sky-400/60 bg-sky-950/40 px-4 py-2.5 text-sm font-bold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-950/70 sm:flex-none"
            >
              <Timer className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
              Test de estado físico
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300">
            {liveFitnessEvaluation.latest_test ? (
              <span
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  liveFitnessEvaluation.verdict === 'improving'
                    ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                    : liveFitnessEvaluation.verdict === 'declining'
                      ? 'border-orange-500/60 bg-orange-950/40 text-orange-200'
                      : 'border-sky-500/50 bg-sky-950/40 text-sky-200'
                }`}
              >
                Test físico: {liveFitnessEvaluation.latest_scores.composite_score}/100 ·{' '}
                {liveFitnessEvaluation.verdict === 'improving'
                  ? 'Mejorando'
                  : liveFitnessEvaluation.verdict === 'declining'
                    ? 'Retroceso'
                    : liveFitnessEvaluation.verdict === 'steady'
                      ? 'Estable'
                      : 'Base activa'}
              </span>
            ) : (
              <span className="text-[11px] text-neutral-400">
                Registra un test de fuerza, 50 m y cardio para calibrar tu nivel real.
              </span>
            )}
          </div>
        </section>

        <section className="rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black ${liveLevelMeta.badgeClasses}`}
                >
                  <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Previsión: {liveLevelMeta.shortLabel} · {liveLevelMeta.title}
                </span>
                <span className="rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-semibold text-neutral-300">
                  Fatiga 72 h: {liveRhythm.cumulative_fatigue.score}/100
                </span>
                {liveRhythm.hours_remaining_for_level3 !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/50 bg-amber-950/40 px-3 py-1 text-xs font-bold text-amber-200">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Ventana N3: ~{liveRhythm.hours_remaining_for_level3} h
                    restantes
                  </span>
                )}
                {latestCheckIn && (
                  <span className="rounded-full border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-[11px] font-medium text-neutral-400">
                    Último check-in: {formatShortLocalDate(latestCheckIn.date)}
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-neutral-200">
                {liveRhythm.biological_reason}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-950/80 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      liveDiagnostics.status === 'improving'
                        ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                        : liveDiagnostics.status === 'declining_or_fatigued'
                          ? 'border-orange-500/60 bg-orange-950/40 text-orange-200'
                          : liveDiagnostics.status === 'steady'
                            ? 'border-sky-500/50 bg-sky-950/35 text-sky-200'
                            : 'border-neutral-700 bg-neutral-900 text-neutral-300'
                    }`}
                  >
                    {liveDiagnostics.headline}
                  </span>
                  {liveCalibration.retest_active && (
                    <span className="rounded-full border border-sky-400/60 bg-sky-950/40 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                      Retesteo activo ({liveCalibration.retest_remaining_sessions} rest.)
                    </span>
                  )}
                  {liveDiagnostics.suggest_recalibration && (
                    <span className="text-[11px] font-semibold text-amber-300">
                      Recalibración sugerida
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onOpenEvolutionTab}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:border-amber-400"
                >
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Ver Evolución / Recalibrar
                </button>
              </div>
            </div>

            <div className="flex w-full min-w-0 flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5">
              <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-emerald-300">
                <Dumbbell className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  Perfil activo:{' '}
                  <strong className="font-black text-emerald-200">
                    {activeProfile.name}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeProfile.available_equipment.map((eq) => (
                  <span
                    key={eq}
                    className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-300"
                  >
                    {EQUIPMENT_LABELS[eq]}
                  </span>
                ))}
              </div>

              <div className="border-t border-neutral-800/80 pt-2.5">
                <button
                  type="button"
                  onClick={onOpenEquipmentTab}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-amber-400/45 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300 transition-colors hover:border-amber-400 hover:bg-amber-400/20 hover:text-amber-200"
                >
                  Cambiar equipamiento
                </button>
              </div>
            </div>
          </div>
        </section>

        {historyLoadWarning && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/50 bg-amber-950/30 px-4 py-3 text-xs text-amber-200"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{historyLoadWarning}</span>
          </div>
        )}

        <BodyTrafficLightSelector
          zonesStatus={zonesStatus}
          sleepQuality={sleepQuality}
          perceivedEnergy={perceivedEnergy}
          notes={checkInNotes}
          onZoneChange={handleZoneChange}
          onResetAllGreen={handleResetAllGreen}
          onSleepChange={setSleepQuality}
          onEnergyChange={setPerceivedEnergy}
          onNotesChange={setCheckInNotes}
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleGenerateSession}
            disabled={isGenerating}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-base font-black text-neutral-950 shadow-lg transition-colors hover:bg-amber-300 disabled:opacity-60 sm:w-auto"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            {isGenerating ? 'Generando sesión...' : 'Generar Sesión del Día'}
          </button>

          <button
            type="button"
            onClick={() => setShowFitnessTestModal(true)}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-sky-400/60 bg-sky-950/35 px-4 py-3 text-sm font-bold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-950/65 sm:w-auto"
          >
            <Timer className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Test de estado físico
          </button>

          {checkInWarning && (
            <p className="text-xs font-medium text-amber-300">
              {checkInWarning}
            </p>
          )}
        </div>

        {plan && (
          <div ref={planSectionRef}>
            <SessionPlanView
              key={`${plan.check_in_id}-${plan.generated_at}`}
              plan={plan}
              isStale={isStale}
              readOnlyMode={readOnlyMode}
              isSaving={isSaving}
              isSaved={isSaved}
              saveError={saveError}
              onInspectExercise={openExerciseModal}
              onSaveSession={handleSaveSession}
              onStartLiveTimer={handleStartLiveTimer}
            />
          </div>
        )}

        <section className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <h2 className="text-sm font-black uppercase tracking-wider text-neutral-200">
                Historial reciente (últimas 5 sesiones)
              </h2>
            </div>
            <span className="text-xs text-neutral-400">
              {recentSessions.length} registradas
            </span>
          </div>

          {recentSessions.length === 0 ? (
            <p className="text-sm text-neutral-400">
              Aún no hay sesiones registradas en IndexedDB. Genera tu sesión y
              confírmala al terminar para activar el seguimiento del ritmo
              biológico 48–72 h.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {recentSessions.slice(0, 5).map((session) => {
                const meta = TRAINING_LEVEL_FULL_META[session.level_executed]
                const parsedNotes = parseSessionIntensityNotes(session.notes)
                const blockRepsEntries = Object.entries(
                  parseSessionBlockReps(session.notes),
                )
                const paceDropsEntries = Object.entries(
                  parseSessionPaceDrops(session.notes),
                )
                const runQualityEntries = Object.entries(
                  parseSessionRunQuality(session.notes),
                )
                const gpsMetricsEntries = Object.entries(
                  parseSessionGpsMetrics(session.notes),
                )
                const retestPreset = parseSessionRetestMarker(session.notes)
                const avgRpe = computeSessionAverageRpe(session.blocks)

                return (
                  <li
                    key={session.id}
                    className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-bold ${meta.badgeClasses}`}
                        >
                          {meta.shortLabel} · {meta.title}
                        </span>
                        <span className="rounded-md bg-neutral-900 px-2 py-0.5 font-semibold text-neutral-200">
                          {
                            POST_SESSION_FEELING_LABELS[
                              session.post_session_feeling
                            ]
                          }
                        </span>
                        {parsedNotes.main_event_reps !== null && (
                          <span className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-semibold text-amber-200">
                            {parsedNotes.main_event_reps} rep.
                          </span>
                        )}
                        {avgRpe !== null && (
                          <span className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-semibold text-orange-200">
                            RPE {avgRpe}
                          </span>
                        )}
                        {retestPreset !== null && (
                          <span className="rounded-md border border-sky-500/50 bg-sky-950/40 px-2 py-0.5 font-semibold text-sky-200">
                            Retesteo · {RETEST_PRESET_LABELS[retestPreset]}
                          </span>
                        )}
                      </div>
                      <span className="text-neutral-400">
                        {formatShortLocalDate(session.date)}
                      </span>
                    </div>

                    {(blockRepsEntries.length > 0 ||
                      paceDropsEntries.length > 0 ||
                      runQualityEntries.length > 0 ||
                      gpsMetricsEntries.length > 0) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {blockRepsEntries.map(([exerciseId, count]) => {
                          const exercise = getExerciseById(exerciseId)
                          return (
                            <span
                              key={`reps-${exerciseId}`}
                              className="rounded-md border border-neutral-800 bg-neutral-900/80 px-2 py-0.5 text-[11px] text-neutral-300"
                            >
                              {exercise?.name ?? exerciseId}:{' '}
                              <strong className="text-amber-200">
                                {count} rep.
                              </strong>
                            </span>
                          )
                        })}
                        {paceDropsEntries.map(([exerciseId, drops]) => {
                          const exercise = getExerciseById(exerciseId)
                          return (
                            <span
                              key={`drops-${exerciseId}`}
                              className="rounded-md border border-sky-500/40 bg-sky-950/35 px-2 py-0.5 text-[11px] text-sky-200"
                            >
                              {exercise?.name ?? exerciseId}:{' '}
                              <strong>
                                {drops} {drops === 1 ? 'corte' : 'cortes'}
                              </strong>
                            </span>
                          )
                        })}
                        {runQualityEntries.map(([exerciseId, quality]) => {
                          const exercise = getExerciseById(exerciseId)
                          return (
                            <span
                              key={`quality-${exerciseId}`}
                              className="rounded-md border border-emerald-500/35 bg-emerald-950/30 px-2 py-0.5 text-[11px] text-emerald-200"
                            >
                              {exercise?.name ?? exerciseId}:{' '}
                              <strong>
                                {RUN_EFFORT_QUALITY_META[quality].shortLabel}
                              </strong>
                            </span>
                          )
                        })}
                        {gpsMetricsEntries.map(([exerciseId, metric]) => {
                          const exercise = getExerciseById(exerciseId)
                          const pace = formatGpsPaceMinPerKm(
                            metric.distance_m,
                            metric.duration_sec,
                          )
                          return (
                            <span
                              key={`gps-${exerciseId}`}
                              className="inline-flex items-center gap-1 rounded-md border border-sky-400/45 bg-sky-950/40 px-2 py-0.5 text-[11px] text-sky-100"
                            >
                              <MapPin
                                className="h-3 w-3 shrink-0 text-sky-300"
                                aria-hidden="true"
                              />
                              {exercise?.name ?? exerciseId}:{' '}
                              <strong>
                                {metric.distance_m} m · {metric.duration_sec} s
                                {pace ? ` (${pace})` : ''}
                              </strong>
                            </span>
                          )
                        })}
                      </div>
                    )}

                    {parsedNotes.user_notes.length > 0 && (
                      <p className="mt-2 whitespace-pre-line text-neutral-300">
                        {parsedNotes.user_notes}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {activeLiveSession && (
        <HuntTimerOverlay
          key={activeLiveSession.initialState.session_id}
          plan={activeLiveSession.plan}
          initialState={activeLiveSession.initialState}
          initialPreferences={activeLiveSession.initialPreferences}
          recentSessions={recentSessions}
          recentCheckIns={allCheckIns}
          baselineStartedAt={
            etapa4Prefs.calibration_baseline?.baseline_started_at ?? null
          }
          readOnlyMode={readOnlyMode}
          isBackgroundInert={currentModalExercise !== null}
          onPersistSession={handlePersistLiveSession}
          onInspectExercise={openExerciseModal}
          onExitOverlay={handleExitLiveOverlay}
        />
      )}

      {currentModalExercise && (
        <ExerciseDetailModal
          exercise={currentModalExercise}
          previousExerciseName={previousModalExercise?.name ?? null}
          onClose={closeModal}
          onNavigateToExercise={navigateModalToExercise}
          onNavigateBack={navigateModalBack}
        />
      )}

      {showFitnessTestModal && (
        <FitnessTestModal
          evaluation={liveFitnessEvaluation}
          tests={etapa4Prefs.fitness_tests}
          timeZone={activeTimeZone}
          onSaveTest={onSaveFitnessTest}
          onDeleteTest={onDeleteFitnessTest}
          onClose={() => setShowFitnessTestModal(false)}
        />
      )}
    </>
  )
}
