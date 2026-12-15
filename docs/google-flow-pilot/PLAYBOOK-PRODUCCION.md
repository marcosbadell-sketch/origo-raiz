# Playbook Operativo de Producción de Vídeos — ORIGO (RAÍZ) v1.1

> **Skill oficial del proyecto (SSOT de producción audiovisual):** [`.agents/skills/origo-exercise-video-production/SKILL.md`](../../.agents/skills/origo-exercise-video-production/SKILL.md) (incluye Biblia 360° del personaje, reglas de libertad espacial, puerta obligatoria **Gate 0 de validación de prompt por el usuario** antes de cualquier generación y script CLI `scripts/audit_clip.py`).
> Este documento mantiene el resumen vivo de estado y créditos del piloto de 15 vídeos.

---

## 1. Estado Actual del Piloto (15/12/2026)
- **Rama activa:** `feat/v1.1-video-pilot` (Fase 1 113/113 guías + `training_mat` + reproductor 2 Fases + caché offline Workbox ya cerrados y verificados en verde).
- **Proyecto Google Flow:** `ORIGO RAIZ - Piloto v1.1` → `https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a` (Plan Pro, renovación día 21 a las 14:15; saldo actual tras cerrar `#01` tatami ancho: **`890 puntos`**).
- **Activos base 100 % completos en 2K sobre Tatami Técnico Ancho (0 puntos en `Nano Banana 3`, guardados en local y en Flow):**
  - Personaje: `references/character/atleta-origo-single-standing.jpg` y `atleta-origo-master-sheet.jpg` (hombre ~32 años, **torso desnudo**, pantalón corto grafito mate con ribete ámbar sutil, descalzo).
  - Equipamientos (`11/11`): `references/equipment/*.jpg` todos unificados al tatami técnico ancho oscuro.
  - Fotogramas iniciales (`15/15`): `exercises/01..15/start-frame.jpg` todos en 2K sobre tatami ancho con anatomía de manos/pulgares/pies verificada.
- **Estado de vídeos:**
  - `#01 dns-hard-rolling`: ✅ **COMPLETADO e INTEGRADO (`1/15`) sobre tatami ancho (v3b)** — `Ida 5 s` (`c2596a57…`) + `Retorno 5 s` (`8dbcb9f3…`), corte exacto `f119` (`PSNR 41,18 dB / SSIM 0,9718`) + crossfade `0,35 s` a Lado Izquierdo (`19,4 s`, `948 KB` MP4 / `613 KB` WebM / `17,5 KB` WebP, cues `[1.0, 1.8, 2.4, 3.5, 6.8, 11.8]`).
  - `#02`–`#15`: en curso uno a uno (siguiente: `#02 dns-leopard-crawl`).

---

## 2. Reglas Inmutables de Producción en Google Flow
1. **Generación de 1 en 1 (NUNCA en lote):** generar 1 clip por vez, auditar antes de avanzar y reportar siempre **créditos ANTES y DESPUÉS**.
2. **Parámetros de vídeo obligatorios:**
   - Modo: **`Vídeo -> Fotogramas`** (`Inicio = start-frame.jpg`; añadir `Fin` solo en retornos cerrados).
   - Modelo: **`Omni 1.2 Flash`** · **`16:9`** · **`720p`** · **`x1`** (NUNCA `x2`/`x4`).
   - Duración estándar: **`10 s`** (`30 puntos`) para clips de 1 sola toma (`02, 03, 05..15`); **`5 s + 5 s`** (`15 + 15 puntos`) cuando un ejercicio se divide en Ida + Retorno (`#01` y, si aplica, `#04`).
   - Imágenes nuevas (si alguna hiciera falta): **`Imagen -> Nano Banana 3 -> 16:9 -> x1`** cuesta **`0 puntos`** y cae directo en la galería de Flow.
3. **Respeto a bloqueos del navegador:** `setInputFiles` está bloqueado en `flow.google.com` (subidas locales las arrastra el usuario) y ante cualquier aviso reCAPTCHA / *actividad inusual* **detenerse al instante** sin reintentar ni evadir hasta confirmación del usuario.
4. **Reglas de prompting visual (lecciones aprendidas):**
   - Describir **acciones, posiciones y cámara 100 % observables**, alineadas exactamente con `start-frame.jpg` (sin contradicciones ni párrafos filosóficos).
   - **Evitar frases negativas largas** en giros `Prono → Supino` (`Omni 1.2 Flash` responde mucho mejor a prompts cortos 100 % positivos de rotación continua).
   - Bloquear explícitamente extremidades de apoyo (p. ej. brazo izquierdo recto por encima de la cabeza) y prohibir brazos verticales a 90° en ejercicios de cruce diagonal.
   - En anatomía supina con brazos por encima de la cabeza y palmas enfrentadas: **pulgares abajo apoyados en el tatami, meñiques arriba**.
   - Dar la espalda a cámara está permitido siempre que la rotación 3D sea continua y natural.
5. **Estrategia de 2 lados (Derecho + Izquierdo):**
   - **9 ejercicios simétricos** (`03, 06, 07, 08, 09, 11, 13, 14, 15`): 1 clip de `10 s` (`30 pts`).
   - **4 alternos rápidos** (`02, 05, 10, 12`): ambos lados naturales dentro de 1 clip de `10 s` (`30 pts`).
   - **2 unilaterales largos** (`01, 04`): unión en FFmpeg (`~19 s`, `<= 1 MB`) — en `#01`, Lado Derecho (`Ida 5 s + Retorno 5 s`) + crossfade limpio `0,35 s` en reposo supino + Lado Izquierdo en plano espejo de estudio (`hflip`, 0 pts extra).

---

## 3. Protocolo Obligatorio de Auditoría y Postproducción FFmpeg
- **Binario FFmpeg:** `C:\Users\marco\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Essentials_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-essentials_build\bin\ffmpeg.exe`
- **Auditoría obligatoria antes de aprobar CUALQUIER vídeo:**
  1. Extraer hoja de contacto **`4 fps`** (`fps=4,scale=320:-1,tile=5x4` en clips de 5 s; `2 fps` completo + `4 fps` en cada giro/transición en clips de 10 s) e inspeccionar visualmente **cada fotograma** (cero morphing espalda↔pecho, cero deslizamiento/patinazo, manos/pies reales, biomecánica fiel a `origo-app/src/data/guides/*.ts`).
  2. **Esperar validación visual del usuario en Flow** antes de integrar en la app.
- **Empalmes Ida + Retorno:**
  - Extraer el último fotograma completamente inmóvil (`f119`, `q:v 1`) como `Inicio` del retorno.
  - Medir **`SSIM` y `PSNR`** entre `f119` (ida) y `f0` (retorno) + revisar tira de 8 fotogramas a `24 fps`. Si `SSIM >= 0,98` / `PSNR >= 40 dB`, aplicar **corte seco exacto al fotograma** (`trim=end_frame=119` sin duplicar `f119`/`f0`); usar micro-crossfade (`0,12–0,16 s`) solo si hay salto visible de exposición/encuadre.
- **Compresión de producción (`origo-app/public/videos/pilot/<id>.{mp4,webm,webp}`):**
  - `.mp4`: `960×540` (`lanczos`), `24 fps`, `libx264 -profile:v main -level 3.1 -crf 24 -preset slow -movflags +faststart -pix_fmt yuv420p -an` (**sin audio embebido**, `<= 1024 KB`).
  - `.webm`: `960×540`, `24 fps`, `libvpx-vp9 -crf 34 -b:v 0 -an`.
  - `.webp`: póster en `t=0,2 s`, `960×540`, `-quality 82`.
  - Copia espejo obligatoria en la carpeta de cada ejercicio: `docs/google-flow-pilot/exercises/<NN-id>/<id>-final.mp4` (además de `origo-app/public/videos/pilot/<id>.mp4`).
  - Archivos brutos `exercises/*/raw/*.mp4` están ignorados en `.gitignore`.
- **Integración en ORIGO:**
  - Extraer hoja `3×2` de los timestamps candidatos y calibrar `step_cue_times_sec` (paridad 1-a-1 con `execution_steps`), `duration_sec`, `estimated_size_kb` (`<= 1024`) y `status: 'ready'` en `origo-app/src/data/exerciseVideoManifest.ts`.
  - El reproductor (`ExerciseVisualGuide.tsx`) usa `object-contain` (portrait + `16:9` sin recortes), Fase 1 (`3 s` por paso) → reinicio limpio a `0,0 s` en Fase 2 (`1×`), y Workbox `CacheFirst` (`rangeRequests: true`) fuera del precaché inicial de 15 entradas.
  - Verificar siempre: `npx.cmd tsc --noEmit`, `npm.cmd run typecheck`, `npm.cmd run lint -- --deny-warnings`, `npx.cmd vitest run`, y `npm.cmd run build` en `/`, `/origo-raiz/` y `./`.

---

## 4. Plan de Voz Guía (Pendiente tras cerrar vídeos o en plantilla #01)
- Generar audios separados en **Google AI Studio** (`aistudio.google.com`, en un subagente `browser` independiente con `Model: "flash"`) con **voz masculina sobria en español** (`Charon` / `Orus`).
- **Nunca incrustar la voz en el `.mp4`** (para no romper las pausas de `3 s` de Fase 1 ni distorsionar el `0.5×`): servir clips ligeros sincronizados a Fase 1 con botón opcional `🔊 Voz guía` y caché Workbox offline.
