import {
  add,
  addScaled,
  angleBetweenDeg,
  clamp,
  cross,
  degToRad,
  dist,
  dot,
  len,
  lenSq,
  lerp,
  lerpVec3,
  neg,
  norm,
  projectOnPlane,
  quatFromAxisAngle,
  quatFromBasis,
  quatFromEulerYXZDeg,
  quatMul,
  rotateVec3,
  sampleCatmullRom3D,
  sub,
  VEC3_X,
  VEC3_Y,
  VEC3_Z,
  vec3,
  type Quat,
  type Vec3,
} from './math3d'
import type {
  OrigoRigSpec,
  PoseControlFrame,
  SolvedJointTransform,
  SolvedSkeleton3D,
  SolvedVertebraFrame,
  SolvedWaistRingFrame,
} from './types'

/**
 * Analytical 2-bone 3D Inverse Kinematics solver.
 * Returns the exact mid-joint world position (knee or elbow) oriented along `poleDir`.
 */
export function solveTwoBoneIK3D(
  rootPos: Vec3,
  targetPos: Vec3,
  len1: number,
  len2: number,
  poleDir: Vec3,
): { midPos: Vec3; endPos: Vec3 } {
  const diff = sub(targetPos, rootPos)
  const rawDist = len(diff)
  const maxD = len1 + len2 - 0.0015
  const minD = Math.abs(len1 - len2) + 0.015
  const d = clamp(rawDist, minD, maxD)
  const dir = rawDist > 1e-6 ? norm(diff) : VEC3_Y

  const cosA = clamp(
    (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d),
    -1,
    1,
  )
  const along = len1 * cosA
  const perp = Math.sqrt(Math.max(0, len1 * len1 - along * along))

  let bend = projectOnPlane(poleDir, dir)
  if (lenSq(bend) < 1e-6) {
    const fallback = Math.abs(dir.y) < 0.9 ? VEC3_Y : VEC3_Z
    bend = projectOnPlane(fallback, dir)
  }
  const bendDir = norm(bend)

  const midPos = addScaled(addScaled(rootPos, dir, along), bendDir, perp)
  const endPos = addScaled(rootPos, dir, d)
  return { midPos, endPos }
}

/**
 * Builds a right-handed quaternion for a segment whose local +Y runs from `start` to `end`
 * and whose local +Z aligns toward `hintZ`.
 */
function segmentQuatY(start: Vec3, end: Vec3, hintZ: Vec3): Quat {
  const bY = norm(sub(end, start), VEC3_Y)
  let pZ = projectOnPlane(hintZ, bY)
  if (lenSq(pZ) < 1e-6) {
    const alt = Math.abs(bY.x) < 0.9 ? VEC3_X : VEC3_Z
    pZ = projectOnPlane(alt, bY)
  }
  const bZ = norm(pZ, VEC3_Z)
  const bX = norm(cross(bY, bZ), VEC3_X)
  const orthoZ = norm(cross(bX, bY), bZ)
  return quatFromBasis(bX, bY, orthoZ)
}

interface VertebraBlueprint {
  readonly id: string
  readonly s: number
  readonly rx: number
  readonly ry: number
  readonly rz: number
  readonly dorsalOffset: number
  readonly hasDisc: boolean
}

const VERTEBRA_BLUEPRINTS: readonly VertebraBlueprint[] = [
  // Lumbar L5..L1
  { id: 'L5', s: 0.08, rx: 0.036, ry: 0.022, rz: 0.031, dorsalOffset: -0.052, hasDisc: true },
  { id: 'L4', s: 0.16, rx: 0.035, ry: 0.022, rz: 0.030, dorsalOffset: -0.052, hasDisc: true },
  { id: 'L3', s: 0.24, rx: 0.034, ry: 0.021, rz: 0.029, dorsalOffset: -0.052, hasDisc: true },
  { id: 'L2', s: 0.32, rx: 0.033, ry: 0.021, rz: 0.028, dorsalOffset: -0.053, hasDisc: true },
  { id: 'L1', s: 0.40, rx: 0.032, ry: 0.020, rz: 0.027, dorsalOffset: -0.055, hasDisc: true },
  // Thoracic T12..T6
  { id: 'T12', s: 0.49, rx: 0.030, ry: 0.019, rz: 0.026, dorsalOffset: -0.066, hasDisc: true },
  { id: 'T9', s: 0.59, rx: 0.028, ry: 0.018, rz: 0.025, dorsalOffset: -0.072, hasDisc: true },
  { id: 'T6', s: 0.69, rx: 0.027, ry: 0.018, rz: 0.024, dorsalOffset: -0.070, hasDisc: true },
  // Cervical C7..C2
  { id: 'C7', s: 0.83, rx: 0.031, ry: 0.016, rz: 0.030, dorsalOffset: -0.010, hasDisc: true },
  { id: 'C4', s: 0.90, rx: 0.029, ry: 0.015, rz: 0.028, dorsalOffset: -0.008, hasDisc: true },
  { id: 'C2', s: 0.97, rx: 0.027, ry: 0.014, rz: 0.026, dorsalOffset: -0.005, hasDisc: false },
]

/**
 * Solves a full 3D anatomical skeleton pose from high-level kinematic targets.
 * Pure deterministic function — zero DOM / React / WebGL dependencies.
 */
export function solveSkeleton3D(
  control: PoseControlFrame,
  rig: OrigoRigSpec,
): SolvedSkeleton3D {
  // 1. Pelvis world transform (with optional pure longitudinal axial barrel-roll around local +Y spine axis!)
  const pelvisPos = control.pelvisPos
  const basePelvisQuat = quatFromEulerYXZDeg(
    control.pelvisYawDeg,
    control.pelvisPitchDeg,
    control.pelvisRollDeg,
  )
  const pelvisQuat =
    control.pelvisAxialSpinDeg !== undefined && control.pelvisAxialSpinDeg !== 0
      ? quatMul(
          basePelvisQuat,
          quatFromAxisAngle(VEC3_Y, degToRad(control.pelvisAxialSpinDeg)),
        )
      : basePelvisQuat

  // 2. Forward kinematics up the 5-segment 3D spinal chain (supports sagittal wave, axial twist & lateral bend!)
  const qSpine1 = quatMul(
    pelvisQuat,
    quatFromEulerYXZDeg(
      control.spine1.yaw,
      control.spine1.pitch,
      control.spine1.roll,
    ),
  )
  const spine1Pos = add(
    pelvisPos,
    rotateVec3(pelvisQuat, vec3(0, rig.spine1Length * 0.55, 0)),
  )

  const qSpine2 = quatMul(
    qSpine1,
    quatFromEulerYXZDeg(
      control.spine2.yaw,
      control.spine2.pitch,
      control.spine2.roll,
    ),
  )
  const spine2Pos = add(
    spine1Pos,
    rotateVec3(qSpine1, vec3(0, rig.spine1Length, 0)),
  )

  const qSpine3 = quatMul(
    qSpine2,
    quatFromEulerYXZDeg(
      control.spine3.yaw,
      control.spine3.pitch,
      control.spine3.roll,
    ),
  )
  const spine3Pos = add(
    spine2Pos,
    rotateVec3(qSpine2, vec3(0, rig.spine2Length, 0)),
  )

  const ribcagePos = add(
    spine3Pos,
    rotateVec3(qSpine3, vec3(0, rig.spine3Length * 0.48, 0.012)),
  )

  const qNeck = quatMul(
    qSpine3,
    quatFromEulerYXZDeg(control.neck.yaw, control.neck.pitch, control.neck.roll),
  )
  const neckPos = add(
    spine3Pos,
    rotateVec3(qSpine3, vec3(0, rig.spine3Length + 0.042, -0.008)),
  )

  const qHead = quatMul(
    qNeck,
    quatFromEulerYXZDeg(control.head.yaw, control.head.pitch, control.head.roll),
  )
  const headPos = add(neckPos, rotateVec3(qNeck, vec3(0, rig.neckLength, 0.006)))

  // 3. Shoulders (with scapular elevation/depression & protraction/retraction)
  const solveShoulderPos = (sign: 1 | -1): Vec3 => {
    const scap = sign > 0 ? control.leftScapula : control.rightScapula
    const elevRad = degToRad(scap.elevDeg)
    const localOffset = vec3(
      sign * rig.shoulderHalfWidth * Math.cos(elevRad * 0.4),
      rig.shoulderHeightFromSpine3 + Math.sin(elevRad) * 0.09,
      rig.shoulderOffsetZ + scap.protractM,
    )
    return add(spine3Pos, rotateVec3(qSpine3, localOffset))
  }

  const leftShoulderPos = solveShoulderPos(1)
  const rightShoulderPos = solveShoulderPos(-1)

  // 4. Arms analytical 2-bone 3D IK
  const solveArm = (sign: 1 | -1, shoulderPos: Vec3) => {
    const target = sign > 0 ? control.leftHand : control.rightHand
    const { midPos: elbowPos, endPos: wristPos } = solveTwoBoneIK3D(
      shoulderPos,
      target.wristPos,
      rig.upperArmLength,
      rig.foreArmLength,
      target.elbowPole,
    )

    // Outward elbow-tip direction for twist-free arm orientation
    const armVec = sub(wristPos, shoulderPos)
    let bendDir = sub(elbowPos, shoulderPos)
    const armLenSq = lenSq(armVec)
    if (armLenSq > 1e-6) {
      bendDir = addScaled(bendDir, armVec, -dot(bendDir, armVec) / armLenSq)
    }
    if (lenSq(bendDir) < 1e-6) bendDir = target.elbowPole
    const tricepsDir = norm(bendDir, target.elbowPole)
    const bicepsHint = neg(tricepsDir)

    const upperArmQuat = segmentQuatY(shoulderPos, elbowPos, bicepsHint)
    const foreArmQuat = segmentQuatY(elbowPos, wristPos, bicepsHint)

    // Hand basis: +Y = fingers along fingerDir, +Z = back of hand (-palmNormal), +X = bY x bZ
    const fingerAxis = norm(target.fingerDir, VEC3_Z)
    const backOfHand = norm(
      projectOnPlane(neg(target.palmNormal), fingerAxis),
      VEC3_Y,
    )
    const handX = norm(cross(fingerAxis, backOfHand), VEC3_X)
    const handZ = norm(cross(handX, fingerAxis), backOfHand)
    const handQuat = quatFromBasis(handX, fingerAxis, handZ)

    const upperVec = sub(elbowPos, shoulderPos)
    const foreVec = sub(wristPos, elbowPos)
    const elbowBendDeg = angleBetweenDeg(upperVec, foreVec)
    const stretchM = Math.max(
      Math.abs(len(upperVec) - rig.upperArmLength),
      Math.abs(len(foreVec) - rig.foreArmLength),
    )

    return {
      shoulder: { pos: shoulderPos, quat: upperArmQuat } as SolvedJointTransform,
      upperArm: {
        pos: lerpVec3(shoulderPos, elbowPos, 0.5),
        quat: upperArmQuat,
      } as SolvedJointTransform,
      elbow: { pos: elbowPos, quat: foreArmQuat } as SolvedJointTransform,
      foreArm: {
        pos: lerpVec3(elbowPos, wristPos, 0.5),
        quat: foreArmQuat,
      } as SolvedJointTransform,
      wrist: { pos: wristPos, quat: handQuat } as SolvedJointTransform,
      hand: {
        pos: addScaled(wristPos, fingerAxis, rig.handLength * 0.45),
        quat: handQuat,
      } as SolvedJointTransform,
      elbowBendDeg,
      stretchM,
    }
  }

  const leftArm = solveArm(1, leftShoulderPos)
  const rightArm = solveArm(-1, rightShoulderPos)

  // 5. Legs analytical 2-bone 3D IK
  const solveLeg = (sign: 1 | -1) => {
    const target = sign > 0 ? control.leftFoot : control.rightFoot
    const hipPos = add(
      pelvisPos,
      rotateVec3(
        pelvisQuat,
        vec3(sign * rig.pelvisHalfWidth, rig.pelvisToHipY, rig.pelvisToHipZ),
      ),
    )

    const { midPos: kneePos, endPos: anklePos } = solveTwoBoneIK3D(
      hipPos,
      target.anklePos,
      rig.thighLength,
      rig.shinLength,
      target.kneePole,
    )

    // Knee forward pole for natural anterior patella orientation
    const legVec = sub(anklePos, hipPos)
    let kneeFront = sub(kneePos, hipPos)
    const legLenSq = lenSq(legVec)
    if (legLenSq > 1e-6) {
      kneeFront = addScaled(
        kneeFront,
        legVec,
        -dot(kneeFront, legVec) / legLenSq,
      )
    }
    if (lenSq(kneeFront) < 1e-6) kneeFront = target.kneePole
    const kneeHint = norm(kneeFront, target.kneePole)

    const thighQuat = segmentQuatY(hipPos, kneePos, kneeHint)
    const shinQuat = segmentQuatY(kneePos, anklePos, kneeHint)

    // Foot segment: local +Y runs ankle -> ball, +Z points upward/dorsal instep
    const toeForward = norm(target.toeDir, VEC3_Z)
    const ballPos = target.ballPos
    const footAxis = norm(sub(ballPos, anklePos), toeForward)
    const footUpHint = norm(
      projectOnPlane(VEC3_Y, footAxis),
      norm(cross(kneeHint, footAxis)),
    )
    const footX = norm(cross(footAxis, footUpHint), VEC3_X)
    const footZ = norm(cross(footX, footAxis), footUpHint)
    const footQuat = quatFromBasis(footX, footAxis, footZ)

    // Toe segment: local +Y along toeForward, +Z straight up (flat on floor or pointing up in Cossack!)
    const toeUp = norm(projectOnPlane(VEC3_Y, toeForward), VEC3_Y)
    const toeX = norm(cross(toeForward, toeUp), VEC3_X)
    const toeZ = norm(cross(toeX, toeForward), toeUp)
    const toeQuat = quatFromBasis(toeX, toeForward, toeZ)

    const thighVec = sub(kneePos, hipPos)
    const shinVec = sub(anklePos, kneePos)
    const kneeBendDeg = angleBetweenDeg(thighVec, shinVec)
    const stretchM = Math.max(
      Math.abs(len(thighVec) - rig.thighLength),
      Math.abs(len(shinVec) - rig.shinLength),
    )

    return {
      hip: { pos: hipPos, quat: thighQuat } as SolvedJointTransform,
      thigh: {
        pos: lerpVec3(hipPos, kneePos, 0.5),
        quat: thighQuat,
      } as SolvedJointTransform,
      knee: { pos: kneePos, quat: shinQuat } as SolvedJointTransform,
      shin: {
        pos: lerpVec3(kneePos, anklePos, 0.5),
        quat: shinQuat,
      } as SolvedJointTransform,
      ankle: { pos: anklePos, quat: footQuat } as SolvedJointTransform,
      foot: {
        pos: lerpVec3(anklePos, ballPos, 0.52),
        quat: footQuat,
      } as SolvedJointTransform,
      toe: {
        pos: addScaled(ballPos, toeForward, rig.ballToToeLength * 0.5),
        quat: toeQuat,
      } as SolvedJointTransform,
      kneeBendDeg,
      stretchM,
      ballPos,
      toeTipPos: addScaled(ballPos, toeForward, rig.ballToToeLength),
    }
  }

  const leftLeg = solveLeg(1)
  const rightLeg = solveLeg(-1)

  // 6. Smooth 11-vertebra Catmull-Rom spinal curve + 18-ring continuous organic waist loft!
  const spineCtrlPoints: readonly Vec3[] = [
    lerpVec3(pelvisPos, spine1Pos, 0.35),
    spine1Pos,
    spine2Pos,
    spine3Pos,
    neckPos,
    lerpVec3(neckPos, headPos, 0.78),
  ]

  // Interpolated anatomical LEFT axis along spine (handles full 3D yaw/roll cleanly!)
  const pelvisLeft = rotateVec3(pelvisQuat, VEC3_X)
  const chestLeft = rotateVec3(qSpine3, VEC3_X)
  const neckLeft = rotateVec3(qNeck, VEC3_X)

  const spineFrameAt = (s: number) => {
    const { pos, tangent } = sampleCatmullRom3D(spineCtrlPoints, s)
    const leftRef =
      s < 0.65
        ? norm(lerpVec3(pelvisLeft, chestLeft, clamp(s / 0.65, 0, 1)), VEC3_X)
        : norm(
            lerpVec3(chestLeft, neckLeft, clamp((s - 0.65) / 0.35, 0, 1)),
            VEC3_X,
          )
    const bX = norm(projectOnPlane(leftRef, tangent), VEC3_X)
    const bZ = norm(cross(bX, tangent), VEC3_Z) // anterior (belly/chest)
    const orthoX = norm(cross(tangent, bZ), bX)
    return {
      pos,
      right: orthoX,
      up: tangent,
      forward: bZ,
      quat: quatFromBasis(orthoX, tangent, bZ),
    }
  }

  const vertebrae: SolvedVertebraFrame[] = VERTEBRA_BLUEPRINTS.map((bp) => {
    const fr = spineFrameAt(bp.s)
    return {
      id: bp.id,
      pos: addScaled(fr.pos, fr.forward, bp.dorsalOffset),
      quat: fr.quat,
      radiusX: bp.rx,
      radiusY: bp.ry,
      radiusZ: bp.rz,
      hasDisc: bp.hasDisc,
    }
  })

  const WAIST_RINGS = 16
  const waistRings: SolvedWaistRingFrame[] = []
  for (let r = 0; r <= WAIST_RINGS; r += 1) {
    const f = r / WAIST_RINGS
    const s = lerp(0.02, 0.56, f)
    const fr = spineFrameAt(s)
    const pinch = 1.0 - 0.14 * Math.sin(Math.PI * f)
    waistRings.push({
      pos: addScaled(fr.pos, fr.forward, 0.015),
      right: fr.right,
      up: fr.up,
      forward: fr.forward,
      halfWidth: lerp(0.118, 0.132, f) * pinch,
      frontDepth: lerp(0.088, 0.106, f) * (0.94 + 0.08 * Math.sin(Math.PI * f)),
      backDepth: lerp(0.064, 0.074, f) * pinch,
    })
  }

  // 7. Diagnostics for automated Vitest biomechanical physics auditing
  const minJointY = Math.min(
    pelvisPos.y,
    spine1Pos.y,
    spine2Pos.y,
    spine3Pos.y,
    neckPos.y,
    headPos.y,
    leftArm.elbow.pos.y,
    rightArm.elbow.pos.y,
    leftArm.wrist.pos.y,
    rightArm.wrist.pos.y,
    leftLeg.knee.pos.y,
    rightLeg.knee.pos.y,
    leftLeg.ankle.pos.y,
    rightLeg.ankle.pos.y,
    leftLeg.ballPos.y,
    rightLeg.ballPos.y,
    leftLeg.toeTipPos.y,
    rightLeg.toeTipPos.y,
  )

  const maxBoneStretchM = Math.max(
    leftArm.stretchM,
    rightArm.stretchM,
    leftLeg.stretchM,
    rightLeg.stretchM,
  )

  return {
    pelvis: { pos: pelvisPos, quat: pelvisQuat },
    spine1: { pos: spine1Pos, quat: qSpine1 },
    spine2: { pos: spine2Pos, quat: qSpine2 },
    spine3: { pos: spine3Pos, quat: qSpine3 },
    ribcage: { pos: ribcagePos, quat: qSpine3 },
    neck: { pos: neckPos, quat: qNeck },
    head: { pos: headPos, quat: qHead },
    leftShoulder: leftArm.shoulder,
    leftUpperArm: leftArm.upperArm,
    leftElbow: leftArm.elbow,
    leftForeArm: leftArm.foreArm,
    leftWrist: leftArm.wrist,
    leftHand: leftArm.hand,
    rightShoulder: rightArm.shoulder,
    rightUpperArm: rightArm.upperArm,
    rightElbow: rightArm.elbow,
    rightForeArm: rightArm.foreArm,
    rightWrist: rightArm.wrist,
    rightHand: rightArm.hand,
    leftHip: leftLeg.hip,
    leftThigh: leftLeg.thigh,
    leftKnee: leftLeg.knee,
    leftShin: leftLeg.shin,
    leftAnkle: leftLeg.ankle,
    leftFoot: leftLeg.foot,
    leftToe: leftLeg.toe,
    rightHip: rightLeg.hip,
    rightThigh: rightLeg.thigh,
    rightKnee: rightLeg.knee,
    rightShin: rightLeg.shin,
    rightAnkle: rightLeg.ankle,
    rightFoot: rightLeg.foot,
    rightToe: rightLeg.toe,
    vertebrae,
    waistRings,
    control,
    diagnostics: {
      leftKneeBendDeg: leftLeg.kneeBendDeg,
      rightKneeBendDeg: rightLeg.kneeBendDeg,
      leftElbowBendDeg: leftArm.elbowBendDeg,
      rightElbowBendDeg: rightArm.elbowBendDeg,
      leftKneeY: leftLeg.knee.pos.y,
      rightKneeY: rightLeg.knee.pos.y,
      minJointY,
      maxBoneStretchM,
    },
  }
}

export function measureAnchorDistanceM(a: Vec3, b: Vec3): number {
  return dist(a, b)
}
