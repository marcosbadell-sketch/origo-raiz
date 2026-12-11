import { isExerciseAvailableForEquipment } from '../engine/equipmentFilter'
import type {
  EquipmentType,
  Exercise,
  ExerciseOrigin,
  MovementPattern,
} from '../types/domain'

export interface ExerciseFilterState {
  query: string
  origin: ExerciseOrigin | 'all'
  pattern: MovementPattern | 'all'
  equipment: EquipmentType | 'all'
  onlyActiveProfile: boolean
}

export const INITIAL_EXERCISE_FILTER_STATE: ExerciseFilterState = {
  query: '',
  origin: 'all',
  pattern: 'all',
  equipment: 'all',
  onlyActiveProfile: false,
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

export function buildExerciseSearchIndex(
  exercises: readonly Exercise[],
): ReadonlyMap<string, string> {
  const index = new Map<string, string>()
  for (const exercise of exercises) {
    const haystack = [
      exercise.name,
      exercise.global_purpose ?? '',
      exercise.freeletics_term ?? '',
      ...exercise.steps,
    ].join(' ')
    index.set(exercise.id, normalizeSearchText(haystack))
  }
  return index
}

export function filterExercises(
  exercises: readonly Exercise[],
  state: ExerciseFilterState,
  activeEquipment?: readonly EquipmentType[],
  searchIndex?: ReadonlyMap<string, string>,
): Exercise[] {
  const effectiveEquipment: readonly EquipmentType[] = activeEquipment ?? ['none']
  const normalizedQuery = normalizeSearchText(state.query)
  const tokens = normalizedQuery.length > 0 ? normalizedQuery.split(/\s+/) : []

  return exercises.filter((exercise) => {
    if (
      state.onlyActiveProfile &&
      !isExerciseAvailableForEquipment(exercise, effectiveEquipment)
    ) {
      return false
    }

    if (state.origin !== 'all' && exercise.origin !== state.origin) {
      return false
    }

    if (state.pattern !== 'all' && exercise.primary_pattern !== state.pattern) {
      return false
    }

    if (
      state.equipment !== 'all' &&
      !exercise.required_equipment.includes(state.equipment) &&
      !exercise.optional_equipment.includes(state.equipment)
    ) {
      return false
    }

    if (tokens.length > 0) {
      const searchable =
        searchIndex?.get(exercise.id) ??
        normalizeSearchText(
          [
            exercise.name,
            exercise.global_purpose ?? '',
            exercise.freeletics_term ?? '',
            ...exercise.steps,
          ].join(' '),
        )

      if (!tokens.every((token) => searchable.includes(token))) {
        return false
      }
    }

    return true
  })
}
