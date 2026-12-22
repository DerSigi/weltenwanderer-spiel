// Lasttest: viele Bots bis zum Sieg, misst Tick-Dauer und Datenmenge pro Client.
// Ein Schritt ist ein Viertel eines Ticks (25 ms), so wie taktgeber() ihn ausführt.
// Start: node tools/test-viele-bots.mjs [Botzahl]
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer, MAX_BOTS } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { makeRng } from '../src/world/noise.js';

const count = Math.min(MAX_BOTS, +(process.argv[2] || 300));
const teile = count > 40 ? 4 : 1;
const world = buildWorld(new Scene(), { collisionOnly: true });
const game = new GameServer(new Collision(world.colliders, world.terrain));
let bytes = 0, msgs = 0;
const host = { send(s) { bytes += s.length; msgs++; } };
let now = 100000;
game.now = () => now;
Math.random = makeRng(77);

const human = game.join(host, 'Host');
game.handle(host, { t: 'settings', teamSize: 1, botCount: count });
assert.equal(game.botCount, count);
game.handle(host, { t: 'settings', botCount: MAX_BOTS + 1 });
assert.equal(game.botCount, count, 'über dem Maximum wird abgelehnt');
game.handle(host, { t: 'start' });
const bots = [...game.players.values()].filter(p => p.bot);
assert.equal(bots.length, count);
assert.equal(new Set(bots.map(b => b.name)).size, count, 'Botnamen sind eindeutig');
human.alive = false; human.inMatch = false; // nur Bots kämpfen

const times = []; bytes = 0; msgs = 0;
let ticks = 0;
const t0 = now;
while (game.phase === 'match' && ticks < 30 * 60 * 10) {
  ticks++;
  for (let teil = 0; teil < teile; teil++) {
    now += 100 / teile;
    const a = performance.now(); game.tick(teil, teile); times.push(performance.now() - a);
  }
}
times.sort((a, b) => a - b);
const secs = (now - t0) / 1000;
const avg = times.reduce((a, b) => a + b, 0) / times.length;
console.log(`${count} Bots · ${ticks} Ticks (${(secs / 60).toFixed(1)} min Spielzeit) · Phase ${game.phase}`);
console.log(`Schritt (${100 / teile} ms): Mittel ${avg.toFixed(2)} ms · 95 % ${times[Math.floor(times.length * .95)].toFixed(2)} ms · max ${times.at(-1).toFixed(2)} ms`);
console.log(`An einen Client: ${(bytes / secs / 1024).toFixed(1)} KB/s · ${(msgs / secs).toFixed(1)} Nachrichten/s`);
assert.equal(game.phase, 'end', 'Match endet mit einem Sieger');
console.log(`Bot-Fähigkeiten (Barriere/Fokus): ${game.skillsUsed || 0}`);
assert(game.skillsUsed > 0, 'Bots setzen Barriere oder Fokus ein');
assert(times[Math.floor(times.length * .95)] < 100 / teile, 'Ein Schritt passt in seine Zeit');
console.log('OK · viele Bots bis zum Sieg');
