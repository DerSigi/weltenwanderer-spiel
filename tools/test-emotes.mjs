// Emotes: jede Bewegung läuft ohne Sprünge und ungültige Werte, nichts sinkt in den Boden, Requisiten verschwinden wieder.
// Start: node tools/test-emotes.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildPlayer } from '../src/characters/player.js';
import { EMOTES, KATEGORIEN } from '../src/game/kosmetik.js';
import { EMOTES as PROMI } from '../src/characters/emotes-promi.js';
import { EMOTES as MEME } from '../src/characters/emotes-meme.js';
import { EMOTES as FROSCH } from '../src/characters/emotes-frosch.js';
import { EMOTES as GRILL } from '../src/characters/emotes-grill.js';
import { EMOTES as PISSOIR } from '../src/characters/emotes-pissoir.js';
import { EMOTES as FRITTEUSE } from '../src/characters/emotes-fritteuse.js';
import { EMOTES as SERIEN } from '../src/characters/emotes-serien.js';
import { toon, palette, mesh } from '../src/world/materials.js';
import { makeRng } from '../src/world/noise.js';

assert.deepEqual(EMOTES.map(e => e.id).sort(), Object.keys(KATEGORIEN.emote.unlocks).sort(), 'jede Freischaltung hat ein Emote');
const ctx = { THREE, toon, palette, mesh, rng: makeRng(1) }, v = new THREE.Vector3(), TEILE = ['hips', 'head', 'palmL', 'palmR', 'footL', 'footR'];
for (const e of [...PROMI, ...MEME, ...FROSCH, ...GRILL, ...PISSOIR, ...FRITTEUSE, ...SERIEN]) {
  const f = buildPlayer(ctx), p = f.userData.parts; let alt = null, weit = 0, wo = '', tief = 9;
  for (let t = 0; t < 20; t += 1 / 60) {
    e.pose(p, t); f.updateMatrixWorld(true);
    const jetzt = TEILE.map(n => p[n].getWorldPosition(v).toArray()); assert.ok(jetzt.flat().every(Number.isFinite), `${e.id}: ungültige Lage bei ${t.toFixed(2)} s`);
    f.traverse(o => assert.ok([...o.position.toArray(), ...o.scale.toArray()].every(Number.isFinite), `${e.id}: ungültige Requisite`));
    if (alt) jetzt.forEach((q, i) => { const d = Math.hypot(...q.map((x, k) => x - alt[i][k])); if (d > weit) { weit = d; wo = `${TEILE[i]} bei ${t.toFixed(2)} s`; } });
    tief = Math.min(tief, jetzt[4][1], jetzt[5][1]); alt = jetzt;
  }
  assert.ok(weit < 0.16, `${e.id} springt: ${weit.toFixed(2)} m je Bild, ${wo}`); assert.ok(tief > 0.03, `${e.id}: Fuß im Boden (${tief.toFixed(2)})`);
  // Ohne neuen Aufruf blendet sich jede Requisite beim nächsten Zeichnen aus, ein anderes Emote räumt sofort auf
  const R = p.hips.userData.requisiten || []; for (const g of R) { g.visible = true; g.userData.zeit = performance.now() - 1000; g.traverse(m => (m.isMesh || m.isSprite) && m.onBeforeRender()); assert.equal(g.visible, false, e.id + ': Requisite bleibt stehen'); g.visible = true; }
  EMOTES.find(x => x.id === 'winken').pose(p, 0); assert.ok(R.every(g => !g.visible), e.id + ': Requisite bleibt beim nächsten Emote');
  console.log(e.id.padEnd(24), `größter Schritt je Bild ${weit.toFixed(2)} m, ${wo} · Requisiten ${R.length}`);
}
console.log('test-emotes ok');
