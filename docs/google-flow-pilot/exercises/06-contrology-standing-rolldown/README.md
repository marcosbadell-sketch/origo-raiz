# 06 — Despliegue Espinal de Pie a Plancha (`contrology-standing-rolldown`)

- **Plano de cámara:** `lateral` (perfil puro 90° mirando a la derecha)
- **Duración integrada:** `9,92 s` (`238` frames a `24 fps`, bucle cerrado simétrico `2 × 5 s`; la app gestiona las pausas de `3 s` en Fase 1)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho 2K)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **Keyframes 2K (`0 puntos`, cámara bloqueada `45,08 dB` enmascarado, 400 % manos/pies OK):**
  - `start-frame.jpg` (`Gate 0A` APTO — de pie en tercio izquierdo con `~67 %` tatami libre delante)
  - `peak-high-plank.jpg` (`Gate 0B`, `c82eb538…`, plancha alta larga con metatarsos clavados al píxel)
- **Clips ensamblados (`2 × 5 s`, doble `hard_cut` invisible):**
  1. `raw/clipA_rolldown_to_plank.mp4` (`300544cb…`, `f0–f118`, `41,91 dB` enmascarado)
  2. `raw/clipB_plank_to_standing.mp4` (`05e7f336…`, `f0–f118`, `42,01 dB` enmascarado; `A→B` `SSIM 0,9790 / PSNR 42,74 dB`, bucle `B→A` `SSIM 0,9768 / PSNR 40,92 dB`)
- **Copia espejo de trazabilidad:** `contrology-standing-rolldown-final.mp4` (`381,9 KB`, SHA256 idéntico al activo PWA)
- **Salida comprimida final:** `origo-app/public/videos/pilot/contrology-standing-rolldown.{mp4,webm,webp}` (`381,9 KB` MP4 `CRF 24` `960×540` sin audio · `232,5 KB` WebM · `12,2 KB` WebP · `step_cue_times_sec: [0.3, 1.7, 3.2, 4.8, 6.7, 8.5]`)

## Control Biomecánico Obligatorio (Gate 2A — ✅ Aprobado)
Enrollamiento espinal real vértebra a vértebra (cervical → dorsal → lumbar), caminata alterna de manos sobre tatami con pies anclados, plancha alineada sin hundir la cadera y regreso ordenado vértebra a vértebra.
