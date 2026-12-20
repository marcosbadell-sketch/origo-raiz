# 04 — Levantamiento Turco sin Peso (`dns-naked-turkish-getup`)

- **Arquetipo de dirección:** `Arquetipo B — Rodamientos 3D y Levantamientos desde Suelo` (`three_quarter`, 3/4 frontal-lateral amplio con techo libre vertical)
- **Arquitectura de vídeo cerrada:** **Ciclo completo `6 × 5 s → 29,75 s`** (`714` frames a `24 fps`, Opción 1 aprobada por el usuario, alineada al ritmo oficial `25–35 s` por ciclo; `Omni 1.2 Flash`, `16:9`, `720p`, `x1`, `15 × 6 = 90 pts`, `Inicio ≠ Fin` en todos los tramos y lateralidad `near/far` exclusiva)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho; 4 keyframes 2K a `0 puntos` en `Nano Banana 3`: `Gate 0A` `start-frame.jpg` `13ff8be3…`, `Gate 0C` `mid-bridge.jpg` `7d0c25ab…` `46,73 dB`, `Gate 0D` `half-kneeling.jpg` `092d3847…` `45,49 dB` enmascarado y `Gate 0E` `peak-standing-left.jpg` `25877a02…` `46,17 dB` enmascarado)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-three-quarter.jpg`
- **Prompts aprobados (`Gate 0`):** `prompt-subidaA.txt`, `prompt-subidaB1.txt`, `prompt-subidaB2.txt`, `prompt-bajadaA1.txt`, `prompt-bajadaA2.txt`, `prompt-bajadaB.txt`
- **Descargas raw de Google Flow (excluidas de Git):**
  - `raw/dns-naked-turkish-getup-v2-subidaA.mp4` (`4b39dea6…`, `47,23 dB`)
  - `raw/dns-naked-turkish-getup-subidaB1.mp4` (`575ed19d…`, `A→B1` `0,9774 / 40,10 dB`)
  - `raw/dns-naked-turkish-getup-subidaB2.mp4` (`986b32de…`, `B1→B2` `0,9768 / 40,80 dB`)
  - `raw/dns-naked-turkish-getup-bajadaA1.mp4` (`e81e0c57…`, `B2→A1` `0,9783 / 41,68 dB`)
  - `raw/dns-naked-turkish-getup-bajadaA2.mp4` (`ac871968…`, `A1→A2` `0,9775 / 41,30 dB`)
  - `raw/dns-naked-turkish-getup-bajadaB.mp4` (`a54b0261…`, `A2→B` `0,9786 / 41,35 dB`, bucle `B→A` `0,9814 / 41,86 dB`)
- **Salida comprimida final (`CRF 25`, `960×540`, `24 fps`, `+faststart`, sin audio):**
  - `origo-app/public/videos/pilot/dns-naked-turkish-getup.mp4` (`941,6 KB`) + `.webm` (`679,9 KB`) + `.webp` (`13,5 KB`)
  - Copia espejo: `dns-naked-turkish-getup-final.mp4` (`941,6 KB`, idéntica byte a byte)
  - Timestamps calibrados (`step_cue_times_sec`): `[1.5, 2.8, 4.4, 6.5, 14.0, 18.5, 29.3]` (`estimated_size_kb: 956`)

## Control Biomecánico Obligatorio (Gate 2A — ✅ APROBADO)
Brazo derecho (`far`) estrictamente vertical al techo en las 6 estaciones (codo → mano alta → puente alto → barrido de pierna en 3 puntos → caballero con *windshield-wiper* → de pie → inversión exacta hasta supino), pie derecho clavado en el barrido y caballero sin doble rodilla, sin giro espejo ni morphing, y 6/6 empalmes verificados como `hard_cut` invisible.
