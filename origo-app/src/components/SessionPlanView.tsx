import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Dumbbell,
  Flame,
  Gauge,
  Info,
  MapPin,
  Moon,
  Play,
  ShieldAlert,
} from 'lucide-react'
import { useState } from 'react'
import { getExerciseById } from '../data/exercises'
import type { GeneratedSessionPlan } from '../engine/workoutGenerator'
import { isGpsEligibleWorkoutBlock } from '../engine/workoutGps'
import {
  POST_SESSION_FEELINGS,
  SESSION_PHASES,
  type Exercise,
  type PostSessionFeeling,
  type RpeScale,
} from '../types/domain'
import { ExerciseVisualGuide } from './ExerciseVisualGuide'
import {
  EQUIPMENT_LABELS,
  SESSION_PHASE_LABELS,
  STOPPING_CRITERION_LABELS,
} from './libraryMeta'
import {
  formatDurationMinSec,
  MECHANICAL_VECTOR_LABELS,
  POST_SESSION_FEELING_LABELS,
  SELECTION_SOURCE_LABELS,
  TRAINING_LEVEL_FULL_META,
} from './sessionMeta'

const RPE_VALUES: readonly RpeScale[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export interface SessionSavePayload {
  post_session_feeling: PostSessionFeeling
  completed_decompression: boolean
  session_rpe: RpeScale | null
  main_event_reps: number | null
  notes: string
}

export interface SessionPlanViewProps {
  plan: GeneratedSessionPlan
  isStale: boolean
  readOnlyMode: boolean
  isSaving: boolean
  isSaved: boolean
  saveError: string | null
  onInspectExercise: (exercise: Exercise) => void
  onSaveSession: (payload: SessionSavePayload) => Promise<void>
  onStartLiveTimer?: () => void
}

export function SessionPlanView({
  plan,
  isStale,
  readOnlyMode,
  isSaving,
  isSaved,
  saveError,
  onInspectExercise,
  onSaveSession,
  onStartLiveTimer,
}: SessionPlanViewProps) {
  const isHibernation = plan.effective_level === 0

  const [feeling, setFeeling] = useState<PostSessionFeeling>(
    isHibernation ? 'steady' : 'vital_elastic',
  )
  const [completedDecompression, setCompletedDecompression] = useState(true)
  const [sessionRpe, setSessionRpe] = useState<RpeScale | null>(null)
  const [sessionNotes, setSessionNotes] = useState('')

  const levelMeta = TRAINING_LEVEL_FULL_META[plan.effective_level]
  const fatigue = plan.rhythm.cumulative_fatigue
  const optionalBreathExercise =
    plan.hibernation_guidance?.optional_breath_exercise_id
      ? getExerciseById(plan.hibernation_guidance.optional_breath_exercise_id)
      : undefined

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (readOnlyMode || isSaving || isSaved) {
      return
    }
    if (isHibernation) {
      await onSaveSession({
        post_session_feeling: feeling,
        completed_decompression: true,
        session_rpe: null,
        main_event_reps: null,
        notes: sessionNotes,
      })
      return
    }

    await onSaveSession({
      post_session_feeling: feeling,
      completed_decompression: completedDecompression,
      session_rpe: sessionRpe,
      main_event_reps: null,
      notes: sessionNotes,
    })
  }

  return (
    <section className="space-y-5 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-6">
      {isStale && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/60 bg-amber-950/40 px-4 py-3 text-xs font-semibold text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
            aria-hidden="true"
          />
          <span>
            Parámetros o historial modificados — pulsa Generar Sesión del Día
            para actualizar.
          </span>
        </div>
      )}

      <div className="space-y-3 border-b border-neutral-800 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black ${levelMeta.badgeClasses}`}
          >
            {levelMeta.shortLabel} · {levelMeta.title}
          </span>

          {plan.effective_level !== plan.recommended_level && (
            <span className="rounded-full border border-rose-500/50 bg-rose-950/50 px-2.5 py-1 text-xs font-semibold text-rose-200">
              Degradado desde {TRAINING_LEVEL_FULL_META[plan.recommended_level].shortLabel} por seguridad de cobertura
            </span>
          )}

          {plan.mechanical_vector !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-semibold text-neutral-200">
              <Compass className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              {MECHANICAL_VECTOR_LABELS[plan.mechanical_vector]}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-semibold text-neutral-200">
            <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {formatDurationMinSec(plan.estimated_duration_sec)}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-semibold text-neutral-200">
            <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Fatiga 72 h: {fatigue.score}/100
          </span>

          {plan.calibration && plan.calibration.status !== 'baseline_neutral' && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                plan.calibration.status === 'progressing'
                  ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                  : plan.calibration.status === 'deloading'
                    ? 'border-orange-500/60 bg-orange-950/40 text-orange-200'
                    : plan.calibration.status === 'retest_active'
                      ? 'border-sky-400/60 bg-sky-950/40 text-sky-200'
                      : 'border-neutral-700 bg-neutral-950 text-neutral-200'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              {plan.calibration.status === 'retest_active'
                ? `Retesteo (${plan.calibration.retest_remaining_sessions} rest.)`
                : plan.calibration.status === 'progressing'
                  ? 'Calibración progresiva'
                  : plan.calibration.status === 'deloading'
                    ? 'Descarga calibrada'
                    : 'Calibración estable'}
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-neutral-100">
          {plan.rhythm.biological_reason}
        </p>

        {!isHibernation && onStartLiveTimer && (
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={isSaved || isStale || isSaving}
              onClick={onStartLiveTimer}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-black text-neutral-950 shadow-lg transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {plan.effective_level === 3
                ? 'Iniciar Cronómetro de Caza'
                : 'Iniciar Sesión en Vivo'}
            </button>
            {isStale && (
              <span className="text-xs font-semibold text-amber-300">
                Regenera la sesión del día antes de iniciar para respetar tu
                Semáforo Corporal actual.
              </span>
            )}
          </div>
        )}

        <details className="rounded-xl border border-neutral-800 bg-neutral-950/70 px-3.5 py-2.5 text-xs text-neutral-300">
          <summary className="cursor-pointer font-bold text-neutral-200">
            Desglose de fatiga acumulada ({fatigue.score}/100) y ritmo biológico
          </summary>
          <div className="mt-2.5 space-y-2 border-t border-neutral-800 pt-2.5">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
                <span className="block text-[11px] text-neutral-400">
                  Sistémica
                </span>
                <strong className="text-sm text-neutral-100">
                  {fatigue.systemic_load}
                </strong>
              </div>
              <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
                <span className="block text-[11px] text-neutral-400">
                  Excéntrica
                </span>
                <strong className="text-sm text-neutral-100">
                  {fatigue.eccentric_impact_load}
                </strong>
              </div>
              <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
                <span className="block text-[11px] text-neutral-400">
                  Intensidad real
                </span>
                <strong className="text-sm text-neutral-100">
                  {fatigue.real_intensity_load > 0
                    ? `+${fatigue.real_intensity_load}`
                    : fatigue.real_intensity_load}
                </strong>
              </div>
              <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
                <span className="block text-[11px] text-neutral-400">
                  Recuperación
                </span>
                <strong className="text-sm text-neutral-100">
                  {fatigue.recovery_modifier > 0
                    ? `+${fatigue.recovery_modifier}`
                    : fatigue.recovery_modifier}
                </strong>
              </div>
            </div>

            {fatigue.factors.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-neutral-300">
                {fatigue.factors.map((factor, idx) => (
                  <li key={idx}>{factor}</li>
                ))}
              </ul>
            ) : (
              <p className="text-neutral-400">
                Sin factores de fatiga acumulada relevantes en las últimas 72 h.
              </p>
            )}

            {plan.calibration && (
              <div className="border-t border-neutral-800 pt-2 text-[11px] text-neutral-300">
                <strong className="text-amber-300">
                  Calibración progresiva e impactos:
                </strong>{' '}
                {plan.calibration.explanation} (Impactos 7 d:{' '}
                {plan.calibration.impact_budget.current_7d_impact_sec} s
                {plan.calibration.impact_budget.weekly_impact_ceiling_sec !==
                null
                  ? ` / techo ${plan.calibration.impact_budget.weekly_impact_ceiling_sec} s`
                  : ''}
                )
                {plan.calibration.fitness_test_summary && (
                  <span className="mt-1 block text-sky-200">
                    {plan.calibration.fitness_test_summary}
                  </span>
                )}
              </div>
            )}
          </div>
        </details>

        {!isHibernation &&
          !plan.available_equipment.includes('training_mat') &&
          plan.blocks.some((b) =>
            getExerciseById(b.exercise_id)?.optional_equipment.includes(
              'training_mat',
            ),
          ) && (
            <div className="rounded-xl border border-sky-500/40 bg-sky-950/20 p-3 text-xs text-sky-100">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                Superficie recomendada: Esterilla / Suelo técnico
              </div>
              <p className="mt-1 leading-relaxed text-neutral-200">
                Esta sesión incluye ejercicios en suelo o con apoyo de rodillas/antebrazos.
                Conviene usar una esterilla, suelo técnico o superficie blanda (césped/alfombra);
                puedes añadir &laquo;Esterilla / Suelo técnico&raquo; en tu perfil de Equipamiento.
              </p>
            </div>
          )}

        {plan.adaptations_summary.length > 0 && (
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/70 p-3 text-xs text-neutral-200">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <Info className="h-4 w-4" aria-hidden="true" />
              Adaptaciones aplicadas por el motor
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-neutral-300">
              {plan.adaptations_summary.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {isHibernation ? (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-sky-500/50 bg-sky-950/30 p-4">
            <div className="flex items-center gap-2 text-sky-200">
              <Moon className="h-5 w-5" aria-hidden="true" />
              <h3 className="text-base font-black">
                Reposo Total / Hibernación (0 min de carga)
              </h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-neutral-200">
              {plan.hibernation_guidance?.message ??
                'Hoy corresponde descanso total sin ejercicios activos.'}
            </p>
          </div>

          {optionalBreathExercise && (
            <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <ExerciseVisualGuide
                  exercise={optionalBreathExercise}
                  variant="preview"
                />
                <div className="min-w-0 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Guía opcional de respiración y descarga (fuera de bloques)
                  </span>
                  <h4 className="text-sm font-bold text-neutral-100">
                    {optionalBreathExercise.name}
                  </h4>
                  <p className="text-xs text-neutral-400">
                    Impacto 0 en las 10 zonas corporales. Úsala solo si te
                    aporta calma sin molestia alguna.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInspectExercise(optionalBreathExercise)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-xs font-bold text-amber-300 hover:border-amber-400"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Ver pasos
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {SESSION_PHASES.map((phase) => {
            const phaseItems = plan.blocks
              .map((block, index) => ({
                block,
                trace: plan.traces[index],
                index,
              }))
              .filter((item) => item.block.phase === phase)

            return (
              <div key={phase} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-300">
                    {SESSION_PHASE_LABELS[phase]}
                  </h3>
                  <span className="text-xs font-semibold text-neutral-400">
                    {phaseItems.length}{' '}
                    {phaseItems.length === 1 ? 'bloque' : 'bloques'}
                  </span>
                </div>

                <div className="space-y-3">
                  {phaseItems.map(({ block, trace, index }) => {
                    const exercise = getExerciseById(block.exercise_id)
                    const substitutedFrom = block.substituted_from_id
                      ? getExerciseById(block.substituted_from_id)
                      : undefined
                    const stopping =
                      STOPPING_CRITERION_LABELS[block.stopping_criterion]
                    const gpsEligible = isGpsEligibleWorkoutBlock(
                      block,
                      exercise,
                    )

                    return (
                      <article
                        key={`${block.exercise_id}-${index}`}
                        className="space-y-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3.5">
                            {exercise && (
                              <ExerciseVisualGuide
                                exercise={exercise}
                                variant="preview"
                              />
                            )}

                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-md bg-neutral-800 px-2 py-0.5 text-[11px] font-bold text-neutral-200">
                                  {trace.slot_label}
                                </span>
                                <span className="rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-400">
                                  {SELECTION_SOURCE_LABELS[trace.selection_source]}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                                  <Clock
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  {formatDurationMinSec(
                                    block.planned_duration_sec,
                                  )}
                                </span>
                                {gpsEligible && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/50 bg-sky-950/40 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                                    <MapPin
                                      className="h-3 w-3 shrink-0"
                                      aria-hidden="true"
                                    />
                                    GPS local
                                  </span>
                                )}
                              </div>

                              <h4 className="text-base font-bold leading-snug text-neutral-50">
                                {exercise?.name ?? block.exercise_id}
                              </h4>

                              {exercise && (
                                <div className="flex flex-wrap gap-1.5">
                                  {exercise.required_equipment.map((eq) => (
                                    <span
                                      key={eq}
                                      className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-300"
                                    >
                                      <Dumbbell
                                        className="h-3 w-3 text-amber-400"
                                        aria-hidden="true"
                                      />
                                      {EQUIPMENT_LABELS[eq]}
                                    </span>
                                  ))}
                                  {exercise.optional_equipment.map((eq) => (
                                    <span
                                      key={`opt-${eq}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-950/25 px-2 py-0.5 text-[11px] font-medium text-sky-200"
                                    >
                                      Recomendado: {EQUIPMENT_LABELS[eq]}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          {exercise && (
                            <button
                              type="button"
                              onClick={() => onInspectExercise(exercise)}
                              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-xs font-bold text-amber-300 transition-colors hover:border-amber-400"
                            >
                              <BookOpen
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              Ver pasos
                            </button>
                          )}
                        </div>

                        <div className="rounded-xl bg-amber-950/20 px-3 py-2 text-xs">
                          <div className="flex items-center gap-1.5 font-bold text-amber-300">
                            <ShieldAlert
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            Criterio de parada: {stopping.title}
                          </div>
                          <p className="mt-0.5 text-neutral-300">
                            {stopping.guidance}
                          </p>
                        </div>

                        {(substitutedFrom || block.adaptation_note) && (
                          <div className="rounded-xl border border-orange-500/40 bg-orange-950/25 px-3 py-2 text-xs text-orange-100">
                            {substitutedFrom && (
                              <p className="font-bold text-orange-300">
                                Sustitución aplicada desde:{' '}
                                {substitutedFrom.name}
                              </p>
                            )}
                            {block.adaptation_note && (
                              <p className="mt-0.5 text-neutral-200">
                                {block.adaptation_note}
                              </p>
                            )}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {isSaved && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-3.5 py-2.5 text-sm font-bold text-emerald-200"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          {isHibernation
            ? 'Día de Hibernación registrado en IndexedDB.'
            : 'Sesión registrada en IndexedDB. El ritmo biológico de 48–72 h ya está actualizado.'}
        </div>
      )}

      {isHibernation ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-t border-neutral-800 pt-5"
        >
          <h3 className="text-base font-black text-neutral-50">
            Registrar día de Hibernación
          </h3>

          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-neutral-400">
              Sensación al finalizar
            </span>
            <div
              role="group"
              aria-label="Sensación post-sesión"
              className="flex flex-wrap gap-2"
            >
              {POST_SESSION_FEELINGS.map((option) => {
                const active = feeling === option
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFeeling(option)}
                    className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-neutral-950'
                        : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
                    }`}
                  >
                    {POST_SESSION_FEELING_LABELS[option]}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="session-log-notes"
              className="block text-xs font-bold uppercase tracking-wider text-neutral-400"
            >
              Notas y comentarios (opcional)
            </label>
            <textarea
              id="session-log-notes"
              rows={2}
              maxLength={1000}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Sensaciones articulares, sueño, descanso..."
              className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {readOnlyMode && (
            <p className="rounded-xl border border-amber-500/50 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
              Modo solo lectura activo (IndexedDB no disponible): no se pueden
              guardar sesiones en disco.
            </p>
          )}

          {saveError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-200"
            >
              {saveError}
            </p>
          )}

          <button
            type="submit"
            disabled={readOnlyMode || isSaving || isSaved}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {isSaving
              ? 'Guardando en IndexedDB...'
              : isSaved
                ? 'Registro guardado'
                : 'Registrar día de Hibernación'}
          </button>
        </form>
      ) : (
        !isSaved && (
          <details className="rounded-2xl border border-neutral-800 bg-neutral-950/70 p-4">
            <summary className="cursor-pointer text-xs font-bold text-neutral-300 hover:text-amber-300">
              ¿Entrenaste sin el cronómetro? Registrar sesión manualmente
            </summary>

            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-4 border-t border-neutral-800 pt-4"
            >
              <p className="text-xs text-neutral-400">
                Usa este registro solo si completaste el entrenamiento sin abrir
                el Cronómetro de Caza. Las repeticiones y la calidad/cortes en
                carrera se capturan al cerrar cada fase durante la ejecución en
                vivo.
              </p>

              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Sensación al finalizar
                </span>
                <div
                  role="group"
                  aria-label="Sensación post-sesión"
                  className="flex flex-wrap gap-2"
                >
                  {POST_SESSION_FEELINGS.map((option) => {
                    const active = feeling === option
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFeeling(option)}
                        className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-400 text-neutral-950'
                            : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
                        }`}
                      >
                        {POST_SESSION_FEELING_LABELS[option]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-100">
                <input
                  type="checkbox"
                  checked={completedDecompression}
                  onChange={(e) => setCompletedDecompression(e.target.checked)}
                  className="h-5 w-5 accent-amber-400"
                />
                <span>Completé la Fase 3 (Descompresión Felina)</span>
              </label>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Esfuerzo percibido RPE 1–10 (opcional)
                  </span>
                  {sessionRpe !== null && (
                    <button
                      type="button"
                      onClick={() => setSessionRpe(null)}
                      className="rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-neutral-300 hover:border-amber-400"
                    >
                      Quitar RPE
                    </button>
                  )}
                </div>
                <div
                  role="group"
                  aria-label="RPE opcional de la sesión"
                  className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
                >
                  {RPE_VALUES.map((rpeValue) => {
                    const active = sessionRpe === rpeValue
                    return (
                      <button
                        key={rpeValue}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSessionRpe(rpeValue)}
                        className={`min-h-11 rounded-lg border text-sm font-bold transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-400 text-neutral-950'
                            : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-600'
                        }`}
                      >
                        {rpeValue}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="session-log-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-neutral-400"
                >
                  Notas y comentarios (opcional)
                </label>
                <textarea
                  id="session-log-notes"
                  rows={2}
                  maxLength={1000}
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="Sensaciones articulares, calidad técnica, respiración..."
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {readOnlyMode && (
                <p className="rounded-xl border border-amber-500/50 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                  Modo solo lectura activo (IndexedDB no disponible): no se
                  pueden guardar sesiones en disco.
                </p>
              )}

              {saveError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-200"
                >
                  {saveError}
                </p>
              )}

              <button
                type="submit"
                disabled={readOnlyMode || isSaving || isSaved}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {isSaving
                  ? 'Guardando en IndexedDB...'
                  : 'Registrar sesión manualmente'}
              </button>
            </form>
          </details>
        )
      )}
    </section>
  )
}
