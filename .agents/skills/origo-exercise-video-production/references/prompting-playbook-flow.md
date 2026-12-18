# Playbook General de Prompting (`Omni 1.2 Flash`) y Plantilla Universal Gate 0

> Constantes oficiales, patrones de anclaje estático prohibidos y pilares cinemáticos centralizados en [standards.json](./standards.json) y validados automáticamente por `scripts/audit_clip.py check-prompt` y `check-sync`. Aplicable a **todos los ejercicios (`1..113+`)** de `origo-app/src/data/guides/*.ts`.

## 1. Parámetros Oficiales en Google Flow

| Tipo de activo | Modo | Modelo | Aspecto | Calidad | Duración | Salidas | Coste |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Vistas 360° / Keyframes** | `Imagen` | `Nano Banana 3` | `16:9` | 2K original | — | **`x1`** | **`0 puntos`** |
| **Ejercicio simétrico (`1 × 10 s`)** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`10 s`** | **`x1`** | **`30 puntos`** |
| **Simétrico oscilatorio (`2 × 5 s → 10 s`)** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`5 s` + `5 s`** (1 a 1, `Inicio ≠ Fin`) | **`x1`** | **`15 + 15 = 30 puntos`** |
| **Ejercicio bilateral (`2 × 10 s → 20 s`)** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`10 s` + `10 s`** (1 a 1) | **`x1`** | **`30 + 30 = 60 puntos`** |

> Reglas inmutables: **NUNCA** usar `x2`/`x3`/`x4`, **NUNCA** lanzar Clip 2 antes de auditar y aprobar Clip 1 en Gate 2A, y tomar siempre el saldo verificado **ANTES → DESPUÉS** desde `docs/google-flow-pilot/PLAYBOOK-PRODUCCION.md`.

---

## 2. Reglas Universales de Redacción de Prompts cuando Existe `Inicio` (`start-frame.jpg`)

### A. `start-frame.jpg` es solo `t = 0.0 s` — NUNCA un ancla posicional estática
Cuando `Inicio = start-frame.jpg` está adjuntado en `Vídeo -> Fotogramas`:
- La imagen **ya fija** la identidad del atleta (`torso desnudo`, pantalón corto grafito mate con ribete ámbar sutil, descalzo), el equipamiento, el estudio `#161618` y la pose instantánea únicamente en **`t = 0.0 s`**.
- **Prohibido** reforzar la foto como una jaula estática (*«matching the start frame»*, *«exact same position»*, *«centered»*, *«stationary»*, *«in place»*): esas fórmulas disparan el sesgo de centrado de `Omni 1.2 Flash` y convierten locomociones reales en amagos o microajustes en el sitio.
- **Prohibido anclar `Inicio == Fin` (la misma imagen/postura en ambos extremos):** en clips dinámicos/de locomoción, dos fotogramas idénticos en `Inicio` y `Fin` bloquean la amplitud en `Omni 1.2 Flash` (micro-oscilación estática). En ejercicios oscilatorios que vuelven al neutro, generar **`Gate 0B` de pose pico (`0 pts`)** y dividir en **`2 × 5 s → 10 s`** (`15 + 15 = 30 pts`, `neutro → pico` y `pico → neutro`). Validado por `audit_clip.py check-prompt`.
- **`Gate 0A` previo y por ejercicio (NO masivo):** en todo ejercicio con traslación o desplazamiento, **antes de redactar o aprobar Gate 0 de vídeo**, revisar `<exercise-dir>/start-frame.jpg` únicamente para ese ejercicio (sin rehacer de golpe los existentes). Priorizar que el desplazamiento se aprecie con claridad **dentro de los márgenes de la esterilla/tatami** (evitando salidas artificiales al suelo exterior si no son necesarias). Si el atleta está centrado o deja `< 50 %` de pista útil, activar automáticamente `Gate 0A` (`Nano Banana 3`, `16:9`, `x1`, **`0 puntos`**) desplazándolo al borde de partida correcto con margen legible en la esterilla; y, si aplica en locomoción, **`Gate 0B`** (`end-frame.jpg` en el borde opuesto a `0 pts`) validando el par con `audit_clip.py compare-keyframes`.

### B. Presupuesto estricto: `110–180 palabras`
- **1 frase breve de arranque en `t = 0.0 s` (~20–30 palabras):** plano fijo en trípode + orientación/postura instantánea en `t = 0.0 s`.
- **~80 % del presupuesto (~90–150 palabras):** cinemática observable pura — **secuencia articular, transferencia de peso, despegue y apoyo limpio de extremidades, propulsión del tronco sobre los apoyos fijos e hitos espaciales reales**.
- Validar siempre con `audit_clip.py check-prompt --motion-type <locomotion|dynamic|static>` antes de presentar Gate 0.

### C. Paridad instantánea con `start-frame.jpg` en `t = 0.0 s` y Vocabulario Único de Lateralidad
Inspeccionar siempre `<exercise-dir>/start-frame.jpg` antes de redactar:
- Confirmar la altura/apoyo literal visible en `t = 0.0 s` (p. ej. si las rodillas ya flotan justo sobre la esterilla, arrancar desde esa suspensión sin pedir despegarlas desde el suelo).
- **Vocabulario único de lateralidad por plano de cámara (obligatorio):** elegir **un único sistema de referencia** para nombrar las extremidades en todo el prompt, **prohibiendo mezclarlos en la misma secuencia** (ni siquiera en etiquetas compuestas como *«near right hand»* o *«far left foot»*):
  - **Perfiles 90° y vistas 3/4 → sistema `near/far` (perspectiva de cámara):** `near hand`, `far hand`, `near palm`, `far palm`, `near foot`, `far foot`, `near forefoot`, `far forefoot`, `near knee`, `far knee` (o `foreground/background`). Evita que `Omni 1.2 Flash` confunda izquierda/derecha anatómica con plano cercano/lejano y derive en pasos ipsilaterales.
  - **Vistas frontales o posteriores puras (0° / 180°) → sistema `left/right` anatómico:** `left hand`, `right hand`, `left foot`, `right foot`, etc.
  - *(Nota: las referencias puramente espaciales del tatami o encuadre —como `left side of the wide tatami`, `facing right` o `right mat margin`— no nombran extremidades y se permiten junto a `near/far`.)*
- **Documentar la correspondencia anatómica en español dentro de la Ficha Gate 0** (nunca mezclarla dentro del prompt en inglés). Validado automáticamente por `audit_clip.py check-prompt`.

### D. Mecánica Observable, Acoplamiento Diagonal y Distancias cuando `Fin` está Anclado (`<= 2` negaciones)
Todo prompt de ejercicio dinámico o de locomoción debe expresar de forma **100 % observable y positiva** los 3 pilares cinemáticos verificados por `audit_clip.py check-prompt`:
1. **Extremidades y apoyos concretos:** qué mano(s), pie(s), rodilla(s), cadera u hombros soportan carga y cuáles se desplazan (siempre con un único sistema de lateralidad).
2. **Transferencia de peso y ciclo de apoyo real:** *«shifts weight onto... lifts... reaches forward... plants firmly... propels/pulls torso and hips forward over the supporting hand and foot»* — describir cómo el cuerpo pasa **por encima del apoyo fijo** (eliminando el efecto cinta de correr y el patinazo *skidding*).
3. **Progresión espacial continua (en locomoción y desplazamientos):** cruce real de un borde al borde opuesto **priorizando mantenerse con claridad dentro de los márgenes del tatami** (evitando salidas artificiales si no son necesarias, y usando el suelo oscuro exterior solo si la amplitud biomecánica real lo exige), sin pausas rígidas ni encajonamiento en el centro.
4. **Acoplamiento de pares diagonales indivisibles y ritmo (`3–4` ciclos en `10 s`):** en ejercicios con coordinación contralateral (gateos, marchas, cuadrupedia dinámica), describir cada paso como un **par diagonal indivisible** (mano + pie opuestos levantando, avanzando y apoyando **en el mismo instante**, p. ej. *«lifting his near hand and far foot at the exact same instant... planting them simultaneously»*), manteniendo un ritmo realista de **`3–4` ciclos amplios en `10 s`** en lugar de comprimir demasiadas zancadas. Si `Inicio` y `Fin` comparten postura simétrica alineada, preferir un número par (`4` ciclos) para cerrar sin reajustes.
5. **Sin distancias absolutas rígidas cuando `Fin` (`end-frame.jpg`) ya está anclado:** cuando el clip adjunte `Fin`, **prohibido incluir distancias absolutas rígidas de recorrido o zancada** (`~1.4 m`, `~30 cm`, `20 cm`, etc.) que entren en conflicto con la geometría real entre ambos fotogramas clave y provoquen frenazos o reajustes forzados. Usar únicamente referencias espaciales relativas/proporcionales (*«across the tatami toward the opposite margin»*, *«steady broad reach»*, *«barely above the mat»*). Validado automáticamente por `audit_clip.py check-prompt` (`--end-anchored` o autodetección desde `# Fin = ...`).

### E. Estructura Temporal Estándar en 3 Bloques (`10 s`) Alineada con `step_cue_times_sec`

1. **Plantilla para Clip Simétrico (`1 × 10 s`, ciclo completo):**
   - **Bloque 1 (`0.0s–0.6s`):** transferencia de peso inicial desde `t = 0.0 s` iniciando el gesto.
   - **Bloque 2 (`0.6s–5.4s`):** ejecución articular completa hasta el pico técnico o máxima amplitud.
   - **Bloque 3 (`5.4s–10.0s`):** retorno controlado y apoyo estable final.
2. **Plantilla para Clip Bilateral (`2 × 10 s → 20 s` — Clip 1 de 2 y Clip 2 de 2):**
   - **Bloque 1 (`0.0s–0.6s`):** transferencia de peso inicial desde `t = 0.0 s` (`start-frame.jpg` en Clip 1; postura neutra o `f239` de Clip 1 en Clip 2).
   - **Bloque 2 (`0.6s–9.4s`):** ejecución amplia, fluida y sin prisas de **un único lado (Sub-patrón B1)** o **un único sentido de avance/retroceso (Sub-patrón B2)** detallando apoyos, transferencia de peso y progresión espacial real de borde a borde.
   - **Bloque 3 (`9.4s–10.0s`):** apoyo limpio y estable en el punto de llegada para permitir empalme sin cortes con el otro clip.

### F. Catálogo Universal de Antipatrones Prohibidos (Verificados por `audit_clip.py check-prompt`)
| Antipatrón prohibido | Fallo biomecánico en `Omni 1.2 Flash` | Corrección obligatoria |
| :--- | :--- | :--- |
| Anclar `Inicio == Fin` con la misma postura/imagen en un clip dinámico | Actúa como imán estático: `Omni 1.2 Flash` apenas oscila unos centímetros y no alcanza el pico biomecánico | **Prohibido `Inicio == Fin`**: generar `Gate 0B` de **pose pico** (`0 pts`) y usar **`2 × 5 s → 10 s`** (`15 + 15 = 30 pts`) con doble `hard_cut` |
| Usar *«exact same position»*, *«same position»*, *«in place»*, *«stationary»*, *«centered»* o *«matching the start frame»* | Ancla el cuerpo al fotograma 0 y produce amagos/microajustes en el sitio sin avance real | Tratar la foto solo como `t = 0.0 s` y describir traslación real de borde a borde |
| Decir vagamente *«moves hand and foot together»* sin transferencia de peso ni propulsión del torso | Extremidades que se levantan y bajan en el mismo punto sin desplazar la masa corporal | Describir **transferencia de peso → despegue → alcance → apoyo firme → avance del torso/cadera sobre el apoyo** |
| Partir desde un `start-frame.jpg` con el atleta centrado o pista `< 50 %` | Recorrido recortado; el modelo frena y rebota hacia el centro | **Reedición obligatoria de `start-frame.jpg`** desde el borde de salida (`0 pts`, Gate 0) y, si locomoción lo exige, `Fin = end-frame.jpg` en borde opuesto (`0 pts`) validado con `compare-keyframes` |
| Apelmazar dos lados o ida+vuelta en `10 s` | Movimientos atropellados o incompletos | Aplicar regla bilateral **`2 × 10 s → 20 s`** (1 clip por lado o sentido) |
| Mezclar sistemas de lateralidad (*«near right hand»*, *«far left foot»*, o combinar `near` con `left` en extremidades del mismo prompt) | Confunde plano cercano/lejano con izquierda/derecha anatómica y provoca marcha ipsilateral o cruces falsos | Elegir **un único sistema** por prompt (`near/far` en perfil/3/4, o `left/right` en frontal/posterior) sin híbridos |
| Comprimir `5+` zancadas o no acoplar el par diagonal en `10 s` | Pasos acelerados, escalonados o del mismo lado | Describir cada paso como **par diagonal indivisible** (al mismo instante) con **`3–4` ciclos amplios en `10 s`** |
| Incluir distancias absolutas rígidas (`~1.4 m`, `~30 cm`) cuando `Fin` (`end-frame.jpg`) ya está anclado | Conflicto entre la distancia pedida y el pixel real de `Fin`, generando microajustes forzados o frenazos | Omitir distancias absolutas cuando `Fin` está anclado; usar hitos relativos al tatami y a los fotogramas clave |
| Superar `180` palabras o acumular `> 2` negaciones (`zero...`, `never...`, `without moving`, `short 15 cm`) | Congela extremidades de apoyo o provoca morphing / patinazo | Presupuesto **`110–180` palabras** validado por `check-prompt`, `<= 2` negaciones y redacción positiva |

---

## 3. Plantilla Universal Reutilizable de Ficha Gate 0 (Cualquier `<NN-id>`)

Presentar **siempre** esta ficha rellena al usuario y esperar su **OK explícito** antes de generar cualquier activo:

```markdown
### Gate 0 — Ficha de Validación de Prompt (`<NN-id>` — `<Tipo: Vista 360° | Gate 0A Start-Frame | Gate 0B End-Frame | Simétrico 1×10 s | Bilateral Clip 1 de 2 (10 s) | Bilateral Clip 2 de 2 (10 s)>`)

- **Guía SSOT y clasificación:** `<origo-app/src/data/guides/<archivo>.ts>` (`<N>` pasos) · `<Arquetipo A–F>` · `<Simétrico 1×10 s | Bilateral 2×10 s → 20 s (Sub-patrón B1/B2)>`
- **Equipamiento visible, `Gate 0A` (revisión/reedición obligatoria del borde de partida por ejercicio, NO masivo) y vista 360°:**
  - Equipamiento real en plano: `<lista desde catalog/*.ts>` + prioridad de recorrido legible dentro de los márgenes del tatami (sin salidas artificiales si no son necesarias; suelo oscuro exterior solo si la amplitud biomecánica lo exige).
  - **`Gate 0A` — Revisión de `<exercise-dir>/start-frame.jpg` (pista libre `>= 50 %`):** `<APTO desde borde de salida con margen legible | ACTIVA GATE 0A: reedición obligatoria a 0 pts en Nano Banana 3 para este ejercicio (NO masivo) porque está centrado o sin margen útil>`.
  - **`Gate 0B` — Anclaje de llegada (`Fin = end-frame.jpg`, `0 pts`):** `<No necesario | Activado en locomoción + validación previa con audit_clip.py compare-keyframes>`.
  - Vista 360° correspondiente (`character-bible-360.md`): `<archivo de vista y estado>`.
  - *(Si aplica reintento)* Diagnóstico previo (`audit_clip.py`): `<métrica/causa>` → `<corrección biomecánica aplicada>`.
- **Plan biomecánico y espacial (español):**
  - **Mecánica observable (transferencia de peso, apoyos y progresión):** cómo carga peso, qué extremidad despega/alcanza/apoya y cómo avanza el tronco de borde a borde (y enlace con Clip 2 si es `2 × 10 s → 20 s`).
  - **Secuencia en 3 bloques (`10 s`):** `0,0–0,6 s` → `0,6–5,4 s` / `0,6–9,4 s` → cierre estable.
  - **Mapa de cues Fase 1 previsto (`step_cue_times_sec` sobre los `10 s` o `20 s` finales):** lista numerada `1..N` en correspondencia 1-a-1 con `step_summaries` de la guía.
  - **Vocabulario de lateralidad y acoplamiento:** `<near/far (perfil/3/4) | left/right (frontal/posterior) | simétrico>` (sin mezcla en el prompt; correspondencia anatómica en español si aplica) · `<si contralateral: par diagonal indivisible, 3–4 ciclos amplios en 10 s>` · `<si Fin anclado: sin distancias absolutas rígidas m/cm>`.
  - **Validación automática previa (`audit_clip.py check-prompt`):** `<W> palabras` (`110–180`), `<K>` negaciones (`<= 2`), `0` anclajes estáticos, lateralidad única (`<near_far|left_right|none>`), `<par diagonal/cadencia OK si contralateral>`, `0` distancias rígidas con `Fin` anclado, `3/3` pilares cinemáticos (`passed: true`).
- **Criterios de auditoría post-render (`standards.json`):** `min_border_psnr_db >= 34 dB`, `<peak_travel_x_pct >= 25 % si Arquetipo A>`, `4 fps` sin morphing ni patinazo, `<empalme SSIM >= 0,97 / PSNR >= 40 dB o xfade 0,35 s si 2×10 s>`.
- **Configuración en Flow:** `Vídeo -> Fotogramas` (o `Imagen`) · **`Omni 1.2 Flash`** (o `Nano Banana 3`) · **`16:9`** · **`720p`** (o `2K`) · **`10 s`** · **`x1`**
- **Activos adjuntos:** `Inicio/Ref = <tarjeta exacta en Flow>` · `Fin = <tarjeta exacta o vacío>`
- **Coste y saldo verificado (`PLAYBOOK-PRODUCCION.md`):** **`<0 | 30 puntos>`** en este paso (`<saldo_antes> → <saldo_despues> puntos`; si es bilateral `2 × 10 s`, coste total previsto del par: `60 puntos`, generando Clip 2 solo tras aprobar Clip 1 en Gate 2A).
- **Plan B (solo si falla la auditoría):** `<ajuste acotado sin improvisar>`.

**Prompt exacto en inglés para Flow (`110–180 palabras`, 100 % observable y positivo):**
```text
<PROMPT EXACTO VALIDADO POR check-prompt>
```

¿Me das tu **OK** a esta Ficha Gate 0 (o quieres ajustar algún detalle antes de tocar Google Flow)?
```

---

## 4. Protocolo de Hand-Off ante reCAPTCHA Enterprise (`BOT_CHECK_DETECTED`)
Google Flow coloca el widget invisible de **reCAPTCHA Enterprise** en la esquina inferior derecha junto al botón `→` (`Iniciar generación`).
- Si el subagente `browser` recibe `BOT_CHECK_DETECTED`:
  1. **Detenerse al instante** sin reintentar ni evadir la comprobación.
  2. Reportar qué quedó cargado en el compositor (`Inicio`/`Fin`, ajustes y prompt).
  3. Pedir al usuario un único clic manual en **`→` (Generar)** (con el prompt aprobado por Gate 0 listo para pegar si la caja quedó vacía).
  4. Al confirmar el usuario, retomar en esa misma pestaña para descargar el archivo 2K/720p y comprobar los créditos exactos.
