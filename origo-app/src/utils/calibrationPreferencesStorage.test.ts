import { describe, expect, it } from 'vitest'
import {
  applyRetestPresetToPreferences,
  clearEtapa4Preferences,
  consumeRetestSessionInPreferences,
  createDefaultEtapa4Preferences,
  ETAPA4_PREFS_STORAGE_KEY,
  loadEtapa4Preferences,
  MAX_ETAPA4_PREFS_BYTES,
  resetCalibrationBaselineOnBackupReplace,
  saveEtapa4Preferences,
} from './calibrationPreferencesStorage'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('ORIGO (RAÍZ) — Hito 1 Etapa 4: calibrationPreferencesStorage', () => {
  it('persiste y recupera preferencias válidas (zona horaria + línea base de retesteo + log)', () => {
    const storage = createMemoryStorage()
    const base = createDefaultEtapa4Preferences()
    const updated = applyRetestPresetToPreferences(
      { ...base, analytics_timezone: 'Europe/Madrid' },
      'gentle_return',
      '2026-12-15T10:00:00.000Z',
      'Retorno tras pausa de 3 semanas',
    )

    expect(saveEtapa4Preferences(updated, storage)).toBe(true)
    const loaded = loadEtapa4Preferences(storage)
    expect(loaded).toEqual(updated)
    expect(loaded.calibration_baseline?.manual_factor).toBe(0.85)
    expect(loaded.calibration_baseline?.retest_remaining_sessions).toBe(2)
    expect(loaded.recalibration_log).toHaveLength(1)

    // Consumo progresivo de sesiones de retesteo
    const after1 = consumeRetestSessionInPreferences(loaded)
    expect(after1.calibration_baseline?.retest_remaining_sessions).toBe(1)
    expect(after1.calibration_baseline?.manual_factor).toBe(0.85)

    const after2 = consumeRetestSessionInPreferences(after1)
    expect(after2.calibration_baseline?.retest_remaining_sessions).toBe(0)
    expect(after2.calibration_baseline?.manual_factor).toBe(1.0)
    expect(after2.calibration_baseline?.baseline_started_at).toBe(
      '2026-12-15T10:00:00.000Z',
    )

    // Limpieza tras reemplazo de respaldo conserva zona horaria pero reinicia línea base
    const afterBackup = resetCalibrationBaselineOnBackupReplace(after2)
    expect(afterBackup.analytics_timezone).toBe('Europe/Madrid')
    expect(afterBackup.calibration_baseline).toBeNull()
    expect(afterBackup.recalibration_log).toHaveLength(0)

    clearEtapa4Preferences(storage)
    expect(storage.getItem(ETAPA4_PREFS_STORAGE_KEY)).toBeNull()
  })

  it('rechaza y limpia payloads corruptos, zonas horarias inválidas, claves prohibidas y exceso de tamaño', () => {
    const storage = createMemoryStorage()

    // 1. Clave prohibida __proto__
    storage.setItem(
      ETAPA4_PREFS_STORAGE_KEY,
      '{"schema_version":1,"analytics_timezone":null,"calibration_baseline":null,"recalibration_log":[],"__proto__":{"polluted":true}}',
    )
    expect(loadEtapa4Preferences(storage)).toEqual(
      createDefaultEtapa4Preferences(),
    )
    expect(storage.getItem(ETAPA4_PREFS_STORAGE_KEY)).toBeNull()

    // 2. Zona horaria IANA inválida
    storage.setItem(
      ETAPA4_PREFS_STORAGE_KEY,
      JSON.stringify({
        schema_version: 1,
        analytics_timezone: 'Mars/Olympus_Mons',
        calibration_baseline: null,
        recalibration_log: [],
      }),
    )
    expect(loadEtapa4Preferences(storage)).toEqual(
      createDefaultEtapa4Preferences(),
    )

    // 3. Payload sobredimensionado
    storage.setItem(
      ETAPA4_PREFS_STORAGE_KEY,
      'x'.repeat(MAX_ETAPA4_PREFS_BYTES + 100),
    )
    expect(loadEtapa4Preferences(storage)).toEqual(
      createDefaultEtapa4Preferences(),
    )
    expect(storage.getItem(ETAPA4_PREFS_STORAGE_KEY)).toBeNull()
  })
})
