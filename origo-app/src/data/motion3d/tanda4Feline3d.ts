import {
  evalPeriodicRecord,
  lerp,
  norm,
  smoothstep,
  vec3,
} from '../../engine/biomechanics3d/math3d'
import { buildStandardCameraPresets } from '../../engine/biomechanics3d/skeleton'
import {
  MAT_SURFACE_Y,
  type ExerciseMotion3DSpec,
} from '../../engine/biomechanics3d/types'

const Y_WRIST = MAT_SURFACE_Y + 0.026
const Y_BALL = MAT_SURFACE_Y + 0.015
const Y_SHIN_ANKLE = MAT_SURFACE_Y + 0.048

// ============================================================================
// 1. feline-cat-cow-breath — Respiración Gato-Vaca Parasimpática [5 steps]
// Quadruped neutral -> slow nasal inhale Cow arch -> open chest -> slow exhale Cat dome -> relaxed hanging head!
// ============================================================================
interface CatCowKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvPitch: number
  readonly s1: number
  readonly s2: number
  readonly s3: number
  readonly nk: number
  readonly hd: number
  readonly scapElev: number
  readonly scapPro: number
}

const CAT_COW_KEYS: readonly CatCowKey[] = [
  // Neutral quadruped (shoulders over wrists, hips over knees)
  { t: 0.0, pelvY: 0.505, pelvPitch: 85, s1: 0, s2: 0, s3: 0, nk: -4, hd: -2, scapElev: -2, scapPro: 0.0 },
  // Begin inhale: anterior pelvic tilt (tailbone lifts -> pelvPitch > 90) + lumbar extension
  { t: 0.20, pelvY: 0.50, pelvPitch: 96, s1: -8, s2: -8, s3: -6, nk: -8, hd: -4, scapElev: -4, scapPro: -0.01 },
  // Peak Cow: anterior pelvic tilt, belly soft down, chest & gaze lift cleanly while shoulders stay at wrist reach!
  { t: 0.38, pelvY: 0.495, pelvPitch: 104, s1: -12, s2: -14, s3: -12, nk: -14, hd: -10, scapElev: -6, scapPro: -0.02 },
  // Exhale Cat: posterior pelvic tilt (tuck tailbone -> pelvPitch < 80) + sequential dorsal dome pushing ground apart!
  { t: 0.66, pelvY: 0.51, pelvPitch: 74, s1: 12, s2: 16, s3: 14, nk: 14, hd: 10, scapElev: 2, scapPro: 0.035 },
  // End exhale: head drops softly gazing toward navel before chaining smoothly
  { t: 0.84, pelvY: 0.508, pelvPitch: 76, s1: 10, s2: 14, s3: 12, nk: 16, hd: 14, scapElev: 2, scapPro: 0.03 },
]

export const FELINE_CAT_COW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-cat-cow-breath',
  archetype: 'sagittal_wave',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.42, centerZ: -0.05, distance: 2.65 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(CAT_COW_KEYS, u)
    const kneeZ = -0.28
    const pelvZ = kneeZ + 0.068
    const ankZ = kneeZ - 0.446
    const handZ = 0.29
    const handX = 0.19
    const kneeX = 0.14

    const mkKneelFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * kneeX, Y_SHIN_ANKLE, ankZ),
      ballPos: vec3(sign * kneeX, Y_BALL, ankZ - 0.115),
      toeDir: vec3(0, -0.1, -1),
      kneePole: norm(vec3(sign * 0.04, -0.45, 0.89)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: k.s1, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.nk, yaw: 0, roll: 0 },
      head: { pitch: k.hd, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: k.scapElev, protractM: k.scapPro },
      rightScapula: { elevDeg: k.scapElev, protractM: k.scapPro },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.30, 0.06, -0.95)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.30, 0.06, -0.95)),
        contact: 'pinned',
      },
      leftFoot: mkKneelFoot(1),
      rightFoot: mkKneelFoot(-1),
    }
  },
}

// ============================================================================
// 2. feline-knight-psoas-lunge — Apertura del Psoas en Caballero [6 steps]
// Half-kneeling parallel rails -> glute squeeze/posterior tilt -> shift hip block forward -> reach same-side arm up -> breathe -> switch sides!
// ============================================================================
export const FELINE_KNIGHT_PSOAS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-knight-psoas-lunge',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.80, centerZ: 0.02, distance: 3.65 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.50, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.72: Right knee down, Left foot forward. 0.72..0.94: symmetrical Left knee down, Right foot forward!
    const rawSwap = smoothstep(0.70, 0.80, u) * (1 - smoothstep(0.92, 0.99, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const advanceR = smoothstep(0.22, 0.34, u) * (1 - smoothstep(0.66, 0.74, u))
    const armUpR = smoothstep(0.38, 0.50, u) * (1 - smoothstep(0.64, 0.72, u))
    const advanceL = smoothstep(0.79, 0.85, u) * (1 - smoothstep(0.91, 0.96, u))
    const armUpL = smoothstep(0.82, 0.87, u) * (1 - smoothstep(0.90, 0.95, u))

    const advance = Math.max(advanceR, advanceL)
    const pelvPitch = lerp(2, -4, smoothstep(0.10, 0.20, u) * (1 - smoothstep(0.68, 0.75, u)) + advanceL * 0.8)
    const pelvY = lerp(0.55, 0.52, advance)
    const pelvZ = lerp(-0.10, 0.06, advance)
    const sideBend = lerp(0, 8, armUpR) - lerp(0, 8, armUpL)

    const railX = 0.14
    const frontFootZ = 0.34
    const rearKneeZ = -0.18
    const rearAnkZ = rearKneeZ - 0.445
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    const mkLeg = (sign: 1 | -1, isRearBlend: number) => {
      const ankY = lerp(flatAnkY, Y_SHIN_ANKLE, isRearBlend)
      const ankZ = lerp(frontFootZ - 0.10, rearAnkZ, isRearBlend)
      const ballZ = lerp(frontFootZ, rearAnkZ - 0.115, isRearBlend)
      const lift = Math.sin(swap * Math.PI) * 0.08 * (sign > 0 ? 1 : 0.8)
      const pinned = swap === 0 || swap === 1
      return {
        anklePos: vec3(sign * railX, ankY + lift, ankZ),
        ballPos: vec3(sign * railX, Y_BALL + lift, ballZ),
        toeDir: vec3(0, 0, isRearBlend > 0.5 ? -1 : 1),
        kneePole: norm(vec3(sign * 0.08, lerp(0.18, -0.35, isRearBlend), 0.93)),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: isRearBlend < 0.5 && pinned,
      }
    }

    // Arms: resting calmly by sides/hips, then sweeping forward-and-up along a clean straight-arm arc overhead!
    const mkArm = (sign: 1 | -1, reachUp: number) => {
      const restPos = vec3(sign * 0.24, pelvY + 0.04, pelvZ + 0.04)
      const highPos = vec3(sign * 0.12 - sign * 0.04 * reachUp, pelvY + 0.96, pelvZ + 0.06)
      const forwardArc = Math.sin(reachUp * Math.PI) * 0.38
      return {
        wristPos: vec3(
          lerp(restPos.x, highPos.x, reachUp),
          lerp(restPos.y, highPos.y, reachUp),
          lerp(restPos.z, highPos.z, reachUp) + forwardArc,
        ),
        palmNormal: vec3(-sign, 0, 0),
        fingerDir: norm(vec3(0, lerp(-0.6, 1.0, reachUp), 0.2)),
        elbowPole: norm(vec3(sign * 0.65, -0.35, -0.67)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -2 * advance, yaw: 0, roll: sideBend * 0.25 },
      spine2: { pitch: -3 * advance, yaw: 0, roll: sideBend * 0.40 },
      spine3: { pitch: -3 * advance, yaw: 0, roll: sideBend * 0.35 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 14, armUpL), protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, 14, armUpR), protractM: 0 },
      leftHand: mkArm(1, armUpL),
      rightHand: mkArm(-1, armUpR),
      leftFoot: mkLeg(1, swap),
      rightFoot: mkLeg(-1, 1 - swap),
    }
  },
}

// ============================================================================
// 3. feline-crossed-posterior-fold — Flexión Posterior con Piernas Cruzadas [6 steps]
// Standing with Right foot crossed behind Left -> inhale tall hinge -> deep relaxed fold -> breathe -> slow unroll -> cross Left behind Right & fold!
// ============================================================================
export const FELINE_CROSSED_FOLD_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-crossed-posterior-fold',
  archetype: 'deep_squat',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.0, distance: 3.85 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.48, 0.64, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Fold 1 (R behind L): 0.00..0.68. Swap at 0.68..0.76. Fold 2 (L behind R): 0.76..0.98
    const fold1 = smoothstep(0.10, 0.34, u) * (1 - smoothstep(0.52, 0.68, u))
    const rawSwap = smoothstep(0.68, 0.76, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const fold2 = smoothstep(0.77, 0.85, u) * (1 - smoothstep(0.91, 0.96, u))
    const fold = Math.max(fold1, fold2)
    const breathe = Math.sin(u * Math.PI * 10) * 0.015 * fold

    const pelvY = lerp(1.015, 0.86, fold) - breathe
    const pelvZ = lerp(-0.04, -0.14, fold)
    const pelvPitch = lerp(2, 98, fold)
    const curl = fold * 9

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const stepLift = Math.sin(swap * Math.PI) * 0.07
    const pinned = swap === 0 || swap === 1

    // Clean front/back crossing separated by 20 cm in Z so shins never clip!
    const lAnkX = lerp(-0.06, 0.06, swap)
    const lAnkZ = lerp(0.08, -0.12, swap)
    const rAnkX = lerp(0.06, -0.06, swap)
    const rAnkZ = lerp(-0.12, 0.08, swap)

    const mkCrossFoot = (ax: number, az: number, isFront: boolean) => ({
      anklePos: vec3(ax, flatAnkY + stepLift, az),
      ballPos: vec3(ax, Y_BALL + stepLift, az + 0.11),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(isFront ? -0.04 : 0.04, 0.04, 0.99)),
      contact: pinned ? ('pinned' as const) : ('free' as const),
      flatSole: pinned,
    })

    // Arms hang effortlessly with gravity toward shins/ankles (realistic even without touching the floor!)
    const handY = lerp(0.86, 0.36 - breathe, fold)
    const handZ = lerp(-0.02, 0.18, fold)
    const handX = lerp(0.22, 0.14, fold)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: curl * 0.7, yaw: 0, roll: 0 },
      spine2: { pitch: curl * 1.1, yaw: 0, roll: 0 },
      spine3: { pitch: curl * 1.1, yaw: 0, roll: 0 },
      neck: { pitch: curl * 0.9, yaw: 0, roll: 0 },
      head: { pitch: curl * 0.7, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 * fold },
      rightScapula: { elevDeg: -4, protractM: 0.02 * fold },
      leftHand: {
        wristPos: vec3(handX, handY, handZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(0.45, 0.10, -0.88)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, handY, handZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(-0.45, 0.10, -0.88)),
        contact: 'free',
      },
      leftFoot: mkCrossFoot(lAnkX, lAnkZ, swap < 0.5),
      rightFoot: mkCrossFoot(rAnkX, rAnkZ, swap >= 0.5),
    }
  },
}

// ============================================================================
// 4. feline-active-child-pose — Postura del Niño con Respiración Dorsal [5 steps]
// Kneeling toes together -> settle hips toward heels -> walk fingers long forward -> forehead lowers -> slow 4:8 dorsal breathing -> walk back!
// ============================================================================
interface ChildKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly s1: number
  readonly s2: number
  readonly s3: number
  readonly nk: number
  readonly hd: number
  readonly handZ: number
}

const CHILD_KEYS: readonly ChildKey[] = [
  // Seated back near heels with palms firmly grounded on mat (0.0 mm hover!)
  { t: 0.0, pelvY: 0.345, pelvZ: -0.42, pelvPitch: 58, s1: 6, s2: 8, s3: 6, nk: 4, hd: 4, handZ: 0.08 },
  // Walk fingertips far forward, stretching lats & flanks (0.0 mm reach error!)
  { t: 0.22, pelvY: 0.30, pelvZ: -0.46, pelvPitch: 85, s1: 4, s2: 4, s3: 2, nk: 2, hd: 2, handZ: 0.38 },
  // Full active child pose: forehead softly hovering/resting ON TOP of mat, shoulders away from ears!
  { t: 0.44, pelvY: 0.295, pelvZ: -0.47, pelvPitch: 89, s1: 4, s2: 4, s3: 2, nk: 2, hd: 2, handZ: 0.41 },
  // Inhale dorsal rib expansion (gentle rise in upper/mid back)
  { t: 0.62, pelvY: 0.31, pelvZ: -0.46, pelvPitch: 86, s1: 8, s2: 10, s3: 6, nk: 2, hd: 2, handZ: 0.41 },
  // Long 8 s exhale melting softly into mat
  { t: 0.76, pelvY: 0.29, pelvZ: -0.47, pelvPitch: 90, s1: 3, s2: 3, s3: 2, nk: 2, hd: 2, handZ: 0.41 },
  // Walk hands smoothly back toward knees & sit tall
  { t: 0.90, pelvY: 0.345, pelvZ: -0.42, pelvPitch: 58, s1: 6, s2: 8, s3: 6, nk: 4, hd: 4, handZ: 0.08 },
]

export const FELINE_CHILD_POSE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-active-child-pose',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.30, centerZ: -0.02, distance: 2.65 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.64, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(CHILD_KEYS, u)
    const ankZ = -0.60
    const handX = 0.20

    const mkChildLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.08, Y_SHIN_ANKLE + 0.015, ankZ),
      ballPos: vec3(sign * 0.06, Y_BALL, ankZ - 0.11),
      toeDir: vec3(0, -0.1, -1),
      kneePole: norm(vec3(sign * 0.44, -0.02, 0.90)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: k.s1, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.nk, yaw: 0, roll: 0 },
      head: { pitch: k.hd, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: 4, protractM: 0.02 },
      rightScapula: { elevDeg: 4, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, k.handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, -0.20, -0.87)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, k.handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, -0.20, -0.87)),
        contact: 'free',
      },
      leftFoot: mkChildLeg(1),
      rightFoot: mkChildLeg(-1),
    }
  },
}

// ============================================================================
// 5. feline-active-pigeon — Paloma Activa con Presión de Espinilla [6 steps]
// Right shin forward diagonal, Left leg long back -> square hips upright -> active PNF shin press -> exhale walk hands forward/fold -> breathe -> switch Left pigeon!
// ============================================================================
export const FELINE_ACTIVE_PIGEON_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-active-pigeon',
  archetype: 'rotational_crawl',
  cycleDurationSec: 10.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.36, centerZ: -0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.52, 0.68, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    // 0.00..0.72: Right shin forward. 0.72..0.98: Left shin forward!
    const rawSwap = smoothstep(0.70, 0.80, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const pressPulse = smoothstep(0.14, 0.20, u) * (1 - smoothstep(0.24, 0.30, u))
    const fold1 = smoothstep(0.30, 0.42, u) * (1 - smoothstep(0.58, 0.68, u))
    const fold2 = smoothstep(0.82, 0.88, u) * (1 - smoothstep(0.92, 0.96, u))
    const fold = Math.max(fold1, fold2)
    const transLift = Math.sin(swap * Math.PI) * 0.14
    const pinned = swap === 0 || swap === 1

    const pelvY = lerp(0.24, 0.23, fold) + pressPulse * 0.02 + transLift * 1.25
    const pelvZ = -0.06 + transLift * 0.14
    const pelvPitch = lerp(34, 82, fold) - pressPulse * 2 + transLift * 240

    // Right leg (front when swap=0, rear extended when swap=1)
    const mkPigeonLeg = (sign: 1 | -1, isRear: number) => {
      // Front diagonal shin: knee out to side, ankle inward forward; rear leg extended long & flat ON TOP of mat!
      const frontAnk = vec3(-sign * 0.04, Y_SHIN_ANKLE + 0.015 + transLift * 0.65, 0.22)
      const rearAnk = vec3(sign * 0.10, Y_SHIN_ANKLE + 0.015 + transLift * 0.55, pelvZ - 0.88)
      const ax = lerp(frontAnk.x, rearAnk.x, isRear)
      const ay = lerp(frontAnk.y, rearAnk.y, isRear)
      const az = lerp(frontAnk.z, rearAnk.z, isRear)
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax, Y_BALL + transLift * 0.50, az + lerp(0.08, -0.12, isRear)),
        toeDir: vec3(0, 0, isRear > 0.5 ? -1 : 1),
        kneePole: norm(vec3(sign * lerp(0.92, 0.06, isRear), lerp(0.14, 0.28, isRear) + transLift * 1.5, lerp(0.38, 0.96, isRear))),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: false,
      }
    }

    const handZ = lerp(0.18, 0.50, fold) + transLift * 0.65
    const handX = lerp(0.23, 0.19, fold)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: lerp(-4, 4, fold), yaw: 0, roll: 0 },
      spine2: { pitch: lerp(-5, 4, fold), yaw: 0, roll: 0 },
      spine3: { pitch: lerp(-4, 4, fold), yaw: 0, roll: 0 },
      neck: { pitch: lerp(-4, 6, fold), yaw: 0, roll: 0 },
      head: { pitch: lerp(-2, 6, fold), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -5, protractM: 0.01 * fold },
      rightScapula: { elevDeg: -5, protractM: 0.01 * fold },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, lerp(0.14, 0.04, fold), -0.88)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, lerp(0.14, 0.04, fold), -0.88)),
        contact: 'free',
      },
      rightFoot: mkPigeonLeg(-1, swap),
      leftFoot: mkPigeonLeg(1, 1 - swap),
    }
  },
}

// ============================================================================
// 6. feline-dynamic-frog — Rana Dinámica (Movilidad de Aductores) [5 steps]
// Wide knees on mat, ankles directly behind knees at 90°, forearms resting on mat -> slow breath rock back -> 2s hold -> rock forward!
// ============================================================================
interface FrogKey {
  readonly t: number
  readonly pelvZ: number
  readonly pelvY: number
}

const FROG_KEYS: readonly FrogKey[] = [
  { t: 0.0, pelvZ: -0.18, pelvY: 0.28 },
  { t: 0.24, pelvZ: -0.34, pelvY: 0.25 },
  { t: 0.44, pelvZ: -0.34, pelvY: 0.25 },
  { t: 0.66, pelvZ: -0.14, pelvY: 0.29 },
  { t: 0.84, pelvZ: -0.31, pelvY: 0.26 },
]

export const FELINE_DYNAMIC_FROG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-dynamic-frog',
  archetype: 'rotational_crawl',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.30, centerZ: -0.05, distance: 2.75 }),
  stepCueProgress: [0.02, 0.24, 0.44, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(FROG_KEYS, u)
    const ankX = 0.42
    const ankZ = -0.62

    const mkFrogLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * ankX, Y_SHIN_ANKLE + 0.01, ankZ),
      ballPos: vec3(sign * (ankX + 0.09), Y_BALL, ankZ),
      toeDir: vec3(sign, 0, 0),
      kneePole: norm(vec3(sign * 0.94, -0.18, 0.28)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    // Forearms planted solidly parallel on mat!
    const handX = 0.16
    const handZ = 0.46
    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 91,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -4, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.24, -0.82, -0.52)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.24, -0.82, -0.52)),
        contact: 'pinned',
      },
      leftFoot: mkFrogLeg(1),
      rightFoot: mkFrogLeg(-1),
    }
  },
}

// ============================================================================
// 7. feline-couch-psoas-opener — Estiramiento Sofá (Psoas y Recto Femoral) [6 steps]
// Rear instep flush against vertical bench face (z=-0.57, h=0.456), front foot flat 90° -> posterior pelvic tilt -> rise upright -> reach overhead + slight side-bend -> breathe -> switch!
// ============================================================================
export const FELINE_COUCH_PSOAS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-couch-psoas-opener',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.78, centerZ: -0.22, distance: 3.70 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.76: Right rear knee near bench (z=-0.42), Left foot flat front (z=+0.18). 0.76..0.98: swap!
    const rawSwap = smoothstep(0.75, 0.83, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const rise1 = smoothstep(0.22, 0.38, u) * (1 - smoothstep(0.70, 0.77, u))
    const arm1 = smoothstep(0.42, 0.54, u) * (1 - smoothstep(0.68, 0.75, u))
    const rise2 = smoothstep(0.83, 0.89, u) * (1 - smoothstep(0.93, 0.97, u))
    const rise = Math.max(rise1, rise2)

    const pelvPitch = lerp(34, -4, rise) + Math.sin(swap * Math.PI) * 38
    const pelvY = lerp(0.49, 0.52, rise) - Math.sin(swap * Math.PI) * 0.04
    const pelvZ = lerp(-0.24, -0.18, rise) + Math.sin(swap * Math.PI) * 0.24
    const sideBend = lerp(0, 8, arm1)

    const railX = 0.14
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const swapWave = Math.sin(swap * Math.PI)
    const pinned = swap === 0 || swap === 1

    const mkCouchLeg = (sign: 1 | -1, isRear: number) => {
      // Rear instep propped vertically up against front face of bench (z=-0.54, y=0.44); during swap athlete leans onto grounded palms & glides smoothly low over mat!
      const frontAnk = vec3(sign * railX, flatAnkY, 0.12)
      const rearAnk = vec3(sign * railX, 0.44, -0.54)
      const ax = lerp(frontAnk.x, rearAnk.x, isRear)
      const ay = lerp(lerp(frontAnk.y, rearAnk.y, isRear), flatAnkY + 0.04, swapWave)
      const az = lerp(frontAnk.z, rearAnk.z, isRear) + swapWave * 0.14
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax, lerp(lerp(Y_BALL, 0.52, isRear), Y_BALL + 0.02, swapWave), az + lerp(0.11, -0.04, isRear)),
        toeDir: norm(vec3(0, lerp(0, 0.9, isRear * (1 - swapWave)), lerp(1, -0.4, isRear * (1 - swapWave)))),
        kneePole: norm(vec3(sign * 0.06, lerp(0.22, -0.65, isRear * (1 - swapWave)), lerp(0.97, 0.72, isRear * (1 - swapWave)))),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: isRear < 0.5 && pinned,
      }
    }

    // Hands start calmly resting on front thigh/knee (0 mm error), Right arm reaches tall overhead, and palms plant solidly on mat during the knee swap!
    const lowHand = (sign: 1 | -1) => vec3(sign * 0.16, 0.48, 0.10)
    const thighHand = (sign: 1 | -1) => vec3(sign * 0.16, 0.55, 0.06)
    const matSwapHand = (sign: 1 | -1) => vec3(sign * 0.22, Y_WRIST, 0.36)
    const highHandR = vec3(-0.04, pelvY + 0.95, pelvZ - 0.02)

    const lBase = vec3(
      lerp(lowHand(1).x, thighHand(1).x, rise),
      lerp(lowHand(1).y, thighHand(1).y, rise),
      lerp(lowHand(1).z, thighHand(1).z, rise),
    )
    const lPos = vec3(
      lerp(lBase.x, matSwapHand(1).x, swapWave),
      lerp(lBase.y, matSwapHand(1).y, swapWave),
      lerp(lBase.z, matSwapHand(1).z, swapWave),
    )
    const rMid = vec3(
      lerp(lowHand(-1).x, thighHand(-1).x, rise),
      lerp(lowHand(-1).y, thighHand(-1).y, rise),
      lerp(lowHand(-1).z, thighHand(-1).z, rise),
    )
    const rBase = vec3(
      lerp(rMid.x, highHandR.x, arm1),
      lerp(rMid.y, highHandR.y, arm1),
      lerp(rMid.z, highHandR.z, arm1),
    )
    const rPos = vec3(
      lerp(rBase.x, matSwapHand(-1).x, swapWave),
      lerp(rBase.y, matSwapHand(-1).y, swapWave),
      lerp(rBase.z, matSwapHand(-1).z, swapWave),
    )

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -2 * rise, yaw: 0, roll: sideBend * 0.25 },
      spine2: { pitch: -3 * rise, yaw: 0, roll: sideBend * 0.40 },
      spine3: { pitch: -3 * rise, yaw: 0, roll: sideBend * 0.35 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, 14, arm1), protractM: 0 },
      leftHand: {
        wristPos: lPos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.68, -0.20, -0.70)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rPos,
        palmNormal: vec3(1, 0, 0),
        fingerDir: norm(vec3(0, lerp(-0.3, 1.0, arm1), 0.2)),
        elbowPole: norm(vec3(-0.68, -0.25, -0.68)),
        contact: 'free',
      },
      leftFoot: mkCouchLeg(1, swap),
      rightFoot: mkCouchLeg(-1, 1 - swap),
    }
  },
}

// ============================================================================
// 8. feline-open-book-spiral — Apertura Torácica en Espiral (Libro Abierto) [6 steps]
// Side-lying on Left side (spin=-90°), knees stacked 90/90 toward -X -> Right arm sweeps up in wide rainbow arc -> thoracic spiral opens chest toward sky/far side -> breathe -> close -> repeat!
// ============================================================================
export const FELINE_OPEN_BOOK_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-open-book-spiral',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.36, centerZ: 0.04, distance: 2.85 }),
  stepCueProgress: [0.02, 0.18, 0.38, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    // Two smooth open-book arcs per loop (first long hold, second fluent flow!)
    const open1 = smoothstep(0.10, 0.42, u) * (1 - smoothstep(0.58, 0.74, u))
    const open2 = smoothstep(0.78, 0.88, u) * (1 - smoothstep(0.92, 0.99, u))
    const open = Math.max(open1, open2)

    const pelvY = 0.21
    const pelvZ = -0.10
    // Spin = -90° around local +Y (+Z world): Left side rests on mat (-Y), chest & knees face -X (toward camera!).
    // Thoracic yaw NEGATIVE rotates upper chest from -X up toward +Y (sky) and over to +X!
    const twistDeg = -open * 88

    // Stacked TRUE 90/90 fetal legs pulled crisply forward toward -X/+Z (90° hip flexion, 90° knee flexion!)
    const lFoot = {
      anklePos: vec3(-0.26, 0.085, -0.44),
      ballPos: vec3(-0.36, 0.085, -0.44),
      toeDir: vec3(-1, 0, 0),
      kneePole: norm(vec3(-0.76, 0.04, 0.65)),
      contact: 'pinned' as const,
      flatSole: false,
    }
    const rFoot = {
      anklePos: vec3(-0.26, 0.21, -0.44),
      ballPos: vec3(-0.36, 0.21, -0.44),
      toeDir: vec3(-1, 0, 0),
      kneePole: norm(vec3(-0.76, 0.10, 0.65)),
      contact: 'pinned' as const,
      flatSole: false,
    }

    // Bottom (Left) hand stays long along mat in front of chest (-X)
    const leftHand = {
      wristPos: vec3(-0.46, Y_WRIST + 0.04, 0.36),
      palmNormal: vec3(0, 1, 0),
      fingerDir: vec3(-1, 0, 0),
      elbowPole: norm(vec3(-0.25, -0.20, -0.94)),
      contact: 'pinned' as const,
    }

    // Top (Right) hand starts stacked directly over Left palm (-0.46, 0.14) and sweeps grand 170° rainbow arc over sky to far floor (+0.46, 0.14)!
    const arcAng = lerp(Math.PI * 0.96, Math.PI * 0.06, open)
    const armRad = 0.46
    const rWristX = Math.cos(arcAng) * armRad
    const rWristY = 0.14 + Math.sin(arcAng) * armRad
    const rightHand = {
      wristPos: vec3(rWristX, rWristY, 0.36),
      palmNormal: norm(vec3(-Math.cos(arcAng), -Math.sin(arcAng), 0)),
      fingerDir: norm(vec3(Math.cos(arcAng), Math.sin(arcAng), 0)),
      elbowPole: norm(vec3(0, 0.35, -0.94)),
      contact: 'free' as const,
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: -90,
      spine1: { pitch: 0, yaw: twistDeg * 0.15, roll: 0 },
      spine2: { pitch: 0, yaw: twistDeg * 0.45, roll: 0 },
      spine3: { pitch: 0, yaw: twistDeg * 0.40, roll: 0 },
      neck: { pitch: 0, yaw: twistDeg * 0.35, roll: 0 },
      head: { pitch: 0, yaw: twistDeg * 0.25, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: lerp(0.02, -0.02, open) },
      leftHand,
      rightHand,
      leftFoot: lFoot,
      rightFoot: rFoot,
    }
  },
}

// ============================================================================
// 9. feline-puppy-pose — Estiramiento del Cachorro (Dorsales y Hombros) [5 steps]
// Hips stacked vertically directly over knees -> walk hands far forward -> melt sternum & axillae down toward mat -> breathe -> walk back!
// ============================================================================
interface PuppyKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvPitch: number
  readonly s1: number
  readonly s2: number
  readonly s3: number
  readonly nk: number
  readonly handZ: number
}

const PUPPY_KEYS: readonly PuppyKey[] = [
  // Quadruped setup (hands flush under shoulders!)
  { t: 0.0, pelvY: 0.505, pelvPitch: 84, s1: 0, s2: 0, s3: 0, nk: -4, handZ: 0.23 },
  // Walk hands smoothly forward while hips stay vertically stacked above knees, melting sternum toward mat!
  { t: 0.22, pelvY: 0.495, pelvPitch: 102, s1: -3, s2: -5, s3: -5, nk: -4, handZ: 0.41 },
  // Deep Puppy Pose: hips high over knees, chest & axillae melted low, straight active arms 100% flush on mat!
  { t: 0.46, pelvY: 0.485, pelvPitch: 108, s1: -4, s2: -6, s3: -6, nk: -6, handZ: 0.45 },
  // Calm breathing wave in deep puppy hold
  { t: 0.70, pelvY: 0.49, pelvPitch: 106, s1: -3, s2: -5, s3: -5, nk: -6, handZ: 0.45 },
  // Push gently through palms & walk back to quadruped
  { t: 0.88, pelvY: 0.505, pelvPitch: 86, s1: 6, s2: 8, s3: 6, nk: 4, handZ: 0.25 },
]

export const FELINE_PUPPY_POSE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-puppy-pose',
  archetype: 'sagittal_wave',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.40, centerZ: -0.02, distance: 2.75 }),
  stepCueProgress: [0.02, 0.22, 0.46, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(PUPPY_KEYS, u)
    const kneeZ = -0.34
    const pelvZ = kneeZ + 0.068
    const ankZ = kneeZ - 0.446
    const handX = 0.21
    const kneeX = 0.14

    const mkKneelFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * kneeX, Y_SHIN_ANKLE, ankZ),
      ballPos: vec3(sign * kneeX, Y_BALL, ankZ - 0.115),
      toeDir: vec3(0, -0.1, -1),
      kneePole: norm(vec3(sign * 0.04, -0.45, 0.89)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: k.s1, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.nk, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: 6, protractM: 0.01 },
      rightScapula: { elevDeg: 6, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, k.handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.32, -0.10, -0.94)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, k.handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.32, -0.10, -0.94)),
        contact: 'free',
      },
      leftFoot: mkKneelFoot(1),
      rightFoot: mkKneelFoot(-1),
    }
  },
}

// ============================================================================
// 10. feline-thread-the-needle — Enhebrar la Aguja (Torsión Dorsal) [6 steps]
// Quadruped -> open Right arm to sky -> thread Right arm under chest to +X -> lower Right shoulder/temple near mat while Left hand presses/reaches -> breathe -> unwind & mirror Left side!
// ============================================================================
export const FELINE_THREAD_NEEDLE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-thread-the-needle',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.48, centerZ: -0.02, distance: 2.95 }),
  stepCueProgress: [0.08, 0.22, 0.36, 0.52, 0.71, 0.86],
  seamlessLoop: true,
  evaluate(u) {
    // Phase A (Right arm): 0.00..0.16 open sky, 0.16..0.58 thread under to +X, 0.58..0.66 return quadruped
    // Phase B (Left arm):  0.66..0.76 open sky, 0.76..0.94 thread under to -X, 0.94..1.00 return quadruped
    const openR = smoothstep(0.01, 0.07, u) * (1 - smoothstep(0.11, 0.19, u))
    const threadR = smoothstep(0.18, 0.34, u) * (1 - smoothstep(0.56, 0.65, u))
    const reachL = smoothstep(0.42, 0.52, u) * (1 - smoothstep(0.56, 0.64, u))

    const openL = smoothstep(0.66, 0.71, u) * (1 - smoothstep(0.74, 0.80, u))
    const threadL = smoothstep(0.79, 0.86, u) * (1 - smoothstep(0.93, 0.99, u))

    const thread = Math.max(threadR, threadL)
    const kneeZ = -0.28
    const pelvZ = kneeZ + 0.068
    const ankZ = kneeZ - 0.446
    const kneeX = 0.15

    const pelvY = 0.505
    const pelvPitch = lerp(84, 118, thread)
    // Thoracic twist: openR rotates chest RIGHT (-yaw), threadR twists chest LEFT (+yaw)!
    const twistDeg = -openR * 52 + threadR * 58 + openL * 52 - threadL * 58

    const mkKneelFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * kneeX, Y_SHIN_ANKLE, ankZ),
      ballPos: vec3(sign * kneeX, Y_BALL, ankZ - 0.115),
      toeDir: vec3(0, -0.1, -1),
      kneePole: norm(vec3(sign * 0.04, -0.45, 0.89)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    // Right hand: quadruped (-0.19, Y_WRIST, 0.28) -> open sky (-0.48, 0.94, 0.24) -> threaded cleanly across mat (+0.38, Y_WRIST+0.02, 0.28)
    let rPos = vec3(-0.19, Y_WRIST, 0.28)
    if (openR > 0.001) {
      rPos = vec3(lerp(-0.19, -0.48, openR), lerp(Y_WRIST, 0.94, openR), lerp(0.28, 0.22, openR))
    } else if (threadR > 0.001) {
      rPos = vec3(lerp(-0.19, 0.38, threadR), Y_WRIST + 0.02, 0.28)
    }

    // Left hand: quadruped (+0.19, Y_WRIST, 0.28) -> reaches forward overhead on mat during deep R thread -> opens sky -> threads to -X!
    let lPos = vec3(0.19, Y_WRIST, lerp(0.28, 0.54, reachL))
    if (openL > 0.001) {
      lPos = vec3(lerp(0.19, 0.48, openL), lerp(Y_WRIST, 0.94, openL), lerp(0.28, 0.22, openL))
    } else if (threadL > 0.001) {
      lPos = vec3(lerp(0.19, -0.38, threadL), Y_WRIST + 0.02, 0.28)
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: twistDeg * 0.20, roll: 0 },
      spine2: { pitch: 0, yaw: twistDeg * 0.42, roll: 0 },
      spine3: { pitch: 0, yaw: twistDeg * 0.38, roll: 0 },
      neck: { pitch: -4, yaw: twistDeg * 0.30, roll: 0 },
      head: { pitch: 0, yaw: twistDeg * 0.20, roll: 0 },
      leftScapula: { elevDeg: -3, protractM: 0.01 },
      rightScapula: { elevDeg: -3, protractM: 0.01 },
      leftHand: {
        wristPos: lPos,
        palmNormal: vec3(0, threadL > 0.4 ? 1 : -1, 0),
        fingerDir: norm(vec3(threadL > 0.4 ? -1 : 0, 0, threadL > 0.4 ? 0 : 1)),
        elbowPole: norm(vec3(0.55, 0.22, -0.80)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rPos,
        palmNormal: vec3(0, threadR > 0.4 ? 1 : -1, 0),
        fingerDir: norm(vec3(threadR > 0.4 ? 1 : 0, 0, threadR > 0.4 ? 0 : 1)),
        elbowPole: norm(vec3(-0.55, 0.22, -0.80)),
        contact: 'free',
      },
      leftFoot: mkKneelFoot(1),
      rightFoot: mkKneelFoot(-1),
    }
  },
}

// ============================================================================
// 11. feline-hero-seiza — Posición del Héroe / Seiza (Empeines y Rodillas) [6 steps]
// Upright Seiza sit on heels -> axial breath -> gentle hands-behind chest/quad opener -> tuck toes plantar stretch -> lean forward & alternate leg extend unload!
// ============================================================================
export const FELINE_HERO_SEIZA_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-hero-seiza',
  archetype: 'deep_squat',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: -0.04, distance: 3.10 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.74, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    const leanBack = smoothstep(0.26, 0.36, u) * (1 - smoothstep(0.42, 0.50, u))
    const rawToe = smoothstep(0.50, 0.58, u) * (1 - smoothstep(0.66, 0.72, u))
    const toeTuck = rawToe < 0.002 ? 0 : rawToe > 0.998 ? 1 : rawToe
    const unload = smoothstep(0.70, 0.78, u) * (1 - smoothstep(0.92, 0.99, u))
    const rawExtR = smoothstep(0.74, 0.79, u) * (1 - smoothstep(0.81, 0.84, u))
    const rawExtL = smoothstep(0.84, 0.88, u) * (1 - smoothstep(0.89, 0.92, u))
    const extR = rawExtR < 0.002 ? 0 : rawExtR
    const extL = rawExtL < 0.002 ? 0 : rawExtL

    const pelvY = lerp(0.36, 0.41, toeTuck) + unload * 0.14
    const pelvZ = lerp(-0.20, -0.24, leanBack) + unload * 0.14
    const pelvPitch = lerp(2, -16, leanBack) + unload * 78

    const kneeX = 0.12
    const seizaAnkZ = -0.30
    const mkSeizaLeg = (sign: 1 | -1, extAmt: number) => {
      const ankY = lerp(lerp(Y_SHIN_ANKLE + 0.015, 0.11, toeTuck), 0.14, extAmt)
      const ankZ = lerp(seizaAnkZ, -0.88, extAmt)
      const pinned = extAmt === 0 && (toeTuck === 0 || toeTuck === 1)
      return {
        anklePos: vec3(sign * kneeX, ankY, ankZ),
        ballPos: vec3(sign * kneeX, Y_BALL, ankZ - lerp(0.11, -0.05, toeTuck)),
        toeDir: vec3(0, 0, toeTuck > 0.5 ? 1 : -1),
        kneePole: norm(vec3(sign * 0.06, 0.06, 0.99)),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: false,
      }
    }

    // Hands: rest on thighs -> reach behind on mat (leanBack) -> rest on thighs (toeTuck) -> plant forward on mat (unload)
    let handY = 0.36
    let handZ = 0.06
    let handX = 0.16
    if (leanBack > 0.01) {
      handY = lerp(0.36, Y_WRIST, leanBack)
      handZ = lerp(0.06, -0.36, leanBack)
      handX = lerp(0.16, 0.22, leanBack)
    } else if (unload > 0.01) {
      handY = lerp(0.36, Y_WRIST, unload)
      handZ = lerp(0.06, 0.36, unload)
      handX = lerp(0.16, 0.19, unload)
    } else if (toeTuck > 0.01) {
      handY = lerp(0.36, 0.42, toeTuck)
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -6 * leanBack, yaw: 0, roll: 0 },
      spine2: { pitch: -10 * leanBack, yaw: 0, roll: 0 },
      spine3: { pitch: -8 * leanBack, yaw: 0, roll: 0 },
      neck: { pitch: -4 * leanBack, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, leanBack > 0.5 ? -1 : 1),
        elbowPole: norm(vec3(0.42, 0.05, -0.90)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, leanBack > 0.5 ? -1 : 1),
        elbowPole: norm(vec3(-0.42, 0.05, -0.90)),
        contact: 'free',
      },
      leftFoot: mkSeizaLeg(1, extL),
      rightFoot: mkSeizaLeg(-1, extR),
    }
  },
}

// ============================================================================
// 12. exp-feline-constructive-rest — Posición de Descanso Constructivo (Psoas) [5 steps]
// Supine knees tented together, feet wider than hips, hands light on lower ribs, elbows resting on mat, slow diaphragmatic 4:8 breathing wave!
// ============================================================================
export const EXP_FELINE_CONSTRUCTIVE_REST_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-constructive-rest',
  archetype: 'sagittal_wave',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.28, centerZ: -0.05, distance: 2.65 }),
  stepCueProgress: [0.02, 0.22, 0.42, 0.64, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Two slow deep diaphragmatic breathing waves per loop (gentle 4s inhale rib rise, 6-8s passive melt)
    const breath = 0.5 - 0.5 * Math.cos(u * Math.PI * 4)
    const pelvY = 0.13
    const pelvZ = -0.10
    const footX = 0.22
    const plantedAnkZ = -0.56
    const plantedAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    // Supine spin=180: athlete RIGHT = +X world, athlete LEFT = -X world.
    // Knees gently tent inward toward midline (-worldSign * 0.28)!
    const mkTentFoot = (worldSign: 1 | -1) => ({
      anklePos: vec3(worldSign * footX, plantedAnkY, plantedAnkZ),
      ballPos: vec3(worldSign * footX, Y_BALL, plantedAnkZ - 0.115),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(-worldSign * 0.28, 0.94, -0.18)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Hands resting softly on lower ribs, elbows grounded calmly on mat!
    const ribY = 0.235 + breath * 0.018
    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: -1 * breath, yaw: 0, roll: 0 },
      spine2: { pitch: -2 * breath, yaw: 0, roll: 0 },
      spine3: { pitch: 2 * breath, yaw: 0, roll: 0 },
      neck: { pitch: 3, yaw: 0, roll: 0 },
      head: { pitch: 2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(-0.11, ribY, 0.06),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0.6, 0, -0.8),
        elbowPole: norm(vec3(-0.88, -0.25, 0.40)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(0.11, ribY, 0.06),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.6, 0, -0.8),
        elbowPole: norm(vec3(0.88, -0.25, 0.40)),
        contact: 'free',
      },
      rightFoot: mkTentFoot(1),
      leftFoot: mkTentFoot(-1),
    }
  },
}

export const TANDA4_FELINE_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  FELINE_CAT_COW_3D_SPEC,
  FELINE_KNIGHT_PSOAS_3D_SPEC,
  FELINE_CROSSED_FOLD_3D_SPEC,
  FELINE_CHILD_POSE_3D_SPEC,
  FELINE_ACTIVE_PIGEON_3D_SPEC,
  FELINE_DYNAMIC_FROG_3D_SPEC,
  FELINE_COUCH_PSOAS_3D_SPEC,
  FELINE_OPEN_BOOK_3D_SPEC,
  FELINE_PUPPY_POSE_3D_SPEC,
  FELINE_THREAD_NEEDLE_3D_SPEC,
  FELINE_HERO_SEIZA_3D_SPEC,
  EXP_FELINE_CONSTRUCTIVE_REST_3D_SPEC,
]
