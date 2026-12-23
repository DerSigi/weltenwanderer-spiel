// Vorauswahl gegen die bisherige vollständige Suche, auch beim Teleport und Kartenwechsel.
import * as THREE from 'three';
import { kistenModelle } from '../src/game/kistenModelle.js';
import assert from 'node:assert/strict';
import { kistenBei, kistenUmfeld } from '../src/world/kistenRaster.js';
import { makeRng } from '../src/world/noise.js';

const zufall = makeRng(42);
const kisten = Array.from({ length: 15500 }, (_, i) => ({
  x: Math.floor(zufall() * 1300) - 650, z: Math.floor(zufall() * 1300) - 650,
  y: i % 4 * 3, cid: 'c' + i, weit: [32, 100, 160][i % 3],
}));
const sichtbar = new Set();
const blick = kistenUmfeld(kisten, k => { sichtbar.delete(k.group); k.group.parent = null; });
let geprueft = 0;
for (const x of [-512, -32.001, -32, -.1, 0, .1, 31.999, 32, 96, 512, -512]) {
  const z = -x;
  for (const weit of [0, 7, 14, 45, 60, 170, 256, 480]) {
    const passt = k => Math.abs(k.x - x) <= weit && Math.abs(k.z - z) <= weit;
    const auswahl = kistenBei(kisten, x, z, weit).filter(passt);
    assert.deepEqual(auswahl, kisten.filter(passt), 'gleiche Kandidaten in gleicher Reihenfolge');
  }
  for (const y of [0, 9, 100]) {
    const passt = k => Math.hypot(k.x - x, k.z - z) < k.weit && Math.abs(k.y - y) < (k.weit < 60 ? 7 : 90);
    const nah = blick.bei(x, z);
    geprueft += nah.length;
    for (const k of nah) {
      k.group ||= {};
      k.group.parent = passt(k) ? true : null;
      if (k.group.parent) sichtbar.add(k.group); else sichtbar.delete(k.group);
      assert.equal(blick.nachId.get(k.cid), k);
    }
    const soll = kisten.filter(passt);
    assert.equal(sichtbar.size, soll.length);
    assert.ok(soll.every(k => sichtbar.has(k.group)), 'keine fehlenden oder zurückgelassenen Modelle');
    assert.equal(blick.bei(x, z), nah, 'Vorauswahl in derselben Zelle wiederverwenden');
  }
}
assert.ok(geprueft < 33 * kisten.length / 5, 'nur einen Bruchteil der Karte prüfen');
const neu = kistenUmfeld([], () => assert.fail());
assert.equal(neu.nachId.size, 0);
assert.deepEqual(neu.bei(0, 0), []);
console.log('OK · Kistensuche, Sichtweiten, Ortswechsel und leere Karte');

const scene = new THREE.Scene(), bewegt = new Set(), auge = { y: 1 };
let gebaut = 0;
const modelle = kistenModelle(scene, kind => {
  gebaut++;
  const g = new THREE.Group(), deckel = new THREE.Mesh();
  g.name = kind; deckel.name = 'Deckel'; g.add(deckel);
  return g;
}, bewegt);
const kiste = (x, weit = 32, kind = 'chest') => ({ cid: x, x, y: 0, z: 1, rot: 1, weit, kind, opened: false });
const a = kiste(0), b = kiste(500, 160), c = kiste(1000, 100, 'crate');
const umfeld = kistenUmfeld([a, b, c], modelle.entfernen);
const hin = k => { for (const o of umfeld.bei(k.x, 1)) modelle.zeigen(o, Math.abs(o.x - k.x), auge); };
a.opened = true;
hin(a);
const modell = a.group;
assert.equal(a.lid.rotation.x, -1.75);
assert.equal(a.lid.castShadow, false);
hin(b);
assert.equal(a.group, null);
assert.equal(a.lid, null);
assert.equal(b.group, modell);
assert.equal(b.lid.rotation.x, 0);
assert.equal(b.lid.castShadow, true);
assert.equal(b.group.position.x, 500);
b.opened = true; b.openT = .3; bewegt.add(b);
hin(c);
assert.equal(c.group.name, 'crate');
assert.equal(scene.children.length, 1);
hin(b);
assert.equal(b.lid.rotation.x, -1.75 * .3);
hin(a);
assert.equal(a.lid.rotation.x, -1.75);
modelle.zeigen(a, 0, { y: 7 });
assert.equal(scene.children.length, 0);
assert.equal(gebaut, 2);
// Nach einer großen Gruppe nur einen begrenzten Vorrat behalten.
const viele = Array.from({ length: 100 }, (_, i) => kiste(i));
for (const k of viele) modelle.zeigen(k, 0, auge);
for (const k of viele) modelle.entfernen(k);
const vorher = gebaut;
for (const k of viele) modelle.zeigen(k, 0, auge);
assert.equal(gebaut - vorher, 68);
console.log('OK · Kistenmodelle, getrennte Vorräte, Wechsel von Raum und Schatten, Deckel und Speichergrenze');
