import {
  BODY_ZONE_LABELS,
  type ActiveTrainingLevel,
  type EquipmentType,
  type ExerciseOrigin,
  type MovementPattern,
  type SessionPhase,
  type StoppingCriterion,
  type ZoneImpact,
} from '../types/domain'

export { BODY_ZONE_LABELS }

export const EXERCISE_ORIGIN_LABELS: Record<ExerciseOrigin, string> = {
  freeletics: 'León / Freeletics',
  baby_dns: 'Bebé / DNS',
  primal_original: 'Ancestral Original',
  feline_stretch: 'Descompresión Felina',
  ancestral_elastic: 'Elasticidad Ancestral',
  contrology_spine: 'Contrología Orgánica',
}

export const EXERCISE_ORIGIN_BADGE_CLASSES: Record<ExerciseOrigin, string> = {
  freeletics: 'border-amber-500/60 bg-amber-500/15 text-amber-300',
  baby_dns: 'border-sky-500/60 bg-sky-500/15 text-sky-300',
  primal_original: 'border-orange-500/60 bg-orange-500/15 text-orange-300',
  feline_stretch: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300',
  ancestral_elastic: 'border-yellow-400/60 bg-yellow-400/15 text-yellow-200',
  contrology_spine: 'border-violet-400/60 bg-violet-400/15 text-violet-200',
}

export const MOVEMENT_PATTERN_LABELS: Record<MovementPattern, string> = {
  pull: 'Tracción',
  push: 'Empuje',
  squat: 'Sentadilla',
  hinge: 'Bisagra',
  locomotion: 'Locomoción',
  core: 'Núcleo',
  mobility: 'Movilidad',
}

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  none: 'Sin equipamiento',
  training_mat: 'Esterilla / Suelo técnico',
  pullup_bar: 'Barra de dominadas',
  sled: 'Trineo / Carro',
  rings: 'Anillas',
  rope: 'Cuerda gruesa',
  clubbell: 'Mazas / Clubbells',
  odd_object: 'Carga irregular',
  wooden_staff: 'Palo de madera',
  parallettes: 'Paralelas bajas',
  hill_or_stairs: 'Cuesta / Escaleras',
}

export const TRAINING_LEVEL_LABELS: Record<ActiveTrainingLevel, string> = {
  1: 'Nivel 1 — Forrajeo y Suelo de Bebé',
  2: 'Nivel 2 — Exploración Tribal',
  3: 'Nivel 3 — La Caza',
}

export const TRAINING_LEVEL_SHORT_LABELS: Record<ActiveTrainingLevel, string> = {
  1: 'N1',
  2: 'N2',
  3: 'N3',
}

export const SESSION_PHASE_LABELS: Record<SessionPhase, string> = {
  stalking_dns: 'Fase 1 — Acecho y Despertar (DNS)',
  main_event: 'Fase 2 — Evento Principal',
  feline_decompression: 'Fase 3 — Descompresión Felina',
}

export const STOPPING_CRITERION_LABELS: Record<
  StoppingCriterion,
  { title: string; guidance: string }
> = {
  velocity_drop: {
    title: 'Caída de velocidad (~20 %)',
    guidance:
      'Bloque único: corta en el instante en que la velocidad o potencia disminuya con claridad, sin arrastrar repeticiones lentas.',
  },
  technical_limit: {
    title: 'Fallo técnico limpio',
    guidance:
      'Detén el bloque antes de cualquier colapso postural o compensación lumbar; conserva reserva vital al terminar.',
  },
  elastic_freshness: {
    title: 'Frescura tendinosa (al inicio)',
    guidance:
      'Ejecútalo siempre al principio del Evento Principal en fresco y corta al instante si el aterrizaje suena pesado o pierdes rebote.',
  },
  breath_flow: {
    title: 'Flujo respiratorio amplio',
    guidance:
      'Prioriza respiración nasal calma y control articular sin rigidez ni dolor punzante en el rango final.',
  },
}

export const ZONE_IMPACT_LABELS: Record<ZoneImpact, string> = {
  0: 'Sin carga',
  1: 'Suave / Flushing',
  2: 'Demanda moderada',
  3: 'Carga principal',
}

export const ZONE_IMPACT_CLASSES: Record<ZoneImpact, string> = {
  0: 'border-neutral-800 bg-neutral-900/70 text-neutral-400',
  1: 'border-emerald-600/60 bg-emerald-950/60 text-emerald-300',
  2: 'border-amber-500/60 bg-amber-950/60 text-amber-300',
  3: 'border-rose-500/70 bg-rose-950/60 text-rose-300',
}

export function buildFreeleticsSearchUrl(term: string): string {
  const query = `Freeletics ${term.trim()}`
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}
