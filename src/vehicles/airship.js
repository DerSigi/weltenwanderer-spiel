// Absprung-Luftschiff ("Flickenwal") und Gleitschirm.
// Eigenes Design: bunt geflicktes Lastluftschiff mit Holz-Gondel und Heckrampe.
// Flugrichtung -Z, +Y oben. Nur THREE aus dem Parameter, nur toon-Materialien.

const ROPE = 0xa8875a;
const LEATHER = 0x6b4329;
const LAMP = 0xffd27a;
const DARK = 0x2f2a26;

// ---------- kleiner Baukasten: Geometrien je Farbe sammeln und zusammenführen ----------
function mergeGeos(THREE, geos) {
  let n = 0;
  const flat = geos.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    n += ng.attributes.position.count;
    return ng;
  });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of flat) {
    pos.set(g.attributes.position.array, o);
    nor.set(g.attributes.normal.array, o);
    o += g.attributes.position.count * 3;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}

function makeKit(THREE, toon) {
  const parts = new Map();
  const tmp = new THREE.Object3D();
  const Y = new THREE.Vector3(0, 1, 0);
  function add(color, geo, opts) {
    const key = String(color) + (opts ? JSON.stringify(opts) : '');
    if (!parts.has(key)) parts.set(key, { color, opts, geos: [] });
    parts.get(key).geos.push(geo);
  }
  function put(color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts) {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(1, 1, 1);
    tmp.updateMatrix();
    geo.applyMatrix4(tmp.matrix);
    add(color, geo, opts);
  }
  const k = {
    add, put,
    box(c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, opts) {
      put(c, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz, opts);
    },
    // Stab/Seil zwischen zwei Punkten
    rod(c, a, b, r = 0.05, seg = 4, opts) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const d = B.clone().sub(A); const len = d.length();
      const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
      const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
      g.applyQuaternion(q);
      const m = A.add(B).multiplyScalar(0.5);
      g.translate(m.x, m.y, m.z);
      add(c, g, opts);
    },
    // Polylinie als Seil
    line(c, pts, r = 0.05, seg = 4) {
      for (let i = 0; i < pts.length - 1; i++) k.rod(c, pts[i], pts[i + 1], r, seg);
    },
    build(group, mesh) {
      for (const { color, opts, geos } of parts.values()) {
        group.add(mesh(mergeGeos(THREE, geos), toon(color, opts)));
      }
      parts.clear();
    },
  };
  return k;
}

// Loft: Liste von Querschnitten (je Array von [x,y,z]) zu einer Fläche verbinden.
function loft(THREE, sections, closed = false) {
  const m = sections[0].length;
  const pos = [];
  for (const s of sections) for (const p of s) pos.push(p[0], p[1], p[2]);
  const idx = [];
  const cols = closed ? m : m - 1;
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * m + j, b = i * m + ((j + 1) % m), c = (i + 1) * m + j, d = (i + 1) * m + ((j + 1) % m);
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// =====================================================================================
export function buildAirship({ THREE, toon, palette, mesh, rng }) {
  const g = new THREE.Group();
  const k = makeKit(THREE, toon);
  const P = palette;

  // ---------------- Ballon ----------------
  const BC = 12.2;      // Höhe der Ballonachse
  const HL = 20;        // halbe Länge
  const R = 6.4;        // Radius
  // Profil: s = Position entlang Achse (+ = Bug/-Z), r = Radius
  const prof = (s) => {
    const u = s / HL;
    if (u >= 0) return R * Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), 0.5);
    return R * Math.pow(Math.max(0, 1 - Math.pow(-u, 1.7)), 0.62);
  };
  const profPts = [];
  const NS = 22;
  for (let i = 0; i <= NS; i++) {
    const s = -HL + (2 * HL * i) / NS;
    profPts.push(new THREE.Vector2(Math.max(prof(s), i === 0 || i === NS ? 0 : 0.05), s));
  }
  // Oberflächenpunkt: s entlang Achse, phi = 0 oben, PI unten
  const surf = (s, phi, off = 0) => {
    const r = prof(s) + off;
    return [r * Math.sin(phi), BC + r * Math.cos(phi), -s];
  };
  // Stoffbahnen (Gores) in wechselnden Farben
  const goreCols = [P.cloth, P.plaster, P.clothBlue, P.gold, P.cloth, P.thatch, P.clothBlue, P.plaster, P.cloth, P.gold, P.clothBlue, P.thatch];
  const NG = goreCols.length;
  for (let i = 0; i < NG; i++) {
    const lg = new THREE.LatheGeometry(profPts, 3, (i / NG) * Math.PI * 2, (Math.PI * 2) / NG);
    lg.rotateX(-Math.PI / 2);
    lg.translate(0, BC, 0);
    k.add(goreCols[i], lg);
  }
  // Flicken (aufgenähte Stoffstücke)
  const patchCols = [P.clothBlue, P.gold, P.cloth, P.roofGreen, P.woodLight, P.plaster];
  for (let i = 0; i < 26; i++) {
    const s = -11 + rng() * 24;
    const phi = rng() * Math.PI * 2;
    const r = prof(s) + 0.02;
    const w = 1.0 + rng() * 1.3, d = 1.0 + rng() * 1.5;
    const bg = new THREE.BoxGeometry(w, 0.1, d);
    bg.rotateY((rng() - 0.5) * 0.8);
    const dr = (prof(s + 0.5) - prof(s - 0.5));
    const nrm = new THREE.Vector3(Math.sin(phi), Math.cos(phi), dr).normalize();
    bg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm));
    bg.translate(r * Math.sin(phi), BC + r * Math.cos(phi), -s);
    k.add(patchCols[i % patchCols.length], bg);
  }
  // Gurtbänder um den Ballon
  for (const s of [-12, -4, 4, 12]) {
    const r = prof(s) + 0.06;
    const tg = new THREE.TorusGeometry(r, 0.14, 4, 28);
    tg.translate(0, BC, -s);
    k.add(P.woodDark, tg);
  }
  // Nasenkappe
  {
    const cap = new THREE.SphereGeometry(1.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    cap.scale(1, 0.55, 1);
    cap.rotateX(-Math.PI / 2);
    cap.translate(0, BC, -HL + 0.35);
    k.add(P.woodDark, cap);
    const ring = new THREE.TorusGeometry(1.25, 0.12, 4, 14);
    ring.translate(0, BC, -HL + 0.4);
    k.add(P.gold, ring);
  }
  // Seilnetz (Rautenmuster auf der unteren Hälfte)
  for (let i = 0; i < 12; i++) {
    const phi0 = Math.PI * 0.42 + (i / 11) * Math.PI * 1.16;
    for (const dir of [1, -1]) {
      const pts = [];
      for (let j = 0; j <= 14; j++) {
        const s = -16 + (32 * j) / 14;
        pts.push(surf(s, phi0 + dir * (s / 16) * 0.55, 0.1));
      }
      k.line(ROPE, pts, 0.045, 3);
    }
  }
  // Tragleinen: seitliche Lastgurte am Ballon
  const loadPhi = Math.PI * 0.72;
  for (const sx of [-1, 1]) {
    const pts = [];
    for (let j = 0; j <= 16; j++) {
      const s = -16 + (32 * j) / 16;
      pts.push(surf(s, sx * loadPhi, 0.12));
    }
    k.line(P.woodDark, pts, 0.09, 4);
  }

  // Heckflossen (oben, unten, links, rechts)
  {
    const sh = new THREE.Shape();
    // x = Achsposition (z, Heck positiv), y = Abstand von der Achse
    sh.moveTo(12, 3.5); sh.lineTo(19.5, 0.6); sh.lineTo(21.8, 0.6); sh.lineTo(21.8, 4.8);
    sh.lineTo(20.6, 5.6); sh.lineTo(16.5, 5.4); sh.lineTo(12, 3.5);
    for (let f = 0; f < 4; f++) {
      const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false });
      eg.translate(0, 0, -0.11);
      eg.rotateY(-Math.PI / 2); // shape-x -> z
      eg.rotateZ((f * Math.PI) / 2);
      eg.translate(0, BC, 0);
      k.add(f % 2 ? P.clothBlue : P.cloth, eg);
      // Holzrahmen-Kante + Streifen
      const sg = new THREE.BoxGeometry(0.3, 0.6, 5.4);
      sg.translate(0, 5.0, 18.6);
      const sg2 = new THREE.BoxGeometry(0.28, 4.4, 0.35);
      sg2.translate(0, 2.9, 21.65);
      const sg3 = new THREE.BoxGeometry(0.26, 3.6, 0.7);
      sg3.translate(0, 3.1, 19.6);
      for (const [geo, c] of [[sg, P.woodDark], [sg2, P.woodDark], [sg3, P.gold]]) {
        geo.rotateZ((f * Math.PI) / 2);
        geo.translate(0, BC, 0);
        k.add(c, geo);
      }
    }
  }

  // ---------------- Gondel ----------------
  const ZB = -8.5, ZS = 7;      // Bug / Heck
  const halfW = (z) => {
    const u = (z - ZB) / (ZS - ZB); // 0 Bug .. 1 Heck
    return 0.25 + 2.35 * Math.pow(Math.min(1, u / 0.45), 0.6);
  };
  const depth = (z) => {
    const u = (z - ZB) / (ZS - ZB);
    return 0.6 + 1.3 * Math.min(1, u / 0.3) - 0.35 * Math.max(0, (u - 0.85) / 0.15);
  };
  const hullSecs = [];
  const NZ = 16;
  const RIM = 0.45;
  for (let i = 0; i <= NZ; i++) {
    const z = ZB + ((ZS - ZB) * i) / NZ;
    const w = halfW(z), d = depth(z);
    const yb = (i === 0 ? 0.4 : 0); // Bug leicht hochgezogen
    hullSecs.push([
      [-w, RIM + yb * 1.5, z], [-w * 0.98, -d * 0.45 + yb, z], [-w * 0.75, -d * 0.88 + yb, z],
      [0, -d + yb, z], [w * 0.75, -d * 0.88 + yb, z], [w * 0.98, -d * 0.45 + yb, z], [w, RIM + yb * 1.5, z],
    ]);
  }
  k.add(P.wood, loft(THREE, hullSecs));
  // Heckspiegel
  {
    const last = hullSecs[hullSecs.length - 1];
    const sh = new THREE.Shape();
    sh.moveTo(last[0][0], last[0][1]);
    for (let j = 1; j < last.length; j++) sh.lineTo(last[j][0], last[j][1]);
    const sg = new THREE.ShapeGeometry(sh);
    sg.translate(0, 0, ZS);
    k.add(P.woodDark, sg);
    const sg2 = sg.clone(); sg2.rotateY(Math.PI); sg2.translate(0, 0, 2 * ZS - 0.02);
    k.add(P.woodDark, sg2);
  }
  // Plankenstreifen (dunkle Leisten) entlang des Rumpfs
  for (const t of [0.2, 0.55]) {
    for (const sx of [-1, 1]) {
      const pts = [];
      for (let i = 1; i <= NZ; i++) {
        const z = ZB + ((ZS - ZB) * i) / NZ;
        const w = halfW(z), d = depth(z);
        pts.push([sx * (w * (1 - t * 0.1) + 0.04), -d * t * 0.8, z]);
      }
      k.line(P.woodDark, pts, 0.07, 4);
    }
  }
  // Deck
  {
    const sh = new THREE.Shape();
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const z = ZB + 0.6 + ((ZS - ZB - 0.6) * i) / n;
      const w = halfW(z) - 0.1;
      if (i === 0) sh.moveTo(-w, z); else sh.lineTo(-w, z);
    }
    for (let i = n; i >= 0; i--) {
      const z = ZB + 0.6 + ((ZS - ZB - 0.6) * i) / n;
      sh.lineTo(halfW(z) - 0.1, z);
    }
    const dg = new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false });
    dg.rotateX(Math.PI / 2); // shape-y -> z, extrude nach -y
    k.add(P.woodLight, dg);
    for (let x = -2.0; x <= 2.01; x += 0.5) {
      k.box(P.wood, 0.04, 0.02, 9.6, x, 0.01, ZS - 0.3 - 4.8);
    }
  }
  // Reling: Pfosten + Handlauf (hinten offen für die Rampe)
  const railTop = 1.15;
  for (const sx of [-1, 1]) {
    const top = [], mid = [];
    for (let i = 0; i <= 12; i++) {
      const z = ZB + 0.5 + ((ZS - 0.4 - ZB - 0.5) * i) / 12;
      const x = sx * (halfW(z) - 0.08);
      top.push([x, railTop, z]); mid.push([x, 0.6, z]);
      if (i % 2 === 0) k.box(P.woodDark, 0.14, railTop, 0.14, x, railTop / 2, z);
    }
    k.line(P.woodDark, top, 0.07, 5);
    k.line(P.wood, mid, 0.045, 4);
  }
  // Heck-Torpfosten mit goldenen Kappen
  for (const sx of [-1, 1]) {
    const x = sx * (halfW(ZS) - 0.1);
    k.box(P.woodDark, 0.26, 2.4, 0.26, x, 1.2, ZS - 0.15);
    k.box(P.gold, 0.36, 0.18, 0.36, x, 2.45, ZS - 0.15);
  }
  k.box(P.woodDark, 2 * halfW(ZS) - 0.2, 0.22, 0.22, 0, 2.3, ZS - 0.15);
  // Schild über dem Tor
  k.box(P.cloth, 2.2, 0.5, 0.08, 0, 2.0, ZS - 0.02);
  k.box(P.gold, 2.35, 0.08, 0.1, 0, 2.27, ZS - 0.02);
  k.box(P.gold, 2.35, 0.08, 0.1, 0, 1.73, ZS - 0.02);

  // Absprungrampe hinten (offen, leicht nach unten geneigt)
  {
    const RL = 3.6, tilt = 0.22;
    const rw = 2.4;
    const cz = ZS + Math.cos(tilt) * RL / 2, cy = -0.1 - Math.sin(tilt) * RL / 2;
    k.box(P.woodLight, rw, 0.14, RL, 0, cy, cz, tilt);
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      k.box(P.woodDark, rw + 0.1, 0.06, 0.1, 0, -0.03 - Math.sin(tilt) * RL * t, ZS + Math.cos(tilt) * RL * t, tilt);
    }
    for (const sx of [-1, 1]) {
      k.box(P.woodDark, 0.12, 0.26, RL, sx * (rw / 2), cy - 0.02, cz, tilt);
      // Ketten vom Torbalken zur Rampenspitze
      k.rod(P.metal, [sx * (rw / 2), 2.2, ZS - 0.1], [sx * (rw / 2), -0.1 - Math.sin(tilt) * RL, ZS + Math.cos(tilt) * RL], 0.035, 3);
    }
    k.box(P.gold, rw, 0.12, 0.16, 0, -0.1 - Math.sin(tilt) * RL, ZS + Math.cos(tilt) * RL, tilt);
  }

  // Steuerhaus vorne (Fachwerk)
  {
    const z0 = -5.6, z1 = -2.6, w = 3.2, h = 2.4;
    const zc = (z0 + z1) / 2;
    k.box(P.plaster, w, h, z1 - z0, 0, h / 2, zc);
    // Fachwerkbalken
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 + 0.03);
      k.box(P.woodDark, 0.1, 0.16, z1 - z0 + 0.1, x, 0.08, zc);
      k.box(P.woodDark, 0.1, 0.16, z1 - z0 + 0.1, x, h - 0.05, zc);
      k.box(P.woodDark, 0.1, h, 0.16, x, h / 2, z0);
      k.box(P.woodDark, 0.1, h, 0.16, x, h / 2, z1);
      k.box(P.woodDark, 0.1, h * 1.15, 0.13, x, h / 2, zc + 0.85, 0.75);
      // Fenster
      k.box(DARK, 0.06, 0.8, 0.9, x + sx * 0.02, 1.45, zc - 0.55);
      k.box(P.woodDark, 0.08, 0.1, 1.0, x + sx * 0.04, 1.03, zc - 0.55);
    }
    for (const z of [z0, z1]) {
      const sz = z === z0 ? -1 : 1;
      k.box(P.woodDark, w + 0.1, 0.16, 0.1, 0, h - 0.05, z + sz * 0.03);
      k.box(P.woodDark, w + 0.1, 0.16, 0.1, 0, 0.08, z + sz * 0.03);
    }
    // Vorderfenster
    k.box(DARK, 1.9, 0.75, 0.06, 0, 1.5, z0 - 0.04);
    k.box(P.woodDark, 0.12, 0.85, 0.08, 0, 1.5, z0 - 0.07);
    // Tür hinten
    k.box(P.woodDark, 0.95, 1.95, 0.08, 0, 0.98, z1 + 0.05);
    k.box(P.gold, 0.1, 0.1, 0.06, 0.3, 1.0, z1 + 0.1);
    // Satteldach
    const rw = w / 2 + 0.35, rh = 1.0;
    const slope = Math.hypot(rw, rh);
    const ang = Math.atan2(rh, rw);
    for (const sx of [-1, 1]) {
      k.box(P.roofRed, slope, 0.14, z1 - z0 + 0.6, sx * rw / 2, h + rh / 2, zc, 0, 0, -sx * ang);
    }
    k.box(P.woodDark, 0.2, 0.2, z1 - z0 + 0.7, 0, h + rh + 0.04, zc);
    // Giebeldreiecke
    const gs = new THREE.Shape();
    gs.moveTo(-w / 2, 0); gs.lineTo(w / 2, 0); gs.lineTo(0, rh - 0.05); gs.lineTo(-w / 2, 0);
    for (const z of [z0 - 0.01, z1 - 0.09]) {
      const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.1, bevelEnabled: false });
      gg.translate(0, h, z);
      k.add(P.plaster, gg);
    }
    // Schornsteinrohr
    k.put(P.metal, new THREE.CylinderGeometry(0.16, 0.18, 1.2, 8), 0.9, h + 1.1, z1 - 0.6);
    k.put(DARK, new THREE.CylinderGeometry(0.22, 0.22, 0.12, 8), 0.9, h + 1.72, z1 - 0.6);
    // Steuerrad
    const wheel = new THREE.TorusGeometry(0.45, 0.05, 4, 12);
    k.put(P.woodDark, wheel, 0, 1.35, z1 + 0.9 - 0.0);
    for (let i = 0; i < 4; i++) {
      k.box(P.woodDark, 1.15, 0.06, 0.06, 0, 1.35, z1 + 0.9, 0, 0, (i * Math.PI) / 4);
    }
    k.box(P.woodDark, 0.18, 1.3, 0.18, 0, 0.65, z1 + 1.0);
  }

  // Ladung an Deck: Kisten, Fässer
  for (const [x, z, s] of [[-1.5, 2.8, 0.8], [-1.6, 3.7, 0.7], [1.55, -0.8, 0.75], [-1.55, -1.2, 0.6]]) {
    k.box(P.woodLight, s, s, s, x, s / 2, z, 0, rng() * 0.4);
    k.box(P.woodDark, s + 0.04, 0.08, s + 0.04, x, s * 0.85, z, 0, 0);
  }
  for (const [x, z] of [[1.6, 2.4], [1.55, 3.3]]) {
    k.put(P.wood, new THREE.CylinderGeometry(0.34, 0.34, 0.9, 10), x, 0.45, z);
    k.put(P.metal, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10), x, 0.2, z);
    k.put(P.metal, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10), x, 0.7, z);
  }
  // Seilrolle
  k.put(ROPE, new THREE.TorusGeometry(0.32, 0.12, 4, 10), 1.6, 0.13, 0.5, Math.PI / 2);

  // Aufhängungsseile: Gondel-Reling -> Lastgurt am Ballon
  for (let i = 0; i < 8; i++) {
    const zg = -6.2 + (12.4 * i) / 7;
    const s = -(-14 + (28 * i) / 7);
    for (const sx of [-1, 1]) {
      const a = [sx * (halfW(zg) - 0.08), railTop, zg];
      const b = surf(s, sx * loadPhi, 0.12);
      k.rod(ROPE, a, b, 0.05, 4);
    }
  }
  // Mittelstreben Kabinendach -> Ballon
  k.rod(P.woodDark, [0, 3.4, -4.1], surf(4.1, Math.PI, 0), 0.08, 5);

  // Ausleger + Motorgondeln (Propeller separat animiert)
  const props = [];
  const engZ = 0.6, engY = 0.9, engX = 5.6;
  for (const sx of [-1, 1]) {
    const xw = sx * halfW(engZ);
    k.rod(P.woodDark, [xw, 0.3, engZ - 0.6], [sx * engX, engY, engZ], 0.12, 5);
    k.rod(P.woodDark, [xw, 0.3, engZ + 0.8], [sx * engX, engY, engZ + 0.4], 0.1, 5);
    k.rod(P.metal, [xw, railTop, engZ], [sx * engX, engY + 0.4, engZ], 0.04, 3);
    // Motorhaus
    const nac = new THREE.CylinderGeometry(0.55, 0.42, 2.4, 10);
    k.put(P.metal, nac, sx * engX, engY, engZ, Math.PI / 2);
    const nose = new THREE.ConeGeometry(0.55, 0.8, 10);
    k.put(P.gold, nose, sx * engX, engY, engZ - 1.6, -Math.PI / 2);
    k.put(P.woodDark, new THREE.TorusGeometry(0.56, 0.08, 4, 12), sx * engX, engY, engZ - 0.4);
    k.put(P.woodDark, new THREE.TorusGeometry(0.5, 0.08, 4, 12), sx * engX, engY, engZ + 0.6);
    // Auspuff
    k.put(DARK, new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6), sx * (engX + 0.35), engY + 0.55, engZ + 0.3);

    // Propeller (Schubpropeller hinten)
    const pg = [];
    const hub = new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8); hub.rotateX(Math.PI / 2); pg.push(hub);
    const cone = new THREE.ConeGeometry(0.2, 0.35, 8); cone.rotateX(Math.PI / 2); cone.translate(0, 0, 0.33); pg.push(cone);
    for (let b = 0; b < 3; b++) {
      const bl = new THREE.BoxGeometry(0.34, 1.75, 0.06);
      bl.translate(0, 1.0, 0);
      bl.rotateY(0.35);
      bl.rotateZ((b * Math.PI * 2) / 3);
      pg.push(bl);
      const tip = new THREE.BoxGeometry(0.36, 0.22, 0.08);
      tip.translate(0, 1.78, 0); tip.rotateY(0.35); tip.rotateZ((b * Math.PI * 2) / 3);
      pg.push(tip);
    }
    const wood = mergeGeos(THREE, pg.slice(0, 1).concat(pg.filter((_, i) => i >= 2 && (i - 2) % 2 === 0)));
    const tips = mergeGeos(THREE, pg.filter((_, i) => i === 1 || (i >= 2 && (i - 2) % 2 === 1)));
    const prop = new THREE.Group();
    prop.add(mesh(wood, toon(P.woodLight)));
    prop.add(mesh(tips, toon(P.cloth)));
    prop.position.set(sx * engX, engY, engZ + 1.35);
    prop.userData.dir = sx;
    g.add(prop);
    props.push(prop);
  }

  // Laternen
  const lantern = (x, y, z, hang = 0.4) => {
    if (hang > 0) k.rod(DARK, [x, y + hang + 0.35, z], [x, y + 0.3, z], 0.02, 3);
    k.box(DARK, 0.34, 0.08, 0.34, x, y + 0.28, z);
    k.put(DARK, new THREE.ConeGeometry(0.22, 0.2, 4), x, y + 0.4, z, 0, Math.PI / 4);
    k.box(LAMP, 0.24, 0.42, 0.24, x, y, z, 0, 0, 0, { emissive: LAMP, emissiveIntensity: 0.8 });
    k.box(DARK, 0.3, 0.06, 0.3, x, y - 0.24, z);
  };
  for (const sx of [-1, 1]) {
    // an Galgen am Heck
    const x = sx * (halfW(ZS) - 0.1);
    k.box(P.woodDark, 0.1, 0.1, 0.6, x, 2.25, ZS + 0.15);
    lantern(x, 1.6, ZS + 0.4, 0.3);
    // vorne an der Reling
    const zf = ZB + 2.2;
    const xf = sx * (halfW(zf) - 0.08);
    k.box(P.woodDark, 0.12, 0.8, 0.12, xf, railTop + 0.4, zf);
    lantern(xf, railTop + 1.0, zf, 0);
    // an den Motorgondeln
    lantern(sx * engX, engY - 0.85, engZ - 0.3, 0.05);
  }
  // Laternen unter dem Ballon
  for (const s of [-9, 9]) {
    const p = surf(s, Math.PI, 0);
    k.rod(DARK, p, [0, p[1] - 1.1, p[2]], 0.025, 3);
    lantern(0, p[1] - 1.45, p[2], 0);
  }
  // Bugspriet
  k.rod(P.woodDark, [0, 0.5, ZB + 0.3], [0, 1.5, ZB - 1.8], 0.12, 6);
  k.put(P.gold, new THREE.SphereGeometry(0.2, 8, 6), 0, 1.5, ZB - 1.8);

  // ---------------- Wimpelketten (separat für Animation) ----------------
  const flagCols = [P.cloth, P.gold, P.clothBlue, P.plaster];
  const flagData = flagCols.map(() => ({ pos: [], tips: [] }));
  const chains = [
    { a: surf(HL - 1.2, Math.PI, 0), b: [0, 1.5, ZB - 1.8], n: 9 },
    { a: surf(-17.6, Math.PI, 0.2), b: [0, 2.35, ZS - 0.15], n: 10 },
    { a: surf(12, Math.PI * 0.6, 0.1), b: surf(-12, Math.PI * 0.6, 0.1), n: 18, sag: 2.0 },
    { a: surf(12, -Math.PI * 0.6, 0.1), b: surf(-12, -Math.PI * 0.6, 0.1), n: 18, sag: 2.0 },
  ];
  let flagIdx = 0;
  for (const ch of chains) {
    const sag = ch.sag ?? 1.0;
    const pt = (t) => [
      ch.a[0] + (ch.b[0] - ch.a[0]) * t,
      ch.a[1] + (ch.b[1] - ch.a[1]) * t - sag * 4 * t * (1 - t),
      ch.a[2] + (ch.b[2] - ch.a[2]) * t,
    ];
    const rp = [];
    for (let i = 0; i <= 12; i++) rp.push(pt(i / 12));
    k.line(ROPE, rp, 0.025, 3);
    for (let i = 0; i < ch.n; i++) {
      const t0 = (i + 0.15) / ch.n, t1 = (i + 0.85) / ch.n;
      const p0 = pt(t0), p1 = pt(t1), pm = pt((t0 + t1) / 2);
      const tip = [pm[0], pm[1] - 0.75, pm[2]];
      const fd = flagData[flagIdx++ % flagCols.length];
      // doppelseitig: zwei Dreiecke mit umgekehrter Reihenfolge
      const base = fd.pos.length / 3;
      fd.pos.push(...p0, ...p1, ...tip, ...p1, ...p0, ...tip);
      fd.tips.push(base + 2, base + 5);
    }
  }
  const flags = [];
  flagData.forEach((fd, i) => {
    const fg = new THREE.BufferGeometry();
    const arr = new Float32Array(fd.pos);
    fg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    fg.computeVertexNormals();
    const m = mesh(fg, toon(flagCols[i]));
    m.castShadow = false;
    m.userData.base = arr.slice();
    m.userData.tips = fd.tips;
    g.add(m);
    flags.push(m);
  });

  k.build(g, mesh);

  g.userData = {
    name: 'Luftschiff',
    footprint: 0,
    jumpPoint: new THREE.Vector3(0, 0, ZS + 3.2), // Ende der Rampe
    update: (t) => {
      for (const p of props) p.rotation.z = p.userData.dir * t * 14;
      for (let fi = 0; fi < flags.length; fi++) {
        const m = flags[fi];
        const a = m.geometry.attributes.position;
        const base = m.userData.base;
        const tips = m.userData.tips;
        for (let j = 0; j < tips.length; j += 2) {
          const ph = t * 3.1 + j * 0.37 + fi;
          const dx = Math.sin(ph) * 0.22, dz = 0.25 + Math.sin(ph * 0.7) * 0.12;
          for (const v of [tips[j], tips[j + 1]]) {
            a.array[v * 3] = base[v * 3] + dx;
            a.array[v * 3 + 2] = base[v * 3 + 2] + dz;
          }
        }
        a.needsUpdate = true;
      }
    },
  };
  return g;
}

// =====================================================================================
export function buildGlider({ THREE, toon, palette, mesh, color }) {
  const g = new THREE.Group();
  const k = makeKit(THREE, toon);
  const P = palette;
  const main = color ?? 0xc94a3a;
  const light = P.plaster;

  const H = 2.55;        // Höhe Flügelmitte über Ursprung
  const AR = 2.9;        // Bogenradius
  const AMAX = Math.asin(2.0 / AR); // halbe Spannweite 2 m
  const NC = 12;         // Zellen
  const NA = 12;         // Profilpunkte
  // Profil (u: 0 = Nase/-Z, 1 = Hinterkante), Dicke oben/unten
  const foil = [];
  for (let j = 0; j < NA; j++) {
    const a = (j / NA) * Math.PI * 2;
    const u = (1 - Math.cos(a)) / 2;                // 0..1..0
    const top = Math.sin(a) >= 0;
    const th = 0.13 * Math.sqrt(Math.max(0, u)) * (1 - u) * 2.2;
    foil.push([u, top ? th : -th * 0.35]);
  }
  const station = (i) => {
    const a = -AMAX + (2 * AMAX * i) / NC;
    const cx = AR * Math.sin(a), cy = H + 0.35 - AR * (1 - Math.cos(a));
    const nx = Math.sin(a), ny = Math.cos(a);
    const chord = 1.35 * (1 - 0.35 * Math.pow(Math.abs(a) / AMAX, 2));
    const z0 = -chord * 0.45;
    return { cx, cy, nx, ny, chord, z0, a };
  };
  const sec = (i) => {
    const s = station(i);
    return foil.map(([u, t]) => [s.cx + s.nx * t, s.cy + s.ny * t, s.z0 + u * s.chord]);
  };
  for (let i = 0; i < NC; i++) {
    const c = (i === 2 || i === 9) ? light : (i === 5 || i === 6) ? P.gold : main;
    k.add(c, loft(THREE, [sec(i), sec(i + 1)], true));
  }
  // Flügelenden schließen
  for (const [i, rev] of [[0, true], [NC, false]]) {
    const s = sec(i);
    const pos = [];
    for (let j = 1; j < s.length - 1; j++) {
      const tri = rev ? [s[0], s[j + 1], s[j]] : [s[0], s[j], s[j + 1]];
      for (const p of tri) pos.push(...p);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cg.computeVertexNormals();
    k.add(P.woodDark, cg);
  }
  // Zellöffnungen an der Vorderkante + Rippennähte oben
  for (let i = 0; i < NC; i++) {
    const s0 = station(i), s1 = station(i + 1);
    const cx = (s0.cx + s1.cx) / 2, cy = (s0.cy + s1.cy) / 2, a = (s0.a + s1.a) / 2;
    const z = (s0.z0 + s1.z0) / 2;
    k.box(DARK, 0.2, 0.05, 0.03, cx - Math.sin(a) * 0.01, cy - Math.cos(a) * 0.01, z + 0.02, 0, 0, -a);
  }


  // Leinen: Unterseite -> zwei Tragegurte -> Ursprung
  const risers = [[-0.22, 0.75, 0.0], [0.22, 0.75, 0.0]];
  for (let i = 0; i <= NC; i += 2) {
    const s = station(i);
    const r = s.cx < 0 ? risers[0] : s.cx > 0 ? risers[1] : null;
    for (const u of [0.15, 0.6]) {
      const p = [s.cx - s.nx * 0.03, s.cy - s.ny * 0.03, s.z0 + u * s.chord];
      if (r) k.rod(DARK, p, r, 0.008, 3);
      else { k.rod(DARK, p, risers[0], 0.008, 3); k.rod(DARK, p, risers[1], 0.008, 3); }
    }
  }
  for (const r of risers) {
    k.rod(LEATHER, r, [r[0] * 0.5, 0.05, 0], 0.03, 4);
    k.put(P.metal, new THREE.TorusGeometry(0.06, 0.015, 4, 8), r[0], r[1], 0, 0, Math.PI / 2);
  }
  // Steuergriffe
  for (const sx of [-1, 1]) {
    k.box(LEATHER, 0.05, 0.14, 0.05, sx * 0.3, 0.55, 0.1);
  }
  k.put(P.metal, new THREE.TorusGeometry(0.07, 0.02, 4, 10), 0, 0.02, 0, 0, Math.PI / 2);

  k.build(g, mesh);
  g.userData = { name: 'Gleitschirm', footprint: 0 };
  return g;
}
