// Surf-Parcours ohne Browser: Jede Strecke ist schaffbar (Autopilot mit den Eingaben eines Menschen), gleich für alle, bleibt im Luftraum über der Karte,
// Stücke stehen sich nicht im Weg, die Bewegung hängt nicht an der Bildrate; dazu der Ablauf auf dem Server. Start: node tools/test-surf.mjs [Strecken=40]
import './probe.mjs';
import assert from 'node:assert/strict'; import { Strecke, lage, punkt, startplatz, TEMPO, BONUS, sperreTrifft } from '../src/game/surfStrecke.js'; import { SurfLauf, TAKT } from '../src/game/surfPhysik.js'; import { pilot } from './surf-pilot.mjs';
import { GameServer } from '../src/net/gamelogic.js'; import { MODI, modusById, teilnehmer, kleineKarte } from '../src/net/modi.js'; import { kartenFuer } from '../src/world/terrain.js';
const S = { lage, punkt }, N = +process.argv[2] || 40, dreh = (e) => ({ yaw: e.yaw, vor: 0, seite: 0, sprung: false });

// ---------- Strecke ----------
for (const seed of [1, 77, 123456789]) {
  const a = new Strecke(seed), b = new Strecke(seed); b.stueck(300); for (let i = 0; i < 300; i++) for (const z of [0, 1]) assert.deepEqual(a.stueck(i, z), b.stueck(i, z), 'gleiche Startzahl, gleiche Strecke');
  assert.ok(a.stuecke.some(e => e.anders), 'die Strecke gabelt sich');
  for (let i = 0; i < 1500; i++) for (const z of [0, 1]) { // Rechnung hin und zurück, Luftraum, Anschluss
    const e = a.stueck(i, z), s = e.L * ((i * 37 % 100) / 100), p = punkt(e, s), u = (i % 9) - 4, o = lage(e, p.x + Math.cos(p.yaw) * u, p.y + 2, p.z - Math.sin(p.yaw) * u);
    assert.ok(Math.abs(o.s - s) < 1e-6 && Math.abs(o.u - u) < 1e-6 && Math.abs(o.v - 2) < 1e-6, `Lage in Stück ${i}`); assert.ok(e.y > 380 && e.y < 600, `Höhe ${e.y} in Stück ${i}`); assert.ok(Math.hypot(e.x, e.z) < 800, `Stück ${i} zu weit draußen`); assert.ok(!i || e.weite > a.stueck(i - 1, z).weite, `Meter in Stück ${i}`);
  }
  // Nichts kreuzt den Weg: Mittellinien nicht benachbarter Stücke in Sichtweite halten Abstand (seitlich oder in der Höhe)
  for (let i = 0; i < 400; i++) for (let j = i + 2; j < i + 12; j++) for (const za of [0, 1]) for (const zb of [0, 1]) { const e = a.stueck(i, za), f = a.stueck(j, zb); if (za !== zb && e.gabel && f.gabel && a.stuecke.slice(i, j).every(s => s.gabel)) continue; for (let q = 0; q <= 6; q++) for (let r = 0; r <= 6; r++) { const x = punkt(e, e.L * q / 6), y = punkt(f, f.L * r / 6); assert.ok(Math.hypot(x.x - y.x, x.z - y.z) > 22 || Math.abs(x.y - y.y) > 25, `Stück ${i} und ${j} kommen sich zu nah (Strecke ${seed})`); } }
}
assert.notDeepEqual(new Strecke(1).stueck(3), new Strecke(2).stueck(3)); assert.ok(TEMPO(5) > TEMPO(0));

// ---------- Schaffbar ----------
/** Surft sek Sekunden. fehler verschiebt die Linie auf der Schräge nach oben oder unten. */
function surfe(seed, sek, fehler = 0, hopst = true, wahl = 0) { const e = { yaw: 0 }, z = { tor: 0, kontrolle: 0, sturz: 0, sprung: 0, ort: [] }, s = new Strecke(seed), l = new SurfLauf(s, (a) => { z[a] = (z[a] || 0) + 1; if (a === 'sturz') z.ort.push(l.i); }); l.hopst = hopst; l.wahl = wahl; e.yaw = l.yaw; for (let i = 0; i < sek / TAKT; i++) { pilot(l, S, e, fehler); l.schritt(e); assert.ok(l.p.every(Number.isFinite) && l.tempo < 75, 'Tempo bleibt endlich'); } return { l, ...z }; }
let weit = 0; for (let i = 1; i <= N; i++) { const r = surfe(i * 7919, 240, 0, true, i % 2); assert.equal(r.sturz, 0, `Strecke ${i * 7919} nicht schaffbar, Stück ${r.ort}`); assert.ok(r.kontrolle >= 6 && r.l.weite > 6500); weit += r.l.weite; }
let stuerze = 0, km = 0, punkte = 0, laeufe = 0; for (const f of [-0.2, 0.15, 0.22]) for (let i = 1; i <= N / 2; i++) { const r = surfe(i * 104729, 150, f, true, i % 2); stuerze += r.sturz; km += r.l.weite / 1000; punkte += r.kontrolle; laeufe++; }
assert.ok(punkte / laeufe >= 3, `mit ungenauer Linie im Schnitt nur ${(punkte / laeufe).toFixed(1)} Kontrollpunkte`);
assert.ok(stuerze < km / 8, `zu viele Stürze bei ungenauer Linie: ${stuerze} auf ${km.toFixed(0)} km`);
for (let i = 1; i <= 8; i++) { const r = surfe(i * 31, 120, 0, false); assert.equal(r.sturz, 0, 'auch ohne Hüpfen, nur im Sprint'); assert.ok(r.kontrolle >= 2); }
// Sperren: auf vielen Rampen, oben wie unten, nie auf dem leichten Weg; wer hineinfährt, stürzt
{
  const s = new Strecke(77); s.stueck(200); const r = s.stuecke.filter(e => e.art === 'rampe'), mit = r.filter(e => e.sperre); assert.ok(mit.length > r.length / 3, 'viele Sperren'); assert.ok(['oben', 'unten'].every(a => mit.some(e => e.sperre.art === a)));
  assert.ok(s.stuecke.flatMap(e => [e, e.anders]).every(e => !(e?.schwer === false && e.sperre)));
  for (const e of mit.slice(0, 20)) { const o = (v) => ({ s: e.sperre.s, u: e.seite * e.w * 0.45, v }), [rein, frei] = e.sperre.art === 'oben' ? [-0.15, -0.75] : [-0.8, -0.2]; assert.ok(sperreTrifft(e, o(rein * e.h))); assert.ok(!sperreTrifft(e, o(frei * e.h))); }
}
// Gabelungen: beide Tore führen auf ihren Weg, beide enden wieder auf derselben Linie, der schwere bringt Zusatzmeter
for (const seed of [7919, 2 * 7919, 3 * 7919]) for (const wahl of [0, 1]) {
  const s = new Strecke(seed), e = { yaw: 0 }, l = new SurfLauf(s); l.wahl = wahl; e.yaw = l.yaw; let g = 0; while (!s.stueck(g).tore) g++; let k = g + 1; while (s.stueck(k).gabel) k++;
  const [a, b] = [s.stueck(k - 1, 0), s.stueck(k - 1, 1)]; assert.ok(a.ende && b.ende && a.schwer !== b.schwer); assert.deepEqual([a.tor.x, a.tor.y, a.tor.z], [b.tor.x, b.tor.y, b.tor.z], 'beide Wege enden im selben Ziel');
  let n = 0; while (l.i < k && n++ < 200 / TAKT) { pilot(l, S, e, 0); l.schritt(e); if (l.i > g && l.i < k) assert.equal(l.weg, wahl, 'auf dem gewählten Weg'); }
  assert.equal(l.stuerze, 0); assert.equal(l.bonus, s.stueck(k - 1, wahl).schwer ? BONUS : 0); const bonus = l.bonus; l.setze(l.kontrolle); e.yaw = l.yaw; assert.equal(l.weg, wahl, 'Kontrollpunkt am Ende des eigenen Wegs'); assert.equal(l.bonus, 0);
  l.hopst = false; n = 0; while (l.i < k && n++ < 30 / TAKT) { pilot(l, S, e, 0); l.schritt(e); } assert.equal(l.bonus, bonus, 'Zusatzmeter gibt es nach einem Sturz nur einmal');
}
// Ohne Können geht es nicht: Wer nur geradeaus läuft, stürzt ab und kommt nicht weiter
for (let i = 1; i <= 8; i++) { const l = new SurfLauf(new Strecke(i * 31)), e = dreh(l); e.vor = 1; for (let k = 0; k < 60 / TAKT; k++) l.schritt(e); assert.ok(l.stuerze >= 1 && l.kontrolle === 0); }

// ---------- Bewegung ----------
{ const bahn = (hz) => { const l = new SurfLauf(new Strecke(5)), e = { ...dreh(l), vor: 1 }; for (let i = 0; i < hz * 2.5; i++) l.update(1 / hz, e); return l; }, a = bahn(30), b = bahn(144); assert.ok(Math.hypot(...a.p.map((v, i) => v - b.p[i])) < 0.6, 'bei 30 und 144 Bildern gleich'); }
{ const l = new SurfLauf(new Strecke(5)), e = { ...dreh(l), sprung: true }; l.schritt(e); assert.ok(l.v[1] > 6 && !l.boden, 'springt'); l.setze(0); assert.deepEqual([l.boden, l.tempo], [true, 0]); }

// ---------- Server ----------
{ const surf = modusById('surf'); assert.ok(MODI.includes(surf) && teilnehmer(surf) === 0 && !kleineKarte(surf)); assert.deepEqual(kartenFuer(surf), kartenFuer(modusById('royale')), 'läuft auf den großen Karten'); }
{
  let uhr = 1e6; const server = new GameServer(null), post = [[], []]; server.now = () => uhr; const conns = post.map(l => ({ send: (s) => l.push(JSON.parse(s)) })), senden = (i, m) => server.handle(conns[i], m), letzte = (i, t) => post[i].filter(m => m.t === t).at(-1);
  server.join(conns[0], 'Anna', 'wanderer', 'standard'); senden(0, { t: 'settings', spielart: 'surf', botCount: 12 }); senden(0, { t: 'start' }); const phase = letzte(0, 'phase'); assert.equal(phase.modus.id, 'surf'); assert.ok(phase.modus.seed > 0); assert.equal([...server.players.values()].filter(p => p.bot).length, 0, 'keine Bots');
  const r = letzte(0, 'respawn'), soll = startplatz(new Strecke(phase.modus.seed), 0, r.q); assert.ok(Math.hypot(r.p[0] - soll[0], r.p[2] - soll[2]) < 0.01, 'Client und Server kennen denselben Startplatz'); assert.deepEqual(r.waffen, []);
  uhr += 13000; senden(0, { t: 'surf', w: 420, s: 400, n: 1, e: 0 }); server.tick(); assert.deepEqual(letzte(0, 'stand').l[0].slice(1, 5), [420, 400, 1, 0]);
  senden(0, { t: 'surf', w: 9e9, s: NaN, n: -3, e: 'x' }); assert.ok([...server.players.values()][0].punkte < 1200, 'unmögliche Weite wird gekappt');
  server.join(conns[1], 'Ben', 'wanderer', 'standard'); assert.equal(letzte(1, 'welcome').modus.seed, phase.modus.seed, 'Spätbeitritt auf derselben Strecke'); assert.ok(letzte(1, 'respawn')); const [anna, ben] = [...server.players.values()];
  senden(1, { t: 'hit', target: anna.id, dmg: 200, w: 'messer' }); assert.equal(anna.hp, 100, 'kein Schaden'); uhr += 1000 * 3600; server.tick(); assert.equal(server.phase, 'match', 'kein Zeitlimit');
  senden(0, { t: 'returnLobby', aufgeben: 1 }); assert.equal(server.phase, 'match', 'die anderen surfen weiter'); uhr += 9000; server.tick(); assert.equal(anna.alive, false); senden(0, { t: 'wieder' }); uhr += 9000; server.tick(); assert.equal(anna.alive, true, 'wieder dabei');
  senden(0, { t: 'returnLobby', aufgeben: 1 }); senden(1, { t: 'returnLobby', aufgeben: 1 }); assert.equal(server.phase, 'lobby'); assert.equal(ben.inMatch, false);
}

// ---------- Geist ----------
{
  const speicher = new Map(); globalThis.localStorage = { getItem: k => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, String(v)) }; const { Laeufe, Geist, ladeLauf, pruefeLauf } = await import('../src/game/surfGeist.js');
  /** Surft im echten Bildtakt und nimmt auf. Gibt die Wege nach Sekunden zurück. */
  const surfeMit = (la, sek, hz) => { const l = new SurfLauf(new Strecke(la.seed), (a, t) => { if (a === 'kontrolle') la.kontrolle(t.i, t.weite); }), e = { yaw: l.yaw }, weg = []; la.beginne(0, l.p, l.ort); for (let i = 0; i < 20; i++) la.nimm(1 / hz, l.p, l.ort); for (let i = 0; i < sek * hz; i++) { pilot(l, S, e, 0); l.update(1 / hz, e); la.nimm(1 / hz, l.p, l.ort); weg.push([la.t, ...l.p, l.ort]); } return { l, weg }; };
  const la = new Laeufe(77), { l, weg } = surfeMit(la, 60, 60); assert.equal(la.ort(), null, 'ohne früheren Lauf kein Geist'); la.beende(l.serie); const g = new Geist(ladeLauf()); assert.equal(ladeLauf().w, Math.floor(l.serie));
  let ab = 0, daneben = 0; for (const [t, x, y, z, ort] of weg) { if (t > g.dauer) break; const o = g.ort(t); ab = Math.max(ab, Math.hypot(o.x - x, o.y - y, o.z - z)); if (Math.abs(o.weite - ort) > 4) daneben++; } assert.ok(daneben < weg.length * 0.05, 'Meter des Geists stimmen, nur über Lücken springen sie'); assert.ok(ab < 0.6, `Geist weicht ${ab.toFixed(2)} m vom Lauf ab`);
  la.beginne(0, [0, 0, 0], 0); la.nimm(0.1, [0, 0, 0], 0); assert.equal(la.gT, 0, 'der Geist wartet auf die erste Bewegung'); la.nimm(0.1, [1, 0, 0], 1); assert.ok(la.ort() && la.gT > 0); { const k = ladeLauf().m.at(-1)[0]; assert.ok(k > 0, 'Kontrollpunkte sind vermerkt'); la.beginne(k, [0, 0, 0], 0); const o = la.ort(); assert.ok(o && o.weite > 500, 'nach einem Sturz surft der frühere Lauf ab dort mit'); la.beginne(0, [0, 0, 0], 0); la.nimm(0.1, [1, 0, 0], 1); } la.beende(20); assert.equal(ladeLauf().w, Math.floor(l.serie), 'kurzer Lauf ersetzt nichts');
  const neu = new Laeufe(78); neu.beginne(0, [0, 0, 0], 0); assert.equal(neu.ort(), null, 'andere Strecke, kein Geist'); const wieder = new Laeufe(77); wieder.beginne(0, l.p, 0); assert.ok(wieder.ort(), 'nächste Runde auf der Rekordstrecke');
  for (const x of [null, {}, { seed: 1, k: 0, w: 5, m: [[0, 0, 0]], d: [1, 2] }, { seed: 1, k: 0, w: 5, m: [[0, 0, 0]], d: Array(8).fill('x') }]) assert.ok(!pruefeLauf(x)); assert.ok(speicher.get('ww-surf-geist3:').length < 60 * 10 * 20, 'Aufnahme bleibt klein');
}
{ // Rekordstrecke wählen
  const server = new GameServer(null), post = [], c = { send: (s) => post.push(JSON.parse(s)) }; server.join(c, 'Anna', 'wanderer', 'standard'); server.handle(c, { t: 'settings', spielart: 'surf', surfSeed: 77 }); assert.equal(post.filter(m => m.t === 'lobby').at(-1).surfSeed, 77);
  for (const x of [-1, 1.5, 'x', 1e12]) server.handle(c, { t: 'settings', surfSeed: x }); server.handle(c, { t: 'start' }); assert.equal(post.filter(m => m.t === 'phase').at(-1).modus.seed, 77);
  server.handle(c, { t: 'returnLobby', aufgeben: 1 }); server.handle(c, { t: 'settings', surfSeed: 0 }); server.handle(c, { t: 'start' }); assert.notEqual(server.modus.seed, 77, 'wieder zufällig');
}
console.log(`Surf: ${N} Strecken ohne Sturz geschafft (${(weit / 1000).toFixed(0)} km), mit ungenauer Linie ${stuerze} Stürze auf ${km.toFixed(0)} km, Server in Ordnung`);
