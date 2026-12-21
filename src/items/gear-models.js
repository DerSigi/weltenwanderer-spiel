// Ausrüstung (Bodenbeute): Federstiefel, Windsohlen, Lastenkraxe, Sanitasche, Pulsorter, Späherdrohne, Glutregen-Funkgerät.
// Glaubwürdige Militärtechnik; die Seltenheitsfarbe (rarityColor) sitzt in kleinen Leuchten, Kennstreifen und Zugbändern.
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, +Y oben, Front zeigt nach +Z.
import { bausatz, lage, rundEck, vieleck, FARBEN as F } from './bausatz.js';

const GRAU = 0xb0b0b0;
/** Schuh aus Querschnitten [z, Halbbreite, Unterkante, Oberkante, Rundung] (Ferse → Spitze). */
function schuh(k, T, st, c, q, w = 0.9) {
  const n = 18, P = [], I = [];
  q.forEach(([z, b, u, o, e = 0.6]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e), y = f(Math.sin(a)); P.push(b * f(Math.cos(a)) * (y > 0 ? 1 - 0.22 * y * y : 1), u + (o - u) * (y + 1) / 2, z); } });
  for (let i = 0; i < q.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
  const l = (q.length - 1) * n; for (let j = 1; j < n - 1; j++) I.push(0, j + 1, j, l, l + j, l + j + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); k.put(st, c, k.weich(g.toNonIndexed(), w));
}
const paar = (k, x, dreh, tun) => { for (const s of [-1, 1]) { k.grund = lage(s * x, 0, s * 0.012, 0, s * dreh); k.frame(k.grund); tun(s); } k.frame(null); };
/** MOLLE-Schlaufenband: Breite w bei (x,y,z), Blick nach ry. */
function molle(k, c, w, x, y, z, ry = 0, n = Math.round(w / 0.038)) { const g = k.grund, m = lage(x, y, z, 0, ry); k.frame(g ? g.clone().multiply(m) : m); k.box('stoff', c, w, 0.022, 0.0025, 0, 0, 0.0008, 0, 0, 0, 0.0006); for (let i = 0; i <= n; i++) k.box('stoff', c, 0.0035, 0.023, 0.0035, -w / 2 + w * i / n, 0, 0.0018, 0, 0, 0, 0); k.frame(g || null); }
/** Steckschnalle. */
const schnalle = (k, x, y, z, rx = 0, ry = 0, b = 0.03) => { k.box('poly', 0x151617, b, 0.026, 0.008, x, y, z, rx, ry, 0, 0.0025); k.box('poly', 0x1f2122, b * 0.6, 0.016, 0.0095, x, y - 0.012, z, rx, ry, 0, 0.002); };
/** Rändelknopf nach +Z. */
const knopf = (k, x, y, z, r, h = 0.014, c = 0x1a1b1c) => { k.dreh('poly', c, [[r * 1.1, 0], [r * 1.1, h * 0.3], [r, h * 0.35], [r * 0.94, h], [0, h]], x, y, z, 12, Math.PI / 2, 0, 0, 0.3); k.box('poly', 0xd8d8d0, 0.0014, r * 0.8, 0.001, x, y + r * 0.45, z + h, 0, 0, 0, 0); };

// ---------------------------------------------------------------------------
// 1. Federstiefel – Einsatzstiefel mit Karbon-Blattfeder und Dämpfer
// ---------------------------------------------------------------------------
export function buildFederstiefel(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), S = 0.085, L = 0x6d5b42, LD = 0x4d4233;
  paar(k, 0.072, 0.07, (s) => {
    k.frame(k.grund.clone().multiply(lage(0, S, 0)));
    schuh(k, T, 'poly', 0x1b1b1a, [[-0.142, 0.026, 0.004, 0.026], [-0.13, 0.042, 0, 0.03], [-0.06, 0.044, 0, 0.03], [-0.02, 0.04, 0.004, 0.03], [0.06, 0.05, 0.002, 0.03], [0.12, 0.044, 0.006, 0.032], [0.15, 0.024, 0.014, 0.032]], 0.7);
    for (let i = 0; i < 9; i++) k.box('poly', 0x141414, 0.09 - Math.abs(i - 5) * 0.003, 0.009, 0.014, 0, 0.001, -0.12 + i * 0.03, 0, i % 2 ? 0.12 : -0.12, 0, 0.002);
    schuh(k, T, 'stoff', L, [[-0.138, 0.024, 0.024, 0.09], [-0.125, 0.038, 0.022, 0.12], [-0.06, 0.04, 0.022, 0.125], [-0.01, 0.039, 0.022, 0.112], [0.05, 0.044, 0.022, 0.082], [0.1, 0.041, 0.022, 0.066], [0.13, 0.03, 0.024, 0.056], [0.142, 0.014, 0.028, 0.044]], 1.2);
    schuh(k, T, 'poly', LD, [[0.085, 0.0435, 0.024, 0.0705], [0.105, 0.0415, 0.024, 0.0665], [0.132, 0.031, 0.026, 0.0575], [0.146, 0.015, 0.03, 0.046]], 1.2); schuh(k, T, 'poly', LD, [[-0.142, 0.026, 0.024, 0.086], [-0.128, 0.0395, 0.022, 0.1], [-0.095, 0.0418, 0.022, 0.086]], 1.2);
    // Schaft mit Polsterkragen
    k.dreh('stoff', L, [[0.046, 0.085], [0.049, 0.12], [0.047, 0.16], [0.0505, 0.205], [0.055, 0.225], [0.054, 0.236], [0.046, 0.238], [0.043, 0.2]], 0, 0, -0.082, 22, 0, 0, 0, 1); k.dreh('stoff', 0x1a1918, [[0.046, 0.205], [0, 0.2]], 0, 0, -0.082, 16);
    k.box('stoff', 0x5f4f38, 0.05, 0.13, 0.012, 0, 0.165, -0.032, -0.12, 0, 0, 0.004); k.riemen('stoff', LD, [[0, 0.21, -0.135], [0, 0.25, -0.143], [0, 0.252, -0.136], [0, 0.215, -0.131]], 0.018, 0.002);
    for (let i = 0; i < 8; i++) { const v = i / 7, z = i < 4 ? 0.055 - i * 0.022 : -0.028 - (i - 4) * 0.001, y = i < 4 ? 0.084 + i * 0.0125 : 0.142 + (i - 4) * 0.024, b = 0.024 + 0.002 * (1 - v), n = i < 4 ? 0.008 : 0.012; for (const e of [-1, 1]) { k.stab('stoff', 0x2a2824, [e * b, y + 0.002, z + 0.002], [-e * b, y + n, z - (i < 4 ? 0.014 : -0.002)], 0.0022, 5); k.torus('stahl', 0x4e4c46, 0.0036, 0.0013, e * b, y, z + 0.003, i < 4 ? -1 : 0, 0, 0, Math.PI * 2, 8); } }
    k.frame(k.grund);
    // Blattfeder aus Karbon, Dämpfer und Knöchelgelenk (Exo-Schiene)
    k.riemen('poly', 0x202224, [[0, S - 0.004, 0.11], [0, S - 0.014, 0.05], [0, 0.04, -0.045], [0, 0.017, -0.1], [0, 0.01, -0.06], [0, 0.008, 0.03], [0, 0.012, 0.085], [0, 0.02, 0.105]], 0.058, 0.006); k.box('poly', 0x161616, 0.062, 0.007, 0.13, 0, 0.0035, 0.005, 0, 0, 0, 0.002);
    k.box('stahl', 0x6a6c6d, 0.07, 0.006, 0.12, 0, S - 0.002, 0.06, 0, 0, 0, 0.002);
    for (const e of [-1, 1]) { k.feder('stahl', 0x8c3a24, 0.011, 0.055, 5, 0.0025, e * 0.022, 0.02, -0.105); k.cyl('stahl', F.stahl, 0.005, 0.005, 0.066, e * 0.022, 0.05, -0.105, 10); }
    const x = s * 0.053; k.box('stahl', 0x3a3c3e, 0.006, 0.17, 0.022, x, S + 0.115, -0.085, 0, 0, 0, 0.002); k.cyl('stahl', 0x707375, 0.02, 0.02, 0.01, x + s * 0.004, S + 0.055, -0.085, 20, 0, 0, Math.PI / 2); k.cyl('glut', rc, 0.007, 0.007, 0.003, x + s * 0.01, S + 0.055, -0.085, 14, 0, 0, Math.PI / 2);
    k.cyl('stahl', 0x222426, 0.008, 0.008, 0.075, x + s * 0.009, S + 0.13, -0.085, 12); k.cyl('stahl', F.alu, 0.0045, 0.0045, 0.05, x + s * 0.009, S + 0.08, -0.085, 10);
    k.schlaufe('stoff', 0x1c1d1e, 0.094, 0.098, 0.045, 0.024, 0.003, 0, S + 0.19, -0.082, Math.PI / 2); k.box('glut', rc, 0.003, 0.006, 0.024, x + s * 0.0045, S + 0.19, -0.072, 0, 0, 0, 0.0008); schnalle(k, 0, S + 0.19, -0.028, 0, 0, 0.026);
  });
  k.into(g); g.userData = { name: 'Federstiefel', footprint: 0.25 }; return g;
}

// ---------------------------------------------------------------------------
// 2. Windsohlen – leichte Laufschuhe mit Karbonsohle
// ---------------------------------------------------------------------------
export function buildWindsohlen(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), O = 0x3d4245, H = 0xa9a79c;
  paar(k, 0.064, 0.09, (s) => {
    schuh(k, T, 'poly', H, [[-0.152, 0.02, 0.022, 0.05], [-0.14, 0.038, 0.008, 0.052], [-0.08, 0.043, 0.006, 0.05], [-0.01, 0.036, 0.012, 0.046], [0.06, 0.046, 0.006, 0.04], [0.11, 0.042, 0.01, 0.038], [0.145, 0.026, 0.022, 0.042], [0.155, 0.01, 0.03, 0.044]], 0.9);
    k.riemen('glas', 0x121314, [[0, 0.03, -0.14], [0, 0.028, -0.05], [0, 0.02, 0.04], [0, 0.026, 0.12]], 0.06, 0.0035);
    for (let i = 0; i < 10; i++) for (const e of [-1, 1]) k.box('poly', 0x1a1a1a, 0.032, 0.008, 0.015, e * 0.021, 0.006 + (i > 7 ? (i - 7) * 0.008 : 0), -0.125 + i * 0.028, 0, e * 0.35, 0, 0.002);
    schuh(k, T, 'stoff', O, [[-0.146, 0.02, 0.046, 0.105], [-0.13, 0.034, 0.044, 0.125], [-0.09, 0.037, 0.044, 0.122], [-0.05, 0.036, 0.042, 0.116], [-0.01, 0.036, 0.04, 0.112], [0.04, 0.041, 0.036, 0.09], [0.09, 0.039, 0.034, 0.072], [0.128, 0.027, 0.036, 0.06], [0.143, 0.012, 0.04, 0.05]], 1.2);
    k.kugel('stoff', 0x101112, 0.03, 0.95, 0.3, 1.5, 0, 0.119, -0.088, 14); k.torus('stoff', 0x2b2f31, 0.031, 0.007, 0, 0.122, -0.088, Math.PI / 2 - 0.06, 0, 0); 
    // Schutzkappen, Seitenstreben, Zugband
    schuh(k, T, 'poly', 0x191b1c, [[0.108, 0.0355, 0.036, 0.0665], [0.13, 0.028, 0.036, 0.0605], [0.146, 0.013, 0.04, 0.051]], 1.2); schuh(k, T, 'poly', 0x191b1c, [[-0.15, 0.022, 0.044, 0.094], [-0.134, 0.0355, 0.042, 0.098], [-0.1, 0.0385, 0.042, 0.075]], 1.2);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.riemen('poly', i === 1 ? rc : 0x24282a, [[e * 0.039, 0.05, -0.055 + i * 0.03], [e * 0.0405, 0.07, -0.035 + i * 0.028], [e * 0.03, 0.103 - i * 0.009, -0.012 + i * 0.026]], 0.007, 0.0022, [0, 0, 1]);
    k.riemen('stoff', rc, [[0, 0.115, -0.143], [0, 0.145, -0.152], [0, 0.147, -0.146], [0, 0.118, -0.137]], 0.014, 0.002); k.box('glut', rc, 0.03, 0.004, 0.003, 0, 0.07, -0.1505, 0, 0, 0, 0.0008);
    k.box('stoff', 0x2b2f31, 0.044, 0.006, 0.09, 0, 0.11, 0.008, 0.38, 0, 0, 0.002);
    for (let i = 0; i < 5; i++) { const z = 0.052 - i * 0.019, y = 0.092 + i * 0.0072; for (const e of [-1, 1]) { k.stab('stoff', 0xc9c7bd, [e * 0.022, y, z], [-e * 0.022, y + 0.007, z - 0.017], 0.002, 5); k.kugel('poly', 0x151617, 0.0036, 1, 1, 1, e * 0.023, y, z, 6); } }
    k.dreh('poly', 0x1a1c1d, [[0.011, 0], [0.011, 0.006], [0.009, 0.008], [0, 0.008]], 0, 0.132, -0.035, 14, 0.35);
  });
  k.into(g); g.userData = { name: 'Windsohlen', footprint: 0.25 }; return g;
}

// ---------------------------------------------------------------------------
// 3. Lastenkraxe – Großrucksack mit Außengestell
// ---------------------------------------------------------------------------
export function buildLastenkraxe(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x6f6047, D = 0x57503c, B = 0x3a3529, z0 = 0.015;
  // Aluminiumgestell hinten
  for (const s of [-1, 1]) k.rohr('stahl', 0x5b5d58, [[s * 0.15, 0.01, -0.1], [s * 0.165, 0.2, -0.115], [s * 0.16, 0.45, -0.105], [s * 0.13, 0.6, -0.095], [0, 0.615, -0.092]], 0.009, 8);
  for (const y of [0.06, 0.24, 0.44]) k.rohr('stahl', 0x5b5d58, [[-0.162, y, -0.108], [0, y, -0.095], [0.162, y, -0.108]], 0.007, 7);
  k.box('stahl', 0x5b5d58, 0.32, 0.008, 0.2, 0, 0.014, 0, 0, 0, 0, 0.002);
  k.kissen('stoff', B, 0.26, 0.09, 0.035, 0, 0.12, -0.118, { e: 0.35 }); k.kissen('stoff', B, 0.2, 0.2, 0.03, 0, 0.36, -0.113, { e: 0.35 });
  // Packsack, Deckelfach, Taschen
  k.kissen('stoff', C, 0.33, 0.44, 0.2, 0, 0.245, z0, { e: 0.28, falten: 0.008, saat: 2, n: 34 }); k.kissen('stoff', D, 0.34, 0.085, 0.225, 0, 0.49, z0 + 0.004, { e: 0.35, falten: 0.007, saat: 5, n: 28 });
  for (const s of [-1, 1]) { k.kissen('stoff', C, 0.075, 0.2, 0.15, s * 0.19, 0.16, z0, { e: 0.3, falten: 0.005, saat: 7 + s }); k.box('stoff', D, 0.08, 0.04, 0.155, s * 0.19, 0.252, z0, 0, 0, -s * 0.1, 0.008); k.riemen('stoff', B, [[s * 0.19, 0.273, z0 + 0.03], [s * 0.232, 0.255, z0 + 0.03], [s * 0.236, 0.18, z0 + 0.03]], 0.024, 0.0028, [0, 0, 1]); schnalle(k, s * 0.237, 0.195, z0 + 0.03, 0, Math.PI / 2); }
  k.kissen('stoff', C, 0.23, 0.17, 0.075, 0, 0.125, z0 + 0.12, { e: 0.28, falten: 0.005, saat: 9, n: 24 }); k.box('stoff', D, 0.236, 0.045, 0.082, 0, 0.202, z0 + 0.12, 0.05, 0, 0, 0.008);
  for (const y of [0.262, 0.3, 0.338, 0.376]) molle(k, B, 0.27, 0, y, z0 + 0.101 - Math.abs(y - 0.3) * 0.02); for (const y of [0.08, 0.12, 0.16]) molle(k, B, 0.2, 0, y, z0 + 0.158);
  for (const s of [-1, 1]) { k.riemen('stoff', B, [[s * 0.1, 0.533, -0.06], [s * 0.1, 0.537, 0.03], [s * 0.1, 0.52, 0.115], [s * 0.1, 0.47, 0.135], [s * 0.1, 0.39, 0.122], [s * 0.1, 0.24, 0.125]], 0.025, 0.003); schnalle(k, s * 0.1, 0.43, 0.133, -0.1); }
  // Isomatte oben, Schultergurte, Kennstreifen, Leuchtstab
  k.cyl('poly', 0x474a38, 0.052, 0.052, 0.4, 0, 0.578, -0.035, 24, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { for (const r of [0.016, 0.028, 0.04]) k.torus('poly', 0x2b2d22, r, 0.0012, s * 0.2005, 0.578, -0.035, 0, Math.PI / 2, 0); k.torus('stoff', B, 0.054, 0.003, s * 0.12, 0.578, -0.035, 0, Math.PI / 2, 0, Math.PI * 2, 24); k.torus('stoff', B, 0.054, 0.003, s * 0.128, 0.578, -0.035, 0, Math.PI / 2, 0, Math.PI * 2, 24); 
    k.riemen('stoff', D, [[s * 0.06, 0.5, -0.115], [s * 0.075, 0.5, -0.16], [s * 0.09, 0.4, -0.19], [s * 0.11, 0.26, -0.175], [s * 0.14, 0.12, -0.12]], 0.055, 0.012, [Math.cos(0.2), 0, s * -Math.sin(0.2)]); k.kissen('stoff', D, 0.13, 0.07, 0.03, s * 0.15, 0.09, -0.135, { ry: s * 0.5 }); }
  k.box('stoff', rc, 0.05, 0.022, 0.003, 0.085, 0.24 + 0.262 - 0.24 - 0.04, z0 + 0.1585 - 0.0005, 0, 0, 0, 0.0006); k.cyl('poly', 0x1b1c1c, 0.008, 0.008, 0.02, -0.13, 0.345, z0 + 0.112, 10); k.cyl('glut', rc, 0.0062, 0.0062, 0.075, -0.13, 0.3, z0 + 0.112, 12); k.cyl('poly', 0x1b1c1c, 0.0075, 0.0075, 0.01, -0.13, 0.26, z0 + 0.112, 10);
  k.into(g); g.userData = { name: 'Lastenkraxe', footprint: 0.3 }; return g;
}

// ---------------------------------------------------------------------------
// 4. Sanitasche – Sanitätsrucksack
// ---------------------------------------------------------------------------
export function buildSanitasche(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x7a6a4c, D = 0x5f543d, B = 0x352f24;
  k.kissen('stoff', C, 0.33, 0.25, 0.12, 0, 0.13, 0, { e: 0.24, falten: 0.005, saat: 2, n: 34 }); k.schlaufe('stoff', 0x191a1a, 0.327, 0.247, 0.035, 0.01, 0.003, 0, 0.13, -0.01); k.schlaufe('stahl', 0x515355, 0.332, 0.252, 0.036, 0.003, 0.002, 0, 0.13, -0.01);
  k.kissen('stoff', C, 0.22, 0.15, 0.05, 0, 0.092, 0.072, { e: 0.26, falten: 0.004, saat: 5, n: 26 }); k.box('stoff', D, 0.225, 0.05, 0.056, 0, 0.152, 0.071, 0.08, 0, 0, 0.009);
  k.box('stoff', 0x4c4431, 0.088, 0.088, 0.003, 0, 0.09, 0.0985, 0, 0, 0, 0.0008); k.druck('kreuz', 0.076, 0, 0.09, 0.1003);
  for (const y of [0.2, 0.226]) molle(k, B, 0.25, 0, y, 0.058);
  for (const s of [-1, 1]) { k.riemen('stoff', B, [[s * 0.075, 0.253, 0.02], [s * 0.075, 0.24, 0.062], [s * 0.075, 0.2, 0.083], [s * 0.075, 0.158, 0.101], [s * 0.075, 0.115, 0.102]], 0.02, 0.0028); schnalle(k, s * 0.075, 0.143, 0.103);
    k.kissen('stoff', D, 0.05, 0.14, 0.09, s * 0.18, 0.09, 0, { e: 0.28, falten: 0.004, saat: 8 }); }
  // Schere, Leuchtstab und Zugbänder an den Seiten
  k.cyl('glut', rc, 0.006, 0.006, 0.07, -0.18, 0.185, 0.015, 12); k.cyl('poly', 0x1a1b1b, 0.0075, 0.0075, 0.014, -0.18, 0.223, 0.015, 10);
  for (const s of [-1, 1]) k.torus('poly', 0x151516, 0.014, 0.004, 0.18, 0.187, s * 0.016, 0, Math.PI / 2, 0, Math.PI * 2, 14); k.box('stahl', F.stahl, 0.003, 0.05, 0.012, 0.18, 0.155, 0, 0, 0, 0, 0.001);
  k.riemen('stoff', B, [[-0.05, 0.253, -0.02], [-0.035, 0.282, -0.02], [0.035, 0.282, -0.02], [0.05, 0.253, -0.02]], 0.026, 0.006, [0, 0, 1]); k.box('stoff', rc, 0.07, 0.016, 0.003, 0, 0.176, 0.1005, 0.08, 0, 0, 0.0006);
  for (const s of [-1, 1]) k.riemen('stoff', D, [[s * 0.06, 0.25, -0.05], [s * 0.08, 0.245, -0.085], [s * 0.1, 0.16, -0.1], [s * 0.12, 0.04, -0.06]], 0.045, 0.01);
  k.into(g); g.userData = { name: 'Sanitasche', footprint: 0.25 }; return g;
}

// ---------------------------------------------------------------------------
// 5. Pulsorter – Herzschlagsensor (Handgerät auf Klappständer)
// ---------------------------------------------------------------------------
export function buildPulsorter(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x35383a, G = 0x1a1b1c;
  k.grund = lage(0, 0.012, 0.03, -0.32); k.frame(k.grund);
  k.platte('poly', C, rundEck(0.112, 0.185, 0.014), 0.034, 0, 0.0925, 0, 0, 0, 0, 0.005); for (const y of [0.008, 0.177]) for (const s of [-1, 1]) k.box('poly', G, 0.034, 0.03, 0.044, s * 0.044, y, 0, 0, 0, 0, 0.009);
  for (const s of [-1, 1]) { k.box('poly', G, 0.008, 0.1, 0.03, s * 0.0575, 0.09, 0, 0, 0, 0, 0.003); for (let i = 0; i < 6; i++) k.box('poly', G, 0.004, 0.006, 0.026, s * 0.062, 0.055 + i * 0.013, 0, 0, 0, 0, 0.001); }
  k.box('poly', 0x0c0d0d, 0.092, 0.108, 0.004, 0, 0.115, 0.0175, 0, 0, 0, 0.0015); k.schirm('schirmPuls', 0.082, 0, 0.115, 0.0198);
  for (const [i, x] of [-0.032, -0.011, 0.011, 0.032].entries()) { k.box('poly', i ? 0x54585a : 0x8f3b1f, 0.016, 0.01, 0.006, x, 0.05, 0.018, 0, 0, 0, 0.002); } k.dreh('poly', 0x24272a, [[0.013, 0], [0.013, 0.005], [0.009, 0.006], [0, 0.005]], 0, 0.028, 0.016, 18, Math.PI / 2); k.box('glut', rc, 0.02, 0.004, 0.003, 0.034, 0.026, 0.0175, 0, 0, 0, 0.0008); k.box('glut', rc, 0.003, 0.05, 0.004, -0.0545, 0.13, 0.0165, 0, 0, 0, 0.0008);
  // Antennenkopf
  k.box('poly', G, 0.1, 0.022, 0.03, 0, 0.196, 0, 0, 0, 0, 0.005); k.cyl('poly', G, 0.009, 0.007, 0.075, 0.034, 0.235, -0.004, 12); k.cyl('stahl', 0x6f7274, 0.0105, 0.0105, 0.012, 0.034, 0.207, -0.004, 12); k.platte('poly', 0x2a2d2f, rundEck(0.052, 0.04, 0.006), 0.012, -0.018, 0.224, 0, 0, 0, 0, 0.003); for (let i = 0; i < 4; i++) k.box('stahl', F.messing, 0.04, 0.0016, 0.001, -0.018, 0.212 + i * 0.008, 0.0064, 0, 0, 0, 0);
  // Ständer und Handschlaufe hinten
  k.box('stahl', 0x5a5d5f, 0.05, 0.15, 0.003, 0, 0.062, -0.055, 0.52, 0, 0, 0.001); k.riemen('stoff', 0x1d1e1f, [[0.045, 0.17, -0.018], [0.047, 0.13, -0.034], [0.047, 0.07, -0.034], [0.045, 0.03, -0.018]], 0.02, 0.003, [1, 0, 0]);
  k.frame(null); k.rohr('poly', G, [[-0.035, 0.008, 0.04], [-0.075, 0.004, 0.05], [-0.085, 0.004, 0.01], [-0.05, 0.004, -0.04], [0, 0.006, -0.05]], 0.0028, 6);
  k.into(g); g.userData = { name: 'Pulsorter', footprint: 0.15 }; return g;
}

// ---------------------------------------------------------------------------
// 6. Späherdrohne – Aufklärungs-Quadrokopter mit Kamera-Gimbal
// ---------------------------------------------------------------------------
export function buildSpaeherdrohne(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x4c5051, G = 0x1b1d1e, by = 0.085, A = 0.13;
  // Rumpf aus Querschnitten: flache Haube, Akku hinten
  k.kissen('poly', C, 0.098, 0.05, 0.2, 0, by, -0.004, { e: 0.55, falten: 0, n: 26 }); k.box('poly', 0x3c4041, 0.062, 0.03, 0.12, 0, by + 0.018, -0.03, 0, 0, 0, 0.008); k.box('poly', G, 0.056, 0.026, 0.03, 0, by + 0.017, -0.095, 0, 0, 0, 0.005);
  for (let i = 0; i < 5; i++) k.box('poly', 0x111213, 0.036, 0.002, 0.004, 0, by + 0.0335, -0.062 + i * 0.011, 0, 0, 0, 0); for (let i = 0; i < 4; i++) k.box('glut', rc, 0.006, 0.003, 0.002, -0.0135 + i * 0.009, by + 0.021, -0.1105, 0, 0, 0, 0);
  for (const s of [-1, 1]) { k.kugel('glas', 0x0a0c10, 0.006, 1, 1, 0.6, s * 0.024, by + 0.006, 0.092, 10); k.box('poly', G, 0.004, 0.018, 0.05, s * 0.049, by, -0.01, 0, 0, 0, 0.0015); }
  k.druck('nr', 0.034, 0, by + 0.0338, 0.012, -Math.PI / 2, 0, 0, 0xb9bcb8); k.cyl('poly', G, 0.011, 0.01, 0.008, 0, by + 0.036, 0.026, 14);
  const motor = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * A, z = sz * A, a = Math.atan2(x - sx * 0.035, z - sz * 0.05), l = Math.hypot(x - sx * 0.035, z - sz * 0.05);
    k.box('poly', C, 0.02, 0.013, l, (x + sx * 0.035) / 2, by + 0.004, (z + sz * 0.05) / 2, 0, a, 0, 0.004); k.cyl('stahl', 0x5e6162, 0.012, 0.012, 0.018, sx * 0.042, by + 0.004, sz * 0.058, 14);
    k.cyl('poly', G, 0.014, 0.017, 0.022, x, by + 0.004, z, 16); k.cyl('stahl', 0x85888a, 0.0165, 0.0165, 0.012, x, by + 0.022, z, 20); k.cyl('stahl', 0x3b3d3f, 0.004, 0.004, 0.014, x, by + 0.034, z, 10);
    k.cyl('poly', G, 0.0045, 0.006, by - 0.006, x, (by - 0.006) / 2, z, 8); k.kugel('poly', G, 0.0075, 1, 0.8, 1, x, 0.006, z, 8); k.kugel('glut', sz > 0 ? rc : 0xd23a2a, 0.005, 1, 0.7, 1, x + sx * 0.014, by - 0.004, z + sz * 0.01, 8);
    motor.push([x, z, sx * sz]);
  }
  // Gimbal mit Kamera (Tag/Wärmebild)
  k.box('poly', G, 0.034, 0.008, 0.03, 0, by - 0.025, 0.066, 0, 0, 0, 0.002); for (const s of [-1, 1]) k.box('stahl', 0x55585a, 0.004, 0.034, 0.014, s * 0.024, by - 0.04, 0.07, 0, 0, 0, 0.0015);
  k.kugel('poly', 0x2e3132, 0.021, 0.95, 1, 1, 0, by - 0.046, 0.072, 16); k.cyl('stahl', 0x2a2c2e, 0.0105, 0.0105, 0.01, 0.004, by - 0.045, 0.092, 18, Math.PI / 2); k.dreh('glas', 0x0b1030, [[0.0085, 0], [0.006, 0.002], [0, 0.003]], 0.004, by - 0.045, 0.0965, 14, Math.PI / 2); k.cyl('glas', 0x2c1208, 0.0042, 0.0042, 0.004, -0.011, by - 0.04, 0.09, 10, Math.PI / 2);
  k.into(g);
  // Rotoren: je eigenes Mesh für die Animation; verwundene Blätter
  const R = [], blatt = () => { const P = [], I = [], n = 9; for (let i = 0; i <= n; i++) { const r = 0.006 + 0.064 * i / n, b = 0.0085 * Math.sin(Math.PI * (0.2 + 0.72 * i / n)) + 0.002, w = 0.42 - 0.28 * i / n; for (const [e, h] of [[-1, 0], [0, 0.0012], [1, 0], [0, -0.0006]]) P.push(r, h + Math.sin(w) * e * b, Math.cos(w) * e * b); if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 4 + j, c = (i - 1) * 4 + (j + 1) % 4; I.push(a, a + 4, c, c, a + 4, c + 4); } } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setIndex(I); return b; };
  for (const [x, z, dir] of motor) { const q = bausatz(ctx); for (const w of [0, Math.PI]) q.put('poly', G, blatt(), 0, 0, 0, 0, w + 0.6, 0); q.cyl('stahl', 0x707375, 0.006, 0.005, 0.006, 0, 0, 0, 12); const o = new T.Group(); q.into(o); o.position.set(x, by + 0.042, z); o.userData.dir = dir; g.add(o); R.push(o); }
  g.userData = { name: 'Späherdrohne', footprint: 0.25, update: (t) => { for (const r of R) r.rotation.y = t * 40 * r.userData.dir; } };
  return g;
}

// ---------------------------------------------------------------------------
// 7. Glutregen-Funkgerät – Tornisterfunkgerät mit Handapparat
// ---------------------------------------------------------------------------
export function buildGlutregenFunk(ctx) {
  const { THREE: T } = ctx, rc = ctx.rarityColor ?? GRAU, g = new T.Group(), k = bausatz(ctx), C = 0x4f4c37, W = 0.24, H = 0.19, D = 0.12, y0 = 0.012, G = 0x1c1d1d;
  k.box('lack', C, W, H, D, 0, y0 + H / 2, -0.004, 0, 0, 0, 0.008); for (const s of [-1, 1]) { k.box('lack', 0x3d3b2b, 0.012, H + 0.012, D + 0.034, s * (W / 2 - 0.002), y0 + H / 2, 0.006, 0, 0, 0, 0.004); for (let i = 0; i < 7; i++) k.box('lack', C, 0.006, 0.006, D - 0.03, s * (W / 2 + 0.005), y0 + 0.04 + i * 0.018, -0.006, 0, 0, 0, 0.002); }
  k.box('poly', G, W - 0.03, 0.012, D - 0.01, 0, 0.006, 0, 0, 0, 0, 0.003); const fz = D / 2 - 0.002;
  k.box('lack', 0x44422f, W - 0.022, H - 0.02, 0.006, 0, y0 + H / 2, fz, 0, 0, 0, 0.002); for (const s of [-1, 1]) for (const e of [-1, 1]) k.cyl('stahl', 0x7a7c78, 0.0045, 0.0045, 0.004, s * 0.1, y0 + H / 2 + e * 0.078, fz + 0.004, 8, Math.PI / 2);
  // Front: Anzeige, Tastenfeld, Drehknöpfe, Buchsen, gesicherter Auslöser
  k.box('poly', 0x0e0f0f, 0.098, 0.046, 0.006, -0.04, y0 + 0.142, fz + 0.003, 0, 0, 0, 0.002); k.schirm('schirmFunk', 0.086, -0.04, y0 + 0.142, fz + 0.0064); k.druck('funk', 0.05, 0.06, y0 + 0.148, fz + 0.0034);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.box('poly', i === 3 && j === 2 ? 0x7d3018 : 0x22241f, 0.014, 0.011, 0.006, -0.079 + i * 0.018, y0 + 0.1 - j * 0.0155, fz + 0.004, 0, 0, 0, 0.002);
  knopf(k, 0.012, y0 + 0.09, fz + 0.003, 0.014); knopf(k, 0.052, y0 + 0.095, fz + 0.003, 0.0105); knopf(k, 0.086, y0 + 0.095, fz + 0.003, 0.0105);
  for (const [x, r] of [[-0.075, 0.011], [-0.042, 0.011], [-0.012, 0.008]]) { k.cyl('stahl', 0x75776f, r, r, 0.012, x, y0 + 0.032, fz + 0.007, 16, Math.PI / 2); k.cyl('poly', 0x0c0d0d, r * 0.72, r * 0.72, 0.002, x, y0 + 0.032, fz + 0.0135, 12, Math.PI / 2); }
  k.box('stahl', 0x9a2a1c, 0.03, 0.036, 0.012, 0.056, y0 + 0.042, fz + 0.012, -0.12, 0, 0, 0.003); k.cyl('glut', rc, 0.0045, 0.0045, 0.004, 0.09, y0 + 0.05, fz + 0.005, 12, Math.PI / 2); k.druck('warn', 0.075, 0.062, y0 + 0.0145, fz + 0.0034); k.box('glut', rc, 0.05, 0.003, 0.003, -0.04, y0 + 0.114, fz + 0.0035, 0, 0, 0, 0);
  // Schutzbügel, Tragegriff, Antennen
  for (const s of [-1, 1]) k.rohr('stahl', 0x5e605a, [[s * 0.108, y0 + 0.012, fz], [s * 0.108, y0 + 0.014, fz + 0.03], [s * 0.108, y0 + 0.09, fz + 0.034], [s * 0.108, y0 + 0.17, fz + 0.03], [s * 0.108, y0 + 0.174, fz]], 0.0042, 7);
  k.riemen('stoff', 0x2a281f, [[-0.06, y0 + H, 0], [-0.045, y0 + H + 0.026, 0], [0.045, y0 + H + 0.026, 0], [0.06, y0 + H, 0]], 0.028, 0.005, [0, 0, 1]);
  const ax = -W / 2 + 0.032, az = -0.03, top = y0 + H; k.cyl('stahl', 0x6a6c66, 0.011, 0.0095, 0.018, ax, top + 0.008, az, 14); k.feder('stahl', 0x3a3c3c, 0.006, 0.035, 9, 0.0017, ax, top + 0.016, az); k.cyl('poly', G, 0.0042, 0.0025, 0.225, ax, top + 0.16, az, 8); k.kugel('poly', G, 0.0045, 1, 1, 1, ax, top + 0.274, az, 8); k.cyl('stoff', rc, 0.0048, 0.0046, 0.012, ax, top + 0.2, az, 8);
  k.cyl('poly', G, 0.0085, 0.007, 0.055, W / 2 - 0.035, top + 0.03, az, 12); k.cyl('stahl', 0x6a6c66, 0.0095, 0.0095, 0.008, W / 2 - 0.035, top + 0.003, az, 12);
  // Handapparat seitlich eingehängt, Wendelkabel
  const hx = W / 2 + 0.03, hy = y0 + 0.105; k.box('poly', G, 0.022, 0.12, 0.028, hx, hy, 0.002, 0, 0, 0, 0.008); for (const s of [-1, 1]) { k.cyl('poly', G, 0.023, 0.019, 0.022, hx, hy + s * 0.066, 0.012, 18, Math.PI / 2 + s * 0.14); k.cyl('poly', 0x2b2d2d, 0.0155, 0.0155, 0.003, hx, hy + s * 0.067, 0.0245, 14, Math.PI / 2 + s * 0.14); k.box('stahl', 0x66685f, 0.018, 0.006, 0.03, W / 2 + 0.012, hy + s * 0.03, 0, 0, 0, 0, 0.0015); } k.box('poly', 0x3c3e3c, 0.006, 0.034, 0.012, hx + 0.012, hy, 0.002, 0, 0, 0, 0.002);
  const weg = new T.CatmullRomCurve3([[hx, hy - 0.085, 0.004], [hx + 0.012, 0.012, 0.03], [0.06, 0.01, 0.105], [-0.03, 0.016, 0.105], [-0.075, y0 + 0.032, fz + 0.018]].map(p => new T.Vector3(...p))), P = [], n = 220; for (let i = 0; i <= n; i++) { const p = weg.getPointAt(i / n), t = weg.getTangentAt(i / n), a = i / n * Math.PI * 2 * 30, r = i < 12 || i > n - 12 ? 0.0005 : 0.0055, s = new T.Vector3(0, 1, 0).cross(t).normalize(), u = t.clone().cross(s); P.push(p.addScaledVector(s, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r).toArray().map((v, j) => j === 1 ? Math.max(v, 0.003) : v)); } k.rohr('poly', G, P, 0.0019, 4, 330);
  k.into(g); g.userData = { name: 'Glutregen-Funkgerät', footprint: 0.2 }; return g;
}
