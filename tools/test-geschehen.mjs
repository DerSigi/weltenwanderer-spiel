// Aufträge, Händler, zweite Chance, Ereignisse und Lieferungen vom Himmel im Battle Royale: jede Regel einzeln am Server, danach
// ganze Runden nur mit Bots, die alles davon benutzen. Start: node tools/test-geschehen.mjs [Karte] (LOG=1 zeigt die Bot-Runden genauer)
import './probe.mjs';
import '../src/net/modi.js'; // zuerst, wie im Browser
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { makeRng } from '../src/world/noise.js';
import { heightAt } from '../src/world/terrain.js';
import { HALTEN, MUENZEN, AUFTRAG, RUECKKEHR, LIEFERUNG, PREIS, HAENDLER } from '../src/net/geschehenWerte.js';
import { seltenes, stufeVon } from '../src/net/sonderbeute.js';
import { RANKS } from '../src/game/gear.js';

const karte = process.argv[2] || 'insel'; Math.random = makeRng(+(process.env.SEED || 5));
const welt = buildWorld(new Scene(), { collisionOnly: true, map: karte }), col = new Collision(welt.colliders, welt.terrain, welt.instanzen, welt.plan?.netz);
let now = 1e5; performance.now = () => now;
/** Runde mit lauter Menschen, die nur tun, was der Test sagt. */
function runde(zahl, team) {
  const g = new GameServer(col); g.map = g.royaleMap = karte; g.now = () => now; const l = [];
  for (let i = 0; i < zahl; i++) { const c = { post: [], send(s) { this.post.push(JSON.parse(s)); } }; g.join(c, 'P' + i); l.push(c); }
  g.handle(l[0], { t: 'settings', teamSize: team, botCount: 0 }); g.handle(l[0], { t: 'start' }); if (g.startWarten) { for (const c of l) c.player.baut = null; now += 100; g.tick(); }
  const G = g.geschehen, L = l.map(c => c.player); assert(G, 'die Runde hat ein Geschehen');
  L.forEach((p, i) => { p.state = { p: [i * 40, 500, 0], po: 'idle', y: 0, w: null, inv: [null, null], am: {}, md: {}, gr: [] }; });
  const lauf = (ms) => { for (let t = 0; t < ms; t += 100) { now += 100; for (const p of L) if (p.alive) p.hp = 100; g.tick(); } }, bei = (p, o) => { p.state.p = [o.p[0] + 0.8, o.p[1], o.p[2]]; };
  const halte = (p, o) => { bei(p, o); g.handle(p.conn, { t: 'tat', id: o.id }); lauf(HALTEN[o.art] + 200); }, post = (p, t) => p.conn.post.filter(m => m.t === t);
  return { g, G, L, lauf, bei, halte, post };
}
const pruef = (n) => console.log('ok ·', n);

// 1. Aufbau: Orte frei, eben, im Freien
{
  const { G, L, post } = runde(4, 2), l = [...G.orte.values()]; assert(G.nach('brett').length >= 5 && G.nach('station').length >= 3, 'Bretter und Rückkehrportale stehen: ' + l.length);
  for (const o of l) { assert(o.p.every(Number.isFinite)); assert(Math.abs(Math.max(heightAt(o.p[0], o.p[2]), col.floorBelow(o.p[0], o.p[1] + 0.5, o.p[2], 2) ?? -99) - o.p[1]) < 0.3, 'steht auf dem Boden'); }
  assert.equal(post(L[1], 'geschehen').flatMap(m => m.neu || []).length, l.length, 'alle erfahren davon'); assert(!JSON.stringify(post(L[1], 'geschehen')).includes('intern'));
  const solo = runde(3, 1); assert.equal(solo.G.nach('station').length, 0, 'ohne Team keine Rückkehrportale'); pruef('Orte');
}
// 2. Münzen: Truhe, Eliminierung, Tod
{
  const { g, G, L, lauf } = runde(4, 2), [a, b, c] = L; assert.equal(a.team, b.team); let mit = 0; for (let i = 0; i < 200; i++) if (G.inKiste('chest')) mit++; assert(Math.abs(mit / 200 - MUENZEN.truhe.chance) < 0.12);
  c.muenzen = 70; const vor = g.items.size; c.raus = true; g.eliminate(c, a, 'grenzer'); assert.equal(a.muenzen, MUENZEN.abschuss); const geld = [...g.items.values()].find(i => i.k === 'c'); assert.equal(geld.n, 70); assert(g.items.size > vor);
  a.state.p = [geld.x, geld.y, geld.z]; g.handle(a.conn, { t: 'pickup', id: geld.id }); assert.equal(a.muenzen, 70 + MUENZEN.abschuss); assert(!g.items.has(geld.id)); lauf(100); pruef('Münzen');
}
// 3. Zweite Chance
{
  const { g, G, L, lauf, halte, bei, post } = runde(6, 2), [a, b, c] = L; const st = G.nach('station')[0]; b.muenzen = 0;
  g.eliminate(b, c, 'grenzer'); const pass = [...g.items.values()].find(i => i.k === 'p'); assert(pass && pass.pid === b.id, 'der Reisepass liegt da'); assert(g.phase === 'match');
  g.handle(c.conn, { t: 'pickup', id: pass.id }); assert(g.items.has(pass.id), 'Gegner können ihn nicht nehmen'); halte(a, st); assert(!b.alive, 'ohne Pass geht nichts');
  g.handle(a.conn, { t: 'pickup', id: pass.id }); assert.deepEqual(a.paesse, [b.id]); bei(a, st); g.handle(a.conn, { t: 'tat', id: st.id }); lauf(1500); g.damage(a, 1, c, 'grenzer'); lauf(200); assert(!a.tat, 'ein Treffer unterbricht'); lauf(6000); assert(!b.alive);
  halte(a, st); assert(b.alive && b.hp === 100, 'zurück im Spiel'); assert(Math.hypot(b.state.p[0] - st.p[0], b.state.p[2] - st.p[2]) < 8); assert.equal(post(a, 'respawn')[0].id, b.id); assert(post(b, 'got').length === 1);
  const h = b.hp; g.damage(b, 40, c, 'grenzer'); assert.equal(b.hp, h, 'kurz geschützt'); g.handle(b.conn, { t: 'shot', a: [0, 0, 0], b: [0, 0, 0], w: 'stechling' }); g.damage(b, 40, c, 'grenzer'); assert.equal(b.hp, h - 40, 'bis zum ersten Schuss');
  g.eliminate(b, c, 'grenzer'); assert(![...g.items.values()].some(i => i.k === 'p'), 'nur eine zweite Chance'); g.eliminate(a, c, 'grenzer'); assert(!a.alive); assert(!g.aliveTeams().has(a.team), 'das Team ist raus');
  pruef('Zweite Chance');
}
{ // Träger fällt, Pass verfällt, wer in die Lobby geht, kommt nicht zurück
  const { g, G, L, lauf } = runde(6, 3), [a, b, c, d] = L; g.eliminate(b, d, 'grenzer'); const p1 = [...g.items.values()].find(i => i.k === 'p'); g.handle(a.conn, { t: 'pickup', id: p1.id }); g.eliminate(a, d, 'grenzer');
  assert.equal([...g.items.values()].filter(i => i.k === 'p').length, 2, 'beide Pässe liegen da'); lauf(RUECKKEHR.passZeit + 500); assert.equal([...g.items.values()].filter(i => i.k === 'p').length, 0, 'verfallen');
  g.handle(a.conn, { t: 'returnLobby' }); assert(a.aus && !G.kann(a) && G.kann(b)); assert.equal(g.phase, 'match'); pruef('Reisepass');
}
// 4. Händler
{
  const { g, G, L, lauf, bei, post } = runde(4, 2), [a, b, c] = L; now = g.bus.t0 + HAENDLER.ab; lauf(300); const h = G.nach('haendler')[0]; assert(h, 'der Händler ist da'); const kauf = (ware) => g.handle(a.conn, { t: 'handel', id: h.id, ware });
  a.muenzen = 500; kauf('supply'); assert.equal(a.muenzen, 500, 'zu weit weg'); bei(a, h); a.muenzen = 10; kauf('supply'); assert.equal(a.muenzen, 10, 'zu wenig Münzen'); a.muenzen = 900; kauf('supply'); assert.equal(a.muenzen, 870); assert.equal(post(a, 'got').at(-1).item.m, 'supply');
  const s = h.waren.find(w => w.id === 's0'); kauf('s0'); assert.equal(a.muenzen, 870 - s.preis); assert.equal(post(a, 'got').at(-1).item.w, s.w); kauf('s0'); assert.equal(a.muenzen, 870 - s.preis, 'nur einmal da');
  a.state.w = 'falkenauge'; kauf('muni'); assert.equal(post(a, 'got').at(-1).item.a, '300', 'Munition passt zur Waffe'); const vor = a.muenzen; kauf('rueck'); assert.equal(a.muenzen, vor, 'niemand gefallen'); b.raus = true; g.eliminate(b, c, 'grenzer'); kauf('rueck'); assert(b.alive); assert.equal(a.muenzen, vor - PREIS.rueck);
  h.waren.push({ id: 's8', k: 'u', u: 'laser', preis: 1, uebrig: 1 }, { id: 's9', k: 'r', r: 'weste2', h: 80, preis: 1, uebrig: 1 }); kauf('s8'); assert.equal(post(a, 'got').at(-1).item.u, 'laser'); kauf('s9'); assert.deepEqual(a.ruest.weste, { r: 'weste2', h: 80 }, 'die Weste sitzt gleich'); pruef('Händler');
  for (const st of ['uncommon', 'rare', 'epic', 'legendary']) { const arten = new Set(); for (let i = 0; i < 200; i++) { const it = seltenes(st); assert(it && RANKS.indexOf(stufeVon(it)) >= RANKS.indexOf(st), st); arten.add(it.k); } if (st !== 'legendary') assert.equal([...arten].sort().join(''), 'gru', 'Gadget, Rüstung und Aufsatz'); }
}
// 5. Aufträge
{
  const { g, G, L, lauf, halte, bei, post } = runde(6, 2), [a, b, c, d, e] = L, brett = (art) => { const o = G.nach('brett')[0]; o.auftrag = art; return o; };
  c.state.p = [0, 2, 0]; let o = brett('kopfgeld'); halte(a, o); assert(!G.orte.has(o.id), 'das Brett ist weg'); let A = G.auftraege.get(a.team); assert(A && A.ziel); const v = g.players.get(A.ziel); assert.notEqual(v.team, a.team); assert(post(v, 'ansage').some(m => m.was === 'gejagt'), 'die Zielperson wird gewarnt'); assert(!post(v, 'auftrag').length, 'Gegner sehen den Auftrag nicht');
  o = brett('tresor'); halte(b, o); assert(G.orte.has(o.id), 'nur ein Auftrag je Team'); g.eliminate(v, b, 'grenzer'); assert(!G.auftraege.size); assert.equal(a.muenzen, AUFTRAG.lohn.kopfgeld); assert.equal(b.muenzen, AUFTRAG.lohn.kopfgeld + MUENZEN.abschuss); assert.equal(post(a, 'auftrag').at(-1).ende, 'geschafft');
  a.muenzen = b.muenzen = 0; o = brett('lieferung'); halte(a, o); A = G.auftraege.get(a.team); assert(!post(e, 'geschehen').some(m => m.neu?.some(x => x.art === 'paket')), 'Gegner sehen das Paket noch nicht'); halte(a, A.paket); assert.equal(a.paket, A); lauf(500); assert(post(e, 'geschehen').some(m => m.neu?.some(x => x.art === 'paket' && x.getragen === a.id)), 'alle sehen den Boten');
  a.state.p = [A.zielOrt.p[0] + 20, A.zielOrt.p[1] + 1, A.zielOrt.p[2]]; g.handle(a.conn, { t: 'tat', id: A.zielOrt.id }); lauf(1300); assert(G.auftraege.has(a.team)); g.geschehen.zuBoden(a); assert(!a.paket && !A.paket.getragen, 'das Paket fällt hin'); halte(b, A.paket); halte(b, A.zielOrt); assert(!G.auftraege.size); assert.equal(a.muenzen, AUFTRAG.lohn.lieferung); assert(!G.nach('paket').length && !G.nach('ziel').length);
  o = brett('tresor'); halte(a, o); A = G.auftraege.get(a.team); bei(a, A.tresor); g.handle(a.conn, { t: 'tat', id: A.tresor.id }); lauf(7000); g.handle(a.conn, { t: 'tat' }); assert(A.tresor.intern.schon >= 6900, 'der Fortschritt bleibt'); assert(post(e, 'ansage').some(m => m.was === 'alarm')); const vor = g.items.size; g.handle(b.conn, { t: 'tat', id: A.tresor.id }); bei(b, A.tresor); g.handle(b.conn, { t: 'tat', id: A.tresor.id }); lauf(5400); assert(!G.auftraege.size, 'aufgebohrt'); assert(g.items.size >= vor + 4);
  o = brett('kopfgeld'); halte(a, o); A = G.auftraege.get(a.team); const z = g.players.get(A.ziel); lauf(AUFTRAG.frist.kopfgeld); assert(!G.auftraege.has(a.team), 'Frist'); assert.equal(z.muenzen, AUFTRAG.ueberlebt); pruef('Aufträge');
}
// 6. Lieferung vom Himmel, Beuteportal, Sturm
for (let n = 0; n < 6; n++) {
  const { g, G, L, lauf, halte, post } = runde(4, 2), a = L[0], z = g.zone; const bis = (t) => { while (now < t) lauf(1000); };
  bis(z.waitEnd + 300); const k = G.nach('abwurf')[0]; assert(k, 'die erste Lieferung kommt, sobald das Gas vorrückt'); assert(Math.hypot(k.p[0] - z.ncx, k.p[2] - z.ncz) <= z.nr, 'sie landet im nächsten sicheren Kreis'); const vor = g.items.size; halte(a, k); assert.equal(g.items.size, vor, 'in der Luft geht sie nicht auf'); bis(k.landet + 200); halte(a, k); const neu = [...g.items.values()].slice(vor); assert.equal(neu.length, 7); assert(neu.some(i => i.k === 'w')); halte(a, k); assert.equal(g.items.size, vor + 7, 'nur einmal');
  const wo = [z.ncx, z.ncz]; let dreh = 0, portal = 0, rand = true; while (z.idx < 4 && g.phase === 'match') { lauf(500); for (const p of L) p.hp = 100; if (Math.hypot(z.ncx - z.cx, z.ncz - z.cz) > z.r - z.nr + 1) rand = false; portal = Math.max(portal, G.nach('beuteportal').length); } dreh = post(a, 'zone').filter(m => m.wende).length;
  assert(portal, 'ein Beuteportal geht auf'); assert(rand, 'der neue Kreis liegt immer im alten'); assert(dreh >= 1 && dreh <= 2, 'der Sturm dreht ein- bis zweimal: ' + dreh); assert.equal(G.nach('station').length, 0, 'am Ende erlöschen die Rückkehrportale'); assert(wo);
  g.backToLobby(); assert.equal(g.geschehen, null); if (n === 5) pruef('Ereignisse');
}
// 7. Ganze Runden nur mit Bots
{
  const zaehl = {}, plus = (k, n = 1) => { zaehl[k] = (zaehl[k] || 0) + n; }; let laengste = 0;
  for (let n = 0; n < 3 || (n < 6 && !zaehl['zurück']); n++) { // eine Rückkehr kommt in drei Runden nur 0- bis 4-mal vor, je nach Zufall: dann bis zu sechs
    const g = new GameServer(col); g.map = g.royaleMap = karte; g.now = () => now; const c = { send(s) { const m = JSON.parse(s); if (m.t === 'tat' && m.fertig) plus('tat ' + g.geschehen?.orte.get(m.id)?.art); if (m.t === 'respawn') plus('zurück'); } }, h = g.join(c, 'Zuschauer');
    g.handle(c, { t: 'settings', teamSize: n ? 2 + (n - 1) % 2 + 1 : 1, botCount: 40 }); g.handle(c, { t: 'start' }); h.alive = h.inMatch = false; const G = g.geschehen, H = G.handel; G.handel = function (p, m) { const r = H.call(this, p, m); if (r) plus('kauf ' + m.ware.replace(/s\d/, 'selten')); return r; };
    const Z = G.zahle; G.zahle = function (p, z, w) { plus('Münzen ' + w, z); Z.call(this, p, z, w); }; let takte = 0; while (g.phase === 'match' && takte++ < 7000) { now += 100; const t = process.hrtime.bigint(); g.tick(); laengste = Math.max(laengste, Number(process.hrtime.bigint() - t) / 1e6); }
    assert.equal(g.phase, 'end', 'die Runde endet'); console.log(`Runde ${n + 1}: ${(takte / 600).toFixed(1)} min`);
  }
  console.log(JSON.stringify(zaehl), `längster Takt ${laengste.toFixed(0)} ms`);
  for (const k of ['tat brett', 'tat abwurf', 'zurück']) assert(zaehl[k] > 0, 'Bots schaffen: ' + k); assert(Object.keys(zaehl).some(k => k.startsWith('kauf')), 'Bots kaufen ein'); assert(zaehl['Münzen auftrag'] > 0, 'Bots schließen Aufträge ab'); pruef('Bots');
}
process.exit(0);
