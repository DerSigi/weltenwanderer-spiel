// Fahrzeuge des Nahverkehrs in Eisenhafen: Hochbahnzug, Hafenfähre, Glasaufzug mit Schacht und Dachterrasse (eigenes Design, erfundene Namen).
// Aufbau wie stadtmoebel.js: fn(ctx) → Group, ctx.stufe 0 nah, 2 fern. Rümpfe sind ein Stück, ihre Türblätter stehen als Daten in userData:
//   halb [x, z] halbe Maße der Fläche, die mitnimmt · boden/dach Höhen · tueren [{ kasten, seite, blaetter: [[x0, x1, y0, y1, z0, z1, dx, dz]] }] (offen = um dx, dz verschoben)
// Bewegung und Kollision: world/nahverkehr.js. Lichter: Leuchtflächen aus neon.js, keine echten Lichtquellen.
import { start } from './stadtmoebel.js';
import { requisiten, alsStoff, BETON } from './baukasten.js';
import { STAHL, RAHMEN, WEISS, HAUSTYPEN } from './stadt.js';
import { einfarbig, ledStoff, netz } from './neon.js';

const lack = (c) => alsStoff(c, 'lack');
const PETROL = lack(0x1f5a63), CREME = lack(0xc9c1a8), DUNKEL = lack(0x23272a), GELB = lack(0xd0982a), SITZ = alsStoff(0x8a4b2c, 'holz'), NOPPEN = lack(0x34383b), RUMPF = lack(0x1c3a4c), ROT = lack(0x7d2a22), PLANKE = alsStoff(0x74604a, 'holz'), CHROM = lack(0xa7adb0);
let scheibe = null;
/** Glasscheiben: halten Spieler auf, Schüsse und Blicke gehen durch. kaesten [[x0, x1, y0, y1, z0, z1]] */
export function glas(K, kaesten, fest = true) {
  const { T } = K, P = [], N = []; for (const [x0, x1, y0, y1, z0, z1] of kaesten) { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  scheibe ??= new T.MeshStandardMaterial({ color: 0x9fc4cc, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.17, depthWrite: false });
  const m = new T.Mesh(g, scheibe); m.userData.optik = true; m.userData.durchschuss = fest; m.name = 'Glas'; K.g.add(m); return m;
}
export const licht = (K, farbe, hell, kaesten, art) => { if (K.S.modus === 'nur' || typeof document === 'undefined') return; for (const [x0, x1, y0, y1, z0, z1] of kaesten) { K.lichter ??= new Map(); const k = [farbe, hell, art].join(), l = K.lichter.get(k) || { farbe, hell, art, g: [] }; l.g.push(new K.T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); K.lichter.set(k, l); } };
export function lichterFertig(K, ctx) { if (ctx.nurKollision) return; for (const { farbe, hell, art, g } of K.lichter?.values() || []) netz(K, vereine(K.T, g), einfarbig(K.T, farbe, hell, art)); }
export function vereine(T, l) { const P = [], N = []; for (const q of l) { const g = q.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; }

// ---------- Hochbahn ----------
/** Zug aus zwei Wagen, 33,4 m. Türen auf +x, Ursprung auf dem Gleisdeck in der Mitte des Gleises. */
const BODEN = 0.95, BW = 1.5, DECKE = 3.2, DACH = 3.38, LZ = 16.7, TUERZ = [-14, -8.4, -2.8, 2.8, 8.4, 14], TB = 0.78;
export function buildBahn(ctx) {
  const K = start(ctx), { T, S } = K, D = 0.09; S.innen = [BW - 0.05, LZ - 0.05, BODEN - 0.02, DECKE + 0.01]; S.licht = 'gleich';
  K.kasten(-BW, BW, BODEN - 0.16, BODEN, -LZ, LZ, NOPPEN); K.kasten(-BW, BW, DECKE, DACH, -LZ, LZ, CREME); K.kasten(-1.2, 1.2, 0.28, BODEN - 0.16, -LZ + 0.5, LZ - 0.5, DUNKEL);
  for (const q of TUERZ) K.kasten(BW, 1.86, BODEN - 0.07, BODEN - 0.01, q - TB, q + TB, GELB); // Trittstufen bis zur Bahnsteigkante
  // Seitenwände: unten Blech, Fensterband, oben Blech
  const FE = [BODEN + 0.86, 2.72], felder = []; let u = -LZ; for (const q of TUERZ) { felder.push([u, q - TB]); u = q + TB; } felder.push([u, LZ]); const scheiben = [];
  for (const s of [1, -1]) {
    const [x0, x1] = s > 0 ? [BW - D, BW] : [-BW, -BW + D], teile = s > 0 ? felder : [[-LZ, LZ]];
    for (const [a, b] of teile) { K.kasten(x0, x1, BODEN, FE[0], a, b, CREME); K.kasten(x0, x1, FE[1], DECKE, a, b, CREME); }
    if (s > 0) for (const q of TUERZ) K.kasten(x0, x1, 2.98, DECKE, q - TB, q + TB, CREME);
    for (const [a, b] of felder) { for (const z of [a, b - 0.1]) K.kasten(x0, x1, FE[0], FE[1], z, z + 0.1, CREME); if (b - a > 3) K.kasten(x0, x1, FE[0], FE[1], (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, CREME); scheiben.push([(x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012, FE[0], FE[1], a + 0.1, b - 0.1]); }
    if (s < 0) for (const q of TUERZ) scheiben.push([(x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012, FE[0], FE[1], q - TB, q + TB]);
    K.optik(() => { const a = s > 0 ? BW : -BW - 0.012, b = a + 0.012; for (const [p, q] of teile) { K.kasten(a, b, BODEN + 0.1, BODEN + 0.52, p, q, PETROL); K.kasten(a, b, BODEN + 0.56, BODEN + 0.62, p, q, GELB); } });
  }
  // Stirnseiten: große Frontscheibe, Fahrgäste können hinausschauen
  for (const s of [1, -1]) { const [z0, z1] = s > 0 ? [LZ - 0.1, LZ] : [-LZ, -LZ + 0.1]; K.kasten(-BW, BW, BODEN, BODEN + 0.8, z0, z1, PETROL); K.kasten(-BW, BW, 2.78, DECKE, z0, z1, PETROL); for (const x of [-BW, BW - 0.14]) K.kasten(x, x + 0.14, BODEN + 0.8, 2.78, z0, z1, PETROL); scheiben.push([-BW + 0.14, BW - 0.14, BODEN + 0.8, 2.78, (z0 + z1) / 2 - 0.015, (z0 + z1) / 2 + 0.015]);
    K.optik(() => { const f = s * LZ; K.kasten(-1.35, 1.35, 0.3, BODEN, Math.min(f, f + s * 0.16), Math.max(f, f + s * 0.16), DUNKEL); K.kasten(-0.2, 0.2, 0.42, 0.68, Math.min(f, f + s * 0.42), Math.max(f, f + s * 0.42), STAHL); });
    licht(K, s > 0 ? 0xfff2d8 : 0xff3a2c, s > 0 ? 5 : 2.6, [[-1.28, -0.86, BODEN + 0.2, BODEN + 0.36, s * LZ - 0.02, s * LZ + 0.03], [0.86, 1.28, BODEN + 0.2, BODEN + 0.36, s * LZ - 0.02, s * LZ + 0.03]]); }
  K.nur(() => { for (const q of [-LZ + 0.6, LZ - 1.0]) K.kasten(-1.0, 1.0, BODEN, BODEN + 0.45, q, q + 0.4, SITZ); });
  // Bänke längs an der türlosen Seite, kurze Bänke zwischen den Türen
  const baenke = [[-1, -13.6, -9.2], [-1, -8.2, -3.6], [-1, -2.4, 2.4], [-1, 3.6, 8.2], [-1, 9.2, 13.6], ...[-11.2, -5.6, 0, 5.6, 11.2].map(q => [1, q - 1.6, q + 1.6])];
  for (const [s, a, b] of baenke) { const x = (p, q) => [Math.min(s * p, s * q), Math.max(s * p, s * q)]; K.nur(() => K.kasten(...x(0.98, BW - D), BODEN, BODEN + 0.45, a, b, SITZ));
    K.optik(() => { if (K.fern) return; K.kasten(...x(0.96, BW - D), BODEN + 0.4, BODEN + 0.46, a, b, SITZ); K.kasten(...x(BW - D - 0.05, BW - D), BODEN + 0.5, BODEN + 0.84, a, b, SITZ); K.kasten(...x(1.1, 1.35), BODEN, BODEN + 0.4, a + 0.15, a + 0.25, CHROM); K.kasten(...x(1.1, 1.35), BODEN, BODEN + 0.4, b - 0.25, b - 0.15, CHROM);
      for (const q of [a, b]) S.add(CHROM, new T.CylinderGeometry(0.018, 0.018, DECKE - BODEN - 0.4, 7).translate(s * 0.98, (DECKE + BODEN + 0.4) / 2, q)); }); }
  K.optik(() => { if (K.fern) return;
    for (const q of [-LZ + 0.6, LZ - 1.0]) K.kasten(-1.0, 1.0, BODEN + 0.38, BODEN + 0.45, q, q + 0.4, SITZ);
    for (const x of [-0.62, 0.62]) { S.add(CHROM, new T.CylinderGeometry(0.016, 0.016, 2 * LZ - 2, 7).rotateX(Math.PI / 2).translate(x, 2.86, 0)); for (let z = -LZ + 1.6; z < LZ - 1; z += 0.85) { K.kasten(x - 0.012, x + 0.012, 2.6, 2.86, z - 0.02, z + 0.02, DUNKEL); S.add(GELB, new T.TorusGeometry(0.062, 0.011, 5, 12).rotateY(Math.PI / 2).translate(x, 2.54, z)); } }
    for (const q of TUERZ) S.add(CHROM, new T.CylinderGeometry(0.022, 0.022, DECKE - BODEN, 8).translate(0, (DECKE + BODEN) / 2, q)); // Haltestangen
    for (const q of [-0.4, -0.13, 0.13, 0.4]) { for (const x of [-BW - 0.03, BW - 0.1]) K.kasten(x, x + 0.13, BODEN - 0.1, DACH, q - 0.07, q + 0.07, DUNKEL); K.kasten(-BW - 0.03, BW + 0.03, DECKE - 0.05, DACH + 0.03, q - 0.07, q + 0.07, DUNKEL); } K.kasten(-BW + 0.02, BW - 0.02, DACH, DACH + 0.03, -0.32, 0.32, DUNKEL); // Faltenbalg
    for (const c of [-8.4, 8.4]) { for (const z of [-4.4, 4.4]) { K.kasten(-1.15, 1.15, 0.2, 0.5, c + z - 1.2, c + z + 1.2, STAHL); for (const w of [-0.8, 0.8]) for (const x of [-0.72, 0.72]) S.add(STAHL, new T.CylinderGeometry(0.29, 0.29, 0.12, 16).rotateZ(Math.PI / 2).translate(x, 0.4, c + z + w)); } K.kasten(-0.9, 0.9, DACH, DACH + 0.24, c - 1.6, c + 1.6, DUNKEL); for (let i = 0; i < 7; i++) K.kasten(-0.94, 0.94, DACH + 0.04, DACH + 0.2, c - 1.4 + i * 0.44, c - 1.36 + i * 0.44, STAHL); }
  });
  licht(K, 0xfff0d4, 1.5, [[-1.02, -0.9, DECKE - 0.03, DECKE - 0.005, -LZ + 0.6, LZ - 0.6], [0.9, 1.02, DECKE - 0.03, DECKE - 0.005, -LZ + 0.6, LZ - 0.6]]);
  licht(K, 0x35ffe0, 2.2, [[BW - 0.005, BW + 0.02, DACH - 0.1, DACH - 0.06, -LZ, LZ], [-BW - 0.02, -BW + 0.005, DACH - 0.1, DACH - 0.06, -LZ, LZ]]);
  glas(K, scheiben); lichterFertig(K, ctx);
  const tueren = TUERZ.map(q => ({ seite: 'a', kasten: [BW - D, BW, BODEN, 2.98, q - TB, q + TB], blaetter: [[BW - D + 0.01, BW - 0.01, BODEN + 0.01, 2.97, q - TB, q, 0, -TB + 0.05], [BW - D + 0.01, BW - 0.01, BODEN + 0.01, 2.97, q, q + TB, 0, TB - 0.05]] }));
  return K.fertig('Hochbahnzug', LZ, { halb: [1.86, LZ], boden: BODEN, dach: DACH, tueren, hoehe: 3.6, blatt: 'bahn',
    // Anzeigen: [x, y, z, Breite, Höhe, Drehung]
    anzeigen: [[0, 2.99, LZ + 0.012, 2.3, 0.3, 0], [0, 2.99, -LZ - 0.012, 2.3, 0.3, Math.PI], [0, 3.0, 5.7, 1.5, 0.2, Math.PI], [0, 3.0, -5.7, 1.5, 0.2, 0], [BW + 0.014, 2.96, 5.6, 1.7, 0.22, Math.PI / 2], [BW + 0.014, 2.96, -5.6, 1.7, 0.22, Math.PI / 2]] });
}

// ---------- Hafenfähre ----------
/** Doppelendfähre, 16 m; Pforte auf +x, Ursprung auf der Wasserlinie. */
const FY = 1.05, FX = 3.1, FZ = 8;
export function buildFaehre(ctx) {
  const K = start(ctx), { T, S } = K; S.innen = null;
  const umriss = (y0, y1, w, l, f) => { const s = new T.Shape(); [[-w * 0.55, -l], [w * 0.55, -l], [w, -l + 2.2], [w, l - 2.2], [w * 0.55, l], [-w * 0.55, l], [-w, l - 2.2], [-w, -l + 2.2]].forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); S.add(f, new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0)); };
  umriss(-0.9, 0.05, FX - 0.25, FZ - 0.4, ROT); umriss(0.05, FY - 0.08, FX, FZ, RUMPF); umriss(FY - 0.08, FY, FX - 0.02, FZ - 0.03, PLANKE); K.optik(() => umriss(0.62, 0.76, FX + 0.04, FZ + 0.04, WEISS));
  // Reling: Pfosten und drei Holme, Lücke für die Pforte
  const eck = [[-FX * 0.55, -FZ], [FX * 0.55, -FZ], [FX, -FZ + 2.2], [FX, -1.3], null, [FX, 1.3], [FX, FZ - 2.2], [FX * 0.55, FZ], [-FX * 0.55, FZ], [-FX, FZ - 2.2], [-FX, -FZ + 2.2], [-FX * 0.55, -FZ]].map(p => p && [p[0] * 0.975, p[1] * 0.99]);
  for (let i = 1; i < eck.length; i++) { const a = eck[i - 1], b = eck[i]; if (!a || !b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2];
    K.nur(() => S.setz(STAHL, new T.BoxGeometry(0.08, 1.05, l), [m[0], FY + 0.525, m[2]], [0, r, 0])); K.optik(() => { for (const y of [0.4, 0.72, 1.05]) S.setz(y > 1 ? PLANKE : WEISS, new T.BoxGeometry(y > 1 ? 0.11 : 0.035, y > 1 ? 0.05 : 0.035, l + 0.03), [m[0], FY + y, m[2]], [0, r, 0]); const n = Math.max(1, Math.round(l / 1.3)); for (let k = 0; k <= n; k++) K.kasten(a[0] + (b[0] - a[0]) * k / n - 0.025, a[0] + (b[0] - a[0]) * k / n + 0.025, FY, FY + 1.05, a[1] + (b[1] - a[1]) * k / n - 0.025, a[1] + (b[1] - a[1]) * k / n + 0.025, WEISS); }); }
  // Steuerhaus an der Westseite, Sonnendach auf Stützen, darauf Schornstein und Mast
  const H = [-2.75, -0.95, -1.5, 1.5], hy = FY + 2.5, sch = []; for (const [x0, x1, z0, z1] of [[H[0], H[1], H[2], H[2] + 0.08], [H[0], H[1], H[3] - 0.08, H[3]], [H[0], H[0] + 0.08, H[2], H[3]], [H[1] - 0.08, H[1], H[2], -0.5], [H[1] - 0.08, H[1], 0.5, H[3]]]) { K.kasten(x0, x1, FY, FY + 1.05, z0, z1, CREME); K.kasten(x0, x1, FY + 2.05, hy, z0, z1, CREME); sch.push([x0 + 0.03, x1 - 0.03, FY + 1.05, FY + 2.05, z0 + 0.03, z1 - 0.03]); } K.kasten(H[1] - 0.08, H[1], FY + 2.05, hy, -0.5, 0.5, CREME);
  for (const x of [H[0], H[1] - 0.09]) for (const z of [H[2], H[3] - 0.09]) K.kasten(x, x + 0.09, FY + 1.05, FY + 2.05, z, z + 0.09, CREME);
  K.kasten(-2.95, 2.95, hy, hy + 0.1, -5.4, 5.4, PETROL); for (const x of [-2.8, 2.8]) for (const z of [-5.2, -1.9, 1.9, 5.2]) K.kasten(x - 0.05, x + 0.05, FY, hy, z - 0.05, z + 0.05, WEISS);
  S.add(ROT, new T.CylinderGeometry(0.36, 0.42, 1.3, K.fern ? 8 : 16).translate(-1.85, hy + 0.7, 0)); K.optik(() => { S.add(DUNKEL, new T.CylinderGeometry(0.38, 0.38, 0.22, K.fern ? 8 : 16).translate(-1.85, hy + 1.38, 0)); K.kasten(-1.88, -1.82, hy + 1.2, hy + 3.4, 0.7, 0.76, WEISS); });
  for (const [x, z, q] of [[0.2, -3.9, 0], [0.2, 3.9, 0], [-1.9, -3.9, 0], [-1.9, 3.9, 0], [1.9, -4.4, 0], [1.9, 4.4, 0]]) { K.nur(() => K.kasten(x - 0.25, x + 0.25, FY, FY + 0.45, z - 0.9, z + 0.9, PLANKE)); K.optik(() => { if (K.fern) return; for (const o of [-0.16, 0, 0.16]) K.kasten(x + o - 0.065, x + o + 0.065, FY + 0.41, FY + 0.45, z - 0.9, z + 0.9, PLANKE); for (const o of [-0.7, 0.7]) K.kasten(x - 0.2, x + 0.2, FY, FY + 0.41, z + o - 0.03, z + o + 0.03, STAHL); }); }
  K.optik(() => { if (K.fern) return; const R = requisiten(ctx, S); K.kasten(H[0] + 0.1, H[0] + 0.55, FY, FY + 1.0, -0.8, 0.8, PLANKE); S.setz(PLANKE, new T.TorusGeometry(0.32, 0.03, 6, 20), [H[0] + 0.68, FY + 1.15, 0], [0, Math.PI / 2, 0]); for (let i = 0; i < 4; i++) S.setz(PLANKE, new T.BoxGeometry(0.03, 0.72, 0.03), [H[0] + 0.68, FY + 1.15, 0], [i * Math.PI / 4, 0, 0]);
    for (const [z, r] of [[-FZ + 2.6, 0], [FZ - 2.6, 0]]) S.setz(ROT, new T.TorusGeometry(0.3, 0.075, 8, 20), [-FX + 0.16, FY + 0.65, z], [0, Math.PI / 2, 0]); R.kiste?.(1.9, FY, 1.75, 0.3); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) S.setz(DUNKEL, new T.TorusGeometry(0.26, 0.09, 8, 16), [FX + 0.06, 0.55, s * (2 + i * 0.9)], [0, Math.PI / 2, 0]); });
  licht(K, 0xffd9a0, 2.2, [[-0.5, 0.5, hy - 0.03, hy - 0.005, -4.4, -4.25], [-0.5, 0.5, hy - 0.03, hy - 0.005, 4.25, 4.4], [1.4, 2.4, hy - 0.03, hy - 0.005, -0.08, 0.08]]);
  licht(K, 0x4aa6ff, 2.6, [[-2.97, 2.97, hy + 0.03, hy + 0.07, -5.42, -5.38], [-2.97, 2.97, hy + 0.03, hy + 0.07, 5.38, 5.42], [-2.97, -2.93, hy + 0.03, hy + 0.07, -5.4, 5.4], [2.93, 2.97, hy + 0.03, hy + 0.07, -5.4, 5.4]]);
  licht(K, 0xff2418, 4, [[-1.92, -1.78, hy + 3.4, hy + 3.54, 0.66, 0.8]], 'blink'); licht(K, 0x5dff7a, 3, [[FX - 0.2, FX - 0.06, FY + 1.1, FY + 1.22, 1.24, 1.36]]);
  glas(K, sch); lichterFertig(K, ctx);
  return K.fertig('Hafenfähre', FZ, { halb: [FX, FZ], boden: FY, dach: hy + 0.1, hoehe: 7, blatt: 'pforte', tueren: [{ seite: 'a', kasten: [FX - 0.12, FX - 0.02, FY, FY + 1.05, -1.3, 1.3], blaetter: [[FX - 0.11, FX - 0.03, FY + 0.08, FY + 1.05, -1.3, 0, 0, -1.25], [FX - 0.11, FX - 0.03, FY + 0.08, FY + 1.05, 0, 1.3, 0, 1.25]] }],
    anzeigen: [[3.0, hy - 0.2, 0, 2.6, 0.3, Math.PI / 2], [0, hy - 0.2, -5.44, 2.6, 0.3, Math.PI], [0, hy - 0.2, 5.44, 2.6, 0.3, 0]] });
}

// ---------- Glasaufzug ----------
const KI = 1.0, KA = 1.06, KH = 2.55, SB = 1.25, AT = 0.62; // Kabine innen, außen, Höhe; halbe Schachtbreite, halbe Türbreite
const paar = (z, y1, seite) => ({ seite, kasten: [-AT, AT, 0.06, y1, z - 0.03, z + 0.03], blaetter: [[-AT, 0, 0.07, y1 - 0.01, z - 0.02, z + 0.02, -AT + 0.05, 0], [0, AT, 0.07, y1 - 0.01, z - 0.02, z + 0.02, AT - 0.05, 0]] });
/** Kabine: Türen auf −z (unten, Hof) und +z (oben, Dach). Ursprung am Boden in der Schachtmitte. */
export function buildAufzug(ctx) {
  const K = start(ctx), sch = []; K.S.innen = [KI + 0.02, KI + 0.02, 0.05, KH]; K.S.licht = 'gleich';
  K.kasten(-KA, KA, 0, 0.06, -KA, KA, NOPPEN); K.kasten(-KA, KA, KH - 0.08, KH + 0.06, -KA, KA, DUNKEL);
  for (const s of [-1, 1]) { const [x0, x1] = s > 0 ? [KI, KA] : [-KA, -KI]; K.kasten(x0, x1, 0.06, 0.32, -KA, KA, CHROM); sch.push([(x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012, 0.32, KH - 0.08, -KA, KA]); for (const z of [-KA, KA - 0.07]) K.kasten(x0, x1, 0.32, KH - 0.08, z, z + 0.07, CHROM);
    for (const t of [-1, 1]) { const [z0, z1] = t > 0 ? [KI, KA] : [-KA, -KI]; K.kasten(Math.min(s * AT, s * KA), Math.max(s * AT, s * KA), 0.06, KH - 0.08, z0, z1, CHROM); } }
  for (const t of [-1, 1]) K.kasten(-AT, AT, 2.2, KH - 0.08, Math.min(t * KI, t * KA), Math.max(t * KI, t * KA), CHROM);
  K.optik(() => { if (K.fern) return; for (const s of [-1, 1]) K.S.add(CHROM, new K.T.CylinderGeometry(0.02, 0.02, 1.7, 8).rotateX(Math.PI / 2).translate(s * (KI - 0.07), 0.98, 0)); K.kasten(KI - 0.06, KI - 0.01, 1.05, 1.5, -0.14, 0.14, DUNKEL); K.kasten(-0.35, 0.35, KH + 0.06, KH + 0.3, -0.35, 0.35, STAHL); });
  licht(K, 0xfff0d4, 1.7, [[-0.7, 0.7, KH - 0.1, KH - 0.085, -0.5, -0.4], [-0.7, 0.7, KH - 0.1, KH - 0.085, 0.4, 0.5]]); licht(K, 0x5dff7a, 3, [[KI - 0.075, KI - 0.055, 1.36, 1.42, -0.04, 0.04]]); licht(K, 0xffc23d, 3, [[KI - 0.075, KI - 0.055, 1.16, 1.22, -0.04, 0.04]]);
  licht(K, 0x35ffe0, 2.4, [-KA, KA].flatMap(x => [[x - 0.02, x + 0.02, 0.0, 0.05, -KA, KA]])); glas(K, sch); lichterFertig(K, ctx);
  return K.fertig('Aufzug', 1.5, { halb: [KA, KA], boden: 0.06, dach: KH + 0.06, hoehe: KH, blatt: 'glas', tueren: [paar(-1.03, 2.2, 'a'), paar(1.03, 2.2, 'b')], schacht: [paar(-SB + 0.04, 2.3, 'a'), paar(SB - 0.04, 2.3, 'b')], anzeigen: [] });
}
export const TRITT = 0.95; // so hoch liegt der obere Halt über dem Dach, damit er über die Brüstung führt
/** Lage des Schachts an einem Haustyp: { x, z, hub, dach, terrasse: [x0, x1, z0, z1], kante } im Koordinatensystem des Hauses, sonst null. */
export function aufzugAn(typ) {
  const h = HAUSTYPEN[typ]; if (!h || h.skelett) return null; const { b, t, n, turm } = h, dachY = (h.sockel ?? 0.12) + n * (h.h ?? 3.4), seite = h.seite ?? 1, z = -t / 2 - SB - 0.12;
  if (!turm) return { x: -seite * (b / 2 - 2.6), z, dach: dachY, hub: dachY + TRITT, kante: -t / 2 + 0.3, terrasse: null };
  const [tb, tt, ts, tz = 0] = turm[0], y = Math.round((dachY + ts * 3.4) / 3.4) * 3.4, oben = turm[1]; const x = oben ? (oben[0] / 2 + tb / 2) / 2 : tb / 2 - 2.3;
  return { x: -seite * x, z, dach: y, hub: y + TRITT, kante: tz - tt / 2 + 0.25, terrasse: [-tb / 2, tb / 2, tz - tt / 2, tz + tt / 2] };
}
/** Schacht, Steg und Dachterrasse für einen Haustyp. Wird an dieselbe Stelle gesetzt wie das Haus. nr = Farbe der LED-Leisten. */
const schacht = (typ, nr) => (ctx) => {
  const K = start(ctx), { T, S } = K, A = aufzugAn(typ), { x: X, z: Z, hub: H, dach: Y, kante: k, terrasse: R } = A, oben = H + 3.1, x = (a, b) => [X + a, X + b], TIEF = 0.3;
  for (const a of [-1, 1]) for (const c of [-1, 1]) { const px = X + a * SB, pz = Z + c * SB; K.kasten(px - 0.07, px + 0.07, 0, oben, pz - 0.07, pz + 0.07, STAHL); }
  K.optik(() => { // Ringe je Stockwerk, Kreuzstreben an den Seiten
    for (let y = 3.0; y < oben; y += K.fern ? 6.8 : 3.4) { for (const c of [-1, 1]) { K.kasten(...x(-SB, SB), y, y + 0.09, Z + c * SB - 0.04, Z + c * SB + 0.04, STAHL); K.kasten(X + c * SB - 0.04, X + c * SB + 0.04, y, y + 0.09, Z - SB, Z + SB, STAHL); } if (K.nah && y + 3.4 < oben) for (const c of [-1, 1]) for (const r of [-1, 1]) S.setz(STAHL, new T.BoxGeometry(0.035, Math.hypot(3.4, 2 * SB), 0.035), [X + c * SB, y + 1.7, Z], [r * Math.atan2(2 * SB, 3.4), 0, 0]); }
    K.kasten(...x(-SB - 0.1, SB + 0.1), oben, oben + 0.3, Z - SB - 0.1, Z + SB + 0.1, DUNKEL); });
  K.kasten(...x(-SB, SB), oben, oben + 0.3, Z - SB, Z + SB, DUNKEL, 'nur');
  // Unten und oben geschlossene Seiten, dazwischen offen; Rahmen der Schachttüren
  const sch = []; for (const [y, t] of [[0, -1], [H, 1]]) { for (const a of [-1, 1]) sch.push([X + a * SB - 0.012, X + a * SB + 0.012, y + 0.05, y + 2.6, Z - SB, Z + SB]); sch.push([...x(-SB, SB), y + 0.05, y + 2.6, Z - t * SB - 0.012, Z - t * SB + 0.012]);
    const z0 = Z + t * SB - 0.05, z1 = z0 + 0.1; for (const a of [-1, 1]) K.kasten(X + Math.min(a * AT, a * SB), X + Math.max(a * AT, a * SB), y, y + 2.6, z0, z1, CHROM); K.kasten(...x(-AT, AT), y + 2.3, y + 2.6, z0, z1, CHROM);
    K.optik(() => { if (K.nah) K.kasten(...x(0.82, 1.0), y + 1.05, y + 1.3, t > 0 ? z1 : z0 - 0.04, t > 0 ? z1 + 0.04 : z0, DUNKEL); }); licht(K, 0x5dff7a, 3, [[X + 0.88, X + 0.94, y + 1.15, y + 1.21, t > 0 ? z1 + 0.04 : z0 - 0.055, t > 0 ? z1 + 0.055 : z0 - 0.04]]); licht(K, [0x35ffe0, 0xff4fb0, 0xffc23d][nr], 3, [[...x(-AT, AT), y + 2.62, y + 2.68, z0, z1 + (t > 0 ? 0.04 : 0)]]); }
  K.kasten(...x(-SB, SB), 0, 0.05, Z - SB - 1.0, Z + SB, NOPPEN); // Schwelle im Hof
  // Steg vom Schacht über die Brüstung, dann Stufen hinunter aufs Dach
  const s0 = Z + SB - 0.02, s1 = k + 0.9, n = 5, b = 1.05; K.kasten(...x(-b, b), H - 0.14, H + 0.05, Z + 1.09, s1, NOPPEN); for (let i = 1; i < n; i++) K.kasten(...x(-b, b), Y, H + 0.05 - i * (TRITT + 0.05) / n, s1 + (i - 1) * TIEF, s1 + i * TIEF, NOPPEN);
  const ende = s1 + (n - 1) * TIEF; for (const a of [-1, 1]) { K.nur(() => { K.kasten(X + a * b - 0.03, X + a * b + 0.03, H, H + 1.1, s0, s1, STAHL); K.kasten(X + a * b - 0.03, X + a * b + 0.03, Y, H + 0.6, s1, ende - 0.3, STAHL); });
    K.optik(() => { for (const y of [0.5, 1.05]) K.kasten(X + a * b - 0.025, X + a * b + 0.025, H + y, H + y + 0.05, s0, s1, CHROM); for (let q = s0 + 0.1; q < s1; q += 1.2) K.kasten(X + a * b - 0.02, X + a * b + 0.02, H, H + 1.05, q - 0.02, q + 0.02, CHROM); S.setz(CHROM, new T.BoxGeometry(0.05, 0.05, Math.hypot(TRITT, ende - s1)), [X + a * b, H + 0.6, (s1 + ende) / 2], [Math.atan2(TRITT, ende - s1), 0, 0]); }); }
  licht(K, [0x35ffe0, 0xff4fb0, 0xffc23d][nr], 2.6, [-1, 1].map(a => [X + a * b - 0.02, X + a * b + 0.02, H - 0.02, H + 0.02, s0, s1])); if (s1 - s0 > 4) for (const a of [-1, 1]) stuetze(K, [X + a * 0.8, H - 0.14, (s0 + k) / 2 + 1], [X + a * 0.8, H - 4, k - 0.25]);
  if (R) { // Terrasse: Geländer rundum mit Lücke am Steg, Bänke, Kübel, Fernrohre, rotes Warnlicht
    const [a0, a1, c0, c1] = R, g = (p0, p1, q0, q1) => { K.nur(() => K.kasten(p0, p1, Y, Y + 1.15, q0, q1, STAHL)); K.optik(() => { K.kasten(p0, p1, Y + 1.08, Y + 1.15, q0, q1, CHROM); }); licht(K, [0x35ffe0, 0xff4fb0, 0xffc23d][nr], 2.4, [[p0 + 0.02, p1 - 0.02, Y + 1.02, Y + 1.06, q0 + 0.02, q1 - 0.02]]); };
    g(a0, X - b, c0 - 0.06, c0 + 0.06); g(X + b, a1, c0 - 0.06, c0 + 0.06); g(a0, a1, c1 - 0.06, c1 + 0.06); for (const p of [a0, a1]) g(p - 0.06, p + 0.06, c0, c1);
    const m = Math.sign(X), rand = (a1 - 1.1) * m; for (const [px, pz, q] of [[-rand, c0 + 2.2, 1], [-rand, c1 - 2.2, 1], [rand, c1 - 1.9, 1]]) { K.nur(() => K.kasten(px - 0.28, px + 0.28, Y, Y + 0.46, pz - 0.9, pz + 0.9, PLANKE)); K.optik(() => { if (!K.fern) { for (const o of [-0.18, 0, 0.18]) K.kasten(px + o - 0.075, px + o + 0.075, Y + 0.42, Y + 0.46, pz - 0.9, pz + 0.9, PLANKE); for (const o of [-0.7, 0.7]) K.kasten(px - 0.22, px + 0.22, Y, Y + 0.42, pz + o - 0.04, pz + o + 0.04, STAHL); } }); }
    for (const px of [a0 * 0.55, 0, a1 * 0.55]) { K.nur(() => K.kasten(px - 0.12, px + 0.12, Y, Y + 1.3, c1 - 0.75, c1 - 0.5, STAHL)); K.optik(() => { if (K.fern) return; S.add(PETROL, new T.CylinderGeometry(0.05, 0.12, 1.15, 10).translate(px, Y + 0.57, c1 - 0.62)); S.setz(PETROL, new T.BoxGeometry(0.26, 0.2, 0.4), [px, Y + 1.27, c1 - 0.62], [0.08, 0, 0]); for (const o of [-0.07, 0.07]) S.setz(CHROM, new T.CylinderGeometry(0.05, 0.05, 0.12, 10).rotateX(Math.PI / 2), [px + o, Y + 1.25, c1 - 0.38], [0.08, 0, 0]); }); }
    licht(K, 0xff2418, 5, [[a0 - 0.1, a0 + 0.1, Y + 1.2, Y + 1.4, c1 - 0.1, c1 + 0.1], [a1 - 0.1, a1 + 0.1, Y + 1.2, Y + 1.4, c1 - 0.1, c1 + 0.1]], 'blink');
  }
  glas(K, sch); lichterFertig(K, ctx);
  if (!ctx.nurKollision && typeof document !== 'undefined') { const l = []; for (const a of [-1, 1]) l.push(new T.BoxGeometry(0.06, oben, 0.06).translate(X + a * (SB + 0.09), oben / 2, Z - SB - 0.05)); for (const g of l) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * oben / 12); netz(K, g, ledStoff(T, nr)); } } // Licht wandert den Schacht hinauf
  return K.fertig('Glasaufzug', Math.max(20, Math.abs(Z) + 4), { hoehe: oben, schattenlos: false });
};
function stuetze(K, a, b) { const T = K.T, A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), l = D.length(); K.optik(() => K.S.add(STAHL, new T.CylinderGeometry(0.06, 0.06, l, 6).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize())).translate(A.x, A.y, A.z))); }

/** Türblätter, die sich gemeinsam bewegen, als ein Modell: liste [[x0, x1, y0, y1, z0, z1]]; art: 'bahn' Blech mit Scheibe, 'glas' Aufzug, 'pforte' Gitter der Fähre. */
export function buildTuerblatt(ctx, liste, art) {
  const K = start(ctx), scheiben = []; K.S.innen = null; for (const b of liste) blatt(K, b, art, scheiben); if (scheiben.length) glas(K, scheiben, false); return K.fertig('Türblatt', 1);
}
function blatt(K, [x0, x1, y0, y1, z0, z1], art, scheiben) {
  const laengs = z1 - z0 > x1 - x0;
  const teil = (a0, a1, h0, h1, f) => { const L = laengs ? z1 - z0 : x1 - x0, u0 = laengs ? z0 : x0; laengs ? K.kasten(x0, x1, y0 + h0, y0 + h1, u0 + a0 * L, u0 + a1 * L, f) : K.kasten(u0 + a0 * L, u0 + a1 * L, y0 + h0, y0 + h1, z0, z1, f); }, H = y1 - y0;
  if (art === 'pforte') { teil(0, 1, H - 0.05, H, PLANKE); for (let i = 0; i <= 6; i++) teil(i / 6.2, i / 6.2 + 0.03, 0, H, WEISS); teil(0, 1, 0, 0.04, WEISS); teil(0, 1, H * 0.5, H * 0.5 + 0.3, GELB); return; }
  const r = art === 'bahn' ? [0.8, 0.12, 0.12] : [0.12, 0.06, 0.06]; teil(0, 1, 0, r[0], art === 'bahn' ? GELB : CHROM); teil(0, 1, H - 0.12, H, art === 'bahn' ? GELB : CHROM); teil(0, r[1], r[0], H - 0.12, art === 'bahn' ? GELB : CHROM); teil(1 - r[2], 1, r[0], H - 0.12, art === 'bahn' ? GELB : CHROM);
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; scheiben.push(laengs ? [mx - 0.008, mx + 0.008, y0 + r[0], y1 - 0.12, z0 + 0.05, z1 - 0.05] : [x0 + 0.05, x1 - 0.05, y0 + r[0], y1 - 0.12, mz - 0.008, mz + 0.008]);
}
/** Anzeigetafel am Bahnsteig: Kasten an zwei Stangen, die Schrift malt nahverkehrClient.js. */
/** Leuchtröhren unter den beiden Bahnsteigdächern, Ursprung in der Mitte des Bahnhofs auf Bahnsteighöhe. */
export function buildBahnsteiglicht(ctx) { const K = start(ctx), l = []; for (const s of [-1, 1]) for (let z = -17.5; z < 17; z += 5) l.push([s * 5.4 - 0.06, s * 5.4 + 0.06, 2.93, 2.98, z, z + 3.6]); licht(K, 0xfff0d4, 2.4, l); licht(K, 0x35ffe0, 2.4, [-1, 1].map(s => [s * 3.93 - 0.02, s * 3.93 + 0.02, 3.02, 3.08, -20, 20])); K.S.fertig(K.g); lichterFertig(K, ctx); K.g.userData = { name: 'Bahnsteiglicht', footprint: 20 }; return K.g; }
export function buildTafel(ctx) { const K = start(ctx); K.kasten(-1.3, 1.3, -0.3, 0.3, -0.07, 0.07, DUNKEL); for (const x of [-1.1, 1.1]) K.kasten(x - 0.02, x + 0.02, 0.3, 0.75, -0.02, 0.02, STAHL); return K.fertig('Anzeigetafel', 1.4); }

/** Kürzel → { rumpf } für world/nahverkehr.js. */
export const VERKEHR = { bahn: { rumpf: buildBahn }, faehre: { rumpf: buildFaehre }, aufzug: { rumpf: buildAufzug } };
/** Schächte als Straßenobjekte: aufzug_<haustyp> (Kürzel in plan.objekte). */
export const SCHAECHTE = Object.fromEntries(['hoch1', 'hoch2', 'hoch3', 'nadel', 'buero1'].map((t, i) => ['aufzug_' + t, schacht(t, [0, 1, 2, 0, 2][i])]));
