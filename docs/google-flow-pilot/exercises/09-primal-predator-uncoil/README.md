# 09 — Despliegue del Depredador (`primal-predator-uncoil`)

- **Equivalencia biomecánica exacta en inglés (para prompts):** *Deep Primal Squat Bilateral Thoracic Rotation into Standing Overhead Y-Reach Triple Extension on Tiptoes*
- **Plano de cámara:** `three_quarter` (reencuadre amplio `Gate 0A` con 55 % de techo libre para la triple extensión en Y de puntillas)
- **Duración final integrada:** `19,75 s` (`474` frames a `24 fps`, `4 × 5 s` bilateral en bucle cerrado)
- **Equipamiento visible:** Esterilla / Suelo técnico
- **Keyframes 2K (`Nano Banana 2.1`):** `start-frame.jpg` (`Gate 0A` amplio), `rot-right.jpg`, `rot-left.jpg`, `peak-standing-y.jpg`
- **Clips raw (`gemini-omni-1.2-flash`, `720p`, `5 s`):** `09_clip1_api.mp4`..`09_clip4_api.mp4` (`3/4 hard_cut` + `0,12 s` xfade en `3→4`: `SSIM 0,9735–0,9770 / PSNR 38,87–42,39 dB`)
- **Salida comprimida final (`CRF 24`, `960×540`, `24 fps`, `-an`, `+faststart`):**
  - `origo-app/public/videos/pilot/primal-predator-uncoil.mp4` (`689,5 KB`, espejo `primal-predator-uncoil-final.mp4`)
  - `.webm` (`373,6 KB`) · `.webp` (`12,9 KB`) · `step_cue_times_sec: [1.2, 4.2, 9.2, 11.8, 14.3, 17.5]` (`estimated_size_kb: 703`)
