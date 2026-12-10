import {
  SIDE_SWITCH_EXERCISE_IDS,
  TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS,
} from '../engine/sessionIntensity'
import type { Exercise } from '../types/domain'
import type {
  ExerciseVisualScene,
  MediaSceneId,
  Point2D,
  SceneApparatus,
  StickPoseFrame,
} from './exerciseMedia'

export const SVG_VIEWBOX_WIDTH = 220
export const SVG_VIEWBOX_HEIGHT = 146

export const SVG_SAFE_MIN_X = 6
export const SVG_SAFE_MAX_X = 214
export const SVG_SAFE_MIN_Y = 6
export const SVG_SAFE_MAX_Y = 140

export const CYCLE_STAGE_COUNT = 4

export type CycleStageIndex = 0 | 1 | 2 | 3

export type ExerciseLateralityMode =
  | 'bilateral'
  | 'alternating_reps'
  | 'alternating_flow'
  | 'unilateral_switch'

export type ActiveLeadSide = 'right' | 'left' | 'both'

export interface ExerciseLateralityInfo {
  mode: ExerciseLateralityMode
  /** Etiqueta compacta para tarjeta/preview (p. ej. "Alterno Der ↔ Izq") */
  shortLabel: string
  /** Indicación clara de lateralidad y conteo por repetición */
  repRule: string
  /** true cuando el movimiento alterna o diferencia claramente lado derecho e izquierdo */
  highlightsSideLead: boolean
}

export interface InterpolatedStickPose {
  head: Point2D
  shoulder: Point2D
  spineMid: Point2D
  hip: Point2D
  elbowA: Point2D
  handA: Point2D
  elbowB: Point2D
  handB: Point2D
  kneeA: Point2D
  footA: Point2D
  kneeB: Point2D
  footB: Point2D
}

export interface CycleKeyframeStage {
  index: CycleStageIndex
  role: 'start' | 'transition' | 'peak' | 'return'
  label: string
  cue: string
  pose: InterpolatedStickPose
}

export interface GroundShadowGeometry {
  cx: number
  cy: number
  rx: number
  ry: number
  opacity: number
}

export interface VolumetricLimbPaths {
  upperArm: string
  forearm: string
  thigh: string
  shin: string
  foot: string
  shoulderRadius: number
  elbowRadius: number
  handRadius: number
  hipRadius: number
  kneeRadius: number
  ankleRadius: number
  handCenter: Point2D
  elbowCenter: Point2D
  kneeCenter: Point2D
  footCenter: Point2D
}

export type SceneOrientationKind =
  | 'front'
  | 'profile_right'
  | 'profile_left'
  | 'prone_left'
  | 'supine_up'
  | 'crab_up_left'

export interface GroundReferenceTick {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface RomReferenceGuide {
  kind: 'depth_line' | 'alignment_line' | 'target_line'
  x1: number
  y1: number
  x2: number
  y2: number
  label?: string
}

export interface ExerciseTechniqueBrief {
  /** Qué se hace: acción principal y rango de movimiento completo */
  what: string
  /** Cómo se hace: clave técnica de alineación, profundidad o control */
  how: string
  /** Por qué se hace: propósito biomecánico global del ejercicio */
  why: string
  /** Estándar ultracorto de rango de movimiento (p. ej. "Cadera < rodillas · extensión total") */
  romStandard: string
}

export interface SceneEnvironmentCues {
  /** Referencia de desplazamiento en suelo/cuesta para sprints, gateos y trineo */
  groundTicks: readonly GroundReferenceTick[]
  /** Arco parabólico limpio para saltos horizontales o saltos de rana */
  jumpArcPath?: string
  /** Marcas de despegue y aterrizaje en el suelo */
  launchMarkX?: number
  landingMarkX?: number
  /** Marcas múltiples en el suelo para saltos direccionales (pogos) */
  targetPadXs?: readonly number[]
  /** Guías sutiles estilo Freeletics de profundidad (< 90°), alineación o altura objetivo */
  romGuides: readonly RomReferenceGuide[]
  /** Altura libre real sobre el suelo (px) en este instante del ciclo */
  airClearancePx: number
  /** true en escenas cuya mecánica central incluye fase aérea de salto */
  isJumpScene: boolean
}

export interface VolumetricFigureGeometry {
  /** Orientación corporal explícita de la escena (frente, perfil der/izq, prono, supino) */
  orientation: SceneOrientationKind
  /** Vector unitario de dirección de mirada/rostro en plano 2D ({0,0} en vista frontal) */
  facingVector: Point2D
  /** Lado lejano / trasero (Izquierdo — azul acero sólido 100 % opaco) */
  farLeft: VolumetricLimbPaths
  /** Lado cercano / delantero (Derecho — marfil claro sólido 100 % opaco) */
  nearRight: VolumetricLimbPaths
  /** Puntos de anclaje anatómicos del hombro derecho e izquierdo */
  rightShoulderSocket: Point2D
  leftShoulderSocket: Point2D
  /** Silueta anatómica limpia del torso (perfil con pecho convexo o frente en V) */
  torsoPath: string
  /** Borde limpio del pecho/clavícula para lectura inmediata de orientación sin barras raras */
  chestFrontEdgePath: string
  /** Cintura/pelvis deportiva sólida que separa el tronco de los muslos */
  pelvisPath: string
  /** Cápsula pélvica redondeada (compatibilidad de escala en miniatura) */
  pelvisRadius: number
  /** Conector cervical redondeado con volumen */
  neckPath: string
  /** Cabeza estilizada + silueta facial anatómica (nariz/barbilla en perfil) + visor de mirada */
  headCenter: Point2D
  headRadius: number
  headProfilePath: string
  headFaceCuePath: string
  gazePoint: Point2D
  facingSign: 1 | -1
  /** Escala de grosor aplicada (mayor en miniatura para legibilidad instantánea) */
  thicknessScale: number
  /** Puntos envolventes clave para auditoría estricta de viewBox */
  boundingPoints: readonly Point2D[]
}

export interface DynamicApparatusGeometry {
  apparatus: SceneApparatus
  /** Puntos de control clave (para trazado y auditoría estricta de viewBox) */
  controlPoints: readonly Point2D[]
  /** Posición horizontal del mástil del trineo (apparatus === 'sled') */
  sledX?: number
  /** Trayectorias onduladas de cuerda principal y secundaria (apparatus === 'rope') */
  ropePathA?: string
  ropePathB?: string
  /** Geometría rotativa en halo completo de la maza (apparatus === 'clubbell') */
  clubbellShaftEnd?: Point2D
  clubbellHeadCenter?: Point2D
  clubbellHeadRadius?: number
  /** Geometría acoplada de carga irregular (apparatus === 'odd_object') */
  oddObjectCenter?: Point2D
  oddObjectRx?: number
  oddObjectRy?: number
  oddObjectRotationDeg?: number
  /** Extremos del palo de madera alineado a ambas manos (apparatus === 'staff') */
  staffStart?: Point2D
  staffEnd?: Point2D
  /** Anclajes y perspectiva de giro en anillas (apparatus === 'rings') */
  ringRx?: number
  ringRy?: number
  ringCenterA?: Point2D
  ringCenterB?: Point2D
  ringAnchorAx?: number
  ringAnchorBx?: number
}

export interface SampleAnimationOptions {
  explicitStageIndex?: CycleStageIndex
  lateralityMode?: ExerciseLateralityMode
  compact?: boolean
}

export interface InterpolatedSceneFrame {
  cyclePhase: number
  /** Onda periódica suave [0..1] (0 en inicio, 1 en pico, 0 en retorno) */
  blend: number
  /** Compatibilidad de fase binaria principal */
  activePhase: 'a' | 'b'
  /** Índice de la etapa activa dentro del ciclo completo de 4 fases (0..3) */
  activeStageIndex: CycleStageIndex
  /** Etapa activa descriptiva (etiqueta + micro-indicación del paso actual) */
  activeStage: CycleKeyframeStage
  /** Todas las etapas del ciclo completo de la escena (4 keyframes) */
  stages: readonly [
    CycleKeyframeStage,
    CycleKeyframeStage,
    CycleKeyframeStage,
    CycleKeyframeStage,
  ]
  /** Lado protagonista en el instante actual del ciclo */
  leadSide: ActiveLeadSide
  pose: InterpolatedStickPose
  volumetric: VolumetricFigureGeometry
  environment: SceneEnvironmentCues
  arrowOpacityA: number
  arrowOpacityB: number
  shadow: GroundShadowGeometry
  apparatus: DynamicApparatusGeometry
}

/**
 * Orientación anatómica explícita de cada una de las 29 escenas del catálogo para garantizar
 * lectura inequívoca de rostro, pecho y pies en todo momento.
 */
export const SCENE_ORIENTATION_MAP: Readonly<
  Record<MediaSceneId, SceneOrientationKind>
> = {
  'svg:adumu-spring': 'front',
  'svg:directional-pogo': 'front',
  'svg:primate-hang': 'front',
  'svg:pullup-strict': 'front',
  'svg:cossack-squat': 'front',
  'svg:spiral-whip': 'front',
  'svg:shin-box-9090': 'front',
  'svg:rings-control': 'front',
  'svg:clubbell-spiral': 'front',
  'svg:wooden-staff': 'front',
  'svg:broad-jump': 'profile_right',
  'svg:freeletics-squat': 'profile_right',
  'svg:deep-squat-uncoil': 'profile_right',
  'svg:hanging-leg-raise': 'profile_right',
  'svg:sled-drive': 'profile_right',
  'svg:rope-power': 'profile_right',
  'svg:odd-object-carry': 'profile_right',
  'svg:hill-sprint': 'profile_right',
  'svg:flat-sprint': 'profile_right',
  'svg:wall-mobility': 'profile_right',
  'svg:stalkers-lunge': 'profile_left',
  'svg:plyo-split-lunge': 'profile_left',
  'svg:single-leg-compass': 'profile_left',
  'svg:turkish-getup': 'profile_left',
  'svg:side-bend-arch': 'profile_left',
  'svg:quadruped-rock': 'prone_left',
  'svg:forearm-quadruped': 'prone_left',
  'svg:bird-dog-reach': 'prone_left',
  'svg:leopard-crawl': 'prone_left',
  'svg:mountain-climbers': 'prone_left',
  'svg:active-sphinx': 'prone_left',
  'svg:feline-pigeon-frog': 'prone_left',
  'svg:parallettes-push': 'prone_left',
  'svg:floor-push': 'prone_left',
  'svg:hindu-dive': 'prone_left',
  'svg:frogger-squat': 'prone_left',
  'svg:burpee-flow': 'prone_left',
  'svg:sprawl-reaction': 'prone_left',
  'svg:contrology-rolldown': 'prone_left',
  'svg:crab-panther': 'crab_up_left',
  'svg:shoulder-bridge': 'supine_up',
  'svg:hard-rolling': 'supine_up',
  'svg:jackknife-vup': 'supine_up',
  'svg:dead-bug-supine': 'supine_up',
}

export function getSceneOrientation(
  sceneId: MediaSceneId,
): SceneOrientationKind {
  return SCENE_ORIENTATION_MAP[sceneId]
}

type TempoProfile = 'elastic' | 'athletic' | 'controlled' | 'parasympathetic'

const SCENE_TEMPO_PROFILE: Readonly<Record<MediaSceneId, TempoProfile>> = {
  'svg:adumu-spring': 'elastic',
  'svg:directional-pogo': 'elastic',
  'svg:broad-jump': 'athletic',
  'svg:frogger-squat': 'athletic',
  'svg:burpee-flow': 'athletic',
  'svg:sprawl-reaction': 'athletic',
  'svg:plyo-split-lunge': 'athletic',
  'svg:mountain-climbers': 'elastic',
  'svg:flat-sprint': 'elastic',
  'svg:hill-sprint': 'elastic',
  'svg:rope-power': 'elastic',
  'svg:sled-drive': 'athletic',
  'svg:leopard-crawl': 'athletic',
  'svg:floor-push': 'controlled',
  'svg:hindu-dive': 'controlled',
  'svg:parallettes-push': 'controlled',
  'svg:freeletics-squat': 'controlled',
  'svg:deep-squat-uncoil': 'controlled',
  'svg:cossack-squat': 'controlled',
  'svg:pullup-strict': 'controlled',
  'svg:hanging-leg-raise': 'controlled',
  'svg:jackknife-vup': 'controlled',
  'svg:stalkers-lunge': 'controlled',
  'svg:crab-panther': 'controlled',
  'svg:spiral-whip': 'controlled',
  'svg:single-leg-compass': 'controlled',
  'svg:turkish-getup': 'controlled',
  'svg:rings-control': 'controlled',
  'svg:clubbell-spiral': 'controlled',
  'svg:odd-object-carry': 'controlled',
  'svg:wooden-staff': 'controlled',
  'svg:quadruped-rock': 'parasympathetic',
  'svg:forearm-quadruped': 'parasympathetic',
  'svg:bird-dog-reach': 'parasympathetic',
  'svg:dead-bug-supine': 'parasympathetic',
  'svg:hard-rolling': 'parasympathetic',
  'svg:active-sphinx': 'parasympathetic',
  'svg:primate-hang': 'parasympathetic',
  'svg:shin-box-9090': 'parasympathetic',
  'svg:contrology-rolldown': 'parasympathetic',
  'svg:shoulder-bridge': 'parasympathetic',
  'svg:side-bend-arch': 'parasympathetic',
  'svg:feline-pigeon-frog': 'parasympathetic',
  'svg:wall-mobility': 'parasympathetic',
}

const TEMPO_DURATION_MS: Readonly<Record<TempoProfile, number>> = {
  elastic: 2100,
  athletic: 2800,
  controlled: 3600,
  parasympathetic: 4800,
}

/**
 * Ejercicios alternos repetición a repetición (1 rep completa = Der + Izq)
 * o que alternan lado derecho e izquierdo de forma continua en cada paso/ciclo.
 */
const ALTERNATING_EXERCISE_IDS: ReadonlySet<string> = new Set([
  'contrology-swimming',
  'contrology-the-saw',
  'mob-cossack-squat-flow',
  'mob-elephant-walk',
  'mob-floor-scorpion',
  'dns-full-body-cars',
  'leon-split-lunges',
  'leon-climbers',
  'dns-hard-rolling',
  'primal-stalkers-thread',
  'primal-pendulum-hang',
  'primal-crab-to-panther',
  'primal-kinetic-whip',
  'equip-odd-object-shouldering',
  'equip-staff-pass-windmill',
  'dns-shin-box-flow',
  'exp-contrology-spine-twist',
  'exp-contrology-corkscrew-control',
  'exp-feline-supine-hip-wiper',
  'exp-staff-seated-thoracic-spiral',
  'exp-dns-dead-bug-press',
  'exp-dns-bird-dog-reach',
  'exp-forearm-plank-wave',
  'exp-leon-spiderman-pushups',
  'exp-leon-plank-switches',
  'exp-clubbell-pendulum-swing',
  'exp-staff-good-morning-spiral',
  'exp-hill-stair-step-drive',
  'leon-predator-sprint',
  'equip-hill-predator-sprint',
  'exp-hill-power-march',
  'equip-heavy-sled-push',
  'equip-backward-sled-drag',
  'exp-sled-harness-march',
  'equip-hand-over-hand-rope-pull',
  'equip-rope-climb',
  'equip-primal-rope-waves',
  'exp-seated-rope-pull',
  'leon-bear-walk',
  'dns-leopard-crawl',
  'primal-low-lizard-crawl',
  'primal-lateral-ape-walk',
  'exp-parallettes-neutral-crawl',
  'equip-bear-hug-carry',
  'exp-odd-bilateral-farmers-march',
])

export function resolveExerciseLaterality(
  exercise: Exercise,
): ExerciseLateralityInfo {
  if (SIDE_SWITCH_EXERCISE_IDS.has(exercise.id)) {
    return {
      mode: 'unilateral_switch',
      shortLabel: 'Unilateral · Mitad Der / Izq',
      repRule:
        'Trabaja primero el lado delantero (Der) y cambia a Izq a mitad del bloque.',
      highlightsSideLead: true,
    }
  }

  if (ALTERNATING_EXERCISE_IDS.has(exercise.id)) {
    const isContinuousFlow =
      TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS.has(exercise.id) ||
      exercise.id === 'leon-climbers' ||
      exercise.id === 'equip-rope-climb'

    if (isContinuousFlow) {
      return {
        mode: 'alternating_flow',
        shortLabel: 'Alterno Der ↔ Izq continuo',
        repRule: 'Alterna lado derecho e izquierdo de forma fluida sin pausas.',
        highlightsSideLead: true,
      }
    }

    return {
      mode: 'alternating_reps',
      shortLabel: 'Alterno Der ↔ Izq',
      repRule: 'Alterna ambos lados · 1 rep completa = Der + Izq.',
      highlightsSideLead: true,
    }
  }

  return {
    mode: 'bilateral',
    shortLabel: 'Bilateral · Ambos lados',
    repRule: 'Ambos lados trabajan en simetría · 1 rep = ciclo completo.',
    highlightsSideLead: false,
  }
}

type PoseDeltas = Partial<Record<keyof InterpolatedStickPose, Point2D>>

interface SceneCycleChoreography {
  transitionLabel: string
  transitionCue: string
  returnLabel: string
  returnCue: string
  transitionMix: number
  transitionDeltas: PoseDeltas
  returnMix: number
  returnDeltas: PoseDeltas
}

/**
 * Coreografía biomecánica completa en 4 fases (Inicio -> Desarrollo -> Pico -> Retorno -> Inicio)
 * con proporciones armónicas para trayectorias orgánicas sin tirones ni aceleraciones bruscas.
 */
const SCENE_CHOREOGRAPHY: Readonly<
  Record<MediaSceneId, SceneCycleChoreography>
> = {
  'svg:adumu-spring': {
    transitionLabel: 'Impulso elástico',
    transitionCue:
      'Empuja con metatarsos liberando la energía elástica del tendón.',
    returnLabel: 'Recepción suave',
    returnCue: 'Recibe sobre metatarsos en silencio absorbiendo la caída.',
    transitionMix: 0.45,
    transitionDeltas: {
      elbowA: { x: -3, y: 2 },
      handA: { x: -5, y: 2 },
      elbowB: { x: 3, y: 2 },
      handB: { x: 5, y: 2 },
      kneeA: { x: -2, y: 2 },
      kneeB: { x: 2, y: 2 },
    },
    returnMix: 0.42,
    returnDeltas: {
      head: { x: 0, y: 2 },
      shoulder: { x: 0, y: 2 },
      hip: { x: 0, y: 3 },
      kneeA: { x: -1, y: 2 },
      kneeB: { x: 1, y: 2 },
    },
  },
  'svg:broad-jump': {
    transitionLabel: 'Impulso diagonal',
    transitionCue:
      'Brazos proyectan adelante y arriba despegando desde la cadera.',
    returnLabel: 'Amortiguación fluida',
    returnCue: 'Cae suave flexionando caderas y rodillas antes de recolocarte.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 0, y: -5 },
      shoulder: { x: 2, y: -5 },
      spineMid: { x: 0, y: -4 },
      hip: { x: 0, y: -4 },
      elbowA: { x: 10, y: -8 },
      handA: { x: 14, y: -12 },
      elbowB: { x: 8, y: -7 },
      handB: { x: 12, y: -10 },
      kneeA: { x: 2, y: -4 },
    },
    returnMix: 0.45,
    returnDeltas: {
      head: { x: -2, y: 5 },
      shoulder: { x: -2, y: 6 },
      spineMid: { x: -4, y: 6 },
      hip: { x: -5, y: 8 },
      elbowA: { x: -6, y: 8 },
      handA: { x: -8, y: 10 },
      kneeA: { x: 5, y: 5 },
      footA: { x: 4, y: 5 },
      kneeB: { x: 5, y: 5 },
      footB: { x: 4, y: 5 },
    },
  },
  'svg:hard-rolling': {
    transitionLabel: 'Mirada y brazo guía',
    transitionCue:
      'Cabeza y brazo cruzan primero activando la espiral del core.',
    returnLabel: 'Desenrollado lento',
    returnCue: 'Vuelve despacio segmento a segmento sin soltar la respiración.',
    transitionMix: 0.48,
    transitionDeltas: {
      head: { x: 2, y: -5 },
      shoulder: { x: 2, y: -3 },
      elbowA: { x: 6, y: -9 },
      handA: { x: 10, y: -12 },
    },
    returnMix: 0.46,
    returnDeltas: {
      head: { x: -2, y: 3 },
      shoulder: { x: -2, y: 3 },
      spineMid: { x: -2, y: 2 },
      elbowA: { x: -5, y: 5 },
      handA: { x: -8, y: 6 },
    },
  },
  'svg:quadruped-rock': {
    transitionLabel: 'Empuje y redondeo',
    transitionCue:
      'Empuja el suelo abriendo escápulas y activando la faja abdominal.',
    returnLabel: 'Avance neutro',
    returnCue: 'Desliza hombros sobre manos alargando la coronilla al frente.',
    transitionMix: 0.48,
    transitionDeltas: {
      head: { x: 2, y: 4 },
      shoulder: { x: 0, y: -3 },
      spineMid: { x: 0, y: -8 },
      hip: { x: 3, y: -2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -4, y: -3 },
      shoulder: { x: -4, y: -2 },
      spineMid: { x: -3, y: 3 },
      hip: { x: -4, y: -2 },
    },
  },
  'svg:leopard-crawl': {
    transitionLabel: 'Despegue cruzado',
    transitionCue:
      'Despega a la vez mano delantera y rodilla opuesta a ras del suelo.',
    returnLabel: 'Recogida opuesta',
    returnCue:
      'Asienta el apoyo y avanza el lado contrario manteniendo pelvis plana.',
    transitionMix: 0.5,
    transitionDeltas: {
      elbowA: { x: -4, y: -6 },
      handA: { x: -6, y: -8 },
      kneeA: { x: -5, y: -5 },
      footA: { x: -5, y: -6 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: 3, y: 0 },
      shoulder: { x: 3, y: 0 },
      spineMid: { x: 3, y: 0 },
      hip: { x: 3, y: 0 },
      elbowB: { x: -5, y: -6 },
      handB: { x: -8, y: -8 },
      kneeB: { x: -6, y: -5 },
      footB: { x: -6, y: -6 },
    },
  },
  'svg:deep-squat-uncoil': {
    transitionLabel: 'Empuje y apertura',
    transitionCue:
      'Empuja el suelo con toda la planta abriendo pecho y caderas.',
    returnLabel: 'Descenso profundo',
    returnCue: 'Baja fluido manteniendo talones apoyados y columna larga.',
    transitionMix: 0.52,
    transitionDeltas: {
      head: { x: 2, y: -2 },
      shoulder: { x: 2, y: -2 },
      elbowA: { x: -8, y: -3 },
      handA: { x: -12, y: -5 },
      elbowB: { x: 8, y: -3 },
      handB: { x: 12, y: -5 },
      kneeA: { x: 3, y: 2 },
    },
    returnMix: 0.46,
    returnDeltas: {
      hip: { x: -4, y: 5 },
      spineMid: { x: -3, y: 4 },
      elbowA: { x: 5, y: 6 },
      handA: { x: 8, y: 9 },
      elbowB: { x: -3, y: 6 },
      handB: { x: -5, y: 9 },
      kneeA: { x: 4, y: 3 },
    },
  },
  'svg:active-sphinx': {
    transitionLabel: 'Proyección dorsal',
    transitionCue:
      'Tracciona suavemente con antebrazos alargando el esternón adelante.',
    returnLabel: 'Descenso alargado',
    returnCue: 'Vuelve al suelo buscando longitud desde dedos hasta talones.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -2, y: -4 },
      shoulder: { x: -2, y: -3 },
      elbowA: { x: -5, y: -6 },
      handA: { x: -6, y: -8 },
    },
    returnMix: 0.46,
    returnDeltas: {
      head: { x: 2, y: 4 },
      shoulder: { x: 2, y: 4 },
      spineMid: { x: 0, y: 3 },
      kneeA: { x: 0, y: 4 },
      footA: { x: 0, y: 5 },
    },
  },
  'svg:stalkers-lunge': {
    transitionLabel: 'Avance de cadera',
    transitionCue:
      'Lleva la cadera suave adelante abriendo tobillo y flexor.',
    returnLabel: 'Recolocación activa',
    returnCue: 'Vuelve al centro manteniendo el pie delantero firme en trípode.',
    transitionMix: 0.45,
    transitionDeltas: {
      head: { x: -5, y: 3 },
      shoulder: { x: -5, y: 3 },
      hip: { x: -6, y: 4 },
      kneeA: { x: -6, y: 3 },
    },
    returnMix: 0.52,
    returnDeltas: {
      head: { x: 4, y: -5 },
      shoulder: { x: 4, y: -4 },
      hip: { x: 3, y: -4 },
      elbowA: { x: 3, y: -4 },
      handA: { x: 3, y: -5 },
    },
  },
  'svg:primate-hang': {
    transitionLabel: 'Activación escapular',
    transitionCue:
      'Desciende escápulas lejos de orejas antes de doblar codos.',
    returnLabel: 'Excéntrica axial',
    returnCue:
      'Baja despacio recuperando la descompresión completa de hombros.',
    transitionMix: 0.45,
    transitionDeltas: {
      head: { x: -2, y: -3 },
      shoulder: { x: -2, y: -4 },
      elbowA: { x: -5, y: 2 },
      elbowB: { x: 5, y: 2 },
      footA: { x: -3, y: -2 },
      footB: { x: -3, y: -2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -3, y: 3 },
      shoulder: { x: -2, y: 4 },
      hip: { x: -4, y: 3 },
      kneeA: { x: -4, y: 3 },
      footA: { x: -6, y: 3 },
      kneeB: { x: -4, y: 3 },
      footB: { x: -6, y: 3 },
    },
  },
  'svg:crab-panther': {
    transitionLabel: 'Elevación a mesa',
    transitionCue: 'Empuja suelo con pies y manos elevando caderas en bloque.',
    returnLabel: 'Descenso estable',
    returnCue:
      'Recoge el brazo al apoyo y desciende la pelvis sin hundir hombros.',
    transitionMix: 0.5,
    transitionDeltas: {
      hip: { x: 2, y: -6 },
      spineMid: { x: 2, y: -5 },
      elbowB: { x: -5, y: -9 },
      handB: { x: -8, y: -12 },
    },
    returnMix: 0.46,
    returnDeltas: {
      hip: { x: -2, y: 5 },
      spineMid: { x: -2, y: 4 },
      elbowB: { x: 6, y: 9 },
      handB: { x: 8, y: 13 },
    },
  },
  'svg:spiral-whip': {
    transitionLabel: 'Carga en espiral',
    transitionCue:
      'Inicia el giro desde los pies conectando cadera y caja torácica.',
    returnLabel: 'Recogida al eje',
    returnCue: 'Desacelera la espiral de forma elástica regresando al centro.',
    transitionMix: 0.42,
    transitionDeltas: {
      head: { x: -4, y: 1 },
      shoulder: { x: -5, y: 1 },
      spineMid: { x: -3, y: 0 },
      elbowA: { x: -8, y: -3 },
      handA: { x: -14, y: -5 },
      elbowB: { x: -6, y: 3 },
      handB: { x: -10, y: 5 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: 2, y: 0 },
      shoulder: { x: 2, y: 1 },
      elbowA: { x: 3, y: 6 },
      handA: { x: 5, y: 10 },
      elbowB: { x: -2, y: 4 },
      handB: { x: -3, y: 7 },
    },
  },
  'svg:single-leg-compass': {
    transitionLabel: 'Bisagra controlada',
    transitionCue:
      'Inclina tronco y extiende pierna atrás a la vez como un péndulo.',
    returnLabel: 'Vuelta al trípode',
    returnCue:
      'Recoge cadera erguida sin perder la estabilidad del pie de apoyo.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -3, y: -3 },
      shoulder: { x: -2, y: -2 },
      elbowA: { x: -5, y: -3 },
      handA: { x: -8, y: -5 },
      kneeB: { x: 5, y: -3 },
      footB: { x: 8, y: -5 },
    },
    returnMix: 0.46,
    returnDeltas: {
      head: { x: 4, y: -4 },
      shoulder: { x: 4, y: -3 },
      elbowA: { x: 5, y: 4 },
      handA: { x: 6, y: 6 },
      kneeB: { x: -5, y: 5 },
      footB: { x: -8, y: 8 },
    },
  },
  'svg:turkish-getup': {
    transitionLabel: 'Puente y barrido',
    transitionCue:
      'Empuja el suelo, eleva cadera y desliza la pierna libre atrás.',
    returnLabel: 'Descenso inverso',
    returnCue:
      'Baja controlando la bisagra con la vista fija en el puño vertical.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -2, y: -5 },
      shoulder: { x: -2, y: -5 },
      spineMid: { x: -2, y: -8 },
      hip: { x: -2, y: -10 },
      elbowA: { x: 0, y: -5 },
      handA: { x: 0, y: -5 },
      kneeB: { x: -10, y: -3 },
      footB: { x: -8, y: -2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -3, y: 6 },
      shoulder: { x: -3, y: 6 },
      hip: { x: 3, y: 5 },
      elbowB: { x: -10, y: 6 },
      handB: { x: -16, y: 10 },
    },
  },
  'svg:shin-box-9090': {
    transitionLabel: 'Transición de caderas',
    transitionCue:
      'Abre ambas rodillas con columna alta preparando la extensión.',
    returnLabel: 'Asiento suave',
    returnCue: 'Baja la pelvis con control sin dejarte caer sobre los isquiones.',
    transitionMix: 0.48,
    transitionDeltas: {
      head: { x: 4, y: -3 },
      shoulder: { x: 4, y: -2 },
      elbowA: { x: -5, y: -5 },
      handA: { x: -8, y: -6 },
      kneeA: { x: -6, y: -6 },
      kneeB: { x: 6, y: -5 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -4, y: 4 },
      shoulder: { x: -4, y: 4 },
      hip: { x: 0, y: 5 },
      elbowB: { x: 5, y: 5 },
      handB: { x: 6, y: 8 },
    },
  },
  'svg:contrology-rolldown': {
    transitionLabel: 'Caminata a plancha',
    transitionCue:
      'Manos avanzan en pasos cortos alargando toda la cadena posterior.',
    returnLabel: 'Recogida espinal',
    returnCue:
      'Camina con manos hacia los pies elevando el sacro vértebra a vértebra.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -3, y: -3 },
      shoulder: { x: -3, y: -3 },
      spineMid: { x: 0, y: -8 },
      hip: { x: 2, y: -9 },
      handA: { x: -6, y: 0 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: 4, y: 4 },
      shoulder: { x: 4, y: -2 },
      spineMid: { x: 3, y: -9 },
      hip: { x: 3, y: -10 },
      handA: { x: 8, y: 0 },
      handB: { x: 8, y: 0 },
    },
  },
  'svg:shoulder-bridge': {
    transitionLabel: 'Despegue vertebral',
    transitionCue:
      'Bascula la pelvis y eleva lumbar y dorsal sin abrir costillas.',
    returnLabel: 'Apoyo progresivo',
    returnCue: 'Recoge pierna y deposita dorsal, lumbar y sacro con suavidad.',
    transitionMix: 0.52,
    transitionDeltas: {
      spineMid: { x: 0, y: -4 },
      hip: { x: 0, y: -6 },
      kneeB: { x: -3, y: 6 },
      footB: { x: -8, y: 16 },
    },
    returnMix: 0.45,
    returnDeltas: {
      spineMid: { x: 0, y: 4 },
      hip: { x: 0, y: 6 },
      kneeB: { x: 0, y: 6 },
      footB: { x: -5, y: 12 },
    },
  },
  'svg:side-bend-arch': {
    transitionLabel: 'Empuje lateral',
    transitionCue:
      'Activa hombro de base y despega la cadera en bloque lateral.',
    returnLabel: 'Bajada controlada',
    returnCue: 'Desciende la pelvis despacio sin hundir el hombro de apoyo.',
    transitionMix: 0.5,
    transitionDeltas: {
      hip: { x: 0, y: -5 },
      spineMid: { x: 0, y: -4 },
      elbowB: { x: 6, y: -8 },
      handB: { x: 10, y: -12 },
    },
    returnMix: 0.46,
    returnDeltas: {
      hip: { x: 0, y: 5 },
      spineMid: { x: 0, y: 5 },
      elbowB: { x: 8, y: 8 },
      handB: { x: 12, y: 12 },
    },
  },
  'svg:feline-pigeon-frog': {
    transitionLabel: 'Alargamiento inhalado',
    transitionCue: 'Inhala alargando la columna antes de ceder hacia el suelo.',
    returnLabel: 'Salida serena',
    returnCue: 'Regresa pausadamente dejando que la fascia respire sin tirones.',
    transitionMix: 0.42,
    transitionDeltas: {
      head: { x: -4, y: -4 },
      shoulder: { x: -3, y: -3 },
      spineMid: { x: -2, y: -2 },
      elbowA: { x: -6, y: 3 },
      handA: { x: -8, y: 0 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: 4, y: -6 },
      shoulder: { x: 4, y: -4 },
      elbowA: { x: 6, y: -3 },
      handA: { x: 8, y: 0 },
    },
  },
  'svg:sled-drive': {
    transitionLabel: 'Empuje de pierna',
    transitionCue:
      'Extiende tobillo, rodilla y cadera empujando el carro adelante.',
    returnLabel: 'Recobro de zancada',
    returnCue:
      'Recoge la pierna trasera bajo la cadera sin perder inclinación.',
    transitionMix: 0.52,
    transitionDeltas: {
      head: { x: 2, y: 1 },
      shoulder: { x: 2, y: 1 },
      kneeA: { x: 6, y: -5 },
      footA: { x: 5, y: -5 },
      kneeB: { x: -5, y: 2 },
      footB: { x: -6, y: 0 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -2, y: -1 },
      shoulder: { x: -2, y: -1 },
      kneeA: { x: -8, y: 3 },
      footA: { x: -9, y: 0 },
      kneeB: { x: 9, y: -6 },
      footB: { x: 10, y: -5 },
    },
  },
  'svg:rope-power': {
    transitionLabel: 'Latigazo ascendente',
    transitionCue:
      'Impulsa desde piernas y tronco lanzando la cresta hacia el anclaje.',
    returnLabel: 'Contra-onda alterna',
    returnCue: 'Cambia de brazo con fluidez manteniendo el ritmo constante.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 0, y: -2 },
      shoulder: { x: 0, y: -2 },
      elbowA: { x: 2, y: -6 },
      handA: { x: 3, y: -9 },
      elbowB: { x: -2, y: 5 },
      handB: { x: -2, y: 6 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: 0, y: 2 },
      shoulder: { x: 0, y: 2 },
      hip: { x: 0, y: 3 },
      elbowA: { x: 0, y: 9 },
      handA: { x: 2, y: 12 },
      elbowB: { x: 3, y: -9 },
      handB: { x: 5, y: -13 },
    },
  },
  'svg:rings-control': {
    transitionLabel: 'Depresión escapular',
    transitionCue: 'Empuja anillas hacia abajo estabilizando hombros y core.',
    returnLabel: 'Descenso en eje',
    returnCue: 'Baja manteniendo las anillas pegadas al cuerpo sin tambaleo.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 0, y: -3 },
      shoulder: { x: 0, y: -3 },
      elbowA: { x: -3, y: 2 },
      elbowB: { x: 3, y: 2 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: 0, y: 2 },
      shoulder: { x: 0, y: 2 },
      hip: { x: 0, y: 2 },
      elbowA: { x: 2, y: 2 },
      elbowB: { x: -2, y: 2 },
    },
  },
  'svg:clubbell-spiral': {
    transitionLabel: 'Apertura lateral',
    transitionCue: 'Saca la maza al costado conectando caderas y escápula.',
    returnLabel: 'Cierre a orden',
    returnCue: 'Frena la inercia con antebrazo y core volviendo a costillas.',
    transitionMix: 0.48,
    transitionDeltas: {
      shoulder: { x: 2, y: 0 },
      elbowB: { x: 8, y: 3 },
      handB: { x: 14, y: 5 },
      elbowA: { x: -2, y: 2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      shoulder: { x: -2, y: 0 },
      elbowB: { x: -6, y: 6 },
      handB: { x: -9, y: 10 },
      elbowA: { x: 2, y: 0 },
    },
  },
  'svg:odd-object-carry': {
    transitionLabel: 'Tirón de cadera',
    transitionCue: 'Extiende cadera con potencia acercando la carga al pecho.',
    returnLabel: 'Descenso en bisagra',
    returnCue: 'Lleva cadera atrás acompañando la carga sin redondear lumbar.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 0, y: -2 },
      shoulder: { x: -2, y: -2 },
      hip: { x: 3, y: -3 },
      elbowA: { x: -3, y: -5 },
      handA: { x: -2, y: -6 },
      kneeA: { x: 3, y: 0 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: -2, y: 5 },
      shoulder: { x: -3, y: 5 },
      hip: { x: -6, y: 3 },
      elbowA: { x: 3, y: 6 },
      handA: { x: 5, y: 8 },
      kneeA: { x: -3, y: 2 },
      footA: { x: -8, y: 0 },
    },
  },
  'svg:wooden-staff': {
    transitionLabel: 'Elevación frontal',
    transitionCue: 'Sube el palo con brazos largos y costillas controladas.',
    returnLabel: 'Bajada en arco',
    returnCue: 'Desciende suave por delante sin encoger trapecios.',
    transitionMix: 0.5,
    transitionDeltas: {
      elbowA: { x: -8, y: -2 },
      handA: { x: -12, y: -4 },
      elbowB: { x: 8, y: -2 },
      handB: { x: 12, y: -4 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: 0, y: 1 },
      elbowA: { x: -4, y: 4 },
      handA: { x: -6, y: 6 },
      elbowB: { x: 4, y: 4 },
      handB: { x: 6, y: 6 },
    },
  },
  'svg:parallettes-push': {
    transitionLabel: 'Bajada excéntrica',
    transitionCue:
      'Pliega codos hacia atrás manteniendo muñecas rectas y neutras.',
    returnLabel: 'Empuje vertical',
    returnCue: 'Extiende con control hasta bloquear escápulas arriba.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -3, y: 2 },
      shoulder: { x: -2, y: 3 },
      elbowA: { x: 3, y: 2 },
      elbowB: { x: 3, y: 2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: 2, y: -4 },
      shoulder: { x: 2, y: -4 },
      spineMid: { x: 0, y: -3 },
      elbowA: { x: -3, y: -2 },
    },
  },
  'svg:floor-push': {
    transitionLabel: 'Descenso en bloque',
    transitionCue: 'Acerca pecho al suelo manteniendo glúteos y abdomen firmes.',
    returnLabel: 'Empuje fluido',
    returnCue:
      'Empuja el suelo en una sola unidad recuperando la plancha alta.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: -3, y: 3 },
      shoulder: { x: -2, y: 4 },
      elbowA: { x: 4, y: 2 },
      elbowB: { x: 4, y: 2 },
    },
    returnMix: 0.48,
    returnDeltas: {
      head: { x: 2, y: -4 },
      shoulder: { x: 2, y: -4 },
      spineMid: { x: 0, y: -4 },
      hip: { x: 0, y: -3 },
    },
  },
  'svg:hill-sprint': {
    transitionLabel: 'Ataque de rodilla',
    transitionCue:
      'Eleva rodilla delantera con braceo vigoroso contra la pendiente.',
    returnLabel: 'Recobro reactivo',
    returnCue: 'Recoge rápido la pierna trasera preparando el siguiente apoyo.',
    transitionMix: 0.5,
    transitionDeltas: {
      elbowA: { x: 5, y: -6 },
      handA: { x: 6, y: -8 },
      elbowB: { x: -5, y: 5 },
      handB: { x: -6, y: 6 },
      kneeA: { x: 6, y: -8 },
      footA: { x: 3, y: -8 },
    },
    returnMix: 0.48,
    returnDeltas: {
      elbowA: { x: -9, y: 6 },
      handA: { x: -13, y: 9 },
      elbowB: { x: 10, y: -6 },
      handB: { x: 13, y: -9 },
      kneeA: { x: -9, y: 8 },
      footA: { x: -12, y: 9 },
      kneeB: { x: 12, y: -9 },
      footB: { x: 12, y: -8 },
    },
  },
  'svg:flat-sprint': {
    transitionLabel: 'Impulso y braceo',
    transitionCue:
      'Empuja el suelo atrás mientras brazo y rodilla opuestos lanzan.',
    returnLabel: 'Zarpa y recobro',
    returnCue:
      'Recoge talón alto y busca el siguiente apoyo justo bajo la cadera.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 2, y: -2 },
      shoulder: { x: 2, y: -2 },
      elbowA: { x: 5, y: -5 },
      handA: { x: 6, y: -6 },
      kneeA: { x: 6, y: -6 },
      footA: { x: 3, y: -6 },
      kneeB: { x: -4, y: 2 },
      footB: { x: -7, y: -3 },
    },
    returnMix: 0.48,
    returnDeltas: {
      elbowA: { x: -10, y: 8 },
      handA: { x: -14, y: 12 },
      elbowB: { x: 12, y: -8 },
      handB: { x: 16, y: -12 },
      kneeA: { x: -12, y: 8 },
      footA: { x: -16, y: 9 },
      kneeB: { x: 13, y: -9 },
      footB: { x: 14, y: -9 },
    },
  },
  'svg:wall-mobility': {
    transitionLabel: 'Deslizamiento arriba',
    transitionCue:
      'Desliza manos suave manteniendo costillas bajas y cuello largo.',
    returnLabel: 'Encaje escapular',
    returnCue:
      'Desciende codos sintiendo las escápulas deslizar hacia abajo.',
    transitionMix: 0.5,
    transitionDeltas: {
      elbowA: { x: 2, y: -5 },
      handA: { x: 0, y: -6 },
      elbowB: { x: 2, y: -5 },
      handB: { x: 0, y: -6 },
    },
    returnMix: 0.48,
    returnDeltas: {
      shoulder: { x: -2, y: 2 },
      elbowA: { x: -3, y: 6 },
      handA: { x: 0, y: 5 },
      elbowB: { x: -3, y: 6 },
      handB: { x: 0, y: 5 },
    },
  },
  'svg:frogger-squat': {
    transitionLabel: 'Salto de pies al frente',
    transitionCue: 'Impulsa ambos pies adelante por fuera de las manos sin perder soporte.',
    returnLabel: 'Retorno a plancha',
    returnCue: 'Extiende ambas piernas atrás aterrizando en plancha sólida.',
    transitionMix: 0.5,
    transitionDeltas: { kneeA: { x: -8, y: -10 }, footA: { x: -8, y: -12 } },
    returnMix: 0.5,
    returnDeltas: { kneeA: { x: 8, y: -8 }, footA: { x: 8, y: -10 } },
  },
  'svg:burpee-flow': {
    transitionLabel: 'Extensión a plancha',
    transitionCue: 'Apoya manos y extiende atrás controlando el descenso en bloque.',
    returnLabel: 'Salto vertical limpio',
    returnCue: 'Recoge pies planos y despega arriba con brazos extendidos.',
    transitionMix: 0.5,
    transitionDeltas: { hip: { x: 0, y: 6 } },
    returnMix: 0.5,
    returnDeltas: { hip: { x: 0, y: -6 } },
  },
  'svg:sprawl-reaction': {
    transitionLabel: 'Plancha alta sólida',
    transitionCue: 'Lanza piernas atrás bloqueando abdomen sin hundir lumbar.',
    returnLabel: 'Extensión erguida',
    returnCue: 'Recoge pies firmes e incorpórate erguido sin salto vertical.',
    transitionMix: 0.5,
    transitionDeltas: { hip: { x: 0, y: 4 } },
    returnMix: 0.5,
    returnDeltas: { hip: { x: 0, y: -4 } },
  },
  'svg:directional-pogo': {
    transitionLabel: 'Rebote lateral',
    transitionCue: 'Impulso elástico breve sobre metatarsos desplazando lateralmente.',
    returnLabel: 'Regreso elástico',
    returnCue: 'Rebota al centro y al lado contrario manteniendo tobillos reactivos.',
    transitionMix: 0.5,
    transitionDeltas: { hip: { x: 0, y: -12 }, footA: { x: 0, y: -14 }, footB: { x: 0, y: -14 } },
    returnMix: 0.5,
    returnDeltas: { hip: { x: 0, y: -10 }, footA: { x: 0, y: -12 }, footB: { x: 0, y: -12 } },
  },
  'svg:freeletics-squat': {
    transitionLabel: 'Descenso controlado',
    transitionCue: 'Lleva la cadera atrás y extiende brazos al frente sin tocar piernas.',
    returnLabel: 'Empuje desde talones',
    returnCue: 'Sube con espalda neutra hasta extender por completo caderas y rodillas.',
    transitionMix: 0.48,
    transitionDeltas: {
      hip: { x: -4, y: 4 },
      elbowA: { x: 8, y: -4 },
      handA: { x: 14, y: -6 },
      elbowB: { x: 8, y: -4 },
      handB: { x: 14, y: -6 },
    },
    returnMix: 0.52,
    returnDeltas: {
      hip: { x: 2, y: -4 },
      shoulder: { x: 2, y: -4 },
      head: { x: 2, y: -4 },
    },
  },
  'svg:cossack-squat': {
    transitionLabel: 'Traslado lateral',
    transitionCue: 'Desplaza el peso sobre el talón abriendo la rodilla en línea.',
    returnLabel: 'Cruce bajo controlado',
    returnCue: 'Regresa al eje manteniendo pecho erguido antes de cambiar de lado.',
    transitionMix: 0.5,
    transitionDeltas: { hip: { x: -4, y: 4 } },
    returnMix: 0.5,
    returnDeltas: { hip: { x: 4, y: -4 } },
  },
  'svg:pullup-strict': {
    transitionLabel: 'Tracción vertical',
    transitionCue: 'Deprime escápulas y tira llevando codos abajo hacia las costillas.',
    returnLabel: 'Descenso excéntrico',
    returnCue: 'Baja despacio hasta extender completamente los brazos en cuelgue.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 0, y: -4 },
      shoulder: { x: 0, y: -4 },
      elbowA: { x: -5, y: 4 },
      elbowB: { x: 5, y: 4 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: 0, y: 5 },
      shoulder: { x: 0, y: 5 },
      hip: { x: 0, y: 4 },
    },
  },
  'svg:hanging-leg-raise': {
    transitionLabel: 'Elevación pélvica',
    transitionCue: 'Enrolla el pubis hacia el esternón elevando piernas sin balanceo.',
    returnLabel: 'Bajada controlada',
    returnCue: 'Desciende piernas despacio frenando el péndulo con el core.',
    transitionMix: 0.48,
    transitionDeltas: {
      kneeA: { x: 8, y: -6 },
      footA: { x: 10, y: -4 },
      kneeB: { x: 6, y: -6 },
      footB: { x: 8, y: -4 },
    },
    returnMix: 0.52,
    returnDeltas: {
      kneeA: { x: -4, y: 6 },
      footA: { x: -4, y: 6 },
      kneeB: { x: -4, y: 6 },
      footB: { x: -4, y: 6 },
    },
  },
  'svg:hindu-dive': {
    transitionLabel: 'Barrido rasante',
    transitionCue: 'Flexiona codos pasando pecho y cabeza muy cerca del suelo.',
    returnLabel: 'Retorno a V invertida',
    returnCue: 'Empuja el suelo atrás elevando caderas de nuevo a V invertida.',
    transitionMix: 0.52,
    transitionDeltas: {
      head: { x: -8, y: 24 },
      shoulder: { x: -6, y: 26 },
      spineMid: { x: -4, y: 18 },
      elbowA: { x: 10, y: 8 },
      elbowB: { x: 10, y: 8 },
    },
    returnMix: 0.48,
    returnDeltas: {
      hip: { x: 4, y: -22 },
      spineMid: { x: 4, y: -14 },
      shoulder: { x: 6, y: -8 },
      head: { x: 8, y: -4 },
    },
  },
  'svg:forearm-quadruped': {
    transitionLabel: 'Desplazamiento atrás',
    transitionCue: 'Empuja suave con los antebrazos llevando caderas hacia talones.',
    returnLabel: 'Avance sobre codos',
    returnCue: 'Regresa hombros sobre codos con columna neutra y muñecas libres.',
    transitionMix: 0.5,
    transitionDeltas: { spineMid: { x: 2, y: -4 }, hip: { x: 4, y: -2 } },
    returnMix: 0.5,
    returnDeltas: { spineMid: { x: -4, y: 2 }, hip: { x: -4, y: -2 } },
  },
  'svg:bird-dog-reach': {
    transitionLabel: 'Alargue cruzado',
    transitionCue: 'Extiende brazo y pierna opuestos en línea recta sin girar pelvis.',
    returnLabel: 'Recogida al centro',
    returnCue: 'Regresa al apoyo estable manteniendo abdomen conectado.',
    transitionMix: 0.5,
    transitionDeltas: { handA: { x: -8, y: -4 }, footB: { x: 8, y: -6 } },
    returnMix: 0.5,
    returnDeltas: { handA: { x: 4, y: 6 }, footB: { x: -4, y: 6 } },
  },
  'svg:mountain-climbers': {
    transitionLabel: 'Impulso de rodilla',
    transitionCue: 'Trae la rodilla hacia el pecho con cadera baja y estable.',
    returnLabel: 'Cambio veloz',
    returnCue: 'Extiende atrás y lanza la rodilla opuesta sin rebotar la espalda.',
    transitionMix: 0.5,
    transitionDeltas: { kneeA: { x: -6, y: -4 }, footA: { x: -6, y: -6 } },
    returnMix: 0.5,
    returnDeltas: { kneeA: { x: 6, y: 2 }, footA: { x: 6, y: 2 } },
  },
  'svg:jackknife-vup': {
    transitionLabel: 'Cierre simultáneo',
    transitionCue: 'Eleva tronco y piernas rectas a la vez desde el centro abdominal.',
    returnLabel: 'Desenrollado lumbar',
    returnCue: 'Desciende controlado apoyando la espalda sin perder tensión.',
    transitionMix: 0.5,
    transitionDeltas: {
      head: { x: 4, y: -8 },
      handA: { x: 8, y: -12 },
      footA: { x: -8, y: -12 },
    },
    returnMix: 0.5,
    returnDeltas: {
      head: { x: -4, y: 6 },
      handA: { x: -8, y: 10 },
      footA: { x: 8, y: 10 },
    },
  },
  'svg:dead-bug-supine': {
    transitionLabel: 'Extensión controlada',
    transitionCue: 'Alarga brazo y pierna opuestos manteniendo la lumbar pegada al suelo.',
    returnLabel: 'Vuelta a 90°-90°',
    returnCue: 'Regresa a la mesa supina manteniendo costillas bajas.',
    transitionMix: 0.5,
    transitionDeltas: { handA: { x: -6, y: 4 }, footB: { x: 6, y: 4 } },
    returnMix: 0.5,
    returnDeltas: { handA: { x: 4, y: -4 }, footB: { x: -4, y: -4 } },
  },
  'svg:plyo-split-lunge': {
    transitionLabel: 'Cambio en el aire',
    transitionCue: 'Despega vertical cambiando de pierna en vuelo con braceo coordinado.',
    returnLabel: 'Recepción silenciosa',
    returnCue: 'Aterriza suave con torso erguido y rodilla delantera alineada.',
    transitionMix: 0.5,
    transitionDeltas: { hip: { x: 0, y: -12 } },
    returnMix: 0.5,
    returnDeltas: { hip: { x: 0, y: 8 } },
  },
}

/** Escenas frontales centradas en x ≈ 110 donde alternar Der/Izq refleja el eje horizontal */
const FRONTAL_MIRROR_SCENES: ReadonlySet<MediaSceneId> = new Set([
  'svg:spiral-whip',
  'svg:shin-box-9090',
  'svg:deep-squat-uncoil',
  'svg:cossack-squat',
  'svg:directional-pogo',
  'svg:primate-hang',
  'svg:clubbell-spiral',
])

/** Escenas donde las manos sujetan un aparato fijo/acoplado y solo alternan las piernas */
const LEGS_ONLY_ALTERNATING_SCENES: ReadonlySet<MediaSceneId> = new Set([
  'svg:sled-drive',
  'svg:odd-object-carry',
  'svg:parallettes-push',
  'svg:contrology-rolldown',
  'svg:shoulder-bridge',
  'svg:mountain-climbers',
  'svg:forearm-quadruped',
])

const JOINT_KEYS: readonly (keyof InterpolatedStickPose)[] = [
  'head',
  'shoulder',
  'spineMid',
  'hip',
  'elbowA',
  'handA',
  'elbowB',
  'handB',
  'kneeA',
  'footA',
  'kneeB',
  'footB',
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function clampPoint(point: Point2D): Point2D {
  return {
    x: roundCoord(clamp(point.x, SVG_SAFE_MIN_X, SVG_SAFE_MAX_X)),
    y: roundCoord(clamp(point.y, SVG_SAFE_MIN_Y, SVG_SAFE_MAX_Y)),
  }
}

function clampPointWithRadius(point: Point2D, radius: number): Point2D {
  const pad = Math.max(4, Math.ceil(radius) + 4)
  return {
    x: roundCoord(clamp(point.x, pad, SVG_VIEWBOX_WIDTH - pad)),
    y: roundCoord(clamp(point.y, pad, SVG_VIEWBOX_HEIGHT - pad)),
  }
}

function clampCanvasPoint(point: Point2D): Point2D {
  return {
    x: roundCoord(clamp(point.x, 4, SVG_VIEWBOX_WIDTH - 4)),
    y: roundCoord(clamp(point.y, 4, SVG_VIEWBOX_HEIGHT - 4)),
  }
}

function extractPose(frame: StickPoseFrame): InterpolatedStickPose {
  return {
    head: clampPoint(frame.head),
    shoulder: clampPoint(frame.shoulder),
    spineMid: clampPoint(frame.spineMid),
    hip: clampPoint(frame.hip),
    elbowA: clampPoint(frame.elbowA),
    handA: clampPoint(frame.handA),
    elbowB: clampPoint(frame.elbowB),
    handB: clampPoint(frame.handB),
    kneeA: clampPoint(frame.kneeA),
    footA: clampPoint(frame.footA),
    kneeB: clampPoint(frame.kneeB),
    footB: clampPoint(frame.footB),
  }
}

function buildOffsetPose(
  poseA: InterpolatedStickPose,
  poseB: InterpolatedStickPose,
  mix: number,
  deltas: PoseDeltas,
): InterpolatedStickPose {
  const result = {} as Record<keyof InterpolatedStickPose, Point2D>
  for (const key of JOINT_KEYS) {
    const delta = deltas[key]
    result[key] = clampPoint({
      x: lerp(poseA[key].x, poseB[key].x, mix) + (delta?.x ?? 0),
      y: lerp(poseA[key].y, poseB[key].y, mix) + (delta?.y ?? 0),
    })
  }
  return result as InterpolatedStickPose
}

/**
 * Construye una postura neutra centrada de transición entre el pico Derecho y el pico Izquierdo
 * en ejercicios alternos: iguala las distancias de recorrido en las 4 fases (evitando tirones
 * asimétricos) y eleva ligeramente la pierna en vuelo para despegarla del suelo con naturalidad.
 */
function buildAlternatingCrossoverPose(
  baseStart: InterpolatedStickPose,
  rightPeak: InterpolatedStickPose,
  leftPeak: InterpolatedStickPose,
  nextLead: 'right' | 'left',
): InterpolatedStickPose {
  const torsoKeys: readonly (keyof InterpolatedStickPose)[] = [
    'head',
    'shoulder',
    'spineMid',
    'hip',
  ]
  const result = {} as Record<keyof InterpolatedStickPose, Point2D>

  for (const key of torsoKeys) {
    const midX = (rightPeak[key].x + leftPeak[key].x) * 0.5
    const midY = (rightPeak[key].y + leftPeak[key].y) * 0.5
    result[key] = clampPoint({
      x: lerp(midX, baseStart[key].x, 0.55),
      y: lerp(midY, baseStart[key].y, 0.7),
    })
  }

  const limbKeys: readonly (keyof InterpolatedStickPose)[] = [
    'elbowA',
    'handA',
    'elbowB',
    'handB',
    'kneeA',
    'footA',
    'kneeB',
    'footB',
  ]

  for (const key of limbKeys) {
    const midX = (rightPeak[key].x + leftPeak[key].x) * 0.5
    const midY = (rightPeak[key].y + leftPeak[key].y) * 0.5
    const swingSpan = Math.hypot(
      rightPeak[key].x - leftPeak[key].x,
      rightPeak[key].y - leftPeak[key].y,
    )
    // Si la extremidad recorre gran amplitud entre Der e Izq (zancada, sprint, gateo),
    // pasa exactamente por el punto medio geométrico para repartir la velocidad al 50/50.
    const centerWeight = clamp(swingSpan / 32, 0.4, 1)
    const isRightChain = key.endsWith('A')
    const isLowerLimb = key.startsWith('knee') || key.startsWith('foot')
    const isSwingingNow =
      (nextLead === 'right' && isRightChain) ||
      (nextLead === 'left' && !isRightChain)
    const swingClearanceY =
      isLowerLimb && swingSpan > 18 ? (isSwingingNow ? -4.5 : 0.5) : 0
    const leadBias = isSwingingNow ? 0.06 : -0.06

    result[key] = clampPoint({
      x:
        lerp(baseStart[key].x, midX, centerWeight) +
        (rightPeak[key].x - leftPeak[key].x) * leadBias * 0.4,
      y: lerp(baseStart[key].y, midY, centerWeight) + swingClearanceY,
    })
  }

  return result as InterpolatedStickPose
}
/**
 * Construye la postura complementaria liderada por el Lado Izquierdo (Izq) para
 * ejercicios alternos, haciendo visible en el propio gesto el cambio Der <-> Izq.
 */
function buildLeftLeadingCounterpartPose(
  rightPeak: InterpolatedStickPose,
  baseStart: InterpolatedStickPose,
  sceneId: MediaSceneId,
): InterpolatedStickPose {
  if (sceneId === 'svg:wooden-staff') {
    // Espiral diagonal con palo manteniendo handA a la izquierda y handB a la derecha sin cruzar
    return {
      ...rightPeak,
      shoulder: clampPoint({ x: 106, y: rightPeak.shoulder.y }),
      elbowA: clampPoint({ x: rightPeak.elbowA.x - 4, y: rightPeak.elbowA.y + 12 }),
      handA: clampPoint({ x: rightPeak.handA.x - 4, y: rightPeak.handA.y + 16 }),
      elbowB: clampPoint({ x: rightPeak.elbowB.x + 2, y: rightPeak.elbowB.y - 4 }),
      handB: clampPoint({ x: rightPeak.handB.x, y: Math.max(12, rightPeak.handB.y - 4) }),
    }
  }

  if (FRONTAL_MIRROR_SCENES.has(sceneId)) {
    const mirrorX = (pt: Point2D): Point2D =>
      clampPoint({ x: SVG_VIEWBOX_WIDTH - pt.x, y: pt.y })
    return {
      head: mirrorX(rightPeak.head),
      shoulder: mirrorX(rightPeak.shoulder),
      spineMid: mirrorX(rightPeak.spineMid),
      hip: mirrorX(rightPeak.hip),
      elbowA: mirrorX(rightPeak.elbowB),
      handA: mirrorX(rightPeak.handB),
      elbowB: mirrorX(rightPeak.elbowA),
      handB: mirrorX(rightPeak.handA),
      kneeA: mirrorX(rightPeak.kneeB),
      footA: mirrorX(rightPeak.footB),
      kneeB: mirrorX(rightPeak.kneeA),
      footB: mirrorX(rightPeak.footA),
    }
  }

  if (LEGS_ONLY_ALTERNATING_SCENES.has(sceneId)) {
    const swappedLegs: InterpolatedStickPose = {
      ...rightPeak,
      kneeA: rightPeak.kneeB,
      footA: rightPeak.footB,
      kneeB: rightPeak.kneeA,
      footB: rightPeak.footA,
    }
    // Si las dos piernas eran casi simétricas en el fotograma base, acentúa el paso alterno
    if (
      Math.hypot(
        rightPeak.kneeA.x - rightPeak.kneeB.x,
        rightPeak.kneeA.y - rightPeak.kneeB.y,
      ) < 8
    ) {
      return {
        ...swappedLegs,
        kneeB: clampPoint({
          x: baseStart.kneeB.x - 14,
          y: baseStart.kneeB.y - 10,
        }),
        footB: clampPoint({
          x: baseStart.footB.x - 10,
          y: Math.min(132, baseStart.footB.y - 4),
        }),
      }
    }
    return swappedLegs
  }

  if (sceneId === 'svg:floor-push') {
    // Flexión Spiderman / plancha alterna: rodilla izquierda avanza hacia el codo izquierdo
    return {
      ...rightPeak,
      elbowA: baseStart.elbowA,
      handA: baseStart.handA,
      kneeB: clampPoint({ x: rightPeak.hip.x - 22, y: rightPeak.hip.y - 4 }),
      footB: clampPoint({ x: rightPeak.hip.x + 6, y: 124 }),
    }
  }

  // Perfil sagital general (sprint, zancada, gateo, cuerda, nado, bird-dog, volteo): intercambia cadenas A <-> B
  return {
    ...rightPeak,
    elbowA: rightPeak.elbowB,
    handA: rightPeak.handB,
    elbowB: rightPeak.elbowA,
    handB: rightPeak.handA,
    kneeA: rightPeak.kneeB,
    footA: rightPeak.footB,
    kneeB: rightPeak.kneeA,
    footB: rightPeak.footA,
  }
}

/**
 * Interpolación cúbica periódica de Hermite con tangentes monótonas (Fritsch-Carlson cíclico)
 * para cualquier número de nodos periódicos (4 en ciclos estándar, 8 en ciclos completos de salto):
 * - C1 continua en todos los nodos y en el empalme u = 0 ≡ 1.
 * - Desacelera orgánicamente (derivada 0) en los extremos de movimiento
 *   evitando rebotes artificiales o hundimiento bajo el suelo.
 */
function computeMonotoneCyclicTangents(values: readonly number[]): number[] {
  const n = values.length
  const deltas = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    deltas[i] = values[(i + 1) % n] - values[i]
  }

  const tangents = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    const dPrev = deltas[(i - 1 + n) % n]
    const dNext = deltas[i]
    if (dPrev * dNext <= 0) {
      tangents[i] = 0
    } else {
      const harmonic = (2 * dPrev * dNext) / (dPrev + dNext)
      const maxSlope = 2.4 * Math.min(Math.abs(dPrev), Math.abs(dNext))
      tangents[i] = clamp(harmonic, -maxSlope, maxSlope)
    }
  }
  return tangents
}

function evalCubicHermite(
  p1: number,
  p2: number,
  m1: number,
  m2: number,
  t: number,
): number {
  const t2 = t * t
  const t3 = t2 * t
  const h00 = 2 * t3 - 3 * t2 + 1
  const h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2
  const h11 = t3 - t2
  return h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2
}

/**
 * Curva temporal C∞ periódica ease-in-out calibrada por familia biomecánica.
 * Garantiza derivada estrictamente positiva y continuidad exacta en u = 0 ≡ 1.
 */
function warpPeriodicCyclePhase(
  u: number,
  profile: TempoProfile,
  isAlternating: boolean,
  isJumpTrajectory: boolean,
): number {
  const norm = normalizeCyclePhase(u)
  if (isJumpTrajectory) {
    // Trayectoria de salto de 8 nodos ya modela físicamente carga -> vuelo -> aterrizaje -> retorno
    return normalizeCyclePhase(norm - Math.sin(2 * Math.PI * norm) * 0.01)
  }
  if (isAlternating && (profile === 'elastic' || profile === 'athletic')) {
    return normalizeCyclePhase(norm - Math.sin(4 * Math.PI * norm) * 0.012)
  }
  if (profile === 'parasympathetic') {
    return normalizeCyclePhase(norm - Math.sin(4 * Math.PI * norm) * 0.036)
  }
  if (profile === 'controlled') {
    return normalizeCyclePhase(norm - Math.sin(4 * Math.PI * norm) * 0.026)
  }
  if (profile === 'elastic') {
    return normalizeCyclePhase(norm + Math.sin(2 * Math.PI * norm) * 0.022)
  }
  return normalizeCyclePhase(norm - Math.sin(4 * Math.PI * norm) * 0.018)
}

function interpolateCyclicPoses(
  poses: readonly InterpolatedStickPose[],
  cyclePhase: number,
  profile: TempoProfile,
  isAlternating: boolean,
  isJumpTrajectory = false,
): InterpolatedStickPose {
  const count = poses.length
  const warped = warpPeriodicCyclePhase(
    cyclePhase,
    profile,
    isAlternating,
    isJumpTrajectory,
  )
  const scaled = warped * count
  const seg = Math.floor(scaled) % count
  const localT = scaled - Math.floor(scaled)
  const nextSeg = (seg + 1) % count

  const result = {} as Record<keyof InterpolatedStickPose, Point2D>
  for (const key of JOINT_KEYS) {
    const xs = poses.map((pose) => pose[key].x)
    const ys = poses.map((pose) => pose[key].y)
    const mx = computeMonotoneCyclicTangents(xs)
    const my = computeMonotoneCyclicTangents(ys)

    result[key] = clampPoint({
      x: evalCubicHermite(xs[seg], xs[nextSeg], mx[seg], mx[nextSeg], localT),
      y: evalCubicHermite(ys[seg], ys[nextSeg], my[seg], my[nextSeg], localT),
    })
  }
  return result as InterpolatedStickPose
}

/**
 * Ciclo biomecánico real en 8 nodos para saltos horizontales / saltos de rana (`svg:broad-jump`):
 * 0 Carga profunda en marca de salida (x≈66) -> 1 Impulso explosivo -> 2 Despegue diagonal ->
 * 3 Elevación aérea -> 4 Apogeo aéreo con rodillas recogidas adelante (y pies ≈ 96, 36 px de vuelo) ->
 * 5 Contacto delantero -> 6 Recepción en sentadilla profunda (x≈146, suelo) -> 7 Retorno fluido por el suelo.
 */
const BROAD_JUMP_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: Preparación / Carga profunda en suelo (marca salida x=66)
  {
    head: { x: 92, y: 56 },
    shoulder: { x: 82, y: 70 },
    spineMid: { x: 70, y: 84 },
    hip: { x: 58, y: 98 },
    elbowA: { x: 64, y: 76 },
    handA: { x: 52, y: 82 },
    elbowB: { x: 70, y: 80 },
    handB: { x: 58, y: 86 },
    kneeA: { x: 82, y: 108 },
    footA: { x: 66, y: 132 },
    kneeB: { x: 88, y: 108 },
    footB: { x: 74, y: 132 },
  },
  // 1: Impulso inicial abriendo cadera y lanzando brazos adelante
  {
    head: { x: 112, y: 38 },
    shoulder: { x: 102, y: 52 },
    spineMid: { x: 90, y: 66 },
    hip: { x: 78, y: 80 },
    elbowA: { x: 108, y: 60 },
    handA: { x: 116, y: 52 },
    elbowB: { x: 104, y: 64 },
    handB: { x: 112, y: 58 },
    kneeA: { x: 86, y: 106 },
    footA: { x: 70, y: 130 },
    kneeB: { x: 92, y: 106 },
    footB: { x: 76, y: 130 },
  },
  // 2: Despegue en triple extensión saliendo del suelo
  {
    head: { x: 134, y: 26 },
    shoulder: { x: 124, y: 40 },
    spineMid: { x: 114, y: 54 },
    hip: { x: 102, y: 68 },
    elbowA: { x: 142, y: 36 },
    handA: { x: 158, y: 26 },
    elbowB: { x: 136, y: 42 },
    handB: { x: 152, y: 34 },
    kneeA: { x: 94, y: 92 },
    footA: { x: 80, y: 114 },
    kneeB: { x: 100, y: 94 },
    footB: { x: 88, y: 116 },
  },
  // 3: Fase aérea ascendente con piernas empezando a recogerse
  {
    head: { x: 144, y: 20 },
    shoulder: { x: 134, y: 34 },
    spineMid: { x: 124, y: 46 },
    hip: { x: 114, y: 58 },
    elbowA: { x: 152, y: 36 },
    handA: { x: 168, y: 38 },
    elbowB: { x: 146, y: 42 },
    handB: { x: 162, y: 46 },
    kneeA: { x: 130, y: 74 },
    footA: { x: 114, y: 94 },
    kneeB: { x: 124, y: 78 },
    footB: { x: 108, y: 98 },
  },
  // 4: Apogeo de vuelo con rodillas proyectadas adelante (pies a ~36 px del suelo)
  {
    head: { x: 152, y: 24 },
    shoulder: { x: 142, y: 38 },
    spineMid: { x: 132, y: 50 },
    hip: { x: 122, y: 62 },
    elbowA: { x: 160, y: 48 },
    handA: { x: 176, y: 56 },
    elbowB: { x: 154, y: 54 },
    handB: { x: 170, y: 62 },
    kneeA: { x: 146, y: 78 },
    footA: { x: 138, y: 96 },
    kneeB: { x: 140, y: 80 },
    footB: { x: 132, y: 98 },
  },
  // 5: Toma de contacto delantera amortiguando en marca de llegada (x=146)
  {
    head: { x: 158, y: 44 },
    shoulder: { x: 148, y: 58 },
    spineMid: { x: 138, y: 72 },
    hip: { x: 128, y: 86 },
    elbowA: { x: 160, y: 68 },
    handA: { x: 170, y: 76 },
    elbowB: { x: 154, y: 72 },
    handB: { x: 164, y: 80 },
    kneeA: { x: 154, y: 104 },
    footA: { x: 146, y: 128 },
    kneeB: { x: 148, y: 104 },
    footB: { x: 140, y: 128 },
  },
  // 6: Recepción silenciosa en sentadilla profunda / rana (pies firmes en suelo)
  {
    head: { x: 156, y: 58 },
    shoulder: { x: 146, y: 72 },
    spineMid: { x: 136, y: 86 },
    hip: { x: 126, y: 100 },
    elbowA: { x: 156, y: 78 },
    handA: { x: 164, y: 84 },
    elbowB: { x: 150, y: 82 },
    handB: { x: 158, y: 88 },
    kneeA: { x: 156, y: 108 },
    footA: { x: 146, y: 132 },
    kneeB: { x: 148, y: 108 },
    footB: { x: 138, y: 132 },
  },
  // 7: Recuperación erguida y retorno controlado por el suelo hacia marca de salida
  {
    head: { x: 114, y: 36 },
    shoulder: { x: 108, y: 52 },
    spineMid: { x: 102, y: 68 },
    hip: { x: 96, y: 84 },
    elbowA: { x: 106, y: 74 },
    handA: { x: 106, y: 84 },
    elbowB: { x: 112, y: 74 },
    handB: { x: 112, y: 84 },
    kneeA: { x: 112, y: 108 },
    footA: { x: 106, y: 132 },
    kneeB: { x: 120, y: 108 },
    footB: { x: 114, y: 132 },
  },
]

/**
 * Ciclo biomecánico real en 8 nodos para saltos elásticos verticales (`svg:adumu-spring`):
 * 0 Carga en metatarsos -> 1 Impulso -> 2 Despegue -> 3 Elevación ->
 * 4 Fase aérea vertical clara (pies a 36 px del suelo) -> 5 Descenso -> 6 Recepción suave -> 7 Rebobinado.
 */
const ADUMU_JUMP_WAYPOINTS: readonly InterpolatedStickPose[] = [
  {
    head: { x: 110, y: 34 },
    shoulder: { x: 110, y: 52 },
    spineMid: { x: 110, y: 72 },
    hip: { x: 110, y: 90 },
    elbowA: { x: 96, y: 72 },
    handA: { x: 92, y: 90 },
    elbowB: { x: 124, y: 72 },
    handB: { x: 128, y: 90 },
    kneeA: { x: 102, y: 110 },
    footA: { x: 104, y: 132 },
    kneeB: { x: 118, y: 110 },
    footB: { x: 116, y: 132 },
  },
  {
    head: { x: 110, y: 26 },
    shoulder: { x: 110, y: 44 },
    spineMid: { x: 110, y: 64 },
    hip: { x: 110, y: 82 },
    elbowA: { x: 95, y: 64 },
    handA: { x: 92, y: 82 },
    elbowB: { x: 125, y: 64 },
    handB: { x: 128, y: 82 },
    kneeA: { x: 104, y: 104 },
    footA: { x: 104, y: 130 },
    kneeB: { x: 116, y: 104 },
    footB: { x: 116, y: 130 },
  },
  {
    head: { x: 110, y: 18 },
    shoulder: { x: 110, y: 34 },
    spineMid: { x: 110, y: 52 },
    hip: { x: 110, y: 70 },
    elbowA: { x: 95, y: 52 },
    handA: { x: 93, y: 70 },
    elbowB: { x: 125, y: 52 },
    handB: { x: 127, y: 70 },
    kneeA: { x: 105, y: 92 },
    footA: { x: 105, y: 114 },
    kneeB: { x: 115, y: 92 },
    footB: { x: 115, y: 114 },
  },
  {
    head: { x: 110, y: 15 },
    shoulder: { x: 110, y: 30 },
    spineMid: { x: 110, y: 46 },
    hip: { x: 110, y: 62 },
    elbowA: { x: 94, y: 46 },
    handA: { x: 92, y: 64 },
    elbowB: { x: 126, y: 46 },
    handB: { x: 128, y: 64 },
    kneeA: { x: 105, y: 82 },
    footA: { x: 105, y: 102 },
    kneeB: { x: 115, y: 82 },
    footB: { x: 115, y: 102 },
  },
  {
    head: { x: 110, y: 15 },
    shoulder: { x: 110, y: 29 },
    spineMid: { x: 110, y: 44 },
    hip: { x: 110, y: 58 },
    elbowA: { x: 93, y: 44 },
    handA: { x: 91, y: 60 },
    elbowB: { x: 127, y: 44 },
    handB: { x: 129, y: 60 },
    kneeA: { x: 105, y: 78 },
    footA: { x: 105, y: 96 },
    kneeB: { x: 115, y: 78 },
    footB: { x: 115, y: 96 },
  },
  {
    head: { x: 110, y: 19 },
    shoulder: { x: 110, y: 35 },
    spineMid: { x: 110, y: 52 },
    hip: { x: 110, y: 69 },
    elbowA: { x: 95, y: 52 },
    handA: { x: 93, y: 70 },
    elbowB: { x: 125, y: 52 },
    handB: { x: 127, y: 70 },
    kneeA: { x: 105, y: 91 },
    footA: { x: 105, y: 112 },
    kneeB: { x: 115, y: 91 },
    footB: { x: 115, y: 112 },
  },
  {
    head: { x: 110, y: 36 },
    shoulder: { x: 110, y: 54 },
    spineMid: { x: 110, y: 74 },
    hip: { x: 110, y: 92 },
    elbowA: { x: 97, y: 74 },
    handA: { x: 93, y: 92 },
    elbowB: { x: 123, y: 74 },
    handB: { x: 127, y: 92 },
    kneeA: { x: 102, y: 111 },
    footA: { x: 104, y: 132 },
    kneeB: { x: 118, y: 111 },
    footB: { x: 116, y: 132 },
  },
  {
    head: { x: 110, y: 35 },
    shoulder: { x: 110, y: 53 },
    spineMid: { x: 110, y: 73 },
    hip: { x: 110, y: 91 },
    elbowA: { x: 96, y: 73 },
    handA: { x: 92, y: 91 },
    elbowB: { x: 124, y: 73 },
    handB: { x: 128, y: 91 },
    kneeA: { x: 102, y: 110 },
    footA: { x: 104, y: 132 },
    kneeB: { x: 118, y: 110 },
    footB: { x: 116, y: 132 },
  },
]

/**
 * Ciclo físico en 8 nodos para Saltos de Rana (`svg:frogger-squat`):
 * Plancha alta firme -> carga -> salto aéreo de pies al frente -> aterrizaje por fuera de manos ->
 * sentadilla profunda con pecho abierto -> apoyo firme -> salto aéreo atrás -> recepción en plancha.
 */
const FROGGER_SQUAT_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: Plancha alta firme
  {
    head: { x: 52, y: 76 },
    shoulder: { x: 68, y: 84 },
    spineMid: { x: 102, y: 94 },
    hip: { x: 134, y: 106 },
    elbowA: { x: 68, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 76, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 160, y: 118 },
    footA: { x: 186, y: 132 },
    kneeB: { x: 164, y: 120 },
    footB: { x: 190, y: 132 },
  },
  // 1: Carga elástica flexionando rodillas en plancha
  {
    head: { x: 56, y: 76 },
    shoulder: { x: 70, y: 84 },
    spineMid: { x: 102, y: 90 },
    hip: { x: 130, y: 98 },
    elbowA: { x: 68, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 76, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 146, y: 116 },
    footA: { x: 168, y: 130 },
    kneeB: { x: 152, y: 118 },
    footB: { x: 174, y: 130 },
  },
  // 2: Impulso aéreo recogiendo ambos pies hacia adelante (manos ancladas)
  {
    head: { x: 62, y: 74 },
    shoulder: { x: 74, y: 82 },
    spineMid: { x: 96, y: 84 },
    hip: { x: 118, y: 88 },
    elbowA: { x: 68, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 76, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 104, y: 100 },
    footA: { x: 126, y: 110 },
    kneeB: { x: 110, y: 102 },
    footB: { x: 132, y: 112 },
  },
  // 3: Toma de contacto con pies por fuera de las manos
  {
    head: { x: 70, y: 70 },
    shoulder: { x: 80, y: 82 },
    spineMid: { x: 94, y: 96 },
    hip: { x: 110, y: 108 },
    elbowA: { x: 72, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 80, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 82, y: 102 },
    footA: { x: 92, y: 132 },
    kneeB: { x: 90, y: 104 },
    footB: { x: 100, y: 132 },
  },
  // 4: Sentadilla rana profunda con pecho abierto y talones firmes
  {
    head: { x: 78, y: 58 },
    shoulder: { x: 88, y: 74 },
    spineMid: { x: 98, y: 94 },
    hip: { x: 112, y: 114 },
    elbowA: { x: 76, y: 102 },
    handA: { x: 70, y: 124 },
    elbowB: { x: 84, y: 104 },
    handB: { x: 78, y: 126 },
    kneeA: { x: 78, y: 100 },
    footA: { x: 88, y: 132 },
    kneeB: { x: 86, y: 102 },
    footB: { x: 96, y: 132 },
  },
  // 5: Reapoyo de manos para devolver piernas atrás
  {
    head: { x: 68, y: 72 },
    shoulder: { x: 78, y: 84 },
    spineMid: { x: 94, y: 96 },
    hip: { x: 112, y: 106 },
    elbowA: { x: 70, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 78, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 86, y: 104 },
    footA: { x: 96, y: 130 },
    kneeB: { x: 94, y: 106 },
    footB: { x: 104, y: 130 },
  },
  // 6: Salto aéreo de retorno extendiendo piernas atrás
  {
    head: { x: 58, y: 74 },
    shoulder: { x: 72, y: 82 },
    spineMid: { x: 98, y: 86 },
    hip: { x: 124, y: 92 },
    elbowA: { x: 68, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 76, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 126, y: 106 },
    footA: { x: 144, y: 114 },
    kneeB: { x: 132, y: 108 },
    footB: { x: 150, y: 116 },
  },
  // 7: Recepción limpia en plancha alta
  {
    head: { x: 52, y: 76 },
    shoulder: { x: 68, y: 84 },
    spineMid: { x: 102, y: 94 },
    hip: { x: 134, y: 106 },
    elbowA: { x: 68, y: 108 },
    handA: { x: 68, y: 132 },
    elbowB: { x: 76, y: 108 },
    handB: { x: 76, y: 132 },
    kneeA: { x: 156, y: 118 },
    footA: { x: 182, y: 132 },
    kneeB: { x: 162, y: 120 },
    footB: { x: 186, y: 132 },
  },
]

/**
 * Ciclo físico en 8 nodos para Burpee Técnico (`svg:burpee-flow`):
 * De pie -> manos al suelo -> plancha -> pecho al suelo controlado ->
 * empuje/recogida -> sentadilla de impulso -> salto vertical con brazos al cielo -> aterrizaje.
 */
const BURPEE_FLOW_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: De pie erguido (posición inicial)
  {
    head: { x: 96, y: 24 },
    shoulder: { x: 96, y: 42 },
    spineMid: { x: 96, y: 64 },
    hip: { x: 96, y: 84 },
    elbowA: { x: 92, y: 66 },
    handA: { x: 88, y: 84 },
    elbowB: { x: 100, y: 66 },
    handB: { x: 98, y: 84 },
    kneeA: { x: 92, y: 108 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 98, y: 108 },
    footB: { x: 100, y: 132 },
  },
  // 1: Flexión rápida plantando manos en suelo y empezando a extender piernas atrás
  {
    head: { x: 72, y: 62 },
    shoulder: { x: 80, y: 78 },
    spineMid: { x: 96, y: 92 },
    hip: { x: 114, y: 104 },
    elbowA: { x: 74, y: 106 },
    handA: { x: 72, y: 132 },
    elbowB: { x: 82, y: 106 },
    handB: { x: 80, y: 132 },
    kneeA: { x: 122, y: 114 },
    footA: { x: 136, y: 128 },
    kneeB: { x: 128, y: 116 },
    footB: { x: 142, y: 128 },
  },
  // 2: Plancha alta en bloque sólido
  {
    head: { x: 54, y: 80 },
    shoulder: { x: 70, y: 88 },
    spineMid: { x: 102, y: 98 },
    hip: { x: 134, y: 108 },
    elbowA: { x: 70, y: 110 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 78, y: 110 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 158, y: 120 },
    footA: { x: 182, y: 132 },
    kneeB: { x: 164, y: 122 },
    footB: { x: 188, y: 132 },
  },
  // 3: Descenso controlado con pecho al suelo sin colapsar lumbar
  {
    head: { x: 48, y: 112 },
    shoulder: { x: 66, y: 116 },
    spineMid: { x: 100, y: 120 },
    hip: { x: 134, y: 122 },
    elbowA: { x: 82, y: 110 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 88, y: 112 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 160, y: 126 },
    footA: { x: 184, y: 132 },
    kneeB: { x: 166, y: 128 },
    footB: { x: 190, y: 132 },
  },
  // 4: Empuje en bloque y recogida de pies hacia adelante
  {
    head: { x: 64, y: 82 },
    shoulder: { x: 76, y: 92 },
    spineMid: { x: 96, y: 98 },
    hip: { x: 118, y: 104 },
    elbowA: { x: 72, y: 110 },
    handA: { x: 72, y: 132 },
    elbowB: { x: 80, y: 110 },
    handB: { x: 80, y: 132 },
    kneeA: { x: 122, y: 112 },
    footA: { x: 138, y: 124 },
    kneeB: { x: 128, y: 114 },
    footB: { x: 144, y: 126 },
  },
  // 5: Sentadilla compacta preparando el despegue vertical
  {
    head: { x: 92, y: 50 },
    shoulder: { x: 94, y: 66 },
    spineMid: { x: 96, y: 82 },
    hip: { x: 102, y: 98 },
    elbowA: { x: 86, y: 74 },
    handA: { x: 84, y: 76 },
    elbowB: { x: 96, y: 74 },
    handB: { x: 96, y: 76 },
    kneeA: { x: 84, y: 104 },
    footA: { x: 96, y: 132 },
    kneeB: { x: 90, y: 104 },
    footB: { x: 102, y: 132 },
  },
  // 6: Salto vertical explosivo con brazos extendidos al cielo (pies a ~26 px del suelo)
  {
    head: { x: 96, y: 18 },
    shoulder: { x: 96, y: 34 },
    spineMid: { x: 96, y: 52 },
    hip: { x: 96, y: 68 },
    elbowA: { x: 90, y: 26 },
    handA: { x: 88, y: 18 },
    elbowB: { x: 102, y: 26 },
    handB: { x: 104, y: 18 },
    kneeA: { x: 94, y: 88 },
    footA: { x: 94, y: 106 },
    kneeB: { x: 100, y: 88 },
    footB: { x: 100, y: 106 },
  },
  // 7: Recepción silenciosa de pie amortiguando
  {
    head: { x: 96, y: 28 },
    shoulder: { x: 96, y: 46 },
    spineMid: { x: 96, y: 66 },
    hip: { x: 96, y: 86 },
    elbowA: { x: 92, y: 56 },
    handA: { x: 88, y: 66 },
    elbowB: { x: 100, y: 56 },
    handB: { x: 98, y: 66 },
    kneeA: { x: 92, y: 108 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 98, y: 108 },
    footB: { x: 100, y: 132 },
  },
]

/**
 * Ciclo físico en 8 nodos para Sprawl sin salto (`svg:sprawl-reaction`):
 * De pie erguido -> manos al suelo -> plancha sólida (sin bajar pecho) ->
 * recogida explosiva a sentadilla -> extensión erguida firme en el suelo (sin salto).
 */
const SPRAWL_REACTION_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: De pie erguido
  {
    head: { x: 94, y: 24 },
    shoulder: { x: 94, y: 42 },
    spineMid: { x: 94, y: 64 },
    hip: { x: 94, y: 84 },
    elbowA: { x: 90, y: 66 },
    handA: { x: 88, y: 84 },
    elbowB: { x: 98, y: 66 },
    handB: { x: 96, y: 84 },
    kneeA: { x: 92, y: 108 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 98, y: 108 },
    footB: { x: 100, y: 132 },
  },
  // 1: Bajada ágil apoyando manos e iniciando lanzamiento atrás
  {
    head: { x: 70, y: 62 },
    shoulder: { x: 78, y: 76 },
    spineMid: { x: 96, y: 90 },
    hip: { x: 114, y: 100 },
    elbowA: { x: 72, y: 106 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 80, y: 106 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 122, y: 112 },
    footA: { x: 138, y: 126 },
    kneeB: { x: 128, y: 114 },
    footB: { x: 144, y: 128 },
  },
  // 2: Plancha alta bloqueada (sin bajar pecho al suelo)
  {
    head: { x: 54, y: 76 },
    shoulder: { x: 70, y: 84 },
    spineMid: { x: 104, y: 94 },
    hip: { x: 136, y: 106 },
    elbowA: { x: 70, y: 108 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 78, y: 108 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 160, y: 118 },
    footA: { x: 184, y: 132 },
    kneeB: { x: 166, y: 120 },
    footB: { x: 190, y: 132 },
  },
  // 3: Estabilización axial en plancha firme
  {
    head: { x: 54, y: 78 },
    shoulder: { x: 70, y: 86 },
    spineMid: { x: 104, y: 96 },
    hip: { x: 134, y: 106 },
    elbowA: { x: 70, y: 108 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 78, y: 108 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 158, y: 118 },
    footA: { x: 182, y: 132 },
    kneeB: { x: 164, y: 120 },
    footB: { x: 188, y: 132 },
  },
  // 4: Recogida explosiva de piernas hacia las manos
  {
    head: { x: 68, y: 68 },
    shoulder: { x: 78, y: 80 },
    spineMid: { x: 96, y: 92 },
    hip: { x: 116, y: 102 },
    elbowA: { x: 72, y: 106 },
    handA: { x: 70, y: 132 },
    elbowB: { x: 80, y: 106 },
    handB: { x: 78, y: 132 },
    kneeA: { x: 120, y: 110 },
    footA: { x: 136, y: 124 },
    kneeB: { x: 126, y: 112 },
    footB: { x: 142, y: 126 },
  },
  // 5: Recepción en sentadilla baja con talones apoyados
  {
    head: { x: 88, y: 54 },
    shoulder: { x: 92, y: 68 },
    spineMid: { x: 98, y: 86 },
    hip: { x: 106, y: 104 },
    elbowA: { x: 82, y: 88 },
    handA: { x: 74, y: 104 },
    elbowB: { x: 90, y: 88 },
    handB: { x: 82, y: 104 },
    kneeA: { x: 82, y: 104 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 88, y: 104 },
    footB: { x: 100, y: 132 },
  },
  // 6: Extensión erguida completa (pies en suelo, cero salto vertical)
  {
    head: { x: 94, y: 24 },
    shoulder: { x: 94, y: 42 },
    spineMid: { x: 94, y: 64 },
    hip: { x: 94, y: 84 },
    elbowA: { x: 88, y: 64 },
    handA: { x: 84, y: 82 },
    elbowB: { x: 98, y: 64 },
    handB: { x: 96, y: 82 },
    kneeA: { x: 92, y: 108 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 98, y: 108 },
    footB: { x: 100, y: 132 },
  },
  // 7: Bisagra reactiva preparando la siguiente repetición
  {
    head: { x: 92, y: 30 },
    shoulder: { x: 92, y: 48 },
    spineMid: { x: 94, y: 68 },
    hip: { x: 96, y: 88 },
    elbowA: { x: 88, y: 70 },
    handA: { x: 84, y: 88 },
    elbowB: { x: 96, y: 70 },
    handB: { x: 94, y: 88 },
    kneeA: { x: 90, y: 108 },
    footA: { x: 94, y: 132 },
    kneeB: { x: 96, y: 108 },
    footB: { x: 100, y: 132 },
  },
]

/**
 * Ciclo físico en 8 nodos para Pogos Direccionales (`svg:directional-pogo`):
 * Rebotes elásticos cortos desplazándose Izquierda -> Centro -> Derecha -> Centro -> Izquierda.
 */
const DIRECTIONAL_POGO_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: Contacto elástico izquierdo (x=78)
  {
    head: { x: 78, y: 30 },
    shoulder: { x: 78, y: 48 },
    spineMid: { x: 78, y: 68 },
    hip: { x: 78, y: 88 },
    elbowA: { x: 66, y: 64 },
    handA: { x: 62, y: 78 },
    elbowB: { x: 90, y: 64 },
    handB: { x: 94, y: 78 },
    kneeA: { x: 73, y: 110 },
    footA: { x: 72, y: 132 },
    kneeB: { x: 83, y: 110 },
    footB: { x: 84, y: 132 },
  },
  // 1: Salto elástico hacia el centro
  {
    head: { x: 94, y: 18 },
    shoulder: { x: 94, y: 34 },
    spineMid: { x: 94, y: 52 },
    hip: { x: 94, y: 70 },
    elbowA: { x: 82, y: 48 },
    handA: { x: 78, y: 62 },
    elbowB: { x: 106, y: 48 },
    handB: { x: 110, y: 62 },
    kneeA: { x: 89, y: 92 },
    footA: { x: 88, y: 112 },
    kneeB: { x: 99, y: 92 },
    footB: { x: 100, y: 112 },
  },
  // 2: Contacto reactivo central (x=110)
  {
    head: { x: 110, y: 30 },
    shoulder: { x: 110, y: 48 },
    spineMid: { x: 110, y: 68 },
    hip: { x: 110, y: 88 },
    elbowA: { x: 98, y: 64 },
    handA: { x: 94, y: 78 },
    elbowB: { x: 122, y: 64 },
    handB: { x: 126, y: 78 },
    kneeA: { x: 105, y: 110 },
    footA: { x: 104, y: 132 },
    kneeB: { x: 115, y: 110 },
    footB: { x: 116, y: 132 },
  },
  // 3: Salto elástico hacia la derecha
  {
    head: { x: 126, y: 18 },
    shoulder: { x: 126, y: 34 },
    spineMid: { x: 126, y: 52 },
    hip: { x: 126, y: 70 },
    elbowA: { x: 114, y: 48 },
    handA: { x: 110, y: 62 },
    elbowB: { x: 138, y: 48 },
    handB: { x: 142, y: 62 },
    kneeA: { x: 121, y: 92 },
    footA: { x: 120, y: 112 },
    kneeB: { x: 131, y: 92 },
    footB: { x: 132, y: 112 },
  },
  // 4: Contacto elástico derecho (x=142)
  {
    head: { x: 142, y: 30 },
    shoulder: { x: 142, y: 48 },
    spineMid: { x: 142, y: 68 },
    hip: { x: 142, y: 88 },
    elbowA: { x: 130, y: 64 },
    handA: { x: 126, y: 78 },
    elbowB: { x: 154, y: 64 },
    handB: { x: 158, y: 78 },
    kneeA: { x: 137, y: 110 },
    footA: { x: 136, y: 132 },
    kneeB: { x: 147, y: 110 },
    footB: { x: 148, y: 132 },
  },
  // 5: Regreso elástico hacia el centro
  {
    head: { x: 126, y: 18 },
    shoulder: { x: 126, y: 34 },
    spineMid: { x: 126, y: 52 },
    hip: { x: 126, y: 70 },
    elbowA: { x: 114, y: 48 },
    handA: { x: 110, y: 62 },
    elbowB: { x: 138, y: 48 },
    handB: { x: 142, y: 62 },
    kneeA: { x: 121, y: 92 },
    footA: { x: 120, y: 112 },
    kneeB: { x: 131, y: 92 },
    footB: { x: 132, y: 112 },
  },
  // 6: Contacto reactivo central de retorno (x=110)
  {
    head: { x: 110, y: 31 },
    shoulder: { x: 110, y: 49 },
    spineMid: { x: 110, y: 69 },
    hip: { x: 110, y: 89 },
    elbowA: { x: 98, y: 65 },
    handA: { x: 94, y: 79 },
    elbowB: { x: 122, y: 65 },
    handB: { x: 126, y: 79 },
    kneeA: { x: 105, y: 110 },
    footA: { x: 104, y: 132 },
    kneeB: { x: 115, y: 110 },
    footB: { x: 116, y: 132 },
  },
  // 7: Salto elástico de regreso a izquierda
  {
    head: { x: 94, y: 18 },
    shoulder: { x: 94, y: 34 },
    spineMid: { x: 94, y: 52 },
    hip: { x: 94, y: 70 },
    elbowA: { x: 82, y: 48 },
    handA: { x: 78, y: 62 },
    elbowB: { x: 106, y: 48 },
    handB: { x: 110, y: 62 },
    kneeA: { x: 89, y: 92 },
    footA: { x: 88, y: 112 },
    kneeB: { x: 99, y: 92 },
    footB: { x: 100, y: 112 },
  },
]

/**
 * Ciclo físico en 8 nodos para Zancada Pliométrica (`svg:plyo-split-lunge`):
 * Cambio aéreo hacia Der -> Zancada profunda Der -> Despegue -> Cambio aéreo hacia Izq ->
 * Descenso -> Zancada profunda Izq -> Despegue.
 */
const PLYO_SPLIT_LUNGE_WAYPOINTS: readonly InterpolatedStickPose[] = [
  // 0: Cambio aéreo abriendo hacia Lado Der (pies a ~26 px del suelo)
  {
    head: { x: 108, y: 18 },
    shoulder: { x: 108, y: 34 },
    spineMid: { x: 108, y: 52 },
    hip: { x: 108, y: 70 },
    elbowA: { x: 118, y: 50 },
    handA: { x: 126, y: 40 },
    elbowB: { x: 98, y: 50 },
    handB: { x: 90, y: 40 },
    kneeA: { x: 94, y: 88 },
    footA: { x: 92, y: 106 },
    kneeB: { x: 120, y: 90 },
    footB: { x: 124, y: 108 },
  },
  // 1: Descenso y toma de contacto con pierna derecha adelante
  {
    head: { x: 108, y: 28 },
    shoulder: { x: 108, y: 46 },
    spineMid: { x: 108, y: 66 },
    hip: { x: 108, y: 84 },
    elbowA: { x: 122, y: 64 },
    handA: { x: 134, y: 54 },
    elbowB: { x: 94, y: 62 },
    handB: { x: 82, y: 52 },
    kneeA: { x: 82, y: 96 },
    footA: { x: 76, y: 128 },
    kneeB: { x: 120, y: 114 },
    footB: { x: 146, y: 128 },
  },
  // 2: Lado Der · Zancada profunda vertical en suelo
  {
    head: { x: 108, y: 38 },
    shoulder: { x: 108, y: 56 },
    spineMid: { x: 108, y: 76 },
    hip: { x: 108, y: 96 },
    elbowA: { x: 126, y: 74 },
    handA: { x: 138, y: 62 },
    elbowB: { x: 90, y: 72 },
    handB: { x: 78, y: 60 },
    kneeA: { x: 76, y: 98 },
    footA: { x: 74, y: 132 },
    kneeB: { x: 122, y: 124 },
    footB: { x: 150, y: 132 },
  },
  // 3: Impulso vertical desde zancada derecha
  {
    head: { x: 108, y: 26 },
    shoulder: { x: 108, y: 44 },
    spineMid: { x: 108, y: 64 },
    hip: { x: 108, y: 82 },
    elbowA: { x: 116, y: 60 },
    handA: { x: 124, y: 48 },
    elbowB: { x: 100, y: 60 },
    handB: { x: 92, y: 48 },
    kneeA: { x: 92, y: 96 },
    footA: { x: 92, y: 124 },
    kneeB: { x: 118, y: 106 },
    footB: { x: 132, y: 124 },
  },
  // 4: Cambio aéreo en tijera Der -> Izq (pies a ~30 px del suelo)
  {
    head: { x: 108, y: 16 },
    shoulder: { x: 108, y: 32 },
    spineMid: { x: 108, y: 50 },
    hip: { x: 108, y: 68 },
    elbowA: { x: 98, y: 48 },
    handA: { x: 90, y: 38 },
    elbowB: { x: 118, y: 48 },
    handB: { x: 126, y: 38 },
    kneeA: { x: 118, y: 86 },
    footA: { x: 122, y: 102 },
    kneeB: { x: 96, y: 86 },
    footB: { x: 92, y: 102 },
  },
  // 5: Descenso y toma de contacto con pierna izquierda adelante
  {
    head: { x: 108, y: 28 },
    shoulder: { x: 108, y: 46 },
    spineMid: { x: 108, y: 66 },
    hip: { x: 108, y: 84 },
    elbowA: { x: 94, y: 62 },
    handA: { x: 82, y: 52 },
    elbowB: { x: 122, y: 64 },
    handB: { x: 134, y: 54 },
    kneeA: { x: 120, y: 114 },
    footA: { x: 146, y: 128 },
    kneeB: { x: 82, y: 96 },
    footB: { x: 76, y: 128 },
  },
  // 6: Lado Izq · Zancada profunda vertical en suelo
  {
    head: { x: 108, y: 38 },
    shoulder: { x: 108, y: 56 },
    spineMid: { x: 108, y: 76 },
    hip: { x: 108, y: 96 },
    elbowA: { x: 90, y: 72 },
    handA: { x: 78, y: 60 },
    elbowB: { x: 126, y: 74 },
    handB: { x: 138, y: 62 },
    kneeA: { x: 122, y: 124 },
    footA: { x: 150, y: 132 },
    kneeB: { x: 76, y: 98 },
    footB: { x: 74, y: 132 },
  },
  // 7: Impulso vertical desde zancada izquierda
  {
    head: { x: 108, y: 26 },
    shoulder: { x: 108, y: 44 },
    spineMid: { x: 108, y: 64 },
    hip: { x: 108, y: 82 },
    elbowA: { x: 100, y: 60 },
    handA: { x: 92, y: 48 },
    elbowB: { x: 116, y: 60 },
    handB: { x: 124, y: 48 },
    kneeA: { x: 118, y: 106 },
    footA: { x: 132, y: 124 },
    kneeB: { x: 92, y: 96 },
    footB: { x: 92, y: 124 },
  },
]

function getJumpTrajectoryWaypoints(
  sceneId: MediaSceneId,
): readonly InterpolatedStickPose[] | null {
  switch (sceneId) {
    case 'svg:broad-jump':
      return BROAD_JUMP_WAYPOINTS
    case 'svg:adumu-spring':
      return ADUMU_JUMP_WAYPOINTS
    case 'svg:frogger-squat':
      return FROGGER_SQUAT_WAYPOINTS
    case 'svg:burpee-flow':
      return BURPEE_FLOW_WAYPOINTS
    case 'svg:sprawl-reaction':
      return SPRAWL_REACTION_WAYPOINTS
    case 'svg:directional-pogo':
      return DIRECTIONAL_POGO_WAYPOINTS
    case 'svg:plyo-split-lunge':
      return PLYO_SPLIT_LUNGE_WAYPOINTS
    default:
      return null
  }
}

/**
 * Construye una cápsula anatómica ahusada con arcos semicirculares reales (A r r 0 0 0).
 * Al compartir centro articular, dos cápsulas contiguas encajan como una rótula continua
 * sin muescas ni huecos en cualquier ángulo de flexión.
 */
function buildRoundedLimbCapsule(
  rawFrom: Point2D,
  rawTo: Point2D,
  rStart: number,
  rEnd: number,
  collector: Point2D[],
): string {
  const r1 = roundCoord(rStart)
  const r2 = roundCoord(rEnd)
  const from = clampPointWithRadius(rawFrom, r1)
  const to = clampPointWithRadius(rawTo, r2)

  collector.push(
    clampCanvasPoint({ x: from.x - r1, y: from.y - r1 }),
    clampCanvasPoint({ x: from.x + r1, y: from.y + r1 }),
    clampCanvasPoint({ x: to.x - r2, y: to.y - r2 }),
    clampCanvasPoint({ x: to.x + r2, y: to.y + r2 }),
  )

  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 0.6) {
    const r = Math.max(r1, r2)
    const c = clampPointWithRadius(from, r)
    return `M ${roundCoord(c.x - r)} ${c.y} A ${r} ${r} 0 1 0 ${roundCoord(c.x + r)} ${c.y} A ${r} ${r} 0 1 0 ${roundCoord(c.x - r)} ${c.y} Z`
  }

  const ux = dx / len
  const uy = dy / len
  const nx = -uy
  const ny = ux

  const p1 = {
    x: roundCoord(from.x + nx * r1),
    y: roundCoord(from.y + ny * r1),
  }
  const p2 = {
    x: roundCoord(to.x + nx * r2),
    y: roundCoord(to.y + ny * r2),
  }
  const p3 = {
    x: roundCoord(to.x - nx * r2),
    y: roundCoord(to.y - ny * r2),
  }
  const p4 = {
    x: roundCoord(from.x - nx * r1),
    y: roundCoord(from.y - ny * r1),
  }

  return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} A ${r2} ${r2} 0 0 0 ${p3.x} ${p3.y} L ${p4.x} ${p4.y} A ${r1} ${r1} 0 0 0 ${p1.x} ${p1.y} Z`
}

/**
 * Construye una silueta anatómica de torso EN PERFIL con volumen pectoral convexo hacia el frente,
 * curva dorsal natural, cintura limpia y pelvis/pantalón deportivo sólido (sin barras amarillas).
 */
function buildProfileTorsoSilhouette(
  rawShoulder: Point2D,
  rawSpineMid: Point2D,
  rawHip: Point2D,
  chestFrontDir: Point2D,
  thicknessScale: number,
  collector: Point2D[],
): { torsoPath: string; chestFrontEdgePath: string; pelvisPath: string } {
  const rChestFront = roundCoord(7.4 * thicknessScale)
  const rRibFront = roundCoord(6.6 * thicknessScale)
  const rWaistFront = roundCoord(4.6 * thicknessScale)
  const rPelvisFront = roundCoord(5.4 * thicknessScale)

  const rBackUpper = roundCoord(5.2 * thicknessScale)
  const rBackMid = roundCoord(4.8 * thicknessScale)
  const rBackLower = roundCoord(4.2 * thicknessScale)
  const rGlute = roundCoord(5.8 * thicknessScale)

  const maxR = Math.max(rChestFront, rGlute)
  const shoulder = clampPointWithRadius(rawShoulder, maxR)
  const hip = clampPointWithRadius(rawHip, maxR)
  const spineMid = clampPointWithRadius(rawSpineMid, rRibFront)

  const ctrl: Point2D = {
    x: clamp(
      1.65 * spineMid.x - 0.325 * (shoulder.x + hip.x),
      14,
      SVG_VIEWBOX_WIDTH - 14,
    ),
    y: clamp(
      1.65 * spineMid.y - 0.325 * (shoulder.y + hip.y),
      14,
      SVG_VIEWBOX_HEIGHT - 14,
    ),
  }

  const evalSpinePoint = (s: number): Point2D => {
    const inv = 1 - s
    return {
      x: inv * inv * shoulder.x + 2 * inv * s * ctrl.x + s * s * hip.x,
      y: inv * inv * shoulder.y + 2 * inv * s * ctrl.y + s * s * hip.y,
    }
  }

  const evalRawNormal = (s: number): Point2D => {
    const tx = 2 * (1 - s) * (ctrl.x - shoulder.x) + 2 * s * (hip.x - ctrl.x)
    const ty = 2 * (1 - s) * (ctrl.y - shoulder.y) + 2 * s * (hip.y - ctrl.y)
    const len = Math.hypot(tx, ty) || 1
    return { x: -ty / len, y: tx / len }
  }

  // Decide cuál de los dos lados de la normal (+n o -n) apunta al pecho (anterior)
  const midNormal = evalRawNormal(0.35)
  const frontIsPositiveNormal =
    midNormal.x * chestFrontDir.x + midNormal.y * chestFrontDir.y >= 0

  const stations = [
    { s: 0, rFront: rChestFront, rBack: rBackUpper },
    { s: 0.3, rFront: rRibFront, rBack: rBackMid },
    { s: 0.62, rFront: rWaistFront, rBack: rBackLower },
    { s: 1.0, rFront: rPelvisFront, rBack: rGlute },
  ] as const

  const leftPts: Point2D[] = []
  const rightPts: Point2D[] = []

  for (const st of stations) {
    const c = evalSpinePoint(st.s)
    const n = evalRawNormal(st.s)
    const rPos = frontIsPositiveNormal ? st.rFront : st.rBack
    const rNeg = frontIsPositiveNormal ? st.rBack : st.rFront

    const lPt = clampCanvasPoint({
      x: c.x + n.x * rPos,
      y: c.y + n.y * rPos,
    })
    const rPt = clampCanvasPoint({
      x: c.x - n.x * rNeg,
      y: c.y - n.y * rNeg,
    })
    leftPts.push(lPt)
    rightPts.push(rPt)
    collector.push(lPt, rPt)
  }

  const rTopCap = roundCoord((rChestFront + rBackUpper) * 0.5)
  const rBotCap = roundCoord((rPelvisFront + rGlute) * 0.5)

  collector.push(
    clampCanvasPoint({ x: shoulder.x - rTopCap, y: shoulder.y - rTopCap }),
    clampCanvasPoint({ x: shoulder.x + rTopCap, y: shoulder.y + rTopCap }),
    clampCanvasPoint({ x: hip.x - rBotCap, y: hip.y - rBotCap }),
    clampCanvasPoint({ x: hip.x + rBotCap, y: hip.y + rBotCap }),
  )

  const torsoPath = [
    `M ${leftPts[0].x} ${leftPts[0].y}`,
    `C ${leftPts[1].x} ${leftPts[1].y} ${leftPts[2].x} ${leftPts[2].y} ${leftPts[3].x} ${leftPts[3].y}`,
    `A ${rBotCap} ${rBotCap} 0 0 0 ${rightPts[3].x} ${rightPts[3].y}`,
    `C ${rightPts[2].x} ${rightPts[2].y} ${rightPts[1].x} ${rightPts[1].y} ${rightPts[0].x} ${rightPts[0].y}`,
    `A ${rTopCap} ${rTopCap} 0 0 0 ${leftPts[0].x} ${leftPts[0].y}`,
    'Z',
  ].join(' ')

  const frontEdgePts = frontIsPositiveNormal ? leftPts : rightPts
  const chestFrontEdgePath = `M ${frontEdgePts[0].x} ${frontEdgePts[0].y} Q ${frontEdgePts[1].x} ${frontEdgePts[1].y} ${frontEdgePts[2].x} ${frontEdgePts[2].y}`

  const pelvisPath = [
    `M ${leftPts[2].x} ${leftPts[2].y}`,
    `L ${leftPts[3].x} ${leftPts[3].y}`,
    `A ${rBotCap} ${rBotCap} 0 0 0 ${rightPts[3].x} ${rightPts[3].y}`,
    `L ${rightPts[2].x} ${rightPts[2].y}`,
    'Z',
  ].join(' ')

  return { torsoPath, chestFrontEdgePath, pelvisPath }
}

/**
 * Construye un torso FRONTAL atlético en V con hombros anchos separados (izq/der)
 * y pelvis definida, evitando el aspecto de tubo estrecho cuando el atleta mira al frente.
 */
function buildFrontalTorsoSilhouette(
  rawShoulder: Point2D,
  rawSpineMid: Point2D,
  rawHip: Point2D,
  thicknessScale: number,
  collector: Point2D[],
): {
  torsoPath: string
  chestFrontEdgePath: string
  pelvisPath: string
  rightShoulderSocket: Point2D
  leftShoulderSocket: Point2D
  rightHipSocket: Point2D
  leftHipSocket: Point2D
} {
  const shoulderHalfW = roundCoord(8.4 * thicknessScale)
  const ribHalfW = roundCoord(7.2 * thicknessScale)
  const waistHalfW = roundCoord(5.5 * thicknessScale)
  const pelvisHalfW = roundCoord(6.4 * thicknessScale)

  const shoulder = clampPointWithRadius(rawShoulder, shoulderHalfW + 3)
  const hip = clampPointWithRadius(rawHip, pelvisHalfW + 3)
  const spineMid = clampPointWithRadius(rawSpineMid, ribHalfW + 3)

  const ctrl: Point2D = {
    x: clamp(
      1.65 * spineMid.x - 0.325 * (shoulder.x + hip.x),
      16,
      SVG_VIEWBOX_WIDTH - 16,
    ),
    y: clamp(
      1.65 * spineMid.y - 0.325 * (shoulder.y + hip.y),
      16,
      SVG_VIEWBOX_HEIGHT - 16,
    ),
  }

  const evalSpinePoint = (s: number): Point2D => {
    const inv = 1 - s
    return {
      x: inv * inv * shoulder.x + 2 * inv * s * ctrl.x + s * s * hip.x,
      y: inv * inv * shoulder.y + 2 * inv * s * ctrl.y + s * s * hip.y,
    }
  }

  const evalNormal = (s: number): Point2D => {
    const tx = 2 * (1 - s) * (ctrl.x - shoulder.x) + 2 * s * (hip.x - ctrl.x)
    const ty = 2 * (1 - s) * (ctrl.y - shoulder.y) + 2 * s * (hip.y - ctrl.y)
    const len = Math.hypot(tx, ty) || 1
    return { x: -ty / len, y: tx / len }
  }

  const stations = [
    { s: 0, w: shoulderHalfW },
    { s: 0.3, w: ribHalfW },
    { s: 0.65, w: waistHalfW },
    { s: 1.0, w: pelvisHalfW },
  ] as const

  const leftPts: Point2D[] = []
  const rightPts: Point2D[] = []

  for (const st of stations) {
    const c = evalSpinePoint(st.s)
    const n = evalNormal(st.s)
    const lPt = clampCanvasPoint({
      x: c.x + n.x * st.w,
      y: c.y + n.y * st.w,
    })
    const rPt = clampCanvasPoint({
      x: c.x - n.x * st.w,
      y: c.y - n.y * st.w,
    })
    leftPts.push(lPt)
    rightPts.push(rPt)
    collector.push(lPt, rPt)
  }

  // En vista frontal de pie (de hombro hacia cadera), +n apunta a la izquierda en pantalla (lado Der del atleta)
  const shoulderN = evalNormal(0)
  const hipN = evalNormal(1)
  const rightShoulderSocket = clampPointWithRadius(
    {
      x: shoulder.x + shoulderN.x * (shoulderHalfW - 1.2),
      y: shoulder.y + shoulderN.y * (shoulderHalfW - 1.2) + 1.2,
    },
    4.5 * thicknessScale,
  )
  const leftShoulderSocket = clampPointWithRadius(
    {
      x: shoulder.x - shoulderN.x * (shoulderHalfW - 1.2),
      y: shoulder.y - shoulderN.y * (shoulderHalfW - 1.2) + 1.2,
    },
    4.5 * thicknessScale,
  )
  const rightHipSocket = clampPointWithRadius(
    {
      x: hip.x + hipN.x * (pelvisHalfW - 1.8),
      y: hip.y + hipN.y * (pelvisHalfW - 1.8),
    },
    5.2 * thicknessScale,
  )
  const leftHipSocket = clampPointWithRadius(
    {
      x: hip.x - hipN.x * (pelvisHalfW - 1.8),
      y: hip.y - hipN.y * (pelvisHalfW - 1.8),
    },
    5.2 * thicknessScale,
  )

  const torsoPath = [
    `M ${leftPts[0].x} ${leftPts[0].y}`,
    `C ${leftPts[1].x} ${leftPts[1].y} ${leftPts[2].x} ${leftPts[2].y} ${leftPts[3].x} ${leftPts[3].y}`,
    `A ${pelvisHalfW} ${roundCoord(pelvisHalfW * 0.72)} 0 0 0 ${rightPts[3].x} ${rightPts[3].y}`,
    `C ${rightPts[2].x} ${rightPts[2].y} ${rightPts[1].x} ${rightPts[1].y} ${rightPts[0].x} ${rightPts[0].y}`,
    `A ${shoulderHalfW} ${roundCoord(shoulderHalfW * 0.58)} 0 0 0 ${leftPts[0].x} ${leftPts[0].y}`,
    'Z',
  ].join(' ')

  // Línea clavicular/pectoral limpia de frente (orientación frontal inequívoca)
  const collarL = {
    x: roundCoord(lerp(leftPts[0].x, shoulder.x, 0.25)),
    y: roundCoord(lerp(leftPts[0].y, shoulder.y, 0.25) + 2.2),
  }
  const collarR = {
    x: roundCoord(lerp(rightPts[0].x, shoulder.x, 0.25)),
    y: roundCoord(lerp(rightPts[0].y, shoulder.y, 0.25) + 2.2),
  }
  const collarMid = {
    x: roundCoord(shoulder.x),
    y: roundCoord(shoulder.y + 4.4),
  }
  const chestFrontEdgePath = `M ${collarL.x} ${collarL.y} Q ${collarMid.x} ${collarMid.y} ${collarR.x} ${collarR.y}`

  const pelvisPath = [
    `M ${leftPts[2].x} ${leftPts[2].y}`,
    `L ${leftPts[3].x} ${leftPts[3].y}`,
    `A ${pelvisHalfW} ${roundCoord(pelvisHalfW * 0.72)} 0 0 0 ${rightPts[3].x} ${rightPts[3].y}`,
    `L ${rightPts[2].x} ${rightPts[2].y}`,
    'Z',
  ].join(' ')

  return {
    torsoPath,
    chestFrontEdgePath,
    pelvisPath,
    rightShoulderSocket,
    leftShoulderSocket,
    rightHipSocket,
    leftHipSocket,
  }
}

function buildDirectionalFootCapsule(
  knee: Point2D,
  foot: Point2D,
  orientation: SceneOrientationKind,
  side: 'right' | 'left',
  scale: number,
  collector: Point2D[],
): string {
  const dx = foot.x - knee.x
  const dy = foot.y - knee.y
  const isAirborne = foot.y < 126
  let toeOffset: Point2D

  switch (orientation) {
    case 'front':
      toeOffset = {
        x: (side === 'right' ? -5.8 : 5.8) * scale,
        y: isAirborne ? 2.4 : 0.8,
      }
      break
    case 'profile_right':
      toeOffset = {
        x: 8.2 * scale,
        y: isAirborne ? 2.8 : 0.3,
      }
      break
    case 'profile_left':
      toeOffset = {
        x: -8.2 * scale,
        y: isAirborne ? 2.8 : 0.3,
      }
      break
    case 'supine_up':
    case 'crab_up_left':
      toeOffset = {
        x: 7.4 * scale,
        y: Math.abs(dy) < 12 ? -2.2 : 0.3,
      }
      break
    case 'prone_left':
    default:
      if (Math.abs(dx) < 12) {
        // De pie inclinado (p. ej. rolldown fase 1): puntas hacia la izquierda
        toeOffset = { x: -7.6 * scale, y: 0.3 }
      } else if (Math.abs(dy) < 12) {
        // Empeine extendido sobre el suelo (cuadrupedia, esfinge, paloma)
        toeOffset = { x: 6.4 * scale, y: 1.4 }
      } else {
        // Metatarsos apoyados empujando el suelo (plancha, flexión, gateo)
        toeOffset = { x: -5.4 * scale, y: 1.4 }
      }
      break
  }

  const heelOffset: Point2D = {
    x: -toeOffset.x * 0.24,
    y: 0,
  }
  const heel = clampPointWithRadius(
    {
      x: foot.x + heelOffset.x,
      y: foot.y + heelOffset.y,
    },
    2.6 * scale,
  )
  const toe = clampPointWithRadius(
    {
      x: foot.x + toeOffset.x,
      y: foot.y + toeOffset.y,
    },
    1.8 * scale,
  )
  return buildRoundedLimbCapsule(
    heel,
    toe,
    2.7 * scale,
    1.8 * scale,
    collector,
  )
}

function resolveOrientationVectors(
  orientation: SceneOrientationKind,
  sceneId?: MediaSceneId,
): {
  faceFwd: Point2D
  faceUp: Point2D
  chestDir: Point2D
  facingSign: 1 | -1
} {
  switch (orientation) {
    case 'front':
      return {
        faceFwd: { x: 0, y: 0 },
        faceUp: { x: 0, y: -1 },
        chestDir: { x: 0, y: 1 },
        facingSign: 1,
      }
    case 'profile_right':
      return {
        faceFwd: { x: 0.99, y: 0.14 },
        faceUp: { x: 0.14, y: -0.99 },
        chestDir: { x: 1, y: 0.1 },
        facingSign: 1,
      }
    case 'profile_left':
      return {
        faceFwd: { x: -0.99, y: 0.14 },
        faceUp: { x: -0.14, y: -0.99 },
        chestDir: { x: -1, y: 0.1 },
        facingSign: -1,
      }
    case 'prone_left':
      if (sceneId === 'svg:active-sphinx') {
        return {
          faceFwd: { x: -0.98, y: -0.18 },
          faceUp: { x: 0.18, y: -0.98 },
          chestDir: { x: -0.6, y: 0.8 },
          facingSign: -1,
        }
      }
      return {
        faceFwd: { x: -0.76, y: 0.65 },
        faceUp: { x: -0.65, y: -0.76 },
        chestDir: { x: -0.25, y: 1 },
        facingSign: -1,
      }
    case 'supine_up':
      return {
        faceFwd: { x: 0.24, y: -0.97 },
        faceUp: { x: -0.97, y: -0.24 },
        chestDir: { x: 0.1, y: -1 },
        facingSign: 1,
      }
    case 'crab_up_left':
      return {
        faceFwd: { x: 0.58, y: -0.81 },
        faceUp: { x: -0.81, y: -0.58 },
        chestDir: { x: 0.32, y: -0.95 },
        facingSign: 1,
      }
  }
}

/**
 * Construye la silueta facial anatómica:
 * - En perfil / prono / supino: nariz y barbilla integradas al cráneo + visor limpio de dirección de mirada.
 * - En frente: rostro simétrico con visor frontal centrado mirando al usuario.
 */
function buildHeadProfileGeometry(
  rawHead: Point2D,
  headRadius: number,
  orientation: SceneOrientationKind,
  faceFwd: Point2D,
  faceUp: Point2D,
  collector: Point2D[],
): {
  headCenter: Point2D
  headProfilePath: string
  headFaceCuePath: string
  gazePoint: Point2D
} {
  const noseReach = orientation === 'front' ? 0 : 2.7
  const headCenter = clampPointWithRadius(rawHead, headRadius + noseReach)
  const r = headRadius

  collector.push(
    clampCanvasPoint({ x: headCenter.x - r - noseReach, y: headCenter.y - r - noseReach }),
    clampCanvasPoint({ x: headCenter.x + r + noseReach, y: headCenter.y + r + noseReach }),
  )

  if (orientation === 'front') {
    const cx = headCenter.x
    const cy = headCenter.y
    const headProfilePath = `M ${roundCoord(cx - r)} ${cy} A ${r} ${r} 0 1 0 ${roundCoord(cx + r)} ${cy} A ${r} ${r} 0 1 0 ${roundCoord(cx - r)} ${cy} Z`
    // Visor frontal simétrico centrado (deja inequívoco que la figura mira de frente)
    const browL = { x: roundCoord(cx - r * 0.48), y: roundCoord(cy - r * 0.12) }
    const browMid = { x: roundCoord(cx), y: roundCoord(cy - r * 0.22) }
    const browR = { x: roundCoord(cx + r * 0.48), y: roundCoord(cy - r * 0.12) }
    const headFaceCuePath = `M ${browL.x} ${browL.y} Q ${browMid.x} ${browMid.y} ${browR.x} ${browR.y}`
    return {
      headCenter,
      headProfilePath,
      headFaceCuePath,
      gazePoint: { x: roundCoord(cx), y: roundCoord(cy - r * 0.14) },
    }
  }

  const pt = (f: number, u: number): Point2D =>
    clampCanvasPoint({
      x: headCenter.x + faceFwd.x * f + faceUp.x * u,
      y: headCenter.y + faceFwd.y * f + faceUp.y * u,
    })

  // Cuña anatómica de frente -> puente nasal -> punta de nariz -> barbilla -> mandíbula fusionada al cráneo
  const forehead = pt(r * 0.48, r * 0.84)
  const brow = pt(r * 0.94, r * 0.34)
  const noseTip = pt(r + 2.6, -r * 0.04)
  const lip = pt(r * 0.96, -r * 0.34)
  const chin = pt(r * 0.9, -r * 0.66)
  const jaw = pt(r * 0.22, -r * 0.94)
  collector.push(forehead, noseTip, chin, jaw)

  const headProfilePath = [
    `M ${headCenter.x} ${headCenter.y}`,
    `L ${forehead.x} ${forehead.y}`,
    `Q ${brow.x} ${brow.y} ${noseTip.x} ${noseTip.y}`,
    `Q ${lip.x} ${lip.y} ${chin.x} ${chin.y}`,
    `Q ${jaw.x} ${jaw.y} ${headCenter.x} ${headCenter.y}`,
    'Z',
  ].join(' ')

  const visorStart = pt(r * 0.34, r * 0.26)
  const visorEnd = pt(r * 0.88, r * 0.2)
  const headFaceCuePath = `M ${visorStart.x} ${visorStart.y} L ${visorEnd.x} ${visorEnd.y}`
  const gazePoint = pt(r * 0.68, r * 0.22)

  return {
    headCenter,
    headProfilePath,
    headFaceCuePath,
    gazePoint,
  }
}

export function buildVolumetricFigureGeometry(
  pose: InterpolatedStickPose,
  compact = false,
  orientation: SceneOrientationKind = 'profile_right',
  sceneId?: MediaSceneId,
): VolumetricFigureGeometry {
  const boundingPoints: Point2D[] = []
  const thicknessScale = compact ? 1.16 : 1.0
  const { faceFwd, faceUp, chestDir, facingSign } = resolveOrientationVectors(
    orientation,
    sceneId,
  )

  let torsoPath: string
  let chestFrontEdgePath: string
  let pelvisPath: string
  let rightShoulderSocket: Point2D = pose.shoulder
  let leftShoulderSocket: Point2D = pose.shoulder
  let rightHipSocket: Point2D = pose.hip
  let leftHipSocket: Point2D = pose.hip

  if (orientation === 'front') {
    const frontal = buildFrontalTorsoSilhouette(
      pose.shoulder,
      pose.spineMid,
      pose.hip,
      thicknessScale,
      boundingPoints,
    )
    torsoPath = frontal.torsoPath
    chestFrontEdgePath = frontal.chestFrontEdgePath
    pelvisPath = frontal.pelvisPath
    rightShoulderSocket = frontal.rightShoulderSocket
    leftShoulderSocket = frontal.leftShoulderSocket
    rightHipSocket = frontal.rightHipSocket
    leftHipSocket = frontal.leftHipSocket
  } else {
    const profile = buildProfileTorsoSilhouette(
      pose.shoulder,
      pose.spineMid,
      pose.hip,
      chestDir,
      thicknessScale,
      boundingPoints,
    )
    torsoPath = profile.torsoPath
    chestFrontEdgePath = profile.chestFrontEdgePath
    pelvisPath = profile.pelvisPath
  }

  // Lado Izquierdo (azul acero sólido 100 % opaco; en frontal a escala simétrica 98 %, en perfil 90 % por perspectiva)
  const farScale = (orientation === 'front' ? 0.98 : 0.9) * thicknessScale
  const farShoulderR = roundCoord(4.0 * farScale)
  const farElbowR = roundCoord(3.1 * farScale)
  const farHandR = roundCoord(2.6 * farScale)
  const farHipR = roundCoord(5.1 * farScale)
  const farKneeR = roundCoord(3.8 * farScale)
  const farAnkleR = roundCoord(2.6 * farScale)

  const farLeft: VolumetricLimbPaths = {
    upperArm: buildRoundedLimbCapsule(
      leftShoulderSocket,
      pose.elbowB,
      farShoulderR,
      farElbowR,
      boundingPoints,
    ),
    forearm: buildRoundedLimbCapsule(
      pose.elbowB,
      pose.handB,
      farElbowR,
      roundCoord(2.3 * farScale),
      boundingPoints,
    ),
    thigh: buildRoundedLimbCapsule(
      leftHipSocket,
      pose.kneeB,
      farHipR,
      farKneeR,
      boundingPoints,
    ),
    shin: buildRoundedLimbCapsule(
      pose.kneeB,
      pose.footB,
      farKneeR,
      farAnkleR,
      boundingPoints,
    ),
    foot: buildDirectionalFootCapsule(
      pose.kneeB,
      pose.footB,
      orientation,
      'left',
      farScale,
      boundingPoints,
    ),
    shoulderRadius: farShoulderR,
    elbowRadius: farElbowR,
    handRadius: farHandR,
    hipRadius: farHipR,
    kneeRadius: farKneeR,
    ankleRadius: farAnkleR,
    handCenter: clampPointWithRadius(pose.handB, farHandR),
    elbowCenter: clampPointWithRadius(pose.elbowB, farElbowR),
    kneeCenter: clampPointWithRadius(pose.kneeB, farKneeR),
    footCenter: clampPointWithRadius(pose.footB, farAnkleR),
  }

  // Lado Derecho (marfil claro sólido 100 % opaco en primer plano)
  const nearScale = thicknessScale
  const nearShoulderR = roundCoord(4.2 * nearScale)
  const nearElbowR = roundCoord(3.3 * nearScale)
  const nearHandR = roundCoord(2.8 * nearScale)
  const nearHipR = roundCoord(5.4 * nearScale)
  const nearKneeR = roundCoord(4.0 * nearScale)
  const nearAnkleR = roundCoord(2.8 * nearScale)

  const nearRight: VolumetricLimbPaths = {
    upperArm: buildRoundedLimbCapsule(
      rightShoulderSocket,
      pose.elbowA,
      nearShoulderR,
      nearElbowR,
      boundingPoints,
    ),
    forearm: buildRoundedLimbCapsule(
      pose.elbowA,
      pose.handA,
      nearElbowR,
      roundCoord(2.5 * nearScale),
      boundingPoints,
    ),
    thigh: buildRoundedLimbCapsule(
      rightHipSocket,
      pose.kneeA,
      nearHipR,
      nearKneeR,
      boundingPoints,
    ),
    shin: buildRoundedLimbCapsule(
      pose.kneeA,
      pose.footA,
      nearKneeR,
      nearAnkleR,
      boundingPoints,
    ),
    foot: buildDirectionalFootCapsule(
      pose.kneeA,
      pose.footA,
      orientation,
      'right',
      nearScale,
      boundingPoints,
    ),
    shoulderRadius: nearShoulderR,
    elbowRadius: nearElbowR,
    handRadius: nearHandR,
    hipRadius: nearHipR,
    kneeRadius: nearKneeR,
    ankleRadius: nearAnkleR,
    handCenter: clampPointWithRadius(pose.handA, nearHandR),
    elbowCenter: clampPointWithRadius(pose.elbowA, nearElbowR),
    kneeCenter: clampPointWithRadius(pose.kneeA, nearKneeR),
    footCenter: clampPointWithRadius(pose.footA, nearAnkleR),
  }

  const neckPath = buildRoundedLimbCapsule(
    pose.shoulder,
    pose.head,
    roundCoord(3.0 * thicknessScale),
    roundCoord(2.6 * thicknessScale),
    boundingPoints,
  )

  const headRadius = roundCoord(compact ? 8.2 : 7.8)
  const { headCenter, headProfilePath, headFaceCuePath, gazePoint } =
    buildHeadProfileGeometry(
      pose.head,
      headRadius,
      orientation,
      faceFwd,
      faceUp,
      boundingPoints,
    )

  return {
    orientation,
    facingVector: faceFwd,
    farLeft,
    nearRight,
    rightShoulderSocket,
    leftShoulderSocket,
    torsoPath,
    chestFrontEdgePath,
    pelvisPath,
    pelvisRadius: roundCoord(5.4 * thicknessScale),
    neckPath,
    headCenter,
    headRadius,
    headProfilePath,
    headFaceCuePath,
    gazePoint,
    facingSign,
    thicknessScale,
    boundingPoints,
  }
}

export function normalizeCyclePhase(phase: number): number {
  if (!Number.isFinite(phase)) {
    return 0
  }
  const wrapped = phase % 1
  return wrapped < 0 ? wrapped + 1 : wrapped
}

export function getSceneCycleDurationMs(sceneId: MediaSceneId): number {
  if (
    sceneId === 'svg:broad-jump' ||
    sceneId === 'svg:burpee-flow' ||
    sceneId === 'svg:sprawl-reaction'
  ) {
    return 3300
  }
  if (sceneId === 'svg:frogger-squat' || sceneId === 'svg:plyo-split-lunge') {
    return 2900
  }
  return TEMPO_DURATION_MS[SCENE_TEMPO_PROFILE[sceneId]]
}

interface SceneTechniqueMeta {
  what: string
  how: string
  romStandard: string
}

const SCENE_TECHNIQUE_META: Readonly<Record<MediaSceneId, SceneTechniqueMeta>> = {
  'svg:adumu-spring': {
    what: 'Rebote elástico vertical en el sitio sobre metatarsos.',
    how: 'Tobillos reactivos, rodillas suaves y aterrizaje silencioso sin golpear talones.',
    romStandard: 'Despegue vertical · recepción en metatarsos',
  },
  'svg:directional-pogo': {
    what: 'Saltos elásticos cortos alternando desplazamientos laterales.',
    how: 'Contacto muy breve con el suelo, tronco erguido y tobillos reactivos.',
    romStandard: 'Rebote lateral rápido · talones libres',
  },
  'svg:broad-jump': {
    what: 'Salto horizontal explosivo con vuelo parabólico y aterrizaje adelante.',
    how: 'Carga cadera atrás, lanza brazos al frente y amortigua en sentadilla silenciosa.',
    romStandard: 'Despegue triple · aterrizaje silencioso',
  },
  'svg:frogger-squat': {
    what: 'Salto de rana desde plancha alta hasta sentadilla profunda por fuera de manos.',
    how: 'Manos firmes en el suelo, pies aterrizan planos abriendo cadera y pecho alto.',
    romStandard: 'Plancha recta → pies fuera de manos',
  },
  'svg:burpee-flow': {
    what: 'Ciclo completo suelo-pie: plancha, pecho controlado al suelo y salto vertical.',
    how: 'Baja y empuja en bloque sin hundir lumbar; recoge pies planos antes de despegar.',
    romStandard: 'Pecho al suelo → salto vertical completo',
  },
  'svg:sprawl-reaction': {
    what: 'Reacción suelo-pie a plancha firme y vuelta erguida sin salto vertical.',
    how: 'Bloquea abdomen en plancha alta y extiende completamente caderas al incorporarte.',
    romStandard: 'Plancha firme → erguido total (sin salto)',
  },
  'svg:plyo-split-lunge': {
    what: 'Zancada profunda con cambio explosivo de piernas en el aire.',
    how: 'Torso vertical, despegue limpio y recepción silenciosa alternando Der ↔ Izq.',
    romStandard: 'Cambio aéreo · rodilla trasera baja',
  },
  'svg:freeletics-squat': {
    what: 'Sentadilla completa de pie erguido hasta romper la paralela y volver a extender.',
    how: 'Cadera claramente bajo rodillas, brazos despejados del cuerpo y talones apoyados.',
    romStandard: 'Cadera < rodillas · extensión total arriba',
  },
  'svg:deep-squat-uncoil': {
    what: 'Sentadilla profunda con extensión vertical o apertura torácica completa.',
    how: 'Talones planos al fondo, rodillas hacia fuera y columna larga al extender.',
    romStandard: 'Sentadilla profunda → extensión completa',
  },
  'svg:cossack-squat': {
    what: 'Sentadilla lateral profunda alternando peso sobre una pierna y extendiendo la opuesta.',
    how: 'Talón apoyado en la pierna flexionada, pecho alto y pierna libre recta.',
    romStandard: 'Cadera profunda lateral · pierna opuesta recta',
  },
  'svg:pullup-strict': {
    what: 'Dominada estricta desde brazos totalmente largos hasta pasar barbilla sobre la barra.',
    how: 'Deprime escápulas, sube sin balanceo de piernas y baja hasta extensión total.',
    romStandard: 'Brazos largos → barbilla sobre barra',
  },
  'svg:primate-hang': {
    what: 'Cuelgue activo/descompresivo en barra con brazos largos.',
    how: 'Descomprime hombros y costillas respirando profundo sin encoger cuello.',
    romStandard: 'Brazos largos · descompresión axial',
  },
  'svg:hanging-leg-raise': {
    what: 'Elevación pélvica y de piernas colgado en barra con brazos estirados.',
    how: 'Enrolla la pelvis desde el abdomen y frena el descenso sin columpiarte.',
    romStandard: 'Brazos largos · piernas a horizontal',
  },
  'svg:floor-push': {
    what: 'Empuje estricto o explosivo en plancha manteniendo el cuerpo en bloque.',
    how: 'Codos a ~45°, pecho cerca del suelo y línea recta hombro-cadera-tobillo.',
    romStandard: 'Línea recta axial · pecho rasante',
  },
  'svg:hindu-dive': {
    what: 'Flexión Hindú continua: V invertida → barrido rasante → extensión cobra.',
    how: 'Pasa el pecho muy cerca del suelo, abre mirada al frente y vuelve a V alta.',
    romStandard: 'V invertida → barrido bajo → cobra',
  },
  'svg:parallettes-push': {
    what: 'Empuje profundo o soporte con muñecas rectas sobre paralelas.',
    how: 'Muñecas neutras en línea con el antebrazo y recorrido profundo controlado.',
    romStandard: 'Muñecas neutras · rango profundo',
  },
  'svg:quadruped-rock': {
    what: 'Balanceo o articulación espinal en cuadrupedia neutra.',
    how: 'Manos bajo hombros, rodillas bajo caderas y desplazamiento fluido con la respiración.',
    romStandard: 'Espalda neutra · cadera hacia talones',
  },
  'svg:forearm-quadruped': {
    what: 'Balanceo, delfín o plancha sobre antebrazos con cero carga en muñecas.',
    how: 'Codos firmes bajo hombros, escápulas activas y columna alineada.',
    romStandard: 'Apoyo en antebrazos · cero carga muñeca',
  },
  'svg:bird-dog-reach': {
    what: 'Extensión contralateral en cuadrupedia alargando brazo y pierna opuestos.',
    how: 'Busca longitud horizontal sin girar ni arquear la pelvis; alterna Der ↔ Izq.',
    romStandard: 'Línea horizontal larga · pelvis quieta',
  },
  'svg:leopard-crawl': {
    what: 'Locomoción cuadrúpeda contralateral con rodillas cerca del suelo.',
    how: 'Avanza mano y pie opuestos a la vez manteniendo la espalda plana y silenciosa.',
    romStandard: 'Paso cruzado · espalda plana estable',
  },
  'svg:mountain-climbers': {
    what: 'Escaladores veloces en plancha alta llevando rodillas alternas al pecho.',
    how: 'Hombros sobre manos, cadera baja sin rebotar y ritmo constante.',
    romStandard: 'Plancha baja · rodillas rápidas al pecho',
  },
  'svg:stalkers-lunge': {
    what: 'Zancada profunda y deslizamiento activo de cadera y tobillo.',
    how: 'Talón delantero firme, pelvis estable y apertura progresiva sin pinzamiento.',
    romStandard: 'Zancada amplia · talón delantero firme',
  },
  'svg:flat-sprint': {
    what: 'Sprint de aceleración y persecución con zancada reactiva.',
    how: 'Tronco inclinado al frente, braceo ágil y corte inmediato si baja la velocidad.',
    romStandard: 'Zancada reactiva · corte por velocidad',
  },
  'svg:hill-sprint': {
    what: 'Propulsión potente en cuesta o escaleras protegiendo articulaciones.',
    how: 'Inclínate con la pendiente impulsando con glúteo y metatarso.',
    romStandard: 'Impulso en pendiente · retorno caminando',
  },
  'svg:sled-drive': {
    what: 'Empuje o arrastre concéntrico de trineo con zancada completa.',
    how: 'Inclinación a 45°, columna neutra y extensión completa tobillo-rodilla-cadera.',
    romStandard: 'Inclinación 45° · empuje concéntrico',
  },
  'svg:rope-power': {
    what: 'Ondas o tracción potente de cuerda desde piernas y tronco.',
    how: 'Media sentadilla firme y transferencia fluida de cadera hacia las manos.',
    romStandard: 'Impulso desde cadera · amplitud constante',
  },
  'svg:rings-control': {
    what: 'Soporte, remo o movilidad en anillas aprovechando su rotación natural.',
    how: 'Escápulas firmes lejos de las orejas y cuerpo alineado en bloque.',
    romStandard: 'Escápulas activas · giro libre de muñeca',
  },
  'svg:clubbell-spiral': {
    what: 'Motor espiral en 3D trazando halo o molino controlado con maza.',
    how: 'Muñeca siempre alineada con el antebrazo, codo pegado en orden y core firme.',
    romStandard: 'Muñeca recta · halo ajustado 3D',
  },
  'svg:odd-object-carry': {
    what: 'Levantamiento o transporte erguido con carga irregular pegada al cuerpo.',
    how: 'Bisagra neutra al levantar y marcha alta sin inclinarte a los lados.',
    romStandard: 'Carga pegada al centro · columna neutra',
  },
  'svg:wooden-staff': {
    what: 'Apertura escapular en arco o espiral torácica guiada con palo.',
    how: 'Agarre amplio sin encoger hombros, respirando en todo el recorrido.',
    romStandard: 'Brazos largos · apertura escapular fluida',
  },
  'svg:shoulder-bridge': {
    what: 'Puente articulado supino elevando pelvis en línea recta.',
    how: 'Talones firmes, glúteos activos y descenso vértebra a vértebra sin arquear lumbar.',
    romStandard: 'Línea hombro-cadera-rodilla · control lumbar',
  },
  'svg:jackknife-vup': {
    what: 'Cierre en V uniendo simultáneamente torso y piernas extendidas arriba.',
    how: 'Arranca con lumbar apoyada, junta manos y puntas arriba y baja frenando.',
    romStandard: 'Extensión larga → cierre en V arriba',
  },
  'svg:dead-bug-supine': {
    what: 'Estabilización supina 90°-90° con extensión contralateral controlada.',
    how: 'Mantén la lumbar siempre apoyada al alargar brazo atrás y pierna opuesta.',
    romStandard: 'Lumbar fija al suelo · 90°-90° a extensión',
  },
  'svg:hard-rolling': {
    what: 'Volteo segmentado DNS liderado por mirada, cabeza y brazo cruzado.',
    how: 'Inicia desde el core sin empujarte con talones ni dar tirones bruscos.',
    romStandard: 'Espiral desde ojos y core · cero impulso',
  },
  'svg:active-sphinx': {
    what: 'Extensión dorsal prona y activación de cadena posterior en longitud.',
    how: 'Pelvis estable, cuello largo y elevación del esternón sin pinzar lumbar.',
    romStandard: 'Esternón largo · cuello neutro',
  },
  'svg:crab-panther': {
    what: 'Apertura anterior en puente cangrejo con transición giratoria fluida.',
    how: 'Empuja manos y pies elevando pelvis y abriendo el pecho con control.',
    romStandard: 'Pelvis alta · apertura anterior completa',
  },
  'svg:spiral-whip': {
    what: 'Rotación espiral global transmitida desde pies y cadera hasta brazos.',
    how: 'Rodillas suaves, brazos pesados y giro elástico sin rigidez en trapecios.',
    romStandard: 'Giro desde cadera · brazos sueltos',
  },
  'svg:single-leg-compass': {
    what: 'Equilibrio unipodal con alcance largo contrapesando el tronco.',
    how: 'Trípode plantar firme, pelvis nivelada y pierna libre en línea con el torso.',
    romStandard: 'Pelvis nivelada · apoyo plantar firme',
  },
  'svg:turkish-getup': {
    what: 'Transición suelo-pie controlada manteniendo el brazo guía vertical.',
    how: 'Mirada fija en el puño superior y cambios pausados de apoyo.',
    romStandard: 'Brazo guía vertical · suelo a pie limpio',
  },
  'svg:shin-box-9090': {
    what: 'Rotación sentada 90/90 y espiral torácica en eje vertical largo.',
    how: 'Isquiones apoyados, espalda larga y giro fluido sin desplomarte atrás.',
    romStandard: 'Columna vertical · rotación de cadera limpia',
  },
  'svg:contrology-rolldown': {
    what: 'Enrollado espinal vértebra a vértebra hasta plancha larga y vuelta.',
    how: 'Articula cervical, dorsal y lumbar con suavidad y alarga en plancha.',
    romStandard: 'Vértebra a vértebra → plancha larga',
  },
  'svg:side-bend-arch': {
    what: 'Elevación y arco lateral elongando toda la cadena fascial del costado.',
    how: 'Hombro de apoyo lejos de la oreja y apertura amplia de costillas superiores.',
    romStandard: 'Arco lateral amplio · hombro estable',
  },
  'svg:feline-pigeon-frog': {
    what: 'Descompresión profunda de caderas y espalda en suelo.',
    how: 'Exhalaciones largas (6–8 s) cediendo la tensión sin dolor articular punzante.',
    romStandard: 'Exhalación 6–8 s · sin pinzamiento',
  },
  'svg:wall-mobility': {
    what: 'Deslizamiento escapular o apertura axial usando la pared como guía.',
    how: 'Costillas conectadas sin arquear lumbar y hombros relajados al subir.',
    romStandard: 'Deslizamiento axial · costillas bajas',
  },
}

/**
 * Devuelve una ficha técnica concisa estilo Freeletics ("Qué · Cómo · Por qué")
 * combinando el estándar biomecánico de la escena y el propósito del ejercicio.
 */
export function resolveExerciseTechniqueBrief(
  exercise: Exercise,
  scene: ExerciseVisualScene,
): ExerciseTechniqueBrief {
  const meta = SCENE_TECHNIQUE_META[scene.id]
  const why =
    exercise.global_purpose && exercise.global_purpose.trim().length > 0
      ? exercise.global_purpose.trim()
      : scene.breath_cue
  return {
    what: meta.what,
    how: meta.how,
    why,
    romStandard: meta.romStandard,
  }
}

/**
 * Construye las 4 etapas/keyframes completos de una escena.
 * - En saltos y secuencias explosivas complejas de 8 nodos, alinea las 4 fases con el ciclo físico real.
 * - Cuando lateralityMode es alterno ('alternating_reps' | 'alternating_flow'),
 *   desarrolla el ciclo completo alternando físicamente el gesto Der (mitad 1) e Izq (mitad 2).
 */
export function buildSceneCycleStages(
  scene: ExerciseVisualScene,
  lateralityMode: ExerciseLateralityMode = 'bilateral',
): readonly [
  CycleKeyframeStage,
  CycleKeyframeStage,
  CycleKeyframeStage,
  CycleKeyframeStage,
] {
  const choreo = SCENE_CHOREOGRAPHY[scene.id]
  const jumpWaypoints = getJumpTrajectoryWaypoints(scene.id)

  if (jumpWaypoints && scene.id === 'svg:broad-jump') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'Preparación y carga',
        cue: 'Flexiona caderas atrás en la marca de salida con brazos cargados detrás.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Impulso y despegue',
        cue: 'Lanza brazos al frente y despega en triple extensión diagonal desde el suelo.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Fase aérea',
        cue: 'Vuelo parabólico recogiendo rodillas al frente para preparar la recepción.',
        pose: jumpWaypoints[4],
      },
      {
        index: 3,
        role: 'return',
        label: 'Recepción y retorno',
        cue: 'Aterriza silencioso en sentadilla profunda adelante y recolócate por el suelo.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:adumu-spring') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'Carga elástica',
        cue: 'Sobre metatarsos con rodillas suaves cargando el muelle tendinoso.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Impulso vertical',
        cue: 'Empuja reactivo con metatarsos extendiendo tobillos, rodillas y caderas.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Fase aérea',
        cue: 'Despegue vertical limpio y erguido en el aire sin rigidez en hombros.',
        pose: jumpWaypoints[4],
      },
      {
        index: 3,
        role: 'return',
        label: 'Recepción suave',
        cue: 'Recibe en silencio sobre metatarsos amortiguando para enlazar el siguiente salto.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:frogger-squat') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'Plancha alta firme',
        cue: 'Manos estables bajo hombros, espalda recta y abdomen bloqueado.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Salto de pies al frente',
        cue: 'Impulsa ambos pies hacia delante recogiendo rodillas sin soltar el apoyo.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Sentadilla rana profunda',
        cue: 'Aterriza con pies planos por fuera de manos, cadera bajo rodillas y pecho alto.',
        pose: jumpWaypoints[4],
      },
      {
        index: 3,
        role: 'return',
        label: 'Retorno aéreo a plancha',
        cue: 'Reapoya manos y devuelve ambas piernas atrás aterrizando en plancha sólida.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:burpee-flow') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'De pie erguido',
        cue: 'Postura vertical completa antes de flexionar caderas hacia el suelo.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Plancha y pecho al suelo',
        cue: 'Apoya manos, extiende piernas atrás y baja en bloque sin colapsar lumbar.',
        pose: jumpWaypoints[3],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Empuje y recogida',
        cue: 'Empuja el suelo en bloque recogiendo ambos pies planos cerca de las manos.',
        pose: jumpWaypoints[5],
      },
      {
        index: 3,
        role: 'return',
        label: 'Salto vertical limpio',
        cue: 'Extiéndete arriba con salto vertical silencioso y amortigua al caer.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:sprawl-reaction') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'De pie erguido',
        cue: 'Caderas y rodillas extendidas listas para bajar con rapidez.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Plancha sólida',
        cue: 'Lanza piernas atrás bloqueando el tronco sin bajar pecho ni hundir lumbar.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Recogida a sentadilla',
        cue: 'Trae los pies de un impulso firme hacia las manos con talones apoyados.',
        pose: jumpWaypoints[5],
      },
      {
        index: 3,
        role: 'return',
        label: 'Extensión sin salto',
        cue: 'Incorpórate erguido por completo manteniendo los pies firmes en el suelo.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:directional-pogo') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'Rebote lateral izq.',
        cue: 'Apoyo elástico breve sobre metatarsos a la izquierda sin bajar talones.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Cruce central rápido',
        cue: 'Rebota ágil al centro impulsando con tobillos reactivos.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Rebote lateral der.',
        cue: 'Aterriza suave a la derecha manteniendo tronco vertical y silencioso.',
        pose: jumpWaypoints[4],
      },
      {
        index: 3,
        role: 'return',
        label: 'Regreso elástico',
        cue: 'Enlaza el rebote de vuelta hacia el centro y la izquierda sin pausas.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  if (jumpWaypoints && scene.id === 'svg:plyo-split-lunge') {
    return [
      {
        index: 0,
        role: 'start',
        label: 'Despegue hacia Der',
        cue: 'Impulso vertical en el aire proyectando la pierna derecha al frente.',
        pose: jumpWaypoints[0],
      },
      {
        index: 1,
        role: 'transition',
        label: 'Lado Der · Zancada profunda',
        cue: 'Recepción silenciosa con torso erguido y pierna derecha liderando al frente.',
        pose: jumpWaypoints[2],
      },
      {
        index: 2,
        role: 'peak',
        label: 'Cambio aéreo Der → Izq',
        cue: 'Despega vertical cambiando ambas piernas en tijera en el aire.',
        pose: jumpWaypoints[4],
      },
      {
        index: 3,
        role: 'return',
        label: 'Lado Izq · Zancada profunda',
        cue: 'Aterriza amortiguando con pierna izquierda adelante y rodilla alineada.',
        pose: jumpWaypoints[6],
      },
    ]
  }

  const poseStart = extractPose(scene.frame_a)
  const poseRightPeak = extractPose(scene.frame_b)

  if (
    lateralityMode === 'alternating_reps' ||
    lateralityMode === 'alternating_flow'
  ) {
    const poseLeftPeak = buildLeftLeadingCounterpartPose(
      poseRightPeak,
      poseStart,
      scene.id,
    )
    const posePassToRight = buildAlternatingCrossoverPose(
      poseStart,
      poseRightPeak,
      poseLeftPeak,
      'right',
    )
    const posePassToLeft = buildAlternatingCrossoverPose(
      poseStart,
      poseRightPeak,
      poseLeftPeak,
      'left',
    )

    return [
      {
        index: 0,
        role: 'start',
        label: `${scene.phase_a_label} (base)`,
        cue: scene.cue_phase_a,
        pose: posePassToRight,
      },
      {
        index: 1,
        role: 'transition',
        label: `Lado Der · ${scene.phase_b_label}`,
        cue: `Ejecuta y proyecta liderando con el lado derecho (Der): ${scene.cue_phase_b}`,
        pose: poseRightPeak,
      },
      {
        index: 2,
        role: 'peak',
        label: `Cambio fluido Der → Izq`,
        cue: choreo.transitionCue,
        pose: posePassToLeft,
      },
      {
        index: 3,
        role: 'return',
        label: `Lado Izq · ${scene.phase_b_label}`,
        cue: `Alterna de forma simétrica liderando ahora con el lado izquierdo (Izq).`,
        pose: poseLeftPeak,
      },
    ]
  }

  const poseTransition = buildOffsetPose(
    poseStart,
    poseRightPeak,
    choreo.transitionMix,
    choreo.transitionDeltas,
  )
  const poseReturn = buildOffsetPose(
    poseStart,
    poseRightPeak,
    choreo.returnMix,
    choreo.returnDeltas,
  )

  return [
    {
      index: 0,
      role: 'start',
      label: scene.phase_a_label,
      cue: scene.cue_phase_a,
      pose: poseStart,
    },
    {
      index: 1,
      role: 'transition',
      label: choreo.transitionLabel,
      cue: choreo.transitionCue,
      pose: poseTransition,
    },
    {
      index: 2,
      role: 'peak',
      label: scene.phase_b_label,
      cue: scene.cue_phase_b,
      pose: poseRightPeak,
    },
    {
      index: 3,
      role: 'return',
      label: choreo.returnLabel,
      cue: choreo.returnCue,
      pose: poseReturn,
    },
  ]
}

export function getCyclePhaseForStage(stageIndex: CycleStageIndex): number {
  return stageIndex / CYCLE_STAGE_COUNT
}

export function resolveActiveStageIndex(cyclePhase: number): CycleStageIndex {
  const u = normalizeCyclePhase(cyclePhase)
  const shifted = normalizeCyclePhase(u + 0.125)
  const idx = Math.floor(shifted * CYCLE_STAGE_COUNT) % CYCLE_STAGE_COUNT
  return idx as CycleStageIndex
}

export function resolveActiveLeadSide(
  lateralityMode: ExerciseLateralityMode,
  stageIndex: CycleStageIndex,
): ActiveLeadSide {
  if (lateralityMode === 'bilateral') {
    return 'both'
  }
  if (lateralityMode === 'unilateral_switch') {
    return 'right'
  }
  // En alternos: etapas 0-1 lideradas por Der (pico Der en etapa 1), etapas 2-3 hacia/en pico Izq
  return stageIndex <= 1 ? 'right' : 'left'
}

export function computeLoopBlend(
  cyclePhase: number,
  sceneId: MediaSceneId,
): number {
  const u = normalizeCyclePhase(cyclePhase)
  const baseWave = 0.5 - 0.5 * Math.cos(2 * Math.PI * u)
  const profile = SCENE_TEMPO_PROFILE[sceneId]

  if (profile === 'elastic') {
    return roundCoord(clamp(Math.pow(baseWave, 0.88), 0, 1))
  }
  if (profile === 'parasympathetic') {
    const smooth = baseWave * baseWave * (3 - 2 * baseWave)
    return roundCoord(clamp(smooth, 0, 1))
  }
  return roundCoord(clamp(baseWave, 0, 1))
}

function buildTravelingRopePath(
  hand: Point2D,
  anchor: Point2D,
  cyclePhase: number,
  phaseOffsetRad: number,
  amplitude: number,
): { path: string; points: Point2D[] } {
  const segments = 8
  const points: Point2D[] = []

  for (let i = 0; i <= segments; i++) {
    const s = i / segments
    const baseX = lerp(hand.x, anchor.x, s)
    const baseY = lerp(hand.y, anchor.y, s)
    const envelope = Math.sin(Math.PI * s)
    const wave =
      Math.sin(s * 2.4 * Math.PI - cyclePhase * 4 * Math.PI + phaseOffsetRad) *
      amplitude *
      envelope
    points.push({
      x: roundCoord(clamp(baseX, SVG_SAFE_MIN_X, SVG_SAFE_MAX_X)),
      y: roundCoord(clamp(baseY + wave, 12, 134)),
    })
  }

  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const midX = roundCoord((prev.x + curr.x) / 2)
    const midY = roundCoord((prev.y + curr.y) / 2)
    d += ` Q ${prev.x} ${prev.y} ${midX} ${midY}`
  }
  const last = points[points.length - 1]
  d += ` L ${last.x} ${last.y}`

  return { path: d, points }
}

export function computeApparatusGeometry(
  apparatus: SceneApparatus,
  pose: InterpolatedStickPose,
  blend: number,
  cyclePhase: number,
): DynamicApparatusGeometry {
  const t = clamp(blend, 0, 1)
  const u = normalizeCyclePhase(cyclePhase)

  switch (apparatus) {
    case 'rings': {
      const ringRy = 7.5
      const ringRx = roundCoord(lerp(7.5, 5.0, t))
      const turnoutShift = roundCoord(lerp(0, 2.8, t))
      const ringCenterA: Point2D = {
        x: roundCoord(clamp(pose.handA.x - turnoutShift, 14, 206)),
        y: pose.handA.y,
      }
      const ringCenterB: Point2D = {
        x: roundCoord(clamp(pose.handB.x + turnoutShift, 14, 206)),
        y: pose.handB.y,
      }
      const ringAnchorAx = roundCoord(clamp(pose.handA.x, 14, 206))
      const ringAnchorBx = roundCoord(clamp(pose.handB.x, 14, 206))
      const controlPoints: Point2D[] = [
        { x: ringAnchorAx, y: 6 },
        { x: ringAnchorBx, y: 6 },
        { x: ringCenterA.x - ringRx, y: clamp(ringCenterA.y - ringRy, 6, 136) },
        { x: ringCenterB.x + ringRx, y: clamp(ringCenterB.y - ringRy, 6, 136) },
        { x: ringCenterA.x, y: clamp(ringCenterA.y + ringRy, 6, 138) },
        { x: ringCenterB.x, y: clamp(ringCenterB.y + ringRy, 6, 138) },
      ]
      return {
        apparatus,
        ringRx,
        ringRy,
        ringCenterA,
        ringCenterB,
        ringAnchorAx,
        ringAnchorBx,
        controlPoints,
      }
    }

    case 'sled': {
      const sledX = roundCoord(clamp(pose.handA.x, 152, 166))
      return {
        apparatus,
        sledX,
        controlPoints: [
          { x: sledX - 8, y: 133 },
          { x: sledX, y: 62 },
          { x: sledX + 38, y: 112 },
          { x: sledX + 38, y: 133 },
        ],
      }
    }

    case 'rope': {
      const anchorA: Point2D = { x: 200, y: 76 }
      const anchorB: Point2D = { x: 200, y: 78 }
      const primary = buildTravelingRopePath(pose.handA, anchorA, u, 0, 17)
      const secondary = buildTravelingRopePath(
        pose.handB,
        anchorB,
        u,
        Math.PI,
        13,
      )
      return {
        apparatus,
        ropePathA: primary.path,
        ropePathB: secondary.path,
        controlPoints: [...primary.points, ...secondary.points],
      }
    }

    case 'clubbell': {
      const angleRad = -Math.PI / 2 - u * 2 * Math.PI
      const smoothLenWave = 0.5 - 0.5 * Math.cos(2 * Math.PI * u)
      const shaftLen = lerp(23, 20, smoothLenWave)
      const rawTipX = pose.handB.x + Math.cos(angleRad) * shaftLen
      const rawTipY = pose.handB.y + Math.sin(angleRad) * shaftLen
      const headRadius = 5
      const clubbellShaftEnd: Point2D = {
        x: roundCoord(clamp(rawTipX, 14, 206)),
        y: roundCoord(clamp(rawTipY, 13, 130)),
      }
      const dx = clubbellShaftEnd.x - pose.handB.x
      const dy = clubbellShaftEnd.y - pose.handB.y
      const dist = Math.hypot(dx, dy) || 1
      const clubbellHeadCenter: Point2D = {
        x: roundCoord(
          clamp(clubbellShaftEnd.x + (dx / dist) * 2.5, 13, 207),
        ),
        y: roundCoord(
          clamp(clubbellShaftEnd.y + (dy / dist) * 2.5, 12, 131),
        ),
      }
      return {
        apparatus,
        clubbellShaftEnd,
        clubbellHeadCenter,
        clubbellHeadRadius: headRadius,
        controlPoints: [
          pose.handB,
          clubbellShaftEnd,
          {
            x: clubbellHeadCenter.x - headRadius,
            y: clubbellHeadCenter.y - headRadius,
          },
          {
            x: clubbellHeadCenter.x + headRadius,
            y: clubbellHeadCenter.y + headRadius,
          },
        ],
      }
    }

    case 'odd_object': {
      const oddObjectRx = 13.5
      const oddObjectRy = 9.5
      const oddObjectCenter: Point2D = {
        x: roundCoord(clamp(pose.handA.x + lerp(2, 4, t), 22, 198)),
        y: roundCoord(clamp(pose.handA.y + lerp(3, -2, t), 18, 126)),
      }
      const oddObjectRotationDeg = roundCoord(lerp(12, -10, t))
      return {
        apparatus,
        oddObjectCenter,
        oddObjectRx,
        oddObjectRy,
        oddObjectRotationDeg,
        controlPoints: [
          {
            x: oddObjectCenter.x - oddObjectRx,
            y: oddObjectCenter.y - oddObjectRy,
          },
          {
            x: oddObjectCenter.x + oddObjectRx,
            y: oddObjectCenter.y + oddObjectRy,
          },
        ],
      }
    }

    case 'staff': {
      const dx = pose.handB.x - pose.handA.x
      const dy = pose.handB.y - pose.handA.y
      const len = Math.hypot(dx, dy) || 1
      const extX = (dx / len) * 16
      const extY = (dy / len) * 16
      const staffStart: Point2D = {
        x: roundCoord(clamp(pose.handA.x - extX, 8, 212)),
        y: roundCoord(clamp(pose.handA.y - extY, 8, 134)),
      }
      const staffEnd: Point2D = {
        x: roundCoord(clamp(pose.handB.x + extX, 8, 212)),
        y: roundCoord(clamp(pose.handB.y + extY, 8, 134)),
      }
      return {
        apparatus,
        staffStart,
        staffEnd,
        controlPoints: [staffStart, staffEnd],
      }
    }

    case 'bar':
      return {
        apparatus,
        controlPoints: [
          { x: 28, y: 16 },
          { x: 192, y: 16 },
          { x: 36, y: 136 },
          { x: 184, y: 136 },
        ],
      }

    case 'parallettes':
      return {
        apparatus,
        controlPoints: [
          { x: 54, y: 118 },
          { x: 92, y: 118 },
          { x: 54, y: 134 },
          { x: 92, y: 134 },
        ],
      }

    case 'hill':
      return {
        apparatus,
        controlPoints: [
          { x: 16, y: 136 },
          { x: 204, y: 82 },
          { x: 204, y: 136 },
        ],
      }

    case 'wall':
      return {
        apparatus,
        controlPoints: [
          { x: 184, y: 12 },
          { x: 184, y: 136 },
        ],
      }

    case 'floor':
    default:
      return {
        apparatus: 'floor',
        controlPoints: [
          { x: 16, y: 136 },
          { x: 204, y: 136 },
        ],
      }
  }
}

function buildSceneRomGuides(sceneId: MediaSceneId): readonly RomReferenceGuide[] {
  switch (sceneId) {
    case 'svg:freeletics-squat':
    case 'svg:deep-squat-uncoil':
    case 'svg:cossack-squat':
      return [
        {
          kind: 'depth_line',
          x1: 30,
          y1: 104,
          x2: 190,
          y2: 104,
          label: '90°',
        },
      ]
    case 'svg:frogger-squat':
      return [
        {
          kind: 'depth_line',
          x1: 42,
          y1: 104,
          x2: 132,
          y2: 104,
          label: '90°',
        },
      ]
    case 'svg:pullup-strict':
      return [
        {
          kind: 'target_line',
          x1: 36,
          y1: 16,
          x2: 184,
          y2: 16,
          label: 'BARBILLA',
        },
      ]
    case 'svg:floor-push':
    case 'svg:sprawl-reaction':
    case 'svg:mountain-climbers':
    case 'svg:forearm-quadruped':
    case 'svg:bird-dog-reach':
      return [
        {
          kind: 'alignment_line',
          x1: 34,
          y1: 80,
          x2: 192,
          y2: 80,
        },
      ]
    case 'svg:shoulder-bridge':
    case 'svg:dead-bug-supine':
      return [
        {
          kind: 'alignment_line',
          x1: 42,
          y1: 126,
          x2: 186,
          y2: 126,
        },
      ]
    default:
      return []
  }
}

export function computeEnvironmentCues(
  sceneId: MediaSceneId,
  apparatus: SceneApparatus,
  pose: InterpolatedStickPose,
  cyclePhase: number,
): SceneEnvironmentCues {
  const u = normalizeCyclePhase(cyclePhase)
  const lowestFootY = Math.max(pose.footA.y, pose.footB.y)
  const airClearancePx =
    apparatus === 'bar' || apparatus === 'rings' || apparatus === 'hill'
      ? 0
      : roundCoord(Math.max(0, 132 - lowestFootY))
  const romGuides = buildSceneRomGuides(sceneId)

  if (sceneId === 'svg:broad-jump') {
    return {
      groundTicks: [],
      jumpArcPath: 'M 70 132 Q 108 50 146 132',
      launchMarkX: 68,
      landingMarkX: 146,
      romGuides,
      airClearancePx,
      isJumpScene: true,
    }
  }

  if (sceneId === 'svg:frogger-squat') {
    return {
      groundTicks: [],
      jumpArcPath: 'M 184 130 Q 136 92 92 130',
      launchMarkX: 184,
      landingMarkX: 92,
      romGuides,
      airClearancePx,
      isJumpScene: true,
    }
  }

  if (sceneId === 'svg:burpee-flow') {
    return {
      groundTicks: [],
      launchMarkX: 96,
      romGuides: [
        {
          kind: 'target_line',
          x1: 68,
          y1: 16,
          x2: 124,
          y2: 16,
          label: 'SALTO',
        },
      ],
      airClearancePx,
      isJumpScene: true,
    }
  }

  if (sceneId === 'svg:adumu-spring') {
    return {
      groundTicks: [],
      launchMarkX: 110,
      romGuides,
      airClearancePx,
      isJumpScene: true,
    }
  }

  if (sceneId === 'svg:directional-pogo') {
    return {
      groundTicks: [],
      targetPadXs: [78, 110, 142],
      romGuides,
      airClearancePx,
      isJumpScene: true,
    }
  }

  if (sceneId === 'svg:plyo-split-lunge') {
    return {
      groundTicks: [],
      launchMarkX: 108,
      romGuides: [
        {
          kind: 'target_line',
          x1: 72,
          y1: 100,
          x2: 144,
          y2: 100,
        },
      ],
      airClearancePx,
      isJumpScene: true,
    }
  }

  // Referencia móvil de suelo/cuesta para escenas de locomoción y propulsión
  if (
    sceneId === 'svg:flat-sprint' ||
    sceneId === 'svg:sled-drive' ||
    sceneId === 'svg:leopard-crawl'
  ) {
    const movingRight = sceneId !== 'svg:leopard-crawl'
    const tickCount = 4
    const span = 168
    const startX = 24
    const ticks: GroundReferenceTick[] = []
    for (let i = 0; i < tickCount; i++) {
      const rawPhase = movingRight
        ? normalizeCyclePhase(i / tickCount - u)
        : normalizeCyclePhase(i / tickCount + u)
      const x = roundCoord(startX + rawPhase * span)
      ticks.push({
        x1: x,
        y1: 136,
        x2: roundCoord(clamp(x + 8, 18, 202)),
        y2: 136,
      })
    }
    return {
      groundTicks: ticks,
      romGuides,
      airClearancePx,
      isJumpScene: false,
    }
  }

  if (sceneId === 'svg:hill-sprint') {
    const tickCount = 4
    const ticks: GroundReferenceTick[] = []
    for (let i = 0; i < tickCount; i++) {
      const s = normalizeCyclePhase(i / tickCount - u)
      const sEnd = Math.min(0.96, s + 0.05)
      const x1 = roundCoord(lerp(22, 198, s))
      const y1 = roundCoord(lerp(134, 84, s))
      const x2 = roundCoord(lerp(22, 198, sEnd))
      const y2 = roundCoord(lerp(134, 84, sEnd))
      ticks.push({ x1, y1, x2, y2 })
    }
    return {
      groundTicks: ticks,
      romGuides,
      airClearancePx,
      isJumpScene: false,
    }
  }

  return {
    groundTicks: [],
    romGuides,
    airClearancePx,
    isJumpScene: false,
  }
}

export function computeGroundShadow(
  pose: InterpolatedStickPose,
  apparatus: SceneApparatus,
): GroundShadowGeometry {
  if (apparatus === 'hill') {
    const cx = roundCoord(clamp((pose.footA.x + pose.footB.x) / 2, 34, 186))
    return { cx, cy: 134, rx: 24, ry: 3.2, opacity: 0.24 }
  }
  const minFootY = Math.max(pose.footA.y, pose.footB.y)
  const clearance = Math.max(0, 132 - minFootY)
  const scale = clamp(1 - clearance / 52, 0.36, 1)
  const cx = roundCoord(
    clamp((pose.footA.x + pose.footB.x + pose.hip.x) / 3, 28, 192),
  )
  return {
    cx,
    cy: 136,
    rx: roundCoord(26 * scale),
    ry: roundCoord(3.4 * scale),
    opacity: roundCoord(0.42 * scale),
  }
}

/**
 * Calcula un fotograma completo interpolado en un instante dado del ciclo de 4 fases u ∈ [0, 1).
 * Soporta sobrecarga retrocompatible con explicitStageIndex y modo compacto para miniaturas.
 */
export function sampleExerciseAnimationFrame(
  scene: ExerciseVisualScene,
  cyclePhase: number,
  explicitStageIndex?: CycleStageIndex,
  lateralityMode: ExerciseLateralityMode = 'bilateral',
  compact = false,
): InterpolatedSceneFrame {
  const isAlternating =
    lateralityMode === 'alternating_reps' ||
    lateralityMode === 'alternating_flow'
  const stages = buildSceneCycleStages(scene, lateralityMode)
  const jumpWaypoints = getJumpTrajectoryWaypoints(scene.id)
  const u =
    explicitStageIndex !== undefined
      ? getCyclePhaseForStage(explicitStageIndex)
      : normalizeCyclePhase(cyclePhase)
  const profile = SCENE_TEMPO_PROFILE[scene.id]
  const blend = computeLoopBlend(u, scene.id)
  const activeStageIndex: CycleStageIndex =
    explicitStageIndex !== undefined
      ? explicitStageIndex
      : resolveActiveStageIndex(u)
  const activeStage = stages[activeStageIndex]
  const activePhase: 'a' | 'b' = activeStageIndex === 2 ? 'b' : 'a'
  const leadSide = resolveActiveLeadSide(lateralityMode, activeStageIndex)

  const pose =
    explicitStageIndex !== undefined
      ? stages[explicitStageIndex].pose
      : jumpWaypoints
        ? interpolateCyclicPoses(jumpWaypoints, u, profile, false, true)
        : interpolateCyclicPoses(
            [stages[0].pose, stages[1].pose, stages[2].pose, stages[3].pose],
            u,
            profile,
            isAlternating,
            false,
          )

  const orientation = getSceneOrientation(scene.id)
  const volumetric = buildVolumetricFigureGeometry(
    pose,
    compact,
    orientation,
    scene.id,
  )
  const apparatus = computeApparatusGeometry(scene.apparatus, pose, blend, u)
  const environment = computeEnvironmentCues(scene.id, scene.apparatus, pose, u)
  const shadow = computeGroundShadow(pose, scene.apparatus)

  const arrowOpacityA = roundCoord(clamp(1 - blend * 1.4, 0, 0.72))
  const arrowOpacityB = roundCoord(clamp((blend - 0.3) * 1.4, 0, 0.72))

  return {
    cyclePhase: u,
    blend,
    activePhase,
    activeStageIndex,
    activeStage,
    stages,
    leadSide,
    pose,
    volumetric,
    environment,
    arrowOpacityA,
    arrowOpacityB,
    shadow,
    apparatus,
  }
}
