import { BODY_ZONES, type BodyZone, type ZoneStatus } from '../types/domain'

export type AnatomyView = 'front' | 'back'

export interface AnatomyPoint {
  readonly x: number
  readonly y: number
}

export interface AnatomyLabelBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly side: 'left' | 'right'
}

export type AnatomyShape =
  | {
      readonly kind: 'ellipse'
      readonly cx: number
      readonly cy: number
      readonly rx: number
      readonly ry: number
      readonly rotateDeg?: number
    }
  | {
      readonly kind: 'path'
      readonly d: string
    }

export interface AnatomicalRegion {
  readonly id: string
  readonly view: AnatomyView
  readonly zone: BodyZone
  /** Etiqueta compacta dibujada junto a la figura SVG */
  readonly label: string
  /** Nombre anatómico completo para accesibilidad y panel de detalle */
  readonly full_label: string
  /** Etiqueta breve de plano/cara anatómica para distinción visual en UI */
  readonly plane_tag?: string
  readonly shapes: readonly AnatomyShape[]
  /** Trazos anatómicos internos específicos de cada cara (pliegue, olécranon, dorso, corva, Aquiles) */
  readonly detail_paths?: readonly string[]
  readonly anchor: AnatomyPoint
  readonly label_box: AnatomyLabelBox
}

export const ANATOMY_VIEWBOX = {
  width: 400,
  height: 360,
} as const

export const ANATOMY_VIEW_LABELS: Readonly<Record<AnatomyView, string>> = {
  front: 'Vista de Frente',
  back: 'Vista de Espaldas',
}

/**
 * Silueta corporal limpia (400x360, eje central x=200) compartida entre
 * las vistas de Frente y Espaldas para consistencia anatómica total.
 */
export const ANATOMY_BODY_OUTLINE_PATHS = {
  head: 'M 200 12 C 211 12 217 21 217 32 C 217 44 210 52 200 52 C 190 52 183 44 183 32 C 183 21 190 12 200 12 Z',
  body: [
    'M 191 51',
    'L 191 62',
    'C 183 66 170 68 162 74',
    'C 154 80 152 92 150 108',
    'L 144 142',
    'L 136 178',
    'C 133 186 132 196 136 202',
    'C 140 205 145 201 148 192',
    'L 151 180',
    'L 160 144',
    'L 168 110',
    'L 172 110',
    'C 173 128 176 144 175 156',
    'C 170 168 168 182 170 198',
    'L 175 248',
    'C 176 260 176 268 174 282',
    'L 176 320',
    'C 175 330 169 338 171 344',
    'C 175 348 191 348 195 343',
    'C 197 338 194 328 194 320',
    'L 196 262',
    'L 198 202',
    'Q 200 194 202 202',
    'L 204 262',
    'L 206 320',
    'C 206 328 203 338 205 343',
    'C 209 348 225 348 229 344',
    'C 231 338 225 330 224 320',
    'L 226 282',
    'C 224 268 224 260 225 248',
    'L 230 198',
    'C 232 182 230 168 225 156',
    'C 224 144 227 128 228 110',
    'L 232 110',
    'L 240 144',
    'L 249 180',
    'L 252 192',
    'C 255 201 260 205 264 202',
    'C 268 196 267 186 264 178',
    'L 256 142',
    'L 250 108',
    'C 248 92 246 80 238 74',
    'C 230 68 217 66 209 62',
    'L 209 51',
    'Z',
  ].join(' '),
} as const

/** Líneas sutiles de referencia anatómica para distinguir al instante Frente vs. Espaldas */
export const ANATOMY_LANDMARK_PATHS: Readonly<
  Record<AnatomyView, readonly string[]>
> = {
  front: [
    // Rasgo facial sutil (frente/ojos) + clavículas y arco pectoral
    'M 194 28 L 197 28',
    'M 203 28 L 206 28',
    'M 175 74 Q 188 79 200 76 Q 212 79 225 74',
    'M 177 101 Q 189 107 200 102 Q 211 107 223 101',
    // Línea media abdominal y ombligo
    'M 200 104 L 200 148',
    'M 199 144 Q 200 146 201 144',
    // Pliegue inguinal
    'M 176 164 Q 188 178 200 184 Q 212 178 224 164',
    // Contorno rotuliano frontal
    'M 181 254 Q 186 250 191 254',
    'M 209 254 Q 214 250 219 254',
  ],
  back: [
    // Nuca / base occipital y línea espinal
    'M 190 43 Q 200 48 210 43',
    'M 200 56 L 200 162',
    // Escápulas
    'M 177 82 Q 186 96 192 110',
    'M 223 82 Q 214 96 208 110',
    // Pliegue subglúteo
    'M 174 192 Q 187 199 199 192',
    'M 201 192 Q 213 199 226 192',
    // Pliegue poplíteo (corva) y tendón de Aquiles
    'M 179 256 L 193 256',
    'M 207 256 L 221 256',
    'M 185 304 L 185 330',
    'M 215 304 L 215 330',
  ],
}

/**
 * 21 regiones anatómicas independientes y etiquetadas (10 en Vista de Frente + 11 en Vista de Espaldas):
 * - Separa explícitamente Hombro, Pecho y Dorsal.
 * - Diferencia visual y textualmente cara anterior vs. posterior en Codo, Muñeca, Rodilla y Tobillo.
 * - Incluye la cara posterior de la rodilla (`back-knees`: Rodilla / Corva) mapeada a `knees`.
 */
export const ANATOMICAL_REGIONS: readonly AnatomicalRegion[] = [
  // ============================================================================
  // VISTA DE FRENTE (ANTERIOR — 10 regiones independientes)
  // ============================================================================
  {
    id: 'front-neck',
    view: 'front',
    zone: 'neck',
    label: 'Cuello',
    full_label: 'Cuello anterior',
    shapes: [{ kind: 'ellipse', cx: 200, cy: 58, rx: 10, ry: 7 }],
    anchor: { x: 193, y: 58 },
    label_box: { x: 4, y: 32, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'front-shoulders',
    view: 'front',
    zone: 'shoulders',
    label: 'Hombro',
    full_label: 'Hombro anterior (deltoides)',
    shapes: [
      { kind: 'ellipse', cx: 162, cy: 84, rx: 11, ry: 11 },
      { kind: 'ellipse', cx: 238, cy: 84, rx: 11, ry: 11 },
    ],
    anchor: { x: 238, y: 82 },
    label_box: { x: 274, y: 66, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'front-chest',
    view: 'front',
    zone: 'shoulders',
    label: 'Pecho',
    full_label: 'Pecho (pectoral)',
    shapes: [
      {
        kind: 'path',
        d: 'M 177 77 Q 200 73 223 77 L 221 103 Q 200 109 179 103 Z',
      },
    ],
    anchor: { x: 185, y: 90 },
    label_box: { x: 4, y: 76, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'front-elbows',
    view: 'front',
    zone: 'elbows',
    label: 'Codo ant.',
    full_label: 'Codo anterior (pliegue del codo)',
    plane_tag: 'Cara anterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 144 134 Q 153 129 162 134 Q 160 142 152 143 Q 144 142 144 134 Z',
      },
      {
        kind: 'path',
        d: 'M 238 134 Q 247 129 256 134 Q 256 142 248 143 Q 240 142 238 134 Z',
      },
    ],
    detail_paths: [
      'M 146 135 Q 153 139 160 135',
      'M 149 139 Q 153 141 157 139',
      'M 240 135 Q 247 139 254 135',
      'M 243 139 Q 247 141 251 139',
    ],
    anchor: { x: 152, y: 136 },
    label_box: { x: 4, y: 124, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'front-core',
    view: 'front',
    zone: 'core',
    label: 'Abdomen / Core',
    full_label: 'Abdomen y núcleo (Core)',
    shapes: [
      {
        kind: 'path',
        d: 'M 181 109 L 219 109 L 216 155 Q 200 160 184 155 Z',
      },
    ],
    anchor: { x: 213, y: 132 },
    label_box: { x: 274, y: 118, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'front-wrists',
    view: 'front',
    zone: 'wrists',
    label: 'Muñeca (palma)',
    full_label: 'Muñeca anterior y palma de la mano',
    plane_tag: 'Cara anterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 136 173 L 151 176 L 149 194 C 146 202 138 203 134 198 C 132 192 133 182 136 173 Z',
      },
      {
        kind: 'path',
        d: 'M 249 176 L 264 173 C 267 182 268 192 266 198 C 262 203 254 202 251 194 Z',
      },
    ],
    detail_paths: [
      'M 137 178 L 149 180',
      'M 137 185 Q 144 189 144 197',
      'M 251 180 L 263 178',
      'M 263 185 Q 256 189 256 197',
    ],
    anchor: { x: 141, y: 184 },
    label_box: { x: 4, y: 172, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'front-hips',
    view: 'front',
    zone: 'hips',
    label: 'Cadera / Flex.',
    full_label: 'Cadera y flexores de cadera',
    shapes: [
      { kind: 'ellipse', cx: 182, cy: 174, rx: 13, ry: 11 },
      { kind: 'ellipse', cx: 218, cy: 174, rx: 13, ry: 11 },
    ],
    anchor: { x: 221, y: 176 },
    label_box: { x: 274, y: 166, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'front-quads',
    view: 'front',
    zone: 'knees',
    label: 'Cuádriceps',
    full_label: 'Cuádriceps (muslo anterior)',
    shapes: [
      { kind: 'ellipse', cx: 184, cy: 222, rx: 11, ry: 22 },
      { kind: 'ellipse', cx: 216, cy: 222, rx: 11, ry: 22 },
    ],
    anchor: { x: 182, y: 226 },
    label_box: { x: 4, y: 218, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'front-knees',
    view: 'front',
    zone: 'knees',
    label: 'Rodilla ant.',
    full_label: 'Rodilla anterior (rótula y tendón rotuliano)',
    plane_tag: 'Cara anterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 186 249 C 193 249 196 254 195 262 C 193 268 189 271 186 271 C 183 271 179 268 177 262 C 176 254 179 249 186 249 Z',
      },
      {
        kind: 'path',
        d: 'M 214 249 C 221 249 224 254 223 262 C 221 268 217 271 214 271 C 211 271 207 268 205 262 C 204 254 207 249 214 249 Z',
      },
    ],
    detail_paths: [
      'M 181 257 Q 186 252 191 257 Q 186 263 181 257 Z',
      'M 186 264 L 186 269',
      'M 209 257 Q 214 252 219 257 Q 214 263 209 257 Z',
      'M 214 264 L 214 269',
    ],
    anchor: { x: 216, y: 260 },
    label_box: { x: 274, y: 248, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'front-ankles',
    view: 'front',
    zone: 'ankles',
    label: 'Tobillo ant.',
    full_label: 'Tobillo anterior, empeine y antepié',
    plane_tag: 'Cara anterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 178 318 L 193 318 L 195 342 C 190 347 176 347 172 342 Z',
      },
      {
        kind: 'path',
        d: 'M 207 318 L 222 318 L 228 342 C 224 347 210 347 205 342 Z',
      },
    ],
    detail_paths: [
      'M 179 324 Q 185 327 192 324',
      'M 182 329 L 177 341',
      'M 186 329 L 184 342',
      'M 190 329 L 191 341',
      'M 208 324 Q 215 327 221 324',
      'M 210 329 L 209 341',
      'M 214 329 L 216 342',
      'M 218 329 L 223 341',
    ],
    anchor: { x: 184, y: 328 },
    label_box: { x: 4, y: 316, width: 122, height: 24, side: 'left' },
  },

  // ============================================================================
  // VISTA DE ESPALDAS (POSTERIOR — 11 regiones independientes)
  // ============================================================================
  {
    id: 'back-neck',
    view: 'back',
    zone: 'neck',
    label: 'Cervical',
    full_label: 'Columna cervical y trapecio superior',
    shapes: [{ kind: 'ellipse', cx: 200, cy: 58, rx: 11, ry: 8 }],
    anchor: { x: 193, y: 58 },
    label_box: { x: 4, y: 32, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'back-shoulders',
    view: 'back',
    zone: 'shoulders',
    label: 'Hombro post.',
    full_label: 'Hombro posterior (deltoides posterior)',
    shapes: [
      { kind: 'ellipse', cx: 162, cy: 84, rx: 11, ry: 11 },
      { kind: 'ellipse', cx: 238, cy: 84, rx: 11, ry: 11 },
    ],
    anchor: { x: 238, y: 82 },
    label_box: { x: 274, y: 62, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'back-lats',
    view: 'back',
    zone: 'shoulders',
    label: 'Dorsal',
    full_label: 'Dorsal y espalda alta (escápulas)',
    shapes: [
      {
        kind: 'path',
        d: 'M 176 78 Q 200 74 224 78 L 220 119 Q 200 124 180 119 Z',
      },
    ],
    anchor: { x: 185, y: 96 },
    label_box: { x: 4, y: 78, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'back-elbows',
    view: 'back',
    zone: 'elbows',
    label: 'Codo post.',
    full_label: 'Codo posterior (olécranon / dorso)',
    plane_tag: 'Cara posterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 153 126 L 161 135 L 152 146 L 145 135 Z',
      },
      {
        kind: 'path',
        d: 'M 247 126 L 255 135 L 248 146 L 239 135 Z',
      },
    ],
    detail_paths: [
      'M 153 128 L 153 134',
      'M 148 135 L 152 142 L 157 135',
      'M 247 128 L 247 134',
      'M 243 135 L 248 142 L 252 135',
    ],
    anchor: { x: 152, y: 136 },
    label_box: { x: 4, y: 128, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'back-lower-back',
    view: 'back',
    zone: 'lower_back',
    label: 'Lumbar',
    full_label: 'Zona lumbar y espalda baja',
    shapes: [
      {
        kind: 'path',
        d: 'M 179 125 L 221 125 L 223 156 Q 200 162 177 156 Z',
      },
    ],
    anchor: { x: 213, y: 140 },
    label_box: { x: 274, y: 126, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'back-wrists',
    view: 'back',
    zone: 'wrists',
    label: 'Muñeca (dorso)',
    full_label: 'Muñeca posterior y dorso de la mano',
    plane_tag: 'Cara posterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 137 172 L 150 175 L 147 196 L 139 200 L 134 194 Z',
      },
      {
        kind: 'path',
        d: 'M 250 175 L 263 172 L 266 194 L 261 200 L 253 196 Z',
      },
    ],
    detail_paths: [
      'M 143 177 L 138 192',
      'M 144 178 L 142 195',
      'M 146 179 L 146 193',
      'M 136 190 L 147 192',
      'M 257 177 L 262 192',
      'M 256 178 L 258 195',
      'M 254 179 L 254 193',
      'M 253 192 L 264 190',
    ],
    anchor: { x: 141, y: 184 },
    label_box: { x: 4, y: 174, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'back-glutes',
    view: 'back',
    zone: 'hips',
    label: 'Glúteo',
    full_label: 'Glúteos y cadera posterior',
    shapes: [
      { kind: 'ellipse', cx: 185, cy: 178, rx: 14, ry: 14 },
      { kind: 'ellipse', cx: 215, cy: 178, rx: 14, ry: 14 },
    ],
    anchor: { x: 220, y: 180 },
    label_box: { x: 274, y: 172, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'back-hamstrings',
    view: 'back',
    zone: 'posterior_chain',
    label: 'Isquiosurales',
    full_label: 'Isquiosurales (muslo posterior)',
    shapes: [
      { kind: 'ellipse', cx: 184, cy: 222, rx: 11, ry: 19 },
      { kind: 'ellipse', cx: 216, cy: 222, rx: 11, ry: 19 },
    ],
    anchor: { x: 182, y: 224 },
    label_box: { x: 4, y: 224, width: 122, height: 24, side: 'left' },
  },
  {
    id: 'back-knees',
    view: 'back',
    zone: 'knees',
    label: 'Rodilla / Corva',
    full_label: 'Rodilla posterior / Corva (fosa poplítea)',
    plane_tag: 'Cara posterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 186 247 L 195 256 L 186 265 L 176 256 Z',
      },
      {
        kind: 'path',
        d: 'M 214 247 L 224 256 L 214 265 L 205 256 Z',
      },
    ],
    detail_paths: [
      'M 178 255 Q 186 257 193 255',
      'M 180 259 L 191 259',
      'M 207 255 Q 214 257 222 255',
      'M 209 259 L 220 259',
    ],
    anchor: { x: 214, y: 256 },
    label_box: { x: 274, y: 244, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'back-calves',
    view: 'back',
    zone: 'posterior_chain',
    label: 'Gemelo',
    full_label: 'Gemelos y sóleo',
    shapes: [
      { kind: 'ellipse', cx: 185, cy: 289, rx: 10, ry: 16 },
      { kind: 'ellipse', cx: 215, cy: 289, rx: 10, ry: 16 },
    ],
    anchor: { x: 215, y: 290 },
    label_box: { x: 274, y: 288, width: 122, height: 24, side: 'right' },
  },
  {
    id: 'back-ankles',
    view: 'back',
    zone: 'ankles',
    label: 'Tobillo post.',
    full_label: 'Tobillo posterior, tendón de Aquiles y talón',
    plane_tag: 'Cara posterior',
    shapes: [
      {
        kind: 'path',
        d: 'M 181 312 L 189 312 L 191 331 C 194 337 192 345 185 345 C 178 345 176 337 179 331 Z',
      },
      {
        kind: 'path',
        d: 'M 211 312 L 219 312 L 221 331 C 224 337 222 345 215 345 C 208 345 206 337 209 331 Z',
      },
    ],
    detail_paths: [
      'M 185 314 L 185 335',
      'M 180 338 Q 185 343 190 338',
      'M 215 314 L 215 335',
      'M 210 338 Q 215 343 220 338',
    ],
    anchor: { x: 185, y: 326 },
    label_box: { x: 4, y: 316, width: 122, height: 24, side: 'left' },
  },
]

export const DEFAULT_REGION_BY_ZONE: Readonly<Record<BodyZone, string>> = {
  neck: 'back-neck',
  shoulders: 'front-shoulders',
  elbows: 'front-elbows',
  wrists: 'front-wrists',
  lower_back: 'back-lower-back',
  hips: 'front-hips',
  knees: 'front-knees',
  ankles: 'front-ankles',
  posterior_chain: 'back-hamstrings',
  core: 'front-core',
}

export function mapBodyZones<T>(
  mapper: (zone: BodyZone) => T,
): Record<BodyZone, T> {
  return {
    neck: mapper('neck'),
    shoulders: mapper('shoulders'),
    elbows: mapper('elbows'),
    wrists: mapper('wrists'),
    lower_back: mapper('lower_back'),
    hips: mapper('hips'),
    knees: mapper('knees'),
    ankles: mapper('ankles'),
    posterior_chain: mapper('posterior_chain'),
    core: mapper('core'),
  }
}

const REGION_BY_ID: ReadonlyMap<string, AnatomicalRegion> = new Map(
  ANATOMICAL_REGIONS.map((region) => [region.id, region]),
)

const REGIONS_BY_VIEW: Readonly<Record<AnatomyView, readonly AnatomicalRegion[]>> =
  {
    front: ANATOMICAL_REGIONS.filter((region) => region.view === 'front'),
    back: ANATOMICAL_REGIONS.filter((region) => region.view === 'back'),
  }

const REGIONS_BY_ZONE: Readonly<Record<BodyZone, readonly AnatomicalRegion[]>> =
  mapBodyZones((zone) =>
    ANATOMICAL_REGIONS.filter((region) => region.zone === zone),
  )

export function getAnatomicalRegionById(
  regionId: string,
): AnatomicalRegion | null {
  return REGION_BY_ID.get(regionId) ?? null
}

export function resolveBodyZoneForRegion(regionId: string): BodyZone | null {
  return REGION_BY_ID.get(regionId)?.zone ?? null
}

export function getRegionsByView(
  view: AnatomyView,
): readonly AnatomicalRegion[] {
  return REGIONS_BY_VIEW[view]
}

export function getRegionsForBodyZone(
  zone: BodyZone,
): readonly AnatomicalRegion[] {
  return REGIONS_BY_ZONE[zone]
}

export function getDefaultRegionForBodyZone(zone: BodyZone): AnatomicalRegion {
  const preferredId = DEFAULT_REGION_BY_ZONE[zone]
  return REGION_BY_ID.get(preferredId) ?? REGIONS_BY_ZONE[zone][0]
}

/**
 * Resuelve el grado visual individual (0..3) de cada una de las 21 regiones
 * anatómicas a partir del semáforo de 10 zonas y las selecciones locales por región.
 * Garantiza que marcar una región concreta (p. ej. Pecho o Codo anterior) no
 * coloree ni altere regiones hermanas que comparten la misma BodyZone.
 */
export function resolveEffectiveRegionStatuses(
  zonesStatus: Readonly<Record<BodyZone, ZoneStatus>>,
  localRegionStatuses: Readonly<Record<string, ZoneStatus>>,
): Record<string, ZoneStatus> {
  const result: Record<string, ZoneStatus> = {}

  for (const zone of BODY_ZONES) {
    const zoneStatus = zonesStatus[zone]
    const regions = REGIONS_BY_ZONE[zone]
    if (zoneStatus === 0) {
      for (const region of regions) {
        result[region.id] = 0
      }
      continue
    }

    let maxLocal: ZoneStatus = 0
    for (const region of regions) {
      const localVal = localRegionStatuses[region.id] ?? 0
      if (localVal > maxLocal) {
        maxLocal = localVal
      }
    }

    if (maxLocal === 0) {
      const defaultId = getDefaultRegionForBodyZone(zone).id
      for (const region of regions) {
        result[region.id] = region.id === defaultId ? zoneStatus : 0
      }
    } else {
      for (const region of regions) {
        const localVal = localRegionStatuses[region.id] ?? 0
        result[region.id] = (
          localVal > zoneStatus ? zoneStatus : localVal
        ) as ZoneStatus
      }
    }
  }

  return result
}

/**
 * Aplica un cambio de grado (0..3) exclusivamente sobre una región anatómica
 * y devuelve el nuevo estado efectivo únicamente para su BodyZone asociada
 * (máximo grado activo entre sus regiones, sin modificar otras BodyZone).
 */
export function computeZoneStatusForRegionChange(
  zonesStatus: Readonly<Record<BodyZone, ZoneStatus>>,
  localRegionStatuses: Readonly<Record<string, ZoneStatus>>,
  regionId: string,
  nextStatus: ZoneStatus,
): {
  zone: BodyZone
  nextZoneStatus: ZoneStatus
  nextRegionStatuses: Record<string, ZoneStatus>
} | null {
  const region = getAnatomicalRegionById(regionId)
  if (!region) {
    return null
  }
  const effective = resolveEffectiveRegionStatuses(
    zonesStatus,
    localRegionStatuses,
  )
  const nextRegionStatuses: Record<string, ZoneStatus> = {
    ...effective,
    [region.id]: nextStatus,
  }
  let maxForZone: ZoneStatus = 0
  for (const sibling of REGIONS_BY_ZONE[region.zone]) {
    const val = nextRegionStatuses[sibling.id] ?? 0
    if (val > maxForZone) {
      maxForZone = val
    }
  }
  return {
    zone: region.zone,
    nextZoneStatus: maxForZone,
    nextRegionStatuses,
  }
}
