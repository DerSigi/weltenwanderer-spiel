// Ausrüstung (Bodenbeute aus Kisten): Federstiefel, Windsohlen, Lastenkraxe, Sanitasche,
// Pulsorter, Späherdrohne, Glutregen-Funkgerät.
// Eigenes Design im Fachwerk-Abenteuerstil trifft Technik (Leder, Messing, Stahl, Stoff).
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, +Y oben, Front zeigt nach +Z.
// Seltenheitsfarbe (rarityColor) erscheint jeweils als leuchtender Akzent.

const LEATHER = 0x7a4a2a;     // Leder
const LEATHER_D = 0x4a2c1a;   // dunkles Leder / Sohle
const BRASS = 0xc9a04a;       // Messing
const STEEL = 0x8c969c;       // blanker Stahl
const IRON = 0x3c4246;        // dunkles Eisen / Gummi
const CANVAS = 0xbfae80;      // Segeltuch
const OLIVE = 0x5f6a45;       // Feldfarbe
const WHITE = 0xf3efe4;       // gebrochenes Weiß
const RED = 0xc23a2c;         // Signalrot
const DEFAULT_RARITY = 0xb0b0b0;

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

// Seitenprofil (Punkte [z, y]) als Platte der Breite w extrudieren, zentriert auf x = 0.
function profile(THREE, pts, w, bevel = 0) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: w - bevel * 2, curveSegments: 4,
    bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  });
  g.translate(0, 0, -(w - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2); // Form-x -> Welt-z, Extrusion -> Welt-x
  return g;
}

// Ebene Form (Punkte [x, y]) mit Dicke d in +Z extrudieren (Rückseite bei z = 0).
function plate(THREE, pts, d, bevel = 0, curved = false) {
  let s;
  if (curved) s = pts; else s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, {
    depth: d, curveSegments: 5,
    bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  });
}

// Schuhspitze verjüngen: x-Werte vorne (z > z0) schmaler machen.
function taperToe(g, z0, z1, f) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z > z0) p.setX(i, p.getX(i) * (1 - f * Math.min(1, (z - z0) / (z1 - z0))));
  }
  g.computeVertexNormals();
  return g;
}

// Höhe der Profil-Oberkante an Position z (Segmente i0..i1 des Profils, z fallend)
function surfY(pts, i0, i1, z) {
  for (let i = i0; i < i1; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
    if (z <= z0 && z >= z1) return y0 + (y1 - y0) * (z - z0) / (z1 - z0);
  }
  return pts[i0][1];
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

function pairFrame(THREE, x, yaw, z = 0) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
}

// ---------------------------------------------------------------------------
// 1. Federstiefel – Doppelsprung
// ---------------------------------------------------------------------------
export function buildFederstiefel({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const S = 0.1;        // Sohlenoberkante (Federhöhe)
  const W = 0.1;        // Stiefelbreite

  // Stiefel-Grundkörper als Seitenprofil (Ferse hinten -z, Spitze +z)
  const bootPts = [
    [-0.13, 0], [0.12, 0], [0.145, 0.018], [0.145, 0.045], [0.12, 0.068], [0.06, 0.085],
    [0.015, 0.11], [-0.01, 0.17], [-0.02, 0.22], [-0.135, 0.225], [-0.145, 0.15], [-0.148, 0.06], [-0.14, 0.015],
  ];
  const springHeel = spring(THREE, 0.034, S - 0.03, 3.5, 0.006, 32);
  const springBall = spring(THREE, 0.028, S - 0.03, 3, 0.005, 26);
  // Oberfläche des Rists: Höhe y über der Sohle an Position z (für die Schnürung)
  const instep = (z) => {
    return surfY(bootPts, 4, 8, z);
  };

  for (const side of [-1, 1]) {
    k.frame(pairFrame(THREE, side * 0.07, side * 0.06, side * 0.015));
    const body = taperToe(profile(THREE, bootPts, W, 0.008), 0.02, 0.15, 0.32);
    k.geo(LEATHER, body, 0, S, 0);
    // Stulpe oben (umgeschlagen) + dunkle Öffnung
    k.cyl(LEATHER_D, 0.064, 0.068, 0.035, 0, S + 0.215, -0.078, 10);
    k.cyl(IRON, 0.05, 0.05, 0.01, 0, S + 0.229, -0.078, 10);
    // leuchtendes Seltenheitsband unter der Stulpe
    k.cyl(rc, 0.061, 0.061, 0.012, 0, S + 0.19, -0.078, 10, 0, 0, 0, glow);
    // Riemen mit Messingschnallen am Schaft
    for (const y of [0.12, 0.16]) {
      k.box(LEATHER_D, W + 0.012, 0.016, 0.115, 0, S + y, -0.08);
      k.box(BRASS, 0.008, 0.024, 0.026, side * (W / 2 + 0.008), S + y, -0.06);
    }
    // Schnürung am Rist
    for (let i = 0; i < 4; i++) {
      const z = 0.055 - i * 0.017, y = instep(z) + 0.006 + 0.002 * i;
      const a = Math.atan2(instep(z - 0.01) - instep(z + 0.01), 0.02);
      k.box(WHITE, 0.058, 0.006, 0.009, 0, S + y, z, -a, 0, 0);
    }
    k.box(LEATHER_D, 0.04, 0.012, 0.012, 0, S + 0.178, -0.012, 0.4); // Zungenrand
    // Messing-Zehenkappe
    k.sphere(BRASS, 0.045, 1.0, 0.55, 0.62, 0, S + 0.026, 0.122, 8, 5);
    // Sohle: Lederlaufsohle auf Messing-Federplatte
    k.box(LEATHER_D, W + 0.012, 0.016, 0.29, 0, S + 0.004, 0.005);
    k.box(BRASS, W + 0.004, 0.01, 0.27, 0, S - 0.008, 0.0);
    // Federn: groß unter der Ferse, kleiner unter dem Ballen; Fußplatten aus Eisen
    for (const [fz, fr, sg] of [[-0.085, 0.034, springHeel], [0.075, 0.028, springBall]]) {
      k.geo(STEEL, sg, 0, 0.012, fz);
      k.cyl(IRON, fr + 0.012, fr + 0.016, 0.012, 0, 0.006, fz, 10);
      k.cyl(rc, fr * 0.35, fr * 0.35, S - 0.03, 0, S / 2, fz, 6, 0, 0, 0, glow);
      k.cyl(BRASS, fr + 0.008, fr + 0.008, 0.008, 0, S - 0.016, fz, 10);
    }
    // Nieten an der Federplatte
    for (const z of [-0.12, -0.05, 0.04, 0.11]) for (const sx of [-1, 1]) k.box(BRASS, 0.006, 0.012, 0.012, sx * (W / 2 + 0.003), S - 0.008, z);
  }
  k.frame(null);
  k.into(g);
  g.userData = { name: 'Federstiefel', footprint: 0.25 };
  return g;
}

// ---------------------------------------------------------------------------
// 2. Windsohlen – schneller laufen
// ---------------------------------------------------------------------------
export function buildWindsohlen({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const UP = palette.clothBlue;
  const W = 0.088;

  const solePts = [[-0.13, 0], [0.1, 0], [0.135, 0.008], [0.152, 0.03], [0.14, 0.036], [-0.145, 0.036], [-0.15, 0.015]];
  const upperPts = [
    [-0.13, 0], [0.13, 0], [0.142, 0.014], [0.13, 0.03], [0.09, 0.046], [0.04, 0.06],
    [-0.02, 0.082], [-0.07, 0.092], [-0.11, 0.096], [-0.138, 0.116], [-0.152, 0.09], [-0.148, 0.04], [-0.14, 0.01],
  ];
  // Wind-/Flügelstreifen (Seitenansicht, nach hinten geschwungen)
  const streak = (y0, len, h) => [[0.06, y0], [0.02, y0 + h * 0.6], [-len, y0 + h * 1.3], [-len - 0.05, y0 + h * 1.6], [-len + 0.01, y0 + h * 0.4]];

  for (const side of [-1, 1]) {
    k.frame(pairFrame(THREE, side * 0.065, side * 0.08, -side * 0.02));
    // Sohle (hell, Gummi-Absatzband dunkel)
    k.geo(WHITE, taperToe(profile(THREE, solePts, W + 0.012, 0.004), 0.03, 0.15, 0.3));
    k.box(IRON, W + 0.016, 0.008, 0.24, 0, 0.004, 0.0);
    // Obermaterial
    k.geo(UP, taperToe(profile(THREE, upperPts, W, 0.008), 0.02, 0.14, 0.32), 0, 0.03, 0);
    // Zehenschutz + Fersenkappe hell
    k.box(WHITE, 0.064, 0.022, 0.032, 0, 0.044, 0.126, -0.55);
    k.box(WHITE, W + 0.006, 0.04, 0.03, 0, 0.062, -0.13, 0.15);
    // Zuglasche an der Ferse (Seltenheitsfarbe)
    k.box(rc, 0.02, 0.035, 0.008, 0, 0.13, -0.15, 0.35, 0, 0, glow);
    // Schnürung
    for (let i = 0; i < 4; i++) {
      const z = 0.07 - i * 0.024, y = 0.03 + surfY(upperPts, 3, 8, z) + 0.006;
      const a = Math.atan2(surfY(upperPts, 3, 8, z - 0.01) - surfY(upperPts, 3, 8, z + 0.01), 0.02);
      k.box(WHITE, 0.054, 0.008, 0.011, 0, y, z, -a, 0, 0);
    }
    // Einstieg (dunkel)
    k.sphere(LEATHER_D, 0.036, 1.12, 0.35, 1.5, 0, 0.03 + 0.093, -0.088, 10, 4);
    k.sphere(IRON, 0.03, 1.1, 0.3, 1.45, 0, 0.03 + 0.097, -0.088, 10, 4);
    // Windstreifen auf beiden Seiten, glühend
    for (const sx of [-1, 1]) {
      const xo = sx * (W / 2 + 0.003);
      for (const [y0, len, h] of [[0.05, 0.1, 0.016], [0.068, 0.12, 0.012], [0.032, 0.08, 0.011]]) {
        const pg = profile(THREE, streak(y0, len, h), 0.007);
        k.geo(rc, pg, xo, 0.0, 0, 0, 0, 0, glow);
      }
      // Messingniete vorn am Streifen
      k.cyl(BRASS, 0.007, 0.007, 0.006, xo + sx * 0.003, 0.061, 0.055, 8, 0, 0, Math.PI / 2);
    }
  }
  k.frame(null);
  k.into(g);
  g.userData = { name: 'Windsohlen', footprint: 0.25 };
  return g;
}

// ---------------------------------------------------------------------------
// 3. Lastenkraxe – Tragegestell mit Packsack
// ---------------------------------------------------------------------------
export function buildLastenkraxe({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const WOOD = palette.woodLight;
  const fz = -0.1; // Rahmenebene (hinten)

  // Holzrahmen: zwei Holme, Querhölzer
  for (const sx of [-1, 1]) {
    k.cyl(WOOD, 0.017, 0.014, 0.64, sx * 0.17, 0.32, fz, 6);
    k.cyl(BRASS, 0.019, 0.019, 0.02, sx * 0.17, 0.62, fz, 6);   // Messingkappen
    k.cyl(STEEL, 0.019, 0.019, 0.025, sx * 0.17, 0.015, fz, 6);  // Eisenschuh
  }
  for (const y of [0.18, 0.4, 0.6]) k.cyl(WOOD, 0.012, 0.012, 0.34, 0, y, fz, 6, 0, 0, Math.PI / 2);
  // Lastbrett unten (Stahlwinkel) mit Streben
  k.box(STEEL, 0.38, 0.016, 0.24, 0, 0.03, 0.01);
  k.box(STEEL, 0.38, 0.03, 0.012, 0, 0.045, 0.125);
  for (const sx of [-1, 1]) k.box(STEEL, 0.014, 0.014, 0.2, sx * 0.17, 0.1, 0.0, -0.65, 0, 0);

  // Packsack (Segeltuch) mit Schnürkragen und Deckelklappe
  const sackY = 0.04 + 0.2, sackZ = 0.02;
  const sack = new THREE.CylinderGeometry(0.135, 0.15, 0.4, 12, 1); sack.scale(1, 1, 0.72);
  k.geo(CANVAS, sack, 0, sackY, sackZ);
  k.sphere(CANVAS, 0.15, 1, 0.25, 0.72, 0, 0.04 + 0.005, sackZ, 12, 4);
  k.cyl(CANVAS, 0.12, 0.1, 0.05, 0, 0.465, sackZ, 10);
  const lid = new THREE.SphereGeometry(0.145, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2); lid.scale(1, 0.38, 0.75);
  k.geo(LEATHER, lid, 0, 0.44, sackZ + 0.005);
  k.box(LEATHER, 0.06, 0.18, 0.01, 0, 0.38, sackZ + 0.11, -0.08); // Klappenriemen vorn
  k.box(BRASS, 0.04, 0.03, 0.014, 0, 0.3, sackZ + 0.118);
  // Lederriemen um den Sack
  for (const y of [0.15, 0.32]) {
    const band = new THREE.CylinderGeometry(0.152, 0.152, 0.025, 12, 1, true); band.scale(1, 1, 0.74);
    k.geo(LEATHER_D, band, 0, y, sackZ);
    k.box(BRASS, 0.035, 0.032, 0.012, 0.06, y, sackZ + 0.11, 0, 0.35);
  }
  // Seitentaschen
  for (const sx of [-1, 1]) {
    k.box(LEATHER, 0.06, 0.14, 0.12, sx * 0.165, 0.17, sackZ);
    k.box(LEATHER_D, 0.066, 0.04, 0.124, sx * 0.165, 0.225, sackZ);
    k.box(BRASS, 0.01, 0.02, 0.02, sx * 0.2, 0.2, sackZ);
  }
  // Fronttasche
  k.box(CANVAS, 0.16, 0.11, 0.05, 0, 0.13, sackZ + 0.12);
  k.box(LEATHER, 0.165, 0.035, 0.055, 0, 0.18, sackZ + 0.122);
  // Deckenrolle oben, rot, mit Riemen
  k.cyl(palette.cloth, 0.05, 0.05, 0.42, 0, 0.53, -0.04, 10, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    k.cyl(LEATHER_D, 0.051, 0.051, 0.03, sx * 0.21, 0.53, -0.04, 10, 0, 0, Math.PI / 2);
    k.torus(LEATHER_D, 0.054, 0.008, sx * 0.12, 0.53, -0.04, 10, Math.PI * 2, 0, Math.PI / 2, 0);
  }
  // Schultergurte hinten (gebogen)
  for (const sx of [-1, 1]) k.torus(LEATHER_D, 0.16, 0.01, sx * 0.09, 0.36, fz - 0.015, 10, Math.PI, 0, Math.PI / 2, Math.PI / 2, undefined, 2.4);
  // Laterne seitlich am Holm (Seltenheitsfarbe leuchtet)
  const lx = 0.215, ly = 0.42;
  k.torus(BRASS, 0.018, 0.004, lx - 0.02, ly + 0.07, fz, 6, Math.PI, 0, 0, 0);
  k.cyl(BRASS, 0.03, 0.02, 0.02, lx, ly + 0.055, fz, 6);
  k.cyl(rc, 0.02, 0.02, 0.06, lx, ly + 0.015, fz, 6, 0, 0, 0, glow);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; k.box(BRASS, 0.005, 0.07, 0.005, lx + Math.cos(a) * 0.023, ly + 0.015, fz + Math.sin(a) * 0.023); }
  k.cyl(BRASS, 0.026, 0.028, 0.012, lx, ly - 0.02, fz, 6);

  k.into(g);
  g.userData = { name: 'Lastenkraxe', footprint: 0.3 };
  return g;
}

// ---------------------------------------------------------------------------
// 4. Sanitasche – Umhängetasche mit Blatt-im-Kreis-Zeichen
// ---------------------------------------------------------------------------
export function buildSanitasche({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const BAG = 0x6d7a55, BAG_D = 0x556142;
  const Wd = 0.32, Ht = 0.23, D = 0.11;

  const rr = (w, h, r, x0 = -w / 2, y0 = 0) => {
    const s = new THREE.Shape();
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
    s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
    s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
  };
  // Korpus
  const body = plate(THREE, rr(Wd, Ht, 0.045), D - 0.016, 0.008, true);
  k.geo(BAG, body, 0, 0.008, -(D - 0.016) / 2);
  // Klappe: über die Oberseite und vorn herunter, unten abgerundet
  const flapS = new THREE.Shape();
  const fw = Wd + 0.012, fh = 0.17, fy0 = Ht + 0.008 - fh;
  flapS.moveTo(-fw / 2, Ht + 0.008); flapS.lineTo(fw / 2, Ht + 0.008); flapS.lineTo(fw / 2, fy0 + 0.05);
  flapS.quadraticCurveTo(fw / 2, fy0, fw / 2 - 0.06, fy0); flapS.lineTo(-fw / 2 + 0.06, fy0);
  flapS.quadraticCurveTo(-fw / 2, fy0, -fw / 2, fy0 + 0.05); flapS.lineTo(-fw / 2, Ht + 0.008);
  k.geo(BAG_D, plate(THREE, flapS, 0.012, 0, true), 0, 0, D / 2 - 0.002);
  k.box(BAG_D, fw, 0.012, D + 0.012, 0, Ht + 0.014, 0.0);
  // Zeichen: weißer Ring mit Blatt auf dunklem Grund
  const cy = fy0 + fh * 0.55, cz = D / 2 + 0.01;
  k.cyl(LEATHER_D, 0.055, 0.055, 0.004, 0, cy, cz, 16, Math.PI / 2);
  k.torus(WHITE, 0.046, 0.007, 0, cy, cz + 0.003, 16, Math.PI * 2, 0, 0, 0, undefined, 0.5);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, -0.032); leaf.quadraticCurveTo(0.03, -0.005, 0, 0.034); leaf.quadraticCurveTo(-0.03, -0.005, 0, -0.032);
  k.geo(WHITE, plate(THREE, leaf, 0.004, 0, true), 0, cy, cz, 0, 0, -0.5);
  k.box(BAG_D, 0.003, 0.04, 0.003, 0.002, cy + 0.002, cz + 0.0045, 0, 0, -0.5); // Blattader
  k.box(WHITE, 0.004, 0.014, 0.004, 0.013, cy - 0.03, cz + 0.002, 0, 0, -0.5);    // Stiel
  // Verschluss: Lederzunge + Messingschnalle mit Seltenheits-Stein
  k.box(LEATHER, 0.035, 0.06, 0.008, 0, fy0 - 0.005, D / 2 + 0.012);
  k.box(BRASS, 0.04, 0.03, 0.01, 0, fy0 - 0.03, D / 2 + 0.012);
  k.sphere(rc, 0.009, 1, 1, 0.6, 0, fy0 - 0.03, D / 2 + 0.019, 6, 4, glow);
  // Seitentasche mit zwei Fläschchen (Seltenheitsfarbe)
  for (const sx of [-1, 1]) {
    k.box(BAG_D, 0.035, 0.11, 0.07, sx * (Wd / 2 + 0.014), 0.075, 0);
    if (sx > 0) for (const dz of [-0.016, 0.016]) {
      k.cyl(rc, 0.011, 0.011, 0.04, Wd / 2 + 0.014, 0.14, dz, 6, 0, 0, 0, glow);
      k.cyl(LEATHER, 0.007, 0.007, 0.012, Wd / 2 + 0.014, 0.164, dz, 6);
    } else k.box(BAG, 0.038, 0.03, 0.074, -(Wd / 2 + 0.014), 0.125, 0);
  }
  // Umhängeriemen (Bogen über der Tasche) mit Messingringen
  const sy = 0.17;
  k.torus(LEATHER, Wd / 2 + 0.04, 0.008, 0, sy, -0.005, 12, Math.PI, 0, 0, 0, undefined, 3.2);
  for (const sx of [-1, 1]) {
    k.torus(BRASS, 0.018, 0.004, sx * (Wd / 2 + 0.035), sy, -0.005, 8, Math.PI * 2, 0, Math.PI / 2, 0);
    k.box(LEATHER, 0.012, 0.06, 0.03, sx * (Wd / 2 + 0.008), sy - 0.03, -0.005);
  }
  // Nähte: helle Linie unten
  k.box(CANVAS, Wd - 0.06, 0.004, 0.004, 0, 0.03, D / 2 + 0.001);
  k.into(g);
  g.userData = { name: 'Sanitasche', footprint: 0.25 };
  return g;
}

// ---------------------------------------------------------------------------
// 5. Pulsorter – Herzschlag-Sensor
// ---------------------------------------------------------------------------
export function buildPulsorter({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const SCREEN = 0x1e3a34;

  // Griff: Lederwicklung mit Messingringen, Knauf
  k.cyl(BRASS, 0.026, 0.022, 0.016, 0, 0.008, 0, 10);
  k.cyl(LEATHER_D, 0.019, 0.021, 0.11, 0, 0.07, 0, 8);
  for (let i = 0; i < 4; i++) k.cyl(LEATHER, 0.0215, 0.0215, 0.008, 0, 0.03 + i * 0.024, 0, 8, 0.25, 0, 0);
  k.cyl(BRASS, 0.024, 0.024, 0.012, 0, 0.127, 0, 10);
  // Hals mit Auslöseknopf
  k.box(STEEL, 0.04, 0.04, 0.04, 0, 0.145, 0.0);
  k.cyl(RED, 0.008, 0.008, 0.012, 0, 0.125, 0.023, 8, Math.PI / 2);

  // Kopf: ovaler Bildschirm, nach vorn/oben geneigt
  const tilt = 0.55;
  const head = new THREE.Matrix4().compose(
    new THREE.Vector3(0, 0.205, 0.01), new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, 0, 0)), new THREE.Vector3(1.15, 1, 1));
  k.frame(head);
  const R = 0.07;
  k.cyl(STEEL, R, R + 0.004, 0.03, 0, 0, -0.012, 16, Math.PI / 2);          // Gehäuse
  k.torus(BRASS, R, 0.007, 0, 0, 0.004, 16, Math.PI * 2, 0, 0, 0, undefined, 0.9); // Lünette
  k.cyl(SCREEN, R - 0.006, R - 0.006, 0.006, 0, 0, 0.002, 16, Math.PI / 2);   // Bildschirm
  // Leuchtringe + Peilstrahl + Punkte
  for (const r of [0.018, 0.035, 0.052]) k.torus(rc, r, 0.0022, 0, 0, 0.0055, 16, Math.PI * 2, 0, 0, 0, glow, 0.5);
  k.box(rc, 0.003, 0.055, 0.002, 0.014, 0.025, 0.0058, 0, 0, -0.5, glow);
  k.cyl(rc, 0.007, 0.007, 0.004, 0, 0, 0.006, 8, Math.PI / 2, 0, 0, glow);
  k.cyl(rc, 0.006, 0.006, 0.004, 0.026, 0.03, 0.006, 8, Math.PI / 2, 0, 0, glow);
  k.cyl(rc, 0.005, 0.005, 0.004, -0.03, -0.028, 0.006, 8, Math.PI / 2, 0, 0, glow);
  // Fühler oben + Schrauben am Rand
  for (const sx of [-1, 1]) {
    k.cyl(BRASS, 0.004, 0.004, 0.035, sx * 0.03, R + 0.012, -0.012, 6, 0, 0, sx * 0.2);
    k.sphere(RED, 0.007, 1, 1, 1, sx * 0.034, R + 0.031, -0.012, 6, 4);
  }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; k.box(STEEL, 0.008, 0.008, 0.008, Math.cos(a) * (R + 0.002), Math.sin(a) * (R + 0.002), 0.01); }
  k.frame(null);
  // Kühlrippen auf der Rückseite
  for (let i = 0; i < 3; i++) k.box(IRON, 0.1, 0.008, 0.01, 0, 0.185 + i * 0.022, -0.028 - i * 0.012, -tilt);
  k.into(g);
  g.userData = { name: 'Pulsorter', footprint: 0.15 };
  return g;
}

// ---------------------------------------------------------------------------
// 6. Späherdrohne – Quadrocopter mit Kameraauge
// ---------------------------------------------------------------------------
export function buildSpaeherdrohne({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const BODY = palette.metal;
  const by = 0.085; // Rumpfhöhe (Mitte)
  const A = 0.13;   // Motorabstand je Achse

  // Kufen
  for (const sx of [-1, 1]) {
    k.cyl(IRON, 0.006, 0.006, 0.2, sx * 0.055, 0.006, 0, 6, Math.PI / 2);
    for (const sz of [-1, 1]) k.cyl(IRON, 0.005, 0.005, 0.075, sx * 0.05, 0.04, sz * 0.05, 5, 0, 0, sx * 0.15);
  }
  // Rumpf: abgeflachte Kapsel + Messingdeckel + Kühlschlitze
  k.sphere(BODY, 0.075, 1.05, 0.5, 1.25, 0, by, 0, 12, 8);
  k.sphere(BRASS, 0.05, 1, 0.45, 1.1, 0, by + 0.022, -0.01, 10, 5);
  k.cyl(BRASS, 0.012, 0.012, 0.012, 0, by + 0.045, -0.01, 8);
  for (let i = 0; i < 3; i++) k.box(IRON, 0.07, 0.004, 0.006, 0, by + 0.02, -0.06 - i * 0.012, 0.6);
  // Ausleger + Motoren + Schutzringe
  const motors = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const mx = sx * A, mz = sz * A;
    k.box(BODY, 0.022, 0.014, Math.hypot(A, A) - 0.03, mx / 2, by + 0.005, mz / 2, 0, Math.atan2(mx, mz), 0);
    k.cyl(IRON, 0.018, 0.02, 0.03, mx, by + 0.012, mz, 8);
    k.cyl(BRASS, 0.008, 0.008, 0.012, mx, by + 0.032, mz, 6);
    k.torus(BRASS, 0.072, 0.005, mx, by + 0.03, mz, 16, Math.PI * 2, Math.PI / 2, 0, 0, undefined, 1.8);
    // Streben zum Schutzring
    k.box(BODY, 0.1, 0.006, 0.008, mx + sx * 0.035, by + 0.025, mz, 0, 0, 0);
    // Positionslicht in Seltenheitsfarbe
    k.sphere(rc, 0.008, 1, 1, 1, mx + sx * 0.074, by + 0.03, mz, 6, 4, glow);
    motors.push([mx, mz, sx * sz]);
  }
  // Kameraauge vorn unten: Kugel, Linse leuchtet
  k.sphere(IRON, 0.032, 1, 1, 1, 0, by - 0.022, 0.07, 10, 8);
  k.cyl(BRASS, 0.022, 0.022, 0.01, 0, by - 0.022, 0.098, 12, Math.PI / 2);
  k.cyl(rc, 0.015, 0.015, 0.006, 0, by - 0.022, 0.104, 12, Math.PI / 2, 0, 0, glow);
  k.into(g);

  // Rotoren: je eigenes Mesh für die Animation
  const rotors = [];
  const bladeMat = toon(IRON);
  for (const [mx, mz, dir] of motors) {
    const blades = new THREE.BoxGeometry(0.13, 0.003, 0.016);
    const b2 = blades.clone(); b2.rotateY(Math.PI / 2);
    const rot = mesh(mergeTwo(THREE, blades, b2), bladeMat);
    rot.position.set(mx, by + 0.04, mz);
    rot.userData.dir = dir;
    g.add(rot); rotors.push(rot);
  }
  g.userData = {
    name: 'Späherdrohne', footprint: 0.25,
    update: (t) => { for (const r of rotors) r.rotation.y = t * 40 * r.userData.dir; },
  };
  return g;
}

function mergeTwo(THREE, a, b) {
  const A = a.toNonIndexed(), B = b.toNonIndexed();
  const pos = new Float32Array([...A.attributes.position.array, ...B.attributes.position.array]);
  const nor = new Float32Array([...A.attributes.normal.array, ...B.attributes.normal.array]);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------------------
// 7. Glutregen-Funkgerät – Luftschlag-Anforderung
// ---------------------------------------------------------------------------
export function buildGlutregenFunk({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? DEFAULT_RARITY;
  const glow = { emissive: rc, emissiveIntensity: 0.8 };
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const W = 0.24, H = 0.2, D = 0.13, y0 = 0.02;
  const cy = y0 + H / 2;

  // Gehäuse auf Füßen, Eckschoner aus Eisen
  k.box(OLIVE, W, H, D, 0, cy, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(IRON, 0.03, H + 0.006, 0.03, sx * (W / 2 - 0.01), cy, sz * (D / 2 - 0.01));
    k.box(IRON, 0.035, y0, 0.035, sx * (W / 2 - 0.02), y0 / 2, sz * (D / 2 - 0.02));
  }
  // rotes Signalband rundum + Warnzeichen (Pfeile nach unten = "vom Himmel")
  k.box(RED, W + 0.004, 0.022, D + 0.004, 0, y0 + H - 0.03, 0);
  for (let i = 0; i < 3; i++) {
    const cx = -0.05 + i * 0.05;
    k.box(RED, 0.026, 0.008, 0.004, cx - 0.008, y0 + 0.03, D / 2 + 0.002, 0, 0, -0.75);
    k.box(RED, 0.026, 0.008, 0.004, cx + 0.008, y0 + 0.03, D / 2 + 0.002, 0, 0, 0.75);
  }
  // Frontplatte
  const fz = D / 2 + 0.003;
  k.box(IRON, W - 0.05, 0.11, 0.006, 0, y0 + 0.11, fz);
  // Frequenzanzeige (Seltenheitsfarbe)
  k.box(rc, 0.09, 0.03, 0.004, -0.035, y0 + 0.14, fz + 0.004, 0, 0, 0, glow);
  k.box(BRASS, 0.1, 0.004, 0.006, -0.035, y0 + 0.157, fz + 0.003);
  k.box(BRASS, 0.1, 0.004, 0.006, -0.035, y0 + 0.123, fz + 0.003);
  // Drehknöpfe (Messing) + roter Anforderungsknopf mit Klappe
  for (const [x, r] of [[-0.06, 0.014], [-0.015, 0.011]]) {
    k.cyl(BRASS, r, r, 0.016, x, y0 + 0.085, fz + 0.008, 10, Math.PI / 2);
    k.box(IRON, 0.003, r * 1.6, 0.004, x, y0 + 0.085, fz + 0.017);
  }
  k.cyl(RED, 0.017, 0.017, 0.014, 0.055, y0 + 0.1, fz + 0.007, 10, Math.PI / 2);
  k.box(STEEL, 0.04, 0.006, 0.03, 0.055, y0 + 0.125, fz + 0.016, 0.3);
  k.cyl(rc, 0.005, 0.005, 0.006, 0.055, y0 + 0.13, fz + 0.004, 6, Math.PI / 2, 0, 0, glow);
  // Tragegriff (Leder) oben
  k.torus(LEATHER, 0.06, 0.008, 0, y0 + H, 0, 10, Math.PI, 0, 0, 0, undefined, 2.2);
  for (const sx of [-1, 1]) k.box(BRASS, 0.02, 0.012, 0.03, sx * 0.06, y0 + H + 0.004, 0);
  // Antenne: Messingfuß, Stahlpeitsche, rote Spitze
  const ax = -W / 2 + 0.035, az = -D / 2 + 0.03;
  k.cyl(BRASS, 0.014, 0.016, 0.03, ax, y0 + H + 0.015, az, 8);
  k.cyl(IRON, 0.004, 0.0025, 0.26, ax, y0 + H + 0.16, az, 5);
  k.sphere(RED, 0.008, 1, 1, 1, ax, y0 + H + 0.29, az, 6, 4);
  for (const t of [0.08, 0.16]) k.cyl(BRASS, 0.0055, 0.0055, 0.008, ax, y0 + H + 0.03 + t, az, 6);
  // Handhörer in Halterung an der linken Seite
  const hx = W / 2 + 0.028, hy = y0 + 0.11;
  k.box(IRON, 0.012, 0.03, 0.03, W / 2 + 0.006, hy - 0.04, 0);
  k.box(IRON, 0.012, 0.03, 0.03, W / 2 + 0.006, hy + 0.04, 0);
  k.box(IRON, 0.028, 0.14, 0.03, hx, hy, 0.0);
  k.cyl(IRON, 0.024, 0.02, 0.03, hx, hy + 0.075, 0.012, 10, Math.PI / 2);
  k.cyl(IRON, 0.022, 0.018, 0.026, hx, hy - 0.075, 0.012, 10, Math.PI / 2);
  k.box(RED, 0.012, 0.024, 0.006, hx, hy, 0.017);  // Sprechtaste
  // Spiralkabel vom Hörer zum Gerät
  const cable = spring(THREE, 0.008, 0.1, 9, 0.0025, 90);
  k.geo(IRON, cable, hx - 0.002, y0 + 0.01, -0.035);
  k.into(g);
  g.userData = { name: 'Glutregen-Funkgerät', footprint: 0.2 };
  return g;
}
