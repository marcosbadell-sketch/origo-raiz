# Playbook de Prompting en Google Flow y Puerta Gate 0

## 1. Parámetros Oficiales en Google Flow
Proyecto: **`ORIGO RAIZ - Piloto v1.1`** (`https://flow.google.com/project/c56d731b-d59f-4ade-9dfa-00f4f104048a`).

| Tipo | Modo | Modelo | Aspecto | Calidad | Duración | Salidas | Coste |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Vistas 360° / Keyframes** | `Imagen` | `Nano Banana 3` | `16:9` | 2K original | — | **`x1`** | **`0 puntos`** |
| **Vídeo estándar 1 toma** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`10 s`** | **`x1`** | **`30 puntos`** |
| **Vídeo Ida o Retorno** | `Vídeo -> Fotogramas` | `Omni 1.2 Flash` | `16:9` | `720p` | **`5 s`** | **`x1`** | **`15 puntos`** |

> Regla estricta: **NUNCA** usar `x2`/`x3`/`x4` ni lanzar lotes paralelos. Siempre 1 activo por vez y reportar saldo exacto **ANTES → DESPUÉS**.

---

## 2. Plantilla Obligatoria de Validación Gate 0 (Presentar SIEMPRE antes de generar)

Antes de generar cualquier imagen (`0 pts`) o vídeo (`15/30 pts`), presentar al usuario exactamente esta ficha y **esperar su OK explícito**:

```markdown
### Gate 0 — Propuesta de Prompt para Validación (`<NN-id>` — `<Tipo: Vista 360° / Keyframe / Vídeo Ida / Vídeo Completo>`)

- **Arquetipo y guía base:** `<Arquetipo A–F>` · pasos de `<archivo guides/*.ts>`
- **Plan visual y espacial (español):**
  - **Encuadre y pista:** dónde empieza, cuánto recorre (dentro/fuera del tatami) y dónde acaba.
  - **Secuencia biomecánica:** qué hace segundo a segundo y qué fallos evitamos.
  - **Cues Fase 1 previstos:** qué momentos limpios quedarán disponibles para las pausas de 3 s.
- **Configuración en Flow:** `<Imagen Nano Banana 3 | Vídeo Fotogramas Omni 1.2 Flash>` · `16:9` · `<2K | 720p · 5 s/10 s>` · `x1`
- **Activos adjuntos:** `Inicio/Ref = <tarjeta>` · `Fin = <tarjeta o vacío>`
- **Coste y saldo:** `<0 / 15 / 30 puntos>` (`<saldo_antes> → <saldo_despues> puntos`)

**Prompt exacto en inglés para Flow:**
```text
<PROMPT EXACTO AQUÍ>
```

¿Me das tu **OK** a este prompt (o quieres ajustar algo antes de lanzarlo)?
```

---

## 3. Reglas Probadas de Prompting Visual (Lo que Funciona vs. Antipatrones)

### Principios que dan 10/10 a la primera
1. **100 % observable y visual:** describir cámara, luz, postura exacta del cuerpo en el frame inicial, trayectoria espacial concreta con marcas del tatami/suelo y postura final. Cero párrafos filosóficos o sensaciones internas invisibles («siente tu abdomen en 360°»).
2. **Coherencia total con `start-frame.jpg`:** si en `start-frame.jpg` las rodillas ya flotan 3 cm, NO escribir «starts with knees on mat and lifts them». Describir exactamente lo que se ve en el primer fotograma.
3. **Recorridos espaciales explícitos y amplios:** en lugar de «takes short 15 cm steps staying on the mat», escribir referencias espaciales inequívocas:
   - *«Starts at the far LEFT edge of the wide tatami (feet near or just outside the left mat border) and travels roughly 1.3 meters steadily forward across the entire mat until his hands reach the far RIGHT edge (or step cleanly onto the dark floor past the right border).»*
4. **Redacción 100 % POSITIVA en giros complejos (`Prono → Supino` y rotaciones 3D):** evitar largas listas de negaciones (`never... do not...`) porque `Omni 1.2 Flash` puede confundirse y doblar extremidades al revés o hacer morphing espalda↔pecho. Describir con claridad **qué SÍ hace cada segmento** en orden.
5. **Bloqueo explícito de extremidades de soporte:** cuando un brazo o pierna de apoyo debe quedarse quieto (como el brazo izquierdo recto por encima de la cabeza en Hard Rolling), declararlo claramente como ancla inmóvil durante todo el clip.
6. **Usar `Inicio` + `Fin` verificados para desplazamientos reales:** cuando un movimiento debe trasladar el cuerpo de un punto A a un punto B distante (`Leopard Crawl`, `Crab to Panther`, `Hard Rolling Return`), anclar `Inicio` (punto A) y `Fin` (punto B verificado con `compare-keyframes`) hace físicamente imposible que el modelo «marche en el sitio».

### Antipatrones Prohibidos (Aprendidos en Piloto)
- ❌ **Prompts que piden «pasos cortitos» sin `Fin` espacialmente lejano:** provoca «gateo en el sitio» (`Leopard Crawl` v1).
- ❌ **Encerrar al atleta dentro del centro de la esterilla:** produce deslizamientos falsos (*skidding*) para no pisar fuera (`Hard Rolling` v1/v2 en esterilla estrecha).
- ❌ **Ida + Retorno 3D complejo dentro de 1 solo clip de `10 s`:** `Omni` suele fallar el segundo giro haciendo morphing de torso (`Hard Rolling` 10 s inicial). Dividir en `5 s + 5 s`.
- ❌ **Generar un `end-frame` con «reposition 75 cm» sin referencias visuales extremas:** `Nano Banana 3` tiende a mover demasiado poco al sujeto si no se anclan explícitamente **borde izquierdo del frame → borde derecho del frame** (y se comprueba luego con `compare-keyframes`).

---

## 4. Protocolo de Hand-Off ante reCAPTCHA Enterprise (`BOT_CHECK_DETECTED`)
Google Flow coloca el widget invisible de **reCAPTCHA Enterprise** en la esquina inferior derecha junto al botón `→` (`Iniciar generación`).
- Si el subagente `browser` recibe `BOT_CHECK_DETECTED`:
  1. **Detenerse al instante** sin reintentar ni intentar sortear la comprobación.
  2. Comprobar y reportar qué quedó cargado en el compositor (`Inicio`/`Fin`, ajustes y prompt).
  3. Pedir al usuario un único clic manual en **`→` (Generar)** pegando el prompt ya aprobado por Gate 0 (si la caja quedó vacía).
  4. En cuanto el usuario confirme que empezó o terminó el render, el subagente retoma en esa misma pestaña para descargar el archivo 2K/720p y comprobar los créditos exactos.
