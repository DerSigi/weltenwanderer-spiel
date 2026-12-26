// Zombie-Modus ohne Browser: Wellen, Einkauf, Niederschlagen, Aufhelfen, Wiederkehr, Beitritt, Spielende.
// Start: node tools/test-zombies.mjs [Karte] (viertel, weisseshaus, bank, alcatraz, louvre) · Verlauf je Welle: LOG=1, Zufall: SEED=…, Runden bis Welle BIS=26 (sonst 5)
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { extraMap, MAPS } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';
import { WEAPONS } from '../src/game/weapons.js';
import { neuerModus } from '../src/net/bombe.js';
import { sichtbar } from '../src/net/zombieHirn.js';
import { ARTEN, welle, wellenGroesse, KOLOSS_ALLE, SIEG_WELLE, HOECHSTENS } from '../src/net/zombieArten.js';

const KARTE = process.argv.slice(2).find(w => MAPS.some(m => m.arena && m.id === w)) || 'viertel', zufall = Math.random, BIS = +process.env.BIS || 5;
const w = buildWorld(new Scene(), { collisionOnly: true, map: KARTE }), col = new Collision(w.colliders, w.terrain, w.instanzen), arena = extraMap().arena;
let now = 1e6, hiebe = 0; const uhr = performance.now.bind(performance); performance.now = () => now; // Rechenscheiben hängen sonst von der Auslastung ab, so läuft jeder Zufall gleich
 Math.random = makeRng(+process.env.SEED || 5);

function runde({ menschen = 1, bots = 0 } = {}) {
  const game = new GameServer(col); game.now = () => now; game.map = KARTE; game.collisionFor = () => col;
  const leute = []; const dazu = (name) => { const post = [], conn = { send: s => post.push(JSON.parse(s)) }, p = game.join(conn, name); const m = { p, conn, post, sende: (x) => game.handle(conn, x), letzte: (t) => post.filter(x => x.t === t).at(-1) }; leute.push(m); return m; };
  for (let i = 0; i < menschen; i++) dazu('Mensch' + i);
  game.botCount = bots; game.spielart = 'zombies'; game.phase = 'match'; game.lastBotTick = now; game.modus = neuerModus(game, 'zombies', arena); game.modus.start();
  const tick = (n = 1) => { for (; n > 0; n--) { now += 100; for (const m of leute) spiele(game, m); const a = uhr(); game.tick(); game.lang = Math.max(game.lang || 0, uhr() - a); game.summe = (game.summe || 0) + uhr() - a; game.takte = (game.takte || 0) + 1; } };
  return { game, M: game.modus, leute, dazu, tick };
}
/** Einfacher Mitspieler: schießt auf den nächsten sichtbaren Zombie und weicht zurück, kauft dazwischen ein. m.kann = Treffer je Schuss (0 = steht nur da). */
function spiele(game, m) {
  const M = game.modus, { p } = m; if (!M || !p.alive || p.down || !p.state?.p || !m.kann) return;
  if (M.phase === 'pause') { if (m.shop !== M.nr && M.nr) { m.shop = M.nr; for (const k of ['hornisse', 'grenzer', 'wespe', 'flintbuechse', 'panzerung', 'platten', 'weste']) m.sende({ t: 'kauf', k }); m.sende({ t: 'weiter' }); } return; }
  const da = M.zombies.filter(z => z.alive).map(z => ({ z, d: Math.hypot(...z.state.p.map((v, i) => v - p.state.p[i])) })).sort((a, b) => a.d - b.d), ziel = da.slice(0, 6).find(e => e.d < 45 && sichtbar(game, p.state.p, e.z.state.p));
  if (da[0]?.d < 6 && M.netz.fertig) { // rückwärts ausweichen
    const N = M.netz; let k = N.naechster(p.state.p, 3); for (let i = 0; i < 1 && k >= 0; i++) { const b = N.kanten[k].map(n => ({ n, d: Math.min(...da.slice(0, 8).map(e => Math.hypot(N.x[n] - e.z.state.p[0], N.z[n] - e.z.state.p[2]))) + Math.random() * 0.3 })).sort((x, y) => y.d - x.d)[0]; if (b) k = b.n; }
    if (k >= 0) m.sende({ t: 'state', s: { p: N.punkt(k), y: 0, pi: 0, po: 'run', w: 'x' } });
  }
  const W = WEAPONS[p.besitz.haupt || p.besitz.neben]; m.mag ??= W.mag; if (now < (m.ab || 0) || !ziel) return;
  const kopf = Math.random() < 0.2; m.ab = now + Math.max(100, 1000 / W.rps); if (--m.mag <= 0) { m.mag = W.mag; m.ab = now + (W.rl === 'shell' ? W.reload * W.mag : W.reload) * 1000; }
  const n = Math.max(1, Math.round(0.1 * W.rps)); for (let i = 0; i < n; i++) if (Math.random() < m.kann) m.sende({ t: 'hit', target: ziel.z.id, dmg: W.dmg * (W.pellets > 1 ? W.pellets * Math.min(1, 7 / ziel.d) : 1) * (kopf ? 2 : 1), w: p.besitz.haupt || p.besitz.neben, head: kopf });
}

try {
  // Wellen werden größer und gemischter
  for (let n = 2; n <= 30; n++) assert(wellenGroesse(n, 2) > wellenGroesse(n - 1, 2)); assert(wellenGroesse(3, 4) > wellenGroesse(3, 1));
  assert(welle(1, 1).every(a => a === 'schlurfer')); assert(welle(KOLOSS_ALLE, 1).includes('koloss')); for (const a of Object.keys(ARTEN)) assert(welle(10, 3).includes(a), a + ' fehlt in Welle 10');

  // Ganze Runden: allein und mit Bots, bis niemand mehr steht
  for (const [menschen, bots, kann] of [[1, 0, 0.5], [1, 8, 0.4], [3, 8, 0.4]]) {
    const { game, M, leute, tick } = runde({ menschen, bots }); leute.forEach(m => m.kann = kann); assert.equal([...game.players.values()].length, Math.max(menschen, bots ? 4 : 0), 'Bots füllen auf vier auf');
    let n = 0, nr = 0, meist = 0, t0 = now, weit = 0, takte = 0; const post = leute[0].post;
    while (game.phase === 'match' && n++ < 36000 && M.nr < BIS) { tick(); meist = Math.max(meist, M.zombies.filter(z => z.alive).length);
      if (process.env.LOG && now - t0 > 100000 && n % 100 === 0) console.log('   lang', M.phase, M.warten.length, M.zombies.filter(z => z.alive).slice(0, 4).map(z => [z.zombie, z.hp | 0, M.feld.d[z.ai.knoten], z.state.p.map(Math.round).join()].join(' ')).join(' | '), 'ich', leute.map(m => [m.p.state.p.map(Math.round).join(), m.p.hp | 0, !!m.p.down, m.p.alive].join(' ')).join(' | '));
      if (M.nr !== nr) { if (process.env.LOG) console.log(`  Welle ${M.nr}: ${M.gesamt} Zombies, vorige ${((now - t0) / 1000).toFixed(0)} s, Sold ${leute.map(m => m.p.geld)}, ${M.lebende().length} leben, Tode ${leute.map(m => m.p.tode)}`); nr = M.nr; t0 = now; } }
    const ende = post.find(x => x.t === 'end'); assert(ende || M.nr >= BIS, 'Runde endet nicht: Welle ' + M.nr + ', übrig ' + M.uebrig()); assert(M.nr >= 2, 'schon in der ersten Welle verloren'); assert(meist <= HOECHSTENS);
    if (ende) { assert.equal(ende.wellen, M.geschafft()); assert.equal(ende.team, ende.wellen >= SIEG_WELLE ? 1 : null); assert.equal(!!ende.sieger, ende.wellen >= SIEG_WELLE); }
    hiebe += post.filter(x => x.t === 'zombie' && x.was === 'hieb').length; assert(post.filter(x => x.t === 'kill').length > 10); assert(!post.some(x => x.t === 'lobby' && x.players.some(p => p.name === 'Schlurfer')));
    console.log(`${KARTE}, ${menschen} Mensch(en), ${game.modus.spieler().filter(p => p.bot).length} Bots: bis Welle ${M.nr}, ${(n / 600).toFixed(1)} min, ${post.filter(x => x.t === 'kill').length} Abschüsse, höchstens ${meist} zugleich, ${(game.summe / game.takte).toFixed(2)} ms/Takt, max ${game.lang.toFixed(0)} ms`);
    if (ende) { leute.forEach(m => m.kann = 0); tick(230); assert.equal(game.phase, 'lobby'); assert.equal(game.players.size, menschen, 'Zombies bleiben nach der Runde zurück'); }
  }
  assert(hiebe > 0, 'kein Zombie hat zugeschlagen');
  // Einzelheiten: Einkauf, Niederschlagen, Aufhelfen, Wiederkehr, Beitritt, Aufgeben
  { const { game, M, leute: [a, b], dazu, tick } = runde({ menschen: 2 }); assert.equal(a.p.team, b.p.team, 'alle in einem Team'); assert.equal(a.letzte('phase').modus.welle.phase, 'pause');
    a.sende({ t: 'kauf', k: 'donnerhahn' }); assert.equal(a.p.besitz.neben, 'donnerhahn'); assert.equal(a.p.geld, 100); a.sende({ t: 'kauf', k: 'hornisse' }); assert.equal(a.p.besitz.haupt, null, 'ohne Geld gekauft'); a.sende({ t: 'kauf', k: 'zange' }); a.sende({ t: 'kauf', k: 'constructor' });
    a.sende({ t: 'kauf', k: 'zurueck' }); assert.equal(a.p.geld, 800); assert.equal(a.p.besitz.neben, 'stechling');
    while (M.phase === 'pause') tick(); a.sende({ t: 'kauf', k: 'donnerhahn' }); assert.equal(a.p.besitz.neben, 'stechling', 'während der Welle gekauft');
    while (!M.zombies.length) tick(); const z = M.zombies[0], halte = () => { for (const o of M.zombies) o.ai.schlagAb = o.ai.spuckAb = Infinity; };
    a.sende({ t: 'hit', target: b.p.id, dmg: 50, w: 'stechling' }); assert.equal(b.p.hp, 100, 'Teambeschuss');
    a.sende({ t: 'hit', target: z.id, dmg: 35, w: 'stechling' }); assert(Math.abs(z.hp - 50) < 1, 'halbes Leben: ' + z.hp); b.sende({ t: 'hit', target: z.id, dmg: 40, w: 'stechling' }); assert(!z.alive); assert.equal(b.p.kills, 1); assert(b.p.geld > a.p.geld && a.p.geld > 800, 'Belohnung nach Schaden');
    b.sende({ t: 'state', s: { p: a.p.state.p.slice(), po: 'idle', y: 0, pi: 0 } }); halte(); tick(30); halte();
    game.damage(b.p, 300, M.zombies[0], 'zombie'); assert(b.p.alive && b.p.down, 'geht zu Boden'); a.sende({ t: 'revive', target: b.p.id }); for (let i = 0; i < 52; i++) { halte(); tick(); } assert(b.p.alive && !b.p.down, 'aufgeholfen');
    game.damage(b.p, 300, z, 'zombie'); for (let i = 0; i < 420 && b.p.alive; i++) { halte(); tick(); } assert(!b.p.alive, 'verblutet'); assert.equal(b.p.tode, 1); assert.equal(game.phase, 'match');
    const c = dazu('Spaet'); assert(!c.p.alive && c.p.inMatch, 'wartet auf die nächste Welle'); M.warten.length = 0; for (const o of M.zombies) if (o.alive) game.damage(o, 1e5, a.p, 'stechling'); tick(2);
    assert.equal(M.phase, 'pause'); assert(b.p.alive && c.p.alive, 'zur Pause wieder da'); assert.equal(a.letzte('besitz').lohn, 410); const ab = M.ab; for (const m of [a, b, c]) m.sende({ t: 'weiter' }); assert(M.ab < ab - 10000, 'alle bereit'); tick(40); assert.equal(M.nr, 2);
    for (let i = 0; i < 40; i++) { halte(); tick(); } b.sende({ t: 'returnLobby', aufgeben: 1 }); assert(!b.p.alive && b.p.aus); assert.equal(game.phase, 'match');
    game.damage(c.p, 300, z, 'zombie'); assert(c.p.down); game.damage(a.p, 300, z, 'zombie'); assert.equal(game.phase, 'end', 'niemand steht mehr'); assert.equal(a.letzte('end').wellen, 1); }
  // Wer auf einem unerreichbaren Dach steht, wird beworfen
  { const { game, M, leute: [a], tick } = runde(); while (M.phase === 'pause') tick(); const N = M.netz, q = a.p.state.p.slice(); let n = 0; q[1] += 4; while (game.phase === 'match' && n++ < 900) { a.p.state.p = q.slice(); tick(); }
    assert(a.post.some(x => x.t === 'zombie' && x.was === 'spuck'), 'niemand wirft'); assert.equal(game.phase, 'end', 'Dach ist sicher'); }
  console.log('OK · Zombies: Wellen, Einkauf, Niederschlagen, Wiederkehr, Dach');
} finally { Math.random = zufall; }
