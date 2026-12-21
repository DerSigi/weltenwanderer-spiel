// Behälter, Munition und Sanitätsmaterial im realistischen Militärstil.
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, Front zeigt nach +Z.
// Kisten: Der Deckel ist eine eigene Gruppe an der hinteren Oberkante (userData.lid), Drehung x negativ öffnet nach hinten.
import { bausatz, lage, rundEck, FARBEN as F } from './bausatz.js';

/** Spannverschluss: Grundplatte und Hebel am Korpus, Haken am Deckel. */
function verschluss(k, x, y, z, b = 0.06) {
  k.box('stahl', 0x7d7f7e, b, 0.075, 0.006, x, y, z + 0.003, 0, 0, 0, 0.002);
  k.box('stahl', F.alu, b * 0.72, 0.058, 0.009, x, y - 0.004, z + 0.012, 0.07, 0, 0, 0.003);
  k.cyl('stahl', 0x6c6e6e, 0.005, 0.005, b * 0.95, x, y + 0.024, z + 0.011, 10, 0, 0, Math.PI / 2);
  k.torus('stahl', 0x8a8c8b, b * 0.3, 0.0028, x, y + 0.026, z + 0.012, 0, 0, 0, Math.PI, 12);
  for (const s of [-1, 1]) k.cyl('stahl', 0x5f6161, 0.004, 0.004, 0.004, x + s * b * 0.4, y - 0.03, z + 0.007, 8, Math.PI / 2);
}

// ---------------------------------------------------------------------------
// 1. Transportkiste (frühere Schatztruhe): rotationsgeformter Kunststoff, Alu-Rahmen, vier Verschlüsse, Statuslampe
// ---------------------------------------------------------------------------
export function buildChest(ctx) {
  const { THREE } = ctx, g = new THREE.Group(), k = bausatz(ctx), W = 1.0, D = 0.65, H = 0.38, LH = 0.19, C = 0x56513a, CD = 0x423e2d;
  // Wanne: doppelwandig, innen dunkel
  k.box('poly', CD, W - 0.05, 0.04, D - 0.05, 0, 0.04, 0, 0, 0, 0, 0.012);
  for (const s of [-1, 1]) {
    k.box('poly', C, W - 0.02, H - 0.05, 0.035, 0, 0.02 + (H - 0.05) / 2, s * (D / 2 - 0.028), 0, 0, 0, 0.012);
    k.box('poly', C, 0.035, H - 0.05, D - 0.02, s * (W / 2 - 0.028), 0.02 + (H - 0.05) / 2, 0, 0, 0, 0, 0.012);
    // senkrechte Sicken und Kufen
    for (const x of [-0.43, -0.205, 0.205, 0.43]) k.box('poly', C, 0.07, H - 0.075, 0.022, x, 0.03 + (H - 0.075) / 2, s * (D / 2 - 0.006), 0, 0, 0, 0.009);
    for (const z of [-0.2, 0.2]) k.box('poly', C, 0.022, H - 0.075, 0.07, s * (W / 2 - 0.006), 0.03 + (H - 0.075) / 2, z, 0, 0, 0, 0.009);
    k.box('poly', F.gummi, 0.11, 0.024, D - 0.04, s * 0.34, 0.012, 0, 0, 0, 0, 0.005);
    // umlaufender Alurahmen
    k.box('stahl', F.alu, W + 0.008, 0.03, 0.02, 0, H - 0.017, s * (D / 2 - 0.006), 0, 0, 0, 0.004);
    k.box('stahl', F.alu, 0.02, 0.03, D + 0.008, s * (W / 2 - 0.006), H - 0.017, 0, 0, 0, 0, 0.004);
    // Klappgriffe in Griffmulden
    k.box('lack', 0x24262a, 0.008, 0.12, 0.19, s * (W / 2 + 0.002), 0.2, 0, 0, 0, 0, 0.003);
    k.riemen('stahl', 0x808281, [[s * (W / 2 + 0.012), 0.235, -0.07], [s * (W / 2 + 0.018), 0.18, -0.07], [s * (W / 2 + 0.02), 0.165, -0.055], [s * (W / 2 + 0.02), 0.165, 0.055], [s * (W / 2 + 0.018), 0.18, 0.07], [s * (W / 2 + 0.012), 0.235, 0.07]], 0.011, 0.011, [1, 0, 0]);
    k.cyl('poly', F.gummi, 0.013, 0.013, 0.1, s * (W / 2 + 0.02), 0.165, 0, 12, Math.PI / 2);
    // Eckbeschläge
    for (const z of [-1, 1]) for (const y of [0.045, H - 0.06]) { k.box('stahl', 0x8e908f, 0.075, 0.07, 0.006, s * (W / 2 - 0.035), y, z * (D / 2 - 0.007), 0, 0, 0, 0.002); k.box('stahl', 0x8e908f, 0.006, 0.07, 0.075, s * (W / 2 - 0.007), y, z * (D / 2 - 0.035), 0, 0, 0, 0.002);
      k.cyl('stahl', 0x66686a, 0.007, 0.006, 0.005, s * (W / 2 - 0.05), y, z * (D / 2 - 0.002), 8, Math.PI / 2); }
  }
  // Schaumstoffeinlage mit Fächern
  k.box('poly', 0x1b1c1d, W - 0.09, 0.03, D - 0.09, 0, 0.075, 0, 0, 0, 0, 0.006);
  for (const x of [-0.43, -0.12, 0.2, 0.43]) k.box('poly', 0x232426, 0.05, 0.2, D - 0.1, x, 0.17, 0, 0, 0, 0, 0.008);
  for (const z of [-0.255, 0.255, 0.02]) k.box('poly', 0x232426, W - 0.1, 0.2, 0.05, 0, 0.17, z, 0, 0, 0, 0.008);
  k.kissen('stoff', F.coyote, 0.24, 0.12, 0.17, 0.04, 0.17, 0.14, { saat: 3 }); k.kissen('stoff', F.oliv, 0.24, 0.12, 0.17, -0.28, 0.17, -0.12, { saat: 5 });
  k.box('karton', F.karton, 0.16, 0.12, 0.17, 0.32, 0.16, 0.14, 0, 0.06);
  for (const x of [-0.28, 0.28]) verschluss(k, x, H - 0.05, D / 2 + 0.005, 0.075);
  // Statuslampe mit Schutzbügel, Druckausgleichsventil, Zahlenschloss
  k.box('lack', 0x1c1d1f, 0.15, 0.062, 0.016, 0, H - 0.075, D / 2 + 0.002, 0, 0, 0, 0.004);
  k.dreh('stahl', 0x6e7070, [[0.017, -0.006], [0.017, 0.008], [0.012, 0.01]], -0.042, H - 0.075, D / 2 + 0.01, 16, Math.PI / 2);
  k.kugel('glut', 0xffb04a, 0.011, 1, 1, 0.7, -0.042, H - 0.075, D / 2 + 0.016);
  for (let i = 0; i < 3; i++) k.cyl('stahl', F.alu, 0.009, 0.009, 0.011, 0.008 + i * 0.02, H - 0.075, D / 2 + 0.012, 14, 0, 0, Math.PI / 2);
  k.cyl('poly', F.schwarz, 0.018, 0.016, 0.012, 0.42, 0.1, D / 2 + 0.008, 6, Math.PI / 2);
  k.druck('truhe', 0.32, 0, 0.165, D / 2 - 0.0095, 0, 0, 0, 0xcfc9ae); k.druck('nr', 0.13, 0.317, 0.18, D / 2 - 0.0095, 0, 0, 0, 0xcfc9ae);
  k.druck('truhe', 0.32, 0, 0.165, -D / 2 + 0.0095, 0, Math.PI, 0, 0xcfc9ae);
  k.into(g);

  const lid = new THREE.Group(); lid.name = 'Deckel'; lid.position.set(0, H + 0.015, -D / 2); g.add(lid);
  const L = bausatz(ctx); L.frame(lage(0, 0, D / 2));
  L.box('poly', C, W - 0.02, 0.04, D - 0.02, 0, LH - 0.025, 0, 0, 0, 0, 0.014);
  for (const s of [-1, 1]) {
    L.box('poly', C, W - 0.02, LH - 0.02, 0.035, 0, LH / 2 - 0.002, s * (D / 2 - 0.028), 0, 0, 0, 0.014); L.box('poly', C, 0.035, LH - 0.02, D - 0.02, s * (W / 2 - 0.028), LH / 2 - 0.002, 0, 0, 0, 0, 0.014);
    L.box('stahl', F.alu, W + 0.008, 0.026, 0.02, 0, 0.001, s * (D / 2 - 0.006), 0, 0, 0, 0.004); L.box('stahl', F.alu, 0.02, 0.026, D + 0.008, s * (W / 2 - 0.006), 0.001, 0, 0, 0, 0, 0.004);
    for (const x of [-0.43, -0.205, 0.205, 0.43]) L.box('poly', C, 0.07, LH - 0.05, 0.022, x, LH / 2 + 0.005, s * (D / 2 - 0.006), 0, 0, 0, 0.009);
    for (const z of [-0.2, 0.2]) L.box('poly', C, 0.022, LH - 0.05, 0.07, s * (W / 2 - 0.006), LH / 2 + 0.005, z, 0, 0, 0, 0.009);
    for (const z of [-1, 1]) { L.box('stahl', 0x8e908f, 0.09, 0.008, 0.09, s * (W / 2 - 0.05), LH - 0.004, z * (D / 2 - 0.05), 0, 0, 0, 0.003); for (const q of [0.03, 0.07]) L.cyl('stahl', 0x66686a, 0.006, 0.005, 0.004, s * (W / 2 - q), LH + 0.002, z * (D / 2 - 0.05), 8); }
    L.box('stahl', F.alu, 0.05, 0.034, 0.01, s * 0.28, 0.016, D / 2 + 0.008, 0, 0, 0, 0.003);
    L.cyl('stahl', 0x707272, 0.009, 0.009, 0.14, s * 0.3, -0.004, -D / 2 - 0.004, 10, 0, 0, Math.PI / 2);
  }
  // Stapelrippen, Noppenschaum innen, Aufdruck, Reflexstreifen
  for (const x of [-0.3, -0.1, 0.1, 0.3]) L.box('poly', C, 0.06, 0.018, D - 0.2, x, LH - 0.002, 0, 0, 0, 0, 0.007);
  L.box('poly', 0x1f2022, W - 0.09, 0.05, D - 0.09, 0, LH - 0.065, 0, 0, 0, 0, 0.01);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) L.put('poly', 0x232426, new THREE.ConeGeometry(0.048, 0.035, 6), -0.38 + i * 0.108, LH - 0.105, -0.21 + j * 0.105, Math.PI);
  L.druck('nr', 0.15, 0, LH + 0.0002, 0.262, -Math.PI / 2, 0, 0, 0xcfc9ae); L.druck('warn', 0.2, 0, 0.1, D / 2 - 0.0095);
  L.into(lid);
  g.userData = { name: 'Schatztruhe', footprint: 0, lid };
  return g;
}

// ---------------------------------------------------------------------------
// 2. Munitionskiste aus gepresstem Stahlblech
// ---------------------------------------------------------------------------
export function buildAmmoCrate(ctx) {
  const { THREE } = ctx, g = new THREE.Group(), k = bausatz(ctx), W = 0.7, D = 0.4, H = 0.3, C = 0x4e4a31, CD = 0x3d3a28, S = 0xd1b962;
  k.box('lack', C, W - 0.02, 0.02, D - 0.02, 0, 0.022, 0, 0, 0, 0, 0.004);
  for (const s of [-1, 1]) {
    k.box('lack', C, W, H - 0.02, 0.012, 0, H / 2, s * (D / 2 - 0.008), 0, 0, 0, 0.004); k.box('lack', C, 0.012, H - 0.02, D, s * (W / 2 - 0.008), H / 2, 0, 0, 0, 0, 0.004);
    // gepresste Sicken
    for (const y of [0.052, 0.25]) k.box('lack', C, W - 0.08, 0.02, 0.012, 0, y, s * (D / 2), 0, 0, 0, 0.0055);
    for (const y of [0.052, 0.25]) k.box('lack', C, 0.012, 0.02, D - 0.08, s * (W / 2), y, 0, 0, 0, 0, 0.0055);
    k.box('lack', CD, W + 0.012, 0.022, 0.018, 0, H - 0.012, s * (D / 2 - 0.002), 0, 0, 0, 0.005); k.box('lack', CD, 0.018, 0.022, D + 0.012, s * (W / 2 - 0.002), H - 0.012, 0, 0, 0, 0, 0.005);
    k.box('lack', CD, 0.05, 0.014, D + 0.004, s * 0.25, 0.007, 0, 0, 0, 0, 0.004);
    for (const z of [-1, 1]) k.box('lack', CD, 0.03, H - 0.02, 0.03, s * (W / 2 - 0.009), H / 2, z * (D / 2 - 0.009), 0, 0, 0, 0.006);
    // Klappgriff
    for (const z of [-0.075, 0.075]) { k.box('lack', CD, 0.012, 0.035, 0.028, s * (W / 2 + 0.004), 0.195, z, 0, 0, 0, 0.003); k.cyl('stahl', 0x7a7c7a, 0.0045, 0.0045, 0.006, s * (W / 2 + 0.011), 0.202, z, 8, 0, 0, Math.PI / 2); }
    k.rohr('stahl', 0x6c6f6a, [[s * (W / 2 + 0.011), 0.195, -0.075], [s * (W / 2 + 0.015), 0.15, -0.073], [s * (W / 2 + 0.018), 0.132, -0.05], [s * (W / 2 + 0.018), 0.13, 0], [s * (W / 2 + 0.018), 0.132, 0.05], [s * (W / 2 + 0.015), 0.15, 0.073], [s * (W / 2 + 0.011), 0.195, 0.075]], 0.006, 8);
    k.druck('kiste', 0.4, 0, 0.15, s * (D / 2 - 0.0018), 0, s > 0 ? 0 : Math.PI, 0, S); 
  }
  // Inhalt: Kartons und Stahlkassetten
  for (let i = 0; i < 4; i++) { k.box('karton', i % 2 ? F.karton : 0x8f7650, 0.145, 0.2, 0.165, -0.245 + i * 0.15, 0.135, 0.09); k.druck(i % 2 ? 'k762' : 'k9', 0.12, -0.245 + i * 0.15, 0.2355, 0.09, -Math.PI / 2); }
  for (let i = 0; i < 2; i++) { k.box('lack', 0x56522f, 0.3, 0.19, 0.15, -0.16 + i * 0.32, 0.13, -0.09, 0, 0, 0, 0.006); k.riemen('stahl', 0x73766f, [[-0.22 + i * 0.32, 0.226, -0.09], [-0.22 + i * 0.32, 0.24, -0.09], [-0.1 + i * 0.32, 0.24, -0.09], [-0.1 + i * 0.32, 0.226, -0.09]], 0.018, 0.003, [0, 0, 1], false); }
  for (const x of [-0.22, 0.22]) verschluss(k, x, H - 0.045, D / 2 + 0.007, 0.055);
  k.into(g);

  const lid = new THREE.Group(); lid.name = 'Deckel'; lid.position.set(0, H, -D / 2); g.add(lid);
  const L = bausatz(ctx); L.frame(lage(0, 0, D / 2));
  L.box('lack', C, W + 0.012, 0.012, D + 0.012, 0, 0.044, 0, 0, 0, 0, 0.005);
  L.box('lack', C, W - 0.12, 0.012, D - 0.12, 0, 0.052, 0, 0, 0, 0, 0.0055);
  for (const s of [-1, 1]) { L.box('lack', C, W + 0.016, 0.044, 0.01, 0, 0.024, s * (D / 2 + 0.005), 0, 0, 0, 0.004); L.box('lack', C, 0.01, 0.044, D + 0.016, s * (W / 2 + 0.005), 0.024, 0, 0, 0, 0, 0.004);
    L.box('stahl', 0x8a8c8a, 0.036, 0.026, 0.008, s * 0.22, 0.012, D / 2 + 0.013, 0, 0, 0, 0.0025); L.cyl('stahl', 0x656765, 0.008, 0.008, 0.11, s * 0.2, 0.004, -D / 2 - 0.01, 10, 0, 0, Math.PI / 2);
    L.box('stahl', 0x73766f, 0.02, 0.02, 0.026, s * 0.09, 0.066, 0, 0, 0, 0, 0.003); }
  L.cyl('stahl', 0x73766f, 0.007, 0.007, 0.2, 0, 0.074, 0, 10, 0, 0, Math.PI / 2);
  L.box('poly', F.gummi, W - 0.03, 0.006, D - 0.03, 0, 0.034, 0, 0, 0, 0, 0.002);
  L.druck('nr', 0.13, -0.2, 0.0585, 0.09, -Math.PI / 2, 0, 0, S); L.druck('kiste', 0.24, 0.14, 0.0585, 0.09, -Math.PI / 2, 0, 0, S);
  L.into(lid);
  g.userData = { name: 'Munitionskiste', footprint: 0, lid };
  return g;
}

// ---------------------------------------------------------------------------
// 3. Munition (Bodenbeute)
// ---------------------------------------------------------------------------
/** Faltschachtel mit Etikett auf Deckel und Front, Mitte der Grundfläche bei (x,y,z). */
function karton(k, name, farbe, w, h, d, x, y, z, ry = 0, rx = 0) {
  k.frame(lage(x, y, z, rx, ry)); k.box('karton', farbe, w, h, d, 0, h / 2, 0, 0, 0, 0, 0.0018);
  k.box('karton', farbe, w * 0.998, 0.0012, d * 0.5, 0, h + 0.0004, d * 0.249, 0, 0, 0, 0); // Lasche
  const q = 200 / 320, bw = Math.min(w * 0.94, h * 0.94 / q); k.druck(name, bw, -(w - bw) / 2 + w * 0.03, h / 2, d / 2 + 0.0004); k.druck(name, Math.min(w * 0.9, d * 0.9 / q), 0, h + 0.0014, 0, -Math.PI / 2); k.frame(null);
}
const lose = (k, typ, liste) => { for (const [x, z, a, r = 0.005] of liste) k.patrone(typ, x, r, z, Math.PI / 2, 0, a); };

/** Offene Schachtel mit Patronen im Kunststoffeinsatz (Böden oben). */
function einsatz(k, typ, nx, nz, t, x, y, z, ry, farbe, name, kf) {
  const w = nx * t + 0.006, d = nz * t + 0.006, h = 0.024; k.frame(lage(x, y, z, 0, ry));
  k.box('karton', kf, w + 0.004, h, d + 0.004, 0, h / 2, 0, 0, 0, 0, 0.0015); k.box('poly', farbe, w, 0.008, d, 0, h, 0, 0, 0, 0, 0.0015); k.druck(name, Math.min(0.036, w * 0.5), 0, h * 0.5, d / 2 + 0.0024);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i * 7 + j * 3) % 11 !== 5) k.dreh('stahl', F.messing, [[t * 0.42, 0], [t * 0.42, 0.0045], [t * 0.4, 0.005], [t * 0.17, 0.005], [t * 0.17, 0.0046], [0, 0.0046]], (i - (nx - 1) / 2) * t, h + 0.0035, (j - (nz - 1) / 2) * t, 9);
  k.box('karton', kf, w + 0.003, 0.0014, 0.05, 0, h + 0.02, -d / 2 - 0.014, 0.95, 0, 0, 0); k.frame(null);
}

export function buildAmmo9mm(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx);
  karton(k, 'k9', 0xa3845b, 0.112, 0.042, 0.075, -0.058, 0, -0.028, 0.08); karton(k, 'k9', 0xa3845b, 0.112, 0.042, 0.075, -0.05, 0.042, -0.03, -0.16); karton(k, 'k9', 0xa3845b, 0.112, 0.042, 0.075, 0.064, 0, -0.036, -0.1);
  einsatz(k, '9mm', 9, 5, 0.0118, 0.052, 0, 0.05, 0.2, 0x2c2e31, 'k9', 0xa3845b); lose(k, '9mm', [[-0.062, 0.052, 0.4], [-0.045, 0.074, 2.3], [-0.088, 0.066, -0.9], [-0.03, 0.046, 1.7]]);
  k.into(g); g.userData = { name: '9-mm-Munition', footprint: 0, ammo: '9mm' }; return g;
}
export function buildAmmo12g(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx), n = 4, t = 0.0215, w = n * t + 0.006, x0 = -0.045, z0 = -0.02;
  // offene Schachtel mit stehenden Patronen
  k.box('karton', 0x5f1c18, w, 0.004, w, x0, 0.002, z0, 0, 0, 0, 0.001); for (const s of [-1, 1]) { k.box('karton', 0x6b1f1a, w, 0.06, 0.0018, x0, 0.03, z0 + s * w / 2, 0, 0, 0, 0); k.box('karton', 0x6b1f1a, 0.0018, 0.06, w, x0 + s * w / 2, 0.03, z0, 0, 0, 0, 0); }
  k.box('karton', 0x6b1f1a, w, 0.0016, 0.085, x0, 0.092, z0 - w / 2 - 0.02, 1.12, 0, 0, 0); k.druck('k12', 0.086, x0, 0.03, z0 + w / 2 + 0.0014);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i + j < 6) k.schrotpatrone(x0 + (i - 1.5) * t, i % 2 ? 0.069 + 0.004 : 0.071, z0 + (j - 1.5) * t, Math.PI, 0, 0);
  karton(k, 'k12', 0x6b1f1a, 0.1, 0.066, 0.092, 0.066, 0, -0.034, -0.22);
  for (const [x, z, a] of [[0.03, 0.062, 1.9], [0.012, 0.085, 1.2], [-0.075, 0.075, -0.5], [0.094, 0.058, 0.5]]) k.schrotpatrone(x, 0.011, z, Math.PI / 2, 0, a);
  k.into(g); g.userData = { name: 'Schrotpatronen 12er', footprint: 0, ammo: '12g' }; return g;
}
/** Stahlkassette mit Bügelverschluss, Mitte der Grundfläche im Ursprung des Rahmens. */
function kassette(k, W, H, D, C, name, deckel = true) {
  const CD = 0x423f2a, S = 0xd1b962;
  if (deckel) k.box('lack', C, W, H - 0.02, D, 0, (H - 0.02) / 2, 0, 0, 0, 0, 0.007);
  else { k.box('lack', C, W, 0.004, D, 0, 0.004, 0, 0, 0, 0, 0.001); for (const s of [-1, 1]) { k.box('lack', C, W, H - 0.02, 0.003, 0, (H - 0.02) / 2, s * (D / 2 - 0.0015), 0, 0, 0, 0.0012); k.box('lack', C, 0.003, H - 0.02, D, s * (W / 2 - 0.0015), (H - 0.02) / 2, 0, 0, 0, 0, 0.0012); } }
  for (const s of [-1, 1]) { k.box('lack', C, W - 0.05, 0.007, 0.006, 0, 0.02, s * D / 2, 0, 0, 0, 0.0028); k.box('lack', C, W - 0.05, 0.007, 0.006, 0, H - 0.042, s * D / 2, 0, 0, 0, 0.0028); k.druck(name, Math.min(W * 0.74, (H - 0.07) / 0.45), 0, H * 0.43, s * (D / 2 + 0.0006), 0, s > 0 ? 0 : Math.PI, 0, S); }
  k.box('lack', CD, 0.006, 0.05, 0.05, W / 2 + 0.004, H - 0.05, 0, 0, 0, 0, 0.002); k.box('stahl', 0x6d7068, 0.005, 0.07, 0.034, W / 2 + 0.01, H - 0.04, 0, 0, 0, 0.06, 0.002); k.torus('stahl', 0x7c7f78, 0.014, 0.0022, W / 2 + 0.013, H - 0.072, 0, 0, Math.PI / 2, 0, Math.PI, 12);
  k.cyl('stahl', 0x6d7068, 0.004, 0.004, D * 0.9, -W / 2 - 0.004, H - 0.02, 0, 8, Math.PI / 2);
  k.frame(k.deckelRahmen ?? k.grund); k.box('lack', C, W + 0.01, 0.022, D + 0.01, 0, H - 0.011, 0, 0, 0, 0, 0.005); k.box('lack', C, W - 0.05, 0.004, D - 0.04, 0, H + 0.0015, 0, 0, 0, 0, 0.0018);
  for (const s of [-1, 1]) k.box('stahl', 0x6d7068, 0.012, 0.012, 0.024, s * 0.055, H + 0.007, 0, 0, 0, 0, 0.002);
  k.riemen('stahl', 0x6d7068, [[-0.055, H + 0.008, 0], [-0.045, H + 0.02, 0], [0.045, H + 0.02, 0], [0.055, H + 0.008, 0]], 0.018, 0.003, [0, 0, 1]);
  k.frame(k.grund);
}
export function buildAmmo556(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx); k.frame(k.grund = lage(0, 0, -0.02, 0, 0.05)); kassette(k, 0.25, 0.155, 0.115, 0x54502f, 's556'); k.frame(null);
  // zwei Ladestreifen zu je zehn Patronen davor
  for (const [x, z, a] of [[-0.05, 0.066, 0.1], [0.07, 0.072, -0.28]]) { k.frame(lage(x, 0.005, z, 0, a)); k.box('stahl', 0x5d5f5c, 0.102, 0.0016, 0.007, 0, -0.0035, -0.026, 0, 0, 0, 0.0005); k.box('stahl', 0x5d5f5c, 0.102, 0.006, 0.0012, 0, 0, -0.0295, 0, 0, 0, 0.0005); for (let i = 0; i < 10; i++) k.patrone('556', -0.045 + i * 0.01, 0, -0.028, Math.PI / 2, 0, 0, i % 5 ? undefined : 0x3f7a3a); }
  k.into(g); g.userData = { name: '5,56-mm-Munition', footprint: 0, ammo: '556' }; return g;
}
export function buildAmmo762(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx), H = 0.14; k.grund = lage(-0.01, 0, -0.03); k.deckelRahmen = k.grund.clone().multiply(lage(-0.115, H, 0, 0, 0, 1.75)).multiply(lage(0.115, -H, 0));
  k.frame(k.grund); kassette(k, 0.23, H, 0.12, 0x6a5f3f, 's762', false); k.frame(null);
  // Gurt: aus der Kassette über den Rand nach vorn auf den Boden
  const T = ctx.THREE, weg = new T.CatmullRomCurve3([[-0.08, 0.1, -0.03], [-0.03, 0.122, -0.034], [0.03, 0.118, -0.03], [0.085, 0.143, -0.03], [0.128, 0.128, -0.026], [0.137, 0.07, -0.012], [0.13, 0.015, 0.008], [0.1, 0.0075, 0.03], [0.05, 0.0075, 0.05], [0, 0.0075, 0.062], [-0.06, 0.0075, 0.066]].map(p => new T.Vector3(...p)));
  const n = Math.floor(weg.getLength() / 0.0142), hoch = new T.Vector3(0, 1, 0), t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), m = new T.Matrix4();
  for (let i = 0; i <= n; i++) { const p = weg.getPointAt(i / n); weg.getTangentAt(i / n, t); a.set(0.15, 0, 1); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(a, t); m.makeBasis(t, a, b.clone()); if (m.determinant() < 0) m.makeBasis(t, a, b.negate()); m.setPosition(p.addScaledVector(a, -0.034)); k.frame(m.clone());
    k.patrone('762', 0, 0, 0, 0, 0, 0, i % 5 ? undefined : 0x9c4a2a, 8); k.dreh('stahl', 0x3e4042, [[0.0067, 0.014], [0.0067, 0.036]], 0, 0, 0, 8); k.box('stahl', 0x3e4042, 0.009, 0.008, 0.0012, 0.007, 0.025, 0.0062, 0, 0, 0, 0); }
  k.frame(null); k.into(g); g.userData = { name: '7,62-mm-Munition', footprint: 0, ammo: '762' }; return g;
}
export function buildAmmo44(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx);
  karton(k, 'k44', 0x25272a, 0.135, 0.05, 0.09, -0.03, 0, -0.03, 0.12); einsatz(k, '44', 6, 4, 0.0138, 0.076, 0, -0.004, -0.35, 0x3a1b16, 'k44', 0x25272a);
  // Schnelllader: sechs Patronen im Kreis
  for (const [x, z, kipp] of [[-0.07, 0.066, 0], [0.004, 0.078, 1]]) { k.frame(kipp ? lage(x, 0.0165, z, Math.PI / 2, 0, 0.7) : lage(x, 0, z)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.patrone('44', Math.sin(a) * 0.0105, kipp ? 0.012 : 0.041, Math.cos(a) * 0.0105, kipp ? 0 : Math.PI, 0, 0); } const y = kipp ? 0.007 : 0.044; k.cyl('poly', F.schwarz, 0.0168, 0.0168, 0.012, 0, y, 0, 18); k.cyl('stahl', 0x7b7d7d, 0.007, 0.0075, 0.012, 0, y + (kipp ? -0.011 : 0.011), 0, 12); }
  k.frame(null); lose(k, '44', [[0.055, 0.07, 0.8, 0.0058], [0.082, 0.062, -0.4, 0.0058], [0.04, 0.05, 2.2, 0.0058]]);
  k.into(g); g.userData = { name: '.44-Munition', footprint: 0, ammo: '44' }; return g;
}
export function buildAmmo300(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx), C = 0x3b4234, x0 = 0.05, z0 = -0.02;
  // Klappbox aus Kunststoff mit Einzelfächern
  k.box('poly', C, 0.17, 0.06, 0.1, x0, 0.03, z0, 0, 0, 0, 0.005); k.box('poly', 0x2b3027, 0.158, 0.01, 0.088, x0, 0.058, z0, 0, 0, 0, 0.002);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = x0 - 0.066 + i * 0.022, z = z0 - 0.033 + j * 0.022; if (i > 4 && j > 1) k.dreh('poly', 0x101110, [[0.0085, 0.0636], [0, 0.0636]], x, 0, z, 10); else k.patrone('300', x, 0.007, z, 0, 0, 0, 0x2f4a78, 8); }
  k.box('poly', C, 0.17, 0.1, 0.012, x0, 0.105, z0 - 0.063, -0.22, 0, 0, 0.004); for (const s of [-1, 1]) k.box('poly', C, 0.008, 0.095, 0.03, x0 + s * 0.081, 0.103, z0 - 0.045, -0.22, 0, 0, 0.002); k.cyl('stahl', 0x73767a, 0.003, 0.003, 0.15, x0, 0.058, z0 - 0.053, 8, 0, 0, Math.PI / 2);
  k.box('poly', F.schwarz, 0.026, 0.02, 0.006, x0, 0.05, z0 + 0.052, 0, 0, 0, 0.002); k.druck('k300', 0.07, x0 - 0.045, 0.029, z0 + 0.0508);
  karton(k, 'k300', 0xcfc9b6, 0.1, 0.034, 0.078, -0.105, 0, -0.03, 0.3); karton(k, 'k300', 0xcfc9b6, 0.1, 0.034, 0.078, -0.1, 0.034, -0.026, 0.12);
  for (const [x, z, a] of [[-0.1, 0.05, 1.5], [-0.09, 0.07, 1.35], [0.04, 0.066, 1.72]]) k.patrone('300', x, 0.0067, z, Math.PI / 2, 0, -a, 0x2f4a78);
  k.into(g); g.userData = { name: '.300-Munition', footprint: 0, ammo: '300' }; return g;
}
export function buildAmmoCell(ctx) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx), LED = 0x59d8e6;
  const zelle = (x, z, ry, kipp) => {
    k.frame(kipp ? lage(x, 0.034, z, 0, ry, Math.PI / 2) : lage(x, 0, z, 0, ry)); const o = kipp ? -0.09 : 0;
    k.platte('poly', 0x2a2c2f, rundEck(0.1, 0.066, 0.012), 0.17, 0, 0.095 + o, 0, -Math.PI / 2, 0, 0, 0.003);
    for (const y of [0.012, 0.172]) k.platte('poly', 0x16171a, rundEck(0.108, 0.074, 0.014), 0.026, 0, y + o, 0, -Math.PI / 2, 0, 0, 0.004);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box('stahl', 0x6c7074, 0.003, 0.09, 0.005, s * 0.0505, 0.09 + o, -0.02 + i * 0.01, 0, 0, 0, 0.001);  // Kühlrippen
    k.cyl('stahl', 0x8b8e90, 0.017, 0.017, 0.014, -0.022, 0.19 + o, 0, 18); k.cyl('poly', 0x0e0f10, 0.013, 0.013, 0.004, -0.022, 0.1965 + o, 0, 16); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.cyl('stahl', F.messing, 0.0018, 0.0018, 0.005, -0.022 + Math.cos(a) * 0.007, 0.1985 + o, Math.sin(a) * 0.007, 6); }
    k.riemen('stoff', F.schwarz, [[0.008, 0.183 + o, 0], [0.012, 0.2 + o, 0], [0.028, 0.208 + o, 0], [0.043, 0.2 + o, 0], [0.047, 0.183 + o, 0]], 0.02, 0.0025, [0, 0, 1]);
    k.druck('zelle', 0.07, 0, 0.082 + o, 0.0336); k.box('poly', 0x0b0c0d, 0.062, 0.013, 0.003, 0, 0.139 + o, 0.0335, 0, 0, 0, 0.001); for (let i = 0; i < 5; i++) k.box(i < 4 ? 'glut' : 'poly', i < 4 ? LED : 0x202325, 0.008, 0.006, 0.0025, -0.022 + i * 0.011, 0.139 + o, 0.035, 0, 0, 0, 0);
  };
  zelle(-0.028, -0.024, 0.15, false); zelle(0.03, 0.055, -0.3, true);
  k.into(g); g.userData = { name: 'Energiezelle', footprint: 0, ammo: 'cell' }; return g;
}

// ---------------------------------------------------------------------------
// 4. Sanitätsmaterial (Bodenbeute): art = 'bandage' | 'tourniquet' | 'medkit' | 'supply'
// ---------------------------------------------------------------------------
export function buildMed(ctx, art) {
  const g = new ctx.THREE.Group(), k = bausatz(ctx), T = ctx.THREE;
  if (art === 'bandage') {
    // vakuumverpackter Druckverband und eine angebrochene Mullbinde
    k.kissen('stoff', 0x5b6040, 0.13, 0.036, 0.09, -0.045, 0.02, -0.02, { e: 0.3, falten: 0.0035, saat: 2, ry: 0.2, n: 26 }); k.frame(lage(-0.045, 0.02, -0.02, 0, 0.2)); for (const s of [-1, 1]) k.box('poly', 0x565b3c, 0.012, 0.0025, 0.094, s * 0.071, 0, 0, 0, 0, 0, 0.0008); k.druck('verband', 0.095, 0, 0.0218, 0, -Math.PI / 2); k.frame(null);
    k.dreh('stoff', 0xd8d3c4, [[0.007, -0.04], [0.031, -0.04], [0.032, -0.038], [0.032, 0.038], [0.031, 0.04], [0.007, 0.04], [0.007, -0.04]], 0.075, 0.032, 0.005, 26, 0, 0.35, Math.PI / 2); for (const r of [0.012, 0.018, 0.024, 0.029]) for (const s of [-1, 1]) k.torus('stoff', 0xb8b2a2, r, 0.0006, 0.075 + s * 0.0402 * Math.cos(0.35), 0.032, 0.005 - s * 0.0402 * Math.sin(0.35), 0, Math.PI / 2 + 0.35, 0, Math.PI * 2, 18);
    k.riemen('stoff', 0xdcd7c8, [[0.086, 0.0015, 0.036], [0.092, 0.002, 0.055], [0.1, 0.006, 0.07], [0.104, 0.002, 0.088], [0.108, 0.0015, 0.105]], 0.078, 0.0016, [Math.cos(0.35), 0, -Math.sin(0.35)]);
  } else if (art === 'tourniquet') {
    const R = 0.062, s = [0, 1, 0], p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2 * 1.08; p.push([Math.cos(a) * R * 1.15, 0.021, Math.sin(a) * (R - i * 0.0004) * 0.85]); }
    k.riemen('stoff', 0x1c1d1e, p, 0.038, 0.0032, s); k.riemen('stoff', 0x1c1d1e, [[0.068, 0.021, 0.02], [0.095, 0.02, 0.036], [0.12, 0.014, 0.03], [0.135, 0.008, 0.012]], 0.034, 0.003, s);
    k.box('poly', 0x232527, 0.095, 0.038, 0.006, 0, 0.021, 0.056, 0, 0, 0, 0.002); for (const x of [-0.03, 0.03]) k.torus('poly', 0x232527, 0.013, 0.003, x, 0.021, 0.064, 0, Math.PI / 2, 0, Math.PI * 1.5, 12);
    k.cyl('stahl', 0x55585b, 0.0046, 0.0046, 0.135, 0.004, 0.026, 0.068, 12, 0, 0, Math.PI / 2 + 0.12); for (const x of [-0.05, 0.057]) k.cyl('stahl', 0x606366, 0.0056, 0.0056, 0.012, x, 0.026 + (x - 0.004) * 0.12, 0.068, 12, 0, 0, Math.PI / 2 + 0.12);
    k.box('poly', 0x2a2c2e, 0.022, 0.04, 0.016, -0.078, 0.021, 0, 0, 0, 0, 0.003); k.druck('zeit', 0.026, 0.03, 0.021, 0.0594 + 0.0002); k.box('stoff', 0xd9d6ca, 0.03, 0.036, 0.0015, 0.03, 0.021, 0.0592, 0, 0, 0, 0);
  } else if (art === 'supply') {
    // Einmannpaket: Schutzplatte und Verpflegungsbeutel, mit Gurtband verschnürt
    const sh = new T.Shape(); sh.moveTo(-0.115, -0.09); sh.lineTo(0.115, -0.09); sh.lineTo(0.115, 0.045); sh.lineTo(0.07, 0.09); sh.lineTo(-0.07, 0.09); sh.lineTo(-0.115, 0.045);
    k.platte('poly', 0x24262a, sh, 0.022, 0, 0.012, 0, -Math.PI / 2, 0, 0, 0.004); k.kissen('stoff', 0x7a6846, 0.2, 0.062, 0.15, 0, 0.053, 0.004, { e: 0.28, falten: 0.005, saat: 4, n: 28 });
    for (const s of [-1, 1]) k.box('stoff', 0x6c5c3d, 0.012, 0.003, 0.15, s * 0.103, 0.05, 0.004, 0, 0, s * 0.2, 0.001);
    k.druck('vorrat', 0.105, -0.028, 0.0868, 0.006, -Math.PI / 2); k.schlaufe('stoff', F.schwarz, 0.158, 0.083, 0.014, 0.022, 0.0022, 0.062, 0.044, 0.004, 0, Math.PI / 2); k.box('poly', 0x141516, 0.032, 0.007, 0.03, 0.062, 0.089, 0.03, 0, 0, 0, 0.002);
    k.cyl('glut', 0x63c7a0, 0.0035, 0.0035, 0.0025, 0.062, 0.0935, 0.03, 8);
  } else {
    // Sanitätstasche aus Cordura mit umlaufendem Reißverschluss
    k.kissen('stoff', 0x4c1512, 0.3, 0.115, 0.2, 0, 0.06, 0, { e: 0.2, falten: 0.004, saat: 6, n: 34 }); k.schlaufe('stoff', 0x18191a, 0.294, 0.194, 0.03, 0.012, 0.0035, 0, 0.064, 0, Math.PI / 2); k.schlaufe('stahl', 0x5a5c5e, 0.3, 0.2, 0.032, 0.003, 0.002, 0, 0.064, 0, Math.PI / 2); 
    for (const s of [-1, 1]) { k.riemen('stoff', 0x232425, [[s * 0.1, 0.012, 0.1], [s * 0.1, 0.05, 0.108], [s * 0.1, 0.1, 0.099], [s * 0.1, 0.119, 0.07], [s * 0.1, 0.12, 0], [s * 0.1, 0.119, -0.07], [s * 0.1, 0.1, -0.099], [s * 0.1, 0.03, -0.106]], 0.024, 0.0025); k.box('poly', 0x141516, 0.03, 0.028, 0.008, s * 0.1, 0.088, 0.108, -0.2, 0, 0, 0.0025); k.box('stahl', 0x8c8e8f, 0.005, 0.016, 0.003, s * 0.05, 0.056, 0.106, 0, 0, 0.2, 0.001); }
    k.riemen('stoff', 0x232425, [[-0.06, 0.119, 0], [-0.045, 0.142, 0], [0, 0.15, 0], [0.045, 0.142, 0], [0.06, 0.119, 0]], 0.026, 0.004, [0, 0, 1]); k.druck('kreuz', 0.058, 0, 0.1205, 0.056, -Math.PI / 2); k.druck('kreuz', 0.05, 0, 0.034, 0.1052, 0.12);
  }
  k.into(g); g.userData = { name: { bandage: 'Verband', tourniquet: 'Aderpresse', medkit: 'Medkit', supply: 'Versorgungspaket' }[art], footprint: 0 };
  return g;
}
