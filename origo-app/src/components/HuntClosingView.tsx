import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { getExerciseById } from '../data/exercises'
import {
  buildWorkoutSessionLogInput,
  computeCompletedDecompression,
  evaluateSessionPerformanceComparison,
  type HuntClosingAdjustments,
  type HuntSessionState,
} from '../engine/huntTimer'
import { evaluateLongitudinalDiagnostics } from '../engine/physicalDiagnostics'
import { encodeSessionIntensityNotes } from '../engine/sessionIntensity'
import { formatGpsPaceMinPerKm } from '../engine/workoutGps'
import {
  POST_SESSION_FEELINGS,
  SESSION_PHASES,
  type BodyCheckIn,
  type PostSessionFeeling,
  type RpeScale,
  type WorkoutSessionLog,
} from '../types/domain'
import { SESSION_PHASE_LABELS } from './libraryMeta'
import {
  formatDurationMinSec,
  HUNT_STATUS_LABELS,
  POST_SESSION_FEELING_LABELS,
  RUN_EFFORT_QUALITY_META,
  TRAINING_LEVEL_FULL_META,
} from './sessionMeta'

const RPE_VALUES: readonly RpeScale[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export type HuntAutoSaveStatus =
  | 'saving'
  | 'saved'
  | 'skipped_empty'
  | 'readonly'
  | 'error'

export type HuntClosingFormInput = Pick<
  HuntClosingAdjustments,
  'post_session_feeling' | 'session_rpe' | 'notes'
>

export interface HuntClosingViewProps {
  state: HuntSessionState
  finishedIso: string
  recentSessions: readonly WorkoutSessionLog[]
  recentCheckIns?: readonly BodyCheckIn[]
  baselineStartedAt?: string | null
  readOnlyMode: boolean
  hasRecoverySnapshot: boolean
  autoSaveStatus: HuntAutoSaveStatus
  saveError: string | null
  isUpdating: boolean
  hasSavedAdjustments: boolean
  onRetryAutoSave: () => Promise<void>
  onSaveAdjustments: (adjustments: HuntClosingFormInput) => Promise<void>
  onCloseAndReturn: () => void
  onExitKeepingSnapshot: () => void
  onDiscardUnsaved: () => void
}

function formatClosingLocalTimestamp(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) {
    return iso
  }
  return new Date(ms).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function HuntClosingView({
  state,
  finishedIso,
  recentSessions,
  recentCheckIns = [],
  baselineStartedAt = null,
  readOnlyMode,
  hasRecoverySnapshot,
  autoSaveStatus,
  saveError,
  isUpdating,
  hasSavedAdjustments,
  onRetryAutoSave,
  onSaveAdjustments,
  onCloseAndReturn,
  onExitKeepingSnapshot,
  onDiscardUnsaved,
}: HuntClosingViewProps) {
  const [feeling, setFeeling] = useState<PostSessionFeeling>('steady')
  const [sessionRpe, setSessionRpe] = useState<RpeScale | null>(null)
  const [notes, setNotes] = useState('')

  const isBusy = isUpdating || autoSaveStatus === 'saving'
  const levelMeta = TRAINING_LEVEL_FULL_META[state.level_executed]
  const completedDecompression = computeCompletedDecompression(state.items)
  const totalActualSec = state.items.reduce(
    (sum, item) => sum + (item.outcome?.actual_duration_sec ?? 0),
    0,
  )

  const phaseSummaries = SESSION_PHASES.map((phase) => {
    const items = state.items.filter(
      (item) => item.planned_block.phase === phase,
    )
    const completed = items.filter((item) => item.outcome?.completed === true).length
    const skipped = items.length - completed
    return { phase, total: items.length, completed, skipped }
  }).filter((summary) => summary.total > 0)

  // Payload de vista previa con todos los datos capturados por fase + RPE/sensación actuales
  const previewPayload = buildWorkoutSessionLogInput(state, finishedIso, {
    post_session_feeling: feeling,
    session_rpe: sessionRpe,
    notes,
  })

  const capturedRepsEntries = Object.entries(previewPayload.block_reps ?? {})
  const capturedDropsEntries = Object.entries(
    previewPayload.block_pace_drops ?? {},
  )
  const capturedQualityEntries = Object.entries(
    previewPayload.block_run_quality ?? {},
  )
  const capturedGpsEntries = Object.entries(
    previewPayload.block_gps_metrics ?? {},
  )
  const hasPhaseMetrics =
    capturedRepsEntries.length > 0 ||
    capturedDropsEntries.length > 0 ||
    capturedQualityEntries.length > 0 ||
    capturedGpsEntries.length > 0

  const comparison = evaluateSessionPerformanceComparison(
    {
      id: previewPayload.id,
      level_executed: previewPayload.level_executed,
      blocks: previewPayload.blocks,
      post_session_feeling: previewPayload.post_session_feeling,
      session_rpe: previewPayload.session_rpe,
      main_event_reps: previewPayload.main_event_reps,
      block_reps: previewPayload.block_reps,
      block_pace_drops: previewPayload.block_pace_drops,
      block_run_quality: previewPayload.block_run_quality,
      completed_decompression: previewPayload.completed_decompression,
    },
    recentSessions,
  )

  const previewSessionLog: WorkoutSessionLog = {
    id: previewPayload.id,
    date: previewPayload.date,
    level_executed: previewPayload.level_executed,
    blocks: previewPayload.blocks.map((block) => ({
      ...block,
      ...(block.phase === 'main_event' && previewPayload.session_rpe !== null
        ? { rpe: previewPayload.session_rpe }
        : {}),
    })),
    completed_decompression: previewPayload.completed_decompression,
    post_session_feeling: previewPayload.post_session_feeling,
    notes: encodeSessionIntensityNotes(
      previewPayload.notes,
      previewPayload.main_event_reps,
      previewPayload.block_reps,
      previewPayload.block_pace_drops,
      previewPayload.block_run_quality,
      undefined,
      previewPayload.block_gps_metrics,
    ),
  }
  const longitudinal = evaluateLongitudinalDiagnostics({
    sessions: [
      previewSessionLog,
      ...recentSessions.filter((s) => s.id !== previewSessionLog.id),
    ],
    check_ins: recentCheckIns,
    now_iso: finishedIso,
    baseline_started_at: baselineStartedAt,
  })

  const comparisonClasses =
    comparison.verdict === 'improved'
      ? 'border-emerald-500/70 bg-emerald-950/35 text-emerald-100'
      : comparison.verdict === 'fatigued_or_declining'
        ? 'border-orange-500/70 bg-orange-950/35 text-orange-100'
        : comparison.verdict === 'steady'
          ? 'border-sky-500/60 bg-sky-950/30 text-sky-100'
          : 'border-neutral-700 bg-neutral-900 text-neutral-100'

  const comparisonBadgeClasses =
    comparison.verdict === 'improved'
      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
      : comparison.verdict === 'fatigued_or_declining'
        ? 'border-orange-400/70 bg-orange-500/20 text-orange-200'
        : comparison.verdict === 'steady'
          ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
          : 'border-neutral-600 bg-neutral-800 text-neutral-200'

  // Precedencia estricta: skipped_empty > saved > readonly (o !saved && readOnlyMode && !saving) > saving > error
  const effectiveBranch: HuntAutoSaveStatus =
    autoSaveStatus === 'skipped_empty'
      ? 'skipped_empty'
      : autoSaveStatus === 'saved'
        ? 'saved'
        : autoSaveStatus === 'readonly' ||
            (readOnlyMode && autoSaveStatus !== 'saving')
          ? 'readonly'
          : autoSaveStatus === 'saving'
            ? 'saving'
            : 'error'

  const showEditableForm =
    effectiveBranch === 'saved' || effectiveBranch === 'error'
  const isFormSubmitDisabled = isBusy || readOnlyMode

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isFormSubmitDisabled) {
      return
    }

    await onSaveAdjustments({
      post_session_feeling: feeling,
      session_rpe: sessionRpe,
      notes,
    })
  }

  const skippedEmptyReason =
    state.level_executed === 3
      ? 'No completaste ningún bloque del Evento Principal. Para evitar activar un bloqueo falso de 48–72 h en Nivel 3 (La Caza), esta sesión no se ha registrado.'
      : state.level_executed === 2
        ? 'No completaste ningún bloque del Evento Principal. Para no distorsionar tu fatiga acumulada ni tus días activos consecutivos, esta sesión no se ha registrado.'
        : 'No completaste ningún bloque durante la sesión. Para no registrar un día activo vacío, la sesión no se ha guardado en IndexedDB.'

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6">
      <header className="space-y-3 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black ${levelMeta.badgeClasses}`}
          >
            {levelMeta.shortLabel} · {levelMeta.title}
          </span>
          <span className="rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-bold text-neutral-200">
            {HUNT_STATUS_LABELS[state.status]}
          </span>
        </div>

        <h2 className="text-2xl font-black tracking-tight text-neutral-50">
          Resumen y cierre de sesión
        </h2>

        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-300">
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
            <Clock className="h-4 w-4" aria-hidden="true" />
            Tiempo real: {formatDurationMinSec(totalActualSec)}
          </span>
          <span>Finalizado: {formatClosingLocalTimestamp(finishedIso)}</span>
          <span
            className={`rounded-md border px-2 py-0.5 font-bold ${
              completedDecompression
                ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                : 'border-amber-500/50 bg-amber-950/50 text-amber-200'
            }`}
          >
            Descompresión Felina:{' '}
            {completedDecompression ? 'Completa' : 'Incompleta'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
          {phaseSummaries.map(({ phase, completed, skipped, total }) => (
            <div
              key={phase}
              className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs"
            >
              <span className="block font-bold text-amber-300">
                {SESSION_PHASE_LABELS[phase]}
              </span>
              <span className="mt-1 block text-neutral-200">
                {completed}/{total} completados
                {skipped > 0 ? ` · ${skipped} saltados` : ''}
              </span>
            </div>
          ))}
        </div>

        {hasPhaseMetrics && (
          <div className="space-y-1.5 border-t border-neutral-800 pt-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Datos registrados al cierre de fase
            </span>
            <div className="flex flex-wrap gap-1.5">
              {capturedRepsEntries.map(([exerciseId, count]) => {
                const exercise = getExerciseById(exerciseId)
                return (
                  <span
                    key={`reps-${exerciseId}`}
                    className="rounded-md border border-amber-500/40 bg-amber-950/30 px-2.5 py-1 text-xs text-neutral-200"
                  >
                    {exercise?.name ?? exerciseId}:{' '}
                    <strong className="text-amber-200">{count} rep.</strong>
                  </span>
                )
              })}
              {capturedDropsEntries.map(([exerciseId, drops]) => {
                const exercise = getExerciseById(exerciseId)
                return (
                  <span
                    key={`drops-${exerciseId}`}
                    className="rounded-md border border-sky-500/40 bg-sky-950/35 px-2.5 py-1 text-xs text-sky-200"
                  >
                    {exercise?.name ?? exerciseId}:{' '}
                    <strong>
                      {drops} {drops === 1 ? 'corte' : 'cortes'}
                    </strong>
                  </span>
                )
              })}
              {capturedQualityEntries.map(([exerciseId, quality]) => {
                const exercise = getExerciseById(exerciseId)
                return (
                  <span
                    key={`quality-${exerciseId}`}
                    className="rounded-md border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1 text-xs text-emerald-200"
                  >
                    {exercise?.name ?? exerciseId}:{' '}
                    <strong>
                      {RUN_EFFORT_QUALITY_META[quality].shortLabel}
                    </strong>
                  </span>
                )
              })}
              {capturedGpsEntries.map(([exerciseId, metric]) => {
                const exercise = getExerciseById(exerciseId)
                const pace = formatGpsPaceMinPerKm(
                  metric.distance_m,
                  metric.duration_sec,
                )
                return (
                  <span
                    key={`gps-${exerciseId}`}
                    className="inline-flex items-center gap-1 rounded-md border border-sky-400/45 bg-sky-950/40 px-2.5 py-1 text-xs text-sky-100"
                  >
                    <MapPin className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    {exercise?.name ?? exerciseId}:{' '}
                    <strong>
                      {metric.distance_m} m · {metric.duration_sec} s
                      {pace ? ` (${pace})` : ''}
                    </strong>
                  </span>
                )
              })}
            </div>
          </div>
        )}
      </header>

      {/* Resumen comparativo inmediato del estado físico frente al historial */}
      {effectiveBranch !== 'skipped_empty' && (
        <section
          aria-label="Estado físico comparativo"
          className={`space-y-3 rounded-2xl border-2 p-5 ${comparisonClasses}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {comparison.verdict === 'improved' ? (
                <TrendingUp
                  className="h-5 w-5 text-emerald-300"
                  aria-hidden="true"
                />
              ) : comparison.verdict === 'fatigued_or_declining' ? (
                <TrendingDown
                  className="h-5 w-5 text-orange-300"
                  aria-hidden="true"
                />
              ) : (
                <Activity className="h-5 w-5 text-sky-300" aria-hidden="true" />
              )}
              <h3 className="text-base font-black">{comparison.headline}</h3>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${comparisonBadgeClasses}`}
            >
              {comparison.comparable_count > 0
                ? `vs. ${comparison.comparable_count} previas`
                : 'Base inicial'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-neutral-200">
            {comparison.summary}
          </p>

          {comparison.signals.length > 0 && (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {comparison.signals.map((signal, idx) => (
                <li
                  key={`${signal.label}-${idx}`}
                  className="rounded-xl border border-neutral-800/90 bg-neutral-950/80 p-3 text-xs"
                >
                  <span className="block text-[11px] font-semibold text-neutral-400">
                    {signal.label}
                  </span>
                  <strong className="mt-0.5 block text-sm text-neutral-50">
                    {signal.value}
                  </strong>
                  <span
                    className={`mt-0.5 block text-[11px] font-semibold ${
                      signal.tone === 'positive'
                        ? 'text-emerald-300'
                        : signal.tone === 'caution'
                          ? 'text-orange-300'
                          : 'text-neutral-300'
                    }`}
                  >
                    {signal.delta}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {longitudinal.status !== 'insufficient_data' && (
            <div className="space-y-1.5 border-t border-neutral-800/80 pt-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-neutral-200">
                  Tendencia longitudinal ({longitudinal.total_active_sessions}{' '}
                  sesiones activas):{' '}
                  <strong className="text-amber-300">
                    {longitudinal.headline}
                  </strong>
                </span>
              </div>
              {longitudinal.early_warnings.length > 0 && (
                <ul className="space-y-1 text-[11px] text-amber-200">
                  {longitudinal.early_warnings.slice(0, 2).map((w) => (
                    <li key={w.code}>
                      • <strong>{w.title}:</strong> {w.action}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {saveError !== null && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border-2 border-rose-500/70 bg-rose-950/50 p-4 text-sm font-semibold text-rose-100"
        >
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <span>{saveError}</span>
        </div>
      )}

      {effectiveBranch === 'skipped_empty' && (
        <section className="space-y-4 rounded-2xl border-2 border-amber-500/60 bg-amber-950/30 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-base font-black text-amber-200">
                Sesión no registrada por protección biológica
              </h3>
              <p className="text-sm leading-relaxed text-neutral-200">
                {skippedEmptyReason}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onDiscardUnsaved}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Descartar y volver a Hoy
          </button>
        </section>
      )}

      {effectiveBranch === 'saving' && (
        <section
          role="status"
          className="flex items-center gap-3 rounded-2xl border-2 border-amber-500/50 bg-neutral-900 p-5 text-sm font-bold text-amber-200"
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          <span>Guardando sesión automáticamente en IndexedDB...</span>
        </section>
      )}

      {effectiveBranch === 'saved' && (
        <section className="space-y-3 rounded-2xl border-2 border-emerald-500/60 bg-emerald-950/35 p-5">
          <div role="status" className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-base font-black text-emerald-200">
                {hasSavedAdjustments
                  ? 'Cierre actualizado en IndexedDB'
                  : 'Sesión guardada automáticamente en IndexedDB'}
              </h3>
              <p className="text-xs leading-relaxed text-neutral-200">
                {hasSavedAdjustments
                  ? 'Se actualizó el registro existente sin duplicados conservando tus métricas de fase y actualizando el ritmo biológico 48–72 h.'
                  : 'Tus tiempos reales y las métricas introducidas por fase ya están guardadas. Añade debajo tu sensación, RPE global o notas si lo deseas.'}
              </p>
            </div>
          </div>

          {readOnlyMode && (
            <p className="rounded-xl border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
              Modo solo lectura detectado tras el guardado: tu sesión ya está a
              salvo, pero las ediciones adicionales están deshabilitadas.
            </p>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={onCloseAndReturn}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-black text-neutral-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Volver a Hoy
          </button>
        </section>
      )}

      {effectiveBranch === 'readonly' && (
        <section className="space-y-4 rounded-2xl border-2 border-amber-500/60 bg-amber-950/35 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-base font-black text-amber-200">
                {readOnlyMode
                  ? 'Modo solo lectura activo (IndexedDB no disponible)'
                  : 'Almacenamiento disponible de nuevo'}
              </h3>
              <p className="text-sm leading-relaxed text-neutral-200">
                {readOnlyMode
                  ? 'No se pudo escribir en IndexedDB porque la base local está en modo solo lectura.'
                  : 'La sesión quedó pendiente por modo solo lectura, pero IndexedDB vuelve a estar disponible para guardar.'}
              </p>
            </div>
          </div>

          {!hasRecoverySnapshot && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
            >
              El almacenamiento temporal (localStorage) tampoco está disponible:
              si sales ahora, esta sesión se descartará de forma irreversible.
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            {autoSaveStatus === 'readonly' && !readOnlyMode && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onRetryAutoSave()}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reintentar guardado
              </button>
            )}

            {hasRecoverySnapshot && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onExitKeepingSnapshot}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-amber-400/70 bg-neutral-950 px-5 py-3 text-sm font-bold text-amber-200 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Volver a Hoy (mantener recuperación)
              </button>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={onDiscardUnsaved}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/60 bg-neutral-950 px-5 py-3 text-sm font-bold text-rose-200 hover:bg-rose-950/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Descartar y volver a Hoy
            </button>
          </div>
        </section>
      )}

      {effectiveBranch === 'error' && (
        <section className="space-y-3 rounded-2xl border-2 border-rose-500/60 bg-neutral-900 p-5">
          <p className="text-sm text-neutral-200">
            El autoguardado falló en IndexedDB. Puedes reintentar ahora o
            completar tu cierre y pulsar Guardar cierre de sesión.
          </p>

          {!hasRecoverySnapshot && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/60 bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
            >
              El almacenamiento temporal (localStorage) tampoco pudo respaldar
              la sesión: si descartas ahora, los datos de esta ejecución se
              perderán de forma irreversible.
            </p>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onRetryAutoSave()}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reintentar guardado
            </button>

            {hasRecoverySnapshot && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onExitKeepingSnapshot}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-amber-400/70 bg-neutral-950 px-4 py-3 text-sm font-bold text-amber-200 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Volver a Hoy (mantener recuperación)
              </button>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={onDiscardUnsaved}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-rose-500/60 bg-neutral-950 px-4 py-3 text-sm font-bold text-rose-200 hover:bg-rose-950/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Descartar y volver a Hoy
            </button>
          </div>
        </section>
      )}

      {showEditableForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-5"
        >
          <h3 className="text-base font-black text-neutral-50">
            Cierre global: sensación, RPE y comentarios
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
                    disabled={readOnlyMode || isBusy}
                    aria-pressed={active}
                    onClick={() => setFeeling(option)}
                    className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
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

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Esfuerzo percibido RPE global 1–10 (opcional)
              </span>
              {sessionRpe !== null && (
                <button
                  type="button"
                  disabled={readOnlyMode || isBusy}
                  onClick={() => setSessionRpe(null)}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-neutral-300 hover:border-amber-400 disabled:opacity-50"
                >
                  Quitar RPE
                </button>
              )}
            </div>
            <div
              role="group"
              aria-label="RPE global opcional"
              className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
            >
              {RPE_VALUES.map((rpeValue) => {
                const active = sessionRpe === rpeValue
                return (
                  <button
                    key={rpeValue}
                    type="button"
                    disabled={readOnlyMode || isBusy}
                    aria-pressed={active}
                    onClick={() => setSessionRpe(rpeValue)}
                    className={`min-h-11 rounded-lg border text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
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
              htmlFor="closing-session-notes"
              className="block text-xs font-bold uppercase tracking-wider text-neutral-400"
            >
              Comentarios y notas finales (opcional)
            </label>
            <textarea
              id="closing-session-notes"
              rows={2}
              maxLength={1000}
              disabled={readOnlyMode || isBusy}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Sensaciones articulares, calidad técnica, respiración..."
              className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={isFormSubmitDisabled}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpdating ? 'Guardando cierre...' : 'Guardar cierre de sesión'}
          </button>
        </form>
      )}
    </div>
  )
}
