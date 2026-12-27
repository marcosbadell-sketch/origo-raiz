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
  return {
    anklePos: vec3(x, ankleY, z),
    ballPos: vec3(x + sinT * rig.ankleToBallLength, Y_BALL, z + cosT * rig.ankleToBallLength),
    toeDir,
    kneePole: norm(vec3(sinT * 1.15, 0.04, cosT)),
    contact: 'pinned' as const,
    flatSole: true,
  }
}

// Ramp surface height for 11-degree concrete hill in xbot_props.mjs (center y=0.22, thickness=0.08)
function hillSurfaceY(z: number): number {
  return 0.262 + z * Math.tan(degToRad(11))
}

// ============================================================================
// 1. equip-heavy-sled-push — Empuje de Trineo Pesado [6 steps]
// Rigid 45° beam pressing hands straight into prowler sled vertical posts -> explosive alternating drive strides on forefeet -> controlled tall recovery!
// ============================================================================
export const EQUIP_HEAVY_SLED_PUSH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-heavy-sled-push',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'sled'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.78, centerZ: 0.08, distance: 3.65 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const recover = smoothstep(0.82, 0.90, u) * (1 - smoothstep(0.94, 0.99, u))
    const driveGate = (1 - recover) * smoothstep(0.08, 0.18, u)
    const ph = u * Math.PI * 10

    const pelvY = lerp(0.77, 0.92, recover)
    const pelvZ = lerp(-0.22, -0.04, recover)
    const pelvPitch = lerp(44, 18, recover)

    // Hands locked rigidly onto prowler sled posts (z = +0.50, x = ±0.24)!
    const handY = lerp(0.86, 0.96, recover)

    const mkDriveFoot = (sign: 1 | -1, phaseOff: number) => {
      const s = Math.sin(ph + phaseOff) * driveGate
      const lift = Math.max(0, Math.cos(ph + phaseOff)) * 0.13 * driveGate
      const baseZ = lerp(-0.68, -0.12, recover) + s * 0.20
      const ballY = Y_BALL + lift
      return {
        anklePos: vec3(sign * 0.15, ballY + rig.ankleToBallLength * 0.72, baseZ - rig.ankleToBallLength * 0.68),
        ballPos: vec3(sign * 0.15, ballY, baseZ),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, 0.12, 0.98)),
        contact: 'free' as const,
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
      neck: { pitch: lerp(-12, 0, recover), yaw: 0, roll: 0 },
      head: { pitch: lerp(-10, 0, recover), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0.02 },
      rightScapula: { elevDeg: -6, protractM: 0.02 },
      leftHand: {
        wristPos: vec3(0.24, handY, 0.50),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, -0.78, -0.44)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, handY, 0.50),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, -0.78, -0.44)),
        contact: 'free',
      },
      leftFoot: mkDriveFoot(1, 0),
      rightFoot: mkDriveFoot(-1, Math.PI),
    }
  },
}

// ============================================================================
// 2. equip-backward-sled-drag — Arrastre de Trineo hacia Atrás [6 steps]
// Facing sled, tall rigid backward lean holding taut sled straps -> rhythmic forefoot-to-heel backward steps with full terminal knee extension -> clean planted halt!
// ============================================================================
export const EQUIP_BACKWARD_SLED_DRAG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-backward-sled-drag',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'sled'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.88, centerZ: 0.14, distance: 3.70 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const halt = smoothstep(0.82, 0.90, u) * (1 - smoothstep(0.94, 0.99, u))
    const walkGate = (1 - halt) * smoothstep(0.08, 0.18, u)
    const ph = u * Math.PI * 10

    const pelvY = lerp(0.88, 0.94, halt)
    const pelvZ = lerp(-0.24, -0.14, halt)
    const pelvPitch = lerp(-15, -2, halt)

    const mkBackFoot = (sign: 1 | -1, phaseOff: number) => {
      // Backward drag: reaches backward (-Z) then pulls forward under hips to full terminal knee extension!
      const s = -Math.sin(ph + phaseOff) * 0.22 * walkGate
      const lift = Math.max(0, Math.cos(ph + phaseOff)) * 0.11 * walkGate
      const baseZ = pelvZ + 0.06 + s
      const ankleY = MAT_SURFACE_Y + rig.ankleRestHeight + lift
      return {
        anklePos: vec3(sign * 0.15, ankleY, baseZ),
        ballPos: vec3(sign * 0.15, Y_BALL + lift * 0.75, baseZ + rig.ankleToBallLength),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, 0.04, 0.99)),
        contact: 'free' as const,
        flatSole: lift < 0.01,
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
      neck: { pitch: 8 * (1 - halt), yaw: 0, roll: 0 },
      head: { pitch: 6 * (1 - halt), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: -0.01 },
      rightScapula: { elevDeg: -6, protractM: -0.01 },
      leftHand: {
        wristPos: vec3(0.22, 0.88, 0.04),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, -0.65, -0.62)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.22, 0.88, 0.04),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, -0.65, -0.62)),
        contact: 'free',
      },
      leftFoot: mkBackFoot(1, 0),
      rightFoot: mkBackFoot(-1, Math.PI),
    }
  },
}

// ============================================================================
// 3. equip-hand-over-hand-rope-pull — Tracción Mano sobre Mano con Cuerda [6 steps]
// Grounded athletic half-squat facing sled -> long reach forward + explosive pull to hip alternating R/L hand-over-hand with crisp thoracic rotation!
// ============================================================================
export const EQUIP_HAND_OVER_HAND_ROPE_PULL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-hand-over-hand-rope-pull',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'rope', 'sled'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.82, centerZ: 0.16, distance: 3.65 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.50, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const finish = smoothstep(0.84, 0.92, u) * (1 - smoothstep(0.95, 0.99, u))
    const pullGate = (1 - finish) * smoothstep(0.08, 0.16, u)
    const ph = u * Math.PI * 8
    const stroke = Math.sin(ph) * pullGate // +1 = Right reaches far forward, Left pulls back to hip; -1 = opposite!

    const pelvY = lerp(0.74, 0.92, finish)
    const pelvZ = lerp(-0.20, -0.14, finish)
    const pelvPitch = lerp(22, 4, finish)
    const torsoYaw = stroke * 18

    // Hands reciprocate cleanly along center rope axis (z = -0.02 .. +0.44)!
    const rZ = lerp(0.18, 0.20, finish) + stroke * 0.24
    const lZ = lerp(0.18, 0.20, finish) - stroke * 0.24
    const rX = lerp(-0.14, -0.05, Math.max(0, stroke))
    const lX = lerp(0.14, 0.05, Math.max(0, -stroke))
    const rY = lerp(0.84, 0.96, finish) + stroke * 0.06
    const lY = lerp(0.84, 0.96, finish) - stroke * 0.06

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: torsoYaw * 0.25,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: torsoYaw * 0.25, roll: 0 },
      spine2: { pitch: 0, yaw: torsoYaw * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: torsoYaw * 0.35, roll: 0 },
      neck: { pitch: -10 * (1 - finish), yaw: -torsoYaw * 0.5, roll: 0 },
      head: { pitch: -8 * (1 - finish), yaw: -torsoYaw * 0.4, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(lX, lY, lZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.60, -0.58, -0.55)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(rX, rY, rZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.60, -0.58, -0.55)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.24, -0.22, degToRad(12)),
      rightFoot: mkPinnedStandFoot(rig, -0.24, -0.22, degToRad(-12)),
    }
  },
}

// ============================================================================
// 4. equip-rope-climb — Trepa de Cuerda (Rope Climb) [7 steps]
// Reach high under vertical rope -> pull off mat -> high knee tuck -> J-hook foot lock -> stand strongly on foot clamp -> climb hands higher -> controlled hand-over-hand descent!
// ============================================================================
interface RopeClimbKey {
  readonly t: number
  readonly pelvY: number
  readonly lY: number
  readonly rY: number
  readonly ankY: number
  readonly ankZ: number
  readonly pitch: number
}

const ROPE_CLIMB_KEYS: readonly RopeClimbKey[] = [
  // 0.00: Standing grounded beneath vertical rope (z=+0.18), high grip!
  { t: 0.0, pelvY: 0.94, lY: 1.82, rY: 1.66, ankY: 0.105, ankZ: 0.06, pitch: -4 },
  // 0.14: Pull slightly off mat hanging compactly on rope
  { t: 0.14, pelvY: 1.06, lY: 1.84, rY: 1.68, ankY: 0.28, ankZ: 0.16, pitch: -8 },
  // 0.28: High knee tuck clamping J-hook feet tightly around vertical rope!
  { t: 0.28, pelvY: 1.08, lY: 1.84, rY: 1.68, ankY: 0.78, ankZ: 0.20, pitch: -16 },
  // 0.44: Stand up powerfully off clamped feet -> hips surge high up the rope!
  { t: 0.44, pelvY: 1.48, lY: 1.84, rY: 1.68, ankY: 0.78, ankZ: 0.20, pitch: -6 },
  // 0.58: Reach hands hand-over-hand high overhead while anchored on feet!
  { t: 0.58, pelvY: 1.50, lY: 2.34, rY: 2.18, ankY: 0.78, ankZ: 0.20, pitch: -4 },
  // 0.76: Controlled hand-over-hand descent easing foot clamp smoothly
  { t: 0.76, pelvY: 1.14, lY: 1.94, rY: 1.78, ankY: 0.44, ankZ: 0.18, pitch: -6 },
  // 0.92: Soft controlled touchdown back onto mat!
  { t: 0.92, pelvY: 0.95, lY: 1.82, rY: 1.66, ankY: 0.11, ankZ: 0.06, pitch: -4 },
]

export const EQUIP_ROPE_CLIMB_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-rope-climb',
  archetype: 'suspension_hang',
  cycleDurationSec: 10.0,
  equipment: ['training_mat', 'rope'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.34, centerZ: 0.08, distance: 4.55 }),
  stepCueProgress: [0.02, 0.14, 0.28, 0.44, 0.58, 0.76, 0.92],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(ROPE_CLIMB_KEYS, u)
    const ropeZ = 0.18
    return {
      pelvisPos: vec3(0, k.pelvY, 0.0),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -14, yaw: 0, roll: 0 },
      head: { pitch: -12, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.03, k.lY, ropeZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.75, -0.35, 0.56)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.03, k.rY, ropeZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.75, -0.35, 0.56)),
        contact: 'free',
      },
      leftFoot: {
        anklePos: vec3(0.05, k.ankY, k.ankZ),
        ballPos: vec3(0.03, Math.max(Y_BALL, k.ankY - 0.07), k.ankZ + 0.12),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(0.55, 0.15, 0.82)),
        contact: 'free',
        flatSole: false,
      },
      rightFoot: {
        anklePos: vec3(-0.05, k.ankY + 0.02, k.ankZ - 0.02),
        ballPos: vec3(-0.03, Math.max(Y_BALL, k.ankY - 0.05), k.ankZ + 0.10),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(-0.55, 0.15, 0.82)),
        contact: 'free',
        flatSole: false,
      },
    }
  },
}

// ============================================================================
// 5. equip-primal-rope-waves — Ondas Primales con Cuerda (Battle Rope Waves) [6 steps]
// Grounded athletic squat -> elastic hip drive into forearms -> rapid powerful alternating battle-rope waves -> crisp clean deceleration to upright stand!
// ============================================================================
export const EQUIP_PRIMAL_ROPE_WAVES_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-primal-rope-waves',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.0,
  equipment: ['training_mat', 'rope'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.86, centerZ: 0.18, distance: 3.55 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const recover = smoothstep(0.82, 0.90, u) * (1 - smoothstep(0.95, 0.99, u))
    const waveGate = (1 - recover) * smoothstep(0.08, 0.18, u)
    const ph = u * Math.PI * 16 // Crisp high-frequency alternating battle waves!
    const wL = Math.sin(ph) * waveGate
    const wR = -Math.sin(ph) * waveGate
    const hipPulse = Math.abs(Math.sin(ph)) * 0.03 * waveGate

    const pelvY = lerp(0.75 - hipPulse, 0.93, recover)
    const pelvZ = lerp(-0.20, -0.14, recover)
    const pelvPitch = lerp(22, 4, recover)

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -10 * (1 - recover), yaw: 0, roll: 0 },
      head: { pitch: -8 * (1 - recover), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.24, lerp(0.92 + wL * 0.22, 0.86, recover), lerp(0.24, 0.18, recover)),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.45, -0.78, -0.44)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, lerp(0.92 + wR * 0.22, 0.86, recover), lerp(0.24, 0.18, recover)),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.45, -0.78, -0.44)),
        contact: 'free',
      },
      leftFoot: mkPinnedStandFoot(rig, 0.23, -0.22, degToRad(12)),
      rightFoot: mkPinnedStandFoot(rig, -0.23, -0.22, degToRad(-12)),
    }
  },
}

// ============================================================================
// 6. exp-sled-harness-march — Marcha con Arnés y Trineo (Carga de Cadera) [5 steps]
// Waist harness pulling sled behind (-Z) -> rigid forward diagonal beam -> powerful long glute-driven strides + reciprocal athletic arm pump!
// ============================================================================
export const EXP_SLED_HARNESS_MARCH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-sled-harness-march',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'sled'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.86, centerZ: -0.10, distance: 3.70 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.66, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    const ph = u * Math.PI * 8
    const sL = Math.sin(ph)
    const sR = -Math.sin(ph)
    const liftL = Math.max(0, Math.cos(ph)) * 0.14
    const liftR = Math.max(0, -Math.cos(ph)) * 0.14

    const pelvY = 0.86
    const pelvZ = 0.08
    const pelvPitch = 28

    const mkMarchStride = (sign: 1 | -1, s: number, lift: number) => {
      const z = -0.10 + s * 0.30
      const ballY = Y_BALL + lift
      return {
        anklePos: vec3(sign * 0.14, ballY + rig.ankleToBallLength * 0.74, z - rig.ankleToBallLength * 0.66),
        ballPos: vec3(sign * 0.14, ballY, z),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, 0.10, 0.99)),
        contact: 'free' as const,
        flatSole: lift < 0.01,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: sL * 6,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: -sL * 3, roll: 0 },
      spine2: { pitch: 0, yaw: -sL * 5, roll: 0 },
      spine3: { pitch: 0, yaw: -sL * 5, roll: 0 },
      neck: { pitch: -10, yaw: 0, roll: 0 },
      head: { pitch: -8, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // Reciprocal athletic arm swing (Left arm forward when Right leg drives forward!)
      leftHand: {
        wristPos: vec3(0.24, 1.00 - sL * 0.16, 0.28 - sL * 0.24),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.32, -0.58, -0.75)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, 1.00 + sL * 0.16, 0.28 + sL * 0.24),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.32, -0.58, -0.75)),
        contact: 'free',
      },
      leftFoot: mkMarchStride(1, sL, liftL),
      rightFoot: mkMarchStride(-1, sR, liftR),
    }
  },
}

// ============================================================================
// 7. exp-seated-rope-pull — Tracción de Cuerda Sentado (Sin Carga Lumbar) [5 steps]
// Seated tall directly on mat with extended stationary legs -> continuous hand-over-hand rope pulls driving elbow back to ribs with crisp thoracic rotation!
// ============================================================================
export const EXP_SEATED_ROPE_PULL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-seated-rope-pull',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'rope'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.44, centerZ: 0.16, distance: 3.15 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.66, 0.86],
  seamlessLoop: true,
  evaluate(u) {
    const ph = u * Math.PI * 8
    const stroke = Math.sin(ph) * smoothstep(0.06, 0.16, u) // +1 = Right reaches forward, Left pulls to ribs!
    const torsoYaw = stroke * 20

    const rZ = 0.12 + stroke * 0.18
    const lZ = 0.12 - stroke * 0.18
    const rX = lerp(-0.18, -0.05, Math.max(0, stroke))
    const lX = lerp(0.18, 0.05, Math.max(0, -stroke))
    const handY = 0.41

    const mkSeatedLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.20, MAT_SURFACE_Y + 0.08, 0.64),
      ballPos: vec3(sign * 0.20, MAT_SURFACE_Y + 0.16, 0.72),
      toeDir: norm(vec3(sign * 0.06, 0.82, 0.56)),
      kneePole: norm(vec3(sign * 0.10, 0.96, 0.24)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, 0.145, -0.22),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 0,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: torsoYaw * 0.22, roll: 0 },
      spine2: { pitch: 0, yaw: torsoYaw * 0.40, roll: 0 },
      spine3: { pitch: 0, yaw: torsoYaw * 0.38, roll: 0 },
      neck: { pitch: 0, yaw: -torsoYaw * 0.6, roll: 0 },
      head: { pitch: 0, yaw: -torsoYaw * 0.4, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(lX, handY, lZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.65, -0.45, -0.61)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(rX, handY, rZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.65, -0.45, -0.61)),
        contact: 'free',
      },
      leftFoot: mkSeatedLeg(1),
      rightFoot: mkSeatedLeg(-1),
    }
  },
}

// ============================================================================
// 8. equip-hill-predator-sprint — Sprint Corto en Cuesta / Escaleras [6 steps]
// Athletic forefoot launch parallel to 11° uphill concrete slope -> explosive knee drive + crisp 90° chin-to-hip arm sprint pump -> smooth deceleration!
// ============================================================================
export const EQUIP_HILL_PREDATOR_SPRINT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'equip-hill-predator-sprint',
  archetype: 'prop_coupled',
  cycleDurationSec: 7.5,
  equipment: ['training_mat', 'hill_or_stairs'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.14, centerZ: 0.0, distance: 3.95 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    const decel = smoothstep(0.80, 0.90, u) * (1 - smoothstep(0.95, 0.99, u))
    const sprintGate = (1 - decel) * smoothstep(0.06, 0.14, u)
    const ph = u * Math.PI * 14
    const sL = Math.sin(ph) * sprintGate
    const sR = -Math.sin(ph) * sprintGate
    const liftL = Math.max(0, Math.cos(ph)) * 0.24 * sprintGate
    const liftR = Math.max(0, -Math.cos(ph)) * 0.24 * sprintGate

    const baseSurface = hillSurfaceY(0.0)
    const bounce = Math.abs(Math.sin(ph)) * 0.04 * sprintGate
    const pelvY = baseSurface + lerp(0.86 + bounce, 0.91, decel)
    const pelvPitch = lerp(28, 12, decel)

    const mkHillSprintFoot = (sign: 1 | -1, s: number, lift: number) => {
      const z = -0.06 + s * 0.34
      const ballY = hillSurfaceY(z) + 0.015 + lift
      return {
        anklePos: vec3(sign * 0.13, ballY + rig.ankleToBallLength * 0.76, z - rig.ankleToBallLength * 0.64),
        ballPos: vec3(sign * 0.13, ballY, z),
        toeDir: norm(vec3(0, 0.19, 0.98)),
        kneePole: norm(vec3(sign * 0.05, 0.22, 0.97)),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: sL * 8,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: -sL * 4, roll: 0 },
      spine2: { pitch: 0, yaw: -sL * 6, roll: 0 },
      spine3: { pitch: 0, yaw: -sL * 6, roll: 0 },
      neck: { pitch: -12 * (1 - decel), yaw: 0, roll: 0 },
      head: { pitch: -10 * (1 - decel), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // 90-degree chin-to-hip sprint pump!
      leftHand: {
        wristPos: vec3(0.24, pelvY + 0.26 - sL * 0.22, 0.24 - sL * 0.26),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0.4, 0.92),
        elbowPole: norm(vec3(0.28, -0.58, -0.76)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, pelvY + 0.26 + sL * 0.22, 0.24 + sL * 0.26),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0.4, 0.92),
        elbowPole: norm(vec3(-0.28, -0.58, -0.76)),
        contact: 'free',
      },
      leftFoot: mkHillSprintFoot(1, sL, liftL),
      rightFoot: mkHillSprintFoot(-1, sR, liftR),
    }
  },
}

// ============================================================================
// 9. exp-hill-power-march — Marcha Potente en Cuesta (Sin Impacto de Carrera) [5 steps]
// Zero-impact powerful uphill hiking march along 11° ramp (always 1 grounded foot pushing slope back!) + coordinated rhythmic arm swing!
// ============================================================================
export const EXP_HILL_POWER_MARCH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-hill-power-march',
  archetype: 'prop_coupled',
  cycleDurationSec: 8.5,
  equipment: ['training_mat', 'hill_or_stairs'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.14, centerZ: 0.0, distance: 3.95 }),
  stepCueProgress: [0.02, 0.22, 0.44, 0.66, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    const ph = u * Math.PI * 8
    const sL = Math.sin(ph)
    const sR = -Math.sin(ph)
    const liftL = Math.max(0, Math.cos(ph)) * 0.12
    const liftR = Math.max(0, -Math.cos(ph)) * 0.12

    const pelvY = hillSurfaceY(0.0) + 0.89
    const pelvPitch = 20

    const mkHillWalkFoot = (sign: 1 | -1, s: number, lift: number) => {
      const z = -0.06 + s * 0.28
      const surfY = hillSurfaceY(z)
      const ballY = surfY + 0.015 + lift
      return {
        anklePos: vec3(sign * 0.14, surfY + rig.ankleRestHeight + lift, z - rig.ankleToBallLength * 0.80),
        ballPos: vec3(sign * 0.14, ballY, z),
        toeDir: norm(vec3(0, 0.19, 0.98)),
        kneePole: norm(vec3(sign * 0.05, 0.12, 0.99)),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, 0.0),
      pelvisYawDeg: sL * 5,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: -sL * 3, roll: 0 },
      spine2: { pitch: 0, yaw: -sL * 4, roll: 0 },
      spine3: { pitch: 0, yaw: -sL * 4, roll: 0 },
      neck: { pitch: -8, yaw: 0, roll: 0 },
      head: { pitch: -6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: {
        wristPos: vec3(0.24, pelvY + 0.16 - sL * 0.16, 0.18 - sL * 0.22),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0.2, 0.98),
        elbowPole: norm(vec3(0.30, -0.58, -0.76)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, pelvY + 0.16 + sL * 0.16, 0.18 + sL * 0.22),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0.2, 0.98),
        elbowPole: norm(vec3(-0.30, -0.58, -0.76)),
        contact: 'free',
      },
      leftFoot: mkHillWalkFoot(1, sL, liftL),
      rightFoot: mkHillWalkFoot(-1, sR, liftR),
    }
  },
}

// ============================================================================
// 10. exp-hill-stair-step-drive — Subida Controlada de Escaleras con Empuje de Cadera [5 steps]
// Plant entire Right foot flat on Step 1 (y=0.28) -> explosive glute step-up driving Left knee high + opposite arm -> controlled alternating Left step-up & step-down!
// ============================================================================
interface StairDriveKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly rAnkY: number
  readonly rAnkZ: number
  readonly lAnkY: number
  readonly lAnkZ: number
  readonly armSwing: number // +1 = Left arm up/forward (with Right leg stance / Left knee high? Wait: opposite arm to high knee -> Right arm forward when Left knee drives up!)
}

const STAIR_DRIVE_KEYS: readonly StairDriveKey[] = [
  // 0.00: Standing facing stairs on mat (z=-0.16)
  { t: 0.0, pelvY: 0.94, pelvZ: -0.16, pelvPitch: 4, rAnkY: 0.102, rAnkZ: -0.18, lAnkY: 0.102, lAnkZ: -0.18, armSwing: 0 },
  // 0.16: Plant entire RIGHT foot solidly on Step 1 (top y=0.28, z=0.34!)
  { t: 0.16, pelvY: 0.94, pelvZ: 0.06, pelvPitch: 14, rAnkY: 0.366, rAnkZ: 0.28, lAnkY: 0.102, lAnkZ: -0.18, armSwing: -0.5 },
  // 0.36: Explosive RIGHT glute drive standing tall on Step 1 while driving LEFT knee high!
  { t: 0.36, pelvY: 1.21, pelvZ: 0.30, pelvPitch: 6, rAnkY: 0.366, rAnkZ: 0.28, lAnkY: 0.72, lAnkZ: 0.44, armSwing: 1.0 },
  // 0.52: Controlled descent back to mat transitioning sides
  { t: 0.52, pelvY: 0.94, pelvZ: -0.14, pelvPitch: 8, rAnkY: 0.102, rAnkZ: -0.18, lAnkY: 0.102, lAnkZ: -0.18, armSwing: 0 },
  // 0.66: Plant entire LEFT foot solidly on Step 1!
  { t: 0.66, pelvY: 0.94, pelvZ: 0.06, pelvPitch: 14, rAnkY: 0.102, rAnkZ: -0.18, lAnkY: 0.366, lAnkZ: 0.28, armSwing: 0.5 },
  // 0.84: Explosive LEFT glute drive driving RIGHT knee high!
  { t: 0.84, pelvY: 1.21, pelvZ: 0.30, pelvPitch: 6, rAnkY: 0.72, rAnkZ: 0.44, lAnkY: 0.366, lAnkZ: 0.28, armSwing: -1.0 },
]

export const EXP_HILL_STAIR_STEP_DRIVE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-hill-stair-step-drive',
  archetype: 'prop_coupled',
  cycleDurationSec: 9.0,
  equipment: ['training_mat', 'hill_or_stairs'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.18, centerZ: 0.18, distance: 4.00 }),
  stepCueProgress: [0.16, 0.36, 0.52, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(STAIR_DRIVE_KEYS, u)
    const mkFoot = (sign: 1 | -1, ankY: number, ankZ: number) => ({
      anklePos: vec3(sign * 0.14, ankY, ankZ),
      ballPos: vec3(sign * 0.14, Math.max(Y_BALL, ankY - rig.ankleRestHeight + 0.015), ankZ + rig.ankleToBallLength),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.06, 0.16, 0.98)),
      contact: 'free' as const,
      flatSole: ankY < 0.40,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -4, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // Opposite athletic arm drive (when Left knee high [armSwing=+1], Right hand punches forward/up!)
      leftHand: {
        wristPos: vec3(0.24, k.pelvY + 0.22 - k.armSwing * 0.20, k.pelvZ + 0.12 - k.armSwing * 0.24),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 0.3, 0.95),
        elbowPole: norm(vec3(0.32, -0.58, -0.75)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-0.24, k.pelvY + 0.22 + k.armSwing * 0.20, k.pelvZ + 0.12 + k.armSwing * 0.24),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 0.3, 0.95),
        elbowPole: norm(vec3(-0.32, -0.58, -0.75)),
        contact: 'free',
      },
      leftFoot: mkFoot(1, k.lAnkY, k.lAnkZ),
      rightFoot: mkFoot(-1, k.rAnkY, k.rAnkZ),
    }
  },
}

export const TANDA9B_SLED_ROPE_HILL_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  EQUIP_HEAVY_SLED_PUSH_3D_SPEC,
  EQUIP_BACKWARD_SLED_DRAG_3D_SPEC,
  EQUIP_HAND_OVER_HAND_ROPE_PULL_3D_SPEC,
  EQUIP_ROPE_CLIMB_3D_SPEC,
  EQUIP_PRIMAL_ROPE_WAVES_3D_SPEC,
  EXP_SLED_HARNESS_MARCH_3D_SPEC,
  EXP_SEATED_ROPE_PULL_3D_SPEC,
  EQUIP_HILL_PREDATOR_SPRINT_3D_SPEC,
  EXP_HILL_POWER_MARCH_3D_SPEC,
  EXP_HILL_STAIR_STEP_DRIVE_3D_SPEC,
]
