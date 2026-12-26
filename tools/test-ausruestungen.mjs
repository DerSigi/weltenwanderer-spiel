// Gespeicherte Ausrüstungen (Form, Zusammenführen), Merkliste und Klang je Mitspieler (ohne Browser). Im Browser: test-komfort-browser.mjs - 640 ende
import assert from 'node:assert/strict';
import { allePlaetze, cleanSets, mergeSets, PLAETZE, NAME_LAENGE } from '../src/net/ausruestungen.js';
import { cleanProfil, mergeProfil } from '../src/net/profile.js';
import { createMerkliste } from '../src/ui/mitspieler.js';
import { Sound } from '../src/game/sound.js';

// Unsinn fällt weg, Plätze bleiben fest
const leer = Array.from({ length: PLAETZE }, () => ({ ts: 0 })); for (const x of [null, 'x', {}, [1, null, { n: 'a' }], [{ n: '', w: { skin: 'a' } }]]) { assert.deepEqual(allePlaetze(x), leer); assert.deepEqual(cleanSets(x), []); }
const w = { skin: 'toni', aufsaetze: { grenzer: ['rotpunkt', 'dämpfer', 'griff'], x: 5 }, tief: { a: { b: { c: 'd' } } } }, [s] = cleanSets([{ n: ' <b>Nacht'.padEnd(60, 'x'), w, ts: 5.7 }]);
assert.equal(s.n.length, NAME_LAENGE); assert(!/[<>]/.test(s.n)); assert.equal(s.ts, 5); assert.deepEqual(s.w, { skin: 'toni', aufsaetze: { grenzer: ['rotpunkt', 'griff'] }, tief: { a: {} } });
assert.deepEqual(cleanSets([{ n: 'groß', w: Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['k' + i, 'v'.repeat(40)])), ts: 3 }])[0], { ts: 3 }); assert.equal(({}).p, undefined);
// je Platz gewinnt der neuere Stand, auch ein geleerter; durch das Profil hindurch
const A = [{ n: 'A', w: { skin: 'a' }, ts: 10 }, { n: 'B', w: { skin: 'b' }, ts: 10 }], B = [{ ts: 20 }, { n: 'alt', w: { skin: 'c' }, ts: 4 }, { n: 'C', w: { skin: 'c' }, ts: 1 }];
for (const m of [mergeSets(A, B), mergeSets(B, A), mergeProfil({ d: { sets: A }, ts: 9 }, { d: { sets: B } }).d.sets]) assert.deepEqual(m.slice(0, 3), [{ ts: 20 }, A[1], B[2]]);
assert.deepEqual(cleanProfil(cleanProfil({ d: { sets: A } })), cleanProfil({ d: { sets: A } }));

// Merkliste: nach Name, Bot-Zusatz und Groß/Klein egal, Standard wird nicht gespeichert
let roh = null; const sp = { getItem: () => roh, setItem: (k, v) => { roh = v; } }, m = createMerkliste(sp);
assert.deepEqual([m.laut('Kai'), m.stumm('Kai')], [1, false]); m.setze('Kai', { l: 0.4 }); m.setze('kai ', { s: 1 }); m.setze('Edda · Bot', { l: 9 }); const n = createMerkliste(sp); assert.deepEqual([n.laut('KAI'), n.stumm('KAI'), n.laut('Edda')], [0.4, true, 1.5]);
m.setze('kai', { l: 1, s: 0 }); assert(!/kai/.test(roh)); roh = '[kaputt'; assert.equal(createMerkliste(sp).laut('x'), 1); for (let i = 0; i < 300; i++) m.setze('n' + i, { l: 0.5 }); assert.equal(Object.keys(JSON.parse(roh)).length, 200); assert.equal(m.laut('n299'), 0.5);

// Klang: der Anteil gilt nur für Klänge mit Absender, 0 = gar nicht, danach steht er wieder auf 1
const gains = [], verbunden = () => ({ connect: (x) => x, disconnect() {} }), k = Object.create(Sound.prototype); Object.assign(k, { ctx: { createGain: () => { const g = { gain: { value: 1 }, ...verbunden() }; gains.push(g); return g; } }, groups: {}, master: {}, stumm: false }); globalThis.setTimeout = () => 0;
const los = Sound.prototype.out.bind(k); k.lauter = (id) => ({ 7: 0.5, 8: 0 })[id] ?? 1; let da = 0; k.dist = () => 0; k.emit = () => { da++; los(null); }; k.ctx.currentTime = 0;
const ruf = (id) => { gains.length = 0; da = 0; try { k.step({ x: 0, y: 0, z: 0 }, 'walk', id); } catch (e) {} return [da, gains[0]?.gain.value]; };
assert.deepEqual(ruf(7), [1, 0.5]); assert.equal(k.anteil, 1); assert.deepEqual(ruf(8), [0, undefined]); assert.equal(ruf(9)[0], 1); assert.equal(k.anteil, 1);
console.log('OK · Ausrüstungen, Merkliste und Klang je Mitspieler'); process.exit(0);
