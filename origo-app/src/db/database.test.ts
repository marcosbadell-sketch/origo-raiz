import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_EQUIPMENT_PROFILES,
  normalizeAvailableEquipment,
} from '../data/defaultProfiles'
import { EXERCISES } from '../data/exercises'
import {
  computeCumulativeFatigue,
  evaluateBiologicalRhythm,
} from '../engine/biologicalRhythm'
import {
  buildWorkoutSessionLogInput,
  completeCurrentBlock,
  confirmPhaseReview,
  createHuntSessionState,
  endSessionEarly,
  startBlockNow,
} from '../engine/huntTimer'
import {
  computeSessionAverageRpe,
  parseSessionBlockReps,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRetestMarker,
  parseSessionRunQuality,
} from '../engine/sessionIntensity'
import {
  generateDailySession,
  type GeneratedSessionPlan,
} from '../engine/workoutGenerator'
import type {
  BodyCheckIn,
  BodyZoneStatusMap,
  UserEquipmentProfile,
  WorkoutBlock,
  WorkoutSessionLog,
} from '../types/domain'
import {
  BACKUP_APP_NAME,
  BACKUP_SCHEMA_VERSION,
  createBackupPayload,
  isStrictIsoDateString,
  parseAndValidateBackup,
  serializeBackupPayload,
} from './backup'
import {
  deleteEquipmentProfile,
  ensureDefaultProfiles,
  exportDatabaseBackup,
  generateEntityId,
  getDefaultEquipmentProfile,
  getLatestBodyCheckIn,
  importDatabaseBackup,
  listAllBodyCheckIns,
  listAllWorkoutSessions,
  listEquipmentProfiles,
  listRecentBodyCheckIns,
  listRecentWorkoutSessions,
  OrigoDatabase,
  saveBodyCheckIn,
  saveWorkoutSessionLog,
  setDefaultProfile,
  upsertEquipmentProfile,
} from './database'

const ALL_GREEN_ZONES: BodyZoneStatusMap = {
  neck: 0,
  shoulders: 0,
  elbows: 0,
  wrists: 0,
  lower_back: 0,
  hips: 0,
  knees: 0,
  ankles: 0,
  posterior_chain: 0,
  core: 0,
}

let dbCounter = 0
const createdDbs: OrigoDatabase[] = []

function createIsolatedDb(): OrigoDatabase {
  dbCounter += 1
  const db = new OrigoDatabase(`origo_test_db_${Date.now()}_${dbCounter}`)
  createdDbs.push(db)
  return db
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop()
    if (db) {
      await db.delete()
    }
  }
})

describe('ORIGO (RAÍZ) — Persistencia Local Dexie.js y Respaldo JSON (Etapa 1)', () => {
  it('siembra de forma idempotente los 4 perfiles base con exactamente un default (Parque)', async () => {
    const db = createIsolatedDb()

    const first = await ensureDefaultProfiles(db)
    const second = await ensureDefaultProfiles(db)

    expect(first).toHaveLength(DEFAULT_EQUIPMENT_PROFILES.length)
    expect(second).toHaveLength(4)
    expect(second.filter((p) => p.is_default)).toHaveLength(1)
    expect(second[0].id).toBe('profile-parque')
    expect(second[0].is_default).toBe(true)

    for (const profile of second) {
      expect(profile.available_equipment[0]).toBe('none')
    }
  })

  it('repara estados corruptos con 0 o >1 perfiles por defecto en ensureDefaultProfiles', async () => {
    const db = createIsolatedDb()
    await db.equipmentProfiles.bulkPut([
      {
        id: 'profile-b',
        name: 'Beta',
        available_equipment: ['rings'],
        is_default: true,
      },
      {
        id: 'profile-a',
        name: 'Alfa',
        available_equipment: ['pullup_bar'],
        is_default: true,
      },
    ])

    const repaired = await ensureDefaultProfiles(db)
    expect(repaired.filter((p) => p.is_default)).toHaveLength(1)
    expect(repaired.find((p) => p.is_default)?.id).toBe('profile-a')
    expect(repaired.every((p) => p.available_equipment[0] === 'none')).toBe(true)

    await db.equipmentProfiles.bulkPut(
      repaired.map((p) => ({ ...p, is_default: false })),
    )
    const repairedFromZero = await ensureDefaultProfiles(db)
    expect(repairedFromZero.filter((p) => p.is_default)).toHaveLength(1)
    expect(repairedFromZero.find((p) => p.is_default)?.id).toBe('profile-a')
  })

  it('garantiza normalización de equipamiento (none siempre primero, sin duplicados)', () => {
    expect(normalizeAvailableEquipment([])).toEqual(['none'])
    expect(
      normalizeAvailableEquipment(['rings', 'pullup_bar', 'rings', 'none']),
    ).toEqual(['none', 'rings', 'pullup_bar'])
  })

  it('soporta CRUD de UserEquipmentProfile preservando invariantes de negocio', async () => {
    const db = createIsolatedDb()
    await ensureDefaultProfiles(db)

    // Crear perfil nuevo sin 'none' explícito -> normalizado y activado por defecto
    const created = await upsertEquipmentProfile(db, {
      name: '  Patio Exterior  ',
      available_equipment: ['rings', 'parallettes'],
      is_default: true,
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    expect(created.value.name).toBe('Patio Exterior')
    expect(created.value.available_equipment).toEqual([
      'none',
      'rings',
      'parallettes',
    ])
    expect(created.value.is_default).toBe(true)

    const active = await getDefaultEquipmentProfile(db)
    expect(active.id).toBe(created.value.id)

    // Rechazar nombre vacío, >60 caracteres y duplicado case-insensitive
    const emptyName = await upsertEquipmentProfile(db, {
      name: '   ',
      available_equipment: ['none'],
    })
    expect(emptyName.ok).toBe(false)

    const tooLongName = await upsertEquipmentProfile(db, {
      name: 'A'.repeat(61),
      available_equipment: ['none'],
    })
    expect(tooLongName.ok).toBe(false)

    const duplicateName = await upsertEquipmentProfile(db, {
      name: 'patio exterior',
      available_equipment: ['none'],
    })
    expect(duplicateName.ok).toBe(false)

    // Editar el único perfil por defecto con is_default: false lo mantiene activo
    const editedSame = await upsertEquipmentProfile(db, {
      id: created.value.id,
      name: 'Patio Actualizado',
      available_equipment: ['rings'],
      is_default: false,
    })
    expect(editedSame.ok).toBe(true)
    if (!editedSame.ok) return
    expect(editedSame.value.is_default).toBe(true)

    // setDefaultProfile con id inexistente no muta la tabla
    const missingDefault = await setDefaultProfile(db, 'no-existe')
    expect(missingDefault.ok).toBe(false)
    expect((await getDefaultEquipmentProfile(db)).id).toBe(created.value.id)

    // Cambiar default a Casa
    const switched = await setDefaultProfile(db, 'profile-casa')
    expect(switched.ok).toBe(true)
    expect((await getDefaultEquipmentProfile(db)).id).toBe('profile-casa')

    // Eliminar perfil inexistente falla controladamente
    const missingDelete = await deleteEquipmentProfile(db, 'no-existe')
    expect(missingDelete.ok).toBe(false)

    // Eliminar el perfil activo (profile-casa) promueve por id ascendente
    const deletedActive = await deleteEquipmentProfile(db, 'profile-casa')
    expect(deletedActive.ok).toBe(true)
    const afterDelete = await listEquipmentProfiles(db)
    expect(afterDelete.filter((p) => p.is_default)).toHaveLength(1)
    expect(afterDelete.find((p) => p.id === 'profile-casa')).toBeUndefined()

    // No permitir borrar el último perfil restante
    for (const profile of afterDelete.slice(1)) {
      const del = await deleteEquipmentProfile(db, profile.id)
      expect(del.ok).toBe(true)
    }
    const lastRemaining = await listEquipmentProfiles(db)
    expect(lastRemaining).toHaveLength(1)
    const blocked = await deleteEquipmentProfile(db, lastRemaining[0].id)
    expect(blocked.ok).toBe(false)
  })

  it('persiste y consulta correctamente bodyCheckIns y workoutSessions por sus índices', async () => {
    const db = createIsolatedDb()

    const checkIn: BodyCheckIn = {
      id: 'ci-2026-11-30',
      date: '2026-11-30T07:30:00.000Z',
      sleep_quality: 4,
      perceived_energy: 5,
      zones_status: { ...ALL_GREEN_ZONES, posterior_chain: 1 },
      notes: 'Piernas ligeramente cargadas',
    }
    const session: WorkoutSessionLog = {
      id: 'sess-2026-11-30',
      date: '2026-11-30T08:00:00.000Z',
      level_executed: 3,
      check_in_id: checkIn.id,
      equipment_profile_id: 'profile-parque',
      blocks: [
        {
          phase: 'main_event',
          exercise_id: 'leon-pullups-passive-hang',
          planned_duration_sec: 90,
          actual_duration_sec: 84,
          stopping_criterion: 'technical_limit',
          rpe: 8,
          completed: true,
        },
      ],
      completed_decompression: true,
      post_session_feeling: 'vital_elastic',
    }

    await db.bodyCheckIns.put(checkIn)
    await db.workoutSessions.put(session)

    const level3Sessions = await db.workoutSessions
      .where('level_executed')
      .equals(3)
      .toArray()
    expect(level3Sessions).toHaveLength(1)
    expect(level3Sessions[0].id).toBe(session.id)

    const loadedCheckIn = await db.bodyCheckIns.get(checkIn.id)
    expect(loadedCheckIn?.zones_status.posterior_chain).toBe(1)
  })

  it('valida fechas ISO 8601 estrictas rechazando cadenas laxas o fechas inexistentes', () => {
    expect(isStrictIsoDateString('2026-11-30')).toBe(true)
    expect(isStrictIsoDateString('2026-11-30T08:00:00.000Z')).toBe(true)
    expect(isStrictIsoDateString('2026-11-30T08:00:00+01:00')).toBe(true)
    expect(isStrictIsoDateString('2026')).toBe(false)
    expect(isStrictIsoDateString('2026-02-31')).toBe(false)
    expect(isStrictIsoDateString('Nov 30, 2026')).toBe(false)
  })

  it('rechaza backups JSON corruptos o fuera de contrato sin mutar IndexedDB', async () => {
    const db = createIsolatedDb()
    await ensureDefaultProfiles(db)

    const validBase = createBackupPayload({
      equipmentProfiles: [
        {
          id: 'p1',
          name: 'Monte',
          available_equipment: ['none', 'hill_or_stairs'],
          is_default: true,
        },
      ],
      bodyCheckIns: [
        {
          id: 'ci-1',
          date: '2026-11-30T07:00:00.000Z',
          sleep_quality: 4,
          perceived_energy: 4,
          zones_status: ALL_GREEN_ZONES,
        },
      ],
      workoutSessions: [
        {
          id: 'ws-1',
          date: '2026-11-30T08:00:00.000Z',
          level_executed: 2,
          check_in_id: 'ci-1',
          equipment_profile_id: 'p1',
          blocks: [
            {
              phase: 'main_event',
              exercise_id: 'leon-hindu-pushups',
              planned_duration_sec: 75,
              actual_duration_sec: 70,
              stopping_criterion: 'technical_limit',
              rpe: 7,
              completed: true,
            },
          ],
          completed_decompression: true,
          post_session_feeling: 'energized',
        },
      ],
    })

    const invalidInputs: unknown[] = [
      '{malformed json',
      { ...validBase, app: 'OTRA APP' },
      { ...validBase, schema_version: 99 },
      { ...validBase, exported_at: '30/11/2026' },
      // Equipamiento fuera de contrato
      {
        ...validBase,
        data: {
          ...validBase.data,
          equipmentProfiles: [
            {
              id: 'p1',
              name: 'Bad',
              available_equipment: ['none', 'barbell_machine'],
              is_default: true,
            },
          ],
        },
      },
      // ID duplicado en perfiles
      {
        ...validBase,
        data: {
          ...validBase.data,
          equipmentProfiles: [
            validBase.data.equipmentProfiles[0],
            validBase.data.equipmentProfiles[0],
          ],
        },
      },
      // Clave extra en zones_status
      {
        ...validBase,
        data: {
          ...validBase.data,
          bodyCheckIns: [
            {
              ...validBase.data.bodyCheckIns[0],
              zones_status: { ...ALL_GREEN_ZONES, biceps_isolated: 2 },
            },
          ],
        },
      },
      // Campo opcional mal tipado en WorkoutSessionLog y WorkoutBlock
      {
        ...validBase,
        data: {
          ...validBase.data,
          workoutSessions: [
            {
              ...validBase.data.workoutSessions[0],
              check_in_id: 12345,
              blocks: [
                {
                  ...validBase.data.workoutSessions[0].blocks[0],
                  actual_duration_sec: -5,
                  completed: 'yes',
                },
              ],
            },
          ],
        },
      },
      // level_executed decimal y planned_duration_sec Infinity
      {
        ...validBase,
        data: {
          ...validBase.data,
          workoutSessions: [
            {
              ...validBase.data.workoutSessions[0],
              level_executed: 1.5,
              blocks: [
                {
                  ...validBase.data.workoutSessions[0].blocks[0],
                  planned_duration_sec: Number.POSITIVE_INFINITY,
                },
              ],
            },
          ],
        },
      },
      // Nivel 0 (Hibernación) con bloques no vacíos
      {
        ...validBase,
        data: {
          ...validBase.data,
          workoutSessions: [
            {
              ...validBase.data.workoutSessions[0],
              level_executed: 0,
            },
          ],
        },
      },
    ]

    for (const invalid of invalidInputs) {
      const check = parseAndValidateBackup(invalid)
      expect(check.ok).toBe(false)
      const importRes = await importDatabaseBackup(db, invalid, 'replace')
      expect(importRes.ok).toBe(false)
    }

    // IndexedDB permanece intacta con los 4 perfiles base
    const untouched = await listEquipmentProfiles(db)
    expect(untouched).toHaveLength(4)
    expect(untouched.find((p) => p.is_default)?.id).toBe('profile-parque')
  })

  it('ejecuta round-trip atómico en modo replace y en modo merge con reglas deterministas de default', async () => {
    const db = createIsolatedDb()
    await ensureDefaultProfiles(db)

    const customProfile: UserEquipmentProfile = {
      id: 'profile-bosque',
      name: 'Bosque',
      available_equipment: ['none', 'odd_object', 'hill_or_stairs'],
      is_default: true,
    }
    await upsertEquipmentProfile(db, customProfile)

    const checkIn: BodyCheckIn = {
      id: 'ci-bosque',
      date: '2026-11-30T08:15:00.000Z',
      sleep_quality: 5,
      perceived_energy: 4,
      zones_status: ALL_GREEN_ZONES,
    }
    const session: WorkoutSessionLog = {
      id: 'sess-bosque',
      date: '2026-11-30T08:40:00.000Z',
      level_executed: 0,
      check_in_id: checkIn.id,
      equipment_profile_id: customProfile.id,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: 'steady',
      notes: 'Día de hibernación programada',
    }
    await db.bodyCheckIns.put(checkIn)
    await db.workoutSessions.put(session)

    const exportedJson = await exportDatabaseBackup(db)
    const parsed = parseAndValidateBackup(exportedJson)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.payload.app).toBe(BACKUP_APP_NAME)
      expect(parsed.payload.schema_version).toBe(BACKUP_SCHEMA_VERSION)
      expect(parsed.payload.data.equipmentProfiles).toHaveLength(5)
    }

    // 1. Modo replace en base nueva restaura instantánea exacta
    const dbReplace = createIsolatedDb()
    await ensureDefaultProfiles(dbReplace)
    await upsertEquipmentProfile(dbReplace, {
      id: 'profile-temporal',
      name: 'Temporal',
      available_equipment: ['none'],
    })

    const replaceResult = await importDatabaseBackup(
      dbReplace,
      exportedJson,
      'replace',
    )
    expect(replaceResult.ok).toBe(true)
    const replacedProfiles = await listEquipmentProfiles(dbReplace)
    expect(replacedProfiles.some((p) => p.id === 'profile-temporal')).toBe(false)
    expect(replacedProfiles.some((p) => p.id === 'profile-bosque')).toBe(true)
    expect((await getDefaultEquipmentProfile(dbReplace)).id).toBe('profile-bosque')
    expect(await dbReplace.bodyCheckIns.count()).toBe(1)
    expect(await dbReplace.workoutSessions.count()).toBe(1)

    // 2. Modo replace con equipmentProfiles vacío re-siembra defaults
    const emptyProfilesJson = serializeBackupPayload(
      createBackupPayload({
        equipmentProfiles: [],
        bodyCheckIns: [],
        workoutSessions: [],
      }),
    )
    const replaceEmptyRes = await importDatabaseBackup(
      dbReplace,
      emptyProfilesJson,
      'replace',
    )
    expect(replaceEmptyRes.ok).toBe(true)
    expect(await dbReplace.equipmentProfiles.count()).toBe(4)

    // 3. Modo replace con múltiples defaults o cero defaults resuelve deterministamente
    const multiDefaultJson = serializeBackupPayload(
      createBackupPayload({
        equipmentProfiles: [
          {
            id: 'p-z',
            name: 'Zeta',
            available_equipment: ['rings'],
            is_default: true,
          },
          {
            id: 'p-a',
            name: 'Alfa',
            available_equipment: [],
            is_default: true,
          },
        ],
        bodyCheckIns: [],
        workoutSessions: [],
      }),
    )
    await importDatabaseBackup(dbReplace, multiDefaultJson, 'replace')
    expect((await getDefaultEquipmentProfile(dbReplace)).id).toBe('p-z')

    const zeroDefaultJson = serializeBackupPayload(
      createBackupPayload({
        equipmentProfiles: [
          {
            id: 'p-z',
            name: 'Zeta',
            available_equipment: ['none'],
            is_default: false,
          },
          {
            id: 'p-a',
            name: 'Alfa',
            available_equipment: ['none'],
            is_default: false,
          },
        ],
        bodyCheckIns: [],
        workoutSessions: [],
      }),
    )
    await importDatabaseBackup(dbReplace, zeroDefaultJson, 'replace')
    expect((await getDefaultEquipmentProfile(dbReplace)).id).toBe('p-a')

    // 4. Modo merge conserva registros locales y mantiene default local si backup no marca ninguno
    const dbMerge = createIsolatedDb()
    await ensureDefaultProfiles(dbMerge)
    await setDefaultProfile(dbMerge, 'profile-casa')

    const mergeResNoDefault = await importDatabaseBackup(
      dbMerge,
      zeroDefaultJson,
      'merge',
    )
    expect(mergeResNoDefault.ok).toBe(true)
    const mergedProfiles = await listEquipmentProfiles(dbMerge)
    expect(mergedProfiles.some((p) => p.id === 'profile-parque')).toBe(true)
    expect(mergedProfiles.some((p) => p.id === 'p-z')).toBe(true)
    expect((await getDefaultEquipmentProfile(dbMerge)).id).toBe('profile-casa')

    // 5. Modo merge en BD vacía con backup vacío siembra los 4 perfiles base
    const dbEmptyMerge = createIsolatedDb()
    const emptyMergeRes = await importDatabaseBackup(
      dbEmptyMerge,
      emptyProfilesJson,
      'merge',
    )
    expect(emptyMergeRes.ok).toBe(true)
    expect(await dbEmptyMerge.equipmentProfiles.count()).toBe(4)
  })
})

describe('ORIGO (RAÍZ) — Persistencia de Check-in y Sesiones en Dexie (Etapa 2)', () => {
  it('valida, persiste y ordena cronológicamente bodyCheckIns con offsets ISO mixtos y desempate determinista', async () => {
    const db = createIsolatedDb()

    // Check-in válido con id solo espacios -> auto-generado
    const savedAuto = await saveBodyCheckIn(db, {
      id: '   ',
      date: '2026-12-01T09:00:00+01:00', // 08:00:00Z
      sleep_quality: 4,
      perceived_energy: 5,
      zones_status: ALL_GREEN_ZONES,
      notes: 'Fresco al despertar',
    })
    expect(savedAuto.ok).toBe(true)
    if (!savedAuto.ok) return
    expect(savedAuto.value.id.startsWith('checkin-')).toBe(true)

    // Formatos ISO mixtos (Z vs .500Z vs +01:00) y mismo timestamp con distinto id
    const savedEarlier = await saveBodyCheckIn(db, {
      id: 'ci-a',
      date: '2026-12-01T08:00:00.500Z',
      sleep_quality: 3,
      perceived_energy: 4,
      zones_status: { ...ALL_GREEN_ZONES, knees: 2 },
    })
    const savedSameTsB = await saveBodyCheckIn(db, {
      id: 'ci-b',
      date: '2026-12-01T08:00:00.500Z',
      sleep_quality: 5,
      perceived_energy: 5,
      zones_status: ALL_GREEN_ZONES,
    })
    expect(savedEarlier.ok).toBe(true)
    expect(savedSameTsB.ok).toBe(true)

    const listed = await listRecentBodyCheckIns(db, 10)
    expect(listed.map((c) => c.id)).toEqual(['ci-b', 'ci-a', savedAuto.value.id])

    const latest = await getLatestBodyCheckIn(db)
    expect(latest?.id).toBe('ci-b')

    expect(await listRecentBodyCheckIns(db, 0)).toEqual([])
    expect(await listRecentBodyCheckIns(db, -5)).toEqual([])

    // Rechazos de validación en paridad con backup.ts
    const badDate = await saveBodyCheckIn(db, {
      date: '2026-02-30',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: ALL_GREEN_ZONES,
    })
    expect(badDate.ok).toBe(false)

    const badSleep = await saveBodyCheckIn(db, {
      date: '2026-12-01T10:00:00.000Z',
      sleep_quality: 6 as never,
      perceived_energy: 4,
      zones_status: ALL_GREEN_ZONES,
    })
    expect(badSleep.ok).toBe(false)

    const extraZone = await saveBodyCheckIn(db, {
      date: '2026-12-01T10:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: { ...ALL_GREEN_ZONES, biceps: 1 } as never,
    })
    expect(extraZone.ok).toBe(false)

    const missingZone = { ...ALL_GREEN_ZONES } as Record<string, unknown>
    delete missingZone.core
    const badMissing = await saveBodyCheckIn(db, {
      date: '2026-12-01T10:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: missingZone as never,
    })
    expect(badMissing.ok).toBe(false)

    // Excepción controlada sobre base cerrada
    db.close()
    const closedResult = await saveBodyCheckIn(db, {
      date: '2026-12-01T11:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: ALL_GREEN_ZONES,
    })
    expect(closedResult.ok).toBe(false)
  })

  it('valida y persiste workoutSessions (Niveles 0..3, intensidad real idempotente, paridad con backup.ts y cierre de BD)', async () => {
    const db = createIsolatedDb()

    const sampleBlocks: WorkoutBlock[] = [
      {
        phase: 'stalking_dns',
        exercise_id: 'exp-dns-three-month-supine',
        planned_duration_sec: 60,
        stopping_criterion: 'breath_flow',
        completed: true,
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-hindu-pushups',
        planned_duration_sec: 90,
        stopping_criterion: 'technical_limit',
        completed: true,
      },
      {
        phase: 'feline_decompression',
        exercise_id: 'exp-feline-constructive-rest',
        planned_duration_sec: 60,
        stopping_criterion: 'breath_flow',
        completed: true,
      },
    ]

    // Nivel 3 con main_event_reps y session_rpe aplicados a main_event
    const savedL3 = await saveWorkoutSessionLog(db, {
      id: 'sess-l3-1',
      date: '2026-12-01T10:00:00.000Z',
      level_executed: 3,
      check_in_id: 'ci-1',
      equipment_profile_id: 'profile-parque',
      blocks: sampleBlocks,
      completed_decompression: true,
      post_session_feeling: 'vital_elastic',
      notes: 'Fluido en el parque',
      main_event_reps: 58,
      session_rpe: 8,
    })
    expect(savedL3.ok).toBe(true)
    if (!savedL3.ok) return
    expect(parseSessionIntensityNotes(savedL3.value.notes)).toEqual({
      user_notes: 'Fluido en el parque',
      main_event_reps: 58,
    })
    expect(computeSessionAverageRpe(savedL3.value.blocks)).toBe(8)
    expect(savedL3.value.blocks[0].rpe).toBeUndefined()
    expect(savedL3.value.blocks[1].rpe).toBe(8)

    // Actualización idempotente sin duplicar el marcador en notes
    const updatedL3 = await saveWorkoutSessionLog(db, {
      id: 'sess-l3-1',
      date: '2026-12-01T10:00:00.000Z',
      level_executed: 3,
      blocks: savedL3.value.blocks,
      completed_decompression: true,
      post_session_feeling: 'energized',
      notes: savedL3.value.notes,
      main_event_reps: 62,
    })
    expect(updatedL3.ok).toBe(true)
    if (!updatedL3.ok) return
    expect(
      (updatedL3.value.notes?.match(/\[origo:intensity/g) ?? []).length,
    ).toBe(1)
    expect(parseSessionIntensityNotes(updatedL3.value.notes).main_event_reps).toBe(
      62,
    )

    // Nivel 0 válido sanea marcadores residuales en notes
    const savedL0 = await saveWorkoutSessionLog(db, {
      id: 'sess-l0-1',
      date: '2026-12-01T12:00:00+02:00', // 10:00:00Z igual que sess-l3-1 -> desempate id desc
      level_executed: 0,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: 'steady',
      notes: 'Descanso total\n[origo:intensity v=1 reps=40]',
    })
    expect(savedL0.ok).toBe(true)
    if (!savedL0.ok) return
    expect(savedL0.value.notes).toBe('Descanso total')
    expect(savedL0.value.blocks).toEqual([])

    const ordered = await listRecentWorkoutSessions(db, 10)
    expect(ordered.map((s) => s.id)).toEqual(['sess-l3-1', 'sess-l0-1'])
    expect(await listRecentWorkoutSessions(db, 0)).toEqual([])

    // Rechazos de paridad con backup.ts y reglas Nivel 0
    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 2,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 2,
          check_in_id: '   ',
          blocks: sampleBlocks,
          completed_decompression: true,
          post_session_feeling: 'steady',
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 2,
          blocks: [{ ...sampleBlocks[0], actual_duration_sec: -1 }],
          completed_decompression: true,
          post_session_feeling: 'steady',
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 0,
          blocks: sampleBlocks,
          completed_decompression: true,
          post_session_feeling: 'steady',
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          main_event_reps: 20,
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: '2026-12-01T11:00:00.000Z',
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          session_rpe: 6,
        })
      ).ok,
    ).toBe(false)

    // Error controlado sobre BD cerrada
    db.close()
    const closedRes = await saveWorkoutSessionLog(db, {
      date: '2026-12-01T12:00:00.000Z',
      level_executed: 0,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: 'steady',
    })
    expect(closedRes.ok).toBe(false)
  })

  it('integra round-trip saveBodyCheckIn + saveWorkoutSessionLog -> backup JSON v1 -> generateDailySession (< 48 h bloquea Nivel 3)', async () => {
    const dbSource = createIsolatedDb()
    await ensureDefaultProfiles(dbSource)

    const huntDate = '2026-12-01T08:00:00.000Z'
    const ciSaved = await saveBodyCheckIn(dbSource, {
      date: huntDate,
      sleep_quality: 5,
      perceived_energy: 5,
      zones_status: ALL_GREEN_ZONES,
    })
    expect(ciSaved.ok).toBe(true)
    if (!ciSaved.ok) return

    const huntPlan = generateDailySession({
      check_in: ciSaved.value,
      recent_sessions: [],
      available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
      catalog: EXERCISES,
      now_iso: huntDate,
    })
    expect(huntPlan.effective_level).toBe(3)

    const sessionSaved = await saveWorkoutSessionLog(dbSource, {
      date: huntDate,
      level_executed: 3,
      check_in_id: ciSaved.value.id,
      equipment_profile_id: 'profile-parque',
      blocks: huntPlan.blocks.map((b) => ({ ...b, completed: true })),
      completed_decompression: true,
      post_session_feeling: 'vital_elastic',
      notes: 'Caza impecable',
      main_event_reps: 55,
      session_rpe: 8,
    })
    expect(sessionSaved.ok).toBe(true)

    const exportedJson = await exportDatabaseBackup(dbSource)
    expect(parseAndValidateBackup(exportedJson).ok).toBe(true)

    const dbTarget = createIsolatedDb()
    const imported = await importDatabaseBackup(dbTarget, exportedJson, 'replace')
    expect(imported.ok).toBe(true)

    const restoredSessions = await listRecentWorkoutSessions(dbTarget, 30)
    expect(restoredSessions).toHaveLength(1)
    expect(
      parseSessionIntensityNotes(restoredSessions[0].notes).main_event_reps,
    ).toBe(55)
    expect(computeSessionAverageRpe(restoredSessions[0].blocks)).toBe(8)

    // 24 h después: el motor bloquea Nivel 3 automáticamente
    const nextDayIso = '2026-12-02T08:00:00.000Z'
    const nextPlan = generateDailySession({
      check_in: {
        id: 'ci-next-day',
        date: nextDayIso,
        sleep_quality: 5,
        perceived_energy: 5,
        zones_status: ALL_GREEN_ZONES,
      },
      recent_sessions: restoredSessions,
      available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
      catalog: EXERCISES,
      now_iso: nextDayIso,
    })

    expect(nextPlan.effective_level).toBeLessThan(3)
    expect(nextPlan.rhythm.level3_window_status).toBe('blocked_under_48h')
    expect(nextPlan.rhythm.hours_remaining_for_level3).toBe(24)
  })
})

describe('Etapa 3 — Autoguardado, repeticiones por ejercicio y upsert del Cronómetro de Caza', () => {
  function makeControlledL3Plan(
    nowIso: string,
    blocks: WorkoutBlock[],
  ): GeneratedSessionPlan {
    const base = generateDailySession({
      check_in: {
        id: 'ci-etapa3-seed',
        date: nowIso,
        sleep_quality: 5,
        perceived_energy: 5,
        zones_status: ALL_GREEN_ZONES,
      },
      recent_sessions: [],
      available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
      catalog: EXERCISES,
      now_iso: nowIso,
    })

    return {
      ...base,
      generated_at: nowIso,
      effective_level: 3,
      blocks,
      traces: blocks.map((b, idx) => ({
        phase: b.phase,
        slot_label: `Bloque ${idx + 1}`,
        exercise_id: b.exercise_id,
        selection_source: 'direct_slot',
        triggered_by_zones: [],
        reason: 'Prueba Etapa 3',
      })),
      estimated_duration_sec: blocks.reduce(
        (sum, b) => sum + b.planned_duration_sec,
        0,
      ),
    }
  }

  it('autoguarda Nivel 3 con tiempos reales, aplica upsert idempotente con block_reps, limpia marcadores y pasa backup JSON v1', async () => {
    const db = createIsolatedDb()
    await ensureDefaultProfiles(db)

    const startIso = '2026-12-07T09:00:00.000Z'
    const startMs = Date.parse(startIso)
    const plan = makeControlledL3Plan(startIso, [
      {
        phase: 'stalking_dns',
        exercise_id: 'exp-dns-three-month-supine',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-pullups-passive-hang',
        planned_duration_sec: 45,
        stopping_criterion: 'velocity_drop',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-continuous-squats',
        planned_duration_sec: 50,
        stopping_criterion: 'velocity_drop',
      },
      {
        phase: 'feline_decompression',
        exercise_id: 'feline-knight-psoas-lunge',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
    ])

    const sessionId = generateEntityId('session')
    expect(sessionId.startsWith('session-')).toBe(true)

    let state = createHuntSessionState({
      plan,
      sessionId,
      nowMs: startMs,
      checkInId: 'ci-live-1',
      equipmentProfileId: 'profile-parque',
    })

    // Recorrer las 3 fases con tiempos reales medidos (28 s, 32 s, 41 s, 30 s) y confirmación de phase_review al cierre de cada fase
    state = completeCurrentBlock(startBlockNow(state, startMs).state, startMs + 28_000).state
    expect(state.status).toBe('phase_review')
    state = confirmPhaseReview(state, startMs + 30_000, undefined, 'immediate').state
    // Fase 2 encadena fluidamente bloque 1 -> bloque 2 y se detiene en phase_review al cierre de Fase 2
    state = completeCurrentBlock(state, startMs + 62_000).state
    expect(state.status).toBe('preparing')
    state = completeCurrentBlock(startBlockNow(state, startMs + 65_000).state, startMs + 106_000).state
    expect(state.status).toBe('phase_review')
    state = confirmPhaseReview(state, startMs + 110_000, undefined, 'immediate').state
    // Fase 3 se detiene en phase_review antes del cierre global
    state = completeCurrentBlock(state, startMs + 140_000).state
    expect(state.status).toBe('phase_review')
    state = confirmPhaseReview(state, startMs + 142_000).state
    expect(state.status).toBe('completed')

    const finishedIso = new Date(state.finished_at_ms!).toISOString()

    // 1) Autoguardado inicial ('steady', completed_decompression: true, tiempos reales)
    const initialInput = buildWorkoutSessionLogInput(state, finishedIso)
    const autoSaved = await saveWorkoutSessionLog(db, initialInput)
    expect(autoSaved.ok).toBe(true)
    if (!autoSaved.ok) return

    expect(await db.workoutSessions.count()).toBe(1)
    expect(autoSaved.value.post_session_feeling).toBe('steady')
    expect(autoSaved.value.completed_decompression).toBe(true)
    expect(autoSaved.value.blocks.map((b) => b.actual_duration_sec)).toEqual([
      28, 32, 41, 30,
    ])
    expect(autoSaved.value.blocks.every((b) => b.completed === true)).toBe(true)

    // 2) Upsert idempotente de ajustes con el mismo id y date (cobertura completa 14 + 28 = 42)
    const adjustedInput = buildWorkoutSessionLogInput(state, finishedIso, {
      post_session_feeling: 'vital_elastic',
      session_rpe: 7,
      block_reps: {
        'leon-pullups-passive-hang': 14,
        'leon-continuous-squats': 28,
      },
      notes: 'Caza eléctrica y limpia',
    })
    const upserted = await saveWorkoutSessionLog(db, adjustedInput)
    expect(upserted.ok).toBe(true)
    if (!upserted.ok) return

    expect(await db.workoutSessions.count()).toBe(1)
    expect(parseSessionBlockReps(upserted.value.notes)).toEqual({
      'leon-pullups-passive-hang': 14,
      'leon-continuous-squats': 28,
    })
    expect(parseSessionIntensityNotes(upserted.value.notes)).toEqual({
      user_notes: 'Caza eléctrica y limpia',
      main_event_reps: 42,
    })
    expect(computeSessionAverageRpe(upserted.value.blocks)).toBe(7)

    // 3) Exportar -> validar -> restaurar en backup JSON v1 preserva block_reps y main_event_reps
    const backupJson = await exportDatabaseBackup(db)
    const validated = parseAndValidateBackup(backupJson)
    expect(validated.ok).toBe(true)
    if (validated.ok) {
      expect(validated.payload.schema_version).toBe(1)
    }

    const restoredDb = createIsolatedDb()
    const imported = await importDatabaseBackup(restoredDb, backupJson, 'replace')
    expect(imported.ok).toBe(true)
    const restoredList = await listRecentWorkoutSessions(restoredDb, 10)
    expect(restoredList).toHaveLength(1)
    expect(parseSessionBlockReps(restoredList[0].notes)).toEqual({
      'leon-pullups-passive-hang': 14,
      'leon-continuous-squats': 28,
    })
    expect(parseSessionIntensityNotes(restoredList[0].notes).main_event_reps).toBe(42)

    // 4) Tercer upsert limpiando session_rpe, block_reps y main_event_reps -> elimina rpe y ambos marcadores
    const clearedInput = buildWorkoutSessionLogInput(state, finishedIso, {
      post_session_feeling: 'steady',
      session_rpe: null,
      block_reps: null,
      main_event_reps: null,
      notes: 'Solo nota limpia',
    })
    const cleared = await saveWorkoutSessionLog(db, clearedInput)
    expect(cleared.ok).toBe(true)
    if (!cleared.ok) return

    expect(await db.workoutSessions.count()).toBe(1)
    expect(cleared.value.notes).toBe('Solo nota limpia')
    expect(parseSessionBlockReps(cleared.value.notes)).toEqual({})
    expect(parseSessionIntensityNotes(cleared.value.notes)).toEqual({
      user_notes: 'Solo nota limpia',
      main_event_reps: null,
    })
    expect(computeSessionAverageRpe(cleared.value.blocks)).toBeNull()
  })

  it('protege sesiones mixtas/parciales Nivel 3 contra descuento -6 en biologicalRhythm y rechaza block_reps inválidos', async () => {
    const db = createIsolatedDb()

    const startIso = '2026-12-07T08:00:00.000Z'
    const startMs = Date.parse(startIso)
    const mixedPlan = makeControlledL3Plan(startIso, [
      {
        phase: 'stalking_dns',
        exercise_id: 'exp-dns-three-month-supine',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-predator-sprint',
        planned_duration_sec: 30,
        stopping_criterion: 'elastic_freshness',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-pullups-passive-hang',
        planned_duration_sec: 120,
        stopping_criterion: 'velocity_drop',
      },
      {
        phase: 'feline_decompression',
        exercise_id: 'feline-knight-psoas-lunge',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
    ])

    let state = createHuntSessionState({
      plan: mixedPlan,
      sessionId: 'session-mixed-safety',
      nowMs: startMs,
    })
    state = completeCurrentBlock(startBlockNow(state, startMs).state, startMs + 30_000).state
    expect(state.status).toBe('phase_review')
    state = confirmPhaseReview(state, startMs + 31_000, undefined, 'immediate').state
    // Fase 2: sprint -> encadena fluidamente a dominadas -> phase_review de Fase 2
    state = completeCurrentBlock(state, startMs + 61_000).state
    expect(state.status).toBe('preparing')
    state = completeCurrentBlock(startBlockNow(state, startMs + 62_000).state, startMs + 182_000).state
    expect(state.status).toBe('phase_review')
    state = confirmPhaseReview(state, startMs + 183_000, {
      block_reps: { 'leon-pullups-passive-hang': 14 },
      block_pace_drops: { 'leon-predator-sprint': 2 },
      block_run_quality: { 'leon-predator-sprint': 'moderate_drop' },
    }).state
    // Salida anticipada tras main_event (completed_decompression: false)
    state = endSessionEarly(state, startMs + 185_000).state

    const finishedIso = new Date(state.finished_at_ms!).toISOString()

    // Guardar sesión mixta (sprint con 2 cortes + moderate_drop + 14 dominadas < high=50) -> main_event_reps: null
    const mixedInput = buildWorkoutSessionLogInput(state, finishedIso, {
      post_session_feeling: 'fatigued',
      session_rpe: 9,
      notes: 'Mixta potente',
    })
    expect(mixedInput.main_event_reps).toBeNull()
    expect(mixedInput.block_reps).toEqual({ 'leon-pullups-passive-hang': 14 })
    expect(mixedInput.block_pace_drops).toEqual({ 'leon-predator-sprint': 2 })
    expect(mixedInput.block_run_quality).toEqual({
      'leon-predator-sprint': 'moderate_drop',
    })
    const savedMixed = await saveWorkoutSessionLog(db, mixedInput)
    expect(savedMixed.ok).toBe(true)
    if (!savedMixed.ok) return

    expect(parseSessionBlockReps(savedMixed.value.notes)).toEqual({
      'leon-pullups-passive-hang': 14,
    })
    expect(parseSessionPaceDrops(savedMixed.value.notes)).toEqual({
      'leon-predator-sprint': 2,
    })
    expect(parseSessionRunQuality(savedMixed.value.notes)).toEqual({
      'leon-predator-sprint': 'moderate_drop',
    })
    expect(parseSessionIntensityNotes(savedMixed.value.notes)).toEqual({
      user_notes: 'Mixta potente',
      main_event_reps: null,
    })
    expect(savedMixed.value.notes?.includes('[origo:intensity')).toBe(false)

    // Backup JSON v1 preserva block_pace_drops y block_run_quality sin alterar schema_version: 1
    const mixedBackup = await exportDatabaseBackup(db)
    expect(parseAndValidateBackup(mixedBackup).ok).toBe(true)
    const dbRestoredDrops = createIsolatedDb()
    expect(
      (await importDatabaseBackup(dbRestoredDrops, mixedBackup, 'replace')).ok,
    ).toBe(true)
    const restoredMixed = await listRecentWorkoutSessions(dbRestoredDrops, 5)
    expect(parseSessionPaceDrops(restoredMixed[0].notes)).toEqual({
      'leon-predator-sprint': 2,
    })
    expect(parseSessionRunQuality(restoredMixed[0].notes)).toEqual({
      'leon-predator-sprint': 'moderate_drop',
    })

    // Rechazos de block_pace_drops y block_run_quality en Nivel 0, valor inválido o bloque fuera de main_event
    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: startIso,
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          block_pace_drops: { 'leon-predator-sprint': 0 },
        })
      ).ok,
    ).toBe(false)
    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: startIso,
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          block_run_quality: { 'leon-predator-sprint': 'sharp' },
        })
      ).ok,
    ).toBe(false)
    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-pace-drop-range',
          block_pace_drops: { 'leon-predator-sprint': 51 },
        })
      ).ok,
    ).toBe(false)
    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-pace-drop-phase',
          block_pace_drops: { 'exp-dns-three-month-supine': 1 },
        })
      ).ok,
    ).toBe(false)
    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-run-quality-val',
          block_run_quality: { 'leon-predator-sprint': 'bogus' as never },
        })
      ).ok,
    ).toBe(false)

    // También cuando main_event_reps es undefined en sesión mixta -> deriva null automáticamente
    const savedUndefined = await saveWorkoutSessionLog(db, {
      ...mixedInput,
      id: 'session-mixed-undef',
      main_event_reps: undefined,
    })
    expect(savedUndefined.ok).toBe(true)
    if (savedUndefined.ok) {
      expect(
        parseSessionIntensityNotes(savedUndefined.value.notes).main_event_reps,
      ).toBeNull()
    }

    // Rechaza si se fuerza explícitamente main_event_reps: 14 en sesión mixta (< high)
    const forcedLow = await saveWorkoutSessionLog(db, {
      ...mixedInput,
      id: 'session-mixed-forced-low',
      main_event_reps: 14,
    })
    expect(forcedLow.ok).toBe(false)

    // Verificar a 50 h que evaluateBiologicalRhythm mantiene extended_to_72h_by_fatigue (sin crédito -6)
    const fiftyHoursLater = new Date(
      Date.parse(finishedIso) + 50 * 3_600_000,
    ).toISOString()
    const rhythm50h = evaluateBiologicalRhythm({
      check_in: {
        sleep_quality: 5,
        perceived_energy: 5,
        zones_status: ALL_GREEN_ZONES,
      },
      recent_sessions: [savedMixed.value],
      catalog: EXERCISES,
      now_iso: fiftyHoursLater,
    })
    expect(rhythm50h.level3_window_status).toBe('extended_to_72h_by_fatigue')
    expect(rhythm50h.max_allowed_level).toBe(2)

    // Rechazos estrictos de block_reps: Nivel 0 (objeto, array, número), ausente de main_event, bloque saltado, rango y suma contradictoria
    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: startIso,
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          block_reps: { 'leon-pullups-passive-hang': 10 },
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: startIso,
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          block_reps: [] as never,
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          date: startIso,
          level_executed: 0,
          blocks: [],
          completed_decompression: true,
          post_session_feeling: 'steady',
          block_reps: 123 as never,
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-phase-key',
          block_reps: { 'exp-dns-three-month-supine': 10 },
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-skipped-block',
          blocks: mixedInput.blocks.map((b) =>
            b.exercise_id === 'leon-pullups-passive-hang' ? { ...b, completed: false } : b,
          ),
          block_reps: { 'leon-pullups-passive-hang': 14 },
        })
      ).ok,
    ).toBe(false)

    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-range-reps',
          block_reps: { 'leon-pullups-passive-hang': 501 },
        })
      ).ok,
    ).toBe(false)

    // Cobertura completa pero main_event_reps numérico contradictorio
    expect(
      (
        await saveWorkoutSessionLog(db, {
          ...mixedInput,
          id: 'bad-contradictory-total',
          block_reps: {
            'leon-predator-sprint': 10,
            'leon-pullups-passive-hang': 14,
          },
          main_event_reps: 99,
        })
      ).ok,
    ).toBe(false)
  })

  it('integra evaluateBiologicalRhythm sobre sesión Nivel 3 autoguardada (< 48 h) y sesión parcial (mainEventSec real + penalización +12)', async () => {
    const db = createIsolatedDb()

    const startIso = '2026-12-07T07:00:00.000Z'
    const startMs = Date.parse(startIso)
    const plan = makeControlledL3Plan(startIso, [
      {
        phase: 'stalking_dns',
        exercise_id: 'exp-dns-three-month-supine',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-pullups-passive-hang',
        planned_duration_sec: 120,
        stopping_criterion: 'velocity_drop',
      },
      {
        phase: 'main_event',
        exercise_id: 'leon-continuous-squats',
        planned_duration_sec: 120,
        stopping_criterion: 'velocity_drop',
      },
      {
        phase: 'feline_decompression',
        exercise_id: 'feline-knight-psoas-lunge',
        planned_duration_sec: 30,
        stopping_criterion: 'breath_flow',
      },
    ])

    // Sesión completa autoguardada -> bloquea < 48 h inmediatamente
    let fullState = createHuntSessionState({
      plan,
      sessionId: 'session-auto-full',
      nowMs: startMs,
    })
    fullState = completeCurrentBlock(startBlockNow(fullState, startMs).state, startMs + 30_000).state
    fullState = confirmPhaseReview(fullState, startMs + 31_000, undefined, 'immediate').state
    fullState = completeCurrentBlock(fullState, startMs + 151_000).state
    fullState = completeCurrentBlock(startBlockNow(fullState, startMs + 152_000).state, startMs + 272_000).state
    fullState = confirmPhaseReview(fullState, startMs + 273_000, undefined, 'immediate').state
    fullState = completeCurrentBlock(fullState, startMs + 303_000).state
    fullState = confirmPhaseReview(fullState, startMs + 304_000).state

    const fullIso = new Date(fullState.finished_at_ms!).toISOString()
    const fullSaved = await saveWorkoutSessionLog(
      db,
      buildWorkoutSessionLogInput(fullState, fullIso),
    )
    expect(fullSaved.ok).toBe(true)
    if (!fullSaved.ok) return

    const twoHoursLater = new Date(Date.parse(fullIso) + 2 * 3_600_000).toISOString()
    const rhythmUnder48h = evaluateBiologicalRhythm({
      check_in: {
        sleep_quality: 5,
        perceived_energy: 5,
        zones_status: ALL_GREEN_ZONES,
      },
      recent_sessions: [fullSaved.value],
      catalog: EXERCISES,
      now_iso: twoHoursLater,
    })
    expect(rhythmUnder48h.level3_window_status).toBe('blocked_under_48h')
    expect(rhythmUnder48h.max_allowed_level).toBe(2)

    // Sesión parcial (1er main_event cortado a 20 s, 2º no ejecutado, sin Fase 3 -> completed_decompression: false)
    let partialState = createHuntSessionState({
      plan,
      sessionId: 'session-auto-partial',
      nowMs: startMs,
    })
    partialState = completeCurrentBlock(startBlockNow(partialState, startMs).state, startMs + 30_000).state
    partialState = confirmPhaseReview(partialState, startMs + 31_000, undefined, 'immediate').state
    partialState = completeCurrentBlock(partialState, startMs + 51_000).state
    partialState = endSessionEarly(partialState, startMs + 52_000).state

    const partialIso = new Date(partialState.finished_at_ms!).toISOString()
    const partialSaved = await saveWorkoutSessionLog(
      db,
      buildWorkoutSessionLogInput(partialState, partialIso),
    )
    expect(partialSaved.ok).toBe(true)
    if (!partialSaved.ok) return

    const catalogById = new Map(EXERCISES.map((ex) => [ex.id, ex]))
    const fullFatigue = computeCumulativeFatigue(
      [fullSaved.value],
      catalogById,
      twoHoursLater,
    )
    const partialFatigue = computeCumulativeFatigue(
      [partialSaved.value],
      catalogById,
      twoHoursLater,
    )

    // mainEventSec real reducido -> menor carga sistémica, pero penalización +12 (ponderada por recency 0.72 -> +9) en recovery_modifier
    expect(partialFatigue.systemic_load).toBeLessThan(fullFatigue.systemic_load)
    expect(partialFatigue.recovery_modifier).toBeGreaterThan(
      fullFatigue.recovery_modifier,
    )
    expect(partialSaved.value.completed_decompression).toBe(false)
  })
})

describe('Etapa 4 — Lectura histórica completa y marcador retrocompatible [origo:retest v=1]', () => {
  it('lista historial completo de check-ins y sesiones y persiste retest_preset con compatibilidad backup JSON v1', async () => {
    const db = createIsolatedDb()
    await ensureDefaultProfiles(db)

    await saveBodyCheckIn(db, {
      id: 'ci-e4-1',
      date: '2026-12-01T08:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: ALL_GREEN_ZONES,
    })
    await saveBodyCheckIn(db, {
      id: 'ci-e4-2',
      date: '2026-12-05T08:00:00.000Z',
      sleep_quality: 5,
      perceived_energy: 5,
      zones_status: { ...ALL_GREEN_ZONES, knees: 2 },
    })

    const savedRetest = await saveWorkoutSessionLog(db, {
      id: 'sess-e4-retest',
      date: '2026-12-05T09:00:00.000Z',
      level_executed: 2,
      blocks: [
        {
          phase: 'stalking_dns',
          exercise_id: 'dns-quadruped-rocking',
          planned_duration_sec: 60,
          actual_duration_sec: 60,
          stopping_criterion: 'breath_flow',
          completed: true,
        },
        {
          phase: 'main_event',
          exercise_id: 'leon-hindu-pushups',
          planned_duration_sec: 75,
          actual_duration_sec: 75,
          stopping_criterion: 'technical_limit',
          completed: true,
        },
        {
          phase: 'feline_decompression',
          exercise_id: 'feline-cat-cow',
          planned_duration_sec: 60,
          actual_duration_sec: 60,
          stopping_criterion: 'breath_flow',
          completed: true,
        },
      ],
      completed_decompression: true,
      post_session_feeling: 'vital_elastic',
      notes: 'Retesteo controlado',
      retest_preset: 'gentle_return',
    })
    expect(savedRetest.ok).toBe(true)
    if (!savedRetest.ok) return

    expect(parseSessionRetestMarker(savedRetest.value.notes)).toBe(
      'gentle_return',
    )
    expect(parseSessionIntensityNotes(savedRetest.value.notes).user_notes).toBe(
      'Retesteo controlado',
    )

    // Rechaza retest_preset en Nivel 0
    const rejectedL0 = await saveWorkoutSessionLog(db, {
      date: '2026-12-06T09:00:00.000Z',
      level_executed: 0,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: 'steady',
      retest_preset: 'neutral',
    })
    expect(rejectedL0.ok).toBe(false)

    // Lectura completa ordenada descendente
    const allCheckIns = await listAllBodyCheckIns(db)
    const allSessions = await listAllWorkoutSessions(db)
    expect(allCheckIns.map((c) => c.id)).toEqual(['ci-e4-2', 'ci-e4-1'])
    expect(allSessions.map((s) => s.id)).toEqual(['sess-e4-retest'])

    // Backup JSON v1 mantiene schema_version: 1 y preserva el marcador retest
    const backupJson = await exportDatabaseBackup(db)
    const parsed = parseAndValidateBackup(backupJson)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.payload.schema_version).toBe(BACKUP_SCHEMA_VERSION)
    }

    const dbTarget = createIsolatedDb()
    expect((await importDatabaseBackup(dbTarget, backupJson, 'replace')).ok).toBe(
      true,
    )
    const restored = await listAllWorkoutSessions(dbTarget)
    expect(parseSessionRetestMarker(restored[0].notes)).toBe('gentle_return')
  })
})
