// Liegende Beute: nah gezeichnet, fern nicht in der Szene, Schatten nur dicht dran, mit Zoom weiter, kein Flackern an der Grenze.
import assert from 'node:assert/strict'; import * as THREE from 'three';
import { beuteAnmelden, beuteZeigen, sichtweite, SICHT, SCHATTEN, SPIEL } from '../src/game/beuteSicht.js';
const szene = new THREE.Scene(), auge = new THREE.Vector3(), stueck = (x, art, stufe) => {
  const g = new THREE.Group(), teil = new THREE.Mesh(), schein = new THREE.Mesh(); teil.castShadow = true; g.add(teil, schein); g.position.x = x; beuteAnmelden(g, art, stufe); szene.add(g); return { g, teil, schein };
};
assert.equal(sichtweite('a'), SICHT.klein); assert.equal(sichtweite('m'), SICHT.klein); assert.equal(sichtweite('w', 'rare'), SICHT.gross); assert.equal(sichtweite('g', 'legendary'), SICHT.selten);
const nah = stueck(5, 'a'), mittel = stueck(SICHT.klein - 5, 'm'), fern = stueck(SICHT.klein + 10, 'a'), waffe = stueck(SICHT.klein + 10, 'w', 'rare'), selten = stueck(SICHT.gross + 20, 'w', 'epic'), alle = [nah, mittel, fern, waffe, selten], liste = new Map(alle.map((s, i) => [i, s.g]));
const zeigen = (k = 1) => { beuteZeigen(liste.values(), szene, auge, k); return alle.map(s => s.g.parent === szene); };
assert.deepEqual(zeigen(), [true, true, false, true, true]);
assert.equal(nah.teil.castShadow, true); assert.equal(mittel.teil.castShadow, false); assert.equal(nah.schein.castShadow, false);
assert.deepEqual(zeigen(0.2), [true, true, true, true, true], 'im Zielfernrohr weiter sichtbar');
assert.deepEqual(zeigen(), [true, true, false, true, true]);
// Schatten kommen beim Näherkommen zurück, aber nur an Teilen, die vorher welche warfen
auge.x = mittel.g.position.x - 3; zeigen(); assert.equal(mittel.teil.castShadow, true); assert.equal(mittel.schein.castShadow, false);
// An der Grenze bleibt der Zustand, wie er ist
auge.x = 0; const rand = SICHT.klein * (1 + SPIEL) / 2, da = x => { fern.g.position.x = x; zeigen(); return fern.g.parent === szene; };
assert.equal(da(SICHT.klein + 10), false); assert.equal(da(rand), false); assert.equal(da(SICHT.klein - 1), true); assert.equal(da(rand), true);
nah.g.position.x = SCHATTEN * (1 + SPIEL) / 2; zeigen(); assert.equal(nah.teil.castShadow, true);
console.log('Beute-Sicht: bestanden');
