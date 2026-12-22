# 10 — Transición Cangrejo a Pantera (`primal-crab-to-panther`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Animal Flow Bilateral Crab Reach → Crisp Athletic Under-Switch → 2 Forward Contralateral Panther Steps Across Tatami → Reverse Under-Switch → Opposite Crab Reach*
- **Plano de cámara:** `lateral` (pista horizontal completa izquierda→derecha sobre tatami ancho)
- **Duración final integrada:** `15,71 s` (`377` frames a `24 fps`, `5` tramos atómicos `3s+3s+4s+4s+3s` recortados y cierre limpio en Cangrejo Bajo)
- **Equipamiento visible:** Esterilla / Suelo técnico
- **Keyframes 2K (`Nano Banana 2.1`, v2 reconstruida):** `start-frame.jpg` (Cangrejo Bajo tercio izq. con 65 % pista libre derecha), `crab-reach-left.jpg`, `panther-left.jpg` (rodillas flotando a ~3 cm), `panther-right.jpg` (+38 % avance real tras 2 pasos adelante), `crab-reach-right.jpg` y `low-crab-right.jpg` (cierre simétrico en reposo)
- **Clips raw (`gemini-omni-1.2-flash`, `720p`, `3–4 s`):** `10v2_clip1_api.mp4`..`10v2_clip5_api.mp4` (`1→2` `hard_cut` `42,09 dB`, `2→3` `hard_cut` `41,37 dB`, avance real en Pantera `+22,2 %` con `42,43 dB` lock, `3→4` y `4→5` micro-xfade `0,12 s`, disolución limpia `0,40 s` Cangrejo Bajo derecha→izquierda para bucle infinito)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/primal-crab-to-panther.mp4` (`764,0 KB`, espejo `primal-crab-to-panther-final.mp4`)
  - `.webm` (`502,9 KB`) · `.webp` (`13,3 KB`) · `step_cue_times_sec: [0.1, 2.2, 3.9, 5.4, 7.3, 12.4]` (`estimated_size_kb: 778`)
