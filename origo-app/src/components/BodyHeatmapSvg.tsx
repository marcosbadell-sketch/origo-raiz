import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import {
  ANATOMY_VIEW_LABELS,
  getAnatomicalRegionById,
  getDefaultRegionForBodyZone,
  mapBodyZones,
  type AnatomicalRegion,
} from '../data/bodyAnatomy'
import type {
  DiscomfortHeatmapReport,
  ZoneHeatmapStats,
} from '../engine/ancestralAnalytics'
import { BODY_ZONE_LABELS, type BodyZone } from '../types/domain'
import {
  DualBodyAnatomySvg,
  type BodyZoneVisualStyle,
} from './DualBodyAnatomySvg'

export interface BodyHeatmapSvgProps {
  report: DiscomfortHeatmapReport
}

const HEAT_PALETTE: Readonly<
  Record<0 | 1 | 2 | 3 | 4, { fill: string; textOnFill: string }>
> = {
  0: { fill: '#10b981', textOnFill: '#0a0a0a' },
  1: { fill: '#fde047', textOnFill: '#0a0a0a' },
  2: { fill: '#fbbf24', textOnFill: '#0a0a0a' },
  3: { fill: '#f97316', textOnFill: '#0a0a0a' },
  4: { fill: '#f43f5e', textOnFill: '#ffffff' },
}

const HEAT_BADGE_CLASSES: Readonly<Record<0 | 1 | 2 | 3 | 4, string>> = {
  0: 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200',
  1: 'border-yellow-400/50 bg-yellow-950/40 text-yellow-200',
  2: 'border-amber-400/60 bg-amber-950/50 text-amber-200',
  3: 'border-orange-500/70 bg-orange-950/60 text-orange-200',
  4: 'border-rose-500/75 bg-rose-950/65 text-rose-200',
}

const HEAT_LABELS: Readonly<Record<0 | 1 | 2 | 3 | 4, string>> = {
  0: 'Fresco',
  1: 'Leve ocasional',
  2: 'Recurrente moderado',
  3: 'Alerta articular',
  4: 'Zona crítica frecuente',
}

export function BodyHeatmapSvg({ report }: BodyHeatmapSvgProps) {
  const defaultZone: BodyZone = report.ranked_zones[0]?.zone ?? 'knees'
  const [userRegionId, setUserRegionId] = useState<string | null>(null)

  const selectedRegion: AnatomicalRegion =
    (userRegionId !== null ? getAnatomicalRegionById(userRegionId) : null) ??
    getDefaultRegionForBodyZone(defaultZone)
  const selectedZone: BodyZone = selectedRegion.zone

  const activeStats: ZoneHeatmapStats =
    report.zones[selectedZone] ?? report.zones[defaultZone]

  const zoneVisuals: Record<BodyZone, BodyZoneVisualStyle> = mapBodyZones(
    (zone) => {
      const stats = report.zones[zone]
      const palette = HEAT_PALETTE[stats.heat_level]
      return {
        fill: palette.fill,
        fillOpacity: stats.heat_level === 0 ? 0.24 : 0.78,
        badgeText: `${stats.discomfort_pct}%`,
        badgeTextColor: palette.textOnFill,
        isHighlighted: stats.heat_level > 0,
        ariaStatus: `${HEAT_LABELS[stats.heat_level]} (${stats.discomfort_pct} % de check-ins con molestia)`,
      }
    },
  )

  return (
    <div className="space-y-4">
      {/* Mapa anatómico doble Frente + Espaldas con selección individual limpia */}
      <DualBodyAnatomySvg
        zoneVisuals={zoneVisuals}
        selectedRegionId={selectedRegion.id}
        onSelectRegion={(region) => setUserRegionId(region.id)}
        ariaLabel="Mapa de calor anatómico de frente y de espaldas de molestias recurrentes en las 10 zonas"
      />

      {/* Leyenda de severidad */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span
            key={lvl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-neutral-300"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: HEAT_PALETTE[lvl].fill }}
              aria-hidden="true"
            />
            {lvl === 0
              ? 'Verde (0 %)'
              : lvl === 1
                ? 'Leve'
                : lvl === 2
                  ? 'Moderado'
                  : lvl === 3
                    ? 'Alerta'
                    : 'Crítico'}
          </span>
        ))}
      </div>

      {/* Detalle de la región / zona seleccionada + ranking completo de las 10 zonas */}
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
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
                  Semáforo: {BODY_ZONE_LABELS[activeStats.zone]}
                </span>
              </div>
              <h4 className="text-sm font-black text-neutral-50">
                {selectedRegion.full_label}
              </h4>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${HEAT_BADGE_CLASSES[activeStats.heat_level]}`}
            >
              {HEAT_LABELS[activeStats.heat_level]}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
              <span className="block text-[10px] text-emerald-300">Verde</span>
              <strong className="text-sm text-neutral-100">
                {activeStats.green_count}
              </strong>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
              <span className="block text-[10px] text-yellow-300">
                Amarillo
              </span>
              <strong className="text-sm text-neutral-100">
                {activeStats.yellow_count}
              </strong>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
              <span className="block text-[10px] text-orange-300">Naranja</span>
              <strong className="text-sm text-neutral-100">
                {activeStats.orange_count}
              </strong>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-2">
              <span className="block text-[10px] text-rose-300">Rojo</span>
              <strong className="text-sm text-neutral-100">
                {activeStats.red_count}
              </strong>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-neutral-300">
            <span>
              Molestia total: <strong>{activeStats.discomfort_pct} %</strong>
            </span>
            <span>
              Naranja/Rojo: <strong>{activeStats.severe_pct} %</strong>
            </span>
            {activeStats.last_affected_day && (
              <span>
                Última alerta: <strong>{activeStats.last_affected_day}</strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-semibold">
              {activeStats.trend === 'worsening' ? (
                <>
                  <TrendingUp
                    className="h-3.5 w-3.5 text-rose-300"
                    aria-hidden="true"
                  />
                  Tendencia al alza
                </>
              ) : activeStats.trend === 'improving' ? (
                <>
                  <TrendingDown
                    className="h-3.5 w-3.5 text-emerald-300"
                    aria-hidden="true"
                  />
                  Mejorando
                </>
              ) : (
                'Tendencia estable'
              )}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {report.ranked_zones.map((z) => {
            const isSelected = z.zone === selectedZone
            return (
              <button
                key={z.zone}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setUserRegionId(getDefaultRegionForBodyZone(z.zone).id)
                }
                className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? 'border-amber-400 bg-neutral-900 text-neutral-50'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 font-bold">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: HEAT_PALETTE[z.heat_level].fill }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{BODY_ZONE_LABELS[z.zone]}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 font-semibold text-neutral-300">
                  {z.severe_count > 0 && (
                    <AlertTriangle
                      className="h-3.5 w-3.5 text-orange-400"
                      aria-hidden="true"
                    />
                  )}
                  {z.discomfort_count > 0
                    ? `${z.discomfort_pct} % (${z.orange_count}N/${z.red_count}R)`
                    : '0 %'}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
