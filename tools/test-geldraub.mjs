// Regeln und kompletter Bot-Lauf in der Notenbank. Start mit node tools/test-geldraub.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { modusById } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { kartenFuer } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';
import { raubZiele } from '../src/game/geldraubClient.js';

assert.deepEqual(kartenFuer(modusById('geldraub')).map(k => k.id), ['bank']);
const w = buildWorld(new Scene(), { collisionOnly: true, map: 'bank' });
const col = new Collision(w.colliders, w.terrain, w.instanzen);
let now = 1e6;
function runde(bot = false) {
  const game = new GameServer(col), post = [];
  game.now = () => now;
  const host = { send: s => post.push(JSON.parse(s)) }, a = game.join(host, 'Rot');
  game.handle(host, { t: 'settings', spielart: 'geldraub', botCount: +bot, map: 'viertel' });
  assert.equal(game.map, 'bank');
  game.handle(host, { t: 'team', team: bot ? 2 : 1 });
  const b = bot ? null : game.join({ send() {} }, 'Blau');
  game.handle(host, { t: 'karteFertig', map: game.map }); game.handle(host, { t: 'start' });
  const m = game.modus, r = m.raub, tick = (ms = 100) => { now += ms; game.tick(); };
  assert.deepEqual(post.find(e => e.phase === 'arena').modus.raub, r);
  return { game, post, m, r, a, b, tick };
}
const stelle = (p, q) => { p.state.p = q.slice(0, 3); };
{
  const { game, post, m, r, a, b, tick } = runde();
  assert.equal(a.team, 1); assert.equal(b.team, 2);
  stelle(a, r.tresor); tick(); assert.equal(r.bis, 0, 'Vorlauf');
  a.state.p[1] += 4; tick(6000); assert.equal(r.bis, 0, 'falsche Etage');
  stelle(a, r.tresor);
  const ray = col.raycast;
  try { col.raycast = () => ({}); tick(); assert.equal(r.bis, 0, 'durch Wand'); } finally { col.raycast = ray; }
  tick(); assert.equal(r.bis, now + 5000);
  stelle(b, r.tresor); tick(4900); assert(r.streit); assert.equal(r.bis, 0);
  stelle(b, r.wagen); tick(); tick(4999); assert(!r.offen); tick(1);
  assert(r.offen); assert.equal(r.saecke.filter(s => s.by === a.id).length, 1);
  assert.deepEqual(raubZiele(r, a, new Map()).map(z => z.p), [r.wagen]);
  assert(!m.traegt(b)); tick(); assert.equal(r.saecke[1].st, 'tresor');
  const gast = [], c = game.join({ send: s => gast.push(JSON.parse(s)) }, 'Gelb');
  assert.deepEqual(gast[0].modus.raub, r, 'Stand beim Spätbeitritt');
  stelle(c, r.tresor); tick(); assert(m.traegt(c));
  game.leave(c.conn); assert.equal(r.saecke[1].st, 'liegt');
  stelle(b, r.tresor); tick(); assert.equal(r.saecke[1].st, 'tresor'); assert.equal(b.punkte, 1);
  stelle(a, r.wagen); tick(); tick(); assert.equal(m.punkte[1], 1); assert.equal(game.phase, 'match');
  stelle(a, r.tresor); tick(); assert(m.traegt(a));
  stelle(b, r.wagen); m.tod(a, b); assert.equal(r.saecke[1].st, 'liegt');
  tick(19999); assert.equal(r.saecke[1].st, 'liegt'); tick(1); assert.equal(r.saecke[1].st, 'tresor');
  stelle(a, r.tresor); tick(); stelle(a, r.wagen); tick(m.bis - now);
  assert.equal(post.find(e => e.t === 'end').team, 2, 'Wache gewinnt auch bei einem verladenen Sack und Abgabe genau zum Ablauf');
  assert.equal(m.punkte[1], 1);
  tick(22000); assert.equal(game.phase, 'lobby'); assert.equal(game.modus, null);
}
{
  // Ein Bot muss ohne menschliche Hilfe durch die Bank, den Tresor öffnen und beide Säcke abliefern.
  Math.random = makeRng(77);
  const { game, post, m, r, tick } = runde(true);
  const netz = arenaNetz(game, m.arena); netz.bauen();
  for (const q of [r.tresor, r.wagen, ...m.arena.spawns[2]]) {
    const k = netz.naechster(q, 2); assert(k >= 0 && Math.abs(netz.y[k] - q[1]) < 0.3);
    assert(netz.weg(k, netz.naechster(r.tresor)), 'Kein Weg zum Tresor von ' + q);
  }
  while (game.phase === 'match' && now < m.bis) tick();
  assert.equal(post.find(e => e.t === 'end').team, 1);
  assert.equal(post.filter(e => e.was === 'geladen').length, 2);
  assert.equal(m.punkte[1], 2); assert(r.saecke.every(s => s.st === 'wagen'));
}
console.log('Geldraub OK: Kartenwahl, Tresor, Tragen, Verlust, Rückgabe, Spätbeitritt, Bot-Wege, beide Siege und Lobby');
