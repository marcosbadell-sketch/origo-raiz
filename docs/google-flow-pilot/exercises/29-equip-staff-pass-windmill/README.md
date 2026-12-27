# 29 — Pase y Molino con Palo (`equip-staff-pass-windmill`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Wide-Snatch-Grip Straight-Arm Wooden Staff Shoulder Pass-Through & Bilateral Two-Handed Front-Plane Windmill Spiral*
- **Plano de cámara:** `frontal` (estudio oscuro ORIGO amplio con techo libre completo para el palo, `Δ luma <= 1,81`)
- **Duración final integrada:** `16,96 s` (`407` frames a `24 fps`, 4 tramos anclados en Google Flow `Omni 1.2 Flash`: Pase atrás/adelante `f0–f98` + Molino Derecha `W1` + Barrido Izquierda `W2` + Retorno `W3`, `PSNR 33,89–38,28 dB`)
- **Equipamiento visible:** Palo de madera + Esterilla / Suelo técnico (`wooden_staff`, `training_mat`)
- **Keyframes 2K (`Nano Banana 3`, `0 pts`):** `start-frame.jpg` (`bb6d369a…`, agarre amplio *snatch* con brazos rectos en V invertida) + `29A` (`726bf6d1…`, diagonal derecha arriba) + `29B` (`5127074e…`, diagonal izquierda arriba), ambas manos cerradas en todo momento y pies 100 % fijos
- **Clips raw (`Omni 1.2 Flash`, `720p`):** `29_flow_t4.mp4` (`f610cfd4…`, pase completo por detrás de la espalda baja y vuelta al frente) + `29_w1.mp4` (`8a7c3016…`) + `29_w2.mp4` (`18fee03e…`) + `29_w3.mp4` (`9c134b87…`)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/equip-staff-pass-windmill.mp4` (`627,3 KB`, espejo `equip-staff-pass-windmill-final.mp4`)
  - `.webm` (`379,8 KB`) · `.webp` (`13,6 KB`) · `step_cue_times_sec: [0.2, 2.9, 4.0, 8.3, 13.0, 16.0]` (`estimated_size_kb: 641`)
