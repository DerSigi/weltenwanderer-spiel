// Meme-Skins (B): Melanzana Maestro, Formaggio Fortezza, Spaghettone Spaziale, Pantofola Pazza.
// Absurde Gegenstand-/Essens-Figuren mit pseudo-italienischen Namen – alles eigene Erfindungen.
// Zusatzteile hängen an den Gelenken aus player.js (Blick nach -Z, rechts = +X).
import { buildSkinnedPlayer } from './apply.js';

// ---------- kleine Geometrie-Helfer (nur über den THREE-Parameter) ----------
function helfer(THREE, toon, mesh) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const xf = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(e.set(rx, ry, rz));
    geo.applyMatrix4(m4.compose(p.set(x, y, z), q, s.set(sx, sy, sz)));
    return geo;
  };
  const box = (w, h, d, ...a) => xf(new THREE.BoxGeometry(w, h, d), ...a);
  const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) =>
    xf(new THREE.SphereGeometry(r, ws, hs), x, y, z, 0, 0, 0, sx, sy, sz);
  // Kugel mit Drehung (für schräg sitzende Ellipsoide)
  const sphR = (r, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) =>
    xf(new THREE.SphereGeometry(r, ws, hs), x, y, z, rx, ry, rz, sx, sy, sz);
  const cyl = (rT, rB, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) =>
    xf(new THREE.CylinderGeometry(rT, rB, h, seg), x, y, z, rx, ry, rz);
  const cone = (r, h, seg, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    xf(new THREE.ConeGeometry(r, h, seg), x, y, z, rx, ry, rz, sx, sy, sz);
  // Ring (Torus) – standardmäßig liegend (Achse Y)
  const ring = (r, t, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, seg = 18, rad = 6, arc = Math.PI * 2) =>
    xf(new THREE.TorusGeometry(r, t, rad, seg, arc), x, y, z, rx, ry, rz, sx, sy, sz);
  // Drehkörper aus [radius, y]-Paaren
  const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // flache Scheibe, die entlang der Normalen (nx, ny, nz) ausgerichtet ist
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), qq = new THREE.Quaternion();
  const scheibe = (r, dicke, x, y, z, nx, ny, nz, seg = 12) => {
    const g = new THREE.CylinderGeometry(r, r, dicke, seg);
    qq.setFromUnitVectors(up, n.set(nx, ny, nz).normalize());
    g.applyQuaternion(qq);
    g.translate(x, y, z);
    return g;
  };
  // Mehrere Geometrien zu einer zusammenführen (Position + Normale)
  function merge(geos) {
    let cnt = 0;
    const list = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; if (!ng.attributes.normal) ng.computeVertexNormals(); cnt += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3);
    let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o);
      nor.set(g.attributes.normal.array, o);
      o += g.attributes.position.count * 3;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // je Farbe ein Mesh am Gelenk; Eintrag: [farbe, geos, leuchten?, extraMaterialOptionen?]
  function anziehen(pivot, liste) {
    for (const [col, geos, glow, opts] of liste) {
      if (!geos.length) continue;
      const o = { ...(opts || {}) };
      if (glow) Object.assign(o, { emissive: col, emissiveIntensity: glow === true ? 0.8 : glow });
      pivot.add(mesh(merge(geos), toon(col, o)));
    }
  }
  return { xf, box, sph, sphR, cyl, cone, ring, lathe, scheibe, anziehen };
}

// ============================================================
// 1) Melanzana Maestro – glänzende Aubergine als Dirigent
// ============================================================
const melanzanaMaestro = {
  id: 'melanzana-maestro', name: 'Melanzana Maestro', rarity: 'rare',
  desc: 'Dirigiert das Gemüsebeet im Viervierteltakt – und niemand wagt, aus dem Takt zu fallen.',
  look: { jacket: 0x6b2d8f, pants: 0x2c1838, skin: 0xe8b98f, hair: 0x4a1f63, scarf: 0x1c1420, leather: 0x241a2c, leatherDark: 0x120c16, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, sphR, cyl, cone, ring, lathe, anziehen } = helfer(THREE, toon, mesh);
    const LILA = 0x5b2180, GLANZ = 0xc9a0e8, GRUEN = 0x3f9a2e, GRUEN_D = 0x2a6b1f, WEISS = 0xf7f3ec, SCHWARZ = 0x15101a, GOLD = 0xe6b83c, KORK = 0xc89a64;

    // --- Auberginen-Kopf: bauchig unten, schmaler oben ---
    const aub = lathe([[0.001, -0.06], [0.08, -0.05], [0.14, -0.01], [0.17, 0.06], [0.172, 0.13], [0.155, 0.2], [0.128, 0.27], [0.1, 0.33], [0.07, 0.38], [0.001, 0.4]], 26);
    xf(aub, 0, 0, -0.015, 0, 0, 0, 1, 1, 0.95);
    // Glanzlicht (heller Streifen links oben)
    const glanz = [sphR(0.03, -0.09, 0.2, -0.115, 0.5, 0.6, 0.35, 0.5, 2.2, 0.25), sph(0.014, -0.075, 0.29, -0.075, 1, 1.3, 0.5)];
    // Gesicht auf der Aubergine
    const augenW = [], pupillen = [], schwarz = [];
    for (const s of [-1, 1]) {
      augenW.push(sphR(0.036, s * 0.058, 0.165, -0.15, 0, s * 0.35, 0, 1, 1.15, 0.5));
      pupillen.push(sph(0.016, s * 0.054, 0.16, -0.168, 1, 1.1, 0.5));
      // buschige Brauen, schräg (dirigentenstreng)
      schwarz.push(box(0.06, 0.016, 0.02, s * 0.06, 0.218, -0.148, 0.2, -s * 0.35, s * 0.28));
      // geschwungener Schnurrbart: zwei Bögen, Enden nach oben
      schwarz.push(ring(0.042, 0.015, s * 0.045, 0.105, -0.168, 0, s * 0.3, s > 0 ? Math.PI : 0, 1, 1, 1, 12, 5, Math.PI * 0.9));
    }
    schwarz.push(box(0.04, 0.008, 0.01, 0, 0.06, -0.155, 0.15));          // kleiner Mund
    // --- grüne Blattkrone + Stiel ---
    const krone = [xf(new THREE.SphereGeometry(0.085, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.355, -0.01, 0, 0, 0, 1, 0.55, 1)];
    const kroneD = [];
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + 0.2;
      // herabhängende Kelchblätter: Basis am Stielansatz, Spitze nach außen/unten
      const g = new THREE.ConeGeometry(0.045, 0.16, 5);
      g.scale(1, 1, 0.35);
      g.translate(0, 0.08, 0);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(1.9));
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(a));
      g.translate(Math.sin(a) * 0.06, 0.35, -0.01 + Math.cos(a) * 0.06);
      krone.push(g);
    }
    // aufrechte Zacken der Krone
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const g = new THREE.ConeGeometry(0.03, 0.11, 4);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.45));
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(a));
      g.translate(Math.sin(a) * 0.05, 0.42, -0.01 + Math.cos(a) * 0.05);
      kroneD.push(g);
    }
    kroneD.push(cyl(0.02, 0.028, 0.13, 8, 0.01, 0.46, -0.01, 0, 0, -0.25), sph(0.022, 0.028, 0.525, -0.01, 1, 0.6, 1));
    anziehen(parts.head, [
      [LILA, [aub], 0, { roughness: 0.22, metalness: 0.15 }], [GLANZ, glanz, 0.35],
      [WEISS, augenW], [SCHWARZ, [...pupillen, ...schwarz]],
      [GRUEN, krone], [GRUEN_D, kroneD],
    ]);

    // --- Frack: weiße Hemdbrust, Fliege, Revers, Knöpfe ---
    const hemd = [box(0.13, 0.17, 0.02, 0, 0.33, -0.205), box(0.17, 0.04, 0.03, -0.0, 0.43, -0.16, 0.3)];
    const fliege = [
      cone(0.045, 0.08, 4, -0.045, 0.43, -0.205, 0, 0, -Math.PI / 2, 1, 1, 0.45),
      cone(0.045, 0.08, 4, 0.045, 0.43, -0.205, 0, 0, Math.PI / 2, 1, 1, 0.45),
      sph(0.02, 0, 0.43, -0.215, 1, 1, 0.8),
    ];
    const knoepfe = [0.37, 0.31, 0.25].map((y) => sph(0.011, 0, y, -0.218, 1, 1, 0.5));
    const revers = [];
    for (const s of [-1, 1]) revers.push(box(0.06, 0.24, 0.025, s * 0.1, 0.3, -0.21, 0, 0, s * 0.22));
    // Schulter-Epauletten als Blätter mit Goldfransen
    const epG = [], epGold = [];
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const blatt = [sphR(0.07, s * 0.02, 0.035, 0, 0, 0, s * 0.25, 1.1, 0.3, 1.0)];
      const gold = [];
      for (let i = 0; i < 6; i++) gold.push(cyl(0.006, 0.006, 0.05, 4, s * 0.08, 0.0, -0.05 + i * 0.02, 0, 0, s * 0.3));
      anziehen(arm, [[GRUEN, blatt], [GOLD, gold, 0, { metalness: 0.6, roughness: 0.35 }]]);
    }
    // Frackschöße hängen hinten (unterhalb des Rucksacks)
    anziehen(parts.torso, [
      [WEISS, hemd], [SCHWARZ, [...fliege, ...knoepfe]], [0x3e1a58, revers],
    ]);
    const schoesse = [];
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.13, 0.42, 0.025);
      g.translate(0, -0.21, 0);
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) if (pa.getY(i) < -0.3) pa.setX(i, pa.getX(i) * 0.5 + s * 0.02); // spitz zulaufend
      g.computeVertexNormals();
      xf(g, s * 0.07, 0.02, 0.165, 0.18, 0, s * 0.06);
      schoesse.push(g);
    }
    // Dirigentenstab am Gürtel (links), mit Korkgriff und Goldspitze
    const stab = [cyl(0.006, 0.008, 0.3, 6, -0.185, -0.08, -0.04, 0.25, 0, 0.12)];
    const griff = [cyl(0.016, 0.014, 0.06, 8, -0.172, 0.06, -0.075, 0.25, 0, 0.12)];
    const schlaufe = [ring(0.022, 0.006, -0.18, 0.0, -0.055, Math.PI / 2, 0, 0, 1, 1, 1, 12, 4)];
    anziehen(parts.hips, [
      [0x4e1f6e, schoesse], [WEISS, stab], [KORK, griff], [GOLD, [...schlaufe, sph(0.009, -0.2, -0.225, -0.002)], 0, { metalness: 0.6, roughness: 0.35 }],
    ]);
    // weiße Handschuhe
    for (const fa of [parts.foreArmL, parts.foreArmR]) {
      anziehen(fa, [[WEISS, [box(0.078, 0.1, 0.098, 0, -0.275, -0.008), cyl(0.056, 0.05, 0.05, 10, 0, -0.22, 0)]]]);
    }
  },
};

// ============================================================
// 2) Formaggio Fortezza – Käsekeil-Burg auf zwei Beinen
// ============================================================
const formaggioFortezza = {
  id: 'formaggio-fortezza', name: 'Formaggio Fortezza', rarity: 'epic',
  desc: 'Eine uneinnehmbare Festung aus gereiftem Käse – die Löcher sind reine Schießscharten.',
  look: { jacket: 0xf5b81e, pants: 0xe26c14, skin: 0xe8b98f, hair: 0xb8741c, scarf: 0xd2501a, leather: 0x8a4a18, leatherDark: 0x4a2810, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, cone, ring, scheibe, anziehen } = helfer(THREE, toon, mesh);
    const KAESE = 0xffcf3a, LOCH = 0xd99a12, RINDE = 0xf08a1a, DUNKEL = 0x2a1808, ROT = 0xd8322a, GOLD = 0xe6b83c, HOLZ = 0x7a4a26;

    // --- Käsekeil-Helm: Draufsicht = Tortenstück, Spitze nach hinten ---
    const R = 0.47, ZP = 0.32, W = 0.44;   // Radius des Laibs, Spitze hinten, Öffnungswinkel (rad, halb)
    const shape = new THREE.Shape();
    shape.moveTo(0, -ZP);
    shape.absarc(0, -ZP, R, Math.PI / 2 - W, Math.PI / 2 + W, false);
    shape.lineTo(0, -ZP);
    const H = 0.4;
    const keil = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 14 });
    keil.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); // Form-y -> -z, Tiefe -> +y
    // Unterseite hinten anheben (Platz für Schlafrolle des Rucksacks)
    const kp = keil.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      const y = kp.getY(i), z = kp.getZ(i);
      if (y < H * 0.5) kp.setY(i, y + 0.3 * Math.max(0, z + 0.05));
    }
    keil.computeVertexNormals();
    xf(keil, 0, -0.03, 0);
    // Käselöcher: dunklere Scheiben auf Bogen, Seiten und Deckel
    const loecher = [];
    const vorn = (a) => [Math.sin(a) * R, -ZP + Math.cos(a) * R];
    for (const [a, y, r] of [[-0.3, 0.05, 0.032], [0.33, 0.3, 0.026], [0.36, 0.06, 0.02], [-0.38, 0.29, 0.022], [0.12, 0.33, 0.016], [-0.1, 0.03, 0.017]]) {
      const [x, zz] = vorn(a);
      loecher.push(scheibe(r, 0.03, x, y, -zz - 0.012, Math.sin(a), 0, -Math.cos(a)));
    }
    for (const s of [-1, 1]) {
      // Seitenwände: Normale zeigt nach außen/hinten
      const nx = s * Math.cos(W), nz = Math.sin(W);
      for (const [t, y, r] of [[0.35, 0.22, 0.03], [0.6, 0.12, 0.022], [0.7, 0.3, 0.018], [0.2, 0.08, 0.02]]) {
        const x = s * Math.sin(W) * R * (1 - t), zz = -ZP + Math.cos(W) * R * (1 - t);
        loecher.push(scheibe(r, 0.03, x + nx * 0.013, y, -zz + nz * 0.013, nx, 0, nz));
      }
    }
    for (const [x, z, r] of [[-0.06, -0.02, 0.025], [0.07, 0.06, 0.018], [0.0, 0.18, 0.016]]) loecher.push(scheibe(r, 0.02, x, 0.383, z, 0, 1, 0));
    // Zinnen entlang Vorderbogen und Seiten
    const zinnen = [];
    for (let i = 0; i < 7; i++) {
      const a = -W + 0.04 + i * (2 * W - 0.08) / 6;
      const [x, zz] = vorn(a);
      zinnen.push(box(0.055, 0.075, 0.05, x * 0.97, 0.41, -(-ZP + (zz + ZP) * 0.97), 0, -a, 0));
    }
    for (const s of [-1, 1]) for (const t of [0.35, 0.65]) {
      const x = s * Math.sin(W) * R * (1 - t), zz = -ZP + Math.cos(W) * R * (1 - t);
      zinnen.push(box(0.05, 0.075, 0.05, x * 0.92, 0.41, -zz, 0, s * W, 0));
    }
    zinnen.push(box(0.05, 0.075, 0.05, 0, 0.41, 0.26));
    // Rinde: orange Leiste unten am Bogen
    const rinde = [ring(R + 0.012, 0.018, 0, -0.025, ZP, Math.PI / 2, 0, Math.PI / 2 - W + 0.02 + Math.PI, 1, 1, 1, 16, 5, 2 * W - 0.04)];
    xf(rinde[0], 0, 0, 0);
    // Burgfenster (Visier) mit leuchtenden Augen
    const fenster = [box(0.13, 0.07, 0.02, 0, 0.165, -0.15), cyl(0.065, 0.065, 0.02, 14, 0, 0.2, -0.15, Math.PI / 2)];
    const fensterRahmen = [ring(0.075, 0.012, 0, 0.2, -0.155, 0, 0, 0, 1, 1, 1, 14, 4, Math.PI), box(0.012, 0.085, 0.02, -0.075, 0.16, -0.155), box(0.012, 0.085, 0.02, 0.075, 0.16, -0.155), box(0.17, 0.014, 0.022, 0, 0.12, -0.155)];
    const augen = [sph(0.016, -0.03, 0.18, -0.165, 1, 1.2, 0.5), sph(0.016, 0.03, 0.18, -0.165, 1, 1.2, 0.5)];
    // Fähnchen oben auf dem Turm
    const mast = [cyl(0.008, 0.008, 0.26, 6, 0.0, 0.5, 0.18)];
    const fahne = [xf(new THREE.ConeGeometry(0.05, 0.14, 3), 0.075, 0.585, 0.18, 0, 0, -Math.PI / 2, 1, 1, 0.15)];
    anziehen(parts.head, [
      [KAESE, [keil], 0, { roughness: 0.6 }], [LOCH, loecher], [KAESE, zinnen], [RINDE, rinde],
      [DUNKEL, fenster], [HOLZ, [...fensterRahmen, ...mast]], [0xfff2a8, augen, 1.2], [ROT, fahne],
    ]);

    // --- Käsescheiben-Schild auf dem Rücken (echte Löcher) ---
    const kreis = new THREE.Shape();
    kreis.absarc(0, 0, 0.2, 0, Math.PI * 2, false);
    for (const [x, y, r] of [[-0.08, 0.07, 0.04], [0.09, 0.09, 0.028], [0.05, -0.08, 0.045], [-0.1, -0.07, 0.025], [0.13, -0.02, 0.018], [-0.02, 0.14, 0.018]]) {
      const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); kreis.holes.push(h);
    }
    const schild = new THREE.ExtrudeGeometry(kreis, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 20 });
    xf(schild, 0, 0.24, 0.33, 0, 0, 0.3);
    const schildRinde = [ring(0.205, 0.016, 0, 0.24, 0.35, 0, 0, 0, 1, 1, 1, 32, 5)];
    const buckel = [xf(new THREE.SphereGeometry(0.03, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.0, 0.24, 0.375, Math.PI / 2, 0, 0)];
    // Wappenrock vorn mit Keil-Emblem
    const rock = [box(0.27, 0.32, 0.02, 0, 0.21, -0.215)];
    const emblem = [cyl(0.07, 0.07, 0.015, 3, 0, 0.24, -0.228, Math.PI / 2, 0, Math.PI)];
    const rockSaum = [box(0.29, 0.03, 0.025, 0, 0.06, -0.218), box(0.29, 0.03, 0.025, 0, 0.37, -0.218)];
    anziehen(parts.torso, [
      [KAESE, [schild], 0, { roughness: 0.6 }], [RINDE, [...schildRinde, ...rockSaum]], [GOLD, buckel, 0, { metalness: 0.6, roughness: 0.35 }],
      [0xffe27a, rock], [RINDE, emblem],
    ]);
    // Wappenrock-Latz an der Hüfte
    anziehen(parts.hips, [
      [0xffe27a, [box(0.2, 0.22, 0.02, 0, -0.1, -0.15)]],
      [RINDE, [box(0.22, 0.03, 0.025, 0, -0.205, -0.152)]],
      [GOLD, [box(0.07, 0.06, 0.02, 0, 0.02, -0.15)], 0, { metalness: 0.6, roughness: 0.35 }],
    ]);
    // Schultern: kleine Turm-Pauldrons mit Zinnen
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const kuppel = [xf(new THREE.SphereGeometry(0.085, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), s * 0.02, 0.0, 0, 0, 0, s * 0.3, 1, 0.75, 1)];
      const z4 = [];
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        z4.push(box(0.028, 0.035, 0.028, s * 0.02 + Math.cos(a) * 0.055, 0.065, Math.sin(a) * 0.055, 0, -a, s * 0.3));
      }
      anziehen(arm, [[RINDE, kuppel], [KAESE, z4]]);
    }
  },
};

// ============================================================
// 3) Spaghettone Spaziale – Nudel-Astronaut mit Planetenring
// ============================================================
const spaghettoneSpaziale = {
  id: 'spaghettone-spaziale', name: 'Spaghettone Spaziale', rarity: 'legendary',
  desc: 'Kam mit einer Kochtopf-Rakete aus der Tomatengalaxie – al dente bis in die Umlaufbahn.',
  look: { jacket: 0xf4f3ee, pants: 0xecebe4, skin: 0xe8b98f, hair: 0xf0cf6a, scarf: 0xd8322a, leather: 0xcfd5dc, leatherDark: 0x7d8792, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, scheibe, anziehen } = helfer(THREE, toon, mesh);
    const NUDEL = 0xf2d277, GLAS = 0xbfe9ff, SILBER = 0xc9d1da, ROT = 0xe0352a, BALL = 0x7a4226, BASILIKUM = 0x3fae3a, ORANGE = 0xff9a2e, PINK = 0xff5fa8, BLAU = 0x2f6fe0;

    // --- Spaghetti-„Haare“: gewellte Röhren vom Scheitel nach unten ---
    const nudeln = [];
    for (let i = 0; i < 13; i++) {
      const a = i * Math.PI * 2 / 13 + (i % 2) * 0.15;
      const pts = [];
      const lang = 0.85 + (i % 3) * 0.12;
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const phi = 0.15 + t * 1.75 * lang;              // vom Scheitel nach außen/unten
        const rr = 0.105 + 0.045 * Math.sin(t * Math.PI) + 0.01 * Math.sin(t * 13 + i);
        const aa = a + 0.35 * Math.sin(t * 9 + i * 1.7);
        pts.push(new THREE.Vector3(Math.cos(aa) * Math.sin(phi) * rr, 0.17 + Math.cos(phi) * rr * 1.05, Math.sin(aa) * Math.sin(phi) * rr + 0.01));
      }
      // vorne (Gesicht) die Nudeln kürzer halten
      if (Math.sin(a) < -0.5) pts.length = 6;
      nudeln.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0085, 3, false));
    }
    // Locken oben auf dem Kopf
    for (let i = 0; i < 4; i++) nudeln.push(ring(0.028, 0.008, -0.045 + i * 0.03, 0.29 + (i % 2) * 0.012, 0.01 + (i - 1.5) * 0.02, Math.PI / 2 + 0.6 * (i - 1.5), i * 0.7, 0, 1, 1, 1, 12, 4));
    const sauce = [sph(0.035, 0.03, 0.29, 0.02, 1.4, 0.4, 1.2)];
    // Glashelm (transparent), Halsring, Antenne mit Fleischbällchen
    const helm = [xf(new THREE.SphereGeometry(0.205, 20, 10, 0, Math.PI * 2, 0, 2.38), 0, 0.165, -0.005)];
    const halsring = [ring(0.145, 0.025, 0, -0.0, -0.005, Math.PI / 2, 0, 0, 1, 1, 1, 26, 6), cyl(0.15, 0.16, 0.035, 26, 0, -0.035, -0.005)];
    const antenne = [cyl(0.006, 0.008, 0.18, 6, 0.06, 0.43, 0.02, 0, 0, -0.18)];
    const ball = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39, h = -1 + (i + 0.5) * 2 / 9, r = Math.sqrt(1 - h * h);
      ball.push(sph(0.019, 0.078 + Math.cos(a) * r * 0.03, 0.535 + h * 0.03, 0.02 + Math.sin(a) * r * 0.03, 1, 1, 1, 6, 4));
    }
    ball.push(sph(0.034, 0.078, 0.535, 0.02, 1, 1, 1, 12, 8));
    const basil = [xf(new THREE.SphereGeometry(0.022, 8, 6), 0.09, 0.572, 0.02, 0, 0, -0.5, 1, 0.3, 0.55)];
    const glimmer = [sph(0.012, 0.03, 0.33, 0.02)];
    anziehen(parts.head, [
      [NUDEL, nudeln, 0, { roughness: 0.5 }], [ROT, [...sauce]], [BALL, ball, 0, { roughness: 0.95 }], [BASILIKUM, basil],
      [SILBER, [...halsring, ...antenne], 0, { metalness: 0.5, roughness: 0.3 }],
      [GLAS, helm, 0, { transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }],
      [ROT, glimmer, 1.0],
    ]);

    // --- Raumanzug: Brustkonsole, Tomaten-Abzeichen, Schulterpolster ---
    const konsole = [box(0.16, 0.1, 0.04, 0.03, 0.2, -0.215)];
    const knoepfeR = [sph(0.012, -0.02, 0.21, -0.237, 1, 1, 0.5), sph(0.012, 0.06, 0.185, -0.237, 1, 1, 0.5)];
    const knoepfeB = [sph(0.012, 0.015, 0.21, -0.237, 1, 1, 0.5), box(0.05, 0.015, 0.01, 0.065, 0.225, -0.236)];
    const tomate = [sph(0.042, -0.095, 0.34, -0.205, 1, 0.9, 0.45)];
    const tomBlatt = [];
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      tomBlatt.push(box(0.03, 0.01, 0.008, -0.095 + Math.cos(a) * 0.014, 0.37 + Math.sin(a) * 0.01, -0.225, 0, 0, a));
    }
    const streifen = [box(0.3, 0.025, 0.03, 0, 0.115, -0.205), box(0.04, 0.24, 0.022, 0.0, 0.27, 0.32)];
    const schlauch = [];
    for (const s of [-1, 1]) {
      const kurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.13, 0.2, 0.25), new THREE.Vector3(s * 0.2, 0.32, 0.12), new THREE.Vector3(s * 0.14, 0.48, 0.04),
      ]);
      schlauch.push(new THREE.TubeGeometry(kurve, 8, 0.016, 5, false));
    }
    anziehen(parts.torso, [
      [SILBER, [...konsole, ...schlauch], 0, { metalness: 0.4, roughness: 0.35 }],
      [ROT, [...knoepfeR, ...tomate, ...streifen], 0.15], [BASILIKUM, tomBlatt], [0x5fe3ff, knoepfeB, 0.9],
    ]);
    for (const [arm, fa, s] of [[parts.armL, parts.foreArmL, -1], [parts.armR, parts.foreArmR, 1]]) {
      anziehen(arm, [
        [0xffffff, [sph(0.085, s * 0.015, 0.0, 0, 1, 0.8, 1, 14, 8)]],
      ]);
      anziehen(fa, [
        [ROT, [cyl(0.066, 0.06, 0.05, 14, 0, -0.205, 0)]],
        [0xffffff, [box(0.082, 0.1, 0.1, 0, -0.275, -0.008)]],
      ]);
    }
    for (const sh of [parts.shinL, parts.shinR]) {
      anziehen(sh, [[0xffffff, [cyl(0.088, 0.082, 0.16, 14, 0, -0.33, 0), ring(0.088, 0.014, 0, -0.25, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16, 4)]]]);
    }
    for (const ft of [parts.footL, parts.footR]) {
      anziehen(ft, [[0xffffff, [sph(0.08, 0, -0.03, -0.07, 0.95, 0.7, 1.75, 14, 8), box(0.13, 0.025, 0.28, 0, -0.07, -0.06)]]]);
    }

    // --- leuchtender Planetenring um die Hüfte (zwei Bänder + Monde) ---
    const neig = 0.22;
    const band1 = [ring(0.34, 0.045, 0, 0.0, 0, Math.PI / 2 + neig, 0, 0, 1, 1, 0.22, 32, 4)];
    const band2 = [ring(0.42, 0.025, 0, 0.0, 0, Math.PI / 2 + neig, 0, 0, 1, 1, 0.22, 32, 4)];
    const monde = [sph(0.028, 0.39, 0.02, -0.1, 1, 1, 1, 8, 6), sph(0.02, -0.33, -0.06, -0.24, 1, 1, 1, 8, 6)];
    xf(band1[0], 0, 0, 0); xf(band2[0], 0, 0, 0);
    anziehen(parts.hips, [[ORANGE, band1, 1.0], [PINK, band2, 0.9], [BLAU, monde, 0.6]]);
  },
};

// ============================================================
// 4) Pantofola Pazza – Hausschuh-Mütze und Plüschpantoffeln
// ============================================================
const pantofolaPazza = {
  id: 'pantofola-pazza', name: 'Pantofola Pazza', rarity: 'uncommon',
  desc: 'Ist eigentlich nur kurz zum Briefkasten gegangen – und nie wieder ins Bett zurückgekehrt.',
  look: { jacket: 0x6f8fe6, pants: 0x6f8fe6, skin: 0xe8b98f, hair: 0x6b4428, scarf: 0xf6e27a, leather: 0xf6a8cc, leatherDark: 0xe07aa8, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, sphR, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const PINK = 0xff8ec4, FLAUSCH = 0xfff4f8, SOHLE = 0xf2d8a8, GELB = 0xffe066, SCHWARZ = 0x1c1420;

    // --- Hausschuh-Mütze: ein riesiger Pantoffel balanciert auf dem Kopf, Spitze nach vorn ---
    // alle Teile im Pantoffel-Raum gebaut und dann gemeinsam gekippt (Spitze leicht hoch)
    const P = (g) => xf(g, 0, 0.255, -0.02, -0.12, 0, 0);
    const sohle = [P(xf(new THREE.SphereGeometry(1, 20, 8), 0, 0.02, -0.03, 0, 0, 0, 0.115, 0.03, 0.22))];
    // Zehenkappe (vordere Hälfte, gewölbt) und niedrige Fersenwand hinten
    const kappe = P(xf(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.03, -0.1, 0, 0, 0, 0.11, 0.11, 0.15));
    const ferse = P(ring(0.085, 0.026, 0, 0.045, 0.06, Math.PI / 2, 0, 0, 1.25, 1.25, 1.0, 16, 5, Math.PI));
    xf(ferse, 0, 0, 0); // Bogen liegt hinten (Torus-Bogen 0..π zeigt nach +z nach der Drehung)
    const futter = [P(xf(new THREE.SphereGeometry(1, 16, 4), 0, 0.05, 0.06, 0, 0, 0, 0.09, 0.012, 0.085))];
    const band = [cyl(0.1, 0.098, 0.05, 20, 0, 0.235, 0.0)];
    // flauschiger Rand um die Einstiegsöffnung
    const flausch = [];
    for (let i = 0; i < 12; i++) {
      const a = -0.25 + i * (Math.PI + 0.5) / 11;
      flausch.push(P(xf(new THREE.SphereGeometry(0.026, 7, 5), Math.cos(a) * 0.1, 0.07, 0.045 + Math.sin(a) * 0.105)));
    }
    // verschlafenes Gesicht vorn auf der Spitze + Bommel obendrauf
    const augenW = [], lider = [], schwarz = [];
    for (const s of [-1, 1]) {
      augenW.push(P(xf(new THREE.SphereGeometry(0.03, 10, 6), s * 0.045, 0.09, -0.195, 0, 0, 0, 1, 1.1, 0.55)));
      lider.push(P(xf(new THREE.SphereGeometry(0.032, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), s * 0.045, 0.092, -0.196, -0.35, 0, 0, 1, 1.1, 0.6)));
      schwarz.push(P(xf(new THREE.SphereGeometry(0.013, 8, 6), s * 0.045, 0.082, -0.212, 0, 0, 0, 1, 0.7, 0.5)));
    }
    schwarz.push(P(xf(new THREE.TorusGeometry(0.022, 0.006, 4, 10, Math.PI), 0, 0.045, -0.226, 0, 0, Math.PI, 1, 0.8, 1)));
    const bommel = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39, h = -1 + (i + 0.5) * 2 / 9, r = Math.sqrt(1 - h * h);
      bommel.push(P(sph(0.03, Math.cos(a) * r * 0.035, 0.18 + h * 0.035, -0.12 + Math.sin(a) * r * 0.035, 1, 1, 1, 6, 5)));
    }
    bommel.push(P(sph(0.045, 0, 0.18, -0.12, 1, 1, 1, 12, 8)));
    anziehen(parts.head, [
      [PINK, [kappe, ferse, ...lider, ...band], 0, { roughness: 0.95 }], [SOHLE, sohle],
      [FLAUSCH, [...flausch, ...futter, ...augenW], 0, { roughness: 1 }], [SCHWARZ, schwarz], [GELB, bommel, 0, { roughness: 1 }],
    ]);

    // --- Schlafanzug mit Mond- und Sternmuster ---
    const mondGeo = (r, x, y, z, ry, rz) => ring(r, r * 0.32, x, y, z, 0, ry, rz, 1, 1, 0.5, 10, 4, Math.PI * 1.15);
    const sternGeo = (r, x, y, z, ry) => xf(new THREE.OctahedronGeometry(r), x, y, z, 0, ry, 0.785, 1, 1, 0.35);
    const RX = 0.262, RZ = 0.282, Y0 = 0.045;
    // z-Koordinate auf der Außenseite der Schale (vorn) für Muster/Knöpfe
    const aufSchale = (x, y, d = 0.004) => { const k = 1 - 0.08 * (y - Y0) / 0.38; const rx = RX * k, rz = RZ * k; return -rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) - d; };
    const muster = [];
    for (const [r0, x, y, rz] of [[0.028, -0.1, 0.32, 0.6], [0.022, 0.1, 0.14, 2.4], [0.025, 0.12, 0.34, -0.5], [0.024, -0.08, 0.12, 3.6], [0.02, -0.17, 0.22, 1.4], [0.02, 0.18, 0.24, -0.4]]) {
      const ry = Math.asin(Math.max(-0.95, Math.min(0.95, x / 0.25))) * 1.0;
      muster.push(mondGeo(r0, x, y, aufSchale(x, y), -ry, rz));
    }
    for (const [r0, x, y] of [[0.014, 0.04, 0.37], [0.012, -0.04, 0.21], [0.012, 0.13, 0.23], [0.011, -0.18, 0.33]]) {
      muster.push(sternGeo(r0, x, y, aufSchale(x, y), -Math.asin(x / 0.25)));
    }
    muster.push(mondGeo(0.035, 0.0, 0.25, 0.32, 0, 1.0));
    // weites Schlafanzug-Oberteil: geschlossene, dünne Schale vorn und seitlich (hinten frei für den Rucksack),
    // nach oben leicht verjüngt
    const schale = new THREE.Shape();
    const N = 18, A0 = -0.3, A1 = Math.PI + 0.3;
    for (let i = 0; i <= N; i++) { const f = A0 + (A1 - A0) * i / N; const fn = i ? 'lineTo' : 'moveTo'; schale[fn](Math.cos(f) * RX, Math.sin(f) * RZ); }
    for (let i = N; i >= 0; i--) { const f = A0 + (A1 - A0) * i / N; schale.lineTo(Math.cos(f) * (RX - 0.016), Math.sin(f) * (RZ - 0.016)); }
    const oberteil = new THREE.ExtrudeGeometry(schale, { depth: 0.38, bevelEnabled: false });
    oberteil.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    const op = oberteil.attributes.position;
    for (let i = 0; i < op.count; i++) { const k = 1 - 0.08 * op.getY(i) / 0.38; op.setX(i, op.getX(i) * k); op.setZ(i, op.getZ(i) * k); }
    oberteil.computeVertexNormals();
    oberteil.translate(0, Y0, 0);
    const kragen = [ring(0.13, 0.028, 0, 0.415, -0.02, Math.PI / 2 + 0.25, 0, 0, 1, 1.05, 1, 20, 5)];
    const knoepfe = [0.36, 0.28, 0.2, 0.12].map((y) => cyl(0.012, 0.012, 0.012, 10, 0.03, y, aufSchale(0.03, y, 0.002), Math.PI / 2));
    const paspel = [box(0.016, 0.38, 0.012, 0.0, 0.235, aufSchale(0, 0.235, 0.0))];
    paspel.push(xf(new THREE.TorusGeometry(1, 0.012, 4, 24, Math.PI + 0.6), 0, Y0, 0, Math.PI / 2, 0, Math.PI + 0.3 - Math.PI - 0.6 + 0.3, RX - 0.006, RZ - 0.006, 1));
    anziehen(parts.torso, [
      [0x6f8fe6, [oberteil]], [GELB, muster, 0.25], [0xffffff, [...kragen, ...paspel]], [FLAUSCH, knoepfe],
    ]);
    // Ärmel/Hosenbeine: Monde + weiße Bündchen
    for (const [arm, fa, s] of [[parts.armL, parts.foreArmL, -1], [parts.armR, parts.foreArmR, 1]]) {
      anziehen(arm, [[GELB, [mondGeo(0.02, s * 0.066, -0.12, 0, s * Math.PI / 2, 0.8), sternGeo(0.011, s * 0.06, -0.05, -0.03, s * Math.PI / 2)], 0.25]]);
      anziehen(fa, [[0xffffff, [cyl(0.06, 0.058, 0.035, 14, 0, -0.2, 0)]]]);
    }
    for (const [leg, sh, s] of [[parts.legL, parts.shinL, -1], [parts.legR, parts.shinR, 1]]) {
      anziehen(leg, [[GELB, [mondGeo(0.026, s * 0.06, -0.2, -0.06, s * 0.6, 1.2), sternGeo(0.013, s * 0.03, -0.32, -0.075, 0)], 0.25]]);
      anziehen(sh, [[0xffffff, [cyl(0.084, 0.084, 0.035, 14, 0, -0.245, 0)]]]);
    }

    // --- riesige Plüschpantoffeln mit Gesicht, Öhrchen und Bommel ---
    for (const ft of [parts.footL, parts.footR]) {
      const ober = [sph(0.105, 0, -0.025, -0.075, 1.0, 0.68, 1.6, 14, 8)];
      const sohleF = [sph(0.11, 0, -0.065, -0.07, 1.05, 0.15, 1.65, 14, 4)];
      const rand = [ring(0.088, 0.024, 0, 0.03, 0.01, Math.PI / 2, 0, 0, 1, 1.1, 1, 14, 4)];
      const ohren = [sphR(0.03, -0.055, 0.05, -0.12, 0, 0, 0.4, 0.6, 1.3, 0.5), sphR(0.03, 0.055, 0.05, -0.12, 0, 0, -0.4, 0.6, 1.3, 0.5)];
      const augen = [sph(0.017, -0.035, 0.015, -0.21, 1, 1, 0.5, 8, 6), sph(0.017, 0.035, 0.015, -0.21, 1, 1, 0.5, 8, 6)];
      const nase = [sph(0.016, 0, -0.01, -0.235, 1.2, 0.8, 0.7, 8, 6)];
      anziehen(ft, [
        [PINK, [...ober, ...ohren], 0, { roughness: 1 }], [FLAUSCH, [...sohleF, ...rand], 0, { roughness: 1 }],
        [SCHWARZ, [...augen, ...nase]],
      ]);
    }
  },
};

export const SKINS = [melanzanaMaestro, formaggioFortezza, spaghettoneSpaziale, pantofolaPazza];

// ---------- Vorschauen (Vorderansicht) ----------
export function vorschauMelanzanaMaestro(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[0]); r.rotation.y = Math.PI; return r; }
export function vorschauFormaggioFortezza(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[1]); r.rotation.y = Math.PI; return r; }
export function vorschauSpaghettoneSpaziale(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[2]); r.rotation.y = Math.PI; return r; }
export function vorschauPantofolaPazza(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[3]); r.rotation.y = Math.PI; return r; }
