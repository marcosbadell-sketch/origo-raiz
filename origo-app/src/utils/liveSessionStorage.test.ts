import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../data/exercises'
import {
  beginBlockCountdown,
  completeCurrentBlock,
  confirmPhaseReview,
  createHuntSessionState,
  MAX_SAFE_BLOCK_DURATION_SEC,
  pauseHuntSession,
  skipCurrentBlock,
  startBlockNow,
} from '../engine/huntTimer'
import { generateDailySession } from '../engine/workoutGenerator'
import type { BodyCheckIn, BodyZoneStatusMap } from '../types/domain'
import {
  clearLiveSessionSnapshot,
  hydrateRecoveredSession,
  LIVE_SESSION_FUTURE_SKEW_MS,
  LIVE_SESSION_STORAGE_KEY,
  LIVE_SESSION_TTL_MS,
  loadLiveSessionSnapshot,
  MAX_LIVE_SESSION_BYTES,
  saveLiveSessionSnapshot,
  type LiveSessionPreferences,
  type LiveSessionSnapshotV1,
} from './liveSessionStorage'

const BASE_ISO = '2026-12-07T10:00:00.000Z'
const BASE_MS = Date.parse(BASE_ISO)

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

const DEFAULT_PREFS: LiveSessionPreferences = {
  sound_enabled: true,
  vibration_enabled: true,
  voice_enabled: false,
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    key(index: number) {
      return [...store.keys()][index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

function makeSampleSnapshot(savedAtMs = BASE_MS): LiveSessionSnapshotV1 {
  const checkIn: BodyCheckIn = {
    id: 'ci-storage-1',
    date: BASE_ISO,
    sleep_quality: 5,
    perceived_energy: 5,
    zones_status: ALL_GREEN_ZONES,
  }
  const plan = generateDailySession({
    check_in: checkIn,
    recent_sessions: [],
    available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
    catalog: EXERCISES,
    now_iso: BASE_ISO,
  })
  const timerState = createHuntSessionState({
    plan,
    sessionId: 'session-recover-1',
    nowMs: BASE_MS,
    checkInId: checkIn.id,
    equipmentProfileId: 'profile-parque',
  })

  return {
    schema_version: 1,
    saved_at_ms: savedAtMs,
    plan,
    timer_state: timerState,
    preferences: { ...DEFAULT_PREFS },
  }
}

describe('ORIGO (RAÍZ) — liveSessionStorage (recuperación TTL 4 h, phase_review y validación defensiva)', () => {
  it('ejecuta round-trip dentro del TTL (incluyendo captured_block_reps, pace_drops y run_quality) y limpia al caducar', () => {
    const storage = createMemoryStorage()
    const snap = makeSampleSnapshot(BASE_MS)
    expect(snap.timer_state.status).toBe('ready')

    const withCaptured: LiveSessionSnapshotV1 = {
      ...snap,
      timer_state: {
        ...snap.timer_state,
        captured_block_reps: { 'leon-pullups-passive-hang': 15 },
        captured_block_pace_drops: { 'leon-predator-sprint': 0 },
        captured_run_quality: { 'leon-predator-sprint': 'sharp' },
      },
    }
    expect(saveLiveSessionSnapshot(withCaptured, storage)).toBe(true)

    const loaded = loadLiveSessionSnapshot(BASE_MS + 3_600_000, storage)
    expect(loaded).not.toBeNull()
    expect(loaded?.timer_state.session_id).toBe('session-recover-1')
    expect(loaded?.timer_state.captured_block_reps).toEqual({
      'leon-pullups-passive-hang': 15,
    })
    expect(loaded?.timer_state.captured_block_pace_drops).toEqual({
      'leon-predator-sprint': 0,
    })
    expect(loaded?.timer_state.captured_run_quality).toEqual({
      'leon-predator-sprint': 'sharp',
    })

    // Tolerancia de reloj futuro: +30 s dentro de 60 s
    expect(loadLiveSessionSnapshot(BASE_MS - 30_000, storage)).not.toBeNull()

    // Exceso de TTL -> null y autolimpieza
    expect(
      loadLiveSessionSnapshot(BASE_MS + LIVE_SESSION_TTL_MS + 1, storage),
    ).toBeNull()
    expect(storage.getItem(LIVE_SESSION_STORAGE_KEY)).toBeNull()

    // Exceso de skew futuro -> null y autolimpieza
    saveLiveSessionSnapshot(withCaptured, storage)
    expect(
      loadLiveSessionSnapshot(BASE_MS - LIVE_SESSION_FUTURE_SKEW_MS - 1, storage),
    ).toBeNull()
    expect(storage.getItem(LIVE_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('rechaza y limpia instantáneas corruptas (envoltorio, invariantes, phase_review inválido y mapas capturados)', () => {
    const storage = createMemoryStorage()
    const baseSnap = makeSampleSnapshot(BASE_MS)

    const expectRejected = (raw: string): void => {
      storage.setItem(LIVE_SESSION_STORAGE_KEY, raw)
      expect(loadLiveSessionSnapshot(BASE_MS + 1_000, storage)).toBeNull()
      expect(storage.getItem(LIVE_SESSION_STORAGE_KEY)).toBeNull()
    }

    expectRejected('{invalid-json')

    const hugeSnap = makeSampleSnapshot(BASE_MS)
    hugeSnap.plan.adaptations_summary = ['x'.repeat(MAX_LIVE_SESSION_BYTES + 100)]
    expect(saveLiveSessionSnapshot(hugeSnap, storage)).toBe(false)
    expectRejected(JSON.stringify(hugeSnap))

    const protoRaw = JSON.stringify(baseSnap).replace(
      '"voice_enabled":false',
      '"voice_enabled":false,"__proto__":{"polluted":true}',
    )
    expectRejected(protoRaw)

    expectRejected(JSON.stringify({ ...baseSnap, schema_version: 2 }))
    expectRejected(JSON.stringify({ ...baseSnap, saved_at_ms: -1 }))
    expectRejected(JSON.stringify({ ...baseSnap, saved_at_ms: 300_000_000_000_000 }))
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: { ...baseSnap.timer_state, last_countdown_cue_sec: 6 },
      }),
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          status: 'paused',
          paused_from: null,
          segment_started_at_ms: null,
        },
      }),
    )
    // ceiling_reached en Fase 1 y phase_review a mitad de fase (o sin outcome) -> rechazados
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          status: 'ceiling_reached',
          paused_from: null,
          segment_started_at_ms: null,
          current_index: 0,
        },
      }),
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          status: 'phase_review',
          paused_from: null,
          segment_started_at_ms: null,
          current_index: 0,
        },
      }),
    )

    // Mapas capturados inválidos (0 reps, 51 pace drops, calidad inválida)
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          captured_block_reps: { 'leon-pullups-passive-hang': 0 },
        },
      }),
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          captured_block_pace_drops: { 'leon-predator-sprint': 51 },
        },
      }),
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: {
          ...baseSnap.timer_state,
          captured_run_quality: { 'leon-predator-sprint': 'bogus' },
        },
      }),
    )

    const badOutcomeItems = baseSnap.timer_state.items.map((item, idx) =>
      idx === 0 ? { ...item, outcome: 'bad' } : item,
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: { ...baseSnap.timer_state, items: badOutcomeItems },
      }),
    )

    const badRpeItems = baseSnap.timer_state.items.map((item, idx) =>
      idx === 0
        ? { ...item, planned_block: { ...item.planned_block, rpe: 99 } }
        : item,
    )
    expectRejected(
      JSON.stringify({
        ...baseSnap,
        timer_state: { ...baseSnap.timer_state, items: badRpeItems },
      }),
    )
  })

  it('sanea planned_duration_sec > MAX_SAFE_BLOCK_DURATION_SEC y normaliza accumulated_ms en ready/phase_review', () => {
    const storage = createMemoryStorage()
    const snap = makeSampleSnapshot(BASE_MS)

    const running0 = startBlockNow(snap.timer_state, BASE_MS).state
    const paused0 = pauseHuntSession(running0, BASE_MS + 10_000).state
    const criterion0 = paused0.items[0].planned_block.stopping_criterion
    const maxAllowed0 = MAX_SAFE_BLOCK_DURATION_SEC[criterion0]

    const tampered: LiveSessionSnapshotV1 = {
      ...snap,
      plan: {
        ...snap.plan,
        blocks: snap.plan.blocks.map((b, idx) =>
          idx === 0 ? { ...b, planned_duration_sec: 999 } : b,
        ),
        estimated_duration_sec: 99999,
      },
      timer_state: {
        ...paused0,
        accumulated_ms: 999_000,
        items: paused0.items.map((item, idx) =>
          idx === 0
            ? {
                ...item,
                planned_block: { ...item.planned_block, planned_duration_sec: 999 },
                outcome: { completed: true, actual_duration_sec: 777 },
              }
            : item,
        ),
      },
    }

    storage.setItem(LIVE_SESSION_STORAGE_KEY, JSON.stringify(tampered))
    const loaded = loadLiveSessionSnapshot(BASE_MS + 5_000, storage)
    expect(loaded).not.toBeNull()
    if (!loaded) return

    expect(loaded.timer_state.items[0].planned_block.planned_duration_sec).toBe(
      maxAllowed0,
    )
    expect(loaded.timer_state.accumulated_ms).toBe(maxAllowed0 * 1000)

    // accumulated_ms normalizado a 0 en 'ready'
    const readyTampered: LiveSessionSnapshotV1 = {
      ...snap,
      timer_state: { ...snap.timer_state, accumulated_ms: 5_000 },
    }
    storage.setItem(LIVE_SESSION_STORAGE_KEY, JSON.stringify(readyTampered))
    expect(loadLiveSessionSnapshot(BASE_MS + 5_000, storage)?.timer_state.accumulated_ms).toBe(
      0,
    )
  })

  it('hidrata sesiones en preparing, running (mitad y fin de fase) y preserva phase_review con datos capturados', () => {
    const snap = makeSampleSnapshot(BASE_MS)

    // 1) En preparing (5 s): 2 s transcurridos -> paused (paused_from: 'preparing', 2000 ms)
    const prep5 = beginBlockCountdown(snap.timer_state, BASE_MS).state
    const hydratedPrep = hydrateRecoveredSession({
      ...snap,
      saved_at_ms: BASE_MS + 2_000,
      timer_state: prep5,
    })
    expect(hydratedPrep.status).toBe('paused')
    expect(hydratedPrep.paused_from).toBe('preparing')
    expect(hydratedPrep.accumulated_ms).toBe(2_000)

    // 2) En preparing >= 5 s -> paused (paused_from: 'running', accumulated_ms: 0)
    const hydratedPrepOver = hydrateRecoveredSession({
      ...snap,
      saved_at_ms: BASE_MS + 7_000,
      timer_state: prep5,
    })
    expect(hydratedPrepOver.status).toBe('paused')
    expect(hydratedPrepOver.paused_from).toBe('running')
    expect(hydratedPrepOver.accumulated_ms).toBe(0)

    // 3) Bloque intermedio de Fase 1 agotado al recuperar -> pausa segura en siguiente bloque (preparing)
    const runningMid = startBlockNow(snap.timer_state, BASE_MS + 10_000).state
    const midDur = runningMid.items[0].planned_block.planned_duration_sec
    const hydratedMidDone = hydrateRecoveredSession({
      ...snap,
      saved_at_ms: BASE_MS + 10_000 + (midDur + 10) * 1000,
      timer_state: runningMid,
    })
    expect(hydratedMidDone.current_index).toBe(1)
    expect(hydratedMidDone.status).toBe('paused')
    expect(hydratedMidDone.paused_from).toBe('preparing')
    expect(hydratedMidDone.items[0].outcome).toEqual({
      completed: true,
      actual_duration_sec: midDur,
    })

    // 4) Avanzar hasta el último bloque de Fase 1 -> agotado al recuperar entra en 'phase_review'
    let cursor = snap.timer_state
    while (
      cursor.current_index + 1 < cursor.items.length &&
      cursor.items[cursor.current_index + 1].planned_block.phase ===
        cursor.items[cursor.current_index].planned_block.phase
    ) {
      cursor = skipCurrentBlock(cursor, BASE_MS + 20_000).state
    }
    const runningLastOfPhase1 = startBlockNow(cursor, BASE_MS + 25_000).state
    const lastDur =
      runningLastOfPhase1.items[runningLastOfPhase1.current_index].planned_block
        .planned_duration_sec
    const hydratedEndOfPhase = hydrateRecoveredSession({
      ...snap,
      saved_at_ms: BASE_MS + 25_000 + (lastDur + 10) * 1000,
      timer_state: runningLastOfPhase1,
    })
    expect(hydratedEndOfPhase.status).toBe('phase_review')

    // 5) Guardar y recargar estado 'phase_review' desde localStorage -> intacto
    const phaseReviewFromCut = completeCurrentBlock(
      runningLastOfPhase1,
      BASE_MS + 35_000,
    ).state
    expect(phaseReviewFromCut.status).toBe('phase_review')
    const storage = createMemoryStorage()
    expect(
      saveLiveSessionSnapshot(
        {
          ...snap,
          saved_at_ms: BASE_MS + 36_000,
          timer_state: phaseReviewFromCut,
        },
        storage,
      ),
    ).toBe(true)
    const reloadedReview = loadLiveSessionSnapshot(BASE_MS + 37_000, storage)
    expect(reloadedReview?.timer_state.status).toBe('phase_review')
    expect(hydrateRecoveredSession(reloadedReview!).status).toBe('phase_review')

    // Confirmar phase_review arranca Fase 2 en 'preparing'
    const startedPhase2 = confirmPhaseReview(
      phaseReviewFromCut,
      BASE_MS + 40_000,
    ).state
    expect(startedPhase2.status).toBe('preparing')
    expect(startedPhase2.items[startedPhase2.current_index].planned_block.phase).toBe(
      'main_event',
    )
  })

  it('degrada silenciosamente (false / null) ante QuotaExceededError o SecurityError', () => {
    const throwingStorage = {
      length: 0,
      clear() {
        throw new DOMException('Blocked', 'SecurityError')
      },
      getItem() {
        throw new DOMException('Blocked', 'SecurityError')
      },
      key() {
        return null
      },
      removeItem() {
        throw new DOMException('Blocked', 'SecurityError')
      },
      setItem() {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      },
    } as unknown as Storage

    const snap = makeSampleSnapshot(BASE_MS)
    expect(saveLiveSessionSnapshot(snap, throwingStorage)).toBe(false)
    expect(loadLiveSessionSnapshot(BASE_MS, throwingStorage)).toBeNull()
    expect(() => clearLiveSessionSnapshot(throwingStorage)).not.toThrow()
  })
})
