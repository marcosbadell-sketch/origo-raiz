# Biomecánica Primero, Libertad Espacial y Regla General Bilateral (`113+` Ejercicios)

> Todos los umbrales numéricos de este documento tienen su fuente única en [standards.json](./standards.json) y son verificados automáticamente por `scripts/audit_clip.py`.

## 1. Manifiesto Universal de Libertad de Movimiento
1. **El cuerpo manda, el tatami acompaña:** en los `113+` ejercicios del catálogo ORIGO, la amplitud biomecánica real descrita en `origo-app/src/data/guides/*.ts` manda sobre cualquier preferencia estética de permanecer centrado en la esterilla.
2. **Libertad explícita sobre tatami ancho y suelo técnico oscuro:**
   - En cualquier ejercicio con desplazamiento, zancada amplia, rodamiento o transición, el atleta puede **empezar en un borde extremo del tatami (o en el suelo oscuro colindante)** y **terminar en el borde opuesto o salir limpiamente fuera del tatami** si la amplitud natural del gesto lo pide.
   - Nunca encerrar el movimiento dentro del centro del tatami ni incentivar patinazos (*skidding*) artificiales.
3. **Cámara fija en trípode con encuadre suficiente (*Wide Locked Tripod*):**
   - Cero *pan*, *tilt* o *zoom* (`min_border_psnr_db >= 34 dB` a lo largo de todo el clip).
   - Abrir el encuadre cuanto sea necesario para dar pista real a izquierda/derecha y techo libre suficiente sobre la coronilla en saltos o barras.
4. **Desplazamiento real cuantificado en locomoción:**
   - En ejercicios con traslación horizontal del cuerpo (Arquetipo A), el pico de desplazamiento respecto a `t = 0` debe cumplir **`peak_travel_x_pct >= 25 %`** del ancho del encuadre (**`PASS`**); entre **`15 %` y `24,9 %`** es **`WARN`** (revisión estricta en `4 fps`); por debajo de **`15 %`** es **`FAIL_STATIC`** (rechazo inmediato).

---

## 2. Regla General de Duración y Repeticiones Bilaterales (`1 × 10 s` vs. `2 × 10 s → 20 s`)

Esta regla se aplica de forma uniforme a **cualquier ejercicio presente o futuro** en `origo-app/src/data/guides/*.ts` (verificable con `audit_clip.py inspect-exercise --exercise-id <id>`):

| Clasificación del ejercicio | Criterio objetivo en la guía (`guides/*.ts`) | Estructura en Flow | Vídeo final | Coste base |
| :--- | :--- | :---: | :---: | :---: |
| **Simétrico (1 eje)** | Ambos lados del cuerpo trabajan de forma simultánea/idéntica sin cambio de lado ni dos sentidos independientes | **`1 × 10 s`** (`x1`) | **`10 s`** | **`30 pts`** |
| **Bilateral (2 lados o 2 sentidos)** | La guía exige repeticiones en **lado derecho e izquierdo** (unilateral, alterno, rotación izq.↔der., zancada/apertura bilateral, extremidad alterna) o **dos recorridos completos** (avance + retroceso) | **`2 × 10 s`** (1 clip por vez, `x1`) | **`20 s`** (unidos en postproducción) | **`60 pts`** (`30 + 30`) |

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
- **Cámara y espacio:** perfil lateral 90° o 3/4 amplio en trípode fijo, saliendo cerca de un borde extremo con pista generosa hasta el borde opuesto y permiso explícito para rebasar el tatami sobre el suelo oscuro.
- **Estructura típica:** `2 × 10 s → 20 s` (Sub-patrón B2 avance/retroceso o B1 por lado) o `1 × 10 s` si es desplazamiento estrictamente simétrico en un sentido; exigir `peak_travel_x_pct >= 25 %`.

### Arquetipo B — Rodamientos 3D y Levantamientos desde Suelo
- **Patrón:** rotaciones completas del tronco (supino↔prono) o levantamientos progresivos suelo→rodilla→de pie con carga o sin carga.
- **Cámara y espacio:** plano 3/4 elevado con pista libre perpendicular al cuerpo para rodar/levantarse sin deslizar artificialmente.
- **Estructura típica:** `2 × 10 s → 20 s` (Sub-patrón B1: Lado Derecho en Clip 1 + Lado Izquierdo en Clip 2; en rotaciones 3D complejas se permite dar la espalda a cámara con rotación continua y redacción 100 % positiva).

### Arquetipo C — Articulación Espinal, Cuadrupedia y Empujes en Suelo
- **Patrón:** flexión/extensión vertebral, balanceos en cuadrupedia, puentes supinos, ondas espinales, flexiones dinámicas, planchas y trabajo sobre paralelas bajas.
- **Cámara y espacio:** perfil lateral 90° (o 3/4 suave) con margen holgado para extensión total de brazos, cabeza y piernas (saliendo del tatami si el despliegue a plancha lo requiere).
- **Estructura típica:** `1 × 10 s` si es simétrico; `2 × 10 s → 20 s` (Sub-patrón B1) si alterna pierna o brazo derecho/izquierdo.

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
