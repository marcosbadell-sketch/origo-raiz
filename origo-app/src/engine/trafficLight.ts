import {
  BODY_ZONES,
  type ActiveTrainingLevel,
  type BodyZone,
  type BodyZoneStatusMap,
  type Exercise,
  type SessionPhase,
} from '../types/domain'

export const ELASTIC_LOWER_BODY_ZONES = [
  'ankles',
  'knees',
  'hips',
  'posterior_chain',
  'lower_back',
] as const

export interface TrafficLightSummary {
  green_zones: BodyZone[]
  yellow_zones: BodyZone[]
  orange_zones: BodyZone[]
  red_zones: BodyZone[]
}

export interface ExerciseSafetyCheck {
  allowed: boolean
  /** Todas las zonas bloqueantes ordenadas por severidad (Rojo > Naranja > Amarillo) e impacto descendente; vacío si allowed === true */
  blocking_zones: BodyZone[]
  /** Motivo tipado con precedencia: red_zone_blocked > orange_zone_overload > orange_elastic_blocked > yellow_level3_eccentric_blocked > safe */
  reason:
    | 'safe'
    | 'red_zone_blocked'
    | 'orange_zone_overload'
    | 'orange_elastic_blocked'
    | 'yellow_level3_eccentric_blocked'
  /** Zonas en Amarillo con impact >= 2 cuando allowed === true (vacío si allowed === false) */
  yellow_affected_zones: BodyZone[]
  /** Zonas en Naranja con impact === 1 cuando allowed === true y no es elastic_freshness (vacío si allowed === false) */
  orange_flushing_zones: BodyZone[]
}

const ZONE_CANONICAL_INDEX: Readonly<Record<BodyZone, number>> = {
  neck: 0,
  shoulders: 1,
  elbows: 2,
  wrists: 3,
  lower_back: 4,
  hips: 5,
  knees: 6,
  ankles: 7,
  posterior_chain: 8,
  core: 9,
}

function sortByImpactDescThenCanonical(
  zones: readonly BodyZone[],
  exercise: Exercise,
): BodyZone[] {
  return [...zones].sort((a, b) => {
    const impactDiff = exercise.involved_zones[b] - exercise.involved_zones[a]
    if (impactDiff !== 0) {
      return impactDiff
    }
    return ZONE_CANONICAL_INDEX[a] - ZONE_CANONICAL_INDEX[b]
  })
}

export function summarizeTrafficLight(
  zonesStatus: BodyZoneStatusMap,
): TrafficLightSummary {
  const green_zones: BodyZone[] = []
  const yellow_zones: BodyZone[] = []
  const orange_zones: BodyZone[] = []
  const red_zones: BodyZone[] = []

  for (const zone of BODY_ZONES) {
    const status = zonesStatus[zone]
    if (status === 0) {
      green_zones.push(zone)
    } else if (status === 1) {
      yellow_zones.push(zone)
    } else if (status === 2) {
      orange_zones.push(zone)
    } else {
      red_zones.push(zone)
    }
  }

  return { green_zones, yellow_zones, orange_zones, red_zones }
}

export function isElasticLowerBodyFresh(
  zonesStatus: BodyZoneStatusMap,
): boolean {
  return ELASTIC_LOWER_BODY_ZONES.every((zone) => zonesStatus[zone] === 0)
}

export function evaluateExerciseSafety(
  exercise: Exercise,
  trafficLight: TrafficLightSummary,
  level: ActiveTrainingLevel,
): ExerciseSafetyCheck {
  const redBlocking = sortByImpactDescThenCanonical(
    trafficLight.red_zones.filter((zone) => exercise.involved_zones[zone] > 0),
    exercise,
  )

  const orangeOverload = trafficLight.orange_zones.filter(
    (zone) => exercise.involved_zones[zone] >= 2,
  )
  const orangeElasticOnly =
    exercise.stopping_criterion === 'elastic_freshness'
      ? trafficLight.orange_zones.filter(
          (zone) => exercise.involved_zones[zone] === 1,
        )
      : []
  const orangeBlocking = sortByImpactDescThenCanonical(
    [...orangeOverload, ...orangeElasticOnly],
    exercise,
  )

  const isHighEccentricL3 =
    level === 3 &&
    (exercise.stopping_criterion === 'velocity_drop' ||
      exercise.stopping_criterion === 'elastic_freshness')
  const yellowBlocking = isHighEccentricL3
    ? sortByImpactDescThenCanonical(
        trafficLight.yellow_zones.filter(
          (zone) => exercise.involved_zones[zone] === 3,
        ),
        exercise,
      )
    : []

  const blocking_zones = [...redBlocking, ...orangeBlocking, ...yellowBlocking]

  if (blocking_zones.length > 0) {
    let reason: ExerciseSafetyCheck['reason']
    if (redBlocking.length > 0) {
      reason = 'red_zone_blocked'
    } else if (orangeOverload.length > 0) {
      reason = 'orange_zone_overload'
    } else if (orangeElasticOnly.length > 0) {
      reason = 'orange_elastic_blocked'
    } else {
      reason = 'yellow_level3_eccentric_blocked'
    }

    return {
      allowed: false,
      blocking_zones,
      reason,
      yellow_affected_zones: [],
      orange_flushing_zones: [],
    }
  }

  const yellow_affected_zones = trafficLight.yellow_zones.filter(
    (zone) => exercise.involved_zones[zone] >= 2,
  )
  const orange_flushing_zones =
    exercise.stopping_criterion === 'elastic_freshness'
      ? []
      : trafficLight.orange_zones.filter(
          (zone) => exercise.involved_zones[zone] === 1,
        )

  return {
    allowed: true,
    blocking_zones: [],
    reason: 'safe',
    yellow_affected_zones,
    orange_flushing_zones,
  }
}

export function computeAdjustedDurationSec(
  exercise: Exercise,
  level: ActiveTrainingLevel,
  phase: SessionPhase,
  safety: ExerciseSafetyCheck,
): number {
  const baseDuration = exercise.default_duration_sec

  if (exercise.stopping_criterion === 'elastic_freshness') {
    return baseDuration
  }

  if (phase !== 'main_event') {
    return baseDuration
  }

  let scaled: number
  if (level === 3) {
    if (
      baseDuration <= 45 ||
      exercise.stopping_criterion === 'velocity_drop'
    ) {
      scaled = Math.min(120, Math.round(baseDuration * 1.4))
    } else {
      scaled = Math.min(150, Math.max(90, Math.round(baseDuration * 1.5)))
    }
  } else if (level === 2) {
    scaled = Math.min(120, Math.round(baseDuration * 1.25))
  } else {
    scaled = baseDuration
  }

  if (safety.yellow_affected_zones.length > 0) {
    return Math.max(30, Math.round(scaled * 0.85))
  }

  return scaled
}
