import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExercise3DMotionSpec } from '../../data/motion3d/registry'
import { Exercise3DViewer } from './Exercise3DViewer'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

let root: Root | null = null
let container: HTMLDivElement | null = null

afterEach(() => {
  if (root) {
    act(() => {
      root?.unmount()
    })
    root = null
  }
  if (container) {
    container.remove()
    container = null
  }
})

describe('ORIGO (RAÍZ) — Exercise3DViewer controles multi-ángulo y fallback WebGL', () => {
  it('muestra todos los ángulos de cámara (3/4, Lateral, Frontal, Trasera, Superior), actualiza el ángulo activo y notifica si falta WebGL', () => {
    const spec = getExercise3DMotionSpec('leon-hindu-pushups')!
    const onUnavailable = vi.fn()

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(
        <Exercise3DViewer
          spec={spec}
          progressU={0.56}
          ariaLabel="Modelo 3D de Flexiones Hindúes"
          onWebGLUnavailable={onUnavailable}
        />,
      )
    })

    const wrapper = container.querySelector<HTMLDivElement>('[data-viewer-3d]')
    expect(wrapper).not.toBeNull()
    expect(wrapper?.getAttribute('data-viewer-3d')).toBe('leon-hindu-pushups')
    expect(wrapper?.getAttribute('data-camera-preset')).toBe('lateral')
    // En jsdom sin WebGL real debe invocar fallback de forma limpia sin lanzar excepción
    expect(onUnavailable).toHaveBeenCalledTimes(1)

    const buttons = Array.from(container.querySelectorAll('button'))
    const labels = buttons.map((b) => b.textContent?.trim())
    expect(labels).toEqual(['3/4', 'Lateral', 'Frontal', 'Trasera', 'Superior'])

    const frontalBtn = buttons.find((b) => b.textContent?.trim() === 'Frontal')!
    act(() => {
      frontalBtn.click()
    })

    expect(wrapper?.getAttribute('data-camera-preset')).toBe('frontal')
    expect(frontalBtn.getAttribute('aria-pressed')).toBe('true')
  })
})
