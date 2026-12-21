// Skins „Spaß und Start“: Pilzpilot, Kaktuskumpel, Blechwanderer, Pfadfinderin – Schaumstoff, Filz, Weißblech, Feldhemd.
import { flaeche, setze, xf, box, kissen, sph, sphR, cyl, ring, rohr, schale, gewichte, rausch, wuerfel, dreh, stufe, misch, cone, richte, doppelt, fell, klemm, blatt, form, platte, okta } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, aufKugel, amHals, amBein, latz, pelzkragen, niet, stulpe, bandende } from './teile.js';

// ---------- 1. Pilzpilot ----------
function pilz(b, K) {
  K.kleidung(b, { ob: 'wolle', obHose: 'cordura', falten: 1.2, knie: false, grob: 0.86 }); K.guertel(b); K.kopf(b, { haare: 0.8, bart: 0.7, unterHut: true, saat: 3 });
  // Hut aus bemaltem Schaumlatex: Oberseite, Krempenrand, Lamellen, Ring
  const H = (g) => xf(g, 0, 0.215, 0.012, -0.1, 0, 0.05), R = 0.25;
  const P = (a, t) => { const w = 1 + 0.03 * sin(a * 5 + 1) * t ** 3 + 0.02 * rausch(cos(a) * 2, sin(a) * 2, t * 2), r = sin(t * PI / 2) ** 0.92; return [sin(a) * R * r * w, 0.165 * Math.sqrt(Math.max(0, 1 - (r * 0.985) ** 2)) + 0.006 * rausch(sin(a) * 4, t * 4, cos(a) * 4) + 0.012 * sin(a * 3) * t ** 4, cos(a) * R * r * w]; };
  b.add('head', 'rot', 'latex', H(flaeche(38, 14, (u, v) => { const p = P(u * PI * 2, v); return [...p, 0.8 + 0.25 * (1 - v ** 3)]; })));
  b.add('head', 'creme', 'schaum', H(flaeche(60, 3, (u, v) => { const a = u * PI * 2, i = Math.round(u * 60) % 2, p = P(a, 1), k = [1, 0.97, 0.62, 0.42][Math.round(v * 3)]; return [p[0] * k, p[1] - (v === 0 ? 0 : 0.012 + (i ? 0.016 : 0) * (v < 1 ? 1 : 0.3)) + (1 - k) * 0.02, p[2] * k, i ? 1 : 0.5]; }, { dreh: null })));
  const W = wuerfel(12); for (let i = 0; i < 26; i++) { const a = i * 2.4, t = 0.12 + 0.8 * Math.sqrt((i + 0.4) / 26), p = P(a, t), q = P(a + 0.02, t), s = P(a, t + 0.02), e1 = q.map((v, k) => v - p[k]), e2 = s.map((v, k) => v - p[k]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], f = n[1] < 0 ? -1 : 1, r = 0.011 + 0.016 * W() * (1.2 - t * 0.6); b.add('head', 'weiss', 'schaum', H(richte(flaeche(9, 3, (u, v) => { const w = u * PI * 2, k = (1 + 0.22 * rausch(cos(w) * 2 + i, sin(w) * 2)) * r * cos(v * PI / 2); return [cos(w) * k, 0.006 * sin(v * PI / 2), sin(w) * k, 0.8 + 0.2 * v]; }), p, n.map((v) => v * f)))); }
  b.add('head', 'creme', 'filz', flaeche(28, 5, (u, v) => { const a = u * PI * 2, k = 0.004 * rausch(cos(a) * 4, v * 6, sin(a) * 4), r = 1 + 0.02 * sin(v * PI); return [sin(a) * (0.089 + k) * r, 0.25 - v * 0.052, 0.012 - cos(a) * (0.109 + k) * r, 0.9 + k * 30]; }));
  // Fliegerbrille am Hutband
  for (const s of [-1, 1]) { b.add('head', 'messing', 'messing', xf(cyl(0.03, 0.034, 0.022, 20), s * 0.036, 0.224, -0.108, PI / 2 - 0.12, 0, s * 0.0), ring(0.03, 0.0045, s * 0.036, 0.2255, -0.119, 0.12, 0, 0)); b.add('head', 0x33413f, 'lack', xf(cyl(0.027, 0.027, 0.003, 20), s * 0.036, 0.2255, -0.119, PI / 2 - 0.12, 0, 0)); } b.add('head', 'dunkel', 'leder', ring(0.096, 0.006, 0, 0.226, 0.012, PI / 2, 0, 0, 0.94, 1.14, 2.4, 26, 5), box(0.02, 0.008, 0.012, 0, 0.226, -0.116));
  // Latzhose, Lammfellkragen, Anstecker
  latz(b, 'hose', 'cordura', { breit: 0.34, breitOben: 0.24, oben: 0.34, unten: -0.12, z: 0.132, nv: 9 }); b.add('torso', 'hose', 'cordura', kissen(0.13, 0.095, 0.014, 0, 0.255, -0.142, 0, 0, 0, { e: 0.22 }), flaeche(30, 5, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.006 : 0.002 * rausch(cos(a) * 3, v * 4, sin(a) * 3); return [sin(a) * (0.176 + v * 0.008 + d), 0.115 - v * 0.21, 0.002 + cos(a) * (0.125 + v * 0.008 + d)]; }));
  for (const s of [-1, 1]) { b.add('torso', 'hose', 'cordura', K.schlaufe([[s * 0.1, 0.32, -0.134], [s * 0.105, 0.4, -0.118], [s * 0.112, 0.455, -0.03], [s * 0.1, 0.44, 0.06], [s * 0.06, 0.3, 0.124], [s * 0.04, 0.1, 0.13]], 0.042, 0.007, 14, [1, 0, 0])); b.add('torso', 'messing', 'messing', xf(cyl(0.014, 0.015, 0.006, 16), s * 0.101, 0.315, -0.141, PI / 2), box(0.03, 0.026, 0.004, s * 0.103, 0.355, -0.137, -0.15)); }
  b.add('torso', 'rot', 'latex', xf(schale(0.018, 0, PI * 2, 0, PI / 2, 12, 5), 0.0, 0.258, -0.152, -0.2, 0, 0, 1, 0.8, 0.5)); b.add('torso', 'creme', 'schaum', box(0.009, 0.018, 0.006, 0, 0.249, -0.151)); for (const [x, y] of [[-0.008, 0.266], [0.005, 0.27], [0.01, 0.262]]) b.add('torso', 'weiss', 'schaum', sph(0.0026, x, y, -0.1595, 1, 1, 0.5, 6, 4));
  pelzkragen(b, 'weiss');
  // Rucksack mit Rolle: ein Fallschirmpaket mit Waldboden obenauf
  K.rucksack(b); for (const [x, z, h, r] of [[0.07, 0.22, 0.08, 0.036], [0.02, 0.25, 0.05, 0.024], [0.11, 0.25, 0.04, 0.018]]) { b.add('torso', 'creme', 'schaum', flaeche(9, 4, (u, v) => { const a = u * PI * 2, q = r * misch(0.4, 0.26, v); return [x + cos(a) * q + 0.01 * v * v, 0.415 + v * h, z + sin(a) * q]; })); b.add('torso', 'rot', 'latex', schale(r, 0, PI * 2, 0, PI * 0.55, 14, 6, x + 0.01, 0.415 + h - r * 0.25, z, 0.1, 0, -0.15, 1, 0.8, 1)); for (let i = 0; i < 6; i++) { const [p, n] = aufKugel([x + 0.01, 0.415 + h - r * 0.25, z], [r, r * 0.8, r], i * 2.4, 0.3 + (i % 3) * 0.4); b.add('torso', 'weiss', 'schaum', richte(sph(r * 0.13, 0, 0, 0, 1, 0.35, 1, 7, 4), p, n)); } }
  const boden = kissen(0.24, 0.03, 0.1, 0.01, 0.425, 0.23, 0, 0, 0, { e: 0.6, knitter: 0.006 }); b.add('torso', 'moos', 'filz', boden, fell(boden, { n: 160, lang: 0.022, dick: 0.002, neig: [0, 0.6, 0], filter: (x, y) => y > 0.42 }));
  for (const [n] of SEITEN) b.add('shin' + n, 'umschlag', 'cordura', stulpe(0.076, 0.074, -0.19, -0.245, 20, 0.003));
}
// ---------- 2. Kaktuskumpel ----------
function kaktus(b, K) {
  K.kopf(b, { haare: 0, bart: 0.5, saat: 5 }); K.kleidung(b, { ob: 'filz', obHose: 'filz', falten: 0.7, knie: false, handschuhe: 'wolle', grob: 0.75 });
  const dorn = (teil, p, n, l = 0.028, gew = null) => { const st = [0, 1, 2].map((k) => { const a = k * 2.1 + p[1] * 40, g = richte(cone(0.0013, l * (k ? 0.75 : 1), 4, 0, l * 0.45, 0), p, [n[0] + sin(a) * 0.45, n[1] + 0.25 + cos(a) * 0.35, n[2] + sin(a + 1.5) * 0.45]); return gew ? gewichte(g, gew) : g; }); b.add(teil, 'dorn', 'polymer', st); };
  const rippe = (a, n) => 0.5 + 0.5 * cos(a * n), dunkel = (k) => 0.5 + 0.58 * k;
  // Haube: gerippter Schaumstoff mit Gesichtsloch
  const c = [0, 0.18, 0.012], N = 14, HR = (w, t) => { const o = 0.61, vv = t, th = misch(o, PI, vv); const n = [cos(w) * sin(th), sin(w) * sin(th), -cos(th)], a = Math.atan2(n[0], -n[2]), k = rippe(a, N) ** 0.7 * (1 - Math.abs(n[1]) ** 6), r = 1 + 0.085 * k * stufe(0, 0.12, vv); return [[c[0] + n[0] * 0.13 * r, Math.max(c[1] + n[1] * 0.168 * r, -0.04), c[2] + n[2] * 0.15 * r], n, k]; };
  b.add('head', 'gruen', 'filz', gewichte(flaeche(56, 13, (u, v) => { const [p, , k] = HR(u * PI * 2, Math.max(0, (v - 0.1) / 0.9)); return v < 0.1 ? [p[0] * 0.82, c[1] + (p[1] - c[1]) * 0.84, p[2] + 0.012, 0.5] : [...p, dunkel(k)]; }), amHals)); b.add('head', 'gruen2', 'filz', flaeche(34, 7, (u, v) => { const w = u * PI * 2, q = v * PI * 2, [p] = HR(w, 0); return [p[0] * (0.97 + 0.12 * cos(q)), c[1] + (p[1] - c[1]) * (0.97 + 0.1 * cos(q)), p[2] - 0.004 + 0.013 * sin(q)]; }, { dreh: null }));
  for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = i / N * PI * 2, el = 1.25 - j * 0.42, n = [sin(a) * cos(el), sin(el), -cos(a) * cos(el)]; if (n[2] < -0.42 && j > 0) continue; if (i % 2 && j < 1) continue; dorn('head', [c[0] + n[0] * 0.141, c[1] + n[1] * 0.17, c[2] + n[2] * 0.163], n, 0.024); }
  // Stoffblüte
  const blume = (teil, x, y, z, R, neig = [0, 1, 0]) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + r * 0.35, l = R * (1 - r * 0.2), e = 0.35 + r * 0.5, d = [sin(a) * cos(e) + neig[0] * 0.3, sin(e), cos(a) * cos(e) + neig[2] * 0.3]; b.add(teil, r === 2 ? 'rosa2' : 'rosa', 'satin', setze(blatt(R * 0.42, l, 0.25), [x + d[0] * R * 0.12, y, z + d[2] * R * 0.12], d, [-sin(a) * sin(e), cos(e), -cos(a) * sin(e)])); } const k = sph(R * 0.2, x, y + R * 0.12, z, 1, 0.8, 1, 10, 6); b.add(teil, 'gelb', 'fell', k, fell(k, { n: 60, lang: R * 0.28, dick: 0.0014, neig: [0, 1, 0] })); };
  b.add('head', 'gruen', 'filz', cyl(0.02, 0.036, 0.04, 12, 0, 0.352, 0.012)); blume('head', 0, 0.366, 0.012, 0.085);
  // Rumpf: gerippter Wulst über der Jacke
  const T = (a, y) => { const k = rippe(a, 20) ** 0.7, br = 1 + 0.05 * Math.exp(-((y - 0.3) ** 2) / 0.02), sch = stufe(0.46, 0.38, y) ** 0.5; return [[sin(a) * (0.05 + 0.15 * sch) * br * (1 + 0.05 * k), y, 0.002 + cos(a) * (0.05 + 0.1 * sch) * br * (1 + 0.075 * k)], k]; };
  b.add('torso', 'gruen', 'filz', gewichte(flaeche(60, 9, (u, v) => { const [p, k] = T(u * PI * 2, misch(0.47, -0.07, v)); return [...p, dunkel(k)]; }), K.gewTorso));
  for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) { if ((i + j) % 2) continue; const a = i / 20 * PI * 2, y = 0.36 - j * 0.1; if (Math.abs(sin(a)) > 0.85 && y > 0.2) continue; const [p] = T(a, y); dorn('torso', p, [sin(a), 0, cos(a)], 0.022); }
  // Seitenarme des Kaktus am Rücken
  for (const [s, y0, h, r, x1] of [[-1, 0.27, 0.27, 0.048, 0.3], [1, 0.16, 0.19, 0.04, 0.27]]) {
    const pf = [[s * 0.08, y0, 0.13], [s * x1 * 0.7, y0 - 0.01, 0.19], [s * x1, y0 + 0.05, 0.2], [s * x1, y0 + h * 0.6, 0.2], [s * x1, y0 + h, 0.2]], g = rohr(pf, r, 18, 20), P = g.attributes.position, hell = []; for (let i = 0; i < P.count; i++) hell.push(i % 21 % 2 ? 0.62 : 1.08); g.setAttribute('hell', new P.constructor(new Float32Array(hell), 1)); b.add('torso', 'gruen', 'filz', g, sph(r, s * x1, y0 + h, 0.2, 1, 0.9, 1, 14, 8));
    for (let i = 0; i < 12; i++) { const a = i * 2.4, y = y0 + 0.07 + (i / 12) * h; dorn('torso', [s * x1 + sin(a) * r, Math.min(y, y0 + h + 0.02), 0.2 + cos(a) * r], [sin(a), 0.2, cos(a)], 0.02); } if (s < 0) blume('torso', s * x1, y0 + h + 0.04, 0.2, 0.055);
  }
  // Blumentopf aus bemaltem Schaumstoff, Erde und Kiesel
  b.add('hips', 'topf', 'keramik', xf(dreh([[0.17, -0.15], [0.178, -0.152], [0.2, -0.02], [0.22, -0.018], [0.226, -0.01], [0.228, 0.035], [0.222, 0.042], [0.205, 0.04], [0.2, 0.025]], 34), 0, 0, 0.003, 0, 0, 0, 1, 1, 0.78)); b.add('hips', 'erde', 'brot', xf(cyl(0.204, 0.204, 0.012, 30), 0, 0.022, 0.003, 0, 0, 0, 1, 1, 0.78)); const W = wuerfel(3); for (let i = 0; i < 22; i++) { const a = W() * 6.28, r = 0.193 + W() * 0.006; b.add('hips', i % 2 ? 'kies' : 'erde', 'keramik', sph(0.007 + W() * 0.006, sin(a) * r, 0.03, 0.003 + cos(a) * r * 0.78, 1, 0.7, 1.2, 6, 4)); }
  for (const [n, s] of SEITEN) {
    // gerippte Überzüge an Armen und Beinen
    const hu = (teil, y0, y1, r0, r1, z, gew) => b.add(teil, 'gruen', 'filz', gewichte(flaeche(28, 6, (u, v) => { const a = u * PI * 2, k = (Math.round(u * 28) % 4) / 2, kk = k > 1 ? 2 - k : k, d = v === 0 || v === 1 ? -0.008 : 0, r = misch(r0, r1, v) + d + 0.009 * kk; return [cos(a) * r, misch(y0, y1, v), z + sin(a) * r, dunkel(kk)]; }), gew));
    hu('arm' + n, 0.0, -0.215, 0.069, 0.054, 0, () => ['arm' + n, 1]); hu('foreArm' + n, -0.05, -0.2, 0.052, 0.043, 0, () => ['foreArm' + n, 1]); hu('shin' + n, -0.07, -0.25, 0.071, 0.07, 0.007, () => ['shin' + n, 1]);
    for (let i = 0; i < 7; i++) { const a = i * 1.9 + 0.3, y = -0.03 - i * 0.026; dorn('arm' + n, [s * Math.abs(sin(a)) * 0.072, y, cos(a) * 0.072], [s * Math.abs(sin(a)), 0.1, cos(a)], 0.02); if (i < 5) { dorn('foreArm' + n, [s * Math.abs(sin(a)) * 0.056, -0.07 - i * 0.025, cos(a) * 0.056], [s * Math.abs(sin(a)), 0.1, cos(a)], 0.018); dorn('shin' + n, [sin(a) * 0.076, -0.09 - i * 0.034, 0.007 + cos(a) * 0.076], [sin(a), 0.1, cos(a)], 0.02); } }
    b.add('arm' + n, 'gruen', 'filz', xf(schale(0.082, 0, PI * 2, 0, 1.3, 16, 6), -s * 0.004, 0.0, 0, 0, 0, -s * 0.3));
  }
}
// ---------- 3. Blechwanderer ----------
function blech(b, K) {
  K.kleidung(b, { ob: 'cordura', obHose: 'cordura', falten: 0.4, knie: false, grob: 0.72 });
  const N = (teil, ...pn) => b.add(teil, 'niete', 'chrom', pn.map(([p, n]) => niet(0.0065, p, n))), kasten = (w, h, d, x, y, z, e = 0.13, k = 0.003, saat = 1) => flaeche(28, 10, (u, v) => { const a = u * PI * 2 + PI / 28, q = (c, f) => Math.sign(c) * Math.abs(c) ** f, vv = v < 0.08 ? 0 : v > 0.92 ? 1 : (v - 0.08) / 0.84, ein = v < 0.04 || v > 0.96 ? 0.02 : 1, r = v < 0.09 || v > 0.91 ? 0.965 : 1, B = k * rausch(cos(a) * 3 + saat, vv * 5, sin(a) * 3), x1 = q(cos(a), e), z1 = q(sin(a), e); return [x + (w / 2 * r + B) * x1 * ein, y + (0.5 - vv) * h, z + (d / 2 * r + B) * z1 * ein, 0.95 + B * 40]; });
  // Kopf: verbeulte Keksdose
  b.add('head', 'blech', 'blech', kasten(0.27, 0.24, 0.25, 0, 0.16, 0.0, 0.16, 0.004, 3)); b.add('head', 'tuerkis', 'blech', kasten(0.28, 0.036, 0.26, 0, 0.287, 0.0, 0.16, 0.002, 5), kasten(0.12, 0.025, 0.12, 0, 0.315, 0, 0.5, 0.001), kasten(0.276, 0.018, 0.256, 0, 0.052, 0, 0.16, 0.001));
  for (const s of [-1, 1]) {
    const x = s * 0.06, y = 0.19, z = -0.127; b.add('head', 'chrom', 'chrom', xf(dreh([[0.05, 0], [0.051, 0.012], [0.046, 0.02], [0.04, 0.014], [0.038, 0]], 26), x, y, z + 0.004, -PI / 2)); b.add('head', 'lampe', 'glimmen', xf(schale(0.055, 0, PI * 2, 0, 0.72, 20, 4), x, y, z + 0.034, -PI / 2)); b.add('head', 0x101416, 'lack', xf(cyl(0.012, 0.012, 0.004, 14), x - s * 0.004, y - 0.002, z - 0.021, PI / 2)); b.add('head', 'chrom', 'chrom', box(0.004, 0.07, 0.003, x, y, z - 0.02, 0, 0, 0.5), box(0.004, 0.07, 0.003, x, y, z - 0.02, 0, 0, -1.07));
    b.add('head', 'dunkel', 'blech', box(0.085, 0.013, 0.02, x, 0.252, z - 0.008, 0.2, 0, -s * 0.16)); b.add('head', 'tuerkis', 'blech', xf(cyl(0.042, 0.046, 0.02, 20), s * 0.144, 0.17, 0, 0, 0, PI / 2)); b.add('head', 'kupfer', 'messing', xf(cyl(0.02, 0.026, 0.035, 14), s * 0.156, 0.17, 0, 0, 0, PI / 2), cyl(0.003, 0.003, 0.12, 6, s * 0.17, 0.23, 0, 0, 0, -s * 0.25), sph(0.008, s * 0.184, 0.288, 0, 1, 1, 1, 8, 6));
    for (const [y1, z1] of [[0.075, -0.1], [0.255, -0.1], [0.075, 0.1], [0.255, 0.1]]) N('head', [[s * 0.136, y1, z1], [s, 0, 0]], [[s * 0.115, y1, Math.sign(z1) * 0.126], [0, 0, Math.sign(z1)]]);
  }
  b.add('head', 0x0c0e10, 'gummi', kissen(0.15, 0.045, 0.012, 0, 0.098, -0.123, 0, 0, 0, { e: 0.2 })); for (let i = 0; i < 9; i++) b.add('head', 'chrom', 'chrom', cyl(0.003, 0.003, 0.046, 6, (i - 4) * 0.0165, 0.098, -0.131)); b.add('head', 'dunkel', 'blech', box(0.165, 0.007, 0.014, 0, 0.124, -0.128), box(0.165, 0.007, 0.014, 0, 0.072, -0.128));
  { const f = []; for (let i = 0; i <= 60; i++) { const a = i * 0.62; f.push([0.05 + cos(a) * 0.012, 0.325 + i * 0.0014, sin(a) * 0.012]); } b.add('head', 'chrom', 'chrom', rohr(f, 0.0018, 60, 3), cyl(0.003, 0.003, 0.14, 6, 0.05, 0.39, 0)); b.add('head', 'rot', 'glimmen', sph(0.017, 0.05, 0.47, 0)); b.add('head', 'gummi', 'gummi', flaeche(18, 10, (u, v) => { const a = u * PI * 2, r = 0.07 + 0.008 * (Math.round(v * 10) % 2); return [cos(a) * r, 0.05 - v * 0.1, 0.008 + sin(a) * r]; })); }
  // Brustkasten mit Armaturen
  b.add('torso', 'blech', 'blech', gewichte(kasten(0.36, 0.36, 0.26, 0, 0.25, 0, 0.26, 0.005, 7), () => ['torso', 1])); b.add('torso', 'dunkel', 'blech', kasten(0.368, 0.02, 0.268, 0, 0.42, 0, 0.26, 0.001), kasten(0.368, 0.02, 0.268, 0, 0.085, 0, 0.26, 0.001)); b.add('hips', 'blech', 'blech', gewichte(flaeche(36, 5, (u, v) => { const a = u * PI * 2, d = v === 0 ? -0.02 : 0; return [sin(a) * (0.186 + v * 0.026 + d), 0.045 - v * 0.14, 0.003 + cos(a) * (0.136 + v * 0.024 + d), 1]; }), (x, y) => amBein(x, y)));
  const z = -0.134; b.add('torso', 'dunkel', 'blech', box(0.2, 0.075, 0.012, 0, 0.345, z)); [['rot', -0.062], ['gelb', 0], ['gruen', 0.062]].forEach(([f, x]) => { b.add('torso', 'chrom', 'chrom', ring(0.017, 0.004, x, 0.345, z - 0.008, 0, 0, 0)); b.add('torso', f, 'glimmen', sph(0.015, x, 0.345, z - 0.006, 1, 1, 0.7)); });
  b.add('torso', 'chrom', 'chrom', xf(dreh([[0.046, 0], [0.047, 0.012], [0.041, 0.016], [0.039, 0.008]], 24), -0.07, 0.225, z + 0.002, -PI / 2)); b.add('torso', 0xd9d3bd, 'lack', xf(cyl(0.04, 0.04, 0.004, 24), -0.07, 0.225, z - 0.004, PI / 2)); b.add('torso', 0x7c1c14, 'lack', box(0.003, 0.034, 0.003, -0.062, 0.232, z - 0.008, 0, 0, -0.6)); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 4.2; b.add('torso', 0x1a1a1a, 'lack', box(0.002, 0.007, 0.002, -0.07 + sin(a) * 0.033, 0.225 + cos(a) * 0.033, z - 0.007, 0, 0, -a)); }
  for (const x of [0.03, 0.085]) b.add('torso', 'tuerkis', 'polymer', xf(cyl(0.017, 0.02, 0.02, 12), x, 0.235, z - 0.008, PI / 2)), b.add('torso', 'chrom', 'chrom', xf(cyl(0.022, 0.022, 0.004, 16), x, 0.235, z, PI / 2)); for (let i = 0; i < 5; i++) b.add('torso', 0x101214, 'gummi', box(0.1, 0.006, 0.006, 0.055, 0.185 - i * 0.013, z + 0.001));
  for (const x of [-0.15, 0.15]) for (const y of [0.11, 0.205, 0.3, 0.395]) N('torso', [[x, y, -0.128], [0, 0, -1]], [[x, y, 0.128], [0, 0, 1]]);
  // Kessel und Schlot am Rücken, Aufziehschlüssel
  b.add('torso', 'kupfer', 'messing', xf(dreh([[0, 0], [0.06, 0.006], [0.075, 0.03], [0.075, 0.2], [0.06, 0.228], [0, 0.235]], 24), 0.05, 0.12, 0.2), dreh([[0.02, 0], [0.022, 0.22], [0.034, 0.25], [0.034, 0.27], [0.026, 0.27], [0.022, 0.24]], 18, 0.05, 0.34, 0.2)); b.add('torso', 'russ', 'guss', xf(cyl(0.024, 0.024, 0.004, 16), 0.05, 0.605, 0.2)); for (const y of [0.16, 0.3]) b.add('torso', 'dunkel', 'blech', ring(0.0765, 0.004, 0.05, y, 0.2, PI / 2, 0, 0, 1, 1, 3)); b.add('torso', 'kupfer', 'messing', rohr([[0.12, 0.17, 0.2], [0.16, 0.14, 0.19], [0.165, 0.12, 0.1]], 0.009, 10, 7));
  b.add('torso', 'chrom', 'chrom', xf(cyl(0.01, 0.01, 0.08, 10), -0.085, 0.24, 0.165, PI / 2)); for (const s of [-1, 1]) b.add('torso', 'chrom', 'chrom', ring(0.03, 0.007, -0.085 + s * 0.034, 0.24, 0.205, 0, 0, 0, 1, 1, 1.4, 18, 6));
  for (const [n, s] of SEITEN) {
    b.add('arm' + n, 'blech', 'blech', xf(schale(0.09, 0, PI * 2, 0, 1.45, 22, 7), -s * 0.002, 0.0, 0, 0, 0, -s * 0.25, 1, 0.95, 1.02)); b.add('arm' + n, 'dunkel', 'blech', xf(ring(0.09, 0.005, 0, 0.01, 0, PI / 2), -s * 0.002, 0, 0, 0, 0, -s * 0.25)); for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.4; N('arm' + n, [[s * (0.087 * cos(a)), 0.012, 0.09 * sin(a)], [s * cos(a), 0.2, sin(a)]]); }
    // Faltenschläuche an Ellbogen und Knien
    const balg = (teil, y0, y1, r, m, gew, z0 = 0) => b.add(teil, 'gummi', 'gummi', gewichte(flaeche(16, m * 2, (u, v) => { const a = u * PI * 2, rr = r + 0.008 * (Math.round(v * m * 2) % 2); return [cos(a) * rr, misch(y0, y1, v), z0 + sin(a) * rr, 0.7 + 0.35 * (Math.round(v * m * 2) % 2)]; }), gew)); balg('arm' + n, -0.09, -0.37, 0.056, 8, K.gewArm(s)); balg('leg' + n, -0.27, -0.53, 0.08, 7, K.gewBein(s));
    b.add('foreArm' + n, 'blech', 'blech', stulpe(0.057, 0.05, -0.08, -0.215, 22, 0.002)); b.add('foreArm' + n, 'tuerkis', 'blech', ring(0.052, 0.006, 0, -0.205, 0, PI / 2, 0, 0, 1, 1, 1.6), ring(0.058, 0.005, 0, -0.088, 0, PI / 2, 0, 0, 1, 1, 1.6)); b.add('leg' + n, 'blech', 'blech', flaeche(24, 6, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.01 : 0; return [cos(a) * (0.104 - v * 0.01 + d), -0.12 - v * 0.15, sin(a) * (0.114 - v * 0.016 + d)]; })); b.add('shin' + n, 'blech', 'blech', stulpe(0.084, 0.07, -0.12, -0.33, 24, 0.002)); b.add('shin' + n, 'tuerkis', 'blech', ring(0.085, 0.005, 0, -0.125, 0, PI / 2, 0, 0, 1, 1, 2), ring(0.071, 0.005, 0, -0.32, 0, PI / 2, 0, 0, 1, 1, 2)); b.add('shin' + n, 'kupfer', 'messing', xf(schale(0.05, 0, PI * 2, 0, 1.1, 16, 5), 0, 0, -0.05, -PI / 2, 0, 0)); b.add('foot' + n, 'blech', 'blech', xf(K.schuh(1.12, 1.12), 0, 0.0, 0.004)); N('foot' + n, [[s * 0.05, -0.045, -0.09], [s, 0.3, 0]], [[s * 0.05, -0.045, -0.03], [s, 0.3, 0]]);
  }
}
// ---------- 4. Pfadfinderin ----------
function pfad(b, K) {
  K.kleidung(b, { ob: 'stoff', obHose: 'cordura', falten: 1.3, knie: false, grob: 0.86 }); K.guertel(b); K.rucksack(b); K.rolle(b, 'decke');
  K.kopf(b, { haare: 1.6, bart: 0, unterHut: true, wimpern: true, zartesGesicht: true, saat: 7 }); K.feldkappe(b, 'cordura');
  // Mützenabzeichen und Zopf
  b.add('head', 'gold', 'messing', xf(cyl(0.015, 0.016, 0.004, 20), 0, 0.243, -0.0995, PI / 2 - 0.35)); b.add('head', 'gruen', 'lack', setze(blatt(0.012, 0.022, 0.1), [0, 0.232, -0.1045], [0.2, 1, 0.35], [0, 0.3, -1]));
  for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22, w = t * 13 + k * 2.094, r = 0.0125 * (1 - t * 0.35); pts.push([-0.012 + cos(w) * r * 1.35 - 0.055 * t, 0.185 - t * 0.235, 0.112 + sin(w * 2) * r * 0.6 + 0.035 * sin(t * 2.6)]); } const g = rohr(pts, 0.0125, 44, 6); b.add('head', 'haar', 'haar', gewichte(g, amHals), gewichte(fell(g, { n: 70, lang: 0.014, dick: 0.0007, neig: [0, -1.5, 0], streu: 0.2, saat: k }), amHals)); }
  b.add('head', 'band', 'stoff', gewichte(ring(0.0135, 0.005, -0.064, -0.035, 0.135, PI / 2 - 0.2, 0, 0, 1, 1, 2.2, 14, 6), amHals)); { const q = sph(0.011, -0.066, -0.047, 0.137, 1, 1.4, 1, 10, 6); b.add('head', 'haar', 'haar', gewichte(fell(q, { n: 90, lang: 0.05, dick: 0.0011, neig: [0, -2, 0], streu: 0.2 }), amHals)); }
  // Halstuch mit Lederknoten
  b.add('torso', 'tuch', 'stoff', gewichte(flaeche(26, 9, (u, v) => { const a = u * PI * 2, w = v * PI * 1.5 - 0.7, f = 0.004 * rausch(cos(a) * 2, v * 9 + sin(a), sin(a) * 2), r = 0.074 + 0.018 * sin(w) + f; return [sin(a) * r * 1.08, 0.515 - v * 0.065 + 0.018 * cos(a), 0.004 + cos(a) * r, 0.92 + f * 30]; }), (x, y) => { const k = stufe(0.47, 0.54, y) * 0.5; return ['torso', 1 - k, 'head', k]; }));
  b.add('torso', 'tuch', 'stoff', doppelt(flaeche(12, 7, (u, v) => { const x = (u - 0.5) * 2, w = 0.15 * (1 - v) + 0.006, y = 0.455 - v * 0.17 + 0.02 * x * x * (1 - v); return [x * w, y, -(0.1 + 0.036 * stufe(0, 0.4, v) * (1 - Math.abs(x) * 0.25) + 0.005 * sin(x * 7) * (1 - v)), 0.92 + 0.1 * sin(x * 7)]; }, { offen: true, dreh: true })));
  for (const s of [-1, 1]) b.add('torso', 'tuch', 'stoff', bandende([[s * 0.004, 0.42, -0.122], [s * 0.02, 0.37, -0.145], [s * 0.034, 0.3, -0.146]], 0.036, 8, 0.3, s)); b.add('torso', 'knoten', 'leder', flaeche(16, 5, (u, v) => { const a = u * PI * 2, r = 0.016 + (v > 0 && v < 1 ? 0.003 : 0) + 0.0015 * sin(a * 3 + v * 9); return [sin(a) * r, 0.422 - v * 0.03, -0.128 - v * 0.008 + cos(a) * r]; }));
  // Hemd: Knopfleiste, Brusttaschen, Aufnäher; Kompass am Riemen, Pflaster am Ärmel
  const T = (x, y) => -0.121 + x * x * 1.7 - 0.004 * Math.exp(-((y - 0.3) ** 2) / 0.01); b.add('torso', 'jacke', 'stoff', box(0.03, 0.4, 0.006, 0, 0.13, -0.12)); for (let i = 0; i < 4; i++) b.add('torso', 'knoten', 'polymer', xf(cyl(0.006, 0.006, 0.003, 12), 0, 0.27 - i * 0.075, -0.1245, PI / 2));
  for (const s of [-1, 1]) { b.add('torso', 'jacke', 'stoff', kissen(0.082, 0.09, 0.016, s * 0.085, 0.27, T(0.085, 0.27), 0, -s * 0.28, 0, { e: 0.22, knitter: 0.0015 }), kissen(0.086, 0.03, 0.02, s * 0.085, 0.31, T(0.085, 0.31), 0, -s * 0.28, 0, { e: 0.22 })); b.add('torso', 'knoten', 'polymer', xf(cyl(0.005, 0.005, 0.003, 10), s * 0.087, 0.303, T(0.087, 0.3) - 0.011, PI / 2, 0, 0)); }
  b.add('torso', 'gruen', 'filz', box(0.05, 0.02, 0.003, 0.085, 0.34, T(0.085, 0.34) - 0.004, 0, -0.28)); b.add('torso', 'gold', 'filz', box(0.044, 0.003, 0.0035, 0.085, 0.34, T(0.085, 0.34) - 0.0046, 0, -0.28));
  for (const s of [-1, 1]) b.add('torso', 'riemen', 'leder', K.schlaufe([[s * 0.1, 0.08, -0.105], [s * 0.128, 0.25, -0.106], [s * 0.118, 0.4, -0.104], [s * 0.114, 0.455, -0.02], [s * 0.112, 0.44, 0.07], [s * 0.1, 0.36, 0.15]], 0.036, 0.007, 14, [1, 0, 0]), K.schlaufe([[s * 0.1, 0.085, -0.108], [s * 0.17, 0.05, -0.05], [s * 0.165, 0.05, 0.08], [s * 0.12, 0.06, 0.16]], 0.024, 0.005, 10, [0, 1, 0]));
  b.add('torso', 'gold', 'messing', xf(dreh([[0.024, 0], [0.025, 0.01], [0.021, 0.013], [0.02, 0.008]], 22), -0.124, 0.215, -0.113, -PI / 2), ring(0.007, 0.002, -0.124, 0.246, -0.119, 0, 0, 0)); b.add('torso', 0xd8d2be, 'lack', xf(cyl(0.021, 0.021, 0.003, 20), -0.124, 0.215, -0.121, PI / 2)); b.add('torso', 0x8c1e16, 'lack', box(0.003, 0.028, 0.002, -0.124, 0.215, -0.1235, 0, 0, 0.6));
  for (const [n, s] of SEITEN) {
    b.add('foreArm' + n, 'jacke', 'stoff', stulpe(0.054, 0.053, 0.0, -0.05, 18, 0.003)); b.add('shin' + n, 'socke', 'wolle', stulpe(0.067, 0.06, -0.2, -0.27, 22, 0.003)); b.add('shin' + n, 'tuch', 'wolle', ring(0.067, 0.003, 0, -0.213, 0, PI / 2, 0, 0, 1, 1, 2.4));
    b.add('arm' + n, s < 0 ? 'tuch' : 'gruen', 'filz', xf(cyl(0.02, 0.02, 0.003, 18), s * 0.0625, -0.075, 0, 0, 0, PI / 2 + s * 0.08)); b.add('arm' + n, 'gold', 'filz', xf(ring(0.02, 0.0016, 0, 0, 0, 0, PI / 2, 0), s * 0.0635, -0.075, 0));
  }
  b.add('armL', 'pflaster', 'stoff', box(0.004, 0.018, 0.05, -0.0575, -0.135, -0.008, 0.5), box(0.004, 0.018, 0.05, -0.0578, -0.135, -0.008, -0.5));
}

export const SKINS = [
  {
    id: 'pilzpilot', name: 'Pilzpilot', rarity: 'uncommon',
    desc: 'Steigt aus jedem Waldboden auf – und landet immer sanft.',
    look: { jacket: 0xa88646, pants: 0x57442f, skin: 0xe8b98f, hair: 0x5a3a22, scarf: 0xd9d0ba, leather: 0x6a4a30, leatherDark: 0x3f2d20, headStyle: 3 },
    farben: { rot: 0xa8261a, weiss: 0xe2dbc9, creme: 0xcbbb95, messing: 0xb0884a, dunkel: 0x3a2a1e, umschlag: 0x7b674c, moos: 0x4c5c2c }, bau: pilz,
  },
  {
    id: 'kaktuskumpel', name: 'Kaktuskumpel', rarity: 'uncommon',
    desc: 'Stachelig von außen, ein Schatz von innen.',
    look: { jacket: 0x4b6f3c, pants: 0x466838, skin: 0xf1c8a0, hair: 0x5a4230, scarf: 0xc9a44a, leather: 0x8a5636, leatherDark: 0x5a3c26, headStyle: 3 },
    farben: { gruen: 0x4f7a3f, gruen2: 0x3c6030, dorn: 0xd8cca4, rosa: 0xc85a86, rosa2: 0xdd86a6, gelb: 0xd9a838, topf: 0xa8603c, erde: 0x3a2b20, kies: 0x8f8a80, handschuh: 0x4b6f3c }, bau: kaktus,
  },
  {
    id: 'blechwanderer', name: 'Blechwanderer', rarity: 'epic',
    desc: 'Aus Keksdosen und Mut zusammengeschraubt – tickt aber richtig.',
    look: { jacket: 0x3f474b, pants: 0x3c4448, skin: 0xb9c6cc, hair: 0x6d7f89, scarf: 0x22c3bb, leather: 0x4b5a63, leatherDark: 0x2a3036, cap: 0x9fb0b8, headStyle: 3 },
    farben: { blech: 0xa4b0b4, tuerkis: 0x2f8f8a, dunkel: 0x4a5458, niete: 0xc4cacc, chrom: 0xc8ccd0, kupfer: 0xb5703f, gummi: 0x24282a, lampe: 0xffe2a0, rot: 0xd8301c, gelb: 0xe8a820, gruen: 0x38c04c, russ: 0x141414 }, bau: blech,
  },
  {
    id: 'pfadfinderin', name: 'Pfadfinderin', rarity: 'common',
    desc: 'Kennt jeden Pfad – und hat immer ein Pflaster dabei.',
    look: { jacket: 0xb3a071, pants: 0x545c42, skin: 0xf0c49c, hair: 0x8a4a2c, scarf: 0xa8382a, cap: 0x4a5a3a, leather: 0x6d4a30, leatherDark: 0x4a3626, headStyle: 2 },
    farben: { gold: 0xc0964a, gruen: 0x3f6a38, band: 0xc9a83c, knoten: 0x5a3c26, riemen: 0x5a4028, socke: 0xc9c2ae, pflaster: 0xd8b08a, decke: 0x7a4034, lippe: 0xb0695a }, bau: pfad,
  },
];
export const [vorschauPilzpilot, vorschauKaktuskumpel, vorschauBlechwanderer, vorschauPfadfinderin] = SKINS.map(ansicht);
