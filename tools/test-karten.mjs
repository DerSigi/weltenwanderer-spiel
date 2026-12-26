// Kartenwahl: Host wechselt in der Lobby die Karte, alle bekommen sie (auch Spätbeitreter),
// Runde mit Bots auf jeder Karte, danach zurück zur Lindenau-Insel. Start: node tools/test-karten.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer, LOBBY } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { modusById } from '../src/net/modi.js';
import { heightAt, MAPS, kartenFuer, WORLD_SIZE, MAP_ID, ROADS, pads, setMap } from '../src/world/terrain.js';
import { lootSpots } from '../src/world/lootSpots.js';
import { roadDist } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';

// wie src/net/server.js: je Karte eine Hinderniswelt, Wege/Bauplätze beim Zurückwechseln wiederherstellen
const worlds = new Map();
function collisionFor(map) {
  let w = worlds.get(map);
  if (!w) {
    const world = buildWorld(new Scene(), { collisionOnly: true, map });
    w = { world, col: new Collision(world.colliders, world.terrain, world.instanzen, world.plan?.netz), roads: ROADS.slice(), pads: pads.slice() };
    worlds.set(map, w);
  } else { setMap(map); ROADS.length = 0; ROADS.push(...w.roads); pads.length = 0; pads.push(...w.pads); }
  return w.col;
}

assert.deepEqual(MAPS.map(m => m.id), ['insel', 'fjord', 'mesa', 'delta', 'stadt', 'ahrweiler', 'viertel', 'weisseshaus', 'bank', 'alcatraz', 'louvre', 'wiesn', 'reichstag', 'grandcentral', 'luxor', 'himeji', 'calvarienberg']);
const game = new GameServer(collisionFor('insel'), { collisionFor });
const inbox = (name) => { const list = []; return { name, list, send: s => list.push(JSON.parse(s)) }; };
const host = inbox('Host'), guest = inbox('Gast');
let now = 100000; game.now = () => now;
const tick = () => { now += 100; game.tick(); };
const random = Math.random; Math.random = makeRng(77);
try {
  const h = game.join(host, 'Host'); game.join(guest, 'Gast');
  assert.equal(host.list[0].map, 'insel');
  // Nur der Host darf wechseln, unbekannte IDs fallen auf die Insel zurück
  game.handle(guest, { t: 'settings', map: 'mesa' }); assert.equal(game.map, 'insel');
  game.handle(host, { t: 'settings', map: 'gibtsnicht' }); assert.equal(game.map, 'insel');

  for (const id of ['fjord', 'mesa', 'delta', 'stadt', 'ahrweiler', 'insel']) {
    host.list.length = guest.list.length = 0;
    game.handle(host, { t: 'settings', map: id, teamSize: 1, botCount: 6 });
    assert.equal(game.map, id); assert.equal(MAP_ID, id);
    for (const box of [host, guest]) {
      const m = box.list.find(x => x.t === 'map'); assert.ok(m, box.name + ' bekommt map');
      assert.equal(m.map, id);
      assert.ok(Math.hypot(m.spawn.x - LOBBY.x, m.spawn.z - LOBBY.z) <= LOBBY.r + 3.1, 'Spawn am Übungsplatz');
      assert.ok(heightAt(m.spawn.x, m.spawn.z) > 1.5, 'Spawn an Land');
      assert.equal(box.list.find(x => x.t === 'lobby').map, id);
    }
    // Spätbeitreter bekommt die Karte im welcome
    const late = inbox('Spät'); game.join(late, 'Spät'); assert.equal(late.list[0].map, id); game.leave(late);

    // Kistenplätze: genug Truhen und Munitionskisten auf Land
    const world = worlds.get(id).world;
    const spots = lootSpots(world, { roadDist, heightAt });
    const chests = spots.filter(s => s.kind === 'chest').length, crates = spots.filter(s => s.kind === 'crate').length;
    assert.ok(chests >= 40 && crates >= 25, `${id}: ${chests} Truhen, ${crates} Kisten`);

    for (const box of [host, guest]) game.handle(box, { t: 'karteFertig', map: id }); // beide haben geladen
    game.handle(host, { t: 'start' });
    assert.equal(game.phase, 'match');
    const half = WORLD_SIZE / 2;
    assert.ok(Math.abs(Math.hypot(...game.bus.from) - (half + 20)) < 200, 'Flugroute passt zur Karte');
    assert.ok(game.zone.r <= 900 && game.zone.r >= half, 'Zone deckt die Karte ab');
    const bots = [...game.players.values()].filter(p => p.bot); assert.equal(bots.length, 6);
    for (const b of bots) assert.ok(heightAt(b.ai.dest[0], b.ai.dest[2]) > 1.5, `${id}: Landepunkt an Land`);
    for (let i = 0; i < 600; i++) tick();
    const landed = bots.filter(b => b.alive && !['bus', 'fall', 'glide'].includes(b.state.po));
    assert.ok(landed.length >= 4, `${id}: ${landed.length} Bots gelandet`);
    for (const b of landed) assert.ok(Math.abs(b.state.p[0]) < half && Math.abs(b.state.p[2]) < half);
    const zn = game.zoneNow(); assert.ok(Math.hypot(game.zone.ncx, game.zone.ncz) < half, 'Zonenmitte auf der Karte');
    for (const p of [...game.players.values()]) if (p !== h && p.alive) game.eliminate(p, h, 'stechling');
    for (let i = 0; i < 121; i++) tick();
    assert.equal(game.phase, 'lobby'); assert.equal(game.map, id, 'Karte bleibt nach der Runde gewählt');
    console.log(`${id}: ${world.POIS.length} Orte, ${chests} Truhen, ${crates} Kisten, ${landed.length}/6 Bots gelandet, Zone ${zn.r} m`);
  }
  // Runden-Modi haben eigene Karten, beide Wahlen werden getrennt gemerkt
  const wahl = (o, karte) => { game.handle(host, { t: 'settings', ...o }); assert.equal(game.map, karte, JSON.stringify(o)); assert.equal(MAP_ID, karte); };
  wahl({ spielart: 'dm' }, 'viertel'); wahl({ map: 'bank' }, 'bank'); wahl({ map: 'mesa' }, 'bank'); // große Karte: nur gemerkt
  wahl({ spielart: 'ctf' }, 'bank'); wahl({ spielart: 'bombe' }, 'bank'); wahl({ spielart: 'royale' }, 'mesa');
  wahl({ spielart: 'koth', map: 'louvre' }, 'louvre'); wahl({ spielart: 'royale', map: 'insel' }, 'insel');
  const gast = inbox('Spät'); wahl({ spielart: 'tdm' }, 'louvre'); game.join(gast, 'Spät'); assert.equal(gast.list[0].map, 'louvre'); game.leave(gast); wahl({ spielart: 'royale' }, 'insel');
  // Zufällige Karte: vor jeder Runde neu ausgelost, passend zur Spielart, nie zweimal dieselbe, Start erst wenn alle gebaut haben
  const start = (art) => {
    for (const p of game.players.values()) if (!p.bot) game.handle(p.conn, { t: 'karteFertig', map: game.map }); // die Karte aus der Lobby steht schon
    host.list.length = 0; game.handle(host, { t: 'start' });
    const m = host.list.find(x => x.t === 'map'), id = game.map;
    if (m) {
      assert.equal(game.phase, 'lobby', 'wartet auf die Karte'); game.handle(host, { t: 'settings', map: 'insel' }); assert.ok(game.zufall && game.map === id, 'Wahl während des Baus gesperrt');
      for (let i = 0; i < 5; i++) tick(); assert.equal(game.phase, 'lobby');
      const menschen = [...game.players.values()].filter(p => !p.bot); menschen.forEach((p, i) => { assert.equal(game.phase, 'lobby', 'einer baut noch'); game.handle(p.conn, { t: 'karteFertig', map: id }); if (!i && menschen.length > 1) tick(); }); tick();
    }
    assert.equal(game.phase, 'match'); assert.ok(kartenFuer(modusById(art)).some(k => k.id === id), `${art}: ${id}`); game.backToLobby(); return id;
  };
  for (const art of ['royale', 'bombe']) {
    game.handle(host, { t: 'settings', spielart: art, map: 'zufall', botCount: 0 }); assert.ok(host.list.at(-1).zufall, 'Lobby kennt die Zufallswahl');
    let davor = null; const gesehen = new Set(); for (let i = 0; i < 12; i++) { const id = start(art); assert.notEqual(id, davor); gesehen.add(id); davor = id; }
    assert.ok(gesehen.size >= 3, [...gesehen].join()); assert.ok(host.list.at(-1).zufall, 'bleibt nach der Runde gewählt');
  }
  game.handle(host, { t: 'settings', spielart: 'royale', map: 'fjord' }); assert.ok(!game.zufall); // Wer nie fertig wird, hält die Runde zu mehreren höchstens 90 s auf
  game.gespielt = 'fjord'; game.handle(host, { t: 'settings', map: 'zufall' }); game.handle(host, { t: 'start' }); assert.equal(game.phase, 'lobby'); now += 20000; tick(); assert.equal(game.phase, 'lobby', 'nach 20 s noch nicht'); now += 70000; tick(); assert.equal(game.phase, 'match'); game.backToLobby(); wahl({ map: 'insel' }, 'insel');
  assert.equal(game.map, 'insel'); assert.equal(LOBBY.x, 40); assert.equal(LOBBY.z, 418);
  console.log('OK · Kartenwahl, Spätbeitritt, Beute, Bots, Zone und Rückkehr zur Lindenau-Insel');
} finally { Math.random = random; }
