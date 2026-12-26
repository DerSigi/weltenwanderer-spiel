// Rüstung auf dem Server (src/game/ruestung.js, src/net/ruesten.js): anlegen, Treffer, Reparatur, ablegen, weitergeben, Beute. Start mit node tools/test-ruestung.mjs
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { RUESTUNG, abgefangen, guete, ruestungsTeil, zufallsRuestung } from '../src/game/ruestung.js';
import { legeAn, GEBEN_WEIT } from '../src/net/ruesten.js';

// Regeln
assert.equal(abgefangen({ weste: { r: 'weste1', h: 50 } }, 40, false), 6); assert.equal(abgefangen({ weste: { r: 'weste1', h: 50 } }, 40, true), 0, 'Weste schützt den Kopf nicht'); assert.equal(abgefangen({ weste: { r: 'weste3', h: 5 } }, 100, false), 5, 'nicht mehr als noch da ist');
assert.equal(abgefangen(null, 40, false), 0); assert.equal(abgefangen({}, 40, true), 0); assert.ok(guete({ r: 'weste3', h: 120 }) > guete({ r: 'weste2', h: 80 }) && guete({ r: 'weste1', h: 0 }) === 0);
assert.deepEqual(ruestungsTeil('weste2'), { r: 'weste2', h: 80 }); assert.deepEqual(ruestungsTeil('weste2', 9999), { r: 'weste2', h: 80 }); assert.equal(ruestungsTeil('constructor'), null); for (let i = 0; i < 50; i++) assert.equal(zufallsRuestung(Math.random, 'epic').r.at(-1), '3');

const game = new GameServer(), conn = () => ({ inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } }), [a, b, c] = [conn(), conn(), conn()]; [a, b, c].forEach((k, i) => game.join(k, 'ABC'[i]));
game.handle(a, { t: 'settings', teamSize: 2 }); game.handle(a, { t: 'start' }); const [A, B, C] = [a, b, c].map(k => k.player); A.team = 1; B.team = 2; C.team = 2; // A gegen B und C
const steh = (p, x) => { p.state = { p: [x, 0, 0], y: 0, inv: [] }; }; steh(A, 0); steh(B, 10); steh(C, 12);
const hp = (id) => a.inbox.filter(m => m.t === 'hp' && m.id === id).at(-1), ruest = (id) => a.inbox.filter(m => m.t === 'ruest' && m.id === id).at(-1)?.r, triff = (dmg, head) => game.handle(a, { t: 'hit', target: B.id, dmg, w: 'stechling', head });
// Anlegen über das Aufheben
const it = game.addItem({ k: 'r', r: 'weste2', h: 80, x: 10, y: 0, z: 0 }); game.handle(b, { t: 'pickup', id: it.id }); assert.deepEqual(ruest(B.id), { weste: { r: 'weste2', h: 80 } }); assert.ok(b.inbox.some(m => m.t === 'got' && m.item.r === 'weste2'));
// Erst der Schild, dann die Rüstung, dann das Leben
B.shield = 20; triff(20); assert.deepEqual([B.hp, B.shield, B.ruest.weste.h], [100, 0, 80]); B.shield = 10; triff(20); assert.deepEqual([B.hp, B.shield, B.ruest.weste.h], [92, 0, 78], '10 über dem Schild, davon 2 in die Weste'); assert.deepEqual([hp(B.id).ab, hp(B.id).rh], [2, [78, 0]]);
B.bleed = { light: false, heavy: false }; B.hp = 100; legeAn(game, B, { k: 'r', r: 'helm1', h: 3 }); triff(25, true); assert.deepEqual([B.hp, B.ruest.helm.h, hp(B.id).rb], [100 - (25 - 3), 0, 'helm'], 'Helm zerstört'); B.hp = 100; triff(25, true); assert.equal(B.hp, 75, 'zerstörter Helm schützt nicht mehr');
// Sturz und Gas gehen vorbei
B.hp = 100; { const h = B.ruest.weste.h; game.handle(b, { t: 'fall', dmg: 10 }); assert.equal(B.ruest.weste.h, h, 'Sturz trifft die Weste nicht'); }
// Reparatursatz
B.ruest.weste.h = 10; game.handle(b, { t: 'heal', kind: 'flick' }); assert.deepEqual([B.ruest.weste.h, B.ruest.helm.h], [50, 20]);
// Neues Teil verdrängt das alte
a.inbox.length = 0; legeAn(game, B, { k: 'r', r: 'weste3', h: 120 }); assert.deepEqual(a.inbox.filter(m => m.t === 'items').map(m => [m.items[0].r, m.items[0].h]), [['weste2', 50]]);
// Ablegen: die Haltbarkeit kommt vom Server, nicht aus der Nachricht
game.handle(b, { t: 'drop', k: 'r', teil: 'weste', r: 'weste3', h: 9999, x: 1, y: 0, z: 1 }); { const g = a.inbox.filter(m => m.t === 'items').at(-1).items[0]; assert.deepEqual([g.k, g.r, g.h], ['r', 'weste3', 120]); } assert.ok(!B.ruest.weste); a.inbox.length = 0; game.handle(b, { t: 'drop', k: 'r', teil: 'weste', x: 1, y: 0, z: 1 }); assert.equal(a.inbox.filter(m => m.t === 'items').length, 0, 'nicht zweimal');
// Weitergeben: nah, zu weit, falsches Team
c.inbox.length = 0; game.handle(b, { t: 'gib', an: C.id, k: 'a', a: '9mm', n: 30 }); assert.deepEqual(c.inbox.filter(m => m.t === 'got').map(m => [m.item.k, m.item.n]), [['a', 30]]); assert.equal(c.inbox.find(m => m.t === 'gegeben').von, B.id);
game.handle(b, { t: 'gib', an: C.id, k: 'r', teil: 'helm' }); assert.equal(C.ruest.helm.h, 20); assert.ok(!B.ruest.helm);
c.inbox.length = 0; steh(C, 10 + GEBEN_WEIT + 1); game.handle(b, { t: 'gib', an: C.id, k: 'a', a: '9mm', n: 30 }); assert.ok(!c.inbox.some(m => m.t === 'got') && c.inbox.some(m => m.t === 'items'), 'zu weit weg: liegt am Boden');
steh(A, 10); a.inbox.length = 0; game.handle(b, { t: 'gib', an: A.id, k: 'a', a: '9mm', n: 30 }); assert.ok(!a.inbox.some(m => m.t === 'got'), 'Gegner bekommen nichts');
console.log('Rüstung: alles in Ordnung'); process.exit(0);
