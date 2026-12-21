// Skins „Wald und Wind“: Moosläufer, Kupferfalke, Nebelfuchs, Sturmkrähe – als echte Kostüme aus Jute, Leder, Fell und Federn.
// Eigene Entwürfe für Weltenwanderer. bau(b, K) setzt die Figur zusammen (siehe ../bausatz.js, ../koerper.js, teile.js).
import { flaeche, fell, feder, blatt, setze, xf, box, kissen, sph, sphR, cyl, ring, rohr, schale, schale as kugelteil, okta, gewichte, rausch, wuerfel, dreh, stufe, misch, cone } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, aufKugel, amHals, kapuze, umhang, schoss, pelzkragen, schal, bandende, schulterfedern, niet, stulpe } from './teile.js';

// ---------- 1. Moosläufer: Tarnumhang aus Jute, Moos und Laub ----------
function moos(b, K) {
  K.kleidung(b, { ob: 'stoff', obHose: 'stoff', falten: 1.2, knie: false, grob: 0.86 }); K.guertel(b);
  K.kopf(b, { haare: 0, bart: 1, saat: 4 });
  kapuze(b, 'jacke', 'stoff', { zipfel: 0.09, saat: 3 });
  const R = wuerfel(5);
  // Jutefäden auf Kapuze, Schultern und Armen
  const c = [0, 0.168, 0.02], r = [0.122, 0.155, 0.147], netz = xf(sph(1, 0, 0, 0, 1, 1, 1, 16, 12), c[0], c[1], c[2], 0, 0, 0, ...r), frei = (x, y, z) => z > -0.07 && y > 0.02;
  ['moos', 'moos2', 'jute'].forEach((f, i) => b.add('head', f, 'fell', fell(netz, { n: [120, 80, 50][i], lang: [0.045, 0.06, 0.064][i], dick: 0.0042, streu: 0.6, saat: 7 + i, filter: frei, neig: (x, y, z) => [x * 3, -0.9, 0.5], kruemm: 0.5, wurzel: 0.5, spitze: 1.2 })));
  const rueck = flaeche(16, 6, (u, v) => { const a = u * PI * 2; return [sin(a) * misch(0.13, 0.215, v), 0.475 - v * 0.12, 0.01 + cos(a) * misch(0.09, 0.14, v)]; });
  ['moos', 'moos2', 'jute'].forEach((f, i) => b.add('torso', f, 'fell', fell(rueck, { n: [80, 50, 40][i], lang: [0.09, 0.12, 0.15][i], dick: 0.0055, streu: 0.5, saat: 17 + i, neig: (x, y, z) => [x * 2, -1.5, z * 2], kruemm: 0.6, wurzel: 0.45, spitze: 1.15 })));
  umhang(b, 'moos3', 'stoff', { lang: 0.72, saum: (u) => 0.07 * Math.abs(sin(u * 19)) });
  const flaech = flaeche(14, 8, (u, v) => { const a = (u - 0.5) * 2.2; return [sin(a) * misch(0.2, 0.28, v), 0.38 - v * 0.62, 0.02 + cos(a) * misch(0.14, 0.24, v)]; }, { offen: true, dreh: false });
  ['moos', 'moos2', 'jute'].forEach((f, i) => b.add('torso', f, 'fell', gewichte(fell(flaech, { n: [95, 65, 45][i], lang: 0.14, dick: 0.0062, streu: 0.45, saat: 27 + i, neig: [0, -1.6, 0.3], kruemm: 0.6, wurzel: 0.45, spitze: 1.15 }), (x, y) => { const h = stufe(0.1, -0.12, y); return ['torso', 1 - h, 'hips', h]; })));
  // echtes Laub dazwischen
  for (let i = 0; i < 24; i++) { const a = PI + (R() - 0.5) * 4.6, t = 0.25 + R() * 1.4, [p, n] = aufKugel(c, r, a, t); if (!frei(...p)) continue; b.add('head', i % 3 ? 'laub' : 'laub2', 'feder', setze(blatt(0.034, 0.055 + R() * 0.03, 0.3), p, [n[0] + R() - 0.5, -0.8, n[2] + 0.5], n)); }
  for (let i = 0; i < 26; i++) { const a = (R() - 0.5) * 4.4, y = 0.44 - R() * 0.55, k = 0.19 + (0.44 - y) * 0.14; b.add('torso', i % 3 ? 'laub' : 'laub2', 'feder', setze(blatt(0.045, 0.07 + R() * 0.03, 0.3), [sin(a) * k, y, 0.02 + cos(a) * k * 0.75], [sin(a) * 0.6 + R() - 0.5, -1, cos(a) * 0.6], [sin(a), 0.4, cos(a)])); }
  for (const [n, s] of SEITEN) {
    const kap = sph(0.078, s * -0.004, -0.01, 0, 1, 1.15, 1, 12, 8); ['moos', 'moos2', 'jute'].forEach((f, i) => b.add('arm' + n, f, 'fell', fell(kap, { n: [60, 40, 26][i], lang: 0.1, dick: 0.0055, saat: 40 + i, neig: [s * 0.4, -1.4, 0], kruemm: 0.6, wurzel: 0.45 })));
    // Rindenschienen mit Schnur
    for (let k = 0; k < 7; k++) { const a = k * PI * 2 / 7; b.add('foreArm' + n, 'rinde', 'holz', setze(kissen(0.036, 0.15 + 0.02 * sin(k * 5), 0.012, 0, 0, 0, 0, 0, 0, { e: 0.4, knitter: 0.003, nu: 12, nv: 6, saat: k }), [sin(a) * 0.052, -0.125, cos(a) * 0.052], [0, 1, 0], [sin(a), 0, cos(a)])); }
    for (const y of [-0.075, -0.125, -0.175]) b.add('foreArm' + n, 'jute', 'wolle', ring(0.06, 0.0035, 0, y, 0, PI / 2 + 0.06, 0, 0, 1, 1, 1, 16, 5));
    const kn = sph(0.075, 0, -0.03, 0.002, 1, 1.1, 1.05, 10, 6); b.add('shin' + n, 'moos', 'fell', fell(kn, { n: 90, lang: 0.062, dick: 0.0042, neig: [0, -1.4, 0], saat: 50, wurzel: 0.5 }));
  }
}
// ---------- 2. Kupferfalke: Fliegerkluft mit Federn und getriebenem Kupfer ----------
function falke(b, K) {
  K.kleidung(b, { ob: 'leder_alt', obHose: 'stoff', falten: 1.1, knie: false, grob: 0.86 }); K.guertel(b);
  K.kopf(b, { haare: 0, bart: 0.8, unterHut: true, saat: 6 });
  // Lederkappe mit Ohrklappen
  const kappe = K.kopfhaut((x, y, z) => y > 0.205 - 0.17 * stufe(-0.05, 0.0, z) + 0.04 * stufe(0.03, 0.09, z), 0.0075); b.add('head', 'kappe', 'leder', kappe);
  b.add('head', 'dunkel', 'leder', xf(K.schlaufe([[0, 0.196, -0.099], [0, 0.262, -0.07], [0, 0.3, 0.01], [0, 0.25, 0.105], [0, 0.14, 0.12]], 0.022, 0.004, 12, [1, 0, 0])));
  for (const s of [-1, 1]) {
    b.add('head', 'kappe', 'leder', kissen(0.026, 0.085, 0.07, s * 0.084, 0.148, 0.012, 0, 0, 0, { e: 0.7 })); b.add('head', 'kupfer', 'messing', xf(cyl(0.021, 0.024, 0.012, 16), s * 0.101, 0.152, 0.012, 0, 0, PI / 2), niet(0.007, [s * 0.107, 0.152, 0.012], [s, 0, 0]));
    b.add('head', 'dunkel', 'leder', K.schlaufe([[s * 0.088, 0.12, 0.0], [s * 0.068, 0.075, -0.03], [s * 0.02, 0.04, -0.066], [0, 0.038, -0.072]], 0.014, 0.003, 8));
    // Brille auf der Stirn
    b.add('head', 'kupfer', 'messing', xf(cyl(0.031, 0.035, 0.024, 20), s * 0.037, 0.24, -0.102, PI / 2 - 0.55, 0, 0), xf(ring(0.031, 0.0045, 0, 0, 0, 0, 0, 0, 1, 1, 1, 20, 6), s * 0.037, 0.246, -0.1125, 0.55, 0, 0)); b.add('head', 0x274b4a, 'lack', xf(kugelteil(0.045, 0, PI * 2, 0, 0.7, 16, 4), s * 0.037, 0.246 - 0.018, -0.112 + 0.03, -PI / 2 + 0.55, 0, 0));
  }
  b.add('head', 'dunkel', 'leder', ring(0.1, 0.007, 0, 0.222, 0.012, PI / 2 - 0.16, 0, 0, 0.93, 1.13, 2.2, 26, 5), box(0.022, 0.009, 0.01, 0, 0.243, -0.115, 0.55));
  // Kamm aus echten Federn
  for (let k = 0; k < 9; k++) { const t = k / 8, z = -0.03 + t * 0.13, y = 0.292 - t * t * 0.055; for (const s of [-1, 1]) b.add('head', ['rost', 'kupfer', 'creme'][k % 3], k % 3 === 1 ? 'messing' : 'feder', setze(feder(0.034, 0.1 + 0.05 * sin(t * PI), 0.3, k), [s * 0.004, y, z], [s * 0.12, 0.7 - t * 0.5, 0.55 + t * 0.5], [s, 0, 0.1])); }
  // Lammfellkragen, Schal, Weste
  pelzkragen(b, 'creme', {});
  b.add('torso', 'schalstoff', 'satin', bandende([[-0.09, 0.47, 0.08], [-0.16, 0.45, 0.16], [-0.2, 0.36, 0.24], [-0.24, 0.24, 0.27], [-0.26, 0.1, 0.33]], 0.09), bandende([[-0.07, 0.47, 0.09], [-0.1, 0.44, 0.18], [-0.12, 0.32, 0.25], [-0.15, 0.2, 0.27]], 0.08, 12, 0.5, 2));
  b.add('torso', 'dunkel', 'leder', K.schlaufe([[-0.12, 0.42, -0.105], [-0.05, 0.3, -0.135], [0.06, 0.16, -0.135], [0.16, 0.02, -0.09]], 0.045, 0.007, 10, [1, 1, 0]), K.schlaufe([[-0.12, 0.42, 0.105], [-0.02, 0.28, 0.13], [0.1, 0.12, 0.125], [0.165, 0.02, 0.07]], 0.045, 0.007, 10, [1, 1, 0]));
  b.add('torso', 'kupfer', 'messing', box(0.05, 0.034, 0.009, 0.02, 0.215, -0.143, 0, 0, -0.85), xf(cyl(0.02, 0.022, 0.008, 18), 0.085, 0.345, -0.126, PI / 2 - 0.15)); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.add('torso', 'kupfer', 'messing', setze(feder(0.016, 0.055 - k * 0.01, 0.1, k), [0.085 + s * 0.014, 0.347 - k * 0.008, -0.13], [s, 0.4 - k * 0.35, 0], [0, 0.1, -1]));
  for (let i = 0; i < 5; i++) b.add('torso', 'kupfer', 'messing', niet(0.008, [0.0, 0.05 + i * 0.075, -0.125], [0, 0, -1]));
  // Federmantel über den Rücken
  for (let r = 4; r >= 0; r--) for (let i = 0; i < 8 - (r % 2); i++) { const a = (i / (7 - (r % 2)) - 0.5) * 2.3, y = 0.4 - r * 0.075; b.add('torso', ['rost', 'tuerkis', 'rost2', 'creme', 'rost'][r], 'feder', setze(feder(0.066, 0.17, 0.16, i + r * 9), [sin(a) * 0.19, y, 0.01 + cos(a) * 0.128], [sin(a) * 0.35, -1, cos(a) * 0.32], [sin(a), 0.25, cos(a)])); }
  for (const [n, s] of SEITEN) {
    schulterfedern(b, n, s, ['kupferfeder', 'rost', 'tuerkis', 'creme'], { reihen: 4, n: 7, l: 0.15 });
    b.add('arm' + n, 'kupfer', 'messing', xf(schale(0.078, 0, PI * 2, 0, 1.25, 20, 6), -s * 0.004, 0.005, 0, 0, 0, -s * 0.35, 1.05, 0.95, 1.05), ring(0.075, 0.005, s * 0.008, 0.028, 0, PI / 2, -s * 0.35, 0, 1.05, 1.05, 1, 20, 5));
    b.add('foreArm' + n, 'dunkel', 'leder', stulpe(0.056, 0.045, -0.05, -0.2)); for (const y of [-0.07, -0.18]) b.add('foreArm' + n, 'kupfer', 'messing', ring(y < -0.1 ? 0.047 : 0.055, 0.004, 0, y, 0, PI / 2, 0, 0, 1, 1, 1, 18, 5));
  }
}
// ---------- 3. Nebelfuchs: Fuchsmaske mit Fell, Kapuzenjacke, langer Schal ----------
function fuchs(b, K) {
  K.kleidung(b, { ob: 'stoff', obHose: 'stoff', falten: 1.1, knie: false, grob: 0.86 }); K.guertel(b);
  K.kopf(b, { haare: 0, bart: 0 }); K.weste(b, { taschen: false, funk: false });
  kapuze(b, 'jacke', 'stoff', { oeff: 0.8, zipfel: 0.05 });
  // Maske: gewölbte Form mit Schnauze, darauf Fell in Zeichnung
  const maske = flaeche(22, 14, (u, v) => {
    const a = (u - 0.5) * 2.5, y = misch(0.25, 0.098, v), s = Math.exp(-(a * a) / 0.13) * Math.exp(-((y - 0.137) ** 2) / 0.0011), au = Math.exp(-((Math.abs(a) - 0.42) ** 2) / 0.018 - ((y - 0.17) ** 2) / 0.00025), breit = 0.083 + 0.012 * Math.exp(-((y - 0.15) ** 2) / 0.001);
    return [sin(a) * breit * (1 - s * 0.35), y - s * 0.004, -cos(a) * (0.108 - 0.022 * stufe(0.2, 0.25, y) + 0.006 * Math.exp(-((y - 0.185) ** 2) / 0.0008)) + 0.002 - s * 0.082 + au * 0.012, 1 - au * 0.55];
  }, { offen: true, dreh: true });
  b.add('head', 'fuchs', 'filz', maske); const weiss = (x, y, z) => y < 0.143 - Math.max(0, 0.03 - Math.abs(x)) * 0.35 + Math.abs(x) * 0.12, schl = (x, y, z) => Math.abs(Math.abs(x) - 0.036) < 0.018 && Math.abs(y - 0.17 - (Math.abs(x) - 0.036) * 0.35) < 0.008, nn = (x, y, z) => [x * 6, -0.35, 0.9];
  b.add('head', 'fuchs', 'fell', fell(maske, { n: 480, lang: 0.0095, dick: 0.0019, neig: nn, streu: 0.25, filter: (x, y, z) => !weiss(x, y, z) && !schl(x, y, z), saat: 2 })); b.add('head', 'weiss', 'fell', fell(maske, { n: 340, lang: 0.012, dick: 0.0019, neig: nn, streu: 0.25, filter: (x, y, z) => weiss(x, y, z), saat: 3 }));
  b.add('head', 0x15110f, 'leder', sph(0.0105, 0, 0.1375, -0.19, 1.25, 0.85, 0.9, 12, 8)); b.add('head', 0x1b1210, 'filz', rohr([[0, 0.129, -0.189], [0, 0.12, -0.181], [0, 0.116, -0.165]], 0.0014, 6, 4));
  for (const s of [-1, 1]) {
    b.add('head', 0x100c10, 'leder', xf(sph(0.0155, 0, 0, 0, 1.35, 0.5, 0.4, 14, 8), s * 0.036, 0.17, -0.1, 0, -s * 0.38, s * 0.36)); b.add('head', 'glut', 'glimmen', xf(sph(0.0095, 0, 0, 0, 1.35, 0.36, 0.4, 12, 6), s * 0.036, 0.17, -0.1045, 0, -s * 0.38, s * 0.36));
    for (let k = 0; k < 4; k++) b.add('head', 0xcfc8bb, 'haar', rohr([[s * 0.017, 0.134 - k * 0.003, -0.165], [s * 0.05, 0.136 - k * 0.006, -0.16], [s * 0.085, 0.142 - k * 0.012, -0.135]], 0.0005, 5, 3));
    // Ohren
    const ohr = flaeche(14, 8, (u, v) => { const a = u * PI * 2, k = Math.pow(1 - v, 0.8); return [cos(a) * 0.04 * k, v * 0.105, sin(a) * 0.017 * k + (sin(a) < 0 ? 0.012 * k : 0), sin(a) < 0 ? 0.5 : 1]; }), g = xf(ohr, s * 0.066, 0.272, -0.005, -0.1, -s * 0.35, -s * 0.3);
    b.add('head', 'fuchs', 'filz', g); b.add('head', 'fuchs', 'fell', fell(g, { n: 150, lang: 0.013, dick: 0.0022, neig: [0, 1, 0.2], filter: (x, y) => y < 0.335, saat: 5 })); b.add('head', 'dunkel', 'fell', fell(g, { n: 90, lang: 0.013, dick: 0.0022, neig: [0, 1, 0.2], filter: (x, y) => y >= 0.335, saat: 6 })); b.add('head', 'weiss', 'fell', fell(g, { n: 70, lang: 0.022, dick: 0.0013, neig: [0, 1, -0.4], filter: (x, y, z) => y < 0.33 && z < -0.02, saat: 7 }));
  }
  schal(b, 'nebel', 'wolle', { r: 0.094, dick: 0.036, lagen: 2 });
  b.add('torso', 'nebel', 'wolle', gewichte(bandende([[0.06, 0.46, 0.1], [0.12, 0.42, 0.21], [0.14, 0.24, 0.27], [0.17, 0.02, 0.27], [0.2, -0.2, 0.36], [0.22, -0.36, 0.42]], 0.13, 18, 0.5), hang)); b.add('torso', 'nebel2', 'wolle', gewichte(bandende([[-0.05, 0.46, 0.1], [-0.1, 0.42, 0.2], [-0.12, 0.22, 0.25], [-0.16, 0.0, 0.26], [-0.2, -0.16, 0.34]], 0.12, 16, 0.45, 2), hang));
  // Fuchsschwanz
  const P = (t) => [-0.07 - 0.12 * t, -0.02 - 0.42 * t + 0.1 * t * t, 0.13 + 0.17 * Math.sin(t * 1.9)], schw = flaeche(12, 14, (u, v) => { const a = u * PI * 2, p = P(v), r = 0.012 + 0.05 * Math.pow(sin(PI * Math.min(1, v * 0.93 + 0.05)), 0.8); return [p[0] + cos(a) * r, p[1] + sin(a) * r * 0.5, p[2] + sin(a) * r]; }), gw = (x, y) => { const k = stufe(-0.1, -0.4, y) * 0.4; return ['hips', 1 - k, 'legL', k]; };
  b.add('hips', 'fuchs', 'fell', gewichte(schw, gw)); schw.userData.gew = null; b.add('hips', 'fuchs', 'fell', gewichte(fell(schw, { n: 330, lang: 0.05, dick: 0.0042, neig: [-0.3, -1.1, 0.3], filter: (x, y) => y > -0.27, saat: 8, kruemm: 0.3 }), gw)); b.add('hips', 'weiss', 'fell', gewichte(fell(schw, { n: 200, lang: 0.055, dick: 0.0042, neig: [-0.3, -1.1, 0.3], filter: (x, y) => y <= -0.27, saat: 9, kruemm: 0.3 }), gw));
  b.add('torso', 'glut', 'glimmen', okta(0.016, 0, 0.385, -0.178, 0, 0, 0, 0.7, 1.5, 0.5)); b.add('torso', 'dunkel', 'leder', rohr([[-0.06, 0.45, -0.12], [-0.025, 0.41, -0.168], [0, 0.402, -0.176], [0.025, 0.41, -0.168], [0.06, 0.45, -0.12]], 0.0022, 12, 5));
  for (const [n] of SEITEN) for (let i = 0; i < 5; i++) b.add('foreArm' + n, i % 2 ? 'nebel2' : 'nebel', 'stoff', ring(0.049 - i * 0.0016, 0.009, 0, -0.07 - i * 0.026, 0, PI / 2 + 0.16 * (i % 2 ? 1 : -1), 0, 0, 1, 1, 1.7, 18, 5));
}
const hang = (x, y) => { const h = stufe(0.05, -0.2, y); return ['torso', 1 - h, 'hips', h]; };
// ---------- 4. Sturmkrähe: Filzhut, Federkragen, Federmantel ----------
function kraehe(b, K) {
  K.kleidung(b, { ob: 'leder_alt', obHose: 'stoff', falten: 1.1, knie: false, grob: 0.86 }); K.guertel(b, false);
  K.kopf(b, { haare: 1.7, bart: 0.9, unterHut: true, saat: 8 }); K.schlauchtuch(b, true);
  // Hut: verbeulte Krone, breite wellige Krempe
  b.add('head', 'hut', 'filz', flaeche(34, 20, (u, v) => {
    const a = u * PI * 2, vv = v / 0.5; if (v <= 0.5) { const el = Math.min(1, vv * 1.8) * PI / 2, r = Math.pow(sin(el), 0.6), k = 0.5 + 0.5 * cos(a), dell = Math.exp(-(sin(a) ** 2) * 9) * r * (1 - r) * 0.12; return [sin(a) * r * (0.082 + 0.012 * vv), 0.362 - Math.max(0, vv - 0.55) * 0.31 - (1 - r) * 0.03 - 0.016 * k * r * (1 - vv) - dell, 0.014 - cos(a) * r * (0.1 + 0.012 * vv), vv < 0.3 ? 0.9 : 1]; }
    const w = (v - 0.5) / 0.5, oben = w < 0.5 ? w * 2 : (1 - w) * 2, r = misch(0.094, 0.205, oben), y = 0.223 + 0.022 * oben * oben * (0.4 + Math.abs(sin(a)) * 1.3) - 0.02 * oben * (0.5 + 0.5 * cos(a)) + 0.006 * rausch(cos(a) * 2, sin(a) * 2) * oben - (w < 0.5 ? 0 : 0.005); return [sin(a) * r, y, 0.014 - cos(a) * (r + 0.016), w < 0.5 ? 1 : 0.7];
  }).translate(0, -0.016, 0));
  b.add('head', 'band', 'satin', flaeche(28, 3, (u, v) => { const a = u * PI * 2, r = 0.0965 + (v > 0 && v < 1 ? 0.003 : 0); return [sin(a) * r, 0.246 - v * 0.03, 0.014 - cos(a) * (r + 0.0165)]; }));
  b.add('head', 'grau', 'feder', setze(feder(0.05, 0.3, 0.3, 2, true), [0.096, 0.24, 0.03], [0.25, 0.8, 0.7], [1, 0, -0.2])); b.add('head', 'blau', 'feder', setze(feder(0.044, 0.23, 0.3, 4, true), [0.1, 0.24, 0.045], [0.45, 0.7, 0.8], [1, 0, -0.3])); b.add('head', 'silber', 'chrom', niet(0.011, [0.101, 0.248, 0.024], [1, 0, 0]));
  const F = ['schwarz1', 'blau', 'schwarz2', 'schwarz1', 'glanz'];
  for (const [n, rx, rz, l, y0, w] of [[17, 0.135, 0.1, 0.2, 0.42, 0.3], [15, 0.115, 0.085, 0.15, 0.45, 0.2]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 4.7; b.add('torso', F[(i * 3) % 5], 'feder', setze(feder(0.05, l * (0.85 + 0.25 * cos(a * 0.5)), -0.16, i), [sin(a) * rx, y0, 0.01 + cos(a) * rz], [sin(a) * w * 1.6, 1, cos(a) * w * 1.4], [sin(a), 0.1, cos(a)])); }
  for (let r = 5; r >= 0; r--) { const n = r % 2 ? 8 : 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 3.5, y = 0.4 - r * 0.08; b.add('torso', F[(i * 2 + r) % 5], 'feder', setze(feder(0.07, 0.17, 0.12, i + r * 5), [sin(a) * 0.192, y, 0.008 + cos(a) * 0.13], [sin(a) * 0.3, -1, cos(a) * 0.3], [sin(a), 0.25, cos(a)])); } }
  schoss(b, 'schwarz2', 'stoff', { a0: -2.35, a1: 2.35, lang: 0.52, weit: 0.075, nu: 24, falten: 9 });
  for (const [n, r, l, y0] of [[14, 0.19, 0.34, -0.12], [13, 0.186, 0.3, 0.0]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 4.6, x = sin(a) * r; b.add('hips', F[(i * 3 + 1) % 5], 'feder', gewichte(setze(feder(0.08, l, 0.1, i + 50), [x, y0, cos(a) * (r - 0.045)], [sin(a) * 0.24, -1, cos(a) * 0.24], [sin(a), 0, cos(a)]), (px, y) => { const k = stufe(-0.1, -0.42, y) * 0.55, q = stufe(-0.08, 0.08, px); return ['hips', 1 - k, 'legL', k * (1 - q), 'legR', k * q]; })); }
  for (const [n, s] of SEITEN) { schulterfedern(b, n, s, ['schwarz1', 'blau', 'glanz', 'schwarz2'], { reihen: 3, n: 7, l: 0.17, hebe: 0.35, start: 0.07 }); for (let k = 0; k < 5; k++) b.add('foreArm' + n, F[k], 'feder', setze(feder(0.04, 0.12, 0.12, k), [s * 0.038, -0.05 - k * 0.028, 0.022], [s * 0.45, -1, 0.35], [s, 0.2, 0.6])); }
  // Blitz-Anstecknadel
  b.add('torso', 'silber', 'chrom', xf(cyl(0.024, 0.026, 0.006, 20), 0.085, 0.33, -0.128, PI / 2 - 0.1)); b.add('torso', 'blitz', 'glimmen', box(0.009, 0.022, 0.004, 0.089, 0.339, -0.132, 0, 0, -0.45), box(0.018, 0.006, 0.004, 0.085, 0.33, -0.132), box(0.009, 0.022, 0.004, 0.081, 0.321, -0.132, 0, 0, -0.45));
}

export const SKINS = [
  {
    id: 'moos-laeufer', name: 'Moosläufer', rarity: 'uncommon',
    desc: 'Wer still genug steht, wird vom Wald für einen Baum gehalten.',
    look: { jacket: 0x4d5a34, pants: 0x4b4232, skin: 0xe0ac84, hair: 0x6b4428, scarf: 0x5d6a3c, leather: 0x5f4630, leatherDark: 0x3a2b20, headStyle: 3 },
    farben: { moos: 0x5c6c2e, moos2: 0x3b4a24, moos3: 0x3a4128, jute: 0x8b7a50, laub: 0x5f7a2f, laub2: 0x8a6b34, rinde: 0x6b4c33, haut: 0x7d6a4c, traeger: 0x43452e }, bau: moos,
  },
  {
    id: 'kupferfalke', name: 'Kupferfalke', rarity: 'rare',
    desc: 'Fliegt jeden Sprung so, als gäbe es keinen Boden.',
    look: { jacket: 0x6b3f28, pants: 0x4a3f33, skin: 0xc68a62, hair: 0x222222, scarf: 0xd8caa8, leather: 0x5e3b24, leatherDark: 0x3d2618, headStyle: 3 },
    farben: { kappe: 0x54341f, dunkel: 0x33221a, kupfer: 0xb8693a, kupferfeder: 0xa35c30, rost: 0x7d3f22, rost2: 0x9a5a30, tuerkis: 0x2a6f68, creme: 0xd6c8a8, schalstoff: 0xcdbf9d, traeger: 0x4a3222 }, bau: falke,
  },
  {
    id: 'nebelfuchs', name: 'Nebelfuchs', rarity: 'epic',
    desc: 'Kommt mit dem Morgennebel und ist fort, bevor er sich lichtet.',
    look: { jacket: 0x3a2f4a, pants: 0x2c2836, skin: 0xf1c8a0, hair: 0xe8e4f0, scarf: 0x9a90ae, leather: 0x33293a, leatherDark: 0x1e1a22, headStyle: 3 },
    farben: { fuchs: 0xb8571f, weiss: 0xddd5c6, dunkel: 0x1f1614, nebel: 0x9c93b2, nebel2: 0x6d6389, glut: 0xb58cff, traeger: 0x2c2638, gurt: 0x463c55 }, bau: fuchs,
  },
  {
    id: 'sturmkraehe', name: 'Sturmkrähe', rarity: 'epic',
    desc: 'Wo sie landet, riecht die Luft nach Gewitter.',
    look: { jacket: 0x23252e, pants: 0x1f2128, skin: 0xe0ac84, hair: 0x15120f, scarf: 0x2b3042, leather: 0x26242a, leatherDark: 0x17161a, headStyle: 3 },
    farben: { hut: 0x1f1f22, band: 0x2c3c66, grau: 0xc9ccd0, blau: 0x232f4d, glanz: 0x35507e, schwarz1: 0x15171d, schwarz2: 0x1c1e26, silber: 0xb8bcc2, blitz: 0xffd64a, traeger: 0x26262b }, bau: kraehe,
  },
];
export const [vorschauMoosLaeufer, vorschauKupferfalke, vorschauNebelfuchs, vorschauSturmkraehe] = SKINS.map(ansicht);
