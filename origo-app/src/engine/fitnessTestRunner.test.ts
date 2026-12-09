import { describe, expect, it } from 'vitest'
import {
  computeHaversineMeters,
  createGuidedTestState,
  getGuidedTestClockSnapshot,
  getGuidedTestProtocol,
  processGuidedGpsSample,
  startGuidedTest,
  stopGuidedTestManually,
  switchGuidedTestToManual,
  tickGuidedTest,
} from './fitnessTestRunner'

describe('ORIGO (RAÍZ) — Motor puro de ejecución guiada y GPS local para Tests Físicos', () => {
  it('ejecuta cuenta atrás 5..1, ¡GO!, aviso de mitad (30 s), últimos 5 s y ¡Tiempo! en pruebas de 60 s', () => {
    const protocol = getGuidedTestProtocol('pushups_60s')!
    let state = createGuidedTestState(protocol, false)
    const t0 = 1_700_000_000_000

    const started = startGuidedTest(state, t0, false)
    state = started.state
    expect(state.status).toBe('preparing')
    expect(started.cues[0]?.kind).toBe('prep_countdown_tick')
    expect(started.cues[0]?.countdown_sec).toBe(5)

    // Avanza preparación segundo a segundo hasta ¡GO!
    const prepTicks: number[] = []
    let goEmitted = false
    for (let sec = 1; sec <= 5; sec++) {
      const res = tickGuidedTest(state, t0 + sec * 1000)
      state = res.state
      for (const cue of res.cues) {
        if (cue.kind === 'prep_countdown_tick' && cue.countdown_sec) {
          prepTicks.push(cue.countdown_sec)
        }
        if (cue.kind === 'block_start') {
          goEmitted = true
        }
      }
    }
    expect(prepTicks).toEqual([4, 3, 2, 1])
    expect(goEmitted).toBe(true)
    expect(state.status).toBe('running')

    // A los 30 s emite aviso de mitad de tiempo
    const midRes = tickGuidedTest(state, t0 + 35_000)
    state = midRes.state
    expect(midRes.cues.some((c) => c.kind === 'halfway_switch_side')).toBe(true)

    // A los 57 s (quedan 3 s) emite aviso de cuenta atrás final
    const endTick = tickGuidedTest(state, t0 + 62_000)
    state = endTick.state
    expect(endTick.cues.some((c) => c.kind === 'block_countdown_tick')).toBe(
      true,
    )

    // Al cumplir los 60 s completa y dispara session_complete
    const done = tickGuidedTest(state, t0 + 65_000)
    state = done.state
    expect(state.status).toBe('completed')
    expect(done.cues.some((c) => c.kind === 'session_complete')).toBe(true)
    expect(state.result_value).toBeNull()
  })

  it('cronometra plancha abdominal y vuelca segundos exactos al detener manualmente', () => {
    const protocol = getGuidedTestProtocol('plank_sec')!
    const t0 = 1_700_000_000_000
    let state = createGuidedTestState(protocol, false)
    state = startGuidedTest(state, t0, true).state
    expect(state.status).toBe('running')

    const snap = getGuidedTestClockSnapshot(state, t0 + 75_000)
    expect(snap.elapsed_sec).toBeCloseTo(75, 1)

    const stopped = stopGuidedTestManually(state, t0 + 92_400)
    expect(stopped.state.status).toBe('completed')
    expect(stopped.state.result_value).toBe(92)
    expect(stopped.cues.some((c) => c.kind === 'session_complete')).toBe(true)
  })

  it('calcula distancia geodésica Haversine, filtra mala precisión/deriva/teletransporte y completa 50 m y 6 min por GPS', () => {
    // 0.001 grados de latitud equivalen aproximadamente a ~111.2 metros
    const meters = computeHaversineMeters(40.0, -3.7, 40.001, -3.7)
    expect(meters).toBeGreaterThan(110)
    expect(meters).toBeLessThan(112.5)

    // Sprint 50 m con GPS
    const sprintProtocol = getGuidedTestProtocol('sprint_50m_sec')!
    const t0 = 1_700_000_000_000
    let sprintState = createGuidedTestState(sprintProtocol, true)
    sprintState = startGuidedTest(sprintState, t0, true).state

    // Muestra con precisión insuficiente (> 15 m) es rechazada sin sumar distancia
    const poorFix = processGuidedGpsSample(sprintState, {
      latitude: 40.0,
      longitude: -3.7,
      accuracy_m: 38,
      timestamp_ms: t0 + 500,
    })
    sprintState = poorFix.state
    expect(sprintState.gps.rejected_accuracy_count).toBe(1)
    expect(sprintState.gps.accuracy_status).toBe('poor')
    expect(sprintState.gps.distance_m).toBe(0)

    // Punto inicial preciso (±5 m)
    sprintState = processGuidedGpsSample(sprintState, {
      latitude: 40.0,
      longitude: -3.7,
      accuracy_m: 5,
      timestamp_ms: t0,
    }).state

    // Deriva mínima estacionaria (< 2 m) ignorada
    sprintState = processGuidedGpsSample(sprintState, {
      latitude: 40.000005,
      longitude: -3.7,
      accuracy_m: 5,
      timestamp_ms: t0 + 1000,
    }).state
    expect(sprintState.gps.distance_m).toBe(0)

    // Teletransporte imposible (> 13.5 m/s) rechazado
    sprintState = processGuidedGpsSample(sprintState, {
      latitude: 40.002,
      longitude: -3.7,
      accuracy_m: 5,
      timestamp_ms: t0 + 1500,
    }).state
    expect(sprintState.gps.rejected_jump_count).toBe(1)
    expect(sprintState.gps.distance_m).toBe(0)

    // Avance real ~27.8 m en 4 s (6.95 m/s) y cruce de 50 m a los ~7.2 s
    sprintState = processGuidedGpsSample(sprintState, {
      latitude: 40.00025,
      longitude: -3.7,
      accuracy_m: 5,
      timestamp_ms: t0 + 4000,
    }).state
    expect(sprintState.status).toBe('running')
    expect(sprintState.gps.distance_m).toBeGreaterThan(25)

    const finishRes = processGuidedGpsSample(sprintState, {
      latitude: 40.0005,
      longitude: -3.7,
      accuracy_m: 5,
      timestamp_ms: t0 + 8000,
    })
    expect(finishRes.state.status).toBe('completed')
    expect(finishRes.state.gps.distance_m).toBe(50)
    expect(finishRes.state.result_value).toBeGreaterThan(6.8)
    expect(finishRes.state.result_value).toBeLessThan(7.6)
    expect(finishRes.cues.some((c) => c.kind === 'session_complete')).toBe(true)

    // Cambio limpio a cronómetro manual en carrera 6 min conserva el reloj y desactiva GPS
    const sixMinProtocol = getGuidedTestProtocol('run_6min_meters')!
    let run6 = createGuidedTestState(sixMinProtocol, true)
    run6 = startGuidedTest(run6, t0, true).state
    run6 = switchGuidedTestToManual(run6, 'Sin señal GPS')
    expect(run6.gps.enabled).toBe(false)
    expect(run6.measurement_source).toBe('manual_stopwatch')
  })
})
