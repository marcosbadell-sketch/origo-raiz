# 28 — Cuelgue en Péndulo (Primate) (`primal-pendulum-hang`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Overhead Bar Passive-to-Active Straight-Arm Pendulum Hang with Controlled Pelvic Spiral*
- **Plano de cámara:** `three_quarter` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `8,0 s` (`192` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Barra de dominadas + Esterilla / Suelo técnico (`pullup_bar`, `training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — Reutilizado de `#15` (`studio-pullup-bar-mat.jpg`, 2K con 28 % techo libre)
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `28-primal-pendulum-hang_t1_api.mp4 (`PSNR 38,3 dB`, `Δ luma <= 0,7`, oscilación lateral y rotación pélvica limpia)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/primal-pendulum-hang.mp4` (`209,2 KB`, espejo `primal-pendulum-hang-final.mp4`)
  - `.webm` (`133,8 KB`) · `.webp` (`10,1 KB`) · `step_cue_times_sec: [0.2, 1.0, 1.8, 2.7, 3.5, 6.8]` (`estimated_size_kb: 220`)
