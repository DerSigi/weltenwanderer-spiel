// Motoren, Rotor und Hupe (WebAudio, ohne Dateien). Nur die nächsten Fahrzeuge klingen; jedes hat eine Stimme aus zwei Schwingungen und Rauschen.
import { FAHRZEUGE } from './fahrzeugDaten.js';

const WEIT = { auto: 170, motorrad: 200, boot: 170, heli: 420, panzer: 260, jet: 650 }, STIMMEN = 4;
// leer/voll: Grundton im Leerlauf und bei Vollgas (Hz), farbe: Tiefpass, rausch: Anteil Rauschen
const KLANG = { auto: { leer: 27, voll: 88, farbe: 520, rausch: 0.16, laut: 0.32 }, motorrad: { leer: 32, voll: 150, farbe: 1250, rausch: 0.1, laut: 0.3 }, boot: { leer: 30, voll: 118, farbe: 700, rausch: 0.3, laut: 0.3 }, heli: { leer: 20, voll: 24, farbe: 360, rausch: 0.75, laut: 0.5 }, panzer: { leer: 21, voll: 58, farbe: 420, rausch: 0.42, laut: 0.55 }, jet: { leer: 70, voll: 210, farbe: 900, rausch: 1.5, laut: 0.42 } };

export class Motorklang {
  constructor(sound) { this.sound = sound; this.stimmen = new Map(); this.meldeT = 0; }
  neu(f) {
    const s = this.sound, c = s.ctx, k = KLANG[f.a], st = { a: f.a, dreh: 0 };
    st.o1 = c.createOscillator(); st.o1.type = 'sawtooth'; st.o2 = c.createOscillator(); st.o2.type = 'square'; st.o2.detune.value = 9;
    st.r = c.createBufferSource(); st.r.buffer = s.noise; st.r.loop = true; st.rf = c.createBiquadFilter(); st.rf.type = 'bandpass'; st.rf.frequency.value = f.a === 'heli' ? 300 : f.a === 'panzer' ? 480 : f.a === 'jet' ? 700 : 900; st.rf.Q.value = 0.6; st.rg = c.createGain(); st.rg.gain.value = k.rausch;
    st.f = c.createBiquadFilter(); st.f.type = 'lowpass'; st.f.frequency.value = k.farbe; st.mg = c.createGain(); st.mg.gain.value = 0.5; const g2 = c.createGain(); g2.gain.value = 0.35;
    st.g = c.createGain(); st.g.gain.value = 0; st.puls = c.createGain(); st.puls.gain.value = 1;
    st.o1.connect(st.mg); st.o2.connect(g2).connect(st.mg); st.mg.connect(st.f).connect(st.puls); st.r.connect(st.rf).connect(st.rg).connect(st.puls);
    if (f.a === 'heli') { st.lfo = c.createOscillator(); st.lfo.type = 'sawtooth'; st.lfo.frequency.value = 11; st.lg = c.createGain(); st.lg.gain.value = -0.62; st.lfo.connect(st.lg).connect(st.puls.gain); st.lfo.start(); st.puls.gain.value = 0.55; }
    st.p = c.createPanner(); st.p.panningModel = 'equalpower'; st.p.distanceModel = 'linear'; st.p.rolloffFactor = 0; st.puls.connect(st.g).connect(st.p).connect(s.groups.world); st.o1.start(); st.o2.start(); st.r.start(); return st;
  }
  weg(id, st) { const t = this.sound.ctx.currentTime; st.g.gain.setTargetAtTime(0, t, 0.08); for (const o of [st.o1, st.o2, st.r, st.lfo]) o?.stop(t + 0.5); setTimeout(() => st.p.disconnect(), 700); this.stimmen.delete(id); }
  /** liste: Fahrzeuge { id, a, z, laeuft, gas }, ich = eigenes Fahrzeug. */
  update(dt, liste, ich) {
    const s = this.sound; if (!s.ctx || !s.ear) return; if (s.stumm) { this.aus(); return; } const nah = [];
    for (const f of liste) if (f.laeuft) { const d = Math.hypot(f.z.x - s.ear.x, f.z.y - s.ear.y, f.z.z - s.ear.z); if (d < WEIT[f.a]) nah.push([d, f]); }
    nah.sort((a, b) => a[0] - b[0]); nah.length = Math.min(nah.length, STIMMEN); for (const [id, st] of this.stimmen) if (!nah.some(([, f]) => f.id === id && f.a === st.a)) this.weg(id, st);
    this.meldeT -= dt; const melden = this.meldeT <= 0; if (melden) this.meldeT = 0.55; const t = s.ctx.currentTime;
    for (const [d, f] of nah) {
      let st = this.stimmen.get(f.id); if (!st) this.stimmen.set(f.id, st = this.neu(f)); const k = KLANG[f.a], q = FAHRZEUGE[f.a], v = Math.hypot(f.z.vx, f.z.vz), innen = f === ich;
      // Drehzahl: Gänge beim Auto und Motorrad, sonst stufenlos
      let n; if (f.a === 'heli') n = f.z.n; else if (f.a === 'jet') n = f.z.n * (0.45 + 0.55 * Math.min(1, v / q.vmax)) * (f.gas ? 1 : 0.88); else { const r = Math.min(1, v / q.vmax); if (q.art === 'land') { const g = Math.min(3, r * 4 | 0); n = 0.22 + (r * 4 - g) * 0.6 + g * 0.06; } else n = 0.15 + r * 0.8; n = Math.max(n, f.gas ? 0.42 : 0.08) * (f.gas ? 1 : 0.86); }
      st.dreh += (n - st.dreh) * (1 - Math.exp(-6 * dt)); const hz = k.leer + (k.voll - k.leer) * st.dreh; st.o1.frequency.setTargetAtTime(hz, t, 0.05); st.o2.frequency.setTargetAtTime(hz / 2, t, 0.05);
      if (st.lfo) { st.lfo.frequency.setTargetAtTime(3 + 10 * f.z.n, t, 0.1); st.o1.frequency.setTargetAtTime(55 + 60 * f.z.n, t, 0.1); st.o2.frequency.setTargetAtTime(27 + 30 * f.z.n, t, 0.1); }
      st.f.frequency.setTargetAtTime(k.farbe * (0.6 + st.dreh * 0.9) * (d > 60 ? 0.6 : 1), t, 0.08); st.rg.gain.setTargetAtTime(k.rausch * (0.4 + (q.art === 'luft' ? f.z.n : v / q.vmax) * 1.2), t, 0.1);
      const laut = k.laut * (innen ? 0.62 : 1) * (0.55 + st.dreh * 0.45) * (q.art === 'luft' ? f.z.n : 1) * Math.max(0, 1 - d / WEIT[f.a]) / (1 + d / (f.a === 'jet' ? 75 : f.a === 'heli' ? 45 : f.a === 'panzer' ? 26 : 16)); st.g.gain.setTargetAtTime(laut, t, 0.06);
      const P = st.p; if (P.positionX) { P.positionX.setTargetAtTime(f.z.x, t, 0.02); P.positionY.setTargetAtTime(f.z.y + 1, t, 0.02); P.positionZ.setTargetAtTime(f.z.z, t, 0.02); } else P.setPosition(f.z.x, f.z.y + 1, f.z.z);
      if (melden && !innen && laut > 0.012) s.emit('motor', { x: f.z.x, y: f.z.y + 1, z: f.z.z }, Math.min(1, laut * 4), 'fz' + f.id);
    }
  }
  hupe(z) { const at = { x: z.x, y: z.y + 1, z: z.z }, k = 0.5 / (1 + this.sound.dist(at) / 25); this.sound.beep(392, 0.45, 'sawtooth', 0.16 * k * 2, 1, at); this.sound.beep(494, 0.45, 'sawtooth', 0.12 * k * 2, 1, at); this.sound.emit('motor', at, k * 1.6, 'hupe'); }
  scheppern(z, h) { const at = { x: z.x, y: z.y + 0.6, z: z.z }, k = Math.min(1, h / 14) / (1 + this.sound.dist(at) / 18); this.sound.click(260, 0.28, 0.7 * k, 'lowpass', 0.8, 0, at); this.sound.click(1900, 0.18, 0.4 * k, 'bandpass', 2.5, 0.01, at); this.sound.click(3400, 0.3, 0.2 * k, 'bandpass', 3, 0.06, at); }
  aus() { for (const [id, st] of [...this.stimmen]) this.weg(id, st); }
}
