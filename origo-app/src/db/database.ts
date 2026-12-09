import { Dexie, type DexieOptions, type Table } from 'dexie'
import {
  cloneDefaultEquipmentProfiles,
  normalizeAvailableEquipment,
} from '../data/defaultProfiles'
import { REP_THRESHOLDS_BY_LEVEL } from '../engine/biologicalRhythm'
import {
  encodeSessionIntensityNotes,
  isValidBlockGpsMetric,
  isValidBlockReps,
  isValidMainEventReps,
  isValidPaceDrops,
  isValidRetestPreset,
  isValidRunEffortQuality,
  MAX_BLOCK_REPS_ENTRIES,
  MAX_GPS_METRICS_ENTRIES,
  MAX_PACE_DROPS_ENTRIES,
  MAX_RUN_QUALITY_ENTRIES,
  resolveMainEventRepsFromBlocks,
  type BlockGpsMetricsMap,
  type BlockPaceDropsMap,
  type BlockRepsMap,
  type BlockRunQualityMap,
  type RetestPreset,
} from '../engine/sessionIntensity'
import {
  BODY_ZONES,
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
import {
  createBackupPayload,
  isStrictIsoDateString,
  MAX_PROFILE_NAME_LENGTH,
  parseAndValidateBackup,
  serializeBackupPayload,
  type BackupImportMode,
} from './backup'

export type DbActionResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; error: string }

export interface EquipmentProfileInput {
  id?: string
  name: string
  available_equipment: readonly EquipmentType[]
  is_default?: boolean
}

export interface BodyCheckInInput {
  id?: string
  date: string
  sleep_quality: RatingScale1To5
  perceived_energy: RatingScale1To5
  zones_status: BodyZoneStatusMap
  notes?: string
}

export interface WorkoutSessionLogInput {
  id?: string
  date: string
  level_executed: TrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  /** Obligatorio con >= 1 bloque en Niveles 1..3; debe estar vacío/omitido en Nivel 0 */
  blocks?: WorkoutBlock[]
  completed_decompression: boolean
  post_session_feeling: PostSessionFeeling
  notes?: string
  /** Opcional entero 1..500 solo en Niveles 1..3; prohibido en Nivel 0 */
  main_event_reps?: number | null
  /** Opcional mapa de repeticiones por ejercicio en Evento Principal (1..500) solo en Niveles 1..3; prohibido en Nivel 0 */
  block_reps?: BlockRepsMap | null
  /** Opcional mapa de cortes de ritmo máximo en carrera en Evento Principal (0..50) solo en Niveles 1..3; prohibido en Nivel 0 */
  block_pace_drops?: BlockPaceDropsMap | null
  /** Opcional mapa de calidad/tolerancia al esfuerzo en carrera en Evento Principal solo en Niveles 1..3; prohibido en Nivel 0 */
  block_run_quality?: BlockRunQualityMap | null
  /** Opcional mapa de distancia/tiempo GPS en bloques de carrera/sprint en Evento Principal solo en Niveles 1..3; prohibido en Nivel 0 */
  block_gps_metrics?: BlockGpsMetricsMap | null
  /** Opcional entero 1..10 solo en Niveles 1..3 (aplicado a bloques main_event sin rpe); prohibido en Nivel 0 */
  session_rpe?: RpeScale | null
  /** Opcional marcador retrocompatible de retesteo de línea base solo en Niveles 1..3; prohibido en Nivel 0 */
  retest_preset?: RetestPreset | null
}

export type BackupImportResult =
  | {
      ok: true
      mode: BackupImportMode
      counts: {
        equipmentProfiles: number
        bodyCheckIns: number
        workoutSessions: number
      }
    }
  | { ok: false; errors: string[] }

/**
 * Base de datos local IndexedDB de ORIGO (RAÍZ) sobre Dexie v4.
 * Usa claves primarias explícitas string ('id') con Table<T, string> y `declare`
 * para compatibilidad con target ES2023 (useDefineForClassFields) y erasableSyntaxOnly.
 * Nota: `is_default` no se indexa porque IndexedDB prohíbe claves booleanas.
 */
export class OrigoDatabase extends Dexie {
  declare bodyCheckIns: Table<BodyCheckIn, string>
  declare workoutSessions: Table<WorkoutSessionLog, string>
  declare equipmentProfiles: Table<UserEquipmentProfile, string>

  constructor(dbName = 'origo_raiz_db', options?: DexieOptions) {
    super(dbName, options)
    this.version(1).stores({
      bodyCheckIns: 'id, date',
      workoutSessions: 'id, date, level_executed',
      equipmentProfiles: 'id',
    })
  }
}

export const origoDb = new OrigoDatabase()

function normalizeProfileNameKey(name: string): string {
  return name.trim().toLocaleLowerCase('es')
}

export type EntityIdPrefix = 'profile' | 'checkin' | 'session'

export function generateEntityId(prefix: EntityIdPrefix): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`
  }
  const suffix = Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now()}-${suffix}`
}

function sortProfilesDeterministically(
  profiles: readonly UserEquipmentProfile[],
): UserEquipmentProfile[] {
  return [...profiles].sort((a, b) => {
    if (a.is_default !== b.is_default) {
      return a.is_default ? -1 : 1
    }
    const nameDiff = a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
    if (nameDiff !== 0) {
      return nameDiff
    }
    return a.id.localeCompare(b.id)
  })
}

async function repairProfilesInActiveTx(
  db: OrigoDatabase,
  preferredDefaultId?: string,
): Promise<UserEquipmentProfile[]> {
  let all = await db.equipmentProfiles.toArray()

  if (all.length === 0) {
    const defaults = cloneDefaultEquipmentProfiles()
    await db.equipmentProfiles.bulkPut(defaults)
    all = defaults
  }

  const byIdAsc = [...all].sort((a, b) => a.id.localeCompare(b.id))
  const resolvedDefaultId =
    (preferredDefaultId &&
    byIdAsc.some((profile) => profile.id === preferredDefaultId)
      ? preferredDefaultId
      : byIdAsc.find((profile) => profile.is_default)?.id) ?? byIdAsc[0].id

  const repaired: UserEquipmentProfile[] = []
  let needsWrite = false

  for (const profile of byIdAsc) {
    const normalizedEq = normalizeAvailableEquipment(profile.available_equipment)
    const desiredDefault = profile.id === resolvedDefaultId
    const eqChanged =
      normalizedEq.length !== profile.available_equipment.length ||
      normalizedEq.some((eq, idx) => eq !== profile.available_equipment[idx])

    if (eqChanged || profile.is_default !== desiredDefault) {
      needsWrite = true
    }

    repaired.push({
      ...profile,
      available_equipment: normalizedEq,
      is_default: desiredDefault,
    })
  }

  if (needsWrite) {
    await db.equipmentProfiles.bulkPut(repaired)
  }

  return sortProfilesDeterministically(repaired)
}

export async function ensureDefaultProfiles(
  db: OrigoDatabase = origoDb,
): Promise<UserEquipmentProfile[]> {
  return db.transaction('rw', db.equipmentProfiles, async () => {
    return repairProfilesInActiveTx(db)
  })
}

export async function listEquipmentProfiles(
  db: OrigoDatabase = origoDb,
): Promise<UserEquipmentProfile[]> {
  const all = await db.equipmentProfiles.toArray()
  return sortProfilesDeterministically(all)
}

export async function getDefaultEquipmentProfile(
  db: OrigoDatabase = origoDb,
): Promise<UserEquipmentProfile> {
  const profiles = await ensureDefaultProfiles(db)
  const active = profiles.find((profile) => profile.is_default)
  return active ?? profiles[0]
}

export async function upsertEquipmentProfile(
  db: OrigoDatabase = origoDb,
  input: EquipmentProfileInput,
): Promise<DbActionResult<UserEquipmentProfile>> {
  const trimmedName = input.name.trim()
  if (trimmedName.length < 1 || trimmedName.length > MAX_PROFILE_NAME_LENGTH) {
    return {
      ok: false,
      error: `El nombre del perfil debe tener entre 1 y ${MAX_PROFILE_NAME_LENGTH} caracteres.`,
    }
  }

  const normalizedEq = normalizeAvailableEquipment(input.available_equipment)

  return db.transaction('rw', db.equipmentProfiles, async () => {
    const existingAll = await db.equipmentProfiles.toArray()
    const targetId = input.id?.trim() || generateEntityId('profile')
    const existingTarget = existingAll.find((profile) => profile.id === targetId)

    const nameKey = normalizeProfileNameKey(trimmedName)
    const duplicate = existingAll.find(
      (profile) =>
        profile.id !== targetId && normalizeProfileNameKey(profile.name) === nameKey,
    )
    if (duplicate) {
      return {
        ok: false,
        error: `Ya existe un perfil llamado "${duplicate.name}".`,
      }
    }

    const otherDefault = existingAll.find(
      (profile) => profile.id !== targetId && profile.is_default,
    )

    let shouldBeDefault: boolean
    if (existingAll.length === 0) {
      shouldBeDefault = true
    } else if (input.is_default === true) {
      shouldBeDefault = true
    } else if (existingTarget?.is_default && !otherDefault) {
      // No se puede dejar la tabla sin perfil por defecto activo
      shouldBeDefault = true
    } else {
      shouldBeDefault = false
    }

    const savedProfile: UserEquipmentProfile = {
      id: targetId,
      name: trimmedName,
      available_equipment: normalizedEq,
      is_default: shouldBeDefault,
    }

    if (shouldBeDefault) {
      const updates: UserEquipmentProfile[] = existingAll
        .filter((profile) => profile.id !== targetId && profile.is_default)
        .map((profile) => ({ ...profile, is_default: false }))
      updates.push(savedProfile)
      await db.equipmentProfiles.bulkPut(updates)
    } else {
      await db.equipmentProfiles.put(savedProfile)
    }

    return { ok: true, value: savedProfile }
  })
}

export async function setDefaultProfile(
  db: OrigoDatabase = origoDb,
  profileId: string,
): Promise<DbActionResult<UserEquipmentProfile>> {
  return db.transaction('rw', db.equipmentProfiles, async () => {
    const all = await db.equipmentProfiles.toArray()
    const target = all.find((profile) => profile.id === profileId)
    if (!target) {
      return {
        ok: false,
        error: `No se encontró el perfil "${profileId}".`,
      }
    }

    const updates = all
      .filter((profile) => profile.id === profileId || profile.is_default)
      .map((profile) => ({
        ...profile,
        is_default: profile.id === profileId,
      }))

    await db.equipmentProfiles.bulkPut(updates)
    return {
      ok: true,
      value: { ...target, is_default: true },
    }
  })
}

export async function deleteEquipmentProfile(
  db: OrigoDatabase = origoDb,
  profileId: string,
): Promise<DbActionResult<void>> {
  return db.transaction('rw', db.equipmentProfiles, async () => {
    const all = await db.equipmentProfiles.toArray()
    const target = all.find((profile) => profile.id === profileId)
    if (!target) {
      return {
        ok: false,
        error: `No se encontró el perfil "${profileId}".`,
      }
    }

    if (all.length <= 1) {
      return {
        ok: false,
        error: 'No se puede eliminar el último perfil de equipamiento.',
      }
    }

    await db.equipmentProfiles.delete(profileId)

    if (target.is_default) {
      const remainingSorted = all
        .filter((profile) => profile.id !== profileId)
        .sort((a, b) => a.id.localeCompare(b.id))
      const promoted = { ...remainingSorted[0], is_default: true }
      await db.equipmentProfiles.put(promoted)
    }

    return { ok: true, value: undefined }
  })
}

export async function exportDatabaseBackup(
  db: OrigoDatabase = origoDb,
): Promise<string> {
  const data = await db.transaction(
    'r',
    db.equipmentProfiles,
    db.bodyCheckIns,
    db.workoutSessions,
    async () => {
      const [equipmentProfiles, bodyCheckIns, workoutSessions] = await Promise.all([
        db.equipmentProfiles.toArray(),
        db.bodyCheckIns.toArray(),
        db.workoutSessions.toArray(),
      ])
      return {
        equipmentProfiles: sortProfilesDeterministically(equipmentProfiles),
        bodyCheckIns: [...bodyCheckIns].sort((a, b) => a.date.localeCompare(b.date)),
        workoutSessions: [...workoutSessions].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      }
    },
  )

  return serializeBackupPayload(createBackupPayload(data))
}

export async function importDatabaseBackup(
  db: OrigoDatabase = origoDb,
  input: string | unknown,
  mode: BackupImportMode,
): Promise<BackupImportResult> {
  const validation = parseAndValidateBackup(input)
  if (!validation.ok) {
    return { ok: false, errors: validation.errors }
  }

  const { equipmentProfiles, bodyCheckIns, workoutSessions } =
    validation.payload.data

  const firstImportedDefaultId = equipmentProfiles.find(
    (profile) => profile.is_default,
  )?.id

  const counts = await db.transaction(
    'rw',
    db.equipmentProfiles,
    db.bodyCheckIns,
    db.workoutSessions,
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.equipmentProfiles.clear(),
          db.bodyCheckIns.clear(),
          db.workoutSessions.clear(),
        ])

        if (equipmentProfiles.length > 0) {
          await db.equipmentProfiles.bulkPut(equipmentProfiles)
        }
        if (bodyCheckIns.length > 0) {
          await db.bodyCheckIns.bulkPut(bodyCheckIns)
        }
        if (workoutSessions.length > 0) {
          await db.workoutSessions.bulkPut(workoutSessions)
        }

        await repairProfilesInActiveTx(db, firstImportedDefaultId)
      } else {
        const localBefore = await db.equipmentProfiles.toArray()
        const previousLocalDefaultId = localBefore.find(
          (profile) => profile.is_default,
        )?.id

        if (equipmentProfiles.length > 0) {
          await db.equipmentProfiles.bulkPut(equipmentProfiles)
        }
        if (bodyCheckIns.length > 0) {
          await db.bodyCheckIns.bulkPut(bodyCheckIns)
        }
        if (workoutSessions.length > 0) {
          await db.workoutSessions.bulkPut(workoutSessions)
        }

        const preferredDefaultId = firstImportedDefaultId ?? previousLocalDefaultId
        await repairProfilesInActiveTx(db, preferredDefaultId)
      }

      const [finalProfiles, finalCheckIns, finalSessions] = await Promise.all([
        db.equipmentProfiles.count(),
        db.bodyCheckIns.count(),
        db.workoutSessions.count(),
      ])

      return {
        equipmentProfiles: finalProfiles,
        bodyCheckIns: finalCheckIns,
        workoutSessions: finalSessions,
      }
    },
  )

  return { ok: true, mode, counts }
}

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
const BLOCK_REPS_KEY_REGEX = /^[a-z0-9][a-z0-9_-]{0,63}$/

function compareAscii(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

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

function isIntegerInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  )
}

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function formatDbError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return `${fallback}: ${err.message}`
  }
  return fallback
}

function sortRecordsByDateDesc<T extends { id: string; date: string }>(
  records: readonly T[],
): T[] {
  return [...records].sort((a, b) => {
    const msA = Date.parse(a.date)
    const msB = Date.parse(b.date)
    const validA = !Number.isNaN(msA)
    const validB = !Number.isNaN(msB)
    if (validA && validB && msB !== msA) {
      return msB - msA
    }
    if (validA !== validB) {
      return validB ? 1 : -1
    }
    return b.id.localeCompare(a.id)
  })
}

function validateAndCleanZonesStatus(
  rawZones: unknown,
): DbActionResult<BodyZoneStatusMap> {
  if (!isPlainObject(rawZones) || hasForbiddenKeys(rawZones)) {
    return {
      ok: false,
      error: 'zones_status debe ser un mapa válido de las 10 zonas corporales.',
    }
  }

  for (const key of Object.keys(rawZones)) {
    if (!BODY_ZONE_SET.has(key)) {
      return {
        ok: false,
        error: `zones_status contiene una clave desconocida: "${key}".`,
      }
    }
  }

  const clean = {} as BodyZoneStatusMap
  for (const zone of BODY_ZONES) {
    if (!Object.prototype.hasOwnProperty.call(rawZones, zone)) {
      return {
        ok: false,
        error: `Falta la zona corporal obligatoria "${zone}" en zones_status.`,
      }
    }
    const status = rawZones[zone]
    if (typeof status !== 'number' || !ZONE_STATUS_SET.has(status)) {
      return {
        ok: false,
        error: `Estado inválido para la zona "${zone}": debe ser 0, 1, 2 o 3.`,
      }
    }
    clean[zone as BodyZone] = status as ZoneStatus
  }

  return { ok: true, value: clean }
}

function validateAndCleanWorkoutBlock(
  entry: unknown,
  index: number,
  defaultMainRpe: RpeScale | null,
): DbActionResult<WorkoutBlock> {
  const prefix = `blocks[${index}]`
  if (!isPlainObject(entry) || hasForbiddenKeys(entry)) {
    return {
      ok: false,
      error: `${prefix}: debe ser un objeto válido sin claves reservadas.`,
    }
  }

  if (typeof entry.phase !== 'string' || !SESSION_PHASE_SET.has(entry.phase)) {
    return { ok: false, error: `${prefix}.phase: fase de sesión no válida.` }
  }

  if (!isNonEmptyTrimmedString(entry.exercise_id)) {
    return {
      ok: false,
      error: `${prefix}.exercise_id: debe ser un identificador no vacío.`,
    }
  }

  if (
    typeof entry.planned_duration_sec !== 'number' ||
    !Number.isFinite(entry.planned_duration_sec) ||
    entry.planned_duration_sec <= 0
  ) {
    return {
      ok: false,
      error: `${prefix}.planned_duration_sec: debe ser un número finito > 0.`,
    }
  }

  if (
    entry.actual_duration_sec !== undefined &&
    (typeof entry.actual_duration_sec !== 'number' ||
      !Number.isFinite(entry.actual_duration_sec) ||
      entry.actual_duration_sec < 0)
  ) {
    return {
      ok: false,
      error: `${prefix}.actual_duration_sec: debe ser un número finito >= 0.`,
    }
  }

  if (
    typeof entry.stopping_criterion !== 'string' ||
    !STOPPING_CRITERION_SET.has(entry.stopping_criterion)
  ) {
    return {
      ok: false,
      error: `${prefix}.stopping_criterion: criterio de parada no válido.`,
    }
  }

  if (entry.rpe !== undefined && !isIntegerInRange(entry.rpe, 1, 10)) {
    return {
      ok: false,
      error: `${prefix}.rpe: debe ser un entero entre 1 y 10.`,
    }
  }

  if (
    entry.substituted_from_id !== undefined &&
    !isNonEmptyTrimmedString(entry.substituted_from_id)
  ) {
    return {
      ok: false,
      error: `${prefix}.substituted_from_id: debe ser un texto no vacío.`,
    }
  }

  if (
    entry.adaptation_note !== undefined &&
    typeof entry.adaptation_note !== 'string'
  ) {
    return {
      ok: false,
      error: `${prefix}.adaptation_note: debe ser una cadena de texto.`,
    }
  }

  if (entry.completed !== undefined && typeof entry.completed !== 'boolean') {
    return {
      ok: false,
      error: `${prefix}.completed: debe ser booleano.`,
    }
  }

  const phase = entry.phase as SessionPhase
  const resolvedRpe: RpeScale | undefined =
    entry.rpe !== undefined
      ? (entry.rpe as RpeScale)
      : phase === 'main_event' && defaultMainRpe !== null
        ? defaultMainRpe
        : undefined

  return {
    ok: true,
    value: {
      phase,
      exercise_id: (entry.exercise_id as string).trim(),
      planned_duration_sec: entry.planned_duration_sec as number,
      ...(entry.actual_duration_sec !== undefined
        ? { actual_duration_sec: entry.actual_duration_sec as number }
        : {}),
      stopping_criterion: entry.stopping_criterion as StoppingCriterion,
      ...(resolvedRpe !== undefined ? { rpe: resolvedRpe } : {}),
      ...(entry.substituted_from_id !== undefined
        ? { substituted_from_id: (entry.substituted_from_id as string).trim() }
        : {}),
      ...(entry.adaptation_note !== undefined
        ? { adaptation_note: entry.adaptation_note as string }
        : {}),
      ...(entry.completed !== undefined
        ? { completed: entry.completed as boolean }
        : {}),
    },
  }
}

export async function saveBodyCheckIn(
  db: OrigoDatabase = origoDb,
  input: BodyCheckInInput,
): Promise<DbActionResult<BodyCheckIn>> {
  if (!isStrictIsoDateString(input.date)) {
    return {
      ok: false,
      error: 'La fecha del check-in debe ser una cadena ISO 8601 válida.',
    }
  }

  if (!isIntegerInRange(input.sleep_quality, 1, 5)) {
    return {
      ok: false,
      error: 'La calidad de sueño debe ser un entero entre 1 y 5.',
    }
  }

  if (!isIntegerInRange(input.perceived_energy, 1, 5)) {
    return {
      ok: false,
      error: 'La energía percibida debe ser un entero entre 1 y 5.',
    }
  }

  if (input.notes !== undefined && typeof input.notes !== 'string') {
    return {
      ok: false,
      error: 'Las notas del check-in deben ser una cadena de texto.',
    }
  }

  const zonesResult = validateAndCleanZonesStatus(input.zones_status)
  if (!zonesResult.ok) {
    return zonesResult
  }

  const record: BodyCheckIn = {
    id: input.id?.trim() || generateEntityId('checkin'),
    date: input.date,
    sleep_quality: input.sleep_quality,
    perceived_energy: input.perceived_energy,
    zones_status: zonesResult.value,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
  }

  try {
    await db.transaction('rw', db.bodyCheckIns, async () => {
      await db.bodyCheckIns.put(record)
    })
    return { ok: true, value: record }
  } catch (err) {
    return {
      ok: false,
      error: formatDbError(err, 'No se pudo guardar el check-in en IndexedDB'),
    }
  }
}

export async function listRecentBodyCheckIns(
  db: OrigoDatabase = origoDb,
  limit = 14,
): Promise<BodyCheckIn[]> {
  if (!Number.isFinite(limit) || limit <= 0) {
    return []
  }
  const all = await db.bodyCheckIns.toArray()
  return sortRecordsByDateDesc(all).slice(0, Math.floor(limit))
}

export async function listAllBodyCheckIns(
  db: OrigoDatabase = origoDb,
): Promise<BodyCheckIn[]> {
  const all = await db.bodyCheckIns.toArray()
  return sortRecordsByDateDesc(all)
}

export async function getLatestBodyCheckIn(
  db: OrigoDatabase = origoDb,
): Promise<BodyCheckIn | null> {
  const recent = await listRecentBodyCheckIns(db, 1)
  return recent[0] ?? null
}

export async function saveWorkoutSessionLog(
  db: OrigoDatabase = origoDb,
  input: WorkoutSessionLogInput,
): Promise<DbActionResult<WorkoutSessionLog>> {
  if (!isStrictIsoDateString(input.date)) {
    return {
      ok: false,
      error: 'La fecha de la sesión debe ser una cadena ISO 8601 válida.',
    }
  }

  if (
    typeof input.level_executed !== 'number' ||
    !Number.isInteger(input.level_executed) ||
    !TRAINING_LEVEL_SET.has(input.level_executed)
  ) {
    return {
      ok: false,
      error: 'level_executed debe ser un entero entre 0 y 3.',
    }
  }

  if (typeof input.completed_decompression !== 'boolean') {
    return {
      ok: false,
      error: 'completed_decompression debe ser booleano.',
    }
  }

  if (
    typeof input.post_session_feeling !== 'string' ||
    !POST_FEELING_SET.has(input.post_session_feeling)
  ) {
    return {
      ok: false,
      error: 'post_session_feeling no es un estado post-sesión válido.',
    }
  }

  if (
    input.check_in_id !== undefined &&
    !isNonEmptyTrimmedString(input.check_in_id)
  ) {
    return {
      ok: false,
      error: 'check_in_id debe ser un texto no vacío si se proporciona.',
    }
  }

  if (
    input.equipment_profile_id !== undefined &&
    !isNonEmptyTrimmedString(input.equipment_profile_id)
  ) {
    return {
      ok: false,
      error:
        'equipment_profile_id debe ser un texto no vacío si se proporciona.',
    }
  }

  if (input.notes !== undefined && typeof input.notes !== 'string') {
    return {
      ok: false,
      error: 'Las notas de la sesión deben ser una cadena de texto.',
    }
  }

  const rawBlocks = input.blocks ?? []
  if (!Array.isArray(rawBlocks)) {
    return { ok: false, error: 'blocks debe ser un array.' }
  }

  const cleanBlocks: WorkoutBlock[] = []
  let encodedNotes: string | undefined

  if (input.level_executed === 0) {
    if (rawBlocks.length > 0) {
      return {
        ok: false,
        error:
          'Las sesiones de Hibernación (Nivel 0) deben registrarse sin bloques activos.',
      }
    }
    if (input.main_event_reps !== undefined && input.main_event_reps !== null) {
      return {
        ok: false,
        error:
          'No se permiten repeticiones del Evento Principal en Nivel 0 (Hibernación).',
      }
    }
    if (
      input.block_reps !== undefined &&
      input.block_reps !== null &&
      (!isPlainObject(input.block_reps) ||
        hasForbiddenKeys(input.block_reps) ||
        Object.keys(input.block_reps).length > 0)
    ) {
      return {
        ok: false,
        error:
          'No se permiten repeticiones por ejercicio en Nivel 0 (Hibernación).',
      }
    }
    if (
      input.block_pace_drops !== undefined &&
      input.block_pace_drops !== null &&
      (!isPlainObject(input.block_pace_drops) ||
        hasForbiddenKeys(input.block_pace_drops) ||
        Object.keys(input.block_pace_drops).length > 0)
    ) {
      return {
        ok: false,
        error:
          'No se permiten cortes de esfuerzo en carrera en Nivel 0 (Hibernación).',
      }
    }
    if (
      input.block_run_quality !== undefined &&
      input.block_run_quality !== null &&
      (!isPlainObject(input.block_run_quality) ||
        hasForbiddenKeys(input.block_run_quality) ||
        Object.keys(input.block_run_quality).length > 0)
    ) {
      return {
        ok: false,
        error:
          'No se permite calidad de carrera en Nivel 0 (Hibernación).',
      }
    }
    if (input.session_rpe !== undefined && input.session_rpe !== null) {
      return {
        ok: false,
        error: 'No se permite RPE en Nivel 0 (Hibernación).',
      }
    }
    if (
      input.block_gps_metrics !== undefined &&
      input.block_gps_metrics !== null &&
      (!isPlainObject(input.block_gps_metrics) ||
        hasForbiddenKeys(input.block_gps_metrics) ||
        Object.keys(input.block_gps_metrics).length > 0)
    ) {
      return {
        ok: false,
        error: 'No se permiten métricas GPS en Nivel 0 (Hibernación).',
      }
    }
    if (input.retest_preset !== undefined && input.retest_preset !== null) {
      return {
        ok: false,
        error: 'No se permite marcador de retesteo en Nivel 0 (Hibernación).',
      }
    }
    encodedNotes = encodeSessionIntensityNotes(
      input.notes,
      null,
      null,
      null,
      null,
      null,
      null,
    )
  } else {
    if (rawBlocks.length === 0) {
      return {
        ok: false,
        error:
          'Las sesiones activas (Niveles 1 a 3) requieren al menos un bloque.',
      }
    }

    if (
      input.main_event_reps !== undefined &&
      input.main_event_reps !== null &&
      !isValidMainEventReps(input.main_event_reps)
    ) {
      return {
        ok: false,
        error:
          'main_event_reps debe ser un entero entre 1 y 500 cuando se indique.',
      }
    }

    let resolvedSessionRpe: RpeScale | null = null
    if (input.session_rpe !== undefined && input.session_rpe !== null) {
      if (!isIntegerInRange(input.session_rpe, 1, 10)) {
        return {
          ok: false,
          error: 'session_rpe debe ser un entero entre 1 y 10 cuando se indique.',
        }
      }
      resolvedSessionRpe = input.session_rpe
    }

    for (let i = 0; i < rawBlocks.length; i += 1) {
      const blockResult = validateAndCleanWorkoutBlock(
        rawBlocks[i],
        i,
        resolvedSessionRpe,
      )
      if (!blockResult.ok) {
        return blockResult
      }
      cleanBlocks.push(blockResult.value)
    }

    const completedMainIds = new Set<string>()
    for (const block of cleanBlocks) {
      if (block.phase === 'main_event' && block.completed !== false) {
        completedMainIds.add(block.exercise_id)
      }
    }

    let cleanBlockReps: BlockRepsMap | null = null
    if (input.block_reps !== undefined && input.block_reps !== null) {
      if (!isPlainObject(input.block_reps) || hasForbiddenKeys(input.block_reps)) {
        return {
          ok: false,
          error:
            'block_reps debe ser un objeto válido sin claves reservadas.',
        }
      }

      const rawEntries = Object.entries(input.block_reps)
      if (rawEntries.length > MAX_BLOCK_REPS_ENTRIES) {
        return {
          ok: false,
          error: `block_reps supera el máximo permitido de ${MAX_BLOCK_REPS_ENTRIES} entradas.`,
        }
      }

      if (rawEntries.length > 0) {
        const sortedEntries = [...rawEntries].sort(([a], [b]) =>
          compareAscii(a, b),
        )
        const validated: BlockRepsMap = {}

        for (const [exerciseId, count] of sortedEntries) {
          if (!BLOCK_REPS_KEY_REGEX.test(exerciseId)) {
            return {
              ok: false,
              error: `block_reps contiene un identificador de ejercicio inválido: "${exerciseId}".`,
            }
          }
          if (!completedMainIds.has(exerciseId)) {
            return {
              ok: false,
              error: `block_reps.${exerciseId}: solo se permiten repeticiones en bloques completados de main_event.`,
            }
          }
          if (!isValidBlockReps(count)) {
            return {
              ok: false,
              error: `block_reps.${exerciseId}: debe ser un entero entre 1 y 500.`,
            }
          }
          validated[exerciseId] = count
        }

        cleanBlockReps = validated
      }
    }

    let resolvedMainEventReps: number | null
    if (cleanBlockReps !== null) {
      const completeCoverage =
        completedMainIds.size > 0 &&
        [...completedMainIds].every((id) => cleanBlockReps[id] !== undefined)
      const authoritativeTotal = resolveMainEventRepsFromBlocks(
        cleanBlockReps,
        null,
        {
          completeCoverage,
          minRepsForPartialCoverage:
            REP_THRESHOLDS_BY_LEVEL[input.level_executed].high,
        },
      )

      if (input.main_event_reps === null) {
        resolvedMainEventReps = null
      } else if (input.main_event_reps === undefined) {
        resolvedMainEventReps = authoritativeTotal
      } else if (input.main_event_reps !== authoritativeTotal) {
        return {
          ok: false,
          error:
            authoritativeTotal === null
              ? 'main_event_reps numérico no se permite en registros parciales/mixtos por debajo del umbral alto del nivel.'
              : `main_event_reps (${input.main_event_reps}) no coincide con el total derivado de block_reps (${authoritativeTotal}).`,
        }
      } else {
        resolvedMainEventReps = authoritativeTotal
      }
    } else {
      resolvedMainEventReps = input.main_event_reps ?? null
    }

    let cleanBlockPaceDrops: BlockPaceDropsMap | null = null
    if (
      input.block_pace_drops !== undefined &&
      input.block_pace_drops !== null
    ) {
      if (
        !isPlainObject(input.block_pace_drops) ||
        hasForbiddenKeys(input.block_pace_drops)
      ) {
        return {
          ok: false,
          error:
            'block_pace_drops debe ser un objeto válido sin claves reservadas.',
        }
      }

      const rawDropEntries = Object.entries(input.block_pace_drops)
      if (rawDropEntries.length > MAX_PACE_DROPS_ENTRIES) {
        return {
          ok: false,
          error: `block_pace_drops supera el máximo permitido de ${MAX_PACE_DROPS_ENTRIES} entradas.`,
        }
      }

      if (rawDropEntries.length > 0) {
        const sortedDropEntries = [...rawDropEntries].sort(([a], [b]) =>
          compareAscii(a, b),
        )
        const validatedDrops: BlockPaceDropsMap = {}

        for (const [exerciseId, count] of sortedDropEntries) {
          if (!BLOCK_REPS_KEY_REGEX.test(exerciseId)) {
            return {
              ok: false,
              error: `block_pace_drops contiene un identificador de ejercicio inválido: "${exerciseId}".`,
            }
          }
          if (!completedMainIds.has(exerciseId)) {
            return {
              ok: false,
              error: `block_pace_drops.${exerciseId}: solo se permiten cortes de carrera en bloques completados de main_event.`,
            }
          }
          if (!isValidPaceDrops(count)) {
            return {
              ok: false,
              error: `block_pace_drops.${exerciseId}: debe ser un entero entre 0 y 50.`,
            }
          }
          validatedDrops[exerciseId] = count
        }

        cleanBlockPaceDrops = validatedDrops
      }
    }

    let cleanBlockRunQuality: BlockRunQualityMap | null = null
    if (
      input.block_run_quality !== undefined &&
      input.block_run_quality !== null
    ) {
      if (
        !isPlainObject(input.block_run_quality) ||
        hasForbiddenKeys(input.block_run_quality)
      ) {
        return {
          ok: false,
          error:
            'block_run_quality debe ser un objeto válido sin claves reservadas.',
        }
      }

      const rawQualityEntries = Object.entries(input.block_run_quality)
      if (rawQualityEntries.length > MAX_RUN_QUALITY_ENTRIES) {
        return {
          ok: false,
          error: `block_run_quality supera el máximo permitido de ${MAX_RUN_QUALITY_ENTRIES} entradas.`,
        }
      }

      if (rawQualityEntries.length > 0) {
        const sortedQualityEntries = [...rawQualityEntries].sort(([a], [b]) =>
          compareAscii(a, b),
        )
        const validatedQuality: BlockRunQualityMap = {}

        for (const [exerciseId, quality] of sortedQualityEntries) {
          if (!BLOCK_REPS_KEY_REGEX.test(exerciseId)) {
            return {
              ok: false,
              error: `block_run_quality contiene un identificador de ejercicio inválido: "${exerciseId}".`,
            }
          }
          if (!completedMainIds.has(exerciseId)) {
            return {
              ok: false,
              error: `block_run_quality.${exerciseId}: solo se permite calidad de carrera en bloques completados de main_event.`,
            }
          }
          if (!isValidRunEffortQuality(quality)) {
            return {
              ok: false,
              error: `block_run_quality.${exerciseId}: valor de calidad de carrera no válido.`,
            }
          }
          validatedQuality[exerciseId] = quality
        }

        cleanBlockRunQuality = validatedQuality
      }
    }

    let cleanRetestPreset: RetestPreset | null | undefined = undefined
    if (input.retest_preset !== undefined) {
      if (input.retest_preset === null) {
        cleanRetestPreset = null
      } else if (!isValidRetestPreset(input.retest_preset)) {
        return {
          ok: false,
          error: 'retest_preset no es válido.',
        }
      } else {
        cleanRetestPreset = input.retest_preset
      }
    }

    let cleanBlockGps: BlockGpsMetricsMap | null = null
    if (
      input.block_gps_metrics !== undefined &&
      input.block_gps_metrics !== null
    ) {
      if (
        !isPlainObject(input.block_gps_metrics) ||
        hasForbiddenKeys(input.block_gps_metrics)
      ) {
        return {
          ok: false,
          error:
            'block_gps_metrics debe ser un objeto válido sin claves reservadas.',
        }
      }
      const rawGpsEntries = Object.entries(input.block_gps_metrics)
      if (rawGpsEntries.length > MAX_GPS_METRICS_ENTRIES) {
        return {
          ok: false,
          error: `block_gps_metrics supera el máximo permitido de ${MAX_GPS_METRICS_ENTRIES} entradas.`,
        }
      }
      if (rawGpsEntries.length > 0) {
        const sortedGpsEntries = [...rawGpsEntries].sort(([a], [b]) =>
          compareAscii(a, b),
        )
        const validatedGps: BlockGpsMetricsMap = {}
        for (const [exerciseId, metric] of sortedGpsEntries) {
          if (!BLOCK_REPS_KEY_REGEX.test(exerciseId)) {
            return {
              ok: false,
              error: `block_gps_metrics contiene un identificador de ejercicio inválido: "${exerciseId}".`,
            }
          }
          if (!completedMainIds.has(exerciseId)) {
            return {
              ok: false,
              error: `block_gps_metrics.${exerciseId}: solo se permiten métricas GPS en bloques completados de main_event.`,
            }
          }
          if (!isValidBlockGpsMetric(metric)) {
            return {
              ok: false,
              error: `block_gps_metrics.${exerciseId}: distancia y tiempo GPS fuera de rango válido.`,
            }
          }
          validatedGps[exerciseId] = {
            distance_m: metric.distance_m,
            duration_sec: metric.duration_sec,
          }
        }
        cleanBlockGps = validatedGps
      }
    }

    encodedNotes = encodeSessionIntensityNotes(
      input.notes,
      resolvedMainEventReps,
      cleanBlockReps,
      cleanBlockPaceDrops,
      cleanBlockRunQuality,
      cleanRetestPreset,
      cleanBlockGps,
    )
  }

  const record: WorkoutSessionLog = {
    id: input.id?.trim() || generateEntityId('session'),
    date: input.date,
    level_executed: input.level_executed,
    ...(input.check_in_id !== undefined
      ? { check_in_id: input.check_in_id.trim() }
      : {}),
    ...(input.equipment_profile_id !== undefined
      ? { equipment_profile_id: input.equipment_profile_id.trim() }
      : {}),
    blocks: cleanBlocks,
    completed_decompression: input.completed_decompression,
    post_session_feeling: input.post_session_feeling,
    ...(encodedNotes !== undefined ? { notes: encodedNotes } : {}),
  }

  try {
    await db.transaction('rw', db.workoutSessions, async () => {
      await db.workoutSessions.put(record)
    })
    return { ok: true, value: record }
  } catch (err) {
    return {
      ok: false,
      error: formatDbError(err, 'No se pudo guardar la sesión en IndexedDB'),
    }
  }
}

export async function listRecentWorkoutSessions(
  db: OrigoDatabase = origoDb,
  limit = 30,
): Promise<WorkoutSessionLog[]> {
  if (!Number.isFinite(limit) || limit <= 0) {
    return []
  }
  const all = await db.workoutSessions.toArray()
  return sortRecordsByDateDesc(all).slice(0, Math.floor(limit))
}

export async function listAllWorkoutSessions(
  db: OrigoDatabase = origoDb,
): Promise<WorkoutSessionLog[]> {
  const all = await db.workoutSessions.toArray()
  return sortRecordsByDateDesc(all)
}
