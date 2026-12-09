import {
  CheckCircle2,
  MapPin,
  MapPinOff,
  MessageSquare,
  MessageSquareOff,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  formatFitnessMetricValue,
  getFitnessTestMetricSpec,
  type FitnessTestMetricKey,
} from '../engine/fitnessTest'
import {
  createGuidedTestState,
  getGuidedTestClockSnapshot,
  processGuidedGpsSample,
  startGuidedTest,
  stopGuidedTestManually,
  switchGuidedTestToManual,
  tickGuidedTest,
  type GuidedTestProtocol,
  type GuidedTestState,
  type GuidedTestTransitionResult,
} from '../engine/fitnessTestRunner'
import type { HuntCueEvent } from '../engine/huntTimer'
import {
  isGeolocationSupported,
  startLocalGpsWatch,
} from '../utils/gpsTracker'
import {
  createDefaultLiveSessionPreferences,
  createOutdoorFeedbackController,
  hasLocalSpanishVoiceSupport,
  unlockOutdoorAudio,
  type LiveSessionPreferences,
  type OutdoorFeedbackController,
} from '../utils/outdoorFeedback'
import { formatClockMmSs } from './sessionMeta'

export interface FitnessTestLiveRunnerProps {
  protocol: GuidedTestProtocol
  onApplyResult: (key: FitnessTestMetricKey, value: number) => void
  onCancel: () => void
}

function formatTenthsClock(seconds: number): string {
  const safe = Math.max(0, seconds)
  if (safe < 60) {
    return `${safe.toFixed(1)} s`
  }
  const mins = Math.floor(safe / 60)
  const rem = safe - mins * 60
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`
}

export function FitnessTestLiveRunner({
  protocol,
  onApplyResult,
  onCancel,
}: FitnessTestLiveRunnerProps) {
  const gpsHardwareAvailable = isGeolocationSupported()
  const [state, setState] = useState<GuidedTestState>(() =>
    createGuidedTestState(protocol, protocol.supports_gps && gpsHardwareAvailable),
  )
  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const [flashBanner, setFlashBanner] = useState<string | null>(null)
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null)
  const [manualValueInput, setManualValueInput] = useState<string>('')
  const [autoAppliedNotice, setAutoAppliedNotice] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<LiveSessionPreferences>(() =>
    createDefaultLiveSessionPreferences(),
  )
  const [voiceSupported, setVoiceSupported] = useState<boolean>(() =>
    hasLocalSpanishVoiceSupport(),
  )

  const stateRef = useRef<GuidedTestState>(state)
  const prefsRef = useRef<LiveSessionPreferences>(prefs)
  const controllerRef = useRef<OutdoorFeedbackController | null>(null)
  const flashTimerRef = useRef<number | null>(null)
  const autoAppliedRef = useRef<boolean>(false)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    prefsRef.current = prefs
  }, [prefs])

  useEffect(() => {
    const controller = createOutdoorFeedbackController({
      onVoiceSupportChange: (supported) => setVoiceSupported(supported),
    })
    controllerRef.current = controller
    const initTimer = window.setTimeout(() => {
      setVoiceSupported(controller.isVoiceSupported())
    }, 0)

    return () => {
      window.clearTimeout(initTimer)
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current)
        flashTimerRef.current = null
      }
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  const showFlash = useCallback((label: string) => {
    setFlashBanner(label)
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current)
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashBanner(null)
      flashTimerRef.current = null
    }, 900)
  }, [])

  const emitCues = useCallback(
    (cues: readonly HuntCueEvent[]) => {
      if (cues.length === 0) {
        return
      }
      controllerRef.current?.playCues(cues, prefsRef.current)
      const headlineCue = cues[cues.length - 1]
      showFlash(headlineCue.label)
    },
    [showFlash],
  )

  const applyTransition = useCallback(
    (res: GuidedTestTransitionResult, tickNowMs: number) => {
      stateRef.current = res.state
      setState(res.state)
      setNowMs(tickNowMs)
      emitCues(res.cues)

      if (res.state.status === 'completed') {
        void controllerRef.current?.releaseWakeLock()
        if (res.state.result_value !== null && !autoAppliedRef.current) {
          autoAppliedRef.current = true
          const spec = getFitnessTestMetricSpec(res.state.protocol.metric_key)
          const clamped = Math.max(
            spec.min,
            Math.min(spec.max, res.state.result_value),
          )
          setManualValueInput(String(clamped))
          onApplyResult(res.state.protocol.metric_key, clamped)
          setAutoAppliedNotice(
            `Valor volcado al formulario (${formatFitnessMetricValue(res.state.protocol.metric_key, clamped)}). Puedes ajustarlo manualmente antes de guardar.`,
          )
        }
      }
    },
    [emitCues, onApplyResult],
  )

  // Intervalo de reloj 100 ms durante preparing y running
  useEffect(() => {
    if (state.status !== 'preparing' && state.status !== 'running') {
      return
    }
    const id = window.setInterval(() => {
      const t = Date.now()
      const res = tickGuidedTest(stateRef.current, t)
      if (res.state !== stateRef.current || res.cues.length > 0) {
        applyTransition(res, t)
      } else {
        setNowMs(t)
      }
    }, 100)
    return () => {
      window.clearInterval(id)
    }
  }, [state.status, applyTransition])

  // Watch local de Geolocation API mientras GPS esté activo en ready/preparing/running
  useEffect(() => {
    if (
      !protocol.supports_gps ||
      !state.gps.enabled ||
      state.status === 'completed'
    ) {
      return
    }
    const stopWatch = startLocalGpsWatch({
      onSample: (sample) => {
        setGpsErrorMsg(null)
        const res = processGuidedGpsSample(stateRef.current, sample)
        if (res.state !== stateRef.current || res.cues.length > 0) {
          applyTransition(res, Date.now())
        }
      },
      onError: (err) => {
        setGpsErrorMsg(err.message)
        if (err.code === 'unsupported' || err.code === 'permission_denied') {
          const fallback = switchGuidedTestToManual(
            stateRef.current,
            err.message,
          )
          stateRef.current = fallback
          setState(fallback)
        }
      },
    })
    return () => {
      stopWatch()
    }
  }, [protocol.supports_gps, state.gps.enabled, state.status, applyTransition])

  const handleToggleGpsMode = (useGps: boolean) => {
    if (state.status === 'ready') {
      setGpsErrorMsg(null)
      const next = createGuidedTestState(protocol, useGps && gpsHardwareAvailable)
      stateRef.current = next
      setState(next)
      return
    }
    if (!useGps) {
      const next = switchGuidedTestToManual(
        stateRef.current,
        'Cambiado a cronómetro manual.',
      )
      stateRef.current = next
      setState(next)
    }
  }

  const handleStart = (skipPrep: boolean) => {
    unlockOutdoorAudio()
    void controllerRef.current?.acquireWakeLock()
    autoAppliedRef.current = false
    setAutoAppliedNotice(null)
    const t = Date.now()
    const res = startGuidedTest(stateRef.current, t, skipPrep)
    if (prefsRef.current.voice_enabled && res.cues.length === 0) {
      controllerRef.current?.warmupVoice()
    }
    applyTransition(res, t)
  }

  const handleStopManual = () => {
    const t = Date.now()
    const res = stopGuidedTestManually(stateRef.current, t)
    applyTransition(res, t)
  }

  const handleReset = () => {
    void controllerRef.current?.releaseWakeLock()
    autoAppliedRef.current = false
    setAutoAppliedNotice(null)
    setManualValueInput('')
    setGpsErrorMsg(null)
    const next = createGuidedTestState(
      protocol,
      protocol.supports_gps && state.gps.enabled && gpsHardwareAvailable,
    )
    stateRef.current = next
    setState(next)
  }

  const handleConfirmManualInput = () => {
    const spec = getFitnessTestMetricSpec(protocol.metric_key)
    const parsed = Number(manualValueInput.trim().replace(',', '.'))
    if (!Number.isFinite(parsed)) {
      return
    }
    const cleanVal = spec.integer_only
      ? Math.round(parsed)
      : Math.round(parsed * 100) / 100
    const clamped = Math.max(spec.min, Math.min(spec.max, cleanVal))
    onApplyResult(protocol.metric_key, clamped)
    onCancel()
  }

  const snapshot = getGuidedTestClockSnapshot(state, nowMs)
  const spec = getFitnessTestMetricSpec(protocol.metric_key)
  const vibrationSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

  const displayClock =
    state.status === 'preparing'
      ? String(snapshot.prep_remaining_sec)
      : snapshot.remaining_sec !== null
        ? formatClockMmSs(snapshot.remaining_sec)
        : formatTenthsClock(snapshot.elapsed_sec)

  const gpsBadgeClass =
    state.gps.accuracy_status === 'good'
      ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200'
      : state.gps.accuracy_status === 'marginal'
        ? 'border-amber-400/60 bg-amber-950/50 text-amber-200'
        : state.gps.accuracy_status === 'poor'
          ? 'border-orange-500/70 bg-orange-950/60 text-orange-200'
          : 'border-sky-500/50 bg-sky-950/40 text-sky-200'

  return (
    <section
      aria-label={`Ejecución guiada en vivo: ${protocol.title}`}
      className="space-y-4 rounded-2xl border-2 border-amber-400/75 bg-neutral-900 p-4 shadow-xl sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            Modo guiado en vivo (100 % offline)
          </span>
          <h3 className="text-lg font-black text-neutral-50">{protocol.title}</h3>
          <p className="mt-0.5 text-xs text-neutral-300">{protocol.instruction}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            void controllerRef.current?.releaseWakeLock()
            onCancel()
          }}
          className="min-h-10 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:border-amber-400"
        >
          Volver al formulario
        </button>
      </div>

      {/* Controles sensoriales coherentes con HuntTimerOverlay (Sonido / Voz / Vibración) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={prefs.sound_enabled}
          onClick={() => {
            unlockOutdoorAudio()
            const nextPrefs = {
              ...prefsRef.current,
              sound_enabled: !prefsRef.current.sound_enabled,
            }
            prefsRef.current = nextPrefs
            setPrefs(nextPrefs)
          }}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
            prefs.sound_enabled
              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
              : 'border-neutral-800 bg-neutral-950 text-neutral-400'
          }`}
        >
          {prefs.sound_enabled ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Sonido
        </button>

        {vibrationSupported && (
          <button
            type="button"
            aria-pressed={prefs.vibration_enabled}
            onClick={() => {
              const nextPrefs = {
                ...prefsRef.current,
                vibration_enabled: !prefsRef.current.vibration_enabled,
              }
              prefsRef.current = nextPrefs
              setPrefs(nextPrefs)
            }}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
              prefs.vibration_enabled
                ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                : 'border-neutral-800 bg-neutral-950 text-neutral-400'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Vibración
          </button>
        )}

        <button
          type="button"
          disabled={!voiceSupported}
          aria-label={
            voiceSupported
              ? 'Activar o desactivar voz local offline'
              : 'Voz local en español no disponible en este dispositivo'
          }
          aria-pressed={voiceSupported && prefs.voice_enabled}
          title={
            voiceSupported
              ? 'Voz local offline'
              : 'Sin voz española local offline'
          }
          onClick={() => {
            if (!voiceSupported) {
              return
            }
            const nextEnabled = !prefsRef.current.voice_enabled
            if (nextEnabled) {
              controllerRef.current?.warmupVoice()
            }
            const nextPrefs = {
              ...prefsRef.current,
              voice_enabled: nextEnabled,
            }
            prefsRef.current = nextPrefs
            setPrefs(nextPrefs)
          }}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
            voiceSupported && prefs.voice_enabled
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-neutral-800 bg-neutral-950 text-neutral-400'
          }`}
        >
          {voiceSupported && prefs.voice_enabled ? (
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <MessageSquareOff className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Voz local
        </button>
      </div>

      {/* Selector de fuente GPS local vs Cronómetro manual en pruebas de carrera */}
      {protocol.supports_gps && (
        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Modo de medición de distancia">
              <button
                type="button"
                disabled={!gpsHardwareAvailable || state.status !== 'ready'}
                aria-pressed={state.gps.enabled}
                onClick={() => handleToggleGpsMode(true)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold disabled:opacity-45 ${
                  state.gps.enabled
                    ? 'border-emerald-400 bg-emerald-400 text-neutral-950'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-200'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                GPS local asistido
              </button>
              <button
                type="button"
                aria-pressed={!state.gps.enabled}
                onClick={() => handleToggleGpsMode(false)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold ${
                  !state.gps.enabled
                    ? 'border-amber-400 bg-amber-400 text-neutral-950'
                    : 'border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-amber-400'
                }`}
              >
                <MapPinOff className="h-3.5 w-3.5" aria-hidden="true" />
                Cronómetro manual
              </button>
            </div>

            {state.gps.enabled && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${gpsBadgeClass}`}
              >
                {state.gps.latest_accuracy_m !== null
                  ? `GPS ±${state.gps.latest_accuracy_m} m (máx. ${protocol.max_gps_accuracy_m} m)`
                  : 'Esperando señal GPS local...'}
              </span>
            )}
          </div>

          {(gpsErrorMsg || state.gps.warning) && (
            <p role="status" className="text-[11px] font-semibold text-amber-200">
              {gpsErrorMsg ?? state.gps.warning}
            </p>
          )}
        </div>
      )}

      {/* Reloj de alto contraste al aire libre */}
      <div className="relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-neutral-800 bg-neutral-950 px-4 py-6 text-center">
        {flashBanner && (
          <span
            role="status"
            className="rounded-full border border-amber-400 bg-amber-400 px-4 py-1 text-xs font-black uppercase tracking-wider text-neutral-950"
          >
            {flashBanner}
          </span>
        )}

        <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
          {state.status === 'ready'
            ? 'Listo para empezar'
            : state.status === 'preparing'
              ? 'Cuenta atrás de salida'
              : state.status === 'running'
                ? 'En ejecución'
                : 'Prueba finalizada'}
        </span>

        <div
          className={`font-mono text-5xl font-black tabular-nums tracking-tight sm:text-6xl ${
            state.status === 'preparing'
              ? 'text-amber-300'
              : state.status === 'completed'
                ? 'text-emerald-300'
                : 'text-neutral-50'
          }`}
        >
          {displayClock}
        </div>

        {protocol.supports_gps && state.gps.enabled && (
          <div className="text-sm font-black text-sky-300">
            Distancia GPS: {state.gps.distance_m.toFixed(1)} m
            {protocol.target_distance_m !== null
              ? ` / ${protocol.target_distance_m} m`
              : ''}
          </div>
        )}

        {(protocol.target_duration_sec !== null ||
          (protocol.target_distance_m !== null && state.gps.enabled)) && (
          <div className="mt-1 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-neutral-800">
            <div
              style={{ width: `${snapshot.progress_pct}%` }}
              className="h-full bg-amber-400 transition-all"
            />
          </div>
        )}
      </div>

      {/* Controles según estado */}
      {state.status === 'ready' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleStart(false)}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-black text-neutral-950 hover:bg-emerald-300"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Empezar con cuenta atrás (5 s)
          </button>
          <button
            type="button"
            onClick={() => handleStart(true)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-xs font-bold text-neutral-100 hover:border-amber-400"
          >
            Salida directa
          </button>
        </div>
      )}

      {(state.status === 'preparing' || state.status === 'running') && (
        <div className="flex flex-wrap gap-2">
          {state.status === 'running' && (
            <button
              type="button"
              onClick={handleStopManual}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-neutral-950 hover:bg-amber-300"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Parar y volcar resultado
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-xs font-bold text-neutral-200 hover:border-rose-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reiniciar
          </button>
        </div>
      )}

      {state.status === 'completed' && (
        <div className="space-y-3 rounded-xl border border-emerald-500/50 bg-emerald-950/30 p-3.5">
          {state.completion_reason && (
            <p className="text-xs font-bold text-emerald-200">
              {state.completion_reason}
            </p>
          )}

          {autoAppliedNotice && (
            <p
              role="status"
              className="flex items-center gap-1.5 text-xs text-neutral-100"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              {autoAppliedNotice}
            </p>
          )}

          {(protocol.mode === 'countdown_reps' ||
            state.result_value === null) && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 space-y-1">
                <label
                  htmlFor="guided-manual-result"
                  className="block text-xs font-bold text-neutral-100"
                >
                  {protocol.mode === 'countdown_reps'
                    ? `Repeticiones logradas (${spec.unit})`
                    : `Resultado medido (${spec.unit})`}
                </label>
                <input
                  id="guided-manual-result"
                  type="number"
                  inputMode={spec.integer_only ? 'numeric' : 'decimal'}
                  min={spec.min}
                  max={spec.max}
                  step={spec.integer_only ? 1 : 0.01}
                  value={manualValueInput}
                  onChange={(e) => setManualValueInput(e.target.value)}
                  placeholder={`Entre ${spec.min} y ${spec.max}`}
                  className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleConfirmManualInput}
                disabled={manualValueInput.trim().length === 0}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-neutral-950 hover:bg-emerald-300 disabled:opacity-45"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Volcar al formulario
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {state.result_value !== null && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-neutral-950 hover:bg-emerald-300"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Aceptar y volver al formulario
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2 text-xs font-bold text-neutral-200 hover:border-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Repetir prueba
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
