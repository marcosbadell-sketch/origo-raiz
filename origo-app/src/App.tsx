import {
  Activity,
  BarChart3,
  BookOpen,
  Dumbbell,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { cloneDefaultEquipmentProfiles } from './data/defaultProfiles'
import {
  ensureDefaultProfiles,
  listEquipmentProfiles,
  origoDb,
} from './db/database'
import type { FitnessTestEntry } from './engine/fitnessTest'
import type { RetestPreset } from './engine/sessionIntensity'
import { EquipmentBackupPage } from './pages/EquipmentBackupPage'
import { EvolutionPage } from './pages/EvolutionPage'
import { LibraryPage } from './pages/LibraryPage'
import { TodaySessionPage } from './pages/TodaySessionPage'
import type { UserEquipmentProfile } from './types/domain'
import {
  applyRetestPresetToPreferences,
  consumeRetestSessionInPreferences,
  deleteFitnessTestInPreferences,
  loadEtapa4Preferences,
  recordFitnessTestInPreferences,
  resetCalibrationBaselineOnBackupReplace,
  saveEtapa4Preferences,
  type OrigoEtapa4PreferencesV1,
} from './utils/calibrationPreferencesStorage'

type AppTab = 'today' | 'evolution' | 'library' | 'equipment'

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today')
  const [profiles, setProfiles] = useState<UserEquipmentProfile[]>(() =>
    cloneDefaultEquipmentProfiles(),
  )
  const [readOnlyMode, setReadOnlyMode] = useState(false)
  const [isLoadingProfiles, setIsLoadingProfiles] = useState(true)
  const [historyRevision, setHistoryRevision] = useState(0)
  const [backupReplaceRevision, setBackupReplaceRevision] = useState(0)
  const [isLiveSessionActive, setIsLiveSessionActive] = useState(false)
  const [etapa4Prefs, setEtapa4Prefs] = useState<OrigoEtapa4PreferencesV1>(() =>
    loadEtapa4Preferences(),
  )

  const refreshProfiles = useCallback(async () => {
    try {
      const stored = await listEquipmentProfiles(origoDb)
      if (stored.length === 0) {
        const seeded = await ensureDefaultProfiles(origoDb)
        setProfiles(seeded)
      } else {
        setProfiles(stored)
      }
      setReadOnlyMode(false)
      setHistoryRevision((prev) => prev + 1)
    } catch {
      setProfiles(cloneDefaultEquipmentProfiles())
      setReadOnlyMode(true)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        const seeded = await ensureDefaultProfiles(origoDb)
        if (!cancelled) {
          setProfiles(seeded)
          setReadOnlyMode(false)
        }
        void navigator.storage?.persist?.().catch(() => undefined)
      } catch {
        if (!cancelled) {
          setProfiles(cloneDefaultEquipmentProfiles())
          setReadOnlyMode(true)
        }
      } finally {
        if (!cancelled) {
          setIsLoadingProfiles(false)
        }
      }
    }

    void init()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshProfiles()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [refreshProfiles])

  const activeProfile =
    profiles.find((profile) => profile.is_default) ??
    profiles[0] ??
    cloneDefaultEquipmentProfiles()[0]

  const handleSelectTab = useCallback(
    (tab: AppTab) => {
      if (!isLiveSessionActive) {
        setActiveTab(tab)
      }
    },
    [isLiveSessionActive],
  )

  const handleApplyRetestPreset = useCallback(
    (preset: RetestPreset, reason: string | null) => {
      setEtapa4Prefs((prev) => {
        const updated = applyRetestPresetToPreferences(
          prev,
          preset,
          new Date().toISOString(),
          reason,
        )
        saveEtapa4Preferences(updated)
        return updated
      })
    },
    [],
  )

  const handleConsumeRetestSession = useCallback(() => {
    setEtapa4Prefs((prev) => {
      const updated = consumeRetestSessionInPreferences(prev)
      if (updated !== prev) {
        saveEtapa4Preferences(updated)
      }
      return updated
    })
  }, [])

  const handleChangeTimeZone = useCallback((timeZone: string | null) => {
    setEtapa4Prefs((prev) => {
      const updated: OrigoEtapa4PreferencesV1 = {
        ...prev,
        analytics_timezone: timeZone,
      }
      saveEtapa4Preferences(updated)
      return updated
    })
  }, [])

  const handleSaveFitnessTest = useCallback((entry: FitnessTestEntry) => {
    setEtapa4Prefs((prev) => {
      const updated = recordFitnessTestInPreferences(prev, entry)
      if (updated !== prev) {
        saveEtapa4Preferences(updated)
      }
      return updated
    })
  }, [])

  const handleDeleteFitnessTest = useCallback((testId: string) => {
    setEtapa4Prefs((prev) => {
      const updated = deleteFitnessTestInPreferences(prev, testId)
      if (updated !== prev) {
        saveEtapa4Preferences(updated)
      }
      return updated
    })
  }, [])

  const handleHistoryMutated = useCallback(() => {
    setHistoryRevision((prev) => prev + 1)
  }, [])

  const handleBackupReplaced = useCallback(() => {
    setEtapa4Prefs((prev) => {
      const updated = resetCalibrationBaselineOnBackupReplace(prev)
      saveEtapa4Preferences(updated)
      return updated
    })
    setBackupReplaceRevision((prev) => prev + 1)
    setHistoryRevision((prev) => prev + 1)
  }, [])

  return (
    <div className="min-h-dvh bg-neutral-950 text-neutral-100">
      <header
        inert={isLiveSessionActive || undefined}
        className="safe-top safe-x sticky top-0 z-30 border-b-2 border-neutral-800 bg-neutral-950/95 backdrop-blur"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck
                className="h-7 w-7 text-amber-400"
                aria-hidden="true"
              />
              <div>
                <h1 className="text-xl font-black tracking-tight text-neutral-50">
                  ORIGO <span className="text-amber-400">(RAÍZ)</span>
                </h1>
                <p className="text-xs font-medium text-neutral-400">
                  Entrenamiento ancestral 100 % local
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isLiveSessionActive}
              onClick={() => handleSelectTab('equipment')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:hidden"
            >
              <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
              {activeProfile.name}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isLiveSessionActive}
              onClick={() => handleSelectTab('equipment')}
              className="hidden min-h-11 items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
            >
              <Dumbbell className="h-4 w-4" aria-hidden="true" />
              Perfil: {activeProfile.name}
            </button>

            <nav
              aria-label="Navegación principal"
              className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:flex-none"
            >
              <button
                type="button"
                disabled={isLiveSessionActive}
                aria-current={activeTab === 'today' ? 'page' : undefined}
                onClick={() => handleSelectTab('today')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm ${
                  activeTab === 'today'
                    ? 'border-amber-400 bg-amber-400 text-neutral-950'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
                Hoy
              </button>

              <button
                type="button"
                disabled={isLiveSessionActive}
                aria-current={activeTab === 'evolution' ? 'page' : undefined}
                onClick={() => handleSelectTab('evolution')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm ${
                  activeTab === 'evolution'
                    ? 'border-amber-400 bg-amber-400 text-neutral-950'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Evolución
              </button>

              <button
                type="button"
                disabled={isLiveSessionActive}
                aria-current={activeTab === 'library' ? 'page' : undefined}
                onClick={() => handleSelectTab('library')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm ${
                  activeTab === 'library'
                    ? 'border-amber-400 bg-amber-400 text-neutral-950'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                Biblioteca
              </button>

              <button
                type="button"
                disabled={isLiveSessionActive}
                aria-current={activeTab === 'equipment' ? 'page' : undefined}
                onClick={() => handleSelectTab('equipment')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm ${
                  activeTab === 'equipment'
                    ? 'border-amber-400 bg-amber-400 text-neutral-950'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-600'
                }`}
              >
                <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                Equipamiento
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="safe-bottom safe-x mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {isLoadingProfiles ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-8 text-center text-sm text-neutral-300">
            Inicializando base de datos local...
          </div>
        ) : (
          <>
            <div className={activeTab === 'today' ? '' : 'hidden'}>
              <TodaySessionPage
                activeProfile={activeProfile}
                readOnlyMode={readOnlyMode}
                historyRevision={historyRevision}
                backupReplaceRevision={backupReplaceRevision}
                etapa4Prefs={etapa4Prefs}
                onOpenEquipmentTab={() => handleSelectTab('equipment')}
                onOpenEvolutionTab={() => handleSelectTab('evolution')}
                onConsumeRetestSession={handleConsumeRetestSession}
                onSaveFitnessTest={handleSaveFitnessTest}
                onDeleteFitnessTest={handleDeleteFitnessTest}
                onHistoryMutated={handleHistoryMutated}
                onLiveSessionActiveChange={setIsLiveSessionActive}
              />
            </div>

            {activeTab === 'evolution' && (
              <EvolutionPage
                readOnlyMode={readOnlyMode}
                historyRevision={historyRevision}
                etapa4Prefs={etapa4Prefs}
                onApplyRetestPreset={handleApplyRetestPreset}
                onSaveFitnessTest={handleSaveFitnessTest}
                onDeleteFitnessTest={handleDeleteFitnessTest}
                onChangeTimeZone={handleChangeTimeZone}
              />
            )}

            {activeTab === 'library' && (
              <LibraryPage activeProfile={activeProfile} />
            )}

            {activeTab === 'equipment' && (
              <EquipmentBackupPage
                profiles={profiles}
                readOnlyMode={readOnlyMode}
                onRefreshProfiles={refreshProfiles}
                onBackupReplaced={handleBackupReplaced}
              />
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default App
