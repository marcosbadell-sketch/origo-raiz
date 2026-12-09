import {
  Activity,
  AlertTriangle,
  Flame,
  Globe,
  Info,
  ShieldAlert,
  Sparkles,
  Timer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { BiologicalCalendar } from '../components/BiologicalCalendar'
import { BodyHeatmapSvg } from '../components/BodyHeatmapSvg'
import { CalibrationControlPanel } from '../components/CalibrationControlPanel'
import {
  FitnessTestModal,
  FitnessTestSummarySection,
} from '../components/FitnessTestModal'
import { EXERCISES } from '../data/exercises'
import {
  listAllBodyCheckIns,
  listAllWorkoutSessions,
  origoDb,
} from '../db/database'
import {
  buildBiologicalRhythmCalendar,
  buildDiscomfortHeatmap,
  COMMON_IANA_TIME_ZONES,
  computeMobilityDecompressionStreak,
  type CalendarRangeDays,
  type HeatmapWindowDays,
} from '../engine/ancestralAnalytics'
import { computeCumulativeFatigue } from '../engine/biologicalRhythm'
import {
  evaluateFitnessTestHistory,
  type FitnessTestEntry,
} from '../engine/fitnessTest'
import { evaluateLongitudinalDiagnostics } from '../engine/physicalDiagnostics'
import { evaluateProgressiveCalibration } from '../engine/progressiveCalibration'
import type { RetestPreset } from '../engine/sessionIntensity'
import type { BodyCheckIn, Exercise, WorkoutSessionLog } from '../types/domain'
import {
  detectBrowserTimeZone,
  resolveActiveAnalyticsTimeZone,
  type OrigoEtapa4PreferencesV1,
} from '../utils/calibrationPreferencesStorage'

export interface EvolutionPageProps {
  readOnlyMode: boolean
  historyRevision: number
  etapa4Prefs: OrigoEtapa4PreferencesV1
  onApplyRetestPreset: (preset: RetestPreset, reason: string | null) => void
  onSaveFitnessTest: (entry: FitnessTestEntry) => void
  onDeleteFitnessTest: (testId: string) => void
  onChangeTimeZone: (timeZone: string | null) => void
}

const CATALOG_BY_ID: ReadonlyMap<string, Exercise> = new Map(
  EXERCISES.map((ex) => [ex.id, ex]),
)

export function EvolutionPage({
  readOnlyMode,
  historyRevision,
  etapa4Prefs,
  onApplyRetestPreset,
  onSaveFitnessTest,
  onDeleteFitnessTest,
  onChangeTimeZone,
}: EvolutionPageProps) {
  const [sessions, setSessions] = useState<WorkoutSessionLog[]>([])
  const [checkIns, setCheckIns] = useState<BodyCheckIn[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadWarning, setLoadWarning] = useState<string | null>(null)
  const [nowIso, setNowIso] = useState<string>(() => new Date().toISOString())
  const [calendarRange, setCalendarRange] = useState<CalendarRangeDays>(28)
  const [heatmapWindow, setHeatmapWindow] = useState<HeatmapWindowDays>(30)
  const [showFitnessTestModal, setShowFitnessTestModal] = useState(false)

  const detectedTz = useMemo(() => detectBrowserTimeZone(), [])
  const activeTimeZone = resolveActiveAnalyticsTimeZone(etapa4Prefs)

  useEffect(() => {
    let cancelled = false

    const loadAll = async () => {
      if (readOnlyMode) {
        if (!cancelled) {
          setIsLoading(false)
          setLoadWarning(
            'Modo solo lectura activo: IndexedDB no está disponible para cargar el historial local.',
          )
        }
        return
      }

      try {
        const [allSessions, allCheckIns] = await Promise.all([
          listAllWorkoutSessions(origoDb),
          listAllBodyCheckIns(origoDb),
        ])
        if (!cancelled) {
          setSessions(allSessions)
          setCheckIns(allCheckIns)
          setNowIso(new Date().toISOString())
          setLoadWarning(null)
        }
      } catch {
        if (!cancelled) {
          setLoadWarning(
            'No se pudo leer el historial completo desde IndexedDB.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadAll()
    return () => {
      cancelled = true
    }
  }, [historyRevision, readOnlyMode])

  const cumulativeFatigue = useMemo(
    () => computeCumulativeFatigue(sessions, CATALOG_BY_ID, nowIso),
    [sessions, nowIso],
  )

  const calibration = useMemo(
    () =>
      evaluateProgressiveCalibration({
        recent_sessions: sessions,
        recent_check_ins: checkIns,
        catalog: EXERCISES,
        now_iso: nowIso,
        baseline_config: etapa4Prefs.calibration_baseline,
        cumulative_fatigue_score: cumulativeFatigue.score,
        fitness_tests: etapa4Prefs.fitness_tests,
      }),
    [
      sessions,
      checkIns,
      nowIso,
      etapa4Prefs.calibration_baseline,
      etapa4Prefs.fitness_tests,
      cumulativeFatigue.score,
    ],
  )

  const fitnessEvaluation = useMemo(
    () => evaluateFitnessTestHistory(etapa4Prefs.fitness_tests, nowIso),
    [etapa4Prefs.fitness_tests, nowIso],
  )

  const diagnostics = useMemo(
    () =>
      evaluateLongitudinalDiagnostics({
        sessions,
        check_ins: checkIns,
        now_iso: nowIso,
        baseline_started_at:
          etapa4Prefs.calibration_baseline?.baseline_started_at ?? null,
        calibration,
      }),
    [sessions, checkIns, nowIso, etapa4Prefs.calibration_baseline, calibration],
  )

  const calendarReport = useMemo(
    () =>
      buildBiologicalRhythmCalendar({
        sessions,
        check_ins: checkIns,
        now_iso: nowIso,
        time_zone: activeTimeZone,
        range_days: calendarRange,
      }),
    [sessions, checkIns, nowIso, activeTimeZone, calendarRange],
  )

  const mobilityStreak = useMemo(
    () =>
      computeMobilityDecompressionStreak({
        sessions,
        now_iso: nowIso,
        time_zone: activeTimeZone,
      }),
    [sessions, nowIso, activeTimeZone],
  )

  const heatmapReport = useMemo(
    () =>
      buildDiscomfortHeatmap({
        check_ins: checkIns,
        now_iso: nowIso,
        window_days: heatmapWindow,
        time_zone: activeTimeZone,
      }),
    [checkIns, nowIso, heatmapWindow, activeTimeZone],
  )

  const statusClasses =
    diagnostics.status === 'improving'
      ? 'border-emerald-500/70 bg-emerald-950/30 text-emerald-100'
      : diagnostics.status === 'declining_or_fatigued'
        ? 'border-orange-500/75 bg-orange-950/35 text-orange-100'
        : diagnostics.status === 'steady'
          ? 'border-sky-500/60 bg-sky-950/25 text-sky-100'
          : 'border-neutral-800 bg-neutral-900 text-neutral-100'

  const statusBadgeClasses =
    diagnostics.status === 'improving'
      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
      : diagnostics.status === 'declining_or_fatigued'
        ? 'border-orange-400/75 bg-orange-500/20 text-orange-200'
        : diagnostics.status === 'steady'
          ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
          : 'border-neutral-700 bg-neutral-950 text-neutral-300'

  const statusBadgeText =
    diagnostics.status === 'improving'
      ? 'Mejorando'
      : diagnostics.status === 'declining_or_fatigued'
        ? 'Retroceso / Fatiga'
        : diagnostics.status === 'steady'
          ? 'Rango estable'
          : 'Base inicial'

  return (
    <div className="space-y-6">
      {/* Cabecera de Analítica + preferencia de Zona Horaria local */}
      <section className="flex flex-col gap-3 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="space-y-1">
          <h2 className="text-lg font-black tracking-tight text-neutral-50">
            Evolución y Analítica Ancestral (100 % local)
          </h2>
          <p className="text-xs text-neutral-400">
            {sessions.length} sesiones y {checkIns.length} check-ins corporales
            analizados localmente en IndexedDB, sin conexión ni telemetría.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <button
            type="button"
            onClick={() => setShowFitnessTestModal(true)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-sky-400/60 bg-sky-950/40 px-4 py-2 text-xs font-bold text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-950/70"
          >
            <Timer className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Test de estado físico
          </button>

          <div className="flex flex-col gap-1 sm:min-w-64">
            <label
              htmlFor="analytics-timezone-select"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400"
            >
              <Globe className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Zona horaria para días locales
            </label>
            <select
              id="analytics-timezone-select"
              value={etapa4Prefs.analytics_timezone ?? '__auto__'}
              onChange={(e) => {
                const val = e.target.value
                onChangeTimeZone(val === '__auto__' ? null : val)
              }}
              className="min-h-11 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs font-semibold text-neutral-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="__auto__">
                Automática del dispositivo ({detectedTz})
              </option>
              {etapa4Prefs.analytics_timezone !== null &&
                !COMMON_IANA_TIME_ZONES.some(
                  (tz) => tz.id === etapa4Prefs.analytics_timezone,
                ) && (
                  <option value={etapa4Prefs.analytics_timezone}>
                    {etapa4Prefs.analytics_timezone} (personalizada)
                  </option>
                )}
              {COMMON_IANA_TIME_ZONES.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loadWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/60 bg-amber-950/35 px-4 py-3 text-xs text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{loadWarning}</span>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-8 text-center text-sm text-neutral-300">
          Calculando analítica ancestral local...
        </div>
      ) : (
        <>
          {/* 1. Diagnóstico longitudinal de estado físico */}
          <section
            aria-label="Diagnóstico longitudinal de estado físico"
            className={`space-y-4 rounded-2xl border-2 p-4 sm:p-5 ${statusClasses}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {diagnostics.status === 'improving' ? (
                  <TrendingUp
                    className="h-6 w-6 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                ) : diagnostics.status === 'declining_or_fatigued' ? (
                  <TrendingDown
                    className="h-6 w-6 shrink-0 text-orange-300"
                    aria-hidden="true"
                  />
                ) : (
                  <Activity
                    className="h-6 w-6 shrink-0 text-sky-300"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider opacity-80">
                    Diagnóstico longitudinal
                  </span>
                  <h3 className="text-lg font-black">{diagnostics.headline}</h3>
                </div>
              </div>

              <span
                className={`rounded-full border px-3 py-1 text-xs font-black ${statusBadgeClasses}`}
              >
                {statusBadgeText}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-neutral-200">
              {diagnostics.summary}
            </p>

            {diagnostics.dimensions.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {diagnostics.dimensions.map((dim) => (
                  <div
                    key={dim.key}
                    className="rounded-xl border border-neutral-800 bg-neutral-950/85 p-3 text-xs"
                  >
                    <span className="block text-[11px] font-semibold text-neutral-400">
                      {dim.label}
                    </span>
                    <strong className="mt-0.5 block text-sm font-black text-neutral-50">
                      {dim.current_value}
                    </strong>
                    <span
                      className={`mt-1 block text-[11px] font-semibold ${
                        dim.tone === 'positive'
                          ? 'text-emerald-300'
                          : dim.tone === 'caution'
                            ? 'text-orange-300'
                            : 'text-neutral-300'
                      }`}
                    >
                      {dim.delta_label}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {diagnostics.early_warnings.length > 0 && (
              <div className="space-y-2 border-t border-neutral-800/80 pt-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Alertas tempranas y recomendaciones
                </h4>
                <ul className="space-y-2">
                  {diagnostics.early_warnings.map((warning) => (
                    <li
                      key={warning.code}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                        warning.severity === 'alert'
                          ? 'border-rose-500/60 bg-rose-950/35 text-rose-100'
                          : warning.severity === 'caution'
                            ? 'border-amber-500/50 bg-amber-950/30 text-amber-100'
                            : 'border-sky-500/40 bg-sky-950/25 text-sky-100'
                      }`}
                    >
                      {warning.severity === 'info' ? (
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <ShieldAlert
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div className="space-y-0.5">
                        <strong className="block font-bold">
                          {warning.title}
                        </strong>
                        <p className="text-neutral-200">{warning.detail}</p>
                        <p className="font-semibold text-amber-200">
                          Acción: {warning.action}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* 2. Test de estado físico y comparativa de rendimiento real */}
          <FitnessTestSummarySection
            evaluation={fitnessEvaluation}
            timeZone={activeTimeZone}
            onOpenModal={() => setShowFitnessTestModal(true)}
          />

          {/* 3. Calibración progresiva, impactos (+10-15 %) y Retesteo */}
          <CalibrationControlPanel
            calibration={calibration}
            recalibrationLog={etapa4Prefs.recalibration_log}
            timeZone={activeTimeZone}
            suggestRecalibration={diagnostics.suggest_recalibration}
            suggestedReason={diagnostics.recalibration_reason}
            onApplyRetestPreset={onApplyRetestPreset}
          />

          {/* 3. Racha de movilidad y descompresión (Fase 1 + Fase 3) */}
          <section
            aria-label="Racha de movilidad y descompresión"
            className="space-y-3 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame
                  className="h-5 w-5 text-emerald-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-base font-black text-neutral-50">
                    Racha de movilidad y descompresión
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Sesiones activas consecutivas completando Fase 1 (Acecho DNS)
                    + Fase 3 (Descompresión Felina). Nivel 0 (Hibernación) no
                    rompe la racha.
                  </p>
                </div>
              </div>
              {mobilityStreak.last_complete_day && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  Última completa: {mobilityStreak.last_complete_day}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
                <span className="block text-[11px] font-semibold text-neutral-400">
                  Racha actual
                </span>
                <strong className="mt-0.5 block text-2xl font-black text-emerald-300">
                  {mobilityStreak.current_session_streak}
                </strong>
                <span className="text-[11px] text-neutral-400">
                  sesiones seguidas
                </span>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
                <span className="block text-[11px] font-semibold text-neutral-400">
                  Mejor racha histórica
                </span>
                <strong className="mt-0.5 block text-2xl font-black text-amber-300">
                  {mobilityStreak.best_session_streak}
                </strong>
                <span className="text-[11px] text-neutral-400">
                  sesiones seguidas
                </span>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
                <span className="block text-[11px] font-semibold text-neutral-400">
                  Cumplimiento (28 d)
                </span>
                <strong className="mt-0.5 block text-2xl font-black text-neutral-50">
                  {mobilityStreak.compliance_pct_last_28d !== null
                    ? `${mobilityStreak.compliance_pct_last_28d} %`
                    : '—'}
                </strong>
                <span className="text-[11px] text-neutral-400">
                  {mobilityStreak.complete_sessions_last_28d}/
                  {mobilityStreak.active_sessions_last_28d} sesiones
                </span>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
                <span className="block text-[11px] font-semibold text-neutral-400">
                  Días con movilidad (28 d)
                </span>
                <strong className="mt-0.5 block text-2xl font-black text-sky-300">
                  {mobilityStreak.complete_days_last_28d}
                </strong>
                <span className="text-[11px] text-neutral-400">
                  de {mobilityStreak.active_days_last_28d} días activos
                </span>
              </div>
            </div>
          </section>

          {/* 4. Calendario de ritmos biológicos y ventanas 48–72 h */}
          <section
            aria-label="Calendario de ritmos biológicos"
            className="rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5"
          >
            <BiologicalCalendar
              report={calendarReport}
              rangeDays={calendarRange}
              onChangeRangeDays={setCalendarRange}
            />
          </section>

          {/* 5. Mapa de calor de molestias recurrentes (10 zonas) */}
          <section
            aria-label="Mapa de calor de molestias recurrentes"
            className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-5 w-5 text-orange-400"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-base font-black text-neutral-50">
                    Mapa de calor de molestias recurrentes (10 zonas)
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Basado en {heatmapReport.total_check_ins} check-in
                    {heatmapReport.total_check_ins === 1 ? '' : 's'} corporal
                    {heatmapReport.total_check_ins === 1 ? '' : 'es'} en la
                    ventana seleccionada.
                  </p>
                </div>
              </div>

              <div
                role="group"
                aria-label="Ventana del mapa de calor"
                className="flex flex-wrap gap-1.5"
              >
                {([14, 30, 90, 'all'] as const).map((win) => (
                  <button
                    key={String(win)}
                    type="button"
                    aria-pressed={heatmapWindow === win}
                    onClick={() => setHeatmapWindow(win)}
                    className={`min-h-10 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      heatmapWindow === win
                        ? 'border-amber-400 bg-amber-400 text-neutral-950'
                        : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
                    }`}
                  >
                    {win === 'all' ? 'Todo' : `${win} d`}
                  </button>
                ))}
              </div>
            </div>

            {heatmapReport.total_check_ins === 0 ? (
              <p className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 text-xs text-neutral-400">
                Aún no hay check-ins corporales registrados en esta ventana. Cada
                vez que generes una sesión diaria en <strong>Hoy</strong>, el
                semáforo de 10 zonas alimentará automáticamente este mapa de
                calor.
              </p>
            ) : (
              <BodyHeatmapSvg report={heatmapReport} />
            )}
          </section>
        </>
      )}

      {showFitnessTestModal && (
        <FitnessTestModal
          evaluation={fitnessEvaluation}
          tests={etapa4Prefs.fitness_tests}
          timeZone={activeTimeZone}
          onSaveTest={onSaveFitnessTest}
          onDeleteTest={onDeleteFitnessTest}
          onClose={() => setShowFitnessTestModal(false)}
        />
      )}
    </div>
  )
}
