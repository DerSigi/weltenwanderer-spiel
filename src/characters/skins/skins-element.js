// Element-Skins für die Spielfigur: Glutschmied, Frostzacke, Tiefseetaucher, Lichtritter.
// Eigene Entwürfe. Zusatzteile hängen an den Gelenken aus player.js (Blick nach -Z, rechts = +X).
import { buildSkinnedPlayer } from './apply.js';

// ------------------------------------------------------------------
// Werkzeugkasten: Geometrie-Helfer und Anhängen je Farbe (ein Mesh pro Farbe und Gelenk)
// ------------------------------------------------------------------
function werkzeug(THREE, toon, mesh) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    Q.setFromEuler(E.set(rx, ry, rz)); M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz)); g.applyMatrix4(M); return g;
  };
  const box = (w, h, d, ...a) => xf(new THREE.BoxGeometry(w, h, d), ...a);
  // Zylinder entlang Y, danach gedreht
  const cyl = (rt, rb, h, seg, ...a) => xf(new THREE.CylinderGeometry(rt, rb, h, seg), ...a);
  const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) => xf(new THREE.SphereGeometry(r, ws, hs), x, y, z, 0, 0, 0, sx, sy, sz);
  const cone = (r, h, seg, ...a) => xf(new THREE.ConeGeometry(r, h, seg), ...a);
  const torus = (R, r, rs, ts, ...a) => xf(new THREE.TorusGeometry(R, r, rs, ts), ...a);
  // Kristall: Doppelspitze (Sockel + Spitze) aus Pfad-Punkt p in Richtung (dx,dy,dz)
  const richte = (g, x, y, z, dx, dy, dz) => {
    const d = new THREE.Vector3(dx, dy, dz).normalize();
    Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    M.compose(P.set(x, y, z), Q, S.set(1, 1, 1)); g.applyMatrix4(M); return g;
  };
  // Zacke: Kegel mit Basis in (x,y,z), zeigt in Richtung d
  const zacke = (r, h, seg, x, y, z, dx, dy, dz) => richte(xf(new THREE.ConeGeometry(r, h, seg), 0, h / 2), x, y, z, dx, dy, dz);
  // Schlauch entlang Punkten
  const rohr = (pts, r, seg = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 6, false);
  // Stern-Platte (flach, Normale -Z)
  const stern = (n, ra, ri, dicke, x, y, z, rz = 0) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? ri : ra;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return xf(new THREE.ExtrudeGeometry(sh, { depth: dicke, bevelEnabled: false }), x, y, z, 0, 0, rz);
  };
  function merge(geos) {
    let n = 0;
    const list = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; if (!ng.attributes.normal) ng.computeVertexNormals(); n += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // liste: [[farbe, [geos], leuchtet?, extraOpts?], …]
  function anh(pivot, liste) {
    for (const [farbe, geos, glow, opts] of liste) {
      if (!geos.length) continue;
      const mat = glow ? toon(farbe, { emissive: farbe, emissiveIntensity: 0.8 }) : toon(farbe, opts || {});
      pivot.add(mesh(merge(geos), mat));
    }
  }
  return { xf, box, cyl, sph, cone, torus, zacke, rohr, stern, anh };
}

// ------------------------------------------------------------------
// 1) Glutschmied
// ------------------------------------------------------------------
const glutschmied = {
  id: 'glutschmied', name: 'Glutschmied', rarity: 'rare',
  desc: 'Wo er hinschlägt, singt das Eisen – und die Funken fliegen bis in die Wolken.',
  look: { jacket: 0xb84a2c, pants: 0x3b3a42, skin: 0xd9a07a, hair: 0x2a1d16, scarf: 0xf0a03a, cap: 0x5b3a22, leather: 0x6e4424, leatherDark: 0x2c221d, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { box, cyl, sph, torus, stern, anh, xf } = werkzeug(THREE, toon, mesh);
    const schuerze = 0x8a5a32, schuerzeDunkel = 0x5a3820, eisen = 0x4a4c52, glut = 0xff7a1a, glas = 0x2a6a5a, messing = 0xc58a3a;

    // Kopf: Schweißerkappe mit Nackenschutz und hochgeklappter Brille
    const kappe = [
      xf(new THREE.SphereGeometry(0.104, 18, 10, 0, Math.PI * 2, 0, 1.75), 0, 0.2, 0.012, 0, 0, 0, 1, 0.95, 1.12),
      xf(new THREE.CylinderGeometry(0.11, 0.125, 0.11, 18, 1, true, -1.9, 3.8), 0, 0.15, 0.03, 0, 0, 0, 1, 1, 1.1), // Nackenschutz
    ];
    const kappenRand = [torus(0.104, 0.012, 6, 22, 0, 0.215, 0.012, Math.PI / 2, 0, 0, 1, 1.12, 1)];
    const brilleRahmen = [box(0.17, 0.022, 0.02, 0, 0.265, -0.085, -0.5)];
    const brilleGlas = [];
    for (const s of [-1, 1]) {
      brilleRahmen.push(cyl(0.034, 0.034, 0.03, 14, s * 0.045, 0.268, -0.09, Math.PI / 2 - 0.5, 0, 0));
      brilleGlas.push(cyl(0.026, 0.026, 0.032, 14, s * 0.045, 0.27, -0.094, Math.PI / 2 - 0.5, 0, 0));
    }
    anh(parts.head, [[parts.head ? 0x5b3a22 : 0, kappe], [0x3a2616, kappenRand], [messing, brilleRahmen], [glas, brilleGlas, true]]);

    // Oberkörper: Lederschürze mit Nackenriemen, Funken-Emblem, Schulter-Lederpolster links
    // gewölbtes Schürzenblatt vor Weste und Taschen
    const latz = (w, h, y, z) => xf(new THREE.CylinderGeometry(0.5, 0.5, h, 12, 1, true, Math.PI - w, w * 2), 0, y, z + 0.5);
    const sch = [latz(0.33, 0.34, 0.16, -0.225), latz(0.23, 0.13, 0.385, -0.205)];
    const naht = [box(0.34, 0.022, 0.026, 0, -0.01, -0.22), box(0.022, 0.34, 0.026, -0.16, 0.16, -0.2), box(0.022, 0.34, 0.026, 0.16, 0.16, -0.2),
      box(0.24, 0.022, 0.026, 0, 0.45, -0.2)];
    for (const s of [-1, 1]) naht.push(xf(new THREE.TorusGeometry(0.11, 0.012, 4, 10, Math.PI * 0.55), s * 0.0, 0.47, -0.08, 0, s > 0 ? 0 : Math.PI, Math.PI * 0.05)); // Nackenriemen
    const nieten = [];
    for (const [x, y, z] of [[-0.1, 0.43, -0.205], [0.1, 0.43, -0.205], [-0.15, 0.0, -0.205], [0.15, 0.0, -0.205]]) nieten.push(sph(0.013, x, y, z, 1, 1, 0.6, 8, 6));
    const emblem = [stern(8, 0.065, 0.024, 0.012, 0, 0.25, -0.245)];
    const emblemKern = [sph(0.024, 0, 0.25, -0.248, 1, 1, 0.5, 10, 6)];
    // Großer Schmiedehammer schräg über dem Rucksack (Kopf ragt über die rechte Schulter)
    const neig = -0.55;
    const hStiel = [cyl(0.018, 0.022, 0.72, 8, 0.0, 0.3, 0.34, 0, 0, neig)];
    const hx = -Math.sin(neig) * 0.36, hy = 0.3 + Math.cos(neig) * 0.36;
    const zange = [box(0.08, 0.075, 0.2, hx, hy, 0.34, 0, 0, neig), box(0.09, 0.09, 0.03, hx, hy, 0.25, 0, 0, neig), box(0.085, 0.02, 0.21, hx - Math.sin(neig) * 0.045, hy + Math.cos(neig) * 0.045, 0.34, 0, 0, neig)];
    anh(parts.torso, [[schuerze, sch], [schuerzeDunkel, naht], [messing, nieten], [glut, [...emblem], true], [0xffe08a, emblemKern, true], [eisen, zange], [0x7a5230, hStiel]]);

    // Hüfte: unterer Schürzenteil und Hammer am Gürtel
    const unten = [xf(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12, 1, true, Math.PI - 0.34, 0.68), 0, -0.15, -0.21 + 0.5)];
    const untenRand = [box(0.34, 0.025, 0.026, 0, -0.33, -0.21), box(0.12, 0.08, 0.02, 0.07, -0.08, -0.215)];
    const stiel = [cyl(0.014, 0.016, 0.36, 8, 0.205, -0.12, 0.02)];
    const kopf = [box(0.06, 0.06, 0.15, 0.205, 0.07, 0.02), box(0.065, 0.065, 0.03, 0.205, 0.07, -0.06)];
    anh(parts.hips, [[schuerze, unten], [schuerzeDunkel, untenRand], [0x7a5230, stiel], [eisen, kopf]]);

    // Schulterpolster links (Lederkappe mit Nieten), Handschuhe mit glühenden Nieten
    const pad = [xf(new THREE.SphereGeometry(0.095, 14, 8, 0, Math.PI * 2, 0, 1.3), 0, 0.0, 0, 0, 0, 0, 1.05, 0.8, 1.0)];
    const padRand = [torus(0.093, 0.01, 5, 18, 0, -0.005, 0, Math.PI / 2, 0, 0, 1.05, 1, 1)];
    anh(parts.armL, [[0x6e4424, pad], [0x3a2616, padRand]]);
    for (const fa of [parts.foreArmL, parts.foreArmR]) {
      const stulpe = [cyl(0.074, 0.06, 0.13, 14, 0, -0.17, 0)];
      const ring = [torus(0.074, 0.01, 5, 16, 0, -0.105, 0, Math.PI / 2, 0, 0)];
      const glutNieten = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        glutNieten.push(sph(0.011, Math.sin(a) * 0.072, -0.14, Math.cos(a) * 0.072, 1, 1, 1, 8, 6));
        glutNieten.push(sph(0.009, Math.sin(a + 0.5) * 0.064, -0.2, Math.cos(a + 0.5) * 0.064, 1, 1, 1, 8, 6));
      }
      anh(fa, [[0x4a2e1a, stulpe], [0x2c1d14, ring], [glut, glutNieten, true]]);
    }
    // Stahlkappen an den Stiefeln
    for (const f of [parts.footL, parts.footR]) anh(f, [[eisen, [sph(0.06, 0, -0.03, -0.155, 1.05, 0.75, 1.0, 12, 6)]]]);
  },
};

// ------------------------------------------------------------------
// 2) Frostzacke
// ------------------------------------------------------------------
const frostzacke = {
  id: 'frostzacke', name: 'Frostzacke', rarity: 'epic',
  desc: 'Aus dem ewigen Gletscher gebrochen – wer sie berührt, hört das Eis knistern.',
  look: { jacket: 0xeaf4fb, pants: 0x3a6db5, skin: 0xe9c9b0, hair: 0xdff3ff, scarf: 0x7fd8ff, cap: 0xdff3ff, leather: 0x5c8cc4, leatherDark: 0x26406e, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, cyl, sph, torus, zacke, anh } = werkzeug(THREE, toon, mesh);
    const eis = 0x9fdcff, eisDunkel = 0x5fb0e8, eisHell = 0xd8f4ff, spitze = 0xa8ecff;

    // Kopf: Kristallkrone auf einem Eisreif
    const reif = [torus(0.098, 0.018, 6, 26, 0, 0.225, 0.008, Math.PI / 2, 0, 0, 1, 1.15, 1)];
    const krone = [], kroneDunkel = [], kroneSp = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2; // 0 = vorne
      const vorn = Math.cos(a);
      const x = Math.sin(a) * 0.1, z = -Math.cos(a) * 0.115;
      const h = 0.09 + 0.08 * Math.max(0, vorn) + (i % 2 ? 0.0 : 0.035);
      const g = zacke(0.026, h, 4, x, 0.225, z, Math.sin(a) * 0.35, 1, -Math.cos(a) * 0.35);
      (i % 2 ? kroneDunkel : krone).push(g);
      kroneSp.push(zacke(0.01, 0.04, 4, x + Math.sin(a) * 0.35 * h * 0.83, 0.225 + h * 0.83, z - Math.cos(a) * 0.35 * h * 0.83, Math.sin(a) * 0.35, 1, -Math.cos(a) * 0.35));
    }
    // Stirnjuwel
    const juwel = [xf(new THREE.OctahedronGeometry(0.024), 0, 0.225, -0.128, 0, 0, 0, 0.8, 1.2, 0.5)];
    anh(parts.head, [[eisHell, reif], [eis, krone], [eisDunkel, kroneDunkel], [spitze, [...kroneSp, ...juwel], true]]);

    // Schultern: Zackenbündel
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const platte = [xf(new THREE.DodecahedronGeometry(0.09, 0), 0, 0.01, 0, 0, 0, 0, 1.1, 0.6, 1.05)];
      const z1 = [
        zacke(0.04, 0.2, 5, s * 0.03, 0.04, 0.0, s * 0.45, 1, 0.1),
        zacke(0.032, 0.15, 5, s * 0.05, 0.03, -0.045, s * 0.8, 0.8, -0.3),
        zacke(0.03, 0.14, 5, s * 0.04, 0.03, 0.05, s * 0.7, 0.7, 0.5),
      ];
      const z2 = [zacke(0.026, 0.1, 5, s * 0.08, 0.0, 0.0, s * 1, 0.25, 0)];
      const sp = [
        zacke(0.012, 0.05, 5, s * 0.03 + s * 0.45 * 0.18 / 1.1, 0.04 + 0.18 / 1.1, 0.0 + 0.1 * 0.18 / 1.1, s * 0.45, 1, 0.1),
      ];
      anh(arm, [[eisHell, platte], [eis, [...z1, ...z2]], [spitze, sp, true]]);
    }

    // Oberkörper: facettierter Eis-Brustpanzer, Rückenzacken hinter dem Rucksack
    const brust = [xf(new THREE.IcosahedronGeometry(0.15, 0), 0, 0.28, -0.19, 0, 0, 0, 1.05, 1.0, 0.3)];
    const brustSteg = [box(0.24, 0.03, 0.03, 0, 0.12, -0.19), box(0.03, 0.1, 0.03, 0, 0.07, -0.19)];
    const herz = [xf(new THREE.OctahedronGeometry(0.045), 0, 0.28, -0.235, 0, 0, 0, 0.9, 1.3, 0.5)];
    const ruecken = [], rueckenDunkel = [], rueckenSp = [];
    const rz = [[-0.12, 0.42, 0.33, -0.55, 1, 0.35, 0.3, 0.04], [0.12, 0.42, 0.33, 0.55, 1, 0.35, 0.3, 0.04], [0, 0.46, 0.32, 0, 1, 0.3, 0.36, 0.045], [-0.06, 0.44, 0.33, -0.25, 1, 0.45, 0.22, 0.03], [0.06, 0.44, 0.33, 0.25, 1, 0.45, 0.22, 0.03]];
    rz.forEach(([x, y, z, dx, dy, dz, h, r], i) => {
      (i < 3 ? ruecken : rueckenDunkel).push(zacke(r, h, 5, x, y, z, dx, dy, dz));
      const l = Math.hypot(dx, dy, dz), k = (h * 0.8) / l;
      if (i < 3) rueckenSp.push(zacke(r * 0.4, h * 0.25, 5, x + dx * k, y + dy * k, z + dz * k, dx, dy, dz));
    });
    const kragen = [cyl(0.12, 0.14, 0.06, 10, 0, 0.47, 0.0, 0, 0, 0, 1, 1, 0.9)];
    // Schärpe aus Stoff
    anh(parts.torso, [[eis, [...brust, ...ruecken]], [eisHell, [...kragen]], [eisDunkel, [...brustSteg, ...rueckenDunkel]], [spitze, [...herz, ...rueckenSp], true]]);

    // Hüfte: Eisschuppen-Gürtel
    const schuppen = [];
    for (let i = 0; i < 7; i++) {
      const a = ((i - 3) / 7) * Math.PI * 1.1;
      schuppen.push(zacke(0.035, 0.1, 4, Math.sin(a) * 0.17, 0.0, -Math.cos(a) * 0.14, Math.sin(a) * 0.3, -1, -Math.cos(a) * 0.4));
    }
    anh(parts.hips, [[eisDunkel, schuppen], [eisHell, [cyl(0.18, 0.18, 0.04, 14, 0, 0.02, 0, 0, 0, 0, 1, 1, 0.82)]]]);

    // Unterarme: Kristallschienen mit einer Zacke nach hinten
    for (const fa of [parts.foreArmL, parts.foreArmR]) {
      anh(fa, [
        [eis, [xf(new THREE.CylinderGeometry(0.066, 0.058, 0.13, 6), 0, -0.15, 0), zacke(0.025, 0.12, 4, 0, -0.1, 0.05, 0, 0.6, 1)]],
      ]);
    }
    // Knie: Kristallschilde
    for (const sh of [parts.shinL, parts.shinR]) {
      anh(sh, [[eis, [xf(new THREE.OctahedronGeometry(0.06), 0, -0.01, -0.07, 0, 0, 0, 0.9, 1.4, 0.5), zacke(0.022, 0.08, 4, 0, 0.03, -0.075, 0, 1, -0.4)]]]);
    }
    for (const f of [parts.footL, parts.footR]) anh(f, [[eisHell, [sph(0.058, 0, -0.03, -0.155, 1.05, 0.75, 1.0, 10, 6)]]]);
  },
};

// ------------------------------------------------------------------
// 3) Tiefseetaucher
// ------------------------------------------------------------------
const tiefseetaucher = {
  id: 'tiefseetaucher', name: 'Tiefseetaucher', rarity: 'rare',
  desc: 'Zwölf Bolzen, drei Bullaugen und kein bisschen Angst vor der Tiefe.',
  look: { jacket: 0xf2b21f, pants: 0xe8701c, skin: 0xe0ac84, hair: 0x3b2a1e, scarf: 0x2a6f8a, cap: 0xc9922f, leather: 0x3a3f44, leatherDark: 0x1e2226, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, cyl, sph, torus, rohr, anh } = werkzeug(THREE, toon, mesh);
    const messing = 0xd09a35, messingDunkel = 0x9a6a22, glas = 0x7fd0e0, gummi = 0x2a2e33, blei = 0x5a6068, kupfer = 0xb5653a;

    // Kopf: runder Helm mit drei Bullaugen und Ventilen
    const helm = [sph(0.165, 0, 0.165, 0.005, 1, 1.0, 1, 20, 13)];
    const ringe = [], glaeser = [], gitter = [], bolzen = [];
    const auge = (x, y, z, rx, ry, R) => {
      ringe.push(torus(R, 0.02, 8, 20, x, y, z, rx, ry, 0));
      glaeser.push(xf(new THREE.CircleGeometry(R, 18), x, y, z, rx, ry, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const v = new THREE.Vector3(Math.cos(a) * (R + 0.022), Math.sin(a) * (R + 0.022), 0).applyEuler(new THREE.Euler(rx, ry, 0));
        bolzen.push(sph(0.008, x + v.x, y + v.y, z + v.z, 1, 1, 1, 6, 4));
      }
    };
    auge(0, 0.165, -0.16, 0, Math.PI, 0.075);       // vorne (Normale -Z)
    auge(0.155, 0.165, -0.015, 0, Math.PI / 2, 0.05); // rechts
    auge(-0.155, 0.165, -0.015, 0, -Math.PI / 2, 0.05); // links
    auge(0, 0.305, -0.06, -Math.PI / 2 + 0.5, Math.PI, 0.04); // oben vorne
    // Schutzgitter vor dem Frontfenster
    for (const x of [-0.035, 0, 0.035]) gitter.push(box(0.008, 0.15, 0.01, x, 0.165, -0.19));
    // Ventile und Schlauchansatz hinten
    const ventile = [cyl(0.02, 0.02, 0.06, 10, 0.07, 0.27, 0.1, -0.7, 0, 0.4), cyl(0.028, 0.028, 0.05, 10, 0, 0.18, 0.17, Math.PI / 2, 0, 0)];
    const kragenH = [cyl(0.15, 0.17, 0.05, 22, 0, 0.0, 0.005)];
    anh(parts.head, [[messing, [...helm]], [messingDunkel, [...ringe, ...kragenH, ...ventile]], [glas, glaeser, false, { roughness: 0.15, metalness: 0.1 }], [kupfer, [...gitter, ...bolzen]]]);

    // Oberkörper: Brustkragen (Schulterstück) aus Messing, Luftflaschen und Schläuche
    const kragen = [xf(new THREE.CylinderGeometry(0.17, 0.25, 0.1, 22), 0, 0.46, 0.0, 0, 0, 0, 1, 1, 0.82)];
    const kragenBolzen = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      kragenBolzen.push(sph(0.013, Math.sin(a) * 0.235, 0.42, Math.cos(a) * 0.235 * 0.82, 1, 1, 1, 6, 4));
    }
    const kragenRand = [xf(new THREE.TorusGeometry(0.25, 0.015, 6, 24), 0, 0.41, 0, Math.PI / 2, 0, 0, 1, 0.82, 1)];
    const flaschen = [], flKappen = [];
    for (const s of [-1, 1]) {
      flaschen.push(cyl(0.062, 0.062, 0.34, 14, s * 0.075, 0.2, 0.35));
      flKappen.push(sph(0.062, s * 0.075, 0.37, 0.35, 1, 0.7, 1, 14, 6), cyl(0.018, 0.018, 0.05, 8, s * 0.075, 0.42, 0.35));
    }
    const schlaeuche = [
      rohr([[0.0, 0.52, 0.12], [0.0, 0.6, 0.22], [0.05, 0.52, 0.33], [0.075, 0.45, 0.35]], 0.018),
      rohr([[-0.11, 0.5, 0.09], [-0.18, 0.55, 0.2], [-0.12, 0.5, 0.32], [-0.075, 0.45, 0.35]], 0.016),
      rohr([[0.12, 0.43, -0.16], [0.2, 0.3, -0.12], [0.24, 0.2, 0.05], [0.14, 0.15, 0.3]], 0.015),
    ];
    const flaschenBand = [cyl(0.067, 0.067, 0.03, 14, -0.075, 0.12, 0.35), cyl(0.067, 0.067, 0.03, 14, 0.075, 0.12, 0.35)];
    // Druckanzeige auf der Brust
    const anzeige = [cyl(0.035, 0.035, 0.02, 14, 0.11, 0.25, -0.21, Math.PI / 2, 0, 0)];
    const anzeigeGlas = [xf(new THREE.CircleGeometry(0.027, 14), 0.11, 0.25, -0.221, 0, Math.PI, 0)];
    anh(parts.torso, [[messing, [...kragen, ...flKappen, ...anzeige]], [messingDunkel, [...kragenRand, ...kragenBolzen]], [0x8f9aa3, flaschen], [gummi, [...schlaeuche, ...flaschenBand]], [0xf4f0e0, anzeigeGlas]]);

    // Hüfte: Bleigürtel
    const gurt = [cyl(0.178, 0.178, 0.06, 16, 0, 0.0, 0, 0, 0, 0, 1, 1, 0.82)];
    const gewichte = [];
    for (let i = 0; i < 6; i++) {
      const a = ((i - 2.5) / 6) * Math.PI * 1.5;
      gewichte.push(box(0.06, 0.08, 0.035, Math.sin(a) * 0.18, -0.005, -Math.cos(a) * 0.15, 0, -a, 0));
    }
    anh(parts.hips, [[gummi, gurt], [blei, gewichte]]);

    // Handschuhe: Gummistulpen mit Messingringen
    for (const fa of [parts.foreArmL, parts.foreArmR]) anh(fa, [[gummi, [cyl(0.068, 0.058, 0.1, 12, 0, -0.2, 0)]], [messing, [torus(0.066, 0.012, 6, 14, 0, -0.15, 0, Math.PI / 2, 0, 0)]]]);
    // Schwere Taucherstiefel: Bleisohle und Messingkappe
    for (const f of [parts.footL, parts.footR]) {
      anh(f, [[blei, [box(0.15, 0.05, 0.3, 0, -0.06, -0.055)]], [messing, [sph(0.068, 0, -0.025, -0.16, 1.05, 0.75, 1.0, 12, 6)]]]);
    }
    for (const sh of [parts.shinL, parts.shinR]) anh(sh, [[messingDunkel, [torus(0.074, 0.012, 6, 14, 0, -0.27, 0, Math.PI / 2, 0, 0)]]]);
  },
};

// ------------------------------------------------------------------
// 4) Lichtritter
// ------------------------------------------------------------------
const lichtritter = {
  id: 'lichtritter', name: 'Lichtritter', rarity: 'legendary',
  desc: 'Seine Runen brennen heller, je dunkler die Nacht wird.',
  look: { jacket: 0xf2efe6, pants: 0xe2ddd0, skin: 0xf1c8a0, hair: 0xd9b36a, scarf: 0xffd25a, cap: 0xf5f3ec, leather: 0xc9a24a, leatherDark: 0x8a6a2a, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, cyl, sph, torus, rohr, stern, anh } = werkzeug(THREE, toon, mesh);
    const weiss = 0xf6f4ee, gold = 0xe0b44a, rune = 0xffe17a, busch = 0x3f8cff, visier = 0x1c2433, umhang = 0x2a56b0;

    // Kopf: Topfhelm mit Visierschlitz, Goldkamm, Federbusch und schwebendem Lichtring
    const prof = [[0.0, 0.128], [-0.02, 0.13], [0.05, 0.132], [0.15, 0.132], [0.22, 0.128], [0.27, 0.115], [0.31, 0.085], [0.33, 0.045], [0.335, 0.0]];
    const helmG = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), 24);
    helmG.scale(1, 1, 1.1);
    const helm = [xf(helmG, 0, -0.02, 0.01)];
    const kamm = [box(0.022, 0.08, 0.27, 0, 0.325, 0.01), torus(0.132, 0.012, 4, 24, 0, 0.0, 0.01, Math.PI / 2, 0, 0, 1, 1.1, 1)];
    const goldLinien = [box(0.03, 0.22, 0.02, 0, 0.12, -0.143), torus(0.131, 0.01, 4, 24, 0, 0.21, 0.01, Math.PI / 2, 0, 0, 1, 1.1, 1)];
    const schlitz = [box(0.2, 0.022, 0.02, 0, 0.165, -0.136), box(0.02, 0.07, 0.02, 0, 0.115, -0.14)];
    const augen = [box(0.06, 0.008, 0.012, -0.05, 0.165, -0.147), box(0.06, 0.008, 0.012, 0.05, 0.165, -0.147)];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) schlitz.push(sph(0.006, s * (0.04 + i * 0.025), 0.09, -0.135, 1, 1, 0.6, 6, 4)); // Luftlöcher
    const feder = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const z = -0.05 + t * 0.3, y = 0.36 + Math.sin(t * Math.PI * 0.9) * 0.1 - t * t * 0.12;
      feder.push(sph(0.045 - t * 0.012, 0, y, z, 0.55, 1.0, 1.2, 8, 5));
    }
    const ring = [torus(0.13, 0.014, 6, 32, 0, 0.53, 0.04, Math.PI / 2 - 0.25, 0, 0)];
    const ringFunken = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0).applyEuler(new THREE.Euler(Math.PI / 2 - 0.25, 0, 0));
      ringFunken.push(xf(new THREE.OctahedronGeometry(0.018), v.x, 0.53 + v.y, 0.04 + v.z));
    }
    anh(parts.head, [[weiss, helm], [gold, [...kamm, ...goldLinien]], [visier, schlitz], [busch, feder], [rune, [...augen, ...ringFunken, ...ring], true]]);

    // Oberkörper: Brustpanzer mit Sonnenstern, Runenlinien, Halsberge und Umhang hinter dem Rucksack
    const bp = new THREE.SphereGeometry(0.2, 20, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.18, Math.PI * 0.6);
    const panzer = [xf(bp, 0, 0.24, 0.02, 0, Math.PI, 0, 1.05, 1.25, 1.15)];
    const front = [xf(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 12, 1, true, Math.PI - 0.34, 0.68), 0, 0.25, -0.228 + 0.5)];
    const halsberge = [cyl(0.125, 0.16, 0.08, 18, 0, 0.46, 0.0, 0, 0, 0, 1, 1, 0.9)];
    const bauch = [];
    for (let i = 0; i < 3; i++) bauch.push(xf(new THREE.CylinderGeometry(0.175 + i * 0.004, 0.18 + i * 0.004, 0.05, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0, 0.06 - i * 0.045, 0.0, 0, 0, 0, 1, 1, 0.95));
    const goldT = [
      xf(new THREE.TorusGeometry(0.125, 0.012, 4, 20), 0, 0.42, 0, Math.PI / 2, 0, 0, 1, 0.9, 1),
      stern(8, 0.075, 0.035, 0.015, 0, 0.29, -0.25), box(0.34, 0.018, 0.02, 0, 0.07, -0.226), box(0.018, 0.36, 0.02, -0.165, 0.25, -0.2), box(0.018, 0.36, 0.02, 0.165, 0.25, -0.2),
    ];
    for (let i = 0; i < 3; i++) goldT.push(xf(new THREE.TorusGeometry(0.18 + i * 0.004, 0.007, 3, 14, Math.PI * 0.8), 0, 0.035 - i * 0.045, 0, Math.PI / 2, 0, Math.PI * 0.1 + Math.PI, 1, 0.95, 1));
    const runen = [
      sph(0.026, 0, 0.29, -0.262, 1, 1, 0.45, 12, 6),
      box(0.012, 0.15, 0.008, -0.1, 0.24, -0.228, 0, 0.2, 0.25), box(0.012, 0.15, 0.008, 0.1, 0.24, -0.228, 0, -0.2, -0.25),
      box(0.12, 0.012, 0.008, 0, 0.15, -0.232), box(0.012, 0.06, 0.008, 0, 0.11, -0.232),
    ];
    // Umhang: gewölbt hinter dem Rucksack, von den Schultern bis zu den Kniekehlen
    const um = new THREE.CylinderGeometry(0.26, 0.36, 0.95, 16, 6, true, -Math.PI * 0.32, Math.PI * 0.64);
    const p = um.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), x = p.getX(i);
      p.setZ(i, p.getZ(i) * 0.55 + Math.sin(x * 25) * 0.012 * (0.5 - y / 0.95));
    }
    um.computeVertexNormals();
    const umhangG = [xf(um, 0, 0.02, 0.2)];
    const saumPkt = [];
    for (let i = 0; i <= 10; i++) { const th = -Math.PI * 0.32 + (i / 10) * Math.PI * 0.64; saumPkt.push([0.36 * Math.sin(th), 0.02 - 0.475, 0.2 + 0.36 * Math.cos(th) * 0.55]); }
    const umhangSaum = [rohr(saumPkt, 0.012, 16)];
    const spangen = [sph(0.03, -0.17, 0.46, 0.1, 1, 1, 0.7, 10, 6), sph(0.03, 0.17, 0.46, 0.1, 1, 1, 0.7, 10, 6)];
    anh(parts.torso, [[weiss, [...panzer, ...front, ...halsberge, ...bauch]], [gold, [...goldT, ...umhangSaum, ...spangen]], [umhang, umhangG, false, { side: THREE.DoubleSide }], [rune, runen, true]]);

    // Schulterplatten: geschichtet, weiß mit Goldkante und Rune
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const platten = [], kanten = [], r = [];
      for (let i = 0; i < 3; i++) {
        const y = 0.03 - i * 0.05, rr = 0.11 - i * 0.012;
        platten.push(xf(new THREE.SphereGeometry(rr, 14, 6, 0, Math.PI * 2, 0, 1.25), s * 0.01, y, 0, 0, 0, 0, 1.05, 0.75, 1.0));
        kanten.push(xf(new THREE.TorusGeometry(rr * Math.sin(1.25), 0.008, 3, 16), s * 0.01, y + rr * Math.cos(1.25) * 0.75, 0, Math.PI / 2, 0, 0, 1.05, 1.0, 1));
      }
      r.push(box(0.01, 0.06, 0.07, s * 0.095, 0.01, 0, 0, 0, s * 0.6), box(0.01, 0.02, 0.11, s * 0.1, -0.01, 0, 0, 0, s * 0.6));
      const oberarm = [cyl(0.07, 0.064, 0.14, 12, 0, -0.15, 0)];
      anh(arm, [[weiss, [...platten, ...oberarm]], [gold, kanten], [rune, r, true]]);
    }
    // Panzerhandschuhe
    for (const fa of [parts.foreArmL, parts.foreArmR]) {
      anh(fa, [
        [weiss, [cyl(0.07, 0.058, 0.16, 12, 0, -0.14, 0)]],
        [gold, [torus(0.07, 0.01, 4, 14, 0, -0.06, 0, Math.PI / 2, 0, 0), torus(0.066, 0.01, 4, 14, 0, -0.215, 0, Math.PI / 2, 0, 0)]],
      ]);
    }
    // Hüfte: Plattenschurz vorne und Wappenrock
    const schurz = [];
    for (const s of [-1, 1]) schurz.push(xf(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 10, 1, true, Math.PI + s * 0.55 - 0.45, 0.9), 0, -0.06, 0, 0, 0, 0, 1, 1, 0.9));
    const rock = [box(0.14, 0.34, 0.015, 0, -0.17, -0.175, 0.08)];
    const rockRand = [box(0.15, 0.02, 0.02, 0, -0.34, -0.19, 0.08), box(0.02, 0.32, 0.02, -0.07, -0.17, -0.182, 0.08), box(0.02, 0.32, 0.02, 0.07, -0.17, -0.182, 0.08)];
    anh(parts.hips, [[weiss, schurz], [umhang, rock], [gold, rockRand], [rune, [stern(4, 0.04, 0.012, 0.01, 0, -0.18, -0.2, 0)], true]]);
    // Beinschienen mit Kniekacheln und Sabatons
    for (const sh of [parts.shinL, parts.shinR]) {
      anh(sh, [
        [weiss, [xf(new THREE.CylinderGeometry(0.075, 0.068, 0.22, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), 0, -0.16, 0, 0, 0, 0, 1, 1, 1.05), sph(0.058, 0, 0.0, -0.06, 1, 1.1, 0.6, 10, 6)]],
        [rune, [box(0.012, 0.15, 0.008, 0, -0.16, -0.078)], true],
      ]);
    }
  },
};

export const SKINS = [glutschmied, frostzacke, tiefseetaucher, lichtritter];

// Vorschauen (Vorderansicht)
const vorschau = (ctx, skin) => { const r = buildSkinnedPlayer(ctx, skin); r.rotation.y = Math.PI; return r; };
export function vorschauGlutschmied(ctx) { return vorschau(ctx, SKINS[0]); }
export function vorschauFrostzacke(ctx) { return vorschau(ctx, SKINS[1]); }
export function vorschauTiefseetaucher(ctx) { return vorschau(ctx, SKINS[2]); }
export function vorschauLichtritter(ctx) { return vorschau(ctx, SKINS[3]); }
