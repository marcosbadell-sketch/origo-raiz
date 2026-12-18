# Gate 0A + Gate 0B — Keyframes Previos de `#02 dns-leopard-crawl` (`0 puntos`, Pendiente OK)

> Aplicando `Gate 0A` por ejercicio (NO masivo) de `.agents/skills/origo-exercise-video-production/SKILL.md`: el `start-frame.jpg` actual sitúa al atleta casi centrado en el tatami (`pies ≈ 23 %`, `manos ≈ 58 %`), dejando solo `~38 %` del plano libre delante (`~24 %` de tatami) y provocando que v1 y v2 se estancaran. Se reedita **únicamente `#02`** priorizando que el recorrido completo se lea con claridad **dentro de los márgenes de la esterilla/tatami ancho** (evitando salidas artificiales al suelo exterior).

---

## Gate 0A — Reedición de `start-frame.jpg` (Borde izquierdo con margen legible, `0 puntos`)

- **Modo / Modelo en Flow:** `Imagen` · **`Nano Banana 3`** · **`16:9`** · `2K original` · **`x1`**
- **Referencia adjunta:** `Athletic man crawling on mat` (`/edit/76dcc412-0e5b-4329-a2b1-3b7c7d8dc799`)
- **Coste y saldo verificado:** **`0 puntos`** (`770 → 770 puntos`)
- **Objetivo espacial:** desplazar al atleta hacia la **zona izquierda del tatami ancho** conservando un **margen legible de esterilla detrás de sus pies (~10–15 cm dentro del borde izquierdo del tatami, `pies ≈ 10–14 %`, `manos ≈ 38–42 %`)**, dejando **~58–60 % del plano completamente libre delante** sobre el tatami hacia el borde derecho.
- **Destino local tras OK:** reemplazar `docs/google-flow-pilot/exercises/02-dns-leopard-crawl/start-frame.jpg`

**Prompt exacto en inglés para `Nano Banana 3`:**
```text
Keep the locked tripod 90-degree side profile, minimalist #161618 dark charcoal studio, soft 3-point lighting, and the large wide dark slate matte rectangular tatami mat completely inside the 16:9 frame with subtle dark floor border visible on all sides. Keep the barefoot shirtless ~32-year-old athletic male in matte dark graphite shorts with subtle warm amber waistband trim in the crisp low hovering Leopard Crawl stance facing right: palms flat under shoulders with fingers pointing right, tucked toes under hips, both knees hovering 3 cm above the mat, shins parallel to the floor, flat horizontal tabletop back. Reposition him cleanly toward the LEFT side of the wide tatami mat while keeping a clear, legible ~12 cm margin of dark slate tatami visible behind his tucked toes inside the left mat border (feet near 12% of the frame width, palms near 40% of the frame width), leaving the entire center and right half of the wide tatami mat completely open and empty ahead of him as a long forward crawling runway. Photorealistic anatomy, crisp natural hands and tucked toes, zero text, zero logos.
```

---

## Gate 0B — Generación de `end-frame-right.jpg` (Borde derecho con margen legible, `0 puntos`)

- **Modo / Modelo en Flow:** `Imagen` · **`Nano Banana 3`** · **`16:9`** · `2K original` · **`x1`**
- **Referencia adjunta:** el nuevo `start-frame.jpg` reeditado y aprobado en **Gate 0A** (para mantener cámara, luz y tatami 100 % idénticos).
- **Coste y saldo verificado:** **`0 puntos`** (`770 → 770 puntos`)
- **Objetivo espacial:** situar al atleta en la **zona derecha del tatami ancho** conservando un **margen legible de esterilla delante de sus dedos (~10–15 cm dentro del borde derecho del tatami, sin salir artificialmente al suelo oscuro exterior)**, dejando toda la mitad izquierda del tatami completamente vacía detrás de sus pies.
- **Destino local tras OK:** `docs/google-flow-pilot/exercises/02-dns-leopard-crawl/end-frame-right.jpg`
- **Validación automática obligatoria antes de vídeo:**
  ```powershell
  python ".agents/skills/origo-exercise-video-production/scripts/audit_clip.py" compare-keyframes `
    --start "docs/google-flow-pilot/exercises/02-dns-leopard-crawl/start-frame.jpg" `
    --end "docs/google-flow-pilot/exercises/02-dns-leopard-crawl/end-frame-right.jpg" `
    --out-dir "<scratch_dir>" --prefix "02_leopard_kf"
  ```
  *(Verificar `border_psnr_db >= 34 dB`, `abs_shift_x_pct >= 25 %` y anatomía de manos/pies antes de pasar al Gate 0 de vídeo para Clip 1).*

**Prompt exacto en inglés para `Nano Banana 3`:**
```text
Keep the locked tripod 90-degree side profile, minimalist #161618 dark charcoal studio, soft 3-point lighting, and the wide dark slate matte rectangular tatami mat in identical perspective, size, and framing from the reference image. Keep the barefoot shirtless ~32-year-old athletic male in matte dark graphite shorts with subtle warm amber waistband trim in the crisp low hovering Leopard Crawl stance facing right: palms flat under shoulders with fingers pointing right, tucked toes under hips, both knees hovering 3 cm above the mat, shins parallel to the floor, flat horizontal tabletop back. Reposition him cleanly to the RIGHT side of the wide tatami mat while keeping both hands and feet comfortably inside the tatami with a clear, legible ~12 cm margin of dark slate tatami visible ahead of his fingertips inside the right mat border (no exit off the mat; palms near 82% of the frame width, tucked toes near 54% of the frame width), leaving the entire left half of the wide tatami mat completely empty behind him. Photorealistic anatomy, crisp natural hands and tucked toes, zero text, zero logos.
```
