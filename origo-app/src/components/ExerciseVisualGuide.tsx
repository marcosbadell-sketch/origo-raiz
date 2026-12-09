import { Pause, Play, Sparkles } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import {
  resolveExerciseVisualSpec,
  type ExerciseVisualScene,
  type SceneApparatus,
  type StickPoseFrame,
} from '../data/exerciseMedia'
import { BODY_ZONES, BODY_ZONE_LABELS, type Exercise } from '../types/domain'

export interface ExerciseVisualGuideProps {
  exercise: Exercise
  variant?: 'full' | 'compact'
}

function renderApparatusSvg(
  apparatus: SceneApparatus,
  frame: StickPoseFrame,
  activePhase: 'a' | 'b',
) {
  switch (apparatus) {
    case 'bar':
      return (
        <g aria-hidden="true">
          <line
            x1="28"
            y1="16"
            x2="192"
            y2="16"
            stroke="#f59e0b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1="36"
            y1="16"
            x2="36"
            y2="136"
            stroke="#404040"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <line
            x1="184"
            y1="16"
            x2="184"
            y2="136"
            stroke="#404040"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
        </g>
      )
    case 'rings':
      return (
        <g aria-hidden="true">
          <line
            x1={frame.handA.x}
            y1="6"
            x2={frame.handA.x}
            y2={Math.max(12, frame.handA.y - 8)}
            stroke="#737373"
            strokeWidth="2"
          />
          <line
            x1={frame.handB.x}
            y1="6"
            x2={frame.handB.x}
            y2={Math.max(12, frame.handB.y - 8)}
            stroke="#737373"
            strokeWidth="2"
          />
          <circle
            cx={frame.handA.x}
            cy={frame.handA.y}
            r="8"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <circle
            cx={frame.handB.x}
            cy={frame.handB.y}
            r="8"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
          />
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
        </g>
      )
    case 'sled': {
      const sledOffsetX = Math.max(-8, Math.min(8, frame.handA.x - 156))
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <g transform={`translate(${sledOffsetX} 0)`}>
            <rect
              x="156"
              y="112"
              width="38"
              height="20"
              rx="3"
              fill="#262626"
              stroke="#f59e0b"
              strokeWidth="2.5"
            />
            <line
              x1="160"
              y1="62"
              x2="160"
              y2="112"
              stroke="#f59e0b"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1="150"
              y1="133"
              x2="198"
              y2="133"
              stroke="#a3a3a3"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </g>
      )
    }
    case 'rope': {
      const midX = Math.round((frame.handA.x + 200) / 2)
      const crestY = activePhase === 'a' ? frame.handA.y - 22 : frame.handA.y + 24
      const midY = activePhase === 'a' ? 78 : 66
      const lowerCrestY =
        activePhase === 'a' ? frame.handB.y + 14 : frame.handB.y - 16
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <path
            d={`M ${frame.handB.x} ${frame.handB.y} Q ${midX - 18} ${lowerCrestY} ${midX + 4} 84 T 200 78`}
            fill="none"
            stroke="#b45309"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d={`M ${frame.handA.x} ${frame.handA.y} Q ${midX - 16} ${crestY} ${midX + 4} ${midY} T 200 76`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="200" cy="77" r="4.5" fill="#a3a3a3" />
        </g>
      )
    }
    case 'clubbell': {
      const tipX = activePhase === 'a' ? frame.handB.x + 18 : frame.handB.x - 26
      const tipY = activePhase === 'a' ? frame.handB.y - 26 : frame.handB.y - 4
      const headX = activePhase === 'a' ? tipX + 3 : tipX - 3
      const headY = activePhase === 'a' ? tipY - 4 : tipY - 1
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <line
            x1={frame.handB.x}
            y1={frame.handB.y}
            x2={tipX}
            y2={tipY}
            stroke="#f59e0b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx={headX} cy={headY} r="5.5" fill="#f59e0b" />
        </g>
      )
    }
    case 'odd_object': {
      const objCx = frame.handA.x + 4
      const objCy = activePhase === 'a' ? frame.handA.y + 2 : frame.handA.y - 2
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <ellipse
            cx={objCx}
            cy={objCy}
            rx="14"
            ry="10"
            fill="#451a03"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
        </g>
      )
    }
    case 'staff': {
      const dx = frame.handB.x - frame.handA.x
      const dy = frame.handB.y - frame.handA.y
      const len = Math.hypot(dx, dy) || 1
      const extX = (dx / len) * 18
      const extY = (dy / len) * 18
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <line
            x1={frame.handA.x - extX}
            y1={frame.handA.y - extY}
            x2={frame.handB.x + extX}
            y2={frame.handB.y + extY}
            stroke="#f59e0b"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )
    }
    case 'parallettes':
      return (
        <g aria-hidden="true">
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
          <path
            d="M 54 134 L 54 118 L 92 118 L 92 134"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3.5"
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
            opacity="0.85"
          />
        </g>
      )
    case 'wall':
      return (
        <g aria-hidden="true">
          <line x1="184" y1="12" x2="184" y2="136" stroke="#525252" strokeWidth="4" />
          <line x1="16" y1="136" x2="204" y2="136" stroke="#3f3f46" strokeWidth="2" />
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
          stroke="#3f3f46"
          strokeWidth="2"
        />
      )
  }
}

function renderFigureSvg(
  frame: StickPoseFrame,
  markerIdPrefix: string,
  compact: boolean,
) {
  const arrowColors = {
    amber: '#fbbf24',
    emerald: '#34d399',
    sky: '#38bdf8',
  } as const

  const limbStroke = compact ? 3.2 : 3.8
  const backLimbStroke = compact ? 2.5 : 3

  return (
    <g>
      {/* Flechas vectoriales de movimiento */}
      {frame.arrows.map((arrow, idx) => {
        const accent = arrow.accent ?? 'amber'
        return (
          <line
            key={`arrow-${idx}`}
            x1={arrow.from.x}
            y1={arrow.from.y}
            x2={arrow.to.x}
            y2={arrow.to.y}
            stroke={arrowColors[accent]}
            strokeWidth={compact ? 2 : 2.5}
            strokeDasharray="4 3"
            strokeLinecap="round"
            markerEnd={`url(#${markerIdPrefix}-${accent})`}
          />
        )
      })}

      {/* Extremidades secundarias (plano trasero) */}
      <polyline
        points={`${frame.shoulder.x},${frame.shoulder.y} ${frame.elbowB.x},${frame.elbowB.y} ${frame.handB.x},${frame.handB.y}`}
        fill="none"
        stroke="#737373"
        strokeWidth={backLimbStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={`${frame.hip.x},${frame.hip.y} ${frame.kneeB.x},${frame.kneeB.y} ${frame.footB.x},${frame.footB.y}`}
        fill="none"
        stroke="#737373"
        strokeWidth={backLimbStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Columna / cadena axial */}
      <path
        d={`M ${frame.shoulder.x} ${frame.shoulder.y} Q ${frame.spineMid.x} ${frame.spineMid.y} ${frame.hip.x} ${frame.hip.y}`}
        fill="none"
        stroke="#fbbf24"
        strokeWidth={compact ? 4.2 : 5}
        strokeLinecap="round"
      />

      {/* Extremidades principales (plano delantero) */}
      <polyline
        points={`${frame.shoulder.x},${frame.shoulder.y} ${frame.elbowA.x},${frame.elbowA.y} ${frame.handA.x},${frame.handA.y}`}
        fill="none"
        stroke="#f5f5f5"
        strokeWidth={limbStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={`${frame.hip.x},${frame.hip.y} ${frame.kneeA.x},${frame.kneeA.y} ${frame.footA.x},${frame.footA.y}`}
        fill="none"
        stroke="#f5f5f5"
        strokeWidth={limbStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cabeza y nodos articulares clave */}
      <circle
        cx={frame.head.x}
        cy={frame.head.y}
        r={compact ? 7 : 8}
        fill="#171717"
        stroke="#f5f5f5"
        strokeWidth={compact ? 2.5 : 3}
      />
      <circle cx={frame.shoulder.x} cy={frame.shoulder.y} r="3" fill="#fbbf24" />
      <circle cx={frame.hip.x} cy={frame.hip.y} r="3.2" fill="#34d399" />
      <circle cx={frame.kneeA.x} cy={frame.kneeA.y} r="2.4" fill="#d4d4d4" />
    </g>
  )
}

function SceneSvgCanvas({
  scene,
  activePhase,
  compact,
  label,
}: {
  scene: ExerciseVisualScene
  activePhase: 'a' | 'b'
  compact: boolean
  label: string
}) {
  const uid = useId().replace(/:/g, '')
  const frame = activePhase === 'a' ? scene.frame_a : scene.frame_b

  return (
    <svg
      viewBox="0 0 220 146"
      role="img"
      aria-label={label}
      className={compact ? 'h-20 w-32 shrink-0' : 'h-44 w-full max-w-md'}
    >
      <defs>
        {(['amber', 'emerald', 'sky'] as const).map((colorKey) => {
          const fill =
            colorKey === 'amber'
              ? '#fbbf24'
              : colorKey === 'emerald'
                ? '#34d399'
                : '#38bdf8'
          return (
            <marker
              key={colorKey}
              id={`arrow-${uid}-${colorKey}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={fill} />
            </marker>
          )
        })}
      </defs>

      <rect
        x="2"
        y="2"
        width="216"
        height="142"
        rx="14"
        fill="#0a0a0a"
        stroke="#262626"
        strokeWidth="1.5"
      />
      {renderApparatusSvg(scene.apparatus, frame, activePhase)}
      {renderFigureSvg(frame, `arrow-${uid}`, compact)}
    </svg>
  )
}

export function ExerciseVisualGuide({
  exercise,
  variant = 'full',
}: ExerciseVisualGuideProps) {
  const resolved = resolveExerciseVisualSpec(exercise)
  const { scene } = resolved

  const [phaseState, setPhaseState] = useState<{
    exerciseId: string
    phase: 'a' | 'b'
    playing: boolean
  }>({
    exerciseId: exercise.id,
    phase: 'a',
    playing: false,
  })

  const activePhase: 'a' | 'b' =
    phaseState.exerciseId === exercise.id ? phaseState.phase : 'a'
  const isPlaying =
    phaseState.exerciseId === exercise.id ? phaseState.playing : false

  useEffect(() => {
    if (!isPlaying || variant === 'compact') {
      return
    }
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      return
    }
    const id = window.setInterval(() => {
      setPhaseState((prev) => ({
        exerciseId: exercise.id,
        phase: prev.exerciseId === exercise.id && prev.phase === 'a' ? 'b' : 'a',
        playing: true,
      }))
    }, 1400)
    return () => {
      window.clearInterval(id)
    }
  }, [isPlaying, variant, exercise.id])

  const handleTogglePlay = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      setPhaseState({
        exerciseId: exercise.id,
        phase: activePhase === 'a' ? 'b' : 'a',
        playing: false,
      })
      return
    }
    setPhaseState({
      exerciseId: exercise.id,
      phase: activePhase,
      playing: !isPlaying,
    })
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950/90 p-2">
        <SceneSvgCanvas
          scene={scene}
          activePhase="b"
          compact
          label={`Esquema visual offline de ${exercise.name}`}
        />
        <div className="min-w-0 space-y-1">
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Guía visual offline
          </span>
          <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-neutral-300">
            {scene.title}
          </p>
        </div>
      </div>
    )
  }

  const primaryLoadedZones = BODY_ZONES.filter(
    (z) => exercise.involved_zones[z] >= 2,
  ).slice(0, 4)

  return (
    <section
      aria-label="Guía visual offline"
      className="space-y-3 rounded-2xl border-2 border-neutral-800 bg-neutral-900/90 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-emerald-950/50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Guía visual 100 % offline
            </span>
            {exercise.freeletics_term === null && (
              <span className="rounded-full border border-neutral-700 bg-neutral-950 px-2 py-0.5 text-[11px] font-semibold text-neutral-300">
                Movimiento ancestral sin ref. Freeletics
              </span>
            )}
          </div>
          <h3 className="text-sm font-black text-neutral-50">{scene.title}</h3>
        </div>

        <button
          type="button"
          onClick={handleTogglePlay}
          aria-pressed={isPlaying}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs font-bold text-amber-300 hover:border-amber-400"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pausar secuencia
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Animar secuencia
            </>
          )}
        </button>
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-stretch">
        <div className="flex w-full items-center justify-center sm:w-auto">
          <SceneSvgCanvas
            scene={scene}
            activePhase={activePhase}
            compact={false}
            label={`${scene.title} — ${activePhase === 'a' ? scene.phase_a_label : scene.phase_b_label}`}
          />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3">
          <div
            role="group"
            aria-label="Fases del esquema visual"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              aria-pressed={activePhase === 'a'}
              onClick={() => {
                setPhaseState({
                  exerciseId: exercise.id,
                  phase: 'a',
                  playing: false,
                })
              }}
              className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                activePhase === 'a'
                  ? 'border-amber-400 bg-amber-400 text-neutral-950'
                  : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
              }`}
            >
              <span className="block text-[10px] uppercase opacity-75">
                Fase 1
              </span>
              {scene.phase_a_label}
            </button>

            <button
              type="button"
              aria-pressed={activePhase === 'b'}
              onClick={() => {
                setPhaseState({
                  exerciseId: exercise.id,
                  phase: 'b',
                  playing: false,
                })
              }}
              className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                activePhase === 'b'
                  ? 'border-emerald-400 bg-emerald-400 text-neutral-950'
                  : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-neutral-500'
              }`}
            >
              <span className="block text-[10px] uppercase opacity-75">
                Fase 2
              </span>
              {scene.phase_b_label}
            </button>
          </div>

          <div className="space-y-1.5 rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-xs">
            <p className="font-semibold text-neutral-100">
              {activePhase === 'a' ? scene.cue_phase_a : scene.cue_phase_b}
            </p>
            <p className="text-neutral-400">{scene.breath_cue}</p>
          </div>

          {primaryLoadedZones.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-neutral-400">
                Cadena protagonista:
              </span>
              {primaryLoadedZones.map((zone) => (
                <span
                  key={zone}
                  className="rounded-md border border-amber-500/40 bg-amber-950/30 px-2 py-0.5 font-semibold text-amber-200"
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
