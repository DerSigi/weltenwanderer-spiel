// Leistungsprotokoll: Messung mit gestellter Uhr, Ursachen der Ruckler, Ablage auf dem Server, Bericht.
// Start: node tools/test-leistung.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Messung } from '../src/game/messung.js';
import { ursache, saeubern, bericht } from '../src/net/leistung.js';
import { createAblage, lesen, TAGE, JE_SPIELER } from '../src/net/leistungAblage.js';

// 1. Messung: 60 Bilder je Sekunde, alle 200 Bilder ein Ruckler von 100 ms in den Figuren
let uhr = 0; Object.defineProperty(performance, 'now', { value: () => uhr, configurable: true });
const m = new Messung(), abschnitte = []; m.beiAbschnitt = f => abschnitte.push(f); m.kontext = () => ({ map: 'insel', art: 'royale', phase: 'match', stufe: 'hoch', b: 1920, h: 1080, x: 120, z: -40 });
m.bild(0); assert.equal(m.nr, 0, 'ausgeschaltet passiert nichts'); m.schalte(true);
for (let i = 0; i < 1500; i++) {
  const lang = i % 200 === 199, t0 = uhr; m.bild(uhr); m.teil('bewegung'); uhr += 2; m.teil('figuren'); uhr += lang ? 90 : 3;
  m.nachricht('states', () => { uhr += 1; }); m.ende(); uhr = t0 + (lang ? 100 : 1000 / 60);
}
assert(abschnitte.length >= 2, 'ein Abschnitt je 10 Sekunden'); const f = abschnitte[1];
assert(f.dauer >= 10000 && f.dauer < 10200); assert(Math.abs(f.fps - 58) <= 2, `Bildrate ${f.fps}`); assert.equal(f.p50, 16.7); assert.equal(f.max, 100);
assert(Math.abs(f.teile.bewegung[0] - 2) < 0.05 && f.teile.figuren[1] === 90 && Math.abs(f.teile.netz[0] - 1) < 0.05, JSON.stringify(f.teile));
assert(f.ruckler >= 2 && f.ruckler === f.haenger.length); assert.deepEqual(ursache(f.haenger[0]), ['cpu', 'figuren']); assert.equal(f.haenger[0].x, 120);
const vorher = abschnitte.length; m.unterbrechen(); uhr += 60000; for (let i = 0; i < 30; i++) { m.bild(uhr); m.ende(); uhr += 16; }
assert(m.A.dts.every(d => d < 200), 'Pause im Hintergrund zählt nicht als Ruckler'); assert.equal(abschnitte.length, vorher);
// Lobby und Runde landen in getrennten Abschnitten
let wo = 'Lobby'; m.lage = () => wo; m.kontext = () => ({ map: wo }); m.schalte(false); m.schalte(true); const ab = abschnitte.length;
for (let i = 0; i < 300; i++) { if (i === 100) wo = 'Runde'; m.bild(uhr); m.teil(i < 100 ? 'lobby' : 'welt'); uhr += 4; m.ende(); uhr += 12; }
assert.equal(abschnitte.length, ab + 1); assert.equal(abschnitte[ab].k.map, 'Lobby'); assert.equal(abschnitte[ab].bilder, 100); assert(!abschnitte[ab].teile.welt && m.A.k.map === 'Runde' && !m.A.cpu[12]);

// Grafikkarte: Antworten kommen erst vier Bilder später, Abfragen dürfen sich nie überschneiden
{
  let offen = null, bildNr = 0; const g = new Messung(), aus = []; g.beiAbschnitt = x => aus.push(x);
  g.uhr = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }; g.gl = { createQuery: () => ({}), beginQuery(_, q) { assert(!offen, 'verschachtelte Abfrage'); offen = q; q.von = bildNr; q.ms = 0; }, endQuery() { assert(offen); offen = null; }, getParameter: () => false, QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getQueryParameter: (q, w) => (w === 1 ? bildNr - q.von >= 4 : q.ms * 1e6) };
  g.schalte(true); const rechne = ms => { offen.ms += ms; };
  for (; bildNr < 900; bildNr++) { const teuer = bildNr === 400; g.bild(uhr); g.teil('welt', true); rechne(3); const v = g.teil('schatten', true); rechne(2); g.zurueck(v); rechne(teuer ? 70 : 1); g.teil('nach', true); rechne(1); g.ende(); assert(!offen); uhr += bildNr === 401 ? 80 : 16; }
  const x = aus[0]; assert(Math.abs(x.gpu.schatten[0] - 2) < 0.05 && Math.abs(x.gpu.nach[0] - 1) < 0.05 && x.gpu.welt[1] === 73, JSON.stringify(x.gpu));
  assert.equal(x.ruckler, 1); assert.deepEqual(ursache(x.haenger[0]), ['gpu', 'welt'], 'das teure Bild davor ist schuld'); assert(g.frei.length < 80, 'Abfragen werden wiederverwendet');
}
m.schalte(false); const nr = m.nr; m.bild(uhr); assert.equal(m.nr, nr);

// 2. Ursachen
const r = (o) => ursache({ ms: 100, teile: {}, gpu: {}, layout: 0, neu: {}, ...o });
assert.deepEqual(r({ ereignis: 'Karte stadt', teile: { netz: 90 } }), ['karte', '']);
assert.deepEqual(r({ neu: { shader: 3 }, teile: { welt: 80 } }), ['shader', 'welt']);
assert.deepEqual(r({ gpu: { welt: 50, schatten: 30 }, teile: { welt: 80 } }), ['gpu', 'welt'], 'der Prozessor wartet nur auf die Grafikkarte');
assert.deepEqual(r({ layout: 60 }), ['layout', '']); assert.deepEqual(r({ teile: { bots: 5 } }), ['offen', '']);

// 3. Ablage: Takt, Mengen, fremde Inhalte, alte Dateien
const ordner = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-leistung-')), 'leistung'); fs.mkdirSync(ordner);
for (let i = 1; i <= TAGE + 5; i++) fs.writeFileSync(path.join(ordner, `2020-01-${String(i).padStart(2, '0')}.jsonl`), ''); fs.writeFileSync(path.join(ordner, 'fremd.txt'), 'bleibt');
let t = new Date(2026, 11, 22, 20, 0, 0).getTime(); const a = createAblage(ordner, { uhr: () => t }), kai = { name: 'Kai', key: 'kai' }, geraet = { karte: 'Testkarte', kerne: 8, hz: 60 };
assert(a.schreiben(kai, { sitzung: 'x', geraet, f })); assert(!a.schreiben(kai, { sitzung: 'x', geraet, f }), 'zu schnell hintereinander');
t += 10000; assert(!a.schreiben(kai, { f: 'Unsinn' })); assert(a.schreiben(kai, { sitzung: 'x', geraet, f: abschnitte[0] }));
assert(a.schreiben({ name: 'Böse\n{"name":"Kai"}\u001b[2J', key: 'b' }, { geraet, f: { bilder: 1, dauer: 1, p99: 1, haenger: 'x', teile: 7, k: null } }));
await a.fertig(); assert.equal(fs.readdirSync(ordner).filter(x => /^2020/.test(x)).length, TAGE); assert(fs.existsSync(path.join(ordner, 'fremd.txt')));
const alle = lesen(ordner, 2); assert.equal(alle.length, 3, 'ein Name mit Zeilenumbruch fälscht keine Zeile'); assert.equal(lesen(ordner, 2, 'kai').length, 2); assert(!/[\u001b\n]/.test(alle[2].name));
let n = 0; const viel = { ...f, haenger: Array.from({ length: 12 }, () => ({ ...f.haenger[0], skript: 'y'.repeat(90) })) }; for (let i = 0; i < 8000; i++) { t += 5000; if (a.schreiben(kai, { geraet, f: viel })) n++; } await a.fertig();
assert(n * JSON.stringify(viel).length <= JE_SPIELER * 2.1, 'Menge je Spieler und Tag ist begrenzt');
assert.deepEqual(saeubern({ a: NaN, 'b c': 1, d: { e: { f: { g: { h: { i: 1 } } } } }, j: () => 1 }), { a: 0, d: { e: { f: { g: { h: null } } } }, j: null });

// 4. Bericht
const text = bericht(alle); assert.match(text, /Kai · Testkarte/); assert.match(text, /insel, royale, Runde, Stufe hoch/); assert.match(text, /Prozessor: Figuren: \d+×/); assert.match(bericht([]), /F6/);
fs.rmSync(path.dirname(ordner), { recursive: true }); console.log(text.split('\n').slice(0, 24).join('\n')); console.log('\nLeistungsprotokoll: alles in Ordnung');
