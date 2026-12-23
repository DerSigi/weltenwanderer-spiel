// Schießen aus der Hüfte: je Waffe eine eigene Bewegung, zusätzlich zum kurzen Ruck in egoWaffe.js. Nur Anzeige: Rückstoß, Streuung und
// Schaden stehen in main.js und weapons.js. Beim Zielen blendet egoWaffe.js alles hier aus, das Visier bleibt ruhig.
//
// Ablauf: Beim ersten Schuss geht die Waffe in den Anschlag (auch aus dem Sprint), jeder Schuss schiebt sie langsam federnd in die Schulter,
// Dauerfeuer baut Druck auf, danach folgt die eigene Nachbewegung (Pumpen, Repetieren, Hochreißen), zuletzt sinkt sie in die Ruhe.
// Ohne three.js und DOM (Test: tools/test-hueftschuss.mjs). Bilder: node tools/bewegung-bilder.mjs <Ordner> huefte [id …]

/** Gedämpfte Feder, in festen Teilschritten gerechnet (unabhängig von der Bildrate). */
export class Feder {
  constructor(haerte, daempfung) { this.k = haerte; this.d = daempfung; this.x = 0; this.v = 0; }
  schritt(dt, ziel = 0) { const n = Math.ceil(dt * 240) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((ziel - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; }
  null() { this.x = this.v = 0; }
}

const { sin, max, min, exp, PI } = Math, klemm = (v) => max(0, min(1, v)), sanft = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };

// lage    Anschlag gegenüber der Ruhe: nicken, gieren, rollen, x, y, z
// halt    Sekunden, die der Anschlag nach dem letzten Schuss bleibt
// tritt   langsamer Stoß in die Schulter (m/s), kipp = langsames Hochwandern der Mündung (rad/s)
// weben   seitliches Wandern je Schuss (rad/s), takt = Winkel je Schuss: klein wandert weit, groß wechselt schnell die Seite
// druck   Aufbau je Schuss (0…1), vor = so weit lehnt man sich bei vollem Druck hinein (m), zittern = Unruhe dabei (rad)
// nach    Nachbewegungen [von, bis, nicken, gieren, rollen, x, y, z] in Sekunden nach dem Schuss, weich hin und zurück
// repetiert  rechte Hand geht zum Verschluss [von, bis]
export const HUEFTSCHUSS = {
  stechling:    { lage: [0, -0.03, 0.03, -0.045, 0.022, -0.045], halt: 0.55, tritt: 0.16, kipp: 1.5, weben: 0.5, takt: 2.4, druck: 0.16, vor: 0.012, zittern: 0.002, nach: [] },
  donnerhahn:   { lage: [0.02, -0.03, 0.03, -0.05, 0.02, -0.035], halt: 0.8, tritt: 0.42, kipp: 2.6, weben: 0.9, takt: 2, druck: 0.2, vor: 0, zittern: 0.002, nach: [[0.02, 0.62, 0.2, 0.03, 0.1, 0.01, 0.022, 0.03]] },
  wespe:        { lage: [-0.01, -0.03, 0.05, -0.035, 0.02, 0.035], halt: 0.5, tritt: 0.09, kipp: 0.42, weben: 0.42, takt: 0.9, druck: 0.09, vor: 0.022, zittern: 0.007, nach: [] },
  grenzer:      { lage: [-0.01, -0.03, 0.04, -0.03, 0.022, 0.04], halt: 0.55, tritt: 0.14, kipp: 0.62, weben: 0.45, takt: 0.7, druck: 0.1, vor: 0.02, zittern: 0.006, nach: [] },
  dreischlag:   { lage: [-0.01, -0.03, 0.03, -0.03, 0.02, 0.03], halt: 0.7, tritt: 0.24, kipp: 1.05, weben: 0.5, takt: 1.3, druck: 0.16, vor: 0.016, zittern: 0.004, nach: [[0.1, 0.55, 0.05, 0.01, 0.05, 0, 0.004, 0.012]] },
  hornisse:     { lage: [0.01, 0.02, -0.06, -0.02, -0.012, 0.055], halt: 0.75, tritt: 0.16, kipp: 0.4, weben: 0.75, takt: 0.45, druck: 0.05, vor: 0.034, zittern: 0.011, nach: [] },
  flintbuechse: { lage: [0, -0.02, 0.04, -0.03, 0.012, 0.035], halt: 1, tritt: 0.62, kipp: 2, weben: 0.6, takt: 2.6, druck: 0.2, vor: 0.01, zittern: 0, nach: [[0.14, 0.5, 0.17, 0.1, 0.26, -0.012, 0.012, 0.03], [0.4, 0.74, -0.05, 0, -0.05, 0, -0.004, -0.024]] },
  doppelzorn:   { lage: [0, -0.02, 0.03, -0.03, 0.012, 0.03], halt: 0.8, tritt: 0.85, kipp: 3, weben: 1, takt: 3, druck: 0.3, vor: 0, zittern: 0, nach: [[0.04, 0.66, 0.13, -0.05, -0.1, 0.01, 0.012, 0.03]] },
  falkenauge:   { lage: [0, -0.03, 0.03, -0.035, 0.018, 0.03], halt: 1.5, tritt: 0.7, kipp: 2.2, weben: 0.5, takt: 2, druck: 0.2, vor: 0, zittern: 0, nach: [[0.26, 1.24, 0.12, 0.2, 0.32, -0.035, 0.012, 0.02], [0.98, 1.4, -0.03, 0, -0.04, 0, -0.004, -0.014]], repetiert: [0.2, 1.22] },
  sternbrecher: { lage: [0, -0.02, 0.04, -0.03, 0.018, 0.02], halt: 0.7, tritt: 0.1, kipp: 0.22, weben: 0.25, takt: 1.1, druck: 0.08, vor: 0.028, zittern: 0.013, nach: [[0.06, 0.7, -0.03, 0, 0.05, 0, -0.01, 0.01]] },
};
/** Neue Waffe ohne eigenen Eintrag: Bewegung einer Waffe mit demselben Klang. */
const NACH_KLANG = { pistol: 'stechling', revolver: 'donnerhahn', smg: 'wespe', rifle: 'grenzer', lmg: 'hornisse', shotgun: 'flintbuechse', sniper: 'falkenauge', energy: 'sternbrecher' };
export const hueftschussVon = (id, klang) => HUEFTSCHUSS[id] || HUEFTSCHUSS[NACH_KLANG[klang] || 'grenzer'];

export class Hueftschuss {
  p = null; t = 9; n = 0; an = 0; druck = 0; uhr = 0;
  v = [0, 0, 0, 0, 0, 0]; // Ergebnis: nicken, gieren, rollen, x, y, z gegenüber der Ruhehaltung
  hand = 0;               // 0…1 rechte Hand am Verschluss
  sZ = new Feder(95, 12); sX = new Feder(80, 11); sY = new Feder(70, 10.5);
  setze(id, klang) { this.p = id ? hueftschussVon(id, klang) : null; this.t = 9; this.n = this.an = this.druck = this.hand = 0; this.v.fill(0); this.sZ.null(); this.sX.null(); this.sY.null(); }
  /** zufall = 0…1, nur für kleine Unterschiede von Schuss zu Schuss. */
  schuss(zufall = 0.5) {
    const p = this.p; if (!p) return; const z = 0.88 + zufall * 0.24, weich = 1 - 0.35 * this.druck; this.t = 0; this.n++;
    this.sZ.v += p.tritt * z; this.sX.v += p.kipp * z * weich; this.sY.v += p.weben * (sin(this.n * p.takt) + (zufall - 0.5) * 0.6);
    this.druck = min(1, this.druck + p.druck);
  }
  /** laedt = Nachladen läuft: der Anschlag wird sofort aufgegeben. */
  update(dt, laedt = false) {
    const p = this.p, v = this.v; if (!p) return v; this.t += dt; this.uhr += dt; const t = this.t, halten = t < p.halt && !laedt;
    this.an += ((halten ? 1 : 0) - this.an) * (1 - exp(-dt * (halten ? 26 : laedt ? 14 : 5))); if (t > 0.2) this.druck *= exp(-dt * 3.2);
    const a = this.an, d = this.druck, zit = p.zittern * d * (t < 0.2 ? 1 : exp(-(t - 0.2) * 7)), u = this.uhr;
    this.sZ.schritt(dt); this.sX.schritt(dt); this.sY.schritt(dt);
    for (let i = 0; i < 6; i++) v[i] = p.lage[i] * a;
    v[0] += this.sX.x + zit * sin(u * 57); v[1] += this.sY.x + zit * 0.7 * sin(u * 43 + 1); v[2] += this.sY.x * 0.9 + zit * 1.4 * sin(u * 37 + 2);
    v[3] -= this.sY.x * 0.05; v[4] += this.sX.x * 0.04; v[5] += this.sZ.x - p.vor * d * a;
    if (!laedt) for (const b of p.nach) if (t > b[0] && t < b[1]) { const k = (t - b[0]) / (b[1] - b[0]), w = sanft(k * 2.6) * sanft((1 - k) * 1.7); for (let i = 0; i < 6; i++) v[i] += b[i + 2] * w; }
    const r = p.repetiert; this.hand = r && !laedt ? sanft((t - r[0]) / 0.16) * sanft((r[1] - t) / 0.2) : 0;
    return v;
  }
}
