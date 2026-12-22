// Beim Blättern durch die Spielarten muss selbst die Bot-Kollision unverändert bleiben.
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { setMap } from '../src/world/terrain.js';

const gebaut = [], spiel = new GameServer(null, { collisionFor(id) { gebaut.push(id); setMap(id); return null; } });
const beitreten = name => {
  const c = { post: [], send(s) { this.post.push(JSON.parse(s)); } };
  spiel.join(c, name); return c;
};
const host = beitreten('Host'), gast = beitreten('Gast');
const wahl = (spielart, map, wer = host) => spiel.handle(wer, { t: 'settings', spielart, map, vorschau: true });
const karten = c => c.post.filter(m => m.t === 'map').map(m => m.map);
wahl('dm', 'viertel'); wahl('royale', 'insel'); assert.equal(spiel.lobbyKarte, 'insel');
wahl('ctf', 'bank'); wahl('royale', 'mesa', gast);
spiel.handle(host, { t: 'settings', teamSize: 3 });
const spaet = beitreten('Spät');
assert.equal(spaet.post[0].map, 'insel', 'welcome beschreibt die aktive Welt');
for (const c of [host, gast, spaet]) {
  assert.equal(c.post.at(-1).map, 'bank'); assert.equal(c.post.at(-1).spielart, 'ctf');
  assert.deepEqual(karten(c), []);
}
assert.deepEqual(gebaut, []);
spiel.handle(gast, { t: 'uebungsplatz', map: 'mesa' });
spiel.handle(host, { t: 'uebungsplatz' });
assert.deepEqual(gebaut, ['bank'], 'nur die vom Host gewählte Karte, genau einmal');
wahl('royale', 'fjord'); wahl('dm', 'viertel'); wahl('royale', 'delta');
spiel.handle(host, { t: 'start' });
wahl('dm', 'bank'); // während des Baus gesperrt
assert.deepEqual(gebaut, ['bank', 'delta']);
assert.equal(spiel.spielart, 'royale');
spiel.fzWarten = null; // hier gibt es keine Fahrzeugkollision
for (const c of [host, gast, spaet]) {
  assert.deepEqual(karten(c), gebaut);
  spiel.pruefeStart(spiel.now()); assert.equal(spiel.phase, 'lobby');
  spiel.handle(c, { t: 'karteFertig', map: 'delta' });
}
spiel.pruefeStart(spiel.now()); assert.equal(spiel.phase, 'match');
assert.equal(spiel.gespielt, 'delta');
spiel.backToLobby();
wahl('dm', 'zufall');
spiel.handle(host, { t: 'start' });
assert.equal(gebaut.length, 3, 'bei Zufall nur das Los bauen');
assert.ok(spiel.istArena(spiel.map)); assert.equal(spiel.lobbyKarte, spiel.map);
console.log('OK · Moduswechsel ohne Zwischenbau, Übungsplatz, Start und Zufall');
