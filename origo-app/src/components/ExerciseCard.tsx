import { AlertTriangle, ChevronRight, Clock, Dumbbell, ExternalLink } from 'lucide-react'
import { resolveExerciseVisualSpec } from '../data/exerciseMedia'
import type { Exercise } from '../types/domain'
import { ExerciseVisualGuide } from './ExerciseVisualGuide'
import {
  EQUIPMENT_LABELS,
  EXERCISE_ORIGIN_BADGE_CLASSES,
  EXERCISE_ORIGIN_LABELS,
  MOVEMENT_PATTERN_LABELS,
  STOPPING_CRITERION_LABELS,
  TRAINING_LEVEL_SHORT_LABELS,
} from './libraryMeta'

interface ExerciseCardProps {
  exercise: Exercise
  availableWithActiveProfile: boolean
  onSelect: (exercise: Exercise) => void
}

export function ExerciseCard({
  exercise,
  availableWithActiveProfile,
  onSelect,
}: ExerciseCardProps) {
  const stopping = STOPPING_CRITERION_LABELS[exercise.stopping_criterion]
  const visualSpec = resolveExerciseVisualSpec(exercise)

  return (
    <button
      type="button"
      onClick={() => onSelect(exercise)}
      className="group flex min-h-44 w-full flex-col justify-between rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 text-left transition-colors hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 active:bg-neutral-800"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${EXERCISE_ORIGIN_BADGE_CLASSES[exercise.origin]}`}
          >
            {EXERCISE_ORIGIN_LABELS[exercise.origin]}
          </span>
          <div className="flex items-center gap-1">
            {exercise.allowed_levels.map((level) => (
              <span
                key={level}
                className="rounded border border-neutral-700 bg-neutral-950 px-1.5 py-0.5 text-xs font-bold text-neutral-200"
              >
                {TRAINING_LEVEL_SHORT_LABELS[level]}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-neutral-50 group-hover:text-amber-300">
            {exercise.name}
          </h3>
          <ChevronRight
            className="mt-0.5 h-5 w-5 shrink-0 text-neutral-500 group-hover:text-amber-400"
            aria-hidden="true"
          />
        </div>

        {exercise.global_purpose && (
          <p className="line-clamp-2 text-sm leading-relaxed text-neutral-300">
            {exercise.global_purpose}
          </p>
        )}

        {visualSpec.featured_offline_guide && (
          <ExerciseVisualGuide exercise={exercise} variant="compact" />
        )}
      </div>

      <div className="mt-4 space-y-2.5 border-t border-neutral-800 pt-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-md bg-neutral-800 px-2 py-1 font-semibold text-neutral-100">
            {MOVEMENT_PATTERN_LABELS[exercise.primary_pattern]}
          </span>
          {exercise.required_equipment.map((eq) => (
            <span
              key={eq}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 font-medium text-neutral-200"
            >
              <Dumbbell className="h-3 w-3 text-amber-400" aria-hidden="true" />
              {EQUIPMENT_LABELS[eq]}
            </span>
          ))}
          {exercise.freeletics_term && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-medium text-amber-200">
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              {exercise.freeletics_term}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-neutral-300">
            <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {exercise.default_duration_sec} s · {stopping.title}
          </span>
          {!availableWithActiveProfile && (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Fuera de tu perfil
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
