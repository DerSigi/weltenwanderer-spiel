// Der Vorfilter darf keinen Kontakt entfernen, auch nicht an schiefen Flächen und nach einer Verschiebung.
import assert from 'node:assert/strict';
import { Line3, Vector3 } from 'three';
import { ExtendedTriangle } from 'three-mesh-bvh';
import { ausserhalb } from '../src/game/kapselTest.js';
import { makeRng } from '../src/world/noise.js';

const zufall = makeRng(120);
const dreieck = new ExtendedTriangle(), achse = new Line3(), a = new Vector3(), b = new Vector3();
const punkt = () => new Vector3(zufall() * 4 - 2, zufall() * 4 - 2, zufall() * 4 - 2);
let verworfen = 0, kontakte = 0;
for (let i = 0; i < 20000; i++) {
  dreieck.set(punkt(), punkt(), punkt());
  dreieck.needsUpdate = true;
  achse.start.copy(punkt());
  achse.end.copy(achse.start);
  achse.end.y += i % 3 ? 1.1 : 0;
  const r = .1 + zufall() * .5;
  const kontakt = dreieck.closestPointToSegment(achse, a, b) < r;
  if (kontakt) kontakte++;
  if (ausserhalb(dreieck, achse, r)) {
    assert.ok(!kontakt, 'echten Kontakt verworfen');
    verworfen++;
  }
}
assert.ok(kontakte > 0 && verworfen > 0);
console.log('OK · Kapseltest mit', kontakte, 'Kontakten und', verworfen, 'früh ausgeschlossenen Dreiecken');
