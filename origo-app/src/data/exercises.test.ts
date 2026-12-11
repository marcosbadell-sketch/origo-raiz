import { describe, expect, it } from 'vitest'
import {
  buildExerciseSearchIndex,
  filterExercises,
  INITIAL_EXERCISE_FILTER_STATE,
  normalizeSearchText,
} from '../components/libraryFilters'
import { isExerciseAvailableForEquipment } from '../engine/equipmentFilter'
import {
  BODY_ZONES,
  EQUIPMENT_TYPES,
  EXERCISE_ORIGINS,
  MOVEMENT_PATTERNS,
  SESSION_PHASES,
  STOPPING_CRITERIA,
  type ActiveTrainingLevel,
  type BodyZone,
  type EquipmentType,
} from '../types/domain'
import {
  EXERCISES,
  getExerciseById,
  isFlexibilityOrMobilityExercise,
} from './exercises'

const ACTIVE_LEVELS: readonly ActiveTrainingLevel[] = [1, 2, 3]
const FORBIDDEN_CONTROLOGY_PATTERN =
  /\b(reformer|cadillac|wunda)\b|\bpulsos?\s+(anal[ií]ticos?|cortos?|de\s+quemaz[oó]n)\b|\baislamiento\b/i
const STEP_PREFIX_PATTERN = /^\s*paso\s+\d+\s*[:.-]/i

describe('ORIGO (RAÍZ) — Filtro Biológico de Admisión del Catálogo (PRD v1.4, Sección 4.10)', () => {
  it('supera estrictamente los 100 ejercicios globales (rango objetivo 105–120) con IDs y nombres únicos', () => {
    expect(EXERCISES.length).toBeGreaterThan(100)
    expect(EXERCISES.length).toBeGreaterThanOrEqual(105)
    expect(EXERCISES.length).toBeLessThanOrEqual(120)

    const ids = new Set<string>()
    const names = new Set<string>()
    for (const exercise of EXERCISES) {
      expect(exercise.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(ids.has(exercise.id)).toBe(false)
      ids.add(exercise.id)

      const cleanName = exercise.name.trim().toLocaleLowerCase('es')
      expect(cleanName.length).toBeGreaterThan(0)
      expect(names.has(cleanName)).toBe(false)
      names.add(cleanName)
    }

    // Inmunidad frente a claves de Object.prototype
    expect(getExerciseById('toString')).toBeUndefined()
    expect(getExerciseById('constructor')).toBeUndefined()
  })

  it('cumple la cuota mínima de >= 35 ejercicios orientados a flexibilidad, movilidad y descompresión', () => {
    const flexMobCount = EXERCISES.filter(isFlexibilityOrMobilityExercise).length
    expect(flexMobCount).toBeGreaterThanOrEqual(35)
  })

  it('cumple al 100 % cuerpo completo (is_whole_body), >= 3 pasos limpios y metadatos válidos', () => {
    for (const exercise of EXERCISES) {
      expect(exercise.is_whole_body, `${exercise.id} debe ser whole-body`).toBe(
        true,
      )
      expect(
        exercise.steps.length,
        `${exercise.id} debe tener >= 3 pasos`,
      ).toBeGreaterThanOrEqual(3)
      for (const step of exercise.steps) {
        expect(step.trim().length).toBeGreaterThan(10)
        expect(STEP_PREFIX_PATTERN.test(step)).toBe(false)
      }

      expect((exercise.global_purpose ?? '').trim().length).toBeGreaterThan(10)
      expect(exercise.default_duration_sec).toBeGreaterThan(0)
      expect(EXERCISE_ORIGINS).toContain(exercise.origin)
      expect(MOVEMENT_PATTERNS).toContain(exercise.primary_pattern)
      expect(STOPPING_CRITERIA).toContain(exercise.stopping_criterion)

      expect(exercise.allowed_levels.length).toBeGreaterThanOrEqual(1)
      expect(new Set(exercise.allowed_levels).size).toBe(
        exercise.allowed_levels.length,
      )

      expect(exercise.allowed_phases.length).toBeGreaterThanOrEqual(1)
      expect(new Set(exercise.allowed_phases).size).toBe(
        exercise.allowed_phases.length,
      )
    }
  })

  it('repara correctamente los pasos desplazados del ejercicio 56 (Arco Lateral) sin fuga en el 70 (Mesa Invertida)', () => {
    const sideBend = getExerciseById('contrology-side-bend-arch')
    const reverseTable = getExerciseById('mob-reverse-tabletop')

    expect(sideBend).toBeDefined()
    expect(reverseTable).toBeDefined()
    expect(sideBend?.steps).toHaveLength(3)
    expect(sideBend?.steps.join(' ')).toMatch(/arco amplio y elástico/i)
    expect(reverseTable?.steps).toHaveLength(3)
    expect(reverseTable?.steps.join(' ')).not.toMatch(/brazo izquierdo se extiende/i)
  })

  it('cumple la convención OQ3 de equipamiento y cubre los 11 EquipmentType (>= 3 ejercicios por tipo requerido y >= 20 recomendados con training_mat)', () => {
    const requiredCounts = new Map<EquipmentType, number>(
      EQUIPMENT_TYPES.map((eq) => [eq, 0]),
    )
    const optionalCounts = new Map<EquipmentType, number>(
      EQUIPMENT_TYPES.map((eq) => [eq, 0]),
    )

    for (const exercise of EXERCISES) {
      expect(exercise.required_equipment.length).toBeGreaterThanOrEqual(1)
      if (exercise.required_equipment.includes('none')) {
        expect(exercise.required_equipment).toEqual(['none'])
      }
      expect(exercise.optional_equipment).not.toContain('none')

      for (const opt of exercise.optional_equipment) {
        expect(EQUIPMENT_TYPES).toContain(opt)
        expect(exercise.required_equipment).not.toContain(opt)
        optionalCounts.set(opt, (optionalCounts.get(opt) ?? 0) + 1)
      }

      for (const req of exercise.required_equipment) {
        expect(EQUIPMENT_TYPES).toContain(req)
        requiredCounts.set(req, (requiredCounts.get(req) ?? 0) + 1)
      }
    }

    for (const eq of EQUIPMENT_TYPES) {
      if (eq === 'training_mat') {
        expect(
          optionalCounts.get('training_mat') ?? 0,
          'EquipmentType "training_mat" debe recomendarse en >= 20 ejercicios de suelo',
        ).toBeGreaterThanOrEqual(20)
      } else {
        expect(
          requiredCounts.get(eq) ?? 0,
          `EquipmentType "${eq}" debe aparecer en >= 3 ejercicios requeridos`,
        ).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('cubre las 10 BodyZone en involved_zones (0..3) y garantiza opciones Rojo (0) y Naranja (<=1) sin equipo en las 3 fases y 3 niveles', () => {
    const highDemandZones = new Set<BodyZone>()

    for (const exercise of EXERCISES) {
      expect(Object.keys(exercise.involved_zones).sort()).toEqual(
        [...BODY_ZONES].sort(),
      )
      for (const zone of BODY_ZONES) {
        const impact = exercise.involved_zones[zone]
        expect([0, 1, 2, 3]).toContain(impact)
        if (impact >= 2) {
          highDemandZones.add(zone)
        }
      }
    }

    expect(highDemandZones.size).toBe(BODY_ZONES.length)

    // Cobertura agregada de bloqueo Rojo (0) y descarga Naranja (<=1) con ['none'] en cada (BodyZone x SessionPhase)
    const bodyweight = EXERCISES.filter(
      (ex) => ex.required_equipment.length === 1 && ex.required_equipment[0] === 'none',
    )
    for (const zone of BODY_ZONES) {
      for (const phase of SESSION_PHASES) {
        const redSafe = bodyweight.filter(
          (ex) =>
            ex.allowed_phases.includes(phase) && ex.involved_zones[zone] === 0,
        )
        const orangeSafe = bodyweight.filter(
          (ex) =>
            ex.allowed_phases.includes(phase) && ex.involved_zones[zone] <= 1,
        )
        expect(
          redSafe.length,
          `Debe existir al menos un ejercicio ['none'] con impacto 0 para zona "${zone}" en fase "${phase}"`,
        ).toBeGreaterThanOrEqual(1)
        expect(
          orangeSafe.length,
          `Debe existir al menos un ejercicio ['none'] con impacto <=1 para zona "${zone}" en fase "${phase}"`,
        ).toBeGreaterThanOrEqual(1)
      }
    }

    // Cobertura de las 9 combinaciones (ActiveTrainingLevel x SessionPhase) con ['none']
    for (const level of ACTIVE_LEVELS) {
      for (const phase of SESSION_PHASES) {
        const matches = bodyweight.filter(
          (ex) =>
            ex.allowed_levels.includes(level) && ex.allowed_phases.includes(phase),
        )
        expect(
          matches.length,
          `Debe existir al menos un ejercicio ['none'] para Nivel ${level} y fase "${phase}"`,
        ).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('garantiza integridad referencial, aciclicidad (DAG) de regression_id y descarga + compatibilidad de equipo en zone_substitutes', () => {
    for (const exercise of EXERCISES) {
      // Verificar regression_id sin ciclos y con equipamiento compatible
      if (exercise.regression_id !== null) {
        const reg = getExerciseById(exercise.regression_id)
        expect(
          reg,
          `${exercise.id} apunta a regression_id inexistente "${exercise.regression_id}"`,
        ).toBeDefined()
        if (reg) {
          expect(reg.id).not.toBe(exercise.id)
          const regEquipCompatible =
            reg.required_equipment.every((eq) => eq === 'none') ||
            reg.required_equipment.every((eq) =>
              exercise.required_equipment.includes(eq),
            )
          expect(
            regEquipCompatible,
            `regression_id ${reg.id} de ${exercise.id} requiere equipamiento no disponible`,
          ).toBe(true)
        }

        const visited = new Set<string>([exercise.id])
        let cursor: string | null = exercise.regression_id
        while (cursor !== null) {
          expect(
            visited.has(cursor),
            `Ciclo detectado en regression_id partiendo de ${exercise.id}`,
          ).toBe(false)
          visited.add(cursor)
          cursor = getExerciseById(cursor)?.regression_id ?? null
        }
      }

      // Verificar todo zone_substitutes declarado
      for (const [zoneKey, subId] of Object.entries(exercise.zone_substitutes)) {
        const zone = zoneKey as BodyZone
        expect(BODY_ZONES).toContain(zone)
        expect(subId).toBeDefined()
        if (!subId) continue

        const sub = getExerciseById(subId)
        expect(
          sub,
          `${exercise.id}.zone_substitutes.${zone} apunta a ID inexistente "${subId}"`,
        ).toBeDefined()
        if (!sub) continue

        expect(sub.id).not.toBe(exercise.id)
        expect(
          sub.involved_zones[zone],
          `Sustituto ${sub.id} para ${exercise.id}.${zone} debe tener impacto <= 1`,
        ).toBeLessThanOrEqual(1)
        expect(
          sub.involved_zones[zone],
          `Sustituto ${sub.id} debe reducir el impacto de ${exercise.id} en ${zone}`,
        ).toBeLessThan(exercise.involved_zones[zone])

        const equipCompatible =
          sub.required_equipment.every((eq) => eq === 'none') ||
          sub.required_equipment.every((eq) =>
            exercise.required_equipment.includes(eq),
          )
        expect(
          equipCompatible,
          `Sustituto ${sub.id} para ${exercise.id}.${zone} debe usar ['none'] o subconjunto de equipamiento`,
        ).toBe(true)
      }

      // Todo ejercicio con carga máxima (3) en cualquier zona debe declarar sustituto
      for (const zone of BODY_ZONES) {
        if (exercise.involved_zones[zone] === 3) {
          expect(
            exercise.zone_substitutes[zone],
            `${exercise.id} tiene impacto 3 en ${zone} y debe declarar zone_substitutes.${zone}`,
          ).toBeDefined()
        }
      }
    }
  })

  it('respeta los filtros de Contrología Orgánica, elastic_freshness y referencia Freeletics', () => {
    const contrology = EXERCISES.filter((ex) => ex.origin === 'contrology_spine')
    expect(contrology.length).toBeGreaterThanOrEqual(6)

    for (const ex of contrology) {
      expect(ex.required_equipment).toEqual(['none'])
      const text = [ex.name, ex.global_purpose ?? '', ...ex.steps].join(' ')
      expect(FORBIDDEN_CONTROLOGY_PATTERN.test(text)).toBe(false)
    }

    const elastic = EXERCISES.filter(
      (ex) => ex.stopping_criterion === 'elastic_freshness',
    )
    expect(elastic.some((ex) => ex.id === 'leon-predator-sprint')).toBe(true)
    for (const ex of elastic) {
      expect(ex.allowed_phases).toContain('main_event')
      expect(ex.allowed_phases).not.toContain('feline_decompression')
    }

    const freeletics = EXERCISES.filter((ex) => ex.origin === 'freeletics')
    expect(freeletics.length).toBeGreaterThanOrEqual(12)
    for (const ex of freeletics) {
      expect(ex.freeletics_term).not.toBeNull()
      expect((ex.freeletics_term ?? '').trim().length).toBeGreaterThan(0)
    }
  })
})

describe('ORIGO (RAÍZ) — Regla de Equipamiento y Filtros Puros de Biblioteca', () => {
  it('evalúa correctamente ejercicios con doble equipamiento requerido (#33 rope + sled)', () => {
    const ropePull = getExerciseById('equip-hand-over-hand-rope-pull')
    expect(ropePull).toBeDefined()
    if (!ropePull) return

    expect(isExerciseAvailableForEquipment(ropePull, ['none', 'rope'])).toBe(false)
    expect(isExerciseAvailableForEquipment(ropePull, ['none', 'sled'])).toBe(false)
    expect(
      isExerciseAvailableForEquipment(ropePull, ['none', 'rope', 'sled']),
    ).toBe(true)
  })

  it('normaliza diacríticos y aplica búsqueda multi-token y filtros combinables', () => {
    const index = buildExerciseSearchIndex(EXERCISES)

    expect(normalizeSearchText('  Masái Hindúes  ')).toBe('masai hindues')

    const masaiResults = filterExercises(
      EXERCISES,
      { ...INITIAL_EXERCISE_FILTER_STATE, query: 'masai aquiles' },
      undefined,
      index,
    )
    expect(masaiResults.some((ex) => ex.id === 'elastic-adumu-jumps')).toBe(true)

    const freeleticsTermResults = filterExercises(
      EXERCISES,
      { ...INITIAL_EXERCISE_FILTER_STATE, query: 'Inverted Rows' },
      undefined,
      index,
    )
    expect(freeleticsTermResults.some((ex) => ex.id === 'equip-ring-inverted-rows')).toBe(
      true,
    )

    // Fallback a ['none'] cuando onlyActiveProfile está activo sin activeEquipment
    const onlyBodyweight = filterExercises(
      EXERCISES,
      { ...INITIAL_EXERCISE_FILTER_STATE, onlyActiveProfile: true },
      undefined,
      index,
    )
    expect(onlyBodyweight.length).toBeGreaterThan(50)
    expect(
      onlyBodyweight.every((ex) => ex.required_equipment.every((eq) => eq === 'none')),
    ).toBe(true)

    // Conflicto entre equipment específico y activeProfile devuelve vacío limpiamente
    const conflict = filterExercises(
      EXERCISES,
      {
        ...INITIAL_EXERCISE_FILTER_STATE,
        onlyActiveProfile: true,
        equipment: 'sled',
      },
      ['none', 'pullup_bar'],
      index,
    )
    expect(conflict).toHaveLength(0)
  })
})
