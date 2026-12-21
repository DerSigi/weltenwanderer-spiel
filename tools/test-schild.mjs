// Schild und Versorgungspakete auf dem Server (src/game/field/vitals.mjs). Start mit node tools/test-schild.mjs
import assert from 'node:assert/strict';
import { GameServer, MEDS } from '../src/net/gamelogic.js';

const game = new GameServer(); // ohne Kollision: keine Bots
const conn = (name) => ({ name, inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } });
const [a, b] = ['A', 'B'].map(conn);
for (const cn of [a, b]) game.join(cn, cn.name);
game.handle(a, { t: 'settings', teamSize: 1 });
game.handle(a, { t: 'start' });
const A = a.player, B = b.player;
const lastHp = (id) => a.inbox.filter(m => m.t === 'hp' && m.id === id).at(-1);
assert.equal(MEDS.supply.max, 5);
assert.deepEqual([B.hp, B.shield], [100, 0], 'Rundenstart ohne Schild');

// Versorgungspaket bei vollem Leben: alles in den Schild
game.handle(b, { t: 'heal', kind: 'supply' });
assert.deepEqual([B.hp, B.shield], [100, 50]);
assert.equal(lastHp(B.id).sh, 50);

// Treffer geht zuerst in den Schild, ohne Blutung
game.handle(a, { t: 'hit', target: B.id, dmg: 30, w: 'stechling' });
assert.deepEqual([B.hp, B.shield], [100, 20]);
assert.ok(!B.bleed.light && !B.bleed.heavy, 'Schildtreffer blutet nicht');
// Überschuss geht aufs Leben, Schildbruch wird gemeldet
game.handle(a, { t: 'hit', target: B.id, dmg: 30, w: 'stechling' });
assert.deepEqual([B.hp, B.shield], [90, 0]);
assert.equal(lastHp(B.id).br, 1);

// Paket bei 90 Leben: +10 Leben, +40 Schild
game.handle(b, { t: 'heal', kind: 'supply' });
assert.deepEqual([B.hp, B.shield], [100, 40]);

// Zone und Blutung gehen am Schild vorbei
game.damage(B, 6, null, null, false);
assert.deepEqual([B.hp, B.shield], [94, 40]);
B.bleedTick = true; game.damage(B, 3, A, 'stechling', false); B.bleedTick = false;
assert.deepEqual([B.hp, B.shield], [91, 40]);

// Glutregen (Gadget) wird vom Schild abgefangen
game.damage(B, 25, A, 'glutregen', false);
assert.deepEqual([B.hp, B.shield], [91, 15]);

// Tödlicher Treffer durch den Schild
game.handle(a, { t: 'hit', target: B.id, dmg: 200, w: 'stechling' });
assert.equal(B.alive, false);
assert.equal(game.phase, 'end');

// Neue Runde: Schild wieder 0
game.backToLobby();
assert.deepEqual([B.hp, B.shield], [100, 0]);
console.log('OK · Schild, Versorgungspakete, Zone/Blutung am Schild vorbei, Rundenwechsel');
process.exit(0);
