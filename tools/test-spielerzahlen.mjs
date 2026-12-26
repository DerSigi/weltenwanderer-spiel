// Feste Zahl der Teilnehmer (teilnehmer() in src/net/modi.js): Battle Royale 100, Spielarten 5 gegen 5 oder 10 Einzelne, Zombies 4, Surf nur Menschen.
// Bots füllen auf, machen Platz und rücken nach, niemand kann ihre Zahl ändern. Ohne Browser. Start: node tools/test-spielerzahlen.mjs
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { MODI, RESPAWN_MS } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { extraMap } from '../src/world/terrain.js';

delete process.env.WW_PROBE; // hier gilt, was im Spiel gilt
let now = 1e6, w = buildWorld(new Scene(), { collisionOnly: true }), welt = new Collision(w.colliders, w.terrain, w.instanzen);
const bots = g => [...g.players.values()].filter(p => p.bot && !p.zombie), im = (g, team) => [...g.players.values()].filter(p => p.team === team && !p.zombie).length;
function lobby(n, karte) {
  const g = new GameServer(welt), post = []; g.now = () => now; g.map = karte;
  const c = Array.from({ length: n }, (_, i) => ({ send: i ? () => {} : s => post.push(JSON.parse(s)) })), p = c.map((x, i) => g.join(x, 'M' + i));
  return { g, c, p, post, los(art, karten) { g.handle(c[0], { t: 'settings', spielart: art, ...karten }); for (const x of c) g.handle(x, { t: 'karteFertig', map: g.map }); g.handle(c[0], { t: 'start' }); assert.equal(g.phase, 'match', art); }, tick: (k = 1) => { while (k--) { now += 100; g.tick(); } } };
}

for (const [n, teamSize] of [[1, 1], [2, 2], [3, 3], [5, 4]]) { // Battle Royale
  const { g, c, los } = lobby(n, 'insel'); g.handle(c[0], { t: 'settings', teamSize, botCount: 3 }); assert.equal(g.botCount, 100 - n, 'einstellen geht nicht'); los('royale');
  assert.equal(g.players.size, 100); assert.equal(bots(g).length, 100 - n); const teams = new Map(); for (const p of g.players.values()) teams.set(p.team, (teams.get(p.team) || 0) + 1);
  assert(Math.max(...teams.values()) <= teamSize, 'Team zu groß'); assert([...teams.values()].filter(k => k < teamSize).length <= 1, 'höchstens ein Team ist nicht voll'); assert.equal(teams.size, Math.ceil(100 / teamSize));
  g.handle(c[0], { t: 'spawnLoot', x: 0, z: 0 }); assert.equal(g.items.size, 0, 'keine Übungsbeute in der Runde');
}
console.log('ok Battle Royale: immer 100, Teams voll');

w = buildWorld(new Scene(), { collisionOnly: true, map: 'viertel' }); welt = new Collision(w.colliders, w.terrain, w.instanzen);
for (const m of MODI.filter(m => m.arena && !m.gross && !m.karte)) for (const n of [1, 3, 10, 12]) {
  const { g, los } = lobby(n, 'viertel'); los(m.id); const soll = m.koop ? Math.max(4, n) : Math.max(10, n), da = [...g.players.values()].filter(p => !p.zombie).length;
  assert.equal(da, soll, `${m.id} mit ${n}`); if (m.teams && !m.koop) assert.deepEqual([im(g, 1), im(g, 2)], [soll / 2, soll / 2], `${m.id} mit ${n}`);
}
console.log('ok Spielarten: 5 gegen 5 oder 10 Einzelne, bei zwölf Menschen 6 gegen 6 ohne Bots');

{ // Teamwahl: höchstens fünf je Seite, bei mehr als zehn Menschen die Hälfte
  const { g, c, p, los } = lobby(7, 'viertel'); g.handle(c[0], { t: 'settings', spielart: 'tdm' }); for (const x of c) g.handle(x, { t: 'team', team: 2 }); assert.equal(p.filter(x => x.team === 2).length, 5); los('tdm');
  assert.equal(p.filter(x => x.team === 2).length, 5); assert.deepEqual([im(g, 1), im(g, 2)], [5, 5]);
  const v = lobby(11, 'viertel'); v.los('ctf'); assert.deepEqual([im(v.g, 1), im(v.g, 2)].sort(), [5, 6]); assert.equal(bots(v.g).length, 0);
}
{ // Spätbeitritt, Verlassen, Lobby-Bildschirm und zurück
  const { g, c, p, post, los, tick } = lobby(1, 'viertel'); los('ctf'); arenaNetz(g, extraMap().arena).bauen(); tick(80); const M = g.modus;
  const schwach = bots(g).filter(b => b.team === p[0].team); schwach.forEach((b, i) => { b.punkte = 5 + i; }); const dieb = schwach[0]; dieb.punkte = 0; schwach.forEach(b => { if (!b.alive) M.einsteigen(b); }); M.flagge(M.flaggen.find(f => f.team !== dieb.team), 'weg', 'genommen', dieb);
  for (const b of bots(g)) if (b.team !== dieb.team) b.ai.sicht = { o: dieb, d: 5 }; // hatten ihn gerade im Visier
  const gast = { send() {} }, er = g.join(gast, 'Spät'); assert.equal(er.team, p[0].team, 'Freunde spielen zusammen'); assert(er.alive); assert(!g.players.has(dieb.id), 'der schwächste Bot geht'); assert.deepEqual([im(g, 1), im(g, 2)], [5, 5]);
  assert.equal(M.flaggen.find(f => f.team !== dieb.team).st, 'liegt', 'seine Flagge fällt'); assert(post.some(m => m.t === 'leave' && m.id === dieb.id));
  const n = post.length; tick(RESPAWN_MS / 100 + 40); assert(!post.slice(n).some(m => m.t === 'respawn' && m.id === dieb.id), 'er steigt nicht wieder ein');
  g.handle(gast, { t: 'returnLobby', aufgeben: 1 }); assert(er.aus); assert.equal(bots(g).length, 9, 'ein Bot springt ein'); const neu = bots(g).at(-1); assert(neu.alive && neu.team === er.team); assert.equal(new Set(bots(g).map(b => b.name)).size, 9, 'Namen eindeutig');
  const von = neu.state.p.slice(); tick(150); assert(neu.tode || Math.hypot(neu.state.p[0] - von[0], neu.state.p[2] - von[2]) > 2, 'er läuft los');
  g.handle(gast, { t: 'wieder' }); assert.equal(bots(g).length, 8); tick(120); assert(er.alive || er.tode > 1); g.leave(gast); assert.equal(bots(g).length, 9); assert.deepEqual([im(g, 1), im(g, 2)], [5, 5]);
  for (const was of ['dazu', 'alle']) g.handle(c[0], { t: 'bot', was }); assert.equal(bots(g).length, 9, 'von Hand geht nichts mehr');
  M.ende(1); g.join({ send() {} }, 'Zu spät'); g.leave({}); assert.equal(bots(g).length, 9, 'nach dem Ende rückt niemand nach');
}
{ // Jeder gegen jeden und Sprengsatz
  const { g, los } = lobby(2, 'viertel'); los('dm'); const gast = { send() {} }; g.join(gast, 'Spät'); assert.equal(g.players.size, 10); assert.equal(bots(g).length, 7); g.leave(gast); assert.equal(bots(g).length, 8);
  const b = lobby(2, 'viertel'); b.los('bombe'); assert.equal(bots(b.g).length, 8); b.g.leave(b.c[1]); assert.equal(bots(b.g).length, 8, 'ein Leben je Runde: Ersatz kommt erst zur nächsten'); b.g.modus.neueRunde(); assert.equal(bots(b.g).length, 9);
}
console.log('OK · feste Spielerzahlen'); process.exit(0);
