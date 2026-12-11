/**
 * ORIGO (RAÍZ) — Dominio Principal (PRD v1.4, Sección 5)
 * Fuente Única de Verdad (SSOT) de tipos estrictos del sistema.
 * Sin dependencias externas ni lógica de UI.
 */

// ============================================================================
// 1. Semáforo Corporal de 10 Zonas (PRD v1.4, Sección 3)
// ============================================================================

export const BODY_ZONES = [
  'neck',
  'shoulders',
  'elbows',
  'wrists',
  'lower_back',
  'hips',
  'knees',
  'ankles',
  'posterior_chain',
  'core',
] as const;

export type BodyZone = (typeof BODY_ZONES)[number];

export const BODY_ZONE_LABELS: Record<BodyZone, string> = {
  neck: 'Cuello / Cervical',
  shoulders: 'Hombros',
  elbows: 'Codos',
  wrists: 'Muñecas / Manos',
  lower_back: 'Lumbar / Espalda Baja',
  hips: 'Cadera / Flexores',
  knees: 'Rodillas',
  ankles: 'Tobillos / Pies',
  posterior_chain: 'Cadena Posterior (Isquios / Gemelos)',
  core: 'Core / Abdomen',
};

/**
 * Estado del semáforo corporal por zona:
 * - 0: Verde   — Óptimo (zona fresca y sin dolor)
 * - 1: Amarillo — Agujetas leves / Fatiga normal
 * - 2: Naranja — Agujetas severas o molestia articular (sustituye impacto/carga + flushing suave)
 * - 3: Rojo    — Dolor agudo / Lesión activa (bloqueo absoluto)
 */
export const ZONE_STATUSES = [0, 1, 2, 3] as const;
export type ZoneStatus = (typeof ZONE_STATUSES)[number];

/**
 * Nivel de demanda o impacto mecánico de un ejercicio sobre una zona (0 a 3):
 * - 0: Sin carga ni impacto relevante
 * - 1: Activación suave / estabilización / flushing
 * - 2: Demanda moderada en cadena cinética
 * - 3: Carga principal o alto impacto articular/tendinoso
 */
export type ZoneImpact = 0 | 1 | 2 | 3;

export type BodyZoneStatusMap = Record<BodyZone, ZoneStatus>;
export type BodyZoneImpactMap = Record<BodyZone, ZoneImpact>;

// ============================================================================
// 2. Motor de Ritmo Biológico y Fases Obligatorias (PRD v1.4, Secciones 2.2 y 2.3)
// ============================================================================

/**
 * Niveles del Ritmo Biológico:
 * - 0: Hibernación (Descanso total — 0 min)
 * - 1: Forrajeo y Suelo de Bebé (Suave / Activo — 10-15 min)
 * - 2: Exploración Tribal (Moderado y controlado — 20-30 min)
 * - 3: La Caza (Caza del León — bloque único máximo, separación mínima 48-72 h)
 */
export const TRAINING_LEVELS = [0, 1, 2, 3] as const;
export type TrainingLevel = (typeof TRAINING_LEVELS)[number];

/** Niveles con ejecución activa de ejercicios (excluye Nivel 0 / Hibernación) */
export type ActiveTrainingLevel = Exclude<TrainingLevel, 0>;

/**
 * Flujo continuo obligatorio de 3 fases en toda sesión activa:
 * - stalking_dns:         Fase 1 — Acecho y Despertar (DNS)
 * - main_event:           Fase 2 — El Evento Principal
 * - feline_decompression: Fase 3 — Descompresión Felina
 */
export const SESSION_PHASES = [
  'stalking_dns',
  'main_event',
  'feline_decompression',
] as const;

export type SessionPhase = (typeof SESSION_PHASES)[number];

// ============================================================================
// 3. Equipamiento Ancestral, Orígenes, Patrones y Criterios de Parada (Sección 5)
// ============================================================================

export const EQUIPMENT_TYPES = [
  'none',
  'training_mat',
  'pullup_bar',
  'sled',
  'rings',
  'rope',
  'clubbell',
  'odd_object',
  'wooden_staff',
  'parallettes',
  'hill_or_stairs',
] as const;

export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const EXERCISE_ORIGINS = [
  'freeletics',
  'baby_dns',
  'primal_original',
  'feline_stretch',
  'ancestral_elastic',
  'contrology_spine',
] as const;

export type ExerciseOrigin = (typeof EXERCISE_ORIGINS)[number];

export const MOVEMENT_PATTERNS = [
  'pull',
  'push',
  'squat',
  'hinge',
  'locomotion',
  'core',
  'mobility',
] as const;

export type MovementPattern = (typeof MOVEMENT_PATTERNS)[number];

/**
 * Criterios de parada anti-lesión ("Estimular, No Aniquilar"):
 * - velocity_drop:     Caída clara de velocidad (~20%) o pérdida de potencia
 * - technical_limit:   Fallo técnico limpio sin colapso postural
 * - elastic_freshness: Frescura tendinosa (siempre al inicio en fresco; cortar si el aterrizaje pesa)
 * - breath_flow:       Flujo respiratorio nasal amplio y control articular sin rigidez
 */
export const STOPPING_CRITERIA = [
  'velocity_drop',
  'technical_limit',
  'elastic_freshness',
  'breath_flow',
] as const;

export type StoppingCriterion = (typeof STOPPING_CRITERIA)[number];

// ============================================================================
// 4. Entidades Principales (Core Schema — PRD v1.4, Sección 5)
// ============================================================================

export interface Exercise {
  id: string;
  name: string;
  origin: ExerciseOrigin;
  /** Término oficial de Freeletics cuando existe equivalente (para referencia técnica rápida) */
  freeletics_term: string | null;
  /** Recurso preparado para animación SVG/Lottie o clip MP4/WebM (Etapa 4) */
  media_asset?: string;
  /** Propósito global y cadenas cinéticas involucradas */
  global_purpose?: string;
  primary_pattern: MovementPattern;
  required_equipment: EquipmentType[];
  optional_equipment: EquipmentType[];
  /** Matriz de impacto mecánico 0-3 obligatoria para las 10 zonas corporales */
  involved_zones: BodyZoneImpactMap;
  allowed_levels: ActiveTrainingLevel[];
  allowed_phases: SessionPhase[];
  default_duration_sec: number;
  /** Instrucciones paso a paso claras y accionables en español (mínimo 3 pasos) */
  steps: string[];
  stopping_criterion: StoppingCriterion;
  /** Principio inmutable: mínimo 3 articulaciones conectadas en cadena cinética (siempre true en catálogo válido) */
  is_whole_body: boolean;
  /** ID del ejercicio de regresión (alternativa más suave), si aplica */
  regression_id: string | null;
  /** Mapa de sustitución inteligente por zona cuando está en Naranja (2) o Rojo (3) */
  zone_substitutes: Partial<Record<BodyZone, string>>;
}

export interface UserEquipmentProfile {
  id: string;
  /** Nombre del entorno o perfil rápido (ej. "Parque", "Casa", "Espacio Equipado", "Viaje") */
  name: string;
  available_equipment: EquipmentType[];
  is_default: boolean;
}

export type RatingScale1To5 = 1 | 2 | 3 | 4 | 5;

export interface BodyCheckIn {
  id: string;
  /** Fecha/hora ISO 8601 del check-in pre-sesión */
  date: string;
  sleep_quality: RatingScale1To5;
  perceived_energy: RatingScale1To5;
  zones_status: BodyZoneStatusMap;
  notes?: string;
}

export type RpeScale = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface WorkoutBlock {
  phase: SessionPhase;
  exercise_id: string;
  planned_duration_sec: number;
  actual_duration_sec?: number;
  stopping_criterion: StoppingCriterion;
  /** Esfuerzo percibido (RPE 1-10) al finalizar el bloque */
  rpe?: RpeScale;
  /** ID del ejercicio original si el motor aplicó sustitución por lesión/agujetas o equipamiento */
  substituted_from_id?: string;
  /** Explicación breve de la adaptación aplicada (ej. flushing suave o agarre neutro) */
  adaptation_note?: string;
  completed?: boolean;
}

export const POST_SESSION_FEELINGS = [
  'vital_elastic',
  'energized',
  'steady',
  'fatigued',
  'depleted',
] as const;

export type PostSessionFeeling = (typeof POST_SESSION_FEELINGS)[number];

export interface WorkoutSessionLog {
  id: string;
  /** Timestamp ISO 8601 utilizado por el Motor de Ritmo Biológico (separación 48-72 h en Nivel 3) */
  date: string;
  level_executed: TrainingLevel;
  check_in_id?: string;
  equipment_profile_id?: string;
  blocks: WorkoutBlock[];
  completed_decompression: boolean;
  post_session_feeling: PostSessionFeeling;
  notes?: string;
}
