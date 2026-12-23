// Hochbahn, Fähre und Aufzüge in Eisenhafen: Fahrplan, freie Bahn, Ein- und Aussteigen, Türen, Server. Aufruf: node tools/test-nahverkehr.mjs
import assert from 'node:assert/strict'; import { Ray, Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js'; import { Collision } from '../src/game/collision.js'; import { heightAt } from '../src/world/terrain.js';
import { inWelt } from '../src/world/instanzen.js'; import { FAHRT, dauer, strecke } from '../src/world/nahverkehr.js'; import { GameServer } from '../src/net/gamelogic.js';
const w = buildWorld(new Scene(), { collisionOnly: true, map: 'stadt' }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan.netz), fest = col.ohneTueren(), V = col.verkehr, v = new Vector3(), fehler = [], H = 1.8, R = 0.34;
let uhr = 1e9; V.uhr = () => uhr; const zu = (t) => { uhr = t; V.setze(t); }, melde = (s) => { if (fehler.length < 25) fehler.push(s); };
const schub = (c, x, y, z) => { const r = c.capsule(v.set(x, y + 0.45, z), H - 0.45, R); return Math.hypot(r.dx, r.dz); };
const boden = (x, y, z, tief = 0.8) => { const h = col.raycast(v.set(x, y + 0.6, z), new Vector3(0, -1, 0), 0.6 + tief); return h ? h.point.y : heightAt(x, z) > y - tief ? heightAt(x, z) : null; };
/** Geht eine Strecke in Weltkoordinaten ab; jeder Schritt muss frei sein und Boden haben, Stufen höchstens 0,45 m. */
function gehe(name, von, nach, y) {
  const n = Math.ceil(Math.hypot(nach[0] - von[0], nach[1] - von[1]) / 0.12);
  for (let i = 0; i <= n; i++) { const x = von[0] + (nach[0] - von[0]) * i / n, z = von[1] + (nach[1] - von[1]) * i / n, b = boden(x, y, z); if (b == null || Math.abs(b - y) > 0.45) { melde(`${name}: kein Boden bei ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} (${b})`); return y; } y = b; const s = schub(col, x, y, z); if (s > 0.06) { melde(`${name}: ${s.toFixed(2)} m Schub bei ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`); return y; } }
  return y;
}
const ort = (K, x, z) => { const p = inWelt({ x: K.o.x, y: 0, z: K.o.z, rot: K.rot }, x, 0, z); return [p[0], p[2]]; };

// Fahrkurve: kommt genau an, bleibt unter Höchsttempo
for (const F of Object.values(FAHRT)) for (const s of [3, 40, 340]) { const T = dauer(s, F), o = {}; assert(Math.abs(strecke(s, T, F, o).s - s) < 1e-6); let a = 0; for (let t = 0; t <= T; t += 0.05) { strecke(s, t, F, o); assert(o.s >= a - 1e-9 && o.v <= F.v + 1e-9); a = o.s; } }
const art = (a) => V.koerper.filter(K => K.art === a); assert.equal(art('bahn').length, 2); assert.equal(art('faehre').length, 1); assert(art('aufzug').length >= 8, 'zu wenige Aufzüge');

// Freie Bahn: im Innenraum und auf dem Dach stößt niemand an feste Bauten
for (const K of [...art('bahn'), ...art('faehre')]) {
  const [hx, hz] = K.daten.halb, Z = K.fahrplan.zeit; let letzte = null;
  for (let t = 0; t < Z; t += 0.25) {
    zu(1e9 + t * 1000); if (letzte != null) assert(Math.abs(K.o.z - letzte) < K.F.v * 0.25 + 0.01, 'Sprung im Fahrplan'); letzte = K.o.z; if (!K.faehrt) assert(K.plan.halte.some(h => Math.abs(h - K.o.z) < 1e-6));
    for (const dz of [-hz + 0.4, 0, hz - 0.4]) for (const y of [K.daten.boden, K.daten.dach]) { const s = schub(fest, K.o.x + (hx - 0.7) * (t % 1 < 0.5 ? 1 : -1), K.o.y + y, K.o.z + dz); if (s > 0.01) melde(`${K.art} ${K.id}: feste Bauten im Weg bei z ${(K.o.z + dz).toFixed(1)}`); }
  }
  // An jedem Halt: Türen auf, hinein und wieder hinaus; während der Fahrt sind sie zu
  for (const e of K.fahrplan.l) {
    const start = 1e9 - (1e6 % Z) * 1000, mitte = (e.an + e.ab) / 2 - (K.plan.phase || 0) * Z; zu(start + mitte * 1000); assert(!K.faehrt && K.tuer.a === 1, `${K.art}: Tür am Halt zu`);
    const Y = K.o.y + K.daten.boden, aus = K.art === 'bahn' ? 3.2 : 4.6, tueren = K.art === 'bahn' ? [-14, -8.4, -2.8, 2.8, 8.4, 14] : [0];
    for (const q of tueren) gehe(`${K.art} ${K.id} Halt ${e.i} Tür ${q}`, ort(K, aus, q), ort(K, 0.3, q), Y);
    zu(start + ((e.ab + e.bis) / 2 - (K.plan.phase || 0) * Z) * 1000); assert(K.faehrt && K.tuer.a === 0); const [x, z] = ort(K, hx - (K.art === 'bahn' ? 0.45 : 0.1), tueren[0]); assert(schub(col, x, K.o.y + K.daten.boden, z) > 0.05, `${K.art}: geschlossene Tür hält nicht auf`);
  }
}
// Aufzüge: aus dem Hof hinein, oben über Steg und Stufen aufs Dach; Schachttüren zu, wenn die Kabine weg ist
zu(2e9); for (const K of art('aufzug')) {
  const n = `Aufzug ${K.id} (${K.plan.haus})`, d = K.rot === 2 ? 1 : -1, hof = [K.o.x, K.o.z + d * 2.6], Y = K.plan.y; gehe(n + ' Hof', hof, [K.o.x, K.o.z], Y + 0.05);
  assert(schub(col, K.o.x, Y + K.plan.hub + 0.05, K.o.z - d * 1.45) > 0.05, n + ': obere Schachttür offen'); V.schalte(K.id, 1, uhr); const T = dauer(K.plan.hub, K.F) + 2 * K.F.tuer;
  for (let t = 0; t < T; t += 0.1) { zu(2e9 + t * 1000); if (schub(fest, K.o.x, K.o.y + 0.06, K.o.z) > 0.01) melde(n + ': Schacht nicht frei bei y ' + K.o.y.toFixed(1)); }
  zu(2e9 + T * 1000 + 100); assert(!K.faehrt && Math.abs(K.o.y - Y - K.plan.hub) < 1e-6); const kante = K.plan.haus === 'buero1' ? 3.6 : 0; let y = Y + K.plan.hub + 0.05, z = K.o.z;
  for (let i = 0; i < 40; i++) { const zz = K.o.z - d * (1 + i * 0.4), alt = y; const b = boden(K.o.x, y, zz); if (b == null) { melde(n + ': Steg endet in der Luft'); break; } y = gehe(n + ' oben', [K.o.x, z], [K.o.x, zz], y); z = zz; if (y < Y + K.plan.hub - 0.9) break; } if (!(y < Y + K.plan.hub - 0.9)) melde(n + ': Dach nicht erreicht, y ' + (y - Y - K.plan.hub).toFixed(2));
  for (const x of [-1, 1]) if (schub(col, K.o.x + x * 0.4, y, z) > 0.1) melde(n + ': Dach hinter den Stufen verstellt');
  assert(schub(col, K.o.x, Y + 0.05, K.o.z + d * 1.45) > 0.05, n + ': untere Schachttür offen'); assert.equal(V.wohin(K, K.o.x, K.o.y, K.o.z), 0); assert.equal(V.wohin(K, ...[hof[0], Y, hof[1]]), 0, n + ': lässt sich unten nicht rufen'); V.zuruecksetzen(); zu(2e9);
}
// Mitnehmen: nur wer wirklich darauf steht
{ const K = art('bahn')[0]; assert.equal(V.traegt(K.o.x, K.o.y + 0.95, K.o.z), K); assert.equal(V.traegt(K.o.x, K.o.y, K.o.z), null, 'auf dem Gleis wird niemand mitgenommen'); assert.equal(V.traegt(K.o.x + 2.2, K.o.y + 0.95, K.o.z), null, 'auf dem Bahnsteig wird niemand mitgenommen'); }
// Schüsse: Blech hält, Glas nicht
{ const K = art('bahn')[0], h = (y) => V.strahl(new Ray(new Vector3(K.o.x + 5, K.o.y + y, K.o.z + 4.7), new Vector3(-1, 0, 0)), 6); assert(h(1.3), 'Blech lässt durch'); assert(!h(2.3), 'Fensterglas hält Schüsse auf'); }

// Server: Knopf nur aus der Nähe, Meldung an alle, neuer Spieler bekommt den Stand, Beute bleibt nicht in der Luft
{
  const g = new GameServer(col), post = []; g.now = () => uhr; g.map = 'stadt'; const p = g.join({ send: s => post.push(JSON.parse(s)) }, 'Test'); p.alive = true; const K = art('aufzug')[0], drueck = (x, y, z) => { p.genutzt = 0; p.state = { p: [x, y, z], po: 'idle' }; g.handle(p.conn, { t: 'nutze', was: 'aufzug', id: K.id }); };
  drueck(K.o.x + 9, K.o.y, K.o.z); assert(!post.some(m => m.t === 'aufzug'), 'Aufzug aus der Ferne bedient'); drueck(K.o.x, K.o.y + 0.06, K.o.z); const m = post.find(m => m.t === 'aufzug'); assert(m && m.n === 1 && m.ab === uhr);
  drueck(K.o.x, K.o.y + 0.06, K.o.z); assert.equal(post.filter(m => m.t === 'aufzug').length, 1, 'während der Fahrt umgeschaltet'); assert.deepEqual(V.stand(), [[K.id, 1, uhr]]); const neu = []; g.join({ send: s => neu.push(JSON.parse(s)) }, 'Zwei'); assert.deepEqual(neu.find(m => m.t === 'welcome').aufzuege, [[K.id, 1, uhr]]);
  zu(uhr + 60000); const it = g.addItem({ k: 'm', m: 'bandage', n: 1, x: K.o.x, y: K.o.y + 0.06, z: K.o.z }); assert(it.y < K.plan.y + 0.5, 'Beute schwebt im Schacht: ' + it.y); const F = art('faehre')[0]; assert(g.addItem({ k: 'm', m: 'bandage', n: 1, x: F.o.x, y: 1.05, z: F.o.z }).y >= 0); g.handle(p.conn, { t: 'nutze', was: 'aufzug', id: 0 }); g.handle(p.conn, { t: 'nutze', was: 'aufzug', id: 999 }); V.zuruecksetzen(); assert.deepEqual(V.stand(), []);
}
if (fehler.length) { console.log(fehler.join('\n')); process.exit(1); }
console.log(`Nahverkehr: 2 Züge (Umlauf ${Math.round(art('bahn')[0].fahrplan.zeit)} s), 1 Fähre (${Math.round(art('faehre')[0].fahrplan.zeit)} s), ${art('aufzug').length} Aufzüge bis ${Math.max(...art('aufzug').map(K => K.plan.hub)).toFixed(0)} m Höhe, alle Ein- und Ausstiege frei`);
