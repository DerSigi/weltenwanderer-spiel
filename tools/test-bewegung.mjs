// Anlauf, Haltungswechsel und Sichtfeld: node tools/test-bewegung.mjs
import assert from 'node:assert/strict';
import { HALTUNG, SPRINT, Haltung, Anlauf, augeBei, tempoBei, rutschTempo } from '../src/game/bewegung.js';
import { Sichtfeld, zielGrad } from '../src/game/sichtfeld.js';
const nah = (a, b, tol, was) => assert(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b}`);
const VOLL = HALTUNG.stand.speed * SPRINT;
// Wie im Spiel: jedes Bild wird in Schritte von höchstens 1/90 s zerlegt; das echte Tempo folgt dem Wunsch direkt.
function bisSprint(fps, start) {
  const a = new Anlauf(); a.tempo = start; let ist = start, t = 0;
  while (a.tempo < VOLL - 1e-6 && t < 5) { const n = Math.ceil(90 / fps); for (let i = 0; i < n; i++) ist = a.update(1 / fps / n, HALTUNG.stand.speed, true, ist); t += 1 / fps; }
  nah(a.tempo, VOLL, 1e-6, 'Endtempo'); nah(a.anteil, 1, 1e-6, 'Anteil'); return t;
}
function wechsel(fps, von, nach) { const h = new Haltung(); h.setze(von); let t = 0; do { h.h = h.vorschau(nach, 1 / fps); t += 1 / fps; } while (Math.abs(h.h - HALTUNG[nach].h) > 1e-9 && t < 3); return t; }
for (const fps of [30, 60, 144]) {
  const gehen = bisSprint(fps, HALTUNG.stand.speed), stand = bisSprint(fps, 0);
  nah(gehen, 0.8, 1 / fps + 0.02, `Sprint aus dem Gehen bei ${fps} Hz`); assert(stand > gehen && stand < 1.1, `aus dem Stand ${stand}`);
  nah(wechsel(fps, 'stand', 'crouch'), 0.36, 1 / fps + 0.01, 'Ducken'); nah(wechsel(fps, 'crouch', 'stand'), 0.36, 1 / fps + 0.01, 'Aufstehen');
  assert(wechsel(fps, 'stand', 'prone') > 0.7);
  const s = new Sichtfeld(); for (let i = 0; i < fps * 2; i++) s.update(1 / fps, VOLL, 1.8, 'boden'); nah(s.grad, 9, 0.05, 'Sichtfeld im Sprint');
  const f = new Sichtfeld(); for (let i = 0; i < fps / 2; i++) f.update(1 / fps, VOLL, 1.8, 'boden'); nah(f.grad, zielGrad(VOLL) * (1 - (1 + 4.5) * Math.exp(-4.5)), 1e-6, `Feder bei ${fps} Hz`);
  assert.equal(s.winkel(20, 72, 1), 20, 'Zoom bleibt exakt'); assert(s.winkel(72, 72, 0) > 80);
}
// Haltung, Auge und Tempo gehören zusammen
for (const n of ['stand', 'crouch', 'prone']) { nah(augeBei(HALTUNG[n].h), HALTUNG[n].eye, 1e-9, n); nah(tempoBei(HALTUNG[n].h), HALTUNG[n].speed, 1e-9, n); }
for (let h = 0.6; h <= 1.8; h += 0.01) assert(augeBei(h) < h, 'Auge liegt in der Kapsel');
// Bremsen: Loslassen des Sprints, Stehenbleiben setzt den Anlauf zurück
const a = new Anlauf(); a.tempo = VOLL; let t = 0; while (a.tempo > HALTUNG.stand.speed) { a.update(1 / 90, HALTUNG.stand.speed, false, a.tempo); t += 1 / 90; } assert(t < 0.25);
a.tempo = VOLL; a.update(1 / 90, HALTUNG.stand.speed, true, 0); assert(a.tempo < 3.2);
// Rutschen: voller Sprint wie bisher, halber Anlauf schwächer
assert.equal(rutschTempo(VOLL, 1), Math.max(VOLL * 1.3, 9.5)); assert(rutschTempo(5.5, 0.25) < 7.5);
// Sichtfeld: Gehen = Grundwert, Ducken enger, Rutschen und Fall weiter
assert.equal(zielGrad(4.8), 0); assert(zielGrad(2.4, 1.2) < 0 && zielGrad(9.5, 0.9, 'rutschen') > 10 && zielGrad(55, 1.8, 'fall') > 12);
console.log('Bewegung und Sichtfeld: alles in Ordnung');
