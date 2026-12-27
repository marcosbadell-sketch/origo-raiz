# 24 — Escorpión en el Suelo (`mob-floor-scorpion`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Prone T-Arm Bilateral Alternating Single-Leg Floor Scorpion Spinal Twist*
- **Plano de cámara:** `three_quarter` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `8,0 s` (`192` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Esterilla / Suelo técnico (`training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — 2K `Nano Banana 2.1` sobre `studio-mat-three-quarter.jpg`
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `24-mob-floor-scorpion_t2_api.mp4 (`Δ luma <= 1,02`, pierna de base 100 % plana en ambos lados)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/mob-floor-scorpion.mp4` (`347,8 KB`, espejo `mob-floor-scorpion-final.mp4`)
  - `.webm` (`231,6 KB`) · `.webp` (`17,4 KB`) · `step_cue_times_sec: [0.2, 1.0, 1.7, 2.3, 3.5, 5.5]` (`estimated_size_kb: 366`)
