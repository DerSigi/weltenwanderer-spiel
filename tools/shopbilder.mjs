// Bilder der Waffen und Gadgets für den Shop des Bombenmodus: node tools/shopbilder.mjs → texturen/shop/<id>.webp (durchsichtig, 360 × 150).
// Nach Änderungen an den Modellen neu ausführen. Braucht Playwright.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url)), ZIEL = path.resolve(HIER, '../texturen/shop'); fs.mkdirSync(ZIEL, { recursive: true });
const js = (await esbuild.build({ bundle: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' }, stdin: { resolveDir: path.resolve(HIER, '../src'), contents: `
import * as THREE from 'three'; import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { weaponModel } from './game/weapons.js'; import { gearModel } from './game/gear.js'; import { WAREN } from './net/shop.js';
const W = 720, H = 300, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; const l = new THREE.DirectionalLight(0xfff0dc, 3); l.position.set(3, 5, 2); s.add(l);
window.bilder = () => { const out = {}; for (const w of Object.values(WAREN)) { if (!w.w && !w.g) continue;
  const m = w.w ? weaponModel(w.w) : gearModel(w.g, w.r), g = new THREE.Group(); g.add(m); m.rotation.y = w.w ? 0 : 0.6; m.rotation.x = 0; s.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), q = b.getSize(new THREE.Vector3()), seite = w.w ? Math.max(q.z, q.y * W / H) : Math.max(Math.hypot(q.x, q.z), q.y * 1.15 * W / H), h = seite * 0.54, k = new THREE.OrthographicCamera(-h, h, h * H / W, -h * H / W, 0.01, 20);
  if (w.w) k.position.set(c.x - 5, c.y + 0.35, c.z); else k.position.set(c.x, c.y + 1.6, c.z + 5); k.lookAt(c); r.setClearColor(0, 0); r.render(s, k); s.remove(g);
  const cv = document.createElement('canvas'); cv.width = W / 2; cv.height = H / 2; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, W / 2, H / 2); out[w.id] = cv.toDataURL('image/webp', 0.86); } return out; };` } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message));
await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
for (const [id, url] of Object.entries(await p.evaluate(() => window.bilder()))) { const d = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(ZIEL, id + '.webp'), d); console.log(id, (d.length / 1024).toFixed(1), 'KB'); }
await b.close();
