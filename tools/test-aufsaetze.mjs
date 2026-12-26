// Waffenaufsätze (src/game/aufsaetze.js): Werte, Säubern, Freischalten, Beute, Weitergabe über den Server. Start mit node tools/test-aufsaetze.mjs
import assert from 'node:assert/strict';
import { WEAPONS, WEAPON_IDS } from '../src/game/weapons.js';
import { AUFSAETZE, AUFSATZ_IDS, PLAETZE, FREI_AB, passt, sauber, anbauen, waffeMit, aufsaetzeFuer, freiAb, freieAufsaetze, cleanAufbau, cleanWaffen, mergeWaffen, zufallsAufsatz, zufallsAufbau } from '../src/game/aufsaetze.js';
import { cleanProfil, mergeProfil } from '../src/net/profile.js';
import { GameServer } from '../src/net/gamelogic.js';
import { AimView, fadenkreuzWeg } from '../src/game/aim.js'; import { createEgoWaffe } from '../src/game/egoWaffe.js'; import { PerspectiveCamera } from 'three';

// Jeder Aufsatz passt an echte Waffen und verspricht im Text, was er tut
for (const x of AUFSATZ_IDS) { const A = AUFSAETZE[x]; assert.ok(PLAETZE.includes(A.platz) && A.name && A.text && A.fuer.length, x); for (const w of A.fuer) assert.ok(WEAPONS[w], `${x}: ${w}`); if (A.mag) for (const w of A.fuer) assert.ok(A.mag[w] > WEAPONS[w].mag, `${x} an ${w}: größeres Magazin`); }
for (const w of WEAPON_IDS) {
  const l = aufsaetzeFuer(w); assert.ok(l.length >= 3 && l.length <= FREI_AB.length, `${w}: ${l.length} Aufsätze`);
  // Kein Aufsatz und keine Kombination ändert den Schaden
  for (const x of l) { const d = waffeMit(w, [x]), g = WEAPONS[w]; assert.deepEqual([d.dmg, d.head, d.rps, d.pellets], [g.dmg, g.head, g.rps, g.pellets], `${x} an ${w}`); assert.notDeepEqual({ ...d, auf: 0 }, { ...g, auf: 0 }, `${x} an ${w} bewirkt etwas`); }
  assert.equal(waffeMit(w, []), WEAPONS[w]); assert.equal(waffeMit(w, [l[0]]), waffeMit(w, [l[0]]), 'immer dasselbe Objekt');
}
assert.equal(waffeMit('grenzer', ['daempfer', 'fern3']), waffeMit('grenzer', ['fern3', 'daempfer']), 'Reihenfolge egal');
{ const d = waffeMit('grenzer', ['fern3', 'daempfer', 'vordergriff', 'erweitert']); assert.equal(d.zoom, 3); assert.ok(d.leise); assert.equal(d.mag, 40); assert.ok(Math.abs(d.range - WEAPONS.grenzer.range * 0.85) < 1e-9 && Math.abs(d.reload - WEAPONS.grenzer.reload * 1.1) < 1e-9); }
// Säubern und Anbauen
assert.deepEqual(sauber('grenzer', ['kompensator', 'langlauf', 'fern8', 'quatsch', '__proto__', 7, null]), ['kompensator']); assert.deepEqual(sauber('gibtsnicht', ['laser']), []); assert.deepEqual(sauber('grenzer', 'laser'), []);
assert.deepEqual(anbauen('grenzer', ['kompensator', 'laser'], 'langlauf'), { auf: ['langlauf', 'laser'], alt: 'kompensator' }); assert.equal(anbauen('donnerhahn', [], 'laser'), null);
// Freischalten
assert.deepEqual(freieAufsaetze('grenzer', 4), []); assert.deepEqual(freieAufsaetze('grenzer', 5), ['vordergriff']); assert.equal(freieAufsaetze('grenzer', 1e6).length, aufsaetzeFuer('grenzer').length); assert.equal(freiAb('donnerhahn', 'laser'), Infinity);
assert.deepEqual(cleanWaffen({ grenzer: '7', quatsch: 3, wespe: -1 }), { grenzer: 7 }); assert.deepEqual(mergeWaffen({ grenzer: 7, wespe: 2 }, { grenzer: 5, hornisse: 1 }), { grenzer: 7, wespe: 2, hornisse: 1 }); assert.deepEqual(cleanAufbau({ grenzer: ['laser', 'zweibein'], donnerhahn: ['laser'], x: ['laser'] }), { grenzer: ['laser'] });
{ const a = cleanProfil({ d: { waffen: { grenzer: 9 } }, aufbau: { grenzer: ['laser'] }, ts: 5 }), b = cleanProfil({ d: { waffen: { grenzer: 4, wespe: 6 } }, aufbau: { grenzer: ['fern3'] }, ts: 9 }), m = mergeProfil(a, b); assert.deepEqual(m.d.waffen, { grenzer: 9, wespe: 6 }); assert.deepEqual(m.aufbau, { grenzer: ['fern3'] }, 'die neuere Auswahl gilt'); }
// Beute
for (let i = 0; i < 300; i++) { const w = WEAPON_IDS[i % WEAPON_IDS.length]; assert.ok(passt(zufallsAufsatz(Math.random, w), w)); const l = zufallsAufbau(w, 0.8); assert.deepEqual(sauber(w, l), l); assert.ok(['rare', 'epic', 'legendary'].includes(AUFSAETZE[zufallsAufsatz(Math.random, null, 'rare')].rarity)); }
// Server: abgelegte Waffe behält ihre Aufsätze, Unsinn wird entfernt
const game = new GameServer(), conn = { inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } }; game.join(conn, 'A'); game.handle(conn, { t: 'settings', teamSize: 1 }); const zweiter = { send() {} }; game.join(zweiter, 'B'); game.handle(conn, { t: 'start' });
const ort = { x: 1, y: 2, z: 3 }, letztes = () => conn.inbox.filter(m => m.t === 'items').at(-1).items[0];
game.handle(conn, { t: 'drop', k: 'w', w: 'grenzer', mag: 12, auf: ['laser', 'fern8', 'langlauf'], ...ort }); { const { k, w, mag, auf } = letztes(); assert.deepEqual({ k, w, mag, auf }, { k: 'w', w: 'grenzer', mag: 12, auf: ['langlauf', 'laser'] }); }
game.handle(conn, { t: 'drop', k: 'u', u: 'daempfer', ...ort }); assert.equal(letztes().u, 'daempfer'); const n = conn.inbox.length; for (const u of ['quatsch', 'constructor', null, 5]) game.handle(conn, { t: 'drop', k: 'u', u, ...ort }); assert.equal(conn.inbox.length, n, 'unbekannte Aufsätze gibt es nicht');
// Fadenkreuz der Anzeige: weg beim Zielen durch jede Optik (die hat ihr eigenes Absehen), da aus der Hüfte und über Kimme und Korn
{ const ego = createEgoWaffe({ camera: new PerspectiveCamera() }), OPTIK = ['wespe', 'grenzer', 'dreischlag', 'falkenauge', 'sternbrecher'], p = { alive: true, vel: { x: 0, z: 0 } };
  for (const w of WEAPON_IDS) for (const auf of [[], ...aufsaetzeFuer(w).filter(a => AUFSAETZE[a].platz === 'visier').map(a => [a])]) {
    const def = waffeMit(w, auf), v = new AimView(), n = w + ' ' + auf; ego.setWaffe(w, def); for (let i = 0; i < 60; i++) v.update(1 / 60, { ...p, ads: false }, def); assert.equal(fadenkreuzWeg(v, ego.optik), false, n + ': Hüfte');
    for (let i = 0; i < 30; i++) v.update(1 / 60, { ...p, ads: true }, def); assert.equal(fadenkreuzWeg(v, ego.optik), auf.length > 0 || OPTIK.includes(w), n + ': Zielen');
    for (let i = 0; i < 30; i++) v.update(1 / 60, { ...p, ads: false }, def); assert.equal(fadenkreuzWeg(v, ego.optik), false, n + ': wieder Hüfte'); } }
console.log('Waffenaufsätze: alles in Ordnung'); process.exit(0);
