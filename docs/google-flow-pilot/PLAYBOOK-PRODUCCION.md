# Playbook Operativo de Producción de Vídeos — ORIGO (RAÍZ) v1.1

> **Separación estricta de Fuente Única de Verdad (SSOT) — Escalable a `113+` ejercicios:**
> - **Reglas técnicas agnósticas al ejercicio, umbrales cuantitativos, vocabulario único de lateralidad, acoplamiento diagonal, Biblia 360°, regla general bilateral (`2 × 10 s → 20 s`), Plantilla Universal Gate 0 y especificación FFmpeg/PWA:** viven únicamente en [`.agents/skills/origo-exercise-video-production/SKILL.md`](../../.agents/skills/origo-exercise-video-production/SKILL.md) y [`references/standards.json`](../../.agents/skills/origo-exercise-video-production/references/standards.json) (verificados con `scripts/audit_clip.py check-sync`).
> - **Este documento (`PLAYBOOK-PRODUCCION.md`):** registra exclusivamente el **estado vivo del lote piloto actual (`15` primeros ejercicios del catálogo `113+`)**, el **libro de créditos verificado** y el **registro de clips e incidencias** (sin redefinir umbrales técnicos).

---

## 1. Estado General y Libro de Créditos (18/12/2026)

- **Rama activa:** `feat/v1.1-video-pilot` (Fase 1 `113/113` guías + `training_mat` + reproductor 2 Fases + caché offline Workbox cerrados y en verde).
- **Proyecto Google Flow:** `ORIGO RAIZ - Piloto v1.1` → `https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a` (Plan Pro, renovación día 21 a las 14:15).
- **Saldo de créditos verificado actual:** **`1.020 puntos de Google Flow`** (verificado el 21/12/2026 tras `#06` Clip B de 2 `05e7f336…`, `-15 pts`; próxima renovación el `21/01/2027` a las `14:15`).
  - Tras cerrar `#01 dns-hard-rolling` (v3b tatami ancho): `890 puntos`.
  - Tras `#02 dns-leopard-crawl` intento v1 (`e708010a-ab6d-4d0c-875e-fc43cb74624a`, `10 s`, `-30 puntos`, **rechazado en auditoría `4 fps`** por desplazamiento estático `5,29 %` pico / `4,6 %` en `t = 5 s`): `860 puntos`.
  - Saldo verificado antes de `#02` Clip 1 v2: `800 puntos` → tras generar **`#02` Clip 1 v2 (`66e8eaa6-ceeb-4003-a598-d644533702d9`, `10 s`, `-30 puntos`)**: `770 puntos` (auditado en `audit_clip.py`: cámara estable `46,19 dB`, desplazamiento pico `7,25 %` en `t = 6,0 s` → `FAIL_STATIC`, motivo: con `Fin = vacío`, `Omni 1.2 Flash` avanza ~25–30 cm y vuelve hacia el centro).
  - Conciliación 18/12/2026 tras Gate 0A (`4c8bd19c-47f3-4f89-aecf-4f4aede9b0ef`, `0 puntos`) y Gate 0B (`063cd875-db8b-48af-88ed-7e5a362be50a`, `0 puntos`): `820 puntos`.
  - Tras generar **`#02` Clip 1 v3 (`5d360da3-6525-4a42-a1a4-f58ae68c3ae8`, `10 s`, `-30 puntos`, `Inicio = 4c8bd19c…`, `Fin = 063cd875…`)**: `790 puntos` (cámara bloqueada `44,13 dB`, avance completo `24,51 %`, descartado por patrón ipsilateral/secuencial).
  - Tras generar **`#02` Clip 1 v4 (`49bc323b-11b3-458a-93eb-da3fb3308522`, `10 s`, `-30 puntos`, `Inicio = 4c8bd19c…`, `Fin = 063cd875…`)**: `760 puntos` (cámara bloqueada `44,82 dB`, avance estrictamente monótono `24,57 %` luma con signo = `+34,78 %` torso real, cero patinazo/morphing, secuencia contralateral diagonal real en 4 tiempos `~0,25 s` de desfase natural; **✅ aprobado Gate 2A**).
  - Tras generar **`#02` Clip 2 v1 (`e027b623-96fe-4e36-b249-15375f799307`, `10 s`, `-30 puntos`, `Inicio = 063cd875…`, `Fin = 4c8bd19c…`)**: `730 puntos` (cámara bloqueada `42,97 dB`, retroceso completo `-24,99 %` en `t = 6,0 s`, empalme `f239→f0` con Clip 1 v4 `PSNR 42,01 dB / SSIM 0,9753` → `hard_cut`; **✅ aprobado Gate 2A Opción A** recortado en `f144` → máster integrado `16,0 s`, `721,5 KB` MP4).
  - Tras generar **`#03` v1 (`7e826711-2c96-4dc9-8269-8e0c7d60f549`, `10 s`, `-30 puntos`, `Inicio = Fin = Man in tabletop yoga pose`)**: `700 puntos` (descartado por escaso ROM).
  - Tras generar **`#03` Gate 0B (`2076dde4-b96d-469f-b56c-56a2b8254629`, `peak-rock-back.jpg`, `0 puntos`)** y **`#03` Clip A v2 (`6e7bb3eb-ac89-47c5-b541-58e8b5f3fbde`, `5 s`, `-15 puntos`, `Inicio = mesa neutra`, `Fin = 2076dde4…`)**: `685 puntos` (**✅ aprobado Gate 2A**).
  - Tras generar **`#03` Clip B v2 (`63e9f4a8-43ad-4fed-aac0-c36c68f92f65`, `5 s`, `-15 puntos`, `Inicio = 2076dde4…`, `Fin = mesa neutra`)**: `670 puntos` (**✅ aprobado Gate 2A**, máster integrado `9,9 s`, `346,6 KB` MP4).
  - Tras **`#04` Gate 0A (`13ff8be3-8bc2-4f2b-ac6a-360a6505f940`, `0 pts`)**, **Gate 0B (`9714f63f-47aa-47b0-8e06-01c00d2556c6`, `0 pts`)** y **Clip 1 v1 (`ec97c9b9-6fdc-43ed-b393-c04a98e8e8cd`, `10 s`, `-30 puntos`)**: `640 puntos` (**rechazado en auditoría `4 fps`**: salto espejo 180° en `t = 2,25–2,50 s` al confundir mano izquierda de apoyo con lado izquierdo de pantalla, y cambio de brazo en el aire en `t = 6,50–6,75 s`).
  - Tras **`#04` Gate 0C (`7d0c25ab-7bfc-407f-b334-dfe41164e930`, `mid-bridge.jpg`, `0 pts`, `46,73 dB`)** y **`#04` Subida A de 4 v2 (`4b39dea6-c5c9-4c1d-9e34-e2bbe17bd8d1`, `5 s`, `-15 puntos`, `Inicio = 13ff8be3…`, `Fin = 7d0c25ab…`)**: `625 puntos` (cámara bloqueada `47,23 dB`, rolido al codo → mano alta → puente alto limpio; **✅ aprobado Gate 2A**).
  - Tras **`#04` Subida B de 4 v2 (`b15202f7-1800-4459-86ed-937a2d831ebb`, `5 s`, `-15 puntos`, `Inicio = 7d0c25ab…`, `Fin = 9714f63f…`, intento previo con aviso antispam reembolsado)**: `610 puntos` (descartado: pie delantero derecho se repliega en `1,75–2,50 s`).
  - Tras **`#04` Subida B de 4 v3 (`b0f0918b-3c41-427b-8bea-00b2eaa5d190`, `5 s`, `-15 puntos`, `Inicio = 7d0c25ab…`, `Fin = 9714f63f…`)**: **`595 puntos`** (empalme `A→B` `SSIM 0,9794 / PSNR 40,98 dB`, `41,99 dB` enmascarado; **descartado**: vuelve a caer a doble rodilla en `2,00–2,50 s` y adelanta la pierna izquierda equivocada bajo el brazo derecho en `2,75–3,25 s`. Causa raíz: `peak-standing.jpg` mira casi de frente a cámara y fuerza un giro frontal en mitad del caballero).
  - Tras **`#04` Gate 0D (`092d3847-3ca3-4487-9921-f66aaa870665`, `half-kneeling.jpg`, `0 pts`, `40,73 dB` sin máscara / `45,49 dB` enmascarado)** y **`#04` Gate 0E (`25877a02-c657-4a87-9ce8-82c063e6be83`, `peak-standing-left.jpg`, `0 pts`, `29,93 dB` sin máscara por puño / `46,17 dB` enmascarado)**: `595 puntos` (`0` créditos consumidos; los 4 keyframes de `#04` están completos y clavados).
  - Tras **`#04` Subida B1 de 6 (`575ed19d-2831-45ff-96bf-bccba5b2efb9`, `5 s`, `-15 puntos`, `Inicio = 7d0c25ab…`, `Fin = 092d3847…`)**: `580 puntos` (empalme `A→B1` `SSIM 0,9774 / PSNR 40,10 dB` → `hard_cut`; `41,08 dB` enmascarado; **✅ aprobado Gate 2A**).
  - Tras **`#04` Subida B2 de 6 (`986b32de-5977-43dc-8ecc-ea411acdf5a0`, `5 s`, `-15 puntos`, `Inicio = 092d3847…`, `Fin = 25877a02…`)**: `615 puntos` (conciliado `+50 pts` respecto a `565`; empalme `B1→B2` `SSIM 0,9768 / PSNR 40,80 dB` → `hard_cut`; `41,31 dB` enmascarado; **✅ aprobado Gate 2A**).
  - Tras **`#04` Bajada A1 de 6 (`e81e0c57-083d-4b19-b873-6edb0c6dc136`, `5 s`, `-15 puntos`, `Inicio = 25877a02…`, `Fin = 092d3847…`)**: `600 puntos` (empalme `B2→A1` `SSIM 0,9783 / PSNR 41,68 dB` → `hard_cut`; `41,08 dB` enmascarado; **✅ aprobado Gate 2A**).
  - Tras **`#04` Bajada A2 de 6 (`ac871968-88df-4dbe-9d84-91345f096f1b`, `5 s`, `-15 puntos`, `Inicio = 092d3847…`, `Fin = 7d0c25ab…`)**: `585 puntos` (empalme `A1→A2` `SSIM 0,9775 / PSNR 41,30 dB` → `hard_cut`; `41,12 dB` enmascarado; **✅ aprobado Gate 2A**).
  - Tras **`#04` Bajada B de 6 (`a54b0261-3eb0-4951-9cb8-59d064086e59`, `5 s`, `-15 puntos`, `Inicio = 7d0c25ab…`, `Fin = 13ff8be3…`)**: `570 puntos` (empalme `A2→B` `SSIM 0,9786 / PSNR 41,35 dB` y bucle `B→Subida A` `SSIM 0,9814 / PSNR 41,86 dB` → `hard_cut`; `camera_lock_ok: true` `46,13–49,78 dB`; descenso puente → mano → codo → supino limpio; **✅ integrado `4/15` en `839625b`**, `29,75 s`, `941,6 KB` MP4).
  - Tras completar los **4 keyframes de `#05` (`0 pts`)**: **Gate 0A v2** (`8701c77b…`, `start-frame.jpg`), **Gate 0B v2** (`c8ef16fe…`, `kneeling-ext-sideB.jpg`, `46,23 dB`), **Gate 0D** (`f0bcff05…`, `mid-pivot-center.jpg`, `46,90 dB` / `54,90 dB`) y **Gate 0C v2** (`f7a8c3cc-5637-49ce-8a4e-c95a755381d0`, `kneeling-ext-sideA.jpg`, `46,88 dB` vs `start` / `55,20 dB` vs `mid-pivot`, 400 % pies OK): `615 puntos`.
  - Tras **`#05` Clip 1 de 5 (`2a3983c8-bfea-48c8-8d77-2fb98c660406`, `5 s`, `-15 puntos`, `Inicio = 8701c77b…`, `Fin = f0bcff05…`)**: `600 puntos` (cámara bloqueada `48,29–50,64 dB`, apertura progresiva rodilla izq. → pivote limpio sobre talones → simetría central; **✅ aprobado Gate 2A**).
  - Tras **`#05` Clip 2 de 5 (`a45058f8-00ec-4b9e-8756-6de644643313`, `5 s`, `-15 puntos`, `Inicio = f0bcff05…`, `Fin = c8ef16fe…`)**: `585 puntos` (cámara bloqueada `47,78–51,60 dB`, empalme `1→2` `SSIM 0,9744 / PSNR 41,01 dB` → `hard_cut`; **✅ aprobado Gate 2A**).
  - Tras **`#05` Clip 3 de 5 v1 (`75a7320f-4cc1-43cd-8bd5-38a9ea24dfa6`, `5 s`, `-15 puntos`, `Inicio = c8ef16fe…`, `Fin = f0bcff05…`)**: `570 puntos` (**❌ rechazado en auditoría `4 fps`** por morphing/cruce de piernas en `t = 2,25–2,75 s`; resuelto con **Clip 3 rev** a partir de Clip 2 invertido a `0 pts`, `SSIM 1,000` en el pico B, **✅ aprobado por usuario Opción 1**).
  - Tras **`#05` Clip 4 de 5 (`0ec93646-8c46-4ad7-be6c-e0c64bbba93c`, `5 s`, `-15 puntos`, `Inicio = f0bcff05…`, `Fin = f7a8c3cc…`)**: `555 puntos` (cámara bloqueada `46,21–52,44 dB`, empalme `3 rev→4` `SSIM 0,9747 / PSNR 42,13 dB` → `hard_cut`; **✅ aprobado Gate 2A**).
  - Tras **`#05` Clip 5 de 5 (`a3b51acc-1e84-4222-83f4-c92d39c8b898`, `5 s`, `-15 puntos`, `Inicio = f7a8c3cc…`, `Fin = 8701c77b…`)**: `540 puntos` (cámara bloqueada `47,19–52,14 dB`, empalmes `4→5` `SSIM 0,9741 / PSNR 41,34 dB` y bucle cerrado `5→1` `SSIM 0,9750 / PSNR 40,06 dB` → **5/5 `hard_cut`**; **✅ aprobado Gate 2A e integrado `5/15` en `7376298`**, `22,83 s`, `924,3 KB` MP4 `CRF 24` · `585,4 KB` WebM · `15,2 KB` WebP).
  - Renovación mensual Plan Pro (21/12/2026) + **`#06` Gate 0B (`c82eb538-15e3-4771-8b1d-04f4d2379a9d`, `peak-high-plank.jpg`, `0 pts`, `45,08 dB` enmascarado, 400 % manos y pies OK)**: `1.050 puntos`.
  - Tras **`#06` Clip A de 2 (`300544cb-62d9-4dba-b9c0-d81c2ae258a2`, `5 s`, `-15 puntos`, `Inicio = start-frame`, `Fin = c82eb538…`)**: `1.035 puntos` (cámara bloqueada `41,91 dB` enmascarado; **✅ aprobado Gate 2A**).
  - Tras **`#06` Clip B de 2 (`05e7f336-95ef-4a8a-9ec8-445a4a1116fc`, `5 s`, `-15 puntos`, `Inicio = c82eb538…`, `Fin = start-frame`)**: **`1.020 puntos`** (cámara bloqueada `42,01 dB` enmascarado, doble `hard_cut`: `A→B` `SSIM 0,9790 / PSNR 42,74 dB` y bucle `B→A` `SSIM 0,9768 / PSNR 40,92 dB`; **✅ aprobado Gate 2A e integrado `6/15`**, `9,92 s`, `381,9 KB` MP4 `CRF 24` · `232,5 KB` WebM · `12,2 KB` WebP).
- **Presupuesto estimado restante (`#05`–`#15`):**
  - `6` ejercicios simétricos (`2 × 5 s → 10 s`, `30 pts`): `6 × 30 = 180 puntos`.
  - `5` ejercicios bilaterales pendientes (`2 × 10 s` o `4 × 5 s → 20 s`, `60 pts`): `5 × 60 = 300 puntos`.
  - **Total base restante (`#07`–`#15`):** **`390 puntos`** → margen de reserva: **`630 puntos`** (`1.020 - 390`; próxima renovación `21/01/2027` a las `14:15`).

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
| 04 | `dns-naked-turkish-getup` | Bilateral cerrado (`29,75 s`, `6 × 5 s`) | ✅ Integrado (`4/15`) | 4 keyframes (`0 pts`): `13ff8be3…`, `7d0c25ab…`, `092d3847…`, `25877a02…`. 6 clips (`4b39dea6…`, `575ed19d…`, `986b32de…`, `e81e0c57…`, `ac871968…`, `a54b0261…`, `f0–f118` c/u) unidos por **6/6 `hard_cut`** (`SSIM 0,9768–0,9814 / PSNR 40,10–41,86 dB`); en `public/videos/pilot/dns-naked-turkish-getup.{mp4,webm,webp}` (`941,6 KB` MP4 · `679,9 KB` WebM · `13,5 KB` WebP, cues `[1.5, 2.8, 4.4, 6.5, 14.0, 18.5, 29.3]`) y copia espejo `exercises/04-dns-naked-turkish-getup/dns-naked-turkish-getup-final.mp4` |
| 05 | `dns-shin-box-flow` | Bilateral cerrado Opción B (`22,83 s`, `5` tramos) | ✅ Integrado (`5/15`) | 4 keyframes (`0 pts`): `8701c77b…`, `f0bcff05…`, `c8ef16fe…`, `f7a8c3cc…`. 5 tramos (`2a3983c8…`, `a45058f8…` `f0–f95`, reverse `f94→f0`, `0ec93646…`, `a3b51acc…`) unidos por **5/5 `hard_cut`** (`SSIM 0,9741–1,000 / PSNR 40,06–42,13 dB`); en `public/videos/pilot/dns-shin-box-flow.{mp4,webm,webp}` (`924,3 KB` MP4 · `585,4 KB` WebM · `15,2 KB` WebP, cues `[0.3, 1.5, 4.2, 6.2, 8.5, 11.2]`) y copia espejo `exercises/05-dns-shin-box-flow/dns-shin-box-flow-final.mp4` |
| 06 | `contrology-standing-rolldown` | Simétrico cerrado (`9,92 s`, `2 × 5 s`) | ✅ Integrado (`6/15`) | `start-frame.jpg` + Gate 0B `c82eb538…` (`0 pts`). Clip A `300544cb…` + Clip B `05e7f336…` (`f0–f118` c/u) unidos por doble `hard_cut` (`A→B` `0,9790 / 42,74 dB`, bucle `B→A` `0,9768 / 40,92 dB`); en `public/videos/pilot/contrology-standing-rolldown.{mp4,webm,webp}` (`381,9 KB` MP4 · `232,5 KB` WebM · `12,2 KB` WebP, cues `[0.3, 1.7, 3.2, 4.8, 6.7, 8.5]`) y copia espejo `exercises/06-contrology-standing-rolldown/contrology-standing-rolldown-final.mp4` |
| 07 | `contrology-shoulder-bridge` | Bilateral `3 × 5 s → ~14,9 s` | 📝 `Gate 0A` APTO · pendiente OK `Gate 0B` (`0 pts`) | `start-frame.jpg` 2K perfil 90° supino en Flow. Pendiente OK **Gate 0B** (`bridge-ext-near.jpg`, puente + pierna cercana extendida, `0 pts`) y **Gate 0C** (`bridge-ext-far.jpg`, `0 pts`) |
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
