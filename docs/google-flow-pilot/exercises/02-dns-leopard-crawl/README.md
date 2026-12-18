# 02 — Gateo de Leopardo (`dns-leopard-crawl`)

- **Arquetipo de dirección:** `Arquetipo A — Locomoción y Gateos` (`lateral`, perfil puro 90° mirando a la derecha)
- **Arquitectura de vídeo:** **Bilateral `2 × 10 s → 20 s`** (`Omni 1.2 Flash`, `16:9`, `720p`, `x1`, generación estricta 1 clip a la vez = `30 + 30 = 60 puntos`):
  - **Clip 1 (`10 s`, `30 pts`, `Inicio = start-frame.jpg`, `Fin = vacío`):** Avance continuo izquierda → derecha (~1,3 m reales en 5 zancadas contralaterales alternando `mano der. + pie izq.` y `mano izq. + pie der.` hasta el borde derecho del tatami o suelo oscuro exterior).
  - **Clip 2 (`10 s`, `30 pts`, `Inicio = f239` de Clip 1, `Fin = start-frame.jpg`):** Retroceso continuo derecha → izquierda (~1,3 m reales en 5 zancadas contralaterales regresando limpiamente al inicio).
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho; prioridad de recorrido legible dentro de los márgenes de la esterilla evitando salidas artificiales)
- **Referencia de personaje (360°):** `../../references/character/atleta-origo-master-sheet.jpg` (panel central perfil 90° derecho; `views/03-profile-right-90.jpg` pendiente de Gate 0)
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **Fotogramas clave (`Gate 0A + Gate 0B`, `0 pts`):** ver `gate0a-0b-keyframes.md` → `start-frame.jpg` (borde izquierdo con margen legible) + `end-frame-right.jpg` (borde derecho con margen legible, validado con `audit_clip.py compare-keyframes`)
- **Prompt candidato Clip 1 (Gate 0 pendiente de OK):** `prompt.txt`
- **Descarga raw de Google Flow (gitignored):** `raw/dns-leopard-crawl.mp4` *(v1 `e708010a…` descartado `5,29 %`)* + `raw/dns-leopard-crawl-clip1-forward.mp4` *(v2 `66e8eaa6…` descartado `7,25 %`)* → próximos archivos tras `Gate 0A/0B`: `raw/dns-leopard-crawl-v3-clip1-forward.mp4` + `raw/dns-leopard-crawl-v3-clip2-backward.mp4`
- **Salida comprimida final (tras Gate 2A de ambos clips):** `origo-app/public/videos/pilot/dns-leopard-crawl.{mp4,webm,webp}` + copia espejo `dns-leopard-crawl-final.mp4`

## Control Biomecánico Obligatorio (Gate 2A)
- Cumplir umbrales SSOT de `.agents/skills/origo-exercise-video-production/references/standards.json` en `audit_clip.py` (cámara fija, desplazamiento horizontal real amplio sin gateo en el sitio y empalme limpio `f239 ↔ f0`).
- Rodillas siempre bajas (~2–3 cm del suelo) con espinillas paralelas al tatami y espalda plana horizontal tipo mesa.
- Coordinación contralateral exacta en ambos lados (`mano der. + pie izq.` ↔ `mano izq. + pie der.`) avanzando en Clip 1 y retrocediendo en Clip 2 sin patinazo.
