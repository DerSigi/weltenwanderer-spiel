// Viele Bots in den Runden-Modi auf den kleinen Karten: läuft die Runde zu Ende, bleiben alle auf der Karte, wie lange dauert ein Schritt?
// Start: node tools/test-viele-bots-orte.mjs [Karte] [Spielart] [Botzahl]
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { extraMap } from '../src/world/terrain.js';
import { modusById } from '../src/net/modi.js';
import { makeRng } from '../src/world/noise.js';

const [karte = 'bank', art = 'dm', n = '100'] = process.argv.slice(2), zahl = +n;
const collisionFor = (map) => { const w = buildWorld(new Scene(), { collisionOnly: true, map }); return new Collision(w.colliders, w.terrain, w.instanzen, w.plan?.netz); };
const game = new GameServer(collisionFor(karte), { collisionFor }), post = [], host = { send: s => { if (post.length < 5e5) post.push(JSON.parse(s).t); } }; let now = 1e6; game.now = () => now; Math.random = makeRng(+process.env.SEED || 77);
game.join(host, 'Host'); game.handle(host, { t: 'settings', map: karte, spielart: art, botCount: zahl }); assert.equal(game.map, karte); assert.equal(game.botCount, zahl);
for (let i = 0; i < 40; i++) { now += 100; game.tick(); } // Wegenetz entsteht in der Lobby
game.handle(host, { t: 'start' }); const bots = [...game.players.values()].filter(p => p.bot), soll = modusById(art).plaetze ? modusById(art).plaetze - 1 : zahl; assert.equal(bots.length, soll, 'Botzahl'); assert.equal(new Set(bots.map(b => b.name)).size, soll, 'Namen eindeutig');
assert.equal(game.arenaBots(), soll); const teile = soll > 40 ? 4 : 1, zeiten = [], a = extraMap().arena; let ticks = 0;
while (game.phase === 'match' && ticks++ < 18000) {
  for (let t = 0; t < teile; t++) { now += 100 / teile; const s = performance.now(); game.tick(t, teile); zeiten.push(performance.now() - s); }
  if (ticks % 50 === 0) for (const b of bots) if (b.alive) assert(Math.abs(b.state.p[0]) <= a.grenze + 1 && Math.abs(b.state.p[2]) <= a.grenze + 1 && b.state.p[1] > -1, `${b.name} außerhalb: ${b.state.p}`);
}
const mittel = zeiten.reduce((x, y) => x + y, 0) / zeiten.length; zeiten.sort((x, y) => x - y); const p95 = zeiten[Math.floor(zeiten.length * 0.95)];
console.log(`${karte} ${art}, ${soll} Bots: ${(ticks / 600).toFixed(1)} min, ${post.filter(t => t === 'kill').length} Abschüsse, Schritt (${100 / teile} ms) Mittel ${mittel.toFixed(1)} ms, 95 % ${p95.toFixed(1)} ms, max ${zeiten.at(-1).toFixed(0)} ms`);
assert.notEqual(game.phase, 'match', 'Runde endet'); assert(mittel < 60 / teile, 'Der Host schafft die Bots dauerhaft'); // Spitzen beim gemeinsamen Losplanen dürfen länger dauern
console.log('OK');
