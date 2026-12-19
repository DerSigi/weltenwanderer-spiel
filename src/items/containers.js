import { bevel, surface } from '../modelDetails.js';
// Behälter & Munition: Schatztruhe, Munitionskiste und Munitions-Pakete (Bodenbeute).
// Eigenes Design im Fachwerkdorf-Abenteuerstil (Holz, Eisen, Messing, Leder).
// Ursprung = Mitte der Grundfläche auf Bodenhöhe, Front zeigt nach +Z.
// Truhe/Kiste: Deckel ist eine eigene Pivot-Gruppe an der hinteren Oberkante (userData.lid),
// Rotation x negativ öffnet den Deckel nach hinten.

const IRON = 0x4a4f53;      // dunkles Schmiedeeisen
const BRASS = 0xc9a04a;     // Messing-Hülsen
const COPPER = 0xb8743e;    // Geschossspitzen
const LEATHER = 0x7a4a2a;   // Leder
const GLOW = 0xffc95a;      // leuchtende Fuge der Truhe

// Baukasten: sammelt Geometrien je Material und führt sie zu einem Mesh pro Material zusammen.
function kit(THREE, toon, mesh) {
  const parts = new Map();
  const tmp = new THREE.Object3D();
  function put(color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts) {
    const key = String(color) + (opts ? JSON.stringify(opts) : '');
    if (!parts.has(key)) parts.set(key, { color, opts, geos: [] });
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(tmp.matrix);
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
    // Quader mit Mitte (x,y,z)
    box(c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, opts) { put(c, bevel(THREE,w,h,d,.004), x, y, z, rx, ry, rz, opts); },
    // Zylinder (Achse +Y), Mitte (x,y,z), frei rotierbar
    cyl(c, r0, r1, h, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0, opts, open = false, a0 = 0, al = Math.PI * 2) {
      put(c, new THREE.CylinderGeometry(r1, r0, h, Math.max(16,seg), 1, open, a0, al), x, y, z, rx, ry, rz, opts);
    },
    cone(c, r, h, x, y, z, seg = 6, rx = 0, ry = 0, rz = 0, opts) { put(c, new THREE.ConeGeometry(r,h,Math.max(seg,16)), x, y, z, rx, ry, rz, opts); },
    torus(c, r, t, x, y, z, seg = 8, arc = Math.PI * 2, rx = 0, ry = 0, rz = 0, opts) {
      put(c, new THREE.TorusGeometry(r, t, 8, Math.max(18,seg), arc), x, y, z, rx, ry, rz, opts);
    },
    geo(c, g, x, y, z, rx, ry, rz, opts) { put(c, g, x, y, z, rx, ry, rz, opts); },
    // Alles als Meshes in die Zielgruppe hängen
    into(group) {
      for (const { color, opts, geos } of parts.values()) group.add(mesh(merge(geos), [IRON,BRASS,COPPER,0x707a80,0xd8b04a].includes(color) ? surface(toon,color,.8,.34,opts) : toon(color,opts)));
      parts.clear();
      return group;
    },
  };
}

// Patrone liegend entlang X (Spitze nach +X), Mitte bei (x,y,z)
function roundX(k, len, r, x, y, z, tip = COPPER, seg = 6) {
  const body = len * 0.68, tl = len * 0.32;
  k.cyl(BRASS,r*1.08,r*1.08,body*.09,x-len/2+body*.045,y,z,seg,0,0,-Math.PI/2);
  k.cyl(BRASS, r, r, body, x - len / 2 + body / 2, y, z, seg, 0, 0, -Math.PI / 2);
  k.cone(tip, r * 0.95, tl, x - len / 2 + body + tl / 2, y, z, seg, 0, 0, -Math.PI / 2);
}
// Patrone stehend, Unterkante bei y
function roundUp(k, len, r, x, y, z, tip = COPPER, seg = 6) {
  const body = len * 0.68, tl = len * 0.32;
  k.cyl(BRASS,r*1.08,r*1.08,body*.09,x,y+body*.045,z,seg);
  k.cyl(BRASS, r, r, body, x, y + body / 2, z, seg);
  k.cone(tip, r * 0.95, tl, x, y + body + tl / 2, z, seg);
}

// ---------------------------------------------------------------------------
// 1. Schatztruhe
// ---------------------------------------------------------------------------
export function buildChest({ THREE, toon, palette, mesh }) {
  const g = new THREE.Group();
  const W = 1.0, D = 0.65, H = 0.38; // Korpus
  const k = kit(THREE, toon, mesh);
  const glow = { emissive: GLOW, emissiveIntensity: 0.9 };

  // Korpus: Bretter (leicht versetzt) über dunklem Kern
  k.box(palette.woodDark,W-.04,.04,D-.04,0,.037,0);
  for(const side of [-1,1]) {
    k.box(palette.woodDark,W-.04,H-.02,.022,0,H/2,side*(D/2-.033));
    k.box(palette.woodDark,.022,H-.02,D-.04,side*(W/2-.033),H/2,0);
    for(const x of [-.3,.3]) for(const y of [.069,.182,.304,.358])
      k.cyl(BRASS,.011,.008,.013,x,y,side*(D/2+.014),12,Math.PI/2);
    for(let i=0;i<9;i++) {
      const z=side*(D/2-.004);
      k.box(palette.woodDark,.13+.07*(i%3),.0025,.0015,.18*Math.sin(i*12),.04+i*.036,z,0,0,.023*Math.sin(i));
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.065 + i * 0.12;
    k.box(palette.wood, W - 0.02, 0.105, 0.03, 0, y, D / 2 - 0.02);   // vorne
    k.box(palette.wood, W - 0.02, 0.105, 0.03, 0, y, -D / 2 + 0.02);  // hinten
    k.box(palette.wood, 0.03, 0.105, D - 0.06, W / 2 - 0.02, y, 0);   // Seiten
    k.box(palette.wood, 0.03, 0.105, D - 0.06, -W / 2 + 0.02, y, 0);
  }
  // Sockelleiste
  k.box(palette.woodDark, W + 0.02, 0.04, D + 0.02, 0, 0.02, 0);
  // Eisenbänder senkrecht (vorn, hinten, über Boden)
  for (const x of [-0.3, 0.3]) {
    k.box(IRON, 0.06, H, 0.012, x, H / 2, D / 2 + 0.005);
    k.box(IRON, 0.06, H, 0.012, x, H / 2, -D / 2 - 0.005);
  }
  // Eisenrahmen Oberkante
  k.box(IRON, W + 0.02, 0.035, 0.014, 0, H - 0.02, D / 2 + 0.006);
  k.box(IRON, W + 0.02, 0.035, 0.014, 0, H - 0.02, -D / 2 - 0.006);
  k.box(IRON, 0.014, 0.035, D + 0.02, W / 2 + 0.006, H - 0.02, 0);
  k.box(IRON, 0.014, 0.035, D + 0.02, -W / 2 - 0.006, H - 0.02, 0);
  // Goldene Eckwinkel
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(palette.gold, 0.07, H + 0.01, 0.07, sx * (W / 2 - 0.025), H / 2, sz * (D / 2 - 0.025));
    k.box(palette.gold, 0.08, 0.03, 0.08, sx * (W / 2 - 0.025), 0.06, sz * (D / 2 - 0.025));
  }
  // Seitengriffe (Eisenringe)
  for (const sx of [-1, 1]) {
    k.box(IRON, 0.02, 0.06, 0.12, sx * (W / 2 + 0.01), 0.25, 0);
    k.torus(IRON, 0.05, 0.01, sx * (W / 2 + 0.03), 0.22, 0, 8, Math.PI, 0, Math.PI / 2, Math.PI);
  }
  // Schlossplatte vorn mit Schlüsselloch
  k.box(palette.gold, 0.16, 0.15, 0.02, 0, H - 0.08, D / 2 + 0.018);
  k.box(IRON, 0.12, 0.11, 0.01, 0, H - 0.08, D / 2 + 0.03);
  k.cyl(0x1c1a18, 0.014, 0.014, 0.012, 0, H - 0.07, D / 2 + 0.035, 8, Math.PI / 2);
  k.box(GLOW, 0.012, 0.03, 0.012, 0, H - 0.092, D / 2 + 0.032, 0, 0, 0, glow);
  // Leuchtende Fuge (zwischen Korpus und Deckel)
  for(const side of [-1,1]) {
    k.box(GLOW,W-.012,.02,.026,0,H+.006,side*(D/2-.019),0,0,0,glow);
    k.box(GLOW,.026,.02,D-.012,side*(W/2-.019),H+.006,0,0,0,0,glow);
  }
  k.into(g);

  // Deckel: Pivot an hinterer Oberkante
  const lid = new THREE.Group();
  lid.name = "Deckel";
  lid.position.set(0, H + 0.015, -D / 2);
  g.add(lid);
  const L = kit(THREE, toon, mesh);
  const LH = 0.06;                 // gerader Deckelrand
  const R = D / 2;                  // Radius des gewölbten Deckels (Viertel-Ellipse flach)
  const sq = 0.45;                  // Höhe der Wölbung relativ zu R
  L.box(palette.wood, W, LH, D, 0, LH / 2, D / 2);
  // gewölbter Deckel: Halbzylinder entlang X, flachgedrückt
  const arch = new THREE.CylinderGeometry(R, R, W, 32, 1, false, 0, Math.PI); // Achse Y -> wird auf X gedreht
  const archG = arch.toNonIndexed();
  archG.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
  archG.applyMatrix4(new THREE.Matrix4().makeScale(1, sq, 1));
  L.geo(palette.wood, archG, 0, LH, D / 2, 0, 0, 0);
  // Bretterfugen auf der Wölbung (dunkle Leisten)
  for (const a of [-1.0, -0.35, 0.35, 1.0]) {
    L.box(palette.woodDark, W - 0.02, 0.012, 0.018, 0, LH + Math.cos(a) * R * sq + 0.001, D / 2 + Math.sin(a) * R, Math.atan2(sq * Math.sin(a), Math.cos(a)));
  }
  // Eisenbänder über den Deckel
  for (const x of [-0.3, 0.3]) {
    const band = new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.065, 32, 1, true, 0, Math.PI).toNonIndexed();
    band.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
    band.applyMatrix4(new THREE.Matrix4().makeScale(1, sq, 1));
    L.geo(IRON, band, x, LH, D / 2, 0, 0, 0);
    L.box(IRON, 0.065, LH, 0.012, x, LH / 2, D + 0.006);
    for(const a of [-1.17,-.66,.66,1.17]) {
      L.geo(BRASS,new THREE.SphereGeometry(.011,12,8),x,LH+Math.cos(a)*(R+.015)*sq,D/2+Math.sin(a)*(R+.015));
    }
    // Nieten
    L.box(palette.gold, 0.02, 0.02, 0.02, x, LH + R * sq + 0.015, D / 2);
  }
  // Goldkante unten am Deckel + Goldbeschlag Mitte vorne
  L.box(palette.gold, W + 0.02, 0.022, 0.02, 0, 0.011, D + 0.005);
  L.box(palette.gold, 0.022, 0.022, D + 0.02, W / 2 + 0.006, 0.011, D / 2);
  L.box(palette.gold, 0.022, 0.022, D + 0.02, -W / 2 - 0.006, 0.011, D / 2);
  // Schloss-Hasp (hängt über die Schlossplatte)
  L.box(palette.gold, 0.08, 0.1, 0.018, 0, -0.03, D + 0.032);
  L.box(IRON, 0.035, 0.035, 0.02, 0, -0.06, D + 0.045);
  // Goldenes Emblem oben (eigenes Motiv: Raute mit Kreis)
  L.box(palette.gold, 0.09, 0.012, 0.09, 0, LH + R * sq + 0.006, D / 2, 0, Math.PI / 4, 0);
  L.cyl(GLOW, 0.022, 0.022, 0.016, 0, LH + R * sq + 0.012, D / 2, 8, 0, 0, 0, glow);
  L.into(lid);

  g.userData = { name: 'Schatztruhe', footprint: 0, lid };
  return g;
}

// ---------------------------------------------------------------------------
// 2. Munitionskiste
// ---------------------------------------------------------------------------
export function buildAmmoCrate({ THREE, toon, palette, mesh }) {
  const g = new THREE.Group();
  const W = 0.7, D = 0.4, H = 0.3;
  const OLIVE = 0x6f7346, OLIVE_D = 0x50543a, STENCIL = 0xe8d27a;
  const k = kit(THREE, toon, mesh);
  k.box(OLIVE_D,W,.036,D,0,.018,0);
  for(const s of [-1,1]) for(let i=0;i<3;i++) {
    const y=.079+.074*i, c=i===1 ? 0x747756 : OLIVE;
    k.box(c,W-.02,.073,.027,0,y,s*(D/2-.014));
    k.box(c,.027,.073,D-.02,s*(W/2-.014),y,0);
    for(const x of [-.337,.337]) k.cyl(IRON,.008,.006,.012,x,y,s*(D/2+.011),12,Math.PI/2);
  }
  // Verstärkungsleisten
  k.box(OLIVE_D, W + 0.02, 0.04, D + 0.02, 0, 0.02, 0);
  k.box(OLIVE_D, W + 0.02, 0.03, D + 0.02, 0, H - 0.015, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(OLIVE_D, 0.04, H, 0.04, sx * (W / 2 - 0.01), H / 2, sz * (D / 2 - 0.01));
  // Schablonen-Streifen vorne + hinten (Warnstreifen und Kennbalken)
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 3; i++) k.box(STENCIL, 0.04, 0.13, 0.006, -0.22 + i * 0.065, 0.15, sz * (D / 2 + 0.003), 0, 0, 0.5);
    k.box(STENCIL, 0.22, 0.035, 0.006, 0.12, 0.185, sz * (D / 2 + 0.003));
    for (let i = 0; i < 4; i++) k.box(STENCIL, 0.04, 0.035, 0.006, 0.03 + i * 0.06, 0.12, sz * (D / 2 + 0.003));
  }
  // Tragegriffe seitlich (Metallbügel)
  for (const sx of [-1, 1]) {
    k.box(palette.metal, 0.016, 0.05, 0.2, sx * (W / 2 + 0.008), 0.2, 0);
    k.torus(palette.metal, 0.07, 0.012, sx * (W / 2 + 0.008), 0.2, 0, 8, Math.PI, Math.PI / 2, 0, -Math.PI / 2 * sx);
  }
  // Verschlussklammern vorne
  for (const x of [-0.22, 0.22]) k.box(palette.metal, 0.05, 0.08, 0.02, x, H - 0.03, D / 2 + 0.012);
  k.into(g);

  const lid = new THREE.Group();
  lid.name = "Deckel";
  lid.position.set(0, H, -D / 2);
  g.add(lid);
  const L = kit(THREE, toon, mesh);
  L.box(OLIVE, W + 0.02, 0.06, D + 0.02, 0, 0.03, D / 2);
  for(let i=0;i<4;i++) L.box(OLIVE_D,W-.1,.02,.073,0,.07,.0875+i*.075);
  // Deckelgriff
  L.box(palette.metal, 0.02, 0.04, 0.02, -0.1, 0.09, D / 2);
  L.box(palette.metal, 0.02, 0.04, 0.02, 0.1, 0.09, D / 2);
  L.box(palette.metal, 0.22, 0.02, 0.025, 0, 0.115, D / 2);
  // Scharniere hinten, Klammer-Haken vorn
  for (const x of [-0.22, 0.22]) {
    L.cyl(palette.metal, 0.015, 0.015, 0.08, x, 0.01, -0.005, 6, 0, 0, Math.PI / 2);
    L.box(palette.metal, 0.04, 0.04, 0.015, x, 0.015, D + 0.018);
  }
  L.box(STENCIL, 0.3, 0.005, 0.04, 0, 0.0625, D / 2 + 0.1);
  L.into(lid);

  g.userData = { name: 'Munitionskiste', footprint: 0, lid };
  return g;
}

// ---------------------------------------------------------------------------
// 3. Munitions-Pakete (Bodenbeute)
// ---------------------------------------------------------------------------

// 9 mm: kleine gelbliche Pappschachtel, offen, Patronen schauen heraus
export function buildAmmo9mm({ THREE, toon, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const Y = 0xe6c35a, BAND = 0x8a5a2a;
  const W = 0.24, D = 0.16, H = 0.09;
  k.box(Y, W, H, D, 0, H / 2, 0);
  k.box(BAND, W + 0.004, 0.03, D + 0.004, 0, H * 0.45, 0);          // Banderole
  k.box(Y, W, 0.006, D * 0.55, 0, H + 0.041, -D / 2 - 0.015, 1.22);  // aufgeklappte Lasche
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    k.cyl(BRASS, 0.011, 0.011, 0.03, -0.075 + i * 0.05, H + 0.008, -0.03 + j * 0.06, 6);
    k.cone(COPPER, 0.011, 0.018, -0.075 + i * 0.05, H + 0.032, -0.03 + j * 0.06, 6);
  }
  k.into(g);
  g.userData = { name: '9-mm-Munition', footprint: 0, ammo: '9mm' };
  return g;
}

// 12 Gauge: Bündel roter Schrotpatronen mit Lederriemen
export function buildAmmo12g({ THREE, toon, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const RED = 0xc23a2e, r = 0.032, L = 0.2, hb = 0.04;
  const b = r * 1.08;
  const spots = [[-0.066, b], [0, b], [0.066, b], [-0.033, b + r * 1.75], [0.033, b + r * 1.75]];
  for (const [z, y] of spots) {
    k.cyl(RED, r, r, L - hb, (hb) / 2, y, z, 8, 0, 0, -Math.PI / 2);
    k.cyl(BRASS, r * 1.08, r * 1.08, hb, -L / 2 + hb / 2, y, z, 6, 0, 0, -Math.PI / 2);
  }
  const top = b + r * 1.75 + r;
  for (const x of [-0.035, 0.045]) {
    k.box(LEATHER, 0.02, 0.012, 0.15, x, top + 0.004, 0);              // oben
    k.box(LEATHER, 0.02, 0.012, 0.2, x, 0.006, 0);                     // unten
    k.box(LEATHER, 0.02, 0.07, 0.012, x, top - 0.03, 0.075, -0.55);     // Schräge oben
    k.box(LEATHER, 0.02, 0.07, 0.012, x, top - 0.03, -0.075, 0.55);
  }
  k.box(IRON, 0.026, 0.024, 0.02, 0.045, top + 0.008, 0.03);         // Schnalle
  k.into(g);
  g.userData = { name: 'Schrotpatronen 12er', footprint: 0, ammo: '12g' };
  return g;
}

// 5,56: grüne Patronendose mit Klappgriff, ein Gurtstück hängt heraus
export function buildAmmo556({ THREE, toon, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const GREEN = 0x4f8a3c, GREEN_D = 0x355e2a;
  const W = 0.26, H = 0.16, D = 0.12;
  k.box(GREEN, W, H, D, 0, H / 2, 0);
  k.box(GREEN_D, W + 0.01, 0.03, D + 0.01, 0, H - 0.01, 0);           // Deckelrand
  k.box(GREEN_D, 0.04, 0.1, 0.006, -0.08, 0.07, D / 2 + 0.003);       // Kennfeld
  k.box(GREEN_D, 0.12, 0.012, 0.02, 0, H + 0.02, 0);                   // Griff
  k.box(GREEN_D, 0.012, 0.02, 0.02, -0.055, H + 0.008, 0);
  k.box(GREEN_D, 0.012, 0.02, 0.02, 0.055, H + 0.008, 0);
  // Gurt: 4 Patronen auf einem Metallband, hängt vorn heraus
  for (let i = 0; i < 4; i++) {
    const x = 0.02 + i * 0.03, y = 0.14 - i * 0.03, z = D / 2 + 0.03;
    k.box(IRON, 0.026, 0.01, 0.03, x, y, z - 0.01, 0, 0, -0.7);
    k.cyl(BRASS, 0.008, 0.008, 0.05, x, y, z + 0.012, 6, Math.PI / 2);
    k.cone(GREEN, 0.008, 0.018, x, y, z + 0.046, 6, Math.PI / 2);   // grüne Spitze
  }
  k.into(g);
  g.userData = { name: '5,56-mm-Munition', footprint: 0, ammo: '556' };
  return g;
}

// 7,62: bräunlich-olive Holzbox mit großen Patronen im Ladestreifen obenauf
export function buildAmmo762({ THREE, toon, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const BOX = 0x7d6f3e, BOX_D = 0x574b2a;
  const W = 0.24, H = 0.12, D = 0.2;
  k.box(BOX, W, H, D, 0, H / 2, 0);
  for (const x of [-0.1, 0.1]) k.box(BOX_D, 0.025, H + 0.006, D + 0.006, x, H / 2, 0);
  k.box(BOX_D, 0.1, 0.035, 0.006, 0, H * 0.55, D / 2 + 0.003);
  // Ladestreifen (Eisen) mit 5 großen stehenden Patronen
  k.box(IRON, 0.17, 0.014, 0.04, 0, H + 0.007, 0);
  for (let i = 0; i < 5; i++) {
    const x = -0.064 + i * 0.032;
    k.cyl(BRASS, 0.013, 0.013, 0.085, x, H + 0.014 + 0.0425, 0, 6);
    k.cone(IRON, 0.0125, 0.04, x, H + 0.014 + 0.085 + 0.02, 0, 6);
  }
  k.into(g);
  g.userData = { name: '7,62-mm-Munition', footprint: 0, ammo: '762' };
  return g;
}

// .44: Lederbeutel mit Messing-Revolverpatronen im Ladestreifen davor
export function buildAmmo44({ THREE, toon, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const LEATHER_D = 0x553219;
  // Beutel: gestauchte Kugel + Zipfel + Schnur
  const bag = new THREE.SphereGeometry(0.1, 8, 6);
  bag.scale(1.2, 0.9, 1);
  k.geo(LEATHER, bag, -0.03, 0.09, -0.02, 0, 0, 0);
  k.cone(LEATHER, 0.06, 0.08, -0.03, 0.2, -0.02, 6);
  k.cyl(LEATHER_D, 0.045, 0.045, 0.02, -0.03, 0.172, -0.02, 6);
  k.box(LEATHER_D, 0.01, 0.01, 0.12, 0.03, 0.03, 0.06, 0.2, 0, 0.3); // lose Schnur
  // Ladestreifen (Leder) mit 6 kurzen dicken Messingpatronen, liegt vorn
  k.box(LEATHER_D, 0.2, 0.012, 0.04, 0.02, 0.006, 0.12);
  for (let i = 0; i < 6; i++) {
    const x = -0.055 + i * 0.03;
    k.cyl(BRASS, 0.012, 0.012, 0.036, x, 0.03, 0.12, 6);
    k.cone(0x8c8e88, 0.011, 0.018, x, 0.057, 0.12, 6); // Bleispitze
  }
  k.into(g);
  g.userData = { name: '.44-Munition', footprint: 0, ammo: '44' };
  return g;
}

// .300: lange Gewehrpatronen auf einem Holzbrett mit blauer Markierung
export function buildAmmo300({ THREE, toon, palette, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const BLUE = 0x3a6fc4;
  k.box(palette.woodLight, 0.34, 0.03, 0.17, 0, 0.015, 0);
  k.box(palette.woodDark, 0.025, 0.035, 0.17, -0.13, 0.034, 0);   // Querleisten
  k.box(palette.woodDark, 0.025, 0.035, 0.17, 0.08, 0.034, 0);
  k.box(BLUE, 0.34, 0.008, 0.03, 0, 0.033, 0.07);               // blauer Markierstreifen
  k.box(BLUE, 0.03, 0.008, 0.03, 0.15, 0.033, -0.06);
  for (let i = 0; i < 5; i++) roundX(k, 0.3, 0.013, -0.01, 0.065, -0.05 + i * 0.026, BLUE, 6);
  k.into(g);
  g.userData = { name: '.300-Munition', footprint: 0, ammo: '300' };
  return g;
}

// Energiezelle: Kristall in Messingfassung, leuchtet cyan
export function buildAmmoCell({ THREE, toon, palette, mesh }) {
  const g = new THREE.Group();
  const k = kit(THREE, toon, mesh);
  const glow = { emissive: palette.glowCyan, emissiveIntensity: 1.0 };
  // Fuß und Kappe
  k.cyl(BRASS, 0.075, 0.065, 0.04, 0, 0.02, 0, 8);
  k.cyl(IRON, 0.06, 0.06, 0.015, 0, 0.0475, 0, 8);
  k.cyl(BRASS, 0.05, 0.06, 0.03, 0, 0.27, 0, 8);
  k.cone(BRASS, 0.025, 0.04, 0, 0.305, 0, 8);
  // Käfigstreben
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    k.box(BRASS, 0.014, 0.23, 0.014, Math.cos(a) * 0.058, 0.155, Math.sin(a) * 0.058);
  }
  k.torus(BRASS, 0.058, 0.008, 0, 0.155, 0, 8, Math.PI * 2, Math.PI / 2);
  // Kristall: gestrecktes Oktaeder
  const cr = new THREE.OctahedronGeometry(0.05, 0);
  cr.scale(1, 2.0, 1);
  k.geo(palette.glowCyan, cr, 0, 0.155, 0, 0, Math.PI / 4, 0, glow);
  k.into(g);
  g.userData = { name: 'Energiezelle', footprint: 0, ammo: 'cell' };
  return g;
}
