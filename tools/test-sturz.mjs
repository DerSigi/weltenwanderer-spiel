// Sturz: Wer in der Luft stirbt oder niedergeschlagen wird, landet am Boden. Dazu die Angaben für die Trefferanzeige (Gas, Ort der Explosion).
// Start: node tools/test-sturz.mjs [Karte]
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt, WATER_LEVEL } from '../src/world/terrain.js';
import { falle, grundUnter } from '../src/game/sturz.js';

const karte = process.argv[2] || 'insel', w = buildWorld(new Scene(), { collisionOnly: true, map: karte }), col = new Collision(w.colliders, w.terrain);
let now = 100000; const netz = () => { const l = []; return { l, send: s => l.push(JSON.parse(s)), letzte: t => l.filter(m => m.t === t).at(-1) }; };
const neu = () => { const g = new GameServer(col); g.map = karte; g.now = () => now; g.botCount = 0; return g; }, tick = (g, n = 1) => { while (n--) { now += 100; g.tick(); } };

{ // Freier Fall aus 60 m, mit Schwung; am Boden bleibt der Körper liegen
  let orte = 0, wasser = 0;
  for (let i = 0; i < 300; i++) {
    const p = { x: (Math.random() - 0.5) * 900, z: (Math.random() - 0.5) * 900 }; p.y = Math.max(heightAt(p.x, p.z), 0) + 60; const k = { vx: 12, vy: 0, vz: -5 }; let s = 0, tempo = 0; while (!k.liegt && s++ < 600) tempo = falle(k, p, 1 / 60, col);
    assert.ok(k.liegt && tempo > 3, `gelandet ${JSON.stringify([p, k, tempo])}`); assert.ok(p.y >= WATER_LEVEL - 0.11, 'nicht unter Wasser'); { const g = grundUnter(col, p.x, p.y, p.z); assert.ok(Math.abs(p.y - g) < 0.02, `liegt auf ${JSON.stringify([p, k, g, heightAt(p.x, p.z)])}`); assert.ok(p.y > heightAt(p.x, p.z) - 0.02, 'nicht im Gelände'); }; orte++; if (k.nass) wasser++;
    const y = p.y; falle(k, p, 1, col); assert.equal(p.y, y);
  }
  if (karte === 'insel') for (const [x, z] of [[366.5661748662671, 111.97632245289941], [357.5978613351999, 106.04959615359346]]) { // seitlich gegen eine gestufte Kante geweht: liegt obenauf, nicht darin
    const p = { x, z, y: 87.66690269417147 }, k = { vx: 12, vy: 0, vz: -5 }; let s = 0; while (!k.liegt && s++ < 600) falle(k, p, 1 / 60, col); assert.ok(k.liegt && Math.abs(p.y - grundUnter(col, p.x, p.y, p.z)) < 0.02, `obenauf ${JSON.stringify(p)}`); }
  const p = { x: 40, z: 40 }; p.y = Math.max(heightAt(40, 40), 0); const y = p.y, k = {}; falle(k, p, 1 / 60, col); assert.ok(k.liegt && Math.abs(p.y - y) < 0.02, 'wer am Boden stirbt, bleibt dort'); console.log('Freier Fall:', orte, 'Orte, davon im Wasser', wasser);
}
{ // Bot-Beifahrer im fliegenden Helikopter: niedergeschlagen fällt er, der Server meldet einen Ort am Boden
  const g = neu(), a = netz(), b = netz(), p = g.join(a, 'A'), q = g.join(b, 'B'); g.teamSize = 2; g.botCount = 1; g.startMatch(); p.team = 1; q.team = 2; /* Menschen aus einer Lobby starten sonst zusammen */ const bot = [...g.players.values()].find(o => o.bot); bot.team = 2; bot.ai.w = null;
  const h = [...g.fz.values()].find(f => f.a === 'heli'); h.z.y += 60; h.z.vx = 14; q.state = { p: [h.z.x, h.z.y, h.z.z], po: 'sitz' }; p.state = { p: [h.z.x + 90, heightAt(h.z.x + 90, h.z.z), h.z.z], po: 'idle' }; h.s[0] = q.id; q.sitz = { f: h.id, i: 0 }; h.s[1] = bot.id; bot.sitz = { f: h.id, i: 1 }; bot.state = { p: [h.z.x, h.z.y, h.z.z], y: 0, pi: 0, po: 'sitz' }; bot.alive = true; bot.inMatch = true;
  g.damage(bot, 200, p, 'grenzer', false); assert.ok(bot.down && bot.alive, 'niedergeschlagen'); tick(g, 1); assert.ok(!bot.sitz, 'aus dem Sitz'); const oben = bot.state.p[1]; tick(g, 80);
  const [x, y, z] = bot.state.p; assert.ok(oben - y > 30, `gefallen: ${oben} → ${y}`); assert.ok(Math.abs(y - grundUnter(col, x, y, z)) < 0.05, 'liegt am Boden'); assert.equal(bot.state.po, 'down');
  // Tod im Sitz: die Nachricht nach dem Abschuss trägt Ort und Schwung für den Sturz der Leiche
  q.sitz = { f: h.id, i: 0 }; h.s[0] = q.id; h.z.y = heightAt(h.z.x, h.z.z) + 60; g.eliminate(q, p, 'grenzer'); a.l.length = 0; tick(g, 1); const aus = a.l.find(m => m.t === 'sitz' && m.aus?.[q.id])?.aus[q.id]; assert.ok(aus?.luft && aus.v.length === 3, 'Ausstieg des Toten gemeldet');
}
{ // hp-Nachricht: Gas ohne Richtung, Explosion mit Ort, Schuss nur mit Schütze
  const g = neu(), a = netz(), b = netz(), p = g.join(a, 'A'), q = g.join(b, 'B'); g.teamSize = 1; g.startMatch(); q.state = { p: [30, 5, 30], po: 'idle' }; p.state = { p: [60, 5, 30], po: 'idle' };
  g.damage(q, 5, null, null, false); assert.equal(b.letzte('hp').gas, 1); g.damage(q, 5, p, 'grenzer', false); let m = b.letzte('hp'); assert.ok(!m.gas && !m.o && m.by === p.id); g.damage(q, 5, null, 'unfall', false); assert.ok(!b.letzte('hp').gas);
  g.strikeHit(p, [31, 5, 30, 0]); m = b.letzte('hp'); assert.deepEqual(m.o, [31, 5, 30]); assert.equal(m.by, p.id);
}
console.log('Sturz: alle Prüfungen bestanden');
