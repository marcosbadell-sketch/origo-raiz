import {
  BODY_ZONES,
  EQUIPMENT_TYPES,
  POST_SESSION_FEELINGS,
  SESSION_PHASES,
  STOPPING_CRITERIA,
  TRAINING_LEVELS,
  ZONE_STATUSES,
  type BodyCheckIn,
  type BodyZone,
  type BodyZoneStatusMap,
  type EquipmentType,
  type PostSessionFeeling,
  type RatingScale1To5,
  type RpeScale,
  type SessionPhase,
  type StoppingCriterion,
  type TrainingLevel,
  type UserEquipmentProfile,
  type WorkoutBlock,
  type WorkoutSessionLog,
  type ZoneStatus,
} from '../types/domain'
import { normalizeAvailableEquipment } from '../data/defaultProfiles'

export const BACKUP_APP_NAME = 'ORIGO (RAÍZ)' as const
export const BACKUP_SCHEMA_VERSION = 1 as const
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024
export const MAX_BACKUP_TOTAL_RECORDS = 50_000
export const MAX_PROFILE_NAME_LENGTH = 60

export type BackupImportMode = 'replace' | 'merge'

export interface OrigoBackupData {
  equipmentProfiles: UserEquipmentProfile[]
  bodyCheckIns: BodyCheckIn[]
  workoutSessions: WorkoutSessionLog[]
}

export interface OrigoBackupPayload {
  app: typeof BACKUP_APP_NAME
  schema_version: typeof BACKUP_SCHEMA_VERSION
  exported_at: string
  data: OrigoBackupData
}

export type BackupValidationResult =
  | { ok: true; payload: OrigoBackupPayload }
  | { ok: false; errors: string[] }

const EQUIPMENT_SET: ReadonlySet<string> = new Set(EQUIPMENT_TYPES)
const BODY_ZONE_SET: ReadonlySet<string> = new Set(BODY_ZONES)
const ZONE_STATUS_SET: ReadonlySet<number> = new Set(ZONE_STATUSES)
const TRAINING_LEVEL_SET: ReadonlySet<number> = new Set(TRAINING_LEVELS)
const SESSION_PHASE_SET: ReadonlySet<string> = new Set(SESSION_PHASES)
const STOPPING_CRITERION_SET: ReadonlySet<string> = new Set(STOPPING_CRITERIA)
const POST_FEELING_SET: ReadonlySet<string> = new Set(POST_SESSION_FEELINGS)
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
])

const STRICT_ISO_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function hasForbiddenKeys(obj: Record<string, unknown>): boolean {
  return Object.keys(obj).some((key) => FORBIDDEN_KEYS.has(key))
}

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  )
}

export function isStrictIsoDateString(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }
  const match = STRICT_ISO_REGEX.exec(value)
  if (!match) {
    return false
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }
  const calendarCheck = new Date(Date.UTC(year, month - 1, day))
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return false
  }
  if (match[4] !== undefined) {
    const hour = Number(match[4])
    const minute = Number(match[5])
    const second = Number(match[6])
    if (hour > 23 || minute > 59 || second > 59) {
      return false
    }
  }
  return !Number.isNaN(Date.parse(value))
}

export function createBackupPayload(
  data: OrigoBackupData,
  exportedAt = new Date().toISOString(),
): OrigoBackupPayload {
  return {
    app: BACKUP_APP_NAME,
    schema_version: BACKUP_SCHEMA_VERSION,
    exported_at: exportedAt,
    data: {
      equipmentProfiles: data.equipmentProfiles.map((profile) => ({
        id: profile.id,
        name: profile.name,
        available_equipment: normalizeAvailableEquipment(profile.available_equipment),
        is_default: profile.is_default,
      })),
      bodyCheckIns: data.bodyCheckIns.map((checkIn) => ({
        id: checkIn.id,
        date: checkIn.date,
        sleep_quality: checkIn.sleep_quality,
        perceived_energy: checkIn.perceived_energy,
        zones_status: { ...checkIn.zones_status },
        ...(checkIn.notes !== undefined ? { notes: checkIn.notes } : {}),
      })),
      workoutSessions: data.workoutSessions.map((session) => ({
        id: session.id,
        date: session.date,
        level_executed: session.level_executed,
        ...(session.check_in_id !== undefined
          ? { check_in_id: session.check_in_id }
          : {}),
        ...(session.equipment_profile_id !== undefined
          ? { equipment_profile_id: session.equipment_profile_id }
          : {}),
        blocks: session.blocks.map((block) => ({
          phase: block.phase,
          exercise_id: block.exercise_id,
          planned_duration_sec: block.planned_duration_sec,
          ...(block.actual_duration_sec !== undefined
            ? { actual_duration_sec: block.actual_duration_sec }
            : {}),
          stopping_criterion: block.stopping_criterion,
          ...(block.rpe !== undefined ? { rpe: block.rpe } : {}),
          ...(block.substituted_from_id !== undefined
            ? { substituted_from_id: block.substituted_from_id }
            : {}),
          ...(block.adaptation_note !== undefined
            ? { adaptation_note: block.adaptation_note }
            : {}),
          ...(block.completed !== undefined ? { completed: block.completed } : {}),
        })),
        completed_decompression: session.completed_decompression,
        post_session_feeling: session.post_session_feeling,
        ...(session.notes !== undefined ? { notes: session.notes } : {}),
      })),
    },
  }
}

export function serializeBackupPayload(payload: OrigoBackupPayload): string {
  return JSON.stringify(payload, null, 2)
}

function validateEquipmentProfiles(
  rawList: unknown,
  errors: string[],
): UserEquipmentProfile[] {
  if (!Array.isArray(rawList)) {
    errors.push('data.equipmentProfiles debe ser un array.')
    return []
  }

  const seenIds = new Set<string>()
  const result: UserEquipmentProfile[] = []

  rawList.forEach((entry, index) => {
    const prefix = `equipmentProfiles[${index}]`
    if (!isPlainObject(entry) || hasForbiddenKeys(entry)) {
      errors.push(`${prefix}: debe ser un objeto válido sin claves reservadas.`)
      return
    }

    const id = entry.id
    if (!isNonEmptyTrimmedString(id)) {
      errors.push(`${prefix}.id: debe ser un texto no vacío.`)
    } else if (seenIds.has(id.trim())) {
      errors.push(`${prefix}.id: identificador duplicado "${id.trim()}".`)
    }

    const rawName = entry.name
    const trimmedName = typeof rawName === 'string' ? rawName.trim() : ''
    if (
      typeof rawName !== 'string' ||
      trimmedName.length < 1 ||
      trimmedName.length > MAX_PROFILE_NAME_LENGTH
    ) {
      errors.push(
        `${prefix}.name: debe tener entre 1 y ${MAX_PROFILE_NAME_LENGTH} caracteres tras recortar espacios.`,
      )
    }

    if (typeof entry.is_default !== 'boolean') {
      errors.push(`${prefix}.is_default: debe ser booleano.`)
    }

    const validEquipment: EquipmentType[] = []
    if (!Array.isArray(entry.available_equipment)) {
      errors.push(`${prefix}.available_equipment: debe ser un array.`)
    } else {
      entry.available_equipment.forEach((eq, eqIdx) => {
        if (typeof eq !== 'string' || !EQUIPMENT_SET.has(eq)) {
          errors.push(
            `${prefix}.available_equipment[${eqIdx}]: equipamiento no válido "${String(eq)}".`,
          )
        } else {
          validEquipment.push(eq as EquipmentType)
        }
      })
    }

    if (
      isNonEmptyTrimmedString(id) &&
      !seenIds.has(id.trim()) &&
      trimmedName.length >= 1 &&
      trimmedName.length <= MAX_PROFILE_NAME_LENGTH &&
      typeof entry.is_default === 'boolean' &&
      Array.isArray(entry.available_equipment) &&
      validEquipment.length === entry.available_equipment.length
    ) {
      const cleanId = id.trim()
      seenIds.add(cleanId)
      result.push({
        id: cleanId,
        name: trimmedName,
        available_equipment: normalizeAvailableEquipment(validEquipment),
        is_default: entry.is_default,
      })
    }
  })

  return result
}

function validateBodyCheckIns(rawList: unknown, errors: string[]): BodyCheckIn[] {
  if (!Array.isArray(rawList)) {
    errors.push('data.bodyCheckIns debe ser un array.')
    return []
  }

  const seenIds = new Set<string>()
  const result: BodyCheckIn[] = []

  rawList.forEach((entry, index) => {
    const prefix = `bodyCheckIns[${index}]`
    if (!isPlainObject(entry) || hasForbiddenKeys(entry)) {
      errors.push(`${prefix}: debe ser un objeto válido sin claves reservadas.`)
      return
    }

    const initialErrors = errors.length
    const id = entry.id
    if (!isNonEmptyTrimmedString(id)) {
      errors.push(`${prefix}.id: debe ser un texto no vacío.`)
    } else if (seenIds.has(id.trim())) {
      errors.push(`${prefix}.id: identificador duplicado "${id.trim()}".`)
    }

    if (!isStrictIsoDateString(entry.date)) {
      errors.push(`${prefix}.date: debe ser una fecha ISO 8601 válida.`)
    }

    if (!isIntegerInRange(entry.sleep_quality, 1, 5)) {
      errors.push(`${prefix}.sleep_quality: debe ser un entero entre 1 y 5.`)
    }

    if (!isIntegerInRange(entry.perceived_energy, 1, 5)) {
      errors.push(`${prefix}.perceived_energy: debe ser un entero entre 1 y 5.`)
    }

    if (entry.notes !== undefined && typeof entry.notes !== 'string') {
      errors.push(`${prefix}.notes: debe ser una cadena de texto.`)
    }

    const cleanZones = {} as BodyZoneStatusMap
    if (!isPlainObject(entry.zones_status) || hasForbiddenKeys(entry.zones_status)) {
      errors.push(`${prefix}.zones_status: debe ser un mapa válido de 10 zonas.`)
    } else {
      const keys = Object.keys(entry.zones_status)
      for (const key of keys) {
        if (!BODY_ZONE_SET.has(key)) {
          errors.push(`${prefix}.zones_status: clave desconocida "${key}".`)
        }
      }
      for (const zone of BODY_ZONES) {
        if (!Object.prototype.hasOwnProperty.call(entry.zones_status, zone)) {
          errors.push(`${prefix}.zones_status: falta la zona obligatoria "${zone}".`)
        } else {
          const status = entry.zones_status[zone]
          if (typeof status !== 'number' || !ZONE_STATUS_SET.has(status)) {
            errors.push(
              `${prefix}.zones_status.${zone}: debe ser 0, 1, 2 o 3.`,
            )
          } else {
            cleanZones[zone as BodyZone] = status as ZoneStatus
          }
        }
      }
    }

    if (errors.length === initialErrors && isNonEmptyTrimmedString(id)) {
      const cleanId = id.trim()
      seenIds.add(cleanId)
      const cleanCheckIn: BodyCheckIn = {
        id: cleanId,
        date: entry.date as string,
        sleep_quality: entry.sleep_quality as RatingScale1To5,
        perceived_energy: entry.perceived_energy as RatingScale1To5,
        zones_status: cleanZones,
        ...(entry.notes !== undefined ? { notes: entry.notes as string } : {}),
      }
      result.push(cleanCheckIn)
    }
  })

  return result
}

function validateWorkoutBlock(
  entry: unknown,
  prefix: string,
  errors: string[],
): WorkoutBlock | null {
  if (!isPlainObject(entry) || hasForbiddenKeys(entry)) {
    errors.push(`${prefix}: debe ser un objeto válido sin claves reservadas.`)
    return null
  }

  const initialErrors = errors.length

  if (typeof entry.phase !== 'string' || !SESSION_PHASE_SET.has(entry.phase)) {
    errors.push(`${prefix}.phase: fase no válida.`)
  }

  if (!isNonEmptyTrimmedString(entry.exercise_id)) {
    errors.push(`${prefix}.exercise_id: debe ser un texto no vacío.`)
  }

  if (
    typeof entry.planned_duration_sec !== 'number' ||
    !Number.isFinite(entry.planned_duration_sec) ||
    entry.planned_duration_sec <= 0
  ) {
    errors.push(`${prefix}.planned_duration_sec: debe ser un número finito > 0.`)
  }

  if (
    entry.actual_duration_sec !== undefined &&
    (typeof entry.actual_duration_sec !== 'number' ||
      !Number.isFinite(entry.actual_duration_sec) ||
      entry.actual_duration_sec < 0)
  ) {
    errors.push(`${prefix}.actual_duration_sec: debe ser un número finito >= 0.`)
  }

  if (
    typeof entry.stopping_criterion !== 'string' ||
    !STOPPING_CRITERION_SET.has(entry.stopping_criterion)
  ) {
    errors.push(`${prefix}.stopping_criterion: criterio de parada no válido.`)
  }

  if (entry.rpe !== undefined && !isIntegerInRange(entry.rpe, 1, 10)) {
    errors.push(`${prefix}.rpe: debe ser un entero entre 1 y 10.`)
  }

  if (
    entry.substituted_from_id !== undefined &&
    !isNonEmptyTrimmedString(entry.substituted_from_id)
  ) {
    errors.push(`${prefix}.substituted_from_id: debe ser un texto no vacío.`)
  }

  if (
    entry.adaptation_note !== undefined &&
    typeof entry.adaptation_note !== 'string'
  ) {
    errors.push(`${prefix}.adaptation_note: debe ser una cadena de texto.`)
  }

  if (entry.completed !== undefined && typeof entry.completed !== 'boolean') {
    errors.push(`${prefix}.completed: debe ser booleano.`)
  }

  if (errors.length !== initialErrors) {
    return null
  }

  return {
    phase: entry.phase as SessionPhase,
    exercise_id: (entry.exercise_id as string).trim(),
    planned_duration_sec: entry.planned_duration_sec as number,
    ...(entry.actual_duration_sec !== undefined
      ? { actual_duration_sec: entry.actual_duration_sec as number }
      : {}),
    stopping_criterion: entry.stopping_criterion as StoppingCriterion,
    ...(entry.rpe !== undefined ? { rpe: entry.rpe as RpeScale } : {}),
    ...(entry.substituted_from_id !== undefined
      ? { substituted_from_id: (entry.substituted_from_id as string).trim() }
      : {}),
    ...(entry.adaptation_note !== undefined
      ? { adaptation_note: entry.adaptation_note as string }
      : {}),
    ...(entry.completed !== undefined
      ? { completed: entry.completed as boolean }
      : {}),
  }
}

function validateWorkoutSessions(
  rawList: unknown,
  errors: string[],
): WorkoutSessionLog[] {
  if (!Array.isArray(rawList)) {
    errors.push('data.workoutSessions debe ser un array.')
    return []
  }

  const seenIds = new Set<string>()
  const result: WorkoutSessionLog[] = []

  rawList.forEach((entry, index) => {
    const prefix = `workoutSessions[${index}]`
    if (!isPlainObject(entry) || hasForbiddenKeys(entry)) {
      errors.push(`${prefix}: debe ser un objeto válido sin claves reservadas.`)
      return
    }

    const initialErrors = errors.length
    const id = entry.id
    if (!isNonEmptyTrimmedString(id)) {
      errors.push(`${prefix}.id: debe ser un texto no vacío.`)
    } else if (seenIds.has(id.trim())) {
      errors.push(`${prefix}.id: identificador duplicado "${id.trim()}".`)
    }

    if (!isStrictIsoDateString(entry.date)) {
      errors.push(`${prefix}.date: debe ser una fecha ISO 8601 válida.`)
    }

    if (
      typeof entry.level_executed !== 'number' ||
      !Number.isInteger(entry.level_executed) ||
      !TRAINING_LEVEL_SET.has(entry.level_executed)
    ) {
      errors.push(`${prefix}.level_executed: debe ser 0, 1, 2 o 3.`)
    }

    if (
      entry.check_in_id !== undefined &&
      !isNonEmptyTrimmedString(entry.check_in_id)
    ) {
      errors.push(`${prefix}.check_in_id: debe ser un texto no vacío.`)
    }

    if (
      entry.equipment_profile_id !== undefined &&
      !isNonEmptyTrimmedString(entry.equipment_profile_id)
    ) {
      errors.push(`${prefix}.equipment_profile_id: debe ser un texto no vacío.`)
    }

    const cleanBlocks: WorkoutBlock[] = []
    if (!Array.isArray(entry.blocks)) {
      errors.push(`${prefix}.blocks: debe ser un array.`)
    } else {
      if (entry.level_executed === 0 && entry.blocks.length > 0) {
        errors.push(
          `${prefix}.blocks: las sesiones de Hibernación (Nivel 0) deben tener 0 bloques.`,
        )
      }
      entry.blocks.forEach((block, blockIdx) => {
        const cleanBlock = validateWorkoutBlock(
          block,
          `${prefix}.blocks[${blockIdx}]`,
          errors,
        )
        if (cleanBlock) {
          cleanBlocks.push(cleanBlock)
        }
      })
    }

    if (typeof entry.completed_decompression !== 'boolean') {
      errors.push(`${prefix}.completed_decompression: debe ser booleano.`)
    }

    if (
      typeof entry.post_session_feeling !== 'string' ||
      !POST_FEELING_SET.has(entry.post_session_feeling)
    ) {
      errors.push(`${prefix}.post_session_feeling: sensación post-sesión no válida.`)
    }

    if (entry.notes !== undefined && typeof entry.notes !== 'string') {
      errors.push(`${prefix}.notes: debe ser una cadena de texto.`)
    }

    if (errors.length === initialErrors && isNonEmptyTrimmedString(id)) {
      const cleanId = id.trim()
      seenIds.add(cleanId)
      result.push({
        id: cleanId,
        date: entry.date as string,
        level_executed: entry.level_executed as TrainingLevel,
        ...(entry.check_in_id !== undefined
          ? { check_in_id: (entry.check_in_id as string).trim() }
          : {}),
        ...(entry.equipment_profile_id !== undefined
          ? { equipment_profile_id: (entry.equipment_profile_id as string).trim() }
          : {}),
        blocks: cleanBlocks,
        completed_decompression: entry.completed_decompression as boolean,
        post_session_feeling: entry.post_session_feeling as PostSessionFeeling,
        ...(entry.notes !== undefined ? { notes: entry.notes as string } : {}),
      })
    }
  })

  return result
}

export function parseAndValidateBackup(input: string | unknown): BackupValidationResult {
  let parsed: unknown = input

  if (typeof input === 'string') {
    const byteLength = new TextEncoder().encode(input).length
    if (byteLength > MAX_BACKUP_FILE_BYTES) {
      return {
        ok: false,
        errors: [
          `El archivo supera el tamaño máximo permitido de ${MAX_BACKUP_FILE_BYTES / (1024 * 1024)} MB.`,
        ],
      }
    }
    try {
      parsed = JSON.parse(input) as unknown
    } catch {
      return {
        ok: false,
        errors: ['El archivo no contiene JSON sintácticamente válido.'],
      }
    }
  }

  if (!isPlainObject(parsed) || hasForbiddenKeys(parsed)) {
    return {
      ok: false,
      errors: ['El respaldo debe ser un objeto JSON raíz válido.'],
    }
  }

  const errors: string[] = []

  if (parsed.app !== BACKUP_APP_NAME) {
    errors.push(`Campo app inválido: se esperaba "${BACKUP_APP_NAME}".`)
  }

  if (parsed.schema_version !== BACKUP_SCHEMA_VERSION) {
    errors.push(
      `Versión de esquema no soportada: se esperaba ${BACKUP_SCHEMA_VERSION}.`,
    )
  }

  if (!isStrictIsoDateString(parsed.exported_at)) {
    errors.push('exported_at debe ser una fecha ISO 8601 válida.')
  }

  if (!isPlainObject(parsed.data) || hasForbiddenKeys(parsed.data)) {
    errors.push('El campo data debe ser un objeto con las colecciones del respaldo.')
    return { ok: false, errors }
  }

  const rawProfiles = parsed.data.equipmentProfiles
  const rawCheckIns = parsed.data.bodyCheckIns
  const rawSessions = parsed.data.workoutSessions

  const totalCount =
    (Array.isArray(rawProfiles) ? rawProfiles.length : 0) +
    (Array.isArray(rawCheckIns) ? rawCheckIns.length : 0) +
    (Array.isArray(rawSessions) ? rawSessions.length : 0)

  if (totalCount > MAX_BACKUP_TOTAL_RECORDS) {
    errors.push(
      `El respaldo excede el límite máximo de ${MAX_BACKUP_TOTAL_RECORDS} registros combinados.`,
    )
    return { ok: false, errors }
  }

  const equipmentProfiles = validateEquipmentProfiles(rawProfiles, errors)
  const bodyCheckIns = validateBodyCheckIns(rawCheckIns, errors)
  const workoutSessions = validateWorkoutSessions(rawSessions, errors)

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    payload: {
      app: BACKUP_APP_NAME,
      schema_version: BACKUP_SCHEMA_VERSION,
      exported_at: parsed.exported_at as string,
      data: {
        equipmentProfiles,
        bodyCheckIns,
        workoutSessions,
      },
    },
  }
}
