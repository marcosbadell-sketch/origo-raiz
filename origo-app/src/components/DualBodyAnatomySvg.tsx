import {
  ANATOMY_BODY_OUTLINE_PATHS,
  ANATOMY_LANDMARK_PATHS,
  ANATOMY_VIEWBOX,
  ANATOMY_VIEW_LABELS,
  getRegionsByView,
  type AnatomicalRegion,
  type AnatomyShape,
  type AnatomyView,
} from '../data/bodyAnatomy'
import { BODY_ZONE_LABELS, type BodyZone } from '../types/domain'

export interface BodyZoneVisualStyle {
  readonly fill: string
  readonly fillOpacity: number
  readonly badgeText: string
  readonly badgeTextColor: string
  readonly isHighlighted: boolean
  readonly ariaStatus: string
}

export interface DualBodyAnatomySvgProps {
  zoneVisuals: Readonly<Record<BodyZone, BodyZoneVisualStyle>>
  /** Estilos visuales opcionales por región exacta (evita colorear regiones hermanas al marcar 1 región) */
  regionVisuals?: Readonly<Record<string, BodyZoneVisualStyle>>
  /** ID exacto de la única región anatómica seleccionada en las dos vistas */
  selectedRegionId: string
  onSelectRegion: (region: AnatomicalRegion) => void
  ariaLabel?: string
}

function renderAnatomyShape(
  shape: AnatomyShape,
  key: string,
  fill: string,
  fillOpacity: number,
  stroke: string,
  strokeWidth: number,
) {
  if (shape.kind === 'path') {
    return (
      <path
        key={key}
        d={shape.d}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    )
  }

  return (
    <ellipse
      key={key}
      cx={shape.cx}
      cy={shape.cy}
      rx={shape.rx}
      ry={shape.ry}
      transform={
        shape.rotateDeg !== undefined
          ? `rotate(${shape.rotateDeg} ${shape.cx} ${shape.cy})`
          : undefined
      }
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  )
}

function SingleAnatomyFigure({
  view,
  zoneVisuals,
  regionVisuals,
  selectedRegionId,
  onSelectRegion,
}: {
  view: AnatomyView
  zoneVisuals: Readonly<Record<BodyZone, BodyZoneVisualStyle>>
  regionVisuals?: Readonly<Record<string, BodyZoneVisualStyle>>
  selectedRegionId: string
  onSelectRegion: (region: AnatomicalRegion) => void
}) {
  const regions = getRegionsByView(view)
  const viewTitle = ANATOMY_VIEW_LABELS[view]

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-neutral-800 bg-neutral-950/95 p-3">
      <div className="flex w-full items-center justify-between px-1">
        <span className="text-xs font-black uppercase tracking-wider text-amber-300">
          {viewTitle}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            view === 'front'
              ? 'border-sky-500/50 bg-sky-950/50 text-sky-200'
              : 'border-violet-400/50 bg-violet-950/50 text-violet-200'
          }`}
        >
          {view === 'front' ? 'Cara anterior' : 'Cara posterior'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${ANATOMY_VIEWBOX.width} ${ANATOMY_VIEWBOX.height}`}
        role="img"
        aria-label={`${viewTitle} interactiva con zonas musculares y articulares etiquetadas`}
        className="h-auto w-full max-w-[26rem] select-none"
      >
        {/* Eje vertical sutil */}
        <line
          x1="200"
          y1="10"
          x2="200"
          y2="352"
          stroke="#1f1f23"
          strokeWidth="1"
          strokeDasharray="3 4"
          aria-hidden="true"
        />

        {/* Silueta corporal base */}
        <g
          fill="#18181b"
          stroke="#52525b"
          strokeWidth="1.75"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={ANATOMY_BODY_OUTLINE_PATHS.head} />
          <path d={ANATOMY_BODY_OUTLINE_PATHS.body} />
        </g>

        {/* Referencias anatómicas sutiles para distinguir Frente vs. Espaldas */}
        <g
          fill="none"
          stroke="#323238"
          strokeWidth="1.1"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {ANATOMY_LANDMARK_PATHS[view].map((d, idx) => (
            <path key={`${view}-landmark-${idx}`} d={d} />
          ))}
        </g>

        {/* Regiones anatómicas interactivas — solo la región exacta pulsada queda seleccionada */}
        {regions.map((region) => {
          const visual = regionVisuals?.[region.id] ?? zoneVisuals[region.zone]
          const isSelected = region.id === selectedRegionId
          const box = region.label_box
          const boxMidY = box.y + box.height / 2
          const lineStartX = box.side === 'left' ? box.x + box.width : box.x

          const shapeStroke = isSelected ? '#fbbf24' : visual.fill
          const shapeStrokeWidth = isSelected ? 2.1 : 1.15
          const shapeOpacity = isSelected
            ? Math.max(0.62, visual.fillOpacity)
            : visual.fillOpacity

          const pillStroke = isSelected
            ? '#fbbf24'
            : visual.isHighlighted
              ? visual.fill
              : '#3f3f46'
          const pillFill = isSelected ? '#27272a' : '#111113'
          const planeAccentColor =
            region.view === 'front' ? '#38bdf8' : '#c084fc'
          const hasPlaneDifferentiation = region.plane_tag !== undefined

          const badgeWidth = 24
          const badgeHeight = 15
          const badgeX =
            box.side === 'left'
              ? box.x + 4
              : box.x + box.width - badgeWidth - 4
          const badgeY = box.y + (box.height - badgeHeight) / 2
          const textX =
            box.side === 'left' ? badgeX + badgeWidth + 5 : box.x + 6
          const labelFontSize = region.label.length >= 14 ? '8.4' : '9.1'

          return (
            <g
              key={region.id}
              data-region-id={region.id}
              data-body-zone={region.zone}
              data-anatomy-view={region.view}
              data-plane-tag={region.plane_tag}
              data-region-badge={visual.badgeText}
              data-region-highlighted={visual.isHighlighted ? 'true' : 'false'}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${region.full_label} (${BODY_ZONE_LABELS[region.zone]}): ${visual.ariaStatus}`}
              onClick={() => onSelectRegion(region)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelectRegion(region)
                }
              }}
              className="group cursor-pointer outline-none focus:outline-none focus-visible:outline-none"
              style={{ outline: 'none' }}
            >
              {/* Formas musculares / articulares sobre el cuerpo */}
              {region.shapes.map((shape, idx) =>
                renderAnatomyShape(
                  shape,
                  `${region.id}-shape-${idx}`,
                  visual.fill,
                  shapeOpacity,
                  shapeStroke,
                  shapeStrokeWidth,
                ),
              )}

              {/* Trazos anatómicos diferenciados por plano (pliegue anterior vs. olécranon/dorso/corva/Aquiles) */}
              {region.detail_paths && region.detail_paths.length > 0 && (
                <g
                  data-detail-layer={region.id}
                  fill="none"
                  stroke={
                    visual.isHighlighted
                      ? '#09090b'
                      : isSelected
                        ? '#fbbf24'
                        : planeAccentColor
                  }
                  strokeWidth={isSelected ? 1.25 : 1.05}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isSelected ? 0.95 : visual.isHighlighted ? 0.85 : 0.72}
                  pointerEvents="none"
                >
                  {region.detail_paths.map((d, idx) => (
                    <path key={`${region.id}-detail-${idx}`} d={d} />
                  ))}
                </g>
              )}

              {/* Halo oscuro + línea guía limpia hacia la etiqueta */}
              <line
                x1={lineStartX}
                y1={boxMidY}
                x2={region.anchor.x}
                y2={region.anchor.y}
                stroke="#09090b"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.7"
              />
              <line
                x1={lineStartX}
                y1={boxMidY}
                x2={region.anchor.x}
                y2={region.anchor.y}
                stroke={
                  isSelected
                    ? '#fbbf24'
                    : visual.isHighlighted
                      ? visual.fill
                      : '#71717a'
                }
                strokeWidth={isSelected ? '2' : '1.1'}
                strokeDasharray={
                  isSelected || visual.isHighlighted ? undefined : '2.5 2.5'
                }
                strokeLinecap="round"
              />
              {region.view === 'back' && hasPlaneDifferentiation ? (
                <polygon
                  points={`${region.anchor.x},${region.anchor.y - (isSelected ? 4 : 3)} ${region.anchor.x + (isSelected ? 4 : 3)},${region.anchor.y} ${region.anchor.x},${region.anchor.y + (isSelected ? 4 : 3)} ${region.anchor.x - (isSelected ? 4 : 3)},${region.anchor.y}`}
                  fill={isSelected ? '#fbbf24' : planeAccentColor}
                  stroke="#09090b"
                  strokeWidth="1"
                />
              ) : (
                <circle
                  cx={region.anchor.x}
                  cy={region.anchor.y}
                  r={isSelected ? 3.5 : hasPlaneDifferentiation ? 2.8 : 2.2}
                  fill={
                    isSelected
                      ? '#fbbf24'
                      : hasPlaneDifferentiation
                        ? planeAccentColor
                        : visual.fill
                  }
                  stroke="#09090b"
                  strokeWidth="1"
                />
              )}

              {/* Etiqueta táctil interactiva junto a la figura */}
              <rect
                data-region-pill={region.id}
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                rx="7"
                fill={pillFill}
                stroke={pillStroke}
                strokeWidth={isSelected ? '2' : '1.1'}
                className="group-focus-visible:stroke-amber-300"
              />

              {/* Marcador lateral de cara (anterior = cian, posterior = violeta) en articulaciones con vista doble */}
              {hasPlaneDifferentiation && (
                <rect
                  x={box.side === 'left' ? box.x + box.width - 3 : box.x + 0.8}
                  y={box.y + 4}
                  width="2.2"
                  height={box.height - 8}
                  rx="1.1"
                  fill={planeAccentColor}
                  opacity={isSelected ? 1 : 0.85}
                />
              )}

              {/* Insignia de grado o porcentaje dentro de la etiqueta */}
              <rect
                x={badgeX}
                y={badgeY}
                width={badgeWidth}
                height={badgeHeight}
                rx="4"
                fill={visual.fill}
                fillOpacity={visual.isHighlighted ? 0.95 : 0.32}
              />
              <text
                x={badgeX + badgeWidth / 2}
                y={badgeY + badgeHeight / 2 + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={visual.badgeText.length >= 4 ? '7.3' : '8.2'}
                fontWeight="800"
                fill={visual.isHighlighted ? visual.badgeTextColor : '#d4d4d8'}
              >
                {visual.badgeText}
              </text>

              {/* Nombre anatómico de la región */}
              <text
                x={textX}
                y={boxMidY + 0.5}
                textAnchor="start"
                dominantBaseline="central"
                fontSize={labelFontSize}
                fontWeight={isSelected || visual.isHighlighted ? '800' : '600'}
                fill={
                  isSelected
                    ? '#ffffff'
                    : visual.isHighlighted
                      ? '#fafafa'
                      : '#d4d4d8'
                }
              >
                {region.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function DualBodyAnatomySvg({
  zoneVisuals,
  regionVisuals,
  selectedRegionId,
  onSelectRegion,
  ariaLabel = 'Diagrama anatómico interactivo de frente y de espaldas',
}: DualBodyAnatomySvgProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      <SingleAnatomyFigure
        view="front"
        zoneVisuals={zoneVisuals}
        regionVisuals={regionVisuals}
        selectedRegionId={selectedRegionId}
        onSelectRegion={onSelectRegion}
      />
      <SingleAnatomyFigure
        view="back"
        zoneVisuals={zoneVisuals}
        regionVisuals={regionVisuals}
        selectedRegionId={selectedRegionId}
        onSelectRegion={onSelectRegion}
      />
    </div>
  )
}
