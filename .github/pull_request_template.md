## Resumen del cambio

<!-- Describe qué cambia, por qué y cómo probarlo -->

## Invariantes de ORIGO (RAÍZ)

- [ ] `origo-app/src/types/domain.ts`, `OrigoDatabase version(1)` y `src/db/backup.ts` (`schema_version: 1`) permanecen intactos (o cuentan con aprobación explícita y migración).
- [ ] `origo-app/src/engine/` mantiene pureza estricta (sin React, DOM ni llamadas de red) y `trafficLight.ts` no se altera sin aprobación.
- [ ] El catálogo congelado de 113 ejercicios (`src/data/exercises.ts`, `src/data/catalog/*.ts`) permanece intacto.
- [ ] La app sigue siendo 100 % local-first y offline-first (cero llamadas de red ni activos remotos).

## Control de versiones y verificaciones

- [ ] Se ha actualizado `CHANGELOG.md` bajo `## [Sin publicar]` (o sección de release correspondiente).
- [ ] `npx tsc --noEmit` y `npm --prefix origo-app run typecheck` en verde.
- [ ] `npm --prefix origo-app run lint -- --deny-warnings` en verde (`0 warnings, 0 errors`).
- [ ] `npm --prefix origo-app test` en verde.
- [ ] `npm --prefix origo-app run build` en verde.
