// Bots während der Runde hinzufügen und kicken (src/net/botsVerwalten.js), ohne Browser. Start: node tools/test-bots-verwalten.mjs
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { RESPAWN_MS } from '../src/net/modi.js';
import { EHRUNG_MS, TABELLE_MS } from '../src/net/siegerehrung.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { extraMap } from '../src/world/terrain.js';

const w = buildWorld(new Scene(), { collisionOnly: true, map: 'viertel' }), welt = new Collision(w.colliders, w.terrain, w.instanzen);
let now = 1e6;
function runde(art, bots) {
  const g = new GameServer(welt); g.now = () => now; const post = [], host = { send: s => post.push(JSON.parse(s)) }, gast = { send() {} };
  const ich = g.join(host, 'Host'), er = g.join(gast, 'Gast');
  g.handle(host, { t: 'settings', map: 'viertel', spielart: art, botCount: bots }); for (const c of [host, gast]) g.handle(c, { t: 'karteFertig', map: g.map }); g.handle(host, { t: 'start' }); assert.equal(g.phase, 'match');
  return { g, post, host, gast, ich, er, bots: () => [...g.players.values()].filter(p => p.bot), tick: (n = 1) => { while (n--) { now += 100; g.tick(); } } };
}
{ // Deathmatch: mit null Bots beginnen, zwei dazu, sie laufen, einen kicken
  const { g, post, host, gast, bots, tick } = runde('dm', 0), netz = arenaNetz(g, extraMap().arena); assert(!netz.fertig); const vorher = netz.i; tick(60);
  assert(netz.fertig || netz.i > vorher, 'Wegenetz entsteht schon ohne Bots'); netz.bauen(); // Rest sofort: gebaut wird nach echter Zeit, auf einem vollen Rechner dauert das länger als der Test
  g.handle(gast, { t: 'bot', was: 'dazu' }); assert.equal(bots().length, 0, 'Gäste dürfen nicht');
  g.handle(host, { t: 'bot', was: 'dazu' }); g.handle(host, { t: 'bot', was: 'dazu' }); assert.equal(bots().length, 2);
  const [a, b] = bots(); assert(a.alive && a.inMatch && a.state.p && a.team !== b.team); assert.notEqual(a.name, b.name);
  assert.equal(post.filter(m => m.t === 'join' && m.bot).length, 2); assert.equal(post.filter(m => m.t === 'respawn' && m.id === a.id).length, 1);
  const von = a.state.p.slice(); tick(150); assert(a.tode || Math.hypot(a.state.p[0] - von[0], a.state.p[2] - von[2]) > 2, 'neuer Bot läuft nicht los');
  assert(post.filter(m => m.t === 'stand').at(-1).l.some(z => z[0] === b.id), 'neuer Bot fehlt in der Tabelle');
  g.handle(gast, { t: 'bot', was: 'weg', id: a.id }); g.handle(host, { t: 'bot', was: 'weg', id: g.host }); assert.equal(g.players.size, 4, 'Menschen lassen sich so nicht kicken');
  b.ai.sicht = { o: a, d: 5 }; b.ai.zielId = a.id; b.vonId = a.id; // hatte ihn gerade im Visier
  g.handle(host, { t: 'bot', was: 'weg', id: a.id }); assert.deepEqual(bots(), [b]); assert(post.some(m => m.t === 'leave' && m.id === a.id)); tick(100);
  assert(!post.filter(m => m.t === 'stand').at(-1).l.some(z => z[0] === a.id));
  g.handle(host, { t: 'bot', was: 'dazu' }); assert.equal(new Set(bots().map(x => x.name)).size, 2, 'Name doppelt'); assert.equal(g.botCount, 0, 'Lobby-Zahl bleibt');
  g.handle(host, { t: 'bot', was: 'alle' }); assert.equal(bots().length, 0); tick(20); assert.equal(g.phase, 'match', 'Runde läuft ohne Bots weiter');
}
{ // Teams und Flagge
  const { g, post, host, bots, tick } = runde('ctf', 4), M = g.modus; tick(60);
  const vor = M.zahl(2); for (let i = 0; i < 3; i++) g.handle(host, { t: 'bot', was: 'dazu', team: 2 }); assert.equal(M.zahl(2), vor + 3, 'gewähltes Team');
  const dieb = bots().find(b => b.team === 2); if (!dieb.alive) M.einsteigen(dieb); M.flagge(M.flaggen[0], 'weg', 'genommen', dieb);
  g.handle(host, { t: 'bot', was: 'weg', id: dieb.id }); assert.equal(M.flaggen[0].st, 'liegt', 'Flagge fällt'); assert.equal(post.filter(m => m.t === 'flagge').at(-1).was, 'verloren'); tick(50);
}
{ // Toter Bot gekickt: steigt nicht wieder ein. Rundenende räumt alle weg
  const { g, post, host, ich, bots, tick } = runde('tdm', 6); tick(90); const t = bots().find(b => b.team !== ich.team); t.schutz = 0; if (t.alive) g.damage(t, 500, ich, 'grenzer');
  g.handle(host, { t: 'bot', was: 'weg', id: t.id }); const n = post.length; tick(RESPAWN_MS / 100 + 20); assert(!post.slice(n).some(m => m.id === t.id || m.victim === t.id));
  g.modus.ende(1); g.handle(host, { t: 'bot', was: 'dazu' }); assert.equal(bots().length, 5, 'nach dem Ende nicht mehr'); tick(Math.ceil((EHRUNG_MS + TABELLE_MS) / 100) + 5); assert.equal(g.phase, 'lobby'); assert.equal(bots().length, 0);
  g.handle(host, { t: 'bot', was: 'dazu' }); assert.equal(bots().length, 0, 'nicht in der Lobby');
}
{ // Sprengsatz: feste Plätze
  const { g, host, bots } = runde('bombe', 0), n = bots().length; g.handle(host, { t: 'bot', was: 'dazu' }); g.handle(host, { t: 'bot', was: 'alle' }); assert.equal(bots().length, n); assert.equal(n, 8);
}
console.log('OK · Bots während der Runde hinzufügen und kicken');
