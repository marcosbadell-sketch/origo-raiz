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
// 1. primal-predator-uncoil — Despliegue del Depredador (Sentadilla + Torsión + Y) [6 steps]
// Deep squat -> Left palm grounded, Right arm thoracic twist to sky -> switch Right palm, Left arm sky -> center tall chest -> explosive triple extension onto tiptoes overhead Y -> descend!
// ============================================================================
export const PRIMAL_PREDATOR_UNCOIL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-predator-uncoil',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 1.12, centerZ: 0.0, distance: 4.50 }),
  stepCueProgress: [0.02, 0.18, 0.36, 0.54, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const twistR = smoothstep(0.08, 0.18, u) * (1 - smoothstep(0.24, 0.30, u))
    const twistL = smoothstep(0.28, 0.38, u) * (1 - smoothstep(0.44, 0.50, u))
    const rawStand = smoothstep(0.58, 0.72, u) * (1 - smoothstep(0.80, 0.94, u))
    const stand = rawStand < 0.002 ? 0 : rawStand
    const tiptoe = smoothstep(0.66, 0.73, u) * (1 - smoothstep(0.79, 0.86, u))

    const pelvY = lerp(0.37, 1.03, stand) + tiptoe * 0.055
    const pelvZ = lerp(-0.16, -0.02, stand)
    const pelvPitch = lerp(26, -2, stand)
    const twistDeg = -twistR * 46 + twistL * 46

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const tipAnkY = Y_BALL + rig.ankleToBallLength * 0.88
    const footX = 0.21

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, lerp(flatAnkY, tipAnkY, tiptoe), lerp(-0.04, 0.0, tiptoe)),
      ballPos: vec3(sign * (footX + 0.02), Y_BALL, 0.075),
      toeDir: norm(vec3(sign * 0.20, 0, 0.98)),
      kneePole: norm(vec3(sign * lerp(0.55, 0.08, stand), lerp(0.14, 0.0, stand), lerp(0.82, 0.99, stand))),
      contact: 'pinned' as const,
      flatSole: tiptoe < 0.05,
    })

    // Hands: grounded in front of feet -> alternating sky twist -> center -> soaring overhead "Y"!
    const squatFloorL = vec3(0.22, Y_WRIST + 0.02, 0.20)
    const squatFloorR = vec3(-0.22, Y_WRIST + 0.02, 0.20)
    const skyL = vec3(0.28, 1.18, 0.02)
    const skyR = vec3(-0.28, 1.18, 0.02)
    const highYL = vec3(0.42, 1.98, 0.04)
    const highYR = vec3(-0.42, 1.98, 0.04)

    const lMid = vec3(lerp(squatFloorL.x, skyL.x, twistL), lerp(squatFloorL.y, skyL.y, twistL), lerp(squatFloorL.z, skyL.z, twistL))
    const rMid = vec3(lerp(squatFloorR.x, skyR.x, twistR), lerp(squatFloorR.y, skyR.y, twistR), lerp(squatFloorR.z, skyR.z, twistR))
    const lPos = vec3(lerp(lMid.x, highYL.x, stand), lerp(lMid.y, highYL.y, stand), lerp(lMid.z, highYL.z, stand))
    const rPos = vec3(lerp(rMid.x, highYR.x, stand), lerp(rMid.y, highYR.y, stand), lerp(rMid.z, highYR.z, stand))

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: lerp(2, -2, stand), yaw: twistDeg * 0.20, roll: 0 },
      spine2: { pitch: lerp(-4, -4, stand), yaw: twistDeg * 0.42, roll: 0 },
      spine3: { pitch: lerp(-6, -4, stand), yaw: twistDeg * 0.38, roll: 0 },
      neck: { pitch: lerp(-8, -4, stand), yaw: twistDeg * 0.30, roll: 0 },
      head: { pitch: lerp(-6, -2, stand), yaw: twistDeg * 0.20, roll: 0 },
      leftScapula: { elevDeg: lerp(-4, 14, Math.max(stand, twistL)), protractM: 0 },
      rightScapula: { elevDeg: lerp(-4, 14, Math.max(stand, twistR)), protractM: 0 },
      leftHand: {
        wristPos: lPos,
        palmNormal: vec3(-1, 0, 0),
        fingerDir: norm(vec3(0.25 * stand, lerp(-0.3, 1.0, Math.max(stand, twistL)), 0.3)),
        elbowPole: norm(vec3(0.65, -0.15, -0.74)),
        contact: 'free',
      },
      rightHand: {
        wristPos: rPos,
        palmNormal: vec3(1, 0, 0),
        fingerDir: norm(vec3(-0.25 * stand, lerp(-0.3, 1.0, Math.max(stand, twistR)), 0.3)),
        elbowPole: norm(vec3(-0.65, -0.15, -0.74)),
        contact: 'free',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 2. primal-stalkers-thread — El Hilo del Acechador (Zancada + Codo + Isquio) [6 steps]
// Long low lizard lunge (rear knee hovering!) -> hands planted inside front foot -> dip inside elbow near ankle -> push hips back extending front leg toes up -> glide forward upright -> swap!
// ============================================================================
export const PRIMAL_STALKERS_THREAD_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-stalkers-thread',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.66, centerZ: 0.0, distance: 3.40 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // 0.00..0.76: Right leg front (+0.38), Left leg straight rear (-0.58). 0.76..0.98: swap!
    const rawSwap = smoothstep(0.75, 0.83, u) * (1 - smoothstep(0.95, 0.995, u))
    const swap = rawSwap < 0.002 ? 0 : rawSwap > 0.998 ? 1 : rawSwap
    const handsDown = smoothstep(0.08, 0.18, u) * (1 - smoothstep(0.62, 0.72, u))
    const elbowDip = smoothstep(0.24, 0.34, u) * (1 - smoothstep(0.40, 0.48, u))
    const rawHam = smoothstep(0.46, 0.54, u) * (1 - smoothstep(0.60, 0.68, u))
    const ham = rawHam < 0.002 ? 0 : rawHam

    const pelvY = lerp(0.58, 0.46, handsDown) - elbowDip * 0.02 + ham * 0.22 + Math.sin(swap * Math.PI) * 0.34
    const pelvZ = lerp(-0.08, 0.02, handsDown) - ham * 0.14
    const pelvPitch = lerp(16, 72, handsDown) + elbowDip * 12 + ham * 18 - Math.sin(swap * Math.PI) * 14

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const swapLift = Math.sin(swap * Math.PI) * 0.08
    const pinned = swap === 0 || swap === 1

    const mkLungeLeg = (sign: 1 | -1, isRear: number) => {
      const frontAnk = vec3(sign * 0.18, flatAnkY + swapLift, 0.38)
      const rearAnk = vec3(sign * 0.14, Y_BALL + rig.ankleToBallLength * 0.86 + swapLift, -0.68)
      const ax = lerp(frontAnk.x, rearAnk.x, isRear)
      const ay = lerp(frontAnk.y, rearAnk.y, isRear)
      const az = lerp(frontAnk.z, rearAnk.z, isRear)
      const frontToeLift = isRear < 0.5 ? ham * 0.07 : 0
      const footPinned = pinned && !(isRear < 0.5 && ham > 0)
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax, Y_BALL + swapLift + frontToeLift, az + lerp(0.115, 0.06, isRear)),
        toeDir: norm(vec3(0, isRear < 0.5 ? ham * 0.65 : 0, 1)),
        kneePole: norm(vec3(sign * 0.10, lerp(0.16, 0.16, isRear), 0.98)),
        contact: footPinned ? ('pinned' as const) : ('free' as const),
        flatSole: isRear < 0.5 && pinned && ham < 0.05,
      }
    }

    // Both hands inside front foot (Right front -> hands at x=+0.02 & +0.20, dipping Right elbow near Right ankle!)
    const lUp = vec3(0.24, pelvY + 0.04, pelvZ + 0.06)
    const rUp = vec3(-0.24, pelvY + 0.04, pelvZ + 0.06)
    const lMat = vec3(0.20, Y_WRIST, lerp(0.32, 0.16, ham))
    const rMat = vec3(-0.02, Y_WRIST, lerp(0.32, 0.16, ham))

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -4 * (1 - elbowDip), yaw: 0, roll: 0 },
      spine3: { pitch: -4 * (1 - elbowDip), yaw: 0, roll: 0 },
      neck: { pitch: -10 * handsDown, yaw: 0, roll: 0 },
      head: { pitch: -6 * handsDown, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(lerp(lUp.x, lMat.x, handsDown), lerp(lUp.y, lMat.y, handsDown), lerp(lUp.z, lMat.z, handsDown)),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.40, 0.10, -0.91)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(lerp(rUp.x, rMat.x, handsDown), lerp(rUp.y, rMat.y, handsDown), lerp(rUp.z, rMat.z, handsDown)),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.46, lerp(0.10, -0.44, elbowDip), -0.77)),
        contact: 'free',
      },
      rightFoot: mkLungeLeg(-1, swap),
      leftFoot: mkLungeLeg(1, 1 - swap),
    }
  },
}

// ============================================================================
// 3. primal-kinetic-whip — Látigo Cinético (Giro Espiral de Brazos Sueltos) [6 steps]
// Elastic standing stance -> pivot trailing heel -> pelvis-ribs-shoulders spiral -> loose rope arms wrap cleanly around waist & ribs -> mirror opposite spiral!
// ============================================================================
export const PRIMAL_KINETIC_WHIP_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-kinetic-whip',
  archetype: 'deep_squat',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.0, distance: 3.75 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Smooth wide spiral left (+1), then right (-1), then agile crisp left/right wave!
    const env = smoothstep(0.06, 0.16, u) * (1 - smoothstep(0.90, 0.99, u))
    const swing = Math.sin(u * Math.PI * 4) * env // +1 = twist Left (+yaw), -1 = twist Right (-yaw)
    const pelvYaw = swing * 40
    const spineYaw = swing * 32
    const shiftX = swing * 0.06

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.22

    // Trailing heel pivots softly upward slightly when swinging away!
    const mkWhipFoot = (sign: 1 | -1) => {
      const pivot = Math.max(0, -sign * swing) * 0.35
      return {
        anklePos: vec3(sign * footX, flatAnkY + pivot * 0.05, -0.02),
        ballPos: vec3(sign * footX, Y_BALL, 0.09),
        toeDir: norm(vec3(Math.sin(degToRad(swing * 22)), 0, Math.cos(degToRad(swing * 22)))),
        kneePole: norm(vec3(sign * 0.10 + swing * 0.25, 0, 0.96)),
        contact: 'free' as const,
        flatSole: pivot < 0.05,
      }
    }

    // Loose heavy rope arms lagging slightly behind torso rotation & wrapping gently around front/back ribs!
    const armPhase = Math.sin((u - 0.03) * Math.PI * 4) * env
    const totAng = degToRad(pelvYaw + spineYaw * 0.7)
    // Left arm wraps behind back when twisting Left (+), wraps across front belly when twisting Right (-)!
    const lWrap = armPhase
    const rWrap = -armPhase

    const mkRopeArm = (sign: 1 | -1, wrap: number) => {
      // Base hanging by side in rotated torso frame + centrifugal swing + wrap across belly/back!
      const sideX = sign * lerp(0.28, 0.14, Math.abs(wrap))
      const frontZ = wrap < 0 ? 0.24 * Math.abs(wrap) : -0.22 * wrap
      const liftY = 0.92 + Math.abs(wrap) * 0.14
      const wx = shiftX + sideX * Math.cos(totAng) + frontZ * Math.sin(totAng)
      const wz = -sideX * Math.sin(totAng) + frontZ * Math.cos(totAng)
      return {
        wristPos: vec3(wx, liftY, wz),
        palmNormal: norm(vec3(-sign, 0, 0)),
        fingerDir: norm(vec3(0, -0.8, 0.6)),
        elbowPole: norm(vec3(sign * 0.78 * Math.cos(totAng), -0.25, -sign * 0.78 * Math.sin(totAng) - 0.55)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(shiftX, 0.995, -0.02),
      pelvisYawDeg: pelvYaw,
      pelvisPitchDeg: 2,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: spineYaw * 0.28, roll: 0 },
      spine2: { pitch: 0, yaw: spineYaw * 0.40, roll: 0 },
      spine3: { pitch: 0, yaw: spineYaw * 0.32, roll: 0 },
      neck: { pitch: 0, yaw: spineYaw * 0.30, roll: 0 },
      head: { pitch: 0, yaw: spineYaw * 0.25, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      leftHand: mkRopeArm(1, lWrap),
      rightHand: mkRopeArm(-1, rWrap),
      leftFoot: mkWhipFoot(1),
      rightFoot: mkWhipFoot(-1),
    }
  },
}

// ============================================================================
// 4. primal-single-leg-scan — Escaneo de Equilibrio a Una Pierna (Brújula) [6 steps]
// Grounded Left tripod foot -> engage glute medius -> compass reach Right leg Forward -> Lateral -> Long Behind with torso hinge -> return!
// ============================================================================
export const PRIMAL_SINGLE_LEG_SCAN_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-single-leg-scan',
  archetype: 'deep_squat',
  cycleDurationSec: 9.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.96, centerZ: 0.0, distance: 3.75 }),
  stepCueProgress: [0.02, 0.16, 0.34, 0.52, 0.72, 0.90],
  seamlessLoop: true,
  evaluate(u, rig) {
    const fwd = smoothstep(0.22, 0.34, u) * (1 - smoothstep(0.40, 0.48, u))
    const lat = smoothstep(0.44, 0.54, u) * (1 - smoothstep(0.58, 0.66, u))
    const back = smoothstep(0.64, 0.74, u) * (1 - smoothstep(0.82, 0.92, u))

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const pelvX = 0.12 // Centered cleanly directly over Left tripod foot!
    const pelvY = lerp(0.985, 0.92, Math.max(fwd, lat) * 0.6 + back * 0.9)
    const pelvPitch = lerp(2, 34, back) - fwd * 4

    // Grounded Left tripod foot (0.0 mm drift!)
    const leftFoot = {
      anklePos: vec3(0.12, flatAnkY, -0.02),
      ballPos: vec3(0.12, Y_BALL, 0.095),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(0.04, 0, 1)),
      contact: 'pinned' as const,
      flatSole: true,
    }

    // Hovering Right compass leg: neutral -> Forward -> Lateral -> Long Back!
    let rAnk = vec3(-0.08, 0.18, -0.02)
    if (fwd > 0.001) {
      rAnk = vec3(lerp(-0.08, -0.04, fwd), lerp(0.18, 0.14, fwd), lerp(-0.02, 0.62, fwd))
    } else if (lat > 0.001) {
      rAnk = vec3(lerp(-0.08, -0.62, lat), lerp(0.18, 0.16, lat), -0.02)
    } else if (back > 0.001) {
      rAnk = vec3(lerp(-0.08, -0.06, back), lerp(0.18, 0.34, back), lerp(-0.02, -0.74, back))
    }

    return {
      pelvisPos: vec3(pelvX, pelvY, -0.02),
      pelvisYawDeg: 0,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -10 * back, yaw: 0, roll: 0 },
      head: { pitch: -8 * back, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0 },
      rightScapula: { elevDeg: -4, protractM: 0 },
      // Natural open balance arms!
      leftHand: {
        wristPos: vec3(pelvX + 0.44, 1.02 - back * 0.10, 0.08 + back * 0.16),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(1, -0.2, 0),
        elbowPole: norm(vec3(0.55, -0.25, -0.79)),
        contact: 'free',
      },
      rightHand: {
        wristPos: vec3(pelvX - 0.44, 1.02 - back * 0.10, 0.08 + back * 0.16),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(-1, -0.2, 0),
        elbowPole: norm(vec3(-0.55, -0.25, -0.79)),
        contact: 'free',
      },
      leftFoot,
      rightFoot: {
        anklePos: rAnk,
        ballPos: vec3(rAnk.x, Math.max(Y_BALL, rAnk.y - 0.04), rAnk.z + 0.10),
        toeDir: vec3(0, -0.2, 1),
        kneePole: norm(vec3(-0.15, 0.10, 0.98)),
        contact: 'free',
        flatSole: false,
      },
    }
  },
}

// ============================================================================
// 5. primal-spine-wave — Ola Espinal Vertical (Descompresión Segmentaria) [6 steps]
// Standing lateral silhouette -> drive knees & pelvis forward -> sequential upward wave chest & gaze open -> reverse wave chin tuck, thoracic dome, hips back -> flow!
// ============================================================================
interface SpineWaveKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly s1: number
  readonly s2: number
  readonly s3: number
  readonly nk: number
  readonly hd: number
}

const SPINE_WAVE_KEYS: readonly SpineWaveKey[] = [
  // Neutral tall stance
  { t: 0.0, pelvY: 1.005, pelvZ: -0.02, pelvPitch: 2, s1: 0, s2: 0, s3: 0, nk: 0, hd: 0 },
  // Knees & pelvis drive smoothly forward initiating ascending wave
  { t: 0.18, pelvY: 0.96, pelvZ: 0.10, pelvPitch: -12, s1: 8, s2: 12, s3: 8, nk: 4, hd: 2 },
  // Wave travels up through belly & chest projecting sternum proudly forward!
  { t: 0.34, pelvY: 0.98, pelvZ: 0.06, pelvPitch: -8, s1: -10, s2: -14, s3: -12, nk: -4, hd: -2 },
  // Crown & gaze complete ascending wave cleanly
  { t: 0.50, pelvY: 1.00, pelvZ: 0.02, pelvPitch: -4, s1: -8, s2: -14, s3: -14, nk: -12, hd: -8 },
  // Invert from top down: tuck chin -> round thoracic dome -> pull ribs & pelvis back!
  { t: 0.68, pelvY: 0.95, pelvZ: -0.10, pelvPitch: 26, s1: 12, s2: 18, s3: 18, nk: 16, hd: 12 },
  // Smooth elastic unroll chaining back into ascending wave
  { t: 0.86, pelvY: 0.97, pelvZ: 0.06, pelvPitch: -6, s1: -4, s2: -8, s3: -6, nk: -4, hd: -2 },
]

export const PRIMAL_SPINE_WAVE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-spine-wave',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.98, centerZ: 0.0, distance: 3.80 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.50, 0.68, 0.86],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(SPINE_WAVE_KEYS, u)
    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footX = 0.145

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, flatAnkY, -0.04),
      ballPos: vec3(sign * footX, Y_BALL, 0.075),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.04, 0, 1)),
      contact: 'pinned' as const,
      flatSole: true,
    })

    // Arms hang loose & fluid at sides tracking the subtle thoracic shift!
    const mkLooseHand = (sign: 1 | -1) => ({
      wristPos: vec3(sign * 0.24, k.pelvY - 0.10, k.pelvZ + k.s2 * 0.004),
      palmNormal: vec3(-sign, 0, 0),
      fingerDir: vec3(0, -1, 0),
      elbowPole: norm(vec3(sign * 0.35, 0, -0.93)),
      contact: 'free' as const,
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
      leftScapula: { elevDeg: -4, protractM: k.s2 * 0.0012 },
      rightScapula: { elevDeg: -4, protractM: k.s2 * 0.0012 },
      leftHand: mkLooseHand(1),
      rightHand: mkLooseHand(-1),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 6. primal-lateral-ape-walk — Paso de Simio Lateral (Ape Walk) [6 steps]
// Deep squat at +0.34 -> turn gaze Right (-X) -> plant hands at center -> transfer weight & swing feet silently laterally to -0.34 -> land deep squat -> mirror hop back to +0.34!
// ============================================================================
export const PRIMAL_LATERAL_APE_WALK_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-lateral-ape-walk',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'frontal',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.48, centerZ: 0.05, distance: 3.15 }),
  stepCueProgress: [0.02, 0.18, 0.32, 0.44, 0.58, 0.80],
  seamlessLoop: true,
  evaluate(u, rig) {
    // Hop 1 (+0.34 -> -0.34): hands plant u=0.14..0.52, feet fly u=0.34..0.50!
    // Hop 2 (-0.34 -> +0.34): hands plant u=0.66..0.94, feet fly u=0.76..0.90!
    const hop1 = smoothstep(0.34, 0.50, u)
    const hop2 = smoothstep(0.76, 0.90, u)
    const bodyShift = hop1 - hop2 // 0 -> 1 -> 0
    const feetX = lerp(0.34, -0.34, bodyShift)

    const air1 = Math.sin(smoothstep(0.34, 0.50, u) * Math.PI)
    const air2 = Math.sin(smoothstep(0.76, 0.90, u) * Math.PI)
    const air = Math.max(air1, air2)

    const plant1 = smoothstep(0.14, 0.24, u) * (1 - smoothstep(0.50, 0.58, u))
    const plant2 = smoothstep(0.64, 0.72, u) * (1 - smoothstep(0.90, 0.97, u))
    const plant = Math.max(plant1, plant2)

    // Center of mass glides cleanly over planted hands before feet leave floor (keeping arms glued solidly on mat during air swing!)
    const comShift = smoothstep(0.22, 0.48, u) - smoothstep(0.68, 0.92, u)
    const pelvX = lerp(0.34, -0.34, comShift)
    const pelvY = lerp(0.37, 0.43, air) + plant * 0.03
    const pelvZ = lerp(-0.14, -0.02, plant)
    const pelvPitch = lerp(24, 68, plant)
    const pelvYaw = -plant1 * 18 + plant2 * 18

    const flatAnkY = MAT_SURFACE_Y + rig.ankleRestHeight
    const footSpread = 0.18
    const feetGrounded = air < 0.002

    const mkApeFoot = (sign: 1 | -1) => ({
      anklePos: vec3(feetX + sign * footSpread, flatAnkY + air * 0.14, -0.02),
      ballPos: vec3(feetX + sign * (footSpread + 0.02), Y_BALL + air * 0.12, 0.09),
      toeDir: norm(vec3(sign * 0.22, 0, 0.97)),
      kneePole: norm(vec3(sign * 0.50, 0.16, 0.85)),
      contact: feetGrounded ? ('pinned' as const) : ('free' as const),
      flatSole: feetGrounded,
    })

    // Hands: rest loosely between knees in squat -> plant firmly at x=0±0.20, z=+0.28 ahead/side!
    const handTargetX = 0.0 // Center landing pad between +0.34 and -0.34!
    const mkApeHand = (sign: 1 | -1) => {
      const rest = vec3(pelvX + sign * 0.16, 0.34, 0.12)
      const planted = vec3(handTargetX + sign * 0.19, Y_WRIST, 0.28)
      return {
        wristPos: vec3(
          lerp(rest.x, planted.x, plant),
          lerp(rest.y, planted.y, plant),
          lerp(rest.z, planted.z, plant),
        ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(sign * 0.45, 0.15, -0.88)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(pelvX, pelvY, pelvZ),
      pelvisYawDeg: pelvYaw,
      pelvisPitchDeg: pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -4, yaw: 0, roll: 0 },
      spine3: { pitch: -6, yaw: 0, roll: 0 },
      neck: { pitch: -10, yaw: pelvYaw * 0.4, roll: 0 },
      head: { pitch: -6, yaw: pelvYaw * 0.3, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 * plant },
      rightScapula: { elevDeg: -4, protractM: 0.01 * plant },
      leftHand: mkApeHand(1),
      rightHand: mkApeHand(-1),
      leftFoot: mkApeFoot(1),
      rightFoot: mkApeFoot(-1),
    }
  },
}

// ============================================================================
// 7. primal-low-lizard-crawl — Arrastre del Lagarto Rasante (Low Lizard Crawl) [6 steps]
// Razor-low hovering crawl -> wide outside front knee + opposite long front arm -> thoracic lateral reptile wave -> contralateral switch!
// ============================================================================
export const PRIMAL_LOW_LIZARD_CRAWL_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-low-lizard-crawl',
  archetype: 'rotational_crawl',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.28, centerZ: -0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.18, 0.34, 0.52, 0.70, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    // Cyclic contralateral reptile phase: phase=0 (R knee wide + L arm long) <-> phase=1 (L knee wide + R arm long)!
    const phase = 0.5 - 0.5 * Math.cos(u * Math.PI * 2) // 0 -> 1 -> 0 seamlessly!
    const swingUp = Math.sin(u * Math.PI * 2) // +/- lift arc during limb reach!

    const pelvY = 0.24
    const pelvZ = -0.04
    const latBend = lerp(-12, 12, phase)

    // Right foot: wide forward at phase=0 ((-0.36, z=+0.08)), straight long rear at phase=1 ((-0.14, z=-0.88))!
    // Left foot: straight long rear at phase=0 ((+0.14, z=-0.88)), wide forward at phase=1 ((+0.36, z=+0.08))!
    const mkLizardLeg = (sign: 1 | -1, fwdBlend: number, liftSign: number) => {
      const lift = Math.max(0, liftSign * swingUp) * 0.06
      const ax = sign * lerp(0.14, 0.36, fwdBlend)
      const az = lerp(-0.88, 0.04, fwdBlend)
      const ay = Y_SHIN_ANKLE + 0.02 + lift
      return {
        anklePos: vec3(ax, ay, az),
        ballPos: vec3(ax + sign * 0.08 * fwdBlend, Y_BALL + lift, az + lerp(-0.08, 0.06, fwdBlend)),
        toeDir: norm(vec3(sign * lerp(0.1, 0.85, fwdBlend), 0, lerp(1, 0.5, fwdBlend))),
        kneePole: norm(vec3(sign * lerp(0.25, 0.96, fwdBlend), lerp(0.10, 0.20, fwdBlend), lerp(0.96, 0.18, fwdBlend))),
        contact: 'free' as const,
        flatSole: false,
      }
    }

    // Arms: tucked close by ribs when same-side leg is forward, reaching long ahead when opposite leg is forward!
    const mkLizardArm = (sign: 1 | -1, reachBlend: number, liftSign: number) => {
      const lift = Math.max(0, liftSign * swingUp) * 0.05
      const wx = sign * lerp(0.28, 0.20, reachBlend)
      const wz = lerp(0.24, 0.72, reachBlend)
      return {
        wristPos: vec3(wx, Y_WRIST + lift, wz),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(sign * 0.86, 0.28, -0.42)),
        contact: 'free' as const,
      }
    }

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 89,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: latBend * 0.30 },
      spine2: { pitch: -2, yaw: 0, roll: latBend * 0.40 },
      spine3: { pitch: -4, yaw: 0, roll: latBend * 0.30 },
      neck: { pitch: -10, yaw: -latBend * 0.5, roll: 0 },
      head: { pitch: -8, yaw: -latBend * 0.4, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: mkLizardArm(1, 1 - phase, -1),
      rightHand: mkLizardArm(-1, phase, 1),
      rightFoot: mkLizardLeg(-1, 1 - phase, -1),
      leftFoot: mkLizardLeg(1, phase, 1),
    }
  },
}

// ============================================================================
// 8. exp-dns-bird-dog-reach — Perro-Pájaro Contralateral (Estabilidad Espinal DNS) [5 steps]
// Neutral quadruped -> exhale extend Right arm + Left leg horizontally -> 2s hold level pelvis -> inhale return -> mirror Left arm + Right leg!
// ============================================================================
export const EXP_DNS_BIRD_DOG_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-dns-bird-dog-reach',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.46, centerZ: -0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.22, 0.40, 0.58, 0.78],
  seamlessLoop: true,
  evaluate(u) {
    // Phase 1 (Right arm + Left leg): 0.12..0.52. Phase 2 (Left arm + Right leg): 0.64..0.94!
    const rawExt1 = smoothstep(0.12, 0.24, u) * (1 - smoothstep(0.44, 0.54, u))
    const rawExt2 = smoothstep(0.64, 0.76, u) * (1 - smoothstep(0.88, 0.96, u))
    const ext1 = rawExt1 < 0.002 ? 0 : rawExt1
    const ext2 = rawExt2 < 0.002 ? 0 : rawExt2

    const kneeZ = -0.28
    const pelvZ = kneeZ + 0.068
    const ankZ = kneeZ - 0.446
    const kneeX = 0.14
    const handX = 0.19
    const handZ = 0.29

    const mkBdLeg = (sign: 1 | -1, ext: number) => {
      const groundAnk = vec3(sign * kneeX, Y_SHIN_ANKLE, ankZ)
      const reachAnk = vec3(sign * kneeX, 0.46, pelvZ - 0.94)
      const pos = vec3(lerp(groundAnk.x, reachAnk.x, ext), lerp(groundAnk.y, reachAnk.y, ext), lerp(groundAnk.z, reachAnk.z, ext))
      return {
        anklePos: pos,
        ballPos: vec3(pos.x, Math.max(Y_BALL, pos.y - 0.05), pos.z - 0.09),
        toeDir: norm(vec3(0, lerp(-0.1, -0.9, ext), lerp(-1, -0.4, ext))),
        kneePole: norm(vec3(sign * 0.04, lerp(-0.45, -0.15, ext), lerp(0.89, 0.98, ext))),
        contact: ext === 0 ? ('pinned' as const) : ('free' as const),
        flatSole: false,
      }
    }

    const mkBdHand = (sign: 1 | -1, ext: number) => {
      const groundH = vec3(sign * handX, Y_WRIST, handZ)
      const reachH = vec3(sign * handX, 0.58, 0.78)
      const pos = vec3(lerp(groundH.x, reachH.x, ext), lerp(groundH.y, reachH.y, ext), lerp(groundH.z, reachH.z, ext))
      return {
        wristPos: pos,
        palmNormal: norm(vec3(-sign * ext, -(1 - ext), 0)),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(sign * 0.30, 0.05, -0.95)),
        contact: ext === 0 ? ('pinned' as const) : ('free' as const),
      }
    }

    return {
      pelvisPos: vec3(0, 0.505, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 84,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -4, yaw: 0, roll: 0 },
      head: { pitch: -2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -2, protractM: 0.01 },
      rightScapula: { elevDeg: -2, protractM: 0.01 },
      rightHand: mkBdHand(-1, ext1),
      leftHand: mkBdHand(1, ext2),
      leftFoot: mkBdLeg(1, ext1),
      rightFoot: mkBdLeg(-1, ext2),
    }
  },
}

// ============================================================================
// 9. exp-forearm-quadruped-rock — Balanceo Cuadrúpedo en Antebrazos (Sin Carga de Muñeca) [6 steps]
// Parallel grounded forearms + knees under hips -> ribs stacked -> exhale rock glutes back toward heels keeping neutral lumbar -> hold -> inhale glide shoulders over elbows!
// ============================================================================
interface FRockKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
}

const FROCK_KEYS: readonly FRockKey[] = [
  { t: 0.0, pelvY: 0.48, pelvZ: -0.18, pelvPitch: 100 },
  { t: 0.18, pelvY: 0.48, pelvZ: -0.18, pelvPitch: 100 },
  { t: 0.38, pelvY: 0.43, pelvZ: -0.32, pelvPitch: 96 },
  { t: 0.54, pelvY: 0.43, pelvZ: -0.32, pelvPitch: 96 },
  { t: 0.72, pelvY: 0.48, pelvZ: -0.18, pelvPitch: 100 },
  { t: 0.88, pelvY: 0.44, pelvZ: -0.30, pelvPitch: 97 },
]

export const EXP_FOREARM_QUADRUPED_ROCK_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-forearm-quadruped-rock',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.0,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.38, centerZ: -0.04, distance: 2.75 }),
  stepCueProgress: [0.02, 0.18, 0.38, 0.54, 0.72, 0.88],
  seamlessLoop: true,
  evaluate(u) {
    const k = evalPeriodicRecord(FROCK_KEYS, u)
    const ankZ = -0.70
    const kneeX = 0.14
    const handX = 0.18
    const handZ = 0.40

    const mkLeg = (sign: 1 | -1) => ({
      anklePos: vec3(sign * kneeX, Y_SHIN_ANKLE + 0.015, ankZ),
      ballPos: vec3(sign * kneeX, Y_BALL, ankZ - 0.115),
      toeDir: vec3(0, -0.1, -1),
      kneePole: norm(vec3(sign * 0.04, 0.04, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -2, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.32, -0.30, -0.90)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.32, -0.30, -0.90)),
        contact: 'pinned',
      },
      leftFoot: mkLeg(1),
      rightFoot: mkLeg(-1),
    }
  },
}

// ============================================================================
// 10. exp-forearm-dolphin-flow — Flujo Delfín en Antebrazos (Cadena Posterior) [6 steps]
// Forearm plank -> press forearms lifting hips HIGH into inverted-V Dolphin -> open chest/axillae toward thighs -> heels press down -> inhale glide back to straight Forearm Plank!
// ============================================================================
interface DolphinKey {
  readonly t: number
  readonly pelvY: number
  readonly pelvZ: number
  readonly pelvPitch: number
  readonly heelDrop: number
}

const DOLPHIN_KEYS: readonly DolphinKey[] = [
  // Solid aligned Forearm Plank (straight legs hovering cleanly, elbows & forearms resting flat on mat!)
  { t: 0.0, pelvY: 0.31, pelvZ: 0.09, pelvPitch: 89, heelDrop: 0 },
  // Exhale press forearms rising hips into inverted-V
  { t: 0.22, pelvY: 0.51, pelvZ: -0.05, pelvPitch: 112, heelDrop: 0.25 },
  // Peak Dolphin: hips high, chest melting toward thighs, long dorsal spine, forearms pinned flush!
  { t: 0.42, pelvY: 0.64, pelvZ: -0.14, pelvPitch: 122, heelDrop: 0.65 },
  // Deep heel-drop posterior chain lengthen
  { t: 0.56, pelvY: 0.65, pelvZ: -0.15, pelvPitch: 124, heelDrop: 0.80 },
  // Inhale glide shoulders forward over elbows back to straight Forearm Plank!
  { t: 0.78, pelvY: 0.31, pelvZ: 0.09, pelvPitch: 89, heelDrop: 0 },
  // Solid Forearm Plank hold
  { t: 0.92, pelvY: 0.31, pelvZ: 0.09, pelvPitch: 89, heelDrop: 0 },
]

export const EXP_FOREARM_DOLPHIN_FLOW_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-forearm-dolphin-flow',
  archetype: 'sagittal_wave',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.50, centerZ: -0.02, distance: 2.95 }),
  stepCueProgress: [0.02, 0.22, 0.42, 0.56, 0.78, 0.92],
  seamlessLoop: true,
  evaluate(u, rig) {
    const k = evalPeriodicRecord(DOLPHIN_KEYS, u)
    const footZBall = -0.76
    const footX = 0.145
    const handX = 0.18
    const handZ = 0.49

    const mkFoot = (sign: 1 | -1) => {
      const plankAnk = vec3(sign * footX, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51)
      const flatAnk = vec3(sign * footX, MAT_SURFACE_Y + rig.ankleRestHeight, footZBall - 0.115)
      return {
        anklePos: vec3(sign * footX, lerp(plankAnk.y, flatAnk.y, k.heelDrop), lerp(plankAnk.z, flatAnk.z, k.heelDrop)),
        ballPos: vec3(sign * footX, Y_BALL, footZBall),
        toeDir: vec3(0, 0, 1),
        kneePole: norm(vec3(sign * 0.05, 0.04, 0.99)),
        contact: 'pinned' as const,
        flatSole: k.heelDrop > 0.7,
      }
    }

    return {
      pelvisPos: vec3(0, k.pelvY, k.pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: k.pelvPitch,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: -2, yaw: 0, roll: 0 },
      spine3: { pitch: -4, yaw: 0, roll: 0 },
      neck: { pitch: -4, yaw: 0, roll: 0 },
      head: { pitch: -2, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -4, protractM: 0.01 },
      leftHand: {
        wristPos: vec3(handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(0.18, -0.86, -0.48)),
        contact: 'pinned',
      },
      rightHand: {
        wristPos: vec3(-handX, Y_WRIST, handZ),
        palmNormal: vec3(0, -1, 0),
        fingerDir: vec3(0, 0, 1),
        elbowPole: norm(vec3(-0.18, -0.86, -0.48)),
        contact: 'pinned',
      },
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 11. exp-forearm-plank-wave — Plancha en Antebrazos con Alcance Alterno [5 steps]
// Wide-stance Forearm Plank -> micro-shift Left forearm -> reach Right arm straight forward tapping far mat -> return -> mirror Left reach keeping hips locked level!
// ============================================================================
export const EXP_FOREARM_PLANK_WAVE_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-forearm-plank-wave',
  archetype: 'rotational_crawl',
  cycleDurationSec: 8.5,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.34, centerZ: 0.0, distance: 2.95 }),
  stepCueProgress: [0.02, 0.20, 0.38, 0.58, 0.78],
  seamlessLoop: true,
  evaluate(u, rig) {
    const rawR = smoothstep(0.24, 0.38, u) * (1 - smoothstep(0.46, 0.58, u))
    const rawL = smoothstep(0.66, 0.78, u) * (1 - smoothstep(0.86, 0.96, u))
    const reachR = rawR < 0.002 ? 0 : rawR
    const reachL = rawL < 0.002 ? 0 : rawL

    const footZBall = -0.84
    const footX = 0.22 // Wide anti-rotation base (razor-straight hovering forearm plank legs!)
    const handX = 0.18
    const baseHandZ = 0.64

    const mkFoot = (sign: 1 | -1) => ({
      anklePos: vec3(sign * footX, Y_BALL + rig.ankleToBallLength * 0.86, footZBall - rig.ankleToBallLength * 0.51),
      ballPos: vec3(sign * footX, Y_BALL, footZBall),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(sign * 0.05, -0.05, 0.99)),
      contact: 'pinned' as const,
      flatSole: false,
    })

    const mkPlankArm = (sign: 1 | -1, reach: number) => ({
      wristPos: vec3(sign * handX, Y_WRIST + Math.sin(reach * Math.PI) * 0.04, lerp(baseHandZ, 0.88, reach)),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(0, 0, 1),
      elbowPole: norm(vec3(sign * 0.22, lerp(-0.82, -0.25, reach), lerp(-0.52, -0.94, reach))),
      contact: reach === 0 ? ('pinned' as const) : ('free' as const),
    })

    return {
      pelvisPos: vec3((reachR - reachL) * 0.03, 0.30, 0.02),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 89,
      pelvisRollDeg: 0,
      spine1: { pitch: 0, yaw: 0, roll: 0 },
      spine2: { pitch: 0, yaw: 0, roll: 0 },
      spine3: { pitch: 0, yaw: 0, roll: 0 },
      neck: { pitch: -6, yaw: 0, roll: 0 },
      head: { pitch: -4, yaw: 0, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.02 },
      rightScapula: { elevDeg: -4, protractM: 0.02 },
      leftHand: mkPlankArm(1, reachL),
      rightHand: mkPlankArm(-1, reachR),
      leftFoot: mkFoot(1),
      rightFoot: mkFoot(-1),
    }
  },
}

// ============================================================================
// 12. exp-forearm-side-reach — Plancha Lateral en Antebrazo con Giro Torácico [5 steps]
// Right forearm side plank facing camera -> Left arm tall to sky -> exhale thread Left arm under ribcage rotating thoracic chest -> hold high hip -> inhale open back to sky!
// ============================================================================
export const EXP_FOREARM_SIDE_REACH_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'exp-forearm-side-reach',
  archetype: 'rotational_crawl',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({ centerY: 0.56, centerZ: 0.0, distance: 3.35 }),
  stepCueProgress: [0.02, 0.22, 0.42, 0.64, 0.84],
  seamlessLoop: true,
  evaluate(u) {
    // Two crisp thread-under-ribcage & sky-open waves!
    const thread1 = smoothstep(0.14, 0.36, u) * (1 - smoothstep(0.48, 0.66, u))
    const thread2 = smoothstep(0.74, 0.85, u) * (1 - smoothstep(0.89, 0.98, u))
    const thread = Math.max(thread1, thread2)

    // Left forearm side-plank facing -X camera (spin=-90°, head at +Z, feet at -Z, Right arm reaching sky & threading under ribs!)
    // Consistent with side-bend-arch & open-book framing so chest & threading arm are 100% visible!
    const pelvY = 0.41
    const pelvZ = -0.02
    const twistDeg = thread * 64 // +yaw rotates chest downward toward mat/under ribs!

    const lFoot = {
      anklePos: vec3(0.0, 0.085, -0.84),
      ballPos: vec3(-0.08, 0.075, -0.84),
      toeDir: vec3(-1, 0, 0),
      kneePole: norm(vec3(-0.95, 0.05, 0.30)),
      contact: 'pinned' as const,
      flatSole: false,
    }
    const rFoot = {
      anklePos: vec3(-0.06, 0.16, -0.80),
      ballPos: vec3(-0.15, 0.14, -0.80),
      toeDir: vec3(-1, 0, 0),
      kneePole: norm(vec3(-0.95, 0.15, 0.28)),
      contact: 'pinned' as const,
      flatSole: false,
    }

    // Bottom (Left) forearm anchored perpendicular across mat right under Left shoulder (elbow rests cleanly ON TOP of mat!)
    const leftHand = {
      wristPos: vec3(-0.24, Y_WRIST, 0.44),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(-1, 0, 0),
      elbowPole: norm(vec3(0.76, -0.35, -0.54)),
      contact: 'free' as const,
    }

    // Top (Right) arm sweeps smoothly in a wide anterior arc from straight sky ((0.0, 1.08, 0.44)) down & under ribs ((+0.32, 0.22, 0.34))!
    const arcAng = lerp(Math.PI * 0.5, -Math.PI * 0.14, thread)
    const rPos = vec3(
      lerp(0.0, 0.32, thread) - Math.sin(thread * Math.PI) * 0.62,
      0.56 + Math.sin(arcAng) * 0.54,
      lerp(0.44, 0.34, thread) + Math.sin(thread * Math.PI) * 0.18,
    )

    return {
      pelvisPos: vec3(0, pelvY, pelvZ),
      pelvisYawDeg: 0,
      pelvisPitchDeg: 75,
      pelvisRollDeg: 0,
      pelvisAxialSpinDeg: -90,
      spine1: { pitch: 0, yaw: twistDeg * 0.20, roll: 0 },
      spine2: { pitch: 0, yaw: twistDeg * 0.42, roll: 0 },
      spine3: { pitch: 0, yaw: twistDeg * 0.38, roll: 0 },
      neck: { pitch: 0, yaw: twistDeg * 0.30, roll: 0 },
      head: { pitch: 0, yaw: twistDeg * 0.25, roll: 0 },
      leftScapula: { elevDeg: -4, protractM: 0.01 },
      rightScapula: { elevDeg: -2, protractM: 0.01 * thread },
      leftHand,
      rightHand: {
        wristPos: rPos,
        palmNormal: norm(vec3(0, -1, 0)),
        fingerDir: norm(vec3(thread, 1 - thread, 0)),
        elbowPole: norm(vec3(-0.55, 0.45, -0.70)),
        contact: 'free',
      },
      leftFoot: lFoot,
      rightFoot: rFoot,
    }
  },
}

export const TANDA6_PRIMAL_CORE_3D_SPECS: readonly ExerciseMotion3DSpec[] = [
  PRIMAL_PREDATOR_UNCOIL_3D_SPEC,
  PRIMAL_STALKERS_THREAD_3D_SPEC,
  PRIMAL_KINETIC_WHIP_3D_SPEC,
  PRIMAL_SINGLE_LEG_SCAN_3D_SPEC,
  PRIMAL_SPINE_WAVE_3D_SPEC,
  PRIMAL_LATERAL_APE_WALK_3D_SPEC,
  PRIMAL_LOW_LIZARD_CRAWL_3D_SPEC,
  EXP_DNS_BIRD_DOG_3D_SPEC,
  EXP_FOREARM_QUADRUPED_ROCK_3D_SPEC,
  EXP_FOREARM_DOLPHIN_FLOW_3D_SPEC,
  EXP_FOREARM_PLANK_WAVE_3D_SPEC,
  EXP_FOREARM_SIDE_REACH_3D_SPEC,
]
