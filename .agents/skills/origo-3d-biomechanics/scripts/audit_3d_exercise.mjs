import fs from 'node:fs'
import path from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const WORKSPACE_ROOT = path.resolve(__dirname, '../../../..')
const APP_ROOT = path.join(WORKSPACE_ROOT, 'origo-app')
const requireFromApp = createRequire(path.join(APP_ROOT, 'package.json'))
const { createServer } = requireFromApp('vite')

const exerciseIds = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const outDirFlag = process.argv.find((a) => a.startsWith('--out='))
const OUT_ROOT = outDirFlag
  ? path.resolve(outDirFlag.slice('--out='.length))
  : path.join(
      'C:/Users/marco/.gemini/antigravity/brain/646a8db6-ec04-413f-8c60-14812633365d/scratch/audit3d',
    )

if (exerciseIds.length === 0) {
  console.error(
    'Usage: node audit_3d_exercise.mjs <exercise-id> [exercise-id-2 ...] [--out=DIR]',
  )
  process.exit(1)
}

fs.mkdirSync(OUT_ROOT, { recursive: true })

const AUDIT_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>ORIGO 3D Multi-Angle Auditor</title>
  <style>html,body{margin:0;padding:0;background:#101114;overflow:hidden;}</style>
</head>
<body>
<script>
window.addEventListener('error', (e) => {
  fetch('/__audit_log', { method: 'POST', body: 'ERR: ' + (e.message || e.error) })
    .finally(() => fetch('/__audit_done?err=1', { method: 'POST' })).catch(() => {});
});
window.addEventListener('unhandledrejection', (e) => {
  fetch('/__audit_log', { method: 'POST', body: 'PROMISE_ERR: ' + (e.reason?.stack || e.reason) })
    .finally(() => fetch('/__audit_done?err=1', { method: 'POST' })).catch(() => {});
});
</script>
<script type="module">
import * as THREE from 'three';
import { ORIGO_RIG_V2, solveSkeleton3D, validateExerciseMotion3D } from '/src/engine/biomechanics3d/index.ts';
import { getExercise3DMotionSpec } from '/src/data/motion3d/registry.ts';
import { OrigoMannequin3D } from '/src/components/viewer3d/OrigoMannequin3D.ts';
import { createOrigoStudioEnvironment } from '/src/components/viewer3d/OrigoProps3D.ts';
import { setupOrigoStudioLighting } from '/src/components/viewer3d/studioLighting.ts';

const params = new URLSearchParams(window.location.search);
const ids = (params.get('ids') || '').split(',').filter(Boolean);
const W = 640, H = 360;

const log = (m) => fetch('/__audit_log', { method: 'POST', body: String(m) });

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
document.body.appendChild(renderer.domElement);

const ANGLES = ['lateral', 'three_quarter', 'frontal'];

for (const id of ids) {
  const spec = getExercise3DMotionSpec(id);
  if (!spec) {
    await log('MISSING_SPEC: ' + id);
    continue;
  }

  const report = validateExerciseMotion3D(spec, undefined, ORIGO_RIG_V2);
  await log('VALIDATED ' + id + ': ok=' + report.ok + ' drift=' + report.maxAnchorDriftMm + 'mm stretch=' + report.maxBoneStretchMm + 'mm minY=' + report.minJointYMm + 'mm');

  const scene = new THREE.Scene();
  const lightingRig = setupOrigoStudioLighting(renderer, scene);

  const studio = createOrigoStudioEnvironment(spec.equipment);
  scene.add(studio.group);

  const mannequin = new OrigoMannequin3D(ORIGO_RIG_V2);
  scene.add(mannequin.group);

  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 30);

  // Sample exact 6 stepCueProgress instants across 3 required angles!
  const cues = spec.stepCueProgress.slice(0, 6);
  while (cues.length < 6) cues.push(cues.length / 6);

  for (let ai = 0; ai < ANGLES.length; ai++) {
    const angleId = ANGLES[ai];
    const preset = spec.cameraPresets.find((p) => p.id === angleId) || spec.cameraPresets[0];
    camera.fov = preset.fov;
    camera.position.set(preset.position.x, preset.position.y, preset.position.z);
    camera.lookAt(preset.target.x, preset.target.y, preset.target.z);
    camera.updateProjectionMatrix();

    for (let ci = 0; ci < cues.length; ci++) {
      const frame = spec.evaluate(cues[ci], ORIGO_RIG_V2);
      const solved = solveSkeleton3D(frame, ORIGO_RIG_V2);
      mannequin.applyPose(solved);
      renderer.render(scene, camera);

      const blob = await new Promise((res) => renderer.domElement.toBlob(res, 'image/png'));
      const fname = id + '__' + ai + '_' + angleId + '__' + ci;
      const resp = await fetch('/__audit_frame/' + fname, {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: blob,
      });
      if (!resp.ok) throw new Error('Failed upload ' + fname);
    }
  }

  mannequin.dispose();
  studio.dispose();
  lightingRig.dispose();
}

await fetch('/__audit_done', { method: 'POST' });
</script>
</body>
</html>`

const framesDir = path.join(OUT_ROOT, '_frames')
fs.mkdirSync(framesDir, { recursive: true })

let finished = false
let chromeProc = null

const server = await createServer({
  root: APP_ROOT,
  server: { host: '127.0.0.1', port: 0, strictPort: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'origo-3d-audit-middleware',
      configureServer(srv) {
        srv.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, 'http://127.0.0.1')
          if (url.pathname === '/__audit.html') {
            const html = await srv.transformIndexHtml(url.pathname, AUDIT_HTML)
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(html)
            return
          }
          if (req.method === 'POST' && url.pathname === '/__audit_log') {
            const chunks = []
            req.on('data', (c) => chunks.push(c))
            req.on('end', () => {
              console.log('[AUDIT]', Buffer.concat(chunks).toString('utf8'))
              res.end('ok')
            })
            return
          }
          if (req.method === 'POST' && url.pathname.startsWith('/__audit_frame/')) {
            const name = url.pathname
              .slice('/__audit_frame/'.length)
              .replace(/[^a-zA-Z0-9_-]/g, '')
            const chunks = []
            req.on('data', (c) => chunks.push(c))
            req.on('end', () => {
              fs.writeFileSync(path.join(framesDir, `${name}.png`), Buffer.concat(chunks))
              res.end('ok')
            })
            return
          }
          if (req.method === 'POST' && url.pathname === '/__audit_done') {
            res.end('ok')
            finished = true
            const hasErr = url.searchParams.get('err') === '1'
            setTimeout(async () => {
              if (chromeProc && !chromeProc.killed) chromeProc.kill()
              await srv.close()
              if (hasErr) process.exit(1)
              buildSheets()
              process.exit(0)
            }, 120)
            return
          }
          next()
        })
      },
    },
  ],
})

await server.listen()
const addr = server.httpServer.address()
const port = typeof addr === 'object' && addr ? addr.port : 5173
const targetUrl = `http://127.0.0.1:${port}/__audit.html?ids=${encodeURIComponent(exerciseIds.join(','))}`
console.log('Vite 3D audit server:', targetUrl)

const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const userDataDir = path.join(OUT_ROOT, '_chrome_profile')
fs.mkdirSync(userDataDir, { recursive: true })

chromeProc = spawn(
  chromePath,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--user-data-dir=${userDataDir}`,
    '--window-size=640,360',
    targetUrl,
  ],
  { stdio: ['ignore', 'pipe', 'pipe'] },
)

chromeProc.stderr.on('data', (d) => {
  const s = d.toString()
  if (/CONSOLE|TypeError|SyntaxError|Uncaught|WebGL/i.test(s)) {
    console.error('[CHROME]', s.trim())
  }
})

setTimeout(async () => {
  if (!finished) {
    console.error('Audit timeout!')
    if (chromeProc && !chromeProc.killed) chromeProc.kill()
    await server.close()
    process.exit(1)
  }
}, 120000)

function buildSheets() {
  // For each exercise, stack 3 rows (Lateral, 3/4, Frontal) x 6 columns (6 execution steps) = 18-panel audit sheet!
  for (const id of exerciseIds) {
    const files = fs
      .readdirSync(framesDir)
      .filter((f) => f.startsWith(`${id}__`) && f.endsWith('.png'))
      .sort()
    if (files.length !== 18) {
      console.error(`Expected 18 frames for ${id}, got ${files.length}`)
      continue
    }
    const inputs = files.flatMap((f) => ['-i', path.join(framesDir, f)])
    const layout = []
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        const x = c === 0 ? '0' : Array.from({ length: c }, (_, i) => `w${i}`).join('+')
        const y = r === 0 ? '0' : Array.from({ length: r }, (_, i) => `h${i * 6}`).join('+')
        layout.push(`${x}_${y}`)
      }
    }
    const outJpg = path.join(OUT_ROOT, `${id}_multiangle.jpg`)
    execFileSync(
      'ffmpeg',
      [
        '-y',
        ...inputs,
        '-filter_complex',
        `xstack=inputs=18:layout=${layout.join('|')},scale=1920:-1:flags=lanczos`,
        '-frames:v',
        '1',
        '-q:v',
        '3',
        outJpg,
      ],
      { stdio: 'pipe' },
    )
    console.log('WROTE MULTI-ANGLE SHEET:', outJpg)
  }
}
