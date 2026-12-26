// Teamzuteilung im Battle Royale: Menschen aus einer Lobby spielen zusammen. Start mit node tools/test-teams.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Modus, modusById } from '../src/net/modi.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';

const world = buildWorld(new Scene(), { collisionOnly: true }), collision = new Collision(world.colliders, world.terrain);
/** Lobby mit n Menschen; der erste ist der Host. */
function lobby(n) {
  const g = new GameServer(collision), c = Array.from({ length: n }, () => ({ send() {} })), p = c.map((x, i) => g.join(x, 'M' + i));
  const start = (teamSize, botCount = 4) => { g.handle(c[0], { t: 'settings', teamSize, botCount }); g.handle(c[0], { t: 'start' }); assert.equal(g.phase, 'match'); return p.map(x => x.team); };
  return { g, c, p, start, waehle: (i, team) => g.handle(c[i], { t: 'team', team }) };
}
const pruefe = (name, fn) => { fn(); console.log('ok', name); };

pruefe('Duo nach Solo mit vielen Bots: zusammen statt in Team 21xx', () => {
  const l = lobby(1); l.start(1, 1000); l.g.backToLobby(); l.start(1, 1000); l.g.backToLobby();
  const c2 = { send() {} }, kollege = l.g.join(c2, 'Kollege'); assert(kollege.id > 2000);
  l.start(1); assert.equal(kollege.team, kollege.id); l.g.backToLobby();
  const [kai] = l.start(2); assert.equal(kollege.team, kai); assert.equal(kai, 1);
  assert([...l.g.players.values()].filter(p => p.bot).every(b => b.team !== kai), 'Bot im Team der Menschen');
  l.g.backToLobby(); l.start(2); assert.equal(kollege.team, l.p[0].team, 'auch in der nächsten Runde');
});
pruefe('Duo nach Team-Deathmatch und Deathmatch', () => {
  for (const art of ['tdm', 'dm']) {
    const l = lobby(2); l.p.forEach((p, i) => { p.team = art === 'tdm' ? i + 1 : p.id; }); l.g.backToLobby();
    assert.deepEqual(l.start(2), [1, 1]);
  }
});
pruefe('Mehr Menschen als Plätze: Teams füllen sich nacheinander', () => {
  assert.deepEqual(lobby(3).start(2), [1, 1, 2]); assert.deepEqual(lobby(5).start(2), [1, 1, 2, 2, 3]);
  assert.deepEqual(lobby(4).start(3), [1, 1, 1, 2]); assert.deepEqual(lobby(4).start(4), [1, 1, 1, 1]);
});
pruefe('Eigene Wahl in der Lobby gilt, der Rest kommt dazu', () => {
  let l = lobby(2); l.waehle(0, 2); assert.deepEqual(l.start(2), [2, 2]);
  l = lobby(2); l.waehle(0, 1); l.waehle(1, 2); assert.deepEqual(l.start(2), [1, 2]); l.g.backToLobby(); assert.deepEqual(l.start(2), [1, 2]);
  l = lobby(4); l.waehle(0, 1); l.waehle(3, 1); assert.deepEqual(l.start(2), [1, 2, 2, 1]);
  l = lobby(3); l.g.handle(l.c[0], { t: 'settings', teamSize: 3 }); [0, 1, 2].forEach(i => l.waehle(i, 1)); assert.deepEqual(l.start(2), [1, 1, 2]);
});
pruefe('Solo bleibt jeder gegen jeden', () => { const l = lobby(3); assert.equal(new Set(l.start(1)).size, 3); });
pruefe('Spielarten mit zwei Teams: Menschen auf einer Seite, Bots gleichen aus', () => {
  const runde = (n, bots, wahl = {}, spaeter = 0) => {
    const l = lobby(n), g = l.g; g.botCount = bots; g.players.forEach(p => { p.team = p.id * 100; }); for (const i in wahl) l.waehle(+i, wahl[i]);
    const m = Object.assign(Object.create(Modus.prototype), { game: g, teams: 2, def: modusById('tdm') }); l.p.forEach(p => m.aufnehmen(p));
    const b = Array.from({ length: bots }, (_, i) => { const x = { id: 9000 + i, bot: true }; g.players.set(x.id, x); m.aufnehmen(x); return x; });
    for (let i = 0; i < spaeter; i++) { const p = g.join({ send() {} }, 'S' + i); m.aufnehmen(p); l.p.push(p); }
    return { menschen: l.p.map(p => p.team), seiten: [m.zahl(1), m.zahl(2)] };
  };
  let r = runde(3, 7); assert.deepEqual(r.menschen, [1, 1, 1]); assert.deepEqual(r.seiten, [5, 5]);
  assert.deepEqual(runde(3, 8, { 1: 2 }).menschen, [2, 2, 2], 'der Rest folgt der Wahl');
  assert.deepEqual(runde(3, 8, { 0: 1, 1: 2 }).menschen, [1, 2, 1]);
  assert.deepEqual(runde(2, 8, {}, 1).menschen, [1, 1, 1], 'Spätbeitritt');
  assert.deepEqual(runde(4, 0).seiten, [2, 2], 'ohne Bots gegeneinander');
});
pruefe('Wechsel der Spielart löscht die Teamwahl', () => {
  const l = lobby(2); l.g.setMap = () => {}; l.waehle(0, 1); l.waehle(1, 2); l.g.setSpielart('tdm'); l.g.setSpielart('royale'); assert.deepEqual(l.start(2), [1, 1]);
});
