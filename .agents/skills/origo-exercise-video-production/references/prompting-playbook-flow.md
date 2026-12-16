# Playbook General de Prompting (`Omni 1.2 Flash`) y Plantilla Universal Gate 0

> Constantes oficiales centralizadas en [standards.json](./standards.json) y validadas automáticamente por `scripts/audit_clip.py check-prompt` y `check-sync`. Aplicable a **todos los ejercicios (`1..113+`)** de `origo-app/src/data/guides/*.ts`.

## 1. Parámetros Oficiales en Google Flow

| Tipo de activo | Modo | Modelo | Aspecto | Calidad | Duración | Salidas | Coste |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Vistas 360° / Keyframes** | `Imagen` | `Nano Banana 3` | `16:9` | 2K original | — | **`x1`** | **`0 puntos`** |
| **Ejercicio simétrico (`1 × 10 s`)** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`10 s`** | **`x1`** | **`30 puntos`** |
| **Ejercicio bilateral (`2 × 10 s → 20 s`)** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`10 s` + `10 s`** (1 a 1) | **`x1`** | **`30 + 30 = 60 puntos`** |

> Reglas inmutables: **NUNCA** usar `x2`/`x3`/`x4`, **NUNCA** lanzar Clip 2 antes de auditar y aprobar Clip 1 en Gate 2A, y tomar siempre el saldo verificado **ANTES → DESPUÉS** desde `docs/google-flow-pilot/PLAYBOOK-PRODUCCION.md`.

---

## 2. Reglas Universales de Redacción de Prompts cuando Existe `Inicio` (`start-frame.jpg`)

### A. Presupuesto estricto: `110–180 palabras`
Cuando `Inicio = start-frame.jpg` está adjuntado en `Vídeo -> Fotogramas`, la imagen **ya fija** la identidad del atleta (`torso desnudo`, pantalón corto grafito mate con ribete ámbar sutil, descalzo), el equipamiento, el estudio `#161618` y la iluminación.
- **1 frase breve de anclaje (~25–35 palabras):** cámara fija en trípode + ángulo + confirmación literal de la postura y posición visibles en `start-frame.jpg`.
- **~80 % del presupuesto (~85–145 palabras):** cinemática observable pura — extremidades que se mueven, orden articular, ritmo e **hitos espaciales concretos** en el tatami y/o suelo oscuro exterior.
- Validar siempre con `audit_clip.py check-prompt` antes de mostrar Gate 0.

### B. Paridad estricta con `start-frame.jpg` (Cero contradicciones)
Inspeccionar siempre `<exercise-dir>/start-frame.jpg` antes de redactar:
- Describir el estado **literal** del fotograma 0 (altura real de rodillas/cadera, manos apoyadas o elevadas, posición exacta en el tatami). Nunca pedir una transición desde un estado que no existe en `start-frame.jpg`.
- Referirse siempre a las extremidades según la **perspectiva real de cámara** (*near right / far left*, etc.) para evitar cruces erróneos.

### C. Redacción 100 % positiva (`<= 2` negaciones máximo) y libertad espacial
- **Prohibido encadenar negaciones o restricciones rígidas** (`zero...`, `never...`, `do not...`, `short 15 cm`, pausas estáticas largas): en `Omni 1.2 Flash` sobre-anclan el cuerpo al fotograma inicial, congelan apoyos o inducen morphing en giros 3D.
- **Describir en positivo la calidad del gesto:** trayectoria fluida, plano horizontal/vertical estable, coordinación contralateral o secuencial clara, y aterrizaje suave.
- **Declarar libertad espacial cuando exista traslación o apertura:** autorizar explícitamente alcanzar los bordes del tatami y pisar el suelo oscuro técnico exterior si la amplitud natural del gesto lo pide (evita patinazos artificiales *skidding*).

### D. Estructura Temporal Estándar en 3 Bloques (`10 s`) Alineada con `step_cue_times_sec`

1. **Plantilla para Clip Simétrico (`1 × 10 s`, ciclo completo):**
   - **Bloque 1 (`0.0s–0.8s`):** arranque limpio desde el estado literal de `start-frame.jpg` (ancla los cues iniciales de postura).
   - **Bloque 2 (`0.8s–5.4s`):** fase principal completa hasta el pico técnico o punto de máxima amplitud (ancla los cues intermedios).
   - **Bloque 3 (`5.4s–10.0s`):** retorno controlado y asentamiento estable en la postura base (ancla los cues de vuelta/cierre).
2. **Plantilla para Clip Bilateral (`2 × 10 s → 20 s` — Clip 1 de 2 y Clip 2 de 2):**
   - **Bloque 1 (`0.0s–0.8s`):** arranque sereno desde el fotograma inicial del clip (`start-frame.jpg` en Clip 1; postura neutra o `f239` de Clip 1 en Clip 2).
   - **Bloque 2 (`0.8s–9.2s`):** ejecución amplia, pausada y completa de **un único lado (Sub-patrón B1)** o **un único sentido de recorrido (Sub-patrón B2)** hasta su hito espacial inequívoco, sin prisa ni compresión.
   - **Bloque 3 (`9.2s–10.0s`):** asentamiento estable y limpio en la postura final para garantizar un empalme invisible (`f239 ↔ f0` o crossfade `0,35 s`) con el otro clip.

### E. Catálogo Universal de Antipatrones Prohibidos
| Antipatrón | Fallo que provoca en `Omni 1.2 Flash` | Corrección estándar |
| :--- | :--- | :--- |
| Apelmazar ambos lados (o ida+giro+vuelta) en `10 s` | Movimientos apresurados, incompletos o congelados | Aplicar regla bilateral **`2 × 10 s → 20 s`** (1 clip por lado o sentido) |
| Superar `180` palabras o acumular `> 2` negaciones | Sobre-ancla a `start-frame.jpg`, congela apoyos o genera morphing | Presupuesto **`110–180` palabras** validado por `check-prompt` y redacción positiva |
| Contradecir la postura de `start-frame.jpg` | Salto inicial brusco o doble postura en `0–1 s` | Verificar `<exercise-dir>/start-frame.jpg` y describir exactamente lo visible |
| Exigir «quedarse dentro del tatami» en gestos amplios | Patinazo lateral (*skidding*) o pasos microscópicos | Dar permiso explícito para cruzar bordes y pisar el suelo oscuro del estudio |

---

## 3. Plantilla Universal Reutilizable de Ficha Gate 0 (Cualquier `<NN-id>`)

Presentar **siempre** esta ficha rellena al usuario y esperar su **OK explícito** antes de generar cualquier activo:

```markdown
### Gate 0 — Ficha de Validación de Prompt (`<NN-id>` — `<Tipo: Vista 360° | Keyframe | Simétrico 1×10 s | Bilateral Clip 1 de 2 (10 s) | Bilateral Clip 2 de 2 (10 s)>`)

- **Guía SSOT y clasificación:** `<origo-app/src/data/guides/<archivo>.ts>` (`<N>` pasos) · `<Arquetipo A–F>` · `<Simétrico 1×10 s | Bilateral 2×10 s → 20 s (Sub-patrón B1/B2)>`
- **Equipamiento visible y paridad inicial:**
  - Equipamiento real en plano: `<lista desde catalog/*.ts>` + libertad de uso del suelo técnico oscuro exterior si aplica.
  - Estado literal visible en `<exercise-dir>/start-frame.jpg`: `<posición en tatami, orientación, altura/apoyo de extremidades, anatomía de manos/pulgares/pies>`.
  - Vista 360° correspondiente (`character-bible-360.md`): `<archivo de vista y estado>`.
  - *(Si aplica reintento)* Diagnóstico previo (`audit_clip.py`): `<métrica/causa>` → `<corrección aplicada>`.
- **Plan biomecánico y espacial (español):**
  - **Recorrido y libertad espacial:** punto de salida, hito espacial de llegada (borde opuesto del tatami o suelo oscuro exterior) y enlace con Clip 2 si es bilateral (`2 × 10 s → 20 s`).
  - **Secuencia en 3 bloques (`10 s`):** `0,0–0,8 s` → `0,8–5,4 s` / `0,8–9,2 s` → cierre estable.
  - **Mapa de cues Fase 1 previsto (`step_cue_times_sec` sobre los `10 s` o `20 s` finales):** lista numerada `1..N` en correspondencia 1-a-1 con `step_summaries` de la guía.
- **Validación automática previa (`audit_clip.py check-prompt`):** `<W> palabras` (presupuesto `110–180`), `<K>` negaciones (`<= 2`), `passed: true`.
- **Criterios de auditoría post-render (`standards.json`):** `min_border_psnr_db >= 34 dB`, `<peak_travel_x_pct >= 25 % si Arquetipo A>`, `4 fps` sin morphing ni patinazo, `<empalme SSIM >= 0,97 / PSNR >= 40 dB o xfade 0,35 s si 2×10 s>`.
- **Configuración en Flow:** `Vídeo -> Fotogramas` (o `Imagen`) · **`Omni 1.2 Flash`** (o `Nano Banana 3`) · **`16:9`** · **`720p`** (o `2K`) · **`10 s`** · **`x1`**
- **Activos adjuntos:** `Inicio/Ref = <tarjeta exacta en Flow>` · `Fin = <tarjeta exacta o vacío>`
- **Coste y saldo verificado (`PLAYBOOK-PRODUCCION.md`):** **`<0 | 30 puntos>`** en este paso (`<saldo_antes> → <saldo_despues> puntos`; si es bilateral `2 × 10 s`, coste total previsto del par: `60 puntos`, generando Clip 2 solo tras aprobar Clip 1 en Gate 2A).
- **Plan B (solo si falla la auditoría):** `<ajuste acotado sin improvisar>`.

**Prompt exacto en inglés para Flow (`110–180 palabras`, 100 % observable y positivo):**
```text
<PROMPT EXACTO VALIDADO POR check-prompt>
```

¿Me das tu **OK** a esta Ficha Gate 0 (o quieres ajustar algún detalle antes de abrir Google Flow)?
```

---

## 4. Protocolo de Hand-Off ante reCAPTCHA Enterprise (`BOT_CHECK_DETECTED`)
Google Flow coloca el widget invisible de **reCAPTCHA Enterprise** en la esquina inferior derecha junto al botón `→` (`Iniciar generación`).
- Si el subagente `browser` recibe `BOT_CHECK_DETECTED`:
  1. **Detenerse al instante** sin reintentar ni evadir la comprobación.
  2. Reportar qué quedó cargado en el compositor (`Inicio`/`Fin`, ajustes y prompt).
  3. Pedir al usuario un único clic manual en **`→` (Generar)** (con el prompt aprobado por Gate 0 listo para pegar si la caja quedó vacía).
  4. Al confirmar el usuario, retomar en esa misma pestaña para descargar el archivo 2K/720p y comprobar los créditos exactos.
