# 03 — Balanceo en Cuadrupedia (`dns-quadruped-rocking`)

- **Arquetipo de dirección:** `Arquetipo C — Articulación Espinal y Cuadrupedia` (`lateral`, perfil puro 90° mirando a la derecha)
- **Arquitectura de vídeo:** **Simétrico `1 × 10 s`** (`Omni 1.2 Flash`, `16:9`, `720p`, `x1`, `30 puntos`; la app gestiona las pausas de 3 s en Fase 1)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho; `Gate 0A` APTO con amplio margen delante y detrás, sin reedición)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **Estado:** ✅ **Integrado en la app (`3/15`, 18/12/2026)** — `2 × 5 s → 9,9 s` (`238` frames, `960×540`, `24 fps`, sin audio, bucle infinito con doble `hard_cut`).
- **Fotogramas clave:** `start-frame.jpg` (mesa neutra, `Gate 0A` APTO) + `peak-rock-back.jpg` (`Gate 0B` `2076dde4…`, `0 pts`, `border_psnr_db = 45,44 dB`, palmas/rodillas/empeines pegados al píxel).
- **Prompts usados (SSOT `v2.4.0`, simétrico bilateral, sin distancias rígidas con `Fin` anclado):** `prompt.txt` (Clip A `Ida atrás 5 s`) y `prompt-clipB.txt` (Clip B `Vuelta delante 5 s`).
- **Clips raw en Google Flow (gitignored en `raw/`):**
  - `raw/dns-quadruped-rocking.mp4` *(v1 `7e826711…`, `10 s`, `-30 pts`, `Inicio == Fin`, descartado por escaso ROM)*.
  - **Clip A v2 (`6e7bb3eb-ac89-47c5-b541-58e8b5f3fbde`, `5 s`, `-15 pts`):** `raw/dns-quadruped-rocking-v2-clipA-back.mp4` (`f0–f118`, cámara `47,18 dB`, flexión profunda de cadera con columna neutra recta).
  - **Clip B v2 (`63e9f4a8-43ad-4fed-aac0-c36c68f92f65`, `5 s`, `-15 pts`):** `raw/dns-quadruped-rocking-v2-clipB-forward.mp4` (`f0–f118`, cámara `46,85 dB`, vuelta fluida sobre muñecas).
  - **Doble empalme `hard_cut`:** punto medio `A→B` `SSIM = 0,9778 / PSNR = 42,19 dB`; bucle `B→A` `SSIM = 0,9780 / PSNR = 42,24 dB`.
- **Salida comprimida final (`CRF 24`):** `origo-app/public/videos/pilot/dns-quadruped-rocking.mp4` (`346,6 KB`), `.webm` (`194,2 KB`), `.webp` (`16,7 KB`) y copia espejo `dns-quadruped-rocking-final.mp4` (`346,6 KB`).
- **Timestamps calibrados (`step_cue_times_sec`):** `[0.3, 2.2, 3.8, 4.9, 7.6, 9.0]` (`duration_sec: 9.9`, `estimated_size_kb: 364`).

## Control Biomecánico Obligatorio (Gate 2A)
La zona lumbar se mantiene neutra (sin encorvarse al ir atrás) y los codos permanecen extendidos sin colapsar hombros.
