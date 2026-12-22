// Skins „Prominente Doppelgänger C“: Bob Moos, Onkel Schnupp, Billie Eilig, Tayla Flink. Realistische Menschen mit einem Augenzwinkern.
import * as THREE from 'three';
import { flaeche, setze, xf, box, kissen, sph, cyl, ring, rohr, gewichte, rausch, wuerfel, stufe, misch, klemm, kurve, doppelt, fell, form, platte, okta, dreh } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht } from './teile.js';
import { stoffrohr, falte } from '../koerper.js';

// ---------- Gemeinsame Helfer ----------
const glocke = (y, m, b) => Math.exp(-((y - m) ** 2) / (b * b));
/** Weicher Hügel an (±cx, cy), Breite b, Höhe h. */
const huegel = (x, y, cx, cy, b, h = b) => Math.exp(-((Math.abs(x) - cx) ** 2) / (b * b) - ((y - cy) ** 2) / (h * h));
/** Haut um die Augen etwas vorholen, damit die Lidränder darin verschwinden (Versatz nach vorn). */
const augenrand = (x, y, z) => (z > -0.03 ? 0 : 0.0034 * huegel(x, y, 0.0485, 0.164, 0.0065, 0.012) + 0.003 * huegel(x, y, 0.032, 0.1515, 0.016, 0.0042));
/** Stoffschlauch als Funktion f(a, y, abstand) → Punkt. a = 0 rechts, -π/2 vorn, π/2 hinten. */
const schlauch = (tab, staerke, saat = 0) => (a, y, d = 0) => { const [rx, rz, cx, cz] = kurve(tab, y), f = falte(a, y, saat) * staerke(y, a); return [cx + cos(a) * (rx + f + d), y, cz + sin(a) * (rz + f + d), klemm(1 + f * 30, 0.62, 1.16)]; };
/** Streifen auf dem Schlauch von Winkel a0 bis a1. */
const streifen = (f, a0, a1, y0, y1, nu, nv, d = 0.003) => flaeche(nu, nv, (u, v) => f(misch(a0, a1, u), misch(y0, y1, v), d), { offen: true, dreh: true });
/** Punkt auf der Vorderseite (hinten: seite = 1) des Schlauchs zu x, y. */
const auf = (f, x, y, d = 0, seite = -1) => { const m = f(0, y)[0]; return f(seite * Math.acos(klemm(x / m, -0.98, 0.98)), y, d); };
/** Runder Fleck auf dem Schlauch (Farbklecks), Winkel a, Höhe y. */
const klecks = (f, a, y, r, rad, saat, d = 0.0025) => flaeche(9, 2, (u, v) => { const w = u * PI * 2, q = r * v * (1 + 0.38 * rausch(cos(w) * 1.6 + saat * 3, sin(w) * 1.6, saat)); return f(a + cos(w) * q / rad, y + sin(w) * q * 1.15, d); }, { dreh: true });
const gewHand = (s, K) => { const g = K.gewArm(s), p = s < 0 ? 'palmL' : 'palmR', u = s < 0 ? 'foreArmL' : 'foreArmR'; return (x, y, z) => { const h = stufe(-0.485, -0.522, y); return h > 0 ? [p, h, u, 1 - h] : g(x, y, z); }; };
/** Nackter Arm ab Höhe y0 (Koordinaten des Oberarms) samt Hand. */
function nackterArm(b, K, n, s, y0, d = 1) {
  b.add('arm' + n, 'haut', 'haut', gewichte(stoffrohr([[y0, 0.044 * d, 0.047 * d, 0, 0.002], [-0.27, 0.0405 * d, 0.043 * d, 0, 0.003], [-0.33, 0.0425 * d, 0.0445 * d, 0, 0], [-0.4, 0.036 * d, 0.039 * d, 0, 0], [-0.47, 0.026 * d, 0.031 * d, 0, 0], [-0.505, 0.0225 * d, 0.031 * d, 0, 0.001], [-0.535, 0.018 * d, 0.035 * d, 0, 0.002]], 12, 12, () => 0.0006, 2), gewHand(s, K)));
  K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: d });
}
const dunkler = (f, g) => { const h = g.attributes.hell; for (let i = 0; i < h.count; i++) h.setX(i, h.getX(i) * f); return g; };
/** Hosenbund und Schritt. */
const bund = (b, farbe, ob, w = 0, h = 1) => b.add('hips', farbe, ob, gewichte(dunkler(h, stoffrohr([[0.04, 0.156 + w, 0.108 + w, 0, 0.002], [-0.03, 0.164 + w, 0.114 + w, 0, 0.004], [-0.07, 0.152 + w, 0.106 + w, 0, 0.004], [-0.1, 0.095 + w, 0.088 + w, 0, 0.004], [-0.124 - w, 0.045, 0.06, 0, 0.004], [-0.13 - w, 0.002, 0.004, 0, 0.004]], 24, 9, () => 0.003, 8)), (x, y) => { const k = stufe(0.04, 0.16, Math.abs(x)) * stufe(0.0, -0.12, y) * 0.5; return ['hips', 1 - k, x < 0 ? 'legL' : 'legR', k]; }));
/** Turnschuh mit Sohle, Kappe, Zunge und Schnürung. */
function turnschuh(b, K, n, { farbe = 'schuh', sohle = 'sohle', akzent = 'schuh2', klobig = 0, socke = 'socke' } = {}) {
  const k = 1.06 + klobig * 0.16, f = 'foot' + n, S = (y0, y1, m) => flaeche(20, 4, (u, v) => { const a = u * PI * 2, z = cos(a) * (0.15 + klobig * 0.01) - 0.066, [q] = kurve([[0.09, 0.032], [0.05, 0.041], [0, 0.04], [-0.05, 0.044], [-0.12, 0.053], [-0.17, 0.049], [-0.225, 0.02]], z), x = Math.sign(sin(a)) * Math.min(q, Math.abs(sin(a)) * 0.08) * m, r = v < 0.1 || v > 0.9 ? 0.02 : 1, y = v < 0.4 ? y0 : v > 0.6 ? y1 : (y0 + y1) / 2; return [x * r * (v > 0.4 && v < 0.6 ? 1.03 : 1), y, -0.066 + (z + 0.066) * r, 1]; });
  b.add('shin' + n, socke, 'wolle', gewichte(stoffrohr([[-0.3, 0.038, 0.042, 0, 0.004], [-0.4, 0.034, 0.041, 0, 0.004], [-0.43, 0.036, 0.05, 0, 0.0]], 10, 4, () => 0.001, 3), (x, y) => { const q = stufe(-0.36, -0.42, y); return ['shin' + n, 1 - q, f, q]; }));
  b.add(f, farbe, 'leder', xf(K.schuh(k, 1.04 + klobig * 0.1), 0, 0.002, 0)); b.add(f, sohle, 'gummi', S(-0.052 + klobig * 0.012, -0.08, k * 1.06)); if (klobig) b.add(f, akzent, 'gummi', S(-0.058, -0.066, k * 1.085));
  b.add(f, farbe, 'leder', flaeche(16, 5, (u, v) => { const a = u * PI * 2, w = v * PI * 2, r = 0.007 + 0.003 * klobig; return [sin(a) * (0.0385 + cos(w) * r), 0.004 + sin(w) * r * 1.6 + 0.012 * cos(a) * (cos(a) > 0 ? 1 : 0.3), 0.012 + cos(a) * (0.05 + cos(w) * r)]; }));
  b.add(f, farbe, 'leder', kissen(0.042, 0.012, 0.075, 0, 0.0, -0.056, 0.42, 0, 0, { e: 0.5, nu: 10, nv: 4 }));
  for (let i = 0; i < 4; i++) b.add(f, 'schnur', 'stoff', rohr([[-0.024, -0.006 - i * 0.0085, -0.05 - i * 0.017], [0, 0.007 - i * 0.0088, -0.057 - i * 0.017], [0.024, -0.006 - i * 0.0085, -0.05 - i * 0.017]], 0.0028, 4, 4));
  for (const s of [-1, 1]) b.add(f, akzent, 'leder', kissen(0.008, 0.024, 0.05, s * 0.041 * k, -0.034, -0.03, 0.35, -s * 0.06, s * 0.3, { e: 0.5, nu: 10, nv: 3 }));
}
/** Haarfläche H(a, v) mit einzelnen, spitz auslaufenden Strähnen belegen. */
function straehnen(H, { n = 20, a0, a1, v0 = [0, 0.1], v1 = [0.8, 1], breit = 0.2, d = 0.006, nv = 10, saat = 1, hell = 1, um = false }) {
  const R = wuerfel(saat), r = [];
  for (let i = 0; i < n; i++) {
    const a = misch(a0, a1, (i + 0.2 + 0.6 * R()) / n), p = misch(v0[0], v0[1], R()), q = misch(v1[0], v1[1], R()), w = breit * (0.7 + 0.6 * R()), h = hell * (0.8 + 0.38 * R()), k = R() * 6, e = d * (0.6 + 0.8 * R());
    r.push(flaeche(2, nv, (u, v) => { const x = (u - 0.5) * 2, t = Math.pow(Math.max(0, sin(PI * Math.min(1, 0.14 + v * 0.86))), 0.6) * (1 - 0.35 * v), c = H(a + x * w * t / 2 + 0.05 * sin(v * 7 + k) * v, misch(p, q, v), e * (1 - x * x * 0.85) * Math.min(1, v * 6 + 0.2)); return [c[0], c[1], c[2], h * (x === 0 ? 1.12 : 0.8)]; }, { offen: true, dreh: um }));
  }
  return r;
}
const gewHaar = (x, y) => { const k = stufe(-0.1, 0.045, y); return ['torso', 1 - k, 'head', k]; };
/** Langes Haar: hinten über den Rücken, vorn zwei Bahnen vor die Schultern. a = 0 hinten, ±π vorn; v = 0 Scheitel, 1 Spitze. */
function haarbahnen({ lang = 0.33, langVorn = 0.24, welle = 0.0, weit = 1, vor = 0, dick = 0 }) {
  const c = [0, 0.2, 0.012], SK = 0.36, W = (a, y, s) => welle * sin(y * 36 + a * 2.2 + s) * stufe(0.2, 0.08, y);
  const kopfteil = (a, v, d) => { const t = v / SK * 1.72, r = 1 + 0.02 * sin(a * 9 + v * 3) * stufe(0, 0.4, v / SK); return [c[0] + sin(a) * sin(t) * (0.0885 * weit * r + dick + d), c[1] + cos(t) * (0.1 + dick + d) + 0.005 * Math.abs(sin(a)) * (1 - sin(t)), c[2] + cos(a) * sin(t) * (0.1155 * r + dick + d)]; };
  const hinten = (a, v, d = 0) => {
    if (v <= SK) return kopfteil(a, v, d); const p = kopfteil(a, SK, d), t = (v - SK) / (1 - SK), y = misch(p[1], 0.12 - lang - 0.02 * cos(a * 7), t), k = stufe(p[1], -0.04, y), w = W(a, y, 0), rx = misch(0.0885 * weit + dick, 0.125 * weit, k) + d;
    return [sin(a * misch(1, 0.95, k)) * rx + w * cos(a), y, misch(p[2], 0.128 + 0.012 * cos(a * 2) + d + vor * 0.4, k) + w * 0.7 + 0.004 * sin(a * 11) * k - 0.02 * stufe(-0.12, -0.32, y)];
  };
  const vorn = (s) => (a, v, d = 0) => { // a läuft von der Schläfe (nahe Gesicht) nach hinten, hier als Betrag
    if (v <= SK) return kopfteil(s * a, v, d); const p = kopfteil(s * a, SK, d), t = (v - SK) / (1 - SK), y = misch(p[1], 0.1 - langVorn - 0.015 * sin(a * 6), t), q = (2.4 - a) / 1.2, [x1, z1] = kurve([[0.2, 0.078, -0.052], [0.1, 0.076, -0.04], [0.03, 0.08, -0.05], [-0.03, 0.098, -0.09 - vor], [-0.09, 0.1, -0.124 - vor], [-0.2, 0.098, -0.137 - vor], [-0.35, 0.095, -0.137 - vor]], y), k = stufe(p[1], 0.07, y), w = W(a, y, s * 2);
    const br = misch(0.05, 0.062, k), f = stufe(0.03, -0.06, y); return [s * (misch(Math.abs(p[0]), x1 + (q - 0.5) * br * misch(0.5, 1, f), k) + d * (1 - f)) + w, y, misch(p[2], z1 + (q - 0.5) * misch(0.11, 0.022, f), k) - d * f + w * 0.5];
  };
  /** Seitenbahn hinter dem Ohr, liegt auf der Schulter auf. */
  const seite = (s) => (a, v, d = 0) => { if (v <= SK) return kopfteil(s * a, v, d); const p = kopfteil(s * a, SK, d - 0.003), t = (v - SK) / (1 - SK), y = misch(p[1], -0.015, t), w = W(a, y, s); return [p[0] * misch(1, 1.02, t) + w, y, p[2] * misch(1, 0.92, t) + 0.01 * t + w * 0.5]; };
  const kappe = (h) => gewichte(flaeche(10, 4, (u, v) => { const p = kopfteil(misch(2.15, PI * 2 - 2.15, u), v * 0.235, -0.0025); return [...p, h]; }, { offen: true, dreh: false }), () => ['head', 1]);
  return { hinten, vorn, seite, kappe, SK };
}
/** Pony: Fläche vom Scheitel bis zu den Brauen. a = −1…1 quer, v = 0 oben … 1 Spitze. */
const ponyform = (unten = 0.182, bauch = 0) => (a, v, d = 0) => { const t = misch(0.12, 1, v), x = a * misch(0.03, 0.068, Math.pow(t, 0.7)), y = misch(0.2965, unten + a * a * -0.008, Math.pow(t, 1.35)), k = Math.sqrt(Math.max(0, 1 - ((y - 0.196) / 0.112) ** 2)) , z = 0.012 - (0.1215 + bauch * sin(PI * v) + d) * Math.max(0.02, k) * Math.sqrt(Math.max(0.05, 1 - (x / 0.093) ** 2)); return [x, y + d * 0.5 * (1 - v), z]; };
/** Tiefe der Gesichtshaut z(x, y) von vorn, aus dem Kopfnetz mit Gesichtsform. */
function hauttiefe(K, form) {
  const g = K.mitGesicht(form, () => K.kopfhaut((x, y, z) => z < 0.01 && y > 0.035 && y < 0.24)), P = g.attributes.position.array, ix = g.index.array;
  return (x, y) => { let z = 0; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]); if (Math.abs(d) < 1e-12) continue; const u = ((x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (y - P[a + 1])) / d, v = ((P[b] - P[a]) * (y - P[a + 1]) - (x - P[a]) * (P[b + 1] - P[a + 1])) / d; if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) z = Math.min(z, P[a + 2] + u * (P[b + 2] - P[a + 2]) + v * (P[c + 2] - P[a + 2])); } return z; };
}
/** Weicher Übergang vom Unterlid (unten) bzw. Oberlid (oben) zur Haut, glättet die Augenhöhle. */
function lidhaut(b, G, Z, { oben = false, farbe = 'haut', tief = 0.0165, wulst = 0.0012 } = {}) {
  for (const s of [-1, 1]) {
    const o = G(s * 0.0315, 0.1655, -0.0762), r = 0.0122 + 0.0021, k = oben ? 1 : -1;
    b.add('head', farbe, 'haut', flaeche(12, 5, (u, v) => { const w = (u - 0.5) * 2, q = Math.sqrt(Math.max(0, 1 - w * w)), e = (oben ? 0.5 : -0.25) * q + 0.02 * w * s - (oben ? 0 : 0.045), a = [o[0] + r * sin(w * 1.12) * cos(e), o[1] + r * sin(e), o[2] - r * cos(w * 1.12) * cos(e)], x = o[0] + w * (0.0135 + 0.006), y = o[1] + k * tief * (0.25 + 0.75 * q), z = Z(x, y) - 0.0002, t = v * v * (3 - 2 * v) * 0.5 + v * 0.5; return [misch(a[0], x, v), misch(a[1], y, v), misch(a[2], z, t) - wulst * sin(PI * v), 0.82 + 0.18 * Math.min(1, v * 3)]; }, { offen: true, dreh: !oben }));
  }
}
/** Zusatzlid: halb geschlossener Blick, dazu Lidstrich. */
function schlafzimmerblick(b, G, zu, strich = 0.05) {
  const AX = 0.0315, AY = 0.1655, AZ = -0.0762, r = 0.0122 + 0.0026;
  for (const s of [-1, 1]) {
    const o = G(s * AX, AY, AZ), k = (w) => misch(0.27, -0.12, zu) * Math.sqrt(Math.max(0, 1 - w * w)) + 0.03 * w * s - 0.045, P = (w, e, q) => [o[0] + q * sin(w * 1.2) * cos(e), o[1] + q * sin(e), o[2] - q * cos(w * 1.2) * cos(e)];
    if (zu) b.add('head', 'lid', 'haut', flaeche(12, 5, (u, v) => { const w = (u - 0.5) * 2, e = misch(k(w), 1.05, v); return [...P(w, e, r + (v < 0.1 ? -0.0008 : 0)), 0.86 + 0.14 * v]; }, { offen: true, dreh: false }));
    if (strich) b.add('head', 0x0d0a0a, 'gummi', flaeche(12, 1, (u, v) => { const w = (u - 0.5) * 2.08, e = k(klemm(w, -1, 1)) + (v - 0.35) * strich * (1 + 0.5 * w * s); return P(w, e, r + 0.0004); }, { offen: true, dreh: false }));
  }
}
/** Zopf aus drei Strängen entlang P(t). */
const zopf = (P, r, gang, seg = 40, saat = 0) => [0, 1, 2].map((k) => rohr(Array.from({ length: 27 }, (_, i) => { const t = i / 26, w = t * gang + k * 2.0944 + saat, q = r * (1 - 0.3 * t), p = P(t); return [p[0] + cos(w) * q * 1.15, p[1], p[2] + sin(w * 2) * q * 0.55]; }), r * 0.86, seg, 5));
/** Kettenglieder entlang Punkten. */
const kette = (P, n, r, d) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, a = P(t - 0.004), c = P(t + 0.004), D = [0, 1, 2].map((k) => c[k] - a[k]); return setze(xf(ring(r, d, 0, 0, 0, 0, 0, 0, 0.74, 1.25, 1, 7, 3), 0, 0, 0, 0, i % 2 ? 0.9 : -0.5, 0), P(t), D, [0, 0.35, -1]); });
/** Pailletten: kleine, zufällig gekippte Plättchen auf f(u, v) → Punkt. farbe(p) → Farbplatz. */
function pailletten(b, teil, f, n, r, gew, farbe, saat) {
  const R = wuerfel(saat), topf = {}, A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = (i * 0.61803) % 1, v = klemm((i + R()) / n), p = f(u, v); A.fromArray(f(u + 0.004, v)).sub(T.fromArray(p)); B.fromArray(f(u, v + 0.004 > 1 ? v - 0.004 : v + 0.004)).sub(T); if (v + 0.004 > 1) B.negate(); N.crossVectors(B, A).normalize(); if (!(N.lengthSq() > 0.5)) continue; if (f.aussen && N.dot(U.fromArray(f.aussen(p))) < 0) N.negate();
    T.copy(N).add(U.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.75)).normalize(); A.crossVectors(T, U.set(0, 1, 0)).normalize(); B.crossVectors(A, T); const w = R() * 1.5, q = r * (0.75 + 0.5 * R()), z = topf[farbe(p, R)] ??= { p: [], n: [], h: [], i: [] }, o = z.p.length / 3, h = 0.7 + 0.5 * R();
    for (let k = 0; k < 4; k++) { const c = cos(w + k * PI / 2) * q, s = sin(w + k * PI / 2) * q; z.p.push(p[0] + N.x * 0.0032 + A.x * c + B.x * s, p[1] + N.y * 0.0032 + A.y * c + B.y * s, p[2] + N.z * 0.0032 + A.z * c + B.z * s); z.n.push(T.x, T.y, T.z); z.h.push(h); } z.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  for (const [k, z] of Object.entries(topf)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(z.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(z.n, 3)); g.setAttribute('hell', new THREE.Float32BufferAttribute(z.h, 1)); g.setIndex(z.i); b.add(teil, k, 'lack', gewichte(g, gew)); }
}

// ---------- 1. Bob Moos ----------
const gesichtBob = (x, y, z) => { const v = stufe(-0.03, -0.07, z), l = huegel(x, y, 0.021, 0.103, 0.011, 0.012) * v, w = huegel(x, y, 0.042, 0.137, 0.017) * v; return [x * (1 + 0.05 * w), y + 0.0036 * l + 0.002 * w, z - 0.0035 * w + 0.002 * l - augenrand(x, y, z)]; };
function bob(b, K) {
  K.kopf(b, { haare: 0, bart: 0, gesicht: gesichtBob, saat: 4, brauen: 1.5 }); lidhaut(b, gesichtBob, hauttiefe(K, gesichtBob));
  // Lockenpracht: geschlossene Wolke mit Gesichtsausschnitt, darauf einzelne Kringel
  const c = [0, 0.235, 0.03], A = (w, t) => {
    const n = [cos(w) * sin(t), sin(w) * sin(t), -cos(t)], v = (t - 0.55) / (PI - 0.55), k = stufe(-0.04, 0.24, v) ** 0.6, kr = Math.abs(rausch(n[0] * 9, n[1] * 9, n[2] * 9)) * 0.6 + Math.abs(rausch(n[0] * 17 + 5, n[1] * 17, n[2] * 17)) * 0.5, r = 1 + (kr - 0.3) * 0.13 * k;
    const x = 0.0695 * cos(w), y = 0.186 + 0.064 * sin(w), R = [x * 0.98, y, 0.034 - 0.099 * Math.sqrt(Math.max(0.05, 1 - (x / 0.0765) ** 2 - ((y - 0.2) / 0.088) ** 2))], o = [n[0] * 0.168 * r, n[1] * (n[1] > 0 ? 0.142 : 0.128) * r, n[2] * 0.152 * r];
    return [R.map((q, i) => misch(q, c[i] + o[i], k)), n, kr, k]; };
  const wolke = flaeche(36, 19, (u, v) => { const [p, , kr] = A(u * PI * 2, misch(0.55, PI, v)); return [...p, 0.55 + 0.8 * kr]; }); b.add('head', 'haar', 'fell', wolke);
  { const R = wuerfel(8), L = [], N = 520; for (let i = 0; i < N; i++) { // flache Kringel, weich schattiert
    const el = Math.acos(1 - 2 * (i + 0.5) / N), w = i * 2.39996; if (el < 0.6) continue; const [p, n, , k] = A(w, el), q = (0.0082 + 0.005 * R()) * (0.5 + 0.5 * k), a0 = R() * 6, bo = 4 + 1.6 * R();
    const g = setze(flaeche(1, 5, (u, v) => { const a = a0 + v * bo, r = q * (1 + (u - 0.5) * 0.62); return [cos(a) * r, sin(a) * r, 0.0055 * sin(v * PI) + 0.002 * u, (0.62 + 0.36 * R()) * (0.8 + 0.4 * v)]; }, { offen: true, dreh: true }), p.map((v, j) => v + n[j] * 0.003), [R() - 0.5, R() - 0.5, R() - 0.5], n.map((v) => v + (R() - 0.5) * 0.9)), No = g.attributes.normal; for (let j = 0; j < No.count; j++) No.setXYZ(j, ...n); L.push(g); }
    b.add('head', 'haar', 'fell', L); }
  b.add('head', 'haar', 'fell', fell(flaeche(40, 1, (u, v) => A(u * PI * 2, 0.6 + 0.12 * v)[0], { dreh: true }), { n: 190, lang: 0.017, dick: 0.0024, streu: 0.8, neig: (x, y) => [-x * 5, (0.18 - y) * 6, -0.5], filter: (x, y) => y > 0.14, saat: 12, wurzel: 0.8, spitze: 1.1 }));
  b.add('head', 'haar', 'fell', fell(wolke, { n: 460, lang: 0.014, dick: 0.0019, streu: 0.9, neig: [0, 0, 0], saat: 6, wurzel: 0.7, spitze: 1.15 }));
  K.mitGesicht(gesichtBob, () => {
    const mund = (x, y, z) => z < -0.06 && Math.abs(x) < 0.0225 - Math.abs(y - 0.1) * 1.1 && y > 0.0925 && y < 0.1052, rand = (x, y) => 0.072 + stufe(0.026, 0.06, Math.abs(x)) * 0.072;
    const bart = (x, y, z) => z < 0.012 && y > 0.03 + 0.03 * stufe(-0.05, 0.0, z) && !mund(x, y, z) && (y < rand(x, y) + 0.018 || (z < -0.05 && Math.abs(x) < 0.037 && y < 0.119));
    const D = (x, y, z) => 0.0015 + 0.013 * stufe(0.092, 0.06, y) * stufe(0.012, -0.05, z) + 0.006 * stufe(rand(x, y) + 0.018, rand(x, y) - 0.012, y) + (y > 0.105 && z < -0.05 ? 0.0035 : 0), g = K.kopfhaut(bart, D), h = g.attributes.hell; for (let i = 0; i < h.count; i++) h.setX(i, 0.62);
    b.add('head', 'bart', 'fell', g, fell(g, { n: 190, lang: 0.0055, dick: 0.0014, streu: 0.25, neig: (x) => [x * 60, -0.75, 0], filter: (x, y) => y > 0.107 && Math.abs(x) < 0.04, saat: 9, wurzel: 0.7, spitze: 1.2 }), fell(g, { n: 640, filter: (x, y) => y < 0.107 || Math.abs(x) > 0.04, lang: 0.012, dick: 0.0015, streu: 0.55, neig: (x, y) => [y > 0.107 ? x * 25 : x * 2, y > 0.107 ? -0.9 : -1.3, -0.1], saat: 5, wurzel: 0.7, spitze: 1.2 }));
  });
  // Jeanshemd: offen, Ärmel hochgekrempelt
  const T = schlauch([[0.488, 0.071, 0.067, 0, 0.012], [0.47, 0.082, 0.073, 0, 0.012], [0.448, 0.116, 0.083, 0, 0.012], [0.42, 0.168, 0.097, 0, 0.01], [0.36, 0.186, 0.114, 0, 0.004], [0.27, 0.184, 0.122, 0, -0.003], [0.15, 0.176, 0.12, 0, -0.004], [0.05, 0.17, 0.118, 0, -0.003], [-0.03, 0.174, 0.122, 0, 0], [-0.09, 0.182, 0.13, 0, 0.003], [-0.135, 0.186, 0.134, 0, 0.004], [-0.14, 0.17, 0.12, 0, 0.004]], (y) => (0.004 + 0.006 * glocke(y, 0.02, 0.1) + 0.004 * glocke(y, 0.33, 0.08)) * (y > 0.43 ? 0.3 : 1), 3);
  b.add('torso', 'jacke', 'stoff', gewichte(flaeche(26, 21, (u, v) => T(u * PI * 2, misch(0.488, -0.14, v))), K.gewTorso));
  b.add('torso', 'haut', 'haut', gewichte(flaeche(6, 7, (u, v) => { const y = misch(0.48, 0.335, v), w = misch(0.05, 0.004, v ** 1.2); return auf(T, (u - 0.5) * 2 * w, y, 0.0028); }, { offen: true, dreh: true }), K.gewTorso));
  b.add('torso', 'jacke2', 'stoff', gewichte(doppelt(flaeche(26, 5, (u, v) => { // Kragen
    const a = misch(-PI + 0.42, PI - 0.42, u), q = Math.abs(a) / (PI - 0.42), e = stufe(0.62, 1, q), r = v < 0.35 ? 0.071 - 0.002 * v : misch(0.071, 0.106 + 0.012 * e, (v - 0.35) / 0.65), y = v < 0.35 ? 0.478 + v * 0.085 - 0.03 * e : misch(0.508 - 0.03 * e, 0.462 - 0.075 * e, (v - 0.35) / 0.65); return [sin(a) * r * 1.03, y, 0.012 + cos(a) * r - 0.018 * e * v, 0.85 + 0.2 * v]; }, { offen: true, dreh: false })), K.gewTorso));
  for (let i = 0; i < 6; i++) { const y = 0.31 - i * 0.075, p = auf(T, 0.004, y, 0.006); b.add('torso', 'knopf', 'messing', gewichte(xf(cyl(0.0058, 0.0058, 0.003, 10), ...p.slice(0, 3), PI / 2), K.gewTorso)); }
  b.add('torso', 'jacke2', 'stoff', gewichte(flaeche(3, 14, (u, v) => auf(T, (u - 0.5) * 0.034 + 0.004, misch(0.335, -0.135, v), u === 0 || u === 1 ? 0.001 : 0.0045), { offen: true, dreh: true }), K.gewTorso));
  for (const s of [-1, 1]) { // Brusttaschen mit Patte
    const F = (x0, x1, y0, y1, d) => flaeche(6, 5, (u, v) => { const e = u === 0 || u === 1 || v === 0 || v === 1 ? 0.0005 : d; return auf(T, s * 0.088 + misch(x0, x1, u), misch(y0, y1, v) - (y1 < 0.26 && v === 1 ? 0.012 * (1 - Math.abs(u - 0.5) * 2) : 0), e); }, { offen: true, dreh: true });
    b.add('torso', 'jacke', 'stoff', gewichte(F(-0.04, 0.04, 0.315, 0.215, 0.007), K.gewTorso)); b.add('torso', 'jacke2', 'stoff', gewichte(F(-0.042, 0.042, 0.33, 0.297, 0.011), K.gewTorso)); b.add('torso', 'knopf', 'messing', xf(cyl(0.005, 0.005, 0.003, 9), ...auf(T, s * 0.088, 0.306, 0.012).slice(0, 3), PI / 2, 0, 0));
  }
  // Pinsel in der linken Brusttasche
  for (const [x, l, w, f] of [[-0.105, 0.075, 0.09, 'gruen'], [-0.089, 0.095, -0.03, 'blau'], [-0.074, 0.065, -0.14, 'rot']]) { const p = auf(T, x, 0.33, 0.011), D = [-w, 1, 0.12 + 0.1 * (l > 0.08)], P = (q) => [p[0] + D[0] * q, p[1] + D[1] * q, p[2] + D[2] * q]; b.add('torso', 'holz', 'holz', rohr([P(-0.03), P(l * 0.5), P(l * 0.72)], 0.0032, 4, 6)); b.add('torso', 'knopf', 'chrom', rohr([P(l * 0.7), P(l * 0.86), P(l)], 0.0042, 2, 7)); b.add('torso', 'borste', 'haar', setze(kissen(0.012, 0.026, 0.007, 0, 0.01, 0, 0, 0, 0, { e: 0.7, nu: 8, nv: 4 }), P(l), D, [0, 0, -1])); b.add('torso', f, 'lack', setze(kissen(0.0125, 0.014, 0.008, 0, 0.022, 0, 0, 0, 0, { e: 0.8, nu: 8, nv: 4 }), P(l), D, [0, 0, -1])); }
  // Hose, Gürtel, Schuhe
  bund(b, 'hose', 'stoff'); b.add('hips', 'leder', 'leder', flaeche(26, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.008 : 0; return [sin(a) * (0.19 + d), -0.012 - v * 0.036, 0.004 + cos(a) * (0.138 + d)]; })); b.add('hips', 'knopf', 'messing', kissen(0.036, 0.03, 0.006, 0, -0.03, -0.136, 0, 0, 0, { e: 0.6, nu: 10, nv: 3 }), ring(0.021, 0.0035, 0, -0.03, -0.138, 0, 0, 0, 1.15, 1, 1, 14, 5));
  const farben = ['rot', 'gelb', 'blau', 'weiss', 'gruen'], W = wuerfel(17);
  for (const [n, s] of SEITEN) {
    const B = schlauch([[0.05, 0.068, 0.088, 0, 0.004], [0, 0.08, 0.098, 0, 0.003], [-0.05, 0.091, 0.104, 0, 0.002], [-0.17, 0.084, 0.091, 0, -0.002], [-0.3, 0.072, 0.078, 0, -0.003], [-0.41, 0.064, 0.068, 0, -0.002], [-0.54, 0.061, 0.068, 0, 0.008], [-0.68, 0.061, 0.067, 0, 0.006], [-0.77, 0.062, 0.07, 0, 0.0], [-0.785, 0.055, 0.062, 0, 0], [-0.786, 0.04, 0.045, 0, 0]], (y) => 0.003 + 0.007 * glocke(y, -0.43, 0.08) + 0.007 * glocke(y, -0.74, 0.04) + 0.004 * glocke(y, -0.03, 0.06), 21 + s);
    b.add('leg' + n, 'hose', 'stoff', gewichte(flaeche(16, 26, (u, v) => B(u * PI * 2, misch(0.05, -0.786, v))), K.gewBein(s))); b.add('leg' + n, 'naht', 'stoff', gewichte(streifen(B, s > 0 ? -0.04 : PI - 0.04, s > 0 ? 0.04 : PI + 0.04, -0.03, -0.77, 1, 22, 0.0022), K.gewBein(s)));
    for (let i = 0; i < 9; i++) b.add('leg' + n, farben[(i + (s > 0 ? 2 : 0)) % 5], 'lack', gewichte(klecks(B, -PI / 2 + (W() - 0.5) * 1.7, -0.12 - W() * 0.42, 0.005 + 0.012 * W() ** 2, 0.08, i + s * 9), K.gewBein(s)));
    turnschuh(b, K, n);
    const M = schlauch([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.057, 0.058, -s * 0.016, 0.003], [-0.01, 0.064, 0.067, -s * 0.009, 0], [-0.08, 0.06, 0.065, -s * 0.002, 0], [-0.17, 0.055, 0.06, 0, 0], [-0.24, 0.054, 0.058, 0, 0.002], [-0.262, 0.045, 0.05, 0, 0.002]], (y) => 0.0025 + 0.004 * glocke(y, -0.03, 0.05) + 0.006 * glocke(y, -0.2, 0.05), 11 + s);
    b.add('arm' + n, 'jacke', 'stoff', gewichte(flaeche(14, 15, (u, v) => M(u * PI * 2, misch(0.058, -0.262, v))), K.gewArm(s)));
    for (const [y, r, f] of [[-0.225, 0.0605, 'jacke2'], [-0.258, 0.058, 'jacke2']]) b.add('arm' + n, f, 'stoff', gewichte(flaeche(18, 6, (u, v) => { const a = u * PI * 2, w = v * PI * 2, q = r + cos(w) * 0.0055 + 0.0025 * rausch(cos(a) * 2, sin(a) * 2, y * 90); return [cos(a) * q, y + sin(w) * 0.021 + 0.004 * sin(a * 2 + y * 50), sin(a) * (q + 0.003), 0.92 + 0.12 * sin(w)]; }), K.gewArm(s)));
    nackterArm(b, K, n, s, -0.2, 1.02);
    for (let i = 0; i < 3; i++) b.add('arm' + n, farben[(i * 2 + (s > 0 ? 1 : 0)) % 5], 'lack', gewichte(klecks(M, -PI / 2 + (W() - 0.5) * 1.6, -0.05 - W() * 0.13, 0.005 + 0.007 * W(), 0.06, i + 30), K.gewArm(s)));
  }
  for (let i = 0; i < 9; i++) b.add('torso', farben[i % 5], 'lack', gewichte(klecks(T, -PI / 2 + (W() - 0.5) * 1.5, -0.08 + W() * 0.27, 0.004 + 0.011 * W() ** 2, 0.16, i + 50), K.gewTorso));
  // Holzpalette am Lederriemen auf dem Rücken
  { const u = []; for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2, r = 1 - 0.3 * Math.exp(-((a - 5.35) ** 2) / 0.1) + 0.05 * sin(a * 2 + 0.6); u.push([cos(a) * 0.152 * r, sin(a) * 0.118 * r]); } const sh = form(u), l = new THREE.Path(); l.absellipse(0.085, -0.045, 0.021, 0.016, 0, PI * 2, true, 0.4); sh.holes.push(l);
    const H = (g) => xf(xf(g, 0, 0, 0, 0, 0, 0.5), 0.0, 0.215, 0.142, -0.05, 0, 0); b.add('torso', 'holz', 'holz', H(platte(sh, 0.007, 0.0025, 4))); const f = ['weiss', 'gelb', 'orange', 'rot', 'violett', 'blau', 'gruen', 'braun'];
    f.forEach((k, i) => { const a = 1.0 + i * 0.52, x = cos(a) * 0.112, y = sin(a) * 0.08; b.add('torso', k, 'lack', H(flaeche(11, 4, (u2, v) => { const w = u2 * PI * 2, r = 0.0165 * cos(v * PI / 2) * (1 + 0.3 * rausch(cos(w) * 1.5 + i * 4, sin(w) * 1.5)); return [x + cos(w) * r, y + sin(w) * r, 0.009 + 0.008 * sin(v * PI / 2) * (1 + 0.3 * sin(w * 2)), 0.9 + 0.2 * v]; }))); });
    b.add('torso', 'gruen', 'lack', H(kissen(0.06, 0.022, 0.004, 0.01, 0.012, 0.0105, 0, 0, 0.5, { e: 0.8, knitter: 0.004, nu: 12, nv: 3 }))); b.add('torso', 'blau', 'lack', H(kissen(0.05, 0.018, 0.004, -0.01, -0.03, 0.0105, 0, 0, -0.2, { e: 0.8, knitter: 0.004, nu: 12, nv: 3 })));
    b.add('torso', 'leder', 'leder', gewichte(K.schlaufe([[0.05, 0.3, 0.14], [0.085, 0.41, 0.11], [0.1, 0.452, 0.03], [0.09, 0.432, -0.076], [0.04, 0.34, -0.122], [-0.05, 0.2, -0.128], [-0.12, 0.09, -0.098], [-0.178, 0.03, -0.01], [-0.14, 0.06, 0.09], [-0.08, 0.12, 0.137]], 0.024, 0.005, 34, [0.55, 0.83, 0.05]), K.gewTorso)); }
  hoernchen(b, -0.158, 0.44, 0.03);
}
/** Kleines Eichhörnchen auf der Schulter (Blick nach vorn). */
function hoernchen(b, x, y, z) {
  const O = (g) => xf(g, x, y, z, 0, 0.35, 0), F = (g, n, l) => [g, fell(g, { n, lang: l, dick: 0.0011, neig: [0, -0.5, 0.4], streu: 0.4, saat: 3 })], leib = xf(sph(0.026, 0, 0, 0, 0.92, 1.35, 1.0, 12, 8), 0, 0.034, 0.004, -0.2), kopf = sph(0.0185, 0, 0.079, -0.011, 0.92, 0.92, 1.12, 12, 8);
  b.add('torso', 'fuchs', 'fell', ...F(leib, 90, 0.007).map(O), ...F(kopf, 50, 0.004).map(O), O(sph(0.0095, 0, 0.075, -0.028, 0.9, 0.75, 1, 8, 6)));
  b.add('torso', 'bauch', 'fell', O(xf(sph(0.019, 0, 0, 0, 0.85, 1.45, 0.6, 10, 7), 0, 0.034, -0.016, -0.2))); b.add('torso', 0x0a0808, 'auge', O(sph(0.0035, 0.0135, 0.083, -0.022, 1, 1, 1, 7, 5)), O(sph(0.0035, -0.0135, 0.083, -0.022, 1, 1, 1, 7, 5)), O(sph(0.0024, 0, 0.077, -0.0375, 1.2, 0.8, 0.8, 6, 4)));
  for (const s of [-1, 1]) { b.add('torso', 'fuchs', 'fell', O(setze(kissen(0.011, 0.02, 0.004, 0, 0.008, 0, 0, 0, 0, { e: 0.9, nu: 8, nv: 4 }), [s * 0.011, 0.092, -0.006], [s * 0.35, 1, 0.1], [0, 0, -1])), O(sph(0.013, s * 0.018, 0.018, -0.008, 0.7, 1.05, 1.4, 8, 6)), O(rohr([[s * 0.017, 0.05, -0.012], [s * 0.014, 0.042, -0.028], [s * 0.004, 0.047, -0.032]], 0.0045, 5, 5)), O(sph(0.006, s * 0.016, 0.004, -0.024, 1, 0.6, 1.7, 7, 5))); b.add('torso', 'fuchs', 'haar', O(fell(sph(0.003, s * 0.0135, 0.107, -0.005, 1, 1, 1, 6, 4), { n: 14, lang: 0.012, dick: 0.0009, neig: [s * 0.3, 2.2, 0], streu: 0.2 }))); }
  b.add('torso', 'braun', 'holz', O(sph(0.0075, 0, 0.048, -0.037, 1, 1.15, 1, 8, 6)));
  const S = flaeche(9, 12, (u, v) => { const a = u * PI * 2, [py, pz] = kurve([[0, 0.012, 0.022], [0.3, 0.03, 0.046], [0.65, 0.085, 0.046], [0.85, 0.112, 0.052], [1, 0.112, 0.074]], v), r = 0.021 * Math.pow(sin(PI * Math.min(0.97, 0.1 + v * 0.87)), 0.6); return [cos(a) * r, py + sin(a) * r * 0.45 * (v > 0.8 ? 1.6 : 1), pz + sin(a) * r * (v > 0.8 ? 0.5 : 1), 0.75 + 0.3 * v]; });
  const haare = fell(S, { n: 200, lang: 0.016, dick: 0.0013, neig: [0, 0.7, 0], streu: 0.4, saat: 5 }); b.add('torso', 'fuchs', 'fell', O(S), O(haare)); // erst Fell, dann verschieben: O ändert S
}
const BOB = {
  id: 'bob-moos', name: 'Bob Moos', rarity: 'rare',
  desc: 'Fehlschüsse gibt es bei ihm nicht, nur kleine glückliche Einschusslöcher.',
  look: { jacket: 0x7fa6cc, pants: 0x3d5878, skin: 0xe6b48c, hair: 0x4a2f1c, leather: 0x6a4a30, leatherDark: 0x3f2d20, aermel: 0xe0ac84, headStyle: 3 },
  farben: { jacke2: 0x8db2d4, bart: 0x4a2e1a, braue: 0x3c2616, iris: 0x4c6a80, lippe: 0xb8705c, knopf: 0xb9a070, naht: 0xb08a50, leder: 0x6a4527, holz: 0xb58450, borste: 0xc9b088, rot: 0xb0281c, gelb: 0xe0b024, blau: 0x1f55a0, weiss: 0xe8e4da, gruen: 0x2c6a34, orange: 0xd06a1c, violett: 0x5a3a80, braun: 0x5a3820, fuchs: 0x8a4a24, bauch: 0xdccdb4, schuh: 0x8a6a48, schuh2: 0x6a4e34, sohle: 0xcfc6b0, socke: 0xb8b0a0, schnur: 0xd8d0bc }, bau: bob,
};

// ---------- 2. Onkel Schnupp ----------
const gesichtSchnupp = (x, y, z) => {
  const v = stufe(-0.005, -0.05, z), k = stufe(0.13, 0.075, y), t = 0.93 - 0.1 * k * stufe(0.0, 0.05, y), wange = huegel(x, y, 0.046, 0.142, 0.014, 0.011) * v, hohl = huegel(x, y, 0.05, 0.108, 0.02, 0.017) * v, nase = Math.exp(-(((Math.abs(x) - 0.012) / 0.008) ** 2) - ((y - 0.128) / 0.009) ** 2) * v, l = huegel(x, y, 0.022, 0.102, 0.009, 0.01) * v;
  return [x * (t - 0.09 * hohl + 0.03 * wange + 0.12 * nase), y - 0.017 * stufe(0.1, 0.052, y) * v * stufe(0.0, 0.05, y) + 0.008 * stufe(0.2, 0.28, y) + 0.002 * l, z - 0.003 * wange + 0.005 * hohl - augenrand(x, y, z) - 0.002 * Math.exp(-((x / 0.022) ** 2) - ((y - 0.102) / 0.012) ** 2) * v]; };
const SAMT = 'filz';
function schnupp(b, K) {
  const G = gesichtSchnupp; K.kopf(b, { haare: 0, bart: 0, gesicht: G, saat: 6, brauen: 0.9 }); const Z = hauttiefe(K, G); lidhaut(b, G, Z);
  // schmaler Schnurrbart bis zum Mundwinkel, Kinnbart
  for (const s of [-1, 1]) bartstreifen(b, Z, [[s * 0.0015, 0.1125, 0.003], [s * 0.012, 0.1135, 0.0055], [s * 0.022, 0.109, 0.0055], [s * 0.0268, 0.1, 0.0045], [s * 0.0262, 0.088, 0.003]], { n: 95, lang: 0.0045, neig: [s * 1.1, -0.9, 0], saat: 3 + s });
  bartstreifen(b, Z, [[0, 0.083, 0.008], [0, 0.074, 0.014], [0, 0.062, 0.024], [0, 0.05, 0.024], [0, 0.04, 0.016]], { n: 170, lang: 0.012, dick: 0.001, hoehe: 0.003, saat: 8 });
  K.mitGesicht(G, () => {
    const kappe = K.kopfhaut(K.imHaar, (x, y, z) => 0.003 + 0.003 * stufe(0.225, 0.26, y)), h = kappe.attributes.hell; for (let i = 0; i < h.count; i++) h.setX(i, 0.75); b.add('head', 'haar', 'haar', kappe);
  });
  // Geflochtene Reihen vom Scheitel zu den Zöpfen, dann zwei lange Zöpfe vor die Schultern
  const SK = (x, y, z, d) => { const l = Math.hypot(x / 0.0715, (y - 0.202) / 0.094, (z - 0.014) / 0.1) || 1, q = 1 + d / 0.088; return [x / l * q, 0.202 + (y - 0.202) / l * q, 0.014 + (z - 0.014) / l * q]; };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const z0 = -0.07 + i * 0.03, P = (t) => { const p = [s * misch(0.004, 0.074, sin(t * PI / 2)), misch(0.3, 0.165, t ** 1.4), misch(z0, 0.045 + (i - 2.5) * 0.007, t ** 0.8)]; return SK(...p, 0.0025); }; b.add('head', 'haar', 'haar', flaeche(5, 13, (u, v) => { const p = P(v), q = P(Math.min(1, v + 0.02)), o = P(Math.max(0, v - 0.02)), T = q.map((c, k) => c - o[k]), a = u * PI * 2, r = 0.0062 * (0.8 + 0.3 * Math.abs(sin(v * 30))), N = [p[0] / 0.0715, (p[1] - 0.202) / 0.094, (p[2] - 0.014) / 0.1], B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]], l = Math.hypot(...B) || 1; return [0, 1, 2].map((k) => p[k] + B[k] / l * cos(a) * r * 1.4 + N[k] * sin(a) * r).concat(0.75 + 0.35 * Math.abs(sin(v * 30))); }, { dreh: null })); }
    const tab = [[0, 0.073, 0.165, 0.045], [1, 0.082, 0.1, 0.05], [2, 0.09, 0.035, 0.03], [3, 0.1, -0.022, -0.045], [4, 0.103, -0.085, -0.123], [5, 0.1, -0.17, -0.142], [6, 0.096, -0.27, -0.146]], P = (t) => { const p = kurve(tab, t * 6); return [s * p[0], p[1], p[2]]; };
    b.add('head', 'haar', 'haar', zopf(P, 0.0105, 26, 38, s).map((g) => gewichte(g, gewHaar))); const e = P(1);
    b.add('head', 'blau', 'stoff', gewichte(ring(0.0095, 0.0045, e[0], e[1] + 0.012, e[2], PI / 2, 0, 0, 1, 1, 2, 10, 5), gewHaar)); b.add('head', 'haar', 'haar', gewichte(fell(sph(0.007, e[0], e[1], e[2], 1, 1, 1, 8, 5), { n: 60, lang: 0.03, dick: 0.0012, neig: [0, -2.4, 0], streu: 0.2, saat: 4 }), gewHaar));
  }
  // Gefaltetes Bandana mit eigenem Pünktchenmuster, hinten geknotet
  const BA = (a, v, d = 0) => { const c = cos(a), y = misch(0.258, 0.214, v) - 0.03 * (0.5 + 0.5 * c) + 0.002 * sin(a * 3), l = Math.sqrt(Math.max(0.1, 1 - ((y - 0.202) / 0.1) ** 2)), f = 0.0022 * Math.abs(sin(v * PI * 3)) + 0.0012 * rausch(a * 4, v * 6); return [sin(a) * (0.0755 * l + 0.0085 + f + d), y, 0.012 + c * (0.1035 * l + 0.0085 + f + d), 0.72 + 140 * f]; };
  b.add('head', 'blau', 'stoff', flaeche(40, 10, (u, v) => { const a = u * PI * 2, q = klemm((v - 0.1) / 0.8); return v === 0 || v === 1 ? BA(a, q, -0.007) : BA(a, q); })); { const P = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) { const a = (i + j * 0.5) / 26 * PI * 2; P.push(xf(okta(1), ...BA(a, 0.3 + j * 0.4, 0.0005).slice(0, 3), 0, a, 0, i % 2 ? 0.0032 : 0.0018, i % 2 ? 0.0032 : 0.0055, 0.0012)); } b.add('head', 'weiss', 'stoff', P); }
  b.add('head', 'blau', 'stoff', kissen(0.03, 0.026, 0.022, 0, 0.203, 0.127, 0.2, 0, 0, { e: 0.8, knitter: 0.003, nu: 10, nv: 5 })); for (const s of [-1, 1]) b.add('head', 'blau', 'stoff', doppelt(flaeche(3, 7, (u, v) => [s * (0.008 + 0.03 * v) + (u - 0.5) * (0.018 + 0.026 * v), 0.2 - 0.085 * v + 0.004 * sin(u * 6), 0.132 + 0.018 * sin(v * 3) + 0.006 * sin(u * 7 + v * 4), 0.85 + 0.2 * sin(u * 7)], { offen: true, dreh: false })));
  // Schmale dunkle Sonnenbrille
  for (const s of [-1, 1]) { b.add('head', 0x08090a, 'lack', kissen(0.055, 0.0235, 0.007, s * 0.0315, 0.1665, -0.0985, 0.04, -s * 0.3, -s * 0.05, { e: 0.55, nu: 22, nv: 7 })); b.add('head', 'gold', 'chrom', rohr([[s * 0.057, 0.171, -0.0895], [s * 0.067, 0.171, -0.07], [s * 0.074, 0.169, -0.02], [s * 0.077, 0.163, 0.022]], 0.0019, 10, 5), xf(ring(1, 0.055, 0, 0, 0, 0, 0, 0, 1, 1, 1, 24, 4), s * 0.0315, 0.1665, -0.0995, 0.04, -s * 0.3, -s * 0.05, 0.0275, 0.0122, 0.012)); }
  b.add('head', 'gold', 'chrom', rohr([[-0.006, 0.17, -0.1035], [0, 0.173, -0.106], [0.006, 0.17, -0.1035]], 0.0018, 4, 5));
  // Trainingsjacke aus Samt mit Stehkragen, weißem Hemd und Reißverschluss
  const T = schlauch([[0.482, 0.074, 0.07, 0, 0.012], [0.452, 0.113, 0.083, 0, 0.012], [0.42, 0.17, 0.098, 0, 0.01], [0.36, 0.188, 0.115, 0, 0.004], [0.27, 0.183, 0.122, 0, -0.002], [0.15, 0.178, 0.12, 0, -0.002], [0.05, 0.178, 0.12, 0, 0], [-0.03, 0.186, 0.13, 0, 0.002], [-0.085, 0.188, 0.134, 0, 0.004], [-0.1, 0.179, 0.126, 0, 0.004], [-0.145, 0.179, 0.127, 0, 0.004], [-0.15, 0.165, 0.115, 0, 0.004]], (y) => (0.004 + 0.007 * glocke(y, -0.02, 0.09) + 0.004 * glocke(y, 0.33, 0.08)) * (y > 0.43 || y < -0.09 ? 0.3 : 1), 5);
  b.add('torso', 'jacke', SAMT, gewichte(flaeche(28, 22, (u, v) => T(u * PI * 2, misch(0.482, -0.15, v))), K.gewTorso)); b.add('torso', 'weiss', 'stoff', gewichte(flaeche(6, 5, (u, v) => auf(T, (u - 0.5) * 2 * misch(0.05, 0.004, v), misch(0.478, 0.385, v), 0.003), { offen: true, dreh: true }), K.gewTorso), gewichte(ring(0.062, 0.007, 0, 0.488, 0.008, PI / 2 - 0.12, 0, 0, 1, 1.05, 1.3, 24, 5), K.gewTorso));
  b.add('torso', 'jacke', SAMT, gewichte(doppelt(flaeche(26, 5, (u, v) => { const a = misch(-PI + 0.55, PI - 0.55, u), q = Math.abs(a) / (PI - 0.55), e = stufe(0.6, 1, q); return [sin(a) * (0.08 + 0.006 * v + 0.014 * e * v), misch(0.462 - 0.05 * e, 0.525 - 0.035 * e, v), 0.01 + cos(a) * (0.079 + 0.006 * v) - 0.02 * e * (1 - v) - 0.004 * e, 0.85 + 0.15 * v]; }, { offen: true, dreh: false })), K.gewTorso));
  b.add('torso', 'weiss', 'stoff', gewichte(flaeche(26, 1, (u, v) => { const a = misch(-PI + 0.55, PI - 0.55, u), q = Math.abs(a) / (PI - 0.55), e = stufe(0.6, 1, q), w = 0.72 + 0.16 * v; return [sin(a) * (0.0825 + 0.006 * w + 0.014 * e * w), misch(0.462 - 0.05 * e, 0.525 - 0.035 * e, w), 0.01 + cos(a) * (0.0815 + 0.006 * w) - 0.02 * e * (1 - w) - 0.004 * e]; }, { offen: true, dreh: false }), K.gewTorso));
  b.add('torso', 'silber', 'metall', gewichte(flaeche(2, 16, (u, v) => auf(T, (u - 0.5) * 0.009, misch(0.385, -0.145, v), 0.003), { offen: true, dreh: true }), K.gewTorso)); b.add('torso', 'silber', 'chrom', box(0.007, 0.024, 0.004, ...auf(T, 0, 0.368, 0.007).slice(0, 3)));
  for (const s of [-1, 1]) b.add('torso', 'weiss', 'stoff', gewichte(flaeche(2, 6, (u, v) => { const t = v; return auf(T, s * (misch(0.1, 0.138, t) + (u - 0.5) * 0.006), misch(0.12, 0.0, t), 0.003); }, { offen: true, dreh: true }), K.gewTorso));
  bund(b, 'hose', SAMT, 0.004);
  for (const [n, s] of SEITEN) {
    const B = schlauch([[0.05, 0.07, 0.09, 0, 0.004], [0, 0.083, 0.101, 0, 0.003], [-0.05, 0.095, 0.108, 0, 0.002], [-0.17, 0.09, 0.098, 0, -0.002], [-0.3, 0.082, 0.089, 0, -0.003], [-0.41, 0.076, 0.081, 0, -0.002], [-0.54, 0.074, 0.08, 0, 0.007], [-0.68, 0.073, 0.079, 0, 0.004], [-0.79, 0.07, 0.082, 0, -0.004], [-0.812, 0.066, 0.08, 0, -0.006], [-0.813, 0.045, 0.055, 0, -0.002]], (y) => 0.0035 + 0.007 * glocke(y, -0.43, 0.08) + 0.009 * glocke(y, -0.77, 0.05) + 0.004 * glocke(y, -0.03, 0.06), 31 + s), gb = K.gewBein(s);
    const gB = (x, y, z) => { const f = stufe(-0.77, -0.825, y) * 0.6; return f > 0 ? ['shin' + n, 1 - f, 'foot' + n, f] : gb(x, y, z); }, m = s > 0 ? -0.42 : PI + 0.42;
    b.add('leg' + n, 'hose', SAMT, gewichte(flaeche(18, 27, (u, v) => B(u * PI * 2, misch(0.05, -0.813, v))), gB)); turnschuh(b, K, n);
    const M = schlauch([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.058, 0.059, -s * 0.016, 0.003], [-0.01, 0.066, 0.069, -s * 0.009, 0], [-0.08, 0.062, 0.067, -s * 0.002, 0], [-0.17, 0.057, 0.062, 0, 0], [-0.26, 0.053, 0.057, 0, 0.002], [-0.31, 0.055, 0.057, 0, 0], [-0.4, 0.052, 0.053, 0, -0.001], [-0.45, 0.05, 0.052, 0, 0], [-0.462, 0.038, 0.042, 0, 0], [-0.498, 0.035, 0.041, 0, 0], [-0.501, 0.024, 0.028, 0, 0]], (y) => 0.003 + 0.007 * glocke(y, -0.28, 0.07) + 0.006 * glocke(y, -0.43, 0.03) + 0.004 * glocke(y, -0.03, 0.05), 13 + s);
    b.add('arm' + n, 'jacke', SAMT, gewichte(flaeche(16, 26, (u, v) => M(u * PI * 2, misch(0.058, -0.501, v))), K.gewArm(s)));
    for (const q of [-1, 1]) { b.add('leg' + n, 'weiss', 'stoff', gewichte(streifen(B, m + q * 0.2 - 0.095, m + q * 0.2 + 0.095, -0.02, -0.808, 2, 27, 0.0035), gB)); b.add('arm' + n, 'weiss', 'stoff', gewichte(streifen(M, m + q * 0.21 - 0.1, m + q * 0.21 + 0.1, 0.03, -0.45, 2, 24, 0.0035), K.gewArm(s))); }
    b.add(s < 0 ? 'palmL' : 'palmR', 'haut', 'haut', kissen(0.048, 0.06, 0.06, 0, 0.018, 0.001, 0, 0, 0, { e: 0.8, nu: 12, nv: 5 })); K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: 1.03 }); b.add(s < 0 ? 'palmL' : 'palmR', 'gold', 'messing', ring(0.0125, 0.0032, -s * 0.004, -0.098, 0.0105, PI / 2, 0, s * 0.7, 1, 1, 1.5, 10, 5));
  }
  // Goldkette mit Hundeknochen
  const KP = [[0, 0, 0.476, 0.092], [1, 0.078, 0.476, 0.05], [2, 0.104, 0.44, -0.066], [3, 0.075, 0.35, -0.133], [4, 0, 0.27, -0.142]], PK = (t) => { const u = Math.abs(t * 2 - 1), p = kurve(KP, klemm(1 - Math.abs(u - 0)) * 4); return [(t < 0.5 ? -1 : 1) * p[0], p[1], p[2]]; };
  b.add('torso', 'gold', 'messing', kette(PK, 46, 0.0118, 0.0038).map((g) => gewichte(g, K.gewTorso)));
  const KN = (g) => xf(g, 0, 0.243, -0.146, -0.06, 0, 0.0); b.add('torso', 'gold', 'messing', KN(kissen(0.052, 0.017, 0.012, 0, 0, 0, 0, 0, 0, { e: 0.6, nu: 14, nv: 6 })), ...[[-1, 1], [-1, -1], [1, 1], [1, -1]].map(([x, y]) => KN(sph(0.0125, x * 0.029, y * 0.0085, 0, 1, 1, 0.62, 12, 8))), KN(ring(0.0065, 0.002, 0, 0.0135, 0, 0, 0, 0, 1, 1, 1, 10, 5)));
}
// ---------- Zartes Gesicht ----------
const zartform = ({ laecheln = 0.002, kinn = 0.005, lippen = 0.0022, breit = 1 }) => (x, y, z) => {
  const v = stufe(-0.03, -0.07, z), k = stufe(0.15, 0.075, y), n = Math.exp(-((x / 0.012) ** 2)) * stufe(0.112, 0.122, y) * stufe(0.182, 0.162, y) * v, nf = Math.exp(-(((Math.abs(x) - 0.011) / 0.007) ** 2) - ((y - 0.128) / 0.009) ** 2) * v, l = huegel(x, y, 0.02, 0.103, 0.01, 0.011) * v, li = Math.exp(-((x / 0.017) ** 2) - ((y - 0.102) / 0.0085) ** 2) * v, w = huegel(x, y, 0.04, 0.132, 0.018, 0.016) * v, stirn = Math.exp(-(((y - 0.186) / 0.012) ** 2)) * v;
  const hals = stufe(0.05, 0.01, y), voll = huegel(x, y, 0.043, 0.108, 0.02, 0.02) * v, falte_ = huegel(x, y, 0.026, 0.115, 0.008, 0.013) * v, joch = huegel(x, y, 0.062, 0.142, 0.02, 0.022);
  return [x * (breit - 0.27 * k * stufe(0.0, 0.05, y) - 0.24 * hals * stufe(-0.06, -0.02, y) - 0.27 * nf - 0.05 * joch + 0.05 * voll), y + kinn * stufe(0.09, 0.05, y) * v * stufe(0.0, 0.04, y) + laecheln * l + 0.22 * (y - 0.102) * li, z + n * Math.max(0, -z - 0.088) * 0.5 + 0.0055 * stirn - lippen * li - 0.0015 * w - 0.0045 * voll - 0.0026 * falte_ - augenrand(x, y, z) + 0.004 * hals * (z < 0 ? 1 : 0)];
};
/** Schneckenaufdruck: map(x, y, abstand) → Punkt auf dem Stoff, g = Größe, q = Blickrichtung. */
function schnecke(map, cx, cy, g, q, fein = 1, aussen = (p) => [p[0], 0, p[2]]) {
  const P = (x, y) => map(cx + q * x * g, cy + y * g, 0.003).slice(0, 3), band = (F, n, br) => { const G = (dr) => flaeche(1, n, (u, v) => { const c = F(v), d = F(v + 0.01), l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, w = (u - 0.5) * (typeof br === 'function' ? br(v) : br); return [...P(c[0] - (d[1] - c[1]) / l * w, c[1] + (d[0] - c[0]) / l * w), 1]; }, { offen: true, dreh: dr }), a = G(false), N = a.attributes.normal, p = a.attributes.position, m = aussen([p.getX(0), p.getY(0), p.getZ(0)]); return N.getX(0) * m[0] + N.getY(0) * m[1] + N.getZ(0) * m[2] < 0 ? G(true) : a; };
  const N = Math.round(34 * fein);
  return [band((t) => { const a = t * 13.2 - 0.9, r = 0.52 * (1 - t * 0.93); return [-0.08 + cos(a) * r * 1.02, 0.2 + sin(a) * r]; }, N, (t) => 0.15 - 0.05 * t), band((t) => kurve([[0, -1.05, -0.43], [0.3, -0.5, -0.4], [0.6, 0.2, -0.4], [0.8, 0.68, -0.3], [0.92, 0.85, 0.0], [1.02, 0.86, 0.26]], t), Math.round(14 * fein), (t) => 0.03 + 0.2 * Math.min(1, t * 2.2)), band((t) => [0.8 - 0.13 * t, 0.2 + 0.36 * t], 2, (t) => (t > 0.7 ? 0.13 : 0.05)), band((t) => [0.9 + 0.16 * t, 0.2 + 0.34 * t], 2, (t) => (t > 0.7 ? 0.13 : 0.05))];
}
/** Glatte Lippen und Mundlinie über dem Kopfnetz. */
function lippen(b, Z, { m = 0.1018, breit = 0.0205, oben = 0.0066, unten = 0.0082, hoch = 0, voll = 0.0022, farbe = 'mund' } = {}) {
  const mitte = (x) => m + hoch * (x / breit) ** 2, L = (o) => flaeche(14, 4, (u, v) => { const x = (u - 0.5) * 2 * breit, q = Math.abs(x / breit), h = o ? oben * (1 - q ** 1.7) - 0.0014 * Math.exp(-((x / 0.0032) ** 2)) : -unten * Math.max(0, 1 - q * q) ** 0.8, y = mitte(x) + h * v; return [x, y, Z(x, y) - 0.0004 - voll * sin(PI * Math.min(1, 0.12 + v * 0.88)) * (1 - q ** 3), 0.8 + 0.25 * v]; }, { offen: true, dreh: !o });
  b.add('head', farbe, 'lippe', L(true), L(false)); b.add('head', 0x2a1210, 'haut', flaeche(14, 1, (u, v) => { const x = (u - 0.5) * 2.06 * breit, y = mitte(x) + (v - 0.5) * 0.0012 * (1.2 - Math.abs(u - 0.5) * 1.6); return [x, y, Z(x, y) - 0.0021 + 0.0016 * Math.abs((u - 0.5) * 2) ** 3]; }, { offen: true, dreh: false }));
}
/** Weich begrenzter Bartstreifen entlang Punkten [x, y, Breite] auf der Haut. */
function bartstreifen(b, Z, pts, { n = 60, lang = 0.005, dick = 0.0008, hoehe = 0.001, neig = [0, -1.2, 0], saat = 1, nv = 9 } = {}) {
  const g = flaeche(4, nv, (u, v) => { const t = v * (pts.length - 1), tab = pts.map((p, i) => [i, ...p]), [x, y, w] = kurve(tab, t), [x2, y2] = kurve(tab, t + 0.02), l = Math.hypot(x2 - x, y2 - y) || 1, k = (u - 0.5) * w, X = x - (y2 - y) / l * k, Y = y + (x2 - x) / l * k; return [X, Y, Z(X, Y) + 0.0003 - hoehe * (1 - Math.abs(u - 0.5) * 2) * sin(PI * (0.1 + 0.8 * v)) - 0.0004, 0.8]; }, { offen: true, dreh: false }), N = g.attributes.normal; let sz = 0; for (let i = 0; i < N.count; i++) sz += N.getZ(i); if (sz > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
  b.add('head', 'bart', 'haar', g, fell(g, { n, lang, dick, neig, streu: 0.3, saat, wurzel: 0.75, spitze: 1.1 }));
}
// ---------- 3. Billie Eilig ----------
const gesichtBillie = zartform({ laecheln: -0.0012, kinn: 0.011, lippen: 0.003, breit: 1.0 });
function billie(b, K) {
  const G = gesichtBillie; K.kopf(b, { haare: 0, bart: 0, gesicht: G, zartesGesicht: true, wimpern: false, saat: 8, brauen: 0.75 }); const Z = hauttiefe(K, G); lidhaut(b, G, Z, { tief: 0.021, wulst: 0.0002 }); lidhaut(b, G, Z, { oben: true, tief: 0.0135 }); schlafzimmerblick(b, G, 0.42, 0.13); lippen(b, Z, { hoch: -0.0012, breit: 0.0195, oben: 0.0072, unten: 0.0092, voll: 0.0028 });
  // Haare: schwarz, Ansatz und Pony leuchtend grün
  const { hinten, vorn, seite, kappe, SK } = haarbahnen({ lang: 0.36, langVorn: 0.27, welle: 0.004, vor: 0.036, dick: 0.002 }), W = (g) => gewichte(g, gewHaar), GR = 0.5;
  const teil = (H, a0, a1, v0, v1, nu, nv, h) => W(doppelt(flaeche(nu, nv, (u, v) => { const p = H(misch(a0, a1, u), misch(v0, v1, v)); return [p[0], p[1], p[2], h * (0.85 + 0.25 * Math.abs(sin(u * nu * 1.7)))]; }, { offen: true, dreh: true })));
  b.add('head', 'gruen', 'satin', teil(hinten, -1.65, 1.65, 0, GR, 18, 7, 0.8)); b.add('head', 'haar', 'satin', teil(hinten, -1.65, 1.65, GR, 1, 18, 7, 0.8)); b.add('head', 'gruen', 'satin', straehnen(hinten, { n: 28, a0: -1.7, a1: 1.7, v0: [0.02, 0.2], v1: [0.5, 0.66], breit: 0.13, d: 0.006, nv: 7, saat: 3 }).map(W)); b.add('head', 'haar', 'satin', straehnen(hinten, { n: 22, nv: 7, a0: -1.65, a1: 1.65, v0: [0.4, 0.52], v1: [0.93, 1.05], breit: 0.13, d: 0.006, saat: 4 }).map(W));
  for (const s of [-1, 1]) { const H = vorn(s), a0 = s > 0 ? 1.35 : 2.4, a1 = s > 0 ? 2.4 : 1.35; b.add('head', 'gruen', 'satin', teil(H, a0, a1, 0, GR, 6, 7, 0.8), straehnen(H, { um: s < 0, n: 8, a0, a1, v0: [0.02, 0.15], v1: [0.5, 0.64], breit: 0.12, d: 0.005, saat: 5 + s }).map(W)); b.add('head', 'haar', 'satin', teil(H, a0, a1, GR, 1, 6, 9, 0.8), straehnen(H, { um: s < 0, n: 8, a0, a1, v0: [0.42, 0.52], v1: [0.94, 1.04], breit: 0.13, d: 0.005, saat: 7 + s }).map(W)); }
  for (const s of [-1, 1]) { const H = seite(s), a0 = s > 0 ? 1.15 : 1.85, a1 = s > 0 ? 1.85 : 1.15; b.add('head', 'gruen', 'satin', teil(H, a0, a1, 0.3, 0.55, 4, 3, 0.8), straehnen(H, { um: s < 0, n: 6, a0, a1, v0: [0.15, 0.3], v1: [0.62, 0.8], breit: 0.16, d: 0.004, nv: 5, saat: 15 + s }).map(W)); b.add('head', 'haar', 'satin', teil(H, a0, a1, 0.55, 1, 4, 5, 0.8)); }
  const PF = ponyform(0.18, 0.006); b.add('head', 'gruen', 'satin', kappe(0.8), flaeche(16, 8, (u, v) => [...PF(misch(-1, 1, u), v * 0.93), 0.75 + 0.3 * Math.abs(sin(u * 26))], { offen: true, dreh: true }), straehnen(PF, { um: true, n: 17, a0: -1.02, a1: 1.02, v0: [0, 0.2], v1: [0.93, 1.05], breit: 0.13, d: 0.005, nv: 7, saat: 11 }));
  // Bunte Sonnenbrille auf dem Kopf
  for (const s of [-1, 1]) { const O = (g) => xf(g, s * 0.036, 0.268, -0.094, -0.78, -s * 0.22, 0); b.add('head', 'pink', 'vinyl', O(ring(0.0265, 0.005, 0, 0, 0, 0, 0, 0, 1.1, 0.92, 1, 22, 6))); b.add('head', 'orange', 'lack', O(xf(cyl(0.0265, 0.0265, 0.003, 20), 0, 0, 0, PI / 2, 0, 0, 1.1, 1, 0.92))); b.add('head', 'pink', 'vinyl', rohr([[s * 0.064, 0.27, -0.088], [s * 0.081, 0.258, -0.055], [s * 0.094, 0.228, -0.01], [s * 0.0945, 0.2, 0.025]], 0.0038, 10, 5)); } b.add('head', 'pink', 'vinyl', rohr([[-0.01, 0.271, -0.1], [0, 0.274, -0.104], [0.01, 0.271, -0.1]], 0.004, 4, 5));
  // Riesiges Kapuzenshirt
  const T = schlauch([[0.488, 0.074, 0.072, 0, 0.012], [0.46, 0.112, 0.092, 0, 0.012], [0.42, 0.176, 0.114, 0, 0.01], [0.36, 0.206, 0.136, 0, 0.004], [0.27, 0.212, 0.146, 0, 0], [0.15, 0.212, 0.146, 0, 0], [0.05, 0.214, 0.148, 0, 0], [-0.06, 0.22, 0.156, 0, 0.002], [-0.15, 0.224, 0.164, 0, 0.004], [-0.2, 0.226, 0.168, 0, 0.004], [-0.206, 0.21, 0.152, 0, 0.004]], (y) => (0.006 + 0.007 * glocke(y, 0.0, 0.16) + 0.005 * glocke(y, 0.33, 0.08)) * (y > 0.43 ? 0.3 : 1), 7);
  b.add('torso', 'jacke', 'stoff', gewichte(flaeche(32, 23, (u, v) => T(u * PI * 2, misch(0.488, -0.206, v))), K.gewTorso)); b.add('torso', 'gruen', 'stoff', gewichte(flaeche(32, 1, (u, v) => T(u * PI * 2, misch(-0.17, -0.182, v), 0.003)), K.gewTorso));
  b.add('torso', 'jacke', 'stoff', gewichte(flaeche(30, 10, (u, v) => { const a = u * PI * 2, w = v * PI * 2, h = 0.5 + 0.5 * cos(a), k = 0.02 + 0.026 * h * h, f = 1 + 0.14 * rausch(cos(a) * 2, v * 6, sin(a) * 2), r = 0.083 + 0.02 * h; return [sin(a) * (r + cos(w) * k * f) * 1.05, 0.478 - 0.03 * h * h + sin(w) * k * f * (1 + 0.5 * h), 0.012 + cos(a) * (r + 0.012 * h + cos(w) * k * f), 0.86 + 0.25 * sin(w)]; }), K.gewTorso));
  for (const s of [-1, 1]) { b.add('torso', 'gruen', 'stoff', gewichte(rohr([[s * 0.03, 0.47, -0.088], auf(T, s * 0.036, 0.43, 0.004).slice(0, 3), auf(T, s * 0.038, 0.36, 0.004).slice(0, 3), auf(T, s * 0.034, 0.3 + s * 0.012, 0.004).slice(0, 3)], 0.003, 12, 5), K.gewTorso)); }
  const vo = (x, y, d) => auf(T, x, y, d), hi = (x, y, d) => auf(T, x, y, d, 1), S = (map, l, gw, teil = 'torso') => l.forEach(([x, y, g, q, f = 'gruen', fein = 0.7]) => b.add(teil, f, 'stoff', schnecke(map, x, y, g, q, fein).map((o) => gewichte(o, gw))));
  S(vo, [[0.0, 0.13, 0.1, 1, 'gruen', 1], [-0.145, 0.32, 0.036, -1, 'weiss', 0.7], [0.15, 0.27, 0.036, -1, 'weiss', 0.7], [-0.15, 0.02, 0.04, 1, 'weiss', 0.7], [0.14, -0.05, 0.044, -1, 'gruen', 0.7], [-0.06, -0.1, 0.04, -1, 'gruen', 0.7]], K.gewTorso); S(hi, [[0, 0.0, 0.1, -1, 'gruen', 1], [0.15, 0.14, 0.036, 1, 'weiss', 0.7], [-0.15, -0.09, 0.04, 1, 'weiss', 0.7]], K.gewTorso);
  // Ketten
  const kp = (h, r) => (t) => { const a = (t - 0.5) * 2 * PI, c = 0.5 + 0.5 * cos(a), q = Math.abs(sin(a)), y = misch(0.5, h, c ** 1.4); const z = -auf(T, 0, Math.min(y, 0.44), 0.01)[2]; return [sin(a) * misch(r, 0.075, c), y, a === 0 ? -z : c > 0.5 ? -misch(0.085, Math.max(z, 0.1), (c - 0.5) * 2) : misch(0.095, -0.085, c * 2)]; };
  b.add('torso', 'silber', 'chrom', kette(kp(0.365, 0.082), 32, 0.0108, 0.003).map((g) => gewichte(g, K.gewTorso)), kette(kp(0.415, 0.078), 24, 0.0135, 0.004).map((g) => gewichte(g, K.gewTorso))); { const p = auf(T, 0, 0.345, 0.012); b.add('torso', 'silber', 'chrom', schnecke((x, y, d) => [p[0] + x, p[1] + y, p[2] - d], 0, 0, 0.022, 1, 0.8, () => [0, 0, -1]), xf(cyl(0.02, 0.02, 0.003, 18), p[0], p[1], p[2], PI / 2)); }
  bund(b, 'hose', 'stoff', 0.006);
  for (const [n, s] of SEITEN) {
    const B = schlauch([[0.05, 0.07, 0.09, 0, 0.004], [0, 0.085, 0.104, 0, 0.003], [-0.05, 0.098, 0.115, 0, 0.002], [-0.17, 0.1, 0.118, 0, 0], [-0.3, 0.099, 0.117, 0, 0.001], [-0.42, 0.098, 0.116, 0, 0.002], [-0.53, 0.097, 0.116, 0, 0.006], [-0.575, 0.097, 0.115, 0, 0.007], [-0.578, 0.088, 0.105, 0, 0.007], [-0.56, 0.08, 0.095, 0, 0.007]].map((r) => (r[1] === 0.08 ? [-0.5799, 0.076, 0.09, 0, 0.007] : r)), (y) => 0.004 + 0.008 * glocke(y, -0.4, 0.12) + 0.004 * glocke(y, -0.03, 0.06), 41 + s);
    b.add('leg' + n, 'hose', 'stoff', gewichte(flaeche(18, 22, (u, v) => B(u * PI * 2, misch(0.05, -0.5799, v))), K.gewBein(s))); b.add('leg' + n, 'gruen', 'stoff', gewichte(streifen(B, (s > 0 ? 0 : PI) - 0.09, (s > 0 ? 0 : PI) + 0.09, -0.03, -0.572, 2, 20, 0.0035), K.gewBein(s)));
    b.add('leg' + n, 'haut', 'haut', gewichte(stoffrohr([[-0.36, 0.06, 0.066, 0, 0], [-0.42, 0.052, 0.056, 0, -0.002], [-0.5, 0.05, 0.057, 0, 0.007], [-0.56, 0.05, 0.059, 0, 0.012], [-0.64, 0.043, 0.05, 0, 0.009], [-0.7, 0.036, 0.041, 0, 0.005]], 14, 12, () => 0.0006, 3), K.gewBein(s)));
    b.add('shin' + n, 'weiss', 'wolle', stoffrohr([[-0.205, 0.045, 0.051, 0, 0.01], [-0.21, 0.049, 0.056, 0, 0.01], [-0.25, 0.046, 0.053, 0, 0.008], [-0.32, 0.04, 0.046, 0, 0.005], [-0.38, 0.04, 0.047, 0, 0.004]], 14, 9, (y) => 0.0015 + 0.003 * glocke(y, -0.34, 0.03), 5)); b.add('shin' + n, 'gruen', 'wolle', flaeche(14, 2, (u, v) => { const a = u * PI * 2; return [cos(a) * 0.0505, -0.222 - v * 0.014, 0.01 + sin(a) * 0.0575]; })); turnschuh(b, K, n, { klobig: 1, socke: 'weiss' });
    const w = 0.018, M = schlauch([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.056, 0.058, -s * 0.018, 0.003], [-0.01, 0.069, 0.073, -s * 0.007, 0], [-0.08, 0.076, 0.081, s * 0.004, 0], [-0.17, 0.073, 0.078, s * 0.004, 0], [-0.26, 0.072, 0.076, 0, 0.002], [-0.31, 0.073, 0.076, 0, 0], [-0.4, 0.069, 0.07, 0, -0.001], [-0.45, 0.066, 0.068, 0, 0], [-0.468, 0.048, 0.05, 0, 0], [-0.505, 0.042, 0.047, 0, 0], [-0.509, 0.03, 0.034, 0, 0]], (y) => 0.004 + 0.008 * glocke(y, -0.28, 0.09) + 0.008 * glocke(y, -0.43, 0.035) + 0.004 * glocke(y, -0.03, 0.05), 17 + s), m = s > 0 ? -0.5 : PI + 0.5;
    b.add('arm' + n, 'jacke', 'stoff', gewichte(flaeche(16, 26, (u, v) => M(u * PI * 2, misch(0.058, -0.509, v))), K.gewArm(s))); S((x, y, d) => M(m + x / 0.075, y, d), [[-s * -0.03, -0.13, 0.05, -s, 'gruen', 0.8], [s * 0.03, -0.35, 0.04, s, 'weiss', 0.7]], K.gewArm(s), 'arm' + n);
    const pa = s < 0 ? 'palmL' : 'palmR'; b.add(pa, 'haut', 'haut', kissen(0.044, 0.05, 0.056, 0, 0.012, 0.001, 0, 0, 0, { e: 0.8, nu: 12, nv: 5 })); K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: 0.92 }); b.add(pa, 'silber', 'chrom', ring(0.0112, 0.0028, -s * 0.004, -0.096, 0.0105, PI / 2, 0, s * 0.7, 1, 1, 1.5, 10, 4), ring(0.0112, 0.0028, -s * 0.004, -0.094, -0.0305, PI / 2, 0, s * 0.5, 1, 1, 1.5, 10, 4));
  }
}
// ---------- 4. Tayla Flink ----------
const gesichtTayla = zartform({ laecheln: 0.003, kinn: 0.009, lippen: 0.0024, breit: 0.98 });
function tayla(b, K) {
  const G = gesichtTayla; K.kopf(b, { haare: 0, bart: 0, gesicht: G, zartesGesicht: true, wimpern: true, saat: 9, brauen: 0.8 }); const Z = hauttiefe(K, G); lidhaut(b, G, Z, { tief: 0.021, wulst: 0.0002 }); lidhaut(b, G, Z, { oben: true, tief: 0.0135, farbe: 'lid' }); schlafzimmerblick(b, G, 0, 0.13); lippen(b, Z, { hoch: 0.0028, breit: 0.0215, oben: 0.0066, unten: 0.0084 });
  const { hinten, vorn, seite, kappe } = haarbahnen({ lang: 0.3, langVorn: 0.24, welle: 0.012, vor: 0.012, dick: 0.005, weit: 1.04 }), W = (g) => gewichte(g, gewHaar), teil = (H, a0, a1, nu, nv) => W(doppelt(flaeche(nu, nv, (u, v) => { const p = H(misch(a0, a1, u), v); return [p[0], p[1], p[2], 0.74 + 0.14 * Math.abs(sin(u * nu * 1.7)) + 0.1 * v]; }, { offen: true, dreh: true })));
  b.add('head', 'haar', 'satin', teil(hinten, -1.65, 1.65, 19, 15), straehnen(hinten, { n: 32, a0: -1.7, a1: 1.7, v0: [0, 0.3], v1: [0.75, 1.06], breit: 0.16, d: 0.008, nv: 13, saat: 3 }).map(W)); b.add('head', 'haar2', 'satin', straehnen(hinten, { n: 11, a0: -1.6, a1: 1.6, v0: [0.05, 0.4], v1: [0.8, 1.04], breit: 0.08, d: 0.011, nv: 13, saat: 13 }).map(W));
  for (const s of [-1, 1]) { const H = vorn(s), a0 = s > 0 ? 1.3 : 2.4, a1 = s > 0 ? 2.4 : 1.3; b.add('head', 'haar', 'satin', teil(H, a0, a1, 6, 15), straehnen(H, { um: s < 0, n: 9, a0, a1, v0: [0, 0.3], v1: [0.8, 1.05], breit: 0.16, d: 0.007, nv: 13, saat: 5 + s }).map(W)); b.add('head', 'haar2', 'satin', straehnen(H, { um: s < 0, n: 5, a0, a1, v0: [0.1, 0.4], v1: [0.85, 1.02], breit: 0.08, d: 0.009, nv: 13, saat: 8 + s }).map(W)); }
  for (const s of [-1, 1]) { const H = seite(s), a0 = s > 0 ? 1.1 : 1.85, a1 = s > 0 ? 1.85 : 1.1; b.add('head', 'haar', 'satin', teil(H, a0, a1, 4, 10), straehnen(H, { um: s < 0, n: 8, a0, a1, v0: [0.1, 0.3], v1: [0.85, 1.06], breit: 0.18, d: 0.006, nv: 8, saat: 15 + s }).map(W)); }
  const PF = ponyform(0.179, 0.007); b.add('head', 'haar', 'satin', kappe(0.8), flaeche(16, 8, (u, v) => [...PF(misch(-1, 1, u), v * 0.95), 0.62 + 0.2 * Math.abs(sin(u * 26))], { offen: true, dreh: true }), straehnen(PF, { um: true, n: 18, a0: -1.02, a1: 1.02, v0: [0, 0.2], v1: [0.94, 1.04], breit: 0.12, d: 0.005, nv: 7, saat: 11 })); b.add('head', 'haar2', 'satin', straehnen(PF, { um: true, n: 8, a0: -0.95, a1: 0.95, v0: [0, 0.25], v1: [0.92, 1.02], breit: 0.07, d: 0.007, nv: 7, saat: 12 }));
  // Headset-Mikrofon am rechten Ohr
  b.add('head', 0x141416, 'polymer', rohr([[0.079, 0.17, 0.012], [0.081, 0.145, -0.012], [0.067, 0.115, -0.055], [0.05, 0.1, -0.085], [0.034, 0.094, -0.102]], 0.0017, 16, 5), kissen(0.012, 0.03, 0.02, 0.079, 0.158, 0.006, 0, 0, 0, { e: 0.6, nu: 8, nv: 4 }), sph(0.0072, 0.031, 0.0935, -0.104, 1.25, 1, 1, 10, 7));
  // Bühnenjacke: geschlossen, Pailletten von Rosa nach Blau
  const T = schlauch([[0.482, 0.063, 0.061, 0, 0.012], [0.455, 0.1, 0.077, 0, 0.012], [0.42, 0.166, 0.096, 0, 0.01], [0.36, 0.182, 0.116, 0, 0.004], [0.27, 0.174, 0.122, 0, -0.003], [0.15, 0.156, 0.112, 0, -0.002], [0.06, 0.15, 0.106, 0, 0], [-0.03, 0.164, 0.115, 0, 0.002], [-0.1, 0.18, 0.13, 0, 0.004], [-0.165, 0.198, 0.146, 0, 0.004], [-0.168, 0.18, 0.13, 0, 0.004]], (y) => (0.002 + 0.003 * glocke(y, 0.03, 0.08)) * (y > 0.43 ? 0.3 : 1), 9);
  const ton = (y0, y1) => (p, R) => { const t = klemm((p[1] - y0) / (y1 - y0) + (R() - 0.5) * 0.16) * 4.999; return R() < 0.12 ? 'silber' : ['rosa', 'flieder', 'lila', 'himmel', 'blau'][Math.floor(t)]; }, baender = (tb, H, y0, y1, nu, nv, gew, ob = 'satin') => { const F = ['rosa', 'flieder', 'lila', 'himmel', 'blau']; F.forEach((f, i) => b.add(tb, f, ob, gewichte(flaeche(nu, Math.max(2, Math.round(nv / 5)), (u, v) => { const p = H(u * PI * 2, misch(misch(y0, y1, i / 5), misch(y0, y1, (i + 1) / 5), v)); return [p[0], p[1], p[2], 0.82]; }, { dreh: true }), gew))); };
  const aus = (H) => { const f = (u, v) => H(u, v); return f; };
  baender('torso', T, 0.482, -0.168, 26, 20, K.gewTorso); { const f = aus((u, v) => T(u * PI * 2, misch(0.45, -0.163, v))); f.aussen = (p) => [p[0], 0, p[2]]; pailletten(b, 'torso', f, 850, 0.009, K.gewTorso, ton(0.45, -0.163), 5); }
  b.add('torso', 'rosa', 'satin', gewichte(flaeche(28, 6, (u, v) => { const a = u * PI * 2, w = v * PI * 2, r = 0.066 + cos(w) * 0.005; return [sin(a) * r, 0.484 + 0.006 * cos(a) + sin(w) * 0.022, 0.011 + cos(a) * r, 0.9 + 0.12 * sin(w)]; }), K.gewTorso)); b.add('torso', 'silber', 'chrom', gewichte(flaeche(2, 16, (u, v) => auf(T, (u - 0.5) * 0.012, misch(0.46, -0.16, v), 0.0065), { offen: true, dreh: true }), K.gewTorso)); { const L = []; for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2; L.push(sph(0.0042, sin(a) * 0.072, 0.484 + 0.006 * cos(a), 0.011 + cos(a) * 0.072, 1, 1, 1, 6, 4)); } b.add('torso', 'silber', 'chrom', L.map((g) => gewichte(g, K.gewTorso))); }
  // Kätzchen als Anstecker
  { const p = auf(T, -0.05, 0.262, 0.009), O = (g) => xf(g, p[0], p[1], p[2], 0, 0.16, 0.05, 1.25, 1.25, 1.25); b.add('torso', 'gold', 'messing', O(sph(0.0205, 0, 0, 0, 1.1, 0.92, 0.32, 16, 9)), ...[-1, 1].map((s) => O(setze(dreh([[0.0095, 0], [0.006, 0.008], [0.0002, 0.017]], 6), [s * 0.0135, 0.012, 0], [s * 0.35, 1, 0], [0, 0, -1])))); b.add('torso', 0x120d0d, 'lack', ...[-1, 1].map((s) => O(sph(0.0034, s * 0.0085, 0.002, -0.0063, 0.8, 1.2, 0.5, 7, 5)))); b.add('torso', 'lippe2', 'lack', O(sph(0.0024, 0, -0.0045, -0.0068, 1.3, 0.8, 0.6, 6, 4))); b.add('torso', 0x120d0d, 'lack', ...[-1, 1].flatMap((s) => [0, 1].map((k) => O(box(0.0125, 0.0009, 0.0009, s * 0.0165, -0.005 - k * 0.0035, -0.0062, 0, 0, -s * (0.05 + k * 0.2)))))); }
  bund(b, 'blau', 'satin', -0.004, 0.82); b.add('hips', 'silber', 'chrom', flaeche(28, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.008 : 0; return [sin(a) * (0.1875 + d), 0.0 - v * 0.03, 0.004 + cos(a) * (0.1375 + d)]; }));
  for (const [n, s] of SEITEN) {
    const gb = K.gewBein(s), B = schlauch([[0.05, 0.066, 0.086, 0, 0.004], [0, 0.078, 0.095, 0, 0.003], [-0.05, 0.087, 0.1, 0, 0.002], [-0.17, 0.08, 0.087, 0, -0.002], [-0.3, 0.067, 0.073, 0, -0.003], [-0.41, 0.057, 0.061, 0, -0.002], [-0.5, 0.054, 0.061, 0, 0.007], [-0.56, 0.054, 0.063, 0, 0.012], [-0.6, 0.05, 0.058, 0, 0.01]], (y) => 0.0015 + 0.003 * glocke(y, -0.43, 0.05), 51 + s); b.add('leg' + n, 'blau', 'satin', gewichte(flaeche(16, 20, (u, v) => { const p = B(u * PI * 2, misch(0.05, -0.6, v)); p[3] = 0.82; return p; }), gb)); { const f = aus((u, v) => B(u * PI * 2, misch(-0.02, -0.49, v))); f.aussen = (p) => [p[0], 0, p[2]]; pailletten(b, 'leg' + n, f, 310, 0.0088, gb, (p, R) => (R() < 0.72 ? 'blau' : R() < 0.6 ? 'himmel' : 'silber'), 7 + s); }
    // hohe Stiefel mit Blockabsatz
    const gS = (x, y) => { const f = stufe(-0.33, -0.42, y); return ['shin' + n, 1 - f, 'foot' + n, f]; }, ST = schlauch([[-0.052, 0.053, 0.06, 0, 0.004], [-0.055, 0.0625, 0.071, 0, 0.005], [-0.12, 0.0605, 0.07, 0, 0.011], [-0.2, 0.055, 0.063, 0, 0.01], [-0.3, 0.046, 0.053, 0, 0.005], [-0.37, 0.042, 0.052, 0, 0.002], [-0.42, 0.043, 0.062, 0, -0.004], [-0.445, 0.036, 0.05, 0, -0.004]], (y) => 0.001 + 0.002 * glocke(y, -0.37, 0.03), 61 + s); b.add('shin' + n, 'rosa', 'satin', gewichte(flaeche(16, 15, (u, v) => { const p = ST(u * PI * 2, misch(-0.052, -0.445, v)); p[3] = 0.85; return p; }), gS)); { const f = aus((u, v) => ST(u * PI * 2, misch(-0.06, -0.43, v))); f.aussen = (p) => [p[0], 0, p[2]]; pailletten(b, 'shin' + n, f, 290, 0.0088, gS, (p, R) => (R() < 0.7 ? 'rosa' : R() < 0.6 ? 'flieder' : 'silber'), 17 + s); }
    b.add('foot' + n, 'rosa', 'satin', xf(K.schuh(0.98, 0.98), 0, 0.003, 0)); { const sch = K.schuh(1.0, 1.0), P = sch.attributes.position, f = (u, v) => { const i = Math.min(12, Math.floor((0.12 + 0.85 * v) * 12)) * 14 + Math.floor(u * 7.9), q = (Math.sin(u * 91 + v * 57) + 1) / 2, j = i + 14 < P.count ? i + 14 : i; return [misch(P.getX(i), P.getX(j), q), misch(P.getY(i), P.getY(j), q) + 0.003, misch(P.getZ(i), P.getZ(j), q)]; }; f.aussen = (p) => [p[0], p[1] + 0.06, 0]; pailletten(b, 'foot' + n, f, 110, 0.008, () => ['foot' + n, 1], (p, R) => (R() < 0.75 ? 'rosa' : 'silber'), 27 + s); }
    b.add('foot' + n, 'silber', 'lack', flaeche(18, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.146 - 0.066, [q] = kurve([[0.09, 0.03], [0.05, 0.039], [0, 0.038], [-0.05, 0.042], [-0.12, 0.05], [-0.17, 0.045], [-0.22, 0.02]], z), r = v < 0.1 || v > 0.9 ? 0.02 : 1; return [Math.sign(sin(a)) * Math.min(q, Math.abs(sin(a)) * 0.075) * 1.03 * r, v < 0.5 ? -0.062 : -0.08, -0.066 + (z + 0.066) * r]; }), kissen(0.074, 0.03, 0.06, 0, -0.064, 0.048, 0, 0, 0, { e: 0.3, nu: 12, nv: 4 }));
    // Ärmel mit Fransen
    const M = schlauch([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.055, 0.056, -s * 0.016, 0.003], [-0.01, 0.061, 0.064, -s * 0.009, 0], [-0.08, 0.054, 0.059, -s * 0.002, 0], [-0.17, 0.047, 0.052, 0, 0], [-0.26, 0.043, 0.047, 0, 0.002], [-0.31, 0.045, 0.047, 0, 0], [-0.4, 0.041, 0.042, 0, -0.001], [-0.445, 0.04, 0.042, 0, 0], [-0.448, 0.026, 0.03, 0, 0]], (y) => 0.0015 + 0.003 * glocke(y, -0.28, 0.06), 19 + s); baender('arm' + n, M, 0.058, -0.448, 14, 20, K.gewArm(s)); { const f = aus((u, v) => M(u * PI * 2, misch(0.03, -0.44, v))); f.aussen = (p) => [p[0], 0, p[2]]; pailletten(b, 'arm' + n, f, 340, 0.0085, K.gewArm(s), ton(0.03, -0.44), 37 + s); }
    { const R = wuerfel(40 + s), F = {}; for (let i = 0; i < 34; i++) { const y = 0.01 - i * 0.0128, m = (s > 0 ? 0.75 : PI - 0.75), p = M(m, y, 0.002), l = 0.085 + 0.02 * R(), k = (R() - 0.5) * 0.3, dx = cos(m), dz = sin(m), g = doppelt(flaeche(1, 4, (u, v) => [p[0] + dx * l * (0.55 * v - 0.2 * v * v) - dz * (u - 0.5) * 0.008, p[1] - l * v * (0.55 + 0.4 * v), p[2] + dz * l * (0.55 * v - 0.2 * v * v) + dx * (u - 0.5) * 0.008 * 1 + k * l * v * 0.5, 0.75 + 0.35 * v], { offen: true, dreh: false })), f = ton(0.03, -0.44)(p, () => 0.5); (F[f] ??= []).push(gewichte(g, () => K.gewArm(s)(p[0], p[1], p[2]))); } for (const [f, g] of Object.entries(F)) b.add('arm' + n, f, 'satin', g); }
    nackterArm(b, K, n, s, -0.43, 0.94);
    // Freundschaftsarmbänder
    [[-0.462, 0.0315], [-0.4745, 0.03], [-0.487, 0.0285]].forEach(([y, r], j) => { const F = {}, N = 15, f = ['rot', 'gelb', 'tuerkis', 'weiss', 'pink', 'gruen', 'violett']; for (let i = 0; i < N; i++) { const a = (i + j * 0.5) / N * PI * 2, k = f[(i * (j + 2) + j + (s > 0 ? 3 : 0)) % 7]; (F[k] ??= []).push(gewichte(sph(0.0063, cos(a) * r * 0.93, y + 0.002 * sin(a * 2 + j), 0.001 + sin(a) * r * 1.13, 1, 0.95, 1, 6, 3), gewHand(s, K))); } for (const [k, g] of Object.entries(F)) b.add('arm' + n, k, 'vinyl', g); });
  }
}
const SCHNUPP = {
  id: 'onkel-schnupp', name: 'Onkel Schnupp', rarity: 'epic',
  desc: 'So entspannt, dass sogar die Zone langsamer schrumpft, wenn er vorbeischlendert.',
  look: { jacket: 0x1c2c5a, pants: 0x1c2c5a, skin: 0x7a4a30, hair: 0x17120f, leather: 0xe4e2dc, leatherDark: 0x2a2420, headStyle: 3 },
  farben: { bart: 0x120d0b, braue: 0x120d0b, iris: 0x3a2214, lippe: 0x7c4a3c, weiss: 0xe6e4de, blau: 0x2a4c9c, gold: 0xd8a63c, silber: 0xb8bcc0, schuh: 0xe6e4de, schuh2: 0xc8c8c6, sohle: 0xdedcd4, socke: 0xe0ded8, schnur: 0xf0eee8 }, bau: schnupp,
};
const BILLIE = {
  id: 'billie-eilig', name: 'Billie Eilig', rarity: 'epic',
  desc: 'Heißt Eilig, trägt Schnecken und kommt trotzdem immer als Letzte aus dem Bus.',
  look: { jacket: 0x2b2c32, pants: 0x26272c, skin: 0xffe2d0, hair: 0x15141a, leather: 0x24242a, leatherDark: 0x1a1a1e, headStyle: 3 },
  farben: { gruen: 0x5cff1c, braue: 0x2a2220, iris: 0x6a9ac0, mund: 0xd08a80, lid: 0xc79a86, weiss: 0xdad8d2, pink: 0xe0408c, orange: 0xd8641c, silber: 0xc4c8cc, schuh: 0xd8d8d4, schuh2: 0x5cff1c, sohle: 0xe2e0da, schnur: 0x1c1c20 }, bau: billie,
};
const TAYLA = {
  id: 'tayla-flink', name: 'Tayla Flink', rarity: 'legendary',
  desc: 'Schreibt über jede verlorene Runde ein Lied, die Tournee dazu ist schon ausverkauft.',
  look: { jacket: 0xd86aa0, pants: 0x3a62b8, skin: 0xf4cfb4, hair: 0xc99a58, leather: 0xd86aa0, leatherDark: 0x8a4a68, headStyle: 3 },
  farben: { haar2: 0xe6c488, braue: 0x8a6238, iris: 0x4c86b8, mund: 0xc4101c, lippe2: 0xe88a9a, lid: 0xc89a8c, rosa: 0xf06aa8, flieder: 0xd078d0, lila: 0x9a78dc, himmel: 0x6a98e6, blau: 0x3a68d0, silber: 0xd4d8de, gold: 0xe0b04c, rot: 0xd0281c, gelb: 0xf0c028, tuerkis: 0x20b0b0, weiss: 0xeceae4, pink: 0xf050a0, gruen: 0x38b048, violett: 0x7a3cc0 }, bau: tayla,
};
// Unter den eigenen Lippen bleibt die Grundfarbe hautfarben
for (const S of [BILLIE, TAYLA]) { const h = S.look.skin, k = (c, f) => Math.min(255, Math.round(((h >> c) & 255) * f)) << c; S.farben.lippe = S.farben.haut = k(16, 0.84) | k(8, 0.75) | k(0, 0.69); }
export const SKINS = [BOB, SCHNUPP, BILLIE, TAYLA];
export const [vorschauBob, vorschauSchnupp, vorschauBillie, vorschauTayla] = SKINS.map(ansicht);
// Bauteile für weitere Parodie-Skins (skins-promi-teile.js)
export { glocke, kette, schlauch, klecks, auf, nackterArm, bund, turnschuh, straehnen, gewHaar, haarbahnen, ponyform, hauttiefe, lidhaut, schlafzimmerblick, zartform, lippen };
