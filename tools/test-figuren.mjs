// Outfits: Zwischen Knie und Boden ist jedes Bein lückenlos, und Schwänze sind geschlossen und beginnen im Körper.
// Start: node tools/test-figuren.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from 'three';
import { Bau } from '../src/characters/bausatz.js'; import * as K from '../src/characters/koerper.js';
import { grundfigur } from '../src/characters/player.js'; import { SKINS, skinById } from '../src/characters/skins/index.js';
import { ZUBEHOER } from '../src/characters/skins/kit.js'; import { melde } from '../src/game/werkstatt.js';

/** Größte Lücke (m) in der Höhe zwischen Boden und Knie, je Bein, gemessen an den Dreiecken in der Beinsäule. */
function luecke(roh) {
  const P = roh.attr.position.array, ix = roh.stufen[0].index.array; let schlimm = 0;
  for (const s of [-1, 1]) {
    const da = new Uint8Array(50); // Bänder zu 1 cm
    for (let i = 0; i < ix.length; i += 3) {
      let innen = true, u = 9, o = -9;
      for (let k = 0; k < 3; k++) { const j = ix[i + k] * 3; if (Math.abs(P[j] - s * 0.09) > 0.14 || Math.abs(P[j + 2]) > 0.16) innen = false; u = Math.min(u, P[j + 1]); o = Math.max(o, P[j + 1]); }
      if (innen) for (let h = Math.max(0, Math.floor(u * 100)); h <= Math.min(49, Math.floor(o * 100)); h++) da[h] = 1;
    }
    let l = 0; for (let h = 3; h < 50; h++) { l = da[h] ? 0 : l + 1; schlimm = Math.max(schlimm, l / 100); }
  }
  return schlimm;
}
const baue = (fn) => { const b = new Bau(); fn(b, K); return b.fertig(); };
// Gegenprobe: ohne Stiefel und ohne Knöchel muss der Test anschlagen
assert.ok(luecke(baue((b) => { K.kleidung(b, { stiefel: false }); b.add('footL', 'hose', 'stoff', K.schuh()); b.add('footR', 'hose', 'stoff', K.schuh()); })) > 0.05, 'Gegenprobe erkennt die Lücke');
const ohneStiefel = { art: 'skin', id: 'test-barfuss', name: 'Barfuß', grund: { kleidung: { stiefel: false } }, teile: [{ an: 'footR', form: 'kissen', masse: [0.11, 0.07, 0.22], pos: [0, -0.045, -0.05], farbe: '#e8c490', material: 'haut', spiegeln: true }, { an: 'hips', form: 'rohr', punkte: [[0, 0, 0.08], [0, -0.2, 0.4]], radius: [0.06, 0.01], farbe: '#e8c490' }] };
for (const d of [ohneStiefel, ...fs.readdirSync('werkstatt').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync('werkstatt/' + f, 'utf8')))]) { const r = melde(d); assert.ok(r.ok, r.fehler); }
assert.ok(!melde({ ...ohneStiefel, teile: [{ ...ohneStiefel.teile[1], radius: [0.1] }] }).ok, 'ein einzelner Wert in der Liste wird abgelehnt');
let n = 0; const offen = [];
for (const s of SKINS) { const l = luecke(baue(skinById(s.id)?.bau || ((b) => grundfigur(b, 0)))); n++; if (l > 0.02) offen.push(`${s.id}: ${(l * 100).toFixed(0)} cm`); }
assert.deepEqual(offen, [], 'Lücke zwischen Bein und Fuß');

/** Offene Kanten: Kanten, die nur zu einem Dreieck gehören (Punkte an gleicher Stelle zählen als einer). */
function offeneKanten(P, ix) {
  const id = new Map(), nr = (i) => { const k = [0, 1, 2].map((a) => Math.round(P[i * 3 + a] * 1e5)).join(); if (!id.has(k)) id.set(k, id.size); return id.get(k); }, z = new Map();
  for (let i = 0; i < ix.length; i += 3) { const t = [nr(ix[i]), nr(ix[i + 1]), nr(ix[i + 2])]; if (new Set(t).size < 3) continue; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], q = Math.min(a, b) + ':' + Math.max(a, b); z.set(q, (z.get(q) || 0) + 1); } }
  return [...z.values()].filter((x) => x === 1).length;
}
for (const o of [{}, { art: 'puschel' }, { art: 'ringel' }, { art: 'teufel' }, { art: 'lang' }, { art: 'lang', ende: 'quaste' }, { art: 'lang', kurz: true }, { art: 'lang', ringe: 1 }, { art: 'echse' }, { art: 'echse', ende: 'raute' }, { art: 'echse', ende: 'flosse' }]) {
  const geos = [], b = { add: (teil, farbe, ob, ...g) => { assert.equal(teil, 'hips'); geos.push(...g.flat()); } }; ZUBEHOER.schwanz(b, K, o);
  const was = 'Schwanz ' + JSON.stringify(o), g = geos[0], P = g.attributes.position.array; assert.ok(geos.every((q) => q.attributes.position.array.every(Number.isFinite)), was + ': ungültige Punkte');
  let vorn = 9; for (let i = 2; i < P.length; i += 3) vorn = Math.min(vorn, P[i]); assert.ok(vorn < 0.11, was + ': beginnt im Körper, z ' + vorn.toFixed(2));
  if (o.art !== 'puschel') { const r = new THREE.Box3().setFromBufferAttribute(g.attributes.position); assert.ok(offeneKanten(P, g.index.array) === 0, was + ': offen'); assert.ok(r.min.y > -0.5, was + ': hängt zu tief'); }
}
console.log(`BESTANDEN: ${n} Outfits ohne Lücke am Knöchel, alle Schwänze geschlossen`);
