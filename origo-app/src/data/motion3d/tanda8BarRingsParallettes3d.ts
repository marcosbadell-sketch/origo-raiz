import {
  degToRad,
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

const Y_BALL = MAT_SURFACE_Y + 0.015
const BAR_Y = 2.24
const PARALLETTE_Y = MAT_SURFACE_Y + 0.14
const PARALLETTE_X = 0.24
const PARALLETTE_Z = 0.45

// ============================================================================
// 1. leon-pullups-passive-hang — Dominadas Estrictas + Cuelgue Pasivo [6 steps]
// Pronated bar grip -> active scapular pull -> chest to bar (chin clearly over!) -> controlled descent -> full decompressive passive hang!
// ============================================================================
interface PullupKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly scapElev: number
  readonly chestArch: number
}

const PULLUP_KEYS: readonly PullupKey[] = [
  // Active hang ready (scapulae engaged, straight arms gripping bar cleanly 0.0mm!)
  { t: 0.0, pelvY: 1.39, pelvZ: 0.0, scapElev: -6, chestArch: 0 },
  // Pull ascending strongly
  { t: 0.16, pelvY: 1.58, pelvZ: -0.04, scapElev: -12, chestArch: -4 },
  // Top: chin clearly above bar y=2.28, chest proud!
  { t: 0.30, pelvY: 1.71, pelvZ: -0.06, scapElev: -14, chestArch: -8 },
  // Controlled full-arm descent
  { t: 0.48, pelvY: 1.39, pelvZ: 0.0, scapElev: -6, chestArch: 0 },
  // Second crisp strict rep
  { t: 0.62, pelvY: 1.69, pelvZ: -0.06, scapElev: -14, chestArch: -8 },
  // Full passive decompressive hang (shoulders rise softly toward ears!)
  { t: 0.84, pelvY: 1.36, pelvZ: 0.0, scapElev: 14, chestArch: 0 },
]

export const LEON_PULLUPS_PASSIVE_HANG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-pullups-passive-hang',
  archetype: 'suspension_hang',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.44, centerZ: 0.0, distance: 4.50 }),
  stepCueProgress: [0.02, 0.16, 0.30, 0.48, 0.62, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(PULLUP_KEYS, u)
    const gripX = 0.31

    const mkHangLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.09, k.pelvY - 0.94, k.pelvZ + 0.12),
      ballPos: vec3(sign * 0.09, k.pelvY - 1.00, k.pelvZ + 0.22),
      toeDir: vec3(0, -0.3, 0.95),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: -4,
      pelvisRollDeg: 0,
      spine1: { pitch: k.chestArch * 0.3, yaw: 0, roll: 0 },
      spine2: { pitch: k.chestArch * 0.5, yaw: 0, roll: 0 },
      spine3: { pitch: k.chestArch * 0.5, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: k.scapElev, protractM: 0 },
      rightScapula: { elevDeg: k.scapElev, protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.68, -0.45, 0.58)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.68, -0.45, 0.58)),
        contact: 'pinned',
      },
      leftFoot: mkHangLeg(1),
      rightFoot: mkHangLeg(-1),
    }
  },
}

// ============================================================================
// 2. leon-chinups-iso-90 — Dominadas Supinas + Isométrico a 90° [6 steps]
// Supinated shoulder-width grip -> scapular depress -> strong chest-to-bar pull -> descent -> rock-solid 90° elbow isometric hold!
// ============================================================================
const CHINUP_KEYS: readonly PullupKey[] = [
  { t: 0.0, pelvY: 1.39, pelvZ: 0.0, scapElev: -6, chestArch: 0 },
  { t: 0.16, pelvY: 1.58, pelvZ: -0.05, scapElev: -12, chestArch: -4 },
  { t: 0.30, pelvY: 1.71, pelvZ: -0.07, scapElev: -14, chestArch: -8 },
  { t: 0.48, pelvY: 1.39, pelvZ: 0.0, scapElev: -6, chestArch: 0 },
  // 90° elbow isometric lock!
  { t: 0.66, pelvY: 1.57, pelvZ: -0.04, scapElev: -12, chestArch: -4 },
  { t: 0.86, pelvY: 1.57, pelvZ: -0.04, scapElev: -12, chestArch: -4 },
]

export const LEON_CHINUPS_ISO_90_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-chinups-iso-90',
  archetype: 'suspension_hang',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.44, centerZ: 0.0, distance: 4.50 }),
  stepCueProgress: [0.02, 0.16, 0.30, 0.48, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(CHINUP_KEYS, u)
    const gripX = 0.23

    const mkHangLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.09, k.pelvY - 0.94, k.pelvZ + 0.12),
      ballPos: vec3(sign * 0.09, k.pelvY - 1.00, k.pelvZ + 0.22),
      toeDir: vec3(0, -0.3, 0.95),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: -4,
      pelvisRollDeg: 0,
      spine1: { pitch: k.chestArch * 0.3, yaw: 0, roll: 0 },
      spine2: { pitch: k.chestArch * 0.5, yaw: 0, roll: 0 },
      spine3: { pitch: k.chestArch * 0.5, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: k.scapElev, protractM: 0 },
      rightScapula: { elevDeg: k.scapElev, protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.22, -0.55, 0.80)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.22, -0.55, 0.80)),
        contact: 'pinned',
      },
      leftFoot: mkHangLeg(1),
      rightFoot: mkHangLeg(-1),
    }
  },
}

// ============================================================================
// 3. primal-pendulum-hang — Cuelgue Péndulo y Descompresión Lateral [6 steps]
// Passive hang -> active scapular set -> shift smoothly onto Right arm + lateral pendulum & pelvic twist -> shift onto Left arm -> center calm hang!
// ============================================================================
export const PRIMAL_PENDULUM_HANG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-pendulum-hang',
  archetype: 'suspension_hang',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.42, centerZ: 0.0, distance: 4.45 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.50, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u) {
    const active = smoothstep(0.10, 0.18, u) * (1 - smoothstep(0.86, 0.94, u))
    const swingR = smoothstep(0.22, 0.38, u) * (1 - smoothstep(0.54, 0.64, u))
    const swingL = smoothstep(0.62, 0.74, u) * (1 - smoothstep(0.84, 0.92, u))
    const lat = swingL - swingR // +1 = Left (+X), -1 = Right (-X)
    const pelvTwist = Math.sin(u * Math.PI * 6) * 16 * Math.abs(lat)

    const pelvX = lat * 0.09
    const pelvY = lerp(1.38, 1.42, active) + Math.abs(lat) * 0.03
    const legSwingX = pelvX + lat * 0.16
    const gripX = 0.25

    const mkPendLeg = (sign: 1 | -1) => ({
      anklePos: vec3(legSwingX + sign * 0.08, pelvY - 0.92, 0.06),
      ballPos: vec3(legSwingX + sign * 0.08, pelvY - 0.98, 0.16),
      toeDir: vec3(0, -0.3, 0.95),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(pelvX, pelvY, 0.0),
      pelvisYawDeg: pelvTwist,
      pelvisPitchDeg: -2,
      pelvisRollDeg: -lat * 10,
      spine1: { pitch: 0, yaw: -pelvTwist * 0.35, roll: lat * 3 },
      spine2: { pitch: 0, yaw: -pelvTwist * 0.40, roll: lat * 4 },
      spine3: { pitch: 0, yaw: -pelvTwist * 0.25, roll: lat * 3 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(14, -8, active), protractM: 0 },
      rightScapula: { elevDeg: lerp(14, -8, active), protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.55, -0.45, 0.70)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.55, -0.45, 0.70)),
        contact: 'pinned',
      },
      leftFoot: mkPendLeg(1),
      rightFoot: mkPendLeg(-1),
    }
  },
}

// ============================================================================
// 4. primal-assisted-one-arm-hang — Cuelgue a Una Mano Asistido [6 steps]
// Shift primary bodyweight under straight Right arm gripping bar while Left hand offers light wide finger assist -> hold calm aligned hang -> mirror Left arm!
// ============================================================================
export const PRIMAL_ASSISTED_ONE_ARM_HANG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-assisted-one-arm-hang',
  archetype: 'suspension_hang',
  cycleDurationSec: 9.5,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.42, centerZ: 0.0, distance: 4.45 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.50, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u) {
    // 0.00..0.72: Load Right arm (-X), light Left assist. 0.72..0.98: Mirror Left arm (+X), light Right assist!
    const loadR = smoothstep(0.06, 0.22, u) * (1 - smoothstep(0.62, 0.72, u))
    const loadL = smoothstep(0.76, 0.86, u) * (1 - smoothstep(0.92, 0.99, u))
    const shift = loadL - loadR // -1 = hanging primarily on Right (-X), +1 = primarily on Left (+X)

    const pelvX = shift * 0.14
    const pelvY = 1.39
    const gripX = 0.26

    const mkLeg = (sign: 1 | -1) => ({
      anklePos: vec3(pelvX + sign * 0.08, pelvY - 0.94, 0.06),
      ballPos: vec3(pelvX + sign * 0.08, pelvY - 1.00, 0.16),
      toeDir: vec3(0, -0.3, 0.95),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    // Assisting hand drops slightly lower with soft elbow to visually signal minimal fingertip assistance!
    const rHandY = lerp(BAR_Y, BAR_Y - 0.06, loadL)
    const lHandY = lerp(BAR_Y, BAR_Y - 0.06, loadR)

    return {
      pelvisPos: vec3(pelvX, pelvY, 0.0),
      pelvisYawDeg: shift * 8,
      pelvisPitchDeg: -2,
      pelvisRollDeg: -shift * 4,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(2, -10, loadL), protractM: 0 },
      rightScapula: { elevDeg: lerp(2, -10, loadR), protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX + loadR * 0.08, lHandY, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.65, -0.40, 0.64)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-gripX - loadL * 0.08, rHandY, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.65, -0.40, 0.64)),
        contact: 'free',
      },
      leftFoot: mkLeg(1),
      rightFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 5. exp-bar-toe-assisted-hang — Cuelgue Asistido con Puntas en Suelo/Escalón [6 steps]
// Forefeet grounded solidly atop architectural 0.36m step box directly under bar -> bend knees sinking pelvis vertically -> calm breathing spinal decompression -> press back up!
// ============================================================================
export const EXP_BAR_TOE_ASSISTED_HANG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-bar-toe-assisted-hang',
  archetype: 'suspension_hang',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.40, centerZ: 0.0, distance: 4.45 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const sink = smoothstep(0.12, 0.34, u) * (1 - smoothstep(0.76, 0.92, u))
    const breath = Math.sin(u * Math.PI * 8) * 0.015 * sink
    const boxTopY = MAT_SURFACE_Y + 0.36 // Top of studio step box!

    const pelvY = lerp(1.41, 1.37 - breath, sink)
    const gripX = 0.26

    // Forefeet anchored solidly on top of the studio step box (0.0 mm slip!)
    const mkBoxFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.13, boxTopY + rig.ankleToBallLength * 0.84, -0.06),
      ballPos: vec3(sign * 0.13, boxTopY + 0.015, 0.04),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.06, 0, 1)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, -0.02),
      pelvisYawDeg: 0,
      pelvisPitchDeg: lerp(2, 6, sink),
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 14, sink), protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, 14, sink), protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.45, -0.45, 0.77)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.45, -0.45, 0.77)),
        contact: 'pinned',
      },
      leftFoot: mkBoxFoot(1),
      rightFoot: mkBoxFoot(-1),
    }
  },
}

// ============================================================================
// 6. exp-bar-hanging-leg-flow — Elevación Controlada de Rodillas/Piernas en Barra [5 steps]
// Active bar hang -> posterior pelvic curl (pubis toward chest) -> raise knees/legs smoothly high -> 1s pause -> controlled eccentric braking descent!
// ============================================================================
export const EXP_BAR_HANGING_LEG_FLOW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-bar-hanging-leg-flow',
  archetype: 'suspension_hang',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'pullup_bar'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.44, centerZ: 0.08, distance: 4.50 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.62, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    const raise = smoothstep(0.14, 0.48, u) * (1 - smoothstep(0.66, 0.90, u))
    const pelvY = lerp(1.39, 1.42, raise)
    const pelvZ = lerp(0.0, 0.05, raise)
    const pelvPitch = lerp(-2, -22, raise) // Posterior pelvic tuck curling tailbone forward!
    const gripX = 0.27

    // Legs curl smoothly from vertical hang (+0.08, 0.28) up into crisp tucked/L-raise (+0.48, 1.32)!
    const ankY = lerp(pelvY - 0.94, 1.32, raise)
    const ankZ = lerp(0.08, 0.52, raise)

    const mkLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.10, ankY, ankZ),
      ballPos: vec3(sign * 0.10, ankY - 0.06, ankZ + 0.10),
      toeDir: vec3(0, -0.2, 0.98),
      kneePole: norm(vec3(sign * 0.06, lerp(0, 0.45, raise), 0.90)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: raise * 14, yaw: 0, roll: 0 },
      spine2: { pitch: raise * 10, yaw: 0, roll: 0 },
      spine3: { pitch: raise * 6, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -8, protractM: 0 },
      rightScapula: { elevDeg: -8, protractM: 0 },
      leftHand: {
        wristPos: vec3(gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.45, -0.40, 0.80)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-gripX, BAR_Y, 0.0),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.45, -0.40, 0.80)),
        contact: 'pinned',
      },
      leftFoot: mkLeg(1),
      rightFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 7. equip-ring-inverted-rows — Remos Invertidos en Anillas [6 steps]
// Rigid inverted plank suspended below wooden rings (heels anchored ahead!) -> scapular retract -> pull chest up to rings -> 1s pause -> controlled eccentric!
// ============================================================================
export const EQUIP_RING_INVERTED_ROWS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-ring-inverted-rows',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'rings'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.78, centerZ: 0.02, distance: 3.65 }),
  stepCueProgress: [0.02, 0.16, 0.36, 0.52, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const pull = smoothstep(0.14, 0.42, u) * (1 - smoothstep(0.56, 0.82, u))
    const footZ = 0.76
    const heelY = MAT_SURFACE_Y + rig.ankleRestHeight

    // Rigid board pivots cleanly around anchored heels (z=+0.76)!
    // Low hang: angle = 24° above floor -> pelvPitch = -66° (localY points up-back at 24°).
    // High chest-to-rings: angle = 44° above floor -> pelvPitch = -46°!
    const boardAng = degToRad(lerp(22, 43, pull))
    const legLen = 0.86
    const pelvZ = footZ - Math.cos(boardAng) * legLen
    const pelvY = heelY + Math.sin(boardAng) * legLen
    const pelvPitch = -(90 - lerp(22, 43, pull))

    // Wooden rings hang at z=-0.42, y=1.04 (dynamic straps track hand positions with 0.0mm reach!)
    const ringX = lerp(0.24, 0.30, pull)
    const ringY = 1.04
    const ringZ = -0.44

    const mkHeelFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.11, heelY, footZ),
      ballPos: vec3(sign * 0.11, heelY + 0.08, footZ + 0.06),
      toeDir: norm(vec3(0, 0.88, 0.48)),
      kneePole: norm(vec3(sign * 0.04, 0.95, 0.30)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2 * pull, yaw: 0, roll: 0 },
      spine3: { pitch: -2 * pull, yaw: 0, roll: 0 },
      neck: { pitch: 18, yaw: 0, roll: 0 },
      head: { pitch: 14, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -8, protractM: lerp(0.02, -0.025, pull) },
      rightScapula: { elevDeg: -8, protractM: lerp(0.02, -0.025, pull) },
      leftHand: {
        wristPos: vec3(ringX, ringY, ringZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.45, -0.78, -0.44)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-ringX, ringY, ringZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.45, -0.78, -0.44)),
        contact: 'free',
      },
      leftFoot: mkHeelFoot(1),
      rightFoot: mkHeelFoot(-1),
    }
  },
}

// ============================================================================
// 8. equip-ring-support-turnout — Soporte en Anillas con Giro Externo (RTO) [6 steps]
// Straight-arm Ring Support locked beside hips -> maximum scapular depression -> crisp progressive Ring Turn-Out (palms rotating forward!) -> hollow rock-steady hold!
// ============================================================================
export const EQUIP_RING_SUPPORT_TURNOUT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-ring-support-turnout',
  archetype: 'suspension_hang',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'rings'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.24, centerZ: 0.0, distance: 3.95 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u) {
    const rto = smoothstep(0.24, 0.44, u) * (1 - smoothstep(0.80, 0.94, u))
    const depress = smoothstep(0.10, 0.24, u) * (1 - smoothstep(0.84, 0.96, u))

    const pelvY = lerp(1.06, 1.11, depress)
    const ringX = lerp(0.24, 0.28, rto)
    const ringY = 1.00

    const mkLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.09, pelvY - 0.92, 0.12),
      ballPos: vec3(sign * 0.09, pelvY - 0.98, 0.22),
      toeDir: vec3(0, -0.3, 0.95),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: -4,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, -14, depress), protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, -14, depress), protractM: 0 },
      leftHand: {
        wristPos: vec3(ringX, ringY, 0.02),
        palmNormal: norm(vec3(-(1 - rto), 0, rto)),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(0.25, 0, -0.96)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-ringX, ringY, 0.02),
        palmNormal: norm(vec3(1 - rto, 0, rto)),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(-0.25, 0, -0.96)),
        contact: 'free',
      },
      leftFoot: mkLeg(1),
      rightFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 9. equip-ring-skin-the-cat — Vuelta del Gato en Anillas (Skin the Cat) [7 steps]
// Straight-arm hang -> tight knee tuck -> continuous controlled backward inversion passing between rings -> German Hang hold -> reverse tuck back to vertical hang!
// ============================================================================
interface SkinCatKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number // Continuous angle: 0° upright hang -> -90° horizontal tuck -> -180° inverted -> -328° (+32°) German Hang!
  readonly curl: number
  readonly ankY: number
  readonly ankZ: number
}

const SKIN_CAT_KEYS: readonly SkinCatKey[] = [
  // 0.00: Active straight hang below rings (y=2.04)
  { t: 0.0, pelvY: 1.20, pelvZ: 0.0, pelvPitch: 0, curl: 0, ankY: 0.28, ankZ: 0.08 },
  // 0.16: Tight knee tuck up toward chest
  { t: 0.16, pelvY: 1.44, pelvZ: -0.02, pelvPitch: -62, curl: 14, ankY: 1.44, ankZ: 0.50 },
  // 0.32: Full controlled inverted tuck passing cleanly between rings & straps (W=0.0mm!)
  { t: 0.32, pelvY: 1.88, pelvZ: 0.02, pelvPitch: -180, curl: 12, ankY: 2.38, ankZ: -0.24 },
  // 0.40: Wide controlled posterior arc descending toward German Hang
  { t: 0.40, pelvY: 1.56, pelvZ: 0.14, pelvPitch: -255, curl: 6, ankY: 1.30, ankZ: -0.44 },
  // 0.48: Smooth descent into authentic German Hang (torso angled forward, arms extended cleanly behind back!)
  { t: 0.48, pelvY: 1.22, pelvZ: 0.26, pelvPitch: -322, curl: 0, ankY: 0.32, ankZ: 0.18 },
  // 0.62: Hold 2–3 s calm German Hang shoulder stretch
  { t: 0.62, pelvY: 1.22, pelvZ: 0.26, pelvPitch: -322, curl: 0, ankY: 0.32, ankZ: 0.18 },
  // 0.70: Wide controlled posterior arc reversing back up
  { t: 0.70, pelvY: 1.56, pelvZ: 0.14, pelvPitch: -255, curl: 6, ankY: 1.30, ankZ: -0.44 },
  // 0.78: Reverse tuck curling back up through inversion!
  { t: 0.78, pelvY: 1.88, pelvZ: 0.02, pelvPitch: -180, curl: 12, ankY: 2.38, ankZ: -0.24 },
  // 0.86: Controlled front tuck unrolling smoothly back to vertical hang!
  { t: 0.86, pelvY: 1.44, pelvZ: -0.02, pelvPitch: -62, curl: 12, ankY: 1.44, ankZ: 0.50 },
  // 0.94: Returning cleanly to straight hang
  { t: 0.94, pelvY: 1.22, pelvZ: 0.0, pelvPitch: -8, curl: 2, ankY: 0.40, ankZ: 0.14 },
]

export const EQUIP_RING_SKIN_THE_CAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-ring-skin-the-cat',
  archetype: 'suspension_hang',
  cycleDurationSec: 10.5,
  equipment: ['training_mat', 'rings'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.36, centerZ: 0.05, distance: 4.35 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.48, 0.62, 0.78, 0.92],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(SKIN_CAT_KEYS, u)
    const ringX = 0.29
    const ringY = 2.04

    const mkLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.10, k.ankY, k.ankZ),
      ballPos: vec3(sign * 0.10, Math.max(Y_BALL, k.ankY - 0.06), k.ankZ + 0.09),
      toeDir: vec3(0, -0.2, 0.98),
      kneePole: norm(vec3(sign * 0.06, k.pelvPitch < -120 && k.pelvPitch > -240 ? 0.55 : 0.25, k.pelvPitch < -120 && k.pelvPitch > -240 ? -0.82 : 0.96)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: k.curl * 0.6, yaw: 0, roll: 0 },
      spine2: { pitch: k.curl, yaw: 0, roll: 0 },
      spine3: { pitch: k.curl * 0.8, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -2, protractM: 0 },
      rightScapula: { elevDeg: -2, protractM: 0 },
      leftHand: {
        wristPos: vec3(ringX, ringY, 0.0),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.45, -0.25, -0.85)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-ringX, ringY, 0.0),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.45, -0.25, -0.85)),
        contact: 'free',
      },
      leftFoot: mkLeg(1),
      rightFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 10. exp-ring-neutral-pushup — Flexiones en Anillas con Agarre Neutro [5 steps]
// Stabilized ring plank -> controlled descent chest between wooden rings (45° elbows!) -> strong press to lockout + top RTO turn-out!
// ============================================================================
export const EXP_RING_NEUTRAL_PUSHUP_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-ring-neutral-pushup',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'rings'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: 0.0, distance: 3.30 }),
  stepCueProgress: [0.02, 0.24, 0.44, 0.68, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const low = smoothstep(0.14, 0.42, u) * (1 - smoothstep(0.54, 0.78, u))
    const rto = smoothstep(0.78, 0.88, u) * (1 - smoothstep(0.94, 0.99, u))

    const pelvY = lerp(0.50, 0.28, low)
    const pelvPitch = lerp(70, 84, low)
    const footZBall = -0.76
    const ringX = lerp(0.24, 0.27, low)
    const ringY = 0.16
    const ringZ = 0.54

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.14, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * 0.14, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, -0.04, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, 0.04),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: lerp(0.02, -0.01, low) },
      rightScapula: { elevDeg: -4, protractM: lerp(0.02, -0.01, low) },
      leftHand: {
        wristPos: vec3(ringX, ringY, ringZ),
        palmNormal: norm(vec3(-(1 - rto * 0.5), 0, rto * 0.5)),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.64, 0.14, -0.75)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-ringX, ringY, ringZ),
        palmNormal: norm(vec3(1 - rto * 0.5, 0, rto * 0.5)),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.64, 0.14, -0.75)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 11. exp-ring-body-saw — Sierra Corporal en Anillas (Body Saw) [5 steps]
// Rigid plank gripping low rings -> inhale saw entire straight body backward opening shoulder angle -> peak core tension hold -> exhale pull body cleanly back over rings!
// ============================================================================
export const EXP_RING_BODY_SAW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-ring-body-saw',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'rings'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: 0.0, distance: 3.35 }),
  stepCueProgress: [0.02, 0.24, 0.48, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const saw = smoothstep(0.14, 0.46, u) * (1 - smoothstep(0.58, 0.84, u))
    const footZBall = -0.82
    const pelvZ = lerp(0.02, -0.08, saw)
    const pelvY = lerp(0.46, 0.42, saw)
    const pelvPitch = lerp(74, 78, saw)

    // Rings glide smoothly forward ahead of head as shoulders open!
    const ringZ = lerp(0.52, 0.72, saw)
    const ringY = lerp(0.18, 0.24, saw)

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.15, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * 0.15, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, -0.04, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -4, yaw: 0, roll: 0 },
      head: { pitch: -2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 4, saw), protractM: 0.02 },
      rightScapula: { elevDeg: lerp(-4, 4, saw), protractM: 0.02 },
      leftHand: {
        wristPos: vec3(0.22, ringY, ringZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.35, -0.15, -0.92)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.22, ringY, ringZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.35, -0.15, -0.92)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 12. equip-parallettes-neutral-push — Empuje Neutro y Transición en Paralelas [6 steps]
// Neutral wrists locked atop turned ash parallettes -> deep chest-below-bars deficit pushup -> 1s pause -> lockout + protraction -> crisp tucked L-shoot-through support -> back to plank!
// ============================================================================
export const EQUIP_PARALLETTES_NEUTRAL_PUSH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-parallettes-neutral-push',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'parallettes'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.48, centerZ: 0.04, distance: 3.10 }),
  stepCueProgress: [0.02, 0.18, 0.32, 0.48, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.52: Deep deficit pushup on parallettes. 0.56..0.88: Clean elevated tucked support shoot-through between bars!
    const dip = smoothstep(0.08, 0.24, u) * (1 - smoothstep(0.36, 0.48, u))
    const shoot = smoothstep(0.56, 0.72, u) * (1 - smoothstep(0.80, 0.92, u))

    const pelvY = lerp(lerp(0.50, 0.26, dip), 0.28, shoot) + Math.sin(shoot * Math.PI) * 0.04
    const pelvZ = lerp(-0.04, 0.42, shoot)
    const pelvPitch = lerp(70, 84, dip) - shoot * 62 // Upright tucked L-support at shoot=1 (pelvPitch=8°)!

    const footZBall = -0.84
    const mkFoot = (sign: 1 | -1) => {
      const plAnk = vec3(sign * 0.14, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51)
      const lsitAnk = vec3(sign * 0.10, 0.26, 1.04)
      const midArc = Math.sin(shoot * Math.PI)
      // Feet slice swiftly forward between the parallettes into a clean L-sit (knee bend <= 128°!)
      const pos = vec3(
        lerp(plAnk.x, lsitAnk.x, shoot),
        lerp(plAnk.y, lsitAnk.y, shoot) - midArc * 0.05,
        lerp(plAnk.z, lsitAnk.z, shoot) + midArc * 0.28,
      )
      return {
        anklePos: pos,
        ballPos: vec3(pos.x, Math.max(Y_BALL, pos.y - 0.06), pos.z + 0.09),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, lerp(-0.04, 0.92, shoot), 0.38)),
        contact: shoot < 0.002 ? ('pinned' as const) : ('free' as const),
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6 * (1 - shoot), yaw: 0, roll: 0 },
      head: { pitch: -4 * (1 - shoot), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, -12, shoot), protractM: lerp(0.02, 0.0, shoot) },
      rightScapula: { elevDeg: lerp(-4, -12, shoot), protractM: lerp(0.02, 0.0, shoot) },
      leftHand: {
        wristPos: vec3(PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.60, 0.14, -0.78)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.60, 0.14, -0.78)),
        contact: 'pinned',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 13. exp-parallettes-neutral-crawl — Cuadrupedia y Desplazamiento en Paralelas [5 steps]
// Neutral wrists on parallettes, hovering tabletop knees 4cm off mat -> smooth forward-back load rock -> alternating controlled foot micro-steps + lateral weight shifts!
// ============================================================================
export const EXP_PARALLETTES_NEUTRAL_CRAWL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-parallettes-neutral-crawl',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'parallettes'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.46, centerZ: 0.08, distance: 3.00 }),
  stepCueProgress: [0.02, 0.20, 0.42, 0.66, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.20..0.52: Forward/back tabletop rock. 0.56..0.90: Alternate foot micro-steps & lateral shifts!
    const rock = Math.sin(smoothstep(0.18, 0.54, u) * Math.PI * 2) * 0.09
    const shiftPhase = smoothstep(0.56, 0.90, u) * Math.PI * 2
    const latShift = Math.sin(shiftPhase) * 0.045
    const stepL = Math.max(0, Math.sin(shiftPhase)) * 0.05
    const stepR = Math.max(0, -Math.sin(shiftPhase)) * 0.05

    const pelvY = 0.525
    const pelvZ = -0.05 + rock
    const footZBall = -0.52

    const mkHoverFoot = (sign: 1 | -1, lift: number) => ({
      anklePos: vec3(sign * 0.15, Y_BALL + rig.ankleToBallLength * 0.84 + lift, footZBall - rig.ankleToBallLength * 0.48 + lift * 0.8),
      ballPos: vec3(sign * 0.15, Y_BALL + lift, footZBall + lift * 0.8),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.05, -0.35, 0.93)),
      contact: 'free' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(latShift, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 78,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.32, 0.08, -0.94)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.32, 0.08, -0.94)),
        contact: 'pinned',
      },
      leftFoot: mkHoverFoot(1, stepL),
      rightFoot: mkHoverFoot(-1, stepR),
    }
  },
}

// ============================================================================
// 14. exp-parallettes-neutral-deficit-pushup — Flexión en Paralelas con Déficit Controlado [5 steps]
// Neutral wrists on parallettes -> slow deep controlled eccentric lowering chest below bar height -> pause with packed shoulders -> explosive clean lockout!
// ============================================================================
export const EXP_PARALLETTES_DEFICIT_PUSHUP_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-parallettes-neutral-deficit-pushup',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'parallettes'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.46, centerZ: 0.0, distance: 3.05 }),
  stepCueProgress: [0.02, 0.24, 0.46, 0.64, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Slow controlled eccentric 0.10..0.46 -> deep deficit pause 0.46..0.64 -> crisp concentric press 0.64..0.86!
    const dip = smoothstep(0.10, 0.46, u) * (1 - smoothstep(0.64, 0.84, u))
    const pelvY = lerp(0.50, 0.24, dip)
    const pelvPitch = lerp(70, 86, dip)
    const footZBall = -0.84

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.145, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * 0.145, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, -0.04, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, pelvY, -0.04),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: lerp(0.02, -0.02, dip) },
      rightScapula: { elevDeg: -6, protractM: lerp(0.02, -0.02, dip) },
      leftHand: {
        wristPos: vec3(PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.64, 0.14, -0.75)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-PARALLETTE_X, PARALLETTE_Y, PARALLETTE_Z),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.64, 0.14, -0.75)),
        contact: 'pinned',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

export const TANDA8_BAR_RINGS_PARALLETTES_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  LEON_PULLUPS_PASSIVE_HANG_3D_SPEC,
  LEON_CHINUPS_ISO_90_3D_SPEC,
  PRIMAL_PENDULUM_HANG_3D_SPEC,
  PRIMAL_ASSISTED_ONE_ARM_HANG_3D_SPEC,
  EXP_BAR_TOE_ASSISTED_HANG_3D_SPEC,
  EXP_BAR_HANGING_LEG_FLOW_3D_SPEC,
  EQUIP_RING_INVERTED_ROWS_3D_SPEC,
  EQUIP_RING_SUPPORT_TURNOUT_3D_SPEC,
  EQUIP_RING_SKIN_THE_CAT_3D_SPEC,
  EXP_RING_NEUTRAL_PUSHUP_3D_SPEC,
  EXP_RING_BODY_SAW_3D_SPEC,
  EQUIP_PARALLETTES_NEUTRAL_PUSH_3D_SPEC,
  EXP_PARALLETTES_NEUTRAL_CRAWL_3D_SPEC,
  EXP_PARALLETTES_DEFICIT_PUSHUP_3D_SPEC,
]
