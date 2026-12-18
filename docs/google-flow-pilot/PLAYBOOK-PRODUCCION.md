# Playbook Operativo de Producción de Vídeos — ORIGO (RAÍZ) v1.1

> **Separación estricta de Fuente Única de Verdad (SSOT) — Escalable a `113+` ejercicios:**
> - **Reglas técnicas agnósticas al ejercicio, umbrales cuantitativos, vocabulario único de lateralidad, acoplamiento diagonal, Biblia 360°, regla general bilateral (`2 × 10 s → 20 s`), Plantilla Universal Gate 0 y especificación FFmpeg/PWA:** viven únicamente en [`.agents/skills/origo-exercise-video-production/SKILL.md`](../../.agents/skills/origo-exercise-video-production/SKILL.md) y [`references/standards.json`](../../.agents/skills/origo-exercise-video-production/references/standards.json) (verificados con `scripts/audit_clip.py check-sync`).
> - **Este documento (`PLAYBOOK-PRODUCCION.md`):** registra exclusivamente el **estado vivo del lote piloto actual (`15` primeros ejercicios del catálogo `113+`)**, el **libro de créditos verificado** y el **registro de clips e incidencias** (sin redefinir umbrales técnicos).

---

## 1. Estado General y Libro de Créditos (18/12/2026)

- **Rama activa:** `feat/v1.1-video-pilot` (Fase 1 `113/113` guías + `training_mat` + reproductor 2 Fases + caché offline Workbox cerrados y en verde).
- **Proyecto Google Flow:** `ORIGO RAIZ - Piloto v1.1` → `https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a` (Plan Pro, renovación día 21 a las 14:15).
- **Saldo de créditos verificado actual:** **`670 puntos de Google Flow`** (reportado el 18/12/2026 tras `#03` Clip B v2; antes `685 puntos`, `-15 puntos`).
  - Tras cerrar `#01 dns-hard-rolling` (v3b tatami ancho): `890 puntos`.
  - Tras `#02 dns-leopard-crawl` intento v1 (`e708010a-ab6d-4d0c-875e-fc43cb74624a`, `10 s`, `-30 puntos`, **rechazado en auditoría `4 fps`** por desplazamiento estático `5,29 %` pico / `4,6 %` en `t = 5 s`): `860 puntos`.
  - Saldo verificado antes de `#02` Clip 1 v2: `800 puntos` → tras generar **`#02` Clip 1 v2 (`66e8eaa6-ceeb-4003-a598-d644533702d9`, `10 s`, `-30 puntos`)**: `770 puntos` (auditado en `audit_clip.py`: cámara estable `46,19 dB`, desplazamiento pico `7,25 %` en `t = 6,0 s` → `FAIL_STATIC`, motivo: con `Fin = vacío`, `Omni 1.2 Flash` avanza ~25–30 cm y vuelve hacia el centro).
  - Conciliación 18/12/2026 tras Gate 0A (`4c8bd19c-47f3-4f89-aecf-4f4aede9b0ef`, `0 puntos`) y Gate 0B (`063cd875-db8b-48af-88ed-7e5a362be50a`, `0 puntos`): `820 puntos`.
  - Tras generar **`#02` Clip 1 v3 (`5d360da3-6525-4a42-a1a4-f58ae68c3ae8`, `10 s`, `-30 puntos`, `Inicio = 4c8bd19c…`, `Fin = 063cd875…`)**: `790 puntos` (cámara bloqueada `44,13 dB`, avance completo `24,51 %`, descartado por patrón ipsilateral/secuencial).
  - Tras generar **`#02` Clip 1 v4 (`49bc323b-11b3-458a-93eb-da3fb3308522`, `10 s`, `-30 puntos`, `Inicio = 4c8bd19c…`, `Fin = 063cd875…`)**: `760 puntos` (cámara bloqueada `44,82 dB`, avance estrictamente monótono `24,57 %` luma con signo = `+34,78 %` torso real, cero patinazo/morphing, secuencia contralateral diagonal real en 4 tiempos `~0,25 s` de desfase natural; **✅ aprobado Gate 2A**).
  - Tras generar **`#02` Clip 2 v1 (`e027b623-96fe-4e36-b249-15375f799307`, `10 s`, `-30 puntos`, `Inicio = 063cd875…`, `Fin = 4c8bd19c…`)**: `730 puntos` (cámara bloqueada `42,97 dB`, retroceso completo `-24,99 %` en `t = 6,0 s`, empalme `f239→f0` con Clip 1 v4 `PSNR 42,01 dB / SSIM 0,9753` → `hard_cut`; **✅ aprobado Gate 2A Opción A** recortado en `f144` → máster integrado `16,0 s`, `721,5 KB` MP4).
  - Tras generar **`#03` v1 (`7e826711-2c96-4dc9-8269-8e0c7d60f549`, `10 s`, `-30 puntos`, `Inicio = Fin = Man in tabletop yoga pose`)**: `700 puntos` (descartado por escaso ROM).
  - Tras generar **`#03` Gate 0B (`2076dde4-b96d-469f-b56c-56a2b8254629`, `peak-rock-back.jpg`, `0 puntos`)** y **`#03` Clip A v2 (`6e7bb3eb-ac89-47c5-b541-58e8b5f3fbde`, `5 s`, `-15 puntos`, `Inicio = mesa neutra`, `Fin = 2076dde4…`)**: `685 puntos` (**✅ aprobado Gate 2A**).
  - Tras generar **`#03` Clip B v2 (`63e9f4a8-43ad-4fed-aac0-c36c68f92f65`, `5 s`, `-15 puntos`, `Inicio = 2076dde4…`, `Fin = mesa neutra`)**: **`670 puntos`** (cámara `46,85 dB`, vuelta delante perfecta con apoyos al píxel; doble `hard_cut`: punto medio `A→B` `PSNR 42,19 dB / SSIM 0,9778`, bucle `B→A` `42,24 dB / 0,9780`; **✅ aprobado Gate 2A**, máster integrado `9,9 s`, `346,6 KB` MP4).
- **Presupuesto estimado restante (`#04`–`#15`):**
  - `6` ejercicios simétricos (`2 × 5 s → 10 s`, `30 pts`): `6 × 30 = 180 puntos`.
  - `6` ejercicios bilaterales pendientes (`2 × 10 s → 20 s`): `6 × 60 = 360 puntos`.
  - **Total base restante:** **`540 puntos`** → margen de reserva: **`130 puntos`** (`670 - 540`).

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
| 02 | `dns-leopard-crawl` | Bilateral cerrado (`16,0 s`) | ✅ Integrado (`2/15`) | Gate 0A `4c8bd19c…` + 0B `063cd875…` (`0 pts`). Avance v4 `49bc323b…` (`f0–f238`) + Retroceso v1 `e027b623…` (`f0–f143`, Opción A sin reajuste de manos) unidos por `hard_cut` (`PSNR 42,01 dB / SSIM 0,9753`); en `public/videos/pilot/dns-leopard-crawl.{mp4,webm,webp}` (`721,5 KB` MP4 · `448,3 KB` WebM · `16,6 KB` WebP, cues `[0.3, 0.6, 2.8, 3.8, 12.7, 14.8]`) y copia espejo `exercises/02-dns-leopard-crawl/dns-leopard-crawl-final.mp4` |
| 03 | `dns-quadruped-rocking` | Simétrico cerrado (`9,9 s`) | ✅ Integrado (`3/15`) | Gate 0B `2076dde4…` (`0 pts`). Ida atrás `6e7bb3eb…` (`f0–f118`) + Vuelta delante `63e9f4a8…` (`f0–f118`) unidas por doble `hard_cut` (`A→B` `42,19 dB / 0,9778`, bucle `B→A` `42,24 dB / 0,9780`); en `public/videos/pilot/dns-quadruped-rocking.{mp4,webm,webp}` (`346,6 KB` MP4 · `194,2 KB` WebM · `16,7 KB` WebP, cues `[0.3, 2.2, 3.8, 4.9, 7.6, 9.0]`) y copia espejo `exercises/03-dns-quadruped-rocking/dns-quadruped-rocking-final.mp4` |
| 04 | `dns-naked-turkish-getup` | Bilateral `2 × 10 s → 20 s` | 📝 Gate 0A + 0B listos (`0 pts`) | `start-frame.jpg` actual demasiado cerrado (tumbado, el puño ya roza la parte superior y cortaría al ponerse de pie). Preparado `gate0a-0b-keyframes.md` (reencuadre amplio con techo libre + `peak-standing.jpg`, `0 pts`) antes de Clip 1 Subida (`10 s`, `-30 pts`) |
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
