import { normalizeAvailableEquipment } from '../data/defaultProfiles'
import {
  BODY_ZONES,
  BODY_ZONE_LABELS,
  type ActiveTrainingLevel,
  type BodyCheckIn,
  type BodyZone,
  type EquipmentType,
  type Exercise,
  type MovementPattern,
  type SessionPhase,
  type TrainingLevel,
  type WorkoutBlock,
  type WorkoutSessionLog,
} from '../types/domain'
import {
  evaluateBiologicalRhythm,
  toUtcCalendarDay,
  type BiologicalRhythmEvaluation,
} from './biologicalRhythm'
import { isExerciseAvailableForEquipment } from './equipmentFilter'
import type { FitnessTestEntry } from './fitnessTest'
import {
  applyProgressiveCalibrationToDuration,
  evaluateProgressiveCalibration,
  MIN_CALIBRATED_BLOCK_SEC,
  type CalibrationBaselineConfig,
  type ProgressiveCalibrationSummary,
} from './progressiveCalibration'
import {
  computeAdjustedDurationSec,
  evaluateExerciseSafety,
  isElasticLowerBodyFresh,
  summarizeTrafficLight,
  type ExerciseSafetyCheck,
  type TrafficLightSummary,
} from './trafficLight'

export const MECHANICAL_VECTORS = [
  'vertical_power',
  'horizontal_push_pull',
  'locomotion_spiral',
  'hinge_carry',
] as const

export type MechanicalVector = (typeof MECHANICAL_VECTORS)[number]

export const HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID =
  'exp-feline-constructive-rest'

export type BlockSelectionSource =
  | 'direct_slot'
  | 'substitute_zone_map'
  | 'substitute_regression'
  | 'substitute_same_pattern'
  | 'substitute_global_safe'
  | 'orange_flushing'
  | 'yellow_l3_mobility'

export interface GeneratedBlockTrace {
  phase: SessionPhase
  slot_label: string
  exercise_id: string
  selection_source: BlockSelectionSource
  substituted_from_id?: string
  triggered_by_zones: BodyZone[]
  reason: string
}

export interface SessionGenerationInput {
  check_in: BodyCheckIn
  recent_sessions: readonly WorkoutSessionLog[]
  /** Historial reciente de check-ins para calibración progresiva y frenos articulares (opcional) */
  recent_check_ins?: readonly BodyCheckIn[]
  available_equipment: readonly EquipmentType[]
  catalog: readonly Exercise[]
  /** Marca temporal ISO 8601 inyectada por el llamador para determinismo absoluto */
  now_iso: string
  /** Nivel opcional solicitado (solo API del motor en Etapa 2); nunca puede superar max_allowed_level */
  requested_level?: TrainingLevel
  /** Configuración opcional de línea base activa / retesteo (Etapa 4) */
  calibration_baseline?: CalibrationBaselineConfig | null
  /** Historial opcional de Tests de Estado Físico para calibrar dureza de sesiones */
  fitness_tests?: readonly FitnessTestEntry[]
  /** Zona horaria IANA opcional para conteo de días activos consecutivos (respaldo UTC) */
  time_zone?: string | null
}

export interface GeneratedSessionPlan {
  generated_at: string
  check_in_id: string
  /** Nivel recomendado por evaluateBiologicalRhythm antes de eventual degradación por fase vacía */
  recommended_level: TrainingLevel
  /** Nivel efectivo final (0..3) tras aplicar requested_level y degradación de seguridad por fase vacía */
  effective_level: TrainingLevel
  /** Siempre null cuando effective_level <= 1 (Nivel 0 Hibernación y Nivel 1 restaurativo sin vector mecánico) */
  mechanical_vector: MechanicalVector | null
  rhythm: BiologicalRhythmEvaluation
  traffic_light: TrafficLightSummary
  available_equipment: EquipmentType[]
  /** Siempre vacío cuando effective_level === 0; siempre 3 fases en orden estricto si effective_level >= 1 */
  blocks: WorkoutBlock[]
  /** Siempre igual a la suma exacta de planned_duration_sec de `blocks` (0 en Nivel 0) */
  estimated_duration_sec: number
  /** Alineado 1-a-1 por índice con el orden final de `blocks` (vacío en Nivel 0) */
  traces: GeneratedBlockTrace[]
  /** Mensajes de alto nivel en español (degradaciones, flushing insertado, +60 s Amarillo, Slot 0 omitido) */
  adaptations_summary: string[]
  /** Resumen determinista de la calibración progresiva e impactos aplicados (Etapa 4) */
  calibration?: ProgressiveCalibrationSummary
  /** En Nivel 0 (Hibernación), guía opcional sin carga fuera de `blocks` */
  hibernation_guidance: {
    message: string
    optional_breath_exercise_id: string | null
  } | null
}

interface SlotDefinition {
  slot_label: string
  preferred_patterns: readonly MovementPattern[]
}

interface AssembledEntry {
  block: WorkoutBlock
  trace: GeneratedBlockTrace
}

interface ScoreContext {
  phase: SessionPhase
  level: ActiveTrainingLevel
  slotIndex: number
  utcDay: string
  lastActiveExerciseIds: ReadonlySet<string>
  recent2And3ExerciseIds: ReadonlySet<string>
  zoneResidualLoad: Readonly<Record<BodyZone, number>>
  mainEventLoadedZones: ReadonlySet<BodyZone>
  orangeZonesSet: ReadonlySet<BodyZone>
}

const VECTOR_MAIN_SLOTS: Readonly<
  Record<MechanicalVector, readonly (readonly MovementPattern[])[]>
> = {
  vertical_power: [
    ['pull', 'push', 'core'],
    ['squat', 'locomotion', 'hinge'],
    ['core', 'mobility'],
  ],
  horizontal_push_pull: [
    ['push', 'core'],
    ['pull', 'locomotion', 'hinge'],
    ['locomotion', 'core'],
  ],
  locomotion_spiral: [
    ['locomotion', 'mobility'],
    ['core', 'push'],
    ['hinge', 'squat', 'locomotion'],
  ],
  hinge_carry: [
    ['hinge', 'locomotion'],
    ['pull', 'push', 'core'],
    ['squat', 'core', 'mobility'],
  ],
}

const LEVEL1_MAIN_SLOTS: readonly SlotDefinition[] = [
  { slot_label: 'Forrajeo Principal 1', preferred_patterns: ['mobility', 'core'] },
  {
    slot_label: 'Forrajeo Principal 2',
    preferred_patterns: ['locomotion', 'hinge', 'squat'],
  },
  { slot_label: 'Forrajeo Principal 3', preferred_patterns: ['core', 'mobility'] },
]

const STALKING_SLOTS_BY_LEVEL: Readonly<
  Record<ActiveTrainingLevel, readonly SlotDefinition[]>
> = {
  1: [
    { slot_label: 'Acecho DNS 1', preferred_patterns: ['mobility'] },
    { slot_label: 'Acecho DNS 2', preferred_patterns: ['core', 'mobility'] },
  ],
  2: [
    { slot_label: 'Acecho DNS 1', preferred_patterns: ['mobility'] },
    { slot_label: 'Acecho DNS 2', preferred_patterns: ['locomotion', 'mobility'] },
    { slot_label: 'Acecho DNS 3', preferred_patterns: ['core', 'mobility'] },
  ],
  3: [
    { slot_label: 'Acecho DNS 1', preferred_patterns: ['mobility'] },
    {
      slot_label: 'Acecho DNS 2',
      preferred_patterns: ['locomotion', 'core', 'mobility'],
    },
    {
      slot_label: 'Acecho DNS 3',
      preferred_patterns: ['mobility', 'hinge', 'push'],
    },
  ],
}

const DECOMPRESSION_SLOTS: readonly SlotDefinition[] = [
  { slot_label: 'Descompresión Felina 1', preferred_patterns: ['mobility'] },
  { slot_label: 'Descompresión Felina 2', preferred_patterns: ['mobility'] },
  { slot_label: 'Descompresión Felina 3', preferred_patterns: ['mobility'] },
]

const MAX_ORANGE_FLUSHING_BLOCKS = 3
const MAX_YELLOW_L3_EXTRA_SEC = 180

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash = Math.imul(hash ^ input.charCodeAt(i), 0x01000193)
  }
  return hash >>> 0
}

function mergeAdaptationNote(
  existing: string | undefined,
  addition: string,
): string {
  return existing ? `${existing} · ${addition}` : addition
}

function formatZoneList(zones: readonly BodyZone[]): string {
  return zones.map((zone) => BODY_ZONE_LABELS[zone]).join(', ')
}

function getSortedValidActiveSessions(
  recentSessions: readonly WorkoutSessionLog[],
  nowMs: number,
  minLevel: ActiveTrainingLevel,
): WorkoutSessionLog[] {
  const valid: Array<{ session: WorkoutSessionLog; ms: number }> = []
  for (const session of recentSessions) {
    if (session.level_executed < minLevel) {
      continue
    }
    const ms = Date.parse(session.date)
    if (!Number.isNaN(ms) && ms <= nowMs) {
      valid.push({ session, ms })
    }
  }

  valid.sort((a, b) => {
    const timeDiff = b.ms - a.ms
    if (timeDiff !== 0) {
      return timeDiff
    }
    return b.session.id.localeCompare(a.session.id)
  })

  return valid.map((entry) => entry.session)
}

export function selectMechanicalVector(
  recentSessions: readonly WorkoutSessionLog[],
  catalogById: ReadonlyMap<string, Exercise>,
  nowIso: string,
): MechanicalVector {
  const utcDay = toUtcCalendarDay(nowIso)
  const nowMs = Date.parse(nowIso)
  const highSessions = getSortedValidActiveSessions(recentSessions, nowMs, 2)
  const lastHigh = highSessions[0]

  if (lastHigh) {
    const blockPatterns = new Set<MovementPattern>()
    for (const block of lastHigh.blocks) {
      if (
        block.phase !== 'main_event' ||
        block.stopping_criterion === 'elastic_freshness'
      ) {
        continue
      }
      const exercise = catalogById.get(block.exercise_id)
      if (exercise) {
        blockPatterns.add(exercise.primary_pattern)
      }
    }

    if (blockPatterns.size > 0) {
      let bestIndex = -1
      let bestScore = 0

      MECHANICAL_VECTORS.forEach((vector, index) => {
        const slots = VECTOR_MAIN_SLOTS[vector]
        let vectorScore = 0
        for (const slotPatterns of slots) {
          if (blockPatterns.has(slotPatterns[0])) {
            vectorScore += 2
          } else if (
            slotPatterns[1] !== undefined &&
            blockPatterns.has(slotPatterns[1])
          ) {
            vectorScore += 1
          }
        }
        if (vectorScore > bestScore) {
          bestScore = vectorScore
          bestIndex = index
        }
      })

      if (bestScore > 0 && bestIndex >= 0) {
        return MECHANICAL_VECTORS[(bestIndex + 1) % MECHANICAL_VECTORS.length]
      }
    }
  }

  return MECHANICAL_VECTORS[fnv1a32(utcDay) % MECHANICAL_VECTORS.length]
}

function isStoppingCriterionAllowed(
  exercise: Exercise,
  phase: SessionPhase,
  level: ActiveTrainingLevel,
  relaxLevel1VelocityDrop: boolean,
): boolean {
  if (exercise.stopping_criterion === 'elastic_freshness') {
    return false
  }
  if (phase === 'main_event' && level === 1 && !relaxLevel1VelocityDrop) {
    return (
      exercise.stopping_criterion === 'breath_flow' ||
      exercise.stopping_criterion === 'technical_limit'
    )
  }
  return true
}

function scoreCandidate(exercise: Exercise, ctx: ScoreContext): number {
  let score = 0

  if (ctx.lastActiveExerciseIds.has(exercise.id)) {
    score -= 50
  } else if (ctx.recent2And3ExerciseIds.has(exercise.id)) {
    score -= 25
  }

  if (ctx.phase !== 'feline_decompression') {
    let weightedResidual = 0
    for (const zone of BODY_ZONES) {
      const impact = exercise.involved_zones[zone]
      if (impact >= 2) {
        weightedResidual += impact * ctx.zoneResidualLoad[zone]
      }
    }
    score -= Math.min(30, Math.round(weightedResidual * 1.5))
  }

  if (
    ctx.phase === 'main_event' &&
    exercise.required_equipment.some((eq) => eq !== 'none')
  ) {
    score += 10
  }

  if (
    ctx.phase === 'main_event' &&
    ctx.level === 3 &&
    !exercise.allowed_levels.includes(1)
  ) {
    score += 12
  }

  if (ctx.phase === 'feline_decompression') {
    for (const zone of BODY_ZONES) {
      if (
        exercise.involved_zones[zone] === 1 &&
        (ctx.mainEventLoadedZones.has(zone) || ctx.orangeZonesSet.has(zone))
      ) {
        score += 12
      }
    }
    if (
      exercise.origin === 'feline_stretch' ||
      exercise.origin === 'contrology_spine'
    ) {
      score += 6
    }
  }

  return score
}

function compareCandidates(
  a: Exercise,
  b: Exercise,
  ctx: ScoreContext,
): number {
  const scoreDiff = scoreCandidate(b, ctx) - scoreCandidate(a, ctx)
  if (scoreDiff !== 0) {
    return scoreDiff
  }
  const hashA = fnv1a32(`${ctx.utcDay}:${ctx.phase}:${ctx.slotIndex}:${a.id}`)
  const hashB = fnv1a32(`${ctx.utcDay}:${ctx.phase}:${ctx.slotIndex}:${b.id}`)
  if (hashA !== hashB) {
    return hashA - hashB
  }
  return a.id.localeCompare(b.id)
}

function buildPendingPhaseSafeSets(
  pendingPhases: readonly SessionPhase[],
  equipmentPool: readonly Exercise[],
  usedExerciseIds: ReadonlySet<string>,
  trafficLight: TrafficLightSummary,
  level: ActiveTrainingLevel,
): ReadonlyMap<SessionPhase, ReadonlySet<string>> {
  const result = new Map<SessionPhase, ReadonlySet<string>>()

  for (const pendingPhase of pendingPhases) {
    const safeIds = new Set<string>()
    for (const ex of equipmentPool) {
      if (
        !usedExerciseIds.has(ex.id) &&
        ex.allowed_phases.includes(pendingPhase) &&
        ex.allowed_levels.some((allowed) => allowed <= level) &&
        ex.stopping_criterion !== 'elastic_freshness' &&
        evaluateExerciseSafety(ex, trafficLight, level).allowed
      ) {
        safeIds.add(ex.id)
      }
    }
    result.set(pendingPhase, safeIds)
  }

  return result
}

function canConsumeWithoutStarvingOtherPhases(
  candidateId: string,
  pendingSafeSets: ReadonlyMap<SessionPhase, ReadonlySet<string>>,
): boolean {
  for (const safeIds of pendingSafeSets.values()) {
    if (safeIds.size >= 1 && safeIds.has(candidateId) && safeIds.size - 1 === 0) {
      return false
    }
  }
  return true
}

function buildBlockAndTrace(params: {
  exercise: Exercise
  phase: SessionPhase
  level: ActiveTrainingLevel
  slotLabel: string
  selectionSource: BlockSelectionSource
  safety: ExerciseSafetyCheck
  substitutedFrom?: Exercise
  triggeredByZones: BodyZone[]
  calibration: ProgressiveCalibrationSummary
  impactBudgetRef: { remainingSec: number | null; cappedAny: boolean }
}): AssembledEntry {
  const {
    exercise,
    phase,
    level,
    slotLabel,
    selectionSource,
    safety,
    substitutedFrom,
    triggeredByZones,
    calibration,
    impactBudgetRef,
  } = params

  const baseDuration = computeAdjustedDurationSec(
    exercise,
    level,
    phase,
    safety,
  )
  const calibrated = applyProgressiveCalibrationToDuration({
    exercise,
    level,
    phase,
    safety,
    baseDurationSec: baseDuration,
    calibration,
    remainingImpactBudgetSec: impactBudgetRef.remainingSec,
  })
  if (
    impactBudgetRef.remainingSec !== null &&
    calibrated.impact_consumed_sec > 0
  ) {
    impactBudgetRef.remainingSec = Math.max(
      0,
      impactBudgetRef.remainingSec - calibrated.impact_consumed_sec,
    )
  }
  if (calibrated.impact_budget_capped) {
    impactBudgetRef.cappedAny = true
  }
  const plannedDuration = calibrated.duration_sec

  let adaptationNote: string | undefined
  if (substitutedFrom) {
    const zonesText =
      triggeredByZones.length > 0
        ? ` por semáforo en ${formatZoneList(triggeredByZones)}`
        : ''
    adaptationNote = `Sustituye a ${substitutedFrom.name}${zonesText}.`
  }

  if (
    phase === 'main_event' &&
    exercise.stopping_criterion !== 'elastic_freshness' &&
    safety.yellow_affected_zones.length > 0
  ) {
    adaptationNote = mergeAdaptationNote(
      adaptationNote,
      `Volumen reducido -15 % por Amarillo en ${formatZoneList(safety.yellow_affected_zones)}.`,
    )
  }

  if (calibrated.note !== null) {
    adaptationNote = mergeAdaptationNote(adaptationNote, calibrated.note)
  }

  let reason: string
  if (selectionSource === 'direct_slot') {
    reason =
      exercise.stopping_criterion === 'elastic_freshness'
        ? 'Bloque elástico inicial seleccionado en estado fresco (tren inferior en Verde).'
        : `Selección directa segura para ${slotLabel}.`
  } else if (substitutedFrom) {
    reason = `Sustitución (${selectionSource}) desde ${substitutedFrom.name} para proteger ${formatZoneList(triggeredByZones)}.`
  } else {
    reason = `Alternativa global segura (${selectionSource}) para ${slotLabel}.`
  }

  const block: WorkoutBlock = {
    phase,
    exercise_id: exercise.id,
    planned_duration_sec: plannedDuration,
    stopping_criterion: exercise.stopping_criterion,
    ...(substitutedFrom ? { substituted_from_id: substitutedFrom.id } : {}),
    ...(adaptationNote ? { adaptation_note: adaptationNote } : {}),
  }

  const trace: GeneratedBlockTrace = {
    phase,
    slot_label: slotLabel,
    exercise_id: exercise.id,
    selection_source: selectionSource,
    ...(substitutedFrom ? { substituted_from_id: substitutedFrom.id } : {}),
    triggered_by_zones: [...triggeredByZones],
    reason,
  }

  return { block, trace }
}

function buildHibernationPlan(params: {
  input: SessionGenerationInput
  rhythm: BiologicalRhythmEvaluation
  trafficLight: TrafficLightSummary
  normalizedEquipment: EquipmentType[]
  catalogById: ReadonlyMap<string, Exercise>
  adaptationsSummary: string[]
  guidanceMessage: string
  calibration: ProgressiveCalibrationSummary
}): GeneratedSessionPlan {
  const {
    input,
    rhythm,
    trafficLight,
    normalizedEquipment,
    catalogById,
    adaptationsSummary,
    guidanceMessage,
    calibration,
  } = params

  const optionalBreathId = catalogById.has(
    HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID,
  )
    ? HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID
    : null

  return {
    generated_at: input.now_iso,
    check_in_id: input.check_in.id,
    recommended_level: rhythm.recommended_level,
    effective_level: 0,
    mechanical_vector: null,
    rhythm,
    traffic_light: trafficLight,
    available_equipment: normalizedEquipment,
    blocks: [],
    estimated_duration_sec: 0,
    traces: [],
    adaptations_summary: adaptationsSummary,
    calibration,
    hibernation_guidance: {
      message: guidanceMessage,
      optional_breath_exercise_id: optionalBreathId,
    },
  }
}

interface ActiveAssemblyResult {
  complete: boolean
  mechanicalVector: MechanicalVector | null
  blocks: WorkoutBlock[]
  traces: GeneratedBlockTrace[]
  estimatedDurationSec: number
  adaptationsSummary: string[]
  missingPhases: SessionPhase[]
}

function assembleActiveSession(params: {
  level: ActiveTrainingLevel
  input: SessionGenerationInput
  rhythm: BiologicalRhythmEvaluation
  trafficLight: TrafficLightSummary
  calibration: ProgressiveCalibrationSummary
  equipmentPool: readonly Exercise[]
  equipmentPoolById: ReadonlyMap<string, Exercise>
  catalogById: ReadonlyMap<string, Exercise>
  utcDay: string
  lastActiveExerciseIds: ReadonlySet<string>
  recent2And3ExerciseIds: ReadonlySet<string>
}): ActiveAssemblyResult {
  const {
    level,
    input,
    rhythm,
    trafficLight,
    calibration,
    equipmentPool,
    equipmentPoolById,
    catalogById,
    utcDay,
    lastActiveExerciseIds,
    recent2And3ExerciseIds,
  } = params

  const impactBudgetRef = {
    remainingSec: calibration.impact_budget.remaining_weekly_impact_budget_sec,
    cappedAny: false,
  }

  const mechanicalVector: MechanicalVector | null =
    level >= 2
      ? selectMechanicalVector(
          input.recent_sessions,
          catalogById,
          input.now_iso,
        )
      : null

  const usedExerciseIds = new Set<string>()
  const adaptationsSummary: string[] = []
  const orangeZonesSet = new Set<BodyZone>(trafficLight.orange_zones)
  const mainEventLoadedZones = new Set<BodyZone>()

  const resolveStandardSlot = (args: {
    phase: SessionPhase
    slotLabel: string
    slotIndex: number
    preferredPatterns: readonly MovementPattern[]
    pendingPhases: readonly SessionPhase[]
    currentPhaseCount: number
  }): AssembledEntry | null => {
    const {
      phase,
      slotLabel,
      slotIndex,
      preferredPatterns,
      pendingPhases,
      currentPhaseCount,
    } = args

    const pendingSafeSets = buildPendingPhaseSafeSets(
      pendingPhases,
      equipmentPool,
      usedExerciseIds,
      trafficLight,
      level,
    )

    const scoreCtx: ScoreContext = {
      phase,
      level,
      slotIndex,
      utcDay,
      lastActiveExerciseIds,
      recent2And3ExerciseIds,
      zoneResidualLoad: rhythm.cumulative_fatigue.zone_residual_load,
      mainEventLoadedZones,
      orangeZonesSet,
    }

    const isEligiblePreSafety = (ex: Exercise): boolean =>
      ex.allowed_phases.includes(phase) &&
      ex.allowed_levels.includes(level) &&
      isStoppingCriterionAllowed(ex, phase, level, false) &&
      !usedExerciseIds.has(ex.id) &&
      canConsumeWithoutStarvingOtherPhases(ex.id, pendingSafeSets)

    let patternCandidates: Exercise[] = []
    for (const pattern of preferredPatterns) {
      const matched = equipmentPool.filter(
        (ex) => ex.primary_pattern === pattern && isEligiblePreSafety(ex),
      )
      if (matched.length > 0) {
        patternCandidates = matched
        break
      }
    }

    const isSafeCascadeCandidate = (
      ex: Exercise,
      strictLevel: boolean,
      relaxLevel1VelocityDrop: boolean,
    ): ExerciseSafetyCheck | null => {
      if (
        !equipmentPoolById.has(ex.id) ||
        usedExerciseIds.has(ex.id) ||
        !ex.allowed_phases.includes(phase) ||
        !isStoppingCriterionAllowed(ex, phase, level, relaxLevel1VelocityDrop) ||
        !canConsumeWithoutStarvingOtherPhases(ex.id, pendingSafeSets)
      ) {
        return null
      }

      const levelOk = strictLevel
        ? ex.allowed_levels.includes(level)
        : ex.allowed_levels.some((allowed) => allowed <= level)
      if (!levelOk) {
        return null
      }

      const safety = evaluateExerciseSafety(ex, trafficLight, level)
      return safety.allowed ? safety : null
    }

    const runGlobalSafeFallback = (
      substitutedFrom: Exercise | undefined,
      triggeredByZones: BodyZone[],
    ): AssembledEntry | null => {
      const passes: Array<{ strictLevel: boolean; relaxL1: boolean }> = [
        { strictLevel: true, relaxL1: false },
        { strictLevel: false, relaxL1: false },
      ]
      if (phase === 'main_event' && level === 1 && currentPhaseCount === 0) {
        passes.push(
          { strictLevel: true, relaxL1: true },
          { strictLevel: false, relaxL1: true },
        )
      }

      for (const pass of passes) {
        const candidates: Array<{ ex: Exercise; safety: ExerciseSafetyCheck }> =
          []
        for (const ex of equipmentPool) {
          const safety = isSafeCascadeCandidate(
            ex,
            pass.strictLevel,
            pass.relaxL1,
          )
          if (safety) {
            candidates.push({ ex, safety })
          }
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => compareCandidates(a.ex, b.ex, scoreCtx))
          const chosen = candidates[0]
          return buildBlockAndTrace({
            exercise: chosen.ex,
            phase,
            level,
            slotLabel,
            selectionSource: 'substitute_global_safe',
            safety: chosen.safety,
            substitutedFrom,
            triggeredByZones,
            calibration,
            impactBudgetRef,
          })
        }
      }

      return null
    }

    if (patternCandidates.length === 0) {
      return runGlobalSafeFallback(undefined, [])
    }

    patternCandidates.sort((a, b) => compareCandidates(a, b, scoreCtx))
    const ideal = patternCandidates[0]
    const idealSafety = evaluateExerciseSafety(ideal, trafficLight, level)

    if (idealSafety.allowed) {
      return buildBlockAndTrace({
        exercise: ideal,
        phase,
        level,
        slotLabel,
        selectionSource: 'direct_slot',
        safety: idealSafety,
        triggeredByZones: [],
        calibration,
        impactBudgetRef,
      })
    }

    const blockingZones = idealSafety.blocking_zones

    // Capa 1: substitute_zone_map (dos pasadas de nivel)
    for (const strictLevel of [true, false]) {
      for (const zone of blockingZones) {
        const subId = ideal.zone_substitutes[zone]
        if (!subId) {
          continue
        }
        const candidate = equipmentPoolById.get(subId)
        if (!candidate) {
          continue
        }
        const safety = isSafeCascadeCandidate(candidate, strictLevel, false)
        if (safety) {
          return buildBlockAndTrace({
            exercise: candidate,
            phase,
            level,
            slotLabel,
            selectionSource: 'substitute_zone_map',
            safety,
            substitutedFrom: ideal,
            triggeredByZones: blockingZones,
            calibration,
            impactBudgetRef,
          })
        }
      }
    }

    // Capa 2: substitute_regression (DAG con visited defensivo, dos pasadas de nivel)
    const regressionChain: Exercise[] = []
    const visited = new Set<string>([ideal.id])
    let nextRegressionId = ideal.regression_id
    while (nextRegressionId && !visited.has(nextRegressionId)) {
      visited.add(nextRegressionId)
      const regExercise = catalogById.get(nextRegressionId)
      if (!regExercise) {
        break
      }
      regressionChain.push(regExercise)
      nextRegressionId = regExercise.regression_id
    }

    for (const strictLevel of [true, false]) {
      for (const candidate of regressionChain) {
        const safety = isSafeCascadeCandidate(candidate, strictLevel, false)
        if (safety) {
          return buildBlockAndTrace({
            exercise: candidate,
            phase,
            level,
            slotLabel,
            selectionSource: 'substitute_regression',
            safety,
            substitutedFrom: ideal,
            triggeredByZones: blockingZones,
            calibration,
            impactBudgetRef,
          })
        }
      }
    }

    // Capa 3: substitute_same_pattern (dos pasadas de nivel)
    for (const strictLevel of [true, false]) {
      const samePattern: Array<{ ex: Exercise; safety: ExerciseSafetyCheck }> = []
      for (const ex of equipmentPool) {
        if (ex.primary_pattern !== ideal.primary_pattern) {
          continue
        }
        const safety = isSafeCascadeCandidate(ex, strictLevel, false)
        if (safety) {
          samePattern.push({ ex, safety })
        }
      }
      if (samePattern.length > 0) {
        samePattern.sort((a, b) => compareCandidates(a.ex, b.ex, scoreCtx))
        const chosen = samePattern[0]
        return buildBlockAndTrace({
          exercise: chosen.ex,
          phase,
          level,
          slotLabel,
          selectionSource: 'substitute_same_pattern',
          safety: chosen.safety,
          substitutedFrom: ideal,
          triggeredByZones: blockingZones,
          calibration,
          impactBudgetRef,
        })
      }
    }

    // Capa 4: substitute_global_safe
    return runGlobalSafeFallback(ideal, blockingZones)
  }

  // 1. Ensamblar main_event primero (fase más escasa)
  const mainEntries: AssembledEntry[] = []

  if (level >= 2 && mechanicalVector !== null) {
    if (
      impactBudgetRef.remainingSec !== null &&
      impactBudgetRef.remainingSec < MIN_CALIBRATED_BLOCK_SEC
    ) {
      adaptationsSummary.push(
        `Slot elástico inicial omitido por progresión asimétrica de impactos (+10–15 % máx. semanal: ${calibration.impact_budget.current_7d_impact_sec} s / ${calibration.impact_budget.weekly_impact_ceiling_sec ?? 0} s cubiertos en los últimos 7 días).`,
      )
    } else if (isElasticLowerBodyFresh(input.check_in.zones_status)) {
      const elasticScoreCtx: ScoreContext = {
        phase: 'main_event',
        level,
        slotIndex: 0,
        utcDay,
        lastActiveExerciseIds,
        recent2And3ExerciseIds,
        zoneResidualLoad: rhythm.cumulative_fatigue.zone_residual_load,
        mainEventLoadedZones,
        orangeZonesSet,
      }
      const elasticCandidates: Array<{
        ex: Exercise
        safety: ExerciseSafetyCheck
      }> = []
      for (const ex of equipmentPool) {
        if (
          !usedExerciseIds.has(ex.id) &&
          ex.allowed_phases.includes('main_event') &&
          ex.allowed_levels.includes(level) &&
          ex.stopping_criterion === 'elastic_freshness'
        ) {
          const safety = evaluateExerciseSafety(ex, trafficLight, level)
          if (safety.allowed) {
            elasticCandidates.push({ ex, safety })
          }
        }
      }

      if (elasticCandidates.length > 0) {
        elasticCandidates.sort((a, b) =>
          compareCandidates(a.ex, b.ex, elasticScoreCtx),
        )
        const chosen = elasticCandidates[0]
        const entry = buildBlockAndTrace({
          exercise: chosen.ex,
          phase: 'main_event',
          level,
          slotLabel: 'Frescura Elástica (Inicio)',
          selectionSource: 'direct_slot',
          safety: chosen.safety,
          triggeredByZones: [],
          calibration,
          impactBudgetRef,
        })
        mainEntries.push(entry)
        usedExerciseIds.add(chosen.ex.id)
      } else {
        adaptationsSummary.push(
          'Slot elástico inicial omitido: ninguna opción elástica resulta segura con el semáforo corporal y equipamiento actuales.',
        )
      }
    } else {
      adaptationsSummary.push(
        'Slot elástico inicial omitido por precaución tendinosa (tren inferior con alguna zona fuera de Verde).',
      )
    }

    const vectorSlots = VECTOR_MAIN_SLOTS[mechanicalVector]
    vectorSlots.forEach((preferredPatterns, idx) => {
      const entry = resolveStandardSlot({
        phase: 'main_event',
        slotLabel: `Evento Principal ${idx + 1}`,
        slotIndex: idx + 1,
        preferredPatterns,
        pendingPhases: ['stalking_dns', 'feline_decompression'],
        currentPhaseCount: mainEntries.length,
      })
      if (entry) {
        mainEntries.push(entry)
        usedExerciseIds.add(entry.block.exercise_id)
      }
    })
  } else {
    LEVEL1_MAIN_SLOTS.forEach((slotDef, idx) => {
      const entry = resolveStandardSlot({
        phase: 'main_event',
        slotLabel: slotDef.slot_label,
        slotIndex: idx,
        preferredPatterns: slotDef.preferred_patterns,
        pendingPhases: ['stalking_dns', 'feline_decompression'],
        currentPhaseCount: mainEntries.length,
      })
      if (entry) {
        mainEntries.push(entry)
        usedExerciseIds.add(entry.block.exercise_id)
      }
    })
  }

  for (const entry of mainEntries) {
    const exercise = catalogById.get(entry.block.exercise_id)
    if (!exercise) {
      continue
    }
    for (const zone of BODY_ZONES) {
      if (exercise.involved_zones[zone] >= 2) {
        mainEventLoadedZones.add(zone)
      }
    }
  }

  // 2. Ensamblar stalking_dns segundo
  const stalkingEntries: AssembledEntry[] = []
  STALKING_SLOTS_BY_LEVEL[level].forEach((slotDef, idx) => {
    const entry = resolveStandardSlot({
      phase: 'stalking_dns',
      slotLabel: slotDef.slot_label,
      slotIndex: idx,
      preferredPatterns: slotDef.preferred_patterns,
      pendingPhases: ['feline_decompression'],
      currentPhaseCount: stalkingEntries.length,
    })
    if (entry) {
      stalkingEntries.push(entry)
      usedExerciseIds.add(entry.block.exercise_id)
    }
  })

  // 3. Ensamblar feline_decompression tercero
  const decompressionEntries: AssembledEntry[] = []
  DECOMPRESSION_SLOTS.forEach((slotDef, idx) => {
    const entry = resolveStandardSlot({
      phase: 'feline_decompression',
      slotLabel: slotDef.slot_label,
      slotIndex: idx,
      preferredPatterns: slotDef.preferred_patterns,
      pendingPhases: [],
      currentPhaseCount: decompressionEntries.length,
    })
    if (entry) {
      decompressionEntries.push(entry)
      usedExerciseIds.add(entry.block.exercise_id)
    }
  })

  const missingPhases: SessionPhase[] = []
  if (stalkingEntries.length === 0) missingPhases.push('stalking_dns')
  if (mainEntries.length === 0) missingPhases.push('main_event')
  if (decompressionEntries.length === 0) {
    missingPhases.push('feline_decompression')
  }

  if (missingPhases.length > 0) {
    return {
      complete: false,
      mechanicalVector,
      blocks: [],
      traces: [],
      estimatedDurationSec: 0,
      adaptationsSummary,
      missingPhases,
    }
  }

  // 4. Garantía de Flushing en Naranja (status === 2) mediante greedy set cover
  if (trafficLight.orange_zones.length > 0) {
    const uncoveredOrange = new Set<BodyZone>(trafficLight.orange_zones)

    for (const entry of [...stalkingEntries, ...decompressionEntries]) {
      const ex = catalogById.get(entry.block.exercise_id)
      if (!ex) {
        continue
      }
      const coveredHere: BodyZone[] = []
      for (const zone of uncoveredOrange) {
        if (ex.involved_zones[zone] === 1) {
          coveredHere.push(zone)
        }
      }
      if (coveredHere.length > 0) {
        for (const zone of coveredHere) {
          uncoveredOrange.delete(zone)
        }
        entry.block.adaptation_note = mergeAdaptationNote(
          entry.block.adaptation_note,
          `Flushing suave cubierto para ${formatZoneList(coveredHere)} (Naranja).`,
        )
      }
    }

    let insertedFlushing = 0
    while (
      uncoveredOrange.size > 0 &&
      insertedFlushing < MAX_ORANGE_FLUSHING_BLOCKS
    ) {
      interface FlushingCandidate {
        phase: 'feline_decompression' | 'stalking_dns'
        exercise: Exercise
        safety: ExerciseSafetyCheck
        coveredZones: BodyZone[]
        score: number
      }

      const candidates: FlushingCandidate[] = []
      const phasesToCheck: ReadonlyArray<'feline_decompression' | 'stalking_dns'> = [
        'feline_decompression',
        'stalking_dns',
      ]

      for (const candidatePhase of phasesToCheck) {
        const slotIndex =
          candidatePhase === 'feline_decompression'
            ? decompressionEntries.length
            : stalkingEntries.length
        const scoreCtx: ScoreContext = {
          phase: candidatePhase,
          level,
          slotIndex,
          utcDay,
          lastActiveExerciseIds,
          recent2And3ExerciseIds,
          zoneResidualLoad: rhythm.cumulative_fatigue.zone_residual_load,
          mainEventLoadedZones,
          orangeZonesSet,
        }

        for (const ex of equipmentPool) {
          if (
            usedExerciseIds.has(ex.id) ||
            !ex.allowed_phases.includes(candidatePhase) ||
            !ex.allowed_levels.some((allowed) => allowed <= level) ||
            ex.stopping_criterion === 'elastic_freshness'
          ) {
            continue
          }
          const coveredZones = [...uncoveredOrange].filter(
            (zone) => ex.involved_zones[zone] === 1,
          )
          if (coveredZones.length === 0) {
            continue
          }
          const safety = evaluateExerciseSafety(ex, trafficLight, level)
          if (!safety.allowed) {
            continue
          }
          candidates.push({
            phase: candidatePhase,
            exercise: ex,
            safety,
            coveredZones,
            score: scoreCandidate(ex, scoreCtx),
          })
        }
      }

      if (candidates.length === 0) {
        break
      }

      candidates.sort((a, b) => {
        const coverDiff = b.coveredZones.length - a.coveredZones.length
        if (coverDiff !== 0) {
          return coverDiff
        }
        if (a.phase !== b.phase) {
          return a.phase === 'feline_decompression' ? -1 : 1
        }
        const scoreDiff = b.score - a.score
        if (scoreDiff !== 0) {
          return scoreDiff
        }
        return a.exercise.id.localeCompare(b.exercise.id)
      })

      const best = candidates[0]
      const note = `Flushing Naranja añadido para ${formatZoneList(best.coveredZones)}.`
      const flushingBase = computeAdjustedDurationSec(
        best.exercise,
        level,
        best.phase,
        best.safety,
      )
      const flushingCalibrated = applyProgressiveCalibrationToDuration({
        exercise: best.exercise,
        level,
        phase: best.phase,
        safety: best.safety,
        baseDurationSec: flushingBase,
        calibration,
        remainingImpactBudgetSec: impactBudgetRef.remainingSec,
      })
      const entry: AssembledEntry = {
        block: {
          phase: best.phase,
          exercise_id: best.exercise.id,
          planned_duration_sec: flushingCalibrated.duration_sec,
          stopping_criterion: best.exercise.stopping_criterion,
          adaptation_note: note,
        },
        trace: {
          phase: best.phase,
          slot_label: 'Flushing Naranja',
          exercise_id: best.exercise.id,
          selection_source: 'orange_flushing',
          triggered_by_zones: [...best.coveredZones],
          reason: note,
        },
      }

      if (best.phase === 'feline_decompression') {
        decompressionEntries.push(entry)
      } else {
        stalkingEntries.push(entry)
      }
      usedExerciseIds.add(best.exercise.id)
      for (const zone of best.coveredZones) {
        uncoveredOrange.delete(zone)
      }
      insertedFlushing += 1
      adaptationsSummary.push(
        `Flushing suave añadido (${best.exercise.name}) para ${formatZoneList(best.coveredZones)} en Naranja.`,
      )
    }

    if (uncoveredOrange.size > 0) {
      adaptationsSummary.push(
        `Sin candidato seguro de flushing para ${formatZoneList([...uncoveredOrange])} en Naranja debido a las restricciones activas de Rojo/equipamiento.`,
      )
    }
  }

  // 5. Movilidad extra +60 s en Amarillo (status === 1) en Nivel 3
  if (level === 3 && trafficLight.yellow_zones.length > 0) {
    let extraYellowSec = 0
    const yellowBoostedBlockIds = new Set<string>()

    for (const zone of trafficLight.yellow_zones) {
      if (extraYellowSec + 60 > MAX_YELLOW_L3_EXTRA_SEC) {
        break
      }

      const existingMobility = [...stalkingEntries, ...decompressionEntries].find(
        (entry) => {
          if (yellowBoostedBlockIds.has(entry.block.exercise_id)) {
            return false
          }
          const ex = catalogById.get(entry.block.exercise_id)
          return (
            ex !== undefined &&
            ex.primary_pattern === 'mobility' &&
            ex.involved_zones[zone] === 1
          )
        },
      )

      if (existingMobility) {
        existingMobility.block.planned_duration_sec += 60
        yellowBoostedBlockIds.add(existingMobility.block.exercise_id)
        extraYellowSec += 60
        const note = `+60 s movilidad suave por ${BODY_ZONE_LABELS[zone]} en Amarillo (Nivel 3).`
        existingMobility.block.adaptation_note = mergeAdaptationNote(
          existingMobility.block.adaptation_note,
          note,
        )
        adaptationsSummary.push(
          `+60 s de movilidad suave en ${BODY_ZONE_LABELS[zone]} (Amarillo en Nivel 3).`,
        )
        continue
      }

      interface YellowCandidate {
        phase: 'feline_decompression' | 'stalking_dns'
        exercise: Exercise
        score: number
      }

      const yellowCandidates: YellowCandidate[] = []
      const phasesToCheck: ReadonlyArray<'feline_decompression' | 'stalking_dns'> = [
        'feline_decompression',
        'stalking_dns',
      ]

      for (const candidatePhase of phasesToCheck) {
        const slotIndex =
          candidatePhase === 'feline_decompression'
            ? decompressionEntries.length
            : stalkingEntries.length
        const scoreCtx: ScoreContext = {
          phase: candidatePhase,
          level: 3,
          slotIndex,
          utcDay,
          lastActiveExerciseIds,
          recent2And3ExerciseIds,
          zoneResidualLoad: rhythm.cumulative_fatigue.zone_residual_load,
          mainEventLoadedZones,
          orangeZonesSet,
        }

        for (const ex of equipmentPool) {
          if (
            usedExerciseIds.has(ex.id) ||
            ex.primary_pattern !== 'mobility' ||
            ex.involved_zones[zone] !== 1 ||
            !ex.allowed_phases.includes(candidatePhase) ||
            !ex.allowed_levels.some((allowed) => allowed <= 3) ||
            ex.stopping_criterion === 'elastic_freshness'
          ) {
            continue
          }
          const safety = evaluateExerciseSafety(ex, trafficLight, 3)
          if (!safety.allowed) {
            continue
          }
          yellowCandidates.push({
            phase: candidatePhase,
            exercise: ex,
            score: scoreCandidate(ex, scoreCtx),
          })
        }
      }

      if (yellowCandidates.length > 0) {
        yellowCandidates.sort((a, b) => {
          if (a.phase !== b.phase) {
            return a.phase === 'feline_decompression' ? -1 : 1
          }
          const scoreDiff = b.score - a.score
          if (scoreDiff !== 0) {
            return scoreDiff
          }
          return a.exercise.id.localeCompare(b.exercise.id)
        })

        const best = yellowCandidates[0]
        const note = `Bloque de 60 s de movilidad suave por ${BODY_ZONE_LABELS[zone]} en Amarillo (Nivel 3).`
        const entry: AssembledEntry = {
          block: {
            phase: best.phase,
            exercise_id: best.exercise.id,
            planned_duration_sec: 60,
            stopping_criterion: best.exercise.stopping_criterion,
            adaptation_note: note,
          },
          trace: {
            phase: best.phase,
            slot_label: 'Movilidad Amarillo N3',
            exercise_id: best.exercise.id,
            selection_source: 'yellow_l3_mobility',
            triggered_by_zones: [zone],
            reason: note,
          },
        }
        if (best.phase === 'feline_decompression') {
          decompressionEntries.push(entry)
        } else {
          stalkingEntries.push(entry)
        }
        usedExerciseIds.add(best.exercise.id)
        yellowBoostedBlockIds.add(best.exercise.id)
        extraYellowSec += 60
        adaptationsSummary.push(
          `Bloque extra de 60 s (${best.exercise.name}) por ${BODY_ZONE_LABELS[zone]} en Amarillo (Nivel 3).`,
        )
      } else {
        adaptationsSummary.push(
          `Sin bloque adicional de movilidad suave disponible para ${BODY_ZONE_LABELS[zone]} en Amarillo (Nivel 3).`,
        )
      }
    }
  }

  if (
    calibration.status === 'retest_active' ||
    calibration.status === 'progressing' ||
    calibration.status === 'deloading'
  ) {
    adaptationsSummary.push(calibration.explanation)
  }
  if (impactBudgetRef.cappedAny) {
    adaptationsSummary.push(
      `Tope de progresión asimétrica aplicado: volumen de impactos acotado al límite semanal (+15 % máx. tendinoso).`,
    )
  }

  // Orden biológico estricto: stalking_dns -> main_event -> feline_decompression
  const orderedEntries = [
    ...stalkingEntries,
    ...mainEntries,
    ...decompressionEntries,
  ]
  const blocks = orderedEntries.map((entry) => entry.block)
  const traces = orderedEntries.map((entry) => entry.trace)
  const estimatedDurationSec = blocks.reduce(
    (sum, block) => sum + block.planned_duration_sec,
    0,
  )

  return {
    complete: true,
    mechanicalVector,
    blocks,
    traces,
    estimatedDurationSec,
    adaptationsSummary,
    missingPhases: [],
  }
}

export function generateDailySession(
  input: SessionGenerationInput,
): GeneratedSessionPlan {
  const utcDay = toUtcCalendarDay(input.now_iso)
  const nowMs = Date.parse(input.now_iso)

  // Paso 1 inmutable (Regla Biológica #7): filtrar primero por equipamiento y cuerpo completo
  const normalizedEquipment = normalizeAvailableEquipment(
    input.available_equipment,
  )
  const equipmentPool = input.catalog.filter(
    (exercise) =>
      exercise.is_whole_body &&
      isExerciseAvailableForEquipment(exercise, normalizedEquipment),
  )
  const equipmentPoolById = new Map<string, Exercise>(
    equipmentPool.map((exercise) => [exercise.id, exercise]),
  )
  const catalogById = new Map<string, Exercise>(
    input.catalog.map((exercise) => [exercise.id, exercise]),
  )

  const trafficLight = summarizeTrafficLight(input.check_in.zones_status)
  const rhythm = evaluateBiologicalRhythm({
    check_in: input.check_in,
    recent_sessions: input.recent_sessions,
    catalog: input.catalog,
    now_iso: input.now_iso,
    time_zone: input.time_zone,
  })

  const checkInsForCalibration: BodyCheckIn[] = [input.check_in]
  if (input.recent_check_ins) {
    const seenCheckInIds = new Set<string>([input.check_in.id])
    for (const ci of input.recent_check_ins) {
      if (!seenCheckInIds.has(ci.id)) {
        seenCheckInIds.add(ci.id)
        checkInsForCalibration.push(ci)
      }
    }
  }

  const calibration = evaluateProgressiveCalibration({
    recent_sessions: input.recent_sessions,
    recent_check_ins: checkInsForCalibration,
    catalog: input.catalog,
    now_iso: input.now_iso,
    baseline_config: input.calibration_baseline ?? null,
    cumulative_fatigue_score: rhythm.cumulative_fatigue.score,
    ...(input.fitness_tests !== undefined
      ? { fitness_tests: input.fitness_tests }
      : {}),
  })

  const requestedLevel = input.requested_level ?? rhythm.recommended_level
  const targetLevel = Math.min(
    requestedLevel,
    rhythm.max_allowed_level,
  ) as TrainingLevel

  const baseAdaptations: string[] = []
  if (
    input.requested_level !== undefined &&
    input.requested_level > rhythm.max_allowed_level
  ) {
    baseAdaptations.push(
      `Nivel solicitado (${input.requested_level}) limitado a Nivel ${rhythm.max_allowed_level} por el motor de ritmo biológico.`,
    )
  }

  if (targetLevel === 0) {
    return buildHibernationPlan({
      input,
      rhythm,
      trafficLight,
      normalizedEquipment,
      catalogById,
      adaptationsSummary: baseAdaptations,
      guidanceMessage: rhythm.biological_reason,
      calibration,
    })
  }

  const recentActiveSessions = getSortedValidActiveSessions(
    input.recent_sessions,
    nowMs,
    1,
  )
  const lastActiveExerciseIds = new Set<string>(
    recentActiveSessions[0]?.blocks.map((b) => b.exercise_id) ?? [],
  )
  const recent2And3ExerciseIds = new Set<string>([
    ...(recentActiveSessions[1]?.blocks.map((b) => b.exercise_id) ?? []),
    ...(recentActiveSessions[2]?.blocks.map((b) => b.exercise_id) ?? []),
  ])

  const firstAttempt = assembleActiveSession({
    level: targetLevel,
    input,
    rhythm,
    trafficLight,
    calibration,
    equipmentPool,
    equipmentPoolById,
    catalogById,
    utcDay,
    lastActiveExerciseIds,
    recent2And3ExerciseIds,
  })

  if (firstAttempt.complete) {
    return {
      generated_at: input.now_iso,
      check_in_id: input.check_in.id,
      recommended_level: rhythm.recommended_level,
      effective_level: targetLevel,
      mechanical_vector: firstAttempt.mechanicalVector,
      rhythm,
      traffic_light: trafficLight,
      available_equipment: normalizedEquipment,
      blocks: firstAttempt.blocks,
      estimated_duration_sec: firstAttempt.estimatedDurationSec,
      traces: firstAttempt.traces,
      adaptations_summary: [
        ...baseAdaptations,
        ...firstAttempt.adaptationsSummary,
      ],
      calibration,
      hibernation_guidance: null,
    }
  }

  // Reintento automático a Nivel 1 si targetLevel > 1 dejó alguna fase vacía
  if (targetLevel > 1) {
    const level1Retry = assembleActiveSession({
      level: 1,
      input,
      rhythm,
      trafficLight,
      calibration,
      equipmentPool,
      equipmentPoolById,
      catalogById,
      utcDay,
      lastActiveExerciseIds,
      recent2And3ExerciseIds,
    })

    if (level1Retry.complete) {
      return {
        generated_at: input.now_iso,
        check_in_id: input.check_in.id,
        recommended_level: rhythm.recommended_level,
        effective_level: 1,
        mechanical_vector: null,
        rhythm,
        traffic_light: trafficLight,
        available_equipment: normalizedEquipment,
        blocks: level1Retry.blocks,
        estimated_duration_sec: level1Retry.estimatedDurationSec,
        traces: level1Retry.traces,
        adaptations_summary: [
          ...baseAdaptations,
          `Sesión degradada automáticamente de Nivel ${targetLevel} a Nivel 1 para completar las 3 fases sin cargar zonas restringidas.`,
          ...level1Retry.adaptationsSummary,
        ],
        calibration,
        hibernation_guidance: null,
      }
    }
  }

  // Degradación segura a Nivel 0 (Hibernación) si incluso en Nivel 1 falta cobertura en alguna fase
  const redText =
    trafficLight.red_zones.length > 0
      ? ` con bloqueo Rojo en ${formatZoneList(trafficLight.red_zones)}`
      : ''
  const safetyMessage = `Hibernación de seguridad (Nivel 0): no existen ejercicios seguros con impacto cero para completar las 3 fases obligatorias${redText} con el equipamiento actual. Prioriza descanso total y respiración sin carga.`

  return buildHibernationPlan({
    input,
    rhythm,
    trafficLight,
    normalizedEquipment,
    catalogById,
    adaptationsSummary: [...baseAdaptations, safetyMessage],
    guidanceMessage: safetyMessage,
    calibration,
  })
}
