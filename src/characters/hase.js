// Hase und Kohlkopf als Requisiten für das Emote „Petryk“ (emotes-meme.js). Gleiche Oberflächen wie die Figuren (Fell, Haut), je ein Mesh pro beweglichem Teil.
import * as THREE from 'three';
import { Bau, faerbe, figurMat, LAGE, flaeche, xf, sph, rohr, fell, doppelt, rausch, stufe, misch, kissen } from './bausatz.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, len = Math.hypot;
/** Bauteile zu einem Mesh ohne Knochen, Ursprung wie in den Geometrien. */
function stueck(fn) {
  const b = new Bau(); fn((farbe, ob, ...g) => b.add('hips', farbe, ob, ...g)); const roh = b.fertig(), g = new THREE.BufferGeometry();
  g.setAttribute('position', roh.attr.position); g.setAttribute('normal', roh.attr.normal); g.setAttribute('aFarbe', faerbe(roh, {})); g.setIndex(roh.stufen[0].index); g.translate(...LAGE.hips.map((x) => -x)); return g;
}
const ell = ([x, y, z], [a, b, c, p, q, r]) => { const X = (x - a) / p, Y = (y - b) / q, Z = (z - c) / r, k = len(X, Y, Z), l = len(X / p, Y / q, Z / r); return l < 1e-9 ? -p : k * (k - 1) / l; };
const weich = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Verschmolzene Ellipsoide [x, y, z, rx, ry, rz], von der Mitte C aus abgetastet. hell(p) = Helligkeit. */
function klumpen(C, teile, k, nu, nv, hell) {
  const d = (p) => teile.reduce((m, e) => weich(m, ell(p, e), k), 9);
  return flaeche(nu, nv, (u, v) => {
    const a = u * TAU, e = (v - 0.5) * PI, r = [sin(a) * cos(e), sin(e), cos(a) * cos(e)], P = (t) => C.map((c, i) => c + r[i] * t); let lo = 0, hi = 0.5;
    for (let t = 0.5; t > 0; t -= 0.01) if (d(P(t)) < 0) { lo = t; hi = t + 0.01; break; } for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (d(P(m)) < 0) lo = m; else hi = m; } const p = P(lo); return [...p, hell(p)];
  });
}
const FELL = 0x8a6a46, HELL = 0xd8c8aa, OHR = 0xc09a84;
let formen = null;
function haseFormen() {
  const rumpf = stueck((add) => {
    const s = [-1, 1], ton = (p) => 0.78 + 0.3 * stufe(0.26, 0.06, p[1]) + 0.1 * rausch(p[0] * 40, p[1] * 40, p[2] * 40);
    const g = klumpen([0, 0.155, 0.02], [[0, 0.15, 0.07, 0.112, 0.14, 0.145], [0, 0.19, -0.06, 0.078, 0.125, 0.085], [0, 0.29, -0.1, 0.05, 0.075, 0.055], ...s.map((q) => [q * 0.088, 0.105, 0.055, 0.05, 0.095, 0.105])], 0.05, 36, 26, ton);
    add(FELL, 'fell', g, fell(g, { n: 2600, lang: 0.017, dick: 0.0026, streu: 0.28, neig: [0, -0.7, 0.9], wurzel: 0.72, spitze: 1.22, saat: 3 }));
    // Brustfleck, Vorderläufe, Hinterpfoten, Blume
    const br = sph(0.055, 0, 0.17, -0.105, 0.85, 1.5, 0.75, 16, 10); add(HELL, 'fell', br, fell(br, { n: 420, lang: 0.02, dick: 0.0028, neig: [0, -0.8, 0], saat: 5, filter: (x, y, z) => z < -0.1 }));
    for (const q of s) { const b = klumpen([q * 0.036, 0.08, -0.135], [[q * 0.036, 0.11, -0.13, 0.023, 0.09, 0.026], [q * 0.036, 0.018, -0.152, 0.02, 0.017, 0.034]], 0.03, 14, 14, (p) => 0.85 + 0.25 * stufe(0.05, 0.0, p[1])), f = klumpen([q * 0.105, 0.022, -0.03], [[q * 0.105, 0.021, -0.03, 0.027, 0.02, 0.085]], 0.02, 14, 10, () => 1); add(FELL, 'fell', b, f, fell(b, { n: 260, lang: 0.011, neig: [0, -0.9, 0], saat: 8 }), fell(f, { n: 240, lang: 0.011, neig: [0, 0, -0.9], saat: 9 })); }
    const bl = sph(0.034, 0, 0.115, 0.215, 1, 1.15, 0.9, 14, 9); add(0xf0ece2, 'fell', bl, fell(bl, { n: 520, lang: 0.024, dick: 0.003, streu: 0.5, saat: 11 }));
  });
  // Kopf: Ursprung am Halsansatz (0, 0.34, -0.11)
  const kopf = stueck((add) => {
    const g = klumpen([0, 0.035, -0.04], [[0, 0.04, -0.03, 0.05, 0.053, 0.066], [0, 0.022, -0.088, 0.03, 0.028, 0.036], ...[-1, 1].map((q) => [q * 0.02, 0.012, -0.085, 0.02, 0.02, 0.026])], 0.028, 30, 22, (p) => 0.86 + 0.26 * stufe(0.02, -0.01, p[1]) + 0.08 * rausch(p[0] * 60, p[1] * 60, p[2] * 60));
    add(FELL, 'fell', g, fell(g, { n: 1300, lang: 0.009, dick: 0.0018, streu: 0.25, neig: [0, -0.2, 1], wurzel: 0.78, spitze: 1.18, saat: 13, filter: (x, y, z) => z > -0.112 && len(Math.abs(x) - 0.046, y - 0.05, z + 0.056) > 0.017 }));
    for (const q of [-1, 1]) {
      add(HELL, 'fell', sph(0.0165, q * 0.0405, 0.05, -0.056, 0.55, 1, 1.15, 12, 8)); add(0x7a4a1c, 'auge', sph(0.0135, q * 0.0435, 0.05, -0.057, 0.6, 1, 1.05, 14, 9)); add(0x080606, 'auge', sph(0.0098, q * 0.0474, 0.05, -0.0585, 0.5, 1, 1.05, 12, 8)); add(0xffffff, 'auge', sph(0.0022, q * 0.0518, 0.0545, -0.061, 0.6, 1, 1, 6, 5));
      for (let i = 0; i < 5; i++) add(0xe8e2d4, 'haar', rohr([[q * 0.022, 0.014 - i * 0.003, -0.104], [q * 0.05, 0.016 - i * 0.005, -0.112 + i * 0.004], [q * 0.082, 0.012 - i * 0.009, -0.1 + i * 0.008]], 0.0005, 6, 3));
    }
    add(0xb87a6c, 'lippe', kissen(0.017, 0.01, 0.009, 0, 0.0295, -0.1225, 0, 0, 0, { e: 0.8, nu: 10, nv: 5 }));
  });
  // Ohr: Ursprung am Ansatz, wächst nach oben, Muschel offen nach -Z
  const ohr = stueck((add) => {
    const B = (v) => 0.034 * sin(PI * Math.min(1, 0.16 + v * 0.84)) ** 0.75 + 0.001, F = (d) => (u, v) => { const q = (u - 0.5) * 2, b = B(v), a = q * 1.25; return [sin(a) * b, v * 0.215, -cos(a) * b * -0.55 - b * 0.3 + 0.018 * v * v + d, 1 - 0.75 * stufe(0.84, 0.94, v)]; };
    const h = flaeche(10, 18, F(0), { offen: true, dreh: true }), nach = (g) => { const N = g.attributes.normal; let z = 0; for (let i = 0; i < N.count; i++) z += N.getZ(i); return z; }; if (nach(h) < 0) { const i = h.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; h.computeVertexNormals(); }
    add(FELL, 'fell', doppelt(h), fell(h, { n: 420, lang: 0.009, dick: 0.0018, neig: [0, 1.4, 0], saat: 17 }));
    const inn = flaeche(8, 14, (u, v) => { const [x, y, z] = F(-0.0035)(0.5 + (u - 0.5) * 0.78, 0.04 + v * 0.84); return [x, y, z, 1]; }, { offen: true, dreh: true }); add(OHR, 'haut', doppelt(inn));
  });
  return { rumpf, kopf, ohr };
}
/** Hase, sitzt auf dem Boden (y = 0) und schaut nach -Z. userData: kopf, ohrL, ohrR zum Bewegen. */
export function buildHase() {
  formen ||= haseFormen(); const m = (g) => new THREE.Mesh(g, figurMat), g = new THREE.Group(), rumpf = m(formen.rumpf), kopf = m(formen.kopf), ohrL = m(formen.ohr), ohrR = m(formen.ohr);
  kopf.position.set(0, 0.335, -0.11); ohrL.position.set(-0.022, 0.078, -0.012); ohrR.position.set(0.022, 0.078, -0.012); kopf.add(ohrL, ohrR); g.add(rumpf, kopf); g.userData = { kopf, ohrL, ohrR }; return g;
}
let kohl = null;
/** Weißkohl mit abstehenden Außenblättern, Mitte im Ursprung, Strunk nach unten. */
export function buildKohl() {
  kohl ||= stueck((add) => {
    add(0xc2d69a, 'latex', sph(0.074, 0, 0.004, 0, 1, 0.94, 1, 24, 16)); add(0xdfe4c0, 'latex', xf(new THREE.CylinderGeometry(0.018, 0.022, 0.034, 12), 0, -0.078, 0));
    const blatt = (dreh, r, auf, breit, hoch, saat) => doppelt(flaeche(16, 14, (u, v) => {
      const q = (u - 0.5) * 2, w = q * breit * (0.35 + 0.65 * sin(PI * Math.min(1, 0.1 + v * 0.75))), e = -1.35 + v * hoch * (1 - 0.3 * q * q), rand = Math.max(Math.abs(q), v) ** 3, R = r + auf * rand * (0.6 + v) + 0.007 * rand * sin(q * 9 + v * 13 + saat), a = dreh + w / Math.max(0.35, cos(e));
      const ader = Math.max(0, 1 - Math.abs(q) * 14) + 0.7 * Math.max(0, 1 - Math.abs(((v * 5 - Math.abs(q) * 2.2) % 1 + 1) % 1 - 0.5) * 9) * (1 - Math.abs(q)); return [sin(a) * cos(e) * R, sin(e) * R * 0.95, cos(a) * cos(e) * R, 0.84 + 0.36 * Math.min(1, ader) - 0.1 * rand];
    }, { offen: true, dreh: false }));
    for (let i = 0; i < 4; i++) add(0xa4c46c, 'latex', blatt(i * TAU / 4, 0.078 + i * 0.0012, 0.003, 1.25, 2.95 - i * 0.12, i)); for (let i = 0; i < 5; i++) add(0x7ba648, 'latex', blatt(i * TAU / 5 + 0.5, 0.085, 0.036, 0.85, 1.75, i + 5));
  });
  return new THREE.Mesh(kohl, figurMat);
}
