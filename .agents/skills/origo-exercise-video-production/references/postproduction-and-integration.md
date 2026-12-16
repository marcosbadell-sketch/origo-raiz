# Postproducción FFmpeg, Auditoría Forense e Integración en ORIGO (`113+` Ejercicios)

> Todos los umbrales numéricos y parámetros de codificación provienen de [standards.json](./standards.json) y son leídos directamente por `scripts/audit_clip.py`.

## 1. Herramienta Local y Convención de Rutas
- **Binario FFmpeg:** detección automática de FFmpeg 9.0.2 Essentials (o `--ffmpeg <ruta>` en `scripts/audit_clip.py`).
- **Vídeos crudos (gitignored):** `<exercise-dir>/raw/*.mp4`
- **Activos de producción PWA:** `origo-app/public/videos/pilot/<exercise-id>.{mp4,webm,webp}` (o carpeta de lote equivalente registrada en `exerciseVideoManifest.ts`).
- **Copia espejo obligatoria en la carpeta del ejercicio:** `<exercise-dir>/<exercise-id>-final.mp4`

## 2. Protocolo Universal de Auditoría Forense (Antes de Gate 2A)
Ejecutar siempre `scripts/audit_clip.py audit` sobre **cada clip individual de `10 s`** antes de mostrarlo al usuario:
1. **Hoja `2 fps`** (panorama completo de `10 s` en cuadrícula `5×4`).
2. **Hojas `4 fps`** (`0–5 s` y `5–10 s`, 20 fotogramas por bloque = resolución `0,25 s`). Inspeccionar visualmente **cada fotograma**:
   - Cero morphing anatómico (espalda↔pecho, dedos extra, fusión de extremidades).
   - Cero patinazo/deslizamiento artificial en tatami o suelo técnico oscuro.
   - Ejecución fiel a `origo-app/src/data/guides/*.ts`.
3. **Ghost Overlays (`ghost_start_vs_peak.jpg`, `ghost_start_vs_mid.jpg`, `ghost_start_vs_end.jpg`) + `verdict` JSON:**
   - **Cámara bloqueada (`min_border_psnr_db`):** escaneo cada `0,5 s`; obligatorio **`>= 34 dB`**.
   - **Desplazamiento real en Arquetipo A (`peak_travel_x_pct`):** escaneo cada `0,5 s` hallando el pico real `t_peak_sec`:
     - **`>= 25 %`** → **`PASS`**
     - **`15–24,9 %`** → **`WARN`** (inspección estricta en `4 fps`)
     - **`< 15 %`** → **`FAIL_STATIC`** (rechazo automático)

## 3. Unión de Ejercicios Bilaterales `2 × 10 s → 20 s` (`splice-check` y `package`)
Todo ejercicio bilateral aprobado en Gate 2A aporta **Clip 1 (`10 s`, `240` frames)** y **Clip 2 (`10 s`, `240` frames)**:
1. **Sub-patrón B2 (continuidad directa ida → retorno, `Clip 2` parte de `f239` de `Clip 1`):**
   - Extraer el fotograma final inmóvil de `Clip 1` con `audit_clip.py extract-frame --frame 239`.
   - Medir `f239` (Clip 1) vs. `f0` (Clip 2) con `audit_clip.py splice-check --frame-a 239`:
     - **`SSIM >= 0,97` y `PSNR >= 40 dB`** + tira `24 fps` continua → **`--join-mode hard_cut --trim-a-end-frame 239`** (`~19,96 s`).
     - Variación leve de exposición/encuadre → **`--join-mode xfade --join-xfade-sec 0.12`** (`~19,88 s`).
2. **Sub-patrón B1 (Lado Derecho `10 s` + Lado Izquierdo `10 s` desde postura neutra):**
   - Si ambos comparten idéntica postura neutra con `SSIM >= 0,97` y `PSNR >= 40 dB` → `hard_cut`.
   - Si cambia la orientación inicial entre lado derecho e izquierdo → **`--join-mode xfade --join-xfade-sec 0.35`** en postura de reposo (`~19,65 s`).

## 4. Compresión de Producción (`audit_clip.py package`)
- **MP4 (`origo-app/public/videos/pilot/<exercise-id>.mp4`):**
  - `scale=960:540:flags=lanczos,fps=24`, `-an` (**sin audio embebido**), `-c:v libx264 -profile:v main -level 3.1 -preset slow -movflags +faststart -pix_fmt yuv420p`.
  - **CRF inicial `24`**, con escalado automático (`24 → 25 → 26 → 27 → 28`) para garantizar que tanto los vídeos de `10 s` como los bilaterales de **`20 s`** cumplan **`<= 1024 KB`** (verificado por `exerciseVideoManifest.test.ts`).
- **WebM (`origo-app/public/videos/pilot/<exercise-id>.webm`):**
  - `scale=960:540:flags=lanczos,fps=24`, `-an`, `-c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -cpu-used 2`.
- **Póster WebP (`origo-app/public/videos/pilot/<exercise-id>.webp`):**
  - `-ss 0.2`, `scale=960:540:flags=lanczos`, `-frames:v 1 -c:v libwebp -quality 82`.
- **Copia espejo obligatoria:** `<exercise-dir>/<exercise-id>-final.mp4`.

## 5. Calibración de Fase 1 (`step_cue_times_sec`), Integración y Cierre Cruzado
1. Verificar visualmente la hoja de cues renderizada por `package` asegurando correspondencia 1-a-1 con `execution_steps` en `origo-app/src/data/guides/*.ts` (repartiendo los cues con claridad entre Clip 1 y Clip 2 en vídeos de `20 s`).
2. Actualizar `origo-app/src/data/exerciseVideoManifest.ts` (`duration_sec`, `step_cue_times_sec`, `estimated_size_kb <= 1024`, `status: 'ready'`).
3. Actualizar `<exercise-dir>/{README.md,prompt.txt}`, `docs/google-flow-pilot/README.md`, `PLAYBOOK-PRODUCCION.md` (estado y saldo de créditos), `PROGRESS.md` y `CHANGELOG.md` (`## [Sin publicar]`).
4. Ejecutar verificaciones obligatorias en `origo-app/`:
   - `npx.cmd tsc --noEmit`
   - `npm.cmd run typecheck`
   - `npm.cmd run lint -- --deny-warnings`
   - `npx.cmd vitest run`
   - `npm.cmd run build` en `/`, `/origo-raiz/` y `./` (confirmar **`precache 15 entries`** sin vídeos, servidos vía Workbox `CacheFirst` + `rangeRequests: true`).
5. Ejecutar `audit_clip.py check-sync` al cerrar el ciclo.

## 6. Voz Guía Masculina en Español (Separada del MP4)
- **Herramienta:** Google AI Studio (`aistudio.google.com`, subagente `browser` independiente con `Model: "flash"`), voz masculina sobria en español (`Charon` / `Orus`).
- **Invariante:** **NUNCA incrustar audio dentro del `.mp4`**; servir pistas ligeras separadas sincronizadas a las pausas de `3 s` de Fase 1 con botón opt-in `🔊 Voz guía` y caché Workbox offline.
