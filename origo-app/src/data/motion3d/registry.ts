import type { ExerciseMotion3DSpec } from '../../engine/biomechanics3d/types'
import { COSSACK_SQUAT_3D_SPEC } from './cossackSquat3d'
import { CRAB_TO_PANTHER_3D_SPEC } from './crabToPanther3d'
import { ELEPHANT_WALK_3D_SPEC } from './elephantWalk3d'
import { HINDU_PUSHUPS_3D_SPEC } from './hinduPushups3d'
import { TANDA2_DNS_SPECS } from './tanda2Dns3d'
import { TANDA3_CONTROLOGY_SPECS } from './tanda3Contrology3d'
import { TANDA4_FELINE_3D_SPECS } from './tanda4Feline3d'
import { TANDA5_MOBILITY_WALL_3D_SPECS } from './tanda5MobilityWall3d'
import { TANDA6_PRIMAL_CORE_3D_SPECS } from './tanda6PrimalCore3d'
import { TANDA7_LEON_ELASTIC_3D_SPECS } from './tanda7LeonElastic3d'
import { TANDA8_BAR_RINGS_PARALLETTES_3D_SPECS } from './tanda8BarRingsParallettes3d'
import { TANDA9A_STAFF_CLUB_ODD_3D_SPECS } from './tanda9aStaffClubOdd3d'
import { TANDA9B_SLED_ROPE_HILL_3D_SPECS } from './tanda9bSledRopeHill3d'

export const EXERCISE_3D_MOTION_SPECS: readonly ExerciseMotion3DSpec[] = [
  HINDU_PUSHUPS_3D_SPEC,
  CRAB_TO_PANTHER_3D_SPEC,
  COSSACK_SQUAT_3D_SPEC,
  ELEPHANT_WALK_3D_SPEC,
  ...TANDA2_DNS_SPECS,
  ...TANDA3_CONTROLOGY_SPECS,
  ...TANDA4_FELINE_3D_SPECS,
  ...TANDA5_MOBILITY_WALL_3D_SPECS,
  ...TANDA6_PRIMAL_CORE_3D_SPECS,
  ...TANDA7_LEON_ELASTIC_3D_SPECS,
  ...TANDA8_BAR_RINGS_PARALLETTES_3D_SPECS,
  ...TANDA9A_STAFF_CLUB_ODD_3D_SPECS,
  ...TANDA9B_SLED_ROPE_HILL_3D_SPECS,
]

const MOTION_3D_BY_ID: ReadonlyMap<string, ExerciseMotion3DSpec> = new Map(
  EXERCISE_3D_MOTION_SPECS.map((spec) => [spec.exerciseId, spec]),
)

export function getExercise3DMotionSpec(
  exerciseId: string,
): ExerciseMotion3DSpec | undefined {
  return MOTION_3D_BY_ID.get(exerciseId)
}

export function hasExercise3DMotionSpec(exerciseId: string): boolean {
  return MOTION_3D_BY_ID.has(exerciseId)
}

/**
 * Resolves the active execution step index for a normalized cycle progress u in [0, 1).
 */
export function resolveStepIndexFor3DProgress(
  progressU: number,
  stepCueProgress: readonly number[],
): number {
  if (stepCueProgress.length === 0) return 0
  const w = ((progressU % 1) + 1) % 1
  let active = 0
  for (let i = 0; i < stepCueProgress.length; i += 1) {
    if (w >= stepCueProgress[i]) {
      active = i
    }
  }
  return active
}
