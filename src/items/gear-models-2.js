// Ausrüstung Teil 2 (Bodenbeute aus Kisten, z. T. aufstellbar): Wurfanker, Rauchtopf,
// Sprungplatte, Heilquelle, Tarnumhang.
// Eigenes Design im Fachwerk-Abenteuerstil trifft Technik (Leder, Messing, Stahl, Stoff).
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, +Y oben, Front zeigt nach +Z.
// Seltenheitsfarbe (rarityColor) erscheint jeweils als leuchtender Akzent.

const LEATHER = 0x7a4a2a;     // Leder
const LEATHER_D = 0x4a2c1a;   // dunkles Leder
const BRASS = 0xc9a04a;       // Messing
const STEEL = 0x8c969c;       // blanker Stahl
const IRON = 0x3c4246;        // dunkles Eisen / Gummi
const CANVAS = 0xbfae80;      // Segeltuch / Hanfseil
const WHITE = 0xf3efe4;       // gebrochenes Weiß
const CLAY = 0x9a5a38;        // gebrannter Ton
const DEFAULT_RARITY = 0xb0b0b0;

const RED = 0xc23a2c;         // Signalrot

// Baukasten: sammelt Geometrien je Material und führt sie zu einem Mesh pro Material zusammen.
// frame(m) setzt eine zusätzliche Eltern-Matrix für alle folgenden Teile (null = keine).
function kit(THREE, toon, mesh) {
  const parts = new Map();
  const tmp = new THREE.Object3D();
  let parent = null;
  function put(color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts) {
    const key = String(color) + (opts ? JSON.stringify(opts) : '');
    if (!parts.has(key)) parts.set(key, { color, opts, geos: [] });
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(tmp.matrix);
    if (parent) g.applyMatrix4(parent);
    parts.get(key).geos.push(g);
  }
  function merge(geos) {
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of geos) {
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.computeBoundingSphere();
    return out;
  }
  return {
    frame(m) { parent = m; },
    box(c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, opts) { put(c, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz, opts); },
    cyl(c, r0, r1, h, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0, opts, open = false, a0 = 0, al = Math.PI * 2) {
      put(c, new THREE.CylinderGeometry(r1, r0, h, seg, 1, open, a0, al), x, y, z, rx, ry, rz, opts);
    },
    cone(c, r, h, x, y, z, seg = 6, rx = 0, ry = 0, rz = 0, opts) { put(c, new THREE.ConeGeometry(r, h, seg), x, y, z, rx, ry, rz, opts); },
    sphere(c, r, sx, sy, sz, x, y, z, ws = 8, hs = 6, opts) {
      const s = new THREE.SphereGeometry(r, ws, hs); s.scale(sx, sy, sz); put(c, s, x, y, z, 0, 0, 0, opts);
    },
    torus(c, r, t, x, y, z, seg = 8, arc = Math.PI * 2, rx = 0, ry = 0, rz = 0, opts, flat = 1) {
      const tg = new THREE.TorusGeometry(r, t, 4, seg, arc); if (flat !== 1) tg.scale(1, 1, flat);
      put(c, tg, x, y, z, rx, ry, rz, opts);
    },
    geo(c, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts) { put(c, g, x, y, z, rx, ry, rz, opts); },
    into(group) {
      for (const { color, opts, geos } of parts.values()) group.add(mesh(merge(geos), toon(color, opts)));
      parts.clear();
      return group;
    },
  };
}

// Spiralfeder (Achse +Y), Unterkante y = 0
function spring(THREE, r, h, turns, tube, segs) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, t * h, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, tube, 4, false);
}

// Matrix aus Position + Euler-Drehung (für kit.frame)
function frameM(THREE, x, y, z, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
}

// Seil/Schlauch entlang von Punkten
function rope(THREE, pts, r, segs) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), segs, r, 4, false);
}

// ---------------------------------------------------------------------------
// 1. Wurfanker – Enterhaken-Werfer mit Seiltrommel
// ---------------------------------------------------------------------------
export function buildWurfanker({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const by = 0.078; // Laufachse
  const RX = Math.PI / 2;

  // Lauf (Stahl) mit Messing-Mündung und Leuchtringen
  k.cyl(STEEL, 0.026, 0.024, 0.22, 0, by, 0.0, 10, RX);
  k.cyl(BRASS, 0.031, 0.031, 0.022, 0, by, 0.11, 10, RX);
  k.cyl(IRON, 0.02, 0.02, 0.004, 0, by, 0.122, 10, RX);
  for (const z of [-0.02, 0.06]) k.cyl(rc, 0.028, 0.028, 0.012, 0, by, z, 10, RX, 0, 0, glow);
  // Gehäuse hinten mit Kolbenkappe
  k.box(IRON, 0.062, 0.07, 0.09, 0, by + 0.004, -0.14);
  k.box(BRASS, 0.066, 0.02, 0.094, 0, by + 0.036, -0.14);
  k.cyl(BRASS, 0.026, 0.03, 0.016, 0, by, -0.192, 8, RX);
  // Druckluftflasche unter dem Lauf
  k.cyl(BRASS, 0.016, 0.016, 0.1, 0, by - 0.038, -0.04, 8, RX);
  k.sphere(BRASS, 0.016, 1, 1, 1, 0, by - 0.038, 0.01, 8, 5);
  // Griff (Leder umwickelt) schräg nach unten, Abzugsbügel
  k.cyl(LEATHER_D, 0.016, 0.019, 0.085, 0, by - 0.045, -0.15, 8, 0.35);
  for (let i = 0; i < 3; i++) k.cyl(LEATHER, 0.0205, 0.0205, 0.008, 0, by - 0.022 - i * 0.022, -0.142 - i * 0.008, 8, 0.6);
  k.box(IRON, 0.03, 0.01, 0.034, 0, 0.005, -0.165); // Griffsohle liegt auf
  k.torus(STEEL, 0.02, 0.004, 0, by - 0.035, -0.105, 8, Math.PI, 0, Math.PI / 2, Math.PI);
  k.box(RED, 0.006, 0.018, 0.006, 0, by - 0.028, -0.103);

  // Seiltrommel rechts am Lauf (Achse x) mit aufgewickeltem Hanfseil
  const sx = 0.03, sz = -0.07;
  for (const x of [sx, sx + 0.05]) k.cyl(BRASS, 0.047, 0.047, 0.006, x, by, sz, 12, 0, 0, Math.PI / 2);
  const sp = spring(THREE, 0.036, 0.044, 7, 0.0075, 84); sp.rotateZ(-Math.PI / 2);
  k.geo(CANVAS, sp, sx + 0.003, by, sz);
  k.cyl(CANVAS, 0.032, 0.032, 0.044, sx + 0.025, by, sz, 10, 0, 0, Math.PI / 2);
  k.cyl(rc, 0.012, 0.012, 0.064, sx + 0.025, by, sz, 8, 0, 0, Math.PI / 2, glow);
  k.box(BRASS, 0.01, 0.012, 0.03, sx - 0.006, by, sz + 0.04); // Halter zum Lauf
  // Seil von der Trommel nach vorn zum Haken
  k.geo(CANVAS, rope(THREE, [[sx + 0.03, by + 0.04, sz], [0.04, by + 0.045, 0.02], [0.022, by + 0.03, 0.1], [0, by, 0.15]], 0.004, 16));

  // Haken: Schaft, Messingkopf, 4 Zinken nach hinten gebogen mit leuchtenden Spitzen
  k.cyl(STEEL, 0.011, 0.011, 0.07, 0, by, 0.155, 8, RX);
  const zh = 0.205, R = 0.05;
  k.sphere(BRASS, 0.02, 1, 1, 1.1, 0, by, zh - 0.004, 8, 6);
  for (let i = 0; i < 4; i++) {
    k.frame(frameM(THREE, 0, by, 0, 0, 0, Math.PI / 4 + i * Math.PI / 2));
    const arm = new THREE.TorusGeometry(R, 0.0075, 4, 7, Math.PI / 2);
    arm.rotateZ(Math.PI / 2); arm.rotateY(Math.PI / 2); arm.translate(0, 0, zh - R);
    k.geo(STEEL, arm);
    const tip = new THREE.ConeGeometry(0.011, 0.03, 5); tip.rotateX(-Math.PI / 2);
    k.geo(rc, tip, 0, R, zh - R - 0.013, 0, 0, 0, glow);
  }
  k.frame(null);
  k.into(g);
  g.userData = { name: 'Wurfanker', footprint: 0.2 };
  return g;
}

// ---------------------------------------------------------------------------
// 2. Rauchtopf – bauchiger Tontopf mit Zündschnur
// ---------------------------------------------------------------------------
export function buildRauchtopf({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);

  // Topf (Lathe)
  const prof = [[0.0, 0], [0.034, 0], [0.046, 0.008], [0.056, 0.03], [0.06, 0.055], [0.056, 0.08], [0.045, 0.1],
    [0.033, 0.11], [0.03, 0.116], [0.034, 0.12], [0.0, 0.12]].map(([r, y]) => new THREE.Vector2(r, y));
  k.geo(CLAY, new THREE.LatheGeometry(prof, 14));
  // Eisenbänder + leuchtendes Seltenheitsband
  k.cyl(IRON, 0.0565, 0.0565, 0.01, 0, 0.03, 0, 14, 0, 0, 0, undefined, true);
  k.cyl(IRON, 0.0575, 0.0575, 0.01, 0, 0.078, 0, 14, 0, 0, 0, undefined, true);
  k.cyl(rc, 0.0608, 0.0608, 0.012, 0, 0.055, 0, 14, 0, 0, 0, glow, true);
  // Bandschnallen und Kettenöse vorn
  k.box(BRASS, 0.016, 0.016, 0.008, 0, 0.03, 0.057);
  k.box(BRASS, 0.016, 0.016, 0.008, 0, 0.078, 0.057);
  // Rauchlöcher in der Schulter (dunkle Kappen)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + Math.PI / 6;
    k.cyl(IRON, 0.006, 0.006, 0.006, Math.sin(a) * 0.046, 0.097, Math.cos(a) * 0.046, 6, 0.9 * Math.cos(a), 0, -0.9 * Math.sin(a));
  }
  // Messingdeckel mit Wachsdichtung
  k.cyl(BRASS, 0.038, 0.036, 0.012, 0, 0.126, 0, 12);
  k.cyl(BRASS, 0.014, 0.016, 0.01, 0, 0.137, 0, 8);
  k.cyl(RED, 0.039, 0.039, 0.004, 0, 0.12, 0, 12);
  // Zündschnur (Hanf) aus dem Deckel, geschwungen, mit glimmender Spitze
  const fuse = [[0, 0.14, 0], [0.004, 0.155, 0.004], [0.018, 0.162, 0.012], [0.03, 0.158, 0.02], [0.036, 0.165, 0.03]];
  k.geo(CANVAS, rope(THREE, fuse, 0.0032, 12));
  k.sphere(rc, 0.0065, 1, 1, 1, 0.036, 0.166, 0.031, 6, 4, glow);
  // Funkenstern an der Spitze
  for (let i = 0; i < 3; i++) k.box(rc, 0.016, 0.002, 0.002, 0.036, 0.168, 0.031, 0, i * Math.PI / 3, 0.5, glow);
  // Drahtbügel als Tragegriff (seitlich umgelegt)
  k.torus(BRASS, 0.05, 0.0025, 0, 0.1, 0, 12, Math.PI, 0.9, 0, 0);
  for (const sx of [-1, 1]) k.sphere(BRASS, 0.005, 1, 1, 1, sx * 0.05, 0.1, 0, 6, 4);
  k.into(g);
  g.userData = { name: 'Rauchtopf', footprint: 0.08 };
  return g;
}

// ---------------------------------------------------------------------------
// 3. Sprungplatte – flache Federplatte mit Membran und Leuchtring
// ---------------------------------------------------------------------------
export function buildSprungplatte({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const MEMB = 0x3d4b58;

  // Grundplatte (dunkles Eisen) mit Messing-Fußring
  k.cyl(IRON, 0.45, 0.43, 0.022, 0, 0.011, 0, 24);
  k.cyl(BRASS, 0.452, 0.452, 0.008, 0, 0.004, 0, 24, 0, 0, 0, undefined, true);
  // Federn ringsum (sichtbar von der Seite) mit Führungsstiften
  const top = 0.125, base = 0.022, N = 6;
  const sp = spring(THREE, 0.028, top - base, 4.5, 0.0075, 22);
  for (let i = 0; i < N; i++) {
    const a = i * Math.PI * 2 / N;
    const x = Math.sin(a) * 0.385, z = Math.cos(a) * 0.385;
    k.geo(STEEL, sp, x, base, z, 0, a);
    k.cyl(IRON, 0.009, 0.009, top - base, x, (top + base) / 2, z, 5);
  }
  // Zentrale Stütze (Rohr)
  k.cyl(IRON, 0.12, 0.09, top - base, 0, (top + base) / 2, 0, 8);
  // Oberer Stahlrahmen + Messingnieten
  k.cyl(STEEL, 0.43, 0.44, 0.03, 0, top + 0.015, 0, 24);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + Math.PI / 12;
    k.cyl(BRASS, 0.011, 0.011, 0.006, Math.sin(a) * 0.418, top + 0.031, Math.cos(a) * 0.418, 6);
  }
  // Membran (leicht gewölbt)
  const dome = new THREE.SphereGeometry(0.37, 24, 3, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.07, 1);
  k.geo(MEMB, dome, 0, top + 0.028, 0);
  // Leuchtring am Membranrand + Zielmarkierung (Ring, Kern, Strahlen)
  k.torus(rc, 0.385, 0.014, 0, top + 0.031, 0, 32, Math.PI * 2, Math.PI / 2, 0, 0, glow, 0.6);
  const y0 = top + 0.028;
  const domeY = (r) => y0 + 0.37 * 0.07 * Math.sqrt(Math.max(0, 1 - (r / 0.37) ** 2));
  k.torus(rc, 0.2, 0.009, 0, domeY(0.2) + 0.002, 0, 24, Math.PI * 2, Math.PI / 2, 0, 0, glow, 0.4);
  k.cyl(rc, 0.065, 0.065, 0.006, 0, domeY(0) + 0.001, 0, 12, 0, 0, 0, glow);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, r = 0.29;
    // Pfeilspitzen nach außen (Chevron) zwischen Innen- und Außenring
    for (const s of [-1, 1]) k.box(rc, 0.07, 0.006, 0.016, Math.sin(a) * r - Math.sin(a + s * 0.6) * 0.022, domeY(r) + 0.002,
      Math.cos(a) * r - Math.cos(a + s * 0.6) * 0.022, 0, a + Math.PI / 2 + s * 0.6 - Math.PI / 2 + Math.PI / 2, 0, glow);
  }
  k.into(g);
  g.userData = { name: 'Sprungplatte', footprint: 0.45 };
  return g;
}

// ---------------------------------------------------------------------------
// 4. Heilquelle – Dreibein-Laterne mit leuchtendem Kern
// ---------------------------------------------------------------------------
export function buildHeilquelle({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const WOOD = palette.woodDark;

  // Dreibein
  const hy = 0.3, fr = 0.2;
  const len = Math.hypot(fr, hy), tilt = Math.atan2(fr, hy);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const dx = Math.sin(a), dz = Math.cos(a);
    k.frame(frameM(THREE, dx * fr / 2, hy / 2, dz * fr / 2, 0, a, 0));
    k.cyl(WOOD, 0.017, 0.013, len + 0.02, 0, 0, 0, 6, -tilt);
    k.frame(null);
    k.cyl(BRASS, 0.022, 0.018, 0.022, dx * fr, 0.011, dz * fr, 6);  // Fußkappe
  }
  k.cyl(BRASS, 0.034, 0.034, 0.04, 0, hy, 0, 8);                   // Kopfmanschette
  k.cyl(rc, 0.036, 0.036, 0.01, 0, hy, 0, 8, 0, 0, 0, glow);
  // Mittelpfahl mit Verbandwicklung
  k.cyl(WOOD, 0.017, 0.02, 0.44, 0, 0.32, 0, 6);
  for (let i = 0; i < 4; i++) k.cyl(WHITE, 0.024, 0.024, 0.02, 0, 0.37 + i * 0.022, 0, 8, 0.25 * (i % 2 ? 1 : -1));
  // Laterne: Messingboden, Stäbe, Dach mit Ring
  const ly = 0.52;
  k.cyl(BRASS, 0.07, 0.06, 0.024, 0, ly, 0, 10);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    k.box(BRASS, 0.01, 0.12, 0.01, Math.sin(a) * 0.058, ly + 0.07, Math.cos(a) * 0.058, 0, a);
  }
  k.cyl(BRASS, 0.085, 0.03, 0.05, 0, ly + 0.155, 0, 10);
  k.cyl(BRASS, 0.075, 0.075, 0.01, 0, ly + 0.128, 0, 10);
  k.torus(BRASS, 0.018, 0.005, 0, ly + 0.188, 0, 8);
  // Leuchtkern: Kristall + Glutkugel
  const core = new THREE.OctahedronGeometry(0.042, 0); core.scale(1, 1.35, 1);
  k.geo(rc, core, 0, ly + 0.07, 0, 0, Math.PI / 4, 0, glow);
  k.sphere(rc, 0.012, 1, 1, 1, 0, ly + 0.17, 0, 6, 4, glow);
  // Blatt-Schild (Heilzeichen) vorn am Laternenboden
  const leaf = new THREE.Shape();
  leaf.moveTo(0, -0.026); leaf.quadraticCurveTo(0.025, -0.002, 0, 0.028); leaf.quadraticCurveTo(-0.025, -0.002, 0, -0.026);
  k.cyl(LEATHER_D, 0.032, 0.032, 0.006, 0, ly - 0.002, 0.066, 10, Math.PI / 2);
  k.geo(WHITE, new THREE.ExtrudeGeometry(leaf, { depth: 0.004, bevelEnabled: false, curveSegments: 4 }), 0, ly - 0.002, 0.069, 0, 0, -0.4);
  k.into(g);
  g.userData = { name: 'Heilquelle', footprint: 0.22 };
  return g;
}

// ---------------------------------------------------------------------------
// 5. Tarnumhang – gefaltetes, schimmerndes Tuch mit Spange
// ---------------------------------------------------------------------------
export function buildTarnumhang({ THREE, toon, palette, mesh, rarityColor, rng }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const FAB = 0x5d6f66, LINING = 0x3a3446;
  const shimmer = { roughness: 0.32, metalness: 0.35, emissive: rc, emissiveIntensity: 0.06 };
  const W = 0.4, D = 0.28, T = 0.026;

  // Weiche Lage: unterteilte Box, Oberseite leicht gewellt
  const layer = (w, d, seed) => {
    const b = new THREE.BoxGeometry(w, T, d, 8, 1, 6);
    const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      const u = 2 * x / w, v = 2 * z / d;
      const pillow = (1 - u ** 4) * (1 - v ** 4);           // Lage wölbt sich in der Mitte
      const wave = 0.005 * Math.sin(x * 26 + seed) * Math.cos(z * 17 + seed * 2) + 0.003 * Math.sin(x * 9 - z * 13 + seed);
      p.setY(i, y > 0 ? y + 0.007 * pillow + wave : y * (0.4 + 0.6 * pillow) + wave * 0.5);
      p.setX(i, x + 0.004 * Math.sin(z * 30 + seed));      // Kanten leicht unruhig
    }
    b.computeVertexNormals();
    return b;
  };
  // Faltbogen (halber Zylinder entlang x) an Ende z = ±d/2
  const bend = (c, w, y, z, side, opts) => {
    k.cyl(c, T, T, w, 0, y, z, 8, 0, 0, Math.PI / 2, opts, false, side > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI);
  };
  // Lagen: unten Futter (dunkel), darüber Außenstoff, oben kürzere Lage mit Kapuze
  k.geo(LINING, layer(W, D, 1), 0, T / 2, 0);
  bend(FAB, W, T, D / 2, 1, shimmer);
  k.geo(FAB, layer(W, D, 2), 0.006, T * 1.5, 0, 0, 0.012, 0, shimmer);
  bend(LINING, W - 0.01, T * 2, -D / 2, -1);
  k.geo(FAB, layer(W - 0.01, D, 3), -0.005, T * 2.5, 0, 0, -0.018, 0, shimmer);
  // Kapuze, zusammengelegt hinten oben
  k.sphere(FAB, 0.11, 1.35, 0.34, 0.72, 0.01, T * 3 + 0.006, -0.06, 10, 6, shimmer);
  k.sphere(FAB, 0.06, 1.2, 0.4, 0.9, -0.08, T * 3 + 0.008, -0.03, 8, 5, shimmer);
  k.sphere(LINING, 0.07, 1.3, 0.2, 0.6, 0, T * 3 + 0.02, -0.075, 8, 4);
  // Saum in Seltenheitsfarbe an den sichtbaren Kanten
  // Saum: leuchtende Borte auf dem vorderen Faltbogen, Zierrauten auf der Oberlage
  k.cyl(rc, T + 0.0015, T + 0.0015, W - 0.03, 0, T, D / 2, 3, 0, 0, Math.PI / 2, glow, true, -0.3, 0.6);
  k.cyl(rc, T + 0.0015, T + 0.0015, W - 0.04, 0, T * 2, -D / 2, 3, 0, 0, Math.PI / 2, glow, true, Math.PI - 0.3, 0.6);
  for (let i = 0; i < 3; i++) {
    const x = 0.06 + i * 0.045, y = T * 3 + 0.008;
    k.box(rc, 0.016, 0.004, 0.016, x - 0.005, y, 0.1 - i * 0.004, 0, Math.PI / 4 - 0.018, 0, glow);
  }
  // Lederriemen quer um das Bündel
  const sxr = 0.11;
  k.box(LEATHER_D, 0.035, 0.006, D + 0.02, sxr, T * 3 + 0.006, 0.0);
  k.box(LEATHER_D, 0.035, T * 3 + 0.008, 0.006, sxr, (T * 3) / 2 + 0.004, D / 2 + T + 0.004);
  k.box(BRASS, 0.04, 0.02, 0.008, sxr, T * 3 - 0.012, D / 2 + T + 0.008);
  // Spange: zwei Messingscheiben mit Kettchen, Seltenheitsstein in der Mitte
  const cy = T * 3 + 0.008, cz = 0.06;
  for (const sx of [-1, 1]) {
    k.cyl(BRASS, 0.026, 0.028, 0.008, sx * 0.05 - 0.04, cy, cz, 12);
    k.sphere(rc, 0.011, 1, 0.6, 1, sx * 0.05 - 0.04, cy + 0.006, cz, 8, 5, glow);
  }
  for (let i = 0; i < 4; i++) {
    k.torus(BRASS, 0.007, 0.002, -0.07 + 0.015 + i * 0.016, cy + 0.003, cz + 0.004 * Math.sin(i * 1.4), 6, Math.PI * 2, i % 2 ? Math.PI / 2 : 0, 0, 0);
  }
  k.into(g);
  g.userData = { name: 'Tarnumhang', footprint: 0.25 };
  return g;
}
