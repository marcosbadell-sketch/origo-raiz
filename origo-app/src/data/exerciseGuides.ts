import { BASE_CONTROLOGY_MOBILITY_EXECUTION_GUIDES } from './guides/baseContrologyMobilityGuides'
import { BASE_CORE_EXECUTION_GUIDES } from './guides/baseCoreGuides'
import { BASE_EQUIPMENT_FLOW_EXECUTION_GUIDES } from './guides/baseEquipmentFlowGuides'
import { EXPANSION_MOBILITY_EXECUTION_GUIDES } from './guides/expansionMobilityGuides'
import { EXPANSION_SAFETY_EQUIPMENT_EXECUTION_GUIDES } from './guides/expansionSafetyAndEquipmentGuides'
import type { ExerciseExecutionGuide } from './guides/types'

export {
  CALIBRATION_BATCH_EXERCISE_IDS,
  MAX_EXECUTION_GUIDE_MISTAKES,
  MAX_EXECUTION_GUIDE_STEPS,
  MAX_STEP_SUMMARY_LENGTH,
  MIN_EXECUTION_GUIDE_MISTAKES,
  MIN_EXECUTION_GUIDE_STEPS,
  type ExerciseCommonMistake,
  type ExerciseExecutionGuide,
} from './guides/types'

/**
 * Registro central de guías técnicas paso a paso de alta precisión (Plan Maestro v1.1 — Fase 1).
 * Cubre 113/113 ejercicios del catálogo congelado en el mismo orden modular que `src/data/exercises.ts`:
 * - baseCoreGuides.ts (30)
 * - baseEquipmentFlowGuides.ts (20)
 * - baseContrologyMobilityGuides.ts (20)
 * - expansionMobilityGuides.ts (18)
 * - expansionSafetyAndEquipmentGuides.ts (25)
 */
export const EXERCISE_EXECUTION_GUIDES: readonly ExerciseExecutionGuide[] = [
  ...BASE_CORE_EXECUTION_GUIDES,
  ...BASE_EQUIPMENT_FLOW_EXECUTION_GUIDES,
  ...BASE_CONTROLOGY_MOBILITY_EXECUTION_GUIDES,
  ...EXPANSION_MOBILITY_EXECUTION_GUIDES,
  ...EXPANSION_SAFETY_EQUIPMENT_EXECUTION_GUIDES,
] as const

const EXERCISE_EXECUTION_GUIDES_MAP: ReadonlyMap<string, ExerciseExecutionGuide> =
  new Map(
    EXERCISE_EXECUTION_GUIDES.map((guide) => [guide.exercise_id, guide]),
  )

export function getExerciseExecutionGuide(
  exerciseId: string,
): ExerciseExecutionGuide | undefined {
  return EXERCISE_EXECUTION_GUIDES_MAP.get(exerciseId)
}

export function hasDetailedExecutionGuide(exerciseId: string): boolean {
  return EXERCISE_EXECUTION_GUIDES_MAP.has(exerciseId)
}
