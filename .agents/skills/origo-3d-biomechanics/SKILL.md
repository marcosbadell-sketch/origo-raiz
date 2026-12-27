---
name: origo-3d-biomechanics
description: >-
  Exercise-agnostic 3D biomechanical authoring, physics validation, multi-angle
  visual auditing, and interactive WebGL integration system for all 113+ ORIGO
  (RAÍZ) exercises using the first-party procedural v2 ORIGO Mannequin (11
  articulated vertebrae, continuous organic waist, dark charcoal ORIGO shorts)
  and pure TypeScript 3D IK engine. Activate whenever designing, coding,
  tuning, auditing, or scaling any ORIGO exercise in interactive 3D.
---

# ORIGO (RAÍZ) — Sistema Oficial de Biomecánica 3D Interactiva (`113+` Ejercicios)

Fuente Única de Verdad (SSOT) para diseñar, codificar, validar físicamente en Vitest y auditar visualmente desde múltiples ángulos cualquier ejercicio del catálogo de ORIGO en el **motor 3D interactivo offline-first**.

## Arquitectura de Capas (Cumplimiento Estricto `GEMINI.md`)

1. **Motor Cinemático Puro (`origo-app/src/engine/biomechanics3d/` — CERO React, CERO DOM, CERO Three.js):**
   - `math3d.ts`: vectores, cuaterniones, bases ortonormales, splines Hermite monótonas periódicas y Catmull-Rom 3D.
   - `types.ts`: esquema declarativo `ExerciseMotion3DSpec`, `PoseControlFrame`, `SolvedSkeleton3D`, `CameraPresetSpec`.
   - `skeleton.ts`: antropometría oficial `ORIGO_RIG_V2` (`1,78 m`), presets de cámara (`3/4`, `Lateral`, `Frontal`, `Trasera`, `Superior`) y umbrales `BIOMECH_STANDARDS_3D`.
   - `ikSolver.ts`: IK analítico 3D de 2 huesos para brazos y piernas, cadena espinal 3D en 5 segmentos (`pitch/yaw/roll`), 11 vértebras articuladas (`L5–C2`) y 17 anillos continuos de cintura.
   - `validator.ts`: auditor físico determinista a `24 fps` ejecutado en `npx vitest run`.
2. **Datos Coreográficos (`origo-app/src/data/motion3d/`):**
   - Un módulo limpio por ejercicio o familia de ejercicios, registrado en `registry.ts`.
   - Paridad obligatoria 1-a-1 entre `stepCueProgress` y `origo-app/src/data/guides/*.ts` (`execution_steps`).
3. **Visor WebGL2 Interactivo Lazy-Loaded (`origo-app/src/components/viewer3d/`):**
   - `OrigoMannequin3D.ts`: maniquí procedimental **v2 100 % propio de ORIGO** (cero `.glb` de terceros, cero riesgo de licencia, carga `< 30 ms`).
   - `OrigoProps3D.ts`: estudio oscuro ORIGO, esterilla gris carbón y equipamiento modular (`parallettes`, `pullup_bar`, `rings`, `wooden_staff`, `clubbell`, etc.).
   - `Exercise3DViewer.tsx`: órbita libre 360° táctil/ratón, selector de ángulos (`3/4`, `Lateral`, `Frontal`, `Trasera`, `Superior`), sincronización exacta con `2 Fases` / `1×` / `0.5×` / clic en pasos, y fallback automático a SVG si falta WebGL.

## Estándares Inmutables ([biomechanics-standards-3d.json](./references/biomechanics-standards-3d.json))

- **Cero penetración en el suelo:** ningún punto articular baja por debajo de `MAT_SURFACE_Y - 12 mm`.
- **Cero patinazo en apoyos (`pinned`):** deriva máxima `<= 1,5 mm` durante toda la ventana de contacto.
- **Cero estiramiento óseo:** diferencia máxima de longitud `<= 1,5 mm`.
- **ROM fisiológico real:** flexión de rodilla/codo `<= 158°`, sin hiperextensión inversa ni kinks espinales.
- **Despeje de rodillas en cuadrupedia rasante (`requiredMinKneeY`):** obligatorio en Pantera/Leopardo/Oso (`>= MAT_SURFACE_Y + 75 mm`).
- **Paridad exacta de pasos:** `stepCueProgress.length === execution_steps.length`, estrictamente creciente en `[0, 1)`.
- **Auditoría visual multi-ángulo obligatoria:** antes de dar por cerrado cualquier ejercicio, inspeccionar con `read_file` la hoja de contacto de **3 ángulos simultáneos (`Lateral`, `3/4`, `Frontal`) × 6 fotogramas clave** generada por `scripts/audit_3d_exercise.mjs`.

## Flujo Universal en 5 Pasos para Añadir o Ajustar Cualquier Ejercicio (`1..113+`)

1. **Leer la Fuente de Verdad del ejercicio:** inspeccionar `origo-app/src/data/guides/*.ts` (`starting_position`, `execution_steps`, `breathing_and_tempo`, `common_mistakes`) y `catalog/*.ts` (`required_equipment`).
2. **Clasificar Arquetipo y Ángulo por Defecto:** consultar [rig-and-ik-contract.md](./references/rig-and-ik-contract.md) (e.g. `lateral` para ondas sagitales, `frontal` para sentadillas laterales/cosaca, `three_quarter` para rotaciones/locomoción/unilaterales).
3. **Codificar `ExerciseMotion3DSpec` y registrar en `src/data/motion3d/registry.ts`:** usar `evalPeriodicRecord` + trayectorias de paso `stepPoint` con arcos suaves en locomoción.
4. **Validar Física en Vitest (0 ms de espera visual):**
   ```powershell
   Set-Location "g:\Mis Apps\Entrenamineto ORIGO\origo-app"
   npx.cmd vitest run src/engine/biomechanics3d/biomechanics3d.test.ts
   ```
   Corregir cualquier alerta (`ANCHOR_SLIP`, `GROUND_PENETRATION`, `KNEE_CLEARANCE_VIOLATION`, `BONE_STRETCH`, `INVALID_ROM`) antes de auditar visualmente.
5. **Auditar Visualmente en 3 Ángulos (`Lateral` + `3/4` + `Frontal`) y Cerrar Puertas de Calidad:**
   ```powershell
   node ".agents/skills/origo-3d-biomechanics/scripts/audit_3d_exercise.mjs" <exercise-id>
   ```
   Inspeccionar `<scratch>/audit3d/<exercise-id>_multiangle.jpg` con `read_file` (verificar postura, codos, rodillas, curva de las 11 vértebras, apoyo limpio de manos/pies y ausencia de solapamientos) y ejecutar `tsc --noEmit`, `npm run typecheck`, `npx oxlint --deny-warnings`, `npx vitest run` y `npm run build`.
