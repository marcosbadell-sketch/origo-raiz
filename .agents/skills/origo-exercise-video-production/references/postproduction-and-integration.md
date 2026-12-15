# Postproducción FFmpeg, Auditoría Forense e Integración en ORIGO

## 1. Herramienta Local y Rutas
- **Binario FFmpeg:** `C:\Users\marco\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Essentials_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe` (autodetección por defecto en `scripts/audit_clip.py`).
- **Vídeos crudos (gitignored):** `docs/google-flow-pilot/exercises/<NN-id>/raw/*.mp4`
- **Activos de producción PWA:** `origo-app/public/videos/pilot/<id>.{mp4,webm,webp}`
- **Copia espejo obligatoria en carpeta del ejercicio:** `docs/google-flow-pilot/exercises/<NN-id>/<id>-final.mp4`

## 2. Protocolo de Auditoría Forense (Antes de Gate 2A)
Nunca aprobar un vídeo solo por muestreo disperso. Ejecutar siempre `scripts/audit_clip.py audit`:
1. **Hoja `2 fps`** (panorama completo de `10 s` en cuadrícula `5×4`).
2. **Hojas `4 fps`** (`0–5 s` y `5–10 s`, 20 fotogramas cada una = resolución de `0,25 s`). Revisar visualmente **cada fotograma**:
   - Cero morphing (espalda↔pecho, dedos extra, fusión de extremidades).
   - Cero patinazo/deslizamiento artificial en suelo o tatami.
   - Coordinación articular fiel a `origo-app/src/data/guides/*.ts`.
3. **Ghost Overlays (`start_vs_mid.jpg` y `start_vs_end.jpg`) + métricas JSON:**
   - **Quietud de cámara/borde (`border_psnr_db`):** debe ser `>= 34 dB` (trípode realmente bloqueado).
   - **Desplazamiento real en locomoción (`centroid_shift_x_pct`):** en ejercicios con desplazamiento (`Arquetipo A`), exigir desplazamiento claro (objetivo `>= 25–45 %` del ancho del encuadre entre inicio y punto lejano; rechazar inmediatamente cualquier clip con `< 15 %` de desplazamiento real).

## 3. Empalmes `Ida + Retorno` y 2 Lados
1. Extraer el último fotograma inmóvil (`f119`) con `audit_clip.py extract-frame` si el retorno parte del clip real de ida (o usar el mismo `end-frame.jpg` si ambos clips lo comparten con `SSIM >= 0,97`).
2. Medir el empalme con `audit_clip.py splice-check`:
   - Si `PSNR >= 40 dB` y `SSIM >= 0,97` y la tira de 8 fotogramas a `24 fps` es visualmente continua → **corte seco exacto al fotograma** (`trim=end_frame=119` en clip 1 + `start_frame=0` en clip 2, sin duplicar el fotograma de unión).
   - Si existe un salto sutil de exposición → micro-crossfade `xfade=transition=fade:duration=0.12`.
3. En ejercicios unilaterales largos (`01`, `04`), añadir Lado Izquierdo con `hflip` y crossfade limpio de estudio `0,35 s` sobre reposo neutro (`~19,4 s` totales).

## 4. Especificación de Compresión de Producción
Ejecutada automáticamente por `scripts/audit_clip.py package`:
- **MP4 (`origo-app/public/videos/pilot/<id>.mp4`):**
  - `scale=960:540:flags=lanczos,fps=24`, `-an` (**sin audio embebido**), `-c:v libx264 -profile:v main -level 3.1 -crf 24 -preset slow -movflags +faststart -pix_fmt yuv420p`.
  - **Techo estricto: `<= 1024 KB`** (verificado por `exerciseVideoManifest.test.ts`; si supera 1024 KB, subir a `-crf 25` o `-crf 26`).
- **WebM (`origo-app/public/videos/pilot/<id>.webm`):**
  - `scale=960:540:flags=lanczos,fps=24`, `-an`, `-c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -cpu-used 2`.
- **Póster WebP (`origo-app/public/videos/pilot/<id>.webp`):**
  - `-ss 0.2`, `scale=960:540:flags=lanczos`, `-frames:v 1 -c:v libwebp -quality 82`.
- **Copia espejo obligatoria:** copiar `.mp4` final a `docs/google-flow-pilot/exercises/<NN-id>/<id>-final.mp4`.

## 5. Calibración de Fase 1 (`step_cue_times_sec`) e Integración en App
1. Revisar visualmente la hoja de cues generada por `package` y comprobar que **cada pausa de 3 s en Fase 1** coincide 1-a-1 con el paso correspondiente en `origo-app/src/data/guides/*.ts`.
2. Actualizar `origo-app/src/data/exerciseVideoManifest.ts`:
   - `duration_sec`, `step_cue_times_sec`, `estimated_size_kb` (`ceil((mp4 + webp) / 1024) <= 1024`), `status: 'ready'`.
3. Actualizar trazabilidad: `exercises/<NN-id>/{README.md,prompt.txt}`, `docs/google-flow-pilot/README.md`, `PROGRESS.md` y `CHANGELOG.md` (`## [Sin publicar]`).
4. Verificación obligatoria en `origo-app/` antes de hacer commit:
   - `npx.cmd tsc --noEmit`
   - `npm.cmd run typecheck`
   - `npm.cmd run lint -- --deny-warnings`
   - `npx.cmd vitest run`
   - `npm.cmd run build` con `VITE_BASE_PATH="/"` · `"/origo-raiz/"` · `"./"` (confirmar siempre `precache 15 entries`, vídeos fuera del precaché inicial y servidos vía Workbox `CacheFirst` + `rangeRequests: true`).

## 6. Voz Guía Masculina en Español (Separada del MP4)
- **Herramienta:** Google AI Studio (`aistudio.google.com`, en un subagente `browser` independiente con `Model: "flash"`).
- **Voz:** masculina sobria de entrenador en español (`Charon` / `Orus`).
- **Regla de arquitectura:** **NUNCA incrustar audio dentro del `.mp4`** (rompería las pausas de `3 s` de Fase 1 y distorsionaría `0.5×`). Servir clips de voz separados sincronizados a las pausas de Fase 1 con botón opt-in `🔊 Voz guía` y caché Workbox offline.
