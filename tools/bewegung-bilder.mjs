// Bildfolgen der Ich-Ansicht und der Figuren: node tools/bewegung-bilder.mjs <Ordner> <Szene,…|alle> [id …] [bilder=12] [breite=420] [winkel=72] [seite=1]
// Szenen: huefte (Schüsse im Takt der Waffe), sprintschuss, ansehen (im Sprint), ducken, hinlegen, aufstehen, robben, rutschen; figur (Hinlegen und Aufstehen von der Seite).
// Dieselben Klassen wie im Spiel (egoWaffe, bewegung, haltungsbild, animation), Zeit in Sekunden oben links. Braucht Playwright.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), args = process.argv.slice(2), wert = (n, d) => +(args.find(a => a.startsWith(n + '='))?.slice(n.length + 1) ?? d);
const frei = args.filter(a => !a.includes('=')), ziel = path.resolve(frei[0] || 'bewegung-bilder'), ids = frei.slice(2), src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src'); fs.mkdirSync(ziel, { recursive: true });
const js = (await esbuild.build({ bundle: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' }, stdin: { resolveDir: src, contents: `
import * as THREE from 'three'; import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createEgoWaffe } from './game/egoWaffe.js'; import { waffenDef, weaponModel, WEAPON_IDS } from './game/weapons.js'; import { WAFFEN } from './game/ansehen.js'; import { TEXTUREN } from './render/texturDateien.js'; import { ladeTexturen } from './render/texturen.js';
import { Haltung } from './game/bewegung.js'; import { HaltungsBild } from './game/haltungsbild.js'; import { Leben } from './characters/animation.js'; import { buildSkinnedPlayer, SKINS } from './characters/skins/index.js'; import { toon, palette, mesh } from './world/materials.js'; import { makeRng } from './world/noise.js';
const N = ${wert('bilder', 12)}, W = ${wert('breite', 420)}, H = Math.round(W * 0.64), SP = 4, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
const s = new THREE.Scene(); s.background = new THREE.Color(0x55606a); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.8; const l = new THREE.DirectionalLight(0xffe8cc, 2.6); l.position.set(-2, 4, 3); s.add(l);
const boden = new THREE.GridHelper(40, 80, 0x8a949c, 0x6d777f); s.add(boden); const k = new THREE.PerspectiveCamera(${wert('winkel', 72)}, W / H, 0.02, 50); s.add(k); let ego = null;
window.bereit = ladeTexturen(TEXTUREN, 512); window.alle = WEAPON_IDS;
const SZENEN = {
  huefte: { d: 1.6 }, sprintschuss: { vor: { sprint: 1, tempo: 7.7 }, z: { sprint: 1, tempo: 7.7 }, d: 1.2, ab: 0.15 },
  ansehen: { vor: { sprint: 1, tempo: 7.7 }, z: { sprint: 1, tempo: 7.7 }, ansehen: 1 },
  ducken: { nach: 'crouch', d: 0.7 }, hinlegen: { nach: 'prone', d: 1.1 }, aufstehen: { von: 'prone', nach: 'stand', d: 1.1 }, robben: { von: 'prone', nach: 'prone', z: { tempo: 1 }, d: 2 }, rutschen: { vor: { sprint: 1, tempo: 7.7 }, z: { tempo: 9 }, nach: 'slide', d: 0.9 },
};
window.szenen = Object.keys(SZENEN);
function bogen(d, tick, sicht) { const c = document.createElement('canvas'); c.width = W * SP; c.height = H * Math.ceil(N / SP); const x = c.getContext('2d'); x.font = '16px sans-serif'; let t = 0;
  for (let i = 0; i < N; i++) { const bis = d * i / (N - 1); while (t < bis - 1e-6) { tick(1 / 120, t); t += 1 / 120; } sicht?.(); s.updateMatrixWorld(true); r.render(s, k); const a = i % SP * W, b = (i / SP | 0) * H; x.drawImage(r.domElement, a, b); x.fillStyle = '#fff'; x.fillText(t.toFixed(2), a + 6, b + 18); } return c.toDataURL('image/jpeg', 0.85); }
window.ich = (szene, id) => { ego ||= createEgoWaffe({ camera: k, scene: s }); const S = SZENEN[szene], def = waffenDef(id), h = new Haltung(), hb = new HaltungsBild(), z = { yaw: 0, pitch: 0, phase: 0 }, takt = def.nah ? 9 : 1 / def.rps, folge = def.auto ? 8 : szene === 'huefte' ? 2 : 1; h.setze(S.von || 'stand'); ego.setWaffe(null); for (let i = 0; i < 30; i++) ego.update(1 / 60, z); ego.setWaffe(id, def, 30); ego.gruppe.visible = true;
  let schuesse = 0, naechster = S.ab || 0.05;
  const tick = (dt, t) => { if (t >= 0) { Object.assign(z, S.z); if (S.nach) h.h = h.vorschau(S.nach, dt); if ((szene === 'huefte' || szene === 'sprintschuss') && !def.nah && schuesse < folge && t >= naechster) { ego.anlegen(); ego.schuss(); schuesse++; naechster += takt; } }
    z.phase += (z.tempo || 0) * dt * 2; hb.update(dt, h.h, S.nach === 'slide' && t >= 0); for (const n of ['ducken', 'liegen', 'stuetz', 'rutsch', 'hub']) z[n] = hb[n]; ego.update(dt, z); k.position.set(0, h.auge, -z.phase / 4 % 1); k.rotation.set(0, 0, hb.roll); };
  Object.assign(z, { sprint: 0, tempo: 0 }, S.vor); for (let i = 0; i < 180; i++) tick(1 / 120, -1); if (S.ansehen) ego.ansehen(); return bogen(S.ansehen ? WAFFEN[id].d : S.d, tick); };
window.figur = (id, seite) => { if (ego) ego.gruppe.visible = false; const f = buildSkinnedPlayer({ THREE, toon, palette, mesh, rng: makeRng(7) }, SKINS[0], 0x3f6fa8), p = f.userData.parts, L = new Leben(p, 5); p.handR.add(weaponModel(id)); s.add(f); let u = 0;
  const pose = (t) => t < 0.1 ? 'idle' : t < 0.34 ? 'crouch' : t < 1.5 ? 'prone' : t < 1.8 ? 'crouch' : 'idle', tick = (dt, t) => { L.schritt(dt, { pose: pose(t), dx: 0, dy: 0, dz: 0, yaw: 0, pitch: 0 }); L.pose(dt); };
  for (let i = 0; i < 120; i++) tick(1 / 120, 0); k.position.set(-2.4 * seite, 0.9, -1.3); k.lookAt(0, 0.65, -0.1); const url = bogen(2.3, tick); f.removeFromParent(); return url; };` } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); await p.evaluate(() => window.bereit);
const szenen = !frei[1] || frei[1] === 'alle' ? [...await p.evaluate(() => window.szenen), 'figur'] : frei[1].split(',');
for (const sz of szenen) for (const id of ids.length ? ids : await p.evaluate(() => window.alle)) { const url = await p.evaluate(([a, i, s]) => a === 'figur' ? window.figur(i, s) : window.ich(a, i), [sz, id, wert('seite', 1)]), f = path.join(ziel, sz + '-' + id.replace(':', '-') + '.jpg'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); }
await b.close();
