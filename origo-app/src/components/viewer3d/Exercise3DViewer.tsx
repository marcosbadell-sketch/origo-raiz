import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ORIGO_RIG_V2, solveSkeleton3D } from '../../engine/biomechanics3d'
import type {
  CameraPresetId,
  CameraPresetSpec,
  ExerciseMotion3DSpec,
} from '../../engine/biomechanics3d/types'
import { OrigoMannequin3D } from './OrigoMannequin3D'
import { createOrigoStudioEnvironment } from './OrigoProps3D'
import { setupOrigoStudioLighting } from './studioLighting'

export interface Exercise3DViewerProps {
  readonly spec: ExerciseMotion3DSpec
  /** Normalized cycle progress in [0, 1) driven synchronously by ExerciseVisualGuide */
  readonly progressU: number
  readonly compact?: boolean
  readonly ariaLabel: string
  readonly onWebGLUnavailable?: () => void
  readonly className?: string
}

function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false
  if (
    typeof navigator !== 'undefined' &&
    /jsdom/i.test(navigator.userAgent)
  ) {
    return false
  }
  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

interface OrbitState {
  theta: number
  phi: number
  radius: number
  target: THREE.Vector3
  desiredTheta: number
  desiredPhi: number
  desiredRadius: number
  desiredTarget: THREE.Vector3
  fov: number
}

function presetToSpherical(preset: CameraPresetSpec): {
  theta: number
  phi: number
  radius: number
  target: THREE.Vector3
} {
  const target = new THREE.Vector3(
    preset.target.x,
    preset.target.y,
    preset.target.z,
  )
  const offset = new THREE.Vector3(
    preset.position.x - target.x,
    preset.position.y - target.y,
    preset.position.z - target.z,
  )
  const sph = new THREE.Spherical().setFromVector3(offset)
  return {
    theta: sph.theta,
    phi: sph.phi,
    radius: sph.radius,
    target,
  }
}

export function Exercise3DViewer({
  spec,
  progressU,
  compact = false,
  ariaLabel,
  onWebGLUnavailable,
  className,
}: Exercise3DViewerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const progressRef = useRef<number>(progressU)
  const specRef = useRef<ExerciseMotion3DSpec>(spec)

  const [cameraUiState, setCameraUiState] = useState<{
    exerciseId: string
    preset: CameraPresetId
    hasCustomOrbit: boolean
  }>(() => ({
    exerciseId: spec.exerciseId,
    preset: spec.defaultCamera,
    hasCustomOrbit: false,
  }))

  const activePreset =
    cameraUiState.exerciseId === spec.exerciseId
      ? cameraUiState.preset
      : spec.defaultCamera
  const hasCustomOrbit =
    cameraUiState.exerciseId === spec.exerciseId
      ? cameraUiState.hasCustomOrbit
      : false

  const orbitRef = useRef<OrbitState | null>(null)
  const renderOnceRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    progressRef.current = progressU
    specRef.current = spec
    renderOnceRef.current?.()
  }, [progressU, spec])

  // Select a preset camera angle cleanly
  const selectPreset = (presetId: CameraPresetId) => {
    const preset =
      spec.cameraPresets.find((p) => p.id === presetId) ?? spec.cameraPresets[0]
    if (!preset) return
    setCameraUiState({
      exerciseId: spec.exerciseId,
      preset: preset.id,
      hasCustomOrbit: false,
    })
    if (orbitRef.current) {
      const sph = presetToSpherical(preset)
      orbitRef.current.desiredTheta = sph.theta
      orbitRef.current.desiredPhi = sph.phi
      orbitRef.current.desiredRadius = sph.radius
      orbitRef.current.desiredTarget.copy(sph.target)
      orbitRef.current.fov = preset.fov
      renderOnceRef.current?.()
    }
  }

  useEffect(() => {
    const container = hostRef.current
    if (!container) return

    if (!detectWebGLSupport()) {
      onWebGLUnavailable?.()
      return
    }

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      onWebGLUnavailable?.()
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.touchAction = 'none'
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const lightingRig = setupOrigoStudioLighting(renderer, scene)

    const initialPreset =
      spec.cameraPresets.find((p) => p.id === spec.defaultCamera) ??
      spec.cameraPresets[0]
    const initSph = presetToSpherical(initialPreset)

    orbitRef.current = {
      theta: initSph.theta,
      phi: initSph.phi,
      radius: initSph.radius,
      target: initSph.target.clone(),
      desiredTheta: initSph.theta,
      desiredPhi: initSph.phi,
      desiredRadius: initSph.radius,
      desiredTarget: initSph.target.clone(),
      fov: initialPreset.fov,
    }

    const width = Math.max(container.clientWidth || 320, 160)
    const height = Math.max(container.clientHeight || 180, 90)
    renderer.setSize(width, height, false)

    const camera = new THREE.PerspectiveCamera(
      initialPreset.fov,
      width / height,
      0.1,
      30,
    )

    const studio = createOrigoStudioEnvironment(spec.equipment)
    scene.add(studio.group)

    const mannequin = new OrigoMannequin3D(ORIGO_RIG_V2)
    scene.add(mannequin.group)

    const sphTmp = new THREE.Spherical()
    const offsetTmp = new THREE.Vector3()
    let rafHandle = 0

    const renderFrame = () => {
      const orb = orbitRef.current
      if (!orb) return

      // Smoothly damp camera toward target preset/orbit
      const alpha = 0.18
      // Shortest angular path for theta
      let dTheta = orb.desiredTheta - orb.theta
      while (dTheta > Math.PI) dTheta -= Math.PI * 2
      while (dTheta < -Math.PI) dTheta += Math.PI * 2

      orb.theta += dTheta * alpha
      orb.phi += (orb.desiredPhi - orb.phi) * alpha
      orb.radius += (orb.desiredRadius - orb.radius) * alpha
      orb.target.lerp(orb.desiredTarget, alpha)

      if (Math.abs(camera.fov - orb.fov) > 0.05) {
        camera.fov += (orb.fov - camera.fov) * alpha
        camera.updateProjectionMatrix()
      }

      sphTmp.set(orb.radius, orb.phi, orb.theta)
      offsetTmp.setFromSpherical(sphTmp)
      camera.position.copy(orb.target).add(offsetTmp)
      camera.lookAt(orb.target)

      const frame = specRef.current.evaluate(progressRef.current, ORIGO_RIG_V2)
      const solved = solveSkeleton3D(frame, ORIGO_RIG_V2)
      mannequin.applyPose(solved)
      renderer.render(scene, camera)

      // Keep damping frames alive briefly when camera is transitioning
      const stillMoving =
        Math.abs(dTheta) > 0.002 ||
        Math.abs(orb.desiredPhi - orb.phi) > 0.002 ||
        Math.abs(orb.desiredRadius - orb.radius) > 0.002 ||
        orb.target.distanceTo(orb.desiredTarget) > 0.002

      if (stillMoving && rafHandle === 0) {
        rafHandle = window.requestAnimationFrame(() => {
          rafHandle = 0
          renderFrame()
        })
      }
    }

    renderOnceRef.current = renderFrame
    renderFrame()

    // Interactive 360 deg pointer/touch orbit + pinch/wheel zoom
    let dragging = false
    let lastX = 0
    let lastY = 0
    const canvas = renderer.domElement

    const onPointerDown = (ev: PointerEvent) => {
      dragging = true
      lastX = ev.clientX
      lastY = ev.clientY
      canvas.setPointerCapture?.(ev.pointerId)
    }

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging || !orbitRef.current) return
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      lastX = ev.clientX
      lastY = ev.clientY

      orbitRef.current.desiredTheta -= dx * 0.01
      orbitRef.current.desiredPhi = THREE.MathUtils.clamp(
        orbitRef.current.desiredPhi - dy * 0.008,
        0.16,
        Math.PI * 0.47,
      )
      setCameraUiState((prev) => ({
        exerciseId: spec.exerciseId,
        preset:
          prev.exerciseId === spec.exerciseId
            ? prev.preset
            : spec.defaultCamera,
        hasCustomOrbit: true,
      }))
      renderFrame()
    }

    const onPointerUp = (ev: PointerEvent) => {
      dragging = false
      canvas.releasePointerCapture?.(ev.pointerId)
    }

    const onWheel = (ev: WheelEvent) => {
      if (!orbitRef.current) return
      ev.preventDefault()
      orbitRef.current.desiredRadius = THREE.MathUtils.clamp(
        orbitRef.current.desiredRadius + ev.deltaY * 0.0022,
        1.6,
        4.6,
      )
      setCameraUiState((prev) => ({
        exerciseId: spec.exerciseId,
        preset:
          prev.exerciseId === spec.exerciseId
            ? prev.preset
            : spec.defaultCamera,
        hasCustomOrbit: true,
      }))
      renderFrame()
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    // ResizeObserver keeps aspect ratio razor-sharp across portrait/landscape/modal resizes
    const handleResize = () => {
      const w = Math.max(container.clientWidth || 320, 160)
      const h = Math.max(container.clientHeight || 180, 90)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderFrame()
    }

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(handleResize)
        : null
    ro?.observe(container)

    return () => {
      renderOnceRef.current = null
      if (rafHandle !== 0) window.cancelAnimationFrame(rafHandle)
      ro?.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
      mannequin.dispose()
      studio.dispose()
      lightingRig.dispose()
      renderer.dispose()
    }
  }, [spec, onWebGLUnavailable])

  return (
    <div
      data-viewer-3d={spec.exerciseId}
      data-camera-preset={activePreset}
      className={`relative overflow-hidden rounded-2xl border border-neutral-800 bg-[#101114] ${className ?? ''}`}
    >
      <div
        ref={hostRef}
        role="img"
        aria-label={ariaLabel}
        className="aspect-video w-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal dark ORIGO camera angle HUD */}
      {!compact && (
        <div
          role="group"
          aria-label="Ángulos de cámara 3D"
          className="flex flex-wrap items-center justify-between gap-1 border-t border-neutral-800/90 bg-neutral-950/90 px-2 py-1.5"
        >
          <div className="flex flex-wrap items-center gap-1">
            {spec.cameraPresets.map((preset) => {
              const selected = !hasCustomOrbit && activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectPreset(preset.id)}
                  className={`min-h-7 rounded-lg border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                    selected
                      ? 'border-amber-400/90 bg-amber-400/15 text-amber-200'
                      : 'border-neutral-800 bg-neutral-900/80 text-neutral-400 hover:border-neutral-600 hover:text-neutral-100'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          {hasCustomOrbit ? (
            <button
              type="button"
              onClick={() => selectPreset(activePreset)}
              className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-neutral-200 hover:border-amber-400"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Centrar
            </button>
          ) : (
            <span className="text-[9.5px] font-medium text-neutral-500">
              Arrastra 360°
            </span>
          )}
        </div>
      )}
    </div>
  )
}
