// Rundenstart zu mehreren: Die Runde beginnt erst, wenn alle Menschen geladen haben, aber niemand wartet endlos.
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { setMap } from '../src/world/terrain.js';
import { aufzaehlen } from '../src/ui/startWarten.js';

let uhr = 1e6;
function lobby(...namen) {
  const spiel = new GameServer(null, { collisionFor(id) { setMap(id); return null; } }); spiel.now = () => uhr;
  const rein = (name) => { const c = { post: [], send(s) { this.post.push(JSON.parse(s)); } }; spiel.join(c, name); return c; };
  return { spiel, rein, leute: namen.map(rein) };
}
const sag = (spiel, c, t, mehr) => spiel.handle(c, { t, ...mehr }), warten = c => c.post.filter(m => m.t === 'warten');
const takt = (spiel, ms = 100) => { uhr += ms; spiel.fzWarten = null; spiel.tick(); }; // hier gibt es keine Fahrzeugkollision

{ // Neue Karte: alle laden, der Letzte gibt den Start frei
  const { spiel, leute: [a, b, c] } = lobby('Kai', 'Ben', 'Mia'), ids = [a, b, c].map(x => x.player.id);
  sag(spiel, a, 'settings', { map: 'mesa', vorschau: true }); sag(spiel, a, 'start'); takt(spiel); assert.equal(spiel.phase, 'lobby');
  assert.deepEqual([warten(b).at(-1).laden, warten(b).at(-1).von], [ids, 3]);
  sag(spiel, a, 'karteFertig', { map: 'mesa' }); takt(spiel); takt(spiel); assert.deepEqual(warten(a).at(-1).laden, ids.slice(1)); assert.equal(warten(a).length, 2, 'nur Änderungen melden');
  sag(spiel, b, 'karteFertig', { map: 'insel' }); takt(spiel); assert.deepEqual(warten(a).at(-1).laden, ids.slice(1), 'andere Karte zählt nicht');
  sag(spiel, b, 'karteFertig', { map: 'mesa' }); takt(spiel, 25000); assert.equal(spiel.phase, 'lobby', 'auch nach 25 s nicht ohne Mia');
  sag(spiel, c, 'karteFertig', { map: 'mesa' }); takt(spiel); assert.equal(spiel.phase, 'match'); assert.equal(warten(a).at(-1).laden, undefined, 'Anzeige weg');
}
{ // Gleiche Karte: Wer gerade erst dazukommt, wird abgewartet; sind alle da, geht es sofort los
  const { spiel, rein, leute: [a] } = lobby('Kai'), b = rein('Ben'); sag(spiel, b, 'laedt', { map: 'insel' });
  sag(spiel, a, 'start'); takt(spiel); assert.equal(spiel.phase, 'lobby');
  const c = rein('Mia'); sag(spiel, c, 'laedt', { map: 'insel' }); takt(spiel); assert.deepEqual(warten(c).at(-1).laden, [b, c].map(x => x.player.id), 'Mia erfährt vom Warten');
  sag(spiel, b, 'karteFertig', { map: 'insel' }); takt(spiel); assert.equal(spiel.phase, 'lobby');
  spiel.leave(c); takt(spiel); assert.equal(spiel.phase, 'match', 'wer geht, hält niemanden auf');
  spiel.backToLobby(); sag(spiel, a, 'start'); assert.equal(spiel.phase, 'match', 'alle bereit: sofort');
}
{ // Jemand hängt: Anführer darf nach 10 s ohne ihn starten, sonst geht es nach 90 s von selbst los
  const { spiel, leute: [a, b] } = lobby('Kai', 'Ben'), los = () => { sag(spiel, b, 'laedt', { map: 'insel' }); sag(spiel, a, 'start'); takt(spiel); assert.equal(spiel.phase, 'lobby'); };
  los(); sag(spiel, a, 'start', { ohne: 1 }); takt(spiel); assert.equal(spiel.phase, 'lobby', 'zu früh');
  takt(spiel, 10000); sag(spiel, a, 'start'); takt(spiel); assert.equal(spiel.phase, 'lobby', 'nur mit Absicht');
  sag(spiel, b, 'start', { ohne: 1 }); takt(spiel); assert.equal(spiel.phase, 'lobby', 'nur der Anführer');
  sag(spiel, a, 'start', { ohne: 1 }); takt(spiel); assert.equal(spiel.phase, 'match');
  spiel.backToLobby(); los(); takt(spiel, 85000); assert.equal(spiel.phase, 'lobby'); takt(spiel, 6000); assert.equal(spiel.phase, 'match', 'nie endlos');
  spiel.backToLobby(); los(); spiel.leave(a); sag(spiel, b, 'karteFertig', { map: 'insel' }); takt(spiel); assert.equal(spiel.phase, 'match', 'Anführer weg: es geht trotzdem los');
}
{ // Allein bleibt alles wie vorher
  const { spiel, leute: [a] } = lobby('Kai'); sag(spiel, a, 'laedt', { map: 'insel' }); sag(spiel, a, 'start'); assert.equal(spiel.phase, 'match'); assert.equal(warten(a).length, 0);
}
{ // Kommt ein Update dazwischen, verschwindet die Anzeige und alle erfahren den Grund
  const { spiel, leute: [a, b] } = lobby('Kai', 'Ben'); sag(spiel, b, 'laedt', { map: 'insel' }); sag(spiel, a, 'start'); spiel.startSperre = true; sag(spiel, b, 'karteFertig', { map: 'insel' }); takt(spiel);
  assert.equal(spiel.phase, 'lobby'); assert.equal(warten(b).at(-1).laden, undefined); assert.match(b.post.at(-1).text, /Update/);
}
assert.deepEqual([['Ben'], ['Ben', 'Mia'], ['A', 'B', 'C'], ['A', 'B', 'C', 'D']].map(aufzaehlen), ['Ben', 'Ben und Mia', 'A, B und C', 'A, B und 2 weitere']);
console.log('OK · Rundenstart wartet auf alle Mitspieler');
