// Szenenbeginn, Entfernung beim Tod und Auswahl bei lückenhaften Zustandsmeldungen.
import assert from 'node:assert/strict';
import { createKillcam } from '../src/game/killcam.js';

let jetzt = 0, szene;
const me = { id: 1, alive: false }, remotes = new Map();
for (let id = 2; id <= 302; id++) remotes.set(id, { id, alive: id !== 4, inMatch: true });
Object.assign(remotes.get(6), { hasPos: true, tgt: { toArray: () => [6, 0, 0] } });
const k = createKillcam({
  me, remotes, phase: () => 'match', modus: () => ({}), verdeckt: () => false,
  col: { tueren: { zustand: [0], offene: () => [[0, 1]] } },
  addRemote: p => p, waffe: w => w, wiederholung: () => ({ start: s => { szene = s; } }),
});
const stand = (id, x) => [id, { p: [x, 0, 0], po: 'run' }];
const melde = (...l) => k.hoeren({ t: 'states', l });
const uhr = performance.now;
try {
  performance.now = () => jetzt;
  melde(stand(1, 200), stand(2, 220), ...Array.from({ length: 296 }, (_, i) => stand(i + 7, 400 + i)));
  jetzt = 1400; // genau am Szenenbeginn
  melde(stand(1, 0), stand(2, 10), stand(4, 4), stand(5, 5));
  jetzt = 1600;
  melde(stand(3, 3), stand(2, 20)); // erste spätere Position für 3
  k.hoeren({ t: 'tuer', id: 0, z: 1 });
  k.hoeren({ t: 'respawn', id: 5 });
  k.hoeren({ t: 'kill', victim: 4, killer: 3 });
  jetzt = 5000;
  melde(stand(1, 2), stand(2, 27), stand(3, 50));
  k.hoeren({ t: 'kill', victim: 1, killer: 2, w: 'grenzer' });
  jetzt = 5300;
  melde(stand(2, 100));
  jetzt = 6200;
  for (let i = 0; i < 12; i++) k.schritt();
} finally { performance.now = uhr; }
assert.equal(szene.weit, 25);
const { stand: anfang, log } = szene.abschnitte[0];
assert.deepEqual(anfang.p.map(([z]) => [z[0], z[1]]), [[2, 10], [1, 0], [3, 3], [4, 4], [6, 6]]);
assert.deepEqual(anfang.tueren, []);
assert.ok(log.some(([t, e]) => t === 200 && e.t === 'tuer'));
console.log('OK · Killcam mit 301 Mitspielern, Tür, Abschuss, Wiedereinstieg und fehlenden Meldungen');
