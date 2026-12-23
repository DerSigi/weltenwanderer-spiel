// Grafikwerte: Stufen, Prüfung gespeicherter Werte, Bildratengrenze, Farbmatrix, Sichtfeld: node tools/test-grafik.mjs
import assert from 'node:assert/strict';
import { STUFEN, QUALITAET, PERSOENLICH, STANDARD, pruefeWert, textZu, eigeneStufe, persoenlich, createTakt, farbMatrix } from '../src/render/grafikWerte.js';
import { Sichtfeld } from '../src/game/sichtfeld.js';
import { BASE_FOV, fovForZoom } from '../src/game/aim.js';

const quali = Object.values(QUALITAET).flat(), pers = Object.values(PERSOENLICH).flat(), k = [...quali, ...pers].map((e) => e[0]);
assert.equal(new Set(k).size, k.length, 'Schlüssel doppelt'); assert.deepEqual(pers.map((e) => e[0]).sort(), Object.keys(STANDARD).sort());
// Jede Stufe hat genau die einstellbaren Werte, und alle lassen sich im Menü darstellen
for (const [id, s] of Object.entries(STUFEN)) { assert.deepEqual(Object.keys(s).filter((x) => x !== 'name').sort(), quali.map((e) => e[0]).sort(), id); for (const [x] of quali) { assert.equal(pruefeWert(x, s[x], null), s[x], `${id}.${x} steht nicht im Menü`); assert.ok(textZu(x, s[x])); } }
for (const [x] of pers) { assert.equal(pruefeWert(x, STANDARD[x], null), STANDARD[x], x); assert.ok(textZu(x, STANDARD[x])); }
assert.equal(STANDARD.sichtfeld, BASE_FOV);
// Kaputte oder fremde Speicherwerte
assert.deepEqual(eigeneStufe(null), { ...STUFEN.hoch, name: 'Eigene' }); assert.deepEqual(persoenlich({ helligkeit: 'x', kontrast: NaN, korn: null }), STANDARD);
assert.equal(eigeneStufe({ skala: 99 }).skala, 2); assert.equal(eigeneStufe({ schatten: 5000 }).schatten, 4096); assert.equal(persoenlich({ sichtfeld: 500 }).sichtfeld, 100);
// Niemand bekommt freiere Sicht als mit „Niedrig“
assert.equal(eigeneStufe({ gras: 0 }).gras, STUFEN.niedrig.gras); assert.equal(eigeneStufe({ grasweite: 0 }).grasweite, STUFEN.niedrig.grasweite); assert.equal(eigeneStufe({ gas: 0 }).gas, STUFEN.niedrig.gas);
// Bildratengrenze: Mittelwert stimmt auf jedem Bildschirm, darunter wird nichts ausgelassen
for (const [hz, grenze, soll] of [[60, 60, 60], [144, 60, 60], [165, 144, 144], [60, 30, 30], [59.94, 60, 59.94], [144, 0, 144], [50, 120, 50]]) {
  const frei = createTakt(); let n = 0; for (let i = 0; i < hz * 20; i++) if (frei(1000 + i * 1000 / hz + (i % 3) * 0.2, grenze)) n++;
  assert.ok(Math.abs(n / 20 - soll) < soll * 0.02, `${hz} Hz, Grenze ${grenze}: ${n / 20}`);
}
// Farbmatrix: aus = unverändert, Grau bleibt immer grau
assert.deepEqual(farbMatrix(0), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
for (const a of [1, 2, 3]) { const m = farbMatrix(a); for (let z = 0; z < 3; z++) assert.ok(Math.abs(m[z * 3] + m[z * 3 + 1] + m[z * 3 + 2] - 1) < 1e-4, `Art ${a}`); }
// Sichtfeld: gilt aus der Hüfte, beim Zielen zählt nur das Visier
const s = new Sichtfeld(); for (const basis of [60, 72, 100]) { s.basis = basis - BASE_FOV; assert.ok(Math.abs(s.winkel(BASE_FOV, BASE_FOV, 0) - basis) < 1e-9); assert.equal(s.winkel(fovForZoom(4), BASE_FOV, 1), fovForZoom(4)); assert.equal(s.weite, 1); }
s.basis = 0; s.grad = 9; s.staerke = 0; assert.equal(s.winkel(BASE_FOV, BASE_FOV, 0), BASE_FOV);
console.log('Grafikwerte: alles in Ordnung');
