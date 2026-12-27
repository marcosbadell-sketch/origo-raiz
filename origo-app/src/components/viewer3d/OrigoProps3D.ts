import * as THREE from 'three'
import {
  MAT_SURFACE_Y,
  type Equipment3DId,
} from '../../engine/biomechanics3d/types'

function seededRandom(seedStart: number): () => number {
  let seed = seedStart
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/**
 * Generates an architectural dark micro-cement floor color + roughness texture
 * with a subtle studio spotlight falloff centered on the training area.
 */
function createArchitecturalFloorTextures(): {
  map: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
} {
  const size = 512
  const colCanvas = document.createElement('canvas')
  colCanvas.width = size
  colCanvas.height = size
  const cCtx = colCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')

  if (cCtx && rCtx) {
    // Base radial studio light pool fading smoothly into rich dark obsidian edges
    const grad = cCtx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.5,
    )
    grad.addColorStop(0.0, '#17191f')
    grad.addColorStop(0.32, '#101217')
    grad.addColorStop(0.68, '#0b0c10')
    grad.addColorStop(1.0, '#08090c')
    cCtx.fillStyle = grad
    cCtx.fillRect(0, 0, size, size)

    const cImg = cCtx.getImageData(0, 0, size, size)
    const rImg = rCtx.createImageData(size, size)
    const rand = seededRandom(5103)

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4
        const cloud =
          Math.sin(x * 0.036 + y * 0.024) * 4.5 +
          Math.cos(x * 0.021 - y * 0.041) * 4.0
        const micro = (rand() - 0.5) * 6
        cImg.data[idx] = Math.max(0, Math.min(255, cImg.data[idx] + cloud * 0.4 + micro * 0.5))
        cImg.data[idx + 1] = Math.max(0, Math.min(255, cImg.data[idx + 1] + cloud * 0.4 + micro * 0.5))
        cImg.data[idx + 2] = Math.max(0, Math.min(255, cImg.data[idx + 2] + cloud * 0.45 + micro * 0.5))

        // Satin troweled micro-cement roughness variation (gives soft studio floor reflection!)
        const rv = Math.max(
          115,
          Math.min(218, Math.round(166 + cloud * 4.2 + micro * 2.2)),
        )
        rImg.data[idx] = rv
        rImg.data[idx + 1] = rv
        rImg.data[idx + 2] = rv
        rImg.data[idx + 3] = 255
      }
    }
    cCtx.putImageData(cImg, 0, 0)
    rCtx.putImageData(rImg, 0, 0)
  }

  const map = new THREE.CanvasTexture(colCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  return { map, roughnessMap }
}

/**
 * Generates an embossed high-density technical tatami mat texture with subtle pebble grip
 * and ultra-clean minimal alignment hairline marks.
 */
function createTatamiMatTextures(): {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
} {
  const size = 512
  const colCanvas = document.createElement('canvas')
  colCanvas.width = size
  colCanvas.height = size
  const cCtx = colCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#1d2027'
    cCtx.fillRect(0, 0, size, size)

    const cImg = cCtx.getImageData(0, 0, size, size)
    const bImg = bCtx.createImageData(size, size)
    const rand = seededRandom(8317)

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4
        // Fine technical rubber micro-pebble embossing
        const pebble =
          Math.sin(x * 0.78) * Math.sin(y * 0.78) * 18 + (rand() - 0.5) * 14
        const cDelta = pebble * 0.16
        cImg.data[idx] = Math.max(0, Math.min(255, Math.round(29 + cDelta)))
        cImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(32 + cDelta)))
        cImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(39 + cDelta)))

        const bVal = Math.max(0, Math.min(255, Math.round(128 + pebble)))
        bImg.data[idx] = bVal
        bImg.data[idx + 1] = bVal
        bImg.data[idx + 2] = bVal
        bImg.data[idx + 3] = 255
      }
    }
    cCtx.putImageData(cImg, 0, 0)
    bCtx.putImageData(bImg, 0, 0)

    // Minimal architectural center alignment marks & subtle perimeter inset line
    cCtx.strokeStyle = 'rgba(208, 128, 68, 0.22)'
    cCtx.lineWidth = 2
    cCtx.strokeRect(18, 18, size - 36, size - 36)

    cCtx.strokeStyle = 'rgba(220, 212, 200, 0.10)'
    cCtx.lineWidth = 1.5
    cCtx.beginPath()
    cCtx.moveTo(size * 0.5, 42)
    cCtx.lineTo(size * 0.5, size - 42)
    cCtx.moveTo(42, size * 0.5)
    cCtx.lineTo(size - 42, size * 0.5)
    cCtx.stroke()
  }

  const map = new THREE.CanvasTexture(colCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  return { map, bumpMap }
}

/**
 * Builds a sleek rounded-corner beveled tatami slab geometry whose top lies strictly at y = MAT_SURFACE_Y.
 */
function buildBeveledMatGeometry(
  width: number,
  depth: number,
  thickness: number,
): THREE.BufferGeometry {
  const hw = width * 0.5
  const hd = depth * 0.5
  const r = 0.055
  const shape = new THREE.Shape()
  shape.moveTo(-hw + r, -hd)
  shape.lineTo(hw - r, -hd)
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r)
  shape.lineTo(hw, hd - r)
  shape.quadraticCurveTo(hw, hd, hw - r, hd)
  shape.lineTo(-hw + r, hd)
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r)
  shape.lineTo(-hw, -hd + r)
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd)

  const bevel = 0.004
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, thickness - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  })
  // Rotate so extrusion lies horizontally with bottom at y=0 and top at y=thickness
  geom.rotateX(Math.PI / 2)
  geom.computeBoundingBox()
  if (geom.boundingBox) {
    const dy = thickness - geom.boundingBox.max.y
    geom.translate(0, dy, 0)
  }
  // Normalize UVs cleanly onto [0, 1] across width x depth so the tatami border aligns accurately
  const pos = geom.attributes.position
  const uvs = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i)
    const pz = pos.getZ(i)
    uvs[i * 2] = (px + hw) / width
    uvs[i * 2 + 1] = (pz + hd) / depth
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geom.computeVertexNormals()
  return geom
}

export interface OrigoStudioEnvironment {
  readonly group: THREE.Group
  readonly dispose: () => void
}

/**
 * Builds the upgraded cinematic architectural dark ORIGO studio:
 * - Troweled dark micro-cement floor with soft studio spotlight pool & subtle specular sheen
 * - Minimal recessed bronze-grey floor calibration ticks (replacing crude CAD GridHelper)
 * - Rounded beveled embossed technical tatami mat (top strictly at MAT_SURFACE_Y)
 * - Modular brushed-steel / ash-wood equipment props
 */
export function createOrigoStudioEnvironment(
  equipment: readonly Equipment3DId[],
): OrigoStudioEnvironment {
  const group = new THREE.Group()
  const textures: THREE.Texture[] = []
  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []

  // 1. Architectural micro-cement floor with radial studio light pool
  const { map: floorMap, roughnessMap: floorRough } =
    createArchitecturalFloorTextures()
  textures.push(floorMap, floorRough)
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorMap,
    roughnessMap: floorRough,
    roughness: 0.86,
    metalness: 0.04,
  })
  const floorGeom = new THREE.CircleGeometry(9.5, 64)
  materials.push(floorMat)
  geometries.push(floorGeom)
  const floor = new THREE.Mesh(floorGeom, floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  group.add(floor)

  // Subtle architectural circular halo ring around the training zone (clean gallery floor cue)
  const ringGeom = new THREE.RingGeometry(1.78, 1.795, 72)
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#252933',
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  })
  geometries.push(ringGeom)
  materials.push(ringMat)
  const haloRing = new THREE.Mesh(ringGeom, ringMat)
  haloRing.rotation.x = -Math.PI / 2
  haloRing.position.y = 0.001
  group.add(haloRing)

  // 2. Rounded beveled charcoal technical ORIGO training mat (top strictly = MAT_SURFACE_Y)
  if (equipment.includes('training_mat') || equipment.length === 0) {
    const { map: matMap, bumpMap: matBump } = createTatamiMatTextures()
    textures.push(matMap, matBump)
    const matMat = new THREE.MeshPhysicalMaterial({
      map: matMap,
      bumpMap: matBump,
      bumpScale: 0.0022,
      roughness: 0.86,
      metalness: 0.02,
      sheen: 0.14,
      sheenColor: new THREE.Color('#353a46'),
    })
    const matGeom = buildBeveledMatGeometry(1.58, 2.28, MAT_SURFACE_Y)
    materials.push(matMat)
    geometries.push(matGeom)
    const matMesh = new THREE.Mesh(matGeom, matMat)
    matMesh.receiveShadow = true
    matMesh.castShadow = true
    group.add(matMesh)

    // Subtle grounded shadow lip right beneath the beveled edge of the mat
    const underMat = new THREE.MeshBasicMaterial({
      color: '#040507',
      transparent: true,
      opacity: 0.55,
    })
    const underGeom = new THREE.PlaneGeometry(1.64, 2.34)
    materials.push(underMat)
    geometries.push(underGeom)
    const underShadow = new THREE.Mesh(underGeom, underMat)
    underShadow.rotation.x = -Math.PI / 2
    underShadow.position.y = 0.0005
    group.add(underShadow)
  }

  // 3. Modular equipment props (turned ash wood + brushed gunmetal steel)
  if (equipment.includes('parallettes')) {
    const woodMat = new THREE.MeshPhysicalMaterial({
      color: '#9c7853',
      roughness: 0.52,
      clearcoat: 0.18,
      clearcoatRoughness: 0.45,
    })
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: '#1f2229',
      roughness: 0.34,
      metalness: 0.78,
    })
    materials.push(woodMat, steelMat)
    const barG = new THREE.CylinderGeometry(0.02, 0.02, 0.42, 20)
    barG.rotateX(Math.PI / 2)
    const legG = new THREE.BoxGeometry(0.14, 0.12, 0.028)
    geometries.push(barG, legG)

    for (const side of [-1, 1]) {
      const p = new THREE.Group()
      p.position.set(side * 0.24, MAT_SURFACE_Y, 0.45)
      const bar = new THREE.Mesh(barG, woodMat)
      bar.position.y = 0.12
      bar.castShadow = true
      bar.receiveShadow = true
      p.add(bar)
      for (const lz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(legG, steelMat)
        leg.position.set(0, 0.06, lz)
        leg.castShadow = true
        leg.receiveShadow = true
        p.add(leg)
      }
      group.add(p)
    }
  }

  if (equipment.includes('pullup_bar')) {
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: '#282c34',
      roughness: 0.32,
      metalness: 0.82,
    })
    materials.push(steelMat)
    const barG = new THREE.CylinderGeometry(0.018, 0.018, 1.4, 20)
    barG.rotateZ(Math.PI / 2)
    const postG = new THREE.CylinderGeometry(0.026, 0.026, 2.35, 18)
    geometries.push(barG, postG)
    const bar = new THREE.Mesh(barG, steelMat)
    bar.position.set(0, 2.28, 0)
    bar.castShadow = true
    group.add(bar)
    for (const sx of [-0.68, 0.68]) {
      const post = new THREE.Mesh(postG, steelMat)
      post.position.set(sx, 1.175, 0)
      post.castShadow = true
      group.add(post)
    }
  }

  return {
    group,
    dispose: () => {
      for (const t of textures) t.dispose()
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
    },
  }
}
