// Skins „Wald und Wind“: Moosläufer, Kupferfalke, Nebelfuchs, Sturmkrähe.
// Eigene Entwürfe für Weltenwanderer. Zusatzteile hängen an den Gelenken der Spielfigur
// (siehe ../player.js), Koordinaten lokal zum Gelenk, Figur blickt nach -Z, rechts = +X.
import { buildSkinnedPlayer } from './apply.js';

// ------------------------------------------------------------------
// Geometrie-Helfer (nur über den THREE-Parameter)
// ------------------------------------------------------------------
function hilfen(THREE) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const S = new THREE.Vector3(), P = new THREE.Vector3();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // Verschieben/Drehen/Skalieren einer Geometrie
  function xf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    Q.setFromEuler(E.set(rx, ry, rz));
    M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz));
    geo.applyMatrix4(M);
    return geo;
  }
  // Setzt eine Geometrie, deren Länge entlang +Y und deren Fläche entlang +Z liegt,
  // an pos, mit Längsrichtung dir und Flächennormale ungefähr flaeche.
  function setze(geo, pos, dir, flaeche) {
    const y = V(...dir).normalize();
    const z = V(...flaeche);
    z.addScaledVector(y, -z.dot(y));
    if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z);
    z.normalize();
    const x = V(0, 0, 0).crossVectors(y, z);
    const m = new THREE.Matrix4().makeBasis(x, y, z);
    m.setPosition(pos[0], pos[1], pos[2]);
    geo.applyMatrix4(m);
    return geo;
  }
  // Blatt/Feder: Basis bei y = 0, Spitze bei y = l, flach in Z, leicht gewölbt.
  function feder(w, l, t, biege = 0, ws = 5, hs = 5) {
    const g = new THREE.SphereGeometry(0.5, ws, hs);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) + 0.5;                 // 0 Basis … 1 Spitze
      const x = p.getX(i) * (1.2 - 0.55 * u) * w;
      const z = p.getZ(i) * t - biege * (u * u - u) * l - 0.08 * Math.abs(x) / Math.max(w, 1e-3) * t * 3;
      p.setXYZ(i, x, u * l, z);
    }
    g.computeVertexNormals();
    return g;
  }
  // Kegel mit Basis bei y = 0 und Spitze bei y = h
  function kegel(r, h, seg = 8, sz = 1) {
    return xf(new THREE.ConeGeometry(r, h, seg), 0, h / 2, 0, 0, 0, 0, 1, 1, sz);
  }
  // Kapuzenschale: Kugel mit runder Gesichtsöffnung (halber Öffnungswinkel oeff) vorne bei -Z.
  // Maße: Mitte c, Radius r, Breite sx, Höhe sy, Tiefe sz.
  function kapuze(c, r, oeff, sx = 1, sy = 1, sz = 1, ws = 24, hs = 12) {
    const g = new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, oeff, Math.PI - oeff);
    return xf(g, c[0], c[1], c[2], -Math.PI / 2, 0, 0, sx, sz, sy);
  }
  // Punkt auf dem Rand der Kapuzenöffnung (Winkel phi um die Blickachse)
  const kapuzenRand = (c, r, oeff, phi, sx = 1, sy = 1, sz = 1) =>
    [c[0] + r * Math.sin(oeff) * Math.cos(phi) * sx, c[1] + r * Math.sin(oeff) * Math.sin(phi) * sy, c[2] - r * Math.cos(oeff) * sz];
  // Stoffband entlang punkte (Vector3), breite je Punkt, Drehung um die Laufrichtung je Punkt.
  function band(punkte, breite, drall) {
    const n = punkte.length, pos = [], idx = [];
    const up = V(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const a = punkte[Math.max(0, i - 1)], b = punkte[Math.min(n - 1, i + 1)];
      const tan = V(0, 0, 0).subVectors(b, a).normalize();
      const quer = V(0, 0, 0).crossVectors(tan, up).normalize();
      quer.applyAxisAngle(tan, drall(i / (n - 1)));
      const w = breite(i / (n - 1)) / 2;
      const p = punkte[i];
      pos.push(p.x - quer.x * w, p.y - quer.y * w, p.z - quer.z * w, p.x + quer.x * w, p.y + quer.y * w, p.z + quer.z * w);
      if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  return { V, xf, setze, feder, kegel, kapuze, kapuzenRand, band };
}

// Fügt Geometrien zusammen (ohne Index), damit je Farbe nur ein Mesh entsteht.
function verschmelzen(THREE, geos) {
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

// Sammelt Geometrien je Gelenk und Material; fertig() hängt je Material ein Mesh an.
function sammler(ctx) {
  const { THREE, toon, mesh } = ctx;
  const gruppen = new Map();
  const add = (pivot, farbe, opt, ...geos) => {
    const key = pivot.uuid + '|' + farbe + '|' + JSON.stringify(opt || {});
    if (!gruppen.has(key)) gruppen.set(key, { pivot, farbe, opt, geos: [] });
    gruppen.get(key).geos.push(...geos);
  };
  add.fertig = () => {
    for (const { pivot, farbe, opt, geos } of gruppen.values()) {
      if (geos.length) pivot.add(mesh(verschmelzen(THREE, geos), toon(farbe, opt || {})));
    }
  };
  return add;
}

const ZWEI = (THREE) => ({ side: THREE.DoubleSide });

// Färbt Teile der Grundfigur um (z. B. die Weste), falls vorhanden.
function umfaerben(ctx, pivot, alt, neu) {
  for (const m of pivot.children) {
    if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === alt) m.material = ctx.toon(neu);
  }
}
const WESTE = 0x42493e, GURTBAND = 0x665c45;

// ------------------------------------------------------------------
// 1. Moosläufer
// ------------------------------------------------------------------
const MOOS = 0x4d7a2c, MOOS_HELL = 0x7fae3e, MOOS_DUNKEL = 0x2f5a22, HOLZ = 0x9a6634, HOLZ_DUNKEL = 0x5e3b20;

function dressMoos(ctx) {
  const { THREE, parts } = ctx;
  const H = hilfen(THREE), add = sammler(ctx);
  const { head, torso, foreArmL, foreArmR, shinL, shinR, armL, armR } = parts;
  const zwei = ZWEI(THREE);

  // Kapuze: Schale mit Gesichtsöffnung, Zipfel nach hinten, Blätter darauf
  const hc = [0, 0.19, 0.025], hr = 0.135, oeff = 0.85;
  umfaerben(ctx, torso, WESTE, 0x40592a);
  umfaerben(ctx, torso, GURTBAND, HOLZ_DUNKEL);
  add(head, MOOS, zwei, H.kapuze(hc, hr, oeff, 1, 1.05, 1.12));
  add(head, MOOS, null, H.setze(H.kegel(0.06, 0.19, 10, 0.7), [0, 0.24, 0.13], [0, -0.3, 1], [0, 1, 0]));
  // Rand aus Moos um das Gesicht
  for (let k = 0; k < 14; k++) {
    const phi = (k + 0.5) / 14 * Math.PI * 2;
    if (Math.sin(phi) < -0.8) continue;                        // unter dem Kinn frei
    const p = H.kapuzenRand(hc, hr * 1.01, oeff, phi, 1, 1.05, 1.12);
    const n = [Math.cos(phi), Math.sin(phi), 0];
    add(head, k % 2 ? MOOS_HELL : MOOS, null, H.setze(H.feder(0.05, 0.075, 0.012, 0.15), p, [n[0], n[1], 0.25], [0, 0, -1]));
  }
  // Blätter wie Schindeln auf der Kapuze
  const hoodBlatt = [[0, 0.5], [0.9, 0.6], [-0.9, 0.6], [1.6, 0.95], [-1.6, 0.95], [0.45, 1.1], [-0.45, 1.1], [2.4, 1.3], [-2.4, 1.3], [1.2, 1.5], [-1.2, 1.5], [0, 1.0]];
  hoodBlatt.forEach(([a, th], i) => {
    const n = [Math.sin(a) * Math.sin(th), Math.cos(th), Math.cos(a) * Math.sin(th)];
    const p = [hc[0] + n[0] * hr * 1.02, hc[1] + n[1] * hr * 1.07, hc[2] + n[2] * hr * 1.14];
    add(head, i % 2 ? MOOS_HELL : MOOS_DUNKEL, null, H.setze(H.feder(0.075, 0.13, 0.018, 0.2), p, [n[0] * 0.6, n[1] * 0.4 + 0.25, n[2] * 0.6 + 0.7], n));
  });

  // Blättermantel um die Schultern
  for (let i = 0; i < 16; i++) {
    const a = -2.6 + i * (5.2 / 15);                 // 0 = hinten, vorne offen
    const n = [Math.sin(a), 0, Math.cos(a)];
    const p = [n[0] * 0.17, 0.49, n[2] * 0.13 + 0.01];
    const col = [MOOS, MOOS_HELL, MOOS_DUNKEL][i % 3];
    add(torso, col, null, H.setze(H.feder(0.1, 0.19, 0.02, 0.25), p, [n[0] * 0.9, -1, n[2] * 0.6], [n[0], 0.6, n[2]]));
  }
  // Umhang aus Blättern, hinter dem Rucksack
  for (let r = 0; r < 7; r++) {
    const cols = r % 2 ? 6 : 7;
    for (let c = 0; c < cols; c++) {
      const u = (c - (cols - 1) / 2) / 3;             // -1 … 1
      const x = u * 0.25;
      const y = 0.52 - r * 0.11;
      const z = (r === 0 ? 0.27 : 0.36 + r * 0.008) - 0.09 * u * u;
      const col = [MOOS_DUNKEL, MOOS, MOOS_HELL][(r + c) % 3];
      const l = 0.2 + ((r * 7 + c * 3) % 5) * 0.012;
      add(torso, col, null, H.setze(H.feder(0.11, l, 0.02, 0.15), [x, y, z], [u * 0.15, -1, 0.12], [u * 0.4, 0, 1]));
    }
  }
  // Holz-Armschienen mit Bindung
  for (const fa of [foreArmL, foreArmR]) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const n = [Math.sin(a), 0, Math.cos(a)];
      add(fa, k % 2 ? HOLZ : HOLZ_DUNKEL, null, H.setze(new THREE.BoxGeometry(0.026, 0.14, 0.012), [n[0] * 0.06, -0.205, n[2] * 0.06], [0, 1, 0], n));
    }
    for (const y of [-0.19, -0.11]) add(fa, MOOS_HELL, null, H.xf(new THREE.TorusGeometry(0.064, 0.008, 5, 16), 0, y, 0, Math.PI / 2, 0, 0));
    // Blatt als Zierde auf der Armschiene
    add(fa, MOOS_HELL, null, H.setze(H.feder(0.05, 0.09, 0.012, 0.1), [0, -0.12, -0.066], [0, -1, -0.1], [0, 0, -1]));
  }
  // Moosbinden an den Knien, Blattbüschel auf den Oberarmen
  for (const sh of [shinL, shinR]) {
    add(sh, MOOS, null, H.xf(new THREE.CylinderGeometry(0.074, 0.07, 0.07, 14), 0, -0.07, 0));
    add(sh, MOOS_HELL, null, H.xf(new THREE.TorusGeometry(0.072, 0.01, 5, 14), 0, -0.04, 0, Math.PI / 2, 0, 0));
  }
  for (const [arm, s] of [[armL, -1], [armR, 1]]) {
    for (let k = 0; k < 3; k++) {
      const z = (k - 1) * 0.05;
      add(arm, k === 1 ? MOOS_HELL : MOOS, null, H.setze(H.feder(0.08, 0.15, 0.018, 0.2), [s * 0.04, 0.05, z], [s * 0.7, -1, z * 1.5], [s, 0.6, 0]));
    }
  }
  add.fertig();
}

// ------------------------------------------------------------------
// 2. Kupferfalke
// ------------------------------------------------------------------
const KUPFER = 0xc8743a, MESSING = 0xd9a54a, TUERKIS = 0x26a69a, CREME = 0xf0e2c2, ROST = 0xa4502a;

function dressFalke(ctx) {
  const { THREE, parts } = ctx;
  const H = hilfen(THREE), add = sammler(ctx);
  const { head, torso, hips, armL, armR, foreArmL, foreArmR } = parts;
  const metall = { metalness: 0.75, roughness: 0.3 };
  const zwei = { ...ZWEI(THREE), ...metall };
  umfaerben(ctx, torso, WESTE, 0x6a3420);
  umfaerben(ctx, torso, GURTBAND, 0x3d2618);

  // Kupferhelm mit Nackenschutz, Ohrklappen und Federkamm
  add(head, KUPFER, zwei, H.xf(new THREE.SphereGeometry(0.118, 28, 12, 0, Math.PI * 2, 0, 1.5), 0, 0.188, 0.02, 0, 0, 0, 1.02, 1, 1.12));
  add(head, KUPFER, zwei, H.xf(new THREE.CylinderGeometry(0.115, 0.135, 0.08, 20, 1, true, -1.7, 3.4), 0, 0.15, 0.025, 0, 0, 0, 1, 1, 1.1));
  add(head, MESSING, metall, H.xf(new THREE.TorusGeometry(0.119, 0.008, 6, 32), 0, 0.195, 0.02, Math.PI / 2, 0, 0, 1.02, 1.12, 1));
  for (const s of [-1, 1]) {
    add(head, 0x6e3e22, null, H.xf(new THREE.SphereGeometry(0.058, 12, 8), s * 0.1, 0.145, 0.015, 0, 0, 0, 0.38, 1, 0.95));
    add(head, MESSING, metall, H.xf(new THREE.SphereGeometry(0.014, 8, 6), s * 0.123, 0.15, 0.015, 0, 0, 0, 0.6, 1, 1));
  }
  for (let k = 0; k < 4; k++) {
    const z = -0.07 + k * 0.055, y = 0.29 + 0.03 * Math.sin((k + 0.5) / 4 * Math.PI);
    add(head, k % 2 ? KUPFER : MESSING, k % 2 ? zwei : metall, H.setze(H.feder(0.06, 0.13 + k * 0.015, 0.014, 0.25), [0, y, z], [0, 0.55, 1], [1, 0, 0]));
  }
  // Fliegerbrille auf der Stirn
  const brY = 0.236, brZ = -0.104;
  add(head, 0x3d2618, null, H.xf(new THREE.TorusGeometry(0.112, 0.011, 5, 32), 0, brY - 0.004, 0.02, Math.PI / 2, 0, 0, 1.03, 1.13, 1));
  for (const s of [-1, 1]) {
    add(head, MESSING, metall, H.xf(new THREE.CylinderGeometry(0.036, 0.034, 0.03, 16), s * 0.043, brY, brZ - 0.012, Math.PI / 2 - 0.25, s * 0.25, 0));
    add(head, MESSING, metall, H.xf(new THREE.TorusGeometry(0.035, 0.008, 6, 16), s * 0.045, brY + 0.004, brZ - 0.028, -0.25, s * 0.25, 0));
    add(head, 0x45d8cc, { emissive: 0x2ab0a6, emissiveIntensity: 0.35, roughness: 0.15 }, H.xf(new THREE.CircleGeometry(0.029, 16), s * 0.045, brY + 0.004, brZ - 0.03, Math.PI - 0.25, -s * 0.25, 0, 1, 1, 1));
  }
  add(head, MESSING, metall, H.xf(new THREE.BoxGeometry(0.03, 0.012, 0.014), 0, brY, brZ - 0.024));

  // Schafwollkragen und kurzer Fliegerschal
  add(torso, CREME, ZWEI(THREE), H.xf(new THREE.TorusGeometry(0.108, 0.045, 8, 20), 0, 0.47, 0.0, Math.PI / 2, 0, 0, 1, 0.9, 1));
  const schal = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    schal.push(H.V(-0.07 - 0.26 * t + 0.03 * Math.sin(t * 7), 0.5 - 0.1 * t - 0.12 * t * t, 0.1 + 0.45 * t));
  }
  add(torso, CREME, ZWEI(THREE), H.band(schal, (t) => 0.08 - 0.015 * t, (t) => 0.5 * Math.sin(t * 6)));
  // Abzeichen mit Schwingen auf der Brust
  add(torso, KUPFER, metall, H.xf(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), 0, 0.33, -0.168, Math.PI / 2, 0, 0));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    add(torso, k === 1 ? MESSING : KUPFER, metall, H.setze(H.feder(0.022, 0.06 - k * 0.012, 0.006), [s * 0.016, 0.333 - k * 0.008, -0.172], [s, 0.45 - k * 0.35, 0], [0, 0, -1]));
  }
  // Gürtelschnalle
  add(hips, KUPFER, metall, H.xf(new THREE.BoxGeometry(0.065, 0.05, 0.016), 0, 0.022, -0.143));
  add(hips, TUERKIS, null, H.xf(new THREE.CylinderGeometry(0.176, 0.176, 0.02, 20), 0, 0.055, 0, 0, 0, 0, 1, 1, 0.8));

  // Schulterpolster aus Flügelfedern
  for (const [arm, s] of [[armL, -1], [armR, 1]]) {
    add(arm, KUPFER, zwei, H.xf(new THREE.SphereGeometry(0.088, 16, 8, 0, Math.PI * 2, 0, 1.35), s * 0.02, 0.0, 0, 0, 0, -s * 0.35, 1.05, 0.75, 1.05));
    add(arm, KUPFER, zwei, H.xf(new THREE.SphereGeometry(0.012, 8, 6), s * 0.05, 0.06, -0.04));
    add(arm, KUPFER, zwei, H.xf(new THREE.SphereGeometry(0.012, 8, 6), s * 0.05, 0.06, 0.04));
    const lagen = [[ROST, 0.13, 0.05], [TUERKIS, 0.17, 0.02], [CREME, 0.22, -0.01]];
    lagen.forEach(([col, l, y], L) => {
      for (let k = 0; k < 5; k++) {
        const z = -0.075 + k * 0.0375;
        add(arm, col, null, H.setze(H.feder(0.055, l, 0.014, 0.12), [s * (0.05 + L * 0.012), y, z], [s * 0.75, -(0.5 + L * 0.3), z * 1.6], [s * 0.4, 1, 0]));
      }
    });
    // Türkis-Streifen am Oberarm
    add(arm, TUERKIS, null, H.xf(new THREE.CylinderGeometry(0.071, 0.069, 0.035, 16), 0, -0.16, 0));
  }
  for (const fa of [foreArmL, foreArmR]) {
    add(fa, TUERKIS, null, H.xf(new THREE.CylinderGeometry(0.068, 0.066, 0.025, 16), 0, -0.07, 0));
    add(fa, KUPFER, zwei, H.xf(new THREE.CylinderGeometry(0.056, 0.053, 0.05, 14), 0, -0.2, 0));
  }
  add.fertig();
}

// ------------------------------------------------------------------
// 3. Nebelfuchs
// ------------------------------------------------------------------
const FUCHS = 0xe8702a, FUCHS_WEISS = 0xf4efe6, FUCHS_DUNKEL = 0x2a1a1a, NEBEL = 0xb9a6ea, NEBEL_DUNKEL = 0x8467c8, VIOLETT = 0x2f1c47;

function dressFuchs(ctx) {
  const { THREE, parts } = ctx;
  const H = hilfen(THREE), add = sammler(ctx);
  const { head, torso, hips, foreArmL, foreArmR, armL, armR } = parts;
  const zwei = ZWEI(THREE);
  const glimmen = { emissive: 0xc9a2ff, emissiveIntensity: 0.8 };

  // Kapuze mit Fuchsohren
  const hc = [0, 0.19, 0.025], hr = 0.133, oeff = 0.88;
  umfaerben(ctx, torso, WESTE, 0x24173a);
  umfaerben(ctx, torso, GURTBAND, 0x4a3566);
  add(head, VIOLETT, zwei, H.kapuze(hc, hr, oeff, 1, 1.05, 1.12));
  add(head, 0x4a2f6e, null, H.xf(new THREE.TorusGeometry(hr * Math.sin(oeff) * 1.01, 0.012, 6, 28), hc[0], hc[1], hc[2] - hr * Math.cos(oeff) * 1.12, 0, 0, 0, 1, 1.05, 1));
  for (const s of [-1, 1]) {
    const base = [s * 0.068, 0.285, 0.0], dir = [s * 0.38, 1, 0.06];
    add(head, FUCHS, null, H.setze(H.kegel(0.052, 0.14, 8, 0.45), base, dir, [0, 0, -1]));
    add(head, FUCHS_WEISS, null, H.setze(H.kegel(0.032, 0.095, 8, 0.3), [base[0] + s * 0.004, base[1] + 0.008, -0.019], dir, [0, 0, -1]));
    const d = H.V(...dir).normalize();
    add(head, FUCHS_DUNKEL, null, H.setze(H.kegel(0.026, 0.05, 8, 0.5), [base[0] + d.x * 0.095, base[1] + d.y * 0.095, base[2] + d.z * 0.095], dir, [0, 0, -1]));
  }
  // Fuchs-Halbmaske: orange Stirn/Augenpartie, weiße Wangen, Schnauze, leuchtende Augenschlitze
  const mc = [0, 0.165, 0.0];
  add(head, FUCHS, zwei, H.xf(new THREE.SphereGeometry(0.104, 20, 8, 1.5 * Math.PI - 1.3, 2.6, 0.78, 0.8), ...mc, 0, 0, 0, 1.08, 1, 1.24));
  add(head, FUCHS_WEISS, zwei, H.xf(new THREE.SphereGeometry(0.103, 20, 4, 1.5 * Math.PI - 1.2, 2.4, 1.55, 0.42), ...mc, 0, 0, 0, 1.1, 1, 1.24));
  add(head, FUCHS, null, H.setze(H.kegel(0.042, 0.09, 10, 0.62), [0, 0.142, -0.11], [0, -0.12, -1], [0, 1, 0]));
  add(head, FUCHS_WEISS, null, H.setze(H.kegel(0.03, 0.075, 10, 0.5), [0, 0.128, -0.112], [0, -0.05, -1], [0, 1, 0]));
  add(head, FUCHS_DUNKEL, null, H.xf(new THREE.SphereGeometry(0.013, 10, 8), 0, 0.134, -0.198, 0, 0, 0, 1.2, 0.85, 1));
  add(head, FUCHS, null, H.setze(H.feder(0.05, 0.075, 0.012), [0, 0.205, -0.12], [0, 1, -0.3], [0, 0.3, -1]));
  for (const s of [-1, 1]) {
    add(head, FUCHS_WEISS, null, H.setze(H.kegel(0.03, 0.08, 8, 0.4), [s * 0.085, 0.14, -0.065], [s, -0.45, 0.15], [0, 0, -1]));
    add(head, FUCHS_DUNKEL, null, H.setze(H.feder(0.03, 0.058, 0.008), [s * 0.014, 0.162, -0.131], [s, 0.42, 0.25], [0, 0.1, -1]));
    add(head, 0xe4d2ff, glimmen, H.setze(H.feder(0.017, 0.04, 0.006), [s * 0.02, 0.163, -0.135], [s, 0.42, 0.25], [0, 0.1, -1]));
  }

  // Langer Nebelschal: Wickel um den Hals und zwei flatternde Enden
  add(torso, NEBEL, null, H.xf(new THREE.TorusGeometry(0.1, 0.05, 8, 20), 0, 0.47, 0.0, Math.PI / 2, 0, 0, 1, 0.9, 1));
  add(torso, NEBEL_DUNKEL, null, H.xf(new THREE.TorusGeometry(0.115, 0.035, 8, 20), 0, 0.43, -0.01, Math.PI / 2 + 0.18, 0, 0.1, 1, 0.85, 1));
  for (const [seite, lang, breit, phase, col] of [[1.3, 1, 0.13, 0, NEBEL], [-0.9, 0.8, 0.11, 1.7, NEBEL_DUNKEL]]) {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const z = 0.1 + 0.8 * t * lang;
      const y = 0.53 - 0.48 * Math.pow(t * lang, 1.6) + 0.035 * Math.sin(t * 9 + phase);
      const x = seite * (0.05 + 0.26 * t * lang) + 0.05 * Math.sin(t * 6.5 + phase);
      pts.push(H.V(x, y, z));
    }
    add(torso, col, zwei, H.band(pts, (t) => breit * (1 - 0.15 * t), (t) => 0.35 * Math.sin(t * 6 + phase)));
    // Fransen am Ende
    const e = pts[pts.length - 1];
    for (let k = -2; k <= 2; k++) add(torso, col, null, H.setze(new THREE.BoxGeometry(0.012, 0.06, 0.006), [e.x + k * 0.02, e.y - 0.01, e.z + 0.03], [0.1 * k, -0.5, 1], [0, 1, 0]));
  }
  // Leuchtender Anhänger
  add(torso, 0xc9a2ff, glimmen, H.xf(new THREE.OctahedronGeometry(0.024), 0, 0.395, -0.163, 0, 0, 0, 0.8, 1.4, 0.5));
  // Fuchsschwanz am Gürtel
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const r = 0.035 + 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08));
    const col = t > 0.78 ? FUCHS_WEISS : FUCHS;
    add(hips, col, null, H.xf(new THREE.SphereGeometry(r, 12, 9), -0.08 - 0.12 * t, -0.03 - 0.34 * t + 0.1 * t * t, 0.17 + 0.2 * t, 0, 0, 0, 1, 1.25, 1));
  }
  // Nebelbinden an den Unterarmen, dunkle Schulterkappen
  for (const fa of [foreArmL, foreArmR]) {
    for (const y of [-0.105, -0.15, -0.195]) add(fa, NEBEL, null, H.xf(new THREE.CylinderGeometry(0.058, 0.056, 0.03, 14), 0, y, 0, 0.15, 0, 0));
  }
  for (const [arm, s] of [[armL, -1], [armR, 1]]) {
    add(arm, VIOLETT, zwei, H.xf(new THREE.SphereGeometry(0.085, 16, 8, 0, Math.PI * 2, 0, 1.4), s * 0.015, 0.0, 0, 0, 0, -s * 0.3, 1.05, 0.8, 1.05));
  }
  add.fertig();
}

// ------------------------------------------------------------------
// 4. Sturmkrähe
// ------------------------------------------------------------------
const KR_DUNKEL = 0x141a2c, KR_BLAU = 0x25386a, KR_GLANZ = 0x4569b8, HUT = 0x191b26, BLITZ = 0xffdc45;

function dressKraehe(ctx) {
  const { THREE, parts } = ctx;
  const H = hilfen(THREE), add = sammler(ctx);
  const { head, torso, hips, armL, armR, foreArmL, foreArmR } = parts;
  const fcol = (i) => [KR_DUNKEL, KR_BLAU, KR_DUNKEL, KR_GLANZ][i % 4];
  umfaerben(ctx, torso, WESTE, 0x171c2e);
  umfaerben(ctx, torso, GURTBAND, 0x2b3550);

  // Breitkrempiger Hut mit Band und Feder
  add(head, HUT, null,
    H.xf(new THREE.CylinderGeometry(0.088, 0.104, 0.14, 28), 0, 0.3, 0.02, 0, 0, 0, 1, 1, 1.1),
    H.xf(new THREE.SphereGeometry(0.088, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.37, 0.02, 0, 0, 0, 1, 0.3, 1.1),
    H.xf(new THREE.CylinderGeometry(0.225, 0.225, 0.014, 36), 0, 0.236, 0.02, -0.07, 0, 0.03, 1, 1, 1.05),
    H.xf(new THREE.TorusGeometry(0.225, 0.011, 6, 36), 0, 0.243, 0.02, Math.PI / 2 - 0.07, 0.03, 0, 1, 1.05, 1));
  add(head, KR_GLANZ, null, H.xf(new THREE.CylinderGeometry(0.103, 0.106, 0.034, 28), 0, 0.258, 0.02, 0, 0, 0, 1, 1, 1.1));
  add(head, 0xe8eef8, null, H.setze(H.feder(0.06, 0.32, 0.012, 0.25), [0.095, 0.26, 0.05], [0.3, 1, 0.5], [1, 0, -0.2]));
  add(head, KR_BLAU, null, H.setze(H.feder(0.05, 0.24, 0.012, 0.2), [0.1, 0.255, 0.075], [0.5, 1, 0.7], [1, 0, -0.3]));
  add(head, BLITZ, { emissive: BLITZ, emissiveIntensity: 0.5 }, H.xf(new THREE.SphereGeometry(0.012, 8, 6), 0.104, 0.26, 0.03));

  // Hoher Federkragen (vorne offen)
  for (const [n, rx, rz, l, y0] of [[13, 0.15, 0.13, 0.27, 0.41], [11, 0.13, 0.11, 0.21, 0.44]]) {
    for (let i = 0; i < n; i++) {
      const a = -2.25 + i * (4.5 / (n - 1));
      const sa = Math.sin(a), ca = Math.cos(a);
      add(torso, fcol(i + (n === 11 ? 1 : 0)), null, H.setze(H.feder(0.075, l, 0.015, -0.18), [sa * rx, y0, ca * rz], [sa * 0.38, 1, ca * 0.3], [sa, 0.15, ca]));
    }
  }
  // Federmantel: Rockschöße an der Hüfte
  for (const [n, rx, rz, l, y0, off] of [[11, 0.2, 0.18, 0.48, 0.03, 0], [10, 0.215, 0.195, 0.4, -0.1, 0.5]]) {
    for (let i = 0; i < n; i++) {
      const a = -2.15 + (i + off) * (4.3 / (n - 1 + off));
      const sa = Math.sin(a), ca = Math.cos(a);
      add(hips, fcol(i + (off ? 2 : 0)), null, H.setze(H.feder(0.1, l, 0.016, 0.12), [sa * rx, y0, ca * rz], [sa * 0.28, -1, ca * 0.28 + 0.05], [sa, 0, ca]));
    }
  }
  // Federn über den Rücken, über dem Rucksack
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.075;
    add(torso, fcol(i + 1), null, H.setze(H.feder(0.09, 0.17, 0.015, 0.15), [x, 0.545, 0.16], [x * 0.8, -0.12, 1], [0, 1, 0.2]));
  }
  // Gezackte Schulterfedern
  for (const [arm, s] of [[armL, -1], [armR, 1]]) {
    add(arm, KR_DUNKEL, null, H.xf(new THREE.SphereGeometry(0.085, 16, 8, 0, Math.PI * 2, 0, 1.35), s * 0.015, 0.0, 0, 0, 0, -s * 0.3, 1.05, 0.75, 1.05));
    for (let L = 0; L < 2; L++) for (let k = 0; k < 4; k++) {
      const z = -0.06 + k * 0.04;
      add(arm, fcol(k + L * 2 + 1), null, H.setze(H.feder(0.06, L ? 0.16 : 0.21, 0.014, -0.15),
        [s * 0.05, 0.05 - L * 0.04, z], [s, L ? -0.15 : 0.45, z * 2.2], [0, 1, 0]));
    }
  }
  for (const fa of [foreArmL, foreArmR]) {
    add(fa, KR_GLANZ, null, H.xf(new THREE.CylinderGeometry(0.067, 0.065, 0.022, 16), 0, -0.07, 0));
    for (let k = 0; k < 3; k++) add(fa, KR_BLAU, null, H.setze(H.feder(0.04, 0.1, 0.01, 0.1), [0, -0.1 - k * 0.04, 0.055], [0, -1, 0.15], [0, 0, 1]));
  }
  // Leuchtende Blitz-Anstecknadel
  const pin = { emissive: BLITZ, emissiveIntensity: 0.8 };
  add(torso, 0x2a2e3a, { metalness: 0.7, roughness: 0.35 }, H.xf(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 16), -0.075, 0.395, -0.15, Math.PI / 2 - 0.25, 0, 0));
  add(torso, BLITZ, pin,
    H.xf(new THREE.BoxGeometry(0.015, 0.036, 0.007), -0.07, 0.409, -0.156, -0.25, 0, -0.45),
    H.xf(new THREE.BoxGeometry(0.03, 0.011, 0.007), -0.075, 0.395, -0.156, -0.25, 0, 0),
    H.xf(new THREE.BoxGeometry(0.015, 0.036, 0.007), -0.08, 0.381, -0.152, -0.25, 0, -0.45));
  add.fertig();
}

// ------------------------------------------------------------------
// Skins
// ------------------------------------------------------------------
export const SKINS = [
  {
    id: 'moos-laeufer', name: 'Moosläufer', rarity: 'uncommon',
    desc: 'Wer still genug steht, wird vom Wald für einen Baum gehalten.',
    look: { jacket: 0x5d7f35, pants: 0x5b4a32, skin: 0xe0ac84, hair: 0x6b4428, scarf: 0x9ac24f, leather: 0x7a5432, leatherDark: 0x4a3322, headStyle: 3 },
    dress: dressMoos,
  },
  {
    id: 'kupferfalke', name: 'Kupferfalke', rarity: 'rare',
    desc: 'Fliegt jeden Sprung so, als gäbe es keinen Boden.',
    look: { jacket: ROST, pants: 0x4a3a2e, skin: 0xc68a62, hair: 0x222222, scarf: CREME, leather: 0x8a4f2a, leatherDark: 0x3d2618, headStyle: 3 },
    dress: dressFalke,
  },
  {
    id: 'nebelfuchs', name: 'Nebelfuchs', rarity: 'epic',
    desc: 'Kommt mit dem Morgennebel und ist fort, bevor er sich lichtet.',
    look: { jacket: 0x3b2356, pants: 0x2a1c3c, skin: 0xf1c8a0, hair: 0xe8e4f0, scarf: NEBEL, leather: 0x3a2a48, leatherDark: 0x1e1528, headStyle: 3 },
    dress: dressFuchs,
  },
  {
    id: 'sturmkraehe', name: 'Sturmkrähe', rarity: 'epic',
    desc: 'Wo sie landet, riecht die Luft nach Gewitter.',
    look: { jacket: 0x1d2440, pants: 0x1a1d2a, skin: 0xe0ac84, hair: 0x111111, scarf: 0x2b3f78, leather: 0x2b2b38, leatherDark: 0x15151d, headStyle: 3 },
    dress: dressKraehe,
  },
];

// Vorschau (Vorderansicht)
const vorschau = (i) => (ctx) => { const r = buildSkinnedPlayer(ctx, SKINS[i]); r.rotation.y = Math.PI; return r; };
export const vorschauMoosLaeufer = vorschau(0);
export const vorschauKupferfalke = vorschau(1);
export const vorschauNebelfuchs = vorschau(2);
export const vorschauSturmkraehe = vorschau(3);
