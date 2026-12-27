import { Box, Film, Pause, Play, Sparkles } from 'lucide-react'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import {
  getExercise3DMotionSpec,
  resolveStepIndexFor3DProgress,
} from '../data/motion3d/registry'
import {
  CYCLE_STAGE_COUNT,
  getSceneCycleDurationMs,
  normalizeCyclePhase,
  resolveExerciseLaterality,
  resolveExerciseTechniqueBrief,
  sampleExerciseAnimationFrame,
  SVG_VIEWBOX_HEIGHT,
  SVG_VIEWBOX_WIDTH,
  type ActiveLeadSide,
  type CycleKeyframeStage,
  type CycleStageIndex,
  type DynamicApparatusGeometry,
  type ExerciseLateralityInfo,
  type InterpolatedSceneFrame,
  type SceneEnvironmentCues,
} from '../data/exerciseAnimation'
import { getExerciseExecutionGuide } from '../data/exerciseGuides'
import {
  resolveExerciseVisualSpec,
  type ExerciseVisualScene,
} from '../data/exerciseMedia'
import {
  getReadyExerciseVideoAsset,
  READABLE_COMPACT_STEP_MS,
  resolvePublicVideoUrl,
  resolveStepIndexForVideoTime,
  resolveTwoPhaseTimeline,
  STEP_HOLD_DURATION_MS,
  TWO_PHASE_FLUID_PREVIEW_MS,
  type ExerciseVideoAsset,
  type VideoPlaybackMode,
} from '../data/exerciseVideoManifest'
import { BODY_ZONES, BODY_ZONE_LABELS, type Exercise } from '../types/domain'

const LazyExercise3DViewer = lazy(() =>
  import('./viewer3d/Exercise3DViewer').then((m) => ({
    default: m.Exercise3DViewer,
  })),
)

function hasBrowserWebGL(): boolean {
  if (typeof document === 'undefined') return false
  if (
    typeof navigator !== 'undefined' &&
    /jsdom/i.test(navigator.userAgent)
  ) {
    return false
  }
  try {
    const c = document.createElement('canvas')
    return Boolean(
      c.getContext('webgl2') ??
        c.getContext('webgl') ??
        c.getContext('experimental-webgl'),
    )
  } catch {
    return false
  }
}

export type ExerciseVisualGuideVariant = 'full' | 'live' | 'preview' | 'compact'

export type ExerciseAnimationState = 'playing' | 'paused' | 'reduced-motion'

export interface ExerciseVisualGuideProps {
  exercise: Exercise
  variant?: ExerciseVisualGuideVariant
  autoPlay?: boolean
  /** Modo inicial opcional (por defecto 'two_phase' en 'full' y 'normal_1x' en resto) */
  initialMode?: VideoPlaybackMode
  /** Inyección opcional de activo de vídeo (para pruebas deterministas o vista previa) */
  videoAssetOverride?: ExerciseVideoAsset | null
  className?: string
}

const STAGE_DOT_CLASSES: Readonly<Record<CycleKeyframeStage['role'], string>> =
  {
    start: 'bg-amber-400',
    transition: 'bg-sky-400',
    peak: 'bg-emerald-400',
    return: 'bg-neutral-300',
  }

const STAGE_BUTTON_ACTIVE_CLASSES: Readonly<
  Record<CycleKeyframeStage['role'], string>
> = {
  start: 'border-amber-400/90 bg-amber-400/15 text-amber-200',
  transition: 'border-sky-400/90 bg-sky-400/15 text-sky-200',
  peak: 'border-emerald-400/90 bg-emerald-400/15 text-emerald-200',
  return: 'border-neutral-400/80 bg-neutral-700/35 text-neutral-100',
}

function readPrefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(readPrefersReducedMotion)

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return
    }
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches)
    }

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange)
      return () => {
        mql.removeEventListener('change', handleChange)
      }
    }
    return undefined
  }, [])

  return reduced
}

function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState<boolean>(() =>
    typeof document === 'undefined'
      ? true
      : document.visibilityState !== 'hidden',
  )

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    const handleVisibility = () => {
      setVisible(document.visibilityState !== 'hidden')
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return visible
}

interface VisualStepEntry {
  index: number
  summary: string
  detail: string
  role: CycleKeyframeStage['role']
  mappedStageIndex: CycleStageIndex
}

function mapGuideStepToCycleStage(
  stepIndex: number,
  totalSteps: number,
): CycleStageIndex {
  if (stepIndex <= 0 || totalSteps <= 1) {
    return 0
  }
  if (stepIndex >= totalSteps - 1) {
    return 3
  }
  const ratio = stepIndex / (totalSteps - 1)
  if (ratio < 0.45) {
    return 1
  }
  if (ratio < 0.8) {
    return 2
  }
  return 3
}

function roleForStageIndex(
  stageIndex: CycleStageIndex,
): CycleKeyframeStage['role'] {
  switch (stageIndex) {
    case 0:
      return 'start'
    case 1:
      return 'transition'
    case 2:
      return 'peak'
    case 3:
      return 'return'
  }
}

function CycleStagePills({
  steps,
  activeStepIndex,
  compact = false,
}: {
  steps: readonly VisualStepEntry[]
  activeStepIndex: number
  compact?: boolean
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-1 ${compact ? 'w-full' : 'w-28'}`}
    >
      {steps.map((step) => {
        const active = step.index === activeStepIndex
        return (
          <span
            key={step.index}
            className={`h-1 flex-1 rounded-full transition-colors ${
              active ? STAGE_DOT_CLASSES[step.role] : 'bg-neutral-800'
            }`}
          />
        )
      })}
    </div>
  )
}

function LateralityLegend({
  leadSide,
  detailed = false,
}: {
  leadSide: ActiveLeadSide
  detailed?: boolean
}) {
  const rightActive = leadSide === 'right' || leadSide === 'both'
  const leftActive = leadSide === 'left' || leadSide === 'both'

  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10px] font-semibold">
      <span
        className={`inline-flex items-center gap-1 ${
          rightActive ? 'text-neutral-100' : 'text-neutral-400'
        }`}
      >
        <span
          className="inline-block h-2 w-2 rounded-full border border-neutral-400 bg-neutral-100"
          aria-hidden="true"
        />
        {detailed ? 'Der (claro)' : 'Der'}
      </span>
      <span
        className={`inline-flex items-center gap-1 ${
          leftActive ? 'text-blue-300' : 'text-neutral-400'
        }`}
      >
        <span
          className="inline-block h-2 w-2 rounded-full border border-blue-400 bg-blue-500"
          aria-hidden="true"
        />
        {detailed ? 'Izq (azul)' : 'Izq'}
      </span>
      {detailed && (
        <span className="inline-flex items-center gap-1 text-amber-300">
          <span
            className="inline-block h-2 w-2 rounded-full bg-amber-400"
            aria-hidden="true"
          />
          Mirada / aparato
        </span>
      )}
    </span>
  )
}

function renderDynamicApparatusSvg(
  geometry: DynamicApparatusGeometry,
  pose: InterpolatedSceneFrame['pose'],
) {
  switch (geometry.apparatus) {
    case 'bar':
      return (
        <g aria-hidden="true">
          <line
            x1="28"
            y1="16"
            x2="192"
            y2="16"
            stroke="#f59e0b"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <line
            x1="36"
            y1="16"
            x2="36"
            y2="136"
            stroke="#404040"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />
          <line
            x1="184"
            y1="16"
            x2="184"
            y2="136"
            stroke="#404040"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
        </g>
      )

    case 'rings': {
      const rx = geometry.ringRx ?? 7.5
      const ry = geometry.ringRy ?? 7.5
      const centerA = geometry.ringCenterA ?? pose.handA
      const centerB = geometry.ringCenterB ?? pose.handB
      const anchorAx = geometry.ringAnchorAx ?? centerA.x
      const anchorBx = geometry.ringAnchorBx ?? centerB.x
      return (
        <g aria-hidden="true">
          <line
            x1={anchorAx}
            y1="6"
            x2={centerA.x}
            y2={Math.max(10, centerA.y - ry)}
            stroke="#a1a1aa"
            strokeWidth="2.1"
          />
          <line
            x1={anchorBx}
            y1="6"
            x2={centerB.x}
            y2={Math.max(10, centerB.y - ry)}
            stroke="#a1a1aa"
            strokeWidth="2.1"
          />
          <ellipse
            cx={centerA.x}
            cy={centerA.y}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <ellipse
            cx={centerB.x}
            cy={centerB.y}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
        </g>
      )
    }

    case 'sled': {
      const sledX = geometry.sledX ?? 158
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          <rect
            x={sledX - 2}
            y="112"
            width="38"
            height="20"
            rx="3.5"
            fill="#27272a"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <line
            x1={sledX}
            y1="62"
            x2={sledX}
            y2="112"
            stroke="#f59e0b"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <line
            x1={sledX - 8}
            y1="133"
            x2={sledX + 38}
            y2="133"
            stroke="#d4d4d8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      )
    }

    case 'rope':
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          {geometry.ropePathB && (
            <path
              d={geometry.ropePathB}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.72"
            />
          )}
          {geometry.ropePathA && (
            <path
              d={geometry.ropePathA}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
          <circle cx="200" cy="77" r="4.2" fill="#d4d4d8" />
        </g>
      )

    case 'clubbell': {
      const tip = geometry.clubbellShaftEnd ?? {
        x: pose.handB.x + 12,
        y: pose.handB.y - 18,
      }
      const head = geometry.clubbellHeadCenter ?? tip
      const headRadius = geometry.clubbellHeadRadius ?? 5
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          <line
            x1={pose.handB.x}
            y1={pose.handB.y}
            x2={tip.x}
            y2={tip.y}
            stroke="#f59e0b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx={head.x} cy={head.y} r={headRadius} fill="#fbbf24" />
        </g>
      )
    }

    case 'odd_object': {
      const center = geometry.oddObjectCenter ?? pose.handA
      const rx = geometry.oddObjectRx ?? 13.5
      const ry = geometry.oddObjectRy ?? 9.5
      const rot = geometry.oddObjectRotationDeg ?? 0
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          <ellipse
            cx={center.x}
            cy={center.y}
            rx={rx}
            ry={ry}
            transform={`rotate(${rot} ${center.x} ${center.y})`}
            fill="#78350f"
            stroke="#fbbf24"
            strokeWidth="2.5"
          />
        </g>
      )
    }

    case 'staff': {
      const start = geometry.staffStart ?? pose.handA
      const end = geometry.staffEnd ?? pose.handB
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          <line
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke="#fbbf24"
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity="0.92"
          />
        </g>
      )
    }

    case 'parallettes':
      return (
        <g aria-hidden="true">
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
          <path
            d="M 54 134 L 54 118 L 92 118 L 92 134"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )

    case 'hill':
      return (
        <g aria-hidden="true">
          <path
            d="M 16 136 L 204 82 L 204 136 Z"
            fill="#1c1917"
            stroke="#f59e0b"
            strokeWidth="2"
            opacity="0.88"
          />
        </g>
      )

    case 'wall':
      return (
        <g aria-hidden="true">
          <line
            x1="184"
            y1="12"
            x2="184"
            y2="136"
            stroke="#71717a"
            strokeWidth="3.8"
          />
          <line
            x1="16"
            y1="136"
            x2="204"
            y2="136"
            stroke="#52525b"
            strokeWidth="1.75"
          />
        </g>
      )

    case 'floor':
    default:
      return (
        <line
          aria-hidden="true"
          x1="16"
          y1="136"
          x2="204"
          y2="136"
          stroke="#52525b"
          strokeWidth="1.75"
        />
      )
  }
}

function renderEnvironmentCuesSvg(environment: SceneEnvironmentCues) {
  return (
    <g aria-hidden="true">
      {/* Referencia de desplazamiento en el suelo/cuesta para sprints, gateos y trineo */}
      {environment.groundTicks.length > 0 && (
        <g data-environment="locomotion-track">
          {environment.groundTicks.map((tick, idx) => (
            <line
              key={`tick-${idx}`}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="#a1a1aa"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {/* Trayectoria parabólica limpia y marcas de salida/aterrizaje para saltos horizontales */}
      {environment.jumpArcPath && (
        <g data-environment="jump-trajectory">
          <path
            d={environment.jumpArcPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.42"
          />
          {environment.launchMarkX !== undefined && (
            <line
              x1={environment.launchMarkX - 10}
              y1="136"
              x2={environment.launchMarkX + 10}
              y2="136"
              stroke="#fbbf24"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
          {environment.landingMarkX !== undefined && (
            <line
              x1={environment.landingMarkX - 10}
              y1="136"
              x2={environment.landingMarkX + 10}
              y2="136"
              stroke="#34d399"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}
        </g>
      )}

      {/* Guías limpias estilo Freeletics de profundidad (90°), alineación neutra o altura objetivo */}
      {environment.romGuides.length > 0 && (
        <g data-environment="rom-guides">
          {environment.romGuides.map((guide, idx) => {
            const stroke =
              guide.kind === 'depth_line'
                ? '#34d399'
                : guide.kind === 'target_line'
                  ? '#fbbf24'
                  : '#71717a'
            return (
              <g key={`rom-guide-${idx}`}>
                <line
                  x1={guide.x1}
                  y1={guide.y1}
                  x2={guide.x2}
                  y2={guide.y2}
                  stroke={stroke}
                  strokeWidth="1.2"
                  strokeDasharray="3 4"
                  opacity={guide.kind === 'alignment_line' ? 0.35 : 0.55}
                />
                {guide.label && (
                  <text
                    x={Math.min(206, guide.x2 - 2)}
                    y={Math.max(12, guide.y1 - 3)}
                    textAnchor="end"
                    fontSize="6.5"
                    fontWeight="700"
                    fill={stroke}
                    opacity="0.82"
                  >
                    {guide.label}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      )}

      {/* Marcas múltiples de apoyo en suelo para saltos direccionales (pogos) */}
      {environment.targetPadXs && environment.targetPadXs.length > 0 && (
        <g data-environment="directional-pads">
          {environment.targetPadXs.map((padX, idx) => (
            <line
              key={`pad-${idx}`}
              x1={padX - 8}
              y1="136"
              x2={padX + 8}
              y2="136"
              stroke={idx === 1 ? '#fbbf24' : '#34d399'}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {/* Marca de apoyo elástico para saltos verticales */}
      {environment.isJumpScene &&
        !environment.jumpArcPath &&
        !environment.targetPadXs &&
        environment.launchMarkX !== undefined && (
          <line
            data-environment="vertical-jump-pad"
            x1={environment.launchMarkX - 18}
            y1="136"
            x2={environment.launchMarkX + 18}
            y2="136"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
    </g>
  )
}

function renderVolumetricFigureSvg(
  sampled: InterpolatedSceneFrame,
  uid: string,
  compact: boolean,
) {
  const { shadow, volumetric, leadSide } = sampled
  const leftLeads = leadSide === 'left'
  const rightLeads = leadSide === 'right'
  const isFrontal = volumetric.orientation === 'front'

  const farFillUrl = `url(#far-limb-${uid})`
  const farStroke = leftLeads ? '#fbbf24' : '#1e40af'
  const farStrokeWidth = leftLeads ? (compact ? 1.45 : 1.35) : 0.9

  const nearFillUrl = `url(#near-limb-${uid})`
  const nearStroke = rightLeads ? '#fbbf24' : '#a1a1aa'
  const nearStrokeWidth = rightLeads ? (compact ? 1.45 : 1.3) : 0.85

  return (
    <g>
      {/* Sombra de contacto adaptativa (se contrae al despegar en los saltos) */}
      <ellipse
        aria-hidden="true"
        cx={shadow.cx}
        cy={shadow.cy}
        rx={shadow.rx}
        ry={shadow.ry}
        fill="#000000"
        opacity={shadow.opacity}
      />

      {/* Capa trasera: Lado Izquierdo (Izq) en azul acero sólido 100 % opaco */}
      <g data-side="left" data-depth="far">
        <path
          d={volumetric.farLeft.thigh}
          fill={farFillUrl}
          stroke={farStroke}
          strokeWidth={farStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.farLeft.kneeCenter.x}
          cy={volumetric.farLeft.kneeCenter.y}
          r={volumetric.farLeft.kneeRadius * 0.84}
          fill="#3b82f6"
        />
        <path
          d={volumetric.farLeft.shin}
          fill={farFillUrl}
          stroke={farStroke}
          strokeWidth={farStrokeWidth}
          strokeLinejoin="round"
        />
        <path
          d={volumetric.farLeft.foot}
          fill="#1e3a8a"
          stroke={leftLeads ? '#fbbf24' : '#60a5fa'}
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        {isFrontal && (
          <circle
            cx={volumetric.leftShoulderSocket.x}
            cy={volumetric.leftShoulderSocket.y}
            r={volumetric.farLeft.shoulderRadius * 0.88}
            fill={farFillUrl}
            stroke={farStroke}
            strokeWidth="0.85"
          />
        )}
        <path
          d={volumetric.farLeft.upperArm}
          fill={farFillUrl}
          stroke={farStroke}
          strokeWidth={farStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.farLeft.elbowCenter.x}
          cy={volumetric.farLeft.elbowCenter.y}
          r={volumetric.farLeft.elbowRadius * 0.84}
          fill="#3b82f6"
        />
        <path
          d={volumetric.farLeft.forearm}
          fill={farFillUrl}
          stroke={farStroke}
          strokeWidth={farStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.farLeft.handCenter.x}
          cy={volumetric.farLeft.handCenter.y}
          r={volumetric.farLeft.handRadius}
          fill="#60a5fa"
          stroke="#1e40af"
          strokeWidth="0.8"
        />

        {/* Anillo cinético ámbar cuando el Lado Izquierdo lidera un ejercicio alterno */}
        {leftLeads && (
          <g data-lead-cuff="left" aria-hidden="true">
            <circle
              cx={volumetric.farLeft.handCenter.x}
              cy={volumetric.farLeft.handCenter.y}
              r={volumetric.farLeft.handRadius + 2.2}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.45"
            />
            <circle
              cx={volumetric.farLeft.footCenter.x}
              cy={volumetric.farLeft.footCenter.y}
              r={volumetric.farLeft.ankleRadius + 2.0}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.45"
            />
          </g>
        )}
      </g>

      {/* Capa central: Torso anatómico sólido grafito, pelvis deportiva y cabeza direccional */}
      <g data-anatomy="torso-head">
        <path
          d={volumetric.neckPath}
          fill="#52525b"
          stroke="#a1a1aa"
          strokeWidth="0.75"
        />
        <path
          d={volumetric.torsoPath}
          fill={`url(#torso-body-${uid})`}
          stroke="#a1a1aa"
          strokeWidth={compact ? 1.2 : 1.1}
          strokeLinejoin="round"
        />
        <path
          d={volumetric.pelvisPath}
          fill="#27272a"
          stroke="#71717a"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        {/* Perfilado frontal limpio del pecho / clavícula para lectura inmediata de orientación */}
        <path
          data-anatomy="chest-front-edge"
          d={volumetric.chestFrontEdgePath}
          fill="none"
          stroke="#e4e4e7"
          strokeWidth={compact ? 1.5 : 1.4}
          strokeLinecap="round"
        />

        {/* Cabeza anatómica direccional: perfil con nariz/barbilla en vistas laterales o visor centrado de frente */}
        <g data-head-orientation={volumetric.orientation}>
          <circle
            cx={volumetric.headCenter.x}
            cy={volumetric.headCenter.y}
            r={volumetric.headRadius}
            fill={`url(#head-dome-${uid})`}
            stroke="#e4e4e7"
            strokeWidth={compact ? 1.75 : 1.85}
          />
          {!isFrontal && (
            <path
              data-head-profile="true"
              d={volumetric.headProfilePath}
              fill={`url(#head-dome-${uid})`}
              stroke="#e4e4e7"
              strokeWidth={compact ? 1.4 : 1.45}
              strokeLinejoin="round"
            />
          )}
          <path
            data-head-visor="true"
            d={volumetric.headFaceCuePath}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={compact ? 2.15 : 2.0}
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Capa delantera: Lado Derecho (Der) en marfil claro sólido 100 % opaco */}
      <g data-side="right" data-depth="near">
        <path
          d={volumetric.nearRight.thigh}
          fill={nearFillUrl}
          stroke={nearStroke}
          strokeWidth={nearStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.nearRight.kneeCenter.x}
          cy={volumetric.nearRight.kneeCenter.y}
          r={volumetric.nearRight.kneeRadius * 0.82}
          fill="#f4f4f5"
          stroke={nearStroke}
          strokeWidth="0.65"
        />
        <path
          d={volumetric.nearRight.shin}
          fill={nearFillUrl}
          stroke={nearStroke}
          strokeWidth={nearStrokeWidth}
          strokeLinejoin="round"
        />
        <path
          d={volumetric.nearRight.foot}
          fill="#3f3f46"
          stroke={rightLeads ? '#fbbf24' : '#e4e4e7'}
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.rightShoulderSocket.x}
          cy={volumetric.rightShoulderSocket.y}
          r={volumetric.nearRight.shoulderRadius * 0.88}
          fill={nearFillUrl}
          stroke={nearStroke}
          strokeWidth="0.85"
        />
        <path
          d={volumetric.nearRight.upperArm}
          fill={nearFillUrl}
          stroke={nearStroke}
          strokeWidth={nearStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.nearRight.elbowCenter.x}
          cy={volumetric.nearRight.elbowCenter.y}
          r={volumetric.nearRight.elbowRadius * 0.82}
          fill="#f4f4f5"
          stroke={nearStroke}
          strokeWidth="0.65"
        />
        <path
          d={volumetric.nearRight.forearm}
          fill={nearFillUrl}
          stroke={nearStroke}
          strokeWidth={nearStrokeWidth}
          strokeLinejoin="round"
        />
        <circle
          cx={volumetric.nearRight.handCenter.x}
          cy={volumetric.nearRight.handCenter.y}
          r={volumetric.nearRight.handRadius}
          fill="#f4f4f5"
          stroke={rightLeads ? '#fbbf24' : '#a1a1aa'}
          strokeWidth="0.85"
        />

        {/* Anillo cinético ámbar cuando el Lado Derecho lidera un ejercicio alterno o unilateral */}
        {rightLeads && (
          <g data-lead-cuff="right" aria-hidden="true">
            <circle
              cx={volumetric.nearRight.handCenter.x}
              cy={volumetric.nearRight.handCenter.y}
              r={volumetric.nearRight.handRadius + 2.2}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.45"
            />
            <circle
              cx={volumetric.nearRight.footCenter.x}
              cy={volumetric.nearRight.footCenter.y}
              r={volumetric.nearRight.ankleRadius + 2.0}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.45"
            />
          </g>
        )}
      </g>
    </g>
  )
}

function SceneSvgCanvas({
  scene,
  sampled,
  laterality,
  animationState,
  compact,
  label,
  svgClassName,
  showFrameStroke = true,
}: {
  scene: ExerciseVisualScene
  sampled: InterpolatedSceneFrame
  laterality: ExerciseLateralityInfo
  animationState: ExerciseAnimationState
  compact: boolean
  label: string
  svgClassName: string
  showFrameStroke?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const leftLeads = sampled.leadSide === 'left'
  const rightLeads = sampled.leadSide === 'right'

  return (
    <svg
      viewBox={`0 0 ${SVG_VIEWBOX_WIDTH} ${SVG_VIEWBOX_HEIGHT}`}
      role="img"
      aria-label={label}
      data-scene-id={scene.id}
      data-apparatus={scene.apparatus}
      data-orientation={sampled.volumetric.orientation}
      data-air-clearance={String(Math.round(sampled.environment.airClearancePx))}
      data-animation-state={animationState}
      data-laterality={laterality.mode}
      data-lead-side={sampled.leadSide}
      data-cycle-stage={String(sampled.activeStageIndex + 1)}
      data-cycle-stages={String(CYCLE_STAGE_COUNT)}
      data-cycle-progress={sampled.cyclePhase.toFixed(3)}
      className={svgClassName}
    >
      <defs>
        <radialGradient id={`stage-bg-${uid}`} cx="50%" cy="48%" r="65%">
          <stop offset="0%" stopColor="#191920" />
          <stop offset="100%" stopColor="#09090c" />
        </radialGradient>

        <linearGradient id={`torso-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#63666f" />
          <stop offset="55%" stopColor="#4b4e57" />
          <stop offset="100%" stopColor="#35373e" />
        </linearGradient>

        <radialGradient id={`head-dome-${uid}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#52525b" />
          <stop offset="100%" stopColor="#27272a" />
        </radialGradient>

        <linearGradient id={`near-limb-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={rightLeads ? '#ffffff' : '#f4f4f5'} />
          <stop offset="100%" stopColor={rightLeads ? '#e4e4e7' : '#d4d4d8'} />
        </linearGradient>

        <linearGradient id={`far-limb-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={leftLeads ? '#60a5fa' : '#3b82f6'} />
          <stop offset="100%" stopColor={leftLeads ? '#2563eb' : '#1d4ed8'} />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width={SVG_VIEWBOX_WIDTH - 4}
        height={SVG_VIEWBOX_HEIGHT - 4}
        rx="14"
        fill={`url(#stage-bg-${uid})`}
        stroke={showFrameStroke ? '#27272a' : 'none'}
        strokeWidth={showFrameStroke ? '1.25' : '0'}
      />
      {renderDynamicApparatusSvg(sampled.apparatus, sampled.pose)}
      {renderEnvironmentCuesSvg(sampled.environment)}
      {renderVolumetricFigureSvg(sampled, uid, compact)}
    </svg>
  )
}

type PlaybackMode = 'loop' | number

const PLAYBACK_MODE_LABELS: Readonly<Record<VideoPlaybackMode, string>> = {
  two_phase: '2 fases (3 s + 1×)',
  normal_1x: 'Ritmo real (1×)',
  slow_05x: 'Lento (0.5×)',
}

export function ExerciseVisualGuide({
  exercise,
  variant = 'full',
  autoPlay = true,
  initialMode,
  videoAssetOverride,
  className,
}: ExerciseVisualGuideProps) {
  const resolved = resolveExerciseVisualSpec(exercise)
  const { scene } = resolved
  const executionGuide = getExerciseExecutionGuide(exercise.id)
  const readyVideoAsset =
    videoAssetOverride !== undefined
      ? videoAssetOverride
      : getReadyExerciseVideoAsset(exercise.id) ?? null
  const laterality = resolveExerciseLaterality(exercise)
  const technique = resolveExerciseTechniqueBrief(exercise, scene)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const prevTwoPhaseRef = useRef<'step_hold' | 'fluid_run' | null>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const isPageVisible = useDocumentVisible()
  const [isInView, setIsInView] = useState<boolean>(true)
  const isCompactCanvas = variant === 'preview' || variant === 'compact'

  const defaultVideoMode: VideoPlaybackMode =
    initialMode ?? (variant === 'full' ? 'two_phase' : 'normal_1x')

  const [videoModeState, setVideoModeState] = useState<{
    exerciseId: string
    mode: VideoPlaybackMode
  }>({
    exerciseId: exercise.id,
    mode: defaultVideoMode,
  })

  const [mediaPrefState, setMediaPrefState] = useState<{
    exerciseId: string
    preferSvg: boolean
    videoFailed: boolean
  }>({
    exerciseId: exercise.id,
    preferSvg: false,
    videoFailed: false,
  })

  const [videoCurrentTimeState, setVideoCurrentTimeState] = useState<{
    exerciseId: string
    timeSec: number
  }>({
    exerciseId: exercise.id,
    timeSec: 0,
  })

  const [playbackState, setPlaybackState] = useState<{
    exerciseId: string
    mode: PlaybackMode
  }>({
    exerciseId: exercise.id,
    mode: autoPlay ? 'loop' : 0,
  })

  const [cycleState, setCycleState] = useState<{
    exerciseId: string
    phase: number
    elapsedMs: number
  }>({
    exerciseId: exercise.id,
    phase: 0,
    elapsedMs: 0,
  })

  const activeMode: PlaybackMode =
    playbackState.exerciseId === exercise.id
      ? playbackState.mode
      : autoPlay
        ? 'loop'
        : 0

  const activeVideoMode: VideoPlaybackMode =
    videoModeState.exerciseId === exercise.id
      ? videoModeState.mode
      : defaultVideoMode

  const motion3DSpec =
    videoAssetOverride === undefined
      ? getExercise3DMotionSpec(exercise.id)
      : undefined
  const [webglFailed, setWebglFailed] = useState<boolean>(
    () => !hasBrowserWebGL(),
  )
  const handleWebGLUnavailable = useCallback(() => {
    setWebglFailed(true)
  }, [])

  const preferSvg =
    mediaPrefState.exerciseId === exercise.id ? mediaPrefState.preferSvg : false
  const videoFailed =
    mediaPrefState.exerciseId === exercise.id
      ? mediaPrefState.videoFailed
      : false

  const useVideoSurface =
    readyVideoAsset !== null &&
    !preferSvg &&
    !videoFailed &&
    (variant === 'full' || variant === 'live')

  const use3DSurface =
    !useVideoSurface &&
    motion3DSpec !== undefined &&
    !preferSvg &&
    !webglFailed &&
    (variant === 'full' || variant === 'live')

  const cyclePhase = cycleState.exerciseId === exercise.id ? cycleState.phase : 0
  const elapsedMs =
    cycleState.exerciseId === exercise.id ? cycleState.elapsedMs : 0
  const videoCurrentTimeSec =
    videoCurrentTimeState.exerciseId === exercise.id
      ? videoCurrentTimeState.timeSec
      : 0

  const isLoopDesired = activeMode === 'loop' && autoPlay
  const shouldAnimate =
    !prefersReducedMotion && isLoopDesired && isInView && isPageVisible

  // Pausa automática fuera del viewport en listas largas para cuidar batería móvil
  useEffect(() => {
    if (variant === 'live' || variant === 'full') {
      return
    }
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setIsInView(entry.isIntersecting)
        }
      },
      { rootMargin: '80px 0px' },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
    }
  }, [variant, exercise.id])

  // Bucle continuo a tasa nativa de vsync (requestAnimationFrame) sin saltos de cadencia
  useEffect(() => {
    if (!shouldAnimate) {
      return
    }
    const baseCycleDurationMs =
      use3DSurface && motion3DSpec
        ? Math.round(motion3DSpec.cycleDurationSec * 1_000)
        : getSceneCycleDurationMs(scene.id)
    const effectiveCycleDurationMs =
      activeVideoMode === 'slow_05x'
        ? baseCycleDurationMs * 2
        : baseCycleDurationMs

    let rafId = 0
    let lastTickMs: number | null = null

    const tick = (nowMs: number) => {
      if (lastTickMs !== null) {
        const deltaMs = Math.max(0, Math.min(100, nowMs - lastTickMs))
        if (deltaMs > 0) {
          const phaseDelta = deltaMs / effectiveCycleDurationMs
          setCycleState((prev) => ({
            exerciseId: exercise.id,
            phase: normalizeCyclePhase(
              (prev.exerciseId === exercise.id ? prev.phase : 0) + phaseDelta,
            ),
            elapsedMs:
              (prev.exerciseId === exercise.id ? prev.elapsedMs : 0) + deltaMs,
          }))
        }
      }
      lastTickMs = nowMs
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [
    shouldAnimate,
    scene.id,
    exercise.id,
    activeVideoMode,
    use3DSurface,
    motion3DSpec,
  ])

  const guideTotalSteps = executionGuide?.execution_steps.length ?? CYCLE_STAGE_COUNT
  const clampedManualStep =
    activeMode !== 'loop'
      ? Math.max(0, Math.min(guideTotalSteps - 1, activeMode))
      : undefined

  const isTwoPhaseActive =
    variant === 'full' &&
    activeVideoMode === 'two_phase' &&
    clampedManualStep === undefined &&
    !prefersReducedMotion

  const twoPhaseSnapshot = isTwoPhaseActive
    ? resolveTwoPhaseTimeline(elapsedMs, guideTotalSteps, {
        holdMsPerStep: STEP_HOLD_DURATION_MS,
        fluidPhaseMs:
          use3DSurface && motion3DSpec
            ? Math.round(motion3DSpec.cycleDurationSec * 2_000)
            : readyVideoAsset
              ? Math.round(readyVideoAsset.duration_sec * 1_000)
              : TWO_PHASE_FLUID_PREVIEW_MS,
      })
    : null

  const explicitStageIndex: CycleStageIndex | undefined =
    clampedManualStep !== undefined
      ? executionGuide
        ? mapGuideStepToCycleStage(clampedManualStep, guideTotalSteps)
        : (clampedManualStep as CycleStageIndex)
      : prefersReducedMotion
        ? 0
        : twoPhaseSnapshot?.phase === 'step_hold'
          ? mapGuideStepToCycleStage(
              twoPhaseSnapshot.stepIndex,
              guideTotalSteps,
            )
          : undefined

  const sampled = sampleExerciseAnimationFrame(
    scene,
    cyclePhase,
    explicitStageIndex,
    laterality.mode,
    isCompactCanvas,
  )
  const animationState: ExerciseAnimationState = prefersReducedMotion
    ? 'reduced-motion'
    : shouldAnimate
      ? 'playing'
      : 'paused'

  const displaySteps: readonly VisualStepEntry[] = executionGuide
    ? executionGuide.execution_steps.map((detail, index) => {
        const mappedStageIndex = mapGuideStepToCycleStage(
          index,
          executionGuide.execution_steps.length,
        )
        return {
          index,
          summary: executionGuide.step_summaries[index] ?? `Paso ${index + 1}`,
          detail,
          role: roleForStageIndex(mappedStageIndex),
          mappedStageIndex,
        }
      })
    : sampled.stages.map((stage) => ({
        index: stage.index,
        summary: stage.label,
        detail: stage.cue,
        role: stage.role,
        mappedStageIndex: stage.index,
      }))

  const totalDisplaySteps = displaySteps.length

  // Sincronización legible de pasos:
  // - Paso manual pulsado: fija ese paso exacto
  // - Modo 2 Fases (Opción C): Fase 1 (3 s por paso) → Fase 2 (ritmo real 1× sincronizado)
  // - Vídeo fluido: sincronizado a `step_cue_times_sec`
  // - SVG en tarjetas/preview/live: cadencia legible de 3 s por paso (nunca 0,4 s)
  const activeStepIndex =
    clampedManualStep !== undefined
      ? clampedManualStep
      : prefersReducedMotion
        ? 0
        : twoPhaseSnapshot !== null
          ? twoPhaseSnapshot.phase === 'step_hold'
            ? twoPhaseSnapshot.stepIndex
            : use3DSurface && motion3DSpec
              ? resolveStepIndexFor3DProgress(
                  cyclePhase,
                  motion3DSpec.stepCueProgress,
                )
              : useVideoSurface && readyVideoAsset
                ? resolveStepIndexForVideoTime(
                    videoCurrentTimeSec,
                    readyVideoAsset.step_cue_times_sec,
                  )
                : twoPhaseSnapshot.stepIndex
          : use3DSurface && motion3DSpec
            ? resolveStepIndexFor3DProgress(
                cyclePhase,
                motion3DSpec.stepCueProgress,
              )
            : useVideoSurface && readyVideoAsset
              ? resolveStepIndexForVideoTime(
                  videoCurrentTimeSec,
                  readyVideoAsset.step_cue_times_sec,
                )
              : executionGuide
                ? Math.floor(elapsedMs / READABLE_COMPACT_STEP_MS) %
                  totalDisplaySteps
                : sampled.activeStageIndex

  const activeStep = displaySteps[activeStepIndex] ?? displaySteps[0]
  const displayStepNumber = activeStepIndex + 1

  const resolved3DProgressU =
    motion3DSpec !== undefined
      ? clampedManualStep !== undefined ||
        prefersReducedMotion ||
        twoPhaseSnapshot?.phase === 'step_hold'
        ? (motion3DSpec.stepCueProgress[activeStepIndex] ?? 0)
        : cyclePhase
      : 0

  // Sincronización del elemento <video> con el modo 2 fases, velocidad 0.5x/1x o salto manual de paso
  useEffect(() => {
    if (!useVideoSurface || !readyVideoAsset) {
      return
    }
    const videoEl = videoRef.current
    if (!videoEl) {
      return
    }

    const targetCueTime =
      readyVideoAsset.step_cue_times_sec[activeStepIndex] ?? 0

    if (!shouldAnimate || clampedManualStep !== undefined) {
      videoEl.pause()
      if (Math.abs(videoEl.currentTime - targetCueTime) > 0.12) {
        try {
          videoEl.currentTime = targetCueTime
        } catch {
          // Ignorar si el metadata aún no cargó
        }
      }
      return
    }

    const currentTwoPhase = twoPhaseSnapshot?.phase ?? null
    const enteredFluidFromHold =
      prevTwoPhaseRef.current === 'step_hold' &&
      currentTwoPhase === 'fluid_run'
    prevTwoPhaseRef.current = currentTwoPhase

    if (currentTwoPhase === 'step_hold') {
      videoEl.pause()
      if (Math.abs(videoEl.currentTime - targetCueTime) > 0.12) {
        try {
          videoEl.currentTime = targetCueTime
        } catch {
          // Ignorar antes de loadedmetadata
        }
      }
      return
    }

    if (enteredFluidFromHold) {
      try {
        videoEl.currentTime = 0
      } catch {
        // Ignorar antes de loadedmetadata
      }
    }

    const desiredRate = activeVideoMode === 'slow_05x' ? 0.5 : 1
    if (videoEl.playbackRate !== desiredRate) {
      videoEl.playbackRate = desiredRate
    }
    if (videoEl.paused) {
      const playPromise = videoEl.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => undefined)
      }
    }
  }, [
    useVideoSurface,
    readyVideoAsset,
    shouldAnimate,
    clampedManualStep,
    twoPhaseSnapshot?.phase,
    activeStepIndex,
    activeVideoMode,
  ])

  const handleTogglePlay = () => {
    if (prefersReducedMotion) {
      const nextStep = (activeStepIndex + 1) % totalDisplaySteps
      setPlaybackState({
        exerciseId: exercise.id,
        mode: nextStep,
      })
      return
    }
    if (activeMode === 'loop') {
      setPlaybackState({
        exerciseId: exercise.id,
        mode: activeStepIndex,
      })
    } else {
      setPlaybackState({
        exerciseId: exercise.id,
        mode: 'loop',
      })
    }
  }

  const handleSelectVideoMode = (nextMode: VideoPlaybackMode) => {
    setVideoModeState({ exerciseId: exercise.id, mode: nextMode })
    setPlaybackState({ exerciseId: exercise.id, mode: 'loop' })
    setCycleState({ exerciseId: exercise.id, phase: 0, elapsedMs: 0 })
  }

  const baseUrl = import.meta.env.BASE_URL ?? '/'
  const resolvedVideoMp4 = readyVideoAsset
    ? resolvePublicVideoUrl(readyVideoAsset.mp4_path, baseUrl)
    : null
  const resolvedVideoWebm =
    readyVideoAsset && readyVideoAsset.webm_path
      ? resolvePublicVideoUrl(readyVideoAsset.webm_path, baseUrl)
      : null
  const resolvedVideoPoster = readyVideoAsset
    ? resolvePublicVideoUrl(readyVideoAsset.poster_path, baseUrl)
    : null

  // 1) Vista previa con mayor presencia visual en tarjetas de SessionPlanView (antes de empezar)
  if (variant === 'preview') {
    return (
      <div
        ref={containerRef}
        className={`flex w-36 shrink-0 flex-col gap-1 sm:w-40 ${className ?? ''}`}
      >
        <div className="overflow-hidden rounded-xl">
          <SceneSvgCanvas
            scene={scene}
            sampled={sampled}
            laterality={laterality}
            animationState={animationState}
            compact
            showFrameStroke={false}
            svgClassName="block h-24 w-36 sm:h-[104px] sm:w-40"
            label={`Animación del movimiento de ${exercise.name} (${laterality.shortLabel}) — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
          />
        </div>
        <CycleStagePills
          steps={displaySteps}
          activeStepIndex={activeStepIndex}
          compact
        />
        <p className="truncate text-[10px] font-semibold text-neutral-200">
          {displayStepNumber}/{totalDisplaySteps} · {activeStep.summary}
        </p>
        <p className="truncate text-[9.5px] text-neutral-400">
          {technique.romStandard}
        </p>
        <div className="flex items-center justify-between gap-1">
          <LateralityLegend leadSide={sampled.leadSide} />
          {laterality.highlightsSideLead && (
            <span
              className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-bold ${
                sampled.leadSide === 'left'
                  ? 'bg-blue-950/90 text-blue-300'
                  : 'bg-amber-950/90 text-amber-300'
              }`}
            >
              {sampled.leadSide === 'left' ? 'Izq' : 'Der'}
            </span>
          )}
        </div>
      </div>
    )
  }

  // 2) Vista limpia en bucle automático durante el entrenamiento en vivo (arranca en Ritmo real 1×)
  if (variant === 'live') {
    return (
      <div
        ref={containerRef}
        className={`flex flex-col items-center gap-1.5 ${className ?? ''}`}
      >
        {use3DSurface && motion3DSpec ? (
          <div className="w-60 sm:w-72">
            <Suspense
              fallback={
                <div className="aspect-video w-full rounded-2xl border border-neutral-800 bg-neutral-950" />
              }
            >
              <LazyExercise3DViewer
                spec={motion3DSpec}
                progressU={resolved3DProgressU}
                compact
                ariaLabel={`Modelo 3D en vivo de ${exercise.name} — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
                onWebGLUnavailable={handleWebGLUnavailable}
              />
            </Suspense>
          </div>
        ) : useVideoSurface && resolvedVideoMp4 ? (
          <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
            <video
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster={resolvedVideoPoster ?? undefined}
              aria-label={`Vídeo en vivo de ${exercise.name} — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
              data-video-exercise={exercise.id}
              data-video-mode={activeVideoMode}
              onTimeUpdate={(event) => {
                setVideoCurrentTimeState({
                  exerciseId: exercise.id,
                  timeSec: event.currentTarget.currentTime,
                })
              }}
              onError={() => {
                setMediaPrefState({
                  exerciseId: exercise.id,
                  preferSvg: false,
                  videoFailed: true,
                })
              }}
              className="block h-32 w-56 bg-neutral-950 object-contain sm:h-36 sm:w-64"
            >
              {resolvedVideoWebm && (
                <source src={resolvedVideoWebm} type="video/webm" />
              )}
              <source src={resolvedVideoMp4} type="video/mp4" />
            </video>
          </div>
        ) : (
          <SceneSvgCanvas
            scene={scene}
            sampled={sampled}
            laterality={laterality}
            animationState={animationState}
            compact={false}
            showFrameStroke={false}
            svgClassName="block h-32 w-48 sm:h-36 sm:w-56"
            label={`Animación en vivo de ${exercise.name} (${laterality.shortLabel}) — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
          />
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
          {!use3DSurface && !useVideoSurface && (
            <LateralityLegend leadSide={sampled.leadSide} />
          )}
          <span className="text-[10px] font-semibold text-neutral-400">
            {use3DSurface
              ? '3D Interactivo (1×) · '
              : useVideoSurface
                ? 'Ritmo real (1×) · '
                : '· '}
            {laterality.shortLabel}
          </span>
        </div>
        <CycleStagePills
          steps={displaySteps}
          activeStepIndex={activeStepIndex}
        />
        <div className="max-w-[260px] space-y-0.5 text-center">
          <p className="text-xs font-bold text-neutral-100">
            {displayStepNumber}/{totalDisplaySteps} · {activeStep.summary}
          </p>
          <p className="line-clamp-2 text-[11px] leading-snug text-neutral-400">
            {activeStep.detail}
          </p>
          <p className="text-[10px] font-semibold text-emerald-300/90">
            {technique.romStandard}
          </p>
        </div>
      </div>
    )
  }

  // 3) Vista compacta limpia para tarjetas de la biblioteca
  if (variant === 'compact') {
    return (
      <div
        ref={containerRef}
        className={`flex items-center gap-3 rounded-xl bg-neutral-950/75 p-2 ${className ?? ''}`}
      >
        <SceneSvgCanvas
          scene={scene}
          sampled={sampled}
          laterality={laterality}
          animationState={animationState}
          compact
          showFrameStroke={false}
          svgClassName="block h-20 w-32 shrink-0"
          label={`Animación visual offline de ${exercise.name} (${laterality.shortLabel}) — ${activeStep.summary}`}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="line-clamp-1 text-xs font-semibold leading-snug text-neutral-200">
            {scene.title}
          </p>
          <CycleStagePills
            steps={displaySteps}
            activeStepIndex={activeStepIndex}
            compact
          />
          <p className="truncate text-[11px] font-medium text-neutral-300">
            {displayStepNumber}/{totalDisplaySteps} · {activeStep.summary}
          </p>
          <p className="truncate text-[10px] text-neutral-400">
            {laterality.shortLabel}
          </p>
        </div>
      </div>
    )
  }

  // 4) Vista completa en modal de pasos/detalle
  const primaryLoadedZones = BODY_ZONES.filter(
    (z) => exercise.involved_zones[z] >= 2,
  ).slice(0, 4)
  const isPlayingLoop = animationState === 'playing'

  return (
    <section
      aria-label="Guía visual offline"
      className={`space-y-3 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4 ${className ?? ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-neutral-100">{scene.title}</h3>
          <p className="text-[11px] font-medium text-sky-300">
            {laterality.shortLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {((motion3DSpec && !webglFailed) ||
            (readyVideoAsset && !videoFailed)) && (
            <button
              type="button"
              onClick={() =>
                setMediaPrefState({
                  exerciseId: exercise.id,
                  preferSvg: !preferSvg,
                  videoFailed: false,
                })
              }
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:border-sky-400"
            >
              {preferSvg ? (
                readyVideoAsset && !videoFailed ? (
                  <>
                    <Film className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver vídeo
                  </>
                ) : (
                  <>
                    <Box className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver 3D
                  </>
                )
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Esquema SVG
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlayingLoop}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs font-bold text-amber-300 transition-colors hover:border-amber-400"
          >
            {isPlayingLoop ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {prefersReducedMotion ? 'Siguiente paso' : 'Reproducir'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Selector de ritmo (Opción C: 2 Fases 3 s/paso + fluido | Ritmo real 1× | Lento 0.5×) */}
      <div
        role="group"
        aria-label="Modo de ritmo de la demostración"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(['two_phase', 'normal_1x', 'slow_05x'] as const).map((modeOption) => {
          const selected = activeVideoMode === modeOption
          return (
            <button
              key={modeOption}
              type="button"
              aria-pressed={selected}
              onClick={() => handleSelectVideoMode(modeOption)}
              className={`min-h-9 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                selected
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-neutral-800 bg-neutral-950/70 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200'
              }`}
            >
              {PLAYBACK_MODE_LABELS[modeOption]}
            </button>
          )
        })}

        {twoPhaseSnapshot && (
          <span
            data-two-phase-state={twoPhaseSnapshot.phase}
            className={`ml-auto inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
              twoPhaseSnapshot.phase === 'step_hold'
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
            }`}
          >
            {twoPhaseSnapshot.phase === 'step_hold'
              ? `Fase 1 · Pausa paso (${twoPhaseSnapshot.holdSecondsRemaining} s)`
              : 'Fase 2 · Ritmo real (1×)'}
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-stretch">
        <div className="flex w-full flex-col items-center justify-center gap-2 sm:w-auto">
          {use3DSurface && motion3DSpec ? (
            <div className="w-full max-w-[336px] sm:w-80">
              <Suspense
                fallback={
                  <div className="aspect-video w-full rounded-2xl border border-neutral-800 bg-neutral-950" />
                }
              >
                <LazyExercise3DViewer
                  spec={motion3DSpec}
                  progressU={resolved3DProgressU}
                  ariaLabel={`Modelo 3D interactivo de ${exercise.name} — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
                  onWebGLUnavailable={handleWebGLUnavailable}
                />
              </Suspense>
            </div>
          ) : useVideoSurface && resolvedVideoMp4 ? (
            <div className="w-full max-w-[296px] overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 sm:w-72">
              <video
                ref={videoRef}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster={resolvedVideoPoster ?? undefined}
                aria-label={`Vídeo técnico de ${exercise.name} — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
                data-video-exercise={exercise.id}
                data-video-mode={activeVideoMode}
                onTimeUpdate={(event) => {
                  setVideoCurrentTimeState({
                    exerciseId: exercise.id,
                    timeSec: event.currentTarget.currentTime,
                  })
                }}
                onError={() => {
                  setMediaPrefState({
                    exerciseId: exercise.id,
                    preferSvg: false,
                    videoFailed: true,
                  })
                }}
                className="block aspect-video w-full bg-neutral-950 object-contain"
              >
                {resolvedVideoWebm && (
                  <source src={resolvedVideoWebm} type="video/webm" />
                )}
                <source src={resolvedVideoMp4} type="video/mp4" />
              </video>
            </div>
          ) : (
            <SceneSvgCanvas
              scene={scene}
              sampled={sampled}
              laterality={laterality}
              animationState={animationState}
              compact={false}
              svgClassName="block h-44 w-full max-w-[272px] sm:w-64"
              label={`${scene.title} (${laterality.shortLabel}) — Paso ${displayStepNumber}/${totalDisplaySteps}: ${activeStep.summary}`}
            />
          )}

          {twoPhaseSnapshot?.phase === 'step_hold' && (
            <div
              aria-hidden="true"
              className="h-1.5 w-full max-w-[272px] overflow-hidden rounded-full bg-neutral-800"
            >
              <div
                className="h-full rounded-full bg-amber-400 transition-[width] duration-75"
                style={{
                  width: `${Math.round(twoPhaseSnapshot.phaseProgress * 100)}%`,
                }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!use3DSurface && !useVideoSurface && (
              <LateralityLegend leadSide={sampled.leadSide} detailed />
            )}
            <CycleStagePills
              steps={displaySteps}
              activeStepIndex={activeStepIndex}
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3">
          <div
            role="group"
            aria-label="Pasos resumidos del movimiento"
            className="grid grid-cols-2 gap-1.5"
          >
            {displaySteps.map((step) => {
              const active = step.index === activeStepIndex
              return (
                <button
                  key={step.index}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPlaybackState({
                      exerciseId: exercise.id,
                      mode: step.index,
                    })
                  }}
                  className={`min-h-11 rounded-xl border px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                    active
                      ? STAGE_BUTTON_ACTIVE_CLASSES[step.role]
                      : 'border-neutral-800 bg-neutral-950/70 text-neutral-300 hover:border-neutral-600'
                  }`}
                >
                  <span className="block text-[10px] font-semibold uppercase opacity-75">
                    Paso {step.index + 1}/{totalDisplaySteps}
                  </span>
                  <span className="line-clamp-1">{step.summary}</span>
                </button>
              )
            })}
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="font-semibold leading-snug text-neutral-100">
              {activeStep.detail}
            </p>
            <div
              data-technique-brief="true"
              className="space-y-0.5 rounded-xl bg-neutral-950/65 px-2.5 py-2 text-[11px] leading-snug"
            >
              <p className="text-neutral-200">
                <span className="font-bold text-amber-300">Qué:</span>{' '}
                {technique.what}
              </p>
              <p className="text-neutral-200">
                <span className="font-bold text-emerald-300">Cómo:</span>{' '}
                {technique.how}
              </p>
              <p className="text-neutral-300">
                <span className="font-bold text-sky-300">Por qué:</span>{' '}
                {technique.why}
              </p>
            </div>
            <p className="text-neutral-300">{laterality.repRule}</p>
            {!executionGuide && (
              <p className="text-neutral-400">{scene.breath_cue}</p>
            )}
          </div>

          {primaryLoadedZones.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-neutral-400">Cadena:</span>
              {primaryLoadedZones.map((zone) => (
                <span
                  key={zone}
                  className="rounded-md bg-neutral-800/80 px-2 py-0.5 font-medium text-amber-200"
                >
                  {BODY_ZONE_LABELS[zone]}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
