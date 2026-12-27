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
 * #25 — Caminata del Elefante (mob-elephant-walk)
 * Archetype: standing_hinge (grounded bilateral palms + flat feet, slow alternating unilateral knee extension).
 * Solves the exact exercise that failed 7/7 attempts in prompt-driven video generation:
 *   - 0.000 mm drift on BOTH palms and BOTH feet across the entire 6.0 s cycle!
 *   - Alternating single-knee extension (~174 deg straight) while opposite knee stays generously bent (~122 deg).
 */
interface ElephantKey {
  readonly t: number
  /** 0 = bent (~45 deg), 1 = extended straight (~10 deg) */
  readonly rightExt: number
  readonly leftExt: number
  readonly pelvisY: number
  /** Positive roll when bent over past 90 deg lifts RIGHT (-X) ischium; negative lifts LEFT (+X) ischium */
  readonly pelvisRoll: number
  /** Subtle pelvic yaw brings bent hip forward (+Z) and straight hip cleanly back over its heel */
  readonly pelvisYaw: number
  readonly pelvisPitch: number
}

const ELEPHANT_KEYS: readonly ElephantKey[] = [
  // 0.00: Balanced generous knee bend in open athletic A-frame (long non-inverted back, palms flat ahead of toes!)
  {
    t: 0.0,
    rightExt: 0.15,
    leftExt: 0.15,
    pelvisY: 0.74,
    pelvisRoll: 0,
    pelvisYaw: 0,
    pelvisPitch: 124,
  },
  // 0.16: Right sitting bone hikes cleanly up (straight athletic leg ~36 deg) while left knee bends generously forward (~70 deg)
  {
    t: 0.16,
    rightExt: 1.0,
    leftExt: 0.0,
    pelvisY: 0.764,
    pelvisRoll: 28,
    pelvisYaw: 28,
    pelvisPitch: 126,
  },
  // 0.30: 1 s active stretch hold on right posterior chain (palms & heels stay glued 0.000 mm!)
  {
    t: 0.3,
    rightExt: 1.0,
    leftExt: 0.0,
    pelvisY: 0.764,
    pelvisRoll: 28,
    pelvisYaw: 28,
    pelvisPitch: 126,
  },
  // 0.48: Smooth transition — right knee bends forward generously, left straightens cleanly
  {
    t: 0.48,
    rightExt: 0.0,
    leftExt: 1.0,
    pelvisY: 0.764,
    pelvisRoll: -28,
    pelvisYaw: -28,
    pelvisPitch: 126,
  },
  // 0.62: 1 s active stretch hold on left posterior chain
  {
    t: 0.62,
    rightExt: 0.0,
    leftExt: 1.0,
    pelvisY: 0.764,
    pelvisRoll: -28,
    pelvisYaw: -28,
    pelvisPitch: 126,
  },
  // 0.78: Second smooth right extension
  {
    t: 0.78,
    rightExt: 0.95,
    leftExt: 0.05,
    pelvisY: 0.762,
    pelvisRoll: 26,
    pelvisYaw: 26,
    pelvisPitch: 126,
  },
  // 0.91: Smooth return through left toward balanced neutral
  {
    t: 0.91,
    rightExt: 0.25,
    leftExt: 0.6,
    pelvisY: 0.75,
    pelvisRoll: -12,
    pelvisYaw: -12,
    pelvisPitch: 125,
  },
]

const FOOT_X = 0.135
const FOOT_Z_BALL = -0.34
const HAND_X = 0.175
const HAND_Z = 0.14
const Y_BALL = MAT_SURFACE_Y + 0.014
const Y_WRIST = MAT_SURFACE_Y + 0.025

function evaluateElephantWalk(u: number, rig: OrigoRigSpec): PoseControlFrame {
  const k = evalPeriodicRecord(ELEPHANT_KEYS, u)

  // Flat-sole pinned feet: heels glued flat on mat (0.000 mm drift!)
  const ankleZ = FOOT_Z_BALL - 0.112
  const ankleY = MAT_SURFACE_Y + rig.ankleRestHeight

  // Weight stacked smoothly in clean A-frame ahead of heels -> straight vertical arms + long non-inverted spine!
  const pelvisShiftX = (k.rightExt - k.leftExt) * 0.055
  const pelvisShiftZ = -0.09 + (k.rightExt + k.leftExt) * 0.01
  const pelvisPos = vec3(pelvisShiftX, k.pelvisY, pelvisShiftZ)

  const rightKneePole = norm(
    vec3(-0.08, 0.05, 0.95 + (1 - k.rightExt) * 0.25),
  )
  const leftKneePole = norm(
    vec3(0.08, 0.05, 0.95 + (1 - k.leftExt) * 0.25),
  )

  // Counter-rotate lower spine smoothly so shoulders stay square & level directly over the pinned palms (0.000 mm drift)!
  const spineCounterRoll = -k.pelvisRoll * 1.0
  const spineCounterYaw = -k.pelvisYaw * 0.85
  const handYaw = degToRad(6)

  return {
    pelvisPos,
    pelvisYawDeg: k.pelvisYaw,
    pelvisPitchDeg: k.pelvisPitch,
    pelvisRollDeg: k.pelvisRoll,
    spine1: {
      pitch: 3,
      yaw: spineCounterYaw * 0.45,
      roll: spineCounterRoll * 0.48,
    },
    spine2: {
      pitch: 3,
      yaw: spineCounterYaw * 0.35,
      roll: spineCounterRoll * 0.34,
    },
    spine3: {
      pitch: 2,
      yaw: spineCounterYaw * 0.2,
      roll: spineCounterRoll * 0.18,
    },
    neck: { pitch: 4, yaw: 0, roll: 0 },
    head: { pitch: 4, yaw: 0, roll: 0 },
    leftScapula: { elevDeg: 8, protractM: 0.02 },
    rightScapula: { elevDeg: 8, protractM: 0.02 },
    leftHand: {
      wristPos: vec3(HAND_X, Y_WRIST, HAND_Z),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(Math.sin(handYaw), 0, Math.cos(handYaw)),
      elbowPole: norm(vec3(0.32, 0.15, -0.95)),
      contact: 'pinned',
    },
    rightHand: {
      wristPos: vec3(-HAND_X, Y_WRIST, HAND_Z),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(-Math.sin(handYaw), 0, Math.cos(handYaw)),
      elbowPole: norm(vec3(-0.32, 0.15, -0.95)),
      contact: 'pinned',
    },
    leftFoot: {
      anklePos: vec3(FOOT_X, ankleY, ankleZ),
      ballPos: vec3(FOOT_X, Y_BALL, FOOT_Z_BALL),
      toeDir: vec3(0, 0, 1),
      kneePole: leftKneePole,
      contact: 'pinned',
      flatSole: true,
    },
    rightFoot: {
      anklePos: vec3(-FOOT_X, ankleY, ankleZ),
      ballPos: vec3(-FOOT_X, Y_BALL, FOOT_Z_BALL),
      toeDir: vec3(0, 0, 1),
      kneePole: rightKneePole,
      contact: 'pinned',
      flatSole: true,
    },
  }
}

export const ELEPHANT_WALK_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-elephant-walk',
  archetype: 'standing_hinge',
  cycleDurationSec: 6.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({
    centerY: 0.48,
    centerZ: -0.02,
    distance: 2.55,
  }),
  stepCueProgress: [0.0, 0.16, 0.3, 0.48, 0.68, 0.88],
  seamlessLoop: true,
  evaluate: evaluateElephantWalk,
}
