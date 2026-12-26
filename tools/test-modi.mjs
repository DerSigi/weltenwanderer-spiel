// Spielarten der kleinen Karte ohne Browser: jede Art läuft mit Bots bis zum Ende (Sprengsatz: test-bombe.mjs). Start: node tools/test-modi.mjs [Spielart] [karte|Kennung]
// Übungsbau auf einer Plattform hoch über der Insel: Mauern, ein Haus mit Tür, Treppe und Obergeschoss.
import './probe.mjs';
import assert from 'node:assert/strict';
import { BoxGeometry, PlaneGeometry, Mesh } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { Modus, MODI, LEITER, PRO_STUFE, RESPAWN_MS } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { Scene } from 'three';
import { buildWorld } from '../src/world/world.js';
import { extraMap, MAPS } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';

const Y = 300, teile = [], kasten = (x, y, z, b, h, t) => { const g = new BoxGeometry(b, h, t); g.translate(x, Y + y + h / 2, z); teile.push(g); };
kasten(0, -1, 0, 80, 1, 80);
for (const s of [-1, 1]) { kasten(s * 40, 0, 0, 1, 5, 80); kasten(0, 0, s * 40, 80, 5, 1); }
kasten(-7, 0, -5, 4, 3, .3); kasten(7, 0, -5, 16, 3, .3); kasten(0, 0, 7, 30, 3, .3); kasten(15, 0, 1, .3, 3, 12); // Haus: Türen links vorn und seitlich
kasten(4, 3, 1, 22, .3, 12);
for (let i = 0; i < 11; i++) kasten(-14.5 + i * .7, i * .3, 5.5, .7, .3, 2);                                       // Treppe ins Obergeschoss
for (const [x, z] of [[-20, 15], [20, -18], [-22, -20], [24, 20], [0, -22], [0, 22]]) kasten(x, 0, z, 6, 2.6, 1);
const spawns = { frei: [], 1: [], 2: [] };
for (let i = -30; i <= 30; i += 10) { spawns[1].push([i, Y, 36, 0]); spawns[2].push([i, Y, -36, Math.PI]); spawns.frei.push([i, Y, 36, 0], [i, Y, -36, 3], [36, Y, i, 1], [-36, Y, i, 5]); }
const arena = { grenze: 39, spawns, flaggen: { 1: [0, Y, 33], 2: [0, Y, -33] }, huegel: [[4, Y + 3.3, 1, 6], [-28, Y, 0, 6], [28, Y, 0, 6]], punkte: [[-28, Y, 0, 5], [4, Y, 1, 5], [28, Y, 0, 5]] };

// Mit „karte“ (Speicherviertel) oder der Kennung einer kleinen Karte laufen die Spielarten auf der echten Karte
const WORTE = process.argv.slice(2), KARTE = WORTE.includes('karte') ? 'viertel' : WORTE.find(w => MAPS.some(m => m.arena && m.id === w)); let welt = null, orte = arena;
if (KARTE) { const w = buildWorld(new Scene(), { collisionOnly: true, map: KARTE }); welt = new Collision(w.colliders, w.terrain, w.instanzen); orte = extraMap().arena; }
const uebung = new Collision(teile, new Mesh(new PlaneGeometry(1, 1)));

let now = 1e6; const zufall = Math.random; Math.random = makeRng(77);
function runde(id, bots) {
  const game = new GameServer(welt || uebung); game.now = () => now;
  const post = [], host = { send: s => post.push(JSON.parse(s)) }, mensch = game.join(host, 'Kai');
  game.handle(host, { t: 'settings', teamSize: 1, botCount: bots });
  game.spielart = id; game.phase = 'match'; game.lastBotTick = now; game.modus = new Modus(game, id, orte); game.modus.start();
  const tick = () => { now += 100; game.tick(); };
  return { game, post, host, mensch, tick };
}
try {
  const nur = WORTE.find(a => MODI.some(m => m.id === a));
  if (KARTE) { // Alle Startplätze und Ziele stehen frei und sind für Bots erreichbar
    const { game } = runde('dm', 0), n = arenaNetz(game, orte), t = performance.now(); n.bauen();
    for (const p of [...orte.spawns.frei, ...orte.spawns[1], ...orte.spawns[2], ...orte.huegel, ...orte.punkte, orte.flaggen[1], orte.flaggen[2]]) { const k = n.naechster(p, 3); assert(k >= 0 && Math.hypot(n.x[k] - p[0], n.z[k] - p[2]) < 1.2 && Math.abs(n.y[k] - p[1]) < 0.6, 'nicht erreichbar: ' + p); assert(n.weg(n.naechster(orte.flaggen[1]), k), 'kein Weg: ' + p); }
    console.log(`${KARTE}: ${n.anzahl} Punkte, ${(performance.now() - t).toFixed(0)} ms`);
  } else
  // Wegenetz: Treppe und Obergeschoss erreichbar
  { const { game } = runde('dm', 0), t = performance.now(), n = arenaNetz(game, arena), fertig = n.bauen(), ms = performance.now() - t, oben = n.y.filter(y => y > Y + 3).length;
    assert(oben > 200, 'Obergeschoss fehlt im Wegenetz: ' + oben); const w = n.weg(n.naechster([-30, Y, -30]), n.naechster([8, Y + 3.3, 2])); assert(w?.length > 20, 'kein Weg ins Obergeschoss');
    console.log(`Wegenetz: ${n.anzahl} Punkte, ${oben} oben, ${ms.toFixed(0)} ms`); }
  for (const m of MODI.filter(m => m.arena && !m.karte && m.id !== 'bombe' && !m.koop && !m.gross && (!nur || m.id === nur))) {
    const { game, post, mensch, tick } = runde(m.id, 11), t = performance.now(); let n = 0, langsam = 0;
    const alt = new Map(); let steht = 0, laeuft = 0;
    while (game.phase === 'match' && n < 8000) { const a = performance.now(); tick(); langsam = Math.max(langsam, performance.now() - a); n++;
      if (n > 60 && n % 10 === 0) for (const b of game.players.values()) if (b.bot && b.alive) { const k = b.state.p.join(); alt.get(b.id) === k ? steht++ : laeuft++; alt.set(b.id, k); } }
    const ende = post.find(x => x.t === 'end'), st = post.filter(x => x.t === 'stand').at(-1);
    if (process.env.LOG) { const z = {}; post.filter(x => x.t === 'flagge').forEach(x => z[x.was] = (z[x.was] || 0) + 1); console.log(z); }
    assert(ende, m.id + ' endet nicht'); assert.equal(game.players.size, 12);
    if (m.teams) { const l = [...game.players.values()]; assert.equal(l.filter(p => p.team === 1).length, 6); assert(st.p[1] + st.p[2] > 0, 'keine Punkte'); }
    else assert(st.l.some(z => z[1] > 0));
    const kills = post.filter(x => x.t === 'kill').length, wieder = post.filter(x => x.t === 'respawn').length;
    assert(kills > 5 && wieder > kills - 12); assert(!post.some(x => ['bleed', 'down', 'zone'].includes(x.t)), 'Battle-Royale-Nachricht im Modus');
    console.log(`${m.name.padEnd(18)} ${(n / 600).toFixed(1)} min, ${m.teams ? `${st.p[1]}:${st.p[2]}` : 'beste ' + Math.max(...st.l.map(z => z[1]))}, ${kills} Abschüsse, steht ${(100 * steht / (steht + laeuft)).toFixed(0)} %, ${((performance.now() - t) / n).toFixed(2)} ms/Takt, max ${langsam.toFixed(0)} ms`);
    assert.equal(!!ende.sieger, !!(m.teams && ende.team), 'Siegerehrung nur mit Siegerteam'); for (let i = 0; i < (ende.sieger ? 215 : 125); i++) tick(); assert.equal(game.phase, 'lobby'); assert.equal(game.players.size, 1); assert.equal(mensch.alive, true); assert.equal(game.modus, null);
  }
  if (!nur && !KARTE) {
    // Mensch: Startschutz, Tod, Wiedereinstieg, Gungame-Stufen
    const { game, post, host, mensch, tick } = runde('gungame', 1), bot = [...game.players.values()].find(p => p.bot); bot.ai.schussT = Infinity;
    const treffer = () => { game.handle(host, { t: 'state', s: { p: [30, Y, 30], po: 'idle' } }); bot.schutz = 0; game.handle(host, { t: 'hit', target: bot.id, dmg: 200, w: 'grenzer' }); };
    treffer(); assert(bot.alive, 'vor dem Start darf niemand sterben');
    for (let i = 0; i < 80; i++) tick();
    for (let i = 0; i < PRO_STUFE; i++) { treffer(); assert(!bot.alive); for (let k = 0; k <= RESPAWN_MS / 100; k++) { tick(); bot.ai.schussT = Infinity; } assert(bot.alive, 'kein Wiedereinstieg'); }
    assert.equal(mensch.stufe, 1); assert.equal(post.filter(x => x.t === 'stufe').at(-1).w, LEITER[1]);
    mensch.schutz = 0; bot.alive = true; game.damage(mensch, 500, bot, 'grenzer'); assert(!mensch.alive); assert.equal(game.items.size, 0);
    game.handle(host, { t: 'returnLobby' }); assert.equal(game.phase, 'lobby');
    // Flagge: holen, verlieren, retten, erobern
    const c = runde('ctf', 0), g2 = { send() {} }, geg = c.game.join(g2, 'Gast'), M = c.game.modus; for (let i = 0; i < 60; i++) c.tick();
    const [ich, er] = c.mensch.team === 1 ? [c.mensch, geg] : [geg, c.mensch], geh = (p, q) => { p.state = { p: q.slice(0, 3), po: 'idle' }; c.tick(); };
    er.alive = false; er.wieder = Infinity; assert.notEqual(ich.team, er.team);
    geh(ich, arena.flaggen[2]); assert.equal(M.flaggen[1].by, ich.id);
    ich.schutz = 0; ich.state.p = [5, Y + 2, 0].map((v, i) => i === 1 ? Y + 4 : v); c.game.damage(ich, 500, null, 'x'); assert.equal(M.flaggen[1].st, 'liegt');
    for (let i = 0; i < 205; i++) c.tick(); assert.equal(M.flaggen[1].st, 'heim');
    if (!ich.alive) M.einsteigen(ich); geh(ich, arena.flaggen[2]); geh(ich, arena.flaggen[1]); assert.equal(M.punkte[1], 1); assert.equal(M.flaggen[1].st, 'heim');
    // Lobby-Bildschirm und zurück
    ich.schutz = 0; er.aus = true; const ci = ich === c.mensch ? c.host : g2; c.game.damage(ich, 500, null, 'x'); c.game.handle(ci, { t: 'returnLobby' }); assert.equal(c.game.phase, 'lobby');
  }
  console.log('OK · Spielarten, Wegenetz, Wiedereinstieg, Gungame, Flaggen');
} finally { Math.random = zufall; }
