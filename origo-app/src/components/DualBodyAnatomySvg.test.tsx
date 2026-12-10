import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildDiscomfortHeatmap } from '../engine/ancestralAnalytics'
import {
  BODY_ZONES,
  type BodyCheckIn,
  type BodyZone,
  type BodyZoneStatusMap,
  type ZoneStatus,
} from '../types/domain'
import { BodyHeatmapSvg } from './BodyHeatmapSvg'
import { BodyTrafficLightSelector } from './BodyTrafficLightSelector'
import { createDefaultGreenZones } from './sessionMeta'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

let activeRoot: Root | null = null
let activeContainer: HTMLDivElement | null = null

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

describe('ORIGO (RAÍZ) — Interacción anatómica Frente + Espaldas (selección única y sin panel fijo)', () => {
  it('mantiene selección exclusiva de una sola región (Hombro/Pecho/Dorsal/Cuádriceps/Isquiosurales), sin panel fixed/sticky y asigna grados 0–3', () => {
    const onZoneChange = vi.fn()
    const onResetAllGreen = vi.fn()
    const zones = createDefaultGreenZones()
    zones.lower_back = 2

    const container = mountComponent(
      <BodyTrafficLightSelector
        zonesStatus={zones}
        sleepQuality={4}
        perceivedEnergy={4}
        notes=""
        onZoneChange={onZoneChange}
        onResetAllGreen={onResetAllGreen}
        onSleepChange={vi.fn()}
        onEnergyChange={vi.fn()}
        onNotesChange={vi.fn()}
      />,
    )

    // Renderiza etiquetas separadas de Hombro, Pecho, Dorsal y caras diferenciadas anterior/posterior + Corva
    expect(container.textContent).toContain('Vista de Frente')
    expect(container.textContent).toContain('Vista de Espaldas')
    expect(container.textContent).toContain('Hombro')
    expect(container.textContent).toContain('Pecho')
    expect(container.textContent).toContain('Dorsal')
    expect(container.textContent).toContain('Cuádriceps')
    expect(container.textContent).toContain('Isquiosurales')
    expect(container.textContent).toContain('Codo ant.')
    expect(container.textContent).toContain('Codo post.')
    expect(container.textContent).toContain('Muñeca (palma)')
    expect(container.textContent).toContain('Muñeca (dorso)')
    expect(container.textContent).toContain('Rodilla ant.')
    expect(container.textContent).toContain('Rodilla / Corva')
    expect(container.textContent).toContain('Tobillo ant.')
    expect(container.textContent).toContain('Tobillo post.')
    // El bloque "Resumen rápido de las 10 zonas del semáforo" ha sido retirado
    expect(container.textContent).not.toContain(
      'Resumen rápido de las 10 zonas del semáforo',
    )

    // El panel de grado NO usa posicionamiento fixed ni sticky
    const gradePanel = container.querySelector<HTMLElement>(
      'div[role="region"][aria-label^="Grado para"]',
    )
    expect(gradePanel).not.toBeNull()
    expect(gradePanel?.className).not.toContain('fixed')
    expect(gradePanel?.className).not.toContain('sticky')

    const getPressedRegionIds = (): string[] =>
      Array.from(
        container.querySelectorAll<SVGGElement>(
          'g[role="button"][aria-pressed="true"]',
        ),
      ).map((el) => el.getAttribute('data-region-id') ?? '')

    // Al pulsar Pecho: SOLO front-chest queda resaltada (ni front-shoulders ni back-lats)
    const chestEl = container.querySelector<SVGGElement>(
      'g[data-region-id="front-chest"]',
    )
    expect(chestEl).not.toBeNull()
    act(() => {
      chestEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['front-chest'])
    expect(gradePanel?.textContent).toContain('Pecho (pectoral)')
    expect(gradePanel?.textContent).toContain('Semáforo: Hombros')

    // Sin recuadro blanco de foco envolvente en el grupo SVG seleccionado: conserva solo el resaltado limpio propio
    const chestClass = chestEl?.getAttribute('class') ?? ''
    expect(chestClass).toContain('outline-none')
    expect(chestClass).toContain('focus:outline-none')
    expect(chestClass).toContain('focus-visible:outline-none')
    expect(chestClass).not.toContain('focus-visible:outline-2')
    expect(chestEl?.style.outlineStyle).toBe('none')
    const chestPill = chestEl?.querySelector<SVGRectElement>(
      'rect[data-region-pill="front-chest"]',
    )
    expect(chestPill?.getAttribute('stroke')).toBe('#fbbf24')
    const chestShapes = Array.from(
      chestEl?.querySelectorAll('path, ellipse') ?? [],
    )
    expect(chestShapes.length).toBeGreaterThan(0)
    for (const shape of chestShapes) {
      expect(shape.getAttribute('stroke')).not.toBe('#ffffff')
    }

    // Al pulsar Dorsal: SOLO back-lats queda resaltada
    const latsEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-lats"]',
    )
    expect(latsEl).not.toBeNull()
    act(() => {
      latsEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['back-lats'])
    expect(gradePanel?.textContent).toContain('Dorsal y espalda alta')

    // Al pulsar Isquiosurales: SOLO back-hamstrings queda resaltada (no Gemelo) y marcar Naranja llama posterior_chain = 2
    const hamstringsEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-hamstrings"]',
    )
    expect(hamstringsEl).not.toBeNull()
    act(() => {
      hamstringsEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['back-hamstrings'])

    const orangeBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('2 · Naranja'),
    )
    expect(orangeBtn).toBeDefined()
    act(() => {
      orangeBtn?.click()
    })
    expect(onZoneChange).toHaveBeenCalledWith('posterior_chain', 2)

    // Al pulsar Cuádriceps: SOLO front-quads queda resaltada (no Rodilla) y marcar Rojo llama knees = 3
    const quadsEl = container.querySelector<SVGGElement>(
      'g[data-region-id="front-quads"]',
    )
    expect(quadsEl).not.toBeNull()
    act(() => {
      quadsEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['front-quads'])
    expect(gradePanel?.textContent).toContain('Cuádriceps (muslo anterior)')
    expect(gradePanel?.textContent).toContain('Semáforo: Rodillas')

    const redBtn = Array.from(container.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('3 · Rojo'),
    )
    expect(redBtn).toBeDefined()
    act(() => {
      redBtn?.click()
    })
    expect(onZoneChange).toHaveBeenCalledWith('knees', 3)

    // Diferenciación y selección exclusiva en Codo anterior vs. posterior, Muñeca palma vs. dorso, Tobillo ant. vs. post. y Rodilla posterior / Corva
    const backElbowEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-elbows"]',
    )
    expect(backElbowEl).not.toBeNull()
    expect(
      backElbowEl?.querySelector('[data-detail-layer="back-elbows"]'),
    ).not.toBeNull()
    expect(backElbowEl?.querySelector('polygon')).not.toBeNull()
    act(() => {
      backElbowEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['back-elbows'])
    expect(gradePanel?.textContent).toContain('Codo posterior')
    expect(gradePanel?.textContent).toContain('Cara posterior')

    const frontElbowEl = container.querySelector<SVGGElement>(
      'g[data-region-id="front-elbows"]',
    )
    expect(frontElbowEl).not.toBeNull()
    expect(frontElbowEl?.querySelector('circle')).not.toBeNull()
    act(() => {
      frontElbowEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['front-elbows'])
    expect(gradePanel?.textContent).toContain('Codo anterior')
    expect(gradePanel?.textContent).toContain('Cara anterior')

    const backKneeEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-knees"]',
    )
    expect(backKneeEl).not.toBeNull()
    expect(
      backKneeEl?.querySelector('[data-detail-layer="back-knees"]'),
    ).not.toBeNull()
    act(() => {
      backKneeEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(getPressedRegionIds()).toEqual(['back-knees'])
    expect(gradePanel?.textContent).toContain(
      'Rodilla posterior / Corva (fosa poplítea)',
    )
    expect(gradePanel?.textContent).toContain('Semáforo: Rodillas')

    act(() => {
      orangeBtn?.click()
    })
    expect(onZoneChange).toHaveBeenCalledWith('knees', 2)

    // Botón Reiniciar a Verde intacto
    const resetBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.includes('Reiniciar a Verde'),
    )
    expect(resetBtn).toBeDefined()
    act(() => {
      resetBtn?.click()
    })
    expect(onResetAllGreen).toHaveBeenCalledTimes(1)
  })

  it('al asignar grado (0–3) a una región concreta solo marca visualmente esa región y modifica únicamente su BodyZone', () => {
    let latestZones: BodyZoneStatusMap = createDefaultGreenZones()

    function StatefulSelectorHarness() {
      const [zonesStatus, setZonesStatus] = useState<BodyZoneStatusMap>(() =>
        createDefaultGreenZones(),
      )
      return (
        <BodyTrafficLightSelector
          zonesStatus={zonesStatus}
          sleepQuality={4}
          perceivedEnergy={4}
          notes=""
          onZoneChange={(zone: BodyZone, status: ZoneStatus) => {
            setZonesStatus((prev) => {
              const next = { ...prev, [zone]: status }
              latestZones = next
              return next
            })
          }}
          onResetAllGreen={() => {
            const reset = createDefaultGreenZones()
            latestZones = reset
            setZonesStatus(reset)
          }}
          onSleepChange={vi.fn()}
          onEnergyChange={vi.fn()}
          onNotesChange={vi.fn()}
        />
      )
    }

    const container = mountComponent(<StatefulSelectorHarness />)
    expect(container.textContent).not.toContain(
      'Resumen rápido de las 10 zonas del semáforo',
    )

    const clickRegion = (regionId: string) => {
      const el = container.querySelector<SVGGElement>(
        `g[data-region-id="${regionId}"]`,
      )
      expect(el).not.toBeNull()
      act(() => {
        el?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      })
    }

    const clickGrade = (label: string) => {
      const btn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(label),
      )
      expect(btn).toBeDefined()
      act(() => {
        btn?.click()
      })
    }

    const getHighlightedRegionIds = (): string[] =>
      Array.from(
        container.querySelectorAll<SVGGElement>(
          'g[data-region-highlighted="true"]',
        ),
      ).map((el) => el.getAttribute('data-region-id') ?? '')

    const getPressedRegionIds = (): string[] =>
      Array.from(
        container.querySelectorAll<SVGGElement>(
          'g[role="button"][aria-pressed="true"]',
        ),
      ).map((el) => el.getAttribute('data-region-id') ?? '')

    // 1. Marcar Pecho (front-chest) = 2 Naranja: SOLO Pecho se marca (no Hombro, ni Hombro post., ni Dorsal)
    clickRegion('front-chest')
    clickGrade('2 · Naranja')

    expect(getPressedRegionIds()).toEqual(['front-chest'])
    expect(getHighlightedRegionIds()).toEqual(['front-chest'])
    expect(
      container
        .querySelector('g[data-region-id="front-chest"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('2')
    expect(
      container
        .querySelector('g[data-region-id="front-shoulders"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('0')
    expect(
      container
        .querySelector('g[data-region-id="back-lats"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('0')
    expect(latestZones.shoulders).toBe(2)
    for (const z of BODY_ZONES) {
      if (z !== 'shoulders') {
        expect(latestZones[z]).toBe(0)
      }
    }

    // 2. Marcar Codo ant. (front-elbows) = 3 Rojo: SOLO añade Codo ant. (no Codo post.)
    clickRegion('front-elbows')
    clickGrade('3 · Rojo')

    expect(getPressedRegionIds()).toEqual(['front-elbows'])
    expect(getHighlightedRegionIds().sort()).toEqual([
      'front-chest',
      'front-elbows',
    ])
    expect(
      container
        .querySelector('g[data-region-id="back-elbows"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('0')
    expect(latestZones.elbows).toBe(3)
    expect(latestZones.shoulders).toBe(2)

    // 3. Marcar Rodilla / Corva (back-knees) = 1 Amarillo: SOLO marca back-knees (no front-knees ni front-quads)
    clickRegion('back-knees')
    clickGrade('1 · Amarillo')

    expect(getPressedRegionIds()).toEqual(['back-knees'])
    expect(getHighlightedRegionIds().sort()).toEqual([
      'back-knees',
      'front-chest',
      'front-elbows',
    ])
    expect(
      container
        .querySelector('g[data-region-id="front-knees"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('0')
    expect(
      container
        .querySelector('g[data-region-id="front-quads"]')
        ?.getAttribute('data-region-badge'),
    ).toBe('0')
    expect(latestZones.knees).toBe(1)

    // 4. Reiniciar a Verde limpia todas las regiones y todas las BodyZone
    clickGrade('Reiniciar a Verde')
    expect(getHighlightedRegionIds()).toEqual([])
    for (const z of BODY_ZONES) {
      expect(latestZones[z]).toBe(0)
    }
  })

  it('mantiene selección exclusiva de 1 región en el Mapa de calor y muestra el detalle exacto de la zona', () => {
    const checkIn1: BodyCheckIn = {
      id: 'ci-1',
      date: '2026-12-08T09:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: {
        ...createDefaultGreenZones(),
        lower_back: 2,
        posterior_chain: 1,
      },
    }
    const checkIn2: BodyCheckIn = {
      id: 'ci-2',
      date: '2026-12-09T09:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 4,
      zones_status: {
        ...createDefaultGreenZones(),
        lower_back: 3,
      },
    }

    const report = buildDiscomfortHeatmap({
      check_ins: [checkIn2, checkIn1],
      now_iso: '2026-12-09T12:00:00.000Z',
      window_days: 30,
      time_zone: 'UTC',
    })

    const container = mountComponent(<BodyHeatmapSvg report={report} />)

    const pressedInitial = container.querySelectorAll(
      'g[role="button"][aria-pressed="true"]',
    )
    expect(pressedInitial).toHaveLength(1)
    expect(pressedInitial[0]?.getAttribute('data-region-id')).toBe(
      'back-lower-back',
    )

    // Pulsar "Gemelo" en vista de Espaldas resalta únicamente back-calves y muestra Cadena Posterior (50 %)
    const calvesEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-calves"]',
    )
    expect(calvesEl).not.toBeNull()
    act(() => {
      calvesEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    const pressedAfter = container.querySelectorAll(
      'g[role="button"][aria-pressed="true"]',
    )
    expect(pressedAfter).toHaveLength(1)
    expect(pressedAfter[0]?.getAttribute('data-region-id')).toBe('back-calves')

    const detailHeading = container.querySelector('h4')
    expect(detailHeading?.textContent).toContain('Gemelos y sóleo')
    expect(container.textContent).toContain(
      'Semáforo: Cadena Posterior (Isquios / Gemelos)',
    )
    expect(container.textContent).toContain('50 %')

    // Pulsar "Rodilla / Corva" en el Mapa de calor resalta únicamente back-knees y muestra Rodillas
    const backKneeHeatmapEl = container.querySelector<SVGGElement>(
      'g[data-region-id="back-knees"]',
    )
    expect(backKneeHeatmapEl).not.toBeNull()
    act(() => {
      backKneeHeatmapEl?.dispatchEvent(
        new MouseEvent('click', { bubbles: true }),
      )
    })
    const pressedKnee = container.querySelectorAll(
      'g[role="button"][aria-pressed="true"]',
    )
    expect(pressedKnee).toHaveLength(1)
    expect(pressedKnee[0]?.getAttribute('data-region-id')).toBe('back-knees')
    expect(container.querySelector('h4')?.textContent).toContain(
      'Rodilla posterior / Corva',
    )
    expect(container.textContent).toContain('Semáforo: Rodillas')
  })
})
