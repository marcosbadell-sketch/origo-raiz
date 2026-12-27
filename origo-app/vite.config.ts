import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

function resolveBasePath(rawBase?: string): string {
  const trimmed = rawBase?.trim()
  if (!trimmed || trimmed === '/') {
    return '/'
  }
  if (trimmed === '.' || trimmed === './') {
    return './'
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withLeadingSlash.endsWith('/')
    ? withLeadingSlash
    : `${withLeadingSlash}/`
}

const base = resolveBasePath(process.env.VITE_BASE_PATH)
const manifestBase = base === './' ? './' : base

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'origo-icon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        id: manifestBase,
        name: 'ORIGO (RAÍZ)',
        short_name: 'ORIGO',
        description:
          'Entrenamiento ancestral e intuitivo — 100 % local-first y offline-first',
        lang: 'es',
        theme_color: '#111111',
        background_color: '#111111',
        display: 'standalone',
        orientation: 'portrait',
        scope: manifestBase,
        start_url: manifestBase,
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'origo-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Excluye deliberadamente los vídeos MP4/WebM/WebP del precaché inicial PWA
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/videos\/pilot\/.*\.(?:mp4|webm|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'origo-exercise-videos-v1',
              rangeRequests: true,
              cacheableResponse: {
                statuses: [0, 200, 206],
              },
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 180,
              },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
