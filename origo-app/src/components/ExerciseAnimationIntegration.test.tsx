import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneDefaultEquipmentProfiles } from '../data/defaultProfiles'
import { getExerciseExecutionGuide } from '../data/exerciseGuides'
import { EXERCISES, getExerciseById } from '../data/exercises'
import { createHuntSessionState } from '../engine/huntTimer'
import {
  generateDailySession,
  type GeneratedSessionPlan,
} from '../engine/workoutGenerator'
import { TodaySessionPage } from '../pages/TodaySessionPage'
import type { BodyZoneStatusMap, WorkoutBlock } from '../types/domain'
import { createDefaultEtapa4Preferences } from '../utils/calibrationPreferencesStorage'
import { clearLiveSessionSnapshot } from '../utils/liveSessionStorage'
import { ExerciseVisualGuide } from './ExerciseVisualGuide'
import { HuntTimerOverlay } from './HuntTimerOverlay'
import { SessionPlanView } from './SessionPlanView'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

const GREEN_ZONES: BodyZoneStatusMap = {
  neck: 0,
  shoulders: 0,
  elbows: 0,
  wrists: 0,
  lower_back: 0,
  hips: 0,
  knees: 0,
  ankles: 0,
  posterior_chain: 0,
  core: 0,
}

const RED_CRITICAL_ZONES: BodyZoneStatusMap = {
  ...GREEN_ZONES,
  shoulders: 3,
  lower_back: 3,
  knees: 3,
  hips: 3,
}

let activeRoot: Root | null = null
let activeContainer: HTMLDivElement | null = null
const originalMatchMedia = window.matchMedia
const originalRaf = window.requestAnimationFrame
const originalCancelRaf = window.cancelAnimationFrame

function installMatchMediaMock(reducedMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches:
        reducedMotion && query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  })
}

function installManualRafController() {
  let nextId = 1
  const callbacks = new Map<number, FrameRequestCallback>()
  const rafMock = vi.fn((cb: FrameRequestCallback) => {
    const id = nextId++
    callbacks.set(id, cb)
    return id
  })
  const cancelMock = vi.fn((id: number) => {
    callbacks.delete(id)
  })

  Object.defineProperty(window, 'requestAnimationFrame', {
    configurable: true,
    writable: true,
    value: rafMock,
  })
  Object.defineProperty(window, 'cancelAnimationFrame', {
    configurable: true,
    writable: true,
    value: cancelMock,
  })

  const stepFrame = (timestampMs: number) => {
    const pending = Array.from(callbacks.entries())
    callbacks.clear()
    act(() => {
      for (const [, cb] of pending) {
        cb(timestampMs)
      }
    })
  }

  return { rafMock, cancelMock, stepFrame }
}

function unmountActive() {
  if (activeRoot) {
    act(() => {
      activeRoot?.unmount()
    })
    activeRoot = null
  }
  if (activeContainer) {
    activeContainer.remove()
    activeContainer = null
  }
}

function mountComponent(element: React.ReactElement): HTMLDivElement {
  unmountActive()
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  act(() => {
    root.render(element)
  })
  activeRoot = root
  activeContainer = container
  return container
}

function makeCustomPlan(blocks: WorkoutBlock[]): GeneratedSessionPlan {
  const basePlan = generateDailySession({
    check_in: {
      id: 'chk-anim-test',
      date: '2026-12-09T09:00:00.000Z',
      sleep_quality: 5,
      perceived_energy: 5,
      zones_status: GREEN_ZONES,
    },
    recent_sessions: [],
    available_equipment: ['none', 'wooden_staff', 'sled'],
    catalog: EXERCISES,
    now_iso: '2026-12-09T09:00:00.000Z',
  })

  return {
    ...basePlan,
    effective_level: 3,
    blocks,
    traces: blocks.map((b) => ({
      phase: b.phase,
      slot_label: b.phase === 'main_event' ? 'Bloque principal' : 'Movilidad',
      exercise_id: b.exercise_id,
      selection_source: 'direct_slot',
      triggered_by_zones: [],
      reason: 'Bloque de prueba de animación',
    })),
  }
}

afterEach(() => {
  vi.useRealTimers()
  clearLiveSessionSnapshot()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  })
  Object.defineProperty(window, 'requestAnimationFrame', {
    configurable: true,
    writable: true,
    value: originalRaf,
  })
  Object.defineProperty(window, 'cancelAnimationFrame', {
    configurable: true,
    writable: true,
    value: originalCancelRaf,
  })
  if (activeRoot) {
    act(() => {
      activeRoot?.unmount()
    })
    activeRoot = null
  }
  if (activeContainer) {
    activeContainer.remove()
    activeContainer = null
  }
})

describe('ORIGO (RAÍZ) — Motor de animación SVG continua en sesión y en vivo', () => {
  it('reproduce un ciclo completo de 4 fases con requestAnimationFrame y respeta prefers-reduced-motion', () => {
    installMatchMediaMock(false)
    const { rafMock, stepFrame } = installManualRafController()

    const clubbellExercise = getExerciseById('equip-clubbell-shield-mill')!
    const clubbellGuide = getExerciseExecutionGuide('equip-clubbell-shield-mill')!
    const container = mountComponent(
      <ExerciseVisualGuide
        exercise={clubbellExercise}
        variant="live"
        videoAssetOverride={null}
      />,
    )

    const svg = container.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('viewBox')).toBe('0 0 220 146')
    expect(svg?.getAttribute('data-scene-id')).toBe('svg:clubbell-spiral')
    expect(svg?.getAttribute('data-apparatus')).toBe('clubbell')
    expect(svg?.getAttribute('data-animation-state')).toBe('playing')
    expect(svg?.getAttribute('data-laterality')).toBe('unilateral_switch')
    expect(svg?.getAttribute('data-cycle-stages')).toBe('4')
    expect(svg?.getAttribute('data-cycle-stage')).toBe('1')
    expect(container.textContent).toContain(
      `1/${clubbellGuide.execution_steps.length} · ${clubbellGuide.step_summaries[0]}`,
    )
    expect(container.textContent).not.toContain('1/4 ·')
    expect(container.textContent).toContain('Unilateral · Mitad Der / Izq')
    expect(container.textContent).toContain('Der')
    expect(container.textContent).toContain('Izq')

    // Figura anatómica limpia 100 % opaca con cápsulas redondeadas, torso sin barra amarilla y cabeza direccional
    expect(svg?.getAttribute('data-orientation')).toBe('front')
    expect(svg?.querySelector('defs linearGradient[id^="torso-body-"]')).not.toBeNull()
    expect(svg?.querySelector('defs linearGradient[id^="near-limb-"]')).not.toBeNull()
    expect(svg?.querySelector('defs linearGradient[id^="far-limb-"]')).not.toBeNull()
    const farSideGroup = svg?.querySelector('g[data-side="left"][data-depth="far"]')
    expect(farSideGroup).not.toBeNull()
    expect(farSideGroup?.getAttribute('opacity')).toBeNull()
    const torsoGroup = svg?.querySelector('g[data-anatomy="torso-head"]')
    expect(torsoGroup).not.toBeNull()
    expect(torsoGroup?.querySelector('[data-anatomy="chest-front-edge"]')).not.toBeNull()
    expect(torsoGroup?.querySelector('[data-head-visor="true"]')).not.toBeNull()
    // Sin barra amarilla ni mancha translúcida ni punto verde inexplicable en el torso
    expect(torsoGroup?.querySelector('[opacity="0.22"]')).toBeNull()
    expect(torsoGroup?.querySelector('circle[fill="#34d399"]')).toBeNull()
    expect(svg?.querySelector('g[data-side="right"][data-depth="near"]')).not.toBeNull()
    expect(svg?.querySelector('g[data-lead-cuff="right"]')).not.toBeNull()
    expect(svg?.querySelector('g[data-lead-cuff="left"]')).toBeNull()
    expect(svg?.querySelectorAll('polyline')).toHaveLength(0)
    expect(rafMock).toHaveBeenCalled()

    // Avanza suavemente a cadencia nativa de vsync (~16.67 ms) sin bloqueo por salto de frames
    stepFrame(0)
    stepFrame(16.67)
    expect(Number(svg?.getAttribute('data-cycle-progress'))).toBeGreaterThan(0)

    // Recorrer el ciclo completo (~3800 ms) visita todas las 4 fases (1 -> 2 -> 3 -> 4 -> 1)
    const observedStages = new Set<string>()
    observedStages.add(svg?.getAttribute('data-cycle-stage') ?? '')
    for (let ts = 32; ts <= 4000; ts += 90) {
      stepFrame(ts)
      observedStages.add(svg?.getAttribute('data-cycle-stage') ?? '')
    }
    expect(observedStages).toEqual(new Set(['1', '2', '3', '4']))

    // Verificar ejercicio alterno: alterna físicamente gesto y anillo cinético Der <-> Izq
    unmountActive()

    const splitLunges = getExerciseById('leon-split-lunges')!
    const splitLungesGuide = getExerciseExecutionGuide('leon-split-lunges')!
    const altRaf = installManualRafController()
    const altContainer = mountComponent(
      <ExerciseVisualGuide
        exercise={splitLunges}
        variant="full"
        initialMode="normal_1x"
        videoAssetOverride={null}
      />,
    )
    const altSvg =
      altContainer.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(altSvg?.getAttribute('data-scene-id')).toBe('svg:plyo-split-lunge')
    expect(altSvg?.getAttribute('data-laterality')).toBe('alternating_reps')
    expect(altSvg?.getAttribute('data-orientation')).toBe('profile_left')
    expect(altSvg?.querySelector('[data-head-profile="true"]')).not.toBeNull()
    expect(altContainer.textContent).toContain('Alterno Der ↔ Izq')
    expect(altContainer.textContent).toContain('1 rep completa = Der + Izq')
    expect(altContainer.textContent).toContain(
      `Paso 1/${splitLungesGuide.execution_steps.length}`,
    )
    expect(altContainer.textContent).toContain(splitLungesGuide.step_summaries[0])
    expect(altContainer.textContent).not.toContain('Paso 1/4')
    expect(altContainer.textContent).toContain('Der (claro)')
    expect(altContainer.textContent).toContain('Izq (azul)')
    expect(altContainer.textContent).toContain('Mirada / aparato')
    expect(altContainer.querySelector('[data-technique-brief="true"]')).not.toBeNull()
    expect(altContainer.textContent).toContain('Qué:')
    expect(altContainer.textContent).toContain('Cómo:')
    expect(altContainer.textContent).toContain('Por qué:')

    const observedLeadSides = new Set<string>()
    const observedLeadCuffs = new Set<string>()
    observedLeadSides.add(altSvg?.getAttribute('data-lead-side') ?? '')
    if (altSvg?.querySelector('g[data-lead-cuff="right"]')) {
      observedLeadCuffs.add('right')
    }
    for (let ts = 0; ts <= 4000; ts += 100) {
      altRaf.stepFrame(ts)
      observedLeadSides.add(altSvg?.getAttribute('data-lead-side') ?? '')
      if (altSvg?.querySelector('g[data-lead-cuff="right"]')) {
        observedLeadCuffs.add('right')
      }
      if (altSvg?.querySelector('g[data-lead-cuff="left"]')) {
        observedLeadCuffs.add('left')
      }
    }
    expect(observedLeadSides).toEqual(new Set(['right', 'left']))
    expect(observedLeadCuffs).toEqual(new Set(['right', 'left']))

    // Verificar ejercicio de salto horizontal / rana: perfil derecho con nariz/visor, arco de salto y fase aérea real
    unmountActive()

    const broadJumpEx = getExerciseById('exp-elastic-broad-jumps')!
    const jumpRaf = installManualRafController()
    const jumpContainer = mountComponent(
      <ExerciseVisualGuide
        exercise={broadJumpEx}
        variant="full"
        initialMode="normal_1x"
        videoAssetOverride={null}
      />,
    )
    const jumpSvg =
      jumpContainer.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(jumpSvg?.getAttribute('data-scene-id')).toBe('svg:broad-jump')
    expect(jumpSvg?.getAttribute('data-orientation')).toBe('profile_right')
    expect(jumpSvg?.querySelector('[data-head-profile="true"]')).not.toBeNull()
    expect(jumpSvg?.querySelector('[data-environment="jump-trajectory"]')).not.toBeNull()
    expect(Number(jumpSvg?.getAttribute('data-air-clearance'))).toBe(0)

    let maxObservedAirClearance = 0
    for (let ts = 0; ts <= 3200; ts += 80) {
      jumpRaf.stepFrame(ts)
      maxObservedAirClearance = Math.max(
        maxObservedAirClearance,
        Number(jumpSvg?.getAttribute('data-air-clearance') ?? '0'),
      )
    }
    expect(maxObservedAirClearance).toBeGreaterThanOrEqual(30)

    // Verificar Sentadilla referencia Freeletics (guía 90° de profundidad + ficha Qué/Cómo/Por qué) y Salto de Rana diferenciado
    unmountActive()

    const squatsEx = getExerciseById('leon-continuous-squats')!
    installManualRafController()
    const squatContainer = mountComponent(
      <ExerciseVisualGuide
        exercise={squatsEx}
        variant="full"
        videoAssetOverride={null}
      />,
    )
    const squatSvg =
      squatContainer.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(squatSvg?.getAttribute('data-scene-id')).toBe('svg:freeletics-squat')
    expect(squatSvg?.querySelector('[data-environment="rom-guides"]')).not.toBeNull()
    expect(squatContainer.textContent).toContain('Cadera claramente bajo rodillas')

    unmountActive()

    const froggerEx = getExerciseById('exp-leon-froggers-mobility')!
    installManualRafController()
    const froggerContainer = mountComponent(
      <ExerciseVisualGuide exercise={froggerEx} variant="preview" />,
    )
    const froggerSvg =
      froggerContainer.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(froggerSvg?.getAttribute('data-scene-id')).toBe('svg:frogger-squat')
    expect(froggerSvg?.getAttribute('data-scene-id')).not.toBe('svg:broad-jump')
    expect(froggerContainer.textContent).toContain('Plancha recta → pies fuera de manos')

    // Desmontar y verificar modo completo con prefers-reduced-motion: reduce + pasos manuales 1..4
    unmountActive()

    installMatchMediaMock(true)
    const reducedRaf = installManualRafController()
    const reducedContainer = mountComponent(
      <ExerciseVisualGuide
        exercise={clubbellExercise}
        variant="full"
        videoAssetOverride={null}
      />,
    )
    const reducedSvg =
      reducedContainer.querySelector<SVGSVGElement>('svg[data-scene-id]')
    expect(reducedSvg?.getAttribute('data-animation-state')).toBe(
      'reduced-motion',
    )
    expect(reducedSvg?.getAttribute('data-cycle-stages')).toBe('4')
    expect(reducedSvg?.getAttribute('data-cycle-stage')).toBe('1')
    expect(reducedRaf.rafMock).not.toHaveBeenCalled()

    // En modo reduced-motion se pueden recorrer manualmente los pasos resumidos de la guía
    const nextStepBtn = Array.from(
      reducedContainer.querySelectorAll('button'),
    ).find((b) => (b.textContent ?? '').includes('Siguiente paso'))
    expect(nextStepBtn).not.toBeNull()
    act(() => {
      nextStepBtn!.click()
    })
    expect(reducedSvg?.getAttribute('data-cycle-stage')).toBe('2')
    expect(reducedContainer.textContent).toContain(clubbellGuide.step_summaries[1])

    const lastStepNum = clubbellGuide.execution_steps.length
    const lastStageBtn = Array.from(
      reducedContainer.querySelectorAll('button'),
    ).find((b) => (b.textContent ?? '').includes(`Paso ${lastStepNum}/${lastStepNum}`))
    expect(lastStageBtn).not.toBeNull()
    act(() => {
      lastStageBtn!.click()
    })
    expect(reducedSvg?.getAttribute('data-cycle-stage')).toBe('4')
    expect(reducedContainer.textContent).toContain(
      clubbellGuide.step_summaries[lastStepNum - 1],
    )
  })

  it('muestra las animaciones SVG en bucle junto a cada ejercicio en SessionPlanView antes de empezar', () => {
    installMatchMediaMock(false)
    const { stepFrame } = installManualRafController()

    const plan = generateDailySession({
      check_in: {
        id: 'chk-preview-session',
        date: '2026-12-09T09:00:00.000Z',
        sleep_quality: 5,
        perceived_energy: 5,
        zones_status: GREEN_ZONES,
      },
      recent_sessions: [],
      available_equipment: ['none', 'pullup_bar', 'wooden_staff'],
      catalog: EXERCISES,
      now_iso: '2026-12-09T09:00:00.000Z',
    })

    expect(plan.blocks.length).toBeGreaterThanOrEqual(5)

    const container = mountComponent(
      <SessionPlanView
        plan={plan}
        isStale={false}
        readOnlyMode={false}
        isSaving={false}
        isSaved={false}
        saveError={null}
        onInspectExercise={vi.fn()}
        onSaveSession={vi.fn(async () => undefined)}
        onStartLiveTimer={vi.fn()}
      />,
    )

    const svgs = Array.from(
      container.querySelectorAll<SVGSVGElement>('svg[data-scene-id]'),
    )
    expect(svgs).toHaveLength(plan.blocks.length)
    for (const svg of svgs) {
      expect(svg.getAttribute('viewBox')).toBe('0 0 220 146')
      expect(svg.getAttribute('data-animation-state')).toBe('playing')
    }

    // Al avanzar el reloj de animación, los SVG de vista previa avanzan suavemente
    stepFrame(0)
    stepFrame(100)
    stepFrame(200)
    stepFrame(300)
    expect(
      svgs.some((svg) => Number(svg.getAttribute('data-cycle-progress')) > 0),
    ).toBe(true)

    // También verifica Hibernación (Nivel 0) con guía opcional de respiración animada
    act(() => {
      activeRoot?.unmount()
    })
    activeRoot = null
    activeContainer?.remove()
    activeContainer = null

    const hibernationPlan = generateDailySession({
      check_in: {
        id: 'chk-hibernation-preview',
        date: '2026-12-09T09:00:00.000Z',
        sleep_quality: 1,
        perceived_energy: 1,
        zones_status: RED_CRITICAL_ZONES,
      },
      recent_sessions: [],
      available_equipment: ['none'],
      catalog: EXERCISES,
      now_iso: '2026-12-09T09:00:00.000Z',
    })
    expect(hibernationPlan.effective_level).toBe(0)
    expect(hibernationPlan.hibernation_guidance?.optional_breath_exercise_id).toBeTruthy()

    const hibContainer = mountComponent(
      <SessionPlanView
        plan={hibernationPlan}
        isStale={false}
        readOnlyMode={false}
        isSaving={false}
        isSaved={false}
        saveError={null}
        onInspectExercise={vi.fn()}
        onSaveSession={vi.fn(async () => undefined)}
      />,
    )
    const hibSvg = hibContainer.querySelector<SVGSVGElement>(
      'svg[data-scene-id]',
    )
    expect(hibSvg).not.toBeNull()
    expect(hibSvg?.getAttribute('data-animation-state')).toBe('playing')
  })

  it('reproduce en bucle automático el vídeo biomecánico del ejercicio activo dentro de HuntTimerOverlay y cambia al avanzar de bloque', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'))
    installMatchMediaMock(false)
    installManualRafController()

    const plan = makeCustomPlan([
      {
        exercise_id: 'exp-staff-seated-thoracic-spiral',
        phase: 'stalking_dns',
        planned_duration_sec: 45,
        completed: false,
        stopping_criterion: 'breath_flow',
      },
      {
        exercise_id: 'equip-heavy-sled-push',
        phase: 'main_event',
        planned_duration_sec: 45,
        completed: false,
        stopping_criterion: 'velocity_drop',
      },
    ])

    const initialState = createHuntSessionState({
      plan,
      sessionId: 'session-live-anim-1',
      nowMs: Date.now(),
    })

    const container = mountComponent(
      <HuntTimerOverlay
        plan={plan}
        initialState={initialState}
        initialPreferences={{
          sound_enabled: false,
          vibration_enabled: false,
          voice_enabled: false,
        }}
        recentSessions={[]}
        readOnlyMode={false}
        onPersistSession={vi.fn(async (payload) => ({
          ok: true as const,
          value: {
            id: payload.id,
            date: payload.date,
            level_executed: payload.level_executed,
            blocks: payload.blocks,
            completed_decompression: payload.completed_decompression,
            post_session_feeling: payload.post_session_feeling,
            notes: payload.notes,
          },
        }))}
        onInspectExercise={vi.fn()}
        onExitOverlay={vi.fn()}
      />,
    )

    const liveVideo1 = container.querySelector<HTMLVideoElement>(
      'video[data-video-exercise]',
    )
    expect(liveVideo1).not.toBeNull()
    expect(liveVideo1?.getAttribute('data-video-exercise')).toBe(
      'exp-staff-seated-thoracic-spiral',
    )
    expect(liveVideo1?.getAttribute('data-video-mode')).toBe('normal_1x')
    expect(liveVideo1?.getAttribute('poster')).toContain(
      'exp-staff-seated-thoracic-spiral.webp',
    )

    // Saltar al siguiente bloque (pasa por cierre de fase y arranca bloque de trineo)
    const skipBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('Saltar bloque'),
    )
    expect(skipBtn).not.toBeNull()
    act(() => {
      skipBtn!.click()
    })

    // Superar la guarda anti-doble-toque (400 ms) antes de confirmar la siguiente fase
    act(() => {
      vi.advanceTimersByTime(500)
    })

    // Confirmar transición desde phase_review al siguiente bloque
    const nextPhaseBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').includes('Empezar'),
    )
    expect(nextPhaseBtn).not.toBeNull()
    act(() => {
      nextPhaseBtn!.click()
    })

    const liveVideo2 = container.querySelector<HTMLVideoElement>(
      'video[data-video-exercise]',
    )
    expect(liveVideo2).not.toBeNull()
    expect(liveVideo2?.getAttribute('data-video-exercise')).toBe(
      'equip-heavy-sled-push',
    )
    expect(liveVideo2?.getAttribute('data-video-mode')).toBe('normal_1x')
    expect(liveVideo2?.getAttribute('poster')).toContain(
      'equip-heavy-sled-push.webp',
    )
  })

  it('ubica un único botón "Generar Sesión del Día" junto a "Test de estado físico" en la cabecera superior de Hoy y genera la sesión con animaciones', async () => {
    installMatchMediaMock(false)
    installManualRafController()

    const defaultProfile = cloneDefaultEquipmentProfiles()[0]
    const container = mountComponent(
      <TodaySessionPage
        activeProfile={defaultProfile}
        readOnlyMode
        historyRevision={0}
        backupReplaceRevision={0}
        etapa4Prefs={createDefaultEtapa4Preferences()}
        onOpenEquipmentTab={vi.fn()}
        onOpenEvolutionTab={vi.fn()}
        onConsumeRetestSession={vi.fn()}
        onSaveFitnessTest={vi.fn()}
        onDeleteFitnessTest={vi.fn()}
        onHistoryMutated={vi.fn()}
        onLiveSessionActiveChange={vi.fn()}
      />,
    )

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    const allButtons = Array.from(container.querySelectorAll('button'))
    const generateButtons = allButtons.filter((btn) =>
      (btn.textContent ?? '').includes('Generar Sesión del Día'),
    )
    const fitnessTestButtons = allButtons.filter((btn) =>
      (btn.textContent ?? '').includes('Test de estado físico'),
    )

    // Un único botón de Generar Sesión del Día y un único acceso a Test de estado físico
    expect(generateButtons).toHaveLength(1)
    expect(fitnessTestButtons).toHaveLength(1)

    // Ambos viven en la barra superior de acciones, por encima del Semáforo Corporal
    const topActionBar = container.querySelector<HTMLElement>(
      'section[aria-label="Acciones principales de Hoy"]',
    )
    expect(topActionBar).not.toBeNull()
    expect(topActionBar?.contains(generateButtons[0])).toBe(true)
    expect(topActionBar?.contains(fitnessTestButtons[0])).toBe(true)

    const trafficLightHeading = Array.from(
      container.querySelectorAll('h2, h3'),
    ).find((el) => (el.textContent ?? '').includes('Semáforo Corporal'))
    expect(trafficLightHeading).not.toBeNull()
    expect(
      topActionBar!.compareDocumentPosition(trafficLightHeading!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    // Al pulsar el único botón superior se genera el plan del día con animaciones multifase visibles
    await act(async () => {
      generateButtons[0].click()
      await Promise.resolve()
      await Promise.resolve()
    })

    const previewSvgs = Array.from(
      container.querySelectorAll<SVGSVGElement>('svg[data-scene-id]'),
    )
    expect(previewSvgs.length).toBeGreaterThanOrEqual(5)
    for (const svg of previewSvgs) {
      expect(svg.getAttribute('data-cycle-stages')).toBe('4')
      expect(svg.getAttribute('data-animation-state')).toBe('playing')
    }
  })
})
