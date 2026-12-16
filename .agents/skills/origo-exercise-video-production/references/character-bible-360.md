# Biblia 360° del Personaje — Atleta ORIGO (Estándar para `113+` Ejercicios)

Referencia canónica agnóstica al ejercicio de identidad, vestuario, iluminación, vistas ortográficas 360° y control anatómico para **todo el catálogo ORIGO (RAÍZ)**.

## 1. Invariantes de Identidad y Estudio
- **Personaje:** hombre adulto ~32 años, complexión atlética funcional natural (fibroso, sin hipertrofia culturista artificial), pelo castaño oscuro corto, barba muy corta cuidada, expresión concentrada y serena.
- **Vestuario:** **torso desnudo**, pantalón corto deportivo gris grafito mate hasta medio muslo con **ribete ámbar cálido sutil** en la cintura, **descalzo** (sin calcetines, zapatillas, relojes, logos ni tatuajes llamativos).
- **Estudio:** sala minimalista en carbón mate oscuro (`#161618`), suelo técnico oscuro mate sin reflejos espejo, iluminación suave de 3 puntos con luz cenital difusa y un ligero *rim light* cálido que recorta la silueta sobre el fondo oscuro.
- **Tatami técnico ancho y suelo libre:** colchoneta técnica rectangular grande, gruesa y ancha en gris pizarra oscuro mate (sin logos), rodeada de suelo técnico oscuro amplio donde el atleta puede apoyar manos o pies libremente cuando el ejercicio lo exija.

## 2. Pack Estándar de 8 Vistas Ortográficas 2K (`0 puntos` en `Nano Banana 3`)

- **Carpeta base actual:** `docs/google-flow-pilot/references/character/` (contiene `atleta-origo-single-standing.jpg` y `atleta-origo-master-sheet.jpg`).
- **Carpeta del pack individual 360°:** `docs/google-flow-pilot/references/character/views/` (el estado vivo de generación/subida a Flow se registra en `PLAYBOOK-PRODUCCION.md`, nunca aquí).

| # | Archivo estándar | Ángulo de cámara | Criterio general de selección por plano del ejercicio |
| :-: | :--- | :--- | :--- |
| 01 | `01-front-neutral.jpg` | **Frontal pura (0°)** | Ejercicios en plano frontal puro (sentadillas, desplazamientos laterales, aperturas de cadera frontales) |
| 02 | `02-front-three-quarter.jpg` | **3/4 frontal derecha (45°)** | Ejercicios diagonales, rodamientos, levantamientos desde suelo, saltos y aparatos en 3/4 |
| 03 | `03-profile-right-90.jpg` | **Perfil lateral derecho puro (90° mirando a derecha)** | Cualquier ejercicio en plano sagital/lateral orientado hacia la derecha (gateos, cuadrupedia, ondas, puentes, flexiones, planchas) |
| 04 | `04-profile-left-90.jpg` | **Perfil lateral izquierdo puro (90° mirando a izquierda)** | Cualquier ejercicio lateral orientado hacia la izquierda o segundo clip de lado opuesto |
| 05 | `05-back-three-quarter.jpg` | **3/4 posterior (135°)** | Rotaciones 3D, trabajo escapular, transiciones suelo-espalda y aparatos vistos en diagonal posterior |
| 06 | `06-back-pure-180.jpg` | **Espalda pura (180°)** | Tracciones en barra/anillas y giros completos dando la espalda a cámara (evita morphing espalda↔pecho) |
| 07 | `07-closeup-head-face.jpg` | **Detalle cabeza / rostro / cuello (frente + perfil)** | Consistencia de identidad facial, pelo y barba en cualquier ángulo |
| 08 | `08-closeup-hands-feet.jpg` | **Detalle anatómico de manos y pies descalzos** | Previene pulgares invertidos, dedos extra y pies deformados en apoyos o agarres |

### Regla de Anclaje al Crear Fotogramas Clave
1. Seleccionar la(s) vista(s) del pack 360° que coincidan con el ángulo principal del ejercicio (y añadir `06-back-pure-180.jpg` si el cuerpo da la espalda a cámara durante el gesto).
2. Seleccionar la referencia de equipamiento de `docs/google-flow-pilot/references/equipment/` correspondiente a `required_equipment` / `optional_equipment` del ejercicio (`training_mat`, `pullup_bar`, `rings`, `sled`, `rope`, `clubbell`, `odd_object`, `wooden_staff`, `parallettes`, `hill_or_stairs`).

## 3. Checklist Anatómico Universal (Todo `start-frame` / `end-frame`)
- **Manos supinas por encima de la cabeza con palmas enfrentadas:** pulgares **abajo** en contacto con el tatami y meñiques **arriba** (mano cercana muestra dorso; mano lejana muestra palma).
- **Manos apoyadas en suelo/paralelas:** 5 dedos naturales abiertos en el sentido del gesto, pulgar siempre hacia la línea media interna.
- **Agarre de barra, anillas, palo, cuerda o maza:** pulgar rodeando el agarre con naturalidad, muñeca neutra, 5 dedos bien definidos.
- **Pies descalzos:** 5 dedos proporcionados, dedo gordo siempre en el borde interno; en cuadrupedia, zancadas o apoyos traseros, metatarsos flexionados sin torsiones irreales.
- **Cabeza y columna cervical:** alineada con la mirada que indica la guía de `origo-app/src/data/guides/*.ts`.
