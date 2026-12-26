// Türen, Winden, Seilrutschen und Glocken auf allen Karten:  node tools/test-interaktiv.mjs [karte …]
// Zu heißt zu (Laufen und Schüsse), offen heißt frei, Ausstiege sind begehbar, der Server prüft jeden Handgriff, Bots öffnen Türen.
import './probe.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js';
import { heightAt, MAPS } from '../src/world/terrain.js';
import { SEIL_HANG, seilHoehe } from '../src/world/interaktiv.js';
import { GRIFF_WEITE } from '../src/world/tueren.js';
import { Collision } from '../src/game/collision.js';
import { GameServer } from '../src/net/gamelogic.js';
import { updateBots } from '../src/net/bots.js';

const karten = process.argv.slice(2);
if (!karten.length) { // je Karte ein eigener Prozess, das Gelände ist global
  const codes = await Promise.all(MAPS.map(m => new Promise(f => spawn(process.execPath, [fileURLToPath(import.meta.url), m.id], { stdio: 'inherit' }).on('close', f))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const map = karten[0], w = buildWorld(new Scene(), { collisionOnly: true, map }), col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan?.netz), T = col.tueren, I = w.interaktiv;
const fuss = new Vector3(); let zeit = 1e6; T.jetzt = () => zeit;
const boden = (x, y, z) => Math.max(heightAt(x, z), col.floorBelow(x, y + 0.5, z, 1.4) ?? -Infinity);
/** Läuft quer durch die Öffnung (von seite aus, Start im Abstand ab) und meldet, wie weit man auf der anderen Seite kommt. mitte = zur Türmitte halten. */
function durch(t, seite, quer = 0, { welt = col, ab = 1.5, mitte = false } = {}) {
  const c = Math.cos(t.ry), s = Math.sin(t.ry), nx = s * seite, nz = c * seite, p = new Vector3(t.x + nx * ab + quer * c, 0, t.z + nz * ab - quer * s); p.y = boden(p.x, t.y + 0.3, p.z);
  for (let i = 0; i < 90; i++) {
    if (mitte && Math.abs(p.y - t.y) > 0.5 && (p.x - t.x) * nx + (p.z - t.z) * nz > 0) return -ab; // Treppenloch oder Stufen vor der Tür: näher anfangen
    if (mitte) { const k = Math.max(-0.03, Math.min(0.03, (t.x - p.x) * c - (t.z - p.z) * s)); p.x += k * c; p.z -= k * s; }
    p.x -= nx * 0.05; p.z -= nz * 0.05; p.y = boden(p.x, p.y, p.z); fuss.set(p.x, p.y + 0.47, p.z); const r = welt.capsule(fuss, 1.33, 0.35); p.x += r.dx; p.z += r.dz; } // Stufen bis 0,47 m wie im Spiel
  return -((p.x - t.x) * nx + (p.z - t.z) * nz);
}

/** Steht man am Startpunkt frei? In einem Möbelstück entscheidet sonst der Zufall, zu welcher Seite man herausrutscht. */
function startFrei(welt, t, seite, ab) { const x = t.x + Math.sin(t.ry) * seite * ab, z = t.z + Math.cos(t.ry) * seite * ab, r = welt.capsule(fuss.set(x, boden(x, t.y + 0.3, z) + 0.47, z), 1.33, 0.35); return Math.hypot(r.dx, r.dz) < 0.02; }

let n = 0;
if (w.instanzen) { // Stadtkarten: zehntausende Türen, aber jeder Haustyp ist gleich gebaut. Jede Tür jedes Haustyps einmal.
  // In eingerichteten Häusern stehen Möbel und Wände nah an der Tür: offen heißt hier, sie versperrt nichts, was ohne sie frei wäre.
  const ohne = col.ohneTueren(), da = new Set(); let id = 0;
  for (const o of w.instanzen) for (let k = 0; k < (o.typ.daten.tueren || []).length; k++, id++) {
    if (da.has(o.typ.id + k)) continue; da.add(o.typ.id + k); const t = T.liste[id], ort = `${map} ${o.typ.id} Tür ${k} bei ${t.x.toFixed(1)}, ${t.y.toFixed(1)}, ${t.z.toFixed(1)}`; let seiten = 0;
    for (const seite of [1, -1]) {
      let ab, frei = 0; T.zuruecksetzen(); for (const streng of [true, false]) { for (ab = 1.5; ab > 0.55; ab -= 0.3) if ((!streng || startFrei(ohne, t, seite, ab)) && (frei = durch(t, seite, 0, { welt: ohne, ab, mitte: true })) > 0.4) break; if (frei > 0.4) break; }
      if (frei <= 0.4) continue; seiten++; const opt = { ab, mitte: true };
      if (durch(t, seite, 0, opt) >= 0) assert.fail(ort + ': zu, aber man kommt durch');
      for (const auf of [1, -1]) { T.setze(id, auf); zeit += 5000; const d = durch(t, seite, 0, opt); assert.ok(d > Math.min(1, frei - 0.15), `${ort}: offen (${auf}), aber versperrt von Seite ${seite}: ${d.toFixed(2)} statt ${frei.toFixed(2)}`); n++; }
    }
    assert.ok(seiten, ort + ': auch ohne Tür von keiner Seite begehbar');
    for (const [gx, gz] of t.griffe) assert.ok(T.naechste(gx, t.y, gz) >= 0, ort + ': Griff unerreichbar');
  }
  assert.equal(id, T.liste.length, 'Reihenfolge der Türen');
} else T.liste.forEach((t, id) => {
  const s = Math.sin(t.ry), c = Math.cos(t.ry), ort = `${map} Tür ${id} (${t.typ}) bei ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`;
  for (const q of t.fluegel === 2 ? [-t.b / 4, t.b / 4] : [0]) for (const seite of [1, -1]) {
    const von = new Vector3(t.x + s * seite * 1.2 + q * c, t.y + 1.3, t.z + c * seite * 1.2 - q * s), dir = new Vector3(-s * seite, 0, -c * seite);
    T.zuruecksetzen(); assert.ok(durch(t, seite, q) < 0, ort + ': zu, aber man kommt durch');
    const h = col.raycast(von, dir, 2); assert.ok(h && h.tuer === id && Math.abs(h.distance - 1.15) < 0.02 && h.face.normal.dot(dir) < -0.99, ort + ': Schuss geht durch die geschlossene Tür');
    for (const auf of [1, -1]) {
      T.setze(id, auf); assert.ok(durch(t, seite, q) > 1, `${ort}: offen (${auf}), aber versperrt von Seite ${seite}: ${durch(t, seite, q).toFixed(2)}`); // noch in Bewegung
      zeit += 5000; const d = durch(t, seite, q); assert.ok(d > 1, `${ort}: offen (${auf}), aber versperrt von Seite ${seite}: ${d.toFixed(2)}`);
      const f = col.raycast(von, dir, 2); assert.ok(!f || f.tuer == null, ort + ': Schuss trifft offene Tür'); n++;
    }
  }
  for (const [gx, gz] of t.griffe) assert.ok(T.naechste(gx, t.y, gz) >= 0, ort + ': Griff unerreichbar');
});
T.zuruecksetzen();
const frei = (p, was) => { const v = new Vector3(p[0], p[1] + 0.02, p[2]), r = col.capsule(v, 1.8, 0.35); assert.ok(Math.hypot(r.dx, r.dy, r.dz) < 0.05, `${map} ${was}: Ausstieg steckt fest bei ${p.map(x => x.toFixed(1))} (${r.dx.toFixed(2)}, ${r.dy.toFixed(2)}, ${r.dz.toFixed(2)})`); };
for (const s of I.winden) {
  frei(s.aus, 'Winde oben'); assert.ok(Math.abs((col.floorBelow(s.aus[0], s.aus[1] + 0.5, s.aus[2], 1) ?? -99) - s.aus[1]) < 0.15, map + ' Winde: oben kein Boden');
  const x = s.oben[0] + s.dx * 0.3, z = s.oben[2] + s.dz * 0.3; frei([x, s.fuss + 0.1, z], 'Winde unten');
  for (let y = s.fuss + 0.3; y < s.aus[1] + 1.2; y += 0.4) frei([x, y, z], 'Winde unterwegs');
}
for (const s of I.rutschen) {
  frei(s.oben, 'Seilrutsche oben'); assert.ok(Math.abs((col.floorBelow(s.oben[0], s.oben[1] + 0.5, s.oben[2], 1) ?? -99) - s.oben[1]) < 0.15, map + ' Seilrutsche: oben kein Boden');
  frei([s.unten[0], heightAt(s.unten[0], s.unten[2]) + 0.05, s.unten[2]], 'Seilrutsche unten');
  for (let d = 3; d < s.len - 1.5; d += 1.5) { const k = d / s.len; frei([s.a[0] + s.dx * d, seilHoehe(s, k) - SEIL_HANG, s.a[2] + s.dz * d], 'Seilrutsche nach ' + d + ' m'); assert.ok(seilHoehe(s, k) - SEIL_HANG > heightAt(s.a[0] + s.dx * d, s.a[2] + s.dz * d), map + ' Seilrutsche schleift am Boden'); }
}
// Ahrweiler hat offene Durchgänge statt Türen (dafür tools/test-ahrweiler.mjs)
if (!T.liste.length) { console.log(`OK · ${map}: keine Türen`); process.exit(0); }
// Server
const g = new GameServer(col); let now = 1e6; g.now = () => now; g.map = map; const post = [], conn = { send: s => post.push(JSON.parse(s)) }, conn2 = { send() {} };
const p = g.join(conn, 'A'), o = g.join(conn2, 'B'); assert.deepEqual(post[0].tueren, []);
const id = T.liste.findIndex(t => t.typ === 'haus'), t = T.liste[id], s = Math.sin(t.ry), c = Math.cos(t.ry), stell = (q, d) => { q.state = { p: [t.x + s * d, t.y, t.z + c * d], po: 'idle' }; }, los = () => { now += 300; zeit += 5000; g.handle(conn, { t: 'nutze', was: 'tuer', id }); };
stell(p, 8); stell(o, 30); los(); assert.equal(T.zustand[id], 0, 'aus 8 m Entfernung');
stell(p, 1.2); los(); assert.equal(T.zustand[id], -1, 'schwingt vom Öffnenden weg'); assert.ok(post.some(m => m.t === 'tuer' && m.id === id && m.z === -1 && m.by === p.id));
g.handle(conn, { t: 'nutze', was: 'tuer', id }); assert.equal(T.zustand[id], -1, 'zu schnell hintereinander');
stell(o, 0); los(); assert.equal(T.zustand[id], -1, 'B steht in der Tür'); stell(o, 30); los(); assert.equal(T.zustand[id], 0); stell(p, -1.2); los(); assert.equal(T.zustand[id], 1);
const spaet = []; g.join({ send: m => spaet.push(JSON.parse(m)) }, 'C'); assert.deepEqual(spaet[0].tueren, [[id, 1]], 'später Beitritt sieht offene Türen');
for (const boese of [{}, { id: -1 }, { id: 1e9 }, { id: 'x' }, { was: 'glocke', id: 99 }, { was: 'tuer', id: NaN }]) { now += 300; g.handle(conn, { t: 'nutze', was: 'tuer', ...boese }); }
if (I.glocken.length) { now += 300; p.state.p = I.glocken[0]; g.handle(conn, { t: 'nutze', was: 'glocke', id: 0 }); assert.ok(post.some(m => m.t === 'glocke')); }
g.backToLobby(); assert.deepEqual(T.offene(), [], 'neue Runde: alles zu');
// Bot läuft auf eine geschlossene Tür zu, öffnet sie und geht hindurch
g.handle(conn, { t: 'settings', teamSize: 1, botCount: 1 }); g.handle(conn, { t: 'start' }); const bot = [...g.players.values()].find(b => b.bot);
for (const q of g.players.values()) if (q !== bot) { q.state = { p: [3000, -50, 0], po: 'idle' }; q.alive = q === p; }
bot.state.p = [t.x - s * 1.6, boden(t.x - s * 1.6, t.y + 0.3, t.z - c * 1.6), t.z - c * 1.6]; bot.state.po = 'idle'; bot.ai.w = bot.state.w = 'grenzer'; bot.state.inv = [{ w: 'grenzer', m: 30 }, null]; const hinter = [t.x + s * 4, t.z + c * 4];
g.zone = { ...g.zone, cx: t.x, cz: t.z, ncx: t.x, ncz: t.z, r: 900, nr: 900, waitEnd: Infinity, shrinkEnd: Infinity }; g.lastBotTick = now; let weit = -9, war = false; // war: die Tür stand offen (mancher Bot macht sie hinter sich zu)
const N = col.navi; let drueben = -1; // Stadt: Bots folgen dem Wegenetz, Ziel ist der nächste Netzpunkt hinter der Tür
if (N) for (let i = 0, bd = 9; i < N.p.length / 3; i++) { const dx = N.p[i * 3] - t.x, dz = N.p[i * 3 + 2] - t.z, d = Math.hypot(dx, dz); if (Math.abs(N.p[i * 3 + 1] - t.y) < 0.5 && dx * s + dz * c > 0.9 && d < bd) { bd = d; drueben = i; } }
for (let i = 0; i < 40; i++) { now += 100; zeit += 100; bot.ai.sucheAb = bot.ai.hoerAb = bot.ai.suche = now + 9e4; bot.ai.sucheWeit = 999; bot.ai.plan = { p: N ? N.punkt(drueben) : [hinter[0], boden(hinter[0], t.y + 0.3, hinter[1]), hinter[1]], bis: now + 9e4, art: 'weg', nah: 0.25 }; updateBots(g, now); war ||= T.zustand[id] !== 0; weit = Math.max(weit, (bot.state.p[0] - t.x) * s + (bot.state.p[2] - t.z) * c); }
assert.ok(war && weit > 0.8, `${map}: Bot kommt nicht durch die Tür (Zustand ${T.zustand[id]}, ${weit.toFixed(2)} m)`);
console.log(`OK · ${map}: ${T.liste.length} Türen (${n} Durchgänge), ${I.winden.length} Winden, ${I.rutschen.length} Seilrutschen, ${I.glocken.length} Glocken, Server und Bots`);
