# Piloto Google Flow (Veo) — Estructura Trazable ORIGO (RAÍZ) v1.1

Esta carpeta concentra de forma ordenada y trazable todos los ingredientes visuales (Opción 1), fotogramas iniciales por postura (Opción 2), prompts biomecánicos y descargas raw para los **ejercicios del piloto y Lote 2 (`#01`–`#30`, `29/30` activos en la app)**.

## 1. Estructura de carpetas

```text
docs/google-flow-pilot/
├── README.md                          # Este índice de estado y trazabilidad
├── prompts-15-piloto.md               # Compendio maestro de los 15 prompts
├── process-pilot-videos.ps1           # Pipeline local ffmpeg -> origo-app/public/videos/pilot/
├── references/
│   ├── character/
│   │   ├── atleta-origo-master-sheet.jpg       # Hoja 3 vistas (referencia de diseño)
│   │   └── atleta-origo-single-standing.jpg    # Ingrediente limpio de 1 sola figura (Opción 1)
│   └── equipment/
│       ├── studio-mat-lateral-90.jpg           # Esterilla vacía perfil 90° (`training_mat`)
│       ├── studio-mat-three-quarter.jpg        # Esterilla vacía plano 3/4 (`training_mat`)
│       ├── studio-mat-frontal.jpg              # Esterilla vacía frontal (`training_mat`)
│       ├── studio-pullup-bar-mat.jpg           # Barra de dominadas + esterilla (`pullup_bar`)
│       ├── studio-rings-mat.jpg                # Anillas de madera + rig + esterilla (`rings`)
│       ├── studio-wooden-staff-mat.jpg         # Palo de madera + esterilla (`wooden_staff`)
│       ├── studio-parallettes-mat.jpg          # Paralelas bajas + esterilla (`parallettes`)
│       ├── studio-clubbell-mat.jpg             # Maza / Clubbell acero mate (`clubbell`)
│       ├── studio-odd-object-mat.jpg           # Carga irregular / saco cordura (`odd_object`)
│       ├── studio-rope-mat.jpg                 # Cuerda gruesa trenzada (`rope`)
│       ├── studio-sled-floor.jpg               # Trineo prowler en pista oscura (`sled`)
│       └── outdoor-hill-stairs.jpg             # Cuesta y escaleras de piedra (`hill_or_stairs`)
└── exercises/
    ├── 01-dns-hard-rolling/
    │   ├── README.md                  # Metadatos y checklist biomecánico Gate 2A
    │   ├── prompt.txt                 # Prompt listo para copiar/pegar
    │   ├── start-frame.jpg            # Fotograma inicial exacto (Opción 2)
    │   └── raw/                       # Descarga sin comprimir de Google Flow
    └── ... (hasta 30-equip-parallettes-neutral-push/)
```

## 2. Estado de activos (`#01`–`#30`: `29/30` activos en la app)

| # | Carpeta | Ingrediente Equipo | `start-frame.jpg` (Opción 2) | Vídeo raw | Integrado en app |
| :-: | :--- | :--- | :---: | :---: | :---: |
| 01 | `exercises/01-dns-hard-rolling/` | `studio-mat-three-quarter.jpg` | ✅ 2K Tatami ancho (pulgares abajo, en Flow) | ✅ Aprobado v3b Tatami ancho 2 lados (`19,4 s`, `PSNR 41,18 dB`) | ✅ Activo (948 KB MP4 · 613 KB WebM) |
| 02 | `exercises/02-dns-leopard-crawl/` | `studio-mat-lateral-90.jpg` | ✅ 2K Gate 0A izq. + 0B der. (en Flow) | ✅ Aprobado v4 Avance + v1 Retroceso (`16,0 s`, `hard_cut` `PSNR 42,01 dB`) | ✅ Activo (722 KB MP4 · 448 KB WebM) |
| 03 | `exercises/03-dns-quadruped-rocking/` | `studio-mat-lateral-90.jpg` | ✅ 2K Mesa neutra + Gate 0B pico atrás (en Flow) | ✅ Aprobado v2 `2 × 5 s` (`9,9 s`, doble `hard_cut` `42,19 / 42,24 dB`) | ✅ Activo (347 KB MP4 · 194 KB WebM) |
| 04 | `exercises/04-dns-naked-turkish-getup/` | `studio-mat-three-quarter.jpg` | ✅ 4 keyframes 2K (`Gate 0A/0C/0D/0E`, en Flow) | ✅ Aprobado `6 × 5 s` (`29,75 s`, 6/6 `hard_cut` `PSNR 40,10–41,86 dB`) | ✅ Activo (942 KB MP4 · 680 KB WebM) |
| 05 | `exercises/05-dns-shin-box-flow/` | `studio-mat-frontal.jpg` | ✅ 4 keyframes 2K (`Gate 0A v2/0B v2/0C v2/0D`, en Flow) | ✅ Aprobado Opción B bilateral B+A (`22,83 s`, 5/5 `hard_cut` `PSNR 40,06–42,13 dB`) | ✅ Activo (924 KB MP4 · 585 KB WebM) |
| 06 | `exercises/06-contrology-standing-rolldown/` | `studio-mat-lateral-90.jpg` | ✅ 2K `start-frame` + Gate 0B plancha alta (`c82eb538…`) | ✅ Aprobado `2 × 5 s` (`9,92 s`, doble `hard_cut` `42,74 / 40,92 dB`) | ✅ Activo (382 KB MP4 · 233 KB WebM) |
| 07 | `exercises/07-contrology-shoulder-bridge/` | `studio-mat-lateral-90.jpg` | ✅ 3 keyframes 2K (`start-frame`, `b25a65a8…`, `62e35686…`) | ✅ Aprobado `3 × 5 s` bilateral (`14,88 s`, triple `hard_cut` `41,71–42,29 dB`) | ✅ Activo (534 KB MP4 · 274 KB WebM) |
| 08 | `exercises/08-contrology-swan-dive/` | `studio-mat-lateral-90.jpg` | ✅ 2K `start-frame` + Gate 0B *Pilates Swan Prep* (`61a112a4…`, `46,84 dB`) | ✅ Aprobado `2 × 5 s` (`9,92 s`, doble `hard_cut` `42,52 / 43,60 dB`) | ✅ Activo (269 KB MP4 · 110 KB WebM) |
| 09 | `exercises/09-primal-predator-uncoil/` | `studio-mat-three-quarter.jpg` | ✅ 4 keyframes 2K (`start-frame` alejado, `rot-right`, `rot-left`, `peak-standing-y`) | ✅ Aprobado `4 × 5 s` bilateral (`19,75 s`, `hard_cut` + `0,12 s` xfade `38,87–42,39 dB`) | ✅ Activo (690 KB MP4 · 374 KB WebM) |
| 10 | `exercises/10-primal-crab-to-panther/` | `studio-mat-lateral-90.jpg` | ✅ 2K v6 Cangrejo mirando a la izquierda (`0e8ed414…`, 60 % tatami libre a la derecha) | ✅ Reconstruido v6 en Flow (`10,0 s`, `d7113779…`, inercia directa mismo brazo → 2 pasos Pantera con **rodillas suspendidas sin tocar esterilla** → vuelta abriendo pecho sin *morphing*, `Δ <= 1,49`) | ✅ Activo (507 KB MP4 · 380 KB WebM) |
| 11 | `exercises/11-primal-spine-wave/` | `studio-mat-lateral-90.jpg` | ✅ 3 keyframes 2K (`start-frame`, `wave-ext-peak`, `wave-flex-peak`) | ✅ Aprobado `3 × 5 s` (`14,79 s`, `hard_cut` + `0,12 s` xfade `38,94–42,65 dB`) | ✅ Activo (494 KB MP4 · 243 KB WebM) |
| 12 | `exercises/12-mob-cossack-squat-flow/` | `studio-mat-frontal.jpg` | ✅ 2K v3 `start-frame` *straddle* ancho `2×` real sobre `studio-mat-frontal.jpg` | ✅ Reconstruido v3 (`7,46 s`, toma única continua 3 lados pies fijos sin patinar, fondo `Δ <= 1,0`) | ✅ Activo (285 KB MP4 · 193 KB WebM) |
| 13 | `exercises/13-elastic-adumu-jumps/` | `studio-mat-three-quarter.jpg` | ✅ 2 keyframes 2K (`start-frame` techo libre + `peak-airborne`) | ✅ Aprobado `2 × 5 s` (`9,92 s`, doble `hard_cut` `41,44 / 43,21 dB`) | ✅ Activo (318 KB MP4 · 198 KB WebM) |
| 14 | `exercises/14-leon-hindu-pushups/` | `studio-mat-lateral-90.jpg` | ✅ 2K v4 `start-frame` V invertida larga sobre `studio-mat-lateral-90.jpg` | ✅ Reconstruido v4 (`6,96 s`, toma única 2 reps fluidas con **0 cm movimiento de pies** y **arco espinal profundo** en subida, `46,82 dB`) | ✅ Activo (272 KB MP4 · 181 KB WebM) |
| 15 | `exercises/15-leon-pullups-passive-hang/` | `studio-pullup-bar-mat.jpg` | ✅ 2 keyframes 2K (`start-frame` cuelgue libre + `peak-chin-over-bar` techo libre) | ✅ Aprobado `2 × 5 s` (`9,88 s`, `0,12 s` xfade + bucle `hard_cut` `43,23 dB`) | ✅ Activo (262 KB MP4 · 126 KB WebM) |
| 16 | `exercises/16-feline-cat-cow-breath/` | `studio-mat-lateral-90.jpg` | ✅ Reutilizado `#03` 2K mesa neutra | ✅ Aprobado toma única `8,0 s` (`45,2 dB`, `Δ <= 1,3`) | ✅ Activo (273 KB MP4 · 166 KB WebM) |
| 17 | `exercises/17-feline-open-book-spiral/` | `studio-mat-three-quarter.jpg` | ✅ 2K v3 lateral con rodillas apiladas a 90° | ✅ Aprobado toma única `8,0 s` (`47,0 dB` enmascarado, `Δ <= 1,59`) | ✅ Activo (347 KB MP4 · 225 KB WebM) |
| 18 | `exercises/18-feline-thread-the-needle/` | `studio-mat-three-quarter.jpg` | ✅ 2K cuadrupedia 3/4 | ✅ Aprobado toma única `8,0 s` (`Δ <= 1,3`) | ✅ Activo (326 KB MP4 · 232 KB WebM) |
| 19 | `exercises/19-feline-active-pigeon/` | `studio-mat-three-quarter.jpg` | ✅ 2K paloma nivelada 3/4 | ✅ Aprobado toma única `8,0 s` (`Δ <= 1,0`) | ✅ Activo (304 KB MP4 · 209 KB WebM) |
| 20 | `exercises/20-feline-puppy-pose/` | `studio-mat-lateral-90.jpg` | ✅ 2K perfil 90° caderas sobre rodillas | ✅ Aprobado toma única `8,0 s` (`45,0 dB`, `Δ <= 1,0`) | ✅ Activo (256 KB MP4 · 154 KB WebM) |
| 21 | `exercises/21-dns-deep-resting-squat/` | `studio-mat-three-quarter.jpg` | ✅ 2K v2 techo libre 25 % | ✅ Aprobado toma única `8,0 s` (`t2`, profundidad total talones planos, `Δ <= 1,48`) | ✅ Activo (207 KB MP4 · 133 KB WebM) |
| 22 | `exercises/22-contrology-swimming/` | `studio-mat-three-quarter.jpg` | ✅ 2K prono estirado 3/4 | ✅ Aprobado toma única `8,0 s` (`41,0 dB`, alternancia cruzada limpia, `Δ <= 1,0`) | ✅ Activo (317 KB MP4 · 224 KB WebM) |
| 23 | `exercises/23-contrology-the-saw/` | `studio-mat-frontal.jpg` | ✅ 2K sentado en V brazos en T | ✅ Aprobado toma única `6,5 s` (`t3`, espiral cruzada bilateral simétrica, `Δ <= 1,0`) | ✅ Activo (282 KB MP4 · 202 KB WebM) |
| 24 | `exercises/24-mob-floor-scorpion/` | `studio-mat-three-quarter.jpg` | ✅ 2K prono brazos en T | ✅ Aprobado toma única `8,0 s` (`t2`, pierna de base 100 % plana bilateral, `Δ <= 1,02`) | ✅ Activo (348 KB MP4 · 232 KB WebM) |
| 25 | `exercises/25-mob-elephant-walk/` | `studio-mat-lateral-90.jpg` | ✅ 2K laterales *Uttanasana* (`05536854…` / `916f8600…`, `48,54 dB`) | ⏳ En espera (prior del modelo levanta el pie; cero vídeos imperfectos) | ⏳ Mantiene guía SVG offline |
| 26 | `exercises/26-mob-reverse-tabletop/` | `studio-mat-lateral-90.jpg` | ✅ 2K sentado manos atrás perfil 90° | ✅ Aprobado toma única `8,0 s` (`t2`, 2 mesas horizontales completas, `Δ <= 1,48`) | ✅ Activo (240 KB MP4 · 141 KB WebM) |
| 27 | `exercises/27-elastic-directional-pogos/` | `studio-mat-three-quarter.jpg` | ✅ Reutilizado `#13` 2K (30 % techo libre) | ✅ Aprobado toma única `6,42 s` (`t2`, rebotes simultáneos en cruz sin apoyar talones, `Δ <= 1,57`) | ✅ Activo (214 KB MP4 · 155 KB WebM) |
| 28 | `exercises/28-primal-pendulum-hang/` | `studio-pullup-bar-mat.jpg` | ✅ Reutilizado `#15` 2K (28 % techo libre) | ✅ Aprobado toma única `8,0 s` (`38,3 dB`, péndulo lateral y espiral pélvica, `Δ <= 0,7`) | ✅ Activo (209 KB MP4 · 134 KB WebM) |
| 29 | `exercises/29-equip-staff-pass-windmill/` | `studio-wooden-staff-mat.jpg` | ✅ 3 keyframes 2K Flow agarre amplio *snatch* (`bb6d369a…`, `726bf6d1…`, `5127074e…`) | ✅ Aprobado 4 tramos Flow (`16,96 s`, pase atrás + molino bilateral con ambas manos fijas y pies planos) | ✅ Activo (627 KB MP4 · 380 KB WebM) |
| 30 | `exercises/30-equip-parallettes-neutral-push/` | `studio-parallettes-mat.jpg` | ✅ 2K plancha neutra en paralelas | ✅ Aprobado toma única `8,0 s` (`42,3 dB`, bajada profunda pecho bajo barras y pared oscura igualada) | ✅ Activo (317 KB MP4 · 197 KB WebM) |
