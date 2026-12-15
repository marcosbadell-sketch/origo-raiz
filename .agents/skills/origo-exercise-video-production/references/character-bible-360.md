# Biblia 360° del Personaje — Atleta ORIGO

Referencia canónica de identidad, vestuario, iluminación y vistas ortográficas completas del atleta oficial de **ORIGO (RAÍZ)**.

## 1. Invariantes de Identidad y Estudio
- **Personaje:** hombre adulto ~32 años, complexión atlética funcional natural (fibroso, sin hipertrofia culturista artificial), pelo castaño oscuro corto, barba muy corta cuidada, expresión concentrada y serena.
- **Vestuario:** **torso desnudo**, pantalón corto deportivo gris grafito mate hasta medio muslo con **ribete ámbar cálido sutil** en la cintura, **descalzo** (sin calcetines, sin zapatillas, sin relojes, sin logos ni tatuajes llamativos).
- **Estudio:** sala minimalista en carbón mate oscuro (`#161618`), suelo técnico oscuro mate sin brillos espejo, iluminación suave de 3 puntos con luz cenital difusa y un ligero *rim light* cálido que recorta el contorno muscular sobre el fondo oscuro.
- **Tatami técnico ancho:** colchoneta técnica rectangular grande, gruesa y ancha en gris pizarra oscuro mate (sin logos ni costuras llamativas), con suelo oscuro visible alrededor para permitir entrar y salir libremente cuando la biomecánica lo pida.

## 2. Pack Obligatorio de 8 Vistas 2K (`0 puntos` en `Nano Banana 3`)

Carpeta local: `docs/google-flow-pilot/references/character/views/` (y sincronizado en la galería de Google Flow `ORIGO RAIZ - Piloto v1.1`).

| # | Archivo | Vista | Uso principal en ejercicios |
| :-: | :--- | :--- | :--- |
| 01 | `01-front-neutral.jpg` | **Frontal pura (0°)** | Shin Box Flow, Cossack Squat Flow, sentadillas frontales, apertura de cadera |
| 02 | `02-front-three-quarter.jpg` | **3/4 frontal derecha (45°)** | Hard Rolling, Naked TGU, Predator Uncoil, Crab to Panther, Adumu Jumps |
| 03 | `03-profile-right-90.jpg` | **Perfil derecho puro (90° mirando a la derecha)** | Leopard Crawl, Quadruped Rocking, Standing Rolldown, Shoulder Bridge, Swan Dive, Spine Wave, Hindu Pushups |
| 04 | `04-profile-left-90.jpg` | **Perfil izquierdo puro (90° mirando a la izquierda)** | Retornos/espejos y cualquier ejercicio orientado a izquierda |
| 05 | `05-back-three-quarter.jpg` | **3/4 posterior (135°)** | Giros 3D, transiciones suelo-espalda, rodamientos y trabajo escapular |
| 06 | `06-back-pure-180.jpg` | **Espalda pura (180°)** | Pullups + Passive Hang, giros completos dando la espalda a cámara (previene morphing espalda↔pecho) |
| 07 | `07-closeup-head-face.jpg` | **Detalle cabeza / rostro / cuello (frente + perfil)** | Consistencia facial y de peinado/barba en primeros planos y perfiles |
| 08 | `08-closeup-hands-feet.jpg` | **Detalle anatómico de manos y pies descalzos** | Previene dedos invertidos, 6 dedos, pulgares al revés y pies deformados |

### Regla de Anclaje de Vistas
- **Siempre** construir las vistas `02`–`08` tomando como referencia maestra la identidad ya fijada de `01-front-neutral.jpg` (derivada de `references/character/atleta-origo-single-standing.jpg` y del atleta aprobado de Vídeo #01 `01-dns-hard-rolling/start-frame.jpg`) para que **cara, pelo, proporción corporal y pantalón grafito con ribete ámbar sean idénticos en las 8 vistas**.
- Al crear cualquier `start-frame.jpg` o `end-frame.jpg` de un ejercicio:
  1. Adjuntar la vista exacta del Pack 360° que coincida con el plano de cámara del ejercicio (si el ejercicio gira y muestra la espalda, adjuntar también `06-back-pure-180.jpg`).
  2. Adjuntar la referencia de equipamiento/estudio del mismo ángulo (`references/equipment/studio-*.jpg`).

## 3. Checklist Anatómico Obligatorio en Todo Fotograma Clave
Antes de aprobar cualquier `start-frame.jpg` o `end-frame.jpg` (y siempre con zoom de manos/pies):
- **Manos supinas por encima de la cabeza con palmas enfrentadas:** pulgares **abajo** apoyados en el tatami y meñiques **arriba** (mano cercana muestra dorso a cámara; mano lejana muestra palma).
- **Manos apoyadas en suelo (cuadrupedia / plancha / flexión):** 5 dedos naturales abiertos apuntando en el sentido correcto del cuerpo, pulgar siempre hacia el lado interno (hacia la línea media).
- **Pies descalzos:** 5 dedos proporcionados, dedo gordo siempre en el borde interno del pie; en cuadrupedia/gateo, dedos flexionados apoyando metatarsos limpiamente sin torsiones imposibles.
- **Cabeza y cuello:** alineación cervical natural siguiendo la mirada exigida por la guía técnica (`baseCoreGuides.ts`).
