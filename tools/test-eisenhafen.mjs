// Eisenhafen 2.0: Hafen und Straßenleben. Schiff, Stege und Kai sind begehbar, aus dem Wasser kommt man heraus, Kräne haben Winden, nichts versperrt Haustüren.
// Start: node tools/test-eisenhafen.mjs
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js';
import { Collision } from '../src/game/collision.js';
import { heightAt, LOBBY } from '../src/world/terrain.js';

const w = buildWorld(new Scene(), { collisionOnly: true, map: 'stadt' }), P = w.plan, col = new Collision(w.colliders, w.terrain, w.instanzen, P.netz), N = col.navi, v = new Vector3(), E = P.ebene;
const von = (typ) => P.objekte.filter(o => o.typ === typ);

// Schiff und Stege: jeder Wegpunkt der Bots ist vom Übungsplatz aus erreichbar
const start = N.naechster(LOBBY.x, heightAt(LOBBY.x, LOBBY.z), LOBBY.z, { weit: 6 }); let zahl = 0;
for (const h of N.haeuser.filter(h => /^(steg|frachter)$/.test(h.art))) { zahl++; for (let i = h.von; i < h.bis; i++) assert.ok(N.weg(start, i), `${h.art}: ${N.punkt(i)} erreichbar`); }
assert.equal(zahl, 6, 'ein Schiff, fünf Stege');
// Wege auf dem Kai sind frei
let kai = 0; for (let i = 0; i < P.netz.punkte.length; i++) for (let q = N.start[i]; q < N.start[i + 1]; q++) { const k = N.nachbar[q]; if (k < i || k >= P.netz.punkte.length || P.netz.punkte[i][0] > -499 || P.netz.punkte[k][0] > -499) continue; kai++; assert.ok(N.frei(i, k), `Weg am Kai ${N.punkt(i)} → ${N.punkt(k)} ist zu: ${N.grund}`); }
assert.ok(kai > 45, kai + ' Wege am Kai');

// Kai: fest, davor tiefes Wasser
for (const [x, z] of [[-559, 0], [-530, 180], [-501, -340], [-600, 396]]) { assert.equal(heightAt(x, z), E); assert.ok(Math.abs(col.floorBelow(x, E + 1, z, 3) - E) < 0.2, `Kai trägt bei ${x}/${z}`); }
assert.ok(heightAt(-563, 0) < -8, 'Fahrwasser ist tief');
// Rampe an jedem Steg: vom Schwimmen bis aufs Deck ohne Stufe
for (const s of von('steg')) { let y = -1.4; for (let l = 16.6; l > 9.5; l -= 0.25) { const f = col.floorBelow(s.x - l, y + 0.7, s.z + 2.3, 1.6); assert.ok(f != null && f - y < 0.45, `Rampe am Steg ${s.z}: Stufe bei ${l} m`); y = f; } assert.ok(y > 0.9, 'Rampe endet auf dem Steg'); }

// Winden an Kränen und Leuchtturm: oben ist Boden
assert.equal(w.interaktiv.winden.length, von('portalkran').length + von('leuchtturm').length);
for (const q of w.interaktiv.winden) assert.ok(Math.abs(col.floorBelow(q.aus[0], q.aus[1] + 0.5, q.aus[2], 2) - q.aus[1]) < 0.2, 'Winde endet auf der Plattform');

// Straßenmöbel lassen Haustüren frei: 1,2 m vor jeder Haustür passt eine Figur durch
const klein = new Set(['cafe1', 'cafe2', 'cafe3', 'auslage', 'tonnen', 'blumenkasten', 'kuebel', 'aufsteller1', 'aufsteller2', 'fahrraeder', 'strassenbaum', 'strassenbaum2', 'litfass', 'wartehaus', 'telefon', 'zeitungskasten', 'briefkasten', 'parkuhr']);
const nur = new Collision([], w.terrain, w.instanzen.filter(o => klein.has(o.typ.id))); let tueren = 0;
for (const h of N.haeuser) for (let i = h.von; i < h.bis; i++) for (let q = N.start[i]; q < N.start[i + 1]; q++) { const k = N.nachbar[q]; if (N.haus[k] === N.haus[i]) continue; const a = N.punkt(i), b = N.punkt(k), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; tueren++; for (let s = 0; s <= Math.min(l, 3); s += 0.5) { const r = nur.capsule(v.set(a[0] + (b[0] - a[0]) * s / l, a[1] + 0.1, a[2] + (b[2] - a[2]) * s / l), 1.7, 0.3); assert.ok(Math.hypot(r.dx, r.dz) < 0.12, `${h.art}: Haustür bei ${a.map(Math.round)} ist zugestellt`); } }
console.log(`${P.objekte.length} Objekte · ${kai} Wege am Kai · ${tueren} Haustüren frei · ${w.interaktiv.winden.length} Winden`); console.log('OK · Eisenhafen');
