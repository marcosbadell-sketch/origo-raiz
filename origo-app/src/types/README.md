# Domain Types (`origo-app/src/types`)

## Overview
Pure TypeScript domain schema and canonical constant tuples for **ORIGO (RAÍZ)** (PRD v1.4, Section 5). Defines the closed vocabularies (body zones, traffic-light statuses, biological training levels, session phases, ancestral equipment, exercise origins, movement patterns, stopping criteria, and post-session feelings) and core data interfaces with zero runtime UI or external dependencies.

## Interface
- `[domain.ts:BODY_ZONES]`: Readonly 10-element tuple (`'neck'`, `'shoulders'`, `'elbows'`, `'wrists'`, `'lower_back'`, `'hips'`, `'knees'`, `'ankles'`, `'posterior_chain'`, `'core'`).
- `[domain.ts:BodyZone]`: String literal union derived from `BODY_ZONES`.
- `[domain.ts:BODY_ZONE_LABELS]`: `Record<BodyZone, string>` mapping all 10 `BodyZone` keys to Spanish display labels.
- `[domain.ts:ZONE_STATUSES]` / `[domain.ts:ZoneStatus]`: Readonly tuple `[0, 1, 2, 3]` and numeric union `0 | 1 | 2 | 3` for the 4-state body traffic light.
- `[domain.ts:ZoneImpact]`: Numeric union `0 | 1 | 2 | 3` representing exercise mechanical demand/impact on a body zone.
- `[domain.ts:BodyZoneStatusMap]` / `[domain.ts:BodyZoneImpactMap]`: Total `Record<BodyZone, ZoneStatus>` and `Record<BodyZone, ZoneImpact>` maps across all 10 zones.
- `[domain.ts:TRAINING_LEVELS]` / `[domain.ts:TrainingLevel]`: Readonly tuple `[0, 1, 2, 3]` and union `0 | 1 | 2 | 3` for biological rhythm levels.
- `[domain.ts:ActiveTrainingLevel]`: `Exclude<TrainingLevel, 0>` (`1 | 2 | 3`) for active exercise execution levels.
- `[domain.ts:SESSION_PHASES]` / `[domain.ts:SessionPhase]`: Readonly 3-element tuple and union (`'stalking_dns'`, `'main_event'`, `'feline_decompression'`).
- `[domain.ts:EQUIPMENT_TYPES]` / `[domain.ts:EquipmentType]`: Readonly 10-element tuple and union (`'none'`, `'pullup_bar'`, `'sled'`, `'rings'`, `'rope'`, `'clubbell'`, `'odd_object'`, `'wooden_staff'`, `'parallettes'`, `'hill_or_stairs'`).
- `[domain.ts:EXERCISE_ORIGINS]` / `[domain.ts:ExerciseOrigin]`: Readonly 6-element tuple and union (`'freeletics'`, `'baby_dns'`, `'primal_original'`, `'feline_stretch'`, `'ancestral_elastic'`, `'contrology_spine'`).
- `[domain.ts:MOVEMENT_PATTERNS]` / `[domain.ts:MovementPattern]`: Readonly 7-element tuple and union (`'pull'`, `'push'`, `'squat'`, `'hinge'`, `'locomotion'`, `'core'`, `'mobility'`).
- `[domain.ts:STOPPING_CRITERIA]` / `[domain.ts:StoppingCriterion]`: Readonly 4-element tuple and union (`'velocity_drop'`, `'technical_limit'`, `'elastic_freshness'`, `'breath_flow'`).
- `[domain.ts:RatingScale1To5]` / `[domain.ts:RpeScale]`: Discrete numeric unions `1..5` and `1..10`.
- `[domain.ts:POST_SESSION_FEELINGS]` / `[domain.ts:PostSessionFeeling]`: Readonly 5-element tuple and union (`'vital_elastic'`, `'energized'`, `'steady'`, `'fatigued'`, `'depleted'`).
- `[domain.ts:Exercise]`: Core exercise contract (`id`, `name`, `origin`, `freeletics_term: string | null`, `media_asset?`, `global_purpose?`, `primary_pattern`, `required_equipment`, `optional_equipment`, `involved_zones`, `allowed_levels`, `allowed_phases`, `default_duration_sec`, `steps`, `stopping_criterion`, `is_whole_body`, `regression_id: string | null`, `zone_substitutes`).
- `[domain.ts:UserEquipmentProfile]`: Equipment inventory profile (`id`, `name`, `available_equipment`, `is_default`).
- `[domain.ts:BodyCheckIn]`: Pre-session check-in contract (`id`, `date`, `sleep_quality`, `perceived_energy`, `zones_status`, `notes?`).
- `[domain.ts:WorkoutBlock]`: Prescribed/executed block contract (`phase`, `exercise_id`, `planned_duration_sec`, `actual_duration_sec?`, `stopping_criterion`, `rpe?`, `substituted_from_id?`, `adaptation_note?`, `completed?`).
- `[domain.ts:WorkoutSessionLog]`: Persisted session record (`id`, `date`, `level_executed`, `check_in_id?`, `equipment_profile_id?`, `blocks`, `completed_decompression`, `post_session_feeling`, `notes?`).

## Invariants
- `[domain.ts:BODY_ZONE_LABELS]`: Compile-time total `Record<BodyZone, string>` guarantees all 10 `BODY_ZONES` keys have labels.
- `[domain.ts:BodyZoneStatusMap]` / `[domain.ts:BodyZoneImpactMap]`: Compile-time total maps guarantee `BodyCheckIn.zones_status` and `Exercise.involved_zones` cover all 10 zones with discrete values in `0 | 1 | 2 | 3`.
- `[domain.ts:ActiveTrainingLevel]`: Compile-time `Exclude<TrainingLevel, 0>` forbids level `0` (Hibernación) inside `Exercise.allowed_levels`.
- `[domain.ts:SESSION_PHASES]`, `[domain.ts:EQUIPMENT_TYPES]`, `[domain.ts:EXERCISE_ORIGINS]`, `[domain.ts:MOVEMENT_PATTERNS]`, `[domain.ts:STOPPING_CRITERIA]`, `[domain.ts:POST_SESSION_FEELINGS]`: Closed `as const` readonly tuples constrain their respective union types at compile time.
- `[domain.ts:RatingScale1To5]` / `[domain.ts:RpeScale]`: Compile-time discrete integer unions bound `BodyCheckIn.sleep_quality`, `BodyCheckIn.perceived_energy` (`1..5`), and `WorkoutBlock.rpe` (`1..10`).
- `[domain.ts:Exercise]`: JSDoc-documented catalog constraints (enforced by tests/validators rather than static types): `is_whole_body` must be `true` (minimum 3 connected joints) and `steps` should contain at least 3 actionable Spanish steps.
- `[domain.ts:BodyCheckIn]` / `[domain.ts:WorkoutSessionLog]`: JSDoc-documented format constraint: `date` is an ISO 8601 date/timestamp string (used for 48–72 h separation between Level 3 sessions).

## Side Effects
- None

## Verification
- Run: `npm --prefix origo-app test` (or `npm test` inside `origo-app/`)
