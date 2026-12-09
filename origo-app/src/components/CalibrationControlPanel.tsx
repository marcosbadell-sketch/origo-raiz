import {
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { useState } from 'react'
import type { ProgressiveCalibrationSummary } from '../engine/progressiveCalibration'
import type { RetestPreset } from '../engine/sessionIntensity'
import { toCalendarDayInTimeZone } from '../engine/timeZoneDay'
import { STOPPING_CRITERIA, type StoppingCriterion } from '../types/domain'
import type { RecalibrationLogEntry } from '../utils/calibrationPreferencesStorage'
import { STOPPING_CRITERION_LABELS } from './libraryMeta'
import { RETEST_PRESET_LABELS } from './sessionMeta'

export interface CalibrationControlPanelProps {
  calibration: ProgressiveCalibrationSummary
  recalibrationLog: readonly RecalibrationLogEntry[]
  timeZone: string
  suggestRecalibration: boolean
  suggestedReason: string | null
  onApplyRetestPreset: (preset: RetestPreset, reason: string | null) => void
}

const CALIBRATION_STATUS_META: Readonly<
  Record<
    ProgressiveCalibrationSummary['status'],
    { label: string; classes: string }
  >
> = {
  baseline_neutral: {
    label: 'Base neutra (100 %)',
    classes: 'border-neutral-700 bg-neutral-900 text-neutral-200',
  },
  retest_active: {
    label: 'Retesteo activo',
    classes: 'border-sky-400/70 bg-sky-950/50 text-sky-200',
  },
  progressing: {
    label: 'Progresión orgánica',
    classes: 'border-emerald-400/70 bg-emerald-950/50 text-emerald-200',
  },
  maintaining: {
    label: 'Mantenimiento estable',
    classes: 'border-amber-400/60 bg-amber-950/40 text-amber-200',
  },
  deloading: {
    label: 'Descarga protectora',
    classes: 'border-orange-500/70 bg-orange-950/50 text-orange-200',
  },
}

const RETEST_PRESET_OPTIONS: readonly {
  id: RetestPreset
  title: string
  badge: string
  description: string
}[] = [
  {
    id: 'neutral',
    title: 'Base neutra',
    badge: '100 %',
    description:
      'Reinicia la línea base al estándar del catálogo y recalibra con tus próximas 2 sesiones reales.',
  },
  {
    id: 'gentle_return',
    title: 'Retorno suave',
    badge: '-15 %',
    description:
      'Reduce tiempos e impactos un 15 % para volver tras un parón o cuando las sesiones actuales se sienten excesivas.',
  },
  {
    id: 'controlled_step_up',
    title: 'Ajuste al alza controlado',
    badge: '+10 % control/flujo',
    description:
      'Sube un 10 % solo en control técnico y flujo respiratorio; protege siempre la frescura tendinosa y neural (elásticos/velocidad en 100 %).',
  },
]

function formatMultiplier(mult: number): string {
  const pct = Math.round((mult - 1) * 100)
  if (pct === 0) return '100 %'
  return `${Math.round(mult * 100)} % (${pct > 0 ? `+${pct}` : pct} %)`
}

export function CalibrationControlPanel({
  calibration,
  recalibrationLog,
  timeZone,
  suggestRecalibration,
  suggestedReason,
  onApplyRetestPreset,
}: CalibrationControlPanelProps) {
  const [showRetestForm, setShowRetestForm] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState<RetestPreset>('neutral')
  const [reasonInput, setReasonInput] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)

  const statusMeta = CALIBRATION_STATUS_META[calibration.status]
  const impact = calibration.impact_budget
  const impactUsedPct =
    impact.weekly_impact_ceiling_sec !== null &&
    impact.weekly_impact_ceiling_sec > 0
      ? Math.min(
          100,
          Math.round(
            (impact.current_7d_impact_sec / impact.weekly_impact_ceiling_sec) *
              100,
          ),
        )
      : 0

  const handleConfirmRetest = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApplyRetestPreset(selectedPreset, reasonInput.trim() || null)
    const option = RETEST_PRESET_OPTIONS.find((o) => o.id === selectedPreset)
    setFeedback(
      `Línea base recalibrada en modo "${option?.title ?? selectedPreset}". Tu historial completo en IndexedDB se conserva intacto.`,
    )
    setReasonInput('')
    setShowRetestForm(false)
  }

  return (
    <section
      aria-label="Calibración progresiva y progresión de impactos"
      className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Gauge className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h3 className="text-base font-black text-neutral-50">
              Calibración progresiva y progresión asimétrica de impactos
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusMeta.classes}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-neutral-300">
            {calibration.explanation}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null)
            setShowRetestForm((prev) => !prev)
          }}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-black transition-colors ${
            suggestRecalibration
              ? 'border-amber-400 bg-amber-400 text-neutral-950 hover:bg-amber-300'
              : 'border-neutral-700 bg-neutral-950 text-amber-300 hover:border-amber-400'
          }`}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {showRetestForm ? 'Cerrar retesteo' : 'Recalibrar / Retestear'}
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {suggestRecalibration && suggestedReason && !showRetestForm && (
        <div className="rounded-xl border border-amber-500/60 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100">
          <strong className="text-amber-300">Sugerencia del motor:</strong>{' '}
          {suggestedReason}
        </div>
      )}

      {calibration.fitness_test_summary && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-950/25 px-3.5 py-2 text-xs text-sky-100">
          <strong className="text-sky-300">Test de estado físico:</strong>{' '}
          {calibration.fitness_test_summary}
        </div>
      )}

      {/* Multiplicadores por criterio de parada */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {STOPPING_CRITERIA.map((criterion: StoppingCriterion) => {
          const mult = calibration.multipliers_by_criterion[criterion]
          const toneClass =
            mult > 1
              ? 'text-emerald-300'
              : mult < 1
                ? 'text-orange-300'
                : 'text-neutral-100'
          return (
            <div
              key={criterion}
              className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs"
            >
              <span className="block text-[11px] font-semibold text-neutral-400">
                {STOPPING_CRITERION_LABELS[criterion].title}
              </span>
              <strong className={`mt-1 block text-base font-black ${toneClass}`}>
                {formatMultiplier(mult)}
              </strong>
            </div>
          )
        })}
      </div>

      {/* Presupuesto semanal de impactos (+10–15 % tendinoso) */}
      <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-neutral-200">
            <SlidersHorizontal
              className="h-4 w-4 text-amber-400"
              aria-hidden="true"
            />
            Presupuesto semanal de impactos (+10–15 % máx. tendinoso)
          </span>
          <span className="font-semibold text-neutral-300">
            Últimos 7 d: <strong>{impact.current_7d_impact_sec} s</strong> ·
            Previos 7 d: <strong>{impact.previous_7d_impact_sec} s</strong>
          </span>
        </div>

        {impact.weekly_impact_ceiling_sec !== null ? (
          <>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-900">
              <div
                style={{ width: `${impactUsedPct}%` }}
                className={`h-full transition-all ${
                  impactUsedPct >= 95
                    ? 'bg-orange-400'
                    : impact.consolidation_ready
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                }`}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-neutral-400">
              <span>
                Techo semanal actual:{' '}
                <strong className="text-neutral-200">
                  {impact.weekly_impact_ceiling_sec} s
                </strong>{' '}
                (restan{' '}
                <strong className="text-amber-300">
                  {impact.remaining_weekly_impact_budget_sec ?? 0} s
                </strong>
                )
              </span>
              <span>
                {impact.status === 'deloading'
                  ? 'Descarga protectora tendinosa activa (-10 %)'
                  : impact.consolidation_ready
                    ? `Consolidación verificada (+${impact.allowed_weekly_step_pct} % desbloqueado)`
                    : 'Mantenimiento estable (+5 % máx. mientras consolidas)'}
              </span>
            </div>
          </>
        ) : (
          <p className="text-[11px] text-neutral-400">
            Rampa inicial sin semana previa de impactos registrada: los bloques
            elásticos arrancan al 100 % con frescura tendinosa estricta (&lt;=
            45 s).
          </p>
        )}

        {impact.blockers.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-neutral-400">
            {impact.blockers.slice(0, 3).map((blocker, idx) => (
              <li key={idx}>{blocker}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Panel desplegable de Retesteo / Recalibración */}
      {showRetestForm && (
        <form
          onSubmit={handleConfirmRetest}
          className="space-y-4 rounded-2xl border-2 border-amber-400/60 bg-neutral-950 p-4"
        >
          <div className="flex items-start gap-2.5 text-xs text-emerald-200">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <p>
              <strong>No borra ningún dato:</strong> todas tus sesiones (
              <code>workoutSessions</code>) y check-ins (
              <code>bodyCheckIns</code>) permanecen intactos en IndexedDB y las
              reglas de seguridad 48–72 h siguen siempre activas.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Modo de recalibración"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {RETEST_PRESET_OPTIONS.map((option) => {
              const active = selectedPreset === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedPreset(option.id)}
                  className={`flex flex-col justify-between rounded-xl border-2 p-3 text-left transition-colors ${
                    active
                      ? 'border-amber-400 bg-amber-400/15 text-neutral-50'
                      : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black">{option.title}</span>
                      <span className="rounded-md bg-neutral-950 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {option.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-300">
                      {option.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="retest-reason-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400"
            >
              Motivo opcional (para tu trazabilidad)
            </label>
            <input
              id="retest-reason-input"
              type="text"
              maxLength={160}
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder="Ej.: vuelta tras viaje, sesiones muy duras o muy cortas..."
              className="min-h-11 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-neutral-950 hover:bg-amber-300"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Aplicar recalibración y activar ventana de retesteo (2 sesiones)
            </button>
            <button
              type="button"
              onClick={() => setShowRetestForm(false)}
              className="inline-flex min-h-11 items-center rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs font-bold text-neutral-200 hover:border-neutral-500"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {recalibrationLog.length > 0 && (
        <div className="border-t border-neutral-800 pt-2.5 text-[11px] text-neutral-400">
          <span className="font-bold text-neutral-300">
            Últimas recalibraciones:
          </span>{' '}
          {recalibrationLog
            .slice(0, 3)
            .map((entry) => {
              const localDay =
                toCalendarDayInTimeZone(entry.at_iso, timeZone) ??
                entry.at_iso.slice(0, 10)
              return `${localDay} (${RETEST_PRESET_LABELS[entry.preset]}${entry.reason ? ` · ${entry.reason}` : ''})`
            })
            .join(' · ')}
        </div>
      )}
    </section>
  )
}
