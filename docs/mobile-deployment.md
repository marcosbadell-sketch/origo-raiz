# Compatibilidad Android e iPhone (iOS) — ORIGO (RAÍZ)

ORIGO (RAÍZ) es una aplicación **100 % Local-First y Offline-First** diseñada para funcionar en móviles Android e iPhone sin backend externo ni conexión en exteriores (parques, montaña o modo avión).

---

## 1. Instalación inmediata como PWA (HTTPS en GitHub Pages)

El flujo `.github/workflows/deploy-pages.yml` publica automáticamente la PWA en HTTPS al hacer `push` a `main`, lo que habilita Service Worker offline, instalación a pantalla de inicio, GPS local (`navigator.geolocation`) y bloqueo de pantalla activa (`Wake Lock API`).

- **URL HTTPS de la PWA:** https://marcosbadell-sketch.github.io/origo-raiz/
- **Repositorio en GitHub:** https://github.com/marcosbadell-sketch/origo-raiz

### En iPhone / iPad (iOS Safari)
1. Abre la URL HTTPS de GitHub Pages en **Safari** (en iOS, Safari es necesario para instalar la PWA).
2. Pulsa el botón **Compartir** (cuadrado con flecha hacia arriba) y selecciona **"Añadir a pantalla de inicio"**.
3. Abre **ORIGO** desde el icono de la pantalla de inicio:
   - Se ejecuta a pantalla completa (`display: standalone`) con barra de estado oscura translúcida (`apple-mobile-web-app-status-bar-style: black-translucent`).
   - Respeta automáticamente el *notch* / *Dynamic Island* y la barra inferior mediante `viewport-fit=cover` y `env(safe-area-inset-*)`.
   - Usa el icono dedicado `apple-touch-icon.png` (180×180 px, fondo opaco `#111111`).
4. **Permisos y funcionamiento offline en iOS:**
   - **GPS local (carreras/sprints y test físico):** iOS pedirá permiso de ubicación la primera vez que inicies un bloque elegible. Los datos no salen del dispositivo.
   - **Audio y voz local:** la primera pulsación en iniciar sesión desbloquea `AudioContext` en iOS. Asegúrate de que el interruptor físico de silencio del iPhone no esté activado si deseas oír las señales sonoras.
   - **Persistencia local:** IndexedDB (`Dexie`) guarda todo el historial localmente; utiliza periódicamente la exportación de **Copia de Seguridad JSON** en la pestaña *Equipamiento* para conservar un respaldo portátil.

### En Android (Google Chrome / Edge / Brave)
1. Abre la URL HTTPS de GitHub Pages en **Chrome**.
2. Pulsa el aviso **"Instalar aplicación"** (o menú `⋮` → **"Añadir a pantalla de inicio" / "Instalar app"**).
3. Android instalará la app usando `pwa-192x192.png`, `pwa-512x512.png` y el icono adaptativo `pwa-maskable-512x512.png`.
4. Una vez cargada una vez, el Service Worker (`Workbox`) precachea todos los activos para uso 100 % offline.

---

## 2. Preparación del repositorio para empaquetado nativo (Capacitor: Android + iOS)

Cuando decidas publicar en **Google Play** y **App Store** (o necesites sensores/audio/GPS en segundo plano nativos en iOS), el repositorio ya está estructurado para envolver `origo-app/dist` con **Capacitor** sin reescribir la app React ni el motor biológico (`src/engine/`):

### Compilación compatible con WebView nativo
`origo-app/vite.config.ts` soporta la variable `VITE_BASE_PATH`:
- Desarrollo local: `/` (por defecto)
- GitHub Pages: `VITE_BASE_PATH=/origo-raiz/`
- Empaquetado nativo Capacitor (`webDir: 'dist'`): `VITE_BASE_PATH=./`

### Pasos futuros para añadir Capacitor (previa aprobación de arquitectura)
1. Instalar dentro de `origo-app/`:
   ```bash
   npm install @capacitor/core
   npm install -D @capacitor/cli
   npx cap init "ORIGO (RAÍZ)" "com.origo.raiz" --web-dir dist
   npm install @capacitor/android @capacitor/ios
   npx cap add android
   npx cap add ios
   ```
2. Compilar y sincronizar el bundle web offline:
   ```bash
   VITE_BASE_PATH=./ npm run build
   npx cap sync
   ```
3. Plugins nativos recomendados para mantener la arquitectura 100 % offline:
   - **Ubicación GPS:** `@capacitor/geolocation` (requiere `NSLocationWhenInUseUsageDescription` en `Info.plist` y `ACCESS_FINE_LOCATION` en `AndroidManifest.xml`).
   - **Pantalla activa (Wake Lock):** `@capacitor-community/keep-awake`.
   - **Vibración háptica:** `@capacitor/haptics`.
   - **Audio / TTS offline en iOS:** configurar `AVAudioSession` en modo playback/mixWithOthers si se requiere voz con el dispositivo en modo silencio o pantalla bloqueada.

### Compilar iOS trabajando desde Windows
Xcode solo corre en macOS, pero este repositorio puede compilar y firmar builds de iOS directamente mediante **GitHub Actions en runners `macos-latest`**:
- Al ser un repositorio público, los minutos de runners `macos-latest` de GitHub Actions están cubiertos sin coste para pruebas/compilación CI.
- El archivo `.gitignore` de la raíz ya bloquea cualquier fuga accidental de certificados y artefactos sensibles:
  - **Android:** `*.keystore`, `*.jks`, `key.properties`, `local.properties`, `*.apk`, `*.aab`, `android/build/`.
  - **iOS:** `*.p12`, `*.p8`, `*.cer`, `*.mobileprovision`, `AuthKey_*.p8`, `ios/App/Pods/`, `DerivedData/`, `*.ipa`.
- En producción, todos los certificados de firma deben guardarse exclusivamente como **GitHub Actions Secrets** cifrados.
