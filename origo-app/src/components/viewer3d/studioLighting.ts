import * as THREE from 'three'

function seededRandom(seedStart: number): () => number {
  let seed = seedStart
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/**
 * Generates a subtle ceramic / matte-sandstone micro-grain bump & roughness texture pair.
 */
export function createCeramicMicroTextures(): {
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
} {
  const size = 256
  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')

  if (bCtx && rCtx) {
    const bImg = bCtx.createImageData(size, size)
    const rImg = rCtx.createImageData(size, size)
    const rand = seededRandom(4219)
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4
        const wave =
          Math.sin(x * 0.098 + y * 0.049) * 5 +
          Math.cos(y * 0.147 - x * 0.049) * 4
        const grain = (rand() - 0.5) * 26
        const bVal = Math.max(0, Math.min(255, Math.round(128 + wave + grain)))
        bImg.data[idx] = bVal
        bImg.data[idx + 1] = bVal
        bImg.data[idx + 2] = bVal
        bImg.data[idx + 3] = 255

        // Roughness centered around ~0.50 (128) with fine satin mineral variation
        const rVal = Math.max(
          92,
          Math.min(168, Math.round(124 + wave * 0.8 + grain * 0.55)),
        )
        rImg.data[idx] = rVal
        rImg.data[idx + 1] = rVal
        rImg.data[idx + 2] = rVal
        rImg.data[idx + 3] = 255
      }
    }
    bCtx.putImageData(bImg, 0, 0)
    rCtx.putImageData(rImg, 0, 0)
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(3, 3)

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(3, 3)

  return { bumpMap, roughnessMap }
}

/**
 * Generates directional brushed titanium-bronze roughness & bump maps for precision joints & vertebrae.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const img = ctx.createImageData(size, size)
    const rand = seededRandom(7711)
    for (let y = 0; y < size; y += 1) {
      const rowStreak = (rand() - 0.5) * 46
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4
        const fine = (rand() - 0.5) * 14
        const val = Math.max(
          42,
          Math.min(135, Math.round(78 + rowStreak + fine)),
        )
        img.data[idx] = val
        img.data[idx + 1] = val
        img.data[idx + 2] = val
        img.data[idx + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

/**
 * Generates a realistic diagonal athletic compression-twill weave bump & roughness map for the ORIGO shorts.
 */
export function createAthleticFabricTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const img = ctx.createImageData(size, size)
    const rand = seededRandom(9923)
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4
        const twill =
          Math.sin(((x + y) / 4) * Math.PI * 2) * 26 +
          Math.sin(((x - y) / 8) * Math.PI * 2) * 12
        const fiber = (rand() - 0.5) * 18
        const val = Math.max(0, Math.min(255, Math.round(128 + twill + fiber)))
        img.data[idx] = val
        img.data[idx + 1] = val
        img.data[idx + 2] = val
        img.data[idx + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(7, 7)
  return tex
}

/**
 * Soft radial contact ambient-occlusion shadow sprite placed beneath grounded hands & feet.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.48,
    )
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.72)')
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.34)')
    grad.addColorStop(0.8, 'rgba(0, 0, 0, 0.08)')
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Builds a custom dark architectural softbox IBL (PMREM) environment instead of generic white RoomEnvironment.
 * Produces rich dramatic shadow roll-off on alabaster muscles and crisp studio strip reflections on bronze joints.
 */
export function createOrigoStudioEnvRT(
  renderer: THREE.WebGLRenderer,
): { envRT: THREE.WebGLRenderTarget; pmrem: THREE.PMREMGenerator } {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color('#07080b')

  const disposables: Array<{ dispose: () => void }> = []
  const addPanel = (
    colorHex: string,
    intensity: number,
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
  ) => {
    const g = new THREE.PlaneGeometry(w, h)
    const col = new THREE.Color(colorHex).multiplyScalar(intensity)
    const m = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(pos[0], pos[1], pos[2])
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2])
    envScene.add(mesh)
    disposables.push(g, m)
  }

  // 1. Primary warm overhead-front studio softbox (velvety sculptural key sheen)
  addPanel('#fff1df', 3.4, 5.2, 3.6, [-2.2, 5.2, 2.8], [0, 0.5, 0])

  // 2. Crisp cool architectural vertical rim strip (carves bright silhouette edge!)
  addPanel('#9dc1eb', 2.8, 2.0, 4.8, [4.6, 2.8, -3.2], [0, 0.6, 0])

  // 3. Secondary opposite cool-neutral vertical strip for balanced metallic reflections
  addPanel('#adc2db', 1.8, 2.0, 4.2, [-4.8, 2.4, -2.6], [0, 0.6, 0])

  // 4. Warm subtle terracotta-copper low bounce panel (brings bronze joints & discs to life!)
  addPanel('#d9884c', 1.25, 4.2, 1.8, [2.6, 0.9, 3.8], [0, 0.4, 0])

  // 5. Soft dark-slate floor bounce plane so underside anatomy never crushes completely
  addPanel('#232732', 0.8, 9.0, 9.0, [0, -2.2, 0], [0, 0, 0])

  const envRT = pmrem.fromScene(envScene, 0.035)
  for (const d of disposables) d.dispose()
  return { envRT, pmrem }
}

export interface OrigoStudioLightingRig {
  readonly dispose: () => void
}

/**
 * Configures renderer tone mapping, dark architectural fog, custom softbox PMREM IBL,
 * and cinematic 3-point key/rim/bounce lighting shared identically between live viewer & visual auditor.
 */
export function setupOrigoStudioLighting(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): OrigoStudioLightingRig {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.outputColorSpace = THREE.SRGBColorSpace

  scene.background = new THREE.Color('#0c0d11')
  scene.fog = new THREE.FogExp2('#0c0d11', 0.095)

  const { envRT, pmrem } = createOrigoStudioEnvRT(renderer)
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.62

  // Restrained architectural hemisphere fill so sculptural muscle relief retains rich shadows
  const hemi = new THREE.HemisphereLight('#a9bcd6', '#171310', 0.34)
  scene.add(hemi)

  // Warm overhead-front key light with crisp high-res 2048x2048 soft shadow map
  const keyLight = new THREE.DirectionalLight('#fff2e2', 2.95)
  keyLight.position.set(-1.75, 3.85, 1.95)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.near = 0.5
  keyLight.shadow.camera.far = 8.5
  keyLight.shadow.camera.left = -1.55
  keyLight.shadow.camera.right = 1.55
  keyLight.shadow.camera.top = 1.55
  keyLight.shadow.camera.bottom = -1.55
  keyLight.shadow.bias = -0.00035
  keyLight.shadow.normalBias = 0.012
  keyLight.shadow.radius = 2.6
  scene.add(keyLight)

  // Cool architectural rim light from rear-right carving clean figure separation against dark backdrop
  const rimLight = new THREE.DirectionalLight('#bfd6f2', 1.85)
  rimLight.position.set(2.35, 2.55, -1.75)
  scene.add(rimLight)

  // Subtle warm low side-fill illuminating shadows & bringing out the 11 terracotta-copper vertebral discs
  const warmFill = new THREE.DirectionalLight('#edd0b2', 0.78)
  warmFill.position.set(-2.5, 1.15, -1.35)
  scene.add(warmFill)

  // Overhead subtle studio spot pool focusing light tightly onto the mat & athlete
  const overheadSpot = new THREE.SpotLight(
    '#fff4e6',
    3.6,
    8.5,
    Math.PI * 0.25,
    0.76,
    1.5,
  )
  overheadSpot.position.set(0.0, 4.4, 0.15)
  overheadSpot.target.position.set(0, 0.2, 0)
  scene.add(overheadSpot, overheadSpot.target)

  return {
    dispose: () => {
      envRT.dispose()
      pmrem.dispose()
    },
  }
}
