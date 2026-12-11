import {
  resolvePublicVideoUrl,
  type ExerciseVideoAsset,
} from '../data/exerciseVideoManifest'

/** Nombre del caché local compartido con Workbox runtimeCaching (`vite.config.ts`) */
export const ORIGO_VIDEO_CACHE_NAME = 'origo-exercise-videos-v1'

export interface PilotVideoCacheStatus {
  supported: boolean
  totalReady: number
  cachedCount: number
  totalEstimatedKb: number
}

export interface PilotVideoDownloadProgress {
  completed: number
  total: number
  currentExerciseId: string | null
}

export interface PilotVideoDownloadResult {
  ok: boolean
  downloaded: number
  failed: number
  error?: string
}

export function isVideoOfflineCacheSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.caches !== 'undefined' &&
    typeof window.caches.open === 'function'
  )
}

export async function getPilotVideoCacheStatus(
  readyAssets: readonly ExerciseVideoAsset[],
  baseUrl = '/',
): Promise<PilotVideoCacheStatus> {
  const totalEstimatedKb = readyAssets.reduce(
    (sum, asset) => sum + asset.estimated_size_kb,
    0,
  )

  if (!isVideoOfflineCacheSupported()) {
    return {
      supported: false,
      totalReady: readyAssets.length,
      cachedCount: 0,
      totalEstimatedKb,
    }
  }

  if (readyAssets.length === 0) {
    return {
      supported: true,
      totalReady: 0,
      cachedCount: 0,
      totalEstimatedKb: 0,
    }
  }

  try {
    const cache = await window.caches.open(ORIGO_VIDEO_CACHE_NAME)
    let cachedCount = 0
    for (const asset of readyAssets) {
      const mp4Url = resolvePublicVideoUrl(asset.mp4_path, baseUrl)
      const matched = await cache.match(mp4Url)
      if (matched) {
        cachedCount += 1
      }
    }
    return {
      supported: true,
      totalReady: readyAssets.length,
      cachedCount,
      totalEstimatedKb,
    }
  } catch {
    return {
      supported: false,
      totalReady: readyAssets.length,
      cachedCount: 0,
      totalEstimatedKb,
    }
  }
}

export async function downloadPilotVideosForOffline(
  readyAssets: readonly ExerciseVideoAsset[],
  baseUrl = '/',
  onProgress?: (progress: PilotVideoDownloadProgress) => void,
): Promise<PilotVideoDownloadResult> {
  if (!isVideoOfflineCacheSupported()) {
    return {
      ok: false,
      downloaded: 0,
      failed: readyAssets.length,
      error: 'Este navegador no soporta Cache Storage para guardado offline de vídeos.',
    }
  }

  if (readyAssets.length === 0) {
    return {
      ok: true,
      downloaded: 0,
      failed: 0,
    }
  }

  try {
    const cache = await window.caches.open(ORIGO_VIDEO_CACHE_NAME)
    let downloaded = 0
    let failed = 0

    for (let index = 0; index < readyAssets.length; index += 1) {
      const asset = readyAssets[index]
      onProgress?.({
        completed: index,
        total: readyAssets.length,
        currentExerciseId: asset.exercise_id,
      })

      const urls = [
        resolvePublicVideoUrl(asset.mp4_path, baseUrl),
        resolvePublicVideoUrl(asset.poster_path, baseUrl),
      ]

      try {
        await cache.addAll(urls)
        downloaded += 1
      } catch {
        failed += 1
      }
    }

    onProgress?.({
      completed: readyAssets.length,
      total: readyAssets.length,
      currentExerciseId: null,
    })

    return {
      ok: failed === 0,
      downloaded,
      failed,
      error:
        failed > 0
          ? `No se pudieron guardar ${failed} vídeo(s). El respaldo SVG sigue activo sin conexión.`
          : undefined,
    }
  } catch {
    return {
      ok: false,
      downloaded: 0,
      failed: readyAssets.length,
      error: 'Error al abrir el caché local de vídeos. El respaldo SVG sigue activo.',
    }
  }
}

export async function clearPilotVideoCache(): Promise<boolean> {
  if (!isVideoOfflineCacheSupported()) {
    return false
  }
  try {
    return await window.caches.delete(ORIGO_VIDEO_CACHE_NAME)
  } catch {
    return false
  }
}
