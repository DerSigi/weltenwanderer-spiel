// Grundkörper der Spielfigur: Einsatzkleidung mit Falten, Plattenträger, Rucksack, Stiefel, Handschuhe, Kopf mit Gesicht.
// Alles in Koordinaten des jeweiligen Gelenks (Blick nach -Z, rechts = +X), gesammelt in einem Bau.
import { M, stufe, misch, klemm, rausch, kurve, flaeche, box, kissen, sph, sphR, cyl, dreh, ring, rohr, xf, verforme, doppelt, fell, gewichte, schale, wuerfel, mantel } from './bausatz.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
/** Weste/Platten der Körperrundung anpassen: Mitte vorn, Seiten nach hinten. */
export const biege = (g, k, s = 1) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) + s * k * x * x); const nx = n.getX(i) - s * 2 * k * x * n.getZ(i), l = Math.hypot(nx, n.getY(i), n.getZ(i)); n.setXYZ(i, nx / l, n.getY(i) / l, n.getZ(i) / l); } return g; };

// ---------- Gewichte ----------
export const gewArm = (s) => (x, y, z) => {
  const f = stufe(-M.UPPER_ARM + 0.05, -M.UPPER_ARM - 0.05, y), t = stufe(-0.05, 0.06, y) * (0.35 + 0.3 * stufe(0.03, -0.05, s * x)), a = s < 0 ? 'armL' : 'armR';
  return ['torso', t, a, 1 - t - f, s < 0 ? 'foreArmL' : 'foreArmR', f];
};
export const gewBein = (s) => (x, y, z) => {
  const h = stufe(-0.13, 0.05, y - z * 0.35) * 0.85, k = stufe(-M.THIGH + 0.065, -M.THIGH - 0.055, y), n = s < 0 ? 'L' : 'R';
  return ['hips', h, 'leg' + n, 1 - h - k, 'shin' + n, k];
};
export const gewTorso = (x, y, z) => {
  const h = stufe(0.05, -0.07, y), k = stufe(0.455, 0.53, y) * 0.8, a = stufe(0.12, 0.215, Math.abs(x)) * stufe(0.27, 0.40, y) * 0.55;
  if (y < -0.09) { const b = stufe(-0.1, -0.17, y) * 0.6, r = stufe(-0.07, 0.07, x); return ['hips', 1 - b, 'legL', b * (1 - r), 'legR', b * r]; }
  return ['hips', h, 'head', k, x < 0 ? 'armL' : 'armR', a, 'torso', Math.max(0, 1 - h - k - a)];
};

// Falten: schräge, scharf gratige Züge; laut an den Beugen, ruhig dazwischen
const falte = (a, y, saat, dichte = 1) => {
  const q = rausch(cos(a) * 1.6 + saat, y * 13 * dichte + sin(a + saat) * 1.3, sin(a) * 1.6), f = 1 - Math.abs(rausch(cos(a) * 1.1 - saat, y * 21 * dichte + cos(a * 1 + saat) * 1.9, sin(a) * 1.1 + 5)) * 2;
  return q * 0.55 + f * 0.6 - 0.25;
};
/** Stoffschlauch entlang -Y: tab = [[y, rx, rz, cx, cz], …], staerke(y) in Metern. */
export function stoffrohr(tab, nu, nv, staerke, saat = 0, form = null) {
  const y0 = tab[0][0], y1 = tab[tab.length - 1][0];
  return flaeche(nu, nv, (u, v) => {
    const a = u * PI * 2, y = misch(y0, y1, v), [rx, rz, cx, cz] = kurve(tab, y), f = falte(a, y, saat) * staerke(y, a), z = form ? form(a, y) : 0;
    return [cx + cos(a) * (rx + f + z), y, cz + sin(a) * (rz + f + z), klemm(1 + f * 34, 0.62, 1.16)];
  });
}
const glocke = (y, m, b) => Math.exp(-((y - m) ** 2) / (b * b));

// ---------- Hand (rechte Hand: s = 1; Finger zeigen nach -Y, Daumen nach -Z, Handfläche nach innen) ----------
function finger(p, laengen, winkel, r, s, dir0 = 0, achse = null) {
  const pts = []; let x = p[0], y = p[1], z = p[2], w = dir0; pts.push([x, y, z]);
  laengen.forEach((l, i) => { w += winkel[i]; for (const f of [0.5, 0.5]) { x -= s * sin(w) * l * f; y -= cos(w) * l * f; z += (achse || 0) * l * f; pts.push([x, y, z]); } });
  const n = pts.length - 1, nv = 6;
  return flaeche(6, nv + 1, (u, v) => {
    const t = Math.min(v * (nv + 1) / nv, 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, A = pts[i], B = pts[i + 1], C = pts[Math.min(n, i + 2)], Z = pts[Math.max(0, i - 1)];
    const px = misch(A[0], B[0], f), py = misch(A[1], B[1], f), pz = misch(A[2], B[2], f); let tx = misch(B[0] - Z[0], C[0] - A[0], f), ty = misch(B[1] - Z[1], C[1] - A[1], f); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const a = u * PI * 2, ende = v > 0.999 ? 0.05 : v > 0.86 ? 0.82 : 1, rr = r * ende * (1 + 0.07 * cos(t * PI)) * (1 - 0.12 * v);
    return [px + -ty * cos(a) * rr, py + tx * cos(a) * rr, pz + sin(a) * rr, 1];
  });
}
export function hand(bau, s, farbe, ob, { ruecken = 'polster', rob = 'gummi', dicke = 1, handschuh = true } = {}) {
  const t = s < 0 ? 'palmL' : 'palmR', d = dicke;
  const g = [kissen(0.032 * d, 0.1, 0.086 * d, 0, -0.045, 0.002, 0, 0, s * 0.06, { e: 0.6, nu: 14, nv: 8 })];
  [[-0.031, 0.044, s > 0 ? 0.25 : 0.62], [-0.0105, 0.049, 0.7], [0.0105, 0.045, 0.76], [0.031, 0.036, 0.8]].forEach(([z, l, w0]) => g.push(finger([s * 0.002, -0.084 + Math.abs(z) * 0.12, z], [l, l * 0.62, l * 0.5], [w0, 0.95 * (s > 0 && z < -0.02 ? 0.6 : 1), 0.7], 0.0104 * d, s)));
  g.push(finger([-s * 0.008, -0.022, -0.034], [0.036, 0.03, 0.022], [0.55, 0.25, 0.3], 0.012 * d, s, 0, -0.62));
  g.push(sph(0.019 * d, -s * 0.006, -0.026, -0.026, 0.9, 1.5, 0.95, 10, 7));
  bau.add(t, farbe, ob, g);
  if (handschuh) {
    bau.add(t, farbe, ob, kissen(0.052 * d, 0.05, 0.062 * d, 0, 0.012, 0, 0, 0, 0, { e: 0.75, nu: 14, nv: 5, knitter: 0.002 }));
    if (ruecken === 'polster') bau.add(t, 'schwarz', rob, kissen(0.014, 0.02, 0.078, s * 0.0165, -0.079, 0.001, 0, 0, s * 0.25, { e: 0.5, nu: 12, nv: 4 }), kissen(0.01, 0.036, 0.058, s * 0.017, -0.04, 0.002, 0, 0, 0, { e: 0.4, nu: 10, nv: 4 }), box(0.055, 0.014, 0.066, 0, 0.004, 0));
  }
}

// ---------- Kopf: Abstandsfunktion, radial abgetastet (Normalen aus dem Gradienten) ----------
const len = Math.hypot, sm = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, sx = (a, b, k) => -sm(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k0 = len(x / a, y / b, z / c), k1 = len(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
const kaps = (x, y, z, A, B, ra, rb) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], h = klemm((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return len(px - bx * h, py - by * h, pz - bz * h) - misch(ra, rb, h); };
export const AUGE = [0.0315, 0.1655, -0.0762, 0.0122];
function kopfSdf(x, y, z) {
  const X = Math.abs(x);
  let d = ell(x, y - 0.2, z - 0.014, 0.0765, 0.088, 0.099);
  d = sm(d, ell(x, y - 0.138, z + 0.028, 0.061, 0.082, 0.058), 0.03);
  d = sm(d, ell(x, y - 0.088, z + 0.032, 0.049, 0.036, 0.05), 0.026);
  d = sm(d, len(X - 0.012, y - 0.062, z + 0.071) - 0.0145, 0.022);                 // Kinn
  d = sm(d, kaps(X, y, z, [0.055, 0.125, 0.008], [0.03, 0.068, -0.05], 0.014, 0.013), 0.024);   // Kieferkante
  d = sm(d, ell(X - 0.043, y - 0.142, z + 0.06, 0.021, 0.0125, 0.02), 0.022);        // Wangenbein
  d = sm(d, kaps(X, y, z, [0.012, 0.184, -0.079], [0.047, 0.187, -0.062], 0.0095, 0.0095), 0.016); // Brauenwulst
  d = sx(d, -(len(X - 0.0315, (y - 0.166) * 1.15, z + 0.0965) - 0.0175), 0.013);       // Augenhöhle
  d = sm(d, kaps(x, y, z, [0, 0.176, -0.0835], [0, 0.135, -0.1025], 0.0068, 0.0088), 0.011);      // Nasenrücken
  d = sm(d, ell(x, y - 0.1315, z + 0.1065, 0.0098, 0.0088, 0.0105), 0.008);
  d = sm(d, ell(X - 0.0118, y - 0.1285, z + 0.0965, 0.0072, 0.0072, 0.0105), 0.007);  // Nasenflügel
  d = sx(d, -(len(X - 0.0062, (y - 0.1225) * 1.2, z + 0.103) - 0.0034), 0.003);         // Nasenlöcher
  d = sm(d, ell(x, y - 0.103, z + 0.082, 0.027, 0.018, 0.0135), 0.014);                // Mundpartie
  const mz = -0.0945 + X * X * 9;
  d = sm(d, ell(x, y - 0.1068, z - mz, 0.0215, 0.0048, 0.0062), 0.0055); d = sm(d, ell(x, y - 0.0968, z - mz - 0.0005, 0.0185, 0.0056, 0.0066), 0.0055);
  d = sx(d, -ell(x, y - 0.1018 - X * X * 1.2, z - mz + 0.0065, 0.0225, 0.00135, 0.0075), 0.0022);
  d = sx(d, -ell(x, y - 0.0865, z + 0.0965, 0.016, 0.0045, 0.007), 0.007);
  d = sx(d, -(kaps(X, y, z, [0.017, 0.128, -0.107], [0.031, 0.1, -0.0915], 0.0025, 0.003)), 0.011); // Nasolabialfalte
  const hals = sm(kaps(x, y, z, [0, -0.06, 0.012], [0, 0.11, 0.022], 0.057, 0.052), kaps(X, y, z, [0.02, -0.035, -0.043], [0.055, 0.1, 0.012], 0.009, 0.012), 0.014);
  d = sm(d, sm(hals, len(x, y - 0.032, z + 0.043) - 0.008, 0.012), 0.02);
  return d;
}
function treffer(o, d) { let t = 0.2; for (let i = 0; i < 60; i++) { const f = kopfSdf(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); t -= f * 0.8; if (Math.abs(f) < 0.0002 || t < 0.01) break; } return Math.max(t, 0.01); }
const grad = (x, y, z) => { const e = 0.0012, a = kopfSdf(x + e, y, z) - kopfSdf(x - e, y, z), b = kopfSdf(x, y + e, z) - kopfSdf(x, y - e, z), c = kopfSdf(x, y, z + e) - kopfSdf(x, y, z - e), l = len(a, b, c) || 1; return [a / l, b / l, c / l]; };
let kopfGeo = null;
function kopfNetz() {
  if (kopfGeo) return kopfGeo;
  const nu = 36, zeilen = []; // [Ursprung y, Höhenwinkel]
  for (let i = 0; i <= 9; i++) zeilen.push([0.185, PI / 2 * (1 - i / 9)]);
  for (let y = 0.1805; y > 0.052; y -= y < 0.112 && y > 0.09 ? 0.0027 : y < 0.137 && y > 0.112 ? 0.0038 : 0.0058) zeilen.push([y, 0]);
  for (const y of [0.047, 0.041, 0.03, 0.012, -0.012, -0.05]) zeilen.push([y, 0]);
  const nv = zeilen.length - 1;
  kopfGeo = flaeche(nu, nv, (u, v) => {
    const [oy, el] = zeilen[Math.round(v * nv)], w = u * PI * 2, a = w + 0.62 * sin(w); // Dichte vorn (w = π) erhöht
    const o = [0, oy, 0.008], d = [sin(a) * cos(el), sin(el), cos(a) * cos(el)], t = treffer(o, d); return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  }, {});
  const P = kopfGeo.attributes.position, N = kopfGeo.attributes.normal, H = kopfGeo.attributes.hell;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), g = grad(x, y, z); N.setXYZ(i, ...g); // Hohlräume dunkler
    H.setX(i, klemm(1 + (kopfSdf(x + g[0] * 0.012, y + g[1] * 0.012, z + g[2] * 0.012) - 0.012) * 38, 0.6, 1.04));
  }
  return kopfGeo;
}
function teilnetz(g, test) { // Dreiecke nach Schwerpunkt auswählen, Eckpunkte teilen
  const o = g.clone(), P = g.attributes.position, ix = g.index.array, r = []; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]; if (test((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getY(a) + P.getY(b) + P.getY(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3)) r.push(a, b, c); }
  const neu = new Map(), pos = [], nor = [], hell = [], idx = r.map((i) => { if (!neu.has(i)) { neu.set(i, pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(o.attributes.normal.getX(i), o.attributes.normal.getY(i), o.attributes.normal.getZ(i)); hell.push(o.attributes.hell.getX(i)); } return neu.get(i); });
  const A = P.constructor, q = o; q.deleteAttribute('hell'); q.setAttribute('position', new A(new Float32Array(pos), 3)); q.setAttribute('normal', new A(new Float32Array(nor), 3)); q.setAttribute('hell', new A(new Float32Array(hell), 1)); q.setIndex(idx); return q;
}
const aufdicken = (g, d) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const k = typeof d === 'function' ? d(P.getX(i), P.getY(i), P.getZ(i)) : d; P.setXYZ(i, P.getX(i) + N.getX(i) * k, P.getY(i) + N.getY(i) * k, P.getZ(i) + N.getZ(i) * k); } return g; };
/** Haut des Kopfes (Kopie), dicke = Abstand über der Haut, test = Ausschnitt. Für Sturmhauben, Kapuzen, Masken. */
export const kopfhaut = (test, dicke = 0) => { const g = weich ? glaetten(verforme(teilnetz(kopfNetz(), test), zart, false)) : teilnetz(kopfNetz(), test); return aufdicken(gesicht ? umformen(g, gesicht) : g, dicke); };
// Eigene Gesichtsform eines Kostüms: gesicht(x, y, z) → [x, y, z] in Koordinaten des Kopfgelenks (kopf(b, { gesicht })). Ausschnitte (test) gelten weiter für das unverformte Gesicht.
let gesicht = null;
const amGesicht = (p) => (gesicht ? gesicht(...p) : p);
/** Führt fn mit der Gesichtsform aus, damit eigene Bärte, Frisuren und Masken aus kopfhaut() mitgeformt werden. */
export function mitGesicht(form, fn) { const alt = gesicht; gesicht = form; try { return fn(); } finally { gesicht = alt; } }
function umformen(g, f) { // Punkte und Normalen (über zwei verschobene Tangenten)
  const P = g.attributes.position, N = g.attributes.normal, e = 0.0008;
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], h = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = len(...a) || 1; return a.map((v) => v / l); };
    const t = norm(kreuz(h, n)), b = kreuz(n, t), q = f(...p), r = (d) => f(p[0] + d[0] * e, p[1] + d[1] * e, p[2] + d[2] * e).map((v, k) => v - q[k]), m = norm(kreuz(r(t), r(b)));
    P.setXYZ(i, ...q); N.setXYZ(i, ...m);
  }
  return g;
}
// Zarteres Gesicht: schmalerer Kiefer und Hals, kleinere Nase, flachere Brauen (nur Formänderung unterhalb der Augen)
let weich = false;
const glaetten = (g) => { const p = g.attributes.position, n = g.attributes.normal, h = g.attributes.hell; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.0058, y = (p.getY(i) - 0.16) / 0.0095, z = (p.getZ(i) - 0.0) / 0.0095, l = len(x, y, z) || 1, k = p.getY(i) > 0.05 ? 0.38 : 0, a = [n.getX(i) * (1 - k) + x / l * k, n.getY(i) * (1 - k) + y / l * k, n.getZ(i) * (1 - k) + z / l * k], q = len(...a); n.setXYZ(i, a[0] / q, a[1] / q, a[2] / q); h.setX(i, 0.5 + h.getX(i) * 0.5); } return g; };
const zart = (x, y, z) => { const k = 1 - 0.13 * stufe(0.145, 0.085, y) - 0.05 * stufe(0.05, 0.0, y), n = Math.exp(-(x * x) / 0.00016) * stufe(0.105, 0.12, y) * stufe(0.18, 0.165, y); return [x * k, y + 0.004 * stufe(0.09, 0.05, y) * (z < -0.02 ? 1 : 0), z + n * Math.max(0, -z - 0.094) * 0.42 + 0.0035 * stufe(0.17, 0.182, y) * stufe(0.2, 0.19, y) * (z < -0.05 ? 1 : 0) + (y < 0.05 ? -(z - 0.012) * 0.12 * stufe(0.05, 0.0, y) : 0)]; };
const gewHals = (x, y, z) => { const k = stufe(-0.04, 0.035, y); return ['torso', 1 - k, 'head', k]; };

const istLippe = (x, y, z) => z < -0.07 && Math.abs(x) < 0.0235 - Math.abs(y - 0.1018) * 0.9 && y > 0.0918 && y < 0.1112 - Math.abs(Math.abs(x) - 0.005) * 0.12;
/** haaransatz: true, wenn Kopfhaut mit Haar bedeckt ist */
export const imHaar = (x, y, z) => y > 0.222 - 0.03 * stufe(0.03, 0.07, Math.abs(x)) - stufe(-0.05, 0.02, z) * 0.1 + (z < -0.02 && z > -0.05 && Math.abs(x) > 0.055 ? -0.02 : 0);
export function kopf(bau, { haare = 1, bart = 0.5, sturmhaube = false, saat = 1, wimpern = false, unterHut = false, zartesGesicht = false, gesicht: form = null, brauen = 1 } = {}) {
  weich = zartesGesicht; gesicht = form;
  if (sturmhaube) { // Haut nur um die Augen, darüber Strick
    bau.add('head', 'haut', 'haut', kopfhaut((x, y, z) => z < -0.02 && y > 0.138 && y < 0.2));
    const offen = (x, y, z) => z < -0.03 && ((y - 0.167) / 0.0215) ** 2 + (Math.max(0, Math.abs(x) - 0.028) / 0.028) ** 2 < 1;
    const h = gewichte(kopfhaut((x, y, z) => !offen(x, y, z), (x, y, z) => 0.0035 + 0.0022 * rausch(x * 60, y * 95, z * 60) + (offen(x * 0.93, 0.167 + (y - 0.167) * 0.82, z) ? 0.003 : 0)), gewHals); bau.add('head', 'haube', 'wolle', h);
  } else {
    bau.add('head', 'haut', 'haut', gewichte(kopfhaut((x, y, z) => !istLippe(x, y, z) && !(unterHut && y > 0.232)), gewHals)); bau.add('head', 'lippe', 'lippe', kopfhaut(istLippe, 0.0001));
    if (bart > 0) bau.add('head', 'haar', 'haar', fell(kopfhaut((x, y, z) => z < 0.0 && y < 0.122 - 0.0 && y > 0.035 && !istLippe(x, y, z) && !(z < -0.075 && Math.abs(x) < 0.03 && y > 0.113) && y < 0.075 + stufe(0.028, 0.06, Math.abs(x)) * 0.07 + (z < -0.075 && Math.abs(x) < 0.03 ? 0.05 : 0)), { n: Math.round(260 * bart), lang: 0.0035 + 0.008 * Math.max(0, bart - 0.6), dick: 0.0008, neig: [0, -0.9, 0], saat: 3 + saat, wurzel: 0.75, spitze: 1.05 }));
  }
  // Augen: Lederhaut, Iris, Pupille als Ringe einer Kugel; Lider als Kugelstreifen darüber
  const [ax, ay, az, ar] = AUGE;
  for (const s of [-1, 1]) {
    const o = amGesicht([s * ax, ay, az]), um = (t0, tl, seg, r) => xf(schale(r, 0, PI * 2, t0, tl, 14, seg), ...o, -PI / 2, 0, 0);
    bau.add('head', 'weiss_auge', 'auge', um(0.5, 1.1, 4, ar)); bau.add('head', 'iris', 'auge', um(0.22, 0.29, 2, ar + 0.0003)); bau.add('head', 0x050505, 'auge', um(0, 0.23, 2, ar + 0.0005));
    const lid = (oben) => flaeche(12, 4, (u, v) => {
      const w = (u - 0.5) * 2, az_ = w * 1.18, kante = oben ? 0.27 * Math.sqrt(Math.max(0, 1 - w * w)) + 0.02 * w * s - 0.06 : -0.25 * Math.sqrt(Math.max(0, 1 - w * w)) + 0.02 * w * s - 0.03, e = misch(kante, oben ? 1.05 : -0.95, v), r = ar + 0.0016 + (v < 0.1 ? -0.0006 : 0) + v * 0.0016;
      return [o[0] + r * sin(az_) * cos(e), o[1] + r * sin(e), o[2] - r * cos(az_) * cos(e), v < 0.1 ? 0.34 : 0.7 + 0.3 * v];
    }, { offen: true, dreh: !oben });
    bau.add('head', 'haut', 'haut', lid(true), lid(false));
    const braue = flaeche(8, 2, (u, v) => { const x = 0.011 + u * 0.04, y = 0.1835 + 0.0055 * sin(u * 2.3) - u * u * 0.004 + (v - 0.5) * 0.0065 * brauen * (1 - u * 0.55); let z = -0.12; for (let i = 0; i < 30; i++) z += kopfSdf(x, y, z) * 0.8; return amGesicht([s * x, y, z - 0.0004]); }, { offen: true, dreh: s > 0 });
    if (!sturmhaube && brauen) bau.add('head', 'braue', 'haar', fell(braue, { n: Math.round(60 * brauen), lang: 0.0075, dick: 0.0007, neig: [s * 1.3, 0.35, 0.1], streu: 0.25, saat: 9 + s }));
    if (wimpern) bau.add('head', 0x0c0a09, 'haar', fell(flaeche(8, 1, (u, v) => { const w = (u - 0.5) * 1.9, e = 0.30 * Math.sqrt(1 - w * w) - 0.02 + v * 0.04, r = ar + 0.002; return [o[0] + r * sin(w * 1.18) * cos(e), o[1] + r * sin(e), o[2] - r * cos(w * 1.18) * cos(e)]; }, { offen: true, dreh: false }), { n: 40, lang: 0.006, dick: 0.0004, neig: [s * 0.3, 0.5, 0], streu: 0.1 }));
    if (!sturmhaube) { // Ohr: Muschel mit Rand
      const ohr = flaeche(14, 6, (u, v) => { const a = u * PI * 2, k = sin(v * PI / 2), rr = 0.95 + 0.05 * cos(a), tief = (v < 0.55 ? 0.0085 * stufe(0, 0.5, v) : 0.0085 - 0.006 * stufe(0.6, 1, v)) + 0.0015 * sin(a * 2 + 1) * (1 - v); const R = 1 - v; return [tief, sin(a) * 0.031 * R * rr + (sin(a) < 0 ? 0.004 * R : 0), cos(a) * 0.0175 * R * (1 + 0.18 * sin(a)), v > 0.62 ? 0.62 : 1 - 0.1 * k]; }, { dreh: null });
      bau.add('head', 'haut', 'haut', xf(xf(ohr, 0, 0, 0, 0, 0, 0, s, 1, 1), ...amGesicht([s * 0.0725, 0.152, 0.018]), 0.18, -s * 0.42, s * 0.08));
      if (s < 0) ohr.index.array.reverse();
    }
  }
  if (haare && !sturmhaube) haarschnitt(bau, haare, saat, unterHut ? (x, y, z) => imHaar(x, y, z) && y < 0.2 : imHaar);
  weich = false; gesicht = null;
}
/** Kurzhaar: Kappe über der Kopfhaut plus Haarspitzen. lang 1 = Kurzhaar, 0.4 = geschoren, 2 = voll. */
export function haarschnitt(bau, lang = 1, saat = 1, test = imHaar) {
  const kappe = kopfhaut(test, (x, y, z) => 0.0035 * Math.min(lang, 1.6) + (y > 0.25 ? 0.004 * lang : 0) + 0.002 * rausch(x * 70, y * 40, z * 70));
  const H = kappe.attributes.hell; for (let i = 0; i < H.count; i++) H.setX(i, 0.62); bau.add('head', 'haar', 'haar', kappe);
  bau.add('head', 'haar', 'haar', fell(kappe, { n: Math.round(270 * Math.min(1.4, 0.6 + lang * 0.4)), lang: 0.011 * lang + 0.003, dick: 0.0031, streu: 0.32, saat, neig: (x, y, z) => [x * 5, y > 0.24 ? 0.1 : -1, y > 0.24 ? -0.9 : 0.5], wurzel: 0.6, spitze: 1.25 }));
}

// ---------- Kopfbedeckungen ----------
export function helm(bau) { // Einsatzhelm mit Stoffbezug, Schienen, Aufnahme, Kinnriemen und Gehörschutz
  const f = (a, v) => { const el = v * 1.72, c = cos(a), rand = 0.062 * stufe(0.1, -0.7, c) - 0.012, y0 = 0.196, s = Math.sin(Math.min(el, PI / 2)), h = cos(Math.min(el, PI / 2)); return [sin(a) * s * 0.106, y0 + h * 0.112 - Math.max(0, v - 0.8) / 0.2 * (0.004 + rand), 0.008 - c * s * 0.128]; };
  const aussen = flaeche(26, 10, (u, v) => { const a = u * PI * 2, p = f(a, v), k = 0.0012 * rausch(p[0] * 40, p[1] * 40, p[2] * 40); return [p[0] * (1 + k * 8), p[1] + k, p[2] * (1 + k * 8), v > 0.97 ? 0.6 : 1]; });
  const innen = flaeche(20, 2, (u, v) => { const a = u * PI * 2, p = f(a, 1 - v * 0.5); return [p[0] * 0.955, p[1] + 0.001, p[2] * 0.955 + 0.0004, 0.35]; }, { dreh: null }); innen.index.array.reverse();
  bau.add('head', 'helm', 'tarn', aussen); bau.add('head', 'schwarz', 'polymer', verforme(innen, (x, y, z) => [x, y, z]));
  bau.add('head', 'schwarz', 'polymer', kissen(0.036, 0.042, 0.012, 0, 0.252, -0.1115, 0.52, 0, 0, { e: 0.3, nu: 12, nv: 5 }), box(0.02, 0.022, 0.012, 0, 0.253, -0.1185, 0.52));
  for (const s of [-1, 1]) {
    bau.add('head', 'schwarz', 'polymer', box(0.007, 0.022, 0.1, s * 0.1055, 0.212, 0.004, 0, s * -0.02, s * -0.06), box(0.011, 0.007, 0.096, s * 0.108, 0.219, 0.004), box(0.01, 0.012, 0.022, s * 0.103, 0.226, -0.065, 0, s * 0.5, 0));
    bau.add('head', 'gurt', 'cordura', box(0.05, 0.03, 0.004, s * 0.056, 0.282, 0.012, 0, 0, s * -0.62), xf(schlaufe([[s * 0.093, 0.19, -0.03], [s * 0.08, 0.13, -0.035], [s * 0.052, 0.075, -0.058], [0, 0.047, -0.078]], 0.014, 0.0025), 0, 0, 0), schlaufe([[s * 0.097, 0.18, 0.045], [s * 0.09, 0.14, 0.01], [s * 0.076, 0.112, -0.035]], 0.013, 0.0025));
    ohrschuetzer(bau, s, 0.004);
  }
  bau.add('head', 0x30332c, 'cordura', box(0.05, 0.03, 0.022, 0, 0.225, 0.137, -0.35)); // Gegengewicht
}
/** Flachband entlang Punkten (Breite b, Dicke d) – Riemen, Gurte. oben = Richtung der Bandbreite. */
export function schlaufe(pts, b, d, n = 10, quer = null) {
  const pos = []; for (let i = 0; i <= n; i++) pos.push(kurve(pts.map((p, k) => [k, ...p]), i / n * (pts.length - 1)));
  return flaeche(4, n, (u, v) => {
    const i = Math.round(v * n), A = pos[Math.max(0, i - 1)], B = pos[Math.min(n, i + 1)], p = pos[i], T = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = quer || [0, 0, 1]; let w = [T[1] * q[2] - T[2] * q[1], T[2] * q[0] - T[0] * q[2], T[0] * q[1] - T[1] * q[0]]; let l = len(...w) || 1; w = w.map((c) => c / l);
    let q2 = [w[1] * T[2] - w[2] * T[1], w[2] * T[0] - w[0] * T[2], w[0] * T[1] - w[1] * T[0]]; l = len(...q2) || 1; q2 = q2.map((c) => c / l); const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]][Math.round(u * 4) % 4], a = k[0] * b / 2, c = k[1] * d / 2;
    return [p[0] + q2[0] * a + w[0] * c, p[1] + q2[1] * a + w[1] * c, p[2] + q2[2] * a + w[2] * c];
  });
}
export function ohrschuetzer(bau, s, dx = 0) {
  const x = s * (0.086 + dx);
  bau.add('head', 'geraet', 'polymer', kissen(0.03, 0.074, 0.056, x + s * 0.008, 0.156, 0.016, 0, 0, s * -0.05, { e: 0.5, nu: 14, nv: 7 }), box(0.004, 0.036, 0.022, x + s * 0.0235, 0.158, 0.016)); bau.add('head', 'schwarz', 'gummi', kissen(0.022, 0.08, 0.062, x - s * 0.01, 0.156, 0.016, 0, 0, s * -0.05, { e: 0.6, nu: 14, nv: 5 }));
}
export function headset(bau) {
  for (const s of [-1, 1]) ohrschuetzer(bau, s, 0.003);
  bau.add('head', 'schwarz', 'gummi', ring(0.101, 0.0055, 0, 0.19, 0.014, 0, 0, 0, 1, 1.08, 2.2, 22, 6, PI)); bau.add('head', 'schwarz', 'polymer', rohr([[-0.1, 0.135, 0.0], [-0.098, 0.108, -0.045], [-0.055, 0.096, -0.092], [-0.026, 0.099, -0.108]], 0.0022, 12, 5), kissen(0.018, 0.011, 0.012, -0.022, 0.0995, -0.1085, 0, 0, 0, { e: 0.7, nu: 8, nv: 4 }));
}
export function muetze(bau) { // Strickmütze mit Umschlag
  const m = flaeche(36, 12, (u, v) => { const a = u * PI * 2, el = Math.min(1, v * 1.25) * PI / 2, r = sin(el), um = v > 0.8, rip = 0.0016 * Math.abs(sin(a * 18)), k = 0.003 * rausch(cos(a) * 3, v * 7, sin(a) * 3), t = um ? 0.006 + 0.003 * sin((v - 0.8) / 0.2 * PI) : 0.001; return [sin(a) * r * (0.088 + rip + k + t), 0.205 + cos(el) * 0.1 - Math.max(0, v - 0.8) * 0.17 + (r < 0.5 ? k * 2 : 0) + 0.014 * cos(a + PI) * v, 0.012 + cos(a) * r * (0.111 + rip + k + t) + (1 - r) * 0.018, (rip > 0.0011 ? 1.06 : 0.8) * (v > 0.76 && v < 0.82 ? 0.6 : 1)]; });
  bau.add('head', 'kappe', 'wolle', m);
}
export function feldkappe(bau, ob = 'stoff') { // Einsatzkappe mit Schirm, Nähten und Klettfeld
  bau.add('head', 'kappe', ob, flaeche(30, 11, (u, v) => { const a = u * PI * 2, el = Math.min(1, v * 1.12) * PI / 2, r = Math.pow(sin(el), 0.86), naht = 0.0012 * Math.max(0, 1 - Math.abs(((u * 6) % 1) - 0.5) * 14), k = 0.0022 * rausch(cos(a) * 2, v * 4, sin(a) * 2); return [sin(a) * r * (0.0865 + k - naht), 0.203 + cos(el) * 0.092 - Math.max(0, v - 0.89) * 0.2, 0.01 + cos(a) * r * (0.1085 + k - naht), 1 - naht * 200]; }));
  const schirm = (o) => flaeche(16, 5, (u, v) => { const w = (u - 0.5) * 2, a = w * 1.12, x = sin(a) * misch(0.084, 0.082, v), z = 0.01 - cos(a) * 0.106 - v * 0.068 * Math.pow(cos(w * 1.45), 0.7), y = 0.203 - w * w * 0.017 * (0.4 + v) - v * 0.016 + (o ? 0.002 : -0.002); return [x, y, z, o ? 1 : 0.7]; }, { offen: true, dreh: o });
  bau.add('head', 'kappe', ob, schirm(true), schirm(false)); bau.add('head', 'kappe', ob, sph(0.006, 0, 0.297, 0.01, 1, 0.5, 1, 8, 5));
}
/** Schlauchtuch: Falten um Hals (und Nase, wenn hoch). */
export function schlauchtuch(bau, hoch, farbe = 'tuch') {
  if (hoch) bau.add('head', farbe, 'stoff', gewichte(kopfhaut((x, y, z) => y > 0.02 && y < 0.143 - stufe(0.02, 0.09, z) * 0.02, (x, y, z) => 0.0045 + 0.0035 * Math.abs(rausch(x * 22, y * 70 + x * 25, z * 22)) + (y > 0.132 ? 0.002 : 0)), gewHals));
  bau.add('torso', farbe, 'stoff', gewichte(flaeche(30, 10, (u, v) => { const a = u * PI * 2, w = v * PI * 1.25 - 0.5, f = 0.007 * rausch(cos(a) * 1.5, v * 9 + sin(a) * 1.4, sin(a) * 1.5), r = 0.068 + 0.024 * sin(w) + f; return [sin(a) * r * 1.06, 0.535 - v * 0.09 + 0.012 * cos(a) - (cos(a) < 0 ? 0.03 * v : 0), 0.008 + cos(a) * r, 0.92 + f * 22]; }), (x, y) => { const k = stufe(0.46, 0.54, y) * 0.7; return ['torso', 1 - k, 'head', k]; }));
}

// ---------- Kleidung ----------
export function kleidung(bau, { ob = 'tarn', obHose = 'tarn', aermel = true, falten = 1, handschuhe = 'leder', stiefel = true, knoechel = null, knie = true, weit = 0, grob = 1 } = {}) {
  const w = weit, N = (n) => Math.round(n * grob);
  // Jacke
  bau.add('torso', 'jacke', ob, gewichte(stoffrohr([[0.505, 0.066, 0.064, 0, 0.012], [0.478, 0.074, 0.07, 0, 0.012], [0.452, 0.112, 0.08, 0, 0.012], [0.42, 0.17, 0.097, 0, 0.01], [0.36, 0.186, 0.114, 0, 0.004], [0.27, 0.18 + w, 0.121 + w, 0, -0.003], [0.15, 0.167 + w, 0.115 + w, 0, -0.002], [0.05, 0.16 + w, 0.11 + w, 0, 0], [-0.03, 0.166 + w, 0.115 + w, 0, 0.002], [-0.09, 0.176 + w, 0.126 + w, 0, 0.004], [-0.16, 0.194 + w, 0.14 + w, 0, 0.004]], N(26), N(21), (y) => falten * (0.004 + 0.007 * glocke(y, 0.02, 0.1) + 0.004 * glocke(y, 0.33, 0.08)) * (y > 0.44 ? 0.3 : 1), 3), gewTorso));
  // Hosenbund und Schritt
  bau.add('hips', 'hose', obHose, gewichte(stoffrohr([[0.03, 0.158, 0.108, 0, 0.002], [-0.03, 0.164, 0.112, 0, 0.004], [-0.07, 0.15, 0.104, 0, 0.004], [-0.1, 0.09, 0.084, 0, 0.004], [-0.122, 0.04, 0.056, 0, 0.004], [-0.128, 0.002, 0.004, 0, 0.004]], N(28), N(10), () => 0.003, 8), (x, y, z) => { const b = stufe(0.04, 0.16, Math.abs(x)) * stufe(0.0, -0.12, y) * 0.5; return ['hips', 1 - b, x < 0 ? 'legL' : 'legR', b]; }));
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R';
    // Ärmel: ein durchgehender Schlauch von der Schulter bis zum Handgelenk
    bau.add('arm' + n, 'jacke', ob, gewichte(stoffrohr([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.056, 0.057, -s * 0.016, 0.003], [-0.01, 0.063, 0.066, -s * 0.009, 0], [-0.08, 0.057 + w, 0.062 + w, -s * 0.002, 0], [-0.17, 0.05 + w, 0.055 + w, 0, 0], [-0.26, 0.046 + w, 0.05 + w, 0, 0.002], [-0.31, 0.048 + w, 0.05 + w, 0, 0], [-0.39, 0.044 + w, 0.045 + w, 0, -0.001], [-0.46, 0.04, 0.042, 0, 0], [-0.497, 0.033, 0.036, 0, 0], [-0.502, 0.02, 0.02, 0, 0]], N(14), N(25), (y) => falten * (0.0025 + 0.0085 * glocke(y, -0.28, 0.075) + 0.004 * glocke(y, -0.44, 0.05) + 0.004 * glocke(y, -0.03, 0.05)), 11 + s), gewArm(s)));
    // Hosenbein mit Beintasche, in den Stiefel gebauscht
    bau.add('leg' + n, 'hose', obHose, gewichte(stoffrohr([[0.05, 0.068, 0.088, 0, 0.004], [0.0, 0.08, 0.098, 0, 0.003], [-0.04, 0.09, 0.105, 0, 0.002], [-0.07, 0.092 + w, 0.103 + w, 0, 0], [-0.17, 0.085 + w, 0.092 + w, 0, -0.002], [-0.3, 0.074 + w, 0.08 + w, 0, -0.003], [-0.41, 0.065 + w, 0.069 + w, 0, -0.002], [-0.47, 0.065 + w, 0.068 + w, 0, 0.003], [-0.54, 0.066 + w, 0.072 + w, 0, 0.011], [-0.61, 0.064 + w, 0.068 + w, 0, 0.009], [-0.655, 0.064 + w, 0.066 + w, 0, 0.004], [-0.685, 0.052, 0.054, 0, 0.002], [-0.7, 0.03, 0.03, 0, 0]], N(16), N(27), (y) => falten * (0.0035 + 0.01 * glocke(y, -0.43, 0.085) + 0.007 * glocke(y, -0.64, 0.045) + 0.005 * glocke(y, -0.03, 0.06)), 21 + s), gewBein(s)));
    if (obHose === 'tarn') { bau.add('leg' + n, 'hose', obHose, kissen(0.03, 0.15, 0.12, s * 0.091, -0.235, 0.0, 0, 0, s * 0.07, { e: 0.35, knitter: 0.003, nu: 14, nv: 7, saat: 4 + s }), kissen(0.036, 0.045, 0.126, s * 0.0945, -0.173, 0.0, 0, 0, s * 0.07, { e: 0.35, nu: 14, nv: 4 })); }
    if (knie) kniepolster(bau, s);
    if (stiefel) stiefelpaar(bau, s); else if (knoechel) unterbein(bau, s, knoechel);
    if (handschuhe) hand(bau, s, 'handschuh', handschuhe);
  }
}
/** Bein vom Hosenende (gut 10 cm über dem Fuß) bis in den Fuß. Nötig bei jedem Kostüm ohne Stiefel, sonst schweben die Füße. dick = Radius oben, fein = Radius am Knöchel. */
export function unterbein(bau, s, { farbe = 'hose', ob = 'stoff', dick = 0.064, fein = 0.056 } = {}) {
  const n = s < 0 ? 'L' : 'R';
  bau.add('shin' + n, farbe, ob, gewichte(stoffrohr([[-0.19, dick * 0.9, dick * 0.95, 0, 0.004], [-0.24, dick, dick * 1.04, 0, 0.004], [-0.33, misch(dick, fein, 0.6), misch(dick, fein, 0.5), 0, 0.003], [-0.385, fein, fein * 1.08, 0, 0.002], [-0.435, fein, fein * 1.12, 0, -0.002], [-0.445, fein * 0.7, fein * 0.8, 0, -0.002]], 16, 12, () => 0.002, 41 + s), (x, y) => { const f = stufe(-0.33, -0.42, y); return ['shin' + n, 1 - f, 'foot' + n, f]; }));
}
export function kniepolster(bau, s) {
  const n = s < 0 ? 'L' : 'R', g = kissen(0.115, 0.15, 0.04, 0, -0.008, -0.066, 0.02, 0, 0, { e: 0.6, nu: 18, nv: 8 }); biege(g, 5.5);
  bau.add('shin' + n, 'schwarz', 'polymer', g); const p = kissen(0.066, 0.076, 0.03, 0, -0.004, -0.0755, 0, 0, 0, { e: 0.55, nu: 14, nv: 6 }); biege(p, 4); bau.add('shin' + n, 'geraet', 'gummi', p);
  for (const y of [0.034, -0.05]) bau.add('shin' + n, 'gurt', 'cordura', gewichte(ring(0.07, 0.004, 0, y, 0.002, PI / 2, 0, 0, 1, 1.06, 3.6, 20, 4), () => ['leg' + n, y > 0 ? 0.5 : 0, 'shin' + n, y > 0 ? 0.5 : 1]));
}
/** Schuhform entlang Z: Querschnitt mit flacher Sohle. */
export function schuh(breite = 1, hoehe = 1) {
  const tab = [[0.082, 0.012, 0.016], [0.076, 0.03, 0.028], [0.05, 0.038, 0.042], [0.01, 0.039, 0.05], [-0.04, 0.041, 0.047], [-0.09, 0.0475, 0.034], [-0.14, 0.049, 0.026], [-0.18, 0.042, 0.021], [-0.203, 0.027, 0.0155], [-0.212, 0.008, 0.008]];
  return flaeche(14, 12, (u, v) => { const z = misch(0.082, -0.212, v), [b, h] = kurve(tab, z), a = u * PI * 2, y = sin(a) > 0 ? sin(a) : sin(a) * 0.55; const e = Math.pow(Math.abs(cos(a)), 0.75) * Math.sign(cos(a)); return [e * b * breite, -0.074 + h * hoehe * 0.55 + y * h * hoehe + 0.0018 * rausch(z * 60, a * 2), z, 1]; });
}
export function stiefelpaar(bau, s, farbe = 'stiefel', ob = 'leder_alt') {
  const n = s < 0 ? 'L' : 'R', gew = (x, y) => { const f = stufe(-0.33, -0.42, y); return ['shin' + n, 1 - f, 'foot' + n, f]; };
  bau.add('shin' + n, farbe, ob, gewichte(stoffrohr([[-0.243, 0.05, 0.052, 0, 0.004], [-0.246, 0.0585, 0.062, 0, 0.004], [-0.262, 0.0575, 0.061, 0, 0.004], [-0.31, 0.05, 0.055, 0, 0.003], [-0.36, 0.044, 0.051, 0, 0.002], [-0.4, 0.043, 0.055, 0, 0], [-0.43, 0.043, 0.062, 0, -0.004], [-0.445, 0.035, 0.05, 0, -0.004]], 14, 10, (y) => 0.0016 + 0.0035 * glocke(y, -0.37, 0.035), 31 + s), gew));
  bau.add('foot' + n, farbe, ob, schuh());
  const sohle = (y0, y1, k) => flaeche(16, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.148 - 0.066, [b] = kurve([[0.09, 0.03], [0.05, 0.04], [0, 0.039], [-0.05, 0.043], [-0.12, 0.052], [-0.17, 0.048], [-0.22, 0.02]], z), x = Math.sign(sin(a)) * Math.min(b, Math.abs(sin(a)) * 0.075) * k, r = v < 0.1 || v > 0.9 ? 0 : 1; return [r ? x : x * 0.02, v < 0.5 ? y0 : y1, r ? z * 1 : -0.066 + (z + 0.066) * 0.02, 1]; });
  bau.add('foot' + n, 'schwarz', 'gummi', sohle(-0.062, -0.08, 1.04)); for (let i = 0; i < 5; i++) bau.add('foot' + n, 'schwarz', 'gummi', box(0.1 - (i === 0 || i === 4 ? 0.02 : 0), 0.012, 0.02, 0, -0.077, 0.045 - i * 0.053));
  bau.add('foot' + n, 'schwarz', 'gummi', schuhkappe());
  for (let i = 0; i < 5; i++) { const y = -0.275 - i * 0.031, z = kurve([[-0.27, -0.06], [-0.35, -0.052], [-0.41, -0.068]], y)[0]; bau.add('shin' + n, 'schnuer', 'stoff', gewichte(rohr([[-0.02, y - 0.004, z + 0.007], [0, y + 0.004 * (i % 2 ? 1 : -1), z - 0.003], [0.02, y - 0.004, z + 0.007]], 0.0022, 4, 4), gew)); }
  bau.add('foot' + n, 'schnuer', 'stoff', rohr([[-0.024, -0.012, -0.052], [0, -0.004, -0.062], [0.024, -0.012, -0.052]], 0.0022, 4, 4), rohr([[-0.026, -0.024, -0.075], [0, -0.015, -0.082], [0.026, -0.024, -0.075]], 0.0022, 4, 4));
}
const schuhkappe = () => flaeche(12, 3, (u, v) => { const z = misch(-0.155, -0.2145, Math.sqrt(v)), [b, h] = kurve([[-0.14, 0.0505, 0.027], [-0.18, 0.0435, 0.022], [-0.203, 0.029, 0.0165], [-0.215, 0.006, 0.008]], z), a = u * PI * 2, y = sin(a) > 0 ? sin(a) : sin(a) * 0.55; return [Math.pow(Math.abs(cos(a)), 0.75) * Math.sign(cos(a)) * b, -0.074 + h * 0.55 + y * h, z]; });

// ---------- Ausrüstung ----------
export function guertel(bau, taschen = true) {
  bau.add('hips', 'gurt', 'cordura', flaeche(30, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.006 : 0; return [sin(a) * (0.183 + d), 0.03 - v * 0.05, 0.004 + cos(a) * (0.134 + d)]; })); bau.add('hips', 'schwarz', 'metall', box(0.055, 0.042, 0.012, 0, 0.005, -0.134));
  if (!taschen) return;
  const t = (a, w, h, d, y = -0.02, e = 0.3) => { const x = sin(a) * (0.186 + d / 2), z = -cos(a) * (0.137 + d / 2); bau.add('hips', 'traeger', 'cordura', kissen(w, h, d, x, y, z, 0, -a, 0, { e, knitter: 0.002, nu: 14, nv: 7, saat: a }), kissen(w * 1.04, h * 0.34, d * 1.1, x, y + h * 0.36, z, 0, -a, 0, { e: 0.3, nu: 14, nv: 4 })); };
  t(-1.05, 0.062, 0.105, 0.036); t(-1.6, 0.08, 0.12, 0.06, -0.03); t(-2.45, 0.11, 0.1, 0.055, -0.02, 0.4); t(2.5, 0.1, 0.1, 0.05); t(1.05, 0.05, 0.1, 0.034);
  // Holster am rechten Oberschenkel
  bau.add('legR', 'schwarz', 'polymer', kissen(0.04, 0.19, 0.075, 0.112, -0.12, -0.012, 0.05, 0, 0.05, { e: 0.35, nu: 12, nv: 7 }), kissen(0.03, 0.075, 0.034, 0.113, -0.022, 0.022, -0.32, 0, 0.05, { e: 0.4, nu: 10, nv: 5 }), box(0.028, 0.03, 0.13, 0.113, -0.052, -0.02, 0.05)); bau.add('legR', 'gurt', 'cordura', ring(0.093, 0.004, 0, -0.17, 0, PI / 2, 0, 0, 1, 1.08, 5, 22, 4), box(0.006, 0.12, 0.05, 0.1, 0.03, 0.0, 0, 0, 0.06));
}
export function weste(bau, { taschen = true, funk = true, ob = 'cordura' } = {}) {
  const p = (w, h, d, x, y, z, k, o = {}) => biege(kissen(w, h, d, x, y, z, 0, 0, 0, { e: 0.28, nu: 22, nv: 9, knitter: 0.0015, ...o }), k);
  // Front- und Rückenplatte, Kummerbund, Schultergurte
  bau.add('torso', 'traeger', ob, p(0.29, 0.31, 0.046, 0, 0.245, -0.142, 1.9), p(0.29, 0.32, 0.044, 0, 0.25, 0.14, -1.9), flaeche(34, 5, (u, v) => { const a = u * PI * 2, d = (v === 0 || v === 1 ? -0.01 : 0) + 0.0015 * sin(v * 18); return [sin(a) * (0.196 + d), 0.205 - v * 0.14, cos(a) * (0.144 + d), 1]; }));
  for (const s of [-1, 1]) {
    bau.add('torso', 'traeger', ob, gewichte(schlaufe([[s * 0.1, 0.36, -0.148], [s * 0.108, 0.42, -0.106], [s * 0.112, 0.456, -0.03], [s * 0.112, 0.454, 0.045], [s * 0.106, 0.41, 0.12], [s * 0.1, 0.34, 0.15]], 0.058, 0.012, 12, [1, 0, 0]), () => ['torso', 1]));
    bau.add('torso', 'schwarz', 'polymer', box(0.05, 0.034, 0.01, s * 0.105, 0.392, -0.146, -0.45));
  }
  for (let i = 0; i < 4; i++) bau.add('torso', 'gurt', 'cordura', biege(kissen(0.25, 0.019, 0.006, 0, 0.268 + i * 0.03, -0.166, 0, 0, 0, { e: 0.2, nu: 18, nv: 3 }), 1.9), biege(kissen(0.25, 0.019, 0.006, 0, 0.14 + i * 0.045, 0.163, 0, 0, 0, { e: 0.2, nu: 18, nv: 3 }), -1.9));
  if (taschen) {
    for (let i = -1; i <= 1; i++) { // drei Magazintaschen mit sichtbaren Magazinen
      const x = i * 0.083, z = -0.186 + x * x * 1.9; bau.add('torso', 'traeger', ob, kissen(0.077, 0.125, 0.04, x, 0.15, z, 0, -i * 0.28, 0, { e: 0.26, knitter: 0.002, nu: 16, nv: 7, saat: i + 3 })); bau.add('torso', 'schwarz', 'polymer', kissen(0.06, 0.075, 0.023, x, 0.215, z + 0.003, 0.05, -i * 0.28, 0, { e: 0.25, nu: 12, nv: 4 }), box(0.063, 0.01, 0.026, x, 0.25, z + 0.001, 0.05, -i * 0.28, 0)); bau.add('torso', 'gurt', 'cordura', box(0.016, 0.1, 0.004, x, 0.2, z - 0.0195, 0.12, -i * 0.28, 0), box(0.074, 0.012, 0.003, x, 0.135, z - 0.0205, 0, -i * 0.28, 0)); }
    bau.add('torso', 'traeger', ob, kissen(0.14, 0.075, 0.026, 0.0, 0.335, -0.172, 0, 0, 0, { e: 0.28, knitter: 0.0015, nu: 16, nv: 6 })); bau.add('torso', 'abzeichen', 'stoff', box(0.075, 0.034, 0.004, 0, 0.342, -0.186));
    bau.add('torso', 'traeger', ob, kissen(0.05, 0.15, 0.075, -0.205, 0.16, -0.02, 0, 0, 0, { e: 0.35, knitter: 0.003 }), kissen(0.052, 0.13, 0.09, 0.205, 0.15, -0.01, 0, 0, 0, { e: 0.35, knitter: 0.003 }));
  }
  if (funk) { bau.add('torso', 'schwarz', 'polymer', kissen(0.042, 0.105, 0.032, -0.118, 0.33, -0.166, 0, 0.35, 0, { e: 0.3, nu: 12, nv: 6 }), cyl(0.0035, 0.0045, 0.17, 6, -0.133, 0.455, -0.155, 0.05, 0, 0.06), kissen(0.03, 0.045, 0.02, 0.104, 0.368, -0.166, -0.4, 0, 0.1, { e: 0.4, nu: 10, nv: 5 }), rohr([[0.104, 0.35, -0.172], [0.135, 0.3, -0.168], [0.16, 0.22, -0.142], [0.19, 0.2, -0.07]], 0.0032, 12, 5)); }
}
export function rucksack(bau, { ob = 'cordura', farbe = 'rucksack' } = {}) {
  const o = { e: 0.38, knitter: 0.006, nu: 22, nv: 11 };
  bau.add('torso', farbe, ob, kissen(0.29, 0.41, 0.13, 0, 0.225, 0.225, -0.03, 0, 0, o), kissen(0.24, 0.2, 0.075, 0, 0.15, 0.298, 0, 0, 0, { ...o, saat: 4 }), kissen(0.2, 0.1, 0.06, 0, 0.33, 0.286, -0.12, 0, 0, { ...o, saat: 6, nv: 7 }), kissen(0.06, 0.22, 0.09, -0.155, 0.15, 0.225, 0, 0, 0, { ...o, nu: 14, saat: 8 }), kissen(0.06, 0.22, 0.09, 0.155, 0.15, 0.225, 0, 0, 0, { ...o, nu: 14, saat: 9 }));
  bau.add('torso', 'gurt', 'cordura', ring(0.024, 0.005, 0, 0.418, 0.2, 0, 0, 0, 1.4, 1, 1, 10, 5, PI)); for (const s of [-1, 1]) bau.add('torso', 'gurt', 'cordura', schlaufe([[s * 0.075, 0.42, 0.24], [s * 0.078, 0.36, 0.312], [s * 0.078, 0.25, 0.335], [s * 0.078, 0.1, 0.338], [s * 0.078, 0.04, 0.29]], 0.02, 0.004, 12, [1, 0, 0])); for (let i = 0; i < 3; i++) bau.add('torso', 'gurt', 'cordura', box(0.2, 0.018, 0.004, 0, 0.1 + i * 0.045, 0.337)); for (const s of [-1, 1]) bau.add('torso', 'schwarz', 'polymer', box(0.026, 0.024, 0.008, s * 0.078, 0.245, 0.338));
}
export function rolle(bau, farbe = 'rucksack') { bau.add('torso', farbe, 'stoff', flaeche(14, 14, (u, v) => { const a = u * PI * 2, x = (v - 0.5) * 0.38, r = (Math.abs(v - 0.5) > 0.49 ? 0.012 : 0.058) + 0.004 * rausch(x * 30, a * 2, 3); return [x, 0.475 + sin(a) * r, 0.215 + cos(a) * r]; })); for (const s of [-1, 1]) bau.add('torso', 'gurt', 'leder', ring(0.062, 0.004, s * 0.1, 0.475, 0.215, 0, PI / 2, 0, 1, 1, 4, 18, 4)); }
export { PI, sin, cos, glocke, falte };
