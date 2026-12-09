import type { EquipmentType, Exercise } from '../types/domain'

/**
 * Regla Biológica #7 (PRD v1.4, Sección 3.7):
 * Verifica que todo equipamiento requerido por un ejercicio esté disponible
 * en el inventario activo del usuario antes de aplicar el semáforo de lesiones.
 * Reutilizable por la Biblioteca (Etapa 1) y por workoutGenerator (Etapa 2).
 */
export function isExerciseAvailableForEquipment(
  exercise: Pick<Exercise, 'required_equipment'>,
  availableEquipment: readonly EquipmentType[],
): boolean {
  return exercise.required_equipment.every((required) =>
    availableEquipment.includes(required),
  )
}
