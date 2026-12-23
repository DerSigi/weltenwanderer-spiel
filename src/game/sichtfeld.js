// Dynamisches Sichtfeld: weitet sich mit dem echten Tempo, weich gefedert. Beim Zielen verschwindet der Effekt ganz,
// die Zoomwerte der Waffen bleiben exakt. Reine Rechenlogik (Test: tools/test-bewegung.mjs).
const klemme = (v) => Math.max(0, Math.min(1, v)), halb = (grad) => Math.tan(grad * Math.PI / 360);
const FEDER = 9; // 1/s, kritisch gedämpft: etwa 0,4 s bis zum neuen Wert

/** Zusätzliche Grad für Tempo (m/s), Haltungshöhe (m) und Lage: 'boden' | 'luft' | 'rutschen' | 'fall' | 'gleiten' | 'ruhe'. */
export function zielGrad(tempo, h = 1.8, lage = 'boden') {
  if (lage === 'ruhe') return 0;
  if (lage === 'fall') return 9 + 6 * klemme((tempo - 25) / 35);
  if (lage === 'gleiten') return 2 + 5 * klemme((tempo - 8) / 9);
  const lauf = 9 * klemme((tempo - 4.9) / 2.7) + 5 * klemme((tempo - 7.7) / 7);
  if (lage === 'rutschen') return lauf + 1.5;
  return lauf - (lage === 'boden' ? 2.5 * klemme((1.8 - h) / 0.6) : 0);
}

export class Sichtfeld {
  grad = 0; v = 0; basis = 0; staerke = 1; // aus den Einstellungen: Grad über dem Grundwinkel, Stärke des Tempo-Effekts
  /** Gefederter Wert in Grad, unabhängig von der Bildrate. */
  update(dt, tempo, h, lage) {
    const ziel = zielGrad(tempo, h, lage), x = this.grad - ziel, c = this.v + FEDER * x, e = Math.exp(-FEDER * dt);
    this.grad = ziel + (x + c * dt) * e; this.v = (this.v - FEDER * c * dt) * e;
    return this.grad;
  }
  /** Anteil des gewählten Sichtfelds am Bildwinkel (1 = Standard). Detailstufen rechnen ihn heraus: Wer weit stellt, sieht Gegner genauso weit. */
  weite = 1;
  /** zoomFov = Bildwinkel aus der Zieloptik, basis = Grundwinkel, zielen = 0..1. */
  winkel(zoomFov, basis, zielen) {
    const frei = zielen > 0.995 ? 0 : 1 - zielen, w = (this.basis + this.grad * this.staerke) * frei;
    this.weite = halb(basis + this.basis * frei) / halb(basis); if (Math.abs(w) < 1e-4) return zoomFov;
    return Math.atan(halb(zoomFov) * halb(basis + w) / halb(basis)) * 360 / Math.PI;
  }
}
