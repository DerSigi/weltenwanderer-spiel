import { bevel } from '../modelDetails.js';
import { sammler, requisiten, LADEN, ROST, BLECH, LEINEN, TARN } from './baukasten.js';
import { courses, shell } from './craft.js';
// Bauernhof-Gebäude: Windmühle, Scheune, Pferdestall mit Koppel, Gemüsefeld.
// Eigenes Design, nur prozedurale Geometrie. Geometrien gleicher Farbe werden
// intern zu einem Mesh zusammengefasst (eigener kleiner Merge, kein Import).

/** Kurzschreibweise über dem gemeinsamen Sammler (baukasten.js). */
function kit(ctx) {
  const { THREE } = ctx, S = sammler(ctx), tmp = new THREE.Object3D();
  function add(color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.updateMatrix();
    S.add(color, geo.applyMatrix4(tmp.matrix));
  }
  const box = (color, w, h, d, x, y, z, rx, ry, rz) => add(color, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  /** Teil in lokalen Koordinaten (ox,oy,oz) einer um ry gedrehten Baugruppe bei (cx,cy,cz). */
  const loc = (color, geo, ox, oy, oz, cx, cy, cz, ry) => add(color, geo.translate(ox, oy, oz).rotateY(ry), cx, cy, cz);
  return { add, box, loc, S, flush: (parent) => S.fertig(parent) };
}

/** Holzzaun von (x1,z1) nach (x2,z2): Pfosten + Querlatten. */
function fenceLine(K, THREE, P, x1, z1, x2, z2, { h = 1.3, step = 2.4, rails = [0.55, 1.05], post = 0.18 } = {}) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / step));
  const ang = Math.atan2(-dz, dx);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    K.box(P.woodDark, post, h + 0.3, post, x1 + dx * t, (h + 0.3) / 2 - 0.3, z1 + dz * t);
  }
  for (const ry of rails) {
    K.box(P.woodLight, len, 0.12, 0.07, (x1 + x2) / 2, ry, (z1 + z2) / 2, 0, ang, 0);
  }
}

/** Rechteckiger Heuballen mit zwei Schnüren. */
function bale(K, THREE, P, x, y, z, ry) {
  K.loc(P.thatch, new THREE.BoxGeometry(1.2, 0.55, 0.6), 0, 0, 0, x, y, z, ry);
  for (const s of [-0.3, 0.3]) K.loc(P.woodDark, new THREE.BoxGeometry(0.05, 0.57, 0.62), s, 0, 0, x, y, z, ry);
}

// ---------------------------------------------------------------- Windmühle
export function buildWindmill(ctx) {
  const { THREE, toon, palette: P, mesh, rng } = ctx;
  const g = new THREE.Group();
  const K = kit(ctx);
  const PI = Math.PI, oct = PI / 8, co = Math.cos(oct);
  const glass = 0x34465a, dark = 0x2e2118;
  K.S.tausch.set(P.plaster, LEINEN);

  // Steinsockel
  const baseTop = 2.6, rB = 3.3, rT = 3.1;
  // Sieben geschlossene Wandfelder, am achten Feld bleibt der Eingang frei.
  for(let k=1;k<8;k++) {
    const wall = new THREE.BoxGeometry(2.49,2.7,.21).rotateX(-.058)
      .translate(0,1.25,2.87).rotateY(k*PI/4);
    K.add(P.stone,wall);
  }
  K.add(P.stoneDark, new THREE.CylinderGeometry(rB + .15,rB+.2,.75,8).rotateY(oct),0,-.225,0);
  K.add(P.stoneDark, new THREE.CylinderGeometry(rT + 0.12, rT + 0.12, 0.22, 8).rotateY(oct), 0, baseTop - 0.1, 0);
  const baseAp = (y) => co * (rB + (rT - rB) * (y + 0.6) / (baseTop + 0.6));
  const ap0 = baseAp(1.2);
  for(const side of [-1,1]) {
    K.box(P.stone,.62,2.48,.21,.94*side,1.32,ap0-.09,-.058);
    K.box(P.woodDark,.12,2.3,.24,.68*side,1.4,ap0);
  }
  K.box(P.woodDark,1.5,.17,.26,0,2.51,ap0);
  for(let j=0;j<5;j++) K.box(j%2 ? P.wood : P.woodDark,.09,2.11,.24,-.58,1.38,ap0-.12-.25*j);
  for(const y of [.65,2.05]) K.box(P.metal,.12,.08,1.19,-.57,y,ap0-.62);
  K.box(P.stone, 2.2, 0.22, 0.9, 0, 0.0, ap0 + 0.45);
  K.box(P.stone, 1.8, 0.22, 0.5, 0, 0.2, ap0 + 0.3);
  // kleines Fenster im Sockel
  for (const k of [2, 6]) {
    const a = k * PI / 4, ap = baseAp(1.5);
    K.add(P.stoneDark, new THREE.BoxGeometry(0.75, 0.85, 0.14).translate(0, 0, ap).rotateY(a), 0, 1.5, 0);
    K.add(glass, new THREE.BoxGeometry(0.5, 0.6, 0.16).translate(0, 0, ap).rotateY(a), 0, 1.5, 0);
  }

  // Sprossen der kleinen Fenster und versetztes Mauerwerk.
  for (const side of [-1,1]) {
    for(const [w,h] of [[.06,.62],[.53,.06]]) K.box(P.woodLight,.07,h,w,side*(baseAp(1.5)+.086),1.5,0);
  }
  for(let k=0;k<8;k++) K.S.als('fein', () => courses(THREE,2.38,2.28,.54,.29,0xa69682,(x,y,w,h,c)=>{
    if(k===0 && Math.abs(x)<.96+w/2 || (k===2 || k===6) && Math.abs(x)<.68 && Math.abs(y-1.3)<.6) return;
    K.add(c,bevel(THREE,w,h,.087).translate(x,y+.17,baseAp(y+.17)+.008).rotateY(k*PI/4));
  }));
  // Galerie auf dem Sockel
  const gy = baseTop + 0.09, gr = 3.95;
  K.add(P.woodDark, new THREE.CylinderGeometry(gr, gr, 0.18, 8).rotateY(oct), 0, gy, 0);
  for (let k = 0; k < 8; k++) {
    const a = oct + k * PI / 4;
    K.box(P.woodDark, 0.12, 1.0, 0.12, Math.sin(a) * (gr - 0.1), gy + 0.55, Math.cos(a) * (gr - 0.1));
    const fa = k * PI / 4, segL = 2 * (gr - 0.1) * Math.sin(oct), ap = (gr - 0.1) * co;
    for (const ry of [0.55, 1.02]) K.box(P.woodLight, segL, 0.08, 0.08, Math.sin(fa) * ap, gy + ry, Math.cos(fa) * ap, 0, fa, 0);
    if(k!==0) K.add(P.woodDark, new THREE.BoxGeometry(0.12, 1.1, 0.12).rotateX(0.75).translate(0, 0, baseAp(2) + 0.35).rotateY(fa), 0, baseTop - 0.45, 0);
  }

  // Holzkörper (achteckig, konisch)
  const y0 = gy + 0.09, h = 5.8, rb = 2.85, rt = 1.95;
  K.add(P.wood, new THREE.CylinderGeometry(rt, rb, h, 8).rotateY(oct), 0, y0 + h / 2, 0);
  const rAt = (y) => rb + (rt - rb) * (y - y0) / h;
  for (const y of [y0 + 0.15, y0 + h * 0.5, y0 + h - 0.1]) {
    const r = rAt(y) + 0.06;
    K.add(P.woodDark, new THREE.CylinderGeometry(r, r + 0.02, 0.18, 8).rotateY(oct), 0, y, 0);
  }
  const L = Math.hypot(h, rb - rt), phi = Math.atan((rb - rt) / h);
  for (let k = 0; k < 8; k++) {
    const a = oct + k * PI / 4, rm = (rb + rt) / 2 + 0.03;
    K.add(P.woodDark, new THREE.BoxGeometry(0.2, L, 0.2).rotateX(-phi).rotateY(a), Math.sin(a) * rm, y0 + h / 2, Math.cos(a) * rm);
  }
  // Fenster am Körper
  const phiF = Math.atan(co * (rb - rt) / h);
  const win = (k, y) => {
    const a = k * PI / 4, ap = co * rAt(y);
    const put = (c, w, hh, d, ox = 0, oy = 0, rz = 0) => K.add(c, new THREE.BoxGeometry(w, hh, d).rotateZ(rz).translate(ox, oy, 0).rotateX(-phiF).translate(0, 0, ap).rotateY(a), 0, y, 0);
    put(P.woodLight, 0.8, 1.0, 0.12);
    put(glass, 0.58, 0.78, 0.16);
    put(P.woodLight, 0.06, 0.78, 0.2);
    put(P.woodLight, 0.58, 0.06, 0.2);
    put(P.woodDark, 0.9, 0.12, 0.3, 0, -0.55);
    put(LADEN[2], 0.32, 0.95, 0.08, -0.58, 0, 0);
    put(LADEN[2], 0.32, 0.95, 0.08, 0.58, 0, 0);
  };
  win(2, y0 + 1.7); win(6, y0 + 1.7); win(3, y0 + 3.6); win(5, y0 + 2.6); win(0, y0 + 2.4); win(1, y0 + 4.1);
  // Galerietür am Körper
  {
    const a = 7 * PI / 4, ap = co * rAt(y0 + 1.05) + 0.02;
    K.add(P.woodDark, new THREE.BoxGeometry(0.95, 2.05, 0.14).rotateX(-phiF).translate(0, 0, ap).rotateY(a), 0, y0 + 1.03, 0);
    K.add(P.woodLight, new THREE.BoxGeometry(1.1, 0.12, 0.2).rotateX(-phiF).translate(0, 0, ap - 0.1).rotateY(a), 0, y0 + 2.1, 0);
  }

  // Kappe (halbrund, mit Reet gedeckt)
  const yc = y0 + h;
  K.add(P.woodDark, new THREE.CylinderGeometry(rt + 0.3, rt + 0.3, 0.3, 8).rotateY(oct), 0, yc + 0.15, 0);
  const capR = 2.15, capL = 4.4, capZ = 0.2;
  K.add(P.thatch, new THREE.CylinderGeometry(capR, capR, capL, 12, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).scale(1, 0.9, 1), 0, yc + 0.3, capZ);
  K.box(P.woodDark, capR * 2, 0.16, capL, 0, yc + 0.32, capZ);
  for (const z of [-capL / 2 - 0.02, capL / 2 + 0.02]) {
    K.add(P.woodDark, new THREE.TorusGeometry(capR + 0.02, 0.09, 4, 12, PI).scale(1, 0.9, 1), 0, yc + 0.3, capZ + z);
  }
  K.box(P.woodDark, 0.22, 0.22, capL + 0.3, 0, yc + 0.3 + capR * 0.9, capZ);
  // Windfahne
  K.box(P.metal, 0.06, 1.2, 0.06, 0, yc + 0.3 + capR * 0.9 + 0.6, capZ - 1.2);
  K.box(P.cloth, 0.04, 0.4, 0.7, 0, yc + 0.3 + capR * 0.9 + 0.95, capZ - 1.55);
  K.add(P.gold, new THREE.SphereGeometry(0.1, 6, 4), 0, yc + 0.3 + capR * 0.9 + 1.25, capZ - 1.2);

  // Welle
  const hubY = yc + 1.25, hubZ = capZ + capL / 2 + 1.0;
  K.add(P.woodDark, new THREE.CylinderGeometry(0.26, 0.32, 1.5, 8).rotateX(PI / 2), 0, hubY, hubZ - 0.65);

  // Steert (Stütz-/Drehbalken hinten) mit Winde
  const tz0 = capZ - capL / 2 + 0.2, tz1 = -6.2, ty0 = yc + 0.6, ty1 = 0.45;
  const tl = Math.hypot(ty0 - ty1, tz0 - tz1), ta = Math.atan((tz0 - tz1) / (ty0 - ty1));
  K.box(P.woodDark, 0.28, tl, 0.28, 0, (ty0 + ty1) / 2, (tz0 + tz1) / 2, ta, 0, 0);
  for (const s of [-1, 1]) {
    const bz0 = tz0 + 0.1, by0 = yc + 0.4, bz1 = tz1 + 1.6, by1 = 3.9;
    const bl = Math.hypot(by0 - by1, bz0 - bz1);
    K.box(P.woodDark, 0.14, bl, 0.14, s * 0.9 * 0.5, (by0 + by1) / 2, (bz0 + bz1) / 2, Math.atan((bz0 - bz1) / (by0 - by1)), 0, s * 0.1);
  }
  K.add(P.woodLight, new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10).rotateZ(PI / 2), 0.3, 0.7, tz1 + 0.2);
  K.box(P.woodDark, 0.9, 0.1, 0.1, 0, 0.7, tz1 + 0.2);
  K.add(P.stoneDark, new THREE.CylinderGeometry(0.35, 0.4, 0.5, 6), 0, 0.1, tz1);

  // Mehlsäcke, Kiste, Fass vor der Tür
  const sack = (x, y, z, ry, tilt = 0) => {
    K.add(P.plaster, new THREE.SphereGeometry(0.38, 7, 5).scale(1, 1.2, 0.75).rotateZ(tilt).rotateY(ry), x, y, z);
    K.add(P.sand, new THREE.CylinderGeometry(0.07, 0.14, 0.2, 5).rotateZ(tilt), x - Math.sin(tilt) * 0.45, y + 0.45, z);
  };
  sack(1.7, 0.4, 3.9, 0.3); sack(2.45, 0.4, 3.75, -0.2); sack(2.1, 0.4, 4.5, 0.8); sack(2.05, 1.05, 4.0, 0.1, 0.15);
  sack(-1.9, 0.4, 4.1, 0.5, -0.25);
  K.box(P.woodLight, 0.85, 0.7, 0.85, -2.6, 0.35, 3.5, 0, 0.3, 0);
  K.box(P.woodDark, 0.9, 0.08, 0.9, -2.6, 0.6, 3.5, 0, 0.3, 0);
  K.add(P.wood, new THREE.CylinderGeometry(0.38, 0.38, 0.95, 10), 3.0, 0.47, 2.7);
  for (const y of [0.2, 0.75]) K.add(P.metal, new THREE.CylinderGeometry(0.41, 0.41, 0.07, 10), 3.0, y, 2.7);
  K.S.als('optik', () => {
    const R = requisiten(ctx, K.S); R.sandsaecke(-2.6, 2.6, -0.75, 2.2, 3); R.schutt(3.5, -1.6, 0.9); R.fass(3.55, 0.6); R.palette(-3.9, -0.6, 1.5, 3); R.kiste(-3.9, -0.6, 1.4, 0.45); R.kanister(2.6, 3.0, 0.7); R.unrat(0, 0.12, 0, 3.4, 3.4, 16); R.reifen(3.2, -2.7, 2);
  });
  K.flush(g);

  // Rotor (dreht sich)
  const rotor = new THREE.Group();
  rotor.position.set(0, hubY, hubZ);
  rotor.rotation.x = -0.08; // leicht geneigte Welle
  const R = kit(ctx); R.S.tausch.set(P.plaster, LEINEN);
  R.add(P.metal, new THREE.CylinderGeometry(0.42, 0.42, 0.45, 8).rotateX(PI / 2), 0, 0, 0);
  R.add(P.woodDark, new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8).rotateX(PI / 2), 0, 0, 0.35);
  const Ls = 5.7;
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + 0.3;
    const arm = (c, geo, x, y, z) => R.add(c, geo.translate(x, y, z).rotateZ(a));
    arm(P.woodDark, new THREE.BoxGeometry(0.24, Ls, 0.24), 0, Ls / 2, 0.05);
    arm(P.woodLight, new THREE.BoxGeometry(0.08, Ls - 1.0, 0.08), 1.45, (Ls + 1.0) / 2 - 0.1, -0.02);
    for (let y = 1.0; y <= Ls - 0.1; y += 0.5) arm(P.woodLight, new THREE.BoxGeometry(1.45, 0.06, 0.07), 0.78, y, -0.02);
    arm(P.plaster, new THREE.BoxGeometry(1.25, 3.3, 0.03), 0.82, 3.85, -0.09);
    arm(P.woodLight, new THREE.BoxGeometry(0.4, Ls - 1.0, 0.05), -0.32, (Ls + 1.0) / 2 - 0.1, -0.03);
  }
  R.flush(rotor);
  g.add(rotor);

  g.userData = {
    name: 'Windmühle',
    footprint: 6.8,
    update: (t) => { rotor.rotation.z = -t * 0.6; },
  };
  return g;
}

// ---------------------------------------------------------------- Scheune
export function buildBarn(ctx) {
  const { THREE, toon, palette: P, mesh, rng } = ctx;
  const g = new THREE.Group();
  const K = kit(ctx);
  const W = 8, D = 12, wallH = 4.4, rise = 3, y0 = 0.2;
  const dark = 0x2e2118, glass = 0x34465a, shingle = 0x93402f;
  const hw = W / 2, hd = D / 2;
  const ridgeY = y0 + wallH + rise, eaveY = y0 + wallH;

  K.S.innen = [W / 2 - 0.2, D / 2 - 0.2, y0, y0 + wallH];
  K.box(P.stoneDark, W + 0.4, 0.8, D + 0.4, 0, -0.2, 0);
  const wall = (w,h,d,c,[x,y,z]) => K.box(c,w,h,d,x,y,z);
  shell(wall,W,D,y0,y0+wallH,0,3.7,3.9,P.wood);
  const gable = new THREE.Shape();
  gable.moveTo(-hw,0); gable.lineTo(hw,0); gable.lineTo(0,rise);
  for (const side of [-1,1]) {
    K.add(P.wood,new THREE.ExtrudeGeometry(gable,{depth:.2,bevelEnabled:false}),0,eaveY,side*hd-(side>0 ? .2 : 0));
    K.S.als('fein', () => courses(THREE,W,1,.6,.25,P.stoneDark,(x,y,w,h,c)=>{
      if(side<0 || Math.abs(x)-w/2>=1.85) K.add(c,bevel(THREE,w,h,.105),x,y0+y,side*(hd+.02));
    }));
    K.S.als('fein', () => courses(THREE,D,1,.6,.25,P.stoneDark,(z,y,w,h,c)=>{
      K.add(c,bevel(THREE,.11,h,w),side*(hw+.02),y0+y,z);
    }));
  }

  // Bretterleisten an den Längsseiten
  const winZ = [-3.8, 3.8];
  for (const sx of [-1, 1]) {
    for (let z = -hd + 0.4; z <= hd - 0.3; z += 0.8) {
      if (winZ.some((w) => Math.abs(z - w) < 0.7)) continue;
      if (sx < 0 && Math.abs(z) < 0.9) continue;
      K.box(P.woodDark, 0.08, wallH - 1.0, 0.1, sx * (hw + 0.04), y0 + 1.0 + (wallH - 1.0) / 2, z);
    }
    for (const wz of winZ) {
      K.box(P.woodLight, 0.1, 1.15, 1.15, sx * (hw + 0.03), 3.3, wz);
      K.box(glass, 0.14, 0.85, 0.85, sx * (hw + 0.04), 3.3, wz);
      K.box(P.woodLight, 0.18, 0.07, 0.85, sx * (hw + 0.04), 3.3, wz);
      K.box(P.woodLight, 0.18, 0.85, 0.07, sx * (hw + 0.04), 3.3, wz);
      K.box(P.woodDark, 0.3, 0.1, 1.3, sx * (hw + 0.1), 2.7, wz);
    }
  }
  // Seitentür (-x)
  K.box(P.woodLight, 0.12, 2.5, 1.5, -hw - 0.03, y0 + 1.25, 0);
  K.box(P.woodDark, 0.16, 2.25, 1.2, -hw - 0.05, y0 + 1.12, 0);
  K.box(P.woodLight, 0.2, 0.1, 1.1, -hw - 0.08, y0 + 1.6, 0);
  K.box(P.stone, 0.6, 0.2, 1.4, -hw - 0.35, 0.05, 0);

  // Giebelleisten vorn/hinten
  const doorHalf = 1.85, doorTop = y0 + 3.9;
  for (const sz of [-1, 1]) {
    for (let x = -hw + 0.4; x <= hw - 0.3; x += 0.8) {
      const top = y0 + wallH + rise * (1 - Math.abs(x) / hw) - 0.1;
      let bot = y0 + 1.0;
      if (sz > 0 && Math.abs(x) < doorHalf + 0.3) bot = doorTop + 0.3;
      if (sz > 0 && Math.abs(x) < 1.0) bot = y0 + 6.05;
      if (top - bot < 0.2) continue;
      K.box(P.woodDark, 0.1, top - bot, 0.08, x, (top + bot) / 2, sz * (hd + 0.04));
    }
  }
  // Eckpfosten, Traufbalken
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(P.woodLight, 0.3, wallH - 0.8, 0.3, sx * hw, y0 + 0.8 + (wallH - 0.8) / 2, sz * hd);
  for (const sx of [-1, 1]) K.box(P.woodDark, 0.25, 0.25, D + 0.2, sx * (hw + 0.05), eaveY - 0.05, 0);

  // Dach
  const pitch = Math.atan2(rise, hw), slope = Math.hypot(rise, hw);
  const dx = Math.cos(pitch), dy = -Math.sin(pitch), nx = Math.sin(pitch), ny = Math.cos(pitch);
  const plateW = slope + 0.75, sc = plateW / 2 - 0.1, th = 0.28, roofD = D + 1.2;
  for (const sx of [-1, 1]) {
    const cx = (dx * sc + nx * th / 2) * sx, cy = ridgeY + dy * sc + ny * th / 2;
    K.box(P.roofRed, plateW, th, roofD, cx, cy, 0, 0, 0, -sx * pitch);
    K.S.als('fein', () => courses(THREE,roofD,plateW,.4,.39,shingle,(z,u,w,h,c)=>{
      const offset=u-.1;
      K.box(c,h+.018,.062,w,(dx*offset+nx*(th+.024))*sx,ridgeY+dy*offset+ny*(th+.024),z,0,0,-sx*(pitch-.083));
    }));
    // Windbretter
    for (const sz of [-1, 1]) K.box(P.woodLight, plateW, 0.3, 0.12, (dx * sc + nx * 0.02) * sx, ridgeY + dy * sc + ny * 0.02, sz * (roofD / 2 + 0.03), 0, 0, -sx * pitch);
  }
  K.box(P.woodDark, 0.5, 0.5, roofD + 0.2, 0, ridgeY + 0.22, 0, 0, 0, Math.PI / 4);

  // Großes Doppeltor (+z)
  const fz = hd;

  K.box(P.thatch, 1.6, 0.9, 0.06, -0.8, y0 + 0.45, fz + 0.02);
  for (const sx of [-1, 1]) K.box(P.woodLight, 0.3, doorTop - y0 + 0.3, 0.26, sx * (doorHalf + 0.15), (doorTop + y0 + 0.3) / 2, fz + 0.05);
  K.box(P.woodLight, doorHalf * 2 + 0.6, 0.35, 0.26, 0, doorTop + 0.15, fz + 0.05);
  const leafW = doorHalf, leafH = doorTop - y0 - 0.1;
  const leaf = (hx, open, side) => {
    // side=-1: linker Flügel (Scharnier links), +1: rechts
    const ry = side * open, cx = hx, cz = fz + 0.12, cy = y0 + 0.05 + leafH / 2;
    const ox = -side * leafW / 2;
    K.loc(P.wood, new THREE.BoxGeometry(leafW - 0.04, leafH, 0.12), ox, 0, 0, cx, cy, cz, ry);
    for (let x = -leafW / 2 + 0.3; x < leafW / 2 - 0.1; x += 0.45) K.loc(P.woodDark, new THREE.BoxGeometry(0.05, leafH - 0.2, 0.14), ox + x, 0, 0, cx, cy, cz, ry);
    for (const y of [-leafH / 2 + 0.15, 0, leafH / 2 - 0.15]) K.loc(P.woodLight, new THREE.BoxGeometry(leafW - 0.1, 0.18, 0.18), ox, y, 0.02, cx, cy, cz, ry);
    const diag = Math.hypot(leafW - 0.3, leafH / 2 - 0.3), dang = Math.atan2(leafH / 2 - 0.3, leafW - 0.3);
    for (const y of [-leafH / 4, leafH / 4]) K.loc(P.woodLight, new THREE.BoxGeometry(diag, 0.16, 0.16).rotateZ(side * dang), ox, y, 0.03, cx, cy, cz, ry);
    for (const y of [-leafH / 2 + 0.4, leafH / 2 - 0.4]) K.loc(P.metal, new THREE.BoxGeometry(0.5, 0.1, 0.2), side * -0.2 + 0 * ox, y, 0.03, cx, cy, cz, ry);
  };
  leaf(-doorHalf, 0, -1);
  leaf(doorHalf, 0.8, 1);
  K.box(P.stone, doorHalf * 2 + 0.4, 0.22, 0.9, 0, 0.0, fz + 0.45);

  // Heuboden-Luke mit offenem Laden
  const ly = y0 + 5.15;
  K.box(dark, 1.4, 1.3, 0.05, 0, ly, fz + 0.02);
  K.box(P.woodLight, 1.7, 0.18, 0.2, 0, ly - 0.72, fz + 0.06);
  K.box(P.woodLight, 1.7, 0.18, 0.2, 0, ly + 0.72, fz + 0.06);
  for (const sx of [-1, 1]) K.box(P.woodLight, 0.18, 1.6, 0.2, sx * 0.8, ly, fz + 0.06);
  K.box(P.wood, 0.1, 1.3, 1.35, -0.95, ly, fz + 0.8);
  K.box(P.woodLight, 0.14, 0.14, 1.2, -0.97, ly + 0.4, fz + 0.8);
  K.box(P.woodLight, 0.14, 0.14, 1.2, -0.97, ly - 0.4, fz + 0.8);
  K.box(P.thatch, 1.1, 0.35, 0.45, 0.05, ly - 0.45, fz + 0.15, 0, 0.1, 0.05);
  // Seilwinde: Balken unter dem Giebel, Rolle, Seil, Haken mit Ballen
  const by = ridgeY - 0.75, bEnd = fz + 1.6;
  K.box(P.woodDark, 0.26, 0.26, 1.9, 0, by, fz + 0.75);
  K.box(P.woodDark, 0.14, 0.9, 0.14, 0, by - 0.5, fz + 0.3, -0.7, 0, 0);
  // kleines Schutzdach über dem Balken
  for (const sx of [-1, 1]) K.box(P.roofRed, 0.6, 0.08, 1.4, sx * 0.24, by + 0.32, fz + 1.0, 0, 0, -sx * 0.6);
  K.add(P.metal, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10).rotateZ(Math.PI / 2), 0, by - 0.25, bEnd - 0.2);
  K.box(P.metal, 0.06, 0.3, 0.06, 0, by - 0.1, bEnd - 0.2);
  const ropeTop = by - 0.3, ropeBot = y0 + 2.9;
  K.add(P.sand, new THREE.CylinderGeometry(0.025, 0.025, ropeTop - ropeBot, 4), 0, (ropeTop + ropeBot) / 2, bEnd - 0.02);
  const rl = Math.hypot(ropeTop - (ly - 0.3), bEnd - 0.4 - fz);
  K.add(P.sand, new THREE.CylinderGeometry(0.025, 0.025, rl, 4).rotateX(-Math.atan2(bEnd - 0.4 - fz, ropeTop - (ly - 0.3))), 0.18, (ropeTop + ly - 0.3) / 2, (bEnd - 0.4 + fz + 0.1) / 2);
  K.add(P.metal, new THREE.TorusGeometry(0.12, 0.03, 4, 8, Math.PI * 1.5), 0, ropeBot - 0.1, bEnd - 0.02);
  bale(K, THREE, P, 0, ropeBot - 0.55, bEnd - 0.02, 0.3);

  // Heuballen vor der Scheune
  const bz = fz + 1.6;
  bale(K, THREE, P, -3.6, 0.27, bz, 0.05); bale(K, THREE, P, -2.35, 0.27, bz + 0.1, -0.04); bale(K, THREE, P, -3.0, 0.27, bz + 0.8, 0.1);
  bale(K, THREE, P, -3.0, 0.82, bz + 0.05, 0.0); bale(K, THREE, P, -1.9, 0.27, bz + 1.0, 0.6);
  bale(K, THREE, P, -4.2, 0.27, bz + 0.9, -0.3);
  // Rundballen
  K.S.als('nur', () => { K.add(P.thatch, new THREE.CylinderGeometry(0.75, 0.75, 1.1, 12).rotateZ(Math.PI / 2).rotateY(0.4), 3.6, 0.75, bz + 2.0);
  K.add(P.woodLight, new THREE.CylinderGeometry(0.3, 0.3, 1.12, 8).rotateZ(Math.PI / 2).rotateY(0.4), 3.6, 0.75, bz + 2.0); });
  K.S.als('optik', () => {
    const R = requisiten(ctx, K.S), T = THREE;
    K.add(P.thatch, new T.LatheGeometry([[0, -0.53], [0.3, -0.55], [0.62, -0.54], [0.72, -0.48], [0.755, -0.3], [0.745, 0], [0.755, 0.3], [0.72, 0.48], [0.62, 0.54], [0.3, 0.55], [0, 0.53]].map(p => new T.Vector2(...p)), 28).rotateZ(Math.PI / 2).rotateY(0.4), 3.6, 0.75, bz + 2.0);
    // innen: Stroh, Paletten, Fässer, Werkbank an der Rückwand; Bleche auf dem Dach
    K.add(P.thatch, new T.SphereGeometry(1.5, 14, 6, 0, 6.283, 0, 1.57).scale(1, 0.55, 1.2), -2.4, y0, -3.9); for (let i = 0; i < 3; i++) bale(K, T, P, 3.1, y0 + 0.27 + i * 0.55, -4.6 + (i % 2) * 0.12, 1.55);
    R.palette(3.0, -2.9, 1.55, 4, y0); R.fass(3.3, -1.5, ROST, false, y0); R.fass(3.3, -0.85, 0x5d6b66, false, y0); R.tisch(-3.2, y0, 1.6, 1.57); R.kanister(-3.2, 1.4, 0.3, y0 + 0.76); R.kiste(-3.3, 2.9, 1.5, y0); R.unrat(0, y0, 0, 6.5, 10, 26);
    for (let i = 0; i < 6; i++) K.box(P.woodDark, W - 0.44, 0.24, 0.2, 0, eaveY - 0.26, -5 + i * 2);
    for (const [sx, u, zz, f] of [[1, 1.9, 2.4, BLECH], [1, 2.3, 1.5, ROST], [-1, 1.6, -3, ROST], [-1, 2.6, 3.6, BLECH]]) R.blech((dx * u + nx * (th + 0.1)) * sx, ridgeY + dy * u + ny * (th + 0.1), zz, [-Math.PI / 2, sx * Math.PI / 2, 0].map((v, k) => k === 0 ? v + pitch : v), 1.0, 2.0, f);
    R.sandsaecke(2.95, hd + 0.4, 0, 1.6, 4); R.reifen(-hw - 0.6, 2.6, 4); R.palette(-hw - 0.8, -2.6, 1.55, 5); R.schutt(hw + 0.8, -4.6, 1.0); R.sperre(hw + 0.9, 1.4, 1.5);
  });
  // Heugabel an der Wand
  K.box(P.woodLight, 0.06, 1.8, 0.06, 2.55, 0.95, fz + 0.35, -0.12, 0, -0.1);
  for (const o of [-0.1, 0, 0.1]) K.box(P.metal, 0.03, 0.35, 0.03, 2.65 + o, 2.0, fz + 0.24, -0.12, 0, -0.1);
  K.box(P.metal, 0.26, 0.04, 0.04, 2.64, 1.82, fz + 0.26, 0, 0, -0.1);
  // Fass an der Ecke
  K.add(P.wood, new THREE.CylinderGeometry(0.4, 0.4, 0.95, 10), hw + 0.6, 0.47, hd - 0.8);
  for (const y of [0.2, 0.75]) K.add(P.metal, new THREE.CylinderGeometry(0.42, 0.42, 0.07, 10), hw + 0.6, y, hd - 0.8);
  // Laterne über dem Tor
  K.box(P.metal, 0.1, 0.4, 0.4, 0, doorTop + 0.6, fz + 0.2);
  K.flush(g);
  const lamp = mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), toon(0xffd27a, { emissive: 0xffd27a, emissiveIntensity: 0.8 }));
  lamp.position.set(0, doorTop + 0.55, fz + 0.45); g.add(lamp);

  g.userData = { name: 'Scheune', footprint: 9.8 };
  return g;
}

// ---------------------------------------------------------------- Pferdestall
export function buildStable(ctx) {
  const { THREE, toon, palette: P, mesh, rng } = ctx;
  const g = new THREE.Group();
  const K = kit(ctx);
  const PI = Math.PI;
  // Stall: x -7..7, z -9..-3 ; Koppel: x -10..10, z -3..9
  const zb = -9, zf = -3, xL = -7, xR = 7, hBack = 2.7, hFront = 3.6;
  const zc = (zb + zf) / 2, depth = zf - zb;
  K.box(P.sand, 14, 0.2, 6, 0, 0.0, zc);
  K.box(P.stoneDark, 14.4, 0.6, 0.5, 0, -0.1, zb + 0.1);
  // Rückwand mit Bretterfugen
  K.box(P.wood, 14, hBack, 0.25, 0, hBack / 2, zb + 0.12);
  for (let y = 0.45; y < hBack; y += 0.45) K.box(P.woodDark, 14.02, 0.05, 0.29, 0, y, zb + 0.12);
  // Seitenwände (Trapez)
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(depth, 0); s.lineTo(depth, hFront); s.lineTo(0, hBack);
  for (const [x, flip] of [[xL + 0.25, 0], [xR, 0]]) {
    K.add(P.wood, new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }).rotateY(-PI / 2), x, 0, zb);
  }
  for (const x of [xL + 0.12, xR - 0.12]) for (let y = 0.45; y < hBack + 0.5; y += 0.45) {
    const zEnd = y < hBack ? zf : zb + depth * (1 - (y - hBack) / (hFront - hBack));
    const len = y < hBack ? depth - 0.3 : Math.max(0, (zf - 0.3) - zb - (depth - (zEnd - zb)) );
    if (y >= hBack) continue;
    K.box(P.woodDark, 0.29, 0.05, depth - 0.3, x, y, zc - 0.15);
  }
  // Pfosten vorne, Rähm, Kopfbänder
  const postX = [-7, -3.5, 0, 3.5, 7];
  for (const x of postX) {
    K.box(P.woodDark, 0.32, hFront, 0.32, x, hFront / 2, zf - 0.1);
    K.box(P.stoneDark, 0.5, 0.3, 0.5, x, 0.05, zf - 0.1);
    if (x > -7) K.box(P.woodDark, 0.14, 1.1, 0.14, x - 0.38, hFront - 0.6, zf - 0.1, 0, 0, -PI / 4);
    if (x < 7) K.box(P.woodDark, 0.14, 1.1, 0.14, x + 0.38, hFront - 0.6, zf - 0.1, 0, 0, PI / 4);
  }
  K.box(P.woodDark, 14.4, 0.38, 0.36, 0, hFront - 0.1, zf - 0.1);
  // Pultdach
  const ang = Math.atan((hFront - hBack) / depth), roofDepth = Math.hypot(depth, hFront - hBack) + 1.2;
  const roofY = (hFront + hBack) / 2 + 0.2;
  K.box(P.roofGreen, 15.4, 0.22, roofDepth, 0, roofY, zc + 0.05, -ang, 0, 0);
  K.S.als('fein', () => courses(THREE,15.4,roofDepth,.4,.42,0x506048,(x,v,w,h,c)=>{
    const off=v-roofDepth/2;
    K.box(c,w,.05,h+.016,x,roofY+.135+Math.sin(ang)*off,zc+.05+Math.cos(ang)*off,-ang+.06);
  }));
  for (let x = -6.5; x <= 6.6; x += 1.3) K.box(P.woodDark, 0.14, 0.2, depth + 0.4, x, roofY - 0.2, zc, -ang, 0, 0);
  K.box(P.woodLight, 15.5, 0.3, 0.1, 0, roofY + Math.sin(ang) * roofDepth / 2 - 0.05, zc + 0.05 + roofDepth / 2 + 0.02, -ang, 0, 0);

  // Boxen-Trennwände
  const divD = 4.2, divZ = zb + 0.25 + divD / 2;
  for (const x of [-3.5, 0, 3.5]) {
    K.box(P.wood, 0.14, 1.5, divD, x, 0.85, divZ);
    for (let y = 0.4; y < 1.6; y += 0.4) K.box(P.woodDark, 0.17, 0.04, divD, x, y, divZ);
    K.box(P.woodDark, 0.12, 0.12, divD, x, 2.25, divZ);
    for (let z = zb + 0.9; z < zb + divD; z += 0.6) K.box(P.woodDark, 0.07, 0.65, 0.07, x, 1.9, z);
    K.box(P.woodDark, 0.22, 2.4, 0.22, x, 1.2, zb + 0.25 + divD);
  }
  // Tröge, Heuraufen, Heu
  const bays = [-5.25, -1.75, 1.75, 5.25];
  bays.forEach((bx, i) => {
    K.box(P.woodDark, 1.7, 0.5, 0.65, bx, 0.8, zb + 0.6);
    K.box(P.thatch, 1.5, 0.08, 0.45, bx, 1.04, zb + 0.6);
    for (const sx of [-0.7, 0.7]) K.box(P.woodDark, 0.12, 0.6, 0.12, bx + sx, 0.3, zb + 0.6);
    // Raufe an der Wand
    K.box(P.woodDark, 1.8, 0.1, 0.1, bx, 2.35, zb + 0.6);
    for (let x = -0.75; x <= 0.76; x += 0.25) K.box(P.woodLight, 0.05, 0.8, 0.05, bx + x, 1.95, zb + 0.43, 0.45, 0, 0);
    K.box(P.thatch, 1.6, 0.45, 0.35, bx, 2.1, zb + 0.35);
    if (i === 0) {
      K.add(P.thatch, new THREE.SphereGeometry(1.0, 8, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), bx + 0.3, 0.1, zb + 3.0);
    }
    if (i === 2) {
      K.add(P.thatch, new THREE.SphereGeometry(0.8, 8, 4, 0, PI * 2, 0, PI / 2).scale(1.2, 0.5, 1), bx - 0.2, 0.1, zb + 2.7);
      K.add(P.metal, new THREE.CylinderGeometry(0.22, 0.18, 0.35, 8), bx + 1.1, 0.28, zb + 3.6);
    }
  });
  // Heuballen-Stapel in der letzten Box
  bale(K, THREE, P, 5.0, 0.38, -4.4, 0); bale(K, THREE, P, 5.4, 0.38, -3.75, 0.1); bale(K, THREE, P, 5.2, 0.93, -4.1, -0.05);
  // Sattel auf der Trennwand
  K.box(P.cloth, 0.55, 0.3, 0.7, 0, 2.38, zb + 2.3);
  K.box(P.woodDark, 0.6, 0.12, 0.5, 0, 2.55, zb + 2.3);
  K.box(P.metal, 0.08, 0.45, 0.04, 0.3, 2.05, zb + 2.3);

  // Koppelzaun
  const F = (x1, z1, x2, z2) => fenceLine(K, THREE, P, x1, z1, x2, z2, { h: 1.35, step: 2.5, rails: [0.5, 0.95, 1.3] });
  F(-10, zf, -10, 9); F(10, zf, 10, 9);
  F(-10, 9, -1.6, 9); F(1.6, 9, 10, 9);
  F(-10, zf, xL - 0.1, zf); F(xR + 0.1, zf, 10, zf);
  // Tor (halb offen, nach innen)
  const hx = -1.6, hz = 9, gw = 3.1, gry = 0.6;
  K.box(P.woodDark, 0.26, 1.9, 0.26, -1.6, 0.65, 9); K.box(P.woodDark, 0.26, 1.9, 0.26, 1.6, 0.65, 9);
  for (const y of [0.35, 0.8, 1.25]) K.loc(P.woodLight, new THREE.BoxGeometry(gw - 0.2, 0.12, 0.08), gw / 2, y, 0, hx, 0, hz, gry);
  for (const x of [0.15, gw - 0.25]) K.loc(P.woodLight, new THREE.BoxGeometry(0.12, 1.1, 0.08), x, 0.8, 0, hx, 0, hz, gry);
  const gd = Math.hypot(gw - 0.4, 0.9);
  K.loc(P.woodLight, new THREE.BoxGeometry(gd, 0.1, 0.08).rotateZ(Math.atan2(0.9, gw - 0.4)), gw / 2 - 0.05, 0.8, 0.06, hx, 0, hz, gry);
  // Wassertrog und Heu in der Koppel
  K.box(P.woodDark, 2.2, 0.6, 0.8, 7.4, 0.3, 6.4);
  K.box(P.water, 2.0, 0.05, 0.6, 7.4, 0.61, 6.4);
  K.box(P.woodDark, 0.12, 0.65, 0.9, 6.3, 0.32, 6.4); K.box(P.woodDark, 0.12, 0.65, 0.9, 8.5, 0.32, 6.4);
  K.add(P.thatch, new THREE.SphereGeometry(0.8, 8, 4, 0, PI * 2, 0, PI / 2).scale(1.2, 0.5, 1), -6.5, 0, 4.5);
  // Futterraufe in der Koppel
  K.add(P.woodDark, new THREE.CylinderGeometry(0.7, 0.5, 0.9, 8, 1, true), -6.5, 0.6, 4.5);
  K.add(P.woodLight, new THREE.TorusGeometry(0.7, 0.05, 4, 8).rotateX(PI / 2), -6.5, 1.05, 4.5);
  // Aufsteigeklotz
  K.box(P.stone, 0.9, 0.4, 0.6, 3.0, 0.2, 7.9); K.box(P.stone, 0.45, 0.4, 0.6, 2.8, 0.6, 7.9);
  K.S.als('optik', () => {
    const R = requisiten(ctx, K.S); R.sandsaecke(-8.4, zf + 0.45, 0, 2.4, 3); R.palette(8.6, -4.6, 0.2, 5); R.fass(8.4, -6.2); R.fass(8.5, -7.0, 0x5d6b66); R.kiste(8.6, -4.6, 0.3, 0.76); R.reifen(-8.1, -5.4, 3); R.schutt(-8.2, -7.6, 0.9); R.kanister(-1.1, -8.2, 0.4, 0.1); R.sperre(9.2, 0.4, 1.57); R.unrat(0, 0.1, zc, 12, 4.5, 22);
    for (const [x, v] of [[-4.5, 1.0], [-3.4, 1.6], [3.8, 0.6]]) R.blech(x, roofY + 0.24 + Math.sin(ang) * v, zc + 0.05 + Math.cos(ang) * v, [-Math.PI / 2 - ang, 0, 0.04], 1.0, 2.1, x > 0 ? ROST : BLECH);
  });
  K.flush(g);
  // Laterne
  const lamp = mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), toon(0xffd27a, { emissive: 0xffd27a, emissiveIntensity: 0.8 }));
  lamp.position.set(0, hFront - 0.6, zf + 0.1); g.add(lamp);
  const hang = mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), toon(P.metal));
  hang.position.set(0, hFront - 0.44, zf + 0.1); g.add(hang);

  g.userData = { name: 'Pferdestall mit Koppel', footprint: 13.6 };
  return g;
}

// ---------------------------------------------------------------- Gemüsefeld
export function buildFieldPlot(ctx) {
  const { THREE, toon, palette: P, mesh, rng } = ctx;
  const g = new THREE.Group();
  const K = kit(ctx);
  const PI = Math.PI;
  const soil = 0x8f7246, pumpkinC = 0xd9822b, cabbageC = 0xa9cf74, carrotC = 0xe0782a, crowC = 0x2a2a30;
  const hx = 7, hz = 5;
  K.box(P.dirt, 2 * hx - 0.5, 0.16, 2 * hz - 0.5, 0, 0.0, 0);
  const rows = 7, rowZ = (i) => -3.9 + i * 1.3, rowL = 2 * hx - 1.6;
  for (let i = 0; i < rows; i++) {
    K.add(soil, new THREE.CylinderGeometry(0.42, 0.42, rowL, 6, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.45, 1), 0, 0.07, rowZ(i));
  }
  const top = 0.25;
  const cabbage = (x, z) => {
    const s = 0.8 + rng() * 0.4;
    K.add(cabbageC, new THREE.IcosahedronGeometry(0.26 * s, 0).scale(1, 0.8, 1).rotateY(rng() * PI), x, top + 0.15 * s, z);
    for (let k = 0; k < 3; k++) {
      const a = rng() * 0.6 + k * 2.1;
      K.add(P.leaf, new THREE.OctahedronGeometry(0.28 * s).scale(1, 0.25, 0.6).translate(0.22 * s, 0, 0).rotateZ(0.35).rotateY(a), x, top + 0.05, z);
    }
  };
  const carrot = (x, z) => {
    K.add(carrotC, new THREE.ConeGeometry(0.07, 0.12, 5).rotateX(PI), x, top + 0.02, z);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + rng();
      K.add(P.leafDark, new THREE.ConeGeometry(0.05, 0.4, 4).translate(0, 0.2, 0).rotateZ(0.3).rotateY(a), x, top + 0.05, z);
    }
  };
  const pumpkin = (x, z) => {
    const s = 0.75 + rng() * 0.5;
    K.add(pumpkinC, new THREE.SphereGeometry(0.36 * s, 8, 5).scale(1, 0.68, 1).rotateY(rng()), x, top + 0.2 * s, z);
    K.add(P.woodDark, new THREE.CylinderGeometry(0.03, 0.05, 0.15, 5).rotateZ(0.3), x, top + 0.45 * s, z);
    for (let k = 0; k < 2; k++) {
      const a = rng() * PI * 2;
      K.add(P.leafDark, new THREE.OctahedronGeometry(0.35).scale(1, 0.15, 0.8).translate(0.5, 0, 0).rotateY(a), x, top + 0.04, z);
    }
  };
  const types = ['cabbage', 'cabbage', 'carrot', 'carrot', 'cabbage', 'pumpkin', 'pumpkin'];
  types.forEach((t, i) => {
    const z = rowZ(i);
    const step = t === 'pumpkin' ? 1.45 : t === 'carrot' ? 0.45 : 0.85;
    for (let x = -rowL / 2 + 0.4; x <= rowL / 2 - 0.3; x += step) {
      const jx = x + (rng() - 0.5) * 0.12, jz = z + (rng() - 0.5) * 0.12;
      if ((i === 3 || i === 2) && Math.abs(x - 0.6) < 0.9) continue; // Platz für Vogelscheuche
      if (rng() < 0.06) continue; // Lücken
      if (t === 'cabbage') cabbage(jx, jz);
      else if (t === 'carrot') carrot(jx, jz);
      else pumpkin(jx, jz);
    }
    if (t === 'pumpkin') K.box(P.leafDark, rowL - 0.6, 0.05, 0.08, 0, top + 0.02, z + 0.25, 0, 0.02, 0);
  });

  // Vogelscheuche (bei x=0.6, z zwischen Reihe 2 und 3)
  const sx = 0.6, sz = (rowZ(2) + rowZ(3)) / 2;
  K.box(P.woodDark, 0.14, 2.7, 0.14, sx, 1.0, sz);
  K.box(P.woodDark, 2.0, 0.1, 0.1, sx, 1.65, sz);
  K.add(P.clothBlue, new THREE.CylinderGeometry(0.28, 0.48, 1.0, 7), sx, 1.3, sz);
  K.box(P.cloth, 0.22, 0.22, 0.06, sx + 0.12, 1.15, sz + 0.39, 0, 0, 0.2);
  K.box(P.thatch, 0.16, 0.16, 0.06, sx - 0.18, 1.45, sz + 0.31, 0, 0, -0.3);
  K.add(P.sand, new THREE.CylinderGeometry(0.4, 0.42, 0.08, 7), sx, 1.05, sz);
  for (const s of [-1, 1]) {
    K.add(P.clothBlue, new THREE.CylinderGeometry(0.12, 0.17, 0.8, 6).rotateZ(PI / 2), sx + s * 0.6, 1.65, sz);
    K.add(P.thatch, new THREE.ConeGeometry(0.13, 0.35, 5).rotateZ(-s * PI / 2), sx + s * 1.12, 1.65, sz);
  }
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * PI * 2;
    K.add(P.thatch, new THREE.ConeGeometry(0.07, 0.3, 4).rotateX(PI), sx + Math.sin(a) * 0.36, 0.68, sz + Math.cos(a) * 0.36);
  }
  K.add(P.sand, new THREE.SphereGeometry(0.26, 8, 6).scale(1, 1.1, 1), sx, 2.12, sz);
  for (const s of [-1, 1]) K.add(0x2b2b2b, new THREE.CylinderGeometry(0.045, 0.045, 0.04, 6).rotateX(PI / 2), sx + s * 0.09, 2.17, sz + 0.24);
  for (let k = -2; k <= 2; k++) K.box(0x5a3a2a, 0.05, k % 2 ? 0.07 : 0.03, 0.03, sx + k * 0.045, 2.02, sz + 0.25);
  K.add(P.cloth, new THREE.TorusGeometry(0.2, 0.06, 4, 8).rotateX(PI / 2), sx, 1.86, sz);
  K.box(P.cloth, 0.12, 0.4, 0.04, sx + 0.12, 1.65, sz + 0.24, 0.1, 0, 0.2);
  // Hut (leicht schräg)
  K.add(P.thatch, new THREE.CylinderGeometry(0.52, 0.55, 0.05, 12).rotateZ(0.15), sx, 2.33, sz);
  K.add(P.thatch, new THREE.CylinderGeometry(0.17, 0.24, 0.32, 10).rotateZ(0.15), sx - 0.02, 2.5, sz);
  K.add(P.cloth, new THREE.CylinderGeometry(0.245, 0.25, 0.07, 10).rotateZ(0.15), sx - 0.01, 2.39, sz);
  // Krähe auf dem Arm
  const cx = sx + 0.85, cy = 1.82;
  K.add(crowC, new THREE.SphereGeometry(0.12, 6, 4).scale(1.4, 1, 1), cx, cy, sz);
  K.add(crowC, new THREE.SphereGeometry(0.08, 6, 4), cx + 0.15, cy + 0.1, sz);
  K.add(P.gold, new THREE.ConeGeometry(0.03, 0.1, 4).rotateZ(-PI / 2), cx + 0.26, cy + 0.09, sz);
  K.box(crowC, 0.2, 0.03, 0.1, cx - 0.22, cy + 0.04, sz, 0, 0, 0.3);

  // Niedriger Zaun mit Eingang vorne
  const F = (x1, z1, x2, z2) => fenceLine(K, THREE, P, x1, z1, x2, z2, { h: 0.85, step: 1.75, rails: [0.35, 0.72], post: 0.14 });
  F(-hx, -hz, hx, -hz); F(-hx, -hz, -hx, hz); F(hx, -hz, hx, hz);
  F(-hx, hz, -0.8, hz); F(0.8, hz, hx, hz);
  for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz], [-0.8, hz], [0.8, hz]]) K.box(P.woodLight, 0.24, 0.08, 0.24, x, 0.9, z);
  // Korb mit Ernte, Gießkanne
  K.add(P.woodLight, new THREE.CylinderGeometry(0.4, 0.3, 0.4, 10), 1.6, 0.28, hz - 0.5);
  K.add(pumpkinC, new THREE.SphereGeometry(0.2, 7, 4).scale(1, 0.7, 1), 1.55, 0.5, hz - 0.45);
  K.add(cabbageC, new THREE.IcosahedronGeometry(0.17, 0), 1.75, 0.52, hz - 0.6);
  K.add(P.metal, new THREE.CylinderGeometry(0.15, 0.17, 0.35, 8), -1.5, 0.26, hz - 0.45);
  K.box(P.metal, 0.05, 0.05, 0.35, -1.5, 0.35, hz - 0.2, 0.7, 0, 0);
  K.flush(g);

  g.userData = { name: 'Gemüsefeld', footprint: 8.7 };
  return g;
}
