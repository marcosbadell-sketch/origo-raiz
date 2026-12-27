import type { CameraPresetSpec, OrigoRigSpec } from './types'

/**
 * Canonical ORIGO v2 anthropometric rig (1.78 m athletic build).
 * Matches the proportions validated in prototype v2 with zero external GLB dependency.
 */
export const ORIGO_RIG_V2: OrigoRigSpec = {
  heightM: 1.78,
  pelvisHalfWidth: 0.094,
  pelvisToHipY: -0.068,
  pelvisToHipZ: -0.006,
  thighLength: 0.440,
  shinLength: 0.442,
  ankleToBallLength: 0.138,
  ankleRestHeight: 0.086,
  ballToToeLength: 0.086,
  heelOffsetBack: 0.056,
  spine1Length: 0.104,
  spine2Length: 0.104,
  spine3Length: 0.098,
  neckLength: 0.118,
  headLength: 0.196,
  shoulderHalfWidth: 0.172,
  shoulderHeightFromSpine3: 0.084,
  shoulderOffsetZ: -0.012,
  upperArmLength: 0.282,
  foreArmLength: 0.278,
  handLength: 0.168,
}

/**
 * Quantitative biomechanical safety and precision invariants (mirrored in skill standards JSON).
 */
export const BIOMECH_STANDARDS_3D = {
  auditSampleFps: 24,
  maxAnchorDriftM: 0.0015,
  maxBoneStretchM: 0.0015,
  maxGroundPenetrationM: 0.012,
  maxKneeBendDeg: 158,
  maxElbowBendDeg: 158,
  maxLoopSeamJumpM: 0.06,
} as const

export function buildStandardCameraPresets(options?: {
  centerY?: number
  centerZ?: number
  distance?: number
}): readonly CameraPresetSpec[] {
  const cy = options?.centerY ?? 0.48
  const cz = options?.centerZ ?? 0.0
  const d = options?.distance ?? 2.85

  return [
    {
      id: 'three_quarter',
      label: '3/4',
      position: { x: -d * 0.88, y: cy + 0.34, z: cz + d * 0.46 },
      target: { x: 0, y: cy, z: cz },
      fov: 34,
    },
    {
      id: 'lateral',
      label: 'Lateral',
      position: { x: -d, y: cy + 0.18, z: cz + 0.06 },
      target: { x: 0, y: cy, z: cz },
      fov: 32,
    },
    {
      id: 'frontal',
      label: 'Frontal',
      position: { x: 0.08, y: cy + 0.30, z: cz + d * 0.98 },
      target: { x: 0, y: cy, z: cz },
      fov: 35,
    },
    {
      id: 'rear',
      label: 'Trasera',
      position: { x: -0.45, y: cy + 0.36, z: cz - d * 0.94 },
      target: { x: 0, y: cy, z: cz },
      fov: 35,
    },
    {
      id: 'top',
      label: 'Superior',
      position: { x: -d * 0.38, y: cy + d * 0.86, z: cz + 0.25 },
      target: { x: 0, y: cy * 0.65, z: cz },
      fov: 38,
    },
  ]
}
