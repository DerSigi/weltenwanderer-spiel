// Töne für Schaden am eigenen Körper, passend zur Trefferanzeige (src/ui/trefferanzeige.js): heller Klang = Schild, Klirren = Schild bricht,
// dumpfer Einschlag = Leben, Metall = Rüstung, Husten = Giftgas. Treffer kommen aus der Richtung der Quelle. Lautstärke: Gruppe „Eigene Aktionen und Menü“.
const zufall = (a, b) => a + (b - a) * Math.random();
const HUSTEN_PAUSE = [3.2, 5]; // s zwischen zwei Hustern im Gas

/** sound = Sound-Instanz (sound.js) */
export function createSchadenklang(sound) {
  let naechster = 0, husten = 0;
  /** Punkt nah am Ohr in Richtung der Quelle: nur die Richtung zählt, nicht die Entfernung. */
  function richtung(von) {
    const o = sound.ear; if (!von || !o) return null; const dx = von.x - o.x, dz = von.z - o.z, l = Math.hypot(dx, dz); return l < 0.4 ? null : { x: o.x + dx / l * 2, y: o.y, z: o.z + dz / l * 2 };
  }
  /** Klingt weicher aus als sound.env, sonst bleibt von kurzen Tönen nur ein Klick. */
  function huelle(g, t, anstieg, dauer, laut) { const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(laut, t + anstieg); p.exponentialRampToValueAtTime(laut * 0.03, t + dauer); p.linearRampToValueAtTime(0, t + dauer + 0.025); }
  function ton(ziel, wann, art, f0, f1, dauer, laut, anstieg = 0.003) {
    const c = sound.ctx, t = c.currentTime + wann, o = c.createOscillator(), g = c.createGain(); o.type = art; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
    huelle(g, t, anstieg, dauer, laut); o.connect(g).connect(ziel); o.start(t); o.stop(t + dauer + 0.03);
  }
  function rauschen(ziel, wann, filter, f0, f1, q, dauer, laut, anstieg = 0.002) {
    const c = sound.ctx, t = c.currentTime + wann, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = sound.noise; f.type = filter; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dauer);
    huelle(g, t, anstieg, dauer, laut); s.connect(f).connect(g).connect(ziel); s.start(t, Math.random() * 0.2); s.stop(t + dauer + 0.03);
  }
  return {
    /** Wie treffer() der Anzeige: von = Ort der Quelle oder null, leben/schild = verlorene Punkte, bruch = Schild zerbrochen. */
    treffer({ von = null, leben = 0, schild = 0, bruch = false, ruest = 0 }) {
      if (!sound.ctx) return; const jetzt = sound.ctx.currentTime; if (jetzt < naechster && !bruch) return; naechster = jetzt + 0.05; // viele Treffer im selben Augenblick klingen als einer
      const z = sound.out(richtung(von), 0.8, 'ui'), k = 0.6 + 0.4 * Math.min(1, (leben + schild) / 40);
      if (bruch) { // Klirren: heller Schlag, dann fallende Splitter
        rauschen(z, 0, 'highpass', 2600, 5200, 0.7, 0.22, 0.34); ton(z, 0, 'triangle', 900, 210, 0.3, 0.2);
        for (let i = 0; i < 12; i++) { const f = zufall(2300, 6200); ton(z, 0.02 + (i / 12) ** 1.4 * 0.42 + zufall(0, 0.02), 'sine', f, f * 0.97, zufall(0.07, 0.2), 0.13 * (1 - i / 16)); }
      } else if (schild > 0) { // Glockiger Schlag mit unreinen Obertönen
        const f = zufall(1120, 1240); ton(z, 0, 'sine', f, f * 0.94, 0.24, 0.36 * k); ton(z, 0, 'sine', f * 1.51, f * 1.45, 0.17, 0.23 * k); ton(z, 0, 'sine', f * 2.76, f * 2.7, 0.1, 0.13 * k); rauschen(z, 0, 'bandpass', 4200, 3000, 1.2, 0.05, 0.34 * k);
      }
      if (ruest > 0) { const f = zufall(560, 640); ton(z, 0, 'triangle', f, f * 0.9, 0.16, 0.3); ton(z, 0, 'sine', f * 2.31, f * 2.25, 0.2, 0.14); rauschen(z, 0, 'bandpass', 2700, 1900, 2, 0.07, 0.4); } // Platte: dumpfes Metall
      if (leben > 0) { // Schlag in den Körper
        ton(z, 0, 'sine', zufall(150, 175), 46, 0.2, 0.75 * k); rauschen(z, 0, 'lowpass', 900, 160, 0.6, 0.13, 0.85 * k); rauschen(z, 0, 'bandpass', 2100, 1200, 0.8, 0.06, 0.5 * k);
      }
    },
    /** Schaden durch Giftgas: beim ersten Mal sofort husten, danach in Abständen. */
    gas() {
      if (!sound.ctx || sound.ctx.currentTime < husten) return; husten = sound.ctx.currentTime + zufall(...HUSTEN_PAUSE);
      const z = sound.out(null, 1, 'ui'), h = zufall(0.92, 1.08); let t = 0;
      for (let i = 0, n = Math.random() < 0.4 ? 3 : 2; i < n; i++) { // je Stoß: Knall der Stimmritze, Luft durch den Rachen, etwas Stimme
        const l = 1 - i * 0.18, d = zufall(0.15, 0.2);
        rauschen(z, t, 'bandpass', 1500 * h, 900 * h, 1.4, d, 0.5 * l, 0.006); rauschen(z, t, 'bandpass', 620 * h, 430 * h, 2.2, d * 1.15, 0.75 * l, 0.006); ton(z, t, 'sawtooth', 185 * h, 115 * h, d * 0.7, 0.07 * l, 0.01); t += d + zufall(0.08, 0.14);
      }
    },
  };
}
