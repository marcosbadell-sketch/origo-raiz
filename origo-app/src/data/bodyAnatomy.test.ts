import { describe, expect, it } from 'vitest'
import { BODY_ZONES } from '../types/domain'
import {
  ANATOMICAL_REGIONS,
  ANATOMY_VIEWBOX,
  computeZoneStatusForRegionChange,
  getAnatomicalRegionById,
  getDefaultRegionForBodyZone,
  getRegionsByView,
  getRegionsForBodyZone,
  mapBodyZones,
  resolveBodyZoneForRegion,
  resolveEffectiveRegionStatuses,
  type AnatomyLabelBox,
} from './bodyAnatomy'

function boxesOverlapWithMargin(
  a: AnatomyLabelBox,
  b: AnatomyLabelBox,
  margin: number,
): boolean {
  return (
    a.x < b.x + b.width + margin &&
    a.x + a.width + margin > b.x &&
    a.y < b.y + b.height + margin &&
    a.y + a.height + margin > b.y
  )
}

describe('ORIGO (RAÍZ) — Modelo anatómico doble (Frente y Espaldas)', () => {
  it('cubre de forma determinista el 100 % de las 10 BodyZone con 21 regiones independientes (10 Frente + 11 Espaldas)', () => {
    const frontRegions = getRegionsByView('front')
    const backRegions = getRegionsByView('back')

    expect(frontRegions).toHaveLength(10)
    expect(backRegions).toHaveLength(11)
    expect(ANATOMICAL_REGIONS).toHaveLength(21)

    const ids = new Set<string>()
    const validZones = new Set<string>(BODY_ZONES)
    for (const region of ANATOMICAL_REGIONS) {
      expect(ids.has(region.id)).toBe(false)
      ids.add(region.id)
      expect(validZones.has(region.zone)).toBe(true)
      expect(region.label.trim().length).toBeGreaterThan(0)
      expect(region.label.length).toBeLessThanOrEqual(16)
      expect(region.full_label.trim().length).toBeGreaterThan(0)
      expect(region.shapes.length).toBeGreaterThanOrEqual(1)
      expect(resolveBodyZoneForRegion(region.id)).toBe(region.zone)
      expect(getAnatomicalRegionById(region.id)).toEqual(region)
    }

    for (const zone of BODY_ZONES) {
      const mapped = getRegionsForBodyZone(zone)
      expect(
        mapped.length,
        `La zona "${zone}" debe tener al menos una región anatómica interactiva`,
      ).toBeGreaterThanOrEqual(1)
      expect(getDefaultRegionForBodyZone(zone).zone).toBe(zone)
    }
  })

  it('separa explícitamente Hombro, Pecho y Dorsal, mapea cada región a su BodyZone y resiste claves de Object.prototype', () => {
    // Separación explícita Hombro / Pecho / Hombro post. / Dorsal
    const shoulderFront = getAnatomicalRegionById('front-shoulders')
    const chestFront = getAnatomicalRegionById('front-chest')
    const shoulderBack = getAnatomicalRegionById('back-shoulders')
    const latsBack = getAnatomicalRegionById('back-lats')

    expect(shoulderFront?.label).toBe('Hombro')
    expect(chestFront?.label).toBe('Pecho')
    expect(shoulderBack?.label).toBe('Hombro post.')
    expect(latsBack?.label).toBe('Dorsal')

    expect(shoulderFront?.view).toBe('front')
    expect(chestFront?.view).toBe('front')
    expect(shoulderBack?.view).toBe('back')
    expect(latsBack?.view).toBe('back')

    expect(resolveBodyZoneForRegion('front-shoulders')).toBe('shoulders')
    expect(resolveBodyZoneForRegion('front-chest')).toBe('shoulders')
    expect(resolveBodyZoneForRegion('back-shoulders')).toBe('shoulders')
    expect(resolveBodyZoneForRegion('back-lats')).toBe('shoulders')

    // Resto de regiones clave en Frente y Espaldas
    expect(resolveBodyZoneForRegion('front-neck')).toBe('neck')
    expect(resolveBodyZoneForRegion('front-elbows')).toBe('elbows')
    expect(resolveBodyZoneForRegion('front-wrists')).toBe('wrists')
    expect(resolveBodyZoneForRegion('front-core')).toBe('core')
    expect(resolveBodyZoneForRegion('front-hips')).toBe('hips')
    expect(resolveBodyZoneForRegion('front-quads')).toBe('knees')
    expect(resolveBodyZoneForRegion('front-knees')).toBe('knees')
    expect(resolveBodyZoneForRegion('front-ankles')).toBe('ankles')

    expect(resolveBodyZoneForRegion('back-neck')).toBe('neck')
    expect(resolveBodyZoneForRegion('back-elbows')).toBe('elbows')
    expect(resolveBodyZoneForRegion('back-wrists')).toBe('wrists')
    expect(resolveBodyZoneForRegion('back-lower-back')).toBe('lower_back')
    expect(resolveBodyZoneForRegion('back-glutes')).toBe('hips')
    expect(resolveBodyZoneForRegion('back-hamstrings')).toBe('posterior_chain')
    expect(resolveBodyZoneForRegion('back-knees')).toBe('knees')
    expect(resolveBodyZoneForRegion('back-calves')).toBe('posterior_chain')
    expect(resolveBodyZoneForRegion('back-ankles')).toBe('ankles')

    // Diferenciación explícita anterior vs. posterior en Codo, Muñeca, Rodilla y Tobillo
    const pairedJoints: Array<[string, string]> = [
      ['front-elbows', 'back-elbows'],
      ['front-wrists', 'back-wrists'],
      ['front-knees', 'back-knees'],
      ['front-ankles', 'back-ankles'],
    ]
    for (const [frontId, backId] of pairedJoints) {
      const frontRegion = getAnatomicalRegionById(frontId)
      const backRegion = getAnatomicalRegionById(backId)
      expect(frontRegion).not.toBeNull()
      expect(backRegion).not.toBeNull()
      expect(frontRegion!.view).toBe('front')
      expect(backRegion!.view).toBe('back')
      expect(frontRegion!.label).not.toBe(backRegion!.label)
      expect(frontRegion!.full_label).not.toBe(backRegion!.full_label)
      expect(frontRegion!.plane_tag).toBe('Cara anterior')
      expect(backRegion!.plane_tag).toBe('Cara posterior')
      expect(frontRegion!.shapes).not.toEqual(backRegion!.shapes)
      expect((frontRegion!.detail_paths ?? []).length).toBeGreaterThanOrEqual(2)
      expect((backRegion!.detail_paths ?? []).length).toBeGreaterThanOrEqual(2)
      expect(frontRegion!.detail_paths).not.toEqual(backRegion!.detail_paths)
    }

    // Rodilla posterior / Corva explícitamente en Vista de Espaldas -> knees
    const backKnee = getAnatomicalRegionById('back-knees')
    expect(backKnee?.label).toBe('Rodilla / Corva')
    expect(backKnee?.full_label).toContain('Corva')
    expect(backKnee?.zone).toBe('knees')

    // Inmunidad frente a claves desconocidas o de Object.prototype
    expect(resolveBodyZoneForRegion('unknown-region')).toBeNull()
    expect(resolveBodyZoneForRegion('constructor')).toBeNull()
    expect(resolveBodyZoneForRegion('toString')).toBeNull()
    expect(resolveBodyZoneForRegion('__proto__')).toBeNull()
    expect(getAnatomicalRegionById('__proto__')).toBeNull()
  })

  it('mantiene todas las etiquetas, anclajes y formas dentro del viewBox sin solapamientos', () => {
    for (const view of ['front', 'back'] as const) {
      const regions = getRegionsByView(view)

      for (const region of regions) {
        const box = region.label_box
        expect(box.x, `${region.id} x`).toBeGreaterThanOrEqual(0)
        expect(box.y, `${region.id} y`).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, `${region.id} right`).toBeLessThanOrEqual(
          ANATOMY_VIEWBOX.width,
        )
        expect(box.y + box.height, `${region.id} bottom`).toBeLessThanOrEqual(
          ANATOMY_VIEWBOX.height,
        )

        expect(region.anchor.x).toBeGreaterThanOrEqual(120)
        expect(region.anchor.x).toBeLessThanOrEqual(280)
        expect(region.anchor.y).toBeGreaterThanOrEqual(12)
        expect(region.anchor.y).toBeLessThanOrEqual(348)

        for (const shape of region.shapes) {
          if (shape.kind === 'ellipse') {
            expect(shape.cx - shape.rx).toBeGreaterThanOrEqual(120)
            expect(shape.cx + shape.rx).toBeLessThanOrEqual(280)
            expect(shape.cy - shape.ry).toBeGreaterThanOrEqual(12)
            expect(shape.cy + shape.ry).toBeLessThanOrEqual(352)
          }
        }
      }

      // Ningún par de etiquetas de la misma vista se solapa (margen de seguridad >= 8 px)
      for (let i = 0; i < regions.length; i++) {
        for (let j = i + 1; j < regions.length; j++) {
          const a = regions[i]
          const b = regions[j]
          expect(
            boxesOverlapWithMargin(a.label_box, b.label_box, 8),
            `Solapamiento detectado entre etiquetas "${a.id}" y "${b.id}" en vista "${view}"`,
          ).toBe(false)
        }
      }
    }
  })

  it('mantiene grados visuales independientes por región y actualiza únicamente su BodyZone asociada', () => {
    const greenZones = mapBodyZones(() => 0 as const)

    // Marcar Pecho (front-chest) = 2 solo marca front-chest y devuelve shoulders = 2
    const chestChange = computeZoneStatusForRegionChange(
      greenZones,
      {},
      'front-chest',
      2,
    )
    expect(chestChange).not.toBeNull()
    expect(chestChange!.zone).toBe('shoulders')
    expect(chestChange!.nextZoneStatus).toBe(2)

    const zonesAfterChest = { ...greenZones, shoulders: chestChange!.nextZoneStatus }
    const effAfterChest = resolveEffectiveRegionStatuses(
      zonesAfterChest,
      chestChange!.nextRegionStatuses,
    )
    expect(effAfterChest['front-chest']).toBe(2)
    expect(effAfterChest['front-shoulders']).toBe(0)
    expect(effAfterChest['back-shoulders']).toBe(0)
    expect(effAfterChest['back-lats']).toBe(0)

    // Marcar Dorsal (back-lats) = 3 mantiene Pecho = 2, Dorsal = 3, Hombros = 0 y eleva shoulders a 3
    const latsChange = computeZoneStatusForRegionChange(
      zonesAfterChest,
      chestChange!.nextRegionStatuses,
      'back-lats',
      3,
    )
    expect(latsChange!.zone).toBe('shoulders')
    expect(latsChange!.nextZoneStatus).toBe(3)

    const zonesAfterLats = { ...zonesAfterChest, shoulders: latsChange!.nextZoneStatus }
    const effAfterLats = resolveEffectiveRegionStatuses(
      zonesAfterLats,
      latsChange!.nextRegionStatuses,
    )
    expect(effAfterLats['front-chest']).toBe(2)
    expect(effAfterLats['back-lats']).toBe(3)
    expect(effAfterLats['front-shoulders']).toBe(0)
    expect(effAfterLats['back-shoulders']).toBe(0)

    // Bajar Dorsal de nuevo a 0 reduce shoulders a 2 (conservando Pecho = 2)
    const latsCleared = computeZoneStatusForRegionChange(
      zonesAfterLats,
      latsChange!.nextRegionStatuses,
      'back-lats',
      0,
    )
    expect(latsCleared!.zone).toBe('shoulders')
    expect(latsCleared!.nextZoneStatus).toBe(2)

    // Reiniciar todas las zonas a 0 limpia todas las regiones
    const resetEffective = resolveEffectiveRegionStatuses(
      greenZones,
      latsChange!.nextRegionStatuses,
    )
    for (const region of ANATOMICAL_REGIONS) {
      expect(resetEffective[region.id]).toBe(0)
    }
  })
})
