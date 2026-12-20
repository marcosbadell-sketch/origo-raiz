# Changelog — ORIGO (RAÍZ)

Todos los cambios relevantes de **ORIGO (RAÍZ)** se documentan en este archivo.

El formato sigue [Keep a Changelog 1.1.0](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adopta [Versionado Semántico 2.0.0 (SemVer)](https://semver.org/lang/es/).

> **Invariante de compatibilidad de datos:** Las versiones de aplicación (`vMAJOR.MINOR.PATCH`) son independientes del esquema local de IndexedDB (`OrigoDatabase version(1)`) y del formato portable de copias de seguridad (`schema_version: 1`), que permanecen retrocompatibles.

---

## [Sin publicar]

### Añadido
- **Piloto Vídeo #05 activo (`dns-shin-box-flow`, Gate 2A aprobado Opción B bilateral completa, `5/15`)**: 4 keyframes 2K (`0 pts`: `start-frame.jpg` frontal alejado, `mid-pivot-center.jpg` estación intermedia sobre talones, `kneeling-ext-sideB.jpg` y `kneeling-ext-sideA.jpg`, cámara bloqueada `46,23–55,20 dB` y anatomía de pies/manos verificada al 400 %) y máster bilateral fluido en bucle cerrado de **`22,83 s`** (`548` frames, elevación de cadera sobre rodillas en Lado B y Lado A) empalmado con **5/5 `hard_cut`** (`SSIM 0,9741–1,000 / PSNR 40,06–42,13 dB`), comprimido a `924,3 KB` MP4 (`CRF 24`, `960×540`, `24 fps`, `+faststart`, sin audio) + `585,4 KB` WebM + `15,2 KB` WebP en `origo-app/public/videos/pilot/` (con copia espejo `dns-shin-box-flow-final.mp4`), y activado con `status: 'ready'` y timestamps calibrados `[0.3, 1.5, 4.2, 6.2, 8.5, 11.2]` (`estimated_size_kb: 940`) en `exerciseVideoManifest.ts`.

---

## [1.0.1] - 2026-12-20

Versión intermedia de validación en vivo de **ORIGO (RAÍZ)** con el **100 % de las guías técnicas paso a paso actualizadas (`113/113`)**, el nuevo **reproductor híbrido en 2 fases con caché offline**, el equipamiento **`training_mat` (*Esterilla / Suelo técnico*)** y los **4 primeros vídeos biomecánicos del piloto activos (`4/15`)** para pruebas en móvil y navegador (los 11 ejercicios restantes del piloto mantienen respaldo automático al motor SVG offline hasta cerrar `v1.1.0`).

### Añadido
- **Plan Maestro `v1.1` — Fase 1 (Guías Técnicas Paso a Paso 113/113)**:
  - Nuevo contrato modular de guías técnicas de alta precisión en `origo-app/src/data/exerciseGuides.ts` y `src/data/guides/*.ts` (`baseCoreGuides.ts` 30, `baseEquipmentFlowGuides.ts` 20, `baseContrologyMobilityGuides.ts` 20, `expansionMobilityGuides.ts` 18 y `expansionSafetyAndEquipmentGuides.ts` 25) cubriendo el **100 % de los 113 ejercicios** sin modificar `src/types/domain.ts`, `OrigoDatabase version(1)` ni `schema_version: 1`.
  - Cada ejercicio dispone ahora de **Posición inicial exacta**, **5–7 pasos atómicos numerados** con sus **resúmenes cortos 1-a-1**, **Respiración y ritmo**, **Qué debes sentir**, **2–3 errores frecuentes con corrección concreta** y **Señal física de parada**.
  - Renovación completa de `ExerciseDetailModal.tsx`, `HuntTimerOverlay.tsx` (posición inicial en espera/pausa y señal de parada específica del ejercicio) y `ExerciseVisualGuide.tsx` (sustitución total de las antiguas etiquetas genéricas `Paso 1/4` por los nuevos pasos resumidos `1/N..N/N` sincronizados en las vistas `full`, `live`, `preview` y `compact`).
  - Suite determinista en Vitest (`exerciseGuides.test.ts`, `ExerciseDetailModal.test.tsx` y `ExerciseAnimationIntegration.test.tsx`) garantizando cobertura `113/113` y paridad de resúmenes.
- **Plan Maestro `v1.1` — Fase 2 (Infraestructura de Vídeos en 2 Fases, Caché Offline, Esterilla / Suelo Técnico y Kit Google Flow)**:
  - Añadido `training_mat` (**Esterilla / Suelo técnico**) como 11.º `EquipmentType` 100 % retrocompatible con `schema_version: 1` y `OrigoDatabase version(1)`, etiquetado como recomendado (`optional_equipment`) en los 59 ejercicios de suelo, activo por defecto en `Casa` y `Espacio Equipado`, filtrable en Biblioteca y con aviso automático de superficie en `SessionPlanView.tsx`.
  - Corregida la cadencia acelerada de los pasos resumidos en `ExerciseVisualGuide.tsx`: lectura calmada de `3 s` por paso en tarjetas/previews y nuevo **Modo 2 Fases (Opción C)** por defecto en la ficha del ejercicio (**Fase 1:** pausa de `3 s` por paso con barra de progreso → **Fase 2:** ejecución con soltura a ritmo real `1×`), más selector rápido `2 fases (3 s + 1×) | Ritmo real (1×) | Lento (0.5×)`.
  - Reproductor híbrido `<video>` + manifiesto tipado (`src/data/exerciseVideoManifest.ts`) para los 15 ejercicios del piloto con timestamps `step_cue_times_sec`, respaldo automático al motor SVG ante ausencia de clip o error sin conexión, Workbox `runtimeCaching` (`CacheFirst` con `rangeRequests: true` fuera del precaché inicial) y gestor de descarga offline en `EquipmentBackupPage.tsx` (`src/utils/videoOfflineCache.ts`).
  - Kit de producción **Google Flow** completado al 100 % en `docs/google-flow-pilot/`: referencias maestras del **Atleta ORIGO** (`references/character/`), biblioteca completa `11/11` de equipamientos (`references/equipment/`) y `15/15` fotogramas iniciales `start-frame.jpg` (`exercises/01..15/`) unificados en 2K sobre el **tatami técnico ancho** con anatomía auditada, 15 prompts biomecánicos (`prompts-15-piloto.md`) y pipeline de compresión `ffmpeg` (`process-pilot-videos.ps1` + `process_pilot_videos.py`).
  - **Piloto Vídeo #01 activo a 2 lados completos sobre tatami ancho (`dns-hard-rolling`, Gate 2A aprobado v3b)**: máster fluido de `19,4 s` (**Lado Derecho + Lado Izquierdo**) ensamblado con FFmpeg (`build_hard_rolling_master.py`) a partir de los dos clips biomecánicos v3b sobre tatami técnico ancho validados en `Omni 1.2 Flash` (`5 s` Supino → Prono con brazo izquierdo fijo por encima de la cabeza, cruce largo diagonal y rodamiento natural sin patinazo + `5 s` Prono → Supino `Inicio = prone-v3b-wide-f119.jpg` → `Fin = start-frame.jpg` 2K), con corte seco exacto al fotograma verificado (`PSNR = 41,18 dB`, `SSIM = 0,9718`), auditoría `4 fps` libre de morphing, comprimido a `948,0 KB` MP4 (`960×540`, `24 fps`, `+faststart`, sin audio) + `613,0 KB` WebM + `17,5 KB` WebP en `origo-app/public/videos/pilot/`, activado con `status: 'ready'` y timestamps calibrados `[1.0, 1.8, 2.4, 3.5, 6.8, 11.8]` en `exerciseVideoManifest.ts`, y renderizado con `object-contain` + arranque limpio a `0,0 s` en Fase 2 en `ExerciseVisualGuide.tsx`.
  - **Piloto Vídeo #02 activo (`dns-leopard-crawl`, Gate 2A aprobado Opción A, `2/15`)**: sistema SSOT de producción de vídeos en `.agents/skills/origo-exercise-video-production/` elevado a `v2.4.0` (`Gate 0A/0B` por ejercicio, lateralidad única por plano, pares diagonales indivisibles y bloqueo de distancias rígidas con `Fin` anclado); keyframes `Gate 0A/0B` de borde a borde dentro del tatami ancho (`47,39 dB`) y máster fluido de **`16,0 s`** (`Clip 1 v4` avance `f0–f238` contralateral diagonal + `Clip 2 v1` retroceso `f0–f143` sin reajuste de manos) unidos por corte seco `hard_cut` (`PSNR = 42,01 dB`, `SSIM = 0,9753`), comprimido a `721,5 KB` MP4 (`960×540`, `24 fps`, `+faststart`, sin audio) + `448,3 KB` WebM + `16,6 KB` WebP en `origo-app/public/videos/pilot/` (con copia espejo `dns-leopard-crawl-final.mp4`), y activado con `status: 'ready'` y timestamps calibrados `[0.3, 0.6, 2.8, 3.8, 12.7, 14.8]` (`estimated_size_kb: 739`) en `exerciseVideoManifest.ts`.
  - **Piloto Vídeo #03 activo (`dns-quadruped-rocking`, Gate 2A aprobado v2, `3/15`)**: máster simétrico en bucle infinito de **`9,9 s`** (`2 × 5 s`, `238` frames) generado con `Gate 0B` de pose pico (`peak-rock-back.jpg`, `45,44 dB`, palmas/rodillas/empeines fijos al píxel) y empalmado por doble `hard_cut` (`A→B` `PSNR = 42,19 dB / SSIM = 0,9778`, bucle `B→A` `42,24 dB / 0,9780`), comprimido a `346,6 KB` MP4 (`960×540`, `24 fps`, `+faststart`, sin audio) + `194,2 KB` WebM + `16,7 KB` WebP en `origo-app/public/videos/pilot/` (con copia espejo `dns-quadruped-rocking-final.mp4`), y activado con `status: 'ready'` y timestamps calibrados `[0.3, 2.2, 3.8, 4.9, 7.6, 9.0]` (`estimated_size_kb: 364`) en `exerciseVideoManifest.ts`.
  - **Piloto Vídeo #04 activo (`dns-naked-turkish-getup`, Gate 2A aprobado Opción 1, `4/15`)**: sistema SSOT elevado a `v2.5.0` (`Inicio ≠ Fin`, `Gate 0B` de pose pico y techo libre vertical `Gate 0A`); 4 keyframes 2K por estación (`0 pts`: `start-frame.jpg`, `mid-bridge.jpg` `46,73 dB`, `half-kneeling.jpg` `45,49 dB` y `peak-standing-left.jpg` `46,17 dB`) y máster fluido de **`29,75 s`** (`6 × 5 s`, `714` frames, ritmo oficial `25–35 s`) empalmado con **6/6 `hard_cut`** (`SSIM 0,9768–0,9814 / PSNR 40,10–41,86 dB`, incluido bucle `B→A`), comprimido a `941,6 KB` MP4 (`CRF 25`, `960×540`, `24 fps`, `+faststart`, sin audio) + `679,9 KB` WebM + `13,5 KB` WebP en `origo-app/public/videos/pilot/` (con copia espejo `dns-naked-turkish-getup-final.mp4`), y activado con `status: 'ready'` y timestamps calibrados `[1.5, 2.8, 4.4, 6.5, 14.0, 18.5, 29.3]` (`estimated_size_kb: 956`) en `exerciseVideoManifest.ts`.

## [1.0.0] - 2026-12-10

Primera versión oficial estable de **ORIGO (RAÍZ)** — PWA 100 % local-first y offline-first para Android, iPhone y navegador.

### Añadido
- **Arquitectura Local-First y Offline-First (`origo-app/`)**:
  - React 19 + TypeScript estricto + Vite + Tailwind CSS v4 + `vite-plugin-pwa` (Workbox `autoUpdate`, 15 recursos precacheados sin llamadas de red ni activos remotos).
  - Persistencia local con **Dexie.js v4** (`OrigoDatabase version(1)` en IndexedDB) y copias de seguridad JSON portables validadas (`schema_version: 1`, modos `replace` y `merge`).
  - Optimización PWA para iPhone y Android (`viewport-fit=cover`, `safe-area-inset-*`, iconos PNG locales `180/192/512/maskable`) y soporte de despliegue HTTPS en GitHub Pages (`/origo-raiz/`) y bundle relativo (`./`) para futuro empaquetado Capacitor.
- **Catálogo Ancestral congelado de 113 ejercicios (`src/data/exercises.ts`, `src/data/catalog/*.ts`)**:
  - 70 ejercicios base del PRD v1.4 + 43 ejercicios de expansión (100 % `is_whole_body: true`, `>= 3` pasos técnicos por ejercicio, 54 orientados a flexibilidad activa, movilidad estructural o descompresión felina, cobertura de los 10 `EquipmentType` y alternativas seguras para las 10 `BodyZone`).
  - Biblioteca Ancestral con búsqueda normalizada sin diacríticos, filtros combinables por origen/patrón/equipamiento/perfil y ficha detallada con alternativas internas.
- **Motor biológico puro y determinista (`src/engine/`)**:
  - Semáforo corporal de 10 zonas (`0=Verde`, `1=Amarillo`, `2=Naranja`, `3=Rojo`) con sustitución y *flushing* en Naranja y bloqueo absoluto en Rojo.
  - Filtrado previo estricto por `UserEquipmentProfile` (`none`, `pullup_bar`, `sled`, `rings`, `rope`, `clubbell`, `odd_object`, `wooden_staff`, `parallettes`, `hill_or_stairs`).
  - Ritmo biológico con separación obligatoria `48–72 h` entre sesiones Nivel 3 (**"La Caza"**), bloque único sin series repetitivas, frescura elástica al inicio (`elastic_freshness`) y estructura obligatoria en 3 fases (`stalking_dns` → `main_event` → `feline_decompression`).
  - Calibración progresiva de duraciones, progresión asimétrica de impactos (`+10–15 %` semanal), soporte de zona horaria IANA determinista, diagnóstico longitudinal y analítica ancestral (calendario `48–72 h`, racha de movilidad/descompresión y mapa de calor de molestias).
- **Cronómetro de Caza en vivo, Test Físico y GPS local (`HuntTimerOverlay`, `FitnessTestModal`, `FitnessTestLiveRunner`)**:
  - Ejecución en vivo fullscreen de alto contraste con encadenamiento fluido dentro de cada fase, parada manual obligatoria al cierre de fase (`phase_review`), recuperación segura tras recarga (`localStorage`), audio Web Audio offline, vibración, Wake Lock y voz local en español activada por defecto.
  - Medición GPS 100 % local vía `navigator.geolocation.watchPosition` para carreras/sprints y Test de Estado Físico con filtro de precisión y respaldo inmediato a cronómetro manual.
- **Selector anatómico doble y Motor de Animación SVG offline (`DualBodyAnatomySvg`, `exerciseAnimation.ts`, `ExerciseVisualGuide.tsx`)**:
  - Selector anatómico Frente + Espaldas (21 regiones independientes con selección individual limpia sin recuadro envolvente de foco).
  - 44 escenas SVG articuladas y direccionales cubriendo los 113 ejercicios sin vídeo ni red, convención cromática opaca (`Der` marfil / `Izq` azul acero / torso grafito / mirada y aparato ámbar), guías visuales de rango de movimiento (ROM) y fichas concisas **"Qué · Cómo · Por qué"** estilo Freeletics.
  - Cabecera única de acciones principales en **Hoy** (`Generar Sesión del Día` + `Test de estado físico`).
- **Control de versiones, CI/CD y Releases en GitHub (`.github/workflows/`)**:
  - `ci.yml`: validación automática en `main`, ramas de trabajo y Pull Requests (`tsc --noEmit`, `typecheck`, `oxlint --deny-warnings`, `vitest run` con 19 suites / 125 tests, builds raíz y `./`, y coherencia de versión).
  - `deploy-pages.yml`: despliegue automático HTTPS a GitHub Pages en `https://marcosbadell-sketch.github.io/origo-raiz/`.
  - `release.yml`: publicación automatizada de GitHub Releases oficiales en tags `vX.Y.Z` con validación estricta frente a `package.json`/`package-lock.json`/`CHANGELOG.md`, paquetes PWA `.zip` y sumas `SHA256SUMS.txt`.

[Sin publicar]: https://github.com/marcosbadell-sketch/origo-raiz/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/marcosbadell-sketch/origo-raiz/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/marcosbadell-sketch/origo-raiz/releases/tag/v1.0.0
