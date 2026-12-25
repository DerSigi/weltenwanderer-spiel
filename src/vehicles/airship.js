// Absprung-Luftschiff (Militärtransporter) und Standard-Gleitschirm.
// Flugrichtung -Z, +Y oben, Kabinenboden bei y = 0. Hinten offene Rampe, auf beiden Seiten eine offene Schiebetür.
// userData.augen = Augenhöhe der Passagiere über dem Kabinenboden, ihre Stehplätze stehen in game/kabine.js.
import { bausatz, lage, rundEck, FARBEN as F } from '../items/bausatz.js';
import { fluegel, leinen, tragegurte } from './schirm.js';
import { kabinenlicht } from '../game/kabine.js';

export function buildAirship(ctx) {
  const { THREE: T, toon, mesh } = ctx, g = new T.Group(), k = bausatz(ctx), G = 0x1c1e1f, W = 0x5a5c50, WD = 0x3f4138;
  // ---------------- Traghülle ----------------
  const BC = 12.2, HL = 20, R = 6.4, NG = 24;
  const prof = (s) => { const u = s / HL; return R * (u >= 0 ? Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), 0.5) : Math.pow(Math.max(0, 1 - Math.pow(-u, 1.7)), 0.62)); };
  const haut = (s, phi, off = 0) => { const r = prof(s) + off; return [r * Math.sin(phi), BC + r * Math.cos(phi), -s]; };
  const bausch = (phi) => Math.abs(Math.sin(phi * NG / 2)); // Stoffbahnen wölben sich zwischen den Nähten
  const rausch = (a, b) => Math.sin(a * 1.7 + b * 3.1) * Math.sin(a * 0.6 - b * 1.3 + 2) * 0.5 + 0.25 * Math.sin(a * 5.1 + b * 7.7);
  const sOrt = (u) => HL * -Math.cos(u * Math.PI);
  k.flaeche('huelle', 0x7d8483, (u, v) => { const s = sOrt(u), p = v * Math.PI * 2; return haut(s, p, prof(s) > 0.3 ? 0.07 * bausch(p) - 0.03 : 0); }, 44, NG * 4, { um: true, ton: (u, v) => { const p = v * Math.PI * 2, s = sOrt(u), unten = Math.max(0, -Math.cos(p)); return (0.74 + 0.26 * Math.pow(bausch(p), 0.35)) * (1 - 0.2 * unten) * (1 + 0.07 * rausch(s, p * 3)) * (Math.abs(s % 4) < 0.35 ? 0.95 : 1); } });
  // dunkler Kennstreifen, Quernähte, Lastgurte, Schriftzug
  for (const s of [-13.5, -9, -4.5, 0, 4.5, 9, 13.5]) k.put('stoff', 0x59605f, new T.TorusGeometry(prof(s) + 0.045, 0.035, 4, 72), 0, BC, -s);
  for (const e of [-1, 1]) {
    k.flaeche('stoff', 0x3c4242, (u, v) => haut(-15 + 30 * u, e * Math.PI * (0.735 + 0.03 * v), 0.06), 30, 2, { um: e > 0 }); k.druckFlaeche('luft', (u, v) => haut(e * (12.4 * u - 6.2), e * Math.PI * (0.60 - 0.135 * v), 0.085), 24, 8, 0x2b3033);
    k.druckFlaeche('warn', (u, v) => haut(e * (0.8 * u - 0.4) + 16, e * Math.PI * (0.5 - 0.02 * v), 0.09), 6, 2);
  }
  // Bugspinne mit Ankerkonus, Ventile, Wartungsleiter
  for (let i = 0; i < 12; i++) { const p = i * Math.PI / 6, q = []; for (let j = 0; j <= 6; j++) q.push(haut(HL - 0.12 - j * 0.62, p, 0.07)); k.rohr('stahl', 0x6c7171, q, 0.055, 5, 12); }
  k.dreh('stahl', 0x5b6060, [[0, 0], [0.95, 0.02], [1.0, 0.1], [0.55, 0.42], [0.26, 0.6], [0.2, 1.0], [0, 1.02]], 0, BC, -HL + 0.42, 24, -Math.PI / 2);
  for (const s of [-7, 7]) for (const e of [-1, 1]) { const [x, y, z] = haut(s, e * 1.95, 0.05); k.cyl('blech', 0x4b5151, 0.42, 0.38, 0.14, x, y, z, 24, 0, 0, -e * 1.95); k.cyl('poly', G, 0.27, 0.27, 0.05, x + e * 0.07, y - 0.03, z, 20, 0, 0, -e * 1.95); }
  // Leitwerk mit Rudern
  { const sh = new T.Shape([[12, 4.4], [18.6, 1.2], [19.6, 1.0], [19.6, 6.6], [16.6, 6.5]].map(p => new T.Vector2(...p))), ru = new T.Shape([[19.72, 1.4], [21.5, 1.7], [21.6, 6.0], [21.1, 6.6], [19.72, 6.6]].map(p => new T.Vector2(...p)));
    for (let f = 0; f < 4; f++) { const w = lage(0, BC, 0, 0, 0, f * Math.PI / 2 + Math.PI / 4), d = lage(0, 0, 0, 0, -Math.PI / 2); k.frame(w.clone().multiply(d)); k.platte('huelle', 0x6f7675, sh, 0.34, 0, 0, 0, 0, 0, 0, 0.13); k.platte('huelle', f % 2 ? 0x6f7675 : 0x7a3a2a, ru, 0.26, 0, 0, 0, 0, 0, 0, 0.11);
      k.frame(w); for (const y of [2.6, 4.2, 5.8]) k.box('stahl', 0x4d5252, 0.44, 0.16, 0.34, 0, y, 19.66, 0, 0, 0, 0.04); k.stab('stahl', 0x5b6060, [0, 5.6, 16.2], [3.0, 3.2, 15.4], 0.035, 5); k.stab('stahl', 0x5b6060, [0, 5.6, 16.2], [-3.0, 3.2, 15.4], 0.035, 5); } k.frame(null); }

  // ---------------- Kabine ----------------
  const B = 2.3, H = 2.2, Z0 = -6.4, Z1 = 6.6, TA = 0.5, TE = 5.1, TH = 2.05; // Halbbreite, Wandhöhe, Bug/Heck, Tür von/bis, Türhöhe
  const loch = (s, x0, x1, y0, y1, r) => { const p = rundEck(x1 - x0, y1 - y0, r).getPoints(4).map(q => new T.Vector2(q.x + (x0 + x1) / 2, q.y + (y0 + y1) / 2)); s.holes.push(new T.Path(p.reverse())); };
  const fenster = [-4.3, -3.1, -1.9, -0.7];
  const wandForm = () => { const s = new T.Shape(); s.moveTo(-Z1, -0.55); s.lineTo(-Z0, -0.55); s.lineTo(-Z0, H); s.lineTo(-Z1, H); s.closePath(); loch(s, -TE, -TA, 0.0, TH, 0.14); for (const z of fenster) loch(s, -z - 0.24, -z + 0.24, 1.12, 1.72, 0.14); return s; };
  for (const e of [-1, 1]) {
    k.platte('blech', W, wandForm(), 0.05, e * (B + 0.045), 0, 0, 0, Math.PI / 2, 0, 0.004); k.platte('blech', 0x55553f, wandForm(), 0.03, e * (B - 0.02), 0, 0, 0, Math.PI / 2, 0, 0.003);
    // Türrahmen, Laufschienen, zurückgeschobene Tür, Schwelle mit Warnband, Haltegriffe
    for (const z of [TA, TE]) k.box('stahl', 0x6a706e, 0.15, TH + 0.05, 0.05, e * (B + 0.01), TH / 2, z, 0, 0, 0, 0.012); k.box('stahl', 0x6a706e, 0.15, 0.05, TE - TA, e * (B + 0.01), TH + 0.01, (TA + TE) / 2, 0, 0, 0, 0.012); k.box('stahl', 0x55595a, 0.17, 0.04, TE - TA, e * (B + 0.02), -0.012, (TA + TE) / 2, 0, 0, 0, 0.01);
    for (const y of [TH + 0.12, 0.02]) k.box('stahl', 0x3f4445, 0.07, 0.05, 9, e * (B + 0.1), y, 0.7, 0, 0, 0, 0.012);
    const T0 = -3.95, tf = new T.Shape(); tf.moveTo(-0.4, 0.06); tf.lineTo(3.95, 0.06); tf.lineTo(3.95, TH + 0.08); tf.lineTo(-0.4, TH + 0.08); tf.closePath(); for (const z of [0.7, 1.9, 3.1]) loch(tf, z - 0.27, z + 0.27, 1.1, 1.74, 0.14); k.platte('blech', 0x62645a, tf, 0.045, e * (B + 0.13), 0, 0, 0, Math.PI / 2, 0, 0.008);
    for (const y of [0.35, 0.75]) k.box('blech', 0x62645a, 0.03, 0.07, 4.1, e * (B + 0.155), y, -1.75, 0, 0, 0, 0.012); k.box('stahl', 0x2e3233, 0.05, 0.05, 0.3, e * (B + 0.17), 1.0, 0.1, 0, 0, 0, 0.012);
    for (let i = 0; i < 4; i++) k.druck('warn', (TE - TA) / 4 - 0.02, e * (B - 0.16), 0.0135, TA + (i + 0.5) * (TE - TA) / 4, -Math.PI / 2, 0, Math.PI / 2);
    for (const z of [TA - 0.09, TE + 0.09]) { k.rohr('stahl', 0xb08a1e, [[e * (B - 0.04), 0.95, z], [e * (B - 0.1), 0.98, z], [e * (B - 0.1), 1.2, z], [e * (B - 0.1), 1.5, z], [e * (B - 0.04), 1.53, z]], 0.014, 8); }
    k.druck('notaus', 0.5, e * (B - 0.036), TH + 0.085, 2.8, 0, -e * Math.PI / 2, 0, 0xc8b13a);
    // Bullaugen
    for (const z of fenster) { k.frame(lage(e * (B - 0.036), 1.42, z, 0, -e * Math.PI / 2)); const r = rundEck(0.6, 0.72, 0.17); r.holes.push(new T.Path(rundEck(0.46, 0.58, 0.12).getPoints(4).reverse())); k.platte('poly', 0x2b2f2f, r, 0.03, 0, 0, 0.005, 0, 0, 0, 0.006); k.frame(null); }
    // Spanten, Dämmmatten, Kabel und Rohre
    for (let i = 0; i < 6; i++) { const z = -5.0 + i * 1.08; k.box('blech', 0x5b615c, 0.07, H, 0.07, e * (B - 0.065), H / 2, z, 0, 0, 0, 0.01); for (let j = 0; j < 9; j++) k.box('stahl', 0x3e4240, 0.006, 0.018, 0.018, e * (B - 0.101), 0.2 + j * 0.23, z, 0, 0, 0, 0); if (i < 5) k.kissen('stoff', 0x5b5a45, 0.05, 0.36, 0.96, e * (B - 0.05), 1.96, z + 0.54, { e: 0.25, falten: 0.006, saat: i, n: 18 }); }
    for (const [y, r, c] of [[2.02, 0.018, 0x2a2d2d], [2.07, 0.014, 0x9a5a1c], [2.115, 0.012, 0x3b4a55]]) k.stab('poly', c, [e * (B - 0.12), y + 0.05, Z0 + 1.3], [e * (B - 0.12), y + 0.05, TA - 0.1], r, 7);
    // Klappsitze aus Gurtband
    const zs = e > 0 ? [-4.7, 0.2] : [-1.9, 0.2], n = Math.round((zs[1] - zs[0]) / 0.54); k.stab('stahl', 0x8a8f8d, [e * (B - 0.62), 0.45, zs[0]], [e * (B - 0.62), 0.45, zs[1]], 0.018, 8); k.stab('stahl', 0x8a8f8d, [e * (B - 0.16), 0.47, zs[0]], [e * (B - 0.16), 0.47, zs[1]], 0.018, 8); k.stab('stahl', 0x8a8f8d, [e * (B - 0.14), 1.12, zs[0]], [e * (B - 0.14), 1.12, zs[1]], 0.015, 8);
    for (let i = 0; i <= n; i += 2) { const z = zs[0] + (zs[1] - zs[0]) * i / n; k.stab('stahl', 0x8a8f8d, [e * (B - 0.6), 0.45, z], [e * (B - 0.5), 0.02, z], 0.013, 7); }
    for (let i = 0; i < n; i++) { const z = zs[0] + (i + 0.5) * (zs[1] - zs[0]) / n; k.riemen('stoff', 0x6e2a1e, [[e * (B - 0.64), 0.455, z], [e * (B - 0.6), 0.475, z], [e * (B - 0.4), 0.435, z], [e * (B - 0.18), 0.485, z]], 0.47, 0.01, [0, 0, 1]); for (const q of [-0.15, 0, 0.15]) k.riemen('stoff', 0x7a3022, [[e * (B - 0.165), 0.49, z + q], [e * (B - 0.2), 0.8, z + q], [e * (B - 0.15), 1.12, z + q]], 0.055, 0.005, [0, 0, 1], false); for (const y of [0.66, 0.84, 1.0]) k.box('stoff', 0x7a3022, 0.006, 0.05, 0.44, e * (B - 0.19), y, z, 0, 0, 0, 0.001);
      k.riemen('stoff', 0x2a2c2a, [[e * (B - 0.2), 0.5, z - 0.2], [e * (B - 0.34), 0.475, z - 0.1], [e * (B - 0.45), 0.47, z + 0.06]], 0.045, 0.004, [0.4, 0, 0.9]); k.box('stahl', 0xa2a6a4, 0.05, 0.012, 0.04, e * (B - 0.46), 0.478, z + 0.08, 0, 0.5, 0, 0.003); }
  }
  // Dach: außen gewölbt mit Rippen, innen Spanten, Lichtleisten, Aufziehleinen-Kabel
  const dach = (b, y0, h) => (u, v) => { const a = v * Math.PI; return [b * Math.cos(a), y0 + h * Math.sqrt(Math.max(0, Math.sin(a))), Z0 + (Z1 - Z0) * u]; };
  const bogenForm = (b, h, yu) => { const s = new T.Shape(); s.moveTo(-b, yu); s.lineTo(b, yu); for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; s.lineTo(b * Math.cos(a), H - 0.03 + h * Math.sqrt(Math.max(0, Math.sin(a)))); } s.closePath(); return s; };
  k.flaeche('blech', W, dach(B + 0.07, H - 0.03, 0.55), 12, 20); k.flaeche('blech', 0x4a4b40, dach(B - 0.005, H - 0.03, 0.48), 12, 20, { um: true });
  for (let i = 0; i < 12; i++) { const z = -5.0 + i * 1.02, p = []; for (let j = 0; j <= 12; j++) { const a = Math.PI * (0.03 + 0.94 * j / 12); p.push([(B - 0.05) * Math.cos(a), H - 0.06 + 0.46 * Math.sqrt(Math.sin(a)), z]); } k.riemen('blech', 0x5b615c, p, 0.07, 0.05, [0, 0, 1]); }
  for (const x of [-0.75, 0.75]) { k.box('poly', 0x2b2f2f, 0.13, 0.05, 10.6, x, H + 0.355, 0.6, 0, 0, 0, 0.012); for (let i = 0; i < 6; i++) k.box('glut', 0xffd9a8, 0.07, 0.012, 0.62, x, H + 0.326, -4.0 + i * 1.86, 0, 0, 0, 0.003); }
  for (const x of [-1.15, 1.15]) { k.stab('stahl', 0xa9adab, [x, H + 0.2, -4.9], [x, H + 0.2, 6.2], 0.008, 6); for (const z of [-4.9, -1.2, 2.5, 6.2]) k.box('stahl', 0x4b5050, 0.03, 0.16, 0.05, x, H + 0.27, z, 0, 0, 0, 0.006); }
  for (let i = 0; i < 5; i++) { const z = 3.6 - i * 0.16, x = 1.15; k.torus('stahl', 0xb9bcba, 0.02, 0.005, x, H + 0.19, z, 0, 0, 0, Math.PI * 2, 10); k.riemen('stoff', 0xa8871c, [[x, H + 0.165, z], [x + 0.03, H + 0.02, z + 0.02], [x + 0.13 + i * 0.02, H - 0.1, z - 0.02], [x + 0.4, H + 0.02, z - 0.04], [x + 0.62, H - 0.05, z]], 0.024, 0.003, [0, 0, 1]); }
  // Boden: Riffelblech, Rollenbahnen, Zurrösen
  k.box('blech', 0x3a3a34, B * 2, 0.06, Z1 - Z0, 0, -0.03, (Z0 + Z1) / 2, 0, 0, 0, 0.01); for (const x of [-1.05, -0.35, 0.35, 1.05]) { k.box('stahl', 0x6d7271, 0.1, 0.012, 11.2, x, 0.006, 0.9, 0, 0, 0, 0.003); for (let i = 0; i < 17; i++) { k.box('stahl', 0x3d4242, 0.045, 0.012, 0.045, x, 0.012, -4.4 + i * 0.68, 0, 0, 0, 0.004); if (Math.abs(x) > 1) k.torus('stahl', 0xa3a7a5, 0.019, 0.004, x + 0.012, 0.02, -4.4 + i * 0.68, Math.PI / 2 - 0.3, 0, 0, Math.PI * 2, 8); } }
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) k.box('poly', 0x26292a, 0.5, 0.006, 0.03, (j - 1) * 0.7, 0.003, -4.7 + i * 0.435, 0, 0, 0, 0.0015);
  k.box('blech', WD, B * 2 - 0.1, 0.6, Z1 - Z0 - 0.4, 0, -0.36, 0.1, 0, 0, 0, 0.14);
  // Schott zum Cockpit mit offener Tür, Warnleuchten, Feuerlöscher, Sanitätstasche
  { const s = bogenForm(B, 0.49, 0); loch(s, -0.46, 0.46, 0.06, 1.98, 0.12); k.platte('blech', 0x545443, s, 0.06, 0, 0, -5.1, 0, 0, 0, 0.004); const r = rundEck(1.04, 2.04, 0.17); r.holes.push(new T.Path(rundEck(0.9, 1.9, 0.12).getPoints(4).reverse())); k.platte('stahl', 0x6a706e, r, 0.1, 0, 1.02, -5.08, 0, 0, 0, 0.01);
    k.box('blech', 0x55553f, 0.9, 1.88, 0.05, 1.0, 1.03, -5.0, 0, 0, 0, 0.015); k.box('poly', 0x1c1f20, 0.5, 0.2, 0.08, -0.95, 1.72, -5.03, 0, 0, 0, 0.02); k.druck('kreuz', 0.16, 1.0, 1.55, -4.973);
    k.dreh('blech', 0x9c2018, [[0, 0], [0.07, 0.005], [0.075, 0.03], [0.075, 0.36], [0.03, 0.43], [0.025, 0.47], [0, 0.47]], -1.55, 0.75, -4.98, 18); k.box('poly', G, 0.06, 0.05, 0.12, -1.55, 1.24, -4.97, 0, 0, 0, 0.01); }
  // Absprungampeln an beiden Türen und am Schott: rot bis zum Abflug, danach grün
  const ampel = [new T.Group(), new T.Group()];
  ampel.forEach((g2, frei) => {
    const q = bausatz(ctx), rot = frei ? ['poly', 0x4a1712] : ['glut', 0xd8331f], gruen = frei ? ['glut', 0x35d060] : ['poly', 0x1b4426];
    q.box(...rot, 0.14, 0.1, 0.03, -1.07, 1.72, -4.985, 0, 0, 0, 0.01); q.box(...gruen, 0.14, 0.1, 0.03, -0.85, 1.72, -4.985, 0, 0, 0, 0.01);
    for (const e of [-1, 1]) { q.cyl(...rot, 0.045, 0.045, 0.03, e * (B - 0.105), 1.85, TA - 0.28, 18, 0, 0, Math.PI / 2); q.cyl(...gruen, 0.045, 0.045, 0.03, e * (B - 0.105), 1.71, TA - 0.28, 18, 0, 0, Math.PI / 2); }
    q.into(g2); g2.visible = !frei; g.add(g2);
  });
  for (const e of [-1, 1]) k.box('poly', G, 0.06, 0.3, 0.16, e * (B - 0.07), 1.78, TA - 0.28, 0, 0, 0, 0.015);
  // Ladung links vorn: Kisten auf Palette unter Netz
  k.box('holz', 0x7b6243, 1.1, 0.11, 2.4, -1.55, 0.07, -3.5, 0, 0, 0, 0.01); for (const [x, y, z, w, h, d, c, n] of [[-1.55, 0.13, -4.15, 1.0, 0.6, 0.95, 0x55513a, 'truhe'], [-1.55, 0.13, -3.0, 1.0, 0.52, 1.1, 0x4d4a33, 'kiste'], [-1.5, 0.74, -4.15, 0.86, 0.42, 0.8, 0x6a5f43, 'nr'], [-1.62, 0.66, -3.05, 0.72, 0.36, 0.7, 0x55513a, 'kiste']]) { k.box('blech', c, w, h, d, x, y + h / 2, z, 0, 0, 0, 0.02); for (const q of [-1, 1]) k.box('stahl', 0x6a6e69, 0.012, h + 0.01, 0.05, x + w / 2 + 0.002, y + h / 2, z + q * d * 0.3, 0, 0, 0, 0.003); k.druck(n, Math.min(0.55, d * 0.6), x + w / 2 + 0.0035, y + h * 0.5, z, 0, Math.PI / 2, 0, 0xc9bf8a); k.druck(n, 0.5, x, y + h * 0.5, z + d / 2 + 0.0035, 0, 0, 0, 0xc9bf8a); }
  for (let i = 0; i < 9; i++) { const z = -4.6 + i * 0.27; k.riemen('stoff', 0x8a7a3a, [[-1.02, 0.12, z], [-0.99, 0.65, z], [-1.06, z < -3.65 ? 1.17 : 1.04, z], [-1.6, z < -3.65 ? 1.2 : 1.05, z], [-2.05, z < -3.65 ? 1.17 : 1.04, z]], 0.028, 0.004, [0, 0, 1], false); } for (const y of [0.35, 0.62, 0.9]) k.riemen('stoff', 0x8a7a3a, [[-0.985, y, -4.66], [-0.98, y, -3.6], [-0.985, y, -2.44]], 0.028, 0.004, [0, 1, 0]);
  k.riemen('stoff', 0x8e5a1c, [[-1.0, 0.15, -2.4], [-0.97, 0.6, -2.4], [-1.2, 1.07, -2.75]], 0.05, 0.006, [0, 0, 1]);

  // ---------------- Cockpit ----------------
  const bug = (u, v) => { // u 0 Schott … 1 Nase, v rundum (0 unten, 0.5 oben)
    const q = Math.sqrt(1 - Math.pow(u, 2.2) * 0.985), a = v * Math.PI * 2, e = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.55), y = -e(Math.cos(a)); return [(B + 0.07) * q * e(Math.sin(a)) * (y > 0 ? 1 - 0.12 * y : 1), (y > 0 ? 0.75 + y * (1.97 * q) : 0.75 + y * 1.35 * Math.pow(q, 0.7)) - 0.12 * u * u, Z0 - 3.1 * u]; };
  const scheibe = (u, v) => u > 0.02 && ((v > 0.285 && v < 0.43) || (v > 0.57 && v < 0.715)) && u < 0.94, NU = 20, NV = 56;
  { const teil = (will, st, c, off) => { const P = [], I = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = bug(i / NU, j / NV); P.push(p[0] * (1 - off), 0.75 + (p[1] - 0.75) * (1 - off), p[2] + off * 2); if (i && j && scheibe((i - 0.5) / NU, (j - 0.5) / NV) === will) { const a = (i - 1) * (NV + 1) + j - 1, b = a + NV + 1; if (off) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    k.put('blech', W, teil(false, 0, 0, 0)); k.put('blech', 0x3c413f, teil(false, 0, 0, 0.03)); const gl = mesh(teil(true, 0, 0, 0.008), toon(0x1a2428, { surf: false, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })); gl.castShadow = false; g.add(gl);
    for (const v of [0.285, 0.36, 0.43, 0.57, 0.64, 0.715]) { const p = []; for (let i = 0; i <= 12; i++) p.push(bug(0.02 + 0.94 * i / 12 * (v === 0.36 || v === 0.64 ? 0.96 : 1), v)); k.rohr('blech', 0x454b4a, p, 0.028, 5, 20); } for (const u of [0.3, 0.62, 0.85]) for (const [a, b] of [[0.285, 0.43], [0.57, 0.715]]) { const p = []; for (let i = 0; i <= 5; i++) p.push(bug(u, a + (b - a) * i / 5)); k.rohr('blech', 0x454b4a, p, 0.024, 5, 10); }
    k.box('blech', 0x3a3a34, 3.4, 0.05, 2.2, 0, 0.0, -6.6, 0, 0, 0, 0.01); k.box('poly', 0x25292a, 2.7, 0.34, 0.4, 0, 0.92, -8.0, 0.25, 0, 0, 0.05); for (const x of [-0.95, -0.4, 0.4, 0.95]) k.schirm('schirmFlug', 0.46, x, 0.99, -7.785, -0.24); k.schirm('lampen', 0.5, 0, 0.8, -7.74, -0.24); k.box('poly', 0x25292a, 0.4, 0.6, 1.1, 0, 0.3, -7.3, 0, 0, 0, 0.04); k.schirm('lampen', 0.32, 0, 0.606, -7.3, -Math.PI / 2);
    for (const e of [-1, 1]) { k.kissen('stoff', 0x33372f, 0.5, 0.14, 0.5, e * 0.68, 0.5, -7.0, { e: 0.3, saat: 3 }); k.kissen('stoff', 0x33372f, 0.48, 0.78, 0.13, e * 0.68, 0.9, -6.72, { e: 0.3, saat: 5, rx: -0.12 }); k.kissen('stoff', 0x33372f, 0.28, 0.2, 0.1, e * 0.68, 1.4, -6.66, { e: 0.35 }); k.cyl('stahl', 0x55595a, 0.06, 0.09, 0.42, e * 0.68, 0.22, -7.0, 12); k.stab('poly', G, [e * 0.68, 0.1, -7.55], [e * 0.68, 0.72, -7.45], 0.02, 7); } }
  // Wärmebildkugel, Antennen, Landekufen, Positionslichter
  k.cyl('blech', 0x3a3f3f, 0.2, 0.24, 0.16, 0, -0.62, -7.0, 20); k.kugel('poly', 0x2a2e2f, 0.24, 1, 1, 1, 0, -0.82, -7.0, 20); k.cyl('glas', 0x0a0c12, 0.09, 0.09, 0.03, 0.02, -0.84, -7.235, 18, Math.PI / 2); for (const [x, z] of [[0.8, -4], [-0.8, 1]]) k.box('poly', G, 0.02, 0.34, 0.2, x, -0.8, z, 0.3, 0, 0, 0.006);
  for (const e of [-1, 1]) { k.rohr('stahl', 0x4a4f4f, [[e * 1.7, -1.25, -5.4], [e * 1.7, -1.42, -4.9], [e * 1.7, -1.45, 0], [e * 1.7, -1.45, 5.2]], 0.075, 10, 24); for (const z of [-3.6, 3.6]) { k.stab('stahl', 0x5b6060, [e * 1.7, -1.42, z], [e * 1.55, -0.6, z], 0.06, 10); k.stab('stahl', 0x5b6060, [e * 1.7, -1.42, z], [e * 1.55, -0.6, z + 0.7], 0.035, 8); } k.kugel('glut', e > 0 ? 0x2fd06a : 0xe03524, 0.06, 1, 1, 1.4, e * (B + 0.12), 2.3, -5.9, 10); }

  // ---------------- Heckrampe (offen) ----------------
  { const RL = 3.6, tilt = 0.22, rw = 3.5; k.frame(lage(0, -0.03, Z1, tilt)); k.box('blech', 0x3a3a34, rw, 0.1, RL, 0, -0.03, RL / 2, 0, 0, 0, 0.015); for (const x of [-1.05, -0.35, 0.35, 1.05]) k.box('stahl', 0x6d7271, 0.1, 0.012, RL - 0.3, x, 0.026, RL / 2, 0, 0, 0, 0.003); for (let i = 0; i < 9; i++) k.box('poly', 0x26292a, rw - 0.3, 0.008, 0.04, 0, 0.023, 0.2 + i * 0.38, 0, 0, 0, 0.002);
    for (let i = 0; i < 4; i++) k.druck('warn', rw / 4 - 0.02, (i - 1.5) * rw / 4, 0.0225, RL - 0.09, -Math.PI / 2); for (const e of [-1, 1]) { k.box('blech', 0x565c5b, 0.09, 0.2, RL, e * rw / 2, 0.01, RL / 2, 0, 0, 0, 0.02); for (let i = 0; i < 6; i++) k.box('glut', 0xffc070, 0.02, 0.012, 0.06, e * (rw / 2 - 0.055), 0.07, 0.4 + i * 0.58, 0, 0, 0, 0); } k.frame(null);
    for (const e of [-1, 1]) { const a = [e * 1.86, 1.75, Z1 - 0.1], b = [e * 1.79, -0.4, Z1 + 1.9], m = a.map((v, i) => v + (b[i] - v) * 0.5); k.stab('blech', 0x3a3f3f, a, m, 0.055, 12); k.stab('stahl', 0xc2c5c4, m, b, 0.03, 10); k.box('blech', W, 0.46, H + 0.6, 0.16, e * (B - 0.17), H / 2 - 0.3, Z1, 0, 0, 0, 0.03); k.box('glut', 0xffd9a8, 0.05, 0.3, 0.03, e * (B - 0.28), 1.2, Z1 - 0.09, 0, 0, 0, 0.005); }
    const s = bogenForm(B + 0.07, 0.55, H - 0.1); k.platte('blech', W, s, 0.12, 0, 0, Z1, 0, 0, 0, 0.01); k.druck('warn', 1.6, 0, H + 0.08, Z1 + 0.062); k.box('blech', 0x50565a, 3.5, 0.08, 1.7, 0, H + 0.36, Z1 + 0.7, -0.16, 0, 0, 0.02); }

  // ---------------- Aufhängung ----------------
  { const f = (u, v) => { const a = u * Math.PI * 2, e = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p), w = 1.0 + 0.55 * v; return [w * e(Math.cos(a), 0.5), 2.6 + v * 3.75, (5.2 + v * 1.8) * e(Math.sin(a), 0.6)]; }; k.flaeche('blech', 0x626867, f, 48, 4, { um: true }); for (const v of [0.1, 0.5]) { const p = []; for (let i = 0; i <= 48; i++) p.push(f(i / 48, v)); k.rohr('blech', 0x4b5150, p, 0.03, 5, 96); } k.druck('nr', 1.6, 1.29, 4.3, -1, 0, Math.PI / 2, 0, 0x24292b); k.druck('nr', 1.6, -1.29, 4.3, -1, 0, -Math.PI / 2, 0, 0x24292b); }
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) { const z = -5.4 + i * 1.85; k.stab('stahl', 0x3b4040, [e * (B - 0.02), H + 0.34, z], haut(-z * 1.7, e * Math.PI * 0.75, 0.05), 0.016, 5); }

  // ---------------- Mantelschrauben ----------------
  const props = [], blink = new T.Group(), EX = 5.9, EY = 3.5, EZ = -3.4;
  for (const e of [-1, 1]) {
    const x = e * EX; k.dreh('blech', 0x5d6362, [[1.5, -0.62], [1.62, -0.5], [1.66, -0.2], [1.6, 0.5], [1.52, 0.68], [1.46, 0.6], [1.47, 0.1], [1.44, -0.4], [1.5, -0.62]], x, EY, EZ, 44, Math.PI / 2); k.put('stahl', 0x8d9290, new T.TorusGeometry(1.52, 0.035, 6, 44), x, EY, EZ - 0.6);
    k.dreh('blech', 0x4b5150, [[0, -0.95], [0.16, -0.9], [0.3, -0.65], [0.34, -0.1], [0.33, 0.12], [0, 0.12]], x, EY, EZ + 0.55, 24, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + 0.3; k.frame(lage(x, EY, EZ + 0.42, 0, 0, a)); k.box('blech', 0x555b5a, 0.05, 1.2, 0.3, 0, 0.88, 0, 0, 0.12, 0, 0.015); } k.frame(null);
    k.frame(lage(e * 3.0, 3.55, EZ + 0.1, 0, 0, e * -0.02)); k.box('blech', 0x5d6362, 3.0, 0.2, 0.85, 0, 0, 0, 0, 0, 0, 0.07); k.frame(null); k.stab('stahl', 0x4b5050, [e * (B - 0.1), 2.45, EZ + 0.1], [e * 4.3, 3.45, EZ + 0.1], 0.05, 8);
    const q = bausatz(ctx), pr = new T.Group(); q.dreh('poly', 0x2a2d2e, [[0, -0.42], [0.1, -0.38], [0.2, -0.22], [0.25, 0], [0.25, 0.12], [0, 0.12]], 0, 0, 0, 20, Math.PI / 2);
    for (let b = 0; b < 5; b++) { q.frame(lage(0, 0, 0, 0, 0, b * Math.PI * 0.4)); q.flaeche('poly', 0x1d2021, (u, v) => { const r = 0.2 + 1.2 * u, w = 1.05 - 0.62 * u, c = (0.15 + 0.1 * Math.sin(u * 2.6)) * (v < 0.5 ? v * 4 - 1 : 3 - v * 4), h = v < 0.5 ? 0.012 : -0.012; return [c * Math.cos(w), r, c * Math.sin(w) + h]; }, 8, 4); q.flaeche('blech', 0xb89a22, (u, v) => { const r = 1.33 + 0.075 * u, w = 0.44, c = 0.175 * (v < 0.5 ? v * 4 - 1 : 3 - v * 4), h = v < 0.5 ? 0.016 : -0.016; return [c * Math.cos(w), r, c * Math.sin(w) + h]; }, 1, 4); }
    q.into(pr); pr.position.set(x, EY, EZ - 0.25); pr.userData.dir = e; g.add(pr); props.push(pr);
    k.kugel('glut', e > 0 ? 0x2fd06a : 0xe03524, 0.05, 1, 1, 1, x + e * 1.66, EY, EZ, 8);
  }
  { const q = bausatz(ctx); for (const p of [haut(-2, 0, 0.12), haut(0, Math.PI, 0.1), [0, BC, 21.75]]) q.kugel('glut', 0xffffff, 0.1, 1, 1, 1, p[0], p[1], p[2], 8); q.into(blink); g.add(blink); }
  k.into(g); kabinenlicht(g, H);
  g.userData = {
    name: 'Luftschiff', footprint: 0, augen: 1.66,
    jumpPoint: new T.Vector3(0, 0, 10.2), // Ende der Rampe
    update: (t, frei = false) => { ampel[0].visible = !frei; ampel[1].visible = frei; for (const p of props) p.rotation.z = p.userData.dir * t * 14; blink.visible = t % 1.3 < 0.09; },
  };
  return g;
}

// =====================================================================================
/** Standard-Gleitschirm: Flächenfallschirm in der Farbe des Spielers. */
export function buildGlider(ctx) {
  const { THREE: T } = ctx, g = new T.Group(), k = bausatz(ctx), c = new T.Color(ctx.color ?? 0xc94a3a), hsl = {}; c.getHSL(hsl);
  const haupt = new T.Color().setHSL(hsl.h, Math.min(hsl.s * 1.1, 0.72), Math.min(Math.max(hsl.l * 0.78, 0.12), 0.34)), dunkel = new T.Color(0x24282a), hell = new T.Color(0x9b988a), NC = 12;
  const f = fluegel(ctx, { zellen: NC, farbe: (i) => i === 5 || i === 6 ? hell : i === 1 || i === 10 ? dunkel : haupt }); f.netze.forEach(m => g.add(m));
  leinen(k, f, NC); tragegurte(ctx, k); k.into(g);
  g.userData = { name: 'Gleitschirm', footprint: 0 };
  return g;
}
