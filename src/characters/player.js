import { bevel } from '../modelDetails.js';
// Spielfigur: stilisierter Abenteurer/Söldner, gegliedert für Code-Animationen.
// Ursprung zwischen den Füßen auf dem Boden, Blick nach -Z (rechts = +X).
//
// Hierarchie (alles Pivot-Gruppen, in userData.parts):
//   root
//    └ hips (Hüfte, y≈0.95)
//       ├ legL / legR (Hüftgelenk) └ shinL / shinR (Knie) └ footL / footR (Knöchel)
//       └ torso (Taille)
//          ├ head (Hals)
//          ├ armL (Schulter) └ foreArmL (Ellbogen)
//          └ armR (Schulter) └ foreArmR (Ellbogen) └ handR (Waffen-Halterung, -Z = Laufrichtung)

// Maße (Meter)
const HIPS_Y = 0.95;          // Hüft-Pivot über Boden
const HIP_JOINT = [0.09, -0.05]; // Hüftgelenk relativ zu hips (x, y)
const THIGH = 0.42;           // Hüftgelenk -> Knie
const SHIN = 0.40;            // Knie -> Knöchel
const ANKLE_H = 0.08;         // Knöchel über Sohle
const TORSO_Y = 0.08;         // Taille relativ zu hips
const SHOULDER = [0.215, 0.40];
const NECK_Y = 0.47;
const UPPER_ARM = 0.28;
const FORE_ARM = 0.27;        // Ellbogen -> Handfläche (handR)

function shade(hex, f) {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f));
  const b = Math.min(255, Math.round((hex & 255) * f));
  return (r << 16) | (g << 8) | b;
}

// look (optional, für Skins): { jacket, skin, hair, scarf, pants, cap, leather, leatherDark, headStyle }
// headStyle: 0 Haare, 1 Mütze, 2 Feldkappe, 3 nur Grundfrisur (Platz für Helme/Masken aus Skins)
export function buildPlayer({ THREE, toon, palette, mesh, rng, bodyColor, look = null }) {
  const R = typeof rng === 'function' ? rng : () => 0.5;
  const L = look || {};
  const jacket = L.jacket ?? (bodyColor == null ? 0x3f6fa8 : bodyColor);
  const jacketDark = shade(jacket, 0.72);
  const skinTones = [0xf1c8a0, 0xe0ac84, 0xc68a62, 0x8f5f3f];
  const hairTones = [0x3b2a1e, 0x6b4428, 0xb07a3c, 0x222222, 0xd9b36a];
  const scarfTones = [palette.cloth, palette.gold, 0xd9773a, palette.leaf, 0xe8e0cc];
  const pantsTones = [0x5a5248, 0x4c5a3e, 0x6b5a44, 0x3e4450];
  const pick = (a) => a[Math.floor(R() * a.length) % a.length];
  // Zufallsfolge immer gleich ziehen, damit Figuren ohne Skin unverändert bleiben
  const skin = L.skin ?? pick(skinTones);
  const hairCol = L.hair ?? pick(hairTones);
  const scarfCol = L.scarf ?? pick(scarfTones);
  const pants = L.pants ?? pick(pantsTones);
  const headStyle = L.headStyle ?? Math.floor(R() * 3) % 3; // 0 Haare, 1 Mütze, 2 Feldkappe, 3 nur Grundfrisur
  const leather = L.leather ?? 0x6a4428, leatherDark = L.leatherDark ?? 0x3e2a1c, canvas = 0x8c8260;
  const capCol = L.cap ?? pick([0x7a3a32, 0x4f6a3a, 0xc9a55a, 0x3a4a5e]);

  // --- kleine Geometrie-Helfer ---
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  function xf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    tmpQ.setFromEuler(tmpE.set(rx, ry, rz));
    tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
    geo.applyMatrix4(tmpM);
    return geo;
  }
  const box = (w, h, d, ...a) => xf(bevel(THREE,w,h,d,.009), ...a);
  // Zylinder von y0 nach y1 (lokal), Radien oben/unten
  const cyl = (rTop, rBot, y0, y1, seg = 8, x = 0, z = 0, sx = 1, sz = 1) =>
    xf(new THREE.CylinderGeometry(rTop, rBot, Math.abs(y1 - y0), Math.max(16,seg)), x, (y0 + y1) / 2, z, 0, 0, 0, sx, 1, sz);
  const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 8, hs = 6) =>
    xf(new THREE.SphereGeometry(r, Math.max(ws,14), Math.max(hs,9)), x, y, z, 0, 0, 0, sx, sy, sz);

  // Radien entlang des Gelenks. Schräg verlaufende Falten an Knie und Ellenbogen.
  function fabric(length,top,bottom,folds) {
    const geo=new THREE.CylinderGeometry(top,bottom,length,22,26);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const t=.5-y/length;
      const a=Math.atan2(z,x);
      const f=1+.09*Math.sin(t*Math.PI)+.055*Math.cos(a*3+t*4)
        +.075*Math.sin(folds*t*6.28+.9*Math.cos(a*2))*Math.sin(t*Math.PI/2);
      pos.setXYZ(i,x*f,y-length/2,z*f*1.04);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function merge(geos) {
    let n = 0;
    const list = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of list) {
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, o);
      nor.set(g.attributes.normal.array, o);
      o += g.attributes.position.count * 3;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // Fügt einem Pivot je Farbe ein zusammengeführtes Mesh hinzu.
  function dress(pivot, byColor) {
    for (const [col, geos] of byColor) {
      if (!geos.length) continue;
      pivot.add(mesh(merge(geos), toon(col)));
    }
  }

  const pivot = (name, x, y, z, parent) => {
    const p = new THREE.Group();
    p.name = name;
    p.position.set(x, y, z);
    p.userData.rest = p.position.clone();
    parent.add(p);
    return p;
  };

  const root = new THREE.Group();
  const hips = pivot('hips', 0, HIPS_Y, 0, root);
  const torso = pivot('torso', 0, TORSO_Y, 0, hips);
  const head = pivot('head', 0, NECK_Y, 0, torso);
  const armL = pivot('armL', -SHOULDER[0], SHOULDER[1], 0, torso);
  const armR = pivot('armR', SHOULDER[0], SHOULDER[1], 0, torso);
  const foreArmL = pivot('foreArmL', 0, -UPPER_ARM, 0, armL);
  const foreArmR = pivot('foreArmR', 0, -UPPER_ARM, 0, armR);
  const legL = pivot('legL', -HIP_JOINT[0], HIP_JOINT[1], 0, hips);
  const legR = pivot('legR', HIP_JOINT[0], HIP_JOINT[1], 0, hips);
  const shinL = pivot('shinL', 0, -THIGH, 0, legL);
  const shinR = pivot('shinR', 0, -THIGH, 0, legR);
  const footL = pivot('footL', 0, -SHIN, 0, shinL);
  const footR = pivot('footR', 0, -SHIN, 0, shinR);
  // Ruhepose: Arme hängen leicht seitlich, Ellbogen minimal gebeugt
  armL.rotation.z = -0.13; armR.rotation.z = 0.13;
  foreArmL.rotation.x = 0.12; foreArmR.rotation.x = 0.12;
  for (const p of [armL, armR, foreArmL, foreArmR]) p.userData.restRot = p.rotation.clone();
  const handR = new THREE.Object3D();
  handR.name = 'handR';
  handR.position.set(0, -FORE_ARM, -0.005);
  handR.rotation.set(-Math.PI / 2, 0, 0); // -Z zeigt entlang des Unterarms (zu den Fingern)
  handR.userData.rest = handR.position.clone();
  foreArmR.add(handR);

  // ---------- Hüfte: Hosenbund, Gürtel, Taschen ----------
  dress(hips, [
    [pants, [cyl(0.155, 0.165, -0.14, 0.06, 10, 0, 0, 1, 0.78), sph(0.09, -0.085, -0.12, 0, 1, 0.8, 0.95), sph(0.09, 0.085, -0.12, 0, 1, 0.8, 0.95)]],
    [leather, [
      cyl(0.172, 0.172, -0.005, 0.05, 12, 0, 0, 1, 0.8),
      box(0.08, 0.09, 0.05, 0.15, -0.02, -0.06, 0, -0.5, 0),   // Tasche rechts vorne
      box(0.08, 0.09, 0.05, -0.15, -0.02, -0.06, 0, 0.5, 0),   // Tasche links vorne
      box(0.10, 0.08, 0.05, -0.08, -0.01, 0.13, 0, 0.2, 0),    // Tasche hinten
      box(0.05, 0.11, 0.06, 0.175, -0.03, 0.04, 0, 0, 0),      // Messer-/Magazintasche
      box(0.088, 0.02, 0.058, 0.15, 0.03, -0.06, 0, -0.5, 0),   // Taschenklappen
      box(0.088, 0.02, 0.058, -0.15, 0.03, -0.06, 0, 0.5, 0),
    ]],
  ]);

  // ---------- Beine ----------
  for (const [leg, shin, foot, s] of [[legL, shinL, footL, -1], [legR, shinR, footR, 1]]) {
    const thigh = [fabric(THIGH,.086,.064,6)];
    // Seitentasche am Oberschenkel (Cargohose)
    thigh.push(box(0.03, 0.11, 0.09, s * 0.085, -0.2, 0.0));
    const legCols = [[pants, thigh],[shade(pants,.65),[
      box(.038,.032,.105,s*.089,-.157,0,0,0,s*.08),
      box(.04,.014,.101,s*.09,-.244,0),
      sph(.011,s*.109,-.158,0,.4,1,1),
    ]]];
    if (s > 0) legCols.push([leather, [box(0.04, 0.14, 0.1, 0.095, -0.14, -0.005), cyl(0.075, 0.075, -0.18, -0.15, 8)]]);
    dress(leg, legCols);
    dress(shin, [
      [leatherDark, [
        sph(.059,0,-.013,-.049,1,1.26,.5),
        ...Array.from({length:5},(_,i)=>box(.092,.007,.012,0,-.28-i*.022,-.057,0,0,i%2 ? .13 : -.13)),
      ]],
      [pants, [sph(0.07, 0, 0, 0, 1, 1, 1, 8, 5), fabric(.27,.064,.053,5)]],
      [leather, [
        cyl(0.07, 0.066, -SHIN - 0.01, -0.25, 8),                            // Stiefelschaft
        cyl(0.077, 0.077, -0.27, -0.24, 8),                                  // Stulpe
      ]],
    ]);
    dress(foot, [
      [leather, [
        sph(0.068, 0, -0.005, 0, 1, 0.9, 1.1, 8, 5),                         // Knöchel/Ferse
        box(0.11, 0.075, 0.2, 0, -0.035, -0.06),                             // Fuß
        sph(0.055, 0, -0.035, -0.15, 1.0, 0.75, 1.0, 8, 5),                  // Stiefelkappe
      ]],
      [leatherDark, [box(0.12, 0.03, 0.27, 0, -ANKLE_H + 0.015, -0.055)]],  // Sohle
    ]);
  }

  // ---------- Oberkörper ----------
  const torsoCols = [
    [jacket, [
      cyl(0.18, 0.165, -0.04, 0.26, 10, 0, 0, 1, 0.74),        // Bauch
      cyl(0.15, 0.19, 0.26, 0.44, 10, 0, 0, 1, 0.74),          // Brust/Schulterlinie
      cyl(0.172, 0.18, -0.09, -0.03, 10, 0, 0, 1, 0.78),       // Saum
      sph(0.075, -0.2, 0.39, 0, 1, 0.9, 1),                    // Schulterkugeln
      sph(0.075, 0.2, 0.39, 0, 1, 0.9, 1),
      cyl(0.085, 0.11, 0.42, 0.5, 8, 0, 0.0, 1, 0.9),          // Kragen
    ]],
    [jacketDark, [
      box(0.09, 0.08, 0.03, -0.085, 0.28, -0.125),             // Brusttaschen
      box(0.09, 0.08, 0.03, 0.085, 0.28, -0.125),
      box(0.012, 0.5, 0.02, 0, 0.18, -0.135),                  // Reißverschluss-Leiste
      box(0.2, 0.05, 0.03, 0, 0.0, -0.13),                     // Taillenband vorne
    ]],
    [scarfCol, [
      xf(new THREE.TorusGeometry(0.085, 0.035, 5, 10), 0, 0.48, -0.005, Math.PI / 2, 0, 0, 1, 1, 0.9),
      xf(new THREE.ConeGeometry(0.06, 0.14, 4), 0.04, 0.38, -0.13, Math.PI - 0.25, 0, 0.3, 1, 1, 0.35),
    ]],
    [canvas, [
      box(0.3, 0.34, 0.15, 0, 0.22, 0.2),                      // Rucksack
      box(0.08, 0.16, 0.06, -0.18, 0.15, 0.2),                 // Seitentaschen
      box(0.08, 0.16, 0.06, 0.18, 0.15, 0.2),
    ]],
    [shade(canvas, 0.8), [
      box(0.31, 0.1, 0.165, 0, 0.36, 0.205, -0.08, 0, 0),      // Deckel
      box(0.2, 0.12, 0.04, 0, 0.14, 0.29),                     // Fronttasche
      xf(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 8), 0, 0.45, 0.2, 0, 0, Math.PI / 2), // Schlafrolle
    ]],
    [leatherDark, [
      box(0.045, 0.42, 0.02, -0.1, 0.24, -0.132, 0.06, 0, 0),  // Tragegurte vorne
      box(0.045, 0.42, 0.02, 0.1, 0.24, -0.132, 0.06, 0, 0),
      box(0.045, 0.02, 0.28, -0.1, 0.455, 0.0),                // über die Schulter
      box(0.045, 0.02, 0.28, 0.1, 0.455, 0.0),
      box(0.24, 0.03, 0.02, 0, 0.3, -0.142),                   // Brustgurt
      cyl(0.07, 0.07, 0.43, 0.47, 8, -0.11, 0.2, 1, 1),         // Riemen Schlafrolle
      cyl(0.07, 0.07, 0.43, 0.47, 8, 0.11, 0.2, 1, 1),
    ]],
  ];
  // Gesteppte Weste, Webgurte, Verschlüsse und zwei aufgesetzte Packtaschen.
  const vest=0x42493e, webbing=0x665c45, hardware=0x363634;
  const panels=[box(.303,.305,.066,0,.195,-.128),box(.23,.075,.05,0,.364,-.118)];
  const straps=[], buckles=[];
  for(const s of [-1,1]) {
    panels.push(box(.075,.335,.167,s*.14,.206,0,0,0,s*.05));
    straps.push(box(.045,.336,.018,s*.104,.285,-.162,-.093),
      box(.04,.315,.021,s*.112,.239,.293),box(.044,.075,.029,s*.112,.37,.288));
    buckles.push(box(.052,.047,.022,s*.104,.336,-.174),box(.05,.037,.026,s*.112,.269,.304));
    for(let j=0;j<3;j++) straps.push(box(.079,.012,.014,s*.05,.235+.027*j,-.162));
    for(let j=0;j<2;j++) {
      const x=s*(.036+j*.073);
      panels.push(box(.067,.126,.055,x,.146,-.177));
      straps.push(box(.064,.037,.014,x,.19,-.205,-.13));
      buckles.push(sph(.007,x,.185,-.213,1,1,.54));
    }
    straps.push(box(.026,.12,.02,s*.067,.14,.312));
    buckles.push(xf(new THREE.CylinderGeometry(.07,.07,.029,24),s*.112,.45,.2,0,0,Math.PI/2));
  }
  torsoCols.push([vest,panels],[webbing,straps],[hardware,buckles]);
  dress(torso, torsoCols);

  // ---------- Kopf ----------
  const hy=.167, dark=0x31271e;
  // Kinn, Kiefer, Wangen, Schläfen und Stirn sind getrennte Profilringe.
  const profile=[[.044,.009,-.071],[.051,.045,-.061],[.073,.068,-.038],
    [.099,.081,-.021],[.129,.09,-.01],[.153,.093,-.009],[.176,.091,-.004],
    [.193,.093,-.008],[.218,.092,-.005],[.246,.081,.003],[.271,.058,.007],[.288,.002,.008]];
  const skull=new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),36);
  const pos=skull.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const center=profile[i%profile.length][2];
    const socket=Math.exp(-((Math.abs(x)-.034)**2+(y-hy)**2)/.00029);
    pos.setZ(i,z*1.17+center+(z<0 ? socket*.007 : 0));
  }
  skull.computeVertexNormals();
  const headSkin=[cyl(.049,.057,-.019,.103,20),skull,
    xf(new THREE.SphereGeometry(.014,16,10),0,.15,-.116,.28,0,0,.76,2.4,.85),
    sph(.014,0,.132,-.126,1,.71,.95)];
  const eyes=[], face=[], lips=[];
  for(const s of [-1,1]) {
    headSkin.push(sph(.023,s*.093,.15,.003,.48,1.2,.72),sph(.011,s*.012,.129,-.119,1,.8,1));
    eyes.push(sph(.011,s*.035,hy,-.102,1.49,.62,.7));
    face.push(sph(.006,s*.035,hy,-.108,1,1,.65),
      box(.039,.006,.008,s*.035,.186,-.109,0,-s*.28,s*.115),
      box(.029,.002,.006,s*.035,.173,-.105,0,-s*.28,0));
    lips.push(sph(.012,s*.094,.15,-.001,.89,1.16,.65));
  }
  lips.push(sph(.017,0,.1,-.116,1.32,.26,.27));
  face.push(box(.035,.0018,.003,0,.102,-.121));
  const headCols=[[skin,headSkin],[dark,face],[0xd5c8b1,eyes],[shade(skin,.69),lips]];
  const hair=[sph(.097,0,.182,.033,.99,1.06,1.02)];
  for(const s of [-1,1]) hair.push(sph(.023,s*.082,.198,-.013,.55,1.96,1.81));
  if(headStyle===3) {
    // keine Haarbüschel und kein Hut: Skins setzen eigene Kopfbedeckung
  } else if(headStyle===0) {
    for(let i=0;i<17;i++) {
      const a=i*.39;
      hair.push(xf(new THREE.SphereGeometry(.026,12,8),.069*Math.cos(a),.247+R()*.017,.078*Math.sin(a),.22,.5,-.4,1.4,1.16,1.84));
    }
  } else {
    const hat=[xf(new THREE.SphereGeometry(.103,32,14,0,2*Math.PI,0,1.65),0,.216,0,0,0,0,1,.82,1.18),
      cyl(.104,.105,.205,.237,32,0,0,1,1.16)];
    if(headStyle===2) hat.push(sph(.085,0,.21,-.101,1,.061,.9));
    else for(let j=0;j<48;j++) {
      const a=j*Math.PI/24;
      hat.push(sph(.005,.104*Math.sin(a),.22,.121*Math.cos(a),.89,3.55,.89));
    }
    headCols.push([capCol,hat]);
  }
  headCols.push([hairCol,hair]);
  dress(head, headCols);

  // ---------- Arme ----------
  for (const [arm, fore, s] of [[armL, foreArmL, -1], [armR, foreArmR, 1]]) {
    dress(arm, [[jacket, [fabric(UPPER_ARM,.068,.052,6), sph(0.06, 0, -UPPER_ARM + 0.02, 0, 1, 0.8, 1, 8, 4),
      box(0.012, 0.07, 0.06, s * 0.065, -0.07, 0)]],
    ]);
    dress(fore, [
      [jacketDark, [cyl(0.064, 0.062, -0.08, 0.0, 8)]],                 // hochgekrempelter Ärmel
      [leather, [
        cyl(0.052, 0.046, -0.2, -0.07, 7),                              // Armschiene
        cyl(0.05, 0.05, -0.245, -0.19, 7),                              // Handschuh-Stulpe
        box(0.07, 0.085, 0.09, 0, -0.275, -0.008),                      // Handfläche
        ...Array.from({length:4},(_,i)=>box(.016,.054,.03,(i-1.5)*.017,-.327,-.035,.6)),            // gekrümmte Finger
        xf(new THREE.BoxGeometry(0.025, 0.06, 0.03), -s * 0.035, -0.27, -0.045, 0.5, 0, s * 0.3), // Daumen
      ]],
    ]);
  }

  root.userData = {
    name: 'Spielfigur',
    footprint: 0.4,
    height: 1.8,
    parts: { hips, torso, head, armL, armR, foreArmL, foreArmR, legL, legR, shinL, shinR, footL, footR, handR },
    style: { headStyle, skin, hairCol, scarfCol, pants, jacket },
  };
  return root;
}

// ------------------------------------------------------------------
// Posen
// ------------------------------------------------------------------

// 2-Gelenk-IK für ein Bein in der Sagittalebene (Hüfte unrotiert angenommen).
// fz: Fußziel relativ zum Hüftgelenk (−Z = vorne), fy: Fußziel relativ zum Hüftgelenk (negativ = unten).
function legIK(leg, shin, fz, fy) {
  fy += ANKLE_H; // Ziel = Knöchel
  const d = Math.min(Math.hypot(fz, fy), (THIGH + SHIN) * 0.999);
  const beta = Math.atan2(-fz, -fy); // Winkel von "unten" Richtung vorne
  const g = Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))));
  const dd = Math.acos(Math.max(-1, Math.min(1, (SHIN * SHIN + d * d - THIGH * THIGH) / (2 * SHIN * d))));
  leg.rotation.x = beta + g;
  shin.rotation.x = -(g + dd);
}

// 2-Gelenk-IK für einen Arm im Torso-Raum. target/pole: Vector3 im Torso-Raum.
function armIK(arm, fore, target, pole) {
  const V = arm.position.constructor, M = arm.matrix.constructor;
  const s = arm.position;
  const dv = new V().subVectors(target, s);
  let d = dv.length();
  const dh = dv.clone().normalize();
  d = Math.min(d, (UPPER_ARM + FORE_ARM) * 0.999);
  const g = Math.acos(Math.max(-1, Math.min(1, (UPPER_ARM * UPPER_ARM + d * d - FORE_ARM * FORE_ARM) / (2 * UPPER_ARM * d))));
  const pp = pole.clone().addScaledVector(dh, -pole.dot(dh)).normalize();
  const u = dh.clone().multiplyScalar(Math.cos(g)).addScaledVector(pp, Math.sin(g)).normalize(); // Oberarm
  const elbow = s.clone().addScaledVector(u, UPPER_ARM);
  const f = new V().subVectors(target, elbow).normalize();
  const y = u.clone().negate();
  const z = dh.clone().addScaledVector(u, -dh.dot(u)).normalize().negate();
  const x = new V().crossVectors(y, z);
  arm.quaternion.setFromRotationMatrix(new M().makeBasis(x, y, z));
  fore.rotation.set(Math.acos(Math.max(-1, Math.min(1, u.dot(f)))), 0, 0);
}

const NAMES = ['hips', 'torso', 'head', 'armL', 'armR', 'foreArmL', 'foreArmR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR', 'handR'];

/**
 * Setzt eine Pose. pose: 'idle'|'walk'|'run'|'crouch'|'crouchWalk'|'prone'|'slide'|'aim'|'dead'.
 * t: Zeit in Sekunden (Gangzyklus, Atmen). aimPitch (optional, rad, + = nach oben) neigt
 * Oberkörper und Waffe. Außer bei 'dead' wird handR so ausgerichtet, dass eine eingehängte
 * Waffe exakt nach -Z der Figur (um aimPitch geneigt) zeigt.
 */
export function posePlayer(parts, pose = 'idle', t = 0, aimPitch = 0) {
  if (!parts || !parts.hips || !parts.hips.isObject3D) return;
  const { hips, torso, head, armL, armR, foreArmL, foreArmR, legL, legR, shinL, shinR, footL, footR, handR } = parts;
  for (const n of NAMES) {
    const o = parts[n];
    if (!o) continue;
    if (o.userData.rest) o.position.copy(o.userData.rest);
    if (o.userData.restRot) o.rotation.copy(o.userData.restRot); else o.rotation.set(0, 0, 0);
  }
  handR.rotation.set(-Math.PI / 2, 0, 0);
  const V = hips.position.constructor, Q = hips.quaternion.constructor;
  const hipJ = (y) => y + HIP_JOINT[1]; // Höhe Hüftgelenk über Boden
  const breathe = Math.sin(t * 1.8) * 0.012;

  let aim = false;          // Gewehr an der Schulter
  let hold = true;          // Waffe halten
  let rhT = null;           // Ziel rechte Hand im Torso-Raum (überschreibt Standard)
  let flat = true;          // Füße waagerecht auf den Boden stellen
  let toeR = 0, toeL = 0;   // zusätzliche Fußneigung (- = Zehen nach unten)

  switch (pose) {
    case 'walk':
    case 'run': {
      const run = pose === 'run';
      const w = run ? 9.5 : 6.0, ph = t * w;
      const S = run ? 0.42 : 0.26, lift = run ? 0.2 : 0.08;
      const bob = run ? 0.05 : 0.025;
      hips.position.y = (run ? 0.9 : 0.93) + bob * Math.abs(Math.cos(ph)) - bob * 0.5;
      hips.rotation.y = Math.sin(ph) * (run ? 0.18 : 0.12);
      torso.rotation.y = -hips.rotation.y * 0.8;
      torso.rotation.x = run ? -0.28 : -0.07;
      const hj = hipJ(hips.position.y);
      for (const [leg, shin, p] of [[legL, shinL, ph], [legR, shinR, ph + Math.PI]]) {
        const fz = -S * Math.sin(p) + (run ? -0.05 : 0);
        const fy = -hj + lift * Math.max(0, Math.cos(p)) + 0.02;
        legIK(leg, shin, fz, fy);
      }
      break;
    }
    case 'crouch':
    case 'crouchWalk': {
      const moving = pose === 'crouchWalk';
      const ph = t * 5.0;
      hips.position.y = 0.6 + (moving ? 0.015 * Math.abs(Math.cos(ph)) : breathe * 0.5);
      torso.rotation.x = -0.32;
      const hj = hipJ(hips.position.y);
      if (moving) {
        hips.rotation.y = Math.sin(ph) * 0.08;
        for (const [leg, shin, p, z0] of [[legL, shinL, ph, -0.12], [legR, shinR, ph + Math.PI, 0.12]]) {
          legIK(leg, shin, z0 - 0.17 * Math.sin(p), -hj + 0.07 * Math.max(0, Math.cos(p)));
        }
      } else {
        legIK(legL, shinL, -0.24, -hj);
        legIK(legR, shinR, 0.2, -hj + 0.07);
        toeR = -0.55;
      }
      legL.rotation.z = -0.12; legR.rotation.z = 0.1;
      break;
    }
    case 'fall': {
      // Bauchlage mit ausgestreckten Armen. Beim Sturzflug neigt sich die Hüfte.
      const dive=Math.max(0,-aimPitch-.25);
      hips.position.y=.95;
      hips.rotation.x=-1.42-dive*.88;
      torso.rotation.x=.1;
      head.rotation.x=.88;
      armL.rotation.set(.15,0,-1.62); armR.rotation.set(.15,0,1.62);
      foreArmL.rotation.x=foreArmR.rotation.x=.42;
      legL.rotation.z=-.29; legR.rotation.z=.29;
      shinL.rotation.x=-.58+Math.sin(t*3)*.07; shinR.rotation.x=-.58-Math.sin(t*3)*.07;
      return;
    }
    case 'prone': {
      hips.position.y = 0.17;
      hips.rotation.x = -Math.PI / 2;
      torso.rotation.x = 0.04;
      legL.rotation.set(0, 0, -0.16); legR.rotation.set(0.0, 0, 0.12);
      shinR.rotation.x = -0.25;
      head.rotation.x = 1.05;
      rhT = new V(0.08, 0.6, 0.1);
      flat = false;
      break;
    }
    case 'down':
    case 'downCrawl': {
      // Niedergeschlagen: Bauchlage, Oberkörper auf die Unterarme gestützt, beim Kriechen abwechselnd ziehen
      hold = false; flat = false;
      const crawl = pose === 'downCrawl', ph = t * (crawl ? 3.2 : 1.2);
      const sL = crawl ? Math.sin(ph) : 0, sR = crawl ? Math.sin(ph + Math.PI) : 0;
      hips.position.y = 0.2;
      hips.rotation.x = -Math.PI / 2;
      hips.rotation.z = 0.12 + (crawl ? Math.sin(ph) * 0.06 : 0);
      torso.rotation.x = 0.32 + breathe * 2;
      head.rotation.x = 0.7;
      armL.rotation.set(1.75 + 0.35 * sL, 0, -0.25); foreArmL.rotation.x = 1.25 - 0.3 * sL;
      armR.rotation.set(1.75 + 0.35 * sR, 0, 0.25); foreArmR.rotation.x = 1.25 - 0.3 * sR;
      legL.rotation.set(0, 0, -0.18 - 0.3 * Math.max(0, sR)); shinL.rotation.x = -0.25 - 0.8 * Math.max(0, sR);
      legR.rotation.set(0, 0, 0.14 + 0.3 * Math.max(0, sL)); shinR.rotation.x = -0.35 - 0.8 * Math.max(0, sL);
      if (footL) { footL.rotation.x = 0.5; footR.rotation.x = 0.5; }
      break;
    }
    case 'slide': {
      hips.position.y = 0.3;
      hips.rotation.x = 1.0;
      torso.rotation.x = -0.4;
      legL.rotation.x = 0.4;  shinL.rotation.x = -0.05;
      legR.rotation.x = 1.0; shinR.rotation.x = -2.35; legR.rotation.z = 0.2;
      if (footL) { footL.rotation.x = -0.2; footR.rotation.x = 0.4; }
      flat = false;
      break;
    }
    case 'aim': {
      aim = true;
      hips.position.y = 0.94 + breathe * 0.3;
      hips.rotation.y = 0.18;           // leicht seitlich gedrehter Anschlag
      torso.rotation.y = -0.15;
      torso.rotation.x = -0.05;
      legIK(legL, shinL, -0.16, -hipJ(hips.position.y) + 0.0);
      legIK(legR, shinR, 0.14, -hipJ(hips.position.y) + 0.0);
      legL.rotation.z = -0.06; legR.rotation.z = 0.08;
      break;
    }
    case 'dead': {
      hold = false;
      flat = false;
      // auf dem Rücken, Oberkörper liegt auf dem Rucksack
      hips.position.y = 0.2;
      hips.rotation.x = Math.PI / 2 - 0.12;
      hips.rotation.z = 0.1;
      torso.rotation.x = 0.05;
      head.rotation.set(0.2, 0.75, 0.1);
      legL.rotation.set(0.02, 0.25, -0.25); shinL.rotation.x = -0.1;
      legR.rotation.set(0.25, -0.1, 0.12); shinR.rotation.x = -0.75;
      armL.rotation.set(-0.15, 0, -1.3); foreArmL.rotation.x = 0.15;
      armR.rotation.set(-0.15, 0, 1.15); foreArmR.rotation.x = 0.25;
      break;
    }
    default: { // idle
      hips.position.y = 0.94 + breathe * 0.4;
      torso.rotation.x = -0.03 + breathe;
      hips.rotation.y = 0.06;
      legIK(legL, shinL, -0.06, -hipJ(hips.position.y));
      legIK(legR, shinR, 0.05, -hipJ(hips.position.y));
      legL.rotation.z = -0.07; legR.rotation.z = 0.07;
      break;
    }
  }

  if (flat && footL && footR) {
    const clampA = (a) => Math.max(-1.1, Math.min(1.1, a));
    footL.rotation.x = clampA(-(hips.rotation.x + legL.rotation.x + shinL.rotation.x) + toeL);
    footR.rotation.x = clampA(-(hips.rotation.x + legR.rotation.x + shinR.rotation.x) + toeR);
  }
  if (pose === 'prone' && footL) { footL.rotation.x = 0.5; footR.rotation.x = 0.5; }

  // Oberkörper nach Zielrichtung neigen
  if (hold && aimPitch) torso.rotation.x += aimPitch * 0.75;
  // Kopf hält den Blick ungefähr waagerecht
  if (pose !== 'dead' && pose !== 'prone' && pose !== 'down' && pose !== 'downCrawl') {
    head.rotation.x = -(hips.rotation.x + torso.rotation.x) * 0.75 + (aim ? -0.12 : 0) + (hold ? aimPitch * 0.25 : 0);
    head.rotation.y = -(hips.rotation.y + torso.rotation.y) * 0.6;
  }

  if (!hold) return;

  // --- Waffenhaltung per IK ---
  // Gewehr-Richtung im Raum der Figur (Elternraum der Hüfte): -Z, um aimPitch geneigt.
  const qPitch = new Q().setFromAxisAngle(new V(1, 0, 0), aimPitch);
  const qHT = new Q().copy(hips.quaternion).multiply(torso.quaternion);   // Torso -> Figur
  const qHTinv = qHT.clone().invert();
  // Sollrichtung "vorne" und "oben" im Torso-Raum
  const fwdT = new V(0, 0, -1).applyQuaternion(qPitch).applyQuaternion(qHTinv);
  const upT = new V(0, 1, 0).applyQuaternion(qPitch).applyQuaternion(qHTinv);
  const sideT = new V().crossVectors(fwdT, upT); // rechts

  // Ziel rechte Hand: vor der Brust (Hüftanschlag) oder an der Schulter (Zielen)
  let rh;
  if (rhT) rh = rhT;
  else {
    // Ausgangspunkt: etwas unter/vor der rechten Schulter, in Figurenrichtungen
    const sh = armR.position.clone();
    rh = sh.clone()
      .addScaledVector(fwdT, aim ? 0.17 : 0.24)
      .addScaledVector(upT, aim ? -0.01 : -0.26)
      .addScaledVector(sideT, aim ? -0.1 : -0.07);
  }
  armIK(armR, foreArmR, rh, new V(0.7, -1, 0.35));

  // handR so drehen, dass ihr -Z genau fwd und +Y genau up zeigt
  const qChain = new Q().copy(qHT).multiply(armR.quaternion).multiply(foreArmR.quaternion);
  const qWant = qPitch.clone();
  handR.quaternion.copy(qChain.invert().multiply(qWant));

  // Linke Hand stützt den Handschutz ~0.32 m vor der rechten Hand
  const handPosT = handR.position.clone().applyQuaternion(foreArmR.quaternion).add(foreArmR.position)
    .applyQuaternion(armR.quaternion).add(armR.position);
  const lh = handPosT.addScaledVector(fwdT, 0.3).addScaledVector(upT, -0.035);
  armIK(armL, foreArmL, lh, new V(-0.8, -1, 0.1));
}
