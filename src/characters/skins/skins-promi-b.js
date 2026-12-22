// Skins „Promi-Parodien B“: Elwis von der Tanke, Herr Docht, Elan Rakete, Chef Brüll – Menschen in echter Kleidung.
import { flaeche, setze, xf, box, kissen, sph, cyl, ring, rohr, gewichte, rausch, wuerfel, dreh, stufe, misch, cone, doppelt, fell, klemm, okta, kurve, schale } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, amHals, umhang, bandende } from './teile.js';

const G = (v, m, s) => Math.exp(-(((v - m) / s) ** 2)); // weiche Beule um m
const hyp = Math.hypot;

// ---------- Rumpf: gemeinsames Profil, auf dem Hemd, Weste, Sakko und Besatz in festen Abständen liegen ----------
const RUMPF = [[0.505, 0.068, 0.066, 0.014], [0.482, 0.078, 0.073, 0.012], [0.466, 0.118, 0.08, 0.012], [0.445, 0.162, 0.088, 0.011], [0.415, 0.182, 0.099, 0.009], [0.36, 0.184, 0.113, 0.005], [0.27, 0.18, 0.12, -0.002], [0.15, 0.166, 0.114, -0.001], [0.05, 0.158, 0.109, 0], [-0.03, 0.164, 0.114, 0.002], [-0.09, 0.175, 0.125, 0.004], [-0.22, 0.193, 0.141, 0.004]];
/** Punkt auf dem Rumpf: a = Richtung (0 vorn, + rechts), d = Abstand nach außen. */
const rumpf = (a, y, d = 0) => { const [rx, rz, cz] = kurve(RUMPF, y); return [sin(a) * (rx + d), y, cz - cos(a) * (rz + d)]; };
const vorn = (x, y, d = 0) => rumpf(Math.asin(klemm(x / kurve(RUMPF, y)[0], -0.98, 0.98)), y, d);
const winkel = (x, y) => Math.asin(klemm(x / kurve(RUMPF, y)[0], 0, 0.98));
const normR = (a) => { const n = [sin(a) / 1.5, 0, -cos(a)], l = hyp(...n); return n.map((v) => v / l); };
/** Stoffhülle um den Rumpf, vorn offen um ±oeff(y); bis = Winkel, an dem sie endet (π = ganz herum). */
function huelle(b, K, farbe, ob, { y0 = 0.478, y1 = -0.16, oeff = () => 0, bis = PI, d = 0, nu = 36, nv = 18, falten = 0.004, saat = 3, hell = 1 } = {}) {
  const f = (a, y, v, rand) => { const k = falten * (K.falte(a, y, saat) * (0.6 + 1.1 * G(y, 0.03, 0.1) + 0.4 * G(y, 0.33, 0.07))) * stufe(0.46, 0.4, y), p = rumpf(a, y, d + k - rand); return [...p, hell * klemm(1 + k * 30, 0.7, 1.12) * (rand > 0.003 ? 0.7 : 1)]; };
  const seite = (a0, a1, n) => gewichte(flaeche(n, nv, (u, v) => { const y = misch(y0, y1, v ** 1.55), o = oeff(y), a = a0(o) + (a1(o) - a0(o)) * u; return f(a, y, v, v === 1 ? 0.012 : (u === 0 || u === 1) && (o > 0 || bis < PI) ? 0.004 : 0); }, { offen: true, dreh: true }), K.gewTorso);
  if (bis >= PI) b.add('torso', farbe, ob, seite((o) => o, (o) => PI * 2 - o, nu));
  else for (const s of [-1, 1]) b.add('torso', farbe, ob, s > 0 ? seite((o) => o, () => bis, nu >> 1) : seite(() => -bis, (o) => -o, nu >> 1));
}
/** Aufgesetztes Feld auf dem Rumpf (Hemdbrust, Haut, Schürze): x-Breite je Höhe. */
const feld = (K, y0, y1, breit, d, { nu = 10, nv = 10, kn = 0, wolb = 0, mitte = () => 0 } = {}) => gewichte(flaeche(nu, nv, (u, v) => { const y = misch(y0, y1, v), w = (u - 0.5) * 2, x = mitte(y) + w * breit(y), k = kn * rausch(x * 22, y * 16, 3), r = u === 0 || u === 1 || v === 0 || v === 1 ? 0.004 : 0; return [...vorn(x, y, d + k - r + wolb * (1 - w * w)), klemm(1 + k * 40, 0.75, 1.1)]; }, { offen: true, dreh: true }), K.gewTorso);
/** Band entlang von Punkten [x, y] auf der Vorderseite. */
const naht = (K, pts, r, d = 0.003, seg = 12, rad = 4) => gewichte(rohr(pts.map(([x, y]) => vorn(x, y, d)), r, seg, rad), K.gewTorso);
const knopf = (K, x, y, d, r = 0.006, h = 0.003) => { const a = Math.asin(klemm(x / kurve(RUMPF, y)[0], -1, 1)); return gewichte(setze(xf(cyl(r * 0.85, r, h, 9), 0, 0, h / 2, PI / 2), vorn(x, y, d), [0, 1, 0], normR(a)), K.gewTorso); };
/** Revers einer Seite: läuft vom Kragen zum Schließknopf. */
function revers(b, K, s, farbe, ob, { oben = 0.452, unten, breit = 0.07, oeff, d = 0.012, kerbe = 0.385 } = {}) {
  b.add('torso', farbe, ob, gewichte(flaeche(5, 16, (u, v) => {
    const y = misch(oben, unten, v), t = (oben - y) / (oben - unten), w = breit * Math.pow(1 - t, 0.62) * stufe(-0.2, 0.18, t) * (Math.abs(y - kerbe) < 0.007 ? 0.72 : 1), [rx] = kurve(RUMPF, y), a = oeff(y) - 0.02 + u * w / rx * 1.05, r = u === 0 ? 0.003 : u === 1 ? 0.0055 : 0;
    return [...rumpf(s * a, y, d + 0.0025 + 0.004 * sin(u * PI) - r), u === 1 ? 0.6 : 1.06];
  }, { offen: true, dreh: s > 0 }), K.gewTorso));
}
/** Umgelegter Kragen hinten um den Hals, vorn offen ab Winkel a0. */
function kragen(b, farbe, ob, { a0 = 0.5, r = 0.072, hoch = 0.5, tief = 0.466, weit = 0.028, nu = 20, spitz = 0.014 } = {}) {
  b.add('torso', farbe, ob, gewichte(flaeche(nu, 6, (u, v) => {
    const a = a0 + u * (PI * 2 - 2 * a0), n = Math.max(0, 1 - Math.min(u, 1 - u) * 6), T = [[0, r, hoch - 0.035], [0.35, r + 0.001, hoch - 0.004], [0.5, r + 0.006, hoch], [0.65, r + 0.011, hoch - 0.005], [1, r + weit, tief - n * spitz]], [q, y] = kurve(T, v), vor = cos(a) > 0 ? cos(a) : 0;
    return [sin(a) * q * 1.04, y - 0.016 * vor - 0.036 * n * n, 0.013 - cos(a) * q, v < 0.4 ? 0.6 : v === 1 ? 0.8 : 1];
  }, { offen: true, dreh: false }), (x, y) => { const k = stufe(0.47, 0.54, y) * 0.5; return ['torso', 1 - k, 'head', k]; }));
}
function hemdkragen(b, farbe, ob) { // Stehkragen mit zwei Ecken
  b.add('torso', farbe, ob, flaeche(24, 4, (u, v) => { const a = u * PI * 2, r = 0.0655 + (v > 0 && v < 1 ? 0.003 : 0) + (1 - v) * 0.004; return [sin(a) * r, misch(0.462, 0.507, v) - 0.012 * cos(a), 0.014 - cos(a) * r, 0.9]; }));
  for (const s of [-1, 1]) b.add('torso', farbe, ob, doppelt(flaeche(8, 4, (u, v) => { const a = 0.05 + u * 1.9, r = 0.071 + v * (0.01 + 0.006 * (1 - u)); return [s * sin(a) * r, 0.497 - 0.013 * cos(a) - v * (0.028 + 0.026 * Math.pow(1 - u, 2)), 0.013 - cos(a) * r, 1.02]; }, { offen: true, dreh: s > 0 })));
}
/** Schließt den Rumpf zwischen Hals und Schulter unter Kragen und Ausschnitt. */
const halsfuellung = (b, farbe, ob) => b.add('torso', farbe, ob, flaeche(20, 3, (u, v) => { const a = u * PI * 2, k = Math.round(v * 3); return k ? rumpf(a, [0, 0.468, 0.45, 0.425][k], -0.004) : [sin(a) * 0.058, 0.482, 0.014 - cos(a) * 0.058]; }));
// ---------- Ärmel, Hosen, Schuhe, Hände ----------
/** Ärmel von der Schulter bis y = ende (Oberarm-Koordinaten). */
function aermel(b, K, s, farbe, ob, { ende = -0.485, weit = 0, falten = 1, nu = 12, nv = 15, schulter = 0 } = {}) {
  const A = [[0.036, 0.004, 0.004, -s * 0.026, 0.004], [0.033, 0.026, 0.028, -s * 0.024, 0.004], [0.023, 0.046 + schulter, 0.048, -s * 0.018, 0.003], [0.004, 0.057 + schulter, 0.06, -s * 0.012, 0.001], [-0.03, 0.061 + schulter, 0.065, -s * 0.007, 0], [-0.08, 0.057, 0.062, -s * 0.002, 0], [-0.17, 0.05, 0.055, 0, 0], [-0.26, 0.046, 0.05, 0, 0.002], [-0.31, 0.047, 0.049, 0, 0], [-0.39, 0.043, 0.044, 0, -0.001], [-0.5, 0.036, 0.038, 0, 0]].map((r) => (r[0] < -0.05 ? [r[0], r[1] + weit, r[2] + weit, r[3], r[4]] : r));
  const T = A.filter((r) => r[0] > ende + 0.012), [q1, q2, q3, q4] = kurve(A, ende); T.push([ende, q1, q2, q3, q4], [ende - 0.002, q1 - 0.007, q2 - 0.007, q3, q4]);
  b.add('arm' + (s < 0 ? 'L' : 'R'), farbe, ob, gewichte(K.stoffrohr(T, nu, nv, (y) => falten * (0.0018 + 0.006 * G(y, -0.28, 0.075) + 0.002 * G(y, -0.44, 0.05) + 0.002 * G(y, -0.03, 0.05)), 11 + s), K.gewArm(s)));
}
/** Nackter Unterarm oder nur das Handgelenk, dazu die Hand. */
function handHaut(b, K, s, ab = -0.45) {
  const n = s < 0 ? 'L' : 'R', T = [[-0.24, 0.041, 0.044, 0, 0.002], [-0.3, 0.043, 0.046, 0, 0.001], [-0.36, 0.041, 0.044, s * 0.001, 0], [-0.43, 0.031, 0.036, 0, 0], [-0.49, 0.024, 0.031, 0, 0], [-0.53, 0.02, 0.031, 0, 0.001], [-0.545, 0.01, 0.016, 0, 0.001]], [a1, a2, a3, a4] = kurve(T, ab), Q = [[ab, a1, a2, a3, a4], ...T.filter((r) => r[0] < ab - 0.01)];
  b.add('arm' + n, 'haut', 'haut', gewichte(K.stoffrohr(Q, 14, ab > -0.4 ? 12 : 5, () => 0), (x, y, z) => { const k = stufe(-0.49, -0.525, y) * 0.8, g = K.gewArm(s)(x, y, z); return [...g.map((v, i) => (i % 2 ? v * (1 - k) : v)).slice(0, 6), 'palm' + n, k]; }));
  K.hand(b, s, 'haut', 'haut', { handschuh: false });
}
/** Hose mit Bund; tab ersetzt die Beinform ab dem Knie: [[y, rx, rz, cx, cz], …]. */
function hosen(b, K, farbe, ob, unten, { falten = 1, nu = 14, nv = 18 } = {}) {
  b.add('hips', farbe, ob, gewichte(K.stoffrohr([[0.05, 0.156, 0.106, 0, 0.002], [-0.03, 0.164, 0.112, 0, 0.004], [-0.07, 0.15, 0.104, 0, 0.004], [-0.1, 0.09, 0.084, 0, 0.004], [-0.122, 0.04, 0.056, 0, 0.004], [-0.128, 0.002, 0.004, 0, 0.004]], 20, 7, () => 0.002, 8), (x, y) => { const g = stufe(0.04, 0.16, Math.abs(x)) * stufe(0.0, -0.12, y) * 0.5; return ['hips', 1 - g, x < 0 ? 'legL' : 'legR', g]; }));
  for (const [n, s] of SEITEN) b.add('leg' + n, farbe, ob, gewichte(K.stoffrohr([[0.05, 0.068, 0.088, 0, 0.004], [0.0, 0.08, 0.098, 0, 0.003], [-0.04, 0.09, 0.105, 0, 0.002], [-0.07, 0.092, 0.102, 0, 0], [-0.17, 0.084, 0.091, 0, -0.002], [-0.3, 0.073, 0.078, 0, -0.003], ...unten], nu, nv, (y) => falten * (0.002 + 0.006 * G(y, -0.43, 0.08) + 0.005 * G(y, -0.74, 0.05) + 0.004 * G(y, -0.03, 0.06)), 21 + s), K.gewBein(s)));
}
const GERADE = [[-0.41, 0.065, 0.069, 0, -0.002], [-0.55, 0.061, 0.067, 0, 0.006], [-0.7, 0.058, 0.065, 0, 0.004], [-0.8, 0.059, 0.068, 0, -0.002], [-0.838, 0.06, 0.07, 0, -0.004], [-0.84, 0.05, 0.058, 0, -0.004]];
const sohle = (y0, y1, k, zv = 0) => flaeche(14, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.148 - 0.066, [w] = kurve([[0.09, 0.03], [0.05, 0.04], [0, 0.039], [-0.05, 0.043], [-0.12, 0.052], [-0.17, 0.048], [-0.22, 0.02]], z), x = Math.sign(sin(a)) * Math.min(w, Math.abs(sin(a)) * 0.075) * k, r = v < 0.1 || v > 0.9 ? 0 : 1; return [r ? x : x * 0.02, v < 0.5 ? y0 : y1, r ? z : -0.066 + (z + 0.066) * 0.02 + zv, 1]; });
function schuhe(b, K, farbe, ob, { breit = 1, hoch = 1, sohlenfarbe = 'schwarz', absatz = 0.012 } = {}) {
  for (const [n] of SEITEN) { b.add('foot' + n, farbe, ob, K.schuh(breit, hoch)); b.add('foot' + n, sohlenfarbe, 'gummi', sohle(-0.066, -0.08, 1.02 * breit)); if (absatz) b.add('foot' + n, sohlenfarbe, 'gummi', box(0.066 * breit, absatz, 0.06, 0, -0.08 + absatz / 2 + 0.006, 0.046)); }
}
// ---------- Kopf: Haare und Bärte ----------
/** Abstand über dem Haaransatz (negativ = freie Haut), hoch = Stirn höher. */
const ansatz = (x, y, z, hoch = 0, ecken = 0) => y - (0.222 + hoch * stufe(0.0, -0.05, z) + ecken * G(Math.abs(x), 0.042, 0.018) * stufe(-0.02, -0.06, z) - 0.03 * stufe(0.03, 0.07, Math.abs(x)) - stufe(-0.05, 0.02, z) * 0.1);
/** Haarkappe mit weich auslaufender Kante: dick(x, y, z) in Metern, rand = Abstand zum Ansatz. */
function kappe(b, K, farbe, ob, rand, dick, steil = 0.4, saum = 0.02) { const g = K.kopfhaut((x, y, z) => rand(x, y, z) > -saum, (x, y, z) => { const r = rand(x, y, z); return r < 0 ? Math.max(r * steil, -0.004) : Math.min(r * steil, 1) * 1 > dick(x, y, z) ? dick(x, y, z) : r * steil; }), H = g.attributes.hell; for (let i = 0; i < H.count; i++) H.setX(i, 0.8); b.add('head', farbe, ob, g); return g; }
/** Haarsträhne: flacher, spitz zulaufender Strang durch pts, breite Seite quer zur Richtung vom Kopf weg. */
function straehne(pts, br, di, { n = 8, anf = 0.55, spitz = 0.12, voll = 0.35, ton = 1, mitte = [0, 0.18, 0.012] } = {}) {
  const T = pts.map((p, i) => [i, ...p]), P = []; for (let i = 0; i <= n; i++) P.push(kurve(T, i / n * (pts.length - 1)));
  const R = P.map((p, i) => { const A = P[Math.max(0, i - 1)], B = P[Math.min(n, i + 1)], t = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], tl = hyp(...t) || 1, o = [p[0] - mitte[0], (p[1] - mitte[1]) * 0.6, p[2] - mitte[2]]; t.forEach((v, k) => { t[k] = v / tl; }); const q = o[0] * t[0] + o[1] * t[1] + o[2] * t[2]; o.forEach((v, k) => { o[k] = v - q * t[k]; }); const ol = hyp(...o) || 1; o.forEach((v, k) => { o[k] = v / ol; }); return [o, [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]]]; });
  return flaeche(5, n, (u, v) => { const i = Math.round(v * n), a = u * PI * 2 + 0.314, p = P[i], [N, W] = R[i], k = v < voll ? misch(anf, 1, stufe(0, voll, v)) : misch(1, spitz, ((v - voll) / (1 - voll)) ** 1.5), x = cos(a) * br / 2 * k, y = sin(a) * di / 2 * Math.sqrt(k); return [0, 1, 2].map((j) => p[j] + W[j] * x + N[j] * y).concat(ton * (0.78 + 0.32 * Math.max(0, sin(a)) + 0.12 * v)); });
}
/** Strahl von innen auf den (verformten) Kopf: liefert den äußersten Treffer mit Normale. Innerhalb von K.mitGesicht aufrufen. */
function abtaster(K) {
  const g = K.kopfhaut(() => true), P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, L = g.attributes.hell.array;
  return (o, d) => { let best = 0, r = null; for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(det) < 1e-12) continue;
    const s = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < -1e-5 || u > 1.00001) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < -1e-5 || u + v > 1.00001) continue;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (t > best) { best = t; r = [[o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], [0, 1, 2].map((k) => N[a + k] * (1 - u - v) + N[b + k] * u + N[c + k] * v), L[a / 3] * (1 - u - v) + L[b / 3] * u + L[c / 3] * v]; } } return r || [o, d, 1]; };
}
/** Feines Hautfeld im Gesicht für Falten: tiefe(x, y) in Metern (negativ = Furche). */
function furchen(b, abt, x0, x1, y0, y1, nu, nv, tiefe, schatten = 90) {
  b.add('head', 'haut', 'haut', flaeche(nu, nv, (u, v) => { const x = misch(x0, x1, u), y = misch(y0, y1, v), [p, n, h] = abt([x, y, 0], [0, 0, -1]), r = Math.min(stufe(0, 0.16, u), stufe(0, 0.16, 1 - u), stufe(0, 0.16, v), stufe(0, 0.16, 1 - v)), t = tiefe(x, y) * r, d = -0.0008 + 0.0014 * r + t; return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d, h * klemm(1 + t * schatten, 0.55, 1.04)]; }, { offen: true, dreh: y0 > y1 }));
}

/** Augenpartie: Lider, die weich in die Haut übergehen. oben/unten = Öffnung in Metern, neigung = innen tiefer, sack = Tränensack. */
function augen(b, K, abt, form, { oben = 0.0028, unten = 0.0034, neigung = 0, sack = 0 } = {}) {
  const [ax, ay, az, ar] = K.AUGE;
  for (const s of [-1, 1]) { const o = form(s * ax, ay, az); b.add('head', 'haut', 'haut', flaeche(22, 6, (u, v) => {
    const a = u * PI * 2, c = cos(a), q = sin(a), k = v ** 1.25, y0 = q > 0 ? oben * q ** 0.8 + neigung * c * s : -unten * Math.abs(q) ** 0.8, x = misch(0.0122 * c, (c * s < 0 ? 0.0165 : 0.0215) * c, k), y = misch(y0, q > 0 ? 0.0145 * q : 0.0185 * q, k), [p, , h] = abt([o[0] + x, o[1] + y, 0], [0, 0, -1]), R = ar + 0.0021 + 0.0016 * stufe(0, 0.3, v), zz = R * R - x * x - y * y, kz = o[2] - Math.sqrt(Math.max(0, zz)), t = 0.004, w = stufe(0.95, 0.5, v), hh = Math.max(t - Math.abs(p[2] - kz), 0) / t;
    let z = zz > 0 ? Math.min(p[2], misch(p[2], kz, w)) - hh * hh * t * 0.2 * w : p[2]; const f = q > 0 ? G(v, 0.45, 0.14) * 0.0009 : -sack * G(v, 0.5, 0.2) * 0.0016 * -q + sack * G(v, 0.82, 0.1) * 0.0012; z += (v > 0.99 ? 0.0008 : -0.0004) + f;
    return [o[0] + x, o[1] + y, z, v === 0 ? 0.4 : v < 0.2 ? 0.75 : misch(0.92, h, stufe(0.4, 1, v)) * (1 - Math.max(0, f) * 160)];
  }, { dreh: s > 0 ? null : null })); }
}

// ---------- 1. Elwis von der Tanke ----------
const gesElwis = (x, y, z) => { const f = stufe(0.02, -0.03, z), lip = G(x, 0.016, 0.009) * G(y, 0.107, 0.007) * stufe(-0.06, -0.075, z); return [x * (1 + 0.075 * G(y, 0.098, 0.035) * stufe(0.0, 0.03, y)), y + 0.0042 * lip, z - 0.0025 * G(Math.abs(x), 0.04, 0.02) * G(y, 0.115, 0.02) * f - 0.003 * G(x, 0, 0.02) * G(y, 0.062, 0.014) * f - 0.0015 * G(y, 0.098, 0.01) * G(x, 0, 0.018) * f]; };
function elwis(b, K) {
  K.kopf(b, { haare: 0, bart: 0, saat: 4, gesicht: gesElwis, brauen: 0.9 });
  K.mitGesicht(gesElwis, () => {
    kappe(b, K, 'haar', 'satin', (x, y, z) => ansatz(x, y, z), (x, y, z) => 0.007 + 0.004 * stufe(0.03, 0.09, z) + 0.0016 * sin(x * 130 + y * 210 + z * 60), 0.7);
    // Breite Koteletten bis zum Mundwinkel
    const kot = (x, y, z) => { const X = Math.abs(x), m = -0.03 - 0.016 * stufe(0.14, 0.095, y), h = 0.013 + 0.012 * stufe(0.15, 0.1, y); return Math.min(h - Math.abs(z - m), y - 0.09 + 0.45 * (z + 0.03) , 0.2 - y, X - 0.03); };
    const g = kappe(b, K, 'haar', 'haar', kot, () => 0.0055, 0.9, 0.009); b.add('head', 'haar', 'haar', fell(g, { n: 110, lang: 0.008, dick: 0.0014, neig: [0, -1.4, 0.2], streu: 0.2, saat: 5, filter: (x, y, z) => kot(x, y, z) > 0.001 }));
  });
  // Die Tolle: hohe, nach vorn gerollte Haarwelle, darüber gekämmte Stränge
  const PR = [[0, 0.214, -0.08], [0.1, 0.232, -0.106], [0.24, 0.264, -0.124], [0.4, 0.302, -0.114], [0.55, 0.326, -0.072], [0.7, 0.322, -0.015], [0.86, 0.3, 0.05], [1, 0.27, 0.1]];
  const tolle = (w, v, d = 0) => { const [y, z] = kurve(PR, v), A = Math.abs(w), f = 1 - A ** 3, zs = misch(-0.048, 0.088, v), ys = misch(0.205, 0.224, v), k = 1 + d / 0.1; return [(0.0765 + 0.014 * sin(Math.min(1, v * 1.2) * PI)) * Math.sin(w * 1.45) / Math.sin(1.45) * k + 0.008 * f * sin(v * PI), ys + (y - ys) * f * k + 0.012 * w * f * sin(v * PI), zs + (z - zs) * f * k]; };
  b.add('head', 'haar', 'satin', flaeche(30, 11, (u, v) => { const w = (u - 0.5) * 2, r = sin(w * 24 + sin(v * 5) * 2.2), p = tolle(w, v, 0.0022 * r); return [...p, 0.86 + 0.24 * r]; }, { offen: true, dreh: false }));
  const Z = wuerfel(4); for (let i = 0; i < 9; i++) { const w = -0.8 + i * 0.2, q = (v, dw = 0) => tolle(klemm(w + dw, -0.95, 0.95), v, 0.0015); b.add('head', 'haar', 'satin', straehne([q(0.02), q(0.2, 0.02), q(0.42, 0.05), q(0.65, 0.09 * Z()), q(0.9, 0.05)], 0.027, 0.0075, { n: 8, anf: 0.5, spitz: 0.3, ton: 1.0 + 0.25 * Z() })); }
  for (const [x, l, k] of [[-0.012, 0.042, 1], [0.004, 0.03, 0.8]]) b.add('head', 'haar', 'satin', straehne([[x + 0.012, 0.25, -0.112], [x + 0.002, 0.232, -0.111], [x - 0.012 * k, 0.232 - l * 0.55, -0.104], [x - 0.009 * k, 0.232 - l, -0.1], [x + 0.003, 0.229 - l, -0.103]], 0.0095, 0.0045, { n: 8, spitz: 0.1 })); // Stirnlocke
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 0.231 - i * 0.021; b.add('head', 'haar', 'satin', straehne([[s * 0.074, y + 0.004, -0.03 + i * 0.012], [s * (0.0835 - i * 0.0005), y, 0.02 + i * 0.006], [s * (0.073 - i * 0.002), y - 0.01, 0.073 - i * 0.002], [s * 0.038, y - 0.02, 0.111 - i * 0.005], [s * 0.004, y - 0.026, 0.12 - i * 0.006]], 0.027, 0.0075, { n: 6, spitz: 0.3 })); }
  // Goldrandbrille mit getönten Gläsern
  for (const s of [-1, 1]) {
    const L = (a, r) => { const c = cos(a), q = sin(a), x = 0.0335 + r * (0.0285 * Math.sign(c) * Math.abs(c) ** 0.82 + 0.002 * q), y = 0.163 + r * 0.0235 * Math.sign(q) * Math.abs(q) ** 0.85 - r * 0.002 * c; return [s * x, y, -0.1085 + 5.2 * x * x + 0.0035 * r * r - (y - 0.163) * 0.1]; };
    b.add('head', 'glas', 'lack', flaeche(18, 3, (u, v) => { const p = L(u * PI * 2, 1 - v); return [...p, 0.75 + 11 * (0.187 - p[1])]; }, { dreh: s < 0 }));
    const R = []; for (let i = 0; i <= 22; i++) R.push(L(i / 22 * PI * 2, 1.03)); b.add('head', 'gold', 'messing', rohr(R, 0.0023, 20, 3));
    b.add('head', 'gold', 'messing', K.schlaufe([[s * 0.0625, 0.17, -0.0865], [s * 0.0735, 0.17, -0.066], [s * 0.0795, 0.169, -0.025], [s * 0.081, 0.167, 0.016]], 0.013, 0.0025, 8, [1, 0, 0]));
    for (let i = 0; i < 3; i++) b.add('head', 'dunkel', 'gummi', xf(cyl(0.0032, 0.0032, 0.0012, 8), s * (0.0787 + i * 0.0009), 0.1698, -0.05 + i * 0.013, 0, s * -0.12, PI / 2));
  }
  b.add('head', 'gold', 'messing', rohr([[-0.0075, 0.171, -0.1085], [0, 0.174, -0.1115], [0.0075, 0.171, -0.1085]], 0.002, 6, 5), rohr([[-0.012, 0.18, -0.107], [0, 0.1815, -0.1105], [0.012, 0.18, -0.107]], 0.0016, 6, 5));
  // Bühnenanzug: Haut im Ausschnitt, weiße Hülle, Schlaghose
  const vaus = (y) => winkel(0.062 * stufe(0.27, 0.45, y) + 0.004 * stufe(0.26, 0.28, y), y);
  b.add('torso', 'haut', 'haut', feld(K, 0.472, 0.24, (y) => misch(0.03, 0.078, stufe(0.24, 0.44, y)), -0.004, { nv: 10 }));
  halsfuellung(b, 'haut', 'haut'); huelle(b, K, 'weiss', 'satin', { nu: 28, nv: 13, y1: -0.12, oeff: (y) => (y > 0.262 ? vaus(y) : 0), d: 0.004, falten: 0.0035 });
  hosen(b, K, 'weiss', 'satin', [[-0.41, 0.064, 0.068, 0, -0.002], [-0.5, 0.066, 0.07, 0, 0.003], [-0.62, 0.082, 0.09, 0, 0.002], [-0.76, 0.108, 0.124, 0, -0.012], [-0.862, 0.128, 0.15, 0, -0.024], [-0.866, 0.115, 0.136, 0, -0.024]], { nu: 14, nv: 16 });
  schuhe(b, K, 'weiss', 'lack', { absatz: 0.02 });
  const gold = (...g) => b.add('torso', 'gold', 'messing', ...g), stein = (p, n, f = 'strass', r = 0.0042) => b.add('torso', f, 'chrom', gewichte(setze(okta(r, 0, 0, 0, 0, 0, 0, 1, 1, 0.7), p, [0, 1, 0], n), K.gewTorso));
  for (const s of [-1, 1]) {
    // Goldborte am Ausschnitt mit Strass
    gold(gewichte(rohr([0.468, 0.42, 0.36, 0.31, 0.27].map((y) => rumpf(s * (vaus(y) + 0.02), y, 0.007)), 0.004, 9, 4), K.gewTorso), gewichte(rohr([0.464, 0.41, 0.35, 0.3, 0.25].map((y) => rumpf(s * (vaus(y) + 0.15), y, 0.007)), 0.0024, 9, 3), K.gewTorso));
    for (let i = 0; i < 9; i++) { const y = 0.44 - i * 0.021, a = s * (vaus(y) + 0.085); stein(rumpf(a, y, 0.007), normR(a), i % 2 ? 'rubin' : 'strass'); }
    // Donut-Stickerei auf der Brust mit Streuseln
    const cx = s * 0.103, cy = 0.315, D = (w, r) => vorn(cx + cos(w) * r, cy + sin(w) * r, 0.006); const Q = []; for (let i = 0; i <= 16; i++) Q.push(D(i / 16 * PI * 2, 0.027)); const Q2 = []; for (let i = 0; i <= 16; i++) Q2.push(D(i / 16 * PI * 2, 0.043)); gold(gewichte(rohr(Q2, 0.0024, 18, 3), K.gewTorso));
    b.add('torso', 'rosa', 'satin', gewichte(rohr(Q, 0.0095, 16, 5), K.gewTorso)); for (let i = 0; i < 7; i++) { const w = i * 0.9, a = Math.asin((cx + cos(w) * 0.027) / 0.18); stein(vorn(cx + cos(w) * 0.027, cy + sin(w) * 0.027, 0.0155), normR(a), i % 3 ? 'strass' : 'saphir', 0.0035); } for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; stein(D(w, 0.052), normR(Math.asin((cx + cos(w) * 0.052) / 0.18)), i % 2 ? 'rubin' : 'strass'); }
    // Ranken zum Gürtel
    gold(naht(K, [[s * 0.1, 0.265], [s * 0.07, 0.22], [s * 0.115, 0.17], [s * 0.075, 0.12], [s * 0.1, 0.07]], 0.0026, 0.006, 12, 3), naht(K, [[s * 0.1, 0.265], [s * 0.125, 0.22], [s * 0.08, 0.17], [s * 0.118, 0.12], [s * 0.1, 0.07]], 0.0026, 0.006, 12, 3)); for (let i = 0; i < 4; i++) stein(vorn(s * 0.098, 0.245 - i * 0.05, 0.007), normR(s * 0.55), i % 2 ? 'saphir' : 'rubin', 0.006);
  }
  // Hoher Stehkragen
  b.add('torso', 'weiss', 'satin', gewichte(doppelt(flaeche(26, 5, (u, v) => { const a = 0.62 + u * (PI * 2 - 1.24), r = misch(0.079, 0.121, v ** 1.2), vo = Math.max(0, cos(a)); return [sin(a) * r * 1.08, 0.452 + v * (0.106 + 0.012 * vo) - 0.012 * vo, 0.016 - cos(a) * r * misch(1, 0.88, v), 0.94]; }, { offen: true, dreh: false })), amHals)); { const Q = []; for (let i = 0; i <= 26; i++) { const a = 0.62 + i / 26 * (PI * 2 - 1.24), vo = Math.max(0, cos(a)); Q.push([sin(a) * 0.121 * 1.08, 0.558 + 0.0 * vo, 0.016 - cos(a) * 0.121 * 0.88]); } gold(gewichte(rohr(Q, 0.0032, 22, 3), amHals)); }
  // Schal
  b.add('torso', 'schal', 'satin', flaeche(18, 5, (u, v) => { const a = u * PI * 2, w = v * PI * 2, f = 1 + 0.16 * rausch(cos(a) * 3, sin(a) * 3, v * 6), r = 0.071 + cos(w) * 0.011 * f; return [sin(a) * r, 0.483 - 0.022 * cos(a) + sin(w) * 0.016 * f, 0.012 - cos(a) * r, 0.75 + 0.3 * f * (0.5 + 0.5 * cos(w))]; }));
  for (const s of [-1, 1]) { const e = bandende([[s * 0.035, 0.462, -0.066], [s * 0.052, 0.42, -0.106], [s * 0.056, 0.34, -0.131], [s * 0.052, 0.25, -0.137], [s * 0.056, 0.19, -0.131]], 0.044, 10, 0.25, s); b.add('torso', 'schal', 'satin', e); for (let i = 0; i < 7; i++) b.add('torso', 'gold', 'satin', cone(0.003, 0.026, 3, s * 0.056 + (i - 3) * 0.0056, 0.178, -0.131, PI)); }
  // Kurzer Umhang, außen weiß, innen rot, mit Zapfsäule
  const U = { weit: 1.42, oben: 0.442, falten: 6, nv: 6 }; umhang(b, 'weiss', 'satin', { ...U, lang: 0.47, nu: 22 });
  const UR = (a, y) => { const v = (0.442 - y) / 0.47, r = misch(0.195, 0.29, v), q = misch(0.125, 0.235, stufe(0, 0.8, v)); return [sin(a) * (r + 0.02), y, 0.012 + cos(a) * (q + 0.02)]; }, auf = (x, y) => UR(Math.asin(x / 0.25), y), linie = (pts, r = 0.004, f = 'gold') => b.add('torso', f, f === 'gold' ? 'messing' : 'satin', rohr(pts.map(([x, y]) => auf(x, y)), r, pts.length < 4 ? 3 : pts.length * 2, 4));
  const tafel = (f, x, y0, y1, n, t) => b.add('torso', f, 'satin', flaeche(n, 4, (u, v) => { const p = auf((u - 0.5) * 2 * x, misch(y1, y0, v)); return [p[0], p[1], p[2] + t]; }, { offen: true, dreh: false }));
  tafel('schal', 0.05, 0.13, 0.334, 6, -0.001); tafel('weiss', 0.034, 0.262, 0.312, 4, 0.0012);
  linie([[-0.05, 0.13], [-0.05, 0.2], [-0.05, 0.29], [-0.045, 0.33], [0, 0.342], [0.045, 0.33], [0.05, 0.29], [0.05, 0.2], [0.05, 0.13]], 0.006); linie([[-0.068, 0.128], [0, 0.126], [0.068, 0.128]], 0.006); linie([[-0.034, 0.262], [-0.034, 0.312], [0.034, 0.312], [0.034, 0.262], [-0.034, 0.262]], 0.0035); linie([[0.05, 0.19], [0.078, 0.18], [0.088, 0.22], [0.084, 0.28], [0.09, 0.32], [0.07, 0.335]], 0.0045, 'rubin');
  for (let i = 0; i < 11; i++) { const w = -0.35 + i * 0.384, p = (r) => [cos(w) * r * 1.15, 0.235 + sin(w) * r]; if (sin(w) > -0.5) { linie([p(0.135), p(0.15), p(0.165)], 0.0032); stein(auf(...p(0.178)), [0, 0, 1], i % 2 ? 'rubin' : 'strass', 0.006); } }
  for (let i = 0; i < 5; i++) stein(auf(-0.022 + (i % 3) * 0.022, 0.302 - Math.floor(i / 3) * 0.024), [0, 0, 1], i % 2 ? 'saphir' : 'strass', 0.006);
  { const Q = []; for (let i = 0; i <= 24; i++) { const a = (i / 24 - 0.5) * 2 * 1.42 * 0.88; Q.push([sin(a) * 0.296, -0.026, 0.012 + cos(a) * 0.243]); } b.add('torso', 'gold', 'satin', K.schlaufe(Q, 0.022, 0.005, 26, [0, 1, 0])); }
  // Prunkgürtel mit Donut-Schließe und Ketten
  const GU = (a, y, d) => [sin(a) * (0.17 + d), y, 0.003 - cos(a) * (0.12 + d)], gu = (teil, f, o, ...g) => b.add('hips', f, o, ...g);
  gu('', 'gold', 'messing', flaeche(28, 5, (u, v) => { const a = u * PI * 2, h = 0.036 + 0.012 * Math.max(0, cos(a)) ** 6, d = v === 0 || v === 1 ? -0.012 : v < 0.3 || v > 0.7 ? 0.012 : 0.007; return [...GU(a, 0.052 - 0.0 + (0.5 - v) * 2 * h, d + 0.006), d > 0.01 ? 1.05 : 0.8]; }));
  gu('', 'gold', 'messing', xf(dreh([[0, 0], [0.05, 0], [0.054, 0.005], [0.05, 0.011], [0.036, 0.007], [0, 0.007]], 20), 0, 0.052, -0.137, -PI / 2, 0, 0, 1.25, 1, 1)); gu('', 'rosa', 'lack', ring(0.024, 0.0095, 0, 0.052, -0.147, 0, 0, 0, 1.2, 1, 0.7, 16, 6));
  const st = (p, n, f, r) => gu('', f, 'chrom', setze(okta(r, 0, 0, 0, 0, 0, 0, 1, 1, 0.7), p, [0, 1, 0], n)); for (let i = 0; i < 12; i++) { const w = i / 12 * PI * 2; st([cos(w) * 0.055, 0.052 + sin(w) * 0.044, -0.149], [0, 0, -1], i % 2 ? 'rubin' : 'strass', 0.0055); if (i < 8) st([cos(w * 1.5) * 0.029, 0.052 + sin(w * 1.5) * 0.024, -0.155], [0, 0, -1], i % 2 ? 'saphir' : 'strass', 0.0035); }
  for (let i = 0; i < 16; i++) { const a = 0.55 + i * (PI * 2 - 1.1) / 15; st(GU(a, 0.052, 0.016), normR(a), i % 2 ? 'rubin' : 'strass', 0.011); }
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const Q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; Q.push(GU(s * misch(0.42, 1.35, t), 0.018 - (0.045 + k * 0.03) * sin(t * PI), 0.024)); } gu('', 'gold', 'messing', rohr(Q, 0.003, 10, 3)); }
  for (const [n, s] of SEITEN) {
    aermel(b, K, s, 'weiss', 'satin', { ende: -0.475, weit: 0.002 }); handHaut(b, K, s);
    // ausgestellte Manschette mit Borte, Ringe
    b.add('foreArm' + n, 'weiss', 'satin', flaeche(18, 4, (u, v) => { const a = u * PI * 2, r = [0.043, 0.05, 0.058, 0.057, 0.038][Math.round(v * 4)]; return [cos(a) * r * 0.95, misch(-0.12, -0.206, Math.min(1, v * 1.33)), sin(a) * r, 1]; })); b.add('foreArm' + n, 'gold', 'messing', ring(0.0565, 0.0028, 0, -0.2, 0, PI / 2, 0, 0, 0.95, 1, 1.6, 14, 3), ring(0.05, 0.002, 0, -0.163, 0, PI / 2, 0, 0, 0.95, 1, 1.4, 12, 3));
    b.add('palm' + n, 'gold', 'messing', ring(0.0118, 0.003, s * -0.004, -0.096, 0.0105, PI / 2, 0, 0.5 * s, 1, 1, 1.4, 9, 3));
    // Seitennaht der Hose: Rauten und Steine, roter Keil im Schlag
    const B = (y, z = 0, d = 0.006) => { const [rx, rz, , cz] = kurve([[0.0, 0.08, 0.098, 0, 0.003], [-0.07, 0.092, 0.102, 0, 0], [-0.17, 0.084, 0.091, 0, -0.002], [-0.3, 0.073, 0.078, 0, -0.003], [-0.41, 0.064, 0.068, 0, -0.002], [-0.5, 0.066, 0.07, 0, 0.003], [-0.62, 0.082, 0.09, 0, 0.002], [-0.76, 0.108, 0.124, 0, -0.012], [-0.862, 0.128, 0.15, 0, -0.024]], y), a = z / rz; return [s * cos(a) * (rx + d), y, cz + sin(a) * (rz + d)]; }, bein = K.gewBein(s);
    b.add('leg' + n, 'rubin', 'satin', gewichte(flaeche(6, 8, (u, v) => { const y = misch(-0.55, -0.855, v); return [...B(y, (u - 0.5) * 2 * (0.004 + 0.06 * v), 0.0075), 0.9 + 0.12 * sin(u * 12)]; }, { offen: true, dreh: s < 0 }), bein));
    for (const q of [-1, 1]) b.add('leg' + n, 'gold', 'messing', gewichte(rohr([-0.55, -0.65, -0.75, -0.85].map((y) => B(y, q * (0.005 + 0.06 * (-y - 0.55) / 0.305), 0.007)), 0.003, 6, 3), bein), gewichte(rohr(Array.from({ length: 13 }, (_, i) => B(-0.02 - i * 0.044, q * (i % 2 ? 0.016 : 0.003), 0.006)), 0.0024, 24, 3), bein));
    for (let i = 0; i < 6; i++) b.add('leg' + n, i % 2 ? 'rubin' : 'strass', 'chrom', gewichte(setze(okta(0.0075, 0, 0, 0, 0, 0, 0, 1, 1, 0.7), B(-0.064 - i * 0.088), [0, 1, 0], [s, 0, 0]), bein));
  }
}

// ---------- 2. Herr Docht ----------
const gesDocht = (x, y, z) => { const f = stufe(0.0, -0.04, z), X = Math.abs(x), k = 1 - 0.055 * G(y, 0.1, 0.04); return [x * k * (1 - 0.13 * G(x, 0, 0.016) * G(y, 0.133, 0.016) * f) - Math.sign(x) * 0.0055 * G(X, 0.05, 0.014) * G(y, 0.112, 0.018) * f + Math.sign(x) * 0.002 * G(y, 0.146, 0.012) * G(X, 0.05, 0.015) * f, y - 0.0085 * stufe(0.115, 0.06, y) * stufe(0.0, 0.05, y), z - 0.0025 * G(x, 0, 0.012) * G(y, 0.145, 0.015) * f]; };
function docht(b, K) {
  K.kopf(b, { haare: 0, bart: 0, saat: 6, gesicht: gesDocht, brauen: 1.35 });
  K.mitGesicht(gesDocht, () => {
    // Lückiger Vollbart: Schnurrbart, Kinnbart, dünne Wangen
    const wange = (x, y, z) => { const X = Math.abs(x), oben = 0.082 + 0.058 * stufe(0.03, 0.066, X), mund = hyp(x / 0.029, (y - 0.101) / 0.0125) - 1; return Math.min(oben - y, z < -0.055 ? mund * 0.012 : 1, 0.012 - z, (y - 0.028) * 0.6); };
    const schnurr = (x, y, z) => { const X = Math.abs(x), m = 0.1165 - X * X * 14 - 0.1 * Math.max(0, X - 0.02); return z > -0.06 ? -1 : Math.min(0.0048 - Math.abs(y - m), 0.036 - X); };
    const kinn = (x, y, z) => (z > -0.045 ? -1 : Math.min(0.026 + 0.2 * (0.09 - y) - Math.abs(x), 0.0895 - y - (Math.abs(x) < 0.007 ? 0 : 0.003), y - 0.034));
    const lueckig = (x, y, z) => Math.min(wange(x, y, z), 0.02) - 0.006 - 0.012 * rausch(x * 75, y * 60, z * 75) + 0.012 * stufe(0.075, 0.045, y);
    const gw = kappe(b, K, 'bart', 'haar', lueckig, () => 0.0016, 0.25), g1 = kappe(b, K, 'bart', 'haar', kinn, () => 0.0045, 0.4, 0.012), g2 = kappe(b, K, 'bart', 'haar', schnurr, () => 0.0034, 0.9, 0.006), haut = K.kopfhaut((x, y, z) => wange(x, y, z) > 0.002);
    b.add('head', 'bart', 'haar', fell(g1, { n: 230, lang: 0.0115, dick: 0.0014, neig: [0, -1.7, 0], streu: 0.3, saat: 2, filter: (x, y, z) => kinn(x, y + 0.006, z) > 0 }), fell(g2, { n: 130, lang: 0.0075, dick: 0.0011, neig: (x) => [x * 22, -1.6, 0.3], streu: 0.2, saat: 3, filter: (x, y, z) => schnurr(x, y, z) > -0.001 }), fell(haut, { n: 230, lang: 0.0065, dick: 0.0008, neig: [0, -1.8, 0.5], streu: 0.3, saat: 4, filter: (x, y, z) => lueckig(x, y, z) > -0.009 }));
    const abt = abtaster(K); augen(b, K, abt, gesDocht, { oben: 0.0016, unten: 0.003, neigung: -0.0006, sack: 1 });
    furchen(b, abt, -0.034, 0.034, 0.222, 0.197, 10, 10, (x, y) => -0.0014 * (G(y, 0.213 + x * x * 2, 0.0016) + G(y, 0.2045 + x * x * 2, 0.0016)), 120);
  });
  // Haare: Mantel aus strähnigem Haar mit Mittelscheitel bis auf die Schultern
  const H = (w, v) => { // w −1 … 1 (rechts vorn, hinten, links vorn), v Scheitel → Spitzen
    const t = Math.min(v / 0.45, 1) * 1.72, kante = 0.86 * stufe(0.95, 1.6, t) + 0.03, a = Math.sign(w) * (kante + (PI - kante) * (1 - Math.abs(w))), h = Math.max(0, (v - 0.45) / 0.55), st_ = Math.sin(Math.min(t, PI / 2)), vor = Math.max(0, cos(a));
    const s1 = 1 + (0.02 * sin(a * 17 + v * 3) + 0.012 * sin(a * 29 + 1 + v * 5)) * stufe(0.1, 0.4, v) + 0.03 * h * sin(a * 11), rx = misch(0.0885, 0.1 + 0.008 * sin(a * 3), h) + 0.005 * sin(h * PI), rz = misch(0.1155, 0.108, h) * (cos(a) > 0 ? misch(1, 0.72, h) : 1), y = 0.197 + cos(Math.min(t, PI / 2)) * 0.1015 - Math.max(0, t - PI / 2) * 0.09 - h * (0.205 + 0.022 * sin(a * 9) + 0.03 * rausch(a * 5, 3) - 0.02 * vor), sch = 0.007 * G(sin(a) * st_, 0, 0.06) * stufe(1.5, 0.5, t) * (cos(a) > -0.4 ? 1 : 0.3);
    const wl = 0.0055 * h * sin(h * 9 + a * 2) + 0.004 * h * sin(h * 15 + a * 5); return [sin(a) * st_ * rx * s1 + cos(a) * wl + sin(a) * wl, y - sch, 0.012 - cos(a) * st_ * rz * s1 + sin(a) * wl, klemm(0.84 + (s1 - 1) * 9 - sch * 40, 0.4, 1.25)]; };
  const mantelH = (nu, nv, k, dr) => gewichte(flaeche(nu, nv, (u, v) => { const w = u < 0.5 ? 1 - u * 2 : -(u - 0.5) * 2, p = H(w === 0 ? 0.0001 : w, v); return [p[0] * k, p[1], 0.012 + (p[2] - 0.012) * k, p[3] * (k < 1 ? 0.4 : 1)]; }, { offen: true, dreh: dr }), amHals);
  b.add('head', 'haar', 'haar', mantelH(56, 15, 1, true), mantelH(20, 7, 0.95, false));
  const Z = wuerfel(9); for (let i = 0; i < 24; i++) { const w = (i % 2 ? 1 : -1) * (0.995 - (i >> 1) / 12 * 0.93), q = (v, k = 1.03, dx = 0) => { const p = H(w, v); return [p[0] * k + dx, p[1], 0.012 + (p[2] - 0.012) * k]; }, e = q(1, 1.06), l = 0.004 + 0.034 * Z() ** 2, v0 = 0.12 + 0.1 * Z(), f = i < 4; b.add('head', 'haar', 'haar', gewichte(straehne([q(v0, 1.0), q(0.36, 1.025), q(0.55, 1.03, (Z() - 0.5) * 0.006), q(0.78, 1.045, (Z() - 0.5) * 0.01), e, [e[0] * (0.95 + 0.1 * Z()), e[1] - l, e[2] + (Z() - 0.5) * 0.012]], f ? 0.012 : 0.012 + 0.014 * Z(), 0.006, { n: 9, anf: 0.3, voll: 0.3, ton: 0.95 + 0.35 * Z(), mitte: [0, 0.1, 0.012] }), amHals)); }
  // zwei lose Strähnen vor dem Gesicht
  for (const [s, l] of [[1, 0.115], [-1, 0.085]]) b.add('head', 'haar', 'haar', straehne([[s * 0.004, 0.282, -0.06], [s * 0.02, 0.256, -0.08], [s * 0.041, 0.21, -0.0815], [s * 0.0565, 0.16, -0.0705], [s * 0.0545, 0.205 - l, -0.0705]], 0.007, 0.0035, { n: 10, spitz: 0.1 }));
  // Anzug
  const hw = (y) => (y > 0.17 ? 0.072 * stufe(0.12, 0.5, y) * 1.25 + 0.002 : 0.004 + (0.17 - y) * 0.045), oeff = (y) => winkel(hw(y), y), wo = (y) => (y > 0.3 ? winkel(0.05 * stufe(0.3, 0.44, y), y) : y < -0.045 ? winkel((-0.045 - y) * 0.35, y) : 0);
  b.add('torso', 'hemd', 'stoff', feld(K, 0.474, 0.24, () => 0.09, -0.002, { nu: 10, nv: 9, kn: 0.001 })); hemdkragen(b, 'hemd', 'stoff'); halsfuellung(b, 'hemd', 'stoff');
  huelle(b, K, 'weste', 'stoff', { y0: 0.46, y1: -0.09, oeff: wo, bis: 1.15, d: 0.002, nu: 20, nv: 14, falten: 0.0015 }); for (let i = 0; i < 4; i++) b.add('torso', 'knopf', 'lack', knopf(K, 0.004, 0.26 - i * 0.055, 0.004));
  huelle(b, K, 'jacke', 'stoff', { y1: -0.2, oeff, d: 0.011, nv: 20, falten: 0.0032 }); for (const s of [-1, 1]) revers(b, K, s, 'reversfarbe', 'satin', { unten: 0.175, breit: 0.068, oeff }); kragen(b, 'reversfarbe', 'satin', { a0: 0.72, r: 0.076, hoch: 0.5 });
  b.add('torso', 'knopf', 'lack', knopf(K, 0.008, 0.155, 0.013, 0.008), knopf(K, 0.012, 0.075, 0.013, 0.008));
  b.add('torso', 'krawatte', 'satin', xf(dreh([[0.004, -0.017], [0.0105, -0.013], [0.0165, 0.01], [0.0145, 0.016], [0.004, 0.018]], 10), 0, 0.468, -0.07, -0.25, 0, 0, 1, 1, 0.62), feld(K, 0.452, 0.28, (y) => misch(0.024, 0.012, stufe(0.28, 0.45, y)), 0.006, { nu: 6, nv: 7, wolb: 0.004 }));
  hosen(b, K, 'hose', 'stoff', GERADE, { falten: 0.7 }); schuhe(b, K, 'schuh', 'lack', { breit: 0.94, hoch: 0.92 });
  for (const [n] of SEITEN) b.add('foot' + n, 'schwarz', 'gummi', ...[0, 1, 2].map((i) => rohr([[-0.017, -0.018 - i * 0.01, -0.052 - i * 0.017], [0, -0.0095 - i * 0.0105, -0.058 - i * 0.017], [0.017, -0.018 - i * 0.01, -0.052 - i * 0.017]], 0.0018, 4, 4)));
  for (const s of [-1, 1]) { b.add('torso', 'jacke', 'stoff', feld(K, 0.02, -0.03, () => 0.045, 0.0155, { nu: 6, nv: 3, mitte: () => s * 0.105 })); aermel(b, K, s, 'jacke', 'stoff', { ende: -0.47, weit: 0.003, falten: 0.75, schulter: 0.003 }); handHaut(b, K, s); const n = s < 0 ? 'L' : 'R'; b.add('foreArm' + n, 'hemd', 'stoff', flaeche(16, 3, (u, v) => { const a = u * PI * 2, r = v < 0.9 ? 0.0365 : 0.028; return [cos(a) * r * 0.95, misch(-0.175, -0.207, Math.min(1, v * 1.5)), sin(a) * r, 1.05]; })); b.add('foreArm' + n, 'knopf', 'lack', ...[0, 1, 2].map((i) => sph(0.0038, s * 0.026, -0.18 + i * 0.014, 0.0335, 1, 1, 0.6, 7, 4))); }
  // Kerzen-Anstecknadel am Revers
  { const [x, y, z] = vorn(-0.088, 0.352, 0.021), P = (dx, dy, dz = 0) => [x + dx, y + dy, z - dz]; b.add('torso', 'gold', 'messing', xf(cyl(0.013, 0.014, 0.004, 16), ...P(0, -0.012), PI / 2, 0, 0, 1.1, 1, 0.5), cyl(0.0105, 0.0105, 0.004, 12, ...P(0, -0.012, 0.004))); b.add('torso', 'wachs', 'lack', cyl(0.0052, 0.0055, 0.028, 10, ...P(0, 0.004, 0.003)), sph(0.0028, ...P(0.0045, 0.01, 0.004), 0.8, 1.8, 0.8, 6, 4)); b.add('torso', 'schwarz', 'gummi', cyl(0.0009, 0.0009, 0.006, 5, ...P(0, 0.02, 0.003))); b.add('torso', 'flamme', 'glimmen', xf(dreh([[0, 0], [0.0045, 0.005], [0.0038, 0.01], [0, 0.019]], 10), ...P(0, 0.02, 0.003))); }
  // Hundeleine, aufgewickelt am Gürtel, mit Knochenmarke und Karabiner
   
  for (let i = 0; i < 3; i++) b.add('hips', 'leine', 'leder', xf(ring(0.05 + i * 0.005, 0.0055, 0, 0, 0, 0, 0, 0, 0.72, 1.28 + i * 0.07, 1.6, 18, 4), 0.2085 + i * 0.0022, -0.062 - i * 0.004, -0.045 + i * 0.006, 0.06 * i, PI / 2 + 0.25, 0));
  b.add('hips', 'leine', 'leder', kissen(0.03, 0.035, 0.03, 0.21, 0.0, -0.045, 0, 0.25, 0, { e: 0.5, nu: 10, nv: 5 })); b.add('hips', 'gold', 'messing', ring(0.011, 0.0025, 0.222, -0.14, -0.045, 0, PI / 2, 0, 1, 1.4, 1, 14, 5), ring(0.006, 0.0016, 0.222, -0.16, -0.045, 0, 0, 0, 1, 1, 1, 10, 4), xf(cyl(0.008, 0.008, 0.028, 8), 0.223, -0.178, -0.045, PI / 2, 0, 0, 0.4, 1, 1), ...[-1, 1].flatMap((q) => [-1, 1].map((r) => sph(0.0095, 0.223, -0.178 + r * 0.0065, -0.045 + q * 0.016, 0.38, 1, 1, 8, 5))));
}

// ---------- 3. Elan Rakete ----------
const gesElan = (x, y, z) => { const f = stufe(0.0, -0.045, z), X = Math.abs(x), m = f * G(X, 0, 0.034) * G(y, 0.102, 0.012), schief = f * stufe(-0.06, -0.075, z) * G(y, 0.103, 0.009); return [x * (1 + 0.085 * G(y, 0.105, 0.045) * stufe(0.01, 0.045, y) + 0.02 * G(y, 0.16, 0.04) + 0.035 * G(y, 0.25, 0.04)) + Math.sign(x) * (0.0052 * G(y, 0.117, 0.016) * G(X, 0.056, 0.016) - 0.0025 * G(y, 0.145, 0.012) * G(X, 0.064, 0.014)), y - (y - 0.1018) * 0.3 * m + 0.0058 * G(x, 0.024, 0.0105) * schief + 0.0015 * G(x, -0.022, 0.01) * schief + 0.004 * stufe(0.2, 0.26, y), z - 0.0015 * G(X, 0.04, 0.018) * G(y, 0.112, 0.025) * f - 0.002 * G(x, 0, 0.012) * G(y, 0.13, 0.01) * f + 0.0018 * m - 0.003 * G(y, 0.215, 0.025) * f]; };
function elan(b, K) {
  K.kopf(b, { haare: 0, bart: 0, saat: 8, gesicht: gesElan, brauen: 1.15 });
  K.mitGesicht(gesElan, () => {
    const rand = (x, y, z) => ansatz(x, y, z, 0.02, 0.012), dickE = (x, y, z) => 0.005 + 0.019 * stufe(0.225, 0.275, y) * stufe(0.11, 0.0, z) + 0.006 * stufe(0.05, 0.1, z);
    const g = kappe(b, K, 'haar', 'haar', rand, (x, y, z) => dickE(x, y, z) + 0.0022 * sin(x * 210 + 1.4 * sin(z * 30)) * stufe(0.22, 0.25, y), 0.32, 0.03);
    b.add('head', 'haar', 'haar', fell(g, { n: 330, lang: 0.014, dick: 0.0022, neig: (x, y, z) => (y > 0.235 && z < 0.06 ? [x * 4, -0.2, 2.6] : [0, -2.6, 0.3]), streu: 0.12, saat: 3, filter: (x, y, z) => rand(x, y, z) > 0.01, wurzel: 0.7, spitze: 1.15 }));
    const abt = abtaster(K), Z = wuerfel(6); for (let i = 0; i < 19; i++) { const t = (i / 18 - 0.5) * 2, x = t * 0.056, y0 = 0.243 - 0.03 * t ** 4 + 0.008 * G(Math.abs(t), 0.7, 0.25), P = (el, k, d) => { const dir = [sin(k) * cos(el), sin(el), -cos(k) * cos(el)], [p, n] = abt([0, 0.185, 0.008], dir); return p.map((v, j) => v + n[j] * d); }, k = t * 0.78, ziel = (tx, ty, tz) => { const d = [tx, ty - 0.185, tz - 0.008], l = hyp(...d), [p, n] = abt([0, 0.185, 0.008], d.map((v) => v / l)), m = dickE(...p) + 0.0015; return p.map((v, j) => v + n[j] * m); }, q = P(0.62 - 0.1 * t * t, k, -0.001); b.add('head', 'haar', 'haar', straehne([q, P(0.85, k * 1.02, 0.019 + 0.004 * Z()), P(1.2, k * 1.15, 0.027), ziel(x * 1.35, 0.31, 0.02), ziel(x * 1.35, 0.28, 0.07), ziel(x * 1.2, 0.24, 0.1)], 0.0145, 0.008, { n: 11, anf: 0.55, spitz: 0.35, voll: 0.25, ton: 0.92 + 0.3 * Z() })); }
    furchen(b, abt, -0.04, 0.04, 0.226, 0.2, 10, 9, (x, y) => -0.0008 * (G(y, 0.2185, 0.0016) + G(y, 0.209, 0.0016)), 90);
    augen(b, K, abt, gesElan, { oben: 0.0025, unten: 0.0029 }); 
  });
  // T-Shirt mit Cartoon-Rakete, Sakko
  const hw = (y) => (y > 0.12 ? 0.012 + 0.082 * stufe(0.05, 0.42, y) : 0.028 + (0.12 - y) * 0.2), oeff = (y) => winkel(hw(y), y);
  b.add('torso', 'shirt', 'stoff', feld(K, 0.462, -0.17, () => 0.118, -0.001, { nu: 12, nv: 15, kn: 0.0028 }), flaeche(26, 6, (u, v) => { const a = u * PI * 2, w = v * PI * 2, r = 0.0735 + cos(w) * 0.0045; return [sin(a) * r, 0.47 - 0.016 * cos(a) + sin(w) * 0.0105, 0.013 - cos(a) * r, 0.95 + 0.15 * sin(w)]; }));
  halsfuellung(b, 'shirt', 'stoff');
  { const F = (f, pts, d) => { const n = pts.length, c = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); b.add('torso', f, 'stoff', gewichte(flaeche(n, 2, (u, v) => { const p = pts[Math.round(u * n) % n], k = [1, 0.97, 0][Math.round(v * 2)]; return [...vorn(c[0] + (p[0] - c[0]) * k, 0.27 + c[1] + (p[1] - c[1]) * k, d - (v === 0 ? 0.004 : 0)), 1]; }, { dreh: null }), K.gewTorso)); }, dr = (x, y) => [x * 1.25 + y * 0.5, y * 1.28 - x * 0.5];
    const oval = (cx, cy, r, q = 1, n = 12) => Array.from({ length: n }, (_, i) => dr(cx + cos(-i / n * PI * 2) * r, cy + sin(-i / n * PI * 2) * r * q));
    F('orange', [[-0.012, -0.05], [-0.006, -0.066], [-0.002, -0.056], [0.003, -0.078], [0.006, -0.056], [0.01, -0.064], [0.013, -0.05]].map((p) => dr(...p)), 0.0035); F('gelb', [[-0.007, -0.05], [0, -0.066], [0.008, -0.05]].map((p) => dr(...p)), 0.0042);
    F('rot', [[-0.013, -0.018], [-0.03, -0.042], [-0.028, -0.056], [-0.01, -0.044]].map((p) => dr(...p)), 0.0035); F('rot', [[0.013, -0.018], [0.03, -0.042], [0.028, -0.056], [0.01, -0.044]].map((p) => dr(...p)), 0.0035);
    F('weiss', [[-0.014, -0.05], [-0.018, -0.02], [-0.017, 0.008], [-0.011, 0.03], [0, 0.05], [0.011, 0.03], [0.017, 0.008], [0.018, -0.02], [0.014, -0.05]].map((p) => dr(...p)), 0.0045); F('rot', [[-0.012, 0.027], [-0.006, 0.041], [0, 0.0505], [0.006, 0.041], [0.012, 0.027]].map((p) => dr(...p)), 0.0052); F('blau', oval(0, 0.005, 0.0095), 0.0053); F('schwarz', oval(-0.003, 0.006, 0.0024, 1, 8), 0.006); F('schwarz', oval(0.004, 0.006, 0.0024, 1, 8), 0.006);
    for (const [x, y, r] of [[-0.046, 0.035, 0.006], [0.056, 0.005, 0.005], [-0.05, -0.03, 0.004]]) F('gelb', Array.from({ length: 8 }, (_, i) => { const w = -i / 8 * PI * 2, q = i % 2 ? r * 0.4 : r * 1.5; return [x + cos(w) * q, y + sin(w) * q]; }), 0.004); }
  huelle(b, K, 'jacke', 'stoff', { y1: -0.19, oeff, d: 0.011, nv: 20, falten: 0.004 }); for (const s of [-1, 1]) revers(b, K, s, 'jacke', 'stoff', { unten: 0.1, breit: 0.062, oeff }); kragen(b, 'jacke', 'stoff', { a0: 0.85, r: 0.08, hoch: 0.496 }); b.add('torso', 'knopf', 'lack', knopf(K, 0.045, 0.09, 0.013, 0.009), knopf(K, 0.052, 0.01, 0.013, 0.009));
  b.add('hips', 'schwarz', 'leder', flaeche(28, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.004 : 0.003; return [sin(a) * (0.166 + d), 0.0 - v * 0.035, 0.003 - cos(a) * (0.116 + d)]; }));
  hosen(b, K, 'jeans', 'cordura', GERADE, { falten: 1.2 });
  schuhe(b, K, 'turnschuh', 'leder', { sohlenfarbe: 'weiss', absatz: 0, breit: 1.02 }); for (const [n] of SEITEN) b.add('foot' + n, 'weiss', 'stoff', ...[0, 1, 2, 3].map((i) => rohr([[-0.02, -0.014 - i * 0.0095, -0.045 - i * 0.017], [0, -0.004 - i * 0.0105, -0.052 - i * 0.017], [0.02, -0.014 - i * 0.0095, -0.045 - i * 0.017]], 0.0024, 4, 4)));
  for (const s of [-1, 1]) { b.add('torso', 'jacke', 'stoff', feld(K, 0.02, -0.03, () => 0.043, 0.0155, { nu: 6, nv: 3, mitte: () => s * 0.115 })); aermel(b, K, s, 'jacke', 'stoff', { ende: -0.482, weit: 0.003, falten: 0.85, schulter: 0.002 }); handHaut(b, K, s); }
  // Ansteckausweis CHEF
  { const [x, y, z] = vorn(0.112, 0.262, 0.019), a = Math.asin(0.112 / 0.18), A = (g) => xf(g, x, y, z, 0, -a * 0.82, 0), T = (gx, gy, w, h, f = 'schwarz', d = -0.0032) => b.add('torso', f, 'polymer', A(xf(box(w, h, 0.0014), gx, gy, d)));
    b.add('torso', 'weiss', 'vinyl', A(box(0.058, 0.074, 0.004))); T(0, 0.028, 0.056, 0.014, 'rot', -0.0018); b.add('torso', 'chrom', 'chrom', A(box(0.012, 0.018, 0.007, 0, 0.043, 0))); T(0, 0.01, 0.017, 0.018, 'haut', -0.002); T(0, 0.0195, 0.019, 0.006, 'haar', -0.0026); T(0, -0.0005, 0.024, 0.006, 'schwarz', -0.0024);
    const w = 0.0095, h = 0.016, t = 0.0026, by = -0.021, B = (cx, l) => l.forEach(([gx, gy, bw, bh]) => T(-(cx + gx), by + gy, bw, bh)); // von vorn gelesen: Bild-links = +x der Figur
    const C = [[-w / 2 + t / 2, 0, t, h], [0, h / 2 - t / 2, w, t], [0, -h / 2 + t / 2, w, t]], E = [...C, [-0.0008, 0, w * 0.75, t]], HH = [[-w / 2 + t / 2, 0, t, h], [w / 2 - t / 2, 0, t, h], [0, 0, w, t]], FF = [[-w / 2 + t / 2, 0, t, h], [0, h / 2 - t / 2, w, t], [-0.0008, 0, w * 0.75, t]]; [C, HH, E, FF].forEach((l, i) => B((i - 1.5) * 0.0128, l)); }
  // Spielzeugrakete am Rücken, mit Klebeband befestigt
  const rz = 0.186, ry = 0.06; b.add('torso', 'silber', 'blech', xf(dreh([[0, 0], [0.034, 0.002], [0.042, 0.03], [0.05, 0.1], [0.051, 0.18], [0.045, 0.26], [0.031, 0.325], [0.014, 0.368], [0, 0.385]], 24), 0, ry, rz)); b.add('torso', 'rot', 'lack', xf(dreh([[0.0335, 0.32], [0.0325, 0.325], [0.0155, 0.369], [0, 0.389]], 20), 0, ry, rz), ring(0.0505, 0.003, 0, ry + 0.09, rz, PI / 2, 0, 0, 1, 1, 2.5, 24, 5)); b.add('torso', 'dunkel', 'guss', xf(dreh([[0.02, 0.01], [0.024, 0], [0.032, -0.028], [0.029, -0.028], [0.018, -0.004], [0, -0.002]], 18), 0, ry, rz)); b.add('torso', 'chrom', 'chrom', ring(0.018, 0.004, 0, ry + 0.235, rz + 0.0465, -0.12, 0, 0, 1, 1, 1, 18, 5)); b.add('torso', 'blau', 'lack', xf(schale(0.017, 0, PI * 2, 0, PI / 2, 14, 4), 0, ry + 0.235, rz + 0.045, PI / 2 - 0.12, 0, 0, 1, 0.4, 1));
  for (let i = 0; i < 3; i++) { const w = i * PI * 2 / 3 + PI; b.add('torso', 'rot', 'lack', doppelt(flaeche(3, 5, (u, v) => { const r = 0.044 + u * 0.05 * stufe(1.05, 0.2, v) , y = ry + 0.12 - v * 0.15 - u * 0.03 * (0.3 + v); return [sin(w) * r, y, rz - cos(w) * r]; }, { offen: true, dreh: false }))); }
  for (const [y, k] of [[0.155, 1], [0.315, -1]]) { const [, qz, cz] = kurve(RUMPF, y), r = 0.054 - (y > 0.3 ? 0.007 : 0), Q = [[-0.135, y - 0.03 * k, cz + qz * 0.62 + 0.018], [-0.09, y - 0.018 * k, cz + qz * 0.87 + 0.019], [-r - 0.004, y - 0.009 * k, 0.165], [-r * 0.72, y - 0.005 * k, rz + r * 0.72], [0, y, rz + r + 0.0015], [r * 0.72, y + 0.005 * k, rz + r * 0.72], [r + 0.004, y + 0.009 * k, 0.165], [0.09, y + 0.018 * k, cz + qz * 0.87 + 0.019], [0.135, y + 0.03 * k, cz + qz * 0.62 + 0.018]]; b.add('torso', 'klebeband', 'satin', flaeche(4, 28, (u, v) => { const p = kurve(Q.map((q, i) => [i, ...q]), v * 8), kz = 0.0012 * rausch(u * 9, v * 40); return [p[0], p[1] + (u - 0.5) * 0.042 + (v === 0 || v === 1 ? 0.003 * sin(u * 40) : 0), p[2] + kz, 0.95 + kz * 160]; }, { offen: true, dreh: false })); }
}

// ---------- 4. Chef Brüll ----------
const gesBruell = (x, y, z) => { const f = stufe(0.0, -0.045, z), X = Math.abs(x), br = G(y, 0.187, 0.011) * stufe(-0.05, -0.07, z); return [x * (1 + 0.075 * G(y, 0.075, 0.03) * stufe(0.02, 0.05, y)) - Math.sign(x) * 0.003 * G(X, 0.018, 0.012) * br , y - 0.0065 * stufe(0.09, 0.055, y) * stufe(0.01, 0.045, y) - 0.0052 * G(X, 0.012, 0.014) * br + 0.0022 * G(X, 0.045, 0.012) * br - 0.0025 * G(X, 0.022, 0.009) * G(y, 0.101, 0.008) * f, z - 0.006 * G(x, 0, 0.026) * G(y, 0.066, 0.017) * f - 0.003 * G(X, 0.012, 0.018) * br]; };
function bruell(b, K) {
  K.kopf(b, { haare: 0, bart: 0, saat: 9, gesicht: gesBruell, brauen: 1.35 });
  K.mitGesicht(gesBruell, () => {
    const abt = abtaster(K), rand = (x, y, z) => ansatz(x, y, z, 0.006, 0.006);
    // Stirnfalten, Zornesfalten, Wangenfurchen, Kinnfurche
    furchen(b, abt, -0.05, 0.05, 0.231, 0.196, 14, 18, (x, y) => { const w = 0.0016 * sin(x * 110), q = (m, k) => G(y, m + w - 1.6 * x * x, 0.0017) * k; return 0.0007 - 0.0032 * (q(0.2235, 0.8) + q(0.2145, 1) + q(0.2055, 1)) * stufe(0.052, 0.034, Math.abs(x)); }, 130);
    furchen(b, abt, -0.0135, 0.0135, 0.205, 0.177, 14, 8, (x) => 0.0006 - 0.0034 * G(Math.abs(x), 0.0058, 0.0016), 130);
    for (const s of [-1, 1]) { furchen(b, abt, s > 0 ? 0.016 : -0.05, s > 0 ? 0.05 : -0.016, 0.131, 0.074, 13, 9, (x, y) => { const X = Math.abs(x); return 0.0004 - 0.003 * G(X, 0.0215 + (0.129 - y) * 0.36, 0.0021) * stufe(0.078, 0.09, y) - 0.0026 * G(X, 0.039 + (0.12 - y) * 0.16, 0.002) * stufe(0.08, 0.092, y) * stufe(0.128, 0.115, y); }, 110); }
    augen(b, K, abt, gesBruell, { oben: 0.0022, unten: 0.0028, neigung: 0.0009, sack: 1 });
    furchen(b, abt, -0.022, 0.022, 0.09, 0.076, 10, 6, (x, y) => -0.0022 * G(y, 0.083 - 6 * x * x, 0.0024));
    // Haare: kurze Seiten, oben ein wilder Schopf nach vorn und oben
    const g = kappe(b, K, 'haar', 'haar', rand, (x, y, z) => 0.0055 + 0.012 * stufe(0.23, 0.28, y) + 0.003 * rausch(x * 60, y * 60, z * 60), 0.7);
    b.add('head', 'haar', 'haar', fell(g, { n: 330, lang: 0.012, dick: 0.0021, neig: (x, y) => (y > 0.24 ? [x * 5, 0.2, -1.6] : [0, -2.4, 1.3]), streu: 0.22, saat: 3, filter: (x, y, z) => rand(x, y, z) > 0.008, wurzel: 0.65, spitze: 1.2 }));
    const Z = wuerfel(21); for (let i = 0; i < 38; i++) { // Schopf: Büschel nach vorn oben, dann seitlich umknickend
      const r = i < 11 ? 0 : i < 21 ? 1 : i < 31 ? 2 : 3, n = [11, 10, 10, 7][r], t = ((i - [0, 11, 21, 31][r]) / (n - 1) - 0.5) * 2, k = t * [0.78, 1.0, 1.4, 2.2][r], el = [0.6, 0.9, 1.15, 1.32][r] - 0.12 * t * t, [p, m] = abt([0, 0.185, 0.008], [sin(k) * cos(el), sin(el), -cos(k) * cos(el)]), l = [0.036, 0.04, 0.036, 0.03][r] * (0.7 + 0.6 * Z()), wx = 0.35 + (Z() - 0.5) * 1.3 + t * 0.3, vz = [-0.75, -0.6, -0.35, 0.25][r] + (Z() - 0.5) * 0.6, q = (f, g) => [p[0] + m[0] * g + wx * l * f * f, p[1] + m[1] * g + l * (1.05 * f - 0.42 * f * f), p[2] + m[2] * g + vz * l * f];
      b.add('head', 'haar', 'haar', straehne([q(-0.1, -0.002), q(0.3, 0.007), q(0.68, 0.01), q(1.05, 0.009)], 0.019 + 0.009 * Z(), 0.0085, { n: 6, anf: 0.8, spitz: 0.12, voll: 0.4, ton: 0.88 + 0.35 * Z() })); }
  });
  // Kochjacke: doppelreihig, Stehkragen, aufgekrempelte Ärmel
  halsfuellung(b, 'weiss', 'satin'); huelle(b, K, 'weiss', 'satin', { y0: 0.482, y1: -0.17, d: 0.006, nv: 18, falten: 0.0045 });
  b.add('torso', 'weiss', 'satin', gewichte(flaeche(3, 14, (u, v) => { const y = misch(0.44, -0.165, v), x = misch(0.01, misch(0.098, 0.07, v), u); return [...vorn(x, y, u === 0 || v === 0 ? 0.0035 : u === 1 ? 0.007 : 0.0105), u === 1 ? 0.72 : 1]; }, { offen: true, dreh: true }), K.gewTorso));
  b.add('torso', 'weiss', 'satin', gewichte(flaeche(28, 5, (u, v) => { const a = 0.1 + u * (PI * 2 - 0.2), r = [0.081, 0.077, 0.0745, 0.071, 0.066][Math.min(4, Math.round(v * 5))], y = [0.452, 0.478, 0.502, 0.508, 0.5, 0.47][Math.round(v * 5)]; return [sin(a) * r, y - 0.015 * cos(a), 0.013 - cos(a) * r, v > 0.7 ? 0.7 : 1]; }, { offen: true, dreh: false }), amHals)); b.add('torso', 'paspel', 'stoff', gewichte(rohr(Array.from({ length: 21 }, (_, i) => { const a = 0.1 + i / 20 * (PI * 2 - 0.2); return [sin(a) * 0.0745, 0.508 - 0.015 * cos(a), 0.013 - cos(a) * 0.0745]; }), 0.0022, 30, 4), amHals));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 0.41 - i * 0.052, x = s * 0.052 + 0.006; b.add('torso', 'knopf', 'wolle', gewichte(sph(0.0085, ...vorn(x, y, 0.0125), 1, 1, 0.75, 8, 5), K.gewTorso)); }
  b.add('torso', 'paspel', 'stoff', gewichte(rohr([0.436, 0.35, 0.25, 0.16].map((y) => vorn(misch(0.07, 0.098, (y + 0.165) / 0.617), y, 0.0085)), 0.0018, 12, 4), K.gewTorso));
  // Schürze am Bund mit Soßenflecken
  const SR = (a, y, d = 0) => { const t = klemm((0.09 - y) / 0.55), q = 0.007 * sin(a * 7) * t; return [sin(a) * (0.176 + 0.034 * stufe(0, 0.45, t) + q + d), y, 0.002 - cos(a) * (0.127 + 0.032 * stufe(0, 0.4, t) + 0.01 * t + q + d)]; }, sg = (x, y) => { const h = stufe(-0.06, -0.5, y) * 0.75, r = stufe(-0.09, 0.09, x); return ['hips', 1 - h, 'legL', h * (1 - r), 'legR', h * r]; };
  b.add('hips', 'schuerze', 'cordura', gewichte(doppelt(flaeche(22, 9, (u, v) => { const a = (u - 0.5) * 2 * misch(1.5, 1.32, v), y = misch(0.165, -0.43, v), p = SR(a, y); return [...p, 0.92 + 0.12 * sin(a * 7) * v]; }, { offen: true, dreh: true })), sg));
  b.add('hips', 'schuerze2', 'cordura', flaeche(34, 4, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.006 : 0.004; return [sin(a) * (0.178 + d), 0.172 - v * 0.04, 0.002 - cos(a) * (0.129 + d)]; }), kissen(0.03, 0.022, 0.016, 0.03, 0.15, -0.136, 0, -0.2, 0, { e: 0.6, nu: 10, nv: 4 }), bandende([[0.035, 0.15, -0.138], [0.045, 0.11, -0.143], [0.05, 0.06, -0.147]], 0.015, 6, 0.3), bandende([[0.025, 0.15, -0.138], [0.02, 0.1, -0.144], [0.012, 0.075, -0.148]], 0.015, 6, -0.3));
  const fleck = (f, a, y, r, n, laenge = 0) => b.add('hips', f, 'haut', gewichte(flaeche(16, 2, (u, v) => { const w = u * PI * 2, k = [1, 0.8, 0][Math.round(v * 2)] * r * (1 + 0.55 * rausch(cos(w) * 1.1 + n * 3, sin(w) * 1.1, n * 1.7)), dy = sin(w) * k; return SR(a + cos(w) * k / 0.2, y + dy - (dy < 0 ? laenge * Math.max(0, -sin(w)) ** 6 * (k / r) : 0), [-0.0004, 0.0013, 0.0016][Math.round(v * 2)]); }, { dreh: null }), sg));
  fleck('sosse', -0.42, -0.06, 0.03, 1, 0.035); fleck('sosse', -0.18, -0.13, 0.013, 2); fleck('sosse', -0.6, -0.15, 0.009, 3, 0.02); fleck('senf', 0.3, -0.2, 0.02, 4, 0.02); fleck('sosse', 0.12, -0.3, 0.016, 5, 0.03); fleck('senf', -0.35, -0.27, 0.009, 6); fleck('gruen', 0.52, -0.28, 0.011, 7); fleck('sosse', 0.05, 0.04, 0.01, 8);
  // Schürzentasche rechts mit Kochlöffel, links am Ärmel das Thermometer
  b.add('hips', 'schuerze2', 'cordura', gewichte(flaeche(8, 5, (u, v) => { const a = misch(0.42, 1.12, u), y = misch(0.035, -0.12, v), r = u === 0 || u === 1 || v === 1 ? -0.001 : 0.009; return [...SR(a, y, r), v === 0 ? 0.7 : 1]; }, { offen: true, dreh: true }), sg));
  { const L = (g) => xf(g, 0.155, 0.0, -0.118, 0.06, 0.5, -0.1); b.add('hips', 'holzfarbe', 'holz', L(cyl(0.0058, 0.0066, 0.2, 9, 0, 0.03, 0)), L(xf(sph(0.028, 0, 0.152, 0, 0.82, 1.2, 0.3, 14, 8), 0, 0, 0))); b.add('hips', 'sosse', 'lack', L(sph(0.02, 0, 0.158, -0.0055, 0.82, 1.2, 0.22, 10, 6))); b.add('hips', 'stahl', 'metall', L(xf(cyl(0.0035, 0.004, 0.15, 7), 0.032, 0.035, 0.006)), L(xf(cyl(0.012, 0.004, 0.03, 10), 0.032, 0.12, 0.006))); }
  hosen(b, K, 'hose', 'stoff', GERADE, { falten: 1 });
  for (const [n, s] of SEITEN) { // Clogs: geschlossene Kappe, Fersenriemen, dicke Sohle
    b.add('foot' + n, 'clog', 'gummi', K.schuh(1.12, 1.1), ring(0.044, 0.006, 0, -0.018, 0.03, PI / 2 - 0.5, 0, 0, 1, 1.35, 2, 18, 5), ...[0, 1, 2].map((i) => sph(0.0036, s * -0.024 + i * s * 0.024, -0.022 - (i === 1 ? -0.004 : 0.004), -0.094, 1, 0.6, 1, 7, 4))); b.add('foot' + n, 'schwarz', 'gummi', sohle(-0.056, -0.08, 1.14));
    aermel(b, K, s, 'weiss', 'satin', { ende: -0.27, weit: 0.004, nv: 14 }); handHaut(b, K, s, -0.24);
    b.add('arm' + n, 'weiss', 'satin', gewichte(flaeche(18, 8, (u, v) => { const a = u * PI * 2, T = [[0, 0.049, -0.232], [0.12, 0.06, -0.226], [0.35, 0.0615, -0.248], [0.5, 0.059, -0.262], [0.62, 0.0635, -0.268], [0.85, 0.061, -0.3], [1, 0.045, -0.302]], [r, y] = kurve(T, v), k = 0.0022 * rausch(cos(a) * 3, v * 6, sin(a) * 3); return [cos(a) * (r + k) * 0.94, y + 0.004 * sin(a), 0.001 + sin(a) * (r + k), G(v, 0.5, 0.08) > 0.5 ? 0.68 : 1]; }), K.gewArm(s)));
  }
  // Ärmeltasche mit Bratenthermometer
  b.add('armL', 'weiss', 'satin', kissen(0.014, 0.075, 0.05, -0.0625, -0.135, 0, 0, 0, -0.06, { e: 0.3, nu: 12, nv: 5 })); b.add('armL', 'stahl', 'metall', cyl(0.0028, 0.0028, 0.07, 7, -0.069, -0.1, -0.008)); b.add('armL', 'rot', 'polymer', xf(cyl(0.0145, 0.0145, 0.008, 16), -0.0705, -0.062, -0.008, 0, 0, PI / 2)); b.add('armL', 'weiss', 'lack', xf(cyl(0.012, 0.012, 0.0095, 16), -0.0705, -0.062, -0.008, 0, 0, PI / 2)); b.add('armL', 'rot', 'lack', box(0.0015, 0.011, 0.0018, -0.0758, -0.06, -0.0065, 0.6));
  // Geschirrtuch über der linken Schulter
  const TP = [[0, 0.215, -0.147], [0.16, 0.3, -0.143], [0.3, 0.385, -0.126], [0.4, 0.44, -0.082], [0.5, 0.468, -0.005], [0.6, 0.45, 0.075], [0.7, 0.385, 0.128], [0.84, 0.29, 0.142], [1, 0.2, 0.144]], tuch = (u, v, d = 0) => { const [y, z] = kurve(TP, v), w = (u - 0.5) * (0.092 + 0.02 * Math.abs(v - 0.5)), f = 0.0045 * sin(u * 15 + v * 4) * (0.4 + Math.abs(v - 0.5) * 1.6); return [-0.132 + w + 0.006 * sin(v * 9), y - (v < 0.5 ? 1 : -1) * 0.0 + (u - 0.5) * 0.02 * (v - 0.5) + Math.max(0, -w) * -0.45 * G(v, 0.5, 0.16), z + (f + d) * (v < 0.5 ? -1 : 1) + (v < 0.5 ? 1.3 : -1.3) * w * w + (v < 0.5 ? -0.12 : 0.12) * w * stufe(0.5, 0.2, v < 0.5 ? v : 1 - v) * -1, 0.95 + f * 26]; };
  b.add('torso', 'tuchfarbe', 'wolle', doppelt(flaeche(9, 18, (u, v) => tuch(u, v), { offen: true, dreh: true })));
  for (const v0 of [0.05, 0.1, 0.17, 0.83, 0.9, 0.95]) b.add('torso', 'streifen', 'stoff', doppelt(flaeche(9, 1, (u, v) => tuch(u, v0 + (v - 0.5) * 0.026, 0.0022), { offen: true, dreh: true })));
}

export const SKINS = [
  {
    id: 'elwis', name: 'Elwis von der Tanke', rarity: 'legendary',
    desc: 'Angeblich längst verschwunden, dabei macht er nur Nachtschicht an Säule vier.',
    look: { jacket: 0xf2efe6, pants: 0xf2efe6, skin: 0xe6b48c, hair: 0x101014, scarf: 0x8a1018, leather: 0xe8e4da, leatherDark: 0x2a2220, headStyle: 3, aermel: 0xf2efe6 },
    farben: { weiss: 0xf2efe6, gold: 0xd2a040, glas: 0x3a1f14, dunkel: 0x1a1410, strass: 0xe8eef4, rubin: 0xb01624, saphir: 0x2050b0, rosa: 0xe07a9c, schal: 0x8c0c16, braue: 0x15120f, lippe: 0xb8705e }, bau: elwis,
  },
  {
    id: 'herr-docht', name: 'Herr Docht', rarity: 'epic',
    desc: 'Wollte eigentlich nur in Ruhe mit dem Hund raus, entschuldigt sich aber vor jedem Gefecht.',
    look: { jacket: 0x1b1c21, pants: 0x1a1b1f, skin: 0xddb08a, hair: 0x1c1512, scarf: 0x121216, leather: 0x141416, leatherDark: 0x141416, headStyle: 3, aermel: 0x1b1c21 },
    farben: { hemd: 0x0c0c0f, weste: 0x222329, reversfarbe: 0x141519, krawatte: 0x2c2d34, knopf: 0x08080a, schuh: 0x0b0b0d, gold: 0xc79a48, wachs: 0xeadfc4, flamme: 0xffa630, leine: 0xa02a20, bart: 0x1e1613, lippe: 0xa06a58, braue: 0x1c1512, iris: 0x4a3322 }, bau: docht,
  },
  {
    id: 'elan-rakete', name: 'Elan Rakete', rarity: 'epic',
    desc: 'Verspricht seit Jahren den Start für nächste Woche, das Klebeband ist schon bestellt.',
    look: { jacket: 0x1d1e22, pants: 0x27344a, skin: 0xe9bd9c, hair: 0x3a2618, scarf: 0x16161a, leather: 0x1c1c20, leatherDark: 0x1c1c20, headStyle: 3, aermel: 0x1d1e22 },
    farben: { shirt: 0x101013, jeans: 0x2c3c58, knopf: 0x0a0a0c, turnschuh: 0x1c1c20, weiss: 0xe9e6df, rot: 0xc02a20, orange: 0xe07820, gelb: 0xe8b838, blau: 0x3a86c0, silber: 0xc6ccd2, chrom: 0xc8ccd0, dunkel: 0x2a2c30, klebeband: 0x8f9499, lippe: 0xb87a6c, braue: 0x4a3224, iris: 0x4a6a68 }, bau: elan,
  },
  {
    id: 'chef-bruell', name: 'Chef Brüll', rarity: 'epic',
    desc: 'Findet, dass hier wirklich alles noch roh ist, besonders deine Zielkünste.',
    look: { jacket: 0xf0ede6, pants: 0x1c1d20, skin: 0xecba9a, hair: 0xd8b26a, scarf: 0xe6e2d8, leather: 0x1a1a1c, leatherDark: 0x1a1a1c, headStyle: 3, aermel: 0xecba9a },
    farben: { weiss: 0xf0ede6, paspel: 0x2a3550, knopf: 0x2a3550, schuerze: 0x232a38, schuerze2: 0x2b3344, sosse: 0x7c1208, senf: 0xc08a20, gruen: 0x4a7030, holzfarbe: 0xb98a55, stahl: 0xb8bcc0, rot: 0xb8241c, clog: 0x18181a, tuchfarbe: 0xeae6da, streifen: 0x2f5a90, braue: 0x9a7440, lippe: 0xb87a68, iris: 0x4a6a84 }, bau: bruell,
  },
];
export const [vorschauElwis, vorschauHerrDocht, vorschauElanRakete, vorschauChefBruell] = SKINS.map(ansicht);
// Bauteile für weitere Parodie-Skins (skins-promi-teile.js)
export { rumpf, vorn, winkel, huelle, feld, knopf, revers, kragen, hemdkragen, halsfuellung, aermel, handHaut, hosen, GERADE, schuhe };
