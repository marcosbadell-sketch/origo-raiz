import type { Quat, Vec3 } from './math3d'

export const MAT_SURFACE_Y = 0.016

export type CameraPresetId =
  | 'three_quarter'
  | 'lateral'
  | 'frontal'
  | 'rear'
  | 'top'

export interface CameraPresetSpec {
  readonly id: CameraPresetId
  readonly label: string
  readonly position: Vec3
  readonly target: Vec3
  readonly fov: number
}

export type Equipment3DId =
  | 'training_mat'
  | 'pullup_bar'
  | 'rings'
  | 'wooden_staff'
  | 'parallettes'
  | 'clubbell'
  | 'sled'
  | 'rope'
  | 'odd_object'
  | 'hill_or_stairs'

export type BiomechArchetype =
  | 'sagittal_wave'
  | 'primal_locomotion'
  | 'rotational_spiral'
  | 'rotational_crawl'
  | 'frontal_squat'
  | 'deep_squat'
  | 'standing_hinge'
  | 'elastic_plyo'
  | 'suspension_hang'
  | 'prop_coupled'

export type ContactState = 'pinned' | 'free' | 'swing'

export interface SpineAngles3D {
  /** Flexion/extension in degrees (+ tilts forward/down toward chest, - arches back/up) */
  readonly pitch: number
  /** Axial thoracic/cervical rotation in degrees (+ rotates left) */
  readonly yaw: number
  /** Lateral side-bend in degrees (+ bends right ear/shoulder down) */
  readonly roll: number
}

export interface ScapulaOffset3D {
  /** Elevation (+) / depression (-) in degrees */
  readonly elevDeg: number
  /** Protraction (+) / retraction (-) in meters along local anterior axis */
  readonly protractM: number
}

export interface HandTarget3D {
  readonly wristPos: Vec3
  readonly palmNormal: Vec3
  readonly fingerDir: Vec3
  readonly elbowPole: Vec3
  readonly contact: ContactState
}

export interface FootTarget3D {
  readonly anklePos: Vec3
  readonly ballPos: Vec3
  readonly toeDir: Vec3
  readonly kneePole: Vec3
  readonly contact: ContactState
  /** When true, sole stays flush on ground from heel to ball instead of pivoting up onto ball */
  readonly flatSole?: boolean
}

export interface PoseControlFrame {
  readonly pelvisPos: Vec3
  /** World orientation of pelvis (degrees, YXZ order: yaw -> pitch -> roll) */
  readonly pelvisYawDeg: number
  readonly pelvisPitchDeg: number
  readonly pelvisRollDeg: number
  /** Optional longitudinal barrel-roll spin around pelvis local +Y spine axis (gimbal-free Crab <-> Panther / Hard Rolling!) */
  readonly pelvisAxialSpinDeg?: number
  /** Local relative angles accumulated up the spinal chain */
  readonly spine1: SpineAngles3D
  readonly spine2: SpineAngles3D
  readonly spine3: SpineAngles3D
  readonly neck: SpineAngles3D
  readonly head: SpineAngles3D
  readonly leftScapula: ScapulaOffset3D
  readonly rightScapula: ScapulaOffset3D
  readonly leftHand: HandTarget3D
  readonly rightHand: HandTarget3D
  readonly leftFoot: FootTarget3D
  readonly rightFoot: FootTarget3D
}

export interface OrigoRigSpec {
  readonly heightM: number
  readonly pelvisHalfWidth: number
  readonly pelvisToHipY: number
  readonly pelvisToHipZ: number
  readonly thighLength: number
  readonly shinLength: number
  readonly ankleToBallLength: number
  readonly ankleRestHeight: number
  readonly ballToToeLength: number
  readonly heelOffsetBack: number
  readonly spine1Length: number
  readonly spine2Length: number
  readonly spine3Length: number
  readonly neckLength: number
  readonly headLength: number
  readonly shoulderHalfWidth: number
  readonly shoulderHeightFromSpine3: number
  readonly shoulderOffsetZ: number
  readonly upperArmLength: number
  readonly foreArmLength: number
  readonly handLength: number
}

export interface SolvedJointTransform {
  readonly pos: Vec3
  readonly quat: Quat
}

export interface SolvedVertebraFrame {
  readonly id: string
  readonly pos: Vec3
  readonly quat: Quat
  readonly radiusX: number
  readonly radiusY: number
  readonly radiusZ: number
  readonly hasDisc: boolean
}

export interface SolvedWaistRingFrame {
  readonly pos: Vec3
  readonly right: Vec3
  readonly up: Vec3
  readonly forward: Vec3
  readonly halfWidth: number
  readonly frontDepth: number
  readonly backDepth: number
}

export interface SkeletonDiagnostics3D {
  readonly leftKneeBendDeg: number
  readonly rightKneeBendDeg: number
  readonly leftElbowBendDeg: number
  readonly rightElbowBendDeg: number
  readonly leftKneeY: number
  readonly rightKneeY: number
  readonly minJointY: number
  readonly maxBoneStretchM: number
}

export interface SolvedSkeleton3D {
  readonly pelvis: SolvedJointTransform
  readonly spine1: SolvedJointTransform
  readonly spine2: SolvedJointTransform
  readonly spine3: SolvedJointTransform
  readonly ribcage: SolvedJointTransform
  readonly neck: SolvedJointTransform
  readonly head: SolvedJointTransform
  readonly leftShoulder: SolvedJointTransform
  readonly leftUpperArm: SolvedJointTransform
  readonly leftElbow: SolvedJointTransform
  readonly leftForeArm: SolvedJointTransform
  readonly leftWrist: SolvedJointTransform
  readonly leftHand: SolvedJointTransform
  readonly rightShoulder: SolvedJointTransform
  readonly rightUpperArm: SolvedJointTransform
  readonly rightElbow: SolvedJointTransform
  readonly rightForeArm: SolvedJointTransform
  readonly rightWrist: SolvedJointTransform
  readonly rightHand: SolvedJointTransform
  readonly leftHip: SolvedJointTransform
  readonly leftThigh: SolvedJointTransform
  readonly leftKnee: SolvedJointTransform
  readonly leftShin: SolvedJointTransform
  readonly leftAnkle: SolvedJointTransform
  readonly leftFoot: SolvedJointTransform
  readonly leftToe: SolvedJointTransform
  readonly rightHip: SolvedJointTransform
  readonly rightThigh: SolvedJointTransform
  readonly rightKnee: SolvedJointTransform
  readonly rightShin: SolvedJointTransform
  readonly rightAnkle: SolvedJointTransform
  readonly rightFoot: SolvedJointTransform
  readonly rightToe: SolvedJointTransform
  readonly vertebrae: readonly SolvedVertebraFrame[]
  readonly waistRings: readonly SolvedWaistRingFrame[]
  readonly control: PoseControlFrame
  readonly diagnostics: SkeletonDiagnostics3D
}

export interface ExerciseMotion3DSpec {
  readonly exerciseId: string
  readonly archetype: BiomechArchetype
  readonly cycleDurationSec: number
  readonly equipment: readonly Equipment3DId[]
  readonly defaultCamera: CameraPresetId
  readonly cameraPresets: readonly CameraPresetSpec[]
  /** Normalized progress [0, 1) corresponding 1-to-1 with execution_steps */
  readonly stepCueProgress: readonly number[]
  /** Optional minimum required knee height clearance (e.g. hovering Panther knees in #10) */
  readonly requiredMinKneeY?: number
  /** Whether frame u=0 and u=1 must match seamlessly (false for traveling locomotion reset) */
  readonly seamlessLoop?: boolean
  readonly evaluate: (u: number, rig: OrigoRigSpec) => PoseControlFrame
}

export interface BiomechValidationIssue {
  readonly code:
    | 'GROUND_PENETRATION'
    | 'ANCHOR_SLIP'
    | 'BONE_STRETCH'
    | 'KNEE_CLEARANCE_VIOLATION'
    | 'INVALID_ROM'
    | 'NAN_DETECTED'
    | 'STEP_PARITY_MISMATCH'
    | 'LOOP_DISCONTINUITY'
  readonly message: string
  readonly progressU?: number
}

export interface BiomechValidationReport {
  readonly exerciseId: string
  readonly ok: boolean
  readonly samplesChecked: number
  readonly maxAnchorDriftMm: number
  readonly maxBoneStretchMm: number
  readonly minJointYMm: number
  readonly issues: readonly BiomechValidationIssue[]
}
