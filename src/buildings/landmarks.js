// Neue Ortsbausteine: Leuchtturm, Feldkapelle, Stolleneingang, Wasserturm, Schuppen
// und kleine Deckungen (Bruchsteinmauer, Holzstapel, Frachtstapel). Eigenes Design.
// Geometrien gleicher Farbe werden zusammengefasst (wenige Meshes je Modell).
import { bevel } from '../modelDetails.js';
import { sammler, requisiten, BAND, ROST, BLECH, TARN } from './baukasten.js';
import { courses, shell } from './craft.js';

// Sammelt Geometrien je Farbe/Material und fügt sie am Ende zusammen.
function kit(ctx) {
  const { THREE, toon, mesh } = ctx, S = sammler(ctx), leucht = new Map();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
  const push = (key, geo, pos = [0, 0, 0], rot = null, quat = null, scale = null) => {
    if (quat) Q.copy(quat); else Q.setFromEuler(E.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    M.compose(new THREE.Vector3(...pos), Q, scale ? new THREE.Vector3(...scale) : new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(M);
    if (key !== LAMP) return S.add(key, geo);
    if (!leucht.has(key)) leucht.set(key, []); leucht.get(key).push(geo.toNonIndexed());
  };
  const K = {
    S,
    box: (c, w, h, d, pos, rot) => push(c, bevel(THREE, w, h, d), pos, rot),
    plain: (c, w, h, d, pos, rot) => push(c, new THREE.BoxGeometry(w, h, d), pos, rot),
    cyl: (c, rt, rb, h, seg, pos, rot) => push(c, new THREE.CylinderGeometry(rt, rb, h, seg), pos, rot),
    cone: (c, r, h, seg, pos, rot) => push(c, new THREE.ConeGeometry(r, h, seg), pos, rot),
    geo: (c, geo, pos, rot, scale) => push(c, geo, pos, rot, null, scale),
    rock: (c, r, pos, scale, rot) => push(c, new THREE.DodecahedronGeometry(r, 1), pos, rot, null, scale),
    beam(c, a, b, t, round = false) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const dir = B.clone().sub(A), len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
      const mid = A.add(B).multiplyScalar(0.5);
      push(c, round ? new THREE.CylinderGeometry(t, t, len, 8) : new THREE.BoxGeometry(t, len, t), [mid.x, mid.y, mid.z], null, q);
    },
    finish(group, glow = {}) {
      for (const [c, geos] of leucht) {
        let n = 0; for (const g of geos) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
        for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        merged.computeBoundingSphere();
        group.add(mesh(merged, toon(c, { emissive: c, emissiveIntensity: glow[c] })));
      }
      return S.fertig(group);
    },
  };
  return K;
}

const DARK = 0x1c1a18, GLASS = 0x2c3a44, LAMP = 0xffe2a0;

// Fass mit Eisenreifen
function barrel(K, P, x, z, y = 0, r = 0.42, h = 1.05) {
  K.cyl(P.wood, r * 0.9, r * 0.9, h, 12, [x, y + h / 2, z]);
  K.cyl(P.wood, r, r, h * 0.55, 12, [x, y + h / 2, z]);
  for (const t of [0.12, 0.5, 0.88]) K.cyl(P.metal, r + 0.02, r + 0.02, 0.05, 12, [x, y + h * t, z]);
}

// ---------------------------------------------------------------------------
// Leuchtturm: verjüngter, verputzter Turm mit Ringbändern, Galerie und Laterne.
export function buildLighthouse(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const dach = rng() < 0.5 ? P.roofRed : P.roofBlue, band = BAND[dach === P.roofRed ? 0 : 1];
  // Sockel (ragt in den Boden)
  K.cyl(P.stoneDark, 3.5, 3.8, 2.2, 10, [0, 0.1, 0]);
  K.cyl(P.stone, 3.25, 3.4, 0.3, 10, [0, 1.35, 0]);
  // Schaft
  const H0 = 1.5, H1 = 14.5, R0 = 2.9, R1 = 2.05, rAt = (y) => R0 + (R1 - R0) * (y - H0) / (H1 - H0);
  K.cyl(P.plaster, R1, R0, H1 - H0, 20, [0, (H0 + H1) / 2, 0]);
  for (const y of [4.6, 8.4, 12.2]) K.cyl(band, rAt(y + 0.6) + 0.04, rAt(y - 0.6) + 0.04, 1.2, 20, [0, y, 0]);
  // Tür mit Steinrahmen und Stufen (+Z)
  const dz = rAt(2.6);
  K.box(P.woodDark, 1.1, 2.2, 0.18, [0, H0 + 1.1, dz + 0.02]);
  K.box(P.stoneDark, 0.22, 2.5, 0.3, [-0.68, H0 + 1.25, dz]);
  K.box(P.stoneDark, 0.22, 2.5, 0.3, [0.68, H0 + 1.25, dz]);
  K.box(P.stoneDark, 1.6, 0.3, 0.32, [0, H0 + 2.55, dz]);
  K.box(P.metal, 0.08, 0.08, 0.08, [0.35, H0 + 1.1, dz + 0.13]);
  K.box(P.stone, 1.8, 0.5, 0.9, [0, 1.25, dz + 0.55]);
  K.box(P.stone, 1.6, 0.4, 0.6, [0, 0.75, dz + 1.15]);
  // kleine Fenster, spiralförmig versetzt
  for (let i = 0; i < 5; i++) {
    const y = 4 + i * 2.2, a = i * 1.9 + 0.6, r = rAt(y);
    K.box(GLASS, 0.5, 0.8, 0.12, [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0]);
    K.box(P.stoneDark, 0.7, 0.12, 0.2, [Math.sin(a) * r, y - 0.46, Math.cos(a) * r], [0, a, 0]);
  }
  // Galerie mit Geländer
  K.cyl(P.stoneDark, 3.0, 2.3, 0.45, 20, [0, H1 + 0.2, 0]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.cyl(P.metal, 0.04, 0.04, 1.0, 5, [Math.sin(a) * 2.85, H1 + 0.9, Math.cos(a) * 2.85]); }
  K.geo(P.metal, new THREE.TorusGeometry(2.85, 0.05, 5, 32), [0, H1 + 1.38, 0], [Math.PI / 2, 0, 0]);
  K.geo(P.metal, new THREE.TorusGeometry(2.85, 0.03, 5, 32), [0, H1 + 0.9, 0], [Math.PI / 2, 0, 0]);
  // Laternenhaus
  K.cyl(P.stone, 1.65, 1.65, 0.6, 16, [0, H1 + 0.7, 0]);
  K.cyl(LAMP, 1.35, 1.35, 1.9, 12, [0, H1 + 1.95, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.box(P.metal, 0.1, 2.0, 0.1, [Math.sin(a) * 1.42, H1 + 1.95, Math.cos(a) * 1.42]); }
  K.cyl(P.metal, 1.6, 1.6, 0.15, 16, [0, H1 + 2.95, 0]);
  K.cone(dach, 1.75, 1.7, 16, [0, H1 + 3.85, 0]);
  K.geo(P.gold, new THREE.SphereGeometry(0.2, 10, 8), [0, H1 + 4.8, 0]);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.sandsaecke(-2.6, 3.6, -0.5, 2, 3); R.sperre(3.9, 2.2, 1.1); R.schutt(-3.9, -1.6, 1.1); R.fass(3.6, -2.2); R.fass(4.1, -1.7, ROST, true); R.kiste(-3.4, 2.2, 0.9); R.palette(1.6, -4.3, 0.2, 4); R.kabel([0.4, H1 + 0.1, 2.3], [2.6, 1.5, 2.7], -0.15); for (let i = 0; i < 9; i++) K.plain(ROST, 0.5, 0.03, 0.03, [-1.2 - 0.02 * i, 2.2 + i * 1.35, 2.72 - i * 0.085], [0, -0.42, 0]); });
  K.finish(g, { [LAMP]: 0.9 });
  g.userData = { name: 'Leuchtturm', footprint: 5, winden: [{ seil: [0, -4.5], wand: 2.85, oben: H1 + 2.6, aus: [0, H1 + 0.45, -2.25] }],
    seilpunkt: { y: H1 + 2.7, boden: H1 + 0.45, r: 3.2, seiten: [[1, 0], [-1, 0], [0, 1]] } };
  return g;
}

// ---------------------------------------------------------------------------
// Feldkapelle: Bruchsteinbau mit offenem Portal, Glockengiebel und Bänken.
export function buildChapel(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const W = 5.4, D = 8, S = 0.45, H = 4.2, roof = rng() < 0.5 ? P.roofBlue : P.stoneDark;
  K.S.innen = [W / 2 - 0.2, D / 2 - 0.2, S, H]; K.S.tausch.set(P.stoneDark, P.stoneDark);
  K.box(P.stoneDark, W + 0.5, S + 1, D + 0.5, [0, S / 2 - 0.5, 0]);
  shell((w, h, d, c, pos) => K.box(c, w, h, d, pos), W, D, S, H, 0, 1.5, 2.6, P.stone);
  // Ecksteine
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = S; y < H - 0.2; y += 0.7)
    K.box(P.ancientStone, 0.36, 0.32, 0.36, [sx * (W / 2 - 0.1), y + 0.2, sz * (D / 2 - 0.1)]);
  // Portalrahmen und Stufen
  K.box(P.ancientStone, 0.3, 2.9, 0.34, [-0.9, S + 1.45, D / 2]);
  K.box(P.ancientStone, 0.3, 2.9, 0.34, [0.9, S + 1.45, D / 2]);
  K.box(P.ancientStone, 2.1, 0.36, 0.36, [0, S + 2.8, D / 2]);
  K.box(P.stone, 2.4, 0.3, 0.8, [0, 0.15, D / 2 + 0.5]);
  // schmale Fenster an den Seiten
  for (const sx of [-1, 1]) for (const z of [-2.2, 0.6]) {
    K.box(GLASS, 0.1, 1.3, 0.5, [sx * (W / 2 + 0.02), 2.6, z]);
    K.box(P.ancientStone, 0.16, 0.14, 0.75, [sx * (W / 2 + 0.03), 1.88, z]);
  }
  // Satteldach
  const pitch = 0.62, half = W / 2 + 0.35, slope = half / Math.cos(pitch);
  for (const s of [-1, 1]) K.box(roof, slope, 0.16, D + 0.6, [s * half / 2, H + Math.tan(pitch) * half / 2 + 0.05, 0], [0, 0, -s * pitch]);
  K.box(P.woodDark, 0.2, 0.2, D + 0.7, [0, H + Math.tan(pitch) * half + 0.05, 0]);
  const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, Math.tan(pitch) * W / 2); tri.closePath();
  for (const s of [-1, 1]) K.geo(P.stone, new THREE.ExtrudeGeometry(tri, { depth: 0.22, bevelEnabled: false }), [0, H, s * (D / 2) - 0.11]);
  // Glockengiebel über dem Portal
  const gy = H + Math.tan(pitch) * W / 2 - 0.2;
  K.box(P.stone, 0.35, 2.0, 0.4, [-0.7, gy + 1.0, D / 2 - 0.2]);
  K.box(P.stone, 0.35, 2.0, 0.4, [0.7, gy + 1.0, D / 2 - 0.2]);
  K.box(P.stone, 1.9, 0.35, 0.45, [0, gy + 2.1, D / 2 - 0.2]);
  K.cone(P.stoneDark, 1.1, 0.8, 4, [0, gy + 2.65, D / 2 - 0.2], [0, Math.PI / 4, 0]);
  K.cyl(P.gold, 0.22, 0.38, 0.55, 12, [0, gy + 1.5, D / 2 - 0.2]);
  // Innen: Bänke beidseits eines Mittelgangs und Altarstein
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) {
    const z = 1.6 - i * 1.4;
    K.box(P.wood, 1.5, 0.08, 0.4, [sx * 1.4, S + 0.45, z]);
    K.box(P.woodDark, 1.5, 0.5, 0.06, [sx * 1.4, S + 0.7, z - 0.22]);
    for (const lx of [-0.65, 0.65]) K.box(P.woodDark, 0.08, 0.45, 0.35, [sx * 1.4 + lx, S + 0.22, z]);
  }
  K.box(P.ancientStone, 1.6, 1.0, 0.8, [0, S + 0.5, -D / 2 + 0.9]);
  K.cyl(LAMP, 0.05, 0.05, 0.25, 6, [-0.5, S + 1.13, -D / 2 + 0.9]);
  K.cyl(LAMP, 0.05, 0.05, 0.25, 6, [0.5, S + 1.13, -D / 2 + 0.9]);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); K.plain(P.wood, W - 0.46, 0.012, D - 0.46, [0, S + 0.006, 0]); for (let i = 0; i < 5; i++) K.plain(P.woodDark, W - 0.44, 0.2, 0.18, [0, H - 0.22, -3.2 + i * 1.6]); R.schutt(1.9, -3.1, 0.7); R.unrat(0, S + 0.012, 0, 4.4, 6.6, 26); R.matratze(-2.0, S, -2.9, 0.05); R.kiste(2.1, 2.9, 1.5, S); R.sandsaecke(-1.95, D / 2 + 0.38, 0, 1.4, 4); R.sandsaecke(1.95, D / 2 + 0.38, 0, 1.4, 3); R.schutt(W / 2 + 0.7, -2.6, 1.0); R.fass(-W / 2 - 0.55, -1.2); R.kabel([-W / 2, 3.9, D / 2 + 0.1], [W / 2, 3.7, D / 2 + 0.1], 0.2); for (const [s, u, z, f] of [[1, 1.5, 1.6, ROST], [-1, 1.7, -1.4, BLECH]]) R.blech(s * u, H + Math.tan(pitch) * (half - u) + 0.17, z, [-Math.PI / 2 + pitch, s * Math.PI / 2, 0], 1.1, 2.0, f); });
  K.finish(g, { [LAMP]: 0.8 });
  g.userData = { name: 'Feldkapelle', footprint: 5.5, tueren: [{ x: 0, y: S, z: D / 2 - 0.02, b: 1.5, h: 2.62, fluegel: 2 }], glocken: [{ x: 1.75, y: S, z: D / 2 - 0.75 }] };
  return g;
}

// ---------------------------------------------------------------------------
// Stolleneingang: Felshügel mit Holzportal, Gleisen, Lore und Abraumhalde.
export function buildMineEntrance(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  // Felshügel hinter und neben dem Portal (die Nische bleibt frei)
  const rocks = [[0, 1.2, -6.2, 4.3], [-5.2, 0.4, -3.6, 3.7], [5.2, 0.4, -3.6, 3.7], [0, 4.8, -4.4, 2.9],
    [-3.2, 2.8, -6.8, 3.4], [3.4, 2.6, -6.6, 3.3], [-7.4, -0.2, -0.6, 2.4], [7.2, -0.2, -0.8, 2.3]];
  for (const [x, y, z, r] of rocks) K.rock(rng() < 0.5 ? P.rock : P.rockDark, r, [x, y, z], [1.15, 0.7 + rng() * 0.15, 1], [rng() * 0.3, rng() * 6, rng() * 0.3]);
  // Nische: Seitenbretter, Decke, dunkle Rückwand
  K.plain(DARK, 3.0, 3.2, 0.3, [0, 1.5, -1.8]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.box(i % 2 ? P.wood : P.woodDark, 0.12, 3.1, 0.32, [s * 1.5, 1.45, 0.05 - i * 0.32]);
  for (let i = 0; i < 6; i++) K.box(P.woodDark, 3.2, 0.14, 0.3, [0, 3.15, 0.05 - i * 0.32]);
  // Portalrahmen mit Streben
  for (const s of [-1, 1]) {
    K.box(P.woodDark, 0.38, 3.6, 0.38, [s * 1.75, 1.6, 0.35]);
    K.beam(P.wood, [s * 1.75, 2.6, 0.45], [s * 1.05, 3.3, 0.45], 0.2);
  }
  K.box(P.woodDark, 4.4, 0.42, 0.45, [0, 3.45, 0.35]);
  K.box(P.wood, 1.6, 0.5, 0.08, [0, 3.95, 0.6], [0.1, 0, 0]); // Schild
  K.cyl(LAMP, 0.1, 0.1, 0.22, 8, [1.95, 2.9, 0.65]);
  K.box(P.metal, 0.06, 0.06, 0.35, [1.95, 2.75, 0.5]);
  // Gleise mit Schwellen
  for (const s of [-1, 1]) K.box(P.metal, 0.08, 0.1, 9.6, [s * 0.5, 0.12, 2.8]);
  for (let z = -1.5; z < 7.6; z += 0.7) K.box(P.woodDark, 1.5, 0.1, 0.22, [0, 0.04, z]);
  // Lore
  const lz = 4.2;
  K.box(P.metal, 1.15, 0.12, 1.6, [0, 0.45, lz]);
  for (const s of [-1, 1]) { K.box(P.woodDark, 0.08, 0.7, 1.6, [s * 0.6, 0.85, lz]); K.box(P.woodDark, 1.25, 0.7, 0.08, [0, 0.85, lz + s * 0.8]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cyl(P.metal, 0.18, 0.18, 0.08, 10, [sx * 0.5, 0.3, lz + sz * 0.5], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) K.rock(P.rockDark, 0.28, [(rng() - 0.5) * 0.7, 1.1, lz + (rng() - 0.5) * 1.0]);
  // Abraumhalde und Werkzeug
  for (let i = 0; i < 9; i++) K.rock(i % 2 ? P.rock : P.stoneDark, 0.4 + rng() * 0.6, [-3.6 - rng() * 2.5, 0, 2 + rng() * 3.5], [1, 0.6, 1]);
  K.beam(P.woodLight, [2.4, 0, 1.2], [2.6, 1.4, 1.0], 0.05, true);
  K.box(P.metal, 0.5, 0.06, 0.18, [2.62, 1.4, 1.0], [0, 0, 0.2]);
  barrel(K, P, 3.0, 2.4);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.palette(-2.9, 1.2, 0.3, 3); R.kiste(-2.9, 1.2, 0.2, 0.46); R.fass(3.9, 2.0); R.fass(3.6, 3.0, ROST, true); R.sandsaecke(2.6, 0.7, 0, 1.0, 3); R.schutt(3.4, 4.6, 0.9); R.kabel([-1.75, 3.2, 0.6], [1.75, 3.2, 0.6], 0.25); R.kabel([1.75, 3.2, 0.6], [4.2, 2.2, -1.2], 0.3); R.kanister(2.4, 1.6, 0.6); });
  K.finish(g, { [LAMP]: 0.9 });
  g.userData = { name: 'Stolleneingang', footprint: 8 };
  return g;
}

// ---------------------------------------------------------------------------
// Wasserturm: Holzbottich auf schräg gestellten Stelzen mit Leiter.
export function buildWaterTower(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const top = 7, roof = rng() < 0.5 ? P.thatch : P.roofGreen;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    K.box(P.stoneDark, 0.8, 1.2, 0.8, [sx * 1.9, -0.3, sz * 1.9]);
    K.beam(P.woodDark, [sx * 1.9, 0.2, sz * 1.9], [sx * 1.35, top, sz * 1.35], 0.3);
  }
  // Querverbände
  for (const y of [2.4, 4.9]) {
    const o = 1.9 - (1.9 - 1.35) * (y / top);
    for (const s of [-1, 1]) {
      K.box(P.wood, 2 * o, 0.16, 0.16, [0, y, s * o]);
      K.box(P.wood, 0.16, 0.16, 2 * o, [s * o, y, 0]);
    }
  }
  for (const s of [-1, 1]) K.beam(P.wood, [-1.75, 0.6, s * 1.75], [1.55, 2.3, s * 1.55], 0.12);
  // Plattform und Bottich
  K.box(P.wood, 3.8, 0.22, 3.8, [0, top + 0.1, 0]);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; K.box(i % 3 ? P.wood : P.woodLight, 0.42, 3.0, 0.12, [Math.sin(a) * 1.6, top + 1.7, Math.cos(a) * 1.6], [0, a, 0]); }
  K.cyl(P.woodDark, 1.55, 1.55, 2.9, 16, [0, top + 1.7, 0]);
  for (const y of [0.5, 1.6, 2.7]) K.cyl(P.metal, 1.68, 1.68, 0.08, 20, [0, top + 0.2 + y, 0]);
  K.cone(roof, 2.05, 1.3, 16, [0, top + 3.85, 0]);
  // Leiter (+Z), Rohr
  for (const s of [-1, 1]) K.box(P.woodLight, 0.08, top + 0.3, 0.08, [s * 0.28, (top + 0.3) / 2, 2.05]);
  for (let y = 0.4; y < top; y += 0.4) K.box(P.woodLight, 0.56, 0.05, 0.06, [0, y, 2.05]);
  K.cyl(P.metal, 0.09, 0.09, top, 8, [-1.0, top / 2, -1.0]);
  barrel(K, P, 1.9, -2.6); barrel(K, P, 2.7, -2.0, 0, 0.36, 0.9);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.sperre(-2.7, 1.2, 1.5); R.sandsaecke(1.6, 2.7, 0, 1.8, 3); R.fass(-1.9, -2.7); R.reifen(2.8, 0.4, 3); R.palette(0, -2.9, 0.1, 3); R.kanister(-2.6, -0.5, 1.4); R.schutt(-2.9, 2.9, 0.7); R.kabel([-1.1, top, -1.1], [-2.5, 0.8, 1.2], 0.1); });
  K.finish(g);
  g.userData = { name: 'Wasserturm', footprint: 3 };
  return g;
}

// ---------------------------------------------------------------------------
// Schuppen: vorn offener Pultdachbau mit Werkbank und Vorräten.
export function buildShed(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const W = 6, D = 4, HF = 3.1, HB = 2.5, roof = [P.woodDark, P.roofRed, P.thatch][Math.floor(rng() * 3)];
  K.box(P.stoneDark, W + 0.3, 1.0, D + 0.3, [0, -0.4, 0]);
  K.box(P.woodLight, W, 0.1, D, [0, 0.13, 0]);
  // Pfosten
  for (const sx of [-1, 1]) { K.box(P.woodDark, 0.22, HF, 0.22, [sx * (W / 2 - 0.1), HF / 2, D / 2 - 0.1]); K.box(P.woodDark, 0.22, HB, 0.22, [sx * (W / 2 - 0.1), HB / 2, -D / 2 + 0.1]); }
  // Bretterwände: Rückseite und Seiten
  for (let x = -W / 2 + 0.2; x < W / 2 - 0.1; x += 0.32) K.box((x * 7 | 0) % 2 ? P.wood : P.woodLight, 0.3, HB, 0.06, [x + 0.15, HB / 2, -D / 2 + 0.05]);
  for (const sx of [-1, 1]) for (let z = -D / 2 + 0.2; z < D / 2 - 0.2; z += 0.32) {
    const h = HB + (HF - HB) * ((z + D / 2) / D);
    K.box((z * 9 | 0) % 2 ? P.wood : P.woodLight, 0.06, h, 0.3, [sx * (W / 2 - 0.05), h / 2, z + 0.15]);
  }
  K.box(P.woodDark, W, 0.2, 0.2, [0, HF - 0.1, D / 2 - 0.1]);
  // Pultdach
  const pitch = Math.atan2(HF - HB, D);
  K.box(roof, W + 0.7, 0.14, D / Math.cos(pitch) + 0.8, [0, (HF + HB) / 2 + 0.12, 0.1], [-pitch, 0, 0]);
  for (let i = 0; i < 6; i++) { const z = -D / 2 - 0.2 + i * (D + 0.6) / 5; K.box(roof === P.woodDark ? P.wood : P.woodDark, W + 0.75, 0.05, 0.12, [0, HB + (HF - HB) * (z + D / 2) / D + 0.21, z], [-pitch, 0, 0]); }
  // Werkbank, Fässer, Säcke
  K.box(P.wood, 2.4, 0.1, 0.8, [-1.2, 1.0, -D / 2 + 0.6]);
  for (const x of [-2.25, -0.15]) K.box(P.woodDark, 0.1, 0.9, 0.7, [x, 0.55, -D / 2 + 0.6]);
  K.box(P.metal, 0.5, 0.25, 0.3, [-1.6, 1.18, -D / 2 + 0.55]);
  barrel(K, P, 1.8, -1.2, 0.18); barrel(K, P, 2.4, -0.4, 0.18, 0.36, 0.9);
  for (let i = 0; i < 3; i++) K.geo(P.sand, new THREE.SphereGeometry(0.4, 8, 6), [0.6 + i * 0.5, 0.45, -D / 2 + 0.5], null, [1, 0.6, 0.75]);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.kanister(-0.5, -D / 2 + 0.6, 0.2, 1.05); R.kiste(-2.2, 0.6, 1.5, 0.18); R.kiste(-2.2, 0.6, 1.45, 0.54); R.reifen(2.5, 0.9, 4); R.palette(-3.9, 0.3, 1.55, 5); R.fass(3.6, -0.8); R.unrat(0, 0.18, 0, 5, 3, 16); R.schutt(3.7, 0.9, 0.7); R.blech(-1.2, (HF + HB) / 2 + 0.29, 0.1, [-Math.PI / 2 - pitch, 0, 0.05], 1.0, 2.2, ROST); R.blech(1.9, (HF + HB) / 2 + 0.29, -0.2, [-Math.PI / 2 - pitch, 0, -0.03], 1.0, 2.2, BLECH); });
  K.finish(g);
  g.userData = { name: 'Schuppen', footprint: 4 };
  return g;
}

// ---------------------------------------------------------------------------
// Bruchsteinmauer: niedrige Deckung aus versetzten Steinlagen.
export function buildStoneWall(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const L = 5 + rng() * 2, H = 1.25, T = 0.7;
  K.box(P.stoneDark, L + 0.2, 0.8, T + 0.15, [0, -0.3, 0]);
  K.S.als('fein', () => courses(THREE, L, H - 0.1, 0.55, 0.3, P.stone, (x, y, w, h, c) => K.box(c, w, h, T - rng() * 0.06, [x, y + 0.1, (rng() - 0.5) * 0.04])));
  K.S.als('fein', () => courses(THREE, L + 0.1, 0.16, 0.7, 0.16, P.stoneDark, (x, y, w, h, c) => K.box(c, w, h, T + 0.1, [x, H + y - 0.02, 0])));
  for (let i = 0; i < 3; i++) K.rock(P.stoneDark, 0.22 + rng() * 0.15, [(rng() < 0.5 ? -1 : 1) * (L / 2 + 0.3 + rng() * 0.4), 0.05, (rng() - 0.5) * 1.2], [1, 0.6, 1]);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.sandsaecke(-L / 2 + 0.9, 0.62, 0.04, 1.6, 3); R.unrat(0, 0.02, 0, L, 2.4, 10); R.kanister(L / 2 - 0.4, -0.6, 0.3); });
  K.finish(g);
  g.userData = { name: 'Bruchsteinmauer', footprint: 1.5 };
  return g;
}

// Holzstapel: gestapelte Stämme zwischen Pflöcken.
export function buildLogPile(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const L = 4.2, r = 0.24;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) {
    const z = (i - (3 - row) / 2) * r * 2.05, y = r + row * r * 1.78, l = L - rng() * 0.4, off = (rng() - 0.5) * 0.3;
    K.cyl(P.woodDark, r, r, l, 10, [off, y, z], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) K.cyl(P.woodLight, r - 0.03, r - 0.03, 0.04, 10, [off + s * l / 2, y, z], [0, 0, Math.PI / 2]);
  }
  for (const sx of [-1.3, 1.3]) for (const sz of [-1, 1]) K.box(P.wood, 0.14, 1.6, 0.14, [sx, 0.6, sz * 1.0]);
  K.finish(g);
  g.userData = { name: 'Holzstapel', footprint: 1.6 };
  return g;
}

// Frachtstapel: Holzkisten unter Plane, daneben Fässer.
export function buildCrateStack(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group(), K = kit(ctx);
  const crate = (x, y, z, s, a) => {
    K.box(P.woodLight, s, s, s, [x, y + s / 2, z], [0, a, 0]);
    const c = Math.cos(a), sn = Math.sin(a);
    for (const t of [-1, 1]) {
      K.box(P.wood, s + 0.04, 0.1, 0.1, [x + sn * t * s / 2, y + s * 0.2, z + c * t * s / 2], [0, a, 0]);
      K.box(P.wood, s + 0.04, 0.1, 0.1, [x + sn * t * s / 2, y + s * 0.8, z + c * t * s / 2], [0, a, 0]);
    }
  };
  crate(-0.7, 0, 0, 1.2, 0.05); crate(0.6, 0, 0.1, 1.15, -0.08); crate(-0.1, 1.2, 0.05, 1.1, 0.3);
  crate(0.2, 0, -1.2, 1.0, 0.2);
  const tarp = rng() < 0.5 ? TARN : 0x73694f;
  K.box(tarp, 1.3, 0.06, 1.3, [-0.1, 2.33, 0.05], [0, 0.3, 0]);
  K.box(tarp, 1.3, 0.7, 0.05, [-0.1 + Math.sin(0.3) * 0.65, 2.0, 0.05 + Math.cos(0.3) * 0.65], [0, 0.3, 0]);
  barrel(K, P, 1.7, -0.6); barrel(K, P, 1.5, 0.5, 0, 0.38, 0.95);
  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.palette(-2.0, 0.6, 1.4, 2); R.kiste(-2.0, 0.6, 1.3, 0.3); R.kanister(1.0, -1.2, 0.5); R.reifen(-1.4, -1.2, 2); });
  K.finish(g);
  g.userData = { name: 'Frachtstapel', footprint: 1.8 };
  return g;
}
