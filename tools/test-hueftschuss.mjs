// Schießen aus der Hüfte und Haltungswechsel in der Ich-Ansicht: node tools/test-hueftschuss.mjs
import assert from 'node:assert/strict'; import * as THREE from 'three';
import { HUEFTSCHUSS, Hueftschuss, hueftschussVon } from '../src/game/hueftschuss.js'; import { HaltungsBild, hoeheZumAuge } from '../src/game/haltungsbild.js'; import { HALTUNG, Haltung } from '../src/game/bewegung.js';
import { WEAPON_IDS, waffenDef } from '../src/game/weapons.js'; import { createEgoWaffe } from '../src/game/egoWaffe.js';
assert.deepEqual(Object.keys(HUEFTSCHUSS).sort(), [...WEAPON_IDS].sort(), 'genau ein Eintrag je Waffe'); assert.equal(new Set(Object.values(HUEFTSCHUSS).map(p => JSON.stringify(p))).size, WEAPON_IDS.length, 'keine zwei gleich');
assert.equal(hueftschussVon('unbekannt', 'sniper'), HUEFTSCHUSS.falkenauge); assert.ok(hueftschussVon('unbekannt', '???'));

// Rechenlogik: endlich, begrenzt, endet in Ruhe, unabhängig von der Bildrate
const serie = (id, fps, n) => { const h = new Hueftschuss(), d = waffenDef(id), takt = 1 / d.rps; h.setze(id, d.sound); let spitze = 0, k = 0; const probe = []; for (let i = 0; i < fps * (n * takt + 5); i++) { const t = i / fps; if (k < n && t >= k * takt - 1e-9) { h.schuss(0.5); k++; } h.update(1 / fps); assert.ok(h.v.every(Number.isFinite) && h.hand >= 0 && h.hand <= 1, id); spitze = Math.max(spitze, ...h.v.slice(0, 3).map(Math.abs)); if (Math.abs(t - 0.25) < 1e-6) probe.push(...h.v); } return { h, spitze, probe }; };
for (const id of WEAPON_IDS) {
  const d = waffenDef(id), n = Math.min(d.mag, 40), a = serie(id, 60, n), b = serie(id, 1, 0); assert.ok(a.spitze > 0.03 && a.spitze < 0.75, `${id}: Ausschlag ${a.spitze.toFixed(2)}`); assert.ok(a.h.v.every(v => Math.abs(v) < 2e-3) && a.h.hand === 0, id + ': endet nicht in Ruhe'); assert.ok(b.h.v.every(v => v === 0));
  const l = serie(id, 60, 1).probe, m = serie(id, 120, 1).probe; assert.ok(l.length && l.every((v, i) => Math.abs(v - m[i]) < 0.02), id + ': hängt an der Bildrate');
}

// In der Ich-Ansicht
const camera = new THREE.PerspectiveCamera(), ego = createEgoWaffe({ camera }), z = {}, P = new THREE.Vector3(), Q = new THREE.Quaternion(), RUHE = { zielen: 0, sprint: 0, tempo: 0, laden: null, yaw: 0, pitch: 0, phase: 0, ducken: 0, liegen: 0, stuetz: 0, rutsch: 0, hub: 0 };
const tick = (o, dt = 1 / 60) => ego.update(dt, Object.assign(z, RUHE, o)), lage = () => { camera.updateMatrixWorld(true); return { p: ego.waffe.getWorldPosition(new THREE.Vector3()), q: ego.waffe.getWorldQuaternion(new THREE.Quaternion()) }; }, vorn = () => { ego.waffe.getWorldQuaternion(Q); return P.set(0, 0, -1).applyQuaternion(Q).clone(); };
for (const id of WEAPON_IDS) {
  const d = waffenDef(id); ego.setWaffe(id, d, 99); for (let i = 0; i < 120; i++) tick();
  // Aus dem Sprint: beim Schuss zeigt der Lauf fast nach vorn, kurz darauf ganz
  for (let i = 0; i < 90; i++) tick({ sprint: 1, tempo: 7.7 }); const gesenkt = vorn(); assert.ok(gesenkt.z > -0.9, id + ': Sprinthaltung'); ego.anlegen(); assert.ok(vorn().z < -0.93, `${id}: Lauf zeigt beim Schuss nicht nach vorn (${vorn().z.toFixed(2)})`); ego.schuss();
  for (let i = 0; i < 24; i++) tick({ sprint: 1, tempo: 7.7 }); assert.ok(vorn().z < -0.9, id); for (let i = 0; i < 300; i++) tick({ sprint: 1, tempo: 7.7 }); assert.ok(vorn().distanceTo(gesenkt) < 0.12, id + ': nicht zurück in der Sprinthaltung');
  // Zielen: das Visier bleibt trotz Haltungswechsel und Hüftbewegung auf der Achse
  for (let i = 0; i < 200; i++) tick({ zielen: 1 }); const ruhig = lage(); ego.anlegen(); assert.ok(lage().p.distanceTo(ruhig.p) < 1e-3, id + ': anlegen() bewegt das Visier');
  for (let i = 0; i < 30; i++) tick({ zielen: 1, liegen: 0.5, stuetz: 1, hub: -2, rutsch: 0 }); assert.ok(lage().p.distanceTo(ruhig.p) < 0.004 && lage().q.angleTo(ruhig.q) < 0.02, id + ': Haltungswechsel stört das Zielen'); for (let i = 0; i < 90; i++) tick();
  // Hinlegen und Aufstehen: keine Sprünge, am Ende dieselbe Ruhe
  const start = lage(), h = new Haltung(), hb = new HaltungsBild(); let vor = start, weg = 0, dreh = 0;
  for (const ziel of ['crouch', 'prone', 'stand', 'slide', 'crouch', 'stand']) for (let i = 0; i < 90; i++) { h.h = h.vorschau(ziel, 1 / 60); hb.update(1 / 60, h.h, ziel === 'slide'); tick({ ducken: hb.ducken, liegen: hb.liegen, stuetz: hb.stuetz, rutsch: hb.rutsch, hub: hb.hub }); const l = lage(); assert.ok(Number.isFinite(l.p.x + l.q.x), id); weg = Math.max(weg, l.p.distanceTo(vor.p)); dreh = Math.max(dreh, l.q.angleTo(vor.q)); vor = l; }
  assert.ok(weg < 0.03 && dreh < 0.12, `${id}: springt beim Haltungswechsel (${weg.toFixed(3)} m, ${dreh.toFixed(2)} rad)`); for (let i = 0; i < 90; i++) tick(); assert.ok(lage().p.distanceTo(start.p) < 0.01, id);
}
// Haltungsbild: Werte passen zur Höhe, Absetzen löst nichts aus, Kamera rollt höchstens leicht
for (const n of ['stand', 'crouch', 'prone']) assert.ok(Math.abs(hoeheZumAuge(HALTUNG[n].eye) - HALTUNG[n].h) < 1e-9, n);
const hb = new HaltungsBild(); hb.update(1 / 60, 1.8); hb.update(1 / 60, 0.6); assert.equal(hb.hub, 0, 'Sprung der Höhe'); assert.equal(hb.liegen, 1); assert.ok(hb.stuetz < 1e-9);
const h = new Haltung(), hc = new HaltungsBild(); for (const ziel of ['prone', 'stand', 'slide', 'stand']) for (let i = 0; i < 90; i++) { const a = hc.roll; h.h = h.vorschau(ziel, 1 / 60); hc.update(1 / 60, h.h, ziel === 'slide'); assert.ok(Math.abs(hc.roll) < 0.08 && Math.abs(hc.roll - a) < 0.02, 'Kamera kippt'); }
assert.ok(Math.abs(hc.roll) < 1e-3); console.log(`test-hueftschuss ok: ${WEAPON_IDS.length} Waffen`); process.exit(0);
