# 10 — Transición Cangrejo a Pantera (`primal-crab-to-panther`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Animal Flow Bilateral Crab Reach → Crisp Athletic Under-Switch → 2 Forward Contralateral Panther Steps Across Tatami → Reverse Under-Switch → Opposite Crab Reach → Clean Low Crab Finish*
- **Plano de cámara:** `lateral` (pista horizontal completa izquierda→derecha sobre tatami ancho, fondo oscuro unificado al estudio ORIGO)
- **Duración final integrada:** `15,96 s` (`383` frames a `24 fps`, `5` tramos atómicos `3s+3s+4s+4s+3s` sin crossfade fantasma al cierre)
- **Equipamiento visible:** Esterilla / Suelo técnico
- **Keyframes 2K (`Nano Banana 2.1`, v3):** `start-frame.jpg` (Cangrejo Bajo tercio izq. con 65 % pista libre derecha), `crab-reach-left.jpg`, `panther-left.jpg` (rodillas flotando a ~3 cm), `panther-right.jpg` (+38 % avance real tras 2 pasos adelante), `crab-reach-right.jpg` y `low-crab-right.jpg` (generado sin volteo de fondo para conservar iluminación idéntica)
- **Clips raw (`gemini-omni-1.2-flash`, `720p`, `3–4 s`):** `10v2_clip1..4_api.mp4` + `10v3_clip5_api.mp4` (`1→2` `hard_cut` `42,09 dB`, `2→3` `hard_cut` `41,37 dB`, avance real en Pantera `+22,2 %` con `42,43 dB` lock, `3→4` y `4→5` micro-xfade `0,12 s`, cierre limpio en Cangrejo Bajo sin doble cuerpo y curva de sombras unificada al resto del estudio)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/primal-crab-to-panther.mp4` (`827,4 KB`, espejo `primal-crab-to-panther-final.mp4`)
  - `.webm` (`552,2 KB`) · `.webp` (`14,7 KB`) · `step_cue_times_sec: [0.3, 2.6, 4.3, 5.8, 7.7, 12.8]` (`estimated_size_kb: 843`)
