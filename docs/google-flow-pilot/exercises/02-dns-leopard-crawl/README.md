# 02 — Gateo de Leopardo (`dns-leopard-crawl`)

- **Arquetipo de dirección:** `Arquetipo A — Locomoción y Gateos` (`lateral`, perfil puro 90° mirando a la derecha)
- **Arquitectura de vídeo:** **Bilateral `2 × 10 s → 20 s`** (`Omni 1.2 Flash`, `16:9`, `720p`, `x1`, generación estricta 1 clip a la vez = `30 + 30 = 60 puntos`):
  - **Clip 1 (`10 s`, `30 pts`, `Inicio = start-frame.jpg`, `Fin = vacío`):** Avance continuo izquierda → derecha (~1,3 m reales en 5 zancadas contralaterales alternando `mano der. + pie izq.` y `mano izq. + pie der.` hasta el borde derecho del tatami o suelo oscuro exterior).
  - **Clip 2 (`10 s`, `30 pts`, `Inicio = f239` de Clip 1, `Fin = start-frame.jpg`):** Retroceso continuo derecha → izquierda (~1,3 m reales en 5 zancadas contralaterales regresando limpiamente al inicio).
- **Equipamiento visible:** Esterilla / Suelo técnico (tatami ancho + libertad de salida al suelo oscuro si la zancada lo exige)
- **Referencia de personaje (360°):** `../../references/character/atleta-origo-master-sheet.jpg` (panel central perfil 90° derecho; `views/03-profile-right-90.jpg` pendiente de Gate 0)
- **Ingrediente equipamiento (Opción 1):** `../../references/equipment/studio-mat-lateral-90.jpg`
- **Fotograma inicial (Opción 2):** `start-frame.jpg` (2K tatami ancho, rodillas ya flotando a ~3 cm, mitad izquierda mirando a la derecha con pista libre delante)
- **Prompt candidato Clip 1 (Gate 0 pendiente de OK):** `prompt.txt`
- **Descarga raw de Google Flow (gitignored):** `raw/dns-leopard-crawl.mp4` *(v1 `e708010a…` rechazado en auditoría `4 fps` por desplazamiento estático `5,29 %` pico)* → próximos archivos: `raw/dns-leopard-crawl-clip1-forward.mp4` + `raw/dns-leopard-crawl-clip2-backward.mp4`
- **Salida comprimida final (tras Gate 2A de ambos clips):** `origo-app/public/videos/pilot/dns-leopard-crawl.{mp4,webm,webp}` + copia espejo `dns-leopard-crawl-final.mp4`

## Control Biomecánico Obligatorio (Gate 2A)
- Cumplir umbrales SSOT de `.agents/skills/origo-exercise-video-production/references/standards.json` en `audit_clip.py` (cámara fija, desplazamiento horizontal real amplio sin gateo en el sitio y empalme limpio `f239 ↔ f0`).
- Rodillas siempre bajas (~2–3 cm del suelo) con espinillas paralelas al tatami y espalda plana horizontal tipo mesa.
- Coordinación contralateral exacta en ambos lados (`mano der. + pie izq.` ↔ `mano izq. + pie der.`) avanzando en Clip 1 y retrocediendo en Clip 2 sin patinazo.
