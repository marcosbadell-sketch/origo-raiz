# Control de Versiones y Releases — ORIGO (RAÍZ)

Esta guía define el flujo oficial de control de versiones, ramas, etiquetado semántico y publicación de releases en GitHub (`https://github.com/marcosbadell-sketch/origo-raiz`) para proteger siempre el estado estable de la aplicación.

---

## 1. Esquema de Versionado (SemVer 2.0.0) y Criterio de Hito Objetivo

Cada versión oficial sigue el formato **`vMAJOR.MINOR.PATCH`** (por ejemplo, `v1.0.0`), y **solo se cierra al alcanzar un hito objetivo completo y validado** (nunca en commits parciales o pruebas intermedias):

- **`PATCH` (`v1.0.1`)**: corrección cerrada y verificada de fallos relevantes o regresiones en producción/móvil sin romper funcionalidades ni contratos.
- **`MINOR` (`v1.1.0`)**: hito funcional o visual completo y aprobado (p. ej., evolución completa de animaciones SVG, nueva capacidad de entrenamiento/analítica o empaquetado nativo Capacitor), manteniendo intactos `domain.ts`, `OrigoDatabase version(1)` y `backup.ts` (`schema_version: 1`).
- **`MAJOR` (`v2.0.0`)**: cambios incompatibles en arquitectura, contratos de dominio o migraciones de esquema de datos (requiere aprobación explícita y plan de migración de IndexedDB/backup).

> **Regla de oro:** El trabajo intermedio se desarrolla en ramas (`feat/*`, `fix/*`, `exp/*`) y se registra bajo `## [Sin publicar]` en [CHANGELOG.md](../CHANGELOG.md). Solo cuando el hito esté validado y el usuario confirme su cierre se emite el tag `vX.Y.Z` y se publica la GitHub Release oficial (gestionable también directamente desde GitHub Web si Git CLI no tiene credenciales guardadas).

### Regla de sincronización obligatoria
El workflow `.github/workflows/release.yml` exige que los siguientes cuatro puntos coincidan exactamente antes de publicar una release:
1. Tag Git anotado: `vX.Y.Z`
2. `origo-app/package.json` → `"version": "X.Y.Z"`
3. `origo-app/package-lock.json` → `"version": "X.Y.Z"` (raíz y `packages[""]`)
4. Sección `## [X.Y.Z] - AAAA-MM-DD` en [CHANGELOG.md](../CHANGELOG.md)

---

## 2. Modelo de Ramas Seguro (Evitar Regresiones en `main`)

| Rama / Ref | Propósito | Reglas |
| --- | --- | --- |
| `main` | **Línea estable de producción**. Despliega automáticamente a GitHub Pages (`deploy-pages.yml`). | Nunca experimentar directamente aquí; integrar cambios mediante rama + PR en verde (`ci.yml`). |
| `feat/<nombre>` | Nuevas funcionalidades o mejoras mayores. | Creada desde `main`; se valida con CI antes de fusionar. |
| `fix/<nombre>` | Corrección de errores específicos. | Creada desde `main` (o desde un tag/rama de release para *hotfixes*). |
| `exp/<nombre>` | Pruebas visuales o prototipos exploratorios. | Se puede descartar sin afectar jamás a `main`. |
| `vX.Y.Z` (tag) | **Instantánea inmutable oficial** y GitHub Release publicada (`release.yml`). | Nunca reescribir ni mover un tag oficial ya publicado. |

### Ejemplo de flujo diario seguro
```powershell
# 1. Crear una rama limpia desde main antes de probar un cambio
git switch main
git pull --ff-only origin main
git switch -c feat/mi-mejora

# 2. Desarrollar, verificar localmente y subir la rama
npm.cmd --prefix origo-app run typecheck
npm.cmd --prefix origo-app run lint -- --deny-warnings
npm.cmd --prefix origo-app test
npm.cmd --prefix origo-app run build
git add -A
git commit -m "feat(svg): descripcion concisa del cambio"
git push -u origin feat/mi-mejora

# 3. Abrir Pull Request en GitHub -> esperar CI en verde -> fusionar en main
```

Si un experimento en `exp/mi-prueba` no convence, basta con volver a `main` y borrar la rama local sin tocar el historial estable:
```powershell
git switch main
git branch -D exp/mi-prueba
```

---

## 3. Cómo Publicar una Nueva Versión Oficial (`vX.Y.Z`)

1. Asegúrate de estar en `main` limpio y actualizado:
   ```powershell
   git switch main
   git pull --ff-only origin main
   git status --short
   ```
2. Actualiza la versión en `origo-app/package.json` y `origo-app/package-lock.json` (raíz y `packages[""]`) a `X.Y.Z`, y mueve los cambios de `## [Sin publicar]` a `## [X.Y.Z] - AAAA-MM-DD` en `CHANGELOG.md` (actualizando también los enlaces de comparación al final del archivo).
3. Ejecuta las verificaciones obligatorias en local:
   ```powershell
   Push-Location origo-app; npx.cmd tsc --noEmit; Pop-Location
   npm.cmd --prefix origo-app run typecheck
   npm.cmd --prefix origo-app run lint -- --deny-warnings
   npm.cmd --prefix origo-app test
   npm.cmd --prefix origo-app run build
   ```
4. Crea el commit de release, el **tag anotado** y súbelos juntos a GitHub:
   ```powershell
   git add origo-app/package.json origo-app/package-lock.json CHANGELOG.md PROGRESS.md
   git commit -m "chore(release): vX.Y.Z"
   git tag -a vX.Y.Z -m "ORIGO (RAÍZ) vX.Y.Z"
   git push origin main --follow-tags
   ```
5. Automáticamente, GitHub Actions ejecutará:
   - **`CI — Verificación ORIGO (RAÍZ)`** (`ci.yml`)
   - **`Deploy PWA — GitHub Pages`** (`deploy-pages.yml`)
   - **`Release — Versión Oficial ORIGO (RAÍZ)`** (`release.yml`), que publica la GitHub Release `vX.Y.Z` con las notas de `CHANGELOG.md`, los paquetes PWA `.zip` (GitHub Pages y portable `./`) y el archivo `SHA256SUMS.txt`.

---

## 4. Restauración y Rollback Seguro a una Versión Oficial

- **Inspeccionar una versión anterior sin perder nada:**
  ```powershell
  git checkout v1.0.0
  # Al terminar, volver a main:
  git switch main
  ```
- **Crear una rama de restauración o hotfix a partir de `v1.0.0`:**
  ```powershell
  git switch -c fix/volver-a-v1.0.0 v1.0.0
  ```
- **Deshacer un commit ya subido a `main` de forma trazable (sin reescribir historial remoto):**
  ```powershell
  git revert <hash-del-commit>
  git push origin main
  ```

---

## 5. Protección Recomendada de `main` en GitHub

Para blindar el repositorio desde la interfaz web de GitHub (**Settings → Rules → Rulesets** o **Settings → Branches**):
1. Proteger la rama `main`:
   - Activar **Require a pull request before merging** (o permitir bypass solo al propietario para `chore(release)`).
   - Activar **Require status checks to pass before merging** y seleccionar el check **`Typecheck, Lint, Tests y Build PWA/Móvil`**.
   - Activar **Block force pushes** y **Restrict deletions**.
2. Proteger los tags oficiales `v*` (en **Settings → Rules → Rulesets → New tag ruleset**, patrón `v*`):
   - Activar **Restrict updates** y **Restrict deletions** para que ninguna versión oficial pueda modificarse o borrarse por error.

---

## 6. Convención de Mensajes de Commit

Se recomienda **Conventional Commits**:
- `feat(modulo): ...` — nueva funcionalidad
- `fix(modulo): ...` — corrección de bug
- `refactor(modulo): ...` — refactor sin cambio funcional
- `test(modulo): ...` — pruebas nuevas o ajustadas
- `docs: ...` — documentación (`README.md`, `PROGRESS.md`, `docs/`)
- `chore(release): vX.Y.Z` — corte de versión oficial
