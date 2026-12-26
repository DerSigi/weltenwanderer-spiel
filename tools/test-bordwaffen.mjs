// Panzer und Jagdflugzeug: Panzerung je Seite, geschützter Fahrer, Kanone (Vorrat, Ladezeit, Volltreffer, Splitter, Deckung),
// Turm-MG und Bordkanonen, Rammen, Start, Flug und Absturz des Jagdflugzeugs. Start: node tools/test-bordwaffen.mjs
import './probe.mjs';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { FAHRZEUGE, BORDWAFFEN, neuerZustand, simuliere, packen, entpacken, muendung } from '../src/game/fahrphysik.js';
import { geschuetzt } from '../src/net/bordwaffen.js';
import { makeRng } from '../src/world/noise.js';

const w = buildWorld(new Scene(), { collisionOnly: true, map: 'insel' }), col = new Collision(w.colliders, w.terrain); Math.random = makeRng(5);
let now = 100000; const K = BORDWAFFEN.kanone, B = BORDWAFFEN.bordkanone, H = 290; // Versuche hoch über der Insel, wo nichts im Weg steht
const netz = () => { const l = []; return { l, send: s => l.push(JSON.parse(s)), letzte: t => l.filter(m => m.t === t).at(-1) }; }, tick = (g, n = 1) => { while (n--) { now += 100; g.tick(); } };
/** Duell: A sitzt im Fahrzeug `art`, B steht (state.p) wo der Versuch ihn braucht. */
function duell(art, platz = 0) {
  const g = new GameServer(col); g.map = 'insel'; g.now = () => now; g.botCount = 0; g.alleFahrzeuge = true; const a = netz(), b = netz(), p = g.join(a, 'A'), q = g.join(b, 'B'); g.teamSize = 1; g.startMatch();
  const f = [...g.fz.values()].find(f => f.a === art); p.state = { p: [f.z.x + 2, f.z.y, f.z.z], po: 'idle' }; q.state = { p: [f.z.x + 300, 0, f.z.z], po: 'idle' }; g.handle(a, { t: 'einsteigen', f: f.id }); assert.equal(p.sitz?.f, f.id);
  while (p.sitz.i !== platz) g.handle(a, { t: 'sitzwechsel' }); return { g, a, b, p, q, f };
}
const hin = (o, z) => { const v = [z[0] - o[0], z[1] - o[1], z[2] - o[2]], l = Math.hypot(...v); return v.map(k => k / l); };

{ // Panzerung: Kugeln richten je nach Seite verschieden viel aus, Bordkanonen schlagen besser durch
  const { g, b, p, q, f } = duell('panzer'), P = FAHRZEUGE.panzer.panzerung, s = Math.sin(f.z.ya), c = Math.cos(f.z.ya), treffer = (vorn, m = {}) => { const h = f.hp; q.state.p = [f.z.x + (vorn === 0 ? c : -s * vorn) * 20, f.z.y, f.z.z + (vorn === 0 ? -s : -c * vorn) * 20]; g.handle(b, { t: 'fztreffer', f: f.id, dmg: 100, ...m }); return h - f.hp; }, nah = (x, y, t) => assert.ok(Math.abs(x - y) < 0.01, `${t}: ${x} statt ${y}`);
  nah(treffer(1), 100 * P.vorn, 'vorn'); nah(treffer(0), 100 * P.seite, 'Seite'); nah(treffer(-1), 100 * P.hinten, 'hinten');
  assert.ok(geschuetzt(g, p)); g.handle(b, { t: 'hit', target: p.id, dmg: 90, w: 'ak' }); assert.equal(p.hp, 100, 'Fahrer sitzt unter Panzerung'); g.handle(b, { t: 'fztreffer', f: f.id, dmg: 36, w: 'bordkanone' }); const h = f.hp; assert.equal(treffer(1, { w: 'bordkanone' }), 0, 'ohne Jagdflugzeug keine Bordkanone'); assert.equal(f.hp, h);
}
{ // Kanone: Vorrat, Ladezeit, Volltreffer auf ein Fahrzeug, fremde Plätze
  const { g, a, f } = duell('panzer'), ziel = [...g.fz.values()].find(o => o.a === 'panzer' && o !== f), auto = [...g.fz.values()].find(o => o.a === 'auto');
  f.z.y = ziel.z.y = auto.z.y = H; ziel.z.x = f.z.x + 60; ziel.z.z = f.z.z; const schuss = (o) => { const m = muendung('panzer', f.z).p, von = [m.x, m.y, m.z]; const r = hin(von, [o.z.x, o.z.y + 1 + K.fall * (60 / K.v) ** 2 / 2, o.z.z]); f.z.y = H; o.z.y = H; g.handle(a, { t: 'bordschuss', f: f.id, p: von, r }); for (let i = 0; i < 6; i++) { f.z.y = o.z.y = H; f.z.vy = o.z.vy = 0; tick(g); } };
  schuss(ziel); assert.equal(f.mun, K.mun - 1); assert.ok(a.letzte('granate') && a.letzte('einschlag')); assert.equal(ziel.hp, FAHRZEUGE.panzer.hp - K.fz, 'Volltreffer');
  schuss(ziel); assert.equal(f.mun, K.mun - 1, 'lädt noch'); now += K.takt * 1000; schuss(ziel); assert.ok(ziel.wrack, 'zweiter Volltreffer zerstört'); assert.equal(f.mun, K.mun - 2);
  now += K.takt * 1000; f.mun = 0; schuss(ziel); assert.equal(f.mun, 0, 'leer'); f.mun = 5; g.handle(a, { t: 'sitzwechsel' }); g.handle(a, { t: 'bordschuss', f: f.id }); assert.equal(f.mun, 5, 'nur der Fahrer feuert die Kanone');
}
{ // Splitter, Deckung und Volltreffer auf Personen; der Schütze selbst bleibt verschont
  const versuch = (abstand, wand) => { const { g, a, p, q, f } = duell('panzer'); f.z.y = H; const m = muendung('panzer', f.z), von = [m.p.x, m.p.y, m.p.z], ein = [von[0] + m.r.x * 40, von[1] + m.r.y * 40, von[2] + m.r.z * 40]; q.state.p = [ein[0] - m.r.z * abstand, ein[1] - 0.9, ein[2] + m.r.x * abstand]; q.hp = 1000;
    g.collision = Object.create(col, { raycast: { value: (o, d, l) => { const t = ((ein[0] - o.x) * m.r.x + (ein[2] - o.z) * m.r.z); const quer = Math.abs(d.x * m.r.x + d.z * m.r.z) < 0.5; if (quer) { return wand ? { distance: 0.5, point: o.clone() } : null; } return abstand > 0 && t >= 0 && t <= l ? { distance: t, point: o.clone().addScaledVector(d, t) } : null; } } });
    g.handle(a, { t: 'bordschuss', f: f.id, p: von, r: [m.r.x, m.r.y, m.r.z] }); for (let i = 0; i < 5; i++) { f.z.y = H; tick(g); } assert.equal(p.hp, 100); return 1000 - q.hp; };
  const direkt = versuch(0, false), nah = versuch(2, false), fern = versuch(5, false), hinter = versuch(2, true), weg = versuch(8, false); console.log('Kanone gegen Personen', { direkt, nah, fern, hinter, weg });
  assert.equal(direkt, K.direkt); assert.ok(nah > fern && fern > 0 && nah < K.dmg); assert.ok(hinter < nah * 0.3 && hinter > 0, 'Wand schützt'); assert.equal(weg, 0);
}
{ // Turm-MG trifft, Bordkanonen verbrauchen Vorrat
  const m = duell('panzer', 1); m.q.state.p = [m.f.z.x + 20, m.f.z.y, m.f.z.z]; m.g.handle(m.a, { t: 'hit', target: m.q.id, dmg: 500, w: 'turmmg' }); assert.ok(m.q.hp >= 100 - BORDWAFFEN.turmmg.dmg * 2 && m.q.hp < 100, 'Schaden begrenzt'); assert.ok(!geschuetzt(m.g, m.p), 'am Turm-MG ist man zu treffen'); assert.equal(m.f.mun, K.mun);
  const j = duell('jet'); for (let i = 0; i < 20; i++) j.g.handle(j.a, { t: 'shot', w: 'bordkanone', o: [0, 0, 0], d: [0, 0, -1] }); assert.equal(j.f.mun, B.mun - 20); const pz = [...j.g.fz.values()].find(o => o.a === 'panzer'), h = pz.hp; j.p.state.p = [pz.z.x + Math.sin(pz.z.ya) * 50, pz.z.y, pz.z.z + Math.cos(pz.z.ya) * 50]; j.g.handle(j.a, { t: 'fztreffer', f: pz.id, dmg: 999, w: 'bordkanone' }); assert.ok(Math.abs(h - pz.hp - B.fz * FAHRZEUGE.panzer.panzerung.hinten * B.durch) < 0.01);
}
{ // Rammen: Der Panzer schiebt und zerdrückt ein leeres Auto
  const { g, f } = duell('panzer'), auto = [...g.fz.values()].find(o => o.a === 'auto'), s = -Math.sin(f.z.ya), c = -Math.cos(f.z.ya), x = f.z.x + s * 3, z = f.z.z + c * 3; Object.assign(auto.z, { x, z, y: f.z.y }); const h = auto.hp; f.z.vx = s * 10; f.z.vz = c * 10; for (let i = 0; i < 4; i++) { f.z.x += s; f.z.z += c; tick(g); } assert.ok(auto.hp < h, 'zerdrückt'); assert.ok((auto.z.x - x) * s + (auto.z.z - z) * c > 0.2, 'weggeschoben');
}
{ // Jagdflugzeug: hebt senkrecht ab, wird schnell, bleibt unter der Decke, hält den Druck eines Absturzes nicht aus; Zustand übersteht das Netz
  const { g, f, a } = duell('jet'), D = FAHRZEUGE.jet, z = f.z, y0 = z.y, flug = (s, e) => { for (let i = 0; i < s * 60; i++) simuliere('jet', z, { gas: 0, lenk: 0, hoch: 0, an: true, ...e }, 1 / 60, { col }); };
  flug(6, { hoch: 1 }); assert.ok(z.y > y0 + 20, 'hebt ab'); flug(8, { gas: 1, hoch: 0.5 }); let v = Math.hypot(z.vx, z.vy, z.vz); assert.ok(v > D.vmax * 0.7 && v < D.vmax * 1.15, `Tempo ${v}`); flug(40, { gas: 1, hoch: 1 }); assert.ok(z.y < D.decke + 15, `Höhe ${z.y}`); assert.ok(Math.max(Math.abs(z.x), Math.abs(z.z)) < 1100, 'bleibt auf der Karte');
  const k = neuerZustand(0, 0, 0); assert.ok(entpacken(JSON.parse(JSON.stringify(packen(z))), k)); assert.ok(Math.abs(k.x - z.x) < 0.02 && Math.abs(k.y - z.y) < 0.02); const t = neuerZustand(0, 0, 0); t.tu = 1.2; t.hr = 0.2; const u = neuerZustand(0, 0, 0); entpacken(packen(t), u); assert.ok(Math.abs(u.tu - 1.2) < 0.01 && Math.abs(u.hr - 0.2) < 0.01, 'Turm im Netz');
  z.y = Math.max(z.y, heightAt(z.x, z.z) + 60); g.handle(a, { t: 'aussteigen' }); const aus = a.letzte('sitz').aus; assert.ok(Object.values(aus)[0].luft, 'Schleudersitz'); assert.ok(Math.hypot(...Object.values(aus)[0].v) < 39); tick(g, 250); assert.ok(f.wrack, 'führerlos abgestürzt');
}
console.log('Bordwaffen: alle Prüfungen bestanden');
