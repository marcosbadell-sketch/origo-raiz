# 02 — Gateo de Leopardo (`dns-leopard-crawl`)

- **Arquetipo de dirección:** `Arquetipo A — Locomoción y Gateos` (`lateral`, perfil puro 90° mirando a la derecha)
- **Arquitectura de vídeo:** **Bilateral `2 × 10 s → 20 s`** (`Omni 1.2 Flash`, `16:9`, `720p`, `x1`, generación estricta 1 clip a la vez = `30 + 30 = 60 puntos`):
  - **Clip 1 (`10 s`, `30 pts`, `Inicio = start-frame.jpg`, `Fin = end-frame-right.jpg`):** Avance continuo izquierda → derecha dentro de los márgenes del tatami en 4 ciclos diagonales amplios alternando pares indivisibles (`near hand + far foot` = mano der. + pie izq.; `far hand + near foot` = mano izq. + pie der.), sin distancias absolutas rígidas.
  - **Clip 2 (`10 s`, `30 pts`, `Inicio = end-frame-right.jpg` o `f239` de Clip 1, `Fin = start-frame.jpg`):** Retroceso continuo derecha → izquierda en 4 ciclos diagonales amplios regresando limpiamente al inicio.
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho; prioridad de recorrido legible dentro de los márgenes de la esterilla evitando salidas artificiales)
- **Referencia de personaje (360°):** `../../references/character/atleta-origo-master-sheet.jpg` (panel central perfil 90° derecho; `views/03-profile-right-90.jpg` pendiente de Gate 0)
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **Fotogramas clave (`Gate 0A + Gate 0B`, `0 pts`):** ver `gate0a-0b-keyframes.md` → `start-frame.jpg` (borde izquierdo con margen legible) + `end-frame-right.jpg` (borde derecho con margen legible, validado con `audit_clip.py compare-keyframes`)
- **Estado:** ✅ **Integrado en la app (`2/15`, 18/12/2026)** — Opción A aprobada por el usuario (`16,0 s`, `383` frames, `960×540`, `24 fps`, sin audio).
- **Prompts usados (SSOT `v2.4.0`, `near/far` exclusivo, sin distancias rígidas con `Fin` anclado):** `prompt.txt` (Clip 1 v4 Avance) y `prompt-clip2.txt` (Clip 2 v1 Retroceso).
- **Clips raw en Google Flow (gitignored en `raw/`):**
  - **Clip 1 v4 Avance (`49bc323b-11b3-458a-93eb-da3fb3308522`, `10 s`, `-30 pts`):** `raw/dns-leopard-crawl-v4-clip1-forward.mp4` (`f0–f238`, cámara `44,82 dB`, avance monótono completo `24,57 %` luma con signo = `+34,78 %` torso real, secuencia contralateral diagonal real).
  - **Clip 2 v1 Retroceso (`e027b623-96fe-4e36-b249-15375f799307`, `10 s`, `-30 pts`):** `raw/dns-leopard-crawl-v4-clip2-backward.mp4` (recortado en `f144` / `6,0 s` para eliminar el micro-reajuste de manos de `6,25–8,50 s`; cámara `42,97 dB`, retroceso completo mirando a la derecha `-24,99 %`).
  - **Empalme `f239 → f0`:** `hard_cut` verificado con `SSIM = 0,9753 / PSNR = 42,01 dB`.
- **Salida comprimida final (`CRF 24`):** `origo-app/public/videos/pilot/dns-leopard-crawl.mp4` (`721,5 KB`), `.webm` (`448,3 KB`), `.webp` (`16,6 KB`) y copia espejo `dns-leopard-crawl-final.mp4` (`721,5 KB`).
- **Timestamps calibrados (`step_cue_times_sec`):** `[0.3, 0.6, 2.8, 3.8, 12.7, 14.8]` (`estimated_size_kb: 739`).

## Control Biomecánico Obligatorio (Gate 2A)
- Cumplir umbrales SSOT de `.agents/skills/origo-exercise-video-production/references/standards.json` en `audit_clip.py` (cámara fija, desplazamiento horizontal real amplio sin gateo en el sitio y empalme limpio `f239 ↔ f0`).
- Rodillas siempre bajas (~2–3 cm del suelo) con espinillas paralelas al tatami y espalda plana horizontal tipo mesa.
- Coordinación contralateral exacta en ambos lados (`mano der. + pie izq.` ↔ `mano izq. + pie der.`) avanzando en Clip 1 y retrocediendo en Clip 2 sin patinazo.
