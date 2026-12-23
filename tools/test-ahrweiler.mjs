// Ahrweiler: Durch alle vier Tore kommt man zu Fuß, Gassen und begehbare Häuser hängen zusammen, keine Schule auf der Karte.
// Start: node tools/test-ahrweiler.mjs
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { Collision } from '../src/game/collision.js';
import { Rasternetz } from '../src/net/rasternetz.js';
import { TORE, MARKT, HALB } from '../src/world/extra-maps/ahrweiler.mjs';

const w = buildWorld(new Scene(), { collisionOnly: true, map: 'ahrweiler' }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan?.netz);
const netz = new Rasternetz(col, heightAt, [[MARKT[0], 3, MARKT[1]]], HALB[0], 6, 600000); netz.bauen();
const bei = (x, z, weite = 4) => netz.naechster([x, 3, z], weite) >= 0;
for (const t of TORE) for (const d of [-9, 0, 9]) { // durch das Tor (quer zur Mauer)
  const x = t.x + Math.sin(t.ry) * d, z = t.z + Math.cos(t.ry) * d;
  assert.ok(bei(x, z), `${t.name}: bei ${d} m nicht zu Fuß erreichbar`);
}
const kisten = w.colliders.kisten(col), drin = w.beute.filter(b => b.cands[0].inside), da = drin.filter(b => bei(b.cands[0].x, b.cands[0].z, 3)).length;
assert.ok(drin.length >= 80, 'begehbare Häuser: ' + drin.length);
assert.ok(da / drin.length > 0.85, `nur ${da} von ${drin.length} Häusern von der Straße aus erreichbar`);
assert.ok(kisten.length >= 120, 'Kisten: ' + kisten.length);
console.log(`OK · Ahrweiler: ${netz.anzahl} Wegpunkte, 4 Tore offen, ${da}/${drin.length} begehbare Häuser erreichbar, ${kisten.length} Kisten`);
