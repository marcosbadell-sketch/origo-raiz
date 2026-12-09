import type { Exercise, SessionPhase, WorkoutBlock } from '../types/domain'

export const MIN_MAIN_EVENT_REPS = 1
export const MAX_MAIN_EVENT_REPS = 500

export const MIN_BLOCK_REPS = 1
export const MAX_BLOCK_REPS = 500
export const MAX_BLOCK_REPS_ENTRIES = 16

export const MIN_PACE_DROPS = 0
export const MAX_PACE_DROPS = 50
export const MAX_PACE_DROPS_ENTRIES = 16

export const RUN_EFFORT_QUALITIES = [
  'sharp',
  'moderate_drop',
  'heavy_drop',
] as const

export type RunEffortQuality = (typeof RUN_EFFORT_QUALITIES)[number]

export const MAX_RUN_QUALITY_ENTRIES = 16

export const MIN_GPS_DISTANCE_M = 1
export const MAX_GPS_DISTANCE_M = 50_000
export const MIN_GPS_DURATION_SEC = 1
export const MAX_GPS_DURATION_SEC = 3_600
export const MAX_GPS_METRICS_ENTRIES = 16

export interface BlockGpsMetric {
  distance_m: number
  duration_sec: number
}

/** Mapa de distancia/tiempo GPS por ejercicio de carrera en Evento Principal */
export type BlockGpsMetricsMap = Record<string, BlockGpsMetric>

export const RETEST_PRESETS = [
  'neutral',
  'gentle_return',
  'controlled_step_up',
] as const

export type RetestPreset = (typeof RETEST_PRESETS)[number]

/** Mapa de repeticiones por ejercicio en Evento Principal (exercise_id -> entero 1..500) */
export type BlockRepsMap = Record<string, number>

/** Mapa de cortes de esfuerzo / bajadas de ritmo máximo en bloques de carrera (exercise_id -> entero 0..50) */
export type BlockPaceDropsMap = Record<string, number>

/** Mapa de calidad / percepción de caída de velocidad y técnica en bloques de carrera */
export type BlockRunQualityMap = Record<string, RunEffortQuality>

export interface ResolveMainEventRepsOptions {
  /** false cuando la sesión es mixta o solo se anotaron algunos bloques completados de main_event */
  completeCoverage?: boolean
  /** Umbral alto del nivel (REP_THRESHOLDS_BY_LEVEL[level].high) a partir del cual una suma parcial es estrictamente pro-recuperación */
  minRepsForPartialCoverage?: number
}

export interface ParsedSessionNotes {
  /** Notas libres del usuario sin marcadores estructurados ni saltos de línea/espacios huérfanos */
  user_notes: string
  /** Repeticiones totales acumuladas opcionales del Evento Principal (1..500; en Nivel 3 dentro del esfuerzo único continuo sin series repetitivas), o null si no constan */
  main_event_reps: number | null
}

/**
 * Los 21 ejercicios no-movilidad del catálogo cuya naturaleza es puramente temporal,
 * isométrica, de distancia/acarreo, sprint, trineo, gateo continuo o tracción continua de cuerda.
 */
export const TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS: ReadonlySet<string> = new Set([
  'leon-predator-sprint',
  'equip-hill-predator-sprint',
  'equip-heavy-sled-push',
  'equip-backward-sled-drag',
  'exp-sled-harness-march',
  'exp-hill-power-march',
  'primal-offset-carry',
  'equip-bear-hug-carry',
  'exp-odd-bilateral-farmers-march',
  'equip-ring-support-turnout',
  'primal-assisted-one-arm-hang',
  'primal-single-leg-scan',
  'equip-primal-rope-waves',
  'leon-bear-walk',
  'dns-leopard-crawl',
  'primal-low-lizard-crawl',
  'primal-lateral-ape-walk',
  'exp-parallettes-neutral-crawl',
  'equip-hand-over-hand-rope-pull',
  'exp-seated-rope-pull',
  'exp-supine-long-lever-bridge',
])

/**
 * Subconjunto de los 5 ejercicios de carrera, aceleración y desplazamiento de alta exigencia
 * de velocidad (mutuamente excluyente con `isRepBasedExercise`), en los que se ofrece
 * registrar cuántas veces hubo que bajar el ritmo o cortar el esfuerzo máximo.
 */
export const RUN_PACE_DROP_EXERCISE_IDS: ReadonlySet<string> = new Set([
  'leon-predator-sprint',
  'equip-hill-predator-sprint',
  'equip-heavy-sled-push',
  'exp-sled-harness-march',
  'exp-hill-power-march',
])

/**
 * Los 20 ejercicios unilaterales / de dos lados del catálogo congelado de 113 ejercicios
 * que trabajan primero un lado durante la primera mitad del bloque y requieren aviso de
 * "Cambio de lado" a mitad del tiempo (`halfway_switch_side`).
 * Excluye ejercicios simétricos, bilaterales y alternos continuos repetición a repetición.
 */
export const SIDE_SWITCH_EXERCISE_IDS: ReadonlySet<string> = new Set([
  'contrology-side-bend-arch',
  'feline-active-pigeon',
  'feline-couch-psoas-opener',
  'feline-open-book-spiral',
  'mob-atg-ankle-knee-glide',
  'feline-thread-the-needle',
  'feline-pec-lat-opener',
  'feline-knight-psoas-lunge',
  'feline-crossed-posterior-fold',
  'primal-single-leg-scan',
  'primal-offset-carry',
  'equip-clubbell-shield-mill',
  'dns-naked-turkish-getup',
  'primal-assisted-one-arm-hang',
  'exp-contrology-mermaid-arch',
  'exp-feline-figure-four-release',
  'exp-feline-side-rib-breath',
  'exp-feline-standing-calf-hip-flow',
  'exp-feline-neck-scapula-decompress',
  'exp-forearm-side-reach',
])

/**
 * Expresiones regulares estrictamente lineales O(n) sin solapamiento:
 * excluyen `[` y saltos de línea dentro del grupo capturado para impedir ReDoS O(n²).
 */
const INTENSITY_MARKER_REGEX =
  /\[origo:intensity[ \t]+v=1[ \t]+reps=([^\][\r\n]{0,32})\]/g
const BLOCK_REPS_MARKER_REGEX =
  /\[origo:block_reps[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g
const PACE_DROPS_MARKER_REGEX =
  /\[origo:pace_drops[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g
const RUN_QUALITY_MARKER_REGEX =
  /\[origo:run_quality[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g
const RETEST_MARKER_REGEX =
  /\[origo:retest[ \t]+v=1[ \t]+preset=([^\][\r\n]{0,32})\]/g
const GPS_RUN_MARKER_REGEX =
  /\[origo:gps_run[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g
const DIGITS_ONLY_REGEX = /^\d+$/
const BLOCK_KEY_REGEX = /^[a-z0-9][a-z0-9_-]{0,63}$/
const BLOCK_REPS_PAIR_REGEX = /^([a-z0-9][a-z0-9_-]{0,63})=(\d{1,3})$/
const PACE_DROPS_PAIR_REGEX = /^([a-z0-9][a-z0-9_-]{0,63})=(\d{1,2})$/
const RUN_QUALITY_PAIR_REGEX =
  /^([a-z0-9][a-z0-9_-]{0,63})=(sharp|moderate_drop|heavy_drop)$/
const GPS_RUN_PAIR_REGEX =
  /^([a-z0-9][a-z0-9_-]{0,63})=(\d{1,5})m@(\d{1,4})s$/
const RUN_EFFORT_QUALITY_SET: ReadonlySet<string> = new Set(RUN_EFFORT_QUALITIES)
const RETEST_PRESET_SET: ReadonlySet<string> = new Set(RETEST_PRESETS)
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
])

function compareAscii(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function stripMarkerMatches(
  source: string,
  regex: RegExp,
  onMatch?: (rawPayload: string) => void,
): string {
  regex.lastIndex = 0
  const parts: string[] = []
  let cursor = 0
  let match: RegExpExecArray | null = regex.exec(source)

  while (match !== null) {
    const start = match.index
    const end = start + match[0].length
    onMatch?.(match[1])

    let trimStart = start
    while (
      trimStart > cursor &&
      (source[trimStart - 1] === ' ' || source[trimStart - 1] === '\t')
    ) {
      trimStart -= 1
    }

    let trimEnd = end
    while (
      trimEnd < source.length &&
      (source[trimEnd] === ' ' || source[trimEnd] === '\t')
    ) {
      trimEnd += 1
    }

    const atLineStart = trimStart === 0 || source[trimStart - 1] === '\n'
    const hasTrailingCrLf =
      trimEnd + 1 < source.length &&
      source[trimEnd] === '\r' &&
      source[trimEnd + 1] === '\n'
    const hasTrailingLf = trimEnd < source.length && source[trimEnd] === '\n'
    const atLineEnd = trimEnd === source.length || hasTrailingCrLf || hasTrailingLf

    if (atLineStart && atLineEnd) {
      let removeStart = trimStart
      let removeEnd = trimEnd

      if (hasTrailingCrLf) {
        removeEnd += 2
      } else if (hasTrailingLf) {
        removeEnd += 1
      } else if (
        removeStart - 2 >= cursor &&
        source[removeStart - 2] === '\r' &&
        source[removeStart - 1] === '\n'
      ) {
        removeStart -= 2
      } else if (removeStart - 1 >= cursor && source[removeStart - 1] === '\n') {
        removeStart -= 1
      }

      parts.push(source.slice(cursor, removeStart))
      cursor = removeEnd
    } else {
      parts.push(source.slice(cursor, start))
      cursor = end
    }

    match = regex.exec(source)
  }

  parts.push(source.slice(cursor))
  return parts.join('')
}

function sanitizeNumericBlockMap(
  rawMap: Readonly<Record<string, number>> | null | undefined,
  maxEntries: number,
  isValidValue: (value: unknown) => value is number,
): Record<string, number> | null {
  if (!isPlainRecord(rawMap)) {
    return null
  }

  const validEntries: Array<[string, number]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      BLOCK_KEY_REGEX.test(key) &&
      isValidValue(value)
    ) {
      validEntries.push([key, value])
    }
  }

  if (validEntries.length === 0) {
    return null
  }

  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, maxEntries)
  const clean: Record<string, number> = {}
  for (const [key, count] of capped) {
    clean[key] = count
  }

  return clean
}

function parseNumericBlockMapMarker(
  notes: string | undefined,
  markerRegex: RegExp,
  pairRegex: RegExp,
  maxEntries: number,
  isValidValue: (value: unknown) => value is number,
): Record<string, number> {
  if (typeof notes !== 'string' || notes.length === 0) {
    return {}
  }

  markerRegex.lastIndex = 0
  let lastValid: Record<string, number> | null = null
  let match: RegExpExecArray | null = markerRegex.exec(notes)

  while (match !== null) {
    const payload = match[1].trim()
    if (payload.length > 0) {
      const rawPairs = payload.split(',')
      if (rawPairs.length >= 1 && rawPairs.length <= maxEntries) {
        const parsedEntries = new Map<string, number>()
        let allValid = true

        for (const rawPair of rawPairs) {
          const pairMatch = pairRegex.exec(rawPair)
          if (pairMatch === null) {
            allValid = false
            break
          }

          const key = pairMatch[1]
          const count = Number(pairMatch[2])
          if (
            FORBIDDEN_KEYS.has(key) ||
            parsedEntries.has(key) ||
            !isValidValue(count)
          ) {
            allValid = false
            break
          }

          parsedEntries.set(key, count)
        }

        if (allValid && parsedEntries.size > 0) {
          const sortedKeys = [...parsedEntries.keys()].sort(compareAscii)
          const clean: Record<string, number> = {}
          for (const key of sortedKeys) {
            const count = parsedEntries.get(key)
            if (count !== undefined) {
              clean[key] = count
            }
          }
          lastValid = clean
        }
      }
    }

    match = markerRegex.exec(notes)
  }

  return lastValid ?? {}
}

export function isValidMainEventReps(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= MIN_MAIN_EVENT_REPS &&
    value <= MAX_MAIN_EVENT_REPS
  )
}

export function isValidBlockReps(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= MIN_BLOCK_REPS &&
    value <= MAX_BLOCK_REPS
  )
}

export function isValidPaceDrops(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= MIN_PACE_DROPS &&
    value <= MAX_PACE_DROPS
  )
}

export function isValidRunEffortQuality(
  value: unknown,
): value is RunEffortQuality {
  return typeof value === 'string' && RUN_EFFORT_QUALITY_SET.has(value)
}

export function isValidRetestPreset(value: unknown): value is RetestPreset {
  return typeof value === 'string' && RETEST_PRESET_SET.has(value)
}

export function isValidBlockGpsMetric(value: unknown): value is BlockGpsMetric {
  if (!isPlainRecord(value)) {
    return false
  }
  const dist = value.distance_m
  const dur = value.duration_sec
  return (
    typeof dist === 'number' &&
    Number.isFinite(dist) &&
    Number.isInteger(dist) &&
    dist >= MIN_GPS_DISTANCE_M &&
    dist <= MAX_GPS_DISTANCE_M &&
    typeof dur === 'number' &&
    Number.isFinite(dur) &&
    Number.isInteger(dur) &&
    dur >= MIN_GPS_DURATION_SEC &&
    dur <= MAX_GPS_DURATION_SEC
  )
}

function sanitizeGpsMetricsMap(
  rawMap: Readonly<BlockGpsMetricsMap> | null | undefined,
): BlockGpsMetricsMap | null {
  if (!isPlainRecord(rawMap)) {
    return null
  }
  const validEntries: Array<[string, BlockGpsMetric]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      BLOCK_KEY_REGEX.test(key) &&
      isValidBlockGpsMetric(value)
    ) {
      validEntries.push([
        key,
        { distance_m: value.distance_m, duration_sec: value.duration_sec },
      ])
    }
  }
  if (validEntries.length === 0) {
    return null
  }
  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, MAX_GPS_METRICS_ENTRIES)
  const clean: BlockGpsMetricsMap = {}
  for (const [key, metric] of capped) {
    clean[key] = metric
  }
  return clean
}

function sanitizeRunQualityMap(
  rawMap: Readonly<BlockRunQualityMap> | null | undefined,
): BlockRunQualityMap | null {
  if (!isPlainRecord(rawMap)) {
    return null
  }

  const validEntries: Array<[string, RunEffortQuality]> = []
  for (const [key, value] of Object.entries(rawMap)) {
    if (
      !FORBIDDEN_KEYS.has(key) &&
      BLOCK_KEY_REGEX.test(key) &&
      isValidRunEffortQuality(value)
    ) {
      validEntries.push([key, value])
    }
  }

  if (validEntries.length === 0) {
    return null
  }

  validEntries.sort(([a], [b]) => compareAscii(a, b))
  const capped = validEntries.slice(0, MAX_RUN_QUALITY_ENTRIES)
  const clean: BlockRunQualityMap = {}
  for (const [key, quality] of capped) {
    clean[key] = quality
  }

  return clean
}

export function isRepBasedExercise(
  exercise: Pick<Exercise, 'id' | 'primary_pattern'>,
): boolean {
  return (
    exercise.primary_pattern !== 'mobility' &&
    !TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS.has(exercise.id)
  )
}

export function isRepBasedBlock(
  exercise: Pick<Exercise, 'id' | 'primary_pattern'>,
  phase: SessionPhase,
): boolean {
  return phase === 'main_event' && isRepBasedExercise(exercise)
}

export function isRunPaceDropExercise(
  exercise: Pick<Exercise, 'id' | 'primary_pattern'>,
): boolean {
  return (
    exercise.primary_pattern !== 'mobility' &&
    RUN_PACE_DROP_EXERCISE_IDS.has(exercise.id)
  )
}

export function isRunPaceDropBlock(
  exercise: Pick<Exercise, 'id' | 'primary_pattern'>,
  phase: SessionPhase,
): boolean {
  return phase === 'main_event' && isRunPaceDropExercise(exercise)
}

export function isSideSwitchExercise(
  exerciseOrId: Pick<Exercise, 'id'> | string,
): boolean {
  const id = typeof exerciseOrId === 'string' ? exerciseOrId : exerciseOrId.id
  return SIDE_SWITCH_EXERCISE_IDS.has(id)
}

export function parseSessionIntensityNotes(notes?: string): ParsedSessionNotes {
  if (typeof notes !== 'string' || notes.length === 0) {
    return { user_notes: '', main_event_reps: null }
  }

  let lastValidReps: number | null = null
  const withoutIntensity = stripMarkerMatches(
    notes,
    INTENSITY_MARKER_REGEX,
    (rawValue) => {
      if (DIGITS_ONLY_REGEX.test(rawValue)) {
        const parsed = Number(rawValue)
        if (isValidMainEventReps(parsed)) {
          lastValidReps = parsed
        }
      }
    },
  )

  const withoutBlockReps = stripMarkerMatches(
    withoutIntensity,
    BLOCK_REPS_MARKER_REGEX,
  )

  const withoutPaceDrops = stripMarkerMatches(
    withoutBlockReps,
    PACE_DROPS_MARKER_REGEX,
  )

  const withoutRunQuality = stripMarkerMatches(
    withoutPaceDrops,
    RUN_QUALITY_MARKER_REGEX,
  )

  const withoutRetest = stripMarkerMatches(
    withoutRunQuality,
    RETEST_MARKER_REGEX,
  )

  const withoutGpsRun = stripMarkerMatches(withoutRetest, GPS_RUN_MARKER_REGEX)

  return {
    user_notes: withoutGpsRun.trim(),
    main_event_reps: lastValidReps,
  }
}

export function parseSessionRetestMarker(notes?: string): RetestPreset | null {
  if (typeof notes !== 'string' || notes.length === 0) {
    return null
  }

  RETEST_MARKER_REGEX.lastIndex = 0
  let lastValid: RetestPreset | null = null
  let match: RegExpExecArray | null = RETEST_MARKER_REGEX.exec(notes)

  while (match !== null) {
    const rawPreset = match[1].trim()
    if (isValidRetestPreset(rawPreset)) {
      lastValid = rawPreset
    }
    match = RETEST_MARKER_REGEX.exec(notes)
  }

  return lastValid
}

export function parseSessionBlockReps(notes?: string): BlockRepsMap {
  return parseNumericBlockMapMarker(
    notes,
    BLOCK_REPS_MARKER_REGEX,
    BLOCK_REPS_PAIR_REGEX,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )
}

export function parseSessionPaceDrops(notes?: string): BlockPaceDropsMap {
  return parseNumericBlockMapMarker(
    notes,
    PACE_DROPS_MARKER_REGEX,
    PACE_DROPS_PAIR_REGEX,
    MAX_PACE_DROPS_ENTRIES,
    isValidPaceDrops,
  )
}

export function parseSessionRunQuality(notes?: string): BlockRunQualityMap {
  if (typeof notes !== 'string' || notes.length === 0) {
    return {}
  }

  RUN_QUALITY_MARKER_REGEX.lastIndex = 0
  let lastValid: BlockRunQualityMap | null = null
  let match: RegExpExecArray | null = RUN_QUALITY_MARKER_REGEX.exec(notes)

  while (match !== null) {
    const payload = match[1].trim()
    if (payload.length > 0) {
      const rawPairs = payload.split(',')
      if (rawPairs.length >= 1 && rawPairs.length <= MAX_RUN_QUALITY_ENTRIES) {
        const parsedEntries = new Map<string, RunEffortQuality>()
        let allValid = true

        for (const rawPair of rawPairs) {
          const pairMatch = RUN_QUALITY_PAIR_REGEX.exec(rawPair)
          if (pairMatch === null) {
            allValid = false
            break
          }

          const key = pairMatch[1]
          const quality = pairMatch[2]
          if (
            FORBIDDEN_KEYS.has(key) ||
            parsedEntries.has(key) ||
            !isValidRunEffortQuality(quality)
          ) {
            allValid = false
            break
          }

          parsedEntries.set(key, quality)
        }

        if (allValid && parsedEntries.size > 0) {
          const sortedKeys = [...parsedEntries.keys()].sort(compareAscii)
          const clean: BlockRunQualityMap = {}
          for (const key of sortedKeys) {
            const quality = parsedEntries.get(key)
            if (quality !== undefined) {
              clean[key] = quality
            }
          }
          lastValid = clean
        }
      }
    }

    match = RUN_QUALITY_MARKER_REGEX.exec(notes)
  }

  return lastValid ?? {}
}

export function parseSessionGpsMetrics(notes?: string): BlockGpsMetricsMap {
  if (typeof notes !== 'string' || notes.length === 0) {
    return {}
  }

  GPS_RUN_MARKER_REGEX.lastIndex = 0
  let lastValid: BlockGpsMetricsMap | null = null
  let match: RegExpExecArray | null = GPS_RUN_MARKER_REGEX.exec(notes)

  while (match !== null) {
    const payload = match[1].trim()
    if (payload.length > 0) {
      const rawPairs = payload.split(',')
      if (rawPairs.length >= 1 && rawPairs.length <= MAX_GPS_METRICS_ENTRIES) {
        const parsedEntries = new Map<string, BlockGpsMetric>()
        let allValid = true

        for (const rawPair of rawPairs) {
          const pairMatch = GPS_RUN_PAIR_REGEX.exec(rawPair)
          if (pairMatch === null) {
            allValid = false
            break
          }
          const key = pairMatch[1]
          const distanceM = Number(pairMatch[2])
          const durationSec = Number(pairMatch[3])
          const metric: BlockGpsMetric = {
            distance_m: distanceM,
            duration_sec: durationSec,
          }
          if (
            FORBIDDEN_KEYS.has(key) ||
            parsedEntries.has(key) ||
            !isValidBlockGpsMetric(metric)
          ) {
            allValid = false
            break
          }
          parsedEntries.set(key, metric)
        }

        if (allValid && parsedEntries.size > 0) {
          const sortedKeys = [...parsedEntries.keys()].sort(compareAscii)
          const clean: BlockGpsMetricsMap = {}
          for (const key of sortedKeys) {
            const metric = parsedEntries.get(key)
            if (metric !== undefined) {
              clean[key] = metric
            }
          }
          lastValid = clean
        }
      }
    }

    match = GPS_RUN_MARKER_REGEX.exec(notes)
  }

  return lastValid ?? {}
}

export function resolveMainEventRepsFromBlocks(
  blockReps: Readonly<BlockRepsMap> | null | undefined,
  manualTotal?: number | null,
  options?: ResolveMainEventRepsOptions,
): number | null {
  const clean = sanitizeNumericBlockMap(
    blockReps,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )
  if (clean !== null) {
    let rawSum = 0
    for (const count of Object.values(clean)) {
      rawSum += count
    }
    const sumCapped = Math.min(MAX_MAIN_EVENT_REPS, rawSum)
    if (options?.completeCoverage === false) {
      const minThreshold =
        options.minRepsForPartialCoverage ?? Number.POSITIVE_INFINITY
      return sumCapped >= minThreshold ? sumCapped : null
    }
    return sumCapped
  }

  return isValidMainEventReps(manualTotal) ? manualTotal : null
}

export function encodeSessionIntensityNotes(
  notes: string | undefined,
  mainEventReps?: number | null,
  blockReps?: Readonly<BlockRepsMap> | null,
  paceDrops?: Readonly<BlockPaceDropsMap> | null,
  runQuality?: Readonly<BlockRunQualityMap> | null,
  retestPreset?: RetestPreset | null,
  blockGpsMetrics?: Readonly<BlockGpsMetricsMap> | null,
): string | undefined {
  const { user_notes } = parseSessionIntensityNotes(notes)
  const preservedRetest =
    retestPreset !== undefined ? retestPreset : parseSessionRetestMarker(notes)
  const existingGps =
    blockGpsMetrics === undefined ? parseSessionGpsMetrics(notes) : null
  const effectiveGps =
    blockGpsMetrics !== undefined
      ? blockGpsMetrics
      : existingGps && Object.keys(existingGps).length > 0
        ? existingGps
        : null
  const lines: string[] = []

  if (user_notes.length > 0) {
    lines.push(user_notes)
  }

  if (isValidMainEventReps(mainEventReps)) {
    lines.push(`[origo:intensity v=1 reps=${mainEventReps}]`)
  }

  const cleanBlockReps = sanitizeNumericBlockMap(
    blockReps,
    MAX_BLOCK_REPS_ENTRIES,
    isValidBlockReps,
  )
  if (cleanBlockReps !== null) {
    const serializedPairs = Object.entries(cleanBlockReps)
      .map(([id, count]) => `${id}=${count}`)
      .join(',')
    lines.push(`[origo:block_reps v=1 ${serializedPairs}]`)
  }

  const cleanPaceDrops = sanitizeNumericBlockMap(
    paceDrops,
    MAX_PACE_DROPS_ENTRIES,
    isValidPaceDrops,
  )
  if (cleanPaceDrops !== null) {
    const serializedPairs = Object.entries(cleanPaceDrops)
      .map(([id, count]) => `${id}=${count}`)
      .join(',')
    lines.push(`[origo:pace_drops v=1 ${serializedPairs}]`)
  }

  const cleanRunQuality = sanitizeRunQualityMap(runQuality)
  if (cleanRunQuality !== null) {
    const serializedPairs = Object.entries(cleanRunQuality)
      .map(([id, quality]) => `${id}=${quality}`)
      .join(',')
    lines.push(`[origo:run_quality v=1 ${serializedPairs}]`)
  }

  if (isValidRetestPreset(preservedRetest)) {
    lines.push(`[origo:retest v=1 preset=${preservedRetest}]`)
  }

  const cleanGpsMetrics = sanitizeGpsMetricsMap(effectiveGps)
  if (cleanGpsMetrics !== null) {
    const serializedPairs = Object.entries(cleanGpsMetrics)
      .map(([id, metric]) => `${id}=${metric.distance_m}m@${metric.duration_sec}s`)
      .join(',')
    lines.push(`[origo:gps_run v=1 ${serializedPairs}]`)
  }

  return lines.length > 0 ? lines.join('\n') : undefined
}

export function computeSessionAverageRpe(
  blocks: readonly WorkoutBlock[],
): number | null {
  const mainEventRpes: number[] = []
  const allRpes: number[] = []

  for (const block of blocks) {
    if (typeof block.rpe === 'number' && Number.isFinite(block.rpe)) {
      allRpes.push(block.rpe)
      if (block.phase === 'main_event') {
        mainEventRpes.push(block.rpe)
      }
    }
  }

  const target = mainEventRpes.length > 0 ? mainEventRpes : allRpes
  if (target.length === 0) {
    return null
  }

  const total = target.reduce((sum, rpe) => sum + rpe, 0)
  return Math.round((total / target.length) * 10) / 10
}
