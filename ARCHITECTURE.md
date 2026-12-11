# ARCHITECTURE.md — ORIGO (RAÍZ) [Memoria Elefante / Reglas Inmutables v1.4]

> **Fuente Única de Verdad (SSOT):** `PRD & Arquitectura Maestra - ORIGO (RAÍZ).docx` (Versión **1.4**, 30/11/2026).  
> **Gobernanza:** Este documento materializa la **Capa Elefante (Memoria Persistente Inmutable)** de EGM. Ningún cambio en principios biológicos, esquema base o motor de lesiones puede aplicarse sin aprobación explícita del Program Manager.

---

## 1. Identidad del Producto
- **Nombre oficial de la App:** `ORIGO (RAÍZ)` (`short_name: "ORIGO"` en el manifiesto PWA).
- **Nombre oficial del Modo Nivel 3 (León):** `"La Caza"`.
- **Filosofía:** Entrenamiento ancestral e intuitivo, 100 % **Local-First** y **Offline-First** (usable en parques, montaña o casa en modo avión, sin backend externo ni suscripciones).

---

## 2. Stack Tecnológico Obligatorio (`origo-app/`)
- **Frontend:** React 19 + TypeScript estricto + Vite.
- **Estilos:** Tailwind CSS (`@tailwindcss/vite`) orientado a alto contraste bajo luz solar directa y ergonomía con manos sudadas.
- **Distribución:** PWA instalable con `vite-plugin-pwa` (Service Worker `autoUpdate`).
- **Persistencia local:** IndexedDB mediante `dexie` (Dexie.js) + exportación/importación de copias de seguridad en JSON. Sin backend externo.
- **Iconografía:** `lucide-react`.
- **Testing:** `vitest` + `@vitest/ui` + `jsdom`.

---

## 3. Principios Biológicos Inmutables (PRD v1.4)

### 3.1 Cuerpo como un Todo (`is_whole_body: true`)
- Todo ejercicio debe reclutar **al menos 3 articulaciones conectadas en cadena cinética** (cadenas fasciales y neuromusculares integradas).
- **Prohibición absoluta:** Cualquier ejercicio analítico o de aislamiento muscular.

### 3.2 "Estimular, No Aniquilar" (Bloque Único y Reserva Vital)
- En **Nivel 3 ("La Caza")**, SIEMPRE **bloque único** sin series repetitivas (prohibido `3x10`, `4x12`).
- El criterio de parada es siempre caída clara de velocidad (~20 %, `velocity_drop`) o fallo técnico limpio sin colapso postural (`technical_limit`), **nunca fallo agónico o estructural**.
- **Frescura tendinosa (`elastic_freshness`):** Los bloques elásticos (Salto Masái / Adumu, pogos multidireccionales, sprints) van **siempre al inicio** del Evento Principal con el SNC fresco; se cortan en cuanto el aterrizaje suene pesado.
- Toda sesión busca terminar con **reserva vital** (`vital_elastic`), protegiendo tendones y SNC (progresión asimétrica de impactos máx. +10–15 % semanal).

### 3.3 Contrología Orgánica (`origin: 'contrology_spine'`)
- Solo se admite Pilates clásico de suelo sin máquinas que integre **articulación espinal vértebra a vértebra**, **cilindro respiratorio profundo** (diafragma–transverso–suelo pélvico) y **elongación axial en cadenas largas** (>= 3 articulaciones).
- **Prohibido:** Máquinas (Reformer/Cadillac), aislamiento muscular y pulsos analíticos de quemazón.

### 3.4 Motor de Ritmo Biológico (Niveles 0 a 3)
| Nivel | Nombre Biológico | Frecuencia Óptima | Regla de Separación |
| :--- | :--- | :--- | :--- |
| **3** | **La Caza** (Caza del León — bloque único) | 2 veces/sem (máx. 3 en picos) | **Mínimo 48–72 h** obligatorias entre dos sesiones Nivel 3 |
| **2** | Exploración Tribal (moderado/controlado) | 2–3 veces/sem | Días intermedios sin fatiga de SNC |
| **1** | Forrajeo y Suelo de Bebé (suave/activo) | Diario o en días de agujetas altas | Sin restricción |
| **0** | Hibernación (descanso total — 0 min) | 1 día/sem o automático por fatiga | Obligatorio tras 6 días activos, sueño crítico o >=3 zonas críticas en Rojo |

### 3.5 Flexibilidad Integrada en 3 Fases Obligatorias
Toda sesión activa (Niveles 1, 2 y 3) se ensambla siempre en un flujo continuo de 3 fases:
1. **`stalking_dns` — Fase 1: Acecho y Despertar (3–5 min):** DNS / movilidad articular cargada sin fatiga.
2. **`main_event` — Fase 2: El Evento Principal (6–20 min):** Movilidad bajo carga, cadenas completas (bloques elásticos siempre primero en fresco).
3. **`feline_decompression` — Fase 3: Descompresión Felina (3–5 min):** Estiramiento fascial profundo y respiración nasal lenta para activar el sistema parasimpático.

### 3.6 Semáforo Corporal de 10 Zonas (Motor Adaptativo de Lesiones y Agujetas)
- **10 zonas (`BodyZone`):** `neck`, `shoulders`, `elbows`, `wrists`, `lower_back`, `hips`, `knees`, `ankles`, `posterior_chain`, `core`.
- **Estados (`ZoneStatus`):**
  - `0` (**Verde** — Óptimo): Disponible para todos los niveles, incluida *La Caza*.
  - `1` (**Amarillo** — Agujetas leves / Fatiga): Permitido en Nivel 1 y 2; en Nivel 3 evita picos excéntricos repetidos y añade 60 s extra de movilidad suave en la zona.
  - `2` (**Naranja** — Agujetas severas o molestia articular): Bloquea impactos, carga axial máxima y fallo en esa zona; **sustituye** por alternativa segura manteniendo el patrón global y aplica **flushing suave**.
  - `3` (**Rojo** — Dolor agudo / Lesión activa): **Bloqueo absoluto** de carga, tensión e impacto en la zona. Con **>= 3 zonas críticas en Rojo**, fuerza Nivel 1 suave o Nivel 0 (Hibernación).
- **Regla de gobernanza:** Prohibido modificar las reglas del motor de lesiones sin aprobación expresa del Program Manager.

### 3.7 Inventario de Equipamiento Ancestral (`UserEquipmentProfile`)
- **11 tipos permitidos (`EquipmentType`):** `none`, `training_mat` (*Esterilla / Suelo técnico*, equipamiento recomendado en `optional_equipment` para ejercicios de suelo/rodillas sin bloquear entrenamientos al aire libre — Opción 2 aprobada en v1.1), `pullup_bar`, `sled`, `rings`, `rope`, `clubbell`, `odd_object`, `wooden_staff`, `parallettes`, `hill_or_stairs`.
- **Orden de filtrado obligatorio:** El motor `workoutGenerator` filtra primero el catálogo según el perfil activo del día (`available_equipment`) **antes** de aplicar el semáforo corporal de lesiones/agujetas, sustituyendo con fluidez hacia `none` cuando un elemento requerido no esté disponible. Cuando la sesión incluye bloques de suelo con `training_mat` recomendado y el perfil activo no lo marca, la UI muestra un aviso claro de superficie/esterilla.

### 3.8 Mandato Obligatorio del Catálogo (Sección 4.10 — Etapa 1)
- Partiendo de los **70 ejercicios base** del PRD v1.4, el catálogo de producción deberá incorporar al menos **35+ ejercicios adicionales** hasta superar estrictamente los **100 ejercicios totales** (objetivo **105–120**).
- Mínimo **35 ejercicios** de flexibilidad activa, movilidad estructural profunda y descompresión felina.
- Verificación obligatoria en Vitest del **Filtro Biológico de Admisión**:
  - `EXERCISES.length > 100`
  - `>= 35` ejercicios de flexibilidad / movilidad / descompresión
  - Cobertura de los 10 `EquipmentType`
  - 100 % `is_whole_body === true`
  - 100 % `steps.length >= 3` (claros, accionables y en español)
  - 100 % `stopping_criterion` válido e `involved_zones` completo (0–3 en las 10 zonas)
  - Compatibilidad con `freeletics_term` cuando exista equivalente oficial y respeto al filtro `contrology_spine`.

---

## 4. Arquitectura de Carpetas y Disciplina de Ingeniería

```text
origo-app/
├── public/               # Recursos estáticos e iconos PWA
└── src/
    ├── types/            # Contratos de dominio puros (domain.ts — SSOT de tipos)
    ├── data/             # Catálogo estático versionado (>100 ejercicios) y perfiles base
    ├── db/               # Capa IndexedDB (Dexie.js) y backup/restore JSON
    ├── engine/           # Lógica biológica pura y determinista (sin dependencias React/DOM)
    ├── components/       # Componentes de UI reutilizables (alto contraste, manos sudadas)
    └── pages/            # Vistas principales de la aplicación
```

### Reglas de Ingeniería
1. **Separación pura:** `src/engine/` y `src/types/` no pueden importar nada de React, DOM ni `src/components/`.
2. **TypeScript estricto:** `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `erasableSyntaxOnly: true`. Toda entrega debe pasar `npx tsc --noEmit` (y `npm run typecheck`), `npx vitest run` y `npm run build` sin errores.
3. **Cobertura biológica en Vitest:** Toda regla biológica (admisión de catálogo, separación 48–72 h, semáforo Naranja/Rojo, 3 fases obligatorias, filtrado por equipamiento) debe estar respaldada por tests automáticos deterministas en Vitest.
