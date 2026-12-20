// Spaß-Skins für die Spielfigur: Pilzpilot, Kaktuskumpel, Blechwanderer, Pfadfinderin.
// Alles eigenes Design. Zusatzteile hängen an den Gelenken aus player.js (Blick nach -Z, rechts = +X).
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
  // Zylinder entlang Y, danach gedreht
  const cyl = (rT, rB, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) =>
    xf(new THREE.CylinderGeometry(rT, rB, h, seg), x, y, z, rx, ry, rz);
  // Ring (Torus) – standardmäßig liegend (Achse Y)
  const ring = (r, t, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, seg = 14, rad = 5) =>
    xf(new THREE.TorusGeometry(r, t, rad, seg), x, y, z, rx, ry, rz, sx, sy, sz);
  // Mehrere Geometrien zu einer zusammenführen (Position + Normale)
  function merge(geos) {
    let n = 0;
    const list = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; if (!ng.attributes.normal) ng.computeVertexNormals(); n += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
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
  // je Farbe ein Mesh am Gelenk; Eintrag: [farbe, geos, leuchtend?]
  function anziehen(pivot, liste) {
    for (const [col, geos, glow] of liste) {
      if (!geos.length) continue;
      const mat = glow ? toon(col, { emissive: col, emissiveIntensity: glow === true ? 0.8 : glow }) : toon(col);
      pivot.add(mesh(merge(geos), mat));
    }
  }
  return { xf, box, sph, cyl, ring, anziehen };
}

// ============================================================
// 1) Pilzpilot – Fliegerpilz mit gepunktetem Hut und Latzhose
// ============================================================
const pilzpilot = {
  id: 'pilzpilot', name: 'Pilzpilot', rarity: 'uncommon',
  desc: 'Steigt aus jedem Waldboden auf – und landet immer sanft.',
  look: { jacket: 0xe0a23a, pants: 0x6b4a2e, skin: 0xe8b98f, hair: 0x5a3a22, scarf: 0xf6f1e4, leather: 0x7a4e2c, leatherDark: 0x3f2a1a, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const ROT = 0xd8322a, WEISS = 0xfaf3e6, CREME = 0xe9dcbc, BRAUN = 0x6b4a2e, MESSING = 0xc99a3c, GLAS = 0x7fd0e6;

    // --- Pilzhut: breite, leicht gewellte Kuppel ---
    const hutY = 0.25;
    const kuppel = new THREE.SphereGeometry(0.235, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const kp = kuppel.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      const x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i);
      const a = Math.atan2(z, x);
      const rand = 1 + 0.035 * Math.sin(a * 7) * (1 - y / 0.235); // gewellter Rand
      kp.setXYZ(i, x * rand, y * 0.72, z * rand);
    }
    kuppel.computeVertexNormals();
    xf(kuppel, 0, hutY - 0.01, 0.01, -0.12, 0, 0.04);
    // weiße Punkte auf der Kuppel (abgeflachte Kugeln, nach außen ausgerichtet)
    const punkte = [];
    const spots = [[0, 0], [0.9, 0.55], [2.2, 0.62], [3.5, 0.5], [4.8, 0.6], [5.7, 0.95], [1.6, 1.05], [2.9, 1.0], [4.2, 1.05], [0.3, 1.1], [3.95, 0.25], [1.4, 0.3]];
    const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion();
    for (const [a, t] of spots) {
      const r = 0.235;
      v.set(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t));
      const g = new THREE.SphereGeometry(t === 0 ? 0.045 : 0.032 + (a % 1) * 0.012, 12, 6);
      g.scale(1, 0.22, 1);
      qq.setFromUnitVectors(up, v);
      g.applyQuaternion(qq);
      // auf die verformte Kuppel setzen (y gestaucht wie oben)
      g.translate(v.x * r * 1.0, v.y * r * 0.72, v.z * r * 1.0);
      xf(g, 0, hutY - 0.01, 0.01, -0.12, 0, 0.04);
      punkte.push(g);
    }
    // Unterseite mit Lamellen und Stiel-Band um den Kopf
    const unterseite = [xf(new THREE.CylinderGeometry(0.228, 0.12, 0.03, 28, 1, true), 0, hutY - 0.022, 0.01, -0.12, 0, 0.04)];
    const lamellen = [];
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10;
      lamellen.push(xf(new THREE.BoxGeometry(0.1, 0.012, 0.006), 0.165 * Math.cos(a), -0.012, 0.165 * Math.sin(a), 0, -a, 0));
    }
    for (const g of lamellen) xf(g, 0, hutY - 0.01, 0.01, -0.12, 0, 0.04);
    const band = [cyl(0.104, 0.1, 0.08, 24, 0, 0.228, 0.002)];

    // --- Fliegerbrille auf der Hutkrempe/Stirn ---
    // sitzt hochgeschoben vorne auf dem Hut, Riemen läuft um die Hutkuppel
    const bY = 0.276, bZ = -0.222, bRx = Math.PI / 2 - 0.55;
    const brilleRahmen = [], brilleGlas = [], riemen = [ring(0.232, 0.011, 0, 0.266, 0.0, Math.PI / 2 - 0.12, 0, 0, 1, 1, 1, 28, 4)];
    for (const s of [-1, 1]) {
      brilleRahmen.push(ring(0.036, 0.01, s * 0.048, bY, bZ - 0.012, bRx - Math.PI / 2, 0, 0, 1, 1, 1, 16));
      brilleRahmen.push(cyl(0.036, 0.04, 0.03, 16, s * 0.048, bY, bZ, bRx, 0, 0));
      brilleGlas.push(cyl(0.029, 0.029, 0.006, 16, s * 0.048, bY + 0.007, bZ - 0.014, bRx, 0, 0));
    }
    brilleRahmen.push(box(0.03, 0.012, 0.014, 0, bY + 0.003, bZ - 0.008, bRx - Math.PI / 2));

    anziehen(parts.head, [
      [ROT, [kuppel]], [WEISS, punkte], [CREME, [...unterseite, ...lamellen, ...band]],
      [0x3a2a1c, riemen], [MESSING, brilleRahmen], [GLAS, brilleGlas, 0.25],
    ]);

    // --- Latz der Latzhose + Träger + Fellkragen ---
    const latz = [
      box(0.32, 0.26, 0.035, 0, 0.12, -0.226),            // Latz vor den Packtaschen
      box(0.15, 0.09, 0.012, 0, 0.165, -0.248),           // Brusttasche
    ];
    const traeger = [];
    for (const s of [-1, 1]) {
      traeger.push(box(0.05, 0.2, 0.025, s * 0.12, 0.33, -0.2, -0.38, 0, 0));
      traeger.push(box(0.05, 0.025, 0.3, s * 0.12, 0.45, 0.0));
    }
    const knoepfe = [cyl(0.02, 0.02, 0.012, 12, -0.12, 0.235, -0.247, Math.PI / 2), cyl(0.02, 0.02, 0.012, 12, 0.12, 0.235, -0.247, Math.PI / 2)];
    const naht = [box(0.16, 0.008, 0.004, 0, 0.2, -0.255), box(0.3, 0.006, 0.004, 0, 0.0, -0.245)];
    // Mini-Pilz als Anstecker am Latz
    const anstecker = [sph(0.026, 0, 0.17, -0.258, 1, 0.55, 0.6)];
    const ansteckerStiel = [box(0.012, 0.024, 0.006, 0, 0.145, -0.256)];
    const kragen = [ring(0.12, 0.04, 0, 0.45, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.85, 20)];
    anziehen(parts.torso, [
      [BRAUN, [...latz, ...traeger]], [0x4e3420, naht], [MESSING, knoepfe],
      [ROT, anstecker], [WEISS, [...ansteckerStiel, ...kragen]],
    ]);
    // Hosenbeine unten umgekrempelt
    for (const sh of [parts.shinL, parts.shinR]) {
      anziehen(sh, [[0x8a6440, [cyl(0.082, 0.082, 0.035, 14, 0, -0.225, 0)]]]);
    }
    // Schulterpolster mit kleinen Pilzen (nur rechts ein Pilzchen)
    anziehen(parts.armR, [
      [CREME, [cyl(0.014, 0.016, 0.05, 8, 0.02, 0.04, 0.0)]],
      [ROT, [xf(new THREE.SphereGeometry(0.04, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.02, 0.06, 0.0, 0, 0, 0, 1, 0.8, 1)]],
      [WEISS, [sph(0.009, 0.03, 0.09, -0.015, 1, 0.4, 1), sph(0.008, 0.0, 0.085, 0.02, 1, 0.4, 1)]],
    ]);
  },
};

// ============================================================
// 2) Kaktuskumpel – Kaktuskostüm mit Blüte, Gesicht bleibt frei
// ============================================================
const kaktuskumpel = {
  id: 'kaktuskumpel', name: 'Kaktuskumpel', rarity: 'uncommon',
  desc: 'Stachelig von außen, ein Schatz von innen.',
  look: { jacket: 0x4fa03c, pants: 0x3f8034, skin: 0xf1c8a0, hair: 0x3f8034, scarf: 0xf3c64a, leather: 0xc4733f, leatherDark: 0x7a4426, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const GRUEN = 0x4fa03c, GRUEN_D = 0x3a7f2e, STACHEL = 0xf5ecc4, ROSA = 0xf26ba0, ROSA_H = 0xff9cc4, GELB = 0xffd23a, TON = 0xc4673a, TON_H = 0xd9804e;

    // --- Haube: Kuppel oben + Seitenteile mit Gesichtsöffnung ---
    const cx = 0, cy = 0.19, cz = 0.012, R = 0.142;
    const offen = 0.95; // halbe Öffnungsbreite (rad) um -Z
    const oben = xf(new THREE.SphereGeometry(R, 24, 6, 0, Math.PI * 2, 0, 0.92), cx, cy, cz, 0, 0, 0, 1, 1.12, 1.08);
    const seite = xf(new THREE.SphereGeometry(R, 22, 8, Math.PI * 1.5 + offen, Math.PI * 2 - 2 * offen, 0.92, 1.42), cx, cy, cz, 0, 0, 0, 1, 1.12, 1.08);
    // Wulst um die Gesichtsöffnung: glatter Bogen über Stirn und Wangen
    const wulst = [xf(new THREE.TorusGeometry(0.112, 0.02, 6, 20, Math.PI * 1.32), 0, 0.165, -0.085, -0.38, 0, -Math.PI * 0.16)];
    // Rippen (senkrechte Wülste) und Stacheln
    const rippen = [], stacheln = [];
    const nR = 8;
    for (let i = 0; i < nR; i++) {
      const a = Math.PI * 1.5 + offen + 0.18 + i * ((Math.PI * 2 - 2 * offen - 0.36) / (nR - 1));
      const dx = Math.cos(a), dz = Math.sin(a);
      for (let j = 0; j < 4; j++) {
        const th = 0.3 + j * 0.42;
        const px = R * dx * Math.sin(th), py = R * 1.12 * Math.cos(th), pz = R * 1.08 * dz * Math.sin(th);
        rippen.push(sph(0.03, cx + px, cy + py, cz + pz, 0.7, 1.4, 0.7, 8, 6));
        if (j % 2 === i % 2) {
          const n = new THREE.Vector3(px, py, pz).normalize();
          const g = new THREE.ConeGeometry(0.007, 0.045, 4);
          g.translate(0, 0.022, 0);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
          g.translate(cx + px * 1.18, cy + py * 1.18, cz + pz * 1.18);
          stacheln.push(g);
        }
      }
    }
    // Blüte oben: fünf Blätter + Mitte
    const blatt = [], blattH = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      blatt.push(xf(new THREE.SphereGeometry(0.04, 10, 6), 0.045 * Math.cos(a), 0.36, 0.012 + 0.045 * Math.sin(a), 0, -a, 0.45, 1.25, 0.35, 0.7));
      blattH.push(xf(new THREE.SphereGeometry(0.025, 8, 5), 0.03 * Math.cos(a + 0.5), 0.375, 0.012 + 0.03 * Math.sin(a + 0.5), 0, -a - 0.5, 0.5, 1.2, 0.35, 0.7));
    }
    const mitte = [sph(0.025, 0, 0.38, 0.012, 1, 0.6, 1)];
    // Blüten-Stängel-Ansatz
    const knospe = [cyl(0.03, 0.045, 0.04, 10, 0, 0.34, 0.012)];
    // Wangen-Rouge für extra Freundlichkeit
    const backen = [sph(0.016, -0.06, 0.13, -0.094, 1, 0.7, 0.4), sph(0.016, 0.06, 0.13, -0.094, 1, 0.7, 0.4)];
    // fröhliches Lächeln über dem Mund
    const laecheln = [xf(new THREE.TorusGeometry(0.026, 0.0035, 4, 10, Math.PI * 0.8), 0, 0.122, -0.118, 0, 0, Math.PI * 1.1)];
    anziehen(parts.head, [
      [GRUEN, [oben, seite, ...knospe]], [GRUEN_D, [...rippen, ...wulst]], [STACHEL, stacheln],
      [ROSA, blatt], [ROSA_H, [...blattH, ...backen]], [GELB, mitte], [0x5a2a22, laecheln],
    ]);

    // --- Oberkörper: Rippen vorne, Stacheln, Kaktusarm am Rücken, Blumentopf-Gürtel ---
    const tRippen = [], tStacheln = [];
    const stachel = (x, y, z, nx, ny, nz, len = 0.04) => {
      const g = new THREE.ConeGeometry(0.006, len, 4);
      g.translate(0, len / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, ny, nz).normalize()));
      g.translate(x, y, z);
      return g;
    };
    for (const s of [-1, 1]) {
      // Schulterwülste
      tRippen.push(sph(0.085, s * 0.2, 0.41, 0, 1, 0.75, 1, 12, 8));
      tStacheln.push(stachel(s * 0.22, 0.47, -0.02, s * 0.3, 1, -0.2), stachel(s * 0.27, 0.43, 0.03, 1 * s, 0.5, 0.2), stachel(s * 0.18, 0.46, 0.05, s * 0.1, 1, 0.4));
    }
    // Kaktus-Seitenarm, der hinter dem Rucksack nach oben ragt (links)
    const ast = [
      cyl(0.05, 0.05, 0.16, 12, -0.27, 0.3, 0.25, 0, 0, Math.PI / 2),
      sph(0.05, -0.35, 0.3, 0.25, 1, 1, 1, 12, 8),
      cyl(0.05, 0.05, 0.26, 12, -0.35, 0.43, 0.25),
      sph(0.05, -0.35, 0.56, 0.25, 1, 1, 1, 12, 8),
    ];
    const ast2 = [
      cyl(0.04, 0.04, 0.12, 12, 0.25, 0.2, 0.25, 0, 0, Math.PI / 2),
      sph(0.04, 0.31, 0.2, 0.25, 1, 1, 1, 12, 8),
      cyl(0.04, 0.04, 0.16, 12, 0.31, 0.28, 0.25),
      sph(0.04, 0.31, 0.36, 0.25, 1, 1, 1, 12, 8),
    ];
    for (let i = 0; i < 5; i++) {
      const y = 0.34 + i * 0.05;
      tStacheln.push(stachel(-0.4, y, 0.25, -1, 0.2, 0), stachel(-0.35, y + 0.02, 0.3, 0, 0.2, 1));
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.24 + i * 0.05;
      tStacheln.push(stachel(0.35, y, 0.25, 1, 0.2, 0), stachel(0.31, y + 0.02, 0.29, 0, 0.2, 1));
    }
    const tBluete = [];
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      tBluete.push(xf(new THREE.SphereGeometry(0.025, 8, 5), -0.35 + 0.025 * Math.cos(a), 0.615, 0.25 + 0.025 * Math.sin(a), 0, -a, 0.5, 1.2, 0.4, 0.7));
    }
    // Brust: Stacheln auf der Weste vorne
    for (let i = 0; i < 6; i++) {
      const x = -0.12 + (i % 3) * 0.12, y = 0.06 + Math.floor(i / 3) * 0.24;
      tStacheln.push(stachel(x, y, -0.2, 0, 0.3, -1, 0.03));
    }
    anziehen(parts.torso, [
      [GRUEN, [...ast, ...ast2]], [GRUEN_D, tRippen], [STACHEL, tStacheln],
      [ROSA, tBluete], [GELB, [sph(0.014, -0.35, 0.625, 0.25)]],
    ]);
    // Blumentopf als Gürtel
    anziehen(parts.hips, [
      [TON, [xf(new THREE.CylinderGeometry(0.205, 0.18, 0.13, 24, 1, true), 0, -0.04, 0, 0, 0, 0, 1, 1, 0.82)]],
      [TON_H, [xf(new THREE.TorusGeometry(0.205, 0.022, 6, 24), 0, 0.03, 0, Math.PI / 2, 0, 0, 1, 0.82, 1)]],
    ]);
    // Arme: Rippenringe und Stacheln
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const st = [];
      for (let i = 0; i < 4; i++) {
        const y = -0.05 - i * 0.06, a = i * 1.7;
        st.push(stachel(s * 0.06 * Math.abs(Math.cos(a)) + s * 0.01, y, 0.06 * Math.sin(a), s * Math.abs(Math.cos(a)) + s * 0.3, 0.2, Math.sin(a), 0.03));
      }
      anziehen(arm, [[STACHEL, st]]);
    }
    for (const sh of [parts.shinL, parts.shinR]) {
      const st = [];
      for (let i = 0; i < 3; i++) st.push(stachel(0, -0.05 - i * 0.06, -0.07, 0, 0.2, -1, 0.025));
      anziehen(sh, [[STACHEL, st]]);
    }
  },
};

// ============================================================
// 3) Blechwanderer – Retro-Blechroboter mit Leuchtaugen
// ============================================================
const blechwanderer = {
  id: 'blechwanderer', name: 'Blechwanderer', rarity: 'epic',
  desc: 'Aus Keksdosen und Mut zusammengeschraubt – tickt aber richtig.',
  look: { jacket: 0x9fb0b8, pants: 0x6d7f89, skin: 0xb9c6cc, hair: 0x6d7f89, scarf: 0x22c3bb, leather: 0x4b5a63, leatherDark: 0x2a3238, cap: 0x9fb0b8, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const BLECH = 0xa9b9c1, BLECH_D = 0x6f818b, TUERKIS = 0x1fc8bf, TUERKIS_L = 0x6ff7ee, NIETE = 0xd9e2e6, DUNKEL = 0x26303a, ROT = 0xff4a3a, GELB = 0xffcf3a, GRUEN = 0x5cff6a, KUPFER = 0xc9773e;

    // --- Kastenkopf ---
    const kopf = [box(0.27, 0.25, 0.26, 0, 0.175, 0.005)];
    const kopfDunkel = [
      box(0.22, 0.045, 0.012, 0, 0.088, -0.128),        // Mundschlitz-Rahmen
      cyl(0.03, 0.03, 0.03, 16, -0.142, 0.18, 0.005, 0, 0, Math.PI / 2), // Ohrbolzen
      cyl(0.03, 0.03, 0.03, 16, 0.142, 0.18, 0.005, 0, 0, Math.PI / 2),
    ];
    const kopfTuerkis = [
      box(0.28, 0.03, 0.27, 0, 0.305, 0.005),            // Deckelrand
      box(0.12, 0.022, 0.12, 0, 0.33, 0.005),             // Deckelaufsatz
      box(0.04, 0.04, 0.04, -0.1, 0.03, -0.11), box(0.04, 0.04, 0.04, 0.1, 0.03, -0.11),
      cyl(0.045, 0.045, 0.016, 18, -0.165, 0.18, 0.005, 0, 0, Math.PI / 2), // Ohrscheiben
      cyl(0.045, 0.045, 0.016, 18, 0.165, 0.18, 0.005, 0, 0, Math.PI / 2),
    ];
    const augenRing = [], augen = [], pupille = [], nieten = [], grill = [];
    for (const s of [-1, 1]) {
      augenRing.push(ring(0.047, 0.012, s * 0.058, 0.19, -0.13, 0, 0, 0, 1, 1, 1, 20));
      augenRing.push(cyl(0.048, 0.048, 0.012, 20, s * 0.058, 0.19, -0.127, Math.PI / 2));
      augen.push(cyl(0.038, 0.038, 0.01, 20, s * 0.058, 0.19, -0.135, Math.PI / 2));
      pupille.push(cyl(0.013, 0.013, 0.01, 12, s * 0.058, 0.19, -0.141, Math.PI / 2));
      // Augenbrauen-Bleche
      kopfDunkel.push(box(0.07, 0.014, 0.014, s * 0.058, 0.255, -0.132, 0, 0, s * -0.12));
      // Ohr-Antennchen
      kopfTuerkis.push(cyl(0.006, 0.006, 0.07, 6, s * 0.18, 0.22, 0.005, 0, 0, s * -0.6));
    }
    for (let i = 0; i < 7; i++) grill.push(box(0.012, 0.03, 0.008, -0.075 + i * 0.025, 0.088, -0.136));
    // Nieten an den Kanten der Vorderseite und Seiten
    for (const [x, y] of [[-0.12, 0.285], [0.12, 0.285], [-0.12, 0.065], [0.12, 0.065], [0, 0.285]]) nieten.push(sph(0.009, x, y, -0.13, 1, 1, 0.6, 8, 5));
    for (const s of [-1, 1]) for (const [y, z] of [[0.285, -0.1], [0.285, 0.11], [0.065, -0.1], [0.065, 0.11]]) nieten.push(sph(0.009, s * 0.136, y, z, 0.6, 1, 1, 8, 5));
    // Antenne mit Leuchtkugel und Feder-Windungen
    const antenne = [cyl(0.007, 0.007, 0.13, 6, 0.04, 0.41, 0.005)];
    const feder = [];
    for (let i = 0; i < 4; i++) feder.push(ring(0.014, 0.004, 0.04, 0.355 + i * 0.016, 0.005, Math.PI / 2, 0, 0, 1, 1, 1, 8, 3));
    anziehen(parts.head, [
      [BLECH, kopf], [DUNKEL, [...kopfDunkel, ...pupille]], [TUERKIS, kopfTuerkis],
      [BLECH_D, [...augenRing, ...grill, ...feder]], [NIETE, [...nieten, ...antenne]],
      [TUERKIS_L, augen, 1.4], [ROT, [sph(0.026, 0.04, 0.49, 0.005)], 1.2],
    ]);

    // --- Oberkörper: Brustplatte mit Lämpchen, Schulterkessel, Rückenschlot ---
    const platte = [box(0.31, 0.27, 0.04, 0, 0.22, -0.215)];
    const plattenRand = [box(0.33, 0.02, 0.045, 0, 0.36, -0.215), box(0.33, 0.02, 0.045, 0, 0.08, -0.215)];
    const anzeige = [box(0.2, 0.08, 0.01, 0, 0.27, -0.238)];
    const lampenFassung = [], lRot = [], lGelb = [], lGruen = [], tNieten = [];
    [[-0.07, ROT], [0, GELB], [0.07, GRUEN]].forEach(([x, c]) => {
      lampenFassung.push(cyl(0.022, 0.022, 0.012, 14, x, 0.27, -0.243, Math.PI / 2));
      const g = sph(0.016, x, 0.27, -0.25, 1, 1, 0.7, 12, 8);
      (c === ROT ? lRot : c === GELB ? lGelb : lGruen).push(g);
    });
    // Rundinstrument mit Zeiger
    const instrument = [cyl(0.04, 0.04, 0.012, 20, -0.07, 0.165, -0.24, Math.PI / 2)];
    const zifferblatt = [cyl(0.032, 0.032, 0.006, 20, -0.07, 0.165, -0.247, Math.PI / 2)];
    const zeiger = [box(0.004, 0.03, 0.004, -0.064, 0.172, -0.252, 0, 0, -0.5)];
    // Drehknöpfe
    const knoepfe = [cyl(0.018, 0.018, 0.02, 12, 0.05, 0.165, -0.243, Math.PI / 2), cyl(0.018, 0.018, 0.02, 12, 0.1, 0.165, -0.243, Math.PI / 2)];
    for (const x of [-0.14, 0.14]) for (const y of [0.11, 0.33]) tNieten.push(sph(0.01, x, y, -0.237, 1, 1, 0.6, 8, 5));
    // Schulterkessel
    const kessel = [], kesselRing = [];
    for (const s of [-1, 1]) {
      kessel.push(xf(new THREE.SphereGeometry(0.11, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), s * 0.23, 0.39, 0, 0, 0, s * -0.35, 1, 0.75, 1));
      kesselRing.push(ring(0.108, 0.014, s * 0.23, 0.39, 0, Math.PI / 2, 0, s * -0.35, 1, 1, 0.75, 20));
      for (let k = 0; k < 3; k++) tNieten.push(sph(0.011, s * (0.25 + k * 0.025), 0.44 - k * 0.025 + 0.02, -0.06 + k * 0.06, 1, 1, 1, 8, 5));
    }
    // Rückenschlot über dem Rucksack (leicht seitlich), Kupfer
    const schlot = [cyl(0.035, 0.03, 0.22, 14, 0.13, 0.5, 0.23), cyl(0.045, 0.035, 0.03, 14, 0.13, 0.62, 0.23)];
    const schlotTuerkis = [ring(0.036, 0.008, 0.13, 0.45, 0.23), ring(0.036, 0.008, 0.13, 0.53, 0.23)];
    // Aufziehschlüssel hinten am Rucksack
    const schluessel = [
      cyl(0.012, 0.012, 0.08, 8, -0.05, 0.22, 0.33, Math.PI / 2),
      xf(new THREE.TorusGeometry(0.045, 0.012, 6, 14), -0.095, 0.22, 0.37, 0, Math.PI / 2, 0),
      xf(new THREE.TorusGeometry(0.045, 0.012, 6, 14), -0.005, 0.22, 0.37, 0, Math.PI / 2, 0),
    ];
    anziehen(parts.torso, [
      [BLECH, [...platte, ...kessel]], [BLECH_D, [...plattenRand, ...instrument, ...kesselRing]],
      [DUNKEL, [...anzeige, ...lampenFassung, ...zeiger]], [NIETE, [...tNieten, ...zifferblatt]],
      [TUERKIS, [...knoepfe, ...schlotTuerkis, cyl(0.03, 0.03, 0.006, 12, 0.13, 0.636, 0.23)]], [KUPFER, [...schlot, ...schluessel]],
      [ROT, lRot, 1.2], [GELB, lGelb, 1.0], [GRUEN, lGruen, 1.0],
    ]);
    // Hüfte: Blechrock-Ring
    anziehen(parts.hips, [
      [BLECH_D, [xf(new THREE.CylinderGeometry(0.19, 0.205, 0.07, 22, 1, true), 0, -0.07, 0, 0, 0, 0, 1, 1, 0.82),
        xf(new THREE.TorusGeometry(0.19, 0.012, 4, 22), 0, -0.035, 0, Math.PI / 2, 0, 0, 1, 0.82, 1)]],
    ]);
    // Arme: Faltenschlauch-Ringe; Beine: Kniescheiben
    for (const arm of [parts.armL, parts.armR]) {
      const r = [];
      for (let i = 0; i < 4; i++) r.push(ring(0.066, 0.012, 0, -0.08 - i * 0.045, 0, Math.PI / 2, 0, 0, 1, 1, 1, 12, 4));
      anziehen(arm, [[BLECH_D, r]]);
    }
    for (const fa of [parts.foreArmL, parts.foreArmR]) {
      anziehen(fa, [[TUERKIS, [ring(0.058, 0.012, 0, -0.19, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14)]]]);
    }
    for (const sh of [parts.shinL, parts.shinR]) {
      anziehen(sh, [[BLECH, [cyl(0.055, 0.055, 0.03, 16, 0, 0.0, -0.06, Math.PI / 2)]],
        [TUERKIS, [ring(0.08, 0.012, 0, -0.27, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16), sph(0.014, 0, 0, -0.078, 1, 1, 0.6, 8, 5)]]]);
    }
  },
};

// ============================================================
// 4) Pfadfinderin – Startskin: Feldmütze, Halstuch, Zopf
// ============================================================
const pfadfinderin = {
  id: 'pfadfinderin', name: 'Pfadfinderin', rarity: 'common',
  desc: 'Kennt jeden Pfad – und hat immer ein Pflaster dabei.',
  look: { jacket: 0xd6bd86, pants: 0x5d6b45, skin: 0xf0c49c, hair: 0xa0522d, scarf: 0xd8492e, cap: 0x4e6a3c, leather: 0x7a4e2c, leatherDark: 0x3e2a1c, headStyle: 2 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const HAAR = 0xa0522d, HAAR_D = 0x7e3e22, GOLD = 0xe0b84a, TUCH = 0xd8492e, TUCH_D = 0xb53a22, GRUEN = 0x3f8a3a, BAND = 0xf2d24a;

    // --- Zopf: geflochtene Glieder vom Hinterkopf schräg nach unten ---
    const zopf = [], zopfD = [];
    const start = new THREE.Vector3(0, 0.19, 0.105), ende = new THREE.Vector3(0.02, 0.02, 0.16);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const p = start.clone().lerp(ende, t);
      p.z += Math.sin(t * Math.PI) * 0.035;
      const r = 0.034 - t * 0.01;
      const g = sph(r, p.x + (i % 2 ? 0.008 : -0.008), p.y, p.z, 1, 1.15, 0.9, 10, 7);
      (i % 2 ? zopfD : zopf).push(g);
    }
    const zopfSpitze = [xf(new THREE.ConeGeometry(0.022, 0.06, 8), 0.02, -0.025, 0.165, Math.PI, 0, 0)];
    // Seitliche Strähnen und Pony unter der Mütze
    const straehnen = [
      sph(0.03, -0.085, 0.17, -0.04, 0.5, 1.4, 1),
      sph(0.03, 0.085, 0.17, -0.04, 0.5, 1.4, 1),
      sph(0.06, 0, 0.205, -0.06, 1.25, 0.38, 0.75),
    ];
    // Haarband
    const band = [ring(0.023, 0.009, 0.015, 0.03, 0.158, Math.PI / 2 - 0.3, 0, 0, 1, 1, 1, 12)];
    // Mützenabzeichen: goldene Scheibe mit grünem Blatt
    const abzeichen = [cyl(0.022, 0.022, 0.008, 18, 0, 0.245, -0.12, Math.PI / 2 - 0.2)];
    const blatt = [xf(new THREE.SphereGeometry(0.012, 10, 6), 0, 0.246, -0.126, -0.2, 0, 0.6, 0.55, 1.1, 0.35)];
    anziehen(parts.head, [
      [HAAR, [...zopf, ...straehnen]], [HAAR_D, [...zopfD, ...zopfSpitze]], [BAND, band],
      [GOLD, abzeichen], [GRUEN, blatt],
    ]);

    // --- Halstuch: Dreieckstuch mit Knoten-Ring (Lederknoten) ---
    const tuch = [
      xf(new THREE.ConeGeometry(0.1, 0.17, 3), 0, 0.37, -0.19, Math.PI + 0.25, Math.PI / 2, 0, 1, 1, 0.18),
      ring(0.11, 0.03, 0, 0.465, -0.01, Math.PI / 2, 0, 0, 1, 1, 0.85, 18),
    ];
    // kurze, flache Zipfel unter dem Knoten
    const zipfel = [
      box(0.03, 0.06, 0.008, -0.016, 0.36, -0.218, -0.2, 0, 0.22),
      box(0.03, 0.06, 0.008, 0.016, 0.36, -0.218, -0.2, 0, -0.22),
    ];
    const knoten = [cyl(0.022, 0.022, 0.03, 12, 0, 0.4, -0.212, 0.25)];
    // Abzeichen am Ärmel/Brust: kleine Aufnäher
    const aufnaeher = [box(0.05, 0.04, 0.008, 0.085, 0.28, -0.143)];
    const aufnaeherRand = [box(0.058, 0.048, 0.005, 0.085, 0.28, -0.14)];
    // Kompass am Brustgurt
    const kompass = [cyl(0.022, 0.022, 0.012, 16, -0.1, 0.22, -0.18, Math.PI / 2)];
    const kompassGlas = [cyl(0.017, 0.017, 0.004, 16, -0.1, 0.22, -0.187, Math.PI / 2)];
    anziehen(parts.torso, [
      [TUCH, tuch], [TUCH_D, zipfel], [0x7a4e2c, knoten],
      [GRUEN, [...aufnaeher]], [GOLD, [...aufnaeherRand, ...kompass]], [0xf4efe2, kompassGlas],
    ]);
    // Ärmelabzeichen (links)
    anziehen(parts.armL, [[TUCH, [cyl(0.022, 0.022, 0.006, 14, -0.07, -0.07, -0.01, 0, 0, Math.PI / 2)]]]);
    // Kniestrümpfe (umgeschlagen)
    for (const sh of [parts.shinL, parts.shinR]) {
      anziehen(sh, [[0xe9e2cf, [cyl(0.074, 0.074, 0.03, 16, 0, -0.235, 0)]], [TUCH, [cyl(0.075, 0.075, 0.01, 16, 0, -0.218, 0)]]]);
    }
  },
};

export const SKINS = [pilzpilot, kaktuskumpel, blechwanderer, pfadfinderin];

// ---------- Vorschauen (Vorderansicht) ----------
const ansicht = (ctx, skin, ry = Math.PI) => { const r = buildSkinnedPlayer(ctx, skin); r.rotation.y = ry; return r; };
export function vorschauPilzpilot(ctx) { return ansicht(ctx, SKINS[0]); }
export function vorschauKaktuskumpel(ctx) { return ansicht(ctx, SKINS[1]); }
export function vorschauBlechwanderer(ctx) { return ansicht(ctx, SKINS[2]); }
export function vorschauPfadfinderin(ctx) { return ansicht(ctx, SKINS[3]); }
