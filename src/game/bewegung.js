// Haltung und Anlauf: reine Rechenlogik ohne three.js und DOM (Test: tools/test-bewegung.mjs).
// Ducken, Aufstehen und Sprinten brauchen einen Moment. Kapselhöhe, Augenhöhe und Tempo hängen an derselben Höhe,
// damit Deckung genau dann schützt, wenn auch die Kamera unten ist.
export const HALTUNG = { stand: { h: 1.8, eye: 1.65, speed: 4.8 }, crouch: { h: 1.2, eye: 1.1, speed: 2.4 }, prone: { h: 0.6, eye: 0.42, speed: 1.0 }, slide: { h: 0.9, eye: 0.8, speed: 0 } };
export const SPRINT = 1.6; // Sprint = Gehtempo × 1,6
/** Mit dem Messer in der Hand läuft man schneller als mit einer Waffe: Faktor auf Gehen, Ducken und Sprint. */
export const MESSER_TEMPO = 1.2;
/** Niedergeschlagen am Boden: Tempo in m/s. `schub` liegt über GROUND_ACCEL, sonst hält die Bodenreibung so langsame Bewegungen fast fest. */
export const KRIECHEN = { tempo: 1.5, schub: 40 };
/** Tempoänderung in m/s²: gehen = bis Gehtempo, sprint = Gehtempo → Sprint in 0,8 s, bremse = Loslassen. */
export const RATE = { gehen: 16, sprint: HALTUNG.stand.speed * (SPRINT - 1) / 0.8, bremse: 14 };

const stuetz = (xs, ys) => (x) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
};
const { stand: S, crouch: C, prone: P, slide: L } = HALTUNG;
/** Augenhöhe zur Kapselhöhe. */
export const augeBei = stuetz([P.h, L.h, C.h, S.h], [P.eye, L.eye, C.eye, S.eye]);
/** Gehtempo zur Kapselhöhe. */
export const tempoBei = stuetz([P.h, C.h, S.h], [P.speed, C.speed, S.speed]);

/** Dauer eines Haltungswechsels in Sekunden. */
export function wechselDauer(von, nach, ziel) {
  const weg = Math.abs(nach - von); if (weg < 1e-4) return 0;
  if (ziel === 'slide') return 0.2;
  return Math.max(0.12, Math.min(von, nach) < 1 ? 0.12 + weg * 0.6 : weg / 0.6 * 0.36);
}

export class Haltung {
  ziel = 'stand'; h = S.h; von = S.h; t = 0; dauer = 0;
  /** Sofort in dieser Haltung (Absetzen, Landung). */
  setze(name) { this.ziel = name; this.h = this.von = HALTUNG[name].h; this.t = this.dauer = 0; }
  /** Höhe nach dt, ohne sie zu übernehmen (für die Prüfung auf Platz nach oben). */
  vorschau(name, dt) {
    if (name !== this.ziel) { this.ziel = name; this.von = this.h; this.t = 0; this.dauer = wechselDauer(this.h, HALTUNG[name].h, name); }
    const ende = HALTUNG[name].h; this.t = Math.min(this.dauer, this.t + dt);
    if (this.t >= this.dauer) return ende;
    const k = this.t / this.dauer; return this.von + (ende - this.von) * k * k * (3 - 2 * k);
  }
  get auge() { return augeBei(this.h); }
  /** Haltung, die man gerade wirklich einnimmt (für andere Spieler, Streuung, Schritte). */
  get jetzt() { return this.h < 0.9 ? 'prone' : this.h < 1.5 ? 'crouch' : 'stand'; }
}

/** Erlaubtes Wunschtempo in m/s, noch ohne Untergrund, Hang und Ausrüstung. Bremsen und Lenken bleiben direkt. */
export class Anlauf {
  tempo = 0;
  /** gehen = Gehtempo der Haltung, sprint = Taste und Lage erlauben Sprint, ist = echtes Tempo geteilt durch die Umgebungsfaktoren. */
  update(dt, gehen, sprint, ist) {
    const ziel = gehen * (sprint ? SPRINT : 1), sockel = Math.min(gehen * 0.6, S.speed * 0.6);
    let v = this.tempo;
    if (ist > v) v = Math.min(ist, Math.max(ziel, v));      // Schwung aus Rutschen oder Sprung mitnehmen
    else v = Math.max(sockel, Math.min(v, ist + 2.2));       // Stehen, Wand oder Kehrtwende: Anlauf beginnt neu
    if (v > ziel) v = Math.max(ziel, v - RATE.bremse * dt);
    else {
      let rest = dt;
      if (v < gehen) { const n = Math.min(rest, (gehen - v) / RATE.gehen); v += RATE.gehen * n; rest -= n; }
      if (rest > 0 && v < ziel) v = Math.min(ziel, v + RATE.sprint * rest);
    }
    return this.tempo = v;
  }
  /** In der Luft und beim Rutschen: nur mitnehmen, was schon da ist. */
  halten(ist, sprint) { this.tempo = Math.min(S.speed * (sprint ? SPRINT : 1), Math.max(Math.min(this.tempo, ist + 2.2), ist)); }
  /** 0 = Gehen, 1 = volles Sprinttempo. */
  get anteil() { return Math.max(0, Math.min(1, (this.tempo - S.speed) / (S.speed * (SPRINT - 1)))); }
}

/** Starttempo beim Rutschen. Aus vollem Sprint unverändert (mindestens 9,5 m/s), aus halbem Anlauf entsprechend weniger. */
export function rutschTempo(ist, anteil) {
  const k = Math.min(1, anteil / 0.92), voll = Math.max(ist * 1.3, 9.5), halb = ist * 1.12;
  return halb + (voll - halb) * k;
}
