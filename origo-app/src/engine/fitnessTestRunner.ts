import type { FitnessTestMetricKey } from './fitnessTest'
import type { HuntCueEvent } from './huntTimer'

const EARTH_RADIUS_METERS = 6_371_000
const MAX_PLAUSIBLE_HUMAN_SPEED_MPS = 13.5

export const GUIDED_PREP_COUNTDOWN_SEC = 5

export type GuidedTestMode =
  | 'countdown_reps'
  | 'stopwatch_duration'
  | 'gps_target_distance'
  | 'gps_timed_distance'

export type GuidedMeasurementSource = 'timer' | 'gps' | 'manual_stopwatch'

export type GuidedTestStatus = 'ready' | 'preparing' | 'running' | 'completed'

export type GpsAccuracyStatus = 'waiting' | 'good' | 'marginal' | 'poor'

export interface GuidedTestProtocol {
  readonly metric_key: FitnessTestMetricKey
  readonly title: string
  readonly mode: GuidedTestMode
  readonly target_duration_sec: number | null
  readonly target_distance_m: number | null
  readonly supports_gps: boolean
  /** Precisión GPS máxima admisible en metros para acumular distancia */
  readonly max_gps_accuracy_m: number
  readonly instruction: string
}

export const GUIDED_FITNESS_TEST_PROTOCOLS: readonly GuidedTestProtocol[] = [
  {
    metric_key: 'pushups_60s',
    title: 'Flexiones máximas (60 s)',
    mode: 'countdown_reps',
    target_duration_sec: 60,
    target_distance_m: null,
    supports_gps: false,
    max_gps_accuracy_m: 0,
    instruction:
      'Prepárate en plancha. Al sonar ¡GO!, suma todas las flexiones limpias posibles durante 60 s.',
  },
  {
    metric_key: 'squats_60s',
    title: 'Sentadillas máximas (60 s)',
    mode: 'countdown_reps',
    target_duration_sec: 60,
    target_distance_m: null,
    supports_gps: false,
    max_gps_accuracy_m: 0,
    instruction:
      'Pies firmes al ancho de hombros. Al sonar ¡GO!, encadena sentadillas profundas y fluidas durante 60 s.',
  },
  {
    metric_key: 'lunges_60s',
    title: 'Zancadas alternas (60 s)',
    mode: 'countdown_reps',
    target_duration_sec: 60,
    target_distance_m: null,
    supports_gps: false,
    max_gps_accuracy_m: 0,
    instruction:
      'Alterna pierna izquierda y derecha con rodilla alineada y torso erguido durante 60 s.',
  },
  {
    metric_key: 'plank_sec',
    title: 'Plancha abdominal cronometrada',
    mode: 'stopwatch_duration',
    target_duration_sec: null,
    target_distance_m: null,
    supports_gps: false,
    max_gps_accuracy_m: 0,
    instruction:
      'Sostén la plancha en bloque sin hundir la lumbar. Pulsa Parar al perder postura limpia.',
  },
  {
    metric_key: 'core_reps_60s',
    title: 'Abdomen / Core (60 s)',
    mode: 'countdown_reps',
    target_duration_sec: 60,
    target_distance_m: null,
    supports_gps: false,
    max_gps_accuracy_m: 0,
    instruction:
      'Suma repeticiones limpias de abdomen/core en 60 s sin tirar del cuello.',
  },
  {
    metric_key: 'sprint_50m_sec',
    title: 'Sprint 50 m',
    mode: 'gps_target_distance',
    target_duration_sec: null,
    target_distance_m: 50,
    supports_gps: true,
    max_gps_accuracy_m: 15,
    instruction:
      'Con GPS a cielo abierto el crono para al cubrir 50 m; si la señal no es precisa, usa el cronómetro manual en tramo medido.',
  },
  {
    metric_key: 'sprint_100m_sec',
    title: 'Sprint 100 m',
    mode: 'gps_target_distance',
    target_duration_sec: null,
    target_distance_m: 100,
    supports_gps: true,
    max_gps_accuracy_m: 18,
    instruction:
      'Acelera progresivo al sonar ¡GO! hasta cubrir 100 m (GPS automático o parada manual).',
  },
  {
    metric_key: 'run_1km_sec',
    title: 'Carrera continua 1 km',
    mode: 'gps_target_distance',
    target_duration_sec: null,
    target_distance_m: 1000,
    supports_gps: true,
    max_gps_accuracy_m: 25,
    instruction:
      'Mantén ritmo sostenido durante 1000 m. El GPS detiene el tiempo al alcanzar 1 km o puedes parar manualmente.',
  },
  {
    metric_key: 'run_6min_meters',
    title: 'Carrera continua (6 min)',
    mode: 'gps_timed_distance',
    target_duration_sec: 360,
    target_distance_m: null,
    supports_gps: true,
    max_gps_accuracy_m: 25,
    instruction:
      'Corre 6 minutos continuos acumulando distancia por GPS; al acabar podrás revisar y ajustar los metros.',
  },
  {
    metric_key: 'run_12min_meters',
    title: 'Carrera continua (12 min Cooper)',
    mode: 'gps_timed_distance',
    target_duration_sec: 720,
    target_distance_m: null,
    supports_gps: true,
    max_gps_accuracy_m: 25,
    instruction:
      'Corre 12 minutos a ritmo estable acumulando metros por GPS o introduce la distancia al terminar.',
  },
] as const

const PROTOCOL_BY_KEY: ReadonlyMap<FitnessTestMetricKey, GuidedTestProtocol> =
  new Map(GUIDED_FITNESS_TEST_PROTOCOLS.map((p) => [p.metric_key, p]))

export function getGuidedTestProtocol(
  key: FitnessTestMetricKey,
): GuidedTestProtocol | null {
  return PROTOCOL_BY_KEY.get(key) ?? null
}

export interface GpsSample {
  readonly latitude: number
  readonly longitude: number
  readonly accuracy_m: number
  readonly timestamp_ms: number
}

export interface GuidedGpsTrackState {
  readonly enabled: boolean
  readonly distance_m: number
  readonly latest_accuracy_m: number | null
  readonly accuracy_status: GpsAccuracyStatus
  readonly accepted_samples: number
  readonly rejected_accuracy_count: number
  readonly rejected_jump_count: number
  readonly last_accepted_sample: GpsSample | null
  readonly warning: string | null
}

export interface GuidedTestState {
  readonly protocol: GuidedTestProtocol
  readonly status: GuidedTestStatus
  readonly measurement_source: GuidedMeasurementSource
  readonly phase_started_at_ms: number | null
  readonly run_started_at_ms: number | null
  readonly finished_at_ms: number | null
  readonly elapsed_ms: number
  readonly last_prep_announced_sec: number | null
  readonly last_end_announced_sec: number | null
  readonly halfway_announced: boolean
  readonly gps: GuidedGpsTrackState
  /** Valor numérico volcado automáticamente (segundos o metros); null en pruebas de repeticiones */
  readonly result_value: number | null
  readonly completion_reason: string | null
}

export interface GuidedTestTransitionResult {
  readonly state: GuidedTestState
  readonly cues: readonly HuntCueEvent[]
}

export interface GuidedTestClockSnapshot {
  readonly prep_remaining_sec: number
  readonly elapsed_sec: number
  readonly remaining_sec: number | null
  readonly progress_pct: number
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180
}

function toCountdownSecond(value: number): 1 | 2 | 3 | 4 | 5 | null {
  if (
    value === 1 ||
    value === 2 ||
    value === 3 ||
    value === 4 ||
    value === 5
  ) {
    return value
  }
  return null
}

/**
 * Distancia geodésica pura (fórmula de Haversine) en metros entre dos coordenadas WGS84.
 */
export function computeHaversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return 0
  }
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const rLat1 = toRadians(lat1)
  const rLat2 = toRadians(lat2)

  const sinLat = Math.sin(dLat / 2)
  const sinLon = Math.sin(dLon / 2)
  const a =
    sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLon * sinLon
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
  return EARTH_RADIUS_METERS * c
}

export function classifyGpsAccuracy(
  accuracyM: number | null,
  maxAllowedM: number,
): GpsAccuracyStatus {
  if (accuracyM === null || !Number.isFinite(accuracyM) || accuracyM <= 0) {
    return 'waiting'
  }
  if (accuracyM <= Math.max(8, maxAllowedM * 0.65)) {
    return 'good'
  }
  if (accuracyM <= maxAllowedM) {
    return 'marginal'
  }
  return 'poor'
}

export function createGuidedTestState(
  protocol: GuidedTestProtocol,
  useGps: boolean,
): GuidedTestState {
  const gpsEnabled = protocol.supports_gps && useGps
  const source: GuidedMeasurementSource = gpsEnabled
    ? 'gps'
    : protocol.supports_gps
      ? 'manual_stopwatch'
      : 'timer'

  return {
    protocol,
    status: 'ready',
    measurement_source: source,
    phase_started_at_ms: null,
    run_started_at_ms: null,
    finished_at_ms: null,
    elapsed_ms: 0,
    last_prep_announced_sec: null,
    last_end_announced_sec: null,
    halfway_announced: false,
    gps: {
      enabled: gpsEnabled,
      distance_m: 0,
      latest_accuracy_m: null,
      accuracy_status: 'waiting',
      accepted_samples: 0,
      rejected_accuracy_count: 0,
      rejected_jump_count: 0,
      last_accepted_sample: null,
      warning: null,
    },
    result_value: null,
    completion_reason: null,
  }
}

export function startGuidedTest(
  state: GuidedTestState,
  nowMs: number,
  skipPrep: boolean = false,
): GuidedTestTransitionResult {
  if (state.status !== 'ready') {
    return { state, cues: [] }
  }

  if (skipPrep) {
    const next: GuidedTestState = {
      ...state,
      status: 'running',
      phase_started_at_ms: nowMs,
      run_started_at_ms: nowMs,
      elapsed_ms: 0,
    }
    return {
      state: next,
      cues: [{ kind: 'block_start', label: '¡GO!' }],
    }
  }

  const next: GuidedTestState = {
    ...state,
    status: 'preparing',
    phase_started_at_ms: nowMs,
    last_prep_announced_sec: GUIDED_PREP_COUNTDOWN_SEC,
  }
  return {
    state: next,
    cues: [
      {
        kind: 'prep_countdown_tick',
        countdown_sec: GUIDED_PREP_COUNTDOWN_SEC,
        label: String(GUIDED_PREP_COUNTDOWN_SEC),
      },
    ],
  }
}

export function switchGuidedTestToManual(
  state: GuidedTestState,
  warning: string | null = null,
): GuidedTestState {
  if (!state.protocol.supports_gps) {
    return state
  }
  return {
    ...state,
    measurement_source: 'manual_stopwatch',
    gps: {
      ...state.gps,
      enabled: false,
      warning: warning ?? state.gps.warning,
    },
  }
}

function finalizeTimedResult(
  protocol: GuidedTestProtocol,
  elapsedMs: number,
  gpsDistanceM: number,
): number | null {
  switch (protocol.mode) {
    case 'countdown_reps':
      return null
    case 'stopwatch_duration':
      return Math.max(1, Math.round(elapsedMs / 1000))
    case 'gps_target_distance': {
      const sec = elapsedMs / 1000
      if (protocol.metric_key === 'run_1km_sec') {
        return Math.max(1, Math.round(sec))
      }
      return Math.max(0.1, Math.round(sec * 100) / 100)
    }
    case 'gps_timed_distance':
      return gpsDistanceM > 0 ? Math.round(gpsDistanceM) : null
  }
}

export function tickGuidedTest(
  state: GuidedTestState,
  nowMs: number,
): GuidedTestTransitionResult {
  if (state.status === 'ready' || state.status === 'completed') {
    return { state, cues: [] }
  }

  const cues: HuntCueEvent[] = []

  if (state.status === 'preparing') {
    const startMs = state.phase_started_at_ms ?? nowMs
    const elapsedPrepMs = Math.max(0, nowMs - startMs)
    const prepTotalMs = GUIDED_PREP_COUNTDOWN_SEC * 1000

    if (elapsedPrepMs >= prepTotalMs) {
      const runStartMs = startMs + prepTotalMs
      const next: GuidedTestState = {
        ...state,
        status: 'running',
        phase_started_at_ms: runStartMs,
        run_started_at_ms: runStartMs,
        elapsed_ms: Math.max(0, nowMs - runStartMs),
        last_prep_announced_sec: 0,
      }
      cues.push({ kind: 'block_start', label: '¡GO!' })
      return { state: next, cues }
    }

    const remSec = toCountdownSecond(Math.ceil((prepTotalMs - elapsedPrepMs) / 1000))
    if (remSec !== null && remSec !== state.last_prep_announced_sec) {
      cues.push({
        kind: 'prep_countdown_tick',
        countdown_sec: remSec,
        label: String(remSec),
      })
      return {
        state: { ...state, last_prep_announced_sec: remSec },
        cues,
      }
    }
    return { state, cues }
  }

  // status === 'running'
  const runStartMs = state.run_started_at_ms ?? nowMs
  const elapsedMs = Math.max(0, nowMs - runStartMs)
  const targetSec = state.protocol.target_duration_sec

  if (targetSec !== null) {
    const targetMs = targetSec * 1000
    if (elapsedMs >= targetMs) {
      const result = finalizeTimedResult(
        state.protocol,
        targetMs,
        state.gps.distance_m,
      )
      const next: GuidedTestState = {
        ...state,
        status: 'completed',
        elapsed_ms: targetMs,
        finished_at_ms: runStartMs + targetMs,
        result_value: result,
        completion_reason:
          state.protocol.mode === 'countdown_reps'
            ? 'Tiempo completado (60 s). Introduce tus repeticiones limpias.'
            : result !== null
              ? `Tiempo completado: ${result} m medidos por GPS.`
              : 'Tiempo completado. Introduce la distancia recorrida manualmente.',
      }
      cues.push({ kind: 'session_complete', label: '¡Tiempo!' })
      return { state: next, cues }
    }

    let halfwayAnnounced = state.halfway_announced
    if (!halfwayAnnounced && elapsedMs >= targetMs / 2) {
      halfwayAnnounced = true
      cues.push({ kind: 'halfway_switch_side', label: 'Mitad del tiempo' })
    }

    let lastEndAnnounced = state.last_end_announced_sec
    const remSec = toCountdownSecond(Math.ceil((targetMs - elapsedMs) / 1000))
    if (remSec !== null && remSec !== lastEndAnnounced) {
      lastEndAnnounced = remSec
      cues.push({
        kind: 'block_countdown_tick',
        countdown_sec: remSec,
        label: String(remSec),
      })
    }

    return {
      state: {
        ...state,
        elapsed_ms: elapsedMs,
        halfway_announced: halfwayAnnounced,
        last_end_announced_sec: lastEndAnnounced,
      },
      cues,
    }
  }

  // Cronómetro abierto (plancha o distancia objetivo)
  return {
    state: {
      ...state,
      elapsed_ms: elapsedMs,
    },
    cues,
  }
}

export function stopGuidedTestManually(
  state: GuidedTestState,
  nowMs: number,
): GuidedTestTransitionResult {
  if (state.status !== 'running') {
    return { state, cues: [] }
  }
  const runStartMs = state.run_started_at_ms ?? nowMs
  const elapsedMs = Math.max(0, nowMs - runStartMs)
  const result = finalizeTimedResult(
    state.protocol,
    elapsedMs,
    state.gps.distance_m,
  )

  const next: GuidedTestState = {
    ...state,
    status: 'completed',
    elapsed_ms: elapsedMs,
    finished_at_ms: nowMs,
    result_value: result,
    completion_reason:
      state.protocol.mode === 'countdown_reps'
        ? 'Prueba detenida manualmente. Introduce tus repeticiones si deseas guardarlas.'
        : 'Cronómetro detenido manualmente y resultado volcado al formulario.',
  }
  return {
    state: next,
    cues: [{ kind: 'session_complete', label: '¡Prueba detenida!' }],
  }
}

export function processGuidedGpsSample(
  state: GuidedTestState,
  sample: GpsSample,
): GuidedTestTransitionResult {
  if (!state.protocol.supports_gps || !state.gps.enabled) {
    return { state, cues: [] }
  }
  if (
    !Number.isFinite(sample.latitude) ||
    !Number.isFinite(sample.longitude) ||
    !Number.isFinite(sample.accuracy_m) ||
    sample.accuracy_m <= 0 ||
    !Number.isFinite(sample.timestamp_ms)
  ) {
    return { state, cues: [] }
  }

  const maxAcc = state.protocol.max_gps_accuracy_m
  const accuracyStatus = classifyGpsAccuracy(sample.accuracy_m, maxAcc)

  // Filtrado por precisión mínima exigida
  if (sample.accuracy_m > maxAcc) {
    const next: GuidedTestState = {
      ...state,
      gps: {
        ...state.gps,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: 'poor',
        rejected_accuracy_count: state.gps.rejected_accuracy_count + 1,
        warning: `Precisión GPS insuficiente (±${Math.round(sample.accuracy_m)} m; máx. ${maxAcc} m). Sal a cielo abierto o usa el cronómetro manual.`,
      },
    }
    return { state: next, cues: [] }
  }

  // Antes de correr (ready / preparing): solo verificamos señal y fijamos punto de partida
  if (state.status !== 'running') {
    const next: GuidedTestState = {
      ...state,
      gps: {
        ...state.gps,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: accuracyStatus,
        last_accepted_sample:
          state.status === 'preparing' ? sample : state.gps.last_accepted_sample,
        warning: null,
      },
    }
    return { state: next, cues: [] }
  }

  const prev = state.gps.last_accepted_sample
  if (prev === null) {
    const next: GuidedTestState = {
      ...state,
      gps: {
        ...state.gps,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: accuracyStatus,
        accepted_samples: state.gps.accepted_samples + 1,
        last_accepted_sample: sample,
        warning: null,
      },
    }
    return { state: next, cues: [] }
  }

  const dtSec = (sample.timestamp_ms - prev.timestamp_ms) / 1000
  if (dtSec <= 0) {
    return { state, cues: [] }
  }

  const deltaM = computeHaversineMeters(
    prev.latitude,
    prev.longitude,
    sample.latitude,
    sample.longitude,
  )

  // Descartar saltos físicamente imposibles (> 13.5 m/s)
  if (deltaM / dtSec > MAX_PLAUSIBLE_HUMAN_SPEED_MPS) {
    const next: GuidedTestState = {
      ...state,
      gps: {
        ...state.gps,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: accuracyStatus,
        rejected_jump_count: state.gps.rejected_jump_count + 1,
      },
    }
    return { state: next, cues: [] }
  }

  // Filtrado de deriva estacionaria
  const jitterFloorM = Math.max(2.0, sample.accuracy_m * 0.25)
  if (deltaM < jitterFloorM) {
    const next: GuidedTestState = {
      ...state,
      gps: {
        ...state.gps,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: accuracyStatus,
        warning: null,
      },
    }
    return { state: next, cues: [] }
  }

  const prevDistance = state.gps.distance_m
  const newDistance = prevDistance + deltaM
  const targetM = state.protocol.target_distance_m

  // ¿Cruzó la meta de distancia objetivo (50 m / 100 m / 1 km)?
  if (
    state.protocol.mode === 'gps_target_distance' &&
    targetM !== null &&
    newDistance >= targetM
  ) {
    const runStartMs = state.run_started_at_ms ?? prev.timestamp_ms
    const fraction = Math.max(
      0,
      Math.min(1, (targetM - prevDistance) / deltaM),
    )
    const interpolatedFinishMs =
      prev.timestamp_ms + (sample.timestamp_ms - prev.timestamp_ms) * fraction
    const elapsedMs = Math.max(100, interpolatedFinishMs - runStartMs)
    const result = finalizeTimedResult(state.protocol, elapsedMs, targetM)

    const next: GuidedTestState = {
      ...state,
      status: 'completed',
      elapsed_ms: elapsedMs,
      finished_at_ms: interpolatedFinishMs,
      result_value: result,
      completion_reason: `Meta de ${targetM} m completada por GPS (±${Math.round(sample.accuracy_m)} m).`,
      gps: {
        ...state.gps,
        distance_m: targetM,
        latest_accuracy_m: Math.round(sample.accuracy_m),
        accuracy_status: accuracyStatus,
        accepted_samples: state.gps.accepted_samples + 1,
        last_accepted_sample: sample,
        warning: null,
      },
    }
    return {
      state: next,
      cues: [{ kind: 'session_complete', label: `¡Meta ${targetM} metros!` }],
    }
  }

  const next: GuidedTestState = {
    ...state,
    gps: {
      ...state.gps,
      distance_m: Math.round(newDistance * 10) / 10,
      latest_accuracy_m: Math.round(sample.accuracy_m),
      accuracy_status: accuracyStatus,
      accepted_samples: state.gps.accepted_samples + 1,
      last_accepted_sample: sample,
      warning: null,
    },
  }
  return { state: next, cues: [] }
}

export function getGuidedTestClockSnapshot(
  state: GuidedTestState,
  nowMs: number,
): GuidedTestClockSnapshot {
  if (state.status === 'ready') {
    return {
      prep_remaining_sec: GUIDED_PREP_COUNTDOWN_SEC,
      elapsed_sec: 0,
      remaining_sec: state.protocol.target_duration_sec,
      progress_pct: 0,
    }
  }

  if (state.status === 'preparing') {
    const startMs = state.phase_started_at_ms ?? nowMs
    const remMs = Math.max(
      0,
      GUIDED_PREP_COUNTDOWN_SEC * 1000 - Math.max(0, nowMs - startMs),
    )
    return {
      prep_remaining_sec: Math.ceil(remMs / 1000),
      elapsed_sec: 0,
      remaining_sec: state.protocol.target_duration_sec,
      progress_pct: 0,
    }
  }

  const elapsedMs =
    state.status === 'completed'
      ? state.elapsed_ms
      : Math.max(0, nowMs - (state.run_started_at_ms ?? nowMs))
  const elapsedSec = elapsedMs / 1000
  const targetSec = state.protocol.target_duration_sec
  const targetM = state.protocol.target_distance_m

  let progressPct = 0
  if (targetSec !== null && targetSec > 0) {
    progressPct = Math.min(100, Math.round((elapsedSec / targetSec) * 100))
  } else if (targetM !== null && targetM > 0 && state.gps.enabled) {
    progressPct = Math.min(100, Math.round((state.gps.distance_m / targetM) * 100))
  }

  return {
    prep_remaining_sec: 0,
    elapsed_sec: elapsedSec,
    remaining_sec:
      targetSec !== null ? Math.max(0, Math.ceil(targetSec - elapsedSec)) : null,
    progress_pct: progressPct,
  }
}
