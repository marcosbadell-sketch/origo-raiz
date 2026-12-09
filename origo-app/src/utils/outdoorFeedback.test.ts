import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createDefaultLiveSessionPreferences,
  createOutdoorFeedbackController,
  DEFAULT_LIVE_SESSION_PREFERENCES,
  hasLocalSpanishVoiceSupport,
  suspendOutdoorAudio,
  unlockOutdoorAudio,
  type LiveSessionPreferences,
} from './outdoorFeedback'

interface MockOscillator {
  type: OscillatorType
  frequency: { setValueAtTime: ReturnType<typeof vi.fn> }
  connect: ReturnType<typeof vi.fn>
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
}

interface MockAudioContextInstance {
  state: AudioContextState
  currentTime: number
  destination: object
  resume: ReturnType<typeof vi.fn>
  suspend: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
  createOscillator: ReturnType<typeof vi.fn>
  createGain: ReturnType<typeof vi.fn>
  oscillators: MockOscillator[]
}

interface MockSpeechSynthesisApi {
  speaking: boolean
  pending: boolean
  getVoices: ReturnType<typeof vi.fn>
  speak: ReturnType<typeof vi.fn>
  cancel: ReturnType<typeof vi.fn>
  addEventListener: ReturnType<typeof vi.fn>
  removeEventListener: ReturnType<typeof vi.fn>
  emitVoicesChanged: () => void
  setVoices: (voices: SpeechSynthesisVoice[]) => void
}

class MockUtterance {
  text: string
  voice: SpeechSynthesisVoice | null = null
  lang = ''
  volume = 1
  rate = 1

  constructor(text: string) {
    this.text = text
  }
}

function makeVoice(
  overrides: Partial<SpeechSynthesisVoice> & {
    name: string
    lang: string
    localService: boolean
  },
): SpeechSynthesisVoice {
  return {
    default: false,
    voiceURI: overrides.name,
    ...overrides,
  } as SpeechSynthesisVoice
}

function createMockAudioContext(
  initialState: AudioContextState = 'running',
): MockAudioContextInstance {
  const oscillators: MockOscillator[] = []
  const instance: MockAudioContextInstance = {
    state: initialState,
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {
      instance.state = 'running'
    }),
    suspend: vi.fn(async () => {
      instance.state = 'suspended'
    }),
    close: vi.fn(async () => {
      instance.state = 'closed'
    }),
    createOscillator: vi.fn(() => {
      const osc: MockOscillator = {
        type: 'sine',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }
      oscillators.push(osc)
      return osc
    }),
    createGain: vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    })),
    oscillators,
  }
  return instance
}

function createMockSpeechSynthesis(
  initialVoices: SpeechSynthesisVoice[],
): MockSpeechSynthesisApi {
  let voices = [...initialVoices]
  const listeners = new Set<() => void>()

  const api: MockSpeechSynthesisApi = {
    speaking: false,
    pending: false,
    getVoices: vi.fn(() => voices),
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn((event: string, cb: () => void) => {
      if (event === 'voiceschanged') {
        listeners.add(cb)
      }
    }),
    removeEventListener: vi.fn((event: string, cb: () => void) => {
      if (event === 'voiceschanged') {
        listeners.delete(cb)
      }
    }),
    emitVoicesChanged: () => {
      for (const cb of listeners) {
        cb()
      }
    },
    setVoices: (next) => {
      voices = [...next]
    },
  }
  return api
}

describe('ORIGO (RAÍZ) — Hito 2: outdoorFeedback (Web Audio, voz offline, vibración y Wake Lock)', () => {
  let activeMockCtx: MockAudioContextInstance | null = null
  const originalAudioContext = globalThis.AudioContext
  const originalSpeechSynthesis = window.speechSynthesis
  const originalUtterance = window.SpeechSynthesisUtterance
  const originalVibrate = navigator.vibrate
  const originalWakeLock = navigator.wakeLock

  function installAudioContext(initialState: AudioContextState = 'running'): MockAudioContextInstance {
    const ctx = createMockAudioContext(initialState)
    activeMockCtx = ctx
    function FakeAudioContext() {
      return ctx
    }
    Object.defineProperty(globalThis, 'AudioContext', {
      configurable: true,
      writable: true,
      value: FakeAudioContext,
    })
    return ctx
  }

  function installSpeechSynthesis(
    voices: SpeechSynthesisVoice[],
  ): MockSpeechSynthesisApi {
    const mockSynth = createMockSpeechSynthesis(voices)
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: mockSynth,
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: MockUtterance,
    })
    return mockSynth
  }

  beforeEach(() => {
    activeMockCtx = null
  })

  afterEach(() => {
    // Cerrar el mock fuerza la recreación del singleton AudioContext en el siguiente test
    if (activeMockCtx) {
      activeMockCtx.state = 'closed'
      activeMockCtx = null
    }
    Object.defineProperty(globalThis, 'AudioContext', {
      configurable: true,
      writable: true,
      value: originalAudioContext,
    })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: originalSpeechSynthesis,
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: originalUtterance,
    })
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      writable: true,
      value: originalVibrate,
    })
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      writable: true,
      value: originalWakeLock,
    })
  })

  it('mantiene AudioContext vivo tras controller.dispose() (<StrictMode>) y solo lo suspende con suspendOutdoorAudio()', () => {
    const ctx = installAudioContext('suspended')
    const synth = installSpeechSynthesis([
      makeVoice({ name: 'Elena Local', lang: 'es-ES', localService: true }),
    ])

    unlockOutdoorAudio()
    expect(ctx.resume).toHaveBeenCalledTimes(1)

    const controller = createOutdoorFeedbackController()
    synth.speaking = true
    controller.dispose()

    // dispose() limpia voiceschanged y cancela voz activa, pero NUNCA suspende ni cierra AudioContext
    expect(ctx.suspend).not.toHaveBeenCalled()
    expect(ctx.close).not.toHaveBeenCalled()
    expect(synth.removeEventListener).toHaveBeenCalledWith(
      'voiceschanged',
      expect.any(Function),
    )
    expect(synth.cancel).toHaveBeenCalledTimes(1)

    // Solo suspendOutdoorAudio() suspende el singleton al salir definitivamente
    suspendOutdoorAudio()
    expect(ctx.suspend).toHaveBeenCalledTimes(1)
  })

  it('selecciona el cue de mayor prioridad según HUNT_CUE_PRECEDENCE y reanuda oportunistamente suspended/interrupted', () => {
    const ctx = installAudioContext('interrupted')
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      writable: true,
      value: vibrateMock,
    })
    const localEs = makeVoice({
      name: 'Pablo Local',
      lang: 'es-ES',
      localService: true,
    })
    const synth = installSpeechSynthesis([localEs])

    const controller = createOutdoorFeedbackController()
    expect(controller.isVibrationSupported()).toBe(true)
    expect(controller.isVoiceSupported()).toBe(true)
    expect(hasLocalSpanishVoiceSupport()).toBe(true)
    expect(DEFAULT_LIVE_SESSION_PREFERENCES).toEqual({
      sound_enabled: true,
      vibration_enabled: true,
      voice_enabled: true,
    })
    expect(createDefaultLiveSessionPreferences()).toEqual({
      sound_enabled: true,
      vibration_enabled: true,
      voice_enabled: true,
    })

    const prefs: LiveSessionPreferences = {
      sound_enabled: true,
      vibration_enabled: true,
      voice_enabled: true,
    }

    // Enviar varios cues mezclados: 'phase_change' gana sobre 'block_start' y 'prep_countdown_tick'
    controller.playCues(
      [
        { kind: 'prep_countdown_tick', countdown_sec: 1, label: '1' },
        { kind: 'phase_change', label: 'Siguiente' },
        { kind: 'block_start', label: 'Go' },
      ],
      prefs,
    )

    expect(ctx.resume).toHaveBeenCalledTimes(1)
    // phase_change emite arpegio de 3 notas y patrón [120, 70, 120]
    expect(ctx.oscillators).toHaveLength(3)
    expect(vibrateMock).toHaveBeenCalledWith([120, 70, 120])
    expect(synth.cancel).not.toHaveBeenCalled() // ni speaking ni pending
    expect(synth.speak).toHaveBeenCalledTimes(1)
    const spoken = synth.speak.mock.calls[0][0] as MockUtterance
    expect(spoken.text).toBe('Siguiente')
    expect(spoken.voice).toBe(localEs)
    expect(spoken.rate).toBe(1.15)

    // Reanudación oportunista también desde 'suspended'
    ctx.state = 'suspended'
    controller.playCues([{ kind: 'block_start', label: 'Go' }], {
      sound_enabled: true,
      vibration_enabled: false,
      voice_enabled: false,
    })
    expect(ctx.resume).toHaveBeenCalledTimes(2)
    controller.dispose()
  })

  it('prohíbe voces TTS en la nube (localService === false), notifica voiceschanged y ejecuta warmupVoice determinista', () => {
    installAudioContext('running')
    const cloudEs = makeVoice({
      name: 'Google Español Cloud',
      lang: 'es-ES',
      localService: false,
    })
    const localEn = makeVoice({
      name: 'Samantha Local',
      lang: 'en-US',
      localService: true,
    })
    const synth = installSpeechSynthesis([cloudEs, localEn])
    const onVoiceSupportChange = vi.fn()

    const controller = createOutdoorFeedbackController({ onVoiceSupportChange })
    expect(controller.isVoiceSupported()).toBe(false)

    // Con solo voces cloud / no españolas: 0 llamadas a speechSynthesis.speak()
    controller.warmupVoice()
    controller.playCues([{ kind: 'block_start', label: 'Go' }], {
      sound_enabled: false,
      vibration_enabled: false,
      voice_enabled: true,
    })
    expect(synth.speak).not.toHaveBeenCalled()

    // Llega voz española local vía voiceschanged -> notifica true reactivamente
    const localEsMx = makeVoice({
      name: 'Paulina Local',
      lang: 'es-MX',
      localService: true,
    })
    synth.setVoices([cloudEs, localEsMx])
    synth.emitVoicesChanged()

    expect(onVoiceSupportChange).toHaveBeenCalledWith(true)
    expect(controller.isVoiceSupported()).toBe(true)

    // warmupVoice() cancela solo si speaking || pending y construye utterance silencioso (' ', volume 0, rate 1)
    controller.warmupVoice()
    expect(synth.cancel).not.toHaveBeenCalled()
    expect(synth.speak).toHaveBeenCalledTimes(1)
    const warmed = synth.speak.mock.calls[0][0] as MockUtterance
    expect(warmed.text).toBe(' ')
    expect(warmed.voice).toBe(localEsMx)
    expect(warmed.lang).toBe('es-MX')
    expect(warmed.volume).toBe(0)
    expect(warmed.rate).toBe(1)

    // Si pending === true, ahora sí invoca cancel() antes de hablar
    synth.pending = true
    controller.playCues([{ kind: 'session_complete', label: 'Finalizado' }], {
      sound_enabled: false,
      vibration_enabled: false,
      voice_enabled: true,
    })
    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(synth.speak).toHaveBeenCalledTimes(2)
    controller.dispose()
  })

  it('degrada silenciosamente sin navigator.vibrate y evita fugas de Wake Lock con guarda wakeLockGen', async () => {
    installAudioContext('running')
    installSpeechSynthesis([])

    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      writable: true,
      value: undefined,
    })

    let resolveWakeLock!: (sentinel: WakeLockSentinel) => void
    const staleRelease = vi.fn(async () => undefined)
    const staleSentinel = {
      released: false,
      type: 'screen',
      release: staleRelease,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as WakeLockSentinel

    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      writable: true,
      value: {
        request: vi.fn(
          () =>
            new Promise<WakeLockSentinel>((resolve) => {
              resolveWakeLock = resolve
            }),
        ),
      },
    })

    const controller = createOutdoorFeedbackController()
    expect(controller.isVibrationSupported()).toBe(false)

    // Lanzar acquireWakeLock() y llamar a releaseWakeLock() antes de que resuelva la promesa
    const pendingAcquire = controller.acquireWakeLock()
    await controller.releaseWakeLock()
    resolveWakeLock(staleSentinel)
    await pendingAcquire

    // La guarda wakeLockGen libera inmediatamente el sentinel tardío sin filtrarlo
    expect(staleRelease).toHaveBeenCalledTimes(1)

    // Verificar también el caso de dispose() mientras request('screen') está en vuelo
    const secondRelease = vi.fn(async () => undefined)
    const secondSentinel = {
      released: false,
      type: 'screen',
      release: secondRelease,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as WakeLockSentinel

    const pendingBeforeDispose = controller.acquireWakeLock()
    controller.dispose()
    resolveWakeLock(secondSentinel)
    await pendingBeforeDispose
    expect(secondRelease).toHaveBeenCalledTimes(1)
  })
})
