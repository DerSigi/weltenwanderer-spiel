// Bildfolgen der Ansehen-Bewegungen (src/game/ansehen.js): node tools/ansehen-bilder.mjs <Ordner> [id …] [bilder=12] [breite=420]
// Je Waffe ein Bogen mit gleichmäßig verteilten Einzelbildern der Ich-Ansicht, Zeit in Sekunden oben links. Ohne id alle. Braucht Playwright.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), args = process.argv.slice(2), wert = (n, d) => +(args.find(a => a.startsWith(n + '='))?.slice(n.length + 1) ?? d);
const ziel = path.resolve(args[0] || 'ansehen-bilder'), ids = args.slice(1).filter(a => !a.includes('=')), N = wert('bilder', 12), B = wert('breite', 420), src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src'); fs.mkdirSync(ziel, { recursive: true });
const js = (await esbuild.build({ bundle: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' }, stdin: { resolveDir: src, contents: `
import * as THREE from 'three'; import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createEgoWaffe } from './game/egoWaffe.js'; import { waffenDef } from './game/weapons.js'; import { WAFFEN } from './game/ansehen.js'; import { Partikel } from './game/effekte.js'; import { TEXTUREN } from './render/texturDateien.js'; import { ladeTexturen } from './render/texturen.js';
const N = ${N}, W = ${B}, H = Math.round(W * 0.64), SP = 4, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
const s = new THREE.Scene(); s.background = new THREE.Color(0x55606a); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.8; const l = new THREE.DirectionalLight(0xffe8cc, 2.6); l.position.set(-2, 4, 3); s.add(l);
const k = new THREE.PerspectiveCamera(${wert('winkel', 72)}, W / H, 0.02, 50); s.add(k); const teil = new Partikel(s, 1400); let ego = null;
window.bereit = ladeTexturen(TEXTUREN, 512); window.alle = Object.keys(WAFFEN);
window.bogen = async (id) => { ego ||= createEgoWaffe({ camera: k, scene: s, partikel: () => teil }); teil.leeren(); ego.setWaffe(id, waffenDef(id), 30); if (WAFFEN[id].drache) await new Promise(f => setTimeout(f, 800)); // seine Schrift lädt als Bild
  const z = { yaw: 0, pitch: 0, t: 0 }, tick = (dt) => { ego.update(dt, z); s.updateMatrixWorld(true); teil.update(dt); };
  for (let i = 0; i < 80; i++) tick(1 / 60); ego.ansehen(); const d = WAFFEN[id].d, c = document.createElement('canvas'); c.width = W * SP; c.height = H * Math.ceil(N / SP); const x = c.getContext('2d'); x.font = '16px sans-serif'; let t = 0;
  for (let i = 0; i < N; i++) { const bis = d * (i + 1) / (N + 1); while (t < bis) { tick(1 / 60); t += 1 / 60; } r.render(s, k); const a = i % SP * W, b = (i / SP | 0) * H; x.drawImage(r.domElement, a, b); x.fillStyle = '#fff'; x.fillText(t.toFixed(2), a + 6, b + 18); }
  for (let i = 0; i < 80; i++) tick(1 / 60); return c.toDataURL('image/jpeg', 0.85); };` } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); await p.evaluate(() => window.bereit);
for (const id of ids.length ? ids : await p.evaluate(() => window.alle)) { const url = await p.evaluate(i => window.bogen(i), id), f = path.join(ziel, id.replace(':', '-') + '.jpg'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); }
await b.close();
