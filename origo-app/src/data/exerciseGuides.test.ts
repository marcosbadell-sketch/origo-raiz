import { describe, expect, it } from 'vitest'
import {
  CALIBRATION_BATCH_EXERCISE_IDS,
  EXERCISE_EXECUTION_GUIDES,
  getExerciseExecutionGuide,
  hasDetailedExecutionGuide,
  MAX_EXECUTION_GUIDE_MISTAKES,
  MAX_EXECUTION_GUIDE_STEPS,
  MAX_STEP_SUMMARY_LENGTH,
  MIN_EXECUTION_GUIDE_MISTAKES,
  MIN_EXECUTION_GUIDE_STEPS,
} from './exerciseGuides'
import { EXERCISES, getExerciseById } from './exercises'

describe('Guías Técnicas Paso a Paso 113/113 (Plan Maestro v1.1 — Fase 1)', () => {
  it('cubre exactamente el 100 % de los 113 ejercicios del catálogo sin duplicados ni IDs huérfanos', () => {
    expect(EXERCISE_EXECUTION_GUIDES).toHaveLength(EXERCISES.length)
    expect(EXERCISE_EXECUTION_GUIDES.length).toBe(113)

    const seenIds = new Set<string>()
    const catalogIds = new Set(EXERCISES.map((ex) => ex.id))

    for (const guide of EXERCISE_EXECUTION_GUIDES) {
      expect(seenIds.has(guide.exercise_id)).toBe(false)
      seenIds.add(guide.exercise_id)
      expect(catalogIds.has(guide.exercise_id)).toBe(true)
    }

    for (const exercise of EXERCISES) {
      expect(hasDetailedExecutionGuide(exercise.id)).toBe(true)
      expect(getExerciseExecutionGuide(exercise.id)?.exercise_id).toBe(
        exercise.id,
      )
    }

    expect(CALIBRATION_BATCH_EXERCISE_IDS).toHaveLength(5)
    for (const id of CALIBRATION_BATCH_EXERCISE_IDS) {
      expect(getExerciseById(id)).toBeDefined()
      expect(hasDetailedExecutionGuide(id)).toBe(true)
    }
  })

  it('cumple el contrato estricto de calidad en los 113 ejercicios (posición inicial, 5–7 pasos + resúmenes, respiración, sensación, 2–3 errores y parada)', () => {
    for (const guide of EXERCISE_EXECUTION_GUIDES) {
      expect(
        guide.starting_position.trim().length,
        `${guide.exercise_id} starting_position`,
      ).toBeGreaterThanOrEqual(40)

      expect(
        guide.execution_steps.length,
        `${guide.exercise_id} execution_steps count`,
      ).toBeGreaterThanOrEqual(MIN_EXECUTION_GUIDE_STEPS)
      expect(
        guide.execution_steps.length,
        `${guide.exercise_id} execution_steps count`,
      ).toBeLessThanOrEqual(MAX_EXECUTION_GUIDE_STEPS)

      expect(
        guide.step_summaries.length,
        `${guide.exercise_id} step_summaries parity`,
      ).toBe(guide.execution_steps.length)

      for (const summary of guide.step_summaries) {
        const trimmed = summary.trim()
        expect(
          trimmed.length,
          `${guide.exercise_id} summary "${trimmed}" min`,
        ).toBeGreaterThanOrEqual(8)
        expect(
          trimmed.length,
          `${guide.exercise_id} summary "${trimmed}" max`,
        ).toBeLessThanOrEqual(MAX_STEP_SUMMARY_LENGTH)
      }

      for (const step of guide.execution_steps) {
        expect(
          step.trim().length,
          `${guide.exercise_id} step length`,
        ).toBeGreaterThanOrEqual(25)
      }

      expect(
        guide.breathing_and_tempo.trim().length,
        `${guide.exercise_id} breathing_and_tempo`,
      ).toBeGreaterThanOrEqual(30)
      expect(
        guide.target_sensation.trim().length,
        `${guide.exercise_id} target_sensation`,
      ).toBeGreaterThanOrEqual(25)

      expect(
        guide.common_mistakes.length,
        `${guide.exercise_id} common_mistakes count`,
      ).toBeGreaterThanOrEqual(MIN_EXECUTION_GUIDE_MISTAKES)
      expect(
        guide.common_mistakes.length,
        `${guide.exercise_id} common_mistakes count`,
      ).toBeLessThanOrEqual(MAX_EXECUTION_GUIDE_MISTAKES)

      for (const mistake of guide.common_mistakes) {
        expect(
          mistake.error.trim().length,
          `${guide.exercise_id} mistake.error`,
        ).toBeGreaterThanOrEqual(15)
        expect(
          mistake.correction.trim().length,
          `${guide.exercise_id} mistake.correction`,
        ).toBeGreaterThanOrEqual(15)
      }

      expect(
        guide.stop_signal.trim().length,
        `${guide.exercise_id} stop_signal`,
      ).toBeGreaterThanOrEqual(25)
    }
  })

  it('responde de forma segura ante IDs inexistentes o claves de Object.prototype', () => {
    expect(getExerciseExecutionGuide('id-inexistente')).toBeUndefined()
    expect(hasDetailedExecutionGuide('id-inexistente')).toBe(false)
    expect(getExerciseExecutionGuide('toString')).toBeUndefined()
    expect(hasDetailedExecutionGuide('__proto__')).toBe(false)
  })
})
