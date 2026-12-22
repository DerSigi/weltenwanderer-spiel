import { bevel } from '../modelDetails.js';
import { courses } from './craft.js';
import { sammler, requisiten, flamme, feuerZeit, ROST, BLECH, LEINEN, TARN } from './baukasten.js';

// Jede Dachseite verjüngt sich zum First.
function hipRoof(T,K,cx,base,radius,h,c) {
  const pitch=Math.atan2(h,radius);
  const rows=Math.ceil(h/.26);
  for(let i=0;i<rows;i++) {
    const t=(i+.5)/rows;
    const length=Math.hypot(radius,h)/rows;
    const width=radius*2*t;
    for(let k=0;k<4;k++) K.S.als('fein', () => courses(T,width,length,.34,length,c,(x,_,w,d,color)=>{
      const tile=new T.BoxGeometry(w,.056,d+.025).rotateX(pitch-.08)
        .translate(x,base+(1-t)*h+.037,radius*t).rotateY(k*Math.PI/2);
      K.geo(color,tile,[cx,0,0]);
    }));
  }
}

// Außenposten-Bauten: Wachturm, Brücke, Palisadentor, Lagerplatz.
// Eigenes Design. Geometrien gleicher Farbe werden intern zusammengefasst (wenige Meshes).

// ---------------------------------------------------------------------------
// Hilfs-Baukasten: sammelt Geometrien je Farbe und fügt sie am Ende zusammen.
function makeKit(ctx) {
  const { THREE } = ctx, S = sammler(ctx);
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const UP = new THREE.Vector3(0, 1, 0);

  function push(color, geo, pos, rot, quat) {
    if (quat) tmpQ.copy(quat);
    else tmpQ.setFromEuler(tmpE.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, rot && rot[3] ? rot[3] : 'XYZ'));
    tmpM.compose(new THREE.Vector3(pos[0], pos[1], pos[2]), tmpQ, new THREE.Vector3(1, 1, 1));
    S.add(color, geo.applyMatrix4(tmpM));
  }

  const kit = {
    box(color, w, h, d, pos, rot) { push(color, new THREE.BoxGeometry(w, h, d), pos, rot); },
    cyl(color, rt, rb, h, seg, pos, rot) { push(color, new THREE.CylinderGeometry(rt, rb, h, seg === 8 ? 8 : Math.max(12,seg)), pos, rot); },
    cone(color, r, h, seg, pos, rot) { push(color, new THREE.ConeGeometry(r, h, seg), pos, rot); },
    geo(color, geo, pos, rot) { push(color, geo, pos, rot); },
    rock(color, r, pos, rot) { push(color, new THREE.DodecahedronGeometry(r, 1), pos, rot); },
    // Rundholz / Balken zwischen zwei Punkten
    beam(color, a, b, t, round = false, seg = 6) {
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
      const dir = Bv.clone().sub(A); const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
      const geo = round ? new THREE.CylinderGeometry(t, t, len, Math.max(seg,12)) : new THREE.BoxGeometry(t, len, t);
      const mid = A.add(Bv).multiplyScalar(0.5);
      push(color, geo, [mid.x, mid.y, mid.z], null, q);
    },
    S, finish: (group) => S.fertig(group),
  };
  return kit;
}

function flameMat(toon, c) { return toon(c, { emissive: c, emissiveIntensity: 0.8 }); }

// Fackel (Halter aus Metall, Stiel, leuchtende Flamme). Gibt Flammenmesh zurück.
function addTorch(THREE, K, toon, group, palette, x, y, z, outX, outZ) {
  const len = Math.hypot(outX, outZ) || 1; const dx = outX / len, dz = outZ / len;
  // Halterung
  K.box(palette.metal, 0.08, 0.35, 0.08, [x, y, z]);
  K.beam(palette.metal, [x, y - 0.1, z], [x + dx * 0.28, y + 0.05, z + dz * 0.28], 0.05);
  K.cyl(palette.metal, 0.09, 0.07, 0.06, 6, [x + dx * 0.3, y + 0.1, z + dz * 0.3]);
  // Stiel
  K.cyl(palette.woodDark, 0.05, 0.04, 0.7, 5, [x + dx * 0.3, y + 0.25, z + dz * 0.3]);
  K.cyl(palette.cloth, 0.08, 0.06, 0.16, 6, [x + dx * 0.3, y + 0.62, z + dz * 0.3]);
  const f = flamme(0.13, 0.42, -0.2, new THREE.ConeGeometry(0.11, 0.38, 6));
  f.position.set(x + dx * 0.3, y + 0.86, z + dz * 0.3);
  group.add(f);
  return f;
}

// ---------------------------------------------------------------------------
export function buildWatchtower(ctx) {
  const { THREE, toon, palette, rng } = ctx;
  const g = new THREE.Group();
  const K = makeKit(ctx);
  const P = palette;

  // --- Steinfundament (achteckig, abgestuft) ---
  K.cyl(P.stoneDark, 3.3, 3.6, 1.0, 8, [0, -0.5, 0], [0, Math.PI / 8, 0]);
  K.cyl(P.stone, 3.0, 3.25, 0.9, 8, [0, 0.45, 0], [0, Math.PI / 8, 0]);
  K.cyl(P.stoneDark, 3.05, 3.05, 0.12, 8, [0, 0.95, 0], [0, Math.PI / 8, 0]);
  for(let k=0;k<8;k++) K.S.als('fein', () => courses(THREE,2.31,.87,.61,.29,0xa29986,(x,y,w,h,c)=>{
    const depth=(3.25-.25*y/.9)*Math.cos(Math.PI/8);
    K.geo(c,bevel(THREE,w,h,.14).translate(x,y,depth).rotateY(k*Math.PI/4),[0,0,0]);
  }));
  // lose Steine rund ums Fundament
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.3; const r = 3.4 + rng() * 0.5;
    K.rock(rng() > 0.5 ? P.rock : P.rockDark, 0.25 + rng() * 0.25, [Math.cos(a) * r, 0.05, Math.sin(a) * r], [rng() * 3, rng() * 3, 0]);
  }
  // Steinstufen zur Leiter (Seite +Z)
  K.box(P.stone, 1.4, 0.35, 0.6, [0, 0.18, 3.35]);

  // --- Beine (schräg) ---
  const base = 2.3, top = 1.55, y0 = 1.0, yTop = 11.0;
  const leg = (sx, sz, y) => {
    const t = (y - y0) / (yTop - y0); const r = base + (top - base) * t; return [sx * r, y, sz * r];
  };
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [sx, sz] of corners) {
    K.beam(P.wood, leg(sx, sz, y0 - 0.1), leg(sx, sz, yTop + 0.2), 0.34, true, 7);
    // Steinsockel/Metallfuß
    K.box(P.stoneDark, 0.7, 0.3, 0.7, [sx * base, 1.1, sz * base]);
    K.cyl(P.metal, 0.22, 0.22, 0.25, 7, [sx * (base - 0.03), 1.4, sz * (base - 0.03)]);
  }
  // Ringbalken und Kreuzverstrebungen je Etage
  const levels = [1.5, 4.7, 7.9, 11.0];
  for (let li = 0; li < levels.length; li++) {
    const y = levels[li];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
      K.beam(P.woodDark, leg(ax, az, y), leg(bx, bz, y), 0.22);
      if (li < levels.length - 1) {
        const yn = levels[li + 1];
        // Ladderseite (+Z, i=0) bekommt nur auf unterster Etage Kreuz? -> alle Seiten Kreuz
        K.beam(P.woodLight, leg(ax, az, y + 0.1), leg(bx, bz, yn - 0.1), 0.16);
        K.beam(P.woodLight, leg(bx, bz, y + 0.1), leg(ax, az, yn - 0.1), 0.16);
      }
    }
  }
  // Zwischenpodest auf halber Höhe
  const midY = 6.3;
  for (let i = 0; i < 6; i++) {
    const x = -1.5 + i * 0.6;
    K.box(i % 2 ? P.woodLight : P.wood, 0.56, 0.12, 2.0, [x * 0.9, midY, -0.2]);
  }
  K.box(P.woodDark, 3.0, 0.18, 0.18, [0, midY - 0.15, 0.85]);
  K.box(P.woodDark, 3.0, 0.18, 0.18, [0, midY - 0.15, -1.25]);

  // --- Leitern ---
  const ladder = (x0, z0, ya, yb, zb) => {
    // Holme von (x0, ya, z0) nach (x0, yb, zb)
    for (const s of [-0.3, 0.3]) K.beam(P.woodDark, [x0 + s, ya, z0], [x0 + s, yb, zb], 0.09);
    const n = Math.floor((yb - ya) / 0.38);
    for (let i = 1; i < n; i++) {
      const t = i / n; const y = ya + (yb - ya) * t, z = z0 + (zb - z0) * t;
      K.box(P.woodLight, 0.6, 0.06, 0.07, [x0, y, z]);
    }
  };
  ladder(0, 3.05, 0.35, midY + 0.9, 0.95);          // unten: außen schräg am Fundament hoch
  ladder(0.6, -0.9, midY, yTop + 1.0, -0.35);       // innen: Podest -> Plattform (durch Luke)

  // --- Hauptplattform ---
  const PY = yTop + 0.25, half = 2.15;
  K.box(P.woodDark, half * 2 + 0.3, 0.3, half * 2 + 0.3, [0, PY - 0.2, 0]);
  for (let i = 0; i < 8; i++) {
    const x = -half + 0.27 + i * 0.54;
    if (i === 5) { // Luke
      K.box(P.wood, 0.5, 0.1, half * 2 - 1.2, [x, PY, -half + 0.6 + (half * 2 - 1.2) / 2 + 0.55]);
      continue;
    }
    K.box(i % 2 ? P.woodLight : P.wood, 0.5, 0.1, half * 2, [x, PY, 0]);
  }
  // Konsolen unter dem Plattformrand
  for (const [sx, sz] of corners) {
    K.beam(P.woodDark, leg(sx, sz, yTop - 1.3), [sx * (half - 0.05), PY - 0.3, sz * (half - 0.05)], 0.16);
  }
  // Geländer
  const postH = 1.15;
  const rp = [];
  for (let i = 0; i <= 4; i++) { const t = -half + (i / 4) * half * 2; rp.push([t, -half], [t, half], [-half, t], [half, t]); }
  const seen = new Set();
  for (const [x, z] of rp) {
    const k = x.toFixed(2) + ',' + z.toFixed(2); if (seen.has(k)) continue; seen.add(k);
    K.box(P.woodDark, 0.14, postH, 0.14, [x, PY + postH / 2, z]);
  }
  for (const y of [PY + postH, PY + 0.55]) {
    const t = y === PY + postH ? 0.14 : 0.09;
    K.box(P.wood, half * 2 + 0.14, t, t, [0, y, half]);
    K.box(P.wood, half * 2 + 0.14, t, t, [0, y, -half]);
    K.box(P.wood, t, t, half * 2 + 0.14, [half, y, 0]);
    K.box(P.wood, t, t, half * 2 + 0.14, [-half, y, 0]);
  }
  // Brustwehr-Bretter halbhoch auf Windseite (-X)
  for (let i = 0; i < 7; i++) K.box(P.woodLight, 0.06, 0.55, 0.58, [-half - 0.05, PY + 0.3, -half + 0.32 + i * 0.6]);

  // --- Dach ---
  const roofBase = PY + 2.45;
  for (const [sx, sz] of corners) K.box(P.woodDark, 0.18, roofBase - PY, 0.18, [sx * (half - 0.05), PY + (roofBase - PY) / 2, sz * (half - 0.05)]);
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    K.beam(P.woodDark, [ax * half, roofBase, az * half], [bx * half, roofBase, bz * half], 0.2);
    // Kopfbänder
    K.beam(P.wood, [ax * (half - 0.05), roofBase - 0.6, az * (half - 0.05)], [(ax * 0.55 + bx * 0.45) * half, roofBase, (az * 0.55 + bz * 0.45) * half], 0.1);
  }
  const roofH = 2.6;
  hipRoof(THREE,K,0,roofBase+.05,3.55/Math.SQRT2,roofH,0x495969);
  K.cone(P.roofBlue, 3.55, roofH, 4, [0, roofBase + roofH / 2 + 0.05, 0], [0, Math.PI / 4, 0]);
  K.cone(P.woodDark, 3.7, 0.25, 4, [0, roofBase + 0.05, 0], [0, Math.PI / 4, 0]); // Traufkante
  K.cone(P.woodDark, 0.4, 0.5, 4, [0, roofBase + roofH + 0.05, 0], [0, Math.PI / 4, 0]);
  // Gratbalken
  for (const [sx, sz] of corners) K.beam(P.woodDark, [sx * 2.55, roofBase + 0.1, sz * 2.55], [0, roofBase + roofH, 0], 0.13);

  // --- Fahnenmast + Fahne ---
  const poleTop = roofBase + roofH + 2.2;
  K.cyl(P.woodDark, 0.06, 0.08, poleTop - (roofBase + roofH - 0.3), 6, [0, (poleTop + roofBase + roofH - 0.3) / 2, 0]);
  K.geo(P.gold, new THREE.SphereGeometry(0.13, 8, 6), [0, poleTop + 0.08, 0]);
  // Fahne als eigenes Mesh (weht)
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0); flagShape.lineTo(1.7, 0.08); flagShape.lineTo(1.35, -0.45); flagShape.lineTo(1.7, -0.95); flagShape.lineTo(0, -0.9);
  const flagGeo = new THREE.ShapeGeometry(flagShape);
  const flag = new THREE.Mesh(flagGeo, toon(0x5b5f50, { side: THREE.DoubleSide, surf: 'stoff', kachel: 2.2, roughness: 0.95 }));
  flag.castShadow = true;
  flag.position.set(0.06, poleTop - 0.1, 0);
  g.add(flag);
  // Wappenstreifen auf der Fahne
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.88), toon(0x857d68, { side: THREE.DoubleSide, surf: 'stoff', kachel: 2.2, roughness: 0.95 }));
  stripe.position.set(0.45, -0.44, 0.005); flag.add(stripe);

  // --- Fackelhalter an der Plattform ---
  const flames = [];
  flames.push(addTorch(THREE, K, toon, g, P, half + 0.07, PY + 0.7, half - 0.6, 1, 0));
  flames.push(addTorch(THREE, K, toon, g, P, -half + 0.6, PY + 0.7, -half - 0.07, 0, -1));
  // Fackel am Fuß neben der Leiter
  K.cyl(P.woodDark, 0.07, 0.09, 1.6, 6, [1.2, 0.8, 3.5]);
  flames.push(addTorch(THREE, K, toon, g, P, 1.2, 1.4, 3.5, 0, 0.01));

  // Kiste & Fass am Fuß
  K.box(P.woodLight, 0.8, 0.7, 0.8, [-2.4, 1.35, 2.2], [0, 0.4, 0]);
  K.cyl(P.wood, 0.38, 0.38, 0.9, 10, [2.6, 1.45, -1.9]);
  K.cyl(P.metal, 0.4, 0.4, 0.08, 10, [2.6, 1.7, -1.9]);
  K.cyl(P.metal, 0.4, 0.4, 0.08, 10, [2.6, 1.2, -1.9]);

  K.S.als('optik', () => {
    const R = requisiten(ctx, K.S); R.sandsaecke(-2.6, 3.4, 0.45, 2.4, 3); R.sandsaecke(3.5, 1.4, 1.35, 2.2, 3); R.kiste(-3.6, -1.2, 1.4); R.kiste(-3.6, -1.2, 1.5, 0.36); R.fass(-2.6, -3.3); R.kanister(3.7, -0.3, 1.3); R.sperre(1.2, -4.0, 0.1); R.schutt(3.2, -3.0, 0.8);
    // Tarnnetz an zwei Seiten der Brüstung, Bleche als Splitterschutz, Kabel nach unten
    R.plane([-half - 0.1, PY + 1.18, half + 0.1], [half + 0.1, PY + 1.18, half + 0.1], [half + 0.16, PY + 0.12, half + 0.2], [-half - 0.16, PY + 0.2, half + 0.2], 0.02); R.plane([half + 0.1, PY + 1.18, half], [half + 0.1, PY + 1.18, -half], [half + 0.2, PY + 0.1, -half], [half + 0.2, PY + 0.15, half], 0.02);
    for (let i = 0; i < 4; i++) R.blech(-1.6 + i * 1.02, PY + 0.55, -half - 0.12, [0, Math.PI, 0], 1.05, 1.1, i % 2 ? ROST : BLECH);
    R.kabel([1.5, PY + 2.3, 1.7], [2.35, 1.6, 2.35], 0.1);
  });
  K.finish(g);
  g.userData = {
    name: 'Wachturm',
    footprint: 4.2,
    winden: [{ seil: [-1, -4.1], wand: half, oben: PY + 2.2, aus: [-1, PY + 0.06, -1.3] }],
    seilpunkt: { y: PY + 2.25, boden: PY + 0.06, r: 2.6, eckig: true, seiten: [[1, 0], [-1, 0], [0, 1]] },
    update: (t) => {
      feuerZeit.value = t;
      const a = Math.sin(t * 2.3) * 0.25 + Math.sin(t * 5.1) * 0.08;
      flag.rotation.y = a; flag.scale.x = 0.92 + Math.sin(t * 3.7) * 0.08;
      flames.forEach((f, i) => { const s = 1 + Math.sin(t * 13 + i * 2) * 0.15 + Math.sin(t * 7.3 + i) * 0.1; f.scale.set(1, s, 1); });
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
export function buildBridge(ctx) {
  const { THREE, toon, palette, rng } = ctx;
  const g = new THREE.Group();
  const K = makeKit(ctx);
  const P = palette;
  const L = 24, HL = L / 2, W = 3, ARCH = 1.0;
  const deckY = (x) => ARCH * (1 - (x / HL) * (x / HL)) + 0.25; // Oberseite Deck
  const slope = (x) => -2 * ARCH * x / (HL * HL);

  // --- Kollision des Decks: eine durchgehende, glatte Fläche. Planken, Pfosten und Kreuze sind einzeln nur Optik bzw.
  // liegen hinter dem Handlauf, sonst bleibt man an Fugen und Pfosten hängen und Strahlen fallen durch die Lücken.
  K.S.als('nur', () => {
    const m = 48, hw = W / 2 + 0.05;
    for (let i = 0; i < m; i++) {
      const xa = -HL + L * i / m, xb = xa + L / m, ya = deckY(xa), yb = deckY(xb), u = 0.3, p = [];
      const q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
      q([xa, ya, -hw], [xa, ya, hw], [xb, yb, hw], [xb, yb, -hw]); q([xa, ya - u, hw], [xa, ya - u, -hw], [xb, yb - u, -hw], [xb, yb - u, hw]);
      for (const z of [-hw, hw]) q([xa, ya, z], [xa, ya - u, z], [xb, yb - u, z], [xb, yb, z]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); K.S.add(P.wood, geo);
    }
    // Handlauf und Fußleiste (höher als eine Stufe, 0,45 m) durchgehend und so breit wie die Pfosten: man gleitet daran entlang, durch die Mitte kann man schießen
    for (const z of [-W / 2 + 0.05, W / 2 - 0.05]) for (let i = 0; i < 24; i++) {
      const xa = -HL + 0.5 + (L - 1) * i / 24, xb = xa + (L - 1) / 24;
      for (const y of [0.1, 0.28, 0.46, 0.98]) K.beam(P.wood, [xa, deckY(xa) + y, z], [xb, deckY(xb) + y, z], 0.2);
    }
  });

  // --- Deckplanken ---
  const n = 44; const pw = L / n;
  for (let i = 0; i < n; i++) {
    const x = -HL + pw * (i + 0.5);
    const y = deckY(x) - 0.06; const a = Math.atan(slope(x));
    const shade = rng();
    const c = shade < 0.55 ? P.wood : shade < 0.9 ? P.woodLight : P.woodDark;
    const lang = W + 0.1 + (rng() - 0.5) * 0.12, quer = (rng() - 0.5) * 0.06;
    K.S.als('optik', () => K.box(c, pw * 0.9, 0.12, lang, [x, y, quer], [0, 0, a]));
  }
  // Längsträger unter dem Deck (Segmente)
  const seg = 12;
  for (const z of [-1.2, -0.4, 0.4, 1.2]) {
    for (let i = 0; i < seg; i++) {
      const xa = -HL + (L / seg) * i, xb = xa + L / seg;
      K.beam(P.woodDark, [xa, deckY(xa) - 0.3, z], [xb, deckY(xb) - 0.3, z], 0.3);
    }
  }
  // Randbalken außen
  for (const z of [-W / 2 - 0.05, W / 2 + 0.05]) {
    for (let i = 0; i < seg; i++) {
      const xa = -HL + (L / seg) * i, xb = xa + L / seg;
      K.beam(P.wood, [xa, deckY(xa) - 0.15, z], [xb, deckY(xb) - 0.15, z], 0.22);
    }
  }

  // --- Pfeilerjoche ---
  const bents = [-7.5, 0, 7.5];
  for (const bx of bents) {
    const top = deckY(bx) - 0.45;
    // Querjoch-Kappe
    K.box(P.woodDark, 0.4, 0.35, W + 1.0, [bx, top, 0]);
    // Steinsockel im Flussbett
    K.cyl(P.stoneDark, 1.0, 1.25, 2.2, 7, [bx, -5.0, 0], [0, 0, 0]);
    K.box(P.stone, 1.3, 1.6, W + 1.4, [bx, -5.0, 0]);
    K.cone(P.stone, 0.95, 1.1, 4, [bx, -5.0, W / 2 + 1.05], [Math.PI / 2, Math.PI / 4, 0]); // Eisbrecher
    K.cone(P.stone, 0.95, 1.1, 4, [bx, -5.0, -W / 2 - 1.05], [-Math.PI / 2, Math.PI / 4, 0]);
    // Pfähle
    const zs = [-1.6, -0.55, 0.55, 1.6];
    for (const z of zs) {
      const lean = Math.abs(z) > 1 ? Math.sign(z) * 0.35 : 0;
      K.beam(P.wood, [bx, -6.0, z + lean], [bx, top, z * 0.95], 0.2, true, 6);
    }
    // Kreuzverstrebungen
    for (const [ya, yb] of [[-4.0, -1.2], [-1.2, top - 0.2]]) {
      K.beam(P.woodLight, [bx + 0.22, ya, -1.65], [bx + 0.22, yb, 1.65], 0.12);
      K.beam(P.woodLight, [bx + 0.22, ya, 1.65], [bx + 0.22, yb, -1.65], 0.12);
    }
    K.box(P.woodDark, 0.25, 0.2, W + 0.6, [bx + 0.15, -1.2, 0]);
    // schräge Kopfbänder zu den Trägern
    for (const z of [-1.2, 1.2]) {
      K.beam(P.woodDark, [bx, top - 1.6, z], [bx - 2.0, deckY(bx - 2.0) - 0.45, z], 0.14);
      K.beam(P.woodDark, [bx, top - 1.6, z], [bx + 2.0, deckY(bx + 2.0) - 0.45, z], 0.14);
    }
  }

  // --- Widerlager an den Ufern ---
  for (const s of [-1, 1]) {
    const x = s * (HL - 0.6);
    K.box(P.stone, 1.8, 1.6, W + 1.4, [x, -0.65, 0]);
    for(const side of [-1,1]) K.S.als('fein', () => courses(THREE,1.8,1.4,.51,.35,0x918a7f,(u,y,w,h,c)=>{
      K.geo(c,bevel(THREE,w,h,.095),[x+u,y-1.42,side*(W/2+.705)]);
    }));
    K.box(P.stoneDark, 2.0, 0.25, W + 1.6, [x, 0.12, 0]);
    for (let i = 0; i < 4; i++) K.rock(P.rock, 0.35 + rng() * 0.3, [x + s * (0.6 + rng() * 0.8), -0.3 - rng() * 1.5, (rng() - 0.5) * (W + 2)], [rng(), rng(), 0]);
    for (const z of [-W / 2 - 0.4, W / 2 + 0.4]) {
      // Prellsteine am Brückenkopf
      K.cyl(P.stoneDark, 0.3, 0.38, 0.9, 6, [s * (HL + 0.2), 0.4, z]);
      K.cone(P.stone, 0.32, 0.3, 6, [s * (HL + 0.2), 1.0, z]);
    }
  }

  // --- Geländer ---
  const posts = 13;
  const railY = 1.05;
  const postX = []; for (let i = 0; i < posts; i++) postX.push(-HL + 0.6 + (L - 1.2) * i / (posts - 1));
  K.S.als('optik', () => { for (const z of [-W / 2 + 0.05, W / 2 - 0.05]) {
    for (const x of postX) {
      const y = deckY(x);
      K.box(P.woodDark, 0.16, railY + 0.15, 0.16, [x, y + railY / 2 - 0.05, z]);
      K.cone(P.woodDark, 0.12, 0.16, 4, [x, y + railY + 0.1, z], [0, Math.PI / 4, 0]);
    }
    for (let i = 0; i < posts - 1; i++) {
      const xa = postX[i], xb = postX[i + 1];
      K.beam(P.wood, [xa, deckY(xa) + railY - 0.04, z], [xb, deckY(xb) + railY - 0.04, z], 0.12);
      // Andreaskreuz-Füllung
      K.beam(P.woodLight, [xa, deckY(xa) + 0.12, z], [xb, deckY(xb) + railY - 0.15, z], 0.07);
      K.beam(P.woodLight, [xa, deckY(xa) + railY - 0.15, z], [xb, deckY(xb) + 0.12, z], 0.07);
    }
  } });
  // Laterne/Fackeln in Brückenmitte
  const flames = [];
  for (const z of [-W / 2 - 0.05, W / 2 + 0.05]) {
    const x = postX[6]; const y = deckY(x) + railY + 0.1;
    K.box(P.woodDark, 0.12, 0.9, 0.12, [x, y + 0.45, z]);
    flames.push(addTorch(THREE, K, toon, g, P, x, y + 0.7, z, 0, Math.sign(z)));
  }

  K.S.als('optik', () => { const R = requisiten(ctx, K.S); for (const s of [-1, 1]) { R.sandsaecke(s * (HL + 0.1), s * (W / 2 + 1.2), 0.1, 1.8, 3); R.fass(s * (HL + 0.5), -s * (W / 2 + 1.0)); } for (const z of [-W / 2 + 0.02, W / 2 - 0.02]) R.kabel([-HL + 0.6, 1.0, z], [HL - 0.6, 1.0, z], -0.42, 0.014); });
  K.finish(g);
  g.userData = {
    name: 'Holzbrücke', footprint: 0, span: L,
    update: (t) => (feuerZeit.value = t, flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 12 + i * 3) * 0.15 + Math.sin(t * 6.1) * 0.08, 1))),
  };
  return g;
}

// ---------------------------------------------------------------------------
export function buildGate(ctx) {
  const { THREE, toon, palette, rng } = ctx;
  const g = new THREE.Group();
  const K = makeKit(ctx);
  const P = palette;

  // Palisadenpfahl mit Spitze
  const stake = (x, z, h, r) => {
    const c = rng() > 0.5 ? P.wood : P.woodLight;
    K.cyl(c, r, r * 1.05, h + 1, 7, [x, (h - 1) / 2, z], [0, rng() * 3, 0]);
    K.cone(P.woodLight, r, r * 2.6, 7, [x, h + r * 1.3, z], [0, rng() * 3, 0]);
  };

  // --- Torturm ---
  const tower = (cx) => {
    const hw = 1.3, H = 5.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      K.beam(P.woodDark, [cx + sx * (hw + 0.1), -0.8, sz * (hw + 0.1)], [cx + sx * hw * 0.95, H + 2.3, sz * hw * 0.95], 0.2, true, 6);
    }
    // Palisadenmantel unten (bis 3.3 m)
    for (let i = 0; i < 7; i++) {
      const t = -hw + (i + 0.5) * (2 * hw / 7);
      for (const sz of [-1, 1]) K.cyl(rng() > 0.5 ? P.wood : P.woodLight, 0.19, 0.19, 4.2, 6, [cx + t, 1.1, sz * (hw + 0.02)]);
      for (const sx of [-1, 1]) K.cyl(rng() > 0.5 ? P.wood : P.woodLight, 0.19, 0.19, 4.2, 6, [cx + sx * (hw + 0.02), 1.1, t]);
    }
    // Querbinder
    for (const y of [0.8, 2.6]) {
      for (const sz of [-1, 1]) K.box(P.woodDark, 2 * hw + 0.5, 0.18, 0.14, [cx, y, sz * (hw + 0.22)]);
      for (const sx of [-1, 1]) K.box(P.woodDark, 0.14, 0.18, 2 * hw + 0.5, [cx + sx * (hw + 0.22), y, 0]);
    }
    // Plattform (auskragend)
    K.box(P.woodDark, 2 * hw + 1.0, 0.28, 2 * hw + 1.0, [cx, 3.4, 0]);
    K.box(P.wood, 2 * hw + 0.9, 0.1, 2 * hw + 0.9, [cx, 3.58, 0]);
    // Brüstung aus Brettern mit Schießscharten-Lücke
    const ph = 1.1, pe = hw + 0.42;
    for (let i = 0; i < 8; i++) {
      const t = -pe + (i + 0.5) * (2 * pe / 8);
      const hh = i === 3 || i === 4 ? ph * 0.55 : ph;
      for (const sz of [-1, 1]) K.box(i % 2 ? P.woodLight : P.wood, 2 * pe / 8 - 0.04, hh, 0.1, [cx + t, 3.6 + hh / 2, sz * pe]);
      for (const sx of [-1, 1]) K.box(i % 2 ? P.wood : P.woodLight, 0.1, hh, 2 * pe / 8 - 0.04, [cx + sx * pe, 3.6 + hh / 2, t]);
    }
    for (const sz of [-1, 1]) K.box(P.woodDark, 2 * pe + 0.2, 0.12, 0.16, [cx, 3.6 + ph, sz * pe]);
    for (const sx of [-1, 1]) K.box(P.woodDark, 0.16, 0.12, 2 * pe + 0.2, [cx + sx * pe, 3.6 + ph, 0]);
    // Dach (vierseitig, Stroh)
    const rb = H + 2.3;
    K.box(P.woodDark, 2 * hw + 0.3, 0.16, 2 * hw + 0.3, [cx, rb, 0]);
    hipRoof(THREE,K,cx,rb,2.55/Math.SQRT2,1.9,0xa68958);
    K.cone(P.thatch, 2.55, 1.9, 4, [cx, rb + 0.95, 0], [0, Math.PI / 4, 0]);
    K.cone(P.woodDark, 0.25, 0.4, 4, [cx, rb + 1.95, 0], [0, Math.PI / 4, 0]);
    K.cyl(P.woodDark, 0.04, 0.05, 1.2, 5, [cx, rb + 2.5, 0]);
  };
  const TX = 4.1;
  tower(-TX); tower(TX);

  // --- Torbogen ---
  const gw = 2.1; // halbe lichte Weite
  // Torpfosten
  for (const s of [-1, 1]) {
    K.cyl(P.woodDark, 0.3, 0.32, 5.4, 8, [s * (gw + 0.25), 1.9, 0]);
  }
  // Sturz aus zwei Balken + Bogen-Kopfbänder
  K.box(P.woodDark, 2 * TX - 1.4, 0.42, 0.55, [0, 4.45, 0]);
  K.box(P.wood, 2 * gw + 1.4, 0.3, 0.45, [0, 4.0, 0.0]);
  for (const s of [-1, 1]) {
    K.beam(P.wood, [s * (gw + 0.1), 3.0, 0.15], [s * (gw - 1.0), 3.95, 0.15], 0.2);
    K.beam(P.wood, [s * (gw + 0.1), 3.0, -0.15], [s * (gw - 1.0), 3.95, -0.15], 0.2);
  }
  // Wehrgang über dem Tor mit Spitzpfählen
  K.box(P.woodDark, 2 * TX, 0.2, 1.6, [0, 4.75, 0]);
  for (let i = 0; i < 9; i++) {
    const x = -gw - 0.3 + i * ((2 * gw + 0.6) / 8);
    K.cyl(rng() > 0.5 ? P.wood : P.woodLight, 0.16, 0.16, 1.2, 6, [x, 5.4, 0.72]);
    K.cone(P.woodLight, 0.16, 0.45, 6, [x, 6.22, 0.72]);
  }
  K.box(P.woodDark, 2 * gw + 0.9, 0.14, 0.12, [0, 5.5, 0.86]);
  // Schild über dem Tor (eigenes Emblem: Kreis mit Pfeilspitze)
  K.box(P.woodLight, 1.6, 0.8, 0.1, [0, 4.45, 0.33]);
  K.cyl(P.metal, 0.28, 0.28, 0.06, 12, [0, 4.45, 0.4], [Math.PI / 2, 0, 0]);
  K.cone(P.gold, 0.14, 0.3, 3, [0, 4.47, 0.44], [Math.PI / 2, 0, 0, 'ZXY']);

  // Torflügel sind beweglich (userData.tueren), bedient über je eine Handwinde auf beiden Seiten des rechten Pfostens
  for (const s of [-1, 1]) {
    const x = gw + 0.32, z = s * 0.72;
    K.box(P.woodDark, 0.1, 1.25, 0.3, [x - 0.24, 0.62, z]); K.box(P.woodDark, 0.1, 1.25, 0.3, [x + 0.24, 0.62, z]);
    K.S.als('optik', () => {
      K.cyl(P.wood, 0.13, 0.13, 0.4, 12, [x, 1.05, z], [0, 0, Math.PI / 2]); K.cyl(P.sand, 0.155, 0.155, 0.24, 14, [x, 1.05, z], [0, 0, Math.PI / 2]);
      K.cyl(P.metal, 0.23, 0.23, 0.035, 16, [x, 1.05, z + s * 0.2], [Math.PI / 2, 0, 0]); K.cyl(P.woodDark, 0.05, 0.05, 0.08, 10, [x, 1.05, z + s * 0.24], [Math.PI / 2, 0, 0]); K.beam(P.metal, [x - 0.08, 0.95, z + s * 0.26], [x + 0.16, 1.27, z + s * 0.26], 0.035); K.beam(P.woodLight, [x + 0.16, 1.27, z + s * 0.25], [x + 0.16, 1.27, z + s * 0.42], 0.035, true, 8);
      K.beam(P.sand, [x, 1.15, z], [x - 0.1, 4.2, z * 0.5], 0.025, true, 5);
    });
  }
  // Weg/Schwelle
  K.box(P.woodDark, 2 * gw, 0.12, 0.5, [0, 0.04, 0]);

  // --- Palisadenstücke links/rechts ---
  for (const s of [-1, 1]) {
    const start = TX + 1.65, end = TX + 7.5;
    const cnt = Math.round((end - start) / 0.42);
    for (let i = 0; i <= cnt; i++) {
      const x = s * (start + i * 0.42);
      const h = 3.2 + rng() * 0.5 - (i / cnt) * 0.3;
      stake(x, (rng() - 0.5) * 0.06, h, 0.2 + rng() * 0.03);
    }
    for (const y of [0.9, 2.4]) K.box(P.woodDark, end - start + 0.3, 0.18, 0.14, [s * (start + end) / 2, y, 0.25]);
    // schräge Stützen innen
    for (let i = 0; i < 3; i++) {
      const x = s * (start + 0.8 + i * 2.2);
      K.beam(P.woodDark, [x, 2.2, -0.25], [x, -0.3, -1.6], 0.15);
    }
    // Spanische Reiter / Stolperpfähle vorne
    const fx = s * (TX + 4.5);
    K.beam(P.woodLight, [fx - 0.8, 0.0, 2.0], [fx + 0.8, 1.5, 1.4], 0.1, true, 5);
    K.beam(P.woodLight, [fx + 0.8, 0.0, 2.0], [fx - 0.8, 1.5, 1.4], 0.1, true, 5);
    K.beam(P.woodDark, [fx - 1.0, 0.75, 1.7], [fx + 1.0, 0.75, 1.7], 0.12, true, 5);
  }

  // Fackeln an den Torpfosten
  const flames = [];
  for (const s of [-1, 1]) flames.push(addTorch(THREE, K, toon, g, P, s * (gw + 0.45), 2.6, 0.4, s * 0.2, 1));

  K.S.als('optik', () => {
    const R = requisiten(ctx, K.S);
    for (const s of [-1, 1]) { R.sperre(s * (TX + 3.2), 2.9, 0.05 * s, 2.2); R.sandsaecke(s * TX, 1.95, 0, 2.6, 4); R.fass(s * (TX + 2.2), -1.2, s > 0 ? ROST : 0x4e5342); R.reifen(s * (TX + 5.6), 0.9, 3); for (let i = 0; i < 3; i++) R.blech(s * (TX + 2.4 + i * 1.02), 1.1 + (i % 2) * 0.1, 0.38, [0.02, 0, (i - 1) * 0.03], 1.04, 2.1, i === 1 ? ROST : BLECH); }
    R.kiste(TX + 3.4, -1.3, 0.2); R.kiste(TX + 3.4, -1.3, 0.1, 0.36); R.palette(-TX - 3.6, -1.4, 0.1, 3); R.kabel([-TX, 5.6, 0.9], [TX, 5.6, 0.9], 0.3);
  });
  K.finish(g);
  g.userData = {
    name: 'Palisadentor', footprint: 7,
    tueren: [{ x: 0, y: 0.1, z: -0.25, b: gw * 2, h: 3.7, art: 'tor', fluegel: 2, griffe: [[gw + 0.2, 1.2], [gw + 0.2, -1.2]] }],
    update: (t) => (feuerZeit.value = t, flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 12 + i * 3) * 0.15 + Math.sin(t * 5.3 + i) * 0.08, 1))),
  };
  return g;
}

// ---------------------------------------------------------------------------
export function buildCampfire(ctx) {
  const { THREE, toon, palette, rng } = ctx;
  const g = new THREE.Group();
  const K = makeKit(ctx);
  const P = palette;

  // Asche-/Erdfläche
  K.cyl(P.dirt, 1.5, 1.6, 0.1, 14, [0, 0.0, 0]);
  K.cyl(P.rockDark, 0.75, 0.75, 0.04, 12, [0, 0.07, 0]);
  // Steinkreis
  const ns = 11;
  for (let i = 0; i < ns; i++) {
    const a = (i / ns) * Math.PI * 2 + rng() * 0.15;
    const r = 0.95 + rng() * 0.08;
    K.rock(rng() > 0.4 ? P.rock : P.stoneDark, 0.22 + rng() * 0.08, [Math.cos(a) * r, 0.14, Math.sin(a) * r], [rng() * 3, rng() * 3, rng() * 3]);
  }
  // Scheite (Pyramide)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    K.beam(i % 2 ? P.woodDark : P.wood, [Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.7], [Math.cos(a) * 0.08, 0.8, Math.sin(a) * 0.08], 0.07, true, 5);
  }
  // Glut
  const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.1, 10), flameMat(toon, 0xd8452a));
  ember.position.y = 0.12; g.add(ember);

  // Flammen
  const flames = [];
  const fl = [[0, 0, 0.36, 1.05], [0.2, 0.1, 0.22, 0.65], [-0.2, -0.08, 0.22, 0.7], 0, 0, 0, 0]; // sieben Zufallszahlen wie früher ziehen
  for (const q of fl) {
    const dreh = rng() * 3; if (!q) continue; const [x, z, r, h] = q, f = flamme(r, h, 0, new THREE.ConeGeometry(r, h, 6).translate(0, h / 2, 0));
    f.position.set(x, 0.14, z); f.rotation.y = dreh;
    f.userData.base = h; g.add(f); flames.push(f);
  }

  // Kochgestell mit Topf
  const tri = [[1.15, 0.3], [-0.8, 0.95], [-0.5, -1.05]];
  for (const [x, z] of tri) K.beam(P.woodDark, [x, 0, z], [0, 2.6, 0], 0.05, true, 5);
  K.cyl(P.metal, 0.015, 0.015, 0.5, 4, [0, 2.35, 0]);
  K.cyl(P.rockDark, 0.28, 0.2, 0.36, 10, [0, 1.92, 0]);
  K.cyl(P.metal, 0.3, 0.3, 0.05, 10, [0, 2.1, 0]);

  // Sitz-Baumstämme
  const logs = [[2.6, 0.3, 0.2], [-1.2, 2.4, 2.0], [-2.1, -1.6, -0.8]];
  for (const [x, z, ry] of logs) {
    const len = 1.9 + rng() * 0.4;
    K.cyl(P.wood, 0.3, 0.3, len, 9, [x, 0.27, z], [0, ry, Math.PI / 2, 'YXZ']);
    // Schnittflächen
    const dx = Math.cos(ry) * len / 2, dz = -Math.sin(ry) * len / 2;
    for (const s of [-1, 1]) K.cyl(P.woodLight, 0.26, 0.26, 0.03, 9, [x + s * dx, 0.27, z + s * dz], [0, ry, Math.PI / 2, 'YXZ']);
    // Aststummel
    K.cyl(P.woodDark, 0.06, 0.08, 0.3, 5, [x + dx * 0.3, 0.55, z + dz * 0.3], [0.3, 0, 0.2]);
  }

  // Zelt (A-Form)
  const tx = 0.8, tz = -4.0, tw = 1.5, th = 1.7, tl = 2.6, try_ = 0.25;
  const tent = new THREE.Group(); tent.position.set(tx, 0, tz); tent.rotation.y = try_;
  const TK = makeKit(ctx); TK.S.tausch.set(P.plaster, LEINEN); TK.S.tausch.set(P.sand, TARN); // Armeezelt
  const sl = Math.hypot(tw, th);
  const ang = Math.atan2(tw, th);
  for (const s of [-1, 1]) {
    TK.box(P.sand, 0.05, sl, tl, [s * tw / 2, th / 2, 0], [0, 0, s * ang]);
  }
  // Rückwand (Dreieck)
  const triShape = new THREE.Shape(); triShape.moveTo(-tw, 0); triShape.lineTo(tw, 0); triShape.lineTo(0, th); triShape.lineTo(-tw, 0);
  TK.geo(P.sand, new THREE.ExtrudeGeometry(triShape, { depth: 0.04, bevelEnabled: false }), [0, 0, -tl / 2]);
  // Vorderwand mit dunklem Eingang
  TK.geo(P.sand, new THREE.ExtrudeGeometry(triShape, { depth: 0.04, bevelEnabled: false }), [0, 0, tl / 2 - 0.04]);
  const door = new THREE.Shape(); door.moveTo(-0.55, 0); door.lineTo(0.55, 0); door.lineTo(0, 1.25); door.lineTo(-0.55, 0);
  TK.geo(P.woodDark, new THREE.ExtrudeGeometry(door, { depth: 0.02, bevelEnabled: false }), [0, 0.01, tl / 2 + 0.005]);
  // zurückgeschlagene Klappe
  const flap = new THREE.Shape(); flap.moveTo(0, 0); flap.lineTo(0.6, 0); flap.lineTo(0, 1.25); flap.lineTo(0, 0);
  TK.geo(P.plaster, new THREE.ExtrudeGeometry(flap, { depth: 0.03, bevelEnabled: false }), [0.55, 0.01, tl / 2 + 0.03], [0, -0.5, 0]);
  // Stangen, First, Heringe, Schnüre
  for (const z of [-tl / 2 - 0.05, tl / 2 + 0.05]) TK.cyl(P.woodDark, 0.04, 0.04, th + 0.35, 5, [0, (th + 0.35) / 2, z]);
  TK.cyl(P.woodDark, 0.04, 0.04, tl + 0.3, 5, [0, th + 0.02, 0], [Math.PI / 2, 0, 0]);
  TK.box(P.cloth, 0.08, 0.08, tl + 0.06, [0, th + 0.03, 0]);
  for (const s of [-1, 1]) TK.box(P.cloth, 0.06, 0.18, tl + 0.02, [s * tw * 0.82, th * 0.18, 0], [0, 0, s * ang]);
  for (const z of [-tl / 2 - 0.05, tl / 2 + 0.05]) {
    const zz = z + Math.sign(z) * 0.9;
    TK.beam(P.sand, [0, th + 0.25, z], [0, 0.05, zz], 0.02);
    TK.box(P.woodDark, 0.06, 0.25, 0.06, [0, 0.1, zz]);
  }
  for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) TK.box(P.woodDark, 0.05, 0.2, 0.05, [s * (tw + 0.2), 0.08, z]);
  // Schlafrolle vor dem Zelt
  TK.cyl(P.clothBlue, 0.2, 0.2, 0.9, 9, [0.2, 0.2, tl / 2 + 0.5], [0, 0, Math.PI / 2]);
  TK.finish(tent); g.add(tent);

  // Brennholzstapel + Axt im Hackklotz
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - row; i++) {
      K.cyl(i % 2 ? P.wood : P.woodDark, 0.13, 0.13, 1.0, 7, [3.0 + (i - (3 - row) / 2) * 0.27, 0.13 + row * 0.23, -2.4], [Math.PI / 2, 0, 0]);
    }
  }
  K.cyl(P.wood, 0.32, 0.36, 0.5, 9, [2.2, 0.25, -3.4]);
  K.cyl(P.woodLight, 0.31, 0.31, 0.02, 9, [2.2, 0.51, -3.4]);
  K.beam(P.woodLight, [2.2, 0.55, -3.4], [2.55, 1.1, -3.2], 0.04, true, 5);
  K.box(P.metal, 0.06, 0.2, 0.28, [2.2, 0.6, -3.48], [0, 0.5, -0.3]);
  // Fass und Rucksack
  K.cyl(P.wood, 0.32, 0.32, 0.75, 10, [-2.6, 0.37, -3.2]);
  K.cyl(P.metal, 0.34, 0.34, 0.07, 10, [-2.6, 0.6, -3.2]);
  K.cyl(P.metal, 0.34, 0.34, 0.07, 10, [-2.6, 0.15, -3.2]);
  K.box(P.cloth, 0.5, 0.6, 0.3, [-1.95, 0.3, 2.9], [0, 0.3, 0.1]);
  K.box(P.woodDark, 0.52, 0.12, 0.32, [-1.95, 0.62, 2.9], [0, 0.3, 0.1]);

  K.S.als('optik', () => { const R = requisiten(ctx, K.S); R.kiste(-2.7, -2.3, 0.4); R.kiste(-2.6, -2.35, 0.7, 0.36); R.kanister(-3.1, -1.6, 0.9); R.sandsaecke(3.7, -0.6, 1.5, 2.2, 3); R.unrat(0, 0.02, 0, 6, 6, 12); R.reifen(-3.4, 0.9, 1); });
  K.finish(g);
  g.userData = {
    name: 'Lagerplatz', footprint: 5,
    update: (t) => {
      feuerZeit.value = t;
      flames.forEach((f, i) => {
        const s = 1 + Math.sin(t * 11 + i * 1.7) * 0.18 + Math.sin(t * 17.3 + i * 0.9) * 0.1;
        const w = 1 + Math.sin(t * 9 + i) * 0.08;
        f.scale.set(w, s, w);
        f.rotation.z = Math.sin(t * 6 + i * 2.1) * 0.08;
      });
    },
  };
  return g;
}
