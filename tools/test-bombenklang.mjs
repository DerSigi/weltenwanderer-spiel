// Geräusche beim Entschärfen: richtiger Klang mit und ohne Zange, Abbruch nur ohne Erfolg, Lautstärke nach Entfernung, still in der Lobby.
// Start: node tools/test-bombenklang.mjs   (Länge der Dateien und Zusammenspiel im Spiel: test-bombe-browser)
import assert from 'node:assert/strict';
import { Bombenklang } from '../src/game/bombenklang.js';
import { ENTSCHAERFEN_MS, ZANGE_MS } from '../src/net/bombe.js';
let zeit = 0; performance.now = () => zeit;
const spur = [], regler = (o, k) => ({ get value() { return o[k]; }, set value(v) { o[k] = v; }, setTargetAtTime(v) { o[k] = v; } });
const knoten = (o) => Object.assign(o, { connect: (z) => z });
const sound = { stumm: false, weit: 0, ctx: { currentTime: 0,
  createBufferSource: () => { const o = { tempo: 1, start(t, ab) { spur.push(o); o.ab = ab; }, stop() { o.aus = true; } }; o.playbackRate = regler(o, 'tempo'); return knoten(o); },
  createGain: () => { const o = {}; o.gain = regler(o, 'laut'); return knoten(o); } },
  beimStart: (f) => f(), entpacke: async (u) => ({ name: u, duration: { hand: 7, zange: 4 }[u] || 1 }), dist: (at) => at ? at.x : 0, out: () => ({}) };
const k = new Bombenklang(sound, { hand: 'hand', zange: 'zange', abbruch: 'abbruch', fertig: 'fertig' }); await new Promise(f => setTimeout(f));
const namen = () => spur.splice(0).map(q => q.buffer.name), warte = (ms) => { zeit += ms; k.schritt(); };

k.start(1, ENTSCHAERFEN_MS, 80, null); warte(3000); k.ende(1); warte(50); assert.deepEqual(namen(), ['hand'], 'noch kein Abbruch'); warte(200); assert.deepEqual(namen(), ['abbruch'], 'Abbruch nach dem Loslassen');
k.start(1, ZANGE_MS, 80, null); warte(4000); k.ende(1); k.fertig(null); warte(500); assert.deepEqual(namen(), ['zange', 'fertig'], 'Erfolg ohne Abbruch');
k.start(1, ENTSCHAERFEN_MS, 0, null); warte(300); k.ende(1); warte(500); assert.deepEqual(namen(), ['hand'], 'kurzes Antippen bleibt still');
k.start(1, ENTSCHAERFEN_MS, 0, null); warte(2000); k.ende(1); k.stopp(); warte(500); assert.deepEqual(namen(), ['hand'], 'Rundenende verschluckt den Abbruch');
k.start(1, ENTSCHAERFEN_MS, 0, null); k.ende(2); assert.ok(k.laufend, 'fremder Abbruch ändert nichts'); k.start(1, ENTSCHAERFEN_MS, 2000, null); assert.equal(spur.at(-1).ab, 2, 'verspätet: mitten hinein'); assert.ok(spur.at(-2).aus, 'alter Klang endet'); namen();
const ort = { x: 0 }; k.start(3, ENTSCHAERFEN_MS, 0, ort); const nah = k.laufend.s.g.laut; ort.x = 21; warte(16); assert.ok(Math.abs(k.laufend.s.g.laut - nah / 4) < 1e-9, 'in 21 m ein Viertel');
sound.stumm = true; warte(16); assert.equal(k.laufend.s.g.laut, 0, 'Lobby offen: still'); sound.stumm = false; k.tempo = 0.35; warte(16); assert.equal(k.laufend.s.q.tempo, 0.35, 'Zeitlupe'); k.stopp();
console.log('OK · Klänge beim Entschärfen');
