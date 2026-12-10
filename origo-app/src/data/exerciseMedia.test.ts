import { describe, expect, it } from 'vitest'
import { SIDE_SWITCH_EXERCISE_IDS } from '../engine/sessionIntensity'
import type { EquipmentType } from '../types/domain'
import {
  buildSceneCycleStages,
  CYCLE_STAGE_COUNT,
  getSceneCycleDurationMs,
  getSceneOrientation,
  resolveExerciseLaterality,
  resolveExerciseTechniqueBrief,
  sampleExerciseAnimationFrame,
  SVG_SAFE_MAX_X,
  SVG_SAFE_MAX_Y,
  SVG_SAFE_MIN_X,
  SVG_SAFE_MIN_Y,
  SVG_VIEWBOX_HEIGHT,
  SVG_VIEWBOX_WIDTH,
} from './exerciseAnimation'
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

    // Casos clave verificados explícitamente (con diferenciación real por patrón)
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-hindu-pushups')!).scene.id,
    ).toBe('svg:hindu-dive')
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-explosive-pushups-plank')!)
        .scene.id,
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

  it('interpola de forma continua sin desbordar el viewBox en las 29 escenas y alinea los 113 ejercicios con su equipamiento', () => {
    const equipmentToApparatus: Partial<Record<EquipmentType, SceneApparatus>> = {
      pullup_bar: 'bar',
      rings: 'rings',
      sled: 'sled',
      rope: 'rope',
      clubbell: 'clubbell',
      odd_object: 'odd_object',
      wooden_staff: 'staff',
      parallettes: 'parallettes',
      hill_or_stairs: 'hill',
    }

    // Coherencia bidireccional para todos los 113 ejercicios del catálogo congelado
    expect(EXERCISES).toHaveLength(113)
    for (const exercise of EXERCISES) {
      const resolved = resolveExerciseVisualSpec(exercise)
      const specialEquipment = exercise.required_equipment.filter(
        (eq) => eq !== 'none',
      )
      if (specialEquipment.length > 0) {
        const expected = specialEquipment
          .map((eq) => equipmentToApparatus[eq])
          .filter((a): a is SceneApparatus => a !== undefined)
        expect(
          expected,
          `Ejercicio equipado "${exercise.id}" (${specialEquipment.join(', ')}) usa aparato incoherente "${resolved.scene.apparatus}"`,
        ).toContain(resolved.scene.apparatus)
      }
      expect(getSceneCycleDurationMs(resolved.scene.id)).toBeGreaterThanOrEqual(
        1000,
      )
    }

    // Muestreo continuo denso u ∈ [0..1] para cada escena: ciclo completo de 4 fases sin desbordamientos del viewBox (220×146)
    const sampleSteps = [
      0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6,
      0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1.0,
    ]
    const dynamicApparatusSet = new Set<SceneApparatus>([
      'staff',
      'clubbell',
      'odd_object',
      'rope',
      'sled',
      'rings',
    ])
    const verifiedDynamicApparatus = new Set<SceneApparatus>()

    const geometryViolations: string[] = []
    for (const sceneId of MEDIA_SCENE_IDS) {
      const scene = EXERCISE_VISUAL_SCENES[sceneId]
      const stages = buildSceneCycleStages(scene)
      expect(stages).toHaveLength(CYCLE_STAGE_COUNT)
      expect(stages.map((s) => s.role)).toEqual([
        'start',
        'transition',
        'peak',
        'return',
      ])
      for (const stage of stages) {
        if (stage.label.trim().length < 4 || stage.cue.trim().length < 12) {
          geometryViolations.push(`${sceneId} stage ${stage.index} texto corto`)
        }
      }

      // Ciclo multifase real: transición (fase 2) y retorno (fase 4) son posturas distintas entre sí y frente a inicio/pico
      expect(
        JSON.stringify(stages[1].pose),
        `${sceneId}: fase transición y fase retorno deben diferenciar subida y bajada`,
      ).not.toBe(JSON.stringify(stages[3].pose))
      expect(JSON.stringify(stages[1].pose)).not.toBe(
        JSON.stringify(stages[0].pose),
      )
      expect(JSON.stringify(stages[3].pose)).not.toBe(
        JSON.stringify(stages[2].pose),
      )

      const startFrame = sampleExerciseAnimationFrame(scene, 0)
      const quarterFrame = sampleExerciseAnimationFrame(scene, 0.25)
      const midFrame = sampleExerciseAnimationFrame(scene, 0.5)
      const returnFrame = sampleExerciseAnimationFrame(scene, 0.75)
      const endFrame = sampleExerciseAnimationFrame(scene, 1.0)

      // Periodicidad limpia u = 0 == u = 1 (postura + aparatos) y paso exacto por las 4 etapas
      expect(endFrame.pose).toEqual(startFrame.pose)
      expect(endFrame.apparatus).toEqual(startFrame.apparatus)
      expect(startFrame.activeStageIndex).toBe(0)
      expect(quarterFrame.activeStageIndex).toBe(1)
      expect(midFrame.activeStageIndex).toBe(2)
      expect(returnFrame.activeStageIndex).toBe(3)

      // Continuidad sin salto brusco en el empalme u = 0.98 -> 0.00 -> 0.02
      const preSeam = sampleExerciseAnimationFrame(scene, 0.98)
      const postSeam = sampleExerciseAnimationFrame(scene, 0.02)
      for (const key of Object.keys(startFrame.pose) as Array<
        keyof typeof startFrame.pose
      >) {
        const seamStep = Math.hypot(
          startFrame.pose[key].x - preSeam.pose[key].x,
          startFrame.pose[key].y - preSeam.pose[key].y,
        )
        const nextStep = Math.hypot(
          postSeam.pose[key].x - startFrame.pose[key].x,
          postSeam.pose[key].y - startFrame.pose[key].y,
        )
        if (seamStep >= 12) {
          geometryViolations.push(
            `${sceneId} salto excesivo en empalme (${key}): ${seamStep.toFixed(2)}`,
          )
        }
        if (Math.abs(seamStep - nextStep) >= 6) {
          geometryViolations.push(
            `${sceneId} discontinuidad de velocidad en empalme (${key}): ${Math.abs(seamStep - nextStep).toFixed(2)}`,
          )
        }
      }

      const visitedStages = new Set<number>()
      for (const u of sampleSteps) {
        const sampled = sampleExerciseAnimationFrame(scene, u)
        visitedStages.add(sampled.activeStageIndex)
        for (const pt of Object.values(sampled.pose)) {
          if (
            pt.x < SVG_SAFE_MIN_X ||
            pt.x > SVG_SAFE_MAX_X ||
            pt.y < SVG_SAFE_MIN_Y ||
            pt.y > SVG_SAFE_MAX_Y
          ) {
            geometryViolations.push(`${sceneId}@${u} joint fuera de safe bounds`)
          }
        }

        // Volúmenes anatómicos (cápsulas redondeadas con arcos reales, torso limpio, pelvis y cabeza direccional) dentro del viewBox sin NaN
        if (
          !/^M .* C .* A .* C .* A .* Z$/.test(sampled.volumetric.torsoPath) ||
          !/^M .* Q /.test(sampled.volumetric.chestFrontEdgePath) ||
          !/^M .* A .* Z$/.test(sampled.volumetric.pelvisPath) ||
          !/^M .* Z$/.test(sampled.volumetric.headProfilePath) ||
          !sampled.volumetric.headFaceCuePath.startsWith('M ') ||
          !sampled.volumetric.neckPath.includes(' A ') ||
          sampled.volumetric.torsoPath.includes('NaN') ||
          sampled.volumetric.headProfilePath.includes('NaN')
        ) {
          geometryViolations.push(`${sceneId}@${u} path anatómico inválido`)
        }
        for (const limbPath of [
          sampled.volumetric.farLeft.upperArm,
          sampled.volumetric.farLeft.forearm,
          sampled.volumetric.farLeft.thigh,
          sampled.volumetric.farLeft.shin,
          sampled.volumetric.farLeft.foot,
          sampled.volumetric.nearRight.upperArm,
          sampled.volumetric.nearRight.forearm,
          sampled.volumetric.nearRight.thigh,
          sampled.volumetric.nearRight.shin,
          sampled.volumetric.nearRight.foot,
        ]) {
          if (
            !limbPath.includes(' A ') ||
            !limbPath.endsWith('Z') ||
            limbPath.includes('NaN')
          ) {
            geometryViolations.push(`${sceneId}@${u} cápsula de extremidad inválida`)
          }
        }
        if (sampled.volumetric.boundingPoints.length < 20) {
          geometryViolations.push(`${sceneId}@${u} pocos boundingPoints`)
        }
        for (const pt of sampled.volumetric.boundingPoints) {
          if (
            pt.x < 4 ||
            pt.x > SVG_VIEWBOX_WIDTH - 4 ||
            pt.y < 4 ||
            pt.y > SVG_VIEWBOX_HEIGHT - 4
          ) {
            geometryViolations.push(`${sceneId}@${u} volumetric fuera de viewBox`)
          }
        }

        // También audita el modo miniatura (compact = true) con grosor reforzado sin salir del viewBox
        const compactSampled = sampleExerciseAnimationFrame(
          scene,
          u,
          undefined,
          'bilateral',
          true,
        )
        if (
          compactSampled.volumetric.thicknessScale <=
            sampled.volumetric.thicknessScale ||
          compactSampled.volumetric.pelvisRadius <=
            sampled.volumetric.pelvisRadius
        ) {
          geometryViolations.push(`${sceneId}@${u} compact sin refuerzo de volumen`)
        }
        for (const pt of compactSampled.volumetric.boundingPoints) {
          if (
            pt.x < 4 ||
            pt.x > SVG_VIEWBOX_WIDTH - 4 ||
            pt.y < 4 ||
            pt.y > SVG_VIEWBOX_HEIGHT - 4
          ) {
            geometryViolations.push(`${sceneId}@${u} compact fuera de viewBox`)
          }
        }

        // Sombra dentro del viewBox
        if (
          sampled.shadow.cx - sampled.shadow.rx < 2 ||
          sampled.shadow.cx + sampled.shadow.rx > SVG_VIEWBOX_WIDTH - 2 ||
          sampled.shadow.cy + sampled.shadow.ry > SVG_VIEWBOX_HEIGHT - 2
        ) {
          geometryViolations.push(`${sceneId}@${u} sombra fuera de viewBox`)
        }

        // Geometría dinámica del aparato estrictamente dentro del viewBox
        if (sampled.apparatus.controlPoints.length < 2) {
          geometryViolations.push(`${sceneId}@${u} aparato sin puntos de control`)
        }
        for (const pt of sampled.apparatus.controlPoints) {
          if (
            pt.x < 4 ||
            pt.x > SVG_VIEWBOX_WIDTH - 4 ||
            pt.y < 4 ||
            pt.y > SVG_VIEWBOX_HEIGHT - 4
          ) {
            geometryViolations.push(`${sceneId}@${u} aparato fuera de viewBox`)
          }
        }
      }
      expect(visitedStages.size).toBe(CYCLE_STAGE_COUNT)

      // Verifica acoplamiento dinámico real en aparatos móviles durante las 4 fases
      if (dynamicApparatusSet.has(scene.apparatus)) {
        const serializedStates = new Set([
          JSON.stringify(startFrame.apparatus),
          JSON.stringify(quarterFrame.apparatus),
          JSON.stringify(midFrame.apparatus),
          JSON.stringify(returnFrame.apparatus),
        ])
        expect(
          serializedStates.size,
          `El aparato dinámico "${scene.apparatus}" en ${sceneId} debe evolucionar durante el ciclo multifase`,
        ).toBeGreaterThanOrEqual(2)
        verifiedDynamicApparatus.add(scene.apparatus)
      }
    }

    expect(geometryViolations).toEqual([])
    expect(verifiedDynamicApparatus.size).toBe(dynamicApparatusSet.size)
  })

  it('clasifica la lateralidad y regla de repetición de los 113 ejercicios en coherencia con SIDE_SWITCH_EXERCISE_IDS', () => {
    expect(EXERCISES).toHaveLength(113)
    let unilateralCount = 0
    let alternatingCount = 0
    let bilateralCount = 0

    for (const exercise of EXERCISES) {
      const info = resolveExerciseLaterality(exercise)
      expect(info.shortLabel.trim().length).toBeGreaterThan(4)
      expect(info.repRule.trim().length).toBeGreaterThan(12)

      if (SIDE_SWITCH_EXERCISE_IDS.has(exercise.id)) {
        expect(info.mode).toBe('unilateral_switch')
        unilateralCount++
      } else if (
        info.mode === 'alternating_reps' ||
        info.mode === 'alternating_flow'
      ) {
        alternatingCount++
      } else {
        expect(info.mode).toBe('bilateral')
        bilateralCount++
      }
    }

    expect(unilateralCount).toBe(SIDE_SWITCH_EXERCISE_IDS.size)
    expect(alternatingCount).toBeGreaterThanOrEqual(30)
    expect(bilateralCount).toBeGreaterThanOrEqual(40)

    // En alternos el lado protagonista cambia suavemente de derecha (fases 1-2) a izquierda (fases 3-4)
    const splitLunges = getExerciseById('leon-split-lunges')!
    const splitLat = resolveExerciseLaterality(splitLunges)
    expect(splitLat.mode).toBe('alternating_reps')
    expect(splitLat.repRule).toContain('1 rep completa = Der + Izq')
    const lungesScene = resolveExerciseVisualSpec(splitLunges).scene
    expect(
      sampleExerciseAnimationFrame(lungesScene, 0.0, undefined, splitLat.mode)
        .leadSide,
    ).toBe('right')
    expect(
      sampleExerciseAnimationFrame(lungesScene, 0.5, undefined, splitLat.mode)
        .leadSide,
    ).toBe('left')
  })

  it('garantiza fluidez continua ease-in-out sin saltos de posición ni cortes en el empalme (0 -> 1) y lateralidad gestual real en los 113 ejercicios', () => {
    const denseStepsCount = 40
    expect(EXERCISES).toHaveLength(113)

    const continuityViolations: string[] = []
    // 1. Continuidad C1 / suavidad de trayectoria y cierre exacto 0 ≡ 1 en los 113 ejercicios (con su lateralidad real)
    for (const exercise of EXERCISES) {
      const { scene } = resolveExerciseVisualSpec(exercise)
      const laterality = resolveExerciseLaterality(exercise)

      const frameStart = sampleExerciseAnimationFrame(
        scene,
        0,
        undefined,
        laterality.mode,
        true,
      )
      const frameEnd = sampleExerciseAnimationFrame(
        scene,
        1,
        undefined,
        laterality.mode,
        true,
      )
      expect(frameEnd.pose).toEqual(frameStart.pose)
      expect(frameEnd.volumetric.torsoPath).toBe(frameStart.volumetric.torsoPath)
      expect(frameEnd.apparatus).toEqual(frameStart.apparatus)

      const frames = Array.from({ length: denseStepsCount }, (_, idx) =>
        sampleExerciseAnimationFrame(
          scene,
          idx / denseStepsCount,
          undefined,
          laterality.mode,
          true,
        ),
      )

      const jointKeys = Object.keys(frameStart.pose) as Array<
        keyof typeof frameStart.pose
      >

      for (let i = 0; i < denseStepsCount; i++) {
        const prev = frames[(i - 1 + denseStepsCount) % denseStepsCount]
        const curr = frames[i]
        const next = frames[(i + 1) % denseStepsCount]

        // Ningún punto volumétrico ni aparato sale jamás del viewBox en miniatura compacta
        for (const pt of curr.volumetric.boundingPoints) {
          if (
            pt.x < 4 ||
            pt.x > SVG_VIEWBOX_WIDTH - 4 ||
            pt.y < 4 ||
            pt.y > SVG_VIEWBOX_HEIGHT - 4
          ) {
            continuityViolations.push(
              `${exercise.id} (${scene.id}) volumetric fuera de viewBox en paso ${i}`,
            )
          }
        }
        for (const pt of curr.apparatus.controlPoints) {
          if (
            pt.x < 4 ||
            pt.x > SVG_VIEWBOX_WIDTH - 4 ||
            pt.y < 4 ||
            pt.y > SVG_VIEWBOX_HEIGHT - 4
          ) {
            continuityViolations.push(
              `${exercise.id} (${scene.id}) apparatus fuera de viewBox en paso ${i}`,
            )
          }
        }

        for (const key of jointKeys) {
          const vPrevX = curr.pose[key].x - prev.pose[key].x
          const vPrevY = curr.pose[key].y - prev.pose[key].y
          const vNextX = next.pose[key].x - curr.pose[key].x
          const vNextY = next.pose[key].y - curr.pose[key].y

          const stepDist = Math.hypot(vNextX, vNextY)
          const accelDist = Math.hypot(vNextX - vPrevX, vNextY - vPrevY)

          if (stepDist >= 18) {
            continuityViolations.push(
              `${exercise.id} (${scene.id}) salto brusco en paso ${i}/${denseStepsCount} [${key}]: ${stepDist.toFixed(2)}`,
            )
          }
          if (accelDist >= 9.5) {
            continuityViolations.push(
              `${exercise.id} (${scene.id}) cambio brusco de velocidad en paso ${i}/${denseStepsCount} [${key}]: ${accelDist.toFixed(2)}`,
            )
          }
        }
      }
    }
    expect(continuityViolations).toEqual([])

    // 2. Lateralidad física clara en el propio gesto (Der en etapa 2 vs Izq en etapa 4) para familias alternas
    const alternatingShowcaseIds = [
      'leon-split-lunges',
      'leon-predator-sprint',
      'dns-leopard-crawl',
      'mob-cossack-squat-flow',
      'exp-leon-spiderman-pushups',
      'equip-staff-pass-windmill',
    ] as const

    for (const exId of alternatingShowcaseIds) {
      const ex = getExerciseById(exId)!
      const { scene } = resolveExerciseVisualSpec(ex)
      const lat = resolveExerciseLaterality(ex)
      const stages = buildSceneCycleStages(scene, lat.mode)

      expect(stages[1].label).toContain('Lado Der')
      expect(stages[3].label).toContain('Lado Izq')
      expect(JSON.stringify(stages[1].pose)).not.toBe(
        JSON.stringify(stages[3].pose),
      )

      const rightPeakSample = sampleExerciseAnimationFrame(
        scene,
        0.25,
        undefined,
        lat.mode,
      )
      const leftPeakSample = sampleExerciseAnimationFrame(
        scene,
        0.75,
        undefined,
        lat.mode,
      )
      expect(rightPeakSample.leadSide).toBe('right')
      expect(leftPeakSample.leadSide).toBe('left')

      if (scene.apparatus === 'staff') {
        for (const sample of [rightPeakSample, leftPeakSample]) {
          const len = Math.hypot(
            (sample.apparatus.staffEnd?.x ?? 0) -
              (sample.apparatus.staffStart?.x ?? 0),
            (sample.apparatus.staffEnd?.y ?? 0) -
              (sample.apparatus.staffStart?.y ?? 0),
          )
          expect(len).toBeGreaterThan(30)
        }
      }
    }
  })

  it('define orientación inequívoca (frente, perfil, prono, supino) y desarrolla mecánica real de salto y desplazamiento', () => {
    // 1. Orientación explícita coherente en todas las 29 escenas
    for (const sceneId of MEDIA_SCENE_IDS) {
      const scene = EXERCISE_VISUAL_SCENES[sceneId]
      const orientation = getSceneOrientation(sceneId)
      const frame = sampleExerciseAnimationFrame(scene, 0.25)
      expect(frame.volumetric.orientation).toBe(orientation)

      if (orientation === 'front') {
        expect(
          Math.abs(
            frame.volumetric.leftShoulderSocket.x -
              frame.volumetric.rightShoulderSocket.x,
          ),
        ).toBeGreaterThan(10)
        expect(frame.volumetric.gazePoint.x).toBe(frame.volumetric.headCenter.x)
      } else {
        const mag = Math.hypot(
          frame.volumetric.facingVector.x,
          frame.volumetric.facingVector.y,
        )
        expect(mag).toBeGreaterThan(0.9)
      }
    }

    // Comprobaciones clave por familia postural
    expect(getSceneOrientation('svg:broad-jump')).toBe('profile_right')
    expect(getSceneOrientation('svg:leopard-crawl')).toBe('prone_left')
    expect(getSceneOrientation('svg:shoulder-bridge')).toBe('supine_up')
    expect(getSceneOrientation('svg:primate-hang')).toBe('front')
    expect(
      sampleExerciseAnimationFrame(EXERCISE_VISUAL_SCENES['svg:shoulder-bridge'], 0.5)
        .volumetric.facingVector.y,
    ).toBeLessThan(-0.8)
    expect(
      sampleExerciseAnimationFrame(EXERCISE_VISUAL_SCENES['svg:leopard-crawl'], 0.25)
        .volumetric.facingVector.x,
    ).toBeLessThan(-0.5)

    // 2. Saltos horizontales / de rana (`svg:broad-jump`): carga en suelo -> fase aérea -> aterrizaje adelante -> retorno por suelo
    const broadJump = EXERCISE_VISUAL_SCENES['svg:broad-jump']
    const bjLoad = sampleExerciseAnimationFrame(broadJump, 0.0)
    const bjFlight = sampleExerciseAnimationFrame(broadJump, 0.5)
    const bjLanding = sampleExerciseAnimationFrame(broadJump, 0.75)
    const bjReset = sampleExerciseAnimationFrame(broadJump, 0.875)
    const bjEnd = sampleExerciseAnimationFrame(broadJump, 1.0)

    expect(bjLoad.environment.isJumpScene).toBe(true)
    expect(bjLoad.environment.jumpArcPath).toMatch(/^M .* Q /)
    expect(bjLoad.environment.airClearancePx).toBe(0)
    expect(bjLoad.pose.footA.x).toBeLessThan(80)

    // Fase aérea clara (> 30 px sobre el suelo) y contracción real de sombra
    expect(bjFlight.environment.airClearancePx).toBeGreaterThanOrEqual(30)
    expect(bjFlight.shadow.rx).toBeLessThan(bjLoad.shadow.rx)

    // Aterrizaje real adelantado en el suelo (>= 60 px más adelante que el despegue)
    expect(bjLanding.environment.airClearancePx).toBe(0)
    expect(bjLanding.pose.footA.x - bjLoad.pose.footA.x).toBeGreaterThanOrEqual(60)

    // Retorno por el suelo (sin flotar marcha atrás en el aire) y cierre exacto 0 ≡ 1
    expect(bjReset.environment.airClearancePx).toBeLessThanOrEqual(4)
    expect(bjEnd.pose).toEqual(bjLoad.pose)

    // 3. Saltos elásticos verticales (`svg:adumu-spring`): despegue vertical claro + recepción en suelo
    const adumu = EXERCISE_VISUAL_SCENES['svg:adumu-spring']
    const adLoad = sampleExerciseAnimationFrame(adumu, 0.0)
    const adAir = sampleExerciseAnimationFrame(adumu, 0.5)
    const adLand = sampleExerciseAnimationFrame(adumu, 0.75)
    expect(adLoad.environment.airClearancePx).toBe(0)
    expect(adAir.environment.airClearancePx).toBeGreaterThanOrEqual(30)
    expect(adAir.shadow.rx).toBeLessThan(adLoad.shadow.rx)
    expect(adLand.environment.airClearancePx).toBe(0)

    // 4. Locomoción y propulsión con marcas móviles de referencia en suelo/cuesta y cierre periódico
    for (const locoId of [
      'svg:flat-sprint',
      'svg:hill-sprint',
      'svg:leopard-crawl',
      'svg:sled-drive',
    ] as const) {
      const locoScene = EXERCISE_VISUAL_SCENES[locoId]
      const t0 = sampleExerciseAnimationFrame(locoScene, 0)
      const tMid = sampleExerciseAnimationFrame(locoScene, 0.3)
      const t1 = sampleExerciseAnimationFrame(locoScene, 1)
      expect(t0.environment.groundTicks).toHaveLength(4)
      expect(tMid.environment.groundTicks).not.toEqual(t0.environment.groundTicks)
      expect(t1.environment.groundTicks).toEqual(t0.environment.groundTicks)
    }
  })

  it('diferencia realmente los distintos saltos, sentadillas, barra y suelo, y entrega ficha Qué/Cómo/Por qué en los 113 ejercicios', () => {
    // 1. Los 7 ejercicios de salto/explosivos usan 7 escenas distintas con mecánicas diferenciadas
    const jumpExerciseIds = [
      'exp-elastic-broad-jumps',
      'exp-leon-froggers-mobility',
      'exp-leon-clean-burpee-flow',
      'leon-sprawls',
      'elastic-adumu-jumps',
      'elastic-directional-pogos',
      'leon-split-lunges',
    ] as const
    const jumpSceneIds = jumpExerciseIds.map(
      (id) => resolveExerciseVisualSpec(getExerciseById(id)!).scene.id,
    )
    expect(new Set(jumpSceneIds).size).toBe(jumpExerciseIds.length)

    // Salto de rana (plancha -> sentadilla profunda fuera de manos) vs Salto horizontal
    const froggerScene = EXERCISE_VISUAL_SCENES['svg:frogger-squat']
    const froggerPlank = sampleExerciseAnimationFrame(froggerScene, 0.0)
    const froggerSquat = sampleExerciseAnimationFrame(froggerScene, 0.5)
    expect(froggerPlank.pose.footA.x).toBeGreaterThan(170)
    expect(froggerSquat.pose.footA.x).toBeLessThan(100)
    expect(froggerSquat.pose.hip.y).toBeGreaterThan(froggerSquat.pose.kneeA.y)

    // Burpee incluye pecho bajo y salto vertical aéreo; Sprawl nunca salta verticalmente ni baja pecho al suelo
    const burpeeScene = EXERCISE_VISUAL_SCENES['svg:burpee-flow']
    const burpeeJump = sampleExerciseAnimationFrame(burpeeScene, 0.75)
    expect(burpeeJump.environment.airClearancePx).toBeGreaterThanOrEqual(24)

    const sprawlScene = EXERCISE_VISUAL_SCENES['svg:sprawl-reaction']
    const sprawlUp = sampleExerciseAnimationFrame(sprawlScene, 0.75)
    expect(sprawlUp.environment.airClearancePx).toBe(0)

    // Pogos direccionales desplazan lateralmente entre 3 marcas (distinto de Adumu vertical fijo en x=110)
    const pogoScene = EXERCISE_VISUAL_SCENES['svg:directional-pogo']
    const pogoLeft = sampleExerciseAnimationFrame(pogoScene, 0.0)
    const pogoRight = sampleExerciseAnimationFrame(pogoScene, 0.5)
    expect(pogoLeft.environment.targetPadXs).toEqual([78, 110, 142])
    expect(pogoRight.pose.hip.x - pogoLeft.pose.hip.x).toBeGreaterThanOrEqual(55)

    // Sentadilla referencia Freeletics: de pie erguido -> cadera bajo rodillas con brazos al frente -> erguido
    const squatEx = getExerciseById('leon-continuous-squats')!
    const squatScene = resolveExerciseVisualSpec(squatEx).scene
    expect(squatScene.id).toBe('svg:freeletics-squat')
    const squatTop = sampleExerciseAnimationFrame(squatScene, 0.0)
    const squatBottom = sampleExerciseAnimationFrame(squatScene, 0.5)
    expect(squatTop.pose.hip.y).toBeLessThan(squatTop.pose.kneeA.y - 20)
    expect(squatBottom.pose.hip.y).toBeGreaterThan(squatBottom.pose.kneeA.y)
    expect(squatBottom.pose.handA.x).toBeGreaterThan(squatBottom.pose.kneeA.x + 25)
    expect(
      squatBottom.environment.romGuides.some((g) => g.kind === 'depth_line'),
    ).toBe(true)

    // Diferenciación en barra, cuadrupedia y supino
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-pullups-passive-hang')!)
        .scene.id,
    ).toBe('svg:pullup-strict')
    expect(
      resolveExerciseVisualSpec(getExerciseById('exp-bar-toe-assisted-hang')!)
        .scene.id,
    ).toBe('svg:primate-hang')
    expect(
      resolveExerciseVisualSpec(getExerciseById('exp-bar-hanging-leg-flow')!)
        .scene.id,
    ).toBe('svg:hanging-leg-raise')
    expect(
      resolveExerciseVisualSpec(getExerciseById('exp-forearm-quadruped-rock')!)
        .scene.id,
    ).toBe('svg:forearm-quadruped')
    expect(
      resolveExerciseVisualSpec(getExerciseById('dns-quadruped-rocking')!).scene
        .id,
    ).toBe('svg:quadruped-rock')
    expect(
      resolveExerciseVisualSpec(getExerciseById('leon-jackknives')!).scene.id,
    ).toBe('svg:jackknife-vup')
    expect(
      resolveExerciseVisualSpec(getExerciseById('exp-dns-dead-bug-press')!).scene
        .id,
    ).toBe('svg:dead-bug-supine')

    // 2. Cobertura 100 % de la ficha Qué / Cómo / Por qué y romStandard en los 113 ejercicios
    for (const exercise of EXERCISES) {
      const { scene } = resolveExerciseVisualSpec(exercise)
      const brief = resolveExerciseTechniqueBrief(exercise, scene)
      expect(brief.what.trim().length).toBeGreaterThan(12)
      expect(brief.how.trim().length).toBeGreaterThan(12)
      expect(brief.why.trim().length).toBeGreaterThan(12)
      expect(brief.romStandard.trim().length).toBeGreaterThan(8)
    }
  })
})
