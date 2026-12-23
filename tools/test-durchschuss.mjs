// Durchschuss: node tools/test-durchschuss.mjs
// Jede Waffe außer der Dienstpistole schießt durch Holztüren; Stahl, Gitter, Palisadentor und Wände halten alles auf.
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, PlaneGeometry, Scene, Vector3 } from 'three';
import { Collision } from '../src/game/collision.js';
import { Tueren } from '../src/world/tueren.js';
import { WEAPON_IDS } from '../src/game/weapons.js';
import { schussweg, schlaegtDurch, istHolztuer } from '../src/game/durchschuss.js';
import { buildWorld } from '../src/world/world.js';

assert.deepEqual(WEAPON_IDS.filter(id => !schlaegtDurch(id)), ['stechling'], 'nur die Dienstpistole ist zu schwach');
assert.ok(!schlaegtDurch('messer') && !schlaegtDurch(undefined), 'Messer und Unbekanntes');

/** Türen quer zum Schuss in den Entfernungen z, dahinter eine Wand bei 20 m. Schuss aus dem Ursprung nach +Z. */
function welt(...tueren) {
  const wand = new BoxGeometry(10, 6, 1).toNonIndexed().translate(0, 0, 20.5), l = [wand]; l.tueren = new Tueren(tueren.map(([z, t]) => ({ x: 0, y: -1, z, ry: 0, b: 1.2, h: 2.2, art: 'haus', ...t })));
  const boden = new Mesh(new PlaneGeometry(100, 100).rotateX(-Math.PI / 2).translate(0, -5, 0)); return new Collision(l, boden);
}
const von = new Vector3(), vor = new Vector3(0, 0, 1), nah = (a, b, was) => assert.ok(Math.abs(a - b) < 0.01, `${was}: ${a} statt ${b}`);
const schuss = (col, w, weit = 100, dir = vor) => schussweg(col, von, dir, weit, w);
const HOLZ = [{}, { blatt: 'edel' }, { blatt: 'edeldunkel' }, { art: 'haustuer' }, { art: 'scheune' }, { fluegel: 2, b: 2 }], FEST = [{ blatt: 'stahl' }, { blatt: 'gitter' }, { art: 'tor' }];
for (const w of WEAPON_IDS) {
  for (const t of HOLZ) {
    const col = welt([5, t]), name = `${w}, ${JSON.stringify(t)}`, dir = new Vector3(0.02, 0, 1).normalize(), r = schuss(col, w, 100, dir);
    if (w === 'stechling') { nah(r.wand.distance, 4.95, name); assert.equal(r.loecher.length, 0, name); continue; }
    assert.equal(r.wand.tuer, undefined, name); nah(r.wand.point.z, 20, name + ' Wand'); assert.equal(r.loecher.length, 1, name);
    const h = r.loecher[0]; nah(h.point.z, 4.95, name + ' vorn'); nah(h.hinten * dir.z, 5.05, name + ' hinten'); assert.ok(h.face.normal.z < -0.99, name + ' Normale');
  }
  for (const t of FEST) { const r = schuss(welt([5, t]), w); nah(r.wand.distance, 4.95, `${w}, ${JSON.stringify(t)}`); assert.equal(r.loecher.length, 0); }
}
{ const r = schuss(welt([5, {}], [9, { blatt: 'edel' }]), 'grenzer'); assert.equal(r.loecher.length, 2, 'zwei Holztüren'); nah(r.loecher[1].distance, 8.95, 'zweite Tür'); nah(r.wand.distance, 20, 'Wand dahinter'); }
{ const r = schuss(welt([5, {}], [9, { blatt: 'stahl' }]), 'falkenauge'); assert.equal(r.loecher.length, 1); nah(r.wand.distance, 8.95, 'Stahltür hinter Holztür'); nah(r.wand.point.z, 8.95, 'Ort'); }
{ const r = schuss(welt([5, { blatt: 'gitter' }], [9, {}]), 'falkenauge'); assert.equal(r.loecher.length, 0, 'Gitter davor'); }
{ const r = schuss(welt([30, {}]), 'falkenauge'); assert.equal(r.loecher.length, 0, 'Tür hinter der Wand'); nah(r.wand.distance, 20, 'Wand'); }
{ const r = schuss(welt([5, {}]), 'wespe', 10); assert.equal(r.wand, null, 'Reichweite endet vor der Wand'); assert.equal(r.loecher.length, 1); }
{ const col = welt([5, {}]); col.tueren.setze(0, 1); const r = schuss(col, 'grenzer'); assert.equal(r.loecher.length, 0, 'offene Tür'); nah(r.wand.distance, 20, 'offen'); }

// Echte Karte mit allen Bauarten: jede geschlossene Tür der Notenbank aus 60 cm Abstand
const w = buildWorld(new Scene(), { collisionOnly: true, map: 'bank' }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan?.netz), zahl = { holz: 0, fest: 0 };
col.tueren.liste.forEach((t, id) => {
  const s = Math.sin(t.ry), c = Math.cos(t.ry), q = t.fluegel === 2 ? t.b / 4 : 0, a = new Vector3(t.x + s * 0.6 + q * c, t.y + 1.3, t.z + c * 0.6 - q * s), dir = new Vector3(-s, 0, -c), holz = istHolztuer(t);
  assert.equal(schussweg(col, a, dir, 1.2, 'stechling').wand?.tuer, id, `Tür ${id}: Dienstpistole`);
  const r = schussweg(col, a, dir, 1.2, 'grenzer'); assert.equal(r.loecher.length, holz ? 1 : 0, `Tür ${id} (${t.blatt})`); assert.equal(r.wand?.tuer, holz ? undefined : id, `Tür ${id} (${t.blatt})`); zahl[holz ? 'holz' : 'fest']++;
});
assert.ok(zahl.holz && zahl.fest, 'beide Arten kommen vor');
console.log(`OK · Durchschuss: ${WEAPON_IDS.length} Waffen, Notenbank mit ${zahl.holz} Holztüren und ${zahl.fest} Türen aus Stahl oder Gitter`);
