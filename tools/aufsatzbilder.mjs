// Bilder der Waffenaufsätze: node tools/aufsatzbilder.mjs <Ordner> [waffe,…] [seite|ziel|huefte|lose,…]
// seite = Waffe von rechts, je Aufsatz ein Feld; ziel = Blick durch das Visier; huefte = Ich-Ansicht mit Händen; lose = die Aufsätze einzeln, wie sie am Boden liegen.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), [ordner = 'aufsatzbilder', wahl = '', arten = 'seite'] = process.argv.slice(2), src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src'); fs.mkdirSync(ordner, { recursive: true });
const js = (await esbuild.build({ bundle: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' }, stdin: { resolveDir: src, contents: `
import * as THREE from 'three'; import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createEgoWaffe } from './game/egoWaffe.js'; import { weaponModel, WEAPON_IDS } from './game/weapons.js'; import { AUFSATZ_IDS, AUFSAETZE, aufsaetzeFuer, waffeMit } from './game/aufsaetze.js'; import { aufsatzModell } from './weapons/aufsatzModelle.js'; import { fovForZoom } from './game/aim.js';
import { TEXTUREN } from './render/texturDateien.js'; import { ladeTexturen } from './render/texturen.js'; import { toon } from './world/materials.js';
const W = 480, H = 300, SP = 3, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
const s = new THREE.Scene(); s.background = new THREE.Color(0x7d8b93); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.9; const l = new THREE.DirectionalLight(0xffe8cc, 2.6); l.position.set(2, 4, 3); s.add(l);
const k = new THREE.PerspectiveCamera(72, W / H, 0.02, 60); s.add(k); const netz = new THREE.GridHelper(40, 40, 0x59666d, 0x65737a); netz.position.y = -1.4; s.add(netz);
window.bereit = ladeTexturen(TEXTUREN, 512); window.alle = WEAPON_IDS; let ego;
window.bogen = (art, w) => {
  const felder = art === 'lose' ? AUFSATZ_IDS.map(x => [x]) : art === 'ziel' ? [[], ...aufsaetzeFuer(w).filter(x => AUFSAETZE[x].platz === 'visier').map(x => [x])] : [[], ...aufsaetzeFuer(w).map(x => [x]), ['visier', 'muendung', 'griff', 'magazin'].map(p => aufsaetzeFuer(w).filter(x => AUFSAETZE[x].platz === p).pop()).filter(Boolean)];
  const c = document.createElement('canvas'); c.width = W * SP; c.height = H * Math.ceil(felder.length / SP); const x = c.getContext('2d'); x.font = '16px sans-serif'; x.fillStyle = '#fff';
  felder.forEach((auf, i) => {
    let m = null; if (ego) ego.gruppe.visible = false; k.rotation.set(0, 0, 0); k.position.set(0, 0, 0);
    if (art === 'seite' || art === 'lose') { m = art === 'lose' ? aufsatzModell(auf[0], { toon }) : weaponModel(w, auf); s.add(m); const b = new THREE.Box3().setFromObject(m), M = b.getCenter(new THREE.Vector3()), g = b.getSize(new THREE.Vector3()), d = Math.max(g.z / 1.6, g.y, 0.05) * 1.05; k.fov = 40; k.position.set(M.x + d * 1.25, M.y + d * 0.35, M.z - d * 0.25); k.lookAt(M); }
    else { ego ||= createEgoWaffe({ camera: k, scene: s }); const def = waffeMit(w, auf); ego.setWaffe(null); for (let j = 0; j < 40; j++) ego.update(1 / 60, { yaw: 0, pitch: 0, phase: 0 }); ego.setWaffe(w, def, 30); ego.gruppe.visible = true; const z = { yaw: 0, pitch: 0, phase: 0, zielen: art === 'ziel' ? 1 : 0, zoom: def.zoom }; for (let j = 0; j < 90; j++) ego.update(1 / 60, z); k.fov = art === 'ziel' ? fovForZoom(def.zoom) : 72; }
    k.updateProjectionMatrix(); s.updateMatrixWorld(true); r.render(s, k); const a = i % SP * W, o = (i / SP | 0) * H; x.drawImage(r.domElement, a, o); x.fillText((art === 'lose' ? '' : w + ' ') + (auf.join(' + ') || 'ohne'), a + 8, o + 20); m?.removeFromParent();
  }); return c.toDataURL('image/jpeg', 0.88); };` } })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); await p.evaluate(() => window.bereit);
for (const art of arten.split(',')) for (const w of art === 'lose' ? ['alle'] : wahl && wahl !== 'alle' ? wahl.split(',') : await p.evaluate(() => window.alle)) { const f = path.join(ordner, art + '-' + w + '.jpg'); fs.writeFileSync(f, Buffer.from((await p.evaluate(([a, i]) => window.bogen(a, i), [art, w])).split(',')[1], 'base64')); console.log(f); }
await b.close();
