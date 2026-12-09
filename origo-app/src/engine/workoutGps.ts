import type { Exercise, WorkoutBlock } from '../types/domain'
import {
  classifyGpsAccuracy,
  computeHaversineMeters,
  type GpsAccuracyStatus,
  type GpsSample,
} from './fitnessTestRunner'
import {
  RUN_PACE_DROP_EXERCISE_IDS,
  type BlockGpsMetric,
} from './sessionIntensity'

const MAX_PLAUSIBLE_HUMAN_SPEED_MPS = 13.5

/**
 * Ejercicios adicionales de desplazamiento rápido / trineo / cuesta elegibles para
 * medición opcional por GPS local durante bloques en vivo.
 */
export const GPS_ELIGIBLE_RUN_EXERCISE_IDS: ReadonlySet<string> = new Set([
  ...RUN_PACE_DROP_EXERCISE_IDS,
  'equip-backward-sled-drag',
])

const RUN_NAME_MATCH_REGEX =
  /\b(sprint|sprints|carrera|correr|persecucion|cuesta|marcha potente|trineo|shuttle|trote|rodaje|run|running)\b/i

const NON_GPS_STATIONARY_OR_CRAWL_REGEX =
  /\b(gateo|oso|leopardo|lagarto|mono|burpee|sprawl|reaccion desde el suelo|incorporaciones|standup|salto|pogo|adumu|cangrejo|escalador)\b/i

export interface WorkoutBlockGpsTrack {
  readonly exercise_id: string
  readonly max_accuracy_m: number
  readonly distance_m: number
  readonly latest_accuracy_m: number | null
  readonly accuracy_status: GpsAccuracyStatus
  readonly accepted_samples: number
  readonly rejected_accuracy_count: number
  readonly rejected_jump_count: number
  readonly last_accepted_sample: GpsSample | null
  readonly warning: string | null
}

function normalizeAsciiLower(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Determina de forma pura si un ejercicio corresponde a carrera, sprint o
 * desplazamiento rápido apto para seguimiento GPS local.
 */
export function isGpsEligibleWorkoutExercise(
  exercise: Exercise | undefined,
): boolean {
  if (!exercise) {
    return false
  }
  if (GPS_ELIGIBLE_RUN_EXERCISE_IDS.has(exercise.id)) {
    return true
  }

  const normalizedName = normalizeAsciiLower(exercise.name)
  const normalizedFreeletics = exercise.freeletics_term
    ? normalizeAsciiLower(exercise.freeletics_term)
    : ''

  if (
    NON_GPS_STATIONARY_OR_CRAWL_REGEX.test(normalizedName) &&
    !RUN_NAME_MATCH_REGEX.test(normalizedName)
  ) {
    return false
  }

  if (
    normalizedFreeletics.includes('sprint') ||
    /\brun(ning)?\b/.test(normalizedFreeletics)
  ) {
    return true
  }

  return RUN_NAME_MATCH_REGEX.test(normalizedName)
}

/**
 * Determina si un bloque concreto de sesión activa habilita seguimiento GPS local.
 * Nunca interfiere con fases de movilidad/descompresión (Acecho DNS / Descompresión Felina).
 */
export function isGpsEligibleWorkoutBlock(
  block: Pick<WorkoutBlock, 'exercise_id' | 'phase' | 'stopping_criterion'>,
  exercise: Exercise | undefined,
): boolean {
  if (block.phase !== 'main_event') {
    return false
  }
  if (GPS_ELIGIBLE_RUN_EXERCISE_IDS.has(block.exercise_id)) {
    return true
  }
  return isGpsEligibleWorkoutExercise(exercise)
}

export function getWorkoutBlockMaxGpsAccuracyM(
  exercise: Exercise | undefined,
  plannedDurationSec: number,
): number {
  const isShortSprint =
    plannedDurationSec <= 45 ||
    (exercise !== undefined &&
      normalizeAsciiLower(exercise.name).includes('sprint'))
  return isShortSprint ? 18 : 25
}

export function createWorkoutBlockGpsTrack(
  exerciseId: string,
  maxAccuracyM: number,
): WorkoutBlockGpsTrack {
  return {
    exercise_id: exerciseId,
    max_accuracy_m: maxAccuracyM,
    distance_m: 0,
    latest_accuracy_m: null,
    accuracy_status: 'waiting',
    accepted_samples: 0,
    rejected_accuracy_count: 0,
    rejected_jump_count: 0,
    last_accepted_sample: null,
    warning: null,
  }
}

/**
 * Reinicia el ancla de posición al pausar para evitar saltos falsos si el usuario
 * se desplaza durante una pausa antes de reanudar el bloque.
 */
export function clearWorkoutBlockGpsAnchor(
  track: WorkoutBlockGpsTrack,
): WorkoutBlockGpsTrack {
  if (track.last_accepted_sample === null) {
    return track
  }
  return {
    ...track,
    last_accepted_sample: null,
  }
}

/**
 * Procesa una muestra GPS local aplicando control de precisión, filtro anti-deriva
 * y descarte de teletransportes imposibles (> 13.5 m/s).
 * Solo suma distancia cuando `isBlockRunning === true`.
 */
export function processWorkoutBlockGpsSample(
  track: WorkoutBlockGpsTrack,
  sample: GpsSample,
  isBlockRunning: boolean,
): WorkoutBlockGpsTrack {
  if (
    !Number.isFinite(sample.latitude) ||
    !Number.isFinite(sample.longitude) ||
    !Number.isFinite(sample.accuracy_m) ||
    sample.accuracy_m <= 0 ||
    !Number.isFinite(sample.timestamp_ms)
  ) {
    return track
  }

  const accuracyStatus = classifyGpsAccuracy(
    sample.accuracy_m,
    track.max_accuracy_m,
  )

  if (sample.accuracy_m > track.max_accuracy_m) {
    return {
      ...track,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: 'poor',
      rejected_accuracy_count: track.rejected_accuracy_count + 1,
      warning: `Precisión GPS baja (±${Math.round(sample.accuracy_m)} m; máx. ${track.max_accuracy_m} m). El cronómetro sigue funcionando con normalidad.`,
    }
  }

  if (!isBlockRunning) {
    return {
      ...track,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: accuracyStatus,
      last_accepted_sample: null,
      warning: null,
    }
  }

  const prev = track.last_accepted_sample
  if (prev === null) {
    return {
      ...track,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: accuracyStatus,
      accepted_samples: track.accepted_samples + 1,
      last_accepted_sample: sample,
      warning: null,
    }
  }

  const dtSec = (sample.timestamp_ms - prev.timestamp_ms) / 1000
  if (dtSec <= 0) {
    return track
  }

  const deltaM = computeHaversineMeters(
    prev.latitude,
    prev.longitude,
    sample.latitude,
    sample.longitude,
  )

  if (deltaM / dtSec > MAX_PLAUSIBLE_HUMAN_SPEED_MPS) {
    return {
      ...track,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: accuracyStatus,
      rejected_jump_count: track.rejected_jump_count + 1,
    }
  }

  const jitterFloorM = Math.max(2.0, sample.accuracy_m * 0.25)
  if (deltaM < jitterFloorM) {
    return {
      ...track,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: accuracyStatus,
      warning: null,
    }
  }

  return {
    ...track,
    distance_m: Math.round((track.distance_m + deltaM) * 10) / 10,
    latest_accuracy_m: Math.round(sample.accuracy_m),
    accuracy_status: accuracyStatus,
    accepted_samples: track.accepted_samples + 1,
    last_accepted_sample: sample,
    warning: null,
  }
}

export function finalizeWorkoutBlockGpsMetric(
  track: WorkoutBlockGpsTrack,
  actualDurationSec: number,
): BlockGpsMetric | null {
  const roundedDist = Math.round(track.distance_m)
  const roundedSec = Math.round(actualDurationSec)
  if (roundedDist < 5 || roundedSec < 1) {
    return null
  }
  return {
    distance_m: Math.min(50_000, roundedDist),
    duration_sec: Math.min(3_600, roundedSec),
  }
}

export function formatGpsPaceMinPerKm(
  distanceM: number,
  durationSec: number,
): string | null {
  if (
    !Number.isFinite(distanceM) ||
    !Number.isFinite(durationSec) ||
    distanceM < 15 ||
    durationSec < 2
  ) {
    return null
  }
  const secPerKm = Math.round((durationSec / distanceM) * 1000)
  if (!Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3599) {
    return null
  }
  const mins = Math.floor(secPerKm / 60)
  const secs = secPerKm % 60
  return `${mins}:${String(secs).padStart(2, '0')} /km`
}

export function formatGpsSpeedKmh(
  distanceM: number,
  durationSec: number,
): string | null {
  if (
    !Number.isFinite(distanceM) ||
    !Number.isFinite(durationSec) ||
    distanceM < 10 ||
    durationSec < 2
  ) {
    return null
  }
  const kmh = (distanceM / durationSec) * 3.6
  if (!Number.isFinite(kmh) || kmh <= 0 || kmh > 50) {
    return null
  }
  return `${kmh.toFixed(1)} km/h`
}
