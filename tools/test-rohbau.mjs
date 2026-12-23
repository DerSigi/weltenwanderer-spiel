// Eisenhafen: Baumaterial und große Kisten gehören zum offenen Rohbau, auch beim Absetzen des Zielfernrohrs.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HAEUSER } from '../src/buildings/stadt.js';
import stadt, { EBENE, GEHWEG } from '../src/world/extra-maps/stadt.mjs';
import { Instanzen } from '../src/world/instanzen.js';
import { mesh, palette, toon } from '../src/world/materials.js';
import { makeRng } from '../src/world/noise.js';

const inst = new Instanzen(HAEUSER, saat => ({ THREE, mesh, palette, toon, saat, rng: makeRng(saat) }));
const bauten = stadt().objekte.filter(o => o.typ === 'rohbau').map(o => inst.add(o.typ, o.x, EBENE + GEHWEG, o.z, o.rot));
assert.ok(bauten.length);
const haus = inst.add('miet1', 0, EBENE + GEHWEG, 0);
inst.zeichnen(new THREE.Scene());
const kamera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 2000), bild = new THREE.Frustum();
function pruefe(o, x, y, z, zoom, erwartet) {
  kamera.position.set(o.x + x, o.y + y, o.z + z);
  kamera.lookAt(o.x, o.y + y, o.z);
  kamera.updateMatrixWorld();
  bild.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
  inst.aktualisieren(kamera.position, bild, zoom);
  const teile = o.typ.stufen[0].filter(im => im.nahbei);
  assert.ok(teile.length, 'Einrichtung vorhanden');
  for (const im of teile) {
    let dabei = false;
    for (let j = 0; j < im.count; j++) {
      const m = im.instanceMatrix.array;
      if (m[j * 16 + 12] === o.x && m[j * 16 + 14] === o.z) dabei = true;
    }
    assert.equal(im.visible && dabei, erwartet, o.typ.id + ' bei ' + [x, y, z] + ', Zoom ' + zoom);
  }
}
for (const o of bauten) {
  for (const seite of [-1, 1]) {
    pruefe(o, 0, 1.7, seite * 28, .4, true);
    for (const d of [28, 22, 16, 11, 6, 1]) pruefe(o, 0, 1.7, seite * d, 1, true);
    pruefe(o, seite * 10, 18.7, 7, 1, true);
  }
  pruefe(o, 0, 1.7, 100, 1, false);
}
pruefe(haus, 0, 1.7, 28, 1, false);
pruefe(haus, 0, 1.7, 2, 1, true);
console.log('OK · Baumaterial in ' + bauten.length + ' Rohbauten, Nahbereich der Wohnhäuser unverändert');

// Ein Upload je Liste, auch wenn mehrere Materialien dieselben Instanzen zeichnen.
const typ = bauten[0].typ, teile = typ.stufen[0].filter(im => !im.nahbei);
assert.ok(teile.length > 1);
const puffer = teile[0].instanceMatrix;
assert.ok(teile.every(im => im.instanceMatrix === puffer));
assert.ok(typ.stufen[0].filter(im => im.nahbei).every(im => im.instanceMatrix !== puffer));
assert.ok(typ.stufen[1].every(im => im.instanceMatrix !== puffer));
assert.ok(haus.typ.stufen[0].every(im => im.instanceMatrix !== puffer));
const vorher = puffer.version;
inst.aktualisieren(new THREE.Vector3(haus.x, haus.y, haus.z), null, 0.001);
assert.equal(puffer.version, vorher + 1);
assert.deepEqual(puffer.updateRanges, [{ start: 0, count: bauten.length * 16 }]);
for (const im of teile) assert.equal(im.count, bauten.length);
for (const [i, o] of bauten.entries()) {
  const m = new THREE.Matrix4();
  teile[0].getMatrixAt(i, m);
  assert.deepEqual(m.elements, Array.from(new Float32Array(o.m.elements)));
}
console.log('OK · Geteilte Matrixpuffer und getrennte Sichtlisten');
