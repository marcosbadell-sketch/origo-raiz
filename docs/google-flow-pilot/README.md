# Piloto Google Flow (Veo) — Estructura Trazable ORIGO (RAÍZ) v1.1

Esta carpeta concentra de forma ordenada y trazable todos los ingredientes visuales (Opción 1), fotogramas iniciales por postura (Opción 2), prompts biomecánicos y descargas raw para los **15 ejercicios del piloto**.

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
    └── ... (hasta 15-leon-pullups-passive-hang/)
```

## 2. Estado de activos del Piloto (15 ejercicios)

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
| 10 | `exercises/10-primal-crab-to-panther/` | `studio-mat-lateral-90.jpg` | ✅ 6 keyframes 2K v2 pista lateral (`start-frame`, `crab-reach-left`, `panther-left`, `panther-right`, `crab-reach-right`, `low-crab-right`) | ✅ Reconstruido v2 (`15,71 s`, `5` tramos `3–4 s`, doble `hard_cut` `42,09 / 41,37 dB`, 2 pasos Pantera `+22,2 %` real) | ✅ Activo (764 KB MP4 · 503 KB WebM) |
| 11 | `exercises/11-primal-spine-wave/` | `studio-mat-lateral-90.jpg` | ✅ 3 keyframes 2K (`start-frame`, `wave-ext-peak`, `wave-flex-peak`) | ✅ Aprobado `3 × 5 s` (`14,79 s`, `hard_cut` + `0,12 s` xfade `38,94–42,65 dB`) | ✅ Activo (494 KB MP4 · 243 KB WebM) |
| 12 | `exercises/12-mob-cossack-squat-flow/` | `studio-mat-frontal.jpg` | ✅ 3 keyframes 2K v2 Opción A (`start-frame` straddle ancho, `cossack-right` y `cossack-left` *ass-to-grass* 100 % talón plano) | ✅ Reconstruido v2 (`11,79 s`, `3 × 4 s` transición baja rasante, bucle `40,54 dB`) | ✅ Activo (503 KB MP4 · 297 KB WebM) |
| 13 | `exercises/13-elastic-adumu-jumps/` | `studio-mat-three-quarter.jpg` | ✅ 2 keyframes 2K (`start-frame` techo libre + `peak-airborne`) | ✅ Aprobado `2 × 5 s` (`9,92 s`, doble `hard_cut` `41,44 / 43,21 dB`) | ✅ Activo (318 KB MP4 · 198 KB WebM) |
| 14 | `exercises/14-leon-hindu-pushups/` | `studio-mat-lateral-90.jpg` | ✅ 3 keyframes 2K v2 (`start-frame` V invertida + `mid-low-swoop` rozando tatami + `peak-upward-ext` arco profundo flotante) | ✅ Reconstruido v2 (`9,83 s`, 2 repeticiones fluidas a ritmo atlético `1,6×`, `39,77–40,95 dB`) | ✅ Activo (523 KB MP4 · 331 KB WebM) |
| 15 | `exercises/15-leon-pullups-passive-hang/` | `studio-pullup-bar-mat.jpg` | ✅ 2 keyframes 2K (`start-frame` cuelgue libre + `peak-chin-over-bar` techo libre) | ✅ Aprobado `2 × 5 s` (`9,88 s`, `0,12 s` xfade + bucle `hard_cut` `43,23 dB`) | ✅ Activo (262 KB MP4 · 126 KB WebM) |
