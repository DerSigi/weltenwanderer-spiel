import { bevel } from '../modelDetails.js';
import { sammler, requisiten } from './baukasten.js';
// Ruinen einer vergessenen Hochkultur ("Die Erbauer der Stufen").
// Eigenes Formvokabular: achteckige Trommelsäulen, über Eck gedrehte Stufenkapitelle,
// Rauten-/Stufenfriese, stufenförmige Leuchtglyphen.

// ---------------------------------------------------------------------------
// Hilfs-Baukasten: sammelt Geometrien pro Material und fügt sie zu wenigen Meshes zusammen.
function kit(ctx, M) {
  const { THREE, mesh } = ctx, S = sammler(ctx); S.mauer = false;
  const block = bevel(THREE,1,1,1,.045);
  const cushion = new THREE.DodecahedronGeometry(.55,0);
  const lichen = 0x697037, leucht = [];
  const ab = (g, mat) => mat === M.glow ? leucht.push(g.index ? g.toNonIndexed() : g) : S.add(mat, g);
  const o = new THREE.Object3D();
  function add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    if (geo.type === 'BoxGeometry' && mat === M.moss) {
      // Kleine, versetzte Moospolster statt rechteckiger grüner Platten.
      for(let i=0;i<5;i++) {
        const a=i*2.4+x+z;
        const patch=cushion.clone().scale(.56,.62,.58).translate(.24*Math.cos(a),.22*Math.sin(a),.23*Math.sin(a*2));
        addM(patch,i%3 ? mat : lichen,o.matrix);
      }
      return;
    }
    if (geo.type === 'BoxGeometry' && mat!==M.glow && Math.min(sx,sy,sz)>.15) geo=block;
    ab(geo.clone().applyMatrix4(o.matrix), mat);
  }
  // Variante mit fertiger Matrix (für verschachtelte Transformationen)
  function addM(geo, mat, m) {
    ab(geo.clone().applyMatrix4(m), mat);
  }
  function build(group) {
    if (leucht.length) {
      const mat = M.glow, geos = leucht;
      let n = 0; for (const g of geos) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let k = 0;
      for (const g of geos) {
        pos.set(g.attributes.position.array, k * 3);
        if (g.attributes.normal) nor.set(g.attributes.normal.array, k * 3);
        k += g.attributes.position.count;
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      bg.computeBoundingSphere(); bg.computeBoundingBox();
      group.add(mesh(bg, mat));
    }
    return S.fertig(group);
  }
  return { add, addM, build, S };
}

function mats(toon, palette) {
  return {
    stone: palette.ancientStone,
    light: palette.stone,
    dark: palette.stoneDark,
    rock: palette.rockDark,
    moss: 0x465b34,
    leaf: 0x748449,
    glow: toon(palette.glowCyan, { emissive: palette.glowCyan, emissiveIntensity: 0.8 }),
  };
}

// ---------------------------------------------------------------------------
// Tempelruine
export function buildTempleRuin(ctx) {
  const { THREE, toon, palette, mesh, rng } = ctx;
  const g = new THREE.Group();
  const M = mats(toon, palette); const K = kit(ctx, M);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const oct = new THREE.CylinderGeometry(1, 1, 1, 8);
  const octT = new THREE.CylinderGeometry(0.9, 1, 1, 8);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const B = (mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => K.add(box, mat, x, y, z, rx, ry, rz, w, h, d);
  const R = (x, z) => x + (rng() - 0.5) * z; // jitter

  // --- Stufenpodest (3 Stufen + Fundament bis in den Boden)
  const tiers = [[22, 16], [20.6, 14.6], [19.2, 13.2]];
  B(M.dark, 22.2, 1, 16.2, 0, -0.5, 0);
  tiers.forEach(([w, d], i) => {
    B(i === 2 ? M.light : M.stone, w, 0.5, d, 0, 0.25 + i * 0.5, 0);
    // Fugenband an der Stufenkante
    B(M.dark, w + 0.04, 0.06, d + 0.04, 0, 0.47 + i * 0.5, 0);
  });
  const TOP = 1.5;
  // Haupttreppe vorne (+z) – breiter Treppenvorbau
  for (let s = 0; s < 3; s++) {
    B(M.stone, 7, 0.5, 1.0, 0, 0.25 + s * 0.5, 8.1 - s * 0.7);
    B(M.stone, 7, 0.25, 1.0, 0, 0.125 + s * 0.5, 8.45 - s * 0.7); // halbe Stufe davor: 25 cm lassen sich ohne Sprung gehen
  }
  // Wangen der Treppe mit Rautenornament
  for (const sx of [-1, 1]) {
    B(M.dark, 0.8, 1.9, 2.8, sx * 3.9, 0.95, 7.3);
    B(M.stone, 0.95, 0.25, 2.9, sx * 3.9, 1.95, 7.3);
    K.add(box, M.light, sx * 3.9 + sx * 0.41, 1.0, 7.3, Math.PI / 4, 0, 0, 0.05, 0.6, 0.6);
  }
  // Ornamentfries an der obersten Podeststufe: abwechselnd Rauten und Stufenkerben
  for (let x = -9; x <= 9.01; x += 1.5) {
    if (Math.abs(x) < 4.3) continue;
    for (const sz of [-1, 1]) {
      K.add(box, M.dark, x, 1.25, sz * 6.62, 0, 0, Math.PI / 4, 0.32, 0.32, 0.06);
    }
  }
  for (let z = -5.5; z <= 5.51; z += 1.5) for (const sx of [-1, 1]) {
    K.add(box, M.dark, sx * 9.62, 1.25, z, Math.PI / 4, 0, 0, 0.06, 0.32, 0.32);
  }
  // Bodenplatten: dunklere, verschobene/abgesackte Platten
  for (let i = 0; i < 26; i++) {
    const w = 1 + rng() * 1.4, d = 1 + rng() * 1.4;
    const x = (rng() - 0.5) * 17, z = (rng() - 0.5) * 11;
    B(rng() < 0.5 ? M.stone : M.dark, w, 0.08, d, x, TOP + 0.02, z, (rng() - 0.5) * 0.2, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.06);
  }
  // Moos auf Stufen und Platten
  const moss = (x, y, z, s = 1) => {
    B(M.moss, (0.8 + rng() * 1.6) * s, 0.06, (0.6 + rng() * 1.0) * s, x, y + 0.03, z, rng() * 3);
    if (rng() < 0.5) B(M.leaf, 0.5 * s, 0.07, 0.4 * s, x + (rng() - 0.5), y + 0.04, z + (rng() - 0.5), rng() * 3);
  };
  for (let i = 0; i < 18; i++) {
    const t = Math.floor(rng() * 3); const [w, d] = tiers[t];
    const side = Math.floor(rng() * 4);
    let x, z;
    if (side < 2) { x = (rng() - 0.5) * (w - 2); z = (side ? 1 : -1) * (d / 2 - 0.35); }
    else { z = (rng() - 0.5) * (d - 2); x = (side === 2 ? 1 : -1) * (w / 2 - 0.35); }
    moss(x, 0.5 + t * 0.5, z, 0.8);
  }
  for (let i = 0; i < 10; i++) moss((rng() - 0.5) * 17, TOP + 0.04, (rng() - 0.5) * 11);

  // --- Säulen
  const DRUM = 1.3, NDR = 4, SH = DRUM * NDR; // Schaft 5,2 m
  const capTopRel = 0.55 + SH + 0.9;
  const xs = [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4];
  const cols = [];
  xs.forEach((x, i) => { cols.push({ x, z: 5.6, row: 'f', i }); cols.push({ x, z: -5.6, row: 'b', i }); });
  for (const z of [-2.8, 0, 2.8]) { cols.push({ x: -8.4, z, row: 'l' }); cols.push({ x: 8.4, z, row: 'r' }); }

  function drumRadius(k) { return 0.47 - k * 0.018; }
  function drum(x, y, z, k, h = DRUM) {
    const r = drumRadius(k);
    K.add(octT, M.stone, x, y + h / 2, z, 0, rng() * 0.3, 0, r, h - 0.08, r);
    K.add(oct, M.dark, x, y + h - 0.04, z, 0, 0, 0, r * 1.06, 0.1, r * 1.06); // Fugenring
  }
  function capital(x, y, z, ry = 0) {
    B(M.stone, 0.95, 0.22, 0.95, x, y + 0.11, z, ry);
    B(M.light, 1.15, 0.3, 1.15, x, y + 0.37, z, ry + Math.PI / 4); // übereck gedreht
    B(M.stone, 1.45, 0.34, 1.45, x, y + 0.69, z, ry);
    B(M.dark, 1.5, 0.06, 1.5, x, y + 0.55, z, ry);
  }
  // liegende Trommel
  function lyingDrum(x, z, dir, k, len = DRUM) {
    const r = drumRadius(k);
    K.add(octT, M.stone, x, TOP + r * 0.93, z, 0, dir, Math.PI / 2, r, len - 0.08, r);
    if (rng() < 0.5) B(M.moss, len * 0.6, 0.06, r * 0.9, x, TOP + r * 1.85, z, dir);
  }
  const state = cols.map(() => { const r = rng(); return r < 0.45 ? 'up' : r < 0.78 ? 'broken' : 'fallen'; });
  // Ecken und Mitte vorne stabiler, damit die Silhouette lesbar bleibt
  [0, 1, 12, 13].forEach(i => { if (state[i] === 'fallen') state[i] = 'up'; });

  cols.forEach((c, idx) => {
    const st = state[idx];
    c.state = st;
    B(M.stone, 1.35, 0.35, 1.35, c.x, TOP + 0.175, c.z);
    B(M.dark, 1.12, 0.2, 1.12, c.x, TOP + 0.45, c.z, Math.PI / 4);
    const y0 = TOP + 0.55;
    // Fallrichtung: nach innen mit Streuung, mittlere Säulen längs der Reihe
    let dir = Math.atan2(-c.z, -c.x) + (rng() - 0.5) * 0.9;
    if ((c.row === 'f' || c.row === 'b') && Math.abs(c.x) < 3) dir = (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.5;
    if (st === 'up') {
      for (let k = 0; k < NDR; k++) drum(c.x, y0 + k * DRUM, c.z, k);
      capital(c.x, y0 + SH, c.z);
      if (rng() < 0.5) { // Efeu am Schaft
        const a = rng() * 6.28, h = 1.5 + rng() * 2.5;
        B(M.moss, 0.35, h, 0.12, c.x + Math.cos(a) * 0.45, y0 + h / 2, c.z + Math.sin(a) * 0.45, -a + Math.PI / 2);
      }
    } else if (st === 'broken') {
      const n = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) drum(c.x, y0 + k * DRUM, c.z, k);
      // zerklüftete Bruchkante
      const yt = y0 + n * DRUM;
      const r = drumRadius(n);
      K.add(octT, M.stone, c.x, yt + 0.25, c.z, rng() * 0.25, rng(), rng() * 0.25, r, 0.5, r);
      K.add(rock, M.stone, c.x + 0.15, yt + 0.55, c.z - 0.1, rng(), rng(), rng(), 0.35, 0.45, 0.3);
      B(M.moss, 0.7, 0.08, 0.6, c.x, yt + 0.52, c.z, rng());
      // abgestürzte Reste daneben
      const left = NDR - n;
      for (let k = 0; k < Math.min(left, 2); k++) {
        const d = 1.4 + k * 1.5 + rng() * 0.4;
        const ang = dir + (rng() - 0.5) * 0.8;
        lyingDrum(c.x + Math.cos(ang) * d, c.z + Math.sin(ang) * d, -ang + (rng() - 0.5), n + k);
      }
      if (rng() < 0.6) {
        const ang = dir + (rng() - 0.5) * 1.4, d = 3.6 + rng();
        const cx = c.x + Math.cos(ang) * d, cz = c.z + Math.sin(ang) * d;
        B(M.stone, 1.45, 0.34, 1.45, cx, TOP + 0.4, cz, rng(), 0.25, 0.1);
        B(M.light, 1.15, 0.3, 1.15, cx, TOP + 0.12, cz, rng());
      }
    } else {
      // umgestürzt: Stumpf + Trommeln in einer Reihe
      drum(c.x, y0, c.z, 0, 0.55);
      K.add(rock, M.stone, c.x, y0 + 0.6, c.z, rng(), rng(), rng(), 0.3, 0.3, 0.3);
      for (let k = 0; k < NDR; k++) {
        const d = 1.1 + k * (DRUM + 0.15);
        const jit = (rng() - 0.5) * 0.4;
        lyingDrum(c.x + Math.cos(dir) * d + jit * Math.sin(dir), c.z + Math.sin(dir) * d - jit * Math.cos(dir), -dir + (rng() - 0.5) * 0.4, k);
      }
      const d = 1.1 + NDR * (DRUM + 0.15) + 0.4;
      const cx = c.x + Math.cos(dir) * d, cz = c.z + Math.sin(dir) * d;
      B(M.stone, 1.45, 0.34, 1.45, cx, TOP + 0.7, cz, -dir, Math.PI / 2 - 0.1, 0);
      B(M.light, 1.15, 0.3, 1.15, cx + Math.cos(dir) * 0.4, TOP + 0.6, cz + Math.sin(dir) * 0.4, -dir + Math.PI / 4, Math.PI / 2, 0);
    }
  });

  // --- Architrave über intakten Nachbarn, Bruchstücke sonst
  const archY = TOP + capTopRel;
  function beam(a, b, horizontalX) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const L = horizontalX ? Math.abs(b.x - a.x) + 1.4 : Math.abs(b.z - a.z) + 1.4;
    const w = horizontalX ? L : 1.3, d = horizontalX ? 1.3 : L;
    B(M.stone, w, 0.75, d, mx, archY + 0.375, mz);
    B(M.light, horizontalX ? L + 0.1 : 1.6, 0.22, horizontalX ? 1.6 : L + 0.1, mx, archY + 0.86, mz);
    B(M.dark, horizontalX ? L : 1.35, 0.08, horizontalX ? 1.35 : L, mx, archY + 0.7, mz);
    // Rautenfries auf der Außenseite
    const out = horizontalX ? Math.sign(a.z) : Math.sign(a.x);
    for (let s = -1; s <= 1; s++) {
      if (horizontalX) K.add(box, M.dark, mx + s * 0.95, archY + 0.36, a.z + out * 0.66, 0, 0, Math.PI / 4, 0.32, 0.32, 0.06);
      else K.add(box, M.dark, a.x + out * 0.66, archY + 0.36, mz + s * 0.95, Math.PI / 4, 0, 0, 0.06, 0.32, 0.32);
    }
    // herabhängender Efeu
    if (rng() < 0.55) {
      const n = 2 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const h = 0.6 + rng() * 1.8; const t = (rng() - 0.5) * (L - 1);
        const px = horizontalX ? mx + t : a.x + out * 0.68, pz = horizontalX ? a.z + out * 0.68 : mz + t;
        B(M.moss, horizontalX ? 0.3 : 0.08, h, horizontalX ? 0.08 : 0.3, px, archY + 0.75 - h / 2, pz);
      }
      B(M.moss, horizontalX ? L * 0.6 : 1.0, 0.08, horizontalX ? 1.0 : L * 0.6, mx, archY + 1.0, mz);
    }
  }
  function fragment(a, b, horizontalX) {
    // Bruchstück eines Architravs liegt schräg auf dem Boden
    const t = 0.3 + rng() * 0.4;
    const x = a.x + (b.x - a.x) * t + (horizontalX ? 0 : -Math.sign(a.x) * 1.3);
    const z = a.z + (b.z - a.z) * t + (horizontalX ? -Math.sign(a.z) * 1.4 : 0);
    const ry = (horizontalX ? 0 : Math.PI / 2) + (rng() - 0.5) * 0.7;
    B(M.stone, 2.1, 0.75, 1.3, x, TOP + 0.42, z, ry, 0, (rng() - 0.5) * 0.25);
    B(M.light, 2.2, 0.22, 1.6, x, TOP + 0.9, z, ry, 0, (rng() - 0.5) * 0.25);
    K.add(rock, M.stone, x + 1.2 * Math.cos(-ry), TOP + 0.3, z + 1.2 * Math.sin(-ry), rng(), rng(), rng(), 0.35, 0.3, 0.35);
  }
  const at = (x, z) => cols.find(c => Math.abs(c.x - x) < 0.01 && Math.abs(c.z - z) < 0.01);
  for (const z of [5.6, -5.6]) for (let i = 0; i < xs.length - 1; i++) {
    const a = at(xs[i], z), b = at(xs[i + 1], z);
    if (a.state === 'up' && b.state === 'up') beam(a, b, true);
    else if (a.state === 'up' || b.state === 'up') { if (rng() < 0.8) fragment(a, b, true); }
  }
  const zs = [-5.6, -2.8, 0, 2.8, 5.6];
  for (const x of [-8.4, 8.4]) for (let i = 0; i < zs.length - 1; i++) {
    const a = at(x, zs[i]), b = at(x, zs[i + 1]);
    if (a.state === 'up' && b.state === 'up') beam(a, b, false);
    else if (a.state === 'up' || b.state === 'up') { if (rng() < 0.7) fragment(a, b, false); }
  }

  // --- Innerer Bezirk: erhöhte Plattform, Mauerreste, Altar
  B(M.stone, 8, 0.35, 6, 0, TOP + 0.175, -0.6);
  B(M.light, 7.2, 0.35, 5.2, 0, TOP + 0.525, -0.6);
  B(M.dark, 7.24, 0.05, 5.24, 0, TOP + 0.68, -0.6);
  const IN = TOP + 0.7;
  // Mauern (Blocklagen mit unregelmäßig abgebrochener Krone)
  function wallRun(x0, z0, x1, z1, maxC) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.0);
    const ry = -Math.atan2(z1 - z0, x1 - x0);
    let hgt = maxC - 1;
    for (let i = 0; i < n; i++) {
      hgt = Math.max(0, Math.min(maxC, hgt + Math.floor(rng() * 3) - 1));
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      for (let c = 0; c < hgt; c++) {
        const off = (c % 2) * 0.25;
        const mat = (c === 2 || c === 5) ? M.dark : M.stone;
        B(mat, 0.98 + (rng() - 0.5) * 0.06, 0.52, 0.7, x + Math.cos(ry) * off * 0.2, IN + 0.27 + c * 0.55, z - Math.sin(ry) * off * 0.2, ry + (rng() - 0.5) * 0.05);
      }
      if (hgt > 0 && rng() < 0.35) B(M.moss, 0.9, 0.07, 0.75, x, IN + hgt * 0.55 + 0.02, z, ry);
      if (hgt === 0 && rng() < 0.6) K.add(rock, M.stone, x, IN + 0.2, z, rng(), rng(), rng(), 0.4, 0.3, 0.4);
    }
  }
  wallRun(-3.2, -2.8, 3.2, -2.8, 7);
  wallRun(-3.2, -2.4, -3.2, 1.0, 5);
  wallRun(3.2, -2.4, 3.2, 0.4, 4);
  // Altar: gestufter Block mit leuchtender Stufenglyphe
  B(M.dark, 2.6, 0.3, 1.8, 0, IN + 0.15, -0.6);
  B(M.stone, 2.1, 0.9, 1.3, 0, IN + 0.75, -0.6);
  B(M.light, 2.5, 0.22, 1.7, 0, IN + 1.31, -0.6);
  B(M.stone, 1.4, 0.18, 1.0, 0, IN + 1.51, -0.6);
  // Glyphe vorne: Stufenlinie
  const gl = [[-0.7, 0.3, 0.45], [-0.3, 0.55, 0.06], [0, 0.75, 0.6], [0.3, 0.55, 0.06], [0.7, 0.3, 0.45]];
  for (const [x, y, w] of gl) B(M.glow, w, 0.06, 0.04, x, IN + y + 0.15, -0.6 + 0.66);
  for (const [x, y0, y1] of [[-0.48, 0.45, 0.7], [0.48, 0.45, 0.7], [-0.25, 0.7, 0.9], [0.25, 0.7, 0.9]]) B(M.glow, 0.06, y1 - y0, 0.04, x, IN + (y0 + y1) / 2, -0.6 + 0.66);
  K.add(oct, M.glow, 0, IN + 1.61, -0.6, 0, 0, 0, 0.25, 0.03, 0.25);
  // Opferschalen-Stelen neben dem Altar
  for (const sx of [-1, 1]) {
    B(M.stone, 0.5, 1.2, 0.5, sx * 2.0, IN + 0.6, 0.6);
    K.add(new THREE.CylinderGeometry(0.42, 0.22, 0.3, 8), M.light, sx * 2.0, IN + 1.35, 0.6);
  }

  // --- Trümmer verstreut (Plattform und Gelände)
  for (let i = 0; i < 26; i++) {
    const s = 0.25 + rng() * 0.6;
    const x = (rng() - 0.5) * 17, z = (rng() - 0.5) * 11;
    K.add(rock, rng() < 0.6 ? M.stone : M.dark, x, TOP + s * 0.5, z, rng() * 3, rng() * 3, rng() * 3, s, s * (0.6 + rng() * 0.4), s);
  }
  for (let i = 0; i < 30; i++) {
    const a = rng() * Math.PI * 2;
    const rx = 11.5 + rng() * 2.5, rz = 8.3 + rng() * 2.5;
    const x = Math.cos(a) * rx, z = Math.sin(a) * rz;
    if (Math.abs(x) < 4 && z > 7) continue; // Treppe frei halten
    const s = 0.3 + rng() * 0.7;
    K.add(rock, rng() < 0.5 ? M.stone : M.rock, x, s * 0.35, z, rng() * 3, rng() * 3, rng() * 3, s, s * 0.7, s * 0.9);
    if (rng() < 0.3) B(M.moss, s * 1.2, 0.06, s, x, s * 0.75, z, rng() * 3);
  }
  // ein paar große umgestürzte Blöcke am Fuß
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2, x = Math.cos(a) * 12, z = Math.sin(a) * 8.8;
    if (Math.abs(x) < 4 && z > 7) continue;
    B(M.stone, 1.1, 0.55, 0.75, x, 0.25, z, rng() * 3, 0, (rng() - 0.5) * 0.3);
  }

  K.S.als('optik', () => { const R = requisiten(ctx, K.S); for (const s of [-1, 1]) R.sandsaecke(s * 5.4, 8.6, 0, 2.6, 3); R.kiste(-5.4, 9.3, 0.2); R.fass(6.6, 9.2); R.schutt(-10.4, 8.6, 1.0, [0x948d7d, 0x77705f]); R.sperre(10.9, 8.9, 0.4); });
  K.build(g);
  g.userData = { name: 'Tempelruine der Stufenerbauer', footprint: 14 };
  return g;
}

// ---------------------------------------------------------------------------
// Verfallener Steinbogen
export function buildArch(ctx) {
  const { THREE, toon, palette, mesh, rng } = ctx;
  const g = new THREE.Group();
  const M = mats(toon, palette); const K = kit(ctx, M);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const B = (mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => K.add(box, mat, x, y, z, rx, ry, rz, w, h, d);

  const D = 1.4;           // Tiefe
  const SPAN = 2.4;        // halbe lichte Weite
  const PIER = 1.3;        // Pfeilerbreite
  const SPR = 4.4;         // Kämpferhöhe
  // Sockelplatte
  B(M.dark, 9.2, 1.1, 3.0, 0, -0.4, 0);
  B(M.stone, 8.6, 0.3, 2.4, 0, 0.15, 0);
  // Pfeiler aus Blocklagen
  for (const sx of [-1, 1]) {
    const cx = sx * (SPAN + PIER / 2);
    B(M.stone, PIER + 0.4, 0.5, D + 0.4, cx, 0.55, 0);
    B(M.dark, PIER + 0.2, 0.12, D + 0.2, cx, 0.86, 0);
    const n = 6; const h = (SPR - 0.9) / n;
    for (let i = 0; i < n; i++) {
      const missing = sx === 1 && i === 3; // ein herausgebrochener Block
      const w = PIER - 0.04 + (rng() - 0.5) * 0.08;
      if (missing) {
        B(M.stone, w * 0.45, h - 0.04, D - 0.04, cx - sx * w * 0.27, 0.9 + h * (i + 0.5), 0);
        B(M.dark, w * 0.5, h - 0.1, D * 0.6, cx + sx * w * 0.2, 0.9 + h * (i + 0.5), 0);
        continue;
      }
      B(i % 2 ? M.stone : M.light, w, h - 0.04, D - 0.04 + (rng() - 0.5) * 0.06, cx + (rng() - 0.5) * 0.04, 0.9 + h * (i + 0.5), 0, (rng() - 0.5) * 0.04);
    }
    // Kämpfer (Impost) mit Rautenkerbe
    B(M.light, PIER + 0.35, 0.3, D + 0.3, cx, SPR + 0.05, 0);
    K.add(box, M.dark, cx, SPR + 0.05, D / 2 + 0.16, 0, 0, Math.PI / 4, 0.16, 0.16, 0.04);
    K.add(box, M.dark, cx, SPR + 0.05, -D / 2 - 0.16, 0, 0, Math.PI / 4, 0.16, 0.16, 0.04);
    // Efeu an Pfeiler
    const ih = 1.5 + rng() * 2;
    if (ctx.ohneEfeu) continue; // im Basislager steht das Portal darin, dort stören die flachen Ranken
    B(M.moss, 0.45, ih, 0.1, cx + sx * 0.1, 0.9 + ih / 2, D / 2 + 0.03);
    B(M.leaf, 0.3, ih * 0.6, 0.1, cx + sx * 0.3, 0.9 + ih * 0.3, D / 2 + 0.05);
  }
  // Bogensteine (Voussoirs)
  const R = SPAN + 0.0, T = 1.0; // Innenradius, Ringdicke
  const N = 11;
  const yc = SPR + 0.2;
  const missingV = new Set([2]); // eine Lücke im Bogenring (links, statisch noch haltbar)
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI - (i / N) * Math.PI, a1 = Math.PI - ((i + 1) / N) * Math.PI, am = (a0 + a1) / 2;
    const rm = R + T / 2;
    const chord = 2 * (R + T) * Math.sin(Math.PI / N / 2);
    const x = Math.cos(am) * rm, y = yc + Math.sin(am) * rm;
    const key = i === Math.floor(N / 2);
    if (missingV.has(i)) {
      // nur ein Rest des Steins: halbe Tiefe
      K.add(box, M.dark, x, y, -D * 0.25, 0, 0, am - Math.PI / 2, chord * 0.9, T * 0.9, D * 0.45);
      continue;
    }
    const sag = i > N / 2 ? -0.04 * (i - N / 2) : 0; // rechts leicht abgesackt
    K.add(box, key ? M.light : (i % 2 ? M.stone : M.light), x, y + sag + (key ? 0.12 : 0), 0, 0, 0, am - Math.PI / 2,
      chord * 0.97, T * (key ? 1.25 : 1), D + (key ? 0.2 : 0));
  }
  // Schlussstein-Ornament: leuchtloses Stufenzeichen
  for (const zz of [1, -1]) {
    B(M.dark, 0.5, 0.08, 0.04, 0, yc + R + T * 0.55, zz * (D / 2 + 0.11));
    B(M.dark, 0.25, 0.08, 0.04, 0, yc + R + T * 0.75, zz * (D / 2 + 0.11));
    B(M.dark, 0.08, 0.3, 0.04, 0, yc + R + T * 0.4, zz * (D / 2 + 0.11));
  }
  // Mauerwerk über dem Bogen (Zwickel) – teilweise eingestürzt
  const topY = 8.0;
  const courseH = 0.55;
  for (let x = -(SPAN + PIER) + 0.45; x <= SPAN + PIER - 0.4; x += 0.9) {
    // unterste mögliche Höhe = Bogen-Außenkante
    const dx = Math.abs(x);
    const yb = dx < R + T ? yc + Math.sqrt(Math.max(0, (R + T) ** 2 - dx * dx)) : SPR + 0.2;
    // Einsturz: rechte Hälfte stark ausgebrochen, links fast vollständig
    let top = topY - 0.6;
    if (x > 0.4) top = yb + 0.3 + rng() * 0.8;
    if (x > 2.3) top = SPR + 1.2 + rng() * 1.2;
    for (let y = SPR + 0.2 + courseH / 2; y < top; y += courseH) {
      if (y - courseH / 2 < yb - 0.15) continue;
      if (rng() < 0.08) continue; // einzelne fehlende Steine
      B(((y * 10) | 0) % 2 ? M.stone : M.light, 0.86 + (rng() - 0.5) * 0.05, courseH - 0.04, D - 0.1, x + (rng() - 0.5) * 0.04, y, 0, (rng() - 0.5) * 0.05);
    }
    if (top > yb + 0.4 && rng() < 0.4) B(M.moss, 0.85, 0.07, D * 0.8, x, top + 0.05 - ((top - (SPR + 0.2)) % courseH) * 0, 0);
  }
  // Gesims oben links, Rest abgebrochen
  B(M.light, 3.4, 0.35, D + 0.35, -2.3, topY - 0.25, 0);
  B(M.dark, 3.3, 0.08, D + 0.25, -2.3, topY - 0.45, 0);
  B(M.moss, 2.2, 0.08, D * 0.9, -2.6, topY - 0.04, 0);
  for (let i = 0; i < 4; i++) B(M.moss, 0.25, 0.8 + rng() * 1.4, 0.08, -3.6 + i * 0.6, topY - 1.1, D / 2 + 0.24);
  // herabgefallene Steine
  for (let i = 0; i < 6; i++) {
    const x = 1.5 + rng() * 4, z = (rng() - 0.5) * 4.5;
    B(rng() < 0.5 ? M.stone : M.light, 0.86, 0.5, D - 0.1, x, 0.3 + 0.25 + (i === 3 ? 0.5 : 0), z * 0.6 + (z > 0 ? 1 : -1) * 0.6, rng() * 3, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.4);
  }
  K.add(box, M.light, 3.6, 0.35, 2.0, 0.08, 0.6, 0.12, 2.2, 0.35, D + 0.3); // abgestürztes Gesimsstück
  for (let i = 0; i < 10; i++) {
    const s = 0.2 + rng() * 0.4, a = rng() * 6.28, d = 2 + rng() * 3;
    K.add(rock, rng() < 0.5 ? M.stone : M.rock, Math.cos(a) * d, s * 0.4, Math.sin(a) * d * 0.7, rng() * 3, rng() * 3, rng() * 3, s, s * 0.7, s);
  }
  K.build(g);
  g.userData = { name: 'Verfallener Torbogen', footprint: 5.5 };
  return g;
}

// ---------------------------------------------------------------------------
// Monolith mit schwebendem Ring
export function buildMonolith(ctx) {
  const { THREE, toon, palette, mesh, rng } = ctx;
  const g = new THREE.Group();
  const M = mats(toon, palette); const K = kit(ctx, M);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const oct = new THREE.CylinderGeometry(1, 1, 1, 8);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const B = (mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => K.add(box, mat, x, y, z, rx, ry, rz, w, h, d);

  // Achteckige Stufenplattform
  K.add(oct, M.dark, 0, -0.4, 0, 0, Math.PI / 8, 0, 4.4, 1.0, 4.4);
  K.add(oct, M.stone, 0, 0.25, 0, 0, Math.PI / 8, 0, 4.2, 0.5, 4.2);
  K.add(oct, M.light, 0, 0.7, 0, 0, Math.PI / 8, 0, 3.4, 0.4, 3.4);
  K.add(oct, M.dark, 0, 0.92, 0, 0, Math.PI / 8, 0, 3.45, 0.05, 3.45);
  K.add(oct, M.stone, 0, 1.1, 0, 0, Math.PI / 8, 0, 2.3, 0.35, 2.3);
  // leuchtender Ring in der Plattform + Strahlen zu den Ecken
  K.add(new THREE.TorusGeometry(2.0, 0.05, 4, 32), M.glow, 0, 1.28, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    B(M.glow, 0.9, 0.04, 0.07, Math.cos(a) * 2.75, 0.91, Math.sin(a) * 2.75, -a);
  }
  // Ecksteine der Plattform (kleine Stelen, einige umgekippt)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 3.85, z = Math.sin(a) * 3.85;
    if (rng() < 0.3) { B(M.stone, 0.45, 1.1, 0.45, x * 1.12, 0.25, z * 1.12, -a, 0, Math.PI / 2 - 0.2); continue; }
    const h = 0.9 + rng() * 0.6;
    B(M.stone, 0.45, h, 0.45, x, 0.5 + h / 2, z, -a);
    B(M.light, 0.55, 0.15, 0.55, x, 0.5 + h + 0.07, z, -a + Math.PI / 4);
  }
  // Monolith: leicht verjüngter Pfeiler mit Fase
  const base = 1.28, H = 7.0;
  const pil = new THREE.CylinderGeometry(0.62, 0.95, H, 4, 1);
  K.add(pil, M.rock, 0, base + H / 2, 0, 0, Math.PI / 4, 0, 1, 1, 0.75);
  // Kappenstein (spitz)
  K.add(new THREE.ConeGeometry(0.62, 0.9, 4), M.rock, 0, base + H + 0.45, 0, 0, Math.PI / 4, 0, 1, 1, 0.75);
  // Fuß-Bänder
  K.add(new THREE.CylinderGeometry(1.05, 1.1, 0.4, 4), M.dark, 0, base + 0.2, 0, 0, Math.PI / 4, 0, 1, 1, 0.78);
  K.add(new THREE.CylinderGeometry(0.72, 0.74, 0.18, 4), M.dark, 0, base + H - 0.6, 0, 0, Math.PI / 4, 0, 1, 1, 0.78);
  // Leuchtlinien auf Vorder- und Rückseite: Stufenglyphe die nach oben läuft
  const wAt = (y) => 0.95 + (0.62 - 0.95) * ((y - base) / H); // halbe Breite (x) bei Höhe y
  const zAt = (y) => wAt(y) * 0.75; // halbe Tiefe
  const lean = Math.atan((0.95 - 0.62) * 0.75 / H);
  for (const sz of [1, -1]) {
    const seg = (x, y, w, h) => {
      const zz = sz * (zAt(y) + 0.015);
      K.add(box, M.glow, x, y, zz, -sz * lean, 0, 0, w, h, 0.05);
    };
    // Mittellinie mit Versätzen
    let x = 0, y = base + 0.6;
    const steps = [0.9, 0.7, 1.1, 0.6, 0.9, 0.8];
    const offs = [0, 0.22, -0.18, 0.12, -0.12, 0];
    for (let i = 0; i < steps.length; i++) {
      const nx = offs[i];
      if (nx !== x) seg((x + nx) / 2, y, Math.abs(nx - x) + 0.07, 0.07);
      x = nx;
      seg(x, y + steps[i] / 2, 0.07, steps[i]);
      // Seitenäste
      if (i % 2 === 0) {
        const lx = Math.min(wAt(y) - 0.15, 0.4);
        seg(x - lx / 2, y + steps[i] * 0.6, lx, 0.06);
        seg(x - lx + 0.03, y + steps[i] * 0.6 + 0.12, 0.06, 0.24);
      } else {
        const lx = Math.min(wAt(y) - 0.15, 0.4);
        seg(x + lx / 2, y + steps[i] * 0.4, lx, 0.06);
        seg(x + lx - 0.03, y + steps[i] * 0.4 - 0.12, 0.06, 0.24);
      }
      y += steps[i];
    }
    // "Auge": Raute oben
    K.add(box, M.glow, 0, base + H - 1.25, sz * (zAt(base + H - 1.25) + 0.02), -sz * lean, 0, Math.PI / 4, 0.32, 0.32, 0.05);
    K.add(box, M.rock, 0, base + H - 1.25, sz * (zAt(base + H - 1.25) + 0.04), -sz * lean, 0, Math.PI / 4, 0.18, 0.18, 0.05);
  }
  // Seitenflächen: horizontale Leuchtkerben
  for (const sx of [1, -1]) for (let i = 0; i < 4; i++) {
    const y = base + 1.4 + i * 1.3;
    const lean2 = Math.atan((0.95 - 0.62) / H);
    K.add(box, M.glow, sx * (wAt(y) + 0.015), y, 0, 0, 0, sx * lean2, 0.05, 0.06, zAt(y) * 1.2);
  }
  // Moos/Risse am Monolith
  B(M.moss, 0.35, 0.9, 0.08, -0.6, base + 0.75, zAt(base + 0.75) + 0.04);
  B(M.moss, 1.3, 0.12, 0.95, 0.1, base + 0.43, 0.2);
  // Trümmer am Plattformrand
  for (let i = 0; i < 9; i++) {
    const a = rng() * 6.28, d = 4.6 + rng() * 1.2, s = 0.25 + rng() * 0.4;
    K.add(rock, rng() < 0.5 ? M.stone : M.rock, Math.cos(a) * d, s * 0.4, Math.sin(a) * d, rng() * 3, rng() * 3, rng() * 3, s, s * 0.7, s);
  }
  K.build(g);

  // --- Schwebender Ring mit Kristall
  const float = new THREE.Group();
  const ringY = base + H + 2.2;
  float.position.y = ringY;
  const ringMat = toon(palette.ancientStone);
  const ring = mesh(new THREE.TorusGeometry(1.5, 0.16, 6, 24), ringMat);
  const ringGlow = mesh(new THREE.TorusGeometry(1.5, 0.06, 4, 24), M.glow);
  ringGlow.scale.set(1, 1, 1);
  const ringPivot = new THREE.Group(); ringPivot.add(ring);
  ringGlow.position.set(0, 0, 0); ring.add(ringGlow); ringGlow.scale.setScalar(1.0);
  ringGlow.position.z = 0;
  ringGlow.scale.set(1.13, 1.13, 1); // äußere Leuchtkante
  // Rautenzähne am Ring
  const tooth = new THREE.OctahedronGeometry(0.22, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const t = mesh(tooth, ringMat); t.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0); t.scale.set(1, 1, 1.6);
    ring.add(t);
  }
  ringPivot.rotation.x = 0.35;
  float.add(ringPivot);
  const crystal = mesh(new THREE.OctahedronGeometry(0.55, 0), M.glow);
  crystal.scale.set(0.8, 1.5, 0.8);
  float.add(crystal);
  // kleine umkreisende Splitter
  const shards = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = mesh(new THREE.OctahedronGeometry(0.16, 0), M.glow);
    const a = (i / 3) * Math.PI * 2; s.position.set(Math.cos(a) * 0.95, (i - 1) * 0.25, Math.sin(a) * 0.95); s.scale.set(0.7, 1.4, 0.7);
    shards.add(s);
  }
  float.add(shards);
  g.add(float);

  g.userData = {
    name: 'Monolith der Stille',
    footprint: 5,
    update: (t) => {
      float.position.y = ringY + Math.sin(t * 0.8) * 0.25;
      ringPivot.rotation.y = t * 0.35;
      ring.rotation.z = t * 0.2;
      crystal.rotation.y = -t * 0.6;
      shards.rotation.y = t * 0.9;
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
// Verwitterte Wächterstatue
export function buildStatue(ctx) {
  const { THREE, toon, palette, mesh, rng } = ctx;
  const g = new THREE.Group();
  const M = mats(toon, palette); const K = kit(ctx, M);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const B = (mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => K.add(box, mat, x, y, z, rx, ry, rz, w, h, d);
  const S = M.stone;

  // Sockel
  B(M.dark, 3.6, 1.0, 3.6, 0, -0.4, 0);
  B(M.stone, 3.4, 0.4, 3.4, 0, 0.2, 0);
  B(M.light, 2.9, 0.8, 2.9, 0, 0.8, 0);
  B(M.dark, 2.95, 0.08, 2.95, 0, 1.0, 0);
  B(M.stone, 3.1, 0.25, 3.1, 0, 1.32, 0);
  // Sockelfries: Rauten auf allen Seiten
  for (let i = -1; i <= 1; i++) for (const s of [1, -1]) {
    K.add(box, M.dark, i * 0.8, 0.7, s * 1.46, 0, 0, Math.PI / 4, 0.3, 0.3, 0.04);
    K.add(box, M.dark, s * 1.46, 0.7, i * 0.8, Math.PI / 4, 0, 0, 0.04, 0.3, 0.3);
  }
  const Y = 1.45;
  // Figur: breitbeinig, abstrakt, Mantel als achtkantiger Kegelstumpf
  for (const sx of [-1, 1]) {
    B(S, 0.5, 1.4, 0.6, sx * 0.42, Y + 0.7, 0.1, 0, 0, sx * 0.05);   // Bein
    B(M.light, 0.6, 0.3, 0.85, sx * 0.45, Y + 0.15, 0.2);            // Fuß
  }
  K.add(new THREE.CylinderGeometry(0.65, 1.05, 2.0, 8, 1, true), S, 0, Y + 1.85, -0.05, 0, Math.PI / 8, 0);
  K.add(new THREE.CylinderGeometry(0.62, 0.75, 1.5, 6), S, 0, Y + 3.1, 0, 0, 0, 0, 1, 1, 0.7); // Rumpf
  // Gürtel mit Rautenschnalle
  K.add(new THREE.CylinderGeometry(0.76, 0.78, 0.2, 6), M.dark, 0, Y + 2.45, 0, 0, 0, 0, 1, 1, 0.72);
  K.add(box, M.light, 0, Y + 2.45, 0.56, 0, 0, Math.PI / 4, 0.25, 0.25, 0.08);
  // Brust: gestufte Platte
  B(M.light, 1.0, 0.5, 0.15, 0, Y + 3.3, 0.48);
  B(M.light, 0.6, 0.3, 0.12, 0, Y + 3.0, 0.5);
  // Schultern (rechte abgeschlagen)
  B(S, 0.6, 0.5, 0.75, -0.85, Y + 3.65, 0, 0, 0, -0.2);
  B(S, 0.45, 0.35, 0.6, 0.78, Y + 3.55, 0, 0, 0.1, 0.35);
  K.add(rock, S, 0.85, Y + 3.72, 0.05, 0.3, 0.2, 0.1, 0.25, 0.18, 0.3);
  // Kopf: facettierter Helm mit Kamm, keine Gesichtszüge – nur ein Sehschlitz
  K.add(new THREE.CylinderGeometry(0.35, 0.42, 0.75, 6), S, 0, Y + 4.25, 0, 0, Math.PI / 6, 0);
  K.add(new THREE.ConeGeometry(0.36, 0.4, 6), S, 0, Y + 4.82, 0, 0, Math.PI / 6, 0);
  B(M.light, 0.12, 0.55, 0.8, 0, Y + 4.85, -0.05); // Kamm
  B(M.dark, 0.5, 0.07, 0.1, 0, Y + 4.3, 0.36);       // Sehschlitz
  // Linker Arm hält Schild vor dem Körper
  B(S, 0.38, 1.1, 0.42, -0.95, Y + 3.0, 0.2, 0, -0.5, -0.1);
  const shX = -0.95, shY = Y + 2.55, shZ = 0.75;
  K.add(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 6), M.light, shX, shY, shZ, Math.PI / 2, 0, 0, 1, 1, 1);
  K.add(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 6), S, shX, shY, shZ + 0.09, Math.PI / 2, 0, 0);
  K.add(box, M.dark, shX, shY, shZ + 0.17, 0, 0, Math.PI / 4, 0.38, 0.38, 0.04);
  K.add(box, M.light, shX, shY, shZ + 0.19, 0, 0, Math.PI / 4, 0.18, 0.18, 0.04);
  // Schild hat eine abgebrochene Ecke
  K.add(rock, M.light, shX - 0.55, Y + 0.25, 1.1, 0.5, 0.2, 0.3, 0.3, 0.12, 0.25);
  // Rechter Arm: Unterarm abgebrochen, Speer abgebrochen
  B(S, 0.36, 0.9, 0.4, 0.95, Y + 3.0, 0.05, 0, 0, 0.12);
  B(S, 0.34, 0.5, 0.38, 1.02, Y + 2.35, 0.25, 0, -0.6, 0.05);
  K.add(rock, S, 1.05, Y + 2.15, 0.42, 0.3, 0.5, 0.2, 0.2, 0.15, 0.2);
  // Speerschaft steht neben der Figur, oben gebrochen
  const spX = 1.35, spZ = 0.45;
  K.add(new THREE.CylinderGeometry(0.09, 0.1, 3.8, 6), M.light, spX, Y + 1.9, spZ);
  K.add(rock, M.light, spX, Y + 3.85, spZ, 0.4, 0.2, 0.6, 0.12, 0.18, 0.12);
  B(M.dark, 0.3, 0.12, 0.3, spX, Y + 0.06, spZ, Math.PI / 4);
  // herabgefallene Speerspitze + oberer Schaft am Boden
  K.add(new THREE.CylinderGeometry(0.08, 0.09, 2.0, 6), M.light, 2.6, 0.1, 1.9, 0, 0.7, Math.PI / 2);
  const tipG = new THREE.OctahedronGeometry(0.4, 0);
  K.add(tipG, M.light, 2.6 + Math.cos(0.7) * 1.6, 0.14, 1.9 - Math.sin(0.7) * 1.6, 0, 0.7, 0, 1.6, 0.3, 0.6);
  // Rückenumhang-Fahne aus Stein
  B(S, 1.3, 2.6, 0.18, 0, Y + 2.2, -0.62, 0, -0.12, 0);
  // Moos & Efeu
  B(M.moss, 0.6, 0.1, 0.8, -0.85, Y + 3.92, 0, 0, 0, -0.2);
  B(M.moss, 0.35, 2.2, 0.08, -0.4, Y + 1.5, 0.55, 0, 0.3, 0);
  B(M.moss, 1.4, 0.08, 1.0, -0.6, 1.47, -0.7);
  B(M.leaf, 0.6, 0.09, 0.5, 0.9, 1.48, -0.9);
  B(M.moss, 0.4, 1.6, 0.08, -0.6, Y + 2.0, -0.72);
  for (const [x, z] of [[1.6, -1.6], [-1.6, 1.4], [1.62, 0.9]]) B(M.moss, 0.1, 0.9, 0.5, x, 0.7, z);
  // Bruchstücke am Boden
  for (let i = 0; i < 9; i++) {
    const a = rng() * 6.28, d = 2.4 + rng() * 1.6, s = 0.2 + rng() * 0.35;
    K.add(rock, rng() < 0.5 ? M.stone : M.rock, Math.cos(a) * d, s * 0.4, Math.sin(a) * d, rng() * 3, rng() * 3, rng() * 3, s, s * 0.7, s);
  }
  K.build(g);
  g.userData = { name: 'Steinerner Wächter', footprint: 3 };
  return g;
}
