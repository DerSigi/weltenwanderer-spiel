// Fahrzeuge: Stellplätze, Einsteigen, Sitze, Fahren, Aufprall, Überfahren, Explosion, Bots als Fahrer und Piloten.
// Start: node tools/test-fahrzeuge.mjs [bots] [Karte]   (bots = ausführliche Ausgabe der Bot-Runde)
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { FAHRZEUGE, packen, neuerZustand, simuliere, fussgaenger, strahlTreffer, zurWelt, insFahrzeug } from '../src/game/fahrphysik.js';
import { NICHT_IM_ROYALE } from '../src/game/fahrzeugDaten.js';
import { makeRng } from '../src/world/noise.js';

const karte = process.argv[3] || 'insel', viel = process.argv[2] === 'bots';
const w = buildWorld(new Scene(), { collisionOnly: true, map: karte }), col = new Collision(w.colliders, w.terrain);
Math.random = makeRng(+process.env.SAAT || 11);
let now = 100000; const uhr = performance.now.bind(performance); performance.now = () => now; /* Spielzeit statt Rechneruhr: sonst hängt die Wegsuche der Bots von der Auslastung ab */ const netz = (n) => { const l = []; return { n, l, send: s => l.push(JSON.parse(s)), letzte: t => l.filter(m => m.t === t).at(-1) }; };
const neu = () => { const g = new GameServer(col); g.map = karte; g.now = () => now; g.botCount = 0; return g; }, tick = (g, n = 1) => { while (n--) { now += 100; g.tick(); } };

// Umrechnung hin und zurück
{ const z = { ...neuerZustand(3, 4, 5, 0.7), ni: 0.2, ro: -0.3 }, p = zurWelt(z, [1, 2, 3]), q = insFahrzeug(z, p.x - 3, p.y - 4, p.z - 5); assert.ok(Math.hypot(q.x - 1, q.y - 2, q.z - 3) < 1e-9); }
{ // Zu zweit im Übungsplatz: Fahrer, Beifahrer, Platzwechsel, Aussteigen
  const g = neu(), a = netz('A'), b = netz('B'), p = g.join(a, 'A'), q = g.join(b, 'B'), arten = {}; for (const f of g.fz.values()) arten[f.a] = (arten[f.a] || 0) + 1; console.log('Bestand', arten);
  for (const art in FAHRZEUGE) assert.ok(arten[art] >= 1, art); assert.equal(a.l[0].fahrzeuge.length, g.fz.size);
  const f = [...g.fz.values()].find(f => f.a === 'auto'), an = (s, dx = 1.5) => { s.state = { p: [f.z.x + dx, f.z.y, f.z.z], po: 'idle' }; };
  an(p, 40); g.handle(a, { t: 'einsteigen', f: f.id }); assert.equal(p.sitz ?? null, null, 'zu weit weg');
  an(p); an(q, -1.5); g.handle(a, { t: 'einsteigen', f: f.id }); g.handle(b, { t: 'einsteigen', f: f.id }); assert.deepEqual(f.s, [p.id, q.id, 0, 0]); assert.deepEqual(b.letzte('sitz').s, f.s);
  g.handle(b, { t: 'fahrt', f: f.id, z: packen(neuerZustand(0, 0, 0)) }); assert.ok(f.z.x !== 0, 'nur der Fahrer lenkt');
  const z = { ...f.z }; for (let i = 0; i < 60; i++) simuliere('auto', z, { gas: 1, lenk: 0, hoch: 0, an: true }, 1 / 60, { col }); g.handle(a, { t: 'fahrt', f: f.id, z: packen(z), h: 0 }); assert.ok(Math.abs(f.z.x - z.x) < 0.01); assert.equal(b.letzte('fz').l[0][0], f.id);
  g.handle(b, { t: 'sitzwechsel' }); assert.equal(q.sitz.i, 2); g.handle(a, { t: 'aussteigen' }); assert.equal(p.sitz, null); const aus = a.letzte('sitz').aus[p.id]; assert.ok(!aus.luft && Math.hypot(aus.p[0] - f.z.x, aus.p[2] - f.z.z) < 5);
  tick(g, 60); assert.ok(Math.hypot(f.z.vx, f.z.vz) < 0.1, 'rollt ohne Fahrer aus');
  g.handle(b, { t: 'sitzwechsel' }); g.handle(b, { t: 'sitzwechsel' }); assert.equal(q.sitz.i, 0, 'Beifahrer übernimmt das Steuer');
  g.handle(a, { t: 'fztreffer', f: f.id, dmg: 400 }); g.handle(a, { t: 'fztreffer', f: f.id, dmg: 400 }); g.handle(a, { t: 'fztreffer', f: f.id, dmg: 400 }); assert.ok(f.wrack && !q.sitz && q.hp === 100, 'Übungsplatz: kein Schaden an Spielern'); assert.ok(a.letzte('fzknall')); tick(g, 95); assert.ok(!f.wrack, 'Wrack kommt zurück');
  // Helikopter in der Luft verlassen: Schirm, führerlos stürzt er ab
  const h = [...g.fz.values()].find(f => f.a === 'heli'); p.state = { p: [h.z.x + 1.5, h.z.y, h.z.z], po: 'idle' }; g.handle(a, { t: 'einsteigen', f: h.id }); for (let i = 0; i < 600; i++) simuliere('heli', h.z, { gas: 0, lenk: 0, hoch: 1, an: true }, 1 / 60, { col }); assert.ok(h.z.y > heightAt(h.z.x, h.z.z) + 25); g.handle(a, { t: 'aussteigen' }); assert.ok(a.letzte('sitz').aus[p.id].luft); tick(g, 80); assert.ok(h.wrack, 'abgestürzt');
  g.leave(b); tick(g); assert.ok(![...g.fz.values()].some(f => f.s.includes(q.id)));
}
{ // Match: Gegner dürfen nicht zusteigen, Überfahren und Explosion zählen
  const g = neu(), a = netz('A'), b = netz('B'), p = g.join(a, 'A'), q = g.join(b, 'B'); g.teamSize = 1; g.startMatch(); const f = [...g.fz.values()].find(f => f.a === 'auto');
  p.state = { p: [f.z.x + 1.5, f.z.y, f.z.z], po: 'idle' }; q.state = { p: [f.z.x - 1.5, f.z.y, f.z.z], po: 'idle' }; g.handle(a, { t: 'einsteigen', f: f.id }); g.handle(b, { t: 'einsteigen', f: f.id }); assert.ok(p.sitz && !q.sitz);
  const s = -Math.sin(f.z.ya), c = -Math.cos(f.z.ya); q.state.p = [f.z.x + s * 2, f.z.y, f.z.z + c * 2]; f.z.vx = s * 12; f.z.vz = c * 12; tick(g); assert.equal(q.hp, 100 - 63, 'überfahren'); f.z.vx = f.z.vz = 0; q.state.p[0] += 60;
  g.handle(b, { t: 'fztreffer', f: f.id, dmg: 400 }); g.handle(b, { t: 'fztreffer', f: f.id, dmg: 400 }); assert.ok(!p.alive, 'Explosion tötet Insassen'); assert.equal(a.letzte('kill').killer, q.id); assert.equal(g.phase, 'end');
}
{ // Battle Royale ohne Panzer und Jagdflugzeug, alle anderen Fahrzeuge an ihrem Platz; auf dem Übungsplatz und danach stehen wieder alle
  const g = neu(), a = netz('A'); g.join(a, 'A'); g.join(netz('B'), 'B'); const orte = () => [...g.fz.values()].map(f => `${f.a} ${f.z.x} ${f.z.z}`), vorher = orte(), gesperrt = (o) => NICHT_IM_ROYALE.includes(o.split(' ')[0]); assert.ok(vorher.some(gesperrt));
  g.startMatch(); assert.deepEqual(orte(), vorher.filter(o => !gesperrt(o))); assert.ok(!a.letzte('fahrzeuge').l.some(f => NICHT_IM_ROYALE.includes(f.a)), 'auch nicht beim Client'); g.backToLobby(); assert.deepEqual(orte(), vorher);
}
{ // Fußgänger und Strahl
  const z = neuerZustand(0, 0, 0), r = fussgaenger('auto', z, { x: 1, y: 0, z: 0.5 }); assert.ok(r.dx > 0); assert.equal(fussgaenger('auto', z, { x: 4, y: 0, z: 0 }), null); assert.ok(Math.abs(strahlTreffer('auto', z, { x: 5, y: 0.7, z: 0.5 }, { x: -1, y: 0, z: 0 }, 50) - 4.08) < 0.01);
}
{ // Bots: eine Runde, Fahrer und Piloten zählen
  const g = neu(); g.botCount = 24; g.teamSize = 2; const a = netz('Mensch'), p = g.join(a, 'M'); g.startMatch(); p.state = { p: [700, 300, 700], po: 'bus' }; const e = { fahrten: 0, mitfahrer: 0, arten: {}, weg: {}, hoehe: 0, knall: 0, vmax: 0, zeit: 0 }, alt = new Map(), art = new Map(); let ms = 0, max = 0;
  for (let i = 0; i < 2600 && g.phase === 'match'; i++) {
    const t = uhr(); a.l.length = 0; tick(g); const d = uhr() - t; ms += d; max = Math.max(max, d); p.hp = 100; e.zeit = i / 10;
    for (const m of a.l) { if (m.t === 'fzknall') e.knall++; if (m.t === 'kill' && !g.players.get(m.killer)) e.tod = (e.tod || 0) + 1; if (m.t === 'kill' && m.w) e['w_' + m.w] = (e['w_' + m.w] || 0) + 1; }
    for (const f of g.fz.values()) { const b = g.players.get(f.s[0]); if (b) { if (art.get(f.id) !== b.id) { art.set(f.id, b.id); e.fahrten++; e.arten[f.a] = (e.arten[f.a] || 0) + 1; } const v = Math.hypot(f.z.vx, f.z.vz); e.weg[f.a] = (e.weg[f.a] || 0) + v * 0.1; e.vmax = Math.max(e.vmax, v); if (f.a === 'heli') e.hoehe = Math.max(e.hoehe, f.z.y - heightAt(f.z.x, f.z.z)); } const n = f.s.slice(1).filter(Boolean).length; e.mitfahrer = Math.max(e.mitfahrer, n); assert.ok(Number.isFinite(f.z.x + f.z.y + f.z.ya), 'Zustand gültig'); }
    if (viel && i % 100 === 0) for (const f of g.fz.values()) if (f.s.some(Boolean)) console.log((i / 10).toFixed(0).padStart(4), f.a, f.s.join(), 'v', Math.hypot(f.z.vx, f.z.vz).toFixed(1), 'ort', f.z.x.toFixed(0), f.z.y.toFixed(1), f.z.z.toFixed(0), 'h', (f.z.y - heightAt(f.z.x, f.z.z)).toFixed(1), g.players.get(f.s[0])?.ai.flug || '', 'steckt', g.players.get(f.s[0])?.ai.steckt, 'hp', f.hp | 0);
  }
  for (const k in e.weg) e.weg[k] = Math.round(e.weg[k]); console.log('Bots', JSON.stringify(e), `Tick ${(ms / (e.zeit * 10)).toFixed(2)} ms, höchstens ${max.toFixed(0)} ms`); assert.ok(e.fahrten >= 3, 'Bots fahren'); assert.ok(Object.values(e.weg).reduce((a, b) => a + b, 0) > 300, 'und kommen voran');
}
console.log('Fahrzeuge: alle Prüfungen bestanden');
