# Reglas Persistentes del Proyecto — ORIGO (RAÍZ) [Capa Elefante / PRD v1.4]

Fuente Única de Verdad (SSOT): `PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx` (v1.4) y `ARCHITECTURE.md`.

## 1. Identidad y Alcance
- Nombre oficial de la app: **ORIGO (RAÍZ)** (`short_name: "ORIGO"`).
- Nombre oficial del Modo Nivel 3 (León): **"La Caza"**.
- Arquitectura **100 % Local-First y Offline-First** en `origo-app/`: React 19 + TypeScript estricto + Vite + Tailwind CSS + `vite-plugin-pwa` + `dexie` (IndexedDB) + `lucide-react` + `vitest`. Prohibido añadir backends externos o llamadas de red obligatorias.

## 2. Principios Biológicos Inmutables (No Negociables)
1. **Cuerpo como un todo (`is_whole_body: true`)**: Mínimo 3 articulaciones conectadas en cadena cinética. Prohibido cualquier ejercicio analítico o de aislamiento muscular.
2. **"Estimular, No Aniquilar"**:
   - En Nivel 3 (**"La Caza"**), SIEMPRE **bloque único** sin series repetitivas (prohibido 3x10, 4x12).
   - Cortar siempre en caída de velocidad (`velocity_drop`) o fallo técnico limpio (`technical_limit`), nunca en fallo agónico.
   - Bloques elásticos (`elastic_freshness`: Salto Masái, pogos, sprints) siempre al principio en estado fresco.
3. **Contrología Orgánica (`contrology_spine`)**: Solo Pilates clásico de suelo sin máquinas que integre articulación espinal, respiración profunda y cadenas largas. Prohibidos pulsos analíticos y máquinas.
4. **Ritmo Biológico**: Separación mínima obligatoria de **48–72 h** entre sesiones Nivel 3 (**"La Caza"**).
5. **Flexibilidad integrada en 3 fases obligatorias**: (1) `stalking_dns` (Acecho DNS) -> (2) `main_event` (Evento Principal) -> (3) `feline_decompression` (Descompresión Felina).
6. **Semáforo corporal de 10 zonas**: `0=Verde`, `1=Amarillo` (agujetas leves), `2=Naranja` (agujetas severas o molestia articular -> sustituye impacto/carga + flushing suave), `3=Rojo` (dolor agudo/lesión -> bloqueo absoluto; >=3 zonas críticas en Rojo fuerza Nivel 1 o 0). **Prohibido modificar las reglas del motor de lesiones sin aprobación explícita del Program Manager.**
7. **Inventario de equipamiento (`UserEquipmentProfile`)**: Filtrado previo estricto según `available_equipment` (`none`, `pullup_bar`, `sled`, `rings`, `rope`, `clubbell`, `odd_object`, `wooden_staff`, `parallettes`, `hill_or_stairs`) antes de aplicar el semáforo de lesiones.
8. **Mandato del Catálogo (Etapa 1 / Sección 4.10)**: 70 ejercicios base del PRD v1.4 + >=35 adicionales hasta superar estrictamente los **100 ejercicios totales** (objetivo 105–120, >=35 flexibilidad activa/movilidad/descompresión), verificados por test automático en Vitest.

## 3. Disciplina de Ingeniería y Gobernanza
- **Separación estricta**: Lógica pura en `src/engine/`, tipos de dominio en `src/types/domain.ts`, persistencia en `src/db/`, datos en `src/data/`, interfaz en `src/components/` y `src/pages/`. Nunca importar React ni APIs del DOM desde `src/engine/`.
- **TypeScript estricto**: Mantener `strict: true` y cero errores de compilación.
- **Verificación obligatoria antes de cerrar cualquier etapa**: Ejecutar en `origo-app/`:
  - `npx tsc --noEmit` (y `npm run typecheck`)
  - `npx vitest run`
  - `npm run build`
- **Tests por regla biológica**: Toda regla biológica implementada requiere cobertura determinista en Vitest.
- **Trazabilidad**: Al cerrar cada etapa o sub-etapa, actualizar `PROGRESS.md` antes de pasar a la siguiente.
