# 05 — Cambio de Base 90/90 en Suelo (`dns-shin-box-flow`)

- **Plano de cámara:** `frontal`
- **Duración integrada:** `22,83 s` (`548` frames a `24 fps`, bucle bilateral cerrado Lado B + Lado A con elevación de cadera sobre rodillas en ambos lados; la app gestiona las pausas de `3 s` en Fase 1)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho 2K)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-frontal.jpg`
- **4 keyframes 2K (`0 puntos`, `Nano Banana 3`, anatomía de pies/manos verificada al 400 %, cámara bloqueada `46,23–55,20 dB`):**
  - `start-frame.jpg` (`Gate 0A v2`, `8701c77b…`, Sentado 90/90 Lado A con techo libre y pie izq. corregido)
  - `mid-pivot-center.jpg` (`Gate 0D`, `f0bcff05…`, Paso intermedio simétrico sobre ambos talones)
  - `kneeling-ext-sideB.jpg` (`Gate 0B v2`, `c8ef16fe…`, Elevación de cadera Lado B)
  - `kneeling-ext-sideA.jpg` (`Gate 0C v2`, `f7a8c3cc…`, Elevación de cadera Lado A)
- **Clips ensamblados (`5/5 hard_cut`, `SSIM 0,9741–1,000` / `PSNR 40,06–42,13 dB`):**
  1. `raw/clip1_sideA_to_center.mp4` (`2a3983c8…`, `f0–f118`)
  2. `raw/clip2_center_to_sideB.mp4` (`a45058f8…`, `f0–f95`)
  3. `raw/clip3_sideB_to_center_rev.mp4` (`a45058f8…` invertido `f94→f0`, `0 pts`, sustituye Clip 3 v1 descartado `75a7320f…`)
  4. `raw/clip4_center_to_sideA.mp4` (`0ec93646…`, `f0–f118`)
  5. `raw/clip5_sideA_to_start.mp4` (`a3b51acc…`, `f0–f118`, bucle cerrado con Clip 1)
- **Copia espejo de trazabilidad:** `dns-shin-box-flow-final.mp4` (`924,3 KB`, SHA256 idéntico al activo PWA)
- **Salida comprimida final:** `origo-app/public/videos/pilot/dns-shin-box-flow.{mp4,webm,webp}` (`924,3 KB` MP4 `CRF 24` `960×540` sin audio · `585,4 KB` WebM · `15,2 KB` WebP · `step_cue_times_sec: [0.3, 1.5, 4.2, 6.2, 8.5, 11.2]`)

## Control Biomecánico Obligatorio (Gate 2A — ✅ Aprobado)
Talones anclados girando sin arrastrar el cuerpo, paso intermedio simétrico por el centro sin apoyar manos, columna larga y extensión limpia de cadera arriba en ambos lados (B y A) sin arquear lumbar ni morphing en dedos/pies.
