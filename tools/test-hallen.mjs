// Hallen von Eisenhafen: Wege frei, Kisten gut erreichbar, Rolltreppen tragen bis aufs Podest, Brücke zum Bahnsteig offen, Schmuck ohne Kollision.
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js';
import { Collision } from '../src/game/collision.js';
import { unter, fahre } from '../src/game/rolltreppen.js';

const w = buildWorld(new Scene(), { collisionOnly: true, map: 'stadt' }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan.netz), N = col.navi, v = new Vector3(), G = 3.15;
const stoss = (x, y, z, h = 1.7, r = 0.3) => { const k = col.capsule(v.set(x, y + 0.03, z), h, r); return Math.hypot(k.dx, k.dz); }, boden = (x, y, z) => col.floorBelow(x, y + 0.5, z, 1.2);
const halle = Object.fromEntries(['markthalle', 'bahnhofshalle'].map(id => { const l = w.instanzen.filter(o => o.typ.id === id); assert.equal(l.length, 1, `${id} steht einmal`); assert.equal(l[0].rot, 0); return [id, l[0]]; }));

// Wege in den Hallen und hinein
for (const h of N.haeuser.filter(h => h.art in halle)) { let n = 0; for (let i = h.von; i < h.bis; i++) for (let q = N.start[i]; q < N.start[i + 1]; q++) { const k = N.nachbar[q]; if (k < i || N.haus[k] !== N.haus[i]) continue; n++; assert.ok(N.frei(i, k), `${h.art}: ${N.punkt(i)} → ${N.punkt(k)}: ${N.grund}`); } assert.ok(n > 15); const a = N.naechster(0, G, 0, { weit: 40 }); for (let i = h.von; i < h.bis; i++) assert.ok(N.weg(a, i), `${h.art}: Punkt ${N.punkt(i)} erreichbar`); }

// Kisten
for (const o of Object.values(halle)) for (const b of o.typ.daten.beute) { const x = o.x + b.x, y = o.y + b.y, z = o.z + b.z, f = boden(x, y, z); assert.ok(f != null && Math.abs(f - y) < 0.1 && stoss(x, y, z, 0.9) < 0.02, `Kiste in ${o.typ.id} bei ${[b.x, b.y, b.z]}`); }

// Rolltreppen: einmal mitfahren, in Fahrtrichtung bis ans Ende
assert.equal(w.rolltreppen.length, 6); assert.ok(w.rolltreppen.some(r => r.dir > 0) && w.rolltreppen.some(r => r.dir < 0));
for (const r of w.rolltreppen) {
  const s = Math.sign(r.b - r.a), auf = r.dir > 0, p = { x: (auf ? r.a : r.b) + (auf ? s : -s) * 0.3, y: 0, z: (r.z0 + r.z1) / 2 }; p.y = boden(p.x, auf ? r.y0 + 0.3 : r.y1, p.z); let t = 0; const ziel = auf ? r.y1 : r.y0;
  for (; t < 40 && unter([r], p.x, p.y, p.z); t += 1 / 60) { fahre(r, p, 1 / 60); const f = boden(p.x, p.y, p.z); assert.ok(f != null && Math.abs(f - p.y) < 0.12, `Rampe trägt bei x ${p.x.toFixed(1)}: ${f} statt ${p.y.toFixed(2)}`); p.y = f; assert.ok(stoss(p.x, p.y, p.z, 1.7, 0.3) < 0.03, `frei auf der Rolltreppe bei x ${p.x.toFixed(1)}`); }
  assert.ok(t > 8 && t < 25 && Math.abs(p.y - ziel) < 0.1, `Fahrt endet nach ${t.toFixed(1)} s auf ${p.y.toFixed(2)} statt ${ziel}`);
}
assert.equal(unter(w.rolltreppen, 0, G, 0), null);

// Von der oberen Halle über die Brücke auf den Bahnsteig
{ const o = halle.bahnhofshalle, z = o.z - 12; for (let x = o.x + 26; x < 295.8; x += 0.25) { const f = boden(x, 10.35, z); assert.ok(f != null && Math.abs(f - 10.35) < 0.12, `Boden der Brücke bei x ${x}: ${f}`); assert.ok(stoss(x, f, z) < 0.03, `Brücke frei bei x ${x}`); } }

// Efeu und Graffiti: nur Optik
const schmuck = w.instanzen.filter(o => /^(efeu|graffiti|kuerzel)/.test(o.typ.id)); assert.ok(schmuck.length > 150, 'Efeu und Graffiti kommen vor'); for (const id of ['efeu', 'graffiti', 'kuerzel']) assert.ok(schmuck.filter(o => o.typ.id.startsWith(id)).length > 15, id);
console.log(`Hallen: Wege und Kisten geprüft · ${w.rolltreppen.length} Rolltreppen gefahren · Brücke offen · ${schmuck.length} Efeu und Graffiti`); process.exit(0);
