import type { Exercise } from '../types/domain'
import { BASE_CONTROLOGY_MOBILITY_EXERCISES } from './catalog/baseContrologyMobility'
import { BASE_CORE_EXERCISES } from './catalog/baseCore'
import { BASE_EQUIPMENT_FLOW_EXERCISES } from './catalog/baseEquipmentFlow'
import { EXPANSION_MOBILITY_EXERCISES } from './catalog/expansionMobility'
import { EXPANSION_SAFETY_EQUIPMENT_EXERCISES } from './catalog/expansionSafetyAndEquipment'

/**
 * Catálogo Ancestral completo de ORIGO (RAÍZ) — PRD v1.4 + Sección 4.10.
 * 70 ejercicios base + 43 ejercicios de expansión autónoma = 113 ejercicios globales.
 */
export const EXERCISES: readonly Exercise[] = [
  ...BASE_CORE_EXERCISES,
  ...BASE_EQUIPMENT_FLOW_EXERCISES,
  ...BASE_CONTROLOGY_MOBILITY_EXERCISES,
  ...EXPANSION_MOBILITY_EXERCISES,
  ...EXPANSION_SAFETY_EQUIPMENT_EXERCISES,
] as const

const EXERCISES_MAP: ReadonlyMap<string, Exercise> = new Map(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
)

export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISES_MAP.get(id)
}

/**
 * Predicado canónico de cuota de flexibilidad activa, movilidad estructural
 * y descompresión felina (PRD v1.4, Sección 4.10).
 */
export function isFlexibilityOrMobilityExercise(exercise: Exercise): boolean {
  return (
    exercise.origin === 'feline_stretch' ||
    exercise.origin === 'contrology_spine' ||
    exercise.primary_pattern === 'mobility'
  )
}
