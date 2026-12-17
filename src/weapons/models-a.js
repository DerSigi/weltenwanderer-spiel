import { bevel, surface } from '../modelDetails.js';
// Waffen-Modelle A: Stechling, Flintbüchse, Wespe, Grenzer, Dreischlag.
// Eigenes Design im Fachwerkdorf-Abenteuerstil (Holz, Messing, Stahl, Leder).
// Lauf zeigt nach -Z, +Y oben, Ursprung = Griffstück (Hand am Griff unter dem Abzug).

const STEEL = 0x3d4449;   // dunkler Stahl
const LEATHER = 0x6b4329; // Lederriemen / Griffwicklung
const BLACK = 0x26231f;   // Wespen-Schwarz
const YELLOW = 0xaf893b;  // Wespen-Gelb

// Kleiner Baukasten: sammelt Geometrien je Farbe und führt sie am Ende zu einem Mesh pro Farbe zusammen.
function kit(THREE, toon, mesh, palette) {
  const parts = new Map(); // key -> { mat, geos: [] }
  const tmp = new THREE.Object3D();

  function put(color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts) {
    const key = String(color) + (opts ? JSON.stringify(opts) : '');
    if (!parts.has(key)) parts.set(key, { mat: [STEEL,palette.metal,palette.gold].includes(color)
      ? surface(toon,color,.8,.32,opts) : surface(toon,color,.02,.78,opts), geos: [] });
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(1, 1, 1);
    tmp.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(tmp.matrix);
    parts.get(key).geos.push(g);
  }

  const api = {
    // Quader, Mitte bei (x,y,z)
    box(c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, opts) {
      put(c, bevel(THREE,w,h,d,.002), x, y, z, rx, ry, rz, opts);
    },
    // Zylinder entlang Z von z0 bis z1
    tube(c, r0, r1, x, y, z0, z1, seg = 10, opts) {
      const len = Math.abs(z1 - z0);
      const g = new THREE.CylinderGeometry(r1, r0, len, Math.max(seg,24)); // oben (+Y) = r1 -> wird zu z1
      // +Y soll nach Richtung (z1 - z0) zeigen
      const dir = Math.sign(z1 - z0) || 1;
      put(c, g, x, y, (z0 + z1) / 2, dir < 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0, opts);
    },
    // senkrechter Zylinder
    post(c, r0, r1, h, x, y, z, seg = 8, rx = 0, rz = 0, opts) {
      put(c, new THREE.CylinderGeometry(r1, r0, h, seg), x, y, z, rx, 0, rz, opts);
    },
    // Ring um die Z-Achse (z. B. Laufband)
    ring(c, r, tube, x, y, z, seg = 12, opts) {
      put(c, new THREE.TorusGeometry(r, tube, 4, seg), x, y, z, 0, 0, 0, opts);
    },
    // Ring in der YZ-Ebene (Abzugsbügel)
    guard(c, r, tube, x, y, z, arc = Math.PI * 2, rot = 0, opts) {
      put(c, new THREE.TorusGeometry(r, tube, 8, 24, arc), x, y, z, rot, Math.PI / 2, 0, opts);
    },
    // Profil in der Seitenansicht: Punkte [z, y], extrudiert in X (Dicke t), mit kleiner Fase
    profile(c, pts, t, x = 0, bevel = 0.004, opts) {
      const s = new THREE.Shape();
      pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
      s.closePath();
      const inner = Math.max(0.001, t - 2 * bevel);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: inner, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6,
      });
      g.translate(0, 0, -inner / 2);
      put(c, g, x, 0, 0, 0, Math.PI / 2, 0, opts);
    },
    cone(c, r, h, x, y, z, rx, seg = 8, opts) {
      put(c, new THREE.ConeGeometry(r, h, seg), x, y, z, rx, 0, 0, opts);
    },
    sphere(c, r, x, y, z, opts) {
      put(c, new THREE.SphereGeometry(r,12,8), x, y, z, 0, 0, 0, opts);
    },
    finish(name, muzzle) {
      const group = new THREE.Group();
      for (const { mat, geos } of parts.values()) {
        let count = 0;
        for (const g of geos) count += g.attributes.position.count;
        const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
        let o = 0;
        for (const g of geos) {
          pos.set(g.attributes.position.array, o * 3);
          nor.set(g.attributes.normal.array, o * 3);
          o += g.attributes.position.count;
        }
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        merged.computeBoundingSphere();
        group.add(mesh(merged, mat));
      }
      group.userData = { name, muzzle };
      return group;
    },
  };
  return api;
}

// ---------------------------------------------------------------------------
// Durchgehende Basis, getrennte Querstege und eingelassene Schraubenköpfe.
function rail(k, y, z, length, width, color=STEEL) {
  k.box(color,.021,.009,length,0,y-.003,z);
  const count=Math.floor(length/.014);
  for(let i=0;i<count;i++) k.box(color,.027,.005,.009,0,y+.004,z+length*((i+.5)/count-.5));
  for (const sign of [-1,1]) {
    const at=z+sign*length*.36;
    k.post(color,.0045,.0045,width+.003,0,y-.025,at,12,0,Math.PI/2);
    k.box(color,width+.005,.0015,.006,0,y-.025,at,.52);
  }
}

// 1) Stechling – kompakte Pistole (~0,22 m)
export function buildStechling({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  const k = kit(THREE, toon, mesh, palette);
  const M = palette.metal, W = palette.woodDark, B = palette.gold;

  // Schlitten (dicker, comichaft) mit abgeschrägter Front
  k.profile(M, [[-0.175, 0.052], [-0.175, 0.082], [-0.165, 0.094], [0.045, 0.094], [0.055, 0.084], [0.055, 0.052]], 0.034, 0, 0.004);
  // Griffrillen hinten am Schlitten
  for (let i = 0; i < 3; i++) k.box(B, 0.0355, 0.026, 0.005, 0, 0.073, 0.012 + i * 0.012);
  // Seltenheits-Streifen an beiden Seiten
  k.box(rc, 0.0365, 0.008, 0.11, 0, 0.066, -0.085);
  // Laufmündung
  k.tube(STEEL, 0.011, 0.011, 0, 0.073, -0.17, -0.182, 10);
  k.tube(B, 0.0125, 0.0125, 0, 0.073, -0.176, -0.180, 10);
  // Rahmen unter dem Schlitten
  k.profile(STEEL, [[-0.15, 0.03], [-0.15, 0.054], [0.04, 0.054], [0.045, 0.03], [0.0, 0.026], [-0.06, 0.03]], 0.03, 0, 0.003);
  // Griff (Holz) leicht nach hinten geneigt
  k.profile(W, [[0.0, 0.035], [0.042, 0.035], [0.056, -0.02], [0.06, -0.07], [0.05, -0.085], [0.01, -0.085], [-0.008, -0.07], [-0.014, -0.03], [-0.008, 0.0]], 0.038, 0, 0.006);
  // Messing-Griffniete und runder Knauf
  k.post(B, 0.007, 0.007, 0.042, 0, -0.025, 0.022, 8, 0, Math.PI / 2);
  k.post(B, 0.024, 0.02, 0.014, 0, -0.09, 0.03, 8);
  k.sphere(B, 0.012, 0, -0.1, 0.03);
  // „Stachel“ unter der Mündung
  k.cone(STEEL, 0.012, 0.035, 0, 0.042, -0.185, -Math.PI / 2, 6);
  k.box(STEEL, 0.02, 0.016, 0.03, 0, 0.044, -0.162);
  // Abzugsbügel und Abzug
  k.guard(STEEL, 0.022, 0.004, 0, 0.022, -0.035, Math.PI, Math.PI);
  k.box(STEEL, 0.006, 0.004, 0.05, 0, 0.0, -0.035);
  k.box(B, 0.006, 0.022, 0.006, 0, 0.022, -0.03, 0.25);
  // Hahn (Messing, gebogen) und Visiere
  k.box(B, 0.01, 0.022, 0.01, 0, 0.098, 0.052, -0.5);
  k.box(rc, 0.008, 0.012, 0.008, 0, 0.1, -0.16, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.5 });
  k.box(STEEL, 0.026, 0.01, 0.01, 0, 0.099, 0.03);

  rail(k,.095,-.056,.129,.034);
  k.tube(STEEL,.007,.007,0,.073,-.182,-.183,20);
  for(let i=0;i<6;i++) k.box(W,.041,.003,.035,0,-.015-i*.01,.024,-.08);
  return k.finish('Stechling', [0, 0.073, -0.183]);
}

// ---------------------------------------------------------------------------
// 2) Flintbüchse – Pump-Schrotflinte mit Holzschaft (~1,0 m)
export function buildFlintbuechse({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  const k = kit(THREE, toon, mesh, palette);
  const M = palette.metal, W = palette.wood, WD = palette.woodDark, B = palette.gold;

  // Gehäuse
  k.profile(M, [[-0.13, 0.04], [-0.13, 0.118], [0.08, 0.118], [0.11, 0.095], [0.11, 0.045], [0.05, 0.035]], 0.05, 0, 0.006);
  // Auswurffenster + Messingplatte mit Seltenheitsgravur
  k.box(STEEL, 0.052, 0.02, 0.07, 0, 0.09, -0.04);
  k.box(B, 0.052, 0.022, 0.05, 0, 0.06, 0.04);
  k.box(rc, 0.054, 0.008, 0.036, 0, 0.06, 0.04, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.6 });
  // Lauf (dick, comichaft) mit Messingbändern
  k.tube(STEEL, 0.02, 0.02, 0, 0.098, -0.12, -0.64, 12);
  k.tube(B, 0.025, 0.025, 0, 0.098, -0.60, -0.645, 12);
  k.tube(BLACK, 0.012, 0.012, 0, 0.098, -0.641, -0.648, 10); // Bohrung angedeutet
  k.box(B, 0.008, 0.016, 0.008, 0, 0.122, -0.62); // Perlkorn
  k.sphere(rc, 0.008, 0, 0.132, -0.62, { emissive: rc, emissiveIntensity: 0.6 });
  // Röhrenmagazin
  k.tube(M, 0.015, 0.015, 0, 0.055, -0.12, -0.56, 10);
  k.tube(B, 0.019, 0.019, 0, 0.055, -0.54, -0.575, 10);
  // Verbindungsklammer Lauf–Magazin
  k.box(B, 0.03, 0.05, 0.02, 0, 0.077, -0.52);
  // Pump-Vorderschaft (Holz) mit Rillen
  k.tube(W, 0.03, 0.03, 0, 0.058, -0.26, -0.5, 10);
  k.tube(W, 0.03, 0.022, 0, 0.058, -0.5, -0.53, 10);
  k.tube(W, 0.022, 0.03, 0, 0.058, -0.23, -0.26, 10);
  for (let i = 0; i < 5; i++) k.tube(WD, 0.032, 0.032, 0, 0.058, -0.3 - i * 0.04, -0.312 - i * 0.04, 10);
  // Abzugsbügel + Abzug
  k.guard(STEEL, 0.026, 0.005, 0, 0.035, 0.01, Math.PI, Math.PI);
  k.box(STEEL, 0.008, 0.005, 0.06, 0, 0.009, 0.01);
  k.box(B, 0.006, 0.028, 0.007, 0, 0.035, 0.006, 0.3);
  // Holzschaft mit Pistolengriff-Schwung
  k.profile(W, [
    [0.10, 0.112], [0.20, 0.09], [0.30, 0.07], [0.40, 0.06], [0.42, 0.055], [0.43, -0.09], [0.38, -0.085],
    [0.24, -0.04], [0.13, 0.0], [0.11, -0.07], [0.09, -0.08], [0.055, -0.07], [0.06, 0.0], [0.07, 0.045], [0.10, 0.05],
  ], 0.046, 0, 0.008);
  // Schaftkappe (dunkles Holz) + Lederwicklung am Schaft
  k.profile(WD, [[0.42, 0.06], [0.445, 0.06], [0.455, -0.095], [0.43, -0.095]], 0.05, 0, 0.004);
  k.profile(LEATHER, [[0.24, 0.083], [0.31, 0.07], [0.31, -0.073], [0.24, -0.045]], 0.05, 0, 0.003);
  k.box(B, 0.052, 0.006, 0.006, 0, 0.0, 0.245, 0, 0, 0);
  k.box(B, 0.052, 0.006, 0.006, 0, 0.0, 0.305, 0, 0, 0);
  // Riemenöse
  k.ring(B, 0.012, 0.003, 0, 0.03, -0.53, 8);

  rail(k,.119,-.025,.168,.05);
  for(let j=0;j<7;j++) k.ring(WD,.023,.002,0,.057,-.268-.018*j,24);
  return k.finish('Flintbüchse', [0, 0.098, -0.65]);
}

// ---------------------------------------------------------------------------
// 3) Wespe – kompakte Maschinenpistole (~0,45 m), gelb-schwarz
export function buildWespe({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  const k = kit(THREE, toon, mesh, palette);
  const B = palette.gold;

  // Gehäuse (gelb) mit schwarzen Wespenstreifen
  k.profile(YELLOW, [[-0.2, 0.035], [-0.2, 0.11], [0.12, 0.11], [0.15, 0.085], [0.15, 0.035]], 0.05, 0, 0.006);
  for (let i = 0; i < 4; i++) k.box(BLACK, 0.053, 0.078, 0.022, 0, 0.072, -0.16 + i * 0.075);
  // Obere Schiene mit Seltenheits-Leuchtstreifen
  k.box(BLACK, 0.026, 0.012, 0.28, 0, 0.116, -0.04);
  k.box(rc, 0.014, 0.006, 0.26, 0, 0.124, -0.04, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.7 });
  // Kimme/Korn
  k.box(BLACK, 0.03, 0.025, 0.012, 0, 0.13, 0.09);
  k.box(BLACK, 0.008, 0.028, 0.01, 0, 0.13, -0.18);
  // Lauf + Stachel-Mündung
  k.tube(palette.metal, 0.014, 0.014, 0, 0.08, -0.2, -0.27, 10);
  k.tube(BLACK, 0.02, 0.02, 0, 0.08, -0.24, -0.28, 8);
  k.tube(YELLOW, 0.0205, 0.0205, 0, 0.08, -0.255, -0.265, 8);
  k.tube(BLACK,.018,.014,0,.08,-.28,-.33,24);
  for(let j=0;j<4;j++) k.ring(palette.metal,.017-j*.0006,.0016,0,.08,-.289-j*.009,20);
  // Vordergriff-Stummel
  k.profile(BLACK, [[-0.17, 0.04], [-0.135, 0.04], [-0.14, -0.035], [-0.165, -0.04]], 0.032, 0, 0.007);
  k.sphere(YELLOW, 0.016, 0, -0.04, -0.153);
  // Griff (schwarz) mit Messing-Bodenplatte
  k.profile(BLACK, [[-0.005, 0.04], [0.05, 0.04], [0.06, -0.09], [0.005, -0.09], [-0.01, -0.01]], 0.042, 0, 0.007);
  k.box(B, 0.044, 0.01, 0.06, 0, -0.092, 0.033);
  // Kurzes Magazin vor dem Abzug
  k.profile(palette.metal, [[-0.09, 0.04], [-0.055, 0.04], [-0.058, -0.05], [-0.095, -0.05]], 0.028, 0, 0.003);
  k.box(B, 0.032, 0.01, 0.042, 0, -0.054, -0.0765);
  // Abzugsbügel + Abzug
  k.guard(BLACK, 0.022, 0.005, 0, 0.03, -0.022, Math.PI, Math.PI);
  k.box(B, 0.006, 0.022, 0.007, 0, 0.03, -0.018, 0.25);
  // Klappschaft aus Draht (gelb/schwarz) + Schulterstück
  k.tube(BLACK, 0.006, 0.006, 0.018, 0.09, 0.15, 0.28, 6);
  k.tube(BLACK, 0.006, 0.006, -0.018, 0.09, 0.15, 0.28, 6);
  k.tube(BLACK, 0.006, 0.006, 0.018, 0.04, 0.15, 0.28, 6);
  k.tube(BLACK, 0.006, 0.006, -0.018, 0.04, 0.15, 0.28, 6);
  k.box(YELLOW, 0.05, 0.1, 0.022, 0, 0.065, 0.29);
  k.box(BLACK, 0.052, 0.03, 0.024, 0, 0.065, 0.29);
  // Flügelchen (kleine Messing-Spannhebel an den Seiten)
  k.box(B, 0.07, 0.012, 0.02, 0, 0.098, -0.02, 0, 0, 0);
  k.sphere(B, 0.009, 0.037, 0.098, -0.02);
  k.sphere(B, 0.009, -0.037, 0.098, -0.02);

  rail(k,.126,-.035,.225,.05,BLACK);
  for(let j=0;j<3;j++) k.box(BLACK,.032,.004,.031,0,-.011-j*.014,-.076);
  return k.finish('Wespe', [0, 0.08, -0.33]);
}

// ---------------------------------------------------------------------------
// 4) Grenzer – Sturmgewehr mit Holz-Handschutz und gebogenem Magazin (~0,9 m)
export function buildGrenzer({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  const k = kit(THREE, toon, mesh, palette);
  const M = palette.metal, W = palette.woodLight, WD = palette.woodDark, B = palette.gold;

  // Gehäuse
  k.profile(M, [[-0.17, 0.035], [-0.17, 0.12], [0.09, 0.12], [0.12, 0.09], [0.12, 0.04], [0.06, 0.03]], 0.05, 0, 0.006);
  // Deckel (Stahl) mit Spannhebel
  k.profile(STEEL, [[-0.17, 0.115], [-0.17, 0.14], [0.1, 0.135], [0.11, 0.115]], 0.042, 0, 0.004);
  k.post(B, 0.007, 0.007, 0.04, 0.035, 0.105, -0.06, 8, 0, Math.PI / 2);
  k.sphere(B, 0.011, 0.058, 0.105, -0.06);
  // Seltenheitsstreifen am Gehäuse
  k.box(rc, 0.053, 0.012, 0.2, 0, 0.1, -0.03, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.6 });
  // Holz-Handschutz (oben + unten) mit Messingbändern
  k.profile(W, [[-0.17, 0.05], [-0.17, 0.125], [-0.44, 0.118], [-0.46, 0.1], [-0.46, 0.06], [-0.44, 0.045]], 0.056, 0, 0.008);
  for (let i = 0; i < 3; i++) k.box(WD, 0.058, 0.004, 0.06, 0, 0.065 + i * 0.02, -0.30);
  k.box(B, 0.062, 0.088, 0.016, 0, 0.085, -0.455);
  k.box(B, 0.062, 0.088, 0.016, 0, 0.085, -0.18);
  // Lauf + Mündungsbremse
  k.tube(STEEL, 0.012, 0.012, 0, 0.09, -0.46, -0.6, 10);
  k.tube(STEEL, 0.02, 0.02, 0, 0.09, -0.58, -0.64, 8);
  k.tube(B, 0.022, 0.022, 0, 0.09, -0.6, -0.61, 8);
  k.box(STEEL, 0.042, 0.008, 0.012, 0, 0.09, -0.625);
  // Kleines Visier: Korn auf Stütze, Kimme hinten
  k.box(STEEL, 0.012, 0.05, 0.014, 0, 0.12, -0.56);
  k.box(STEEL, 0.026, 0.008, 0.022, 0, 0.142, -0.56);
  k.box(rc, 0.008, 0.016, 0.008, 0, 0.155, -0.56, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.6 });
  k.box(STEEL, 0.036, 0.016, 0.03, 0, 0.145, 0.07);
  k.guard(B, 0.011, 0.004, 0, 0.162, 0.07, Math.PI, 0); // kleines Ring-Visier
  // Gebogenes Magazin (Bananenform)
  const mag = [];
  const N = 6;
  for (let i = 0; i <= N; i++) { const t = i / N; mag.push([-0.112 - 0.10 * t ** 1.6, 0.04 - 0.18 * t]); }
  for (let i = N; i >= 0; i--) { const t = i / N; mag.push([-0.062 - 0.11 * t ** 1.5, 0.04 - 0.17 * t]); }
  k.profile(STEEL, mag, 0.03, 0, 0.004);
  // Abzugsbügel + Abzug
  k.guard(STEEL, 0.024, 0.005, 0, 0.03, -0.02, Math.PI, Math.PI);
  k.box(B, 0.006, 0.024, 0.007, 0, 0.032, -0.016, 0.25);
  // Pistolengriff (Holz)
  k.profile(WD, [[-0.005, 0.04], [0.05, 0.04], [0.07, -0.085], [0.062, -0.095], [0.015, -0.095], [-0.008, -0.01]], 0.04, 0, 0.006);
  // Holzschaft
  k.profile(W, [[0.11, 0.12], [0.3, 0.1], [0.32, 0.098], [0.32, -0.05], [0.28, -0.045], [0.12, 0.04]], 0.044, 0, 0.008);
  k.box(LEATHER, 0.046, 0.15, 0.02, 0, 0.024, 0.33);
  // Riemen-Öse
  k.ring(B, 0.01, 0.003, 0, 0.03, -0.42, 8);

  rail(k,.139,-.04,.196,.05);
  for(let j=0;j<6;j++) {
    const t=.18+j*.139;
    k.box(M,.033,.005,.037,0,.04-.175*t,-.087-.104*t**1.55,-.28*t);
  }
  k.ring(STEEL,.017,.0025,0,.09,-.641,24);
  k.tube(STEEL,.012,.012,0,.09,-.64,-.645,20);
  return k.finish('Grenzer', [0, 0.09, -0.645]);
}

// ---------------------------------------------------------------------------
// 5) Dreischlag – Feuerstoß-Gewehr mit dreiteiligem Mündungsaufsatz und Zielfernrohr (~1,0 m)
export function buildDreischlag({ THREE, toon, palette, mesh, rarityColor }) {
  const rc = rarityColor ?? 0xb0b0b0;
  const k = kit(THREE, toon, mesh, palette);
  const M = palette.metal, W = palette.wood, WD = palette.woodDark, B = palette.gold;

  // Gehäuse (lang, kantig)
  k.profile(M, [[-0.26, 0.04], [-0.26, 0.125], [0.1, 0.125], [0.13, 0.1], [0.13, 0.04], [0.06, 0.03]], 0.054, 0, 0.007);
  // drei Seltenheits-Kerben (Feuerstoß-Anzeige)
  for (let i = 0; i < 3; i++) k.box(rc, 0.057, 0.018, 0.014, 0, 0.08, 0.02 + i * 0.026, 0, 0, 0, { emissive: rc, emissiveIntensity: 0.6 });
  // Vorderschaft (Holz) unter dem Lauf
  k.profile(W, [[-0.26, 0.045], [-0.26, 0.095], [-0.5, 0.09], [-0.52, 0.075], [-0.5, 0.045]], 0.05, 0, 0.007);
  // Lauf
  k.tube(STEEL, 0.013, 0.013, 0, 0.1, -0.26, -0.6, 10);
  k.tube(B, 0.018, 0.018, 0, 0.1, -0.5, -0.52, 10);
  // Dreiteiliger Mündungsaufsatz: drei dicke Rohre im Dreieck, Messingmanschette, leuchtende Spitzen
  k.tube(STEEL, 0.02, 0.034, 0, 0.1, -0.58, -0.61, 9);
  k.tube(B, 0.052, 0.052, 0, 0.1, -0.61, -0.64, 12);
  k.tube(B, 0.05, 0.05, 0, 0.1, -0.69, -0.705, 12);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i * (Math.PI * 2 / 3);
    const x = Math.cos(a) * 0.031, y = 0.1 + Math.sin(a) * 0.031;
    k.tube(STEEL, 0.018, 0.018, x, y, -0.64, -0.74, 8);
    k.tube(rc, 0.019, 0.013, x, y, -0.74, -0.758, 8, { emissive: rc, emissiveIntensity: 0.6 });
  }
  // Zielfernrohr mit Messingringen
  k.tube(STEEL, 0.022, 0.022, 0, 0.19, -0.16, 0.06, 12);
  k.tube(STEEL, 0.022, 0.032, 0, 0.19, -0.16, -0.22, 12);
  k.tube(STEEL, 0.032, 0.032, 0, 0.19, -0.22, -0.26, 12);
  k.tube(STEEL, 0.022, 0.028, 0, 0.19, 0.06, 0.1, 12);
  k.tube(rc, 0.027, 0.027, 0, 0.19, -0.255, -0.262, 12, { emissive: rc, emissiveIntensity: 0.6 });
  k.post(STEEL, 0.008, 0.008, 0.02, 0, 0.222, -0.04, 8);
  k.post(STEEL, 0.008, 0.008, 0.02, 0.031, 0.19, -0.04, 8, 0, Math.PI / 2);
  for (const z of [-0.12, 0.02]) {
    k.tube(B, 0.026, 0.026, 0, 0.19, z - 0.012, z + 0.012, 12);
    k.box(B, 0.024, 0.05, 0.022, 0, 0.145, z);
  }
  // Abzugsbügel + Abzug
  k.guard(STEEL, 0.024, 0.005, 0, 0.03, -0.02, Math.PI, Math.PI);
  k.box(B, 0.006, 0.024, 0.007, 0, 0.032, -0.016, 0.25);
  // Magazin (gerade, kurz)
  k.profile(STEEL, [[-0.13, 0.04], [-0.08, 0.04], [-0.085, -0.11], [-0.135, -0.11]], 0.032, 0, 0.004);
  k.box(B, 0.036, 0.012, 0.056, 0, -0.112, -0.11);
  // Griff
  k.profile(WD, [[-0.005, 0.04], [0.05, 0.04], [0.07, -0.085], [0.062, -0.095], [0.015, -0.095], [-0.008, -0.01]], 0.04, 0, 0.006);
  // Holzschaft mit Wangenauflage
  k.profile(W, [[0.12, 0.12], [0.2, 0.13], [0.36, 0.115], [0.37, -0.06], [0.32, -0.06], [0.15, 0.03], [0.12, 0.04]], 0.046, 0, 0.008);
  k.box(LEATHER, 0.05, 0.03, 0.14, 0, 0.125, 0.26, 0.06);
  k.profile(WD, [[0.36, 0.12], [0.385, 0.12], [0.395, -0.065], [0.37, -0.065]], 0.05, 0, 0.004);

  rail(k,.126,-.084,.294,.054);
  for(let j=0;j<4;j++) k.box(M,.035,.005,.041,0,-.012-j*.026,-.108);
  k.ring(STEEL,.032,.003,0,.19,-.258,28);
  return k.finish('Dreischlag', [0, 0.1, -0.76]);
}
