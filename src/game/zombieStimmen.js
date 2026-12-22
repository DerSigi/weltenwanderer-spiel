// Stimmen und Geräusche des Zombie-Modus, live erzeugt: ein rauer Kehlton mit Atem läuft durch zwei Filter, die Mund und Rachen nachbilden.
//   tief = Tonhöhe in Hz, dauer in s, laut, rau = Anteil Atemgeräusch
const STIMME = {
  schlurfer: { tief: 82, dauer: 1.5, laut: 0.3, rau: 0.5 }, laeufer: { tief: 128, dauer: 0.9, laut: 0.34, rau: 0.9 }, spucker: { tief: 96, dauer: 1.2, laut: 0.3, rau: 1.2 },
  brocken: { tief: 58, dauer: 1.7, laut: 0.42, rau: 0.4 }, koloss: { tief: 40, dauer: 2.2, laut: 0.7, rau: 0.5 },
};
const HOERWEITE = 38, MAX_STIMMEN = 7;

export function createZombieStimmen(sound) {
  let laufend = [];
  const zufall = (a, b) => a + Math.random() * (b - a);
  /** Grundlaut. wut 0 = Stöhnen, 1 = Angriff; ende = Tonhöhe am Schluss im Verhältnis zum Anfang */
  function laut(art, at, { wut = 0, ende = 0.75, dauer = 1, stark = 1 } = {}) {
    const c = sound.ctx, s = STIMME[art]; if (!c || sound.stumm || !s) return; const d = sound.dist(at), weit = art === 'koloss' ? 2.2 : 1, v = s.laut * stark * (1 + 0.5 * wut) / (1 + (d / (7 * weit)) ** 1.4); if (d > HOERWEITE * weit || v < 0.01) return;
    const t = c.currentTime; laufend = laufend.filter(x => x > t); if (laufend.length >= MAX_STIMMEN && !wut) return;
    const lang = s.dauer * dauer * zufall(0.8, 1.25), f = s.tief * zufall(0.88, 1.14) * (1 + 0.45 * wut); laufend.push(t + lang);
    const ton = c.createOscillator(), rasseln = c.createOscillator(), rTiefe = c.createGain(), atem = c.createBufferSource(), aG = c.createGain(), summe = c.createGain(), huelle = c.createGain();
    ton.type = 'sawtooth'; ton.frequency.setValueAtTime(f * 0.86, t); ton.frequency.linearRampToValueAtTime(f * (1.08 + 0.2 * wut), t + lang * 0.35); ton.frequency.linearRampToValueAtTime(f * ende, t + lang);
    rasseln.type = 'square'; rasseln.frequency.setValueAtTime(zufall(17, 27), t); rasseln.frequency.linearRampToValueAtTime(zufall(11, 20), t + lang); rTiefe.gain.value = 0.42; rasseln.connect(rTiefe).connect(summe.gain); summe.gain.value = 0.55;
    atem.buffer = sound.noise; atem.loop = true; aG.gain.value = s.rau * (0.35 + 0.5 * wut); ton.connect(summe); atem.connect(aG).connect(summe);
    const aus = c.createGain(); aus.gain.value = 1;
    for (const [von, bis, q, g] of [[430, 620 + 200 * wut, 5, 1], [980, 1250 + 300 * wut, 7, 0.55], [2500, 2300, 4, 0.16 + 0.2 * wut]]) { const b = c.createBiquadFilter(), bg = c.createGain(), k = 0.8 + s.tief / 420; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(von * k, t); b.frequency.linearRampToValueAtTime(bis * k, t + lang * 0.4); b.frequency.linearRampToValueAtTime(von * k * 0.85, t + lang); bg.gain.value = g * 2.2; summe.connect(b).connect(bg).connect(aus); }
    huelle.gain.setValueAtTime(0.0001, t); huelle.gain.exponentialRampToValueAtTime(v, t + lang * (wut ? 0.08 : 0.25)); huelle.gain.setValueAtTime(v, t + lang * 0.55); huelle.gain.exponentialRampToValueAtTime(0.0001, t + lang);
    aus.connect(huelle).connect(sound.out(at, lang)); for (const q of [ton, rasseln, atem]) { q.start(t); q.stop(t + lang + 0.05); }
  }
  const nass = (at, v, hoch) => { v /= 1 + sound.dist(at) / 9; if (v < 0.01) return; sound.click(hoch, 0.16, v, 'bandpass', 1.1, 0, at); sound.click(hoch * 0.4, 0.24, v * 0.9, 'lowpass', 0.8, 0.03, at); };
  return {
    laut, stoehnen: (art, at) => { laut(art, at, { ende: zufall(0.6, 0.95) }); sound.emit('step', at, 0.25); },
    angriff: (art, at) => laut(art, at, { wut: 1, dauer: 0.55 }), sterben: (art, at) => laut(art, at, { wut: 0.4, ende: 0.4, dauer: 0.8, stark: 0.9 }),
    spucken(at) { laut('spucker', at, { wut: 0.8, dauer: 0.4 }); nass(at, 0.5, 1500); }, platschen: (at) => { nass(at, 0.6, 900); nass(at, 0.25, 3200); },
    /** Welle beginnt: tiefes Horn in der Ferne. */
    horn() { sound.beep(98, 1.9, 'sawtooth', 0.09, 0.94); sound.beep(147, 1.9, 'triangle', 0.12, 0.94); },
  };
}
