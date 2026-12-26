// Töne für eigene Treffer: rechnet jeden Ton im Browser aus, misst Pegel, Länge und Klangfarbe. Mit Ordner entsteht eine Hörprobe (WAV).
// Start: node tools/test-trefferklang.mjs [Ordner]   (Browser: tools/browser.mjs)
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild'; import { starteBrowser } from './browser.mjs';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), S = 48000, LANG = 0.8, VOR = 0.256;
const js = (await build({ stdin: { contents: "export { Sound } from './src/game/sound.js'; export { createTrefferklang } from './src/game/trefferklang.js'; export { TREFFERKLAENGE } from './src/game/trefferklangDateien.js';", resolveDir: dir }, bundle: true, write: false, format: 'iife', globalName: 'K', loader: { '.mp3': 'dataurl' } })).outputFiles[0].text;
const b = await starteBrowser(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: js });
const r = await p.evaluate(async ([S, LANG, VOR]) => {
  const rechne = async (was, schuesse = 1) => {
    const s = new K.Sound(); Object.defineProperty(s, 'settings', { value: { master: 0.8, weapons: 1, world: 1, ui: 0.8, hrtf: true } }); const c = new OfflineAudioContext(1, Math.round(S * (LANG + VOR)), S); window.AudioContext = function () { return c; }; c.resume = async () => {}; s.applySettings = () => {}; s.init();
    s.master.gain.value = 0.78 * 0.64; for (const g of Object.values(s.groups)) g.gain.value = 0.64; // Regler ohne Übergang, sonst fehlt der Anfang
    const k = K.createTrefferklang(s, K.TREFFERKLAENGE); await k.geladen;
    c.suspend(VOR).then(() => { Math.random = () => 0.5; was(k, s); OfflineAudioContext.prototype.resume.call(c); }); 
    for (let i = 1; i < schuesse; i++) c.suspend(VOR + i * 0.1).then(() => { was(k, s); OfflineAudioContext.prototype.resume.call(c); });
    // erst nach kurzer Stille: Der Begrenzer schluckt sonst den Anfang, was im laufenden Spiel nicht vorkommt
    const L = (await c.startRendering()).getChannelData(0).slice(Math.round(VOR * S)); let kraft = 0, spitze = 0, ende = 0, anschlag = 0;
    for (let i = 0; i < L.length; i++) { kraft += L[i] ** 2; spitze = Math.max(spitze, Math.abs(L[i])); if (Math.abs(L[i]) > 0.003) ende = i / S; }
    while (anschlag < L.length && Math.abs(L[anschlag]) < spitze * 0.5) anschlag++;
    let hell = 0, summe = 0, tief = 0, scharf = 0; for (let f = 60; f < 12000; f += 40) { let a = 0, q = 0; for (let i = 0; i < S * 0.15; i += 1) { a += L[i] * Math.cos(2 * Math.PI * f * i / S); q += L[i] * Math.sin(2 * Math.PI * f * i / S); } const e = a * a + q * q; hell += e * f; summe += e; if (f < 300) tief += e; if (f > 2500) scharf += e; }
    return { kraft: Math.sqrt(kraft), spitze, ende, anschlag: anschlag / S, tief: tief / summe, scharf: scharf / summe, hell: Math.round(hell / summe), L: [...L] };
  };
  return { leben: await rechne(k => k.treffer('leben')), schild: await rechne(k => k.treffer('schild')), ruestung: await rechne(k => k.treffer('ruestung')), kopf: await rechne(k => k.treffer('leben', true)), bruch: await rechne(k => k.bruch('schild')), ruestungsbruch: await rechne(k => k.bruch('ruestung')), kill: await rechne(k => k.kill()), killKopf: await rechne(k => k.kill(true)), dauerfeuer: await rechne(k => k.treffer('leben'), 6),
    alt: await rechne((k, s) => s.hit()), schuss: await rechne((k, s) => s.shot('rifle')), doppelt: await rechne(k => { k.treffer('leben'); k.treffer('leben'); }), stumm: await rechne((k, s) => { s.stumm = true; k.treffer('leben'); k.kill(); }) };
}, [S, LANG, VOR]);
await b.close(); for (const [n, x] of Object.entries(r)) console.log(n.padEnd(15), `Spitze ${x.spitze.toFixed(3)}  Kraft ${x.kraft.toFixed(2)}  Länge ${x.ende.toFixed(2)} s  Anschlag ${(x.anschlag * 1000).toFixed(1)} ms  Schwerpunkt ${x.hell} Hz  tief ${Math.round(x.tief * 100)} %  scharf ${Math.round(x.scharf * 100)} %`);
for (const n of ['leben', 'schild', 'ruestung', 'kopf']) { assert.ok(r[n].kraft > r.alt.kraft * 3 && r[n].spitze < 0.2, n + ': gut hörbar, aber nicht lauter als ein Schuss'); assert.ok(r[n].ende < 0.3, n + ': kurz genug für Dauerfeuer'); }
for (const n of ['leben', 'schild', 'ruestung', 'kopf', 'bruch', 'ruestungsbruch', 'kill']) { assert.ok(r[n].anschlag < 0.012, n + ': Anschlag kommt sofort'); assert.ok(r[n].tief > 0.1 && r[n].scharf > 0.15, n + ': tiefer Körper und scharfer Anschlag, nicht dumpf'); }
assert.ok(r.schild.hell > r.leben.hell * 1.15 && r.ruestung.hell > r.leben.hell * 1.15 && r.kopf.hell > r.leben.hell * 1.15, 'Schild, Rüstung und Kopf klingen heller als Leben');
assert.ok(r.kill.kraft > r.leben.kraft * 1.5, 'Ausschaltung sticht heraus');
assert.ok(r.dauerfeuer.spitze < 0.2, 'Dauerfeuer schaukelt sich nicht auf'); assert.ok(r.doppelt.spitze < r.leben.spitze * 1.4, 'zwei Treffer im selben Augenblick werden nicht doppelt laut'); assert.equal(r.stumm.kraft || 0, 0, 'stumm bleibt stumm');
if (process.argv[2]) { // Leben, Schild, Rüstung, Kopf, Schildbruch, Rüstungsbruch, Ausschaltung, Ausschaltung per Kopftreffer, sechs Treffer im Dauerfeuer: je zweimal
  const folge = ['leben', 'schild', 'ruestung', 'kopf', 'bruch', 'ruestungsbruch', 'kill', 'killKopf', 'dauerfeuer'].flatMap(k => [k, k]), n = folge.length * S * LANG, w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(S, 24); w.writeUInt32LE(S * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  const laut = 0.8 / Math.max(...folge.map(k => r[k].spitze)); let o = 44; for (const k of folge) for (const v of r[k].L) { w.writeInt16LE(Math.round(v * laut * 32767), o); o += 2; } fs.writeFileSync(path.join(process.argv[2], 'treffertoene.wav'), w);
}
console.log('Trefferklang: alle Prüfungen bestanden');
