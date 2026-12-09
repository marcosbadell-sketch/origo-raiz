import type { Exercise } from '../types/domain'

export const MEDIA_SCENE_IDS = [
  'svg:adumu-spring',
  'svg:broad-jump',
  'svg:hard-rolling',
  'svg:quadruped-rock',
  'svg:leopard-crawl',
  'svg:deep-squat-uncoil',
  'svg:active-sphinx',
  'svg:stalkers-lunge',
  'svg:primate-hang',
  'svg:crab-panther',
  'svg:spiral-whip',
  'svg:single-leg-compass',
  'svg:turkish-getup',
  'svg:shin-box-9090',
  'svg:contrology-rolldown',
  'svg:shoulder-bridge',
  'svg:side-bend-arch',
  'svg:feline-pigeon-frog',
  'svg:sled-drive',
  'svg:rope-power',
  'svg:rings-control',
  'svg:clubbell-spiral',
  'svg:odd-object-carry',
  'svg:wooden-staff',
  'svg:parallettes-push',
  'svg:floor-push',
  'svg:hill-sprint',
  'svg:flat-sprint',
  'svg:wall-mobility',
] as const

export type MediaSceneId = (typeof MEDIA_SCENE_IDS)[number]

export type SceneApparatus =
  | 'floor'
  | 'bar'
  | 'rings'
  | 'sled'
  | 'rope'
  | 'clubbell'
  | 'odd_object'
  | 'staff'
  | 'parallettes'
  | 'hill'
  | 'wall'

export interface Point2D {
  x: number
  y: number
}

export interface MotionArrow {
  from: Point2D
  to: Point2D
  accent?: 'amber' | 'emerald' | 'sky'
}

export interface StickPoseFrame {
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
  arrows: readonly MotionArrow[]
}

export interface ExerciseVisualScene {
  id: MediaSceneId
  title: string
  apparatus: SceneApparatus
  phase_a_label: string
  phase_b_label: string
  cue_phase_a: string
  cue_phase_b: string
  breath_cue: string
  frame_a: StickPoseFrame
  frame_b: StickPoseFrame
}

export interface ResolvedExerciseVisual {
  scene: ExerciseVisualScene
  source: 'explicit_media_asset' | 'catalog_curated' | 'archetype_fallback'
  /** true cuando conviene destacar la guía visual (sin equivalente Freeletics o media_asset explícito) */
  featured_offline_guide: boolean
}

const REMOTE_OR_UNSAFE_MEDIA_REGEX = /^(?:https?:|\/\/|data:|blob:|javascript:)/i

export const EXERCISE_VISUAL_SCENES: Readonly<
  Record<MediaSceneId, ExerciseVisualScene>
> = {
  'svg:adumu-spring': {
    id: 'svg:adumu-spring',
    title: 'Muelle tendinoso vertical (Adumu / Pogos)',
    apparatus: 'floor',
    phase_a_label: 'Carga elástica',
    phase_b_label: 'Despegue silencioso',
    cue_phase_a: 'Erguido sobre metatarsos, rodillas suaves y brazos sueltos.',
    cue_phase_b: 'Rebote vertical limpio sin golpear talones; corta si pesa.',
    breath_cue: 'Respiración nasal calma · columna vertical sin rigidez',
    frame_a: {
      head: { x: 110, y: 26 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 100, y: 66 },
      handA: { x: 96, y: 86 },
      elbowB: { x: 120, y: 66 },
      handB: { x: 124, y: 86 },
      kneeA: { x: 105, y: 108 },
      footA: { x: 104, y: 130 },
      kneeB: { x: 116, y: 108 },
      footB: { x: 117, y: 130 },
      arrows: [
        { from: { x: 74, y: 118 }, to: { x: 74, y: 74 }, accent: 'amber' },
        { from: { x: 146, y: 118 }, to: { x: 146, y: 74 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 12 },
      shoulder: { x: 110, y: 30 },
      spineMid: { x: 110, y: 50 },
      hip: { x: 110, y: 70 },
      elbowA: { x: 100, y: 52 },
      handA: { x: 97, y: 72 },
      elbowB: { x: 120, y: 52 },
      handB: { x: 123, y: 72 },
      kneeA: { x: 105, y: 94 },
      footA: { x: 105, y: 116 },
      kneeB: { x: 115, y: 94 },
      footB: { x: 115, y: 116 },
      arrows: [
        { from: { x: 74, y: 96 }, to: { x: 74, y: 48 }, accent: 'emerald' },
        { from: { x: 146, y: 96 }, to: { x: 146, y: 48 }, accent: 'emerald' },
      ],
    },
  },
  'svg:broad-jump': {
    id: 'svg:broad-jump',
    title: 'Proyección horizontal elástica',
    apparatus: 'floor',
    phase_a_label: 'Carga de cadera',
    phase_b_label: 'Triple extensión',
    cue_phase_a: 'Cadera atrás cargando cadena posterior, brazos detrás del torso.',
    cue_phase_b: 'Proyección al frente con extensión completa y aterrizaje silencioso.',
    breath_cue: 'Exhala en el impulso · amortigua en sentadilla fluida',
    frame_a: {
      head: { x: 86, y: 52 },
      shoulder: { x: 78, y: 66 },
      spineMid: { x: 68, y: 78 },
      hip: { x: 58, y: 92 },
      elbowA: { x: 56, y: 72 },
      handA: { x: 38, y: 78 },
      elbowB: { x: 64, y: 76 },
      handB: { x: 46, y: 84 },
      kneeA: { x: 82, y: 108 },
      footA: { x: 70, y: 132 },
      kneeB: { x: 90, y: 108 },
      footB: { x: 78, y: 132 },
      arrows: [
        { from: { x: 98, y: 62 }, to: { x: 150, y: 46 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 154, y: 30 },
      shoulder: { x: 142, y: 42 },
      spineMid: { x: 126, y: 58 },
      hip: { x: 110, y: 74 },
      elbowA: { x: 162, y: 36 },
      handA: { x: 184, y: 26 },
      elbowB: { x: 158, y: 44 },
      handB: { x: 180, y: 38 },
      kneeA: { x: 92, y: 94 },
      footA: { x: 74, y: 112 },
      kneeB: { x: 102, y: 98 },
      footB: { x: 86, y: 118 },
      arrows: [
        { from: { x: 74, y: 112 }, to: { x: 156, y: 58 }, accent: 'emerald' },
      ],
    },
  },
  'svg:hard-rolling': {
    id: 'svg:hard-rolling',
    title: 'Volteo segmentado DNS (Hard Rolling)',
    apparatus: 'floor',
    phase_a_label: 'Supino extendido',
    phase_b_label: 'Torsión sin impulso',
    cue_phase_a: 'Brazos largos sobre la cabeza, piernas relajadas sin empujar.',
    cue_phase_b: 'Ojos, brazo y torso inician el giro en espiral desde el core.',
    breath_cue: 'Exhala suave durante la torsión · cero tirones de talones',
    frame_a: {
      head: { x: 54, y: 118 },
      shoulder: { x: 74, y: 122 },
      spineMid: { x: 102, y: 124 },
      hip: { x: 128, y: 124 },
      elbowA: { x: 46, y: 112 },
      handA: { x: 24, y: 112 },
      elbowB: { x: 50, y: 124 },
      handB: { x: 26, y: 126 },
      kneeA: { x: 160, y: 124 },
      footA: { x: 192, y: 124 },
      kneeB: { x: 158, y: 129 },
      footB: { x: 190, y: 130 },
      arrows: [
        { from: { x: 42, y: 102 }, to: { x: 104, y: 76 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 64, y: 98 },
      shoulder: { x: 82, y: 104 },
      spineMid: { x: 108, y: 114 },
      hip: { x: 132, y: 122 },
      elbowA: { x: 96, y: 80 },
      handA: { x: 118, y: 70 },
      elbowB: { x: 62, y: 118 },
      handB: { x: 40, y: 124 },
      kneeA: { x: 162, y: 124 },
      footA: { x: 192, y: 124 },
      kneeB: { x: 160, y: 129 },
      footB: { x: 190, y: 130 },
      arrows: [
        { from: { x: 88, y: 86 }, to: { x: 128, y: 94 }, accent: 'emerald' },
      ],
    },
  },
  'svg:quadruped-rock': {
    id: 'svg:quadruped-rock',
    title: 'Cuadrupedia articulada DNS / Felina',
    apparatus: 'floor',
    phase_a_label: 'Cuadrupedia neutra',
    phase_b_label: 'Balanceo y apertura',
    cue_phase_a: 'Manos bajo hombros, rodillas bajo caderas y espalda larga.',
    cue_phase_b: 'Desplaza cadera atrás o articula columna vértebra a vértebra.',
    breath_cue: 'Inhala abriendo costillas · exhala deslizando pelvis atrás',
    frame_a: {
      head: { x: 66, y: 74 },
      shoulder: { x: 84, y: 80 },
      spineMid: { x: 112, y: 80 },
      hip: { x: 140, y: 80 },
      elbowA: { x: 84, y: 106 },
      handA: { x: 84, y: 132 },
      elbowB: { x: 92, y: 106 },
      handB: { x: 92, y: 132 },
      kneeA: { x: 140, y: 130 },
      footA: { x: 174, y: 132 },
      kneeB: { x: 148, y: 130 },
      footB: { x: 180, y: 132 },
      arrows: [
        { from: { x: 136, y: 64 }, to: { x: 170, y: 76 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 88, y: 82 },
      shoulder: { x: 106, y: 88 },
      spineMid: { x: 132, y: 94 },
      hip: { x: 162, y: 104 },
      elbowA: { x: 90, y: 110 },
      handA: { x: 74, y: 132 },
      elbowB: { x: 98, y: 112 },
      handB: { x: 82, y: 132 },
      kneeA: { x: 140, y: 130 },
      footA: { x: 176, y: 132 },
      kneeB: { x: 148, y: 130 },
      footB: { x: 182, y: 132 },
      arrows: [
        { from: { x: 166, y: 88 }, to: { x: 132, y: 72 }, accent: 'emerald' },
      ],
    },
  },
  'svg:leopard-crawl': {
    id: 'svg:leopard-crawl',
    title: 'Locomoción cuadrúpeda contralateral',
    apparatus: 'floor',
    phase_a_label: 'Base suspendida',
    phase_b_label: 'Paso cruzado silencioso',
    cue_phase_a: 'Rodillas a 2–3 cm del suelo, espalda plana como una mesa.',
    cue_phase_b: 'Avanza mano y pie opuestos a la vez manteniendo pelvis quieta.',
    breath_cue: 'Presión intraabdominal suave · respiración continua por nariz',
    frame_a: {
      head: { x: 64, y: 80 },
      shoulder: { x: 82, y: 86 },
      spineMid: { x: 110, y: 86 },
      hip: { x: 138, y: 86 },
      elbowA: { x: 82, y: 110 },
      handA: { x: 82, y: 132 },
      elbowB: { x: 90, y: 110 },
      handB: { x: 90, y: 132 },
      kneeA: { x: 136, y: 120 },
      footA: { x: 158, y: 132 },
      kneeB: { x: 146, y: 120 },
      footB: { x: 168, y: 132 },
      arrows: [
        { from: { x: 72, y: 124 }, to: { x: 46, y: 124 }, accent: 'amber' },
        { from: { x: 150, y: 124 }, to: { x: 126, y: 124 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 52, y: 80 },
      shoulder: { x: 70, y: 86 },
      spineMid: { x: 98, y: 86 },
      hip: { x: 126, y: 86 },
      elbowA: { x: 60, y: 108 },
      handA: { x: 52, y: 132 },
      elbowB: { x: 80, y: 110 },
      handB: { x: 84, y: 132 },
      kneeA: { x: 114, y: 118 },
      footA: { x: 134, y: 132 },
      kneeB: { x: 142, y: 120 },
      footB: { x: 166, y: 132 },
      arrows: [
        { from: { x: 116, y: 70 }, to: { x: 66, y: 70 }, accent: 'emerald' },
      ],
    },
  },
  'svg:deep-squat-uncoil': {
    id: 'svg:deep-squat-uncoil',
    title: 'Sentadilla profunda y apertura torácica',
    apparatus: 'floor',
    phase_a_label: 'Sentadilla de base',
    phase_b_label: 'Extensión / Rotación',
    cue_phase_a: 'Talones apoyados, caderas al fondo, rodillas hacia fuera.',
    cue_phase_b: 'Rota el pecho hacia el cielo o extiéndete en "Y" completa.',
    breath_cue: 'Inhala al abrir el torso · exhala asentando caderas',
    frame_a: {
      head: { x: 114, y: 58 },
      shoulder: { x: 104, y: 74 },
      spineMid: { x: 94, y: 92 },
      hip: { x: 86, y: 112 },
      elbowA: { x: 114, y: 96 },
      handA: { x: 124, y: 112 },
      elbowB: { x: 108, y: 96 },
      handB: { x: 118, y: 128 },
      kneeA: { x: 122, y: 98 },
      footA: { x: 108, y: 132 },
      kneeB: { x: 128, y: 102 },
      footB: { x: 116, y: 132 },
      arrows: [
        { from: { x: 132, y: 74 }, to: { x: 152, y: 36 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 112, y: 24 },
      shoulder: { x: 110, y: 42 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 92, y: 28 },
      handA: { x: 78, y: 14 },
      elbowB: { x: 130, y: 28 },
      handB: { x: 146, y: 14 },
      kneeA: { x: 106, y: 108 },
      footA: { x: 104, y: 132 },
      kneeB: { x: 116, y: 108 },
      footB: { x: 118, y: 132 },
      arrows: [
        { from: { x: 84, y: 84 }, to: { x: 84, y: 34 }, accent: 'emerald' },
      ],
    },
  },
  'svg:active-sphinx': {
    id: 'svg:active-sphinx',
    title: 'Extensión torácica prona y cadena posterior',
    apparatus: 'floor',
    phase_a_label: 'Apoyo ventral largo',
    phase_b_label: 'Proyección esternal',
    cue_phase_a: 'Pelvis estable en el suelo, cuello largo sin colapsar atrás.',
    cue_phase_b: 'Eleva esternón o extiende brazo y pierna opuestos en longitud.',
    breath_cue: 'Inhala expandiendo costillas bajas · protege la lumbar',
    frame_a: {
      head: { x: 58, y: 102 },
      shoulder: { x: 76, y: 110 },
      spineMid: { x: 104, y: 120 },
      hip: { x: 132, y: 126 },
      elbowA: { x: 74, y: 130 },
      handA: { x: 46, y: 132 },
      elbowB: { x: 82, y: 130 },
      handB: { x: 54, y: 132 },
      kneeA: { x: 162, y: 128 },
      footA: { x: 194, y: 130 },
      kneeB: { x: 160, y: 131 },
      footB: { x: 192, y: 132 },
      arrows: [
        { from: { x: 64, y: 86 }, to: { x: 50, y: 66 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 64, y: 78 },
      shoulder: { x: 82, y: 92 },
      spineMid: { x: 108, y: 112 },
      hip: { x: 134, y: 124 },
      elbowA: { x: 52, y: 86 },
      handA: { x: 26, y: 78 },
      elbowB: { x: 80, y: 124 },
      handB: { x: 56, y: 132 },
      kneeA: { x: 164, y: 116 },
      footA: { x: 196, y: 106 },
      kneeB: { x: 162, y: 129 },
      footB: { x: 192, y: 132 },
      arrows: [
        { from: { x: 54, y: 74 }, to: { x: 24, y: 68 }, accent: 'emerald' },
        { from: { x: 168, y: 108 }, to: { x: 198, y: 98 }, accent: 'emerald' },
      ],
    },
  },
  'svg:stalkers-lunge': {
    id: 'svg:stalkers-lunge',
    title: 'Acecho profundo y movilidad de cadera/tobillo',
    apparatus: 'floor',
    phase_a_label: 'Zancada de apertura',
    phase_b_label: 'Deslizamiento activo',
    cue_phase_a: 'Paso largo, talón delantero firme y glúteo trasero activo.',
    cue_phase_b: 'Abre flexor de cadera o extiende pierna delantera en cadena.',
    breath_cue: 'Exhala profundo al bajar la cadera · cero pinzamiento',
    frame_a: {
      head: { x: 96, y: 46 },
      shoulder: { x: 96, y: 64 },
      spineMid: { x: 98, y: 82 },
      hip: { x: 102, y: 100 },
      elbowA: { x: 82, y: 86 },
      handA: { x: 74, y: 110 },
      elbowB: { x: 110, y: 86 },
      handB: { x: 118, y: 108 },
      kneeA: { x: 64, y: 98 },
      footA: { x: 62, y: 132 },
      kneeB: { x: 134, y: 126 },
      footB: { x: 170, y: 130 },
      arrows: [
        { from: { x: 102, y: 88 }, to: { x: 76, y: 104 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 80, y: 70 },
      shoulder: { x: 88, y: 82 },
      spineMid: { x: 108, y: 90 },
      hip: { x: 128, y: 96 },
      elbowA: { x: 76, y: 106 },
      handA: { x: 74, y: 132 },
      elbowB: { x: 94, y: 108 },
      handB: { x: 96, y: 132 },
      kneeA: { x: 66, y: 114 },
      footA: { x: 42, y: 132 },
      kneeB: { x: 146, y: 128 },
      footB: { x: 180, y: 130 },
      arrows: [
        { from: { x: 128, y: 80 }, to: { x: 158, y: 80 }, accent: 'emerald' },
      ],
    },
  },
  'svg:primate-hang': {
    id: 'svg:primate-hang',
    title: 'Braquiación del primate y tracción vertical',
    apparatus: 'bar',
    phase_a_label: 'Suspensión axial',
    phase_b_label: 'Escápulas activas / Tracción',
    cue_phase_a: 'Agarre firme en barra, brazos largos descomprimiendo columna.',
    cue_phase_b: 'Activa escápulas abajo, oscila en péndulo o tracciona limpio.',
    breath_cue: 'Respiración profunda descomprimiendo hombros y costillas',
    frame_a: {
      head: { x: 110, y: 50 },
      shoulder: { x: 110, y: 62 },
      spineMid: { x: 110, y: 82 },
      hip: { x: 110, y: 100 },
      elbowA: { x: 98, y: 40 },
      handA: { x: 96, y: 18 },
      elbowB: { x: 122, y: 40 },
      handB: { x: 124, y: 18 },
      kneeA: { x: 106, y: 118 },
      footA: { x: 104, y: 134 },
      kneeB: { x: 114, y: 118 },
      footB: { x: 116, y: 134 },
      arrows: [
        { from: { x: 144, y: 56 }, to: { x: 144, y: 92 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 116, y: 34 },
      shoulder: { x: 114, y: 48 },
      spineMid: { x: 112, y: 68 },
      hip: { x: 116, y: 88 },
      elbowA: { x: 86, y: 46 },
      handA: { x: 96, y: 18 },
      elbowB: { x: 138, y: 46 },
      handB: { x: 124, y: 18 },
      kneeA: { x: 114, y: 108 },
      footA: { x: 122, y: 126 },
      kneeB: { x: 124, y: 106 },
      footB: { x: 134, y: 124 },
      arrows: [
        { from: { x: 76, y: 74 }, to: { x: 76, y: 38 }, accent: 'emerald' },
      ],
    },
  },
  'svg:crab-panther': {
    id: 'svg:crab-panther',
    title: 'Transición Cangrejo-Pantera / Mesa Invertida',
    apparatus: 'floor',
    phase_a_label: 'Puente del cangrejo',
    phase_b_label: 'Apertura anterior y giro',
    cue_phase_a: 'Pies y manos firmes, pecho abierto y hombros activos.',
    cue_phase_b: 'Eleva pelvis al cielo abriendo cadena anterior y gira fluido.',
    breath_cue: 'Exhala abriendo pecho y cadera · cuello en línea neutra',
    frame_a: {
      head: { x: 76, y: 72 },
      shoulder: { x: 88, y: 84 },
      spineMid: { x: 104, y: 96 },
      hip: { x: 120, y: 106 },
      elbowA: { x: 76, y: 108 },
      handA: { x: 68, y: 132 },
      elbowB: { x: 84, y: 108 },
      handB: { x: 76, y: 132 },
      kneeA: { x: 146, y: 94 },
      footA: { x: 158, y: 132 },
      kneeB: { x: 154, y: 96 },
      footB: { x: 168, y: 132 },
      arrows: [
        { from: { x: 114, y: 94 }, to: { x: 114, y: 60 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 68, y: 66 },
      shoulder: { x: 84, y: 74 },
      spineMid: { x: 108, y: 74 },
      hip: { x: 130, y: 78 },
      elbowA: { x: 76, y: 104 },
      handA: { x: 72, y: 132 },
      elbowB: { x: 64, y: 48 },
      handB: { x: 46, y: 34 },
      kneeA: { x: 156, y: 88 },
      footA: { x: 160, y: 132 },
      kneeB: { x: 164, y: 90 },
      footB: { x: 170, y: 132 },
      arrows: [
        { from: { x: 88, y: 54 }, to: { x: 48, y: 28 }, accent: 'emerald' },
      ],
    },
  },
  'svg:spiral-whip': {
    id: 'svg:spiral-whip',
    title: 'Motor espiral y onda espinal completa',
    apparatus: 'floor',
    phase_a_label: 'Eje enraizado',
    phase_b_label: 'Onda en espiral',
    cue_phase_a: 'Pies firmes, rodillas desbloqueadas y brazos pesados.',
    cue_phase_b: 'Transmite el giro del pie a la cadera, caja torácica y hombros.',
    breath_cue: 'Flujo respiratorio libre · suelta rigidez en cuello y trapecios',
    frame_a: {
      head: { x: 110, y: 24 },
      shoulder: { x: 110, y: 42 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 94, y: 64 },
      handA: { x: 84, y: 82 },
      elbowB: { x: 126, y: 64 },
      handB: { x: 136, y: 82 },
      kneeA: { x: 98, y: 108 },
      footA: { x: 92, y: 132 },
      kneeB: { x: 122, y: 108 },
      footB: { x: 128, y: 132 },
      arrows: [
        { from: { x: 84, y: 56 }, to: { x: 138, y: 56 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 116, y: 26 },
      shoulder: { x: 118, y: 44 },
      spineMid: { x: 112, y: 64 },
      hip: { x: 106, y: 84 },
      elbowA: { x: 138, y: 48 },
      handA: { x: 162, y: 42 },
      elbowB: { x: 92, y: 56 },
      handB: { x: 68, y: 64 },
      kneeA: { x: 94, y: 108 },
      footA: { x: 88, y: 132 },
      kneeB: { x: 122, y: 108 },
      footB: { x: 130, y: 132 },
      arrows: [
        { from: { x: 134, y: 124 }, to: { x: 158, y: 46 }, accent: 'emerald' },
      ],
    },
  },
  'svg:single-leg-compass': {
    id: 'svg:single-leg-compass',
    title: 'Equilibrio unipodal y cadena posterior activa',
    apparatus: 'floor',
    phase_a_label: 'Trípode plantar',
    phase_b_label: 'Alcance brújula',
    cue_phase_a: 'Apoya talón y ambos metatarsos con pelvis nivelada.',
    cue_phase_b: 'Extiende la pierna libre contrapesando el tronco con control.',
    breath_cue: 'Mirada fija en un punto · dedos del pie relajados',
    frame_a: {
      head: { x: 110, y: 24 },
      shoulder: { x: 110, y: 42 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 90, y: 56 },
      handA: { x: 74, y: 66 },
      elbowB: { x: 130, y: 56 },
      handB: { x: 146, y: 66 },
      kneeA: { x: 108, y: 108 },
      footA: { x: 108, y: 132 },
      kneeB: { x: 124, y: 102 },
      footB: { x: 132, y: 118 },
      arrows: [
        { from: { x: 136, y: 116 }, to: { x: 168, y: 98 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 70, y: 54 },
      shoulder: { x: 86, y: 64 },
      spineMid: { x: 102, y: 74 },
      hip: { x: 116, y: 82 },
      elbowA: { x: 64, y: 74 },
      handA: { x: 44, y: 82 },
      elbowB: { x: 86, y: 84 },
      handB: { x: 76, y: 102 },
      kneeA: { x: 114, y: 108 },
      footA: { x: 112, y: 132 },
      kneeB: { x: 146, y: 82 },
      footB: { x: 176, y: 80 },
      arrows: [
        { from: { x: 150, y: 70 }, to: { x: 184, y: 68 }, accent: 'emerald' },
      ],
    },
  },
  'svg:turkish-getup': {
    id: 'svg:turkish-getup',
    title: 'Levantamiento turco DNS (suelo a pie)',
    apparatus: 'floor',
    phase_a_label: 'Rueda a codo / mano',
    phase_b_label: 'Puente y caballero',
    cue_phase_a: 'Brazo guía siempre vertical mirando tu puño desde el suelo.',
    cue_phase_b: 'Eleva cadera, desliza pierna atrás y sube controlado.',
    breath_cue: 'Transiciones lentas · ojo, hombro y núcleo conectados',
    frame_a: {
      head: { x: 78, y: 86 },
      shoulder: { x: 92, y: 94 },
      spineMid: { x: 108, y: 108 },
      hip: { x: 122, y: 122 },
      elbowA: { x: 92, y: 66 },
      handA: { x: 92, y: 36 },
      elbowB: { x: 74, y: 114 },
      handB: { x: 68, y: 132 },
      kneeA: { x: 148, y: 100 },
      footA: { x: 158, y: 132 },
      kneeB: { x: 156, y: 126 },
      footB: { x: 186, y: 130 },
      arrows: [
        { from: { x: 92, y: 34 }, to: { x: 92, y: 16 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 104, y: 50 },
      shoulder: { x: 104, y: 66 },
      spineMid: { x: 104, y: 84 },
      hip: { x: 106, y: 102 },
      elbowA: { x: 104, y: 40 },
      handA: { x: 104, y: 14 },
      elbowB: { x: 122, y: 82 },
      handB: { x: 136, y: 94 },
      kneeA: { x: 74, y: 102 },
      footA: { x: 72, y: 132 },
      kneeB: { x: 126, y: 128 },
      footB: { x: 160, y: 130 },
      arrows: [
        { from: { x: 104, y: 54 }, to: { x: 104, y: 20 }, accent: 'emerald' },
      ],
    },
  },
  'svg:shin-box-9090': {
    id: 'svg:shin-box-9090',
    title: 'Rotación 90/90 y espiral sentada',
    apparatus: 'floor',
    phase_a_label: 'Base 90/90 erguida',
    phase_b_label: 'Cambio de lado / Extensión',
    cue_phase_a: 'Isquiones firmes, columna larga y caderas abiertas sin forzar.',
    cue_phase_b: 'Rota suavemente o extiende caderas apretando glúteos.',
    breath_cue: 'Inhala creciendo en vertical · exhala al rotar',
    frame_a: {
      head: { x: 110, y: 58 },
      shoulder: { x: 110, y: 74 },
      spineMid: { x: 110, y: 96 },
      hip: { x: 110, y: 118 },
      elbowA: { x: 92, y: 94 },
      handA: { x: 80, y: 112 },
      elbowB: { x: 128, y: 94 },
      handB: { x: 142, y: 112 },
      kneeA: { x: 82, y: 124 },
      footA: { x: 104, y: 132 },
      kneeB: { x: 138, y: 124 },
      footB: { x: 162, y: 130 },
      arrows: [
        { from: { x: 82, y: 108 }, to: { x: 138, y: 108 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 36 },
      shoulder: { x: 110, y: 54 },
      spineMid: { x: 110, y: 76 },
      hip: { x: 110, y: 96 },
      elbowA: { x: 86, y: 66 },
      handA: { x: 64, y: 66 },
      elbowB: { x: 134, y: 66 },
      handB: { x: 156, y: 66 },
      kneeA: { x: 94, y: 128 },
      footA: { x: 122, y: 132 },
      kneeB: { x: 126, y: 128 },
      footB: { x: 154, y: 132 },
      arrows: [
        { from: { x: 110, y: 114 }, to: { x: 110, y: 76 }, accent: 'emerald' },
      ],
    },
  },
  'svg:contrology-rolldown': {
    id: 'svg:contrology-rolldown',
    title: 'Contrología: despliegue espinal a plancha',
    apparatus: 'floor',
    phase_a_label: 'Enrollado vértebra a vértebra',
    phase_b_label: 'Plancha larga axial',
    cue_phase_a: 'Crece arriba y enrolla cervical, dorsal y lumbar con suavidad.',
    cue_phase_b: 'Camina con manos a plancha larga: coronilla adelante, talones atrás.',
    breath_cue: 'Exhala al enrollar · inhala expandiendo costillas en plancha',
    frame_a: {
      head: { x: 88, y: 84 },
      shoulder: { x: 96, y: 72 },
      spineMid: { x: 114, y: 66 },
      hip: { x: 132, y: 74 },
      elbowA: { x: 86, y: 100 },
      handA: { x: 84, y: 126 },
      elbowB: { x: 94, y: 102 },
      handB: { x: 92, y: 128 },
      kneeA: { x: 132, y: 104 },
      footA: { x: 132, y: 132 },
      kneeB: { x: 140, y: 104 },
      footB: { x: 142, y: 132 },
      arrows: [
        { from: { x: 80, y: 120 }, to: { x: 44, y: 120 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 46, y: 86 },
      shoulder: { x: 64, y: 92 },
      spineMid: { x: 98, y: 98 },
      hip: { x: 130, y: 106 },
      elbowA: { x: 62, y: 112 },
      handA: { x: 60, y: 132 },
      elbowB: { x: 70, y: 112 },
      handB: { x: 68, y: 132 },
      kneeA: { x: 158, y: 118 },
      footA: { x: 186, y: 132 },
      kneeB: { x: 162, y: 120 },
      footB: { x: 190, y: 132 },
      arrows: [
        { from: { x: 52, y: 74 }, to: { x: 26, y: 74 }, accent: 'emerald' },
        { from: { x: 170, y: 104 }, to: { x: 196, y: 112 }, accent: 'emerald' },
      ],
    },
  },
  'svg:shoulder-bridge': {
    id: 'svg:shoulder-bridge',
    title: 'Puente articulado y control supino DNS',
    apparatus: 'floor',
    phase_a_label: 'Base supina estable',
    phase_b_label: 'Puente largo en cadena',
    cue_phase_a: 'Pies firmes, brazos empujando el suelo y pelvis neutra.',
    cue_phase_b: 'Despega vértebra a vértebra y alarga sin quebrar la lumbar.',
    breath_cue: 'Exhala al subir la pelvis · apoya dorsal -> lumbar -> sacro',
    frame_a: {
      head: { x: 50, y: 120 },
      shoulder: { x: 70, y: 124 },
      spineMid: { x: 98, y: 126 },
      hip: { x: 124, y: 126 },
      elbowA: { x: 96, y: 128 },
      handA: { x: 122, y: 132 },
      elbowB: { x: 94, y: 130 },
      handB: { x: 120, y: 132 },
      kneeA: { x: 152, y: 96 },
      footA: { x: 174, y: 132 },
      kneeB: { x: 158, y: 98 },
      footB: { x: 182, y: 132 },
      arrows: [
        { from: { x: 124, y: 116 }, to: { x: 124, y: 84 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 50, y: 120 },
      shoulder: { x: 70, y: 122 },
      spineMid: { x: 98, y: 108 },
      hip: { x: 124, y: 92 },
      elbowA: { x: 96, y: 128 },
      handA: { x: 124, y: 132 },
      elbowB: { x: 94, y: 130 },
      handB: { x: 122, y: 132 },
      kneeA: { x: 156, y: 88 },
      footA: { x: 172, y: 132 },
      kneeB: { x: 160, y: 74 },
      footB: { x: 194, y: 58 },
      arrows: [
        { from: { x: 164, y: 66 }, to: { x: 198, y: 50 }, accent: 'emerald' },
      ],
    },
  },
  'svg:side-bend-arch': {
    id: 'svg:side-bend-arch',
    title: 'Arco lateral fascial y espiral torácica',
    apparatus: 'floor',
    phase_a_label: 'Alineación lateral',
    phase_b_label: 'Arco largo en elongación',
    cue_phase_a: 'Hombro activo lejos de la oreja, piernas estables en apoyo.',
    cue_phase_b: 'Eleva la cadera formando un arco amplio por encima de la oreja.',
    breath_cue: 'Exhala abriendo costillas superiores · vuelve sin desplomarte',
    frame_a: {
      head: { x: 74, y: 86 },
      shoulder: { x: 86, y: 98 },
      spineMid: { x: 106, y: 110 },
      hip: { x: 124, y: 122 },
      elbowA: { x: 70, y: 114 },
      handA: { x: 64, y: 132 },
      elbowB: { x: 106, y: 98 },
      handB: { x: 126, y: 106 },
      kneeA: { x: 150, y: 112 },
      footA: { x: 174, y: 132 },
      kneeB: { x: 154, y: 122 },
      footB: { x: 182, y: 132 },
      arrows: [
        { from: { x: 122, y: 104 }, to: { x: 116, y: 68 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 66, y: 64 },
      shoulder: { x: 82, y: 72 },
      spineMid: { x: 110, y: 66 },
      hip: { x: 136, y: 78 },
      elbowA: { x: 72, y: 102 },
      handA: { x: 64, y: 132 },
      elbowB: { x: 84, y: 46 },
      handB: { x: 56, y: 42 },
      kneeA: { x: 158, y: 104 },
      footA: { x: 178, y: 132 },
      kneeB: { x: 164, y: 108 },
      footB: { x: 184, y: 132 },
      arrows: [
        { from: { x: 110, y: 54 }, to: { x: 62, y: 34 }, accent: 'emerald' },
      ],
    },
  },
  'svg:feline-pigeon-frog': {
    id: 'svg:feline-pigeon-frog',
    title: 'Descompresión felina profunda en suelo',
    apparatus: 'floor',
    phase_a_label: 'Activación suave',
    phase_b_label: 'Relajación parasimpática',
    cue_phase_a: 'Coloca cadera o axilas alineadas sin dolor articular punzante.',
    cue_phase_b: 'Exhala largo 6–8 s dejando ceder la fascia de forma progresiva.',
    breath_cue: 'Inhala 4 s por nariz · exhala 6–8 s soltando tensión',
    frame_a: {
      head: { x: 68, y: 74 },
      shoulder: { x: 84, y: 86 },
      spineMid: { x: 106, y: 98 },
      hip: { x: 128, y: 110 },
      elbowA: { x: 78, y: 112 },
      handA: { x: 74, y: 132 },
      elbowB: { x: 90, y: 112 },
      handB: { x: 88, y: 132 },
      kneeA: { x: 108, y: 126 },
      footA: { x: 126, y: 132 },
      kneeB: { x: 158, y: 122 },
      footB: { x: 190, y: 130 },
      arrows: [
        { from: { x: 84, y: 70 }, to: { x: 66, y: 94 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 54, y: 112 },
      shoulder: { x: 74, y: 114 },
      spineMid: { x: 102, y: 114 },
      hip: { x: 128, y: 116 },
      elbowA: { x: 44, y: 126 },
      handA: { x: 24, y: 132 },
      elbowB: { x: 50, y: 128 },
      handB: { x: 30, y: 132 },
      kneeA: { x: 108, y: 128 },
      footA: { x: 126, y: 132 },
      kneeB: { x: 158, y: 124 },
      footB: { x: 192, y: 132 },
      arrows: [
        { from: { x: 74, y: 98 }, to: { x: 74, y: 120 }, accent: 'emerald' },
      ],
    },
  },
  'svg:sled-drive': {
    id: 'svg:sled-drive',
    title: 'Empuje / arrastre concéntrico de trineo',
    apparatus: 'sled',
    phase_a_label: 'Inclinación 45°',
    phase_b_label: 'Zancada completa',
    cue_phase_a: 'Columna neutra, brazos firmes y tronco inclinado hacia el carro.',
    cue_phase_b: 'Empuja el suelo atrás extendiendo tobillo, rodilla y cadera.',
    breath_cue: 'Trabajo concéntrico limpio · corta si la zancada se traba',
    frame_a: {
      head: { x: 126, y: 54 },
      shoulder: { x: 114, y: 66 },
      spineMid: { x: 96, y: 80 },
      hip: { x: 78, y: 94 },
      elbowA: { x: 136, y: 68 },
      handA: { x: 156, y: 72 },
      elbowB: { x: 134, y: 76 },
      handB: { x: 156, y: 80 },
      kneeA: { x: 96, y: 112 },
      footA: { x: 82, y: 132 },
      kneeB: { x: 64, y: 114 },
      footB: { x: 46, y: 132 },
      arrows: [
        { from: { x: 116, y: 42 }, to: { x: 162, y: 42 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 134, y: 54 },
      shoulder: { x: 122, y: 66 },
      spineMid: { x: 102, y: 80 },
      hip: { x: 84, y: 92 },
      elbowA: { x: 142, y: 68 },
      handA: { x: 160, y: 72 },
      elbowB: { x: 140, y: 76 },
      handB: { x: 160, y: 80 },
      kneeA: { x: 108, y: 108 },
      footA: { x: 100, y: 132 },
      kneeB: { x: 60, y: 112 },
      footB: { x: 36, y: 132 },
      arrows: [
        { from: { x: 126, y: 42 }, to: { x: 178, y: 42 }, accent: 'emerald' },
      ],
    },
  },
  'svg:rope-power': {
    id: 'svg:rope-power',
    title: 'Tracción y ondas de cuerda ancestral',
    apparatus: 'rope',
    phase_a_label: 'Base atlética',
    phase_b_label: 'Impulso desde cadera',
    cue_phase_a: 'Media sentadilla estable, espalda larga y agarre potente.',
    cue_phase_b: 'Genera la tracción o la onda desde piernas y tronco hacia manos.',
    breath_cue: 'Exhalación rítmica · corta en cuanto la onda pierda amplitud',
    frame_a: {
      head: { x: 84, y: 42 },
      shoulder: { x: 80, y: 58 },
      spineMid: { x: 74, y: 76 },
      hip: { x: 68, y: 92 },
      elbowA: { x: 102, y: 72 },
      handA: { x: 124, y: 74 },
      elbowB: { x: 96, y: 82 },
      handB: { x: 120, y: 90 },
      kneeA: { x: 90, y: 110 },
      footA: { x: 82, y: 132 },
      kneeB: { x: 76, y: 112 },
      footB: { x: 64, y: 132 },
      arrows: [
        { from: { x: 132, y: 72 }, to: { x: 176, y: 64 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 82, y: 40 },
      shoulder: { x: 78, y: 56 },
      spineMid: { x: 72, y: 74 },
      hip: { x: 66, y: 90 },
      elbowA: { x: 98, y: 58 },
      handA: { x: 122, y: 52 },
      elbowB: { x: 94, y: 84 },
      handB: { x: 118, y: 98 },
      kneeA: { x: 90, y: 110 },
      footA: { x: 82, y: 132 },
      kneeB: { x: 76, y: 112 },
      footB: { x: 64, y: 132 },
      arrows: [
        { from: { x: 128, y: 54 }, to: { x: 178, y: 84 }, accent: 'emerald' },
      ],
    },
  },
  'svg:rings-control': {
    id: 'svg:rings-control',
    title: 'Suspensión y estabilidad en anillas',
    apparatus: 'rings',
    phase_a_label: 'Soporte / Remo',
    phase_b_label: 'Giro neutro activo',
    cue_phase_a: 'Escápulas firmes y muñecas libres acompañando la rotación natural.',
    cue_phase_b: 'Mantén el cuerpo alineado como una unidad sin encoger hombros.',
    breath_cue: 'Control postural limpio · baja antes de perder depresión escapular',
    frame_a: {
      head: { x: 110, y: 38 },
      shoulder: { x: 110, y: 54 },
      spineMid: { x: 110, y: 74 },
      hip: { x: 110, y: 92 },
      elbowA: { x: 94, y: 68 },
      handA: { x: 92, y: 82 },
      elbowB: { x: 126, y: 68 },
      handB: { x: 128, y: 82 },
      kneeA: { x: 106, y: 112 },
      footA: { x: 104, y: 132 },
      kneeB: { x: 114, y: 112 },
      footB: { x: 116, y: 132 },
      arrows: [
        { from: { x: 80, y: 78 }, to: { x: 64, y: 78 }, accent: 'sky' },
        { from: { x: 140, y: 78 }, to: { x: 156, y: 78 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 28 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 96, y: 62 },
      handA: { x: 92, y: 82 },
      elbowB: { x: 124, y: 62 },
      handB: { x: 128, y: 82 },
      kneeA: { x: 106, y: 106 },
      footA: { x: 104, y: 128 },
      kneeB: { x: 114, y: 106 },
      footB: { x: 116, y: 128 },
      arrows: [
        { from: { x: 110, y: 46 }, to: { x: 110, y: 20 }, accent: 'emerald' },
      ],
    },
  },
  'svg:clubbell-spiral': {
    id: 'svg:clubbell-spiral',
    title: 'Motor espiral 3D con maza (Clubbell)',
    apparatus: 'clubbell',
    phase_a_label: 'Posición de orden',
    phase_b_label: 'Halo / Molino espiral',
    cue_phase_a: 'Codo pegado a costillas, muñeca recta y postura erguida.',
    cue_phase_b: 'Rodea la cabeza en halo ajustado conectando pies, cadera y core.',
    breath_cue: 'Fluidez sin rigidez · muñeca siempre alineada con el antebrazo',
    frame_a: {
      head: { x: 110, y: 26 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 96, y: 64 },
      handA: { x: 92, y: 80 },
      elbowB: { x: 124, y: 64 },
      handB: { x: 120, y: 50 },
      kneeA: { x: 102, y: 108 },
      footA: { x: 98, y: 132 },
      kneeB: { x: 118, y: 108 },
      footB: { x: 122, y: 132 },
      arrows: [
        { from: { x: 126, y: 44 }, to: { x: 112, y: 16 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 26 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 94, y: 64 },
      handA: { x: 88, y: 82 },
      elbowB: { x: 132, y: 34 },
      handB: { x: 118, y: 18 },
      kneeA: { x: 100, y: 108 },
      footA: { x: 96, y: 132 },
      kneeB: { x: 120, y: 108 },
      footB: { x: 124, y: 132 },
      arrows: [
        { from: { x: 120, y: 14 }, to: { x: 84, y: 30 }, accent: 'emerald' },
      ],
    },
  },
  'svg:odd-object-carry': {
    id: 'svg:odd-object-carry',
    title: 'Carga irregular y transporte ancestral',
    apparatus: 'odd_object',
    phase_a_label: 'Bisagra y abrazo',
    phase_b_label: 'Marcha erguida estable',
    cue_phase_a: 'Abrázala firme cerca del centro de gravedad con espalda neutra.',
    cue_phase_b: 'Camina alto con hombros nivelados sin inclinarte a ningún lado.',
    breath_cue: 'Respiración nasal corta sosteniendo cilindro abdominal',
    frame_a: {
      head: { x: 104, y: 52 },
      shoulder: { x: 96, y: 66 },
      spineMid: { x: 86, y: 82 },
      hip: { x: 76, y: 98 },
      elbowA: { x: 110, y: 84 },
      handA: { x: 122, y: 96 },
      elbowB: { x: 104, y: 88 },
      handB: { x: 118, y: 100 },
      kneeA: { x: 98, y: 112 },
      footA: { x: 94, y: 132 },
      kneeB: { x: 86, y: 114 },
      footB: { x: 82, y: 132 },
      arrows: [
        { from: { x: 126, y: 94 }, to: { x: 118, y: 54 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 24 },
      shoulder: { x: 110, y: 42 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 122, y: 58 },
      handA: { x: 126, y: 48 },
      elbowB: { x: 96, y: 64 },
      handB: { x: 92, y: 84 },
      kneeA: { x: 120, y: 108 },
      footA: { x: 126, y: 132 },
      kneeB: { x: 100, y: 108 },
      footB: { x: 92, y: 132 },
      arrows: [
        { from: { x: 136, y: 74 }, to: { x: 170, y: 74 }, accent: 'emerald' },
      ],
    },
  },
  'svg:wooden-staff': {
    id: 'svg:wooden-staff',
    title: 'Apertura escapular y espiral con palo de madera',
    apparatus: 'staff',
    phase_a_label: 'Agarre amplio frontal',
    phase_b_label: 'Arco superior / Espiral',
    cue_phase_a: 'Sujeta el palo ancho sin encoger hombros, columna larga.',
    cue_phase_b: 'Traza un arco fluido por encima de la cabeza o rota en espiral.',
    breath_cue: 'Inhala al abrir el arco · exhala suavizando caja torácica',
    frame_a: {
      head: { x: 110, y: 26 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 84, y: 62 },
      handA: { x: 64, y: 76 },
      elbowB: { x: 136, y: 62 },
      handB: { x: 156, y: 76 },
      kneeA: { x: 100, y: 108 },
      footA: { x: 96, y: 132 },
      kneeB: { x: 120, y: 108 },
      footB: { x: 124, y: 132 },
      arrows: [
        { from: { x: 64, y: 66 }, to: { x: 74, y: 22 }, accent: 'sky' },
        { from: { x: 156, y: 66 }, to: { x: 146, y: 22 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 110, y: 28 },
      shoulder: { x: 110, y: 44 },
      spineMid: { x: 110, y: 64 },
      hip: { x: 110, y: 84 },
      elbowA: { x: 86, y: 32 },
      handA: { x: 68, y: 18 },
      elbowB: { x: 134, y: 32 },
      handB: { x: 152, y: 18 },
      kneeA: { x: 100, y: 108 },
      footA: { x: 96, y: 132 },
      kneeB: { x: 120, y: 108 },
      footB: { x: 124, y: 132 },
      arrows: [
        { from: { x: 76, y: 12 }, to: { x: 144, y: 12 }, accent: 'emerald' },
      ],
    },
  },
  'svg:parallettes-push': {
    id: 'svg:parallettes-push',
    title: 'Empuje y soporte neutro en paralelas',
    apparatus: 'parallettes',
    phase_a_label: 'Soporte neutro alineado',
    phase_b_label: 'Descenso profundo fluido',
    cue_phase_a: 'Muñecas rectas en prolongación del antebrazo y escápulas firmes.',
    cue_phase_b: 'Desciende con control aprovechando el recorrido completo.',
    breath_cue: 'Inhala al descender · exhala empujando lejos del suelo',
    frame_a: {
      head: { x: 54, y: 66 },
      shoulder: { x: 70, y: 74 },
      spineMid: { x: 102, y: 88 },
      hip: { x: 132, y: 102 },
      elbowA: { x: 70, y: 98 },
      handA: { x: 70, y: 118 },
      elbowB: { x: 78, y: 98 },
      handB: { x: 78, y: 118 },
      kneeA: { x: 158, y: 116 },
      footA: { x: 184, y: 132 },
      kneeB: { x: 162, y: 118 },
      footB: { x: 188, y: 132 },
      arrows: [
        { from: { x: 70, y: 58 }, to: { x: 70, y: 86 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 50, y: 96 },
      shoulder: { x: 68, y: 104 },
      spineMid: { x: 102, y: 110 },
      hip: { x: 134, y: 114 },
      elbowA: { x: 84, y: 96 },
      handA: { x: 70, y: 118 },
      elbowB: { x: 92, y: 98 },
      handB: { x: 78, y: 118 },
      kneeA: { x: 160, y: 122 },
      footA: { x: 186, y: 132 },
      kneeB: { x: 164, y: 124 },
      footB: { x: 190, y: 132 },
      arrows: [
        { from: { x: 68, y: 96 }, to: { x: 68, y: 66 }, accent: 'emerald' },
      ],
    },
  },
  'svg:floor-push': {
    id: 'svg:floor-push',
    title: 'Empuje en suelo, plancha dinámica y flujo hindú',
    apparatus: 'floor',
    phase_a_label: 'Plancha / Empuje alto',
    phase_b_label: 'Descenso fluido / Delfín',
    cue_phase_a:
      'Manos o antebrazos firmes en el suelo, escápulas estables y cuerpo en bloque.',
    cue_phase_b:
      'Desciende o articula la cadera sin colapsar la lumbar ni perder velocidad.',
    breath_cue: 'Inhala al bajar · exhala empujando el suelo con toda la cadena',
    frame_a: {
      head: { x: 52, y: 74 },
      shoulder: { x: 68, y: 82 },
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
      arrows: [
        { from: { x: 68, y: 66 }, to: { x: 68, y: 94 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 46, y: 108 },
      shoulder: { x: 64, y: 114 },
      spineMid: { x: 100, y: 118 },
      hip: { x: 134, y: 120 },
      elbowA: { x: 82, y: 108 },
      handA: { x: 68, y: 132 },
      elbowB: { x: 90, y: 110 },
      handB: { x: 76, y: 132 },
      kneeA: { x: 160, y: 126 },
      footA: { x: 186, y: 132 },
      kneeB: { x: 164, y: 128 },
      footB: { x: 190, y: 132 },
      arrows: [
        { from: { x: 66, y: 104 }, to: { x: 66, y: 72 }, accent: 'emerald' },
      ],
    },
  },
  'svg:hill-sprint': {
    id: 'svg:hill-sprint',
    title: 'Propulsión en cuesta / escaleras',
    apparatus: 'hill',
    phase_a_label: 'Ataque en pendiente',
    phase_b_label: 'Extensión propulsiva',
    cue_phase_a: 'Inclínate natural con la cuesta, braceo potente y apoyo reactivo.',
    cue_phase_b: 'Impulsa con glúteo y metatarso; corta antes de perder velocidad.',
    breath_cue: 'Baja siempre caminando despacio para recuperar pulso',
    frame_a: {
      head: { x: 118, y: 40 },
      shoulder: { x: 108, y: 54 },
      spineMid: { x: 98, y: 70 },
      hip: { x: 88, y: 84 },
      elbowA: { x: 126, y: 62 },
      handA: { x: 140, y: 50 },
      elbowB: { x: 88, y: 66 },
      handB: { x: 76, y: 78 },
      kneeA: { x: 114, y: 90 },
      footA: { x: 108, y: 108 },
      kneeB: { x: 74, y: 106 },
      footB: { x: 58, y: 124 },
      arrows: [
        { from: { x: 92, y: 42 }, to: { x: 152, y: 20 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 138, y: 28 },
      shoulder: { x: 126, y: 42 },
      spineMid: { x: 114, y: 58 },
      hip: { x: 102, y: 72 },
      elbowA: { x: 144, y: 48 },
      handA: { x: 158, y: 36 },
      elbowB: { x: 106, y: 54 },
      handB: { x: 92, y: 66 },
      kneeA: { x: 130, y: 76 },
      footA: { x: 124, y: 94 },
      kneeB: { x: 84, y: 96 },
      footB: { x: 66, y: 118 },
      arrows: [
        { from: { x: 68, y: 114 }, to: { x: 146, y: 52 }, accent: 'emerald' },
      ],
    },
  },
  'svg:flat-sprint': {
    id: 'svg:flat-sprint',
    title: 'Sprint de persecución en terreno llano',
    apparatus: 'floor',
    phase_a_label: 'Aceleración inclinada',
    phase_b_label: 'Zancada propulsiva',
    cue_phase_a:
      'Tronco proyectado al frente, braceo ágil y apoyo reactivo bajo la cadera.',
    cue_phase_b:
      'Empuja el suelo hacia atrás con glúteo; corta al notar caída de velocidad.',
    breath_cue: 'Respiración rítmica · desacelera suave al terminar el tramo',
    frame_a: {
      head: { x: 108, y: 40 },
      shoulder: { x: 98, y: 54 },
      spineMid: { x: 88, y: 70 },
      hip: { x: 78, y: 86 },
      elbowA: { x: 118, y: 62 },
      handA: { x: 132, y: 48 },
      elbowB: { x: 78, y: 66 },
      handB: { x: 64, y: 80 },
      kneeA: { x: 106, y: 94 },
      footA: { x: 98, y: 116 },
      kneeB: { x: 62, y: 108 },
      footB: { x: 42, y: 132 },
      arrows: [
        { from: { x: 112, y: 38 }, to: { x: 164, y: 38 }, accent: 'amber' },
      ],
    },
    frame_b: {
      head: { x: 140, y: 36 },
      shoulder: { x: 128, y: 50 },
      spineMid: { x: 116, y: 66 },
      hip: { x: 104, y: 82 },
      elbowA: { x: 148, y: 58 },
      handA: { x: 164, y: 44 },
      elbowB: { x: 106, y: 62 },
      handB: { x: 92, y: 76 },
      kneeA: { x: 134, y: 86 },
      footA: { x: 128, y: 112 },
      kneeB: { x: 80, y: 106 },
      footB: { x: 54, y: 124 },
      arrows: [
        { from: { x: 68, y: 118 }, to: { x: 158, y: 74 }, accent: 'emerald' },
      ],
    },
  },
  'svg:wall-mobility': {
    id: 'svg:wall-mobility',
    title: 'Deslizamiento escapular y apertura en pared',
    apparatus: 'wall',
    phase_a_label: 'Alineación con la pared',
    phase_b_label: 'Alcance axial / Apertura',
    cue_phase_a:
      'Apoya manos, antebrazos o espalda con columna larga y costillas bajas.',
    cue_phase_b:
      'Desliza arriba o abre pecho y tobillo sin arquear la zona lumbar.',
    breath_cue: 'Exhala deslizando suave · mantén hombros lejos de las orejas',
    frame_a: {
      head: { x: 132, y: 26 },
      shoulder: { x: 132, y: 44 },
      spineMid: { x: 130, y: 64 },
      hip: { x: 128, y: 84 },
      elbowA: { x: 158, y: 52 },
      handA: { x: 182, y: 48 },
      elbowB: { x: 156, y: 58 },
      handB: { x: 182, y: 56 },
      kneeA: { x: 136, y: 108 },
      footA: { x: 138, y: 132 },
      kneeB: { x: 112, y: 108 },
      footB: { x: 102, y: 132 },
      arrows: [
        { from: { x: 170, y: 46 }, to: { x: 170, y: 18 }, accent: 'sky' },
      ],
    },
    frame_b: {
      head: { x: 140, y: 28 },
      shoulder: { x: 142, y: 44 },
      spineMid: { x: 136, y: 66 },
      hip: { x: 130, y: 86 },
      elbowA: { x: 164, y: 32 },
      handA: { x: 182, y: 18 },
      elbowB: { x: 162, y: 38 },
      handB: { x: 182, y: 26 },
      kneeA: { x: 148, y: 108 },
      footA: { x: 140, y: 132 },
      kneeB: { x: 112, y: 110 },
      footB: { x: 96, y: 132 },
      arrows: [
        { from: { x: 126, y: 86 }, to: { x: 156, y: 86 }, accent: 'emerald' },
      ],
    },
  },
}

/**
 * Mapa curado por ID sobre el catálogo congelado de 113 ejercicios (cero mutación a src/data/catalog/*.ts).
 * Cubre 100 % de los ejercicios sin equivalente Freeletics y los patrones clave del sistema.
 */
export const EXERCISE_VISUAL_OVERRIDES: Readonly<Record<string, MediaSceneId>> =
  {
    // Elasticidad ancestral y saltos
    'elastic-adumu-jumps': 'svg:adumu-spring',
    'elastic-directional-pogos': 'svg:adumu-spring',
    'exp-elastic-broad-jumps': 'svg:broad-jump',
    'leon-predator-sprint': 'svg:flat-sprint',
    'leon-split-lunges': 'svg:stalkers-lunge',
    'leon-continuous-squats': 'svg:deep-squat-uncoil',
    'exp-leon-froggers-mobility': 'svg:broad-jump',
    'exp-leon-clean-burpee-flow': 'svg:broad-jump',
    'exp-leon-standups-flow': 'svg:turkish-getup',

    // Bebé / DNS
    'dns-hard-rolling': 'svg:hard-rolling',
    'dns-quadruped-rocking': 'svg:quadruped-rock',
    'dns-leopard-crawl': 'svg:leopard-crawl',
    'dns-deep-resting-squat': 'svg:deep-squat-uncoil',
    'dns-active-sphinx': 'svg:active-sphinx',
    'dns-naked-turkish-getup': 'svg:turkish-getup',
    'dns-shin-box-flow': 'svg:shin-box-9090',
    'dns-full-body-cars': 'svg:spiral-whip',
    'exp-dns-three-month-supine': 'svg:shoulder-bridge',
    'exp-forearm-quadruped-rock': 'svg:quadruped-rock',
    'exp-wall-scapular-slide': 'svg:wall-mobility',
    'exp-dns-dead-bug-press': 'svg:shoulder-bridge',
    'exp-dns-bird-dog-reach': 'svg:quadruped-rock',

    // Originales ancestrales y movilidad activa
    'primal-predator-uncoil': 'svg:deep-squat-uncoil',
    'primal-stalkers-thread': 'svg:stalkers-lunge',
    'primal-pendulum-hang': 'svg:primate-hang',
    'primal-crab-to-panther': 'svg:crab-panther',
    'primal-kinetic-whip': 'svg:spiral-whip',
    'primal-single-leg-scan': 'svg:single-leg-compass',
    'primal-offset-carry': 'svg:odd-object-carry',
    'primal-spine-wave': 'svg:spiral-whip',
    'primal-lateral-ape-walk': 'svg:deep-squat-uncoil',
    'primal-low-lizard-crawl': 'svg:leopard-crawl',
    'primal-assisted-one-arm-hang': 'svg:primate-hang',
    'mob-cossack-squat-flow': 'svg:deep-squat-uncoil',
    'mob-elephant-walk': 'svg:contrology-rolldown',
    'mob-atg-ankle-knee-glide': 'svg:stalkers-lunge',
    'mob-floor-scorpion': 'svg:active-sphinx',
    'mob-active-butterfly': 'svg:shin-box-9090',
    'mob-reverse-tabletop': 'svg:crab-panther',
    'exp-forearm-dolphin-flow': 'svg:floor-push',
    'exp-primal-squat-to-stand': 'svg:deep-squat-uncoil',
    'exp-forearm-plank-wave': 'svg:floor-push',
    'exp-forearm-side-reach': 'svg:side-bend-arch',
    'exp-supine-long-lever-bridge': 'svg:shoulder-bridge',

    // Contrología orgánica
    'contrology-standing-rolldown': 'svg:contrology-rolldown',
    'contrology-shoulder-bridge': 'svg:shoulder-bridge',
    'contrology-swan-dive': 'svg:active-sphinx',
    'contrology-swimming': 'svg:active-sphinx',
    'contrology-the-saw': 'svg:shin-box-9090',
    'contrology-side-bend-arch': 'svg:side-bend-arch',
    'exp-contrology-spine-stretch': 'svg:shin-box-9090',
    'exp-contrology-spine-twist': 'svg:shin-box-9090',
    'exp-contrology-breaststroke-glide': 'svg:active-sphinx',
    'exp-contrology-corkscrew-control': 'svg:shoulder-bridge',
    'exp-contrology-mermaid-arch': 'svg:side-bend-arch',

    // Descompresión felina
    'feline-cat-cow-breath': 'svg:quadruped-rock',
    'feline-pec-lat-opener': 'svg:wall-mobility',
    'feline-knight-psoas-lunge': 'svg:stalkers-lunge',
    'feline-crossed-posterior-fold': 'svg:single-leg-compass',
    'feline-active-child-pose': 'svg:feline-pigeon-frog',
    'feline-active-pigeon': 'svg:feline-pigeon-frog',
    'feline-dynamic-frog': 'svg:feline-pigeon-frog',
    'feline-couch-psoas-opener': 'svg:stalkers-lunge',
    'feline-open-book-spiral': 'svg:side-bend-arch',
    'feline-puppy-pose': 'svg:feline-pigeon-frog',
    'feline-thread-the-needle': 'svg:quadruped-rock',
    'feline-hero-seiza': 'svg:feline-pigeon-frog',
    'exp-feline-constructive-rest': 'svg:shoulder-bridge',
    'exp-feline-figure-four-release': 'svg:shoulder-bridge',
    'exp-feline-supine-hip-wiper': 'svg:shoulder-bridge',
    'exp-feline-side-rib-breath': 'svg:side-bend-arch',
    'exp-feline-standing-calf-hip-flow': 'svg:wall-mobility',
    'exp-bar-toe-assisted-hang': 'svg:primate-hang',
    'exp-feline-neck-scapula-decompress': 'svg:spiral-whip',

    // Equipamiento ancestral
    'equip-heavy-sled-push': 'svg:sled-drive',
    'equip-backward-sled-drag': 'svg:sled-drive',
    'exp-sled-harness-march': 'svg:sled-drive',
    'equip-hand-over-hand-rope-pull': 'svg:rope-power',
    'equip-rope-climb': 'svg:rope-power',
    'equip-primal-rope-waves': 'svg:rope-power',
    'exp-seated-rope-pull': 'svg:rope-power',
    'equip-ring-inverted-rows': 'svg:rings-control',
    'equip-ring-support-turnout': 'svg:rings-control',
    'equip-ring-skin-the-cat': 'svg:rings-control',
    'exp-ring-neutral-pushup': 'svg:rings-control',
    'exp-ring-body-saw': 'svg:rings-control',
    'equip-clubbell-shield-mill': 'svg:clubbell-spiral',
    'exp-clubbell-order-squat': 'svg:clubbell-spiral',
    'exp-clubbell-pendulum-swing': 'svg:clubbell-spiral',
    'equip-odd-object-shouldering': 'svg:odd-object-carry',
    'equip-bear-hug-carry': 'svg:odd-object-carry',
    'exp-odd-bilateral-farmers-march': 'svg:odd-object-carry',
    'exp-odd-zercher-squat': 'svg:odd-object-carry',
    'equip-staff-pass-windmill': 'svg:wooden-staff',
    'exp-staff-seated-thoracic-spiral': 'svg:wooden-staff',
    'exp-staff-good-morning-spiral': 'svg:wooden-staff',
    'equip-parallettes-neutral-push': 'svg:parallettes-push',
    'exp-parallettes-neutral-crawl': 'svg:parallettes-push',
    'exp-parallettes-neutral-deficit-pushup': 'svg:parallettes-push',
    'equip-hill-predator-sprint': 'svg:hill-sprint',
    'exp-hill-power-march': 'svg:hill-sprint',
    'exp-hill-stair-step-drive': 'svg:hill-sprint',
    'exp-bar-hanging-leg-flow': 'svg:primate-hang',

    // León / Freeletics clave
    'leon-pullups-passive-hang': 'svg:primate-hang',
    'leon-chinups-iso-90': 'svg:primate-hang',
    'leon-explosive-pushups-plank': 'svg:floor-push',
    'leon-hindu-pushups': 'svg:floor-push',
    'leon-sprawls': 'svg:broad-jump',
    'leon-bear-walk': 'svg:leopard-crawl',
    'leon-climbers': 'svg:leopard-crawl',
    'leon-jackknives': 'svg:shoulder-bridge',
    'exp-leon-spiderman-pushups': 'svg:floor-push',
    'exp-leon-plank-switches': 'svg:floor-push',
  }

const SCENE_ID_SET: ReadonlySet<string> = new Set(MEDIA_SCENE_IDS)
const EXERCISE_VISUAL_OVERRIDE_MAP: ReadonlyMap<string, MediaSceneId> = new Map(
  Object.entries(EXERCISE_VISUAL_OVERRIDES),
)

export function isValidLocalMediaAssetKey(value: unknown): value is MediaSceneId {
  if (typeof value !== 'string') {
    return false
  }
  const trimmed = value.trim()
  if (REMOTE_OR_UNSAFE_MEDIA_REGEX.test(trimmed)) {
    return false
  }
  return SCENE_ID_SET.has(trimmed)
}

function resolveArchetypeFallback(exercise: Exercise): MediaSceneId {
  if (exercise.required_equipment.includes('pullup_bar')) {
    return 'svg:primate-hang'
  }
  if (exercise.required_equipment.includes('rings')) {
    return 'svg:rings-control'
  }
  if (exercise.required_equipment.includes('sled')) {
    return 'svg:sled-drive'
  }
  if (exercise.required_equipment.includes('rope')) {
    return 'svg:rope-power'
  }
  if (exercise.required_equipment.includes('clubbell')) {
    return 'svg:clubbell-spiral'
  }
  if (exercise.required_equipment.includes('odd_object')) {
    return 'svg:odd-object-carry'
  }
  if (exercise.required_equipment.includes('wooden_staff')) {
    return 'svg:wooden-staff'
  }
  if (exercise.required_equipment.includes('parallettes')) {
    return 'svg:parallettes-push'
  }
  if (exercise.required_equipment.includes('hill_or_stairs')) {
    return 'svg:hill-sprint'
  }

  if (exercise.origin === 'ancestral_elastic') {
    return 'svg:adumu-spring'
  }
  if (exercise.origin === 'contrology_spine') {
    return 'svg:contrology-rolldown'
  }
  if (exercise.origin === 'feline_stretch') {
    return 'svg:feline-pigeon-frog'
  }
  if (exercise.origin === 'baby_dns') {
    return 'svg:quadruped-rock'
  }

  switch (exercise.primary_pattern) {
    case 'pull':
      return 'svg:active-sphinx'
    case 'push':
      return 'svg:floor-push'
    case 'squat':
      return 'svg:deep-squat-uncoil'
    case 'hinge':
      return 'svg:shoulder-bridge'
    case 'locomotion':
      return 'svg:leopard-crawl'
    case 'core':
      return 'svg:side-bend-arch'
    case 'mobility':
      return 'svg:spiral-whip'
  }
}

export function resolveExerciseVisualSpec(
  exercise: Exercise,
): ResolvedExerciseVisual {
  const hasExplicitValidAsset = isValidLocalMediaAssetKey(exercise.media_asset)
  if (hasExplicitValidAsset && exercise.media_asset) {
    const sceneKey = exercise.media_asset.trim() as MediaSceneId
    return {
      scene: EXERCISE_VISUAL_SCENES[sceneKey],
      source: 'explicit_media_asset',
      featured_offline_guide: true,
    }
  }

  const curatedKey = EXERCISE_VISUAL_OVERRIDE_MAP.get(exercise.id)
  if (curatedKey) {
    return {
      scene: EXERCISE_VISUAL_SCENES[curatedKey],
      source: 'catalog_curated',
      featured_offline_guide: exercise.freeletics_term === null,
    }
  }

  const fallbackKey = resolveArchetypeFallback(exercise)
  return {
    scene: EXERCISE_VISUAL_SCENES[fallbackKey],
    source: 'archetype_fallback',
    featured_offline_guide: exercise.freeletics_term === null,
  }
}
