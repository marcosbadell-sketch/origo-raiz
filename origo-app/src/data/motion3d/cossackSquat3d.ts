import {
  degToRad,
  evalPeriodicRecord,
  norm,
  vec3,
} from '../../engine/biomechanics3d/math3d'
import { buildStandardCameraPresets } from '../../engine/biomechanics3d/skeleton'
import {
  MAT_SURFACE_Y,
  type ExerciseMotion3DSpec,
  type OrigoRigSpec,
  type PoseControlFrame,
} from '../../engine/biomechanics3d/types'

/**
 * #12 — Sentadilla Cosaca Fluida (mob-cossack-squat-flow)
 * Archetype: frontal_squat (wide athletic stance -> deep right Cossack with left toes UP ->
 *   smooth lateral shift -> deep left Cossack with right toes UP -> fluid return).
 * Note athlete coordinate frame: +X = athlete LEFT, -X = athlete RIGHT, +Z = athlete FRONT!
 */
interface CossackKey {
  readonly t: number
  readonly pelvisX: number
  readonly pelvisY: number
  readonly pelvisZ: number
  readonly pelvisPitch: number
  readonly spineFlex: number
  readonly armReachZ: number
  readonly armReachY: number
  /** 0 = flat sole planted, 1 = heel pivoted with toes pointing UP toward ceiling */
  readonly leftToesUp: number
  readonly rightToesUp: number
}

const COSSACK_KEYS: readonly CossackKey[] = [
  // 0.00: Wide athletic standing stance (double shoulder width, chest upright, arms relaxed forward)
  {
    t: 0.0,
    pelvisX: 0.0,
    pelvisY: 0.85,
    pelvisZ: 0.0,
    pelvisPitch: 6,
    spineFlex: 2,
    armReachZ: 0.22,
    armReachY: 0.94,
    leftToesUp: 0.0,
    rightToesUp: 0.0,
  },
  // 0.12: Shift weight right (-X) and initiate hip/knee bend over right heel
  {
    t: 0.12,
    pelvisX: -0.22,
    pelvisY: 0.69,
    pelvisZ: -0.06,
    pelvisPitch: 15,
    spineFlex: 3,
    armReachZ: 0.38,
    armReachY: 0.88,
    leftToesUp: 0.35,
    rightToesUp: 0.0,
  },
  // 0.25: Deep Right Cossack Squat — right heel glued flat, left leg straight, LEFT TOES UP to ceiling!
  {
    t: 0.25,
    pelvisX: -0.35,
    pelvisY: 0.43,
    pelvisZ: -0.10,
    pelvisPitch: 21,
    spineFlex: 3,
    armReachZ: 0.46,
    armReachY: 0.72,
    leftToesUp: 1.0,
    rightToesUp: 0.0,
  },
  // 0.39: Active 1.2 s bottom hold — proud chest, arms counterbalance forward
  {
    t: 0.39,
    pelvisX: -0.35,
    pelvisY: 0.43,
    pelvisZ: -0.10,
    pelvisPitch: 21,
    spineFlex: 3,
    armReachZ: 0.46,
    armReachY: 0.72,
    leftToesUp: 1.0,
    rightToesUp: 0.0,
  },
  // 0.53: Smooth low-mid lateral glide across center
  {
    t: 0.53,
    pelvisX: 0.0,
    pelvisY: 0.65,
    pelvisZ: -0.05,
    pelvisPitch: 15,
    spineFlex: 3,
    armReachZ: 0.40,
    armReachY: 0.86,
    leftToesUp: 0.0,
    rightToesUp: 0.0,
  },
  // 0.67: Deep Left Cossack Squat — left heel glued flat, right leg straight, RIGHT TOES UP to ceiling!
  {
    t: 0.67,
    pelvisX: 0.35,
    pelvisY: 0.43,
    pelvisZ: -0.10,
    pelvisPitch: 21,
    spineFlex: 3,
    armReachZ: 0.46,
    armReachY: 0.72,
    leftToesUp: 0.0,
    rightToesUp: 1.0,
  },
  // 0.81: Active 1.2 s hold on left side
  {
    t: 0.81,
    pelvisX: 0.35,
    pelvisY: 0.43,
    pelvisZ: -0.10,
    pelvisPitch: 21,
    spineFlex: 3,
    armReachZ: 0.46,
    armReachY: 0.72,
    leftToesUp: 0.0,
    rightToesUp: 1.0,
  },
  // 0.93: Rise cleanly back to centered wide stance
  {
    t: 0.93,
    pelvisX: 0.12,
    pelvisY: 0.79,
    pelvisZ: -0.02,
    pelvisPitch: 10,
    spineFlex: 2,
    armReachZ: 0.28,
    armReachY: 0.92,
    leftToesUp: 0.0,
    rightToesUp: 0.15,
  },
]

const STANCE_HALF_X = 0.50
const FOOT_YAW_OUT = degToRad(18)

function buildCossackFoot(
  sign: 1 | -1,
  toesUpAmount: number,
  rig: OrigoRigSpec,
) {
  const heelX = sign * STANCE_HALF_X
  const heelZ = -0.04
  const ankleY = MAT_SURFACE_Y + rig.ankleRestHeight
  const anklePos = vec3(heelX, ankleY, heelZ)

  // Flat planted foot points slightly out (+18 deg); toes-up foot pivots on heel pointing straight UP (+Y) & slightly out!
  const flatDir = vec3(sign * Math.sin(FOOT_YAW_OUT), 0, Math.cos(FOOT_YAW_OUT))
  const upDir = norm(vec3(sign * 0.22, 0.94, 0.26))
  const toeDir = norm(
    vec3(
      flatDir.x + (upDir.x - flatDir.x) * toesUpAmount,
      flatDir.y + (upDir.y - flatDir.y) * toesUpAmount,
      flatDir.z + (upDir.z - flatDir.z) * toesUpAmount,
    ),
  )

  // Ball position lies along ankle-to-ball vector: flat on mat when toesUp=0, lifted up when toesUp=1!
  const ballPos = vec3(
    heelX + toeDir.x * 0.118,
    MAT_SURFACE_Y + 0.015 + toesUpAmount * (rig.ankleToBallLength * 0.85),
    heelZ + toeDir.z * 0.118,
  )

  // Knee tracks cleanly out along toes (never collapses inward valgus!)
  const kneePole = norm(vec3(sign * 0.42, 0.12, 0.90))

  return {
    anklePos,
    ballPos,
    toeDir,
    kneePole,
    contact: toesUpAmount > 0.005 ? ('free' as const) : ('pinned' as const),
    flatSole: toesUpAmount <= 0.005,
  }
}

function evaluateCossackSquat(u: number, rig: OrigoRigSpec): PoseControlFrame {
  const k = evalPeriodicRecord(COSSACK_KEYS, u)

  // Arms project forward as smooth counterbalance with neutral hands
  const handOffsetX = 0.22
  const leftWrist = vec3(k.pelvisX + handOffsetX, k.armReachY, k.armReachZ)
  const rightWrist = vec3(k.pelvisX - handOffsetX, k.armReachY, k.armReachZ)

  return {
    pelvisPos: vec3(k.pelvisX, k.pelvisY, k.pelvisZ),
    pelvisYawDeg: 0,
    pelvisPitchDeg: k.pelvisPitch,
    pelvisRollDeg: 0,
    // Keep torso tall & open (counter-extend gently against pelvis pitch so back stays long!)
    spine1: { pitch: -k.pelvisPitch * 0.22 + k.spineFlex, yaw: 0, roll: 0 },
    spine2: { pitch: -k.pelvisPitch * 0.22, yaw: 0, roll: 0 },
    spine3: { pitch: -k.pelvisPitch * 0.2, yaw: 0, roll: 0 },
    neck: { pitch: -k.pelvisPitch * 0.18, yaw: 0, roll: 0 },
    head: { pitch: -k.pelvisPitch * 0.18, yaw: 0, roll: 0 },
    leftScapula: { elevDeg: -4, protractM: 0.02 },
    rightScapula: { elevDeg: -4, protractM: 0.02 },
    leftHand: {
      wristPos: leftWrist,
      palmNormal: vec3(-1, 0, 0),
      fingerDir: vec3(0, 0, 1),
      elbowPole: norm(vec3(0.45, -0.75, -0.45)),
      contact: 'free',
    },
    rightHand: {
      wristPos: rightWrist,
      palmNormal: vec3(1, 0, 0),
      fingerDir: vec3(0, 0, 1),
      elbowPole: norm(vec3(-0.45, -0.75, -0.45)),
      contact: 'free',
    },
    leftFoot: buildCossackFoot(1, k.leftToesUp, rig),
    rightFoot: buildCossackFoot(-1, k.rightToesUp, rig),
  }
}

export const COSSACK_SQUAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-cossack-squat-flow',
  archetype: 'frontal_squat',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({
    centerY: 0.82,
    centerZ: 0.0,
    distance: 3.7,
  }),
  stepCueProgress: [0.04, 0.18, 0.28, 0.38, 0.54, 0.72],
  seamlessLoop: true,
  evaluate: evaluateCossackSquat,
}
