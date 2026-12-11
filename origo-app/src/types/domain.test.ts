import { describe, expect, it } from 'vitest'
import {
  BODY_ZONES,
  BODY_ZONE_LABELS,
  EQUIPMENT_TYPES,
  EXERCISE_ORIGINS,
  MOVEMENT_PATTERNS,
  POST_SESSION_FEELINGS,
  SESSION_PHASES,
  STOPPING_CRITERIA,
  TRAINING_LEVELS,
  ZONE_STATUSES,
  type BodyCheckIn,
  type BodyZoneImpactMap,
  type BodyZoneStatusMap,
  type Exercise,
  type UserEquipmentProfile,
  type WorkoutBlock,
  type WorkoutSessionLog,
} from './domain'

describe('ORIGO (RAÍZ) — Contrato de Dominio PRD v1.4 (Etapa 0)', () => {
  it('define exactamente las 10 zonas corporales con sus etiquetas', () => {
    expect(BODY_ZONES).toHaveLength(10)
    expect(Object.keys(BODY_ZONE_LABELS)).toHaveLength(10)
    for (const zone of BODY_ZONES) {
      expect(BODY_ZONE_LABELS[zone].length).toBeGreaterThan(0)
    }
  })

  it('define los 4 estados del semáforo (0..3) y los 4 niveles biológicos (0..3)', () => {
    expect(ZONE_STATUSES).toEqual([0, 1, 2, 3])
    expect(TRAINING_LEVELS).toEqual([0, 1, 2, 3])
  })

  it('define los 11 tipos de equipamiento ancestral permitidos (incluyendo Esterilla / Suelo técnico)', () => {
    expect(EQUIPMENT_TYPES).toEqual([
      'none',
      'training_mat',
      'pullup_bar',
      'sled',
      'rings',
      'rope',
      'clubbell',
      'odd_object',
      'wooden_staff',
      'parallettes',
      'hill_or_stairs',
    ])
  })

  it('define los 6 orígenes biológicos, 7 patrones motores, 4 criterios de parada y 3 fases obligatorias', () => {
    expect(EXERCISE_ORIGINS).toEqual([
      'freeletics',
      'baby_dns',
      'primal_original',
      'feline_stretch',
      'ancestral_elastic',
      'contrology_spine',
    ])
    expect(MOVEMENT_PATTERNS).toEqual([
      'pull',
      'push',
      'squat',
      'hinge',
      'locomotion',
      'core',
      'mobility',
    ])
    expect(STOPPING_CRITERIA).toEqual([
      'velocity_drop',
      'technical_limit',
      'elastic_freshness',
      'breath_flow',
    ])
    expect(SESSION_PHASES).toEqual([
      'stalking_dns',
      'main_event',
      'feline_decompression',
    ])
    expect(POST_SESSION_FEELINGS.length).toBeGreaterThan(0)
  })

  it('permite construir entidades válidas del esquema principal (Core Schema)', () => {
    const impactMap: BodyZoneImpactMap = {
      neck: 0,
      shoulders: 2,
      elbows: 2,
      wrists: 2,
      lower_back: 1,
      hips: 1,
      knees: 0,
      ankles: 0,
      posterior_chain: 1,
      core: 2,
    }

    const sampleExercise: Exercise = {
      id: 'sample-pullup-hang',
      name: 'Dominadas estrictas + Cuelgue pasivo al fallo',
      origin: 'freeletics',
      freeletics_term: 'Pullups',
      primary_pattern: 'pull',
      required_equipment: ['pullup_bar'],
      optional_equipment: [],
      involved_zones: impactMap,
      allowed_levels: [2, 3],
      allowed_phases: ['main_event'],
      default_duration_sec: 90,
      steps: [
        'Agarra la barra en prono ligeramente más ancho que los hombros.',
        'Activa escápulas y sube con potencia hasta pasar la barbilla.',
        'Al fallo técnico limpio, sostén cuelgue pasivo descomprimiendo la columna.',
      ],
      stopping_criterion: 'technical_limit',
      is_whole_body: true,
      regression_id: null,
      zone_substitutes: {
        wrists: 'sample-ring-rows',
      },
    }

    const profile: UserEquipmentProfile = {
      id: 'profile-park',
      name: 'Parque',
      available_equipment: ['none', 'pullup_bar', 'hill_or_stairs'],
      is_default: true,
    }

    const zonesStatus: BodyZoneStatusMap = {
      neck: 0,
      shoulders: 0,
      elbows: 0,
      wrists: 0,
      lower_back: 0,
      hips: 0,
      knees: 0,
      ankles: 0,
      posterior_chain: 1,
      core: 0,
    }

    const checkIn: BodyCheckIn = {
      id: 'checkin-2026-11-30',
      date: '2026-11-30T08:00:00.000Z',
      sleep_quality: 4,
      perceived_energy: 5,
      zones_status: zonesStatus,
    }

    const block: WorkoutBlock = {
      phase: 'main_event',
      exercise_id: sampleExercise.id,
      planned_duration_sec: 90,
      actual_duration_sec: 82,
      stopping_criterion: 'technical_limit',
      rpe: 8,
      completed: true,
    }

    const sessionLog: WorkoutSessionLog = {
      id: 'session-2026-11-30',
      date: '2026-11-30T08:20:00.000Z',
      level_executed: 3,
      check_in_id: checkIn.id,
      equipment_profile_id: profile.id,
      blocks: [block],
      completed_decompression: true,
      post_session_feeling: 'vital_elastic',
    }

    expect(sampleExercise.is_whole_body).toBe(true)
    expect(sampleExercise.steps.length).toBeGreaterThanOrEqual(3)
    expect(profile.available_equipment).toContain('pullup_bar')
    expect(sessionLog.level_executed).toBe(3)
    expect(sessionLog.completed_decompression).toBe(true)
  })
})
