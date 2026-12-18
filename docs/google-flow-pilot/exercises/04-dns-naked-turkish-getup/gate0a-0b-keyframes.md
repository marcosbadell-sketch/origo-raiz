# Gate 0A + Gate 0B — Keyframes Previos de `#04 dns-naked-turkish-getup` (`0 puntos`, Pendiente OK)

> Aplicando `Gate 0A` por ejercicio (NO masivo) y `v2.5.0` (`Inicio ≠ Fin` + techo libre vertical para Arquetipo B suelo → de pie): el `start-frame.jpg` actual encuadra demasiado cerca (tumbado, el puño derecho ya llega a `y ≈ 15 %` desde el borde superior). Al ponerse de pie con el brazo extendido sobre la cabeza, el atleta quedaría cortado u obligaría a `Omni 1.2 Flash` a hacer *zoom out* rompiendo el trípode fijo.
>
> **Estrategia bilateral (`2 × 10 s → 20 s`, `30 + 30 = 60 pts`):**
> - **Clip 1 (`Subida 10 s`, `30 pts`):** `Inicio = start-frame.jpg` (supino plano amplio) → `Fin = peak-standing.jpg` (de pie brazo derecho vertical).
> - **Clip 2 (`Bajada 10 s`, `30 pts`):** `Inicio = peak-standing.jpg` → `Fin = start-frame.jpg` (descenso inverso completo + bucle `hard_cut`).
> - *(Opcional en postproducción tras validar tamaño `<= 1024 KB`: valorar si se deja el ciclo completo `20 s` de Lado Derecho o se añade espejo `hflip` si cabe en presupuesto.)*

---

## Gate 0A — Reencuadre amplio de `start-frame.jpg` (techo libre vertical, `0 puntos`)

- **Modo / Modelo en Flow:** `Imagen` · **`Nano Banana 3`** · **`16:9`** · `2K original` · **`x1`**
- **Referencia adjunta:** `start-frame.jpg` actual de `#04` en la galería de Flow (supino brazo derecho vertical)
- **Coste y saldo:** **`0 puntos`** (`670 → 670 puntos`)
- **Objetivo espacial:** alejar el trípode (plano general amplio 3/4 frontal-lateral) para que el tatami técnico ancho ocupe **el tercio inferior (`~28–32 %` inferior del alto)** con la línea de horizonte baja (`y ≈ 64–68 %`) y **`~65 %` superior de pared oscura vacía**, dejando margen sobrado para que el atleta quepa entero de pie con el brazo extendido sobre la cabeza.
- **Destino local tras OK:** reemplazar `docs/google-flow-pilot/exercises/04-dns-naked-turkish-getup/start-frame.jpg` (haciendo copia de respaldo en `scratch/`).

**Prompt exacto en inglés para `Nano Banana 3`:**
```text
Wide pulled-back locked tripod 16:9 studio shot from a low-to-eye-level 3/4 frontal-lateral angle inside the minimalist #161618 dark charcoal studio with soft 3-point lighting. Zoom out / pull the camera significantly farther back from the reference image so the large wide dark slate matte rectangular tatami mat sits cleanly in the lower third of the 16:9 frame (horizon line low around the lower third, with ample dark studio floor visible around the left, right, and front borders of the mat) and the entire upper two-thirds of the frame is clean, empty, dark charcoal studio wall to provide generous vertical overhead headroom for standing up with an arm raised overhead. Keep the exact same barefoot shirtless ~32-year-old athletic male in matte dark graphite shorts with subtle warm amber waistband trim lying supine in the exact same starting pose centered on the tatami: head toward the right, legs toward the left, right arm pointing straight vertically toward the ceiling with a closed fist, right knee bent with right foot flat on the mat, left leg straight and angled out, left arm resting flat on the mat angled out, gaze fixed up at his raised right fist. Crisp photorealistic anatomy, natural hands and toes, zero text, zero logos.
```

---

## Gate 0B — Generación de `peak-standing.jpg` (de pie brazo derecho arriba, `0 puntos`)

- **Modo / Modelo en Flow:** `Imagen` · **`Nano Banana 3`** · **`16:9`** · `2K original` · **`x1`**
- **Referencia adjunta:** el nuevo `start-frame.jpg` reeditado en **Gate 0A** (cámara, tatami y horizonte 100 % idénticos).
- **Coste y saldo:** **`0 puntos`** (`670 → 670 puntos`)
- **Objetivo espacial:** el mismo atleta **completamente de pie** en el centro del mismo tatami, pies descalzos a la anchura de caderas, **brazo derecho bloqueado verticalmente sobre la cabeza con puño cerrado al techo** y margen limpio de pared oscura sobre el puño (cuerpo entero dentro del plano 16:9 sin recortar pies ni mano).
- **Destino local tras OK:** `docs/google-flow-pilot/exercises/04-dns-naked-turkish-getup/peak-standing.jpg`
- **Validación automática previa a vídeo:** `audit_clip.py compare-keyframes` (`border_psnr_db >= 34 dB`, tatami idéntico, pies y puño dentro de plano).

**Prompt exacto en inglés para `Nano Banana 3`:**
```text
Keep the exact same wide pulled-back locked tripod 16:9 camera angle, focal length, minimalist #161618 dark charcoal studio, soft 3-point lighting, low horizon line, and the large wide dark slate matte rectangular tatami mat in identical position, size, and perspective from the reference image. Show the exact same barefoot shirtless ~32-year-old athletic male in matte dark graphite shorts with subtle warm amber waistband trim now standing completely tall and upright in the center of the wide tatami, angled in a 3/4 view toward the front-left of the frame. Both bare feet are planted flat on the mat at hip width, legs straight, hips and torso tall and upright with ribs stacked over pelvis. His right arm is locked completely straight and vertically overhead next to his ear with a closed fist pointing straight to the ceiling, with clear generous empty dark wall headroom still visible above his raised fist inside the top border of the frame. His left arm hangs relaxed slightly away from his left hip for balance, head upright, calm gaze straight forward. Crisp photorealistic anatomy, natural hands and feet, zero text, zero logos.
```
