// Skins „Deutsche Parodien A“: Don Gastro, Masse-Maxe, Herr Zufrieden, Der Frittenchef. Eigene Namen und Embleme, freundlich gemeint.
import { flaeche, xf, box, kissen, sph, cyl, ring, rohr, gewichte, wuerfel, dreh, stufe, misch, doppelt, form, platte, schale, setze } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, niet } from './teile.js';
import * as A from './skins-promi-a.js';
import * as B from './skins-promi-b.js';
import * as C from './skins-promi-c.js';
import { NORMAL, breiter, kopfform, gesicht, vollbart, schnurrbart, kurzarm, halskette, schuerze, uhr, kurzhaar, hautfarben, JEANS_WEIT } from './skins-promi-teile.js';

const { gl } = A;

// ---------- 1. Don Gastro ----------
const gesichtGastro = kopfform({ wange: 1.06, kiefer: 1.08, hals: 1.16, nase: 0.003, backe: 0.002 });
function gastro(b, K) {
  const P = A.rumpfForm(breiter(NORMAL, 1.07), { brust: 0.01 });
  kurzarm(b, K, P, { dick: 1.06 }); A.nackteArme(b, K, 1.0, 0.0);
  const R = schuerze(b, K, P, ['schuerze'], { streifen: 12 });
  // Goldenes Schnitzel mit Zitronenscheibe auf dem Latz, Kochlöffel in der Tasche
  { const p = P(0, 0.225, 0.019), M = (g) => gewichte(xf(g, p[0], p[1], p[2]), K.gewTorso), q = wuerfel(4), rand = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2, r = 0.052 * (1 + 0.14 * sin(a * 2 + 0.6) + 0.07 * (q() - 0.5)); return [cos(a) * r * 1.18, sin(a) * r * 0.82]; });
    b.add('torso', 'schnitzel', 'brot', M(xf(platte(form(rand), 0.004, 0.003), 0, 0, -0.006))); b.add('torso', 'zitrone', 'vinyl', M(xf(cyl(0.017, 0.017, 0.004, 18), 0.036, 0.022, -0.0115, PI / 2))); b.add('torso', 'zitrone2', 'vinyl', ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * PI * 2; return M(xf(kissen(0.005, 0.011, 0.002, 0.036 + cos(a) * 0.0085, 0.022 + sin(a) * 0.0085, -0.0138, 0, 0, a - PI / 2, { e: 0.8, nu: 8, nv: 3 }))); })); }
  b.add('hips', 'schuerze2', 'cordura', gewichte(A.richtig(flaeche(10, 5, (u, v) => [...R(misch(0.35, 1.05, u), misch(0.02, -0.14, v), u === 0 || u === 1 || v === 1 ? -0.001 : 0.009), v === 0 ? 0.7 : 1], { offen: true, dreh: false }), [0.6, 0, -1]), () => ['hips', 0.8, 'legR', 0.2]));
  { const L = (g) => gewichte(xf(g, 0.125, 0.0, -0.158, 0.05, 0.4, -0.12), () => ['hips', 0.8, 'legR', 0.2]); b.add('hips', 'holzfarbe', 'holz', L(cyl(0.0055, 0.0065, 0.19, 9, 0, 0.0, 0)), L(sph(0.026, 0, 0.115, 0, 0.82, 1.2, 0.3, 14, 8))); }
  halskette(b, K, P, 'gold', { tief: 0.378 }); uhr(b, 'gold', 'schwarz');
  A.hose(b, K, 'hose', 'stoff', { hell: A.jeansHell, tab: JEANS_WEIT }); for (const [n] of SEITEN) C.turnschuh(b, K, n);
  const V = gesicht(b, K, gesichtGastro, { unterHut: true, braue: 0.0075, brauenhoehe: 0.186, lacht: true }); A.bartschatten(b, V, { dunkel: 0.55, stoppeln: 620, lang: 0.0032, farbe: 'bart' });
  kurzhaar(b, K, gesichtGastro, { hoch: 0, seite: 0.0025, n: 260, lang: 0.004, ansatz: A.ANSATZ.map(([w, e]) => [w, Math.min(e, 0.3)]) });
  K.feldkappe(b); b.add('head', 'gold', 'messing', xf(platte(form([[-0.024, -0.006], [-0.026, 0.014], [-0.012, 0.004], [0, 0.02], [0.012, 0.004], [0.026, 0.014], [0.024, -0.006]]), 0.003, 0.001), 0, 0.236, -0.1035, 0.32)); // Krone
  A.sonnenbrille(b, gesichtGastro, { h: 0.0195, w: 0.0285, x: 0.0355 });
}

// ---------- 2. Masse-Maxe ----------
const gesichtMaxe = kopfform({ wange: 1.05, kiefer: 1.13, hals: 1.42, nase: 0.002, kinn: 0.004, brauen: 0.004 });
const MASSE = [[0.575, 0.06, 0.058, 0.02], [0.545, 0.082, 0.074, 0.018], [0.515, 0.106, 0.086, 0.015], [0.482, 0.146, 0.1, 0.012], [0.455, 0.186, 0.112, 0.012], [0.418, 0.222, 0.128, 0.01], [0.36, 0.236, 0.15, 0.006], [0.28, 0.23, 0.15, 0], [0.15, 0.188, 0.126, 0], [0.05, 0.17, 0.116, 0], [-0.03, 0.172, 0.118, 0.002], [-0.1, 0.182, 0.128, 0.004]];
function maxe(b, K) {
  const P0 = A.rumpfForm(MASSE, { brust: 0.036, ruecken: 0.014 }), P = (w, y, d = 0) => { const p = P0(w, y, d), v = stufe(0.3, 0.9, cos(w)); return [p[0], p[1] - 0.055 * stufe(-0.5, 0.7, cos(w)) * stufe(0.48, 0.575, y), p[2] + 0.007 * gl(p[0], 0, 0.012) * v * stufe(0.17, 0.24, y) * stufe(0.44, 0.38, y)]; };
  b.add('torso', 'haut', 'haut', gewichte(A.huelle(P, 0.575, 0.02, 40, 28, { hell: (w, y) => 1 - 0.28 * gl(y, 0.258, 0.014) * stufe(0.3, 0.8, cos(w)) - 0.3 * gl(sin(w) * 0.22, 0, 0.011) * stufe(0.22, 0.27, y) * stufe(0.42, 0.37, y) * stufe(0.3, 0.8, cos(w)) }), K.gewTorso)); A.nackteArme(b, K, 1.42, 0.066, 1.16);
  // Stringer: schmale Träger, weit ausgeschnitten
  const sp = (y) => PI / 2 + 0.02 - 0.78 * stufe(0.1, 0.3, y), falten = (w, y) => K.falte(w, y, 3) * (0.0012 + 0.004 * gl(y, 0.04, 0.09)), oben = (w) => 0.275 + 0.065 * stufe(0.1, 0.8, Math.abs(w));
  for (const m of [0, PI]) {
    b.add('torso', 'shirt', 'stoff', gewichte(doppelt(A.richtig(flaeche(20, 18, (u, v) => { const q = (u - 0.5) * 2, y = misch(oben(q), -0.08, v); const w = m + q * sp(y); return [...P(w, y, 0.0055 + falten(w, y)), 1 - 0.2 * gl(y, 0.258, 0.016) * (m ? 0 : 1)]; }, { offen: true, dreh: false }), [0, 0, m ? 1 : -1])), K.gewTorso));
    for (const s of [-1, 1]) b.add('torso', 'shirt', 'stoff', gewichte(doppelt(A.band(P, [[m + s * 0.7, 0.315], [m + s * 0.66, 0.38], [m + s * 0.72, 0.43], [m + s * 0.98, 0.466], [m + s * 1.58, 0.476]], 0.03, 0.0058, { n: 18 })), K.gewTorso));
  }
  // Hantel als Aufdruck
  { const auf = (e) => b.add('torso', 'druck', 'stoff', gewichte(A.fleck((w, y, d) => P(w, y, 0.0055 + falten(w, y) + d), e, 0.0022, 3), K.gewTorso)), R = (x0, x1, y0, y1) => auf([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); R(-0.4, 0.4, 0.153, 0.143); for (const s of [-1, 1]) { R(s * 0.2, s * 0.27, 0.185, 0.111); R(s * 0.29, s * 0.35, 0.174, 0.122); } }
  // Gewichthebergürtel mit Schnalle, Handgelenkbandagen
  b.add('hips', 'gurt', 'leder_alt', flaeche(40, 5, (u, v) => { const w = u * PI * 2, h = misch(0.085, 0.13, stufe(0.2, -0.7, cos(w))), y = 0.115 + h * (0.5 - v), p = P(w, y - 0.08, v === 0 || v === 1 ? 0.004 : 0.0165); return [p[0], y, p[2], v < 0.25 || v > 0.75 ? 0.8 : 1]; }));
  b.add('hips', 'silber', 'chrom', box(0.05, 0.062, 0.008, 0, 0.115, -0.139)); b.add('hips', 'gurt', 'leder_alt', box(0.034, 0.044, 0.01, 0, 0.115, -0.14)); b.add('hips', 'silber', 'chrom', box(0.004, 0.03, 0.006, -0.006, 0.115, -0.146, 0, 0, PI / 2)); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const p = P(-0.42 - i * 0.12, 0.035 + q * 0.016, 0.017); b.add('hips', 'silber', 'chrom', niet(0.0042, [p[0], p[1] + 0.08, p[2]], [p[0], 0, p[2]])); }
  for (const [n, s] of SEITEN) b.add('arm' + n, 'bandage', 'stoff', gewichte(A.huelle(A.armForm(s, 1.42), -0.405, -0.49, 18, 10, { d: 0.004, saum: 0.006, falten: (w, y) => 0.0014 * sin(y * 420 + w) }), K.gewArm(s)));
  // Trainingshose mit Streifen, Turnschuhe
  const TAB = A.JEANS.map(([y, x, z, c]) => { const k = 1 + 0.17 * gl(y, -0.18, 0.14) + 0.06; return [y, x * k, z * k, c]; }); A.hose(b, K, 'hose', 'stoff', { tab: TAB, falten: 1.1, unten: -0.83 });
  for (const [n, s] of SEITEN) { const H = (w, y, d) => { const t = TAB, i = Math.max(0, t.findIndex((r) => r[0] <= y)), a = t[Math.max(0, i - 1)], c = t[i], k = a === c ? 0 : (y - a[0]) / (c[0] - a[0]), m = (q) => misch(a[q], c[q], k); return [sin(w) * (m(1) + d), y, m(3) - cos(w) * (m(2) + d)]; }; for (const q of [-0.09, 0.09]) b.add('leg' + n, 'druck', 'stoff', gewichte(A.band(H, [[s * (PI / 2 + q), -0.03], [s * (PI / 2 + q), -0.3], [s * (PI / 2 + q), -0.55], [s * (PI / 2 + q), -0.81]], 0.009, 0.0125, { n: 30 }), K.gewBein(s))); C.turnschuh(b, K, n, { klobig: 0.4 }); }
  const V = gesicht(b, K, gesichtMaxe, { braue: 0.0068, brauenhoehe: 0.181, bogen: 0.003, lacht: true }); A.bartschatten(b, V, { dunkel: 0.62, stoppeln: 480, farbe: 'haar' });
  kurzhaar(b, K, gesichtMaxe, { hoch: 0.006, seite: 0.0022, lang: 0.007, dick: 0.0017, n: 620, neig: (x, y) => (y > 0.23 ? [x * 4, 1.4, -0.4] : [0, -0.9, 0.3]) });
}

// ---------- 3. Herr Zufrieden ----------
const gesichtZufrieden = kopfform({ wange: 1.0, kiefer: 1.0, hals: 1.04, kinn: 0.002, lang: 0.006 });
function zufrieden(b, K) {
  const hw = (y) => (y > 0.13 ? 0.078 * stufe(0.09, 0.48, y) * 1.2 + 0.003 : 0.006 + (0.13 - y) * 0.06), oeff = (y) => B.winkel(hw(y), y);
  b.add('torso', 'hemd', 'satin', B.feld(K, 0.468, -0.1, (y) => 0.1 - 0.036 * stufe(0.4, 0.455, y), -0.001, { nu: 12, nv: 18, kn: 0.0012 })); B.hemdkragen(b, 'hemd', 'satin'); B.halsfuellung(b, 'hemd', 'satin');
  b.add('torso', 'krawatte', 'satin', xf(dreh([[0.004, -0.019], [0.0125, -0.014], [0.0195, 0.01], [0.017, 0.017], [0.004, 0.019]], 12), 0, 0.466, -0.072, -0.25, 0, 0, 1, 1, 0.62), B.feld(K, 0.45, 0.11, (y) => misch(0.036, 0.013, stufe(0.16, 0.45, y)), 0.005, { nu: 6, nv: 12, wolb: 0.004 }));
  for (let i = 0; i < 7; i++) { const y = 0.405 - i * 0.04, h = misch(0.034, 0.013, stufe(0.16, 0.45, y)) * 0.92; b.add('torso', 'streif', 'satin', gewichte(doppelt(flaeche(6, 1, (u, v) => { const q = (u - 0.5) * 2; return [...B.vorn(q * h, y + q * h * 0.55 - v * 0.009, 0.0062 + 0.004 * (1 - q * q)), 1]; }, { offen: true, dreh: true })), K.gewTorso)); }
  B.huelle(b, K, 'jacke', 'stoff', { y1: -0.2, oeff, d: 0.011, nv: 20, falten: 0.003 }); for (const s of [-1, 1]) B.revers(b, K, s, 'jacke', 'stoff', { unten: 0.135, breit: 0.07, oeff }); B.kragen(b, 'jacke', 'stoff', { a0: 0.74, r: 0.077, hoch: 0.5 });
  b.add('torso', 'knopf', 'lack', B.knopf(K, 0.008, 0.115, 0.013, 0.008), B.knopf(K, 0.012, 0.03, 0.013, 0.008));
  B.hosen(b, K, 'hose', 'stoff', B.GERADE, { falten: 0.7 }); B.schuhe(b, K, 'schuh', 'lack', { breit: 0.95, hoch: 0.93 });
  for (const s of [-1, 1]) {
    b.add('torso', 'jacke', 'stoff', B.feld(K, 0.02, -0.03, () => 0.045, 0.0155, { nu: 6, nv: 3, mitte: () => s * 0.108 })); B.aermel(b, K, s, 'jacke', 'stoff', { ende: -0.468, weit: 0.003, falten: 0.75, schulter: 0.003 }); B.handHaut(b, K, s);
    b.add('foreArm' + (s < 0 ? 'L' : 'R'), 'hemd', 'satin', flaeche(16, 3, (u, v) => { const a = u * PI * 2, r = v < 0.9 ? 0.0365 : 0.028; return [cos(a) * r * 0.95, misch(-0.175, -0.21, Math.min(1, v * 1.5)), sin(a) * r, 1.05]; }));
  }
  // Namensschild mit lachendem Gesicht, Einstecktuch
  { const [x, y, z] = B.vorn(-0.105, 0.292, 0.018), M = (g) => gewichte(xf(g, x, y, z, 0, 0.5, 0), K.gewTorso); b.add('torso', 'schild', 'vinyl', M(box(0.072, 0.034, 0.004))); b.add('torso', 'gelb', 'lack', M(xf(cyl(0.0125, 0.0125, 0.003, 18), 0.02, 0, -0.0025, PI / 2))); b.add('torso', 'knopf', 'lack', M(sph(0.0017, 0.0158, 0.0035, -0.0042, 1, 1.5, 0.4, 6, 4)), M(sph(0.0017, 0.0242, 0.0035, -0.0042, 1, 1.5, 0.4, 6, 4)), M(rohr([[0.0132, -0.0022, -0.0042], [0.02, -0.0072, -0.0042], [0.0268, -0.0022, -0.0042]], 0.0009, 8, 4)), M(box(0.032, 0.0035, 0.001, -0.013, 0.006, -0.0022)), M(box(0.024, 0.0025, 0.001, -0.009, -0.003, -0.0022)), M(box(0.028, 0.0025, 0.001, -0.011, -0.009, -0.0022))); }
  // Headset: schmaler Bügel, eine Muschel, Mikrofon
  b.add('head', 'geraet', 'polymer', rohr(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * PI * 1.06; return [sin(a) * 0.0885, 0.188 + cos(a) * 0.112, 0.014]; }), 0.0034, 30, 6)); for (const s of [-1, 1]) { b.add('head', 'geraet', 'gummi', kissen(0.02, 0.056, 0.05, s * 0.086, 0.153, 0.014, 0, 0, 0, { e: 0.8, nu: 16, nv: 6 })); b.add('head', 'silber', 'metall', xf(cyl(0.017, 0.019, 0.005, 16), s * 0.097, 0.153, 0.014, 0, 0, PI / 2)); }
  b.add('head', 'geraet', 'polymer', rohr([[0.094, 0.143, 0.004], [0.09, 0.118, -0.04], [0.066, 0.098, -0.086], [0.04, 0.092, -0.107]], 0.0022, 16, 5), kissen(0.02, 0.011, 0.012, 0.034, 0.0915, -0.11, 0, 0.5, 0, { e: 0.8, nu: 10, nv: 4 }));
  gesicht(b, K, gesichtZufrieden, { braue: 0.0058, lacht: true, bogen: 0.005 });
  kurzhaar(b, K, gesichtZufrieden, { hoch: 0.0115, seite: 0.0045, n: 520, lang: 0.012, streu: 0.12, struppig: 0.0008, neig: (x, y) => (y > 0.232 ? [2.2, -0.2, 0.5] : [0, -1.6, 0.9]), form: (x, y, z) => -0.0075 * gl(x, -0.036, 0.0045) * stufe(0.225, 0.25, y) * stufe(0.05, 0.0, z) + 0.006 * stufe(-0.03, 0.03, x) * stufe(0.0, -0.07, z) * stufe(0.22, 0.25, y) });
}

// ---------- 4. Der Frittenchef ----------
const gesichtFritte = kopfform({ wange: 1.05, kiefer: 1.06, hals: 1.14, nase: 0.0035, backe: 0.0015 });
function fritte(b, K) {
  const P = A.rumpfForm(breiter(NORMAL, 1.04), { brust: 0.008 }); kurzarm(b, K, P, { dick: 1.02, tief: 0.014 }); A.nackteArme(b, K, 0.98, 0.0);
  const R = schuerze(b, K, P, ['rot', 'weiss'], { streifen: 19, band: 'rot' });
  // Pommestüte in der Schürzentasche
  const gT = () => ['hips', 0.75, 'legR', 0.25]; b.add('hips', 'rot', 'cordura', gewichte(A.richtig(flaeche(10, 5, (u, v) => [...R(misch(0.3, 1.1, u), misch(0.02, -0.16, v), u === 0 || u === 1 || v === 1 ? -0.001 : 0.02), v === 0 ? 0.7 : 0.94], { offen: true, dreh: false }), [0.6, 0, -1]), gT));
  { const M = (g) => gewichte(xf(g, 0.118, 0.0, -0.166, 0.05, -0.6, 0), gT), r = wuerfel(8); b.add('hips', 'tuete', 'vinyl', M(dreh([[0.024, -0.07], [0.036, 0.035], [0.034, 0.036], [0.022, -0.068]], 16))); for (let i = 0; i < 17; i++) { const a = i * 2.4, q = 0.027 * Math.sqrt(i / 17), l = 0.075 + 0.03 * r(); b.add('hips', i % 3 ? 'pommes' : 'pommes2', 'teig', M(box(0.008, l, 0.008, cos(a) * q, 0.02 + l * 0.28, sin(a) * q, sin(a) * 0.25, a, -cos(a) * 0.25))); }
    b.add('hips', 'holzfarbe', 'holz', M(xf(platte(form([[-0.006, -0.02], [0.006, -0.02], [0.006, 0.03], [0.011, 0.04], [0.011, 0.062], [0.0065, 0.062], [0.005, 0.045], [-0.005, 0.045], [-0.0065, 0.062], [-0.011, 0.062], [-0.011, 0.04], [-0.006, 0.03]]), 0.002, 0.0005), 0.02, 0.045, -0.022, -0.1, 0, -0.25))); }
  // Soßenflecken
  for (const [a, y, r, f] of [[-0.35, -0.05, 0.02, 'ketchup'], [-0.62, -0.17, 0.012, 'mayo'], [0.1, -0.24, 0.016, 'ketchup'], [-0.12, -0.13, 0.009, 'mayo']]) b.add('hips', f, 'lack', gewichte(A.richtig(flaeche(14, 2, (u, v) => { const w = u * PI * 2, k = v * r * (1 + 0.25 * sin(w * 3 + a * 9)); return R(a + cos(w) * k / 0.2, y + sin(w) * k, 0.0032 - 0.002 * v); }, { dreh: false }), [sin(a), 0, -cos(a)]), () => ['hips', 1]));
  // Geschirrtuch am Bund
  b.add('hips', 'weiss', 'wolle', gewichte(doppelt(flaeche(8, 10, (u, v) => { const a = -1.75 + (u - 0.5) * 0.5, p = R(a, 0.1, 0.012 + 0.006 * sin(u * 14)); return [p[0] * (1 + 0.1 * v), 0.135 - v * 0.27 - 0.03 * u, p[2], 0.95 + 0.1 * sin(u * 14)]; }, { offen: true, dreh: true })), (x, y) => ['hips', 1 - 0.4 * stufe(0, -0.2, y), 'legL', 0.4 * stufe(0, -0.2, y)]));
  A.hose(b, K, 'hose', 'stoff', { hell: A.jeansHell, tab: JEANS_WEIT }); B.schuhe(b, K, 'clog', 'gummi', { breit: 1.1, hoch: 1.05, absatz: 0 });
  const V = gesicht(b, K, gesichtFritte, { unterHut: true, braue: 0.0078, lacht: false, bogen: 0.0045 }); schnurrbart(b, V, { breit: 1.15, haengt: 0.012, dick: 0.0075 });
  kurzhaar(b, K, gesichtFritte, { hoch: 0, seite: 0.005, n: 420, lang: 0.009, oben: 0.5, ansatz: A.ANSATZ.map(([w, e]) => [w, Math.min(e, 0.44)]) });
  // Papierschiffchen, leicht schräg
  { const M = (g) => xf(g, 0.006, 0.227, 0.004, 0.05, 0, -0.13), hut = (o) => flaeche(40, 6, (u, v) => { const w = u * PI * 2, c = cos(w), t = v, r = 1 - 0.93 * t ** 1.5, sp = Math.abs(c) ** 3; return [sin(w) * (0.0915 * r + 0.002) * (o ? 1 : 0.97), t * (0.07 + 0.005 * sp) - 0.004, -c * (0.119 + 0.012 * t) * (o ? 1 : 0.97), (o ? 1 : 0.5) - 0.12 * gl(t, 0.42, 0.05)]; }); b.add('head', 'weiss', 'stoff', M(hut(true)));
    b.add('head', 'rot', 'stoff', M(flaeche(40, 3, (u, v) => { const w = u * PI * 2, c = cos(w); return [sin(w) * (0.0955 - 0.0015 * v), v === 0 ? -0.006 : v * 0.03 - 0.004, -c * (0.1225 + 0.002 * v)]; }))); }
}

const S = (id, name, rarity, desc, look, farben, bau) => ({ id, name, rarity, desc, look: { headStyle: 3, ...look }, farben, bau });
export const SKINS = [
  S('don-gastro', 'Don Gastro', 'epic', 'Bei ihm ist der Teller nur dann voll, wenn man den Tisch nicht mehr sieht.',
    { jacket: 0x17181b, pants: 0x2c3440, skin: 0xdba47c, hair: 0x2a211c, scarf: 0x17181b, cap: 0x141518, leather: 0x1c1a19, leatherDark: 0x1c1a19, aermel: 0xc4906c },
    { ...hautfarben(0xdba47c, 0xa0604e), shirt: 0x1a1b1f, schuerze: 0x5a1c1a, schuerze2: 0x481614, gold: 0xd8a63c, schwarz: 0x101113, schnitzel: 0xb4702c, zitrone: 0xe8c83c, zitrone2: 0xf4e89a, holzfarbe: 0xb98a55, bart: 0x4a4038, zahn: 0xf0ece2, glas: 0x07080a, gestell: 0x0e0e10, schuh: 0xe6e4de, schuh2: 0xd8a63c, sohle: 0xdedcd4, socke: 0xe0ded8, schnur: 0xf0eee8, braue: 0x2a211c, iris: 0x4a3322 }, gastro),
  S('masse-maxe', 'Masse-Maxe', 'legendary', 'Passt durch keine Tür, aber die Tür war auch schlecht trainiert.',
    { jacket: 0x1c1d20, pants: 0x24262b, skin: 0xc98a5e, hair: 0x6a4a30, scarf: 0x1c1d20, leather: 0x6a4226, leatherDark: 0x2a2420, aermel: 0xb47c56 },
    { ...hautfarben(0xc98a5e, 0x96584a), shirt: 0x1b1c20, druck: 0xe0dcd2, gurt: 0x7a4a2a, silber: 0xc9ccd0, bandage: 0xb8261e, zahn: 0xf2eee4, schuh: 0x1e1f23, schuh2: 0xb8261e, sohle: 0xdedcd4, socke: 0xe0ded8, schnur: 0xe8e6e0, braue: 0x5a3e28, iris: 0x4f6f86 }, maxe),
  S('herr-zufrieden', 'Herr Zufrieden', 'epic', 'Kümmert sich persönlich um dein Anliegen. Deine Wartezeit beträgt noch drei Runden.',
    { jacket: 0x23262e, pants: 0x23262e, skin: 0xe6b692, hair: 0x33261d, scarf: 0x23262e, leather: 0x141416, leatherDark: 0x141416, aermel: 0x23262e },
    { ...hautfarben(0xe6b692, 0xac705e), hemd: 0xdfe6ee, krawatte: 0x24508c, streif: 0x8fb0d8, knopf: 0x0c0c0f, schuh: 0x0e0e10, schild: 0xeceae4, gelb: 0xe8b838, geraet: 0x18191c, silber: 0xb8bcc0, zahn: 0xf6f4ee, braue: 0x33261d, iris: 0x5a7486 }, zufrieden),
  S('der-frittenchef', 'Der Frittenchef', 'rare', 'Rot-weiß ist für ihn keine Bestellung, sondern eine Lebenseinstellung.',
    { jacket: 0xe6e2d8, pants: 0x35414f, skin: 0xe4ae88, hair: 0x4a3526, scarf: 0xe6e2d8, leather: 0x1a1a1c, leatherDark: 0x1a1a1c, aermel: 0xcc9a78 },
    { ...hautfarben(0xe4ae88, 0xa86a58), shirt: 0xe4e0d6, rot: 0xb8241c, weiss: 0xeceae2, tuete: 0xf0ece0, pommes: 0xe0ac3c, pommes2: 0xc88c2c, ketchup: 0x9c1408, mayo: 0xf0e8c8, holzfarbe: 0xd0a874, clog: 0x1a1a1c, bart: 0x4a3526, braue: 0x3c2a1e, iris: 0x4a6a4a }, fritte),
];
export const [vorschauDonGastro, vorschauMasseMaxe, vorschauHerrZufrieden, vorschauFrittenchef] = SKINS.map(ansicht);
