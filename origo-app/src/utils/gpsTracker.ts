import type { GpsSample } from '../engine/fitnessTestRunner'

export interface LocalGpsError {
  readonly code: 'unsupported' | 'permission_denied' | 'unavailable' | 'timeout'
  readonly message: string
}

export interface LocalGpsWatchOptions {
  readonly onSample: (sample: GpsSample) => void
  readonly onError: (error: LocalGpsError) => void
}

export function isGeolocationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.geolocation !== 'undefined' &&
    typeof navigator.geolocation.watchPosition === 'function'
  )
}

/**
 * Adaptador 100 % local y offline de Geolocation API del navegador.
 * Cero llamadas de red ni telemetría: únicamente observa coordenadas locales
 * del chip GPS del dispositivo con alta precisión y limpia el watch al parar.
 */
export function startLocalGpsWatch(
  options: LocalGpsWatchOptions,
): () => void {
  if (!isGeolocationSupported()) {
    options.onError({
      code: 'unsupported',
      message:
        'Este dispositivo o navegador no ofrece GPS local. Usa el cronómetro manual o introduce tu marca directamente.',
    })
    return () => undefined
  }

  let stopped = false
  let watchId: number | null = null

  try {
    watchId = navigator.geolocation.watchPosition(
      (position: GeolocationPosition) => {
        if (stopped) {
          return
        }
        options.onSample({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy_m: position.coords.accuracy,
          timestamp_ms:
            typeof position.timestamp === 'number' &&
            Number.isFinite(position.timestamp)
              ? position.timestamp
              : Date.now(),
        })
      },
      (geoErr: GeolocationPositionError) => {
        if (stopped) {
          return
        }
        if (geoErr.code === 1) {
          options.onError({
            code: 'permission_denied',
            message:
              'Permiso de ubicación denegado. Cambia al cronómetro manual o introduce el resultado directamente.',
          })
        } else if (geoErr.code === 3) {
          options.onError({
            code: 'timeout',
            message:
              'Tiempo de espera agotado buscando señal GPS. Sal a cielo abierto o cambia al cronómetro manual.',
          })
        } else {
          options.onError({
            code: 'unavailable',
            message:
              'Señal GPS no disponible en este momento. Puedes continuar con el cronómetro manual.',
          })
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15_000,
      },
    )
  } catch {
    options.onError({
      code: 'unavailable',
      message:
        'No se pudo inicializar el GPS local. Continúa con el cronómetro manual.',
    })
    return () => undefined
  }

  return () => {
    stopped = true
    if (
      watchId !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation &&
      typeof navigator.geolocation.clearWatch === 'function'
    ) {
      try {
        navigator.geolocation.clearWatch(watchId)
      } catch {
        // Degradación silenciosa
      }
    }
  }
}
