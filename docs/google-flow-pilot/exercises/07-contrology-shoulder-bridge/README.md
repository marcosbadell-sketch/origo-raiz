# 07 — Puente Articulado con Extensión (`contrology-shoulder-bridge`)

- **Equivalencia biomecánica en inglés (prompts Flow):** *Supine Articulated Shoulder Bridge with Arms Flat on the Mat and Single-Leg Extension*
- **Plano de cámara:** `lateral` (perfil puro 90° supino)
- **Duración integrada:** `14,88 s` (`357` frames a `24 fps`, bucle bilateral cerrado `3 × 5 s` con extensión en línea de pierna cercana y lejana; la app gestiona las pausas de `3 s` en Fase 1)
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho 2K)
- **Ingrediente personaje (Opción 1):** `../../references/character/atleta-origo-single-standing.jpg`
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **3 keyframes 2K (`0 puntos`, cámara bloqueada `47,21–57,17 dB`, 400 % manos y pies OK):**
  - `start-frame.jpg` (`Gate 0A` APTO — supino neutro con rodillas flexionadas y brazos planos)
  - `bridge-ext-near.jpg` (`Gate 0B`, `b25a65a8…`, puente alto con pierna cercana extendida rodilla-con-rodilla, `47,21 dB`)
  - `bridge-ext-far.jpg` (`Gate 0C`, `62e35686…`, puente alto con pierna lejana extendida rodilla-con-rodilla, `47,39 dB` / `57,17 dB` vs `near`)
- **Clips ensamblados (`3 × 5 s`, 3/3 a la primera por `45 pts` totales, triple `hard_cut` invisible):**
  1. `raw/clip1_supine_to_near.mp4` (`5a12304a…`, `f0–f118`, `48,57 dB`)
  2. `raw/clip2_near_to_far.mp4` (`851b59cd…`, `f0–f118`, `47,89 dB`, `1→2` `SSIM 0,9750 / PSNR 41,87 dB`)
  3. `raw/clip3_far_to_supine.mp4` (`2b5ca926…`, `f0–f118`, `47,64 dB`, `2→3` `0,9755 / 41,71 dB`, bucle `3→1` `0,9774 / 42,29 dB`)
- **Copia espejo de trazabilidad:** `contrology-shoulder-bridge-final.mp4` (`533,6 KB`, SHA256 idéntico al activo PWA)
- **Salida comprimida final:** `origo-app/public/videos/pilot/contrology-shoulder-bridge.{mp4,webm,webp}` (`533,6 KB` MP4 `CRF 24` `960×540` sin audio · `273,5 KB` WebM · `14,7 KB` WebP · `step_cue_times_sec: [0.3, 1.7, 2.6, 4.5, 9.4, 13.2]`)

## Control Biomecánico Obligatorio (Gate 2A — ✅ Aprobado)
Brazos planos apoyados en el tatami sin cargar muñecas ni cervicales, pelvis estable y nivelada sin caerse al extender ambas piernas en línea rodilla–cadera–hombro y articulación vértebra a vértebra en subida y bajada.
