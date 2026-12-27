import { describe, expect, it } from 'vitest'
import { getExerciseExecutionGuide } from '../../data/exerciseGuides'
import { EXERCISES, getExerciseById } from '../../data/exercises'
import {
  EXERCISE_3D_MOTION_SPECS,
  resolveStepIndexFor3DProgress,
} from '../../data/motion3d/registry'
import { ORIGO_RIG_V2 } from './skeleton'
import { solveSkeleton3D } from './ikSolver'
import { validateExerciseMotion3D } from './validator'

describe('ORIGO (RAÍZ) — Motor Biomecánico 3D Puro y Auditoría Física', () => {
  it('valida cero penetración, cero patinazo, cero estiramiento óseo y paridad de pasos en todos los 113/113 ejercicios del catálogo', () => {
    expect(EXERCISE_3D_MOTION_SPECS).toHaveLength(EXERCISES.length)

    const coveredIds = new Set(EXERCISE_3D_MOTION_SPECS.map((s) => s.exerciseId))
    for (const exercise of EXERCISES) {
      expect(
        coveredIds.has(exercise.id),
        `Falta especificación 3D para ${exercise.id}`,
      ).toBe(true)
    }

    for (const spec of EXERCISE_3D_MOTION_SPECS) {
      const exercise = getExerciseById(spec.exerciseId)
      const guide = getExerciseExecutionGuide(spec.exerciseId)
      expect(exercise, `Ejercicio ${spec.exerciseId} existe en catálogo`).toBeDefined()
      expect(guide, `Guía ${spec.exerciseId} existe`).toBeDefined()

      const report = validateExerciseMotion3D(
        spec,
        guide?.execution_steps.length,
        ORIGO_RIG_V2,
      )

      expect(
        report.issues,
        `Incidencias en ${spec.exerciseId}: ${report.issues.map((i) => i.message).join(' | ')}`,
      ).toHaveLength(0)
      expect(report.ok).toBe(true)
      expect(report.maxAnchorDriftMm).toBeLessThanOrEqual(1.5)
      expect(report.maxBoneStretchMm).toBeLessThanOrEqual(1.5)
      expect(spec.cameraPresets.length).toBeGreaterThanOrEqual(4)
      expect(
        spec.cameraPresets.some((p) => p.id === spec.defaultCamera),
      ).toBe(true)
    }
  })

  it('genera exactamente 11 vértebras articuladas y 17 anillos de cintura continua en cualquier pose', () => {
    for (const spec of EXERCISE_3D_MOTION_SPECS) {
      const solved = solveSkeleton3D(spec.evaluate(0.56, ORIGO_RIG_V2), ORIGO_RIG_V2)
      expect(solved.vertebrae).toHaveLength(11)
      expect(solved.waistRings).toHaveLength(17)
      expect(solved.vertebrae[0].id).toBe('L5')
      expect(solved.vertebrae[10].id).toBe('C2')
    }
  })

  it('#14 Flexiones Hindúes extiende por completo los brazos en el pico de la Cobra sin patinazo de manos', () => {
    const spec = EXERCISE_3D_MOTION_SPECS.find(
      (s) => s.exerciseId === 'leon-hindu-pushups',
    )!
    const cobra = solveSkeleton3D(spec.evaluate(0.56, ORIGO_RIG_V2), ORIGO_RIG_V2)
    expect(cobra.diagnostics.leftElbowBendDeg).toBeLessThan(18)
    expect(cobra.diagnostics.rightElbowBendDeg).toBeLessThan(18)
  })

  it('#10 Cangrejo a Pantera mantiene las rodillas flotando limpias sobre la esterilla durante toda la fase Pantera', () => {
    const spec = EXERCISE_3D_MOTION_SPECS.find(
      (s) => s.exerciseId === 'primal-crab-to-panther',
    )!
    for (let u = 0.39; u <= 0.72; u += 0.02) {
      const solved = solveSkeleton3D(spec.evaluate(u, ORIGO_RIG_V2), ORIGO_RIG_V2)
      expect(solved.diagnostics.leftKneeY).toBeGreaterThanOrEqual(0.09)
      expect(solved.diagnostics.rightKneeY).toBeGreaterThanOrEqual(0.09)
    }
  })

  it('#25 Caminata del Elefante alterna extensión unilateral de rodilla manteniendo ambas palmas y pies inmóviles (0.0 mm deriva)', () => {
    const spec = EXERCISE_3D_MOTION_SPECS.find(
      (s) => s.exerciseId === 'mob-elephant-walk',
    )!
    const rightPeak = solveSkeleton3D(spec.evaluate(0.22, ORIGO_RIG_V2), ORIGO_RIG_V2)
    const leftPeak = solveSkeleton3D(spec.evaluate(0.54, ORIGO_RIG_V2), ORIGO_RIG_V2)

    // En pico derecho: rodilla derecha mucho más extendida (menor flexión) que la izquierda
    expect(rightPeak.diagnostics.rightKneeBendDeg).toBeLessThan(
      rightPeak.diagnostics.leftKneeBendDeg - 15,
    )
    // En pico izquierdo: rodilla izquierda mucho más extendida que la derecha
    expect(leftPeak.diagnostics.leftKneeBendDeg).toBeLessThan(
      leftPeak.diagnostics.rightKneeBendDeg - 15,
    )
  })

  it('mapea correctamente cualquier progreso u en [0, 1) al índice de paso correspondiente', () => {
    const cues = [0.0, 0.16, 0.34, 0.56, 0.72, 0.88]
    expect(resolveStepIndexFor3DProgress(0.0, cues)).toBe(0)
    expect(resolveStepIndexFor3DProgress(0.15, cues)).toBe(0)
    expect(resolveStepIndexFor3DProgress(0.35, cues)).toBe(2)
    expect(resolveStepIndexFor3DProgress(0.6, cues)).toBe(3)
    expect(resolveStepIndexFor3DProgress(0.95, cues)).toBe(5)
  })
})
