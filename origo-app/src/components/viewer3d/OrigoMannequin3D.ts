import * as THREE from 'three'
import type { Quat, Vec3 } from '../../engine/biomechanics3d/math3d'
import {
  MAT_SURFACE_Y,
  type OrigoRigSpec,
  type SolvedJointTransform,
  type SolvedSkeleton3D,
} from '../../engine/biomechanics3d/types'
import {
  createAthleticFabricTexture,
  createBrushedMetalTexture,
  createCeramicMicroTextures,
  createContactShadowTexture,
} from './studioLighting'

/**
 * Parametric anatomical cross-section ring along local Y in [-len/2, +len/2].
 * Supports custom per-angle muscle relief modulation `sculpt(theta, ct, st)` for true anatomical contours.
 */
interface ProfileRing {
  readonly t: number
  readonly rx: number
  readonly rzFront: number
  readonly rzBack: number
  readonly offsetZ?: number
  readonly offsetX?: number
  readonly power?: number
}

type SculptModulator = (
  t: number,
  theta: number,
  ct: number,
  st: number,
) => { dx: number; dz: number }

function buildAnatomicalLoft(
  length: number,
  profile: readonly ProfileRing[],
  radialSegments = 28,
  sculpt?: SculptModulator,
): THREE.BufferGeometry {
  const rings = profile.length
  const cols = radialSegments + 1
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const first = profile[0]
  const bottomCenterIdx = 0
  positions.push(
    first.offsetX ?? 0,
    -length * 0.5 + first.t * length,
    first.offsetZ ?? 0,
  )
  uvs.push(0.5, 0)

  for (let r = 0; r < rings; r += 1) {
    const p = profile[r]
    const y = -length * 0.5 + p.t * length
    const ox = p.offsetX ?? 0
    const oz = p.offsetZ ?? 0
    const pow = p.power ?? 1.0
    for (let c = 0; c <= radialSegments; c += 1) {
      const uFrac = c / radialSegments
      const theta = uFrac * Math.PI * 2
      const ct = Math.cos(theta)
      const st = Math.sin(theta)
      // Superellipse shaping lets us carve athletic squareness (chest/jaw) or crisp ridges
      const sCt = Math.sign(ct) * Math.pow(Math.abs(ct), pow)
      const sSt = Math.sign(st) * Math.pow(Math.abs(st), pow)

      let x = ox + p.rx * sCt
      let z = oz + (st >= 0 ? p.rzFront * sSt : p.rzBack * sSt)

      if (sculpt) {
        const mod = sculpt(p.t, theta, ct, st)
        x += mod.dx
        z += mod.dz
      }
      positions.push(x, y, z)
      uvs.push(uFrac, p.t)
    }
  }

  const topCenterIdx = positions.length / 3
  const last = profile[rings - 1]
  positions.push(
    last.offsetX ?? 0,
    -length * 0.5 + last.t * length,
    last.offsetZ ?? 0,
  )
  uvs.push(0.5, 1)

  for (let c = 0; c < radialSegments; c += 1) {
    indices.push(bottomCenterIdx, 1 + c, 1 + c + 1)
  }

  for (let r = 0; r < rings - 1; r += 1) {
    const rowA = 1 + r * cols
    const rowB = 1 + (r + 1) * cols
    for (let c = 0; c < radialSegments; c += 1) {
      indices.push(rowA + c, rowB + c, rowA + c + 1)
      indices.push(rowA + c + 1, rowB + c, rowB + c + 1)
    }
  }

  const topRow = 1 + (rings - 1) * cols
  for (let c = 0; c < radialSegments; c += 1) {
    indices.push(topCenterIdx, topRow + c + 1, topRow + c)
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

function applyTransform(obj: THREE.Object3D, tr: SolvedJointTransform): void {
  obj.position.set(tr.pos.x, tr.pos.y, tr.pos.z)
  obj.quaternion.set(tr.quat.x, tr.quat.y, tr.quat.z, tr.quat.w)
}

function applyPosQuat(obj: THREE.Object3D, pos: Vec3, quat: Quat): void {
  obj.position.set(pos.x, pos.y, pos.z)
  obj.quaternion.set(quat.x, quat.y, quat.z, quat.w)
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.noShadow) {
      obj.castShadow = true
      obj.receiveShadow = true
      obj.frustumCulled = false
    }
  })
}

function gaussian(x: number, center: number, width: number): number {
  const d = (x - center) / width
  return Math.exp(-d * d)
}

/**
 * 100 % First-Party Sculpted Studio ORIGO v2.5 Anatomical Mannequin (zero external GLB).
 * Preserves the exact locked ORIGO v2 visual identity while elevating anatomy, materials & joint craftsmanship:
 * - Sculpted satin alabaster-sandstone anatomical musculature (micro-grain ceramic PBR + muscle relief)
 * - Recessed brushed titanium-bronze precision mechanical joints (replacing oversized black spheres)
 * - Sculpted architectural athletic head (brow ridge, orbital planes, nose bridge, cheekbones, jawline & ears)
 * - Sculpted patella kneecap shields, deltoid caps, twin-headed calves, contoured hands & distinct bare toes
 * - 11 CNC-machined articulated vertebrae (L5–C2) with anodized ORIGO terracotta-copper discs
 * - Continuous 17-ring sculpted organic waist with abdominal linea alba & dorsal spinal channel
 * - Tailored matte charcoal ORIGO compression shorts with procedural woven twill fabric texture
 * - Dynamic grounded radial contact-AO shadow decals beneath grounded hands & feet
 */
export class OrigoMannequin3D {
  readonly group = new THREE.Group()

  private readonly textures: THREE.Texture[] = []
  private readonly bodyMat: THREE.MeshPhysicalMaterial
  private readonly waistMat: THREE.MeshPhysicalMaterial
  private readonly jointMat: THREE.MeshPhysicalMaterial
  private readonly bezelMat: THREE.MeshPhysicalMaterial
  private readonly shortsMat: THREE.MeshPhysicalMaterial
  private readonly waistbandMat: THREE.MeshPhysicalMaterial
  private readonly discMat: THREE.MeshPhysicalMaterial

  private readonly pelvisMesh: THREE.Group
  private readonly ribcageMesh: THREE.Group
  private readonly neckMesh: THREE.Mesh
  private readonly headMesh: THREE.Group

  private readonly leftShoulderJoint: THREE.Group
  private readonly rightShoulderJoint: THREE.Group
  private readonly leftUpperArmMesh: THREE.Group
  private readonly rightUpperArmMesh: THREE.Group
  private readonly leftElbowJoint: THREE.Group
  private readonly rightElbowJoint: THREE.Group
  private readonly leftForeArmMesh: THREE.Mesh
  private readonly rightForeArmMesh: THREE.Mesh
  private readonly leftWristJoint: THREE.Group
  private readonly rightWristJoint: THREE.Group
  private readonly leftHandGroup: THREE.Group
  private readonly rightHandGroup: THREE.Group

  private readonly leftThighGroup: THREE.Group
  private readonly rightThighGroup: THREE.Group
  private readonly leftKneeJoint: THREE.Group
  private readonly rightKneeJoint: THREE.Group
  private readonly leftShinMesh: THREE.Mesh
  private readonly rightShinMesh: THREE.Mesh
  private readonly leftAnkleJoint: THREE.Group
  private readonly rightAnkleJoint: THREE.Group
  private readonly leftFootGroup: THREE.Group
  private readonly rightFootGroup: THREE.Group
  private readonly leftToeGroup: THREE.Group
  private readonly rightToeGroup: THREE.Group

  private readonly vertebraeUnits: THREE.Group[] = []
  private readonly waistGeom: THREE.BufferGeometry
  private readonly waistMesh: THREE.Mesh
  private readonly waistRadial = 32
  private readonly waistRings = 16

  private readonly contactShadows: {
    lh: THREE.Mesh
    rh: THREE.Mesh
    lf: THREE.Mesh
    rf: THREE.Mesh
  }
  private readonly contactMaterials: THREE.MeshBasicMaterial[] = []

  constructor(rig: OrigoRigSpec) {
    // --- Procedural Offline PBR Micro-Textures ---
    const { bumpMap: ceramicBump, roughnessMap: ceramicRough } =
      createCeramicMicroTextures()
    const metalRough = createBrushedMetalTexture()
    const fabricBump = createAthleticFabricTexture()
    const contactTex = createContactShadowTexture()
    this.textures.push(
      ceramicBump,
      ceramicRough,
      metalRough,
      fabricBump,
      contactTex,
    )

    // --- Luxury Sculpted ORIGO v2.5 PBR Materials ---
    this.bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#dcd1c4'),
      roughness: 0.48,
      roughnessMap: ceramicRough,
      bumpMap: ceramicBump,
      bumpScale: 0.001,
      metalness: 0.03,
      clearcoat: 0.14,
      clearcoatRoughness: 0.44,
      sheen: 0.38,
      sheenColor: new THREE.Color('#f7ece0'),
      sheenRoughness: 0.58,
    })

    this.waistMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d4c8b9'),
      roughness: 0.52,
      roughnessMap: ceramicRough,
      bumpMap: ceramicBump,
      bumpScale: 0.0009,
      metalness: 0.03,
      clearcoat: 0.1,
      clearcoatRoughness: 0.5,
      sheen: 0.34,
      sheenColor: new THREE.Color('#f2e5d6'),
      sheenRoughness: 0.62,
    })

    // Brushed satin titanium-bronze precision joint hardware
    this.jointMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#3c3530'),
      roughness: 0.34,
      roughnessMap: metalRough,
      bumpMap: metalRough,
      bumpScale: 0.0007,
      metalness: 0.66,
      clearcoat: 0.22,
      clearcoatRoughness: 0.32,
    })

    // Subtle warm champagne-bronze machined accent collars on joints
    this.bezelMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7a6552'),
      roughness: 0.3,
      roughnessMap: metalRough,
      metalness: 0.82,
    })

    // Matte dark charcoal woven compression athletic shorts
    this.shortsMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#20232b'),
      roughness: 0.88,
      bumpMap: fabricBump,
      bumpScale: 0.0018,
      metalness: 0.03,
      sheen: 0.32,
      sheenColor: new THREE.Color('#3b404d'),
      sheenRoughness: 0.75,
    })

    this.waistbandMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#14161c'),
      roughness: 0.9,
      bumpMap: fabricBump,
      bumpScale: 0.0014,
      metalness: 0.05,
    })

    // Anodized ORIGO copper-terracotta intervertebral discs & trim
    this.discMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d97a3a'),
      roughness: 0.26,
      roughnessMap: metalRough,
      metalness: 0.68,
      emissive: new THREE.Color('#4a1f08'),
      emissiveIntensity: 0.36,
      clearcoat: 0.3,
      clearcoatRoughness: 0.28,
    })

    // --- 1. Tailored Woven ORIGO Shorts Pelvis ---
    this.pelvisMesh = this.buildPelvisShortsGroup()
    this.group.add(this.pelvisMesh)

    // --- 2. Sculpted Athletic Male Ribcage + Articulated Sculpted Neck ---
    this.ribcageMesh = this.buildRibcageGroup()
    this.group.add(this.ribcageMesh)

    this.neckMesh = this.buildNeckMesh(rig.neckLength)
    this.group.add(this.neckMesh)

    // --- 3. Sculpted Architectural Athletic Head (brow, orbital planes, nose, jaw, ears) ---
    this.headMesh = this.buildHeadGroup(rig.headLength)
    this.group.add(this.headMesh)

    // --- 4. Arms (Recessed Shoulder Gimbal + Deltoid/Biceps/Triceps -> Precision Elbow -> Brachioradialis Forearm -> Contoured Hand) ---
    this.leftShoulderJoint = this.buildRecessedBallJoint(0.045, false)
    this.rightShoulderJoint = this.buildRecessedBallJoint(0.045, false)
    this.group.add(this.leftShoulderJoint, this.rightShoulderJoint)

    this.leftUpperArmMesh = this.buildUpperArmGroup(rig.upperArmLength, 1)
    this.rightUpperArmMesh = this.buildUpperArmGroup(rig.upperArmLength, -1)
    this.group.add(this.leftUpperArmMesh, this.rightUpperArmMesh)

    this.leftElbowJoint = this.buildHingeJoint(0.029, 0.056)
    this.rightElbowJoint = this.buildHingeJoint(0.029, 0.056)
    this.group.add(this.leftElbowJoint, this.rightElbowJoint)

    const foreArmGeom = this.buildForeArmGeometry(rig.foreArmLength)
    this.leftForeArmMesh = new THREE.Mesh(foreArmGeom, this.bodyMat)
    this.rightForeArmMesh = new THREE.Mesh(foreArmGeom, this.bodyMat)
    this.group.add(this.leftForeArmMesh, this.rightForeArmMesh)

    this.leftWristJoint = this.buildRecessedBallJoint(0.021, false)
    this.rightWristJoint = this.buildRecessedBallJoint(0.021, false)
    this.group.add(this.leftWristJoint, this.rightWristJoint)

    this.leftHandGroup = this.buildHandGroup(1)
    this.rightHandGroup = this.buildHandGroup(-1)
    this.group.add(this.leftHandGroup, this.rightHandGroup)

    // --- 5. Legs (Woven Shorts + Sculpted Quads -> Sculpted Patella Knee -> Twin-Headed Calf -> Recessed Ankle -> Sculpted Foot & Toes) ---
    this.leftThighGroup = this.buildThighWithShortsGroup(rig.thighLength, 1)
    this.rightThighGroup = this.buildThighWithShortsGroup(rig.thighLength, -1)
    this.group.add(this.leftThighGroup, this.rightThighGroup)

    this.leftKneeJoint = this.buildPatellaKneeJoint()
    this.rightKneeJoint = this.buildPatellaKneeJoint()
    this.group.add(this.leftKneeJoint, this.rightKneeJoint)

    const leftShinGeom = this.buildShinGeometry(rig.shinLength, 1)
    const rightShinGeom = this.buildShinGeometry(rig.shinLength, -1)
    this.leftShinMesh = new THREE.Mesh(leftShinGeom, this.bodyMat)
    this.rightShinMesh = new THREE.Mesh(rightShinGeom, this.bodyMat)
    this.group.add(this.leftShinMesh, this.rightShinMesh)

    this.leftAnkleJoint = this.buildHingeJoint(0.027, 0.052)
    this.rightAnkleJoint = this.buildHingeJoint(0.027, 0.052)
    this.group.add(this.leftAnkleJoint, this.rightAnkleJoint)

    this.leftFootGroup = this.buildFootGroup(rig.ankleToBallLength, 1)
    this.rightFootGroup = this.buildFootGroup(rig.ankleToBallLength, -1)
    this.group.add(this.leftFootGroup, this.rightFootGroup)

    this.leftToeGroup = this.buildToeGroup(rig.ballToToeLength, 1)
    this.rightToeGroup = this.buildToeGroup(rig.ballToToeLength, -1)
    this.group.add(this.leftToeGroup, this.rightToeGroup)

    // --- 6. Continuous Dynamically-Lofted Sculpted Organic Waist (17 rings x 32 radial, UV-mapped) ---
    this.waistGeom = new THREE.BufferGeometry()
    const waistVertCount = (this.waistRings + 1) * (this.waistRadial + 1)
    const waistPositions = new Float32Array(waistVertCount * 3)
    const waistUvs = new Float32Array(waistVertCount * 2)
    for (let r = 0; r <= this.waistRings; r += 1) {
      for (let c = 0; c <= this.waistRadial; c += 1) {
        const idx = (r * (this.waistRadial + 1) + c) * 2
        waistUvs[idx] = c / this.waistRadial
        waistUvs[idx + 1] = r / this.waistRings
      }
    }
    const waistIndices: number[] = []
    for (let r = 0; r < this.waistRings; r += 1) {
      for (let c = 0; c < this.waistRadial; c += 1) {
        const a = r * (this.waistRadial + 1) + c
        const b = a + (this.waistRadial + 1)
        waistIndices.push(a, b, a + 1)
        waistIndices.push(b, b + 1, a + 1)
      }
    }
    this.waistGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(waistPositions, 3),
    )
    this.waistGeom.setAttribute('uv', new THREE.BufferAttribute(waistUvs, 2))
    this.waistGeom.setIndex(waistIndices)
    this.waistMesh = new THREE.Mesh(this.waistGeom, this.waistMat)
    this.group.add(this.waistMesh)

    // --- 7. 11 Precision CNC-Machined Articulated Vertebrae (L5–C2) with Anodized Copper Discs ---
    const vertBodyGeom = new THREE.CylinderGeometry(0.92, 0.96, 1.38, 18)
    const vertWingGeom = new THREE.BoxGeometry(2.35, 0.42, 0.44)
    const vertCrestGeom = new THREE.BoxGeometry(0.36, 1.05, 0.88)
    const vertDiscGeom = new THREE.TorusGeometry(0.84, 0.23, 12, 24)
    vertDiscGeom.rotateX(Math.PI / 2)

    for (let i = 0; i < 11; i += 1) {
      const unit = new THREE.Group()

      const body = new THREE.Mesh(vertBodyGeom, this.jointMat)
      body.name = 'vBody'
      unit.add(body)

      // Subtle transverse architectural wings
      const wings = new THREE.Mesh(vertWingGeom, this.bezelMat)
      wings.name = 'vWings'
      unit.add(wings)

      // Sculpted dorsal spinous crest catching key & rim light along the back!
      const crest = new THREE.Mesh(vertCrestGeom, this.bodyMat)
      crest.name = 'vCrest'
      unit.add(crest)

      // Glowing machined ORIGO copper-terracotta intervertebral disc ring
      const disc = new THREE.Mesh(vertDiscGeom, this.discMat)
      disc.name = 'vDisc'
      unit.add(disc)

      this.vertebraeUnits.push(unit)
      this.group.add(unit)
    }

    // --- 8. Dynamic Grounded Contact-AO Shadows beneath Hands & Feet ---
    const makeShadowDecal = (sizeX: number, sizeZ: number) => {
      const mat = new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
      this.contactMaterials.push(mat)
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sizeX, sizeZ), mat)
      mesh.rotation.x = -Math.PI / 2
      mesh.userData.noShadow = true
      mesh.renderOrder = 2
      this.group.add(mesh)
      return mesh
    }

    this.contactShadows = {
      lh: makeShadowDecal(0.24, 0.28),
      rh: makeShadowDecal(0.24, 0.28),
      lf: makeShadowDecal(0.24, 0.34),
      rf: makeShadowDecal(0.24, 0.34),
    }

    enableShadows(this.group)
  }

  private buildRecessedBallJoint(
    radius: number,
    withCollar: boolean,
  ): THREE.Group {
    const g = new THREE.Group()
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 22, 16),
      this.jointMat,
    )
    g.add(core)
    if (withCollar) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.94, radius * 0.085, 10, 24),
        this.bezelMat,
      )
      ring.rotation.x = Math.PI / 2
      g.add(ring)
    }
    return g
  }

  /**
   * Sleek precision mechanical hinge drum (replaces clunky giant black elbow & ankle spheres!).
   */
  private buildHingeJoint(radius: number, width: number): THREE.Group {
    const g = new THREE.Group()
    const drumGeom = new THREE.CylinderGeometry(radius, radius, width, 20)
    drumGeom.rotateZ(Math.PI / 2)
    const drum = new THREE.Mesh(drumGeom, this.jointMat)
    g.add(drum)

    // Subtle machined bronze end-cap pins
    const pinGeom = new THREE.CylinderGeometry(
      radius * 0.56,
      radius * 0.56,
      width + 0.008,
      16,
    )
    pinGeom.rotateZ(Math.PI / 2)
    const pin = new THREE.Mesh(pinGeom, this.bezelMat)
    g.add(pin)

    return g
  }

  /**
   * Sleek recessed gunmetal-bronze knee hinge fronted by a sculpted alabaster anatomical patella shield!
   */
  private buildPatellaKneeJoint(): THREE.Group {
    const g = new THREE.Group()
    // Compact recessed inner hinge core (25 % smaller than old giant black ball!)
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 22, 16),
      this.jointMat,
    )
    core.scale.set(1.06, 0.94, 0.92)
    g.add(core)

    // Lateral brushed-bronze gimbal bezel pins
    const pinGeom = new THREE.CylinderGeometry(0.017, 0.017, 0.086, 16)
    pinGeom.rotateZ(Math.PI / 2)
    const pin = new THREE.Mesh(pinGeom, this.bezelMat)
    g.add(pin)

    // Sculpted anatomical alabaster patella (kneecap) shield on anterior (+Z) face!
    const patellaGeom = buildAnatomicalLoft(
      0.072,
      [
        { t: 0.0, rx: 0.022, rzFront: 0.014, rzBack: 0.006, power: 0.92 },
        { t: 0.35, rx: 0.036, rzFront: 0.024, rzBack: 0.008, power: 0.88 },
        { t: 0.72, rx: 0.032, rzFront: 0.021, rzBack: 0.007, power: 0.9 },
        { t: 1.0, rx: 0.018, rzFront: 0.012, rzBack: 0.005, power: 0.95 },
      ],
      18,
    )
    const patella = new THREE.Mesh(patellaGeom, this.bodyMat)
    patella.position.set(0, -0.004, 0.032)
    g.add(patella)

    return g
  }

  private buildPelvisShortsGroup(): THREE.Group {
    const g = new THREE.Group()
    // Sculpted athletic glutes & iliac hips in woven dark charcoal fabric
    const pelvisGeom = buildAnatomicalLoft(
      0.22,
      [
        { t: 0.0, rx: 0.132, rzFront: 0.094, rzBack: 0.114, offsetZ: -0.011, power: 0.96 },
        { t: 0.32, rx: 0.162, rzFront: 0.105, rzBack: 0.138, offsetZ: -0.014, power: 0.92 },
        { t: 0.68, rx: 0.155, rzFront: 0.102, rzBack: 0.122, offsetZ: -0.008, power: 0.94 },
        { t: 1.0, rx: 0.131, rzFront: 0.092, rzBack: 0.092, offsetZ: 0.0, power: 0.96 },
      ],
      32,
      (t, _theta, ct, st) => {
        // Sculpted gluteal cleft & twin gluteus maximus lobes on posterior (-Z)
        let dz = 0
        if (st < -0.15) {
          const gluteEnv = gaussian(t, 0.38, 0.28)
          const cleft = gaussian(ct, 0, 0.18) * 0.018
          const cheeks =
            (gaussian(ct, 0.48, 0.32) + gaussian(ct, -0.48, 0.32)) * 0.013
          dz += (-cheeks + cleft) * gluteEnv * Math.abs(st)
        }
        return { dx: 0, dz }
      },
    )
    const pelvis = new THREE.Mesh(pelvisGeom, this.shortsMat)
    pelvis.position.y = -0.036
    g.add(pelvis)

    // Contoured matte black elastic waistband
    const bandGeom = buildAnatomicalLoft(
      0.038,
      [
        { t: 0.0, rx: 0.134, rzFront: 0.095, rzBack: 0.094, power: 0.96 },
        { t: 0.5, rx: 0.133, rzFront: 0.094, rzBack: 0.093, power: 0.96 },
        { t: 1.0, rx: 0.129, rzFront: 0.091, rzBack: 0.09, power: 0.96 },
      ],
      32,
    )
    const band = new THREE.Mesh(bandGeom, this.waistbandMat)
    band.position.y = 0.072
    g.add(band)

    // Razor-clean machined ORIGO copper-amber accent line embedded at waistband base
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.114, 0.0028, 10, 40),
      this.discMat,
    )
    trim.rotation.x = Math.PI / 2
    trim.scale.set(1.16, 0.825, 1)
    trim.position.y = 0.055
    g.add(trim)

    return g
  }

  private buildRibcageGroup(): THREE.Group {
    const g = new THREE.Group()
    // High-resolution sculpted male athletic ribcage with integrated pectorals, sternum groove,
    // clavicle ridge, serratus taper, trapezius yoke, paired scapular blades & spinal channel!
    const torsoGeom = buildAnatomicalLoft(
      0.295,
      [
        { t: 0.0, rx: 0.118, rzFront: 0.09, rzBack: 0.076, power: 0.95 },
        { t: 0.24, rx: 0.14, rzFront: 0.106, rzBack: 0.09, offsetZ: 0.004, power: 0.92 },
        { t: 0.5, rx: 0.166, rzFront: 0.123, rzBack: 0.105, offsetZ: 0.007, power: 0.87 },
        { t: 0.74, rx: 0.177, rzFront: 0.125, rzBack: 0.107, offsetZ: 0.005, power: 0.86 },
        { t: 0.89, rx: 0.154, rzFront: 0.096, rzBack: 0.094, offsetZ: -0.002, power: 0.9 },
        { t: 1.0, rx: 0.074, rzFront: 0.062, rzBack: 0.062, offsetZ: -0.008, power: 0.96 },
      ],
      40,
      (t, _theta, ct, st) => {
        let dx = 0
        let dz = 0
        // Anterior (+Z): sculpted broad flat male pectorals + crisp central sternal cleft + clavicle ridge
        if (st > 0.1) {
          const pecBand = gaussian(t, 0.62, 0.15)
          const leftPec = gaussian(ct, 0.44, 0.27)
          const rightPec = gaussian(ct, -0.44, 0.27)
          const sternalGroove = gaussian(ct, 0.0, 0.12)
          dz += ((leftPec + rightPec) * 0.022 - sternalGroove * 0.015) * pecBand * st

          // Crisp inferior pectoral shelf cutoff right below pecs
          const underPec = gaussian(t, 0.42, 0.065)
          dz -= underPec * (leftPec + rightPec) * 0.011 * st

          // Defined collarbones (clavicles) + suprasternal notch at top of chest
          const clavBand = gaussian(t, 0.83, 0.055)
          const clavRidge =
            (gaussian(ct, 0.52, 0.28) + gaussian(ct, -0.52, 0.28)) * 0.011
          const notch = gaussian(ct, 0, 0.14) * 0.009
          dz += (clavRidge - notch) * clavBand * st
        }

        // Lateral serratus / latissimus V-taper wings
        const latEnv = gaussian(t, 0.54, 0.22)
        if (Math.abs(ct) > 0.72) {
          dx += Math.sign(ct) * latEnv * 0.008
        }

        // Posterior (-Z): recessed spinal groove framed by twin sculpted scapular blades!
        if (st < -0.1) {
          const spineGroove = gaussian(ct, 0, 0.2) * 0.019
          const scapEnv = gaussian(t, 0.68, 0.17)
          const scapBlades =
            (gaussian(ct, 0.5, 0.24) + gaussian(ct, -0.5, 0.24)) * 0.016
          dz += (spineGroove - scapBlades * scapEnv) * Math.abs(st)
        }
        return { dx, dz }
      },
    )
    const chest = new THREE.Mesh(torsoGeom, this.bodyMat)
    g.add(chest)

    return g
  }

  /**
   * Articulated sculpted neck column (follows solved.neck smoothly in every pose!) with subtle
   * anterior sternocleidomastoid tendons while keeping cervical vertebrae C7-C2 visible along back.
   */
  private buildNeckMesh(neckLength: number): THREE.Mesh {
    const geom = buildAnatomicalLoft(
      neckLength * 1.28,
      [
        { t: 0.0, rx: 0.062, rzFront: 0.058, rzBack: 0.038, offsetZ: 0.007 },
        { t: 0.42, rx: 0.053, rzFront: 0.049, rzBack: 0.033, offsetZ: 0.007 },
        { t: 0.82, rx: 0.05, rzFront: 0.047, rzBack: 0.035, offsetZ: 0.005 },
        { t: 1.0, rx: 0.047, rzFront: 0.045, rzBack: 0.035, offsetZ: 0.004 },
      ],
      24,
      (t, _theta, ct, st) => {
        if (st > 0.2) {
          const sep = 0.24 + t * 0.34
          const scm =
            (gaussian(ct, sep, 0.18) + gaussian(ct, -sep, 0.18)) * 0.005
          return { dx: 0, dz: scm * st }
        }
        return { dx: 0, dz: 0 }
      },
    )
    geom.translate(0, neckLength * 0.52, 0)
    return new THREE.Mesh(geom, this.waistMat)
  }

  /**
   * Sculpted classical-futuristic athletic head (replacing primitive stretched egg!):
   * defined brow ridge, sleek concave orbital planes, sculpted nose bridge, cheekbones, chiseled jawline & minimalist ears.
   */
  private buildHeadGroup(headLength: number): THREE.Group {
    const g = new THREE.Group()
    const cranium = buildAnatomicalLoft(
      headLength * 1.04,
      [
        { t: 0.0, rx: 0.022, rzFront: 0.032, rzBack: 0.018, offsetZ: 0.026, power: 0.9 },
        { t: 0.12, rx: 0.046, rzFront: 0.068, rzBack: 0.036, offsetZ: 0.022, power: 0.88 },
        { t: 0.28, rx: 0.062, rzFront: 0.078, rzBack: 0.056, offsetZ: 0.014, power: 0.88 },
        { t: 0.46, rx: 0.072, rzFront: 0.084, rzBack: 0.084, offsetZ: 0.008, power: 0.9 },
        { t: 0.62, rx: 0.077, rzFront: 0.09, rzBack: 0.097, offsetZ: 0.002, power: 0.92 },
        { t: 0.8, rx: 0.074, rzFront: 0.082, rzBack: 0.094, offsetZ: -0.004, power: 0.95 },
        { t: 0.94, rx: 0.052, rzFront: 0.058, rzBack: 0.064, offsetZ: -0.006, power: 0.98 },
        { t: 1.0, rx: 0.024, rzFront: 0.026, rzBack: 0.028, offsetZ: -0.006, power: 1.0 },
      ],
      36,
      (t, _theta, ct, st) => {
        let dx = 0
        let dz = 0
        if (st > 0.15) {
          // Supraorbital brow ridge
          const brow = gaussian(t, 0.59, 0.055) * gaussian(ct, 0, 0.62) * 0.008
          // Sleek recessed minimalist orbital eye planes (catches crisp studio shadow under brow!)
          const eyeBand = gaussian(t, 0.49, 0.055)
          const orbits =
            (gaussian(ct, 0.34, 0.22) + gaussian(ct, -0.34, 0.22)) * 0.01
          // Sculpted nasal bridge ridge
          const noseBridge =
            gaussian(ct, 0, 0.13) * gaussian(t, 0.41, 0.11) * 0.014
          // Chiseled zygomatic cheekbones
          const cheeks =
            gaussian(t, 0.38, 0.075) *
            (gaussian(ct, 0.62, 0.22) + gaussian(ct, -0.62, 0.22)) *
            0.007
          // Subtle jaw angularity & chin tip
          const chin = gaussian(t, 0.08, 0.07) * gaussian(ct, 0, 0.24) * 0.007
          dz += (brow - orbits * eyeBand + noseBridge + cheeks + chin) * st
        }
        // Subtle chiseled jaw corner (gonion)
        const jawCorner = gaussian(t, 0.23, 0.07)
        if (Math.abs(ct) > 0.72 && st > -0.25) {
          dx += Math.sign(ct) * jawCorner * 0.005
        }
        return { dx, dz }
      },
    )
    const head = new THREE.Mesh(cranium, this.bodyMat)
    head.position.y = headLength * 0.41
    g.add(head)

    // Minimalist sculpted ear planes
    const earGeom = new THREE.SphereGeometry(0.016, 12, 10)
    earGeom.scale(0.36, 1.55, 0.85)
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeom, this.bodyMat)
      ear.position.set(side * 0.075, headLength * 0.4, -0.004)
      ear.rotation.z = -side * 0.12
      g.add(ear)
    }

    // Subtle brushed-bronze sculptural neck base ring right under skull
    const skullRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.0032, 8, 24),
      this.bezelMat,
    )
    skullRing.rotation.x = Math.PI / 2
    skullRing.position.set(0, -0.004, -0.004)
    g.add(skullRing)

    return g
  }

  /**
   * Sculpted upper arm integrating a sleek teardrop deltoid shoulder cap (wrapping smoothly over the
   * recessed shoulder gimbal!), biceps peak (+Z) and triceps horseshoe (-Z).
   */
  private buildUpperArmGroup(upperArmLength: number, sign: 1 | -1): THREE.Group {
    const g = new THREE.Group()
    const geom = buildAnatomicalLoft(
      upperArmLength * 0.94,
      [
        { t: 0.0, rx: 0.046, rzFront: 0.047, rzBack: 0.048, power: 0.94 },
        { t: 0.16, rx: 0.059, rzFront: 0.058, rzBack: 0.058, offsetX: sign * 0.004, power: 0.92 },
        { t: 0.36, rx: 0.052, rzFront: 0.056, rzBack: 0.056, power: 0.94 },
        { t: 0.62, rx: 0.047, rzFront: 0.056, rzBack: 0.052, power: 0.94 },
        { t: 0.86, rx: 0.04, rzFront: 0.041, rzBack: 0.042, power: 0.95 },
        { t: 1.0, rx: 0.033, rzFront: 0.032, rzBack: 0.032, power: 0.96 },
      ],
      26,
      (t, _theta, ct, st) => {
        let dx = 0
        let dz = 0
        // Lateral teardrop deltoid cap flare enveloping upper shoulder!
        const delt = gaussian(t, 0.14, 0.14)
        if (ct * sign > 0.15) {
          dx += sign * delt * 0.008 * Math.abs(ct)
        }
        // Anterior biceps belly (+Z)
        if (st > 0.2) {
          dz += gaussian(t, 0.56, 0.18) * 0.007 * st
        }
        // Posterior triceps horseshoe (-Z)
        if (st < -0.2) {
          dz -= gaussian(t, 0.44, 0.19) * 0.007 * Math.abs(st)
        }
        return { dx, dz }
      },
    )
    const arm = new THREE.Mesh(geom, this.bodyMat)
    arm.position.y = -upperArmLength * 0.032
    g.add(arm)
    return g
  }

  /**
   * Sculpted forearm: muscular brachioradialis crest near elbow tapering to a flat anatomical wrist!
   */
  private buildForeArmGeometry(foreArmLength: number): THREE.BufferGeometry {
    return buildAnatomicalLoft(
      foreArmLength * 0.92,
      [
        { t: 0.0, rx: 0.035, rzFront: 0.036, rzBack: 0.035, power: 0.94 },
        { t: 0.24, rx: 0.046, rzFront: 0.045, rzBack: 0.044, power: 0.9 },
        { t: 0.56, rx: 0.038, rzFront: 0.035, rzBack: 0.034, power: 0.92 },
        { t: 0.85, rx: 0.031, rzFront: 0.025, rzBack: 0.024, power: 0.9 },
        { t: 1.0, rx: 0.028, rzFront: 0.021, rzBack: 0.02, power: 0.9 },
      ],
      24,
      (t, _theta, _ct, st) => {
        const crest = gaussian(t, 0.26, 0.16) * 0.004 * Math.max(0, -st)
        return { dx: 0, dz: -crest }
      },
    )
  }

  /**
   * Sculpted athletic hand (ZERO BoxGeometry!): contoured trapezoidal palm + arched metacarpals +
   * 5 tapered, naturally curved 2-segment fingers & angled opposable thumb.
   */
  private buildHandGroup(sign: 1 | -1): THREE.Group {
    const g = new THREE.Group()
    // Sculpted palm (+Y fingers forward, +Z back of hand UP)
    const palmGeom = buildAnatomicalLoft(
      0.088,
      [
        { t: 0.0, rx: 0.031, rzFront: 0.013, rzBack: 0.014, power: 0.88 },
        { t: 0.35, rx: 0.041, rzFront: 0.015, rzBack: 0.016, power: 0.84 },
        { t: 0.78, rx: 0.045, rzFront: 0.014, rzBack: 0.013, power: 0.84 },
        { t: 1.0, rx: 0.042, rzFront: 0.011, rzBack: 0.01, power: 0.86 },
      ],
      20,
      (t, _theta, ct, st) => {
        // Thenar muscle pad on thumb side of palm (-Z palmar face)
        if (st < -0.2 && ct * sign < -0.1) {
          return { dx: 0, dz: -gaussian(t, 0.32, 0.24) * 0.007 * Math.abs(st) }
        }
        return { dx: 0, dz: 0 }
      },
    )
    const palm = new THREE.Mesh(palmGeom, this.bodyMat)
    palm.position.set(0, 0.004, 0)
    g.add(palm)

    // 4 tapered 2-segment anatomical fingers with subtle knuckle relief & natural slight curl
    const fingerSpecs = [
      { x: -0.031 * sign, len: 0.072, r: 0.0074, splay: 0.07 },
      { x: -0.01 * sign, len: 0.082, r: 0.0078, splay: 0.02 },
      { x: 0.012 * sign, len: 0.075, r: 0.0073, splay: -0.03 },
      { x: 0.032 * sign, len: 0.058, r: 0.0064, splay: -0.09 },
    ]
    for (const f of fingerSpecs) {
      const fGroup = new THREE.Group()
      fGroup.position.set(f.x, 0.044, 0)
      fGroup.rotation.z = f.splay * sign

      const proxLen = f.len * 0.56
      const distLen = f.len * 0.44

      const proxGeom = buildAnatomicalLoft(
        proxLen,
        [
          { t: 0.0, rx: f.r * 1.05, rzFront: f.r, rzBack: f.r },
          { t: 0.6, rx: f.r * 0.94, rzFront: f.r * 0.9, rzBack: f.r * 0.9 },
          { t: 1.0, rx: f.r * 0.86, rzFront: f.r * 0.82, rzBack: f.r * 0.82 },
        ],
        12,
      )
      const prox = new THREE.Mesh(proxGeom, this.bodyMat)
      prox.position.y = proxLen * 0.5
      fGroup.add(prox)

      const distGeom = buildAnatomicalLoft(
        distLen,
        [
          { t: 0.0, rx: f.r * 0.85, rzFront: f.r * 0.8, rzBack: f.r * 0.8 },
          { t: 0.65, rx: f.r * 0.74, rzFront: f.r * 0.68, rzBack: f.r * 0.68 },
          { t: 1.0, rx: f.r * 0.48, rzFront: f.r * 0.44, rzBack: f.r * 0.44 },
        ],
        12,
      )
      const dist = new THREE.Mesh(distGeom, this.bodyMat)
      dist.position.set(0, proxLen + distLen * 0.46, -0.002)
      dist.rotation.x = 0.09
      fGroup.add(dist)

      g.add(fGroup)
    }

    // Opposable sculpted thumb
    const thumbGeom = buildAnatomicalLoft(
      0.056,
      [
        { t: 0.0, rx: 0.011, rzFront: 0.01, rzBack: 0.01 },
        { t: 0.55, rx: 0.009, rzFront: 0.0085, rzBack: 0.0085 },
        { t: 1.0, rx: 0.006, rzFront: 0.0055, rzBack: 0.0055 },
      ],
      12,
    )
    const thumb = new THREE.Mesh(thumbGeom, this.bodyMat)
    thumb.position.set(-0.046 * sign, 0.014, -0.003)
    thumb.rotation.z = 0.52 * sign
    g.add(thumb)

    return g
  }

  /**
   * Tailored woven charcoal ORIGO compression short sleeve + sculpted quadriceps
   * (vastus lateralis sweep, rectus femoris anterior ridge & vastus medialis teardrop!).
   */
  private buildThighWithShortsGroup(
    thighLength: number,
    sign: 1 | -1,
  ): THREE.Group {
    const g = new THREE.Group()
    const shortsLen = thighLength * 0.49
    const lowerLen = thighLength * 0.47

    // Upper thigh: woven compression shorts sleeve hugging athletic quads & hamstrings
    const sleeveGeom = buildAnatomicalLoft(
      shortsLen,
      [
        { t: 0.0, rx: 0.09, rzFront: 0.096, rzBack: 0.1, power: 0.94 },
        { t: 0.42, rx: 0.088, rzFront: 0.094, rzBack: 0.096, power: 0.94 },
        { t: 0.9, rx: 0.079, rzFront: 0.083, rzBack: 0.083, power: 0.95 },
        { t: 1.0, rx: 0.076, rzFront: 0.08, rzBack: 0.08, power: 0.96 },
      ],
      28,
    )
    const sleeve = new THREE.Mesh(sleeveGeom, this.shortsMat)
    sleeve.position.y = -thighLength * 0.5 + shortsLen * 0.5
    g.add(sleeve)

    // Sleek tailored compression cuff edge (clean & subtle, not bulky!)
    const hem = new THREE.Mesh(
      buildAnatomicalLoft(
        0.014,
        [
          { t: 0.0, rx: 0.078, rzFront: 0.082, rzBack: 0.082 },
          { t: 1.0, rx: 0.076, rzFront: 0.08, rzBack: 0.08 },
        ],
        28,
      ),
      this.waistbandMat,
    )
    hem.position.y = -thighLength * 0.5 + shortsLen
    g.add(hem)

    // Lower thigh: sculpted quadriceps sweep & hamstring taper flowing cleanly into patella knee!
    const lowerGeom = buildAnatomicalLoft(
      lowerLen,
      [
        { t: 0.0, rx: 0.074, rzFront: 0.078, rzBack: 0.076, power: 0.94 },
        { t: 0.35, rx: 0.07, rzFront: 0.076, rzBack: 0.068, power: 0.92 },
        { t: 0.72, rx: 0.059, rzFront: 0.064, rzBack: 0.056, power: 0.92 },
        { t: 0.92, rx: 0.05, rzFront: 0.051, rzBack: 0.048, power: 0.94 },
        { t: 1.0, rx: 0.044, rzFront: 0.044, rzBack: 0.042, power: 0.96 },
      ],
      28,
      (t, _theta, ct, st) => {
        let dx = 0
        let dz = 0
        // Anterior rectus femoris ridge
        if (st > 0.25) {
          dz += gaussian(t, 0.38, 0.28) * gaussian(ct, 0, 0.45) * 0.008 * st
        }
        // Lateral vastus lateralis sweep
        if (ct * sign > 0.2) {
          dx += sign * gaussian(t, 0.3, 0.28) * 0.006 * Math.abs(ct)
        }
        // Teardrop vastus medialis right above inner knee!
        if (ct * sign < -0.15 && st > 0.05) {
          const vmo = gaussian(t, 0.74, 0.16)
          dz += vmo * 0.006 * st
          dx -= sign * vmo * 0.005 * Math.abs(ct)
        }
        return { dx, dz }
      },
    )
    const lower = new THREE.Mesh(lowerGeom, this.bodyMat)
    lower.position.y = -thighLength * 0.5 + shortsLen + lowerLen * 0.48
    g.add(lower)

    return g
  }

  /**
   * Sculpted athletic lower leg: crisp tibial shin crest (+Z), sculpted twin-headed gastrocnemius
   * calf flare (-Z), slender Achilles tendon & subtle medial/lateral ankle malleoli!
   */
  private buildShinGeometry(
    shinLength: number,
    sign: 1 | -1,
  ): THREE.BufferGeometry {
    return buildAnatomicalLoft(
      shinLength * 0.93,
      [
        { t: 0.0, rx: 0.045, rzFront: 0.047, rzBack: 0.046, power: 0.94 },
        { t: 0.14, rx: 0.05, rzFront: 0.05, rzBack: 0.058, offsetZ: -0.003, power: 0.92 },
        { t: 0.3, rx: 0.057, rzFront: 0.048, rzBack: 0.072, offsetZ: -0.006, power: 0.9 },
        { t: 0.56, rx: 0.044, rzFront: 0.042, rzBack: 0.052, offsetZ: -0.004, power: 0.92 },
        { t: 0.84, rx: 0.032, rzFront: 0.034, rzBack: 0.038, offsetZ: -0.002, power: 0.94 },
        { t: 1.0, rx: 0.034, rzFront: 0.033, rzBack: 0.034, power: 0.92 },
      ],
      28,
      (t, _theta, ct, st) => {
        let dx = 0
        let dz = 0
        // Sharp anterior tibial shin bone crest (+Z)
        if (st > 0.45) {
          dz += gaussian(ct, 0, 0.25) * gaussian(t, 0.45, 0.38) * 0.005 * st
        }
        // Sculpted twin-headed gastrocnemius calf belly (-Z) with subtle midline diamond
        if (st < -0.2) {
          const calfEnv = gaussian(t, 0.29, 0.16)
          const medHead = gaussian(ct, -0.36 * sign, 0.3) * 0.01
          const latHead = gaussian(ct, 0.38 * sign, 0.3) * 0.008
          const cleft = gaussian(ct, 0, 0.14) * 0.005
          dz -= (medHead + latHead - cleft) * calfEnv * Math.abs(st)

          // Crisp narrow Achilles tendon taper down toward heel
          const achilles = gaussian(t, 0.78, 0.16) * gaussian(ct, 0, 0.26)
          dz -= achilles * 0.006 * Math.abs(st)
        }
        // Subtle medial & lateral ankle malleoli flare right at bottom
        if (t > 0.88 && Math.abs(ct) > 0.75) {
          dx += Math.sign(ct) * gaussian(t, 0.96, 0.06) * 0.0045
        }
        return { dx, dz }
      },
    )
  }

  /**
   * Sculpted barefoot mid-foot & calcaneus heel with high medial arch & dorsal instep slope.
   */
  private buildFootGroup(
    ankleToBallLength: number,
    sign: 1 | -1,
  ): THREE.Group {
    const g = new THREE.Group()
    const footGeom = buildAnatomicalLoft(
      ankleToBallLength * 1.18,
      [
        { t: 0.0, rx: 0.033, rzFront: 0.031, rzBack: 0.034, offsetZ: -0.003, power: 0.9 },
        { t: 0.22, rx: 0.036, rzFront: 0.038, rzBack: 0.028, offsetZ: 0.002, power: 0.88 },
        { t: 0.58, rx: 0.04, rzFront: 0.03, rzBack: 0.02, offsetZ: -0.002, power: 0.86 },
        { t: 0.88, rx: 0.046, rzFront: 0.021, rzBack: 0.017, offsetZ: -0.004, power: 0.84 },
        { t: 1.0, rx: 0.046, rzFront: 0.018, rzBack: 0.016, offsetZ: -0.005, power: 0.84 },
      ],
      22,
      (t, _theta, ct, st) => {
        // Subtle medial arch lift under inner foot (-Z sole)
        if (st < -0.25 && ct * sign > 0.15) {
          const arch = gaussian(t, 0.48, 0.22) * 0.008 * Math.abs(st)
          return { dx: 0, dz: arch }
        }
        return { dx: 0, dz: 0 }
      },
    )
    const mesh = new THREE.Mesh(footGeom, this.bodyMat)
    g.add(mesh)
    return g
  }

  /**
   * Sculpted anatomical forefoot + 5 graduated toes (distinct medial hallux/big toe!).
   */
  private buildToeGroup(ballToToeLength: number, sign: 1 | -1): THREE.Group {
    const g = new THREE.Group()
    // Base metatarsal bridge pad
    const padGeom = buildAnatomicalLoft(
      ballToToeLength * 0.48,
      [
        { t: 0.0, rx: 0.045, rzFront: 0.016, rzBack: 0.014, power: 0.85 },
        { t: 1.0, rx: 0.044, rzFront: 0.013, rzBack: 0.012, power: 0.85 },
      ],
      16,
    )
    const pad = new THREE.Mesh(padGeom, this.bodyMat)
    pad.position.set(0, -ballToToeLength * 0.26, -0.002)
    g.add(pad)

    // 5 distinct sculpted toes (Note: in toeQuat, +X*sign is medial big toe!)
    const toeSpecs = [
      { x: 0.031 * sign, len: ballToToeLength * 0.62, rx: 0.0115, rz: 0.0095 },
      { x: 0.012 * sign, len: ballToToeLength * 0.58, rx: 0.0078, rz: 0.008 },
      { x: -0.004 * sign, len: ballToToeLength * 0.5, rx: 0.0072, rz: 0.0075 },
      { x: -0.019 * sign, len: ballToToeLength * 0.42, rx: 0.0066, rz: 0.007 },
      { x: -0.033 * sign, len: ballToToeLength * 0.34, rx: 0.0062, rz: 0.0065 },
    ]
    for (const toe of toeSpecs) {
      const tg = buildAnatomicalLoft(
        toe.len,
        [
          { t: 0.0, rx: toe.rx, rzFront: toe.rz, rzBack: toe.rz * 0.9 },
          { t: 0.65, rx: toe.rx * 0.92, rzFront: toe.rz * 0.86, rzBack: toe.rz * 0.8 },
          { t: 1.0, rx: toe.rx * 0.52, rzFront: toe.rz * 0.48, rzBack: toe.rz * 0.48 },
        ],
        10,
      )
      const tm = new THREE.Mesh(tg, this.bodyMat)
      tm.position.set(toe.x, -ballToToeLength * 0.04 + toe.len * 0.44, -0.003)
      g.add(tm)
    }

    return g
  }

  private updateContactShadow(
    decal: THREE.Mesh,
    worldPos: Vec3,
    refHeight: number,
  ): void {
    const heightAboveMat = Math.max(0, worldPos.y - refHeight)
    const proximity = Math.max(0, 1 - heightAboveMat / 0.16)
    const mat = decal.material as THREE.MeshBasicMaterial
    mat.opacity = proximity * proximity * 0.72
    const spread = 1.0 + (1 - proximity) * 0.38
    decal.scale.set(spread, spread, 1)
    decal.position.set(worldPos.x, MAT_SURFACE_Y + 0.0014, worldPos.z)
  }

  /**
   * Updates all sculpted anatomical shells, recessed joints, 11 vertebrae, continuous waist loft,
   * and grounded contact-AO shadows from a pure SolvedSkeleton3D pose (60 fps, zero allocations).
   */
  applyPose(solved: SolvedSkeleton3D): void {
    applyTransform(this.pelvisMesh, solved.pelvis)
    applyTransform(this.ribcageMesh, solved.ribcage)
    applyTransform(this.neckMesh, solved.neck)
    applyTransform(this.headMesh, solved.head)

    applyTransform(this.leftShoulderJoint, solved.leftShoulder)
    applyTransform(this.rightShoulderJoint, solved.rightShoulder)
    applyTransform(this.leftUpperArmMesh, solved.leftUpperArm)
    applyTransform(this.rightUpperArmMesh, solved.rightUpperArm)
    applyTransform(this.leftElbowJoint, solved.leftElbow)
    applyTransform(this.rightElbowJoint, solved.rightElbow)
    applyTransform(this.leftForeArmMesh, solved.leftForeArm)
    applyTransform(this.rightForeArmMesh, solved.rightForeArm)
    applyTransform(this.leftWristJoint, solved.leftWrist)
    applyTransform(this.rightWristJoint, solved.rightWrist)
    applyTransform(this.leftHandGroup, solved.leftHand)
    applyTransform(this.rightHandGroup, solved.rightHand)

    applyTransform(this.leftThighGroup, solved.leftThigh)
    applyTransform(this.rightThighGroup, solved.rightThigh)
    applyTransform(this.leftKneeJoint, solved.leftKnee)
    applyTransform(this.rightKneeJoint, solved.rightKnee)
    applyTransform(this.leftShinMesh, solved.leftShin)
    applyTransform(this.rightShinMesh, solved.rightShin)
    applyTransform(this.leftAnkleJoint, solved.leftAnkle)
    applyTransform(this.rightAnkleJoint, solved.rightAnkle)
    applyTransform(this.leftFootGroup, solved.leftFoot)
    applyTransform(this.rightFootGroup, solved.rightFoot)
    applyTransform(this.leftToeGroup, solved.leftToe)
    applyTransform(this.rightToeGroup, solved.rightToe)

    // Update 11 CNC-machined articulated vertebrae
    for (let i = 0; i < this.vertebraeUnits.length; i += 1) {
      const v = solved.vertebrae[i]
      const unit = this.vertebraeUnits[i]
      if (!v) continue
      applyPosQuat(unit, v.pos, v.quat)

      const body = unit.children[0]
      const wings = unit.children[1]
      const crest = unit.children[2]
      const disc = unit.children[3]

      body.scale.set(v.radiusX * 0.94, v.radiusY * 0.96, v.radiusZ * 0.92)
      wings.scale.set(v.radiusX * 0.96, v.radiusY * 0.85, v.radiusZ * 0.8)
      wings.position.set(0, 0, -v.radiusZ * 0.28)
      crest.scale.set(v.radiusX * 0.9, v.radiusY * 0.95, v.radiusZ * 0.72)
      crest.position.set(0, -v.radiusY * 0.08, -v.radiusZ * 0.78)

      disc.visible = v.hasDisc
      if (v.hasDisc) {
        disc.scale.set(v.radiusX * 0.98, v.radiusZ * 0.98, v.radiusY * 0.96)
        disc.position.set(0, v.radiusY * 0.95, 0)
      }
    }

    // Update continuous 17-ring sculpted organic waist loft (abdominal linea alba + dorsal spinal channel!)
    const posAttr = this.waistGeom.attributes.position as THREE.BufferAttribute
    const rings = solved.waistRings
    const radSegs = this.waistRadial
    for (let r = 0; r < rings.length; r += 1) {
      const ring = rings[r]
      const tRing = r / Math.max(1, rings.length - 1)
      for (let c = 0; c <= radSegs; c += 1) {
        const theta = (c / radSegs) * Math.PI * 2
        const ct = Math.cos(theta)
        const st = Math.sin(theta)

        const upperBlend = 1.0 + Math.max(0, tRing - 0.4) * 0.16
        let lx = ring.halfWidth * upperBlend * ct
        let lz =
          st >= 0
            ? ring.frontDepth * (1.0 + Math.max(0, tRing - 0.35) * 0.14) * st
            : ring.backDepth * st

        // Deep dorsal spinal channel flanked by sculpted paraspinal erector ridges
        if (st < 0) {
          const groove = gaussian(ct, 0, 0.24) * 0.022
          const erectors =
            (gaussian(ct, 0.36, 0.22) + gaussian(ct, -0.36, 0.22)) * 0.008
          lz += (groove - erectors) * Math.abs(st)
        }

        // Sculpted anterior rectus abdominis contour & oblique taper
        if (st > 0.2) {
          const lineaAlba = gaussian(ct, 0, 0.1) * 0.004
          const rectus =
            (gaussian(ct, 0.28, 0.18) + gaussian(ct, -0.28, 0.18)) * 0.0065
          lz += (rectus - lineaAlba) * st * Math.sin(tRing * Math.PI)
        }
        // Subtle oblique contour on lateral flanks
        if (Math.abs(ct) > 0.82) {
          lx += Math.sign(ct) * 0.003 * Math.sin(tRing * Math.PI)
        }

        const vx = ring.pos.x + ring.right.x * lx + ring.forward.x * lz
        const vy = ring.pos.y + ring.right.y * lx + ring.forward.y * lz
        const vz = ring.pos.z + ring.right.z * lx + ring.forward.z * lz
        posAttr.setXYZ(r * (radSegs + 1) + c, vx, vy, vz)
      }
    }
    posAttr.needsUpdate = true
    this.waistGeom.computeVertexNormals()

    // Update soft grounded contact-AO shadow pools beneath hands & feet
    this.updateContactShadow(
      this.contactShadows.lh,
      solved.leftHand.pos,
      MAT_SURFACE_Y + 0.026,
    )
    this.updateContactShadow(
      this.contactShadows.rh,
      solved.rightHand.pos,
      MAT_SURFACE_Y + 0.026,
    )
    this.updateContactShadow(
      this.contactShadows.lf,
      solved.leftFoot.pos,
      MAT_SURFACE_Y + 0.052,
    )
    this.updateContactShadow(
      this.contactShadows.rf,
      solved.rightFoot.pos,
      MAT_SURFACE_Y + 0.052,
    )
  }

  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>()
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        geometries.add(obj.geometry)
      }
    })
    for (const g of geometries) g.dispose()
    for (const t of this.textures) t.dispose()
    for (const m of this.contactMaterials) m.dispose()
    this.bodyMat.dispose()
    this.waistMat.dispose()
    this.jointMat.dispose()
    this.bezelMat.dispose()
    this.shortsMat.dispose()
    this.waistbandMat.dispose()
    this.discMat.dispose()
  }
}
