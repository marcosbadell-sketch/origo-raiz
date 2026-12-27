# Contrato de Esqueleto, Coordenadas y Cinemática Inversa 3D (`ORIGO_RIG_V2`)

## 1. Sistema de Coordenadas Canónico (Mano Derecha)
- **`+Y`**: Arriba vertical (`y = 0` suelo del estudio, `y = 0.016 m` superficie superior de la esterilla `MAT_SURFACE_Y`).
- **`+Z`**: Frente del atleta (pecho, dedos de los pies hacia delante; en cámara `lateral` colocada en `-X`, `+Z` apunta hacia la **derecha de la pantalla**).
- **`+X`**: Izquierda anatómica del atleta (`-X` es la **derecha anatómica** del atleta).

## 2. Antropometría Oficial (`ORIGO_RIG_V2`, altura `1,78 m`)
- **Pelvis:** `pelvisHalfWidth = 0,094 m`, `pelvisToHipY = -0,068 m`, `pelvisToHipZ = -0,006 m`.
- **Piernas:** `thighLength = 0,440 m`, `shinLength = 0,442 m`, `ankleToBallLength = 0,138 m`, `ankleRestHeight = 0,086 m`, `ballToToeLength = 0,086 m`.
- **Columna (5 segmentos cinemáticos → 11 vértebras visuales + 17 anillos de cintura):**
  - `spine1 = 0,104 m`, `spine2 = 0,104 m`, `spine3 = 0,098 m`, `neck = 0,118 m`, `head = 0,196 m`.
  - Ángulos acumulados locales `{ pitch, yaw, roll }` en grados (`YXZ`), permitiendo simultáneamente:
    - Flexión/extensión sagital (`pitch`),
    - Rotación axial torácica (`yaw`),
    - Inclinación lateral (`roll`).
- **Brazos:** `shoulderHalfWidth = 0,172 m`, `upperArmLength = 0,282 m`, `foreArmLength = 0,278 m`, `handLength = 0,168 m`.

## 3. Reglas Obligatorias de IK y Apoyos (`solveSkeleton3D`)
1. **Cero patinazo en apoyos `pinned`:**
   - Toda mano o pie en fase de apoyo firme declara `contact: 'pinned'` y coordenadas fijas durante toda su ventana de apoyo.
   - Si una extremidad se desplaza (locomoción contralateral `#10`, zancadas, pasos laterales), marca `contact: 'swing'` con arco sinusoidal suave `sin(π·s) * h` y despega limpiamente del suelo.
   - Si un pie pivota sobre el talón levantando la punta (`#12` pierna extendida en Sentadilla Cosaca), `anklePos` queda anclado y `contact: 'free'` durante el pivote.
2. **Vectores Polo (`kneePole` y `elbowPole`):**
   - **Rodillas:** siempre hacia el plano anterior-exterior del muslo (nunca colapso valgo ni hiperextensión inversa).
   - **Codos en empuje (`#14`, flexiones, pantera):** siempre hacia atrás y ligeramente afuera (`vec3(±flare, +0.2..0.5, -1.0)`), nunca hacia delante ni abiertos a 90°.
3. **Verificación de alcance físico:**
   - Antes de fijar `pelvisPos`, comprobar siempre que `dist(hip, ankle) <= thigh + shin - 0,002 m` y `dist(shoulder, wrist) <= upperArm + foreArm - 0,002 m` para evitar que el IK tire de una mano o pie anclado fuera de su punto de apoyo.
4. **Regla de los 8 Arquetipos Universales:**
   - `sagittal_wave`: `#14` Flexiones Hindúes, `#08` Swan Dive, `#11` Spine Wave, `#16` Cat-Cow, `#20` Puppy Pose.
   - `primal_locomotion`: `#10` Cangrejo a Pantera, Bear/Leopard/Crab/Ape Crawls (exige `requiredMinKneeY` en cuadrupedia rasante).
   - `rotational_spiral`: `#17` Open Book, `#18` Thread the Needle, `#23` The Saw, `#24` Floor Scorpion.
   - `frontal_squat`: `#12` Sentadilla Cosaca Fluida, `#21` Deep Resting Squat, Shin Box, Horse Stance.
   - `standing_hinge`: `#25` Caminata del Elefante, Good Mornings, Jefferson Curl, Arabesque.
   - `elastic_plyo`: `#13` Salto Masái (Adumu), `#27` Pogos Direccionales, Sprints.
   - `suspension_hang`: `#28` Pendulum Hang, Pull-Ups, Skin the Cat (manos `pinned` en barra/anillas).
   - `prop_coupled`: `#29` Wooden Staff Windmill, `#30` Parallettes Push-Up, Clubbell, Sled, Rope, Odd Object.
