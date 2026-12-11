import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExerciseVideoSpec } from '../data/exerciseVideoManifest'
import {
  clearPilotVideoCache,
  downloadPilotVideosForOffline,
  getPilotVideoCacheStatus,
  ORIGO_VIDEO_CACHE_NAME,
} from './videoOfflineCache'

const originalCaches = window.caches

function installMockCaches() {
  const stores = new Map<string, Set<string>>()
  const mockCaches = {
    open: vi.fn(async (name: string) => {
      if (!stores.has(name)) {
        stores.set(name, new Set())
      }
      const bucket = stores.get(name)!
      return {
        match: vi.fn(async (req: string) => (bucket.has(req) ? {} : undefined)),
        addAll: vi.fn(async (urls: string[]) => {
          for (const url of urls) {
            bucket.add(url)
          }
        }),
      }
    }),
    delete: vi.fn(async (name: string) => stores.delete(name)),
  }

  Object.defineProperty(window, 'caches', {
    configurable: true,
    writable: true,
    value: mockCaches,
  })
  return { stores, mockCaches }
}

afterEach(() => {
  Object.defineProperty(window, 'caches', {
    configurable: true,
    writable: true,
    value: originalCaches,
  })
})

describe('ORIGO (RAÍZ) — Caché Offline de Vídeos del Piloto (Cache Storage)', () => {
  it('descarga, consulta el estado y vacía limpiamente la caché offline de vídeos', async () => {
    const { stores } = installMockCaches()
    const sample1 = {
      ...getExerciseVideoSpec('dns-hard-rolling')!,
      status: 'ready' as const,
    }
    const sample2 = {
      ...getExerciseVideoSpec('leon-pullups-passive-hang')!,
      status: 'ready' as const,
    }
    const assets = [sample1, sample2]

    const before = await getPilotVideoCacheStatus(assets, '/origo-raiz/')
    expect(before.supported).toBe(true)
    expect(before.totalReady).toBe(2)
    expect(before.cachedCount).toBe(0)

    const progressSteps: number[] = []
    const downloadResult = await downloadPilotVideosForOffline(
      assets,
      '/origo-raiz/',
      (progress) => progressSteps.push(progress.completed),
    )
    expect(downloadResult.ok).toBe(true)
    expect(downloadResult.downloaded).toBe(2)
    expect(downloadResult.failed).toBe(0)
    expect(progressSteps).toEqual([0, 1, 2])
    expect(stores.get(ORIGO_VIDEO_CACHE_NAME)?.size).toBe(4)

    const after = await getPilotVideoCacheStatus(assets, '/origo-raiz/')
    expect(after.cachedCount).toBe(2)

    const cleared = await clearPilotVideoCache()
    expect(cleared).toBe(true)

    const afterClear = await getPilotVideoCacheStatus(assets, '/origo-raiz/')
    expect(afterClear.cachedCount).toBe(0)
  })
})
