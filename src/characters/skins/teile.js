// Gemeinsame Kostümteile: Kapuze, Umhang, Schöße, Federn, Augen, Bommel … Alles in Gelenkkoordinaten (Blick nach -Z, rechts = +X).
import { flaeche, doppelt, gewichte, stufe, misch, klemm, rausch, xf, setze, sph, sphR, rohr, ring, cyl, box, fell, richte, schale, wuerfel, feder, blatt, kissen, cone } from '../bausatz.js';
import { gewArm } from '../koerper.js';
import { buildSkinnedPlayer } from './apply.js';

export const PI = Math.PI, sin = Math.sin, cos = Math.cos;
export const SEITEN = [['L', -1], ['R', 1]];
/** Vorschau-Funktion (Vorderansicht) für die Werkzeuge. */
export const ansicht = (skin) => (ctx) => { const r = buildSkinnedPlayer(ctx, skin); r.rotation.y = PI; return r; };
/** Punkt und Normale auf einem Ellipsoid: a = Richtung (0 vorn, + rechts), t = Winkel von oben. */
export const aufKugel = (c, r, a, t) => { const n = [sin(a) * sin(t), cos(t), -cos(a) * sin(t)]; return [n.map((v, i) => c[i] + v * r[i]), n]; };
export const amHals = (x, y) => { const k = stufe(-0.05, 0.04, y); return ['torso', 1 - k, 'head', k]; };
const amBein = (x, y, h = 1) => { const b = stufe(-0.12, -0.5, y) * 0.75, r = stufe(-0.09, 0.09, x); return ['hips', h * (1 - b), 'legL', h * b * (1 - r), 'legR', h * b * r]; };

/** Stoffkapuze mit runder Gesichtsöffnung. */
export function kapuze(b, farbe, ob, { oeff = 0.72, c = [0, 0.163, 0.02], r = [0.12, 0.145, 0.142], zipfel = 0, saat = 1, falten = 1 } = {}) {
  b.add('head', farbe, ob, gewichte(flaeche(26, 13, (u, v) => {
    const w = u * PI * 2, vv = Math.max(0, (v - 0.14) / 0.86), t = oeff + (PI - oeff) * vv, rand = v < 0.14 ? 1 - v / 0.14 : 0, k = 1 + falten * (0.045 * rausch(cos(w) * 2 + saat, t * 3.2, sin(w) * 2) + (rand ? 0 : 0.02 * sin(t * 9 + cos(w) * 2))) - rand * 0.13 + (v > 0 && v < 0.2 ? 0.035 : 0);
    const z = zipfel * Math.exp(-((PI - t) ** 2) * 3.5);
    return [c[0] + cos(w) * sin(t) * r[0] * k, Math.max(c[1] + sin(w) * sin(t) * r[1] * k - z * 0.35, -0.035 + 0.01 * sin(w * 3)), c[2] - cos(t) * r[2] * k + z + rand * 0.02, rand > 0.5 ? 0.55 : klemm(0.75 + (k - 0.93) * 2.6, 0.6, 1.1)];
  }), amHals));
}
/** Umhang vom Hals bis lang (Meter) unter die Schultern. saum(u) = zusätzliche Länge. */
export function umhang(b, farbe, ob, { lang = 0.95, weit = 1.25, oben = 0.445, saum = () => 0, falten = 7, tiefe = 1, nu = 26, nv = 14 } = {}) {
  b.add('torso', farbe, ob, gewichte(doppelt(flaeche(nu, nv, (u, v) => {
    const a = (u - 0.5) * 2 * weit * (1 - 0.12 * v), f = sin(u * PI * falten + v * 1.5) * 0.02 * stufe(0, 0.6, v) + 0.01 * rausch(u * 6, v * 4), rx = misch(0.195, 0.29, v) + f, rz = misch(0.125, 0.235 * tiefe, stufe(0, 0.8, v)) + f, y = oben - v * lang - saum(u) * v ** 4 + (v < 0.12 ? (0.12 - v) * 0.25 * cos(a) : 0);
    return [sin(a) * rx, y, 0.012 + cos(a) * rz, klemm(0.86 + f * 14, 0.6, 1.1)];
  }, { offen: true, dreh: false })), (x, y) => { const h = stufe(0.12, -0.12, y); return h > 0 ? ['torso', 1 - h, ...amBein(x, y + 0.08, h)] : ['torso', 1]; }));
}
/** Stoffbahn um die Hüfte von Winkel a0 bis a1 (0 = hinten, ±π = vorn), Koordinaten der Hüfte. */
export function schoss(b, farbe, ob, { a0, a1, y0 = 0.0, lang = 0.4, rx = 0.194, rz = 0.143, weit = 0.05, spitz = 0, falten = 0, nu = 12, nv = 8, dick = 0 } = {}) {
  b.add('hips', farbe, ob, gewichte(doppelt(flaeche(nu, nv, (u, v) => {
    const m = (a0 + a1) / 2, a = m + (misch(a0, a1, u) - m) * (1 - spitz * v * v), f = falten ? sin(u * PI * falten) * 0.012 * v : 0.005 * rausch(u * 5, v * 5, a0), w = weit * v + f + dick;
    return [sin(a) * (rx + w), y0 - v * lang, 0.004 + cos(a) * (rz + w), klemm(0.95 + f * 16, 0.6, 1.1)];
  }, { offen: true, dreh: false })), (x, y) => amBein(x, y)));
}
/** Schürze/Latz vor der Brust, der Rundung angepasst. */
export function latz(b, farbe, ob, { breit = 0.3, oben = 0.4, unten = 0, z = 0.135, nu = 12, nv = 8, breitOben = breit, rund = 1.7, tief = 0.115 } = {}) {
  b.add('torso', farbe, ob, gewichte(doppelt(flaeche(nu, nv, (u, v) => { const y = misch(oben, unten, v), w = misch(breitOben, breit, stufe(0, 0.45, v)), x = (u - 0.5) * w, k = 0.0035 * rausch(x * 18, y * 12, 3), zz = kurveBrust(y); return [x, y, -(z + zz - tief) + x * x * rund - k, 0.95 + k * 20]; }, { offen: true, dreh: true })), (x, y) => { const h = stufe(0.05, -0.07, y); return ['torso', 1 - h, 'hips', h]; }));
}
const kurveBrust = (y) => 0.115 + 0.012 * Math.exp(-((y - 0.3) ** 2) / 0.02);
/** Kragenbündchen: verdeckt die Kante zwischen nacktem Hals und Jacke. */
export function halsbund(b, farbe, ob) { b.add('torso', farbe, ob, flaeche(26, 6, (u, v) => { const a = u * PI * 2, w = v * PI * 2, r = 0.0775 + cos(w) * 0.0055; return [sin(a) * r, 0.479 + 0.006 * cos(a) + sin(w) * 0.021, 0.011 + cos(a) * r, 0.9 + 0.12 * sin(w)]; })); }
/** Dicker Pelzkragen um den Hals. */
export function pelzkragen(b, farbe, { r = 0.105, dick = 0.036, y = 0.455, n = 520, lang = 0.02, ob = 'fell', offen = 0 } = {}) {
  b.add('torso', farbe, ob, flaeche(44, 14, (u, v) => { const a = u * PI * 2, w = v * PI * 2, k = dick * (1 + 0.22 * Math.abs(rausch(cos(a) * 7, v * 13, sin(a) * 7)) + 0.12 * rausch(cos(a) * 15, v * 25, sin(a) * 15)), rr = r + cos(w) * k; return [sin(a) * rr * 1.12, y + sin(w) * k * 1.1 + 0.02 * cos(a), 0.006 + cos(a) * rr, 0.62 + (k / dick - 1) * 2.2]; }));
}
/** Halstuch/Schal, locker gewickelt. */
export function schal(b, farbe, ob = 'wolle', { r = 0.09, dick = 0.034, y = 0.47, lagen = 2 } = {}) {
  for (let i = 0; i < lagen; i++) b.add('torso', farbe, ob, gewichte(flaeche(24, 8, (u, v) => { const a = u * PI * 2, w = v * PI * 2, f = 1 + 0.16 * rausch(cos(a) * 2 + i * 4, sin(a) * 2, v * 7) + 0.05 * sin(v * 40), rr = r + i * 0.012 + cos(w) * dick * f; return [sin(a) * rr * 1.06, y - i * 0.035 + sin(w) * dick * 1.15 * f + 0.014 * sin(a + i * 2), 0.006 + cos(a) * rr, 0.88 + (f - 1) * 1.2]; }), (x, y) => { const k = stufe(0.47, 0.54, y) * 0.5; return ['torso', 1 - k, 'head', k]; }));
}
/** Loses Tuchende entlang Punkten (Breite b), Koordinaten des Teils. */
export function bandende(pts, breite, n = 14, drall = 0.4, phase = 0) {
  const P = rohrpunkte(pts, n);
  return doppelt(flaeche(3, n, (u, v) => { const i = Math.round(v * n), p = P[i], w = drall * sin(v * 6 + phase), x = (u - 0.5) * breite * (1 - 0.12 * v); return [p[0] + x * cos(w), p[1] + x * sin(w) * 0.5 + 0.006 * sin(u * 9 + v * 12), p[2] + x * sin(w), 0.9 + 0.12 * sin(u * 7 + v * 9)]; }, { offen: true, dreh: false }));
}
function rohrpunkte(pts, n) { const r = []; for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(pts.length - 1, k + 2)]; r.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3))); } return r; }
/** Federlage an der Schulter: überlappende Reihen nach außen/unten. */
export function schulterfedern(b, seite, s, farben, { reihen = 3, n = 6, l = 0.15, breit = 0.05, hebe = 0, start = 0.06 } = {}) {
  for (let R = reihen - 1; R >= 0; R--) for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2.5, y = start - R * 0.042, r = 0.03 + R * 0.02;
    b.add('arm' + seite, farben[R % farben.length], 'feder', setze(feder(breit, l * (0.8 + 0.12 * R) * (0.92 + 0.16 * rausch(i * 3.1, R * 5.3)), 0.22, i + R * 7), [s * (r * cos(a) + 0.012), y, sin(a) * (r + 0.03)], [s * cos(a) * 0.62, -1 + hebe, sin(a) * 0.55], [s * cos(a), 0.55, sin(a)]));
  }
}
/** Große Kostümaugen: gewölbte Kunststoffschale mit Pupille und Lid. n = Blickrichtung. */
export function kulleraugen(b, x, y, z, r, { blick = [0, -0.1], lid = 0, lidfarbe = 0x888888, lidOb = 'latex', dreh = 0.15, farbe = 0xd9d5c9 } = {}) {
  for (const s of [-1, 1]) {
    const o = [s * x, y, z], R = (t0, tl, rr, seg) => { const g = schale(rr, 0, PI * 2, t0, tl, 18, seg); return xf(xf(g, 0, 0, 0, -PI / 2 + blick[1], 0, 0), ...o, 0, -s * dreh + blick[0], 0, 1, 1.12, 0.62); };
    b.add('head', farbe, 'lack', R(0.52, 1.1, r, 5)); b.add('head', 0x0b0b0c, 'lack', R(0, 0.53, r * 1.004, 3)); b.add('head', 0x1a1816, 'gummi', xf(ring(r * 1.0, r * 0.09, 0, 0, 0, 0, 0, 0, 1, 1, 1, 18, 5), ...o, 0, -s * dreh, 0, 1, 1.12, 1));
    if (lid) b.add('head', lidfarbe, lidOb, xf(schale(r * 1.1, 0, PI * 2, 0, PI * 0.5 * lid, 16, 5), ...o, -0.5, -s * dreh, s * 0.1, 1, 1.12, 0.72));
  }
}
/** Bommel aus Wollfäden. */
export function bommel(b, teil, farbe, x, y, z, r, n = 260) { const g = sph(r * 0.72, x, y, z, 1, 1, 1, 12, 8); b.add(teil, farbe, 'fell', g, fell(g, { n, lang: r * 0.42, dick: r * 0.07, neig: [0, -0.15, 0], streu: 0.35, saat: 3 })); }
/** Niet/Bolzen, flach auf der Fläche. */
export const niet = (r, p, n) => richte(xf(schale(r, 0, PI * 2, 0, PI / 2, 7, 3), 0, 0, 0, 0, 0, 0, 1, 0.65, 1), p, n);
/** Dunkle Vertiefung (Loch im Schaumstoff) als Mulde mit hellem Rand. */
export function loch(r, p, n, saat = 0) { return richte(flaeche(12, 3, (u, v) => { const a = u * PI * 2, k = (1 - v) * (1 + 0.1 * sin(a * 2 + saat)); return [cos(a) * r * k, 0.003 * (1 - v * v) + 0.001, sin(a) * r * k, v < 0.1 ? 0.95 : 0.42 + 0.25 * (sin(a) > 0 ? 1 : 0)]; }), p, n); }
/** Manschette am Unterarm. */
export const stulpe = (r0, r1, y0, y1, nu = 18, k = 0) => flaeche(nu, 5, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.012 : 0, w = k * rausch(cos(a) * 2, v * 5, sin(a) * 2); return [cos(a) * (misch(r0, r1, v) + d + w), misch(y0, y1, v), sin(a) * (misch(r0, r1, v) + d + w), 1 + w * 30]; });
export { gewArm, amBein };
