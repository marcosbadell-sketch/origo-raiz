import { afterEach, describe, expect, it } from 'vitest'
import { EXERCISES, getExerciseById } from '../data/exercises'
import {
  exportDatabaseBackup,
  importDatabaseBackup,
  OrigoDatabase,
  saveWorkoutSessionLog,
} from '../db/database'
import {
  buildWorkoutSessionLogInput,
  completeCurrentBlock,
  createHuntSessionState,
  recordCapturedBlockGps,
  skipCurrentBlock,
  startBlockNow,
} from './huntTimer'
import {
  encodeSessionIntensityNotes,
  parseSessionBlockReps,
  parseSessionGpsMetrics,
  parseSessionIntensityNotes,
  parseSessionPaceDrops,
  parseSessionRetestMarker,
  parseSessionRunQuality,
} from './sessionIntensity'
import { generateDailySession, type GeneratedSessionPlan } from './workoutGenerator'
import {
  clearWorkoutBlockGpsAnchor,
  createWorkoutBlockGpsTrack,
  finalizeWorkoutBlockGpsMetric,
  formatGpsPaceMinPerKm,
  formatGpsSpeedKmh,
  getWorkoutBlockMaxGpsAccuracyM,
  isGpsEligibleWorkoutBlock,
  isGpsEligibleWorkoutExercise,
  processWorkoutBlockGpsSample,
} from './workoutGps'
import type { BodyZoneStatusMap, Exercise, WorkoutBlock } from '../types/domain'
import {
  clearLiveSessionSnapshot,
  LIVE_SESSION_STORAGE_KEY,
  loadLiveSessionSnapshot,
  saveLiveSessionSnapshot,
} from '../utils/liveSessionStorage'

const GREEN_ZONES: BodyZoneStatusMap = {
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

const openDbs: OrigoDatabase[] = []

function createTempDb(suffix: string): OrigoDatabase {
  const db = new OrigoDatabase(`origo-gps-test-${suffix}-${Math.random().toString(36).slice(2)}`)
  openDbs.push(db)
  return db
}

function makePlanWithSprint(): GeneratedSessionPlan {
  const basePlan = generateDailySession({
    check_in: {
      id: 'chk-gps-1',
      date: '2026-12-09T09:00:00.000Z',
      sleep_quality: 5,
      perceived_energy: 5,
      zones_status: GREEN_ZONES,
    },
    recent_sessions: [],
    available_equipment: ['none'],
    catalog: EXERCISES,
    now_iso: '2026-12-09T09:00:00.000Z',
  })

  const sprintBlock: WorkoutBlock = {
    exercise_id: 'leon-predator-sprint',
    phase: 'main_event',
    planned_duration_sec: 30,
    completed: false,
    stopping_criterion: 'velocity_drop',
  }
  const pushupBlock: WorkoutBlock = {
    exercise_id: 'leon-hindu-pushups',
    phase: 'main_event',
    planned_duration_sec: 60,
    completed: false,
    stopping_criterion: 'technical_limit',
  }

  return {
    ...basePlan,
    effective_level: 3,
    blocks: [sprintBlock, pushupBlock],
    traces: [
      {
        phase: 'main_event',
        slot_label: 'Carrera explosiva',
        exercise_id: 'leon-predator-sprint',
        selection_source: 'direct_slot',
        triggered_by_zones: [],
        reason: 'Bloque sprint de prueba',
      },
      {
        phase: 'main_event',
        slot_label: 'Empuje cadena completa',
        exercise_id: 'leon-hindu-pushups',
        selection_source: 'direct_slot',
        triggered_by_zones: [],
        reason: 'Bloque fuerza de prueba',
      },
    ],
  }
}

afterEach(async () => {
  clearLiveSessionSnapshot()
  while (openDbs.length > 0) {
    const db = openDbs.pop()
    if (db) {
      await db.delete()
    }
  }
})

describe('ORIGO (RAÍZ) — Motor puro GPS local para carreras y sprints en vivo', () => {
  it('detecta ejercicios y bloques de carrera/sprint/trineo y excluye ejercicios no-carrera o fases de movilidad', () => {
    const sprintIds = [
      'leon-predator-sprint',
      'equip-hill-predator-sprint',
      'equip-heavy-sled-push',
      'equip-backward-sled-drag',
      'exp-sled-harness-march',
      'exp-hill-power-march',
    ]

    for (const id of sprintIds) {
      const exercise = getExerciseById(id)
      expect(exercise, `Ejercicio ${id} debe existir en catálogo`).toBeDefined()
      expect(isGpsEligibleWorkoutExercise(exercise)).toBe(true)
      expect(
        isGpsEligibleWorkoutBlock(
          {
            exercise_id: id,
            phase: 'main_event',
            stopping_criterion: exercise!.stopping_criterion,
          },
          exercise,
        ),
      ).toBe(true)
    }

    // Auditoría exhaustiva sobre los 113 ejercicios del catálogo: exactos 6 sin falsos positivos
    const detectedCatalogIds = EXERCISES.filter((ex) =>
      isGpsEligibleWorkoutExercise(ex),
    )
      .map((ex) => ex.id)
      .sort()
    expect(detectedCatalogIds).toEqual([...sprintIds].sort())

    const nonRunIds = [
      'leon-hindu-pushups',
      'leon-pullups-passive-hang',
      'elastic-adumu-jumps',
      'dns-leopard-crawl',
      'leon-bear-walk',
      'leon-sprawls',
      'exp-leon-clean-burpee-flow',
      'dns-quadruped-rocking',
    ]

    for (const id of nonRunIds) {
      const exercise = getExerciseById(id)
      expect(exercise, `Ejercicio ${id} debe existir en catálogo`).toBeDefined()
      expect(isGpsEligibleWorkoutExercise(exercise)).toBe(false)
      expect(
        isGpsEligibleWorkoutBlock(
          {
            exercise_id: id,
            phase: 'main_event',
            stopping_criterion: exercise!.stopping_criterion,
          },
          exercise,
        ),
      ).toBe(false)
    }

    // Fases de movilidad/descompresión nunca activan GPS aunque el id fuese de carrera
    const sprintEx = getExerciseById('leon-predator-sprint')
    expect(
      isGpsEligibleWorkoutBlock(
        {
          exercise_id: 'leon-predator-sprint',
          phase: 'stalking_dns',
          stopping_criterion: 'breath_flow',
        },
        sprintEx,
      ),
    ).toBe(false)
    expect(
      isGpsEligibleWorkoutBlock(
        {
          exercise_id: 'leon-predator-sprint',
          phase: 'feline_decompression',
          stopping_criterion: 'breath_flow',
        },
        sprintEx,
      ),
    ).toBe(false)

    // También detecta ejercicios genéricos de locomotion con velocity_drop o nombre de carrera
    const customRun: Exercise = {
      ...sprintEx!,
      id: 'custom-fast-run',
      name: 'Carrera de intervalos en pradera',
      freeletics_term: null,
    }
    expect(isGpsEligibleWorkoutExercise(customRun)).toBe(true)
  })

  it('aplica control de precisión, anti-deriva, filtro de saltos imposibles y limpieza de ancla al pausar', () => {
    const sprintEx = getExerciseById('leon-predator-sprint')
    const maxAcc = getWorkoutBlockMaxGpsAccuracyM(sprintEx, 30)
    expect(maxAcc).toBe(18)

    const longRunEx = getExerciseById('exp-hill-power-march')
    expect(getWorkoutBlockMaxGpsAccuracyM(longRunEx, 120)).toBe(25)

    let track = createWorkoutBlockGpsTrack('leon-predator-sprint', maxAcc)

    // 1. Muestra con precisión insuficiente (> 18 m) se rechaza con aviso no bloqueante
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4168, longitude: -3.7038, accuracy_m: 32, timestamp_ms: 1000 },
      true,
    )
    expect(track.accuracy_status).toBe('poor')
    expect(track.rejected_accuracy_count).toBe(1)
    expect(track.distance_m).toBe(0)
    expect(track.warning).toContain('±32 m')

    // 2. Muestra precisa mientras NO está corriendo (ej. preparing) actualiza señal pero no suma ni fija ancla
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4168, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 2000 },
      false,
    )
    expect(track.accuracy_status).toBe('good')
    expect(track.last_accepted_sample).toBeNull()
    expect(track.distance_m).toBe(0)

    // 3. Arranca el bloque: primer punto fija ancla
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4168, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 3000 },
      true,
    )
    expect(track.accepted_samples).toBe(1)
    expect(track.distance_m).toBe(0)

    // 4. Deriva estacionaria mínima (~1.1 m < 2.0 m) no se acumula
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.41681, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 4000 },
      true,
    )
    expect(track.distance_m).toBe(0)

    // 5. Desplazamiento real (~33.4 m en 5 s -> 6.7 m/s) se acumula
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4171, longitude: -3.7038, accuracy_m: 7, timestamp_ms: 8000 },
      true,
    )
    expect(track.distance_m).toBeGreaterThan(30)
    expect(track.distance_m).toBeLessThan(36)
    const distAfterFirstLeg = track.distance_m

    // 6. Salto imposible (~111 m en 1 s -> 111 m/s > 13.5 m/s) se descarta
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4181, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 9000 },
      true,
    )
    expect(track.rejected_jump_count).toBe(1)
    expect(track.distance_m).toBe(distAfterFirstLeg)

    // 7. Pausa limpia ancla: si el usuario camina a otra ubicación durante pausa y reanuda, no suma ese traslado
    track = clearWorkoutBlockGpsAnchor(track)
    expect(track.last_accepted_sample).toBeNull()
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.419, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 20000 },
      true,
    )
    expect(track.distance_m).toBe(distAfterFirstLeg)

    // Segundo tramo tras reanudar (~33.4 m en 5 s)
    track = processWorkoutBlockGpsSample(
      track,
      { latitude: 40.4193, longitude: -3.7038, accuracy_m: 6, timestamp_ms: 25000 },
      true,
    )
    expect(track.distance_m).toBeGreaterThan(60)
    expect(track.distance_m).toBeLessThan(72)

    const metric = finalizeWorkoutBlockGpsMetric(track, 12)
    expect(metric).not.toBeNull()
    expect(metric!.distance_m).toBeGreaterThanOrEqual(60)
    expect(metric!.duration_sec).toBe(12)

    // Formato de ritmo y velocidad
    expect(formatGpsPaceMinPerKm(100, 20)).toBe('3:20 /km')
    expect(formatGpsSpeedKmh(100, 20)).toBe('18.0 km/h')
    expect(formatGpsPaceMinPerKm(10, 2)).toBeNull()
    expect(
      finalizeWorkoutBlockGpsMetric(
        createWorkoutBlockGpsTrack('leon-predator-sprint', 18),
        10,
      ),
    ).toBeNull()
  })

  it('codifica y decodifica [origo:gps_run v=1 ...] de forma retrocompatible junto a notas y métricas', () => {
    const encoded = encodeSessionIntensityNotes(
      'Buena tracción en pradera húmeda',
      24,
      { 'leon-hindu-pushups': 24 },
      { 'leon-predator-sprint': 1 },
      { 'leon-predator-sprint': 'sharp' },
      'neutral',
      {
        'leon-predator-sprint': { distance_m: 85, duration_sec: 14 },
        'equip-hill-predator-sprint': { distance_m: 220, duration_sec: 55 },
      },
    )

    expect(encoded).toBeDefined()
    expect(encoded).toContain(
      '[origo:gps_run v=1 equip-hill-predator-sprint=220m@55s,leon-predator-sprint=85m@14s]',
    )

    // parseSessionIntensityNotes elimina el marcador técnico GPS de las notas visibles
    const parsedNotes = parseSessionIntensityNotes(encoded)
    expect(parsedNotes.user_notes).toBe('Buena tracción en pradera húmeda')
    expect(parsedNotes.main_event_reps).toBe(24)
    expect(parseSessionBlockReps(encoded)).toEqual({ 'leon-hindu-pushups': 24 })
    expect(parseSessionPaceDrops(encoded)).toEqual({ 'leon-predator-sprint': 1 })
    expect(parseSessionRunQuality(encoded)).toEqual({
      'leon-predator-sprint': 'sharp',
    })
    expect(parseSessionRetestMarker(encoded)).toBe('neutral')
    expect(parseSessionGpsMetrics(encoded)).toEqual({
      'leon-predator-sprint': { distance_m: 85, duration_sec: 14 },
      'equip-hill-predator-sprint': { distance_m: 220, duration_sec: 55 },
    })

    // Omitir el 7.º argumento preserva el marcador GPS existente
    const reEncodedWithoutGpsArg = encodeSessionIntensityNotes(
      encoded,
      24,
      { 'leon-hindu-pushups': 24 },
      { 'leon-predator-sprint': 1 },
      { 'leon-predator-sprint': 'sharp' },
    )
    expect(parseSessionGpsMetrics(reEncodedWithoutGpsArg)).toEqual({
      'leon-predator-sprint': { distance_m: 85, duration_sec: 14 },
      'equip-hill-predator-sprint': { distance_m: 220, duration_sec: 55 },
    })

    // Pasar null explícitamente borra el marcador GPS
    const clearedGps = encodeSessionIntensityNotes(
      encoded,
      24,
      null,
      null,
      null,
      null,
      null,
    )
    expect(parseSessionGpsMetrics(clearedGps)).toEqual({})

    // Resistencia a claves de prototipo y marcadores corruptos
    expect(
      parseSessionGpsMetrics(
        '[origo:gps_run v=1 __proto__=100m@20s,constructor=50m@10s]',
      ),
    ).toEqual({})
    expect(
      parseSessionGpsMetrics('[origo:gps_run v=1 leon-predator-sprint=0m@10s]'),
    ).toEqual({})
  })

  it('persiste captured_block_gps en huntTimer, liveSessionStorage (retrocompatible) e IndexedDB/JSON v1', async () => {
    const plan = makePlanWithSprint()
    const nowMs = Date.parse('2026-12-09T09:05:00.000Z')
    let state = createHuntSessionState({
      plan,
      sessionId: 'session-gps-test-1',
      nowMs,
    })

    // Bloque 0: sprint -> arrancar, registrar GPS, completar
    state = startBlockNow(state, nowMs).state
    state = recordCapturedBlockGps(state, 'leon-predator-sprint', {
      distance_m: 92,
      duration_sec: 15,
    })
    // También simulamos intento en bloque no completado (se saltará)
    state = recordCapturedBlockGps(state, 'leon-hindu-pushups', {
      distance_m: 20,
      duration_sec: 10,
    })
    state = completeCurrentBlock(state, nowMs + 15_000).state
    // Bloque 1: saltado -> no debe incluirse en block_gps_metrics
    state = skipCurrentBlock(state, nowMs + 16_000).state

    // Snapshot en localStorage conserva captured_block_gps
    const savedOk = saveLiveSessionSnapshot({
      schema_version: 1,
      saved_at_ms: nowMs + 16_000,
      plan,
      timer_state: state,
      preferences: {
        sound_enabled: true,
        vibration_enabled: true,
        voice_enabled: false,
      },
    })
    expect(savedOk).toBe(true)
    const loadedSnap = loadLiveSessionSnapshot(nowMs + 17_000)
    expect(loadedSnap?.timer_state.captured_block_gps).toEqual({
      'leon-predator-sprint': { distance_m: 92, duration_sec: 15 },
      'leon-hindu-pushups': { distance_m: 20, duration_sec: 10 },
    })

    // Retrocompatibilidad: snapshot antiguo sin captured_block_gps sigue cargando
    const rawSnapshot = window.localStorage.getItem(LIVE_SESSION_STORAGE_KEY)
    expect(rawSnapshot).not.toBeNull()
    const legacyObj = JSON.parse(rawSnapshot!) as {
      timer_state: Record<string, unknown>
    }
    delete legacyObj.timer_state.captured_block_gps
    window.localStorage.setItem(
      LIVE_SESSION_STORAGE_KEY,
      JSON.stringify(legacyObj),
    )
    const legacyLoaded = loadLiveSessionSnapshot(nowMs + 17_000)
    expect(legacyLoaded).not.toBeNull()
    expect(legacyLoaded?.timer_state.captured_block_gps).toEqual({})

    // Payload final filtra estrictamente bloques completados
    const payload = buildWorkoutSessionLogInput(
      state,
      '2026-12-09T09:06:00.000Z',
    )
    expect(payload.block_gps_metrics).toEqual({
      'leon-predator-sprint': { distance_m: 92, duration_sec: 15 },
    })

    // Guardado en IndexedDB + export/import backup schema_version: 1 intacto
    const db = createTempDb('roundtrip')
    const saveRes = await saveWorkoutSessionLog(db, payload)
    expect(saveRes.ok).toBe(true)
    if (saveRes.ok) {
      expect(parseSessionGpsMetrics(saveRes.value.notes)).toEqual({
        'leon-predator-sprint': { distance_m: 92, duration_sec: 15 },
      })
    }

    const exportedJson = await exportDatabaseBackup(db)
    const exportedParsed = JSON.parse(exportedJson) as {
      schema_version: number
    }
    expect(exportedParsed.schema_version).toBe(1)
    const db2 = createTempDb('import')
    const imported = await importDatabaseBackup(db2, exportedJson, 'replace')
    expect(imported.ok).toBe(true)
    const importedSessions = await db2.workoutSessions.toArray()
    expect(importedSessions).toHaveLength(1)
    expect(parseSessionGpsMetrics(importedSessions[0].notes)).toEqual({
      'leon-predator-sprint': { distance_m: 92, duration_sec: 15 },
    })

    // Nivel 0 (Hibernación) rechaza block_gps_metrics
    const hibRes = await saveWorkoutSessionLog(db, {
      date: '2026-12-09T10:00:00.000Z',
      level_executed: 0,
      blocks: [],
      completed_decompression: true,
      post_session_feeling: 'steady',
      block_gps_metrics: {
        'leon-predator-sprint': { distance_m: 50, duration_sec: 10 },
      },
    })
    expect(hibRes.ok).toBe(false)
  })
})
