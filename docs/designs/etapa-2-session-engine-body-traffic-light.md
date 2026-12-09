# Etapa 2 — Motor Determinista de Sesiones, Semáforo Corporal y Check-in Diario

*   **Autor**: Raíz
*   **Estado**: Approved
*   **Fecha**: 2026-11-30

--------------------------------------------------------------------------------

## Overview

La Etapa 2 construye **El Cerebro** de **ORIGO (RAÍZ)** dentro de `origo-app/`, conectando el catálogo ancestral de 113 ejercicios, el filtro puro de equipamiento y las tablas IndexedDB ya existentes de la Etapa 1 (`bodyCheckIns`, `workoutSessions`, `equipmentProfiles`) con un motor de decisión determinista y una interfaz diaria de check-in y generación de sesión 100 % local-first y offline-first.

Esta entrega comprende cuatro piezas acopladas sobre el contrato de dominio de `origo-app/src/types/domain.ts`:

1.  **Motor biológico puro en TypeScript** (`origo-app/src/engine/`): funciones deterministas, sin efectos secundarios ni dependencias de React/DOM, que evalúan el historial de sesiones (separación de 48–72 h para Nivel 3 *"La Caza"*, fatiga acumulada y sueño/energía), filtran primero por el perfil de equipamiento activo (`UserEquipmentProfile`), aplican el semáforo corporal de 10 zonas (`0=Verde`, `1=Amarillo`, `2=Naranja`, `3=Rojo`) y ensamblan una sesión de 3 fases obligatorias (`stalking_dns` → `main_event` → `feline_decompression`) —o degradan a Nivel 0 (*Hibernación*) cuando las condiciones biológicas lo exigen— con trazabilidad explícita de cada selección, sustitución, bloque de *flushing* y criterio de parada.
2.  **Capa de persistencia local en Dexie.js** (`origo-app/src/db/`): operaciones transaccionales para guardar y consultar registros de `BodyCheckIn` y `WorkoutSessionLog` en `origo_raiz_db`, incluyendo el registro opcional de intensidad real ejecutada (RPE en `WorkoutBlock.rpe` y conteo opcional de repeticiones acumuladas del Evento Principal codificado de forma retrocompatible en `WorkoutSessionLog.notes`) para alimentar el cálculo histórico de fatiga acumulada y 48–72 h sin alterar `src/types/domain.ts` ni romper el respaldo JSON (`schema_version: 1`).
3.  **Suite determinista en Vitest**: pruebas unitarias y de integración (`fake-indexeddb`) que cubren todas las reglas biológicas inmutables y los casos límite extremos (ventana `<48 h` y `48–72 h` tras Nivel 3, frontera de fatiga acumulada, matriz completa sueño × energía, 1/2/3/10 zonas en Rojo, zonas en Naranja con sustitución y *flushing*, zonas en Amarillo con adaptación de carga/movilidad, perfil solo con `['none']`, bloques elásticos al inicio en fresco e invariante de 3 fases).
4.  **Interfaz mínima funcional de Etapa 2** (`origo-app/src/pages/`, `origo-app/src/components/` y `origo-app/src/App.tsx`): vista diaria de **Check-in Semáforo Corporal** (10 zonas × 4 estados + sueño y energía 1–5) y **Sesión del Día** (las 3 fases con trazabilidad, criterios de parada y acceso a pasos del ejercicio) integrada en la navegación junto a **Biblioteca** y **Equipamiento**.

## The Problem

Al cerrar la Etapa 1, `origo-app/` dispone de 113 ejercicios validados, perfiles de equipamiento persistidos en IndexedDB y una Biblioteca navegable, pero el usuario aún no puede entrenar siguiendo la lógica biológica de **ORIGO (RAÍZ)**. Existen cinco carencias que impiden prescribir sesiones diarias seguras sin intervención manual:

1.  **Ausencia de freno de Ritmo Biológico (SNC y tendones)**: aunque la tabla `workoutSessions` existe en Dexie, ninguna función lee el historial para impedir que el usuario encadene dos sesiones de Nivel 3 (*La Caza*) separadas por menos de 48–72 horas o que siga entrenando sin pausa tras 6 días activos o sueño crítico.
2.  **Sin traducción ejecutable del Semáforo Corporal de 10 zonas**: cada ejercicio del catálogo declara su matriz `involved_zones` (`0..3`), `regression_id` y `zone_substitutes`, pero no existe un motor que aplique bloqueo absoluto ante Rojo (`3`), sustitución con *flushing* suave ante Naranja (`2`) ni ajuste de volumen/movilidad ante Amarillo (`1`), ni que explique al usuario por qué un movimiento fue reemplazado o por qué la sesión bajó de nivel.
3.  **Vacíos inevitables del catálogo ante múltiples zonas en Rojo**: en el catálogo actual de 113 ejercicios, con equipamiento `['none']`, cualquier zona individual en Rojo dispone de ejercicios seguros (`impact === 0`) en las 3 fases; sin embargo, existen **12 pares de dos zonas simultáneas en Rojo** sin ningún ejercicio de peso corporal con impacto `0` en `main_event` (por ejemplo `shoulders + hips` o `lower_back + hips`, de los cuales `neck + hips` y `shoulders + hips` también dejan vacía `stalking_dns`), y con las 10 zonas en Rojo únicamente `exp-feline-constructive-rest` (`feline_decompression`) tiene impacto `0` en todas las zonas. Sin una política determinista de degradación segura hacia Nivel 0 (*Hibernación*, `blocks: []`) y sin ensamblar las fases respetando la fase más escasa (`main_event`), combinaciones de lesión en Rojo romperían el bloqueo absoluto o degradarían innecesariamente la sesión.
4.  **Falta de ensamblaje automático de las 3 fases y de la frescura tendinosa**: no existe lógica que garantice que toda sesión activa recorra `stalking_dns` → `main_event` → `feline_decompression`, que coloque bloques con `stopping_criterion === 'elastic_freshness'` exclusivamente al inicio de `main_event` en estado fresco, que filtre primero por `available_equipment` antes de evaluar lesiones y que mantenga bloque único sin series repetitivas en Nivel 3.
5.  **Sin captura diaria ni registro persistido para el ciclo de 48–72 h**: el usuario carece de una pantalla rápida de check-in pre-sesión (10 zonas + sueño/energía) y de un mecanismo persistido en IndexedDB para guardar sus check-ins y registrar sesiones, de modo que el cálculo del ritmo biológico no tiene datos reales de los que alimentarse.

La solución de la Etapa 2 introduce un motor determinista aislado de la UI, conectado a la persistencia existente de Dexie y expuesto mediante una pantalla diaria de Check-in y Sesión del Día que hace transparente cada decisión biológica.

## Goals

*   **G1 — Motor Biológico Determinista Puro (`src/engine/`)**: implementar funciones puras en TypeScript (sin importar React ni APIs del DOM ni Dexie, sin `Math.random()` ni `Date.now()` internos) que reciban check-in, historial de sesiones, inventario de equipamiento, catálogo y marca temporal de evaluación (`now_iso`), y devuelvan siempre el mismo plan de sesión y la misma trazabilidad para entradas idénticas.
*   **G2 — Cumplimiento Estricto del Ritmo Biológico y Fatiga Acumulada (Niveles 0 a 3)**: evaluar el historial de `workoutSessions` junto con sueño, energía, zonas en Rojo y la fatiga acumulada real (duración del Evento Principal, carga zonal/excéntrica, sensación post-sesión y, cuando el usuario los aporte de forma opcional, RPE y repeticiones acumuladas en el Evento Principal) para calcular el nivel recomendado (`0`, `1`, `2` o `3`), bloqueando o degradando Nivel 3 (*La Caza*) dentro de la ventana de 48–72 h y devolviendo una explicación biológica clara en español.
*   **G3 — Orden Estricto Equipamiento → Semáforo Corporal de 10 Zonas**: aplicar primero `isExerciseAvailableForEquipment` (respetando la convención `required_equipment: ['none']`) y después las reglas del semáforo:
    *   `0 = Verde`: carga normal permitida.
    *   `1 = Amarillo`: precaución y fatiga leve (ajuste de volumen/control técnico en `main_event`; en Nivel 3 evita picos excéntricos repetidos y añade `+60 s` extra de movilidad suave en la zona, conforme a `ARCHITECTURE.md`).
    *   `2 = Naranja`: bloqueo de impacto/carga principal en esa zona (`impact >= 2`), sustitución obligatoria hacia alternativa segura (`zone_substitutes`, `regression_id` o candidato compatible) manteniendo el patrón global cuando sea posible, e inserción explícita de *flushing* / movilidad suave (`impact === 1` en la zona).
    *   `3 = Rojo`: bloqueo absoluto (`impact === 0` obligatorio en toda zona en Rojo), forzando Nivel 1 suave o Nivel 0 (*Hibernación*) ante `>= 3` zonas críticas en Rojo o cuando ninguna combinación segura pueda completar las 3 fases sin cargar una zona en Rojo, garantizando respuesta determinista sin excepciones ni bloqueos de la aplicación.
*   **G4 — Flujo Obligatorio de 3 Fases, Cuerpo Completo y Criterio de Parada Explícito**: garantizar que toda sesión activa (Niveles 1, 2 y 3) contenga exclusivamente ejercicios del catálogo (`is_whole_body === true`), se estructure estrictamente en `stalking_dns` → `main_event` → `feline_decompression`, coloque a lo sumo un bloque `elastic_freshness` al inicio de `main_event` en estado fresco, mantenga bloque único sin series repetitivas (`3x10`, `4x12`) en Nivel 3 y declare en cada bloque su `stopping_criterion` explícito y la traza de selección o sustitución (`substituted_from_id`, `adaptation_note` y metadatos de trazabilidad del motor).
*   **G5 — Persistencia Local en Dexie sin Romper Respaldo v1**: ampliar `origo-app/src/db/database.ts` con helpers tipados y transaccionales para guardar y listar `BodyCheckIn` y `WorkoutSessionLog`, preservando intacta la compatibilidad estricta con `origo-app/src/db/backup.ts` (`schema_version: 1`) y la degradación segura a modo solo lectura si IndexedDB no está disponible.
*   **G6 — Suite Exhaustiva en Vitest**: cubrir de forma determinista el motor y la persistencia en Vitest, incluyendo todos los casos límite exigidos: ventana `<48 h` y `48–72 h` tras Nivel 3, prueba de frontera en `FATIGUE_EXTEND_72H_THRESHOLD = 45` comparando alta carga real combinada (extiende a 72 h) frente a baja carga real o Nivel 1 intermedio con recuperación óptima (`vital_elastic`/`energized`, sueño y energía `>= 4`, permite entrenar en fresco), fallback sin repeticiones/RPE, bloqueo en Nivel 0, matriz exhaustiva `5 × 5` de sueño × energía, las 10 zonas individuales en Rojo con `['none']`, combinaciones de 2, 3–4 y 10 zonas en Rojo, zonas en Naranja con sustitución y *flushing*, zonas en Amarillo, perfil solo con `['none']`, orden `elastic_freshness` al inicio de `main_event` sin fugas a Nivel 1 ni slots 1–3, ausencia total de ejercicios fuera de equipamiento y cumplimiento constante de las 3 fases en toda sesión activa.
*   **G7 — Interfaz Diaria de Check-in y Generador de Sesión**: añadir la vista principal **Hoy / Sesión** (etiqueta compacta `"Hoy"` en la barra de navegación de `origo-app/src/App.tsx` junto a **Biblioteca** y **Equipamiento**), con selector rápido de las 10 zonas en 4 estados, selectores de sueño y energía (1–5), visualización clara del nivel efectivo y motivo biológico, listado estructurado por las 3 fases (criterio de parada, motivos de sustitución/*flushing*, acceso a pasos detallados reutilizando `ExerciseDetailModal`) y registro en Dexie con controles opcionales de intensidad real (RPE y repeticiones acumuladas en el Evento Principal, presentados como calibre de recuperación y nunca como objetivo al fallo) para alimentar el historial de 48–72 h.
*   **G8 — Cierre Verificable de Etapa 2**: mantener `src/engine/` libre de dependencias de React/DOM/Dexie, pasar `npx tsc --noEmit`, `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build` limpios, y actualizar `origo-app/src/README.md` y `PROGRESS.md`.

## Non-Goals

*   **Cronómetro de Caza en vivo, avisos sonoros/vibración y ejecución guiada en tiempo real**: corresponde a la Etapa 3; en la Etapa 2 se genera, visualiza y permite registrar la sesión, sin temporizador interactivo bloque a bloque ni alertas de audio/vibración.
*   **Analítica histórica, calendario de ritmos biológicos, mapa de calor de molestias y animaciones/clips (`media_asset`)**: corresponde a la Etapa 4.
*   **Progresión asimétrica longitudinal de impactos semanales (+10–15 % por conteo real de saltos/repeticiones)**: requiere métricas de volumen ejecutado en vivo que llegan con el cronómetro de la Etapa 3; en la Etapa 2 el motor controla la frescura tendinosa por posición en fase (`elastic_freshness` al inicio), volumen acotado y estado del semáforo.
*   **Modificación de las reglas del motor de lesiones o adición/edición de ejercicios de aislamiento**: prohibido por `ARCHITECTURE.md` y `GEMINI.md`; el motor consume exclusivamente el catálogo congelado de 113 ejercicios validado en la Etapa 1.
*   **Backend externo, sincronización en la nube o IA generativa en tiempo de ejecución**: prohibido por la arquitectura 100 % local-first, offline-first y determinista.

## Open Questions

Sin preguntas abiertas pendientes. Las cuatro decisiones arquitectónicas iniciales (`OQ1`–`OQ4`) han quedado cerradas en el diseño y reflejadas en el **Technical Plan**:

*   **OQ1 (Cerrada — Opción A)**: pulsar *"Generar Sesión del Día"* persiste `BodyCheckIn` en `db.bodyCheckIns` y mantiene el plan generado en memoria; `WorkoutSessionLog` solo se persiste en `db.workoutSessions` cuando el usuario confirma explícitamente *"Registrar sesión completada"* (o *"Registrar Hibernación"*). `src/types/domain.ts`, `origo_raiz_db` (v1) y `src/db/backup.ts` (`schema_version: 1`) permanecen intactos.
*   **OQ2 (Cerrada — Opción A ampliada con fatiga acumulada)**: ventana dual `48 h / 72 h` para Nivel 3 (*La Caza*) modulada por sueño, energía, semáforo, sensación previa y un **índice determinista de fatiga acumulada** (volumen del Evento Principal, carga excéntrica/alta demanda, RPE/repeticiones reales opcionales y recuperación post-sesión) que extiende el margen a 72 h o degrada el nivel cuando existe agotamiento acumulado sin recuperar, junto con Nivel 0 obligatorio tras `>= 6` días naturales consecutivos activos o sueño crítico (`sleep_quality === 1 && perceived_energy <= 2`).
*   **OQ3 (Cerrada — Opción A)**: las 10 `BodyZone` cuentan como críticas; toda zona en Rojo impone bloqueo absoluto `impact === 0` sin excepción; `1–2` zonas en Rojo limitan a Nivel 2 (en coherencia con `ARCHITECTURE.md §3.6`, donde *La Caza* requiere zonas en Verde); `>= 3` zonas en Rojo limita a Nivel 1 (o Nivel 0 si son `>= 5`, hay sueño/fatiga críticos o falta cobertura en alguna fase); cualquier escenario en que `impact === 0` deje sin candidatos una fase obligatoria (incluidos los **12 pares de dos zonas** con `['none']` y las 10 zonas en Rojo) degrada automáticamente a Nivel 0 (*Hibernación*, `blocks: []`) mostrando `exp-feline-constructive-rest` solo como guía respiratoria fuera de `blocks`.
*   **OQ4 (Cerrada — Opción C)**: plantillas de slots por `(Nivel × Vector)` con listas de patrones prioritarios (`preferred_patterns`), ensamblaje por orden de escasez (`main_event` → `stalking_dns` → `feline_decompression`) con guarda de reserva de cobertura, resolución explícita en cascada (`zone_substitutes` → `regression_id` DAG → mismo `primary_pattern` seguro → patrón global seguro), deduplicación estricta entre slots y fases, inserción acotada de *flushing* (`impact === 1`) para zonas en Naranja, `+60 s` acotados de movilidad suave por zonas en Amarillo en Nivel 3 y `elastic_freshness` exclusivamente en posición `0` de `main_event` en fresco.

## Critical User Journeys (CUJs)

### CUJ 1: Check-in diario en Verde y generación de sesión Nivel 3 ("La Caza")

*   **Dado**: el usuario no ha registrado ninguna sesión de Nivel 3 en las últimas 72 horas, no acumula 6 días activos consecutivos, tiene el perfil de equipamiento `"Parque"` (`['none', 'pullup_bar', 'hill_or_stairs']`) activo en Dexie y marca las 10 zonas en `0 (Verde)` con `sleep_quality >= 4` y `perceived_energy >= 4`.
*   **Cuando**: el usuario completa el Check-in Diario y pulsa **Generar Sesión del Día**.
*   **Entonces**: se guarda el `BodyCheckIn` en IndexedDB, el motor recomienda Nivel 3 (*La Caza*), ensambla obligatoriamente las 3 fases (`stalking_dns` → `main_event` → `feline_decompression`) usando solo ejercicios compatibles con `['none', 'pullup_bar', 'hill_or_stairs']`, coloca un bloque `elastic_freshness` en posición `0` de `main_event` sin apilar bloques elásticos adicionales, mantiene bloque único sin series repetitivas y muestra el criterio de parada explícito y el motivo biológico en pantalla.

### CUJ 2: Protección de Ritmo Biológico (<48 h tras "La Caza")

*   **Dado**: existe una sesión completada de Nivel 3 (*La Caza*) en `workoutSessions` hace 24 horas y el usuario realiza un nuevo check-in con todas las zonas en `0 (Verde)` y buena energía.
*   **Cuando**: el usuario solicita generar la sesión del día.
*   **Entonces**: el motor bloquea automáticamente Nivel 3, degrada la recomendación a Nivel 2 (o Nivel 1 según fatiga/sueño), explica de forma explícita cuántas horas han pasado desde la última sesión Nivel 3 y cuántas restan para completar la ventana de recuperación de 48–72 h, y genera una sesión válida de 3 fases acorde al nivel degradado.

### CUJ 3: Agujetas severas o molestia en Naranja (sustitución obligatoria + flushing)

*   **Dado**: el usuario marca `knees = 2 (Naranja)` y `wrists = 2 (Naranja)` (resto en Verde) con perfil de equipamiento `['none']`.
*   **Cuando**: el usuario genera la sesión del día.
*   **Entonces**: ningún bloque seleccionado tiene `impact >= 2` sobre `knees` ni `wrists` ni requiere equipamiento distinto de `['none']`, el motor sustituye los candidatos conflictivos por alternativas seguras registrando `substituted_from_id` y `adaptation_note`, inserta movilidad/*flushing* suave (`impact === 1`) orientada a las zonas en Naranja y conserva las 3 fases obligatorias con criterio de parada explícito en cada bloque.

### CUJ 4: Dolor agudo en Rojo (1 zona en Rojo vs. 10 zonas en Rojo)

*   **Dado**: en el caso A, el usuario marca `lower_back = 3 (Rojo)` y el resto en Verde con equipamiento `['none']`; en el caso B, marca las 10 zonas en `3 (Rojo)`.
*   **Cuando**: el usuario genera la sesión del día en ambos escenarios.
*   **Entonces**: en el caso A, el ensamblaje priorizando la fase más escasa (`main_event`) garantiza que las 3 fases se completan sin inanición, todos los bloques generados tienen estrictamente `involved_zones.lower_back === 0` y explican el bloqueo de seguridad; en el caso B, el motor no falla ni prescribe ningún ejercicio que cargue zonas en Rojo, sino que degrada automáticamente a Nivel 0 (*Hibernación / Reposo Total*, `blocks: []`) con aviso claro de seguridad biológica y pauta opcional de respiración/descanso sin carga fuera de los bloques activos.

### CUJ 5: Registro de sesión en IndexedDB y recarga offline

*   **Dado**: el usuario ha generado una sesión del día en modo avión y confirma su registro al finalizar (o registra un día de Hibernación Nivel 0).
*   **Cuando**: la aplicación persiste el registro en `workoutSessions` (vinculado a `check_in_id` y `equipment_profile_id`) y el usuario recarga la PWA sin conexión.
*   **Entonces**: el historial local refleja la sesión y el último check-in, el cálculo de la ventana 48–72 h toma en cuenta inmediatamente la sesión recién guardada y la exportación de copia de seguridad JSON desde la pestaña de Equipamiento sigue pasando validación estricta sin errores.

## Technical Plan (Architecture)

### 1. Arquitectura de Capas y Fronteras de Dependencias

La Etapa 2 respeta las fronteras de [ARCHITECTURE.md](../../ARCHITECTURE.md):

*   `origo-app/src/types/domain.ts` **permanece inmutable** (SSOT de contratos).
*   `origo-app/src/engine/` aloja únicamente lógica biológica pura y determinista. Queda estrictamente prohibido importar React, APIs del DOM, Dexie, `Date.now()` o `Math.random()` dentro de `src/engine/`. Todo instante temporal (`now_iso`) y todo historial (`recent_sessions`) entran por parámetro.
*   `origo-app/src/db/database.ts` añade operaciones transaccionales y de lectura/escritura sobre las tablas existentes `bodyCheckIns` y `workoutSessions` sin incrementar la versión de Dexie (`version(1)`) ni alterar `src/db/backup.ts` (`schema_version: 1`).
*   `origo-app/src/pages/` y `origo-app/src/components/` gestionan la captura del check-in, la visualización de la sesión y la confirmación explícita de registro, reutilizando `ExerciseDetailModal`, `libraryMeta.ts` y `getExerciseById` de `exercises.ts`.

```mermaid
flowchart TD
  subgraph UI["Interfaz React 19 (src/App.tsx, src/pages/, src/components/)"]
    App["src/App.tsx (tabs: today | library | equipment)"]
    TodayPage["src/pages/TodaySessionPage.tsx"]
    Selector["src/components/BodyTrafficLightSelector.tsx"]
    PlanView["src/components/SessionPlanView.tsx"]
    SessionMeta["src/components/sessionMeta.ts"]
    LibraryMeta["src/components/libraryMeta.ts (reutilizado)"]
    DetailModal["src/components/ExerciseDetailModal.tsx (reutilizado)"]
  end

  subgraph Engine["Motor Biológico Puro (src/engine/) — Sin React/DOM/Dexie"]
    Generator["src/engine/workoutGenerator.ts (orquestador + slots + cascada)"]
    Rhythm["src/engine/biologicalRhythm.ts (48-72h + fatiga acumulada + 6 días)"]
    Intensity["src/engine/sessionIntensity.ts (codec reps en notes + RPE medio)"]
    Traffic["src/engine/trafficLight.ts (reglas 10 zonas + duración ajustada)"]
    EqFilter["src/engine/equipmentFilter.ts (existente — Regla #7)"]
  end

  subgraph Data["Datos Estáticos (src/data/)"]
    Exercises["src/data/exercises.ts (113 ejercicios + getExerciseById)"]
    DefProfiles["src/data/defaultProfiles.ts (normalizeAvailableEquipment)"]
  end

  subgraph DB["Persistencia Local (src/db/)"]
    Database["src/db/database.ts (Dexie v4: bodyCheckIns + workoutSessions + equipmentProfiles)"]
    Backup["src/db/backup.ts (sin cambios — schema_version: 1)"]
  end

  Domain["src/types/domain.ts (SSOT inmutable)"]

  App --> TodayPage
  App --> Database
  App --> DefProfiles
  TodayPage --> Selector
  TodayPage --> PlanView
  TodayPage --> DetailModal
  TodayPage --> SessionMeta
  TodayPage --> Database
  TodayPage --> Generator
  TodayPage --> Rhythm
  TodayPage --> Intensity
  TodayPage --> Exercises
  Selector --> SessionMeta
  Selector --> LibraryMeta
  PlanView --> SessionMeta
  PlanView --> LibraryMeta
  PlanView --> Generator
  PlanView --> Exercises
  SessionMeta --> LibraryMeta
  SessionMeta --> Generator
  DetailModal --> LibraryMeta
  DetailModal --> Exercises
  Generator --> EqFilter
  Generator --> Rhythm
  Generator --> Traffic
  Generator --> DefProfiles
  Rhythm --> Traffic
  Rhythm --> Intensity
  Database --> Backup
  Database --> Intensity
  Database --> DefProfiles
  Backup --> DefProfiles
  UI --> Domain
  Data --> Domain
  Engine --> Domain
  DB --> Domain
```

### 2. Contratos de Datos del Motor (`src/engine/`)

Los tipos internos del motor viven en sus módulos dedicados dentro de `src/engine/` y consumen directamente las entidades de `src/types/domain.ts` sin modificarla:

```ts
// src/engine/sessionIntensity.ts — codec puro, idempotente y retrocompatible sin tocar domain.ts ni backup.ts
export interface ParsedSessionNotes {
  /** Notas libres del usuario sin marcadores estructurados ni saltos de línea/espacios huérfanos */
  user_notes: string
  /** Repeticiones totales acumuladas opcionales del Evento Principal (1..500; en Nivel 3 dentro del esfuerzo único continuo sin series repetitivas), o null si no constan */
  main_event_reps: number | null
}
```

```ts
// src/engine/trafficLight.ts
export interface TrafficLightSummary {
  green_zones: BodyZone[]
  yellow_zones: BodyZone[]
  orange_zones: BodyZone[]
  red_zones: BodyZone[]
}

export interface ExerciseSafetyCheck {
  allowed: boolean
  /** Todas las zonas bloqueantes ordenadas por severidad (Rojo > Naranja > Amarillo) e impacto descendente; vacío si allowed === true */
  blocking_zones: BodyZone[]
  /** Motivo tipado con precedencia: red_zone_blocked > orange_zone_overload > orange_elastic_blocked > yellow_level3_eccentric_blocked > safe */
  reason:
    | 'safe'
    | 'red_zone_blocked'
    | 'orange_zone_overload'
    | 'orange_elastic_blocked'
    | 'yellow_level3_eccentric_blocked'
  /** Zonas en Amarillo con impact >= 2 cuando allowed === true (vacío si allowed === false) */
  yellow_affected_zones: BodyZone[]
  /** Zonas en Naranja con impact === 1 cuando allowed === true y no es elastic_freshness (vacío si allowed === false) */
  orange_flushing_zones: BodyZone[]
}
```

```ts
// src/engine/biologicalRhythm.ts
export type Level3WindowStatus =
  | 'available'
  | 'blocked_by_hibernation'
  | 'blocked_by_traffic_light'
  | 'blocked_under_48h'
  | 'extended_to_72h_by_fatigue'
  | 'extended_to_72h_by_readiness'
  | 'blocked_weekly_cap'
  | 'blocked_by_fatigue'
  | 'blocked_by_readiness'

export interface CumulativeFatigueSummary {
  /** Puntuación determinista acotada [0..100] sobre sesiones activas de las últimas 72 h */
  score: number
  /** Suma ponderada por recencyWeight y redondeada de la carga sistémica */
  systemic_load: number
  /** Suma ponderada por recencyWeight y redondeada de la carga mecánica/excéntrica */
  eccentric_impact_load: number
  /** Suma ponderada por recencyWeight y redondeada del ajuste por intensidad real (RPE y repeticiones opcionales; 0 si no constan) */
  real_intensity_load: number
  /** Suma ponderada por recencyWeight y redondeada del modificador de recuperación (sensación y descompresión) */
  recovery_modifier: number
  /** Carga residual por zona corporal en las últimas 48 h, acotada a [0..6] por zona */
  zone_residual_load: Record<BodyZone, number>
  /** Motivos legibles en español que explican el agotamiento o descarga detectados */
  factors: string[]
}

export interface BiologicalRhythmInput {
  /** Subconjunto mínimo del check-in; permite evaluación reactiva en UI antes de persistir BodyCheckIn */
  check_in: Pick<BodyCheckIn, 'sleep_quality' | 'perceived_energy' | 'zones_status'>
  recent_sessions: readonly WorkoutSessionLog[]
  catalog: readonly Exercise[]
  /** Marca temporal ISO 8601 inyectada por el llamador para determinismo absoluto */
  now_iso: string
}

export interface BiologicalRhythmEvaluation {
  recommended_level: TrainingLevel
  max_allowed_level: TrainingLevel
  /** Invariante: level3_window_status === 'available' si y solo si max_allowed_level === 3 */
  level3_window_status: Level3WindowStatus
  /** Horas exactas (float sin redondear: (nowMs - lastL3Ms) / 3_600_000) desde la última sesión Nivel 3; null si no existe */
  hours_since_last_level3: number | null
  /** Horas restantes hasta desbloqueo temporal de Nivel 3 (48 h si <48 h; 72 h si extendida en 48–72 h; null fuera de ventana temporal) */
  hours_remaining_for_level3: number | null
  level3_sessions_last_7_days: number
  consecutive_active_days: number
  cumulative_fatigue: CumulativeFatigueSummary
  /** Explicación principal en español orientada al usuario */
  biological_reason: string
  /** Códigos máquina estables de reglas disparadas (ej. 'l3_under_48h', 'fatigue_extend_72h', 'consecutive_6_days') */
  triggered_rules: string[]
}
```

```ts
// src/engine/workoutGenerator.ts
export type MechanicalVector =
  | 'vertical_power'
  | 'horizontal_push_pull'
  | 'locomotion_spiral'
  | 'hinge_carry'

export type BlockSelectionSource =
  | 'direct_slot'
  | 'substitute_zone_map'
  | 'substitute_regression'
  | 'substitute_same_pattern'
  | 'substitute_global_safe'
  | 'orange_flushing'
  | 'yellow_l3_mobility'

export interface GeneratedBlockTrace {
  phase: SessionPhase
  slot_label: string
  exercise_id: string
  selection_source: BlockSelectionSource
  substituted_from_id?: string
  triggered_by_zones: BodyZone[]
  reason: string
}

export interface SessionGenerationInput {
  check_in: BodyCheckIn
  recent_sessions: readonly WorkoutSessionLog[]
  available_equipment: readonly EquipmentType[]
  catalog: readonly Exercise[]
  /** Marca temporal ISO 8601 inyectada por el llamador para determinismo absoluto */
  now_iso: string
  /** Nivel opcional solicitado (solo API del motor en Etapa 2); nunca puede superar max_allowed_level */
  requested_level?: TrainingLevel
}

export interface GeneratedSessionPlan {
  generated_at: string
  check_in_id: string
  /** Nivel recomendado por evaluateBiologicalRhythm antes de eventual degradación por fase vacía */
  recommended_level: TrainingLevel
  /** Nivel efectivo final (0..3) tras aplicar requested_level y degradación de seguridad por fase vacía */
  effective_level: TrainingLevel
  /** Siempre null cuando effective_level <= 1 (Nivel 0 Hibernación y Nivel 1 restaurativo sin vector mecánico) */
  mechanical_vector: MechanicalVector | null
  rhythm: BiologicalRhythmEvaluation
  traffic_light: TrafficLightSummary
  available_equipment: EquipmentType[]
  /** Siempre vacío cuando effective_level === 0; siempre 3 fases en orden estricto si effective_level >= 1 */
  blocks: WorkoutBlock[]
  /** Siempre igual a la suma exacta de planned_duration_sec de `blocks` (0 en Nivel 0) */
  estimated_duration_sec: number
  /** Alineado 1-a-1 por índice con el orden final de `blocks` (vacío en Nivel 0) */
  traces: GeneratedBlockTrace[]
  /** Mensajes de alto nivel en español (degradaciones, flushing insertado, +60 s Amarillo, Slot 0 omitido) */
  adaptations_summary: string[]
  /** En Nivel 0 (Hibernación), guía opcional sin carga fuera de `blocks` */
  hibernation_guidance: {
    message: string
    optional_breath_exercise_id: string | null
  } | null
}
```

### 3. Motor de Ritmo Biológico e Índice de Fatiga Acumulada (`src/engine/biologicalRhythm.ts`)

Todas las comparaciones temporales operan sobre milisegundos epoch derivados de `Date.parse(now_iso)` y `Date.parse(session.date)`. Si `now_iso` no es parseable (`Number.isNaN(nowMs)`), el motor lanza un `RangeError` explícito en lugar de propagar `NaN`. Cualquier sesión con fecha inválida o posterior a `now_iso` (`sessionMs > nowMs`) se ignora defensivamente para evitar distorsiones por reloj desajustado o respaldos importados. Siempre que se seleccione la "última sesión activa" o la "última sesión Nivel 3", las sesiones válidas se ordenan por `Date.parse(b.date) - Date.parse(a.date)` con desempate determinista `b.id.localeCompare(a.id)` (independiente del orden del arreglo de entrada).

Para toda operación de día calendario (tanto `countConsecutiveActiveDays` como `selectMechanicalVector` y el hash de desempate `fnv1a32`), se usa un único helper puro `toUtcCalendarDay(iso)`: valida `Date.parse(iso)` (lanzando `RangeError` si es `NaN`) y devuelve `new Date(Date.parse(iso)).toISOString().slice(0, 10)`, garantizando determinismo total incluso con offsets horarios mixtos (`Z` frente a `+02:00` o `-05:00`).

En `countConsecutiveActiveDays`, se construye el conjunto de días UTC `YYYY-MM-DD` que tienen al menos una sesión válida con `level_executed >= 1` y `sessionMs <= nowMs`. Si el día actual `D` ya contiene una sesión activa, el conteo retrocede desde `D` (`D, D-1, D-2...`) para que completar el 6.º día consecutivo hoy impida encadenar una segunda sesión activa el mismo día; si `D` aún no tiene sesión activa, retrocede desde `D-1` (`D-1, D-2...`).

#### 3.1 Cálculo del Índice Determinista de Fatiga Acumulada (últimas 72 h)

El cálculo aplica de forma homogénea a toda sesión activa válida (`level_executed` en `1`, `2` o `3`) dentro de la ventana semiabierta **`(nowMs - 72 h, nowMs]`** (`0 <= h < 72`, resuelta contra `catalogById`). Las sesiones de **Nivel 0 (*Hibernación*)** quedan estrictamente ignoradas (aportación `0`, bloques vacíos y cualquier dato de repeticiones/RPE prohibido e ignorado):

1.  **Decaimiento temporal (`recencyWeight`)**:
    *   `0 <= h < 24`: `0.72`
    *   `24 <= h < 48`: `0.60`
    *   `48 <= h < 72`: `0.50`
2.  **Carga sistémica de sesión (`sessionSystemic`)**:
    *   Para no penalizar como fatiga el estiramiento parasimpático (`feline_decompression`) ni el calentamiento (`stalking_dns`), `mainEventSec` suma `block.actual_duration_sec ?? block.planned_duration_sec` **exclusivamente sobre los bloques con `phase === 'main_event'`** (con fallback a todos los bloques únicamente si una sesión activa importada no trae bloques etiquetados `main_event`). Sea `mainMin = mainEventSec / 60`:
        *   Nivel 1: `4 + Math.min(6, mainMin * 0.8)` (máximo `10`, permitiendo recuperación activa diaria sin disparar falsos bloqueos de 72 h).
        *   Nivel 2: `22 + Math.min(16, mainMin * 1.4)` (máximo `38`).
        *   Nivel 3: `40 + Math.min(18, mainMin * 1.4)` (máximo `58`).
3.  **Carga excéntrica y de alta demanda (`sessionEccentric`)** (acotada a `30` por sesión):
    *   Evaluada sobre los bloques de `main_event` (o todos los bloques si la sesión importada no tiene `main_event`):
        *   `+4` por cada zona con `exercise.involved_zones[zone] === 3` (cuando `exercise` existe en `catalogById`).
        *   `+6` si `block.stopping_criterion === 'velocity_drop'` (aplica directamente desde el bloque incluso si `exercise_id` no existe en `catalogById`).
        *   `+5` si `block.stopping_criterion === 'elastic_freshness'` (aplica directamente desde el bloque incluso si `exercise_id` no existe en `catalogById`).
4.  **Ajuste por intensidad real ejecutada (`sessionRealIntensity`)** (aplica de forma homogénea a Niveles `1`, `2` y `3`; estrictamente ignorado en Nivel `0`; acotado a `[-11, +39]` por sesión; `0` si no existen datos opcionales):
    *   **RPE real del Evento Principal**: calculado con el helper compartido `computeSessionAverageRpe(session.blocks)` de `src/engine/sessionIntensity.ts` (prioriza bloques `main_event` con `rpe`, con fallback al promedio de todos los bloques con `rpe`). Para evitar saltos bruscos en decimales (`7.9` frente a `8.0`), se aplica sobre `roundedRpe = Math.round(avgRpe)`:
        *   `roundedRpe >= 8`: `+(roundedRpe - 7) * 7` (`RPE 8: +7`, `RPE 9: +14`, `RPE 10: +21`).
        *   `roundedRpe <= 5`: `-5` (sesión ejecutada con amplio margen de reserva vital).
        *   `6 <= roundedRpe <= 7`: `0` (esfuerzo objetivo sostenible).
        *   Fallback sin `rpe`: `0`.
    *   **Repeticiones reales opcionales del Evento Principal (`main_event_reps`)** (leídas mediante `parseSessionIntensityNotes(session.notes)` desde el marcador retrocompatible `[origo:intensity v=1 reps=<N>]` en `WorkoutSessionLog.notes`, válido para enteros `1..500`):
        *   **Significado en Nivel 3 (*La Caza*)**: contabiliza exclusivamente las **repeticiones totales acumuladas dentro del esfuerzo único continuo o flujo sin paradas** (nunca series repetitivas tipo `3x10` o `4x12`), manteniendo inmutable la regla del bloque único sin series.
        *   **Idempotencia estricta y seguridad `O(n)` del codec (`src/engine/sessionIntensity.ts`)**: utiliza una expresión regular estrictamente lineal sin solapamiento (`/\[origo:intensity[ \t]+v=1[ \t]+reps=([^\]\[\r\n]{0,32})\]/g`, excluyendo `[` y saltos de línea para impedir ReDoS `O(n²)` en respaldos de hasta 5 MB) que elimina incondicionalmente todo marcador cerrado (válido o corrupto). Fuera de la regex (preservando complejidad estrictamente `O(n)`), cuando un marcador ocupa su propia línea interior solo se elimina como máximo un salto `\r?\n` adyacente para conservar intacto el salto entre `"Línea 1"` y `"Línea 2"` y los párrafos `\n\n`, aplicando después `trim()` únicamente en bordes de `user_notes`. El grupo capturado se valida con `/^\d+$/` antes de `Number(...)` e `isValidMainEventReps` (`1..500`), devolviendo el último entero válido o `null` si ninguno lo es. `encodeSessionIntensityNotes(notes, mainEventReps)` devuelve `user_notes || undefined` cuando `mainEventReps` es `null`, `undefined` o inválido, y solo adjunta `\n[origo:intensity v=1 reps=<N>]` (o solo el marcador si `user_notes` está vacío) cuando es válido.
        *   Umbrales por `level_executed`:
            *   Nivel 1: bajo `<= 15`, alto `>= 40`.
            *   Nivel 2: bajo `<= 25`, alto `>= 60`.
            *   Nivel 3 (*La Caza*, esfuerzo único continuo): bajo `<= 20`, alto `>= 50`.
        *   Si `main_event_reps >= highThreshold`: `+Math.min(18, 10 + Math.round(((main_event_reps - highThreshold) / 10) * 3))`.
        *   Si `main_event_reps <= lowThreshold`: `-6` (corte temprano o volumen ligero con reserva vital).
        *   Entre `lowThreshold` y `highThreshold`, o si `main_event_reps === null`: `0` (fallback determinista puro sin alteración).
    *   **Garantía *"Estimular, No Aniquilar"***: un conteo alto de repeticiones o un `rpe >= 9` nunca se recompensa ni desbloquea más intensidad; actúa únicamente como señal conservadora que eleva `cumulative_fatigue.score` para extender la ventana de Nivel 3 a `72 h` o degradar el nivel del día siguiente. Además, el piso duro `< 48 h` tras cualquier Nivel 3 permanece inamovible incluso si `main_event_reps` fue bajo.
5.  **Modificador de recuperación (`sessionRecovery`)**:
    *   `post_session_feeling === 'depleted'`: `+22`
    *   `post_session_feeling === 'fatigued'`: `+14`
    *   `post_session_feeling === 'steady'`: `+0`
    *   `post_session_feeling === 'energized'`: `-3`
    *   `post_session_feeling === 'vital_elastic'`: `-6`
    *   `completed_decompression === false`: `+12`
6.  **Agregación y desglose**:
    *   Por sesión: `sessionTotal = Math.max(0, sessionSystemic + sessionEccentric + sessionRealIntensity + sessionRecovery)`.
    *   `cumulative_fatigue.score = clamp(0, 100, Math.round(sum(sessionTotal * recencyWeight)))`.
    *   Desglose informativo para UI y tests: cada subcampo (`systemic_load`, `eccentric_impact_load`, `real_intensity_load`, `recovery_modifier`) se calcula como `Math.round(sum(componente * recencyWeight))` (anotando que `score` aplica el piso `Math.max(0, ...)` por sesión y el tope `[0..100]`).
    *   Disparadores deterministas de `cumulative_fatigue.factors` (en español): se añade un factor legible cuando una sesión en las últimas 72 h aporta `main_event_reps >= highThreshold`, `roundedRpe >= 8`, `post_session_feeling === 'depleted' | 'fatigued'`, `completed_decompression === false` o `sessionEccentric >= 20`.
7.  **Carga residual zonal (últimas 48 h)**:
    *   Para evitar que bloques suaves de calentamiento o descompresión saturen todas las zonas, `zone_residual_load[zone]` se acumula **exclusivamente** desde bloques de `main_event` con `exercise.involved_zones[zone] >= 2` en sesiones activas de `(nowMs - 48 h, nowMs]` (`0 <= h < 48`): `zone_residual_load[zone] = Math.min(6, zone_residual_load[zone] + exercise.involved_zones[zone] * (h < 24 ? 1.0 : 0.6))`.

**Tabla verificada de calibración (`< 24 h`, `24–48 h` y `48–72 h`)** sobre una sesión Nivel 3 real generada (~`6 min` de `main_event` → `sessionSystemic = 48.4`, `sessionEccentric = 30`, base = `78.4`):

| Ventana | Escenario histórico reciente | Cálculo `sessionTotal × weight` | `score` | Decisión de ritmo |
| :--- | :--- | :--- | :-: | :--- |
| `< 24 h (0.72)` | L3 (`18 h`), `vital_elastic`, sin reps/RPE | `(78.4 - 6) × 0.72` | **52** | `< 55` → Nivel 2 bajo `< 48 h` (sin falsa fatiga crítica) |
| `< 24 h (0.72)` | L3 (`18 h`), `steady`, sin reps/RPE | `78.4 × 0.72` | **56** | `>= 55` → Nivel 1 (`l3_under_48h_moderate_fatigue`) |
| `< 24 h (0.72)` | L3 (`18 h`), `fatigued (+14)`, sin reps/RPE | `(78.4 + 14) × 0.72` | **67** | `>= 55` → Nivel 1 (`l3_under_48h_moderate_fatigue` + `l3_under_24h_fatigued`) |
| `< 24 h (0.72)` | L3 (`18 h`), `reps = 75 (+18)`, `rpe = 9 (+14)`, `steady` | `(78.4 + 32) × 0.72` | **79** | `>= 70` → Nivel 1 (`fatigue_force_l1`) |
| `24–48 h (0.60)` | L3 (`30 h`), `vital_elastic`, sin reps/RPE | `(78.4 - 6) × 0.60` | **43** | `< 55` → Nivel 2 bajo `< 48 h` |
| `24–48 h (0.60)` | L3 (`30 h`), `fatigued (+14)`, sin reps/RPE | `(78.4 + 14) × 0.60` | **55** | `>= 55` → Nivel 1 (`l3_under_48h_moderate_fatigue`) |
| `48–72 h (0.50)` | L3 (`50 h`), `vital_elastic`, sin reps/RPE | `(78.4 - 6) × 0.50` | **36** | `< 45` → Habilita L3 en fresco |
| `48–72 h (0.50)` | L3 (`50 h`, `vital_elastic`) + L1 martes (`25 h`, `vital_elastic`, `main = 4 min`) | `36.2 + Math.max(0, 4 + 3.2 - 6) × 0.60` | **37** | `< 45` → Habilita L3 en fresco (agenda L-X-V intacta) |
| `48–72 h (0.50)` | L3 (`50 h`, `vital_elastic`) + L1 martes (`25 h`, `steady`, `main = 4 min`) | `36.2 + (4 + 3.2) × 0.60` | **41** | `< 45` → Habilita L3 en fresco |
| `48–72 h (0.50)` | L3 (`50 h`), `reps = 15 (-6)`, `rpe = 5 (-5)`, `vital_elastic (-6)` | `(78.4 - 17) × 0.50` | **31** | `< 45` → Habilita L3 en fresco |
| `48–72 h (0.50)` | L3 (`50 h`), `rpe = 9 (+14)` solo, `steady` | `(78.4 + 14) × 0.50` | **46** | `>= 45` → Extiende a `72 h` |
| `48–72 h (0.50)` | L3 (`50 h`), `reps = 65 (+15)` solo, `energized (-3)` | `(78.4 + 12) × 0.50` | **45** | `>= 45` → Extiende a `72 h` |
| `48–72 h (0.50)` | L3 (`50 h`), `fatigued (+14)` solo, sin reps/RPE | `(78.4 + 14) × 0.50` | **46** | `>= 45` → Extiende a `72 h` |
| `48–72 h (0.50)` | L3 (`50 h`), `!completed_decompression (+12)`, `steady` | `(78.4 + 12) × 0.50` | **45** | `>= 45` → Extiende a `72 h` |
| `48–72 h (0.50)` | L3 (`50 h`), `reps = 75 (+18)`, `rpe = 9 (+14)`, `steady` | `(78.4 + 32) × 0.50` | **55** | `>= 45` → Extiende a `72 h` |

Umbrales exactos exportados de fatiga acumulada:

*   `FATIGUE_EXTEND_72H_THRESHOLD = 45`: extiende la ventana de Nivel 3 de `48 h` a `72 h` cuando la última caza ocurrió hace `48–72 h`.
*   `FATIGUE_MODERATE_THRESHOLD = 55`: combinado con `>= 3` zonas en Rojo fuerza Nivel 0, y combinado con `< 48 h` tras Nivel 3 degrada el techo de Nivel 2 a Nivel 1.
*   `FATIGUE_BLOCK_LEVEL3_THRESHOLD = 60`: bloquea Nivel 3 incluso con `>= 72 h` (por ejemplo tras varias sesiones exigentes de Nivel 2 en las últimas 48 h).
*   `FATIGUE_FORCE_LEVEL1_THRESHOLD = 70`: limita el día a Nivel 1 (*Forrajeo y Suelo de Bebé*) para descargar SNC y tejidos.

#### 3.2 Reglas Jerárquicas de Nivel Recomendado (`0` a `3`)

El motor aplica techos sucesivos (tomando siempre el mínimo `max_allowed_level`), cubre de forma exhaustiva las 25 combinaciones `(sleep_quality 1..5 × perceived_energy 1..5)` y registra cada regla activada como código máquina estable en `triggered_rules`:

1.  **Frenos absolutos a Nivel 0 (*Hibernación*)**:
    *   `consecutive_active_days >= 6` (`'consecutive_6_days'`).
    *   Sueño crítico con baja energía: `sleep_quality === 1 && perceived_energy <= 2` (`'critical_sleep_energy'`).
    *   Daño zonal masivo: `red_zones.length >= 5` (`'red_zones_massive'`), o `red_zones.length >= 3 && (sleep_quality <= 2 || cumulative_fatigue.score >= FATIGUE_MODERATE_THRESHOLD)` (`'red_zones_plus_fatigue'`).
2.  **Frenos a Nivel 1 (*Forrajeo y Suelo de Bebé*)**:
    *   `red_zones.length >= 3` (con `< 5` zonas en Rojo y sueño/fatiga no críticos; luego sujeto a cobertura real `impact === 0` en las 3 fases) (`'red_zones_3_or_more'`).
    *   `orange_zones.length >= 3` (`'orange_zones_3_or_more'`).
    *   Sueño o energía en mínimo o ambos bajos: `sleep_quality === 1 || perceived_energy === 1 || (sleep_quality <= 2 && perceived_energy <= 2)` (`'low_sleep_or_energy_l1'`).
    *   `cumulative_fatigue.score >= FATIGUE_FORCE_LEVEL1_THRESHOLD` (`'fatigue_force_l1'`).
    *   Última sesión activa (`level_executed >= 1`) hace `< 24 h` con `post_session_feeling === 'depleted'` (`'recent_depleted_under_24h'`).
3.  **Frenos de Ventana 48–72 h, Fatiga, Semáforo y Preparación sobre Nivel 3 (*La Caza*)**:
    *   `red_zones.length >= 1` (1–2 zonas en Rojo): techo Nivel 2 (`'red_zones_block_l3'`), en coherencia con [ARCHITECTURE.md §3.6](../../ARCHITECTURE.md#L58) (*Verde: disponible para todos los niveles, incluida La Caza*) y la decisión `OQ3`.
    *   `hours_since_last_level3 < 48`: techo Nivel 2 (`'l3_under_48h'`); además evalúa de forma independiente (dos `if` separados, nunca `else if`, para emitir ambos códigos si coinciden) si `cumulative_fatigue.score >= FATIGUE_MODERATE_THRESHOLD` (`'l3_under_48h_moderate_fatigue'`) y si `hours_since_last_level3 < 24` con la **última sesión Nivel 3** terminada en `'fatigued'` o `'depleted'` (`'l3_under_24h_fatigued'`), degradando en cualquiera de ambos casos a Nivel 1.
    *   `48 <= hours_since_last_level3 < 72`:
        *   Nivel 3 habilitado **solo** si `sleep_quality >= 4`, `perceived_energy >= 4`, `orange_zones.length === 0`, `red_zones.length === 0`, la última Nivel 3 no terminó `'depleted'` y `cumulative_fatigue.score < FATIGUE_EXTEND_72H_THRESHOLD`.
        *   Si falla por fatiga (`cumulative_fatigue.score >= 45` o última Nivel 3 `'depleted'`): techo Nivel 2 (o Nivel 1 si fatiga `>= 70`) (`'fatigue_extend_72h'`).
        *   Si falla por sueño/energía/Naranja: techo Nivel 2 (`'readiness_extend_72h'`).
    *   `level3_sessions_last_7_days >= 3` (contando sesiones Nivel 3 en ventana semiabierta `(nowMs - 168 h, nowMs]`, estrictamente `0 <= h < 168`): techo Nivel 2 (`'l3_weekly_cap'`).
    *   `cumulative_fatigue.score >= FATIGUE_BLOCK_LEVEL3_THRESHOLD`: techo Nivel 2 (`'fatigue_block_l3'`).
    *   `sleep_quality === 2 || perceived_energy === 2` (con el otro `>= 3`): techo Nivel 2 (`'moderate_sleep_or_energy_l2'`).
4.  **Asignación de `recommended_level`, `level3_window_status` y `hours_remaining_for_level3`**:
    *   Tras aplicar todas las reglas de techo anteriores, `recommended_level = max_allowed_level`. Si el llamador pasa `requested_level`, `effective_level = Math.min(requested_level, max_allowed_level)` (nunca supera el techo de seguridad).
    *   **Precedencia determinista de `level3_window_status`** (garantizando `level3_window_status === 'available' ⇔ max_allowed_level === 3`):
        1.  Si `max_allowed_level === 0` → `'blocked_by_hibernation'`.
        2.  Si `red_zones.length >= 1` o `orange_zones.length >= 3` → `'blocked_by_traffic_light'`.
        3.  Si `hours_since_last_level3 !== null && hours_since_last_level3 < 48` → `'blocked_under_48h'`.
        4.  Si `hours_since_last_level3 !== null && hours_since_last_level3 < 72` y falló por fatiga/`'depleted'` → `'extended_to_72h_by_fatigue'`.
        5.  Si `hours_since_last_level3 !== null && hours_since_last_level3 < 72` y falló por sueño/energía/Naranja → `'extended_to_72h_by_readiness'`.
        6.  Si `level3_sessions_last_7_days >= 3` → `'blocked_weekly_cap'`.
        7.  Si `cumulative_fatigue.score >= 60` o `recent_depleted_under_24h` → `'blocked_by_fatigue'`.
        8.  Si `max_allowed_level < 3` (p. ej. sueño/energía `<= 2`) → `'blocked_by_readiness'`.
        9.  En caso contrario (`max_allowed_level === 3`) → `'available'`.
    *   **`hours_remaining_for_level3`** (cálculo temporal puro independiente de bloqueos no temporales): `Math.ceil(48 - h)` si `h < 48`; `Math.ceil(72 - h)` si `48 <= h < 72` y la ventana se extendió a 72 h (por fatiga o preparación); `null` en cualquier otro caso.

### 4. Semáforo Corporal de 10 Zonas y Orden de Filtrado (`src/engine/trafficLight.ts` y `src/engine/workoutGenerator.ts`)

El orden es inmutable (Regla Biológica #7):

1.  **Paso 1 — Equipamiento primero (en `workoutGenerator.ts`)**: normalizar `available_equipment` vía `normalizeAvailableEquipment(...)` (asegurando `'none'`) y filtrar `catalog` mediante `isExerciseAvailableForEquipment(exercise, normalizedEquipment)` junto con `exercise.is_whole_body === true`. Ningún ejercicio fuera de este subconjunto puede entrar en selección ni en cascada de sustitución.
2.  **Paso 2 — Frescura tendinosa de tren inferior (`isElasticLowerBodyFresh` en `trafficLight.ts`)**: define `ELASTIC_LOWER_BODY_ZONES = ['ankles', 'knees', 'hips', 'posterior_chain', 'lower_back'] as const` y `isElasticLowerBodyFresh(zonesStatus)` devuelve `true` exclusivamente cuando las 5 zonas están en `0` (Verde), habilitando la evaluación de Slot 0 (`elastic_freshness`).
3.  **Paso 3 — Evaluación del semáforo (`evaluateExerciseSafety` en `trafficLight.ts`)**:
    *   Recopila todas las zonas bloqueantes en `blocking_zones` ordenadas por severidad (`Rojo > Naranja > Amarillo`) y luego por `involved_zones[zone]` descendente, aplicando precedencia determinista de `reason`: `red_zone_blocked > orange_zone_overload > orange_elastic_blocked > yellow_level3_eccentric_blocked > safe`. Si `allowed === false`, `yellow_affected_zones` y `orange_flushing_zones` se devuelven vacíos (`[]`).
    *   **Rojo (`3`)**: si existe cualquier `zone` en `red_zones` con `exercise.involved_zones[zone] > 0` → `allowed = false` (`'red_zone_blocked'`). Bloqueo absoluto.
    *   **Naranja (`2`)**:
        *   Si existe cualquier `zone` en `orange_zones` con `exercise.involved_zones[zone] >= 2` → `allowed = false` (`'orange_zone_overload'`).
        *   Si `exercise.stopping_criterion === 'elastic_freshness'` y existe cualquier `zone` en `orange_zones` con `exercise.involved_zones[zone] >= 1` → `allowed = false` (`'orange_elastic_blocked'`).
        *   Si `allowed === true`, el ejercicio no es `elastic_freshness` y `exercise.involved_zones[zone] === 1` → se añade `zone` a `orange_flushing_zones`.
    *   **Amarillo (`1`)**:
        *   En Nivel 3 (*La Caza*): si existe `zone` en `yellow_zones` con `exercise.involved_zones[zone] === 3` y `(exercise.stopping_criterion === 'velocity_drop' || exercise.stopping_criterion === 'elastic_freshness')` → `allowed = false` (`'yellow_level3_eccentric_blocked'`, evitando picos excéntricos/pliométricos repetidos en la zona fatigada).
        *   Si `allowed === true`: cualquier `zone` en `yellow_zones` con `exercise.involved_zones[zone] >= 2` se registra en `yellow_affected_zones` (para reducir `-15 %` la duración en `main_event`), y toda `yellow_zones` en Nivel 3 dispara la regla de `+60 s` de movilidad suave.

### 5. Ensamblaje de 3 Fases, Plantillas de Slots y Cascada Determinista (`src/engine/workoutGenerator.ts`)

#### 5.1 Vectores Mecánicos, Plantillas por `(Nivel × Vector)` y Duración Ajustada

Cuando `effective_level >= 2`, `selectMechanicalVector` valida `now_iso` mediante `toUtcCalendarDay(now_iso)` (`RangeError` si es inválido) y elige un vector mecánico determinista rotando sobre `MECHANICAL_VECTORS = ['vertical_power', 'horizontal_push_pull', 'locomotion_spiral', 'hinge_carry']`. Cuando `effective_level <= 1` (Nivel 0 *Hibernación* o Nivel 1 restaurativo, que usa slots fijos sin vector mecánico), `GeneratedSessionPlan.mechanical_vector` es siempre `null`:

*   Filtra sesiones históricas válidas (`Date.parse(date) <= nowMs` y `level_executed >= 2`), ordenadas por `Date.parse(date)` descendente y desempate `id.localeCompare` descendente.
*   Construye el conjunto `blockPatterns` con los `primary_pattern` de los bloques `main_event` **no-`elastic_freshness`** resueltos en el catálogo de la última sesión. Para cada vector, suma sobre sus 3 slots `s`: `+2` si `blockPatterns.has(s[0])`, si no `+1` si `s[1]` existe y `blockPatterns.has(s[1])` (desempate por orden canónico de `MECHANICAL_VECTORS`). Si la puntuación máxima es `> 0`, avanza al siguiente índice `(matchedIndex + 1) % 4`.
*   Si no existe historial `level_executed >= 2`, no hay bloques resolubles o los 4 vectores obtienen puntuación `0`, calcula `fnv1a32(toUtcCalendarDay(now_iso)) % 4`, donde `fnv1a32(input)` ejecuta FNV-1a de 32 bits **sin signo** (`hash = 0x811c9dc5`, por cada código UTF-16 `hash = Math.imul(hash ^ code, 0x01000193)`, devolviendo `hash >>> 0`).

Cada plantilla define slots ordenados con listas de patrones prioritarios (`preferred_patterns: MovementPattern[]`), de modo que perfiles con equipamiento (`pullup_bar`, `rings`, `rope`, `sled`) seleccionen tracción real (`'pull'`) y perfiles solo con `['none']` (donde no existen ejercicios `'pull'` en `main_event`) degraden al segundo patrón prioritario sin fallar:

| Fase | Nivel 1 (*Forrajeo y Suelo de Bebé*) | Nivel 2 (*Exploración Tribal*) | Nivel 3 (*La Caza* — bloque único) |
| :--- | :--- | :--- | :--- |
| **`stalking_dns`** | 2 slots: `['mobility']`, `['core', 'mobility']` | 3 slots: `['mobility']`, `['locomotion', 'mobility']`, `['core', 'mobility']` | 3 slots: `['mobility']`, `['locomotion', 'core', 'mobility']`, `['mobility', 'hinge', 'push']` |
| **`main_event`** | 3 slots suaves (`stopping_criterion ∈ {'breath_flow', 'technical_limit'}`): `['mobility', 'core']`, `['locomotion', 'hinge', 'squat']`, `['core', 'mobility']` | **Slot 0 opcional `elastic_freshness`** (solo si `isElasticLowerBodyFresh` y existe candidato elástico seguro; si no, se omite sin sustituir) + 3 slots no elásticos del vector | **Slot 0 opcional al inicio `elastic_freshness`** (solo si `isElasticLowerBodyFresh` y existe candidato elástico seguro; si no, se omite sin sustituir) + **3 slots no elásticos de esfuerzo único continuo** del vector (sin series repetitivas ni repetición de ejercicio) |
| **`feline_decompression`** | 3 slots `['mobility']` (priorizando `feline_stretch` / `contrology_spine`) | 3 slots `['mobility']` dirigidos a zonas cargadas en `main_event` | 3 slots `['mobility']` dirigidos a zonas cargadas en `main_event` |

Vectores en `main_event` (3 slots principales no elásticos):

*   `vertical_power`: `['pull', 'push', 'core']`, `['squat', 'locomotion', 'hinge']`, `['core', 'mobility']`
*   `horizontal_push_pull`: `['push', 'core']`, `['pull', 'locomotion', 'hinge']`, `['locomotion', 'core']`
*   `locomotion_spiral`: `['locomotion', 'mobility']`, `['core', 'push']`, `['hinge', 'squat', 'locomotion']`
*   `hinge_carry`: `['hinge', 'locomotion']`, `['pull', 'push', 'core']`, `['squat', 'core', 'mobility']`

Duración planificada (`computeAdjustedDurationSec` en `src/engine/trafficLight.ts`):

*   Bloques `elastic_freshness`: siempre exactamente `exercise.default_duration_sec` (nunca se extienden ni reducen para proteger la frescura tendinosa).
*   Bloques en `stalking_dns` y `feline_decompression`: siempre `exercise.default_duration_sec` como base (sujetos únicamente al incremento `+60 s` de movilidad en Amarillo Nivel 3).
*   Bloques no elásticos en `main_event`:
    *   Nivel 3: si `default_duration_sec <= 45` o `stopping_criterion === 'velocity_drop'`, escalado proporcional seguro `Math.min(120, Math.round(dur * 1.4))` (evitando inflar sprints cortos de `25 s` por encima de `35 s`); para el resto, `Math.min(150, Math.max(90, Math.round(dur * 1.5)))`, situando el trabajo puro de Nivel 3 en `~4–8 min` (`~12–18 min` totales con 3 fases) conforme a las duraciones del catálogo de Etapa 1.
    *   Nivel 2: `Math.min(120, Math.round(dur * 1.25))`.
    *   Nivel 1: `exercise.default_duration_sec`.
*   Reducción por Amarillo (`status === 1`): aplicada **exclusivamente a bloques no elásticos de `main_event`** y **después** del escalado por nivel cuando `safety.yellow_affected_zones.length > 0`: `Math.max(30, Math.round(scaled * 0.85))`.

#### 5.2 Orden de Ensamblaje por Escasez, Selección Determinista y Cascada de Sustitución (`OQ4 Opción C`)

Para prevenir la inanición entre fases con zonas en Rojo (`hips`, `core`, `lower_back` en `['none']`, donde `main_event` tiene solo 1–2 ejercicios seguros compartidos con `stalking_dns`), el motor **ensambla las fases en orden de escasez**:

1.  **`main_event` primero** (calcula también las zonas trabajadas `impact >= 2` para dirigir `feline_decompression`).
2.  **`stalking_dns` segundo**.
3.  **`feline_decompression` tercero**.

Antes de asignar cualquier candidato en los slots de una fase, se aplica la **guarda de reserva de cobertura (`canConsumeWithoutStarvingOtherPhases`)**: para cada fase aún pendiente de ensamblar (`'stalking_dns'` o `'feline_decompression'`, dado que `'main_event'` siempre se ensambla primero), calcula de forma independiente su pool de candidatos seguros sin usar en `equipmentPool` (`allowed_phases.includes(pendingPhase)`, `allowed_levels.some((l) => l <= level)`, `stopping_criterion !== 'elastic_freshness'` y `evaluateExerciseSafety(...).allowed === true`). Si la fase pendiente tiene `>= 1` candidato disponible, el slot actual descarta cualquier ejercicio cuya elección reduzca ese conteo a `0`. Al finalizar el ensamblaje, el arreglo final `blocks` (y su `traces` paralelo 1-a-1) se emite estrictamente en el orden biológico **`[...stalkingBlocks, ...mainBlocks, ...decompressionBlocks]`**.

Reglas de selección por slot sobre `equipmentPool`:

1.  **Slot 0 `elastic_freshness` (Niveles 2 y 3 únicamente cuando `isElasticLowerBodyFresh === true`)**:
    *   Filtra únicamente candidatos de `equipmentPool` con `phase: 'main_event'`, `allowed_levels.includes(level)`, `stopping_criterion === 'elastic_freshness'`, `!usedExerciseIds.has(id)` y `evaluateExerciseSafety(...).allowed === true`.
    *   Si existe al menos uno, puntúa con `scoreCandidate` (con `slotIndex = 0`) y lo coloca en índice `0` de `mainBlocks`.
    *   Si **no existe** ninguno seguro (p. ej. porque `core` está en Naranja o Rojo pese al tren inferior Verde), **Slot 0 se omite limpiamente** registrando el motivo en `adaptations_summary` y **nunca** entra en la cascada de sustitución no elástica.
2.  **Restricciones de `stopping_criterion` en slots no-Slot-0**:
    *   Todos los slots no-Slot-0 de `main_event` (Niveles 1, 2 y 3) y las 4 capas de la cascada excluyen explícitamente `stopping_criterion === 'elastic_freshness'`, impidiendo apilar bloques pliométricos o colar bloques elásticos cuando `!isElasticLowerBodyFresh`.
    *   En Nivel 1, los slots de `main_event` y las capas 1–3 de la cascada filtran a `stopping_criterion ∈ {'breath_flow', 'technical_limit'}` (excluyendo `velocity_drop`; solo se permite relajar `velocity_drop` en capa 4 si de otro modo `main_event` quedaría con `0` bloques).
3.  **Prioridad de `preferred_patterns` y `scoreCandidate`**:
    *   Se toma el **primer patrón** de `preferred_patterns` que cuente con al menos un candidato pre-semáforo elegible en `equipmentPool` (aplicando exactamente el filtro previo al semáforo del punto 4: `allowed_phases.includes(phase)`, `allowed_levels.includes(level)`, `stopping_criterion` permitido, `!usedExerciseIds` y `canConsumeWithoutStarvingOtherPhases`). Si ninguno de `preferred_patterns` tiene candidatos elegibles, el slot salta directamente a capa 4 (`substitute_global_safe`) con `substituted_from_id: undefined` y `triggered_by_zones: []`.
    *   Sobre ese subconjunto, `scoreCandidate` calcula:
        *   Penalización escalonada no acumulativa (`if / else if`, tope `-50`) por repetición en las últimas 3 **sesiones activas** (`level_executed >= 1`, `sessionMs <= nowMs`): `-50` si estuvo en la última sesión activa; si no, `-25` si estuvo en la 2.ª o 3.ª.
        *   Penalización acotada por carga residual zonal de 48 h (**solo en `stalking_dns` y `main_event`**, nunca en `feline_decompression`), aplicada únicamente a zonas con `exercise.involved_zones[z] >= 2`: `-Math.min(30, Math.round(sum_{z: impact>=2}(exercise.involved_zones[z] * zone_residual_load[z]) * 1.5))` (siempre `< 50`, de modo que la rotación zonal nunca supere el freno anti-repetición).
        *   Bonificación por aprovechamiento del equipamiento activo en `main_event`: `+10` si `exercise.required_equipment` contiene algún elemento distinto de `'none'`.
        *   Bonificación de afinidad de intensidad en Nivel 3 `main_event`: `+12` si `!exercise.allowed_levels.includes(1)` (evitando que *La Caza* seleccione ejercicios suaves de Nivel 1 por encima de movimientos propios de Nivel 2/3).
        *   Bonificación dirigida en `feline_decompression`: `+12` por cada zona donde `exercise.involved_zones[z] === 1` y `z` haya tenido `impact >= 2` en `main_event` o pertenezca a `orange_zones`, más `+6` si `exercise.origin` es `'feline_stretch'` o `'contrology_spine'`.
        *   Desempate 100 % determinista: `` fnv1a32(`${utcDay}:${phase}:${slotIndex}:${exercise.id}`) `` en orden **ascendente**, seguido de `exercise.id.localeCompare` ascendente. Numeración fija de `slotIndex`: en `main_event` de Niveles `2..3`, Slot 0 elástico usa `0` y los 3 slots del vector usan siempre `1, 2, 3` (incluso si Slot 0 se omite); en Nivel 1 `main_event`, `stalking_dns` y `feline_decompression` se usa `0..n-1`.
4.  **Candidato ideal y cascada explícita de sustitución**:
    *   Se elige el candidato ideal de mayor puntuación del patrón resuelto (sin filtrar aún por semáforo, sí filtrado por equipamiento, fase, `allowed_levels.includes(level)`, `stopping_criterion` permitido, `!usedExerciseIds` y guarda de reserva).
    *   Si `evaluateExerciseSafety(ideal)` devuelve `allowed: true` → se emite con `selection_source: 'direct_slot'`.
    *   Si `allowed: false` → se ejecuta la **cascada explícita de 4 capas**, guardando `substituted_from_id = ideal.id`. Todas las capas exigen pertenencia a `equipmentPool`, `allowed_phases.includes(phase)`, exclusión de `elastic_freshness` (y en Nivel 1 `main_event` exclusión de `velocity_drop` en capas 1–3), `evaluateExerciseSafety(...).allowed === true`, `!usedExerciseIds` y guarda de reserva; cada capa evalúa en **dos pasadas** de nivel (primero candidatos con `allowed_levels.includes(level)`, y solo si no existe ninguno, candidatos con `allowed_levels.some((l) => l <= level)`):
        1.  **`substitute_zone_map`**: recorrer `safety.blocking_zones` (ya ordenadas `Rojo > Naranja > Amarillo` e impacto descendente) y evaluar `ideal.zone_substitutes[zone]`.
        2.  **`substitute_regression`**: recorrer el DAG `regression_id` desde `ideal` (con conjunto `visited` defensivo).
        3.  **`substitute_same_pattern`**: mejor candidato seguro de `equipmentPool` con el mismo `primary_pattern` que `ideal`.
        4.  **`substitute_global_safe`**: mejor candidato seguro de `equipmentPool` de cualquier `primary_pattern` dentro de `phase` (única capa que puede relajar `velocity_drop` en Nivel 1 si de otro modo `main_event` quedaría vacía).
    *   Si ninguna de las 4 capas devuelve candidato para un slot, el slot se omite (si la fase ya tiene `>= 1` bloque válido) o dispara el fallo de cobertura de fase si la fase queda con `0` bloques.

#### 5.3 Garantía de Flushing en Naranja, +60 s en Amarillo Nivel 3 e Invariantes de Salida

*   **Fusión no destructiva de `adaptation_note`**: siempre que una pasada añada una nota a un bloque existente (sustitución + *flushing* o *flushing* + `+60 s` Amarillo), concatena con separador (`` prev ? `${prev} · ${note}` : note ``) sin sobrescribir la nota previa.
*   **Flushing Naranja (`status === 2`) con cobertura voraz (*greedy set cover*)**:
    *   Identifica las `orange_zones` ya cubiertas con `impact === 1` por algún bloque existente de `stalking_dns` o `feline_decompression` (concatenando la nota de *flushing* en su `adaptation_note`).
    *   Para las `orange_zones` aún descubiertas, ejecuta hasta un máximo de **3 bloques extra** una selección voraz sobre **ambas fases** (`feline_decompression` y `stalking_dns`): en cada paso elige el candidato seguro y no usado de `equipmentPool` (`allowed_levels.some((l) => l <= level)`, no `elastic_freshness`) que maximice el número de zonas Naranja pendientes cubiertas (`impact === 1`), desempatando por: (1) `feline_decompression` sobre `stalking_dns`, (2) `scoreCandidate` descendente, (3) `exercise.id.localeCompare` ascendente. Inserta el bloque en su fase con `selection_source: 'orange_flushing'`, `slot_label: 'Flushing Naranja'` y `adaptation_note` explícita.
    *   Si una zona en Naranja no dispone de ningún candidato seguro debido a zonas en Rojo concurrentes (p. ej. `shoulders = 3` junto a `wrists = 2` con `['none']`), el motor no falla: omite la inserción y añade un aviso explícito en `adaptations_summary`.
*   **Movilidad extra en Amarillo (`status === 1`) en Nivel 3**:
    *   Definición formal de bloque de movilidad elegible: bloque en `stalking_dns` o `feline_decompression` cuyo ejercicio cumple `primary_pattern === 'mobility'` (incluidos los bloques de movilidad que acabe de añadir la pasada `orange_flushing`).
    *   Para cada zona en `yellow_zones` (manteniendo un contador acumulado `extraYellowSec` con tope **`180 s`** por sesión y un conjunto `yellowBoostedBlockIds` de bloques ya bonificados): al inicio de cada iteración comprueba **`if (extraYellowSec + 60 > 180) break`**. Recorre primero los bloques de movilidad ya presentes en orden **`stalking_dns` y luego `feline_decompression`** buscando uno cuyo `exercise_id` no esté en `yellowBoostedBlockIds` y tenga `involved_zones[zone] === 1` (máximo `+60 s` por bloque individual), sumándole `+60 s` a `planned_duration_sec`, añadiendo su `exercise_id` a `yellowBoostedBlockIds`, sumando `60` a `extraYellowSec` y concatenando el motivo en `adaptation_note`.
    *   Si ningún bloque elegible sin bonificación cubre esa zona, busca un candidato seguro y no usado de `equipmentPool` con `primary_pattern === 'mobility'`, `involved_zones[zone] === 1`, `allowed_levels.some((l) => l <= 3)` y no `elastic_freshness`, priorizando `feline_decompression` sobre `stalking_dns` y desempatando por `scoreCandidate` descendente luego `exercise.id.localeCompare` ascendente; lo inserta con duración `60 s`, `selection_source: 'yellow_l3_mobility'`, `slot_label: 'Movilidad Amarillo N3'`, añade inmediatamente su `exercise_id` a `yellowBoostedBlockIds` (impidiendo que una segunda zona Amarilla le sume otros `+60 s`) y suma `60` a `extraYellowSec`. Si tampoco existe candidato seguro, registra el aviso en `adaptations_summary`.
*   **Invariantes de salida y degradación por fase vacía (`OQ3 Opción A`)**:
    *   En toda sesión activa (`effective_level >= 1`): `blocks` se ordena `[...stalkingBlocks, ...mainBlocks, ...decompressionBlocks]`, `traces.length === blocks.length` alineado 1-a-1 por índice, `estimated_duration_sec === blocks.reduce((acc, b) => acc + b.planned_duration_sec, 0)`, y si existe un bloque `elastic_freshness` ocupa estrictamente el primer lugar de `main_event`.
    *   Si cualquiera de las 3 fases queda con `0` bloques seguros (por ejemplo, alguno de los 12 pares de dos zonas en Rojo con `['none']`, o las 10 zonas en Rojo):
        *   Si `effective_level > 1`, el motor reintenta automáticamente el ensamblaje completo a `effective_level = 1`.
        *   Si incluso en Nivel 1 alguna de las 3 fases queda con `0` bloques seguros, el motor devuelve **Nivel 0 (*Hibernación*)** con `recommended_level: rhythm.recommended_level`, `effective_level: 0`, `mechanical_vector: null`, `blocks: []`, `traces: []`, `estimated_duration_sec: 0`, explicación biológica explícita del bloqueo Rojo sin cobertura segura y `hibernation_guidance: { message, optional_breath_exercise_id: 'exp-feline-constructive-rest' }` (o `null` si ese ID no existiera en `catalog`) fuera de `blocks`.

### 6. Persistencia en Dexie (`src/db/database.ts`)

Se mantienen `OrigoDatabase` v1 (`bodyCheckIns: 'id, date'`, `workoutSessions: 'id, date, level_executed'`, `equipmentProfiles: 'id'`) y `backup.ts` (`schema_version: 1`) sin alteraciones estructurales. Contratos de entrada exportados:

```ts
// src/db/database.ts
export interface BodyCheckInInput {
  id?: string
  date: string
  sleep_quality: RatingScale1To5
  perceived_energy: RatingScale1To5
  zones_status: BodyZoneStatusMap
  notes?: string
}

export interface WorkoutSessionLogInput {
  id?: string
  date: string
  level_executed: TrainingLevel
  check_in_id?: string
  equipment_profile_id?: string
  /** Obligatorio con >= 1 bloque en Niveles 1..3; debe estar vacío/omitido en Nivel 0 */
  blocks?: WorkoutBlock[]
  completed_decompression: boolean
  post_session_feeling: PostSessionFeeling
  notes?: string
  /** Opcional entero 1..500 solo en Niveles 1..3; prohibido en Nivel 0 */
  main_event_reps?: number | null
  /** Opcional entero 1..10 solo en Niveles 1..3 (aplicado a bloques main_event sin rpe); prohibido en Nivel 0 */
  session_rpe?: RpeScale | null
}
```

Se añaden **cinco** helpers públicos tipados sobre `origoDb`, garantizando **100 % de paridad de validación con `parseAndValidateBackup` (`src/db/backup.ts`)** y capturando excepciones de almacenamiento (`QuotaExceededError`, `DatabaseClosedError`) en `DbActionResult`:

*   `saveBodyCheckIn(db = origoDb, input)`: valida `isStrictIsoDateString(date)`, `sleep_quality` y `perceived_energy` enteros `1..5`, `zones_status` con exactamente las 10 `BODY_ZONES` (`0..3`, sin claves desconocidas ni reservadas) y `notes` string si está definido. Resuelve el ID como `input.id?.trim() || generateEntityId('checkin')` (generalizando el patrón existente de `generateProfileId` en `database.ts:70-79` y `upsertEquipmentProfile` en `database.ts:182`), persiste dentro de `db.transaction('rw', db.bodyCheckIns, ...)` y devuelve `DbActionResult<BodyCheckIn>`.
*   `listRecentBodyCheckIns(db = origoDb, limit = 14)`: si `limit <= 0` devuelve `[]`; lee `db.bodyCheckIns.toArray()`, ordena cronológicamente en JS por `Date.parse(b.date) - Date.parse(a.date)` con desempate determinista `b.id.localeCompare(a.id)` (evitando desorden lexicográfico con offsets ISO mixtos) y devuelve `.slice(0, limit)`.
*   `getLatestBodyCheckIn(db = origoDb)`: reutiliza `listRecentBodyCheckIns(db, 1)` y devuelve el primer elemento o `null`.
*   `saveWorkoutSessionLog(db = origoDb, input)`: valida `isStrictIsoDateString(date)`, `level_executed` en `0..3`, `completed_decompression` booleano, `post_session_feeling` válido, `check_in_id`/`equipment_profile_id` no vacíos tras recortar si vienen definidos, y todos los campos de cada `WorkoutBlock` (`phase`, `exercise_id` no vacío, `planned_duration_sec > 0`, `actual_duration_sec >= 0` si presente, `stopping_criterion`, `rpe` entero `1..10`, `substituted_from_id` no vacío si presente, `adaptation_note` string, `completed` booleano). En **Nivel 0 (*Hibernación*)** rechaza `blocks.length > 0`, `main_event_reps != null` y `session_rpe != null`, y sanea `notes` con `encodeSessionIntensityNotes(input.notes, null)` para eliminar cualquier marcador residual. En **Niveles 1–3** exige `blocks.length >= 1`, valida `main_event_reps` (`1..500` si presente) y `session_rpe` (`1..10` si presente, aplicándolo a bloques `main_event` sin `rpe`), codifica `notes` de forma idempotente vía `encodeSessionIntensityNotes(input.notes, input.main_event_reps)`, resuelve el ID como `input.id?.trim() || generateEntityId('session')`, persiste en `db.transaction('rw', db.workoutSessions, ...)` y devuelve `DbActionResult<WorkoutSessionLog>`.
*   `listRecentWorkoutSessions(db = origoDb, limit = 30)`: si `limit <= 0` devuelve `[]`; lee `db.workoutSessions.toArray()`, ordena cronológicamente en JS por `Date.parse(b.date) - Date.parse(a.date)` con desempate `b.id.localeCompare(a.id)` y devuelve `.slice(0, limit)`.

### 7. Interfaz de Etapa 2 (`src/App.tsx`, `src/pages/TodaySessionPage.tsx`, `src/components/`)

*   **Navegación y preservación de estado (`src/App.tsx`)**:
    *   Amplía `AppTab = 'today' | 'library' | 'equipment'` abriendo en `'today'` por defecto. La vista se denomina **Hoy / Sesión** con etiqueta compacta **`"Hoy"`** en el botón de navegación (`grid-cols-3 sm:flex`, relleno móvil ajustado `px-2.5 sm:px-4` para evitar desbordamiento de `"Equipamiento"` en pantallas de `320–360 px`).
    *   Mantiene `<TodaySessionPage />` montado mediante alternancia de visibilidad CSS (`className={activeTab === 'today' ? '' : 'hidden'}`) para que cambiar a **Biblioteca** o **Equipamiento** (o pulsar `onOpenEquipmentTab`) **nunca destruya** el `GeneratedSessionPlan` en memoria ni el formulario de check-in en edición.
    *   Mantiene `historyRevision` incrementado únicamente cuando `refreshProfiles()` completa con éxito (tras importar un respaldo en `EquipmentBackupPage` o en `visibilitychange`).
*   **Metadatos y utilidades de presentación (`src/components/sessionMeta.ts`)**:
    *   Centraliza diccionarios de alto contraste en español (`ZONE_STATUS_META`, `TRAINING_LEVEL_FULL_META` componiendo niveles `1..3` desde `libraryMeta.ts` más Nivel `0`, `POST_SESSION_FEELING_LABELS`, `MECHANICAL_VECTOR_LABELS`, `SELECTION_SOURCE_LABELS`, `SLEEP_SCALE_LABELS`, `ENERGY_SCALE_LABELS`), el constructor `createDefaultGreenZones()` y `formatDurationMinSec(seconds)`.
*   **Selector de Check-in Pre-Sesión (`src/components/BodyTrafficLightSelector.tsx`)**:
    *   Componente controlado de alto contraste que captura las 10 zonas (`BODY_ZONES` + `BODY_ZONE_LABELS`) en 4 botones táctiles (`min-h-11`, `aria-pressed`) con acción rápida *"Reiniciar a Verde"*, selectores `1–5` de sueño y energía, conteo vivo por color y notas libres (`<= 1000` caracteres).
*   **Vista diaria de Check-in y Generador (`src/pages/TodaySessionPage.tsx`)**:
    *   Estado inicial fijo del formulario de check-in: `zonesStatus = createDefaultGreenZones()`, `sleepQuality = 4`, `perceivedEnergy = 4`, `notes = ''`, y `previewNowIso` capturado en estado (actualizado al montar, tras `historyRevision`, al pulsar *"Generar Sesión del Día"* y tras registrar una sesión, evitando llamar a `new Date()` dentro de `useMemo`).
    *   Al montar y al cambiar `historyRevision`, carga `getLatestBodyCheckIn` y `listRecentWorkoutSessions` dentro de `try/catch` (degradando con seguridad si IndexedDB falla): actualiza siempre `recentSessions` y la insignia informativa del último check-in guardado, pero **nunca sobrescribe** los valores del formulario de check-in ni destruye un plan activo en pantalla (evitando arrastrar molestias de días previos o clobbering tras `visibilitychange` al aire libre).
    *   Calcula **`isStale = plan !== null && !isSaved && currentSignature !== planInputSignature`** (suprimiendo el aviso una vez confirmada y guardada la sesión). `currentSignature` cubre `(zonesStatus, sleepQuality, perceivedEnergy, activeProfile.available_equipment)` junto con la huella completa de `recentSessions` (`` recentSessions.map((s) => `${s.id}:${s.date}:${s.level_executed}:${s.post_session_feeling}:${s.completed_decompression}:${s.notes ?? ''}:${s.blocks.map((b) => `${b.exercise_id}:${b.actual_duration_sec ?? b.planned_duration_sec}:${b.rpe ?? ''}`).join(',')}`).join('|') ``, detectando también sobrescrituras in-place por ID en respaldos `merge`). Si `isStale` es `true`, muestra un banner no destructivo *"Parámetros o historial modificados — pulsa Generar Sesión del Día para actualizar"*.
    *   Botón **"Generar Sesión del Día"**: captura un `nowIso = new Date().toISOString()` fresco, sincroniza `previewNowIso = nowIso`, reinicia `isSaved = false` y `saveError = null`, y guarda `BodyCheckIn` vía `saveBodyCheckIn` (si `!readOnlyMode`); si `readOnlyMode === true` o falla el guardado en disco, continúa en memoria con ID sintético `'checkin-readonly-<timestamp>'` (registrando `persistedCheckInId = undefined` para no persistir referencias colgantes en Dexie) y aviso visible no bloqueante. Ejecuta `generateDailySession(...)` con `EXERCISES` y `activeProfile.available_equipment` (sin selector de `requested_level` en UI en Etapa 2), guarda `planEquipmentProfileId = activeProfile.id` y monta `` <SessionPlanView key={`${plan.check_in_id}-${plan.generated_at}`} ... /> `` para garantizar reinicio limpio del formulario local en cada regeneración.
    *   Al confirmar el guardado en `SessionPlanView`: construye `WorkoutSessionLogInput` con `date: new Date().toISOString()` al momento de confirmar, `equipment_profile_id: planEquipmentProfileId`, `check_in_id: persistedCheckInId` (omitido si el check-in no se guardó en Dexie), `blocks` marcando `completed: block.phase === 'feline_decompression' ? payload.completed_decompression : true` (o `[]` en Nivel 0), y fuerza `session_rpe: null`, `main_event_reps: null`, `completed_decompression: true` cuando `plan.effective_level === 0`.
    *   Gestiona `modalStack: Exercise[]` y renderiza `ExerciseDetailModal` al pulsar *"Ver pasos"* desde cualquier bloque o desde la guía respiratoria de Nivel 0.
    *   Al pie muestra las últimas 5 sesiones registradas en `workoutSessions` con fecha, nivel ejecutado, sensación, notas limpias (`parseSessionIntensityNotes`), repeticiones (si constan) y RPE medio (`computeSessionAverageRpe`).
*   **Vista del Plan y Confirmación (`src/components/SessionPlanView.tsx`)**:
    *   Encabezado con **`effective_level`** (`0`–`3`, indicando también `recommended_level` si hubo degradación por fase vacía), distintivo de vector mecánico (solo cuando `mechanical_vector !== null`; omitido en Niveles `0` y `1`), duración estimada (`formatDurationMinSec`), indicador de fatiga acumulada (`0–100`) con desglose desplegable de `factors`, motivo biológico y resumen de adaptaciones.
    *   En Nivel 0 (*Hibernación*): mensaje claro de descanso total (`0 min`), tarjeta informativa opcional de `exp-feline-constructive-rest` resuelta con `getExerciseById` (botón *"Ver pasos"* → `onInspectExercise`, separada de `blocks`) y formulario simplificado **"Registrar día de Hibernación"** (`post_session_feeling` con valor inicial `'steady'`, notas libres, enviando siempre `completed_decompression: true`, `session_rpe: null` y `main_event_reps: null`, con idéntica guarda `disabled={readOnlyMode || isSaving || isSaved}` y feedback inline de `saveError`).
    *   En Niveles 1–3: tres secciones explícitas (`SESSION_PHASE_LABELS`), tarjetas por par `(blocks[i], traces[i])` resueltas con `getExerciseById` mostrando nombre, duración (`formatDurationMinSec`), insignia y guía de **criterio de parada** (`STOPPING_CRITERION_LABELS`), equipamiento, traza de sustitución (`substituted_from_id` → nombre + `adaptation_note`) o *flushing* / `+60 s Amarillo`, y botón *"Ver pasos"* → `onInspectExercise`.
    *   Panel **"Registrar sesión completada"** (`OQ1 Opción A`, solo Niveles 1–3): `post_session_feeling` (inicial `'vital_elastic'`), casilla `completed_decompression` (inicial `true`), selector opcional de **RPE (1–10)** con botón explícito *"Quitar RPE"*, campo numérico opcional de **repeticiones totales acumuladas del Evento Principal (`1–500`)** con validación inline (rechazando `< 1`, `> 500` o decimales) y micro-copia *"En La Caza refleja las repeticiones acumuladas dentro del esfuerzo único continuo sin series; solo para calibrar tu recuperación, nunca para buscar el fallo"*, y notas libres (máx. `1000` caracteres). Deshabilita el doble registro sobre el mismo plan (`disabled={readOnlyMode || isSaving || isSaved}`) y muestra error inline si `saveWorkoutSessionLog` falla.

## Alternatives Considered

### Alternativa A: Borrador efímero del plan generado en `localStorage` o tabla auxiliar v2 de Dexie (`OQ1`)

*   **Ventajas**: mantiene visible la vista previa de la sesión generada tras un cierre o recarga accidental del navegador móvil sin contaminar `workoutSessions` ni alterar `domain.ts`.
*   **Inconvenientes**: introduce una segunda fuente de estado persistente fuera de `workoutSessions` que exige invalidación explícita al cambiar de día, editar el perfil de equipamiento o importar un respaldo JSON en modo `replace`.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ1`): persistir un borrador duplica la superficie de estado con riesgo de desincronización entre almacenes, mientras que mantener `TodaySessionPage` montada en memoria durante la navegación y regenerar deterministamente desde el último `BodyCheckIn` guardado en Dexie reproduce el mismo plan en un toque tras una recarga completa.

### Alternativa B: Guardar sesiones generadas directamente en `workoutSessions` añadiendo `status: 'planned' | 'completed'` (`OQ1`)

*   **Ventajas**: concentra borradores y sesiones ejecutadas en una única tabla respaldada en JSON.
*   **Inconvenientes**: obliga a modificar el contrato inmutable `origo-app/src/types/domain.ts` y el validador `origo-app/src/db/backup.ts`, acumula registros `'planned'` huérfanos cada vez que el usuario prueba configuraciones del semáforo y exige inventar o relajar `post_session_feeling` antes de haber entrenado.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ1`): conservar `workoutSessions` exclusivamente para sesiones confirmadas mantiene intactos `domain.ts` y el esquema de respaldo v1, evita ruido en el cálculo de 48–72 h y elimina deuda de migración para las Etapas 3 y 4.

### Alternativa C: Ventana fija de 72 h o ventana fija de 48 h sin índice de fatiga acumulada (`OQ2`)

*   **Ventajas**: regla de corte única con menos ramas condicionales y pruebas unitarias más cortas.
*   **Inconvenientes**: un corte rígido en 72 h bloquea agendas habituales de 48 h (lunes–miércoles–viernes) incluso con recuperación plena; un corte rígido en 48 h sin fatiga acumulada ignora el desgaste real de sesiones previas exigentes (alto volumen, alta carga excéntrica o salida `'depleted'`).
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ2`): la ventana dual `48–72 h` gobernada por el índice determinista de fatiga acumulada (volumen del Evento Principal, carga excéntrica, RPE/repeticiones reales opcionales y sensación post-sesión) honra el rango del PRD v1.4 sin sacrificar ni agendas recuperadas de 48 h ni protección ante agotamiento real.

### Alternativa D: Subconjunto parcial de 5 zonas "críticas" o añadir ejercicios `impact === 0` al catálogo de Etapa 1 para `main_event` (`OQ3`)

*   **Ventajas**: diferenciar 5 zonas axiales permite sesiones activas en combinaciones periféricas; añadir ejercicios `impact === 0` en `main_event` cubriría los 12 pares de dos zonas en Rojo con `['none']`.
*   **Inconvenientes**: fijar un subconjunto de 5 zonas introduce una jerarquía ausente en el PRD v1.4 (dejando fuera `core` y `posterior_chain`); introducir ejercicios con `impact === 0` en las 10 zonas dentro de `main_event` reabre el catálogo ya validado en Etapa 1 y tensiona el principio biológico de reclutar `>= 3` articulaciones en cadena cinética.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ3`): considerar críticas las 10 `BodyZone`, exigir siempre `impact === 0` en Rojo y degradar a Nivel 0 (*Hibernación*, `blocks: []`) con guía respiratoria fuera de `blocks` cuando falte cobertura en cualquier fase preserva la seguridad absoluta y mantiene congelado el catálogo de Etapa 1.

### Alternativa E: Puntuación plana sin cascada explícita o Nivel 3 limitado a un único ejercicio en `main_event` (`OQ4`)

*   **Ventajas**: una puntuación plana evita tablas de slots; un solo ejercicio en `main_event` reduce al mínimo la duración del bloque principal en Nivel 3.
*   **Inconvenientes**: prescindir de la cascada desaprovecha `zone_substitutes` y el DAG `regression_id` verificados en Etapa 1 y debilita la trazabilidad (*"candidato original → sustituto"*); con un único ejercicio en `main_event` (mediana del catálogo `60 s`), el esfuerzo puro quedaría en `1–2 min`, muy lejos del estímulo global previsto en el PRD v1.4.
*   **Motivo de descarte**: Descartada (decisión de diseño `OQ4`): las plantillas de slots por `(Nivel × Vector)` con listas de patrones prioritarios, ensamblaje por escasez y cascada explícita (`zone_substitutes` → `regression_id` → mismo patrón → patrón global seguro) garantizan trazabilidad, variedad sin repeticiones y esfuerzo único continuo sin series repetitivas.

### Alternativa F: Añadir campo `main_event_reps` a `WorkoutSessionLog` en `domain.ts` y subir el respaldo JSON a `schema_version: 2`

*   **Ventajas**: almacenamiento tipado de primer nivel sin necesidad de marcador estructurado en `notes`.
*   **Inconvenientes**: modifica `origo-app/src/types/domain.ts`, rompe la compatibilidad directa con copias de seguridad `schema_version: 1` y exige mantener lógica de migración de esquemas en `src/db/backup.ts` antes de la Etapa 3.
*   **Motivo de descarte**: Descartada (decisión de diseño de persistencia v1): combinar el campo nativo `WorkoutBlock.rpe` con un marcador idempotente y retrocompatible `[origo:intensity v=1 reps=<N>]` en `WorkoutSessionLog.notes` permite capturar la intensidad real opcional sobreviviendo a exportaciones/importaciones JSON v1 sin alterar `domain.ts` ni `backup.ts`.

## Non-Functional Requirements

*   **Determinismo y pureza (`src/engine/`)**: para idénticos `(check_in, recent_sessions, available_equipment, catalog, now_iso, requested_level)`, el motor debe retornar una salida profundamente igual (`toEqual`). Prohibido el uso de `Math.random()`, `Date.now()`, `new Date()` sin parámetro, acceso a `window`/`document` o importaciones de React/Dexie dentro de `src/engine/`.
*   **Rendimiento en dispositivos móviles offline**: la evaluación del ritmo biológico y el ensamblaje completo sobre 113 ejercicios y hasta 30 sesiones recientes se ejecutan de forma síncrona en `< 5 ms` en memoria sin bloquear la interacción táctil ni requerir Web Workers.
*   **Privacidad y operación 100 % Offline-First**: el check-in, la generación de sesión y el registro en IndexedDB funcionan íntegramente en modo avión, sin llamadas de red ni telemetría externa.
*   **Compatibilidad retroactiva del almacenamiento local**: `OrigoDatabase` permanece en `version(1)` y `backup.ts` en `schema_version: 1`; cualquier respaldo exportado en Etapa 1 sigue siendo importable y toda sesión registrada en Etapa 2 (con o sin `main_event_reps` / `rpe`) pasa `parseAndValidateBackup` sin errores.
*   **Accesibilidad y ergonomía al aire libre**: los controles del semáforo de 10 zonas, sueño/energía y confirmación de sesión mantienen alto contraste sobre fondo oscuro, tamaño táctil mínimo `44 px` (`min-h-11`), etiquetas textuales y numéricas además del color (legible para usuarios con daltonismo) y atributos ARIA (`aria-pressed`, `fieldset`/`legend`).

## Risks & Limits

| Riesgo / Límite | Impacto | Mitigación en Etapa 2 |
| :--- | :--- | :--- |
| **Reloj del dispositivo adelantado o respaldos con fechas futuras/inválidas** | Podría distorsionar `hours_since_last_level3` o producir horas negativas. | `biologicalRhythm.ts` valida `now_iso`, descarta sesiones con timestamp inválido o posterior a `now_iso` (`sessionMs > nowMs`) y acota diferencias a `>= 0`. |
| **Edición manual de un respaldo JSON que corrompa `[origo:intensity v=1 reps=<N>]` en `notes` o seguridad de parseo** | Falla al leer repeticiones, texto sucio en UI o riesgo de ReDoS con cadenas largas (hasta 5 MB). | `sessionIntensity.ts` usa regex estrictamente lineal `O(n)` sin solapamiento (`/\[origo:intensity[ \t]+v=1[ \t]+reps=([^\]\[\r\n]{0,32})\]/g`), valida `/^\d+$/` + entero `[1..500]` (fallback `null`), elimina marcadores válidos o corruptos de `user_notes`, la UI limita `notes` a `1000` caracteres y renderiza texto plano en React sin HTML sin escapar. |
| **Aproximación de conteo único de repeticiones en ejercicios heterogéneos o isométricos** | 50 saltos no equivalen mecánicamente a 50 dominadas; los isométricos no tienen repeticiones. | El campo es estrictamente opcional (dejarlo vacío activa el fallback determinista con impacto `0`), se complementa con el RPE percibido (`1–10`) y nunca incrementa la intensidad recomendada; solo actúa como freno conservador de recuperación. |
| **IndexedDB bloqueado, en modo solo lectura o `QuotaExceededError`** | Error al persistir check-in o sesión en navegación privada estricta o cuota llena. | `saveBodyCheckIn` y `saveWorkoutSessionLog` capturan excepciones de almacenamiento en `DbActionResult` (`{ ok: false, error }`); `TodaySessionPage` respeta `readOnlyMode` y en fallo de guardado permite generar y visualizar la sesión en memoria con aviso visible. |
| **Escalabilidad de `listRecentWorkoutSessions(limit = 30)` y crecimiento multianual en IndexedDB** | Más de 30 sesiones en 7 días truncarían la ventana semanal; tras años de uso `.toArray()` crece linealmente. | Ordenación por `Date.parse` antes del corte y ventana de 30 sesiones suficiente para uso humano real (~1–2 sesiones/día durante >15 días); la Etapa 4 añadirá archivado/poda opcional con respaldo JSON. |
| **Frontera de medianoche UTC en `countConsecutiveActiveDays`** | En husos horarios americanos (`UTC-5`/`UTC-6`), sesiones vespertinas cercanas a `00:00Z` pueden cambiar de fecha UTC y cortar una racha de 6 días. | Compromiso explícito de Etapa 2 para mantener pureza y determinismo independiente del huso horario de ejecución; la Etapa 4 podrá añadir preferencia opcional de zona horaria local. |
| **Múltiples `BodyCheckIn` guardados en el mismo día (`OQ1`)** | Regenerar varias veces antes de entrenar añade filas en `bodyCheckIns` que podrían sesgar mapas de calor futuros. | Documentado como límite explícito de Etapa 2: cada `WorkoutSessionLog` referencia su `check_in_id` exacto, y la analítica de Etapa 4 deduplicará por día calendario tomando el check-in vinculado a la sesión o el último del día. |
| **Estado desactualizado tras importar un backup JSON en `EquipmentBackupPage` o `visibilitychange`** | `TodaySessionPage` podría mostrar un plan Nivel 3 invalidado por historial importado o sobrescribir ediciones en curso al desbloquear el móvil. | `App.tsx` mantiene `TodaySessionPage` montada (`hidden`) e incrementa `historyRevision` solo tras refrescos exitosos; `TodaySessionPage` recarga `recentSessions` sin sobrescribir jamás el formulario ni borrar el plan, e incluye una huella de `recentSessions` en `isStale` para advertir de inmediato si el historial cambió. |
| **Catálogo sin ejercicios `'pull'` en `['none']` dentro de `main_event`** | Un slot rígido de `'pull'` fallaría o marcaría falsas sustituciones por lesión sin equipamiento. | Cada slot declara una lista priorizada `preferred_patterns` (p. ej. `['pull', 'push', 'core']`): con barra/anillas elige `'pull'`, y con `['none']` resuelve el siguiente patrón disponible sin registrarlo como sustitución por lesión. |
| **Olvido del usuario al no confirmar *"Registrar sesión completada"*** (`OQ1 Opción A`) | La sesión entrenada no entraría en `workoutSessions` ni activaría el bloqueo de 48–72 h. | Botón destacado de registro al final de `SessionPlanView` y listado visible de últimas sesiones registradas en la misma pantalla; en la Etapa 3 el Cronómetro de Caza automatizará este guardado al cerrar la Fase 3. |

## Additional Resources

*   [PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx](../../PRD%20%26%20Arquitectura%20Maestra%20-%20ORIGO%20%28RA%C3%8DZ%29.docx) (v1.4, Secciones 2, 3, 5 y 7)
*   [ARCHITECTURE.md](../../ARCHITECTURE.md) (Capa Elefante y reglas inmutables del motor de ritmo y lesiones)
*   [GEMINI.md](../../GEMINI.md) (Gobernanza y comandos de verificación obligatorios)
*   [PROGRESS.md](../../PROGRESS.md) (Hitos cerrados de Etapas 0–1 y alcance de Etapa 2)
*   [etapa-1-local-db-catalog-library.md](./etapa-1-local-db-catalog-library.md) (Diseño aprobado de la Etapa 1)
*   [origo-app/src/types/domain.ts](../../origo-app/src/types/domain.ts) (Contratos SSOT inmutables)

## Future Improvements

*   **Automatización del registro y tiempos reales por bloque (Etapa 3 — Cronómetro de Caza)**: al completar cada fase en vivo, el cronómetro poblará `actual_duration_sec`, `completed` y `rpe` por bloque automáticamente al finalizar `feline_decompression`, eliminando el riesgo de olvido del registro manual.
*   **Progresión asimétrica longitudinal de impactos (+10–15 % semanal, Etapa 3–4)**: sobre el historial acumulado de bloques reales `elastic_freshness` y duraciones ejecutadas, el motor podrá aplicar topes progresivos semanales de volumen de impacto tendinoso.
*   **Analítica ancestral y mapa de calor de molestias recurrentes (Etapa 4)**: las series temporales persistidas en `bodyCheckIns` y `workoutSessions` alimentarán directamente el calendario de ritmos biológicos y la detección de zonas repetidamente en Naranja/Rojo.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Todas las rutas son relativas a la raíz del repositorio. Permanecen **sin modificar** `origo-app/src/types/domain.ts`, `origo-app/src/types/domain.test.ts`, `origo-app/src/db/backup.ts`, `origo-app/src/data/exercises.ts`, `origo-app/src/data/catalog/*.ts`, `origo-app/src/engine/equipmentFilter.ts`, `origo-app/src/components/ExerciseDetailModal.tsx`, `origo-app/src/pages/EquipmentBackupPage.tsx`, `origo-app/tsconfig.app.json` y `origo-app/package.json` (no se añaden dependencias externas).

El trabajo se estructura en **4 fases secuenciales** con puntos de control verificables; no se incluye código de implementación en este documento.

### Target Files to Create/Modify

#### Fase 1 — Motor Biológico Determinista Puro (`origo-app/src/engine/`) y Suite Vitest

##### 1. `origo-app/src/engine/sessionIntensity.ts` (Crear)

*   **Tipo / Alcance**: Módulo puro de intensidad real opcional en `WorkoutSessionLog` (sin React, DOM ni Dexie).
*   **Por qué es necesario**: persiste y extrae las repeticiones acumuladas opcionales del Evento Principal (`1..500`; en Nivel 3 dentro del esfuerzo único continuo sin series) de forma retrocompatible con `schema_version: 1`, y centraliza el cálculo de RPE medio para `biologicalRhythm.ts` y `TodaySessionPage.tsx`.
*   **Cambios propuestos**:
    *   Exportar `MIN_MAIN_EVENT_REPS = 1`, `MAX_MAIN_EVENT_REPS = 500` y `ParsedSessionNotes`.
    *   `isValidMainEventReps(value: unknown): value is number`: comprueba entero finito en `[1, 500]`.
    *   `parseSessionIntensityNotes(notes?: string): ParsedSessionNotes`: usa regex estrictamente lineal `O(n)` `/\[origo:intensity[ \t]+v=1[ \t]+reps=([^\]\[\r\n]{0,32})\]/g`, valida el grupo capturado con `/^\d+$/` antes de `Number(...)` e `isValidMainEventReps` (`1..500`), devuelve el último entero válido (o `null` si falta o todos son inválidos), elimina incondicionalmente todos los marcadores cerrados (válidos o corruptos) y, fuera de la regex (`O(n)`), elimina como máximo un `\r?\n` adyacente cuando el marcador ocupa una línea interior (conservando `"Línea 1\nLínea 2"` y `\n\n` internos) más `trim()` en bordes de `user_notes`.
    *   `encodeSessionIntensityNotes(notes: string | undefined, mainEventReps?: number | null): string | undefined`: limpia primero vía `parseSessionIntensityNotes(notes).user_notes` (idempotencia estricta); si `isValidMainEventReps(mainEventReps)` es `true`, devuelve `` user_notes ? `${user_notes}\n[origo:intensity v=1 reps=${mainEventReps}]` : `[origo:intensity v=1 reps=${mainEventReps}]` ``; en caso contrario (`null`, `undefined` o inválido) devuelve `user_notes || undefined`.
    *   `computeSessionAverageRpe(blocks: readonly WorkoutBlock[]): number | null`: promedia `rpe` sobre los bloques `phase === 'main_event'` que tengan `rpe` definido; si ninguno lo tiene, promedia sobre todos los bloques con `rpe`; devuelve valor redondeado a 1 decimal o `null` si no existe ningún `rpe`.

##### 2. `origo-app/src/engine/trafficLight.ts` (Crear)

*   **Tipo / Alcance**: Módulo puro del Semáforo Corporal de 10 Zonas y duración ajustada (sin React, DOM ni Dexie).
*   **Por qué es necesario**: aísla las reglas inmutables `0..3` compartidas por `biologicalRhythm.ts` y `workoutGenerator.ts`.
*   **Cambios propuestos**:
    *   Exportar `TrafficLightSummary`, `ExerciseSafetyCheck` y `ELASTIC_LOWER_BODY_ZONES = ['ankles', 'knees', 'hips', 'posterior_chain', 'lower_back'] as const`.
    *   `summarizeTrafficLight(zonesStatus: BodyZoneStatusMap): TrafficLightSummary`: clasifica las 10 `BODY_ZONES` en `green_zones`, `yellow_zones`, `orange_zones` y `red_zones` en orden canónico.
    *   `isElasticLowerBodyFresh(zonesStatus: BodyZoneStatusMap): boolean`: devuelve `true` solo si las 5 zonas de `ELASTIC_LOWER_BODY_ZONES` están en `0` (Verde).
    *   `evaluateExerciseSafety(exercise: Exercise, trafficLight: TrafficLightSummary, level: ActiveTrainingLevel): ExerciseSafetyCheck`: aplica precedencia `red_zone_blocked > orange_zone_overload > orange_elastic_blocked > yellow_level3_eccentric_blocked > safe`; recopila todas las zonas bloqueantes ordenadas `Rojo > Naranja > Amarillo` e impacto descendente; si `allowed === false` devuelve `yellow_affected_zones: []` y `orange_flushing_zones: []`; si `allowed === true` reporta `yellow_affected_zones` (`impact >= 2`) y `orange_flushing_zones` (`impact === 1` en ejercicios no `elastic_freshness`).
    *   `computeAdjustedDurationSec(exercise: Exercise, level: ActiveTrainingLevel, phase: SessionPhase, safety: ExerciseSafetyCheck): number`: aplica las reglas exactas de `Technical Plan §5.1` (`elastic_freshness` sin alterar; `stalking_dns`/`feline_decompression` sin escalar; `main_event` N3 proporcional `Math.min(120, Math.round(dur * 1.4))` si `dur <= 45` o `velocity_drop` y `Math.min(150, Math.max(90, Math.round(dur * 1.5)))` para el resto; N2 `Math.min(120, Math.round(dur * 1.25))`; N1 `dur`; reducción `-15 %` `Math.max(30, Math.round(scaled * 0.85))` **solo en `main_event`** no elástico y **después** del escalado si `yellow_affected_zones.length > 0`).

##### 3. `origo-app/src/engine/biologicalRhythm.ts` (Crear)

*   **Tipo / Alcance**: Módulo puro del Motor de Ritmo Biológico e Índice de Fatiga Acumulada (sin React, DOM ni Dexie).
*   **Por qué es necesario**: implementa la separación dual `48–72 h` de Nivel 3 (*La Caza*), los 6 días activos consecutivos, la matriz `5 × 5` de sueño/energía, los frenos zonales y la fatiga acumulada real.
*   **Cambios propuestos**:
    *   Exportar constantes nombradas: `LEVEL3_HARD_MIN_HOURS = 48`, `LEVEL3_OPTIMAL_HOURS = 72`, `LEVEL3_MAX_PER_7_DAYS = 3`, `CONSECUTIVE_ACTIVE_DAYS_LIMIT = 6`, `FATIGUE_EXTEND_72H_THRESHOLD = 45`, `FATIGUE_MODERATE_THRESHOLD = 55`, `FATIGUE_BLOCK_LEVEL3_THRESHOLD = 60`, `FATIGUE_FORCE_LEVEL1_THRESHOLD = 70`, `RECENCY_WEIGHTS = { under24h: 0.72, under48h: 0.60, upTo72h: 0.50 }`, `REP_THRESHOLDS_BY_LEVEL = { 1: { low: 15, high: 40 }, 2: { low: 25, high: 60 }, 3: { low: 20, high: 50 } }`.
    *   Exportar `toUtcCalendarDay(iso: string): string` (valida `Date.parse(iso)` lanzando `RangeError` si es `NaN`, devuelve `new Date(ms).toISOString().slice(0, 10)`), `Level3WindowStatus`, `CumulativeFatigueSummary`, `BiologicalRhythmInput`, `BiologicalRhythmEvaluation`.
    *   `countConsecutiveActiveDays(recentSessions: readonly WorkoutSessionLog[], nowIso: string): number`: valida `nowIso`, filtra sesiones válidas con `level_executed >= 1` y `sessionMs <= nowMs`, extrae días vía `toUtcCalendarDay` y cuenta consecutivos hacia atrás desde `D` (si `D` ya tiene sesión activa) o desde `D-1`.
    *   `computeCumulativeFatigue(recentSessions: readonly WorkoutSessionLog[], catalogById: ReadonlyMap<string, Exercise>, nowIso: string): CumulativeFatigueSummary`: aplica la fórmula recalibrada de `Technical Plan §3.1` en la ventana semiabierta `(nowMs - 72 h, nowMs]` (`0 <= h < 72`), midiendo volumen y excéntrica sobre `main_event` (con `+6`/`+5` aplicados directamente desde `block.stopping_criterion`), integrando `computeSessionAverageRpe` (`Math.round(avgRpe)`) y `parseSessionIntensityNotes` homogéneamente para Niveles `1..3`, ignorando Nivel `0` y fechas futuras/inválidas, calculando los subcampos ponderados y redondeados, emitiendo `factors` deterministas y acumulando `zone_residual_load` (acotado a `[0..6]`) exclusivamente desde bloques de `main_event` con `impact >= 2` en `(nowMs - 48 h, nowMs]`.
    *   `evaluateBiologicalRhythm(input: BiologicalRhythmInput): BiologicalRhythmEvaluation`: ejecuta la jerarquía exhaustiva de `Technical Plan §3.2` (ordenación de última sesión por `Date.parse` desc + `id.localeCompare` desc, `hours_since_last_level3` como float sin redondear, `perceived_energy === 1` → Nivel 1, evaluación independiente de `'l3_under_48h_moderate_fatigue'` y `'l3_under_24h_fatigued'` como dos `if` separados, ventana semanal semiabierta `0 <= h < 168`, precedencia completa de `Level3WindowStatus` garantizando `'available' ⇔ max_allowed_level === 3`, cálculo puro de `hours_remaining_for_level3`, `biological_reason` en español y códigos máquina `triggered_rules`).

##### 4. `origo-app/src/engine/workoutGenerator.ts` (Crear)

*   **Tipo / Alcance**: Orquestador puro de generación de sesiones de 3 fases (sin React, DOM ni Dexie).
*   **Por qué es necesario**: ejecuta la tubería completa equipamiento → semáforo → ensamblaje por escasez (`main_event` → `stalking_dns` → `feline_decompression`) → cascada → *flushing* / `+60 s` Amarillo → verificación de invariantes y degradación segura a Nivel 0.
*   **Cambios propuestos**:
    *   Exportar `MECHANICAL_VECTORS`, `HIBERNATION_OPTIONAL_BREATH_EXERCISE_ID = 'exp-feline-constructive-rest'`, `MechanicalVector`, `BlockSelectionSource`, `GeneratedBlockTrace`, `SessionGenerationInput`, `GeneratedSessionPlan`.
    *   `selectMechanicalVector(recentSessions, catalogById, nowIso): MechanicalVector`: implementa la inferencia exacta de `Technical Plan §5.1` (validando `nowIso` vía `toUtcCalendarDay`, excluyendo `elastic_freshness`, puntuación por pertenencia de conjunto `+2`/`+1` sobre los 3 slots, fallback a `fnv1a32(toUtcCalendarDay(nowIso)) % 4` sin historial o si los 4 vectores puntúan `0`, usando FNV-1a sin signo `>>> 0`).
    *   `generateDailySession(input: SessionGenerationInput): GeneratedSessionPlan`:
        1.  Normaliza equipamiento con `normalizeAvailableEquipment` y filtra `catalog` **antes** del semáforo con `isExerciseAvailableForEquipment` + `exercise.is_whole_body === true`.
        2.  Evalúa `summarizeTrafficLight` y `evaluateBiologicalRhythm`, acotando `effective_level = Math.min(requested_level ?? recommended_level, max_allowed_level)`.
        3.  Si `effective_level === 0`, devuelve plan de Hibernación (`blocks: []`, `traces: []`, `mechanical_vector: null`, `estimated_duration_sec: 0`, `hibernation_guidance` con `exp-feline-constructive-rest` solo si existe en `catalog`). Si `effective_level === 1`, establece `mechanical_vector = null`; solo si `effective_level >= 2` calcula `mechanical_vector = selectMechanicalVector(...)`.
        4.  Ensambla en orden **`main_event` → `stalking_dns` → `feline_decompression`** con guarda `canConsumeWithoutStarvingOtherPhases` (sobre las fases pendientes `'stalking_dns'` / `'feline_decompression'`), Slot 0 `elastic_freshness` exclusivo (`slotIndex = 0`) en Niveles `2..3` si `isElasticLowerBodyFresh` (se omite sin cascada si no existe candidato seguro), slots no-Slot-0 (`slotIndex = 1, 2, 3` en N2/N3) excluyendo siempre `elastic_freshness` (y en Nivel 1 restringiendo a `breath_flow`/`technical_limit` en capas 1–3), filtro duro por primer patrón elegible de `preferred_patterns`, `scoreCandidate` con repetición escalonada (`-50`/`-25`), penalización residual acotada a `-30` (solo `impact >= 2` en `stalking_dns`/`main_event`), afinidad `+12` en Nivel 3 `main_event`, desempate `fnv1a32` sin signo ascendente, cascada de 4 capas en dos pasadas de nivel (`includes(level)` luego `<= level`) y deduplicación `usedExerciseIds`.
        5.  Aplica *flushing* Naranja por *greedy set cover* sobre ambas fases (`feline_decompression > stalking_dns` → `scoreCandidate` desc → `id` asc, tope 3 bloques extra, `slot_label: 'Flushing Naranja'`, aviso en `adaptations_summary` si Rojo concurrente impide cubrir la zona) y `+60 s` Amarillo Nivel 3 sobre bloques `primary_pattern === 'mobility'` (comprobación `if (extraYellowSec + 60 > 180) break` al inicio del bucle por `yellow_zones`, barrido `stalking_dns` luego `feline_decompression` incluyendo movilidad de *flushing*, respaldo `60 s` con `involved_zones[zone] === 1` añadiendo inmediatamente el bloque `yellow_l3_mobility` recién insertado a `yellowBoostedBlockIds`, `slot_label: 'Movilidad Amarillo N3'`, máx. `+60 s`/bloque y `+180 s`/sesión), concatenando `adaptation_note` sin sobrescribir (`prev ? prev + ' · ' + note : note`).
        6.  Ordena `blocks` y `traces` 1-a-1 como `[...stalkingBlocks, ...mainBlocks, ...decompressionBlocks]`, calcula `estimated_duration_sec = sum(planned_duration_sec)` y, si alguna fase quedó con `0` bloques, reintenta a Nivel 1 (con `mechanical_vector = null`, si era `2`/`3`) y si persiste vacía degrada a Nivel 0 (`blocks: []`, `traces: []`, `mechanical_vector: null`, `recommended_level: rhythm.recommended_level`, `effective_level: 0`, `hibernation_guidance`).

##### 5. `origo-app/src/engine/workoutGenerator.test.ts` (Crear)

*   **Tipo / Alcance**: Suite unitaria exhaustiva en Vitest del motor puro (sin IndexedDB ni DOM).
*   **Por qué es necesario**: verifica cada regla biológica inmutable y cada caso límite sobre el catálogo real de 113 ejercicios.
*   **Cambios propuestos**:
    *   **Pureza y determinismo**: salidas `toEqual` para entradas idénticas; sesiones futuras o fechas inválidas ignoradas; `now_iso` inválido lanza `RangeError`; prueba estática cargando los módulos de `src/engine/` mediante `import.meta.glob<string>('./*.ts', { query: '?raw', import: 'default', eager: true })` (filtrando `*.test.ts`, exigiendo `>= 5` módulos inspeccionados y eliminando comentarios antes de comprobar tokens prohibidos) verificando cero importaciones de `react`, `react-dom`, `dexie` y cero llamadas a `Date.now(`, `Math.random(`, `window.` o `document.`.
    *   **Codec `sessionIntensity` y `computeSessionAverageRpe`**: codificación/decodificación, idempotencia tras múltiples guardados, limpieza de `user_notes` preservando `\n\n` internos y el salto entre `"Línea 1"` y `"Línea 2"` cuando un marcador ocupa una línea interior sin saltos huérfanos en bordes, eliminación incondicional de marcadores cerrados corruptos (`reps=999`, `reps=50abc`, `reps=1e2`), prueba ReDoS separada con prefijos sin cerrar repetidos (`[origo:intensity v=1 reps=` × cientos → devuelve `main_event_reps: null` en tiempo lineal `O(n)` sin eliminar texto no cerrado), `encodeSessionIntensityNotes` con `mainEventReps` inválido devolviendo solo `user_notes`, retrocompatibilidad sin marcador, y `computeSessionAverageRpe` priorizando `main_event` con fallback global.
    *   **Ritmo Biológico, Fatiga Acumulada y Matriz `5 × 5`**:
        *   Prueba exhaustiva de las 25 combinaciones `(sleep_quality 1..5 × perceived_energy 1..5)`, verificando explícitamente `(sleep >= 3, energy === 1)` → Nivel 1 y la invariante `level3_window_status === 'available' ⇔ max_allowed_level === 3`.
        *   Ventana `< 24 h` y `24–48 h` tras Nivel 3: L3 óptima (`vital_elastic` a `18 h` y `30 h`) → `score < 55` → Nivel 2 (sin falsa fatiga crítica); L3 `fatigued` (`18 h`) → `'l3_under_24h_fatigued'` → Nivel 1; L3 `reps: 75, rpe: 9` (`18 h`) → `score >= 70` → Nivel 1 (`'fatigue_force_l1'`).
        *   Ventana `48–72 h` — **pruebas de frontera en `FATIGUE_EXTEND_72H_THRESHOLD = 45`** usando sesiones Nivel 3 realistas generadas por el motor:
            *   L3 hace `50 h` con alta carga real (`reps: 75, rpe: 9, steady`; o `rpe: 9` solo; o `reps: 65` solo; o `fatigued` solo) → `score >= 45` → `extended_to_72h_by_fatigue`.
            *   L3 hace `50 h` con baja carga real (`reps: 15, rpe: 5, vital_elastic`, sueño `5`, energía `5`) → `score < 45` → `available` (Nivel 3 en fresco).
            *   L3 hace `50 h` (`vital_elastic`, sin reps/RPE) + L1 suave hace `25 h` (`vital_elastic` / `steady`) → `score < 45` → habilita Nivel 3 (no bloquea agenda L-X-V).
            *   L3 hace `50 h` sin reps/RPE con sueño `3` → `extended_to_72h_by_readiness`.
        *   Homogeneidad de `sessionRealIntensity` en Niveles 1, 2 y 3, e ignorado absoluto en Nivel 0 (`score === 0`).
        *   Tope semanal `3` Nivel 3 en `(nowMs - 168 h, nowMs]` (permitiendo exactamente a las `168 h`), `6` días consecutivos activos (tanto `D-6..D-1` como `D-5..D`), sueño crítico (`sleep: 1, energy: 2`) → Nivel 0, y `requested_level` nunca supera `max_allowed_level`.
    *   **Semáforo Corporal de 10 Zonas**:
        *   Las 10 zonas individualmente en Rojo con `['none']` (incluyendo `hips`, `core` y `lower_back` en múltiples fechas y con historial reciente penalizando candidatos) → 0 bloques con `impact > 0` y **siempre** las 3 fases completas sin inanición.
        *   Par de 2 zonas en Rojo sin cobertura `['none']` (`shoulders + hips`) → degradación segura a Nivel 0 (`blocks: []`, `traces: []`, `mechanical_vector: null`) + `hibernation_guidance`.
        *   Ramas `>= 3` zonas en Rojo: (a) 3 zonas en Rojo con cobertura `impact === 0` en 3 fases y recuperación normal → Nivel 1 suave; (b) 3 zonas en Rojo con sueño `<= 2` o fatiga `>= 55` o sin cobertura, y `>= 5` / **10 zonas en Rojo** → Nivel 0 (`blocks: []`) sin excepciones.
        *   Zonas en Naranja (`knees`, `wrists`, múltiples y combinación `shoulders = 3 + wrists = 2` donde no existe *flushing* seguro) → 0 bloques `impact >= 2`, 0 `elastic_freshness` sobre la zona, trazas con `substituted_from_id` y `adaptation_note` fusionado sin sobrescribir, *flushing* (`impact === 1`) verificado cuando es factible (máx. 3 bloques extra) y aviso limpio cuando Rojo impide *flushing*.
        *   Zonas en Amarillo en Nivel 2 (`-15 %` solo en `main_event`, `stalking_dns`/`feline_decompression` intactos) y Nivel 3 (sin picos excéntricos `impact === 3`, `+60 s` máx./bloque y `+180 s` máx./sesión).
    *   **Equipamiento, Rotación, 3 Fases, Cuerpo Completo y Bloque Único**:
        *   Perfil solo `['none']`, `"Parque"` y `['none', 'rope', 'sled']`; `mechanical_vector === null` en Nivel 0 y Nivel 1 y rotación determinista de `selectMechanicalVector` entre sesiones consecutivas L2/L3 (incluyendo fallback con puntuación `0` y sin historial); verificar que tras un Nivel 1/2 reciente el tope de penalización residual (`-30`) evita que Nivel 3 repita ejercicios suaves de Nivel 1 frente a movimientos frescos de *La Caza*.
        *   En toda sesión activa: orden estricto `stalking_dns` → `main_event` → `feline_decompression`, `traces.length === blocks.length` alineado 1-a-1, `estimated_duration_sec === sum(planned_duration_sec)`, 100 % `is_whole_body === true`, 0 ejercicios duplicados, Nivel 1 sin `elastic_freshness` ni `velocity_drop`, Nivel 2 con tren inferior Amarillo sin `elastic_freshness`, `core = 2` con tren inferior Verde omitiendo Slot 0 sin 4.º bloque extra, Nivel 3 con a lo sumo 1 bloque `elastic_freshness` en índice `0` de `main_event`, sprints cortos sin inflar a `90 s`, y cada bloque con `stopping_criterion` válido.

##### Checkpoint Fase 1

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app test -- src/engine/workoutGenerator.test.ts` y `npm --prefix origo-app run lint -- --deny-warnings`.

#### Fase 2 — Persistencia Local en Dexie (`origo-app/src/db/`) y Tests Integrados

##### 6. `origo-app/src/db/database.ts` (Modificar)

*   **Tipo / Alcance**: Capa de persistencia local Dexie v4 (`version(1)` sin cambios de esquema).
*   **Por qué es necesario**: persiste check-ins diarios y sesiones completadas/hibernación con paridad total de validación frente a `backup.ts` y orden cronológico real por epoch ms.
*   **Cambios propuestos**:
    *   Exportar `BodyCheckInInput`, `WorkoutSessionLogInput` (definidos en `Technical Plan §6`), `saveBodyCheckIn`, `listRecentBodyCheckIns`, `getLatestBodyCheckIn`, `saveWorkoutSessionLog` y `listRecentWorkoutSessions`.
    *   Generalizar el helper interno existente `generateProfileId()` (`origo-app/src/db/database.ts:70-79`) en un único helper parametrizado `generateEntityId(prefix: 'profile' | 'checkin' | 'session')`; `id` omitido o solo espacios recurre a auto-generación (`input.id?.trim() || generateEntityId(...)`, coherente con `upsertEquipmentProfile` en `database.ts:182`).
    *   Implementar todas las validaciones en paridad exacta con `origo-app/src/db/backup.ts` (fechas `isStrictIsoDateString`, rangos, claves exactas en `zones_status`, `blocks.length >= 1` en Niveles `1..3`, todos los campos de `WorkoutBlock`, rechazo de `check_in_id`/`equipment_profile_id`/`substituted_from_id` en blanco, rechazo en Nivel 0 de bloques no vacíos / `main_event_reps` / `session_rpe` + saneado de `notes` con `encodeSessionIntensityNotes(input.notes, null)`), ejecutar escrituras en `db.transaction('rw', ...)` con `try/catch` devolviendo `{ ok: false, error }`, y ordenar `listRecent*` en JS por `Date.parse(b.date) - Date.parse(a.date)` + `b.id.localeCompare(a.id)` antes de `.slice(0, limit)`.

##### 7. `origo-app/src/db/database.test.ts` (Modificar)

*   **Tipo / Alcance**: Suite integrada en Vitest sobre `fake-indexeddb`.
*   **Por qué es necesario**: verifica transacciones reales, ordenación con offsets ISO mixtos, paridad con `backup.ts` e integración directa con `generateDailySession`.
*   **Cambios propuestos**:
    *   Añadir casos para `saveBodyCheckIn`, `listRecentBodyCheckIns` y `getLatestBodyCheckIn` (válidos, `id` solo espacios auto-generado, fechas inválidas, rangos fuera de `1..5`, zona faltante o clave extra, desempate determinista por `id` descendente en mismo timestamp, orden cronológico real con formatos ISO mixtos `Z` vs `.500Z` vs `+01:00`, `limit <= 0`, y captura de excepción de almacenamiento sobre base cerrada `db.close()` devolviendo `{ ok: false, error }`).
    *   Añadir casos para `saveWorkoutSessionLog` y `listRecentWorkoutSessions` (Niveles `1..3` con y sin `main_event_reps`/`session_rpe`, actualización idempotente sin duplicar marcador en `notes`, rechazo de `blocks: []` en Nivel 1–3, rechazo de `check_in_id`/`equipment_profile_id` en blanco y `actual_duration_sec < 0`, rechazo en Nivel 0 de bloques / `main_event_reps` / `session_rpe`, saneado de marcador residual en `notes` de Nivel 0, orden cronológico + desempate `id` descendente, y captura de excepción sobre base cerrada).
    *   Añadir prueba round-trip `saveBodyCheckIn` + `saveWorkoutSessionLog` (con `main_event_reps` y `session_rpe`) → `exportDatabaseBackup` → `importDatabaseBackup(..., 'replace')` → `listRecentWorkoutSessions` → `generateDailySession` verificando que la sesión Nivel 3 restaurada activa el bloqueo `< 48 h` y conserva `main_event_reps` y `rpe` intactos.

##### Checkpoint Fase 2

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app test -- src/db/database.test.ts` y `npm --prefix origo-app run lint -- --deny-warnings`.

#### Fase 3 — Interfaz de Check-in Diario y Generador de Sesión (`origo-app/src/components/`, `origo-app/src/pages/`, `origo-app/src/App.tsx`)

##### 8. `origo-app/src/components/sessionMeta.ts` (Crear)

*   **Tipo / Alcance**: Diccionarios y utilidades puras de presentación en español para la vista diaria.
*   **Por qué es necesario**: centraliza etiquetas y estilos de alto contraste reutilizando `TRAINING_LEVEL_LABELS` y `TRAINING_LEVEL_SHORT_LABELS` de `origo-app/src/components/libraryMeta.ts`.
*   **Cambios propuestos**:
    *   Exportar `ZONE_STATUS_META: Record<ZoneStatus, { code: string; label: string; shortDescription: string; activeClasses: string; badgeClasses: string }>`.
    *   Exportar `TRAINING_LEVEL_FULL_META: Record<TrainingLevel, { shortLabel: string; title: string; subtitle: string; badgeClasses: string }>` componiendo niveles `1..3` desde `TRAINING_LEVEL_LABELS`/`TRAINING_LEVEL_SHORT_LABELS` de `libraryMeta.ts` y añadiendo Nivel `0` (`shortLabel: 'N0'`, `title: 'Nivel 0 — Hibernación'`).
    *   Exportar `POST_SESSION_FEELING_LABELS`, `MECHANICAL_VECTOR_LABELS`, `SELECTION_SOURCE_LABELS`, `SLEEP_SCALE_LABELS`, `ENERGY_SCALE_LABELS`, `createDefaultGreenZones(): BodyZoneStatusMap` y `formatDurationMinSec(seconds: number): string` (clampa negativos/no finitos a `0`, redondea a segundos enteros: `0 → "0 min"`, `< 60 → "<S> s"`, múltiplos de 60 → `"<M> min"`, resto → `"<M> min <S> s"`).

##### 9. `origo-app/src/components/BodyTrafficLightSelector.tsx` (Crear)

*   **Tipo / Alcance**: Componente React controlado de alto contraste para el Check-in Pre-Sesión.
*   **Por qué es necesario**: permite configurar las 10 zonas en 4 estados, sueño/energía `1–5` y notas en menos de 15 segundos con objetivos táctiles `min-h-11`.
*   **Cambios propuestos**:
    *   Exportar `BodyTrafficLightSelectorProps`: `{ zonesStatus: BodyZoneStatusMap; sleepQuality: RatingScale1To5; perceivedEnergy: RatingScale1To5; notes: string; onZoneChange: (zone: BodyZone, status: ZoneStatus) => void; onResetAllGreen: () => void; onSleepChange: (value: RatingScale1To5) => void; onEnergyChange: (value: RatingScale1To5) => void; onNotesChange: (value: string) => void }`.
    *   Renderizar las 10 zonas (`BODY_ZONES` + `BODY_ZONE_LABELS` de `libraryMeta.ts`) con 4 botones táctiles etiquetados (`0 Verde`, `1 Amarillo`, `2 Naranja`, `3 Rojo`, `aria-pressed`), acción rápida *"Reiniciar a Verde"*, selectores `1–5` de sueño y energía, resumen numérico de conteos por color y `textarea` opcional de notas (`maxLength={1000}`).

##### 10. `origo-app/src/components/SessionPlanView.tsx` (Crear)

*   **Tipo / Alcance**: Componente React de visualización de la sesión generada y confirmación explícita de registro.
*   **Por qué es necesario**: presenta las 3 fases obligatorias (o Nivel 0 Hibernación), trazabilidad completa, criterios de parada y registro de sesión completada (`OQ1 Opción A`).
*   **Cambios propuestos**:
    *   Exportar `SessionSavePayload`: `{ post_session_feeling: PostSessionFeeling; completed_decompression: boolean; session_rpe: RpeScale | null; main_event_reps: number | null; notes: string }` y `SessionPlanViewProps`: `{ plan: GeneratedSessionPlan; isStale: boolean; readOnlyMode: boolean; isSaving: boolean; isSaved: boolean; saveError: string | null; onInspectExercise: (exercise: Exercise) => void; onSaveSession: (payload: SessionSavePayload) => Promise<void> }`.
    *   Mostrar cabecera biológica con `plan.effective_level` (anotando `plan.recommended_level` si hubo degradación por fase vacía), banner si `isStale` (mantenido en `false` por `TodaySessionPage` tras guardar el plan), distintivo de vector mecánico (solo si `plan.mechanical_vector !== null`), duración (`formatDurationMinSec`), fatiga acumulada (`0–100`) con desglose desplegable de `factors`, motivo biológico y `adaptations_summary`.
    *   Resolver nombres de ejercicio y sustitutos vía `getExerciseById` de `src/data/exercises.ts`.
    *   En Nivel 0: aviso de reposo total (`0 min`), tarjeta opcional separada de `exp-feline-constructive-rest` (botón *"Ver pasos"* → `onInspectExercise`) y formulario **"Registrar día de Hibernación"** (`post_session_feeling` inicial `'steady'`, notas `<= 1000`, forzando siempre `completed_decompression: true`, `session_rpe: null` y `main_event_reps: null` en el envío, sin controles de RPE ni repeticiones, con botón `disabled={readOnlyMode || isSaving || isSaved}` y feedback inline de `saveError`).
    *   En Niveles 1–3: las 3 fases (`SESSION_PHASE_LABELS`), tarjetas por par `(blocks[i], traces[i])` con criterio de parada (`STOPPING_CRITERION_LABELS`), traza de sustitución/`adaptation_note` y botón *"Ver pasos"* → `onInspectExercise`; formulario **"Registrar sesión completada"** (`post_session_feeling` inicial `'vital_elastic'`, `completed_decompression` inicial `true`, selector opcional **RPE 1–10** con botón *"Quitar RPE"*, input numérico opcional **repeticiones acumuladas del Evento Principal `1–500`** con validación inline y nota anti-fallo, notas `<= 1000`, botón `disabled={readOnlyMode || isSaving || isSaved}`, con feedback `saveError`).

##### 11. `origo-app/src/pages/TodaySessionPage.tsx` (Crear)

*   **Tipo / Alcance**: Vista principal de la Etapa 2 (**Hoy / Sesión**).
*   **Por qué es necesario**: integra Dexie, el motor determinista, `BodyTrafficLightSelector`, `SessionPlanView` y `ExerciseDetailModal` en un flujo diario offline-first.
*   **Cambios propuestos**:
    *   Props: `activeProfile: UserEquipmentProfile`, `readOnlyMode: boolean`, `historyRevision: number`, `onOpenEquipmentTab: () => void`.
    *   Al montar y al cambiar `historyRevision`, cargar `getLatestBodyCheckIn` y `listRecentWorkoutSessions` dentro de `try/catch` (con bandera de cancelación para `<StrictMode>` y fallback seguro en `readOnlyMode` o fallo de lectura): actualiza `recentSessions` y la insignia informativa del último check-in sin sobrescribir jamás los campos del formulario ni borrar un plan activo; mantener `previewNowIso` en estado para el cálculo reactivo de `evaluateBiologicalRhythm`.
    *   Al pulsar **"Generar Sesión del Día"**: capturar `nowIso = new Date().toISOString()`, sincronizar `previewNowIso = nowIso`, reiniciar `isSaved = false` y `saveError = null`, guardar `BodyCheckIn` vía `saveBodyCheckIn` (si `!readOnlyMode`), con fallback en memoria (`id: 'checkin-readonly-<timestamp>'`, `persistedCheckInId = undefined` + aviso visible) si `readOnlyMode` o error de almacenamiento; ejecutar `generateDailySession(...)`, guardar `planEquipmentProfileId = activeProfile.id` y la firma de entradas incluyendo la huella ampliada de `recentSessions` (`id`, `date`, `level_executed`, `post_session_feeling`, `completed_decompression`, `notes ?? ''`, y duraciones/`rpe` de bloques) para calcular `isStale = plan !== null && !isSaved && currentSignature !== planInputSignature`, y montar `` <SessionPlanView key={`${plan.check_in_id}-${plan.generated_at}`} ... /> ``.
    *   Al confirmar registro en `SessionPlanView`: usar `date: new Date().toISOString()`, `equipment_profile_id: planEquipmentProfileId`, `check_in_id: persistedCheckInId`, construir `blocks` marcando `completed: block.phase === 'feline_decompression' ? payload.completed_decompression : true` (o `[]` en Nivel 0, forzando `session_rpe: null`, `main_event_reps: null`, `completed_decompression: true`), invocar `saveWorkoutSessionLog`, actualizar `recentSessions` y `previewNowIso`, y marcar `isSaved = true`.
    *   Gestionar `modalStack: Exercise[]` y renderizar `ExerciseDetailModal`.
    *   Mostrar bloque inferior con las últimas 5 sesiones registradas (fecha, nivel, sensación, notas limpias vía `parseSessionIntensityNotes`, repeticiones si constan y RPE medio vía `computeSessionAverageRpe`).

##### 12. `origo-app/src/App.tsx` (Modificar)

*   **Tipo / Alcance**: Navegación raíz de la aplicación.
*   **Por qué es necesario**: expone **Hoy / Sesión** (botón `"Hoy"`) junto a **Biblioteca** y **Equipamiento**, preserva el estado de `TodaySessionPage` entre cambios de pestaña y sincroniza historial tras restaurar respaldos JSON.
*   **Cambios propuestos**: ampliar `AppTab = 'today' | 'library' | 'equipment'` con `'today'` inicial; añadir `historyRevision` incrementado solo cuando `refreshProfiles` completa con éxito; actualizar `<nav>` a `grid-cols-3 sm:flex` con botones `px-2.5 sm:px-4 min-h-11` (`"Hoy"`, `"Biblioteca"`, `"Equipamiento"`); mantener `<TodaySessionPage />` montada mediante visibilidad CSS (`hidden` cuando `activeTab !== 'today'`) mientras `LibraryPage` y `EquipmentBackupPage` se muestran al seleccionar sus pestañas.

##### Checkpoint Fase 3

*   Ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build`.

#### Fase 4 — Documentación y Cierre de Etapa 2

##### 13. `origo-app/src/README.md` (Modificar)

*   **Tipo / Alcance**: Documentación de arquitectura e interfaces de módulos de `origo-app/src/`.
*   **Por qué es necesario**: mantiene sincronizada la frontera de módulos tras añadir el motor completo de Etapa 2 y la vista diaria.
*   **Cambios propuestos**: actualizar la sección `Interface` listando `engine/sessionIntensity.ts`, `engine/trafficLight.ts`, `engine/biologicalRhythm.ts`, `engine/workoutGenerator.ts`, los cinco nuevos helpers de `db/database.ts`, los nuevos componentes (`sessionMeta.ts`, `BodyTrafficLightSelector.tsx`, `SessionPlanView.tsx`), `pages/TodaySessionPage.tsx` y la navegación de 3 pestañas en `App.tsx`.

##### 14. `PROGRESS.md` (Modificar)

*   **Tipo / Alcance**: Registro de trazabilidad del proyecto en la raíz del repositorio.
*   **Por qué es necesario**: mandato de gobernanza de `GEMINI.md` al cerrar cada etapa.
*   **Cambios propuestos**: marcar **Etapa 2** como `✅ COMPLETADA` con fecha, referencia al diseño en `docs/designs/etapa-2-session-engine-body-traffic-light.md`, inventario de módulos/tests construidos y resultados de las verificaciones.

##### Checkpoint Fase 4

*   Ejecutar la suite completa del Verification Plan (`npx tsc --noEmit`, `npm --prefix origo-app run typecheck`, `npm --prefix origo-app run lint -- --deny-warnings`, `npm --prefix origo-app test` y `npm --prefix origo-app run build`).

### Verification Plan

*   **Compilación y comprobación de tipos estricta**: ejecutar ambos comandos exigidos por `GEMINI.md` y `ARCHITECTURE.md`: `npx tsc --noEmit` (dentro de `origo-app/`) y `npm --prefix origo-app run typecheck` (`tsc -b --noEmit`) — deben terminar con código `0` y `0` errores bajo `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `verbatimModuleSyntax: true` y `erasableSyntaxOnly: true`.
*   **Análisis estático / Linter**: `npm --prefix origo-app run lint -- --deny-warnings` — `0` errores y `0` advertencias.
*   **Tests unitarios e integración (Vitest)**: `npm --prefix origo-app test` (`vitest run`) — 100 % de suites en verde (`src/types/domain.test.ts`, `src/data/exercises.test.ts`, `src/db/database.test.ts`, `src/engine/workoutGenerator.test.ts`), cubriendo:
    *   Pureza de `src/engine/` vía `import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true })` (cero importaciones de React/DOM/Dexie ni `Date.now`/`Math.random`) y determinismo `toEqual`.
    *   Matriz exhaustiva `5 × 5` de sueño × energía, invariante `level3_window_status === 'available' ⇔ max_allowed_level === 3`, frontera `48 h` / `48–72 h` / `>= 72 h` y frontera `FATIGUE_EXTEND_72H_THRESHOLD = 45` (alto volumen/RPE real vs. baja carga + recuperación óptima + Nivel 1 intermedio + fallback sin dato + Nivel 0 bloqueado).
    *   Idempotencia de `encodeSessionIntensityNotes` / `parseSessionIntensityNotes`, paridad de validación con `backup.ts`, ordenación cronológica con offsets ISO mixtos y compatibilidad `schema_version: 1` en `exportDatabaseBackup` / `importDatabaseBackup`.
    *   Semáforo de 10 zonas (10 zonas individuales en Rojo con `['none']` sin inanición, 2 zonas en Rojo sin cobertura → Nivel 0, 3–4 zonas en Rojo con cobertura → Nivel 1 vs. con fatiga/sueño crítico o sin cobertura → Nivel 0, `>= 5` y 10 zonas en Rojo → Nivel 0, Naranja con sustitución y *flushing* acotado + fallback ante Rojo concurrente, Amarillo con `-15 %` solo en `main_event` y `+60 s` acotados en Nivel 3), perfil solo `['none']`, `elastic_freshness` exclusivo en índice `0` de `main_event` en fresco, Nivel 1 sin `velocity_drop`/`elastic_freshness`, bloque único sin duplicados e invariante de las 3 fases.
*   **Compilación de producción PWA**: `npm --prefix origo-app run build` (`tsc -b && vite build`) — genera el bundle y el Service Worker precacheado sin errores ni advertencias de empaquetado.
*   **Comprobación funcional end-to-end (manual/local)**: verificar en la app el flujo Check-in 10 zonas → Generar Sesión del Día → cambiar a Biblioteca/Equipamiento y volver verificando que el plan no se pierde → abrir pasos en `ExerciseDetailModal` → registrar sesión Nivel 3 (con RPE y repeticiones acumuladas opcionales) → recargar offline → confirmar que la siguiente generación bloquea Nivel 3 (`< 48 h`) y que el respaldo JSON se exporta e importa sin errores.

--------------------------------------------------------------------------------

*Drafted with EGM*
