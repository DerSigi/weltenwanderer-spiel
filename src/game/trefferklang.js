// Töne für eigene Treffer, passend zu den Marken in src/ui/treffermarke.js. Kurz und trocken, damit sie auch bei Dauerfeuer nicht nerven:
// Leben = weicher Schlag mit Klick, Schild = heller Glasklang, Rüstung = Metall, Kopf = zusätzlich ein klarer hoher Ton, Bruch = Splitter,
// Ausschaltung = tiefer Schlag mit zwei steigenden Tönen. Lautstärke: Gruppe „Eigene Aktionen und Menü“.
const zufall = (a, b) => a + (b - a) * Math.random();

/** sound = Sound-Instanz (sound.js) */
export function createTrefferklang(sound) {
  let naechster = 0;
  function huelle(g, t, dauer, laut) { const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(laut, t + 0.002); p.exponentialRampToValueAtTime(laut * 0.03, t + dauer); p.linearRampToValueAtTime(0, t + dauer + 0.02); }
  function ton(z, wann, art, f0, f1, dauer, laut) {
    const c = sound.ctx, t = c.currentTime + wann, o = c.createOscillator(), g = c.createGain(); o.type = art; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer); huelle(g, t, dauer, laut); o.connect(g).connect(z); o.start(t); o.stop(t + dauer + 0.03);
  }
  function rauschen(z, wann, filter, f, q, dauer, laut) {
    const c = sound.ctx, t = c.currentTime + wann, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = sound.noise; b.type = filter; b.frequency.value = f; b.Q.value = q; huelle(g, t, dauer, laut); s.connect(b).connect(g).connect(z); s.start(t, Math.random() * 0.2); s.stop(t + dauer + 0.03);
  }
  const bereit = () => sound.ctx && !sound.stumm;
  return {
    treffer(art = 'leben', kopf = false) {
      if (!bereit()) return; const jetzt = sound.ctx.currentTime; if (jetzt < naechster) return; naechster = jetzt + 0.035; const z = sound.out(null, 0.32, 'ui'), v = zufall(0.97, 1.03);
      if (art === 'schild') { ton(z, 0, 'sine', 1980 * v, 1900 * v, 0.11, 0.2); ton(z, 0, 'sine', 3010 * v, 2950 * v, 0.07, 0.1); rauschen(z, 0, 'bandpass', 5200, 1.4, 0.025, 0.2); }
      else if (art === 'ruestung') { ton(z, 0, 'triangle', 760 * v, 700 * v, 0.09, 0.24); ton(z, 0, 'sine', 1430 * v, 1390 * v, 0.12, 0.12); rauschen(z, 0, 'bandpass', 2600, 2.5, 0.05, 0.32); }
      else { ton(z, 0, 'sine', 330 * v, 170 * v, 0.07, 0.32); rauschen(z, 0, 'bandpass', 2300, 1, 0.03, 0.34); }
      if (kopf) { ton(z, 0.012, 'sine', 2640, 2610, 0.2, 0.2); ton(z, 0.012, 'triangle', 1320, 1310, 0.1, 0.12); }
    },
    /** Schild oder Rüstungsteil des Gegners ist gerade zerbrochen */
    bruch(art = 'schild') {
      if (!bereit()) return; const z = sound.out(null, 0.8, 'ui'), tief = art === 'ruestung' ? 0.55 : 1; rauschen(z, 0, art === 'ruestung' ? 'bandpass' : 'highpass', 3000 * tief, 0.8, 0.13, 0.32);
      for (let i = 0; i < 8; i++) { const f = zufall(2200, 5200) * tief; ton(z, (i / 8) ** 1.4 * 0.24, 'sine', f, f * 0.97, zufall(0.06, 0.14), 0.12 * (1 - i / 11)); }
    },
    kill(kopf = false) {
      if (!bereit()) return; const z = sound.out(null, 0.55, 'ui'); ton(z, 0, 'sine', 150, 52, 0.2, 0.5); rauschen(z, 0, 'lowpass', 1100, 0.7, 0.07, 0.35);
      ton(z, 0.05, 'triangle', 784, 784, 0.13, 0.2); ton(z, 0.13, 'triangle', 1175, 1175, 0.26, 0.2); if (kopf) ton(z, 0.13, 'sine', 2349, 2349, 0.3, 0.12);
    },
  };
}
