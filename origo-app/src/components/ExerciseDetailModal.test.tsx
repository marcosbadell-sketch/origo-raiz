import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExerciseExecutionGuide } from '../data/exerciseGuides'
import { getExerciseById } from '../data/exercises'
import { ExerciseCard } from './ExerciseCard'
import { ExerciseDetailModal } from './ExerciseDetailModal'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

let activeRoot: Root | null = null
let activeContainer: HTMLDivElement | null = null

function unmountActive() {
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
}

function mountComponent(element: React.ReactElement): HTMLDivElement {
  unmountActive()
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
  unmountActive()
})

describe('ExerciseDetailModal y ExerciseCard con Guías de Precisión 113/113 (Fase 1)', () => {
  it('renderiza las 6 secciones estructuradas y sustituye por completo los pasos antiguos 1/4 en el visor visual', () => {
    const exercise = getExerciseById('dns-hard-rolling')
    const guide = getExerciseExecutionGuide('dns-hard-rolling')
    expect(exercise).toBeDefined()
    expect(guide).toBeDefined()
    if (!exercise || !guide) return

    const container = mountComponent(
      <ExerciseDetailModal
        exercise={exercise}
        previousExerciseName={null}
        onClose={vi.fn()}
        onNavigateToExercise={vi.fn()}
        onNavigateBack={vi.fn()}
      />,
    )

    const text = container.textContent ?? ''
    expect(text).toContain('Posición inicial exacta')
    expect(text).toContain(guide.starting_position)
    expect(text).toContain(`${guide.execution_steps.length} pasos · Guía de precisión`)
    expect(text).toContain('Respiración y ritmo')
    expect(text).toContain(guide.breathing_and_tempo)
    expect(text).toContain('Qué debes sentir')
    expect(text).toContain(guide.target_sensation)
    expect(text).toContain('Errores frecuentes a evitar')
    expect(text).toContain(guide.common_mistakes[0].error)
    expect(text).toContain(guide.common_mistakes[0].correction)
    expect(text).toContain('Cuándo parar')
    expect(text).toContain(guide.stop_signal)

    // Los botones del visor visual usan los nuevos pasos resumidos (1/N..N/N) y eliminan los antiguos 1/4
    const stepGroup = container.querySelector(
      '[role="group"][aria-label="Pasos resumidos del movimiento"]',
    )
    expect(stepGroup).not.toBeNull()
    const summaryButtons = Array.from(stepGroup?.querySelectorAll('button') ?? [])
    expect(summaryButtons).toHaveLength(guide.execution_steps.length)
    expect(stepGroup?.textContent ?? '').not.toContain('Paso 1/4')
    expect(stepGroup?.textContent ?? '').not.toContain('Supino extendido (base)')
    expect(stepGroup?.textContent ?? '').toContain(
      `Paso 1/${guide.execution_steps.length}`,
    )
    expect(stepGroup?.textContent ?? '').toContain(guide.step_summaries[0])

    // Al pulsar el último paso resumido se sincroniza la instrucción activa del visor
    const lastIdx = guide.execution_steps.length - 1
    act(() => {
      summaryButtons[lastIdx]?.click()
    })
    expect(summaryButtons[lastIdx]?.getAttribute('aria-pressed')).toBe('true')
    expect(container.textContent ?? '').toContain(guide.execution_steps[lastIdx])

    const orderedSteps = container.querySelectorAll('ol > li')
    expect(orderedSteps).toHaveLength(guide.execution_steps.length)
  })

  it('cubre también ejercicios fuera del Lote 0 con la guía estructurada completa', () => {
    const exercise = getExerciseById('dns-quadruped-rocking')
    const guide = getExerciseExecutionGuide('dns-quadruped-rocking')
    expect(exercise).toBeDefined()
    expect(guide).toBeDefined()
    if (!exercise || !guide) return

    const container = mountComponent(
      <ExerciseDetailModal
        exercise={exercise}
        previousExerciseName={null}
        onClose={vi.fn()}
        onNavigateToExercise={vi.fn()}
        onNavigateBack={vi.fn()}
      />,
    )

    const text = container.textContent ?? ''
    expect(text).toContain('Posición inicial exacta')
    expect(text).toContain(guide.starting_position)
    expect(text).toContain('Errores frecuentes a evitar')
    expect(text).toContain(guide.step_summaries[0])

    const orderedSteps = container.querySelectorAll('ol > li')
    expect(orderedSteps).toHaveLength(guide.execution_steps.length)
  })

  it('muestra el primer paso resumido de la guía en ExerciseCard sin pasos antiguos 1/4', () => {
    const exercise = getExerciseById('contrology-standing-rolldown')
    const guide = getExerciseExecutionGuide('contrology-standing-rolldown')
    expect(exercise).toBeDefined()
    expect(guide).toBeDefined()
    if (!exercise || !guide) return

    const cardDom = mountComponent(
      <ExerciseCard
        exercise={exercise}
        availableWithActiveProfile={true}
        onSelect={vi.fn()}
      />,
    )
    const text = cardDom.textContent ?? ''
    expect(text).toContain(`1/${guide.execution_steps.length} · ${guide.step_summaries[0]}`)
    expect(text).not.toContain('1/4 ·')
  })
})
