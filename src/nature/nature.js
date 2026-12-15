// Vegetation und Felsen – optimiert für InstancedMesh.
// Regeln: max. 3 Meshes (eins pro Material), ~400 Dreiecke, alle Meshes direkte Kinder,
// Transformationen in die Geometrie gebacken, footprint = 0, kein update.

// ---------- Hilfsfunktionen ----------

/** Nicht-indizierte Kopie, nur Position (Normalen werden später neu berechnet). */
function flat(THREE, geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.getAttribute('position').clone());
  if (g.getAttribute('color')) out.setAttribute('color', g.getAttribute('color').clone());
  return out;
}

/** Fügt mehrere Geometrien zu einer flach schattierten Geometrie zusammen. */
function merge(THREE, geos, { normals = 'flat' } = {}) {
  const parts = geos.map(g => flat(THREE, g));
  const total = parts.reduce((n, p) => n + p.getAttribute('position').array.length, 0);
  const pos = new Float32Array(total);
  const hasColor = parts.some(p => p.getAttribute('color'));
  const col = hasColor ? new Float32Array(total) : null;
  let o = 0;
  for (const p of parts) {
    const a = p.getAttribute('position').array;
    pos.set(a, o);
    if (col) {
      const c = p.getAttribute('color');
      if (c) col.set(c.array, o); else col.fill(1, o, o + a.length);
    }
    o += a.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeVertexNormals();
  if (normals === 'up') {
    // Für dünne Blätter/Halme: Normalen nach oben kippen → keine dunklen Rückseiten.
    const n = out.getAttribute('normal');
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i) * 0.35, y = Math.abs(n.getY(i)) * 0.35 + 0.9, z = n.getZ(i) * 0.35;
      const l = Math.hypot(x, y, z);
      n.setXYZ(i, x / l, y / l, z / l);
    }
  }
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/** Verformt Vertices konsistent (gleiche Position → gleicher Versatz), auch bei nicht-indizierter Geometrie. */
function jitter(geo, rng, amount, { yScale = 1 } = {}) {
  const p = geo.getAttribute('position');
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = map.get(key);
    if (!d) {
      d = [(rng() - 0.5) * 2 * amount, (rng() - 0.5) * 2 * amount * yScale, (rng() - 0.5) * 2 * amount];
      map.set(key, d);
    }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  p.needsUpdate = true;
  return geo;
}

/** Verformter Laub-Ballen: Ikosaeder, verzerrt, skaliert, verschoben. */
function blob(THREE, rng, r, x, y, z, { detail = 1, sy = 0.85, amt = 0.13 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  jitter(g, rng, amt);
  g.rotateY(rng() * Math.PI * 2);
  g.scale(r, r * sy, r);
  g.translate(x, y, z);
  return g;
}

/** Leicht geneigter, verjüngter Ast/Stamm von a nach b. */
function limb(THREE, r0, r1, a, b, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

function group(THREE, mesh, name, parts, { shadows = true } = {}) {
  const g = new THREE.Group();
  for (const [geo, mat] of parts) {
    const m = mesh(geo, mat);
    if (!shadows) m.castShadow = m.receiveShadow = false;
    g.add(m);
  }
  g.userData = { name, footprint: 0 };
  return g;
}

// ---------- Bäume ----------

export function buildOakTree({ THREE, toon, palette, mesh, rng }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lean = (rng() - 0.5) * 0.4;
  // Stamm mit Wurzelfuß und zwei Hauptästen
  const top = V(lean, 4.2, lean * 0.5);
  const trunk = merge(THREE, [
    limb(THREE, 0.55, 0.32, V(0, -0.4, 0), top, 7),
    (() => { const c = new THREE.ConeGeometry(0.85, 1.1, 7, 1, true); c.translate(0, 0.15, 0); return c; })(),
    limb(THREE, 0.24, 0.1, V(lean * 0.8, 3.4, 0), V(-1.7, 5.6, 0.6), 4),
    limb(THREE, 0.22, 0.1, V(lean, 3.8, 0), V(1.6, 5.5, -0.7), 4),
    limb(THREE, 0.2, 0.08, V(lean, 4.0, 0), V(0.2, 6.0, 1.4), 4),
  ]);
  // Krone: helle obere Ballen, dunklere untere/innere Ballen
  const light = [], dark = [];
  const cy = 6.4;
  light.push(blob(THREE, rng, 2.5, lean, cy + 0.6, 0, { amt: 0.12 }));
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.6;
    const r = 1.6 + rng() * 0.4;
    const target = i % 2 === 0 ? light : dark;
    target.push(blob(THREE, rng, 1.8 + rng() * 0.4, lean + Math.cos(a) * r, cy - 0.5 + rng() * 0.9, Math.sin(a) * r, { amt: 0.14, detail: i === 3 ? 0 : 1 }));
  }
  dark.push(blob(THREE, rng, 1.6, lean * 0.5, cy - 1.3, 0, { detail: 0, sy: 0.6, amt: 0.1 }));
  light.push(blob(THREE, rng, 1.3, lean + 0.4, cy + 2.1, -0.3, { detail: 0, amt: 0.08 }));
  return group(THREE, mesh, 'Eiche', [
    [trunk, toon(palette.wood)],
    [merge(THREE, light), toon(palette.leaf)],
    [merge(THREE, dark), toon(palette.leafDark)],
  ]);
}

export function buildPineTree({ THREE, toon, palette, mesh, rng }) {
  const trunk = merge(THREE, [
    (() => { const c = new THREE.CylinderGeometry(0.16, 0.42, 4.2, 6, 1, true); c.translate(0, 1.7, 0); return c; })(),
    (() => { const c = new THREE.ConeGeometry(0.65, 0.8, 6, 1, true); c.translate(0, 0, 0); return c; })(),
  ]);
  const tiers = 5;
  const a = [], b = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = 3.0 - t * 2.1 + (rng() - 0.5) * 0.3;
    const h = 3.6 - t * 1.0;
    const y = 2.2 + i * 2.0;
    const c = new THREE.ConeGeometry(r, h, 10, 1, false);
    // Unterkante leicht zackig / hängend, Spitze minimal schief
    const p = c.getAttribute('position');
    const tipX = (rng() - 0.5) * 0.25, tipZ = (rng() - 0.5) * 0.25;
    for (let k = 0; k < p.count; k++) {
      if (p.getY(k) > 0) { p.setX(k, p.getX(k) + tipX); p.setZ(k, p.getZ(k) + tipZ); }
      else if (Math.hypot(p.getX(k), p.getZ(k)) > 0.01) {
        const ang = Math.atan2(p.getZ(k), p.getX(k));
        p.setY(k, p.getY(k) - 0.25 * (Math.sin(ang * 5 + i) * 0.5 + 0.5));
      }
    }
    c.rotateY(rng() * Math.PI);
    c.translate(0, y + h / 2, 0);
    (i % 2 === 0 ? a : b).push(c);
  }
  return group(THREE, mesh, 'Kiefer', [
    [trunk, toon(palette.woodDark)],
    [merge(THREE, a), toon(0x3f6e3c)],
    [merge(THREE, b), toon(palette.leafDark)],
  ]);
}

export function buildBirchTree({ THREE, toon, palette, mesh, rng }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lx = (rng() - 0.5) * 0.5, lz = (rng() - 0.5) * 0.5;
  const mid = V(lx * 0.5, 4.0, lz * 0.5);
  const top = V(lx, 8.2, lz);
  const trunk = merge(THREE, [
    limb(THREE, 0.24, 0.17, V(0, -0.3, 0), mid, 6),
    limb(THREE, 0.17, 0.07, mid, top, 6),
    limb(THREE, 0.09, 0.04, V(lx * 0.6, 5.0, lz * 0.6), V(lx - 1.3, 6.8, lz + 0.3), 4),
    limb(THREE, 0.08, 0.035, V(lx * 0.7, 5.8, lz * 0.7), V(lx + 1.2, 7.3, lz - 0.4), 4),
  ]);
  // Rindenstriche: dünne dunkle Bänder, teilweise um den Stamm
  const marks = [];
  for (let i = 0; i < 7; i++) {
    const y = 0.4 + i * 0.75 + rng() * 0.3;
    const t = y / 8.2;
    const rad = (y < 4 ? 0.24 - (0.07 * y) / 4.3 : 0.17 - (0.1 * (y - 4)) / 4.2) + 0.012;
    const arc = 2.0 + rng() * 2.5;
    const m = new THREE.CylinderGeometry(rad, rad, 0.07 + rng() * 0.06, 3, 1, true, rng() * 6.28, arc);
    m.translate(lx * t, y, lz * t);
    marks.push(m);
  }
  // Lockere Krone: viele kleine, kantige Laubtupfer entlang der oberen Äste
  const crown = [];
  crown.push(blob(THREE, rng, 1.05, lx, 8.6, lz, { detail: 1, sy: 1.0, amt: 0.15 }));
  crown.push(blob(THREE, rng, 0.8, lx - 1.25, 7.0, lz + 0.3, { detail: 0, sy: 0.9, amt: 0.1 }));
  crown.push(blob(THREE, rng, 0.75, lx + 1.15, 7.4, lz - 0.4, { detail: 0, sy: 0.9, amt: 0.1 }));
  for (let i = 0; i < 10; i++) {
    const y = 5.0 + rng() * 4.6;
    const spread = 0.5 + 1.0 * Math.sin(Math.PI * Math.min(1, (y - 4.6) / 5.2));
    const a = i * 2.4 + rng() * 0.6;
    const r = 0.35 + rng() * 0.3;
    crown.push(blob(THREE, rng, r, lx + Math.cos(a) * spread, y, lz + Math.sin(a) * spread, { detail: 0, sy: 0.9, amt: 0.08 }));
  }
  return group(THREE, mesh, 'Birke', [
    [trunk, toon(0xece6d8)],
    [merge(THREE, marks), toon(0x3b3833)],
    [merge(THREE, crown), toon(0x9cc45c)],
  ]);
}

// ---------- Busch ----------

export function buildBush({ THREE, toon, palette, mesh, rng }) {
  const balls = [[0.7, 0, 0.62, 0], [0.55, 0.42, 0.45, 0.22], [0.52, -0.4, 0.42, -0.18], [0.45, -0.15, 0.38, 0.42]];
  const leaves = balls.slice(0, 3).map(([r, x, y, z]) => blob(THREE, rng, r, x, y, z, { amt: 0.1, sy: 0.88 }));
  const dark = [
    blob(THREE, rng, 0.45, -0.15, 0.38, 0.42, { detail: 0, sy: 0.85, amt: 0.06 }),
    blob(THREE, rng, 0.5, 0.15, 0.28, -0.42, { detail: 0, sy: 0.75, amt: 0.06 }),
  ];
  // Beeren als kleine Oktaeder (8 Dreiecke), knapp außerhalb der Ballen-Oberflächen
  const berries = [];
  for (let i = 0; i < 10; i++) {
    const [r, x, y, z] = balls[i % 3];
    const a = rng() * Math.PI * 2, el = 0.1 + rng() * 0.9;
    const b = new THREE.OctahedronGeometry(0.06, 0);
    b.translate(x + Math.cos(a) * Math.cos(el) * r * 1.08, y + Math.sin(el) * r * 0.88 * 1.08, z + Math.sin(a) * Math.cos(el) * r * 1.08);
    berries.push(b);
  }
  return group(THREE, mesh, 'Busch', [
    [merge(THREE, [...leaves]), toon(palette.leaf)],
    [merge(THREE, [...dark]), toon(palette.leafDark)],
    [merge(THREE, berries), toon(0xc23a3a)],
  ]);
}

// ---------- Felsen ----------

function rockGeo(THREE, rng, r, { detail = 1, amt = 0.22, sy = 0.7, sink = 0.25 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  jitter(g, rng, amt);
  // Abflachen der Oberseite für einen kantigen, geschichteten Look
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.55) p.setY(i, 0.55 + (p.getY(i) - 0.55) * 0.35);
  g.rotateY(rng() * Math.PI * 2);
  g.scale(r * (0.9 + rng() * 0.3), r * sy, r * (0.8 + rng() * 0.3));
  g.translate(0, r * sy * (1 - sink * 2) * 0.9, 0);
  return g;
}

function mossFrom(THREE, geo, minY, lift) {
  const src = flat(THREE, geo).getAttribute('position');
  const out = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < src.count; i += 3) {
    a.fromBufferAttribute(src, i); b.fromBufferAttribute(src, i + 1); c.fromBufferAttribute(src, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    if (n.y > minY) for (const v of [a, b, c]) out.push(v.x, v.y + lift, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return g;
}

export function buildRockLarge({ THREE, toon, palette, mesh, rng }) {
  const main = rockGeo(THREE, rng, 2.1, { amt: 0.2, sy: 1.05, sink: 0.22 });
  const side = rockGeo(THREE, rng, 1.0, { detail: 0, amt: 0.15, sy: 0.75 });
  side.translate(1.8, -0.15, 0.9);
  const pebble = rockGeo(THREE, rng, 0.5, { detail: 0, amt: 0.12, sy: 0.7 });
  pebble.translate(-1.6, -0.05, 1.3);
  // Moos: nach oben zeigende Dreiecke des Felsens, leicht angehoben
  const moss = mossFrom(THREE, main, 0.8, 0.03);
  return group(THREE, mesh, 'Großer Fels', [
    [merge(THREE, [main]), toon(palette.rock)],
    [merge(THREE, [side, pebble]), toon(palette.rockDark)],
    [merge(THREE, [moss]), toon(palette.leaf)],
  ]);
}

export function buildRockSmall({ THREE, toon, palette, mesh, rng }) {
  const main = rockGeo(THREE, rng, 0.45, { amt: 0.2, sy: 0.75, sink: 0.2 });
  const chip = rockGeo(THREE, rng, 0.18, { detail: 0, amt: 0.12, sy: 0.7 });
  chip.translate(0.45, -0.02, 0.2);
  return group(THREE, mesh, 'Kleiner Stein', [
    [merge(THREE, [main]), toon(palette.rock)],
    [merge(THREE, [chip]), toon(palette.rockDark)],
  ]);
}

// ---------- Kleinzeug ----------

/** Spitzer, gebogener Halm aus 3 Dreiecken (Halme stehen gekreuzt im Büschel). */
function blade(THREE, rng, x, z, h, w, ang, bend) {
  const dx = Math.cos(ang), dz = Math.sin(ang);     // Biegerichtung
  const px = -dz * w / 2, pz = dx * w / 2;          // Breitenrichtung
  const midH = h * 0.55, mb = bend * 0.35;
  const v = [
    [x - px, 0, z - pz], [x + px, 0, z + pz],
    [x - px * 0.6 + dx * mb, midH, z - pz * 0.6 + dz * mb], [x + px * 0.6 + dx * mb, midH, z + pz * 0.6 + dz * mb],
    [x + dx * bend, h, z + dz * bend],
  ];
  const tri = [0, 1, 3, 0, 3, 2, 2, 3, 4];
  const pos = new Float32Array(tri.length * 3);
  tri.forEach((k, i) => pos.set(v[k], i * 3));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return g;
}

export function buildFlowers({ THREE, toon, palette, mesh, rng }) {
  const stems = [], heads = [];
  const colors = [[1, 1, 0.96], [1, 0.85, 0.25], [0.65, 0.45, 0.85]];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.5, r = 0.06 + rng() * 0.12;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = 0.25 + rng() * 0.15;
    const tilt = 0.04 + rng() * 0.05;
    const tx = x + Math.cos(a) * tilt, tz = z + Math.sin(a) * tilt;
    stems.push(blade(THREE, rng, x, z, h, 0.025, a, tilt));
    // Blüte: flacher Stern (Kegel, 5 Seiten) + Mitte
    const col = colors[i % 3];
    const petal = new THREE.ConeGeometry(0.055, 0.03, 5, 1, false);
    petal.rotateX(Math.PI); // offene Seite nach oben
    petal.rotateY(rng() * 6.28);
    petal.translate(tx, h + 0.01, tz);
    const cp = new Float32Array(petal.getAttribute('position').count * 3);
    for (let k = 0; k < cp.length; k += 3) cp.set(col, k);
    petal.setAttribute('color', new THREE.BufferAttribute(cp, 3));
    heads.push(petal);
    const center = new THREE.OctahedronGeometry(0.018, 0);
    center.translate(tx, h + 0.03, tz);
    const cc = new Float32Array(center.getAttribute('position').count * 3);
    const cCol = i % 3 === 1 ? [0.85, 0.5, 0.15] : [1, 0.82, 0.2];
    for (let k = 0; k < cc.length; k += 3) cc.set(cCol, k);
    center.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    heads.push(center);
  }
  // ein paar Blätter am Boden
  for (let i = 0; i < 4; i++) {
    const a = rng() * 6.28;
    stems.push(blade(THREE, rng, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.14, 0.07, a, 0.12));
  }
  return group(THREE, mesh, 'Blumen', [
    [merge(THREE, stems, { normals: 'up' }), toon(palette.leafDark, { side: THREE.DoubleSide })],
    [merge(THREE, heads), toon(0xffffff, { vertexColors: true })],
  ], { shadows: false });
}

export function buildGrassTuft({ THREE, toon, palette, mesh, rng }) {
  const a = [], b = [];
  const n = 6 + Math.floor(rng() * 2); // 6–7 Halme à 3 Dreiecke = max. 21
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rng() * 0.6;
    const r = 0.03 + rng() * 0.07;
    const h = 0.4 + rng() * 0.25;
    const bl = blade(THREE, rng, Math.cos(ang) * r, Math.sin(ang) * r, h, 0.06 + rng() * 0.03, ang, 0.15 + rng() * 0.2);
    (i % 2 ? a : b).push(bl);
  }
  return group(THREE, mesh, 'Grasbüschel', [
    [merge(THREE, a, { normals: 'up' }), toon(0xa9d06a, { side: THREE.DoubleSide })],
    [merge(THREE, b, { normals: 'up' }), toon(0x7aaa4a, { side: THREE.DoubleSide })],
  ], { shadows: false });
}
