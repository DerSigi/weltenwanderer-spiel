// Töne für Schaden: rechnet jeden Ton im Browser aus, misst Pegel, Länge, Klangfarbe und Richtung. Mit Ordner entsteht eine Hörprobe (WAV).
// Start: node tools/test-schadenklang.mjs [Ordner]   (braucht Playwright)
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const js = (await build({ stdin: { contents: "export { Sound } from './src/game/sound.js'; export { createSchadenklang } from './src/game/schadenklang.js';", resolveDir: dir }, bundle: true, write: false, format: 'iife', globalName: 'K' })).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: js });
const r = await p.evaluate(async () => {
  const S = 48000, rechne = async (was) => {
    const s = new K.Sound(); Object.defineProperty(s, 'settings', { value: { master: 0.8, weapons: 1, world: 1, ui: 0.8, hrtf: true } }); const c = new OfflineAudioContext(2, S * 1.4, S); window.AudioContext = function () { return c; }; c.resume = async () => {}; s.applySettings = () => {}; s.init(); s.ear = { x: 0, y: 1.6, z: 0 }; s.fwd = { x: 0, y: 0, z: -1 };
    // Regler ohne Übergang, sonst fehlt der Anfang
    s.master.gain.value = 0.78 * 0.64; for (const g of Object.values(s.groups)) g.gain.value = 0.64;
    was(K.createSchadenklang(s), s); const o = await c.startRendering(), L = o.getChannelData(0), R = o.getChannelData(1); let l = 0, rr = 0, spitze = 0, ende = 0, null_ = 0;
    for (let i = 0; i < L.length; i++) { l += L[i] ** 2; rr += R[i] ** 2; const m = Math.max(Math.abs(L[i]), Math.abs(R[i])); spitze = Math.max(spitze, m); if (m > 0.004) ende = i / S; }
    for (let i = 1; i < S * 0.12; i++) if (L[i - 1] < 0 !== L[i] < 0) null_++; return { spitze, ende, hoehe: Math.round(null_ / 0.24), links: Math.sqrt(l), rechts: Math.sqrt(rr), L: [...L], R: [...R] };
  };
  const T = (o) => (k) => k.treffer(o);
  return { alt: await rechne((k, s) => s.hurt()), schuss: await rechne((k, s) => s.shot('rifle')), schild: await rechne(T({ schild: 25 })), bruch: await rechne(T({ schild: 20, bruch: true })), leben: await rechne(T({ leben: 30 })), lebenLinks: await rechne(T({ leben: 30, von: { x: -20, y: 0, z: 0 } })), lebenRechts: await rechne(T({ leben: 30, von: { x: 20, y: 0, z: 0 } })), gas: await rechne((k) => { k.gas(); k.gas(); }) };
});
await b.close(); for (const [n, x] of Object.entries(r)) console.log(n.padEnd(12), `Spitze ${x.spitze.toFixed(2)}  Kraft ${x.links.toFixed(1)}  Länge ${x.ende.toFixed(2)} s  Tonhöhe ~${x.hoehe} Hz  links/rechts ${(x.links / x.rechts).toFixed(2)}`);
for (const n of ['schild', 'bruch', 'leben', 'gas']) { assert.ok(r[n].links > r.alt.links * 3 && r[n].spitze < 0.6, n + ': Pegel'); assert.ok(r[n].ende < 1.3, n + ': Länge'); }
assert.ok(r.schild.hoehe > r.leben.hoehe * 2, 'Schild klingt heller als Leben'); assert.ok(r.bruch.hoehe > r.schild.hoehe, 'Bruch am hellsten'); assert.ok(r.lebenLinks.links > r.lebenLinks.rechts * 1.15 && r.lebenRechts.rechts > r.lebenRechts.links * 1.15, 'Richtung hörbar');
if (process.argv[2]) { // Schild, Schild, Bruch, Leben links, Leben rechts, Gas
  const S = 48000, folge = ['schild', 'schild', 'bruch', 'lebenLinks', 'lebenRechts', 'gas'], n = folge.length * S * 1.4, w = Buffer.alloc(44 + n * 4); w.write('RIFF', 0); w.writeUInt32LE(36 + n * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(S, 24); w.writeUInt32LE(S * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 4, 40);
  let o = 44; const s16 = (v) => Math.round(Math.max(-1, Math.min(1, v * 5)) * 32767); for (const k of folge) for (let i = 0; i < S * 1.4; i++) { w.writeInt16LE(s16(r[k].L[i]), o); w.writeInt16LE(s16(r[k].R[i]), o + 2); o += 4; } fs.writeFileSync(path.join(process.argv[2], 'schadenstoene.wav'), w);
}
console.log('Schadenklang: alle Prüfungen bestanden');
