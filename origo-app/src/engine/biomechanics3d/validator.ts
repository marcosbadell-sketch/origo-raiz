import { dist, rotateVec3, VEC3_Y, type Vec3 } from './math3d'
import { BIOMECH_STANDARDS_3D, ORIGO_RIG_V2 } from './skeleton'
import { solveSkeleton3D } from './ikSolver'
import {
  MAT_SURFACE_Y,
  type BiomechValidationIssue,
  type BiomechValidationReport,
  type ExerciseMotion3DSpec,
  type OrigoRigSpec,
} from './types'

function isFiniteVec3(v: Vec3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
}

/**
 * Deterministic 24 fps full-cycle biomechanical & physical integrity validator.
 * Runs in pure TypeScript under Vitest with zero WebGL/DOM dependencies.
 */
export function validateExerciseMotion3D(
  spec: ExerciseMotion3DSpec,
  expectedStepCount?: number,
  rig: OrigoRigSpec = ORIGO_RIG_V2,
): BiomechValidationReport {
  const issues: BiomechValidationIssue[] = []

  // 1. Step cue parity with official execution_steps
  if (
    expectedStepCount !== undefined &&
    spec.stepCueProgress.length !== expectedStepCount
  ) {
    issues.push({
      code: 'STEP_PARITY_MISMATCH',
      message: `${spec.exerciseId}: stepCueProgress tiene ${spec.stepCueProgress.length} hitos, pero execution_steps tiene ${expectedStepCount}.`,
    })
  }
  for (let i = 0; i < spec.stepCueProgress.length; i += 1) {
    const p = spec.stepCueProgress[i]
    if (!Number.isFinite(p) || p < 0 || p >= 1) {
      issues.push({
        code: 'STEP_PARITY_MISMATCH',
        message: `${spec.exerciseId}: stepCueProgress[${i}]=${p} fuera de [0, 1).`,
      })
    }
    if (i > 0 && p <= spec.stepCueProgress[i - 1]) {
      issues.push({
        code: 'STEP_PARITY_MISMATCH',
        message: `${spec.exerciseId}: stepCueProgress no es estrictamente creciente en índice ${i}.`,
      })
    }
  }

  // 2. Sample entire cycle at canonical 24 fps (minimum 48 samples)
  const samplesCount = Math.max(
    48,
    Math.round(spec.cycleDurationSec * BIOMECH_STANDARDS_3D.auditSampleFps),
  )

  let maxAnchorDriftM = 0
  let maxBoneStretchM = 0
  let minJointY = Number.POSITIVE_INFINITY

  // Track active pinned stances per limb (resets whenever contact leaves 'pinned')
  const pinnedStart: Record<'LH' | 'RH' | 'LF' | 'RF', Vec3 | null> = {
    LH: null,
    RH: null,
    LF: null,
    RF: null,
  }

  let firstPelvis: Vec3 | null = null
  let lastPelvis: Vec3 | null = null

  const floorFloorLimit =
    MAT_SURFACE_Y - BIOMECH_STANDARDS_3D.maxGroundPenetrationM

  for (let i = 0; i < samplesCount; i += 1) {
    const u = i / samplesCount
    const frame = spec.evaluate(u, rig)
    const solved = solveSkeleton3D(frame, rig)

    if (i === 0) firstPelvis = solved.pelvis.pos
    if (i === samplesCount - 1) lastPelvis = solved.pelvis.pos

    // NaN / finite guard
    if (
      !isFiniteVec3(solved.pelvis.pos) ||
      !isFiniteVec3(solved.head.pos) ||
      !isFiniteVec3(solved.leftWrist.pos) ||
      !isFiniteVec3(solved.rightWrist.pos) ||
      !isFiniteVec3(solved.leftAnkle.pos) ||
      !isFiniteVec3(solved.rightAnkle.pos)
    ) {
      issues.push({
        code: 'NAN_DETECTED',
        message: `${spec.exerciseId}: NaN detectado en u=${u.toFixed(3)}.`,
        progressU: u,
      })
      continue
    }

    minJointY = Math.min(minJointY, solved.diagnostics.minJointY)
    maxBoneStretchM = Math.max(
      maxBoneStretchM,
      solved.diagnostics.maxBoneStretchM,
    )

    // Ground penetration invariant
    if (solved.diagnostics.minJointY < floorFloorLimit) {
      issues.push({
        code: 'GROUND_PENETRATION',
        message: `${spec.exerciseId}: penetración bajo suelo (minJointY=${solved.diagnostics.minJointY.toFixed(4)} m < ${floorFloorLimit.toFixed(4)} m) en u=${u.toFixed(3)}.`,
        progressU: u,
      })
    }

    // Required hovering knee clearance (e.g. Panther crawl in #10)
    if (spec.requiredMinKneeY !== undefined) {
      const kMin = Math.min(
        solved.diagnostics.leftKneeY,
        solved.diagnostics.rightKneeY,
      )
      if (kMin < spec.requiredMinKneeY) {
        issues.push({
          code: 'KNEE_CLEARANCE_VIOLATION',
          message: `${spec.exerciseId}: rodilla demasiado baja (${kMin.toFixed(3)} m < ${spec.requiredMinKneeY.toFixed(3)} m) en u=${u.toFixed(3)}.`,
          progressU: u,
        })
      }
    }

    // Bone stretch invariant
    if (
      solved.diagnostics.maxBoneStretchM >
      BIOMECH_STANDARDS_3D.maxBoneStretchM
    ) {
      issues.push({
        code: 'BONE_STRETCH',
        message: `${spec.exerciseId}: elongación ósea excesiva (${(solved.diagnostics.maxBoneStretchM * 1000).toFixed(2)} mm) en u=${u.toFixed(3)}.`,
        progressU: u,
      })
    }

    // Physiological ROM limits + non-inverted thoracic cage guard
    if (
      solved.diagnostics.leftKneeBendDeg >
        BIOMECH_STANDARDS_3D.maxKneeBendDeg ||
      solved.diagnostics.rightKneeBendDeg >
        BIOMECH_STANDARDS_3D.maxKneeBendDeg ||
      solved.diagnostics.leftElbowBendDeg >
        BIOMECH_STANDARDS_3D.maxElbowBendDeg ||
      solved.diagnostics.rightElbowBendDeg >
        BIOMECH_STANDARDS_3D.maxElbowBendDeg
    ) {
      issues.push({
        code: 'INVALID_ROM',
        message: `${spec.exerciseId}: flexión extrema fuera de rango anatómico (rodillas ${solved.diagnostics.leftKneeBendDeg.toFixed(1)}°/${solved.diagnostics.rightKneeBendDeg.toFixed(1)}°, codos ${solved.diagnostics.leftElbowBendDeg.toFixed(1)}°/${solved.diagnostics.rightElbowBendDeg.toFixed(1)}°) en u=${u.toFixed(3)}.`,
        progressU: u,
      })
    }

    if (spec.archetype !== 'suspension_hang') {
      const spine3Up = rotateVec3(solved.spine3.quat, VEC3_Y)
      if (spine3Up.y < -0.78) {
        issues.push({
          code: 'INVALID_ROM',
          message: `${spec.exerciseId}: inversión excesiva de caja torácica (spine3Up.y=${spine3Up.y.toFixed(2)} < -0.78) en u=${u.toFixed(3)}.`,
          progressU: u,
        })
      }
    }

    // Pinned contact zero-slip check
    const contacts: readonly (readonly [
      'LH' | 'RH' | 'LF' | 'RF',
      'pinned' | 'free' | 'swing',
      Vec3,
    ])[] = [
      ['LH', frame.leftHand.contact, solved.leftWrist.pos],
      ['RH', frame.rightHand.contact, solved.rightWrist.pos],
      ['LF', frame.leftFoot.contact, frame.leftFoot.ballPos],
      ['RF', frame.rightFoot.contact, frame.rightFoot.ballPos],
    ]

    for (const [key, state, pos] of contacts) {
      if (state === 'pinned') {
        const anchor = pinnedStart[key]
        if (!anchor) {
          pinnedStart[key] = pos
        } else {
          const drift = dist(anchor, pos)
          if (drift > maxAnchorDriftM) maxAnchorDriftM = drift
          if (drift > BIOMECH_STANDARDS_3D.maxAnchorDriftM) {
            issues.push({
              code: 'ANCHOR_SLIP',
              message: `${spec.exerciseId}: deslizamiento en apoyo ${key} de ${(drift * 1000).toFixed(2)} mm en u=${u.toFixed(3)}.`,
              progressU: u,
            })
          }
        }
      } else {
        pinnedStart[key] = null
      }
    }
  }

  // Seamless loop continuity check
  if (spec.seamlessLoop !== false && firstPelvis && lastPelvis) {
    const seamJump = dist(firstPelvis, lastPelvis)
    if (seamJump > BIOMECH_STANDARDS_3D.maxLoopSeamJumpM) {
      issues.push({
        code: 'LOOP_DISCONTINUITY',
        message: `${spec.exerciseId}: salto en el cierre del bucle (${(seamJump * 1000).toFixed(1)} mm > ${(BIOMECH_STANDARDS_3D.maxLoopSeamJumpM * 1000).toFixed(0)} mm).`,
      })
    }
  }

  return {
    exerciseId: spec.exerciseId,
    ok: issues.length === 0,
    samplesChecked: samplesCount,
    maxAnchorDriftMm: Number((maxAnchorDriftM * 1000).toFixed(3)),
    maxBoneStretchMm: Number((maxBoneStretchM * 1000).toFixed(3)),
    minJointYMm: Number((minJointY * 1000).toFixed(2)),
    issues,
  }
}
