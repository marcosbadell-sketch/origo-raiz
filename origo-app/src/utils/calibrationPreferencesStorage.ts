import { isStrictIsoDateString } from '../db/backup'
import {
  isValidFitnessTestEntry,
  MAX_FITNESS_TEST_HISTORY_ENTRIES,
  normalizeFitnessTestEntry,
  type FitnessTestEntry,
} from '../engine/fitnessTest'
import {
  createBaselineConfigFromPreset,
  RETEST_PRESET_FACTORS,
  type CalibrationBaselineConfig,
} from '../engine/progressiveCalibration'
import {
  isValidRetestPreset,
  type RetestPreset,
} from '../engine/sessionIntensity'
import { isValidIanaTimeZone } from '../engine/timeZoneDay'

export const ETAPA4_PREFS_STORAGE_KEY = 'origo:etapa4-prefs:v1'
export const MAX_ETAPA4_PREFS_BYTES = 32 * 1024
export const MAX_RECALIBRATION_LOG_ENTRIES = 5
export const MAX_RECALIBRATION_REASON_LENGTH = 160

export interface RecalibrationLogEntry {
  at_iso: string
  preset: RetestPreset
  reason: string | null
}

export interface OrigoEtapa4PreferencesV1 {
  schema_version: 1
  /** Zona horaria IANA opcional; null indica detección automática del dispositivo */
  analytics_timezone: string | null
  calibration_baseline: CalibrationBaselineConfig | null
  recalibration_log: RecalibrationLogEntry[]
  /** Historial local retrocompatible de Tests de Estado Físico (fuerza, velocidad, cardio) */
  fitness_tests: FitnessTestEntry[]
}

const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
])

function getDefaultLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
    return null
  } catch {
    return null
  }
}

function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function hasForbiddenKeysRecursive(
  value: unknown,
  seen: Set<unknown> = new Set(),
): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  if (seen.has(value)) {
    return false
  }
  seen.add(value)

  if (Array.isArray(value)) {
    for (const item of value) {
      if (hasForbiddenKeysRecursive(item, seen)) {
        return true
      }
    }
    return false
  }

  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) {
      return true
    }
    if (
      hasForbiddenKeysRecursive((value as Record<string, unknown>)[key], seen)
    ) {
      return true
    }
  }

  return false
}

export function createDefaultEtapa4Preferences(): OrigoEtapa4PreferencesV1 {
  return {
    schema_version: 1,
    analytics_timezone: null,
    calibration_baseline: null,
    recalibration_log: [],
    fitness_tests: [],
  }
}

export function detectBrowserTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (isValidIanaTimeZone(resolved)) {
      return resolved
    }
    return 'UTC'
  } catch {
    return 'UTC'
  }
}

export function resolveActiveAnalyticsTimeZone(
  prefs: Pick<OrigoEtapa4PreferencesV1, 'analytics_timezone'>,
): string {
  if (
    prefs.analytics_timezone !== null &&
    isValidIanaTimeZone(prefs.analytics_timezone)
  ) {
    return prefs.analytics_timezone
  }
  return detectBrowserTimeZone()
}

function validateBaselineConfig(raw: unknown): CalibrationBaselineConfig | null {
  if (raw === null || raw === undefined) {
    return null
  }
  if (!isPlainObject(raw)) {
    return null
  }
  const startedAt = raw.baseline_started_at
  if (startedAt !== null && !isStrictIsoDateString(startedAt)) {
    return null
  }
  if (!isValidRetestPreset(raw.preset)) {
    return null
  }
  if (
    typeof raw.manual_factor !== 'number' ||
    !Number.isFinite(raw.manual_factor) ||
    raw.manual_factor < 0.75 ||
    raw.manual_factor > 1.15
  ) {
    return null
  }
  if (
    typeof raw.retest_remaining_sessions !== 'number' ||
    !Number.isInteger(raw.retest_remaining_sessions) ||
    raw.retest_remaining_sessions < 0 ||
    raw.retest_remaining_sessions > 2
  ) {
    return null
  }
  if (raw.reason !== null && typeof raw.reason !== 'string') {
    return null
  }
  const cleanReason =
    typeof raw.reason === 'string' && raw.reason.trim().length > 0
      ? raw.reason.trim().slice(0, MAX_RECALIBRATION_REASON_LENGTH)
      : null

  return {
    baseline_started_at: startedAt,
    preset: raw.preset,
    manual_factor: raw.manual_factor,
    retest_remaining_sessions: raw.retest_remaining_sessions,
    reason: cleanReason,
  }
}

function validateRecalibrationLog(raw: unknown): RecalibrationLogEntry[] | null {
  if (raw === undefined) {
    return []
  }
  if (!Array.isArray(raw)) {
    return null
  }

  const clean: RecalibrationLogEntry[] = []
  for (const item of raw.slice(0, MAX_RECALIBRATION_LOG_ENTRIES)) {
    if (!isPlainObject(item)) {
      return null
    }
    if (!isStrictIsoDateString(item.at_iso) || !isValidRetestPreset(item.preset)) {
      return null
    }
    if (item.reason !== null && typeof item.reason !== 'string') {
      return null
    }
    clean.push({
      at_iso: item.at_iso,
      preset: item.preset,
      reason:
        typeof item.reason === 'string' && item.reason.trim().length > 0
          ? item.reason.trim().slice(0, MAX_RECALIBRATION_REASON_LENGTH)
          : null,
    })
  }

  return clean
}

function validateFitnessTests(raw: unknown): FitnessTestEntry[] | null {
  if (raw === undefined) {
    return []
  }
  if (!Array.isArray(raw)) {
    return null
  }
  const clean: FitnessTestEntry[] = []
  const seenIds = new Set<string>()
  for (const item of raw.slice(0, MAX_FITNESS_TEST_HISTORY_ENTRIES)) {
    if (!isValidFitnessTestEntry(item)) {
      return null
    }
    const normalized = normalizeFitnessTestEntry(item)
    if (seenIds.has(normalized.id)) {
      continue
    }
    seenIds.add(normalized.id)
    clean.push(normalized)
  }
  return clean
}

export function clearEtapa4Preferences(storage?: Storage): void {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage) {
    return
  }
  try {
    targetStorage.removeItem(ETAPA4_PREFS_STORAGE_KEY)
  } catch {
    // Degradación silenciosa
  }
}

export function saveEtapa4Preferences(
  prefs: OrigoEtapa4PreferencesV1,
  storage?: Storage,
): boolean {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage) {
    return false
  }
  try {
    const serialized = JSON.stringify(prefs)
    if (getUtf8ByteLength(serialized) > MAX_ETAPA4_PREFS_BYTES) {
      return false
    }
    targetStorage.setItem(ETAPA4_PREFS_STORAGE_KEY, serialized)
    return true
  } catch {
    return false
  }
}

export function loadEtapa4Preferences(
  storage?: Storage,
): OrigoEtapa4PreferencesV1 {
  const targetStorage = storage ?? getDefaultLocalStorage()
  if (!targetStorage) {
    return createDefaultEtapa4Preferences()
  }

  let raw: string | null
  try {
    raw = targetStorage.getItem(ETAPA4_PREFS_STORAGE_KEY)
  } catch {
    return createDefaultEtapa4Preferences()
  }

  if (typeof raw !== 'string' || raw.length === 0) {
    return createDefaultEtapa4Preferences()
  }

  const resetCorrupt = (): OrigoEtapa4PreferencesV1 => {
    clearEtapa4Preferences(targetStorage)
    return createDefaultEtapa4Preferences()
  }

  if (getUtf8ByteLength(raw) > MAX_ETAPA4_PREFS_BYTES) {
    return resetCorrupt()
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return resetCorrupt()
  }

  if (!isPlainObject(parsed) || hasForbiddenKeysRecursive(parsed)) {
    return resetCorrupt()
  }

  if (parsed.schema_version !== 1) {
    return resetCorrupt()
  }

  let analyticsTimezone: string | null
  if (parsed.analytics_timezone === null || parsed.analytics_timezone === undefined) {
    analyticsTimezone = null
  } else if (isValidIanaTimeZone(parsed.analytics_timezone)) {
    analyticsTimezone = parsed.analytics_timezone.trim()
  } else {
    return resetCorrupt()
  }

  const rawBaseline = parsed.calibration_baseline
  const baseline =
    rawBaseline === null || rawBaseline === undefined
      ? null
      : validateBaselineConfig(rawBaseline)
  if (rawBaseline !== null && rawBaseline !== undefined && baseline === null) {
    return resetCorrupt()
  }

  const recalibrationLog = validateRecalibrationLog(parsed.recalibration_log)
  if (recalibrationLog === null) {
    return resetCorrupt()
  }

  const fitnessTests = validateFitnessTests(parsed.fitness_tests)
  if (fitnessTests === null) {
    return resetCorrupt()
  }

  return {
    schema_version: 1,
    analytics_timezone: analyticsTimezone,
    calibration_baseline: baseline,
    recalibration_log: recalibrationLog,
    fitness_tests: fitnessTests,
  }
}

export function applyRetestPresetToPreferences(
  prefs: OrigoEtapa4PreferencesV1,
  preset: RetestPreset,
  nowIso: string,
  reason: string | null = null,
): OrigoEtapa4PreferencesV1 {
  const baseline = createBaselineConfigFromPreset(preset, nowIso, reason)
  const entry: RecalibrationLogEntry = {
    at_iso: nowIso,
    preset,
    reason: baseline.reason,
  }

  return {
    ...prefs,
    calibration_baseline: baseline,
    recalibration_log: [entry, ...prefs.recalibration_log].slice(
      0,
      MAX_RECALIBRATION_LOG_ENTRIES,
    ),
  }
}

export function consumeRetestSessionInPreferences(
  prefs: OrigoEtapa4PreferencesV1,
): OrigoEtapa4PreferencesV1 {
  const baseline = prefs.calibration_baseline
  if (!baseline || baseline.retest_remaining_sessions <= 0) {
    return prefs
  }

  const nextRemaining = Math.max(0, baseline.retest_remaining_sessions - 1)
  return {
    ...prefs,
    calibration_baseline: {
      ...baseline,
      retest_remaining_sessions: nextRemaining,
      manual_factor:
        nextRemaining === 0
          ? RETEST_PRESET_FACTORS.neutral
          : baseline.manual_factor,
    },
  }
}

export function generateFitnessTestId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `fitness-test-${crypto.randomUUID()}`
  }
  return `fitness-test-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function recordFitnessTestInPreferences(
  prefs: OrigoEtapa4PreferencesV1,
  entry: FitnessTestEntry,
): OrigoEtapa4PreferencesV1 {
  if (!isValidFitnessTestEntry(entry)) {
    return prefs
  }
  const normalized = normalizeFitnessTestEntry(entry)
  const merged = [
    normalized,
    ...prefs.fitness_tests.filter((item) => item.id !== normalized.id),
  ]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id))
    .slice(0, MAX_FITNESS_TEST_HISTORY_ENTRIES)

  return {
    ...prefs,
    fitness_tests: merged,
  }
}

export function deleteFitnessTestInPreferences(
  prefs: OrigoEtapa4PreferencesV1,
  testId: string,
): OrigoEtapa4PreferencesV1 {
  const next = prefs.fitness_tests.filter((item) => item.id !== testId)
  if (next.length === prefs.fitness_tests.length) {
    return prefs
  }
  return {
    ...prefs,
    fitness_tests: next,
  }
}

export function resetCalibrationBaselineOnBackupReplace(
  prefs: OrigoEtapa4PreferencesV1,
): OrigoEtapa4PreferencesV1 {
  return {
    ...prefs,
    calibration_baseline: null,
    recalibration_log: [],
  }
}
