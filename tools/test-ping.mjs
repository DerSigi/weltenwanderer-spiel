// Team-Pings: nur das eigene Team erhält Markierungen. Start mit node tools/test-ping.mjs
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';

const game = new GameServer(); // ohne Kollision: keine Bots
const conn = (name) => ({ name, inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } });
const [a, b, c] = ['A', 'B', 'C'].map(conn);
const pings = (cn) => cn.inbox.filter(m => m.t === 'ping' || m.t === 'unping');
const reset = () => [a, b, c].forEach(cn => cn.inbox.length = 0);
for (const cn of [a, b, c]) game.join(cn, cn.name);
game.handle(a, { t: 'settings', teamSize: 2 });
game.handle(a, { t: 'team', team: 1 }); game.handle(b, { t: 'team', team: 1 }); game.handle(c, { t: 'team', team: 2 });

// In der Lobby gibt es keine Markierungen
game.handle(a, { t: 'ping', x: 10, y: 5, z: 20 });
assert.equal(pings(a).length + pings(b).length + pings(c).length, 0);

game.handle(a, { t: 'start' }); reset();
game.handle(a, { t: 'ping', x: 10.04, y: 5, z: 20 });
assert.deepEqual(pings(a).map(m => [m.t, m.id, m.x, m.z]), [['ping', a.player.id, 10, 20]]);
assert.equal(pings(b).length, 1, 'Teammitglied erhält den Ping');
assert.equal(pings(c).length, 0, 'Gegner erhält keinen Ping');

// Ersetzen: ein Ping pro Spieler
game.handle(a, { t: 'ping', x: -50, y: 3, z: 70 });
assert.deepEqual(a.player.ping, { x: -50, y: 3, z: 70 });
assert.equal(pings(b).length, 2);

// Ungültige Werte werden verworfen
game.handle(a, { t: 'ping', x: 'NaN', y: 0, z: 0 }); game.handle(a, { t: 'ping', x: 99999, y: 0, z: 0 });
assert.equal(pings(b).length, 2);

// Gegner pingt: nur sein eigenes Team (nur er selbst)
game.handle(c, { t: 'ping', x: 1, y: 1, z: 1 });
assert.equal(pings(c).length, 1); assert.equal(pings(a).length, 2); assert.equal(pings(b).length, 2);

// Löschen
game.handle(a, { t: 'unping' });
assert.deepEqual(pings(b).at(-1), { t: 'unping', id: a.player.id, now: pings(b).at(-1).now });
assert.equal(a.player.ping, null);
assert.equal(pings(c).length, 1, 'Löschen geht nicht an Gegner');
game.handle(a, { t: 'unping' }); assert.equal(pings(b).length, 3, 'doppeltes Löschen sendet nichts');

// Chat in der Runde: Team nur ans eigene Team, Lobby an alle, Geflüstertes nur an den Empfänger; ohne Kanal (Bots) ans Team
const chats = (cn) => cn.inbox.filter(m => m.t === 'chat' && m.kanal !== 'info').map(m => m.kanal + ':' + m.text), sage = (cn, m) => { cn.player.chatT = 0; game.handle(cn, { t: 'chat', ...m }); };
reset(); sage(a, { kanal: 'team', text: 'eins' }); sage(a, { text: 'zwei' }); sage(c, { kanal: 'lobby', text: ' drei\n\u202ex ' }); sage(c, { kanal: 'privat', an: b.player.id, text: 'vier' }); sage(b, { kanal: 'privat', an: 'c', text: 'fünf' });
assert.deepEqual([a, b, c].map(chats), [['team:eins', 'team:zwei', 'lobby:drei x'], ['team:eins', 'team:zwei', 'lobby:drei x', 'privat:vier', 'privat:fünf'], ['lobby:drei x', 'privat:vier', 'privat:fünf']]);
sage(a, { kanal: 'privat', an: a.player.id, text: 'ich' }); sage(a, { kanal: 'privat', text: 'wem' }); sage(a, { text: { a: 1 } }); assert.equal(chats(a).length, 3); assert.equal(chats(b).length, 5);
console.log('OK · Chat-Kanäle in der Runde');

// Bedeutung und Beute reisen mit, Unbekanntes fällt weg, „Verstanden“ geht einmal ans Team
reset(); const pinge = (cn, m) => { cn.player.pingT = -Infinity; game.handle(cn, { t: 'ping', x: 5, y: 1, z: 5, ...m }); return pings(b).at(-1); };
assert.deepEqual((({ art, was }) => [art, was])(pinge(a, { art: 'beute', was: ['w', 'grenzer'] })), ['beute', ['w', 'grenzer']]);
assert.deepEqual((({ art, was }) => [art, was])(pinge(a, { art: 'constructor', was: ['w', '<b>'] })), [undefined, undefined]); assert.equal(pinge(a, { art: 'gegner', was: ['w', '<b>'] }).was, undefined);
const vorher = pings(b).length; game.handle(a, { t: 'ping', x: 6, y: 1, z: 6, art: 'hilfe' }); assert.equal(pings(b).length, vorher, 'nicht schneller als PING_PAUSE');
const jas = (cn) => cn.inbox.filter(m => m.t === 'pingja').map(m => [m.id, m.von]);
game.handle(b, { t: 'pingja', id: a.player.id }); game.handle(b, { t: 'pingja', id: a.player.id }); game.handle(c, { t: 'pingja', id: a.player.id }); game.handle(a, { t: 'pingja', id: a.player.id }); game.handle(b, { t: 'pingja', id: 'x' });
assert.deepEqual([a, b, c].map(jas), [[[a.player.id, b.player.id]], [[a.player.id, b.player.id]], []]); console.log('OK · Markierungen mit Bedeutung, Verstanden');

// Rundenwechsel: Server vergisst die Pings, Clients räumen bei „phase“ auf
game.handle(b, { t: 'ping', x: 2, y: 2, z: 2 });
game.backToLobby();
assert.ok([...game.players.values()].every(p => !p.ping));
assert.ok(b.inbox.some(m => m.t === 'phase' && m.phase === 'lobby'));
console.log('OK · Pings nur ans eigene Team, ersetzen, löschen, Rundenwechsel');
