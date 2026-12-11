import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Dumbbell,
  ExternalLink,
  ShieldAlert,
  Wind,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { getExerciseExecutionGuide } from '../data/exerciseGuides'
import { getExerciseById } from '../data/exercises'
import { BODY_ZONES, type BodyZone, type Exercise } from '../types/domain'
import { ExerciseVisualGuide } from './ExerciseVisualGuide'
import {
  BODY_ZONE_LABELS,
  buildFreeleticsSearchUrl,
  EQUIPMENT_LABELS,
  EXERCISE_ORIGIN_BADGE_CLASSES,
  EXERCISE_ORIGIN_LABELS,
  MOVEMENT_PATTERN_LABELS,
  SESSION_PHASE_LABELS,
  STOPPING_CRITERION_LABELS,
  TRAINING_LEVEL_LABELS,
  ZONE_IMPACT_CLASSES,
  ZONE_IMPACT_LABELS,
} from './libraryMeta'

interface ExerciseDetailModalProps {
  exercise: Exercise
  previousExerciseName: string | null
  onClose: () => void
  onNavigateToExercise: (target: Exercise) => void
  onNavigateBack: () => void
}

export function ExerciseDetailModal({
  exercise,
  previousExerciseName,
  onClose,
  onNavigateToExercise,
  onNavigateBack,
}: ExerciseDetailModalProps) {
  const titleId = useId()
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const [copyFeedback, setCopyFeedback] = useState<{
    exerciseId: string
    status: 'copied' | 'fallback'
  } | null>(null)
  const copyStatus =
    copyFeedback?.exerciseId === exercise.id ? copyFeedback.status : 'idle'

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

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0
    }
  }, [exercise.id])

  const stopping = STOPPING_CRITERION_LABELS[exercise.stopping_criterion]
  const executionGuide = getExerciseExecutionGuide(exercise.id)
  const regressionExercise = exercise.regression_id
    ? getExerciseById(exercise.regression_id)
    : undefined

  const substituteEntries = Object.entries(exercise.zone_substitutes)
    .map(([zoneKey, subId]) => {
      if (!subId) return null
      const sub = getExerciseById(subId)
      if (!sub) return null
      return { zone: zoneKey as BodyZone, exercise: sub }
    })
    .filter(
      (item): item is { zone: BodyZone; exercise: Exercise } => item !== null,
    )

  const handleCopyTerm = async () => {
    if (!exercise.freeletics_term) return
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(exercise.freeletics_term)
        setCopyFeedback({ exerciseId: exercise.id, status: 'copied' })
      } else {
        setCopyFeedback({ exerciseId: exercise.id, status: 'fallback' })
      }
    } catch {
      setCopyFeedback({ exerciseId: exercise.id, status: 'fallback' })
    }
  }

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
        <div className="flex items-start justify-between gap-3 border-b border-neutral-800 bg-neutral-900 px-5 py-4">
          <div className="space-y-2">
            {previousExerciseName && (
              <button
                type="button"
                onClick={onNavigateBack}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-sm font-semibold text-amber-300 hover:border-amber-400"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Volver a {previousExerciseName}
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${EXERCISE_ORIGIN_BADGE_CLASSES[exercise.origin]}`}
              >
                {EXERCISE_ORIGIN_LABELS[exercise.origin]}
              </span>
              <span className="rounded-md bg-neutral-800 px-2.5 py-0.5 text-xs font-semibold text-neutral-200">
                {MOVEMENT_PATTERN_LABELS[exercise.primary_pattern]}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-300">
                <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                {exercise.default_duration_sec} s
              </span>
            </div>
            <h2 id={titleId} className="text-xl font-bold leading-tight text-neutral-50">
              {exercise.name}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha de ejercicio"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-amber-400 hover:text-amber-300"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5"
        >
          <ExerciseVisualGuide exercise={exercise} variant="full" />

          {executionGuide ? (
            <>
              <section className="rounded-2xl border-2 border-sky-500/40 bg-sky-950/20 p-4">
                <div className="flex items-center gap-2 text-sky-300">
                  <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold uppercase tracking-wide">
                    Posición inicial exacta
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-neutral-100">
                  {executionGuide.starting_position}
                </p>
              </section>

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-200">
                    Ejecución paso a paso
                  </h3>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    {executionGuide.execution_steps.length} pasos · Guía de precisión
                  </span>
                </div>
                <ol className="space-y-2.5">
                  {executionGuide.execution_steps.map((step, index) => (
                    <li
                      key={`${exercise.id}-guide-step-${index}`}
                      className="flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-3.5"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-black text-neutral-950">
                        {index + 1}
                      </span>
                      <div className="space-y-0.5">
                        {executionGuide.step_summaries[index] && (
                          <p className="text-xs font-bold uppercase tracking-wide text-amber-300">
                            {executionGuide.step_summaries[index]}
                          </p>
                        )}
                        <p className="text-sm leading-relaxed text-neutral-100">
                          {step}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/80 p-4">
                  <div className="flex items-center gap-2 text-sky-300">
                    <Wind className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Respiración y ritmo
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-200">
                    {executionGuide.breathing_and_tempo}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-4">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Qué debes sentir
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-100">
                    {executionGuide.target_sensation}
                  </p>
                </div>
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold uppercase tracking-wider">
                    Errores frecuentes a evitar
                  </h3>
                </div>
                <ul className="space-y-2.5">
                  {executionGuide.common_mistakes.map((mistake, index) => (
                    <li
                      key={`${exercise.id}-mistake-${index}`}
                      className="space-y-1.5 rounded-xl border border-rose-500/30 bg-rose-950/15 p-3.5"
                    >
                      <p className="text-sm font-semibold leading-snug text-rose-200">
                        Evita: {mistake.error}
                      </p>
                      <p className="flex items-start gap-1.5 text-sm leading-relaxed text-emerald-200">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-bold text-emerald-300">
                            Haz esto:
                          </strong>{' '}
                          {mistake.correction}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border-2 border-amber-500/40 bg-amber-950/20 p-4">
                <div className="flex items-center gap-2 text-amber-300">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold uppercase tracking-wide">
                    Cuándo parar · {stopping.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-100">
                  {executionGuide.stop_signal}
                </p>
              </section>

              {exercise.global_purpose && (
                <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Propósito global (cuerpo como un todo)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">
                    {exercise.global_purpose}
                  </p>
                </section>
              )}
            </>
          ) : (
            <>
              {exercise.global_purpose && (
                <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Propósito global (cuerpo como un todo)
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">
                    {exercise.global_purpose}
                  </p>
                </section>
              )}

              <section className="rounded-2xl border-2 border-amber-500/40 bg-amber-950/20 p-4">
                <div className="flex items-center gap-2 text-amber-300">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold uppercase tracking-wide">
                    Criterio de parada: {stopping.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">
                  {stopping.guidance}
                </p>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-300">
                  Ejecución paso a paso
                </h3>
                <ol className="space-y-2.5">
                  {exercise.steps.map((step, index) => (
                    <li
                      key={`${exercise.id}-step-${index}`}
                      className="flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-3.5"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-black text-neutral-950">
                        {index + 1}
                      </span>
                      <p className="text-sm leading-relaxed text-neutral-100">
                        {step}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Equipamiento requerido
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {exercise.required_equipment.map((eq) => (
                  <span
                    key={eq}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-neutral-100"
                  >
                    <Dumbbell className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    {EQUIPMENT_LABELS[eq]}
                  </span>
                ))}
              </div>
              {exercise.optional_equipment.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-sky-300">
                    Recomendado / Opcional:
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {exercise.optional_equipment.map((eq) => (
                      <span
                        key={eq}
                        className="rounded-lg border border-neutral-800 bg-neutral-950 px-2 py-0.5 text-xs text-neutral-300"
                      >
                        {EQUIPMENT_LABELS[eq]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Niveles y fases permitidas
              </h3>
              <ul className="mt-2 space-y-1 text-xs text-neutral-200">
                {exercise.allowed_levels.map((level) => (
                  <li key={level} className="font-semibold text-amber-300">
                    {TRAINING_LEVEL_LABELS[level]}
                  </li>
                ))}
              </ul>
              <ul className="mt-2.5 space-y-1 border-t border-neutral-800 pt-2 text-xs text-neutral-300">
                {exercise.allowed_phases.map((phase) => (
                  <li key={phase}>{SESSION_PHASE_LABELS[phase]}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-300">
              Demanda mecánica en las 10 zonas corporales
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BODY_ZONES.map((zone) => {
                const impact = exercise.involved_zones[zone]
                return (
                  <div
                    key={zone}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${ZONE_IMPACT_CLASSES[impact]}`}
                  >
                    <span>{BODY_ZONE_LABELS[zone]}</span>
                    <span>
                      {impact} · {ZONE_IMPACT_LABELS[impact]}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          {(regressionExercise || substituteEntries.length > 0) && (
            <section className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-300">
                Alternativas seguras y regresiones
              </h3>
              <div className="space-y-2">
                {regressionExercise && (
                  <button
                    type="button"
                    onClick={() => onNavigateToExercise(regressionExercise)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-emerald-600/50 bg-emerald-950/30 px-4 py-2.5 text-left text-sm hover:border-emerald-400"
                  >
                    <span>
                      <strong className="text-emerald-300">Regresión suave:</strong>{' '}
                      <span className="text-neutral-100">
                        {regressionExercise.name}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-emerald-300">Abrir →</span>
                  </button>
                )}

                {substituteEntries.map(({ zone, exercise: sub }) => (
                  <button
                    key={`${zone}-${sub.id}`}
                    type="button"
                    onClick={() => onNavigateToExercise(sub)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-left text-sm hover:border-amber-400"
                  >
                    <span>
                      <strong className="text-amber-300">
                        Si {BODY_ZONE_LABELS[zone]} en Naranja/Rojo:
                      </strong>{' '}
                      <span className="text-neutral-100">{sub.name}</span>
                    </span>
                    <span className="text-xs font-bold text-amber-300">Abrir →</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {exercise.freeletics_term && (
            <section className="space-y-3 rounded-2xl border border-amber-500/40 bg-neutral-900 p-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Referencia externa Freeletics (requiere conexión)
                </h3>
                <p className="mt-1 text-sm text-neutral-300">
                  Término oficial equivalente:{' '}
                  <strong className="text-neutral-50">{exercise.freeletics_term}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={buildFreeleticsSearchUrl(exercise.freeletics_term)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-neutral-950 hover:bg-amber-300"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Referencia externa (requiere conexión)
                </a>
                <button
                  type="button"
                  onClick={handleCopyTerm}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-600 bg-neutral-950 px-4 py-2 text-sm font-semibold text-neutral-100 hover:border-amber-400"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      Término copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                      Copiar término (offline)
                    </>
                  )}
                </button>
              </div>
              {copyStatus === 'fallback' && (
                <div className="rounded-xl border border-neutral-700 bg-neutral-950 p-3 text-xs text-neutral-300">
                  <p className="mb-1.5">
                    El portapapeles automático no está disponible en este contexto. Copia
                    el término manualmente:
                  </p>
                  <input
                    type="text"
                    readOnly
                    value={`Freeletics ${exercise.freeletics_term}`}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-label="Término de referencia Freeletics para copia manual"
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1.5 font-mono text-xs text-amber-200"
                  />
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
