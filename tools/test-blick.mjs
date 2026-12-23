// Blick in der Ich-Ansicht ohne Browser: Treppen, Kanten, Türstöße (blickruhe.js) und Maus (maus.js). Start: node tools/test-blick.mjs
import assert from 'node:assert/strict';
import { Blickruhe, Abstand } from '../src/game/blickruhe.js';
import { Aussetzer, blickFaktor, cmProDrehung, fangeMaus, GRUND } from '../src/game/maus.js';

// Körper springt je Stufe, der Blick darf es nicht: größte Tempoänderung je Bild und größter Abstand
function lauf(hoehe, sek, tempo = 4.8, boden = () => true) {
  const b = new Blickruhe(), D = 1 / 120; let y = hoehe(0), alt = y, va = 0, ruck = 0, weit = 0;
  for (let i = 1; i <= sek * 60; i++) {
    for (let k = 1; k <= 2; k++) { const n = hoehe(((i - 1) * 2 + k) * D); b.schritt(D, tempo * D, n - y, 0, tempo, boden(i / 60)); y = n; }
    const v = y + b.y - alt; alt = y + b.y; if (i > 2) ruck = Math.max(ruck, Math.abs(v - va)); va = v; weit = Math.max(weit, Math.abs(b.y));
  }
  return { ruck, weit, ende: Math.abs(b.y) };
}
const treppe = (v, hub = 0.17, tritt = 0.28) => (t) => -hub * Math.floor(Math.max(0, t - 0.2) * v / tritt);
for (const [name, v] of [['gehen', 4.8], ['sprinten', 7.7]]) for (const s of [1, -1]) {
  const r = lauf((t) => s * treppe(v)(t), 1.5, v); assert(r.ruck < 0.05, `Treppe ${name}: Ruck ${r.ruck.toFixed(3)} m`); assert(r.weit < 0.35, `Treppe ${name}: Blick ${r.weit.toFixed(2)} m daneben`);
}
let r = lauf((t) => (t > 0.3 ? 0.45 : 0), 1.2); assert(r.ruck < 0.05 && r.ende < 0.005, 'hohe Kante: weich und am Ende genau auf Augenhöhe');
r = lauf((t) => 0.01 * (Math.floor(t * 120) % 3), 1); assert(r.ruck < 0.004, `Zittern an der Fußleiste gedämpft (${r.ruck.toFixed(4)})`);
r = lauf((t) => t * 2, 1.5); assert(r.ende < 0.01, 'gleichmäßiger Hang: kein Nachhängen');
{ // Sprung: in der Luft folgt der Blick genau
  const b = new Blickruhe(); b.schritt(1 / 90, 0, 0, 0, 0, true); for (let i = 0; i < 30; i++) b.schritt(1 / 90, 0, 0.07, 0, 0, false); assert.equal(b.y, 0);
  b.y = 0.2; b.schritt(1 / 90, 5, 0, 0, 5, true); assert.equal(b.y, 0, 'Ortswechsel gleitet nicht nach');
}
{ // Tür schiebt 30 cm: Blick bleibt erst stehen und kommt dann nach; Laufen allein erzeugt keinen Abstand
  const b = new Blickruhe(); for (let i = 0; i < 50; i++) b.schritt(1 / 90, 4.8 / 90, 0, 0, 4.8, true); assert(Math.abs(b.x) < 1e-6);
  b.schritt(1 / 90, 0.3, 0, 0, 0, true); assert(b.x < -0.24); for (let i = 0; i < 45; i++) b.schritt(1 / 90, 0, 0, 0, 0, true); assert(Math.abs(b.x) < 0.001);
}
{ // Wand bei x = 0,05: Auge weicht weich auf 10 cm aus, nie unter den Boden
  const a = new Abstand(), col = { capsule: (f, h, r) => ({ dx: Math.max(0, 0.05 + r - f.x), dy: 0, dz: 0 }) }; let x = 0, sprung = 0;
  for (let i = 0; i < 60; i++) { const o = { x: 0, y: 1, z: 0 }; a.halte(1 / 60, o, col, () => 0.95); sprung = Math.max(sprung, o.x - x); x = o.x; assert(o.y >= 1.05); }
  assert(x > 0.13 && sprung < 0.05);
}

// Maus
const s = { maus: 1.5, zielen: 0.5, fernrohr: 2 };
assert.equal(blickFaktor(s, 1, 0, false), GRUND * 1.5); assert(Math.abs(blickFaktor(s, 2, 1, false) - GRUND * 1.5 / 2 * 0.5) < 1e-12); assert(Math.abs(blickFaktor(s, 8, 1, true) - GRUND * 1.5 / 8 * 2) < 1e-12);
assert(blickFaktor(s, 1, 0.5, false) < blickFaktor(s, 1, 0.1, false), 'gleitet beim Anlegen'); assert(Math.abs(cmProDrehung(1, 800) - 9.07) < 0.01);
{
  const a = new Aussetzer(); a.neu(0); assert(!a.gilt(300, 0, 20), 'Zeigerweg vor dem Fangen'); assert(a.gilt(5, 0, 100)); assert(a.gilt(30, 2, 108)); assert(!a.gilt(-900, 10, 116), 'Sprung gegen die Bewegung'); assert(a.gilt(28, 2, 124));
  for (const [dx, t] of [[40, 200], [150, 208], [420, 216], [800, 224], [900, 232], [300, 240]]) assert(a.gilt(dx, 0, t), `schneller Schwung bleibt (${dx})`);
  assert(!a.gilt(-900, 0, 1000)); assert(a.gilt(-800, 0, 1008) && a.dx === -1700, 'weiter in dieselbe Richtung ist Absicht, nichts geht verloren');
  for (const w of [300, 400, 410, 900]) { let summe = 0; for (const [i, dx] of [0, w, 0, -w, 3].entries()) if (a.gilt(dx, 0, 3000 + w + i * 4)) summe += a.dx; assert.equal(summe, 3, `Sprung hin und zurück (${w})`); }
}
{ // Browser ohne direkte Eingabe: einmal versuchen, dann immer normal
  const rufe = [], el = { requestPointerLock: (o) => { rufe.push(!!o); return o ? Promise.reject(Object.assign(new Error(), { name: 'NotSupportedError' })) : Promise.resolve(); } };
  await fangeMaus(el, false); await fangeMaus(el, true); await fangeMaus(el, true); assert.deepEqual(rufe, [false, true, false, false]);
}
console.log('OK · Blick und Maus');
