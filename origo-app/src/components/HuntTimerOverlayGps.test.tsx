import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EXERCISES } from '../data/exercises'
import {
  createHuntSessionState,
  type HuntSessionLogPayload,
} from '../engine/huntTimer'
import {
  generateDailySession,
  type GeneratedSessionPlan,
} from '../engine/workoutGenerator'
import type { BodyZoneStatusMap, WorkoutBlock } from '../types/domain'
import { clearLiveSessionSnapshot } from '../utils/liveSessionStorage'
import { HuntTimerOverlay } from './HuntTimerOverlay'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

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

let activeRoot: Root | null = null
let activeContainer: HTMLDivElement | null = null
const originalGeolocationDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  'geolocation',
)
const originalSpeechSynthesisDescriptor = Object.getOwnPropertyDescriptor(
  window,
  'speechSynthesis',
)
const originalUtteranceDescriptor = Object.getOwnPropertyDescriptor(
  window,
  'SpeechSynthesisUtterance',
)

class MockVoiceUtterance {
  text: string
  voice: SpeechSynthesisVoice | null = null
  lang = ''
  volume = 1
  rate = 1

  constructor(text: string) {
    this.text = text
  }
}

function installLocalSpanishSpeechMock() {
  const speak = vi.fn()
  const cancel = vi.fn()
  const localVoice = {
    name: 'Elena Local',
    lang: 'es-ES',
    localService: true,
    default: true,
    voiceURI: 'Elena Local',
  } as SpeechSynthesisVoice

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: {
      speaking: false,
      pending: false,
      getVoices: vi.fn(() => [localVoice]),
      speak,
      cancel,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    configurable: true,
    writable: true,
    value: MockVoiceUtterance,
  })
  return { speak, cancel }
}

function mountComponent(element: React.ReactElement): HTMLDivElement {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  act(() => {
    root.render(element)
  })
  activeRoot = root
  activeContainer = container
  return container
}

function makeCustomPlan(blocks: WorkoutBlock[]): GeneratedSessionPlan {
  const basePlan = generateDailySession({
    check_in: {
      id: 'chk-ui-gps',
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

  return {
    ...basePlan,
    effective_level: 3,
    blocks,
    traces: blocks.map((b) => ({
      phase: b.phase,
      slot_label: b.phase === 'main_event' ? 'Bloque principal' : 'Movilidad',
      exercise_id: b.exercise_id,
      selection_source: 'direct_slot',
      triggered_by_zones: [],
      reason: 'Bloque de prueba GPS',
    })),
  }
}

function findButtonByText(
  container: HTMLElement,
  fragment: string,
): HTMLButtonElement | null {
  const buttons = Array.from(container.querySelectorAll('button'))
  return (
    buttons.find((btn) =>
      (btn.textContent ?? '').toLowerCase().includes(fragment.toLowerCase()),
    ) ?? null
  )
}

afterEach(() => {
  vi.useRealTimers()
  clearLiveSessionSnapshot()
  if (originalGeolocationDescriptor) {
    Object.defineProperty(navigator, 'geolocation', originalGeolocationDescriptor)
  } else {
    delete (navigator as { geolocation?: unknown }).geolocation
  }
  if (originalSpeechSynthesisDescriptor) {
    Object.defineProperty(
      window,
      'speechSynthesis',
      originalSpeechSynthesisDescriptor,
    )
  } else {
    delete (window as { speechSynthesis?: unknown }).speechSynthesis
  }
  if (originalUtteranceDescriptor) {
    Object.defineProperty(
      window,
      'SpeechSynthesisUtterance',
      originalUtteranceDescriptor,
    )
  } else {
    delete (window as { SpeechSynthesisUtterance?: unknown })
      .SpeechSynthesisUtterance
  }
  if (activeRoot) {
    act(() => {
      activeRoot?.unmount()
    })
    activeRoot = null
  }
  if (activeContainer) {
    activeContainer.remove()
    activeContainer = null
  }
})

describe('ORIGO (RAÍZ) — GPS local en vivo dentro de HuntTimerOverlay', () => {
  it('mide distancia GPS en un bloque de sprint, la muestra en vivo y la persiste en el cierre', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-09T09:30:00.000Z'))

    let capturedSuccess: PositionCallback | null = null
    const clearWatchMock = vi.fn()
    const watchPositionMock = vi.fn(
      (success: PositionCallback, _error?: PositionErrorCallback) => {
        capturedSuccess = success
        return 77
      },
    )

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: watchPositionMock,
        clearWatch: clearWatchMock,
      },
    })

    const plan = makeCustomPlan([
      {
        exercise_id: 'leon-predator-sprint',
        phase: 'main_event',
        planned_duration_sec: 30,
        completed: false,
        stopping_criterion: 'velocity_drop',
      },
    ])
    const initialState = createHuntSessionState({
      plan,
      sessionId: 'session-ui-gps-1',
      nowMs: Date.now(),
    })

    const persistedPayloads: HuntSessionLogPayload[] = []
    const onPersistSession = vi.fn(async (payload: HuntSessionLogPayload) => {
      persistedPayloads.push(payload)
      return {
        ok: true as const,
        value: {
          id: payload.id,
          date: payload.date,
          level_executed: payload.level_executed,
          blocks: payload.blocks,
          completed_decompression: payload.completed_decompression,
          post_session_feeling: payload.post_session_feeling,
          notes: payload.notes,
        },
      }
    })

    const container = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={initialState}
        initialPreferences={{
          sound_enabled: false,
          vibration_enabled: false,
          voice_enabled: false,
        }}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={onPersistSession}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )

    // Panel GPS local visible y watchPosition iniciado para el bloque de sprint
    expect(
      container.querySelector(
        '[aria-label="Medición GPS local del bloque de carrera"]',
      ),
    ).not.toBeNull()
    expect(watchPositionMock).toHaveBeenCalledTimes(1)
    expect(capturedSuccess).not.toBeNull()

    // Arrancar inmediatamente ("Empezar ya")
    const startNowBtn = findButtonByText(container, 'Empezar ya')
    expect(startNowBtn).not.toBeNull()
    act(() => {
      startNowBtn!.click()
    })

    // Avanzar más allá del guarda de 400 ms y simular 10 s de sprint con 3 fixes GPS (~66.7 m)
    act(() => {
      vi.advanceTimersByTime(500)
    })
    const emitFix = (lat: number, lon: number, acc: number, ts: number) => {
      act(() => {
        capturedSuccess!({
          coords: {
            latitude: lat,
            longitude: lon,
            accuracy: acc,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
            toJSON: () => ({}),
          },
          timestamp: ts,
          toJSON: () => ({}),
        } as GeolocationPosition)
      })
    }

    const t0 = Date.now()
    emitFix(40.4168, -3.7038, 6, t0)
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    emitFix(40.4171, -3.7038, 6, t0 + 5000)
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    emitFix(40.4174, -3.7038, 6, t0 + 10000)

    // Verifica actualización en pantalla de distancia (~67 m) y precisión (±6 m)
    expect(container.textContent).toContain('GPS ±6 m')
    expect(container.textContent).toMatch(/6[67]\s*m/)

    // Terminar bloque -> pasa a cierre de fase (`phase_review`) con chip GPS visible
    const finishBlockBtn = findButtonByText(container, 'Terminar bloque')
    expect(finishBlockBtn).not.toBeNull()
    act(() => {
      finishBlockBtn!.click()
    })

    expect(container.textContent).toContain('GPS:')
    expect(clearWatchMock).toHaveBeenCalledWith(77)

    // Avanzar más allá del guarda de 400 ms y confirmar cierre de fase -> pantalla final y autoguardado
    act(() => {
      vi.advanceTimersByTime(500)
    })
    const confirmPhaseBtn = findButtonByText(container, 'cierre')
    expect(confirmPhaseBtn).not.toBeNull()
    act(() => {
      confirmPhaseBtn!.click()
    })

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(onPersistSession).toHaveBeenCalledTimes(1)
    expect(persistedPayloads).toHaveLength(1)
    const gpsCaptured =
      persistedPayloads[0].block_gps_metrics?.['leon-predator-sprint']
    expect(gpsCaptured).toBeDefined()
    expect(gpsCaptured!.distance_m).toBeGreaterThanOrEqual(65)
    expect(gpsCaptured!.distance_m).toBeLessThanOrEqual(70)
    expect(gpsCaptured!.duration_sec).toBeGreaterThanOrEqual(10)
  })

  it('ofrece respaldo inmediato a solo cronómetro si se deniega el permiso GPS sin bloquear la sesión', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-09T09:40:00.000Z'))

    let capturedError: PositionErrorCallback | null = null
    const watchPositionMock = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        capturedError = error ?? null
        return 88
      },
    )

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: watchPositionMock,
        clearWatch: vi.fn(),
      },
    })

    const plan = makeCustomPlan([
      {
        exercise_id: 'equip-hill-predator-sprint',
        phase: 'main_event',
        planned_duration_sec: 20,
        completed: false,
        stopping_criterion: 'velocity_drop',
      },
    ])
    const initialState = createHuntSessionState({
      plan,
      sessionId: 'session-ui-gps-denied',
      nowMs: Date.now(),
    })

    const onPersistSession = vi.fn(async (payload: HuntSessionLogPayload) => ({
      ok: true as const,
      value: {
        id: payload.id,
        date: payload.date,
        level_executed: payload.level_executed,
        blocks: payload.blocks,
        completed_decompression: payload.completed_decompression,
        post_session_feeling: payload.post_session_feeling,
        notes: payload.notes,
      },
    }))

    const container = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={initialState}
        initialPreferences={{
          sound_enabled: false,
          vibration_enabled: false,
          voice_enabled: false,
        }}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={onPersistSession}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )

    expect(capturedError).not.toBeNull()
    act(() => {
      capturedError!({
        code: 1,
        message: 'User denied Geolocation',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError)
    })

    // Cambia a respaldo sin GPS mostrando el aviso
    expect(container.textContent).toContain('Solo cronómetro')
    expect(container.textContent).toContain('Permiso de ubicación denegado')

    // El cronómetro sigue funcionando con normalidad
    const startNowBtn = findButtonByText(container, 'Empezar ya')
    act(() => {
      startNowBtn!.click()
    })
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    const finishBtn = findButtonByText(container, 'Terminar bloque')
    act(() => {
      finishBtn!.click()
    })
    act(() => {
      vi.advanceTimersByTime(500)
    })
    const closingBtn = findButtonByText(container, 'cierre')
    act(() => {
      closingBtn!.click()
    })

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(onPersistSession).toHaveBeenCalledTimes(1)
    const persisted = onPersistSession.mock.calls[0][0] as HuntSessionLogPayload
    expect(persisted.block_gps_metrics).toBeUndefined()
  })

  it('no activa GPS ni altera la interfaz en bloques que no son de carrera', () => {
    const watchPositionMock = vi.fn(() => 99)
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        watchPosition: watchPositionMock,
        clearWatch: vi.fn(),
      },
    })

    const plan = makeCustomPlan([
      {
        exercise_id: 'leon-hindu-pushups',
        phase: 'main_event',
        planned_duration_sec: 60,
        completed: false,
        stopping_criterion: 'technical_limit',
      },
    ])
    const initialState = createHuntSessionState({
      plan,
      sessionId: 'session-ui-no-gps',
      nowMs: Date.now(),
    })

    const container = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={initialState}
        initialPreferences={{
          sound_enabled: false,
          vibration_enabled: false,
          voice_enabled: false,
        }}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={vi.fn()}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )

    expect(
      container.querySelector(
        '[aria-label="Medición GPS local del bloque de carrera"]',
      ),
    ).toBeNull()
    expect(watchPositionMock).not.toHaveBeenCalled()
  })

  it('inicia con la voz activada por defecto, permite silenciarla puntualmente y vuelve activada en nuevas sesiones', () => {
    const { speak } = installLocalSpanishSpeechMock()

    const plan = makeCustomPlan([
      {
        exercise_id: 'leon-hindu-pushups',
        phase: 'main_event',
        planned_duration_sec: 45,
        completed: false,
        stopping_criterion: 'technical_limit',
      },
    ])
    const initialState = createHuntSessionState({
      plan,
      sessionId: 'session-ui-voice-default-1',
      nowMs: Date.now(),
    })

    const container = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={initialState}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={vi.fn()}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )

    const voiceBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Activar o desactivar voz local offline"]',
    )
    expect(voiceBtn).not.toBeNull()
    expect(voiceBtn?.disabled).toBe(false)
    expect(voiceBtn?.getAttribute('aria-pressed')).toBe('true')

    // Al empezar el bloque con voz por defecto, emite aviso hablado ('Go')
    const startNowBtn = findButtonByText(container, 'Empezar ya')
    expect(startNowBtn).not.toBeNull()
    act(() => {
      startNowBtn?.click()
    })
    expect(speak).toHaveBeenCalledTimes(1)
    expect((speak.mock.calls[0][0] as MockVoiceUtterance).text).toBe('Go')

    // El usuario puede silenciar la voz puntualmente durante el bloque
    act(() => {
      voiceBtn?.click()
    })
    expect(voiceBtn?.getAttribute('aria-pressed')).toBe('false')

    // Al desmontar y abrir una nueva sesión, la voz vuelve activada por defecto
    act(() => {
      activeRoot?.unmount()
    })
    activeRoot = null
    activeContainer?.remove()
    activeContainer = null

    const secondState = createHuntSessionState({
      plan,
      sessionId: 'session-ui-voice-default-2',
      nowMs: Date.now() + 60_000,
    })
    const container2 = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={secondState}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={vi.fn()}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )
    const voiceBtn2 = container2.querySelector<HTMLButtonElement>(
      'button[aria-label="Activar o desactivar voz local offline"]',
    )
    expect(voiceBtn2?.getAttribute('aria-pressed')).toBe('true')
  })
})
