/**
 * ORIGO (RAÍZ) — Manifiesto de Vídeos del Piloto (Plan Maestro v1.1 — Fase 2, Opción C).
 *
 * Estrategia Opción C (1 vídeo maestro fluido 6–10 s + Reproductor en 2 Fases por timestamps):
 * - Fase 1 (Paso a paso): pausa nítida de `STEP_HOLD_DURATION_MS` (3 000 ms) en cada postura
 *   clave definida en `step_cue_times_sec` (1-a-1 con `ExerciseExecutionGuide.execution_steps`).
 * - Fase 2 (Ritmo real): reproducción continua con soltura a velocidad normal (`1×`).
 *
 * Módulo de datos puro (sin dependencias de React ni DOM).
 */

export type VideoCameraAngle = 'lateral' | 'three_quarter' | 'frontal'

export type VideoPlaybackMode = 'two_phase' | 'normal_1x' | 'slow_05x'

export type VideoProductionStatus = 'ready' | 'pending_render'

export interface ExerciseVideoAsset {
  exercise_id: string
  /** Ruta relativa desde `public/` compatible con `/`, `/origo-raiz/` y `./` (Capacitor) */
  mp4_path: string
  webm_path?: string
  poster_path: string
  /** Duración objetivo del clip maestro fluido en segundos */
  duration_sec: number
  /** Timestamps en segundos (1-a-1 con `execution_steps`) donde pausar 3 s en Fase 1 */
  step_cue_times_sec: readonly number[]
  camera_angle: VideoCameraAngle
  /** Equipamiento real visible en el encuadre del estudio oscuro ORIGO */
  visible_equipment: readonly string[]
  /** Estado de disponibilidad del archivo renderizado en `public/videos/pilot/` */
  status: VideoProductionStatus
  /** Presupuesto de tamaño comprimido (KB) para calcular descarga offline */
  estimated_size_kb: number
}

/** Pausa obligatoria por paso en Fase 1 del modo 2 Fases (3 segundos exactos) */
export const STEP_HOLD_DURATION_MS = 3_000

/** Cadencia legible para texto resumido de pasos en tarjetas compactas y previews */
export const READABLE_COMPACT_STEP_MS = 3_000

/** Duración por defecto de Fase 2 (ejecución fluida) en el modo 2 Fases antes de reiniciar */
export const TWO_PHASE_FLUID_PREVIEW_MS = 6_000

/** Los 15 ejercicios oficiales del Piloto Google Flow (Plan Maestro v1.1, Sección 4.1) */
export const PILOT_VIDEO_EXERCISE_IDS = [
  'dns-hard-rolling',
  'dns-leopard-crawl',
  'dns-quadruped-rocking',
  'dns-naked-turkish-getup',
  'dns-shin-box-flow',
  'contrology-standing-rolldown',
  'contrology-shoulder-bridge',
  'contrology-swan-dive',
  'primal-predator-uncoil',
  'primal-crab-to-panther',
  'primal-spine-wave',
  'mob-cossack-squat-flow',
  'elastic-adumu-jumps',
  'leon-hindu-pushups',
  'leon-pullups-passive-hang',
] as const

export const EXERCISE_VIDEO_MANIFEST: readonly ExerciseVideoAsset[] = [
  {
    exercise_id: 'dns-hard-rolling',
    mp4_path: 'videos/pilot/dns-hard-rolling.mp4',
    webm_path: 'videos/pilot/dns-hard-rolling.webm',
    poster_path: 'videos/pilot/dns-hard-rolling.webp',
    duration_sec: 19.3,
    step_cue_times_sec: [1.0, 2.0, 3.0, 4.0, 7.2, 12.0],
    camera_angle: 'three_quarter',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'ready',
    estimated_size_kb: 915,
  },
  {
    exercise_id: 'dns-leopard-crawl',
    mp4_path: 'videos/pilot/dns-leopard-crawl.mp4',
    webm_path: 'videos/pilot/dns-leopard-crawl.webm',
    poster_path: 'videos/pilot/dns-leopard-crawl.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.8, 3.3, 5.0, 6.8, 8.5],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'dns-quadruped-rocking',
    mp4_path: 'videos/pilot/dns-quadruped-rocking.mp4',
    webm_path: 'videos/pilot/dns-quadruped-rocking.webm',
    poster_path: 'videos/pilot/dns-quadruped-rocking.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.5, 5.1, 6.8, 8.5],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 850,
  },
  {
    exercise_id: 'dns-naked-turkish-getup',
    mp4_path: 'videos/pilot/dns-naked-turkish-getup.mp4',
    webm_path: 'videos/pilot/dns-naked-turkish-getup.webm',
    poster_path: 'videos/pilot/dns-naked-turkish-getup.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.6, 2.9, 4.2, 5.7, 7.4, 8.9],
    camera_angle: 'three_quarter',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 980,
  },
  {
    exercise_id: 'dns-shin-box-flow',
    mp4_path: 'videos/pilot/dns-shin-box-flow.mp4',
    webm_path: 'videos/pilot/dns-shin-box-flow.webm',
    poster_path: 'videos/pilot/dns-shin-box-flow.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.8, 3.4, 5.0, 6.8, 8.5],
    camera_angle: 'frontal',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'contrology-standing-rolldown',
    mp4_path: 'videos/pilot/contrology-standing-rolldown.mp4',
    webm_path: 'videos/pilot/contrology-standing-rolldown.webm',
    poster_path: 'videos/pilot/contrology-standing-rolldown.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.6, 5.2, 7.0, 8.7],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'contrology-shoulder-bridge',
    mp4_path: 'videos/pilot/contrology-shoulder-bridge.mp4',
    webm_path: 'videos/pilot/contrology-shoulder-bridge.webm',
    poster_path: 'videos/pilot/contrology-shoulder-bridge.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.4, 5.1, 6.8, 8.6],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 860,
  },
  {
    exercise_id: 'contrology-swan-dive',
    mp4_path: 'videos/pilot/contrology-swan-dive.mp4',
    webm_path: 'videos/pilot/contrology-swan-dive.webm',
    poster_path: 'videos/pilot/contrology-swan-dive.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.8, 3.4, 5.2, 7.0, 8.6],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 850,
  },
  {
    exercise_id: 'primal-predator-uncoil',
    mp4_path: 'videos/pilot/primal-predator-uncoil.mp4',
    webm_path: 'videos/pilot/primal-predator-uncoil.webm',
    poster_path: 'videos/pilot/primal-predator-uncoil.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.7, 5.4, 7.2, 8.8],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 900,
  },
  {
    exercise_id: 'primal-crab-to-panther',
    mp4_path: 'videos/pilot/primal-crab-to-panther.mp4',
    webm_path: 'videos/pilot/primal-crab-to-panther.webm',
    poster_path: 'videos/pilot/primal-crab-to-panther.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 2.0, 3.6, 5.3, 7.1, 8.7],
    camera_angle: 'three_quarter',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 930,
  },
  {
    exercise_id: 'primal-spine-wave',
    mp4_path: 'videos/pilot/primal-spine-wave.mp4',
    webm_path: 'videos/pilot/primal-spine-wave.webm',
    poster_path: 'videos/pilot/primal-spine-wave.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.5, 5.2, 7.0, 8.6],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 860,
  },
  {
    exercise_id: 'mob-cossack-squat-flow',
    mp4_path: 'videos/pilot/mob-cossack-squat-flow.mp4',
    webm_path: 'videos/pilot/mob-cossack-squat-flow.webm',
    poster_path: 'videos/pilot/mob-cossack-squat-flow.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.5, 5.2, 7.0, 8.7],
    camera_angle: 'frontal',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'elastic-adumu-jumps',
    mp4_path: 'videos/pilot/elastic-adumu-jumps.mp4',
    webm_path: 'videos/pilot/elastic-adumu-jumps.webm',
    poster_path: 'videos/pilot/elastic-adumu-jumps.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.5, 2.3, 4.2, 6.2, 8.2],
    camera_angle: 'three_quarter',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'leon-hindu-pushups',
    mp4_path: 'videos/pilot/leon-hindu-pushups.mp4',
    webm_path: 'videos/pilot/leon-hindu-pushups.webm',
    poster_path: 'videos/pilot/leon-hindu-pushups.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.5, 5.3, 7.0, 8.7],
    camera_angle: 'lateral',
    visible_equipment: ['Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 880,
  },
  {
    exercise_id: 'leon-pullups-passive-hang',
    mp4_path: 'videos/pilot/leon-pullups-passive-hang.mp4',
    webm_path: 'videos/pilot/leon-pullups-passive-hang.webm',
    poster_path: 'videos/pilot/leon-pullups-passive-hang.webp',
    duration_sec: 10,
    step_cue_times_sec: [0.4, 1.9, 3.5, 5.2, 6.9, 8.6],
    camera_angle: 'three_quarter',
    visible_equipment: ['Barra de dominadas', 'Esterilla / Suelo técnico'],
    status: 'pending_render',
    estimated_size_kb: 940,
  },
] as const

const VIDEO_MANIFEST_MAP: ReadonlyMap<string, ExerciseVideoAsset> = new Map(
  EXERCISE_VIDEO_MANIFEST.map((asset) => [asset.exercise_id, asset]),
)

export function getExerciseVideoSpec(
  exerciseId: string,
): ExerciseVideoAsset | undefined {
  return VIDEO_MANIFEST_MAP.get(exerciseId)
}

export function getReadyExerciseVideoAsset(
  exerciseId: string,
): ExerciseVideoAsset | undefined {
  const asset = VIDEO_MANIFEST_MAP.get(exerciseId)
  return asset?.status === 'ready' ? asset : undefined
}

export function listReadyPilotVideoAssets(): readonly ExerciseVideoAsset[] {
  return EXERCISE_VIDEO_MANIFEST.filter((asset) => asset.status === 'ready')
}

export function resolvePublicVideoUrl(
  relativePath: string,
  baseUrl = '/',
): string {
  const cleanRel = relativePath.replace(/^\/+/, '')
  const trimmedBase = baseUrl.trim()
  if (!trimmedBase || trimmedBase === '/') {
    return `/${cleanRel}`
  }
  if (trimmedBase === '.' || trimmedBase === './') {
    return `./${cleanRel}`
  }
  const normalizedBase = trimmedBase.endsWith('/')
    ? trimmedBase
    : `${trimmedBase}/`
  return `${normalizedBase}${cleanRel}`
}

export interface TwoPhaseTimelineSnapshot {
  /** 'step_hold' = Fase 1 (pausa 3 s por paso); 'fluid_run' = Fase 2 (ejecución con soltura 1×) */
  phase: 'step_hold' | 'fluid_run'
  /** Índice activo del paso (0 .. totalSteps - 1) */
  stepIndex: number
  /** Progreso [0..1] dentro de la pausa de 3 s en Fase 1 (o del bloque fluido en Fase 2) */
  phaseProgress: number
  /** Segundos restantes redondeados hacia arriba (3..1) durante la pausa de Fase 1 */
  holdSecondsRemaining: number
}

/**
 * Resuelve de forma pura y determinista el estado del modo "2 Fases (3 s por paso → ritmo real 1×)"
 * a partir del tiempo transcurrido en milisegundos.
 */
export function resolveTwoPhaseTimeline(
  elapsedMs: number,
  totalSteps: number,
  options?: {
    holdMsPerStep?: number
    fluidPhaseMs?: number
  },
): TwoPhaseTimelineSnapshot {
  const safeSteps = Math.max(1, Math.floor(totalSteps))
  const holdMs = Math.max(500, options?.holdMsPerStep ?? STEP_HOLD_DURATION_MS)
  const fluidMs = Math.max(
    1_000,
    options?.fluidPhaseMs ?? TWO_PHASE_FLUID_PREVIEW_MS,
  )
  const stepPhaseTotalMs = safeSteps * holdMs
  const fullCycleMs = stepPhaseTotalMs + fluidMs
  const normalizedMs =
    ((elapsedMs % fullCycleMs) + fullCycleMs) % fullCycleMs

  if (normalizedMs < stepPhaseTotalMs) {
    const stepIndex = Math.min(safeSteps - 1, Math.floor(normalizedMs / holdMs))
    const withinStepMs = normalizedMs - stepIndex * holdMs
    const remainingMs = Math.max(0, holdMs - withinStepMs)
    return {
      phase: 'step_hold',
      stepIndex,
      phaseProgress: Math.min(1, Math.max(0, withinStepMs / holdMs)),
      holdSecondsRemaining: Math.max(1, Math.ceil(remainingMs / 1_000)),
    }
  }

  const withinFluidMs = normalizedMs - stepPhaseTotalMs
  const fluidProgress = Math.min(1, Math.max(0, withinFluidMs / fluidMs))
  const fluidStepIndex = Math.min(
    safeSteps - 1,
    Math.floor(fluidProgress * safeSteps),
  )

  return {
    phase: 'fluid_run',
    stepIndex: fluidStepIndex,
    phaseProgress: fluidProgress,
    holdSecondsRemaining: 0,
  }
}

/**
 * Mapea el tiempo actual (`currentTime`) de un vídeo `<video>` al índice de paso
 * correspondiente usando sus timestamps calibrados `step_cue_times_sec`.
 */
export function resolveStepIndexForVideoTime(
  currentTimeSec: number,
  stepCueTimesSec: readonly number[],
): number {
  if (stepCueTimesSec.length === 0) {
    return 0
  }
  const safeTime = Number.isFinite(currentTimeSec)
    ? Math.max(0, currentTimeSec)
    : 0
  let matched = 0
  for (let i = 0; i < stepCueTimesSec.length; i += 1) {
    if (safeTime >= stepCueTimesSec[i]) {
      matched = i
    } else {
      break
    }
  }
  return matched
}
