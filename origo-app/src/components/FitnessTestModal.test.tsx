import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createEmptyFitnessTestMetrics,
  evaluateFitnessTestHistory,
  type FitnessTestEntry,
} from '../engine/fitnessTest'
import {
  FitnessTestModal,
  FitnessTestSummarySection,
} from './FitnessTestModal'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

const NOW_ISO = '2026-12-09T10:00:00.000Z'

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

class MockTestUtterance {
  text: string
  voice: SpeechSynthesisVoice | null = null
  lang = ''
  volume = 1
  rate = 1

  constructor(text: string) {
    this.text = text
  }
}

function installLocalSpanishVoiceForModal() {
  const speak = vi.fn()
  const localVoice = {
    name: 'Pablo Local',
    lang: 'es-ES',
    localService: true,
    default: true,
    voiceURI: 'Pablo Local',
  } as SpeechSynthesisVoice

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: {
      speaking: false,
      pending: false,
      getVoices: vi.fn(() => [localVoice]),
      speak,
      cancel: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    configurable: true,
    writable: true,
    value: MockTestUtterance,
  })
  return { speak }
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

afterEach(() => {
  vi.useRealTimers()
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

describe('ORIGO (RAÍZ) — UI del Test de Estado Físico (pierna, core, modo guiado y GPS local)', () => {
  it('permite registrar tren superior, pierna, abdomen/core, velocidad y cardio desde FitnessTestModal', () => {
    const onSaveTest = vi.fn()
    const previous: FitnessTestEntry = {
      id: 'ft-prev',
      date: '2026-11-15T09:00:00.000Z',
      metrics: {
        ...createEmptyFitnessTestMetrics(),
        pushups_60s: 25,
        squats_60s: 36,
        plank_sec: 70,
        sprint_50m_sec: 8.5,
        run_1km_sec: 320,
      },
      notes: null,
    }
    const evalPrev = evaluateFitnessTestHistory([previous], NOW_ISO)

    const container = mountComponent(
      <FitnessTestModal
        evaluation={evalPrev}
        tests={[previous]}
        timeZone="UTC"
        onSaveTest={onSaveTest}
        onDeleteTest={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    const setInputValue = (selector: string, val: string) => {
      const input = container.querySelector<HTMLInputElement>(selector)
      expect(input).not.toBeNull()
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set
      act(() => {
        setter?.call(input, val)
        input?.dispatchEvent(new Event('input', { bubbles: true }))
        input?.dispatchEvent(new Event('change', { bubbles: true }))
      })
    }

    setInputValue('#ft-pushups-60s', '35')
    setInputValue('#ft-squats-60s', '48')
    setInputValue('#ft-lunges-60s', '38')
    setInputValue('#ft-plank-sec', '105')
    setInputValue('#ft-core-reps-60s', '42')
    setInputValue('#ft-sprint-50m', '7.8')
    setInputValue('#ft-1km-min', '4')
    setInputValue('#ft-1km-sec', '45')

    const form = container.querySelector('form')
    expect(form).not.toBeNull()
    act(() => {
      form?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(onSaveTest).toHaveBeenCalledTimes(1)
    const saved = onSaveTest.mock.calls[0][0] as FitnessTestEntry
    expect(saved.metrics.pushups_60s).toBe(35)
    expect(saved.metrics.squats_60s).toBe(48)
    expect(saved.metrics.lunges_60s).toBe(38)
    expect(saved.metrics.plank_sec).toBe(105)
    expect(saved.metrics.core_reps_60s).toBe(42)
    expect(saved.metrics.sprint_50m_sec).toBe(7.8)
    expect(saved.metrics.run_1km_sec).toBe(285)
  })

  it('ejecuta plancha abdominal en modo guiado en vivo, vuelca el tiempo al formulario y permite ajustarlo manualmente', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'))

    const evalEmpty = evaluateFitnessTestHistory([], NOW_ISO)
    const container = mountComponent(
      <FitnessTestModal
        evaluation={evalEmpty}
        tests={[]}
        timeZone="UTC"
        onSaveTest={vi.fn()}
        onDeleteTest={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    // Abrir modo guiado de Plancha abdominal
    const cronoBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Crono vivo'),
    )
    expect(cronoBtn).toBeDefined()
    act(() => {
      cronoBtn?.click()
    })
    expect(container.textContent).toContain('Plancha abdominal cronometrada')

    // Salida directa y avance de 62 s
    const startDirectBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Salida directa'),
    )
    expect(startDirectBtn).toBeDefined()
    act(() => {
      startDirectBtn?.click()
    })

    act(() => {
      vi.advanceTimersByTime(62_000)
    })

    // Parar y volcar resultado
    const stopBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Parar y volcar resultado'),
    )
    expect(stopBtn).toBeDefined()
    act(() => {
      stopBtn?.click()
    })

    // El campo #ft-plank-sec recibe automáticamente "62" y sigue siendo editable manualmente
    const plankInput = container.querySelector<HTMLInputElement>('#ft-plank-sec')
    expect(plankInput?.value).toBe('62')
    expect(plankInput?.readOnly).toBe(false)
  })

  it('ofrece respaldo automático a cronómetro manual cuando el permiso GPS local es denegado en 50 m', () => {
    const clearWatch = vi.fn()
    const watchPosition = vi.fn(
      (
        _success: PositionCallback,
        error?: PositionErrorCallback | null,
      ): number => {
        error?.({
          code: 1,
          message: 'User denied Geolocation',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        })
        return 7
      },
    )
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { watchPosition, clearWatch },
    })

    const evalEmpty = evaluateFitnessTestHistory([], NOW_ISO)
    const container = mountComponent(
      <FitnessTestModal
        evaluation={evalEmpty}
        tests={[]}
        timeZone="UTC"
        onSaveTest={vi.fn()}
        onDeleteTest={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    // Lanzar GPS / Crono del primer campo (Sprint 50 m)
    const gpsBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('GPS / Crono'),
    )
    expect(gpsBtn).toBeDefined()
    act(() => {
      gpsBtn?.click()
    })

    expect(watchPosition).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Permiso de ubicación denegado')
    // Cambió automáticamente a Cronómetro manual (aria-pressed="true")
    const manualToggle = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Cronómetro manual'),
    )
    expect(manualToggle?.getAttribute('aria-pressed')).toBe('true')
  })

  it('muestra la comparativa de mejora frente al test anterior en FitnessTestSummarySection', () => {
    const onOpenModal = vi.fn()
    const t1: FitnessTestEntry = {
      id: 'ft-1',
      date: '2026-11-10T09:00:00.000Z',
      metrics: {
        ...createEmptyFitnessTestMetrics(),
        pushups_60s: 26,
        squats_60s: 36,
        plank_sec: 75,
        sprint_50m_sec: 8.6,
        run_1km_sec: 320,
      },
      notes: null,
    }
    const t2: FitnessTestEntry = {
      id: 'ft-2',
      date: '2026-12-08T09:00:00.000Z',
      metrics: {
        ...createEmptyFitnessTestMetrics(),
        pushups_60s: 34,
        squats_60s: 46,
        plank_sec: 105,
        sprint_50m_sec: 7.9,
        run_1km_sec: 290,
      },
      notes: null,
    }

    const evaluation = evaluateFitnessTestHistory([t1, t2], NOW_ISO)
    const container = mountComponent(
      <FitnessTestSummarySection
        evaluation={evaluation}
        timeZone="UTC"
        onOpenModal={onOpenModal}
      />,
    )

    expect(container.textContent).toContain('Mejora real')
    expect(container.textContent).toContain('+8 rep.')
    expect(container.textContent).toContain('+10 rep.')
    expect(container.textContent).toContain('+30 s')
    expect(container.textContent).toContain('-0.7 s')
    expect(container.textContent).toContain('-30 s')

    const openBtn = container.querySelector('button')
    expect(openBtn).not.toBeNull()
    act(() => {
      openBtn?.click()
    })
    expect(onOpenModal).toHaveBeenCalledTimes(1)
  })

  it('arranca el modo guiado del Test de Estado Físico con voz activada por defecto, permite silenciarla y vuelve activada al reabrir', () => {
    const { speak } = installLocalSpanishVoiceForModal()
    const evalEmpty = evaluateFitnessTestHistory([], NOW_ISO)

    const container = mountComponent(
      <FitnessTestModal
        evaluation={evalEmpty}
        tests={[]}
        timeZone="UTC"
        onSaveTest={vi.fn()}
        onDeleteTest={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    // Abrir prueba guiada de Plancha abdominal
    const openCronoBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Crono vivo'),
    )
    expect(openCronoBtn).toBeDefined()
    act(() => {
      openCronoBtn?.click()
    })

    const voiceBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Activar o desactivar voz local offline"]',
    )
    expect(voiceBtn).not.toBeNull()
    expect(voiceBtn?.disabled).toBe(false)
    expect(voiceBtn?.getAttribute('aria-pressed')).toBe('true')

    // Salida directa emite voz ('¡GO!') sin requerir activar el botón manualmente
    const startDirectBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Salida directa'),
    )
    act(() => {
      startDirectBtn?.click()
    })
    expect(speak).toHaveBeenCalledTimes(1)
    expect((speak.mock.calls[0][0] as MockTestUtterance).text).toBe('¡GO!')

    // Silenciar puntualmente durante la prueba
    act(() => {
      voiceBtn?.click()
    })
    expect(voiceBtn?.getAttribute('aria-pressed')).toBe('false')

    // Volver al formulario y abrir de nuevo una prueba guiada -> voz vuelve activada por defecto
    const backBtn = Array.from(container.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Volver al formulario'),
    )
    act(() => {
      backBtn?.click()
    })

    const openAgainBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Crono vivo'),
    )
    act(() => {
      openAgainBtn?.click()
    })

    const voiceBtnReopened = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Activar o desactivar voz local offline"]',
    )
    expect(voiceBtnReopened?.getAttribute('aria-pressed')).toBe('true')
  })
})
