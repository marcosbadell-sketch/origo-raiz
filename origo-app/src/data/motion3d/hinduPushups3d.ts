import {
  degToRad,
  evalPeriodicRecord,
  norm,
  vec3,
} from '../../engine/biomechanics3d/math3d'
import { buildStandardCameraPresets } from '../../engine/biomechanics3d/skeleton'
import {
  MAT_SURFACE_Y,
  type ExerciseMotion3DSpec,
  type OrigoRigSpec,
  type PoseControlFrame,
} from '../../engine/biomechanics3d/types'

interface HinduKey {
  readonly t: number
  readonly legAng: number
  readonly footPitch: number
  readonly legRatio: number
  readonly pHips: number
  readonly pSpine: number
  readonly pSpine1: number
  readonly pSpine2: number
  readonly pNeck: number
  readonly pHead: number
  readonly scapElev: number
  readonly elbowFlare: number
}

const HINDU_KEYS: readonly HinduKey[] = [
  {
    // 0.00: Tall Athletic Inverted-V Pike (Downward Dog)
    t: 0.0,
    legAng: 49.0,
    footPitch: 42,
    legRatio: 0.988,
    pHips: 131,
    pSpine: 133,
    pSpine1: 134,
    pSpine2: 135,
    pNeck: 134,
    pHead: 128,
    scapElev: 12,
    elbowFlare: 0.24,
  },
  {
    // 0.14: Dive Initiation — elbows folding back toward ribs
    t: 0.14,
    legAng: 39.5,
    footPitch: 48,
    legRatio: 0.986,
    pHips: 134,
    pSpine: 133,
    pSpine1: 130,
    pSpine2: 124,
    pNeck: 106,
    pHead: 86,
    scapElev: 2,
    elbowFlare: 0.36,
  },
  {
    // 0.28: Deep Low Swoop grazing just above mat between the hands
    t: 0.28,
    legAng: 27.5,
    footPitch: 55,
    legRatio: 0.986,
    pHips: 134,
    pSpine: 132,
    pSpine1: 126,
    pSpine2: 118,
    pNeck: 86,
    pHead: 60,
    scapElev: -4,
    elbowFlare: 0.44,
  },
  {
    // 0.42: Low Forward Glide — cervical & thoracic initiate upward wave
    t: 0.42,
    legAng: 15.0,
    footPitch: 60,
    legRatio: 0.988,
    pHips: 108,
    pSpine: 96,
    pSpine1: 78,
    pSpine2: 54,
    pNeck: 30,
    pHead: 10,
    scapElev: -7,
    elbowFlare: 0.34,
  },
  {
    // 0.56: Peak Upward-Facing Dog — FULLY EXTENDED straight arms pushing chest proud & tall, deep multi-vertebra arch, hovering straight legs!
    t: 0.56,
    legAng: 13.7,
    footPitch: 63,
    legRatio: 0.99,
    pHips: 77,
    pSpine: 57,
    pSpine1: 36,
    pSpine2: 16,
    pNeck: 5,
    pHead: -6,
    scapElev: -6.5,
    elbowFlare: 0.14,
  },
  {
    // 0.65: Brief Proud Straight-Arm Hold & Return Start
    t: 0.65,
    legAng: 15.0,
    footPitch: 61,
    legRatio: 0.989,
    pHips: 83,
    pSpine: 67,
    pSpine1: 49,
    pSpine2: 31,
    pNeck: 19,
    pHead: 11,
    scapElev: -5,
    elbowFlare: 0.16,
  },
  {
    // 0.80: Smooth Straight-Arm Hip Scoop Back to Pike
    t: 0.8,
    legAng: 34.0,
    footPitch: 51,
    legRatio: 0.988,
    pHips: 106,
    pSpine: 106,
    pSpine1: 106,
    pSpine2: 107,
    pNeck: 104,
    pHead: 100,
    scapElev: 6,
    elbowFlare: 0.18,
  },
  {
    // 0.93: Settle Smoothly into Full Inverted-V Pike
    t: 0.93,
    legAng: 47.5,
    footPitch: 43,
    legRatio: 0.988,
    pHips: 129,
    pSpine: 131,
    pSpine1: 133,
    pSpine2: 134,
    pNeck: 133,
    pHead: 127,
    scapElev: 11,
    elbowFlare: 0.24,
  },
]

const Z_TOE = -0.57
const X_FOOT = 0.145
const Y_TOE = MAT_SURFACE_Y + 0.014

const Z_HAND = 0.56
const X_HAND = 0.215
const Y_WRIST = MAT_SURFACE_Y + 0.026

function evaluateHinduPushups(u: number, rig: OrigoRigSpec): PoseControlFrame {
  const k = evalPeriodicRecord(HINDU_KEYS, u)

  // Exact circle of radius ankleToBallLength around pinned ball of foot -> 0.000 mm foot slip!
  const fRad = degToRad(k.footPitch)
  const ankleY = Y_TOE + rig.ankleToBallLength * Math.sin(fRad)
  const ankleZ = Z_TOE - rig.ankleToBallLength * Math.cos(fRad)

  // Exact taut straight-leg arc from pinned ankle -> zero knee dip onto mat!
  const legRad = degToRad(k.legAng)
  const legChord = (rig.thighLength + rig.shinLength) * k.legRatio
  const hipSocketY = ankleY + legChord * Math.sin(legRad)
  const hipSocketZ = ankleZ + legChord * Math.cos(legRad)

  // Compensate pelvis-to-hip offset so hip sockets stay on the exact straight-leg arc
  const pHipRad = degToRad(k.pHips)
  const bYy = Math.cos(pHipRad)
  const bYz = Math.sin(pHipRad)
  const bZy = -Math.sin(pHipRad)
  const bZz = Math.cos(pHipRad)
  const sockOffY = rig.pelvisToHipY * bYy + rig.pelvisToHipZ * bZy
  const sockOffZ = rig.pelvisToHipY * bYz + rig.pelvisToHipZ * bZz

  const pelvisPos = vec3(0, hipSocketY - sockOffY, hipSocketZ - sockOffZ)

  // Convert cumulative sagittal pitches to local relative segment deltas
  const dSpine1 = k.pSpine - k.pHips
  const dSpine2 = k.pSpine1 - k.pSpine
  const dSpine3 = k.pSpine2 - k.pSpine1
  const dNeck = k.pNeck - k.pSpine2
  const dHead = k.pHead - k.pNeck

  const handYaw = degToRad(7)

  return {
    pelvisPos,
    pelvisYawDeg: 0,
    pelvisPitchDeg: k.pHips,
    pelvisRollDeg: 0,
    spine1: { pitch: dSpine1, yaw: 0, roll: 0 },
    spine2: { pitch: dSpine2, yaw: 0, roll: 0 },
    spine3: { pitch: dSpine3, yaw: 0, roll: 0 },
    neck: { pitch: dNeck, yaw: 0, roll: 0 },
    head: { pitch: dHead, yaw: 0, roll: 0 },
    leftScapula: { elevDeg: k.scapElev, protractM: 0 },
    rightScapula: { elevDeg: k.scapElev, protractM: 0 },
    leftHand: {
      wristPos: vec3(X_HAND, Y_WRIST, Z_HAND),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(Math.sin(handYaw), 0, Math.cos(handYaw)),
      elbowPole: norm(vec3(k.elbowFlare, 0.22, -1.0)),
      contact: 'pinned',
    },
    rightHand: {
      wristPos: vec3(-X_HAND, Y_WRIST, Z_HAND),
      palmNormal: vec3(0, -1, 0),
      fingerDir: vec3(-Math.sin(handYaw), 0, Math.cos(handYaw)),
      elbowPole: norm(vec3(-k.elbowFlare, 0.22, -1.0)),
      contact: 'pinned',
    },
    leftFoot: {
      anklePos: vec3(X_FOOT, ankleY, ankleZ),
      ballPos: vec3(X_FOOT, Y_TOE, Z_TOE),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(0.06, -0.55, 0.85)),
      contact: 'pinned',
    },
    rightFoot: {
      anklePos: vec3(-X_FOOT, ankleY, ankleZ),
      ballPos: vec3(-X_FOOT, Y_TOE, Z_TOE),
      toeDir: vec3(0, 0, 1),
      kneePole: norm(vec3(-0.06, -0.55, 0.85)),
      contact: 'pinned',
    },
  }
}

export const HINDU_PUSHUPS_3D_SPEC: ExerciseMotion3DSpec = {
  exerciseId: 'leon-hindu-pushups',
  archetype: 'sagittal_wave',
  cycleDurationSec: 3.5,
  equipment: ['training_mat'],
  defaultCamera: 'lateral',
  cameraPresets: buildStandardCameraPresets({
    centerY: 0.42,
    centerZ: 0.0,
    distance: 2.85,
  }),
  stepCueProgress: [0.0, 0.16, 0.34, 0.56, 0.72, 0.88],
  requiredMinKneeY: MAT_SURFACE_Y + 0.09,
  seamlessLoop: true,
  evaluate: evaluateHinduPushups,
}
