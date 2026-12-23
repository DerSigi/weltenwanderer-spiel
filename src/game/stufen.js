// Stufen steigen: Die Kapsel rollt über Treppenkanten, statt an ihnen hängen zu bleiben (Test: tools/test-treppen.mjs).
// Eine Kapsel mit 0,35 m Radius berührt auf einer Treppe (Auftritt 0,22 bis 0,3 m) immer schon die nächste Stufe.
// Deshalb zählt nicht „steht frei auf der Stufe“, sondern die niedrigste Höhe, in der die Kapsel am Zielpunkt frei ist.
import * as THREE from 'three';

export const STUFE = 0.45; // höchste Stufe, die man ohne Sprung nimmt
const AB = 0.55, FREI = 0.004, FLACH = 0.85, RUNTER = new THREE.Vector3(0, -1, 0);
const p = new THREE.Vector3(), o = new THREE.Vector3();

const frei = (col, x, y, z, h, r) => { const k = col.capsule(p.set(x, y, z), h, r); return Math.hypot(k.dx, k.dy, k.dz) < FREI; };
/**
 * Steht hier nichts von unten im Weg? Leichtes Streifen (8 mm) zählt nicht, das schiebt der nächste Schritt weg.
 * Mit (ex, ez) = Richtung der Stufe zählt nur Schub gegen sie: Wand und Geländer daneben heben niemanden an.
 */
function traegt(col, x, y, z, h, r, ex = 0, ez = 0) {
  const k = col.capsule(p.set(x, y, z), h, r);
  return ex || ez ? Math.abs(k.dy) < 0.012 && -(k.dx * ex + k.dz * ez) < 0.008 : Math.abs(k.dy) < FREI && Math.hypot(k.dx, k.dz) < 0.008;
}
/** Niedrigste freie Höhe zwischen unten und oben; oben muss frei sein. */
function tiefste(col, x, z, unten, oben, h, r, ex, ez) {
  if (traegt(col, x, unten, z, h, r, ex, ez)) return unten;
  for (let i = 0; i < 8; i++) { const m = (unten + oben) / 2; if (traegt(col, x, m, z, h, r, ex, ez)) oben = m; else unten = m; }
  return oben;
}
/** Höhe der waagerechten Trittfläche nahe (x, z), höchstens eine Stufe über y, sonst -Infinity. Schrägen und Wände zählen nicht. */
function tritt(col, x, y, z) {
  const t = col.raycast(o.set(x, y + STUFE + 0.01, z), RUNTER, STUFE + 0.04);
  return t && !t.gelaende && t.tuer == null && t.face && Math.abs(t.face.normal.y) > FLACH ? t.point.y : -Infinity;
}

/**
 * Die Kapsel wurde beim Schritt nach (zx, zz) um res zur Seite gedrückt. Liegt es an einer Stufe, kommt die Stelle
 * zurück, an der man stattdessen steht: { x, y, z, dx, dz } (dx/dz = Restschub einer Wand), sonst null.
 * y = Fußhöhe vor dem Schritt, boden = Geländehöhe am Ziel, lx/lz = Laufrichtung (0/0 im Stand).
 */
export function steige(col, zx, zz, y, boden, h, r, res, lx, lz) {
  const schub = Math.hypot(res.dx, res.dz), w = r + 0.035, nx = -res.dx / schub, nz = -res.dz / schub;
  let hoch = -Infinity; // je Richtung weit und nah tasten: Auf steilen Treppen liegt der ferne Tritt schon zu hoch
  for (const d of [w, r * 0.6]) { hoch = Math.max(hoch, tritt(col, zx + nx * d, y, zz + nz * d)); if (lx || lz) hoch = Math.max(hoch, tritt(col, zx + lx * d, y, zz + lz * d)); }
  if (hoch === -Infinity) return null;
  for (const hub of [STUFE, 0.3, 0.2]) { // unter niedrigen Decken mit weniger Hub
    const k = col.capsule(p.set(zx, y + hub, zz), h, r);
    if (Math.abs(k.dy) > FREI) continue;
    if (Math.hypot(k.dx, k.dz) > schub - 1e-4) return null; // oben genauso im Weg: Wand
    const x = zx + k.dx, z = zz + k.dz;
    if (!frei(col, x, y + hub, z, h, r)) continue;
    let ex = k.dx - res.dx, ez = k.dz - res.dz; const e = Math.hypot(ex, ez) || 1; ex /= e; ez /= e; // Richtung der Stufe allein, ohne den Schub der Wand daneben
    const yNeu = tiefste(col, x, z, Math.max(boden, y - 0.01), y + hub, h, r, ex, ez);
    // Ist hinter der Kante Platz zum Weitergehen? Sonst ist es ein schmaler Sims oder eine Fußleiste vor einer Wand.
    const klein = (lx || lz) && yNeu < y + 0.004 && e < 0.012;
    if (klein || hoch > y + 0.2) { const v = col.capsule(p.set(x + ex * 0.3, y + hub, z + ez * 0.3), h, r); if (0.3 + v.dx * ex + v.dz * ez < 0.2) return null; }
    // Kleiner Schub ohne Höhengewinn (langsam, aus dem Stand, hohe Bildrate): An einer Stufe muss man weiter hineinlaufen dürfen, sonst nimmt die
    // Wandregel in main.js jedes Mal das Tempo weg und man klebt fest. Aber nur, wenn es 10 cm weiter wirklich hinaufgeht, sonst wippt man Bild für Bild.
    if (klein) {
      if (hoch > y - 0.002 && hoch < y + 0.02 && frei(col, x, hoch + 0.002, z, h, r)) return { x, y: hoch + 0.002, z, dx: k.dx, dz: k.dz }; // fast oben: die letzten Millimeter auf den Tritt
      const v = tiefste(col, x + ex * 0.1, z + ez * 0.1, y, y + hub, h, r, ex, ez); if (v < y + 0.004 || v > hoch + 0.1) return null;
    }
    return yNeu > Math.max(hoch, y) + 0.02 ? null : { x, y: yNeu, z, dx: k.dx, dz: k.dz }; // höher als der Tritt hieße: über ein Geländer steigen
  }
  return null;
}

/** Bergab und an Schwellen am Boden bleiben: Höhe zum Aufsetzen oder null, wenn darunter zu weit nichts kommt. */
export function setzeAuf(col, x, z, y, boden, h, r) {
  const f = col.floorBelow(x, y + 0.04, z, AB + 0.04), halt = Math.max(boden, f ?? -Infinity);
  if (halt < y - AB || halt > y + 0.04) return null;
  const oben = Math.max(y, halt);
  return { y: traegt(col, x, oben, z, h, r) ? tiefste(col, x, z, halt, oben, h, r) : oben, gebaut: f != null && f >= boden };
}
