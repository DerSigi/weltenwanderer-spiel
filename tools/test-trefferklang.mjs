// Töne für eigene Treffer: rechnet jeden Ton im Browser aus, misst Pegel, Länge und Klangfarbe. Mit Ordner entsteht eine Hörprobe (WAV).
// Start: node tools/test-trefferklang.mjs [Ordner]   (braucht Playwright)
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), S = 48000, LANG = 0.8;
const js = (await build({ stdin: { contents: "export { Sound } from './src/game/sound.js'; export { createTrefferklang } from './src/game/trefferklang.js';", resolveDir: dir }, bundle: true, write: false, format: 'iife', globalName: 'K' })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: js });
const r = await p.evaluate(async ([S, LANG]) => {
  const rechne = async (was) => {
    const s = new K.Sound(); Object.defineProperty(s, 'settings', { value: { master: 0.8, weapons: 1, world: 1, ui: 0.8, hrtf: true } }); const c = new OfflineAudioContext(1, S * LANG, S); window.AudioContext = function () { return c; }; c.resume = async () => {}; s.applySettings = () => {}; s.init();
    s.master.gain.value = 0.78 * 0.64; for (const g of Object.values(s.groups)) g.gain.value = 0.64; // Regler ohne Übergang, sonst fehlt der Anfang
    was(K.createTrefferklang(s), s); const L = (await c.startRendering()).getChannelData(0); let kraft = 0, spitze = 0, ende = 0;
    for (let i = 0; i < L.length; i++) { kraft += L[i] ** 2; spitze = Math.max(spitze, Math.abs(L[i])); if (Math.abs(L[i]) > 0.003) ende = i / S; }
    const anteil = (f) => { let a = 0, q = 0; for (let i = 0; i < S * 0.15; i++) { a += L[i] * Math.cos(2 * Math.PI * f * i / S); q += L[i] * Math.sin(2 * Math.PI * f * i / S); } return Math.hypot(a, q); }; let hell = 0, summe = 0; for (let f = 60; f < 6000; f += 30) { const a = anteil(f) ** 2; hell += a * f; summe += a; }
    return { kraft: Math.sqrt(kraft), spitze, ende, hell: Math.round(hell / summe), L: [...L] };
  };
  return { leben: await rechne(k => k.treffer('leben')), schild: await rechne(k => k.treffer('schild')), ruestung: await rechne(k => k.treffer('ruestung')), kopf: await rechne(k => k.treffer('leben', true)), bruch: await rechne(k => k.bruch('schild')), ruestungsbruch: await rechne(k => k.bruch('ruestung')), kill: await rechne(k => k.kill()), killKopf: await rechne(k => k.kill(true)),
    alt: await rechne((k, s) => s.hit()), schuss: await rechne((k, s) => s.shot('rifle')), doppelt: await rechne(k => { k.treffer('leben'); k.treffer('leben'); }), stumm: await rechne((k, s) => { s.stumm = true; k.treffer('leben'); k.kill(); }) };
}, [S, LANG]);
await b.close(); for (const [n, x] of Object.entries(r)) console.log(n.padEnd(15), `Spitze ${x.spitze.toFixed(3)}  Kraft ${x.kraft.toFixed(2)}  Länge ${x.ende.toFixed(2)} s  Schwerpunkt ${x.hell} Hz`);
for (const n of ['leben', 'schild', 'ruestung', 'kopf']) { assert.ok(r[n].kraft > r.alt.kraft * 0.8 && r[n].spitze < 0.06, n + ': so gut hörbar wie der alte Piepton, aber nicht laut'); assert.ok(r[n].ende < 0.3, n + ': kurz genug für Dauerfeuer'); }
assert.ok(r.schild.hell > r.ruestung.hell * 1.3 && r.ruestung.hell > r.leben.hell * 1.3, 'Leben dumpf, Rüstung mittel, Schild hell'); assert.ok(r.kopf.hell > r.leben.hell * 1.5, 'Kopftreffer klar höher');
assert.ok(r.kill.kraft > r.leben.kraft * 1.5 && r.bruch.kraft > r.schild.kraft, 'Ausschaltung und Bruch stechen heraus'); assert.ok(r.bruch.hell > r.ruestungsbruch.hell, 'Rüstung bricht tiefer als der Schild');
assert.ok(r.doppelt.spitze < r.leben.spitze * 1.4, 'zwei Treffer im selben Augenblick werden nicht doppelt laut'); assert.equal(r.stumm.kraft || 0, 0, 'stumm bleibt stumm');
if (process.argv[2]) { // Leben, Schild, Rüstung, Kopf, Schildbruch, Rüstungsbruch, Ausschaltung, Ausschaltung per Kopftreffer: je zweimal
  const folge = ['leben', 'schild', 'ruestung', 'kopf', 'bruch', 'ruestungsbruch', 'kill', 'killKopf'].flatMap(k => [k, k]), n = folge.length * S * LANG, w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(S, 24); w.writeUInt32LE(S * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  const laut = 0.8 / Math.max(...folge.map(k => r[k].spitze)); let o = 44; for (const k of folge) for (const v of r[k].L) { w.writeInt16LE(Math.round(v * laut * 32767), o); o += 2; } fs.writeFileSync(path.join(process.argv[2], 'treffertoene.wav'), w);
}
console.log('Trefferklang: alle Prüfungen bestanden');
