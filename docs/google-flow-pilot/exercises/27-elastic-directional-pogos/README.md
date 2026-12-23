# 27 — Saltos Pogo Direccionales (`elastic-directional-pogos`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Two-Footed Simultaneous Ankle-Spring Directional Cross Pogo Hops on Balls of Feet*
- **Plano de cámara:** `three_quarter` (estudio oscuro ORIGO uniforme)
- **Duración final integrada:** `6,42 s` (`154` frames a `24 fps`, toma única continua sin cortes)
- **Equipamiento visible:** Esterilla / Suelo técnico (`training_mat`)
- **Keyframe 2K:** `start-frame.jpg` — Reutilizado de `#13` (`studio-mat-three-quarter.jpg`, 2K con 30 % techo libre)
- **Clip raw (`gemini-omni-1.2-flash`, `720p`, `first_frame` único):** `27-elastic-directional-pogos_t2_api.mp4 (`Δ luma <= 1,57`, recorte limpio `6,42 s`, rebotes simultáneos en cruz sin apoyar talones)`
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/elastic-directional-pogos.mp4` (`213,9 KB`, espejo `elastic-directional-pogos-final.mp4`)
  - `.webm` (`155,2 KB`) · `.webp` (`10,3 KB`) · `step_cue_times_sec: [0.2, 1.2, 2.0, 3.5, 4.5, 5.8]` (`estimated_size_kb: 225`)
