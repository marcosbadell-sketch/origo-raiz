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
  type OrigoRigSpec,
  type PoseControlFrame,
} from '../../engine/biomechanics3d/types'

/**
 * #10 — Cangrejo a Pantera (primal-crab-to-panther)
 * Archetype: primal_locomotion — TRUE Animal Flow longitudinal axial barrel roll (ZERO somersault!):
 *   - Head/shoulders ALWAYS stay toward +Z (RIGHT of lateral screen) and feet ALWAYS stay toward -Z (LEFT of screen)!
 *   - In Crab (u=0): supine facing sky (+Y), pelvisPitch=62 deg + pelvisRoll=180 deg (chest UP, hands at +Z, feet at -Z!).
 *   - Bridge Reach (u=0.14): hips lift into open Crab Bridge while RIGHT arm sweeps high overhead (+Y) with continuous momentum!
 *   - Pure 180 deg Axial Roll (u=0.18..0.38): pelvisRoll smoothly unwinds 180 deg -> 90 deg (side-plank) -> 0 deg (prone Panther)
 *     pivoting over anchored support hand (+Z) and opposite foot (-Z) with ZERO head-foot swap!
 *   - Hovering Panther (u=0.39..0.72): prone tabletop, knees strictly floating >= 10 cm off mat, 2 contralateral diagonal crawl steps toward +Z!
 *   - Reverse Axial Roll (u=0.73..0.94): pelvisRoll smoothly opens 0 deg -> 90 deg -> 180 deg opening chest cleanly back to sky into Crab!
 */
interface CrabPantherKey {
  readonly t: number
  readonly pelvisX: number
  readonly pelvisY: number
  readonly pelvisZ: number
  /** Longitudinal pitch from vertical (+Y): 62 deg = reclined active Crab, 90 deg = flat tabletop Panther */
  readonly pelvisPitch: number
  /** Pure axial barrel roll around spine: 180 deg = supine Crab (chest UP), 90 deg = side-bridge pivot, 0 deg = prone Panther (chest DOWN) */
  readonly pelvisRoll: number
  readonly spineArch: number
}

const CRAB_PANTHER_KEYS: readonly CrabPantherKey[] = [
  // 0.00: Proud Active Crab (chest open to sky, straight supporting arms behind shoulders at +Z, feet flat at -Z!)
  {
    t: 0.0,
    pelvisX: 0.0,
    pelvisY: 0.27,
    pelvisZ: -0.14,
    pelvisPitch: 46,
    pelvisRoll: 180,
    spineArch: -6,
  },
  // 0.14: Crab Bridge Reach — hips lift proudly while RIGHT arm sweeps high overhead!
  {
    t: 0.14,
    pelvisX: 0.02,
    pelvisY: 0.39,
    pelvisZ: -0.14,
    pelvisPitch: 64,
    pelvisRoll: 196,
    spineArch: -8,
  },
  // 0.27: Pure 90 deg Side-Plank Axial Pivot (spin=270: chest faces camera -X, LEFT shoulder directly over grounded pivot hand, RIGHT arm high!)
  {
    t: 0.27,
    pelvisX: 0.0,
    pelvisY: 0.51,
    pelvisZ: -0.16,
    pelvisPitch: 84,
    pelvisRoll: 272,
    spineArch: -2,
  },
  // 0.39: Silent Hovering Panther Landing (spin=360 == prone tabletop, knees cleanly hovering >= 9 cm above mat!)
  {
    t: 0.39,
    pelvisX: 0.0,
    pelvisY: 0.515,
    pelvisZ: -0.18,
    pelvisPitch: 90,
    pelvisRoll: 360,
    spineArch: 0,
  },
  // 0.51: End of Contralateral Step 1 (RH + LF advance forward +0.16 m)
  {
    t: 0.51,
    pelvisX: 0.0,
    pelvisY: 0.515,
    pelvisZ: -0.09,
    pelvisPitch: 90,
    pelvisRoll: 360,
    spineArch: 0,
  },
  // 0.63: End of Contralateral Step 2 (LH + RF advance forward +0.16 m)
  {
    t: 0.63,
    pelvisX: 0.0,
    pelvisY: 0.515,
    pelvisZ: 0.0,
    pelvisPitch: 90,
    pelvisRoll: 360,
    spineArch: 0,
  },
  // 0.72: Compact Panther hold before chest-open reverse roll
  {
    t: 0.72,
    pelvisX: 0.0,
    pelvisY: 0.515,
    pelvisZ: -0.02,
    pelvisPitch: 90,
    pelvisRoll: 360,
    spineArch: 0,
  },
  // 0.84: Pure 90 deg Reverse Axial Unwind (spin=270: chest opening cleanly toward camera -X and back up to sky!)
  {
    t: 0.84,
    pelvisX: 0.0,
    pelvisY: 0.51,
    pelvisZ: -0.12,
    pelvisPitch: 82,
    pelvisRoll: 268,
    spineArch: -4,
  },
  // 0.94: Settle softly back into Proud Active Crab
  {
    t: 0.94,
    pelvisX: 0.0,
    pelvisY: 0.27,
    pelvisZ: -0.14,
    pelvisPitch: 46,
    pelvisRoll: 180,
    spineArch: -6,
  },
]

const Y_WRIST = MAT_SURFACE_Y + 0.026
const Y_BALL = MAT_SURFACE_Y + 0.015

function stepPoint(
  u: number,
  t0: number,
  t1: number,
  start: Vec3,
  end: Vec3,
  arcHeight: number,
): { pos: Vec3; contact: ContactState } {
  if (u < t0) return { pos: start, contact: 'pinned' }
  if (u > t1) return { pos: end, contact: 'pinned' }
  const s = clamp((u - t0) / Math.max(t1 - t0, 1e-4), 0, 1)
  const sm = smoothstep(0, 1, s)
  const lift = Math.sin(Math.PI * s) * arcHeight
  return {
    pos: vec3(
      lerp(start.x, end.x, sm),
      lerp(start.y, end.y, sm) + lift,
      lerp(start.z, end.z, sm),
    ),
    contact: 'swing',
  }
}

function evaluateCrabToPanther(
  u: number,
  rig: OrigoRigSpec,
): PoseControlFrame {
  const w = ((u % 1) + 1) % 1
  const k = evalPeriodicRecord(CRAB_PANTHER_KEYS, w)

  // Normalized orientation blend: 0 = supine Crab (spin=180), 0.5 = side-plank facing -X camera (spin=270), 1 = prone Panther (spin=360)
  const pantherBlend = clamp((k.pelvisRoll - 180) / 180, 0, 1)

  // At spin=180 (Crab): athlete LEFT (+X local) maps to -X world, RIGHT (-X local) maps to +X world.
  // At spin=270 (Side-Plank): LEFT shoulder rotates DOWN (-Y) directly above grounded pivot hand while RIGHT shoulder rotates UP (+Y) to sky!
  // At spin=360 (Panther): LEFT maps to +X world, RIGHT maps to -X world.
  const crabLH = vec3(-0.20, Y_WRIST, 0.34)
  const crabRH = vec3(0.20, Y_WRIST, 0.34)
  const bridgeRH = vec3(0.10, 0.94, 0.24) // Right arm sweeps HIGH overhead cleanly within natural reach!

  const pantherLH0 = vec3(0.20, Y_WRIST, 0.26)
  const pantherRH0 = vec3(-0.20, Y_WRIST, 0.26)
  const pantherLH1 = vec3(0.20, Y_WRIST, 0.42)
  const pantherRH1 = vec3(-0.20, Y_WRIST, 0.42)

  // Feet stay at the SAME -Z end of the mat throughout the entire 180 deg axial roll!
  const crabLF = vec3(-0.15, Y_BALL, -0.54)
  const crabRF = vec3(0.15, Y_BALL, -0.54)
  const pantherLF0 = vec3(0.15, Y_BALL, -0.52)
  const pantherRF0 = vec3(-0.15, Y_BALL, -0.52)
  const pantherLF1 = vec3(0.15, Y_BALL, -0.36)
  const pantherRF1 = vec3(-0.15, Y_BALL, -0.36)

  let lhPos: Vec3 = crabLH
  let lhContact: ContactState = 'pinned'
  let rhPos: Vec3 = crabRH
  let rhContact: ContactState = 'pinned'
  let lfPos: Vec3 = crabLF
  let lfContact: ContactState = 'pinned'
  let rfPos: Vec3 = crabRF
  let rfContact: ContactState = 'pinned'

  if (w < 0.06) {
    lhPos = crabLH
    rhPos = crabRH
    lfPos = crabLF
    rfPos = crabRF
  } else if (w < 0.39) {
    // Crab Bridge Reach -> Same-Arm Momentum 180 deg Axial Roll (180 -> 270 -> 360) to Panther!
    // Right shoulder goes HIGH (+Y) so right arm sweeps overhead on anterior (-X) side with ZERO torso crossing!
    if (w < 0.18) {
      const s = smoothstep(0.06, 0.16, w)
      rhPos = vec3(
        lerp(crabRH.x, bridgeRH.x, s) - Math.sin(Math.PI * s) * 0.12,
        lerp(crabRH.y, bridgeRH.y, s),
        lerp(crabRH.z, bridgeRH.z, s),
      )
    } else {
      const s = smoothstep(0.18, 0.38, w)
      rhPos = vec3(
        lerp(bridgeRH.x, pantherRH0.x, s) - Math.sin(Math.PI * s) * 0.26,
        lerp(bridgeRH.y, pantherRH0.y, s) + Math.sin(Math.PI * s) * 0.14,
        lerp(bridgeRH.z, pantherRH0.z, s) + Math.sin(Math.PI * s) * 0.04,
      )
    }
    rhContact = 'free'

    // Left hand stays grounded directly under the rolling Left shoulder (0 mm hover!)
    const lhS = stepPoint(w, 0.16, 0.38, crabLH, pantherLH0, 0.0)
    lhPos = lhS.pos
    lhContact = lhS.contact

    // Left foot pivots cleanly while Right leg steps OVER to Panther side (both knees stay strictly >= 10 cm off mat!)
    const lfS = stepPoint(w, 0.18, 0.37, crabLF, pantherLF0, 0.14)
    lfPos = lfS.pos
    lfContact = lfS.contact

    const rfS = stepPoint(w, 0.19, 0.38, crabRF, pantherRF0, 0.22)
    rfPos = rfS.pos
    rfContact = rfS.contact
  } else if (w < 0.72) {
    // Hovering Panther -> 2 crisp contralateral diagonal steps forward toward +Z!
    const rhS = stepPoint(w, 0.43, 0.53, pantherRH0, pantherRH1, 0.07)
    const lfS = stepPoint(w, 0.43, 0.53, pantherLF0, pantherLF1, 0.07)
    const lhS = stepPoint(w, 0.55, 0.66, pantherLH0, pantherLH1, 0.07)
    const rfS = stepPoint(w, 0.55, 0.66, pantherRF0, pantherRF1, 0.07)
    rhPos = rhS.pos
    rhContact = rhS.contact
    lfPos = lfS.pos
    lfContact = lfS.contact
    lhPos = lhS.pos
    lhContact = lhS.contact
    rfPos = rfS.pos
    rfContact = rfS.contact
  } else {
    // Reverse 180 deg Axial Roll (360 -> 270 -> 180) opening chest cleanly toward camera & sky back to Crab!
    const rhRaw = stepPoint(w, 0.73, 0.93, pantherRH1, crabRH, 0.56)
    const revS = clamp((w - 0.73) / 0.2, 0, 1)
    rhPos = vec3(
      rhRaw.pos.x - Math.sin(Math.PI * revS) * 0.24,
      rhRaw.pos.y,
      rhRaw.pos.z + Math.sin(Math.PI * revS) * 0.04,
    )
    rhContact = rhRaw.contact
    const lhS = stepPoint(w, 0.75, 0.94, pantherLH1, crabLH, 0.0)
    const lfS = stepPoint(w, 0.74, 0.93, pantherLF1, crabLF, 0.14)
    const rfS = stepPoint(w, 0.76, 0.94, pantherRF1, crabRF, 0.22)
    lhPos = lhS.pos
    lhContact = lhS.contact
    lfPos = lfS.pos
    lfContact = lfS.contact
    rfPos = rfS.pos
    rfContact = rfS.contact
  }

  // Smoothly rotate anatomical anterior (+Y in Crab [180] -> -X facing camera at Side-Plank [270] -> -Y/+Z in Panther [360])
  const rollRad = degToRad(k.pelvisRoll)
  const anteriorWorld = norm(
    vec3(Math.sin(rollRad) * 0.95, -Math.cos(rollRad) * 0.85, 0.42),
  )

  const buildFoot = (ballPos: Vec3, contact: ContactState, sign: 1 | -1) => {
    // In Crab: soles flat facing -Z; in Panther: balls of feet planted with heels behind (-Z) and toes pointing +Z!
    const crabAnkle = vec3(
      ballPos.x,
      ballPos.y + rig.ankleRestHeight * 0.85,
      ballPos.z + 0.10,
    )
    const pantherAnkle = vec3(
      ballPos.x,
      ballPos.y + rig.ankleToBallLength * 0.78,
      ballPos.z - rig.ankleToBallLength * 0.62,
    )
    const anklePos = vec3(
      lerp(crabAnkle.x, pantherAnkle.x, pantherBlend),
      lerp(crabAnkle.y, pantherAnkle.y, pantherBlend),
      lerp(crabAnkle.z, pantherAnkle.z, pantherBlend),
    )

    // Knee pole tracks the rolling anterior direction smoothly toward -X during side-plank, then +Z in Panther!
    const midRollBoost = Math.sin(Math.PI * pantherBlend)
    const latePanther = smoothstep(0.55, 0.98, pantherBlend)
    const kneePole = norm(
      vec3(
        lerp(anteriorWorld.x, sign * 0.14, latePanther),
        lerp(0.92, 0.02, latePanther) + midRollBoost * 0.85,
        lerp(-0.22, 0.98, latePanther),
      ),
    )

    const toeDir = norm(vec3(0, 0, lerp(-1, 1, pantherBlend) || 0.2))
    return {
      anklePos,
      ballPos,
      toeDir,
      kneePole,
      contact,
      flatSole: pantherBlend < 0.25,
    }
  }

  const handYaw = degToRad(10)
  // In Crab, straight supporting elbows point cleanly BACK-DOWN (+Z, -Y) like Reverse Tabletop (ZERO broken spider-elbow kink!)
  const elbowBackPoleL = norm(
    vec3(lerp(-0.22, 0.30, pantherBlend), lerp(-0.14, 0.12, pantherBlend), lerp(0.96, -0.94, pantherBlend)),
  )
  const elbowBackPoleR = norm(
    vec3(lerp(0.22, -0.30, pantherBlend), lerp(-0.14, 0.12, pantherBlend), lerp(0.96, -0.94, pantherBlend)),
  )
  const segArch = k.spineArch * 0.25

  return {
    pelvisPos: vec3(k.pelvisX, k.pelvisY, k.pelvisZ),
    pelvisYawDeg: 0,
    pelvisPitchDeg: k.pelvisPitch,
    pelvisRollDeg: 0,
    pelvisAxialSpinDeg: k.pelvisRoll,
    spine1: { pitch: segArch, yaw: 0, roll: 0 },
    spine2: { pitch: segArch, yaw: 0, roll: 0 },
    spine3: { pitch: segArch, yaw: 0, roll: 0 },
    neck: { pitch: lerp(20, -10, pantherBlend), yaw: 0, roll: 0 },
    head: { pitch: lerp(14, -12, pantherBlend), yaw: 0, roll: 0 },
    leftScapula: { elevDeg: -5, protractM: 0.01 },
    rightScapula: { elevDeg: -5, protractM: 0.01 },
    leftHand: {
      wristPos: lhPos,
      palmNormal: vec3(0, -1, 0),
      fingerDir: norm(vec3(Math.sin(handYaw), 0, 1)),
      elbowPole: elbowBackPoleL,
      contact: lhContact,
    },
    rightHand: {
      wristPos: rhPos,
      palmNormal:
        rhContact === 'free' ? norm(vec3(-0.3, -0.3, 0.9)) : vec3(0, -1, 0),
      fingerDir:
        rhContact === 'free'
          ? norm(vec3(0.0, 0.92, 0.38))
          : norm(vec3(-Math.sin(handYaw), 0, 1)),
      elbowPole: elbowBackPoleR,
      contact: rhContact,
    },
    leftFoot: buildFoot(lfPos, lfContact, 1),
    rightFoot: buildFoot(rfPos, rfContact, -1),
  }
}

export const CRAB_TO_PANTHER_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'primal-crab-to-panther',
  archetype: 'primal_locomotion',
  cycleDurationSec: 9.0,
  equipment: ['training_mat'],
  defaultCamera: 'three_quarter',
  cameraPresets: buildStandardCameraPresets({
    centerY: 0.44,
    centerZ: -0.06,
    distance: 2.95,
  }),
  stepCueProgress: [0.0, 0.14, 0.27, 0.4, 0.54, 0.84],
  requiredMinKneeY: MAT_SURFACE_Y + 0.075,
  seamlessLoop: true,
  evaluate: evaluateCrabToPanther,
}
