# 12 — Sentadilla Cosaca Fluida (`mob-cossack-squat-flow`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Continuous Fixed-Wide-Stance (2× Shoulders) Alternating Cossack Squat Flow with Flat Grounded Heels and Zero Foot Sliding*
- **Plano de cámara:** `frontal` (centrado sobre `studio-mat-frontal.jpg` con fondo oscuro uniforme `Δ luma <= 1,0`)
- **Duración final integrada:** `7,46 s` (`179` frames a `24 fps`, **toma única continua sin cortes** alternando 3 lados fluidos `Der ↔ Izq ↔ Der` y retorno erguido)
- **Equipamiento visible:** Esterilla / Suelo técnico (sin apoyos externos, `required_equipment: ['none']`)
- **Keyframe 2K (`Nano Banana 2.1`, v3):** `start-frame.jpg` (*straddle* real `2×` ancho de hombros sobre `studio-mat-frontal.jpg`, ambos talones anclados en el mismo punto durante toda la toma)
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `8 s` continuo `first_frame` único):** `12v3_take1_api.mp4` (pies fijos sin patinar ni recogerse, talón cargado 100 % plano, punta extendida lateral al techo, variación de luminancia de fondo `TL 0,0 / TR 1,0 / BL 0,7 / BR 1,0`)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/mob-cossack-squat-flow.mp4` (`284,7 KB`, espejo `mob-cossack-squat-flow-final.mp4`)
  - `.webm` (`192,7 KB`) · `.webp` (`13,0 KB`) · `step_cue_times_sec: [1.0, 1.5, 1.8, 2.1, 2.8, 3.8]` (`estimated_size_kb: 298`)
