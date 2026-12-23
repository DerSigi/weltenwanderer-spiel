// Bild zum Haltungswechsel in der Ich-Ansicht: aus Kapselhöhe und Rutschen entstehen weiche Werte für Waffe, linke Hand und Kamera.
// Nur Anzeige: Dauer, Augenhöhe und Tempo der Wechsel stehen in bewegung.js. Ohne three.js und DOM (Test: tools/test-hueftschuss.mjs).
import { HALTUNG } from './bewegung.js';

const { stand: S, crouch: C, prone: P } = HALTUNG, klemm = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, nach = (dt, r) => 1 - Math.exp(-dt * r);

/** Kapselhöhe zur Augenhöhe. Für Zuschauer: von anderen Spielern kennt man nur das (geglättete) Auge. */
export function hoeheZumAuge(auge) {
  return auge < C.eye ? P.h + klemm((auge - P.eye) / (C.eye - P.eye)) * (C.h - P.h) : C.h + klemm((auge - C.eye) / (S.eye - C.eye)) * (S.h - C.h);
}

export class HaltungsBild {
  ducken = 0;  // 0 steht … 1 hockt oder tiefer
  liegen = 0;  // 0 hockt oder höher … 1 liegt
  stuetz = 0;  // 0…1 linke Hand stützt sich am Boden ab, am größten auf halbem Weg zwischen Hocken und Liegen
  rutsch = 0;  // 0…1 rutscht
  hub = 0;     // geglättetes Tempo der Höhe in m/s, abwärts negativ
  roll = 0;    // Seitenneigung der Kamera. Nur Rollen: Die Blickrichtung, also das Zielen, bleibt unberührt
  alt = null;
  /** h = Kapselhöhe, rutscht = rutscht gerade. Sprünge der Höhe (Absetzen, anderer Spieler) lösen keine Bewegung aus. */
  update(dt, h, rutscht = false) {
    const weg = this.alt === null ? 0 : h - this.alt, sprung = Math.abs(weg) > 0.35; this.alt = h; if (dt <= 0) return this;
    this.hub = sprung ? 0 : this.hub + (klemm(weg / dt, -5, 5) - this.hub) * nach(dt, 16);
    this.rutsch += ((rutscht ? 1 : 0) - this.rutsch) * nach(dt, rutscht ? 20 : 8);
    this.ducken = klemm((S.h - h) / (S.h - C.h)); this.liegen = klemm((C.h - h) / (C.h - P.h));
    this.stuetz = Math.sin(Math.PI * this.liegen) * (1 - this.rutsch);
    this.roll = 0.045 * this.rutsch + 0.04 * this.stuetz - 0.007 * this.hub * (1 - this.liegen);
    return this;
  }
}
