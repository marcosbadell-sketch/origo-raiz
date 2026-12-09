import { describe, expect, it } from 'vitest'
import { EXERCISES, getExerciseById } from './exercises'
import {
  EXERCISE_VISUAL_OVERRIDES,
  EXERCISE_VISUAL_SCENES,
  isValidLocalMediaAssetKey,
  MEDIA_SCENE_IDS,
  resolveExerciseVisualSpec,
  type SceneApparatus,
  type StickPoseFrame,
} from './exerciseMedia'

const SPECIALIZED_EQUIPMENT_APPARATUS: ReadonlySet<SceneApparatus> = new Set([
  'bar',
  'rings',
  'sled',
  'rope',
  'clubbell',
  'odd_object',
  'staff',
  'parallettes',
  'hill',
])

function assertFrameInsideViewport(frame: StickPoseFrame, label: string) {
  const joints = [
    frame.head,
    frame.shoulder,
    frame.spineMid,
    frame.hip,
    frame.elbowA,
    frame.handA,
    frame.elbowB,
    frame.handB,
    frame.kneeA,
    frame.footA,
    frame.kneeB,
    frame.footB,
  ]
  for (const pt of joints) {
    expect(pt.x, `${label} x fuera de viewBox`).toBeGreaterThanOrEqual(8)
    expect(pt.x, `${label} x fuera de viewBox`).toBeLessThanOrEqual(212)
    expect(pt.y, `${label} y fuera de viewBox`).toBeGreaterThanOrEqual(8)
    expect(pt.y, `${label} y fuera de viewBox`).toBeLessThanOrEqual(140)
  }
  for (const arrow of frame.arrows) {
    for (const pt of [arrow.from, arrow.to]) {
      expect(pt.x, `${label} flecha x fuera de viewBox`).toBeGreaterThanOrEqual(8)
      expect(pt.x, `${label} flecha x fuera de viewBox`).toBeLessThanOrEqual(212)
      expect(pt.y, `${label} flecha y fuera de viewBox`).toBeGreaterThanOrEqual(8)
      expect(pt.y, `${label} flecha y fuera de viewBox`).toBeLessThanOrEqual(140)
    }
  }
}

describe('ORIGO (RAÍZ) — Hito 3 Etapa 4: Media Enriquecida Offline (Exercise.media_asset)', () => {
  it('cubre el 100 % de los 113 ejercicios del catálogo congelado y todos los ejercicios sin equivalente Freeletics', () => {
    const validCatalogIds = new Set(EXERCISES.map((ex) => ex.id))

    // Ningún override apunta a un ID inexistente
    for (const [exerciseId, sceneId] of Object.entries(
      EXERCISE_VISUAL_OVERRIDES,
    )) {
      expect(
        validCatalogIds.has(exerciseId),
        `Override de media apunta a ejercicio inexistente: ${exerciseId}`,
      ).toBe(true)
      expect(MEDIA_SCENE_IDS).toContain(sceneId)
      expect(EXERCISE_VISUAL_SCENES[sceneId]).toBeDefined()
    }

    // Todos los ejercicios del catálogo congelado tienen guía curada y coherente
    expect(Object.keys(EXERCISE_VISUAL_OVERRIDES)).toHaveLength(EXERCISES.length)

    const withoutFreeletics = EXERCISES.filter((ex) => ex.freeletics_term === null)
    expect(withoutFreeletics.length).toBeGreaterThanOrEqual(90)

    for (const exercise of EXERCISES) {
      const resolved = resolveExerciseVisualSpec(exercise)
      expect(resolved.scene.id).toMatch(/^svg:/)
      expect(resolved.scene.title.length).toBeGreaterThan(5)
      expect(resolved.scene.frame_a.arrows.length).toBeGreaterThanOrEqual(1)
      expect(resolved.scene.frame_b.arrows.length).toBeGreaterThanOrEqual(1)
      expect(resolved.source).toBe('catalog_curated')

      if (exercise.freeletics_term === null) {
        expect(resolved.featured_offline_guide).toBe(true)
      }
    }
  })

  it('mantiene coherencia estricta entre equipamiento requerido y aparato SVG, con geometría dentro del viewBox', () => {
    // Cobertura de geometría en todas las escenas del bundle
    const usedApparatus = new Set<SceneApparatus>()
    for (const sceneId of MEDIA_SCENE_IDS) {
      const scene = EXERCISE_VISUAL_SCENES[sceneId]
      usedApparatus.add(scene.apparatus)
      assertFrameInsideViewport(scene.frame_a, `${sceneId}:frame_a`)
      assertFrameInsideViewport(scene.frame_b, `${sceneId}:frame_b`)
    }
    expect(usedApparatus.has('wall')).toBe(true)
    expect(usedApparatus.has('floor')).toBe(true)

    // Ningún ejercicio de peso corporal puro ('none') muestra aparatos externos (ni paralelas, ni barra, ni cuesta)
    for (const exercise of EXERCISES) {
      const resolved = resolveExerciseVisualSpec(exercise)
      const isBodyweightOnly =
        exercise.required_equipment.length === 1 &&
        exercise.required_equipment[0] === 'none'

      if (isBodyweightOnly) {
        expect(
          SPECIALIZED_EQUIPMENT_APPARATUS.has(resolved.scene.apparatus),
          `Ejercicio sin equipo "${exercise.id}" no debe usar aparato "${resolved.scene.apparatus}"`,
        ).toBe(false)
      }
    }

    // Casos clave verificados explícitamente
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-hindu-pushups')!).scene.id,
    ).toBe('svg:floor-push')
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-predator-sprint')!).scene
        .id,
    ).toBe('svg:flat-sprint')
    expect(
      resolveExerciseVisualSpec(getExerciseById('exp-wall-scapular-slide')!)
        .scene.id,
    ).toBe('svg:wall-mobility')
    expect(
      resolveExerciseVisualSpec(
        getExerciseById('equip-parallettes-neutral-push')!,
      ).scene.apparatus,
    ).toBe('parallettes')
    expect(
      resolveExerciseVisualSpec(getExerciseById('equip-hill-predator-sprint')!)
        .scene.apparatus,
    ).toBe('hill')
  })

  it('respeta Exercise.media_asset local válido, rechaza URLs remotas y resiste claves de Object.prototype', () => {
    const adumu = getExerciseById('elastic-adumu-jumps')!

    const explicit = resolveExerciseVisualSpec({
      ...adumu,
      media_asset: 'svg:primate-hang',
    })
    expect(explicit.source).toBe('explicit_media_asset')
    expect(explicit.scene.id).toBe('svg:primate-hang')
    expect(explicit.featured_offline_guide).toBe(true)

    // Rechazo estricto de URLs externas / data URIs / esquemas inseguros (100 % offline-first)
    expect(isValidLocalMediaAssetKey('https://example.com/clip.mp4')).toBe(false)
    expect(isValidLocalMediaAssetKey('http://example.com/a.svg')).toBe(false)
    expect(isValidLocalMediaAssetKey('//cdn.example.com/a.svg')).toBe(false)
    expect(isValidLocalMediaAssetKey('data:image/svg+xml,<svg/>')).toBe(false)
    expect(isValidLocalMediaAssetKey('blob:https://example.com/123')).toBe(false)
    expect(isValidLocalMediaAssetKey('javascript:alert(1)')).toBe(false)
    expect(isValidLocalMediaAssetKey('svg:unknown-scene')).toBe(false)
    expect(isValidLocalMediaAssetKey('constructor')).toBe(false)
    expect(isValidLocalMediaAssetKey('toString')).toBe(false)
    expect(isValidLocalMediaAssetKey('__proto__')).toBe(false)

    const fallbackFromRemote = resolveExerciseVisualSpec({
      ...adumu,
      media_asset: 'https://evil.example/video.mp4',
    })
    expect(fallbackFromRemote.source).toBe('catalog_curated')
    expect(fallbackFromRemote.scene.id).toBe('svg:adumu-spring')

    // Claves de Object.prototype en exercise.id no rompen la resolución y caen al fallback por arquetipo
    for (const protoId of ['constructor', 'toString', '__proto__']) {
      const resolved = resolveExerciseVisualSpec({
        ...adumu,
        id: protoId,
        media_asset: undefined,
      })
      expect(resolved.source).toBe('archetype_fallback')
      expect(resolved.scene.id).toBe('svg:adumu-spring')
    }
  })
})
