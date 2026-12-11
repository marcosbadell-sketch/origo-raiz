# Kit de Producción Google Flow (Veo) — Piloto 15 Vídeos ORIGO (RAÍZ) v1.1

> **Estrategia aprobada (Opción C — 2 Fases por timestamps):**
> En Google Flow generamos **1 único vídeo maestro fluido a velocidad real (6–10 s)** por cada ejercicio del piloto, con el mismo **Atleta ORIGO** y el equipamiento real visible en pantalla. La app se encarga automáticamente de ejecutar **Fase 1 (pausa nítida de 3 s en cada paso usando `step_cue_times_sec`)** y enlazar con **Fase 2 (movimiento con soltura a ritmo real `1×`)**.

---

## 1. Preparación en Google Flow (*Ingredients to Video*)

1. Abre **Google Flow** y selecciona modo **Ingredients to Video** (imágenes de referencia fijas), formato **16:9**, sin audio.
2. **Referencias maestras aprobadas (en `docs/google-flow-pilot/references/`):**
   - **Ejercicios #1 a #14:** sube `atleta-origo-master-sheet.jpg` como ingrediente fijo de personaje + estudio + esterilla técnica.
   - **Ejercicio #15 (`leon-pullups-passive-hang`):** sube `atleta-origo-master-sheet.jpg` **y** `atleta-origo-pullup-bar-ref.jpg` como ingredientes fijos.
3. **Reglas de consistencia (incluidas en cada prompt):**
   - Atleta masculino realista ~32 años, complexión atlética funcional, **torso desnudo**, pantalón corto grafito medio con ribete ámbar sutil, **descalzo**, sin logos ni accesorios.
   - Estudio oscuro minimalista (`#161618`), iluminación de 3 puntos con *rim light* cálido tenue.
   - **Equipamiento real siempre visible** (esterilla técnica gris pizarra oscura en todos los ejercicios de suelo; barra negra mate sobre la esterilla en el #15).
   - **Cámara 100 % fija en trípode**, cuerpo entero siempre dentro del encuadre con margen, cero texto, cero cortes, cero cámara lenta artificial.
4. Descarga cada clip aprobado con el nombre exacto `<exercise_id>.mp4` en `docs/google-flow-pilot/raw/`, ejecuta `.\docs\google-flow-pilot\process-pilot-videos.ps1` y activa `status: 'ready'` (ajustando `step_cue_times_sec` si hace falta) en `origo-app/src/data/exerciseVideoManifest.ts`.

---

## 2. Los 15 Prompts Listos para Copiar en Google Flow

### 1. `dns-hard-rolling` — Volteo Segmentado (Hard Rolling)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** 3/4 superior-lateral | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `dns-hard-rolling.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from an elevated 3/4 side-angle, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim, lying full-body supine on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and warm subtle rim light. Legs are straight, together, and completely limp and relaxed on the mat; both arms are extended overhead on the mat. Smooth real-time continuous execution: he looks at his right hand, lifts only his right arm slightly, turns his eyes and head to the left, and reaches the right arm diagonally across his chest toward the left floor. His right shoulder and ribcage slowly follow via pure abdominal torsion while both legs remain completely passive dead weight until his hips and legs gently roll over last onto his stomach; then he smoothly reverses by lifting his right arm back up, looking at it, and rolling slowly back onto his back without pushing with his feet. Full body stays inside frame with margin, rock-steady tripod camera, zero text, zero camera movement, zero audio, crisp natural anatomy.
```
- **Control biomecánico (Gate 2A):** Las piernas NO patean ni se doblan para coger impulso; primero giran mirada + brazo, luego torso y al final las piernas como peso muerto.

---

### 2. `dns-leopard-crawl` — Gateo de Leopardo (Leopard Crawl)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral completo | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 7 s | **Archivo:** `dns-leopard-crawl.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim on the long dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He starts on all fours with hands under shoulders, knees under hips, toes tucked, and neutral flat spine like a tabletop. Smooth real-time continuous execution: he lifts both knees just 3 centimeters off the mat and performs four quiet, precise contralateral steps forward (right hand moving simultaneously with left foot, then left hand with right foot) followed by two smooth controlled steps backward, keeping his spine completely flat, hips level without swaying side to side, and knees hovering low throughout. Full body framed with generous space front and back, rock-steady tripod camera, zero camera pan, zero text, zero audio, natural anatomy.
```
- **Control biomecánico (Gate 2A):** Rodillas siempre bajas (~2–3 cm del suelo), espalda plana sin subir la cadera y coordinación cruzada exacta (mano der. + pie izq.).

---

### 3. `dns-quadruped-rocking` — Balanceo en Cuadrupedia (Quadruped Rocking)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 7 s | **Archivo:** `dns-quadruped-rocking.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He starts on hands and knees in a crisp neutral quadruped tabletop: hands directly under shoulders, fingers spread, knees under hips, feet relaxed, long neutral spine, gentle forward gaze. Smooth real-time continuous execution: pushing steadily through his hands, he glides his hips straight backward toward his heels while keeping his lower back completely neutral without rounding, pauses briefly at deep hip flexion, then glides smoothly forward until his shoulders pass slightly ahead of his wrists, completing two fluid rhythmic rocking cycles. Full body inside frame with margin, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** La zona lumbar se mantiene neutra (sin encorvarse al ir atrás) y los codos permanecen extendidos sin colapsar hombros.

---

### 4. `dns-naked-turkish-getup` — Levantamiento Turco sin Peso
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** 3/4 amplio | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 10 s | **Archivo:** `dns-naked-turkish-getup.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a wide 3/4 frontal-lateral angle showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He starts lying on his back with his right knee bent, right foot flat on the mat, left leg straight, left arm out at 45 degrees, and right arm pointing vertically straight toward the ceiling with gaze fixed on his right fist. Smooth real-time continuous execution of one complete unloaded Turkish Get-Up: rolls onto his left forearm, presses up onto his left hand with open chest, lifts hips into a high bridge, sweeps his straight left leg cleanly under his body to a tall kneeling position, aligns torso upright, stands up smoothly with right arm still vertical overhead, and begins reversing cleanly back down to kneeling and floor. Full body with overhead extended arm stays completely inside frame, fixed tripod camera, zero camera zoom or pan, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Brazo superior siempre vertical al techo, transición limpia codo → mano → puente → barrido de pierna → rodilla → de pie sin perder verticalidad.

---

### 5. `dns-shin-box-flow` — Cambio de Base 90/90 en Suelo
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Frontal 3/4 | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `dns-shin-box-flow.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a clean front-3/4 angle, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim seated on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He sits tall in a 90/90 shin box position with both knees bent at 90 degrees (right shin in front, left shin to the side), chest proud, arms lightly forward for balance without touching the mat. Smooth real-time continuous execution: keeping heels anchored on the mat, he smoothly rotates both knees upward through center and drops them cleanly to the opposite 90/90 side, then drives his hips forward and upward onto both shins into tall hip extension with glutes engaged and chest open, lowers smoothly back down to seated 90/90, and rotates back to the first side. Full body framed with margin, fixed tripod camera, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Talones anclados girando sin arrastrar todo el cuerpo, columna larga y extensión limpia de cadera arriba sin arquear lumbar.

---

### 6. `contrology-standing-rolldown` — Despliegue Espinal de Pie a Plancha
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `contrology-standing-rolldown.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim standing tall at the back end of the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Smooth real-time continuous execution: he drops his chin first and articulates his spine smoothly vertebra by vertebra downward until his palms meet the mat in front of his feet, walks his hands steadily forward in 3–4 steps into a long strong high plank (hands under shoulders, straight body line, core and glutes engaged), holds the crisp plank for 1.5 seconds, then lifts his hips and walks his hands back toward his feet before unrolling his spine slowly vertebra by vertebra back to upright standing. Full body framed from head to toes across the entire mat length, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Enrollamiento espinal real (no bisagra rígida en bloque), plancha alineada sin hundir la cadera y regreso ordenado vértebra a vértebra.

---

### 7. `contrology-shoulder-bridge` — Puente Articulado con Extensión en Cadena
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `contrology-shoulder-bridge.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim lying supine on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Knees are bent, feet hip-width flat on the mat, long arms pressed calmly beside his torso. Smooth real-time continuous execution: he tucks his pelvis and peels his spine vertebra by vertebra off the mat into a straight knee-hip-shoulder bridge without overarching his lower back; keeping his pelvis completely level, he extends his right leg straight in line with his left thigh for 1.5 seconds, places the right foot cleanly back, extends the left leg in line for 1.5 seconds, places it back, and articulates his spine slowly vertebra by vertebra back down to the mat. Full body framed cleanly, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Cadera estable sin caerse al extender cada pierna, alineación rodilla–cadera–hombro sin hiperextender la zona lumbar.

---

### 8. `contrology-swan-dive` — Vuelo del Cisne en Cadena Posterior
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 7 s | **Archivo:** `contrology-swan-dive.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim lying prone face-down on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Legs are long and active on the mat, hands placed lightly beside his shoulders with elbows close to ribs, forehead hovering softly with long neck. Smooth real-time continuous execution: sliding his shoulder blades gently down his back, he lengthens his crown forward and lifts his chest vertebra by vertebra into a graceful, controlled thoracic extension (open sternum, soft elbows, neck long without cranking the head backward), holds the long arch cleanly for 1.5 seconds, then lowers slowly forward vertebra by vertebra back to the mat, completing two smooth controlled repetitions. Full body framed with margin, fixed tripod camera, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Extensión torácica larga con cuello alineado (sin doblar la cabeza hacia atrás ni encoger hombros hacia orejas).

---

### 9. `primal-predator-uncoil` — El Despertar del Depredador (Predator Uncoil)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 3/4 | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `primal-predator-uncoil.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a clean side-3/4 angle, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim standing on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He starts in a full deep resting squat with both heels firmly flat on the mat and knees open. Smooth real-time continuous execution: he plants his left hand on the mat in front of his left foot and rotates his torso open to reach his right arm high to the ceiling while watching his raised hand; lowers right hand to the mat and performs the same thoracic rotation reaching his left arm high to the ceiling; returns both hands center, then smoothly uncoils upward from the deep squat into full triple extension rising onto his tiptoes with both arms reaching tall overhead in a wide Y-shape, before lowering his heels and sinking smoothly back into the deep squat. Generous headroom for overhead arms on tiptoes, fixed tripod camera, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Talones apoyados en el fondo de la sentadilla, mirada siguiendo la mano que rota arriba y extensión completa en "Y" de puntillas.

---

### 10. `primal-crab-to-panther` — Transición Cangrejo-Pantera (Crab-to-Panther Flow)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** 3/4 lateral | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `primal-crab-to-panther.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a wide 3/4 side angle, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He begins in a compact crab position (feet flat, hands behind hips, hips hovering low, chest proud). Smooth real-time continuous execution: he drives his hips high into a crab reach bridge opening his chest while sweeping his right arm overhead; lowers the right arm smoothly and pivots his body, threading his left leg underneath to land softly and silently in a low hovering quadruped panther stance (knees 3 cm off mat); takes two controlled contralateral panther steps forward, then pivots smoothly through the opposite side back into the crab reach bridge. Full body always centered inside frame with margin, fixed tripod camera, zero camera pan, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Transición limpia sin golpear rodillas ni manos, puente del cangrejo con pecho abierto y aterrizaje silencioso en pantera.

---

### 11. `primal-spine-wave` — Onda Espinal Completa (Full-Body Spine Wave)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 7 s | **Archivo:** `primal-spine-wave.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim standing barefoot on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Feet are shoulder-width, knees softly unlocked, arms relaxed at his sides. Smooth real-time continuous execution: he initiates a fluid, organic wave from his ankles and pelvis gliding forward, sequentially rippling upward through his lower back, ribs, sternum, and neck until his chest opens smoothly at the top; then he reverses the wave seamlessly from crown and chin downward through chest, abdomen, and pelvis back to neutral, performing two continuous elastic full-body spinal waves. Full body framed with comfortable margin, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Movimiento ondulatorio real segmento a segmento (pelvis → costillas → pecho → cuello y vuelta), sin rigidez en bloque ni hiperextensión brusca.

---

### 12. `mob-cossack-squat-flow` — Sentadilla Cosaca Fluida
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Frontal | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 8 s | **Archivo:** `mob-cossack-squat-flow.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a clean front-facing camera, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim standing in a wide stance on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Smooth real-time continuous execution: keeping his torso tall and arms outstretched forward for balance, he shifts smoothly to his right leg and descends into a deep Cossack squat with his right heel firmly flat on the mat and his straight left leg turning its toes upward toward the ceiling; pauses cleanly at the bottom for 1 second, then glides low and controlled across the center directly into a deep left Cossack squat (left heel flat, right toes pointing straight up), pauses 1 second, and transitions smoothly back to the right side. Full wide stance inside frame with margin, fixed tripod camera, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Talón de la pierna flexionada 100 % pegado a la esterilla, pierna estirada con punta hacia el techo y pecho erguido sin encorvarse.

---

### 13. `elastic-adumu-jumps` — Rebote Elástico Masái (Adumu Spring Jumps)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 3/4 | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 6 s | **Archivo:** `elastic-adumu-jumps.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a clean side-3/4 angle, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim standing completely upright on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Arms hang completely relaxed and still at his sides, gaze straight ahead, posture tall and vertical. Smooth real-time continuous execution: using only elastic ankle and foot spring stiffness—with knees staying nearly straight and arms completely uninvolved—he performs 5 light, crisp, silent vertical Masai Adumu spring bounces in place, landing softly on his forefeet without letting his heels slam down, keeping his torso perfectly tall and straight like a vertical arrow throughout every rebound. Generous headroom above maximum jump height, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Brazos quietos a los lados (cero braceo), rodillas casi extendidas, aterrizaje silencioso sobre metatarsos sin golpe de talón y tronco vertical.

---

### 14. `leon-hindu-pushups` — Flexiones Hindúes (Empuje + Movilidad Torácica)
- **Ingrediente:** `atleta-origo-master-sheet.jpg` | **Plano:** Lateral 90° | **Equipo visible:** Esterilla / Suelo técnico | **Duración:** 7 s | **Archivo:** `leon-hindu-pushups.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a pure 90-degree side profile, showing the exact same barefoot shirtless athletic male from the reference image in matte graphite shorts with subtle amber trim on the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. He begins in a high inverted-V downward pike position with hands firm on the mat, hips high, and spine long. Smooth real-time continuous execution of two clean, athletic Hindu pushups: he dives his head and chest low forward swooping just above the mat between his hands with controlled bent elbows, presses smoothly up through straight arms into an active open-chest upward extension (hips hovering just off the mat, shoulders down away from ears, legs strong), then pulls his core up and drives his hips high back into the crisp inverted-V position. Full body framed with margin, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Recorrido real en arco bajo (V invertida → picado rasante → apertura de pecho con cadera activa sin desplomar hombros → retorno fluido).

---

### 15. `leon-pullups-passive-hang` — Dominadas estrictas + Cuelgue pasivo al fallo
- **Ingredientes:** `atleta-origo-master-sheet.jpg` **+** `atleta-origo-pullup-bar-ref.jpg` | **Plano:** 3/4 frontal | **Equipo visible:** Barra de dominadas negra mate + Esterilla / Suelo técnico debajo | **Duración:** 8 s | **Archivo:** `leon-pullups-passive-hang.mp4`
- **Prompt (copiar en Google Flow):**
```text
Static tripod 16:9 widescreen studio shot from a 3/4 front-lateral angle matching the pull-up bar reference image, showing the exact same barefoot shirtless athletic male in matte graphite shorts with subtle amber trim hanging cleanly from the matte-black freestanding pull-up bar rig positioned over the dark-slate technical training mat in the minimalist #161618 charcoal studio with soft 3-point lighting and subtle warm rim light. Pronated overhand grip slightly wider than shoulder-width, arms fully extended, legs long and straight in a slight hollow line. Smooth real-time continuous execution: he engages his scapulae downward first, pulls explosively and strictly upward with zero leg kicking or kipping until his chin clears well above the bar with neutral neck, lowers smoothly under full control to straight arms, completes a second strict clean repetition, and after lowering to full extension relaxes gently into a long decompressive passive dead hang letting his spine lengthen cleanly for 2 seconds. Entire pull-up rig, head above bar, and feet above mat remain inside frame with margin, fixed tripod camera, zero camera movement, zero text, zero audio.
```
- **Control biomecánico (Gate 2A):** Barra siempre rígida sin doblarse, agarre firme sin artefactos de dedos, barbilla clara por encima de la barra sin *kipping*, extensión completa abajo y transición suave al cuelgue pasivo final.
