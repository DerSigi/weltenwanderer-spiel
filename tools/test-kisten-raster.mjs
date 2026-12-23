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
  const g = new THREE.Group(), deckel = new THREE.Group(), mat = new THREE.MeshBasicMaterial();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), mat)); deckel.name = 'Deckel'; deckel.position.set(0, .4, -.3);
  deckel.add(new THREE.Mesh(new THREE.BoxGeometry(), mat)); g.add(deckel);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}, bewegt);
const kiste = (x, weit = 160, kind = 'chest') => ({ cid: x, x, y: 0, z: 1, rot: 0, weit, kind, opened: false });
const a = kiste(0), b = kiste(5), innen = kiste(10, 32), fern = kiste(100, 160, 'crate'), hinten = kiste(-100);
const alle = [a, b, innen, fern, hinten];
const kamera = new THREE.PerspectiveCamera(60, 1, .1, 1000);
kamera.position.set(0, 1, 1); kamera.lookAt(100, 1, 1);
a.opened = true;
for (const k of alle) modelle.zeigen(k, 0, auge);
assert.equal(a.lid.rotation.x, -1.75);
modelle.zeichnen(alle, kamera);
const zahlen = schatten => scene.children.filter(o => o.visible && o.castShadow === schatten).map(o => o.count);
assert.equal(gebaut, 2, 'eine Vorlage je Art');
assert.deepEqual(zahlen(true), [2, 2], 'nahe Kisten: Korpus und Deckel je eine Instanz mit Schatten');
assert.deepEqual(zahlen(false), [1, 1, 1, 1], 'im Haus und in der Ferne ohne Schatten, hinter der Kamera nichts');
// Deckel dreht um sein Gelenk
const m = new THREE.Matrix4(), deckel = scene.children.filter(o => o.visible && o.castShadow)[1];
deckel.getMatrixAt(0, m);
assert(m.elements[6] < -.9, 'offen');
assert.equal(m.elements[13], Math.fround(.4));
deckel.getMatrixAt(1, m);
assert.equal(m.elements[5], 1, 'zu');
b.opened = true; b.openT = .3; bewegt.add(b); b.lid.rotation.x = -1.75 * .3;
modelle.zeigen(b, 0, { y: 100 });
assert.equal(b.group, null);
modelle.zeigen(b, 0, auge);
assert.equal(b.lid.rotation.x, -1.75 * .3);
// Mehr Kisten als Plätze: die Instanzen wachsen
const viele = Array.from({ length: 100 }, (_, i) => kiste(i / 10));
for (const k of viele) modelle.zeigen(k, 0, auge);
modelle.zeichnen(viele, kamera);
assert.deepEqual(zahlen(true), [100, 100]);
modelle.leeren();
assert(scene.children.every(o => !o.visible));
// Beim Kartenwechsel leert main.js die Liste und füllt sie neu (kürzer): nie Kisten oder Löcher der vorigen Karte
kisten.length = 0; for (let i = 0; i < 200; i++) kisten.push({ x: i - 100, z: 0, y: 0, cid: 'n' + i, weit: 60 });
assert.deepEqual(kistenUmfeld(kisten, () => {}).bei(0, 0).map(k => k.cid), kisten.filter(k => Math.abs(k.x - 16) <= 76).map(k => k.cid), 'neue Karte, dieselbe Liste');
console.log('OK · Kisten als Instanzen: Vorlagen, Schatten, Blickfeld, Deckel, Wachsen und Leeren');
