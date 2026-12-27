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

// ============================================================================
// 1. leon-explosive-pushups-plank — Flexiones Explosivas + Plancha [6 steps]
// Rigid High Plank -> 45° elbow descent -> ballistic push lifting palms cleanly off mat -> soft elastic landing into strict pushup -> High Plank hold!
// ============================================================================
interface ExpPushKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvPitch: number
  readonly handLift: number
}

const EXP_PUSH_KEYS: readonly ExpPushKey[] = [
  // Solid High Plank
  { t: 0.0, pelvY: 0.42, pelvPitch: 72, handLift: 0 },
  // Deep rigid descent chest near floor
  { t: 0.18, pelvY: 0.22, pelvPitch: 85, handLift: 0 },
  // Ballistic explosive launch — palms clear mat cleanly!
  { t: 0.34, pelvY: 0.51, pelvPitch: 66, handLift: 0.10 },
  // Soft landing straight into strict pushup bottom
  { t: 0.52, pelvY: 0.23, pelvPitch: 84, handLift: 0 },
  // Strict crisp drive up
  { t: 0.70, pelvY: 0.42, pelvPitch: 72, handLift: 0 },
  // Rock-solid High Plank isometric finish
  { t: 0.88, pelvY: 0.42, pelvPitch: 72, handLift: 0 },
]

export const LEON_EXPLOSIVE_PUSHUPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-explosive-pushups-plank',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.44, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.50, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(EXP_PUSH_KEYS, u)
    const footZBall = -0.68
    const footX = 0.145
    const handX = 0.24
    const handZ = 0.60
    const lift = k.handLift < 0.002 ? 0 : k.handLift

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * footX, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, -0.05, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, 0.14),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST + lift, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.68, 0.12, -0.72)),
        contact: lift === 0 ? 'pinned' : 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST + lift, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.68, 0.12, -0.72)),
        contact: lift === 0 ? 'pinned' : 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 2. leon-sprawls — Sprawls Explosivos (Sin Salto) [6 steps]
// Athletic stand -> fast squat plant palms -> kick both legs back to crisp straight High Plank -> lock core -> snap both feet flat outside hands -> stand tall (zero jump)!
// ============================================================================
export const LEON_SPRAWLS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-sprawls',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.0, distance: 4.10 }),
  stepCueProgress: [0.02, 0.22, 0.38, 0.56, 0.76, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.14 drop to hands, 0.14..0.28 kick out to plank, 0.28..0.44 hold plank, 0.44..0.58 snap to squat, 0.58..0.78 stand tall!
    const squatDrop = smoothstep(0.02, 0.14, u) * (1 - smoothstep(0.58, 0.74, u))
    const plank = smoothstep(0.14, 0.26, u) * (1 - smoothstep(0.44, 0.56, u))
    const kickAir = Math.sin(smoothstep(0.14, 0.26, u) * Math.PI) + Math.sin(smoothstep(0.44, 0.56, u) * Math.PI)

    const pelvY = lerp(1.015, 0.40, squatDrop) + plank * 0.04
    const pelvZ = lerp(0.12, 0.08, squatDrop) + plank * 0.06
    const pelvPitch = lerp(4, 38, squatDrop) + plank * 34

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = lerp(0.16, 0.24, squatDrop * (1 - plank))
    const standAnkZ = 0.08
    const plankBallZ = -0.72

    const mkFoot = (sign: 1 | -1) => {
      const sqAnk = vec3(sign * footX, flatAnkY, standAnkZ)
      const plAnk = vec3(sign * 0.145, Y_BALL + rig.ankleToBallLength * 0.86, plankBallZ - rig.ankleToBallLength * 0.51)
      const ay = lerp(sqAnk.y, plAnk.y, plank) + kickAir * 0.12
      const az = lerp(sqAnk.z, plAnk.z, plank)
      const bz = lerp(standAnkZ + 0.115, plankBallZ, plank)
      return {
        anklePos: vec3(lerp(sqAnk.x, plAnk.x, plank), ay, az),
        ballPos: vec3(lerp(sqAnk.x, plAnk.x, plank), Y_BALL + kickAir * 0.10, bz),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * lerp(0.35, 0.04, plank), lerp(0.12, 0.08, plank), 0.94)),
        contact: 'free' as const,
        flatSole: plank < 0.05 && kickAir < 0.02,
      }
    }

    const handDown = smoothstep(0.08, 0.16, u) * (1 - smoothstep(0.46, 0.55, u))
    const handY = lerp(pelvY - 0.13, Y_WRIST, handDown)
    const handZ = lerp(0.14, 0.38, handDown) + plank * 0.18
    const handX = lerp(0.24, 0.19, handDown)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -6 * handDown, yaw: 0, roll: 0 },
      head: { pitch: -4 * handDown, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 * plank },
      rightScapula: { elevDeg: -4, protractM: 0.01 * plank },
      leftHand: {
        wristPos: vec3(handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.35, 0.05, -0.93)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.35, 0.05, -0.93)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 3. leon-split-lunges — Zancadas Alternas con Salto [6 steps]
// Deep Right-front split lunge -> explosive airborne leg switch -> silent Left-front landing -> second switch -> fast controlled reverse step -> stand!
// ============================================================================
export const LEON_SPLIT_LUNGES_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-split-lunges',
  archetype: 'deep_squat',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.06, centerZ: 0.0, distance: 4.30 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.56, 0.74, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.12 R-front deep -> 0.12..0.32 Jump switch 1 -> 0.32..0.46 L-front deep -> 0.46..0.64 Jump switch 2 -> 0.64..0.78 R-front -> 0.78..0.94 step tall -> 0.94..1.00 R-front!
    const sw1 = smoothstep(0.14, 0.30, u)
    const sw2 = smoothstep(0.48, 0.64, u)
    const stance = sw1 - sw2 // 0 = R-front, 1 = L-front
    const jump1 = Math.sin(smoothstep(0.12, 0.32, u) * Math.PI)
    const jump2 = Math.sin(smoothstep(0.46, 0.66, u) * Math.PI)
    const standStep = smoothstep(0.76, 0.86, u) * (1 - smoothstep(0.90, 0.99, u))
    const air = Math.max(jump1, jump2)

    const pelvY = lerp(0.64, 1.18, air) + standStep * 0.36
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    const mkSplitLeg = (sign: 1 | -1, isRear: number) => {
      const fZ = lerp(0.36, 0.0, standStep)
      const rZ = lerp(-0.48, 0.0, standStep)
      const fY = flatAnkY + air * 0.24
      const rY = Y_BALL + rig.ankleToBallLength * 0.84 + air * 0.24
      const az = lerp(fZ, rZ, isRear)
      const ay = lerp(fY, rY, isRear)
      return {
        anklePos: vec3(sign * 0.14, ay, az),
        ballPos: vec3(sign * 0.14, Y_BALL + air * 0.22, az + lerp(0.11, 0.05, isRear)),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.06, lerp(0.16, -0.05, isRear), 0.98)),
        contact: 'free' as const,
        flatSole: isRear < 0.2 && air < 0.02,
      }
    }

    // Opposite athletic runner arms (Right leg front -> Left hand forward cheek, Right hand back hip!)
    const armFwd = lerp(-1, 1, stance) * (1 - standStep)
    const mkRunArm = (sign: 1 | -1) => {
      const isFwd = sign * armFwd // +1 = forward cheek, -1 = back hip
      return {
        wristPos: vec3(sign * 0.23, pelvY + 0.18 + isFwd * 0.20, isFwd * 0.26),
        palmNormal: vec3(-sign, 0, 0),
        fingerDir: vec3(0, 0.5, 0.85),
        elbowPole: norm(vec3(sign * 0.45, -0.55, -0.70)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, -0.02),
      pelvisYawDeg: 0,
      pelvisPitchDeg: lerp(8, 2, standStep),
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkRunArm(1),
      rightHand: mkRunArm(-1),
      rightFoot: mkSplitLeg(-1, stance),
      leftFoot: mkSplitLeg(1, 1 - stance),
    }
  },
}

// ============================================================================
// 4. leon-continuous-squats — Sentadillas Continuas (Flujo Constante) [6 steps]
// Continuous rhythmic deep squats (2 smooth full reps, arms counterbalance forward, heels glued flat, breaking parallel, constant tension)!
// ============================================================================
export const LEON_CONTINUOUS_SQUATS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-continuous-squats',
  archetype: 'deep_squat',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.92, centerZ: 0.0, distance: 3.75 }),
  stepCueProgress: [0.02, 0.24, 0.44, 0.56, 0.74, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 2 smooth continuous full-depth squat cycles (0 = near-top athletic tension, 1 = deep below-parallel!)
    const depth = 0.5 - 0.5 * Math.cos(u * Math.PI * 4)
    const pelvY = lerp(0.985, 0.44, depth)
    const pelvZ = lerp(-0.04, -0.22, depth)
    const pelvPitch = lerp(6, 30, depth)

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.19

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, -0.02),
      ballPos: vec3(sign * (footX + 0.02), Y_BALL, 0.095),
      toeDir: norm(vec3(sign * 0.20, 0, 0.98)),
      kneePole: norm(vec3(sign * lerp(0.14, 0.42, depth), 0.10, lerp(0.98, 0.90, depth))),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Arms extend smoothly forward as counterbalance during descent!
    const mkSqArm = (sign: 1 | -1) => ({
      wristPos: vec3(sign * lerp(0.24, 0.18, depth), lerp(0.86, 0.92, depth), lerp(0.02, 0.52, depth)),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: norm(vec3(0, lerp(-1, 0, depth), lerp(0.1, 1, depth))),
      elbowPole: norm(vec3(sign * 0.35, -0.75, -0.56)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -3 * depth, yaw: 0, roll: 0 },
      spine3: { pitch: -4 * depth, yaw: 0, roll: 0 },
      neck: { pitch: -8 * depth, yaw: 0, roll: 0 },
      head: { pitch: -6 * depth, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 * depth },
      rightScapula: { elevDeg: -4, protractM: 0.01 * depth },
      leftHand: mkSqArm(1),
      rightHand: mkSqArm(-1),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 5. leon-bear-walk — Paso de Oso (Bear Walk) [6 steps]
// High-hip Bear stance (hips higher than shoulders, long straight arms) -> cyclic contralateral marching steps (RH+LF, then LH+RF) with rock-steady pelvis!
// ============================================================================
export const LEON_BEAR_WALK_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-bear-walk',
  archetype: 'rotational_crawl',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.54, centerZ: 0.0, distance: 3.15 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Smooth cyclic contralateral bear gait (2 full strides per loop!)
    const phase = u * Math.PI * 4
    const sA = Math.sin(phase) // +1 = RH+LF forward, -1 = LH+RF forward
    const liftA = Math.max(0, Math.cos(phase)) * 0.07 // lift arc while swinging forward
    const liftB = Math.max(0, -Math.cos(phase)) * 0.07

    const pelvY = 0.78
    const pelvZ = -0.10
    const pelvPitch = 122

    const mkBearFoot = (sign: 1 | -1, stride: number, lift: number) => {
      const ballZ = -0.58 + stride * 0.18
      return {
        anklePos: vec3(sign * 0.16, Y_BALL + rig.ankleToBallLength * 0.84 + lift, ballZ - rig.ankleToBallLength * 0.50),
        ballPos: vec3(sign * 0.16, Y_BALL + lift, ballZ),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.08, 0.05, 0.99)),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    const mkBearHand = (sign: 1 | -1, stride: number, lift: number) => ({
      wristPos: vec3(sign * 0.20, Y_WRIST + lift, 0.42 + stride * 0.16),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(0, 0, 1),
      elbowPole: norm(vec3(sign * 0.32, 0.08, -0.94)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -4, yaw: 0, roll: 0 },
      neck: { pitch: -16, yaw: 0, roll: 0 },
      head: { pitch: -12, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      // Contralateral pairs: RH (-1) & LF (+1) advance together (+sA), LH (+1) & RF (-1) advance together (-sA)!
      rightHand: mkBearHand(-1, sA, liftA),
      leftFoot: mkBearFoot(1, sA, liftA),
      leftHand: mkBearHand(1, -sA, liftB),
      rightFoot: mkBearFoot(-1, -sA, liftB),
    }
  },
}

// ============================================================================
// 6. leon-climbers — Escaladores Técnicos (Mountain Climbers) [5 steps]
// Rock-steady High Plank -> rapid crisp contralateral knee drives toward chest without pelvic bounce!
// ============================================================================
export const LEON_CLIMBERS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-climbers',
  archetype: 'sagittal_wave',
  cycleDurationSec: 6.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.44, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 3 crisp alternating climber swaps after clean initial plank hold!
    const active = smoothstep(0.08, 0.14, u) * (1 - smoothstep(0.90, 0.97, u))
    const driveR = Math.max(0, Math.sin(u * Math.PI * 6)) * active
    const driveL = Math.max(0, -Math.sin(u * Math.PI * 6)) * active

    const footZBall = -0.68
    const handZ = 0.60
    const handX = 0.20

    const mkClimbLeg = (sign: 1 | -1, drive: number) => {
      const bz = lerp(footZBall, -0.02, drive)
      const by = Y_BALL + drive * 0.12
      return {
        anklePos: vec3(sign * 0.14, by + rig.ankleToBallLength * 0.82, bz - rig.ankleToBallLength * 0.50),
        ballPos: vec3(sign * 0.14, by, bz),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, lerp(-0.04, 0.25, drive), 0.96)),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, 0.42, 0.14),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 72,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.32, 0.08, -0.94)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.32, 0.08, -0.94)),
        contact: 'pinned',
      },
      rightFoot: mkClimbLeg(-1, driveR),
      leftFoot: mkClimbLeg(1, driveL),
    }
  },
}

// ============================================================================
// 7. leon-jackknives — Abdominales en Navaja (Jackknives / V-Ups) [6 steps]
// Supine hollow extended -> exhale fold crisply into balanced V-Up hands touching toes -> controlled sequential unroll -> hovering hollow hold!
// ============================================================================
export const LEON_JACKKNIVES_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-jackknives',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.48, centerZ: -0.05, distance: 3.15 }),
  stepCueProgress: [0.02, 0.22, 0.40, 0.60, 0.78, 0.90],
  seamlessLoop: true,
  evaluate(u) {
    // 0 = extended supine hollow, 1 = crisp peak V-Up!
    const vUp = smoothstep(0.12, 0.38, u) * (1 - smoothstep(0.46, 0.72, u))

    const pelvY = lerp(0.135, 0.155, vUp)
    const pelvZ = -0.04
    // Supine spin=180: 90° flat -> 38° crisp V-sit chest facing raised legs at -Z!
    const pelvPitch = lerp(90, 38, vUp)
    const curl = vUp * 8

    // Straight legs lift smoothly from hovering hollow (-0.96, y=0.14) up to crisp 55° V (-0.42, y=0.78)!
    const legAnkY = lerp(0.14, 0.78, vUp)
    const legAnkZ = lerp(-0.96, -0.44, vUp)
    const mkVLeg = (worldSign: 1 | -1) => ({
      anklePos: vec3(worldSign * 0.10, legAnkY, legAnkZ),
      ballPos: vec3(worldSign * 0.10, legAnkY + lerp(0.02, 0.08, vUp), legAnkZ - 0.10),
      toeDir: norm(vec3(0, lerp(0.1, 0.65, vUp), -0.8)),
      kneePole: norm(vec3(worldSign * 0.04, 0.95, 0.30)),
      contact: 'free' as const,
      flatSole: false,
    })

    // Straight arms sweep overhead arc from hovering behind head (+0.86, y=0.18) forward to touch toes (-0.36, y=0.76)!
    const arc = Math.sin(vUp * Math.PI) * 0.42
    const handY = lerp(0.18, 0.76, vUp) + arc
    const handZ = lerp(0.84, -0.34, vUp)
    const mkVArm = (worldSign: 1 | -1) => ({
      wristPos: vec3(worldSign * 0.17, handY, handZ),
      palmNormal: vec3(-worldSign, 0, 0),
      fingerDir: norm(vec3(0, lerp(0.1, 0.2, vUp), lerp(1, -1, vUp))),
      elbowPole: norm(vec3(worldSign * 0.25, -0.45, -0.85)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: curl * 0.7, yaw: 0, roll: 0 },
      spine2: { pitch: curl * 1.1, yaw: 0, roll: 0 },
      spine3: { pitch: curl * 1.1, yaw: 0, roll: 0 },
      neck: { pitch: 4 + curl * 0.8, yaw: 0, roll: 0 },
      head: { pitch: 4 + curl * 0.5, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(8, -2, vUp), protractM: 0.02 * vUp },
      rightScapula: { elevDeg: lerp(8, -2, vUp), protractM: 0.02 * vUp },
      rightHand: mkVArm(1),
      leftHand: mkVArm(-1),
      rightFoot: mkVLeg(1),
      leftFoot: mkVLeg(-1),
    }
  },
}

// ============================================================================
// 8. leon-predator-sprint — Sprint de Depredador (Aceleración -> Velocidad -> Desaceleración) [6 steps]
// 45° athletic acceleration drive -> progressive upright rise -> tall reactive high-knee sprint stride -> progressive decel -> brisk walk!
// ============================================================================
export const LEON_PREDATOR_SPRINT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-predator-sprint',
  archetype: 'deep_squat',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.0, distance: 3.90 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Acceleration lean at start (u=0..0.22), tall max velocity (0.22..0.64), smooth decel walk (0.64..1.0)!
    const accelLean = 1 - smoothstep(0.06, 0.26, u) + smoothstep(0.92, 0.99, u)
    const speedIntensity = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.60, 0.84, u))
    const stridePhase = u * Math.PI * 10 // 5 crisp sprint/walk stride cycles!
    const bounce = Math.abs(Math.sin(stridePhase)) * 0.06 * speedIntensity

    const pelvPitch = lerp(6, 32, Math.min(1, accelLean)) + speedIntensity * 6
    const pelvY = lerp(0.97, 0.90, Math.min(1, accelLean)) + bounce
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    const mkSprintLeg = (sign: 1 | -1, offsetRad: number) => {
      const ph = stridePhase + offsetRad
      const ampZ = lerp(0.24, 0.44, speedIntensity)
      const liftY = Math.max(0, Math.sin(ph)) * lerp(0.10, 0.34, speedIntensity)
      const az = Math.cos(ph) * ampZ
      return {
        anklePos: vec3(sign * 0.13, flatAnkY + liftY, az),
        ballPos: vec3(sign * 0.13, Math.max(Y_BALL, flatAnkY + liftY - 0.04), az + 0.10),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.04, 0.12, 0.99)),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    // Cheek-to-hip contralateral athletic sprint arm pump (clean ~90° elbows!)
    const mkSprintArm = (sign: 1 | -1, offsetRad: number) => {
      const ph = stridePhase + offsetRad
      const sw = Math.cos(ph) * lerp(0.18, 0.30, speedIntensity)
      const fwdShift = Math.min(1, accelLean) * 0.18
      return {
        wristPos: vec3(sign * 0.23, pelvY + 0.08 + Math.max(0, sw) * 0.38, sw + fwdShift + 0.08),
        palmNormal: vec3(-sign, 0, 0),
        fingerDir: vec3(0, 0.5, 0.85),
        elbowPole: norm(vec3(sign * 0.35, -0.58, -0.73)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -pelvPitch * 0.45, yaw: 0, roll: 0 },
      head: { pitch: -pelvPitch * 0.35, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkSprintArm(1, Math.PI),
      rightHand: mkSprintArm(-1, 0),
      leftFoot: mkSprintLeg(1, 0),
      rightFoot: mkSprintLeg(-1, Math.PI),
    }
  },
}

// ============================================================================
// 9. elastic-adumu-jumps — Saltos Masái / Adumu (Elasticidad de Tobillo) [5 steps]
// Razor-tall vertical axis, loose hanging arms, pure springy ankle vertical bounces (42 cm flight!) with dorsiflexed toes & silent forefoot landings!
// ============================================================================
export const ELASTIC_ADUMU_JUMPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'elastic-adumu-jumps',
  archetype: 'deep_squat',
  cycleDurationSec: 7.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.18, centerZ: 0.0, distance: 4.60 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 3 crisp rhythmic Maasai Adumu vertical leaps per loop!
    const phase = (u * 3) % 1
    // 0.00..0.20 elastic ankle dip, 0.20..0.80 tall flight parabola, 0.80..1.00 silent forefoot rebound!
    const flight = phase > 0.18 && phase < 0.82 ? Math.sin(((phase - 0.18) / 0.64) * Math.PI) : 0
    const dip = phase <= 0.18 ? Math.sin((phase / 0.18) * Math.PI) : phase >= 0.82 ? Math.sin(((phase - 0.82) / 0.18) * Math.PI) : 0

    const pelvY = 1.015 - dip * 0.06 + flight * 0.40
    const footX = 0.135
    const ankY = Y_BALL + rig.ankleToBallLength * 0.84 + flight * 0.40

    const mkAdumuFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, ankY, -0.02),
      ballPos: vec3(sign * footX, Y_BALL + flight * 0.42, 0.085),
      toeDir: norm(vec3(0, flight * 0.35, 1)),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    // Arms completely loose & vertical down sides (authentic Adumu!)
    const mkLooseArm = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.22, pelvY - 0.12 + flight * 0.02, 0.0),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: vec3(0, -1, 0),
      elbowPole: norm(vec3(sign * 0.28, 0, -0.96)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 1,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkLooseArm(1),
      rightHand: mkLooseArm(-1),
      leftFoot: mkAdumuFoot(1),
      rightFoot: mkAdumuFoot(-1),
    }
  },
}

// ============================================================================
// 10. elastic-directional-pogos — Pogos Direccionales (Reactividad en Cruz) [6 steps]
// Stiff springy ankles hovering heels -> quick elastic low hops tracing Forward -> Right -> Back -> Left -> soft flat landing!
// ============================================================================
export const ELASTIC_DIRECTIONAL_POGOS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'elastic-directional-pogos',
  archetype: 'deep_squat',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.00, centerZ: 0.0, distance: 3.85 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 6 crisp fast elastic hops tracing a clean diamond/cross on the mat!
    const active = smoothstep(0.06, 0.10, u) * (1 - smoothstep(0.88, 0.94, u))
    const hop = Math.abs(Math.sin(u * Math.PI * 8)) * active
    const posX = Math.sin(u * Math.PI * 2) * 0.24 * active
    const posZ = Math.sin(u * Math.PI * 4) * 0.24 * active

    const pelvY = 1.01 + hop * 0.14 - (1 - hop) * 0.025 * active
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const heelLift = lerp(flatAnkY, Y_BALL + rig.ankleToBallLength * 0.84, active)
    const footX = 0.135

    const mkPogoFoot = (sign: 1 | -1) => ({
      anklePos: vec3(posX + sign * footX, heelLift + hop * 0.14, posZ - 0.02),
      ballPos: vec3(posX + sign * footX, Y_BALL + hop * 0.14, posZ + 0.085),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: active < 0.05,
    })

    const mkArm = (sign: 1 | -1) => ({
      wristPos: vec3(posX + sign * 0.24, pelvY - 0.08, posZ + 0.04),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: vec3(0, -1, 0),
      elbowPole: norm(vec3(sign * 0.32, 0, -0.94)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(posX, pelvY, posZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 2,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkArm(1),
      rightHand: mkArm(-1),
      leftFoot: mkPogoFoot(1),
      rightFoot: mkPogoFoot(-1),
    }
  },
}

// ============================================================================
// 11. exp-elastic-broad-jumps — Saltos de Longitud Reactivos (Broad Jumps) [5 steps]
// Athletic load arms back -> explosive horizontal triple extension -> flight tuck -> silent athletic stick -> stand & calm reset steps!
// ============================================================================
export const EXP_ELASTIC_BROAD_JUMPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-elastic-broad-jumps',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.08, centerZ: 0.0, distance: 4.50 }),
  stepCueProgress: [0.02, 0.22, 0.40, 0.58, 0.80],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.16 load at z=-0.52 -> 0.16..0.52 jump flight to z=+0.52 -> 0.52..0.72 stick landing -> 0.72..0.98 walk calmly back to -0.52!
    const load = smoothstep(0.02, 0.16, u) * (1 - smoothstep(0.16, 0.24, u))
    const jumpProgress = smoothstep(0.18, 0.52, u)
    const walkBack = smoothstep(0.74, 0.96, u)
    const flight = Math.sin(jumpProgress * Math.PI) * (1 - smoothstep(0.50, 0.54, u))
    const landSquat = smoothstep(0.48, 0.56, u) * (1 - smoothstep(0.66, 0.76, u))

    const zPos = lerp(-0.52, 0.52, jumpProgress * (1 - walkBack))
    const pelvY = 1.01 - load * 0.24 + flight * 0.26 - landSquat * 0.26
    const pelvPitch = lerp(2, 34, Math.max(load, landSquat)) + flight * 18

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.15

    // Subtle calm alternate steps during walk-back reset (0.74..0.96)
    const stepL = walkBack > 0.01 && walkBack < 0.99 ? Math.max(0, Math.sin(walkBack * Math.PI * 4)) * 0.07 : 0
    const stepR = walkBack > 0.01 && walkBack < 0.99 ? Math.max(0, -Math.sin(walkBack * Math.PI * 4)) * 0.07 : 0

    const mkBroadFoot = (sign: 1 | -1, stepLift: number) => ({
      anklePos: vec3(sign * footX, flatAnkY + flight * 0.42 + stepLift, zPos - 0.04 + flight * 0.14),
      ballPos: vec3(sign * footX, Y_BALL + flight * 0.40 + stepLift, zPos + 0.08 + flight * 0.14),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.06, lerp(0.05, 0.28, flight), 0.96)),
      contact: 'free' as const,
      flatSole: flight < 0.02 && stepLift < 0.01,
    })

    // Arms: swing back on load (-0.36) -> punch forward & up in flight (+0.50, y+0.42) -> counterbalance forward on stick!
    const armZ = zPos - load * 0.36 + flight * 0.46 + landSquat * 0.38
    const armY = pelvY - 0.08 - load * 0.08 + flight * 0.44 + landSquat * 0.06
    const mkBroadArm = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.22, armY, armZ),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: norm(vec3(0, lerp(-0.5, 0.7, flight), lerp(-0.8, 0.7, Math.max(flight, landSquat)))),
      elbowPole: norm(vec3(sign * 0.35, -0.35, -0.87)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, zPos),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -pelvPitch * 0.35, yaw: 0, roll: 0 },
      head: { pitch: -pelvPitch * 0.25, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 10, flight), protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, 10, flight), protractM: 0 },
      leftHand: mkBroadArm(1),
      rightHand: mkBroadArm(-1),
      leftFoot: mkBroadFoot(1, stepL),
      rightFoot: mkBroadFoot(-1, stepR),
    }
  },
}

// ============================================================================
// 12. exp-supine-long-lever-bridge — Puente Isquiotibial de Palanca Larga [5 steps]
// Supine with heels planted FAR forward (wide ~138° knee angle, toes dorsiflexed UP!) -> rib-stacked glute/hamstring bridge -> 3s hold -> controlled descent!
// ============================================================================
interface LongBridgeKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvPitch: number
  readonly s2: number
  readonly s3: number
}

const LONG_BRIDGE_KEYS: readonly LongBridgeKey[] = [
  { t: 0.0, pelvY: 0.13, pelvPitch: 90, s2: 0, s3: 0 },
  { t: 0.20, pelvY: 0.28, pelvPitch: 108, s2: 4, s3: 9 },
  { t: 0.44, pelvY: 0.33, pelvPitch: 113, s2: 5, s3: 11 },
  { t: 0.64, pelvY: 0.33, pelvPitch: 113, s2: 5, s3: 11 },
  { t: 0.84, pelvY: 0.13, pelvPitch: 90, s2: 0, s3: 0 },
]

export const EXP_SUPINE_LONG_LEVER_BRIDGE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-supine-long-lever-bridge',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: -0.10, distance: 2.95 }),
  stepCueProgress: [0.02, 0.22, 0.46, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(LONG_BRIDGE_KEYS, u)
    const pelvZ = -0.04
    const footX = 0.14
    const longAnkZ = -0.78 // Long-lever ~138° open knee angle!
    const ankY = MAT_SURFACE_Y + rig.ankleRestHeight

    const mkHeelFoot = (worldSign: 1 | -1) => ({
      anklePos: vec3(worldSign * footX, ankY, longAnkZ),
      // Toes visibly dorsiflexed UP off the mat while heels dig in!
      ballPos: vec3(worldSign * footX, ankY + 0.075, longAnkZ - 0.07),
      toeDir: norm(vec3(0, 0.85, -0.52)),
      kneePole: norm(vec3(worldSign * 0.04, 0.96, -0.26)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.s3 > 4 ? 7 : 2, yaw: 0, roll: 0 },
      head: { pitch: 2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(-0.22, Y_WRIST + 0.02, -0.18),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(-0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(0.22, Y_WRIST + 0.02, -0.18),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightFoot: mkHeelFoot(1),
      leftFoot: mkHeelFoot(-1),
    }
  },
}

// ============================================================================
// 13. exp-leon-clean-burpee-flow — Burpee Limpio (Estándar Técnico) [6 steps]
// Stand -> plant palms -> straight High Plank -> strict controlled chest-touch descent -> push & snap feet in -> explosive vertical jump arms overhead -> silent landing!
// ============================================================================
export const EXP_LEON_CLEAN_BURPEE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-leon-clean-burpee-flow',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.16, centerZ: 0.0, distance: 4.70 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const down = smoothstep(0.02, 0.12, u) * (1 - smoothstep(0.56, 0.66, u))
    const plank = smoothstep(0.12, 0.20, u) * (1 - smoothstep(0.44, 0.54, u))
    const chestTouch = smoothstep(0.24, 0.34, u) * (1 - smoothstep(0.38, 0.46, u))
    const jump = Math.sin(smoothstep(0.64, 0.84, u) * Math.PI)
    const kickAir = Math.sin(smoothstep(0.12, 0.20, u) * Math.PI) + Math.sin(smoothstep(0.44, 0.54, u) * Math.PI)

    const pelvY = lerp(1.015, 0.40, down) + plank * 0.04 - chestTouch * 0.23 + jump * 0.28
    const pelvZ = lerp(0.10, 0.13, plank)
    const pelvPitch = lerp(4, 38, down) + plank * 34 + chestTouch * 14

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const mkBurpeeFoot = (sign: 1 | -1) => {
      const sqAnk = vec3(sign * 0.16, flatAnkY + jump * 0.28, 0.06)
      const plAnk = vec3(sign * 0.145, Y_BALL + rig.ankleToBallLength * 0.86, -0.72 - rig.ankleToBallLength * 0.51)
      return {
        anklePos: vec3(lerp(sqAnk.x, plAnk.x, plank), lerp(sqAnk.y, plAnk.y, plank) + kickAir * 0.14, lerp(sqAnk.z, plAnk.z, plank)),
        ballPos: vec3(lerp(sqAnk.x, plAnk.x, plank), Y_BALL + jump * 0.26 + kickAir * 0.12, lerp(0.175, -0.72, plank)),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * lerp(0.24, 0.04, plank), lerp(0.10, 0.08, plank), 0.96)),
        contact: 'free' as const,
        flatSole: plank < 0.05 && jump < 0.02 && kickAir < 0.02,
      }
    }

    const handDown = smoothstep(0.08, 0.15, u) * (1 - smoothstep(0.46, 0.54, u))
    const handY = lerp(lerp(pelvY - 0.13, 2.24, jump), Y_WRIST, handDown)
    const handZ = lerp(0.12 + Math.sin(jump * Math.PI) * 0.10, 0.38, handDown) + plank * 0.18
    const handX = lerp(0.22, 0.21, handDown)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -6 * handDown, yaw: 0, roll: 0 },
      head: { pitch: -4 * handDown, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 14, jump), protractM: 0.01 * plank },
      rightScapula: { elevDeg: lerp(-4, 14, jump), protractM: 0.01 * plank },
      leftHand: {
        wristPos: vec3(handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(0, jump, 1 - jump * 0.8)),
        elbowPole: norm(vec3(0.65, 0.10, -0.75)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(0, jump, 1 - jump * 0.8)),
        elbowPole: norm(vec3(-0.65, 0.10, -0.75)),
        contact: 'free',
      },
      leftFoot: mkBurpeeFoot(1),
      rightFoot: mkBurpeeFoot(-1),
    }
  },
}

// ============================================================================
// 14. exp-leon-froggers-mobility — Saltos de Rana (Froggers Activos) [5 steps]
// High Plank -> explosive spring feet landing flat wide outside hands -> proud active deep frog squat chest lift -> replant palms -> crisp jump back to straight High Plank!
// ============================================================================
export const EXP_LEON_FROGGERS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-leon-froggers-mobility',
  archetype: 'rotational_crawl',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.50, centerZ: 0.0, distance: 3.10 }),
  stepCueProgress: [0.02, 0.24, 0.46, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0 = High Plank, 1 = deep wide Frogger squat outside hands!
    const frog = smoothstep(0.16, 0.36, u) * (1 - smoothstep(0.64, 0.82, u))
    const chestProud = smoothstep(0.36, 0.48, u) * (1 - smoothstep(0.56, 0.66, u))
    const jumpAir = Math.sin(smoothstep(0.16, 0.36, u) * Math.PI) + Math.sin(smoothstep(0.64, 0.82, u) * Math.PI)

    const chestUpright = smoothstep(0.32, 0.44, u) * (1 - smoothstep(0.58, 0.70, u))
    const pelvY = lerp(0.44, 0.37, frog) + jumpAir * 0.07
    const pelvZ = lerp(0.14, 0.10, frog)
    const pelvPitch = lerp(72, 26, chestUpright) - chestProud * 8

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const mkFrogFoot = (sign: 1 | -1) => {
      const plAnk = vec3(sign * 0.145, Y_BALL + rig.ankleToBallLength * 0.86, -0.72 - rig.ankleToBallLength * 0.51)
      const frAnk = vec3(sign * 0.34, flatAnkY, 0.26)
      return {
        anklePos: vec3(lerp(plAnk.x, frAnk.x, frog), lerp(plAnk.y, frAnk.y, frog) + jumpAir * 0.12, lerp(plAnk.z, frAnk.z, frog)),
        ballPos: vec3(lerp(plAnk.x, frAnk.x + sign * 0.04, frog), Y_BALL + jumpAir * 0.10, lerp(-0.72, 0.37, frog)),
        toeDir: norm(vec3(sign * lerp(0, 0.32, frog), 0, 0.95)),
        kneePole: norm(vec3(sign * lerp(0.04, 0.64, frog), lerp(0.08, 0.18, frog), 0.76)),
        contact: 'free' as const,
        flatSole: frog > 0.95 && jumpAir < 0.02,
      }
    }

    // Palms planted inside feet -> brief proud chest lift with hands poised forward at heart!
    const handY = lerp(Y_WRIST, 0.62, chestProud)
    const handZ = lerp(0.54, 0.42, chestProud)
    const handX = lerp(0.18, 0.15, chestProud)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -4 * chestProud, yaw: 0, roll: 0 },
      spine3: { pitch: -6 * chestProud, yaw: 0, roll: 0 },
      neck: { pitch: lerp(-6, -12, chestProud), yaw: 0, roll: 0 },
      head: { pitch: lerp(-4, -8, chestProud), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, 0.08, -0.89)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, handY, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, 0.08, -0.89)),
        contact: 'free',
      },
      leftFoot: mkFrogFoot(1),
      rightFoot: mkFrogFoot(-1),
    }
  },
}

// ============================================================================
// 15. exp-leon-standups-flow — Levantamientos Rodados Sin Manos (Deck Stand-Ups) [5 steps]
// Supine arms overhead -> throw arms forward rolling up spine -> tuck heels under glutes & plant flat feet (ZERO hands on mat!) -> stand completely upright -> controlled squat back to roll!
// ============================================================================
interface StandupKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number // spin=180: 90° flat supine -> 0° vertical standing facing -Z -> -26° forward squat lean facing -Z!
  readonly curl: number
  readonly ankZ: number
  readonly ankY: number
  readonly handZ: number
  readonly handY: number
}

const STANDUP_KEYS: readonly StandupKey[] = [
  // Supine arms long overhead (+Z), legs long (-Z)
  { t: 0.0, pelvY: 0.135, pelvZ: 0.18, pelvPitch: 90, curl: 0, ankZ: -0.68, ankY: 0.11, handZ: 1.00, handY: 0.16 },
  // Roll forward throwing arms toward -Z & tucking heels close under glutes!
  { t: 0.22, pelvY: 0.18, pelvZ: 0.02, pelvPitch: 24, curl: 18, ankZ: -0.26, ankY: 0.095, handZ: -0.46, handY: 0.56 },
  // Plant flat feet, shift chest aggressively forward over knees (NO HANDS ON FLOOR!)
  { t: 0.42, pelvY: 0.42, pelvZ: -0.14, pelvPitch: -26, curl: 6, ankZ: -0.26, ankY: 0.095, handZ: -0.68, handY: 0.78 },
  // Stand completely tall upright facing -Z!
  { t: 0.62, pelvY: 1.015, pelvZ: -0.24, pelvPitch: -2, curl: 0, ankZ: -0.26, ankY: 0.095, handZ: -0.24, handY: 0.88 },
  // Controlled deep squat descent back down toward glutes
  { t: 0.80, pelvY: 0.36, pelvZ: -0.10, pelvPitch: -20, curl: 10, ankZ: -0.26, ankY: 0.095, handZ: -0.64, handY: 0.74 },
  // Smooth spinal roll back onto mat!
  { t: 0.94, pelvY: 0.14, pelvZ: 0.16, pelvPitch: 84, curl: 4, ankZ: -0.62, ankY: 0.11, handZ: 0.94, handY: 0.20 },
]

export const EXP_LEON_STANDUPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-leon-standups-flow',
  archetype: 'sagittal_wave',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.94, centerZ: -0.02, distance: 4.15 }),
  stepCueProgress: [0.02, 0.22, 0.42, 0.62, 0.82],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(STANDUP_KEYS, u)
    const footX = 0.18
    const standing = k.pelvPitch < 15

    const mkFoot = (worldSign: 1 | -1) => ({
      anklePos: vec3(worldSign * footX, k.ankY, k.ankZ),
      ballPos: vec3(worldSign * footX, Y_BALL, k.ankZ - 0.115),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(worldSign * 0.20, standing ? 0.14 : 0.85, -0.96)),
      contact: 'free' as const,
      flatSole: standing,
    })

    const armSwingArc =
      Math.sin(smoothstep(0.0, 0.22, u) * Math.PI) * 0.48 +
      Math.sin(smoothstep(0.80, 0.96, u) * Math.PI) * 0.44
    const mkHand = (worldSign: 1 | -1) => ({
      wristPos: vec3(worldSign * 0.21, k.handY + armSwingArc, k.handZ),
      palmNormal: vec3(-worldSign, 0, 0),
      fingerDir: vec3(0, 0, -1),
      elbowPole: norm(vec3(worldSign * 0.35, -0.35, 0.86)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: k.curl * 0.6, yaw: 0, roll: 0 },
      spine2: { pitch: k.curl, yaw: 0, roll: 0 },
      spine3: { pitch: k.curl, yaw: 0, roll: 0 },
      neck: { pitch: k.curl * 0.6, yaw: 0, roll: 0 },
      head: { pitch: k.curl * 0.4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      rightHand: mkHand(1),
      leftHand: mkHand(-1),
      rightFoot: mkFoot(1),
      leftFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 16. exp-leon-spiderman-pushups — Flexiones Spiderman (Oblicuos y Cadera) [5 steps]
// High Plank -> lower chest smoothly while driving Right knee wide outside toward Right elbow -> press up returning Right leg -> mirror Left knee wide toward Left elbow!
// ============================================================================
export const EXP_LEON_SPIDERMAN_PUSHUPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-leon-spiderman-pushups',
  archetype: 'rotational_crawl',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.42, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.22, 0.36, 0.56, 0.78],
  seamlessLoop: true,
  evaluate(u, rig) {
    const rawR = smoothstep(0.10, 0.32, u) * (1 - smoothstep(0.40, 0.56, u))
    const rawL = smoothstep(0.60, 0.78, u) * (1 - smoothstep(0.84, 0.98, u))
    const spR = rawR < 0.002 ? 0 : rawR
    const spL = rawL < 0.002 ? 0 : rawL
    const low = Math.max(spR, spL)

    const pelvY = lerp(0.42, 0.23, low)
    const pelvPitch = lerp(72, 85, low)
    const latBend = -spR * 12 + spL * 12

    const footZBall = -0.68
    const handZ = 0.60
    const handX = 0.23

    const mkSpideyLeg = (sign: 1 | -1, tuck: number) => {
      const baseAnk = vec3(sign * 0.145, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51)
      // Wide hovering lateral lizard-knee tuck toward elbow (foot hovering parallel cleanly off mat!)
      const tuckAnk = vec3(sign * 0.36, 0.14, -0.02)
      const pos = vec3(lerp(baseAnk.x, tuckAnk.x, tuck), lerp(baseAnk.y, tuckAnk.y, tuck), lerp(baseAnk.z, tuckAnk.z, tuck))
      return {
        anklePos: pos,
        ballPos: vec3(pos.x + sign * 0.08 * tuck, Math.max(Y_BALL, pos.y - 0.03), lerp(footZBall, 0.04, tuck)),
        toeDir: norm(vec3(sign * lerp(0, 0.85, tuck), 0, lerp(1, 0.5, tuck))),
        kneePole: norm(vec3(sign * lerp(0.05, 0.96, tuck), lerp(-0.04, 0.18, tuck), lerp(0.99, 0.20, tuck))),
        contact: tuck === 0 ? ('pinned' as const) : ('free' as const),
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, 0.12),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: latBend * 0.30 },
      spine2: { pitch: 0, yaw: 0, roll: latBend * 0.40 },
      spine3: { pitch: 0, yaw: 0, roll: latBend * 0.30 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.66, 0.14, -0.74)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.66, 0.14, -0.74)),
        contact: 'pinned',
      },
      rightFoot: mkSpideyLeg(-1, spR),
      leftFoot: mkSpideyLeg(1, spL),
    }
  },
}

// ============================================================================
// 17. exp-leon-plank-switches — Cambios de Plancha (Antebrazo a Palma) [5 steps]
// Wide-stance Forearm Plank -> plant Right palm under shoulder -> press Left palm to straight High Plank -> controlled descent Right then Left forearm -> repeat leading Left!
// ============================================================================
export const EXP_LEON_PLANK_SWITCHES_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-leon-plank-switches',
  archetype: 'rotational_crawl',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.42, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.20, 0.42, 0.62, 0.82],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Cycle 1 (lead Right): R plants u=0.14..0.24, L plants u=0.24..0.34, High Plank hold 0.34..0.46, R drops 0.46..0.56, L drops 0.56..0.66
    // Cycle 2 (lead Left): L plants 0.70..0.78, R plants 0.78..0.84, High Plank 0.84..0.90, L/R drop 0.90..0.99
    const rUp =
      smoothstep(0.14, 0.24, u) * (1 - smoothstep(0.48, 0.58, u)) +
      smoothstep(0.77, 0.84, u) * (1 - smoothstep(0.92, 0.98, u))
    const lUp =
      smoothstep(0.24, 0.34, u) * (1 - smoothstep(0.56, 0.66, u)) +
      smoothstep(0.70, 0.78, u) * (1 - smoothstep(0.88, 0.95, u))

    const avgUp = (rUp + lUp) * 0.5
    const pelvY = lerp(0.31, 0.42, avgUp)
    const pelvPitch = lerp(89, 73, avgUp)

    const footZBall = -0.82
    const footX = 0.22 // Wide anti-rotation feet (razor-straight hovering forearm plank legs!)

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * footX, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.05, -0.05, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    const mkSwitchArm = (sign: 1 | -1, up: number) => {
      const lift = Math.sin(up * Math.PI) * 0.04
      return {
        wristPos: vec3(sign * 0.19, Y_WRIST + lift, lerp(0.64, 0.56, up)),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(sign * 0.28, lerp(-0.62, 0.10, up), lerp(-0.73, -0.95, up))),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3((lUp - rUp) * 0.025, pelvY, 0.10),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      rightHand: mkSwitchArm(-1, rUp),
      leftHand: mkSwitchArm(1, lUp),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

export const TANDA7_LEON_ELASTIC_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  LEON_EXPLOSIVE_PUSHUPS_3D_SPEC,
  LEON_SPRAWLS_3D_SPEC,
  LEON_SPLIT_LUNGES_3D_SPEC,
  LEON_CONTINUOUS_SQUATS_3D_SPEC,
  LEON_BEAR_WALK_3D_SPEC,
  LEON_CLIMBERS_3D_SPEC,
  LEON_JACKKNIVES_3D_SPEC,
  LEON_PREDATOR_SPRINT_3D_SPEC,
  ELASTIC_ADUMU_JUMPS_3D_SPEC,
  ELASTIC_DIRECTIONAL_POGOS_3D_SPEC,
  EXP_ELASTIC_BROAD_JUMPS_3D_SPEC,
  EXP_SUPINE_LONG_LEVER_BRIDGE_3D_SPEC,
  EXP_LEON_CLEAN_BURPEE_3D_SPEC,
  EXP_LEON_FROGGERS_3D_SPEC,
  EXP_LEON_STANDUPS_3D_SPEC,
  EXP_LEON_SPIDERMAN_PUSHUPS_3D_SPEC,
  EXP_LEON_PLANK_SWITCHES_3D_SPEC,
]
