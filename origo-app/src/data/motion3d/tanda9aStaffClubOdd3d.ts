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
  type OrigoRigSpec,
} from '../../engine/biomechanics3d/types'

const Y_BALL = MAT_SURFACE_Y + 0.015

function mkPinnedStandFoot(
  rig: OrigoRigSpec,
  x: number,
  z: number,
  toeOutRad: number,
) {
  const sinT = Math.sin(toeOutRad)
  const cosT = Math.cos(toeOutRad)
  const toeDir = norm(vec3(sinT, 0, cosT))
  const ankleY = MAT_SURFACE_Y + rig.ankleRestHeight
  const ballX = x + sinT * rig.ankleToBallLength
  const ballZ = z + cosT * rig.ankleToBallLength
  return {
    anklePos: vec3(x, ankleY, z),
    ballPos: vec3(ballX, Y_BALL, ballZ),
    toeDir,
    kneePole: norm(vec3(sinT * 1.15, 0.04, cosT)),
    contact: 'pinned' as const,
    flatSole: true,
  }
}

function mkMarchFoot(
  rig: OrigoRigSpec,
  sign: 1 | -1,
  xBase: number,
  strideZ: number,
  liftY: number,
) {
  const ankleY = MAT_SURFACE_Y + rig.ankleRestHeight + liftY
  const ballY = Y_BALL + liftY * 0.88
  return {
    anklePos: vec3(sign * xBase, ankleY, strideZ),
    ballPos: vec3(sign * xBase, ballY, strideZ + rig.ankleToBallLength),
    toeDir: vec3(0, 0, 1),
    kneePole: norm(vec3(sign * 0.06, 0.05, 0.99)),
    contact: 'free' as const,
    flatSole: liftY < 0.008,
  }
}

// ============================================================================
// 1. equip-staff-pass-windmill — Pases de Palo y Espiral de Hombros [6 steps]
// Wide-grip front-to-back shoulder dislocate pass-through -> return -> flowing right & left 3D windmill spirals with soft opposite knee bend!
// ============================================================================
interface StaffPassKey {
  readonly t: number
  readonly lX: number
  readonly lY: number
  readonly lZ: number
  readonly rX: number
  readonly rY: number
  readonly rZ: number
  readonly yaw: number
  readonly pelvX: number
  readonly pelvY: number
}

const STAFF_PASS_KEYS: readonly StaffPassKey[] = [
  // 0.00: Front of thighs, wide symmetrical grip
  { t: 0.0, lX: 0.44, lY: 0.96, lZ: 0.24, rX: -0.44, rY: 0.96, rZ: 0.24, yaw: 0, pelvX: 0, pelvY: 0.94 },
  // 0.12: Overhead symmetrical pass
  { t: 0.12, lX: 0.44, lY: 1.76, lZ: 0.04, rX: -0.44, rY: 1.76, rZ: 0.04, yaw: 0, pelvX: 0, pelvY: 0.95 },
  // 0.22: Clean arc down behind lower back
  { t: 0.22, lX: 0.44, lY: 1.06, lZ: -0.24, rX: -0.44, rY: 1.06, rZ: -0.24, yaw: 0, pelvX: 0, pelvY: 0.94 },
  // 0.34: Smooth return overhead to front
  { t: 0.34, lX: 0.44, lY: 1.76, lZ: 0.04, rX: -0.44, rY: 1.76, rZ: 0.04, yaw: 0, pelvX: 0, pelvY: 0.95 },
  // 0.44: Back at front ready for spiral windmill
  { t: 0.44, lX: 0.44, lY: 0.98, lZ: 0.24, rX: -0.44, rY: 0.98, rZ: 0.24, yaw: 0, pelvX: 0, pelvY: 0.94 },
  // 0.56: Right arm rises high, left wraps low -> thoracic spiral + weight shift right!
  { t: 0.56, lX: 0.38, lY: 1.02, lZ: 0.22, rX: -0.34, rY: 1.78, rZ: -0.06, yaw: 20, pelvX: -0.06, pelvY: 0.90 },
  // 0.66: Sweep behind torso transitioning sides
  { t: 0.66, lX: 0.42, lY: 1.24, lZ: -0.24, rX: -0.42, rY: 1.24, rZ: -0.24, yaw: 0, pelvX: 0, pelvY: 0.93 },
  // 0.78: Left arm rises high, right wraps low -> mirror spiral left + weight shift left!
  { t: 0.78, lX: 0.34, lY: 1.78, lZ: -0.06, rX: -0.38, rY: 1.02, rZ: 0.22, yaw: -20, pelvX: 0.06, pelvY: 0.90 },
  // 0.90: Flow cleanly back to wide front stance
  { t: 0.90, lX: 0.44, lY: 1.02, lZ: 0.24, rX: -0.44, rY: 1.02, rZ: 0.24, yaw: 0, pelvX: 0, pelvY: 0.94 },
]

export const EQUIP_STAFF_PASS_WINDMILL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-staff-pass-windmill',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.5,
  equipment: ['training_mat', 'wooden_staff'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.12, centerZ: 0.0, distance: 3.70 }),
  stepCueProgress: [0.06, 0.22, 0.36, 0.56, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(STAFF_PASS_KEYS, u)
    return {
      pelvisPos: vec3(k.pelvX, k.pelvY, 0.0),
      pelvisYawDeg: k.yaw * 0.25,
      pelvisPitchDeg: 0,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: k.yaw * 0.25, roll: 0 },
      spine2: { pitch: 0, yaw: k.yaw * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: k.yaw * 0.35, roll: 0 },
      neck: { pitch: 0, yaw: -k.yaw * 0.4, roll: 0 },
      head: { pitch: 0, yaw: -k.yaw * 0.4, roll: 0 },
      leftScapula: { elevDeg: 0, protractM: 0 },
      rightScapula: { elevDeg: 0, protractM: 0 },
      leftHand: {
        wristPos: vec3(k.lX, k.lY, k.lZ),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(0.75, -0.35, -0.55)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(k.rX, k.rY, k.rZ),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(-0.75, -0.35, -0.55)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.22, -0.05, degToRad(10)),
      rightFoot: mkPinnedStandFoot(rig, -0.22, -0.05, degToRad(-10)),
    }
  },
}

// ============================================================================
// 2. exp-staff-seated-thoracic-spiral — Espiral Torácica Sentado con Palo [6 steps]
// Cross-legged rooted tall seat -> grow vertically -> thoracic spiral right + diagonal side-bend -> unwind center -> mirror spiral & side-bend left!
// ============================================================================
export const EXP_STAFF_SEATED_THORACIC_SPIRAL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-staff-seated-thoracic-spiral',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'wooden_staff'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.48, centerZ: 0.04, distance: 2.75 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.48, 0.64, 0.82],
  seamlessLoop: true,
  evaluate(u) {
    // 0.20..0.58: Rotate RIGHT (-yaw) + subtle right side-bend (-roll). 0.68..0.96: Mirror LEFT!
    const rotR = smoothstep(0.20, 0.34, u) * (1 - smoothstep(0.54, 0.64, u))
    const bendR = smoothstep(0.36, 0.48, u) * (1 - smoothstep(0.52, 0.60, u))
    const rotL = smoothstep(0.68, 0.80, u) * (1 - smoothstep(0.90, 0.98, u))
    const bendL = smoothstep(0.78, 0.86, u) * (1 - smoothstep(0.90, 0.96, u))

    const yawDeg = (rotL - rotR) * 46
    const rollDeg = (bendL - bendR) * 18
    const yawRad = degToRad(yawDeg)
    const rollRad = degToRad(rollDeg)

    // Wide staff held calmly in front of upper chest following ribcage yaw & subtle lateral tilt!
    const cx = Math.sin(rollRad) * -0.06
    const cy = 0.56
    const cz = 0.14
    const halfSpan = 0.39
    const dx = Math.cos(yawRad) * Math.cos(rollRad) * halfSpan
    const dy = Math.sin(rollRad) * halfSpan
    const dz = -Math.sin(yawRad) * halfSpan

    const lWrist = vec3(cx + dx, cy - dy, cz + dz)
    const rWrist = vec3(cx - dx, cy + dy, cz - dz)

    return {
      pelvisPos: vec3(0, 0.145, -0.04),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 0,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: yawDeg * 0.20, roll: rollDeg * 0.25 },
      spine2: { pitch: 0, yaw: yawDeg * 0.42, roll: rollDeg * 0.40 },
      spine3: { pitch: 0, yaw: yawDeg * 0.38, roll: rollDeg * 0.35 },
      neck: { pitch: 0, yaw: yawDeg * 0.22, roll: 0 },
      head: { pitch: 0, yaw: yawDeg * 0.22, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: lWrist,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.65, -0.58, -0.48)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rWrist,
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.65, -0.58, -0.48)),
        contact: 'free',
      },
      leftFoot: {
        anklePos: vec3(-0.08, MAT_SURFACE_Y + 0.065, 0.30),
        ballPos: vec3(-0.18, Y_BALL, 0.27),
        toeDir: norm(vec3(-0.92, 0, -0.38)),
        kneePole: norm(vec3(0.88, 0.08, 0.46)),
        contact: 'pinned',
        flatSole: false,
      },
      rightFoot: {
        anklePos: vec3(0.08, MAT_SURFACE_Y + 0.065, 0.42),
        ballPos: vec3(0.18, Y_BALL, 0.39),
        toeDir: norm(vec3(0.92, 0, -0.38)),
        kneePole: norm(vec3(-0.88, 0.08, 0.46)),
        contact: 'pinned',
        flatSole: false,
      },
    }
  },
}

// ============================================================================
// 3. exp-staff-good-morning-spiral — Bisagra de Cadera (Good Morning) con Palo [6 steps]
// Wooden staff held vertically against 3 spine contact points (occiput, mid-back, sacrum) -> clean hip hinge -> peak hamstring tension -> glute drive upright -> hand swap!
// ============================================================================
export const EXP_STAFF_GOOD_MORNING_SPIRAL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-staff-good-morning-spiral',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'wooden_staff'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.0, distance: 3.30 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.46, 0.62, 0.80],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Rep 1 (Right hand high, Left hand lumbar): 0.14..0.60. Swap hands cleanly: 0.62..0.72. Rep 2 (Left high, Right lumbar): 0.72..0.96!
    const hinge1 = smoothstep(0.16, 0.40, u) * (1 - smoothstep(0.48, 0.62, u))
    const hinge2 = smoothstep(0.74, 0.84, u) * (1 - smoothstep(0.88, 0.98, u))
    const hinge = Math.max(hinge1, hinge2)
    const swap = smoothstep(0.62, 0.72, u) * (1 - smoothstep(0.94, 0.99, u))

    const pelvY = lerp(0.94, 0.85, hinge)
    const pelvZ = lerp(0.0, -0.22, hinge)
    const pelvPitch = lerp(0, 56, hinge)
    const pRad = degToRad(pelvPitch)

    // Rotate 3-point staff grip points strictly in pelvis/spine frame so staff stays glued to sacrum + thoracic + occiput!
    const toWorld = (lx: number, ly: number, lz: number) =>
      vec3(
        lx,
        pelvY + ly * Math.cos(pRad) - lz * Math.sin(pRad),
        pelvZ + ly * Math.sin(pRad) + lz * Math.cos(pRad),
      )

    const topRight = toWorld(-0.08, 0.60, -0.10)
    const botLeft = toWorld(0.08, 0.04, -0.12)
    const topLeft = toWorld(0.08, 0.60, -0.10)
    const botRight = toWorld(-0.08, 0.04, -0.12)

    const swapArc = Math.sin(swap * Math.PI)
    const rWrist = vec3(
      lerp(topRight.x, botRight.x, swap) - swapArc * 0.22,
      lerp(topRight.y, botRight.y, swap),
      lerp(topRight.z, botRight.z, swap) - swapArc * 0.04,
    )
    const lWrist = vec3(
      lerp(botLeft.x, topLeft.x, swap) + swapArc * 0.22,
      lerp(botLeft.y, topLeft.y, swap),
      lerp(botLeft.z, topLeft.z, swap) - swapArc * 0.04,
    )

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: lWrist,
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(0.84, lerp(-0.35, 0.45, swap), -0.38)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rWrist,
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(-0.84, lerp(0.45, -0.35, swap), -0.38)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.14, -0.05, degToRad(4)),
      rightFoot: mkPinnedStandFoot(rig, -0.14, -0.05, degToRad(-4)),
    }
  },
}

// ============================================================================
// 4. equip-clubbell-shield-mill — Molino y Halo con Maza (Clubbell Shield Cast) [7 steps]
// Sternum Order Guard -> lateral shoulder cast -> tight 3D halo behind head -> drive elbow forward back to guard -> crisp hand switch -> symmetrical Left Shield Cast!
// ============================================================================
interface ShieldMillKey {
  readonly t: number
  readonly rX: number
  readonly rY: number
  readonly rZ: number
  readonly lX: number
  readonly lY: number
  readonly lZ: number
  readonly yaw: number
}

const SHIELD_MILL_KEYS: readonly ShieldMillKey[] = [
  // 0.00: Right hand Order Guard in front of sternum, Left hand active counterbalance
  { t: 0.0, rX: -0.05, rY: 1.24, rZ: 0.25, lX: 0.27, lY: 1.08, lZ: 0.20, yaw: 0 },
  // 0.14: Cast right clubbell laterally toward right shoulder opening chest
  { t: 0.14, rX: -0.26, rY: 1.38, rZ: 0.14, lX: 0.28, lY: 1.12, lZ: 0.24, yaw: -16 },
  // 0.28: Tight high halo behind head (centrifugal drop behind back!)
  { t: 0.28, rX: -0.04, rY: 1.56, rZ: -0.08, lX: 0.30, lY: 1.14, lZ: 0.24, yaw: -8 },
  // 0.42: Pull elbow forward & down returning across left ribcage
  { t: 0.42, rX: 0.06, rY: 1.28, rZ: 0.24, lX: 0.28, lY: 1.08, lZ: 0.20, yaw: 12 },
  // 0.52: Receive cleanly in Order Guard + brief hand-off pause
  { t: 0.52, rX: -0.04, rY: 1.24, rZ: 0.26, lX: 0.04, lY: 1.24, lZ: 0.26, yaw: 0 },
  // 0.64: Left hand casts laterally toward left shoulder (right arm free balance!)
  { t: 0.64, rX: -0.28, rY: 1.12, rZ: 0.24, lX: 0.26, lY: 1.38, lZ: 0.14, yaw: 16 },
  // 0.78: Left high halo behind head
  { t: 0.78, rX: -0.30, rY: 1.14, rZ: 0.24, lX: 0.04, lY: 1.56, lZ: -0.08, yaw: 8 },
  // 0.90: Pull left elbow forward back to central Order Guard!
  { t: 0.90, rX: -0.04, rY: 1.24, rZ: 0.26, lX: 0.04, lY: 1.24, lZ: 0.26, yaw: -8 },
]

export const EQUIP_CLUBBELL_SHIELD_MILL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-clubbell-shield-mill',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.5,
  equipment: ['training_mat', 'clubbell'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.06, centerZ: 0.04, distance: 3.55 }),
  stepCueProgress: [0.02, 0.14, 0.28, 0.42, 0.52, 0.64, 0.80],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SHIELD_MILL_KEYS, u)
    return {
      pelvisPos: vec3(0, 0.93, 0.0),
      pelvisYawDeg: k.yaw * 0.25,
      pelvisPitchDeg: 0,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: k.yaw * 0.25, roll: 0 },
      spine2: { pitch: 0, yaw: k.yaw * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: k.yaw * 0.35, roll: 0 },
      neck: { pitch: 0, yaw: -k.yaw * 0.35, roll: 0 },
      head: { pitch: 0, yaw: -k.yaw * 0.35, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(k.lX, k.lY, k.lZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.55, -0.58, 0.60)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(k.rX, k.rY, k.rZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.55, -0.58, 0.60)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.18, -0.05, degToRad(10)),
      rightFoot: mkPinnedStandFoot(rig, -0.18, -0.05, degToRad(-10)),
    }
  },
}

// ============================================================================
// 5. exp-clubbell-order-squat — Sentadilla en Posición de Orden con Maza [5 steps]
// Vertical clubbell braced tightly in front of sternum (elbows anchored to ribs) -> deep heels-glued upright squat -> controlled bottom pause -> clean vertical stand!
// ============================================================================
export const EXP_CLUBBELL_ORDER_SQUAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-clubbell-order-squat',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'clubbell'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.94, centerZ: 0.04, distance: 3.45 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.62, 0.82],
  seamlessLoop: true,
  evaluate(u, rig) {
    const sq = smoothstep(0.14, 0.44, u) * (1 - smoothstep(0.64, 0.86, u))
    const pelvY = lerp(0.94, 0.44, sq)
    const pelvZ = lerp(0.0, -0.16, sq)
    const pelvPitch = lerp(0, 16, sq)

    // Stacked neutral grip strictly vertical in front of sternum!
    const chestY = pelvY + 0.30
    const chestZ = pelvZ + 0.26

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2 * sq, yaw: 0, roll: 0 },
      spine3: { pitch: -2 * sq, yaw: 0, roll: 0 },
      neck: { pitch: -4 * sq, yaw: 0, roll: 0 },
      head: { pitch: -4 * sq, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.02, chestY + 0.05, chestZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.42, -0.84, -0.34)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.02, chestY - 0.04, chestZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.42, -0.84, -0.34)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.20, -0.05, degToRad(14)),
      rightFoot: mkPinnedStandFoot(rig, -0.20, -0.05, degToRad(-14)),
    }
  },
}

// ============================================================================
// 6. exp-clubbell-pendulum-swing — Oscilación Pendular con Maza [5 steps]
// Clean posterior hip hinge loading clubbell between thighs -> explosive hip drive floating clubbell up to chest height -> vertical plank lock -> rhythmic re-hinge!
// ============================================================================
export const EXP_CLUBBELL_PENDULUM_SWING_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-clubbell-pendulum-swing',
  archetype: 'prop_coupled',
  cycleDurationSec: 7.5,
  equipment: ['training_mat', 'clubbell'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.10, distance: 3.55 }),
  stepCueProgress: [0.04, 0.24, 0.44, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 2 crisp pendulum swings per cycle! 0 = deep hinge back, 1 = floating chest-level swing peak
    const swing = 0.5 - 0.5 * Math.cos(u * Math.PI * 4)
    const pelvY = lerp(0.80, 0.94, swing)
    const pelvZ = lerp(-0.22, 0.02, swing)
    const pelvPitch = lerp(46, 0, swing)

    // Arms stay long & straight projecting clubbell along a wide pendulum arc!
    const handY = lerp(0.60, 1.32, swing)
    const handZ = lerp(-0.04, 0.52, swing)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: lerp(-12, 0, swing), yaw: 0, roll: 0 },
      head: { pitch: lerp(-10, 0, swing), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.03, handY + 0.02, handZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.55, -0.55, -0.62)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.03, handY - 0.02, handZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.55, -0.55, -0.62)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.21, -0.05, degToRad(10)),
      rightFoot: mkPinnedStandFoot(rig, -0.21, -0.05, degToRad(-10)),
    }
  },
}

// ============================================================================
// 7. primal-offset-carry — Marcha Asimétrica con Carga (Offset Carry) [6 steps]
// Upright anti-lateral-flexion march carrying heavy bag in Right hand (left counterweight) -> controlled hand-off squat -> symmetrical upright march on Left side!
// ============================================================================
export const PRIMAL_OFFSET_CARRY_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-offset-carry',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'odd_object'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.0, distance: 3.45 }),
  stepCueProgress: [0.02, 0.16, 0.32, 0.48, 0.64, 0.82],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.54: March carrying Right (-X). 0.56..0.70: Squat hand-off R -> L. 0.72..0.94: March carrying Left (+X)!
    const swapDip = smoothstep(0.56, 0.63, u) * (1 - smoothstep(0.65, 0.72, u))
    const sideL = smoothstep(0.61, 0.67, u) * (1 - smoothstep(0.93, 0.99, u))
    const marchGate = (1 - swapDip) * smoothstep(0.06, 0.14, u) * (1 - smoothstep(0.92, 0.98, u))
    const ph = u * Math.PI * 10
    const lStride = Math.sin(ph) * 0.15 * marchGate
    const rStride = -Math.sin(ph) * 0.15 * marchGate
    const lLift = Math.max(0, Math.cos(ph)) * 0.10 * marchGate
    const rLift = Math.max(0, -Math.cos(ph)) * 0.10 * marchGate

    const pelvY = lerp(0.94, 0.68, swapDip)
    const pelvPitch = lerp(0, 26, swapDip)

    // Loaded arm hangs close to thigh; free arm floats slightly wider for 3D counterweight!
    const rWrist = vec3(
      lerp(-0.24, -0.34, sideL) + swapDip * 0.14,
      lerp(0.82, 0.90, sideL) - swapDip * 0.36,
      lerp(0.02, 0.06 + rStride * 0.5, sideL) + swapDip * 0.16,
    )
    const lWrist = vec3(
      lerp(0.34, 0.24, sideL) - swapDip * 0.14,
      lerp(0.90, 0.82, sideL) - swapDip * 0.36,
      lerp(0.06 + lStride * 0.5, 0.02, sideL) + swapDip * 0.16,
    )

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: lWrist,
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(0.45, -0.10, -0.88)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rWrist,
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(-0.45, -0.10, -0.88)),
        contact: 'free',
      },
      leftFoot: mkMarchFoot(rig, 1, 0.14, lStride - 0.04, lLift),
      rightFoot: mkMarchFoot(rig, -1, 0.14, rStride - 0.04, rLift),
    }
  },
}

// ============================================================================
// 8. equip-odd-object-shouldering — Cargada al Hombro con Objeto Irregular [7 steps]
// Grounded pickup between shins -> lap onto thighs -> tight hug regrip -> explosive triple extension onto RIGHT shoulder -> tall 1s brace -> controlled lower!
// ============================================================================
interface ShoulderingKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly rX: number
  readonly rY: number
  readonly rZ: number
  readonly lX: number
  readonly lY: number
  readonly lZ: number
}

const SHOULDERING_KEYS: readonly ShoulderingKey[] = [
  // 0.00: Deep neutral pickup gripping base of sandbag between feet
  { t: 0.0, pelvY: 0.50, pelvZ: -0.16, pelvPitch: 40, rX: -0.15, rY: 0.24, rZ: 0.20, lX: 0.15, lY: 0.24, lZ: 0.20 },
  // 0.16: Lap phase — sandbag hoisted solidly onto thighs in deep squat!
  { t: 0.16, pelvY: 0.52, pelvZ: -0.16, pelvPitch: 20, rX: -0.15, rY: 0.58, rZ: 0.26, lX: 0.15, lY: 0.58, lZ: 0.26 },
  // 0.30: Regrip — arms wrapped high & tight, proud chest
  { t: 0.30, pelvY: 0.62, pelvZ: -0.12, pelvPitch: 14, rX: -0.14, rY: 0.78, rZ: 0.28, lX: 0.14, lY: 0.78, lZ: 0.28 },
  // 0.46: Explosive hip & leg extension launching sandbag up toward right shoulder!
  { t: 0.46, pelvY: 1.005, pelvZ: 0.0, pelvPitch: 2, rX: -0.18, rY: 1.34, rZ: 0.22, lX: 0.08, lY: 1.26, lZ: 0.26 },
  // 0.60: Tall upright lockout resting sandbag cleanly on OUTER RIGHT shoulder (clear of head/neck!)
  { t: 0.60, pelvY: 1.015, pelvZ: 0.0, pelvPitch: 0, rX: -0.24, rY: 1.54, rZ: 0.12, lX: 0.28, lY: 1.06, lZ: 0.14 },
  // 0.74: Upright 1s hold resisting asymmetrical weight with hips & knees fully locked out
  { t: 0.74, pelvY: 1.015, pelvZ: 0.0, pelvPitch: 0, rX: -0.24, rY: 1.54, rZ: 0.12, lX: 0.28, lY: 1.06, lZ: 0.14 },
  // 0.88: Controlled squat descent guiding sandbag smoothly back to mat
  { t: 0.88, pelvY: 0.56, pelvZ: -0.14, pelvPitch: 32, rX: -0.15, rY: 0.44, rZ: 0.24, lX: 0.15, lY: 0.44, lZ: 0.24 },
]

export const EQUIP_ODD_OBJECT_SHOULDERING_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-odd-object-shouldering',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.5,
  equipment: ['training_mat', 'odd_object'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.04, distance: 3.65 }),
  stepCueProgress: [0.02, 0.16, 0.30, 0.46, 0.60, 0.74, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SHOULDERING_KEYS, u)
    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -k.pelvPitch * 0.25, yaw: 0, roll: 0 },
      head: { pitch: -k.pelvPitch * 0.20, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(k.lX, k.lY, k.lZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.68, -0.42, -0.60)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(k.rX, k.rY, k.rZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.68, -0.42, -0.60)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.23, -0.05, degToRad(14)),
      rightFoot: mkPinnedStandFoot(rig, -0.23, -0.05, degToRad(-14)),
    }
  },
}

// ============================================================================
// 9. equip-bear-hug-carry — Marcha Abrazo del Oso (Bear Hug Carry) [6 steps]
// Heavy sandbag compressed tightly high against chest with forearms wrapped -> upright controlled short-step march -> clean squat put-down!
// ============================================================================
export const EQUIP_BEAR_HUG_CARRY_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-bear-hug-carry',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'odd_object'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.06, distance: 3.50 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const putDown = smoothstep(0.80, 0.89, u) * (1 - smoothstep(0.92, 0.99, u))
    const marchGate = (1 - putDown) * smoothstep(0.14, 0.24, u)
    const ph = u * Math.PI * 10
    const lStride = Math.sin(ph) * 0.14 * marchGate
    const rStride = -Math.sin(ph) * 0.14 * marchGate
    const lLift = Math.max(0, Math.cos(ph)) * 0.09 * marchGate
    const rLift = Math.max(0, -Math.cos(ph)) * 0.09 * marchGate

    const pelvY = lerp(0.94, 0.54, putDown)
    const pelvPitch = lerp(0, 34, putDown)
    const handY = lerp(1.18, 0.42, putDown)
    const handZ = lerp(0.34, 0.26, putDown)

    return {
      pelvisPos: vec3(0, pelvY, -putDown * 0.14),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -putDown * 8, yaw: 0, roll: 0 },
      head: { pitch: -putDown * 6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.015 },
      rightScapula: { elevDeg: -4, protractM: 0.015 },
      leftHand: {
        wristPos: vec3(0.08, handY, handZ),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(-1, 0, 0),
        elbowPole: norm(vec3(0.86, -0.35, 0.36)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.08, handY, handZ),
        palmNormal: vec3(0, 0, -1),
        fingerDir: vec3(1, 0, 0),
        elbowPole: norm(vec3(-0.86, -0.35, 0.36)),
        contact: 'free',
      },
      leftFoot: mkMarchFoot(rig, 1, 0.15, lStride - 0.04, lLift),
      rightFoot: mkMarchFoot(rig, -1, 0.15, rStride - 0.04, rLift),
    }
  },
}

// ============================================================================
// 10. exp-odd-bilateral-farmers-march — Marcha del Granjero Bilateral con Cargas [6 steps]
// Equal bilateral heavy carry weights alongside thighs -> shoulders packed back & down -> crisp brisk upright march -> clean bilateral hinge lower!
// ============================================================================
export const EXP_ODD_BILATERAL_FARMERS_MARCH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-odd-bilateral-farmers-march',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'odd_object'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.94, centerZ: 0.02, distance: 3.40 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const putDown = smoothstep(0.80, 0.89, u) * (1 - smoothstep(0.92, 0.99, u))
    const marchGate = (1 - putDown) * smoothstep(0.14, 0.24, u)
    const ph = u * Math.PI * 10
    const lStride = Math.sin(ph) * 0.15 * marchGate
    const rStride = -Math.sin(ph) * 0.15 * marchGate
    const lLift = Math.max(0, Math.cos(ph)) * 0.10 * marchGate
    const rLift = Math.max(0, -Math.cos(ph)) * 0.10 * marchGate

    const pelvY = lerp(0.94, 0.56, putDown)
    const pelvPitch = lerp(0, 34, putDown)
    const handY = lerp(0.81, 0.36, putDown)
    const handZ = lerp(0.02, 0.14, putDown)

    return {
      pelvisPos: vec3(0, pelvY, -putDown * 0.14),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -putDown * 8, yaw: 0, roll: 0 },
      head: { pitch: -putDown * 6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -8, protractM: -0.01 },
      rightScapula: { elevDeg: -8, protractM: -0.01 },
      leftHand: {
        wristPos: vec3(0.26, handY, handZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(0.35, -0.10, -0.93)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.26, handY, handZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, -1, 0),
        elbowPole: norm(vec3(-0.35, -0.10, -0.93)),
        contact: 'free',
      },
      leftFoot: mkMarchFoot(rig, 1, 0.14, lStride - 0.04, lLift),
      rightFoot: mkMarchFoot(rig, -1, 0.14, rStride - 0.04, rLift),
    }
  },
}

// ============================================================================
// 11. exp-odd-zercher-squat — Sentadilla Zercher con Carga en Codos [5 steps]
// Heavy sandbag cradled inside inner elbow crooks against sternum (wrists neutral clasped) -> deep proud-chest Zercher squat -> active bottom brace -> strong drive up!
// ============================================================================
export const EXP_ODD_ZERCHER_SQUAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-odd-zercher-squat',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'odd_object'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.92, centerZ: 0.04, distance: 3.45 }),
  stepCueProgress: [0.02, 0.22, 0.46, 0.64, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    const sq = smoothstep(0.14, 0.46, u) * (1 - smoothstep(0.66, 0.86, u))
    const pelvY = lerp(0.94, 0.45, sq)
    const pelvZ = lerp(0.0, -0.16, sq)
    const pelvPitch = lerp(0, 18, sq)

    // Forearms form tight Zercher cradle right against sternum (fists together high, elbows down/forward!)
    const handY = pelvY + 0.34
    const handZ = pelvZ + 0.26

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -3 * sq, yaw: 0, roll: 0 },
      spine3: { pitch: -3 * sq, yaw: 0, roll: 0 },
      neck: { pitch: -5 * sq, yaw: 0, roll: 0 },
      head: { pitch: -5 * sq, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: -0.01 },
      rightScapula: { elevDeg: -6, protractM: -0.01 },
      leftHand: {
        wristPos: vec3(0.07, handY, handZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.38, -0.84, 0.38)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.07, handY, handZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.38, -0.84, 0.38)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.21, -0.05, degToRad(14)),
      rightFoot: mkPinnedStandFoot(rig, -0.21, -0.05, degToRad(-14)),
    }
  },
}

export const TANDA9A_STAFF_CLUB_ODD_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  EQUIP_STAFF_PASS_WINDMILL_3D_SPEC,
  EXP_STAFF_SEATED_THORACIC_SPIRAL_3D_SPEC,
  EXP_STAFF_GOOD_MORNING_SPIRAL_3D_SPEC,
  EQUIP_CLUBBELL_SHIELD_MILL_3D_SPEC,
  EXP_CLUBBELL_ORDER_SQUAT_3D_SPEC,
  EXP_CLUBBELL_PENDULUM_SWING_3D_SPEC,
  PRIMAL_OFFSET_CARRY_3D_SPEC,
  EQUIP_ODD_OBJECT_SHOULDERING_3D_SPEC,
  EQUIP_BEAR_HUG_CARRY_3D_SPEC,
  EXP_ODD_BILATERAL_FARMERS_MARCH_3D_SPEC,
  EXP_ODD_ZERCHER_SQUAT_3D_SPEC,
]
