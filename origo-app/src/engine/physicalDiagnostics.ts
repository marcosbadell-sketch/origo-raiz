import {
  BODY_ZONES,
  BODY_ZONE_LABELS,
  type BodyCheckIn,
  type BodyZone,
  type PostSessionFeeling,
  type WorkoutSessionLog,
} from '../types/domain'
import {
  MIN_CALIBRATED_BLOCK_SEC,
  type ProgressiveCalibrationSummary,
} from './progressiveCalibration'
import {
  computeSessionAverageRpe,
  parseSessionBlockReps,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRunQuality,
  type RunEffortQuality,
} from './sessionIntensity'
import { parseStrictIsoMs } from './timeZoneDay'

const MS_PER_DAY = 86_400_000

export type LongitudinalStatus =
  | 'insufficient_data'
  | 'improving'
  | 'steady'
  | 'declining_or_fatigued'

export type DiagnosticWarningCode =
  | 'overload_fatigue'
  | 'rpe_drift'
  | 'stagnation'
  | 'run_quality_drop'
  | 'decompression_gap'
  | 'joint_recurrence'
  | 'impact_cap_reached'
  | 'recalibration_suggested'

export interface DiagnosticWarning {
  code: DiagnosticWarningCode
  severity: 'info' | 'caution' | 'alert'
  title: string
  detail: string
  action: string
}

export interface DiagnosticDimension {
  key: 'adherence' | 'reps' | 'running' | 'rpe' | 'vitality'
  label: string
  current_value: string
  delta_label: string
  tone: 'positive' | 'neutral' | 'caution'
}

export interface LongitudinalDiagnosticsMetrics {
  recent_adherence_pct: number | null
  prior_adherence_pct: number | null
  reps_delta_pct: number | null
  recent_avg_rpe: number | null
  prior_avg_rpe: number | null
  recent_avg_pace_drops: number | null
  recent_avg_run_quality: number | null
  vital_rate_pct: number | null
  decompression_rate_pct: number | null
}

export interface LongitudinalDiagnosticsReport {
  status: LongitudinalStatus
  headline: string
  summary: string
  total_active_sessions: number
  total_hibernation_sessions: number
  recent_window_count: number
  prior_window_count: number
  dimensions: DiagnosticDimension[]
  early_warnings: DiagnosticWarning[]
  suggest_recalibration: boolean
  recalibration_reason: string | null
  metrics: LongitudinalDiagnosticsMetrics
}

export interface LongitudinalDiagnosticsInput {
  sessions: readonly WorkoutSessionLog[]
  check_ins: readonly BodyCheckIn[]
  now_iso: string
  baseline_started_at?: string | null
  calibration?: ProgressiveCalibrationSummary | null
}

const FEELING_VITALITY: Readonly<Record<PostSessionFeeling, number>> = {
  vital_elastic: 5,
  energized: 4,
  steady: 3,
  fatigued: 2,
  depleted: 1,
}

const RUN_QUALITY_NUMERIC: Readonly<Record<RunEffortQuality, number>> = {
  sharp: 3,
  moderate_drop: 2,
  heavy_drop: 1,
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function computeMainAdherence(session: WorkoutSessionLog): number | null {
  let planned = 0
  let actual = 0
  for (const block of session.blocks) {
    if (block.phase !== 'main_event') {
      continue
    }
    planned += Math.max(0, block.planned_duration_sec)
    if (block.completed === false) {
      continue
    }
    actual += Math.max(0, block.actual_duration_sec ?? block.planned_duration_sec)
  }
  if (planned <= 0) {
    return null
  }
  return Math.min(1.1, actual / planned)
}

function avgOrNull(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null
  }
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

function summarizeRunMetrics(sessions: readonly WorkoutSessionLog[]): {
  avgDrops: number | null
  avgQuality: number | null
} {
  const dropTotals: number[] = []
  const qualityAverages: number[] = []

  for (const s of sessions) {
    const drops = Object.values(parseSessionPaceDrops(s.notes))
    if (drops.length > 0) {
      dropTotals.push(drops.reduce((sum, n) => sum + n, 0))
    }
    const qualities = Object.values(parseSessionRunQuality(s.notes))
    if (qualities.length > 0) {
      qualityAverages.push(
        qualities.reduce((sum, q) => sum + RUN_QUALITY_NUMERIC[q], 0) /
          qualities.length,
      )
    }
  }

  const avgDropsRaw = avgOrNull(dropTotals)
  const avgQualityRaw = avgOrNull(qualityAverages)
  return {
    avgDrops: avgDropsRaw !== null ? round1(avgDropsRaw) : null,
    avgQuality: avgQualityRaw !== null ? round1(avgQualityRaw) : null,
  }
}

function compareRepsBetweenWindows(
  recent: readonly WorkoutSessionLog[],
  prior: readonly WorkoutSessionLog[],
): {
  matchedExercises: number
  recentAvg: number | null
  priorAvg: number | null
  deltaPct: number | null
  source: 'block_reps' | 'main_event_reps' | 'none'
} {
  const recentByEx = new Map<string, number[]>()
  const priorByEx = new Map<string, number[]>()

  for (const s of recent) {
    for (const [id, count] of Object.entries(parseSessionBlockReps(s.notes))) {
      const list = recentByEx.get(id) ?? []
      list.push(count)
      recentByEx.set(id, list)
    }
  }
  for (const s of prior) {
    for (const [id, count] of Object.entries(parseSessionBlockReps(s.notes))) {
      const list = priorByEx.get(id) ?? []
      list.push(count)
      priorByEx.set(id, list)
    }
  }

  let matchedExercises = 0
  let recentSum = 0
  let priorSum = 0
  for (const [id, rList] of recentByEx.entries()) {
    const pList = priorByEx.get(id)
    if (!pList || pList.length === 0) {
      continue
    }
    matchedExercises += 1
    recentSum += rList.reduce((sum, n) => sum + n, 0) / rList.length
    priorSum += pList.reduce((sum, n) => sum + n, 0) / pList.length
  }

  if (matchedExercises > 0 && priorSum > 0) {
    return {
      matchedExercises,
      recentAvg: Math.round(recentSum),
      priorAvg: Math.round(priorSum),
      deltaPct: Math.round(((recentSum - priorSum) / priorSum) * 100),
      source: 'block_reps',
    }
  }

  const recentTotals = recent
    .map((s) => parseSessionIntensityNotes(s.notes).main_event_reps)
    .filter((n): n is number => n !== null)
  const priorTotals = prior
    .map((s) => parseSessionIntensityNotes(s.notes).main_event_reps)
    .filter((n): n is number => n !== null)

  const recentAvg = avgOrNull(recentTotals)
  const priorAvg = avgOrNull(priorTotals)
  if (recentAvg !== null && priorAvg !== null && priorAvg > 0) {
    return {
      matchedExercises: 0,
      recentAvg: Math.round(recentAvg),
      priorAvg: Math.round(priorAvg),
      deltaPct: Math.round(((recentAvg - priorAvg) / priorAvg) * 100),
      source: 'main_event_reps',
    }
  }

  return {
    matchedExercises: 0,
    recentAvg: recentAvg !== null ? Math.round(recentAvg) : null,
    priorAvg: priorAvg !== null ? Math.round(priorAvg) : null,
    deltaPct: null,
    source: 'none',
  }
}

function detectRecurrentJointDiscomfort(
  checkIns: readonly BodyCheckIn[],
  nowMs: number,
): BodyZone[] {
  const cutoffMs = nowMs - 30 * MS_PER_DAY
  const valid = checkIns.filter((ci) => {
    const ms = Date.parse(ci.date)
    return !Number.isNaN(ms) && ms <= nowMs && ms >= cutoffMs
  })
  if (valid.length < 3) {
    return []
  }

  const recurrent: BodyZone[] = []
  for (const zone of BODY_ZONES) {
    const severeCount = valid.filter((ci) => ci.zones_status[zone] >= 2).length
    if (
      severeCount >= 3 ||
      (valid.length >= 4 && severeCount / valid.length >= 0.4)
    ) {
      recurrent.push(zone)
    }
  }
  return recurrent
}

function formatRunQualityText(score: number): string {
  if (score >= 2.5) return 'Velocidad y técnica sólidas'
  if (score >= 1.7) return 'Caída moderada'
  return 'Caída acusada'
}

export function evaluateLongitudinalDiagnostics(
  input: LongitudinalDiagnosticsInput,
): LongitudinalDiagnosticsReport {
  const nowMs = parseStrictIsoMs(input.now_iso)

  const validDesc: Array<{ session: WorkoutSessionLog; ms: number }> = []
  for (const session of input.sessions) {
    const ms = Date.parse(session.date)
    if (!Number.isNaN(ms) && ms <= nowMs) {
      validDesc.push({ session, ms })
    }
  }
  validDesc.sort((a, b) => {
    const diff = b.ms - a.ms
    if (diff !== 0) return diff
    return b.session.id.localeCompare(a.session.id)
  })

  const activeAllDesc = validDesc.filter((e) => e.session.level_executed >= 1)
  const totalHibernation = validDesc.length - activeAllDesc.length
  const totalActive = activeAllDesc.length

  const recurrentZones = detectRecurrentJointDiscomfort(input.check_ins, nowMs)
  const earlyWarnings: DiagnosticWarning[] = []

  if (recurrentZones.length > 0) {
    const zoneNames = recurrentZones
      .slice(0, 3)
      .map((z) => BODY_ZONE_LABELS[z])
      .join(', ')
    earlyWarnings.push({
      code: 'joint_recurrence',
      severity: 'caution',
      title: 'Molestias recurrentes detectadas',
      detail: `En los últimos 30 días aparecen alertas Naranja/Rojo frecuentes en ${zoneNames}.`,
      action:
        'Revisa el mapa de calor, prioriza descarga/flushing suave y evita escalar impactos en esas cadenas.',
    })
  }

  if (totalActive < 2) {
    const single = activeAllDesc[0]?.session
    const singleAdh = single ? computeMainAdherence(single) : null
    const singleRpe = single ? computeSessionAverageRpe(single.blocks) : null
    const singleRun = summarizeRunMetrics(single ? [single] : [])
    const dimensions: DiagnosticDimension[] = []

    if (single && singleAdh !== null) {
      dimensions.push({
        key: 'adherence',
        label: 'Adherencia Evento Principal',
        current_value: `${Math.round(singleAdh * 100)} %`,
        delta_label: 'Primera referencia',
        tone: singleAdh >= 0.8 ? 'positive' : 'neutral',
      })
    }
    if (single && singleRpe !== null) {
      dimensions.push({
        key: 'rpe',
        label: 'RPE medio',
        current_value: `${singleRpe}/10`,
        delta_label: 'Base inicial',
        tone: singleRpe <= 7.5 ? 'positive' : 'neutral',
      })
    }

    return {
      status: 'insufficient_data',
      headline:
        totalActive === 0
          ? 'Sin historial activo todavía'
          : 'Base inicial registrada (1 sesión activa)',
      summary:
        totalActive === 0
          ? 'Registra al menos 2 sesiones activas para diagnosticar tu evolución física longitudinal y activar la calibración progresiva.'
          : 'Completa una segunda sesión activa para comparar adherencia temporal, repeticiones, velocidad, RPE y reserva vital.',
      total_active_sessions: totalActive,
      total_hibernation_sessions: totalHibernation,
      recent_window_count: totalActive,
      prior_window_count: 0,
      dimensions,
      early_warnings: earlyWarnings,
      suggest_recalibration: false,
      recalibration_reason: null,
      metrics: {
        recent_adherence_pct:
          singleAdh !== null ? Math.round(singleAdh * 100) : null,
        prior_adherence_pct: null,
        reps_delta_pct: null,
        recent_avg_rpe: singleRpe,
        prior_avg_rpe: null,
        recent_avg_pace_drops: singleRun.avgDrops,
        recent_avg_run_quality: singleRun.avgQuality,
        vital_rate_pct: single
          ? single.post_session_feeling === 'vital_elastic' ||
            single.post_session_feeling === 'energized'
            ? 100
            : 0
          : null,
        decompression_rate_pct: single
          ? single.completed_decompression
            ? 100
            : 0
          : null,
      },
    }
  }

  // Seleccionar historial de evaluación (respetando línea base tras retesteo si ya cuenta con >= 2 sesiones)
  const baselineMs = input.baseline_started_at
    ? Date.parse(input.baseline_started_at)
    : Number.NaN
  const postBaselineDesc = !Number.isNaN(baselineMs)
    ? activeAllDesc.filter((e) => e.ms >= baselineMs)
    : []
  const evaluationDesc =
    postBaselineDesc.length >= 2
      ? postBaselineDesc.map((e) => e.session)
      : activeAllDesc.map((e) => e.session)

  let recentWindow: WorkoutSessionLog[]
  let priorWindow: WorkoutSessionLog[]

  if (evaluationDesc.length >= 5) {
    recentWindow = evaluationDesc.slice(0, 4)
    priorWindow = evaluationDesc.slice(4, 10)
  } else {
    const split = Math.ceil(evaluationDesc.length / 2)
    recentWindow = evaluationDesc.slice(0, split)
    priorWindow = evaluationDesc.slice(split)
  }

  const dimensions: DiagnosticDimension[] = []
  let positivePoints = 0
  let cautionPoints = 0

  // 1. Adherencia temporal real vs. planificada
  const recentAdhAvg = avgOrNull(
    recentWindow
      .map(computeMainAdherence)
      .filter((v): v is number => v !== null),
  )
  const priorAdhAvg = avgOrNull(
    priorWindow
      .map(computeMainAdherence)
      .filter((v): v is number => v !== null),
  )
  const recentAdhPct =
    recentAdhAvg !== null ? Math.round(recentAdhAvg * 100) : null
  const priorAdhPct =
    priorAdhAvg !== null ? Math.round(priorAdhAvg * 100) : null
  const adhDeltaPct =
    recentAdhPct !== null && priorAdhPct !== null
      ? recentAdhPct - priorAdhPct
      : null

  if (recentAdhPct !== null) {
    const tone: DiagnosticDimension['tone'] =
      (adhDeltaPct !== null && adhDeltaPct >= 6) ||
      (recentAdhPct >= 92 && (adhDeltaPct === null || adhDeltaPct >= 0))
        ? 'positive'
        : recentAdhPct < 72 || (adhDeltaPct !== null && adhDeltaPct <= -10)
          ? 'caution'
          : 'neutral'
    if (tone === 'positive') positivePoints += 1
    if (tone === 'caution') cautionPoints += 1

    dimensions.push({
      key: 'adherence',
      label: 'Tiempos reales vs. planificados',
      current_value: `${recentAdhPct} %`,
      delta_label:
        adhDeltaPct === null
          ? 'Sin ventana previa comparable'
          : adhDeltaPct > 0
            ? `+${adhDeltaPct} % frente a periodo previo (${priorAdhPct} %)`
            : adhDeltaPct < 0
              ? `${adhDeltaPct} % frente a periodo previo (${priorAdhPct} %)`
              : `Estable frente a periodo previo (${priorAdhPct} %)`,
      tone,
    })
  }

  // 2. Repeticiones comparables
  const repsComp = compareRepsBetweenWindows(recentWindow, priorWindow)
  if (repsComp.deltaPct !== null && repsComp.recentAvg !== null) {
    const tone: DiagnosticDimension['tone'] =
      repsComp.deltaPct >= 5
        ? 'positive'
        : repsComp.deltaPct <= -8
          ? 'caution'
          : 'neutral'
    if (tone === 'positive') positivePoints += 2
    if (tone === 'caution') cautionPoints += 2

    dimensions.push({
      key: 'reps',
      label:
        repsComp.source === 'block_reps'
          ? `Repeticiones en ejercicios comunes (${repsComp.matchedExercises})`
          : 'Repeticiones acumuladas',
      current_value: `${repsComp.recentAvg} rep.`,
      delta_label:
        repsComp.deltaPct > 0
          ? `+${repsComp.deltaPct} % frente a periodo previo (${repsComp.priorAvg} rep.)`
          : repsComp.deltaPct < 0
            ? `${repsComp.deltaPct} % frente a periodo previo (${repsComp.priorAvg} rep.)`
            : `Estable (${repsComp.priorAvg} rep.)`,
      tone,
    })
  }

  // 3. Carrera / velocidad (pace_drops + run_quality)
  const recentRun = summarizeRunMetrics(recentWindow)
  const priorRun = summarizeRunMetrics(priorWindow)
  if (recentRun.avgDrops !== null || recentRun.avgQuality !== null) {
    const dropsDelta =
      recentRun.avgDrops !== null && priorRun.avgDrops !== null
        ? round1(recentRun.avgDrops - priorRun.avgDrops)
        : null
    const qualityDelta =
      recentRun.avgQuality !== null && priorRun.avgQuality !== null
        ? round1(recentRun.avgQuality - priorRun.avgQuality)
        : null

    const runPositive =
      (dropsDelta !== null && dropsDelta <= -0.5) ||
      (qualityDelta !== null && qualityDelta >= 0.4) ||
      (recentRun.avgDrops === 0 &&
        (recentRun.avgQuality === null || recentRun.avgQuality >= 2.5))
    const runCaution =
      (dropsDelta !== null && dropsDelta >= 1.0) ||
      (qualityDelta !== null && qualityDelta <= -0.45) ||
      (recentRun.avgDrops !== null && recentRun.avgDrops >= 2.5) ||
      (recentRun.avgQuality !== null && recentRun.avgQuality < 1.8)

    const tone: DiagnosticDimension['tone'] = runCaution
      ? 'caution'
      : runPositive
        ? 'positive'
        : 'neutral'
    if (tone === 'positive') positivePoints += 1
    if (tone === 'caution') cautionPoints += 2

    const valueParts: string[] = []
    if (recentRun.avgDrops !== null) {
      valueParts.push(`${recentRun.avgDrops} cortes/sesión`)
    }
    if (recentRun.avgQuality !== null) {
      valueParts.push(formatRunQualityText(recentRun.avgQuality))
    }

    dimensions.push({
      key: 'running',
      label: 'Velocidad y cortes en carrera',
      current_value: valueParts.join(' · '),
      delta_label:
        dropsDelta !== null
          ? dropsDelta < 0
            ? `${dropsDelta} cortes menos que antes (mejor velocidad sostenida)`
            : dropsDelta > 0
              ? `+${dropsDelta} cortes más que antes`
              : 'Mismo control de cortes'
          : qualityDelta !== null
            ? qualityDelta > 0
              ? 'Mejor calidad técnica en carrera'
              : qualityDelta < 0
                ? 'Menor calidad de velocidad frente a antes'
                : 'Calidad estable en carrera'
            : 'Referencia reciente de carrera',
      tone,
    })

    if (runCaution) {
      earlyWarnings.push({
        code: 'run_quality_drop',
        severity: 'caution',
        title: 'Caída de velocidad o calidad en carrera',
        detail:
          'Los bloques de carrera muestran más cortes de ritmo o mayor pérdida de chispa elástica.',
        action:
          'Prioriza frescura tendinosa, corta antes el bloque de sprint y evita subir impactos esta semana.',
      })
    }
  }

  // 4. Esfuerzo percibido (RPE)
  const recentRpeRaw = avgOrNull(
    recentWindow
      .map((s) => computeSessionAverageRpe(s.blocks))
      .filter((v): v is number => v !== null),
  )
  const priorRpeRaw = avgOrNull(
    priorWindow
      .map((s) => computeSessionAverageRpe(s.blocks))
      .filter((v): v is number => v !== null),
  )
  const recentAvgRpe = recentRpeRaw !== null ? round1(recentRpeRaw) : null
  const priorAvgRpe = priorRpeRaw !== null ? round1(priorRpeRaw) : null
  const rpeDelta =
    recentAvgRpe !== null && priorAvgRpe !== null
      ? round1(recentAvgRpe - priorAvgRpe)
      : null

  if (recentAvgRpe !== null) {
    const rpeDrift =
      recentAvgRpe >= 8.5 ||
      (rpeDelta !== null &&
        rpeDelta >= 1.0 &&
        (repsComp.deltaPct === null || repsComp.deltaPct <= 2))
    const rpeImproved =
      rpeDelta !== null &&
      rpeDelta <= -0.5 &&
      (adhDeltaPct === null || adhDeltaPct >= -3) &&
      (repsComp.deltaPct === null || repsComp.deltaPct >= -2)

    const tone: DiagnosticDimension['tone'] = rpeDrift
      ? 'caution'
      : rpeImproved
        ? 'positive'
        : 'neutral'
    if (tone === 'positive') positivePoints += 1
    if (tone === 'caution') cautionPoints += 1

    dimensions.push({
      key: 'rpe',
      label: 'Eficiencia de esfuerzo (RPE)',
      current_value: `RPE ${recentAvgRpe}/10`,
      delta_label:
        rpeDelta === null
          ? 'Referencia reciente de RPE'
          : rpeDelta < 0
            ? `${rpeDelta} menos esfuerzo percibido (mayor eficiencia)`
            : rpeDelta > 0
              ? `+${rpeDelta} frente al periodo previo (${priorAvgRpe})`
              : `Estable frente a periodo previo (${priorAvgRpe})`,
      tone,
    })

    if (rpeDrift) {
      earlyWarnings.push({
        code: 'rpe_drift',
        severity: recentAvgRpe >= 9 ? 'alert' : 'caution',
        title: 'Deriva al alza del esfuerzo percibido (RPE)',
        detail: `Tu RPE medio reciente (${recentAvgRpe}/10) sube sin mejora equivalente en rendimiento.`,
        action:
          'Aplica la regla "Estimular, No Aniquilar": corta antes en caída de velocidad y prioriza sueño/descarga.',
      })
    }
  }

  // 5. Sensación post-sesión, reserva vital y descompresión
  const recentVitalCount = recentWindow.filter(
    (s) =>
      s.post_session_feeling === 'vital_elastic' ||
      s.post_session_feeling === 'energized',
  ).length
  const recentNegativeCount = recentWindow.filter(
    (s) =>
      s.post_session_feeling === 'fatigued' ||
      s.post_session_feeling === 'depleted',
  ).length
  const recentDepletedCount = recentWindow.filter(
    (s) => s.post_session_feeling === 'depleted',
  ).length
  const vitalRatePct = Math.round(
    (recentVitalCount / recentWindow.length) * 100,
  )
  const decompressionCount = recentWindow.filter(
    (s) => s.completed_decompression,
  ).length
  const decompressionRatePct = Math.round(
    (decompressionCount / recentWindow.length) * 100,
  )
  const missedDecompression = recentWindow.length - decompressionCount

  const recentVitalAvg =
    recentWindow.reduce(
      (sum, s) => sum + FEELING_VITALITY[s.post_session_feeling],
      0,
    ) / recentWindow.length
  const priorVitalAvg =
    priorWindow.length > 0
      ? priorWindow.reduce(
          (sum, s) => sum + FEELING_VITALITY[s.post_session_feeling],
          0,
        ) / priorWindow.length
      : null

  const overloadDetected =
    recentDepletedCount >= 1 ||
    recentNegativeCount >= 2 ||
    (recentAdhPct !== null &&
      recentAdhPct < 70 &&
      recentNegativeCount >= 1)

  const vitalityTone: DiagnosticDimension['tone'] = overloadDetected
    ? 'caution'
    : vitalRatePct >= 65 ||
        (priorVitalAvg !== null && recentVitalAvg - priorVitalAvg >= 0.5)
      ? 'positive'
      : 'neutral'
  if (vitalityTone === 'positive') positivePoints += 1
  if (vitalityTone === 'caution') cautionPoints += 2

  dimensions.push({
    key: 'vitality',
    label: 'Reserva vital y Descompresión',
    current_value: `${vitalRatePct} % vital · ${decompressionRatePct} % Fase 3`,
    delta_label: overloadDetected
      ? `${recentNegativeCount} de las últimas ${recentWindow.length} sesiones acabaron fatigadas/agotadas`
      : vitalRatePct >= 65
        ? 'Salidas predominantemente elásticas y enérgicas'
        : 'Control estable al cierre de sesiones',
    tone: vitalityTone,
  })

  if (overloadDetected) {
    earlyWarnings.push({
      code: 'overload_fatigue',
      severity: 'alert',
      title: 'Alerta temprana de sobrecarga / fatiga acumulada',
      detail: `${recentNegativeCount} de tus últimas ${recentWindow.length} sesiones terminaron con sensación de fatiga o agotamiento.`,
      action:
        'Intercala Nivel 1 (Forrajeo) o Nivel 0 (Hibernación) y valora lanzar un Retorno suave (-15 %) en Calibración.',
    })
  }

  if (missedDecompression >= 2 || (recentWindow.length >= 3 && decompressionRatePct < 60)) {
    cautionPoints += 1
    earlyWarnings.push({
      code: 'decompression_gap',
      severity: 'caution',
      title: 'Fase 3 (Descompresión Felina) omitida con frecuencia',
      detail: `Solo completaste la descompresión en ${decompressionCount} de tus últimas ${recentWindow.length} sesiones.`,
      action:
        'Cerrar los 3–5 min finales reduce la fatiga parasimpática y acelera la ventana de 48–72 h.',
    })
  }

  // Alerta de estancamiento temprano (meseta sin sobrecarga)
  const isFlatAdherence =
    adhDeltaPct !== null && Math.abs(adhDeltaPct) <= 4
  const isFlatReps =
    repsComp.deltaPct !== null &&
    repsComp.deltaPct >= -4 &&
    repsComp.deltaPct <= 3
  const isNoRpeEfficiencyGain = rpeDelta === null || rpeDelta >= 0
  const stagnationDetected =
    !overloadDetected &&
    evaluationDesc.length >= 4 &&
    priorWindow.length >= 2 &&
    isFlatAdherence &&
    (isFlatReps || repsComp.deltaPct === null) &&
    isNoRpeEfficiencyGain &&
    positivePoints === 0 &&
    cautionPoints === 0

  if (stagnationDetected) {
    earlyWarnings.push({
      code: 'stagnation',
      severity: 'info',
      title: 'Meseta / posible estancamiento temprano',
      detail:
        'Tus últimos bloques mantienen tiempos, repeticiones y RPE prácticamente planos sin señal de progreso ni fatiga.',
      action:
        'Prueba rotar entorno/equipamiento o iniciar un retesteo con ajuste controlado (+10 % en control técnico/flujo).',
    })
  }

  // Alerta por presupuesto semanal de impactos agotado
  if (
    input.calibration &&
    input.calibration.impact_budget.remaining_weekly_impact_budget_sec !== null &&
    input.calibration.impact_budget.remaining_weekly_impact_budget_sec <
      MIN_CALIBRATED_BLOCK_SEC
  ) {
    earlyWarnings.push({
      code: 'impact_cap_reached',
      severity: 'info',
      title: 'Presupuesto semanal de impactos cubierto (+10–15 %)',
      detail: `Has acumulado ${input.calibration.impact_budget.current_7d_impact_sec} s de impactos en 7 días (techo tendinoso ${input.calibration.impact_budget.weekly_impact_ceiling_sec ?? 0} s).`,
      action:
        'El motor protegerá tus tendones omitiendo el bloque elástico hasta abrir nueva ventana semanal.',
    })
  }

  // Sugerencia proactiva de recalibración / retesteo
  let recalibrationReason: string | null = null
  if (recentAdhPct !== null && recentAdhPct < 72 && recentWindow.length >= 2) {
    recalibrationReason = `Adherencia media baja (${recentAdhPct} %) en tus últimas sesiones: las duraciones prescritas pueden estar por encima de tu forma actual.`
  } else if (
    overloadDetected &&
    earlyWarnings.some((w) => w.code === 'rpe_drift')
  ) {
    recalibrationReason =
      'Coinciden señales de fatiga acumulada y RPE alto: un retorno suave (-15 %) puede reequilibrar tu línea base.'
  } else if (
    input.calibration?.days_since_last_active !== null &&
    input.calibration?.days_since_last_active !== undefined &&
    input.calibration.days_since_last_active >= 21
  ) {
    recalibrationReason = `Han pasado ${Math.round(input.calibration.days_since_last_active)} días desde tu última sesión activa: conviene retestear tu base.`
  } else if (stagnationDetected && evaluationDesc.length >= 6) {
    recalibrationReason =
      'Meseta prolongada sin fatiga: puedes retestear tu línea base para ajustar el estímulo a tu capacidad actual.'
  }

  const suggestRecalibration = recalibrationReason !== null
  if (recalibrationReason !== null) {
    earlyWarnings.push({
      code: 'recalibration_suggested',
      severity: overloadDetected ? 'alert' : 'caution',
      title: 'Recalibración / retesteo recomendado',
      detail: recalibrationReason,
      action:
        'Lanza un retesteo desde Evolución u Hoy: tu historial completo se conserva intacto en IndexedDB.',
    })
  }

  // Veredicto longitudinal final
  const hasAlertWarning = earlyWarnings.some((w) => w.severity === 'alert')
  let status: LongitudinalStatus
  let headline: string
  let summary: string

  if (
    overloadDetected ||
    (cautionPoints >= 2 && cautionPoints > positivePoints) ||
    (cautionPoints >= 1 && positivePoints === 0)
  ) {
    status = 'declining_or_fatigued'
    headline = 'Retrocediendo o acumulando fatiga'
    summary =
      'El cruce longitudinal de tiempos reales, repeticiones, velocidad, RPE y sensaciones muestra desgaste acumulado. Prioriza recuperación, protege el sueño y ajusta duraciones antes de exigir el máximo.'
  } else if (
    !hasAlertWarning &&
    positivePoints >= 2 &&
    positivePoints > cautionPoints
  ) {
    status = 'improving'
    headline = 'Mejorando con buena adaptación'
    summary =
      'Tus últimas sesiones consolidan mejor adherencia, capacidad de trabajo o calidad de velocidad manteniendo control del esfuerzo y reserva vital.'
  } else {
    status = 'steady'
    headline = 'En buen rango estable'
    summary =
      'Mantienes una respuesta física consistente y sostenible en tu historial reciente, estimulando sin señales de sobreentrenamiento.'
  }

  return {
    status,
    headline,
    summary,
    total_active_sessions: totalActive,
    total_hibernation_sessions: totalHibernation,
    recent_window_count: recentWindow.length,
    prior_window_count: priorWindow.length,
    dimensions,
    early_warnings: earlyWarnings,
    suggest_recalibration: suggestRecalibration,
    recalibration_reason: recalibrationReason,
    metrics: {
      recent_adherence_pct: recentAdhPct,
      prior_adherence_pct: priorAdhPct,
      reps_delta_pct: repsComp.deltaPct,
      recent_avg_rpe: recentAvgRpe,
      prior_avg_rpe: priorAvgRpe,
      recent_avg_pace_drops: recentRun.avgDrops,
      recent_avg_run_quality: recentRun.avgQuality,
      vital_rate_pct: vitalRatePct,
      decompression_rate_pct: decompressionRatePct,
    },
  }
}
