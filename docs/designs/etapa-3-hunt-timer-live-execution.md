# Etapa 3 — Cronómetro de Caza (Ejecución Guiada en Vivo Offline)

*   **Autor**: Raíz
*   **Estado**: Approved
*   **Fecha**: 2026-12-07

--------------------------------------------------------------------------------

## Overview

La Etapa 3 construye el **Cronómetro de Caza** de **ORIGO (RAÍZ)** dentro de `origo-app/`, convirtiendo el `GeneratedSessionPlan` determinista de la Etapa 2 en una sesión guiada paso a paso, 100 % **Local-First** y **Offline-First**, operable en exteriores bajo luz solar directa y con manos sudadas sin modificar `origo-app/src/types/domain.ts`, la base de datos Dexie v1 (`OrigoDatabase version(1)`) ni el formato de copia de seguridad JSON (`schema_version: 1`).

Esta entrega comprende cuatro piezas acopladas sobre la arquitectura existente:

1.  **Motor puro del cronómetro y codec retrocompatible de repeticiones (`origo-app/src/engine/`)**:
    *   Máquina de estados determinista (`huntTimer.ts`) sin React, DOM, Dexie ni reloj interno (`nowMs` inyectado) que gobierna las 3 fases obligatorias (`stalking_dns` → `main_event` → `feline_decompression`), el ritmo híbrido (`8 s` de preparación con cuenta atrás `5, 4, 3, 2, 1 → Go` y auto-avance en Fases 1 y 3; espera `'ready'` → cuenta atrás `5, 4, 3, 2, 1 → Go` y techo congelado en `00:00` en `main_event`; últimos `5 s` cerrando con `Siguiente` o `Finalizado`), cortes anticipados, saltos de bloque y salida anticipada contextual.
    *   Extensión 100 % retrocompatible de `sessionIntensity.ts` para clasificar ejercicios por repeticiones (`isRepBasedExercise`) y persistir repeticiones opcionales por ejercicio en `WorkoutSessionLog.notes`.
2.  **Capa sensorial offline y resiliencia móvil (`origo-app/src/utils/`)**:
    *   Avisos sonoros sintetizados con Web Audio API sin activos externos (desbloqueo síncrono y resistencia a React 19 `<StrictMode>`), vibración táctil (`navigator.vibrate`), síntesis de voz local estrictamente offline (`window.speechSynthesis` exigiendo `voice.localService === true`, opt-in), pantalla activa (`Wake Lock API`) e instantánea de recuperación en `localStorage` (`origo:live-session:v1`, TTL `4 h`).
3.  **Interfaz "Entreno al Aire Libre" (`origo-app/src/components/`, `origo-app/src/pages/`, `origo-app/src/App.tsx`)**:
    *   Capa fullscreen de alto contraste (`z-40`, aislamiento `inert` completo), numerales de gran tamaño, destellos `5..1` / `"¡GO!"` / `"SIGUIENTE"` / `"FINALIZADO"`, criterio de parada visible, **"Ver pasos"** (`ExerciseDetailModal` en `z-50`) y **"Referencia Freeletics"** con pausa automática.
    *   Autoguardado automático en IndexedDB al concluir la Fase 3 (`post_session_feeling: 'steady'` con `id` fijo) y pantalla de cierre editable (`HuntClosingView`) mediante upsert idempotente por `id` con repeticiones opcionales por ejercicio elegible, total acumulado, `session_rpe`, `post_session_feeling` y notas.
4.  **Suite determinista en Vitest**:
    *   Cobertura de la máquina de estados pura, el clasificador y codec de repeticiones, la prueba estática de pureza de `origo-app/src/engine/`, el adaptador sensorial offline (`origo-app/src/utils/outdoorFeedback.ts`), la instantánea de recuperación en `localStorage` y las transacciones reales de autoguardado + upsert en Dexie (`fake-indexeddb`).

## The Problem

Al cerrar la Etapa 2, **ORIGO (RAÍZ)** genera planes biológicamente adaptados de 3 fases y calcula el ritmo de 48–72 h, pero el usuario todavía no puede ejecutar la sesión en vivo dentro de la aplicación. Existen cinco carencias concretas que impiden completar un entrenamiento real al aire libre en modo avión:

1.  **Ausencia de ejecución guiada al aire libre con señalización clara de inicio y cierre**: el usuario debe leer la lista de tarjetas de `SessionPlanView` y alternar con un temporizador externo, sin cuenta atrás de `5, 4, 3, 2, 1 → Go` para colocarse en barra/anillas/suelo ni cuenta atrás final de `5 s` que anticipe `Siguiente` o `Finalizado` sin mirar la pantalla, perdiendo visibilidad inmediata del criterio de parada (`velocity_drop`, `elastic_freshness`, `technical_limit`, `breath_flow`) y de las sustituciones por semáforo.
2.  **Fricción opuesta entre fases de suelo y el Evento Principal**: en `stalking_dns` y `feline_decompression` el usuario entrena en el suelo y necesita continuidad sin tocar el teléfono tras cada ejercicio; en `main_event` (especialmente en Nivel 3 (*La Caza*)), un reloj que avance solo al llegar a `00:00` o sin espera manual previa empezaría a descontar tiempo mientras el usuario camina hacia una barra, trineo o cuesta o recupera el control postural, empujando prisa contraria a *"Estimular, No Aniquilar"*.
3.  **Riesgo de olvido del registro, tiempos reales no medidos y repeticiones sin desglose por ejercicio**: aunque `computeCumulativeFatigue` (`origo-app/src/engine/biologicalRhythm.ts`) ya soporta `block.actual_duration_sec ?? block.planned_duration_sec` en `main_event`, la interfaz manual de la Etapa 2 (`TodaySessionPage`) deja `actual_duration_sec` sin poblar (`undefined`), por lo que todas las sesiones creadas desde la app caen al respaldo `planned_duration_sec`. Además, solo permite un total global de repeticiones sin distinguir ejercicios por repeticiones frente a estiramientos o bloques puramente temporales/isométricos, y si el usuario termina la Fase 3 en el parque sin pulsar **"Registrar sesión completada"**, la sesión no se graba y el freno obligatorio de 48–72 h queda desactivado.
4.  **Vulnerabilidad ante bloqueos de pantalla, llamadas y recargas móviles**: un temporizador basado en incrementar ticks de `setInterval` sufre deriva o se detiene cuando la pantalla se apaga. Además, abrir la referencia externa de Freeletics (YouTube) o recibir una llamada puede provocar que iOS o Android recarguen la PWA instalada, borrando una sesión en curso guardada solo en memoria.
5.  **Peligro de sesiones parciales mal registradas**: abandonar en la Fase 1 y guardar eso como Nivel 3 bloquearía innecesariamente Nivel 3 (*La Caza*) durante 48–72 h; por el contrario, completar el Evento Principal y salir antes de la Fase 3 sin opción de guardado parcial ocultaría una carga real al motor de ritmo biológico y omitiría la penalización por descompresión incompleta (`completed_decompression: false`).

La solución de la Etapa 3 cierra estas cinco brechas separando la lógica temporal y el codec de repeticiones puros en `origo-app/src/engine/`, aislando audio/voz local/vibración/Wake Lock/almacenamiento temporal en `origo-app/src/utils/` y montando una capa de ejecución a pantalla completa sobre los contratos y helpers ya verificados de las Etapas 1 y 2.

## Goals

*   **G1 — Máquina de Estados Pura y Codec Retrocompatible (`origo-app/src/engine/`)**: modelar el ciclo de vida del Cronómetro de Caza (`huntTimer.ts`) y la clasificación/codificación de repeticiones por ejercicio (`sessionIntensity.ts`) mediante funciones puras que reciban `nowMs` explícitamente, sin dependencias de React, DOM, Dexie, `origo-app/src/db/`, `Date.now()`, `new Date()`, `Math.random()`, `window.` ni `document.`, pasando sin excepciones la prueba estática de pureza de `origo-app/src/engine/workoutGenerator.test.ts` y todos los tests existentes de Etapa 2.
*   **G2 — Ritmo Híbrido con Cuenta Atrás `5..1 → Go / Siguiente / Finalizado` (`OQ2`, `OQ2b`, `OQ3a`, `OQ7`)**:
    *   En **`stalking_dns`** y **`feline_decompression`**: preparación automática de `8 s` (saltable con **"Empezar ya"**) cuyos últimos `5 s` emiten `5, 4, 3, 2, 1 → Go`, y durante los últimos `5 s` del bloque activo emiten `5, 4, 3, 2, 1` seguidos de **`Siguiente`** (si continúa otro bloque, con auto-avance) o **`Finalizado`** (si concluye el último bloque de la sesión).
    *   En **`main_event`**: entrada en `'ready'` (espera manual ilimitada para cambiar de estación o respirar); al pulsar **"Empezar bloque (5 s)"** inicia la cuenta atrás de `5 s` (`5, 4, 3, 2, 1 → Go`, saltable con **"Empezar ya"**); durante los últimos `5 s` del bloque emite `5, 4, 3, 2, 1` y al llegar a `00:00` emite **`Finalizado`**, entrando en `'ceiling_reached'`, congelando estrictamente `actual_duration_sec = planned_duration_sec` sin tiempo extra (`OQ2b`) y esperando toque manual **"Siguiente / Terminar bloque"**.
    *   En **las 3 fases**: botón principal sobredimensionado **"Siguiente / Terminar bloque"** disponible durante todo bloque en curso para corte anticipado por calidad (`velocity_drop`, `elastic_freshness`, `technical_limit`) registrando el `actual_duration_sec` real.
*   **G3 — Saltos de Bloque y Salida Anticipada Contextual (`OQ3b`)**: ofrecer control secundario **"Saltar bloque"** (`completed: false`, `actual_duration_sec: 0`) y diálogo de salida anticipada (botón **"Salir"** en cabecera, pausando primero el reloj activo) que, conservando siempre todos los bloques del plan en `WorkoutSessionLog.blocks`, permita **"Guardar sesión parcial"** (marcando pendientes como `completed: false`, `actual_duration_sec: 0` y `completed_decompression: false`) únicamente cuando se haya completado al menos un bloque de `main_event`, y solo **"Descartar sin guardar"** / **"Volver al cronómetro"** en caso contrario.
*   **G4 — Autoguardado Automático en Fase 3 + Cierre Editable con Repeticiones por Ejercicio (`OQ1`, `OQ5`, `OQ6`)**:
    *   Al concluir el último bloque de `feline_decompression` (siendo válida `shouldAutoSaveOnCompletion`), persistir automáticamente en IndexedDB vía `saveWorkoutSessionLog` usando un `id` fijo para esa ejecución, `blocks` con `actual_duration_sec` y `completed` reales, `completed_decompression` calculado sobre todos los bloques de Fase 3 y `post_session_feeling: 'steady'` (modificador neutro `0` en `biologicalRhythm.ts`), limpiando inmediatamente `localStorage` al confirmarse `{ ok: true }`.
    *   Mostrar inmediatamente la pantalla de cierre editable (`HuntClosingView`) manteniendo cero controles numéricos durante la ejecución en vivo (`OQ5`, `OQ6`): ofrecer entradas opcionales de repeticiones (`1..500`) únicamente para los bloques completados de `main_event` donde `isRepBasedExercise(exercise) === true` (nunca en estiramientos, movilidad ni bloques temporales/isométricos), derivar `main_event_reps` automáticamente solo cuando se cubran todos los bloques completados de `main_event` o cuando la suma parcial/mixta alcance `REP_THRESHOLDS_BY_LEVEL[level].high` (emitiendo `main_event_reps: null` por debajo de ese umbral para preservar `[origo:block_reps]` sin activar el descuento `-6` de `biologicalRhythm.ts`, y manteniendo entrada manual global compatible con Etapa 2 cuando no exista desglose), junto a `post_session_feeling`, `session_rpe` global (`1–10`) y `notes`, persistiendo todo en `WorkoutSessionLog.notes` vía upsert idempotente por `id` sin modificar `domain.ts`, Dexie `version(1)` ni `backup.ts` (`schema_version: 1`).
*   **G5 — Ergonomía "Entreno al Aire Libre", Avisos Sensoriales Offline y Consulta Rápida**:
    *   Capa de ejecución a pantalla completa (`z-40`) de alto contraste (bloqueando foco en `<header>` y en el contenido de `TodaySessionPage` con `inert`) con numerales de gran tamaño, destellos visuales claros (`"5".."1"`, `"¡GO!"`, `"SIGUIENTE"`, `"FINALIZADO"`), indicador de fase y bloque actual, criterio de parada visible, aviso de sustitución/adaptación y botón táctil sobredimensionado.
    *   Avisos sonoros sintetizados con Web Audio API (desbloqueo síncrono y cero peticiones de red), vibración (`navigator.vibrate`, degradación silenciosa), voz local estrictamente offline (`window.speechSynthesis` exigiendo `voice.localService === true`, activable mediante conmutador **"Voz"** con degradación silenciosa a Web Audio), conmutadores rápidos de **Sonido**, **Voz** y **Vibración**, y gestión segura de `Wake Lock API` con readquisición tras `visibilitychange`.
    *   Botón **"Ver pasos"** en 1 toque reutilizando `ExerciseDetailModal` (`z-50`) y acceso directo **"Referencia Freeletics"** (con copia offline y respaldo manual), pausando automáticamente el cronómetro activo mientras se consulta.
*   **G6 — Resiliencia ante Recarga o Suspensión Móvil (`OQ4`)**: persistir una instantánea versionada en `localStorage` (`origo:live-session:v1`, TTL de `4 h`) al iniciar la sesión, en transiciones discretas y al pasar a segundo plano (`hidden`/`pagehide`), validándola defensivamente al abrir `Hoy`, ofreciendo **"Retomar sesión en curso"** (en pausa segura conservando el tiempo ya transcurrido) o **"Descartar"**, invalidándola antes de recargar perfiles al importar respaldos en modo `'replace'`, y degradando limpiamente a memoria si `localStorage` no está disponible o falla.
*   **G7 — Compatibilidad Intacta con Etapa 2 y Nivel 0 (*Hibernación*)**: mantener Nivel 0 excluido del cronómetro de carga (`blocks: []`), impedir arrancar el cronómetro sobre planes obsoletos (`isStale === true`) o durante un guardado en curso (`isSaving === true`), preservar el formulario manual de `SessionPlanView` mientras el plan no haya sido guardado y aislar la sesión en ejecución frente a recargas de `historyRevision`.
*   **G8 — Cierre Verificable de Etapa 3**: respaldar la máquina de estados, el codec de repeticiones por ejercicio, el adaptador sensorial offline, el almacenamiento temporal y la persistencia integrada en Vitest; pasar sin errores ni advertencias `cd origo-app && npx tsc --noEmit`, `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build`; y actualizar `origo-app/src/README.md` y `PROGRESS.md`.

## Non-Goals

*   **Analítica histórica, calendario de ritmos biológicos, mapa de calor de molestias recurrentes y racha de movilidad**: reservados para la Etapa 4.
*   **Progresión asimétrica longitudinal de impactos (+10–15 % semanal sobre historial en `workoutGenerator.ts`)**: reservada para la Etapa 4; la Etapa 3 se limita a capturar y persistir `actual_duration_sec`, `completed` y repeticiones reales sin alterar las reglas de generación ni el motor de lesiones de la Etapa 2.
*   **Clips de vídeo y animaciones vectoriales (`Exercise.media_asset`)**: reservados para la Etapa 4.
*   **Cambios al esquema base, catálogo congelado o motor de lesiones**: no se modifican `origo-app/src/types/domain.ts`, `OrigoDatabase` (`version(1)`), `origo-app/src/db/backup.ts` (`schema_version: 1`), el catálogo de 113 ejercicios ni las reglas de `biologicalRhythm.ts`, `trafficLight.ts` o `workoutGenerator.ts`.
*   **Controles de RPE o campos numéricos de repeticiones durante la ejecución en vivo**: descartados por `OQ5` y `OQ6` para mantener la pantalla despejada al aire libre.
*   **Archivos de audio remotos, TTS en la nube (`localService === false`), notificaciones push en segundo plano o backend externo**: prohibidos por la arquitectura 100 % local-first y offline-first.

## Open Questions

Sin preguntas abiertas pendientes. Las nueve decisiones arquitectónicas de la Etapa 3 han quedado cerradas:

*   **OQ1 (Cerrada — Autoguardado inmediato + cierre editable)**: al concluir el último bloque de `feline_decompression` (con trabajo válido), el cronómetro ejecuta automáticamente `saveWorkoutSessionLog` con un `id` fijo para esa ejecución, todos los `blocks` medidos y `post_session_feeling: 'steady'` (impacto neutro `0` en fatiga), limpiando `localStorage` tras confirmar `{ ok: true }` y abriendo inmediatamente la pantalla de cierre editable donde confirmar ajustes actualiza ese mismo registro mediante upsert idempotente por `id`.
*   **OQ2 (Cerrada — Avance híbrido por fase al llegar a `00:00`)**: auto-avance automático tras aviso en `stalking_dns` y `feline_decompression`, y espera de confirmación manual en `main_event` (con corte anticipado manual siempre disponible en las 3 fases).
*   **OQ2b (Cerrada — Techo congelado sin tiempo extra en `main_event`)**: al alcanzar `00:00` en `main_event`, el cronómetro entra en `'ceiling_reached'` y congela estrictamente `actual_duration_sec = planned_duration_sec` sin tiempo extra mientras espera confirmación manual para avanzar.
*   **OQ3a (Cerrada — Preparación de `8 s` en Fases 1 y 3 y espera manual en `main_event`)**: preparación automática de `8 s` (saltable con **"Empezar ya"**) antes de cada bloque de `stalking_dns` y `feline_decompression`, y espera manual `'ready'` antes de cada bloque de `main_event` desde la que **"Empezar bloque (5 s)"** inicia la cuenta atrás de arranque de `5 s` (con alternativa secundaria **"Empezar ya"**).
*   **OQ3b (Cerrada — Salto de bloque y salida anticipada contextual)**: control secundario **"Saltar bloque"** (`completed: false`, `actual_duration_sec: 0`) y salida anticipada contextual (botón **"Salir"**, pausando primero el reloj activo) que conserva siempre todos los bloques del plan: si ya se completó `>= 1` bloque de `main_event`, ofrece **"Guardar sesión parcial"** (`completed_decompression: false`, pendientes en `completed: false, actual_duration_sec: 0`) o **"Descartar sin guardar"**; si hay `0` bloques de `main_event` completados, solo ofrece **"Descartar sin guardar"** o **"Volver al cronómetro"**.
*   **OQ4 (Cerrada — Instantánea versionada en `localStorage` con TTL `4 h`)**: instantánea de recuperación versionada en `localStorage` (`origo:live-session:v1`) con TTL de `4 h`, escrita al iniciar, en transiciones discretas y al pasar a segundo plano (`hidden`/`pagehide`), restaurada en pausa segura al reabrir `Hoy`, limpiada al persistir en Dexie o entrar en `'skipped_empty'`, invalidada antes de recargar perfiles tras `importDatabaseBackup` en modo `'replace'`, y con degradación silenciosa a memoria si falla `localStorage`.
*   **OQ5 (Cerrada — RPE global exclusivo en cierre)**: cero controles de RPE durante la ejecución en vivo; captura opcional de `session_rpe` global (`1–10`), `post_session_feeling` y `notes` exclusivamente en la pantalla de cierre editable de `OQ1`.
*   **OQ6 (Cerrada — Extensión retrocompatible de `sessionIntensity.ts` para repeticiones por ejercicio)**: levantamiento acotado del congelamiento de `origo-app/src/engine/sessionIntensity.ts` para añadir clasificación pura de ejercicios por repeticiones (`isRepBasedExercise`, excluyendo movilidad/estiramientos y los 21 ejercicios temporales/isométricos del catálogo) y codec lineal `O(n)` retrocompatible `[origo:block_reps v=1 ...]` en `WorkoutSessionLog.notes` (sin cambiar `domain.ts`, Dexie `version(1)`, `backup.ts` `schema_version: 1` ni el valor de retorno de `parseSessionIntensityNotes`); las repeticiones por ejercicio se capturan opcionalmente solo en `HuntClosingView` y alimentan `main_event_reps` (`[origo:intensity v=1 reps=<TOTAL>]`) únicamente cuando cubren todos los bloques completados de `main_event` o cuando la suma alcanza `REP_THRESHOLDS_BY_LEVEL[level].high`, emitiendo `main_event_reps: null` en sesiones mixtas o registros parciales por debajo de ese umbral para evitar el descuento `-6` en `biologicalRhythm.ts`.
*   **OQ7 (Cerrada — Cuenta atrás explícita `5..1 → Go / Siguiente / Finalizado`)**: cuenta atrás de `5, 4, 3, 2, 1 → Go` al arrancar (`8 s` de preparación en Fases 1 y 3 emitiendo `5..1 → Go` en sus últimos `5 s`; `5 s` en `main_event` tras pulsar **"Empezar bloque (5 s)"**) y cuenta atrás de cierre de `5, 4, 3, 2, 1` en los últimos `5 s` de todo bloque seguida de **`Siguiente`** (auto-avance a otro bloque) o **`Finalizado`** (techo `00:00` en `main_event` o último bloque de Fase 3), entregados con etiqueta visual grande, tonos Web Audio diferenciados, vibración y voz local estrictamente offline (`window.speechSynthesis` con `voice.localService === true`, activable en el conmutador **"Voz"**).

## Critical User Journeys (CUJs)

### CUJ 1: Sesión completa de Nivel 3 (*La Caza*) al aire libre con cuenta atrás `5..1`, autoguardado y repeticiones por ejercicio (`OQ1`, `OQ2`, `OQ2b`, `OQ3a`, `OQ5`, `OQ6`, `OQ7`)

*   **Dado**: el usuario ha generado un plan vigente (`isStale === false`) de Nivel 3 (*La Caza*) con 3 fases (`stalking_dns`, `main_event` con un bloque elástico por saltos —p. ej. Salto Masái— y dos bloques por repeticiones, y `feline_decompression`) en modo avión, y pulsa **"Iniciar Cronómetro de Caza"** desde `SessionPlanView`.
*   **Cuando**:
    1.  El audio Web Audio se desbloquea síncronamente al pulsar iniciar (y el usuario puede activar **"Voz"** si su dispositivo dispone de voz española local); en `stalking_dns`, cada preparación de `8 s` cuenta los últimos `5, 4, 3, 2, 1 → Go`, y los últimos `5 s` de cada bloque cuentan `5, 4, 3, 2, 1 → Siguiente` con auto-avance manos libres.
    2.  Al entrar en `main_event`, el cronómetro espera en `'ready'`; el usuario se prepara, pulsa **"Empezar bloque (5 s)"** recibiendo `5, 4, 3, 2, 1 → Go` mientras agarra la barra o adopta postura, corta el bloque elástico a los `22 s` pulsando **"Siguiente / Terminar bloque"** al notar pesadez (`elastic_freshness`), y en un bloque posterior recibe `5, 4, 3, 2, 1 → Finalizado` al llegar a `00:00`, donde el reloj congela `actual_duration_sec = planned_duration_sec` esperando su toque manual.
    3.  Recorre `feline_decompression` con preparaciones de `8 s` (`5..1 → Go`) y al concluir el último bloque recibe `5, 4, 3, 2, 1 → Finalizado`.
    4.  En `HuntClosingView`, cambia `post_session_feeling` de `'steady'` a `'vital_elastic'`, añade `session_rpe: 7`, introduce `20` repeticiones en Salto Masái, `14` en dominadas y `28` en sentadillas (sin que se le pidan repeticiones para estiramientos ni bloques isométricos), comprueba que el total acumulado `main_event_reps` refleja automáticamente `62` al quedar cubiertos todos los bloques completados de `main_event` y pulsa **"Guardar ajustes"**.
*   **Entonces**: al terminar el último bloque de Fase 3 la sesión queda persistida automáticamente en `workoutSessions` con `id` fijo, `actual_duration_sec` reales (p. ej. `22` en el bloque cortado) y `completed_decompression: true`, y `localStorage` se limpia de inmediato; al confirmar ajustes se actualiza ese mismo registro sin duplicados guardando ambos marcadores retrocompatibles en `notes`, el historial reciente muestra las notas limpias sin marcadores crudos más el desglose/total de repeticiones (`62 rep.`), el freno de 48–72 h queda activo y la copia de seguridad JSON v1 pasa validación estricta.

### CUJ 2: Consulta de "Ver pasos", referencia Freeletics y recuperación tras recarga móvil (`OQ4`)

*   **Dado**: el usuario está ejecutando un bloque activo de `main_event` en un teléfono móvil con la PWA instalada.
*   **Cuando**: pulsa **"Ver pasos"** para revisar la técnica en `ExerciseDetailModal` (o pulsa directamente el enlace **"Referencia Freeletics"** en el bloque activo), sale hacia YouTube y el sistema operativo recarga la PWA; el usuario regresa a la app 5 minutos después (dentro del TTL de `4 h`).
*   **Entonces**: al abrir **"Ver pasos"** o pulsar el enlace **"Referencia Freeletics"** el reloj se pausó automáticamente consolidando los segundos ya entrenados y guardando la instantánea en `localStorage`; al recargarse la PWA y terminar la carga del historial, `TodaySessionPage` detecta la instantánea vigente (`origo:live-session:v1`) y ofrece **"Retomar sesión en curso"** (desbloqueando audio al pulsar y reabriendo en pausa segura con el botón destacado **"Reanudar"** y todos los bloques previos intactos) o **"Descartar"** (limpiando `localStorage`), permitiendo completar y guardar la sesión sin perder el trabajo ya realizado.

### CUJ 3: Salto de bloque y salida anticipada contextual (`OQ3b`)

*   **Dado**: el usuario ha iniciado una sesión de Nivel 3 (*La Caza*) en el Cronómetro de Caza.
*   **Cuando**:
    *   *Caso A*: el usuario pulsa **"Salir"** durante `stalking_dns` (pausando automáticamente el reloj, sin ningún bloque de `main_event` completado).
    *   *Caso B*: el usuario completa dos bloques de `main_event`, salta un tercero con **"Saltar bloque"** (`completed: false, actual_duration_sec: 0`) y pulsa **"Salir"** al entrar en `feline_decompression`, eligiendo **"Guardar sesión parcial"**.
*   **Entonces**:
    *   En el *Caso A*, el diálogo únicamente permite **"Volver al cronómetro"** o **"Descartar sin guardar"** (sin escribir en IndexedDB), impidiendo que un abandono durante el calentamiento active falsamente el bloqueo de 48–72 h.
    *   En el *Caso B*, se persisten todos los bloques del plan original (los completados con su `actual_duration_sec` real y `completed: true`, el saltado y los de Fase 3 pendientes con `completed: false, actual_duration_sec: 0`) con `completed_decompression: false`, limpiando `localStorage` al confirmarse `{ ok: true }` y pasando a la pantalla de cierre editable (`OQ1`, ofreciendo repeticiones opcionales únicamente para los bloques de `main_event` completados que sean por repeticiones), activando correctamente la protección de 48–72 h y la penalización `+12` por descompresión incompleta en `biologicalRhythm.ts`.

### CUJ 4: Cierre inmediato tras el pitido final y degradación segura en modo solo lectura o fallo de IndexedDB (`OQ1`, `OQ4`)

*   **Dado**: el usuario completa la Fase 3 (`feline_decompression`) en el parque.
*   **Cuando**:
    *   *Caso A (IndexedDB disponible)*: al oír la señal `5, 4, 3, 2, 1 → Finalizado`, guarda el teléfono y cierra la aplicación sin interactuar con la pantalla de cierre editable.
    *   *Caso B (`readOnlyMode === true` o fallo de almacenamiento en IndexedDB)*: el autoguardado devuelve `{ ok: false, error }` o detecta modo solo lectura.
*   **Entonces**:
    *   En el *Caso A*, la sesión ya permanece guardada en `workoutSessions` con `post_session_feeling: 'steady'`, todos los `actual_duration_sec` reales y `completed_decompression: true`, y `localStorage` ya fue limpiado al completarse la escritura para no reabrir una sesión ya terminada.
    *   En el *Caso B*, la aplicación no falla ni atrapa al usuario: informa explícitamente del error o modo solo lectura, ofrece **"Reintentar guardado"** / **"Guardar ajustes"** (en `'error'`), **"Volver a Hoy (mantener recuperación)"** únicamente cuando `hasRecoverySnapshot === true` (conservando la instantánea en `localStorage` para reintentar más tarde desde el banner de recuperación; si `localStorage` también falló, oculta dicho botón y advierte explícitamente que no existe respaldo temporal) y **"Descartar y volver a Hoy"** (limpia `localStorage` y sale).

### CUJ 5: Compatibilidad con Nivel 0 (*Hibernación*), plan obsoleto (`isStale`), bloques temporales/mixtos y registro manual sin móvil (`OQ6`)

*   **Dado**: el usuario genera un plan diario en `TodaySessionPage`.
*   **Cuando**:
    *   *Caso A*: el motor prescribe Nivel 0 (*Hibernación*, `blocks: []`).
    *   *Caso B*: el usuario modifica el Semáforo Corporal (p. ej. marca una zona en Rojo) o cambia el equipamiento sin regenerar (`isStale === true`), o hay un guardado manual en curso (`isSaving === true`).
    *   *Caso C*: el motor prescribe una sesión puramente temporal/isométrica o mixta (p. ej. sprint + trineo + dominadas) y el usuario completa la sesión en vivo (anotando solo `14` dominadas en la sesión mixta), o bien entrena sin el móvil y usa el formulario manual de `SessionPlanView`.
*   **Entonces**:
    *   En el *Caso A*, no se muestra el botón de Cronómetro de Caza; se mantiene la tarjeta de Hibernación, la guía respiratoria opcional y el registro de día de Hibernación sin cambios.
    *   En el *Caso B*, el botón de inicio del Cronómetro de Caza permanece deshabilitado hasta regenerar (`!isStale`) y terminar cualquier guardado (`!isSaving`), impidiendo ejecutar un plan desactualizado sobre una zona recién marcada en Rojo.
    *   En el *Caso C*, en `HuntClosingView` no aparecen campos de repeticiones para estiramientos ni bloques puramente temporales/isométricos (manteniendo el campo global `main_event_reps` si no se introduce ningún desglose); en una sesión mixta o anotación parcial cuya suma queda por debajo de `REP_THRESHOLDS_BY_LEVEL[level].high` (p. ej. `14 < 50` en Nivel 3), se persiste `[origo:block_reps]` con `main_event_reps: null` mostrando aviso informativo para no activar el descuento `-6` de fatiga en `biologicalRhythm.ts`; y antes de guardarse la sesión el formulario manual de `SessionPlanView` sigue disponible como respaldo, quedando bloqueado tras registrarse el plan (`isSaved === true`).

## Technical Plan (Architecture)

### 1. Arquitectura de Capas y Fronteras de Dependencias

La Etapa 3 respeta todas las fronteras de [ARCHITECTURE.md](../../ARCHITECTURE.md) y la prueba estática de pureza de `origo-app/src/engine/workoutGenerator.test.ts`:

*   `origo-app/src/types/domain.ts`, `origo-app/src/db/backup.ts` (`schema_version: 1`), el catálogo de 113 ejercicios (`origo-app/src/data/`) y los módulos de ritmo/lesiones/generación de Etapa 2 (`equipmentFilter.ts`, `trafficLight.ts`, `biologicalRhythm.ts`, `workoutGenerator.ts`) **permanecen sin modificar**.
*   `origo-app/src/engine/sessionIntensity.ts` se extiende de forma 100 % retrocompatible (sin romper las firmas ni las salidas de `parseSessionIntensityNotes` ni `encodeSessionIntensityNotes` con 2 argumentos) para incorporar el clasificador puro de ejercicios por repeticiones (`isRepBasedExercise`, `isRepBasedBlock`) y el codec lineal `O(n)` de repeticiones por ejercicio (`parseSessionBlockReps`, `resolveMainEventRepsFromBlocks` y 3.er parámetro opcional en `encodeSessionIntensityNotes`).
*   `origo-app/src/engine/huntTimer.ts` aloja únicamente lógica pura y determinista del cronómetro: recibe todas las marcas de tiempo (`nowMs`, `finishedIso`) y `sessionId` por parámetro, sin importar React, DOM, Dexie ni `origo-app/src/db/`, ni llamar a `Date.now()`, `new Date()`, `Math.random()`, `window.` o `document.`.
*   `origo-app/src/utils/` encapsula los adaptadores del navegador estrictamente fuera de `origo-app/src/engine/`: `outdoorFeedback.ts` (Web Audio API con desbloqueo síncrono y resistencia a `<StrictMode>`, voz local estrictamente offline `window.speechSynthesis`, `navigator.vibrate`, `Wake Lock API` y `LiveSessionPreferences`) y `liveSessionStorage.ts` (persistencia y validación defensiva en `localStorage` bajo `origo:live-session:v1`).
*   `origo-app/src/components/sessionMeta.ts` centraliza el formateador `formatClockMmSs` y el diccionario `HUNT_STATUS_LABELS` compartido por la interfaz en vivo.
*   `origo-app/src/db/database.ts` mantiene `OrigoDatabase` en `version(1)`, exporta `EntityIdPrefix` y `generateEntityId`, y añade validación opcional de `block_reps?: BlockRepsMap | null` en `WorkoutSessionLogInput` / `saveWorkoutSessionLog` delegando su codificación en `sessionIntensity.ts`.

```mermaid
flowchart TD
  subgraph UI["Interfaz React 19 (origo-app/src/)"]
    App["App.tsx · nav + inert + replace"]
    TodayPage["TodaySessionPage.tsx · orquestador"]
    PlanView["SessionPlanView.tsx · inicio + manual"]
    HuntOverlay["HuntTimerOverlay.tsx · z-40 en vivo"]
    ClosingView["HuntClosingView.tsx · cierre + reps"]
    SessionMeta["sessionMeta.ts · MM:SS + estados"]
    DetailModal["ExerciseDetailModal.tsx · z-50"]
    EquipPage["EquipmentBackupPage.tsx · replace"]
  end

  subgraph BrowserUtils["Adaptadores Navegador (origo-app/src/utils/)"]
    Feedback["outdoorFeedback.ts · audio + TTS + Wake Lock"]
    LiveStorage["liveSessionStorage.ts · v1 TTL 4 h"]
  end

  subgraph Engine["Motor Puro (origo-app/src/engine/)"]
    HuntTimer["huntTimer.ts · estados + 5..1"]
    Intensity["sessionIntensity.ts · block_reps"]
    Rhythm["biologicalRhythm.ts · sin cambios"]
    Generator["workoutGenerator.ts · sin cambios"]
  end

  subgraph DB["Persistencia Local (origo-app/src/db/)"]
    Database["database.ts · upsert + block_reps"]
    Backup["backup.ts · sin cambios v1"]
  end

  Domain["origo-app/src/types/domain.ts · SSOT"]

  App --> TodayPage
  App --> EquipPage
  TodayPage --> PlanView
  TodayPage --> HuntOverlay
  TodayPage --> DetailModal
  TodayPage --> LiveStorage
  TodayPage --> Feedback
  TodayPage --> HuntTimer
  TodayPage --> Intensity
  TodayPage --> Generator
  TodayPage --> Database
  HuntOverlay --> ClosingView
  HuntOverlay --> SessionMeta
  HuntOverlay --> Feedback
  HuntOverlay --> LiveStorage
  HuntOverlay --> HuntTimer
  HuntOverlay --> Generator
  HuntOverlay --> Database
  ClosingView --> HuntTimer
  ClosingView --> Intensity
  ClosingView --> SessionMeta
  SessionMeta --> HuntTimer
  EquipPage --> LiveStorage
  EquipPage --> Database
  LiveStorage --> HuntTimer
  LiveStorage --> Generator
  LiveStorage --> Feedback
  Feedback --> HuntTimer
  HuntTimer --> Generator
  HuntTimer --> Intensity
  HuntTimer --> Rhythm
  Generator --> Rhythm
  Rhythm --> Intensity
  Database --> Backup
  Database --> Intensity
  Database --> Rhythm
  UI --> Domain
  BrowserUtils --> Domain
  Engine --> Domain
  DB --> Domain
```

### 2. Clasificación y Codec Retrocompatible de Repeticiones por Ejercicio (`origo-app/src/engine/sessionIntensity.ts`)

Para respetar `origo-app/src/types/domain.ts`, `OrigoDatabase version(1)`, `origo-app/src/db/backup.ts` (`schema_version: 1`) y las **6** aserciones existentes `.toEqual({ user_notes, main_event_reps })` de Etapa 2 (`5` en `workoutGenerator.test.ts` + `1` en `database.test.ts:717`):

```ts
// origo-app/src/engine/sessionIntensity.ts (extensión retrocompatible)
export const MIN_BLOCK_REPS = 1
export const MAX_BLOCK_REPS = 500
export const MAX_BLOCK_REPS_ENTRIES = 16

/** Mapa de repeticiones por ejercicio en Evento Principal (exercise_id -> entero 1..500) */
export type BlockRepsMap = Record<string, number>

export interface ResolveMainEventRepsOptions {
  /** false cuando la sesión es mixta o solo se anotaron algunos bloques completados de main_event */
  completeCoverage?: boolean
  /** Umbral alto del nivel (REP_THRESHOLDS_BY_LEVEL[level].high) a partir del cual una suma parcial es estrictamente pro-recuperación */
  minRepsForPartialCoverage?: number
}
```

1.  **Clasificador determinista puro de ejercicios por repeticiones**:
    *   Exporta `TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS: ReadonlySet<string>` con los **21** ejercicios no-movilidad del catálogo de 113 ejercicios cuya naturaleza es puramente temporal, isométrica, de distancia/acarreo, sprint, trineo, gateo continuo o tracción continua de cuerda (`leon-predator-sprint`, `equip-hill-predator-sprint`, `equip-heavy-sled-push`, `equip-backward-sled-drag`, `exp-sled-harness-march`, `exp-hill-power-march`, `primal-offset-carry`, `equip-bear-hug-carry`, `exp-odd-bilateral-farmers-march`, `equip-ring-support-turnout`, `primal-assisted-one-arm-hang`, `primal-single-leg-scan`, `equip-primal-rope-waves`, `leon-bear-walk`, `dns-leopard-crawl`, `primal-low-lizard-crawl`, `primal-lateral-ape-walk`, `exp-parallettes-neutral-crawl`, `equip-hand-over-hand-rope-pull`, `exp-seated-rope-pull`, `exp-supine-long-lever-bridge`).
    *   `isRepBasedExercise(exercise: Pick<Exercise, 'id' | 'primary_pattern'>): boolean`: devuelve `exercise.primary_pattern !== 'mobility' && !TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS.has(exercise.id)`. Todos los 50 ejercicios `mobility` más estos 21 ejercicios devuelven `false`; los 42 ejercicios cíclicos/por repeticiones (dominadas, flexiones, sentadillas, zancadas, burpees, saltos Masái/pogos, remos en anillas, etc.) devuelven `true`.
    *   `isRepBasedBlock(exercise: Pick<Exercise, 'id' | 'primary_pattern'>, phase: SessionPhase): boolean`: devuelve `phase === 'main_event' && isRepBasedExercise(exercise)` (nunca se solicitan repeticiones en `stalking_dns` ni `feline_decompression`).
    *   Verificación en Vitest: un test automático sobre `EXERCISES` comprueba que el 100 % de los IDs de `TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS` existen en el catálogo real y que el 100 % de los ejercicios `feline_stretch` y `primary_pattern === 'mobility'` devuelven `false`.
2.  **Formato del marcador lineal `O(n)` en `WorkoutSessionLog.notes`**:
    *   Marcador retrocompatible: `[origo:block_reps v=1 <id1>=<n1>,<id2>=<n2>]` (claves ordenadas por punto de código ASCII `a < b ? -1 : a > b ? 1 : 0` para salida determinista).
    *   Expresión regular estrictamente lineal `O(n)` sin cuantificadores anidados: `/\[origo:block_reps[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g` (cota de `1200` caracteres que cubre el techo exacto `16 × (64 + 1 + 3) + 15 = 1103` caracteres y `{0,1200}` para limpiar también marcadores vacíos corruptos como `[origo:block_reps v=1 ]`, en paridad con `INTENSITY_MARKER_REGEX` de Etapa 2).
    *   **Validación atómica todo-o-nada por marcador** en `parseSessionBlockReps(notes?: string): BlockRepsMap`:
        *   Para cada coincidencia, recorta el payload capturado; si está vacío, descarta el marcador.
        *   Divide por `,` y exige entre `1` y `MAX_BLOCK_REPS_ENTRIES` (`16`) pares.
        *   Cada par debe cumplir exactamente `/^([a-z0-9][a-z0-9_-]{0,63})=(\d{1,3})$/`, con clave distinta de `__proto__`, `constructor` y `prototype`, sin claves duplicadas dentro del mismo marcador y con entero que cumpla `isValidBlockReps(n)` (`1..500`).
        *   Si cualquier comprobación falla, el marcador completo se descarta (conservando cualquier marcador válido anterior en la cadena); devuelve el último marcador válido como objeto limpio (`{}` si no consta ninguno válido).
    *   **Saneamiento compartido (`sanitizeBlockReps`) y retrocompatibilidad estricta con Etapa 2**:
        *   `parseSessionIntensityNotes(notes?: string): ParsedSessionNotes` conserva exactamente su tipo de retorno `{ user_notes, main_event_reps }` (cero rupturas en las 6 aserciones `.toEqual(...)` de Etapa 2), pero elimina **ambos** marcadores cerrados (`[origo:intensity ...]` y `[origo:block_reps ...]`, válidos o corruptos) de `user_notes` usando el recortador de línea `O(n)` que preserva `\n\n` y `"Línea 1\nLínea 2"`.
        *   Helper interno `sanitizeBlockReps(blockReps)`: acepta objeto plano, filtra entradas con clave válida (`/^[a-z0-9][a-z0-9_-]{0,63}$/`, no reservada) y entero `1..500`, ordena las claves por punto de código ASCII, limita a `MAX_BLOCK_REPS_ENTRIES` (`16`) y normaliza `{}` a `null`.
        *   `resolveMainEventRepsFromBlocks(blockReps: Readonly<BlockRepsMap> | null | undefined, manualTotal?: number | null, options?: ResolveMainEventRepsOptions): number | null`: si `sanitizeBlockReps(blockReps)` no es `null`, calcula `sumCapped = Math.min(MAX_MAIN_EVENT_REPS, sum)`: cuando `options?.completeCoverage === false`, devuelve `sumCapped >= (options.minRepsForPartialCoverage ?? Number.POSITIVE_INFINITY) ? sumCapped : null` (evitando activar el descuento `-6` en `biologicalRhythm.ts` en sesiones mixtas o anotaciones parciales por debajo del umbral `high`, mientras se conserva `[origo:block_reps]` intacto); en cobertura completa (o sin `options`), devuelve `sumCapped`. Si `sanitizeBlockReps(blockReps)` es `null`, devuelve `isValidMainEventReps(manualTotal) ? manualTotal : null`.
        *   `encodeSessionIntensityNotes(notes: string | undefined, mainEventReps?: number | null, blockReps?: Readonly<BlockRepsMap> | null): string | undefined`: limpia ambos marcadores previos (idempotencia estricta); si `mainEventReps` es válido añade `[origo:intensity v=1 reps=<N>]`; si `sanitizeBlockReps(blockReps)` no es `null` añade `[origo:block_reps v=1 ...]` en línea siguiente; si ninguno es válido devuelve `user_notes || undefined`. Con 2 argumentos produce salida byte-a-byte idéntica a Etapa 2.
3.  **Validación estricta en `origo-app/src/db/database.ts`**:
    *   `WorkoutSessionLogInput` añade `block_reps?: BlockRepsMap | null`.
    *   **Nivel 0 (*Hibernación*)**: si `input.block_reps !== undefined && input.block_reps !== null`, rechaza salvo que `isPlainObject(input.block_reps) && !hasForbiddenKeys(input.block_reps) && Object.keys(input.block_reps).length === 0`, y limpia con `encodeSessionIntensityNotes(input.notes, null, null)`.
    *   **Niveles `1..3`**: si `input.block_reps` viene definido y no nulo, valida objeto plano sin claves reservadas, máximo `16` entradas, cada clave con formato `/^[a-z0-9][a-z0-9_-]{0,63}$/` perteneciente al conjunto `completedMainIds` de `exercise_id` presentes en `cleanBlocks` con `phase === 'main_event' && completed !== false`, y cada valor entero `1..500`.
    *   **Sincronización segura del total (sin descuento `-6` espurio)**: si `cleanBlockReps` contiene `>= 1` entradas, calcula `completeCoverage = completedMainIds.size > 0 && [...completedMainIds].every((id) => cleanBlockReps[id] !== undefined)` y `authoritativeTotal = resolveMainEventRepsFromBlocks(cleanBlockReps, null, { completeCoverage, minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[level_executed].high })`:
        *   Si `input.main_event_reps === null`: permitido explícitamente (`resolvedMainEventReps = null`, persiste `[origo:block_reps]` sin `[origo:intensity]`).
        *   Si `input.main_event_reps === undefined`: deriva automáticamente `resolvedMainEventReps = authoritativeTotal`.
        *   Si `typeof input.main_event_reps === 'number'`: rechaza con `{ ok: false, error }` salvo que `input.main_event_reps === authoritativeTotal` (impidiendo tanto discrepancias con la suma como totales parciales `< high` que dispararían `-6`).
        *   Codifica vía `encodeSessionIntensityNotes(input.notes, resolvedMainEventReps, cleanBlockReps)`.

### 3. Contratos de Datos y Máquina de Estados Pura (`origo-app/src/engine/huntTimer.ts`)

#### 3.1 Constantes Biológicas, Cuenta Atrás `5..1` y Saneamiento Defensivo

El cronómetro exporta constantes verificadas contra el catálogo de 113 ejercicios y contra `computeAdjustedDurationSec` (`origo-app/src/engine/trafficLight.ts`) más el bono Amarillo Nivel 3 de `+60 s` (`max_mobility_default = 105 s` → `165 s`):

*   `FLOW_PREP_DURATION_SEC = 8` (`OQ3a`, `OQ7`: preparación automática en `stalking_dns` y `feline_decompression`; sus últimos `5 s` emiten `5, 4, 3, 2, 1 → Go`).
*   `MAIN_EVENT_PREP_DURATION_SEC = 5` (`OQ7`: cuenta atrás de arranque en `main_event` tras pulsar **"Empezar bloque (5 s)"** desde `'ready'`: `5, 4, 3, 2, 1 → Go`, saltable con **"Empezar ya"**).
*   `PREP_TRANSITION_MAX_OVERSHOOT_MS = 1_500` (umbral máximo de desvío tras vencer `'preparing'` por encima del cual `tickHuntSession` congela en pausa segura en lugar de auto-ejecutar un bloque que el usuario nunca inició).
*   `getPrepDurationSec(phase: SessionPhase): number`: devuelve `MAIN_EVENT_PREP_DURATION_SEC` (`5`) para `'main_event'` y `FLOW_PREP_DURATION_SEC` (`8`) para `'stalking_dns'` y `'feline_decompression'`.
*   `HALFWAY_CUE_MIN_BLOCK_SEC = 30` (señal de mitad de bloque para cambio de lado solo en bloques `>= 30 s`).
*   `COUNTDOWN_WARNING_SEC = 5` (`OQ7`: cuenta atrás explícita `5, 4, 3, 2, 1` tanto al cierre de `'preparing'` como en los últimos `5 s` de `'running'`).
*   `MAX_SAFE_BLOCK_DURATION_SEC: Readonly<Record<StoppingCriterion, number>>` (saneador defensivo en tiempo de ejecución y validación de instantáneas `localStorage`, alineado con los techos vigentes del catálogo y `trafficLight.ts` — sin imponer un límite universal arbitrario en minutos sobre la duración total de sesión):
    *   `elastic_freshness: 45` (PRD §2.4/§4.5: frescura tendinosa estrictamente acotada).
    *   `velocity_drop: 120` (alineado con `trafficLight.ts:199`).
    *   `technical_limit: 150` (alineado con `trafficLight.ts:201`).
    *   `breath_flow: 180` (cubre hasta `105 + 60 = 165 s` en movilidad Nivel 3 con Amarillo sin permitir valores corruptos).
*   `HUNT_CUE_PRECEDENCE: readonly HuntCueKind[]` = `['session_complete', 'main_ceiling_reached', 'phase_change', 'block_next', 'block_start', 'halfway_switch_side', 'block_countdown_tick', 'prep_countdown_tick']` (orden total de prioridad para deduplicar avisos múltiples en un mismo tick o reproducción simultánea).

Al inicializar o rehidratar un plan, `clampSafeBlockDuration(plannedSec, stoppingCriterion)` devuelve `1` si `!Number.isFinite(plannedSec) || plannedSec <= 0`, y en caso contrario acota `Math.round(plannedSec)` al rango entero `[1, MAX_SAFE_BLOCK_DURATION_SEC[stoppingCriterion]]`. Para todo plan válido generado por la Etapa 2, este acotado es la identidad (no altera ningún tiempo prescrito por `workoutGenerator.ts`), pero impide que datos corruptos o manipulados generen bloques desproporcionados o `NaN`.

#### 3.2 Tipos de Estado, Parámetros de Entrada, Eventos Sensoriales y Payload de Persistencia

```ts
// origo-app/src/engine/huntTimer.ts
export type HuntTimerStatus =
  | 'preparing'        // Cuenta atrás previa al bloque (8 s en Fases 1 y 3; 5 s en main_event tras "Empezar bloque (5 s)")
  | 'ready'            // Espera manual ilimitada antes de cada bloque de main_event
  | 'running'          // Bloque activo en cuenta atrás hacia 00:00
  | 'paused'           // Pausado manualmente, por "Ver pasos"/Freeletics/"Salir", suspensión larga o recuperación
  | 'ceiling_reached'  // Solo main_event: alcanzó 00:00 ("Finalizado"); actual_duration_sec congelado en planned_duration_sec
  | 'completed'        // Último bloque de Fase 3 concluido ("Finalizado"; autoguarda si shouldAutoSaveOnCompletion(state) === true)
  | 'ended_early'      // Salida anticipada confirmada como sesión parcial (OQ3b)

export type HuntCueKind =
  | 'prep_countdown_tick'   // 5, 4, 3, 2, 1 s antes de entrar en ejecución
  | 'block_start'           // Señal de inicio ("Go")
  | 'halfway_switch_side'   // Mitad de bloque (>= 30 s) para cambio de lado ("Cambio de lado")
  | 'block_countdown_tick'  // Últimos 5, 4, 3, 2, 1 s antes del cierre del bloque
  | 'block_next'            // Cierre con avance a otro bloque dentro de la misma fase ("Siguiente")
  | 'phase_change'          // Cierre con paso a la siguiente fase ("Siguiente")
  | 'main_ceiling_reached'  // Techo 00:00 alcanzado en main_event ("Finalizado", espera confirmación manual)
  | 'session_complete'      // Último bloque de la sesión ("Finalizado")

export type CountdownSecond = 1 | 2 | 3 | 4 | 5

export interface HuntCueEvent {
  kind: HuntCueKind
  /** Presente únicamente en prep_countdown_tick y block_countdown_tick */
  countdown_sec?: CountdownSecond
  /** Etiqueta vocal corta ("5".."1", "Go", "Siguiente", "Finalizado", "Cambio de lado"); la UI la mapea al destello visual */
  label: string
}

export interface CreateHuntSessionParams {
  plan: GeneratedSessionPlan
  sessionId: string
  nowMs: number
  /** Procede exclusivamente del check-in persistido en Dexie; nunca hace fallback a plan.check_in_id */
  checkInId?: string
  equipmentProfileId?: string
}

export interface HuntBlockOutcome {
  completed: boolean
  /** Segundos enteros reales en [0, planned_block.planned_duration_sec] */
  actual_duration_sec: number
}

export interface HuntBlockRuntime {
  planned_block: WorkoutBlock
  trace: GeneratedBlockTrace
  outcome: HuntBlockOutcome | null
}

export interface HuntSessionState {
  /** ID fijo generado al arrancar el cronómetro para upsert idempotente (OQ1) */
  session_id: string
  level_executed: ActiveTrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  plan_generated_at: string
  items: HuntBlockRuntime[]
  current_index: number
  status: HuntTimerStatus
  /** No nulo si y solo si status === 'paused'; permite reanudar exactamente en 'preparing' o 'running' */
  paused_from: 'preparing' | 'running' | null
  /** Epoch ms de inicio del tramo activo actual; no nulo si y solo si status === 'preparing' | 'running' */
  segment_started_at_ms: number | null
  /** Milisegundos acumulados en el tramo actual antes de segment_started_at_ms */
  accumulated_ms: number
  halfway_cue_fired: boolean
  /** Último segundo emitido en [1..5] para el tramo actual; null si aún no se emitió */
  last_countdown_cue_sec: CountdownSecond | null
  started_at_ms: number
  /** Epoch ms único de finalización; no nulo si y solo si status === 'completed' | 'ended_early' */
  finished_at_ms: number | null
}

export interface HuntTransitionResult {
  state: HuntSessionState
  cues: HuntCueEvent[]
}

export interface HuntClockSnapshot {
  /** Segundos enteros visibles en el contador principal MM:SS (0 en ceiling_reached/completed/ended_early) */
  display_remaining_sec: number
  /** Segundos enteros transcurridos en el tramo actual (Math.floor(elapsedMs / 1000); planned_duration_sec en ceiling_reached; 0 en terminales) */
  elapsed_sec: number
  /** Duración total del tramo actual: getPrepDurationSec(phase) en preparing/paused desde preparing; planned_duration_sec en ready/running/paused desde running/ceiling_reached; 0 en terminales */
  target_sec: number
  /** Progreso normalizado [0..1] para barra visual (1 en ceiling_reached/completed/ended_early) */
  progress_ratio: number
}

export interface HuntClosingAdjustments {
  post_session_feeling: PostSessionFeeling
  session_rpe: RpeScale | null
  main_event_reps: number | null
  block_reps: BlockRepsMap | null
  notes: string
}

/** Estructuralmente asignable a WorkoutSessionLogInput (origo-app/src/db/database.ts) sin importar desde origo-app/src/db/ */
export interface HuntSessionLogPayload {
  id: string
  date: string
  level_executed: ActiveTrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  blocks: WorkoutBlock[]
  completed_decompression: boolean
  post_session_feeling: PostSessionFeeling
  notes?: string
  main_event_reps: number | null
  block_reps: BlockRepsMap | null
  session_rpe: RpeScale | null
}
```

#### 3.3 Transiciones Deterministas y Casos Límite

Todas las funciones de transición son puras, no mutan el estado previo y devuelven **`HuntTransitionResult`** (`{ state, cues }`), salvo `createHuntSessionState` que devuelve `HuntSessionState`. **Regla global no-op**: toda función de transición invocada en un `status` fuera de su precondición (o con `nowMs` no finito) devuelve `{ state, cues: [] }` sin lanzar excepciones.

##### Inicialización (`createHuntSessionState(params: CreateHuntSessionParams): HuntSessionState`)

*   Valida `params.plan.effective_level >= 1`, `params.plan.blocks.length >= 1`, `params.plan.traces.length === params.plan.blocks.length`, `params.sessionId.trim() !== ''` y `Number.isFinite(params.nowMs)` (lanza `RangeError` ante cualquier violación).
*   Sanea cada `block.planned_duration_sec` con `clampSafeBlockDuration` y construye `items` emparejando `plan.blocks[i]` con `plan.traces[i]`.
*   Asigna `check_in_id` exclusivamente desde `params.checkInId?.trim()` (nunca hace fallback a `plan.check_in_id`, evitando IDs sintéticos `'checkin-readonly-...'`) y `equipment_profile_id` desde `params.equipmentProfileId?.trim()`, omitiendo ambos si quedan vacíos.
*   Inicializa `items[0]` mediante `enterBlockState` (con `halfway_cue_fired: false`, `last_countdown_cue_sec: null`, `paused_from: null`, `accumulated_ms: 0`): si la fase es `stalking_dns` o `feline_decompression` entra en `'preparing'` (`8 s`, `segment_started_at_ms: params.nowMs`); si es `main_event` entra en `'ready'` (`segment_started_at_ms: null`).

##### Avance temporal por marca real (`tickHuntSession(state, nowMs): HuntTransitionResult`)

Ejecuta **una única pasada determinista (sin bucle `while` entre bloques)**:

*   **Precondición y protección de reloj**: si `status` no es `'preparing'` ni `'running'`, o `segment_started_at_ms === null`, o `!Number.isFinite(nowMs)`, devuelve `{ state, cues: [] }`. Fija `effectiveNowMs = Math.max(nowMs, state.segment_started_at_ms)`.
*   **Rama `'preparing'`** (`prepSec = getPrepDurationSec(currentPhase)`, `targetMs = prepSec * 1000`):
    *   Si `elapsedMs < targetMs`: calcula `remainingSec = Math.ceil((targetMs - elapsedMs) / 1000)`; con la guarda estrictamente descendente `remainingSec >= 1 && remainingSec <= COUNTDOWN_WARNING_SEC && (last_countdown_cue_sec === null || remainingSec < last_countdown_cue_sec)`, fija `last_countdown_cue_sec = remainingSec as CountdownSecond` y acumula `{ kind: 'prep_countdown_tick', countdown_sec: remainingSec, label: String(remainingSec) }`. Detiene el avance.
    *   Si `elapsedMs >= targetMs`: calcula `transitionMs = segment_started_at_ms + Math.max(0, targetMs - accumulated_ms)` y `overshootMs = effectiveNowMs - transitionMs`.
    *   **Guarda anti-autocompletado desde `'preparing'`**: si `overshootMs > PREP_TRANSITION_MAX_OVERSHOOT_MS || overshootMs >= plannedSec * 1000` (suspensión móvil durante la cuenta atrás previa), congela el bloque en `{ status: 'paused', paused_from: 'running', accumulated_ms: 0, segment_started_at_ms: null, halfway_cue_fired: false, last_countdown_cue_sec: null }` con `cues: []` y detiene el avance (nunca auto-completa ni lleva a `'ceiling_reached'` un bloque no iniciado).
    *   Si `overshootMs <= PREP_TRANSITION_MAX_OVERSHOOT_MS && overshootMs < plannedSec * 1000`: pasa a `'running'` (`accumulated_ms: 0`, `segment_started_at_ms: transitionMs`, `last_countdown_cue_sec: null`, `halfway_cue_fired: false`), acumula `{ kind: 'block_start', label: 'Go' }` y continúa a la rama `'running'` en esta misma pasada.
*   **Rama `'running'`** (`plannedSec = currentItem.planned_block.planned_duration_sec`, `targetMs = plannedSec * 1000`):
    *   Si `elapsedMs < targetMs`: calcula `remainingSec = Math.ceil((targetMs - elapsedMs) / 1000)` y `maxWarn = Math.min(COUNTDOWN_WARNING_SEC, plannedSec)`. Comprueba mitad de bloque solo fuera de los últimos `5 s` (`plannedSec >= HALFWAY_CUE_MIN_BLOCK_SEC && !halfway_cue_fired && elapsedMs >= targetMs / 2 && remainingSec > COUNTDOWN_WARNING_SEC` → `halfway_cue_fired = true`, `{ kind: 'halfway_switch_side', label: 'Cambio de lado' }`) y aplica la misma guarda estrictamente descendente para los últimos `5..1 s` (`remainingSec >= 1 && remainingSec <= maxWarn && (last_countdown_cue_sec === null || remainingSec < last_countdown_cue_sec)` → `last_countdown_cue_sec = remainingSec as CountdownSecond`, `{ kind: 'block_countdown_tick', countdown_sec: remainingSec, label: String(remainingSec) }`). Detiene el avance.
    *   Si `elapsedMs >= targetMs` en **`main_event`** (`OQ2`, `OQ2b`, `OQ7`): entra en `'ceiling_reached'`, fija `accumulated_ms = targetMs`, `segment_started_at_ms = null`, `paused_from = null`, acumula `{ kind: 'main_ceiling_reached', label: 'Finalizado' }` y detiene el avance (`actual_duration_sec` congelado en `planned_duration_sec`).
    *   Si `elapsedMs >= targetMs` en **`stalking_dns` o `feline_decompression`** (`OQ2`, `OQ7`): registra `outcome = { completed: true, actual_duration_sec: plannedSec }`, calcula `transitionMs = segment_started_at_ms + Math.max(0, targetMs - accumulated_ms)` y llama una sola vez a `advanceFromIndex(transitionMs, 'complete')` (**deteniendo el avance tras ese único paso, sin bucle `while`**):
        *   Último bloque de la sesión → `'completed'`, `finished_at_ms = transitionMs`, `paused_from = null`, `segment_started_at_ms = null`, `accumulated_ms = 0`, `halfway_cue_fired = false`, `last_countdown_cue_sec = null`, cue `{ kind: 'session_complete', label: 'Finalizado' }`.
        *   Siguiente bloque en `main_event` → `'ready'`, `paused_from = null`, `segment_started_at_ms = null`, `accumulated_ms = 0`, `halfway_cue_fired = false`, `last_countdown_cue_sec = null`, cue `{ kind: 'phase_change', label: 'Siguiente' }`.
        *   Siguiente bloque en `stalking_dns` o `feline_decompression` → `'preparing'` (`8 s`, `paused_from: null`, `accumulated_ms: 0`, `last_countdown_cue_sec: null`, `halfway_cue_fired: false`, `segment_started_at_ms: transitionMs`) con cue `'block_next'` o `'phase_change'` (`'Siguiente'`). **Guarda simétrica anti-autocompletado y anti-truncado**: si `effectiveNowMs - transitionMs > PREP_TRANSITION_MAX_OVERSHOOT_MS` (`1_500 ms`), congela ese bloque siguiente en `{ status: 'paused', paused_from: 'preparing', accumulated_ms: 0, segment_started_at_ms: null, halfway_cue_fired: false, last_countdown_cue_sec: null }`, devuelve **`cues: []`** y detiene el avance.
*   **Deduplicación determinista**: selecciona como máximo **1 aviso de máxima prioridad** según `HUNT_CUE_PRECEDENCE` (`cues: topCue ? [topCue] : []`).

##### Acciones explícitas del usuario (todas devuelven `HuntTransitionResult`)

*   `beginBlockCountdown(state, nowMs)` (botón primario **"Empezar bloque (5 s)"**, `OQ7`): válido únicamente en `'ready'` y cuando `items[current_index]?.planned_block.phase === 'main_event'`. Entra en `'preparing'` (`5 s`), `accumulated_ms: 0`, `segment_started_at_ms: nowMs`, `paused_from: null`, `halfway_cue_fired: false`, `last_countdown_cue_sec: 5`, devolviendo `cues: [{ kind: 'prep_countdown_tick', countdown_sec: 5, label: '5' }]` (seguido por `4, 3, 2, 1` y `Go` vía `tickHuntSession`).
*   `startBlockNow(state, nowMs)` (botón **"Empezar ya"**): válido en `'preparing'`, `'ready'` y `'paused'` cuando `paused_from === 'preparing'`. Pasa directamente a `'running'`, `accumulated_ms: 0`, `segment_started_at_ms: nowMs`, `paused_from: null`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null`, devolviendo `cues: [{ kind: 'block_start', label: 'Go' }]`.
*   `pauseHuntSession(state, nowMs)`: válido en `'preparing'` y `'running'`. Acumula `accumulated_ms = Math.min(targetMs, accumulated_ms + Math.max(0, nowMs - segment_started_at_ms))`, fija `segment_started_at_ms: null`, `paused_from: prevStatus`, `status: 'paused'`, devolviendo `cues: []`.
*   `resumeHuntSession(state, nowMs)`: válido en `'paused'` cuando `paused_from !== null`. Restaura `status: paused_from`, `paused_from: null`, `segment_started_at_ms: nowMs`, devolviendo `cues: []`.
*   `completeCurrentBlock(state, nowMs)` (botón **"Siguiente / Terminar bloque"** / **"Terminar bloque"**):
    *   Válido en `'running'`, `'paused'` (`paused_from === 'running'`) y `'ceiling_reached'`.
    *   Si `'ceiling_reached'` → `actualSec = planned_duration_sec`; en caso contrario, `totalMs = accumulated_ms + (status === 'running' ? Math.max(0, nowMs - segment_started_at_ms) : 0)` y `actualSec = Math.min(planned_duration_sec, Math.max(1, Math.round(totalMs / 1000)))`.
    *   Registra `outcome = { completed: true, actual_duration_sec: actualSec }` y avanza vía `advanceFromIndex(nowMs, 'complete')` (reiniciando siempre `paused_from: null`, `segment_started_at_ms: null`, `accumulated_ms: 0`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null` al pasar a `'completed'` o `'ready'`), devolviendo `[{ kind: 'session_complete', label: 'Finalizado' }]` si cerró sesión (`finished_at_ms = nowMs`), `[{ kind: 'phase_change', label: 'Siguiente' }]` si cambió de fase, o `[{ kind: 'block_next', label: 'Siguiente' }]` si continúa en la misma fase.
*   `skipCurrentBlock(state, nowMs)` (botón secundario **"Saltar bloque"**, `OQ3b`):
    *   Válido en `'preparing'`, `'ready'`, `'running'`, `'paused'` y `'ceiling_reached'`.
    *   Registra `outcome = { completed: false, actual_duration_sec: 0 }` y avanza vía `advanceFromIndex(nowMs, 'skip')` (aplicando los mismos reinicios completos de campo al pasar a `'completed'` o `'ready'`), devolviendo `[{ kind: 'session_complete', label: 'Finalizado' }]` si era el último bloque (`finished_at_ms = nowMs`), `[{ kind: 'phase_change', label: 'Siguiente' }]` si cambió de fase, o `[]` si saltó dentro de la misma fase.
*   `endSessionEarly(state, nowMs)` (**"Guardar sesión parcial"**, `OQ3b`):
    *   Exige `hasCompletedMainEventBlock(state) === true` y estado no terminal.
    *   Si `state.status === 'ceiling_reached'` en un bloque de `main_event` (trabajo completado al 100 % al alcanzar `00:00`), registra `outcome = { completed: true, actual_duration_sec: items[current_index].planned_block.planned_duration_sec }` antes de rellenar los bloques estrictamente posteriores sin `outcome` con `{ completed: false, actual_duration_sec: 0 }`; en cualquier otro estado activo rellena todo bloque sin `outcome` (actual y posteriores) con `{ completed: false, actual_duration_sec: 0 }`.
    *   Preserva `items.length === plan.blocks.length` y fija `status: 'ended_early'`, `finished_at_ms: nowMs`, `segment_started_at_ms: null`, `paused_from: null`, `accumulated_ms: 0`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null`, devolviendo `cues: []`.

##### Helpers puros de consulta y construcción de registro

*   `getHuntClockSnapshot(state, nowMs): HuntClockSnapshot`:
    *   Si `'completed' | 'ended_early'` → `{ display_remaining_sec: 0, elapsed_sec: 0, target_sec: 0, progress_ratio: 1 }`.
    *   `target_sec = (status === 'preparing' || (status === 'paused' && paused_from === 'preparing')) ? getPrepDurationSec(currentItem.planned_block.phase) : currentItem.planned_block.planned_duration_sec`.
    *   Si `'ready'` → `{ display_remaining_sec: target_sec, elapsed_sec: 0, target_sec, progress_ratio: 0 }`.
    *   Si `'ceiling_reached'` → `{ display_remaining_sec: 0, elapsed_sec: target_sec, target_sec, progress_ratio: 1 }`.
    *   En `'preparing' | 'running' | 'paused'`: `elapsedMs = Math.min(targetMs, accumulated_ms + (segment_started_at_ms !== null ? Math.max(0, nowMs - segment_started_at_ms) : 0))`, `remainingMs = Math.max(0, targetMs - elapsedMs)`, `display_remaining_sec = Math.ceil(remainingMs / 1000)`, `elapsed_sec = Math.floor(elapsedMs / 1000)`, `progress_ratio = targetMs > 0 ? elapsedMs / targetMs : 1`.
*   **Predicados biológicos explícitos**:
    *   `hasCompletedMainEventBlock(state): boolean` = `state.items.some((item) => item.planned_block.phase === 'main_event' && item.outcome?.completed === true) || (state.status === 'ceiling_reached' && state.items[state.current_index]?.planned_block.phase === 'main_event')`.
    *   `shouldAutoSaveOnCompletion(state): boolean` = `state.level_executed === 1 ? state.items.some((item) => item.outcome?.completed === true) : hasCompletedMainEventBlock(state)`.
    *   `computeCompletedDecompression(items): boolean` = `const f3 = items.filter((item) => item.planned_block.phase === 'feline_decompression'); return f3.length > 0 && f3.every((item) => item.outcome?.completed === true)`.
*   `resolveHuntMainEventReps(state: HuntSessionState, blockReps: Readonly<BlockRepsMap> | null | undefined, manualTotal?: number | null): { main_event_reps: number | null; complete_coverage: boolean; raw_sum: number }` (importando `REP_THRESHOLDS_BY_LEVEL` de `./biologicalRhythm` sin circularidad):
    *   Filtra `blockReps` exclusivamente al conjunto `completedMainIds` de `exercise_id` presentes en `state.items` con `phase === 'main_event' && outcome?.completed === true` (enteros `1..500`, orden ASCII, normalizando `{}` a `null`).
    *   Calcula `complete_coverage = completedMainIds.size > 0 && cleanBlockReps !== null && [...completedMainIds].every((id) => cleanBlockReps[id] !== undefined)`, `raw_sum` y `main_event_reps = resolveMainEventRepsFromBlocks(cleanBlockReps, manualTotal ?? null, { completeCoverage: complete_coverage, minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[state.level_executed].high })` (evitando emitir `main_event_reps < high` cuando hay bloques de `main_event` completados sin registro de repeticiones).
*   `buildWorkoutSessionLogInput(state: HuntSessionState, finishedIso: string, adjustments?: Partial<HuntClosingAdjustments>): HuntSessionLogPayload`:
    *   Sanea `adjustments?.block_reps` sobre `completedMainIds` (enteros válidos `1..500`, orden ASCII, `{}` → `null`) y resuelve `main_event_reps` mediante `resolveHuntMainEventReps(state, cleanBlockReps, adjustments?.main_event_reps ?? null)`.
    *   Construye cada `WorkoutBlock` de `blocks` explícitamente con campos limpios (`phase`, `exercise_id`, `planned_duration_sec`, `actual_duration_sec: item.outcome?.actual_duration_sec ?? 0`, `stopping_criterion`, `completed: item.outcome?.completed ?? false`, más `substituted_from_id` y `adaptation_note` únicamente si están definidos en `planned_block`, sin arrastrar ningún `rpe` previo de `planned_block`).
    *   Devuelve `HuntSessionLogPayload` con `id: state.session_id`, `date: finishedIso`, `level_executed: state.level_executed`, `check_in_id` / `equipment_profile_id` opcionales, `blocks`, `completed_decompression: computeCompletedDecompression(state.items)`, `post_session_feeling: adjustments?.post_session_feeling ?? 'steady'`, `session_rpe: adjustments?.session_rpe ?? null`, `block_reps: cleanBlockReps`, `main_event_reps` (derivado con la guarda de cobertura completa / umbral `high`) y `notes: adjustments?.notes?.trim() || undefined`.

### 4. Alineación con `origo-app/src/engine/biologicalRhythm.ts` y Frontera con Calibración / Retest (Etapa 4)

*   **Consumo real en Etapa 2/3**: `computeCumulativeFatigue` en `origo-app/src/engine/biologicalRhythm.ts` ya evalúa `Math.max(0, block.actual_duration_sec ?? block.planned_duration_sec)` en `main_event` y `parseSessionIntensityNotes(session.notes).main_event_reps`. Con la Etapa 3, las sesiones ejecutadas con el Cronómetro de Caza pueblan `actual_duration_sec` real por bloque y, cuando el usuario anota repeticiones por ejercicio en `HuntClosingView`, la suma alimenta `main_event_reps` únicamente si cubre el 100 % de los bloques completados de `main_event` o alcanza `REP_THRESHOLDS_BY_LEVEL[level].high`, emitiendo `main_event_reps: null` en sesiones mixtas o anotaciones parciales por debajo de `high` para evitar el descuento espurio `-6` de fatiga en `biologicalRhythm.ts:282-296` mientras conserva el desglose íntegro en `[origo:block_reps]`. Como compromiso aceptado en `OQ3b`, conservar todos los bloques del plan en `session.blocks` implica que `sessionEccentric` y `zone_residual_load` mantienen una lectura conservadora en sesiones parciales sin modificar el motor de Etapa 2.
*   **Separación entre captura en vivo (Etapa 3) y adaptación/retesteo longitudinal (Etapa 4)**:
    *   **Responsabilidad de la Etapa 3**: capturar y persistir fielmente `planned_duration_sec`, `actual_duration_sec`, `completed`, `stopping_criterion`, `block_reps` / `main_event_reps`, `rpe` opcional y `post_session_feeling`, respetando el congelado estricto al llegar a `00:00` en `main_event` (`OQ2b`) y el saneador defensivo `MAX_SAFE_BLOCK_DURATION_SEC` sin alterar `workoutGenerator.ts`, `trafficLight.ts` ni `biologicalRhythm.ts`.
    *   **Criterio de adaptación acotada por exigencia y criterio de parada (Etapa 4)**: la adaptación futura de los tiempos planificados al rendimiento, la exigencia y la forma física real del usuario deberá progresar de forma acotada siempre en función de `TrainingLevel`, el criterio de parada del bloque (`velocity_drop`, `elastic_freshness`, `technical_limit`, `breath_flow`) y la regla *"Estimular, No Aniquilar"*, evitando escalados desproporcionados en esfuerzos de alta demanda sin introducir umbrales rígidos arbitrarios en minutos como límite universal.
    *   **Retesteo / recalibración a petición del usuario (Etapa 4)**: el módulo longitudinal deberá permitir que el usuario lance un retesteo o recalibración en cualquier momento si percibe que la exigencia o los tiempos prescritos se han vuelto desajustados respecto a su estado físico real (sin borrar `workoutSessions`), manteniéndose desacoplado de la captura de tiempos reales de la Etapa 3.

### 5. Capa Sensorial Offline y Pantalla Activa (`origo-app/src/utils/outdoorFeedback.ts`)

Módulo aislado fuera de `origo-app/src/engine/` con degradación silenciosa cuando una API no existe o está restringida:

```ts
// origo-app/src/utils/outdoorFeedback.ts
export interface LiveSessionPreferences {
  sound_enabled: boolean
  vibration_enabled: boolean
  voice_enabled: boolean
}

export interface OutdoorFeedbackController {
  playCues: (cues: readonly HuntCueEvent[], prefs: LiveSessionPreferences) => void
  warmupVoice: () => void
  isVibrationSupported: () => boolean
  isVoiceSupported: () => boolean
  acquireWakeLock: () => Promise<void>
  releaseWakeLock: () => Promise<void>
  dispose: () => void
}

export interface OutdoorFeedbackControllerOptions {
  onVoiceSupportChange?: (supported: boolean) => void
}

export function unlockOutdoorAudio(): void
export function suspendOutdoorAudio(): void
export function createOutdoorFeedbackController(
  options?: OutdoorFeedbackControllerOptions,
): OutdoorFeedbackController
```

*   **Síntesis de audio offline (Web Audio API) y resistencia a React 19 `<StrictMode>` / iOS**:
    *   Mantiene un `AudioContext` (o `webkitAudioContext`) perezoso a nivel de módulo, recreándolo automáticamente si `state === 'closed'`.
    *   `unlockOutdoorAudio()` se invoca **síncronamente** dentro de los handlers `onClick` de `TodaySessionPage` (**"Iniciar Cronómetro de Caza"** / **"Iniciar Sesión en Vivo"** y **"Retomar sesión en curso"**) antes de montar `HuntTimerOverlay`, en los gestos de botón dentro del overlay y al volver a `visible` (`visibilitychange`) para reanudar contextos en estado `'suspended'` o `'interrupted'`.
    *   `playCues(cues, prefs)`: antes de sintetizar tonos con `prefs.sound_enabled`, ejecuta reanudación oportunista `if (ctx.state === 'suspended' || ctx.state === 'interrupted') void ctx.resume().catch(() => undefined)`, y selecciona el único cue de mayor prioridad según `HUNT_CUE_PRECEDENCE` para emitir un solo patrón sonoro, una sola vibración y una sola locución sin solapamientos.
    *   `controller.dispose()` (cleanup de `useEffect`): libera `Wake Lock`, retira el listener `voiceschanged` y cancela cualquier locución en curso (`if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel()`), pero **no llama a `ctx.suspend()` ni `ctx.close()`** para impedir que el ciclo montaje → cleanup → remontaje de React 19 `<StrictMode>` vuelva a suspender el singleton `AudioContext` y silencie la Fase 1 manos libres. `suspendOutdoorAudio()` se invoca únicamente al cerrar definitivamente el overlay (`onExitOverlay`).
    *   Tonos sintetizados diferenciados sin activos externos ni red:
        *   `prep_countdown_tick` / `block_countdown_tick` (`5, 4, 3, 2, 1`): pulso breve (`520 Hz` en `5..2`, `587 Hz` en `1`, `70 ms`).
        *   `block_start` (`Go`): doble tono ascendente enérgico (`660 Hz` → `880 Hz`, `90 ms` c/u).
        *   `halfway_switch_side`: doble toque medio (`587 Hz` × 2, `70 ms` c/u).
        *   `block_next` (`Siguiente`): tono ascendente-corto de transición (`659 Hz` → `784 Hz`, `100 ms` c/u).
        *   `phase_change` (`Siguiente` + cambio de fase): arpegio ascendente de 3 notas (`523 → 659 → 784 Hz`, `80 ms` c/u).
        *   `main_ceiling_reached` (`Finalizado` techo `main_event`): triple pulso firme (`440 Hz` × 3, `110 ms` c/u).
        *   `session_complete` (`Finalizado` fin de Fase 3): cadencia armónica calmada (`440 → 554 → 659 Hz`, `130 ms` c/u).
*   **Síntesis de voz estrictamente local y opt-in (`window.speechSynthesis`, `OQ7`)**:
    *   Cachea la lista de voces mediante `speechSynthesis.getVoices()` + listener `voiceschanged` (limpiado en `dispose()`), envuelto en `try/catch`; al montarse el controlador en `HuntTimerOverlay` se sincroniza inmediatamente `setVoiceSupported(controller.isVoiceSupported())` y `setVibrationSupported(controller.isVibrationSupported())` (para iOS Safari, Firefox y reanudaciones en Chrome donde `voiceschanged` ya no vuelve a dispararse), y cada vez que `voiceschanged` modifica la disponibilidad de voz española local verificada, notifica `options?.onVoiceSupportChange?.(supported)` para actualizar de forma reactiva el botón **"Voz"** incluso en estados sin tick (`'ready'`, `'paused'`).
    *   **Requisito estricto offline**: selecciona únicamente una voz verificada con `voice.localService === true && voice.lang.toLowerCase().startsWith('es')`. Si no existe ninguna voz española local en el dispositivo (p. ej. solo voces en la nube con `localService === false` o lista vacía), `isVoiceSupported()` devuelve `false` y `playCues` omite `speechSynthesis.speak()` silenciosamente, garantizando cero peticiones de red TTS.
    *   Cuando `prefs.voice_enabled === true` y existe voz local verificada: invoca `speechSynthesis.cancel()` **únicamente** si `speechSynthesis.speaking || speechSynthesis.pending` (evitando el fallo de descarte `cancel() → speak()` en Chromium/Safari), y pronuncia `cue.label` (`"5".."1"`, `"Go"`, `"Siguiente"`, `"Finalizado"`, `"Cambio de lado"`) con esa `voice`, `lang = voice.lang` y `rate = 1.15`.
    *   `voice_enabled` arranca en `false` por defecto (opt-in) para evitar que `AVAudioSession` en iOS Safari interrumpa Web Audio al iniciar. `warmupVoice()` ejecuta de forma determinista y sin red: si no existe `cachedLocalVoice` (`localService === true` española), no-op; si existe, dentro de `try/catch` cancela solo si `speaking || pending`, construye `new SpeechSynthesisUtterance(' ')` con `voice = cachedLocalVoice`, `lang = cachedLocalVoice.lang`, `volume = 0`, `rate = 1` y llama a `speechSynthesis.speak(utterance)`. Se invoca al activar el conmutador **"Voz"** y, en sesiones recuperadas con `voice_enabled === true`, en el primer gesto interactivo del overlay **únicamente cuando `result.cues.length === 0`** (p. ej. **"Reanudar"** o **"Pausar"**; si `result.cues.length > 0`, `playCues` ya pronuncia el cue real síncronamente dentro del clic sin provocar `cancel() → speak()`), marcando `hasWarmedVoiceRef.current = true` en ambas ramas.
*   **Vibración táctil (`navigator.vibrate`)**:
    *   Comprueba disponibilidad en tiempo de ejecución (`isVibrationSupported()`) y envuelve cada llamada en `try/catch` (degradación limpia en iOS Safari y escritorio).
    *   Patrones diferenciados: `[35]` (`5..1`), `[110]` (`block_start` / `Go`), `[70, 60, 70]` (`halfway_switch_side`), `[140]` (`block_next` / `Siguiente`), `[120, 70, 120]` (`phase_change`), `[180, 80, 180]` (`main_ceiling_reached` / `Finalizado`), `[200, 90, 260]` (`session_complete` / `Finalizado`).
*   **Wake Lock API (`navigator.wakeLock`) con guarda contra fugas**:
    *   `acquireWakeLock()` solicita `'screen'` en estados activos (`'preparing'`, `'ready'`, `'running'`, `'ceiling_reached'`) y `releaseWakeLock()` lo libera al pausar, entrar en cierre o desmontar.
    *   Protege `navigator.wakeLock.request('screen')` con contador de generación monótono (`wakeLockGen`) y listener `'release'` para liberar inmediatamente cualquier sentinel cuya promesa resuelva tras una liberación o desmontaje.

### 6. Instantánea de Recuperación en `localStorage` (`origo-app/src/utils/liveSessionStorage.ts`)

```ts
// origo-app/src/utils/liveSessionStorage.ts
export const LIVE_SESSION_STORAGE_KEY = 'origo:live-session:v1'
export const LIVE_SESSION_TTL_MS = 4 * 60 * 60 * 1000 // 4 horas
export const LIVE_SESSION_FUTURE_SKEW_MS = 60 * 1000 // 60 s de tolerancia de reloj
export const MAX_LIVE_SESSION_BYTES = 64 * 1024

export interface LiveSessionSnapshotV1 {
  schema_version: 1
  saved_at_ms: number
  plan: GeneratedSessionPlan
  timer_state: HuntSessionState
  preferences: LiveSessionPreferences
}
```

Política estricta de persistencia, validación e invalidación (`OQ4`):

1.  **Escritura inicial, en transiciones discretas y al pasar a segundo plano (`saveLiveSessionSnapshot(snapshot, storage?): boolean`)**:
    *   Devuelve `true` cuando la escritura tiene éxito y `false` ante exceso de tamaño (`> 64 KB` UTF-8) o error capturado de `localStorage`.
    *   Al arrancar una sesión nueva (`handleStartLiveTimer` / montaje de `HuntTimerOverlay`), se escribe de inmediato la instantánea inicial (sobrescribiendo cualquier instantánea antigua ignorada antes de la primera transición).
    *   Se vuelve a invocar `saveLiveSessionSnapshot` únicamente en cambios discretos de estado (`next.status !== prev.status || next.current_index !== prev.current_index || next.segment_started_at_ms !== prev.segment_started_at_ms`, cambio de preferencias, o clic en **"Referencia Freeletics"** incluso si el estado ya es `'ready'`/`'paused'`/`'ceiling_reached'`) y en eventos `visibilitychange -> hidden` / `pagehide` — nunca en los ticks de `250 ms` ni en cambios internos de `last_countdown_cue_sec`.
2.  **Limpieza inmediata al persistir en Dexie o entrar en `'skipped_empty'`**:
    *   En cuanto `onPersistSession` devuelve `{ ok: true }`, `HuntTimerOverlay` llama inmediatamente a `clearLiveSessionSnapshot()`.
    *   Al entrar en `autoSaveStatus === 'skipped_empty'` (sesión sin trabajo guardable), `HuntTimerOverlay` llama inmediatamente a `clearLiveSessionSnapshot()` y no escribe instantánea de cierre.
    *   En `'error'` o `'readonly'`, `HuntTimerOverlay` rastrea `hasRecoverySnapshot: boolean` a partir del retorno booleano de `saveLiveSessionSnapshot` (re-evaluado al entrar en `'error'`/`'readonly'` y fijado en `false` al invocar `clearLiveSessionSnapshot()`): solo cuando `hasRecoverySnapshot === true` permanece la instantánea disponible para salir con **"Volver a Hoy (mantener recuperación)"** (`onExitKeepingSnapshot`) y reintentar después desde el banner de recuperación; si `localStorage` también falló (`hasRecoverySnapshot === false`), se oculta esa opción y se advierte explícitamente antes de descartar.
3.  **Validación defensiva estricta en `loadLiveSessionSnapshot(nowMs, storage?)`**:
    *   Helper interno `isValidEpochMs(v)`: `typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 253_402_300_799_999` (garantiza años UTC de 4 dígitos `1970..9999` compatibles con `STRICT_ISO_REGEX` de `backup.ts:64-65` y `database.ts:762`, evitando `RangeError` y rechazos de `isStrictIsoDateString`), aplicado a `saved_at_ms`, `started_at_ms`, `segment_started_at_ms` y `finished_at_ms`.
    *   **Comprobaciones de envoltorio**: tamaño UTF-8 `new TextEncoder().encode(raw).length <= MAX_LIVE_SESSION_BYTES` (paridad con `backup.ts:559`), JSON válido, búsqueda **recursiva** de claves prohibidas (`__proto__`, `constructor`, `prototype`), `schema_version === 1` e intervalo `-LIVE_SESSION_FUTURE_SKEW_MS <= nowMs - saved_at_ms <= LIVE_SESSION_TTL_MS`.
    *   **Comprobaciones de `preferences` e identidad**: `sound_enabled`, `vibration_enabled` y `voice_enabled` booleanos; `session_id` y `plan_generated_at` no vacíos tras `.trim()` (`timer_state.plan_generated_at === plan.generated_at`); `level_executed` en `1..3`; y `check_in_id` / `equipment_profile_id` no vacíos tras `.trim()` cuando estén definidos (paridad con `database.ts:797-816`).
    *   **Comprobaciones de invariantes temporales de `timer_state`**: `status` válido; `paused_from` (`'preparing' | 'running'`) no nulo si y solo si `status === 'paused'`; `(status === 'ready' || status === 'ceiling_reached') => items[current_index].planned_block.phase === 'main_event'`; `segment_started_at_ms` válido con `isValidEpochMs` si y solo si `status === 'preparing' | 'running'` (`null` en el resto); `accumulated_ms` finito `>= 0`; `halfway_cue_fired` booleano; `last_countdown_cue_sec` `null` o entero `1..5`; `started_at_ms` válido; y `finished_at_ms` válido si y solo si `status === 'completed' | 'ended_early'` (`null` en el resto).
    *   **Secuencia exacta de validación y saneamiento por `item[i]` y `plan`**:
        1.  Verificar `plan` objeto plano, `plan.rhythm` objeto plano, `items.length >= 1`, `current_index` entero en `[0, items.length - 1]`, `plan.blocks.length === items.length`, `plan.traces.length === items.length` y `plan.effective_level === timer_state.level_executed`.
        2.  Para cada índice `i`: verificar que `planned_block`, `plan.blocks[i]` y `items[i].trace` son objetos planos con `phase ∈ SESSION_PHASES`, `exercise_id` no vacío idéntico entre los tres, `phase` idéntica entre los tres, `stopping_criterion ∈ STOPPING_CRITERIA` idéntico entre `planned_block` y `plan.blocks[i]` (`GeneratedBlockTrace` no tiene `stopping_criterion`), `planned_duration_sec` finito `> 0` tanto en `planned_block` como en `plan.blocks[i]`, campos válidos de `trace` (`slot_label`, `selection_source` validado contra un `ReadonlySet<string>` local tipado frente a `BlockSelectionSource` sin importar `components/sessionMeta.ts`, `triggered_by_zones`, `reason` y `substituted_from_id` opcional no vacío tras `.trim()`), y campos opcionales de `WorkoutBlock` en paridad con `database.ts:615-647` (`substituted_from_id` string no vacío tras `.trim()`, `adaptation_note` string, `rpe` entero `1..10`, `completed` booleano cuando existan).
        3.  Rechazar si `outcome !== null` y (`!isPlainObject(outcome)` o `typeof outcome.completed !== 'boolean'` o `typeof outcome.actual_duration_sec !== 'number' || !Number.isFinite(outcome.actual_duration_sec) || outcome.actual_duration_sec < 0`).
        4.  Acotar `sanitizedPlannedSec = clampSafeBlockDuration(planned_block.planned_duration_sec, planned_block.stopping_criterion)`, sincronizar `planned_block.planned_duration_sec` y `plan.blocks[i].planned_duration_sec`, recalcular `plan.estimated_duration_sec` y acotar `outcome.actual_duration_sec` a `Math.min(sanitizedPlannedSec, Math.round(outcome.actual_duration_sec))`. Al terminar el bucle, acotar `timer_state.accumulated_ms` contra el `targetMs` post-saneamiento del bloque `items[current_index]` para todos los estados `'preparing' | 'running' | 'paused' | 'ceiling_reached'` (`getPrepDurationSec(phase) * 1000` si `'preparing'` o `paused_from === 'preparing'`; `planned_duration_sec * 1000` si `'running'`, `paused_from === 'running'` o `'ceiling_reached'`), y normalizar `accumulated_ms = 0` si `status` es `'ready' | 'completed' | 'ended_early'`.
    *   Ante cualquier corrupción o caducidad, elimina la clave (`clearLiveSessionSnapshot`) y devuelve `null`.
4.  **Hidratación consolidada en pausa segura (`hydrateRecoveredSession(snapshot): HuntSessionState`)**:
    *   Si `timer_state.status === 'running' || timer_state.status === 'preparing'`: calcula `targetMs = (status === 'preparing' ? getPrepDurationSec(currentItem.planned_block.phase) : currentItem.planned_block.planned_duration_sec) * 1000` y `consolidatedMs = timer_state.accumulated_ms + (timer_state.segment_started_at_ms !== null ? Math.max(0, snapshot.saved_at_ms - timer_state.segment_started_at_ms) : 0)`.
    *   Si `status === 'running' && currentItem.planned_block.phase === 'main_event' && consolidatedMs >= targetMs`: devuelve `{ ...timer_state, status: 'ceiling_reached', paused_from: null, segment_started_at_ms: null, accumulated_ms: targetMs }`.
    *   Si `status === 'preparing' && consolidatedMs >= targetMs`: devuelve `{ ...timer_state, status: 'paused', paused_from: 'running', segment_started_at_ms: null, accumulated_ms: 0, halfway_cue_fired: false, last_countdown_cue_sec: null }` (evita reanudar en `00:00` con `"Go"` inmediato sin aviso).
    *   En el resto de casos activos: devuelve `{ ...timer_state, status: 'paused', paused_from: timer_state.status, segment_started_at_ms: null, accumulated_ms: Math.min(targetMs, consolidatedMs) }`.
    *   Si `timer_state.status` es `'paused'`, `'ready'`, `'ceiling_reached'`, `'completed'` o `'ended_early'`: devuelve `timer_state` intacto con `segment_started_at_ms: null`.
5.  **Invalidación determinista tras `'replace'`, guardado manual y degradación a memoria**:
    *   `TodaySessionPage` evalúa `loadLiveSessionSnapshot(Date.now())` únicamente cuando `hasLoadedHistory === true`, borrando silenciosamente la instantánea si su `session_id` ya figura en `recentSessions`. Además, al guardar exitosamente desde el formulario manual (`handleSaveSession`), si la instantánea pendiente (`const pendingSnap = recoverableSnapshot ?? loadLiveSessionSnapshot(Date.now())`) existe y coincide en `pendingSnap.plan.generated_at === plan.generated_at`, llama a `clearLiveSessionSnapshot()` y `setRecoverableSnapshot(null)` evitando registros duplicados tras usar **"Volver a Hoy (mantener recuperación)"**.
    *   Cuando `EquipmentBackupPage` completa `importDatabaseBackup(..., 'replace')`, invoca `clearLiveSessionSnapshot()` y `onBackupReplaced?.()` **inmediatamente antes de** `await onRefreshProfiles()`, incrementando `backupReplaceRevision` en `App.tsx`.
    *   Toda interacción con `localStorage` va envuelta en `try/catch`, degradando limpiamente a memoria ante `SecurityError`, `QuotaExceededError` o navegación privada estricta.

### 7. Interfaz "Entreno al Aire Libre" y Coordinación con Etapa 2

#### 7.1 Metadatos y Formateo de Cronómetro (`origo-app/src/components/sessionMeta.ts`)

*   Exporta `formatClockMmSs(seconds: number): string` (negativos/no finitos → `'00:00'`; positivos finitos redondeados con `Math.round` → `'MM:SS'`) y `HUNT_STATUS_LABELS: Record<HuntTimerStatus, string>` con las 7 etiquetas en español.

#### 7.2 Cronómetro Fullscreen (`origo-app/src/components/HuntTimerOverlay.tsx`, `fixed inset-0 z-40`)

*   **Contención visual, scroll, ciclo `<StrictMode>` y sincronización imperativa**:
    *   Fondo oscuro sólido (`bg-neutral-950`), `role="dialog"`, `aria-modal="true"`, `aria-label="Cronómetro de Caza en vivo"`, traslado de foco al contenedor/primer control interactivo al montar (restaurando el foco al elemento previo al cerrar), prop `isBackgroundInert?: boolean` (`currentModalExercise !== null` para aplicar `inert` mientras `ExerciseDetailModal` en `z-50` esté abierto encima) y bloqueo `document.body.style.overflow = 'hidden'` respaldado por limpieza defensiva en `TodaySessionPage`.
    *   Lee bloques y trazas exclusivamente de `state.items` y `state.level_executed` (nunca accede a `plan.rhythm.*` ni `plan.traces[i]` sin validar tras una recuperación).
    *   Crea `const controller = createOutdoorFeedbackController({ onVoiceSupportChange: setVoiceSupported })` dentro de `useEffect`, sincroniza inmediatamente `setVoiceSupported(controller.isVoiceSupported())` y `setVibrationSupported(controller.isVibrationSupported())` (iOS Safari, Firefox y reanudaciones donde `voiceschanged` no vuelve a dispararse), guarda la instancia en `controllerRef` (con `controller.dispose()` en cleanup para `<StrictMode>`) y mantiene `isMountedRef` mediante `useEffect(() => { isMountedRef.current = true; return () => { isMountedRef.current = false } }, [])`.
    *   Mantiene estado de reloj `clockNowMs` (actualizado con `setClockNowMs(now)` en cada tick de `250 ms`, `visibilitychange` y `applyTransition` para re-renderizar `MM:SS` entre cues aunque `tickHuntSession` devuelva la misma referencia `state`), refs síncronas `stateRef` y `preferencesRef` actualizadas en el propio punto de mutación (`stateRef.current = result.state` dentro de `applyTransition`; `preferencesRef.current = nextPrefs` en los toggles de preferencias, nunca diferidas únicamente a `useEffect`), estado `hasRecoverySnapshot: boolean` alimentado por el retorno de `saveLiveSessionSnapshot`, y ref imperativa `isPersistedRef` (fijada en `true` síncronamente al recibir `{ ok: true }` de `onPersistSession` o al entrar en `'skipped_empty'`) que protege toda escritura a `localStorage`.
*   **Flujo único `applyTransition(result: HuntTransitionResult, nowMs: number)`**:
    *   El `setInterval(250 ms)` se activa **únicamente** mientras `status === 'preparing' || status === 'running'` (actualizando `setClockNowMs(now)` en cada tick y evitando despertares de CPU en `'ready'`, `'paused'`, `'ceiling_reached'` y cierre). Tanto este ciclo + `visibilitychange` (`tickHuntSession`) como **todos** los handlers de botón del usuario (`beginBlockCountdown`, `startBlockNow`, `pauseHuntSession`, `resumeHuntSession`, `completeCurrentBlock`, `skipCurrentBlock`, `endSessionEarly`) pasan por `applyTransition(result, nowMs)` (invocando síncronamente `unlockOutdoorAudio()` en cada `onClick`; en el primer gesto interactivo cuando `preferencesRef.current.voice_enabled && voiceSupported && !hasWarmedVoiceRef.current`, invoca `controllerRef.current?.warmupVoice()` **únicamente si `result.cues.length === 0`** y marca `hasWarmedVoiceRef.current = true` en ambas ramas).
    *   Actualización y avisos: asigna síncronamente `const prev = stateRef.current; stateRef.current = result.state`, actualiza `setState(result.state)` y `setClockNowMs(nowMs)`, invoca `controllerRef.current?.playCues(result.cues, preferencesRef.current)` y actualiza el destello visual transitorio (`role="status"`, `aria-live="polite"`: `block_start` → `"¡GO!"`, `block_next` / `phase_change` → `"SIGUIENTE"`, `main_ceiling_reached` / `session_complete` → `"FINALIZADO"`, `halfway_switch_side` → `"CAMBIO DE LADO"`, ticks → `"5".."1"`) con auto-limpieza tras `1400 ms` (reiniciada en cada nuevo cue y limpiada al desmontar).
    *   Guarda y persistencia discreta: arma la guarda anti-doble-toque de `400 ms` sobre el botón primario ante **cualquier** cambio en `(result.state.status, result.state.current_index)` (manual o automático); si `!isPersistedRef.current`, no entra en `'skipped_empty'` y `result.state.status !== prev.status || result.state.current_index !== prev.current_index || result.state.segment_started_at_ms !== prev.segment_started_at_ms`, escribe la instantánea discreta en `localStorage` y actualiza `setHasRecoverySnapshot(saved)`.
    *   Ciclo de visibilidad: en `visibilitychange -> hidden` y `pagehide`, solo si `!isPersistedRef.current` y la sesión sigue sin persistir, guarda instantánea discreta leyendo `stateRef.current` y `preferencesRef.current` (actualizando `hasRecoverySnapshot`); en `visibilitychange -> visible`, llama a `unlockOutdoorAudio()`, ejecuta primero `applyTransition(tickHuntSession(stateRef.current, now), now)` y **después** comprueba `stateRef.current.status` para invocar `acquireWakeLock()` **únicamente** si sigue en `'preparing' | 'ready' | 'running' | 'ceiling_reached'`.
*   **Cabecera y panel central**:
    *   Cabecera: nivel efectivo, fase actual (`SESSION_PHASE_LABELS`), progreso `Bloque X/Y` con barra de 3 fases, conmutadores **Sonido**, **Voz** (opt-in; `disabled={!voiceSupported}`, `aria-pressed={voiceSupported && preferences.voice_enabled}`, asignando síncronamente `preferencesRef.current = nextPrefs`, invocando `warmupVoice()` al activarlo y guardando instantánea si `!isPersistedRef.current`) y **Vibración** (`min-h-11 min-w-11`, `disabled={!vibrationSupported}`, `aria-pressed={vibrationSupported && preferences.vibration_enabled}`, asignando síncronamente `preferencesRef.current = nextPrefs` y guardando instantánea si `!isPersistedRef.current`), y botón **"Salir"**.
    *   Panel central: nombre del ejercicio (`exercise?.name ?? currentBlock.exercise_id`), equipamiento, traza de sustitución/adaptación si existe, numerales de gran tamaño `MM:SS` (`formatClockMmSs`, `tabular-nums`, `text-7xl sm:text-8xl`), destello de cuenta atrás/señal, distintivo de estado (`HUNT_STATUS_LABELS`), tarjeta de **Criterio de Parada** (`STOPPING_CRITERION_LABELS`) y vista previa del próximo bloque en `'preparing'` / `'ready'` / `'ceiling_reached'`.
    *   Accesos rápidos: **"Ver pasos"** (`min-h-12`, pausa automáticamente si `'running'`/`'preparing'` vía `applyTransition` antes de `onInspectExercise`) y **"Referencia Freeletics"** cuando `Boolean(exercise?.freeletics_term)` (si estaba en `'running'`/`'preparing'`, pausa vía `applyTransition` —que ya persiste la instantánea—; si ya estaba en `'ready'`/`'paused'`/`'ceiling_reached'` y `!isPersistedRef.current`, guarda explícitamente una instantánea fresca con `stateRef.current` y `preferencesRef.current` sin escritura duplicada al pulsar `buildFreeleticsSearchUrl`, junto a botón de copia offline con respaldo manual `<input readOnly>` de `ExerciseDetailModal.tsx:99-111, 371-386`).
*   **Matriz exacta de controles inferiores (manos sudadas)**: botón primario (`min-h-16 w-full text-lg font-black`, protegido por la guarda anti-doble-toque de `400 ms`) y fila secundaria (`grid-cols-2`, `min-h-12`).

    | Estado (`status`, `paused_from`) | Botón primario (`min-h-16`) | Secundario 1 (`min-h-12`) | Secundario 2 (`min-h-12`) |
    | :--- | :--- | :--- | :--- |
    | `'ready'` (solo `main_event`) | **"Empezar bloque (5 s)"** (`beginBlockCountdown`) | **"Empezar ya"** (`startBlockNow`) | **"Saltar bloque"** (`skipCurrentBlock`) |
    | `'preparing'` (`8 s` Fases 1 y 3; `5 s` `main_event`) | **"Empezar ya"** (`startBlockNow`) | **"Pausar"** (`pauseHuntSession`) | **"Saltar bloque"** (`skipCurrentBlock`) |
    | `'running'` | **"Siguiente / Terminar bloque"** (`completeCurrentBlock`) | **"Pausar"** (`pauseHuntSession`) | **"Saltar bloque"** (`skipCurrentBlock`) |
    | `'paused'` (`paused_from === 'preparing'`) | **"Reanudar cuenta atrás"** (`resumeHuntSession`) | **"Empezar ya"** (`startBlockNow`) | **"Saltar bloque"** (`skipCurrentBlock`) |
    | `'paused'` (`paused_from === 'running'`) | **"Reanudar"** (`resumeHuntSession`) | **"Terminar bloque"** (`completeCurrentBlock`) | **"Saltar bloque"** (`skipCurrentBlock`) |
    | `'ceiling_reached'` | **"Siguiente / Terminar bloque"** (`completeCurrentBlock`) | **"Pausar"** (`disabled`) | **"Saltar bloque"** (`skipCurrentBlock`) |

*   **Diálogo contextual de salida anticipada (`OQ3b`)**:
    *   Al pulsar **"Salir"**, invoca primero `pauseHuntSession` vía `applyTransition` siempre que `status === 'running' || status === 'preparing'` (evitando que un tick de `250 ms` alcance `00:00` y autoguarde mientras el diálogo está abierto) y aplica `inert={showExitDialog}` al contenedor principal del cronómetro detrás del diálogo interno. La tecla `Escape` cierra el diálogo solo cuando `!isBackgroundInert`.
    *   Si `hasCompletedMainEventBlock(state) === false`: ofrece **"Volver al cronómetro"** o **"Descartar sin guardar"** (fija `isPersistedRef.current = true`, limpia `localStorage`, fija `hasRecoverySnapshot = false`, llama a `suspendOutdoorAudio()` e invoca `onExitOverlay()`, sin escribir en Dexie).
    *   Si `hasCompletedMainEventBlock(state) === true`: ofrece **"Guardar sesión parcial"** (`endSessionEarly` → pasa a cierre y dispara autoguardado), **"Descartar sin guardar"** o **"Volver al cronómetro"**.
*   **Ciclo de autoguardado y cierre**:
    *   Al entrar en `'completed' | 'ended_early'`, reemplaza por completo el layout activo (incluyendo la barra superior **"Salir"** y el diálogo de salida anticipada) por `HuntClosingView`, y deriva `finishedIso = new Date(state.finished_at_ms!).toISOString()`.
    *   En efecto protegido por `autoSaveTriggeredForSessionIdRef` + `isMountedRef` y serializado con `isPersistingRef`:
        *   Si `!shouldAutoSaveOnCompletion(state)` → fija síncronamente `isPersistedRef.current = true`, llama inmediatamente a `clearLiveSessionSnapshot()`, fija `setHasRecoverySnapshot(false)` y `autoSaveStatus = 'skipped_empty'`.
        *   Si `readOnlyMode` → verifica/refresca `setHasRecoverySnapshot(saveLiveSessionSnapshot(...))` y fija `autoSaveStatus = 'readonly'`.
        *   En caso contrario → fija `autoSaveStatus = 'saving'`, invoca `onPersistSession(buildWorkoutSessionLogInput(state, finishedIso))` y, si devuelve `{ ok: true }`, fija síncronamente `isPersistedRef.current = true`, llama inmediatamente a `clearLiveSessionSnapshot()`, fija `setHasRecoverySnapshot(false)` y pasa a `'saved'` (o si falla, verifica/refresca `setHasRecoverySnapshot(saveLiveSessionSnapshot(...))` y pasa a `'error'` con `saveError`).
    *   Si `onPersistSession` devuelve `{ ok: false, error }` dentro de `onSaveAdjustments` desde `'saved'`: mantiene `autoSaveStatus === 'saved'`, fija `hasSavedAdjustments = false` y asigna `saveError` (sin degradar a `'error'`).
    *   Renderiza `HuntClosingView` pasando `hasRecoverySnapshot`, `onCloseAndReturn` (`suspendOutdoorAudio()` + `onExitOverlay()`, usado en `'saved'`), `onExitKeepingSnapshot` (`suspendOutdoorAudio()` + `onExitOverlay()` **sin** borrar `localStorage`, usado en `'error'` y `'readonly'` solo cuando `hasRecoverySnapshot === true`), y `onDiscardUnsaved` (`isPersistedRef.current = true` + `clearLiveSessionSnapshot()` + `setHasRecoverySnapshot(false)` + `suspendOutdoorAudio()` + `onExitOverlay()`).

#### 7.3 Subvista de Cierre Editable (`origo-app/src/components/HuntClosingView.tsx`, `OQ1`, `OQ5`, `OQ6`)

*   Muestra resumen real de ejecución (hora/fecha local formateada desde `finishedIso`, duración real total, bloques completados y saltados por fase, estado de `completed_decompression`), alerta `role="alert"` siempre que `saveError !== null` (tanto en `'error'` como en `'saved'`), deshabilita **todos** los botones de acción (**"Guardar ajustes"**, **"Reintentar guardado"**, **"Volver a Hoy (mantener recuperación)"**, **"Descartar y volver a Hoy"** y **"Volver a Hoy"**) mientras `isUpdating === true || autoSaveStatus === 'saving'`, y evalúa `autoSaveStatus` en orden estricto de precedencia:
    1.  `'skipped_empty'` (prioridad absoluta sobre `readOnlyMode`): aviso biológico diferenciado por nivel (**Nivel 3 (*La Caza*)**: sin bloques completados en el Evento Principal para evitar un bloqueo falso de `48–72 h`; **Nivel 2**: sin bloques completados en el Evento Principal para evitar distorsionar la fatiga acumulada y los días activos consecutivos; **Nivel 1**: sin bloques completados en la sesión), sin formulario de guardado y únicamente botón **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
    2.  `'saved'`: confirmación de registro guardado en IndexedDB (`'steady'` inicial, o `"Ajustes actualizados"` tras `hasSavedAdjustments === true`), alerta `role="alert"` si falla un upsert posterior (`saveError !== null`), botón **"Volver a Hoy"** (`onCloseAndReturn`), y formulario editable habilitado para múltiples upserts consecutivos (si `readOnlyMode === true` sobreviene tras haber guardado, mantiene la confirmación y **"Volver a Hoy"** deshabilitando únicamente ediciones adicionales con aviso de solo lectura, nunca ofreciendo **"mantener recuperación"**).
    3.  `'readonly'` (o estado no guardado con `readOnlyMode === true`): aviso explícito de modo solo lectura y formulario deshabilitado; si `autoSaveStatus === 'readonly' && !readOnlyMode` (recuperación transitoria del almacenamiento sin salir del cierre), muestra también **"Reintentar guardado"** (`onRetryAutoSave`); ofrece **"Volver a Hoy (mantener recuperación)"** (`onExitKeepingSnapshot`) **únicamente si `hasRecoverySnapshot === true`** (si `hasRecoverySnapshot === false`, oculta ese botón y muestra aviso explícito de que el almacenamiento temporal tampoco está disponible y salir descartará la sesión), además de **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
    4.  `'saving'`: indicador de guardado en curso con todos los botones de acción deshabilitados hasta finalizar.
    5.  `'error'`: alerta con `saveError`, **"Reintentar guardado"** (`onRetryAutoSave`), formulario habilitado con **"Guardar ajustes"** (promueve a `'saved'`, fija `isPersistedRef.current = true` y limpia `localStorage` si triunfa), **"Volver a Hoy (mantener recuperación)"** (`onExitKeepingSnapshot`) **únicamente si `hasRecoverySnapshot === true`** (con aviso explícito de almacenamiento temporal no disponible cuando sea `false`) y **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
*   **Captura opcional de repeticiones por ejercicio en el formulario (`OQ6`)**:
    *   Filtra los bloques completados de `state.items` con `isRepBasedBlock(exercise, item.planned_block.phase) === true`.
    *   Si existe `>= 1` bloque elegible: muestra la subsección **"Repeticiones por ejercicio (opcional)"** con micro-copia *"Estimular, No Aniquilar"* y un campo numérico (`1–500`, `inputMode="numeric"`, validación inline) por cada bloque completado por repeticiones (nunca en estiramientos, movilidad, Fase 1, Fase 3 ni `TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS`).
    *   **Reglas booleanas exactas de sincronización y envío**:
        *   `hasAnyBlockRepsInput = eligibleBlocks.some((b) => (blockRepsInputs[b.planned_block.exercise_id] ?? '').trim() !== '')`: en cuanto cualquier campo por ejercicio contenga texto no vacío (válido o inválido), el campo global `main_event_reps` permanece deshabilitado y `manualRepsError` se oculta/ignora. Sin errores por bloque, evalúa `resolveHuntMainEventReps(state, parsedBlockReps, null)`: si `main_event_reps !== null` muestra ese total (más nota inline si `raw_sum > 500`); si `main_event_reps === null` (sesión mixta o anotación parcial `< REP_THRESHOLDS_BY_LEVEL[state.level_executed].high`) muestra `'—'`, añade aviso informativo (*"Suma parcial/mixta por ejercicio (`<raw_sum>` rep.): no aplica ajuste global de fatiga"*) y envía `main_event_reps: null` junto a `block_reps: parsedBlockReps`; mientras haya error por bloque muestra `'—'`.
        *   Cuando `hasAnyBlockRepsInput === false` (o la sesión solo tuvo ejercicios temporales/isométricos): mantiene habilitado el campo opcional global **"Repeticiones totales acumuladas del Evento Principal (1–500, opcional)"** con la misma validación y micro-copia *"Estimular, No Aniquilar"* de `SessionPlanView`.
        *   `hasFormValidationError = hasBlockRepsError || (!hasAnyBlockRepsInput && manualRepsError !== null)`: deshabilita **"Guardar ajustes"** siempre que `hasFormValidationError || isUpdating || autoSaveStatus === 'saving' || readOnlyMode`.
    *   Junto a las repeticiones: `post_session_feeling` (inicial `'steady'`), `session_rpe` global (`1–10` + **"Quitar RPE"**) y `notes` (`<= 1000` caracteres).

#### 7.4 Coordinación de Vistas y Navegación (`origo-app/src/components/SessionPlanView.tsx`, `origo-app/src/pages/TodaySessionPage.tsx`, `origo-app/src/pages/EquipmentBackupPage.tsx`, `origo-app/src/App.tsx`)

*   **`origo-app/src/components/SessionPlanView.tsx`**: añade el botón **"Iniciar Cronómetro de Caza"** (Nivel 3) / **"Iniciar Sesión en Vivo"** (Niveles 1–2), oculto en Nivel 0 (*Hibernación*) y deshabilitado si `isSaved === true || isStale === true || isSaving === true` (indicando regenerar si `isStale`). Mantiene intacto el formulario manual mientras `!isSaved`.
*   **`origo-app/src/pages/TodaySessionPage.tsx`**:
    *   Envuelve el contenido estándar de la página en un contenedor con `inert={activeLiveSession !== null}`, renderizando `HuntTimerOverlay` (con `isBackgroundInert={currentModalExercise !== null}`) y `ExerciseDetailModal` como hermanos externos; memoiza `closeModal` con `useCallback` y aplica limpieza defensiva `document.body.style.overflow = ''` cuando `!activeLiveSession && modalStack.length === 0`.
    *   Refactoriza `loadHistory` (`TodaySessionPage.tsx:136-170`) para capturar `const seq = ++historyLoadSeqRef.current` al inicio, mover `if (readOnlyMode)` **dentro** de `try { ... } catch { ... } finally { if (!cancelled && seq === historyLoadSeqRef.current) setHasLoadedHistory(true) }` (protegiendo contra la carrera de `<StrictMode>` donde el Montaje 1 cancelaría con `recentSessions = []`), y actualizar `previewNowIso` de forma monótona. Tanto `handlePersistLiveSession` (usando `payload.date`) como `handleSaveSession` (usando su `confirmIso` local, pues `SessionSavePayload` no tiene `.date`) capturan `const seq = ++historyLoadSeqRef.current`, protegen `setRecentSessions` y `setHasLoadedHistory(true)` con `seq === historyLoadSeqRef.current` tras su recarga/fallback, y actualizan `previewNowIso` de forma estrictamente monótona frente a `prev` (`setPreviewNowIso((prev) => new Date(Math.max(Date.parse(prev), Date.now(), Date.parse(savedIso))).toISOString())`).
    *   Cuando `handleSaveSession` persiste con `{ ok: true }`, comprueba `const pendingSnap = recoverableSnapshot ?? loadLiveSessionSnapshot(Date.now())`; si `pendingSnap !== null && pendingSnap.plan.generated_at === plan.generated_at`, llama a `clearLiveSessionSnapshot()` y `setRecoverableSnapshot(null)` impidiendo registros duplicados tras usar **"Volver a Hoy (mantener recuperación)"**.
    *   Al iniciar o retomar sesión: pasa `onStartLiveTimer={handleStartLiveTimer}` a `<SessionPlanView />`, invoca `unlockOutdoorAudio()` síncronamente, fija `initialPreferences = { sound_enabled: true, vibration_enabled: true, voice_enabled: false }` en sesiones nuevas, pasa `checkInId: persistedCheckInId` y `equipmentProfileId: planEquipmentProfileId`, vuelca de inmediato la instantánea inicial en `localStorage` y notifica `onLiveSessionActiveChange(activeLiveSession !== null)` hacia `App.tsx`. En el banner de recuperación, **"Descartar"** ejecuta `clearLiveSessionSnapshot()` y `setRecoverableSnapshot(null)`.
    *   Al cambiar `backupReplaceRevision > 0`: cierra `activeLiveSession`, vacía `modalStack` y limpia `recoverableSnapshot`. En `handlePersistLiveSession`, captura `const sessionPlanGeneratedAt = activeLiveSession?.plan.generated_at` antes de `await` y marca `isSaved = true` únicamente cuando `plan !== null && sessionPlanGeneratedAt === plan.generated_at`. En el listado de últimas 5 sesiones muestra el desglose opcional de `parseSessionBlockReps(session.notes)` junto a `parsedNotes.user_notes` limpio.
*   **`origo-app/src/pages/EquipmentBackupPage.tsx`**: cuando `importDatabaseBackup(..., 'replace')` devuelve `{ ok: true }`, invoca `clearLiveSessionSnapshot()` y `onBackupReplaced?.()` **inmediatamente antes de** `await onRefreshProfiles()`.
*   **`origo-app/src/App.tsx`**: mantiene `backupReplaceRevision` (independiente de `historyRevision`) e `isLiveSessionActive`, aplica `inert={isLiveSessionActive}` en `<header>`, `disabled={isLiveSessionActive}` y guarda de `setActiveTab` en **los 5 botones interactivos** del `<header>` (los 2 botones de perfil y las 3 pestañas de `<nav>`), y protege `onOpenEquipmentTab` (`if (!isLiveSessionActive) setActiveTab('equipment')`) para impedir ocultar `<TodaySessionPage>` mientras el cronómetro está abierto.

## Alternatives Considered

### Alternativa A: Confirmación manual obligatoria antes de guardar o autoguardado directo sin pantalla de edición (`OQ1`)

*   **Ventajas**: exigir confirmación manual antes de escribir en Dexie evita guardar un `post_session_feeling` por defecto; por otro lado, autoguardar sin pantalla posterior reduce a cero los pasos al acabar la Fase 3.
*   **Inconvenientes**: esperar confirmación manual incumple el requisito del PRD de registro automático al concluir la descompresión si el usuario guarda el teléfono al oír el aviso final; omitir la pantalla de cierre impide registrar fatiga real (`fatigued`/`depleted`), `session_rpe`, repeticiones o notas tras Nivel 3 (*La Caza*).
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ1`): el autoguardado inmediato con `id` fijo y `'steady'` (modificador neutro `0`) seguido de pantalla de cierre editable con upsert idempotente garantiza que ninguna sesión completada se pierda y mantiene acceso completo a las señales de recuperación del motor de Etapa 2.

### Alternativa B: Espera manual uniforme en las 3 fases o auto-avance uniforme en las 3 fases (`OQ2`)

*   **Ventajas**: una regla idéntica en las 3 fases simplifica la máquina de estados (sin distinción de comportamiento entre `main_event` y fases de movilidad/descompresión).
*   **Inconvenientes**: exigir toque manual en `stalking_dns` y `feline_decompression` obliga a levantarse del suelo cada 45–60 s rompiendo la descarga parasimpática; auto-avanzar en `main_event` arranca el siguiente esfuerzo mientras el usuario camina hacia una barra, trineo o cuesta, distorsionando `actual_duration_sec` e induciendo prisa contraria a *"Estimular, No Aniquilar"*.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ2`): el modelo híbrido (auto-avance en Fases 1 y 3, espera manual en `main_event`) refleja la mecánica real de entrenamiento al aire libre.

### Alternativa C: Tiempo extra automático (`+00:01...`) o botón `"+30 s"` tras `00:00` en `main_event` (`OQ2b`)

*   **Ventajas**: permitiría contabilizar prolongaciones voluntarias del esfuerzo por encima de `planned_duration_sec` en bloques no elásticos cuando el usuario conserva frescura técnica.
*   **Inconvenientes**: contar tiempo extra automático mezcla segundos de ejercicio con el tiempo muerto de volver desde la barra o cuesta hasta el teléfono; añadir un botón `"+30 s"` añade una decisión extra bajo fatiga en Nivel 3 (*La Caza*) e incentiva prolongar esfuerzos máximos en contra de cortar con reserva vital.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ2b`): congelar estrictamente `actual_duration_sec = planned_duration_sec` al alcanzar `00:00` en `main_event` protege la exactitud de los tiempos registrados y cumple el criterio de tiempo máximo del PRD (§4.1).

### Alternativa D: Preparación unificada de `5 s` en las 3 fases o sin cuenta atrás previa en `main_event` (`OQ3a` y `OQ7`)

*   **Ventajas**: fijar `5 s` en todas las fases elimina la distinción `8 s` vs `5 s`; omitir la cuenta atrás de `5 s` tras pulsar **"Empezar bloque"** en `main_event` ahorra un paso antes de arrancar.
*   **Inconvenientes**: reducir a `5 s` la transición postural en el suelo durante Fases 1 y 3 recorta el margen para leer y recolocarse; arrancar `main_event` en `0 s` obliga a agarrar la barra o adoptar postura de sprint con el reloj ya descontando segundos.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ3a`/`OQ7`): `8 s` en Fases 1 y 3 (con `5, 4, 3, 2, 1 → Go` en los últimos `5 s`) más espera `'ready'` → `5 s` (`5, 4, 3, 2, 1 → Go`, saltable con **"Empezar ya"**) en `main_event` cubre ambos entornos sin restar segundos reales al esfuerzo.

### Alternativa E: Omitir bloques saltados al guardar parciales o descartar siempre al salir antes de Fase 3 (`OQ3b`)

*   **Ventajas**: filtrar `session.blocks` a solo bloques completados evitaría que `biologicalRhythm.ts` compute carga excéntrica sobre bloques no ejecutados; eliminar el guardado parcial reduciría botones en pantalla.
*   **Inconvenientes**: omitir bloques saltados destruye en IndexedDB y respaldos JSON la trazabilidad del plan prescrito frente a lo ejecutado para la analítica de Etapa 4; descartar siempre al salir tras `main_event` arriesga perder una sesión de Nivel 3 (*La Caza*) real y desactivar la ventana obligatoria de 48–72 h si el usuario olvida el formulario manual.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ3b`): el botón secundario **"Saltar bloque"** y el guardado parcial contextual (habilitado solo con `>= 1` bloque de `main_event` completado y conservando todos los bloques del plan) protegen el ritmo biológico de 48–72 h y la trazabilidad histórica sin tocar `biologicalRhythm.ts`.

### Alternativa F: Estado estrictamente en memoria, `sessionStorage` o tabla dedicada en Dexie v2 (`OQ4`)

*   **Ventajas**: estado en memoria evita serialización; `sessionStorage` limita el alcance a la pestaña; una tabla en Dexie v2 centralizaría el estado en IndexedDB.
*   **Inconvenientes**: un estado solo en memoria se pierde si el sistema operativo recarga la pestaña al abrir un enlace externo de Freeletics en YouTube o recibir una llamada; `sessionStorage` suele borrarse en PWAs instaladas (`display: standalone`) al cambiar de aplicación; añadir una tabla en Dexie obligaría a subir `OrigoDatabase` a `version(2)` y modificar la capa de migración/respaldo.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ4`): una instantánea versionada en `localStorage` (`origo:live-session:v1`, TTL de `4 h`, escrita al iniciar, en transiciones discretas y al pasar a segundo plano, limpiada al persistir e invalidada en importación `'replace'`) ofrece recuperación real en PWA móvil sin alterar Dexie v1 ni `backup.ts` v1.

### Alternativa G: Captura de RPE o repeticiones durante la ejecución en vivo, o añadir `reps` a `WorkoutBlock` en `domain.ts` (`OQ5` y `OQ6`)

*   **Ventajas**: capturar RPE o repeticiones justo al cortar cada bloque reduciría el olvido tras la Fase 3; añadir `reps` directamente a `WorkoutBlock` en `domain.ts` evitaría un marcador en `notes`.
*   **Inconvenientes**: introducir teclados numéricos o filas de 10 botones entre bloques al aire libre con manos sudadas añade fricción y toques accidentales; modificar `WorkoutBlock` en `domain.ts` rompería la restricción de mantener inmutables `domain.ts`, Dexie `version(1)` y `backup.ts` `schema_version: 1`.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ5`/`OQ6`): capturar RPE global y repeticiones opcionales por ejercicio elegible exclusivamente en `HuntClosingView`, codificándolas en `WorkoutSessionLog.notes` vía extensión retrocompatible de `sessionIntensity.ts`, preserva la ergonomía exterior y la compatibilidad v1.

### Alternativa H: Archivos de audio estáticos (`.mp3`/`.wav`) precacheados por el Service Worker o prescindir de voz local (`OQ7`)

*   **Ventajas**: archivos pregrabados evitan depender de voces del SO; prescindir totalmente de `speechSynthesis` simplifica `outdoorFeedback.ts`.
*   **Inconvenientes**: los archivos estáticos añaden peso binario al precaché PWA y mantenimiento de activos; sin voz opcional, el usuario debe memorizar patrones de tonos para distinguir `Go`, `Siguiente` y `Finalizado` sin mirar la pantalla.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ7`): combinar síntesis Web Audio siempre disponible + vibración + etiquetas visuales grandes con voz estrictamente local opcional (`window.speechSynthesis` con `voice.localService === true`, opt-in) entrega guías verbales offline sin activos binarios ni peticiones de red.

### Alternativa I: Reloj en Web Worker dedicado frente a cálculo puro por marcas epoch `nowMs` en hilo principal

*   **Ventajas**: evita el throttling de `setInterval` a `1000 ms` en pestañas de escritorio en segundo plano.
*   **Inconvenientes**: en navegadores móviles el sistema operativo suspende igualmente el proceso/worker al apagar la pantalla o cambiar de app, introduce serialización `postMessage` y configuración extra de empaquetado Vite/PWA sin aportar precisión adicional sobre el cálculo por diferencias de marcas epoch.
*   **Motivo de descarte**: Descartada (compromiso técnico de arquitectura): derivar los tiempos de `nowMs - segment_started_at_ms` en la máquina pura `huntTimer.ts` con ticks de `250 ms` + evento `visibilitychange` ofrece exactitud sin deriva y menor complejidad operativa.

## Non-Functional Requirements

*   **Determinismo y pureza (`origo-app/src/engine/huntTimer.ts` y `origo-app/src/engine/sessionIntensity.ts`)**: ninguna importación de React, DOM, Dexie ni `origo-app/src/db/`, ni llamadas a `Date.now()`, `new Date()`, `Math.random()`, `window.` o `document.`. Toda transición depende exclusivamente de `(state, nowMs)`, el codec `[origo:block_reps v=1 ...]` opera en tiempo estrictamente lineal `O(n)` sin ReDoS, y ambos módulos superan la prueba estática existente en `origo-app/src/engine/workoutGenerator.test.ts`.
*   **Operación 100 % Offline-First y cero peticiones de red**: la ejecución completa, la síntesis sonora (Web Audio API), la voz local opt-in (`window.speechSynthesis` restringida a `voice.localService === true`), la vibración, la recuperación en `localStorage` y el autoguardado en IndexedDB operan íntegramente en modo avión sin archivos de audio externos ni telemetría. El único enlace externo opcional es la referencia Freeletics, claramente etiquetada como *(requiere conexión)* y acompañada de copia offline con respaldo manual.
*   **Exactitud temporal sin deriva bajo suspensión móvil**: los tiempos visibles y registrados (`actual_duration_sec`) se derivan siempre de marcas epoch (`nowMs - segment_started_at_ms`), nunca de contar intervalos `setInterval`. Los saltos largos en segundo plano completan como máximo el bloque que ya estaba en `'running'` y nunca auto-completan un bloque que seguía en `'preparing'`, congelando en pausa segura sin ráfagas de avisos ni falsos autoguardados en cadena.
*   **Compatibilidad estricta de datos v1**: `origo-app/src/types/domain.ts`, `OrigoDatabase` (`version(1)`) y `origo-app/src/db/backup.ts` (`schema_version: 1`) permanecen sin cambios; toda sesión autoguardada o ajustada (con o sin `block_reps`) pasa `parseAndValidateBackup` sin errores y conserva intactas las salidas de `parseSessionIntensityNotes` en Etapa 2.
*   **Ergonomía al aire libre y accesibilidad**: contraste alto sobre fondo oscuro sólido (`bg-neutral-950`), numerales `tabular-nums` de gran tamaño, destellos visuales claros (`"5".."1"`, `"¡GO!"`, `"SIGUIENTE"`, `"FINALIZADO"`), controles secundarios `>= 44 px` (`min-h-11` / `min-h-12`), botón principal sobredimensionado (`min-h-16`), aislamiento completo de foco (`inert` en `<header>`, en el cuerpo de `TodaySessionPage` y en `HuntTimerOverlay` mientras `ExerciseDetailModal` esté encima, traslado inicial y restauración de foco), atributos ARIA (`aria-label`, `aria-pressed`, `aria-live="polite"`, `role="dialog"`, `aria-modal="true"`, `role="status"`, `role="alert"`) y cierre de modal por `Escape`.
*   **Idempotencia bajo React 19 `<StrictMode>` y dobles toques**: cada sesión en vivo asigna un `session_id` fijo al iniciarse y serializa las llamadas a `onPersistSession` (`isPersistingRef`) reutilizando `session_id` y `finishedIso` en el autoguardado y en cada upsert de ajustes; el botón primario aplica una guarda de `400 ms` ante cualquier cambio en `(state.status, state.current_index)` (manual o automático).

## Risks & Limits

| Riesgo / Límite | Impacto | Mitigación en Etapa 3 |
| :--- | :--- | :--- |
| **Política de autoplay de Web Audio API en iOS Safari, Chrome Android y React 19 `<StrictMode>`** | Si `AudioContext` se crea fuera de un gesto síncrono o se suspende en el cleanup de `<StrictMode>`, toda la Fase 1 manos libres quedaría silenciada. | `TodaySessionPage` invoca `unlockOutdoorAudio()` síncronamente en el `onClick` de **"Iniciar Cronómetro de Caza"** y **"Retomar sesión en curso"**; `controller.dispose()` nunca llama a `ctx.suspend()` ni `ctx.close()` (solo `suspendOutdoorAudio()` al salir definitivamente del overlay), `playCues` reanuda oportunistamente `'suspended'`/`'interrupted'` y `outdoorFeedback.test.ts` verifica estas garantías en Vitest. |
| **Voces en la nube, latencia o interrupción de `AVAudioSession` en `window.speechSynthesis` (`OQ7`)** | Voces con `localService === false` harían peticiones de red; en iOS Safari `speechSynthesis` puede interrumpir `AudioContext` si se activa por defecto. | `outdoorFeedback.ts` sincroniza soporte inicial en montaje más `voiceschanged` vía `onVoiceSupportChange`, **exige** `voice.localService === true && lang.startsWith('es')` (cero llamadas TTS en la nube, cubierto por `outdoorFeedback.test.ts`), solo llama `cancel()` si `speaking` o `pending`, arranca `voice_enabled: false` (opt-in en 1 toque con `warmupVoice()` silencioso solo cuando `result.cues.length === 0`) y mantiene Web Audio + vibración + destello visual como canal principal. |
| **Ausencia de `navigator.vibrate` en iOS Safari y escritorio** | La llamada directa fallaría o lanzaría error si no se verifica soporte. | Detección `isVibrationSupported()` sincronizada al montar y envuelta en `try/catch` (verificada en `outdoorFeedback.test.ts`); el botón de vibración indica estado no disponible (`disabled={!vibrationSupported}`) sin afectar audio ni reloj. |
| **Revocación o fuga de `Wake Lock` en segundo plano / `<StrictMode>`** | Al volver de YouTube/Freeletics la pantalla se apagaría, o una promesa en vuelo tras `dispose()` filtraría un sentinel. | Listener `visibilitychange` en `HuntTimerOverlay` que readquiere `Wake Lock` al volver a `visible` solo en estados activos, y contador de generación monótono (`wakeLockGen`) + listener `'release'` (verificado en `outdoorFeedback.test.ts`) para liberar inmediatamente sentinels obsoletos. |
| **Suspensión prolongada en segundo plano durante `'preparing'` o Fases 1 y 3** | Un salto largo de reloj podría auto-completar un bloque no iniciado, recortar la preparación del siguiente bloque o disparar autoguardado falso con `completed_decompression: true`. | `tickHuntSession` ejecuta pasada única sin bucle `while`: congela en pausa segura con `cues: []` si el desvío desde `'preparing'` supera `PREP_TRANSITION_MAX_OVERSHOOT_MS` (`1_500 ms`) o `plannedSec`, completa como máximo el bloque que estaba en `'running'` y congela el siguiente con `cues: []` si el desvío supera `PREP_TRANSITION_MAX_OVERSHOOT_MS`; además pausa automáticamente al abrir **"Ver pasos"**, **"Referencia Freeletics"** o **"Salir"**. |
| **Sesión guardada con `'steady'` sin ajuste posterior (`OQ1`)** | Si el usuario cierra la app tras Fase 3 sintiéndose `'fatigued'` o `'depleted'`, la fatiga subjetiva queda en modificador `0`. | Compromiso aceptado en `OQ1`: `'steady'` evita falsos bonos (`-6`), la sesión y sus `actual_duration_sec` quedan protegidos en IndexedDB (activando `48–72 h`), `localStorage` se limpia al recibir `{ ok: true }` y la pantalla de cierre editable aparece al instante. |
| **Edición manual o corrupción del marcador `[origo:block_reps v=1 ...]` en respaldos JSON (`OQ6`)** | Entradas corruptas, marcadores vacíos o payloads largos podrían contaminar `user_notes` o causar lentitud en respaldos de hasta 5 MB. | Regex estrictamente lineal `O(n)` con cota `{0,1200}` (cubre el máximo válido de `1103` caracteres y marcadores vacíos corruptos), validación atómica todo-o-nada por marcador, tope de `16` entradas, rechazo de claves reservadas/duplicadas, eliminación incondicional de marcadores cerrados en `parseSessionIntensityNotes` y pruebas ReDoS en Vitest. |
| **Saltos elásticos de alta cadencia (`elastic-adumu-jumps`, `elastic-directional-pogos`) y sesiones mixtas/parciales en `main_event_reps` (`OQ6`)** | Contar 60–90 micro-saltos en 25–35 s eleva `main_event_reps` por encima del umbral `>= 50` de Nivel 3 (`biologicalRhythm.ts:38, 288-292`, hasta `+18` de ajuste en intensidad real: `+13` a `+18` para 60–90 rep., alcanzando el tope `+18` desde `>= 75` rep.); por el contrario, una sesión mixta o anotación parcial `< low` dispararía el descuento `-6` si se emitiera como total global. | `resolveMainEventRepsFromBlocks` (con `completeCoverage` y `minRepsForPartialCoverage = REP_THRESHOLDS_BY_LEVEL[level].high`) emite `main_event_reps: null` en sesiones mixtas o anotaciones parciales por debajo de `high`, conservando `[origo:block_reps]` sin activar nunca el descuento `-6`; el sesgo residual en micro-saltos de alta cadencia es únicamente conservador (pro-recuperación) para preservar la trazabilidad cuantitativa de impactos de Etapa 4 sin modificar `biologicalRhythm.ts`. |
| **Lectura conservadora de carga excéntrica y `session_rpe` en sesiones parciales (`OQ3b`)** | Al conservar bloques `main_event` saltados/no iniciados con `actual_duration_sec: 0`, `biologicalRhythm.ts` suma su `sessionEccentric`/`zone_residual_load` y `saveWorkoutSessionLog` (`database.ts:650-655`) aplica `session_rpe` a todos los bloques `main_event`. | Compromiso aceptado en `OQ3b` para preservar la trazabilidad íntegra del plan sin modificar `biologicalRhythm.ts` ni la lógica de RPE de `database.ts`; `sessionSystemic` refleja la duración real menor y el sesgo es conservador (pro-recuperación). |
| **Corrupción, caducidad o bloqueo simultáneo de `localStorage` (`OQ4`)** | Un JSON manipulado, marcas epoch fuera de rango (`RangeError`), cuota llena o navegación privada podrían romper `Hoy`, mostrar sesiones obsoletas o hacer creer al usuario que hay recuperación guardada cuando `localStorage` también falló. | `liveSessionStorage.ts` envuelve todo acceso en `try/catch`, valida tamaño UTF-8 (`<= 64 KB`), claves prohibidas recursivas, `isValidEpochMs`, esquema v1, intervalo `-LIVE_SESSION_FUTURE_SKEW_MS <= nowMs - saved_at_ms <= LIVE_SESSION_TTL_MS`, invariantes de `timer_state`/`items`/`plan`/`preferences` y `MAX_SAFE_BLOCK_DURATION_SEC`, limpia automáticamente instantáneas inválidas, ya persistidas o `'skipped_empty'`, e invalida antes de refrescar perfiles tras `importDatabaseBackup` en modo `'replace'`; además `HuntTimerOverlay` rastrea `hasRecoverySnapshot` y oculta **"Volver a Hoy (mantener recuperación)"** advirtiendo explícitamente cuando `localStorage` tampoco pudo guardar. |
| **Colisión de `visibilitychange` (`App.tsx`), carrera en carga de historial, foco detrás del overlay y trampa LIFO de `overflow`** | Volver de Freeletics incrementa `historyRevision`; una carga asíncrona en vuelo podría pisar `recentSessions`; controles detrás de `z-40` (como **"Cambiar equipamiento"**) podrían ocultar el overlay; desmontar overlays a la vez dejaría `overflow: hidden`. | `TodaySessionPage` aísla `activeLiveSession` frente a `historyRevision`, usa `hasLoadedHistory` (`finally`) + `historyLoadSeqRef`, vincula `isSaved` a `plan.generated_at`, aplica `inert` al cuerpo de la página (y `App.tsx` al `<header>` más guarda en `onOpenEquipmentTab`), memoiza `closeModal` y fuerza `document.body.style.overflow = ''` cuando ambos overlays están cerrados. |
| **Todos los bloques de `main_event` saltados hasta el final de Fase 3** | Un autoguardado ciego en Nivel 2/3 crearía un falso bloqueo de `48–72 h` sin carga real ejecutada (o un día activo falso en Nivel 1 con `0` bloques). | `shouldAutoSaveOnCompletion` exige `hasCompletedMainEventBlock` (Nivel 2/3) o `>= 1` bloque completado (Nivel 1); si es `false`, `HuntTimerOverlay` limpia `localStorage` de inmediato y `HuntClosingView` entra en `'skipped_empty'` sin formulario de guardado ofreciendo únicamente **"Descartar y volver a Hoy"**. |

## Additional Resources

*   [PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx](../../PRD%20%26%20Arquitectura%20Maestra%20-%20ORIGO%20%28RA%C3%8DZ%29.docx) (v1.4, Secciones 1, 2.2–2.4, 4.1, 4.5, 5 y 7 — Etapa 3 y Etapa 4)
*   [ARCHITECTURE.md](../../ARCHITECTURE.md) (Capa Elefante y principios biológicos inmutables)
*   [GEMINI.md](../../GEMINI.md) (Reglas persistentes y comandos de verificación)
*   [PROGRESS.md](../../PROGRESS.md) (Hitos cerrados de Etapas 0–2 y alcance de Etapa 3)
*   [etapa-2-session-engine-body-traffic-light.md](./etapa-2-session-engine-body-traffic-light.md) (Diseño aprobado de la Etapa 2)
*   [origo-app/src/types/domain.ts](../../origo-app/src/types/domain.ts) (Contratos SSOT inmutables)
*   [origo-app/src/db/database.ts](../../origo-app/src/db/database.ts) (`saveWorkoutSessionLog` y persistencia transaccional)
*   [origo-app/src/engine/sessionIntensity.ts](../../origo-app/src/engine/sessionIntensity.ts) (Codec `O(n)` de intensidad y repeticiones en `notes`)
*   [origo-app/src/engine/biologicalRhythm.ts](../../origo-app/src/engine/biologicalRhythm.ts) (Consumo de `actual_duration_sec ?? planned_duration_sec` y `main_event_reps`)

## Future Improvements

*   **Calibración progresiva de duraciones y progresión asimétrica de impactos (Etapa 4)**: consumir los pares `(planned_duration_sec, actual_duration_sec, completed, stopping_criterion, block_reps, rpe, post_session_feeling)` registrados por la Etapa 3 para adaptar progresivamente las duraciones y el volumen de impactos (`+10–15 %` semanal) al rendimiento y estado físico real del usuario, acotando siempre la exigencia por `TrainingLevel`, criterio de parada (`velocity_drop`, `elastic_freshness`, `technical_limit`, `breath_flow`) y *"Estimular, No Aniquilar"* sin fijar límites universales arbitrarios en minutos.
*   **Retesteo / recalibración de tiempos a petición del usuario (Etapa 4)**: incorporar una acción explícita para que el usuario pueda retestear o recalibrar los tiempos prescritos en cualquier momento si percibe que la exigencia se ha vuelto desajustada o desproporcionada respecto a su forma física actual, sin eliminar su historial previo de `workoutSessions`.
*   **Analítica ancestral, calendario de ritmos biológicos y mapa de calor de molestias (Etapa 4)**: paneles históricos sobre `workoutSessions` y `bodyCheckIns` (incluyendo evolución por ejercicio a partir de `block_reps`), racha de movilidad y preferencia opcional de zona horaria local.
*   **Media enriquecida offline (`Exercise.media_asset`, Etapa 4)**: animaciones vectoriales SVG/Lottie o clips locales ligeros integrables tanto en `ExerciseDetailModal` como en la vista previa del Cronómetro de Caza para ejercicios sin equivalente en Freeletics.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Todas las rutas son relativas a la raíz del repositorio. Permanecen **estrictamente sin modificar** `origo-app/src/types/domain.ts`, `origo-app/src/types/domain.test.ts`, `origo-app/src/db/backup.ts`, `origo-app/src/data/exercises.ts`, `origo-app/src/data/catalog/*.ts`, `origo-app/src/data/defaultProfiles.ts`, `origo-app/src/engine/equipmentFilter.ts`, `origo-app/src/engine/trafficLight.ts`, `origo-app/src/engine/biologicalRhythm.ts`, `origo-app/src/engine/workoutGenerator.ts`, `origo-app/src/components/ExerciseDetailModal.tsx`, `origo-app/src/components/BodyTrafficLightSelector.tsx`, `origo-app/src/components/libraryMeta.ts`, `origo-app/package.json`, `origo-app/tsconfig.app.json` y `origo-app/vite.config.ts` (no se añaden dependencias externas).

El trabajo se divide en **4 hitos secuenciales** con puntos de control verificables; no se incluye código de producción en este documento.

### Plan por Hitos: Archivos Objetivo y Checkpoints

#### Hito 1 — Codec de Repeticiones, Máquina de Estados Pura (`origo-app/src/engine/`) y Suite Unitaria Vitest

##### 1. `origo-app/src/engine/sessionIntensity.ts` (Modificar)

*   **Tipo / Alcance**: Módulo puro de intensidad y repeticiones en `WorkoutSessionLog.notes` (extensión 100 % retrocompatible; sin React, DOM, Dexie, `Date.now()`, `new Date()`, `Math.random()`, `window.` ni `document.`).
*   **Por qué es necesario**: habilita el registro opcional de repeticiones por ejercicio elegible (`OQ6`) sin modificar `origo-app/src/types/domain.ts`, Dexie `version(1)`, `origo-app/src/db/backup.ts` (`schema_version: 1`) ni los tests existentes de Etapa 2, y evita que el marcador aparezca como texto crudo en `TodaySessionPage`.
*   **Cambios propuestos**:
    *   Exportar `MIN_BLOCK_REPS = 1`, `MAX_BLOCK_REPS = 500`, `MAX_BLOCK_REPS_ENTRIES = 16`, `type BlockRepsMap = Record<string, number>`, `interface ResolveMainEventRepsOptions`, `isValidBlockReps(value: unknown): value is number`, `TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS: ReadonlySet<string>` (los 21 IDs enumerados en `Technical Plan §2`), `isRepBasedExercise(exercise)` e `isRepBasedBlock(exercise, phase)`.
    *   Mantener intacto el tipo de retorno `{ user_notes, main_event_reps }` de `parseSessionIntensityNotes(notes?)`, ampliando internamente su limpieza de línea `O(n)` para eliminar también marcadores cerrados `[origo:block_reps v=1 ...]` (válidos, vacíos o corruptos) sin alterar `\n\n` ni saltos internos.
    *   Exportar `parseSessionBlockReps(notes?: string): BlockRepsMap`: parsea con regex lineal `O(n)` `/\[origo:block_reps[ \t]+v=1[ \t]+([^\][\r\n]{0,1200})\]/g` aplicando validación atómica todo-o-nada por marcador (`1..16` pares separados por `,`, cada par `/^([a-z0-9][a-z0-9_-]{0,63})=(\d{1,3})$/`, cero claves reservadas, cero duplicados, enteros `1..500`).
    *   Exportar `resolveMainEventRepsFromBlocks(blockReps?: Readonly<BlockRepsMap> | null, manualTotal?: number | null, options?: ResolveMainEventRepsOptions): number | null` usando el saneamiento interno compartido (`sanitizeBlockReps`: orden ASCII, `<= 16`, `{}` → `null`, acotando suma a `MAX_MAIN_EVENT_REPS = 500`): cuando `options?.completeCoverage === false`, devuelve `sumCapped >= (options.minRepsForPartialCoverage ?? Number.POSITIVE_INFINITY) ? sumCapped : null` (protegiendo frente al descuento `-6` en sesiones mixtas o parciales).
    *   Ampliar `encodeSessionIntensityNotes(notes, mainEventReps?, blockReps?)` con un 3.er parámetro estrictamente opcional: limpia ambos marcadores previos; emite `[origo:intensity v=1 reps=<N>]` y/o `[origo:block_reps v=1 <id>=<N>,...]` (claves en orden ASCII). Con 2 argumentos produce salida idéntica a Etapa 2.

##### 2. `origo-app/src/engine/huntTimer.ts` (Crear)

*   **Tipo / Alcance**: Módulo puro y determinista de la máquina de estados del Cronómetro de Caza (sin React, DOM, Dexie, `origo-app/src/db/`, `Date.now()`, `new Date()`, `Math.random()`, `window.` ni `document.`).
*   **Por qué es necesario**: concentra toda la lógica temporal, la cuenta atrás `5, 4, 3, 2, 1 → Go / Siguiente / Finalizado` (`OQ7`) y las transiciones de las 3 fases obligatorias (`stalking_dns` → `main_event` → `feline_decompression`).
*   **Cambios propuestos**:
    *   Importar únicamente de `../types/domain`, `./workoutGenerator`, `./sessionIntensity` y `./biologicalRhythm` (`REP_THRESHOLDS_BY_LEVEL`, sin dependencias circulares).
    *   Exportar constantes `FLOW_PREP_DURATION_SEC = 8`, `MAIN_EVENT_PREP_DURATION_SEC = 5`, `PREP_TRANSITION_MAX_OVERSHOOT_MS = 1_500`, `HALFWAY_CUE_MIN_BLOCK_SEC = 30`, `COUNTDOWN_WARNING_SEC = 5`, `MAX_SAFE_BLOCK_DURATION_SEC`, `HUNT_CUE_PRECEDENCE` y helper `getPrepDurationSec(phase: SessionPhase): number`.
    *   Exportar tipos `HuntTimerStatus`, `HuntCueKind`, `CountdownSecond`, `HuntCueEvent`, `CreateHuntSessionParams`, `HuntBlockOutcome`, `HuntBlockRuntime`, `HuntSessionState`, `HuntTransitionResult`, `HuntClockSnapshot`, `HuntClosingAdjustments` y `HuntSessionLogPayload`.
    *   `clampSafeBlockDuration(plannedDurationSec, stoppingCriterion)`: devuelve `1` si `!Number.isFinite(plannedDurationSec) || plannedDurationSec <= 0`; en caso contrario entero en `[1, MAX_SAFE_BLOCK_DURATION_SEC[stoppingCriterion]]`.
    *   `createHuntSessionState(params: CreateHuntSessionParams)`: valida `plan.effective_level >= 1`, `plan.blocks.length >= 1`, `plan.traces.length === plan.blocks.length`, `sessionId.trim() !== ''` y `Number.isFinite(nowMs)` (`RangeError`); sanea `planned_duration_sec`; toma `check_in_id` estrictamente de `params.checkInId?.trim()` (sin fallback a `plan.check_in_id`) y `equipment_profile_id` de `params.equipmentProfileId?.trim()`; inicializa `items[0]` en `'preparing'` (`8 s`) si es Fases 1 y 3 o `'ready'` si es `main_event`.
    *   `tickHuntSession(state, nowMs): HuntTransitionResult` (pasada única sin bucle `while`):
        *   Protege contra reloj retrógrado (`Math.max(nowMs, segment_started_at_ms)`), aplica la guarda estrictamente descendente `last_countdown_cue_sec === null || remainingSec < last_countdown_cue_sec` para `prep_countdown_tick` y `block_countdown_tick` en `5..1` (`Math.ceil(remainingMs / 1000)`), restringe `halfway_switch_side` a `remainingSec > COUNTDOWN_WARNING_SEC`, y reinicia `last_countdown_cue_sec = null` y `halfway_cue_fired = false` en cada entrada a `'preparing'`/`'running'`.
        *   Calcula `transitionMs = segment_started_at_ms + Math.max(0, targetMs - accumulated_ms)` en ambas ramas. Al vencer `'preparing'`, aplica la guarda `overshootMs > PREP_TRANSITION_MAX_OVERSHOOT_MS || overshootMs >= plannedSec * 1000` (congela en `'paused'` con `paused_from: 'running'`, `accumulated_ms: 0`, `cues: []`); si está dentro de margen, emite `'block_start'` (`'Go'`) y evalúa `'running'`.
        *   Al vencer `'running'`, congela `'ceiling_reached'` (`'Finalizado'`) en `main_event` o ejecuta un único `advanceFromIndex(transitionMs, 'complete')` en Fases 1 y 3 (reiniciando siempre `paused_from: null`, `segment_started_at_ms: null`, `accumulated_ms: 0`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null` al pasar a `'completed'` o `'ready'`) y congelando el bloque siguiente en `'paused'` (`paused_from: 'preparing'`, `accumulated_ms: 0`) con **`cues: []`** si `effectiveNowMs - transitionMs > PREP_TRANSITION_MAX_OVERSHOOT_MS` (`1_500 ms`).
        *   Deduplica devolviendo como máximo 1 cue según `HUNT_CUE_PRECEDENCE`.
    *   Transiciones explícitas (todas devuelven `{ state, cues: [] }` no-op fuera de su estado válido): `beginBlockCountdown` (exige `status === 'ready'` y `items[current_index]?.planned_block.phase === 'main_event'`), `startBlockNow`, `pauseHuntSession`, `resumeHuntSession`, `completeCurrentBlock`, `skipCurrentBlock` y `endSessionEarly` (en `'ceiling_reached'` de `main_event`, registra `completed: true, actual_duration_sec: planned_duration_sec` para `current_index` antes de rellenar los bloques estrictamente posteriores, y reinicia `accumulated_ms: 0`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null`) según `Technical Plan §3.3`.
    *   Helpers puros: `getHuntClockSnapshot(state, nowMs)`, `hasCompletedMainEventBlock(state)` (incluyendo `'ceiling_reached'` en `main_event`), `shouldAutoSaveOnCompletion(state)`, `computeCompletedDecompression(items)` (`f3.length > 0 && f3.every((i) => i.outcome?.completed === true)`), `resolveHuntMainEventReps(state, blockReps, manualTotal?)` (aplicando `completeCoverage` sobre `completedMainIds` y `REP_THRESHOLDS_BY_LEVEL[state.level_executed].high`) y `buildWorkoutSessionLogInput(state, finishedIso, adjustments?)` (construyendo explícitamente `WorkoutBlock` limpios sin arrastrar `rpe` de `planned_block`).

##### 3. `origo-app/src/engine/huntTimer.test.ts` (Crear)

*   **Tipo / Alcance**: Suite unitaria determinista en Vitest para `huntTimer.ts` y la extensión `block_reps` / `isRepBasedExercise` de `sessionIntensity.ts`.
*   **Por qué es necesario**: valida todas las transiciones, la cuenta atrás `5..1 → Go / Siguiente / Finalizado`, la clasificación de repeticiones y los casos límite temporales antes de construir la UI.
*   **Cambios propuestos**:
    *   **Clasificación y codec `block_reps` (`sessionIntensity.ts`)**: 100 % de IDs en `TIME_OR_ISOMETRIC_ONLY_EXERCISE_IDS` existentes en `EXERCISES`; 100 % de ejercicios `mobility` y `feline_stretch` con `isRepBasedExercise === false` y todo bloque en Fases 1 y 3 con `isRepBasedBlock === false`; ida y vuelta de `16` entradas largas (`> 512` chars); limpieza de `[origo:block_reps v=1 ]` vacío; rechazo atómico de marcador con par inválido o clave duplicada (conservando marcador válido anterior); `resolveMainEventRepsFromBlocks` con cobertura completa (suma y tope `500`), cobertura parcial `< high` (`null`) y cobertura parcial `>= high` (suma acotada); preservación exacta de `{ user_notes, main_event_reps }` en `parseSessionIntensityNotes`; y resistencia ReDoS `O(n)` frente a `'[origo:block_reps v=1 '.repeat(600)`.
    *   **Validación y saneamiento**: `RangeError` ante Nivel 0, sin bloques, `traces.length !== blocks.length`, `sessionId` vacío o `nowMs` no finito; `check_in_id` nunca heredado de `plan.check_in_id`; `clampSafeBlockDuration` como identidad sobre planes reales de `generateDailySession`; no-op `{ state, cues: [] }` en todas las funciones de transición fuera de estado (incluyendo `beginBlockCountdown` sobre Fase 1 o Fase 3).
    *   **Flujo completo de 3 fases con cuenta atrás `5..1`**:
        *   Fase 1: `'preparing'` (`8 s`, sin avisos en `8, 7, 6 s` → `5, 4, 3, 2, 1` → `Go`) → `halfway_switch_side` (`>= 30 s`, sin duplicar tras pausa y sin eclipsar últimos `5 s`) → `5, 4, 3, 2, 1` → `block_next` (`Siguiente`) y `phase_change` (`Siguiente`) deteniéndose en `'ready'`.
        *   Fase 2 (`main_event`): `beginBlockCountdown` (`'5'`, luego `4, 3, 2, 1` → `Go`); `startBlockNow` (`Go`); corte anticipado (`22 s`, `completed: true`); llegada a `00:00` (`5, 4, 3, 2, 1` → `main_ceiling_reached` `'Finalizado'`, congelado `actual_duration_sec === planned_duration_sec` incluso `120 s` después, `OQ2b`).
        *   Fase 3: `'preparing'` (`8 s`, `5..1 → Go`) → bloque final emite `5, 4, 3, 2, 1` → `session_complete` (`Finalizado`), `finished_at_ms === transitionMs`, `paused_from === null` y `completed_decompression === true`.
    *   **Pausa, reanudación y `getHuntClockSnapshot`**: pausa en `'preparing'` (`8 s` y `5 s`) y `'running'`, verificando `target_sec === 8` o `5` sin salto a `planned_duration_sec`, `startBlockNow` desde `'paused'` con `paused_from === 'preparing'`, `completeCurrentBlock` / `skipCurrentBlock` desde `'paused'` en el último bloque dejando `paused_from === null`, y `{ 0, 0, 0, 1 }` en terminales.
    *   **Saltos en segundo plano y fronteras exactas**: salto `+300 s` durante `'preparing'` (en último bloque de Fase 3 y en cuenta atrás `5 s` de `main_event`) congela en `{ status: 'paused', paused_from: 'running', accumulated_ms: 0 }` con `cues: []` sin auto-completar; salto durante `'running'` en Bloque 1 con `effectiveNowMs - transitionMs > 1_500 ms` (incluyendo `+2 s` y `+300 s`) completa ese único bloque y congela el siguiente en `{ status: 'paused', paused_from: 'preparing', accumulated_ms: 0 }` con `cues: []`; `transitionMs` nunca retrocede si `accumulated_ms > targetMs`; retroceso de reloj (`nowMs < segment_started_at_ms` y pequeño ajuste NTP manteniendo monotonía `last_countdown_cue_sec`) y deduplicación por `HUNT_CUE_PRECEDENCE`.
    *   **Saltos, salida anticipada, `computeCompletedDecompression` y `buildWorkoutSessionLogInput`**:
        *   Saltos y salida anticipada: `skipCurrentBlock` (`0 s`, `completed: false`); `endSessionEarly` rechazado sin bloques `main_event` completados y permitido tras `>= 1` (`completed_decompression: false`, reseteando `accumulated_ms: 0`, `halfway_cue_fired: false`, `last_countdown_cue_sec: null`); `hasCompletedMainEventBlock` y `endSessionEarly` cuando `status === 'ceiling_reached'` en el primer o subsiguiente bloque de `main_event` (preservando `completed: true, actual_duration_sec: planned_duration_sec` del bloque actual y marcando los posteriores en `false, 0`).
        *   Descompresión y autoguardado: `computeCompletedDecompression` para `0/3`, `2/3` mixto (completado + saltado → `false`), `3/3` (`true`) y lista sin Fase 3 (`false`); `shouldAutoSaveOnCompletion` (`false` en Nivel 2/3 sin `main_event` completado y en Nivel 1 sin bloques completados).
        *   Construcción del registro y cobertura de repeticiones: `buildWorkoutSessionLogInput` inicial (`'steady'`), con cobertura completa de `block_reps` (auto-sumando `main_event_reps` e ignorando claves de bloques saltados), con sesión mixta o anotación parcial `< high` (`14` dominadas + sprint en Nivel 3 → `block_reps` conservado y `main_event_reps: null`, frente a `60` saltos + sprint → `main_event_reps: 60`), sin arrastrar `rpe` de `planned_block`, y limpieza de `block_reps: null`, `main_event_reps: null`, `session_rpe: null`.

##### Checkpoint Hito 1

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings` y `npm --prefix origo-app test` (confirmando que `origo-app/src/engine/workoutGenerator.test.ts` audita los 6 módulos de `origo-app/src/engine/` en verde y conserva el 100 % de tests de Etapa 2 junto a `origo-app/src/engine/huntTimer.test.ts`).

#### Hito 2 — Adaptadores Offline (`origo-app/src/utils/`), Persistencia `block_reps` en Dexie y Tests Integrados

##### 4. `origo-app/src/db/database.ts` (Modificar)

*   **Tipo / Alcance**: Capa de persistencia local Dexie v4 (`version(1)` sin cambios).
*   **Por qué es necesario**: reutilizar `'session-<uuid>'` en el Cronómetro de Caza y validar/persistir `block_reps` opcional en `saveWorkoutSessionLog` manteniendo paridad con `backup.ts` (`schema_version: 1`).
*   **Cambios propuestos**:
    *   Importar `REP_THRESHOLDS_BY_LEVEL` desde `../engine/biologicalRhythm` y los helpers de `block_reps` desde `../engine/sessionIntensity`.
    *   Exportar `EntityIdPrefix` (línea 117) y `generateEntityId` (línea 119).
    *   Añadir `block_reps?: BlockRepsMap | null` a `WorkoutSessionLogInput`.
    *   En `saveWorkoutSessionLog`:
        *   Nivel 0: si `input.block_reps !== undefined && input.block_reps !== null`, rechazar salvo que `isPlainObject(input.block_reps) && !hasForbiddenKeys(input.block_reps) && Object.keys(input.block_reps).length === 0`, y limpiar con `encodeSessionIntensityNotes(input.notes, null, null)`.
        *   Niveles `1..3`: validar `block_reps` (objeto plano sin claves reservadas, máx. `16` entradas, claves `/^[a-z0-9][a-z0-9_-]{0,63}$/` presentes en `completedMainIds` de `cleanBlocks` con `phase === 'main_event' && completed !== false`, valores enteros `1..500`); cuando `cleanBlockReps` tenga entradas, calcular `completeCoverage = completedMainIds.size > 0 && [...completedMainIds].every((id) => cleanBlockReps[id] !== undefined)` y `authoritativeTotal = resolveMainEventRepsFromBlocks(cleanBlockReps, null, { completeCoverage, minRepsForPartialCoverage: REP_THRESHOLDS_BY_LEVEL[level_executed].high })`: permitir explícitamente `input.main_event_reps === null` (`resolvedMainEventReps = null`, guardando solo `[origo:block_reps]`), derivar `authoritativeTotal` si `input.main_event_reps === undefined`, rechazar si `typeof input.main_event_reps === 'number' && input.main_event_reps !== authoritativeTotal`, y codificar vía `encodeSessionIntensityNotes(input.notes, resolvedMainEventReps, cleanBlockReps)`.

##### 5. `origo-app/src/utils/outdoorFeedback.ts` (Crear)

*   **Tipo / Alcance**: Adaptador sensorial del navegador estrictamente fuera de `origo-app/src/engine/`.
*   **Por qué es necesario**: implementa los avisos sonoros offline (Web Audio API), la voz estrictamente local opt-in (`window.speechSynthesis`), la vibración (`navigator.vibrate`) y el bloqueo de pantalla (`Wake Lock API`) con desbloqueo síncrono y resistencia a React 19 `<StrictMode>`.
*   **Cambios propuestos**:
    *   Exportar `LiveSessionPreferences`, `OutdoorFeedbackController`, `OutdoorFeedbackControllerOptions`, `unlockOutdoorAudio()`, `suspendOutdoorAudio()` y `createOutdoorFeedbackController(options?)`:
        *   `AudioContext` perezoso a nivel de módulo (recreado si `state === 'closed'`); `unlockOutdoorAudio()` lo inicializa y reanuda `'suspended'` / `'interrupted'`; `suspendOutdoorAudio()` lo suspende solo al cerrar definitivamente el overlay (`onExitOverlay`).
        *   `playCues(cues, prefs)`: elige el cue de mayor prioridad según `HUNT_CUE_PRECEDENCE`; si `prefs.sound_enabled`, reanuda oportunistamente `'suspended'`/`'interrupted'` antes de sintetizar el patrón de `Technical Plan §5`; si `prefs.vibration_enabled` y `isVibrationSupported()`, ejecuta `navigator.vibrate`; si `prefs.voice_enabled` y existe voz española local verificada (`voice.localService === true && voice.lang.toLowerCase().startsWith('es')`, cacheada con `getVoices()` + `voiceschanged` notificando `options?.onVoiceSupportChange?.(supported)`), llama `speechSynthesis.cancel()` solo si `speaking || pending` y pronuncia `cue.label` (`rate: 1.15`).
        *   `warmupVoice()`: si no existe `cachedLocalVoice`, no-op; si existe, dentro de `try/catch` cancela solo si `speaking || pending`, crea `new SpeechSynthesisUtterance(' ')` con `voice = cachedLocalVoice`, `lang = cachedLocalVoice.lang`, `volume = 0`, `rate = 1` y llama `speechSynthesis.speak(utterance)`.
        *   `isVibrationSupported()` e `isVoiceSupported()`.
        *   `acquireWakeLock()` y `releaseWakeLock()` con `wakeLockGen` y listener `'release'`.
        *   `dispose()`: libera `Wake Lock`, retira el listener `voiceschanged` y cancela voz en curso si `speaking || pending`, **sin** llamar a `ctx.suspend()` ni `ctx.close()`.

##### 6. `origo-app/src/utils/outdoorFeedback.test.ts` (Crear)

*   **Tipo / Alcance**: Suite unitaria determinista en Vitest (`jsdom`) para `origo-app/src/utils/outdoorFeedback.ts` (con dobles controlados de `AudioContext`, `window.speechSynthesis`, `navigator.vibrate` y `navigator.wakeLock`).
*   **Por qué es necesario**: verifica de forma automatizada las cuatro principales mitigaciones de `Risks & Limits` y la prohibición offline-first de voces TTS en la nube (`localService === false`).
*   **Cambios propuestos**:
    *   Verificar que `controller.dispose()` libera `Wake Lock`, retira el listener `voiceschanged` y cancela voz activa si `speaking || pending`, pero **nunca** llama a `ctx.suspend()` ni `ctx.close()` (resistencia a `<StrictMode>`), y que solo `suspendOutdoorAudio()` suspende el contexto.
    *   Verificar que `playCues` selecciona el cue de mayor prioridad según `HUNT_CUE_PRECEDENCE` y ejecuta reanudación oportunista cuando `ctx.state` es `'suspended'` o `'interrupted'`.
    *   Verificar el filtrado estricto `voice.localService === true && voice.lang.toLowerCase().startsWith('es')`: con solo voces en la nube (`localService === false`) o lista vacía, `isVoiceSupported()` devuelve `false` y `playCues`/`warmupVoice()` realizan **0** llamadas a `speechSynthesis.speak()`.
    *   Verificar disponibilidad inicial síncrona (`isVoiceSupported()` / `isVibrationSupported()`) y notificación reactiva `onVoiceSupportChange` al dispararse `voiceschanged`.
    *   Verificar que `speechSynthesis.cancel()` se invoca únicamente cuando `speaking || pending`, y que `warmupVoice()` construye un `SpeechSynthesisUtterance(' ')` con `voice = cachedLocalVoice`, `lang = cachedLocalVoice.lang`, `volume = 0`, `rate = 1`.
    *   Verificar la guarda `wakeLockGen`: una promesa `wakeLock.request('screen')` que resuelva después de `releaseWakeLock()` o `dispose()` libera inmediatamente el sentinel recibido sin filtrarlo.

##### 7. `origo-app/src/utils/liveSessionStorage.ts` (Crear)

*   **Tipo / Alcance**: Persistencia efímera de recuperación en `localStorage` (`OQ4`), fuera de `origo-app/src/engine/`.
*   **Por qué es necesario**: protege sesiones en curso frente a recargas o suspensiones móviles con TTL de `4 h` e invalidación explícita.
*   **Cambios propuestos**:
    *   Importar `LiveSessionPreferences` desde `./outdoorFeedback` y re-exportarlo para consumo directo.
    *   Exportar `LIVE_SESSION_STORAGE_KEY = 'origo:live-session:v1'`, `LIVE_SESSION_TTL_MS = 4 * 60 * 60 * 1000`, `LIVE_SESSION_FUTURE_SKEW_MS = 60 * 1000`, `MAX_LIVE_SESSION_BYTES = 64 * 1024`, y `LiveSessionSnapshotV1`.
    *   `saveLiveSessionSnapshot(snapshot, storage?): boolean`: verifica límite UTF-8 `<= 64 KB`, escribe envuelto en `try/catch` y devuelve `true` si persistió o `false` ante exceso de tamaño o error.
    *   `loadLiveSessionSnapshot(nowMs, storage?)`:
        *   Valida tamaño UTF-8, JSON, búsqueda **recursiva** de claves prohibidas, `schema_version === 1`, `isValidEpochMs` (`0 <= v <= 253_402_300_799_999`, años UTC de 4 dígitos `1970..9999`) en todas las marcas epoch e intervalo `-LIVE_SESSION_FUTURE_SKEW_MS <= nowMs - saved_at_ms <= LIVE_SESSION_TTL_MS`.
        *   Valida `preferences`, invariantes completos de `timer_state` (incluyendo `plan_generated_at === plan.generated_at`, `(status === 'ready' || status === 'ceiling_reached') => items[current_index].planned_block.phase === 'main_event'`, `last_countdown_cue_sec`, `paused_from`, `segment_started_at_ms`, `accumulated_ms`, `finished_at_ms`, `check_in_id`/`equipment_profile_id`) y `plan.rhythm`.
        *   Aplica la secuencia exacta validar→acotar→sincronizar de `Technical Plan §6` sobre `items[i]`, `plan.blocks[i]` (incluidos `stopping_criterion` idéntico y `planned_duration_sec` finito `> 0` en ambos, y campos opcionales `substituted_from_id`, `adaptation_note`, `rpe`, `completed` en paridad con `database.ts:615-647`), `items[i].trace` (validando `selection_source` con un `ReadonlySet<string>` local tipado frente a `BlockSelectionSource`, sin importar `components/sessionMeta.ts`), `isPlainObject(outcome)` + `outcome.actual_duration_sec`, `plan.estimated_duration_sec` y acotado de `timer_state.accumulated_ms` en `'preparing' | 'running' | 'paused' | 'ceiling_reached'` (normalizando `0` en `'ready' | 'completed' | 'ended_early'`); ante corrupción o caducidad, limpia la clave y devuelve `null`.
    *   `hydrateRecoveredSession(snapshot): HuntSessionState`: consolida `saved_at_ms - segment_started_at_ms` usando `getPrepDurationSec(phase)` en `'preparing'`; si era `'running'` en `main_event` con `consolidatedMs >= targetMs` → `'ceiling_reached'`; si era `'preparing'` con `consolidatedMs >= targetMs` → `{ status: 'paused', paused_from: 'running', accumulated_ms: 0, segment_started_at_ms: null, halfway_cue_fired: false, last_countdown_cue_sec: null }`; en otro caso activo → `'paused'` con `paused_from: prevStatus` y `Math.min(targetMs, consolidatedMs)`.
    *   `clearLiveSessionSnapshot(storage?)`: elimina la clave envuelto en `try/catch`.

##### 8. `origo-app/src/utils/liveSessionStorage.test.ts` (Crear)

*   **Tipo / Alcance**: Suite unitaria en Vitest (`jsdom`) para `origo-app/src/utils/liveSessionStorage.ts`.
*   **Por qué es necesario**: asegura que ningún estado corrupto, expirado o manipulado pueda bloquear el arranque de `Hoy` ni provocar errores no capturados.
*   **Cambios propuestos**:
    *   Ciclo ida y vuelta `saveLiveSessionSnapshot` (`true`) → `loadLiveSessionSnapshot` dentro del TTL (incluyendo tolerancia `+30_000 ms` dentro de `-LIVE_SESSION_FUTURE_SKEW_MS <= nowMs - saved_at_ms`).
    *   Caducidad exacta al superar `4 h` (`LIVE_SESSION_TTL_MS + 1`) y rechazo de `saved_at_ms > nowMs + LIVE_SESSION_FUTURE_SKEW_MS` (verificando autolimpieza).
    *   Rechazo y limpieza ante corrupción de envoltorio o identidad: JSON inválido, cadenas `> 64 KB` UTF-8 (`saveLiveSessionSnapshot` devuelve `false`), claves prohibidas anidadas (`__proto__`), `schema_version` incorrecta, marcas epoch fuera de años UTC de 4 dígitos (`-1`, `300_000_000_000_000`, `1e20`), `preferences.voice_enabled` no booleano, `check_in_id: '   '` y `plan_generated_at !== plan.generated_at`.
    *   Rechazo y limpieza ante invariantes de estado o bloques inválidos: `last_countdown_cue_sec: 6`, `status: 'paused'` con `paused_from: null`, `status: 'ready'` o `'ceiling_reached'` sobre Fase 1 o Fase 3, valores JSON no numéricos/negativos en `accumulated_ms` (`null`, `-1`, `"100"`), `outcome` no objeto (`[]`, `"bad"`, ausente), campos opcionales corruptos en `WorkoutBlock` (`substituted_from_id: '   '`, `adaptation_note: 123`, `rpe: 99`), `planned_duration_sec <= 0` en `planned_block` o `plan.blocks[i]`, discrepancia de `stopping_criterion`, `current_index` fuera de rango o `items.length !== plan.blocks.length`.
    *   Saneamiento defensivo de `planned_duration_sec` manipulado por encima de `MAX_SAFE_BLOCK_DURATION_SEC` (con `outcome.actual_duration_sec` y `timer_state.accumulated_ms` en `'paused'`/`'running'` también por encima del techo), sincronizando `plan.blocks[i]`, `plan.estimated_duration_sec`, `outcome.actual_duration_sec` y `accumulated_ms` (y normalizando `accumulated_ms = 0` en `'ready' | 'completed' | 'ended_early'`).
    *   `hydrateRecoveredSession`: consolidación real en `'running'`, `'preparing'` de Fase 1 (`8 s`) y `main_event` (`5 s`), transición a `'paused'` (`paused_from: 'running'`, `accumulated_ms: 0`) cuando `'preparing'` ya superó `targetMs`, transición a `'ceiling_reached'` si `main_event` ya completó `targetMs`, y preservación de `'ready'` / `'ceiling_reached'`.
    *   Degradación silenciosa (`false` / `null`) cuando `storage.setItem` / `getItem` lanzan `QuotaExceededError` o `SecurityError`.

##### 9. `origo-app/src/db/database.test.ts` (Modificar)

*   **Tipo / Alcance**: Pruebas integradas en Vitest sobre `fake-indexeddb`.
*   **Por qué es necesario**: valida de extremo a extremo la integración entre `huntTimer.ts`, `sessionIntensity.ts` (`block_reps`), `saveWorkoutSessionLog`, `backup.ts` (`schema_version: 1`) y `evaluateBiologicalRhythm`.
*   **Cambios propuestos**:
    *   Añadir suite `Etapa 3 — Autoguardado, repeticiones por ejercicio y upsert del Cronómetro de Caza`:
        1.  Autoguardado de sesión Nivel 3 completada vía `buildWorkoutSessionLogInput` + `saveWorkoutSessionLog` → 1 registro en `workoutSessions` con `actual_duration_sec` reales, `completed: true`, `post_session_feeling: 'steady'` y `completed_decompression: true`.
        2.  Upsert idempotente de ajustes con el mismo `id` y `date` (`post_session_feeling: 'vital_elastic'`, `session_rpe: 7`, `block_reps` cubriendo los dos bloques completados de `main_event` sumando `42`, `notes`) → sigue existiendo exactamente `1` fila, `parseSessionBlockReps` devuelve ambos valores exactos, `parseSessionIntensityNotes` devuelve `main_event_reps: 42` y `user_notes` limpio sin marcadores crudos; tercer upsert limpiando `session_rpe: null`, `block_reps: null`, `main_event_reps: null` elimina `rpe` y ambos marcadores.
        3.  Seguridad biológica en sesión mixta/parcial Nivel 3 (`sprint` temporal + `14` dominadas): `buildWorkoutSessionLogInput` y `saveWorkoutSessionLog` (con `main_event_reps: null` o `undefined`) guardan `[origo:block_reps]` sin `[origo:intensity]` (`main_event_reps: null`), `saveWorkoutSessionLog` rechaza si se fuerza explícitamente `main_event_reps: 14`, y `evaluateBiologicalRhythm` a `50 h` conserva `extended_to_72h_by_fatigue` (`repsAdj = 0`, sin descuento `-6`).
        4.  Rechazo de `block_reps` en Nivel 0 (*Hibernación*, incluyendo valores no-objeto como `[]` o `123`), con `exercise_id` ausente de `main_event` o marcado `completed: false`, fuera de `1..500`, o con `main_event_reps` numérico contradictorio con `authoritativeTotal`.
        5.  `exportDatabaseBackup` → `parseAndValidateBackup` pasa sin errores con `schema_version: 1` preservando `block_reps` y `main_event_reps` tras restaurar.
        6.  `evaluateBiologicalRhythm` sobre la sesión Nivel 3 autoguardada activa `< 48 h` inmediatamente; sobre una sesión parcial (`endSessionEarly`, `completed_decompression: false`, bloques cortados) refleja `mainEventSec` real reducido y la penalización `+12` por descompresión incompleta.

##### Checkpoint Hito 2

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings` y `npm --prefix origo-app test`.

#### Hito 3 — Interfaz "Entreno al Aire Libre" y Coordinación con Etapa 2

##### 10. `origo-app/src/components/sessionMeta.ts` (Modificar)

*   **Tipo / Alcance**: Diccionarios y formateadores de UI para sesiones.
*   **Por qué es necesario**: centralizar el formateo de cronómetro `MM:SS` y las 7 etiquetas en español de `HuntTimerStatus`.
*   **Cambios propuestos**:
    *   Exportar `formatClockMmSs(seconds: number): string`: valores negativos o no finitos → `'00:00'`; valores positivos finitos redondeados con `Math.round` → `'MM:SS'` con dos dígitos en minutos y segundos.
    *   Exportar `HUNT_STATUS_LABELS: Record<HuntTimerStatus, string>`: `preparing: 'Preparación'`, `ready: 'Listo para empezar'`, `running: 'En curso'`, `paused: 'En pausa'`, `ceiling_reached: 'Techo alcanzado'`, `completed: 'Sesión completada'`, `ended_early: 'Sesión parcial'`.

##### 11. `origo-app/src/components/HuntClosingView.tsx` (Crear)

*   **Tipo / Alcance**: Subvista presentacional de cierre editable dentro del overlay (`OQ1`, `OQ5`, `OQ6`).
*   **Por qué es necesario**: separa la presentación del resumen real y el formulario de ajustes post-sesión (incluidas repeticiones opcionales por ejercicio elegible) de la lógica de temporizador y persistencia de `HuntTimerOverlay`.
*   **Cambios propuestos**:
    *   Props: `state: HuntSessionState`, `finishedIso: string`, `readOnlyMode: boolean`, `hasRecoverySnapshot: boolean`, `autoSaveStatus: 'saving' | 'saved' | 'skipped_empty' | 'readonly' | 'error'`, `saveError: string | null`, `isUpdating: boolean`, `hasSavedAdjustments: boolean`, `onRetryAutoSave: () => Promise<void>`, `onSaveAdjustments: (adjustments: HuntClosingAdjustments) => Promise<void>`, `onCloseAndReturn: () => void`, `onExitKeepingSnapshot: () => void`, `onDiscardUnsaved: () => void`.
    *   Mostrar resumen de ejecución real: marca temporal local formateada desde `finishedIso`, duración real total (`formatDurationMinSec`), bloques completados vs. saltados por fase y estado de `completed_decompression`; renderizar alerta `role="alert"` siempre que `saveError !== null` (tanto en `'error'` como en `'saved'`); deshabilitar **todos** los botones de acción (**"Guardar ajustes"**, **"Reintentar guardado"**, **"Volver a Hoy (mantener recuperación)"**, **"Descartar y volver a Hoy"** y **"Volver a Hoy"**) mientras `isUpdating === true || autoSaveStatus === 'saving'`.
    *   Comportamiento por `autoSaveStatus` en orden estricto de precedencia:
        1.  `'skipped_empty'` (siempre prioritario frente a `readOnlyMode`): mensaje biológico diferenciado por nivel (**Nivel 3 (*La Caza*)**: sin bloques `main_event` completados para evitar bloqueo falso `48–72 h`; **Nivel 2**: sin bloques `main_event` completados para no distorsionar fatiga acumulada ni días activos consecutivos; **Nivel 1**: sin bloques completados), sin formulario de guardado y únicamente botón **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
        2.  `'saved'`: confirmación de registro guardado en IndexedDB (y `"Ajustes actualizados"` tras `hasSavedAdjustments === true`), alerta `role="alert"` si falla un upsert posterior (`saveError !== null`), botón **"Volver a Hoy"** (`onCloseAndReturn`), y formulario habilitado para múltiples upserts consecutivos (si sobreviene `readOnlyMode === true`, mantiene la confirmación y **"Volver a Hoy"** deshabilitando solo nuevas ediciones).
        3.  `'readonly'` (o estado no guardado bajo `readOnlyMode === true`): aviso de modo solo lectura y formulario deshabilitado; si `autoSaveStatus === 'readonly' && !readOnlyMode` (recuperación transitoria), ofrecer **"Reintentar guardado"** (`onRetryAutoSave`); mostrar **"Volver a Hoy (mantener recuperación)"** (`onExitKeepingSnapshot`) únicamente si `hasRecoverySnapshot === true` (advirtiendo que el almacenamiento temporal tampoco está disponible cuando sea `false`), además de **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
        4.  `'saving'`: indicador de guardado en curso con todos los botones de acción deshabilitados.
        5.  `'error'`: alerta con `saveError`, **"Reintentar guardado"** (`onRetryAutoSave`), formulario habilitado con **"Guardar ajustes"** (promueve a `'saved'`), **"Volver a Hoy (mantener recuperación)"** (`onExitKeepingSnapshot`) únicamente si `hasRecoverySnapshot === true` (con aviso explícito cuando sea `false`) y **"Descartar y volver a Hoy"** (`onDiscardUnsaved`).
    *   Campos y reglas de validación del formulario (`OQ5`, `OQ6`): `post_session_feeling` (inicial `'steady'`), `session_rpe` global opcional (`1–10` + **"Quitar RPE"**), subsección **"Repeticiones por ejercicio (opcional)"** con micro-copia *"Estimular, No Aniquilar"* solo para bloques completados con `isRepBasedBlock(exercise, phase) === true` (`1–500`), campo global opcional `main_event_reps` (`1–500`, micro-copia *"Estimular, No Aniquilar"*) deshabilitado siempre que `hasAnyBlockRepsInput === true` (evaluando `resolveHuntMainEventReps(state, parsedBlockReps, null)`: si `main_event_reps === null` por sesión mixta o anotación parcial `< high`, muestra `'—'` con aviso informativo *"Suma parcial/mixta por ejercicio (`<raw_sum>` rep.): no aplica ajuste global de fatiga"* y envía `main_event_reps: null` junto a `block_reps`; si hay error por bloque muestra `'—'`; oculta/ignora `manualRepsError` y muestra nota inline si `raw_sum > 500`), deshabilitación de **"Guardar ajustes"** con `hasFormValidationError = hasBlockRepsError || (!hasAnyBlockRepsInput && manualRepsError !== null)`, y `notes` (`<= 1000` caracteres).

##### 12. `origo-app/src/components/HuntTimerOverlay.tsx` (Crear)

*   **Tipo / Alcance**: Interfaz principal del Cronómetro de Caza — Modo "Entreno al Aire Libre" (`fixed inset-0 z-40`).
*   **Por qué es necesario**: provee la experiencia fullscreen de alto contraste con manos sudadas, cuenta atrás visual/sonora/vocal `5..1 → Go / Siguiente / Finalizado`, consulta rápida de pasos/Freeletics, control de salidas anticipadas y coordinación del autoguardado/upsert.
*   **Cambios propuestos**:
    *   Props: `plan: GeneratedSessionPlan`, `initialState: HuntSessionState`, `initialPreferences: LiveSessionPreferences`, `readOnlyMode: boolean`, `isBackgroundInert?: boolean`, `onPersistSession: (payload: HuntSessionLogPayload) => Promise<DbActionResult<WorkoutSessionLog>>`, `onInspectExercise: (exercise: Exercise) => void`, `onExitOverlay: () => void`.
    *   Contenedor raíz con `role="dialog"`, `aria-modal="true"`, `aria-label="Cronómetro de Caza en vivo"`, `inert={isBackgroundInert}`, traslado inicial de foco al montar (restaurándolo al cerrar) y bloqueo `document.body.style.overflow = 'hidden'`; lectura de bloques y trazas exclusivamente desde `state.items` y `state.level_executed`. Crear `const controller = createOutdoorFeedbackController({ onVoiceSupportChange: setVoiceSupported })` dentro de `useEffect`, sincronizar inmediatamente `setVoiceSupported(controller.isVoiceSupported())` y `setVibrationSupported(controller.isVibrationSupported())`, guardar en `controllerRef` (con `dispose()` en cleanup para `<StrictMode>`), y mantener `isMountedRef` mediante `useEffect(() => { isMountedRef.current = true; return () => { isMountedRef.current = false } }, [])`.
    *   Estado temporal y sincronización imperativa (`applyTransition(result, nowMs)`):
        *   Mantener estado `clockNowMs` (`setClockNowMs(now)` en cada tick de `250 ms`, `visibilitychange` y `applyTransition`), estado `hasRecoverySnapshot: boolean`, ref imperativa `isPersistedRef` (`true` al recibir `{ ok: true }` de `onPersistSession` o al entrar en `'skipped_empty'`), y actualización síncrona de `stateRef.current = result.state` dentro de `applyTransition` y `preferencesRef.current = nextPrefs` en cada conmutador de preferencias.
        *   Activar `setInterval(250 ms)` **únicamente** mientras `status === 'preparing' || status === 'running'`. Enrutar tanto `tickHuntSession` como todos los handlers de botón por `applyTransition(result, nowMs)` (invocando `unlockOutdoorAudio()` síncronamente en cada `onClick`; en el primer gesto con `preferencesRef.current.voice_enabled && voiceSupported && !hasWarmedVoiceRef.current`, llamar `warmupVoice()` **solo si `result.cues.length === 0`** y fijar `hasWarmedVoiceRef.current = true` en ambas ramas).
        *   Reproducir `playCues(result.cues, preferencesRef.current)`, mostrar destello visual (`"5".."1"`, `"¡GO!"`, `"SIGUIENTE"`, `"FINALIZADO"`, `"CAMBIO DE LADO"`, auto-oculto tras `1400 ms`), armar guarda anti-doble-toque de `400 ms` ante cualquier cambio en `(result.state.status, result.state.current_index)` y escribir instantánea discreta en `localStorage` (actualizando `hasRecoverySnapshot`) únicamente si `!isPersistedRef.current`, no entra en `'skipped_empty'` y `next.status !== prev.status || next.current_index !== prev.current_index || next.segment_started_at_ms !== prev.segment_started_at_ms`.
    *   En montaje, volcar instantánea inicial si la sesión no es terminal (inicializando `hasRecoverySnapshot`); en `visibilitychange -> hidden` y `pagehide`, guardar instantánea discreta leyendo `stateRef.current` y `preferencesRef.current` solo si `!isPersistedRef.current` (actualizando `hasRecoverySnapshot`); en `visibilitychange -> visible`, llamar a `unlockOutdoorAudio()`, ejecutar primero `applyTransition(tickHuntSession(stateRef.current, now), now)` y **después** readquirir `Wake Lock` **únicamente** si `stateRef.current.status` sigue en `'preparing' | 'ready' | 'running' | 'ceiling_reached'`.
    *   Autoguardado único y serializado al entrar en `'completed'` o `'ended_early'`: deriva `finishedIso = new Date(state.finished_at_ms!).toISOString()`; protegido con `autoSaveTriggeredForSessionIdRef` + `isMountedRef` y `isPersistingRef`; si `!shouldAutoSaveOnCompletion(state)` fija `isPersistedRef.current = true`, limpia `localStorage`, fija `hasRecoverySnapshot = false` y pasa a `'skipped_empty'`; si `readOnlyMode` refresca `hasRecoverySnapshot` y pasa a `'readonly'`; en caso contrario ejecuta `onPersistSession` y al recibir `{ ok: true }` fija `isPersistedRef.current = true`, limpia `localStorage`, fija `hasRecoverySnapshot = false` y pasa a `'saved'` (o refresca `hasRecoverySnapshot` si falla pasando a `'error'`). Si `onPersistSession` devuelve `{ ok: false, error }` dentro de `onSaveAdjustments` desde `'saved'`, mantiene `'saved'`, limpia `hasSavedAdjustments` y fija `saveError`. Al salir definitivamente (`onCloseAndReturn`, `onExitKeepingSnapshot`, `onDiscardUnsaved`), invocar `suspendOutdoorAudio()` antes de `onExitOverlay()`.
    *   Layout al aire libre:
        *   Barra superior: nivel, fase (`SESSION_PHASE_LABELS`), `Bloque X/Y` con barra de 3 segmentos, conmutadores **Sonido**, **Voz** (`disabled={!voiceSupported}`, `aria-pressed={voiceSupported && preferences.voice_enabled}`, asignando síncronamente `preferencesRef.current = nextPrefs` e invocando `warmupVoice()` al activarse) y **Vibración** (`disabled={!vibrationSupported}`, `aria-pressed={vibrationSupported && preferences.vibration_enabled}`, asignando síncronamente `preferencesRef.current = nextPrefs`), guardando instantánea discreta al cambiar cualquiera de las tres preferencias mientras `!isPersistedRef.current`, y botón **"Salir"** (pausa automáticamente si `'running'`/`'preparing'` vía `applyTransition` antes de abrir el diálogo de salida).
        *   Centro: nombre del ejercicio (`exercise?.name ?? currentBlock.exercise_id`), equipamiento, aviso de sustitución/adaptación, numerales de gran tamaño `MM:SS` (`formatClockMmSs`, `tabular-nums`, `text-7xl sm:text-8xl`), destello `5..1` / `"¡GO!"` / `"SIGUIENTE"` / `"FINALIZADO"`, etiqueta de estado (`HUNT_STATUS_LABELS`), tarjeta de **Criterio de Parada** (`STOPPING_CRITERION_LABELS`) y vista previa del siguiente bloque en `'preparing'` / `'ready'` / `'ceiling_reached'`.
        *   Accesos rápidos: **"Ver pasos"** (pausa vía `applyTransition` antes de `onInspectExercise`) y **"Referencia Freeletics"** cuando `Boolean(exercise?.freeletics_term)` (si estaba en `'running'`/`'preparing'`, pausa vía `applyTransition` —que ya persiste la instantánea—; si ya estaba en `'ready'`/`'paused'`/`'ceiling_reached'` y `!isPersistedRef.current`, vuelca explícitamente instantánea fresca sin escritura duplicada en el `onClick` de `buildFreeleticsSearchUrl`, más botón de copia offline con respaldo manual `<input readOnly>`).
        *   Zona inferior: tabla exacta de botón primario (`min-h-16 w-full`) y fila secundaria (`grid-cols-2`, `min-h-12`) definida en `Technical Plan §7.2`.
        *   Diálogo interno de salida anticipada (`OQ3b`, cerrable con `Escape` solo si `!isBackgroundInert`, aplicando `inert={showExitDialog}` al contenido principal del cronómetro mientras esté abierto): bifurcación según `hasCompletedMainEventBlock(state)` con etiquetas **"Volver al cronómetro"**, **"Guardar sesión parcial"** y **"Descartar sin guardar"**.
        *   Cuando `status === 'completed' | 'ended_early'`, sustituye por completo el layout activo (incluyendo la barra superior **"Salir"** y el diálogo de salida anticipada) por `HuntClosingView` (pasando `hasRecoverySnapshot`).

##### 13. `origo-app/src/components/SessionPlanView.tsx` (Modificar)

*   **Tipo / Alcance**: Vista del plan diario de Etapa 2.
*   **Por qué es necesario**: añadir el disparador visible del Cronómetro de Caza en sesiones activas y prevenir dobles registros, arranques durante un guardado en curso o ejecuciones sobre planes obsoletos (`isStale`).
*   **Cambios propuestos**:
    *   Añadir prop opcional `onStartLiveTimer?: () => void`.
    *   En sesiones activas (`!isHibernation`) cuando `onStartLiveTimer` está definido: mostrar botón destacado (`min-h-12`) **"Iniciar Cronómetro de Caza"** (Nivel 3) / **"Iniciar Sesión en Vivo"** (Niveles 1–2) en la cabecera del plan, deshabilitado si `isSaved === true || isStale === true || isSaving === true` (indicando regenerar si `isStale` para respetar el Semáforo Corporal). En Nivel 0 (*Hibernación*) no se muestra.
    *   Conservar intacto el formulario manual inferior para registrar entrenamientos hechos sin móvil mientras `!isSaved`.

##### 14. `origo-app/src/pages/TodaySessionPage.tsx` (Modificar)

*   **Tipo / Alcance**: Vista principal diaria (`Hoy`) y orquestadora del estado de sesión.
*   **Por qué es necesario**: conectar el plan generado con el ciclo de vida del Cronómetro de Caza, el aislamiento de foco `inert`, el desbloqueo síncrono de audio, la recuperación desde `localStorage`, el autoguardado/upsert en Dexie, la visualización de repeticiones por ejercicio en historial reciente y el modal compartido `ExerciseDetailModal`.
*   **Cambios propuestos**:
    *   Añadir props `backupReplaceRevision: number` y `onLiveSessionActiveChange: (active: boolean) => void`.
    *   Estados locales `activeLiveSession`, `recoverableSnapshot: LiveSessionSnapshotV1 | null`, `hasLoadedHistory: boolean` y ref monótona `historyLoadSeqRef`.
    *   Envolver el contenido estándar de `TodaySessionPage` en un contenedor con `inert={activeLiveSession !== null}`, pasar `onStartLiveTimer={handleStartLiveTimer}` a `<SessionPlanView />` (`TodaySessionPage.tsx:468-478`), y dejar `HuntTimerOverlay` (con `isBackgroundInert={currentModalExercise !== null}`) y `ExerciseDetailModal` (`z-50`) como hermanos externos en ese orden.
    *   Refactorizar `loadHistory` (`TodaySessionPage.tsx:136-170`) para capturar `const seq = ++historyLoadSeqRef.current` al inicio, mover `if (readOnlyMode)` **dentro** de `try { ... } catch { ... } finally { if (!cancelled && seq === historyLoadSeqRef.current) setHasLoadedHistory(true) }` (evitando que el cleanup de `<StrictMode>` dispare `hasLoadedHistory = true` con `recentSessions = []`), proteger las escrituras de estado con `!cancelled && seq === historyLoadSeqRef.current` y actualizar `previewNowIso` de forma monótona.
    *   En `handleSaveSession` (`TodaySessionPage.tsx:290-344`, cuyo `payload: SessionSavePayload` usa el `confirmIso` local de línea 297): capturar `const seq = ++historyLoadSeqRef.current`, proteger `setRecentSessions` y `setHasLoadedHistory(true)` con `seq === historyLoadSeqRef.current`, actualizar `previewNowIso` de forma monótona (`setPreviewNowIso((prev) => new Date(Math.max(Date.parse(prev), Date.now(), Date.parse(confirmIso))).toISOString())`), y al recibir `saveRes.ok`, comprobar `const pendingSnap = recoverableSnapshot ?? loadLiveSessionSnapshot(Date.now())` limpiando (`clearLiveSessionSnapshot()` y `setRecoverableSnapshot(null)`) si coincide `pendingSnap.plan.generated_at === plan.generated_at`.
    *   Sincronizar `onLiveSessionActiveChange(activeLiveSession !== null)` (con limpieza al desmontar), memoizar `closeModal` con `useCallback(() => setModalStack([]), [])` y asegurar `document.body.style.overflow = ''` cuando `activeLiveSession === null && modalStack.length === 0`.
    *   Al cambiar `backupReplaceRevision > 0`: cerrar `activeLiveSession`, vaciar `modalStack` y limpiar `recoverableSnapshot`.
    *   Cuando `hasLoadedHistory === true` y sin `activeLiveSession`: comprobar `loadLiveSessionSnapshot(Date.now())`; si su `session_id` ya figura en `recentSessions`, llamar a `clearLiveSessionSnapshot()`; en caso contrario mostrar banner superior en `Hoy` con **"Retomar sesión en curso"** (invocando `unlockOutdoorAudio()` síncronamente, hidratando vía `hydrateRecoveredSession` y limpiando `recoverableSnapshot`) y **"Descartar"** (ejecutando tanto `clearLiveSessionSnapshot()` como `setRecoverableSnapshot(null)`).
    *   `handleStartLiveTimer()`: valida `plan !== null && plan.effective_level >= 1 && !isSaved && !isStale && !isSaving`, invoca `unlockOutdoorAudio()` síncronamente, limpia `recoverableSnapshot`, genera `sessionId = generateEntityId('session')`, crea estado vía `createHuntSessionState({ plan, sessionId, nowMs, checkInId: persistedCheckInId, equipmentProfileId: planEquipmentProfileId })`, vuelca de inmediato la instantánea inicial en `localStorage` con `initialPreferences = { sound_enabled: true, vibration_enabled: true, voice_enabled: false }` y monta `HuntTimerOverlay`.
    *   `handlePersistLiveSession(payload)`: captura `const sessionPlanGeneratedAt = activeLiveSession?.plan.generated_at` antes de `await saveWorkoutSessionLog(origoDb, payload)`; si `ok`, captura `const seq = ++historyLoadSeqRef.current`, recarga `listRecentWorkoutSessions(origoDb, 30)` aplicando `setRecentSessions` y `setHasLoadedHistory(true)` solo si `seq === historyLoadSeqRef.current` (con fallback optimista por upsert de `id`), actualiza `previewNowIso` de forma estrictamente monótona frente a `prev` (`setPreviewNowIso((prev) => new Date(Math.max(Date.parse(prev), Date.now(), Date.parse(payload.date))).toISOString())`) y marca `isSaved = true` únicamente cuando `plan !== null && sessionPlanGeneratedAt === plan.generated_at`.
    *   Aislar `activeLiveSession` frente a recargas de `historyRevision` (`visibilitychange`) y avisos de `isStale`.
    *   En *Historial reciente (últimas 5 sesiones)*: leer `parseSessionBlockReps(session.notes)` junto a `parsedNotes` y mostrar un desglose compacto por ejercicio (`getExerciseById`) cuando existan entradas.

##### 15. `origo-app/src/pages/EquipmentBackupPage.tsx` (Modificar)

*   **Tipo / Alcance**: Vista de equipamiento y respaldo JSON.
*   **Por qué es necesario**: invalidar inmediatamente la instantánea de `localStorage` cuando el usuario reemplaza toda la base local con una copia de seguridad (`OQ4`).
*   **Cambios propuestos**:
    *   Añadir prop opcional `onBackupReplaced?: () => void`.
    *   En `handleConfirmImport`: cuando `result.ok && result.mode === 'replace'`, invocar `clearLiveSessionSnapshot()` y `onBackupReplaced?.()` **inmediatamente antes de** `await onRefreshProfiles()`.

##### 16. `origo-app/src/App.tsx` (Modificar)

*   **Tipo / Alcance**: Componente raíz y navegación de 3 pestañas.
*   **Por qué es necesario**: propagar el evento de reemplazo de respaldo (`backupReplaceRevision`) de `EquipmentBackupPage` a `TodaySessionPage` sin sobrecargar `historyRevision`, y bloquear la navegación o el cambio de pestaña mientras el cronómetro fullscreen está activo.
*   **Cambios propuestos**:
    *   Añadir estados `backupReplaceRevision` (`useState(0)`) e `isLiveSessionActive` (`useState(false)`).
    *   Pasar `backupReplaceRevision`, `onLiveSessionActiveChange={setIsLiveSessionActive}` y `onOpenEquipmentTab={() => { if (!isLiveSessionActive) setActiveTab('equipment') }}` a `TodaySessionPage`, y `onBackupReplaced={() => setBackupReplaceRevision((prev) => prev + 1)}` a `EquipmentBackupPage`.
    *   Aplicar `inert={isLiveSessionActive}` al `<header>` y `disabled={isLiveSessionActive}` más guarda `if (!isLiveSessionActive)` en **los 5 botones interactivos** del `<header>` (los 2 botones de perfil y las 3 pestañas de `<nav>`).

##### Checkpoint Hito 3

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build`.

#### Hito 4 — Documentación y Trazabilidad de Cierre

##### 17. `origo-app/src/README.md` (Modificar)

*   **Tipo / Alcance**: Documentación de arquitectura del directorio `origo-app/src/`.
*   **Por qué es necesario**: mantener sincronizada la documentación de módulos e interfaces tras añadir el Cronómetro de Caza, la extensión de `origo-app/src/engine/sessionIntensity.ts` y `origo-app/src/utils/`.
*   **Cambios propuestos**:
    *   Documentar `origo-app/src/engine/huntTimer.ts` (incluyendo `resolveHuntMainEventReps` y su suite `huntTimer.test.ts`), las nuevas utilidades `isRepBasedExercise`/`isRepBasedBlock`/`parseSessionBlockReps`/`resolveMainEventRepsFromBlocks` en `origo-app/src/engine/sessionIntensity.ts`, `origo-app/src/utils/outdoorFeedback.ts` (y su suite `outdoorFeedback.test.ts`), `origo-app/src/utils/liveSessionStorage.ts` (y su suite `liveSessionStorage.test.ts`), `origo-app/src/components/HuntTimerOverlay.tsx`, `origo-app/src/components/HuntClosingView.tsx`, `origo-app/src/components/SessionPlanView.tsx`, `formatClockMmSs`/`HUNT_STATUS_LABELS` en `origo-app/src/components/sessionMeta.ts`, los cambios en `origo-app/src/db/database.ts`, y la coordinación `backupReplaceRevision`/`isLiveSessionActive` en `origo-app/src/App.tsx`, `origo-app/src/pages/EquipmentBackupPage.tsx` y `origo-app/src/pages/TodaySessionPage.tsx`.

##### 18. `PROGRESS.md` (Modificar)

*   **Tipo / Alcance**: Registro de avance del proyecto (regla de gobernanza de `GEMINI.md`).
*   **Por qué es necesario**: marcar formalmente el cierre verificado de la Etapa 3 antes de pasar a la Etapa 4.
*   **Cambios propuestos**:
    *   Al completar la implementación y pasar todas las verificaciones, actualizar la sección `## Etapa 3 — Cronómetro de Caza (Ejecución en Vivo Offline)` a completada listando módulos, tests y comandos verificados.

##### Checkpoint Hito 4

*   Verificar que `origo-app/src/README.md` y `PROGRESS.md` reflejan exactamente los símbolos y conteos finales de tests, y repetir `cd origo-app && npx tsc --noEmit`, `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build`.

### Plan de Verificación

*   **Compilación y tipos estrictos**:
    *   `cd origo-app && npx tsc --noEmit`
    *   `npm --prefix origo-app run typecheck` (`tsc -b --noEmit`)
*   **Análisis estático y linting**:
    *   `npm --prefix origo-app run lint -- --deny-warnings` (`oxlint --deny-warnings`, cero errores y cero advertencias)
*   **Pruebas automatizadas en Vitest (`npm --prefix origo-app test`)**:
    *   Suites existentes en verde (`origo-app/src/types/domain.test.ts`, `origo-app/src/data/exercises.test.ts`, `origo-app/src/engine/workoutGenerator.test.ts` — incluyendo prueba estática de pureza sobre los 6 módulos de `origo-app/src/engine/` y el 100 % de pruebas retrocompatibles de `origo-app/src/engine/sessionIntensity.ts` — y `origo-app/src/db/database.test.ts` ampliado con autoguardado, `block_reps` y upsert Etapa 3).
    *   Nuevas suites en verde: `origo-app/src/engine/huntTimer.test.ts`, `origo-app/src/utils/outdoorFeedback.test.ts` y `origo-app/src/utils/liveSessionStorage.test.ts`.
*   **Empaquetado PWA offline-first**:
    *   `npm --prefix origo-app run build` (verificando generación de `dist/sw.js`, `dist/manifest.webmanifest` y precacheado sin errores ni activos remotos).
*   **Verificación manual E2E en navegador móvil / modo avión (`npm --prefix origo-app run preview`)**:
    *   Completar una sesión de Nivel 3 (*La Caza*) de principio a fin en modo avión (`stalking_dns` manos libres con Web Audio activo desde el primer segundo bajo `<StrictMode>`, voz local opt-in si el dispositivo dispone de voz española `localService`, `8 s` → `5, 4, 3, 2, 1 → Go` y cierre `5..1 → Siguiente` → `main_event` con `'ready'`, botón **"Empezar bloque (5 s)"** → `5..1 → Go`, corte temprano y techo congelado con `5..1 → Finalizado` → `feline_decompression` cerrando con `5..1 → Finalizado`, autoguardado automático y limpieza inmediata de `localStorage` → ajuste en `HuntClosingView` registrando repeticiones por ejercicio elegible sin exigirlas en estiramientos/isométricos, confirmando 1 único registro en historial y activación inmediata de ventana `48–72 h`).
    *   Probar **"Ver pasos"**, **"Referencia Freeletics"** y **"Salir"** (pausa automática + copia offline manual) + recarga de página comprobando recuperación en pausa segura con tiempo consolidado desde `localStorage`, salida en `'error'` con **"Volver a Hoy (mantener recuperación)"** e invalidación al importar respaldo en modo `'replace'`.
    *   Comprobar que Nivel 0 (*Hibernación*) no expone el cronómetro de carga, que `isStale === true` y `isSaving === true` bloquean el arranque, que `Tab` no escapa detrás del overlay (`inert`), y que exportar/importar JSON tras una sesión en vivo con `block_reps` pasa validación estricta v1.

--------------------------------------------------------------------------------

*Drafted with EGM*
