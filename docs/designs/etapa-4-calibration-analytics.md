# Etapa 4 — Calibración Progresiva, Diagnóstico de Estado Físico y Analítica Ancestral

*   **Autor**: Antigravity (ORIGO / RAÍZ)
*   **Estado**: Approved (OQ1–OQ4 cerradas)
*   **Fecha**: 2026-12-09
*   **SSOT**: `PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx` (v1.4), `ARCHITECTURE.md`, `GEMINI.md`, `PROGRESS.md`

---

## Overview

La **Etapa 4** cierra el ciclo biológico de **ORIGO (RAÍZ)** en `origo-app/` convirtiendo los datos reales capturados en las Etapas 2 y 3 (`workoutSessions` con tiempos reales, cumplimiento por bloque, `block_reps`, `pace_drops`, `run_quality`, `rpe`, `post_session_feeling` y `bodyCheckIns`) en inteligencia adaptativa longitudinal, visibilidad histórica completa y soporte visual 100 % offline, preservando sin cambios:

*   `origo-app/src/types/domain.ts` (SSOT de tipos de dominio).
*   `OrigoDatabase` `version(1)` (`bodyCheckIns`, `workoutSessions`, `equipmentProfiles`) y `origo-app/src/db/backup.ts` (`schema_version: 1`).
*   El catálogo congelado de **113 ejercicios** (`origo-app/src/data/catalog/*.ts`).
*   Las reglas inmutables del motor de lesiones (`trafficLight.ts`) y del ritmo biológico de seguridad (`biologicalRhythm.ts`: separación `48–72 h`, semáforo 10 zonas, tope semanal N3 y límite de 6 días activos).
*   La pureza estática y el determinismo absoluto (`nowIso` / `nowMs` inyectados) de todo `origo-app/src/engine/`.

La entrega cubre cinco bloques funcionales articulados:

1.  **Calibración progresiva de duraciones y progresión asimétrica de impactos (`+10–15 %` semanal)** (`src/engine/progressiveCalibration.ts` + integración retrocompatible en `src/engine/workoutGenerator.ts`).
2.  **Retesteo / recalibración a petición del usuario sin borrar historial** (`src/utils/calibrationPreferencesStorage.ts`, marcador opcional retrocompatible `[origo:retest v=1]` en `src/engine/sessionIntensity.ts` y controles en UI).
3.  **Diagnóstico longitudinal de estado físico y alertas tempranas** (`src/engine/physicalDiagnostics.ts`, integrado en `Evolución`, `Hoy` y `HuntClosingView`).
4.  **Analítica ancestral, calendario de ritmos biológicos `48–72 h`, racha de movilidad y mapa de calor de molestias** (`src/engine/ancestralAnalytics.ts`, `src/pages/EvolutionPage.tsx`, `src/components/BiologicalCalendar.tsx`, `src/components/BodyHeatmapSvg.tsx`), con preferencia opcional de zona horaria local.
5.  **Media enriquecida offline (`Exercise.media_asset`)** (`src/data/exerciseMedia.ts` y `src/components/ExerciseVisualGuide.tsx`), con esquemas vectoriales SVG integrados en el bundle (cero red) en `ExerciseDetailModal` y previsualización compacta en `ExerciseCard`.

---

## Goals & Invariants

*   **G1 — Calibración Progresiva Acotada por Criterio y Nivel**: adaptar `planned_duration_sec` usando el historial real desde la línea base activa sin imponer techos arbitrarios en minutos totales de sesión y sin empujar esfuerzos máximos por encima de la frescura tendinosa/neural.
*   **G2 — Progresión Asimétrica de Impactos (`+10–15 %` semanal)**: auditar la carga real de impactos de los últimos 7 días frente a los 7 días previos; desbloquear progresión (`+10–15 %`) solo ante consolidación real sin fatiga ni frenos articulares de tren inferior, y recortar/proteger automáticamente el volumen elástico/pliométrico si el presupuesto semanal se agota o aparecen señales de sobrecarga.
*   **G3 — Retesteo / Recalibración Explícita no Destructiva**: restablecer en 1–2 toques la línea base activa de calibración (`baseline_started_at`, factor de partida acotado y ventana de retesteo de 2 sesiones) manteniendo intactos el 100 % de `workoutSessions` y `bodyCheckIns` en IndexedDB y respetando siempre la seguridad de `48–72 h` del motor biológico.
*   **G4 — Diagnóstico Longitudinal Accionable**: clasificar la trayectoria sobre el historial completo en **Mejorando**, **En buen rango estable** o **Retrocediendo / acumulando fatiga** (más **Base inicial** con `< 2` sesiones activas), emitiendo alertas tempranas explícitas de estancamiento, sobrecarga, caída de calidad en carrera, omisión de descompresión o recurrencia articular, con sugerencia proactiva de recalibración.
*   **G5 — Analítica Ancestral Offline y Zona Horaria Local**: ofrecer calendario de ritmos biológicos (`N0–N3` + ventanas de recuperación `48–72 h` tras *La Caza*), racha de movilidad/descompresión (`stalking_dns` + `feline_decompression`), mapa de calor de molestias recurrentes en las 10 `BodyZone` y preferencia persistida de zona horaria IANA para agrupación diaria coherente.
*   **G6 — Media Vectorial 100 % Offline (`Exercise.media_asset`)**: dar soporte de primera clase al campo `Exercise.media_asset` y cubrir con esquemas vectoriales interactivos (fase inicial ↔ fase activa, vectores de fuerza/respiración y zonas implicadas) todos los ejercicios clave y sin equivalente Freeletics, sin tocar el catálogo congelado ni realizar ninguna petición de red.

## Non-Goals

*   Modificar `domain.ts`, subir `OrigoDatabase` a `version(2)`, alterar `backup.ts` (`schema_version: 1`) o editar el contenido del catálogo congelado de 113 ejercicios.
*   Alterar las reglas del motor de lesiones (`trafficLight.ts`) ni las guardas de seguridad de `biologicalRhythm.ts`.
*   Añadir librerías pesadas de gráficos/Lottie externas, telemetría, peticiones de red o activos de vídeo/imagen remotos.

---

## Decisiones de Diseño Cerradas (`OQ1`–`OQ4`)

1.  **`OQ1` (Cerrada — Techos actuales de `huntTimer.ts`)**: mantener intactos los techos de frescura tendinosa/neural (`elastic_freshness <= 45 s`, `velocity_drop <= 120 s`) y los techos defensivos (`technical_limit <= 150 s`, `breath_flow <= 180 s`) con escalado orgánico `0.70×–1.25×` sin límite global arbitrario en minutos de sesión.
2.  **`OQ2` (Cerrada — 3 modos de Retesteo / Recalibración + marcador `[origo:retest v=1]`)**: ofrecer **Base neutra (`100 %`)**, **Retorno suave (`-15 %`)** y **Ajuste al alza controlado (`+10 %`, solo en `technical_limit` y `breath_flow`, nunca en `elastic_freshness` ni `velocity_drop`)**, activando ventana de retesteo de 2 sesiones con marcador retrocompatible `[origo:retest v=1 preset=<preset>]` en `WorkoutSessionLog.notes`, sin borrar `workoutSessions` ni `bodyCheckIns`.
3.  **`OQ3` (Cerrada — Zona horaria local en Analítica + opcional en `countConsecutiveActiveDays`)**: aplicar la zona horaria IANA preferida (`Automática del dispositivo` por defecto, o IANA explícita / `UTC`) en toda la Analítica Ancestral y como parámetro opcional en `countConsecutiveActiveDays` / `evaluateBiologicalRhythm` (manteniendo respaldo `'UTC'` cuando se omite para determinismo absoluto y compatibilidad 100 % con Etapa 2).
4.  **`OQ4` (Cerrada — 4.ª pestaña `Evolución` + miniatura offline en `ExerciseCard`)**: añadir la pestaña **`Evolución`** (`Hoy · Evolución · Biblioteca · Equipamiento`) más resumen compacto en `Hoy`, y mostrar los esquemas SVG vectoriales offline completos en `ExerciseDetailModal` más una previsualización ligera en `ExerciseCard` para ejercicios sin equivalente Freeletics.

---

## Technical Architecture

### 1. Calibración Progresiva y Progresión Asimétrica (`src/engine/progressiveCalibration.ts`)

Módulo 100 % puro y determinista (`now_iso` inyectado):

*   **Ventana activa**: toma las sesiones válidas (`ms <= nowMs`, `level_executed >= 1`) posteriores a `baseline_started_at` (si existe recalibración activa) y dentro de los últimos `28 días` (hasta `12` sesiones recientes), más los `bodyCheckIns` de los últimos `14 días`.
*   **Clasificación de bloques de impacto (`isHighImpactBlock`)**:
    *   `block.stopping_criterion === 'elastic_freshness'`, o
    *   `exercise.origin === 'ancestral_elastic'`, o
    *   bloque de `main_event` con `involved_zones.knees === 3 || involved_zones.ankles === 3` (p. ej. sprints, zancadas pliométricas, saltos).
*   **Regla asimétrica de impactos (`+10–15 %` semanal)**:
    *   Compara `current_7d_impact_sec` `(nowMs - 7 d, nowMs]` frente a `previous_7d_impact_sec` `(nowMs - 14 d, nowMs - 7 d]`.
    *   **Puerta de consolidación real** (`canProgressImpact`): exige `>= 2` sesiones activas válidas en la ventana, adherencia media en `main_event >= 85 %`, cero salidas `fatigued`/`depleted` en las últimas 2 sesiones, cero `heavy_drop` en `run_quality`, cero frenos Naranja/Rojo en tren inferior (`knees`, `ankles`, `hips`, `lower_back`, `posterior_chain`) en los últimos 7 días y `cumulative_fatigue.score < 45`.
    *   Cuando `previous_7d_impact_sec > 0`:
        *   Consolidado: techo semanal `Math.round(previous_7d_impact_sec * 1.15)` (máx. `+15 %`) y factor progresivo `+10 %` a `+15 %` acotado.
        *   Mantenimiento: techo semanal `Math.round(previous_7d_impact_sec * 1.05)` (`1.0×`).
        *   Sobrecarga / freno articular: techo semanal `Math.round(previous_7d_impact_sec * 0.90)` (descarga `-10 %` a `-15 %`).
    *   Si el presupuesto semanal restante `remaining_weekly_impact_budget_sec` es inferior a la duración base del bloque elástico/impacto de la sesión actual, recorta el bloque a dicho presupuesto (mínimo `15 s`) o informa del recorte por protección tendinosa en `adaptations_summary`.
*   **Multiplicadores acotados por criterio de parada** (con atenuación automática por inactividad `> 14 d` → hacia `1.0`, `> 21 d` → `0.90`):
    *   `elastic_freshness`: `[0.70, 1.15]`, nunca por encima de `45 s` (frescura tendinosa estricta).
    *   `velocity_drop`: `[0.70, 1.15]`, nunca por encima de `120 s` (y sprints cortos `default_duration_sec <= 45` acotados a `<= 60 s`).
    *   `technical_limit`: `[0.70, 1.25]` (acotado al techo acordado en `OQ1`).
    *   `breath_flow`: `[0.75, 1.25]` (acotado al techo acordado en `OQ1`).
*   **Integración en `workoutGenerator.ts`**:
    *   `SessionGenerationInput` acepta campos opcionales `recent_check_ins?: readonly BodyCheckIn[]` y `calibration_baseline?: CalibrationBaselineConfig | null`.
    *   La calibración se aplica sobre la duración base calculada por `computeAdjustedDurationSec` (preservando siempre el `-15 %` de Amarillo y dejando intacto el `+60 s` de movilidad extra Amarillo en Nivel 3).
    *   Con `< 2` sesiones activas y sin `manual_factor != 1`, los multiplicadores son `1.0` exactos → **100 % retrocompatible** con los tests de Etapa 2.

### 2. Persistencia Auxiliar y Retesteo (`src/utils/calibrationPreferencesStorage.ts` + `src/engine/sessionIntensity.ts`)

*   Clave `localStorage`: `'origo:etapa4-prefs:v1'` (`<= 16 KB` UTF-8, rechazo recursivo de `__proto__`/`constructor`/`prototype`, validación ISO 8601 y `Intl.DateTimeFormat`, degradación silenciosa a memoria si `localStorage` no está disponible).
*   Estructura `OrigoEtapa4PreferencesV1`:
    *   `schema_version: 1`
    *   `analytics_timezone: string | null` (`null` = automática del dispositivo)
    *   `calibration_baseline`: `{ baseline_started_at: string | null, preset: 'neutral' | 'gentle_return' | 'controlled_step_up', manual_factor: number, retest_remaining_sessions: number, reason: string | null }`
    *   `recalibration_log`: últimas 5 recalibraciones (`{ at_iso, preset, reason }`) para trazabilidad visual en `Evolución`.
*   Marcador opcional retrocompatible `[origo:retest v=1 preset=<preset>]` en `WorkoutSessionLog.notes` (parseado por `parseSessionRetestMarker` y limpiado por `parseSessionIntensityNotes` para mantener `user_notes` y `backup.ts` v1 intactos). Al importar respaldo en modo `'replace'`, se resetea `calibration_baseline` de forma limpia para no aplicar una línea base de otro historial.

### 3. Diagnóstico Longitudinal (`src/engine/physicalDiagnostics.ts`)

Módulo 100 % puro que cruza el historial completo de `workoutSessions` y `bodyCheckIns`:

*   **Veredictos (`LongitudinalStatus`)**: `'insufficient_data' | 'improving' | 'steady' | 'declining_or_fatigued'`.
*   **Dimensiones evaluadas** (ventana reciente `últimas 4 sesiones activas` vs. ventana previa comparable `4–6 sesiones anteriores`, priorizando mismo nivel con respaldo global):
    1.  Adherencia temporal real vs. planificada en `main_event`.
    2.  Evolución de repeticiones en ejercicios comunes (`block_reps`) y total comparable (`main_event_reps`).
    3.  Cortes de ritmo (`pace_drops`) y calidad en carrera (`run_quality`).
    4.  Eficiencia de esfuerzo (tendencia de RPE medio cruzada con rendimiento).
    5.  Reserva vital (`post_session_feeling`) y cumplimiento de Descompresión Felina.
*   **Alertas tempranas (`DiagnosticWarning[]`)**: `overload_fatigue`, `rpe_drift`, `stagnation`, `run_quality_drop`, `decompression_gap`, `joint_recurrence`, `impact_cap_reached`, `recalibration_suggested` (cada una con severidad `info | caution | alert`, título, explicación breve y acción recomendada).

### 4. Analítica Ancestral (`src/engine/ancestralAnalytics.ts`)

Módulo 100 % puro con soporte explícito de `timeZone`:

*   `isValidIanaTimeZone(tz)` y `toCalendarDayInTimeZone(iso, timeZone)` (usa `Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })` con respaldo `'UTC'`).
*   `buildBiologicalRhythmCalendar(...)`:
    *   Cuadrícula de `28` / `56` días (o mes) en días locales con el nivel máximo ejecutado, lista de sesiones del día y check-in asociado.
    *   **Ventanas `48–72 h` de *La Caza***: proyecta visualmente sobre los días posteriores a cada sesión Nivel 3 las bandas `< 48 h` (bloqueo obligatorio) y `48–72 h` (margen tendinoso) y calcula el % de cumplimiento histórico entre sesiones Nivel 3 consecutivas.
    *   Distribución de equilibrio ancestral (`N3 León`, `N2 Tribu`, `N1 Bebé`, `N0 Hibernación`).
*   `computeMobilityDecompressionStreak(...)`:
    *   Evalúa sesiones activas donde `completed_decompression === true` y todos los bloques de `stalking_dns` se completaron (`completed !== false`, al menos 1 bloque).
    *   Las sesiones `Nivel 0 (Hibernación)` se tratan como descanso biológico válido y **no rompen** la racha.
    *   Devuelve `current_session_streak`, `best_session_streak`, `active_days_last_28d`, `compliance_pct_last_28d` y estado de la última sesión.
*   `buildDiscomfortHeatmap(...)`:
    *   Agrega `bodyCheckIns` en ventana configurable (`14 | 30 | 90 | 'all'` días) para las 10 `BodyZone`.
    *   Calcula conteos `Verde/Amarillo/Naranja/Rojo`, índice de calor normalizado `0..4`, % de check-ins con molestia (`>= 1`), alertas serias (`>= 2`), tendencia reciente (`rising | stable | improving`) y lista de zonas prioritarias.

### 5. Media Enriquecida Offline (`src/data/exerciseMedia.ts` + `src/components/ExerciseVisualGuide.tsx`)

*   Sin editar ninguno de los 113 ejercicios de `src/data/catalog/*.ts`.
*   `resolveExerciseVisualSpec(exercise)`:
    1.  Si `exercise.media_asset` está definido y coincide con una clave vectorial local válida (p. ej. `'svg:adumu-spring'`), la resuelve directamente (bloqueando explícitamente cualquier URL remota `http(s):` o `data:`).
    2.  Si no, consulta el mapa curado `EXERCISE_VISUAL_OVERRIDES` (24+ escenas vectoriales dedicadas para los ejercicios clave y sin equivalente Freeletics: DNS, Masái/Pogos, Primal Original, Contrología, Descompresión Felina y Equipamiento Ancestral).
    3.  Como respaldo garantizado, resuelve por combinación `(origin, primary_pattern, required_equipment)` para asegurar cobertura visual offline del 100 % de ejercicios sin `freeletics_term`.
*   `ExerciseVisualGuide.tsx`: SVG vectorial puro de alto contraste con conmutador interactivo **Fase 1 (Inicio) ↔ Fase 2 (Acción / Extensión)** (y reproducción opcional respetando `prefers-reduced-motion`), flechas de vector mecánico, guía respiratoria/espinal y resaltado de zonas activas.

---

## Plan por Hitos Secuenciales

*   **Hito 1 — Calibración Progresiva Pura + Preferencias Persistidas + Integración en `workoutGenerator.ts`**:
    *   Archivos: `src/engine/sessionIntensity.ts`, `src/engine/progressiveCalibration.ts`, `src/engine/workoutGenerator.ts`, `src/utils/calibrationPreferencesStorage.ts`, tests `progressiveCalibration.test.ts` y `calibrationPreferencesStorage.test.ts`.
    *   Checkpoint: `tsc --noEmit`, `typecheck`, `lint --deny-warnings`, `vitest run` (incluyendo pureza estática sobre todos los módulos de `src/engine/`).
*   **Hito 2 — Diagnóstico Longitudinal, Analítica Ancestral y Lectura Histórica Completa**:
    *   Archivos: `src/engine/physicalDiagnostics.ts`, `src/engine/ancestralAnalytics.ts`, `src/db/database.ts` (`listAllBodyCheckIns`, `listAllWorkoutSessions`, soporte opcional `retest_session`), tests `ancestralAnalytics.test.ts` y ampliación de `database.test.ts`.
    *   Checkpoint: `tsc --noEmit`, `typecheck`, `lint --deny-warnings`, `vitest run`.
*   **Hito 3 — Media Enriquecida Offline (`Exercise.media_asset`, Registro SVG y `ExerciseVisualGuide`)**:
    *   Archivos: `src/data/exerciseMedia.ts`, `src/data/exerciseMedia.test.ts`, `src/components/ExerciseVisualGuide.tsx`, integración en `ExerciseDetailModal.tsx` y `ExerciseCard.tsx`.
    *   Checkpoint: `tsc --noEmit`, `typecheck`, `lint --deny-warnings`, `vitest run`.
*   **Hito 4 — UI de Analítica Ancestral, Retesteo y Conexión Longitudinal**:
    *   Archivos: `src/components/BodyHeatmapSvg.tsx`, `src/components/BiologicalCalendar.tsx`, `src/components/CalibrationControlPanel.tsx`, `src/pages/EvolutionPage.tsx`, integración en `App.tsx`, `TodaySessionPage.tsx`, `SessionPlanView.tsx`, `HuntClosingView.tsx` y `EquipmentBackupPage.tsx`.
    *   Checkpoint: `tsc --noEmit`, `typecheck`, `lint --deny-warnings`, `vitest run`, `npm run build`.
*   **Hito 5 — Cierre, Regresión PWA Offline y Documentación**:
    *   Auditoría de invariantes (cero llamadas de red, `domain.ts`/`backup.ts`/Dexie `v1`/113 ejercicios intactos), verificación completa de build PWA y actualización de `origo-app/src/README.md`, `PROGRESS.md` y estado `Approved` de este diseño.
