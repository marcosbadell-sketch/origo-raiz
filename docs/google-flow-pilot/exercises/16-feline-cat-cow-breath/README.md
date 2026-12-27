# 16 — Respiración Gato-Vaca (`feline-cat-cow-breath`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Continuous Segmental Quadruped Cat-Cow Spinal Articulation (Extension & Flexion Breath Cycle)*
- **Plano de cámara:** `lateral` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `8,0 s` (`192` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Esterilla / Suelo técnico (`training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — Reutilizado de `#03` (`studio-mat-lateral-90.jpg`, 2K)
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `16-feline-cat-cow-breath_t1_api.mp4 (`PSNR 45,2 dB`, `Δ luma <= 1,3`)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/feline-cat-cow-breath.mp4` (`273,4 KB`, espejo `feline-cat-cow-breath-final.mp4`)
  - `.webm` (`166,3 KB`) · `.webp` (`16,3 KB`) · `step_cue_times_sec: [0.2, 1.1, 1.7, 3.1, 3.9]` (`estimated_size_kb: 290`)
