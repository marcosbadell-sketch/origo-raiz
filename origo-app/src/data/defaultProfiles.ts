import {
  EQUIPMENT_TYPES,
  type EquipmentType,
  type UserEquipmentProfile,
} from '../types/domain'

const VALID_EQUIPMENT_SET: ReadonlySet<string> = new Set(EQUIPMENT_TYPES)

/**
 * Perfiles de equipamiento base del PRD v1.4 (Sección 4.6) en orden canónico.
 * Parque arranca como perfil activo por defecto.
 */
export const DEFAULT_EQUIPMENT_PROFILES: readonly UserEquipmentProfile[] = [
  {
    id: 'profile-parque',
    name: 'Parque',
    available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
    is_default: true,
  },
  {
    id: 'profile-casa',
    name: 'Casa',
    available_equipment: ['none', 'training_mat', 'wooden_staff', 'parallettes'],
    is_default: false,
  },
  {
    id: 'profile-equipado',
    name: 'Espacio Equipado',
    available_equipment: [...EQUIPMENT_TYPES],
    is_default: false,
  },
  {
    id: 'profile-viaje',
    name: 'Viaje',
    available_equipment: ['none', 'hill_or_stairs'],
    is_default: false,
  },
] as const

/**
 * Garantiza el invariante OQ3: todo perfil incluye 'none' en primera posición
 * y solo contiene valores válidos sin duplicados de EQUIPMENT_TYPES.
 */
export function normalizeAvailableEquipment(
  equipment: readonly EquipmentType[],
): EquipmentType[] {
  const seen = new Set<EquipmentType>(['none'])
  const normalized: EquipmentType[] = ['none']

  for (const item of equipment) {
    if (VALID_EQUIPMENT_SET.has(item) && !seen.has(item)) {
      seen.add(item)
      normalized.push(item)
    }
  }

  return normalized
}

export function cloneDefaultEquipmentProfiles(): UserEquipmentProfile[] {
  return DEFAULT_EQUIPMENT_PROFILES.map((profile) => ({
    ...profile,
    available_equipment: normalizeAvailableEquipment(profile.available_equipment),
  }))
}
