import { bevel, surface } from '../modelDetails.js';
// Waffenmodelle B: Donnerhahn, Hornisse, Falkenauge, Doppelzorn, Sternbrecher.
// Eigenes Design, stilisiert fuer Cel-Shading. Lauf zeigt nach -Z, Ursprung = Griffstueck.

const PI = Math.PI;

// Kleiner Baukasten: sammelt Geometrien pro Material und fuegt sie am Ende zusammen
// (eigene Merge-Hilfe, damit jede Waffe nur wenige Meshes hat).
function kit({ THREE, toon, mesh }) {
  const buckets = new Map();
  const tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion();
  const add = (mat, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    tmpE.set(r[0], r[1], r[2]);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), tmpQ.setFromEuler(tmpE), new THREE.Vector3(s[0], s[1], s[2]));
    geo.applyMatrix4(m);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(geo);
    return geo;
  };
  const box = (mat, w, h, d, p, r) => add(mat, bevel(THREE,w,h,d,.002), p, r);
  // Zylinder entlang Z von zA nach zB (rA bei zA, rB bei zB)
  const cylZ = (mat, x, y, zA, zB, rA, rB = rA, seg = 10) => {
    const g = new THREE.CylinderGeometry(rB, rA, Math.abs(zB - zA), Math.max(24,seg));
    g.rotateX(PI / 2); // +Y -> +Z  (top = zB-Seite, wenn zB > zA)
    if (zB < zA) g.rotateY(PI);
    return add(mat, g, [x, y, (zA + zB) / 2]);
  };
  // Zylinder entlang X (Scheiben, Knoepfe)
  const cylX = (mat, x, y, z, r, len, seg = 10) => {
    const g = new THREE.CylinderGeometry(r, r, len, Math.max(seg,16));
    g.rotateZ(PI / 2);
    return add(mat, g, [x, y, z]);
  };
  // Stab zwischen zwei Punkten
  const rod = (mat, a, b, r, seg = 6) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A); const len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, Math.max(seg,16));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const mid = A.add(B).multiplyScalar(0.5);
    return add(mat, g, [mid.x, mid.y, mid.z]);
  };
  // Profil in der Z/Y-Ebene, in X extrudiert (Dicke t, zentriert)
  const prof = (mat, pts, t, x = 0, bevel = 0.004, holes = []) => {
    const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.001, t - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel,
      bevelSize: bevel, bevelSegments: 3, curveSegments: 4,
    });
    g.translate(0, 0, -(t - 2 * bevel) / 2);
    g.rotateY(-PI / 2); // shape-x -> +Z, Extrusion -> X
    return add(mat, g, [x, 0, 0]);
  };
  const torus = (mat, R, tube, arc, p, r, seg = 12) => add(mat, new THREE.TorusGeometry(R, tube, 8, Math.max(24,seg), arc), p, r);
  const finish = (THREEg) => {
    const g = new THREE.Group();
    for (const [mat, geos] of buckets) {
      let n = 0;
      const parts = geos.map((ge) => { const ng = ge.index ? ge.toNonIndexed() : ge; n += ng.attributes.position.count; return ng; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      let o = 0;
      for (const ng of parts) {
        if (!ng.attributes.normal) ng.computeVertexNormals();
        pos.set(ng.attributes.position.array, o * 3);
        nor.set(ng.attributes.normal.array, o * 3);
        o += ng.attributes.position.count;
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      bg.computeBoundingSphere();
      g.add(mesh(bg, mat));
    }
    return g;
  };
  return { add, box, cylZ, cylX, rod, prof, torus, finish };
}

const BRASS = 0xc99a3e, BRASS_DARK = 0x8a6a2a, STEEL_DARK = 0x3f474d, LEATHER = 0x6b4228;
function mats({ toon, palette, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  return {
    rc,
    rar: toon(rc),
    glow: toon(rc, { emissive: rc, emissiveIntensity: 0.8 }),
    steel: surface(toon,palette.metal,.8,.31),
    dark: surface(toon,STEEL_DARK,.8,.31),
    brass: surface(toon,BRASS,.8,.31),
    brassDark: surface(toon,BRASS_DARK,.8,.31),
    gold: surface(toon,palette.gold,.8,.31),
    wood: toon(palette.wood),
    woodDark: toon(palette.woodDark),
    woodLight: toon(palette.woodLight),
    leather: surface(toon,LEATHER,.02,.84),
  };
}

// 6. Donnerhahn – schwerer Revolver mit Trommel und Messingbeschlaegen
function mount(K,M,y,z,length) {
  K.box(M.dark,.019,.008,length,[0,y,z]);
  const count=Math.round(length/.015);
  for(let j=0;j<count;j++) K.box(M.dark,.025,.005,.009,[0,y+.005,z+length*((j+.5)/count-.5)]);
}

export function buildDonnerhahn(ctx) {
  const { THREE } = ctx; const M = mats(ctx); const K = kit(ctx);
  const by = 0.088; // Laufachse
  // Griff (Holz) mit geschwungenem Kolben
  K.prof(M.wood, [[-0.012, 0.035], [-0.002, -0.02], [0.016, -0.075], [0.03, -0.103], [0.07, -0.108], [0.08, -0.09],
    [0.064, -0.045], [0.054, 0.0], [0.05, 0.05]], 0.038, 0, 0.006);
  // Messing-Kolbenkappe + Griffbeschlag
  K.box(M.brass, 0.042, 0.014, 0.058, [0, -0.108, 0.05], [0.05, 0, 0]);
  K.cylX(M.brass, 0, -0.045, 0.032, 0.013, 0.044, 10);
  K.cylX(M.rar, 0, -0.045, 0.032, 0.008, 0.046, 4);
  // Rahmen (Stahl)
  K.prof(M.steel, [[0.045, 0.03], [0.05, 0.1], [0.03, 0.12], [-0.1, 0.12], [-0.12, 0.1], [-0.12, 0.05], [-0.06, 0.03], [-0.01, 0.03]],
    0.03, 0, 0.003, [[[0.012, 0.045], [-0.09, 0.045], [-0.09, 0.108], [0.012, 0.108]]]);
  // Trommel
  const cz = -0.04, cy = 0.076;
  K.cylZ(M.steel, 0, cy, cz + 0.05, cz - 0.05, 0.038, 0.038, 12);
  K.cylZ(M.brass, 0, cy, cz + 0.052, cz + 0.04, 0.04, 0.04, 12);
  K.cylZ(M.brass, 0, cy, cz - 0.04, cz - 0.052, 0.04, 0.04, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    K.box(M.dark, 0.01, 0.012, 0.07, [Math.sin(a) * 0.036, cy + Math.cos(a) * 0.036, cz], [0, 0, -a]);
  }
  K.cylZ(M.dark, 0, cy, cz - 0.052, cz - 0.06, 0.012, 0.012, 8); // Achse
  // Lauf + Ladestock-Gehaeuse
  K.cylZ(M.steel, 0, by, -0.11, -0.33, 0.017, 0.015, 10);
  K.box(M.steel, 0.012, 0.014, 0.22, [0, by + 0.018, -0.22]);
  K.cylZ(M.dark, 0, by - 0.026, -0.11, -0.27, 0.01, 0.01, 8);
  K.cylZ(M.brass, 0, by, -0.12, -0.135, 0.021, 0.021, 10);
  K.cylZ(M.brass, 0, by, -0.31, -0.335, 0.021, 0.021, 10);
  K.cylZ(M.dark, 0, by, -0.335, -0.337, 0.01, 0.01, 8); // Muendungsloch
  // Visier
  K.box(M.rar, 0.006, 0.018, 0.014, [0, by + 0.031, -0.318]);
  // Hahn (namensgebend, gross und markant)
  K.prof(M.dark, [[0.03, 0.085], [0.042, 0.12], [0.06, 0.14], [0.078, 0.142], [0.08, 0.132], [0.064, 0.122], [0.056, 0.1], [0.05, 0.075]], 0.014, 0, 0.002);
  // Abzug + Abzugsbuegel (Messing)
  K.box(M.dark, 0.007, 0.03, 0.009, [0, 0.015, -0.018], [0.35, 0, 0]);
  K.torus(M.brass, 0.028, 0.0045, PI, [0, 0.032, -0.022], [0, PI / 2, PI], 10);
  // Messing-Seitenplatte am Rahmen
  K.box(M.brass, 0.032, 0.012, 0.06, [0, 0.036, -0.06]);
  mount(K,M,.111,-.202,.157);
  for(const z of [-.235,-.255,-.275]) K.torus(M.brass,.016,.0018,PI*2,[0,by,z],[0,0,0]);
  const g = K.finish();
  g.userData = { name: 'Donnerhahn', muzzle: [0, by, -0.337] };
  return g;
}

// 7. Hornisse – leichtes MG mit Trommelmagazin, Zweibein, Tragegriff
export function buildHornisse(ctx) {
  const M = mats(ctx); const K = kit(ctx);
  const by = 0.085;
  // Pistolengriff
  K.prof(M.woodDark, [[-0.018, 0.035], [-0.006, -0.06], [0.006, -0.12], [0.058, -0.125], [0.062, -0.07], [0.05, 0.035]], 0.04, 0, 0.006);
  // Gehaeuse
  K.box(M.steel, 0.066, 0.1, 0.4, [0, 0.08, -0.06]);
  K.box(M.dark, 0.07, 0.025, 0.32, [0, 0.14, -0.08]);
  K.box(M.dark, 0.072, 0.012, 0.36, [0, 0.05, -0.06]);
  // Schaft (Holz) mit Messing-Kappe
  K.prof(M.wood, [[0.13, 0.12], [0.42, 0.105], [0.46, 0.085], [0.46, -0.07], [0.43, -0.08], [0.3, -0.02], [0.13, 0.03]], 0.05, 0, 0.006);
  K.box(M.dark, 0.054, 0.165, 0.02, [0, 0.008, 0.468]);
  K.box(M.rar, 0.054, 0.026, 0.2, [0, 0.06, 0.29], [0.08, 0, 0]);
  // Kuehlmantel mit "Hornissen"-Ringen
  K.cylZ(M.steel, 0, by, -0.26, -0.66, 0.036, 0.032, 12);
  for (let i = 0; i < 6; i++) {
    const z = -0.3 - i * 0.065;
    K.cylZ(i % 2 ? M.dark : M.rar, 0, by, z, z - 0.028, 0.04 - i * 0.0007, 0.04 - i * 0.0007, 12);
  }
  // Lauf + Muendungsbremse
  K.cylZ(M.dark, 0, by, -0.66, -0.86, 0.014, 0.013, 8);
  K.cylZ(M.brass, 0, by, -0.86, -0.95, 0.02, 0.027, 8);
  K.box(M.dark, 0.05, 0.012, 0.012, [0, by, -0.89]);
  K.box(M.dark, 0.05, 0.012, 0.012, [0, by, -0.92]);
  // Trommelmagazin (seitlich gesehen eine grosse Scheibe)
  const dz = -0.15, dy = -0.055;
  K.cylX(M.steel, 0, dy, dz, 0.108, 0.076, 16);
  K.cylX(M.rar, 0, dy, dz, 0.111, 0.022, 16);
  K.cylX(M.brass, 0, dy, dz, 0.042, 0.086, 10);
  for (const s of [-1, 1]) K.torus(M.dark, 0.078, 0.006, PI * 2, [s * 0.038, dy, dz], [0, PI / 2, 0], 16);
  K.cylX(M.dark, 0.047, dy, dz, 0.012, 0.012, 6);
  K.box(M.brass, 0.012, 0.014, 0.06, [0.056, dy, dz]);
  K.box(M.dark, 0.05, 0.05, 0.05, [0, 0.05, dz]);
  // Tragegriff
  K.box(M.dark, 0.016, 0.06, 0.02, [0, 0.175, -0.04]);
  K.box(M.dark, 0.016, 0.06, 0.02, [0, 0.175, -0.22]);
  K.cylZ(M.leather, 0, 0.21, -0.02, -0.24, 0.016, 0.016, 8);
  // Zweibein (ausgeklappt)
  K.cylZ(M.dark, 0, by - 0.045, -0.6, -0.64, 0.02, 0.02, 8);
  for (const s of [-1, 1]) {
    K.rod(M.dark, [s * 0.015, by - 0.05, -0.62], [s * 0.1, -0.16, -0.7], 0.008, 6);
    K.cylZ(M.brass, s * 0.1, -0.165, -0.68, -0.72, 0.012, 0.012, 6);
  }
  // Visiere
  K.box(M.dark, 0.022, 0.02, 0.03, [0, by + 0.018, -0.82]);
  K.box(M.rar, 0.008, 0.04, 0.012, [0, by + 0.045, -0.82]);
  K.box(M.dark, 0.03, 0.03, 0.02, [0, 0.165, 0.08]);
  // Abzug + Buegel + Spannhebel
  K.box(M.dark, 0.008, 0.03, 0.01, [0, 0.015, -0.02], [0.35, 0, 0]);
  K.torus(M.dark, 0.03, 0.005, PI, [0, 0.032, -0.025], [0, PI / 2, PI], 10);
  K.rod(M.brass, [0.03, 0.1, -0.12], [0.075, 0.1, -0.12], 0.007, 6);
  K.cylX(M.brass, 0.08, 0.1, -0.12, 0.014, 0.016, 8);
  mount(K,M,.154,-.076,.295);
  for(let j=0;j<12;j++) {
    const a=PI*j/6;
    K.cylX(M.dark,0,dy+.059*Math.cos(a),dz+.059*Math.sin(a),.004,.081);
  }
  const g = K.finish();
  g.userData = { name: 'Hornisse', muzzle: [0, by, -0.95] };
  return g;
}

// 8. Falkenauge – Scharfschuetzengewehr, langer Lauf, grosses Zielfernrohr, Wangenauflage
export function buildFalkenauge(ctx) {
  const M = mats(ctx); const K = kit(ctx);
  const by = 0.075;
  // Holzschaft mit Pistolengriff
  K.prof(M.wood, [[-0.54, 0.07], [0.12, 0.07], [0.44, 0.085], [0.45, 0.07], [0.45, -0.1], [0.42, -0.11], [0.14, -0.03],
    [0.07, -0.045], [0.055, -0.115], [0.0, -0.12], [-0.012, -0.03], [-0.04, 0.0], [-0.12, 0.02], [-0.5, 0.035], [-0.54, 0.05]], 0.05, 0, 0.007);
  // Wangenauflage (heller)
  K.prof(M.woodLight, [[0.15, 0.07], [0.18, 0.125], [0.36, 0.13], [0.4, 0.08]], 0.042, 0, 0.006);
  // Schaftkappe + Seltenheits-Intarsie
  K.box(M.leather, 0.054, 0.2, 0.025, [0, -0.012, 0.46]);
  K.box(M.rar, 0.054, 0.016, 0.18, [0, -0.025, 0.29], [0.24, 0, 0]);
  // Verschluss + Kammerstaengel
  K.cylZ(M.steel, 0, by, 0.14, -0.1, 0.025, 0.025, 10);
  K.rod(M.dark, [0.02, by, 0.1], [0.07, by - 0.035, 0.11], 0.006, 6);
  K.add(M.brass, new ctx.THREE.SphereGeometry(0.014, 8, 6), [0.072, by - 0.037, 0.11]);
  // Langer Lauf mit Muendungsbremse
  K.cylZ(M.steel, 0, by, -0.1, -0.92, 0.018, 0.012, 10);
  K.cylZ(M.dark, 0, by, -0.92, -1.0, 0.021, 0.021, 8);
  K.box(M.steel, 0.05, 0.01, 0.014, [0, by, -0.95]);
  K.box(M.steel, 0.05, 0.01, 0.014, [0, by, -0.975]);
  K.cylZ(M.brass, 0, by - 0.005, -0.46, -0.48, 0.03, 0.03, 10); // Laufband
  K.box(M.brass, 0.054, 0.045, 0.025, [0, 0.05, -0.535]); // Schaftkappe vorne
  // Zielfernrohr
  const sy = 0.165;
  K.cylZ(M.dark, 0, sy, 0.13, -0.17, 0.021, 0.021, 12);
  K.cylZ(M.dark, 0, sy, -0.17, -0.25, 0.021, 0.04, 12);
  K.cylZ(M.dark, 0, sy, -0.25, -0.34, 0.04, 0.042, 12);
  K.cylZ(M.brass, 0, sy, -0.34, -0.355, 0.045, 0.045, 12);
  K.cylZ(M.glow, 0, sy, -0.354, -0.357, 0.034, 0.034, 12);
  K.cylZ(M.dark, 0, sy, 0.13, 0.18, 0.021, 0.03, 12);
  K.cylZ(M.dark, 0, sy, 0.18, 0.225, 0.03, 0.03, 12);
  K.cylZ(M.brass, 0, sy, 0.19, 0.2, 0.033, 0.033, 12);
  K.add(M.brass, new ctx.THREE.CylinderGeometry(0.014, 0.014, 0.025, 8), [0, sy + 0.032, -0.02]);
  K.cylX(M.brass, 0.032, sy, -0.02, 0.014, 0.025, 8);
  for (const z of [-0.12, 0.07]) {
    K.cylZ(M.brass, 0, sy, z + 0.012, z - 0.012, 0.026, 0.026, 12);
    K.box(M.brass, 0.018, sy - by - 0.04, 0.02, [0, (sy + by) / 2, z]);
  }
  // Abzug + Buegel + Riemenbuegel
  K.box(M.dark, 0.008, 0.03, 0.01, [0, 0.0, -0.035], [0.35, 0, 0]);
  K.torus(M.brass, 0.03, 0.005, PI, [0, 0.022, -0.04], [0, PI / 2, PI], 10);
  K.torus(M.brass, 0.014, 0.003, PI, [0, 0.03, -0.44], [0, PI / 2, PI], 8);
  K.torus(M.brass, 0.014, 0.003, PI, [0, -0.08, 0.36], [0, PI / 2, PI + 0.5], 8);
  mount(K,M,.101,-.007,.172);
  for(let j=0;j<6;j++) K.torus(M.steel,.021,.0015,2*PI,[0,by,-.935-.01*j],[0,0,0]);
  const g = K.finish();
  g.userData = { name: 'Falkenauge', muzzle: [0, by, -1.0] };
  return g;
}

// 9. Doppelzorn – doppellaeufige Schrotflinte mit Goldgravuren
export function buildDoppelzorn(ctx) {
  const M = mats(ctx); const K = kit(ctx);
  const by = 0.075, bx = 0.017;
  // Schaft mit Griff
  K.prof(M.wood, [[0.02, 0.085], [0.1, 0.08], [0.43, 0.045], [0.45, 0.035], [0.45, -0.1], [0.42, -0.115], [0.12, -0.035],
    [0.075, -0.045], [0.062, -0.085], [0.045, -0.108], [0.0, -0.104], [-0.01, -0.06], [-0.01, -0.02], [0.0, 0.03], [0.02, 0.04]], 0.048, 0, 0.007);
  K.box(M.leather, 0.052, 0.16, 0.026, [0, -0.033, 0.462], [-0.05, 0, 0]);
  // Vorderschaft
  K.prof(M.wood, [[-0.16, by - 0.005], [-0.42, by - 0.005], [-0.44, by - 0.02], [-0.42, by - 0.05], [-0.18, by - 0.055], [-0.16, by - 0.04]], 0.05, 0, 0.007);
  // Basquele (Stahl) mit Goldgravur
  K.prof(M.steel, [[0.03, 0.11], [-0.16, 0.1], [-0.16, 0.025], [-0.04, 0.02], [-0.01, 0.0], [0.03, 0.03]], 0.054, 0, 0.004);
  for (const s of [-1, 1]) {
    const x = s * 0.029;
    K.torus(M.gold, 0.018, 0.0022, PI * 1.5, [x, 0.06, -0.06], [0, PI / 2, 0.3], 12);
    K.torus(M.gold, 0.012, 0.0022, PI * 1.5, [x, 0.06, -0.105], [0, PI / 2, 2.2], 10);
    K.torus(M.gold, 0.01, 0.002, PI * 1.4, [x, 0.06, -0.015], [0, PI / 2, -1.2], 10);
    K.box(M.gold, 0.004, 0.004, 0.18, [x, 0.098, -0.065]);
    K.box(M.gold, 0.004, 0.004, 0.13, [x, 0.03, -0.1]);
    K.cylX(M.rar, x, 0.06, -0.06, 0.007, 0.004, 8);
    K.torus(M.gold, 0.008, 0.0018, PI * 1.6, [x, 0.082, -0.13], [0, PI / 2, -0.4], 8);
    K.torus(M.gold, 0.008, 0.0018, PI * 1.6, [x, 0.04, -0.03], [0, PI / 2, 2.6], 8);
    K.box(M.gold, 0.004, 0.012, 0.004, [x, 0.06, -0.142]);
  }
  K.box(M.gold, 0.052, 0.012, 0.022, [0, by - 0.03, -0.437]); // Vorderschaft-Spitze
  // Zwei Laeufe
  for (const s of [-1, 1]) {
    K.cylZ(M.dark, s * bx, by, -0.15, -0.74, 0.018, 0.016, 10);
    K.cylZ(M.gold, s * bx, by, -0.72, -0.745, 0.0185, 0.0185, 10);
    K.cylZ(M.gold, s * bx, by, -0.15, -0.17, 0.0195, 0.0195, 10);
    K.cylZ(M.woodDark, s * bx, by, -0.745, -0.747, 0.011, 0.011, 8);
  }
  K.box(M.steel, 0.012, 0.01, 0.58, [0, by + 0.018, -0.44]); // Laufschiene
  K.box(M.steel, 0.012, 0.02, 0.58, [0, by - 0.014, -0.44]);
  K.add(M.gold, new ctx.THREE.SphereGeometry(0.006, 6, 4), [0, by + 0.027, -0.73]);
  // Zwei Haehne
  for (const s of [-1, 1]) {
    K.prof(M.dark, [[0.0, 0.085], [0.015, 0.11], [0.035, 0.148], [0.05, 0.156], [0.056, 0.144], [0.042, 0.128], [0.032, 0.085]], 0.01, s * 0.024, 0.002);
  }
  // Zwei Abzuege + goldener Buegel
  K.box(M.gold, 0.007, 0.03, 0.008, [0, 0.008, -0.03], [0.35, 0, 0]);
  K.box(M.gold, 0.007, 0.03, 0.008, [0, 0.01, -0.055], [0.35, 0, 0]);
  K.torus(M.gold, 0.035, 0.005, PI, [0, 0.025, -0.045], [0, PI / 2, PI], 12);
  // Seltenheits-Medaillon am Schaft
  K.cylX(M.gold, 0, -0.02, 0.24, 0.022, 0.05, 10);
  K.cylX(M.rar, 0, -0.02, 0.24, 0.015, 0.052, 6);
  mount(K,M,.101,-.241,.175);
  for(const x of [-bx,bx]) for(const z of [-.5,-.51,-.52]) K.torus(M.dark,.017,.0018,PI*2,[x,by,z],[0,0,0]);
  const g = K.finish();
  g.userData = { name: 'Doppelzorn', muzzle: [0, by, -0.747] };
  return g;
}

// 10. Sternbrecher – Fantasie-Energiegewehr aus Messing und Kristall
export function buildSternbrecher(ctx) {
  const { THREE } = ctx; const M = mats(ctx); const K = kit(ctx);
  const by = 0.095;
  const crystal = ctx.toon(new THREE.Color(M.rc).lerp(new THREE.Color(0xffffff), 0.45).getHex());
  // Griff (dunkles Holz)
  K.prof(M.woodDark, [[-0.015, 0.04], [-0.005, -0.06], [0.0, -0.105], [0.045, -0.112], [0.052, -0.06], [0.042, 0.04]], 0.036, 0, 0.005);
  // Skelett-Schaft aus Messing
  K.prof(M.brass, [[0.08, 0.13], [0.4, 0.15], [0.45, 0.13], [0.46, -0.08], [0.42, -0.1], [0.1, 0.02], [0.08, 0.05]], 0.04, 0, 0.005,
    [[[0.17, 0.08], [0.38, 0.11], [0.4, 0.07], [0.4, -0.04], [0.37, -0.05]]]);
  K.box(M.woodDark, 0.046, 0.2, 0.025, [0, 0.02, 0.465]);
  // Bauchiger Koerper (Drehkoerper entlang Z)
  const lp = [[0, 0], [0.04, 0.0], [0.062, 0.04], [0.07, 0.11], [0.066, 0.18], [0.048, 0.24], [0.03, 0.26], [0, 0.26]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(lp, 12); body.rotateX(-PI / 2); // +Y -> -Z
  K.add(M.brass, body, [0, by, 0.13]);
  K.cylZ(M.brassDark, 0, by, 0.0, -0.03, 0.073, 0.073, 12);
  K.cylZ(M.brassDark, 0, by, -0.08, -0.095, 0.07, 0.07, 12);
  // Grosser Kristall oben, in Messingkrallen
  K.add(M.glow, new THREE.OctahedronGeometry(0.05, 0), [0, by + 0.105, -0.04], [0, PI / 4, 0], [0.7, 1.4, 1]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    const x = Math.cos(a) * 0.04, z = -0.04 + Math.sin(a) * 0.04;
    K.rod(M.brassDark, [x * 0.6, by + 0.055, -0.04 + (z + 0.04) * 0.6], [x, by + 0.11, z], 0.006, 5);
  }
  // Lauf mit leuchtenden Spulen
  K.cylZ(M.dark, 0, by, -0.12, -0.58, 0.022, 0.018, 10);
  const coils = [[-0.18, 0.058], [-0.26, 0.05], [-0.34, 0.042], [-0.42, 0.034]];
  for (const [z, R] of coils) {
    K.torus(M.glow, R, 0.008, PI * 2, [0, by, z], [0, 0, 0], 14);
    K.cylZ(M.brassDark, 0, by, z + 0.014, z - 0.014, R - 0.012, R - 0.012, 10);
  }
  // Flossen oben/unten (Messing)
  K.prof(M.brass, [[-0.1, by + 0.05], [-0.22, by + 0.02], [-0.5, by + 0.02], [-0.16, by + 0.07], [-0.05, by + 0.12], [-0.02, by + 0.1]], 0.01, 0, 0.002);
  K.prof(M.brass, [[-0.1, by - 0.04], [-0.38, by - 0.02], [-0.14, by - 0.075], [-0.06, by - 0.11]], 0.01, 0, 0.002);
  // Emitter-Gabel mit schwebendem Kristall
  K.cylZ(M.brass, 0, by, -0.56, -0.6, 0.03, 0.04, 10);
  for (const s of [-1, 1]) {
    K.prof(M.brass, [[-0.57, 0.015], [-0.66, 0.065], [-0.76, 0.05], [-0.81, 0.012], [-0.79, 0.008], [-0.74, 0.035], [-0.67, 0.042], [-0.6, -0.008]]
      .map(([z, y]) => [z, by + s * y]), 0.016, 0, 0.003);
  }
  K.add(M.glow, new THREE.OctahedronGeometry(0.026, 0), [0, by, -0.71], [0, 0, 0], [0.9, 0.9, 2.0]);
  // Kristall-Magazin unten
  K.cylZ(crystal, 0, by - 0.085, -0.03, -0.12, 0.022, 0.022, 6);
  K.cylZ(M.glow, 0, by - 0.085, -0.12, -0.14, 0.022, 0.0, 6);
  K.cylZ(M.brassDark, 0, by - 0.085, -0.02, -0.04, 0.028, 0.028, 8);
  K.cylZ(M.brassDark, 0, by - 0.085, -0.1, -0.11, 0.026, 0.026, 8);
  // Anzeige an der Seite
  K.cylX(M.brassDark, 0.068, by + 0.01, 0.04, 0.02, 0.012, 10);
  K.cylX(crystal, 0.075, by + 0.01, 0.04, 0.014, 0.004, 10);
  // Abzug + Buegel
  K.box(M.dark, 0.008, 0.03, 0.01, [0, 0.012, -0.02], [0.35, 0, 0]);
  K.torus(M.brassDark, 0.03, 0.005, PI, [0, 0.03, -0.025], [0, PI / 2, PI], 10);
  for(let j=0;j<7;j++) K.torus(M.brass,.021,.0021,2*PI,[0,by,-.452-.013*j],[0,0,0]);
  K.torus(M.dark,.032,.004,2*PI,[0,by,-.6],[0,0,0]);
  const g = K.finish();
  g.userData = { name: 'Sternbrecher', muzzle: [0, by, -0.78] };
  return g;
}
