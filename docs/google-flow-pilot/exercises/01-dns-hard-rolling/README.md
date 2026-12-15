# 01 — Volteo Segmentado (Hard Rolling) (`dns-hard-rolling`)

- **Plano de cámara:** `three_quarter` (tatami técnico ancho 2K unificado)
- **Duración final aprobada (v3b Tatami Ancho):** `19,4 s` (2 lados completos: Lado Derecho `Supino → Prono` `5 s` + `Prono → Supino` `5 s` con corte exacto `SSIM 0,9718 / PSNR 41,18 dB` en `f119` + crossfade limpio `0,35 s` en reposo supino hacia Lado Izquierdo en plano espejo)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-three-quarter.jpg`
- **Fotogramas clave (Opción 2):** `start-frame.jpg` (supino 2K tatami ancho, pulgares abajo) + `prone-v3b-wide-f119.jpg` (prono exacto `f119`)
- **Prompts definitivos aprobados:** `prompt.txt`
- **Descarga raw de Google Flow (gitignored):** `raw/dns-hard-rolling-v3b-wide-ida.mp4` (`c2596a57…`) + `raw/dns-hard-rolling-v3b-wide-return.mp4` (`8dbcb9f3…`)
- **Salida comprimida final:** `origo-app/public/videos/pilot/dns-hard-rolling.mp4` (948,0 KB) + `.webm` (613,0 KB) + `.webp` (17,5 KB) + copia en esta carpeta `dns-hard-rolling-final.mp4`

## Control Biomecánico Obligatorio (Gate 2A) — ✅ APROBADO v3b Tatami Ancho (15/12/2026)
- Brazo izquierdo anclado recto por encima de la cabeza apuntando a la izquierda durante toda la ida y el retorno (sin barridos laterales ni empuje).
- Brazo derecho cruza largo y bajo en diagonal por delante del pecho en ida y abre en arco limpio en retorno (cero brazo vertical rígido, cero morphing).
- Disociación segmentada visible (`ojos/cabeza → hombro → costillas → cadera retrasada → piernas rectas pasivas al final`) rodando con naturalidad sobre el tatami ancho sin deslizamiento ni patinazo, con ambos lados completos (`[1.0, 1.8, 2.4, 3.5, 6.8, 11.8]`).
