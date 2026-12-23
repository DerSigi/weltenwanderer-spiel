// Mausblick: Drehung aus Mausbewegung, Mausfang ohne Zeigerbeschleunigung, Schutz vor Aussetzern. Ohne three.js und DOM beim Laden (Test: tools/test-blick.mjs).
/** Drehung in rad je Mausschritt bei Empfindlichkeit 1. */
export const GRUND = 0.0022;

/** Empfindlichkeit beim Zielen: gleitet mit dem Anlegen (blend 0..1) hinüber, statt beim Drücken der Taste zu springen. */
export function blickFaktor(s, zoom, blend, fernrohr) {
  return GRUND * s.maus / Math.max(1, zoom) * (1 + ((fernrohr ? s.fernrohr : s.zielen) - 1) * Math.max(0, Math.min(1, blend)));
}
/** Mausweg in cm für eine ganze Drehung. */
export const cmProDrehung = (maus, dpi) => 2 * Math.PI / (GRUND * maus) / dpi * 2.54;

/**
 * Browser melden bei gefangener Maus vereinzelt einen riesigen Schritt, einzeln oder als Paar hin und zurück: Der Blick springt dann weg.
 * Zurückgehalten wird nur, was kaum eine Hand kann: sehr weit und dabei gegen die Bewegung oder aus dem Stillstand.
 * Geht es danach in dieselbe Richtung weit weiter, war es Absicht und der Schritt wird nachgeholt.
 */
export class Aussetzer {
  x = 0; y = 0; t = -1e9; seit = -1e9; halt = null;
  dx = 0; dy = 0; // Schritt, der nach gilt() zählt
  /** Maus gerade gefangen: Der erste Schritt enthält oft noch den Weg des Zeigers davor. */
  neu(t) { this.x = this.y = 0; this.seit = t; this.t = -1e9; this.halt = null; }
  /** true = dx, dy anwenden. t in ms, breite = Fensterbreite. */
  gilt(dx, dy, t, breite = 1600) {
    this.dx = dx; this.dy = dy; const l = Math.hypot(dx, dy), h = this.halt; if (!l) return false;
    this.halt = null;
    if (h && t - h.t < 60) {
      if (Math.hypot(dx + h.x, dy + h.y) < 0.2 * l) return false; // Gegenstück: beide zusammen ergeben nichts
      if (!h.frisch && dx * h.x + dy * h.y > 0 && l > 0.3 * Math.hypot(h.x, h.y)) { this.dx += h.x; this.dy += h.y; this.x = dx; this.y = dy; this.t = t; return true; }
    }
    const vor = t - this.t < 60 ? Math.hypot(this.x, this.y) : 0, frisch = t - this.seit < 80 && l > 120;
    if (frisch || l > Math.max(400, breite * 0.4) && (vor * 20 < l || dx * this.x + dy * this.y < 0)) { this.halt = { x: dx, y: dy, t, frisch }; return false; }
    this.x = dx; this.y = dy; this.t = t; return true;
  }
}

let direktGeht = true;
/** Läuft gerade der Versuch mit direkter Eingabe? Sein Fehler zählt nicht, danach folgt der normale. */
export const mausfang = { versuch: false };
/** Maus fangen. direkt = Werte der Maus ohne Beschleunigung und Zeigertempo des Systems; kann der Browser das nicht, normal. Rückgabe wie requestPointerLock. */
export function fangeMaus(el, direkt) {
  if (!direkt || !direktGeht) return el.requestPointerLock();
  mausfang.versuch = true; let p;
  try { p = el.requestPointerLock({ unadjustedMovement: true }); } catch (e) { mausfang.versuch = false; throw e; }
  if (!p?.then) { mausfang.versuch = false; return p; }
  return p.then(() => { mausfang.versuch = false; }, (e) => {
    mausfang.versuch = false; if (e?.name !== 'NotSupportedError') throw e;
    direktGeht = false; return el.requestPointerLock();
  });
}
