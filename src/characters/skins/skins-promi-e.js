// Skins „Deutsche Parodien B“: Käpt’n Protz, Lady Glamour, Der Kock. Eigene Namen und Embleme, freundlich gemeint.
import { flaeche, xf, box, kissen, sph, cyl, ring, rohr, gewichte, rausch, dreh, stufe, misch, klemm, doppelt, kurve, form, platte } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, niet } from './teile.js';
import * as A from './skins-promi-a.js';
import * as B from './skins-promi-b.js';
import * as C from './skins-promi-c.js';
import { NORMAL, breiter, kopfform, gesicht, vollbart, schnurrbart, kurzarm, halskette, uhr, kurzhaar, hautfarben, JEANS_WEIT } from './skins-promi-teile.js';

const { gl } = A;

// ---------- 1. Käpt’n Protz ----------
const gesichtProtz = kopfform({ wange: 1.04, kiefer: 1.06, hals: 1.12, nase: 0.002, backe: 0.0015 });
function protz(b, K) {
  const P = A.rumpfForm(breiter(NORMAL, 1.04), { brust: 0.01 }), kante = (y) => 0.008 + 0.36 * stufe(0.27, 0.46, y), falten = (w, y) => K.falte(w, y, 3) * (0.0018 + 0.006 * gl(y, 0.0, 0.1) + 0.003 * gl(y, 0.33, 0.08));
  // Haut im offenen Kragen, weißes Hemd, Ärmel bis zum Ellbogen aufgekrempelt
  b.add('torso', 'haut', 'haut', gewichte(A.huelle(P, 0.5, 0.22, 32, 10, { d: (w, h) => -0.002 - 0.012 * stufe(0.466, 0.496, h) }), K.gewTorso));
  A.jacke(b, K, P, 'hemd', 'satin', { kante, d: 0.007, y1: -0.13, falten, dick: 0.0035 }); A.nackteArme(b, K, 0.98, -0.1);
  for (const [n, s] of SEITEN) {
    const F = A.armForm(s, 1), g = K.gewArm(s); b.add('arm' + n, 'hemd', 'satin', gewichte(A.huelle(F, 0.066, -0.3, 18, 15, { saum: 0.012, d: (w, y) => 0.008 + 0.008 * stufe(-0.03, -0.18, y) - (y > 0.045 ? 0.006 : 0), falten: (w, y) => K.falte(w, y, 9 + s) * (0.002 + 0.006 * stufe(-0.1, -0.25, y)) }), g), gewichte(A.huelle(F, -0.272, -0.312, 18, 4, { d: 0.021, saum: 0.012, falten: (w, y) => 0.002 * K.falte(w, y, 4) }), g));
    // Schulterklappen mit goldenen Streifen
    const M = (q) => gewichte(xf(q, s * 0.148, 0.4595, 0.004, 0, 0, -s * 0.36), K.gewTorso); b.add('torso', 'marine', 'stoff', M(kissen(0.115, 0.012, 0.054, 0, 0.008, 0, 0, 0, 0, { e: 0.3, nu: 16, nv: 5 }))); for (const q of [-0.012, 0.008, 0.028]) b.add('torso', 'gold', 'satin', M(box(0.009, 0.004, 0.052, s * q, 0.0145, 0))); b.add('torso', 'gold', 'messing', M(niet(0.006, [-s * 0.043, 0.013, 0], [0, 1, 0])));
    // Brusttasche und Kragenecke
    b.add('torso', 'hemd', 'satin', gewichte(A.richtig(flaeche(8, 6, (u, v) => [...P(s * misch(0.42, 0.88, u), misch(0.325, 0.235, v), 0.0125 + falten(s * 0.6, 0.28) - (u === 0 || u === 1 || v === 1 ? 0.005 : 0)), v < 0.2 ? 0.86 : 1], { offen: true, dreh: false }), [s * 0.6, 0, -1]), K.gewTorso));
    b.add('torso', 'hemd', 'satin', gewichte(doppelt(A.richtig(flaeche(7, 12, (u, v) => { const w = misch(2.9, 0.36, v), h = stufe(1, -0.4, cos(w)), q = u, spitz = 0.034 * gl(v, 1, 0.22) * q; const r = misch(0.074, 0.098, q); return [s * sin(w) * r * 1.08, 0.49 + 0.016 * h - q * (0.032 + 0.01 * (1 - h)) - spitz, 0.012 - cos(w) * r - spitz * 0.55, 1.02 - 0.1 * (1 - q)]; }, { offen: true, dreh: false }), [s, 0, -0.4])), (x, y) => { const k = stufe(0.46, 0.53, y) * 0.5; return ['torso', 1 - k, 'head', k]; }));
  }
  for (let i = 0; i < 5; i++) b.add('torso', 'gold', 'messing', gewichte(niet(0.0056, P(0, 0.235 - i * 0.075, 0.0125), [0, 0, -1]), K.gewTorso));
  halskette(b, K, P, 'gold', { tief: 0.365, abstand: 0.0045, r: 0.0074, d: 0.0027, n: 58 }); { const p = P(0, 0.352, 0.006), M = (g) => gewichte(xf(g, p[0], p[1], p[2]), K.gewTorso); b.add('torso', 'gold', 'messing', M(ring(0.0085, 0.0022, 0, 0.004, 0, 0, 0, 0, 1, 1, 1, 14, 5)), M(box(0.0038, 0.03, 0.0038, 0, -0.018, 0)), M(rohr([[-0.013, -0.024, 0], [-0.008, -0.034, 0], [0, -0.037, 0], [0.008, -0.034, 0], [0.013, -0.024, 0]], 0.002, 12, 5)), M(box(0.017, 0.0032, 0.0032, 0, -0.008, 0))); }
  uhr(b, 'gold', 'marine', { r: 0.0355 });
  // Helle Hose, Bootsschuhe
  A.hose(b, K, 'hose', 'stoff', {}); B.schuhe(b, K, 'schuh', 'leder', { breit: 1, hoch: 0.92, sohlenfarbe: 'hemd', absatz: 0 });
  // Kopf: gebräunt, graublond, Dreitagebart; Kapitänsmütze
  const V = gesicht(b, K, gesichtProtz, { unterHut: true, braue: 0.0062, lacht: true }); A.bartschatten(b, V, { dunkel: 0.72, stoppeln: 520, farbe: 'haar', lang: 0.0026 });
  kurzhaar(b, K, gesichtProtz, { hoch: 0, seite: 0.007, n: 420, lang: 0.014, oben: 0.5, ansatz: A.ANSATZ.map(([w, e]) => [w, Math.min(e, 0.44)]) });
  { const M = (g) => xf(g, 0, 0.229, 0.004, 0.07, 0, 0.03), T = [[1, 0.0], [1.0, 0.03], [1.03, 0.034], [1.24, 0.052], [1.32, 0.066], [1.27, 0.077], [0.9, 0.088], [0.4, 0.093], [0.001, 0.094]];
    b.add('head', 'hemd', 'stoff', M(flaeche(38, 16, (u, v) => { const w = u * PI * 2, [r, y] = kurve(T.map((q, i) => [i, ...q]), v * 8), vo = Math.max(0, cos(w)), k = 0.0016 * rausch(cos(w) * 4, v * 6, sin(w) * 4); return [sin(w) * (0.092 * r + k), y + 0.017 * vo * stufe(0.35, 0.6, v) * r, -cos(w) * (0.118 * r + k), v < 0.24 ? 0.9 : 1]; })));
    b.add('head', 'marine', 'stoff', M(flaeche(38, 3, (u, v) => { const w = u * PI * 2, d = v === 0 || v === 1 ? -0.003 : 0.003; return [sin(w) * (0.0935 + d), -0.004 + v * 0.036, -cos(w) * (0.1195 + d)]; }))); for (const y of [0.0005, 0.0265]) b.add('head', 'gold', 'satin', M(flaeche(38, 4, (u, v) => { const w = u * PI * 2, a = v * PI * 2; return [sin(w) * (0.0968 + cos(a) * 0.0018), y + sin(a) * 0.0026, -cos(w) * (0.1228 + cos(a) * 0.0018)]; })));
    const sch = (o) => flaeche(18, 5, (u, v) => { const w = (u - 0.5) * 2.3, r = v * 0.05 * Math.pow(cos(w * 0.68), 0.7), y = -0.002 - v * 0.02 - 0.014 * (w / 1.15) ** 2 * (0.3 + v * 0.7) + (o ? 0.0022 : 0); return [sin(w) * (0.0945 + r * 0.35), y, -cos(w) * 0.1205 - r, 1]; }, { offen: true, dreh: o }); b.add('head', 'schwarz', 'lack', M(sch(true)), M(sch(false)));
    const E = (g) => M(xf(g, 0, 0.049, -0.148, 0.16)); b.add('head', 'gold', 'messing', E(ring(0.0055, 0.0018, 0, 0.0155, 0, 0, 0, 0, 1, 1, 1, 12, 5)), E(box(0.0036, 0.03, 0.0036, 0, -0.002, 0)), E(box(0.015, 0.003, 0.003, 0, 0.007, 0)), E(rohr([[-0.014, -0.007, 0], [-0.009, -0.016, 0], [0, -0.019, 0], [0.009, -0.016, 0], [0.014, -0.007, 0]], 0.0021, 12, 5)), ...[-1, 1].map((s) => E(rohr([[s * 0.018, -0.014, 0.003], [s * 0.025, 0.0, 0.004], [s * 0.022, 0.014, 0.004]], 0.0026, 8, 5)))); }
}

// ---------- 2. Lady Glamour ----------
const gesichtGlamour = C.zartform({ laecheln: 0.0032, kinn: 0.007, lippen: 0.0032, breit: 1.0 });
function glamour(b, K) {
  const G = gesichtGlamour; K.kopf(b, { haare: 0, bart: 0, gesicht: G, zartesGesicht: true, wimpern: false, saat: 9, brauen: 0.7 }); const Z = C.hauttiefe(K, G); C.lidhaut(b, G, Z, { tief: 0.021, wulst: 0.0002 }); C.lidhaut(b, G, Z, { oben: true, tief: 0.0135 }); C.lippen(b, Z, { hoch: 0.003, breit: 0.0225, oben: 0.0074, unten: 0.0094, voll: 0.003 });
  A.sonnenbrille(b, G, { x: 0.036, y: 0.1635, w: 0.0315, h: 0.0265, z: -0.1025, e: 0.75 });
  for (const s of [-1, 1]) { b.add('head', 'gold', 'messing', kissen(0.004, 0.012, 0.014, s * 0.0815, 0.173, -0.035, 0, 0, 0, { e: 0.5, nu: 10, nv: 4 }), ring(0.017, 0.0026, s * 0.083, 0.104, 0.008, 0, PI / 2 - s * 0.3, 0, 1, 1, 1, 20, 6)); }
  // Blonde Mähne: große Wellen, ohne Pony, aus der Stirn gekämmt
  const { hinten, vorn, seite, kappe } = C.haarbahnen({ lang: 0.27, langVorn: 0.25, welle: 0.015, vor: 0.02, dick: 0.013, weit: 1.08 }), W = (g) => gewichte(g, C.gewHaar), teil = (H, a0, a1, nu, nv) => W(doppelt(flaeche(nu, nv, (u, v) => { const p = H(misch(a0, a1, u), v); return [p[0], p[1], p[2], 0.72 + 0.14 * Math.abs(sin(u * nu * 1.7)) + 0.12 * v]; }, { offen: true, dreh: true })));
  const strang = (H, a0, a1, um, n, saat) => { b.add('head', 'haar', 'satin', C.straehnen(H, { um, n, a0, a1, v0: [0, 0.3], v1: [0.78, 1.06], breit: 0.17, d: 0.009, nv: 13, saat }).map(W)); b.add('head', 'haar2', 'satin', C.straehnen(H, { um, n: Math.ceil(n / 2.2), a0, a1, v0: [0.03, 0.35], v1: [0.82, 1.04], breit: 0.09, d: 0.012, nv: 13, saat: saat + 20 }).map(W)); };
  b.add('head', 'haar', 'satin', teil(hinten, -1.65, 1.65, 19, 15)); strang(hinten, -1.7, 1.7, false, 32, 3);
  for (const s of [-1, 1]) { const H = vorn(s), a0 = s > 0 ? 1.3 : 2.4, a1 = s > 0 ? 2.4 : 1.3; b.add('head', 'haar', 'satin', teil(H, a0, a1, 6, 15)); strang(H, a0, a1, s < 0, 10, 5 + s); const Q = seite(s), q0 = s > 0 ? 1.1 : 1.85, q1 = s > 0 ? 1.85 : 1.1; b.add('head', 'haar', 'satin', teil(Q, q0, q1, 4, 10)); strang(Q, q0, q1, s < 0, 8, 15 + s); }
  // Stirnpartie: Seitenscheitel, zwei weiche Schwünge
  for (const s of [-1, 1]) { const H = (a, v, d = 0) => { const x0 = -0.022, t = v, x = x0 + (s > 0 ? misch(0.0, 0.112, t ** 0.8) : misch(0.0, -0.068, t ** 0.8)), tief = misch(-0.03, -0.085, a) * (1 - t * 0.45) - 0.01, y = 0.298 - 0.045 * a * a * (1 - 0.3 * t) - 0.085 * t ** 1.9 + 0.016 * sin(PI * t), k = 0.012 * sin(PI * Math.min(1, t * 1.1)); return [x + s * k * 0.4, y + d + k * 0.6, tief - d * 0.8 + 0.055 * t ** 2]; };
    b.add('head', 'haar', 'satin', W(doppelt(flaeche(8, 10, (u, v) => [...H(s > 0 ? 1 - u : u, v), 0.74 + 0.14 * Math.abs(sin(u * 13))], { offen: true, dreh: false })))); for (const [f, n, br, d, sa] of [['haar', 11, 0.13, 0.006, 31], ['haar2', 6, 0.07, 0.008, 41]]) b.add('head', f, 'satin', C.straehnen(H, { um: s < 0, n, a0: 0, a1: 1, v0: [0, 0.08], v1: [0.92, 1.05], breit: br, d, nv: 9, saat: sa + s }).map((g) => W(doppelt(g)))); }
  b.add('head', 'haar', 'satin', kappe(0.8));
  // Bluse mit Leopardenmuster
  const T = C.schlauch([[0.482, 0.063, 0.061, 0, 0.012], [0.455, 0.1, 0.077, 0, 0.012], [0.42, 0.164, 0.096, 0, 0.01], [0.36, 0.18, 0.118, 0, 0.002], [0.29, 0.174, 0.126, 0, -0.005], [0.2, 0.158, 0.113, 0, -0.003], [0.09, 0.146, 0.104, 0, 0], [-0.02, 0.162, 0.115, 0, 0.002], [-0.1, 0.186, 0.134, 0, 0.004], [-0.14, 0.196, 0.144, 0, 0.004], [-0.144, 0.18, 0.13, 0, 0.004]], (y) => (0.002 + 0.0045 * C.glocke(y, 0.05, 0.08)) * (y > 0.43 ? 0.3 : 1), 9);
  b.add('torso', 'leo', 'stoff', gewichte(flaeche(32, 24, (u, v) => T(u * PI * 2, misch(0.482, -0.144, v))), K.gewTorso)); b.add('torso', 'leo', 'stoff', gewichte(flaeche(28, 6, (u, v) => { const a = u * PI * 2, w = v * PI * 2, r = 0.066 + cos(w) * 0.005; return [sin(a) * r, 0.482 + 0.006 * cos(a) + sin(w) * 0.014, 0.011 + cos(a) * r, 0.9 + 0.12 * sin(w)]; }), K.gewTorso));
  const fl = (f, a, y, r, rad, saat, d) => flaeche(7, 1, (u, v) => { const w = u * PI * 2, q = r * v * (1 + 0.38 * rausch(cos(w) * 1.6 + saat * 3, sin(w) * 1.6, saat)); return f(a + cos(w) * q / rad, y + sin(w) * q * 1.15, d); }, { dreh: true });
  const flecken = (tb, F, y0, y1, reihen, um, rad, gew, saat) => { for (let i = 0; i < reihen; i++) for (let k = 0; k < um; k++) { const q = rausch(i * 3.7 + saat, k * 5.3), a = (k + (i % 2) * 0.5 + 0.3 * q) / um * PI * 2, y = misch(y0, y1, (i + 0.5 + 0.25 * rausch(k * 2.9, i * 4.1 + saat)) / reihen), r = 0.0155 + 0.003 * q; b.add(tb, 'leo2', 'stoff', gewichte(fl(F, a, y, r, rad, i * um + k + saat, 0.003), gew)); b.add(tb, 'leo3', 'stoff', gewichte(fl(F, a + 0.012 / rad * q, y + 0.001, r * 0.52, rad, i * um + k + saat + 7, 0.0042), gew)); } };
  flecken('torso', T, 0.44, -0.135, 13, 16, 0.15, K.gewTorso, 1);
  for (const [n, s] of SEITEN) {
    const M = C.schlauch([[0.058, 0.004, 0.004, -s * 0.03, 0.004], [0.05, 0.034, 0.036, -s * 0.026, 0.004], [0.028, 0.054, 0.055, -s * 0.016, 0.003], [-0.01, 0.06, 0.063, -s * 0.009, 0], [-0.08, 0.055, 0.06, -s * 0.002, 0], [-0.17, 0.052, 0.057, 0, 0], [-0.26, 0.052, 0.056, 0, 0.002], [-0.33, 0.056, 0.06, 0, 0], [-0.36, 0.058, 0.061, 0, 0], [-0.363, 0.046, 0.05, 0, 0]], (y) => 0.002 + 0.004 * C.glocke(y, -0.28, 0.06), 19 + s);
    b.add('arm' + n, 'leo', 'stoff', gewichte(flaeche(16, 18, (u, v) => M(u * PI * 2, misch(0.058, -0.363, v))), K.gewArm(s))); flecken('arm' + n, M, 0.02, -0.352, 10, 8, 0.055, K.gewArm(s), 60 + s); C.nackterArm(b, K, n, s, -0.3, 0.92);
    for (const [y, r] of [[-0.17, 0.034], [-0.182, 0.0325], [-0.194, 0.031]]) b.add('foreArm' + n, 'gold', 'messing', ring(r, 0.0026, 0, y, 0.001, PI / 2 + 0.1 * s, 0.06, 0, 0.95, 1.12, 1, 20, 5));
    // Weiße Hose, goldene Pumps
    b.add('leg' + n, 'hose', 'stoff', gewichte(flaeche(18, 24, (u, v) => { const L = [[0.05, 0.067, 0.087, 0.004], [0, 0.079, 0.096, 0.003], [-0.05, 0.088, 0.101, 0.002], [-0.17, 0.081, 0.088, -0.002], [-0.3, 0.068, 0.074, -0.003], [-0.41, 0.057, 0.061, -0.002], [-0.5, 0.054, 0.061, 0.006], [-0.6, 0.051, 0.06, 0.01], [-0.7, 0.044, 0.05, 0.006], [-0.79, 0.04, 0.046, 0.003], [-0.8, 0.032, 0.037, 0.003]], y = misch(0.05, -0.8, v), [rx, rz, cz] = kurve(L, y), a = u * PI * 2, f = K.falte(a, y, 5 + s) * (0.0012 + 0.003 * gl(y, -0.42, 0.05) + 0.002 * gl(y, -0.76, 0.03)); return [cos(a) * (rx + f), y, cz + sin(a) * (rz + f), 1 + f * 30]; }), K.gewBein(s)));
    b.add('shin' + n, 'haut', 'haut', gewichte(flaeche(12, 4, (u, v) => { const a = u * PI * 2; return [cos(a) * misch(0.032, 0.03, v), misch(-0.35, -0.43, v), 0.004 + sin(a) * misch(0.036, 0.04, v)]; }), (x, y) => { const q = stufe(-0.36, -0.42, y); return ['shin' + n, 1 - q, 'foot' + n, q]; }));
    b.add('foot' + n, 'gold', 'satin', xf(K.schuh(0.88, 0.78), 0, -0.006, 0)); b.add('foot' + n, 'haut', 'haut', sph(0.032, 0, -0.012, -0.055, 0.85, 0.5, 1.5, 12, 6)); b.add('foot' + n, 'gold', 'metall', cyl(0.017, 0.012, 0.04, 10, 0, -0.06, 0.056)); b.add('foot' + n, 'schwarz', 'gummi', flaeche(14, 3, (u, v) => { const a = u * PI * 2, z = cos(a) * 0.1 - 0.108, [q] = kurve([[0.0, 0.03], [-0.05, 0.038], [-0.12, 0.044], [-0.17, 0.038], [-0.21, 0.016]], z), k = v < 0.1 || v > 0.9 ? 0.02 : 1; return [Math.sign(sin(a)) * Math.min(q, Math.abs(sin(a)) * 0.08) * k, v < 0.5 ? -0.066 : -0.079, -0.108 + (z + 0.108) * k]; }));
  }
  C.bund(b, 'hose', 'stoff', -0.004); b.add('hips', 'gold', 'satin', flaeche(30, 3, (u, v) => { const a = u * PI * 2, y = 0.165 - v * 0.03, p = T(a, y - 0.08, v === 0 || v === 1 ? 0.0 : 0.0085); return [p[0], y, p[2]]; })); b.add('hips', 'gold', 'messing', ring(0.022, 0.0045, 0, 0.15, -0.117, 0, 0, 0, 1.15, 1, 1, 18, 6));
  const V = (w, y, d) => { const p = T(w - PI / 2, y, d); return [p[0], p[1], p[2]]; }; halskette(b, K, V, 'gold', { tief: 0.33, weit: 0.074, r: 0.0098, d: 0.0036, n: 48, abstand: 0.008 }); halskette(b, K, V, 'gold', { tief: 0.405, weit: 0.076, r: 0.007, d: 0.0026, n: 52, abstand: 0.008 });
}

// ---------- 3. Der Kock ----------
const gesichtKock = kopfform({ schlaefe: 1.03, wange: 1.12, kiefer: 1.12, hals: 1.2, nase: 0.0015, backe: 0.003, brauen: 0.002, lang: 0.003 });
function kock(b, K) {
  const P = A.rumpfForm(breiter(NORMAL, 1.13, 1.12), { brust: 0.006 }), J = kurzarm(b, K, P, { farbe: 'polo', dick: 1.1, tief: 0.02, weit: 0.013, armFarbe: 'polo', bund: 'schwarz', kragen: 'schwarz', falten: 0.9 }); A.nackteArme(b, K, 1.04, 0.0, 1.04);
  // Schwarze Steppung über den Schultern
  for (const m of [0, PI]) b.add('torso', 'schwarz', 'stoff', gewichte(A.richtig(flaeche(26, 7, (u, v) => { const q = (u - 0.5) * 2, w = m + q * PI / 2, y = misch(0.478, (m ? 0.375 : 0.4) - 0.012 * Math.abs(q), v), st = 0.0012 * Math.abs(sin((w * 9 + y * 95))) + 0.0012 * Math.abs(sin((w * 9 - y * 95))); return [...J(w, y, v === 1 ? -0.001 : 0.0022 + st), 0.8 + st * 130]; }, { offen: true, dreh: false }), [0, 0, m ? 1 : -1]), K.gewTorso));
  for (const [n, s] of SEITEN) { const F = A.armForm(s, 1.1); b.add('arm' + n, 'schwarz', 'stoff', gewichte(A.huelle(F, 0.066, -0.028, 20, 6, { d: (w, y) => (y > 0.045 ? 0.0065 : 0.0155), falten: (w, y) => 0.0012 * Math.abs(sin(w * 5 + y * 95)) + 0.0012 * Math.abs(sin(w * 5 - y * 95)), saum: 0.006 }), K.gewArm(s))); }
  // Knopfleiste und offener Kragen mit gelb-grauem Streifen
  b.add('torso', 'schwarz', 'stoff', gewichte(A.richtig(flaeche(4, 8, (u, v) => [...J(misch(-0.13, 0.13, u), misch(0.45, 0.285, v), u === 0 || u === 1 || v === 1 ? 0.0 : 0.0042), 0.9], { offen: true, dreh: false }), [0, 0, -1]), K.gewTorso)); for (let i = 0; i < 3; i++) b.add('torso', 'grau', 'lack', gewichte(niet(0.0048, J(0, 0.405 - i * 0.045, 0.004), [0, 0, -1]), K.gewTorso));
  const kg = (x, y) => { const k = stufe(0.46, 0.53, y) * 0.5; return ['torso', 1 - k, 'head', k]; }, KR = (s, w, q, d = 0) => { const h = stufe(1, -0.4, cos(w)), v = (2.95 - w) / (2.95 - 0.3), sp = 0.04 * gl(v, 1, 0.24) * q, r = misch(0.079, 0.106, q) + d; return [s * sin(w) * r * 1.08, 0.487 + 0.018 * h - q * 0.036 - sp + d * 0.5, 0.012 - cos(w) * r - sp * 0.5]; };
  for (const s of [-1, 1]) { b.add('torso', 'polo', 'stoff', gewichte(doppelt(A.richtig(flaeche(6, 14, (u, v) => [...KR(s, misch(2.95, 0.3, v), u), 1], { offen: true, dreh: false }), [s, 0, -0.4])), kg)); for (const [q0, q1, f] of [[0.7, 0.8, 'gelb'], [0.8, 0.88, 'grau']]) b.add('torso', f, 'stoff', gewichte(doppelt(A.richtig(flaeche(1, 14, (u, v) => [...KR(s, misch(2.95, 0.3, v), misch(q0, q1, u), 0.0016), 1], { offen: true, dreh: false }), [s, 0, -0.4])), kg)); }
  // Kamera am Gurt
  for (const s of [-1, 1]) b.add('torso', 'gurt', 'cordura', gewichte(doppelt(A.band(J, [[s * 1.5, 0.482], [s * 0.72, 0.448], [s * 0.42, 0.37], [s * 0.36, 0.28], [s * 0.33, 0.2]], 0.017, 0.008, { n: 22 })), K.gewTorso), gewichte(doppelt(A.band(J, [[s * 1.5, 0.482], [s * 2.3, 0.474], [s * PI, 0.466]], 0.017, 0.008, { n: 14 })), K.gewTorso));
  { const c = J(0, 0.17, 0.034), M = (g) => gewichte(xf(g, c[0], c[1], c[2], 0.06), K.gewTorso); b.add('torso', 'kamera', 'gummi', M(kissen(0.125, 0.078, 0.05, 0, 0, 0, 0, 0, 0, { e: 0.22, nu: 20, nv: 8 })), M(kissen(0.052, 0.034, 0.05, 0, 0.044, -0.004, 0, 0, 0, { e: 0.35, nu: 14, nv: 6 })), M(kissen(0.03, 0.082, 0.026, 0.05, 0, -0.024, 0, 0, 0, { e: 0.5, nu: 12, nv: 6 })));
    b.add('torso', 'kamera', 'polymer', M(xf(cyl(0.034, 0.035, 0.05, 26), 0, -0.004, -0.045, PI / 2)), M(xf(cyl(0.031, 0.031, 0.05, 26), 0, -0.004, -0.09, PI / 2))); b.add('torso', 'schwarz', 'gummi', ...[-0.04, -0.052, -0.08, -0.092].map((z) => M(ring(0.0345 - (z < -0.07 ? 0.003 : 0), 0.0026, 0, -0.004, z, 0, 0, 0, 1, 1, 1.4, 26, 5)))); b.add('torso', 'rot', 'lack', M(ring(0.0315, 0.0014, 0, -0.004, -0.108, 0, 0, 0, 1, 1, 1, 26, 4))); b.add('torso', 'linse', 'lack', M(xf(sph(0.027, 0, 0, 0, 1, 1, 0.25, 18, 8), 0, -0.004, -0.114))); b.add('torso', 'grau', 'metall', M(cyl(0.008, 0.008, 0.008, 12, 0.047, 0.041, -0.012)), M(cyl(0.011, 0.011, 0.009, 14, -0.045, 0.042, 0.002))); }
  A.hose(b, K, 'hose', 'stoff', { hell: A.jeansHell, tab: JEANS_WEIT.map(([y, x, z, c]) => [y, x * 1.06, z * 1.06, c]) }); for (const [n] of SEITEN) C.turnschuh(b, K, n);
  // Kopf: kurzes sandblondes Haar, rotblonder Bart, Brille mit klaren Gläsern
  const G = gesichtKock, V = gesicht(b, K, G, { braue: 0.0055, bogen: 0.003, brauenhoehe: 0.1865, saat: 7 }); vollbart(b, K, G, { voll: 0.0035, lang: 0.0058, n: 620 }); schnurrbart(b, V, { breit: 0.95, haengt: 0.012, dick: 0.0062 });
  kurzhaar(b, K, G, { hoch: 0.009, seite: 0.0032, n: 620, lang: 0.011, neig: (x, y) => (y > 0.235 ? [x * 5 + 0.5, 0.7, -0.6] : [0, -1.3, 0.5]), struppig: 0.0025 });
  A.sonnenbrille(b, G, { glaeser: false, x: 0.0345, y: 0.1645, w: 0.0275, h: 0.0175, z: -0.1035 });
  for (const s of [-1, 1]) b.glas('head', flaeche(20, 2, (u, v) => { const a = u * PI * 2, e = (q) => Math.sign(q) * Math.abs(q) ** 0.45, x = 0.0345 + e(cos(a)) * 0.0272 * v; return [s * x, 0.1645 + e(sin(a)) * 0.0173 * v, -0.1035 + 7 * x * x - 0.001 * (1 - v * v)]; }, { dreh: s < 0 }), { color: 0xdfe8ee, opacity: 0.12 });
}

const S = (id, name, rarity, desc, look, farben, bau) => ({ id, name, rarity, desc, look: { headStyle: 3, ...look }, farben, bau });
export const SKINS = [
  S('kaeptn-protz', 'Käpt’n Protz', 'epic', 'Parkt die Jacht grundsätzlich quer, damit auch alle sie sehen.',
    { jacket: 0xe8e6e0, pants: 0xd8cfb8, skin: 0xd69a6e, hair: 0x9a8468, scarf: 0xe8e6e0, leather: 0x7a4a2a, leatherDark: 0x2a2420, aermel: 0xba805a },
    { ...hautfarben(0xd69a6e, 0x9a5a48), hemd: 0xf0eee8, marine: 0x1c2a4c, gold: 0xd8a63c, schwarz: 0x0e0e10, leder: 0x6e4426, schuh: 0x74482a, zahn: 0xf8f6f0, braue: 0x7a6248, iris: 0x4c7a9a }, protz),
  S('lady-glamour', 'Lady Glamour', 'epic', 'Hat für jede Zone das passende Outfit und für jede Ruhe den passenden Ruf.',
    { jacket: 0xc89a5c, pants: 0xeceae4, skin: 0xe8b48c, hair: 0xd8b060, scarf: 0xc89a5c, leather: 0xd8a63c, leatherDark: 0x8a6a3a },
    { haar2: 0xf0d898, braue: 0x8a6238, iris: 0x4c86b8, mund: 0xc02440, leo: 0xc8985a, leo2: 0x2a1c14, leo3: 0x7a4a24, gold: 0xe0ac40, glas: 0x1c0e0a, gestell: 0x15100e, schwarz: 0x18130f, hose: 0xeceae4 }, glamour),
  S('der-kock', 'Der Kock', 'legendary', 'Erkennt jedes Flugzeug am Klang und hat die Kamera immer schon an.',
    { jacket: 0x5a1c2c, pants: 0x35414f, skin: 0xf0c0a0, hair: 0xa8845a, scarf: 0x5a1c2c, leather: 0x1c1a19, leatherDark: 0x1c1a19, aermel: 0xdcae90 },
    { ...hautfarben(0xf0c0a0, 0xb87868), polo: 0x6a2032, schwarz: 0x17181b, gelb: 0xd8b04c, grau: 0x9a9ea4, gurt: 0x1c1d20, kamera: 0x1a1b1e, rot: 0xb8261e, linse: 0x14203a, gestell: 0x4a2618, bart: 0xb8763c, braue: 0xa07a50, schuh: 0x26282d, schuh2: 0x6a2032, sohle: 0xdedcd4, socke: 0x2a2c30, schnur: 0xe8e6e0, iris: 0x5a86a0 }, kock),
];
// Unter den eigenen Lippen bleibt die Grundfarbe hautfarben (wie in skins-promi-c.js)
{ const L = SKINS[1], h = L.look.skin, k = (c, f) => Math.min(255, Math.round(((h >> c) & 255) * f)) << c; L.farben.lippe = L.farben.haut = k(16, 0.84) | k(8, 0.75) | k(0, 0.69); L.look.aermel = L.farben.haut; }
export const [vorschauKaeptnProtz, vorschauLadyGlamour, vorschauDerKock] = SKINS.map(ansicht);
