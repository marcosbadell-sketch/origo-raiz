import type { StoppingCriterion } from '../types/domain'
import { parseStrictIsoMs } from './timeZoneDay'

const MS_PER_DAY = 86_400_000

export const MAX_FITNESS_TEST_NOTES_LENGTH = 240
export const MAX_FITNESS_TEST_HISTORY_ENTRIES = 30
/** A partir de 90 días un test sigue visible como referencia histórica pero deja de modular la calibración */
export const FITNESS_TEST_CALIBRATION_VALID_DAYS = 90

export interface FitnessTestMetrics {
  /** Fuerza tren superior principal: máximo de flexiones en 60 s (0..150) */
  pushups_60s: number | null
  /** Fuerza tren superior opcional: máximo de dominadas estrictas (0..60) */
  pullups_max: number | null
  /** Fuerza pierna principal: máximo de sentadillas en 60 s (0..150) */
  squats_60s: number | null
  /** Fuerza pierna opcional: máximo de zancadas alternas en 60 s (0..140) */
  lunges_60s: number | null
  /** Core / abdomen principal: plancha abdominal cronometrada en segundos (5..600) */
  plank_sec: number | null
  /** Core / abdomen opcional: repeticiones de abdomen en 60 s (0..150) */
  core_reps_60s: number | null
  /** Velocidad principal: tiempo en correr 50 m en segundos (5.0..25.0; menor = mejor) */
  sprint_50m_sec: number | null
  /** Velocidad opcional: tiempo en correr 100 m en segundos (9.5..45.0; menor = mejor) */
  sprint_100m_sec: number | null
  /** Potencia opcional: salto horizontal en cm (50..360) */
  broad_jump_cm: number | null
  /** Potencia opcional: salto vertical en cm (10..120) */
  vertical_jump_cm: number | null
  /** Cardio principal: tiempo en correr 1 km en segundos (150..900; menor = mejor) */
  run_1km_sec: number | null
  /** Cardio opcional: distancia recorrida en 6 min en metros (300..2200) */
  run_6min_meters: number | null
  /** Cardio opcional: distancia recorrida en 12 min (Cooper) en metros (600..4500) */
  run_12min_meters: number | null
}

export type FitnessTestMetricKey = keyof FitnessTestMetrics

export interface FitnessTestEntry {
  id: string
  date: string
  metrics: FitnessTestMetrics
  notes: string | null
}

export interface FitnessTestMetricSpec {
  readonly key: FitnessTestMetricKey
  readonly domain: 'strength' | 'speed_power' | 'cardio'
  readonly subgroup: 'upper' | 'legs' | 'core' | 'speed_power' | 'cardio'
  readonly label: string
  readonly short_label: string
  readonly unit: string
  readonly higher_is_better: boolean
  readonly min: number
  readonly max: number
  readonly integer_only: boolean
  readonly primary: boolean
}

export const FITNESS_TEST_METRIC_SPECS: readonly FitnessTestMetricSpec[] = [
  {
    key: 'pushups_60s',
    domain: 'strength',
    subgroup: 'upper',
    label: 'Flexiones máximas (60 s)',
    short_label: 'Flexiones 60 s',
    unit: 'rep.',
    higher_is_better: true,
    min: 0,
    max: 150,
    integer_only: true,
    primary: true,
  },
  {
    key: 'pullups_max',
    domain: 'strength',
    subgroup: 'upper',
    label: 'Dominadas estrictas (máx.)',
    short_label: 'Dominadas',
    unit: 'rep.',
    higher_is_better: true,
    min: 0,
    max: 60,
    integer_only: true,
    primary: false,
  },
  {
    key: 'squats_60s',
    domain: 'strength',
    subgroup: 'legs',
    label: 'Sentadillas máximas (60 s)',
    short_label: 'Sentadillas 60 s',
    unit: 'rep.',
    higher_is_better: true,
    min: 0,
    max: 150,
    integer_only: true,
    primary: true,
  },
  {
    key: 'lunges_60s',
    domain: 'strength',
    subgroup: 'legs',
    label: 'Zancadas alternas (60 s)',
    short_label: 'Zancadas 60 s',
    unit: 'rep.',
    higher_is_better: true,
    min: 0,
    max: 140,
    integer_only: true,
    primary: false,
  },
  {
    key: 'plank_sec',
    domain: 'strength',
    subgroup: 'core',
    label: 'Plancha abdominal (tiempo máx.)',
    short_label: 'Plancha',
    unit: 's',
    higher_is_better: true,
    min: 5,
    max: 600,
    integer_only: true,
    primary: true,
  },
  {
    key: 'core_reps_60s',
    domain: 'strength',
    subgroup: 'core',
    label: 'Abdomen / Core (rep. en 60 s)',
    short_label: 'Abdomen 60 s',
    unit: 'rep.',
    higher_is_better: true,
    min: 0,
    max: 150,
    integer_only: true,
    primary: false,
  },
  {
    key: 'sprint_50m_sec',
    domain: 'speed_power',
    subgroup: 'speed_power',
    label: 'Sprint 50 m',
    short_label: '50 m',
    unit: 's',
    higher_is_better: false,
    min: 5,
    max: 25,
    integer_only: false,
    primary: true,
  },
  {
    key: 'sprint_100m_sec',
    domain: 'speed_power',
    subgroup: 'speed_power',
    label: 'Sprint 100 m',
    short_label: '100 m',
    unit: 's',
    higher_is_better: false,
    min: 9.5,
    max: 45,
    integer_only: false,
    primary: false,
  },
  {
    key: 'broad_jump_cm',
    domain: 'speed_power',
    subgroup: 'speed_power',
    label: 'Salto horizontal',
    short_label: 'Salto horiz.',
    unit: 'cm',
    higher_is_better: true,
    min: 50,
    max: 360,
    integer_only: true,
    primary: false,
  },
  {
    key: 'vertical_jump_cm',
    domain: 'speed_power',
    subgroup: 'speed_power',
    label: 'Salto vertical',
    short_label: 'Salto vert.',
    unit: 'cm',
    higher_is_better: true,
    min: 10,
    max: 120,
    integer_only: true,
    primary: false,
  },
  {
    key: 'run_1km_sec',
    domain: 'cardio',
    subgroup: 'cardio',
    label: 'Carrera continua 1 km',
    short_label: '1 km',
    unit: 'mm:ss',
    higher_is_better: false,
    min: 150,
    max: 900,
    integer_only: true,
    primary: true,
  },
  {
    key: 'run_6min_meters',
    domain: 'cardio',
    subgroup: 'cardio',
    label: 'Carrera continua (6 min)',
    short_label: '6 min',
    unit: 'm',
    higher_is_better: true,
    min: 300,
    max: 2200,
    integer_only: true,
    primary: false,
  },
  {
    key: 'run_12min_meters',
    domain: 'cardio',
    subgroup: 'cardio',
    label: 'Carrera continua (12 min Cooper)',
    short_label: '12 min',
    unit: 'm',
    higher_is_better: true,
    min: 600,
    max: 4500,
    integer_only: true,
    primary: false,
  },
] as const

const FITNESS_TEST_METRIC_SPEC_MAP: ReadonlyMap<
  FitnessTestMetricKey,
  FitnessTestMetricSpec
> = new Map(FITNESS_TEST_METRIC_SPECS.map((spec) => [spec.key, spec]))

export function getFitnessTestMetricSpec(
  key: FitnessTestMetricKey,
): FitnessTestMetricSpec {
  const spec = FITNESS_TEST_METRIC_SPEC_MAP.get(key)
  if (!spec) {
    return FITNESS_TEST_METRIC_SPECS[0]
  }
  return spec
}

export type FitnessTier = 'base' | 'intermedio' | 'solido' | 'atleta'

export type FitnessTestVerdict =
  | 'no_tests'
  | 'baseline_only'
  | 'improving'
  | 'steady'
  | 'declining'

export interface FitnessTestScores {
  strength_score: number | null
  legs_score: number | null
  core_score: number | null
  speed_power_score: number | null
  cardio_score: number | null
  composite_score: number | null
  tier: FitnessTier | null
}

export interface FitnessTestMetricDelta {
  key: FitnessTestMetricKey
  label: string
  previous_value: number
  latest_value: number
  previous_formatted: string
  latest_formatted: string
  delta_formatted: string
  pct_change_performance: number
  tone: 'improved' | 'steady' | 'declined'
}

export interface FitnessTestCalibrationImpact {
  applied: boolean
  is_stale: boolean
  days_since_latest: number | null
  multipliers: Readonly<Record<StoppingCriterion, number>>
  summary: string | null
}

export interface FitnessTestEvaluation {
  total_tests: number
  latest_test: FitnessTestEntry | null
  previous_test: FitnessTestEntry | null
  latest_scores: FitnessTestScores
  previous_scores: FitnessTestScores | null
  composite_delta: number | null
  verdict: FitnessTestVerdict
  headline: string
  summary: string
  metric_deltas: FitnessTestMetricDelta[]
  calibration_impact: FitnessTestCalibrationImpact
}

export function createEmptyFitnessTestMetrics(): FitnessTestMetrics {
  return {
    pushups_60s: null,
    pullups_max: null,
    squats_60s: null,
    lunges_60s: null,
    plank_sec: null,
    core_reps_60s: null,
    sprint_50m_sec: null,
    sprint_100m_sec: null,
    broad_jump_cm: null,
    vertical_jump_cm: null,
    run_1km_sec: null,
    run_6min_meters: null,
    run_12min_meters: null,
  }
}

export function countRecordedFitnessMetrics(
  metrics: FitnessTestMetrics,
): number {
  let count = 0
  for (const spec of FITNESS_TEST_METRIC_SPECS) {
    if (metrics[spec.key] !== null) {
      count += 1
    }
  }
  return count
}

function isValidMetricValue(
  value: unknown,
  spec: FitnessTestMetricSpec,
): value is number | null {
  if (value === null || value === undefined) {
    return true
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return false
  }
  if (spec.integer_only && !Number.isInteger(value)) {
    return false
  }
  return value >= spec.min && value <= spec.max
}

export function isValidFitnessTestEntry(
  value: unknown,
): value is FitnessTestEntry {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const obj = value as Record<string, unknown>
  if (
    typeof obj.id !== 'string' ||
    obj.id.trim().length === 0 ||
    obj.id.length > 100
  ) {
    return false
  }
  if (typeof obj.date !== 'string' || parseStrictIsoMs(obj.date) === null) {
    return false
  }
  if (
    obj.notes !== null &&
    obj.notes !== undefined &&
    typeof obj.notes !== 'string'
  ) {
    return false
  }
  if (
    typeof obj.notes === 'string' &&
    obj.notes.length > MAX_FITNESS_TEST_NOTES_LENGTH
  ) {
    return false
  }
  if (
    typeof obj.metrics !== 'object' ||
    obj.metrics === null ||
    Array.isArray(obj.metrics)
  ) {
    return false
  }

  const rawMetrics = obj.metrics as Record<string, unknown>
  let recordedCount = 0
  for (const spec of FITNESS_TEST_METRIC_SPECS) {
    const val = rawMetrics[spec.key]
    if (!isValidMetricValue(val, spec)) {
      return false
    }
    if (typeof val === 'number') {
      recordedCount += 1
    }
  }

  return recordedCount >= 1
}

export function normalizeFitnessTestEntry(
  entry: FitnessTestEntry,
): FitnessTestEntry {
  const cleanMetrics = createEmptyFitnessTestMetrics()
  for (const spec of FITNESS_TEST_METRIC_SPECS) {
    const val = entry.metrics[spec.key]
    if (typeof val === 'number' && Number.isFinite(val)) {
      cleanMetrics[spec.key] = spec.integer_only
        ? Math.round(val)
        : Math.round(val * 100) / 100
    }
  }

  const trimmedNotes =
    typeof entry.notes === 'string' && entry.notes.trim().length > 0
      ? entry.notes.trim().slice(0, MAX_FITNESS_TEST_NOTES_LENGTH)
      : null

  return {
    id: entry.id.trim(),
    date: entry.date,
    metrics: cleanMetrics,
    notes: trimmedNotes,
  }
}

export function formatRunSecondsMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function formatFitnessMetricValue(
  key: FitnessTestMetricKey,
  value: number,
): string {
  const spec = getFitnessTestMetricSpec(key)
  if (key === 'run_1km_sec') {
    return formatRunSecondsMmSs(value)
  }
  if (key === 'plank_sec') {
    const rounded = Math.round(value)
    return rounded >= 60 ? formatRunSecondsMmSs(rounded) : `${rounded} s`
  }
  if (spec.unit === 's') {
    return `${value.toFixed(2).replace(/\.?0+$/, '')} s`
  }
  return `${Math.round(value)} ${spec.unit}`
}

function interpolatePiecewise(
  value: number,
  anchors: readonly (readonly [number, number])[],
): number {
  if (anchors.length === 0) {
    return 50
  }
  if (value <= anchors[0][0]) {
    return anchors[0][1]
  }
  const last = anchors[anchors.length - 1]
  if (value >= last[0]) {
    return last[1]
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x0, y0] = anchors[i]
    const [x1, y1] = anchors[i + 1]
    if (value >= x0 && value <= x1) {
      const ratio = x1 === x0 ? 0 : (value - x0) / (x1 - x0)
      return y0 + ratio * (y1 - y0)
    }
  }
  return last[1]
}

function scoreSingleMetric(key: FitnessTestMetricKey, value: number): number {
  switch (key) {
    case 'pushups_60s':
      return interpolatePiecewise(value, [
        [0, 15],
        [15, 38],
        [30, 62],
        [45, 82],
        [60, 96],
        [70, 100],
      ])
    case 'pullups_max':
      return interpolatePiecewise(value, [
        [0, 18],
        [4, 44],
        [8, 66],
        [13, 84],
        [20, 100],
      ])
    case 'squats_60s':
      return interpolatePiecewise(value, [
        [10, 20],
        [25, 45],
        [40, 68],
        [55, 86],
        [70, 100],
      ])
    case 'lunges_60s':
      return interpolatePiecewise(value, [
        [10, 20],
        [24, 45],
        [38, 68],
        [52, 86],
        [65, 100],
      ])
    case 'plank_sec':
      return interpolatePiecewise(value, [
        [15, 20],
        [45, 45],
        [90, 68],
        [150, 86],
        [210, 100],
      ])
    case 'core_reps_60s':
      return interpolatePiecewise(value, [
        [10, 20],
        [25, 45],
        [42, 68],
        [58, 86],
        [75, 100],
      ])
    case 'sprint_50m_sec':
      return interpolatePiecewise(value, [
        [6.2, 100],
        [7.0, 86],
        [8.0, 68],
        [9.5, 45],
        [11.5, 20],
      ])
    case 'sprint_100m_sec':
      return interpolatePiecewise(value, [
        [11.5, 100],
        [13.0, 88],
        [15.0, 70],
        [18.0, 46],
        [22.0, 20],
      ])
    case 'broad_jump_cm':
      return interpolatePiecewise(value, [
        [120, 20],
        [170, 48],
        [210, 74],
        [250, 92],
        [275, 100],
      ])
    case 'vertical_jump_cm':
      return interpolatePiecewise(value, [
        [20, 20],
        [36, 48],
        [50, 74],
        [65, 92],
        [75, 100],
      ])
    case 'run_1km_sec':
      return interpolatePiecewise(value, [
        [195, 100],
        [230, 88],
        [285, 70],
        [360, 46],
        [480, 20],
      ])
    case 'run_6min_meters':
      return interpolatePiecewise(value, [
        [800, 20],
        [1100, 48],
        [1400, 74],
        [1700, 94],
        [1850, 100],
      ])
    case 'run_12min_meters':
      return interpolatePiecewise(value, [
        [1500, 20],
        [2100, 48],
        [2650, 74],
        [3150, 94],
        [3400, 100],
      ])
  }
}

function weightedAverage(
  entries: readonly { score: number; weight: number }[],
): number | null {
  if (entries.length === 0) {
    return null
  }
  let weightedSum = 0
  let totalWeight = 0
  for (const item of entries) {
    weightedSum += item.score * item.weight
    totalWeight += item.weight
  }
  return Math.round(weightedSum / totalWeight)
}

export function classifyFitnessTier(compositeScore: number): FitnessTier {
  if (compositeScore >= 80) {
    return 'atleta'
  }
  if (compositeScore >= 63) {
    return 'solido'
  }
  if (compositeScore >= 42) {
    return 'intermedio'
  }
  return 'base'
}

export function scoreFitnessTestEntry(
  entry: FitnessTestEntry,
): FitnessTestScores {
  const byDomain: Record<
    'strength' | 'speed_power' | 'cardio',
    { score: number; weight: number }[]
  > = {
    strength: [],
    speed_power: [],
    cardio: [],
  }
  const legsEntries: { score: number; weight: number }[] = []
  const coreEntries: { score: number; weight: number }[] = []

  for (const spec of FITNESS_TEST_METRIC_SPECS) {
    const val = entry.metrics[spec.key]
    if (typeof val === 'number') {
      const weighted = {
        score: scoreSingleMetric(spec.key, val),
        weight: spec.primary ? 1.25 : 1.0,
      }
      byDomain[spec.domain].push(weighted)
      if (spec.subgroup === 'legs') {
        legsEntries.push(weighted)
      } else if (spec.subgroup === 'core') {
        coreEntries.push(weighted)
      }
    }
  }

  const strengthScore = weightedAverage(byDomain.strength)
  const legsScore = weightedAverage(legsEntries)
  const coreScore = weightedAverage(coreEntries)
  const speedPowerScore = weightedAverage(byDomain.speed_power)
  const cardioScore = weightedAverage(byDomain.cardio)

  const domainValues = [strengthScore, speedPowerScore, cardioScore].filter(
    (s): s is number => s !== null,
  )
  const compositeScore =
    domainValues.length > 0
      ? Math.round(
          domainValues.reduce((sum, v) => sum + v, 0) / domainValues.length,
        )
      : null

  return {
    strength_score: strengthScore,
    legs_score: legsScore,
    core_score: coreScore,
    speed_power_score: speedPowerScore,
    cardio_score: cardioScore,
    composite_score: compositeScore,
    tier: compositeScore !== null ? classifyFitnessTier(compositeScore) : null,
  }
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100
}

function formatMetricDelta(
  spec: FitnessTestMetricSpec,
  previousVal: number,
  latestVal: number,
): string {
  const diff = latestVal - previousVal
  if (Math.abs(diff) < 0.005) {
    return 'Sin cambios'
  }
  if (spec.key === 'run_1km_sec' || spec.key === 'plank_sec') {
    const absSec = Math.round(Math.abs(diff))
    const sign = diff > 0 ? '+' : '-'
    if (absSec >= 60) {
      return `${sign}${formatRunSecondsMmSs(absSec)}`
    }
    return `${sign}${absSec} s`
  }
  const sign = diff > 0 ? '+' : '-'
  const abs = Math.abs(diff)
  if (spec.unit === 's') {
    return `${sign}${abs.toFixed(2).replace(/\.?0+$/, '')} s`
  }
  return `${sign}${Math.round(abs)} ${spec.unit}`
}

function buildNeutralCalibrationImpact(
  isStale: boolean,
  daysSinceLatest: number | null,
): FitnessTestCalibrationImpact {
  return {
    applied: false,
    is_stale: isStale,
    days_since_latest: daysSinceLatest,
    multipliers: {
      elastic_freshness: 1.0,
      velocity_drop: 1.0,
      technical_limit: 1.0,
      breath_flow: 1.0,
    },
    summary: isStale
      ? 'Tu último test supera los 90 días: realiza un nuevo test para recalibrar la dureza.'
      : null,
  }
}

export function evaluateFitnessTestHistory(
  tests: readonly FitnessTestEntry[],
  nowIso: string,
): FitnessTestEvaluation {
  const nowMs = parseStrictIsoMs(nowIso)

  const validOrderedDesc = tests
    .map((entry) => {
      const ms = parseStrictIsoMs(entry.date)
      return ms !== null && isValidFitnessTestEntry(entry)
        ? { entry: normalizeFitnessTestEntry(entry), ms }
        : null
    })
    .filter(
      (item): item is { entry: FitnessTestEntry; ms: number } =>
        item !== null && (nowMs === null || item.ms <= nowMs),
    )
    .sort((a, b) => b.ms - a.ms || b.entry.id.localeCompare(a.entry.id))

  if (validOrderedDesc.length === 0) {
    return {
      total_tests: 0,
      latest_test: null,
      previous_test: null,
      latest_scores: {
        strength_score: null,
        legs_score: null,
        core_score: null,
        speed_power_score: null,
        cardio_score: null,
        composite_score: null,
        tier: null,
      },
      previous_scores: null,
      composite_delta: null,
      verdict: 'no_tests',
      headline: 'Sin test de estado físico registrado',
      summary:
        'Registra tu primera referencia de fuerza (tren superior, pierna y core), velocidad y cardio para calibrar tus sesiones y verificar mejoras reales.',
      metric_deltas: [],
      calibration_impact: buildNeutralCalibrationImpact(false, null),
    }
  }

  const latestItem = validOrderedDesc[0]
  const previousItem = validOrderedDesc[1] ?? null
  const latestScores = scoreFitnessTestEntry(latestItem.entry)
  const previousScores = previousItem
    ? scoreFitnessTestEntry(previousItem.entry)
    : null

  const daysSinceLatest =
    nowMs !== null
      ? Math.max(
          0,
          Math.round(((nowMs - latestItem.ms) / MS_PER_DAY) * 10) / 10,
        )
      : 0

  const metricDeltas: FitnessTestMetricDelta[] = []
  let improvedCount = 0
  let declinedCount = 0

  if (previousItem) {
    for (const spec of FITNESS_TEST_METRIC_SPECS) {
      const prevVal = previousItem.entry.metrics[spec.key]
      const currVal = latestItem.entry.metrics[spec.key]
      if (prevVal === null || currVal === null) {
        continue
      }

      const rawDiff = currVal - prevVal
      const performanceRatio =
        prevVal === 0
          ? currVal > 0
            ? 100
            : 0
          : spec.higher_is_better
            ? (rawDiff / prevVal) * 100
            : (-rawDiff / prevVal) * 100
      const pctPerf = Math.round(performanceRatio * 10) / 10

      let tone: 'improved' | 'steady' | 'declined' = 'steady'
      if (pctPerf >= 2.5) {
        tone = 'improved'
        improvedCount += 1
      } else if (pctPerf <= -2.5) {
        tone = 'declined'
        declinedCount += 1
      }

      metricDeltas.push({
        key: spec.key,
        label: spec.short_label,
        previous_value: prevVal,
        latest_value: currVal,
        previous_formatted: formatFitnessMetricValue(spec.key, prevVal),
        latest_formatted: formatFitnessMetricValue(spec.key, currVal),
        delta_formatted: formatMetricDelta(spec, prevVal, currVal),
        pct_change_performance: pctPerf,
        tone,
      })
    }
  }

  const compositeDelta =
    latestScores.composite_score !== null &&
    previousScores?.composite_score !== null &&
    previousScores?.composite_score !== undefined
      ? latestScores.composite_score - previousScores.composite_score
      : null

  let verdict: FitnessTestVerdict
  let headline: string
  let summary: string

  if (!previousItem) {
    verdict = 'baseline_only'
    headline = `Referencia inicial registrada (${latestScores.composite_score ?? 50}/100)`
    summary =
      'Ya tienes tu línea base física de fuerza, pierna, core, velocidad y cardio. Repite el test en 3–6 semanas para verificar si la mejora es real.'
  } else if (
    (compositeDelta !== null &&
      compositeDelta >= 3 &&
      declinedCount <= improvedCount) ||
    (improvedCount >= 1 && declinedCount === 0)
  ) {
    verdict = 'improving'
    headline = 'Mejora real confirmada en test físico'
    summary = `Tu último test mejora frente al anterior (${improvedCount} prueba${improvedCount === 1 ? '' : 's'} al alza${compositeDelta !== null ? `, índice ${compositeDelta >= 0 ? `+${compositeDelta}` : compositeDelta} pts` : ''}).`
  } else if (
    (compositeDelta !== null &&
      compositeDelta <= -3 &&
      improvedCount <= declinedCount) ||
    (declinedCount > improvedCount && declinedCount >= 1)
  ) {
    verdict = 'declining'
    headline = 'Retroceso detectado respecto al test anterior'
    summary = `Se observa pérdida de rendimiento en ${declinedCount} prueba${declinedCount === 1 ? '' : 's'}${compositeDelta !== null ? ` (índice ${compositeDelta} pts)` : ''}. El motor protege la dureza para priorizar recuperación y calidad.`
  } else {
    verdict = 'steady'
    headline = 'Rendimiento físico mantenido respecto al test anterior'
    summary =
      'Tus marcas se mantienen estables dentro del rango de tu test previo sin signos de retroceso.'
  }

  let calibrationImpact: FitnessTestCalibrationImpact
  if (
    daysSinceLatest > FITNESS_TEST_CALIBRATION_VALID_DAYS ||
    latestScores.composite_score === null
  ) {
    calibrationImpact = buildNeutralCalibrationImpact(
      daysSinceLatest > FITNESS_TEST_CALIBRATION_VALID_DAYS,
      daysSinceLatest,
    )
  } else {
    const strengthCardioScores = [
      latestScores.strength_score,
      latestScores.cardio_score,
    ].filter((s): s is number => s !== null)
    const enduranceBasis =
      strengthCardioScores.length > 0
        ? strengthCardioScores.reduce((sum, v) => sum + v, 0) /
          strengthCardioScores.length
        : latestScores.composite_score

    let techMult = 1.0
    if (enduranceBasis >= 80) {
      techMult = 1.1
    } else if (enduranceBasis >= 63) {
      techMult = 1.06
    } else if (enduranceBasis < 42) {
      techMult = 0.92
    }

    const speedBasis =
      latestScores.speed_power_score ?? latestScores.composite_score
    let velocityMult = 1.0
    if (speedBasis >= 80) {
      velocityMult = 1.08
    } else if (speedBasis >= 63) {
      velocityMult = 1.04
    } else if (speedBasis < 42) {
      velocityMult = 0.93
    }

    if (verdict === 'declining') {
      techMult = Math.min(techMult, 0.94)
      velocityMult = Math.min(velocityMult, 0.94)
    }

    const freshnessWeight =
      daysSinceLatest <= 60
        ? 1.0
        : Math.max(
            0,
            (FITNESS_TEST_CALIBRATION_VALID_DAYS - daysSinceLatest) / 30,
          )
    const dampedTech = roundToTwo(1 + (techMult - 1) * freshnessWeight)
    const dampedBreath = roundToTwo(1 + (techMult - 1) * freshnessWeight * 0.9)
    const dampedVelocity = roundToTwo(1 + (velocityMult - 1) * freshnessWeight)
    const dampedElastic = roundToTwo(
      Math.min(1.0, 1 + Math.min(0, velocityMult - 1) * freshnessWeight),
    )

    const anyShift =
      dampedTech !== 1 ||
      dampedBreath !== 1 ||
      dampedVelocity !== 1 ||
      dampedElastic !== 1

    const pctShift = Math.round((dampedTech - 1) * 100)
    calibrationImpact = {
      applied: anyShift,
      is_stale: false,
      days_since_latest: daysSinceLatest,
      multipliers: {
        elastic_freshness: dampedElastic,
        velocity_drop: dampedVelocity,
        technical_limit: dampedTech,
        breath_flow: dampedBreath,
      },
      summary: anyShift
        ? `Test físico activo (${latestScores.composite_score}/100): ajuste de dureza ${pctShift >= 0 ? `+${pctShift}` : pctShift} % en control técnico/flujo (frescura tendinosa protegida).`
        : `Test físico activo (${latestScores.composite_score}/100): calibración en rango estándar (100 %).`,
    }
  }

  return {
    total_tests: validOrderedDesc.length,
    latest_test: latestItem.entry,
    previous_test: previousItem?.entry ?? null,
    latest_scores: latestScores,
    previous_scores: previousScores,
    composite_delta: compositeDelta,
    verdict,
    headline,
    summary,
    metric_deltas: metricDeltas,
    calibration_impact: calibrationImpact,
  }
}
