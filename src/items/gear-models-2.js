// Ausrüstung Teil 2 (z. T. aufstellbar): Wurfanker, Rauchtopf, Sprungplatte, Heilquelle, Tarnumhang.
// Glaubwürdige Militärtechnik; die Seltenheitsfarbe (rarityColor) sitzt in kleinen Leuchten und Kennstreifen.
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, +Y oben, Front zeigt nach +Z.
import { bausatz, lage, rundEck, FARBEN as F } from './bausatz.js';

const GRAU = 0xb0b0b0, RX = Math.PI / 2;

// ---------------------------------------------------------------------------
// 1. Wurfanker – Druckluft-Leinenwerfer mit Greifanker
// ---------------------------------------------------------------------------
export function buildWurfanker(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), y = 0.105, G = 0x1c1e1f, C = 0x4d4a37, SEIL = 0x7d7458;
  // Lauf, Druckbehälter, Gehäuse
  k.cyl('stahl', 0x3c3f41, 0.021, 0.021, 0.22, 0, y, 0.03, 22, RX); k.cyl('stahl', 0x56595b, 0.0245, 0.0245, 0.02, 0, y, 0.13, 22, RX); k.cyl('stahl', 0x56595b, 0.0245, 0.0245, 0.012, 0, y, 0.06, 22, RX);
  k.dreh('lack', C, [[0, -0.085], [0.012, -0.083], [0.0215, -0.07], [0.0215, 0.06], [0.014, 0.075], [0.009, 0.078], [0.009, 0.09], [0, 0.09]], 0, y - 0.047, 0.03, 22, RX); k.cyl('stahl', F.messing, 0.0095, 0.0095, 0.016, 0, y - 0.047, -0.065, 14, RX); for (const z of [-0.01, 0.07]) k.box('stahl', 0x3c3f41, 0.05, 0.012, 0.014, 0, y - 0.024, z, 0, 0, 0, 0.003);
  k.box('poly', G, 0.05, 0.06, 0.12, 0, y - 0.004, -0.13, 0, 0, 0, 0.007); k.box('stahl', 0x3b3e40, 0.024, 0.01, 0.17, 0, y + 0.031, -0.06, 0, 0, 0, 0.002); for (let i = 0; i < 12; i++) k.box('stahl', 0x3b3e40, 0.024, 0.004, 0.007, 0, y + 0.0375, -0.138 + i * 0.014, 0, 0, 0, 0.001);
  // Griff, Abzug, Schulterstütze eingeklappt
  k.frame(lage(0, y - 0.03, -0.15, 0.32)); k.box('poly', G, 0.032, 0.085, 0.042, 0, -0.035, 0, 0, 0, 0, 0.01); for (let i = 0; i < 5; i++) k.box('poly', G, 0.0345, 0.004, 0.036, 0, -0.015 - i * 0.011, 0, 0, 0, 0, 0.001); k.frame(null);
  k.riemen('poly', G, [[0, y - 0.034, -0.078], [0, y - 0.066, -0.084], [0, y - 0.068, -0.118], [0, y - 0.062, -0.135]], 0.012, 0.003); k.box('stahl', 0x6f7274, 0.006, 0.022, 0.006, 0, y - 0.045, -0.104, 0.25, 0, 0, 0.002);
  k.box('poly', G, 0.03, 0.05, 0.012, 0, y - 0.004, -0.197, 0, 0, 0, 0.004); k.box('glut', rc, 0.002, 0.005, 0.03, 0.0258, y + 0.012, -0.13, 0, 0, 0, 0); k.box('glut', rc, 0.002, 0.005, 0.03, -0.0258, y + 0.012, -0.13, 0, 0, 0, 0);
  k.cyl('stahl', 0xb8bab8, 0.013, 0.013, 0.008, -0.029, y - 0.012, -0.105, 18, 0, 0, RX); k.cyl('poly', 0xd8d8cf, 0.0105, 0.0105, 0.002, -0.0335, y - 0.012, -0.105, 16, 0, 0, RX); k.box('poly', 0x9b2418, 0.001, 0.009, 0.0014, -0.0348, y - 0.009, -0.105, 0.6, 0, 0, 0);
  // Leinentrommel rechts
  const sx = 0.034, sz = -0.045; k.frame(lage(sx + 0.024, y - 0.008, sz, 0, 0, RX)); for (const s of [-1, 1]) { k.cyl('stahl', 0x45484a, 0.042, 0.042, 0.004, 0, s * 0.023, 0, 26); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.cyl('poly', 0x0e0f10, 0.008, 0.008, 0.0044, Math.cos(a) * 0.024, s * 0.0232, Math.sin(a) * 0.024, 12); } } k.cyl('stoff', SEIL, 0.031, 0.031, 0.04, 0, 0, 0, 20); k.feder('stoff', SEIL, 0.032, 0.039, 10, 0.0022, 0, -0.0195, 0); k.cyl('stahl', 0x7a7d7e, 0.008, 0.008, 0.06, 0, 0, 0, 14); k.cyl('stoff', rc, 0.0085, 0.0085, 0.006, 0, -0.028, 0, 14); k.frame(null);
  k.rohr('stoff', SEIL, [[sx + 0.02, y + 0.025, sz], [0.046, y + 0.028, 0.02], [0.034, y + 0.018, 0.1], [0.016, y + 0.006, 0.17], [0.006, y, 0.19]], 0.0024, 6, 26);
  // Greifanker mit vier Klauen
  k.cyl('stahl', 0x8f9294, 0.0085, 0.0085, 0.09, 0, y, 0.175, 14, RX); k.dreh('stahl', 0x6d7072, [[0.012, 0], [0.0165, 0.006], [0.0165, 0.018], [0.009, 0.03], [0.0015, 0.042], [0, 0.042]], 0, y, 0.205, 16, RX);
  for (let i = 0; i < 4; i++) { k.frame(lage(0, y, 0.215, 0, 0, Math.PI / 4 + i * RX)); k.riemen('stahl', 0x85888a, [[0, 0.012, 0.004], [0, 0.03, 0.006], [0, 0.046, -0.004], [0, 0.056, -0.024], [0, 0.058, -0.042]], 0.0075, 0.005); k.put('stahl', 0xb0b3b4, new T.ConeGeometry(0.0055, 0.018, 5), 0, 0.0582, -0.05, -RX); k.cyl('stahl', 0x4b4e50, 0.0045, 0.0045, 0.014, 0, 0.014, 0.004, 10, 0, 0, RX); } k.frame(null);
  // Klappbeine
  for (const s of [-1, 1]) k.stab('stahl', 0x45484a, [s * 0.012, y - 0.06, 0.075], [s * 0.055, 0.003, 0.09], 0.004, 8);
  k.into(g); g.userData = { name: 'Wurfanker', footprint: 0.2 }; return g;
}

// ---------------------------------------------------------------------------
// 2. Rauchtopf – Nebelkörper mit Zünder, Bügel und Splint
// ---------------------------------------------------------------------------
export function buildRauchtopf(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x5a5d55;
  const topf = (x, z, ry) => {
    k.frame(lage(x, 0, z, 0, ry)); const R = 0.031;
    k.dreh('lack', C, [[0, 0.002], [R - 0.004, 0.002], [R - 0.003, 0], [R, 0.001], [R, 0.005], [R - 0.0015, 0.007], [R - 0.0015, 0.118], [R, 0.12], [R, 0.124], [R - 0.003, 0.126], [R - 0.006, 0.124], [0, 0.124]], 0, 0, 0, 30);
    k.dreh('stoff', rc, [[R - 0.0009, 0.098], [R - 0.0009, 0.109]], 0, 0, 0, 30); k.dreh('lack', 0xc8c8c0, [[R - 0.0009, 0.014], [R - 0.0009, 0.021]], 0, 0, 0, 30); k.druckRund('rauch', R - 0.0008, 0.066, 0, 0.06, 0, 0, 0xe2e2da);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.cyl('poly', 0x141515, 0.0038, 0.0038, 0.002, Math.cos(a) * 0.02, 0.1245, Math.sin(a) * 0.02, 10); }
    // Zünderkopf, Bügel, Splint mit Ring
    k.cyl('stahl', 0x8a8c86, 0.011, 0.0095, 0.012, 0, 0.13, 0, 16); k.box('stahl', 0x9b9d98, 0.016, 0.018, 0.019, 0, 0.143, 0, 0, 0, 0, 0.003);
    k.riemen('stahl', 0x9b9d98, [[0, 0.1535, -0.006], [0, 0.1545, 0.008], [0, 0.148, 0.026], [0, 0.128, 0.035], [0, 0.1, 0.0365], [0, 0.07, 0.036]], 0.013, 0.0016); k.cyl('stahl', 0xb5b7b5, 0.0012, 0.0012, 0.026, 0, 0.146, 0.004, 8, 0, 0, RX); k.torus('stahl', 0xb5b7b5, 0.0125, 0.0011, -0.019, 0.137, 0.006, 0.3, RX - 0.5, 0, Math.PI * 2, 22);
  };
  topf(-0.028, -0.012, 0.35); topf(0.036, 0.014, -0.25); k.frame(null); k.kugel('glut', rc, 0.004, 1, 0.6, 1, 0.036, 0.1535, 0.004, 8);
  k.into(g); g.userData = { name: 'Rauchtopf', footprint: 0.08 }; return g;
}

// ---------------------------------------------------------------------------
// 3. Sprungplatte – pneumatisches Katapult mit Trittfläche
// ---------------------------------------------------------------------------
export function buildSprungplatte(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x4a4d4a, G = 0x1b1c1d, acht = (r) => { const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; };
  // Grundrahmen mit Stellfüßen
  k.platte('lack', 0x3a3d3a, acht(0.45), 0.022, 0, 0.02, 0, -RX, 0, 0, 0.005); for (let i = 0; i < 8; i += 2) { const a = (i + 0.5) * Math.PI / 4; k.cyl('stahl', 0x6c6f70, 0.03, 0.026, 0.01, Math.cos(a) * 0.4, 0.005, Math.sin(a) * 0.4, 16); }
  // Hubzylinder, Schere, Druckbehälter
  for (let i = 0; i < 4; i++) { const a = i * RX + Math.PI / 4, x = Math.cos(a) * 0.31, z = Math.sin(a) * 0.31; k.cyl('lack', 0x2b2d2e, 0.032, 0.032, 0.06, x, 0.058, z, 20); k.cyl('stahl', 0xb4b7b8, 0.018, 0.018, 0.06, x, 0.1, z, 16); k.cyl('stahl', 0x6c6f70, 0.028, 0.028, 0.01, x, 0.12, z, 16); }
  for (const s of [-1, 1]) { k.dreh('lack', 0x6a5f3f, [[0, -0.15], [0.02, -0.147], [0.034, -0.13], [0.034, 0.13], [0.02, 0.147], [0, 0.15]], s * 0.13, 0.068, 0, 20, RX); k.rohr('poly', G, [[s * 0.13, 0.07, 0.15], [s * 0.15, 0.06, 0.2], [s * 0.21, 0.06, 0.22]], 0.006, 7); }
  k.cyl('lack', 0x2b2d2e, 0.06, 0.05, 0.09, 0, 0.075, 0, 24);
  // Trittplatte: Tränenblech in vier Feldern, Rand mit Warnband
  k.platte('lack', C, acht(0.44), 0.02, 0, 0.135, 0, -RX, 0, 0, 0.006); k.platte('poly', G, acht(0.352), 0.008, 0, 0.147, 0, -RX, 0, 0, 0.003);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * 0.05, z = j * 0.05; if (Math.hypot(x, z) < 0.325 && Math.hypot(x, z) > 0.085) k.box('poly', 0x222425, 0.03, 0.0035, 0.007, x, 0.1518, z, 0, (i + j) % 2 ? 0.78 : -0.78, 0, 0.0015); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 0.383, m = lage(0, 0, 0, 0, a); k.frame(m); if (i % 2) k.druck('warn', 0.27, 0, 0.1456, r, -RX); else { k.box('lack', 0x2b2d2e, 0.16, 0.004, 0.034, 0, 0.1455, r, 0, 0, 0, 0.001); k.box('glut', rc, 0.13, 0.004, 0.007, 0, 0.147, r, 0, 0, 0, 0.001); } k.cyl('stahl', 0x75787a, 0.009, 0.009, 0.005, 0.15, 0.147, 0.372, 6); k.cyl('stahl', 0x75787a, 0.009, 0.009, 0.005, -0.15, 0.147, 0.372, 6); } k.frame(null);
  k.dreh('stahl', 0x55585a, [[0.078, 0], [0.074, 0.007], [0.05, 0.009], [0, 0.009]], 0, 0.148, 0, 32); k.torus('glut', rc, 0.058, 0.0035, 0, 0.1568, 0, RX, 0, 0, Math.PI * 2, 36); k.platte('lack', 0xc7a02a, (() => { const s = new T.Shape(); s.moveTo(0, 0.034); s.lineTo(0.03, -0.002); s.lineTo(0.012, -0.002); s.lineTo(0.012, -0.03); s.lineTo(-0.012, -0.03); s.lineTo(-0.012, -0.002); s.lineTo(-0.03, -0.002); return s; })(), 0.002, 0, 0.158, 0, -RX, 0, 0, 0.0005);
  k.druck('platte', 0.2, 0, 0.1525, 0.225, -RX, 0, 0, 0xb9b9ae); k.druck('platte', 0.2, 0, 0.1525, -0.225, -RX, 0, Math.PI, 0xb9b9ae);
  for (const s of [-1, 1]) k.riemen('stahl', 0x6c6f70, [[s * 0.42, 0.03, -0.06], [s * 0.447, 0.036, -0.05], [s * 0.447, 0.036, 0.05], [s * 0.42, 0.03, 0.06]], 0.012, 0.01, [0, 1, 0]);
  k.into(g); g.userData = { name: 'Sprungplatte', footprint: 0.45 }; return g;
}

// ---------------------------------------------------------------------------
// 4. Heilquelle – Feldlazarett-Verneblergerät auf Dreibein
// ---------------------------------------------------------------------------
export function buildHeilquelle(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x5a573f, G = 0x1c1e1e, y = 0.36;
  // Dreibein mit Streben
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 3, c = Math.sin(a), s = Math.cos(a), p = (r, h) => [c * r, h, s * r]; k.stab('stahl', 0x6b6e6c, p(0.045, y - 0.03), p(0.13, 0.16), 0.0105, 10); k.stab('stahl', 0x9b9e9d, p(0.125, 0.17), p(0.2, 0.012), 0.0075, 10); k.cyl('poly', G, 0.0135, 0.0135, 0.026, ...p(0.129, 0.162), 10, 0, a, 0); k.stab('stahl', 0x6b6e6c, p(0.02, 0.13), p(0.115, 0.19), 0.005, 8); k.cyl('poly', G, 0.02, 0.014, 0.014, ...p(0.2, 0.007), 12); }
  k.cyl('stahl', 0x6b6e6c, 0.012, 0.012, 0.22, 0, 0.23, 0, 12); k.cyl('poly', G, 0.055, 0.05, 0.03, 0, y - 0.03, 0, 20);
  // Gerätekopf: Gehäuse, Bedienfeld, zwei Wirkstoffflaschen
  k.box('poly', C, 0.15, 0.17, 0.12, 0, y + 0.08, 0, 0, 0, 0, 0.016); for (const s of [-1, 1]) k.box('poly', G, 0.158, 0.014, 0.128, 0, y + 0.08 + s * 0.079, 0, 0, 0, 0, 0.006); k.druck('kreuz', 0.058, -0.036, y + 0.105, 0.0606); k.druck('kreuz', 0.07, 0, y + 0.085, -0.0606, 0, Math.PI);
  k.box('poly', 0x111212, 0.056, 0.05, 0.004, 0.036, y + 0.107, 0.06, 0, 0, 0, 0.0015); for (let i = 0; i < 4; i++) k.box('glut', i < 3 ? rc : 0x2a2f2c, 0.03 - i * 0.004, 0.005, 0.002, 0.034 - i * 0.002, y + 0.123 - i * 0.0105, 0.0625, 0, 0, 0, 0); k.cyl('poly', 0x8f2a1c, 0.0085, 0.0085, 0.008, 0.05, y + 0.052, 0.063, 16, RX); k.cyl('stahl', 0x9b9e9d, 0.007, 0.007, 0.007, 0.024, y + 0.052, 0.063, 14, RX); k.druck('warn', 0.05, -0.036, y + 0.052, 0.0606);
  for (const s of [-1, 1]) { k.dreh('glas', 0x2f7a5e, [[0, 0], [0.021, 0.002], [0.023, 0.008], [0.023, 0.08], [0.012, 0.096], [0.011, 0.104], [0, 0.104]], s * 0.101, y + 0.02, 0, 20); k.cyl('stahl', 0xa5a8a7, 0.0125, 0.0125, 0.016, s * 0.101, y + 0.13, 0, 14); k.schlaufe('stahl', 0x5b5e5e, 0.0465, 0.0465, 0.023, 0.012, 0.002, s * 0.101, y + 0.06, 0, RX); k.dreh('stoff', 0xd9d6c8, [[0.0234, 0.03], [0.0234, 0.055]], s * 0.101, y + 0.02, 0, 20); k.rohr('poly', G, [[s * 0.101, y + 0.136, 0], [s * 0.098, y + 0.168, 0], [s * 0.06, y + 0.185, 0], [s * 0.035, y + 0.182, 0]], 0.0045, 7); }
  // Düsenkranz mit Leuchte und Schutzbügel
  k.cyl('stahl', 0x6b6e6c, 0.042, 0.036, 0.022, 0, y + 0.182, 0, 24); k.dreh('poly', G, [[0.046, 0], [0.05, 0.006], [0.05, 0.02], [0.044, 0.026], [0, 0.026]], 0, y + 0.192, 0, 28); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; k.cyl('stahl', F.messing, 0.0042, 0.0032, 0.01, Math.cos(a) * 0.052, y + 0.206, Math.sin(a) * 0.052, 8, 0, -a, -RX); }
  k.cyl('glut', rc, 0.022, 0.022, 0.034, 0, y + 0.236, 0, 22); for (let i = 0; i < 4; i++) { const a = i * RX + 0.78; k.stab('stahl', 0x4a4d4d, [Math.cos(a) * 0.03, y + 0.216, Math.sin(a) * 0.03], [Math.cos(a) * 0.03, y + 0.258, Math.sin(a) * 0.03], 0.0025, 6); } k.dreh('poly', G, [[0.034, 0], [0.033, 0.008], [0.02, 0.014], [0, 0.015]], 0, y + 0.256, 0, 24); k.riemen('poly', G, [[-0.03, y + 0.264, 0], [-0.024, y + 0.296, 0], [0.024, y + 0.296, 0], [0.03, y + 0.264, 0]], 0.014, 0.004, [0, 0, 1]);
  k.into(g); g.userData = { name: 'Heilquelle', footprint: 0.22 }; return g;
}

// ---------------------------------------------------------------------------
// 5. Tarnumhang – gefalteter Multispektral-Tarnüberwurf
// ---------------------------------------------------------------------------
export function buildTarnumhang(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), W = 0.36, D = 0.25, B = 0x2b2a21, rng = ctx.rng || (() => 0.5);
  const FL = [0x57543a, 0x8a7a55, 0x2c2e20, 0x454a30].map(c => new T.Color(c)), fleck = (x, z, s) => { const a = Math.sin(x * 31 + s * 3 + 1.7 * Math.sin(z * 23 + s)) + Math.sin(z * 41 - x * 17 + s * 5), b = Math.sin(x * 57 + z * 39 + s * 2); return FL[a > 0.7 ? 1 : a < -0.8 ? 2 : b > 0.75 ? 3 : 0]; };
  // Lagen: gewellte Platte mit umgeschlagener Vorderkante, Flecktarn in den Eckpunkten
  const lageStoff = (w, d, y, h, s, ry) => { const n = 40, m = 34, P = [], C = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n * 2 - 1, a = j / m * Math.PI * 2, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.22), q = e(Math.cos(a)), v = Math.sin(a), x = u * w / 2 + 0.004 * Math.sin(q * 9 + s), z = q * d / 2 + 0.005 * Math.sin(u * 7 + s * 2), r = Math.pow(1 - Math.pow(Math.abs(u), 12), 0.5);
      P.push(x, y + h / 2 + Math.sign(v) * Math.pow(Math.abs(v), 0.5) * h / 2 * r + (v > 0 ? 0.0045 * Math.sin(x * 38 + s) * Math.cos(z * 24 + s * 2) + 0.003 * Math.sin(x * 14 - z * 33 + s) : 0), z); const f = fleck(x, z + v * 0.02, s); C.push(f.r, f.g, f.b); if (i && j) { const o = (i - 1) * (m + 1) + j - 1, b = o + m + 1; I.push(o, o + 1, b, o + 1, b + 1, b); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); k.put('stoff', 0xffffff, q, 0, 0, 0, 0, ry); };
  lageStoff(W, D, 0, 0.034, 1, 0.02); lageStoff(W * 0.97, D * 0.98, 0.03, 0.03, 2, -0.03); lageStoff(W * 0.95, D * 0.95, 0.057, 0.028, 3, 0.015);
  // aufgenähte Laubstreifen (3D-Tarnung)
  for (let i = 0; i < 54; i++) { const x = (rng() - 0.5) * W * 0.86, z = (rng() - 0.5) * D * 0.84, a = rng() * 6.28, l = 0.016 + rng() * 0.018, y = 0.0875; if (Math.abs(Math.abs(x) - 0.09) < 0.022) continue; k.riemen('stoff', [0x5c5a3c, 0x7a6b49, 0x43452f, 0x6c5a3a][i % 4], [[x, y, z], [x + Math.cos(a) * l * 0.5, y + 0.007 + rng() * 0.006, z + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, y + 0.002 + rng() * 0.007, z + Math.sin(a) * l]], 0.008 + rng() * 0.006, 0.0008, [-Math.sin(a), 0, Math.cos(a)], false); }
  // Packriemen mit Schnallen, Kapuzenschnur, Steuermodul
  for (const s of [-1, 1]) { k.schlaufe('stoff', B, D + 0.004, 0.092, 0.02, 0.022, 0.0025, s * 0.09, 0.045, 0, 0, RX); k.box('poly', 0x151617, 0.028, 0.008, 0.034, s * 0.09, 0.095, 0.03, 0, 0, 0, 0.0025); k.box('poly', 0x202223, 0.018, 0.0095, 0.018, s * 0.09, 0.095, 0.05, 0, 0, 0, 0.002); }
  k.box('poly', 0x1a1c1d, 0.07, 0.016, 0.044, 0, 0.096, 0.055, 0.03, 0.06, 0, 0.004); k.box('glut', rc, 0.036, 0.002, 0.004, -0.006, 0.1045, 0.048, 0.03, 0.06, 0, 0); k.cyl('stahl', 0x6f7274, 0.004, 0.004, 0.003, 0.024, 0.104, 0.062, 12); k.rohr('poly', 0x151617, [[-0.034, 0.097, 0.05], [-0.06, 0.099, 0.03], [-0.05, 0.097, -0.02], [-0.02, 0.094, -0.05]], 0.0022, 6);
  k.box('stoff', rc, 0.03, 0.012, 0.0015, -0.03, 0.05, D / 2 + 0.0035, 0, 0, 0, 0);
  k.into(g); g.userData = { name: 'Tarnumhang', footprint: 0.25 }; return g;
}
