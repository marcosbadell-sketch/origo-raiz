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

const Y_WRIST = MAT_SURFACE_Y + 0.026
const Y_BALL = MAT_SURFACE_Y + 0.015
const Y_SHIN_ANKLE = MAT_SURFACE_Y + 0.048

// ============================================================================
// 1. exp-feline-figure-four-release — Figura Cuatro Supina (Descompresión de Glúteo) [6 steps]
// Supine -> cross Right ankle over Left thigh -> dorsiflex Right foot -> hug Left thigh toward chest keeping sacrum & head flat -> breathe -> switch Left ankle over Right thigh!
// ============================================================================
export const EXP_FELINE_FIGURE_FOUR_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-figure-four-release',
  archetype: 'sagittal_wave',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: -0.05, distance: 2.75 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.50, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.72: Right ankle crossed over Left thigh. 0.72..0.98: Left ankle crossed over Right thigh!
    const rawSwap = smoothstep(0.70, 0.78, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const hug1 = smoothstep(0.24, 0.36, u) * (1 - smoothstep(0.66, 0.72, u))
    const hug2 = smoothstep(0.80, 0.86, u) * (1 - smoothstep(0.91, 0.96, u))
    const rawHug = Math.max(hug1, hug2)
    const hug = rawHug < 0.002 ? 0 : rawHug
    const breathe = Math.sin(u * Math.PI * 10) * 0.015 * hug

    const pelvY = 0.13
    const pelvZ = -0.10
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    // Supine spin=180: athlete RIGHT = +X world, athlete LEFT = -X world!
    // Base leg (Left when swap=0, Right when swap=1) lifts off mat toward chest during hug!
    // Crossed leg (Right when swap=0, Left when swap=1) rests outer ankle over base knee, opening hip outward!
    const mkFig4Leg = (worldSign: 1 | -1, isCrossed: number) => {
      const basePlanted = vec3(worldSign * 0.14, flatAnkY, -0.54)
      const baseHugged = vec3(worldSign * 0.14, 0.50, -0.34 + breathe)
      const basePos = vec3(
        lerp(basePlanted.x, baseHugged.x, hug),
        lerp(basePlanted.y, baseHugged.y, hug),
        lerp(basePlanted.z, baseHugged.z, hug),
      )

      // Crossed outer ankle rides right over opposite distal thigh (near opposite knee!)
      const crossStart = vec3(-worldSign * 0.10, 0.44, -0.32)
      const crossHug = vec3(-worldSign * 0.10, 0.54, -0.14 + breathe)
      const crossPos = vec3(
        lerp(crossStart.x, crossHug.x, hug),
        lerp(crossStart.y, crossHug.y, hug),
        lerp(crossStart.z, crossHug.z, hug),
      )

      const ank = vec3(
        lerp(basePos.x, crossPos.x, isCrossed),
        lerp(basePos.y, crossPos.y, isCrossed),
        lerp(basePos.z, crossPos.z, isCrossed),
      )
      const isBaseGrounded = isCrossed === 0 && hug === 0
      const kp = norm(
        vec3(
          worldSign * lerp(0.08, 0.90, isCrossed),
          lerp(0.96, 0.36, isCrossed),
          lerp(-0.24, -0.22, isCrossed),
        ),
      )
      return {
        anklePos: ank,
        ballPos: vec3(ank.x, isBaseGrounded ? Y_BALL : ank.y + 0.08, ank.z - 0.09),
        toeDir: norm(vec3(0, isCrossed > 0.5 ? 0.85 : 0.1, -0.55)),
        kneePole: kp,
        contact: isBaseGrounded ? ('pinned' as const) : ('free' as const),
        flatSole: isBaseGrounded,
      }
    }

    // Hands: flat on mat at sides -> reach up to hug back of base thigh!
    const baseSide = swap < 0.5 ? -1 : 1
    const mkFig4Hand = (worldSign: 1 | -1) => {
      const rest = vec3(worldSign * 0.24, Y_WRIST + 0.02, -0.22)
      const hugTarget = vec3(baseSide * 0.14 + worldSign * 0.09, 0.38, -0.18 + breathe)
      return {
        wristPos: vec3(
          lerp(rest.x, hugTarget.x, hug),
          lerp(rest.y, hugTarget.y, hug),
          lerp(rest.z, hugTarget.z, hug),
        ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(worldSign * 0.72, 0.20, 0.66)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: 3, yaw: 0, roll: 0 },
      head: { pitch: 2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      rightHand: mkFig4Hand(1),
      leftHand: mkFig4Hand(-1),
      rightFoot: mkFig4Leg(1, 1 - swap),
      leftFoot: mkFig4Leg(-1, swap),
    }
  },
}

// ============================================================================
// 2. exp-feline-supine-hip-wiper — Parabrisas de Cadera en el Suelo [6 steps]
// Supine wide feet, T-arms palms up -> drop both knees smoothly Right keeping shoulders flat -> pause -> center -> drop Left -> center!
// ============================================================================
export const EXP_FELINE_HIP_WIPER_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-supine-hip-wiper',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: -0.05, distance: 2.85 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.48, 0.64, 0.82],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Drop Right (+1 in supine +X): u=0.22..0.54. Center: 0.56..0.68. Drop Left (-1): u=0.72..0.94.
    const dropR = smoothstep(0.20, 0.36, u) * (1 - smoothstep(0.50, 0.62, u))
    const dropL = smoothstep(0.68, 0.82, u) * (1 - smoothstep(0.90, 0.99, u))
    const tilt = dropR - dropL // +1 = knees fall to +X (Right), -1 = knees fall to -X (Left)

    const pelvY = 0.135
    const pelvZ = -0.10
    const pelvRollDeg = tilt * 24 // subtle pelvic roll while thoracic spine counter-rotates to glue shoulders to mat!
    const footX = 0.27
    const ankZ = -0.54
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    const mkWiperLeg = (worldSign: 1 | -1) => ({
      anklePos: vec3(worldSign * footX, flatAnkY, ankZ),
      ballPos: vec3(worldSign * footX, Y_BALL, ankZ - 0.11),
      toeDir: norm(vec3(tilt * 0.45, 0, -0.89)),
      kneePole: norm(vec3(tilt * 0.88 + worldSign * 0.08, lerp(0.98, 0.38, Math.abs(tilt)), -0.22)),
      contact: 'pinned' as const,
      flatSole: Math.abs(tilt) < 0.2,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: 180 + pelvRollDeg,
      spine1: { pitch: 0, yaw: -pelvRollDeg * 0.45, roll: 0 },
      spine2: { pitch: 0, yaw: -pelvRollDeg * 0.35, roll: 0 },
      spine3: { pitch: 0, yaw: -pelvRollDeg * 0.20, roll: 0 },
      neck: { pitch: 3, yaw: 0, roll: 0 },
      head: { pitch: 2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -5, protractM: 0 },
      rightScapula: { elevDeg: -5, protractM: 0 },
      // Wide open T-arms palms up on mat!
      rightHand: {
        wristPos: vec3(0.66, Y_WRIST + 0.03, 0.30),
        palmNormal: vec3(0, 1, 0),
        fingerDir: vec3(1, 0, 0),
        elbowPole: norm(vec3(0.15, 0.18, -0.97)),
        contact: 'pinned',
      },
      leftHand: {
        wristPos: vec3(-0.66, Y_WRIST + 0.03, 0.30),
        palmNormal: vec3(0, 1, 0),
        fingerDir: vec3(-1, 0, 0),
        elbowPole: norm(vec3(-0.15, 0.18, -0.97)),
        contact: 'pinned',
      },
      rightFoot: mkWiperLeg(1),
      leftFoot: mkWiperLeg(-1),
    }
  },
}

// ============================================================================
// 3. exp-feline-side-rib-breath — Respiración Costal Lateral (Descompresión Neural) [6 steps]
// Side-lying fetal on Left side, bottom forearm under head, top hand resting on lateral lower ribs -> slow 4:8 accordion rib breathing!
// ============================================================================
export const EXP_FELINE_SIDE_RIB_BREATH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-side-rib-breath',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.30, centerZ: 0.0, distance: 2.65 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    // Smooth slow 4:8 accordion rib waves (2 full deep breaths)
    const breath = 0.5 - 0.5 * Math.cos(u * Math.PI * 4)
    const pelvY = 0.21
    const pelvZ = -0.10

    // Side-lying fetal 90/90 stacked legs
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

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 90,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: -90,
      spine1: { pitch: 4, yaw: 0, roll: -breath * 2 },
      spine2: { pitch: 6, yaw: 0, roll: -breath * 4 },
      spine3: { pitch: 4, yaw: 0, roll: -breath * 2 },
      neck: { pitch: 0, yaw: 0, roll: 2 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -2, protractM: 0.01 },
      rightScapula: { elevDeg: -6 + breath * 4, protractM: 0 },
      // Bottom (Left) arm folded forward supporting head on mat
      leftHand: {
        wristPos: vec3(-0.08, 0.09, 0.56),
        palmNormal: vec3(0, 1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.85, 0.08, 0.52)),
        contact: 'pinned',
      },
      // Top (Right) hand resting lightly on lateral lower ribs rising/falling like an accordion!
      rightHand: {
        wristPos: vec3(-0.05, 0.34 + breath * 0.025, 0.14),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-0.4, -0.6, -0.7),
        elbowPole: norm(vec3(0.42, 0.85, 0.30)),
        contact: 'free',
      },
      leftFoot: lFoot,
      rightFoot: rFoot,
    }
  },
}

// ============================================================================
// 4. exp-feline-neck-scapula-decompress — Descompresión Cervical y Escapular [6 steps]
// Standing tall -> depress Right palm downward -> tilt Left ear to Left shoulder -> slow micro chin turns -> breathe -> release & mirror Left palm / Right tilt!
// ============================================================================
export const EXP_FELINE_NECK_SCAPULA_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-neck-scapula-decompress',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.06, centerZ: 0.0, distance: 3.55 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.52, 0.68, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Phase 1 (Right depress, tilt head Left): u=0.02..0.66. Phase 2 (Left depress, tilt head Right): u=0.72..0.96
    const depR = smoothstep(0.01, 0.12, u) * (1 - smoothstep(0.60, 0.68, u))
    const tiltL = smoothstep(0.12, 0.24, u) * (1 - smoothstep(0.62, 0.70, u))
    const microSweep = smoothstep(0.28, 0.38, u) * (1 - smoothstep(0.46, 0.52, u))
    const depL = smoothstep(0.74, 0.82, u) * (1 - smoothstep(0.92, 0.98, u))
    const tiltR = smoothstep(0.78, 0.86, u) * (1 - smoothstep(0.92, 0.99, u))

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.14

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, -0.04),
      ballPos: vec3(sign * footX, Y_BALL, 0.07),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Head lateral roll (+roll tilts Left ear toward Left shoulder, -roll tilts Right ear toward Right shoulder)
    const neckRoll = (tiltL - tiltR) * 26
    const headRoll = (tiltL - tiltR) * 14
    const headYaw = Math.sin(microSweep * Math.PI * 2) * 16
    const headPitch = Math.sin(microSweep * Math.PI * 2) * 10

    // Arms: active downward press pushes open palm slightly out & lower (0 mm error!)
    const mkArm = (sign: 1 | -1, depress: number) => ({
      wristPos: vec3(sign * lerp(0.23, 0.29, depress), lerp(0.88, 0.85, depress), 0.0),
      palmNormal: norm(vec3(sign * lerp(-1, 0.25, depress), lerp(0, -0.96, depress), 0)),
      fingerDir: norm(vec3(sign * lerp(0, 0.95, depress), lerp(-1, 0.30, depress), 0)),
      elbowPole: norm(vec3(sign * 0.28, 0, -0.96)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, 1.025, -0.02),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 1,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: headPitch * 0.4, yaw: headYaw * 0.4, roll: neckRoll },
      head: { pitch: headPitch * 0.6, yaw: headYaw * 0.6, roll: headRoll },
      leftScapula: { elevDeg: lerp(-3, -15, depL), protractM: 0 },
      rightScapula: { elevDeg: lerp(-3, -15, depR), protractM: 0 },
      leftHand: mkArm(1, depL),
      rightHand: mkArm(-1, depR),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 5. feline-pec-lat-opener — Apertura Pectoral y Dorsal en Pared/Marco [6 steps]
// Doorway frame posts at x=±0.44, z=+0.34 (front face z=+0.23) -> press Right forearm vertically -> step Right foot & rotate chest Left -> breathe -> mirror Left post!
// ============================================================================
export const FELINE_PEC_LAT_OPENER_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'feline-pec-lat-opener',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.06, centerZ: 0.10, distance: 3.95 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.68, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Phase 1 (Right forearm on right jamb x=-0.37, z=0.22): 0.00..0.68. Phase 2 (Left forearm on left jamb x=+0.37): 0.72..0.98
    const setR = smoothstep(0.0, 0.08, u) * (1 - smoothstep(0.62, 0.70, u))
    const rotL = smoothstep(0.24, 0.38, u) * (1 - smoothstep(0.58, 0.66, u))
    const setL = smoothstep(0.72, 0.78, u) * (1 - smoothstep(0.94, 0.99, u))
    const rotR = smoothstep(0.80, 0.86, u) * (1 - smoothstep(0.91, 0.96, u))

    const pelvYaw = rotL * 28 - rotR * 28
    const stepF = Math.max(rotL, rotR)
    const pelvZ = lerp(-0.04, 0.10, stepF)
    const pelvY = lerp(1.02, 0.99, stepF)
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight

    const rFootStep = rotL
    const lFootStep = rotR
    const mkDoorFoot = (sign: 1 | -1, stepAmt: number) => {
      const s = stepAmt < 0.002 ? 0 : stepAmt > 0.998 ? 1 : stepAmt
      const az = lerp(-0.04, 0.24, s)
      const lift = Math.sin(s * Math.PI) * 0.05
      return {
        anklePos: vec3(sign * 0.14, flatAnkY + lift, az),
        ballPos: vec3(sign * 0.14, Y_BALL + lift, az + 0.11),
        toeDir: norm(vec3(Math.sin(degToRad(pelvYaw * 0.4)), 0, Math.cos(degToRad(pelvYaw * 0.4)))),
        kneePole: norm(vec3(sign * 0.06, 0, 1)),
        contact: s === 0 || s === 1 ? ('pinned' as const) : ('free' as const),
        flatSole: s === 0 || s === 1,
      }
    }

    // Active forearm anchored vertically flush on doorway jamb (x=±0.40, z=0.19, wristY=1.62)!
    const mkDoorArm = (sign: 1 | -1, active: number) => {
      const rest = vec3(sign * 0.24, 0.88, pelvZ - 0.02)
      const jamb = vec3(sign * 0.40, 1.62, 0.19)
      return {
        wristPos: vec3(
          lerp(rest.x, jamb.x, active),
          lerp(rest.y, jamb.y, active),
          lerp(rest.z, jamb.z, active),
        ),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(sign * 0.85, -0.45, -0.26)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: pelvYaw,
      pelvisPitchDeg: 2,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: (rotL - rotR) * 6, roll: 0 },
      spine2: { pitch: -2 * stepF, yaw: (rotL - rotR) * 10, roll: 0 },
      spine3: { pitch: -2 * stepF, yaw: (rotL - rotR) * 8, roll: 0 },
      neck: { pitch: 0, yaw: (rotL - rotR) * 6, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-3, -10, setL), protractM: 0 },
      rightScapula: { elevDeg: lerp(-3, -10, setR), protractM: 0 },
      leftHand: mkDoorArm(1, setL),
      rightHand: mkDoorArm(-1, setR),
      leftFoot: mkDoorFoot(1, lFootStep),
      rightFoot: mkDoorFoot(-1, rFootStep),
    }
  },
}

// ============================================================================
// 6. exp-wall-scapular-slide — Deslizamiento Escapular en Pared (Serrato) [6 steps]
// Facing wall (front face z=+0.51) -> parallel ulnar forearms pressed on wall -> neutral core -> inhale glide arms UP wall -> hold -> exhale glide down!
// ============================================================================
export const EXP_WALL_SCAPULAR_SLIDE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-wall-scapular-slide',
  archetype: 'deep_squat',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.08, centerZ: 0.22, distance: 4.15 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.50, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    const slide = smoothstep(0.22, 0.56, u) * (1 - smoothstep(0.70, 0.94, u))
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.14
    const pelvZ = 0.09

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, 0.05),
      ballPos: vec3(sign * footX, Y_BALL, 0.16),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Parallel forearms gliding smoothly along wall surface z=0.49 (0 mm error at peak!)
    const wristY = lerp(1.42, 1.76, slide)
    const wristZ = 0.49
    const wristX = 0.21

    return {
      pelvisPos: vec3(0, 1.015, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 1,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2 * slide, yaw: 0, roll: 0 },
      spine3: { pitch: -2 * slide, yaw: 0, roll: 0 },
      neck: { pitch: 0, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: lerp(-6, 12, slide), protractM: lerp(0.01, 0.03, slide) },
      rightScapula: { elevDeg: lerp(-6, 12, slide), protractM: lerp(0.01, 0.03, slide) },
      leftHand: {
        wristPos: vec3(wristX, wristY, wristZ),
        palmNormal: vec3(-1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.18, -0.96, -0.20)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(-wristX, wristY, wristZ),
        palmNormal: vec3(1, 0, 0),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.18, -0.96, -0.20)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 7. exp-feline-standing-calf-hip-flow — Flujo de Gemelo, Sóleo y Cadera en Pared [6 steps]
// Facing wall (front face z=+0.51), forearms resting on wall -> rear heel glued flat -> straight-knee gastroc glide -> bent-knee soleus glide -> rhythmic wave -> switch legs!
// ============================================================================
export const EXP_FELINE_STANDING_CALF_FLOW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-feline-standing-calf-hip-flow',
  archetype: 'deep_squat',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.08, distance: 3.95 }),
  stepCueProgress: [0.02, 0.20, 0.40, 0.56, 0.72, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.76: Right leg back (-0.54), Left leg front (+0.04). 0.76..0.98: swap Left back / Right front!
    const rawSwap = smoothstep(0.76, 0.84, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const gastroc = smoothstep(0.10, 0.24, u) * (1 - smoothstep(0.32, 0.38, u))
    const soleus1 = smoothstep(0.34, 0.44, u) * (1 - smoothstep(0.50, 0.58, u))
    const soleus2 = smoothstep(0.60, 0.68, u) * (1 - smoothstep(0.72, 0.77, u))
    const soleusSwap = smoothstep(0.85, 0.90, u) * (1 - smoothstep(0.92, 0.96, u))
    const soleus = Math.max(soleus1, soleus2, soleusSwap)

    const pelvZ = lerp(-0.08, 0.02, gastroc) + soleus * 0.07
    const pelvY = lerp(0.95, 0.88, soleus) - gastroc * 0.02
    const pelvPitch = lerp(18, 22, gastroc) - soleus * 5

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const lift = Math.sin(swap * Math.PI) * 0.07
    const pinned = swap === 0 || swap === 1

    const mkCalfLeg = (sign: 1 | -1, isRear: number) => {
      const az = lerp(0.14, -0.48, isRear)
      return {
        anklePos: vec3(sign * 0.14, flatAnkY + lift, az),
        ballPos: vec3(sign * 0.14, Y_BALL + lift, az + 0.115),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.04, 0, 1)),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: pinned,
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
      neck: { pitch: -10, yaw: 0, roll: 0 },
      head: { pitch: -6, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0.01 },
      rightScapula: { elevDeg: -6, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(0.20, 1.38, 0.49),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(0.25, -0.92, -0.30)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-0.20, 1.38, 0.49),
        palmNormal: vec3(0, 0, 1),
        fingerDir: vec3(0, 1, 0),
        elbowPole: norm(vec3(-0.25, -0.92, -0.30)),
        contact: 'pinned',
      },
      leftFoot: mkCalfLeg(1, swap),
      rightFoot: mkCalfLeg(-1, 1 - swap),
    }
  },
}

// ============================================================================
// 8. mob-floor-scorpion — Escorpión en el Suelo (Rotación de Cadera) [6 steps]
// Prone wide T-arms anchored flat -> flex Right knee 90° & lift -> roll pelvis reaching Right foot behind toward Left hand keeping shoulders grounded -> pause -> unwind -> mirror Left leg!
// ============================================================================
export const MOB_FLOOR_SCORPION_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-floor-scorpion',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: -0.05, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.50, 0.66, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    // Phase 1 (Right leg crosses behind to +X Left hand): lift u=0.10..0.24, cross u=0.22..0.60, return u=0.58..0.68
    // Phase 2 (Left leg crosses behind to -X Right hand): lift u=0.70..0.78, cross u=0.76..0.94, return u=0.93..0.99
    const liftR = smoothstep(0.10, 0.22, u) * (1 - smoothstep(0.56, 0.66, u))
    const crossR = smoothstep(0.22, 0.38, u) * (1 - smoothstep(0.52, 0.64, u))
    const liftL = smoothstep(0.68, 0.76, u) * (1 - smoothstep(0.92, 0.98, u))
    const crossL = smoothstep(0.75, 0.85, u) * (1 - smoothstep(0.90, 0.97, u))

    const pelvY = 0.13 + Math.max(crossR, crossL) * 0.04
    const pelvZ = -0.06
    // Prone spin=0: athlete RIGHT = -X, athlete LEFT = +X.
    // Rolling Right hip UP toward sky & across to +X is NEGATIVE axial spin (-54°)!
    const pelvRoll = -crossR * 54 + crossL * 54

    // Straight prone ankle at z = pelvZ - 0.068 - 0.885 = -1.013!
    const straightAnkZ = pelvZ - 0.068 - 0.885
    const mkScorpLeg = (sign: 1 | -1, liftAmt: number, crossAmt: number) => {
      // Base prone straight -> knee bent 90° lifted -> crossed cleanly behind over opposite side!
      const p0 = vec3(sign * 0.12, Y_SHIN_ANKLE + 0.02, straightAnkZ)
      const p1 = vec3(sign * 0.14, 0.44, -0.58)
      const p2 = vec3(-sign * 0.42, 0.14, -0.44)
      const mid = vec3(lerp(p0.x, p1.x, liftAmt), lerp(p0.y, p1.y, liftAmt), lerp(p0.z, p1.z, liftAmt))
      const pos = vec3(lerp(mid.x, p2.x, crossAmt), lerp(mid.y, p2.y, crossAmt), lerp(mid.z, p2.z, crossAmt))
      return {
        anklePos: pos,
        ballPos: vec3(pos.x, Math.max(Y_BALL, pos.y - 0.02), pos.z - 0.11),
        toeDir: vec3(0, 0, -1),
        kneePole: norm(vec3(sign * lerp(0.08, 0.45, crossAmt), lerp(0.25, 0.85, Math.max(liftAmt, crossAmt)), lerp(-0.96, -0.25, Math.max(liftAmt, crossAmt)))),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 89,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: pelvRoll,
      // Thoracic spine counter-rotates cleanly so BOTH shoulders stay flat on the mat!
      spine1: { pitch: -2, yaw: -pelvRoll * 0.42, roll: 0 },
      spine2: { pitch: -2, yaw: -pelvRoll * 0.38, roll: 0 },
      spine3: { pitch: -2, yaw: -pelvRoll * 0.20, roll: 0 },
      neck: { pitch: -4, yaw: (crossR - crossL) * 24, roll: 0 },
      head: { pitch: 0, yaw: (crossR - crossL) * 28, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // Wide open T-cross palms glued to mat!
      leftHand: {
        wristPos: vec3(0.68, Y_WRIST + 0.02, 0.36),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(1, 0, 0),
        elbowPole: norm(vec3(0.15, 0.35, -0.92)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-0.68, Y_WRIST + 0.02, 0.36),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-1, 0, 0),
        elbowPole: norm(vec3(-0.15, 0.35, -0.92)),
        contact: 'pinned',
      },
      rightFoot: mkScorpLeg(-1, liftR, crossR),
      leftFoot: mkScorpLeg(1, liftL, crossL),
    }
  },
}

// ============================================================================
// 9. mob-atg-ankle-knee-glide — Deslizamiento de Tobillo y Rodilla (ATG Split Squat) [6 steps]
// Wide split lunge -> front whole sole rooted -> glide front knee far over toes (hamstring covers calf, straight rear leg!) -> pause -> press back up -> switch guard!
// ============================================================================
export const MOB_ATG_SPLIT_SQUAT_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-atg-ankle-knee-glide',
  archetype: 'deep_squat',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.82, centerZ: 0.0, distance: 3.65 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.52, 0.68, 0.84],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.72: Right foot front (+0.34), Left leg straight back (-0.54). 0.72..0.98: swap!
    const rawSwap = smoothstep(0.72, 0.80, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const glide1 = smoothstep(0.12, 0.38, u) * (1 - smoothstep(0.54, 0.68, u))
    const glide2 = smoothstep(0.81, 0.88, u) * (1 - smoothstep(0.91, 0.96, u))
    const glide = Math.max(glide1, glide2)

    const pelvY = lerp(0.80, 0.46, glide) + Math.sin(swap * Math.PI) * 0.14
    const pelvZ = lerp(-0.10, 0.22, glide)
    const pelvPitch = lerp(6, 12, glide)

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const swapLift = Math.sin(swap * Math.PI) * 0.07
    const pinned = swap === 0 || swap === 1

    const mkAtgLeg = (sign: 1 | -1, isRear: number) => {
      // Front foot: whole sole & heel GLUED FLAT at z=+0.34! Rear foot: ball of foot planted back at z=-0.56!
      const frontAnk = vec3(sign * 0.14, flatAnkY + swapLift, 0.34)
      const rearAnk = vec3(sign * 0.14, Y_BALL + rig.ankleToBallLength * 0.86 + swapLift, -0.58)
      const ax = lerp(frontAnk.x, rearAnk.x, isRear)
      const ay = lerp(frontAnk.y, rearAnk.y, isRear)
      const az = lerp(frontAnk.z, rearAnk.z, isRear)
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax, Y_BALL + swapLift, az + lerp(0.115, 0.06, isRear)),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.06, lerp(0.12, -0.15, isRear), 0.98)),
        contact: pinned ? ('pinned' as const) : ('free' as const),
        flatSole: isRear < 0.5 && pinned,
      }
    }

    // Hands resting calmly on hips for crisp upright silhouette!
    const mkHipHand = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.22, pelvY + 0.06, pelvZ + 0.04),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: vec3(0, -0.4, 0.9),
      elbowPole: norm(vec3(sign * 0.72, -0.15, -0.68)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: -2 * glide, yaw: 0, roll: 0 },
      spine2: { pitch: -3 * glide, yaw: 0, roll: 0 },
      spine3: { pitch: -3 * glide, yaw: 0, roll: 0 },
      neck: { pitch: -4 * glide, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkHipHand(1),
      rightHand: mkHipHand(-1),
      rightFoot: mkAtgLeg(-1, swap),
      leftFoot: mkAtgLeg(1, 1 - swap),
    }
  },
}

// ============================================================================
// 10. mob-active-butterfly — Mariposa Activa (Apertura de Ingles) [6 steps]
// Seated tall on sit-bones, soles pressed together -> active glute contraction pulls knees down -> hold 5s -> relax tall -> long-spine hinge forward -> rise tall!
// ============================================================================
export const MOB_ACTIVE_BUTTERFLY_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-active-butterfly',
  archetype: 'deep_squat',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.44, centerZ: 0.0, distance: 2.80 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.52, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u) {
    // Active knee press down: u=0.14..0.46. Tall relax: u=0.48..0.58. Forward long-spine fold: u=0.60..0.82.
    const activePress = smoothstep(0.12, 0.24, u) * (1 - smoothstep(0.42, 0.52, u))
    const fold = smoothstep(0.58, 0.72, u) * (1 - smoothstep(0.80, 0.92, u))

    const pelvY = 0.145
    const pelvZ = -0.16
    const pelvPitch = lerp(4, 38, fold)

    const mkBflyLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * 0.05, 0.085, 0.24),
      ballPos: vec3(sign * 0.04, 0.075, 0.34),
      toeDir: norm(vec3(-sign * 0.2, 0, 1)),
      // Active glute contraction drops knees cleanly lower toward mat without hands pushing!
      kneePole: norm(vec3(sign * lerp(0.86, 0.96, Math.max(activePress, fold)), lerp(0.42, 0.08, Math.max(activePress, fold)), 0.26)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    // Hands resting gently on ankles (tracking lightly forward as torso hinges!)
    const mkAnkHand = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.11, lerp(0.14, 0.12, fold), lerp(0.20, 0.26, fold)),
      palmNormal: vec3(-sign, -0.3, 0),
      fingerDir: vec3(0, -0.3, 0.95),
      elbowPole: norm(vec3(sign * 0.75, -0.25, -0.60)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: lerp(-2, 4, fold), yaw: 0, roll: 0 },
      spine2: { pitch: lerp(-3, 5, fold), yaw: 0, roll: 0 },
      spine3: { pitch: lerp(-3, 4, fold), yaw: 0, roll: 0 },
      neck: { pitch: lerp(0, 4, fold), yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -6, protractM: 0 },
      rightScapula: { elevDeg: -6, protractM: 0 },
      leftHand: mkAnkHand(1),
      rightHand: mkAnkHand(-1),
      leftFoot: mkBflyLeg(1),
      rightFoot: mkBflyLeg(-1),
    }
  },
}

// ============================================================================
// 11. mob-reverse-tabletop — Mesa Invertida (Apertura de Cadena Anterior) [6 steps]
// Seated feet flat, hands behind hips fingers back -> inhale roll shoulders back -> exhale press hips into horizontal Reverse Tabletop (knees-hips-shoulders aligned!) -> hold -> slow descent!
// ============================================================================
interface RevTableKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly s2: number
  readonly s3: number
  readonly nk: number
  readonly hd: number
}

const REV_TABLE_KEYS: readonly RevTableKey[] = [
  // Seated setup leaning gently back on straight arms
  { t: 0.0, pelvY: 0.15, pelvZ: -0.02, pelvPitch: -18, s2: -4, s3: -4, nk: 8, hd: 6 },
  // Begin exhale press: lifting hips smoothly
  { t: 0.18, pelvY: 0.36, pelvZ: 0.03, pelvPitch: -56, s2: -4, s3: -4, nk: 18, hd: 14 },
  // Peak horizontal Reverse Tabletop (razor-straight vertical arms at z=-0.40, vertical shins at z=+0.46, chin tucked!)
  { t: 0.36, pelvY: 0.585, pelvZ: 0.08, pelvPitch: -89, s2: -2, s3: -2, nk: 28, hd: 18 },
  // Solid 5s anterior-chain breathing hold
  { t: 0.56, pelvY: 0.585, pelvZ: 0.08, pelvPitch: -89, s2: -2, s3: -2, nk: 28, hd: 18 },
  // Slow controlled descent back to seated
  { t: 0.78, pelvY: 0.15, pelvZ: -0.02, pelvPitch: -18, s2: -4, s3: -4, nk: 8, hd: 6 },
  // Brief calm reset
  { t: 0.90, pelvY: 0.15, pelvZ: -0.02, pelvPitch: -18, s2: -4, s3: -4, nk: 8, hd: 6 },
]

export const MOB_REVERSE_TABLETOP_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'mob-reverse-tabletop',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.44, centerZ: 0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.76, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(REV_TABLE_KEYS, u)
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.145
    const ankZ = 0.46
    const handX = 0.20
    const handZ = -0.40

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, ankZ),
      ballPos: vec3(sign * footX, Y_BALL, ankZ + 0.115),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.06, 0.94, 0.34)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: k.s2, yaw: 0, roll: 0 },
      spine3: { pitch: k.s3, yaw: 0, roll: 0 },
      neck: { pitch: k.nk, yaw: 0, roll: 0 },
      head: { pitch: k.hd, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -8, protractM: -0.02 },
      rightScapula: { elevDeg: -8, protractM: -0.02 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(0.18, -0.15, -0.97)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, -1),
        elbowPole: norm(vec3(-0.18, -0.15, -0.97)),
        contact: 'pinned',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 12. exp-primal-squat-to-stand — Squat-to-Stand Primario (Movilidad de Cadena Posterior) [6 steps]
// Deep squat holding ankles/shins -> elbows gently press knees open, proud chest -> exhale drive sit-bones HIGH extending knees -> hamstring stretch -> inhale drop back deep -> second fluid wave!
// ============================================================================
export const EXP_PRIMAL_SQUAT_TO_STAND_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-primal-squat-to-stand',
  archetype: 'deep_squat',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.66, centerZ: 0.0, distance: 3.15 }),
  stepCueProgress: [0.02, 0.16, 0.36, 0.52, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Cycle 1: 0.24..0.68. Cycle 2 (smooth rhythmic flow): 0.78..0.96
    const stand1 = smoothstep(0.24, 0.42, u) * (1 - smoothstep(0.54, 0.70, u))
    const stand2 = smoothstep(0.78, 0.88, u) * (1 - smoothstep(0.91, 0.98, u))
    const stand = Math.max(stand1, stand2)
    const chestOpen = smoothstep(0.08, 0.18, u) * (1 - smoothstep(0.22, 0.30, u))

    const pelvY = lerp(0.36, 0.84, stand)
    const pelvZ = lerp(-0.18, -0.14, stand)
    const pelvPitch = lerp(26, 108, stand) - chestOpen * 6

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.21

    const mkSquatFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, -0.04),
      ballPos: vec3(sign * (footX + 0.03), Y_BALL, 0.07),
      toeDir: norm(vec3(sign * 0.24, 0, 0.97)),
      kneePole: norm(vec3(sign * lerp(0.56, 0.20, stand), 0.12, lerp(0.82, 0.97, stand))),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Hands hold shins/ankles inside knees (sliding up lower shins during extension — realistic even if palms don't reach floor!)
    const mkAnkGrip = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.16, lerp(0.18, 0.34, stand), 0.02),
      palmNormal: vec3(sign, 0, 0),
      fingerDir: vec3(0, -1, 0),
      elbowPole: norm(vec3(sign * 0.55, 0.05, -0.83)),
      contact: 'free' as const,
    })

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: lerp(2, 4, stand) - chestOpen * 4, yaw: 0, roll: 0 },
      spine2: { pitch: lerp(-4, 5, stand) - chestOpen * 6, yaw: 0, roll: 0 },
      spine3: { pitch: lerp(-6, 5, stand) - chestOpen * 6, yaw: 0, roll: 0 },
      neck: { pitch: lerp(-12, 6, stand), yaw: 0, roll: 0 },
      head: { pitch: lerp(-8, 6, stand), yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -5, protractM: 0.01 * stand },
      rightScapula: { elevDeg: -5, protractM: 0.01 * stand },
      leftHand: mkAnkGrip(1),
      rightHand: mkAnkGrip(-1),
      leftFoot: mkSquatFoot(1),
      rightFoot: mkSquatFoot(-1),
    }
  },
}

export const TANDA5_MOBILITY_WALL_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  EXP_FELINE_FIGURE_FOUR_3D_SPEC,
  EXP_FELINE_HIP_WIPER_3D_SPEC,
  EXP_FELINE_SIDE_RIB_BREATH_3D_SPEC,
  EXP_FELINE_NECK_SCAPULA_3D_SPEC,
  FELINE_PEC_LAT_OPENER_3D_SPEC,
  EXP_WALL_SCAPULAR_SLIDE_3D_SPEC,
  EXP_FELINE_STANDING_CALF_FLOW_3D_SPEC,
  MOB_FLOOR_SCORPION_3D_SPEC,
  MOB_ATG_SPLIT_SQUAT_3D_SPEC,
  MOB_ACTIVE_BUTTERFLY_3D_SPEC,
  MOB_REVERSE_TABLETOP_3D_SPEC,
  EXP_PRIMAL_SQUAT_TO_STAND_3D_SPEC,
]
