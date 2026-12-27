# 08 — Vuelo del Cisne en Cadena Posterior (`contrology-swan-dive`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Pilates Swan Prep — Prone Thoracic Extension with Palms Grounded and Soft Elbows* (el `exercise_id` interno `contrology-swan-dive` se conserva inmutable por compatibilidad de esquema).
- **Plano de cámara:** `lateral` (perfil 90° mirando a la derecha sobre tatami ancho)
- **Duración final integrada:** `9,92 s` (`238` frames a `24 fps`, bucle infinito simétrico `2 × 5 s`, doble `hard_cut`)
- **Equipamiento visible:** Esterilla / Suelo técnico
- **Keyframes 2K (`Gate 0A/0B`):**
  - `start-frame.jpg` (`Gate 0A` APTO — prono neutro con piernas activas, empeines planos, pubis y palmas apoyadas)
  - `peak-swan-extension.jpg` (`Gate 0B`, Nano Banana 3 UUID `61a112a4-9935-45ca-b385-65cf5bf13fbf`, `border_psnr_db = 46,84 dB`, 400 % manos/pies/cuello OK)
- **Clips raw (`Omni 1.2 Flash`, `720p`, `5 s`):**
  - Clip A (Subida): `raw/08_clipA_e4646ec2.mp4` (`min_border_psnr_db = 48,17 dB`, 20/20 frames 4 fps limpios)
  - Clip B (Bajada): `raw/08_clipB_api.mp4` (vía Gemini API `gemini-omni-1.2-flash`, `min_border_psnr_db = 46,76 dB`, 20/20 frames 4 fps limpios)
- **Empalmes (`hard_cut` invisible):**
  - `A → B` (`f119 → f0`): `SSIM = 0,9769`, `PSNR = 42,52 dB`
  - Bucle `B → A` (`f119 → f0`): `SSIM = 0,9788`, `PSNR = 43,60 dB`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/contrology-swan-dive.mp4` (`269,4 KB`, espejo `contrology-swan-dive-final.mp4`)
  - `origo-app/public/videos/pilot/contrology-swan-dive.webm` (`109,5 KB`)
  - `origo-app/public/videos/pilot/contrology-swan-dive.webp` (`13,9 KB`)
  - `step_cue_times_sec`: `[0.3, 1.2, 2.5, 5.7, 7.3, 9.0]` (`estimated_size_kb: 284`)

## Control Biomecánico Obligatorio (Gate 2A)
Extensión torácica larga y controlada con pubis anclado, codos suavemente flexionados cerca de las costillas, escápulas bajas lejos de las orejas y mirada al borde delantero del tatami (sin doblar la cabeza hacia atrás ni pinzar la zona lumbar).
