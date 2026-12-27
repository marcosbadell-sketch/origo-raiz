import {
  clamp,
  degToRad,
  evalPeriodicRecord,
  lerp,
  norm,
  smoothstep,
  vec3,
  type Vec3,
} from '../../engine/biomechanics3d/math3d'
import { buildStandardCameraPresets } from '../../engine/biomechanics3d/skeleton'
import {
  MAT_SURFACE_Y,
  type ContactState,
  type ExerciseMotion3DSpec,
} from '../../engine/biomechanics3d/types'

const Y_WRIST = MAT_SURFACE_Y + 0.026
const Y_BALL = MAT_SURFACE_Y + 0.015

function stepArc(
  u: number,
  t0: number,
  t1: number,
  start: Vec3,
  end: Vec3,
  arcH: number,
): { pos: Vec3; contact: ContactState } {
  if (u < t0) return { pos: start, contact: 'pinned' }
  if (u > t1) return { pos: end, contact: 'pinned' }
  const s = clamp((u - t0) / Math.max(t1 - t0, 1e-4), 0, 1)
  const sm = smoothstep(0, 1, s)
  return {
    pos: vec3(
      lerp(start.x, end.x, sm),
      lerp(start.y, end.y, sm) + Math.sin(Math.PI * s) * arcH,
      lerp(start.z, end.z, sm),
    ),
    contact: 'swing',
  }
}

// ============================================================================
// 1. dns-hard-rolling — Volteo Segmentado (Hard Rolling) [6 steps]
// Supine (spin=180, chest UP) -> eyes+right arm lead across chest -> ribs -> pelvis drags inert legs to prone (spin=0) -> unwind cleanly back!
// ============================================================================
interface HardRollKey {
  readonly t: number
  readonly pelvSpin: number
  readonly chestLead: number
  readonly headYaw: number
  readonly rArmX: number
  readonly rArmY: number
  readonly rArmZ: number
  readonly pelvX: number
}

const HARD_ROLL_KEYS: readonly HardRollKey[] = [
  { t: 0.0, pelvSpin: 180, chestLead: 0, headYaw: 0, rArmX: 0.22, rArmY: 0.14, rArmZ: 0.84, pelvX: 0.06 },
  { t: 0.15, pelvSpin: 176, chestLead: -22, headYaw: 30, rArmX: 0.02, rArmY: 0.44, rArmZ: 0.64, pelvX: 0.06 },
  { t: 0.30, pelvSpin: 138, chestLead: -48, headYaw: 38, rArmX: -0.34, rArmY: 0.28, rArmZ: 0.44, pelvX: -0.02 },
  { t: 0.46, pelvSpin: 0, chestLead: 0, headYaw: 10, rArmX: -0.22, rArmY: 0.12, rArmZ: 0.80, pelvX: -0.18 },
  { t: 0.56, pelvSpin: 0, chestLead: 0, headYaw: 0, rArmX: -0.22, rArmY: 0.12, rArmZ: 0.80, pelvX: -0.18 },
  { t: 0.72, pelvSpin: 56, chestLead: 46, headYaw: -34, rArmX: -0.06, rArmY: 0.56, rArmZ: 0.58, pelvX: -0.08 },
  { t: 0.88, pelvSpin: 178, chestLead: 4, headYaw: -4, rArmX: 0.22, rArmY: 0.14, rArmZ: 0.84, pelvX: 0.06 },
]

export const DNS_HARD_ROLLING_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-hard-rolling',
  archetype: 'rotational_spiral',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.26, centerZ: 0.05, distance: 2.85 }),
  stepCueProgress: [0.02, 0.15, 0.30, 0.48, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(HARD_ROLL_KEYS, u)
    const spinRad = degToRad(k.pelvSpin)
    const pelvY = MAT_SURFACE_Y + 0.135 + Math.sin(spinRad) * 0.055
    const pelvZ = -0.04
    const legLen = (rig.thighLength + rig.shinLength) * 0.996
    const ankleZ = pelvZ - 0.068 - legLen
    const footSep = 0.095
    // Athlete left = +X local -> maps to (+cos(spin), +sin(spin)) in world X-Y!
    const cosS = Math.cos(spinRad)
    const sinS = Math.sin(spinRad)

    const mkInertFoot = (sign: 1 | -1) => {
      const fx = k.pelvX + sign * footSep * cosS
      const fy = Math.max(MAT_SURFACE_Y + 0.095, pelvY + sign * footSep * sinS)
      const toeDir = norm(vec3(sinS * 0.35, -cosS * 0.35, -0.88))
      return {
        anklePos: vec3(fx, fy, ankleZ),
        ballPos: vec3(fx + toeDir.x * 0.12, Math.max(Y_BALL, fy + toeDir.y * 0.12), ankleZ + toeDir.z * 0.12),
        toeDir,
        kneePole: norm(vec3(sinS, Math.max(0.05, -cosS * 0.35), 0.15)),
        contact: 'free' as const,
      }
    }

    // Left arm stays long overhead on the mat as the axis of rotation
    const lHandX = k.pelvX + 0.16 * cosS - 0.08
    const lHandY = Math.max(MAT_SURFACE_Y + 0.08, pelvY + 0.02)
    const lHandZ = 0.86

    // Segmental twist distributed smoothly across spine1..spine3
    const tw = k.chestLead
    return {
      pelvisPos: vec3(k.pelvX, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: k.pelvSpin,
      spine1: { pitch: 0, yaw: tw * 0.25, roll: 0 },
      spine2: { pitch: 0, yaw: tw * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: tw * 0.40, roll: 0 },
      neck: { pitch: 0, yaw: k.headYaw * 0.55, roll: 0 },
      head: { pitch: 0, yaw: k.headYaw * 0.45, roll: 0 },
      leftScapula: { elevDeg: 10, protractM: 0 },
      rightScapula: { elevDeg: 6, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(lHandX, lHandY, lHandZ),
        palmNormal: vec3(-cosS, -sinS, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-sinS, cosS, -0.2)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(k.rArmX, k.rArmY, k.rArmZ),
        palmNormal: norm(vec3(-0.7, -0.5, 0.2)),
        fingerDir: norm(vec3(-0.35, 0.25, 0.90)),
        elbowPole: norm(vec3(0.4, 0.5, -0.7)),
        contact: 'free',
      },
      leftFoot: mkInertFoot(1),
      rightFoot: mkInertFoot(-1),
    }
  },
}

// ============================================================================
// 2. dns-quadruped-rocking — Balanceo en Cuadrupedia [6 steps]
// Hands pinned under shoulders, knees resting steadily on mat, smooth neutral-spine rock back to heels & glide forward!
// ============================================================================
interface QuadRockKey {
  readonly t: number
  readonly pelvZ: number
  readonly pelvY: number
  readonly pelvPitch: number
}

const QUAD_ROCK_KEYS: readonly QuadRockKey[] = [
  { t: 0.0, pelvZ: -0.20, pelvY: 0.51, pelvPitch: 90 },
  { t: 0.20, pelvZ: -0.34, pelvY: 0.48, pelvPitch: 95 },
  { t: 0.38, pelvZ: -0.47, pelvY: 0.42, pelvPitch: 103 },
  { t: 0.52, pelvZ: -0.47, pelvY: 0.42, pelvPitch: 103 },
  { t: 0.72, pelvZ: -0.14, pelvY: 0.52, pelvPitch: 88 },
  { t: 0.88, pelvZ: -0.20, pelvY: 0.51, pelvPitch: 90 },
]

export const DNS_QUADRUPED_ROCKING_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-quadruped-rocking',
  archetype: 'primal_locomotion',
  cycleDurationSec: 5.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.40, centerZ: -0.10, distance: 2.65 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.50, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(QUAD_ROCK_KEYS, u)
    // Knees stay resting steadily on mat while straight arms glide hips cleanly back toward heels!
    const ankleZ = -0.64
    const ankleY = MAT_SURFACE_Y + 0.068
    const handZ = 0.32
    const handX = 0.18
    const footX = 0.14

    const mkKneelFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, ankleY, ankleZ),
      ballPos: vec3(sign * footX, Y_BALL, ankleZ - rig.ankleToBallLength * 0.88),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(sign * 0.08, -0.35, 0.94)),
      contact: 'pinned' as const,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -12, yaw: 0, roll: 0 },
      head: { pitch: -10, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0.08, 0, 1),
        elbowPole: norm(vec3(0.25, 0.12, -0.95)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.08, 0, 1),
        elbowPole: norm(vec3(-0.25, 0.12, -0.95)),
        contact: 'pinned',
      },
      leftFoot: mkKneelFoot(1),
      rightFoot: mkKneelFoot(-1),
    }
  },
}

// ============================================================================
// 3. dns-leopard-crawl — Gateo de Leopardo [6 steps]
// Hovering tabletop knees (strictly >= 10 cm above mat), flat table back, 2 contralateral steps forward + 2 back!
// ============================================================================
interface LeopardKey {
  readonly t: number
  readonly pelvZ: number
  readonly pelvY: number
}

const LEOPARD_KEYS: readonly LeopardKey[] = [
  { t: 0.0, pelvZ: -0.22, pelvY: 0.515 },
  { t: 0.15, pelvZ: -0.22, pelvY: 0.515 },
  { t: 0.34, pelvZ: -0.14, pelvY: 0.515 },
  { t: 0.52, pelvZ: -0.06, pelvY: 0.515 },
  { t: 0.72, pelvZ: -0.14, pelvY: 0.515 },
  { t: 0.90, pelvZ: -0.22, pelvY: 0.515 },
]

export const DNS_LEOPARD_CRAWL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-leopard-crawl',
  archetype: 'primal_locomotion',
  cycleDurationSec: 6.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.42, centerZ: -0.04, distance: 2.75 }),
  stepCueProgress: [0.02, 0.15, 0.30, 0.48, 0.70, 0.88],
  requiredMinKneeY: MAT_SURFACE_Y + 0.075,
  seamlessLoop: true,
  evaluate(u, rig) {
    const w = ((u % 1) + 1) % 1
    const k = evalPeriodicRecord(LEOPARD_KEYS, w)

    const lh0 = vec3(0.19, Y_WRIST, 0.25)
    const lh1 = vec3(0.19, Y_WRIST, 0.41)
    const rh0 = vec3(-0.19, Y_WRIST, 0.25)
    const rh1 = vec3(-0.19, Y_WRIST, 0.41)

    const lf0 = vec3(0.15, Y_BALL, -0.52)
    const lf1 = vec3(0.15, Y_BALL, -0.36)
    const rf0 = vec3(-0.15, Y_BALL, -0.52)
    const rf1 = vec3(-0.15, Y_BALL, -0.36)

    // Forward 2 steps (u=0.20..0.54), Reverse 2 steps back (u=0.60..0.92) -> 100% seamless!
    let rh = { pos: rh0, contact: 'pinned' as ContactState }
    let lf = { pos: lf0, contact: 'pinned' as ContactState }
    let lh = { pos: lh0, contact: 'pinned' as ContactState }
    let rf = { pos: rf0, contact: 'pinned' as ContactState }

    if (w < 0.56) {
      rh = stepArc(w, 0.20, 0.36, rh0, rh1, 0.065)
      lf = stepArc(w, 0.20, 0.36, lf0, lf1, 0.065)
      lh = stepArc(w, 0.38, 0.54, lh0, lh1, 0.065)
      rf = stepArc(w, 0.38, 0.54, rf0, rf1, 0.065)
    } else {
      lh = stepArc(w, 0.60, 0.75, lh1, lh0, 0.065)
      rf = stepArc(w, 0.60, 0.75, rf1, rf0, 0.065)
      rh = stepArc(w, 0.77, 0.92, rh1, rh0, 0.065)
      lf = stepArc(w, 0.77, 0.92, lf1, lf0, 0.065)
    }

    const mkFoot = (f: { pos: Vec3; contact: ContactState }, sign: 1 | -1) => ({
      anklePos: vec3(f.pos.x, f.pos.y + rig.ankleToBallLength * 0.78, f.pos.z - rig.ankleToBallLength * 0.62),
      ballPos: f.pos,
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.10, -0.02, 0.99)),
      contact: f.contact,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -12, yaw: 0, roll: 0 },
      head: { pitch: -10, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: lh.pos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0.08, 0, 1),
        elbowPole: norm(vec3(0.28, 0.15, -0.95)),
        contact: lh.contact,
      },
      rightHand: {
        wristPos: rh.pos,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.08, 0, 1),
        elbowPole: norm(vec3(-0.28, 0.15, -0.95)),
        contact: rh.contact,
      },
      leftFoot: mkFoot(lf, 1),
      rightFoot: mkFoot(rf, -1),
    }
  },
}

// ============================================================================
// 4. dns-deep-resting-squat — Sentadilla Profunda de Descanso [5 steps]
// Standing -> rock-bottom deep squat with flat heels -> elbows pressing knees open -> slow side-to-side ankle/hip shift -> rise cleanly!
// ============================================================================
interface DeepSquatKey {
  readonly t: number
  readonly pelvX: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly handZ: number
  readonly handY: number
  readonly handX: number
}

const DEEP_SQUAT_KEYS: readonly DeepSquatKey[] = [
  { t: 0.0, pelvX: 0.0, pelvY: 1.01, pelvZ: 0.0, pelvPitch: 3, handZ: 0.16, handY: 0.98, handX: 0.22 },
  { t: 0.22, pelvX: 0.0, pelvY: 0.37, pelvZ: -0.14, pelvPitch: 24, handZ: 0.24, handY: 0.62, handX: 0.07 },
  { t: 0.42, pelvX: 0.0, pelvY: 0.36, pelvZ: -0.14, pelvPitch: 22, handZ: 0.23, handY: 0.63, handX: 0.06 },
  { t: 0.58, pelvX: -0.065, pelvY: 0.36, pelvZ: -0.13, pelvPitch: 22, handZ: 0.23, handY: 0.63, handX: 0.06 },
  { t: 0.74, pelvX: 0.065, pelvY: 0.36, pelvZ: -0.13, pelvPitch: 22, handZ: 0.23, handY: 0.63, handX: 0.06 },
  { t: 0.86, pelvX: 0.0, pelvY: 0.37, pelvZ: -0.14, pelvPitch: 22, handZ: 0.24, handY: 0.64, handX: 0.07 },
]

export const DNS_DEEP_RESTING_SQUAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-deep-resting-squat',
  archetype: 'frontal_squat',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.86, centerZ: 0.0, distance: 3.55 }),
  stepCueProgress: [0.04, 0.22, 0.42, 0.62, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(DEEP_SQUAT_KEYS, u)
    const stanceX = 0.21
    const footYaw = degToRad(16)

    const mkFoot = (sign: 1 | -1) => {
      const toeDir = vec3(sign * Math.sin(footYaw), 0, Math.cos(footYaw))
      const ax = sign * stanceX
      const az = -0.04
      return {
        anklePos: vec3(ax, MAT_SURFACE_Y + rig.ankleRestHeight, az),
        ballPos: vec3(ax + toeDir.x * 0.12, Y_BALL, az + toeDir.z * 0.12),
        toeDir,
        kneePole: norm(vec3(sign * 0.52, 0.08, 0.85)),
        contact: 'pinned' as const,
        flatSole: true,
      }
    }

    return {
      pelvisPos: vec3(k.pelvX, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -k.pelvPitch * 0.20, yaw: 0, roll: 0 },
      spine2: { pitch: -k.pelvPitch * 0.22, yaw: 0, roll: 0 },
      spine3: { pitch: -k.pelvPitch * 0.20, yaw: 0, roll: 0 },
      neck: { pitch: -k.pelvPitch * 0.16, yaw: 0, roll: 0 },
      head: { pitch: -k.pelvPitch * 0.14, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(k.pelvX + k.handX, k.handY, k.handZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: norm(vec3(0, 0.45, 0.89)),
        elbowPole: norm(vec3(0.75, -0.58, -0.32)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(k.pelvX - k.handX, k.handY, k.handZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: norm(vec3(0, 0.45, 0.89)),
        elbowPole: norm(vec3(-0.75, -0.58, -0.32)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 5. dns-active-sphinx — Esfinge Activa (Tummy Time) [6 steps]
// Prone on mat, elbows resting cleanly under shoulders, forearms parallel flat on mat, proud thoracic extension + slow head look right/left!
// ============================================================================
interface SphinxKey {
  readonly t: number
  readonly chestArch: number
  readonly headYaw: number
  readonly scapElev: number
}

const SPHINX_KEYS: readonly SphinxKey[] = [
  { t: 0.0, chestArch: -34, headYaw: 0, scapElev: 0 },
  { t: 0.18, chestArch: -44, headYaw: 0, scapElev: -6 },
  { t: 0.36, chestArch: -52, headYaw: 0, scapElev: -10 },
  { t: 0.52, chestArch: -52, headYaw: 0, scapElev: -10 },
  { t: 0.66, chestArch: -50, headYaw: -42, scapElev: -9 },
  { t: 0.80, chestArch: -50, headYaw: 42, scapElev: -9 },
  { t: 0.92, chestArch: -38, headYaw: 0, scapElev: -4 },
]

export const DNS_ACTIVE_SPHINX_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-active-sphinx',
  archetype: 'sagittal_wave',
  cycleDurationSec: 7.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.30, centerZ: 0.05, distance: 2.65 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.50, 0.66, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SPHINX_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.125
    const pelvZ = -0.04
    const legLen = (rig.thighLength + rig.shinLength) * 0.996
    const ankleZ = pelvZ - 0.068 - legLen
    const ankleY = MAT_SURFACE_Y + 0.092

    const mkProneFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.14, ankleY, ankleZ),
      ballPos: vec3(sign * 0.14, Y_BALL, ankleZ - rig.ankleToBallLength * 0.90),
      toeDir: vec3(0, 0, -1),
      kneePole: norm(vec3(sign * 0.06, -0.08, 0.99)),
      contact: 'pinned' as const,
    })

    // Forearms lie completely flat on mat: elbows resting cleanly at y~0.06 under shoulders, wrists forward!
    const wristZ = 0.61
    const handX = 0.17

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 80,
      pelvisRollDeg: 0,
      spine1: { pitch: k.chestArch * 0.25, yaw: 0, roll: 0 },
      spine2: { pitch: k.chestArch * 0.38, yaw: 0, roll: 0 },
      spine3: { pitch: k.chestArch * 0.42, yaw: 0, roll: 0 },
      neck: { pitch: -10, yaw: k.headYaw * 0.55, roll: 0 },
      head: { pitch: -6, yaw: k.headYaw * 0.45, roll: 0 },
      leftScapula: { elevDeg: k.scapElev, protractM: 0.01 },
      rightScapula: { elevDeg: k.scapElev, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, wristZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.08, -0.80, -0.58)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, wristZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.08, -0.80, -0.58)),
        contact: 'pinned',
      },
      leftFoot: mkProneFoot(1),
      rightFoot: mkProneFoot(-1),
    }
  },
}

// ============================================================================
// 6. dns-naked-turkish-getup — Levantamiento Turco sin Peso [7 steps]
// Supine -> roll to left elbow -> tall left hand -> high hip bridge -> sweep left leg to half-kneeling -> stand tall -> smooth reverse!
// Right arm stays strictly vertical to the ceiling throughout!
// ============================================================================
interface TguKey {
  readonly t: number
  readonly pelvX: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly pelvSpin: number
  readonly pelvYaw: number
  readonly lhX: number
  readonly lhY: number
  readonly lhZ: number
  readonly lfX: number
  readonly lfY: number
  readonly lfZ: number
  readonly lfFlat: number
  readonly rfZ: number
  readonly headPitch: number
}

const TGU_KEYS: readonly TguKey[] = [
  // 0.00: Supine start (right knee bent, right arm vertical!)
  { t: 0.0, pelvX: 0.0, pelvY: 0.15, pelvZ: -0.06, pelvPitch: 88, pelvSpin: 180, pelvYaw: 0, lhX: -0.44, lhY: 0.065, lhZ: 0.24, lfX: -0.22, lfY: 0.10, lfZ: -0.86, lfFlat: 0, rfZ: -0.46, headPitch: 0 },
  // 0.13: Roll onto left forearm/elbow
  { t: 0.13, pelvX: -0.02, pelvY: 0.19, pelvZ: -0.04, pelvPitch: 62, pelvSpin: 162, pelvYaw: 0, lhX: -0.46, lhY: 0.055, lhZ: 0.24, lfX: -0.22, lfY: 0.10, lfZ: -0.86, lfFlat: 0, rfZ: -0.46, headPitch: -18 },
  // 0.25: Tall straight left hand support
  { t: 0.25, pelvX: -0.04, pelvY: 0.20, pelvZ: -0.02, pelvPitch: 44, pelvSpin: 162, pelvYaw: 0, lhX: -0.34, lhY: Y_WRIST, lhZ: 0.22, lfX: -0.22, lfY: 0.10, lfZ: -0.82, lfFlat: 0, rfZ: -0.46, headPitch: -24 },
  // 0.37: High Hip Bridge (left palm firmly planted on mat!)
  { t: 0.37, pelvX: -0.04, pelvY: 0.34, pelvZ: -0.04, pelvPitch: 68, pelvSpin: 162, pelvYaw: 0, lhX: -0.26, lhY: Y_WRIST, lhZ: 0.16, lfX: -0.20, lfY: 0.10, lfZ: -0.78, lfFlat: 0, rfZ: -0.46, headPitch: -26 },
  // 0.50: Sweep left leg back into Half-Kneeling Knight (torso upright, facing cleanly along -Z!)
  { t: 0.50, pelvX: -0.02, pelvY: 0.54, pelvZ: -0.14, pelvPitch: 6, pelvSpin: 180, pelvYaw: 0, lhX: -0.26, lhY: 0.72, lhZ: -0.16, lfX: -0.14, lfY: 0.10, lfZ: 0.26, lfFlat: 0, rfZ: -0.46, headPitch: 0 },
  // 0.65: Stand tall upright with right arm strictly vertical overhead!
  { t: 0.65, pelvX: 0.0, pelvY: 1.01, pelvZ: -0.34, pelvPitch: 3, pelvSpin: 180, pelvYaw: 0, lhX: -0.26, lhY: 0.90, lhZ: -0.34, lfX: -0.14, lfY: 0.10, lfZ: -0.34, lfFlat: 1, rfZ: -0.34, headPitch: 0 },
  // 0.78: Reverse lunge back to Half-Kneeling Knight
  { t: 0.78, pelvX: -0.02, pelvY: 0.54, pelvZ: -0.14, pelvPitch: 6, pelvSpin: 180, pelvYaw: 0, lhX: -0.26, lhY: 0.72, lhZ: -0.16, lfX: -0.14, lfY: 0.10, lfZ: 0.26, lfFlat: 0, rfZ: -0.46, headPitch: 0 },
  // 0.89: Hip bridge -> leg forward -> roll to elbow
  { t: 0.89, pelvX: -0.04, pelvY: 0.22, pelvZ: -0.02, pelvPitch: 46, pelvSpin: 162, pelvYaw: 0, lhX: -0.34, lhY: Y_WRIST, lhZ: 0.22, lfX: -0.22, lfY: 0.10, lfZ: -0.82, lfFlat: 0, rfZ: -0.46, headPitch: -20 },
]

export const DNS_TURKISH_GETUP_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-naked-turkish-getup',
  archetype: 'rotational_spiral',
  cycleDurationSec: 11.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.04, centerZ: -0.12, distance: 4.35 }),
  stepCueProgress: [0.03, 0.15, 0.27, 0.38, 0.52, 0.65, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(TGU_KEYS, u)
    const standing = smoothstep(0.42, 0.55, u) * (1 - smoothstep(0.75, 0.86, u))
    // Right shoulder world pos (spin=180 -> athlete RIGHT = +X, pelvis +Y along (0, cos(pitch), sin(pitch)))
    const pRad = degToRad(k.pelvPitch)
    const spinDiffRad = degToRad(180 - k.pelvSpin)
    const spineToSh = rig.spine1Length * 0.55 + rig.spine1Length + rig.spine2Length + rig.shoulderHeightFromSpine3
    const rShX = k.pelvX + rig.shoulderHalfWidth * Math.cos(spinDiffRad)
    const rShY = k.pelvY + Math.cos(pRad) * (spineToSh + 0.055) - Math.sin(pRad) * rig.shoulderOffsetZ - rig.shoulderHalfWidth * Math.sin(spinDiffRad) * Math.sin(pRad)
    const rShZ = k.pelvZ + Math.sin(pRad) * (spineToSh + 0.04) + Math.cos(pRad) * rig.shoulderOffsetZ
    const rWrPos = vec3(rShX, rShY + (rig.upperArmLength + rig.foreArmLength) * 1.02, rShZ)

    const rfAnkle = vec3(0.16, MAT_SURFACE_Y + rig.ankleRestHeight, k.rfZ)
    const rfToeDir = vec3(0, 0, -1)

    return {
      pelvisPos: vec3(k.pelvX, k.pelvY, k.pelvZ),
      pelvisYawDeg: k.pelvYaw,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: k.pelvSpin,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: k.headPitch * 0.5, yaw: 0, roll: 0 },
      head: { pitch: k.headPitch * 0.5, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: 6, protractM: 0 },
      leftHand: {
        wristPos: vec3(k.lhX, k.lhY, k.lhZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.7, 0, 0.7),
        elbowPole: norm(vec3(-0.6, -0.5, 0.6)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rWrPos,
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.35, 0, 0.93)),
        contact: 'free',
      },
      rightFoot: {
        anklePos: rfAnkle,
        ballPos: vec3(rfAnkle.x, Y_BALL, rfAnkle.z - 0.12),
        toeDir: rfToeDir,
        kneePole: norm(vec3(0.14, 0.72, -0.68)),
        contact: 'free',
        flatSole: true,
      },
      leftFoot: {
        anklePos: vec3(k.lfX, k.lfY, k.lfZ),
        ballPos: vec3(k.lfX, Y_BALL, k.lfZ - 0.11),
        toeDir: vec3(0, 0, -1),
        kneePole: norm(vec3(-0.22, standing > 0.5 ? 0.10 : 0.80, -0.82)),
        contact: 'free',
        flatSole: k.lfFlat > 0.5,
      },
    }
  },
}

// ============================================================================
// 7. dns-shin-box-flow — Cambio de Base 90/90 en Suelo [6 steps]
// Seated tall 90/90 -> trail knee lifts -> smooth windshield switch across center -> shin-box hip extension bridge -> sit & switch back!
// ============================================================================
interface ShinBoxKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvYaw: number
  readonly pelvPitch: number
  /** -1 = right leg front (90/90 R), 0 = center open knees UP, +1 = left leg front (90/90 L) */
  readonly sideSwitch: number
  readonly bridgeUp: number
}

const SHIN_BOX_KEYS: readonly ShinBoxKey[] = [
  { t: 0.0, pelvY: 0.15, pelvZ: -0.08, pelvYaw: -18, pelvPitch: 6, sideSwitch: -1.0, bridgeUp: 0.0 },
  { t: 0.16, pelvY: 0.16, pelvZ: -0.09, pelvYaw: -6, pelvPitch: 8, sideSwitch: -0.35, bridgeUp: 0.0 },
  { t: 0.34, pelvY: 0.15, pelvZ: -0.08, pelvYaw: 18, pelvPitch: 6, sideSwitch: 1.0, bridgeUp: 0.0 },
  { t: 0.52, pelvY: 0.48, pelvZ: 0.08, pelvYaw: 18, pelvPitch: 4, sideSwitch: 1.0, bridgeUp: 1.0 },
  { t: 0.66, pelvY: 0.48, pelvZ: 0.08, pelvYaw: 18, pelvPitch: 4, sideSwitch: 1.0, bridgeUp: 1.0 },
  { t: 0.80, pelvY: 0.15, pelvZ: -0.08, pelvYaw: 12, pelvPitch: 8, sideSwitch: 0.65, bridgeUp: 0.0 },
  { t: 0.92, pelvY: 0.15, pelvZ: -0.08, pelvYaw: -18, pelvPitch: 6, sideSwitch: -1.0, bridgeUp: 0.0 },
]

export const DNS_SHIN_BOX_FLOW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-shin-box-flow',
  archetype: 'rotational_spiral',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.62, centerZ: 0.02, distance: 3.40 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.52, 0.64, 0.82],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(SHIN_BOX_KEYS, u)
    const sw = k.sideSwitch // -1 (R front) -> 0 (open center) -> +1 (L front)
    const centerOpen = 1 - Math.abs(sw)

    // Both heels pivot smoothly on the mat while knees sweep up through center and drop to 90/90!
    // Right foot (-X side) & Left foot (+X side)
    const rAnkX = lerp(0.18, -0.40, (sw + 1) * 0.5)
    const rAnkZ = lerp(0.34, -0.26, (sw + 1) * 0.5) + centerOpen * 0.26
    const lAnkX = lerp(0.40, -0.18, (sw + 1) * 0.5)
    const lAnkZ = lerp(-0.26, 0.34, (sw + 1) * 0.5) + centerOpen * 0.26

    // Knee poles drop out/forward in 90/90 and point UP (+Y) during windshield switch!
    const rKneePole = norm(vec3(lerp(-0.78, -0.35, (sw + 1) * 0.5), 0.18 + centerOpen * 0.85, 0.62))
    const lKneePole = norm(vec3(lerp(0.35, 0.78, (sw + 1) * 0.5), 0.18 + centerOpen * 0.85, 0.62))

    // Arms counterbalance in front of chest while seated, sweeping gracefully out/down during hip-extension bridge!
    const armY = k.pelvY + 0.30 - k.bridgeUp * 0.08
    const armZ = k.pelvZ + 0.32 - k.bridgeUp * 0.22
    const armX = 0.16 + k.bridgeUp * 0.14

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: k.pelvYaw,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -2, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(armX, armY, armZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.75, -0.55, -0.35)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-armX, armY, armZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.75, -0.55, -0.35)),
        contact: 'free',
      },
      leftFoot: {
        anklePos: vec3(lAnkX, MAT_SURFACE_Y + 0.072, lAnkZ),
        ballPos: vec3(lAnkX + 0.04, Y_BALL, lAnkZ + 0.11),
        toeDir: norm(vec3(0.3, 0, 0.95)),
        kneePole: lKneePole,
        contact: 'free',
      },
      rightFoot: {
        anklePos: vec3(rAnkX, MAT_SURFACE_Y + 0.072, rAnkZ),
        ballPos: vec3(rAnkX - 0.04, Y_BALL, rAnkZ + 0.11),
        toeDir: norm(vec3(-0.3, 0, 0.95)),
        kneePole: rKneePole,
        contact: 'free',
      },
    }
  },
}

// ============================================================================
// 8. dns-full-body-cars — Círculos Articulares Controlados Globales [6 steps]
// Standing braced -> Neck CAR -> Shoulder CAR -> Thoracic CAR -> Right Hip CAR -> Neutral finish!
// ============================================================================
export const DNS_FULL_BODY_CARS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'dns-full-body-cars',
  archetype: 'rotational_spiral',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.0, distance: 3.75 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.54, 0.74, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const w = ((u % 1) + 1) % 1
    const pelvY = 1.01
    const footX = 0.135

    // Phase 2 (0.10..0.26): Neck CAR
    let headPitch = 0
    let headYaw = 0
    let headRoll = 0
    if (w >= 0.10 && w <= 0.26) {
      const a = ((w - 0.10) / 0.16) * Math.PI * 2
      headPitch = Math.cos(a) * 26
      headYaw = Math.sin(a) * 34
      headRoll = Math.sin(a) * 18
    }

    // Phase 3 (0.28..0.48): Right Shoulder 360 CAR (up front -> past ear -> back -> hip!)
    const shR = vec3(-0.175, 1.44, 0.0)
    const armLen = (rig.upperArmLength + rig.foreArmLength) * 0.90
    let rHandPos = vec3(-0.24, 0.92, 0.05)
    let rFingerDir = vec3(0, -1, 0.1)
    if (w >= 0.28 && w <= 0.48) {
      const a = ((w - 0.28) / 0.20) * Math.PI * 2
      rHandPos = vec3(
        shR.x - 0.06 - Math.sin(a * 0.5) * 0.06,
        shR.y - Math.cos(a) * armLen,
        shR.z + Math.sin(a) * armLen,
      )
      rFingerDir = norm(vec3(rHandPos.x - shR.x, rHandPos.y - shR.y, rHandPos.z - shR.z))
    }

    // Phase 4 (0.50..0.66): Thoracic Spine CAR (arms crossed at chest!)
    let spPitch = 0
    let spYaw = 0
    let spRoll = 0
    let lHandPos = vec3(0.24, 0.92, 0.05)
    if (w >= 0.49 && w <= 0.67) {
      const env = Math.sin(Math.PI * ((w - 0.49) / 0.18))
      const a = ((w - 0.50) / 0.16) * Math.PI * 2
      spPitch = (1 - Math.cos(a)) * 12 * env
      spYaw = Math.sin(a) * 26 * env
      spRoll = Math.sin(a) * 14 * env
      lHandPos = vec3(lerp(0.24, -0.06, env), lerp(0.92, 1.28, env), lerp(0.05, 0.20, env))
      rHandPos = vec3(lerp(-0.24, 0.06, env), lerp(0.92, 1.28, env), lerp(0.05, 0.22, env))
    }

    // Phase 5 (0.68..0.88): Right Hip CAR (flex up -> abduct wide -> extend behind -> close!)
    let rfAnkle = vec3(-footX, MAT_SURFACE_Y + rig.ankleRestHeight, -0.04)
    let rfKneePole = norm(vec3(-0.08, 0.05, 0.99))
    let rfContact: ContactState = 'pinned'
    let pelvX = 0
    if (w >= 0.68 && w <= 0.88) {
      const s = (w - 0.68) / 0.20
      const env = Math.sin(Math.PI * s)
      pelvX = 0.07 * env
      lHandPos = vec3(0.24 + 0.22 * env, 0.92 + 0.18 * env, 0.05)
      rHandPos = vec3(-0.24 - 0.22 * env, 0.92 + 0.18 * env, 0.05)
      const a = s * Math.PI
      rfAnkle = vec3(
        -footX - Math.sin(a) * 0.26,
        MAT_SURFACE_Y + rig.ankleRestHeight + env * 0.36,
        -0.04 + Math.cos(a) * 0.22 * env,
      )
      rfKneePole = norm(vec3(-0.15 - Math.sin(a) * 0.85, 0.45 * env, Math.cos(a) * 0.85))
      rfContact = 'free'
    }

    return {
      pelvisPos: vec3(pelvX, pelvY, 0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 2,
      pelvisRollDeg: 0,
      spine1: { pitch: spPitch * 0.25, yaw: spYaw * 0.25, roll: spRoll * 0.25 },
      spine2: { pitch: spPitch * 0.35, yaw: spYaw * 0.35, roll: spRoll * 0.35 },
      spine3: { pitch: spPitch * 0.40, yaw: spYaw * 0.40, roll: spRoll * 0.40 },
      neck: { pitch: headPitch * 0.55, yaw: headYaw * 0.55, roll: headRoll * 0.55 },
      head: { pitch: headPitch * 0.45, yaw: headYaw * 0.45, roll: headRoll * 0.45 },
      leftScapula: { elevDeg: -2, protractM: 0 },
      rightScapula: { elevDeg: -2, protractM: 0 },
      leftHand: {
        wristPos: lHandPos,
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, -1, 0.1),
        elbowPole: norm(vec3(0.45, -0.35, -0.82)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rHandPos,
        palmNormal: vec3(1, 0, 0),
        fingerDir: rFingerDir,
        elbowPole: norm(vec3(-0.45, -0.35, -0.82)),
        contact: 'free',
      },
      leftFoot: {
        anklePos: vec3(footX, MAT_SURFACE_Y + rig.ankleRestHeight, -0.04),
        ballPos: vec3(footX, Y_BALL, 0.08),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(0.08, 0.05, 0.99)),
        contact: 'pinned',
        flatSole: true,
      },
      rightFoot: {
        anklePos: rfAnkle,
        ballPos: vec3(rfAnkle.x, Math.max(Y_BALL, rfAnkle.y - 0.07), rfAnkle.z + 0.12),
        toeDir: vec3(0, 0, 1),
        kneePole: rfKneePole,
        contact: rfContact,
        flatSole: rfContact === 'pinned',
      },
    }
  },
}

// ============================================================================
// 9. exp-dns-three-month-supine — Estabilización Supina DNS de 3 Meses [6 steps]
// Supine 90/90 tabletop thighs vertical & shins horizontal -> 360 rib breathing -> arms float calmly overhead to sky -> hold!
// ============================================================================
interface ThreeMonthKey {
  readonly t: number
  readonly armsUp: number
  readonly breathPulse: number
}

const THREE_MONTH_KEYS: readonly ThreeMonthKey[] = [
  { t: 0.0, armsUp: 0.0, breathPulse: 0.0 },
  { t: 0.18, armsUp: 0.0, breathPulse: 0.0 },
  { t: 0.36, armsUp: 0.0, breathPulse: 1.0 },
  { t: 0.54, armsUp: 0.0, breathPulse: 0.15 },
  { t: 0.72, armsUp: 1.0, breathPulse: 0.65 },
  { t: 0.88, armsUp: 0.95, breathPulse: 0.25 },
]

export const EXP_DNS_THREE_MONTH_SUPINE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-dns-three-month-supine',
  archetype: 'rotational_spiral',
  cycleDurationSec: 7.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: 0.0, distance: 2.65 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(THREE_MONTH_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.115
    const pelvZ = -0.14
    // Exact 90/90 legs: thighs vertical (+Y), shins horizontal (-Z)!
    const ankleY = pelvY + rig.thighLength * 0.96
    const ankleZ = pelvZ - rig.shinLength * 0.95

    const mkTableLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.155, ankleY, ankleZ),
      ballPos: vec3(sign * 0.155, ankleY + 0.11, ankleZ - 0.04),
      toeDir: norm(vec3(0, 0.92, -0.38)),
      kneePole: norm(vec3(sign * 0.22, 0.92, 0.32)),
      contact: 'free' as const,
    })

    // Hands: rest gently on lateral lower ribs (armsUp=0) -> float smoothly up to ceiling (armsUp=1)!
    const hX = lerp(0.14 + k.breathPulse * 0.025, 0.18, k.armsUp)
    const hY = lerp(0.27 + k.breathPulse * 0.015, 0.61, k.armsUp)
    const hZ = lerp(0.08, 0.24, k.armsUp)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 4, yaw: 0, roll: 0 },
      head: { pitch: 4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // Note supine spin=180 -> athlete LEFT is -X world, athlete RIGHT is +X world!
      leftHand: {
        wristPos: vec3(-hX, hY, hZ),
        palmNormal: vec3(1, -0.2, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.7, -0.6, -0.3)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(hX, hY, hZ),
        palmNormal: vec3(-1, -0.2, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.7, -0.6, -0.3)),
        contact: 'free',
      },
      leftFoot: mkTableLeg(-1),
      rightFoot: mkTableLeg(1),
    }
  },
}

// ============================================================================
// 10. exp-dns-dead-bug-press — Bicho Muerto Contralateral [5 steps]
// Supine 90/90 arms vertical -> Right arm overhead + Left leg long -> return -> Left arm overhead + Right leg long -> return!
// ============================================================================
interface DeadBugKey {
  readonly t: number
  /** 0 = 90/90 start, 1 = Right arm overhead + Left leg extended */
  readonly reachA: number
  /** 0 = 90/90 start, 1 = Left arm overhead + Right leg extended */
  readonly reachB: number
}

const DEAD_BUG_KEYS: readonly DeadBugKey[] = [
  { t: 0.0, reachA: 0.0, reachB: 0.0 },
  { t: 0.22, reachA: 1.0, reachB: 0.0 },
  { t: 0.36, reachA: 1.0, reachB: 0.0 },
  { t: 0.52, reachA: 0.0, reachB: 0.0 },
  { t: 0.74, reachA: 0.0, reachB: 1.0 },
  { t: 0.88, reachA: 0.0, reachB: 1.0 },
]

export const EXP_DNS_DEAD_BUG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-dns-dead-bug-press',
  archetype: 'rotational_spiral',
  cycleDurationSec: 7.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.36, centerZ: 0.0, distance: 2.75 }),
  stepCueProgress: [0.02, 0.22, 0.36, 0.52, 0.76],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(DEAD_BUG_KEYS, u)
    const pelvY = MAT_SURFACE_Y + 0.115
    const pelvZ = -0.10
    const legExt = (rig.thighLength + rig.shinLength) * 0.96
    const armExt = (rig.upperArmLength + rig.foreArmLength) * 0.95

    const mkLeg = (worldSign: 1 | -1, ext: number) => {
      const ankY = lerp(pelvY + rig.thighLength * 0.95, MAT_SURFACE_Y + 0.19, ext)
      const ankZ = lerp(pelvZ - rig.shinLength * 0.94, pelvZ - legExt, ext)
      const toeDir = norm(vec3(0, lerp(0.92, 0.55, ext), lerp(-0.38, -0.84, ext)))
      return {
        anklePos: vec3(worldSign * 0.14, ankY, ankZ),
        ballPos: vec3(worldSign * 0.14, ankY + toeDir.y * 0.12, ankZ + toeDir.z * 0.12),
        toeDir,
        kneePole: norm(vec3(worldSign * 0.10, 0.96, 0.25)),
        contact: 'free' as const,
      }
    }

    const mkArm = (worldSign: 1 | -1, ext: number) => {
      const shZ = 0.28
      const wrY = lerp(pelvY + 0.50, MAT_SURFACE_Y + 0.16, ext)
      const wrZ = lerp(shZ, shZ + armExt * 0.90, ext)
      const fDir = norm(vec3(0, lerp(1, 0.12, ext), lerp(0, 0.99, ext)))
      return {
        wristPos: vec3(worldSign * 0.18, wrY, wrZ),
        palmNormal: vec3(-worldSign, 0, 0),
        fingerDir: fDir,
        elbowPole: norm(vec3(worldSign * 0.18, -0.05, -0.98)),
        contact: 'free' as const,
      }
    }

    // Supine spin=180: athlete RIGHT = +X world, athlete LEFT = -X world!
    // reachA = Right Arm (+X) + Left Leg (-X); reachB = Left Arm (-X) + Right Leg (+X)!
    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 4, yaw: 0, roll: 0 },
      head: { pitch: 4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -2, protractM: 0 },
      rightScapula: { elevDeg: -2, protractM: 0 },
      rightHand: mkArm(1, k.reachA),
      leftHand: mkArm(-1, k.reachB),
      leftFoot: mkLeg(-1, k.reachA),
      rightFoot: mkLeg(1, k.reachB),
    }
  },
}

export const TANDA2_DNS_SPECS: readonly ExerciseMotion3DSpec[] = [
  DNS_HARD_ROLLING_3D_SPEC,
  DNS_QUADRUPED_ROCKING_3D_SPEC,
  DNS_LEOPARD_CRAWL_3D_SPEC,
  DNS_DEEP_RESTING_SQUAT_3D_SPEC,
  DNS_ACTIVE_SPHINX_3D_SPEC,
  DNS_TURKISH_GETUP_3D_SPEC,
  DNS_SHIN_BOX_FLOW_3D_SPEC,
  DNS_FULL_BODY_CARS_3D_SPEC,
  EXP_DNS_THREE_MONTH_SUPINE_3D_SPEC,
  EXP_DNS_DEAD_BUG_3D_SPEC,
]
