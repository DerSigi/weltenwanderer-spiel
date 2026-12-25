// Klang von Truhen, Helikopter und Jagdflugzeug: Nähe und Stockwerk, Öffnen je Kistenart, Überblendung nach Schub, Doppler, keine hängenden Stimmen.
// Start: node tools/test-flugtruhenklang.mjs   (Pegel und Zusammenspiel im Spiel: test-tueren-browser, Teil Truhe)
import assert from 'node:assert/strict';
import { Truhenklang } from '../src/game/truhenklang.js';
import { Tuerklang, HOERWEITE } from '../src/game/tuerklang.js';
import { Motorklang } from '../src/game/motorklang.js';
const laeuft = new Set(), gestartet = [], P = (v = 0) => ({ value: v, setTargetAtTime(x) { this.value = x; }, setValueAtTime(x) { this.value = x; } });
const knoten = (o = {}) => Object.assign(o, { connect: z => z, disconnect() {} });
const ctx = { currentTime: 0, createGain: () => knoten({ gain: P(1) }), createBiquadFilter: () => knoten({ frequency: P(), Q: P() }), createPanner: () => knoten({ positionX: P(), positionY: P(), positionZ: P() }),
  createOscillator: () => { const o = knoten({ frequency: P(), detune: P(), start() { laeuft.add(o); }, stop() { laeuft.delete(o); } }); return o; },
  createBufferSource: () => { const o = knoten({ playbackRate: P(1), start() { laeuft.add(o); gestartet.push(o); }, stop() { laeuft.delete(o); } }); return o; } };
const meldungen = [], sound = { stumm: false, ctx, ear: { x: 0, y: 1.6, z: 0 }, groups: { world: knoten() }, settings: { hrtf: true }, noise: {}, beimStart: f => f(), entpacke: async u => ({ name: u, duration: 6.2 }),
  dist(at) { return at ? Math.hypot(at.x - this.ear.x, at.y - this.ear.y, at.z - this.ear.z) : 0; }, out: () => knoten(), emit: (...a) => meldungen.push(a) };

// Truhen
const T = new Truhenklang(sound, { truhe: ['t1', 't2'], kiste: ['k1'], nah: 'nah' }); await new Promise(f => setTimeout(f));
const truhe = (cid, x, y = 0, kind = 'chest') => ({ cid, kind, x, y, z: 0, opened: false }), a = truhe('c1', 3), liste = [a, truhe('c2', 12.9), truhe('c3', 14), truhe('c4', 2, 4), truhe('a1', 1, 0, 'crate')];
T.schritt(liste); assert.deepEqual([...T.stimmen.keys()], ['c1', 'c2'], 'nur geschlossene Truhen in der Nähe, nicht im Stockwerk darüber, keine Munitionskiste');
assert.ok(T.stimmen.get('c1').g.gain.value > T.stimmen.get('c2').g.gain.value * 20, 'näher ist lauter'); const q = T.stimmen.get('c1').q; assert.ok(Math.abs(q.loopEnd - q.loopStart - 6) < 1e-9, 'Schleife genau ganze Sekunden');
a.opened = true; T.schritt(liste); assert.ok(!T.stimmen.has('c1'), 'geöffnet: Klingen endet'); T.schritt(liste, false); assert.equal(T.stimmen.size, 0); assert.equal(laeuft.size, 0, 'keine Stimme bleibt hängen');
gestartet.length = 0; for (let i = 0; i < 6; i++) T.oeffne('chest'); T.oeffne('crate', { x: 5, y: 0, z: 0 }, 'kiste1'); const n = gestartet.map(o => o.buffer.name);
assert.ok(n.slice(0, 6).every((x, i) => /^t/.test(x) && x !== n[i - 1]), 'nie zweimal dieselbe Aufnahme'); assert.equal(n[6], 'k1'); assert.deepEqual(meldungen.map(m => [m[0], m[3]]), [['chest', 'kiste1']], 'nur fremde Kisten in der Geräusch-Anzeige');
T.oeffne('chest', { x: 400, y: 0, z: 0 }); sound.stumm = true; T.oeffne('chest'); T.schritt(liste); assert.equal(gestartet.length, 7, 'zu weit weg oder Lobby offen: still'); assert.equal(T.stimmen.size, 0); sound.stumm = false; laeuft.clear();

// Hörweiten: am Rand still, Öffnen trägt weniger weit als Zuschlagen
const D = new Tuerklang(sound, {}); for (const [typ, weit] of Object.entries(HOERWEITE)) { const t = ['stahl', 'gitter'].includes(typ) ? { typ: 'haus', blatt: typ } : { typ: typ === 'holz' ? 'haus' : typ };
  assert.ok(D.staerke(t, false, weit - 1) > 0 && D.staerke(t, false, weit) === 0 && D.staerke(t, true, weit * 0.8) === 0, `Hörweite ${typ}`); }
gestartet.length = 0; T.oeffne('chest', { x: 29, y: 0, z: 0 }); T.oeffne('chest', { x: 31, y: 0, z: 0 }); T.oeffne('crate', { x: 26, y: 0, z: 0 }); assert.equal(gestartet.length, 1, 'Truhe bis 30 m, Munitionskiste bis 25 m'); laeuft.clear();

// Luftfahrzeuge
const M = new Motorklang(sound, { heli: { voll: 'hv' }, jet: { leer: 'jl', voll: 'jv' } }); await new Promise(f => setTimeout(f));
const f = (id, a, x, n, vx = 0) => ({ id, a, laeuft: true, gas: vx > 0, z: { x, y: 0, z: 0, vx, vz: 0, n } }), lauf = (l, k = 60, ich = null, tu = () => {}) => { for (let i = 0; i < k; i++) { tu(); M.update(1 / 30, l, ich); } };
const jet = f(1, 'jet', 50, 1), auto = f(2, 'auto', 20, 0); lauf([jet, auto]); const s = M.stimmen.get(1); assert.ok(!M.stimmen.get(2).quellen, 'Auto bleibt gerechnet');
const leer = s.schicht.leer.gain.value; assert.ok(leer > s.schicht.voll.gain.value, 'Stand: Leerlauf überwiegt'); jet.gas = true; jet.z.vx = 200; lauf([jet, auto]); assert.ok(s.schicht.voll.gain.value > 0.95 && s.schicht.leer.gain.value < 0.3, 'Vollgas: Schub überwiegt');
const steht = s.quellen[0].playbackRate.value; jet.z.x = 400; lauf([jet], 40, null, () => { jet.z.x -= 3; }); const kommt = s.quellen[0].playbackRate.value; lauf([jet], 40, null, () => { jet.z.x += 3; }); const geht = s.quellen[0].playbackRate.value;
assert.ok(kommt > steht * 1.2 && geht < steht * 0.9, `Doppler: ${geht.toFixed(2)} < ${steht.toFixed(2)} < ${kommt.toFixed(2)}`);
const heli = f(3, 'heli', 10, 1); lauf([heli]); const h = M.stimmen.get(3), laut = h.quellen[0].playbackRate.value; heli.z.n = 0.3; lauf([heli]); assert.ok(h.quellen[0].playbackRate.value < laut * 0.75, 'Rotor läuft langsamer aus');
lauf([heli], 5, heli); assert.ok(h.f.frequency.value < 2000, 'im eigenen Helikopter gedämpft'); M.aus(); assert.equal(laeuft.size, 0, 'alle Motoren aus');
console.log('OK · Truhen, Helikopter, Jagdflugzeug'); process.exit(0);
