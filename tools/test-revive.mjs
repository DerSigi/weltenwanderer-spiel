// Niederschlagen, Wiederbeleben, Ausbluten, Team-Aus, Verbindungsabbruch und Sieg direkt in der Server-Logik.
// Start: node tools/test-revive.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { DOWN_TIME, DOWN_DMG_MS, REVIVE_TIME, REVIVE_HP } from '../src/net/revive.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { makeRng } from '../src/world/noise.js';

const random = Math.random;
Math.random = makeRng(77);
let now = 500000;
const msgs = [];
const conn = (name) => ({ name, send(s) { if (name === 'A') msgs.push(JSON.parse(s)); } });
const last = (t) => msgs.filter(m => m.t === t).at(-1);

// Neue Runde ohne Bots: A,B in Team 1 · C,D in Team 2
function setup(teamSize = 2, names = ['A', 'B', 'C', 'D']) {
  const g = new GameServer(null); g.now = () => now;
  const c = {}, p = {};
  for (const n of names) { c[n] = conn(n); p[n] = g.join(c[n], n); }
  g.handle(c.A, { t: 'settings', teamSize });
  if (teamSize > 1) names.forEach((n, i) => g.handle(c[n], { t: 'team', team: 1 + (i >> 1) }));
  g.handle(c.A, { t: 'start' });
  now = g.bus.t0 + 1000; // Flug vorbei, Bleed-Tick erlaubt
  names.forEach((n, i) => g.handle(c[n], { t: 'state', s: { p: [i * 10, 5, 0], po: 'idle', inv: [], am: {}, md: {} } }));
  msgs.length = 0;
  return { g, c, p };
}
const at = (g, cn, x, z = 0) => g.handle(cn, { t: 'state', s: { p: [x, 5, z], po: 'idle', inv: [], am: {}, md: {} } });
const tick = (g, ms) => { for (let t = 0; t < ms; t += 100) { now += 100; g.lastBleed = now; g.lastZoneTick = now; g.tick(); } };
const hit = (g, from, target, dmg = 100) => g.handle(from, { t: 'hit', target: target.id, dmg, w: 'grenzer' });

try {
  // 1) Niederschlag statt Eliminierung, am Boden keine Aktionen
  {
    const { g, c, p } = setup();
    assert.equal(p.A.team, p.B.team); assert.notEqual(p.A.team, p.C.team);
    hit(g, c.C, p.A);
    assert.equal(p.A.alive, true); assert.ok(p.A.down, 'A liegt am Boden'); assert.equal(p.A.hp, 0);
    assert.equal(last('down').id, p.A.id); assert.equal(last('down').by, p.C.id);
    assert.equal(msgs.filter(m => m.t === 'kill').length, 0);
    assert.equal(p.C.kills, 0);
    g.handle(c.A, { t: 'heal', kind: 'medkit' }); assert.equal(p.A.hp, 0, 'keine Selbstheilung');
    hit(g, c.A, p.C, 50); assert.equal(p.C.hp, 100, 'keine Waffen am Boden');
    // Treffer verkürzt die Ausblutzeit
    const u = p.A.down.until; hit(g, c.D, p.A, 20); assert.equal(p.A.down.until, u - 20 * DOWN_DMG_MS);
    assert.equal(g.aliveTeams().size, 2); assert.equal(g.phase, 'match');
    // 2) Wiederbeleben: zu weit weg → nichts; nah → nach REVIVE_TIME mit wenig HP
    g.handle(c.B, { t: 'revive', target: p.A.id }); assert.equal(p.A.down.helper, 0, 'zu weit weg');
    at(g, c.B, 1.5);
    g.handle(c.B, { t: 'revive', target: p.A.id }); assert.equal(p.A.down.helper, p.B.id);
    assert.equal(last('reviving').by, p.B.id);
    const u2 = p.A.down.until;
    tick(g, REVIVE_TIME - 300); assert.ok(p.A.down, 'noch nicht fertig'); assert.ok(p.A.down.until >= u2 + REVIVE_TIME - 400, 'Zeit steht still');
    tick(g, 400);
    assert.equal(p.A.down, null); assert.equal(p.A.hp, REVIVE_HP); assert.equal(last('revived').id, p.A.id);
    // 3) Abbrüche: Loslassen, eigener Treffer, Entfernen
    hit(g, c.C, p.A, 100); assert.ok(p.A.down);
    g.handle(c.B, { t: 'revive', target: p.A.id }); assert.equal(p.A.down.helper, p.B.id);
    g.handle(c.B, { t: 'reviveStop' }); assert.equal(p.A.down.helper, 0); assert.equal(last('reviving').by, 0);
    g.handle(c.B, { t: 'revive', target: p.A.id }); hit(g, c.C, p.B, 10); assert.equal(p.A.down.helper, 0, 'Treffer bricht ab');
    g.handle(c.B, { t: 'revive', target: p.A.id }); at(g, c.B, 6); tick(g, 200); assert.equal(p.A.down.helper, 0, 'Entfernen bricht ab');
    // Gegner darf nicht wiederbeleben
    at(g, c.C, 1); g.handle(c.C, { t: 'revive', target: p.A.id }); assert.equal(p.A.down.helper, 0);
    // 4) Ausbluten → Kill für den Niederschlagenden
    tick(g, DOWN_TIME);
    assert.equal(p.A.alive, false); const k = last('kill');
    assert.equal(k.victim, p.A.id); assert.equal(k.killer, p.C.id); assert.equal(k.bleed, true); assert.equal(p.C.kills, 1);
    assert.equal(g.phase, 'match');
  }
  // 5) Team-Aus: der letzte Stehende fällt → Niedergeschlagener scheidet sofort aus; Sieg für Team 2
  {
    const { g, c, p } = setup();
    hit(g, c.C, p.A); assert.ok(p.A.down);
    hit(g, c.D, p.B); assert.equal(p.B.alive, false, 'B hat kein stehendes Teammitglied');
    assert.equal(p.A.alive, false, 'Team-Aus eliminiert A');
    const kA = msgs.filter(m => m.t === 'kill' && m.victim === p.A.id)[0]; assert.equal(kA.killer, p.C.id);
    assert.equal(g.phase, 'end'); assert.equal(last('end').team, p.C.team);
  }
  // 6) Sieg erst, wenn nur ein Team übrig: Niedergeschlagene zählen nicht als handlungsfähig
  {
    const { g, c, p } = setup();
    hit(g, c.A, p.C); assert.ok(p.C.down);
    assert.equal(g.phase, 'match'); assert.deepEqual([...g.aliveTeams()], [p.A.team, p.D.team]);
    hit(g, c.B, p.D); assert.equal(p.D.alive, false); assert.equal(p.C.alive, false);
    assert.equal(g.phase, 'end'); assert.equal(last('end').team, p.A.team);
  }
  // 7) Verbindungsabbruch: Helfer geht → Abbruch; letzter Stehender geht → Niedergeschlagener scheidet aus
  {
    const { g, c, p } = setup(2, ['A', 'B', 'C', 'D', 'E', 'F']);
    hit(g, c.C, p.A); at(g, c.B, 1); g.handle(c.B, { t: 'revive', target: p.A.id }); assert.equal(p.A.down.helper, p.B.id);
    g.leave(c.B);
    assert.equal(p.A.down, null); assert.equal(p.A.alive, false, 'A allein am Boden → aus');
    assert.equal(g.phase, 'match', 'zwei Teams übrig');
    // Niedergeschlagener trennt die Verbindung, Helfer bleibt sauber
    hit(g, c.E, p.C); assert.ok(p.C.down);
    at(g, c.D, 21); at(g, c.C, 20); g.handle(c.D, { t: 'revive', target: p.C.id }); assert.equal(p.D.helping, p.C.id);
    g.leave(c.C); assert.equal(p.D.helping, 0); tick(g, 500);
    assert.equal(g.phase, 'match');
  }
  // 8) Solo und Teamrunde ohne lebendes Teammitglied: sofortiges Ausscheiden wie bisher
  {
    const { g, c, p } = setup(1);
    hit(g, c.B, p.A); assert.equal(p.A.alive, false);
    assert.ok(!p.A.down); assert.equal(msgs.filter(m => m.t === 'down').length, 0);
    const { g: g2, c: c2, p: p2 } = setup();
    hit(g2, c2.C, p2.B); hit(g2, c2.C, p2.A); // B fällt (A steht), dann A ohne Stehenden
    assert.equal(p2.A.alive, false); assert.equal(p2.B.alive, false);
  }
  // 9) Blutung am Boden beschleunigt das Ausbluten
  {
    const { g, c, p } = setup();
    hit(g, c.C, p.A); p.A.bleed = { light: false, heavy: true, by: p.C.id };
    const u = p.A.down.until; now += 1000; g.lastBleed = 0; g.tick();
    assert.equal(p.A.down.until, u - 3 * DOWN_DMG_MS);
  }
  console.log('OK · Niederschlag, Wiederbeleben, Abbruch, Ausbluten, Team-Aus, Sieg, Disconnect, Solo');

  // 10) Bots stürzen nicht ab und beleben Teammitglieder wieder
  {
    const world = buildWorld(new Scene(), { collisionOnly: true });
    const g = new GameServer(new Collision(world.colliders, world.terrain)); g.now = () => now;
    const h = { send() {} }; const human = g.join(h, 'Host');
    g.handle(h, { t: 'settings', teamSize: 2, botCount: 8 }); g.handle(h, { t: 'start' });
    const bots = [...g.players.values()].filter(b => b.bot);
    // Bis zur Landung aller fliegen lassen, ohne dass unterwegs schon jemand ausscheidet (hing sonst am Zufall der Gefechte)
    const schaden = g.damage; g.damage = () => null;
    for (let i = 0; i < 900; i++) { now += 100; g.tick(); }
    g.damage = schaden;
    const [a, b] = bots.filter(x => x.team === bots[0].team);
    assert.ok(a && b && a.alive && b.alive && a.state.po !== 'bus');
    // Alle zu Fuß: wer gerade fährt oder fliegt, bliebe sonst am Ort seines Fahrzeugs
    for (const o of g.players.values()) o.sitz = null; g.fz.clear();
    // Angefangene Sprünge, Seilfahrten und Wege enden: Sie rechnen vom alten Ort weiter und trügen den Helfer dorthin zurück
    for (const o of [a, b]) Object.assign(o.ai, { bogen: null, seil: null, turm: null, gang: null });
    // Beide auf freien Platz, Gegner weit weg
    const y = heightAt(40, 418);
    a.state.p = [40, y, 418]; b.state.p = [46, y, 418]; for (const o of [a, b]) if (o.state.po === 'sitz') o.state.po = 'idle';
    for (const o of g.players.values()) if (o !== a && o !== b && o.state) o.state.p = [o.state.p[0] + 3000, -50, 0];
    g.zone.cx = g.zone.ncx = 40; g.zone.cz = g.zone.ncz = 418; g.zone.r = g.zone.nr = 900; g.zone.waitEnd = g.zone.shrinkEnd = Infinity;
    a.shield = 0; a.ruest = null; // sonst übersteht er den Treffer mit gefundener Rüstung
    g.damage(a, 200, human, 'grenzer', false);
    assert.ok(a.down && a.alive);
    for (let i = 0; i < 150 && a.down; i++) { now += 100; g.tick(); }
    assert.equal(a.down, null, 'Bot wurde wiederbelebt'); assert.equal(a.hp, REVIVE_HP); assert.equal(a.state.po, 'idle');
    for (let i = 0; i < 600 && g.phase === 'match'; i++) { now += 100; g.tick(); }
    console.log('OK · Bots beleben Teammitglieder wieder');
  }
} finally { Math.random = random; }
