/**
 * Utilidades puras y deterministas de agrupación por día calendario con soporte
 * opcional de zona horaria IANA (OQ3 — Etapa 4).
 * Sin dependencias de React, DOM, Dexie ni reloj del sistema.
 */

const MS_PER_DAY = 86_400_000
const CALENDAR_DAY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const VALID_TZ_CACHE = new Map<string, boolean>()

export function parseStrictIsoMs(iso: string): number {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) {
    throw new RangeError(`Marca temporal ISO inválida: "${iso}".`)
  }
  return ms
}

export function isValidIanaTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string') {
    return false
  }
  const trimmed = timeZone.trim()
  if (trimmed.length === 0 || trimmed.length > 64) {
    return false
  }
  if (trimmed === 'UTC' || trimmed === 'Etc/UTC') {
    return true
  }

  const cached = VALID_TZ_CACHE.get(trimmed)
  if (cached !== undefined) {
    return cached
  }

  let valid = false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed })
    valid = true
  } catch {
    valid = false
  }

  if (VALID_TZ_CACHE.size < 256) {
    VALID_TZ_CACHE.set(trimmed, valid)
  }
  return valid
}

export function resolveEffectiveTimeZone(timeZone?: string | null): string {
  if (isValidIanaTimeZone(timeZone)) {
    return timeZone.trim()
  }
  return 'UTC'
}

/**
 * Convierte una marca ISO 8601 a día calendario `YYYY-MM-DD` en la zona horaria
 * IANA indicada (respaldo determinista `'UTC'` cuando se omite o es inválida).
 */
export function toCalendarDayInTimeZone(
  iso: string,
  timeZone?: string | null,
): string {
  const ms = parseStrictIsoMs(iso)
  const effectiveTz = resolveEffectiveTimeZone(timeZone)
  if (effectiveTz === 'UTC' || effectiveTz === 'Etc/UTC') {
    return new Date(ms).toISOString().slice(0, 10)
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: effectiveTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ms))

  let year = ''
  let month = ''
  let day = ''
  for (const part of parts) {
    if (part.type === 'year') year = part.value
    else if (part.type === 'month') month = part.value
    else if (part.type === 'day') day = part.value
  }

  if (year.length === 4 && month.length === 2 && day.length === 2) {
    return `${year}-${month}-${day}`
  }

  return new Date(ms).toISOString().slice(0, 10)
}

/**
 * Desplaza una fecha calendario `YYYY-MM-DD` en `deltaDays` días usando mediodía UTC
 * para garantizar aritmética gregoriana exacta libre de saltos DST.
 */
export function shiftCalendarDay(calendarDay: string, deltaDays: number): string {
  const match = CALENDAR_DAY_REGEX.exec(calendarDay)
  if (!match) {
    throw new RangeError(`Día calendario inválido: "${calendarDay}".`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const anchorMs = Date.UTC(year, month - 1, day, 12, 0, 0)
  return new Date(anchorMs + deltaDays * MS_PER_DAY).toISOString().slice(0, 10)
}

/**
 * Diferencia entera en días calendario (`dayB - dayA`).
 */
export function diffCalendarDays(dayA: string, dayB: string): number {
  const matchA = CALENDAR_DAY_REGEX.exec(dayA)
  const matchB = CALENDAR_DAY_REGEX.exec(dayB)
  if (!matchA || !matchB) {
    throw new RangeError(
      `Días calendario inválidos para diferencia: "${dayA}", "${dayB}".`,
    )
  }
  const msA = Date.UTC(Number(matchA[1]), Number(matchA[2]) - 1, Number(matchA[3]))
  const msB = Date.UTC(Number(matchB[1]), Number(matchB[2]) - 1, Number(matchB[3]))
  return Math.round((msB - msA) / MS_PER_DAY)
}
