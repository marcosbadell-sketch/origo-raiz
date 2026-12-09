import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  ANATOMICAL_REGIONS,
  ANATOMY_VIEW_LABELS,
  computeZoneStatusForRegionChange,
  getAnatomicalRegionById,
  getDefaultRegionForBodyZone,
  mapBodyZones,
  resolveEffectiveRegionStatuses,
  type AnatomicalRegion,
} from '../data/bodyAnatomy'
import {
  BODY_ZONES,
  ZONE_STATUSES,
  type BodyZone,
  type BodyZoneStatusMap,
  type RatingScale1To5,
  type ZoneStatus,
} from '../types/domain'
import {
  DualBodyAnatomySvg,
  type BodyZoneVisualStyle,
} from './DualBodyAnatomySvg'
import { BODY_ZONE_LABELS } from './libraryMeta'
import {
  ENERGY_SCALE_LABELS,
  SLEEP_SCALE_LABELS,
  ZONE_STATUS_META,
} from './sessionMeta'

const RATING_VALUES: readonly RatingScale1To5[] = [1, 2, 3, 4, 5]

const STATUS_HEX_COLORS: Readonly<
  Record<ZoneStatus, { fill: string; textOnFill: string }>
> = {
  0: { fill: '#10b981', textOnFill: '#0a0a0a' },
  1: { fill: '#facc15', textOnFill: '#0a0a0a' },
  2: { fill: '#f97316', textOnFill: '#0a0a0a' },
  3: { fill: '#f43f5e', textOnFill: '#ffffff' },
}

const STATUS_SHORT_ACTION: Readonly<Record<ZoneStatus, string>> = {
  0: 'Fresco · normal',
  1: 'Agujetas leves',
  2: 'Sustituir + flushing',
  3: 'Bloqueo absoluto',
}

export interface BodyTrafficLightSelectorProps {
  zonesStatus: BodyZoneStatusMap
  sleepQuality: RatingScale1To5
  perceivedEnergy: RatingScale1To5
  notes: string
  onZoneChange: (zone: BodyZone, status: ZoneStatus) => void
  onResetAllGreen: () => void
  onSleepChange: (value: RatingScale1To5) => void
  onEnergyChange: (value: RatingScale1To5) => void
  onNotesChange: (value: string) => void
}

export function BodyTrafficLightSelector({
  zonesStatus,
  sleepQuality,
  perceivedEnergy,
  notes,
  onZoneChange,
  onResetAllGreen,
  onSleepChange,
  onEnergyChange,
  onNotesChange,
}: BodyTrafficLightSelectorProps) {
  const [selectedRegionId, setSelectedRegionId] = useState<string>(
    () => getDefaultRegionForBodyZone('shoulders').id,
  )
  const [localRegionStatuses, setLocalRegionStatuses] = useState<
    Record<string, ZoneStatus>
  >({})

  const selectedRegion: AnatomicalRegion =
    getAnatomicalRegionById(selectedRegionId) ??
    getDefaultRegionForBodyZone('shoulders')
  const selectedZone: BodyZone = selectedRegion.zone

  const counts: Record<ZoneStatus, number> = { 0: 0, 1: 0, 2: 0, 3: 0 }
  for (const zone of BODY_ZONES) {
    counts[zonesStatus[zone]] += 1
  }

  const buildVisualForStatus = (status: ZoneStatus): BodyZoneVisualStyle => {
    const meta = ZONE_STATUS_META[status]
    const palette = STATUS_HEX_COLORS[status]
    return {
      fill: palette.fill,
      fillOpacity: status === 0 ? 0.24 : 0.78,
      badgeText: meta.code,
      badgeTextColor: palette.textOnFill,
      isHighlighted: status > 0,
      ariaStatus: `${meta.code} ${meta.label} (${meta.shortDescription})`,
    }
  }

  const effectiveRegionStatuses = resolveEffectiveRegionStatuses(
    zonesStatus,
    localRegionStatuses,
  )

  const zoneVisuals: Record<BodyZone, BodyZoneVisualStyle> = mapBodyZones(
    (zone) => buildVisualForStatus(zonesStatus[zone]),
  )

  const regionVisuals: Record<string, BodyZoneVisualStyle> = {}
  for (const region of ANATOMICAL_REGIONS) {
    regionVisuals[region.id] = buildVisualForStatus(
      effectiveRegionStatuses[region.id] ?? 0,
    )
  }

  const activeStatus: ZoneStatus =
    effectiveRegionStatuses[selectedRegion.id] ?? 0

  const handleSelectRegion = (region: AnatomicalRegion) => {
    setSelectedRegionId(region.id)
  }

  const handleSelectedRegionStatusChange = (nextStatus: ZoneStatus) => {
    const change = computeZoneStatusForRegionChange(
      zonesStatus,
      localRegionStatuses,
      selectedRegion.id,
      nextStatus,
    )
    if (!change) {
      return
    }
    setLocalRegionStatuses(change.nextRegionStatuses)
    onZoneChange(change.zone, change.nextZoneStatus)
  }

  const handleResetAll = () => {
    setLocalRegionStatuses({})
    onResetAllGreen()
  }

  return (
    <section className="space-y-5 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-neutral-50">
            Check-in Pre-Sesión — Semáforo Corporal (10 zonas)
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Pulsa sobre cualquier músculo o articulación en{' '}
            <strong className="text-neutral-200">Frente</strong> o{' '}
            <strong className="text-neutral-200">Espaldas</strong> y marca su
            grado en el selector de abajo: Verde (0) = normal · Amarillo (1) =
            agujetas leves · Naranja (2) = molestia · Rojo (3) = dolor agudo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:border-emerald-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reiniciar a Verde
        </button>
      </div>

      <div
        className="flex flex-wrap gap-2"
        aria-label="Resumen de zonas por color"
      >
        {ZONE_STATUSES.map((status) => {
          const meta = ZONE_STATUS_META[status]
          return (
            <span
              key={status}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${meta.badgeClasses}`}
            >
              <span>
                {meta.code} {meta.label}:
              </span>
              <span>{counts[status]}</span>
            </span>
          )
        })}
      </div>

      {/* Muñeco anatómico doble interactivo: Vista de Frente + Vista de Espaldas */}
      <DualBodyAnatomySvg
        zoneVisuals={zoneVisuals}
        regionVisuals={regionVisuals}
        selectedRegionId={selectedRegion.id}
        onSelectRegion={handleSelectRegion}
        ariaLabel="Muñeco anatómico interactivo de frente y de espaldas para el semáforo corporal"
      />

      {/* Selector de grado integrado de forma natural en el flujo (sin superponerse a las figuras) */}
      <div
        role="region"
        aria-label={`Grado para ${selectedRegion.label} (${BODY_ZONE_LABELS[selectedZone]})`}
        className="space-y-3 rounded-2xl border border-neutral-700 bg-neutral-950 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                {ANATOMY_VIEW_LABELS[selectedRegion.view]}
              </span>
              {selectedRegion.plane_tag && (
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    selectedRegion.view === 'front'
                      ? 'border-sky-500/50 bg-sky-950/40 text-sky-200'
                      : 'border-violet-400/50 bg-violet-950/40 text-violet-200'
                  }`}
                >
                  {selectedRegion.plane_tag}
                </span>
              )}
              <span className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-neutral-300">
                Semáforo: {BODY_ZONE_LABELS[selectedZone]}
              </span>
            </div>
            <h3 className="text-base font-black text-neutral-50">
              {selectedRegion.full_label}
            </h3>
          </div>

          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${ZONE_STATUS_META[activeStatus].badgeClasses}`}
          >
            {ZONE_STATUS_META[activeStatus].code}{' '}
            {ZONE_STATUS_META[activeStatus].label}
          </span>
        </div>

        <div
          role="group"
          aria-label={`Estado de ${selectedRegion.label} (${BODY_ZONE_LABELS[selectedZone]})`}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {ZONE_STATUSES.map((status) => {
            const meta = ZONE_STATUS_META[status]
            const isActive = activeStatus === status
            return (
              <button
                key={status}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectedRegionStatusChange(status)}
                className={`min-h-12 rounded-xl border-2 px-2.5 py-2 text-left transition-colors ${
                  isActive
                    ? meta.activeClasses
                    : 'border-neutral-800 bg-neutral-900 font-semibold text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <span className="block text-xs font-black leading-tight">
                  {meta.code} · {meta.label}
                </span>
                <span
                  className={`mt-0.5 block text-[10px] leading-tight ${
                    isActive ? 'opacity-90' : 'text-neutral-400'
                  }`}
                >
                  {STATUS_SHORT_ACTION[status]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-neutral-800 pt-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-neutral-100">
              Calidad de sueño (1–5)
            </span>
            <span className="text-xs font-semibold text-amber-300">
              {SLEEP_SCALE_LABELS[sleepQuality]}
            </span>
          </div>
          <div
            role="group"
            aria-label="Calidad de sueño"
            className="grid grid-cols-5 gap-1.5"
          >
            {RATING_VALUES.map((value) => {
              const active = sleepQuality === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSleepChange(value)}
                  className={`min-h-11 rounded-xl border text-sm font-bold transition-colors ${
                    active
                      ? 'border-amber-400 bg-amber-400 text-neutral-950'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-600'
                  }`}
                >
                  {value}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-neutral-100">
              Energía percibida (1–5)
            </span>
            <span className="text-xs font-semibold text-amber-300">
              {ENERGY_SCALE_LABELS[perceivedEnergy]}
            </span>
          </div>
          <div
            role="group"
            aria-label="Energía percibida"
            className="grid grid-cols-5 gap-1.5"
          >
            {RATING_VALUES.map((value) => {
              const active = perceivedEnergy === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onEnergyChange(value)}
                  className={`min-h-11 rounded-xl border text-sm font-bold transition-colors ${
                    active
                      ? 'border-amber-400 bg-amber-400 text-neutral-950'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-600'
                  }`}
                >
                  {value}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="checkin-notes"
          className="block text-xs font-bold uppercase tracking-wider text-neutral-400"
        >
          Notas breves del check-in (opcional)
        </label>
        <textarea
          id="checkin-notes"
          rows={2}
          maxLength={1000}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Ej. Viaje largo ayer, rigidez matutina en gemelos..."
          className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
        />
      </div>
    </section>
  )
}
