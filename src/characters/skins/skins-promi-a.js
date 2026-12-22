// Skins „Promi-Parodien A“: Der Stein, Stahl-Toni, Roundhouse-Karl, Kristallo Sieben – realistische Menschen mit einem Augenzwinkern.
// Alle Namen, Embleme und Muster sind eigene Erfindungen für Weltenwanderer.
import { flaeche, setze, xf, box, kissen, sph, cyl, ring, rohr, schale, gewichte, rausch, wuerfel, dreh, stufe, misch, richte, doppelt, fell, klemm, blatt, form, platte, kurve } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, niet } from './teile.js';
import { AUGE } from '../koerper.js';

// ---------- Gemeinsame Bauteile ----------
// Winkel w an Rumpf, Arm und Bein: 0 = vorn (-Z), +PI/2 = rechts (+X).
const gl = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)), abs = Math.abs;

/** Rumpf aus [y, rx, rz, cz], dazu Brustmuskeln, Wirbelrinne. Liefert P(w, y, d) mit Abstand d. */
const rumpfForm = (tab, { brust = 0, ruecken = 0.006 } = {}) => (w, y, d = 0) => {
  const [rx, rz, cz] = kurve(tab, y), sx = sin(w), c = cos(w), x = sx * rx;
  const pec = brust * gl(abs(x), 0.082, 0.062) * (y > 0.305 ? gl(y, 0.305, 0.1) : gl(y, 0.305, 0.042)) * stufe(0, 0.45, c), rinne = ruecken * gl(x, 0, 0.022) * stufe(0, -0.5, c) * stufe(0.47, 0.4, y);
  return [sx * (rx + d), y, cz - c * (rz + d) - pec - rinne];
};
/** Muskulöser Arm von der Schulter bis ins Handgelenk (Koordinaten des Schultergelenks). */
const armForm = (s, dick = 1) => (w, y, d = 0) => {
  const [rx, rz, cx, cz] = kurve([[0.062, 0.003, 0.003, -0.03, 0.004], [0.054, 0.036, 0.038, -0.026, 0.004], [0.03, 0.06, 0.063, -0.014, 0.003], [-0.01, 0.0705, 0.075, -0.003, 0], [-0.07, 0.066, 0.071, 0.003, 0], [-0.14, 0.057, 0.065, 0.003, 0], [-0.21, 0.05, 0.056, 0.001, 0], [-0.27, 0.0445, 0.047, 0, 0.002], [-0.32, 0.05, 0.05, 0.001, 0], [-0.37, 0.047, 0.046, 0, -0.001], [-0.43, 0.036, 0.038, 0, 0], [-0.475, 0.0255, 0.0315, 0, 0], [-0.505, 0.021, 0.0315, 0, 0], [-0.53, 0.0165, 0.034, 0, 0.002], [-0.555, 0.012, 0.03, 0, 0.002], [-0.565, 0.002, 0.003, 0, 0]], y);
  const k = y > -0.44 ? misch(1, dick, stufe(-0.5, -0.38, y)) : misch(1, dick, stufe(-0.5, -0.38, y)), v = cos(w), o = sin(w) * s, m = (dick - 0.75) * 2.4;
  const mus = m * (0.0085 * gl(y, -0.155, 0.062) * stufe(0.2, 1, v) + 0.0075 * gl(y, -0.12, 0.06) * stufe(0.1, 1, -v) + 0.004 * gl(y, -0.02, 0.05) * stufe(0, 1, o) - 0.0045 * gl(y, -0.1, 0.02) * stufe(0.1, 0.9, o) + 0.005 * gl(y, -0.33, 0.04) * stufe(0, 1, o * 0.7 + v * 0.7));
  return [s * cx + sin(w) * (rx * k + mus + d), y > 0 ? y * 0.78 : y, cz - v * (rz * k + mus + d)];
};
/** Gewichte des Arms bis in die Hand, damit das nackte Handgelenk geschlossen bleibt. */
const gewArmH = (K, s) => { const g = K.gewArm(s); return (x, y, z) => { const p = stufe(-0.485, -0.522, y), r = g(x, y, z); return [r[0], r[1] * (1 - p), r[2], r[3] * (1 - p), r[4], r[5] * (1 - p), s < 0 ? 'palmL' : 'palmR', p]; }; };
/** Geschlossener Mantel um eine Form P; falten(w, y) in Metern. zu = Radiusfaktor des umgeschlagenen Endes. */
const huelle = (P, y0, y1, nu, nv, { d = 0, falten = null, hell = null, saum = 0 } = {}) => flaeche(nu, nv, (u, v) => {
  const w = u * PI * 2, y = misch(y0, y1, saum ? Math.min(1, v * nv / (nv - 1)) : v), f = falten ? falten(w, y) : 0, p = P(w, y, (typeof d === 'function' ? d(w, y) : d) + f - (saum && v > 0.999 ? saum : 0)); return [...p, klemm((1 + f * 30) * (hell ? hell(w, y) : 1), 0.55, 1.25)];
});
/** Offene Bahn auf einer Form: Winkel von w0(y) bis w1(y). */
const bahn = (P, w0, w1, y0, y1, nu, nv, { d = 0, falten = null, hell = null, aussen = true } = {}) => {
  const g = flaeche(nu, nv, (u, v) => { const y = misch(y0, y1, v), w = misch(w0(y), w1(y), u), f = falten ? falten(w, y) : 0; return [...P(w, y, d + f), klemm((1 + f * 30) * (hell ? hell(w, y) : 1), 0.55, 1.25)]; }, { offen: true, dreh: false });
  return richtig(g, P(misch(w0((y0 + y1) / 2), w1((y0 + y1) / 2), 0.5), (y0 + y1) / 2), aussen ? 1 : -1);
};
/** Dreht eine offene Fläche so, dass sie vom Körper (Achse x = 0, z = 0) weg zeigt. */
function richtig(g, [x, , z], f = 1) {
  const N = g.attributes.normal.array, ix = g.index.array; let s = 0; for (let i = 0; i < N.length; i += 3) s += N[i] * x + N[i + 2] * z;
  if (s * f < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; } return g;
}
/** Aufgemaltes Vieleck (3 oder 4 Ecken [w, y]) knapp über einer Form: Tätowierungen, Trikotmuster, Zahlen. */
function fleck(P, e, d = 0.0009, n = 2) {
  const [A, B, C, D = C] = e, g = flaeche(n, n, (u, v) => { const q = (k) => misch(misch(A[k], B[k], u), misch(D[k], C[k], u), v); return [...P(q(0), q(1), d), 1]; }, { offen: true, dreh: false }), m = [0, 1].map((k) => e.reduce((s, p) => s + p[k], 0) / e.length), p = P(m[0], m[1], 0), q = P(m[0], m[1], 0.01);
  return richtig(g, [q[0] - p[0], 0, q[2] - p[2]]);
}
/** Strahl gegen eine Geometrie: nächster (nah) oder fernster Treffer als [Punkt, Normale]. */
function strahl(g, o, d, nah = true) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, H = g.attributes.hell?.array, ix = g.index.array; let best = null, bt = nah ? 1e9 : -1e9;
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (abs(det) < 1e-12) continue;
    const s = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < -1e-4 || u > 1.0001) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < -1e-4 || u + v > 1.0002) continue;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (t < 0 || (nah ? t >= bt : t <= bt)) continue;
    bt = t; const r = 1 - u - v, n = [0, 1, 2].map((k) => N[a + k] * r + N[b + k] * u + N[c + k] * v), l = Math.hypot(...n) || 1; best = [[o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n.map((k) => k / l), H ? H[ix[i]] * r + H[ix[i + 1]] * u + H[ix[i + 2]] * v : 1];
  }
  return best;
}
/** Abtaster für die Gesichtshaut: V(x, y, d) = Punkt vorn auf dem Gesicht, d davor. V.haut(x, y) = [Punkt, Normale, Schattierung]. */
const abtaster = (K, gesicht) => {
  const g = K.mitGesicht(gesicht, () => K.kopfhaut((x, y, z) => z < -0.01 && y > 0.03)), haut = (x, y) => strahl(g, [x, y, -0.4], [0, 0, 1]) || [[x, y, -0.06], [0, 0, -1], 1];
  const V = (x, y, d = 0) => { const t = haut(x, y); return t[0].map((c, i) => c + t[1][i] * d); }; V.haut = haut; return V;
};
/** Hautflicken an die Haut darunter angleichen: Schattierung mal Haut, Normale zum Anteil w(i) übernehmen. */
function angleichen(g, V, w) { const P = g.attributes.position, N = g.attributes.normal, H = g.attributes.hell; for (let i = 0; i < P.count; i++) { const k = w(i); if (k <= 0) continue; const [, n, h] = V.haut(P.getX(i), P.getY(i)), m = n.map((c, q) => misch([N.getX(i), N.getY(i), N.getZ(i)][q], c, k)), l = Math.hypot(...m) || 1; N.setXYZ(i, m[0] / l, m[1] / l, m[2] / l); H.setX(i, H.getX(i) * misch(1, h, k)); } return g; }
/** Weich umrissene Lippen, die der Mundform folgen (die Grundlippe trägt dann Hautfarbe). */
function lippen(b, V, { breit = 0.0245, oben = 0.0082, unten = 0.0096 } = {}) {
  const g = richtig(flaeche(24, 10, (u, v) => { const t = u * 2 - 1, q = 1 - v * 2, f = Math.max(0, 1 - t * t) ** 0.62, y = 0.1018 + 0.0008 * t * t + (q > 0 ? q * oben * f * (1 - 0.16 * gl(t, 0, 0.13)) : q * unten * f); return [...V(t * breit, y, 0.0005), abs(q) > 0.95 ? 0.95 : 1]; }, { offen: true, dreh: false }), [0, 0, -1]);
  b.add('head', 'mund', 'lippe', angleichen(g, V, () => 1));
}
/** Braue: f(t) → [x, y] von innen nach außen, breite(t). s = Seite. */
function braue(b, V, s, f, breite, { n = 170, lang = 0.0062, farbe = 'braue', dick = 0.0006, d = 0.0008 } = {}) {
  const g = flaeche(10, 2, (u, v) => { const [x, y] = f(u), p = V(s * x, y + (v - 0.5) * breite(u) * (0.4 + 0.6 * stufe(0, 0.22, u)), d); return [...p, 0.75]; }, { offen: true, dreh: false }); richtig(g, [0, 0, -1]);
  b.add('head', farbe, 'haar', g, fell(g, { n, lang, dick, neig: [s * 1.5, 0.3, 0.15], streu: 0.12, saat: 9 + s, wurzel: 0.7, spitze: 1.05 }));
}
/** Lidfalte rund um das Auge: vom Lidrand auf dem Augapfel weich in die Gesichtshaut. auf/zu = Öffnung oben/unten in Metern, schraeg = Außenwinkel höher. */
function augenlider(b, V, gesicht, { auf = 0.0027, zu = 0.0025, schraeg = 0.0004, rand = 0.42 } = {}) {
  for (const s of [-1, 1]) {
    const [ax, ay, az, ar] = AUGE, o = gesicht(s * ax, ay, az), g = flaeche(22, 6, (u, v) => {
      const w = u * PI * 2, c = cos(w), h = sin(w), ix = c * 0.0109, iy = h * (h > 0 ? auf : zu) * (1 - 0.25 * c * c) + schraeg * c * s, k = v ** 1.25, dx = misch(ix, c * 0.0245, k), dy = misch(iy, h * (h > 0 ? 0.0165 : 0.021), k);
      const R = ar + 0.0017 + 0.0014 * stufe(0, 0.4, v), q = R * R - dx * dx - dy * dy, zk = q > 0 ? o[2] - Math.sqrt(q) : 1, zh = V(o[0] + dx, o[1] + dy, v > 0.99 ? 0.0001 : 0.0005)[2], m = Math.max(0, 0.006 - abs(zk - zh)) / 0.006;
      return [o[0] + dx, o[1] + dy, v > 0.99 ? zh : Math.min(zk, zh) - m * m * 0.0015, v < 0.01 ? rand : v < 0.2 ? 0.8 : 1 - (h > 0 ? 0.16 : 0.07) * gl(v, 0.55, 0.2)];
    }, { dreh: false }); richtig(g, [0, 0, -1]); b.add('head', 'haut', 'haut', angleichen(g, V, (i) => [0, 0, 0, 0.1, 0.5, 0.9, 1][Math.floor(i / 22)] ?? 1));
  }
}
/** Ohren mit Leiste, Gegenleiste und Läppchen; decken die einfachen Ohren der Grundfigur ab. */
function ohren(b, gesicht, { k = 1, stein = null } = {}) {
  for (const s of [-1, 1]) {
    const [x0] = gesicht(s * 0.0735, 0.152, 0.016), M = (g) => xf(g, x0, 0.153, 0.017, 0.14, s * 0.36, -s * 0.06, k, k, k), R = (a) => [0.0185 * (1 + 0.12 * sin(a)), 0.031];
    b.add('head', 'haut', 'haut', M(flaeche(14, 7, (u, v) => { const a = u * PI * 2, [rz, ry] = R(a), q = [0.72, 1, 1.04, 0.98, 0.86, 0.72, 0.4, 0][Math.round(v * 7)], x = [-0.012, -0.004, 0.0035, 0.0075, 0.0062, 0.003, 0.0012, 0.001][Math.round(v * 7)], y = sin(a) * ry * q; return [s * (x + 0.002 * (sin(a) < -0.7 ? -1 : 0)), y - (sin(a) < -0.6 ? 0.003 : 0), cos(a) * rz * q * (sin(a) < 0 ? 1 - 0.28 * sin(a) * sin(a) : 1), [0.8, 0.9, 1, 1.05, 0.9, 0.72, 0.5, 0.42][Math.round(v * 7)]]; })));
    b.add('head', 'haut', 'haut', M(rohr([[s * -0.001, 0.021, -0.003], [s * 0.003, 0.0135, 0.0055], [s * 0.0042, 0.002, 0.0085], [s * 0.0038, -0.0095, 0.006], [s * 0.001, -0.017, -0.003], [s * -0.004, -0.019, -0.008]], 0.0026, 8, 4)), M(sph(0.0045, s * 0.0005, -0.004, -0.0125, 0.9, 1.7, 1.1, 6, 4)), M(sph(0.0095, s * -0.001, -0.0265, -0.001, 0.55, 0.9, 1, 8, 5)));
    if (stein) { const q = M(xf(dreh([[0.0001, 0], [0.0036, 0.0], [0.0042, 0.0012], [0.0026, 0.0026], [0.0001, 0.0027]], 8), s * 0.0055, -0.027, -0.001, 0, 0, -s * PI / 2)); b.add('head', stein, 'eis', q); b.add('head', 'silber', 'chrom', M(ring(0.0043, 0.0007, s * 0.0058, -0.027, -0.001, 0, PI / 2, 0, 1, 1, 1, 12, 4))); }
  }
}
/** Bartschatten als weich auslaufende dunklere Haut rund um den Mund. aussen(a) → [x, y], a = 0 rechts, PI/2 oben. */
function bartschatten(b, V, { dunkel = 0.5, stoppeln = 420, oben = 0.0205, unten = 0.047, breit = 0.036, lang = 0.0022, farbe = 'haar' } = {}) {
  const g = flaeche(44, 7, (u, v) => { const a = u * PI * 2, c = cos(a), h = sin(a), e = (q, p) => Math.sign(q) * abs(q) ** p, i = [e(c, 0.8) * 0.0262, 0.1015 + e(h, 0.8) * (h > 0 ? 0.0118 : 0.0155)], o = [e(c, 0.72) * (breit - 0.004 * Math.max(0, h)), 0.1015 + e(h, 0.72) * (h > 0 ? oben : unten)], p = V(misch(i[0], o[0], v), misch(i[1], o[1], v), v === 0 || v === 1 ? 0.0001 : 0.0005); return [...p, 1 - (1 - dunkel) * stufe(0, 0.3, v) * stufe(1, 0.62, v)]; }, { dreh: false }); richtig(g, [0, 0, -1]); angleichen(g, V, () => 1);
  b.add('head', 'haut', 'haut', g); b.add('head', farbe, 'haar', fell(g, { n: stoppeln, lang, dick: 0.00045, neig: [0, -1.1, 0], saat: 5, wurzel: 0.8, spitze: 1.1, filter: (x, y) => y < 0.0835 || abs(x) > 0.026 || y > 0.1155 }));
}
/** Hautfalte als dunkler, weich auslaufender Strich. */
function hautfalte(b, V, pts, breite = 0.004, dunkel = 0.72) { const n = 8, g = flaeche(4, n, (u, v) => { const [x, y] = kurve(pts.map((p, i) => [i, ...p]), v * (pts.length - 1)), e = sin(v * PI); return [...V(x, y + (u - 0.5) * breite, 0.0003 + 0.0002 * abs(u - 0.5)), 1 - (1 - dunkel) * e * (1 - abs(u - 0.5) * 2)]; }, { offen: true, dreh: false }); b.add('head', 'haut', 'haut', angleichen(richtig(g, [0, 0, -1]), V, () => 1)); }
/** Schmale, gewölbte Haarsträhne entlang Punkten; n = Normale je Punkt. */
function straehne(pts, nor, breite, hoch, ton = 1, anfang = 0.12) {
  const m = pts.length - 1; return flaeche(4, m, (u, v) => {
    const i = Math.round(v * m), p = pts[i], a = pts[Math.max(0, i - 1)], c = pts[Math.min(m, i + 1)], n = nor[i], t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let q = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]; const l = Math.hypot(...q) || 1; q = q.map((k) => k / l);
    const w = u * PI * 2, e = v < 0.001 ? anfang : v > 0.999 ? 0.12 : 0.55 + 0.45 * sin(v * PI), x = cos(w) * breite * 0.5 * e, h = sin(w) * hoch * e; return [p[0] + q[0] * x + n[0] * h, p[1] + q[1] * x + n[1] * h, p[2] + q[2] * x + n[2] * h, ton * (0.72 + 0.4 * (sin(w) * 0.5 + 0.5))];
  });
}
/** Hosenboden und zwei Beine. tab je Bein [y, rx, rz, cz]; unten = Saumhöhe. */
const JEANS = [[0.05, 0.07, 0.09, 0.004], [0.0, 0.083, 0.1, 0.003], [-0.07, 0.095, 0.106, 0], [-0.17, 0.09, 0.097, -0.002], [-0.3, 0.079, 0.084, -0.003], [-0.41, 0.069, 0.073, -0.002], [-0.5, 0.068, 0.073, 0.004], [-0.6, 0.067, 0.073, 0.007], [-0.7, 0.067, 0.074, 0.003], [-0.78, 0.07, 0.08, -0.002], [-0.85, 0.075, 0.094, -0.012]];
function hose(b, K, farbe, ob, { tab = JEANS, unten = -0.845, falten = 1, saat = 21, hell = null, weit = 0, nv = 24, nu = 14 } = {}) {
  b.add('hips', farbe, ob, gewichte(K.stoffrohr([[0.03, 0.163, 0.113, 0, 0.002], [-0.03, 0.17, 0.118, 0, 0.004], [-0.07, 0.156, 0.108, 0, 0.004], [-0.1, 0.094, 0.086, 0, 0.004], [-0.122, 0.042, 0.056, 0, 0.004], [-0.128, 0.002, 0.004, 0, 0.004]], 26, 9, () => 0.003, 8), (x, y) => { const k = stufe(0.04, 0.16, abs(x)) * stufe(0.0, -0.12, y) * 0.5; return ['hips', 1 - k, x < 0 ? 'legL' : 'legR', k]; }));
  for (const [n, s] of SEITEN) {
    const P = (w, y, d = 0) => { const [rx, rz, cz] = kurve(tab, y); return [sin(w) * (rx + d), y, cz - cos(w) * (rz + d)]; };
    b.add('leg' + n, farbe, ob, gewichte(huelle(P, 0.05, unten, nu, nv, { d: weit, saum: 0.02, hell, falten: (w, y) => falten * K.falte(w, y, saat + s) * (0.0028 + 0.0075 * gl(y, -0.43, 0.085) + 0.007 * gl(y, unten + 0.05, 0.05) + 0.005 * gl(y, -0.03, 0.06)) * stufe(unten, unten + 0.02, y) }), K.gewBein(s)));
  }
}
const jeansHell = (w, y) => 1 + 0.2 * gl(y, -0.22, 0.13) * stufe(0.2, 0.9, cos(w)) + 0.12 * gl(y, -0.45, 0.06) * stufe(0.2, 0.9, cos(w)) - 0.12 * stufe(-0.78, -0.85, y);
/** Gesäßtaschen und Nähte einer Jeans. */
function jeansTaschen(b, faden) {
  for (const s of [-1, 1]) { const x = s * 0.078, z = 0.126 - x * x * 1.2, t = [[x - 0.044, 0.0], [x + 0.044, 0.0], [x + 0.04, -0.075], [x, -0.1], [x - 0.04, -0.075]]; b.add('hips', 'hose', 'stoff', gewichte(xf(platte(form(t), 0.006, 0.002), 0, 0.005, z - 0.004, 0.06, s * 0.22 * 0, 0), () => ['hips', 0.7, s < 0 ? 'legL' : 'legR', 0.3])); b.add('hips', faden, 'stoff', gewichte(rohr([[x - 0.038, -0.02, z + 0.007], [x, -0.036, z + 0.0065], [x + 0.038, -0.02, z + 0.007]], 0.0011, 8, 4), () => ['hips', 0.7, s < 0 ? 'legL' : 'legR', 0.3])); }
}
/** Gürtel aus Leder mit Schlaufen. */
function ledergurt(b, farbe, { h = 0.036, y = 0.012, rx = 0.186, rz = 0.138, bogen = PI } = {}) { // bogen < PI: nur das Stück, das in der Jackenöffnung zu sehen ist
  b.add('hips', farbe, 'leder', richtig(flaeche(bogen < PI ? 10 : 30, 3, (u, v) => { const a = (u * 2 - 1) * bogen, d = v === 0 || v === 1 ? -0.008 : 0; return [sin(a) * (rx + d), y + h / 2 - v * h, 0.004 - cos(a) * (rz + d), 1]; }, { offen: bogen < PI, dreh: bogen < PI ? false : null }), bogen < PI ? [0, 0, -1] : [0, 0, 0]));
  if (bogen === PI) for (const a of [0.55, 1.5, 2.5, -0.55, -1.5, -2.5]) b.add('hips', 'hose', 'stoff', box(0.012, h + 0.01, 0.006, sin(a) * rx, y, 0.004 - cos(a) * rz, 0, -a, 0));
}
const nackteArme = (b, K, dick, bis = 0.062, handDicke = 1) => { for (const [n, s] of SEITEN) { b.add('arm' + n, 'haut', 'haut', gewichte(huelle(armForm(s, dick), bis, -0.565, 16, 28), gewArmH(K, s))); K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: handDicke }); } };
const amKragen = (x, y) => { const k = stufe(0.46, 0.53, y) * 0.75; return ['torso', 1 - k, 'head', k]; };

// ---------- 1. Der Stein ----------
const KOPF_STEIN = [[0.33, 1.0], [0.26, 1.0], [0.2, 1.01], [0.165, 1.03], [0.135, 1.05], [0.1, 1.11], [0.075, 1.16], [0.045, 1.21], [0.0, 1.27], [-0.05, 1.22]];
const gesichtStein = (x, y, z) => {
  const [k] = kurve(KOPF_STEIN, y), v = stufe(-0.03, -0.075, z), kinn = gl(y, 0.062, 0.022) * v, nase = gl(x, 0, 0.022) * gl(y, 0.13, 0.016) * stufe(-0.085, -0.1, z), hb = gl(x, 0.034, 0.022) * gl(y, 0.19, 0.012) * v;
  return [x * (k + 0.16 * nase + 0.1 * kinn - 0.05 * gl(y, 0.14, 0.016) * stufe(0.035, 0.06, abs(x))), y - 0.004 * stufe(0.105, 0.055, y) * v + 0.0045 * hb, (z - 0.012) * (1 + 0.16 * stufe(0.05, 0.0, y)) + 0.012 - 0.004 * kinn - 0.003 * gl(y, 0.187, 0.01) * v - 0.001 * hb];
};
function stein(b, K) {
  const P = rumpfForm([[0.52, 0.074, 0.072, 0.012], [0.482, 0.094, 0.08, 0.012], [0.455, 0.158, 0.094, 0.012], [0.418, 0.2, 0.108, 0.01], [0.36, 0.205, 0.125, 0.006], [0.28, 0.2, 0.13, 0], [0.15, 0.172, 0.116, 0], [0.05, 0.16, 0.108, 0], [-0.03, 0.164, 0.112, 0.002], [-0.08, 0.172, 0.12, 0.004]], { brust: 0.024 });
  b.add('torso', 'haut', 'haut', gewichte(huelle(P, 0.5, 0.22, 32, 11, { falten: (w, y) => -0.007 * stufe(0.45, 0.468, y) }), K.gewTorso)); nackteArme(b, K, 1.12, 0.062, 1.1);
  // ärmelloser Rollkragen: Vorder- und Rückenbahn mit tief ausgeschnittenen Armlöchern
  const falten = (w, y) => K.falte(w, y, 3) * (0.0012 + 0.004 * gl(y, 0.04, 0.09)), sp = (y) => PI / 2 - (y > 0.27 ? 0.98 * stufe(0.27, 0.38, y) * stufe(0.485, 0.45, y) : 0) + 0.01;
  for (const m of [0, PI]) {
    b.add('torso', 'shirt', 'stoff', gewichte(bahn(P, (y) => m - sp(y), (y) => m + sp(y), 0.492, -0.075, 16, 22, { d: 0.0045, falten, hell: (w, y) => 1 - 0.3 * gl(y, 0.262, 0.02) * stufe(0.3, 0.8, cos(w)) - 0.25 * gl(sin(w) * 0.2, 0, 0.012) * stufe(0.2, 0.26, y) * stufe(0.4, 0.36, y) * stufe(0.3, 0.8, cos(w)) }), K.gewTorso));
    for (const s of [-1, 1]) b.add('torso', 'shirt', 'stoff', gewichte(rohr(Array.from({ length: 12 }, (_, i) => { const y = misch(0.482, 0.262, i / 11); return P(m + s * (sp(y) - 0.01), y, 0.004); }), 0.0042, 20, 5), K.gewTorso));
  }
  b.add('torso', 'shirt', 'stoff', gewichte(flaeche(28, 9, (u, v) => { const w = u * PI * 2, r = 0.0785 + 0.0045 * sin(v * PI) + (v > 0.8 ? (v - 0.8) * 0.05 : 0), rip = 0.0006 * cos(w * 28); return [sin(w) * (r + rip), 0.524 - v * 0.062 - 0.02 * cos(w) * (1 - v), 0.012 - cos(w) * (r * 0.99 + rip), v < 0.01 ? 0.6 : 0.95 + rip * 150]; }), amKragen));
  // Silberkette über dem Rollkragen
  b.add('torso', 'silber', 'metall', gewichte(flaeche(6, 150, (u, v) => { const w = v * PI * 2, vo = Math.max(0, cos(w)) ** 1.4, y = 0.466 - 0.092 * vo, a = u * PI * 2 + v * 170, r = 0.0021 * (1 + 0.38 * sin(a * 2 + v * 40)), p = P(w, y, 0.0075 + cos(a) * r); return [p[0], p[1] + sin(a) * r * 1.3, p[2], 0.72 + 0.4 * sin(u * PI * 2) * 0.5 + 0.25 * (Math.round(v * 150) % 2)]; }, { dreh: false }), K.gewTorso));
  // Tätowierung: Sonne auf der Schulter, Zackenbänder am Oberarm, Speerspitzen bis zur Brust
  const A = armForm(-1, 1.12), M0 = -PI / 2, ink = (...e) => b.add('armL', 'tinte', 'haut', gewichte(fleck(A, e), K.gewArm(-1))), W = (x) => M0 + x / 0.07;
  const band = (y, h) => { for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, c = (i + 1) / 14 * PI * 2; ink([a, y], [c, y], [c, y - h], [a, y - h]); } }, zack = (y, h, n, f = 1) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = (i + 0.92) / n * PI * 2; ink([a, y], [c, y], [(a + c) / 2, y - h * f]); } };
  band(-0.212, 0.007); zack(-0.206, 0.019, 14, -1); band(-0.171, 0.004); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, h = 0.24; ink([a - h, -0.151], [a, -0.135], [a + h, -0.151], [a, -0.167]); } band(-0.13, 0.004); zack(-0.124, 0.022, 10, -1);
  const pol = (r, a) => [W(-r * sin(a)), -0.032 + r * cos(a)]; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, q = PI / 12; ink(pol(0.0, a), pol(0.013, a - q), pol(0.013, a + q)); ink(pol(0.018, a - q), pol(0.018, a + q), pol(0.022, a + q), pol(0.022, a - q)); ink(pol(0.027, a - q * 0.85), pol(0.027, a + q * 0.85), pol(i % 2 ? 0.044 : 0.056, a)); }
  const T = (...e) => b.add('torso', 'tinte', 'haut', gewichte(fleck(P, e), K.gewTorso)); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const y = 0.415 - i * 0.026, w = -1.2 + r * 0.2 + i * 0.015; T([w, y], [w, y - 0.021], [w + 0.17, y - 0.0105]); }
  for (const w of [-1.24, -0.6]) for (let i = 0; i < 5; i++) { const y = 0.418 - i * 0.026; T([w, y], [w + 0.03, y], [w + 0.045, y - 0.026], [w + 0.015, y - 0.026]); }
  // Jeans, Gürtel, Bauchtasche, Stiefel
  hose(b, K, 'hose', 'stoff', { hell: jeansHell }); jeansTaschen(b, 'faden'); ledergurt(b, 'gurt'); for (const [, s] of SEITEN) K.stiefelpaar(b, s);
  const bt = (g) => gewichte(g, () => ['hips', 1]); b.add('hips', 'tasche', 'cordura', bt(kissen(0.215, 0.105, 0.055, 0.0, -0.012, -0.142, 0, 0, 0, { e: 0.42, knitter: 0.003, nu: 22, nv: 11 })), bt(kissen(0.15, 0.06, 0.022, 0, -0.024, -0.17, 0, 0, 0, { e: 0.35, knitter: 0.002, nu: 18, nv: 7 })));
  b.add('hips', 'silber', 'metall', bt(rohr([[-0.09, 0.018, -0.158], [0, 0.022, -0.171], [0.09, 0.018, -0.158]], 0.0022, 12, 5)), bt(box(0.006, 0.022, 0.003, 0.084, 0.007, -0.163, 0.1, 0, 0.2)), bt(rohr([[-0.06, 0.0, -0.181], [0, 0.002, -0.184], [0.06, 0.0, -0.181]], 0.0016, 8, 4)));
  // Kopf: blanke Glatze, Bartschatten, die berühmte Braue
  K.kopf(b, { haare: 0, bart: 0, brauen: 0, gesicht: gesichtStein, saat: 3 }); const V = abtaster(K, gesichtStein); lippen(b, V);
  braue(b, V, -1, (t) => [0.011 + t * 0.044, 0.1805 + 0.004 * sin(t * 2.6) - t * t * 0.004], (t) => 0.0066 * (1 - 0.55 * t));
  braue(b, V, 1, (t) => [0.0125 + t * 0.045, 0.187 + 0.0165 * sin(Math.min(1, t * 1.3) * PI * 0.5) - 0.011 * stufe(0.55, 1.05, t)], (t) => 0.0068 * (1 - 0.55 * t));
  for (let i = 0; i < 3; i++) hautfalte(b, V, [[0.004, 0.211 + i * 0.01], [0.022, 0.2155 + i * 0.0105], [0.042, 0.2165 + i * 0.01], [0.056, 0.21 + i * 0.009]], 0.0055, 0.66); // Stirnfalten über der Braue
  bartschatten(b, V, { dunkel: 0.42, stoppeln: 520 }); augenlider(b, V, gesichtStein, { auf: 0.0026, zu: 0.0024 }); ohren(b, gesichtStein);
}


// ---------- Bauteile für Jacken, Brille, Haar ----------
/** Offene Jacke: Mantel von einer Vorderkante über den Rücken zur anderen. kante(y) = halber Öffnungswinkel. */
function jacke(b, K, P, farbe, ob, { kante, y0 = 0.478, y1 = -0.1, d = 0.014, falten = null, hell = null, nu = 28, nv = 16, rand = farbe, randOb = ob, dick = 0.0055 } = {}) {
  b.add('torso', farbe, ob, gewichte(flaeche(nu, nv, (u, v) => { const y = misch(y0, y1, v), k = kante(y), w = misch(k, PI * 2 - k, u), f = falten ? falten(w, y) : 0; return [...P(w, y, d + f), klemm((1 + f * 26) * (hell ? hell(w, y) : 1), 0.55, 1.25)]; }, { offen: true, dreh: true }), K.gewTorso));
  for (const s of [-1, 1]) b.add('torso', rand, randOb, gewichte(rohr(Array.from({ length: 12 }, (_, i) => { const y = misch(y0, y1, i / 11); return P(s * kante(y), y, d - 0.003); }), dick, 16, 5), K.gewTorso));
  b.add('torso', rand, randOb, gewichte(flaeche(nu, 4, (u, v) => { const w = u * PI * 2, a = v * PI * 2, f = falten ? falten(w, y1) : 0, k = kante(y1), zu = abs(Math.atan2(sin(w), cos(w))) < k ? -0.02 : 0; const p = P(w, y1 + 0.012 + sin(a) * 0.017, d + f + cos(a) * 0.004 + zu); return [...p, 0.95]; }), K.gewTorso));
}
/** Ärmel über dem Arm, am Handgelenk offen mit Bündchen. */
function aermel(b, K, farbe, ob, { dick = 1.1, d = 0.007, bis = -0.492, weit = 0.011, falten = 1, nv = 23, hell = null } = {}) {
  for (const [n, s] of SEITEN) b.add('arm' + n, farbe, ob, gewichte(huelle(armForm(s, dick), 0.066, bis, 16, nv, { saum: 0.011, hell, d: (w, y) => d + weit * stufe(-0.36, -0.47, y) - (y > 0.045 ? d : 0), falten: (w, y) => falten * K.falte(w, y, 11 + s) * (0.0022 + 0.0075 * gl(y, -0.28, 0.075) + 0.005 * gl(y, -0.43, 0.05) + 0.003 * gl(y, -0.05, 0.05)) }), K.gewArm(s)));
}
/** Reißverschluss oder Naht als Band auf einer Form; pts = [[w, y], …]. */
function band(P, pts, breite, d, { n = 26, zahn = false } = {}) {
  const A = Array.from({ length: n + 1 }, (_, i) => kurve(pts.map((p, k) => [k, ...p]), i / n * (pts.length - 1)));
  const g = flaeche(2, n, (u, v) => { const i = Math.round(v * n), a = A[Math.max(0, i - 1)], c = A[Math.min(n, i + 1)], m = P(...A[i], d + (u === 0.5 ? 0.0012 : 0)), p = P(...a, d), q = P(...c, d), o = P(...A[i], d + 0.01), t = [0, 1, 2].map((k) => q[k] - p[k]), r = [0, 1, 2].map((k) => o[k] - m[k]); let x = [t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]]; const l = Math.hypot(...x) || 1; x = x.map((k) => k / l * breite * (u - 0.5)); return [m[0] + x[0], m[1] + x[1], m[2] + x[2], zahn ? (i % 2 ? 0.6 : 1.1) : 1]; }, { offen: true, dreh: false });
  const e = A[n >> 1], a = P(...e, 0), c = P(...e, 0.01); return richtig(g, [c[0] - a[0], 0, c[2] - a[2]]);
}
/** Eckige Sonnenbrille mit gewölbten, undurchsichtigen Gläsern. */
function sonnenbrille(b, gesicht, { x = 0.0345, y = 0.1665, w = 0.0275, h = 0.0185, z = -0.1, rund = 7, e = 0.45, glaeser = true } = {}) {
  const Z = (q) => z + rund * q * q, sig = (q, p) => Math.sign(q) * abs(q) ** p, R = (a, k, s) => [s * (x + sig(cos(a), e) * w * k), y + sig(sin(a), e) * h * k * (1 - 0.1 * (cos(a) < 0 && sin(a) < 0 ? 1 : 0))];
  for (const s of [-1, 1]) {
    if (glaeser) b.add('head', 'glas', 'lack', richtig(flaeche(20, 3, (u, v) => { const [px, py] = R(u * PI * 2, v, s); return [px, py, Z(px) - 0.003 * (1 - v * v), 1]; }, { dreh: false }), [0, 0, -1]));
    b.add('head', 'gestell', 'lack', flaeche(24, 4, (u, v) => { const a = u * PI * 2, c = v * PI * 2, [px, py] = R(a, 1 + 0.055 * cos(c) * 1.4, s); return [px, py, Z(px) + sin(c) * 0.0026, 1]; }));
    const [tx] = gesicht(s * 0.0775, 0.17, 0.0), ex = s * (x + w); b.add('head', 'gestell', 'lack', rohr([[ex, y + h * 0.62, Z(ex) + 0.001], [s * (abs(tx) - 0.002), y + h * 0.6, Z(ex) + 0.02], [s * (abs(tx) + 0.0035), y + h * 0.55, -0.01], [s * (abs(tx) + 0.004), y + 0.004, 0.02]], 0.0024, 10, 5));
  }
  b.add('head', 'gestell', 'lack', rohr([[-(x - w) - 0.001, y + 0.004, Z(0.006)], [0, y + 0.0085, z - 0.002], [x - w + 0.001, y + 0.004, Z(0.006)]], 0.0024, 8, 6));
}
/** Haarkappe als geschlossene Grundfläche plus Spitzen. */
function haarkappe(b, K, gesicht, test, dicke, { n = 500, lang = 0.01, dick = 0.0016, neig = [0, 0.4, 0], streu = 0.3, ton = 0.62, farbe = 'haar', saat = 4, ob = 'haar', wurzel = 0.6, spitze = 1.2 } = {}) {
  const g = K.mitGesicht(gesicht, () => K.kopfhaut(test, dicke)), H = g.attributes.hell; for (let i = 0; i < H.count; i++) H.setX(i, ton); b.add('head', farbe, ob, g);
  if (n) b.add('head', farbe, 'haar', fell(g, { n, lang, dick, neig, streu, saat, wurzel, spitze })); return g;
}
/** Haaransatz als Höhenwinkel über dem Azimut (0 = vorn): Stirn, Geheimratsecke, Schläfe, Kotelette, Ohr, Nacken. */
const ANSATZ = [[0, 0.45], [0.3, 0.46], [0.6, 0.47], [0.85, 0.34], [1.05, 0.16], [1.2, -0.1], [1.32, -0.3], [1.44, -0.3], [1.54, 0.02], [1.8, 0.1], [2.05, -0.1], [2.3, -0.5], [2.7, -0.72], [PI, -0.76]];
/** Glatte, geschlossene Haarfläche über der Kopfhaut: von der Scheitelhöhe bis zum Ansatz, am Rand auslaufend. dicke(x, y, z, v) in Metern. */
function haarflaeche(b, K, gesicht, dicke, { ansatz = ANSATZ, oben = PI / 2, n = 400, lang = 0.01, dick = 0.0016, neig = [0, 0.4, 0], streu = 0.3, ton = 0.65, ob = 'haar', farbe = 'haar', wurzel = 0.65, spitze = 1.2, nu = 34, nv = 10, filter = null } = {}) {
  const h = K.mitGesicht(gesicht, () => K.kopfhaut((x, y) => y > 0.02)), C = [0, 0.185, 0.008], g = flaeche(nu, nv, (u, v) => {
    const w = u * PI * 2, a = w > PI ? PI * 2 - w : w, e = misch(oben, kurve(ansatz, a)[0], v), d = [sin(w) * cos(e), sin(e), -cos(w) * cos(e)], q = strahl(h, C, d, false); if (!q) return [...C, 1]; const [p, N] = q, k = dicke(p[0], p[1], p[2], v) * (v > 0.99 ? 0.12 : 1);
    return [p[0] + N[0] * k, p[1] + N[1] * k, p[2] + N[2] * k, ton * (v > 0.99 ? 1.15 : 1)];
  });
  b.add('head', farbe, ob, g); if (n) b.add('head', farbe, 'haar', fell(g, { n, lang, dick, neig, streu, saat: 4, wurzel, spitze, filter })); return g;
}
/** Form, deren Oberkante vorn um tief absinkt (Halsausschnitt). */
const mitAusschnitt = (P, tief, hoch = 0.474) => (w, y, d) => P(w, y - tief * Math.max(0, cos(w)) ** 2.5 * stufe(hoch - 0.085, hoch, y), d);
/** Haut am Halsansatz und Kragenring entlang der Oberkante einer Form. */
function ausschnitt(b, K, P, farbe, ob, { y = 0.474, dick = 0.0042, d = 0.004 } = {}) {
  b.add('torso', 'haut', 'haut', gewichte(huelle(P, 0.496, 0.42, 22, 5, { d: (w, h) => -0.003 - 0.022 * stufe(0.466, 0.496, h) }), K.gewTorso));
  b.add('torso', farbe, ob, gewichte(flaeche(26, 6, (u, v) => { const a = v * PI * 2, p = P(u * PI * 2, y, d + cos(a) * dick); return [p[0], p[1] + sin(a) * dick * 2, p[2], 0.95]; }), K.gewTorso));
}
/** Hemd oder Shirt, das in der Jackenöffnung zu sehen ist. */
const einsatz = (b, K, P, farbe, ob, { w = 1.0, y0 = 0.462, y1 = -0.08, d = 0.004, falten = null, hell = null, nu = 14, nv = 18 } = {}) => b.add('torso', farbe, ob, gewichte(bahn(P, () => -w, () => w, y0, y1, nu, nv, { d, falten, hell }), K.gewTorso));

// ---------- 2. Stahl-Toni ----------
const KOPF_TONI = [[0.33, 0.98], [0.26, 0.99], [0.2, 1.0], [0.165, 1.03], [0.142, 1.06], [0.115, 1.06], [0.09, 1.13], [0.07, 1.16], [0.045, 1.18], [0.0, 1.24], [-0.05, 1.2]];
const gesichtToni = (x, y, z) => {
  const [k] = kurve(KOPF_TONI, y), v = stufe(-0.03, -0.075, z), kinn = gl(y, 0.062, 0.02) * v, X = abs(x), hohl = gl(X, 0.05, 0.014) * gl(y, 0.112, 0.014) * v, joch = gl(X, 0.052, 0.014) * gl(y, 0.146, 0.01) * v;
  return [x * (k + 0.14 * kinn - 0.07 * hohl + 0.02 * joch - 0.05 * gl(y, 0.14, 0.016) * stufe(0.035, 0.06, X)), y - 0.007 * stufe(0.105, 0.055, y) * v, (z - 0.012) * (1 + 0.14 * stufe(0.05, 0.0, y)) + 0.012 - 0.007 * kinn * gl(x, 0, 0.03) + 0.0045 * hohl - 0.002 * joch + 0.0028 * gl(X, 0, 0.024) * gl(y, 0.102, 0.009) * v - 0.004 * gl(y, 0.189, 0.01) * v + 0.0015 * gl(X, 0, 0.004) * gl(y, 0.064, 0.012) * v];
};
const BREIT = [[0.52, 0.074, 0.072, 0.012], [0.482, 0.094, 0.08, 0.012], [0.455, 0.158, 0.094, 0.012], [0.418, 0.2, 0.108, 0.01], [0.36, 0.206, 0.126, 0.006], [0.28, 0.2, 0.13, 0], [0.15, 0.176, 0.118, 0], [0.05, 0.166, 0.112, 0], [-0.03, 0.17, 0.116, 0.002], [-0.1, 0.18, 0.126, 0.004], [-0.17, 0.19, 0.135, 0.004]];
function toni(b, K) {
  const P = rumpfForm(BREIT, { brust: 0.018 }), kante = (y) => 0.3 + 0.42 * stufe(0.12, 0.42, y) - 0.05 * stufe(0.05, -0.1, y);
  const H = mitAusschnitt(P, 0.018); einsatz(b, K, H, 'shirt', 'stoff', { w: 1.05, y0: 0.474, falten: (w, y) => K.falte(w, y, 5) * 0.0022, hell: (w, y) => 1 - 0.14 * gl(y, 0.262, 0.02) * stufe(0.6, 0.9, cos(w)) });
  ausschnitt(b, K, H, 'shirt', 'stoff');
  // Lederjacke: offener Körper, breites Revers, Umlegekragen, Schulterklappen, Reißverschlüsse, Gürtel
  jacke(b, K, P, 'leder', 'leder', { kante, d: 0.015, y1: -0.09, falten: (w, y) => K.falte(w, y, 3) * (0.0022 + 0.006 * gl(y, 0.02, 0.09) + 0.003 * gl(y, 0.33, 0.08)) });
  aermel(b, K, 'leder', 'leder', { dick: 1.12, d: 0.009, falten: 1.1 }); for (const [, s] of SEITEN) K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: 1.08 });
  for (const [n, s] of SEITEN) {
    b.add('arm' + n, 'haut', 'haut', gewichte(huelle(armForm(s, 1.05), -0.46, -0.565, 14, 6), gewArmH(K, s)));
    const br = (v) => 0.5 * stufe(0, 0.16, v) * (v > 0.25 && v < 0.3 ? 0.7 : 1) * (1 - stufe(0.35, 1, v)) + 0.02, revers = flaeche(4, 11, (u, v) => { const y = misch(0.462, 0.17, v), k = kante(y); return [...P(s * (k - 0.03 + u * br(v)), y - u * 0.012, 0.0225 + 0.007 * sin(u * PI * 0.8) + 0.004 * u), 1.02 + 0.22 * u]; }, { offen: true, dreh: false }); b.add('torso', 'leder', 'leder', gewichte(doppelt(richtig(revers, [0, 0, -1])), K.gewTorso));
    b.add('torso', 'leder', 'lack', gewichte(rohr(Array.from({ length: 13 }, (_, i) => { const v = 0.02 + i / 12 * 0.95, y = misch(0.462, 0.17, v); return P(s * (kante(y) - 0.03 + br(v)), y - 0.012, 0.0285); }), 0.003, 16, 4), K.gewTorso));
    b.add('torso', 'niete', 'chrom', gewichte(niet(0.0055, P(s * (kante(0.37) + 0.29), 0.374, 0.0345), [s * 0.5, 0.1, -1]), K.gewTorso), gewichte(niet(0.0055, P(s * (kante(0.42) + 0.27), 0.423, 0.0345), [s * 0.5, 0.2, -1]), K.gewTorso));
    b.add('torso', 'niete', 'metall', gewichte(band(P, [[s * (kante(0.17) + 0.02), 0.17], [s * (kante(0.05) + 0.02), 0.05], [s * (kante(-0.08) + 0.02), -0.08]], 0.011, 0.0225, { n: 30, zahn: true }), K.gewTorso), gewichte(band(P, [[s * 0.72, 0.06], [s * 1.08, -0.025]], 0.009, 0.021, { n: 18, zahn: true }), K.gewTorso));
    // Schulterklappe mit Nieten
    const kl = (g) => gewichte(xf(g, s * 0.155, 0.4545, 0.004, 0, 0, -s * 0.36), K.gewTorso); b.add('torso', 'leder', 'leder', kl(kissen(0.125, 0.011, 0.05, 0, 0.013, 0, 0, 0, 0, { e: 0.35, nu: 16, nv: 5 }))); for (const q of [-0.045, 0.0, 0.045]) b.add('torso', 'niete', 'chrom', kl(niet(0.0052, [q, 0.018, 0.013], [0, 1, 0])), kl(niet(0.0052, [q, 0.018, -0.013], [0, 1, 0])));
    const A = armForm(s, 1.12); b.add('arm' + n, 'niete', 'metall', gewichte(band(A, [[s * 2.2, -0.38], [s * 2.2, -0.485]], 0.008, 0.021, { n: 18, zahn: true }), K.gewArm(s))); for (const q of [-0.46, -0.475]) b.add('arm' + n, 'niete', 'chrom', gewichte(niet(0.004, A(s * 1.4, q, 0.019), [s, 0, 0]), K.gewArm(s)));
    b.add('arm' + n, 'leder', 'leder', gewichte(huelle(A, -0.448, -0.49, 16, 4, { d: 0.02, saum: 0.008 }), K.gewArm(s)));
  }
  b.add('torso', 'niete', 'metall', gewichte(band(P, [[-0.95, 0.3], [-0.72, 0.235]], 0.009, 0.0205, { n: 18, zahn: true }), K.gewTorso));
  b.add('torso', 'leder', 'leder', gewichte(doppelt(flaeche(20, 6, (u, v) => { const w = misch(0.5, PI * 2 - 0.5, u), q = [[0.083, 0.462], [0.0855, 0.49], [0.088, 0.516], [0.095, 0.524], [0.106, 0.512], [0.118, 0.486], [0.128, 0.462]][Math.round(v * 6)], h = stufe(1, -0.4, cos(w)); return [sin(w) * q[0] * 1.08, q[1] - 0.02 + 0.022 * h, 0.012 - cos(w) * q[0], v < 0.4 ? 0.7 : 1]; }, { offen: true, dreh: true })), amKragen));
  // Edelweiß am Revers
  { const c = P(-(kante(0.345) + 0.16), 0.345, 0.0345), N = [-0.42, 0.05, -1], q = (g) => gewichte(g, K.gewTorso); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, l = i % 2 ? 0.0125 : 0.0155; b.add('torso', 'blume', 'filz', q(setze(blatt(0.0062, l, 0.12), [c[0], c[1], c[2] + (i % 2) * 0.0008], [cos(a), sin(a), -cos(a) * 0.4], N))); } for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add('torso', 'pollen', 'filz', q(sph(0.0021, c[0] + (i ? cos(a) * 0.003 : 0), c[1] + (i ? sin(a) * 0.003 : 0), c[2] - 0.0022, 1, 1, 0.8, 6, 4))); } }
  hose(b, K, 'hose', 'leder', { falten: 1.15, unten: -0.8, hell: null }); ledergurt(b, 'leder', { bogen: 0.34 }); b.add('hips', 'niete', 'chrom', kissen(0.05, 0.042, 0.01, 0, 0.012, -0.137, 0, 0, 0, { e: 0.25, nu: 14, nv: 5 })); for (const [, s] of SEITEN) K.stiefelpaar(b, s, 'stiefel', 'leder');
  // Kopf: Bürstenschnitt mit flacher Oberseite, Brille
  K.kopf(b, { haare: 0, bart: 0, brauen: 0, gesicht: gesichtToni, saat: 4 }); const V = abtaster(K, gesichtToni); lippen(b, V); ohren(b, gesichtToni); augenlider(b, V, gesichtToni);
  for (const s of [-1, 1]) { braue(b, V, s, (t) => [0.011 + t * 0.043, 0.1885 + 0.0035 * sin(t * 2.4) - t * t * 0.004], (t) => 0.0062 * (1 - 0.5 * t), { n: 60 }); }
  haarflaeche(b, K, gesichtToni, (x, y, z, v) => 0.0042 + 0.003 * stufe(0.19, 0.24, y) + 0.012 * stufe(0.225, 0.262, y) - 0.0075 * stufe(0.278, 0.294, y), { n: 430, lang: 0.0065, dick: 0.0018, streu: 0.16, neig: (x, y) => [0, y > 0.225 ? 1.6 : -0.8, y > 0.225 ? -0.1 : 0.25], ton: 0.72 });
  sonnenbrille(b, gesichtToni);
}

// ---------- 3. Roundhouse-Karl ----------
const KOPF_KARL = [[0.33, 1.0], [0.2, 1.0], [0.165, 1.01], [0.142, 1.03], [0.115, 1.0], [0.09, 1.04], [0.07, 1.06], [0.045, 1.08], [0.0, 1.12], [-0.05, 1.1]];
const gesichtKarl = (x, y, z) => { const [k] = kurve(KOPF_KARL, y), v = stufe(-0.03, -0.075, z), X = abs(x); return [x * (k - 0.05 * gl(y, 0.14, 0.016) * stufe(0.035, 0.06, X) + 0.1 * gl(X, 0, 0.022) * gl(y, 0.13, 0.014) * stufe(-0.085, -0.1, z)), y - 0.004 * stufe(0.105, 0.055, y) * v, z - 0.0035 * gl(y, 0.189, 0.01) * v - 0.002 * gl(X, 0.05, 0.014) * gl(y, 0.146, 0.01) * v]; };
function karl(b, K) {
  const P = rumpfForm([[0.52, 0.068, 0.066, 0.012], [0.482, 0.082, 0.074, 0.012], [0.455, 0.135, 0.086, 0.012], [0.418, 0.183, 0.1, 0.01], [0.36, 0.192, 0.117, 0.005], [0.28, 0.187, 0.122, 0], [0.15, 0.172, 0.116, 0], [0.05, 0.166, 0.112, 0], [-0.03, 0.17, 0.116, 0.002], [-0.1, 0.18, 0.126, 0.004], [-0.17, 0.19, 0.135, 0.004]], { brust: 0.01 }), kante = (y) => 0.2 + 0.42 * stufe(0.2, 0.43, y);
  // Flanellhemd mit Karo, Jeansjacke mit Passe, Taschen, Knöpfen und Lammfellkragen
  const H = mitAusschnitt(P, 0.012), karo = (w, y) => { const a = Math.round(w / 0.115), c = Math.round(y / 0.022); return (a % 3 === 0 ? 0.62 : 1) * (c % 3 === 0 ? 0.62 : 1) * (a % 3 === 1 && c % 3 === 1 ? 1.15 : 1); }; einsatz(b, K, H, 'hemd', 'stoff', { w: 0.92, y0: 0.474, nu: 11, nv: 22, falten: (w, y) => K.falte(w, y, 5) * 0.0016, hell: karo });
  ausschnitt(b, K, H, 'hemd', 'stoff', { dick: 0.006 });
  for (let i = 0; i < 6; i++) b.add('torso', 'perl', 'lack', gewichte(niet(0.0045, P(0, 0.4 - i * 0.075, 0.006), [0, 0.1, -1]), K.gewTorso));
  jacke(b, K, P, 'denim', 'stoff', { kante, d: 0.013, y1: -0.095, falten: (w, y) => K.falte(w, y, 3) * (0.002 + 0.0055 * gl(y, 0.02, 0.09) + 0.003 * gl(y, 0.33, 0.08)), hell: (w, y) => 0.95 + 0.16 * gl(y, 0.2, 0.1) * stufe(0, 0.9, cos(w)) });
  aermel(b, K, 'denim', 'stoff', { dick: 0.98, d: 0.009, falten: 1.2 }); for (const [, s] of SEITEN) K.hand(b, s, 'haut', 'haut', { handschuh: false });
  const nahtW = (pts, n = 12) => b.add('torso', 'faden', 'stoff', gewichte(band(P, pts, 0.0024, 0.0195, { n }), K.gewTorso));
  for (const [n, s] of SEITEN) {
    b.add('arm' + n, 'haut', 'haut', gewichte(huelle(armForm(s, 0.98), -0.46, -0.565, 14, 6), gewArmH(K, s))); const A = armForm(s, 0.98); b.add('arm' + n, 'denim', 'stoff', gewichte(huelle(A, -0.452, -0.492, 16, 4, { d: 0.02, saum: 0.008, hell: () => 0.9 }), K.gewArm(s))); b.add('arm' + n, 'kupfer', 'messing', gewichte(niet(0.0055, A(s * 1.5, -0.472, 0.021), [s, 0, 0]), K.gewArm(s)));
    nahtW([[s * (kante(0.335) + 0.03), 0.335], [s * 0.95, 0.335], [s * 1.35, 0.35]]); nahtW([[s * (kante(0.33) + 0.12), 0.23], [s * (kante(-0.05) + 0.2), -0.06]]); nahtW([[s * 0.86, 0.23], [s * 0.62, -0.06]]);
    const tz = gewichte(bahn(P, () => s * 0.4, () => s * 0.92, 0.325, 0.235, 8, 6, { d: 0.0205, hell: () => 0.95 }), K.gewTorso); b.add('torso', 'denim', 'stoff', tz);
    b.add('torso', 'denim', 'stoff', gewichte(richtig(flaeche(8, 4, (u, v) => { const y = 0.335 - v * (0.034 + 0.016 * (1 - abs(u - 0.5) * 2)); return [...P(s * misch(0.385, 0.935, u), y, 0.024 - (v === 0 ? 0.004 : 0)), 1.05]; }, { offen: true, dreh: false }), [s * 0.6, 0, -1]), K.gewTorso)); b.add('torso', 'kupfer', 'messing', gewichte(niet(0.0058, P(s * 0.66, 0.297, 0.025), [s * 0.5, 0, -1]), K.gewTorso));
  }
  for (let i = 0; i < 5; i++) b.add('torso', 'kupfer', 'messing', gewichte(niet(0.0062, P(kante(0.27 - i * 0.075) + 0.055, 0.27 - i * 0.075, 0.018), [0.25, 0, -1]), K.gewTorso));
  { const kr = flaeche(34, 8, (u, v) => { const w = misch(0.42, PI * 2 - 0.42, u), a = v * PI * 2, h = stufe(0.95, -0.2, cos(w)), e = Math.min(1, Math.min(u, 1 - u) * 9 + 0.35), q = 0.021 * e * (1 + 0.32 * abs(rausch(cos(w) * 9 + cos(a), sin(a) * 1.3, sin(w) * 9)) + 0.14 * rausch(cos(w) * 19 + cos(a) * 2, sin(a) * 2.5, sin(w) * 19)), r = 0.107 + cos(a) * q * 1.25, y = 0.462 + 0.03 * h - 0.05 * stufe(0.6, 1, cos(w)) + sin(a) * q * 1.45; return [sin(w) * r * (1.12 - 0.12 * (1 - h)), y, 0.01 - cos(w) * r * (1.02 + 0.2 * stufe(0.4, 1, cos(w))), 0.82 + (q / 0.021 / e - 1) * 1.1]; }, { offen: true, dreh: false }); b.add('torso', 'lamm', 'fell', gewichte(kr, K.gewTorso), gewichte(fell(kr, { n: 90, lang: 0.007, dick: 0.0026, streu: 0.7, neig: [0, 0, 0], saat: 6, wurzel: 0.9, spitze: 1.06 }), K.gewTorso)); }
  // Jeans, Gürtel, große Schnalle mit Stiefel
  hose(b, K, 'hose', 'stoff', { hell: jeansHell, tab: JEANS.map(([y, x, z, c]) => [y, x * (y < -0.45 ? 0.93 : 1), z * (y < -0.45 ? 0.93 : 1), c]), unten: -0.61, nv: 19 }); ledergurt(b, 'gurt', { h: 0.04, bogen: 0.34 });
  const oval = (rx, rz, h, f = 0) => xf(dreh([[0.0001, 0], [1, 0], [1.02, 0.35], [0.95, 0.8], [0.86, 1], [0.83, 0.72], [0.0001, 0.8 + f]], 22), 0, 0.008, -0.139, -PI / 2, 0, 0, rx, h, rz); b.add('hips', 'gold', 'messing', oval(0.052, 0.036, 0.009)); b.add('hips', 'silber', 'chrom', xf(ring(1, 0.035, 0, 0, 0, 0, 0, 0, 0.0475, 0.0318, 0.05, 24, 4), 0, 0.008, -0.1475), xf(platte(form([[-0.011, 0.022], [0.005, 0.022], [0.0045, 0.0], [0.008, -0.004], [0.019, -0.009], [0.021, -0.0145], [0.0, -0.0145], [-0.003, -0.0115], [-0.006, -0.017], [-0.012, -0.017], [-0.012, -0.004]]), 0.003, 0.001), -0.003, 0.006, -0.1495)); for (const [x, y] of [[-0.032, 0.008], [0.032, 0.012], [-0.026, 0.022], [0.026, 0.024]]) b.add('hips', 'silber', 'chrom', niet(0.003, [x, y, -0.146], [0, 0, -1]));
  // Cowboystiefel: Schaft mit Ziernähten, Spitze, Absatz
  for (const [n, s] of SEITEN) {
    const S = (w, y, d = 0) => { const [rx, rz, cz] = kurve([[-0.09, 0.078, 0.084, 0.006], [-0.17, 0.073, 0.079, 0.008], [-0.26, 0.06, 0.066, 0.006], [-0.33, 0.05, 0.058, 0.003], [-0.38, 0.045, 0.056, 0], [-0.42, 0.043, 0.06, -0.003], [-0.445, 0.034, 0.05, -0.004]], y); return [sin(w) * (rx + d), y, cz - cos(w) * (rz + d)]; }, g = (x, y) => { const f = stufe(-0.34, -0.42, y); return ['shin' + n, 1 - f, 'foot' + n, f]; };
    b.add('shin' + n, 'stiefel', 'leder', gewichte(flaeche(20, 12, (u, v) => { const w = u * PI * 2, oben = -0.115 + 0.026 * abs(sin(w)) ** 0.7 * -1 + 0.02 * abs(cos(w)), y = v === 0 ? oben : misch(oben, -0.445, (v * 12 - 1) / 11), f = K.falte(w, y, 7 + s) * (0.0012 + 0.004 * gl(y, -0.36, 0.035)); return [...S(w, y, (v === 0 ? -0.016 : 0.002) + f), klemm(1 + f * 40, 0.6, 1.2)]; }), g));
    b.add('foot' + n, 'stiefel', 'leder', verjuengt(xf(K.schuh(0.94, 1.02), 0, 0.006, 0))); b.add('foot' + n, 'sohle', 'leder', verjuengt(flaeche(16, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.112 - 0.108, [q] = kurve([[0.01, 0.034], [-0.05, 0.043], [-0.12, 0.049], [-0.17, 0.045], [-0.225, 0.018]], z), k = v < 0.1 || v > 0.9 ? 0.02 : 1; return [Math.sign(sin(a)) * Math.min(q, abs(sin(a)) * 0.09) * k, v < 0.5 ? -0.066 : -0.076, -0.108 + (z + 0.108) * k]; }))); b.add('foot' + n, 'sohle', 'leder', kissen(0.066, 0.034, 0.064, 0, -0.063, 0.042, 0, 0, 0, { e: 0.35, nu: 14, nv: 5 }));
    for (const m of [0, PI]) for (const [k, dy] of [[1, 0], [0.62, -0.016]]) b.add('shin' + n, k === 0.62 ? 'zier2' : 'zier', 'stoff', gewichte(band(S, [[m - 0.95 * k, -0.17 + dy], [m - 0.55 * k, -0.14 + dy], [m, -0.185 + dy * 1.4], [m + 0.55 * k, -0.14 + dy], [m + 0.95 * k, -0.17 + dy], [m + 0.5 * k, -0.235 + dy * 0.3], [m, -0.275 - dy], [m - 0.5 * k, -0.235 + dy * 0.3], [m - 0.95 * k, -0.17 + dy]], 0.0042, 0.0045, { n: 16 }), g));
    b.add('foot' + n, 'zier', 'stoff', verjuengt(rohr([[-0.034, -0.026, -0.105], [-0.012, -0.012, -0.118], [0, -0.0165, -0.136], [0.012, -0.012, -0.118], [0.034, -0.026, -0.105]], 0.0014, 10, 3)));
  }
  // Kopf: Vollbart, Schnurrbart, Haare unter dem Hut
  K.kopf(b, { haare: 0, bart: 0, brauen: 0, gesicht: gesichtKarl, unterHut: true, saat: 6 }); const V = abtaster(K, gesichtKarl); lippen(b, V); augenlider(b, V, gesichtKarl, { auf: 0.0025, zu: 0.0023 }); ohren(b, gesichtKarl);
  for (const s of [-1, 1]) braue(b, V, s, (t) => [0.0105 + t * 0.045, 0.1825 + 0.003 * sin(t * 2.4) - t * t * 0.006], (t) => 0.0075 * (1 - 0.4 * t), { n: 55, lang: 0.0075, dick: 0.0009 });
  { const haut = K.mitGesicht(gesichtKarl, () => K.kopfhaut((x, y) => y > -0.02)), C = [0, 0.11, 0], mund = (x, y) => stufe(0.75, 1.2, Math.hypot(x / 0.0245, (y - 0.0995) / 0.0125));
    const g = richtig(flaeche(40, 12, (u, v) => {
      const w = (u - 0.5) * 3.7, a = abs(w), e = misch(kurve([[0, 0.12], [0.35, 0.08], [0.6, 0.04], [0.85, 0.12], [1.15, 0.4], [1.45, 0.66], [1.85, 0.62]], a)[0], kurve([[0, -1.12], [0.7, -0.95], [1.3, -0.7], [1.85, -0.36]], a)[0], v), d = [sin(w) * cos(e), sin(e), -cos(w) * cos(e)], q = strahl(haut, C, d, false); if (!q) return [...C, 1];
      const [p, N] = q, m = mund(p[0], p[1]) + (p[2] > -0.05 ? 1 : 0), rand = stufe(0, 0.12, v) * stufe(1, 0.86, v) * stufe(0, 0.05, Math.min(u, 1 - u)), k = (0.0035 + 0.0125 * stufe(0.112, 0.07, p[1]) * stufe(0.02, -0.05, p[2]) + 0.003 * abs(rausch(p[0] * 90, p[1] * 60, p[2] * 90))) * rand * Math.min(1, m) - 0.003 * (1 - Math.min(1, m)) - 0.0008 * (1 - rand);
      return [p[0] + N[0] * k, p[1] + N[1] * k, p[2] + N[2] * k, 0.78];
    }, { offen: true, dreh: false }), [0, 0, -1]);
    b.add('head', 'bart', 'haar', g, fell(g, { n: 370, lang: 0.0155, dick: 0.0024, neig: (x, y, z) => [x * 5, -1.5, z < -0.06 ? -0.15 : 0.1], streu: 0.3, wurzel: 0.75, spitze: 1.25, saat: 8, filter: (x, y, z) => z > -0.05 || mund(x, y - 0.004) > 0.95 })); }
  { const R = wuerfel(15); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = i / 11, x0 = s * (0.001 + 0.009 * t), pts = [], nor = []; for (let k = 0; k <= 5; k++) { const q = k / 5, x = x0 + s * (0.012 + 0.021 * (0.35 + 0.65 * t)) * q ** 0.85, y = 0.12 - 0.0105 * (1 - t) * (0.4 + 0.6 * q) - (0.012 + 0.018 * t) * q ** 2.1 + 0.001 * R(), p = V(x, Math.max(y, 0.088), 0.0035 + 0.005 * sin(Math.min(1, q + 0.25) * PI)); pts.push([p[0], y, p[2]]); nor.push([s * 0.25, 0.2, -1]); } b.add('head', 'bart', 'haar', straehne(pts, nor, 0.0068, 0.0024, 0.9 + 0.3 * R())); } }
  haarflaeche(b, K, gesichtKarl, (x, y, z, v) => 0.0052 + 0.006 * stufe(-0.02, 0.05, z) * stufe(0.2, 0.12, y) + 0.0015 * rausch(x * 60, y * 40, z * 60), { oben: 0.5, ansatz: ANSATZ.map(([w, e]) => [w, Math.min(0.42, e - (w > 1.9 ? 0.12 : 0) - (w > 1.1 && w < 1.5 ? 0.12 : 0))]), nv: 8, n: 210, lang: 0.018, dick: 0.0027, streu: 0.2, neig: (x, y, z) => [x * 3, -1.7, 0.35], ton: 0.72, wurzel: 0.72, spitze: 1.2, filter: (x, y, z) => z > -0.055 });
  hut(b);
}
/** Vorfuß spitz zulaufen lassen (Cowboystiefel). */
const verjuengt = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = stufe(-0.1, -0.215, z); p.setX(i, p.getX(i) * (1 - 0.34 * k)); p.setZ(i, z - 0.012 * k); } g.computeVertexNormals(); return g; };
function hut(b) { // Filzhut: Krone mit Mittelkniff und Dellen, seitlich hochgerollte Krempe, Lederband
  const M = (g) => xf(g, 0, 0.214, 0.012, -0.06, 0, 0);
  b.add('head', 'hut', 'filz', M(flaeche(34, 11, (u, v) => { const a = u * PI * 2, c = -cos(a), h = 1 - v, top = stufe(0.78, 1, h), r = (h > 0.86 ? Math.sqrt(Math.max(0, 1 - ((h - 0.86) / 0.14) ** 2)) : 1) * (1 - 0.13 * h), x = sin(a) * 0.092 * r, z = c * 0.115 * r * (1 - 0.05 * top), kniff = 0.03 * top * gl(x, 0, 0.024) * (0.75 - z * 2.4), seit = 0.014 * gl(h, 0.74, 0.2) * gl(z, -0.055, 0.035) * Math.sign(x) * stufe(0.01, 0.05, abs(x)); return [x - seit, 0.118 * h + (0.008 - z * 0.09) * h - kniff, z, 1 - kniff * 14 - abs(seit) * 12]; })));
  const kr = (o) => flaeche(36, 4, (u, v) => { const a = u * PI * 2, sx = sin(a), c = -cos(a), q = v, rx = misch(0.0905, 0.172, q), rz = misch(0.113, 0.205, q), roll = 0.05 * abs(sx) ** 2.2 * q ** 1.7, n = 0.018 * abs(c) ** 3 * q ** 1.5; return [sx * (rx - roll * 0.45 * q), roll - n + (o ? 0.0022 : -0.0022) * (q > 0.99 ? 0.3 : 1), c * rz, (o ? 1 : 0.62) - (q < 0.05 ? 0.25 : 0)]; }, { dreh: null });
  for (const o of [1, 0]) { const g = kr(o), N = g.attributes.normal.array; let s = 0; for (let i = 1; i < N.length; i += 3) s += N[i]; if ((s > 0) !== !!o) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; } b.add('head', 'hut', 'filz', M(g)); }
  b.add('head', 'sohle', 'filz', M(xf(cyl(1, 1, 0.004, 24), 0, -0.0015, 0, 0, 0, 0, 0.0975, 1, 0.121)));
  b.add('head', 'gurt', 'leder', M(flaeche(30, 3, (u, v) => { const a = u * PI * 2, k = v === 0 || v === 1 ? 0 : 0.0032; return [sin(a) * (0.0912 + k), 0.003 + v * 0.019, -cos(a) * (0.114 + k), 1]; }))); b.add('head', 'silber', 'chrom', M(kissen(0.004, 0.021, 0.018, 0.0945, 0.013, -0.02, 0, 0.12, 0, { e: 0.3, nu: 10, nv: 4 }))); for (let i = 0; i < 7; i++) { const a = -0.96 + i * 0.32; b.add('head', 'silber', 'chrom', M(niet(0.0034, [sin(a) * 0.0944, 0.0125, -cos(a) * 0.1172], [sin(a), 0, -cos(a)]))); }
}

// ---------- 4. Kristallo Sieben ----------
const KOPF_KRISTALLO = [[0.33, 0.96], [0.2, 0.96], [0.165, 0.97], [0.142, 1.0], [0.115, 0.95], [0.09, 0.99], [0.07, 1.02], [0.045, 1.0], [0.0, 1.0], [-0.05, 1.02]];
const gesichtKristallo = (x, y, z) => { const [k] = kurve(KOPF_KRISTALLO, y), v = stufe(-0.03, -0.075, z), X = abs(x), hohl = gl(X, 0.05, 0.014) * gl(y, 0.11, 0.014) * v, wange = gl(X, 0.04, 0.012) * gl(y, 0.135, 0.01) * v; return [x * (k - 0.05 * gl(y, 0.14, 0.016) * stufe(0.035, 0.06, X) - 0.05 * hohl - 0.1 * gl(X, 0, 0.02) * gl(y, 0.13, 0.014) * stufe(-0.09, -0.1, z)), y - 0.004 * stufe(0.105, 0.055, y) * v, z + 0.003 * hohl - 0.0025 * wange - 0.003 * gl(y, 0.062, 0.018) * gl(x, 0, 0.022) * v]; };
function kristallo(b, K) {
  const P = rumpfForm([[0.52, 0.066, 0.064, 0.012], [0.482, 0.084, 0.074, 0.012], [0.455, 0.138, 0.087, 0.012], [0.418, 0.182, 0.1, 0.01], [0.36, 0.19, 0.117, 0.005], [0.28, 0.183, 0.12, 0], [0.15, 0.162, 0.112, 0], [0.05, 0.156, 0.108, 0], [-0.03, 0.162, 0.113, 0.002], [-0.1, 0.176, 0.126, 0.004], [-0.17, 0.186, 0.138, 0.004]], { brust: 0.013 });
  // Trikot
  const Q = mitAusschnitt(P, 0.024, 0.476);
  const f = (w, y) => K.falte(w, y, 3) * (0.0016 + 0.0065 * gl(y, 0.0, 0.1) + 0.003 * gl(y, 0.3, 0.08) * stufe(0.75, 0.3, abs(cos(w)))), J = (w, y, d = 0) => Q(w, y, 0.0075 + f(w, y) + d), auf = (farbe, e, n = 4, d = 0.0018) => b.add('torso', farbe, 'satin', gewichte(fleck(J, e, d, n), K.gewTorso));
  b.add('torso', 'trikot', 'stoff', gewichte(huelle(Q, 0.476, -0.165, 34, 19, { d: 0.0075, falten: f, saum: 0.012 }), K.gewTorso));
  ausschnitt(b, K, Q, 'gold', 'stoff', { y: 0.476, dick: 0.0045, d: 0.006 });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const y = 0.3 - i * 0.057, q = y - 0.057; auf('gold', [[s * 1.42, y], [s * 1.72, y], [s * 1.72, q], [s * 1.42, q]], 2); } for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, c = (i + 1) / 12 * PI * 2; auf('gold', [[a, -0.135], [c, -0.135], [c, -0.15], [a, -0.15]], 3); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) auf('trikot2', [[0, 0.235 - i * 0.05], [s * 0.95, 0.3 - i * 0.05], [s * 0.95, 0.278 - i * 0.05], [0, 0.213 - i * 0.05]], 5, 0.0022);
  const sieben = (m, y0, h, r, s, n, d) => { const X = (x) => m + s * x * h / r, Y = (y) => y0 - y * h, z = (...e) => auf('zahl', e.map(([x, y]) => [X(x), Y(y)]), n, d); z([-0.31, 0], [0.31, 0], [0.31, 0.17], [-0.31, 0.17]); z([0.1, 0.17], [0.31, 0.17], [0.02, 1], [-0.19, 1]); }; sieben(PI, 0.385, 0.225, 0.13, -1, 6, 0.0022); sieben(0.6, 0.35, 0.052, 0.14, -1, 3, 0.0024);
  { const w = -0.62, c = J(w, 0.325, 0.002), q = (g) => gewichte(xf(g, ...c, 0, 0.42, 0), K.gewTorso), sch = (k) => form([[-0.021, 0.024], [0, 0.028], [0.021, 0.024], [0.02, -0.004], [0.012, -0.02], [0, -0.03], [-0.012, -0.02], [-0.02, -0.004]].map(([x, y]) => [x * k, y * k])); b.add('torso', 'gold', 'satin', q(xf(platte(sch(1), 0.003, 0.001), 0, 0, -0.004))); b.add('torso', 'wappen', 'satin', q(xf(platte(sch(0.84), 0.002, 0.0005), 0, 0, -0.0058))); b.add('torso', 'gold', 'satin', q(xf(platte(form(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2 + PI / 2, r = i % 2 ? 0.0052 : 0.0125; return [cos(a) * r, sin(a) * r]; })), 0.002, 0.0004), 0, 0.001, -0.0076))); }
  nackteArme(b, K, 0.93);
  for (const [n, s] of SEITEN) { const A = armForm(s, 0.98), g = K.gewArm(s), da = (w, y) => 0.008 + 0.011 * stufe(-0.03, -0.18, y) - (y > 0.045 ? 0.006 : 0), ff = (w, y) => K.falte(w, y, 9 + s) * (0.002 + 0.004 * stufe(-0.08, -0.18, y)), fa = (w, y) => da(w, y) + ff(w, y); b.add('arm' + n, 'trikot', 'stoff', gewichte(huelle(A, 0.066, -0.185, 18, 11, { d: da, falten: ff, saum: 0.014 }), g)); b.add('arm' + n, 'gold', 'satin', gewichte(huelle((w, y, d) => A(w, y, d + fa(w, y)), -0.165, -0.187, 20, 3, { d: 0.0016, saum: 0.01 }), g)); }
  { const A = armForm(-1, 0.98), g = K.gewArm(-1), fa = (w, y) => 0.02 + 0.007 * stufe(-0.03, -0.18, y); b.add('armL', 'binde', 'satin', gewichte(huelle((w, y, d) => A(w, y, d + fa(w, y)), -0.092, -0.142, 22, 5, { d: 0.001, saum: 0.008, falten: (w, y) => 0.0012 * sin(y * 260) }), g)); const R = (w, y, d) => A(w, y, d + fa(w, y) + 0.002); for (let i = 0; i < 9; i++) { const a = 0.75 + i / 9 * 4.8, c = a + 4.8 / 9, q = (t, r) => [-PI / 2 - cos(t) * r / 0.085, -0.1175 + sin(t) * r]; b.add('armL', 'wappen', 'satin', gewichte(fleck(R, [q(a, 0.009), q(a, 0.0155), q(c, 0.0155), q(c, 0.009)], 0.001, 2), g)); } }
  // Kurze Hose, nackte Knie, Stutzen mit Schonern, Schuhe
  const KURZ = [[0.05, 0.072, 0.092, 0.004], [0.0, 0.086, 0.102, 0.003], [-0.07, 0.1, 0.112, 0], [-0.17, 0.101, 0.11, -0.002], [-0.3, 0.104, 0.112, -0.003], [-0.36, 0.106, 0.114, -0.003]], BEIN = [[-0.1, 0.082, 0.09, 0], [-0.2, 0.078, 0.085, -0.004], [-0.3, 0.068, 0.074, -0.005], [-0.37, 0.057, 0.061, -0.004], [-0.42, 0.054, 0.059, -0.005], [-0.46, 0.05, 0.055, 0.001], [-0.53, 0.0535, 0.062, 0.011], [-0.6, 0.049, 0.057, 0.012], [-0.69, 0.037, 0.044, 0.007], [-0.76, 0.031, 0.04, 0.004], [-0.82, 0.031, 0.043, 0.002], [-0.85, 0.03, 0.044, 0]];
  hose(b, K, 'hose', 'stoff', { tab: KURZ, unten: -0.33, falten: 1.1, nv: 14, nu: 16 });
  for (const [n, s] of SEITEN) {
    const g = K.gewBein(s), gF = (x, y, z) => { const p = stufe(-0.75, -0.82, y), r = g(x, y, z); return [r[2], r[3] * (1 - p), r[4], r[5] * (1 - p), 'foot' + n, p]; }, B = (w, y, d = 0) => { const [rx, rz, cz] = kurve(BEIN, y), v = cos(w), knie = 0.006 * gl(y, -0.41, 0.022) * stufe(0.3, 0.95, v) - 0.0035 * gl(y, -0.447, 0.013) * stufe(0.4, 0.95, v), wade = 0.006 * gl(y, -0.54, 0.05) * stufe(0.2, 0.9, -v), quad = 0.005 * gl(y, -0.33, 0.04) * gl(sin(w) * s, -0.6, 0.4) * stufe(0, 0.5, v); return [sin(w) * (rx + d + knie * 0.3 + quad), y, cz - v * (rz + d + knie + wade + quad)]; };
    b.add('leg' + n, 'haut', 'haut', gewichte(huelle(B, -0.26, -0.55, 16, 14), g)); b.add('leg' + n, 'stutzen', 'stoff', gewichte(huelle(B, -0.494, -0.85, 16, 15, { falten: (w, y) => 0.0035 + 0.0085 * stufe(0.35, 0.85, cos(w)) * stufe(-0.535, -0.555, y) * stufe(-0.74, -0.7, y) + 0.0018 * K.falte(w, y, 4 + s) * (gl(y, -0.77, 0.03) + 0.15), hell: (w, y) => (y > -0.5 ? 0.85 : 1) }), gF));
    for (const [y0, y1, fr] of [[-0.496, -0.506, 'gold'], [-0.512, -0.52, 'gold']]) b.add('leg' + n, fr, 'stoff', gewichte(huelle(B, y0, y1, 18, 1, { d: 0.0056 }), g));
    b.add('leg' + n, 'stutzen', 'stoff', gewichte(huelle(B, -0.488, -0.497, 18, 3, { falten: (w, y) => 0.006 - 0.012 * stufe(-0.491, -0.488, y) }), g)); b.add('leg' + n, 'gold', 'satin', gewichte(huelle((w, y, d) => KURVE(KURZ, w, y, d), -0.312, -0.326, 18, 2, { d: 0.006 }), g));
    // Schuh: glänzendes Gold, dunkle Sohle mit Stollen, Schnürung
    b.add('foot' + n, 'schuh', 'lack', xf(K.schuh(0.98, 0.92), 0, 0.004, 0)); b.add('foot' + n, 'stutzen', 'stoff', gewichte(flaeche(18, 4, (u, v) => { const a = u * PI * 2, k = [0.8, 1, 1.02, 0.85, 0.5][Math.round(v * 4)]; return [sin(a) * 0.039 * k, 0.012 - v * 0.034, 0.012 + cos(a) * 0.058 * k, 1]; }), () => ['foot' + n, 1]));
    b.add('foot' + n, 'wappen', 'polymer', flaeche(20, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.147 - 0.066, [q] = kurve([[0.09, 0.03], [0.05, 0.04], [0, 0.038], [-0.05, 0.042], [-0.12, 0.05], [-0.17, 0.046], [-0.22, 0.02]], z), k = v < 0.1 || v > 0.9 ? 0.02 : 1; return [Math.sign(sin(a)) * Math.min(q, abs(sin(a)) * 0.075) * k, v < 0.5 ? -0.062 : -0.07, -0.066 + (z + 0.066) * k]; })); for (const [x, z] of [[-0.024, 0.055], [0.024, 0.055], [-0.026, 0.02], [0.026, 0.02], [-0.034, -0.09], [0.034, -0.09], [-0.034, -0.135], [0.034, -0.135], [0, -0.175]]) b.add('foot' + n, 'zahl', 'polymer', cyl(0.0075, 0.005, 0.012, 5, x, -0.074, z));
    for (let i = 0; i < 5; i++) { const z = -0.052 - i * 0.017, y = 0.006 - i * 0.0088; b.add('foot' + n, 'zahl', 'stoff', rohr([[-0.018, y - 0.005, z + 0.002], [0, y + 0.0015, z], [0.018, y - 0.005, z + 0.002]], 0.0019, 4, 3)); } for (const q of [-1, 1]) b.add('foot' + n, 'wappen', 'satin', rohr([[q * 0.0375, -0.03, -0.01], [q * 0.0405, -0.044, -0.05], [q * 0.047, -0.056, -0.1]], 0.0022, 10, 5));
  }
  // Kopf: Gelfrisur mit Scheitel, gezupfte Brauen, Strahlelächeln, Diamantstecker
  const G = gesichtKristallo; K.kopf(b, { haare: 0, bart: 0, brauen: 0, gesicht: G, saat: 8 }); const V = abtaster(K, G); augenlider(b, V, G, { auf: 0.0029, zu: 0.0023, schraeg: 0.0005, rand: 0.35 }); ohren(b, G, { k: 0.95, stein: 'diamant' });
  for (const s of [-1, 1]) { braue(b, V, s, (t) => [0.0115 + t * 0.043, 0.182 + 0.0075 * sin(Math.min(1, t * 1.3) * PI * 0.5) - 0.006 * stufe(0.6, 1, t)], (t) => 0.0052 * (1 - 0.65 * t), { n: 60, lang: 0.005 }); }
  laecheln(b, V);
  const oben = haarflaeche(b, K, G, (x, y, z, v) => 0.0036 + 0.0012 * stufe(0.19, 0.235, y) + 0.0075 * stufe(0.225, 0.265, y) * stufe(0.07, -0.05, z) + 0.002 * stufe(0.235, 0.27, y), { n: 220, lang: 0.004, dick: 0.0012, neig: [0, -1, 0.4], streu: 0.2, ton: 0.75, filter: (x, y) => y < 0.232 });
  const R = wuerfel(27), C = [0, 0.185, 0.008], bahnen = (n, von, bis, heb, breite) => { for (let i = 0; i < n; i++) { const q = i / (n - 1), A = von(q), E = bis(q), pts = [], nor = []; for (let k = 0; k <= 7; k++) { const t = k / 7, d = [0, 1, 2].map((c) => misch(A[c], E[c], t)), l = Math.hypot(...d), h = strahl(oben, C, d.map((c) => c / l), false); if (!h) continue; const o = 0.0012 + heb(q, t) + 0.0008 * R(); pts.push(h[0].map((c, m) => c + h[1][m] * o)); nor.push(h[1]); } if (pts.length > 4) b.add('head', 'haar', 'latex', straehne(pts, nor, breite, 0.0034, 0.7 + 0.4 * R(), 0.7)); } };
  bahnen(16, (q) => [0.98, 0.2 + 0.25 * stufe(0.5, 0, q), misch(-0.72, 0.6, q)], (q) => [-0.42, 0.9, misch(-0.7, 0.55, q) * 0.85], (q, t) => 0.0025 * sin(t * PI), 0.0165); // vom Scheitel zur Seite
  bahnen(16, (q) => [misch(-0.5, 0.72, q), 0.46, -0.9], (q) => [misch(-0.3, 0.75, q), 0.95, 0.5], (q, t) => 0.0125 * sin(Math.min(1, t * 1.5) * PI) * (1 - 0.45 * q), 0.0158); // Tolle nach hinten
  bahnen(1, () => [-0.52, 0.7, -0.75], () => [-0.45, 0.85, 0.45], () => 0.0004, 0.005); // Scheitellinie
}
const KURVE = (tab, w, y, d) => { const [rx, rz, cz] = kurve(tab, y); return [sin(w) * (rx + d), y, cz - cos(w) * (rz + d)]; };
/** Offenes Lächeln: helle Zahnreihe zwischen zwei Lippen, über den geschlossenen Mund gelegt. */
function laecheln(b, V) {
  const B = 0.0245, yo = (t) => 0.1062 + 0.0045 * t * t, yu = (t) => yo(t) - 0.0098 * Math.max(0, 1 - t * t) ** 0.75, Z = (x) => Math.min(V(x, 0.1068)[2], V(x, 0.0968)[2], V(x, 0.111)[2]) - 0.0006;
  b.add('head', 'zahn', 'lack', richtig(flaeche(44, 2, (u, v) => { const t = u * 2 - 1, x = t * B, l = abs(((t * 5.5 + 50.5) % 1) - 0.5) > 0.4 ? 0.72 : 1; return [x, misch(yo(t), yu(t), v), Z(x) + 0.0012 * abs(v - 0.4), l * (1 - 0.45 * t ** 4) * (v > 0.9 ? 0.6 : 1)]; }, { offen: true, dreh: false }), [0, 0, -1]));
  for (const [y, r, d] of [[yo, 0.0027, 0.0016], [yu, 0.0034, -0.0022]]) b.add('head', 'mund', 'lippe', flaeche(6, 16, (u, v) => { const t = v * 2 - 1, a = u * PI * 2, x = t * (B + 0.0008), q = r * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - t * t))); return [x, y(t) + d * Math.sqrt(Math.max(0, 1 - t * t)) + sin(a) * q, Z(x) + 0.0006 + cos(a) * q * 0.8, 0.95 + 0.1 * sin(a)]; }));
}

/** Hautton wie in der Figur berechnet, damit die einfache Grundlippe unsichtbar wird. */
const wieHaut = (h) => (Math.round(((h >> 16) & 255) * 0.8) << 16) | (Math.round(((h >> 8) & 255) * 0.704) << 8) | Math.round((h & 255) * 0.64);

export const SKINS = [
  {
    id: 'der-stein', name: 'Der Stein', rarity: 'epic',
    desc: 'Hebt morgens erst die Hantel und dann nur noch die Augenbraue.',
    look: { jacket: 0x1b1c1f, pants: 0x35414f, skin: 0xb27a50, hair: 0x17120f, scarf: 0x1b1c1f, leather: 0x4a3424, leatherDark: 0x2a211b, headStyle: 3, aermel: 0xa06f4c },
    farben: { lippe: wieHaut(0xb27a50), mund: 0x7c4a38, shirt: 0x17181a, silber: 0xc9ccd0, tinte: 0x2a2624, tasche: 0x3a3026, gurt: 0x2a1e17, faden: 0xa87a44, iris: 0x3a2415, stiefel: 0x3a2a1e, braue: 0x120d0b, haar: 0x15100e }, bau: stein,
  },
  {
    id: 'stahl-toni', name: 'Stahl-Toni', rarity: 'legendary',
    desc: 'Kommt immer wieder zurück, meistens weil er seine Jausenbox vergessen hat.',
    look: { jacket: 0x17171a, pants: 0x19191c, skin: 0xe0ac84, hair: 0x2e2018, scarf: 0x6c7074, leather: 0x1c1a19, leatherDark: 0x17171a, headStyle: 3, aermel: 0x17171a },
    farben: { lippe: wieHaut(0xe0ac84), mund: 0xa86e5a, leder: 0x1b1b1e, shirt: 0x5e6266, niete: 0xc4c8cc, blume: 0xe4e2d6, pollen: 0xc09a34, glas: 0x07080a, gestell: 0x0e0e10, stiefel: 0x1c1a19, braue: 0x2a1c14, iris: 0x4a5f6e }, bau: toni,
  },
  {
    id: 'roundhouse-karl', name: 'Roundhouse-Karl', rarity: 'epic',
    desc: 'Klopft nie an, die Tür entschuldigt sich von selbst.',
    look: { jacket: 0x40566f, pants: 0x34445a, skin: 0xe6b48c, hair: 0x9a5c30, scarf: 0x8a2f24, cap: 0x8a6a48, leather: 0x6e4324, leatherDark: 0x4a2e1c, headStyle: 3, aermel: 0x40566f },
    farben: { lippe: wieHaut(0xe6b48c), mund: 0xa56a58, denim: 0x40566f, hemd: 0x8e3026, perl: 0xd6d0c2, faden: 0xb5803f, kupfer: 0xb27a4a, lamm: 0xd9cdb2, gold: 0xb8924a, silber: 0xc9ccd0, gurt: 0x4a2c1a, stiefel: 0x74452a, sohle: 0x2c1d14, zier: 0xd2b684, zier2: 0x9c3a26, hut: 0x8b6d4c, bart: 0xa4602f, braue: 0x8a5028, iris: 0x4f6f86 }, bau: karl,
  },
  {
    id: 'kristallo-sieben', name: 'Kristallo Sieben', rarity: 'legendary',
    desc: 'Übt den Torjubel länger als den Freistoß und fragt danach, ob die Frisur sitzt.',
    look: { jacket: 0x1f9a96, pants: 0xe2e2dc, skin: 0xcf9468, hair: 0x15110f, scarf: 0xc8a03c, leather: 0xc8a03c, leatherDark: 0x2a2a2c, headStyle: 3, aermel: 0xb88460 },
    farben: { lippe: wieHaut(0xcf9468), mund: 0x9c5c4c, trikot: 0x1a9c98, trikot2: 0x27b0aa, gold: 0xcaa23e, zahl: 0xeeece4, wappen: 0x16324a, binde: 0xd8b13c, hose: 0xe0e0da, stutzen: 0x1a9c98, schuh: 0xd2a840, diamant: 0xf2f8ff, silber: 0xd4d8dc, zahn: 0xf6f4ee, braue: 0x15100e, iris: 0x4a2e1a }, bau: kristallo,
  },
];
export const [vorschauStein, vorschauToni, vorschauKarl, vorschauKristallo] = SKINS.map(ansicht);
// Bauteile für weitere Parodie-Skins (skins-promi-teile.js)
export { gl, rumpfForm, armForm, gewArmH, huelle, bahn, richtig, fleck, strahl, abtaster, lippen, braue, augenlider, ohren, bartschatten, straehne, JEANS, hose, jeansHell, jeansTaschen, ledergurt, nackteArme, jacke, aermel, band, sonnenbrille, ANSATZ, haarflaeche, mitAusschnitt, ausschnitt, laecheln, wieHaut };
