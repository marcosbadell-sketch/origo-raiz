---
name: origo-exercise-video-production
description: >-
  Exercise-agnostic production system to direct, prompt, audit, splice, and
  integrate photorealistic biomechanical videos for any ORIGO (RAÍZ) exercise
  (113 catalog exercises and future additions) using Google Flow (Nano Banana 3
  and Omni 1.2 Flash), FFmpeg, and Google AI Studio voiceovers. Activate
  whenever designing, generating, auditing, retrying, or packaging any ORIGO
  character view, keyframe, exercise video, or voice guide.
---

# ORIGO (RAÍZ) — Sistema Escalable de Producción de Vídeos de Ejercicios (`113+`)

Guión maestro agnóstico al ejercicio concreto para diseñar, validar, generar, auditar e integrar vídeos biomecánicos de **cualquier ejercicio presente o futuro** en `origo-app/src/data/guides/*.ts` y `docs/google-flow-pilot/exercises/<NN-id>/` (o futuros lotes de producción).

## Arquitectura de Fuente Única de Verdad (SSOT)

Para impedir divergencias al escalar a `113+` ejercicios:
- **Reglas técnicas, umbrales cuantitativos y plantillas Gate 0:** viven **exclusivamente** en esta skill, en [references/standards.json](./references/standards.json) (leído en tiempo de ejecución por `scripts/audit_clip.py`) y en `references/*.md`.
- **Estado vivo del piloto/lote, libro de créditos verificado y registro de clips:** viven **exclusivamente** en `docs/google-flow-pilot/PLAYBOOK-PRODUCCION.md` (sin duplicar umbrales técnicos).
- **Cierre obligatorio de cada ciclo de ajuste:** tras modificar cualquier umbral, regla o prompt candidato, ejecutar `scripts/audit_clip.py check-sync` (y `check-prompt` cuando exista prompt candidato) para confirmar alineación 100 % entre skill, playbook y script.

## Reglas Inmutables (Aplicables a Cualquier Ejercicio `1..113+`)

1. **Biomecánica sobre encuadre estático:** la postura inicial, secuencia articular y ritmo real definidos en `origo-app/src/data/guides/*.ts` mandan siempre. Jamás acortar zancadas ni encoger un gesto para mantenerse centrado en la esterilla.
2. **Libertad espacial con prioridad dentro del tatami y `Gate 0A` obligatorio por ejercicio (NO masivo):** `start-frame.jpg` define **únicamente** la pose e identidad en `t = 0.0 s`, **nunca un ancla estática**. Priorizar siempre que el desplazamiento se aprecie con claridad **dentro de los márgenes de la esterilla/tatami ancho** (evitando salidas artificiales al suelo exterior si no son necesarias; pisar el suelo técnico oscuro solo cuando la amplitud biomecánica real lo exija). En **todo ejercicio con traslación o desplazamiento**, ejecutar **`Gate 0A` por ejercicio (nunca rehacer de golpe los `start-frame.jpg` existentes)** antes de redactar o aprobar el Gate 0 de vídeo: si `<exercise-dir>/start-frame.jpg` aparece centrado o sin margen útil (`< 50 %` del plano libre en el sentido del recorrido), activar automáticamente la reedición a **`0 puntos`** (`Nano Banana 3`, `16:9`, `x1`) desplazando al atleta al borde de partida adecuado con margen legible en el tatami (y, si aplica en locomoción, **`Gate 0B`**: `end-frame.jpg` en el borde opuesto a `0 pts` validado con `audit_clip.py compare-keyframes`).
3. **Coherencia 360° del personaje:** antes de crear fotogramas clave o vídeos, alinear el ángulo de cámara con la vista correspondiente de [character-bible-360.md](./references/character-bible-360.md) y con la referencia de equipamiento de `docs/google-flow-pilot/references/equipment/`.
4. **Regla general de duración (`2 × 10 s → 20 s` bilateral · `1 × 10 s` o `2 × 5 s → 10 s` simétrico · prohibido `Inicio == Fin`):** **cualquier ejercicio** con repeticiones en dos lados (izquierda y derecha) o recorrido doble diferenciado se produce mediante **dos clips de `10 s` generados 1 a 1 en Flow (`30 + 30 = 60 pts`)** y unidos en postproducción para formar **un vídeo completo de `20 s`** claro y sin comprimir ambos lados en `10 s`. Los ejercicios puramente simétricos usan **1 clip de `10 s` (`30 pts`)** o —en **ejercicios simétricos oscilatorios** que vuelven al punto neutro— **`2 × 5 s → 10 s` (`15 + 15 = 30 pts`, mismo coste)** anclando una **pose pico** en `Gate 0B` (`0 pts`). **Prohibido anclar `Inicio == Fin` (la misma imagen/postura en ambos extremos)** en `Omni 1.2 Flash`: actúa como imán estático y recorta drásticamente la amplitud.
5. **Gate 0 obligatorio antes de cualquier generación:** **NUNCA** lanzar una imagen (`0 pts`) ni un vídeo (`30 pts` por clip) en Google Flow sin validar el prompt con `audit_clip.py check-prompt` (presupuesto **`110–180` palabras** cuando existe `Inicio`, **cero frases de anclaje estático** como *«same position» / «in place» / «stationary» / «centered»*, **vocabulario único de lateralidad** según plano —`near/far` para perfiles y 3/4, o `left/right` anatómico, sin mezclarlos jamás en la misma secuencia—, **acoplamiento de pares diagonales indivisibles** con ritmo de **`3–4` ciclos amplios en `10 s`** en ejercicios contralaterales/cuadrupedia, **sin distancias absolutas rígidas** como `m`/`cm` cuando `Fin` ya está anclado, y presencia obligatoria de secuencia articular, transferencia de peso y apoyos limpios), presentar la **Ficha Gate 0** completa ([prompting-playbook-flow.md](./references/prompting-playbook-flow.md)) y recibir **OK explícito del usuario**.
6. **Generación estricta 1 a 1 (`x1`) y auditoría forense:** generar siempre **1 solo clip cada vez** (`Omni 1.2 Flash`, `16:9`, `720p`, `x1`), reportar créditos verificados **ANTES y DESPUÉS** y ejecutar `audit_clip.py audit` antes de pedir **Gate 2A**. En bilaterales, **Clip 2** nunca se genera hasta que **Clip 1** supere Gate 2A y su propio Gate 0.
7. **Respeto estricto a reCAPTCHA (`BOT_CHECK_DETECTED`):** detenerse al instante sin reintentar ni evadir, aplicando el hand-off en 1 clic descrito en [prompting-playbook-flow.md](./references/prompting-playbook-flow.md).
8. **Compresión `<= 1024 KB` sin audio + copia espejo + invariantes PWA:** cada ejercicio integrado (sea `10 s` o `20 s`) produce `origo-app/public/videos/pilot/<exercise-id>.{mp4,webm,webp}` (`MP4 <= 1024 KB`, `-an`, fuera del precaché PWA de `15` entradas) y copia espejo obligatoria en `<exercise-dir>/<exercise-id>-final.mp4`.

## Referencias Modulares (Lectura bajo demanda)

- **Constantes y umbrales técnicos SSOT:** [standards.json](./references/standards.json)
- **Identidad y Pack de 8 Vistas 360° del personaje:** [character-bible-360.md](./references/character-bible-360.md)
- **Libertad espacial, clasificación bilateral `2 × 10 s → 20 s` y 6 Arquetipos universales:** [biomechanics-and-spatial-rules.md](./references/biomechanics-and-spatial-rules.md)
- **Playbook de prompting `Omni 1.2 Flash` y Plantilla Universal Gate 0:** [prompting-playbook-flow.md](./references/prompting-playbook-flow.md)
- **Auditoría FFmpeg, empalmes `2 × 10 s → 20 s`, compresión y voz guía:** [postproduction-and-integration.md](./references/postproduction-and-integration.md)

## Flujo Universal en 5 Fases (Válido para Cualquier `<exercise-id>`)

### Fase 0 — Inspección SSOT y Clasificación Automática
1. Ejecutar el inspector agnóstico sobre el ejercicio objetivo (lee `origo-app/src/data/guides/*.ts` y `catalog/*.ts`):
   ```powershell
   python ".agents/skills/origo-exercise-video-production/scripts/audit_clip.py" inspect-exercise `
     --exercise-id "<exercise-id>" --output "<scratch_dir>/<exercise-id>_meta.json"
   ```
2. Inspeccionar visualmente `<exercise-dir>/start-frame.jpg` (si existe) para confirmar postura literal, pista disponible en tatami/suelo exterior y anatomía de manos/pulgares/pies.
3. Aplicar el árbol de decisión de [biomechanics-and-spatial-rules.md](./references/biomechanics-and-spatial-rules.md):
   - **Simétrico (`1 × 10 s`, `30 pts`)** vs. **Bilateral (`2 × 10 s → 20 s`, `30 + 30 = 60 pts`)**.
   - **Arquetipo de dirección (`A–F`)**, plano fijo en trípode, vista 360° y equipamiento visible.

### Fase 1 — `Gate 0A` y `Gate 0B` Obligatorios por Ejercicio (`0 puntos`, `Nano Banana 3`, NO masivo)
> **Política estricta bajo demanda:** nunca regenerar de golpe todos los `start-frame.jpg` existentes del catálogo/piloto. `Gate 0A` se evalúa y ejecuta **únicamente sobre el ejercicio activo**, justo antes de redactar o aprobar su Gate 0 de vídeo.

1. **`Gate 0A` — Comprobación y reedición automática de `<exercise-dir>/start-frame.jpg`:** en **todo ejercicio con traslación o desplazamiento**, inspeccionar el encuadre/centrado y el margen útil en el sentido del recorrido, **priorizando que el desplazamiento se aprecie con claridad dentro de los márgenes de la esterilla/tatami** (evitando salidas artificiales al suelo exterior si no son necesarias). Si el atleta está centrado o deja `< 50 %` de pista libre útil, activar automáticamente la reedición/reencuadre de `start-frame.jpg` (`Nano Banana 3`, `16:9`, `x1`, **`0 puntos`**) desplazándolo al borde de partida correcto con margen legible en la esterilla.
2. **`Gate 0B` — Anclaje de llegada o pose pico (`end-frame.jpg` / `peak-*.jpg`, `0 puntos`):** en locomoción donde `Fin = vacío` tienda a retener al atleta en el centro, y en **todo ejercicio simétrico oscilatorio** (para cumplir **`Inicio ≠ Fin`** sin repetir la misma postura), generar `Gate 0B` en el borde opuesto o en la **pose pico** de máxima amplitud (`Nano Banana 3`, `16:9`, `x1`, **`0 puntos`**).
3. **Aprobación previa obligatoria también en `Gate 0A` / `Gate 0B`:** presentar siempre la Ficha Gate 0 al usuario antes de generar o reeditar cualquier fotograma clave.
4. **Validación cuantitativa antes de vídeo:** para cualquier par `start-frame` + `end-frame`, ejecutar `audit_clip.py compare-keyframes` y validar `border_psnr_db >= 34 dB` y `abs_shift_x_pct >= 25 %` (en locomoción) + revisión anatómica de manos/pulgares/pies antes de pasar a Fase 2 (`Gate 0` de vídeo).

### Fase 2 — Gate 0 Obligatorio de Prompt de Vídeo (1 clip por vez)
1. Redactar el prompt de `10 s` siguiendo [prompting-playbook-flow.md](./references/prompting-playbook-flow.md): **`110–180` palabras** cuando existe `Inicio`, `start-frame.jpg` tratado solo como **`t = 0.0 s`** (sin anclajes posicionales estáticos), `<= 2` negaciones, **un único vocabulario de lateralidad** (`near/far` o `left/right`, sin mezclar en la misma secuencia), **par diagonal indivisible** (mano + pie opuestos despegando, avanzando y apoyando en el mismo instante) con **`3–4` ciclos amplios en `10 s`** en locomoción/cuadrupedia contralateral, **sin distancias absolutas rígidas** de desplazamiento cuando `Fin` (`end-frame.jpg`) esté anclado, y descripción observable de **secuencia articular, transferencia de peso, apoyos limpios y avance/recorrido real**, alineado con `execution_steps` y `step_cue_times_sec`.
2. Verificar automáticamente con:
   ```powershell
   python ".agents/skills/origo-exercise-video-production/scripts/audit_clip.py" check-prompt `
     --file "<exercise-dir>/prompt.txt" --motion-type "<locomotion|dynamic|static>"
   ```
   *(Admite además `--end-anchored` / `--no-end-anchored` —autodetectado desde `# Fin = ...` en el archivo— y `--coordination <auto|contralateral|unilateral|symmetric>`.)*
3. Presentar la **Ficha Universal Gate 0** con el saldo verificado actual desde `PLAYBOOK-PRODUCCION.md` y **DETENERSE hasta obtener OK explícito del usuario**.

### Fase 3 — Generación Controlada 1 a 1 en Google Flow
1. Reutilizar el subagente `browser` (`Model: "flash"`), comprobar **créditos ANTES** y confirmar `Vídeo · Fotogramas · Omni 1.2 Flash · 16:9 · 720p · 10 s · x1` (`30 puntos`).
2. Ante `BOT_CHECK_DETECTED`, ceder el clic de `→` al usuario sin reintentar y retomar la descarga tras el render.
3. Descargar el MP4 `720p Tamaño original` a `<exercise-dir>/raw/<clip>.mp4` y actualizar **créditos DESPUÉS** en `PLAYBOOK-PRODUCCION.md`.

### Fase 4 — Auditoría Forense y Gate 2A
1. Ejecutar `audit_clip.py audit --input <raw.mp4> --out-dir <scratch> --prefix <id>`.
2. Revisar con `read_file` todas las hojas (`2 fps`, `4 fps`, `ghost_start_vs_peak.jpg`, `ghost_start_vs_end.jpg`) y `verdict`:
   - `min_border_psnr_db >= 34 dB` (`camera_lock_ok: true`).
   - En Arquetipo A (locomoción): `peak_travel_x_pct >= 25 %` (`PASS`; `15–24,9 %` `WARN`; `< 15 %` rechazo inmediato `FAIL_STATIC`).
   - Cero morphing, cero patinazo y fidelidad anatómica respecto a `origo-app/src/data/guides/*.ts`.
3. Entregar enlace `/edit/...`, hojas y saldo actualizado para **Gate 2A (OK visual)**. En bilaterales `2 × 10 s → 20 s`, tras aprobar Clip 1 se extrae `f239` si enlaza en continuidad y se repiten Fases 2–4 para Clip 2.

### Fase 5 — Postproducción (`10 s` o `2 × 10 s → 20 s`), Integración y Comprobación Cruzada
1. En bilaterales `2 × 10 s → 20 s`: medir el punto de unión con `audit_clip.py splice-check` (`SSIM >= 0,97` y `PSNR >= 40 dB` → `hard_cut`; salto leve → `xfade 0,12 s`; cambio de lado desde postura neutra → `xfade 0,35 s`).
2. Empaquetar con `audit_clip.py package` ([postproduction-and-integration.md](./references/postproduction-and-integration.md)): produce `.mp4` (`<= 1024 KB`, `960×540`, `24 fps`, `-an`), `.webm`, `.webp`, copia espejo `<exercise-dir>/<exercise-id>-final.mp4` y hoja visual de `step_cue_times_sec`.
3. Actualizar `origo-app/src/data/exerciseVideoManifest.ts`, documentación del ejercicio, `PLAYBOOK-PRODUCCION.md`, `PROGRESS.md` y `CHANGELOG.md` (`## [Sin publicar]`).
4. Ejecutar verificaciones en `origo-app/` (`tsc --noEmit`, `typecheck`, `oxlint --deny-warnings`, `vitest run`, builds `/`, `/origo-raiz/`, `./` verificando `precache 15 entries`) y cerrar con `audit_clip.py check-sync`.

## Script CLI de Soporte (`scripts/audit_clip.py`)
Todos los subcomandos leen sus umbrales desde [references/standards.json](./references/standards.json):
- `inspect-exercise`: lee cualquier ejercicio (`1..113+`) desde `origo-app/src/data/guides/*.ts` y `catalog/*.ts`, infiere esquema simétrico vs. bilateral `2 × 10 s` y sugiere esqueleto de cues.
- `check-prompt`: verifica conteo (`110–180` palabras), negaciones (`<= 2`), ausencia de frases de anclaje posicional estático (`same position`, `in place`, `stationary`, `centered`, etc.), **prohibición de extremos idénticos `Inicio == Fin`** (desde cabecera `# Inicio = ... | Fin = ...`), **vocabulario único de lateralidad** (`near/far` vs. `left/right` sin mezcla ni híbridos), **acoplamiento de pares diagonales indivisibles y cadencia (`3–4` ciclos en `10 s`)** en ejercicios contralaterales, ausencia de **distancias absolutas rígidas** cuando `Fin` está anclado, y presencia obligatoria de mecánica observable (extremidades/apoyos, transferencia de peso y progresión espacial).
- `check-sync`: comprobación cruzada automática entre `standards.json`, skill, `PLAYBOOK-PRODUCCION.md` y prompt candidato.
- `audit`, `compare-keyframes`, `extract-frame`, `splice-check`, `package`: auditoría forense, verificación de keyframes/empalmes y empaquetado final `10 s` o `2 × 10 s → 20 s`.
