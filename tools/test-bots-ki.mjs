// Bot-KI im Battle Royale: Persönlichkeiten, Landung ohne Waffe, Truhen, Wege in Häuser, Seilwinde und Seilrutsche, Auffüllen des
// eigenen Teams, Folgen, Markierung, Chat, Aufhelfen.
// Start: node tools/test-bots-ki.mjs [Karte]
import './probe.mjs';
import '../src/net/modi.js'; // zuerst, wie im Browser: ein Ladekreis über gamelogic.js bricht hier sofort ab
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { makeRng } from '../src/world/noise.js';
import { heightAt } from '../src/world/terrain.js';
import { TYP_IDS } from '../src/net/botTypen.js';
import { gehen, unterwegs, winde, rutsche, standplatz, flach } from '../src/net/botWege.js';
import { wegsuche } from '../src/net/wegsuche.js';

const karte = process.argv[2] || 'insel'; Math.random = makeRng(+(process.env.SEED || 9));
const welt = buildWorld(new Scene(), { collisionOnly: true, map: karte }), col = new Collision(welt.colliders, welt.terrain, welt.instanzen, welt.plan?.netz);
let now = 1e5; performance.now = () => now; // Spielzeit statt Rechneruhr: gleicher Zufallsstart, gleiches Ergebnis (die Wegsuche rechnet dadurch immer zu Ende)
function spiel(team, bots) {
  const g = new GameServer(col); g.map = g.royaleMap = karte; g.now = () => now; const post = [], host = { send(s) { const m = JSON.parse(s); if (['chat', 'ping'].includes(m.t)) post.push(m); } };
  const h = g.join(host, 'Mensch'); g.handle(host, { t: 'settings', teamSize: team, botCount: bots }); g.handle(host, { t: 'start' });
  return { g, h, host, post, bots: [...g.players.values()].filter(p => p.bot) };
}

// 1. Eine Runde nur mit Bots
{
  const { g, h, bots } = spiel(1, 29); h.alive = h.inMatch = false; const typen = new Set(bots.map(b => b.ai.typ.id)); let waffenlos = 0, bewaffnet = new Set(), klemmt = 0, laeuft = 0, takte = 0; const gelandet = new Set(), ort = new Map(), syn = new Set();
  assert(typen.size >= 5, 'verschiedene Persönlichkeiten'); for (const t of typen) assert(TYP_IDS.includes(t)); assert(bots.every(b => !b.ai.w && !b.state.inv.some(Boolean)), 'alle starten ohne Waffe');
  while (g.phase === 'match' && takte++ < 6000) {
    now += 100; g.tick();
    for (const b of bots) { if (!b.alive) continue; if (!gelandet.has(b.id) && !['bus', 'fall', 'glide'].includes(b.state.po)) { gelandet.add(b.id); if (!b.state.w) waffenlos++; } if (b.state.inv.some(Boolean)) bewaffnet.add(b.id); for (const id of b.ai.syn || []) syn.add(id); }
    if (takte % 30 === 0) for (const b of bots) if (b.alive && !b.down && !b.sitz && gelandet.has(b.id)) { const rennt = b.state.po === 'run' && !b.ai.ziel, o = ort.get(b.id); if (rennt) { laeuft++; if (o?.rennt && flach(o.p, b.state.p) + Math.abs(o.p[1] - b.state.p[1]) < 1) klemmt++; } ort.set(b.id, { p: b.state.p.slice(), rennt }); }
  }
  console.log(`Runde ${(takte / 600).toFixed(1)} min, ${typen.size} Arten, ${bewaffnet.size}/${gelandet.size} fanden eine Waffe, ${g.opened.size} Kisten offen, klemmt ${klemmt}/${laeuft}, Synergien ${[...syn].join(' ') || 'keine'}, Gadgets`, g.gadgets);
  assert.equal(g.phase, 'end', 'die Runde endet'); assert.equal(waffenlos, gelandet.size, 'gelandet wird ohne Waffe'); assert(bewaffnet.size >= gelandet.size * 0.45, 'viele holen sich eine Waffe'); assert(g.opened.size > 30, 'Truhen werden geöffnet');
  assert(klemmt < laeuft * 0.1, 'Bots bleiben selten hängen'); assert(Object.keys(g.gadgets || {}).length >= 3, 'verschiedene Gadgets im Einsatz'); if (karte === 'insel') assert(syn.size >= 1, 'mindestens eine Synergie wirkt');
}

// 2. Wege: aus 45 m Entfernung zu Truhen, auch in Häusern hinter Türen
if (!col.navi) {
  const g = { collision: col, players: new Map(), broadcast() {} }, l = col.kisten.filter(k => k.kind === 'chest'); let da = 0, zahl = 0;
  for (let i = 0; i < 24; i++) {
    const k = l[Math.floor(Math.random() * l.length)], ziel = standplatz(g, [k.x + Math.sin(k.rot) * 0.9, k.y, k.z + Math.cos(k.rot) * 0.9]); if (!ziel) continue; let von = null;
    for (let j = 0; j < 20 && !von; j++) { const a = Math.random() * 6.28, x = k.x + Math.cos(a) * 45, z = k.z + Math.sin(a) * 45, y = heightAt(x, z); if (y > 1 && col.floorBelow(x, y + 20, z, 19.5) == null) von = standplatz(g, [x, y, z]); } if (!von) continue;
    zahl++; const b = { hp: 100, state: { p: von, y: 0 }, ai: { turn: 1 } }; for (let t = 0; t < 450; t++) { now += 100; g.grobRest = 3; wegsuche(col).arbeite(4); if (!unterwegs(g, b, .1) && gehen(g, b, ziel, now, .1, { tempo: 6, nah: 1 }) === 'da') { da++; break; } }
  }
  console.log(`Wege: ${da} von ${zahl} Truhen erreicht`); assert(zahl > 10 && da >= zahl * 0.8, 'Truhen in Häusern werden erreicht');
  // 3. Seilwinde hinauf, Seilrutsche hinunter
  const w = col.interaktiv?.winden?.[0]; if (w) { const b = { hp: 100, state: { p: [w.oben[0] + w.dx, w.fuss, w.oben[2] + w.dz], y: 0 }, ai: {} }; winde(b, w, true); for (let t = 0; t < 200 && b.ai.seil; t++) unterwegs(g, b, .1); assert(Math.abs(b.state.p[1] - w.aus[1]) < 1, 'mit der Winde oben angekommen'); }
  const r = col.interaktiv?.rutschen?.[0]; if (r) { const b = { hp: 100, state: { p: r.oben.slice(), y: 0 }, ai: {} }; rutsche(b, r); for (let t = 0; t < 300 && b.ai.seil; t++) unterwegs(g, b, .1); assert(!b.ai.seil && b.state.p[1] < r.oben[1] - 2, 'mit der Seilrutsche unten angekommen'); }
}

// 4. Mensch mit Bots im Team
{
  const { g, h, host, post, bots } = spiel(4, 11), T = bots.filter(b => b.team === h.team); assert.equal(T.length, 3, 'Bots füllen das Team des Menschen auf');
  for (const b of bots) if (b.team !== h.team) { b.alive = b.inMatch = false; } // nur das Team, der letzte Gegner wartet weit weg
  const fern = bots.find(b => b.team !== h.team); fern.alive = fern.inMatch = true; fern.ai.k = 0.99; const ruhe = () => { fern.state.po = 'bus'; fern.state.p = [0, 400, 0]; fern.ai.k = 99; h.hp = 100; g.zone.waitEnd = now + 9e6; };
  const k = col.kisten.filter(c => c.kind === 'chest').sort((a, b) => Math.hypot(a.x - g.zone.ncx, a.z - g.zone.ncz) - Math.hypot(b.x - g.zone.ncx, b.z - g.zone.ncz))[0], start = standplatz(g, [k.x + 1, k.y, k.z + 1]) || [k.x, k.y, k.z];
  const laufe = (sek) => { for (let i = 0; i < sek * 10; i++) { now += 100; ruhe(); g.tick(); } }, abstand = (p) => T.map(b => flach(b.state.p, p));
  h.state = { p: [start[0], start[1] + 40, start[2]], po: 'glide', inv: [null, null] }; laufe(3); h.state = { p: start.slice(), po: 'idle', y: 0, inv: [null, null] }; laufe(40); for (let i = 0; i < 15 && T.some(b => ['bus', 'fall', 'glide'].includes(b.state.po)); i++) laufe(1); laufe(6); // wer spät abspringt, schwebt nach 40 s noch; gegrüßt wird erst am Boden
  assert(T.every(b => !['bus', 'fall', 'glide'].includes(b.state.po)), 'das Team landet mit dem Menschen'); assert(abstand(h.state.p).every(L => L < 130), 'und zwar in seiner Nähe (Waffensuche inbegriffen)'); assert(post.some(m => m.t === 'chat' && m.id !== h.id), 'Begrüßung im Chat');
  const geh = { hp: 100, state: h.state, ai: { turn: 1 } }, weitWeg = (c) => Math.abs(flach([c.x, 0, c.z], start) - 100), plan = col.kisten.reduce((a, b) => weitWeg(b) < weitWeg(a) ? b : a); const ziel = standplatz(g, [plan.x, plan.y, plan.z + 1]) || [plan.x, plan.y, plan.z];
  for (let i = 0; i < 350; i++) { now += 100; ruhe(); if (!unterwegs(g, geh, .1)) gehen(g, geh, ziel, now, .1, { tempo: 5 }); h.state = geh.state; g.tick(); } h.state.po = 'idle'; g.handle(host, { t: 'chat', text: 'folgt mir' }); laufe(20); if (process.env.V) for (const b of T) console.log(b.name, b.ai.typ.id, b.ai.w, b.state.p.map(Math.round).join(), b.state.po, 'ziel', b.ai.ziel?.name, 'beute', b.ai.beute?.p, 'gang', b.ai.gang?.ziel, b.ai.gang?.prob, 'feind', b.ai.feind, 'Mensch', h.state.p.map(Math.round).join());
  console.log('Folgen:', abstand(h.state.p).map(L => L.toFixed(0) + ' m').join(', ')); assert(abstand(h.state.p).filter(L => L < 20).length >= 2, 'sie folgen dem Menschen'); assert(post.some(m => m.t === 'chat' && /folge|hinter dir/.test(m.text)), 'und bestätigen das');
  let q = null; for (let i = 0; i < 120 && !q; i++) { const a = i * 0.7, r = 35 + (i % 3) * 8, x = h.state.p[0] + Math.cos(a) * r, z = h.state.p[2] + Math.sin(a) * r; if (heightAt(x, z) > 1.5 && Math.abs(heightAt(x, z) - h.state.p[1]) < 6 && col.floorBelow(x, heightAt(x, z) + 20, z, 19.5) == null) q = standplatz(g, [x, heightAt(x, z), z]); }
  g.handle(host, { t: 'ping', x: q[0], y: q[1], z: q[2] }); let nah = 99, da = null; for (let i = 0; i < 20; i++) { laufe(1); for (const b of T) { const L = flach(b.state.p, q); if (L < nah) { nah = L; da = b.state.p.slice(); } } } console.log(`Markierung: bis auf ${nah.toFixed(1)} m`); assert(nah < 16, 'jemand geht zur Markierung (ab 16 m sieht er sich dort nach Beute um)');
  g.handle(host, { t: 'unping' }); g.handle(host, { t: 'chat', text: 'folgt mir' }); laufe(10); h.state.p = da; /* dort war schon ein Bot, die Stelle ist also erreichbar */ h.shield = 0; h.hp = 1; g.damage(h, 50, fern, 'grenzer'); assert(h.down, 'Mensch ist am Boden'); let s = 0; while (h.down && s++ < 40) { now += 1000 - 900; for (let i = 0; i < 10; i++) { now += 90; fern.state.po = 'bus'; g.tick(); } } console.log(`Aufgeholfen nach ${s} s`); assert(h.alive && !h.down, 'das Team hilft dem Menschen auf');
}
console.log('OK · Bot-KI'); process.exit(0);
