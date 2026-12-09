import type { HuntTimerStatus } from '../engine/huntTimer'
import type { RetestPreset, RunEffortQuality } from '../engine/sessionIntensity'
import type {
  BlockSelectionSource,
  MechanicalVector,
} from '../engine/workoutGenerator'
import type {
  BodyZoneStatusMap,
  PostSessionFeeling,
  RatingScale1To5,
  TrainingLevel,
  ZoneStatus,
} from '../types/domain'
import {
  TRAINING_LEVEL_LABELS,
  TRAINING_LEVEL_SHORT_LABELS,
} from './libraryMeta'

export const ZONE_STATUS_META: Record<
  ZoneStatus,
  {
    code: string
    label: string
    shortDescription: string
    activeClasses: string
    badgeClasses: string
  }
> = {
  0: {
    code: '0',
    label: 'Verde',
    shortDescription: 'Fresco · carga normal',
    activeClasses:
      'border-emerald-400 bg-emerald-500 text-neutral-950 font-black',
    badgeClasses: 'border-emerald-500/60 bg-emerald-950/70 text-emerald-200',
  },
  1: {
    code: '1',
    label: 'Amarillo',
    shortDescription: 'Agujetas leves · control técnico',
    activeClasses:
      'border-yellow-300 bg-yellow-400 text-neutral-950 font-black',
    badgeClasses: 'border-yellow-400/60 bg-yellow-950/70 text-yellow-200',
  },
  2: {
    code: '2',
    label: 'Naranja',
    shortDescription: 'Molestia · sustituir + flushing',
    activeClasses:
      'border-orange-300 bg-orange-500 text-neutral-950 font-black',
    badgeClasses: 'border-orange-500/60 bg-orange-950/70 text-orange-200',
  },
  3: {
    code: '3',
    label: 'Rojo',
    shortDescription: 'Dolor agudo · bloqueo absoluto',
    activeClasses: 'border-rose-300 bg-rose-500 text-neutral-950 font-black',
    badgeClasses: 'border-rose-500/70 bg-rose-950/70 text-rose-200',
  },
}

export const TRAINING_LEVEL_FULL_META: Record<
  TrainingLevel,
  {
    shortLabel: string
    title: string
    subtitle: string
    badgeClasses: string
  }
> = {
  0: {
    shortLabel: 'N0',
    title: 'Nivel 0 — Hibernación',
    subtitle: 'Descanso total sin carga (0 min)',
    badgeClasses: 'border-sky-400/70 bg-sky-950/70 text-sky-200',
  },
  1: {
    shortLabel: TRAINING_LEVEL_SHORT_LABELS[1],
    title: TRAINING_LEVEL_LABELS[1],
    subtitle: 'Recuperación activa, control articular y respiración (10–15 min)',
    badgeClasses: 'border-emerald-500/70 bg-emerald-950/70 text-emerald-200',
  },
  2: {
    shortLabel: TRAINING_LEVEL_SHORT_LABELS[2],
    title: TRAINING_LEVEL_LABELS[2],
    subtitle: 'Estímulo global moderado y fluido con reserva vital (15–25 min)',
    badgeClasses: 'border-amber-400/70 bg-amber-950/70 text-amber-200',
  },
  3: {
    shortLabel: TRAINING_LEVEL_SHORT_LABELS[3],
    title: TRAINING_LEVEL_LABELS[3],
    subtitle: 'Bloque único de alta calidad en estado fresco (separación 48–72 h)',
    badgeClasses: 'border-orange-400/80 bg-orange-950/70 text-orange-200',
  },
}

export const POST_SESSION_FEELING_LABELS: Record<PostSessionFeeling, string> = {
  vital_elastic: 'Vital y elástico',
  energized: 'Energizado',
  steady: 'Estable / controlado',
  fatigued: 'Fatigado',
  depleted: 'Agotado',
}

export const MECHANICAL_VECTOR_LABELS: Record<MechanicalVector, string> = {
  vertical_power: 'Potencia vertical',
  horizontal_push_pull: 'Empuje y tracción horizontal',
  locomotion_spiral: 'Locomoción y cadena espiral',
  hinge_carry: 'Bisagra y transporte',
}

export const SELECTION_SOURCE_LABELS: Record<BlockSelectionSource, string> = {
  direct_slot: 'Selección directa',
  substitute_zone_map: 'Sustitución por zona',
  substitute_regression: 'Regresión segura',
  substitute_same_pattern: 'Alternativa mismo patrón',
  substitute_global_safe: 'Alternativa global segura',
  orange_flushing: 'Flushing Naranja',
  yellow_l3_mobility: 'Movilidad Amarillo N3',
}

export const SLEEP_SCALE_LABELS: Record<RatingScale1To5, string> = {
  1: '1 · Crítico',
  2: '2 · Bajo',
  3: '3 · Aceptable',
  4: '4 · Bueno',
  5: '5 · Reparador',
}

export const ENERGY_SCALE_LABELS: Record<RatingScale1To5, string> = {
  1: '1 · Agotado',
  2: '2 · Baja',
  3: '3 · Normal',
  4: '4 · Alta',
  5: '5 · Eléctrica',
}

export function createDefaultGreenZones(): BodyZoneStatusMap {
  return {
    neck: 0,
    shoulders: 0,
    elbows: 0,
    wrists: 0,
    lower_back: 0,
    hips: 0,
    knees: 0,
    ankles: 0,
    posterior_chain: 0,
    core: 0,
  }
}

export const HUNT_STATUS_LABELS: Record<HuntTimerStatus, string> = {
  preparing: 'Preparación',
  ready: 'Listo para empezar',
  running: 'En curso',
  paused: 'En pausa',
  phase_review: 'Cierre de fase',
  ceiling_reached: 'Techo alcanzado',
  completed: 'Sesión completada',
  ended_early: 'Sesión parcial',
}

export const RUN_EFFORT_QUALITY_META: Readonly<
  Record<
    RunEffortQuality,
    { label: string; shortLabel: string; description: string }
  >
> = {
  sharp: {
    label: 'Velocidad y técnica sólidas',
    shortLabel: 'Sólida',
    description: 'Potencia elástica limpia sin caída apreciable',
  },
  moderate_drop: {
    label: 'Caída moderada de velocidad',
    shortLabel: 'Caída moderada',
    description: 'Ligera pérdida de chispa hacia el final',
  },
  heavy_drop: {
    label: 'Caída acusada / fatiga técnica',
    shortLabel: 'Caída acusada',
    description: 'Costó mantener postura o ritmo máximo',
  },
}

export const RETEST_PRESET_LABELS: Readonly<Record<RetestPreset, string>> = {
  neutral: 'Base neutra (100 %)',
  gentle_return: 'Retorno suave (-15 %)',
  controlled_step_up: 'Alza controlada (+10 %)',
}

export function formatClockMmSs(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '00:00'
  }
  const total = Math.round(seconds)
  const minutes = Math.floor(total / 60)
  const remainder = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function formatDurationMinSec(seconds: number): string {
  const safeSec =
    Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0
  if (safeSec === 0) {
    return '0 min'
  }
  if (safeSec < 60) {
    return `${safeSec} s`
  }
  const minutes = Math.floor(safeSec / 60)
  const remainder = safeSec % 60
  if (remainder === 0) {
    return `${minutes} min`
  }
  return `${minutes} min ${remainder} s`
}
