// Hilfen für die Karten nach echten Orten (weisseshaus, bank, alcatraz, louvre): Reihen von Objekten, Ränder, Startgruppen.
import { EBENE, GEHWEG } from './stadt.mjs';

export const BODEN = EBENE + GEHWEG, SUED = 0, NORD = Math.PI, OST = Math.PI / 2, WEST = -Math.PI / 2; // Blickrichtung: SUED = Start im Süden mit Blick nach Norden …
/** [[typ, x, z, rot, y?]] → objekte */
export const objekte = (l) => l.map(([typ, x, z, rot = 0, y]) => ({ typ, x, z, rot: ((rot % 4) + 4) % 4, ...(y != null ? { y } : {}) }));
/** Gleiche Teile von (x0, z0) nach (x1, z1) im Abstand schritt; luecken: Bereiche [von, bis] in Metern ab Anfang. */
export function reihe(typ, x0, z0, x1, z1, schritt, luecken = [], rot = null) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / schritt)), out = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * l / n; if (luecken.some(([a, b]) => u > a && u < b)) continue; out.push([typ, +(x0 + (x1 - x0) * u / l).toFixed(2), +(z0 + (z1 - z0) * u / l).toFixed(2), rot ?? (Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 0 : 1)]); }
  return out;
}
/** Rechteckiger Rand. */
export const ring = (typ, x0, z0, x1, z1, schritt) => [...reihe(typ, x0, z0, x1, z0, schritt), ...reihe(typ, x0, z1, x1, z1, schritt), ...reihe(typ, x0, z0, x0, z1, schritt), ...reihe(typ, x1, z0, x1, z1, schritt)];
/** Startplätze in Reihen um (x, z): spalten × zeilen im Abstand. */
export const gruppe = (x, y, z, blick, spalten = 5, zeilen = 2, a = 1.9) => Array.from({ length: spalten * zeilen }, (_, i) => [+(x + (i % spalten - (spalten - 1) / 2) * a).toFixed(2), y, +(z + (Math.floor(i / spalten) - (zeilen - 1) / 2) * a).toFixed(2), blick]);
