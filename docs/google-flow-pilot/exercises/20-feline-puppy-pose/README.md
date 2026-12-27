# 20 — Estiramiento del Cachorro (Extensión Dorsal) (`feline-puppy-pose`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Extended Puppy Pose Thoracic Spine & Shoulder Opening with Hips Stacked Over Knees*
- **Plano de cámara:** `lateral` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `8,0 s` (`192` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Esterilla / Suelo técnico (`training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — 2K `Nano Banana 2.1` sobre `studio-mat-lateral-90.jpg`
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `20-feline-puppy-pose_t1_api.mp4 (`PSNR 45,0 dB`, `Δ luma <= 1,0`, caderas sobre rodillas)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/feline-puppy-pose.mp4` (`255,8 KB`, espejo `feline-puppy-pose-final.mp4`)
  - `.webm` (`154,1 KB`) · `.webp` (`12,5 KB`) · `step_cue_times_sec: [1.6, 2.6, 3.9, 4.9, 6.6]` (`estimated_size_kb: 269`)
