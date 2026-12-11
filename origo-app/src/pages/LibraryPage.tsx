import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExerciseDetailModal } from '../components/ExerciseDetailModal'
import {
  buildExerciseSearchIndex,
  filterExercises,
  INITIAL_EXERCISE_FILTER_STATE,
  type ExerciseFilterState,
} from '../components/libraryFilters'
import {
  EQUIPMENT_LABELS,
  EXERCISE_ORIGIN_LABELS,
  MOVEMENT_PATTERN_LABELS,
} from '../components/libraryMeta'
import { EXERCISES } from '../data/exercises'
import { isExerciseAvailableForEquipment } from '../engine/equipmentFilter'
import {
  EQUIPMENT_TYPES,
  EXERCISE_ORIGINS,
  MOVEMENT_PATTERNS,
  type EquipmentType,
  type Exercise,
  type ExerciseOrigin,
  type MovementPattern,
  type UserEquipmentProfile,
} from '../types/domain'

const EXERCISE_SEARCH_INDEX = buildExerciseSearchIndex(EXERCISES)

interface LibraryPageProps {
  activeProfile: UserEquipmentProfile
}

export function LibraryPage({ activeProfile }: LibraryPageProps) {
  const [filters, setFilters] = useState<ExerciseFilterState>(
    INITIAL_EXERCISE_FILTER_STATE,
  )
  const [modalStack, setModalStack] = useState<Exercise[]>([])

  const deferredQuery = useDeferredValue(filters.query)

  const filteredExercises = useMemo(
    () =>
      filterExercises(
        EXERCISES,
        { ...filters, query: deferredQuery },
        activeProfile.available_equipment,
        EXERCISE_SEARCH_INDEX,
      ),
    [filters, deferredQuery, activeProfile.available_equipment],
  )

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.origin !== 'all' ||
    filters.pattern !== 'all' ||
    filters.equipment !== 'all' ||
    filters.onlyActiveProfile

  const equipmentConflictsWithProfile =
    filters.onlyActiveProfile &&
    filters.equipment !== 'all' &&
    filters.equipment !== 'training_mat' &&
    !activeProfile.available_equipment.includes(filters.equipment)

  const currentModalExercise =
    modalStack.length > 0 ? modalStack[modalStack.length - 1] : null
  const previousModalExercise =
    modalStack.length > 1 ? modalStack[modalStack.length - 2] : null

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-neutral-50">
              Biblioteca Ancestral
            </h2>
            <p className="text-sm text-neutral-300">
              Movimientos de cuerpo completo paso a paso, sin aislamiento muscular.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={filters.onlyActiveProfile}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                onlyActiveProfile: !prev.onlyActiveProfile,
              }))
            }
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-bold transition-colors ${
              filters.onlyActiveProfile
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-neutral-700 bg-neutral-950 text-neutral-200 hover:border-amber-400'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Solo mi equipo ({activeProfile.name})
          </button>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, query: event.target.value }))
            }
            placeholder="Buscar por nombre, propósito, paso o término Freeletics (ej. Masái, Pullups, psoas)..."
            aria-label="Buscar ejercicios en la Biblioteca Ancestral"
            className="min-h-12 w-full rounded-xl border-2 border-neutral-700 bg-neutral-950 py-2.5 pr-4 pl-11 text-base text-neutral-50 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
            Origen biológico
            <select
              value={filters.origin}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  origin: event.target.value as ExerciseOrigin | 'all',
                }))
              }
              className="min-h-11 rounded-xl border-2 border-neutral-700 bg-neutral-950 px-3 text-sm font-semibold text-neutral-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="all">Todos los orígenes</option>
              {EXERCISE_ORIGINS.map((origin) => (
                <option key={origin} value={origin}>
                  {EXERCISE_ORIGIN_LABELS[origin]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
            Patrón motor
            <select
              value={filters.pattern}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  pattern: event.target.value as MovementPattern | 'all',
                }))
              }
              className="min-h-11 rounded-xl border-2 border-neutral-700 bg-neutral-950 px-3 text-sm font-semibold text-neutral-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="all">Todos los patrones</option>
              {MOVEMENT_PATTERNS.map((pattern) => (
                <option key={pattern} value={pattern}>
                  {MOVEMENT_PATTERN_LABELS[pattern]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
            Equipamiento
            <select
              value={filters.equipment}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  equipment: event.target.value as EquipmentType | 'all',
                }))
              }
              className="min-h-11 rounded-xl border-2 border-neutral-700 bg-neutral-950 px-3 text-sm font-semibold text-neutral-100 focus:border-amber-400 focus:outline-none"
            >
              <option value="all">Todo el equipamiento</option>
              {EQUIPMENT_TYPES.map((equipment) => (
                <option key={equipment} value={equipment}>
                  {EQUIPMENT_LABELS[equipment]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800 pt-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-200">
            <Filter className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Mostrando <span className="text-amber-300">{filteredExercises.length}</span> de{' '}
            <span>{EXERCISES.length}</span> ejercicios
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(INITIAL_EXERCISE_FILTER_STATE)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm font-semibold text-neutral-200 hover:border-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {filteredExercises.length === 0 ? (
        <div className="space-y-3 rounded-2xl border-2 border-dashed border-neutral-700 bg-neutral-900/60 p-8 text-center">
          <p className="text-base font-bold text-neutral-100">
            No hay ejercicios que coincidan con los filtros seleccionados.
          </p>
          {equipmentConflictsWithProfile && filters.equipment !== 'all' && (
            <p className="mx-auto max-w-lg text-sm text-amber-300">
              El equipamiento &ldquo;{EQUIPMENT_LABELS[filters.equipment]}&rdquo; no está
              incluido en tu perfil activo &ldquo;{activeProfile.name}&rdquo;. Desactiva
              &ldquo;Solo mi equipo&rdquo; o edita el perfil en Equipamiento y Respaldo.
            </p>
          )}
          <button
            type="button"
            onClick={() => setFilters(INITIAL_EXERCISE_FILTER_STATE)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-neutral-950 hover:bg-amber-300"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              availableWithActiveProfile={isExerciseAvailableForEquipment(
                exercise,
                activeProfile.available_equipment,
              )}
              onSelect={(selected) => setModalStack([selected])}
            />
          ))}
        </div>
      )}

      {currentModalExercise && (
        <ExerciseDetailModal
          exercise={currentModalExercise}
          previousExerciseName={previousModalExercise?.name ?? null}
          onClose={() => setModalStack([])}
          onNavigateToExercise={(target) =>
            setModalStack((prev) => [...prev, target])
          }
          onNavigateBack={() =>
            setModalStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
          }
        />
      )}
    </div>
  )
}
