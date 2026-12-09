import {
  Activity,
  Award,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  MapPin,
  Play,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import {
  countRecordedFitnessMetrics,
  createEmptyFitnessTestMetrics,
  FITNESS_TEST_METRIC_SPECS,
  formatFitnessMetricValue,
  isValidFitnessTestEntry,
  MAX_FITNESS_TEST_NOTES_LENGTH,
  normalizeFitnessTestEntry,
  type FitnessTestEntry,
  type FitnessTestEvaluation,
  type FitnessTestMetricKey,
  type FitnessTier,
} from '../engine/fitnessTest'
import {
  getGuidedTestProtocol,
  type GuidedTestProtocol,
} from '../engine/fitnessTestRunner'
import { toCalendarDayInTimeZone } from '../engine/timeZoneDay'
import { generateFitnessTestId } from '../utils/calibrationPreferencesStorage'
import { FitnessTestLiveRunner } from './FitnessTestLiveRunner'

export interface FitnessTestModalProps {
  evaluation: FitnessTestEvaluation
  tests: readonly FitnessTestEntry[]
  timeZone: string
  onSaveTest: (entry: FitnessTestEntry) => void
  onDeleteTest: (testId: string) => void
  onClose: () => void
}

export interface FitnessTestSummarySectionProps {
  evaluation: FitnessTestEvaluation
  timeZone: string
  onOpenModal: () => void
}

const FITNESS_TIER_LABELS: Readonly<Record<FitnessTier, string>> = {
  base: 'Base inicial',
  intermedio: 'Intermedio',
  solido: 'Sólido',
  atleta: 'Alto rendimiento',
}

function getVerdictBadge(verdict: FitnessTestEvaluation['verdict']): {
  label: string
  classes: string
} {
  switch (verdict) {
    case 'improving':
      return {
        label: 'Mejora real',
        classes: 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200',
      }
    case 'declining':
      return {
        label: 'Retroceso',
        classes: 'border-orange-400/75 bg-orange-500/20 text-orange-200',
      }
    case 'steady':
      return {
        label: 'Mantenido',
        classes: 'border-sky-400/70 bg-sky-500/20 text-sky-200',
      }
    case 'baseline_only':
      return {
        label: 'Base registrada',
        classes: 'border-amber-400/70 bg-amber-500/20 text-amber-200',
      }
    case 'no_tests':
    default:
      return {
        label: 'Sin test',
        classes: 'border-neutral-700 bg-neutral-950 text-neutral-300',
      }
  }
}

function parseOptionalNumber(raw: string): number | null | 'invalid' {
  const trimmed = raw.trim().replace(',', '.')
  if (trimmed.length === 0) {
    return null
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return 'invalid'
  }
  return num
}

function formatTestDate(iso: string, timeZone: string): string {
  return toCalendarDayInTimeZone(iso, timeZone) ?? iso.slice(0, 10)
}

export function FitnessTestSummarySection({
  evaluation,
  timeZone,
  onOpenModal,
}: FitnessTestSummarySectionProps) {
  const verdictMeta = getVerdictBadge(evaluation.verdict)

  return (
    <section
      aria-label="Test de estado físico y rendimiento"
      className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Timer className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h3 className="text-base font-black text-neutral-50">
              Test de estado físico y rendimiento
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${verdictMeta.classes}`}
            >
              {verdictMeta.label}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-neutral-300">
            {evaluation.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-amber-400 bg-amber-400/15 px-3.5 py-2 text-xs font-black text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
        >
          <Timer className="h-4 w-4" aria-hidden="true" />
          {evaluation.total_tests > 0
            ? 'Registrar nuevo test'
            : 'Hacer test de estado físico'}
        </button>
      </div>

      {evaluation.latest_test && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
              <span className="block text-[11px] font-semibold text-neutral-400">
                Índice físico global
              </span>
              <strong className="mt-0.5 block text-xl font-black text-amber-300">
                {evaluation.latest_scores.composite_score ?? '—'}
                <span className="text-xs font-bold text-neutral-400">/100</span>
              </strong>
              <span className="text-[11px] text-neutral-400">
                {evaluation.latest_scores.tier
                  ? FITNESS_TIER_LABELS[evaluation.latest_scores.tier]
                  : 'Parcial'}{' '}
                · {formatTestDate(evaluation.latest_test.date, timeZone)}
              </span>
            </div>

            <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400">
                <Dumbbell className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                Fuerza · Pierna · Core
              </span>
              <strong className="mt-0.5 block text-lg font-black text-neutral-50">
                {evaluation.latest_scores.strength_score !== null
                  ? `${evaluation.latest_scores.strength_score}/100`
                  : '—'}
              </strong>
              <span className="block text-[11px] text-neutral-400">
                {[
                  evaluation.latest_test.metrics.pushups_60s !== null
                    ? `${evaluation.latest_test.metrics.pushups_60s} flex.`
                    : null,
                  evaluation.latest_test.metrics.squats_60s !== null
                    ? `${evaluation.latest_test.metrics.squats_60s} sent.`
                    : null,
                  evaluation.latest_test.metrics.plank_sec !== null
                    ? `plancha ${formatFitnessMetricValue('plank_sec', evaluation.latest_test.metrics.plank_sec)}`
                    : null,
                ]
                  .filter((v): v is string => v !== null)
                  .join(' · ') || 'Sin marcas de fuerza'}
              </span>
            </div>

            <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400">
                <Zap className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                Velocidad / Potencia
              </span>
              <strong className="mt-0.5 block text-lg font-black text-neutral-50">
                {evaluation.latest_scores.speed_power_score !== null
                  ? `${evaluation.latest_scores.speed_power_score}/100`
                  : '—'}
              </strong>
              <span className="text-[11px] text-neutral-400">
                {evaluation.latest_test.metrics.sprint_50m_sec !== null
                  ? `50 m en ${formatFitnessMetricValue('sprint_50m_sec', evaluation.latest_test.metrics.sprint_50m_sec)}`
                  : 'Sin marca 50 m'}
              </span>
            </div>

            <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400">
                <HeartPulse className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Cardio
              </span>
              <strong className="mt-0.5 block text-lg font-black text-neutral-50">
                {evaluation.latest_scores.cardio_score !== null
                  ? `${evaluation.latest_scores.cardio_score}/100`
                  : '—'}
              </strong>
              <span className="text-[11px] text-neutral-400">
                {evaluation.latest_test.metrics.run_1km_sec !== null
                  ? `1 km en ${formatFitnessMetricValue('run_1km_sec', evaluation.latest_test.metrics.run_1km_sec)}`
                  : evaluation.latest_test.metrics.run_6min_meters !== null
                    ? `${evaluation.latest_test.metrics.run_6min_meters} m en 6 min`
                    : evaluation.latest_test.metrics.run_12min_meters !== null
                      ? `${evaluation.latest_test.metrics.run_12min_meters} m en 12 min`
                      : 'Sin marca cardio'}
              </span>
            </div>
          </div>

          {evaluation.metric_deltas.length > 0 && evaluation.previous_test && (
            <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-neutral-200">
                  Comparativa frente al test anterior (
                  {formatTestDate(evaluation.previous_test.date, timeZone)})
                </span>
                {evaluation.composite_delta !== null && (
                  <span
                    className={`font-black ${
                      evaluation.composite_delta > 0
                        ? 'text-emerald-300'
                        : evaluation.composite_delta < 0
                          ? 'text-orange-300'
                          : 'text-sky-300'
                    }`}
                  >
                    {evaluation.composite_delta > 0
                      ? `+${evaluation.composite_delta}`
                      : evaluation.composite_delta}{' '}
                    pts globales
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {evaluation.metric_deltas.map((delta) => (
                  <div
                    key={delta.key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2"
                  >
                    <div>
                      <span className="block text-[11px] font-semibold text-neutral-400">
                        {delta.label}
                      </span>
                      <span className="text-xs font-bold text-neutral-100">
                        {delta.previous_formatted} → {delta.latest_formatted}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black ${
                        delta.tone === 'improved'
                          ? 'bg-emerald-950/70 text-emerald-300'
                          : delta.tone === 'declined'
                            ? 'bg-orange-950/70 text-orange-300'
                            : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {delta.tone === 'improved' && (
                        <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      )}
                      {delta.tone === 'declined' && (
                        <TrendingDown className="h-3 w-3" aria-hidden="true" />
                      )}
                      {delta.delta_formatted}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {evaluation.calibration_impact.summary && (
            <p className="rounded-xl border border-neutral-800 bg-neutral-950/80 px-3.5 py-2 text-xs text-neutral-300">
              <strong className="text-amber-300">Impacto en sesiones:</strong>{' '}
              {evaluation.calibration_impact.summary}
            </p>
          )}
        </>
      )}
    </section>
  )
}

export function FitnessTestModal({
  evaluation,
  tests,
  timeZone,
  onSaveTest,
  onDeleteTest,
  onClose,
}: FitnessTestModalProps) {
  const titleId = useId()
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  const [pushups60s, setPushups60s] = useState('')
  const [pullupsMax, setPullupsMax] = useState('')
  const [squats60s, setSquats60s] = useState('')
  const [lunges60s, setLunges60s] = useState('')
  const [plankSec, setPlankSec] = useState('')
  const [coreReps60s, setCoreReps60s] = useState('')
  const [sprint50m, setSprint50m] = useState('')
  const [sprint100m, setSprint100m] = useState('')
  const [broadJumpCm, setBroadJumpCm] = useState('')
  const [verticalJumpCm, setVerticalJumpCm] = useState('')
  const [run1kmMin, setRun1kmMin] = useState('')
  const [run1kmSec, setRun1kmSec] = useState('')
  const [run6minM, setRun6minM] = useState('')
  const [run12minM, setRun12minM] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [activeGuidedProtocol, setActiveGuidedProtocol] =
    useState<GuidedTestProtocol | null>(null)

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [onClose])

  const openGuidedForMetric = (key: FitnessTestMetricKey) => {
    const protocol = getGuidedTestProtocol(key)
    if (protocol) {
      setFormError(null)
      setActiveGuidedProtocol(protocol)
    }
  }

  const handleApplyGuidedResult = (key: FitnessTestMetricKey, value: number) => {
    switch (key) {
      case 'pushups_60s':
        setPushups60s(String(Math.round(value)))
        break
      case 'squats_60s':
        setSquats60s(String(Math.round(value)))
        break
      case 'lunges_60s':
        setLunges60s(String(Math.round(value)))
        break
      case 'plank_sec':
        setPlankSec(String(Math.round(value)))
        break
      case 'core_reps_60s':
        setCoreReps60s(String(Math.round(value)))
        break
      case 'sprint_50m_sec':
        setSprint50m(String(value))
        break
      case 'sprint_100m_sec':
        setSprint100m(String(value))
        break
      case 'run_1km_sec': {
        const rounded = Math.round(value)
        setRun1kmMin(String(Math.floor(rounded / 60)))
        setRun1kmSec(String(rounded % 60))
        break
      }
      case 'run_6min_meters':
        setRun6minM(String(Math.round(value)))
        break
      case 'run_12min_meters':
        setRun12minM(String(Math.round(value)))
        break
      default:
        break
    }
    setSavedNotice(
      `Marca volcada desde modo guiado (${formatFitnessMetricValue(key, value)}). Puedes ajustarla manualmente antes de guardar.`,
    )
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setSavedNotice(null)

    const metrics = createEmptyFitnessTestMetrics()

    const fieldPairs: readonly [FitnessTestMetricKey, string, string][] = [
      ['pushups_60s', pushups60s, 'Flexiones en 60 s'],
      ['pullups_max', pullupsMax, 'Dominadas máximas'],
      ['squats_60s', squats60s, 'Sentadillas en 60 s'],
      ['lunges_60s', lunges60s, 'Zancadas en 60 s'],
      ['plank_sec', plankSec, 'Plancha abdominal (s)'],
      ['core_reps_60s', coreReps60s, 'Abdomen / Core en 60 s'],
      ['sprint_50m_sec', sprint50m, 'Sprint 50 m (s)'],
      ['sprint_100m_sec', sprint100m, 'Sprint 100 m (s)'],
      ['broad_jump_cm', broadJumpCm, 'Salto horizontal (cm)'],
      ['vertical_jump_cm', verticalJumpCm, 'Salto vertical (cm)'],
      ['run_6min_meters', run6minM, 'Distancia en 6 min (m)'],
      ['run_12min_meters', run12minM, 'Distancia en 12 min (m)'],
    ]

    for (const [key, raw, label] of fieldPairs) {
      const parsed = parseOptionalNumber(raw)
      if (parsed === 'invalid') {
        setFormError(`Introduce un número válido en "${label}".`)
        return
      }
      if (parsed !== null) {
        const spec = FITNESS_TEST_METRIC_SPECS.find((s) => s.key === key)!
        const value = spec.integer_only ? Math.round(parsed) : parsed
        if (value < spec.min || value > spec.max) {
          setFormError(
            `"${label}" debe estar entre ${spec.min} y ${spec.max} ${spec.unit}.`,
          )
          return
        }
        metrics[key] = value
      }
    }

    const minTrim = run1kmMin.trim()
    const secTrim = run1kmSec.trim()
    if (minTrim.length > 0 || secTrim.length > 0) {
      const mins = minTrim.length > 0 ? Number(minTrim) : 0
      const secs = secTrim.length > 0 ? Number(secTrim) : 0
      if (
        !Number.isInteger(mins) ||
        !Number.isInteger(secs) ||
        mins < 0 ||
        secs < 0 ||
        secs > 59
      ) {
        setFormError(
          'Tiempo en 1 km inválido: usa minutos enteros y segundos entre 0 y 59.',
        )
        return
      }
      const total1kmSec = mins * 60 + secs
      if (total1kmSec < 150 || total1kmSec > 900) {
        setFormError(
          'El tiempo de 1 km debe estar entre 2:30 (150 s) y 15:00 (900 s).',
        )
        return
      }
      metrics.run_1km_sec = total1kmSec
    }

    if (countRecordedFitnessMetrics(metrics) === 0) {
      setFormError(
        'Registra al menos una prueba (fuerza, pierna, core, velocidad o cardio) o lánzala en modo guiado.',
      )
      return
    }

    const entry: FitnessTestEntry = normalizeFitnessTestEntry({
      id: generateFitnessTestId(),
      date: new Date().toISOString(),
      metrics,
      notes: notes.trim() || null,
    })

    if (!isValidFitnessTestEntry(entry)) {
      setFormError(
        'Revisa los valores introducidos: algún campo supera los rangos fisiológicos válidos.',
      )
      return
    }

    onSaveTest(entry)
    setPushups60s('')
    setPullupsMax('')
    setSquats60s('')
    setLunges60s('')
    setPlankSec('')
    setCoreReps60s('')
    setSprint50m('')
    setSprint100m('')
    setBroadJumpCm('')
    setVerticalJumpCm('')
    setRun1kmMin('')
    setRun1kmSec('')
    setRun6minM('')
    setRun12minM('')
    setNotes('')
    setSavedNotice(
      'Test guardado localmente. La calibración de dureza y la comparativa ya se han actualizado.',
    )
  }

  const verdictMeta = getVerdictBadge(evaluation.verdict)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border-2 border-neutral-700 bg-neutral-950 text-neutral-100 shadow-2xl sm:rounded-3xl"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-neutral-800 bg-neutral-900 px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-950/50 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                100 % offline · Guiado + GPS local
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verdictMeta.classes}`}
              >
                {verdictMeta.label}
              </span>
            </div>
            <h2
              id={titleId}
              className="text-xl font-black tracking-tight text-neutral-50"
            >
              Test de Estado Físico y Rendimiento
            </h2>
            <p className="text-xs text-neutral-400">
              Ejecuta cada prueba en vivo con señales sonoras/vibración (y GPS
              local en carrera) o introduce tus marcas manualmente para calibrar
              las sesiones.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar test de estado físico"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-amber-400 hover:text-amber-300"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {savedNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* Modo guiado en vivo (cuando el usuario inicia una prueba cronometrada o con GPS) */}
          {activeGuidedProtocol && (
            <FitnessTestLiveRunner
              key={activeGuidedProtocol.metric_key}
              protocol={activeGuidedProtocol}
              onApplyResult={handleApplyGuidedResult}
              onCancel={() => setActiveGuidedProtocol(null)}
            />
          )}

          {/* Comparativa frente al test anterior */}
          {!activeGuidedProtocol && evaluation.latest_test && (
            <section
              aria-label="Comparativa actual de tests físicos"
              className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity
                    className="h-4 w-4 text-amber-400"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-black text-neutral-50">
                    {evaluation.headline}
                  </h3>
                </div>
                {evaluation.latest_scores.composite_score !== null && (
                  <span className="font-black text-amber-300">
                    Índice {evaluation.latest_scores.composite_score}/100
                  </span>
                )}
              </div>

              <p className="text-neutral-300">{evaluation.summary}</p>

              {evaluation.metric_deltas.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {evaluation.metric_deltas.map((delta) => (
                    <div
                      key={delta.key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2"
                    >
                      <div>
                        <span className="block text-[11px] text-neutral-400">
                          {delta.label}
                        </span>
                        <strong className="text-neutral-100">
                          {delta.previous_formatted} → {delta.latest_formatted}
                        </strong>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                          delta.tone === 'improved'
                            ? 'bg-emerald-950/70 text-emerald-300'
                            : delta.tone === 'declined'
                              ? 'bg-orange-950/70 text-orange-300'
                              : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {delta.delta_formatted}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {evaluation.calibration_impact.summary && (
                <p className="text-[11px] text-amber-200">
                  {evaluation.calibration_impact.summary}
                </p>
              )}
            </section>
          )}

          {/* Formulario de nuevo test con lanzadores de modo guiado y GPS */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Fuerza y resistencia muscular (Tren superior + Pierna + Abdomen/Core) */}
            <fieldset className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
              <legend className="flex items-center gap-1.5 px-1 text-xs font-black uppercase tracking-wider text-amber-300">
                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                1. Fuerza: Tren superior, Pierna y Abdomen / Core
              </legend>

              {/* Tren superior */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-pushups-60s"
                      className="text-xs font-bold text-neutral-100"
                    >
                      Flexiones en 60 s <span className="text-amber-300">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('pushups_60s')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
                    >
                      <Play className="h-2.5 w-2.5" aria-hidden="true" />
                      Guiado 60 s
                    </button>
                  </div>
                  <input
                    id="ft-pushups-60s"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={150}
                    step={1}
                    value={pushups60s}
                    onChange={(e) => setPushups60s(e.target.value)}
                    placeholder="Ej. 32"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ft-pullups-max"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Dominadas estrictas máx. (opc.)
                  </label>
                  <input
                    id="ft-pullups-max"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={60}
                    step={1}
                    value={pullupsMax}
                    onChange={(e) => setPullupsMax(e.target.value)}
                    placeholder="Ej. 8"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Pierna */}
              <div className="grid grid-cols-1 gap-3 border-t border-neutral-800/80 pt-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-squats-60s"
                      className="text-xs font-bold text-neutral-100"
                    >
                      Sentadillas en 60 s (Pierna){' '}
                      <span className="text-amber-300">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('squats_60s')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
                    >
                      <Play className="h-2.5 w-2.5" aria-hidden="true" />
                      Guiado 60 s
                    </button>
                  </div>
                  <input
                    id="ft-squats-60s"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={150}
                    step={1}
                    value={squats60s}
                    onChange={(e) => setSquats60s(e.target.value)}
                    placeholder="Ej. 45"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-lunges-60s"
                      className="text-xs font-semibold text-neutral-200"
                    >
                      Zancadas alternas 60 s (Pierna, opc.)
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('lunges_60s')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
                    >
                      <Play className="h-2.5 w-2.5" aria-hidden="true" />
                      Guiado 60 s
                    </button>
                  </div>
                  <input
                    id="ft-lunges-60s"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={140}
                    step={1}
                    value={lunges60s}
                    onChange={(e) => setLunges60s(e.target.value)}
                    placeholder="Ej. 36"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Abdomen / Core */}
              <div className="grid grid-cols-1 gap-3 border-t border-neutral-800/80 pt-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-plank-sec"
                      className="text-xs font-bold text-neutral-100"
                    >
                      Plancha abdominal (s, Core){' '}
                      <span className="text-amber-300">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('plank_sec')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
                    >
                      <Timer className="h-2.5 w-2.5" aria-hidden="true" />
                      Crono vivo
                    </button>
                  </div>
                  <input
                    id="ft-plank-sec"
                    type="number"
                    inputMode="numeric"
                    min={5}
                    max={600}
                    step={1}
                    value={plankSec}
                    onChange={(e) => setPlankSec(e.target.value)}
                    placeholder="Ej. 90"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-core-reps-60s"
                      className="text-xs font-semibold text-neutral-200"
                    >
                      Abdomen / Core en 60 s (opc.)
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('core_reps_60s')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-neutral-950"
                    >
                      <Play className="h-2.5 w-2.5" aria-hidden="true" />
                      Guiado 60 s
                    </button>
                  </div>
                  <input
                    id="ft-core-reps-60s"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={150}
                    step={1}
                    value={coreReps60s}
                    onChange={(e) => setCoreReps60s(e.target.value)}
                    placeholder="Ej. 40"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* 2. Velocidad y potencia */}
            <fieldset className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
              <legend className="flex items-center gap-1.5 px-1 text-xs font-black uppercase tracking-wider text-sky-300">
                <Zap className="h-4 w-4" aria-hidden="true" />
                2. Velocidad y potencia (GPS local o cronómetro)
              </legend>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-sprint-50m"
                      className="text-xs font-bold text-neutral-100"
                    >
                      Tiempo 50 m (s) <span className="text-sky-300">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('sprint_50m_sec')}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-950/40 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-400 hover:text-neutral-950"
                    >
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      GPS / Crono
                    </button>
                  </div>
                  <input
                    id="ft-sprint-50m"
                    type="number"
                    inputMode="decimal"
                    min={5}
                    max={25}
                    step={0.01}
                    value={sprint50m}
                    onChange={(e) => setSprint50m(e.target.value)}
                    placeholder="Ej. 7.8"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-sprint-100m"
                      className="text-xs font-semibold text-neutral-200"
                    >
                      Sprint 100 m (s, opc.)
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('sprint_100m_sec')}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-950/40 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-400 hover:text-neutral-950"
                    >
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      GPS / Crono
                    </button>
                  </div>
                  <input
                    id="ft-sprint-100m"
                    type="number"
                    inputMode="decimal"
                    min={9.5}
                    max={45}
                    step={0.01}
                    value={sprint100m}
                    onChange={(e) => setSprint100m(e.target.value)}
                    placeholder="Ej. 14.9"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ft-broad-jump"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Salto horizontal (cm, opc.)
                  </label>
                  <input
                    id="ft-broad-jump"
                    type="number"
                    inputMode="numeric"
                    min={50}
                    max={360}
                    step={1}
                    value={broadJumpCm}
                    onChange={(e) => setBroadJumpCm(e.target.value)}
                    placeholder="Ej. 210"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ft-vertical-jump"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Salto vertical (cm, opc.)
                  </label>
                  <input
                    id="ft-vertical-jump"
                    type="number"
                    inputMode="numeric"
                    min={10}
                    max={120}
                    step={1}
                    value={verticalJumpCm}
                    onChange={(e) => setVerticalJumpCm(e.target.value)}
                    placeholder="Ej. 48"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* 3. Cardio y capacidad aeróbica */}
            <fieldset className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
              <legend className="flex items-center gap-1.5 px-1 text-xs font-black uppercase tracking-wider text-emerald-300">
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
                3. Cardio y distancia (GPS local o cronómetro)
              </legend>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-100">
                      Tiempo 1 km <span className="text-emerald-300">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('run_1km_sec')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200 hover:bg-emerald-400 hover:text-neutral-950"
                    >
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      GPS / Crono
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      id="ft-1km-min"
                      aria-label="Minutos en 1 km"
                      type="number"
                      inputMode="numeric"
                      min={2}
                      max={15}
                      step={1}
                      value={run1kmMin}
                      onChange={(e) => setRun1kmMin(e.target.value)}
                      placeholder="Min (4)"
                      className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                    />
                    <input
                      id="ft-1km-sec"
                      aria-label="Segundos en 1 km"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={59}
                      step={1}
                      value={run1kmSec}
                      onChange={(e) => setRun1kmSec(e.target.value)}
                      placeholder="Seg (45)"
                      className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-run-6min"
                      className="text-xs font-semibold text-neutral-200"
                    >
                      6 min (m, opc.)
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('run_6min_meters')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200 hover:bg-emerald-400 hover:text-neutral-950"
                    >
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      GPS 6 min
                    </button>
                  </div>
                  <input
                    id="ft-run-6min"
                    type="number"
                    inputMode="numeric"
                    min={300}
                    max={2200}
                    step={10}
                    value={run6minM}
                    onChange={(e) => setRun6minM(e.target.value)}
                    placeholder="Ej. 1350"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ft-run-12min"
                      className="text-xs font-semibold text-neutral-200"
                    >
                      12 min (m, opc.)
                    </label>
                    <button
                      type="button"
                      onClick={() => openGuidedForMetric('run_12min_meters')}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200 hover:bg-emerald-400 hover:text-neutral-950"
                    >
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      GPS 12 min
                    </button>
                  </div>
                  <input
                    id="ft-run-12min"
                    type="number"
                    inputMode="numeric"
                    min={600}
                    max={4500}
                    step={10}
                    value={run12minM}
                    onChange={(e) => setRun12minM(e.target.value)}
                    placeholder="Ej. 2550"
                    className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            <div className="space-y-1">
              <label
                htmlFor="ft-notes"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-400"
              >
                Notas del test (opcional)
              </label>
              <input
                id="ft-notes"
                type="text"
                maxLength={MAX_FITNESS_TEST_NOTES_LENGTH}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Parque llano, señal GPS buena, tras 48 h de descanso..."
                className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3.5 py-2 text-xs font-bold text-rose-200"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-neutral-950 hover:bg-amber-300"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Guardar test y calibrar dureza
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-xs font-bold text-neutral-200 hover:border-neutral-500"
              >
                Cerrar
              </button>
            </div>
          </form>

          {/* Historial de tests */}
          {tests.length > 0 && (
            <section className="space-y-2 border-t border-neutral-800 pt-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-neutral-400">
                Historial de tests ({tests.length})
              </h3>
              <ul className="space-y-2">
                {tests.slice(0, 6).map((entry) => {
                  const chips = FITNESS_TEST_METRIC_SPECS.filter(
                    (spec) => entry.metrics[spec.key] !== null,
                  ).map((spec) => ({
                    key: spec.key,
                    text: `${spec.short_label}: ${formatFitnessMetricValue(spec.key, entry.metrics[spec.key]!)}`,
                  }))

                  return (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-xs"
                    >
                      <div className="space-y-1.5">
                        <span className="block font-bold text-neutral-200">
                          {formatTestDate(entry.date, timeZone)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map((chip) => (
                            <span
                              key={chip.key}
                              className="rounded-md border border-neutral-700 bg-neutral-950 px-2 py-0.5 text-[11px] font-semibold text-neutral-200"
                            >
                              {chip.text}
                            </span>
                          ))}
                        </div>
                        {entry.notes && (
                          <p className="text-[11px] text-neutral-400">
                            {entry.notes}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteTest(entry.id)}
                        aria-label={`Eliminar test del ${formatTestDate(entry.date, timeZone)}`}
                        className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-rose-500/60 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
