---
name: origo-exercise-video-production
description: >-
  Directs, prompts, audits, and integrates photorealistic biomechanical exercise
  videos for ORIGO (RAÍZ) using Google Flow (Nano Banana 3 & Omni 1.2 Flash),
  FFmpeg, and Google AI Studio voiceovers. Activate whenever designing,
  generating, auditing, retrying, or packaging any ORIGO exercise reference
  view, start/end keyframe, pilot video, or voice guide.
---

# ORIGO (RAÍZ) — Producción Audiovisual Biomecánica de Ejercicios

Guión maestro persistente para diseñar, aprobar, generar, auditar e integrar vídeos de ejercicios reales de **ORIGO (RAÍZ)** con calidad biomecánica profesional, libertad de movimiento y cero desperdicio de créditos.

## Reglas Inmutables (No Negociables)

1. **Biomecánica por encima del encuadre estático:** la amplitud anatómica, secuencia articular y ritmo real de `origo-app/src/data/guides/*.ts` mandan siempre. Jamás acortar pasos ni comprimir un gesto para «quedar centrado en la esterilla».
2. **Libertad espacial total (dentro y fuera del tatami):** el tatami técnico ancho es una referencia de confort y amortiguación, **nunca una jaula**. El atleta puede empezar en un borde extremo y acabar en el borde opuesto — e incluso entrar/salir libremente sobre el suelo técnico oscuro del estudio si el ejercicio necesita más recorrido (gateos, transiciones, zancadas laterales, saltos, rodamientos).
3. **Coherencia 360° del Atleta ORIGO:** antes de generar cualquier fotograma clave o vídeo, adjuntar siempre la vista correspondiente del **Pack de 8 Vistas 360°** (`references/character-bible-360.md`) que coincida con el ángulo real de cámara.
4. **Gate 0 obligatorio — Validación previa del usuario en TODOS los prompts:** **NUNCA** generar una imagen (`0 pts`) ni un vídeo (`15/30 pts`) en Google Flow sin presentar antes la **Ficha de Validación de Prompt** (`references/prompting-playbook-flow.md`) y recibir el **OK explícito del usuario**.
5. **Generación estricta de 1 en 1 y auditoría forense:** generar siempre 1 solo activo cada vez (`x1`), reportar créditos **ANTES y DESPUÉS**, auditar con `scripts/audit_clip.py` (`2 fps` + `4 fps` + *ghost overlay* de desplazamiento real) y esperar **Gate 2A (OK visual del usuario)** antes de integrar en la app.
6. **Respeto estricto a reCAPTCHA / bloqueos del navegador:** jamás reintentar a ciegas ni evadir `BOT_CHECK_DETECTED`. Aplicar el hand-off limpio en 1 clic descrito en `references/prompting-playbook-flow.md`.
7. **Copia espejo obligatoria + preservación de invariantes PWA:** todo vídeo integrado se guarda tanto en `origo-app/public/videos/pilot/<id>.{mp4,webm,webp}` (`<= 1024 KB` MP4, sin audio, fuera del precaché inicial de 15 entradas) como en `docs/google-flow-pilot/exercises/<NN-id>/<id>-final.mp4`.

## Referencias Modulares (Lectura bajo demanda)

- **Identidad y Pack de 8 Vistas 360° del personaje:** [character-bible-360.md](./references/character-bible-360.md)
- **Libertad espacial y 6 Arquetipos de Dirección:** [biomechanics-and-spatial-rules.md](./references/biomechanics-and-spatial-rules.md)
- **Playbook Google Flow, Ficha Gate 0 y antipatrones:** [prompting-playbook-flow.md](./references/prompting-playbook-flow.md)
- **Auditoría FFmpeg, empalmes SSIM/PSNR, compresión y voz guía:** [postproduction-and-integration.md](./references/postproduction-and-integration.md)

## Flujo Obligatorio en 5 Fases

### Fase 0 — Lectura SSOT y Clasificación de Arquetipo
1. Leer la guía exacta del ejercicio en `origo-app/src/data/guides/*.ts` (`starting_position`, `execution_steps`, `breathing_and_tempo`, `common_mistakes`) y `origo-app/src/data/exerciseVideoManifest.ts`.
2. Clasificar el ejercicio en uno de los **6 Arquetipos** de [biomechanics-and-spatial-rules.md](./references/biomechanics-and-spatial-rules.md) y definir:
   - Encuadre de cámara fijo en trípode (`wide` si hay desplazamiento o salto) y pista libre real (dentro/fuera del tatami).
   - Recorrido mínimo exigible (ej. `>= 40 %` del ancho del frame en locomoción).
   - Arquitectura de toma: `10 s` continuo (`30 pts`) vs `5 s Ida + 5 s Retorno` (`15 + 15 pts`) y estrategia de 2 lados.
   - Qué vista(s) del Pack 360° ([character-bible-360.md](./references/character-bible-360.md)) y referencia de equipamiento corresponden.

### Fase 1 — Fotogramas Clave (`0 puntos`, `Nano Banana 3`)
1. Si el ejercicio requiere desplazamiento amplio o cambio postural grande, planificar **ambos fotogramas clave** (`start-frame.jpg` en borde/inicio + `end-frame.jpg` en extremo/pico real) a `0 puntos` en `Nano Banana 3` (`16:9`, `x1`).
2. Presentar la **Ficha de Validación Gate 0** al usuario y **esperar su OK** antes de generar cada fotograma.
3. Tras descargar la imagen 2K, ejecutar verificación automática antes de gastar créditos de vídeo:
   ```powershell
   python ".agents/skills/origo-exercise-video-production/scripts/audit_clip.py" compare-keyframes `
     --start "docs/google-flow-pilot/exercises/<NN-id>/start-frame.jpg" `
     --end "docs/google-flow-pilot/exercises/<NN-id>/end-frame.jpg" `
     --out-dir "<scratch_dir>"
   ```
4. Verificar visualmente: (a) cámara y tatami inmóviles (borde/fondo `PSNR >= 34 dB`), (b) desplazamiento real suficiente en el *ghost overlay*, y (c) anatomía perfecta de manos, pulgares, dedos y pies. Obtener OK del usuario antes de pasar a vídeo.

### Fase 2 — Gate 0 Obligatorio de Prompt de Vídeo
1. Redactar el prompt de vídeo siguiendo [prompting-playbook-flow.md](./references/prompting-playbook-flow.md) (100 % visual, observable, positivo, sin contradicciones con `start-frame.jpg` ni `end-frame.jpg`, planificando desde ya los momentos nítidos para los `step_cue_times_sec` de Fase 1).
2. Presentar la **Ficha de Validación Gate 0** completa (resumen en español + activos + coste exacto en créditos + prompt exacto en inglés) y **DETENERSE hasta recibir el OK explícito del usuario**.

### Fase 3 — Generación Controlada 1 a 1 en Google Flow
1. Reutilizar el subagente `browser` (`Model: "flash"`) en `ORIGO RAIZ - Piloto v1.1` (`https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a`).
2. Verificar **créditos ANTES**, confirmar **`Vídeo · Fotogramas · Omni 1.2 Flash · 16:9 · 720p · x1`** y duración exacta (`5 s = 15 pts` o `10 s = 30 pts`).
3. Si aparece `BOT_CHECK_DETECTED`, ceder el clic de `→` al usuario sin reintentar y retomar la descarga cuando finalice el render.
4. Descargar el MP4 `720p Tamaño original` a `docs/google-flow-pilot/exercises/<NN-id>/raw/<archivo>.mp4` y verificar **créditos DESPUÉS**.

### Fase 4 — Auditoría Forense (`2 fps` + `4 fps` + Desplazamiento) y Gate 2A
1. Ejecutar:
   ```powershell
   python ".agents/skills/origo-exercise-video-production/scripts/audit_clip.py" audit `
     --input "docs/google-flow-pilot/exercises/<NN-id>/raw/<archivo>.mp4" `
     --out-dir "<scratch_dir>" --prefix "<NN-id>"
   ```
2. Inspeccionar con `read_file` **TODAS** las hojas generadas (`2 fps`, `4 fps`, y el *ghost overlay* `start_vs_mid` / `start_vs_end`) más el informe JSON de desplazamiento:
   - Cero morphing, cero deslizamiento/patinazo, cero gateo en el sitio.
   - Si falla cualquier criterio biomecánico: **rechazar de inmediato**, explicar exactamente qué falló y proponer corrección (pasando de nuevo por Gate 0).
3. Si pasa la auditoría técnica, compartir el enlace `/edit/...` de Flow, las hojas de auditoría y el saldo actualizado para **Gate 2A (OK visual del usuario)**. Nunca comprimir ni integrar antes de esa aprobación.

### Fase 5 — Postproducción, Integración y Verificación Obligatoria
1. Si el vídeo une 2 partes (`Ida + Retorno`), verificar primero el corte con `splice-check` (`SSIM >= 0,97` y `PSNR >= 40 dB` → corte seco al fotograma sin duplicar; si hay salto leve, micro-xfade `0,12 s`).
2. Empaquetar con `scripts/audit_clip.py package` (detalles en [postproduction-and-integration.md](./references/postproduction-and-integration.md)):
   - Genera `origo-app/public/videos/pilot/<id>.{mp4,webm,webp}` (`MP4 <= 1024 KB`, `960×540`, `24 fps`, `+faststart`, `-an`).
   - Guarda la copia espejo obligatoria en `docs/google-flow-pilot/exercises/<NN-id>/<id>-final.mp4`.
   - Extrae la hoja de cues para verificar visualmente cada timestamp de `step_cue_times_sec`.
3. Actualizar `exerciseVideoManifest.ts` (`status: 'ready'`, `duration_sec`, `step_cue_times_sec`, `estimated_size_kb <= 1024`), `exercises/<NN-id>/{README.md,prompt.txt}`, `docs/google-flow-pilot/README.md`, `PROGRESS.md` y `CHANGELOG.md` (`## [Sin publicar]`).
4. Ejecutar todas las comprobaciones obligatorias en `origo-app/`:
   - `npx.cmd tsc --noEmit`
   - `npm.cmd run typecheck`
   - `npm.cmd run lint -- --deny-warnings`
   - `npx.cmd vitest run`
   - `npm.cmd run build` en `/`, `/origo-raiz/` y `./` (verificando `precache 15 entries` sin vídeos).
5. Hacer commit atómico en `feat/v1.1-video-pilot`.

## Script CLI de Soporte (`scripts/audit_clip.py`)

Subcomandos disponibles (todos escriben resultados a ficheros + resumen breve JSON en disco):
- `audit`: hojas `2 fps`, `4 fps`, *ghost overlays* (`start vs mid` / `start vs end`) y métrica cuantitativa de desplazamiento del sujeto + quietud de bordes.
- `compare-keyframes`: *ghost overlay* 50/50 entre `start-frame.jpg` y `end-frame.jpg` + `PSNR` de fondo/bordes + zoom automático de manos/pies opcional.
- `extract-frame`: extrae fotograma exacto `N` en JPEG calidad máxima (`-q:v 1`) para anclar retornos.
- `splice-check`: calcula `SSIM`/`PSNR` del empalme y genera tira `24 fps` de 8 fotogramas consecutivos.
- `package`: comprime `.mp4` (`<= 1024 KB`), `.webm`, `.webp`, guarda copia espejo `<id>-final.mp4` y renderiza hoja de cues de Fase 1.

## Errores Frecuentes a Evitar
- Aprobar un clip mirando solo un muestreo escaso del `.mp4` (ocultó un morphing de `0,25 s` en Vídeo #01).
- Dejar `Fin` vacío en ejercicios de locomoción con prompts conservadores («pasos cortos de 15 cm»): provoca gateo en el sitio (Vídeo #02 intento 1).
- Forzar al atleta a quedarse dentro del centro de la esterilla cuando el gesto exige cruzarla entera o pisar fuera.
- Lanzar cualquier generación sin pasar antes la Ficha Gate 0 al usuario.
