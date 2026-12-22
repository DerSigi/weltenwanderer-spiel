// Stadtkarte Eisenhafen: Häuser, Türen, Kisten, Wegenetz und Häuserkampf der Bots. Start: node tools/test-stadt.mjs [Botzahl]
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt, LOBBY } from '../src/world/terrain.js';
import { kistenUmfeld } from '../src/world/kistenRaster.js';
import { lootSpots } from '../src/world/lootSpots.js';
import { makeRng } from '../src/world/noise.js';

Math.random = makeRng(77);
const world = buildWorld(new Scene(), { collisionOnly: true, map: 'stadt' });
const col = new Collision(world.colliders, world.terrain, world.instanzen, world.plan.netz), offen = col.ohneTueren(), v = new Vector3();
const E = world.plan.ebene;

// Straßen, Gehwege, Häuser und Türen
assert.ok(world.grundrisse.length > 1000, world.grundrisse.length + ' Häuser');
for (const [x, z] of world.plan.netz.punkte) assert.ok(heightAt(x, z) >= E - 0.01 && heightAt(x, z) < E + 0.2, `Weg an Land bei ${x}/${z}`);
assert.ok(col.capsule(v.set(LOBBY.x, heightAt(LOBBY.x, LOBBY.z) + 0.02, LOBBY.z), 1.8, 0.4).dx === 0, 'Übungsplatz ist frei');
for (const t of world.interaktiv.tueren.liste.filter((_, i) => i % 97 === 0)) assert.ok(!offen.raycast(v.set(t.x + Math.sin(t.ry) * 0.4, t.y + 1, t.z + Math.cos(t.ry) * 0.4), new Vector3(-Math.sin(t.ry), 0, -Math.cos(t.ry)), 0.8), `Türöffnung frei bei ${t.x}/${t.y}/${t.z}`);

// Türflügel: geschlossen halten sie Schüsse auf
for (const t of world.interaktiv.tueren.liste.filter((_, i) => i % 97 === 0)) assert.ok(col.raycast(v.set(t.x + Math.sin(t.ry) * 0.4, t.y + 1, t.z + Math.cos(t.ry) * 0.4), new Vector3(-Math.sin(t.ry), 0, -Math.cos(t.ry)), 0.8)?.tuer != null, `Tür zu bei ${t.x}/${t.y}/${t.z}`);

// Kisten: genug, nie in Wänden und auf festem Boden
const spots = lootSpots(world, {}), schlecht = spots.filter(({ cands }) => cands.every(c => { const f = col.floorBelow(c.x, c.y + 0.5, c.z, 1), k = col.capsule(v.set(c.x, c.y + 0.03, c.z), 0.9, 0.3); return f == null || Math.abs(f - c.y) > 0.25 || Math.hypot(k.dx, k.dz) > 0.02; })).length;
assert.ok(spots.length > 12000 && schlecht < spots.length * 0.02, `${schlecht} von ${spots.length} Kisten stehen schlecht`);

// Offene Rohbauten: Beim Eintreten und auf dem Weg zum Dach bleibt der ganze Bau im Sichtbereich.
const bauten = world.instanzen.filter(i => i.typ.id === 'rohbau');
assert.ok(bauten.length);
const umfeld = kistenUmfeld(col.kisten, () => {});
for (const i of bauten) {
  const [b, t] = i.typ.daten.masse, dx = (i.rot % 2 ? t : b) / 2, dz = (i.rot % 2 ? b : t) / 2;
  const kisten = col.kisten.filter(k => Math.abs(k.x - i.x) < dx && Math.abs(k.z - i.z) < dz);
  assert.ok(kisten.length > 0);
  const dach = Math.max(...kisten.map(k => k.y));
  for (const [x, z] of [[i.x - dx - 4, i.z - dz], [i.x, i.z], [i.x + dx, i.z + dz]]) {
    const nah = umfeld.bei(x, z);
    for (const k of kisten) {
      assert.ok(nah.includes(k) && Math.hypot(k.x - x, k.z - z) < k.weit, k.cid + ' beim Betreten');
      assert.ok(Math.max(k.y - i.y, dach - k.y) < k.hoch, k.cid + ' beim Etagenwechsel');
    }
  }
}
assert.ok(col.kisten.some(k => k.weit === 32 && k.hoch === 7), 'geschlossene Zimmer behalten die kurze Sichtweite');

// Räume: Wohnungen, Läden, Büros, Lager und Hotel kommen mit ihren Nebenräumen vor
const arten = {}, gesehen = new Set();
for (const o of world.instanzen) { const D = o.typ?.daten; if (!D?.raeume || gesehen.has(o.typ.id)) continue; gesehen.add(o.typ.id); for (const r of D.raeume) arten[r.art] = (arten[r.art] || 0) + 1; }
for (const a of ['flur', 'diele', 'wohn', 'schlaf', 'kueche', 'bad', 'wc', 'buero', 'konferenz', 'laden', 'lager', 'hotel']) assert.ok(arten[a] > 0, `Raumart ${a} kommt vor`);

// Wegenetz: jeder Haustyp einmal ganz abgelaufen, dann Wege quer durch die Stadt in zufällige Zimmer
const N = col.navi, typen = new Set(); let kanten = 0, eng = 0;
for (const h of N.haeuser) {
  if (typen.has(h.art)) continue; typen.add(h.art);
  for (let i = h.von; i < h.bis; i++) for (let q = N.start[i]; q < N.start[i + 1]; q++) { const k = N.nachbar[q]; if (k < i || N.haus[k] !== N.haus[i]) continue; kanten++; if (!N.frei(i, k)) { eng++; assert.ok(/^eng/.test(N.grund), `${h.art}: Weg ${N.punkt(i)} → ${N.punkt(k)}: ${N.grund}`); } }
}
assert.ok(eng < kanten * 0.02, `${eng} von ${kanten} Wegen in Häusern sind eng`);
const start = N.naechster(LOBBY.x, heightAt(LOBBY.x, LOBBY.z), LOBBY.z, { weit: 6 }); let da = 0;
for (let i = 0; i < 300; i++) { const h = N.haeuser[(i * 37) % N.haeuser.length]; if (N.weg(start, h.von + (i * 71) % (h.bis - h.von))) da++; }
assert.ok(da >= 294, `${da} von 300 Zimmern erreichbar`);
console.log(`${world.grundrisse.length} Häuser · ${col.tueren.liste.length} Türen · ${spots.length} Kisten · ${N.anzahl} Wegpunkte · ${da}/300 Zimmer erreichbar`);

// Runde mit vielen Bots: sie gehen in Häuser, steigen Treppen, stecken nicht in Wänden und kämpfen bis zum Sieg
const count = +(process.argv[2] || 60), game = new GameServer(col); let now = 100000; game.now = () => now;
const human = game.join({ send() {} }, 'Host'); game.handle(human.conn, { t: 'settings', teamSize: 1, botCount: count }); game.handle(human.conn, { t: 'start' }); human.alive = human.inMatch = false;
const zeiten = []; let boden = 0, innen = 0, oben = 0, wand = 0, sprung = 0, nah = 0, tode = 0; const alt = new Map(), luft = new Map(), schaden = game.eliminate.bind(game);
game.eliminate = (p, by, ...r) => { if (by?.state?.p && p.state?.p) { tode++; if (Math.hypot(...by.state.p.map((q, i) => q - p.state.p[i])) < 20) nah++; } return schaden(p, by, ...r); };
for (let i = 0; game.phase === 'match' && i < 14000; i++) {
  for (let k = 0; k < 4; k++) { now += 25; const a = performance.now(); game.tick(k, 4); zeiten.push(performance.now() - a); } // Viertelschritte alle 25 ms wie im Server (taktgeber)
  for (const b of game.players.values()) if (b.bot && (b.sitz || b.state.lu || ['seil', 'fall', 'glide'].includes(b.state.po))) luft.set(b.id, i); // Wurfanker, Sprungplatte, Fahrzeug und der Gleiter nach dem Absprung aus dem Hubschrauber dürfen weiter kommen
  if (i % 10) continue;
  for (const b of game.players.values()) {
    if (!b.bot || !b.alive || b.down || ['bus', 'fall', 'glide'].includes(b.state.po)) continue; const [x, y, z] = b.state.p, w = alt.get(b.id); boden++;
    if (world.plan.grundriss(x, z)) innen++; if (y > E + 2.5) oben++; const k = col.capsule(v.set(x, y + 0.03, z), 1.7, 0.2); if (Math.hypot(k.dx, k.dz) > 0.12) wand++;
    if (w && Math.hypot(x - w[0], z - w[2]) > 9.5 && !(luft.get(b.id) > i - 12)) sprung++; alt.set(b.id, [x, y, z]);
  }
}
zeiten.sort((a, b) => a - b); const pro = (n) => (100 * n / boden).toFixed(1) + ' %';
console.log(`${count} Bots · ${(zeiten.length / 2400).toFixed(1)} min · Phase ${game.phase} · Schritt (25 ms) Mittel ${(zeiten.reduce((a, b) => a + b, 0) / zeiten.length).toFixed(2)} ms, 95 % ${zeiten[Math.floor(zeiten.length * 0.95)].toFixed(2)} ms, max ${zeiten.at(-1).toFixed(1)} ms`);
console.log(`in Häusern ${pro(innen)} · über dem Erdgeschoss ${pro(oben)} · in Wänden ${pro(wand)} · ${tode} Ausschaltungen, davon ${nah} unter 20 m`);
assert.equal(game.phase, 'end', 'Match endet mit einem Sieger'); assert.ok(innen > boden * 0.25, 'Bots kämpfen in Häusern'); assert.ok(oben > boden * 0.08, 'Bots nutzen Treppen');
assert.ok(wand < boden * 0.02, 'Bots stecken nicht in Wänden'); assert.equal(sprung, 0, 'Bots springen nicht'); assert.ok(zeiten[Math.floor(zeiten.length * 0.95)] < 25, 'ein Schritt bleibt unter 25 ms');
const auf = col.tueren.offene().length; assert.ok(auf > count, `${auf} Türen von Bots geöffnet`); console.log(auf, 'Türen geöffnet');
console.log('OK · Stadtkarte');
