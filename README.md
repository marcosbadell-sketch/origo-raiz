# ORIGO (RAÍZ) Blueprint

## System Overview
Repository root for **ORIGO (RAÍZ)**, a 100 % local-first and offline-first ancestral training PWA. The root directory holds project governance documents (`ARCHITECTURE.md`, `GEMINI.md`, `PROGRESS.md`, and the PRD v1.4 SSOT `.docx`) and delegates all application build, runtime, and domain contracts to the `origo-app/` package.

## Subdirectories & System Boundaries
- **ORIGO App Package**: [./origo-app/README.md](./origo-app/README.md) - Vite + React 19 + TypeScript strict PWA package (`name: "ORIGO (RAÍZ)"`, `short_name: "ORIGO"`), containing the application source ([./origo-app/src/README.md](./origo-app/src/README.md)) and pure domain schema ([./origo-app/src/types/README.md](./origo-app/src/types/README.md)).
- **Mobile & Deployment Guide (Android & iPhone)**: [./docs/mobile-deployment.md](./docs/mobile-deployment.md) - PWA installation on iOS Safari and Android Chrome via HTTPS (`https://marcosbadell-sketch.github.io/origo-raiz/`), safe-area/icon configuration, and future Capacitor native packaging roadmap (including `macos-latest` GitHub Actions builds for iOS from Windows).
- **Versioning, Releases & Changelog**: [./CHANGELOG.md](./CHANGELOG.md) and [./docs/versioning.md](./docs/versioning.md) - Official Semantic Versioning (`v1.0.0+`), branching discipline (`main` + `feat/*`/`fix/*`/`exp/*`), safe rollback procedures, and automated GitHub Releases.
- **CI / CD Workflows**: `.github/workflows/ci.yml` (strict typecheck, lint, Vitest suite, version-sync check, and Vite production builds), `.github/workflows/deploy-pages.yml` (automatic HTTPS PWA deployment to GitHub Pages on `main`), and `.github/workflows/release.yml` (automated official GitHub Releases on `v*.*.*` tags with PWA artifacts and SHA-256 checksums).

## Global Invariants
- `[origo-app/package.json:scripts.build]`: Production builds (`tsc -b && vite build`) require zero TypeScript project-reference errors across both `tsconfig.app.json` and `tsconfig.node.json` (`strict: true`, `erasableSyntaxOnly: true`, `verbatimModuleSyntax: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- `[origo-app/src/types/domain.ts:BODY_ZONES]` / `[origo-app/src/types/domain.ts:BodyZoneStatusMap]` / `[origo-app/src/types/domain.ts:BodyZoneImpactMap]`: All body check-in statuses and exercise impact matrices are compile-time total maps across the 10 declared `BodyZone` keys with discrete values `0 | 1 | 2 | 3`.
- `[origo-app/src/types/domain.ts:ActiveTrainingLevel]`: Level `0` (Hibernación) is excluded at compile time from `Exercise.allowed_levels` (`1 | 2 | 3`).
- `[origo-app/src/types/domain.ts:SESSION_PHASES]` / `[origo-app/src/types/domain.ts:EQUIPMENT_TYPES]` / `[origo-app/src/types/domain.ts:EXERCISE_ORIGINS]` / `[origo-app/src/types/domain.ts:MOVEMENT_PATTERNS]` / `[origo-app/src/types/domain.ts:STOPPING_CRITERIA]`: Closed readonly tuples constrain session phases, ancestral equipment types, origins, movement patterns, and anti-injury stopping criteria.
- `[origo-app/src/main.tsx:createRoot]` / `[origo-app/index.html:#root]`: Browser boot requires `#root` in `index.html` and wraps `<App />` unconditionally in React `<StrictMode>`.
- `[origo-app/.oxlintrc.json:rules]`: Oxlint enforces `"react/rules-of-hooks": "error"`.

## Global Side Effects
- `[origo-app/vite.config.ts:VitePWA]`: Production builds generate the web app manifest (`ORIGO (RAÍZ)`) and Workbox service worker (`registerType: "autoUpdate"`) to precache local static assets (`**/*.{js,css,html,ico,png,svg,woff2}`) for offline execution.
- `[origo-app/src/main.tsx:createRoot]` / `[origo-app/src/main.tsx:./index.css]`: Client startup loads global Tailwind CSS and mounts the React root into `#root`.
- `[origo-app/tsconfig.app.json:tsBuildInfoFile]` / `[origo-app/tsconfig.node.json:tsBuildInfoFile]`: Incremental TypeScript checks write build info caches under `origo-app/node_modules/.tmp/`.

## System Verification
- Run: `npm --prefix origo-app test`
- Additional verification: `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint`, `npm --prefix origo-app run build`
