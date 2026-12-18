# Playbook Operativo de Producción de Vídeos — ORIGO (RAÍZ) v1.1

> **Separación estricta de Fuente Única de Verdad (SSOT) — Escalable a `113+` ejercicios:**
> - **Reglas técnicas agnósticas al ejercicio, umbrales cuantitativos, Biblia 360°, regla general bilateral (`2 × 10 s → 20 s`), Plantilla Universal Gate 0 y especificación FFmpeg/PWA:** viven únicamente en [`.agents/skills/origo-exercise-video-production/SKILL.md`](../../.agents/skills/origo-exercise-video-production/SKILL.md) y [`references/standards.json`](../../.agents/skills/origo-exercise-video-production/references/standards.json) (verificados con `scripts/audit_clip.py check-sync`).
> - **Este documento (`PLAYBOOK-PRODUCCION.md`):** registra exclusivamente el **estado vivo del lote piloto actual (`15` primeros ejercicios del catálogo `113+`)**, el **libro de créditos verificado** y el **registro de clips e incidencias** (sin redefinir umbrales técnicos).

---

## 1. Estado General y Libro de Créditos (18/12/2026)

- **Rama activa:** `feat/v1.1-video-pilot` (Fase 1 `113/113` guías + `training_mat` + reproductor 2 Fases + caché offline Workbox cerrados y en verde).
- **Proyecto Google Flow:** `ORIGO RAIZ - Piloto v1.1` → `https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a` (Plan Pro, renovación día 21 a las 14:15).
- **Saldo de créditos verificado actual:** **`820 puntos de Google Flow`** (conciliado el 18/12/2026 en `Información de la cuenta` de Flow; Gate 0A y Gate 0B de `#02` consumieron `0 puntos`).
  - Tras cerrar `#01 dns-hard-rolling` (v3b tatami ancho): `890 puntos`.
  - Tras `#02 dns-leopard-crawl` intento v1 (`e708010a-ab6d-4d0c-875e-fc43cb74624a`, `10 s`, `-30 puntos`, **rechazado en auditoría `4 fps`** por desplazamiento estático `5,29 %` pico / `4,6 %` en `t = 5 s`): `860 puntos`.
  - Saldo verificado antes de `#02` Clip 1 v2: `800 puntos` → tras generar **`#02` Clip 1 v2 (`66e8eaa6-ceeb-4003-a598-d644533702d9`, `10 s`, `-30 puntos`)**: `770 puntos` (auditado en `audit_clip.py`: cámara estable `46,19 dB`, desplazamiento pico `7,25 %` en `t = 6,0 s` → `FAIL_STATIC`, motivo: con `Fin = vacío`, `Omni 1.2 Flash` avanza ~25–30 cm y vuelve hacia el centro).
  - Conciliación 18/12/2026 tras Gate 0A (`4c8bd19c-47f3-4f89-aecf-4f4aede9b0ef`, `0 puntos`) y Gate 0B (`063cd875-db8b-48af-88ed-7e5a362be50a`, `0 puntos`): **`820 puntos`**.
- **Presupuesto estimado restante (`#02`–`#15` con esquema bilateral `2 × 10 s → 20 s`):**
  - `7` ejercicios simétricos (`1 × 10 s`): `7 × 30 = 210 puntos`.
  - `7` ejercicios bilaterales (`2 × 10 s → 20 s`, 1 clip por vez): `7 × 60 = 420 puntos`.
  - **Total base restante:** **`630 puntos`** → margen de reserva dentro del ciclo actual: **`190 puntos`** (`820 - 630`).

---

## 2. Estado de Activos Base (2K sobre Tatami Técnico Ancho)

- **Personaje:**
  - ✅ Disponibles en local y en Flow: `references/character/atleta-origo-single-standing.jpg` (cubre Vista 02 · 3/4 frontal) y `references/character/atleta-origo-master-sheet.jpg` (3 vistas con perfil derecho 90° en el panel central).
  - ⏳ Pendiente de aprobación Gate 0: pack individual 360° `references/character/views/01..08.jpg` (`0 puntos` en `Nano Banana 3`).
- **Equipamientos (`11/11`):** ✅ unificados al tatami ancho en `references/equipment/*.jpg` y en la galería de Flow.
- **Fotogramas iniciales (`15/15`):** ✅ `exercises/01..15/start-frame.jpg` en 2K sobre tatami ancho auditados en manos/pulgares/pies y presentes en la galería de Flow. **No se rehacen de golpe:** se conservan todos y se revisan/reeditan uno a uno mediante **`Gate 0A`** (`0 puntos`) solo al llegar el turno de cada ejercicio con traslación o desplazamiento.

---

## 3. Registro Vivo de Clips del Piloto (15 Ejercicios)

| # | Ejercicio (`exercise_id`) | Esquema | Estado | Trazabilidad de clips / archivos |
| :-: | :--- | :---: | :---: | :--- |
| 01 | `dns-hard-rolling` | Bilateral cerrado (`19,4 s`) | ✅ Integrado (`1/15`) | Ida `c2596a57…` + Retorno `8dbcb9f3…` (`PSNR 41,18 dB / SSIM 0,9718`) + espejo Lado Izq.; en `public/videos/pilot/dns-hard-rolling.{mp4,webm,webp}` (`948 KB`) y copia `exercises/01-dns-hard-rolling/dns-hard-rolling-final.mp4` |
| 02 | `dns-leopard-crawl` | Bilateral `2 × 10 s → 20 s` | 🔄 Gate 0A + 0B generados · pendiente OK | v1 `e708010a…` (`-30 pts`) y Clip 1 v2 `66e8eaa6…` (`-30 pts`) descartados (`5,29 %` y `7,25 %` pico). Gate 0A `4c8bd19c…` (`start-frame.jpg`, izq., `0 pts`) y Gate 0B `063cd875…` (`end-frame-right.jpg`, der., `0 pts`) guardados en local y en Flow (`compare-keyframes`: cámara `47,39 dB`, `abs_shift_x_pct 24,54 %` por sesgo de sombra en luma con signo; desplazamiento real de torso `+34,78 %` y caja `38,23 %` sin solape). Pendiente OK visual + Gate 0 vídeo Clip 1 (`10 s`, `-30 pts`) |
| 03 | `dns-quadruped-rocking` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 04 | `dns-naked-turkish-getup` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 05 | `dns-shin-box-flow` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 06 | `contrology-standing-rolldown` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 07 | `contrology-shoulder-bridge` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 08 | `contrology-swan-dive` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 09 | `primal-predator-uncoil` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 10 | `primal-crab-to-panther` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 11 | `primal-spine-wave` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 12 | `mob-cossack-squat-flow` | Bilateral `2 × 10 s → 20 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 13 | `elastic-adumu-jumps` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 14 | `leon-hindu-pushups` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` 2K en Flow |
| 15 | `leon-pullups-passive-hang` | Simétrico `1 × 10 s` | ⏳ Pendiente | `start-frame.jpg` barra + tatami en Flow |

---

## 4. Estado de Voz Guía (Google AI Studio)
- **Estado:** ⏳ Pendiente de producir tras cerrar vídeos (o en plantilla `#01`).
- **Herramienta prevista:** Google AI Studio (`aistudio.google.com`, subagente `browser` independiente con `Model: "flash"`), voz masculina sobria en español (`Charon` / `Orus`), servida en pistas separadas del vídeo con botón opt-in `🔊 Voz guía`.
