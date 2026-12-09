# Etapa 1 — Base de Datos Local, Catálogo Ancestral (>100 Ejercicios) y Biblioteca

*   **Autor**: Raíz
*   **Estado**: Approved
*   **Fecha**: 2026-11-30

--------------------------------------------------------------------------------

## Overview

La Etapa 1 construye la capa de datos local, la regla base de filtrado por equipamiento y la interfaz de consulta de **ORIGO (RAÍZ)** dentro de `origo-app/`, sobre los contratos de dominio definidos en la Etapa 0 (`src/types/domain.ts`). Esta entrega comprende cuatro piezas acopladas por los mismos tipos estrictos:

1.  **Persistencia local en IndexedDB** mediante Dexie.js (`src/db/database.ts`) y protocolo puro de respaldo JSON (`src/db/backup.ts`) para almacenar `BodyCheckIn`, `WorkoutSessionLog` y `UserEquipmentProfile`, con carga inicial idempotente de perfiles base y restauración validada en doble modo (`replace | merge`).
2.  **Catálogo Ancestral estático versionado** (`src/data/exercises.ts` y `src/data/catalog/*.ts`) con los 70 ejercicios base del PRD v1.4 más 43 ejercicios de expansión autónoma (113 ejercicios totales, con 54 orientados a flexibilidad activa, movilidad estructural o descompresión felina), normalizando huecos de texto y completando la matriz biomecánica de cada entrada.
3.  **Suite determinista en Vitest** (`src/data/exercises.test.ts` y `src/db/database.test.ts` con `fake-indexeddb`) que verifica el Filtro Biológico de Admisión, la disponibilidad por equipamiento/fase/zona para la Etapa 2 y las transacciones reales de Dexie.
4.  **Interfaz de Biblioteca Ancestral y Gestor de Equipamiento** (`src/components/`, `src/pages/` y `src/App.tsx`) para navegar, filtrar y buscar el catálogo, inspeccionar fichas paso a paso y administrar perfiles de equipamiento y copias de seguridad locales sin conexión a red.

## The Problem

Al cerrar la Etapa 0, `origo-app/` solo cuenta con la carcasa PWA y las definiciones de tipos en `src/types/domain.ts`. Carece de datos ejecutables, de almacenamiento persistente en el dispositivo y de pantallas operativas. Existen cuatro carencias que bloquean el avance hacia el motor de sesiones de la Etapa 2:

1.  **Sin persistencia local estructurada ni respaldo portable**: `BodyCheckIn`, `WorkoutSessionLog` y `UserEquipmentProfile` no tienen tablas en IndexedDB ni un mecanismo de copia de seguridad en JSON. Al ser una PWA 100 % local-first sin servidor, la pérdida de datos del navegador implicaría perder el historial completo del usuario.
2.  **Catálogo en prosa incompleto para ejecución determinista**: `PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx` (v1.4) describe 70 ejercicios en texto libre, pero omite los valores numéricos obligatorios de `involved_zones` (0–3 en las 10 zonas), `allowed_levels`, `allowed_phases`, `default_duration_sec`, `regression_id` y `zone_substitutes`, así como la etiqueta explícita de equipamiento en los primeros 30 ejercicios. Además, 7 ejercicios base (n.º 8, 9 y 21–25) contienen menos de 3 pasos redactados y los pasos 2 y 3 del ejercicio 56 (*Arco Lateral de la Pantera*) aparecen desplazados tras el ejercicio 70 en el `.docx`.
3.  **Cobertura insuficiente para sustituciones por lesión y equipamiento**: los 70 ejercicios base no superan el umbral exigido por la Sección 4.10 (>100 ejercicios totales) y dejan cuatro equipamientos (`clubbell`, `wooden_staff`, `parallettes` y `hill_or_stairs`) con un único ejercicio cada uno, dificultando las sustituciones en escenarios de semáforo Naranja/Rojo bajo distintos perfiles de equipamiento.
4.  **Sin visibilidad ni control del inventario de equipamiento**: el usuario no dispone de una interfaz para explorar los movimientos ancestrales, leer sus pasos y criterios de parada, ni configurar qué equipamiento tiene disponible en Parque, Casa, Espacio Equipado o Viaje.

La solución de esta etapa consolida el almacenamiento local tipado, codifica y expande el catálogo bajo reglas deterministas auditables por Vitest y expone una interfaz navegable offline-first preparada para que el motor `workoutGenerator` de la Etapa 2 consuma directamente estos contratos.

## Goals

*   **G1 — Persistencia Local Tipada con Dexie.js**: implementar tablas IndexedDB tipadas para `bodyCheckIns`, `workoutSessions` y `equipmentProfiles`, con siembra idempotente de 4 perfiles iniciales (`Parque`, `Casa`, `Espacio Equipado` y `Viaje`) y gestión transaccional del perfil activo por defecto.
*   **G2 — Copia de Seguridad JSON Verificable**: proporcionar exportación e importación local de respaldo JSON versionado con validación estricta de todos los campos obligatorios y opcionales de `src/types/domain.ts` antes de escribir en IndexedDB, soportando los modos explícitos `replace` y `merge` y rechazando archivos corruptos sin alterar los datos existentes.
*   **G3 — Catálogo Ancestral >100 Ejercicios (PRD v1.4 + Sección 4.10)**: codificar los 70 ejercicios base con IDs canónicos inmutables (reubicando los pasos 2–3 del n.º 56 y desglosando a >=3 pasos los n.º 8, 9 y 21–25 sin alterar su biomecánica) y añadir 43 ejercicios nuevos hasta situar `EXERCISES.length` en 113 (dentro del rango objetivo 105–120).
*   **G4 — Cuota de Flexibilidad, Movilidad y Descompresión**: garantizar al menos 35 ejercicios (54 en el catálogo planificado) donde `origin` pertenezca a `'feline_stretch' | 'contrology_spine'` o `primary_pattern === 'mobility'`.
*   **G5 — Cumplimiento Estricto del Filtro Biológico de Admisión**: verificar en Vitest que el 100 % del catálogo cumple `is_whole_body === true`, `steps.length >= 3` en español, `stopping_criterion` válido, `involved_zones` completo (`0..3` en las 10 `BodyZone`), cobertura de los 10 `EquipmentType` (>=3 ejercicios por tipo), integridad referencial y aciclicidad (DAG) de `regression_id`, respeto al filtro `contrology_spine` (solo suelo sin máquinas ni pulsos analíticos de aislamiento) y uso de `freeletics_term` oficial cuando exista equivalente fiel.
*   **G6 — Seguridad Estructural para Zonas en Naranja/Rojo y Tres Fases**: garantizar en Vitest que (a) todo enlace declarado en `zone_substitutes` reduce la carga a `<= 1` con equipamiento compatible (`['none']` o subconjunto del ejercicio origen), siendo obligatorio ante carga máxima (`impact === 3`) en cualquiera de las 10 zonas, y (b) el catálogo agregado dispone de ejercicios `['none']` con bloqueo absoluto Rojo (`impact === 0`) en cada una de las 3 `SESSION_PHASES` para las 10 `BodyZone` y en cada par `(ActiveTrainingLevel × SessionPhase)`.
*   **G7 — Biblioteca Ancestral y Gestor de Equipamiento Offline-First**: construir la UI en `src/components/` y `src/pages/`, conectada en `src/App.tsx`, con alto contraste y controles táctiles grandes para uso exterior, filtros combinables por origen, patrón motor, equipamiento y perfil activo, búsqueda instantánea, ficha detallada paso a paso con navegación a alternativas y referencia externa opcional a Freeletics (con copia local offline), más CRUD de perfiles y respaldo/restauración JSON.
*   **G8 — Cierre Verificable de Etapa 1**: mantener `src/types/domain.ts` intacto, pasar `npx tsc --noEmit`, `npm run typecheck`, `npx oxlint --deny-warnings`, `npx vitest run` y `npm run build` sin errores ni advertencias, y actualizar `PROGRESS.md` y la documentación de límites de módulos.

## Non-Goals

*   **Motor de generación de sesiones (`src/engine/workoutGenerator.ts`)**: corresponde a la Etapa 2; en la Etapa 1 no se calcula la separación de 48–72 h ni se ensamblan sesiones automáticas de 3 fases.
*   **Pantalla de Check-in Pre-Sesión (mapa corporal de 10 zonas + sueño/energía)**: corresponde a la Etapa 2; la tabla `bodyCheckIns` se crea y valida en Dexie en la Etapa 1, pero sin formulario de captura en la UI todavía.
*   **Cronómetro de Caza en vivo, alertas de audio/vibración y registro de sesiones ejecutadas**: corresponde a la Etapa 3; la tabla `workoutSessions` se prepara en Dexie en la Etapa 1, pero no se implementa el temporizador ni el flujo de ejecución de entrenamientos.
*   **Analítica, calendario de ritmos biológicos, mapa de calor y animaciones/vídeos (`media_asset`)**: corresponde a la Etapa 4; el campo `media_asset` queda soportado opcionalmente en el esquema sin generar archivos multimedia en esta etapa.
*   **Backend, autenticación o sincronización en la nube (Supabase u otros)**: prohibido en esta etapa por la arquitectura 100 % local-first y offline-first.
*   **Modificación de reglas del motor de lesiones o de los principios biológicos inmutables**: fuera de alcance; ninguna regla de `ARCHITECTURE.md` ni `GEMINI.md` se altera.

## Open Questions

Sin preguntas abiertas pendientes. Las cuatro decisiones arquitectónicas iniciales (`OQ1`–`OQ4`) han quedado cerradas y reflejadas en el **Technical Plan**:

*   `OQ1`: pruebas reales de transacciones Dexie en Vitest mediante `fake-indexeddb` en `devDependencies`.
*   `OQ2`: importación JSON con doble modo explícito (`replace | merge`) seleccionable en API y UI antes de confirmar.
*   `OQ3`: representación explícita `required_equipment: ['none']` para peso corporal y presencia obligatoria de `'none'` en todo `UserEquipmentProfile`.
*   `OQ4`: catálogo modular en `src/data/catalog/` agregado y reexportado desde `src/data/exercises.ts`.

## Critical User Journeys (CUJs)

### CUJ 1: Explorar y filtrar la Biblioteca Ancestral en modo avión

*   **Dado**: la PWA `ORIGO (RAÍZ)` está abierta sin conexión de red, con el catálogo completo (>100 ejercicios) precacheado y el perfil de equipamiento activo (por ejemplo, `"Parque"` con `none`, `pullup_bar` y `hill_or_stairs`).
*   **Cuando**: el usuario accede a **Biblioteca Ancestral**, escribe un término en el buscador instantáneo, combina filtros por origen, patrón motor, equipamiento o conmutador `"Solo mi equipo"`, y selecciona una tarjeta de ejercicio.
*   **Entonces**: la lista se filtra en memoria sin recargas, muestra el conteo de coincidencias y abre la ficha detallada con los pasos numerados (>=3), el criterio de parada anti-lesión, las fases y niveles permitidos, el mapa de demanda en las 10 zonas, enlaces internos navegables con retorno a `regression_id` y `zone_substitutes`, y —si `freeletics_term` no es `null`— una referencia externa opcional claramente etiquetada junto con copiado local del término.

### CUJ 2: Configurar y cambiar el Perfil de Equipamiento del día

*   **Dado**: la base de datos local Dexie está inicializada con los 4 perfiles por defecto (`Parque`, `Casa`, `Espacio Equipado` y `Viaje`) y exactamente uno marcado como `is_default: true`.
*   **Cuando**: el usuario abre **Equipamiento y Respaldo**, activa otro perfil por defecto, edita el inventario de un perfil (con `'none'` fijado como obligatorio) o crea un perfil personalizado nuevo, y recarga la aplicación o regresa a la **Biblioteca Ancestral**.
*   **Entonces**: los cambios persisten en `equipmentProfiles`, se mantiene exactamente un perfil con `is_default: true`, la recarga conserva la selección y el filtro por perfil activo en la Biblioteca refleja de inmediato el nuevo inventario.

### CUJ 3: Exportar e importar una copia de seguridad local en JSON (`replace | merge`)

*   **Dado**: el usuario dispone de perfiles de equipamiento (y eventualmente check-ins o sesiones históricas) en IndexedDB.
*   **Cuando**: exporta un archivo `.json` versionado con las tres tablas, intenta importar primero un archivo corrupto o fuera de contrato y después un archivo válido eligiendo explícitamente entre modo **Combinar por ID (`merge`)** o **Reemplazar toda la base local (`replace`)** tras revisar la vista previa de conteos.
*   **Entonces**: el archivo inválido se rechaza con lista de errores sin modificar IndexedDB; el archivo válido aplica una transacción atómica en el modo elegido (`replace` sustituye el estado completo; `merge` conserva registros locales sin colisión de `id` y sobrescribe colisiones con advertencia de *last-write-wins*), preserva la invariante de perfil único por defecto y actualiza la interfaz de inmediato.

### CUJ 4: Auditoría determinista del catálogo y la capa local en Vitest

*   **Dado**: el desarrollador ejecuta `npx vitest run` dentro de `origo-app/`.
*   **Cuando**: se ejecutan `src/types/domain.test.ts`, `src/data/exercises.test.ts` y `src/db/database.test.ts`.
*   **Entonces**: las pruebas verifican de forma determinista el Filtro Biológico de Admisión (`>100` ejercicios, `>=35` de flexibilidad/movilidad/descompresión, 100 % `is_whole_body === true` y `steps.length >= 3`, cobertura de 10 `EquipmentType` y 10 `BodyZone`, cobertura Rojo `impact === 0` en las 3 fases y aciclicidad de `regression_id`), el filtrado puro de equipamiento y las transacciones reales de Dexie (siembra, CRUD y backup/restore `replace | merge`).

## Technical Plan (Architecture)

### 1. Arquitectura de Capas y Flujo de Datos

La Etapa 1 respeta estrictamente las fronteras de `ARCHITECTURE.md`: `src/types/domain.ts` permanece inmutable, `src/engine/` aloja lógica biológica pura sin dependencias de React ni DOM, `src/data/` aloja exclusivamente datos estáticos e invariantes de datos base, `src/db/` gestiona validación de respaldos y persistencia IndexedDB sin dependencias de React ni DOM, y `src/components/` + `src/pages/` + `src/App.tsx` gestionan presentación, filtros de interfaz y descargas locales de archivos.

```mermaid
flowchart TD
  subgraph UI["Interfaz React 19 (src/App.tsx, src/pages/, src/components/)"]
    App["src/App.tsx"]
    LibPage["src/pages/LibraryPage.tsx"]
    EqPage["src/pages/EquipmentBackupPage.tsx"]
    Card["src/components/ExerciseCard.tsx"]
    Modal["src/components/ExerciseDetailModal.tsx"]
    Meta["src/components/libraryMeta.ts"]
    Filters["src/components/libraryFilters.ts"]
  end

  subgraph Engine["Lógica Biológica Pura (src/engine/)"]
    EqFilter["src/engine/equipmentFilter.ts"]
  end

  subgraph Data["Datos Estáticos (src/data/)"]
    ExBarrel["src/data/exercises.ts"]
    Catalog["src/data/catalog/*.ts (5 módulos, 113 ejercicios)"]
    DefProfiles["src/data/defaultProfiles.ts"]
  end

  subgraph DB["Persistencia Local (src/db/)"]
    Database["src/db/database.ts (Dexie v4)"]
    Backup["src/db/backup.ts (Validación/Serialización pura)"]
  end

  IDB[("IndexedDB del navegador / fake-indexeddb en Vitest")]
  Domain["src/types/domain.ts (SSOT)"]

  App --> LibPage
  App --> EqPage
  App --> Database
  App --> DefProfiles
  LibPage --> Card
  LibPage --> Modal
  LibPage --> Filters
  LibPage --> ExBarrel
  Card --> Meta
  Modal --> Meta
  Modal --> ExBarrel
  EqPage --> Database
  EqPage --> Backup
  EqPage --> Meta
  Filters --> EqFilter
  ExBarrel --> Catalog
  Database --> Backup
  Database --> DefProfiles
  Database --> IDB
  Backup --> DefProfiles

  EqFilter --> Domain
  ExBarrel --> Domain
  DefProfiles --> Domain
  Database --> Domain
  Backup --> Domain
  Meta --> Domain
```

### 2. Persistencia Local con Dexie.js (`src/db/database.ts`)

#### 2.1 Esquema v1 e invariantes de IndexedDB

La capa de persistencia define una clase `OrigoDatabase` sobre Dexie v4 con tres almacenes tipados cuyas claves primarias son cadenas explícitas `id` (no autoincrementales):

*   `bodyCheckIns`: clave primaria `id`, índice secundario `date` (orden cronológico de check-ins).
*   `workoutSessions`: clave primaria `id`, índices secundarios `date` y `level_executed` (necesarios para el Motor de Ritmo Biológico de la Etapa 2).
*   `equipmentProfiles`: clave primaria `id` únicamente (sin índices muertos sobre `name` ni sobre el booleano `is_default`).

**Restricción de claves booleanas en IndexedDB**: el estándar W3C IndexedDB no admite valores `boolean` como claves válidas de índice. Por ello `is_default` no se indexa y la determinación del perfil activo se resuelve sobre el conjunto completo de perfiles (4–20 registros).

**Aislamiento de instancias**: el constructor de `OrigoDatabase` admite nombre de base de datos y opciones opcionales de Dexie, permitiendo mantener una instancia singleton de producción (`origoDb`) y crear bases aisladas e independientes en cada prueba automatizada.

#### 2.2 Perfiles base e invariantes transaccionales

Los cuatro perfiles por defecto residen en `src/data/defaultProfiles.ts` en orden canónico:

1.  `profile-parque` — `"Parque"`: `['none', 'pullup_bar', 'hill_or_stairs']`, `is_default: true`.
2.  `profile-casa` — `"Casa"`: `['none', 'wooden_staff', 'parallettes']`, `is_default: false`.
3.  `profile-equipado` — `"Espacio Equipado"`: los 10 valores de `EQUIPMENT_TYPES`, `is_default: false`.
4.  `profile-viaje` — `"Viaje"`: `['none', 'hill_or_stairs']`, `is_default: false`.

El mismo módulo exporta la función pura `normalizeAvailableEquipment` (consumida tanto por `database.ts` como por `backup.ts`, evitando inversión de dependencias entre CRUD y respaldo). Toda escritura sobre `equipmentProfiles` corre dentro de una transacción de lectura-escritura que garantiza cinco invariantes:

1.  **Invariante `'none'` (`OQ3`)**: todo perfil incluye `'none'` en primera posición y sin duplicados.
2.  **Unicidad del perfil por defecto**: la tabla mantiene siempre exactamente un perfil con `is_default: true`. Al crear/editar o activar un perfil por defecto se desmarcan los demás en la misma transacción; editar el único perfil activo con `is_default: false` conserva su estado activo hasta que otro perfil sea promovido; la inicialización repara estados anómalos con 0 o >1 perfiles por defecto.
3.  **Prohibición de tabla vacía y existencia previa**: se impide borrar el último perfil existente y las operaciones sobre un `profileId` inexistente fallan de forma controlada sin mutar registros. Al eliminar el perfil activo, se promueve atómicamente el primer perfil restante ordenado por `id` ascendente. `WorkoutSessionLog.equipment_profile_id` es una referencia histórica blanda sin borrado en cascada.
4.  **Integridad y unicidad de nombre**: `name` recortado debe tener entre 1 y 60 caracteres y no coincidir (sin distinguir mayúsculas ni espacios extremos) con otro perfil existente.
5.  **Ordenación determinista**: la lectura de perfiles devuelve primero el perfil activo por defecto, seguido del resto ordenado alfabéticamente en español (`es`) y desempatado por `id` ascendente.

### 3. Protocolo de Copia de Seguridad JSON (`src/db/backup.ts` y `src/db/database.ts`)

#### 3.1 Frontera de módulos y sobre versionado

*   `src/db/backup.ts` es un módulo puro (sin dependencias de Dexie ni DOM) encargado del contrato del sobre JSON, su serialización y su validación estructural estricta.
*   `src/db/database.ts` aloja las operaciones transaccionales `exportDatabaseBackup` (lectura atómica + serialización a JSON) e `importDatabaseBackup` (validación previa + transacción de escritura atómica).

```text
OrigoBackupPayload {
  app: 'ORIGO (RAÍZ)'
  schema_version: 1
  exported_at: string (ISO 8601 estricto)
  data: {
    equipmentProfiles: UserEquipmentProfile[]
    bodyCheckIns: BodyCheckIn[]
    workoutSessions: WorkoutSessionLog[]
  }
}
```

#### 3.2 Validación previa estricta y restauración en doble modo (`OQ2`)

Toda importación ejecuta validación completa en memoria antes de abrir cualquier transacción en IndexedDB, reconstruyendo cada objeto mediante lista blanca (*allowlist*) para descartar claves ajenas al contrato o de prototipo:

*   **Sobre raíz**: objeto plano con `app === 'ORIGO (RAÍZ)'`, `schema_version === 1`, `exported_at` en ISO 8601 estricto y `data` con tres arrays cuyo total combinado no supera el límite de seguridad (50.000 registros).
*   **`equipmentProfiles`**: `id` único no vacío, `name` recortado de 1..60 caracteres, `is_default` booleano y `available_equipment` como array cuyos elementos pertenecen todos al conjunto cerrado `EQUIPMENT_TYPES` (se rechaza cualquier valor ajeno **antes** de normalizar la inclusión de `'none'`; se acepta un array vacío normalizado a `['none']`).
*   **`bodyCheckIns`**: `id` único no vacío, `date` en ISO 8601 estricto, `sleep_quality` y `perceived_energy` enteros en `1..5`, `zones_status` con exactamente las 10 claves de `BODY_ZONES` (sin claves faltantes ni extra) y valores en `0..3`, y `notes` opcional de tipo texto.
*   **`workoutSessions`**: `id` único no vacío, `date` en ISO 8601 estricto, `level_executed` discreto en `TRAINING_LEVELS`, campos opcionales validados (`check_in_id` y `equipment_profile_id` texto no vacío; `notes` texto), `completed_decompression` booleano, `post_session_feeling` en `POST_SESSION_FEELINGS`, y `blocks` como array (obligatoriamente vacío si `level_executed === 0`) donde cada bloque valida `phase`, `exercise_id` no vacío (se aceptan IDs futuros por compatibilidad hacia adelante), `planned_duration_sec` finito `> 0`, `stopping_criterion`, y los campos opcionales `actual_duration_sec` (finito `>= 0`), `rpe` (entero `1..10`), `substituted_from_id` (texto no vacío), `adaptation_note` (texto) y `completed` (booleano).

Ante cualquier error, la importación devuelve la lista de errores sin abrir escritura. Si supera la validación, una única transacción atómica aplica el modo elegido:

*   **Modo `'replace'`**: sustituye completamente las tres tablas por los datos validados. Si `equipmentProfiles` resulta vacía, siembra los 4 perfiles base. Si el respaldo trae varios `is_default: true`, conserva solo el primero en el orden del respaldo; si no trae ninguno, promueve el primero ordenado por `id` ascendente.
*   **Modo `'merge'`**: registra el `id` del perfil por defecto local antes de escribir, aplica inserción/actualización por `id` conservando registros locales no colisionados (con sobrescritura *last-write-wins* en colisiones de `id`) y normaliza la tabla de perfiles: si queda vacía, siembra los 4 perfiles base; si el respaldo incluye algún `is_default: true`, prevalece el primero del respaldo; en caso contrario se preserva el perfil por defecto local previo si sigue presente; en última instancia se promueve el primero ordenado por `id` ascendente.

### 4. Arquitectura del Catálogo Ancestral (`src/data/exercises.ts` y `src/data/catalog/`)

#### 4.1 Partición modular (`OQ4`) y presupuesto cuantitativo

El catálogo en producción contiene **113 ejercicios** (dentro del rango 105–120 del PRD v1.4 Sección 4.10), organizados en 5 submódulos temáticos bajo `src/data/catalog/` y ensamblados en orden estable por `src/data/exercises.ts`:

| Módulo interno | Rango / Origen | Cantidad | Flex./Mov. | Alcance |
| :--- | :--- | :---: | :---: | :--- |
| `baseCore.ts` | PRD 4.1–4.5 (n.º 1–30) | 30 | 13 | León Freeletics (1–11), Bebé/DNS (12–16), Originales (17–20), Cierre Felino (21–25), Elástico/Espiral/Ancestral (26–30). Expande a >=3 pasos claros n.º 8, 9 y 21–25. |
| `baseEquipmentFlow.ts` | PRD 4.6–4.7 (n.º 31–50) | 20 | 3 | Equipamiento ancestral (31–44) y ampliación DNS/locomoción/elasticidad/braquiación (45–50). |
| `baseContrologyMobility.ts` | PRD 4.8–4.9 (n.º 51–70) | 20 | 20 | Contrología Orgánica de suelo (51–56, reubicando los pasos 2–3 desplazados del n.º 56) y Bloque Maestro de Flexibilidad Activa y Movilidad (57–70). |
| `expansionMobility.ts` | Sección 4.10 (n.º 71–88) | 18 | 18 | Flexibilidad activa, movilidad estructural, `contrology_spine` de suelo y `feline_stretch` / `baby_dns` sin carga en muñecas, rodillas, tobillos o lumbares. |
| `expansionSafetyAndEquipment.ts` | Sección 4.10 (n.º 89–113) | 25 | 0 | Sustitutos globales para Naranja/Rojo, cobertura de >=3 ejercicios por cada uno de los 10 `EquipmentType` y equivalentes globales fieles a Freeletics. |
| **Total** | **PRD v1.4 + Sección 4.10** | **113** | **54** | **`> 100` globales y `>= 35` de flexibilidad/movilidad/descompresión.** |

#### 4.2 Reglas deterministas de dominio e invariantes del Filtro Biológico

1.  **Identificadores inmutables y redacción**: `id` único, inmutable entre versiones (al persistirse en `WorkoutSessionLog` y respaldos JSON) en formato kebab-case ASCII; `name` único no vacío; `global_purpose` describiendo las cadenas cinéticas; `steps.length >= 3` en español accionable sin prefijo redundante `"Paso N:"`.
2.  **Cuerpo completo inmutable**: `is_whole_body === true` en el 100 % del catálogo.
3.  **Equipamiento (`OQ3`)**: `required_equipment.length >= 1`; si incluye `'none'`, debe ser exactamente `['none']`; `optional_equipment` nunca incluye `'none'` ni solapa `required_equipment`. Los 10 `EquipmentType` aparecen en `required_equipment` de al menos 3 ejercicios cada uno.
4.  **Rúbrica determinista de `involved_zones` (0–3 sobre las 10 `BodyZone`)**:
    *   `0`: sin carga, compresión ni tensión relevante (apto para zona en **Rojo**).
    *   `1`: activación suave, estabilización baja o flushing/movilidad gentil (apto como sustituto en **Naranja**).
    *   `2`: demanda moderada en cadena cinética.
    *   `3`: carga principal, compresión axial alta o impacto balístico/pliométrico.
5.  **Sustituciones curadas + cobertura agregada para Etapa 2**:
    *   Todo `regression_id` y cada entrada declarada en `zone_substitutes` debe apuntar a un ejercicio existente sin autorreferencia, y `regression_id` debe formar un grafo acíclico dirigido (DAG sin ciclos de ninguna longitud).
    *   Para todo `[zone, subId]` declarado en `zone_substitutes`: `sub.involved_zones[zone] < ex.involved_zones[zone]`, `sub.involved_zones[zone] <= 1`, y `sub.required_equipment` debe ser `['none']` o un subconjunto de `ex.required_equipment` (evitando remitir a equipamiento que el usuario no tiene).
    *   Todo ejercicio con carga máxima (`involved_zones[z] === 3`) en cualquiera de las 10 `BodyZone` declara un sustituto en `zone_substitutes[z]`; en demanda moderada (`2`), `zone_substitutes` se pobla con pares clínicos curados sin inflar enlaces rígidos.
    *   **Cobertura agregada obligatoria**: para cada una de las 10 `BodyZone` y cada una de las 3 `SESSION_PHASES`, existen ejercicios con `required_equipment: ['none']` e `involved_zones[z] === 0` (bloqueo absoluto Rojo) y con `involved_zones[z] <= 1` (descarga Naranja); además existen ejercicios `['none']` en las 9 combinaciones `(ActiveTrainingLevel × SessionPhase)`.
6.  **Rúbrica de fases, niveles, duraciones y criterios de parada**:
    *   `allowed_levels` y `allowed_phases` no vacíos y sin duplicados.
    *   Ejercicios con `stopping_criterion === 'elastic_freshness'` (incluyendo el n.º 11 *Sprint de Persecución*, el n.º 26 *Salto Masái*, el n.º 49 *Pogos* y el n.º 99 *Saltos Horizontales*) incluyen `'main_event'` y excluyen `'feline_decompression'`.
    *   `default_duration_sec` usa el punto medio redondeado a múltiplos de 5 s cuando el PRD indica un rango, y la duración bilateral total cuando el PRD indica tiempo "por lado".
    *   Ejercicios `contrology_spine` son exclusivamente de suelo (`required_equipment: ['none']`) y libres de menciones a máquinas o pulsos de aislamiento.
    *   `freeletics_term` es obligatorio y no nulo en todo ejercicio `origin === 'freeletics'`, y `null` salvo equivalencia técnica fiel.

### 5. Filtrado Puro e Interfaz Offline-First

#### 5.1 Regla biológica de equipamiento y búsqueda en Biblioteca

*   **Regla biológica pura (`src/engine/equipmentFilter.ts`)**: expone `isExerciseAvailableForEquipment(exercise, availableEquipment)`, evaluando que todo equipamiento requerido del ejercicio esté presente en el inventario activo. Al vivir en `src/engine/`, la Etapa 2 la reutiliza directamente sin depender de la capa de interfaz.
*   **Filtrado y búsqueda de Biblioteca (`src/components/libraryFilters.ts`)**: precomputa un índice de texto normalizado (sin mayúsculas ni diacríticos) al cargar el catálogo, aplica coincidencia multi-token sobre nombre, propósito global, término Freeletics y pasos, e intersecta los filtros de origen, patrón motor, equipamiento requerido y perfil activo.

#### 5.2 Pantallas, ergonomía exterior y resiliencia

*   **Contenedor raíz (`src/App.tsx`)**: gestiona la navegación local entre las dos vistas (`Biblioteca Ancestral` y `Equipamiento y Respaldo`), mantiene el estado de perfiles y el perfil activo, muestra el perfil activo en la cabecera fija y se degrada a modo solo lectura con los perfiles base en memoria si IndexedDB no está disponible.
*   **Biblioteca Ancestral (`src/pages/LibraryPage.tsx`, `ExerciseCard.tsx`, `ExerciseDetailModal.tsx`)**: búsqueda instantánea con diferimiento de renderizado, filtros táctiles combinables, conmutador `"Solo mi equipo"`, contador de coincidencias, aviso contextual si un filtro de equipamiento entra en conflicto con el perfil activo, y diálogo accesible de ficha detallada con pila de historial interno (`"Volver"`) al navegar entre sustitutos/regresiones, mapa de impacto en 10 zonas y bloque opcional de referencia externa a Freeletics con copiado local offline.
*   **Gestor de Equipamiento y Respaldo (`src/pages/EquipmentBackupPage.tsx`)**: listado de perfiles con activación directa, formulario inline colapsable de creación/edición con `'none'` bloqueado como obligatorio, confirmación inline en dos pasos para borrado (protegiendo el último perfil), exportación de archivo `.json` y flujo de importación en dos pasos (validación en memoria con vista previa de conteos o errores -> selección explícita entre `'merge'` y `'replace'` con advertencia clara -> confirmación).

## Alternatives Considered

### Alternativa A (`OQ1`): Probar únicamente validadores puros en Vitest sin `fake-indexeddb`

*   **Ventajas**: no añade dependencias de desarrollo a `package.json` y mantiene la ejecución de tests sin motor simulado de IndexedDB.
*   **Inconvenientes**: deja sin cobertura automatizada el esquema de tablas Dexie, la siembra idempotente, las invariantes de `is_default` y la atomicidad de transacciones de respaldo/restauración.
*   **Motivo de descarte**: Descartado (decisión de diseño `OQ1`): las regresiones en definiciones Dexie o en transacciones `replace`/`merge` deben detectarse de forma determinista en `npx vitest run` mediante `fake-indexeddb` en `devDependencies`, sin afectar el bundle de producción.

### Alternativa B (`OQ2`): Limitar la importación JSON a un único modo (`replace` o `merge`)

*   **Ventajas**: reduce ramas de lógica en la capa de restauración, simplifica pruebas y elimina un selector en la UI.
*   **Inconvenientes**: fijar solo `replace` impide combinar registros exportados desde otro dispositivo sin borrar los locales recientes; fijar solo `merge` impide restaurar una instantánea limpia exacta cuando existen perfiles o registros locales que se desean descartar.
*   **Motivo de descarte**: Descartado (decisión de diseño `OQ2`): en una aplicación 100 % local-first ambos escenarios son necesarios; exponer un selector explícito con vista previa previa a confirmar y advertencia *last-write-wins* para `merge` cubre ambos flujos de forma controlada.

### Alternativa C (`OQ3`): Usar `required_equipment: []` (array vacío) para ejercicios sin material

*   **Ventajas**: evita combinaciones contradictorias como `['none', 'rings']` y hace que la comprobación de pertenencia resulte verdadera aunque `'none'` falte en el perfil.
*   **Inconvenientes**: excluye el literal `'none'` de `required_equipment`, obligando a introducir casos especiales en el test de cobertura de los 10 `EquipmentType`, en el filtro por equipamiento de la Biblioteca y en el motor de la Etapa 2; además diverge de la notación `(equipment: none)` del PRD v1.4.
*   **Motivo de descarte**: Descartado (decisión de diseño `OQ3`): declarar `required_equipment: ['none']` explícitamente y garantizar `'none'` en todo perfil unifica catálogo, tests y motor sin excepciones.

### Alternativa D (`OQ4`): Archivo monolítico único `src/data/exercises.ts` (>3.000 líneas)

*   **Ventajas**: centraliza todos los ejercicios en un único archivo sin saltos de módulo.
*   **Inconvenientes**: dificulta la auditoría por sección del PRD v1.4, produce diffs extensos y complica evoluciones futuras como `media_asset` en la Etapa 4.
*   **Motivo de descarte**: Descartado (decisión de diseño `OQ4`): dividir en 5 submódulos temáticos dentro de `src/data/catalog/` y reexportar `EXERCISES` desde `src/data/exercises.ts` conserva un punto de entrada único reduciendo cada archivo a ~400–700 líneas.

### Alternativa E: Indexar el campo booleano `is_default` en Dexie

*   **Ventajas**: permitiría consultar el perfil activo directamente por índice en IndexedDB.
*   **Inconvenientes**: la especificación W3C IndexedDB prohíbe claves de tipo `boolean` en índices, generando `DataError` o exclusión silenciosa de registros en navegadores conformes y en `fake-indexeddb`.
*   **Motivo de descarte**: Descartado por incompatibilidad con el estándar IndexedDB; `equipmentProfiles` se indexa solo por `'id'` y se evalúa en memoria sobre el conjunto reducido de perfiles.

### Alternativa F: Incorporar una librería externa de validación de esquemas (p. ej. `zod`) para JSON

*   **Ventajas**: sintaxis declarativa compacta y mensajes prefabricados.
*   **Inconvenientes**: añade una dependencia de producción ajena al stack fijado en `ARCHITECTURE.md`, aumenta el peso precacheado del Service Worker y duplica contratos ya cerrados en `src/types/domain.ts`.
*   **Motivo de descarte**: Descartado por economía de dependencias: las tres colecciones cerradas del respaldo se validan en TypeScript puro sin coste de dependencias externas.

### Alternativa G: Almacenar el catálogo en IndexedDB o cargarlo mediante chunk diferido (`import()`)

*   **Ventajas**: reduciría el JavaScript parseado en el arranque inicial cuando en Etapas 2–3 el usuario entre directo al Check-in o al Cronómetro sin abrir la Biblioteca.
*   **Inconvenientes**: copiar el catálogo estático a IndexedDB exige sincronizar migraciones de versión entre bundle y base local y duplica espacio; el `import()` diferido añade estados de carga asíncrona en la pantalla principal de la Etapa 1 para ahorrar ~35–48 KB gzip precacheados localmente por Workbox.
*   **Motivo de descarte**: Descartado para Etapa 1: el coste comprimido (~35–48 KB gzip) es asumible en precaché local instantáneo y evita complejidad de sincronización; si el catálogo crece significativamente en etapas posteriores, el punto de entrada único `src/data/exercises.ts` permite introducir carga diferida sin cambiar contratos.

### Alternativa H: Usar `liveQuery` de Dexie v4 en lugar de estado React sincronizado por comandos CRUD

*   **Ventajas**: suscripción reactiva automática a escrituras locales en IndexedDB sin refrescos imperativos manuales.
*   **Inconvenientes**: exige integrar `dexie-react-hooks` o gestionar manualmente observables/suscripciones en React 19, y en la Etapa 1 solo existe una tabla editable por la UI (`equipmentProfiles`) cuyas mutaciones pasan por un único punto controlado en `App.tsx`.
*   **Motivo de descarte**: Descartado para Etapa 1 por minimalismo: en la Etapa 1 el estado compartido en `App.tsx` más recarga al recuperar foco cubre las mutaciones sin suscripciones extra; en Etapas 2–4, cuando múltiples pantallas escriban `bodyCheckIns` y `workoutSessions`, se podrá reevaluar `liveQuery`.

## Non-Functional Requirements

*   **Privacidad y operación Offline-First**: toda lectura del catálogo, filtrado, gestión de perfiles y respaldo/restauración JSON funciona sin red ni llamadas externas. El enlace de referencia a Freeletics es opcional, abre en pestaña nueva aislada, indica explícitamente que requiere conexión y dispone de alternativa offline para copiar el término.
*   **Seguridad e integridad de datos locales**: la importación JSON valida sintaxis, versión, tipos, rangos y vocabularios cerrados antes de abrir IndexedDB, reconstruye objetos mediante lista blanca (*allowlist*) y acota tamaño de archivo (<=5 MB) y volumen de registros (<=50.000).
*   **Rendimiento y presupuesto PWA**: el catálogo de 113 ejercicios (~32–48 KB gzip) se precachea íntegramente en el Service Worker; la búsqueda sobre índice normalizado precomputado responde en <5 ms en cálculo de filtrado sin bloquear la escritura en móviles.
*   **Ergonomía en exteriores y accesibilidad**: contraste alto conforme a WCAG AA sobre fondo oscuro para legibilidad solar directa, objetivos táctiles mínimos de `44 px` para uso con manos sudadas, y diálogo modal accesible con título vinculado, gestión/restauración de foco, bloqueo de scroll del fondo y cierre por teclado.
*   **Evolución de esquema y atomicidad**: el respaldo JSON incluye `schema_version: 1` para migraciones futuras y toda escritura (`replace`, `merge` y CRUD de perfiles) corre en transacciones atómicas que revierten ante cualquier fallo.

## Risks & Limits

| Riesgo / Límite | Impacto | Mitigación en Etapa 1 |
| :--- | :--- | :--- |
| **IndexedDB bloqueado o `QuotaExceededError`** (modo privado estricto o almacenamiento lleno) | Fallo al arrancar o guardar perfiles. | `App.tsx` envuelve el arranque en `try/catch`; si falla, carga `DEFAULT_EQUIPMENT_PROFILES` en memoria en modo solo lectura con aviso visible para mantener 100 % operativa la Biblioteca Ancestral. |
| **Evicción de IndexedDB por el navegador** (p. ej. Safari/iOS ITP fuera de PWA instalada tras ~7 días) | Pérdida silenciosa de perfiles e historial al no existir servidor. | Solicitud best-effort de almacenamiento persistente (`navigator.storage?.persist?.()`) al iniciar y recordatorio visible en la pantalla de Respaldo para exportar copia JSON periódicamente. |
| **Doble ejecución de efectos en React `<StrictMode>`** (`origo-app/src/main.tsx`) | Riesgo de escrituras duplicadas o estado obsoleto en desarrollo. | `ensureDefaultProfiles` usa inserción idempotente por clave primaria dentro de transacción `rw` y `useEffect` emplea bandera de cancelación en limpieza. |
| **Importación JSON sobredimensionada o contaminación de prototipo** | Agotamiento de memoria en móvil o inyección de claves `__proto__`/`constructor`/`prototype`. | Verificación previa de tamaño máximo (`5 MB`) antes de leer texto, tope de `50.000` registros combinados y reconstrucción por *allowlist* en `parseAndValidateBackup`. |
| **Sobrescritura ciega en modo `'merge'`** (ausencia de `updated_at` en `domain.ts`) | Una copia antigua con el mismo `id` sobrescribe un registro local más reciente. | Documentado en el diseño y avisado explícitamente en la UI al seleccionar `'merge'` antes de confirmar; el usuario ve el conteo de registros antes de aplicar. |
| **Concurrencia multi-pestaña** | Edición o `replace` en una pestaña deja desactualizado el estado React de otra. | Recarga de perfiles al recuperar foco/visibilidad de pestaña (`visibilitychange`) y límite declarado: no hay sincronización reactiva inter-pestaña en tiempo real en Etapa 1. |
| **Portapapeles no disponible en HTTP no seguro** (pruebas en móvil por IP LAN) | Excepción al pulsar `"Copiar término"` si `navigator.clipboard` no existe o rechaza. | Comprobación defensiva con `try/catch`; si falla, muestra el término seleccionable manualmente con aviso claro sin lanzar error no capturado. |
| **Sesgo o error manual en `involved_zones` de 113 ejercicios** | Sustituciones incoherentes o falta de opciones en Rojo/Naranja en Etapa 2. | Rúbrica determinista `0–3` y aserciones automáticas en `exercises.test.ts` verificando descarga mecánica en sustitutos y cobertura `impact === 0` en las 3 fases para las 10 zonas. |

## Additional Resources

*   [PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx](../../PRD%20%26%20Arquitectura%20Maestra%20-%20ORIGO%20%28RA%C3%8DZ%29.docx) (v1.4, Secciones 1–5 y 7)
*   [ARCHITECTURE.md](../../ARCHITECTURE.md) (Capa Elefante y reglas de separación de módulos)
*   [GEMINI.md](../../GEMINI.md) (Reglas persistentes del proyecto y comandos de verificación)
*   [PROGRESS.md](../../PROGRESS.md) (Estado de Etapa 0 y criterios de salida de Etapa 1)
*   [origo-app/src/types/domain.ts](../../origo-app/src/types/domain.ts) (SSOT de contratos de dominio)

## Future Improvements

*   **Consumo por el motor determinista (Etapa 2)**: `src/engine/workoutGenerator.ts` consumirá directamente `EXERCISES` y `getExerciseById` desde `src/data/exercises.ts`, `isExerciseAvailableForEquipment` desde `src/engine/equipmentFilter.ts` y las tablas `equipmentProfiles`, `bodyCheckIns` y `workoutSessions` desde `src/db/database.ts` sin modificar el esquema v1.
*   **Carga diferida de recursos visuales (Etapa 4)**: las animaciones SVG/Lottie o clips en `Exercise.media_asset` se cargarán bajo demanda para no inflar el precaché inicial.
*   **Filtros avanzados por semáforo corporal**: en etapas posteriores la Biblioteca podrá filtrar directamente por "seguro con zona X en Naranja/Rojo" reutilizando la matriz `involved_zones` ya auditada en la Etapa 1.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Todas las rutas son relativas a la raíz del repositorio. No se modifica `origo-app/src/types/domain.ts` ni `origo-app/src/types/domain.test.ts`. El trabajo se divide en **4 fases incrementales** con puntos de control verificables; no se introduce código de implementación en este documento.

### Fase 1 — Persistencia Local Dexie.js, Perfiles Base y Respaldo JSON

#### 1.1 `origo-app/package.json` y `origo-app/package-lock.json` (Modificar)

*   **Tipo / Alcance**: Dependencia de desarrollo.
*   **Cambios propuestos**: instalar `fake-indexeddb` (v6+, con tipos TypeScript integrados y subpath `fake-indexeddb/auto`, sin requerir `@types/fake-indexeddb`) en `devDependencies` mediante `npm --prefix origo-app install -D fake-indexeddb`. Sin cambios en dependencias de producción ni en scripts.

#### 1.2 `origo-app/src/test/setup.ts` (Crear) y `origo-app/vite.config.ts` (Modificar)

*   **Tipo / Alcance**: Configuración global de entorno de pruebas Vitest.
*   **Cambios propuestos**: crear `origo-app/src/test/setup.ts` importando únicamente `'fake-indexeddb/auto'` y registrar `setupFiles: ['./src/test/setup.ts']` dentro del bloque `test` de `origo-app/vite.config.ts`. Garantiza que `globalThis.indexedDB` e `IDBKeyRange` existan antes de que cualquier módulo importe `dexie@4.4.7`.

#### 1.3 `origo-app/src/data/defaultProfiles.ts` (Crear)

*   **Tipo / Alcance**: Datos estáticos puros e invariante puro de equipamiento (sin React, DOM ni Dexie).
*   **Cambios propuestos**:
    *   `DEFAULT_EQUIPMENT_PROFILES: readonly UserEquipmentProfile[]` en orden canónico:
        1. `profile-parque`: `"Parque"`, `['none', 'pullup_bar', 'hill_or_stairs']`, `is_default: true`.
        2. `profile-casa`: `"Casa"`, `['none', 'wooden_staff', 'parallettes']`, `is_default: false`.
        3. `profile-equipado`: `"Espacio Equipado"`, `[...EQUIPMENT_TYPES]`, `is_default: false`.
        4. `profile-viaje`: `"Viaje"`, `['none', 'hill_or_stairs']`, `is_default: false`.
    *   `normalizeAvailableEquipment(equipment: readonly EquipmentType[]): EquipmentType[]`: elimina duplicados válidos y coloca `'none'` obligatoriamente en primera posición.

#### 1.4 `origo-app/src/db/backup.ts` (Crear)

*   **Tipo / Alcance**: Contrato, serialización y validación estricta de respaldo JSON (puro, sin Dexie ni DOM).
*   **Cambios propuestos**: exportar:
    *   `BACKUP_SCHEMA_VERSION = 1 as const`, `MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024`, `MAX_BACKUP_TOTAL_RECORDS = 50_000`.
    *   `BackupImportMode = 'replace' | 'merge'`.
    *   `OrigoBackupPayload` y `BackupValidationResult = { ok: true; payload: OrigoBackupPayload } | { ok: false; errors: string[] }`.
    *   `isStrictIsoDateString(value: unknown): value is string` (regex ISO 8601 estricto + `!Number.isNaN(Date.parse(value))`).
    *   `createBackupPayload(data: OrigoBackupPayload['data'], exportedAt?: string): OrigoBackupPayload` y `serializeBackupPayload(payload: OrigoBackupPayload): string`.
    *   `parseAndValidateBackup(input: string | unknown): BackupValidationResult`: parsea JSON en `try/catch`, verifica tamaño/límites, rechaza valores fuera de `EQUIPMENT_TYPES` **antes** de aplicar `normalizeAvailableEquipment`, valida los 7 campos opcionales de `WorkoutBlock`/`WorkoutSessionLog` más `name.trim()` 1..60, `Number.isFinite`, `TRAINING_LEVELS`, `zones_status` exacto de 10 claves sin extras, `blocks.length === 0` si `level_executed === 0`, IDs únicos no vacíos por tabla, y reconstruye cada entidad por *allowlist* descartando propiedades extra o de prototipo.

#### 1.5 `origo-app/src/db/database.ts` (Crear)

*   **Tipo / Alcance**: Capa de persistencia Dexie v4 + transacciones atómicas CRUD y backup/restore (sin React ni DOM).
*   **Cambios propuestos**:
    *   Importar `import { Dexie, type DexieOptions, type Table } from 'dexie'` (cumpliendo `verbatimModuleSyntax: true`).
    *   `export class OrigoDatabase extends Dexie` con propiedades declaradas con `declare` (requerido por `target: "es2023"` / `useDefineForClassFields: true` y compatible con `erasableSyntaxOnly: true`):
        *   `declare bodyCheckIns: Table<BodyCheckIn, string>`
        *   `declare workoutSessions: Table<WorkoutSessionLog, string>`
        *   `declare equipmentProfiles: Table<UserEquipmentProfile, string>`
        *   `constructor(dbName = 'origo_raiz_db', options?: DexieOptions)` definiendo `this.version(1).stores({ bodyCheckIns: 'id, date', workoutSessions: 'id, date, level_executed', equipmentProfiles: 'id' })`.
    *   Singleton `export const origoDb = new OrigoDatabase()`.
    *   Tipos públicos: `DbActionResult<T = void> = { ok: true; value: T } | { ok: false; error: string }`, `EquipmentProfileInput = { id?: string; name: string; available_equipment: readonly EquipmentType[]; is_default?: boolean }`, `BackupImportResult = { ok: true; mode: BackupImportMode; counts: { equipmentProfiles: number; bodyCheckIns: number; workoutSessions: number } } | { ok: false; errors: string[] }`.
    *   Helper `generateProfileId(): string` (`crypto.randomUUID()` con fallback timestamp+aleatorio).
    *   Funciones públicas (todas con `db: OrigoDatabase = origoDb`):
        *   `ensureDefaultProfiles(db): Promise<UserEquipmentProfile[]>`: en transacción `rw`, si `count() === 0` ejecuta `bulkPut(DEFAULT_EQUIPMENT_PROFILES)` (idempotente bajo `<StrictMode>`); siempre normaliza `'none'`, repara 0 o >1 `is_default: true` y devuelve lista ordenada.
        *   `listEquipmentProfiles(db): Promise<UserEquipmentProfile[]>`: orden determinista (`is_default` primero, `name.localeCompare(..., 'es')`, desempate `id` ascendente).
        *   `getDefaultEquipmentProfile(db): Promise<UserEquipmentProfile>`.
        *   `upsertEquipmentProfile(db, input): Promise<DbActionResult<UserEquipmentProfile>>`: valida `name.trim()` 1..60, rechaza duplicado de nombre case-insensitive, normaliza equipamiento, protege unicidad de `is_default` (evitando desmarcar el único activo) y persiste en transacción `rw`.
        *   `setDefaultProfile(db, profileId): Promise<DbActionResult<UserEquipmentProfile>>`: verifica existencia de `profileId` antes de desmarcar el resto.
        *   `deleteEquipmentProfile(db, profileId): Promise<DbActionResult<void>>`: verifica existencia, rechaza borrar el último perfil (`<= 1`), no realiza borrado en cascada sobre `workoutSessions` y promueve por `id` ascendente si se borró el activo.
        *   `exportDatabaseBackup(db): Promise<string>`: lee las 3 tablas en transacción `r` y devuelve cadena JSON serializada.
        *   `importDatabaseBackup(db, input: string | unknown, mode: BackupImportMode): Promise<BackupImportResult>`: invoca `parseAndValidateBackup(input)` antes de abrir transacción; aplica `'replace'` o `'merge'` en transacción `rw` atómica con las post-condiciones deterministas de la Sección 3.2.

#### 1.6 `origo-app/src/db/database.test.ts` (Crear) y `origo-app/src/db/.gitkeep` (Eliminar)

*   **Tipo / Alcance**: Suite Vitest integrada con `fake-indexeddb`.
*   **Cambios propuestos**: instanciar `new OrigoDatabase(uniqueTestName)` por prueba y ejecutar `await db.delete()` en `afterEach`, cubriendo: siembra idempotente y reparación de 0/>1 defaults; lectura/escritura e índices de `bodyCheckIns` y `workoutSessions`; CRUD de perfiles (`'none'` obligatorio, unicidad de `is_default`, edición del único default a `false`, rechazo de nombre vacío / `> 60` / duplicado case-insensitive, rechazo de `profileId` inexistente, bloqueo del último perfil y promoción determinista por `id`); exportación JSON completa; rechazo sin mutación ante JSON inválido, versión/app incorrecta, campos opcionales de `WorkoutBlock`/`WorkoutSessionLog` mal tipados, `level_executed` decimal, `planned_duration_sec <= 0` / `Infinity`, IDs duplicados, fechas no ISO, rangos fuera de `1..5`/`1..10`, equipamiento fuera de contrato o claves faltantes/extra en `zones_status`; y round-trip atómico en `'replace'` (incluidos `equipmentProfiles: []` y 0/>1 defaults) y `'merge'` (preservando no colisionados, actualizando colisiones, conservando default local cuando el backup no marca default, y sembrando si tabla y backup están vacíos). Eliminar `origo-app/src/db/.gitkeep`.

*   **Checkpoint Fase 1**: ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app test -- src/db/database.test.ts` y `npx --prefix origo-app oxlint --deny-warnings`.

### Fase 2 — Regla Biológica de Equipamiento, Catálogo Ancestral (113 Ejercicios) y Tests

#### 2.1 `origo-app/src/engine/equipmentFilter.ts` (Crear) y `origo-app/src/engine/.gitkeep` (Eliminar)

*   **Tipo / Alcance**: Lógica biológica pura (sin React, DOM ni Dexie; reutilizada por Etapa 1 y Etapa 2).
*   **Cambios propuestos**: exportar `isExerciseAvailableForEquipment(exercise: Pick<Exercise, 'required_equipment'>, availableEquipment: readonly EquipmentType[]): boolean` (comprobando que cada elemento de `required_equipment` esté contenido en `availableEquipment`). Eliminar `origo-app/src/engine/.gitkeep`.

#### 2.2 Tabla Canónica de los 70 Ejercicios Base (`origo-app/src/data/catalog/baseCore.ts`, `baseEquipmentFlow.ts`, `baseContrologyMobility.ts` — Crear)

*   **Tipo / Alcance**: Tres submódulos estáticos del catálogo con `is_whole_body: true`, `steps.length >= 3` sin prefijo `"Paso N:"`, `involved_zones` (0–3 en las 10 zonas), `optional_equipment: []` (salvo `#70` con `['parallettes']` para opción neutra de muñecas), `regression_id` acíclico y `zone_substitutes` verificados.
*   **Convención de columnas compartida en todas las tablas del catálogo**: `#`, `ID`, `Nombre`, `Origen`, `Patrón`, `Equipo req.`, `Parada`, `Niveles`, `Fases` (`S`=stalking_dns, `M`=main_event, `F`=feline_decompression), `Dur.(s)`, `Freeletics`.

**A. `origo-app/src/data/catalog/baseCore.ts` (`BASE_CORE_EXERCISES`, n.º 1–30 — expandiendo a >=3 pasos n.º 8, 9 y 21–25):**

| # | ID | Nombre | Origen | Patrón | Equipo req. | Parada | Niv. | Fases | Dur.(s) | Freeletics |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| 1 | `leon-pullups-passive-hang` | Dominadas estrictas + Cuelgue pasivo al fallo | `freeletics` | `pull` | `pullup_bar` | `technical_limit` | 2,3 | M | 90 | `Pullups` |
| 2 | `leon-chinups-iso-90` | Dominadas supinas + Isometría a 90 grados | `freeletics` | `pull` | `pullup_bar` | `technical_limit` | 2,3 | M | 90 | `Chinups` |
| 3 | `leon-explosive-pushups-plank` | Flexiones explosivas + Plancha de aguante | `freeletics` | `push` | `none` | `velocity_drop` | 2,3 | M | 75 | `Clapping Pushups` |
| 4 | `leon-hindu-pushups` | Flexiones Hindúes (Empuje + Movilidad Torácica) | `freeletics` | `push` | `none` | `technical_limit` | 1,2,3 | S,M | 75 | `Hindu Pushups` |
| 5 | `leon-sprawls` | Reacción desde el suelo sin salto | `freeletics` | `locomotion` | `none` | `velocity_drop` | 2,3 | M | 60 | `Sprawls` |
| 6 | `leon-split-lunges` | Zancadas pliométricas y dinámicas | `freeletics` | `squat` | `none` | `velocity_drop` | 2,3 | M | 60 | `Split Lunges` |
| 7 | `leon-continuous-squats` | Sentadillas continuas / con salto | `freeletics` | `squat` | `none` | `velocity_drop` | 1,2,3 | M | 75 | `Squats` |
| 8 | `leon-bear-walk` | Gateo del oso | `freeletics` | `locomotion` | `none` | `technical_limit` | 1,2,3 | S,M | 60 | `Bear Walk` |
| 9 | `leon-climbers` | Escaladores veloces | `freeletics` | `core` | `none` | `velocity_drop` | 2,3 | M | 60 | `Climbers` |
| 10 | `leon-jackknives` | Abdominales en V | `freeletics` | `core` | `none` | `technical_limit` | 2,3 | M | 60 | `Jackknives` |
| 11 | `leon-predator-sprint` | Sprint de Persecución (Protocolo León) | `freeletics` | `locomotion` | `none` | `elastic_freshness` | 3 | M | 45 | `Sprints` |
| 12 | `dns-hard-rolling` | Volteo Segmentado (Hard Rolling) | `baby_dns` | `core` | `none` | `breath_flow` | 1,2,3 | S,M | 90 | `null` |
| 13 | `dns-quadruped-rocking` | Balanceo en Cuadrupedia (Quadruped Rocking) | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 14 | `dns-leopard-crawl` | Gateo de Leopardo (Leopard Crawl) | `baby_dns` | `locomotion` | `none` | `technical_limit` | 1,2,3 | S,M | 60 | `null` |
| 15 | `dns-deep-resting-squat` | Sentadilla Profunda de Descanso (Deep Resting Squat) | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 90 | `null` |
| 16 | `dns-active-sphinx` | Esfinge Activa (Tummy Time Extension) | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 17 | `primal-predator-uncoil` | El Despertar del Depredador (Predator Uncoil) | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 75 | `null` |
| 18 | `primal-stalkers-thread` | Paso del Acecho en Hilo (Stalker's Thread) | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 90 | `null` |
| 19 | `primal-pendulum-hang` | Cuelgue Pendular del Primate (Primate Pendulum Hang) | `primal_original` | `mobility` | `pullup_bar` | `breath_flow` | 1,2,3 | S,M,F | 60 | `null` |
| 20 | `primal-crab-to-panther` | Transición Cangrejo-Pantera (Crab-to-Panther Flow) | `primal_original` | `locomotion` | `none` | `technical_limit` | 1,2,3 | S,M | 75 | `null` |
| 21 | `feline-cat-cow-breath` | Gato-Vaca Respiratorio | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 22 | `feline-pec-lat-opener` | Apertura de Pectoral y Dorsal en Marco/Árbol | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 60 | `null` |
| 23 | `feline-knight-psoas-lunge` | Zancada Baja de Psoas (Caballero) | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 80 | `null` |
| 24 | `feline-crossed-posterior-fold` | Plegado Cruzado de Cadena Posterior | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 60 | `null` |
| 25 | `feline-active-child-pose` | Postura del Niño Activa (Balasana) | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 90 | `null` |
| 26 | `elastic-adumu-jumps` | Rebote Elástico Masái (Adumu Spring Jumps) | `ancestral_elastic` | `locomotion` | `none` | `elastic_freshness` | 1,2,3 | M | 35 | `null` |
| 27 | `primal-kinetic-whip` | Látigo Espiral del Cazador (Rotational Kinetic Wave) | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 75 | `null` |
| 28 | `primal-single-leg-scan` | Equilibrio del Explorador en Terreno Vivo | `primal_original` | `locomotion` | `none` | `technical_limit` | 1,2,3 | S,M | 120 | `null` |
| 29 | `primal-offset-carry` | Transporte Asimétrico del Recolector | `primal_original` | `locomotion` | `odd_object` | `technical_limit` | 1,2,3 | M | 150 | `null` |
| 30 | `primal-spine-wave` | Onda Espinal Completa (Full-Body Spine Wave) | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |

**B. `origo-app/src/data/catalog/baseEquipmentFlow.ts` (`BASE_EQUIPMENT_FLOW_EXERCISES`, n.º 31–50):**

| # | ID | Nombre | Origen | Patrón | Equipo req. | Parada | Niv. | Fases | Dur.(s) | Freeletics |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| 31 | `equip-heavy-sled-push` | Empuje Pesado de Trineo / Carro de Tiro | `primal_original` | `locomotion` | `sled` | `velocity_drop` | 2,3 | M | 40 | `null` |
| 32 | `equip-backward-sled-drag` | Marcha Atrás con Trineo | `primal_original` | `locomotion` | `sled` | `technical_limit` | 1,2,3 | S,M | 75 | `null` |
| 33 | `equip-hand-over-hand-rope-pull` | Arrastre de Cuerda Mano sobre Mano | `primal_original` | `pull` | `rope, sled` | `velocity_drop` | 2,3 | M | 45 | `null` |
| 34 | `equip-rope-climb` | Trepa de Cuerda Ancestral | `primal_original` | `pull` | `rope` | `technical_limit` | 2,3 | M | 60 | `null` |
| 35 | `equip-primal-rope-waves` | Ondas Continuas de Cuerda | `primal_original` | `core` | `rope` | `velocity_drop` | 2,3 | M | 40 | `null` |
| 36 | `equip-ring-inverted-rows` | Remo Invertido en Anillas | `freeletics` | `pull` | `rings` | `technical_limit` | 1,2,3 | M | 55 | `Inverted Rows` |
| 37 | `equip-ring-support-turnout` | Soporte Activo y Giro en Anillas | `primal_original` | `push` | `rings` | `technical_limit` | 2,3 | M | 35 | `null` |
| 38 | `equip-ring-skin-the-cat` | Piel de Gato en Anillas | `primal_original` | `mobility` | `rings` | `breath_flow` | 2,3 | S,M | 55 | `null` |
| 39 | `equip-clubbell-shield-mill` | Molino y Giro de Escudo con Maza | `primal_original` | `core` | `clubbell` | `breath_flow` | 1,2,3 | S,M | 120 | `null` |
| 40 | `equip-odd-object-shouldering` | Carga al Hombro con Objeto Irregular | `primal_original` | `hinge` | `odd_object` | `technical_limit` | 2,3 | M | 55 | `null` |
| 41 | `equip-bear-hug-carry` | Abrazo del Oso en Marcha | `primal_original` | `locomotion` | `odd_object` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 42 | `equip-staff-pass-windmill` | Dislocación y Espiral con Palo de Madera | `primal_original` | `mobility` | `wooden_staff` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 43 | `equip-parallettes-neutral-push` | Empuje y Soporte Neutro en Paralelas | `primal_original` | `push` | `parallettes` | `technical_limit` | 1,2,3 | M | 55 | `null` |
| 44 | `equip-hill-predator-sprint` | Sprint en Cuesta o Escaleras | `primal_original` | `locomotion` | `hill_or_stairs` | `velocity_drop` | 2,3 | M | 25 | `null` |
| 45 | `primal-lateral-ape-walk` | Paso de Mono Lateral | `primal_original` | `locomotion` | `none` | `breath_flow` | 1,2,3 | S,M | 60 | `null` |
| 46 | `dns-naked-turkish-getup` | Levantamiento Turco sin Peso | `baby_dns` | `core` | `none` | `breath_flow` | 1,2,3 | S,M | 150 | `null` |
| 47 | `dns-shin-box-flow` | Cambio de Base 90/90 en Suelo | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 48 | `primal-low-lizard-crawl` | Marcha del Lagarto Baja | `primal_original` | `locomotion` | `none` | `technical_limit` | 2,3 | M | 40 | `null` |
| 49 | `elastic-directional-pogos` | Rebotes Pogo Multidireccionales | `ancestral_elastic` | `locomotion` | `none` | `elastic_freshness` | 1,2,3 | M | 25 | `null` |
| 50 | `primal-assisted-one-arm-hang` | Colgado en Rama a Una Mano Asistido | `primal_original` | `pull` | `pullup_bar` | `technical_limit` | 2,3 | M | 40 | `null` |

**C. `origo-app/src/data/catalog/baseContrologyMobility.ts` (`BASE_CONTROLOGY_MOBILITY_EXERCISES`, n.º 51–70 — reintegrando en n.º 56 los pasos 2 y 3 desplazados tras n.º 70 en el `.docx`):**

| # | ID | Nombre | Origen | Patrón | Equipo req. | Parada | Niv. | Fases | Dur.(s) | Freeletics |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| 51 | `contrology-standing-rolldown` | Despliegue Espinal de Pie a Plancha | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M,F | 75 | `null` |
| 52 | `contrology-shoulder-bridge` | Puente Articulado con Extensión en Cadena | `contrology_spine` | `hinge` | `none` | `breath_flow` | 1,2,3 | S,M | 75 | `null` |
| 53 | `contrology-swan-dive` | Vuelo del Cisne en Cadena Posterior | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M,F | 60 | `null` |
| 54 | `contrology-swimming` | Nado Contralateral en Suelo | `contrology_spine` | `core` | `none` | `technical_limit` | 1,2,3 | S,M | 55 | `null` |
| 55 | `contrology-the-saw` | La Sierra Espiral | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 56 | `contrology-side-bend-arch` | Arco Lateral de la Pantera | `contrology_spine` | `core` | `none` | `technical_limit` | 1,2,3 | M | 90 | `null` |
| 57 | `mob-cossack-squat-flow` | Sentadilla Cosaca Fluida | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 75 | `null` |
| 58 | `feline-active-pigeon` | Paloma Activa en Suelo | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 105 | `null` |
| 59 | `feline-dynamic-frog` | Estiramiento Dinámico de la Rana | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 60 | `feline-couch-psoas-opener` | Apertura Profunda de Flexor y Cuádriceps | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 105 | `null` |
| 61 | `feline-open-book-spiral` | Libro Abierto Torácico | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 105 | `null` |
| 62 | `feline-puppy-pose` | Extensión del Cachorro | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 75 | `null` |
| 63 | `mob-elephant-walk` | Caminata del Elefante | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 60 | `null` |
| 64 | `mob-atg-ankle-knee-glide` | Zancada Profunda de Tobillo y Rodilla Adelantada | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 105 | `null` |
| 65 | `feline-thread-the-needle` | Hilo por la Aguja en Cuadrupedia | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 90 | `null` |
| 66 | `mob-floor-scorpion` | Torsión del Escorpión en Suelo | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 67 | `dns-full-body-cars` | Círculos Articulares Controlados Globales | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S | 90 | `null` |
| 68 | `feline-hero-seiza` | Postura del Héroe / Seiza Activa | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 60 | `null` |
| 69 | `mob-active-butterfly` | Mariposa Activa del Sastre | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 60 | `null` |
| 70 | `mob-reverse-tabletop` | Apertura en Mesa Invertida | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 55 | `null` |

#### 2.3 Expansión Autónoma de Movilidad y Descompresión — `origo-app/src/data/catalog/expansionMobility.ts` (Crear)

*   **Tipo / Alcance**: Submódulo `EXPANSION_MOBILITY_EXERCISES: readonly Exercise[]` (18 ejercicios, n.º 71–88, todos contabilizados en flexibilidad/movilidad/descompresión).
*   **Cambios propuestos**:

| # | ID | Nombre | Origen | Patrón | Equipo req. | Parada | Niv. | Fases | Dur.(s) | Freeletics |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| 71 | `exp-dns-three-month-supine` | Estabilización Supina DNS de 3 Meses | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 72 | `exp-forearm-quadruped-rock` | Balanceo en Cuadrupedia sobre Antebrazos | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 73 | `exp-forearm-dolphin-flow` | Transición Delfín Torácico en Antebrazos | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 60 | `null` |
| 74 | `exp-wall-scapular-slide` | Deslizamiento Escapular Axial en Pared | `baby_dns` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 60 | `null` |
| 75 | `exp-primal-squat-to-stand` | Flujo Sentadilla a Extensión Posterior | `primal_original` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 75 | `null` |
| 76 | `exp-contrology-spine-stretch` | Estiramiento Espinal Frontal con Elongación Axial | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 77 | `exp-contrology-spine-twist` | Torsión Espinal Sentada en Eje Largo | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 78 | `exp-contrology-breaststroke-glide` | Brazada Torácica en Extensión Larga | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,M | 60 | `null` |
| 79 | `exp-contrology-corkscrew-control` | Espiral Pélvica Supina Controlada | `contrology_spine` | `core` | `none` | `breath_flow` | 1,2,3 | S,M | 60 | `null` |
| 80 | `exp-contrology-mermaid-arch` | Arco Lateral de la Sirena en Suelo | `contrology_spine` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 90 | `null` |
| 81 | `exp-feline-constructive-rest` | Descanso Constructivo del Psoas y Diafragma | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 90 | `null` |
| 82 | `exp-feline-figure-four-release` | Descompresión Piramidal en Cuatro Supino | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 90 | `null` |
| 83 | `exp-feline-supine-hip-wiper` | Limpiaparabrisas Espiral de Cadera en Suelo | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 84 | `exp-feline-side-rib-breath` | Expansión Costal Lateral en Posición Fetal | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | F | 90 | `null` |
| 85 | `exp-feline-standing-calf-hip-flow` | Oleaje de Gemelo, Tobillo y Cadera en Pared | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 90 | `null` |
| 86 | `exp-bar-toe-assisted-hang` | Cuelgue Descompresivo Asistido con Puntas | `feline_stretch` | `mobility` | `pullup_bar` | `breath_flow` | 1,2,3 | S,F | 60 | `null` |
| 87 | `exp-staff-seated-thoracic-spiral` | Espiral Torácica Sentada con Palo de Madera | `primal_original` | `mobility` | `wooden_staff` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |
| 88 | `exp-feline-neck-scapula-decompress` | Liberación Cervicotorácica en Alcance Opuesto | `feline_stretch` | `mobility` | `none` | `breath_flow` | 1,2,3 | S,F | 75 | `null` |

#### 2.4 Expansión Autónoma de Sustitutos Seguros y Equipamiento — `origo-app/src/data/catalog/expansionSafetyAndEquipment.ts` (Crear)

*   **Tipo / Alcance**: Submódulo `EXPANSION_SAFETY_EQUIPMENT_EXERCISES: readonly Exercise[]` (25 ejercicios, n.º 89–113, garantizando >=3 ejercicios por `EquipmentType` y sustitutos para Naranja/Rojo).
*   **Cambios propuestos**:

| # | ID | Nombre | Origen | Patrón | Equipo req. | Parada | Niv. | Fases | Dur.(s) | Freeletics |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| 89 | `exp-dns-dead-bug-press` | Bicho Muerto Contralateral con Presión Abdominal | `baby_dns` | `core` | `none` | `technical_limit` | 1,2,3 | S,M | 60 | `null` |
| 90 | `exp-dns-bird-dog-reach` | Extensión Contralateral en Cuadrupedia | `baby_dns` | `core` | `none` | `technical_limit` | 1,2,3 | S,M | 60 | `null` |
| 91 | `exp-forearm-plank-wave` | Plancha Dinámica sobre Antebrazos con Alcance | `primal_original` | `core` | `none` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 92 | `exp-forearm-side-reach` | Puente Lateral sobre Antebrazo con Rotación | `primal_original` | `core` | `none` | `technical_limit` | 1,2,3 | M | 80 | `null` |
| 93 | `exp-supine-long-lever-bridge` | Puente de Cadena Posterior de Palanca Larga | `primal_original` | `hinge` | `none` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 94 | `exp-leon-clean-burpee-flow` | Burpee Técnico Fluido sin Colapso | `freeletics` | `locomotion` | `none` | `velocity_drop` | 2,3 | M | 60 | `Burpees` |
| 95 | `exp-leon-froggers-mobility` | Saltos de Rana a Sentadilla Profunda | `freeletics` | `squat` | `none` | `velocity_drop` | 2,3 | M | 60 | `Froggers` |
| 96 | `exp-leon-standups-flow` | Incorporaciones desde Suelo sin Manos | `freeletics` | `locomotion` | `none` | `technical_limit` | 2,3 | M | 60 | `Standups` |
| 97 | `exp-leon-spiderman-pushups` | Flexiones Lagarto con Apertura de Cadera | `freeletics` | `push` | `none` | `technical_limit` | 2,3 | M | 60 | `Spiderman Pushups` |
| 98 | `exp-leon-plank-switches` | Transiciones de Plancha Antebrazo-Mano | `freeletics` | `push` | `none` | `technical_limit` | 1,2,3 | M | 60 | `Plank Switches` |
| 99 | `exp-elastic-broad-jumps` | Saltos Horizontales Elásticos del Depredador | `ancestral_elastic` | `locomotion` | `none` | `elastic_freshness` | 2,3 | M | 30 | `Broad Jumps` |
| 100 | `exp-bar-hanging-leg-flow` | Elevación Pélvica Colgado en Barra | `primal_original` | `core` | `pullup_bar` | `technical_limit` | 2,3 | M | 45 | `null` |
| 101 | `exp-ring-neutral-pushup` | Flexión en Anillas con Agarre Neutro | `primal_original` | `push` | `rings` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 102 | `exp-ring-body-saw` | Sierra Corporal en Anillas | `primal_original` | `core` | `rings` | `technical_limit` | 2,3 | M | 50 | `null` |
| 103 | `exp-sled-harness-march` | Marcha Potente con Arnés de Trineo | `primal_original` | `locomotion` | `sled` | `velocity_drop` | 1,2,3 | M | 50 | `null` |
| 104 | `exp-seated-rope-pull` | Tracción de Cuerda Sentado en Suelo | `primal_original` | `pull` | `rope` | `velocity_drop` | 1,2,3 | M | 50 | `null` |
| 105 | `exp-clubbell-order-squat` | Sentadilla en Orden con Maza | `primal_original` | `squat` | `clubbell` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 106 | `exp-clubbell-pendulum-swing` | Péndulo Espiral con Maza | `primal_original` | `hinge` | `clubbell` | `velocity_drop` | 2,3 | M | 60 | `null` |
| 107 | `exp-odd-bilateral-farmers-march` | Marcha Bilateral del Granjero con Cargas Irregulares | `primal_original` | `locomotion` | `odd_object` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 108 | `exp-odd-zercher-squat` | Sentadilla en Abrazo Frontal con Carga Irregular | `primal_original` | `squat` | `odd_object` | `technical_limit` | 1,2,3 | M | 60 | `null` |
| 109 | `exp-staff-good-morning-spiral` | Bisagra Buenos Días con Palo de Madera | `primal_original` | `hinge` | `wooden_staff` | `breath_flow` | 1,2,3 | S,M | 60 | `null` |
| 110 | `exp-parallettes-neutral-crawl` | Desplazamiento y Balanceo Neutro en Paralelas | `primal_original` | `locomotion` | `parallettes` | `technical_limit` | 1,2,3 | S,M | 55 | `null` |
| 111 | `exp-parallettes-neutral-deficit-pushup` | Flexión Profunda Neutra en Paralelas | `primal_original` | `push` | `parallettes` | `technical_limit` | 1,2,3 | M | 55 | `null` |
| 112 | `exp-hill-power-march` | Marcha Potente en Cuesta | `primal_original` | `locomotion` | `hill_or_stairs` | `velocity_drop` | 1,2,3 | M | 60 | `null` |
| 113 | `exp-hill-stair-step-drive` | Subida Explosiva Controlada de Escalones | `primal_original` | `squat` | `hill_or_stairs` | `velocity_drop` | 1,2,3 | M | 60 | `null` |

#### 2.5 `origo-app/src/data/exercises.ts` (Crear) y `origo-app/src/data/.gitkeep` (Eliminar)

*   **Tipo / Alcance**: Punto de entrada público del catálogo estático.
*   **Cambios propuestos**: ensamblar los 5 submódulos en `EXERCISES: readonly Exercise[]`, construir un índice privado `Map<string, Exercise>` (inmune a colisiones con `Object.prototype`), y exportar `getExerciseById(id: string): Exercise | undefined` e `isFlexibilityOrMobilityExercise(exercise: Exercise): boolean` (`origin === 'feline_stretch' || origin === 'contrology_spine' || primary_pattern === 'mobility'`). Eliminar `origo-app/src/data/.gitkeep`.

#### 2.6 `origo-app/src/components/libraryFilters.ts` (Crear)

*   **Tipo / Alcance**: Módulo puro de búsqueda y filtrado de la Biblioteca Ancestral (archivo `.ts` sin JSX, respetando `react/only-export-components`).
*   **Cambios propuestos**:
    *   `ExerciseFilterState = { query: string; origin: ExerciseOrigin | 'all'; pattern: MovementPattern | 'all'; equipment: EquipmentType | 'all'; onlyActiveProfile: boolean }`.
    *   `normalizeSearchText(value: string): string` (minúsculas + `normalize('NFD')` sin marcas diacríticas).
    *   `buildExerciseSearchIndex(exercises: readonly Exercise[]): ReadonlyMap<string, string>` (precomputa texto normalizado concatenando `name`, `global_purpose`, `freeletics_term` y `steps`).
    *   `filterExercises(exercises: readonly Exercise[], state: ExerciseFilterState, activeEquipment?: readonly EquipmentType[], searchIndex?: ReadonlyMap<string, string>): Exercise[]`: aplica `isExerciseAvailableForEquipment` (desde `src/engine/equipmentFilter.ts`, con fallback `['none']` si `onlyActiveProfile` está activo sin `activeEquipment`), filtro `equipment` evaluando `ex.required_equipment.includes(state.equipment)`, filtros `origin`/`pattern`, y búsqueda multi-token por espacios (`tokens.every(...)`) sobre el índice normalizado.

#### 2.7 `origo-app/src/data/exercises.test.ts` (Crear)

*   **Tipo / Alcance**: Suite Vitest del Filtro Biológico de Admisión, regla de equipamiento y filtros de Biblioteca.
*   **Cambios propuestos**: verificar automáticamente:
    *   `EXERCISES.length > 100` y `EXERCISES.length >= 105 && EXERCISES.length <= 120`, con `id` y `name` únicos y `getExerciseById('toString') === undefined`.
    *   `EXERCISES.filter(isFlexibilityOrMobilityExercise).length >= 35`.
    *   100 % con `is_whole_body === true`, `steps.length >= 3` (cadenas no vacías sin prefijo `"Paso N:"`), `global_purpose` no vacío, `default_duration_sec > 0`, `allowed_levels` y `allowed_phases` no vacíos y sin duplicados, y `stopping_criterion` válido.
    *   Integridad de corrección del `.docx`: el ejercicio `contrology-side-bend-arch` (#56) contiene sus 3 pasos de arco lateral y `mob-reverse-tabletop` (#70) solo contiene pasos de mesa invertida.
    *   Equipamiento `OQ3`: `required_equipment.length >= 1`, `'none'` nunca mezclado con otro equipo, `optional_equipment` sin `'none'` ni solapes; cobertura de los 10 `EquipmentType` (>=3 ejercicios cada uno).
    *   Matriz `involved_zones` completa (`0..3` en las 10 `BodyZone`), cobertura de las 10 zonas con demanda `>= 2`, y cobertura agregada `required_equipment: ['none']` con bloqueo Rojo (`impact === 0`) y descarga Naranja (`impact <= 1`) en cada combinación `(BodyZone × SessionPhase)`, más cobertura `['none']` en las 9 combinaciones `(ActiveTrainingLevel × SessionPhase)`.
    *   Integridad referencial, descarga y aciclicidad: todo `regression_id` existe y forma un DAG sin ciclos; todo `[zone, subId]` en `zone_substitutes` existe, cumple `sub.involved_zones[zone] < ex.involved_zones[zone]`, `<= 1` y `sub.required_equipment` igual a `['none']` o subconjunto de `ex.required_equipment`; todo ejercicio con `involved_zones[z] === 3` declara `zone_substitutes[z]`.
    *   Filtro `contrology_spine`: `required_equipment` igual a `['none']` y ausencia del patrón `/\b(reformer|cadillac|wunda)\b|\bpulsos?\s+(anal[ií]ticos?|cortos?|de\s+quemaz[oó]n)\b|\baislamiento\b/i` en `name`, `global_purpose` y `steps`.
    *   Coherencia `elastic_freshness` (`main_event` incluido, `feline_decompression` excluido, incluyendo `leon-predator-sprint`) y `freeletics_term` no nulo en todo `origin === 'freeletics'`.
    *   Pruebas unitarias de `equipmentFilter.ts` y `libraryFilters.ts`: normalización sin diacríticos (`"masai"` -> `"Masái"`), búsqueda multi-token sobre `freeletics_term`/`global_purpose`/`steps`, ejercicio con doble equipo requerido (`#33: ['rope', 'sled']`), `onlyActiveProfile` + `equipment`, y fallback `['none']` cuando `activeEquipment` es `undefined`.

*   **Checkpoint Fase 2**: ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app test` y `npx --prefix origo-app oxlint --deny-warnings`.

### Fase 3 — Interfaz de Biblioteca Ancestral y Gestor de Equipamiento/Respaldo

#### 3.1 `origo-app/src/components/libraryMeta.ts` (Crear)

*   **Tipo / Alcance**: Metadatos de presentación en español y URL externa (archivo `.ts` separado de `.tsx`).
*   **Cambios propuestos**: reexportar `BODY_ZONE_LABELS` desde `src/types/domain.ts` y definir mapas totales:
    *   `EXERCISE_ORIGIN_LABELS`: León / Freeletics, Bebé / DNS, Ancestral Original, Descompresión Felina, Elasticidad Ancestral, Contrología Orgánica.
    *   `MOVEMENT_PATTERN_LABELS`: Tracción, Empuje, Sentadilla, Bisagra, Locomoción, Núcleo, Movilidad.
    *   `EQUIPMENT_LABELS`: Sin equipamiento, Barra de dominadas, Trineo / Carro, Anillas, Cuerda gruesa, Mazas / Clubbells, Carga irregular, Palo de madera, Paralelas bajas, Cuesta / Escaleras.
    *   `TRAINING_LEVEL_LABELS`: `1: 'Nivel 1 — Forrajeo y Suelo de Bebé'`, `2: 'Nivel 2 — Exploración Tribal'`, `3: 'Nivel 3 — La Caza'`.
    *   `SESSION_PHASE_LABELS`: `stalking_dns: 'Fase 1 — Acecho y Despertar (DNS)'`, `main_event: 'Fase 2 — Evento Principal'`, `feline_decompression: 'Fase 3 — Descompresión Felina'`.
    *   `STOPPING_CRITERION_LABELS`: título y guía breve anti-lesión en español para `velocity_drop`, `technical_limit`, `elastic_freshness` y `breath_flow`.
    *   `ZONE_IMPACT_LABELS`: `0: 'Sin carga'`, `1: 'Suave / Flushing'`, `2: 'Moderada'`, `3: 'Carga principal / Impacto'`.
    *   `buildFreeleticsSearchUrl(term: string): string`: devuelve `https://www.youtube.com/results?search_query=` concatenado con `encodeURIComponent("Freeletics " + term.trim())`.

#### 3.2 `origo-app/src/components/ExerciseCard.tsx` (Crear)

*   **Tipo / Alcance**: Componente React 19 (exportación exclusiva del componente).
*   **Cambios propuestos**: botón/tarjeta de alto contraste (`bg-neutral-900 border-neutral-700`, objetivo táctil `>= 44 px` / `min-h-11`) mostrando nombre, insignia de origen, patrón motor, chips de equipamiento requerido, criterio de parada, niveles (`N1`–`N3`), etiqueta Freeletics si aplica e indicador visual cuando requiere equipamiento ausente del perfil activo.

#### 3.3 `origo-app/src/components/ExerciseDetailModal.tsx` (Crear) y `origo-app/src/components/.gitkeep` (Eliminar)

*   **Tipo / Alcance**: Componente React 19 de diálogo accesible (exportación exclusiva del componente).
*   **Cambios propuestos**: diálogo con `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, bloqueo de scroll del documento mientras está abierto, cierre con `Escape`, clic en fondo oscuro y botón táctil `>= 44 px`, restauración de foco al elemento disparador al cerrar, pila de historial interno con botón `"Volver"` y reinicio de scroll al seguir enlaces de `regression_id` o `zone_substitutes`, cuadrícula de impacto `0..3` sobre las 10 zonas, lista numerada de pasos (`>= 3`), y sección condicional Freeletics (`freeletics_term !== null`) con enlace externo `"Referencia externa (requiere conexión)"` (`target="_blank" rel="noopener noreferrer"`) + botón `"Copiar término"` con `navigator.clipboard?.writeText` en `try/catch` y fallback seleccionable en contextos HTTP no seguros. Eliminar `origo-app/src/components/.gitkeep`.

#### 3.4 `origo-app/src/pages/LibraryPage.tsx` (Crear)

*   **Tipo / Alcance**: Vista React 19 de Biblioteca Ancestral (exportación exclusiva del componente).
*   **Cambios propuestos**: buscador instantáneo apoyado en índice normalizado precomputado + `useDeferredValue`, conmutador táctil `"Solo mi equipo (<perfil>)"`, selectores por origen, patrón motor y equipamiento, contador `X de N ejercicios` + `"Limpiar filtros"`, aviso explicativo cuando un filtro de equipamiento entra en conflicto con `onlyActiveProfile`, rejilla responsiva de `ExerciseCard` y control de `ExerciseDetailModal` con historial interno.

#### 3.5 `origo-app/src/pages/EquipmentBackupPage.tsx` (Crear) y `origo-app/src/pages/.gitkeep` (Eliminar)

*   **Tipo / Alcance**: Vista React 19 de Gestor de Equipamiento y Respaldo JSON (exportación exclusiva del componente).
*   **Cambios propuestos**:
    *   **Gestor de Equipamiento**: listado de perfiles ordenados, botón `"Usar como activo"`, panel de formulario inline colapsable para crear/editar perfiles con botones táctiles `>= 44 px` para los 10 `EquipmentType` (`'none'` fijado y no desactivable con etiqueta `"Siempre incluido"`), validación inline de nombre y confirmación inline en dos pasos (`"Eliminar"` -> `"Confirmar"` / `"Cancelar"`, sin `window.confirm`) bloqueada sobre el último perfil.
    *   **Copia de Seguridad Local JSON**: aviso breve sobre respaldo periódico en PWA local, botón `"Exportar copia JSON"` (creación de `Blob` `origo-backup-YYYY-MM-DD.json` y revocación inmediata con `URL.revokeObjectURL`), y flujo de importación en dos pasos: `<input type="file" accept=".json,application/json">` con verificación de `<= 5 MB`, reinicio de `input.value = ''` y `parseAndValidateBackup` -> vista previa de conteos (o lista de errores), selector de modo inicializado en `'merge'` con advertencia *last-write-wins* frente a `'replace'`, botón `"Cancelar"` y botón de confirmación final. Eliminar `origo-app/src/pages/.gitkeep`.

#### 3.6 `origo-app/src/App.tsx` (Modificar)

*   **Tipo / Alcance**: Componente raíz de navegación y estado compartido (sin router externo).
*   **Cambios propuestos**: al montar, ejecutar `ensureDefaultProfiles(origoDb)` dentro de `try/catch` con bandera de cancelación para `<StrictMode>` y solicitud best-effort `navigator.storage?.persist?.()`; ante error de IndexedDB, degradar a `DEFAULT_EQUIPMENT_PROFILES` en memoria en modo solo lectura con banner visible; recargar perfiles al evento `visibilitychange` cuando la pestaña vuelve a ser visible; mostrar cabecera de alto contraste con marca `ORIGO (RAÍZ)`, píldora del perfil activo y pestañas táctiles grandes entre **Biblioteca Ancestral** y **Equipamiento y Respaldo** (sin indicador engañoso `Online`/`Offline`).

*   **Checkpoint Fase 3**: ejecutar `npm --prefix origo-app run typecheck`, `npm --prefix origo-app test`, `npx --prefix origo-app oxlint --deny-warnings` y `npm --prefix origo-app run build`.

### Fase 4 — Trazabilidad y Documentación de Fronteras

#### 4.1 `PROGRESS.md`, `origo-app/README.md` y `origo-app/src/README.md` (Modificar)

*   **Tipo / Alcance**: Trazabilidad de etapa y documentación EGM de límites de módulos.
*   **Cambios propuestos**: marcar la Etapa 1 como completada en `PROGRESS.md` con conteos exactos verificados (`113` ejercicios totales, `54` de flexibilidad/movilidad/descompresión, resultados de Vitest y build); actualizar `origo-app/README.md` reflejando `fake-indexeddb` y `test.setupFiles`; documentar inline en `origo-app/src/README.md` las nuevas interfaces e invariantes de `src/engine/`, `src/data/`, `src/db/`, `src/components/`, `src/pages/` y `src/App.tsx` (sin añadir enlaces rotos a READMEs hijo no creados).

### Verification Plan

*   **TypeScript estricto**: ejecutar en `origo-app/` tanto `npx tsc --noEmit` como `npm run typecheck` (`tsc -b --noEmit`) con 0 errores bajo `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `erasableSyntaxOnly: true` y `verbatimModuleSyntax: true` (verificando también `src/test/setup.ts`).
*   **Linter estático**: ejecutar `npm run lint` y `npx oxlint --deny-warnings` en `origo-app/` exigiendo 0 errores y 0 advertencias (`react/rules-of-hooks` y `react/only-export-components`).
*   **Suite automatizada Vitest**: ejecutar `npx vitest run` en `origo-app/` pasando el 100 % de `src/types/domain.test.ts`, `src/data/exercises.test.ts` y `src/db/database.test.ts`. No se incorporan pruebas de renderizado `.test.tsx` ni `@testing-library/react` en la Etapa 1.
*   **Compilación PWA de producción**: ejecutar `npm run build` (`tsc -b && vite build`) en `origo-app/` verificando la emisión limpia del bundle, `manifest.webmanifest` y Service Worker (`sw.js`).
*   **Checklist manual de humo PWA Offline (`npm run build && npm run preview` + DevTools Offline)**:
    1. Activar modo Offline en DevTools tras cargar la app y recargar (verificar servicio desde caché SW y navegación completa de CUJ 1 sin errores de consola).
    2. Crear un perfil personalizado, activarlo por defecto, recargar la página y comprobar persistencia en IndexedDB y filtrado inmediato en la Biblioteca (CUJ 2).
    3. Exportar copia JSON, probar carga de un archivo inválido (verificar rechazo sin cambios), e importar el archivo válido probando `'merge'` y `'replace'` con confirmación (CUJ 3).
*   **Métricas de aceptación al cierre de la Etapa 1**: total verificado de `EXERCISES.length` (`113`, `> 100`), total verificado de flexibilidad/movilidad/descompresión (`54`, `>= 35`), cobertura de los 10 `EquipmentType` (>=3 cada uno) y 10 `BodyZone` (incluyendo Rojo `0` en las 3 fases), y salida completa de `npx vitest run` y `npm run build`.

--------------------------------------------------------------------------------

*Drafted with EGM*
