# Biomecánica Primero, Libertad Espacial y Regla General Bilateral (`113+` Ejercicios)

> Todos los umbrales numéricos de este documento tienen su fuente única en [standards.json](./standards.json) y son verificados automáticamente por `scripts/audit_clip.py`.

## 1. Manifiesto Universal de Libertad de Movimiento y `start-frame.jpg` como `t = 0.0 s`
1. **El cuerpo manda, el tatami acompaña:** en los `113+` ejercicios del catálogo ORIGO, la amplitud biomecánica real descrita en `origo-app/src/data/guides/*.ts` manda sobre cualquier preferencia estética de permanecer centrado en la esterilla.
2. **`start-frame.jpg` define `t = 0.0 s`, JAMÁS una jaula estática:**
   - El fotograma inicial fija la identidad, el estudio y la pose instantánea en `t = 0.0 s`, pero **NO debe forzar al atleta a quedarse centrado ni pegado a la posición de la foto durante los `10 s`**.
   - **Prioridad espacial (dentro del tatami primero):** en todo ejercicio con traslación o desplazamiento, **priorizar que el desplazamiento se aprecie con claridad dentro de los márgenes de la esterilla/tatami ancho**, partiendo desde el borde de partida con margen legible y avanzando hacia el borde opuesto, **evitando salidas artificiales al suelo exterior si no son necesarias**. Solo usar el suelo técnico oscuro colindante cuando la amplitud biomecánica real del gesto exceda el tatami.
   - **`Gate 0A` obligatorio por ejercicio (NO masivo) antes de vídeo:** antes de redactar o aprobar Gate 0 de vídeo, revisar `<exercise-dir>/start-frame.jpg` **únicamente para el ejercicio en curso** (nunca rehacer de golpe los `start-frame.jpg` existentes). Si el personaje aparece centrado o deja **`< 50 %` de pista libre** en el sentido del recorrido, activar automáticamente **`Gate 0A`**: reeditar/reencuadrar `start-frame.jpg` (`Nano Banana 3`, `16:9`, `x1`, **`0 puntos`**, previa validación Gate 0) desplazándolo al borde de partida correcto con margen legible en la esterilla.
   - **`Gate 0B` — Anclaje de llegada (`end-frame.jpg`, `0 puntos`) cuando el sesgo de centrado lo exija:** en ejercicios de locomoción donde `Fin = vacío` tienda a retener al atleta en el centro, generar también `end-frame.jpg` en el borde opuesto (priorizando quedar con margen legible dentro del tatami, `0 puntos`, previa validación Gate 0) y validar el par con `audit_clip.py compare-keyframes` (`border_psnr_db >= 34 dB` y `abs_shift_x_pct >= 25 %`) antes de lanzar el vídeo.
3. **Biomecánica locomotora, pares diagonales indivisibles y transferencia de peso reales (cero amagos en el sitio):**
   - Todo ejercicio dinámico debe mostrar **transferencia de peso observable**, **despegue limpio de la extremidad que avanza**, **apoyo firme y silencioso en el punto nuevo** y **tracción/propulsión del tronco y la cadera sobre ese apoyo fijo** (impidiendo microajustes en el sitio o patinazos *skidding*).
   - **Acoplamiento de pares diagonales y ritmo en locomoción/cuadrupedia contralateral:** en gateos, marchas y cuadrupedia dinámica con coordinación contralateral, cada paso debe concebirse y describirse como un **par diagonal indivisible** (mano y pie opuestos levantando, avanzando y apoyando **en el mismo instante**, mientras la otra diagonal permanece cargada), con un ritmo realista de **`3–4` ciclos amplios en `10 s`** en lugar de comprimir demasiadas zancadas (usando un número par como `4` cuando inicio y fin comparten postura simétrica alineada).
   - **Vocabulario único de lateralidad por plano de cámara:** elegir **un único sistema de referencia** de extremidades por prompt —`near/far` (perspectiva de cámara) para perfiles 90° y vistas 3/4, o `left/right` anatómico para vistas frontales/posteriores— y **no mezclarlos jamás** en la misma secuencia.
4. **Cámara fija en trípode con encuadre suficiente (*Wide Locked Tripod*):**
   - Cero *pan*, *tilt* o *zoom* (`min_border_psnr_db >= 34 dB` a lo largo de todo el clip).
   - Abrir el encuadre cuanto sea necesario para dar pista real a izquierda/derecha y techo libre suficiente sobre la coronilla en saltos o barras.
5. **Desplazamiento real cuantificado en locomoción:**
   - En ejercicios con traslación horizontal del cuerpo (Arquetipo A), el pico de desplazamiento respecto a `t = 0` debe cumplir **`peak_travel_x_pct >= 25 %`** del ancho del encuadre (**`PASS`**); entre **`15 %` y `24,9 %`** es **`WARN`** (revisión estricta en `4 fps`); por debajo de **`15 %`** es **`FAIL_STATIC`** (rechazo inmediato).

---

## 2. Regla General de Duración y Repeticiones Bilaterales (`1 × 10 s` vs. `2 × 10 s → 20 s`)

Esta regla se aplica de forma uniforme a **cualquier ejercicio presente o futuro** en `origo-app/src/data/guides/*.ts` (verificable con `audit_clip.py inspect-exercise --exercise-id <id>`):

| Clasificación del ejercicio | Criterio objetivo en la guía (`guides/*.ts`) | Estructura en Flow | Vídeo final | Coste base |
| :--- | :--- | :---: | :---: | :---: |
| **Simétrico (1 eje continuo)** | Ambos lados trabajan simultáneamente sin cambio de lado ni retorno a la misma pose con `Fin` idéntico | **`1 × 10 s`** (`x1`, `Inicio ≠ Fin` o `Fin = vacío`) | **`10 s`** | **`30 pts`** |
| **Simétrico oscilatorio (ida y vuelta al neutro)** | Ambos lados trabajan simultáneamente con ida hasta una **pose pico** y vuelta exacta al punto neutro (balanceos, ondas, puentes, flexiones, saltos) | **`Gate 0B` pose pico (`0 pts`) + `2 × 5 s`** (`Inicio ≠ Fin`, 1 clip por vez, `x1`) | **`10 s`** (doble `hard_cut`) | **`30 pts`** (`15 + 15`) |
| **Bilateral (2 lados o 2 sentidos)** | La guía exige repeticiones en **lado derecho e izquierdo** (unilateral, alterno, rotación izq.↔der., zancada/apertura bilateral, extremidad alterna) o **dos recorridos completos** (avance + retroceso) | **`2 × 10 s`** (1 clip por vez, `x1`) | **`20 s`** (unidos en postproducción) | **`60 pts`** (`30 + 30`) |

> **Prohibición estricta `Inicio == Fin` en `Omni 1.2 Flash`:** jamás anclar la misma imagen/postura en `Inicio` y en `Fin` de un mismo clip dinámico. En `Omni 1.2 Flash`, dos extremos idénticos actúan como imán estático y reducen el gesto a micro-oscilaciones de pocos centímetros. Para garantizar rango de movimiento completo y bucle perfecto, dividir el simétrico oscilatorio en **`2 × 5 s → 10 s`** (`Inicio = neutro → Fin = pose pico` y `Inicio = pose pico → Fin = neutro`) usando **`Gate 0B` (`0 pts`)**.

### Dos Sub-patrones de Construcción Bilateral (`2 × 10 s → 20 s`)
- **Sub-patrón B1 — Lado Derecho (`Clip 1: 10 s`) + Lado Izquierdo (`Clip 2: 10 s`):**
  - Para ejercicios unilaterales o alternos por lado (levantamientos, giros en suelo, sentadillas/zancadas laterales, cambios de base 90/90, aperturas torácicas por lado, puentes a una pierna, acarreos asimétricos, mazas/anillas a un brazo).
  - `Clip 1` ejecuta el **lado derecho completo** con calma y retorno a postura neutra; `Clip 2` ejecuta el **lado izquierdo completo** con la misma claridad.
- **Sub-patrón B2 — Recorrido de Ida (`Clip 1: 10 s`) + Recorrido de Regreso (`Clip 2: 10 s`):**
  - Para ejercicios de locomoción/gateo/desplazamiento donde la guía pide encadenar varios pasos adelante (alternando ambos lados en diagonal) y luego invertir el desplazamiento hacia atrás.
  - `Clip 1` avanza de forma unidireccional de extremo a extremo del encuadre (mostrando con amplitud real los pasos de ambos lados sin prisa de giro); `Clip 2` parte del último fotograma inmóvil (`f239`) de `Clip 1` y retrocede hasta `start-frame.jpg`.

> **Disciplina estricta 1 a 1 en todo bilateral:** primero Gate 0 → generación → auditoría `4 fps` → **Gate 2A** de **Clip 1 (`10 s`, `30 pts`)**. **Solo tras aprobar Clip 1** se redacta Gate 0 y se genera **Clip 2 (`10 s`, `30 pts`)**, se audita y se unen ambos en postproducción en **1 vídeo de `20 s`** (`<= 1024 KB`, sin audio).

---

## 3. Los 6 Arquetipos Universales de Dirección (Cobertura de `113+` Ejercicios y `11` Equipamientos)

Clasificar siempre cada ejercicio en uno de estos 6 arquetipos antes de redactar Gate 0:

### Arquetipo A — Locomoción, Gateos y Acarreos
- **Patrón:** desplazamiento horizontal continuo del centro de masa (gateos bajos/cuadrúpedos, marchas de oso/lagarto/mono, transiciones con avance, acarreos de carga irregular, empuje/arrastre de trineo o marchas en cuesta).
- **Cámara y espacio:** perfil lateral 90° o 3/4 amplio en trípode fijo; ejecutar **`Gate 0A` por ejercicio (NO masivo)** para revisar/reeditar `start-frame.jpg` (`0 pts`) y partir desde el borde de salida con **`>= 50 %` de pista libre delante**, priorizando que el recorrido completo se lea con claridad dentro de los márgenes del tatami y evitando salidas artificiales si no son necesarias (usando el suelo oscuro exterior solo si la amplitud real lo pide).
- **Estructura típica:** `2 × 10 s → 20 s` (Sub-patrón B2 avance/retroceso o B1 por lado) o `1 × 10 s` si es desplazamiento estrictamente simétrico en un sentido; exigir `peak_travel_x_pct >= 25 %`. Cuando el sesgo de centrado de `Omni 1.2 Flash` lo haga necesario, activar **`Gate 0B`** anclando `Fin` con **`end-frame.jpg` en el borde opuesto (`0 pts`)** y verificar el par con `audit_clip.py compare-keyframes` antes de gastar créditos de vídeo. En patrones contralaterales, describir cada paso como **par diagonal indivisible** (`3–4` ciclos amplios en `10 s`) usando **vocabulario único de lateralidad** (`near/far` en perfil/3/4) y **omitir distancias absolutas rígidas** (`m`/`cm`) cuando `Fin` ya esté anclado.

### Arquetipo B — Rodamientos 3D y Levantamientos desde Suelo
- **Patrón:** rotaciones completas del tronco (supino↔prono) o levantamientos progresivos suelo→rodilla→de pie con carga o sin carga.
- **Cámara y espacio:** plano 3/4 elevado con pista libre perpendicular al cuerpo para rodar/levantarse sin deslizar artificialmente. En levantamientos suelo → de pie (especialmente con brazo elevado sobre la cabeza), **`Gate 0A`** debe comprobar también **techo libre vertical** suficiente para alojar al atleta completamente de pie con brazo extendido sin recortar la mano ni forzar *zoom out* (y anclar **`Gate 0B` de pose pico de pie** a `0 pts`).
- **Estructura típica:** `2 × 10 s → 20 s` (Sub-patrón B1: Lado Derecho en Clip 1 + Lado Izquierdo en Clip 2; en rotaciones 3D complejas se permite dar la espalda a cámara con rotación continua y redacción 100 % positiva).

### Arquetipo C — Articulación Espinal, Cuadrupedia y Empujes en Suelo
- **Patrón:** flexión/extensión vertebral, balanceos en cuadrupedia, puentes supinos, ondas espinales, flexiones dinámicas, planchas y trabajo sobre paralelas bajas.
- **Cámara y espacio:** perfil lateral 90° (o 3/4 suave) con margen holgado para extensión total de brazos, cabeza y piernas (saliendo del tatami si el despliegue a plancha lo requiere).
- **Estructura típica:** `1 × 10 s` si es simétrico; `2 × 10 s → 20 s` (Sub-patrón B1) si alterna pierna o brazo derecho/izquierdo. En cuadrupedia dinámica contralateral, aplicar la regla de **par diagonal indivisible** (mano y pie opuestos al unísono, `3–4` ciclos amplios en `10 s`) y **vocabulario único de lateralidad** (`near/far` en perfil 90°/3/4).

### Arquetipo D — Movilidad Frontal, Rotaciones de Cadera y Zancadas Laterales
- **Patrón:** cambios de base sentados, sentadillas profundas o laterales, zancadas multidireccionales y aperturas torácicas/de cadera en plano frontal.
- **Cámara y espacio:** plano frontal puro (0°) o frontal-3/4 amplio con libertad explícita para apoyar los pies fuera de los bordes laterales del tatami sobre el suelo oscuro.
- **Estructura típica:** `2 × 10 s → 20 s` (Sub-patrón B1: lado derecho completo + lado izquierdo completo) si es bilateral; `1 × 10 s` si es sentadilla/movilidad simétrica.

### Arquetipo E — Elásticos, Pliométricos y Sprints
- **Patrón:** saltos verticales elásticos, pogos direccionales, saltos horizontales, burpees/sprawls o salidas reactivas.
- **Cámara y espacio:** plano 3/4 o lateral muy amplio con **techo libre generoso** (>= 50 cm sobre la coronilla en el ápice del salto) y zona de aterrizaje limpia.
- **Estructura típica:** `1 × 10 s` si es bilateral simultáneo; `2 × 10 s → 20 s` si trabaja pierna/lado de apoyo alterno.

### Arquetipo F — Suspensión, Barra, Anillas y Aparatos Externos
- **Patrón:** dominadas, cuelgues activos/pasivos, anillas, palo de madera, maza (*clubbell*), cuerda de batalla, carga irregular o escaleras/cuesta.
- **Cámara y espacio:** 3/4 amplio encuadrando **el aparato completo** desde el suelo/tatami hasta por encima de la cabeza o brazo extendido en el punto más alto del recorrido.
- **Estructura típica:** `1 × 10 s` en tracciones/empujes simétricos; `2 × 10 s → 20 s` (Sub-patrón B1) en trabajo unilateral de brazo/pierna (p. ej. maza a una mano, cuelgue asistido unilateral, remo/empuje alterno).
