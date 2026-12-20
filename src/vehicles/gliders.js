// Gleiter-Skins: freischaltbare Alternativen zum Standard-Gleitschirm (buildGlider in airship.js).
// Eigenes Design, verspielt und bunt. Gleiche Konventionen wie der Standardschirm:
// Ursprung = Tragegurt-Punkt über den Schultern, Flugrichtung -Z, +Y oben,
// Schirm/Segel ca. 2,5 m über dem Ursprung, Spannweite ca. 3–4 m.
// Im Spiel: glider.position.y = 1.45 relativ zur Figur.
// Nur THREE aus ctx, nur toon-Materialien, kein Math.random.

import { buildPlayer } from '../characters/player.js';

const SCHNUR = 0x2f2a26;
const LEDER = 0x6b4329;
const ZWEI = { side: 2 }; // THREE.DoubleSide (für dünne Flächen)

// ---------- kleiner Baukasten: Geometrien je Farbe sammeln und zusammenführen ----------
function vereinen(THREE, geos) {
  let n = 0;
  const flach = geos.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    n += ng.attributes.position.count;
    return ng;
  });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of flach) {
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

function baukasten(THREE, toon) {
  const teile = new Map();
  const tmp = new THREE.Object3D();
  const Y = new THREE.Vector3(0, 1, 0);
  function add(farbe, geo, opts) {
    const key = String(farbe) + (opts ? JSON.stringify(opts) : '');
    if (!teile.has(key)) teile.set(key, { farbe, opts, geos: [] });
    teile.get(key).geos.push(geo);
  }
  function put(farbe, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts, sx = 1, sy = 1, sz = 1) {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(sx, sy, sz);
    tmp.updateMatrix();
    geo.applyMatrix4(tmp.matrix);
    add(farbe, geo, opts);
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
      if (len < 1e-4) return;
      const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()));
      const m = A.add(B).multiplyScalar(0.5);
      g.translate(m.x, m.y, m.z);
      add(c, g, opts);
    },
    line(c, pts, r = 0.05, seg = 4, opts) {
      for (let i = 0; i < pts.length - 1; i++) k.rod(c, pts[i], pts[i + 1], r, seg, opts);
    },
    // Fläche aus Parameterfunktion f(u,v) -> [x,y,z], u,v in 0..1
    flaeche(c, f, nu, nv, opts) {
      const pos = [], idx = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j, b = a + 1, cc = a + nv + 1, d = cc + 1;
        idx.push(a, cc, b, b, cc, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      add(c, g, opts);
    },
    // fertige Meshes erzeugen (in Gruppe g)
    build(g, mesh) {
      for (const { farbe, opts, geos } of teile.values()) g.add(mesh(vereinen(THREE, geos), toon(farbe, opts)));
      teile.clear();
      return g;
    },
  };
  return k;
}

// Tragegurte: zwei Gurte mit Ringen + Karabiner am Ursprung
const GURTE = [[-0.22, 0.75, 0.0], [0.22, 0.75, 0.0]];
function tragegurte(THREE, k, P, farbe = LEDER) {
  for (const r of GURTE) {
    k.rod(farbe, r, [r[0] * 0.5, 0.05, 0], 0.03, 4);
    k.put(P.metal, new THREE.TorusGeometry(0.06, 0.015, 4, 8), r[0], r[1], 0, 0, Math.PI / 2);
  }
  for (const sx of [-1, 1]) k.box(farbe, 0.05, 0.14, 0.05, sx * 0.3, 0.55, 0.1);
  k.put(P.metal, new THREE.TorusGeometry(0.07, 0.02, 4, 10), 0, 0.02, 0, 0, Math.PI / 2);
}
// Leine von einem Punkt zum nächstgelegenen Tragegurt
function leine(k, p, farbe = SCHNUR, r = 0.008) {
  const g = p[0] < -0.05 ? [GURTE[0]] : p[0] > 0.05 ? [GURTE[1]] : GURTE;
  for (const z of g) k.rod(farbe, p, z, r, 3);
}

// Bogenförmiger Schirm wie beim Standard: Position auf dem Bogen für Spannweiten-Anteil s (-1..1)
function bogen(s, H = 2.55, AR = 2.9, halb = 2.0) {
  const AMAX = Math.asin(halb / AR);
  const a = s * AMAX;
  return { x: AR * Math.sin(a), y: H + 0.35 - AR * (1 - Math.cos(a)), nx: Math.sin(a), ny: Math.cos(a), a };
}

// 5-zackiger Stern als flaches Prisma
function sternGeo(THREE, r, tiefe) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: tiefe, bevelEnabled: false });
  g.translate(0, 0, -tiefe / 2);
  return g;
}

// =====================================================================================
// 1) Pizzaschirm: gewölbtes Pizzastück, Spitze nach vorn, Rand (Kruste) hinten
function baukPizza({ THREE, toon, palette: P, mesh, rng }) {
  const g = new THREE.Group();
  const k = baukasten(THREE, toon);
  const TEIG = 0xe2b46a, KRUSTE = 0xb9772f, KAESE = 0xf6cf4a, KAESE2 = 0xffe27a, SALAMI = 0xb5302a, SALAMI2 = 0x8e1f1c, BASILIKUM = 0x3f8a2c, TOMATE = 0xd8442c;
  const ZV = -1.75, ZH = 1.15;                 // Spitze vorn, Kruste hinten
  // Punkt auf dem Stück: v 0..1 (Spitze -> Kruste), s -1..1 quer; Breite wächst mit v
  const pkt = (s, v, off = 0) => {
    const b = bogen(s * (0.12 + 0.88 * v), 2.55, 2.6, 1.85);
    const z = ZV + (ZH - ZV) * v;
    const hub = 0.12 * Math.sin(v * Math.PI);  // Wölbung in Flugrichtung
    return [b.x + b.nx * off, b.y + hub + b.ny * off - 0.25 * (1 - v), z];
  };
  // Neigung der Oberfläche in Flugrichtung (für aufgelegte Beläge)
  const neig = (s, v) => { const a = pkt(s, v - 0.02), b = pkt(s, v + 0.02); return -Math.atan2(b[1] - a[1], b[2] - a[2]); };
  // Boden (Teig) unten, Käse oben, Tomatenrand dazwischen sichtbar
  k.flaeche(TEIG, (u, v) => pkt(u * 2 - 1, v, -0.06), 14, 10, ZWEI);
  k.flaeche(TOMATE, (u, v) => pkt((u * 2 - 1) * 1.0, v, -0.015), 14, 10, ZWEI);
  k.flaeche(KAESE, (u, v) => pkt((u * 2 - 1) * 0.94, v * 0.97, 0.0), 14, 10, ZWEI);
  // Seitenkanten (Teigdicke) schließen
  for (const s of [-1, 1]) {
    k.flaeche(TEIG, (u, v) => { const a = pkt(s, v, -0.06), b = pkt(s, v, 0.0); return a.map((x, i) => x + (b[i] - x) * u); }, 1, 10, ZWEI);
  }
  // Kruste: dicker Wulst hinten
  const kr = [];
  for (let i = 0; i <= 14; i++) {
    const p = pkt(i / 7 - 1, 1, -0.02);
    kr.push(new THREE.Vector3(p[0], p[1], p[2] + 0.05));
  }
  const kurve = new THREE.CatmullRomCurve3(kr);
  k.add(KRUSTE, new THREE.TubeGeometry(kurve, 24, 0.13, 7, false));
  for (const e of [kr[0], kr[14]]) k.put(KRUSTE, new THREE.SphereGeometry(0.13, 7, 5), e.x, e.y, e.z);
  // helle Blasen auf der Kruste
  for (let i = 1; i < 14; i += 2) { const p = kr[i]; k.put(TEIG, new THREE.SphereGeometry(0.06, 6, 4), p.x, p.y + 0.1, p.z - 0.03, 0, 0, 0, undefined, 1, 0.6, 1); }
  // Käsehügel (Blasen) auf der Oberfläche
  for (let i = 0; i < 9; i++) {
    const v = 0.25 + rng() * 0.65, s = (rng() * 2 - 1) * 0.8;
    const p = pkt(s, v, 0.0); const b = bogen(s * (0.12 + 0.88 * v), 2.55, 2.6, 1.85);
    k.put(KAESE2, new THREE.SphereGeometry(0.11 + rng() * 0.06, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), p[0], p[1], p[2], neig(s, v), 0, -b.a, undefined, 1, 0.35, 1);
  }
  // Salami-Scheiben
  const salami = [[0, 0.3], [-0.45, 0.55], [0.45, 0.58], [0, 0.72], [-0.75, 0.85], [0.75, 0.86], [-0.25, 0.92], [0.3, 0.45]];
  for (const [s, v] of salami) {
    const p = pkt(s, v, 0.03); const b = bogen(s * (0.12 + 0.88 * v), 2.55, 2.6, 1.85);
    const r = 0.22 + rng() * 0.05;
    const nx = neig(s, v);
    k.put(SALAMI, new THREE.CylinderGeometry(r, r, 0.03, 14), p[0], p[1], p[2], nx, 0, -b.a);
    // Fettpünktchen
    for (let j = 0; j < 3; j++) {
      const w = rng() * Math.PI * 2, d = rng() * r * 0.65;
      const q = [p[0] + Math.cos(w) * d * b.ny, p[1] - Math.cos(w) * d * b.nx + 0.022, p[2] + Math.sin(w) * d];
      k.put(0xf1c7a6, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 6), q[0], q[1] + Math.sin(-nx) * (q[2] - p[2]), q[2], nx, 0, -b.a);
    }
    k.put(SALAMI2, new THREE.TorusGeometry(r, 0.016, 4, 14), p[0], p[1] + 0.008, p[2], Math.PI / 2 + nx, 0, -b.a);
  }
  // Basilikumblätter
  for (const [s, v] of [[0.15, 0.6], [-0.55, 0.75], [0.6, 0.75]]) {
    const p = pkt(s, v, 0.03);
    k.put(BASILIKUM, new THREE.SphereGeometry(0.1, 6, 3), p[0], p[1], p[2], 0, rng() * 3, 0, undefined, 1, 0.15, 0.55);
  }
  // Käsefäden an den Rändern: hängende Tropfen (werden animiert)
  const faeden = new THREE.Group();
  const fk = baukasten(THREE, toon);
  const fadenListe = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const v = 0.2 + i * 0.18 + rng() * 0.05;
      const p = pkt(s * 0.99, v, -0.03);
      const lang = 0.25 + rng() * 0.45;
      fadenListe.push({ p, lang, ph: rng() * 6 });
    }
  }
  for (const f of fadenListe) {
    const [x, y, z] = f.p;
    fk.put(KAESE, new THREE.CylinderGeometry(0.03, 0.018, f.lang, 5, 1, true), x, y - f.lang / 2, z);
    fk.put(KAESE, new THREE.SphereGeometry(0.045, 6, 4), x, y - f.lang, z, 0, 0, 0, undefined, 1, 1.3, 1);
  }
  // Käsefäden auch an der Spitze
  { const p = pkt(0, 0.0, -0.03); fk.put(KAESE, new THREE.CylinderGeometry(0.035, 0.02, 0.5, 5, 1, true), p[0], p[1] - 0.25, p[2]); fk.put(KAESE, new THREE.SphereGeometry(0.05, 6, 4), p[0], p[1] - 0.5, p[2], 0, 0, 0, undefined, 1, 1.3, 1); }
  fk.build(faeden, mesh);
  // Leinen
  for (let i = 0; i <= 6; i++) {
    const s = i / 3 - 1;
    for (const v of [0.45, 0.9]) leine(k, pkt(s * 0.95, v, -0.07));
  }
  leine(k, pkt(0, 0.12, -0.07));
  tragegurte(THREE, k, P);
  k.build(g, mesh);
  g.add(faeden);
  g.userData = {
    name: 'Pizzaschirm',
    update(t) { faeden.scale.y = 1 + 0.06 * Math.sin(t * 3.1); faeden.position.y = -0.03 * Math.sin(t * 3.1) - (faeden.scale.y - 1) * 2.3; },
  };
  return g;
}

// =====================================================================================
// 2) Melonensegel: halbe Wassermelone als Kuppel
function baueMelone({ THREE, toon, palette: P, mesh }) {
  const g = new THREE.Group();
  const k = baukasten(THREE, toon);
  const GRUEN = 0x3f9a3a, DUNKEL = 0x1f5a24, RINDE = 0xf2f8dc, ROT = 0xf04b5c, KERN = 0x1c1714;
  const R = 1.85, H = 1.85, FY = 0.62;  // Radius, Höhe des Randes, Abflachung
  const lat = Math.PI * 0.5;
  // Außenhaut (grün) – obere Halbkugel, abgeflacht
  k.put(GRUEN, new THREE.SphereGeometry(R, 28, 10, 0, Math.PI * 2, 0, lat), 0, H, 0, 0, 0, 0, undefined, 1, FY, 1);
  // dunkle Streifen (Zackenbänder)
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * Math.PI * 2;
    k.flaeche(DUNKEL, (u, v) => {
      const th = v * lat * 0.98;
      const breite = 0.11 * (0.6 + 0.4 * Math.sin(v * 9 + i)) ;
      const ph = a0 + (u - 0.5) * breite + 0.06 * Math.sin(v * 12 + i * 2);
      const r = R * 1.008;
      return [r * Math.sin(th) * Math.cos(ph), H + r * Math.cos(th) * FY, r * Math.sin(th) * Math.sin(ph)];
    }, 1, 12);
  }
  // Fruchtfleisch innen (rot), Innenseite nach unten
  const innen = new THREE.SphereGeometry(R * 0.86, 28, 9, 0, Math.PI * 2, 0, lat);
  innen.scale(1, FY, 1);
  const ix = innen.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
  innen.computeVertexNormals();
  innen.translate(0, H, 0);
  k.add(ROT, innen);
  // Schnittfläche am Rand: heller Rindenring + roter Fleischring
  k.put(RINDE, new THREE.RingGeometry(R * 0.86, R * 0.995, 36, 1), 0, H, 0, Math.PI / 2, 0, 0, ZWEI);
  k.put(GRUEN, new THREE.TorusGeometry(R * 0.995, 0.03, 4, 36), 0, H, 0, Math.PI / 2);
  // Kerne auf der Innenseite (tropfenförmig)
  for (let ring = 0; ring < 3; ring++) {
    const th = lat * (0.35 + ring * 0.2);
    const n = 7 + ring * 3;
    for (let i = 0; i < n; i++) {
      const ph = (i / n) * Math.PI * 2 + ring * 0.4;
      const r = R * 0.85;
      const x = r * Math.sin(th) * Math.cos(ph), z = r * Math.sin(th) * Math.sin(ph), y = H + r * Math.cos(th) * FY - 0.01;
      k.put(KERN, new THREE.SphereGeometry(0.06, 5, 3), x, y, z, 0, -ph, th * 0.8, undefined, 0.6, 0.35, 1.3);
    }
  }
  // Kerne am Schnittrand (sichtbar von der Seite)
  for (let i = 0; i < 16; i++) {
    const ph = (i / 16) * Math.PI * 2;
    k.put(KERN, new THREE.SphereGeometry(0.05, 5, 3), Math.cos(ph) * R * 0.78, H - 0.02, Math.sin(ph) * R * 0.78, 0, -ph, 0, undefined, 1.2, 0.4, 0.6);
  }
  // Stiel oben
  k.put(0x6b5a2a, new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6), 0, H + R * FY + 0.08, 0, 0.3, 0, 0.2);
  // Leinen vom Rand zu den Tragegurten
  for (let i = 0; i < 12; i++) {
    const ph = (i / 12) * Math.PI * 2 + Math.PI / 12;
    leine(k, [Math.cos(ph) * R * 0.98, H - 0.02, Math.sin(ph) * R * 0.98], SCHNUR, 0.009);
  }
  tragegurte(THREE, k, P);
  k.build(g, mesh);
  g.userData = { name: 'Melonensegel' };
  return g;
}

// =====================================================================================
// 3) Papierflieger: riesiger gefalteter Flieger aus kariertem Papier
function bauePapier({ THREE, toon, palette: P, mesh }) {
  const g = new THREE.Group();
  const flieger = new THREE.Group();
  const k = baukasten(THREE, toon);
  const PAPIER = 0xf7f4ea, KARO = 0x8fb4dc, RAND = 0xe0695a, SCHATTEN = 0xe4dfd0;
  const H = 2.45;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const NASE = V(0, H - 0.05, -1.9), HECK = V(0, H, 1.5), KIEL = V(0, H - 0.55, 1.5);
  const tip = (sx) => V(sx * 1.85, H + 0.35, 1.5);
  const falz = (sx) => V(sx * 0.32, H + 0.02, 1.5);   // innere Falzkante (zweite Falte)
  const tri = (farbe, a, b, c) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray()], 3));
    geo.computeVertexNormals();
    k.add(farbe, geo, ZWEI);
  };
  // Karolinien auf einem Dreieck (zwei Scharen parallel zu den Kanten)
  const karo = (A, B, C, n, heb) => {
    const e1 = B.clone().sub(A), e2 = C.clone().sub(A);
    const nrm = e1.clone().cross(e2).normalize(); if (nrm.y < 0) nrm.negate();
    const off = nrm.multiplyScalar(heb);
    for (let i = 1; i < n; i++) {
      const s = i / n;
      const p1 = A.clone().add(e1.clone().multiplyScalar(s)).add(off), p2 = A.clone().add(e1.clone().multiplyScalar(s)).add(e2.clone().multiplyScalar(1 - s)).add(off);
      k.rod(KARO, p1.toArray(), p2.toArray(), 0.007, 3);
      const q1 = A.clone().add(e2.clone().multiplyScalar(s)).add(off), q2 = A.clone().add(e2.clone().multiplyScalar(s)).add(e1.clone().multiplyScalar(1 - s)).add(off);
      k.rod(KARO, q1.toArray(), q2.toArray(), 0.007, 3);
    }
  };
  for (const sx of [-1, 1]) {
    // äußerer Flügel (Nase – Falz – Spitze) und innerer Streifen (Nase – Heck – Falz)
    tri(PAPIER, NASE, falz(sx), tip(sx));
    tri(SCHATTEN, NASE, HECK, falz(sx));
    karo(NASE, falz(sx), tip(sx), 9, 0.012);
    karo(NASE, falz(sx), tip(sx), 9, -0.012);
    // Kiel (Rumpf nach unten gefaltet)
    tri(SCHATTEN, NASE, HECK, KIEL.clone().add(V(sx * 0.03, 0, 0)));
    karo(NASE, HECK, KIEL.clone().add(V(sx * 0.03, 0, 0)), 5, sx * 0.012);
    // roter Heftrand an der Hinterkante
    k.rod(RAND, falz(sx).toArray(), tip(sx).toArray(), 0.02, 4);
    // Falzkanten betonen
    k.rod(SCHATTEN, NASE.toArray(), falz(sx).toArray(), 0.012, 3);
    // kleine hochgebogene Winglets an den Spitzen
    const t = tip(sx);
    tri(PAPIER, t, V(sx * 1.7, H + 0.33, 1.0), V(sx * 1.88, H + 0.7, 1.45));
  }
  // „Lochrand“ am Kiel (wie aus dem Heft gerissen)
  for (let i = 0; i < 5; i++) {
    const v = 0.25 + i * 0.15;
    const p = NASE.clone().lerp(KIEL, v).lerp(HECK, 0.25);
    k.put(0xc9c2ae, new THREE.CylinderGeometry(0.035, 0.035, 0.08, 8), p.x, p.y, p.z, 0, 0, Math.PI / 2);
  }
  // zwei Schlaufen unter dem Kiel, an denen die Figur hängt
  const schlaufe = 0xe8a23a;
  for (const sx of [-1, 1]) {
    const oben1 = NASE.clone().lerp(KIEL, 0.45), oben2 = NASE.clone().lerp(KIEL, 0.8);
    const G = GURTE[sx < 0 ? 0 : 1];
    k.rod(schlaufe, [oben1.x, oben1.y, oben1.z], [G[0], G[1] + 0.08, G[2] - 0.1], 0.025, 4);
    k.rod(schlaufe, [oben2.x, oben2.y, oben2.z], [G[0], G[1] + 0.08, G[2] + 0.1], 0.025, 4);
    k.put(schlaufe, new THREE.TorusGeometry(0.11, 0.025, 4, 10), G[0], G[1] + 0.05, G[2], 0, Math.PI / 2, 0);
  }
  tragegurte(THREE, k, P, 0xb36b22);
  k.build(flieger, mesh);
  g.add(flieger);
  g.userData = { name: 'Papierflieger', update(t) { flieger.rotation.z = 0.04 * Math.sin(t * 1.3); flieger.rotation.x = 0.025 * Math.sin(t * 0.9 + 1); } };
  return g;
}

// =====================================================================================
// 4) Ballonbündel: zwölf bunte Luftballons an Schnüren, sanft wippend
function baueBallons({ THREE, toon, palette: P, mesh, rng }) {
  const g = new THREE.Group();
  const FARBEN = [0xff4d5e, 0xffc23d, 0x4fc3ff, 0x7be36a, 0xc77dff, 0xff8a3d, 0xff6fb5, 0x3de0c8, 0xffe14d, 0x5f7bff, 0xff5f3d, 0x9be84f];
  const KNOTEN = [0, 0.95, 0];   // hier laufen alle Schnüre zusammen
  // vier Grüppchen à drei Ballons wippen jeweils gemeinsam (spart Meshes)
  const ballons = [], kits = [];
  for (let c = 0; c < 4; c++) {
    const piv = new THREE.Group();
    piv.position.set(...KNOTEN);
    piv.userData.ph = rng() * 6; piv.userData.amp = 0.035 + rng() * 0.03;
    g.add(piv); ballons.push(piv); kits.push(baukasten(THREE, toon));
  }
  for (let i = 0; i < 12; i++) {
    // Verteilung: innen 4, außen 8 – Kuppelform
    const innen = i < 4;
    const a = innen ? (i / 4) * Math.PI * 2 + 0.4 : ((i - 4) / 8) * Math.PI * 2;
    const rad = innen ? 0.42 : 1.05 + rng() * 0.2;
    const y = innen ? 3.25 + rng() * 0.2 : 2.55 + rng() * 0.35;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.85;
    const k = kits[i % 4];
    const dx = x - KNOTEN[0], dy = y - KNOTEN[1], dz = z - KNOTEN[2];
    const len = Math.hypot(dx, dy, dz);
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const s = 0.42 + rng() * 0.08;
    // Ballon (leicht eiförmig) + Knoten in Ballonfarbe
    const geo = new THREE.SphereGeometry(s, 14, 10);
    geo.scale(1, 1.18, 1);
    // nach unten leicht zugespitzt
    const pa = geo.attributes.position;
    for (let j = 0; j < pa.count; j++) { const yy = pa.getY(j); if (yy < 0) { const f = 1 + yy / (s * 1.18) * 0.25; pa.setX(j, pa.getX(j) * f); pa.setZ(j, pa.getZ(j) * f); } }
    geo.computeVertexNormals();
    const by = s * 1.18;
    const opts = { roughness: 0.35 };
    k.put(FARBEN[i], geo, dx, dy + by, dz, 0, 0, 0, opts);
    k.put(FARBEN[i], new THREE.ConeGeometry(0.06, 0.09, 6), dx, dy - 0.02, dz, 0, 0, 0, opts);
    // Glanzpunkt
    k.put(0xffffff, new THREE.SphereGeometry(0.07, 6, 4), dx - s * 0.45, dy + by + s * 0.55, dz + s * 0.55, 0, 0, 0, { roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.25 }, 1, 1.6, 0.6);
    // Schnur mit leichtem Durchhang (lokal ab Knotenpunkt)
    const pts = [];
    for (let j = 0; j <= 4; j++) { const t = j / 4; pts.push([dx * t + Math.sin(t * Math.PI) * 0.06 * uz, dy * t - 0.02, dz * t - Math.sin(t * Math.PI) * 0.06 * ux]); }
    k.line(0xf2efe6, pts, 0.007, 3);
  }
  kits.forEach((k, c) => k.build(ballons[c], mesh));
  // Griff: Schnüre in einer bunten Manschette gebündelt, dann zu den Gurten
  const k = baukasten(THREE, toon);
  k.put(0xff4d5e, new THREE.CylinderGeometry(0.07, 0.05, 0.22, 8), KNOTEN[0], KNOTEN[1] - 0.05, KNOTEN[2]);
  k.put(0xffffff, new THREE.TorusGeometry(0.068, 0.02, 4, 10), KNOTEN[0], KNOTEN[1] + 0.02, KNOTEN[2], Math.PI / 2);
  for (const G of GURTE) k.rod(0xf2efe6, [KNOTEN[0], KNOTEN[1] - 0.15, KNOTEN[2]], G, 0.012, 3);
  tragegurte(THREE, k, P);
  k.build(g, mesh);
  g.userData = {
    name: 'Ballonbündel',
    update(t) { for (const b of ballons) { b.rotation.z = b.userData.amp * Math.sin(t * 1.4 + b.userData.ph); b.rotation.x = b.userData.amp * Math.cos(t * 1.1 + b.userData.ph * 1.3); } },
  };
  return g;
}

// =====================================================================================
// 5) Blätterdrache: Drachen aus großen Herbstblättern mit langem Bänderschwanz
function baueBlaetter({ THREE, toon, palette: P, mesh, rng }) {
  const g = new THREE.Group();
  const drache = new THREE.Group();             // Drachenfläche (in eigener Ebene)
  const k = baukasten(THREE, toon);
  const ORANGE = 0xf08a24, ROT = 0xd2402a, GELB = 0xf4c430, BRAUN = 0x9a5a2a, ADER = 0x7a3a18, HOLZ = 0x8a5a36;
  // Blattumriss (gelappt) mit Spitze bei +Y, Stiel bei 0
  const blatt = (laenge, breite, lappen) => {
    const sh = new THREE.Shape();
    const n = 40; const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;                       // 0..1 rechte Seite hoch
      const y = t * laenge;
      const w = breite * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 + 0.22 * Math.max(0, Math.sin(t * Math.PI * lappen * 2)));
      pts.push([w, y]);
    }
    sh.moveTo(0, 0);
    for (const [x, y] of pts) sh.lineTo(x, y);
    for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(-pts[i][0], pts[i][1]);
    const geo = new THREE.ShapeGeometry(sh, 2);
    // leicht wölben
    const pa = geo.attributes.position;
    for (let j = 0; j < pa.count; j++) { const x = pa.getX(j); pa.setZ(j, -0.12 * (x / breite) ** 2 * breite); }
    geo.computeVertexNormals();
    return geo;
  };
  // Drachen-Ebene: x quer, y = Längsachse (Spitze vorn = +y), z = Normale
  // Vier Blätter zu den Spitzen der Raute + Mittelblatt
  const spitzen = [[0, 1.9, ROT, 1.95, 0.85], [0, -1.6, GELB, 1.7, 0.75], [1.75, 0.35, ORANGE, 1.8, 0.7], [-1.75, 0.35, ORANGE, 1.8, 0.7]];
  for (const [x, y, farbe, l, b] of spitzen) {
    const geo = blatt(l, b, 3);
    const w = Math.atan2(-x, y);           // Blattspitze zeigt nach außen
    geo.rotateZ(w);
    k.add(farbe, geo, ZWEI);
    // Mittelader + Seitenadern
    const ex = Math.sin(-w), ey = Math.cos(w);
    k.rod(ADER, [0, 0, 0.012], [ex * l * 0.95, ey * l * 0.95, 0.012], 0.013, 3);
    for (let j = 1; j <= 3; j++) {
      const t = j / 4.2, mx = ex * l * t, my = ey * l * t;
      for (const sx of [-1, 1]) {
        const qx = -ey * sx, qy = ex * sx;
        k.rod(ADER, [mx, my, 0.012], [mx + (qx * 0.55 + ex * 0.35) * b, my + (qy * 0.55 + ey * 0.35) * b, 0.012 - 0.03], 0.007, 3);
      }
    }
  }
  // Mittelblatt (braun) oben drauf
  { const geo = blatt(1.0, 0.5, 2); geo.translate(0, -0.45, 0.03); k.add(BRAUN, geo, ZWEI); }
  // Kreuz aus Ästchen
  k.rod(HOLZ, [0, -1.6, -0.04], [0, 1.9, -0.04], 0.035, 5);
  k.rod(HOLZ, [-1.75, 0.35, -0.04], [1.75, 0.35, -0.04], 0.035, 5);
  // Rahmenschnur um die Raute
  k.line(0xe8dcc0, [[0, 1.9, -0.04], [1.75, 0.35, -0.04], [0, -1.6, -0.04], [-1.75, 0.35, -0.04], [0, 1.9, -0.04]], 0.012, 3);
  k.build(drache, mesh);
  // Ebene so drehen: +y -> -Z (vorn), Normale nach oben, Nase etwas angehoben
  drache.rotation.x = -Math.PI / 2 + 0.38;
  drache.position.set(0, 2.55, 0.05);
  g.add(drache);
  // Waageleinen von der Drachenunterseite zu den Gurten (in Weltkoordinaten berechnen)
  drache.updateMatrix();
  const welt = (x, y) => new THREE.Vector3(x, y, -0.06).applyMatrix4(drache.matrix).toArray();
  const lk = baukasten(THREE, toon);
  for (const [x, y] of [[0, 1.2], [0, -1.0], [1.2, 0.35], [-1.2, 0.35], [0.6, 0.35], [-0.6, 0.35]]) leine(lk, welt(x, y));
  tragegurte(THREE, lk, P);
  lk.build(g, mesh);
  // Schwanz: Kette aus Segmenten, jedes ein Kind des vorherigen (wellt sich)
  const schwanz = [];
  const BAND = [0xd2402a, 0xf4c430, 0xf08a24, 0x7fbf3a];
  let eltern = new THREE.Group();
  eltern.position.fromArray(welt(0, -1.6));
  g.add(eltern);
  const SEG = 7, SL = 0.55;
  for (let i = 0; i < SEG; i++) {
    const seg = new THREE.Group();
    if (i > 0) seg.position.set(0, 0, SL);
    const sk = baukasten(THREE, toon);
    const farbe = BAND[i % BAND.length];
    // Schnurstück
    sk.rod(farbe, [0, 0, 0], [0, 0, SL], 0.012, 3);
    // Schleife aus zwei Dreiecks-Bändern (Fliege)
    const s = 0.2 - i * 0.012;
    for (const sx of [-1, 1]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, SL * 0.5, sx * s * 1.6, 0.03, SL * 0.5 - s, sx * s * 1.6, -0.03, SL * 0.5 + s], 3));
      geo.computeVertexNormals();
      sk.add(farbe, geo, ZWEI);
    }
    sk.put(farbe, new THREE.SphereGeometry(0.035, 5, 3), 0, 0, SL * 0.5);
    sk.build(seg, mesh);
    seg.userData.i = i;
    eltern.add(seg); schwanz.push(seg); eltern = seg;
  }
  // Schwanz hängt nach hinten unten
  
  // ein paar lose Blättchen am Schwanzende
  g.userData = {
    name: 'Blätterdrache',
    update(t) {
      for (const s of schwanz) {
        const i = s.userData.i;
        s.rotation.y = 0.22 * Math.sin(t * 3.2 - i * 0.7);
        s.rotation.x = (i ? 0.1 : 0.75) + 0.06 * Math.sin(t * 2.4 - i * 0.6);
        s.rotation.z = 0.25 * Math.sin(t * 4 - i);
      }
      drache.rotation.z = 0.04 * Math.sin(t * 1.7);
    },
  };
  g.userData.update(0);   // Schwanz gleich in Hängelage bringen
  return g;
}

// =====================================================================================
// 6) Sternenfänger: nachtblauer Schirm mit leuchtenden Sternbildern und schwebenden Sternen
function baueSterne({ THREE, toon, palette: P, mesh, rng }) {
  const g = new THREE.Group();
  const k = baukasten(THREE, toon);
  const NACHT = 0x1b2556, NACHT2 = 0x2b2f78, SAUM = 0xd8b04a, LICHT = 0xfff2a8, LILA = 0xb79cff;
  const GLUEH = { emissive: LICHT, emissiveIntensity: 0.9 };
  const GLUEH2 = { emissive: LILA, emissiveIntensity: 0.8 };
  const H = 2.55, NC = 12, NA = 12;
  // Profil wie Standardschirm
  const foil = [];
  for (let j = 0; j < NA; j++) {
    const a = (j / NA) * Math.PI * 2;
    const u = (1 - Math.cos(a)) / 2;
    const top = Math.sin(a) >= 0;
    const th = 0.13 * Math.sqrt(Math.max(0, u)) * (1 - u) * 2.2;
    foil.push([u, top ? th : -th * 0.35]);
  }
  const station = (i) => {
    const b = bogen(-1 + (2 * i) / NC, H, 2.9, 2.0);
    const chord = 1.4 * (1 - 0.35 * Math.pow(Math.abs(b.a) / Math.asin(2 / 2.9), 2));
    return { ...b, chord, z0: -chord * 0.45 };
  };
  const sec = (i) => { const s = station(i); return foil.map(([u, t]) => [s.x + s.nx * t, s.y + s.ny * t, s.z0 + u * s.chord]); };
  // Fläche aus Querschnitten
  const loft = (sections) => {
    const m = sections[0].length; const pos = [], idx = [];
    for (const s of sections) for (const p of s) pos.push(...p);
    for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < m; j++) {
      const a = i * m + j, b = i * m + ((j + 1) % m), c = (i + 1) * m + j, d = (i + 1) * m + ((j + 1) % m);
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  };
  for (let i = 0; i < NC; i++) k.add(i % 2 ? NACHT2 : NACHT, loft([sec(i), sec(i + 1)]));
  // Enden schließen
  for (const [i, rev] of [[0, true], [NC, false]]) {
    const s = sec(i); const pos = [];
    for (let j = 1; j < s.length - 1; j++) { const tri = rev ? [s[0], s[j + 1], s[j]] : [s[0], s[j], s[j + 1]]; for (const p of tri) pos.push(...p); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.computeVertexNormals();
    k.add(SAUM, cg);
  }
  // goldene Hinterkante + Rippen
  const hk = []; for (let i = 0; i <= NC; i++) { const s = station(i); hk.push([s.x, s.y, s.z0 + s.chord]); }
  k.line(SAUM, hk, 0.018, 4);
  // Punkt auf der Oberseite: s -1..1 quer, u 0..1 längs
  const oben = (s, u, h = 0.01) => {
    const b = bogen(s, H, 2.9, 2.0);
    const chord = 1.4 * (1 - 0.35 * Math.pow(Math.abs(b.a) / Math.asin(2 / 2.9), 2));
    const th = 0.13 * Math.sqrt(u) * (1 - u) * 2.2 + h;
    return { p: [b.x + b.nx * th, b.y + b.ny * th, -chord * 0.45 + u * chord], a: b.a };
  };
  const unten = (s, u) => {
    const b = bogen(s, H, 2.9, 2.0);
    const chord = 1.4 * (1 - 0.35 * Math.pow(Math.abs(b.a) / Math.asin(2 / 2.9), 2));
    const th = -0.13 * Math.sqrt(u) * (1 - u) * 2.2 * 0.35 - 0.012;
    return { p: [b.x + b.nx * th, b.y + b.ny * th, -chord * 0.45 + u * chord], a: b.a };
  };
  // Sternbilder (eigene Erfindung): Listen von Sternen [s,u,größe] + Verbindungen
  const bilder = [
    { sterne: [[-0.85, 0.3, 1], [-0.7, 0.55, 0.7], [-0.55, 0.35, 0.8], [-0.4, 0.6, 1.1], [-0.6, 0.8, 0.6]], wege: [[0, 1], [1, 2], [2, 3], [1, 4]] },
    { sterne: [[-0.15, 0.25, 0.7], [0.0, 0.45, 1.3], [0.18, 0.28, 0.7], [0.12, 0.72, 0.8], [-0.12, 0.7, 0.8]], wege: [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4]] },
    { sterne: [[0.45, 0.65, 0.9], [0.55, 0.35, 0.7], [0.72, 0.5, 1.1], [0.88, 0.3, 0.6], [0.85, 0.72, 0.7]], wege: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 0]] },
  ];
  for (const fn of [oben, unten]) {
    for (const b of bilder) {
      const pts = b.sterne.map(([s, u]) => fn(s, u));
      for (const [i, j] of b.wege) k.rod(LILA, pts[i].p, pts[j].p, 0.008, 3, GLUEH2);
      b.sterne.forEach(([, , gr], i) => {
        const { p, a } = pts[i];
        const st = sternGeo(THREE, 0.08 * gr, 0.02);
        st.rotateX(-Math.PI / 2); st.rotateZ(-a);   // flach auf die Schirmfläche legen
        k.put(LICHT, st, p[0], p[1], p[2], 0, 0, 0, GLUEH);
      });
    }
  }
  // Sternenstaub: kleine Leuchtpunkte verteilt
  for (let i = 0; i < 26; i++) {
    const { p } = (i % 2 ? oben : unten)(rng() * 1.9 - 0.95, 0.1 + rng() * 0.8);
    k.put(0xffffff, new THREE.OctahedronGeometry(0.018 + rng() * 0.015, 0), p[0], p[1], p[2], 0, 0, 0, { emissive: 0xffffff, emissiveIntensity: 0.9 });
  }
  // Leinen in Gold
  for (let i = 0; i <= NC; i += 2) {
    const s = station(i);
    for (const u of [0.15, 0.6]) leine(k, [s.x - s.nx * 0.03, s.y - s.ny * 0.03, s.z0 + u * s.chord], 0x9a8a5a);
  }
  // Mondsichel als Anhänger am Karabiner
  {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 0.12, 0, Math.PI * 2, false);
    const loch = new THREE.Path(); loch.absarc(0.05, 0.03, 0.1, 0, Math.PI * 2, true); sh.holes.push(loch);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 10 });
    k.put(LICHT, geo, 0, -0.12, 0.05, 0, 0, 0.4, GLUEH);
  }
  tragegurte(THREE, k, P, 0x2b2f78);
  k.build(g, mesh);
  // schwebende Leuchtsterne um den Schirm
  const schweber = [];
  const SK = [LICHT, LILA, 0x9fe8ff, LICHT, 0xffb3d9, LICHT, 0x9fe8ff];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const st = mesh(sternGeo(THREE, 0.14 + rng() * 0.07, 0.05), toon(SK[i], { emissive: SK[i], emissiveIntensity: 1.0 }));
    st.position.set(Math.cos(a) * 2.25, 2.3 + rng() * 0.8, Math.sin(a) * 1.3 + 0.2);
    st.userData.y0 = st.position.y; st.userData.ph = rng() * 6;
    g.add(st); schweber.push(st);
  }
  g.userData = {
    name: 'Sternenfänger',
    update(t) { for (const s of schweber) { s.position.y = s.userData.y0 + 0.12 * Math.sin(t * 1.6 + s.userData.ph); s.rotation.y = t * 1.2 + s.userData.ph; s.rotation.z = 0.3 * Math.sin(t + s.userData.ph); } },
  };
  return g;
}

// =====================================================================================
export const GLIDERS = [
  { id: 'pizza-schirm', name: 'Pizzaschirm', rarity: 'uncommon', desc: 'Frisch aus dem Ofen – die Käsefäden ziehen sich bis zur Landung.', build: baukPizza },
  { id: 'melonensegel', name: 'Melonensegel', rarity: 'uncommon', desc: 'Eine halbe Wassermelone, saftig rot von unten, gestreift von oben.', build: baueMelone },
  { id: 'papierflieger', name: 'Papierflieger', rarity: 'rare', desc: 'Aus dem Rechenheft gefaltet und erstaunlich flugtauglich.', build: bauePapier },
  { id: 'ballonbuendel', name: 'Ballonbündel', rarity: 'rare', desc: 'Zwölf bunte Luftballons tragen dich sanft wippend zu Boden.', build: baueBallons },
  { id: 'blaetterdrache', name: 'Blätterdrache', rarity: 'epic', desc: 'Ein Drachen aus Herbstlaub mit flatterndem Bänderschwanz.', build: baueBlaetter },
  { id: 'sternenfaenger', name: 'Sternenfänger', rarity: 'legendary', desc: 'Nachtblauer Schirm voller leuchtender Sternbilder, umschwirrt von Sternen.', build: baueSterne },
];

// ---------- Vorschau: Gleiter + Figur ----------
function vorschau(ctx, i) {
  const g = new ctx.THREE.Group();
  g.add(buildPlayer(ctx));
  const gl = GLIDERS[i].build(ctx);
  gl.position.y = 1.45;
  g.add(gl);
  g.rotation.y = Math.PI * 0.8;
  return g;
}
export function vorschauPizza(ctx) { return vorschau(ctx, 0); }
export function vorschauMelone(ctx) { return vorschau(ctx, 1); }
export function vorschauPapier(ctx) { return vorschau(ctx, 2); }
export function vorschauBallons(ctx) { return vorschau(ctx, 3); }
export function vorschauBlaetter(ctx) { return vorschau(ctx, 4); }
export function vorschauSterne(ctx) { return vorschau(ctx, 5); }
