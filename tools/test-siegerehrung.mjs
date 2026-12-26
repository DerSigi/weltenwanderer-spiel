// Siegerehrung, Server: `end` nennt das ganze Siegerteam, Menschen fehlen nie, zurück in die Lobby erst wenn alle wollen.
import './probe.mjs';
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { Scene } from 'three';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { siegerehrung, EHRUNG_MS, TABELLE_MS, HOECHSTENS } from '../src/net/siegerehrung.js';
import { SIEGPOSE_IDS } from '../src/net/skinIds.js';
import { POSEN } from '../src/characters/siegesposen.js';
import { POSEN_SERIE } from '../src/characters/posen-serie.js';

// Auswahl bei großen Teams
const viele = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, bot: i > 0, name: 'S' + i, kills: i, punkte: i, siegpose: 'stolz' })), g = siegerehrung(viele);
assert.equal(g.sieger.length, HOECHSTENS); assert.equal(g.mehr, 40 - HOECHSTENS); assert.deepEqual(g.sieger.slice(0, 2).map(s => s.id), [1, 40], 'Mensch vorn, dann die besten Bots'); assert.equal(siegerehrung(viele.slice(0, 4)).sieger[0].id, 4, 'eine Reihe: die Besten in der Mitte');

// Ganze Runde: Duo im Battle Royale mit zwei Menschen
let now = 1e6; const post = [], c1 = { send: (m) => post.push(JSON.parse(m)) }, c2 = { send() {} };
const world = buildWorld(new Scene(), { collisionOnly: true }), game = new GameServer(new Collision(world.colliders, world.terrain)); game.now = () => now;
const a = game.join(c1, 'Kai', 'wanderer', 'standard', { siegpose: 'salut' }), b = game.join(c2, 'Mila');
game.handle(c1, { t: 'team', team: 1 }); game.handle(c2, { t: 'team', team: 1 }); game.handle(c1, { t: 'settings', teamSize: 2, botCount: 6 }); game.handle(c1, { t: 'start' });
assert.equal(a.team, b.team, 'beide in einem Team'); game.eliminate(b, [...game.players.values()].find(p => p.bot), 'p9');
for (const p of [...game.players.values()]) if (p.bot && p.alive) game.eliminate(p, a, 'grenzer');
const ende = post.findLast(m => m.t === 'end'); assert.equal(game.phase, 'end'); assert.deepEqual(ende.sieger.map(s => s.name).sort(), ['Kai', 'Mila'], 'auch der gefallene Partner ist dabei'); assert.equal(ende.sieger.find(s => s.name === 'Kai').siegpose, 'salut');
game.handle(c1, { t: 'returnLobby' }); assert.equal(game.phase, 'end', 'einer allein beendet die Siegerehrung nicht'); game.handle(c2, { t: 'returnLobby' }); assert.equal(game.phase, 'lobby');
// Wer die Verbindung verliert, hält niemanden auf; ohne Tastendruck geht es von selbst weiter
game.handle(c1, { t: 'start' }); for (const p of [...game.players.values()]) if (p.bot) game.eliminate(p, a, 'grenzer'); assert.equal(game.phase, 'end');
now += EHRUNG_MS + TABELLE_MS - 100; game.tick(); assert.equal(game.phase, 'end'); now += 200; game.tick(); assert.equal(game.phase, 'lobby');
// Solo: keine Siegerehrung
game.leave(c2); game.handle(c1, { t: 'settings', teamSize: 1, botCount: 2 }); game.handle(c1, { t: 'start' }); for (const p of [...game.players.values()]) if (p.bot) game.eliminate(p, a, 'grenzer'); assert.equal(post.findLast(m => m.t === 'end').sieger, undefined);

// Posen: jede läuft 12 s ohne ungültige Zahlen, ohne Sprünge und nicht im Boden
const THREE = await import('three'), { buildPlayer } = await import('../src/characters/player.js'), { ruesten } = await import('../src/characters/siegesposen.js'), { toon, palette, mesh } = await import('../src/world/materials.js');
const ALLE_POSEN = [...POSEN, ...POSEN_SERIE]; assert.deepEqual(ALLE_POSEN.map(p => p.id), SIEGPOSE_IDS);
for (const pose of ALLE_POSEN) {
  const f = buildPlayer({ THREE, toon, palette, mesh, rng: () => 0.3 }), P = f.userData.parts; ruesten(f, pose); assert.equal(P.handR.children.length, pose.waffe ? 1 : 0);
  const teile = ['head', 'palmL', 'palmR', 'footL', 'footR'], v = new THREE.Vector3(), alt = {}; let tief = 9, sprung = 0, wo = '';
  for (let t = 0; t < 12; t += 1 / 60) {
    pose.pose(P, t); f.updateMatrixWorld(true);
    for (const n of teile) { P[n].getWorldPosition(v); assert.ok(Number.isFinite(v.x + v.y + v.z), `${pose.id}: ${n} bei ${t}`); tief = Math.min(tief, v.y); if (alt[n]) { const d = alt[n].distanceTo(v); if (d > sprung) { sprung = d; wo = `${n} bei ${t.toFixed(2)} s`; } } alt[n] = v.clone(); }
  }
  console.log(pose.id.padEnd(14), 'tiefster Punkt', tief.toFixed(2), '· größter Schritt je Bild', sprung.toFixed(2), wo);
  assert.ok(tief > 0.03, `${pose.id} steckt im Boden`); assert.ok(sprung < 0.24, `${pose.id} springt: ${wo}`);
  ruesten(f, null); assert.equal(P.handR.children.length, 0);
}
console.log('OK · Siegerehrung: Siegerteam, Menschen zuerst, gemeinsame Rückkehr, alle Posen');
