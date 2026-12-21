// Skins „Internet-Unsinn A“: Raviolo, Lampadino, Tostapane, Ombrellone – absurde Figuren, gebaut wie echte Maskottchen-Kostüme.
// Eigene Entwürfe für Weltenwanderer.
import { flaeche, setze, xf, box, kissen, sph, sphR, cyl, ring, rohr, schale, gewichte, rausch, wuerfel, dreh, stufe, misch, cone, richte, doppelt, fell, klemm, blatt, form, platte, verforme } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, aufKugel, amHals, amBein, umhang, kulleraugen, niet, stulpe, halsbund } from './teile.js';

const hoch = (c, e) => Math.sign(c) * Math.abs(c) ** e;

// ---------- 1. Raviolo Rotolante: Kopf aus geschäumtem Teigkissen, Soßenumhang aus Latex ----------
function raviolo(b, K) {
  K.kleidung(b, { ob: 'cordura', obHose: 'stoff', falten: 1.2, knie: false, grob: 0.86 }); K.guertel(b, false); K.schlauchtuch(b, false);
  const cy = 0.19, HW = 0.17, W = 0.235;
  // Kissen (zwei gewölbte Hälften) und gewellter, gezackter Teigrand
  const haelfte = (s) => flaeche(40, 13, (u, v) => {
    const a = u * PI * 2, q = 1 / Math.max(Math.abs(cos(a)), Math.abs(sin(a))) ** 0.86, zack = 1 + 0.028 * Math.abs(((u * 40) % 2) - 1), r = v < 0.62 ? v / 0.62 : 1, bauch = v < 0.62 ? 0.125 * (1 - r ** 3.2) ** 0.8 : 0, rr = v < 0.62 ? r * HW : misch(HW, W * (v > 0.95 ? zack : 1), (v - 0.62) / 0.38), k = 0.006 * rausch(cos(a) * r * 3, sin(a) * r * 3, s * 4) + (v > 0.45 && v < 0.75 ? 0.004 * sin(a * 17) : 0), w = v > 0.62 ? 0.006 * sin(a * 6) : 0;
    return [cos(a) * rr * q, cy + sin(a) * rr * q * 0.96, s * (bauch + 0.013 + k * (r > 0.1 ? 1 : 0)) + w, v > 0.55 && v < 0.7 ? 0.68 : 0.95 + k * 14];
  }, { offen: false, dreh: null });
  b.add('head', 'teig', 'teig', haelfte(-1), haelfte(1)); // Gabelabdrücke
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * PI * 2, q = 1 / Math.max(Math.abs(cos(a)), Math.abs(sin(a))) ** 0.86, x = cos(a) * 0.206 * q, y = cy + sin(a) * 0.206 * q * 0.96; for (const s of [-1, 1]) b.add('head', 'kruste', 'teig', setze(box(0.006, 0.04, 0.005), [x, y, s * 0.0165 + 0.006 * sin(a * 6)], [cos(a), sin(a), 0], [0, 0, s])); }
  kulleraugen(b, 0.052, cy + 0.035, -0.118, 0.036, { blick: [0.12, -0.08], lid: 0.55, lidfarbe: 'teig', lidOb: 'teig', dreh: 0.22 });
  b.add('head', 0x2a0f0a, 'latex', xf(flaeche(20, 4, (u, v) => { const a = u * PI * 2, r = 1 - v; return [cos(a) * 0.048 * r, -(Math.abs(sin(a)) ** 0.8) * 0.028 * r * (sin(a) < 0 ? 1 : 0.12), -0.004 * v, 1]; }), 0, cy - 0.035, -0.133, 0.25)); b.add('head', 'zunge', 'latex', sph(0.02, 0.006, cy - 0.056, -0.131, 1, 0.5, 0.35)); b.add('head', 'kruste', 'teig', xf(rohr([[-0.054, 0.004, 0.008], [-0.03, 0.007, 0], [0, 0.005, -0.002], [0.03, 0.007, 0], [0.054, 0.006, 0.008]], 0.006, 16, 6), 0, cy - 0.034, -0.136));
  // Soße läuft oben herunter, Basilikum, Parmesan
  const R = wuerfel(4), sosse = (teil, mitte, r, h, n, saat) => b.add(teil, 'sosse', 'vinyl', flaeche(n, 7, (u, v) => { const a = u * PI * 2, z = 1 + 0.35 * rausch(cos(a) * 2 + saat, sin(a) * 2) + 0.4 * Math.max(0, sin(a * 5 + saat)) ** 3; return [mitte[0] + cos(a) * r[0] * v * z, mitte[1] + h * Math.sqrt(Math.max(0, 1 - v * v)) - (v * z) ** 2 * r[2], mitte[2] + sin(a) * r[1] * v * z]; }));
  sosse('head', [0.02, cy + 0.158, -0.012], [0.095, 0.062, 0.035], 0.022, 34, 2); for (const [x, l] of [[-0.05, 0.07], [0.015, 0.045], [0.075, 0.095]]) b.add('head', 'sosse', 'vinyl', rohr([[x, cy + 0.14, -0.075], [x + 0.003, cy + 0.12 - l * 0.4, -0.104], [x, cy + 0.12 - l, -0.122]], 0.0085, 8, 7), sph(0.0125, x, cy + 0.118 - l, -0.124, 1, 1.25, 0.8, 10, 7));
  for (const [x, z, w, l] of [[0.0, -0.01, 0.4, 0.085], [0.03, 0.01, 2.2, 0.075], [0.01, -0.02, -1.3, 0.065]]) b.add('head', 'basilikum', 'feder', setze(blatt(0.05, l, 0.35), [x, cy + 0.182, z], [sin(w), 0.28, cos(w)], [0, 1, 0]));
  const flocke = (teil, p, n) => b.add(teil, 'parmesan', 'schaum', richte(xf(box(0.022 + R() * 0.018, 0.004, 0.012 + R() * 0.01), 0, 0, 0, R() - 0.5, R() * 6, 0), p, n)); for (let i = 0; i < 10; i++) flocke('head', [0.02 + (R() - 0.5) * 0.14, cy + 0.176 + R() * 0.006, -0.01 + (R() - 0.5) * 0.08], [R() - 0.5, 2, R() - 0.5]);
  // Umhang, Schulterguss, Tropfen
  umhang(b, 'sosse', 'vinyl', { lang: 0.86, weit: 1.35, falten: 6, saum: (u) => 0.1 * Math.max(0, sin(u * 31)) ** 2 + 0.03 * sin(u * 13), nu: 34 });
  b.add('torso', 'sosse', 'vinyl', flaeche(44, 8, (u, v) => { const a = u * PI * 2, t = 0.55 * Math.max(0, sin(a * 7 + 1)) ** 2 + 0.25 * Math.max(0, sin(a * 4)), k = v ** 0.8, y = 0.485 - v ** 2 * (0.075 + 0.12 * t) , r = v > 0.98 ? -0.012 : 0.006 * sin(v * PI); return [sin(a) * (misch(0.085, 0.205, k) + r), y, 0.006 + cos(a) * (misch(0.08, 0.128, k) + r), 0.9 + 0.15 * v]; }));
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 0.6 + R() * 0.35; flocke('torso', [sin(a) * 0.19 * r, 0.475 - r * r * 0.055, 0.006 + cos(a) * 0.12 * r], [sin(a) * 0.4, 1, cos(a) * 0.4]); }
  // Gabel-Abzeichen, Kochlöffel am Gürtel
  b.add('torso', 'stahl', 'chrom', box(0.012, 0.075, 0.004, 0.08, 0.2, -0.122, 0, -0.2, 0.2), box(0.034, 0.012, 0.004, 0.0715, 0.242, -0.123, 0, -0.2, 0.2), ...[0, 1, 2, 3].map((i) => box(0.0045, 0.036, 0.004, 0.0665 + (i - 1.5) * 0.0098, 0.263 + (i - 1.5) * 0.002, -0.123, 0, -0.2, 0.2))); b.add('hips', 'holz', 'holz', cyl(0.007, 0.008, 0.26, 10, -0.2, -0.1, -0.03, 0.1), sph(0.026, -0.2, -0.24, -0.044, 0.5, 1.3, 1));
  for (const [n, s] of SEITEN) { b.add('shin' + n, 'teig', 'teig', flaeche(28, 6, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.014 : 0.008 * sin(v * PI), z = 0.004 * Math.abs(((u * 28) % 2) - 1); return [cos(a) * (0.068 + d + z), -0.225 - v * 0.055, 0.004 + sin(a) * (0.07 + d + z)]; })); b.add('arm' + n, 'sosse', 'vinyl', xf(schale(0.079, 0, PI * 2, 0, 1.35, 18, 6), -s * 0.004, 0, 0, 0, 0, -s * 0.3)); for (let i = 0; i < 4; i++) { const a = (i / 3 - 0.5) * 2; b.add('arm' + n, 'sosse', 'vinyl', sph(0.014, s * 0.066 * cos(a), -0.035 - (i % 2) * 0.03, 0.072 * sin(a), 0.8, 2.1, 1, 9, 7)); } }
}
// ---------- 2. Lampadino Lunatico: Glühlampe mit Fadenlicht, Elektriker-Overall, Kabelschwanz ----------
function lampe(b, K) {
  K.kleidung(b, { ob: 'cordura', obHose: 'cordura', falten: 1.2, knie: false, handschuhe: 'gummi' }); K.guertel(b);
  // Kolben (Glas) mit Glühfaden, Haltedrähten und Glasfuß
  const prof = [[0.058, 0.13], [0.066, 0.15], [0.085, 0.185], [0.115, 0.225], [0.14, 0.275], [0.152, 0.33], [0.147, 0.385], [0.124, 0.435], [0.085, 0.47], [0.04, 0.487], [0.0, 0.49]], rA = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) return misch(prof[i - 1][0], prof[i][0], (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1])); return 0; };
  b.glas('head', dreh(prof, 40), { color: 0xffe9b8, opacity: 0.32, emissive: 0xff9a3c, emissiveIntensity: 0.12 });
  { const f = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * PI * 2 * 16; const x = (t - 0.5) * 0.15; f.push([x, 0.33 + 0.035 * Math.sqrt(1 - (x / 0.08) ** 2) + cos(a) * 0.006, sin(a) * 0.006 + 0.012]); } b.add('head', 'faden', 'licht', rohr(f, 0.0021, 190, 3)); }
  for (const s of [-1, 1]) b.add('head', 'draht', 'chrom', rohr([[s * 0.012, 0.13, 0.01], [s * 0.016, 0.23, 0.01], [s * 0.055, 0.29, 0.012], [s * 0.075, 0.342, 0.012]], 0.0017, 14, 5)); b.add('head', 'draht', 'chrom', rohr([[0, 0.24, 0.01], [0, 0.3, 0.02], [0, 0.366, 0.012]], 0.0013, 8, 4)); b.add('head', 'milch', 'keramik', dreh([[0.036, 0.12], [0.03, 0.15], [0.014, 0.19], [0.013, 0.235], [0.018, 0.245], [0, 0.25]], 18, 0, 0, 0.008));
  // Gewindesockel, Bördelrand, schwarzer Isolierkragen
  b.add('head', 'sockel', 'messing', flaeche(36, 26, (u, v) => { const a = u * PI * 2, y = 0.135 - v * 0.135, r = 0.092 + 0.0065 * sin((v * 4.5 - u) * PI * 2) - (v < 0.04 ? 0.03 : 0); return [cos(a) * r, y, 0.004 + sin(a) * r * 1.02]; }), ring(0.078, 0.008, 0, 0.137, 0.004, PI / 2)); b.add('head', 'schwarzgummi', 'polymer', dreh([[0.05, -0.05], [0.082, -0.045], [0.092, -0.02], [0.095, 0.0], [0.07, 0.004]], 30, 0, 0, 0.004));
  // aufgeklebte Kulleraugen und Mund aus Isolierband
  const zA = (x, y) => -Math.sqrt(rA(y) ** 2 - x * x); kulleraugen(b, 0.052, 0.285, zA(0.052, 0.285) + 0.004, 0.034, { blick: [-0.25, 0.1], dreh: 0.36, lid: 0.32, lidfarbe: 0x1a1a1c, lidOb: 'gummi' });
  const M = []; for (let i = 0; i <= 14; i++) { const x = (i / 14 - 0.5) * 0.105, y = 0.222 - 0.02 * cos(x * 29) + 0.012 * x / 0.05; M.push([x, y, zA(x, y) - 0.001]); } b.add('head', 0x141416, 'gummi', K.schlaufe(M, 0.011, 0.002, 24, [0, 1, 0])); for (const s of [-1, 1]) b.add('head', 0x141416, 'gummi', setze(box(0.052, 0.012, 0.004), [s * 0.052, 0.34 + (s > 0 ? 0.012 : 0), zA(0.052, 0.34) - 0.003], [s * 0.28, 1, 0], [s * 0.38, 0, -1]));
  // Reflexstreifen, Warnschraffur, Blitz-Aufnäher
  const T = (y, h, f, ob) => b.add('torso', f, ob, gewichte(flaeche(30, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.004 : 0.002; return [sin(a) * (0.189 + d + (y > 0.2 ? 0.006 : -0.008)), y - v * h, 0.001 + cos(a) * (0.131 + d + (y > 0.2 ? 0.002 : -0.006))]; }), K.gewTorso)); T(0.3, 0.045, 'streif', 'satin'); T(0.12, 0.045, 'streif', 'satin'); T(0.308, 0.007, 'schwarzgummi', 'stoff'); T(0.254, 0.007, 'schwarzgummi', 'stoff');
  b.add('torso', 'schwarzgummi', 'stoff', xf(cyl(0.036, 0.036, 0.004, 3), -0.085, 0.37, -0.116, PI / 2 + 0.1, 0, PI)); b.add('torso', 'faden', 'glimmen', xf(platte(form([[0.006, 0.022], [-0.011, -0.002], [-0.001, -0.002], [-0.007, -0.022], [0.012, 0.004], [0.002, 0.004]]), 0.002, 0), -0.085, 0.37, -0.1215, 0, 0, 0)); K.schlauchtuch(b, false);
  // Kabel: eingerollt am Rücken, Schwanz mit Stecker
  for (let i = 0; i < 5; i++) b.add('torso', 'kabel', 'gummi', ring(0.098 + 0.004 * sin(i * 3), 0.0085, 0.004 * cos(i * 5), 0.24, 0.14 + i * 0.011, 0.04 * (i % 2), 0, i, 1, 1.12, 1, 26, 6)); b.add('torso', 'streif', 'cordura', box(0.024, 0.05, 0.075, 0, 0.345, 0.16), box(0.024, 0.05, 0.075, 0, 0.135, 0.16));
  const gw = (x, y) => { const k = stufe(-0.15, -0.5, y) * 0.5; return ['hips', 1 - k, 'legL', k / 2, 'legR', k / 2]; }, kab = [[0, 0.03, 0.13], [0.02, -0.03, 0.22], [0.05, -0.3, 0.25], [0.07, -0.62, 0.27], [0.03, -0.8, 0.4], [-0.08, -0.72, 0.5], [-0.14, -0.56, 0.47]]; b.add('hips', 'kabel', 'gummi', gewichte(rohr(kab, 0.0095, 44, 7), gw), cyl(0.02, 0.024, 0.03, 12, 0, 0.03, 0.14, PI / 2)); const st = (g) => gewichte(xf(g, -0.145, -0.53, 0.462, -0.25, 0, 0.35), gw); b.add('hips', 'schwarzgummi', 'polymer', st(kissen(0.042, 0.06, 0.034, 0, 0.02, 0, 0, 0, 0, { e: 0.45 })), st(cyl(0.022, 0.026, 0.012, 14, 0, 0.055, 0))); for (const s of [-1, 1]) b.add('hips', 'draht', 'messing', st(cyl(0.004, 0.004, 0.035, 8, s * 0.0095, 0.075, 0)));
  for (const [n, s] of SEITEN) { // Schulterklappen als Steckdosen, gelbe Bänder
    b.add('arm' + n, 'milch', 'polymer', xf(dreh([[0.0, 0.004], [0.03, 0.002], [0.033, 0.014], [0.046, 0.016], [0.05, 0.01], [0.05, 0]], 24), s * 0.006, 0.05, 0, 0, 0, -s * 0.3)); for (const z of [-0.0095, 0.0095]) b.add('arm' + n, 0x0a0a0a, 'gummi', xf(cyl(0.0035, 0.0035, 0.003, 8), s * 0.0075, 0.055, z, 0, 0, -s * 0.3)); b.add('foreArm' + n, 'streif', 'satin', stulpe(0.051, 0.048, -0.09, -0.125)); b.add('shin' + n, 'streif', 'satin', stulpe(0.076, 0.076, -0.1, -0.145, 20));
  }
}
// ---------- 3. Tostapane Turbo: verchromter Toaster-Helm, Rennanzug, Schubdüsen ----------
function toaster(b, K) {
  K.kleidung(b, { ob: 'leder', obHose: 'leder', falten: 0.9, knie: true }); K.schlauchtuch(b, false); K.guertel(b, false);
  const ty = 0.18, geh = (w, h, d, y, r = 0.32) => flaeche(40, 15, (u, v) => { const a = u * PI * 2, k = v * 15, b = klemm((k - 2) / 5) * PI / 2, q = k < 2 ? k / 2 * 0.8 : k > 14.5 ? 0.02 : 0.8 + 0.2 * sin(b), yy = k < 2 ? 0 : 0.17 * (1 - cos(b)) + klemm((k - 7) / 7) * 0.83; return [hoch(cos(a), r) * w / 2 * q, y + h / 2 - yy * h, hoch(sin(a), r) * d / 2 * q]; });
  b.add('head', 'chrom', 'chrom', geh(0.32, 0.27, 0.26, ty)); b.add('head', 'dunkel', 'polymer', flaeche(40, 5, (u, v) => { const a = u * PI * 2, d = [0, 0.008, 0.01, 0.008, -0.1][Math.round(v * 5) - 1] ?? -0.004; return [hoch(cos(a), 0.32) * (0.16 + d), ty - 0.105 - v * 0.034, hoch(sin(a), 0.32) * (0.13 + d)]; }));
  for (const s of [-1, 1]) b.add('head', 'dunkel', 'polymer', ...[0, 1, 2, 3].map((i) => box(0.004, 0.005, 0.14 - i * 0.012, s * 0.1605, ty - 0.055 + i * 0.022, 0)));
  // Schlitze, Toastscheiben mit Kruste, Butter
  const brot = (f) => form([[-0.092, 0], [-0.095, 0.09], [-0.106, 0.115], [-0.1, 0.142], [-0.07, 0.158], [0, 0.163], [0.07, 0.158], [0.1, 0.142], [0.106, 0.115], [0.095, 0.09], [0.092, 0]].map(([x, y]) => [x * f, y * f + (1 - f) * 0.07]));
  for (const [z, y, r] of [[-0.045, 0.02, -0.05], [0.045, -0.02, 0.06]]) { b.add('head', 0x0c0b0a, 'guss', kissen(0.235, 0.012, 0.04, 0, ty + 0.128, z, 0, 0, 0, { e: 0.25 })); const o = [0, ty + 0.09 + y, z, r, 0, r * 0.6]; b.add('head', 'kruste', 'brot', xf(xf(platte(brot(1), 0.016, 0.005, 3), 0, 0, -0.008), ...o)); b.add('head', 'krume', 'brot', xf(xf(platte(brot(0.87), 0.0285, 0.002, 3), 0, 0, -0.01425), ...o)); for (let i = 0; i < 4; i++) b.add('head', 'kruste', 'brot', xf(box(0.006, 0.12, 0.029, -0.06 + i * 0.04, 0.082, 0, 0, 0, 0.5), ...o)); }
  b.add('head', 'butter', 'latex', kissen(0.05, 0.014, 0.038, 0.012, ty + 0.281, -0.05, 0.05, 0.3, -0.05, { e: 0.3 }), rohr([[0.03, ty + 0.276, -0.06], [0.034, ty + 0.25, -0.0675], [0.034, ty + 0.215, -0.066]], 0.006, 8, 6));
  // Hebel, Bedienfeld, Visier mit glühenden Heizdrähten als Augen
  b.add('head', 0x0c0c0d, 'polymer', box(0.004, 0.13, 0.014, 0.161, ty, -0.045)); b.add('head', 'dunkel', 'polymer', kissen(0.05, 0.026, 0.044, 0.186, ty + 0.045, -0.045, 0, 0, 0, { e: 0.5 })); b.add('head', 'rot', 'lack', box(0.005, 0.012, 0.03, 0.2125, ty + 0.045, -0.045));
  const vz = -0.131; b.add('head', 0x0b0a0a, 'lack', kissen(0.235, 0.078, 0.02, 0, ty + 0.012, vz + 0.003, 0, 0, 0, { e: 0.3, nu: 24, nv: 7 }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = []; for (let k = 0; k <= 10; k++) p.push([s * (0.03 + k * 0.0066), ty - 0.006 + i * 0.013 + (s > 0 ? 1 : 1) * k * 0.0013 * (i - 1) - (i === 3 ? k * 0.0012 : 0), vz - 0.0085]); b.add('head', 'glut', 'licht', rohr(p, 0.0026, 10, 5)); }
  for (const [x, r] of [[0.085, 0.021], [0.03, 0.012], [-0.02, 0.012]]) { b.add('head', 'chrom', 'chrom', xf(cyl(r * 1.15, r * 1.2, 0.006, 20), x, ty - 0.068, vz, PI / 2)); b.add('head', 'dunkel', 'polymer', xf(cyl(r * 0.85, r, 0.014, 18), x, ty - 0.068, vz - 0.007, PI / 2)); } b.add('head', 0xd8d8d8, 'lack', box(0.003, 0.014, 0.002, 0.085, ty - 0.061, vz - 0.0145)); b.add('head', 'glut', 'glimmen', sph(0.0045, -0.06, ty - 0.068, vz - 0.001));
  // Rennanzug: weiße Streifen, Brustplatte mit Heizspirale, Sponsor-Balken
  for (const s of [-1, 1]) b.add('torso', 'weiss', 'leder', gewichte(K.schlaufe([[s * 0.07, -0.06, -0.134], [s * 0.06, 0.1, -0.125], [s * 0.07, 0.27, -0.13], [s * 0.1, 0.4, -0.112], [s * 0.11, 0.446, -0.03]], 0.03, 0.005, 14, [1, 0, 0]), K.gewTorso));
  b.add('torso', 'chrom', 'chrom', kissen(0.15, 0.1, 0.022, 0, 0.3, -0.135, 0, 0, 0, { e: 0.3, nu: 20, nv: 7 })); b.add('torso', 0x0d0b0a, 'guss', kissen(0.12, 0.07, 0.01, 0, 0.3, -0.1435, 0, 0, 0, { e: 0.25 })); { const p = []; for (let i = 0; i < 6; i++) for (let k = 0; k <= 6; k++) p.push([(i % 2 ? 1 : -1) * (0.05 - k / 6 * 0.1), 0.274 + i * 0.0104, -0.151]); b.add('torso', 'glut', 'licht', rohr(p, 0.0019, 110, 4)); }
  b.add('torso', 'chrom', 'chrom', xf(dreh([[0, 0], [0.05, 0.006], [0.055, 0.03], [0.055, 0.22], [0.045, 0.245], [0, 0.25]], 22), -0.06, 0.12, 0.175), xf(dreh([[0, 0], [0.05, 0.006], [0.055, 0.03], [0.055, 0.22], [0.045, 0.245], [0, 0.25]], 22), 0.06, 0.12, 0.175)); b.add('torso', 'rot', 'lack', ring(0.0555, 0.005, -0.06, 0.3, 0.175, PI / 2, 0, 0, 1, 1, 2.6), ring(0.0555, 0.005, 0.06, 0.3, 0.175, PI / 2, 0, 0, 1, 1, 2.6)); b.add('torso', 'dunkel', 'cordura', box(0.23, 0.03, 0.1, 0, 0.2, 0.165));
  for (const [n, s] of SEITEN) {
    b.add('arm' + n, 'chrom', 'chrom', xf(schale(0.082, 0, PI * 2, 0, 1.25, 22, 6), -s * 0.004, 0.006, 0, 0, 0, -s * 0.35, 1.02, 0.92, 1.04)); b.add('foreArm' + n, 'chrom', 'chrom', stulpe(0.053, 0.048, -0.13, -0.21, 22)); b.add('foreArm' + n, 'weiss', 'leder', stulpe(0.052, 0.05, -0.06, -0.085));
    b.add('leg' + n, 'weiss', 'leder', gewichte(K.schlaufe([[s * 0.099, 0.0, 0.0], [s * 0.096, -0.12, 0], [s * 0.084, -0.26, 0], [s * 0.073, -0.38, 0]], 0.034, 0.005, 10, [0, 0, 1]), K.gewBein(s)));
    // Düsen an den Fersen mit Flamme
    b.add('foot' + n, 'chrom', 'chrom', setze(dreh([[0.02, -0.03], [0.034, -0.02], [0.036, 0.01], [0.026, 0.03], [0.04, 0.075], [0.037, 0.075], [0.022, 0.03]], 20), [s * 0.02, -0.01, 0.105], [0, -0.32, 1], [0, 1, 0])); b.add('foot' + n, 'dunkel', 'polymer', kissen(0.075, 0.05, 0.06, 0, -0.02, 0.075, 0, 0, 0, { e: 0.4 })); const fl = (r, l, f, o) => b.add('foot' + n, f, 'licht', setze(flaeche(12, 7, (u, v) => { const a = u * PI * 2, q = r * Math.sqrt(Math.max(0, 1 - v)) * (0.75 + 0.5 * sin(v * PI)) * (1 + 0.12 * sin(a * 3 + v * 9)); return [cos(a) * q, v * l, sin(a) * q, 1 - v * 0.55]; }), [s * 0.02, -0.03, 0.17], [0, -0.32, 1], [0, 1, 0])); fl(0.026, 0.15, 'flamme', 0); fl(0.014, 0.17, 'flamme2', 0);
  }
}
// ---------- 4. Ombrellone Olivio: Strandschirm auf dem Kopf, Hawaiihemd, Schwimmreifen ----------
function schirm(b, K) {
  K.kleidung(b, { ob: 'stoff', obHose: 'stoff', falten: 1.4, knie: false, handschuhe: null, stiefel: false, weit: 0.004 });
  K.kopf(b, { haare: 0.6, bart: 0.6, saat: 9 }); halsbund(b, 'jacke', 'stoff'); for (const [, s] of SEITEN) K.hand(b, s, 'haut', 'haut', { handschuh: false });
  // Schirm: acht Bahnen, durchhängend zwischen den Speichen, Volant
  const hy = 0.6, R = 0.44, S = (a, t) => { const seg = (a / (PI / 4)) % 1, d = sin(PI * seg), r = t * R * (1 - 0.055 * d * t); return [sin(a) * r, hy - 0.155 * t ** 1.7 - 0.02 * d * t * (1 - t) * 2, cos(a) * r]; };
  for (let i = 0; i < 8; i++) { const f = i % 2 ? 'weiss' : 'rot'; b.add('head', f, 'cordura', doppelt(flaeche(5, 5, (u, v) => [...S((i + u * 0.9999) * PI / 4, 0.03 + v * 0.97), 1 - 0.12 * sin(u * PI) * v], { offen: true, dreh: false })), doppelt(flaeche(6, 2, (u, v) => { const p = S((i + u * 0.9999) * PI / 4, 1), b2 = Math.abs(sin(u * PI * 2)); return [p[0] * (1 + 0.01 * v), p[1] - v * (0.022 + 0.024 * b2), p[2] * (1 + 0.01 * v), 0.95 - 0.1 * v]; }, { offen: true, dreh: false }))); b.add('head', 'stange', 'metall', rohr([0.06, 0.4, 0.75, 1].map((t) => { const p = S(i * PI / 4, t); return [p[0], p[1] - 0.006, p[2]]; }), 0.0024, 7, 4), rohr([[0, hy - 0.16, 0], (() => { const p = S(i * PI / 4, 0.55); return [p[0], p[1] - 0.008, p[2]]; })()], 0.002, 1, 4)); }
  b.add('head', 'stange', 'metall', cyl(0.0085, 0.0085, 0.34, 12, 0, hy - 0.15, 0), cyl(0.016, 0.016, 0.03, 12, 0, hy - 0.16, 0)); b.add('head', 'olive', 'vinyl', sph(0.032, 0, hy + 0.045, 0, 0.85, 1.2, 0.85, 16, 11)); b.add('head', 'piment', 'vinyl', sph(0.012, 0, hy + 0.082, 0, 1, 0.6, 1, 10, 6));
  // Stirngurt mit Halterung, Sonnenbrille, Schnurrbart
  b.add('head', 'pink', 'cordura', ring(0.096, 0.005, 0, 0.226, 0.012, PI / 2 - 0.1, 0, 0, 0.94, 1.16, 3.4, 28, 5), K.schlaufe([[-0.09, 0.22, 0.012], [-0.07, 0.275, 0.012], [0, 0.302, 0.012], [0.07, 0.275, 0.012], [0.09, 0.22, 0.012]], 0.03, 0.005, 12, [0, 0, 1])); b.add('head', 'schwarz', 'polymer', dreh([[0.034, 0], [0.03, 0.012], [0.014, 0.018], [0.014, 0.05], [0.01, 0.05]], 18, 0, 0.3, 0.006));
  for (const s of [-1, 1]) { b.add('head', 'pink', 'vinyl', xf(ring(0.034, 0.0055, 0, 0, 0, 0, 0, 0, 1.12, 0.9, 1, 24, 7), s * 0.042, 0.166, -0.103, 0.06, -s * 0.22, 0)); b.add('head', 'glas', 'lack', xf(schale(0.09, 0, PI * 2, 0, 0.4, 22, 3), s * 0.042 - s * 0.018, 0.166 - 0.005, -0.103 + 0.082, -PI / 2 + 0.06, 0, -s * 0.22 * 0, 1.08, 1, 0.88)); b.add('head', 'pink', 'vinyl', rohr([[s * 0.078, 0.172, -0.094], [s * 0.088, 0.172, -0.05], [s * 0.084, 0.168, 0.015]], 0.0038, 8, 6));
    const bart = flaeche(10, 8, (u, v) => { const a = u * PI * 2, r = 0.0105 * Math.sqrt(Math.max(0, 1 - v)) + 0.0008; return [s * (0.003 + v * 0.05), 0.1165 + 0.012 * v * v * 2 - 0.006 * sin(v * PI) + cos(a) * r, -0.1105 + v * v * 0.03 + sin(a) * r * 0.8]; }); b.add('head', 'haar', 'haar', bart, fell(bart, { n: 160, lang: 0.012, dick: 0.0009, neig: [s * 1.8, 0, 0], streu: 0.2, saat: 4 + s })); }
  b.add('head', 'pink', 'vinyl', rohr([[-0.01, 0.172, -0.109], [0, 0.176, -0.112], [0.01, 0.172, -0.109]], 0.004, 5, 6));
  // Hawaiihemd: aufgedruckte Blüten und Blätter liegen auf dem Stoff, offener Kragen
  const auf = (x, y, h = 0) => { const v = h ? 1 : -1, d = 0.123 + 0.008 * Math.exp(-((y - 0.28) ** 2) / 0.02) - Math.max(0, y - 0.36) * 0.35; return [x, y, v * (d - x * x * 2.1 + 0.0035)]; }, W = wuerfel(6);
  for (const [x, y, h, r] of [[-0.1, 0.33, 0, 0.03], [0.085, 0.24, 0, 0.034], [-0.06, 0.14, 0, 0.032], [0.1, 0.06, 0, 0.028], [-0.12, 0.03, 0, 0.026], [0.11, 0.36, 0, 0.024], [-0.09, 0.3, 1, 0.034], [0.07, 0.36, 1, 0.03], [0.09, 0.2, 1, 0.034], [-0.04, 0.15, 1, 0.03], [-0.12, 0.06, 1, 0.028], [0.1, 0.05, 1, 0.03]]) { const n = [x * 3, 0, h ? 1 : -1], p = auf(x, y, h), o = W() * 6; for (let k = 0; k < 3; k++) { const a = o + 0.5 + k * 2.1; b.add('torso', 'gruen', 'stoff', setze(blatt(r * 0.55, r * 1.9, 0.02), p, [cos(a), sin(a), 0], n)); } for (let k = 0; k < 5; k++) { const a = o + k * 1.2566; b.add('torso', h === (k > 9 ? 1 : 0) && r > 0.03 ? 'pink' : 'gelb', 'stoff', setze(blatt(r * 0.85, r, 0.06), [p[0], p[1], p[2] + (h ? 0.002 : -0.002)], [cos(a), sin(a), 0], n)); } b.add('torso', 'rot', 'stoff', sph(r * 0.16, p[0], p[1], p[2] + (h ? 0.004 : -0.004), 1, 1, 0.5, 7, 5)); }
  for (const s of [-1, 1]) b.add('torso', 'jacke', 'stoff', doppelt(flaeche(5, 5, (u, v) => { const x = s * (0.02 + u * 0.06 + v * 0.035), y = 0.475 - v * 0.085 - u * 0.02; return [x, y, -0.085 - v * 0.035 + u * 0.02 - 0.012 * sin(u * PI), 0.9 + 0.15 * u]; }, { offen: true, dreh: s > 0 }))); b.add('torso', 'haut', 'haut', flaeche(20, 4, (u, v) => { const a = u * PI * 2; return [sin(a) * misch(0.058, 0.078, v), 0.52 - v * 0.055, 0.01 + cos(a) * misch(0.056, 0.082, v)]; })); for (let i = 0; i < 5; i++) b.add('torso', 'weiss', 'polymer', xf(cyl(0.006, 0.006, 0.003, 12), 0, 0.33 - i * 0.075, auf(0, 0.33 - i * 0.075)[2] - 0.001, PI / 2));
  // Schwimmreifen aus Vinyl mit Schweißnaht, Falten und Ventil
  for (let i = 0; i < 8; i++) b.add('hips', i % 2 ? 'weiss' : 'rot', 'vinyl', flaeche(5, 12, (u, v) => { const a = (i + u) * PI / 4, w = v * PI * 2, k = 1 + 0.03 * Math.abs(sin(a * 14)) * (cos(w) < 0 ? 1 : 0.15), r = 0.075 * k; return [sin(a) * (0.262 + cos(w) * r), 0.02 + sin(w) * r * 1.02, 0.003 + cos(a) * (0.222 + cos(w) * r), cos(w) < -0.5 ? 0.75 : 1]; }, { offen: true, dreh: true })); b.add('hips', 'weiss', 'vinyl', ring(1, 0.008, 0, 0.02, 0.003, PI / 2, 0, 0, 0.336, 0.296, 0.5, 40, 4), cyl(0.009, 0.012, 0.022, 10, 0.17, 0.09, -0.16, -0.4));
  for (const [n, s] of SEITEN) { // weiße Tennissocken in Badelatschen – das gehört so
    b.add('foot' + n, 'socke', 'wolle', K.schuh(0.92, 0.95)); b.add('shin' + n, 'socke', 'wolle', gewichte(K.stoffrohr([[-0.2, 0.045, 0.045, 0, 0], [-0.21, 0.056, 0.058, 0, 0.003], [-0.29, 0.046, 0.05, 0, 0.003], [-0.38, 0.04, 0.045, 0, 0.002], [-0.43, 0.04, 0.058, 0, -0.004], [-0.445, 0.03, 0.046, 0, -0.004]], 18, 13, () => 0.003, 5 + s), (x, y) => { const f = stufe(-0.33, -0.42, y); return ['shin' + n, 1 - f, 'foot' + n, f]; })); for (const y of [-0.225, -0.24]) b.add('shin' + n, y < -0.23 ? 'pink' : 'rot', 'wolle', ring(0.0565, 0.0035, 0, y, 0.003, PI / 2, 0, 0, 1, 1.03, 1.4));
    b.add('foot' + n, 'pink', 'schaum', flaeche(22, 4, (u, v) => { const a = u * PI * 2, z = cos(a), x = sin(a) * (0.05 + 0.008 * -z - 0.008 * Math.exp(-((z - 0.2) ** 2) / 0.06)), r = v === 0 || v === 1 ? 0.03 : 1; return [x * r, -0.055 - v * 0.027, -0.066 + z * 0.152 * r]; }, { dreh: null })); b.add('foot' + n, 'gelb', 'vinyl', flaeche(14, 5, (u, v) => { const a = (u - 0.5) * PI * 1.02, z = -0.06 - v * 0.075; return [sin(a) * (0.0535 - v * 0.001), -0.062 + cos(a) * (0.062 - v * 0.026), z - cos(a) * 0.012, 1]; }, { offen: true, dreh: null })); b.add('foot' + n, 'weiss', 'vinyl', ...[0, 1, 2, 3, 4].map((k) => sph(0.0085, sin(k * 1.257) * 0.011, -0.006, -0.105 + cos(k * 1.257) * 0.011, 1, 0.5, 1, 7, 5)));
  }
}

export const SKINS = [
  {
    id: 'raviolo-rotolante', name: 'Raviolo Rotolante', rarity: 'rare',
    desc: 'Rollt aus dem Topf direkt in den Sturm – al dente und unaufhaltsam.',
    look: { jacket: 0x8f2f20, pants: 0xb9ab8a, skin: 0xf2d27a, hair: 0xf2d27a, scarf: 0xcfc3a2, cap: 0xd23a22, leather: 0x6e3a24, leatherDark: 0x4a2a1c, headStyle: 3 },
    farben: { teig: 0xdcb06c, kruste: 0xb48545, sosse: 0x9c2012, zunge: 0xb8544a, basilikum: 0x3f6b2c, parmesan: 0xe6d9ac, stahl: 0xc4c8cc, holz: 0x9a7448, traeger: 0x5a3a28 }, bau: raviolo,
  },
  {
    id: 'lampadino-lunatico', name: 'Lampadino Lunatico', rarity: 'epic',
    desc: 'Hat immer eine Idee – leider meistens eine schlechte.',
    look: { jacket: 0xc49a22, pants: 0x26272b, skin: 0xfff2b0, hair: 0xfff2b0, scarf: 0x26262a, cap: 0x1c1c22, leather: 0x34343a, leatherDark: 0x1a1a1e, headStyle: 3 },
    farben: { faden: 0xffa83c, draht: 0xb9b4a8, milch: 0xd8d6cc, sockel: 0xb89a5a, schwarzgummi: 0x1c1c1e, streif: 0xc4c6c2, kabel: 0x202022, traeger: 0x2c2c2e }, bau: lampe,
  },
  {
    id: 'tostapane-turbo', name: 'Tostapane Turbo', rarity: 'epic',
    desc: 'Von null auf knusprig in drei Sekunden.',
    look: { jacket: 0xa8421f, pants: 0x2b3240, skin: 0xe8b98f, hair: 0x3b2a1e, scarf: 0xd4cab4, leather: 0x2e2e32, leatherDark: 0x1e1e22, headStyle: 3 },
    farben: { chrom: 0xc9cdd2, dunkel: 0x1c1c1f, kruste: 0x7d4a22, krume: 0xc89654, butter: 0xe2c868, rot: 0xa8261a, glut: 0xff5a14, flamme: 0xff7a24, flamme2: 0x9fc4ff, weiss: 0xd2ccbe }, bau: toaster,
  },
  {
    id: 'ombrellone-olivio', name: 'Ombrellone Olivio', rarity: 'uncommon',
    desc: 'Hat seinen eigenen Schatten immer dabei.',
    look: { jacket: 0x2b8592, pants: 0xc4b083, skin: 0xd99a6a, hair: 0x2a1c14, scarf: 0xff6aa0, leather: 0x8a5a36, leatherDark: 0x4e3220, headStyle: 3 },
    farben: { rot: 0xb83a34, weiss: 0xdcd6c6, stange: 0xbfc0bc, olive: 0x66752c, piment: 0xb02c22, pink: 0xc8527e, glas: 0x141618, gelb: 0xd9ab3c, gruen: 0x2f6b4c, socke: 0xd6d2c6 }, bau: schirm,
  },
];
export const [vorschauRaviolo, vorschauLampadino, vorschauTostapane, vorschauOmbrellone] = SKINS.map(ansicht);
