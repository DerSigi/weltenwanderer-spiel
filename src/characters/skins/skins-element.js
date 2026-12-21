// Skins „Elemente und Rüstungen“: Glutschmied, Frostzacke, Tiefseetaucher, Lichtritter – Leder, Kunstharz-Eis, Messing, Rüstblech.
import { flaeche, setze, xf, box, kissen, sph, sphR, cyl, ring, rohr, schale, okta, gewichte, rausch, wuerfel, dreh, stufe, misch, cone, richte, doppelt, fell, klemm } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, aufKugel, amHals, amBein, kapuze, umhang, schoss, latz, pelzkragen, niet, stulpe, bandende } from './teile.js';

const nieten = (b, teil, farbe, ob, r, ...pn) => b.add(teil, farbe, ob, pn.map(([p, n]) => niet(r, p, n)));
/** Kristall: sechskantiger, unregelmäßiger Splitter von p in Richtung d. */
function kristall(r, h, p, d, saat = 1) {
  const g = flaeche(6, 5, (u, v) => { const k = Math.round(u * 6) % 6, a = k * PI / 3 + saat, rr = r * (0.8 + 0.3 * rausch(k * 3.7 + saat, saat)) * (v < 0.1 ? 0.7 : v < 0.7 ? 1 - v * 0.18 : v > 0.99 ? 0.03 : 0.5), y = [0, 0.05, 0.3, 0.62, 0.82, 1][Math.round(v * 5)]; return [cos(a) * rr, (y + (v > 0.5 && v < 0.9 ? 0.05 * cos(a) : 0)) * h, sin(a) * rr, 0.6 + 0.6 * y]; }).toNonIndexed();
  g.computeVertexNormals(); return richte(g, p, d);
}

// ---------- 1. Glutschmied ----------
function schmied(b, K) {
  K.kleidung(b, { ob: 'stoff', obHose: 'stoff', falten: 1.3, knie: false, handschuhe: 'leder_alt', weit: 0.003 }); K.guertel(b, false);
  K.kopf(b, { haare: 0, bart: 1.8, unterHut: true, saat: 3 }); K.schlauchtuch(b, false);
  // Schweißerkappe mit Nackenlatz, Brille auf der Stirn
  b.add('head', 'kappe', 'leder_alt', flaeche(26, 9, (u, v) => { const a = u * PI * 2, el = Math.min(1, v * 1.15) * PI / 2, r = Math.pow(sin(el), 0.85), naht = 0.0014 * Math.max(0, 1 - Math.abs(((u * 4) % 1) - 0.5) * 12), k = 0.002 * rausch(cos(a) * 3, v * 5, sin(a) * 3); return [sin(a) * r * (0.086 + k + naht), 0.206 + cos(el) * 0.09 - Math.max(0, v - 0.86) * 0.12, 0.011 - cos(a) * r * (0.108 + k + naht), 1 - naht * 150]; }));
  b.add('head', 'kappe', 'leder_alt', gewichte(doppelt(flaeche(14, 6, (u, v) => { const a = (u - 0.5) * 3.6, f = 0.006 * sin(u * 24) * v; return [sin(a) * (0.09 + 0.03 * v + f), 0.205 - v * 0.16, 0.012 + cos(a) * (0.108 + 0.03 * v + f), 0.95 + f * 30]; }, { offen: true, dreh: false })), amHals));
  b.add('head', 'dunkel', 'leder', ring(0.099, 0.006, 0, 0.216, 0.012, PI / 2 - 0.14, 0, 0, 0.93, 1.14, 2.4, 26, 5));
  for (const s of [-1, 1]) { b.add('head', 'messing', 'messing', xf(cyl(0.028, 0.034, 0.03, 18), s * 0.037, 0.236, -0.106, PI / 2 - 0.45, 0, 0), xf(ring(0.028, 0.004, 0, 0, 0, 0, 0, 0, 1, 1, 1, 18, 5), s * 0.037, 0.243, -0.1195, 0.45, 0, 0)); b.add('head', 0x142420, 'lack', xf(cyl(0.026, 0.026, 0.004, 18), s * 0.037, 0.2425, -0.118, PI / 2 - 0.45, 0, 0)); }
  b.add('head', 'messing', 'messing', box(0.02, 0.008, 0.01, 0, 0.24, -0.117, 0.45));
  // Lederschürze: Latz, Nackenriemen, Rock mit Tasche, Brandflecken
  latz(b, 'schuerze', 'leder_alt', { breit: 0.33, breitOben: 0.22, oben: 0.41, unten: -0.1, z: 0.14, nv: 10 });
  schoss(b, 'schuerze', 'leder_alt', { a0: PI - 1.12, a1: PI + 1.12, y0: 0.05, lang: 0.52, rx: 0.196, rz: 0.148, weit: 0.045, nu: 16, falten: 3 });
  for (const s of [-1, 1]) { b.add('torso', 'dunkel', 'leder', K.schlaufe([[s * 0.095, 0.4, -0.128], [s * 0.1, 0.45, -0.08], [s * 0.085, 0.478, 0.01], [s * 0.03, 0.47, 0.085], [0, 0.462, 0.095]], 0.03, 0.005, 10, [1, 0, 0])); nieten(b, 'torso', 'messing', 'messing', 0.009, [[s * 0.093, 0.385, -0.139], [0, 0.1, -1]], [[s * 0.15, 0.02, -0.112], [s * 0.4, 0, -1]]); }
  b.add('hips', 'schuerze', 'leder_alt', kissen(0.14, 0.11, 0.018, 0.045, -0.13, -0.158, 0.06, -0.15, 0, { e: 0.25, knitter: 0.002 })); b.add('hips', 'eisen', 'metall', cyl(0.006, 0.006, 0.16, 8, 0.03, -0.06, -0.168, 0.06, 0, 0.1), box(0.014, 0.12, 0.006, 0.075, -0.07, -0.166, 0.06, 0, -0.12));
  b.add('hips', 'dunkel', 'leder', ring(0.187, 0.005, 0, 0.012, 0.004, PI / 2, 0, 0, 1, 0.76, 4, 28, 4));
  // Glut-Emblem aus getriebenem Blech
  b.add('torso', 'eisen', 'guss', xf(cyl(0.042, 0.045, 0.006, 24), 0, 0.27, -0.146, PI / 2)); b.add('torso', 'glut', 'glimmen', sph(0.013, 0, 0.27, -0.149, 1, 1, 0.4)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.add('torso', 'messing', 'messing', setze(cone(0.007, 0.022, 4, 0, 0.011, 0, 0, 0, 0, 1, 1, 0.5), [sin(a) * 0.016, 0.27 + cos(a) * 0.016, -0.15], [sin(a), cos(a), 0], [0, 0, -1])); }
  // Schmiedehammer schräg auf dem Rücken, Zange, Lederrolle
  const w = -0.62, H = (g) => xf(g, 0.0, 0.22, 0.175, 0, 0, w); b.add('torso', 'holz', 'holz', H(flaeche(12, 10, (u, v) => { const a = u * PI * 2, r = 0.0135 + 0.004 * Math.abs(v - 0.4) * 2; return [cos(a) * r, (v - 0.5) * 0.78, sin(a) * r * 1.3]; })));
  b.add('torso', 'eisen', 'guss', H(kissen(0.17, 0.07, 0.07, 0, 0.36, 0, 0, 0, 0, { e: 0.25, nu: 16, nv: 6 })), H(kissen(0.03, 0.082, 0.082, 0.085, 0.36, 0, 0, 0, 0, { e: 0.3 })), H(kissen(0.03, 0.082, 0.082, -0.085, 0.36, 0, 0, 0, 0, { e: 0.3 })));
  b.add('torso', 'dunkel', 'leder', K.schlaufe([[-0.13, 0.42, -0.1], [-0.16, 0.44, 0.02], [-0.1, 0.36, 0.13], [0.02, 0.2, 0.15], [0.14, 0.06, 0.11], [0.18, 0.02, 0.0]], 0.036, 0.006, 14, [1, 1, 0]), H(ring(0.024, 0.006, 0, 0.05, 0, PI / 2, 0, 0, 1, 1.2, 2)), H(ring(0.024, 0.006, 0, -0.12, 0, PI / 2, 0, 0, 1, 1.2, 2)));
  // Schulterpolster links, Stulpen mit glühenden Nieten, Stahlkappen
  for (let i = 0; i < 3; i++) b.add('armL', i % 2 ? 'schuerze' : 'dunkel', 'leder_alt', xf(schale(0.083 - i * 0.004, 0, PI * 2, 0, 1.3, 18, 6), 0.004 - i * 0.004, 0.012 - i * 0.034, 0, 0, 0, 0.3, 1.03, 0.95, 1.05)); for (let i = 0; i < 7; i++) { const a = i / 6 * PI - PI / 2; nieten(b, 'armL', 'messing', 'messing', 0.007, [[-0.058 * cos(a) - 0.015, -0.035, sin(a) * 0.074], [-cos(a), 0.2, sin(a)]]); }
  for (const [n, s] of SEITEN) {
    b.add('foreArm' + n, 'dunkel', 'leder_alt', stulpe(0.066, 0.045, -0.07, -0.215, 18, 0.004)); b.add('foreArm' + n, 'schuerze', 'leder', ring(0.064, 0.005, 0, -0.075, 0, PI / 2, 0, 0, 1, 1, 1.6, 20, 5)); for (let i = 0; i < 6; i++) { const a = i * PI / 3; nieten(b, 'foreArm' + n, 'glut', 'glimmen', 0.0055, [[sin(a) * 0.059, -0.105, cos(a) * 0.059], [sin(a), 0.2, cos(a)]]); }
    b.add('foot' + n, 'eisen', 'metall', xf(schale(0.05, 0, PI * 2, 0, PI / 2, 16, 6), 0, -0.064, -0.162, 0, 0, 0, 1.04, 0.95, 1.12));
  }
}
// ---------- 2. Frostzacke ----------
function frost(b, K) {
  K.kleidung(b, { ob: 'cordura', obHose: 'stoff', falten: 1.4, knie: false, weit: 0.006 }); K.guertel(b, false);
  K.kopf(b, { haare: 1.5, bart: 1.5, saat: 5 }); pelzkragen(b, 'pelz', { r: 0.112, dick: 0.042 });
  const R = wuerfel(8), eis = (teil, r, h, p, d, i = 0) => b.add(teil, ['eis', 'eis2', 'eis3'][i % 3], 'eis', kristall(r, h, p, d, i * 1.7 + 1));
  // Reif und Krone aus Harzkristallen, Eis in Bart und Brauen
  b.add('head', 'silber', 'metall', ring(0.096, 0.006, 0, 0.222, 0.012, PI / 2 - 0.12, 0, 0, 0.93, 1.15, 2, 30, 6));
  for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, v = Math.max(0, cos(a)); eis('head', 0.014 + 0.006 * v, 0.075 + 0.075 * v + (i % 2 ? 0 : 0.035), [sin(a) * 0.09, 0.224 + 0.014 * v, 0.012 - cos(a) * 0.11], [sin(a) * 0.4, 1, -cos(a) * 0.35], i); eis('head', 0.009, 0.05, [sin(a + 0.2) * 0.092, 0.222 + 0.013 * v, 0.012 - cos(a + 0.2) * 0.112], [sin(a) * 0.9, 1, -cos(a) * 0.8], i + 1); }
  b.add('head', 'eis3', 'eis', okta(0.017, 0, 0.234, -0.103, 0, 0, 0, 0.8, 1.35, 0.6)); for (let i = 0; i < 9; i++) eis('head', 0.0032, 0.02 + 0.018 * R(), [(i - 4) * 0.0095, 0.066 - 0.0006 * (i - 4) ** 2 * -1, -0.083 + (i - 4) ** 2 * 0.0013], [(i - 4) * 0.05, -1, -0.15], i);
  // Brustpanzer aus Eisschollen auf einem Geschirr
  b.add('torso', 'silber', 'metall', xf(cyl(0.034, 0.036, 0.01, 6), 0, 0.29, -0.137, PI / 2)); b.add('torso', 'glut', 'eis', okta(0.026, 0, 0.29, -0.146, 0, 0, 0, 0.8, 1.2, 0.5)); b.add('torso', 'glut', 'glimmen', okta(0.011, 0, 0.29, -0.156, 0, 0, 0, 0.8, 1.2, 0.4));
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r > 2 ? 2 : r % 2); i++) { const n = 5 - (r > 2 ? 2 : r % 2), x = (i / n - 0.5) * (0.27 - r * 0.03), y = 0.375 - r * 0.075; if (Math.abs(x) < 0.04 && r === 0) continue; eis('torso', 0.026, 0.125, [x, y, -0.116 + x * x * 1.7], [x * 1.6, -1, -0.2], i + r * 6); }
  for (const s of [-1, 1]) b.add('torso', 'riemen', 'leder', K.schlaufe([[s * 0.03, 0.27, -0.134], [s * 0.1, 0.4, -0.115], [s * 0.115, 0.452, 0.0], [s * 0.08, 0.38, 0.12], [0, 0.25, 0.132]], 0.03, 0.006, 12, [1, 0, 0]), K.schlaufe([[s * 0.03, 0.26, -0.134], [s * 0.16, 0.2, -0.09], [s * 0.185, 0.18, 0.02], [s * 0.1, 0.22, 0.12], [0, 0.25, 0.132]], 0.03, 0.006, 12, [0, 1, 0]));
  // Rückenkamm
  for (const [x, y, dx, h, r] of [[0, 0.33, 0, 0.42, 0.038], [-0.07, 0.31, -0.4, 0.34, 0.032], [0.07, 0.31, 0.4, 0.34, 0.032], [-0.12, 0.26, -0.8, 0.24, 0.026], [0.12, 0.26, 0.8, 0.24, 0.026], [-0.03, 0.22, -0.2, 0.25, 0.028], [0.04, 0.2, 0.25, 0.22, 0.026]]) eis('torso', r, h, [x, y, 0.115], [dx, 1, 0.6], Math.round(x * 100) + 40);
  for (const [n, s] of SEITEN) {
    b.add('arm' + n, 'riemen', 'leder', xf(schale(0.074, 0, PI * 2, 0, 1.3, 18, 6), -s * 0.004, 0.004, 0, 0, 0, -s * 0.3, 1.04, 0.95, 1.04));
    for (const [y, z, dx, dy, dz, h, r] of [[0.05, 0, 0.55, 1, 0, 0.2, 0.028], [0.04, -0.04, 0.8, 0.9, -0.5, 0.15, 0.023], [0.04, 0.045, 0.8, 0.8, 0.6, 0.15, 0.023], [0.01, 0.01, 1, 0.35, 0, 0.12, 0.022], [0.0, -0.045, 1, 0.1, -0.5, 0.09, 0.018], [0.0, 0.05, 1, 0.1, 0.5, 0.09, 0.018]]) eis('arm' + n, r, h, [s * 0.035, y, z], [s * dx, dy, dz], Math.round(z * 100) + 20 + (s > 0 ? 3 : 0));
    b.add('foreArm' + n, 'pelz', 'fell', flaeche(26, 7, (u, v) => { const a = u * PI * 2, w = v * PI, k = 0.036 + 0.02 * sin(w) * (1 + 0.3 * rausch(cos(a) * 5, v * 6, sin(a) * 5)); return [cos(a) * k, -0.175 - v * 0.055, sin(a) * k, 0.65 + k * 6]; }));
    for (let i = 0; i < 3; i++) eis('foreArm' + n, 0.017, 0.09, [s * 0.04, -0.06 - i * 0.04, 0.012], [s * 0.7, 0.9, 0.4], i + 9);
    for (let i = 0; i < 4; i++) eis('shin' + n, 0.018, 0.075 - i * 0.008, [(i - 1.5) * 0.024, -0.03 + (i % 2) * 0.02, -0.068], [(i - 1.5) * 0.3, 1, -0.45], i + 30);
    b.add('shin' + n, 'pelz', 'fell', flaeche(26, 7, (u, v) => { const a = u * PI * 2, k = 0.055 + 0.024 * sin(v * PI) * (1 + 0.3 * rausch(cos(a) * 5, v * 6, sin(a) * 5)); return [cos(a) * k, -0.225 - v * 0.06, 0.004 + sin(a) * k, 0.4 + k * 7]; }));
  }
  for (let i = 0; i < 15; i++) { const a = PI + (i / 14 - 0.5) * 4.4; eis('hips', 0.016, 0.1 + 0.05 * R(), [sin(a) * 0.186, 0.0, 0.004 + cos(a) * 0.137], [sin(a) * 0.35, -1, cos(a) * 0.35], i + 60); }
}
// ---------- 3. Tiefseetaucher ----------
function taucher(b, K) {
  K.kleidung(b, { ob: 'cordura', obHose: 'cordura', falten: 1.7, knie: false, weit: 0.012, handschuhe: 'gummi', stiefel: false });
  // Kupferhelm mit vier Fenstern
  const c = [0, 0.165, 0.0], kugel = dreh([[0.085, -0.02], [0.118, 0.01], [0.142, 0.06], [0.15, 0.115], [0.151, 0.175], [0.142, 0.235], [0.118, 0.287], [0.08, 0.32], [0.035, 0.335], [0, 0.337]], 34); b.add('head', 'kupfer', 'messing', kugel);
  const fenster = (p, n, R, gitter) => {
    const M = (g) => richte(g, p, n); b.add('head', 'messing', 'messing', M(dreh([[R * 1.32, -0.03], [R * 1.32, 0.004], [R * 1.26, 0.012], [R * 1.05, 0.016], [R * 0.98, 0.01], [R * 0.96, -0.004]], 26)), ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4; return M(cyl(0.0058, 0.0058, 0.007, 6, cos(a) * R * 1.17, 0.0165, sin(a) * R * 1.17)); }));
    b.add('head', 0x0b1214, 'lack', M(xf(schale(R * 1.6, 0, PI * 2, 0, 0.67, 22, 4), 0, -R * 1.6 * 0.785 + 0.004, 0))); if (gitter) for (let i = -1; i <= 1; i++) b.add('head', 'messing', 'messing', M(rohr([[i * R * 0.5, 0.012, -R], [i * R * 0.5, 0.03, 0], [i * R * 0.5, 0.012, R]], 0.0034, 8, 5)), M(rohr([[-R, 0.012, i * R * 0.5], [0, 0.03, i * R * 0.5], [R, 0.012, i * R * 0.5]], 0.0034, 8, 5)));
  };
  fenster([0, 0.165, -0.143], [0, 0.02, -1], 0.056); fenster([0.143, 0.17, -0.012], [1, 0.05, -0.1], 0.042, true); fenster([-0.143, 0.17, -0.012], [-1, 0.05, -0.1], 0.042, true); fenster([0, 0.288, -0.1], [0, 0.8, -0.75], 0.033, true);
  b.add('head', 'messing', 'messing', dreh([[0.105, -0.045], [0.146, -0.042], [0.15, -0.03], [0.146, -0.018], [0.125, -0.012], [0.112, 0.0]], 34), xf(cyl(0.024, 0.028, 0.05, 16), 0.07, 0.25, 0.12, 0.9, 0, -0.4), xf(cyl(0.03, 0.034, 0.05, 16), -0.03, 0.2, 0.15, PI / 2 - 0.2, 0, 0), xf(cyl(0.018, 0.018, 0.03, 6), 0.118, 0.085, -0.098, PI / 2, -0.8, 0), xf(ring(0.02, 0.005, 0, 0, 0, 0), 0.127, 0.085, -0.112, 0, -0.85, 0));
  // Schulterstück: geschlagenes Kupfer mit Flansch und Flügelmuttern
  b.add('torso', 'kupfer', 'messing', flaeche(34, 9, (u, v) => { const a = u * PI * 2, k = Math.pow(v, 0.75), sq = 1 + 0.08 * Math.abs(sin(2 * a)) * v; return [sin(a) * misch(0.115, 0.24, k) * sq, 0.492 - 0.085 * v ** 2.2 + 0.002 * rausch(cos(a) * 9, v * 9, sin(a) * 9), 0.004 + cos(a) * misch(0.112, 0.17, k) * sq]; })); b.add('torso', 'messing', 'messing', flaeche(34, 4, (u, v) => { const a = u * PI * 2, sq = 1 + 0.08 * Math.abs(sin(2 * a)), r = [0.226, 0.254, 0.254, 0.228, 0.226][Math.round(v * 4)], y = [0.408, 0.402, 0.39, 0.386, 0.386][Math.round(v * 4)]; return [sin(a) * r * sq, y, 0.004 + cos(a) * (r - 0.064) * sq]; }));
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * PI * 2, sq = 1 + 0.08 * Math.abs(sin(2 * a)), p = [sin(a) * 0.242 * sq, 0.408, 0.004 + cos(a) * 0.178 * sq]; b.add('torso', 'messing', 'messing', cyl(0.008, 0.009, 0.014, 8, ...p), box(0.026, 0.008, 0.004, p[0], p[1] + 0.008, p[2], 0, a, 0)); }
  // Flaschen, Gestell, Schläuche, Manometer
  for (const s of [-1, 1]) { b.add('torso', 'stahl', 'blech', xf(dreh([[0.0, 0], [0.04, 0.004], [0.057, 0.03], [0.058, 0.3], [0.05, 0.335], [0.026, 0.355], [0.018, 0.375]], 20), s * 0.064, -0.03, 0.205)); b.add('torso', 'messing', 'messing', cyl(0.014, 0.014, 0.03, 10, s * 0.064, 0.355, 0.205), cyl(0.016, 0.016, 0.016, 6, s * 0.09, 0.36, 0.205, 0, 0, PI / 2)); for (const y of [0.05, 0.22]) b.add('torso', 'dunkel', 'leder', ring(0.0595, 0.004, s * 0.064, y, 0.205, PI / 2, 0, 0, 1, 1, 3.4)); }
  b.add('torso', 'messing', 'messing', rohr([[-0.064, 0.37, 0.205], [-0.03, 0.392, 0.21], [0.03, 0.392, 0.21], [0.064, 0.37, 0.205]], 0.008, 10, 7));
  for (const [pts, r] of [[[[0, 0.39, 0.21], [-0.02, 0.5, 0.29], [-0.03, 0.62, 0.27], [-0.03, 0.665, 0.18]], 0.016], [[[0.064, 0.37, 0.21], [0.17, 0.42, 0.25], [0.27, 0.36, 0.1], [0.24, 0.26, -0.08], [0.12, 0.23, -0.15]], 0.011]]) { b.add('torso', 'gummi', 'gummi', rohr(pts, r, 30, 7)); }
  b.add('torso', 'messing', 'messing', xf(cyl(0.032, 0.03, 0.02, 20), 0.1, 0.24, -0.152, PI / 2)); b.add('torso', 0xd8d2c0, 'lack', xf(cyl(0.026, 0.026, 0.004, 20), 0.1, 0.24, -0.163, PI / 2)); b.add('torso', 0x8a1c14, 'lack', box(0.0025, 0.022, 0.002, 0.104, 0.246, -0.166, 0, 0, -0.5));
  for (const s of [-1, 1]) b.add('torso', 'dunkel', 'leder', K.schlaufe([[s * 0.12, 0.4, -0.15], [s * 0.115, 0.25, -0.142], [s * 0.1, 0.05, -0.14], [s * 0.08, -0.06, -0.15]], 0.035, 0.006, 8, [1, 0, 0]));
  // Bleigürtel
  b.add('hips', 'dunkel', 'leder', flaeche(30, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.006 : 0; return [sin(a) * (0.198 + d), 0.04 - v * 0.055, 0.004 + cos(a) * (0.15 + d)]; })); b.add('hips', 'messing', 'messing', box(0.055, 0.045, 0.012, 0, 0.012, -0.149));
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2; if (Math.abs(a - PI) < 0.3) continue; b.add('hips', 'blei', 'guss', kissen(0.075, 0.09, 0.034, sin(a) * 0.212, 0.008, 0.004 + cos(a) * 0.164, 0, a, 0, { e: 0.25, knitter: 0.003, saat: i })); }
  for (const [n, s] of SEITEN) {
    b.add('foreArm' + n, 'gummi', 'gummi', stulpe(0.052, 0.046, -0.15, -0.225)); b.add('foreArm' + n, 'messing', 'messing', ring(0.053, 0.006, 0, -0.165, 0, PI / 2, 0, 0, 1, 1, 1.6));
    K.stiefelpaar(b, s, 'leder', 'leder_alt'); b.add('foot' + n, 'blei', 'guss', xf(K.schuh(1.22, 0.5), 0, -0.024, 0.004)); b.add('foot' + n, 'messing', 'messing', xf(schale(0.058, 0, PI * 2, 0, PI / 2, 18, 6), 0, -0.064, -0.158, 0, 0, 0, 1, 0.95, 1.12)); b.add('shin' + n, 'dunkel', 'leder', ring(0.064, 0.005, 0, -0.26, 0.004, PI / 2, 0, 0, 1, 1.05, 4), ring(0.052, 0.005, 0, -0.34, 0.002, PI / 2, 0, 0, 1, 1.1, 4)); b.add('shin' + n, 'messing', 'messing', box(0.024, 0.024, 0.008, s * 0.03, -0.26, -0.056, 0, -s * 0.5));
  }
}
// ---------- 4. Lichtritter ----------
function ritter(b, K) {
  K.kleidung(b, { ob: 'wolle', obHose: 'wolle', falten: 0.35, grob: 0.68, weit: -0.007, knie: false, handschuhe: 'leder' });
  const plat = (teil, ...g) => b.add(teil, 'platte', 'blech', ...g), gold = (teil, ...g) => b.add(teil, 'gold', 'messing', ...g), rune = (teil, ...g) => b.add(teil, 'rune', 'glimmen', ...g);
  // Helm: getriebene Glocke, Visier mit Sehschlitz, Goldgrat
  const hr = (y) => misch(0.098, 0.113, stufe(0.0, 0.12, y)) * Math.sqrt(Math.max(0.0001, 1 - Math.max(0, (y - 0.16) / 0.152) ** 2.3));
  plat('head', flaeche(32, 18, (u, v) => { const a = u * PI * 2, y = -0.012 + 0.323 * (1 - (1 - v) ** 1.5), r = hr(y), f = Math.max(0, cos(a)), grat = Math.exp(-(sin(a) ** 2) * 14) * f, vis = stufe(0.02, 0.07, y) * stufe(0.24, 0.2, y); return [sin(a) * r, y, 0.012 - cos(a) * r * 1.17 - grat * vis * 0.028, 1]; }));
  const F = (x, y, d = 0.002) => { const r = hr(y) + d, s = klemm(x / r, -1, 1), c = Math.sqrt(1 - s * s); return [x, y, 0.012 - c * r * 1.17 - Math.exp(-s * s * 14) * c * 0.028 * stufe(0.02, 0.07, y) * stufe(0.24, 0.2, y)]; };
  const strich = (x0, y0, x1, y1, r, n = 8) => rohr(Array.from({ length: n + 1 }, (_, i) => F(misch(x0, x1, i / n), misch(y0, y1, i / n))), r, n + 2, 4);
  for (const s of [-1, 1]) { b.add('head', 0x0a0b0d, 'gummi', xf(strich(s * 0.012, 0.166, s * 0.082, 0.17, 0.0058), 0, 0, 0)); rune('head', strich(s * 0.028, 0.167, s * 0.06, 0.169, 0.0022)); gold('head', strich(s * 0.006, 0.18, s * 0.096, 0.186, 0.004), strich(s * 0.006, 0.152, s * 0.096, 0.154, 0.004)); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) b.add('head', 0x0a0b0d, 'gummi', sph(0.0042, ...F(s * (0.024 + i * 0.014), 0.112 - k * 0.018 + i * 0.004, 0.0), 1, 1, 0.6, 7, 5)); gold('head', xf(cyl(0.016, 0.018, 0.01, 16), s * 0.115, 0.168, 0.012, 0, 0, PI / 2)); }
  gold('head', strich(0, 0.02, 0, 0.15, 0.004), rohr([[0, 0.2, -0.127], [0, 0.262, -0.088], [0, 0.305, -0.02], [0, 0.313, 0.03], [0, 0.272, 0.095], [0, 0.16, 0.142]], 0.0055, 22, 6), ring(0.1, 0.006, 0, -0.008, 0.012, PI / 2, 0, 0, 1, 1.17, 1, 32, 6));
  // Rosshaar-Busch
  const busch = flaeche(6, 12, (u, v) => { const a = u * PI * 2; const t = v; return [cos(a) * 0.012, 0.312 - 0.02 * t + sin(a) * 0.01, -0.03 + t * 0.13]; }); b.add('head', 'busch', 'haar', fell(busch, { n: 240, lang: 0.15, dick: 0.0036, neig: (x, y, z) => [0, 0.9, 0.9 + z * 4], streu: 0.22, kruemm: 0.5, filter: (x, y) => y > 0.295, saat: 4, wurzel: 0.6 }));
  // Lichtring (Draht mit LED-Faden)
  rune('head', ring(0.13, 0.0035, 0, 0.44, 0.05, PI / 2 - 0.28, 0, 0, 1, 1, 1, 30, 4)); gold('head', ring(0.138, 0.003, 0, 0.44, 0.05, PI / 2 - 0.28, 0, 0, 1, 1, 1, 30, 4), rohr([[0, 0.24, 0.12], [0, 0.32, 0.19], [0, 0.395, 0.182]], 0.003, 8, 5)); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.2; rune('head', okta(0.009, sin(a) * 0.134, 0.44 + cos(a) * 0.134 * -0.28, 0.05 + cos(a) * 0.13)); }
  // Kragen, Brust- und Rückenplatte, Bauchreifen
  plat('torso', flaeche(30, 5, (u, v) => { const a = u * PI * 2; return [sin(a) * misch(0.088, 0.135, v), 0.505 - v * 0.06, 0.008 + cos(a) * misch(0.092, 0.108, v)]; }, { dreh: null }));
  plat('torso', flaeche(34, 14, (u, v) => { const a = u * PI * 2, y = misch(0.44, 0.105, v), br = Math.exp(-((y - 0.29) ** 2) / 0.012), arm = stufe(0.3, 0.42, y) * Math.abs(sin(a)) ** 4 * 0.05, f = Math.max(0, -cos(a)), k = stufe(0.44, 0.425, y); return [sin(a) * (misch(0.115, 0.19, k ** 0.5) - arm - 0.012 * (1 - br)), y, 0.004 + cos(a) * (misch(0.1, 0.134, k ** 0.5) + 0.018 * br * f + Math.exp(-(sin(a) ** 2) * 60) * f * 0.007)]; }));
  for (let i = 0; i < 3; i++) plat('torso', flaeche(30, 4, (u, v) => { const a = u * PI * 2, d = v === 0 ? -0.006 : v === 1 ? 0.004 : 0; return [sin(a) * (0.176 + i * 0.004 + d), 0.125 - i * 0.048 - v * 0.055, 0.003 + cos(a) * (0.126 + i * 0.004 + d)]; }));
  for (let i = 0; i < 3; i++) gold('torso', ring(1, 0.018, 0, 0.074 - i * 0.048, 0.003, PI / 2, 0, 0, 0.182 + i * 0.004, 0.132 + i * 0.004, 0.18, 26, 4));
  gold('torso', ring(1, 0.03, 0, 0.445, 0.008, PI / 2, 0, 0, 0.137, 0.11, 0.13, 30, 5)); const S = (x, y) => [x, y, -0.139 - 0.018 * Math.exp(-((y - 0.29) ** 2) / 0.012) + x * x * 2.3 - 0.007 * Math.exp(-x * x * 2000)];
  gold('torso', xf(cyl(0.03, 0.033, 0.006, 24), 0, 0.305, S(0, 0.305)[2] - 0.001, PI / 2)); rune('torso', sph(0.013, 0, 0.305, S(0, 0.305)[2] - 0.004, 1, 1, 0.45)); for (let i = 0; i < 8; i++) { const a = i * PI / 4, l = i % 2 ? 0.03 : 0.055, p = [sin(a) * 0.034, 0.305 + cos(a) * 0.034]; gold('torso', setze(cone(0.0095, l, 4, 0, l / 2, 0, 0, 0, 0, 1, 1, 0.4), S(...p), [sin(a), cos(a), 0], [0, 0, -1])); }
  for (const s of [-1, 1]) { rune('torso', rohr([S(s * 0.05, 0.2), S(s * 0.075, 0.24), S(s * 0.07, 0.29), S(s * 0.1, 0.34)].map((p) => [p[0], p[1], p[2] - 0.001]), 0.0018, 12, 4)); gold('torso', rohr([S(s * 0.02, 0.13), S(s * 0.1, 0.16), S(s * 0.13, 0.25), S(s * 0.115, 0.36), S(s * 0.07, 0.405)], 0.0032, 18, 5), sph(0.022, s * 0.135, 0.435, 0.055, 1, 1, 0.7)); }
  umhang(b, 'umhang', 'satin', { lang: 1.0, falten: 8, nu: 30 });
  for (const [n, s] of SEITEN) {
    for (let i = 0; i < 3; i++) { const rr = 0.094 - i * 0.008, x = -s * 0.004, y = 0.018 - i * 0.034; plat('arm' + n, xf(schale(rr, 0, PI * 2, 0, 1.36, 16, 5), x, y, 0, 0, 0, -s * 0.2, 1.02, 0.86, 1.02)); const q = rr * 0.978 * 1.02; gold('arm' + n, xf(ring(q, 0.0034, 0, rr * cos(1.36) * 0.86, 0, PI / 2, 0, 0, 1, 1, 1, 18, 4), x, y, 0, 0, 0, -s * 0.2)); }
    rune('arm' + n, rohr([[s * 0.075, 0.052, -0.03], [s * 0.093, 0.03, -0.0], [s * 0.075, 0.052, 0.03]], 0.0022, 8, 4));
    plat('arm' + n, stulpe(0.056, 0.051, -0.14, -0.235)); plat('foreArm' + n, stulpe(0.057, 0.044, -0.045, -0.215), xf(schale(0.056, 0, PI * 2, 0, 1.4, 14, 5), 0, 0.0, 0.016, PI / 2, 0, 0, 1, 0.8, 1)); gold('foreArm' + n, ring(0.057, 0.0036, 0, -0.05, 0, PI / 2), ring(0.0445, 0.0036, 0, -0.21, 0, PI / 2)); plat('palm' + n, kissen(0.014, 0.06, 0.08, s * 0.019, -0.035, 0.001, 0, 0, 0, { e: 0.5, nu: 12, nv: 5 }));
    // Beintaschen, Diechlinge, Kniekacheln, Beinröhren, Eisenschuhe
    for (let i = 0; i < 2; i++) b.add('hips', 'platte', 'blech', gewichte(flaeche(12, 4, (u, v) => { const a = PI + s * misch(0.12, 1.7, u), d = v === 0 ? -0.008 : 0; return [sin(a) * (0.193 + i * 0.008 + v * 0.012 + d), 0.0 - i * 0.07 - v * 0.085, 0.004 + cos(a) * (0.143 + i * 0.008 + v * 0.012 + d)]; }, { offen: true, dreh: s < 0 }), (x, y) => { const k = stufe(-0.02, -0.16, y) * 0.5; return ['hips', 1 - k, 'leg' + n, k]; }));
    plat('leg' + n, flaeche(20, 7, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.012 : 0; return [cos(a) * (misch(0.095, 0.079, v) + d), -0.13 - v * 0.21, sin(a) * (misch(0.105, 0.083, v) + d)]; })); gold('leg' + n, ring(0.08, 0.0036, 0, -0.335, 0, PI / 2, 0, 0, 1, 1.04));
    plat('shin' + n, xf(schale(0.074, 0, PI * 2, 0, 1.25, 18, 6), 0, 0, -0.022, -PI / 2, 0, 0, 0.98, 0.95, 1.12), stulpe(0.071, 0.056, -0.07, -0.37, 20)); gold('shin' + n, ring(0.07, 0.0036, 0, 0, -0.045, 0, 0, 0, 0.98, 1.12), ring(0.071, 0.0036, 0, -0.078, 0, PI / 2), ring(0.057, 0.0036, 0, -0.36, 0, PI / 2)); rune('shin' + n, rohr([[0, -0.12, -0.071], [0.006, -0.18, -0.0685], [-0.006, -0.24, -0.066], [0, -0.3, -0.0635]], 0.0018, 8, 4));
    for (let i = 0; i < 4; i++) plat('foot' + n, xf(schale(0.055 - i * 0.002, 0, PI * 2, 0, PI / 2, 12, 4), 0, -0.066, -0.035 - i * 0.042, 0, 0, 0, 1.02, 1.12 - i * 0.16, 1)); gold('foot' + n, ring(0.05, 0.003, 0, -0.064, -0.161, PI / 2));
  }
  b.add('hips', 'leder', 'leder', ring(0.186, 0.006, 0, 0.012, 0.004, PI / 2, 0, 0, 1, 0.76, 3.6, 28, 5)); gold('hips', xf(cyl(0.026, 0.028, 0.01, 20), 0, 0.012, -0.146, PI / 2));
  schoss(b, 'umhang', 'satin', { a0: PI - 0.42, a1: PI + 0.42, y0: 0.0, lang: 0.42, rx: 0.196, rz: 0.15, weit: 0.03, nu: 8, falten: 2 }); b.add('hips', 'gold', 'messing', gewichte(setze(okta(0.03, 0, 0, 0, 0, 0, 0, 0.8, 1.6, 0.2), [0, -0.2, -0.172], [0, 1, 0], [0, 0, -1]), (x, y) => amBein(x, y)));
}

export const SKINS = [
  {
    id: 'glutschmied', name: 'Glutschmied', rarity: 'rare',
    desc: 'Wo er hinschlägt, singt das Eisen – und die Funken fliegen bis in die Wolken.',
    look: { jacket: 0x7a3a2a, pants: 0x3b3a3e, skin: 0xd9a07a, hair: 0x2a1d16, scarf: 0x8a5a34, leather: 0x4a3626, leatherDark: 0x33251c, headStyle: 3 },
    farben: { kappe: 0x4c3524, schuerze: 0x694529, dunkel: 0x33231a, messing: 0xa8793c, eisen: 0x4a4b4e, holz: 0x75563a, glut: 0xff6a1c }, bau: schmied,
  },
  {
    id: 'frostzacke', name: 'Frostzacke', rarity: 'epic',
    desc: 'Aus dem ewigen Gletscher gebrochen – wer sie berührt, hört das Eis knistern.',
    look: { jacket: 0xb9c4cc, pants: 0x3c4c62, skin: 0xe9c9b0, hair: 0xd5dce0, scarf: 0x7fa8bc, leather: 0x5a6470, leatherDark: 0x39424d, headStyle: 3 },
    farben: { pelz: 0xd4d4ce, eis: 0xa9d3e4, eis2: 0x6fa9c8, eis3: 0xcfe6ee, silber: 0xaab2b8, riemen: 0x3b3f48, glut: 0x9be4ff, iris: 0x8fb6c8 }, bau: frost,
  },
  {
    id: 'tiefseetaucher', name: 'Tiefseetaucher', rarity: 'rare',
    desc: 'Zwölf Bolzen, drei Bullaugen und kein bisschen Angst vor der Tiefe.',
    look: { jacket: 0xb58a3a, pants: 0xa87c34, skin: 0xe0ac84, hair: 0x3b2a1e, scarf: 0x2a6f8a, leather: 0x43362c, leatherDark: 0x26282b, headStyle: 3 },
    farben: { kupfer: 0xb87a48, messing: 0xc09a4c, stahl: 0x59666a, gummi: 0x25282a, dunkel: 0x3a2c22, blei: 0x5c6066, leder: 0x4a3a2c }, bau: taucher,
  },
  {
    id: 'lichtritter', name: 'Lichtritter', rarity: 'legendary',
    desc: 'Seine Runen brennen heller, je dunkler die Nacht wird.',
    look: { jacket: 0x3a3a3e, pants: 0x38383c, skin: 0xf1c8a0, hair: 0xd9b36a, scarf: 0x2c4680, leather: 0x5a4430, leatherDark: 0x2a2624, headStyle: 3, aermel: 0xcfcabd },
    farben: { platte: 0xcfcabd, gold: 0xc09a50, rune: 0xffd978, busch: 0x24427e, stiefel: 0x8d8a82, schnuer: 0x8d8a82, umhang: 0x27437a, leder: 0x4a3626 }, bau: ritter,
  },
];
export const [vorschauGlutschmied, vorschauFrostzacke, vorschauTiefseetaucher, vorschauLichtritter] = SKINS.map(ansicht);
