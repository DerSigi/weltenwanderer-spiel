// Spielerprofile nach Benutzername (Skins, Freischaltungen, Fortschritt). Start: node tools/test-profile.mjs
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { createProfilStore, profilKey, mergeProfil } from '../src/net/profile.js';

let gespeichert = null;
const store = () => createProfilStore({ load: () => gespeichert, write: (o) => { gespeichert = JSON.parse(JSON.stringify(o)); }, delay: 0 });
const conn = (name) => ({ name, inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } });
const welcome = (cn) => cn.inbox.find(m => m.t === 'welcome');
const warte = () => new Promise(r => setTimeout(r, 5));

assert.equal(profilKey('  Kai '), 'kai'); assert.equal(profilKey('KAI'), 'kai');
assert.equal(profilKey(''), null); assert.equal(profilKey('Spieler'), null); assert.equal(profilKey('Spieler 3'), null);
assert.equal(profilKey('Ein sehr langer Name mit Rest'), 'ein sehr langer');

// 1) Kai spielt am ersten Rechner, schaltet frei und wählt einen Skin
let game = new GameServer(null, { profiles: store() });
const a = conn('Kai');
game.join(a, 'Kai', 'wanderer', 'standard', { d: { ep: 500, matches: 3 }, skin: 'wanderer', glider: 'standard', ts: 0 });
assert.equal(welcome(a).profil.d.ep, 500);
game.handle(a, { t: 'look', skin: 'nebelfuchs', glider: 'melonensegel' });
game.handle(a, { t: 'profil', profil: { d: { ep: 900, matches: 4, kills: 7 }, skin: 'nebelfuchs', glider: 'melonensegel', ts: Date.now() - 60000 } });
// Werte können nicht sinken, Unsinn wird verworfen
game.handle(a, { t: 'profil', profil: { d: { ep: 10, matches: -5, kills: 'x' }, skin: 'gibtsnicht', ts: 5 } });
await warte();
assert.deepEqual(gespeichert.kai.d, { sekunden: 0, matches: 4, kills: 7, siege: 0, ep: 900 });
assert.equal(gespeichert.kai.skin, 'nebelfuchs');

// 2) Server neu gestartet, Kai kommt von einem neuen Gerät (ohne eigenen Stand): bekommt Skin und Fortschritt zurück
game = new GameServer(null, { profiles: store() });
const b = conn('kai');
game.join(b, 'kai', 'wanderer', 'standard', { d: {}, ts: 0 });
const w = welcome(b);
assert.equal(w.skin, 'nebelfuchs'); assert.equal(w.glider, 'melonensegel');
assert.equal(w.profil.d.ep, 900);
assert.equal(b.player.skin, 'nebelfuchs');
// andere sehen den gespeicherten Skin
const c = conn('Lea'); game.join(c, 'Lea', 'pilzpilot', 'standard', { d: { ep: 50 }, skin: 'pilzpilot', ts: 1 });
assert.equal(welcome(c).players.find(p => p.name === 'kai').skin, 'nebelfuchs');

// 3) Neuere Wahl auf dem Gerät gewinnt
const d = conn('Kai'); game.join(d, 'Kai', 'pilzpilot', 'standard', { d: {}, skin: 'pilzpilot', ts: Date.now() });
assert.equal(welcome(d).skin, 'pilzpilot');

// 4) Ohne Namen kein gemeinsames Profil; ohne Speicher (Solo) kein Profil im welcome
const e = conn('?'); game.join(e, '', 'wanderer', 'standard', { d: { ep: 1 } });
assert.equal(welcome(e).profil, undefined);
const solo = new GameServer(); const f = conn('Kai'); solo.join(f, 'Kai', 'wanderer', 'standard', {});
assert.equal(welcome(f).profil, undefined);
await warte();
assert.deepEqual(Object.keys(gespeichert).sort(), ['kai', 'lea']);

assert.deepEqual(mergeProfil({ d: { ep: 5 }, skin: 'pilzpilot', ts: 3 }, { d: { ep: 2, kills: 1 }, skin: 'nebelfuchs', ts: 2 }),
  { d: { sekunden: 0, matches: 0, kills: 1, siege: 0, ep: 5 }, skin: 'pilzpilot', glider: 'standard', ts: 3 });
console.log('test-profile ok');
