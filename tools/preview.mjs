// Rendert ein Modell zu PNG: node tools/preview.mjs src/buildings/xyz.js [exportName] [out.png] ["x,y,z,zielX,zielY,zielZ[,Bildwinkel]"]
import * as esbuild from 'esbuild';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const file = path.resolve(process.argv[2]); const exp = process.argv[3] || ''; 
const out = path.resolve(process.argv[4] || `previews/${path.basename(file, '.js')}${exp ? '-' + exp : ''}.png`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const entry = `
import * as THREE from 'three';
import { toon, palette, mesh } from '${path.resolve('src/world/materials.js')}';
import { makeRng } from '${path.resolve('src/world/noise.js')}';
import * as mod from '${file}';
import { TEXTUREN } from '${path.resolve('src/render/texturDateien.js')}';
import { ladeTexturen } from '${path.resolve('src/render/texturen.js')}';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const fns = Object.entries(mod).filter(([k, v]) => typeof v === 'function' && (!'${exp}' || k === '${exp}'));
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1000, 700); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(r.domElement); document.body.style.margin = 0;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fb0bc);
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.7;
const sun = new THREE.DirectionalLight(0xffe2bd, 3.4); sun.position.set(30, 50, 25); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); scene.add(sun);
const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 32), toon(palette.grass)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
let x = 0; const groups = [];
for (const [, fn] of fns) { const g = fn({ THREE, toon, palette, mesh, rng: makeRng(42) }); const b = new THREE.Box3().setFromObject(g); const w = b.max.x - b.min.x; g.position.x = x - b.min.x; x += w + 3; scene.add(g); groups.push(g); g.userData.update && g.userData.update(1.3); }
const box = new THREE.Box3(); groups.forEach(g => box.expandByObject(g)); const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()).length();
if (s < 3) ground.position.y = box.min.y - 0.02; // Waffen und Kleinteile liegen nicht halb im Boden
const cam = new THREE.PerspectiveCamera(40, 1000 / 700, 0.1, 2000); cam.position.set(c.x + s * 0.75, c.y + s * 0.5, c.z + s * 0.95); cam.lookAt(c);
const K = ${JSON.stringify((process.argv[5] || '').split(',').filter(Boolean).map(Number))}; // eigene Kamera, z. B. Blick vom Fahrersitz
if (K.length > 5) { if (K[6]) { cam.fov = K[6]; cam.near = 0.03; cam.updateProjectionMatrix(); } cam.position.set(K[0], K[1], K[2]); cam.lookAt(K[3], K[4], K[5]); groups.forEach(g => { g.position.x = 0; }); }
ladeTexturen(TEXTUREN, 512).then(() => { r.render(scene, cam); document.title = 'done'; });
`;
const res = await esbuild.build({ stdin: { contents: entry, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' } });
const html = `<!doctype html><html><body><script>${res.outputFiles[0].text}</script></body></html>`;
const tmp = path.join(os.tmpdir(), `ww_p_${process.pid}.html`); fs.writeFileSync(tmp, html);
execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--window-size=1000,700', '--virtual-time-budget=5000', `--screenshot=${out}`, 'file://' + tmp], { stdio: 'ignore', timeout: 120000 });
fs.unlinkSync(tmp); console.log('Vorschau:', out);
