# Biomecánica Primero y Reglas de Libertad Espacial

## 1. Manifiesto de Libertad de Movimiento
1. **El cuerpo manda, el tatami acompaña:** ningún ejercicio de ORIGO se recorta, ralentiza artificialmente ni se encoge para «caber bonito» en el centro de la esterilla.
2. **Permiso explícito para cruzar bordes y pisar fuera del tatami:**
   - El atleta puede **empezar en el borde izquierdo extremo** (o incluso con pies fuera del tatami sobre el suelo técnico oscuro del estudio) y **terminar en el borde derecho extremo o saliendo limpiamente del tatami** si la zancada, el gateo, la transición o el rodamiento lo exigen.
   - Si el tatami limita la amplitud real de una sentadilla cosaca, un gateo de leopardo o una transición cangrejo-pantera, el atleta **usa el tatami y el suelo libre colindante con total naturalidad**.
3. **Cámara fija en trípode, pero con aire real (*Wide Locked Tripod*):**
   - Nunca hacer *pan*, *tilt* ni *zoom* en el clip final (rompe la percepción de desplazamiento real y descoloca los pasos).
   - En su lugar, cuando un ejercicio se desplaza o salta, **abrir el encuadre un 20–35 % más atrás** para que el tatami ocupe ~65–70 % del ancho y exista margen real de suelo a ambos lados y techo suficiente arriba.
4. **Cero movimiento tímido o «en el sitio»:**
   - En ejercicios de locomoción (`Leopard Crawl`, `Crab to Panther`, desplazamientos), el centro de masa debe cruzar una **distancia horizontal real claramente visible** (objetivo: **>= 40–65 % del ancho del encuadre**, equivalente a **1,0–1,6 m** reales de avance y/o retroceso).

---

## 2. Los 6 Arquetipos de Dirección (Guión Base por Tipo de Ejercicio)

Antes de redactar el prompt de cualquier ejercicio, clasifícalo aquí y aplica su guión exacto:

### Arquetipo A — Locomoción y Gateos (`dns-leopard-crawl`, `primal-crab-to-panther`)
- **Cámara:** perfil 90° o 3/4 en **plano general amplio (*wide locked tripod*)** con suelo oscuro visible a izquierda y derecha del tatami.
- **Uso del espacio:**
  - `start-frame.jpg`: atleta colocado en el **extremo izquierdo** (pies muy cerca del borde izquierdo del tatami o incluso apoyados justo fuera en el suelo oscuro, cuerpo orientado a la derecha, ~1,5 m de pista libre delante).
  - `end-frame.jpg` (`0 pts`, `Nano Banana 3`): atleta desplazado **1,2–1,5 m hacia el extremo derecho** (manos cerca del borde derecho del tatami o saliendo al suelo oscuro derecho, pies en el tercio derecho-central). Verificar con `audit_clip.py compare-keyframes` que el desplazamiento horizontal del cuerpo sea **`>= 35–45 %` del ancho del frame** y el fondo `PSNR >= 34 dB`.
- **Estructura de vídeo:**
  - Preferente **`5 s Ida` (`Inicio=Izq → Fin=Der`, `15 pts`) + `5 s Vuelta` (`Inicio=Der → Fin=Izq`, `15 pts`)** = `30 pts` totales, desplazamiento 100 % garantizado, cero riesgo de gateo en el sitio y bucle perfecto `t=0 === t=10`.
  - Si un ejercicio alterna lados naturalmente en cada paso (`Leopard Crawl`), 1 ida + 1 vuelta ya cubre **ambos lados completos** (mano der.+pie izq. y mano izq.+pie der.).
- **Control biomecánico clave:** rodillas siempre bajas (~2–4 cm del suelo en Leopard), espalda horizontal como mesa plana, coordinación contralateral real (mano contraria + pie contrario avanzan al unísono), pasos amplios y fluidos sin patinar.

### Arquetipo B — Rodamientos 3D y Levantamientos Unilaterales (`dns-hard-rolling`, `dns-naked-turkish-getup`)
- **Cámara:** plano 3/4 elevado fijo con pista perpendicular amplia sobre el tatami (el atleta empieza en el tercio trasero o extremo y rueda/avanza libremente hacia el espacio abierto).
- **Estructura de vídeo:**
  - **`5 s Ida` (`15 pts`) + `5 s Retorno` (`Inicio = f119 extraído`, `Fin = start-frame`, `15 pts`)** + plano espejo `hflip` con crossfade limpio `0,35 s` en postura neutra de descanso para cubrir **Lado Derecho + Lado Izquierdo** (~19,4 s, `<= 1024 KB`).
- **Control biomecánico clave:** fijar explícitamente la extremidad de anclaje, usar redacción 100 % positiva en retornos `Prono → Supino` y permitir dar la espalda a cámara en rotaciones 3D reales.

### Arquetipo C — Articulación Espinal y Suelo en el Sitio (`dns-quadruped-rocking`, `contrology-standing-rolldown`, `contrology-shoulder-bridge`, `contrology-swan-dive`, `primal-predator-uncoil`, `primal-spine-wave`, `leon-hindu-pushups`)
- **Cámara:** perfil lateral puro 90° (o 3/4 suave) con margen generoso arriba y a los lados para extensión completa de cabeza, manos y piernas.
- **Uso del espacio:** en `Standing Rolldown` o `Predator Uncoil`, empezar pegado al borde trasero del tatami para caminar con las manos hasta la plancha larga a lo ancho de todo el tatami (o salir con las manos más allá si el cuerpo es largo).
- **Estructura de vídeo:** **1 clip fluido de `10 s` (`30 pts`)** mostrando 1–2 ciclos completos lentos y limpios (ida + pausa de control + retorno). Simétricos: no necesitan `hflip`.

### Arquetipo D — Movilidad Frontal / Lateral Amplia (`dns-shin-box-flow`, `mob-cossack-squat-flow`)
- **Cámara:** frontal pura o frontal-3/4 en plano general amplio con margen lateral extra.
- **Uso del espacio:** en `Cossack Squat Flow`, pies bien abiertos (pudiendo apoyar los pies **fuera de los bordes laterales del tatami** sobre el suelo oscuro si la apertura real de cadera lo pide) y desplazamiento profundo izquierda ↔ derecha en el mismo clip.
- **Estructura de vídeo:** **1 clip de `10 s` (`30 pts`)** mostrando **ambos lados completos** (Derecha → Centro → Izquierda → Centro).

### Arquetipo E — Elásticos y Saltos (`elastic-adumu-jumps`)
- **Cámara:** 3/4 amplio con **techo libre generoso** (al menos 50 cm por encima de la cabeza en el punto más alto del salto, sin cortar nunca coronilla ni pies).
- **Estructura de vídeo:** **1 clip de `10 s` (`30 pts`)** mostrando la fase inicial de tensión elástica y 5–6 rebotes verticales altos, silenciosos y continuos sin hundir rodillas.

### Arquetipo F — Barra, Suspensión y Aparatos (`leon-pullups-passive-hang` y futuros `rings`, `sled`, `clubbell`, `rope`, `odd_object`, `wooden_staff`, `parallettes`, `hill_or_stairs`)
- **Cámara:** 3/4 amplio mostrando **todo el aparato** desde el suelo/tatami hasta por encima de la cabeza en la posición más alta (barbilla claramente sobre la barra).
- **Estructura de vídeo:** **1 clip de `10 s` (`30 pts`)** combinando repeticiones estrictas limpias + transición controlada a la fase final (ej. cuelgue pasivo descompresivo).

---

## 3. Matriz Rápida de Cobertura de 2 Lados (Piloto 15 Vídeos)
- **Simétricos (1 clip `10 s`, `30 pts`):** `03, 06, 07, 08, 09, 11, 13, 14, 15`
- **Alternos / Bilaterales en 1 toma o Ida+Vuelta (`10 s` o `5+5 s`, `30 pts`):** `02 (5+5 s), 05 (10 s), 10 (10 s o 5+5 s), 12 (10 s)`
- **Unilaterales largos (`5+5 s` + espejo `hflip`, `30 pts`, ~19 s):** `01 (hecho), 04`
