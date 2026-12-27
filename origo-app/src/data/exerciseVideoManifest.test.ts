import { describe, expect, it } from 'vitest'
import { getExerciseExecutionGuide } from './exerciseGuides'
import { EXERCISES, getExerciseById } from './exercises'
import {
  EXERCISE_VIDEO_MANIFEST,
  getExerciseVideoSpec,
  PILOT_VIDEO_EXERCISE_IDS,
  resolvePublicVideoUrl,
  resolveStepIndexForVideoTime,
  resolveTwoPhaseTimeline,
  STEP_HOLD_DURATION_MS,
} from './exerciseVideoManifest'

describe('ORIGO (RAÍZ) — Manifiesto Completo 113/113 de Vídeos Biomecánicos Modelo B y Motor 2 Fases', () => {
  it('registra los 113/113 ejercicios del catálogo con paridad 1-a-1 de timestamps y presupuesto <= 1 MB por clip', () => {
    expect(PILOT_VIDEO_EXERCISE_IDS).toHaveLength(EXERCISES.length)
    expect(EXERCISE_VIDEO_MANIFEST).toHaveLength(EXERCISES.length)

    const seen = new Set<string>()
    let totalEstimatedKb = 0

    for (const exercise of EXERCISES) {
      const id = exercise.id
      expect(getExerciseById(id)).toBeDefined()
      const spec = getExerciseVideoSpec(id)
      const guide = getExerciseExecutionGuide(id)
      expect(spec, `Falta vídeo en manifiesto para ${id}`).toBeDefined()
      expect(guide).toBeDefined()
      if (!spec || !guide) continue

      expect(spec.status).toBe('ready')
      expect(seen.has(spec.exercise_id)).toBe(false)
      seen.add(spec.exercise_id)

      // Paridad exacta entre timestamps del vídeo y pasos atómicos de Fase 1
      expect(spec.step_cue_times_sec).toHaveLength(guide.execution_steps.length)
      for (let i = 0; i < spec.step_cue_times_sec.length; i += 1) {
        const cue = spec.step_cue_times_sec[i]
        expect(cue).toBeGreaterThanOrEqual(0)
        expect(cue).toBeLessThan(spec.duration_sec)
        if (i > 0) {
          expect(cue).toBeGreaterThan(spec.step_cue_times_sec[i - 1])
        }
      }

      // Rutas locales relativas (cero URLs remotas ni data:)
      expect(spec.mp4_path).toMatch(/^videos\/pilot\/[a-z0-9-]+\.mp4$/)
      expect(spec.webm_path).toMatch(/^videos\/pilot\/[a-z0-9-]+\.webm$/)
      expect(spec.poster_path).toMatch(/^videos\/pilot\/[a-z0-9-]+\.webp$/)
      expect(spec.visible_equipment.length).toBeGreaterThanOrEqual(1)
      expect(spec.estimated_size_kb).toBeLessThanOrEqual(1024)
      totalEstimatedKb += spec.estimated_size_kb
    }

    expect(seen.size).toBe(EXERCISES.length)
    expect(totalEstimatedKb).toBeLessThanOrEqual(EXERCISES.length * 1024)
  })

  it('resuelve rutas públicas de vídeo de forma compatible con /, /origo-raiz/ y ./ (Capacitor)', () => {
    expect(resolvePublicVideoUrl('videos/pilot/dns-hard-rolling.mp4', '/')).toBe(
      '/videos/pilot/dns-hard-rolling.mp4',
    )
    expect(
      resolvePublicVideoUrl('videos/pilot/dns-hard-rolling.mp4', '/origo-raiz/'),
    ).toBe('/origo-raiz/videos/pilot/dns-hard-rolling.mp4')
    expect(
      resolvePublicVideoUrl('videos/pilot/dns-hard-rolling.mp4', './'),
    ).toBe('./videos/pilot/dns-hard-rolling.mp4')
  })

  it('ejecuta correctamente Fase 1 (pausa exacta de 3 s por paso) y enlaza con Fase 2 (ritmo real 1×)', () => {
    expect(STEP_HOLD_DURATION_MS).toBe(3_000)

    const start = resolveTwoPhaseTimeline(0, 6, {
      holdMsPerStep: 3_000,
      fluidPhaseMs: 8_000,
    })
    expect(start.phase).toBe('step_hold')
    expect(start.stepIndex).toBe(0)
    expect(start.holdSecondsRemaining).toBe(3)

    const endOfStep1 = resolveTwoPhaseTimeline(2_900, 6, {
      holdMsPerStep: 3_000,
      fluidPhaseMs: 8_000,
    })
    expect(endOfStep1.phase).toBe('step_hold')
    expect(endOfStep1.stepIndex).toBe(0)
    expect(endOfStep1.holdSecondsRemaining).toBe(1)

    const startOfStep2 = resolveTwoPhaseTimeline(3_000, 6, {
      holdMsPerStep: 3_000,
      fluidPhaseMs: 8_000,
    })
    expect(startOfStep2.phase).toBe('step_hold')
    expect(startOfStep2.stepIndex).toBe(1)
    expect(startOfStep2.holdSecondsRemaining).toBe(3)

    // Tras 6 * 3000 = 18 000 ms entra en Fase 2 (ejecución fluida 1×)
    const phase2Start = resolveTwoPhaseTimeline(18_000, 6, {
      holdMsPerStep: 3_000,
      fluidPhaseMs: 8_000,
    })
    expect(phase2Start.phase).toBe('fluid_run')
    expect(phase2Start.holdSecondsRemaining).toBe(0)

    // Al completar 18 000 + 8 000 = 26 000 ms vuelve al Paso 1 de Fase 1
    const restarted = resolveTwoPhaseTimeline(26_000, 6, {
      holdMsPerStep: 3_000,
      fluidPhaseMs: 8_000,
    })
    expect(restarted.phase).toBe('step_hold')
    expect(restarted.stepIndex).toBe(0)
  })

  it('mapea cualquier instante del vídeo al índice de paso correcto según step_cue_times_sec', () => {
    const cues = [0.3, 1.4, 2.7, 4.1, 5.6, 7.1]
    expect(resolveStepIndexForVideoTime(0, cues)).toBe(0)
    expect(resolveStepIndexForVideoTime(1.39, cues)).toBe(0)
    expect(resolveStepIndexForVideoTime(1.4, cues)).toBe(1)
    expect(resolveStepIndexForVideoTime(4.5, cues)).toBe(3)
    expect(resolveStepIndexForVideoTime(7.9, cues)).toBe(5)
  })
})
