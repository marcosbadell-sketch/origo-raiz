# ORIGO App Package (`origo-app`)

## Overview
Local-first, offline-first PWA frontend package for **ORIGO (RAÍZ)** built with React 19, TypeScript, Vite, Tailwind CSS (`@tailwindcss/vite`), `vite-plugin-pwa`, Dexie, `lucide-react`, Oxlint, and Vitest.

## Interface
- `[package.json:name]`: Private ESM package (`"origo-app"`, `version: "0.0.0"`, `private: true`, `type: "module"`).
- `[package.json:scripts]`: CLI entry points `dev` (`vite`), `build` (`tsc -b && vite build`), `typecheck` (`tsc -b --noEmit`), `test` (`vitest run`), `test:watch` (`vitest`), `test:ui` (`vitest --ui`), `lint` (`oxlint`), and `preview` (`vite preview`).
- `[package.json:dependencies]`: Runtime packages `dexie` (`^4.4.7`), `lucide-react` (`^1.84.0`), `react` (`^19.3.1`), `react-dom` (`^19.3.1`).
- `[vite.config.ts:default]` / `[vite.config.ts:plugins]`: Vite/Vitest config via `defineConfig` (`vitest/config`) with dynamic `base` resolution (`VITE_BASE_PATH`, defaulting to `'/'` and supporting `'/origo-raiz/'` for GitHub Pages and `'./'` for Capacitor WebViews) registering `react()`, `tailwindcss()`, and `VitePWA(...)`.
- `[vite.config.ts:VitePWA]` / `[vite.config.ts:manifest]`: PWA configuration (`registerType: "autoUpdate"`, `includeAssets: ["origo-icon.svg", "apple-touch-icon.png", "pwa-192x192.png", "pwa-512x512.png", "pwa-maskable-512x512.png"]`, `workbox.globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"]`) with manifest `name: "ORIGO (RAÍZ)"`, `short_name: "ORIGO"`, `lang: "es"`, `display: "standalone"`, `orientation: "portrait"`, dynamic `scope`/`start_url`, `theme_color: "#111111"`, `background_color: "#111111"`, and PNG/SVG icons (`192x192`, `512x512`, `maskable 512x512`, and `origo-icon.svg`).
- `[vite.config.ts:test]`: Vitest test runner configured with `environment: "jsdom"`, `setupFiles: ["./src/test/setup.ts"]` (`fake-indexeddb/auto`), and `include: ["src/**/*.test.ts", "src/**/*.test.tsx"]`.
- `[tsconfig.json:references]`: Solution config referencing `./tsconfig.app.json` (`include: ["src"]`) and `./tsconfig.node.json` (`include: ["vite.config.ts"]`).
- `[.oxlintrc.json:plugins]`: Oxlint configuration enabling `["react", "typescript", "oxc"]`.
- `[index.html:#root]`: HTML5 entry point (`lang="es"`, `title="ORIGO (RAÍZ)"`, `viewport-fit=cover`, iOS `apple-touch-icon` and `apple-mobile-web-app-*` meta tags) providing `<div id="root"></div>` and `<script type="module" src="/src/main.tsx"></script>`.
- Child packages:
  - [Application Source (`./src/README.md`)](./src/README.md): React bootstrap (`main.tsx`, `App.tsx`) and domain types (`./src/types/README.md`).

## Invariants
- `[package.json:private]`: Package is private (`private: true`) and strictly ESM (`type: "module"`).
- `[package.json:scripts.build]`: Production builds (`tsc -b && vite build`) require TypeScript project-reference type checking to pass before bundling.
- `[tsconfig.app.json:compilerOptions]`: Application code in `src/` enforces `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `erasableSyntaxOnly: true`, `noFallthroughCasesInSwitch: true`, `verbatimModuleSyntax: true`, `noEmit: true`, `jsx: "react-jsx"`, `target: "es2023"`, and `lib: ["ES2023", "DOM"]`.
- `[tsconfig.node.json:compilerOptions]`: Node build config (`vite.config.ts`) enforces `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `erasableSyntaxOnly: true`, `noFallthroughCasesInSwitch: true`, `verbatimModuleSyntax: true`, `noEmit: true`, `module: "nodenext"`, and `types: ["node"]`.
- `[.oxlintrc.json:rules]`: Linter enforces `"react/rules-of-hooks": "error"` and `"react/only-export-components": ["warn", { "allowConstantExport": true }]`.
- `[vite.config.ts:test]`: Automated tests run under `jsdom` and discover files matching `src/**/*.test.ts` and `src/**/*.test.tsx`.
- `[index.html:#root]`: Document must provide `#root` for `/src/main.tsx` mounting.

## Side Effects
- `[index.html:script]`: Browser load executes `/src/main.tsx`, mounting React into `#root` and importing `./index.css`.
- `[vite.config.ts:VitePWA]`: Build emits the PWA manifest and Workbox service worker (`registerType: "autoUpdate"`) to precache matched assets (`**/*.{js,css,html,ico,png,svg,woff2}`) and auto-update clients.
- `[tsconfig.app.json:tsBuildInfoFile]` / `[tsconfig.node.json:tsBuildInfoFile]`: Incremental TypeScript builds write build cache files to `./node_modules/.tmp/tsconfig.app.tsbuildinfo` and `./node_modules/.tmp/tsconfig.node.tsbuildinfo` (`noEmit: true` suppresses emitted JS).

## Verification
- Run: `npm test` (inside `origo-app/`, or `npm --prefix origo-app test`)
- Additional checks: `npm run typecheck`, `npm run lint`, and `npm run build`

## Developer Notes
*(Preserved from initial Vite + React + TypeScript + Oxlint template)*
- Uses `@vitejs/plugin-react` (backed by Oxc). The React Compiler is not enabled by default because of its impact on dev and build performance.
- To enable type-aware Oxlint rules in the future, install `tsrs` and set `"options": { "typeAware": true }` in `.oxlintrc.json`.
