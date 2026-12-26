// Bots mit dem Messer: ohne Waffe, mit leerem Magazin, von hinten; nie aus der Ferne, nicht durch Wände, danach wieder mit der Waffe.
// Battle Royale und kleine Karten, auf einer leeren Plattform. Start: node tools/test-bots-messer.mjs [Läufe=60]
import './probe.mjs';
import '../src/net/modi.js'; // zuerst, wie im Browser
import assert from 'node:assert/strict';
import { BoxGeometry, PlaneGeometry, Mesh } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { Modus } from '../src/net/modi.js';
import { arenaNetz } from '../src/net/botsArena.js';
import { neuerTyp } from '../src/net/botTypen.js';
import { MESSER_IDS, NUR_FUER } from '../src/net/skinIds.js';
import { HIEBE } from '../src/game/nahkampf.js';
import { WEAPONS } from '../src/game/weapons.js';
import { makeRng } from '../src/world/noise.js';

const LAEUFE = +process.argv[2] || 60, Y = 300; Math.random = makeRng(+(process.env.SEED || 5)); let now = 1e6;
const kiste = (b, h, t, x, y, z) => { const g = new BoxGeometry(b, h, t); g.translate(x, y, z); return g; }, grund = () => new Mesh(new PlaneGeometry(1, 1)), boden = () => kiste(120, 1, 120, 0, Y - 0.5, 0);
const frei = new Collision([boden()], grund()), wand = new Collision([boden(), kiste(60, 4, 0.2, 0, Y + 2, 0)], grund());
const reihe = (z, y) => [-4, -2, 0, 2, 4].map(x => [x, Y, z, y]), arena = { grenze: 55, spawns: { frei: [...reihe(20, 0), ...reihe(-20, Math.PI)], 1: reihe(20, 0), 2: reihe(-20, Math.PI) } };

/** Ein Bot bei z = weit/2 und ein stiller Mensch bei z = -weit/2. lage: leer | laden | ruecken | voll */
function lauf(art, lage, weit, { welt = frei, typ = 'stuermer', zeit = 6000 } = {}) {
  const g = new GameServer(welt), post = [], host = { send: s => post.push(JSON.parse(s)) }, h = g.join(host, 'Ziel'), w = 'grenzer'; g.now = () => now;
  if (art === 'royale') { g.handle(host, { t: 'settings', teamSize: 1, botCount: 1 }); g.handle(host, { t: 'start' }); g.zone.waitEnd = now + 9e6; }
  else { g.spielart = 'tdm'; g.phase = 'match'; g.lastBotTick = now; g.botCount = 1; g.modus = new Modus(g, 'tdm', arena); g.modus.start(); g.modus.t0 = now; arenaNetz(g, arena).bauen(); }
  const b = [...g.players.values()].find(p => p.bot); h.team = 1; b.team = 2; h.alive = h.inMatch = true; h.schutz = b.schutz = 0; h.hp = 100; b.ai.typ = neuerTyp(typ);
  h.state = { p: [0, Y, -weit / 2], y: lage === 'ruecken' ? 0 : Math.PI, pi: 0, po: 'idle', w: lage === 'leer' ? null : w, inv: [null, null] };
  Object.assign(b.state, { p: [0, Y, weit / 2], y: 0, pi: 0, po: 'idle', w: lage === 'leer' ? null : w });
  if (art === 'royale') { Object.assign(b.ai, { slot: 0, w: null, gelandet: 0, nextShot: 0 }); if (lage !== 'leer') { b.state.inv[0] = { w, r: 'common', m: lage === 'laden' ? 0 : WEAPONS[w].mag }; b.state.am[WEAPONS[w].ammo] = 90; b.ai.w = w; } }
  else { b.ai.waffe(w); b.ai.knoten = lage === 'laden' ? -1 : arenaNetz(g, arena).naechster(b.state.p, 3); if (lage === 'laden') b.ai.laden = now + 2500; }
  const r = { hiebe: [], schuss: null, treffer: [], messer: null, b, h, g }, los = now;
  for (let t = 100; t <= zeit; t += 100) {
    if (art === 'royale' && !r.gesehen) { b.state.p = [0, Y, weit / 2]; b.state.y = 0; b.ai.seil = b.ai.bogen = null; } // noch nicht bemerkt: stehen bleiben, sonst zieht er weiter
    if (lage === 'voll') h.state.y = Math.atan2(h.state.p[0] - b.state.p[0], h.state.p[2] - b.state.p[2]); // behält den Bot im Blick
    post.length = 0; now += 100; g.tick(); r.gesehen ||= !!b.ai.ziel; const d = Math.hypot(...b.state.p.map((v, i) => v - h.state.p[i]));
    for (const m of post) {
      if (m.t === 'shot' && m.id === b.id) { if (m.w === 'messer') { r.hiebe.push(t); assert(d <= 2.2, `Hieb aus ${d.toFixed(1)} m`); assert(String(b.state.w).startsWith('messer:'), 'Messer in der Hand'); } else { r.schuss ??= t; assert(!String(b.state.w).startsWith('messer:'), 'schießt nie mit dem Messer in der Hand'); } }
      if (m.t === 'hp' && m.id === h.id && m.by === b.id && !m.heal && !m.bl && r.hiebe.length && !r.schuss) r.treffer.push([t, m.dmg, m.head]);
    }
    if (String(b.state.w).startsWith('messer:')) { r.messer ??= t; assert(MESSER_IDS.includes(b.state.w.slice(7)) && !Object.hasOwn(NUR_FUER, b.state.w.slice(7)), 'kein Einzelstück'); }
    if (!h.alive || h.down || !b.alive) break;
  }
  return r;
}
const viele = (...a) => Array.from({ length: LAEUFE }, () => lauf(...a)), mit = (l) => l.filter(r => r.hiebe.length).length, mitte = (l) => l.sort((a, b) => a - b)[l.length >> 1];

for (const art of ['royale', 'arena']) {
  for (const [lage, weit, soll] of [...(art === 'royale' ? [['leer', 6, 0.6]] : []), ['laden', 3, 0.5], ['ruecken', 4, 0.35]]) {
    const l = viele(art, lage, weit), n = mit(l), k = l.filter(r => r.hiebe.length), t = k.filter(r => r.treffer.length);
    console.log(`${art} ${lage} (${weit} m): ${n}/${LAEUFE} mit Messer, erster Hieb im Mittel ${mitte(k.map(r => r.hiebe[0]))} ms (frühestens ${Math.min(...k.map(r => r.hiebe[0]))}), ${t.length} trafen`);
    assert(n >= LAEUFE * soll, 'Bots greifen zum Messer'); assert(t.length >= n * 0.6, 'Bots treffen mit dem Messer'); assert(Math.min(...k.map(r => r.hiebe[0])) >= 400, 'erst bemerken und ziehen, dann zustechen');
    for (const r of k) { for (let i = 1; i < r.hiebe.length; i++) assert(r.hiebe[i] - r.hiebe[i - 1] >= HIEBE.hieb.takt * 1000, 'nicht schneller als ein Mensch'); for (const [, dmg, kopf] of r.treffer) assert.equal(dmg, kopf ? 200 : dmg === 100 ? HIEBE.stich.dmg : HIEBE.hieb.dmg); }
    if (lage === 'ruecken') assert(t.every(r => r.treffer[0][1] === HIEBE.stich.ruecken), 'von hinten sofort aus');
  }
  assert.equal(mit(viele(art, 'voll', 5)), 0, 'mit vollem Magazin von vorn wird geschossen'); assert.equal(mit(viele(art, 'ruecken', 24)), 0, 'nicht über die halbe Karte anschleichen');
  assert.equal(mit(viele(art, 'laden', 2.2, { welt: wand, zeit: 2500 })), 0, 'nicht durch Wände');
  Math.random = makeRng(+(process.env.SEED || 5)); // eigene Zufallsfolge, sonst kippt der Vergleich, sobald irgendwo vorher ein Zufallswert mehr gezogen wird
  const mutig = mit(viele(art, 'laden', 4)), scheu = mit(viele(art, 'laden', 4, { typ: 'angsthase' })); console.log(`${art}: Stürmer ${mutig}, Angsthasen ${scheu} von ${LAEUFE}`); assert(mutig > scheu * 1.5, 'die Persönlichkeit entscheidet');
  // Gegner weg: Messer wegstecken, nachladen, wieder schießen
  let gut = 0; for (let i = 0; i < LAEUFE; i++) { const r = lauf(art, 'laden', 3, { zeit: 900 }); if (!r.messer || !r.h.alive || r.h.down) continue; r.h.state.p = [0, Y, -30]; r.h.hp = 100; const post = []; r.g.broadcast = (m) => post.push(m); for (let t = 0; t < 12000 && r.h.alive; t += 100) { now += 100; r.g.tick(); } assert(post.some(m => m.t === 'shot' && m.id === r.b.id && m.w === 'grenzer'), 'schießt danach wieder'); gut++; }
  assert(gut > 3, 'Rückkehr zur Waffe geprüft');
}
// Gegner kurz verdeckt und wieder da: der Nahkampf geht weiter oder endet, aber ohne Absturz
for (let i = 0; i < LAEUFE; i++) { const r = lauf('arena', 'laden', 3, { zeit: 800 }); if (!r.messer) continue; r.h.hp = 1e4; r.h.alive = true; const p = r.h.state.p; for (let t = 0; t < 40; t++) { r.h.state.p = t % 16 < 9 ? [0, Y, 200] : p; now += 100; r.g.tick(); } }
console.log('OK · Bots mit dem Messer'); process.exit(0);
