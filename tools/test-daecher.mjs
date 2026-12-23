// Dächer der kleinen Karten: Was man von oben sieht, muss auch halten. Dazu die Glaspyramide am Louvre.
// Vergleicht je Bautyp das sichtbare Modell mit seiner Kollision (Raster von oben) und meldet Flächen ab etwa 0,75 × 0,75 m, durch die man fällt.
// Start: node tools/test-daecher.mjs [karte …]
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildWorld } from '../src/world/world.js';
import { extraMap, MAPS } from '../src/world/terrain.js';
import { Collision } from '../src/game/collision.js';
import { Instanzen, inWelt } from '../src/world/instanzen.js';
import { HAEUSER } from '../src/buildings/stadt.js';
import { MOEBEL } from '../src/buildings/stadtmoebel.js';
import { ORTE } from '../src/buildings/orte/index.js';

const WEICH = new Set(['eiche', 'eiche2', 'kiefer', 'birke', 'busch', 'brunnen']); // Laub und Wasser
const S = 0.25, bauer = { ...HAEUSER, ...MOEBEL, ...ORTE }, wahl = process.argv.slice(2), karten = MAPS.filter(m => m.arena && (!wahl.length || wahl.includes(m.id))).map(m => m.id);
let ctxFor, fehler = 0; const zeichnen = Instanzen.prototype.zeichnen; Instanzen.prototype.zeichnen = function (szene) { ctxFor = this.ctxFor; return zeichnen.call(this, szene); };
const melde = (ok, was) => { if (!ok) { fehler++; console.log('FEHLER ' + was); } };
const strahl = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)), oben = (bvh, x, z) => { strahl.origin.set(x, 80, z); return bvh?.raycastFirst(strahl, THREE.DoubleSide)?.point.y ?? 0; };

function pruefe(id, kol) {
  const g = bauer[id]({ ...ctxFor(7), nurKollision: false, stufe: 0 }), l = []; g.updateMatrixWorld(true);
  g.traverse(o => { if (o.isMesh && o.visible && !o.material.userData.laub) l.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld).attributes.position.array); });
  const p = new Float32Array(l.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of l) { p.set(a, o); o += a.length; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.computeBoundingBox();
  const bvh = new MeshBVH(geo), { min, max } = geo.boundingBox, nx = Math.ceil((max.x - min.x) / S), nz = Math.ceil((max.z - min.z) / S), loch = new Uint8Array(nx * nz), X = (i) => min.x + (i + 0.45) * S, Z = (j) => min.z + (j + 0.45) * S;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) loch[i * nz + j] = oben(bvh, X(i), Z(j)) - Math.max(oben(kol?.bvh, X(i), Z(j)), oben(kol?.glas?.bvh, X(i), Z(j))) > 0.5 ? 1 : 0;
  let n = 0, wo = null; for (let i = 1; i < nx - 1; i++) for (let j = 1; j < nz - 1; j++) { let voll = true; for (let a = -1; a < 2 && voll; a++) for (let b = -1; b < 2 && voll; b++) voll = !!loch[(i + a) * nz + j + b]; if (voll) { n++; wo ??= [X(i), oben(bvh, X(i), Z(j)), Z(j)].map(v => +v.toFixed(1)); } }
  melde(!n, `${id}: sichtbare Fläche ohne Kollision, etwa ${(n * S * S).toFixed(1)} m², zum Beispiel bei ${wo}`);
}
/** Geht geradeaus von a in Richtung (dx, dz) und gibt die zurückgelegten Meter zurück. */
function gehe(col, [x, y, z], dx, dz, weit) {
  const p = new THREE.Vector3(x, y + 0.03, z); for (let w = 0; w < weit; w += 0.05) { p.x += dx * 0.05; p.z += dz * 0.05; const r = col.capsule(p, 1.8, 0.35); p.x += r.dx; p.z += r.dz; }
  return (p.x - x) * dx + (p.z - z) * dz;
}

const gesehen = new Set();
for (const map of karten) {
  const w = buildWorld(new THREE.Scene(), { collisionOnly: true, map }), R = extraMap().arena.grenze + 8, vorher = gesehen.size;
  for (const o of w.instanzen) { const id = o.typ.id; if (gesehen.has(id) || WEICH.has(id) || Math.abs(o.x) > R || Math.abs(o.z) > R) continue; gesehen.add(id); pruefe(id, o.typ.kol); }
  if (map === 'louvre') {
    const col = new Collision(w.colliders, w.terrain, w.instanzen), l = w.instanzen.find(o => o.typ.id === 'louvre'), P = (x, y, z) => inWelt(l, x, y, z), H1 = 4.72;
    for (const d of [1, -1]) melde(gehe(col, P(-d * 10, H1 + 0.6, 4), d, 0, 6) < 4, 'Pyramide: Seite im Osten/Westen hält nicht');
    for (const d of [1, -1]) { melde(gehe(col, P(4, H1 + 0.6, -d * 10), 0, d, 6) < 4, 'Pyramide: Glas neben dem Eingang hält nicht'); melde(gehe(col, P(0, H1, -d * 10), 0, d, 4) > 3.8, 'Pyramide: Eingang ist zu'); }
    const von = new THREE.Vector3(...P(-12, H1 + 2, 3.4)), t = col.raycast(von, new THREE.Vector3(1, 0, 0), 20); melde(!t, 'Pyramide: Schüsse gehen nicht hindurch');
    const a = new THREE.Vector3(...P(3, H1 + 9, 0)); let v = 0; for (let i = 0; i < 180; i++) { v -= 20 / 90; a.y += v / 90; const r = col.capsule(a, 1.8, 0.35); a.x += r.dx; a.y += r.dy; a.z += r.dz; if (r.ground) v = 0; } melde(a.y > H1 + 0.45, 'Pyramide: man fällt von oben hindurch');
  }
  console.log(`${map}: ${gesehen.size - vorher} neue Bautypen geprüft`);
}
if (fehler) process.exit(1); console.log('OK · Dächer halten');
