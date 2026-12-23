// Lichtschalter, Automaten, Radios und Kaputtes in den Stadtkarten: Lage, Räume, Server, beschädigte Modelle. Aufruf: node tools/test-geraete.mjs
import assert from 'node:assert/strict'; import * as THREE from 'three';
import { buildWorld } from '../src/world/world.js'; import { Collision } from '../src/game/collision.js'; import { inWelt, Instanzen } from '../src/world/instanzen.js';
import { DUNKEL_HOECHSTENS, SENDER } from '../src/world/geraete.js'; import { nutze } from '../src/net/interaktiv.js'; import { STADTTEILE } from '../src/buildings/stadtteile.js';
const w = buildWorld(new THREE.Scene(), { collisionOnly: true, map: 'stadt' }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan.netz), fest = col.ohneTueren(), G = col.geraete, fehler = [], melde = (s) => { if (fehler.length < 20) fehler.push(s); };
assert.equal(G, w.geraete); const art = (a) => G.liste.map((g, id) => ({ ...g, id })).filter(g => g.art === a), licht = art('licht'), strasse = [...art('automat'), ...art('radio')].filter(g => g.inst.typ.daten.geraete.length === 1);
assert(licht.length > 2000 && strasse.length > 100, 'zu wenige Geräte'); const v = new THREE.Vector3(), d = new THREE.Vector3();
/** Sieht jemand, der davor steht, das Gerät? */
const frei = (g, x, y, z) => { v.set(x, y, z); d.set(g.x - x, g.y - y, g.z - z); const l = d.length(), h = fest.raycast(v, d.divideScalar(l), l); return !h || h.distance > l - 0.35; };
// Schalter: je Haustyp einmal, im eigenen Raum, an der Wand, mit Platz davor
for (const id of new Set(licht.map(g => g.inst.typ.id))) {
  const o = licht.find(g => g.inst.typ.id === id).inst; let zu = 0; const l = licht.filter(g => g.inst === o);
  for (const g of l) { const [x, y, z] = [g.x, g.y, g.z], a = inWelt(o, ...g.box.slice(0, 3)), b = inWelt(o, ...g.box.slice(3)), m = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2], drin = [x, y, z].every((q, k) => q > Math.min(a[k], b[k]) - 0.01 && q < Math.max(a[k], b[k]) + 0.01); if (!drin) melde(`${id}: Schalter liegt nicht in seinem Raum`);
    const e = Math.min(1, Math.hypot(m[0] - x, m[1] - z)), n = Math.hypot(m[0] - x, m[1] - z) || 1; if (!frei(g, x + (m[0] - x) / n * e, y + 0.3, z + (m[1] - z) / n * e)) zu++; }
  if (zu > l.length * 0.12) melde(`${id}: ${zu} von ${l.length} Schaltern verdeckt`);
}
// Automaten und Radios draußen: von vorn erreichbar, nichts steht im Weg
for (const g of strasse) { const [sx, sz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][g.rot], x = g.x + sx * 0.75, z = g.z + sz * 0.75, unten = g.inst.y; if (!frei(g, x, unten + 1.6, z)) melde(`${g.art} bei ${g.x.toFixed(0)}, ${g.z.toFixed(0)} verdeckt`); const r = fest.capsule(v.set(x, unten + 0.5, z), 1.35, 0.34); if (Math.hypot(r.dx, r.dz) > 0.25) melde(`kein Platz vor ${g.art} bei ${g.x.toFixed(0)}, ${g.z.toFixed(0)}`); }
assert.deepEqual(fehler, []);

// Server: Abstand, Takt, Zustände, Obergrenze dunkler Räume, neue Runde
{
  let uhr = 1000; const post = [], game = { collision: col, now: () => uhr, broadcast: m => post.push(m) }, p = { id: 7, alive: true, state: { p: [0, 0, 0] } }, druecke = (id, weg = 0.8) => { const g = G.liste[id]; uhr += 300; p.state.p = [g.x + weg, g.y - 1.2, g.z]; nutze(game, p, { was: 'ding', id }); return post.pop(); };
  const L = licht[0].id, A = art('automat')[0].id, F = art('radio')[0].id; assert.deepEqual(druecke(L), { t: 'ding', id: L, n: 1, by: 7 }); assert.equal(druecke(L).n, 0); assert.equal(druecke(L, 4), undefined, 'aus der Ferne geschaltet'); assert.equal(druecke(A).n, 0); assert.deepEqual(G.stand(), []);
  for (let i = 1; i <= SENDER.length; i++) assert.equal(druecke(F).n, i); assert.deepEqual(G.stand(), [[F, SENDER.length]]); assert.equal(druecke(F).n, 0);
  for (let i = 0; i < DUNKEL_HOECHSTENS + 3; i++) druecke(licht[i].id); assert.equal(G.stand().length, DUNKEL_HOECHSTENS); assert(!G.dunkel.includes(licht[0].id)); p.alive = false; assert.equal(druecke(L), undefined); p.alive = true;
  for (const id of [-1, 1e9, NaN, 'x']) { uhr += 300; nutze(game, p, { was: 'ding', id }); } G.zuruecksetzen(); assert.deepEqual(G.stand(), []);
}
// Beschädigte Modelle: gibt es für jedes Kürzel, sie tauschen hin und zurück, Scheiben liegen im Rahmen des Hauses
{
  const ctx = w.instanzen, kaputt = new Set(ctx.map(o => o.typ).filter(t => t.daten.kaputt)); assert(kaputt.size >= 5); for (const t of kaputt) assert(STADTTEILE[t.daten.kaputt], t.id + ': beschädigtes Modell fehlt');
  const I = Object.create(Instanzen.prototype), a = { daten: { kaputt: 'k' }, liste: [] }, b = { daten: {}, liste: [], stufen: [1] }, o = { typ: a }; I.typen = new Map([['k', b]]); a.liste.push(o); assert(I.tausche(o, true)); assert(!I.tausche(o, true)); assert.deepEqual([a.liste.length, b.liste.length, o.typ === a], [0, 1, true]); assert(I.tausche(o, false)); assert.deepEqual([a.liste.length, b.liste.length], [1, 0]);
  let n = 0; for (const t of new Set(ctx.map(o => o.typ))) for (const s of t.daten.scheiben || []) { n++; assert(s.slice(0, 5).every(Number.isFinite) && s[3] > 0.2 && s[4] > 0.05, t.id); if (t.daten.masse) assert(Math.abs(s[0]) < t.daten.masse[0] / 2 && Math.abs(s[2]) < t.daten.masse[1] / 2, t.id + ': Scheibe außerhalb'); } assert(n > 100);
}
// Glas am Wartehäuschen hält Leute auf, Kugeln nicht
{ const o = w.instanzen.find(o => o.typ.id === 'wartehaus'), a = inWelt(o, 0.2, 1.6, 0.3), b = inWelt(o, 0.2, 1.6, -1.2), r = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize(), h = col.raycast(new THREE.Vector3(...a), r, 1.5); assert(!h, 'Glas hält Schüsse auf'); const q = inWelt(o, 1.2, 0.5, -0.55), c = col.capsule(new THREE.Vector3(...q), 1.3, 0.34); assert(Math.hypot(c.dx, c.dz) > 0.05, 'Glas hält niemanden auf'); }
console.log(`Geräte in Ordnung: ${licht.length} Lichtschalter, ${art('automat').length} Automaten, ${art('radio').length} Radios.`);
