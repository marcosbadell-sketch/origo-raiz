import { CalendarDays, CheckCircle2, MapPin, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { getExerciseById } from '../data/exercises'
import type {
  BiologicalCalendarReport,
  CalendarDayCell,
  CalendarRangeDays,
} from '../engine/ancestralAnalytics'
import {
  computeSessionAverageRpe,
  parseSessionBlockReps,
  parseSessionGpsMetrics,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRetestMarker,
  parseSessionRunQuality,
} from '../engine/sessionIntensity'
import { formatGpsPaceMinPerKm } from '../engine/workoutGps'
import type { TrainingLevel } from '../types/domain'
import {
  POST_SESSION_FEELING_LABELS,
  RETEST_PRESET_LABELS,
  RUN_EFFORT_QUALITY_META,
  TRAINING_LEVEL_FULL_META,
} from './sessionMeta'

export interface BiologicalCalendarProps {
  report: BiologicalCalendarReport
  rangeDays: CalendarRangeDays
  onChangeRangeDays: (range: CalendarRangeDays) => void
}

const WEEKDAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const

const LEVEL_CELL_CLASSES: Readonly<Record<TrainingLevel, string>> = {
  0: 'border-sky-500/70 bg-sky-950/60 text-sky-100',
  1: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-100',
  2: 'border-amber-400/70 bg-amber-950/55 text-amber-100',
  3: 'border-orange-400 bg-orange-500/30 text-orange-100',
}

function formatDayShort(calendarDay: string): string {
  return calendarDay.slice(8, 10)
}

export function BiologicalCalendar({
  report,
  rangeDays,
  onChangeRangeDays,
}: BiologicalCalendarProps) {
  const [selectedState, setSelectedState] = useState<{
    timeZone: string
    day: string
  } | null>(null)

  const selectedDayKey =
    selectedState !== null && selectedState.timeZone === report.time_zone
      ? selectedState.day
      : report.today_day

  const selectedCell: CalendarDayCell =
    report.days.find((d) => d.day === selectedDayKey) ??
    report.days[report.days.length - 1]

  const firstWeekday = report.days[0]?.weekday_iso ?? 1
  const leadingEmptySlots = firstWeekday - 1
  const dist = report.level_distribution
  const totalForBar = Math.max(1, dist.total)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays
            className="h-5 w-5 text-amber-400"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-black text-neutral-50">
              Calendario de ritmos biológicos y ventanas 48–72 h
            </h3>
            <p className="text-xs text-neutral-400">
              Agrupado en zona horaria <strong>{report.time_zone}</strong> (
              {report.start_day} a {report.end_day})
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Rango del calendario"
          className="flex gap-1.5"
        >
          {([28, 56, 84] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={rangeDays === option}
              onClick={() => onChangeRangeDays(option)}
              className={`min-h-10 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                rangeDays === option
                  ? 'border-amber-400 bg-amber-400 text-neutral-950'
                  : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
              }`}
            >
              {option} d
            </button>
          ))}
        </div>
      </div>

      {/* Barra de equilibrio ancestral N3 / N2 / N1 / N0 + Cumplimiento 48-72h */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-300">
              Equilibrio León / Tribu / Bebé / Hibernación
            </span>
            <span className="text-neutral-400">{dist.total} sesiones</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-900">
            {dist.total > 0 && (
              <>
                <div
                  style={{ width: `${(dist.level3 / totalForBar) * 100}%` }}
                  className="bg-orange-400"
                  title={`Nivel 3 (La Caza): ${dist.level3}`}
                />
                <div
                  style={{ width: `${(dist.level2 / totalForBar) * 100}%` }}
                  className="bg-amber-300"
                  title={`Nivel 2 (Exploración Tribal): ${dist.level2}`}
                />
                <div
                  style={{ width: `${(dist.level1 / totalForBar) * 100}%` }}
                  className="bg-emerald-400"
                  title={`Nivel 1 (Forrajeo): ${dist.level1}`}
                />
                <div
                  style={{ width: `${(dist.level0 / totalForBar) * 100}%` }}
                  className="bg-sky-400"
                  title={`Nivel 0 (Hibernación): ${dist.level0}`}
                />
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-neutral-300">
            <span className="text-orange-300 font-bold">
              N3 La Caza: {dist.level3}
            </span>
            <span className="text-amber-300 font-bold">
              N2 Tribu: {dist.level2}
            </span>
            <span className="text-emerald-300 font-bold">
              N1 Bebé: {dist.level1}
            </span>
            <span className="text-sky-300 font-bold">
              N0 Hib.: {dist.level0}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs">
          <span className="block font-bold text-neutral-300">
            Separación biológica 48–72 h en Nivel 3 (La Caza)
          </span>
          {report.level3_spacing.pairs_evaluated > 0 ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2">
                <strong className="text-lg font-black text-amber-300">
                  {report.level3_spacing.compliance_48h_pct} %
                </strong>
                <span className="text-neutral-300">
                  cumplen &gt;= 48 h ({report.level3_spacing.respected_48h_count}
                  /{report.level3_spacing.pairs_evaluated} intervalos)
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Media entre cazas:{' '}
                <strong>{report.level3_spacing.avg_hours_between_l3} h</strong> ·{' '}
                {report.level3_spacing.respected_72h_count} intervalos &gt;= 72 h.
              </p>
            </>
          ) : (
            <p className="text-neutral-400">
              {report.level3_spacing.total_l3_sessions === 1
                ? '1 sesión de La Caza en este periodo. Al completar la siguiente mediremos tu separación real.'
                : 'Sin sesiones de Nivel 3 (La Caza) en este periodo.'}
            </p>
          )}
        </div>
      </div>

      {/* Cuadrícula calendario L-D */}
      <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-3">
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-neutral-400">
          {WEEKDAY_HEADERS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingEmptySlots }).map((_, idx) => (
            <div key={`pad-${idx}`} aria-hidden="true" className="min-h-12" />
          ))}

          {report.days.map((cell) => {
            const isSelected = selectedCell?.day === cell.day
            const baseColor =
              cell.highest_level !== null
                ? LEVEL_CELL_CLASSES[cell.highest_level]
                : cell.l3_recovery_band === 'hard_48h'
                  ? 'border-orange-500/40 bg-orange-950/20 text-neutral-300'
                  : cell.l3_recovery_band === 'optimal_72h'
                    ? 'border-amber-500/35 bg-amber-950/15 text-neutral-300'
                    : 'border-neutral-800 bg-neutral-900/60 text-neutral-400'

            return (
              <button
                key={cell.day}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${cell.day}: ${cell.highest_level !== null ? TRAINING_LEVEL_FULL_META[cell.highest_level].shortLabel : 'sin sesión'}${cell.l3_recovery_band === 'hard_48h' ? ', ventana obligatoria 48 h' : cell.l3_recovery_band === 'optimal_72h' ? ', margen 48–72 h' : ''}`}
                onClick={() =>
                  setSelectedState({ timeZone: report.time_zone, day: cell.day })
                }
                className={`relative flex min-h-12 flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors ${baseColor} ${
                  isSelected
                    ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-neutral-950'
                    : ''
                }`}
              >
                <span className="flex w-full items-center justify-between text-[10px] font-bold">
                  <span>{formatDayShort(cell.day)}</span>
                  {cell.is_today && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  )}
                </span>

                <span className="text-xs font-black">
                  {cell.highest_level !== null
                    ? `N${cell.highest_level}`
                    : cell.l3_recovery_band === 'hard_48h'
                      ? '48h'
                      : cell.l3_recovery_band === 'optimal_72h'
                        ? '72h'
                        : '·'}
                </span>

                <span className="flex items-center gap-0.5">
                  {cell.mobility_complete === true && (
                    <span
                      title="Movilidad y descompresión completas"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                    />
                  )}
                  {cell.mobility_complete === false && (
                    <span
                      title="Descompresión o Acecho incompleto"
                      className="h-1.5 w-1.5 rounded-full bg-rose-400"
                    />
                  )}
                  {cell.max_zone_status !== null && cell.max_zone_status >= 2 && (
                    <span
                      title="Check-in con zona en Naranja/Rojo"
                      className="h-1.5 w-1.5 rounded-full bg-orange-400"
                    />
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-3 pt-1 text-[10px] text-neutral-400">
          <span>
            <strong className="text-orange-300">48h</strong> = ventana obligatoria
            post-La Caza
          </span>
          <span>
            <strong className="text-amber-300">72h</strong> = margen tendinoso
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Fase 1 + 3
            completas
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-orange-400" /> Zona
            Naranja/Rojo
          </span>
        </div>
      </div>

      {/* Detalle del día seleccionado */}
      {selectedCell && (
        <div className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-950 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-black text-neutral-100">
              Detalle del día {selectedCell.day}
              {selectedCell.is_today ? ' (Hoy)' : ''}
            </h4>
            {selectedCell.l3_recovery_band !== 'none' && (
              <span className="rounded-full border border-orange-500/50 bg-orange-950/40 px-2.5 py-0.5 text-[11px] font-bold text-orange-200">
                {selectedCell.l3_recovery_band === 'hard_48h'
                  ? 'Ventana obligatoria 48 h post-La Caza'
                  : 'Margen de seguridad 48–72 h'}
              </span>
            )}
          </div>

          {selectedCell.sessions.length === 0 ? (
            <p className="text-neutral-400">
              Sin sesiones registradas este día
              {selectedCell.check_ins.length > 0
                ? ` (${selectedCell.check_ins.length} check-in corporal registrado).`
                : '.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {selectedCell.sessions.map((session) => {
                const meta = TRAINING_LEVEL_FULL_META[session.level_executed]
                const avgRpe = computeSessionAverageRpe(session.blocks)
                const parsed = parseSessionIntensityNotes(session.notes)
                const blockReps = Object.entries(
                  parseSessionBlockReps(session.notes),
                )
                const paceDrops = Object.entries(
                  parseSessionPaceDrops(session.notes),
                )
                const runQuality = Object.entries(
                  parseSessionRunQuality(session.notes),
                )
                const gpsMetrics = Object.entries(
                  parseSessionGpsMetrics(session.notes),
                )
                const retestPreset = parseSessionRetestMarker(session.notes)

                return (
                  <li
                    key={session.id}
                    className="space-y-1.5 rounded-lg border border-neutral-800 bg-neutral-900 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badgeClasses}`}
                      >
                        {meta.shortLabel} · {meta.title}
                      </span>
                      <span className="font-semibold text-neutral-200">
                        {
                          POST_SESSION_FEELING_LABELS[
                            session.post_session_feeling
                          ]
                        }
                      </span>
                      {avgRpe !== null && (
                        <span className="text-orange-200 font-bold">
                          RPE {avgRpe}
                        </span>
                      )}
                      {retestPreset && (
                        <span className="rounded-md border border-sky-500/50 bg-sky-950/40 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                          Retesteo · {RETEST_PRESET_LABELS[retestPreset]}
                        </span>
                      )}
                      {session.level_executed >= 1 && (
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          {session.completed_decompression ? (
                            <>
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-emerald-400"
                                aria-hidden="true"
                              />
                              <span className="text-emerald-300">
                                Descompresión OK
                              </span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert
                                className="h-3.5 w-3.5 text-amber-400"
                                aria-hidden="true"
                              />
                              <span className="text-amber-300">
                                Sin descompresión
                              </span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    {(blockReps.length > 0 ||
                      paceDrops.length > 0 ||
                      runQuality.length > 0 ||
                      gpsMetrics.length > 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {blockReps.map(([exId, count]) => (
                          <span
                            key={`cal-rep-${exId}`}
                            className="rounded border border-neutral-700 bg-neutral-950 px-2 py-0.5 text-[11px] text-amber-200"
                          >
                            {getExerciseById(exId)?.name ?? exId}: {count} rep.
                          </span>
                        ))}
                        {paceDrops.map(([exId, drops]) => (
                          <span
                            key={`cal-drop-${exId}`}
                            className="rounded border border-sky-500/40 bg-sky-950/35 px-2 py-0.5 text-[11px] text-sky-200"
                          >
                            {getExerciseById(exId)?.name ?? exId}: {drops}{' '}
                            {drops === 1 ? 'corte' : 'cortes'}
                          </span>
                        ))}
                        {runQuality.map(([exId, q]) => (
                          <span
                            key={`cal-q-${exId}`}
                            className="rounded border border-emerald-500/40 bg-emerald-950/30 px-2 py-0.5 text-[11px] text-emerald-200"
                          >
                            {getExerciseById(exId)?.name ?? exId}:{' '}
                            {RUN_EFFORT_QUALITY_META[q].shortLabel}
                          </span>
                        ))}
                        {gpsMetrics.map(([exId, metric]) => {
                          const pace = formatGpsPaceMinPerKm(
                            metric.distance_m,
                            metric.duration_sec,
                          )
                          return (
                            <span
                              key={`cal-gps-${exId}`}
                              className="inline-flex items-center gap-1 rounded border border-sky-400/45 bg-sky-950/40 px-2 py-0.5 text-[11px] text-sky-100"
                            >
                              <MapPin
                                className="h-3 w-3 shrink-0 text-sky-300"
                                aria-hidden="true"
                              />
                              {getExerciseById(exId)?.name ?? exId}:{' '}
                              {metric.distance_m} m · {metric.duration_sec} s
                              {pace ? ` (${pace})` : ''}
                            </span>
                          )
                        })}
                      </div>
                    )}

                    {parsed.user_notes.length > 0 && (
                      <p className="text-neutral-300">{parsed.user_notes}</p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
