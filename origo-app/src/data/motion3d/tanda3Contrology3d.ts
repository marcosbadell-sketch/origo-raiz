import {
  clamp,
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

const Y_WRIST = MAT_SURFACE_Y + 0.026
const Y_BALL = MAT_SURFACE_Y + 0.015

// ============================================================================
// 1. contrology-standing-rolldown — Despliegue Espinal de Pie a Plancha [6 steps]
// Standing tall -> sequential C-curl vertebra by vertebra -> hands touch mat -> walk out to long plank -> walk back -> roll up!
// ============================================================================
interface RolldownKey {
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
  readonly handY: number
  readonly footFlat: number
}

const ROLLDOWN_KEYS: readonly RolldownKey[] = [
  // 0.00: Tall standing axial grow (straight legs directly over ankles!)
  { t: 0.0, pelvY: 1.025, pelvZ: -0.74, pelvPitch: 2, s1: 0, s2: 0, s3: 0, nk: 0, hd: 0, handZ: -0.72, handY: 0.90, footFlat: 1 },
  // 0.16: Cervical + Thoracic sequential curl down
  { t: 0.16, pelvY: 0.97, pelvZ: -0.70, pelvPitch: 44, s1: 16, s2: 22, s3: 22, nk: 20, hd: 14, handZ: -0.44, handY: 0.50, footFlat: 1 },
  // 0.30: Hands reach mat ahead of feet (soft bent knees, long non-inverted spine!)
  { t: 0.30, pelvY: 0.72, pelvZ: -0.56, pelvPitch: 104, s1: 7, s2: 8, s3: 8, nk: 6, hd: 6, handZ: -0.18, handY: Y_WRIST, footFlat: 1 },
  // 0.46: Walk hands forward into RAZOR-STRAIGHT long axial High Plank (pelvPitch=72° shoulders higher than hips!)
  { t: 0.46, pelvY: 0.42, pelvZ: 0.19, pelvPitch: 72, s1: 0, s2: 0, s3: 0, nk: -4, hd: -4, handZ: 0.66, handY: Y_WRIST, footFlat: 0 },
  // 0.60: Solid 2 s High Plank hold (crown forward, heels back, crisp vertical arms!)
  { t: 0.60, pelvY: 0.42, pelvZ: 0.19, pelvPitch: 72, s1: 0, s2: 0, s3: 0, nk: -4, hd: -4, handZ: 0.66, handY: Y_WRIST, footFlat: 0 },
  // 0.76: Walk hands back toward feet -> grounded soft-knee fold
  { t: 0.76, pelvY: 0.72, pelvZ: -0.56, pelvPitch: 104, s1: 7, s2: 8, s3: 8, nk: 6, hd: 6, handZ: -0.18, handY: Y_WRIST, footFlat: 1 },
  // 0.89: Sequential lumbar-thoracic-cervical unroll back up!
  { t: 0.89, pelvY: 0.98, pelvZ: -0.71, pelvPitch: 32, s1: 14, s2: 18, s3: 18, nk: 16, hd: 12, handZ: -0.54, handY: 0.66, footFlat: 1 },
]

export const CONTROLOGY_ROLLDOWN_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-standing-rolldown',
  archetype: 'sagittal_wave',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: -0.04, distance: 3.95 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.52, 0.74, 0.89],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(ROLLDOWN_KEYS, u)
    const footZBall = -0.64
    const footX = 0.135
    const handX = 0.19
    const flat = k.footFlat

    const mkFoot = (sign: 1 | -1) => {
      const flatAnk = vec3(sign * footX, MAT_SURFACE_Y + rig.ankleRestHeight, footZBall - 0.115)
      const plankAnk = vec3(sign * footX, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51)
      return {
        anklePos: vec3(flatAnk.x, lerp(plankAnk.y, flatAnk.y, flat), lerp(plankAnk.z, flatAnk.z, flat)),
        ballPos: vec3(sign * footX, Y_BALL, footZBall),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.06, -0.15, 0.98)),
        contact: 'pinned' as const,
        flatSole: flat > 0.6,
      }
    }

    // Subtle alternating hand-walk stepping between u=0.30..0.46 and u=0.60..0.76
    const walkingOut = u > 0.30 && u < 0.46
    const walkingBack = u > 0.60 && u < 0.76
    const lLift = walkingOut ? Math.max(0, Math.sin(((u - 0.30) / 0.16) * Math.PI * 2)) * 0.05 : walkingBack ? Math.max(0, Math.sin(((u - 0.60) / 0.16) * Math.PI * 2)) * 0.05 : 0
    const rLift = walkingOut ? Math.max(0, -Math.sin(((u - 0.30) / 0.16) * Math.PI * 2)) * 0.05 : walkingBack ? Math.max(0, -Math.sin(((u - 0.60) / 0.16) * Math.PI * 2)) * 0.05 : 0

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
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, k.handY + lLift, k.handZ),
        palmNormal: k.handY <= Y_WRIST + 0.04 ? vec3(0, -1, 0) : vec3(-1, 0, 0),
        fingerDir: k.handY <= Y_WRIST + 0.04 ? vec3(0, 0, 1) : vec3(0, -1, 0.2),
        elbowPole: norm(vec3(0.28, 0.12, -0.95)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-handX, k.handY + rLift, k.handZ),
        palmNormal: k.handY <= Y_WRIST + 0.04 ? vec3(0, -1, 0) : vec3(1, 0, 0),
        fingerDir: k.handY <= Y_WRIST + 0.04 ? vec3(0, 0, 1) : vec3(0, -1, 0.2),
        elbowPole: norm(vec3(-0.28, 0.12, -0.95)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 2. contrology-shoulder-bridge — Puente Articulado con Extensión en Cadena [6 steps]
// Supine feet planted -> sequential peel up into diagonal bridge -> extend Right leg long -> switch Left leg long -> sequential roll down!
// ============================================================================
interface BridgeKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvPitch: number
  readonly s1: number
  readonly s2: number
  readonly s3: number
  readonly rExt: number
  readonly lExt: number
}

const BRIDGE_KEYS: readonly BridgeKey[] = [
  { t: 0.0, pelvY: 0.13, pelvPitch: 90, s1: 0, s2: 0, s3: 0, rExt: 0, lExt: 0 },
  { t: 0.16, pelvY: 0.34, pelvPitch: 114, s1: 0, s2: 5, s3: 11, rExt: 0, lExt: 0 },
  { t: 0.28, pelvY: 0.36, pelvPitch: 116, s1: 0, s2: 6, s3: 12, rExt: 0, lExt: 0 },
  { t: 0.44, pelvY: 0.36, pelvPitch: 116, s1: 0, s2: 6, s3: 12, rExt: 1, lExt: 0 },
  { t: 0.54, pelvY: 0.36, pelvPitch: 116, s1: 0, s2: 6, s3: 12, rExt: 0, lExt: 0 },
  { t: 0.68, pelvY: 0.36, pelvPitch: 116, s1: 0, s2: 6, s3: 12, rExt: 0, lExt: 1 },
  { t: 0.80, pelvY: 0.34, pelvPitch: 114, s1: 0, s2: 5, s3: 11, rExt: 0, lExt: 0 },
  { t: 0.92, pelvY: 0.13, pelvPitch: 90, s1: 0, s2: 0, s3: 0, rExt: 0, lExt: 0 },
]

export const CONTROLOGY_SHOULDER_BRIDGE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-shoulder-bridge',
  archetype: 'sagittal_wave',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.36, centerZ: -0.05, distance: 2.85 }),
  stepCueProgress: [0.02, 0.16, 0.28, 0.44, 0.68, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(BRIDGE_KEYS, u)
    const pelvZ = -0.10
    const footX = 0.135
    const plantedAnkZ = -0.54
    const plantedAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    // Supine spin=180: athlete RIGHT = +X world, athlete LEFT = -X world!
    const mkBridgeFoot = (worldSign: 1 | -1, rawExt: number) => {
      const ext = rawExt < 0.015 ? 0 : rawExt
      const ankY = lerp(plantedAnkY, 0.62, ext)
      const ankZ = lerp(plantedAnkZ, -0.92, ext)
      const toeDir = norm(vec3(0, lerp(0, 0.32, ext), -1))
      return {
        anklePos: vec3(worldSign * footX, ankY, ankZ),
        ballPos: vec3(worldSign * footX, ext === 0 ? Y_BALL : Math.max(Y_BALL, ankY + toeDir.y * 0.12), ankZ - 0.11),
        toeDir,
        kneePole: norm(vec3(worldSign * 0.06, 0.96, -0.26)),
        contact: ext === 0 ? ('pinned' as const) : ('free' as const),
        flatSole: ext === 0,
      }
    }

    // Arms pressing palms long on the mat by the hips!
    return {
      pelvisPos: vec3(0, k.pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: k.s1, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.s3 > 4 ? 8 : 2, yaw: 0, roll: 0 },
      head: { pitch: k.s3 > 4 ? 2 : 2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(-0.22, Y_WRIST + 0.02, -0.24),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(-0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(0.22, Y_WRIST + 0.02, -0.24),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightFoot: mkBridgeFoot(1, k.rExt),
      leftFoot: mkBridgeFoot(-1, k.lExt),
    }
  },
}

// ============================================================================
// 3. contrology-swan-dive — Vuelo del Cisne en Cadena Posterior [6 steps]
// Prone hands under shoulders -> smooth thoracic peel up into proud long Swan arch (soft elbows by ribs!) -> controlled roll down!
// ============================================================================
interface SwanKey {
  readonly t: number
  readonly arch: number
  readonly pelvPitch: number
  readonly scapElev: number
}

const SWAN_KEYS: readonly SwanKey[] = [
  { t: 0.0, arch: -6, pelvPitch: 89, scapElev: 2 },
  { t: 0.16, arch: -16, pelvPitch: 87, scapElev: -6 },
  { t: 0.36, arch: -48, pelvPitch: 80, scapElev: -12 },
  { t: 0.56, arch: -48, pelvPitch: 80, scapElev: -12 },
  { t: 0.76, arch: -18, pelvPitch: 87, scapElev: -6 },
  { t: 0.90, arch: -6, pelvPitch: 89, scapElev: 2 },
]

export const CONTROLOGY_SWAN_DIVE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-swan-dive',
  archetype: 'sagittal_wave',
  cycleDurationSec: 6.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: 0.05, distance: 2.75 }),
  stepCueProgress: [0.02, 0.16, 0.36, 0.54, 0.76, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SWAN_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.06
    const legLen = (rig.thighLength + rig.shinLength) * 0.996
    const ankleZ = pelvZ - 0.068 - legLen

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.13, MAT_SURFACE_Y + 0.092, ankleZ),
      ballPos: vec3(sign * 0.13, Y_BALL, ankleZ - rig.ankleToBallLength * 0.90),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(sign * 0.06, -0.08, 0.99)),
      contact: 'pinned' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: k.arch * 0.25, yaw: 0, roll: 0 },
      spine2: { pitch: k.arch * 0.38, yaw: 0, roll: 0 },
      spine3: { pitch: k.arch * 0.42, yaw: 0, roll: 0 },
      neck: { pitch: -10, yaw: 0, roll: 0 },
      head: { pitch: -6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: k.scapElev, protractM: 0 },
      rightScapula: { elevDeg: k.scapElev, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.22, Y_WRIST, 0.36),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0.06, 0, 1),
        elbowPole: norm(vec3(0.22, 0.55, -0.80)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-0.22, Y_WRIST, 0.36),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.06, 0, 1),
        elbowPole: norm(vec3(-0.22, 0.55, -0.80)),
        contact: 'pinned',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 4. contrology-swimming — Nado Contralateral en Suelo [6 steps]
// Prone long overhead arms + straight legs -> crisp contralateral diagonal arm/leg flutter with rock-steady pelvis!
// ============================================================================
export const CONTROLOGY_SWIMMING_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-swimming',
  archetype: 'sagittal_wave',
  cycleDurationSec: 6.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.28, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.52, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const w = ((u % 1) + 1) % 1
    // Smooth active hover window u=0.10..0.86 with 3 full alternating contralateral beats!
    const hover = smoothstep(0.06, 0.16, w) * (1 - smoothstep(0.84, 0.94, w))
    const osc = Math.sin(((w - 0.12) / 0.74) * Math.PI * 5) * hover

    const rArmUp = Math.max(0, osc) * 0.18 + hover * 0.08
    const lArmUp = Math.max(0, -osc) * 0.18 + hover * 0.08
    const lLegUp = Math.max(0, osc) * 0.20 + hover * 0.07
    const rLegUp = Math.max(0, -osc) * 0.20 + hover * 0.07

    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.06
    const legLen = (rig.thighLength + rig.shinLength) * 0.992
    const ankleZ = pelvZ - 0.068 - legLen

    const mkSwimLeg = (sign: 1 | -1, lift: number) => {
      const ay = MAT_SURFACE_Y + 0.095 + lift
      return {
        anklePos: vec3(sign * 0.13, ay, ankleZ),
        ballPos: vec3(sign * 0.13, Math.max(Y_BALL, ay - 0.04), ankleZ - 0.12),
        toeDir: vec3(0, -0.2, -0.98),
        kneePole: norm(vec3(sign * 0.04, -0.1, 0.99)),
        contact: 'free' as const,
      }
    }

    const mkSwimArm = (sign: 1 | -1, lift: number) => ({
      wristPos: vec3(sign * 0.18, MAT_SURFACE_Y + 0.085 + lift, 0.84),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(0, 0.15, 0.98),
      elbowPole: norm(vec3(sign * 0.35, -0.15, -0.92)),
      contact: 'free' as const,
    })

    const arch = -16 * hover - 4
    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 88,
      pelvisRollDeg: 0,
      spine1: { pitch: arch * 0.25, yaw: 0, roll: 0 },
      spine2: { pitch: arch * 0.35, yaw: 0, roll: 0 },
      spine3: { pitch: arch * 0.40, yaw: 0, roll: 0 },
      neck: { pitch: -10 * hover, yaw: 0, roll: 0 },
      head: { pitch: -6 * hover, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: 6, protractM: 0.01 },
      rightScapula: { elevDeg: 6, protractM: 0.01 },
      leftHand: mkSwimArm(1, lArmUp),
      rightHand: mkSwimArm(-1, rArmUp),
      leftFoot: mkSwimLeg(1, lLegUp),
      rightFoot: mkSwimLeg(-1, rLegUp),
    }
  },
}

// ============================================================================
// 5. contrology-the-saw — La Sierra Espiral [6 steps]
// Seated tall wide V-legs, arms in T-cross -> twist right -> articulate forward reaching left pinky past right foot -> tall center -> left side!
// ============================================================================
interface SawKey {
  readonly t: number
  readonly twist: number
  readonly dive: number
}

const SAW_KEYS: readonly SawKey[] = [
  { t: 0.0, twist: 0, dive: 0 },
  { t: 0.14, twist: -46, dive: 0 },
  { t: 0.28, twist: -48, dive: 1.0 },
  { t: 0.40, twist: -48, dive: 1.0 },
  { t: 0.54, twist: 0, dive: 0 },
  { t: 0.68, twist: 46, dive: 0 },
  { t: 0.82, twist: 48, dive: 1.0 },
  { t: 0.92, twist: 20, dive: 0.2 },
]

export const CONTROLOGY_THE_SAW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-the-saw',
  archetype: 'rotational_spiral',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.54, centerZ: 0.12, distance: 3.15 }),
  stepCueProgress: [0.02, 0.14, 0.28, 0.39, 0.54, 0.78],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SAW_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.22
    const legLen = (rig.thighLength + rig.shinLength) * 0.985
    const spreadRad = degToRad(24)

    const mkSeatedVFoot = (sign: 1 | -1) => {
      const ax = sign * (0.095 + Math.sin(spreadRad) * legLen)
      const az = pelvZ + Math.cos(spreadRad) * legLen
      return {
        anklePos: vec3(ax, MAT_SURFACE_Y + 0.092, az),
        ballPos: vec3(ax + sign * 0.02, MAT_SURFACE_Y + 0.195, az + 0.04),
        toeDir: norm(vec3(sign * 0.15, 0.94, 0.30)),
        kneePole: norm(vec3(sign * 0.15, 0.96, 0.22)),
        contact: 'pinned' as const,
      }
    }

    // Arms follow T-cross rotation and saw diagonally forward + back when diving!
    const armLen = (rig.upperArmLength + rig.foreArmLength) * 0.92
    const twRad = degToRad(k.twist)
    const shY = pelvY + 0.44 - k.dive * 0.16
    const shZ = pelvZ + k.dive * 0.24

    // Left arm starts at (+armLen, shY, shZ); rotates by twRad around Y, and reaches toward right foot (-X, +Z) when twisting right (twist < 0)!
    const reachRight = clamp(-k.twist / 46, 0, 1) * k.dive
    const reachLeft = clamp(k.twist / 46, 0, 1) * k.dive

    const lArmBase = vec3(
      Math.cos(twRad) * (0.17 + armLen),
      shY,
      shZ - Math.sin(twRad) * (0.17 + armLen),
    )
    const rArmBase = vec3(
      -Math.cos(twRad) * (0.17 + armLen),
      shY,
      shZ + Math.sin(twRad) * (0.17 + armLen),
    )

    const lHandPos = vec3(
      lerp(lArmBase.x, -0.34, reachRight),
      lerp(lArmBase.y, 0.24, reachRight) + reachLeft * 0.08,
      lerp(lArmBase.z, 0.50, reachRight) - reachLeft * 0.12,
    )
    const rHandPos = vec3(
      lerp(rArmBase.x, 0.34, reachLeft),
      lerp(rArmBase.y, 0.24, reachLeft) + reachRight * 0.08,
      lerp(rArmBase.z, 0.50, reachLeft) - reachRight * 0.12,
    )

    const flex = k.dive * 44
    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 4 + k.dive * 14,
      pelvisRollDeg: 0,
      spine1: { pitch: flex * 0.28, yaw: k.twist * 0.28, roll: 0 },
      spine2: { pitch: flex * 0.36, yaw: k.twist * 0.36, roll: 0 },
      spine3: { pitch: flex * 0.36, yaw: k.twist * 0.36, roll: 0 },
      neck: { pitch: k.dive * 14, yaw: k.twist * 0.12, roll: 0 },
      head: { pitch: k.dive * 10, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: lHandPos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(lHandPos.x, lHandPos.y - shY, lHandPos.z - shZ)),
        elbowPole: norm(vec3(0.2, -0.6, -0.78)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rHandPos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(rHandPos.x, rHandPos.y - shY, rHandPos.z - shZ)),
        elbowPole: norm(vec3(-0.2, -0.6, -0.78)),
        contact: 'free',
      },
      leftFoot: mkSeatedVFoot(1),
      rightFoot: mkSeatedVFoot(-1),
    }
  },
}

// ============================================================================
// 6. contrology-side-bend-arch — Arco Lateral de la Pantera [6 steps]
// Side-sitting on right hip (hand planted, knees stacked) -> explosive elastic side-plank rainbow arch with left arm sweeping overhead -> smooth descent!
// ============================================================================
interface SideBendKey {
  readonly t: number
  readonly lift: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly lateralArch: number
}

const SIDE_BEND_KEYS: readonly SideBendKey[] = [
  { t: 0.0, lift: 0.0, pelvY: 0.23, pelvZ: -0.06, pelvPitch: 38, lateralArch: 0 },
  { t: 0.18, lift: 0.45, pelvY: 0.44, pelvZ: 0.0, pelvPitch: 62, lateralArch: 10 },
  { t: 0.38, lift: 1.0, pelvY: 0.62, pelvZ: 0.04, pelvPitch: 80, lateralArch: 20 },
  { t: 0.56, lift: 1.0, pelvY: 0.62, pelvZ: 0.04, pelvPitch: 80, lateralArch: 20 },
  { t: 0.78, lift: 0.25, pelvY: 0.31, pelvZ: -0.04, pelvPitch: 48, lateralArch: 4 },
  { t: 0.92, lift: 0.0, pelvY: 0.23, pelvZ: -0.06, pelvPitch: 38, lateralArch: 0 },
]

export const CONTROLOGY_SIDE_BEND_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'contrology-side-bend-arch',
  archetype: 'rotational_spiral',
  cycleDurationSec: 7.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: 0.02, distance: 3.15 }),
  stepCueProgress: [0.02, 0.18, 0.38, 0.54, 0.78, 0.92],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SIDE_BEND_KEYS, u)
    // Left side faces DOWN (-Y) on mat: pelvisAxialSpin = -90 deg -> CHEST FACES -X DIRECTLY TOWARD CAMERA!
    // Supporting Left hand planted solidly directly under Left shoulder (0.0 mm error!)
    const supportHand = vec3(0.0, Y_WRIST, 0.42)
    const footZ = -0.68

    // Top Right arm starts resting lightly over top knee -> sweeps UP -> long overhead rainbow arc past ear toward +Z!
    const topArmAngle = lerp(-0.82, 0.26, k.lift) * Math.PI * 0.5
    const pRad = degToRad(k.pelvPitch)
    const rShY = k.pelvY + Math.cos(pRad) * 0.35 + Math.sin(pRad) * 0.172
    const rShZ = k.pelvZ + Math.sin(pRad) * 0.35 - Math.cos(pRad) * 0.172
    const rWr = vec3(
      -0.06,
      rShY + Math.sin(topArmAngle) * 0.46,
      rShZ + Math.cos(topArmAngle) * 0.48,
    )

    const mkSideFoot = (zOff: number, xOff: number) => ({
      anklePos: vec3(xOff, MAT_SURFACE_Y + rig.ankleRestHeight, footZ + zOff),
      ballPos: vec3(xOff - 0.08, Y_BALL, footZ + zOff + 0.05),
      toeDir: norm(vec3(-0.85, 0, 0.52)),
      kneePole: norm(vec3(-0.92, 0.35, 0.15)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: -90,
      spine1: { pitch: 0, yaw: 0, roll: k.lateralArch * 0.30 },
      spine2: { pitch: 0, yaw: 0, roll: k.lateralArch * 0.35 },
      spine3: { pitch: 0, yaw: 0, roll: k.lateralArch * 0.35 },
      neck: { pitch: 0, yaw: 0, roll: k.lateralArch * 0.20 },
      head: { pitch: 0, yaw: 14 * k.lift, roll: k.lateralArch * 0.15 },
      leftScapula: { elevDeg: -8, protractM: 0 },
      rightScapula: { elevDeg: 10 * k.lift, protractM: 0 },
      leftHand: {
        wristPos: supportHand,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.42, 0.08, -0.90)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: rWr,
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(0, Math.sin(topArmAngle), Math.cos(topArmAngle))),
        elbowPole: norm(vec3(0.35, 0.72, -0.60)),
        contact: 'free',
      },
      leftFoot: mkSideFoot(0.0, 0.06),
      rightFoot: mkSideFoot(0.08, -0.06),
    }
  },
}

// ============================================================================
// 7. exp-contrology-spine-stretch — Estiramiento Espinal Frontal [6 steps]
// Seated vertical pelvis, straight legs forward, arms parallel -> sequential C-curve over imaginary ball -> rebuild tall against wall!
// ============================================================================
interface SpineStretchKey {
  readonly t: number
  readonly cCurve: number
}

const SPINE_STRETCH_KEYS: readonly SpineStretchKey[] = [
  { t: 0.0, cCurve: 0.0 },
  { t: 0.16, cCurve: 0.25 },
  { t: 0.36, cCurve: 0.92 },
  { t: 0.54, cCurve: 1.0 },
  { t: 0.72, cCurve: 0.85 },
  { t: 0.88, cCurve: 0.05 },
]

export const EXP_CONTROLOGY_SPINE_STRETCH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-contrology-spine-stretch',
  archetype: 'sagittal_wave',
  cycleDurationSec: 7.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.54, centerZ: 0.12, distance: 3.0 }),
  stepCueProgress: [0.02, 0.16, 0.36, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SPINE_STRETCH_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.24
    const legLen = (rig.thighLength + rig.shinLength) * 0.985
    const ankZ = pelvZ + legLen

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.15, MAT_SURFACE_Y + 0.092, ankZ),
      ballPos: vec3(sign * 0.15, MAT_SURFACE_Y + 0.20, ankZ + 0.03),
      toeDir: norm(vec3(0, 0.96, 0.28)),
      kneePole: norm(vec3(sign * 0.05, 0.98, 0.18)),
      contact: 'pinned' as const,
    })

    // Arms glide strictly forward parallel to mat as upper back rounds into C-curve!
    const wrY = lerp(0.56, 0.34, k.cCurve)
    const wrZ = lerp(0.32, 0.58, k.cCurve)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 3 + k.cCurve * 8,
      pelvisRollDeg: 0,
      spine1: { pitch: k.cCurve * 14, yaw: 0, roll: 0 },
      spine2: { pitch: k.cCurve * 22, yaw: 0, roll: 0 },
      spine3: { pitch: k.cCurve * 24, yaw: 0, roll: 0 },
      neck: { pitch: k.cCurve * 22, yaw: 0, roll: 0 },
      head: { pitch: k.cCurve * 16, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 * k.cCurve },
      rightScapula: { elevDeg: -4, protractM: 0.02 * k.cCurve },
      leftHand: {
        wristPos: vec3(0.18, wrY, wrZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.3, -0.7, -0.65)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.18, wrY, wrZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.3, -0.7, -0.65)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 8. exp-contrology-spine-twist — Torsión Espinal Sentada en Eje Largo [6 steps]
// Seated tall legs glued together, arms wide in T-cross -> pure axial thoracic twist right -> center -> left (0mm hip/heel slide!)
// ============================================================================
interface SpineTwistKey {
  readonly t: number
  readonly yaw: number
}

const SPINE_TWIST_KEYS: readonly SpineTwistKey[] = [
  { t: 0.0, yaw: 0 },
  { t: 0.14, yaw: 0 },
  { t: 0.30, yaw: -46 },
  { t: 0.42, yaw: -46 },
  { t: 0.56, yaw: 0 },
  { t: 0.74, yaw: 46 },
  { t: 0.86, yaw: 46 },
]

export const EXP_CONTROLOGY_SPINE_TWIST_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-contrology-spine-twist',
  archetype: 'rotational_spiral',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: 0.08, distance: 3.15 }),
  stepCueProgress: [0.02, 0.14, 0.30, 0.42, 0.56, 0.76],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SPINE_TWIST_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.22
    const legLen = (rig.thighLength + rig.shinLength) * 0.985
    const ankZ = pelvZ + legLen

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.095, MAT_SURFACE_Y + 0.092, ankZ),
      ballPos: vec3(sign * 0.095, MAT_SURFACE_Y + 0.20, ankZ + 0.03),
      toeDir: norm(vec3(0, 0.96, 0.28)),
      kneePole: norm(vec3(sign * 0.04, 0.98, 0.18)),
      contact: 'pinned' as const,
    })

    const twRad = degToRad(k.yaw)
    const span = 0.17 + (rig.upperArmLength + rig.foreArmLength) * 0.90
    const shY = pelvY + 0.46
    const lWr = vec3(Math.cos(twRad) * span, shY, pelvZ - Math.sin(twRad) * span)
    const rWr = vec3(-Math.cos(twRad) * span, shY, pelvZ + Math.sin(twRad) * span)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 3,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: k.yaw * 0.28, roll: 0 },
      spine2: { pitch: 0, yaw: k.yaw * 0.36, roll: 0 },
      spine3: { pitch: 0, yaw: k.yaw * 0.36, roll: 0 },
      neck: { pitch: 0, yaw: k.yaw * 0.10, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: lWr,
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(Math.cos(twRad), 0, -Math.sin(twRad))),
        elbowPole: norm(vec3(-Math.sin(twRad), -0.4, -Math.cos(twRad))),
        contact: 'free',
      },
      rightHand: {
        wristPos: rWr,
        palmNormal: vec3(0, -1, 0),
        fingerDir: norm(vec3(-Math.cos(twRad), 0, Math.sin(twRad))),
        elbowPole: norm(vec3(Math.sin(twRad), -0.4, -Math.cos(twRad))),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 9. exp-contrology-breaststroke-glide — Brazada Torácica en Extensión Larga [6 steps]
// Prone hover -> arms shoot straight forward -> huge wide breaststroke sweep to hips lifting sternum proud -> fold back by shoulders!
// ============================================================================
interface BreaststrokeKey {
  readonly t: number
  readonly handX: number
  readonly handY: number
  readonly handZ: number
  readonly arch: number
}

const BREASTSTROKE_KEYS: readonly BreaststrokeKey[] = [
  { t: 0.0, handX: 0.24, handY: 0.14, handZ: 0.38, arch: -10 },
  { t: 0.18, handX: 0.16, handY: 0.18, handZ: 0.84, arch: -12 },
  { t: 0.38, handX: 0.56, handY: 0.24, handZ: 0.34, arch: -24 },
  { t: 0.58, handX: 0.28, handY: 0.24, handZ: -0.06, arch: -34 },
  { t: 0.76, handX: 0.34, handY: 0.16, handZ: 0.36, arch: -18 },
  { t: 0.90, handX: 0.24, handY: 0.14, handZ: 0.38, arch: -10 },
]

export const EXP_CONTROLOGY_BREASTSTROKE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-contrology-breaststroke-glide',
  archetype: 'sagittal_wave',
  cycleDurationSec: 6.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.28, centerZ: 0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.38, 0.58, 0.76, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(BREASTSTROKE_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.06
    const legLen = (rig.thighLength + rig.shinLength) * 0.996
    const ankleZ = pelvZ - 0.068 - legLen

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.13, MAT_SURFACE_Y + 0.092, ankleZ),
      ballPos: vec3(sign * 0.13, Y_BALL, ankleZ - rig.ankleToBallLength * 0.90),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(sign * 0.06, -0.08, 0.99)),
      contact: 'pinned' as const,
    })

    const mkArm = (sign: 1 | -1) => {
      const fDir = norm(vec3(sign * (k.handX - 0.17), 0, k.handZ - 0.32))
      return {
        wristPos: vec3(sign * k.handX, k.handY, k.handZ),
        palmNormal: vec3(-sign * 0.5, -0.85, 0),
        fingerDir: fDir,
        elbowPole: norm(vec3(sign * 0.65, 0.35, -0.65)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 87,
      pelvisRollDeg: 0,
      spine1: { pitch: k.arch * 0.25, yaw: 0, roll: 0 },
      spine2: { pitch: k.arch * 0.35, yaw: 0, roll: 0 },
      spine3: { pitch: k.arch * 0.40, yaw: 0, roll: 0 },
      neck: { pitch: -10, yaw: 0, roll: 0 },
      head: { pitch: -6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -8, protractM: 0 },
      rightScapula: { elevDeg: -8, protractM: 0 },
      leftHand: mkArm(1),
      rightHand: mkArm(-1),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 10. exp-contrology-corkscrew-control — Espiral Pélvica Supina Controlada [6 steps]
// Supine arms anchored on mat, legs glued together straight vertical -> controlled pelvic circle right-down-left-up, then reverse!
// ============================================================================
export const EXP_CONTROLOGY_CORKSCREW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-contrology-corkscrew-control',
  archetype: 'rotational_spiral',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: -0.06, distance: 3.30 }),
  stepCueProgress: [0.02, 0.16, 0.30, 0.46, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    const w = ((u % 1) + 1) % 1
    // First half (0.04..0.48): clockwise circle (tilt right -> sweep low -> up left -> center)
    // Second half (0.52..0.96): counter-clockwise circle (tilt left -> sweep low -> up right -> center)
    let tiltX = 0
    let dropZ = 0
    if (w >= 0.04 && w <= 0.48) {
      const s = (w - 0.04) / 0.44
      const a = s * Math.PI * 2
      tiltX = Math.sin(a) * 0.28 // right (+X in supine) -> left (-X)
      dropZ = (1 - Math.cos(a)) * 0.24
    } else if (w >= 0.52 && w <= 0.96) {
      const s = (w - 0.52) / 0.44
      const a = s * Math.PI * 2
      tiltX = -Math.sin(a) * 0.28
      dropZ = (1 - Math.cos(a)) * 0.24
    }

    const pelvY = MAT_SURFACE_Y + 0.115
    const pelvZ = -0.10
    const legLen = (rig.thighLength + rig.shinLength) * 0.975
    // Legs stick straight UP (+Y) tilting by (tiltX, -dropZ)
    const dir = norm(vec3(tiltX, 0.92 - dropZ * 0.65, -0.10 - dropZ * 1.45))

    const mkLeg = (worldSign: 1 | -1) => {
      const ax = worldSign * 0.085 + dir.x * legLen
      const ay = pelvY + dir.y * legLen
      const az = pelvZ + dir.z * legLen
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax, ay + 0.11, az - 0.04),
        toeDir: norm(vec3(dir.x, dir.y, dir.z - 0.2)),
        kneePole: norm(vec3(dir.x, dir.y + 0.4, dir.z + 0.85)),
        contact: 'free' as const,
      }
    }

    const pelvRollTilt = -tiltX * 26 // slight pelvic lift opposite the tilt, scapulae stay pinned!
    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180 + pelvRollTilt,
      spine1: { pitch: 0, yaw: -pelvRollTilt * 0.45, roll: 0 },
      spine2: { pitch: 0, yaw: -pelvRollTilt * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: -pelvRollTilt * 0.20, roll: 0 },
      neck: { pitch: 4, yaw: 0, roll: 0 },
      head: { pitch: 4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(-0.24, Y_WRIST + 0.02, -0.24),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(-0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(0.24, Y_WRIST + 0.02, -0.24),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(0.65, 0.25, 0.70)),
        contact: 'pinned',
      },
      rightFoot: mkLeg(1),
      leftFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 11. exp-contrology-mermaid-arch — Arco Lateral de la Sirena en Suelo [7 steps]
// Seated Z-sit tall -> raise left arm straight up by ear -> deep wide lateral C-arch right resting right hand on mat -> rebuild tall!
// ============================================================================
interface MermaidKey {
  readonly t: number
  readonly armUp: number
  readonly sideArch: number
}

const MERMAID_KEYS: readonly MermaidKey[] = [
  { t: 0.0, armUp: 0.0, sideArch: 0.0 },
  { t: 0.16, armUp: 1.0, sideArch: 0.0 },
  { t: 0.34, armUp: 1.0, sideArch: 1.0 },
  { t: 0.50, armUp: 1.0, sideArch: 1.0 },
  { t: 0.66, armUp: 1.0, sideArch: 0.92 },
  { t: 0.80, armUp: 0.85, sideArch: 0.0 },
  { t: 0.92, armUp: 0.0, sideArch: 0.0 },
]

export const EXP_CONTROLOGY_MERMAID_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-contrology-mermaid-arch',
  archetype: 'rotational_spiral',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.64, centerZ: 0.0, distance: 3.35 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.46, 0.60, 0.78, 0.92],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(MERMAID_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.06
    // Z-sit: right shin in front (-X/+Z), left shin folded to left side (+X/-Z)!
    const archDeg = k.sideArch * 28 // positive roll bends right ear/shoulder toward -X (right)!

    // Right support hand rests solidly on mat (slides smoothly out during deep arch keeping open elbow!)
    const rHandPos = vec3(-0.36 - k.sideArch * 0.18, Y_WRIST, pelvZ + 0.04)
    // Left arm starts resting lightly on mat (+0.34) -> rises tall by left ear -> wide graceful overhead rainbow arch!
    const lHandPos = vec3(
      lerp(lerp(0.34, 0.22, k.armUp), -0.14, k.sideArch),
      lerp(lerp(Y_WRIST + 0.04, 1.02, k.armUp), 0.99, k.sideArch),
      pelvZ + 0.04,
    )

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 4,
      pelvisRollDeg: k.sideArch * 3,
      spine1: { pitch: 0, yaw: 0, roll: archDeg * 0.30 },
      spine2: { pitch: 0, yaw: 0, roll: archDeg * 0.35 },
      spine3: { pitch: 0, yaw: 0, roll: archDeg * 0.35 },
      neck: { pitch: 0, yaw: 0, roll: archDeg * 0.22 },
      head: { pitch: 0, yaw: 0, roll: archDeg * 0.18 },
      leftScapula: { elevDeg: 8 * k.armUp, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      rightHand: {
        wristPos: rHandPos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-1, 0, 0.2),
        elbowPole: norm(vec3(-0.2, -0.3, -0.92)),
        contact: 'free',
      },
      leftHand: {
        wristPos: lHandPos,
        palmNormal: norm(vec3(-0.7, -0.7, 0)),
        fingerDir: norm(vec3(-0.2 - k.sideArch * 0.85, 0.95 - k.sideArch * 0.4, 0)),
        elbowPole: norm(vec3(0.4, 0.6, -0.68)),
        contact: 'free',
      },
      rightFoot: {
        anklePos: vec3(0.18, MAT_SURFACE_Y + 0.072, 0.30),
        ballPos: vec3(0.24, Y_BALL, 0.36),
        toeDir: norm(vec3(0.7, 0, 0.7)),
        kneePole: norm(vec3(-0.78, 0.22, 0.58)),
        contact: 'pinned',
      },
      leftFoot: {
        anklePos: vec3(0.36, MAT_SURFACE_Y + 0.072, -0.26),
        ballPos: vec3(0.44, Y_BALL, -0.34),
        toeDir: norm(vec3(0.7, 0, -0.7)),
        kneePole: norm(vec3(0.82, 0.22, 0.52)),
        contact: 'pinned',
      },
    }
  },
}

export const TANDA3_CONTROLOGY_SPECS: readonly ExerciseMotion3DSpec[] = [
  CONTROLOGY_ROLLDOWN_3D_SPEC,
  CONTROLOGY_SHOULDER_BRIDGE_3D_SPEC,
  CONTROLOGY_SWAN_DIVE_3D_SPEC,
  CONTROLOGY_SWIMMING_3D_SPEC,
  CONTROLOGY_THE_SAW_3D_SPEC,
  CONTROLOGY_SIDE_BEND_3D_SPEC,
  EXP_CONTROLOGY_SPINE_STRETCH_3D_SPEC,
  EXP_CONTROLOGY_SPINE_TWIST_3D_SPEC,
  EXP_CONTROLOGY_BREASTSTROKE_3D_SPEC,
  EXP_CONTROLOGY_CORKSCREW_3D_SPEC,
  EXP_CONTROLOGY_MERMAID_3D_SPEC,
]
