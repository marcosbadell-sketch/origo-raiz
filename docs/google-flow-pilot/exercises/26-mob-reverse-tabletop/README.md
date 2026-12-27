# 26 — Mesa Invertida Activa (`mob-reverse-tabletop`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Seated-to-Horizontal Full-Height Reverse Tabletop Bridge Extension*
- **Plano de cámara:** `lateral` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `8,0 s` (`192` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Esterilla / Suelo técnico (`training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — 2K `Nano Banana 2.1` sobre `studio-mat-lateral-90.jpg`
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `26-mob-reverse-tabletop_t2_api.mp4 (`Δ luma <= 1,48`, 2 aperturas completas a mesa horizontal alta)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/mob-reverse-tabletop.mp4` (`240,4 KB`, espejo `mob-reverse-tabletop-final.mp4`)
  - `.webm` (`140,7 KB`) · `.webp` (`11,3 KB`) · `step_cue_times_sec: [0.3, 1.5, 2.3, 3.0, 3.8, 5.8]` (`estimated_size_kb: 252`)
