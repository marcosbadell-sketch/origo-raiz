# 13 — Saltos Masái / Adumu (`elastic-adumu-jumps`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Masai Adumu Vertical Ankle-Spring Pogo Jumps (Straight Axis, Arms Relaxed at Sides, Silent Forefoot Landings)*
- **Plano de cámara:** `three_quarter` (`Gate 0A` reencuadrado con 30 % de techo libre sobre la cabeza)
- **Duración final integrada:** `9,92 s` (`238` frames a `24 fps`, `2 × 5 s` con doble `hard_cut`)
- **Equipamiento visible:** Esterilla / Suelo técnico
- **Keyframes 2K (`Nano Banana 2.1`):** `start-frame.jpg` (`Gate 0A` techo libre), `peak-airborne.jpg` (pico vertical en suspensión con brazos relajados)
- **Clips raw (`gemini-omni-1.2-flash`, `720p`, `5 s`):** `13_clipA_api.mp4` + `13_clipB_api.mp4` (6+ rebotes elásticos continuos en velocidad real, doble `hard_cut` `SSIM 0,9827 / 0,9852`, `PSNR 41,44 / 43,21 dB`)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/elastic-adumu-jumps.mp4` (`317,9 KB`, espejo `elastic-adumu-jumps-final.mp4`)
  - `.webm` (`197,7 KB`) · `.webp` (`10,7 KB`) · `step_cue_times_sec: [0.2, 0.8, 1.2, 2.0, 5.9]` (`estimated_size_kb: 329`)
