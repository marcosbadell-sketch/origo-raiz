/**
 * ORIGO (RAÍZ) — Contrato de Guías Técnicas Paso a Paso (Plan Maestro v1.1, Fase 1).
 * Módulo de datos puro (sin dependencias de React, DOM ni IndexedDB) que preserva
 * 100 % intactos `src/types/domain.ts`, `OrigoDatabase version(1)` y `schema_version: 1`.
 */

export interface ExerciseCommonMistake {
  /** Error técnico frecuente que suele cometerse al probar el ejercicio */
  error: string
  /** Corrección práctica inmediata y concreta para solucionarlo */
  correction: string
}

export interface ExerciseExecutionGuide {
  /** Debe coincidir 1-a-1 con `Exercise.id` del catálogo en `src/data/exercises.ts` */
  exercise_id: string
  /** Posición inicial exacta: pies, manos/agarre, cadera, columna y mirada */
  starting_position: string
  /** Títulos cortos resumidos 1-a-1 con `execution_steps` para vista rápida y visor visual */
  step_summaries: readonly string[]
  /** Secuencia paso a paso atómica (5 a 7 pasos, una sola acción clara por paso) */
  execution_steps: readonly string[]
  /** Respiración coordinada y ritmo real (tempo) */
  breathing_and_tempo: string
  /** Referencia propioceptiva clara ("Cómo sabes que lo haces bien") */
  target_sensation: string
  /** 2 a 3 errores comunes reales con su corrección concreta */
  common_mistakes: readonly ExerciseCommonMistake[]
  /** Traducción práctica del criterio de parada a señal física real */
  stop_signal: string
}

export const MIN_EXECUTION_GUIDE_STEPS = 5
export const MAX_EXECUTION_GUIDE_STEPS = 7
export const MIN_EXECUTION_GUIDE_MISTAKES = 2
export const MAX_EXECUTION_GUIDE_MISTAKES = 3
export const MAX_STEP_SUMMARY_LENGTH = 36

/**
 * Lote 0 (Calibración — Gate 1A del Plan Maestro v1.1):
 * 5 ejercicios representativos que cubren DNS, Contrología, Ancestral, Elástico y León/Barra.
 */
export const CALIBRATION_BATCH_EXERCISE_IDS = [
  'dns-hard-rolling',
  'contrology-standing-rolldown',
  'primal-predator-uncoil',
  'elastic-adumu-jumps',
  'leon-pullups-passive-hang',
] as const
