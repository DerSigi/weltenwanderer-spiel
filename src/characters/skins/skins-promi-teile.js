// Gemeinsame Bauteile der deutschen Parodie-Skins (skins-promi-d.js, skins-promi-e.js): Gesicht, Bart, Shirt, Schürze, Ketten, Uhr.
import { flaeche, xf, kissen, cyl, ring, gewichte, rausch, wuerfel, stufe, misch, klemm, doppelt, fell, kurve } from '../bausatz.js';
import { PI, sin, cos, SEITEN } from './teile.js';
import * as A from './skins-promi-a.js';
import { kette } from './skins-promi-c.js';

const { gl } = A, abs = Math.abs;
export const NORMAL = [[0.52, 0.068, 0.066, 0.012], [0.482, 0.084, 0.074, 0.012], [0.455, 0.138, 0.087, 0.012], [0.418, 0.183, 0.1, 0.01], [0.36, 0.191, 0.118, 0.005], [0.28, 0.187, 0.123, 0], [0.15, 0.174, 0.118, 0], [0.05, 0.168, 0.114, 0], [-0.03, 0.17, 0.117, 0.002], [-0.1, 0.18, 0.127, 0.004], [-0.17, 0.19, 0.138, 0.004]];
/** Rumpf gleichmäßig breiter oder schmaler, Hals und Schulteransatz bleiben. */
export const breiter = (tab, k, kz = k) => tab.map(([y, x, z, c]) => { const f = stufe(0.48, 0.38, y); return [y, x * misch(1, k, f), z * misch(1, kz, f), c]; });

/** Kopfform: Breiten je Höhe, dazu Nase, Kinn und Wangen als kleine Beulen (Meter). */
export const kopfform = ({ schlaefe = 1, wange = 1, kiefer = 1, hals = 1.08, nase = 0, kinn = 0, backe = 0, brauen = 0.0028, lang = 0.004 } = {}) => {
  const tab = [[0.33, schlaefe], [0.2, schlaefe], [0.165, (schlaefe + wange) / 2], [0.142, wange], [0.115, misch(wange, kiefer, 0.6)], [0.09, kiefer], [0.07, kiefer], [0.045, misch(kiefer, hals, 0.6)], [0.0, hals], [-0.05, hals * 0.98]];
  return (x, y, z) => {
    const [k] = kurve(tab, y), v = stufe(-0.03, -0.075, z), X = abs(x), b = backe * gl(X, 0.046, 0.018) * gl(y, 0.115, 0.022) * v, n = gl(X, 0, 0.02) * gl(y, 0.13, 0.014) * stufe(-0.085, -0.1, z);
    return [x * (k - 0.05 * gl(y, 0.14, 0.016) * stufe(0.035, 0.06, X) + nase * 12 * n), y - lang * stufe(0.105, 0.055, y) * v, z - brauen * gl(y, 0.189, 0.01) * v - b - nase * n - kinn * gl(y, 0.062, 0.02) * gl(x, 0, 0.026) * v];
  };
};
/** Gesicht mit Lidern, Ohren, Brauen und Mund. Liefert den Abtaster V(x, y, d) der Gesichtshaut. */
export function gesicht(b, K, G, { saat = 5, unterHut = false, auf = 0.0026, zu = 0.0024, braue = 0.0065, bogen = 0.0038, brauenhoehe = 0.183, lacht = false } = {}) {
  K.kopf(b, { haare: 0, bart: 0, brauen: 0, gesicht: G, unterHut, saat }); const V = A.abtaster(K, G);
  if (lacht) A.laecheln(b, V); else A.lippen(b, V); A.augenlider(b, V, G, { auf, zu }); A.ohren(b, G);
  if (braue) for (const s of [-1, 1]) A.braue(b, V, s, (t) => [0.0108 + t * 0.044, brauenhoehe + bogen * sin(t * 2.5) - t * t * 0.0045], (t) => braue * (1 - 0.5 * t), { n: 70, lang: 0.0066, dick: 0.0008 });
  return V;
}
/** Kurzer Vollbart, liegt auf der Haut auf. voll = Dicke am Kinn, oben = Wangenlinie höher. */
export function vollbart(b, K, G, { farbe = 'bart', voll = 0.007, lang = 0.008, n = 520, oben = 0 } = {}) {
  const haut = K.mitGesicht(G, () => K.kopfhaut((x, y) => y > -0.02)), C = [0, 0.11, 0], mund = (x, y) => stufe(0.78, 1.15, Math.hypot(x / 0.0265, (y - 0.0995) / 0.0135));
  const g = A.richtig(flaeche(40, 12, (u, v) => {
    const w = (u - 0.5) * 3.6, a = abs(w), e = misch(kurve([[0, 0.12], [0.35, 0.09], [0.6, 0.0], [0.85, 0.06], [1.15, 0.32 + oben], [1.45, 0.6], [1.85, 0.6]], a)[0], kurve([[0, -1.0], [0.7, -0.85], [1.3, -0.6], [1.85, -0.3]], a)[0], v), d = [sin(w) * cos(e), sin(e), -cos(w) * cos(e)], q = A.strahl(haut, C, d, false); if (!q) return [...C, 1];
    const [p, N] = q, m = Math.min(1, mund(p[0], p[1]) + (p[2] > -0.05 ? 1 : 0)), rand = stufe(0, 0.12, v) * stufe(1, 0.86, v) * stufe(0, 0.05, Math.min(u, 1 - u)), k = (0.002 + voll * stufe(0.112, 0.07, p[1]) * stufe(0.02, -0.05, p[2]) + 0.0014 * abs(rausch(p[0] * 90, p[1] * 60, p[2] * 90))) * rand * m - 0.003 * (1 - m) - 0.0008 * (1 - rand);
    return [p[0] + N[0] * k, p[1] + N[1] * k, p[2] + N[2] * k, 0.8];
  }, { offen: true, dreh: false }), [0, 0, -1]);
  b.add('head', farbe, 'haar', g, fell(g, { n, lang, dick: 0.0013, neig: (x) => [x * 5, -1.5, 0], streu: 0.3, wurzel: 0.78, spitze: 1.2, saat: 8, filter: (x, y, z) => z > -0.05 || mund(x, y - 0.003) > 0.95 }));
}
/** Schnurrbart aus Strähnen. haengt = wie weit die Enden nach unten laufen (Meter). */
export function schnurrbart(b, V, { farbe = 'bart', breit = 1, haengt = 0.018, dick = 0.006 } = {}) {
  const R = wuerfel(15);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
    const t = i / 10, x0 = s * (0.001 + 0.009 * t), pts = [], nor = [];
    for (let k = 0; k <= 5; k++) { const q = k / 5, x = x0 + s * breit * (0.012 + 0.019 * (0.35 + 0.65 * t)) * q ** 0.85, y = 0.1195 - 0.009 * (1 - t) * (0.4 + 0.6 * q) - (0.004 + haengt * t) * q ** 2.1 + 0.001 * R(), p = V(x, Math.max(y, 0.09), 0.0025 + 0.0035 * sin(Math.min(1, q + 0.25) * PI)); pts.push([p[0], y, p[2]]); nor.push([s * 0.25, 0.2, -1]); }
    b.add('head', farbe, 'haar', A.straehne(pts, nor, dick, 0.002, 0.9 + 0.3 * R()));
  }
}
/** T-Shirt oder Polohemd mit kurzen Ärmeln auf der Rumpfform P. Liefert die Stofffläche J(w, y, d) für Aufdrucke. */
export function kurzarm(b, K, P, { farbe = 'shirt', ob = 'stoff', dick = 1, tief = 0.018, d = 0.0075, unten = -0.165, aermel = -0.19, weit = 0.011, falten = 1, armFarbe = farbe, bund = farbe, kragen = farbe } = {}) {
  const Q = A.mitAusschnitt(P, tief, 0.476), f = (w, y) => falten * K.falte(w, y, 3) * (0.0016 + 0.006 * gl(y, 0.0, 0.1) + 0.003 * gl(y, 0.3, 0.08) * stufe(0.75, 0.3, abs(cos(w))));
  b.add('torso', farbe, ob, gewichte(A.huelle(Q, 0.476, unten, 34, 19, { d, falten: f, saum: 0.012 }), K.gewTorso)); A.ausschnitt(b, K, Q, kragen, ob, { y: 0.476, dick: 0.0045, d: d - 0.0015 });
  for (const [n, s] of SEITEN) {
    const F = A.armForm(s, dick), g = K.gewArm(s), da = (w, y) => 0.008 + weit * stufe(-0.03, -0.18, y) - (y > 0.045 ? 0.006 : 0), ff = (w, y) => falten * K.falte(w, y, 9 + s) * (0.002 + 0.004 * stufe(-0.08, -0.18, y));
    b.add('arm' + n, armFarbe, ob, gewichte(A.huelle(F, 0.066, aermel, 18, 11, { d: da, falten: ff, saum: 0.014 }), g)); if (bund !== armFarbe) b.add('arm' + n, bund, ob, gewichte(A.huelle((w, y, e) => F(w, y, e + da(w, y) + ff(w, y)), aermel + 0.022, aermel - 0.002, 20, 3, { d: 0.0018, saum: 0.01 }), g));
  }
  return (w, y, e = 0) => Q(w, y, d + f(w, y) + e);
}
/** Gliederkette um den Hals, liegt vorn auf der Fläche P auf: tief = tiefster Punkt (Höhe), weit = halbe Breite, r und d = Größe und Stärke der Glieder. */
export const halskette = (b, K, P, farbe, { tief = 0.35, weit = 0.082, hoch = 0.478, r = 0.0088, d = 0.0032, abstand = 0.012, n = 52, ob = 'messing' } = {}) => {
  const F = (t) => { const a = (t - 0.5) * 2 * PI, c = 0.5 + 0.5 * cos(a), y = misch(hoch, tief, c ** 1.3), x = sin(a) * weit, f = P(Math.asin(klemm(x / 0.19, -1, 1)), y, abstand); return [x, y, c > 0.5 ? misch(0.0, f[2], stufe(0.5, 0.72, c)) : misch(0.0, 0.092, stufe(0.5, 0.1, c))]; };
  b.add('torso', farbe, ob, kette(F, n, r, d).map((g) => gewichte(g, K.gewTorso)));
};
/** Schürze: Latz auf der Brust, Rock vor den Beinen, Bänder. farben = Farbplätze der Längsstreifen. */
export function schuerze(b, K, P, farben, { ob = 'cordura', streifen = 14, lang = -0.42, latz = 0.35, d = 0.017, band = farben[0] } = {}) {
  const R = (a, y, e = 0) => { const t = klemm((0.09 - y) / 0.55), q = 0.007 * sin(a * 7) * t, p = P(a, Math.max(y - 0.08, -0.03), d + e); return y > 0.05 ? p.map((c, i) => (i === 1 ? y : c)) : [sin(a) * (0.188 + 0.042 * stufe(0, 0.35, t) + q + e), y, 0.002 - cos(a) * (0.137 + 0.044 * stufe(0, 0.3, t) + 0.01 * t + q + e)]; };
  const gew = (x, y) => { const h = stufe(-0.02, -0.32, y) * 0.85, r = stufe(-0.07, 0.07, x); return ['hips', 1 - h, 'legL', h * (1 - r), 'legR', h * r]; };
  for (let i = 0; i < streifen; i++) {
    const a0 = (i / streifen - 0.5) * 2.7, a1 = ((i + 1) / streifen - 0.5) * 2.7, f = farben[i % farben.length], aussen = [sin((a0 + a1) / 2), 0, -cos((a0 + a1) / 2)];
    b.add('hips', f, ob, gewichte(doppelt(A.richtig(flaeche(2, 10, (u, v) => [...R(misch(a0, a1, u), misch(0.15, lang, v)), 1], { offen: true, dreh: false }), aussen)), gew));
    if (abs(a0 + a1) / 2 < 0.8) b.add('torso', f, ob, gewichte(doppelt(A.richtig(flaeche(2, 8, (u, v) => { const y = misch(latz, 0.06, v), k = 0.78 + 0.22 * stufe(0.3, 0.06, y); return [...P(misch(a0, a1, u) * k, y, d), 1]; }, { offen: true, dreh: false }), aussen)), K.gewTorso));
  }
  b.add('hips', band, ob, flaeche(34, 4, (u, v) => { const w = u * PI * 2, y = 0.158 - v * 0.024, p = P(w, y - 0.08, v === 0 || v === 1 ? 0.012 : 0.0195); return [p[0], y, p[2]]; }));
  for (const s of [-1, 1]) b.add('torso', band, ob, gewichte(doppelt(A.band(P, [[s * 0.55, latz - 0.012], [s * 0.52, 0.41], [s * 0.6, 0.452], [s * 0.95, 0.472]], 0.02, d - 0.001, { n: 16 })), K.gewTorso), gewichte(doppelt(A.band(P, [[s * 0.95, 0.472], [s * 1.9, 0.474], [s * 2.6, 0.468], [PI * s, 0.462]], 0.02, d - 0.003, { n: 16 })), K.gewTorso));
  return R;
}
/** Armbanduhr am linken Handgelenk. */
export function uhr(b, gehaeuse, blatt, { r = 0.034, y = -0.19, ob = 'messing' } = {}) {
  b.add('foreArmL', gehaeuse, ob, ring(r, 0.0052, 0, y, 0, PI / 2, 0, 0, 0.92, 1.05, 2, 20, 5)); const M = (g) => xf(g, -r * 0.92 - 0.003, y, 0, 0, 0, PI / 2);
  b.add('foreArmL', gehaeuse, ob, M(cyl(0.021, 0.022, 0.011, 20)), M(cyl(0.003, 0.003, 0.05, 7, 0, 0, 0, PI / 2))); b.add('foreArmL', blatt, 'lack', M(cyl(0.0175, 0.0175, 0.0125, 18))); b.add('foreArmL', gehaeuse, ob, M(kissen(0.002, 0.0008, 0.013, 0, 0.0066, 0.005)), M(kissen(0.009, 0.0008, 0.002, 0.0035, 0.0066, 0)));
}
/** Kurzhaarfrisur: hoch = Fülle oben, seite = Fülle an den Seiten, n = Spitzen. */
export const kurzhaar = (b, K, G, { hoch = 0.01, seite = 0.0035, n = 480, lang = 0.011, dick = 0.0019, neig = (x, y) => (y > 0.235 ? [x * 6, 0.4, -0.9] : [0, -1.6, 0.6]), ton = 0.72, ansatz = A.ANSATZ, struppig = 0.0018, streu = 0.24, form = null, oben = PI / 2 } = {}) =>
  A.haarflaeche(b, K, G, (x, y, z, v) => seite + hoch * stufe(0.215, 0.272, y) + struppig * rausch(x * 70, y * 50, z * 70) + (form ? form(x, y, z) : 0), { n, lang, dick, neig, streu, ton, ansatz, oben });
/** Jeansbein mit etwas mehr Platz über dem Turnschuh. */
export const JEANS_WEIT = A.JEANS.map(([y, x, z, c]) => (y < -0.75 ? [y, x + 0.002, z + 0.014, c - 0.012] : [y, x, z, c]));
/** Hautfarbene Grundlippe und Mundfarbe zu einem Hautton. */
export const hautfarben = (skin, mund) => ({ lippe: A.wieHaut(skin), mund });
