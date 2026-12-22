// Modelle der beweglichen und bedienbaren Dinge: Türblätter, Torflügel, Seilwinde, Seilböcke, Glockenseil, Laufrolle.
// Türblätter laufen vom Scharnier (x = 0) entlang +X, Mitte bei z = 0, Fuß bei y = 0. Kollision steht in world/tueren.js.
import { sammler, ROST } from './baukasten.js';
import { PFOSTEN } from '../world/interaktiv.js';

const LACK_GRAU = 0x4e5342; // Olivlack
function kasten(ctx) {
  const { THREE } = ctx, S = sammler(ctx), UP = new THREE.Vector3(0, 1, 0);
  const K = {
    S, box: (c, w, h, d, p, r) => S.setz(c, new THREE.BoxGeometry(w, h, d), p, r),
    rohr: (c, r, h, p, rot, n = 12) => S.setz(c, new THREE.CylinderGeometry(r, r, h, n), p, rot),
    balken(c, a, b, t, rund = false) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = rund ? new THREE.CylinderGeometry(t, t, l, 8) : new THREE.BoxGeometry(t, l, t);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); S.add(c, g);
    },
  };
  return K;
}
/** Grundmaß je Art; andere Öffnungen werden gestreckt. */
export const BLATT = { haus: [1.08, 2.18], scheune: [1.83, 3.86], tor: [2.08, 3.7] };

export function baueBlatt(ctx, art) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), [w, h] = BLATT[art], g = new THREE.Group();
  if (art === 'haus') {
    for (let i = 0; i < 5; i++) K.box(i % 2 ? P.woodLight : P.wood, w / 5 - 0.008, h, 0.045, [(i + 0.5) * w / 5, h / 2, 0]);
    for (const s of [-1, 1]) {
      for (const y of [0.32, h / 2, h - 0.32]) K.box(P.woodDark, w - 0.06, 0.13, 0.03, [w / 2, y, s * 0.034]);
      K.balken(P.woodDark, [0.12, 0.4, s * 0.034], [w - 0.12, h / 2 - 0.08, s * 0.034], 0.028); K.balken(P.woodDark, [0.12, h / 2 + 0.08, s * 0.034], [w - 0.12, h - 0.4, s * 0.034], 0.028);
      for (const y of [0.32, h - 0.32]) K.box(ROST, 0.5, 0.05, 0.012, [0.25, y, s * 0.054]);
      K.box(P.metal, 0.05, 0.2, 0.012, [w - 0.1, 1.02, s * 0.03]); K.rohr(P.metal, 0.011, 0.07, [w - 0.1, 1.05, s * 0.065], [Math.PI / 2, 0, 0], 8); K.rohr(P.metal, 0.012, 0.13, [w - 0.155, 1.05, s * 0.1], [0, 0, Math.PI / 2], 8);
    }
  } else if (art === 'scheune') {
    for (let i = 0; i < 8; i++) K.box(i % 3 ? P.wood : P.woodDark, w / 8 - 0.012, h, 0.06, [(i + 0.5) * w / 8, h / 2, 0]);
    for (const s of [-1, 1]) {
      for (const y of [0.2, h / 2, h - 0.2]) K.box(P.woodLight, w - 0.06, 0.18, 0.045, [w / 2, y, s * 0.05]);
      for (const [a, b] of [[0.3, h / 2 - 0.1], [h / 2 + 0.1, h - 0.3]]) K.balken(P.woodLight, [0.15, a, s * 0.05], [w - 0.15, b, s * 0.05], 0.045);
      for (const y of [0.2, h - 0.2]) K.box(ROST, 0.6, 0.08, 0.014, [0.3, y, s * 0.08]);
      K.box(P.metal, 0.06, 0.4, 0.05, [w - 0.14, 1.2, s * 0.09]);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6; K.rohr(i % 2 ? P.wood : P.woodLight, w / 12 - 0.008, h - 0.25, [x, (h - 0.25) / 2, 0], [0, i, 0], 9);
      K.S.setz(P.woodLight, new THREE.ConeGeometry(w / 12 - 0.008, 0.28, 9), [x, h - 0.11, 0]);
    }
    for (const s of [-1, 1]) { for (const y of [0.6, 2.8]) { K.box(P.woodDark, w - 0.04, 0.2, 0.07, [w / 2, y, s * 0.19]); K.box(ROST, 0.6, 0.1, 0.02, [0.3, y, s * 0.235]); } K.balken(P.woodDark, [0.2, 0.75, s * 0.19], [w - 0.2, 2.65, s * 0.19], 0.07); }
  }
  return K.S.fertig(g);
}

/** Seilwinde: Ausleger oben (Ursprung = Seil auf Höhe der Rolle, -Z zeigt zum Turm), Länge zur Wand; Motorkasten unten. */
export function baueAusleger(ctx, wand) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), g = new THREE.Group();
  for (const s of [-1, 1]) { K.balken(LACK_GRAU, [s * 0.09, 0.12, 0.25], [s * 0.09, 0.12, -wand - 0.3], 0.07); K.balken(ROST, [s * 0.09, 0.09, -0.3], [s * 0.09, -0.95, -wand - 0.02], 0.045); }
  K.box(P.metal, 0.3, 0.05, 0.3, [0, 0.17, 0]); K.rohr(P.metal, 0.16, 0.05, [0, 0.02, 0], [0, 0, Math.PI / 2], 18); K.rohr(ROST, 0.05, 0.24, [0, 0.02, 0], [0, 0, Math.PI / 2], 10);
  return K.S.fertig(g);
}
export function baueWinde(ctx) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), g = new THREE.Group();
  K.box(0x8f8c84, 1.0, 0.16, 1.5, [0, 0.02, 0.75]); // Betonplatte, Seil bei z = 0
  K.box(LACK_GRAU, 0.78, 0.62, 0.55, [0, 0.42, 1.15]); K.box(ROST, 0.82, 0.05, 0.6, [0, 0.75, 1.15]);
  for (let i = 0; i < 5; i++) K.box(0x2b2724, 0.5, 0.03, 0.01, [0, 0.28 + i * 0.07, 0.872]);
  for (const s of [-1, 1]) K.box(P.metal, 0.04, 0.42, 0.34, [s * 0.26, 0.3, 0.5]);
  K.rohr(P.metal, 0.12, 0.5, [0, 0.36, 0.5], [0, 0, Math.PI / 2], 16); K.rohr(P.sand, 0.15, 0.36, [0, 0.36, 0.5], [0, 0, Math.PI / 2], 18);
  K.rohr(P.metal, 0.02, 0.5, [0.44, 1.0, 1.05], [0.25, 0, 0], 8); K.rohr(ROST, 0.035, 0.1, [0.44, 1.26, 1.12], [0.25, 0, 0], 10); // Bedienhebel
  K.rohr(P.metal, 0.06, 0.06, [0, 0.12, 0], undefined, 12);
  return K.S.fertig(g);
}
/** Seilbock: zwei Pfosten mit Querholz, Seil an der Mitte des Querholzes (Ursprung), Pfosten reichen tief hinunter. Seil läuft entlang Z. */
export function baueSeilbock(ctx, tief = PFOSTEN, streben = true) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), g = new THREE.Group(), b = 0.95;
  for (const s of [-1, 1]) {
    K.balken(P.wood, [s * b, -tief - 0.3, 0], [s * b, 0.28, 0], 0.09, true);
    if (streben) { K.balken(P.woodDark, [s * b, -0.5, 0], [s * b, -tief - 0.1, 1.3], 0.06, true); K.box(P.stoneDark, 0.42, 0.3, 0.42, [s * b, -tief - 0.05, 0]); }
    K.balken(P.woodDark, [s * b, -0.45, 0], [s * 0.45, 0.06, 0], 0.07);
  }
  K.balken(P.woodDark, [-b - 0.2, 0.12, 0], [b + 0.2, 0.12, 0], 0.16);
  K.box(P.metal, 0.12, 0.2, 0.24, [0, 0.02, 0]); K.rohr(P.sand, 0.12, 0.2, [0, 0.12, 0], [0, 0, Math.PI / 2], 14);
  return K.S.fertig(g);
}
/** Laufrolle mit Griffstange, Ursprung am Seil. */
export function baueRolle(ctx) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), g = new THREE.Group();
  for (const s of [-1, 1]) { K.box(LACK_GRAU, 0.012, 0.16, 0.26, [s * 0.03, -0.02, 0]); K.rohr(P.metal, 0.045, 0.03, [0, 0.03, s * 0.08], [0, 0, Math.PI / 2], 14); }
  K.box(P.metal, 0.02, 0.2, 0.05, [0, -0.17, 0]); K.rohr(LACK_GRAU, 0.016, 0.5, [0, -0.26, 0], [0, 0, Math.PI / 2], 10); for (const s of [-1, 1]) K.rohr(0x262626, 0.022, 0.15, [s * 0.16, -0.26, 0], [0, 0, Math.PI / 2], 12);
  return K.S.fertig(g);
}
/** Glockenseil im Inneren, Ursprung am Boden. */
export function baueGlockenseil(ctx, h) {
  const { THREE, palette: P } = ctx, K = kasten(ctx), g = new THREE.Group();
  K.rohr(P.sand, 0.016, h - 0.7, [0, 0.7 + (h - 0.7) / 2, 0], undefined, 6); K.rohr(P.cloth, 0.032, 0.42, [0, 1.35, 0], undefined, 8); K.S.setz(P.sand, new THREE.SphereGeometry(0.045, 8, 6), [0, 0.7, 0]);
  return K.S.fertig(g);
}
