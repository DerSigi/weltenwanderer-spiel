// Vorauswahl gegen die bisherige vollständige Suche, auch beim Teleport und Kartenwechsel.
import assert from 'node:assert/strict';
import { kistenBei, kistenUmfeld } from '../src/world/kistenRaster.js';
import { makeRng } from '../src/world/noise.js';

const zufall = makeRng(42);
const kisten = Array.from({ length: 15500 }, (_, i) => ({
  x: Math.floor(zufall() * 1300) - 650, z: Math.floor(zufall() * 1300) - 650,
  y: i % 4 * 3, cid: 'c' + i, weit: [32, 100, 160, 39.25][i % 4], hoch: [7, 90, 90, 23.32][i % 4],
}));
const sichtbar = new Set();
const blick = kistenUmfeld(kisten, g => { sichtbar.delete(g); g.parent = null; });
let geprueft = 0;
for (const x of [-512, -32.001, -32, -.1, 0, .1, 31.999, 32, 96, 512, -512]) {
  const z = -x;
  for (const weit of [0, 7, 14, 45, 60, 170, 256, 480]) {
    const passt = k => Math.abs(k.x - x) <= weit && Math.abs(k.z - z) <= weit;
    const auswahl = kistenBei(kisten, x, z, weit).filter(passt);
    assert.deepEqual(auswahl, kisten.filter(passt), 'gleiche Kandidaten in gleicher Reihenfolge');
  }
  for (const y of [0, 9, 100]) {
    const passt = k => Math.hypot(k.x - x, k.z - z) < k.weit && Math.abs(k.y - y) < k.hoch;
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
