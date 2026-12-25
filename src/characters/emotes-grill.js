// Emote „Schaschlik“: Vor der Figur erscheint ein Holzkohlegrill, sie dreht die Spieße, fächert die Glut an und riecht am besten Stück.
// Aufbau und Requisiten wie in emotes-promi.js. Der Grill hängt an der Wurzel der Figur, Maße in Metern, vorn = -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kopf } from './emotes.js';
import { arm, stand, weg, ab, zack, misch, HAENGT_R, HAENGT_L } from './siegesposen.js';
import { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';
import { rauchBild } from './emotes-meme.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const RAND = 0.9, MITTE = -0.65, BREIT = 0.92, TIEF = 0.36; // Oberkante, Mitte und Maße der Wanne
const GRIFF_Z = -0.375, SPIESS_X = [-0.3, -0.1, 0.1, 0.3], NASE = 2; // der Spieß NASE wird am Ende hochgenommen
const WOLKEN = 14, FUNKEN = 12;
/** Fester Zufall 0 bis 1, damit jeder Grill gleich aussieht */
const zufall = (n) => { const x = sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---------- Modelle ----------
/** Geometrie verschieben und einfärben, damit sich viele Teile zu einem Netz zusammenfassen lassen */
const DREH = new THREE.Matrix4(), LAGE = new THREE.Euler();
function stueck(geo, farbe, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(DREH.makeRotationFromEuler(LAGE.set(rx, ry, rz)).setPosition(x, y, z));
  const n = g.attributes.position.count, c = new THREE.Color(farbe), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(f, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)); return g;
}
/** Unregelmäßiger Brocken (Fleisch oder Kohle), Beulen aus der Richtung gerechnet, damit keine Risse entstehen */
function brocken(r, samen, [sx, sy, sz], fein = 2) {
  const g = new THREE.IcosahedronGeometry(1, fein), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const e = 0.45, b = 1 + 0.09 * sin(v.x * 4 + samen) + 0.08 * sin(v.y * 5 + samen * 2.3) + 0.07 * sin(v.z * 4.5 + samen * 3.1);
    v.set(Math.sign(v.x) * Math.abs(v.x) ** (1 - e * 0.6), Math.sign(v.y) * Math.abs(v.y) ** (1 - e * 0.6), Math.sign(v.z) * Math.abs(v.z) ** (1 - e * 0.6)).multiplyScalar(r * b); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  g.computeVertexNormals(); return g;
}
/** Röststreifen und dunkle Kanten auf ein eingefärbtes Stück malen */
function roesten(g, samen) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * sin(p.getX(i) * 150 + samen) * sin(p.getY(i) * 130 + samen * 1.7) + 0.2 * sin(p.getZ(i) * 210 + samen * 2), h = Math.min(1.15, Math.max(0.22, k)); c.setXYZ(i, c.getX(i) * h, c.getY(i) * h * 0.96, c.getZ(i) * h * 0.9); }
  return g;
}
/** Glut: unten hell, oben Asche und dunkle Flecken. Der Rotwert der Farbe steuert das Leuchten. */
function gluehen(g, samen) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const h = Math.min(1, Math.max(0.03, 0.42 + 0.5 * sin(p.getX(i) * 95 + samen) * cos(p.getZ(i) * 88 + samen * 2) - (p.getY(i) - RAND + 0.085) * 14)); c.setXYZ(i, 0.05 + 0.3 * h, 0.045 + 0.03 * h, 0.042); }
  return g;
}
const fertig = {}; // Geometrien nur einmal bauen, alle Grills teilen sie
const einmal = (name, bauen) => (fertig[name] ||= mergeGeometries(bauen()));
const bunt = (rau, metall = 0) => stoff(0xffffff, rau, metall, { vertexColors: true });

/** Ein Spieß: Ursprung am Griff, die Spitze zeigt nach -Z */
function bauSpiess(nr) {
  const metall = einmal('spiess', () => [
    stueck(new THREE.BoxGeometry(0.007, 0.0045, 0.55), 0xb8bcc0, [0, 0, -0.245]), stueck(new THREE.ConeGeometry(0.0036, 0.03, 4), 0xb8bcc0, [0, 0, -0.534], [-PI / 2, 0, 0]),
    stueck(new THREE.TorusGeometry(0.014, 0.0026, 8, 20), 0xb8bcc0, [0, 0, 0.043], [PI / 2, 0, 0]),
  ]), holz = einmal('griff', () => [stueck(new THREE.CapsuleGeometry(0.0105, 0.066, 4, 12), 0x6b3f22, [0, 0, -0.012], [PI / 2, 0, 0])]);
  const essen = einmal('essen' + nr, () => {
    const l = []; let z = -0.135;
    for (let i = 0; i < 11; i++) {
      const s = nr * 20 + i, gross = i % 2 === 0, w = zufall(s) * PI;
      if (gross) { z -= 0.0215; l.push(roesten(stueck(brocken(0.03, s, [0.95 + 0.2 * zufall(s + 5), 0.85 + 0.15 * zufall(s + 9), 0.74]), [0x8f5230, 0x7c4427, 0x9c6238][s % 3], [0.003 * sin(s), 0.003 * cos(s * 2), z], [0, 0, w]), s)); z -= 0.0215; }
      else { z -= 0.005; const zwiebel = i % 4 === 1; l.push(stueck(brocken(0.029, s, [1, zwiebel ? 0.95 : 0.8, 0.2], 1), zwiebel ? 0xe2cdb4 : (nr + (i >> 1)) % 2 ? 0xb3261a : 0x4f7a2a, [0, 0, z], [0.12 * sin(s), 0.12 * cos(s), w])); z -= 0.005; }
    }
    return l;
  });
  return gruppe(new THREE.Mesh(metall, bunt(0.3, 0.9)), new THREE.Mesh(holz, bunt(0.75)), new THREE.Mesh(essen, bunt(0.5)));
}
/** Wanne auf vier Beinen, Kohle und Glut. Kinder: 0 Blech, 1 Kohle, 2 Glut */
function bauGrill() {
  const blech = einmal('blech', () => {
    const l = [], B = BREIT, T = TIEF, H = 0.17, y = RAND - H / 2, d = 0.008, SCHWARZ = 0x2a2b2d, k = (x, y_, z, lage, dreh, f = SCHWARZ) => l.push(stueck(new THREE.BoxGeometry(x, y_, z), f, lage, dreh));
    for (const s of [-1, 1]) {
      k(B, H, d, [0, y, s * T / 2]); k(d, H, T, [s * B / 2, y, 0]);
      k(B + 0.03, 0.01, 0.024, [0, RAND - 0.004, s * (T / 2 + 0.006)], undefined, 0x3a3b3e); k(0.024, 0.01, T + 0.03, [s * (B / 2 + 0.006), RAND - 0.004, 0], undefined, 0x3a3b3e);
      // Tragegriffe an den Seiten
      l.push(stueck(new THREE.TorusGeometry(0.05, 0.007, 8, 18, PI), 0x77797c, [s * (B / 2 + 0.006), y + 0.01, 0], [PI / 2, 0, -s * PI / 2]));
      for (const v of [-1, 1]) { l.push(stueck(new THREE.CylinderGeometry(0.013, 0.011, RAND - H + 0.05, 10), SCHWARZ, [s * (B / 2 - 0.035), (RAND - H + 0.05) / 2, v * (T / 2 - 0.02)], [v * 0.05, 0, -s * 0.03])); l.push(stueck(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 12), 0x151515, [s * (B / 2 - 0.035), 0.006, v * (T / 2 - 0.02)])); }
      // Luftlöcher in den langen Seiten
      for (let i = 0; i < 9; i++) l.push(stueck(new THREE.CylinderGeometry(0.011, 0.011, 0.002, 14), 0x070707, [(i - 4) * 0.092, y - 0.035, s * (T / 2 + d / 2 + 0.0005)], [PI / 2, 0, 0]));
    }
    k(B, d, T, [0, RAND - H, 0]); k(B - 0.08, 0.012, 0.02, [0, 0.27, 0]); for (const s of [-1, 1]) k(0.016, 0.012, T - 0.03, [s * (B / 2 - 0.035), 0.27, 0]);
    return l;
  });
  const kohlen = (an) => { const l = []; for (let i = 0; i < 90; i++) { if ((zufall(i + 0.5) < 0.42) !== an) continue; const a = zufall(i * 3 + 1); l.push((an ? gluehen : (g) => g)(stueck(brocken(0.026 + 0.014 * a, i, [1.15, 0.75, 0.95], 1), an ? 0x6a2a18 : a > 0.6 ? 0x6e6a66 : 0x1d1b1a, [((i % 15) - 7) * 0.057 + 0.012 * sin(i * 9), RAND - 0.088 + 0.014 * a, (Math.floor(i / 15) - 2.5) * 0.05 + 0.01 * sin(i * 5)], [a * 6, i, a * 3]), i)); } return l; };
  const glut = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0xff5a14, emissiveIntensity: 2 }); // eigenes Material, die Glut pulsiert je Grill
  glut.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= pow(max(0.0, vColor.r - 0.05) / 0.3, 1.6);'); };
  return gruppe(new THREE.Mesh(blech, bunt(0.55, 0.65)), new THREE.Mesh(einmal('kohle', () => kohlen(false)), bunt(0.95)), new THREE.Mesh(einmal('glut', () => kohlen(true)), glut));
}
const bauFaecher = () => gruppe(new THREE.Mesh(einmal('faecher', () => {
  const l = [stueck(new THREE.CylinderGeometry(0.009, 0.011, 0.17, 10), 0x7a5230, [0, 0.0, 0])];
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.025, h = 0.2 * Math.sqrt(1 - (x / 0.125) ** 2); l.push(stueck(new THREE.BoxGeometry(0.0235, h, 0.006), i % 2 ? 0xc9a263 : 0xb58c4e, [x, 0.17, i % 2 ? 0.001 : -0.001])); }
  for (const y of [0.12, 0.17, 0.22]) l.push(stueck(new THREE.BoxGeometry(0.2, 0.009, 0.011), 0x8c6434, [0, y, 0]));
  return l;
}), bunt(0.85)));
const bauQualm = () => gruppe(...Array.from({ length: WOLKEN }, (_, i) => new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchBild(), color: 0xc4c6c8, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.9 }))));
const bauFunken = () => { const k = new THREE.SphereGeometry(0.0035, 6, 4), m = stoff(0xff8a30, 0.6, 0, { emissive: 0xff6a18, emissiveIntensity: 2.2 }); return gruppe(...Array.from({ length: FUNKEN }, () => teil(k, m))); };

// ---------- Bewegung ----------
const DAUER = 11, SCHRITT = 1.15, V = new THREE.Vector3(), M = new THREE.Matrix4();
/** Halbe Drehungen je Spieß: [Spieß, Beginn, Hand]. Je Durchlauf eine gerade Zahl, sonst springt der Spieß am Ende. */
const DREHUNGEN = [];
for (let n = 0; n < 4; n++) DREHUNGEN.push([n % 2 ? 2 : 3, 0.55 + n * SCHRITT, 1], [n % 2 ? 1 : 0, 0.85 + n * SCHRITT, -1]);
DREHUNGEN.push([2, 5.6, 1], [2, 6.35, 1]);
const WENDEN = 0.5;
/** Hand über den Spießen: [x, Höhe über dem Griff, Drehung des Handgelenks] */
function greifen(u, s) {
  const l = DREHUNGEN.filter((d) => d[2] === s); let x = SPIESS_X[l[0][0]], hub = 1, dreh = 0;
  l.forEach(([nr, a], i) => {
    if (i) x = misch(x, SPIESS_X[nr], ab(u, l[i - 1][1] + WENDEN + 0.08, a - 0.1));
    hub -= fenster(u, a - 0.2, a + WENDEN, 0.16); dreh += ab(u, a, a + WENDEN) - ab(u, a + WENDEN + 0.05, a + WENDEN + 0.35);
  });
  x = misch(x, SPIESS_X[l[0][0]], ab(u, 7.4, 8.2)); // zurück zum ersten Spieß, bevor der Durchlauf neu beginnt
  return [x, Math.max(0, hub), dreh];
}
/** Schaschlik: Spieße drehen, Glut anfächern, am besten Stück riechen, zurücklegen. */
function schaschlik(p, t) {
  const u = takt(t, DAUER), an = ab(t, 0.15, 0.6), faech = fenster(u, 5.35, 7.0, 0.4), hoch = ab(u, 7.55, 8.25) * (1 - ab(u, 9.9, 10.55)), riech = fenster(u, 8.3, 9.0, 0.3), lob = fenster(u, 9.15, 9.8, 0.2);
  const [xR, hR, dR] = greifen(u, 1), [xL, hL, dL] = greifen(u, -1), schau = (xR * (1 - hR) + xL * (1 - hL)) * (1 - hoch);
  stand(p, t, { b: 0.17, tief: 0.02 + 0.012 * faech * sin(t * 12) ** 2, vorR: 0.05, vorL: -0.05, gewicht: 0.02 });
  p.torso.rotation.x += (-0.27 + 0.2 * hoch - 0.05 * riech) * an; p.torso.rotation.y = (-0.25 * schau + 0.1 * hoch) * an;
  kopf(p, (-0.34 * (1 - hoch) - 0.12 * riech + 0.1 * lob + 0.07 * lob * sin(t * 13)) * an, (-0.5 * schau - 0.12 * hoch) * an, 0.06 * riech + 0.04 * sin(t * 1.3) * an);

  // Alle Ziele liegen im Raum der Wurzel, die Arme rechnen im Raum des Oberkörpers
  p.hips.updateMatrix(); p.torso.updateMatrix(); M.multiplyMatrices(p.hips.matrix, p.torso.matrix);
  const vorGesicht = V.set(0.075, 0.13 + 0.05 * riech, -0.335 + 0.02 * riech).applyMatrix4(M).toArray(), umkehr = M.invert(), lokal = (q) => V.set(...q).applyMatrix4(umkehr).toArray();
  const ruht = (nr) => [SPIESS_X[nr], RAND + 0.009, GRIFF_Z], griff = weg(ruht(NASE), vorGesicht, hoch), haelt = fenster(u, 7.2, 10.6, 0.25);
  const zielR = weg([xR, RAND + 0.08 + 0.05 * hR, GRIFF_Z + 0.045], [griff[0] + 0.012, griff[1] + misch(0.071, 0, hoch), griff[2] + misch(0.045, 0.04, hoch)], haelt);
  const zielL = weg([xL, RAND + 0.08 + 0.05 * hL, GRIFF_Z + 0.045], [-0.29, 1.09 + 0.05 * sin(t * 14), -0.36 - 0.03 * sin(t * 14)], faech);
  arm(p, 1, weg(HAENGT_R, lokal(zielR), an), [1, -0.35, 0.35]); arm(p, -1, weg(weg(HAENGT_L, lokal(zielL), an), [-0.25, 0.02, -0.06], hoch), [-1, -0.35, 0.35]);
  p.palmR.rotation.y = 0.9 * dR * an; p.palmL.rotation.y = -0.9 * dL * an; p.palmL.rotation.x = 0.35 * sin(t * 14 + 0.7) * faech;

  // Der Grill federt aus dem Boden, danach liegen die Spieße auf
  const da = zack(t, 0, 0.4), glueh = 0.5 + 0.5 * sin(t * 2.3) * sin(t * 3.7 + 1);
  const G = requisite(p, wurzel(p), 'grill', bauGrill); G.position.set(0, 0, MITTE); zeige(G, da); G.children[2].material.emissiveIntensity = 1.1 + 0.7 * glueh + 2.6 * faech * (0.7 + 0.3 * sin(t * 14));
  SPIESS_X.forEach((x, nr) => {
    const S = requisite(p, wurzel(p), 'spiess' + nr, () => bauSpiess(nr)), h = nr === NASE ? hoch : 0; let w = 0; for (const [n, a] of DREHUNGEN) if (n === nr) w += PI * ab(u, a, a + WENDEN);
    if (h) S.position.set(...griff); else S.position.set(...ruht(nr)); S.position.y += 0.12 * (1 - ab(t, 0.3 + nr * 0.06, 0.55 + nr * 0.06));
    S.rotation.set(misch(0, 1.5 + 0.2 * riech, h), 0, w + 0.5 * sin(t * 2.2) * fenster(u, 8.3, 9.7, 0.3) * (h ? 1 : 0)); zeige(S, ab(t, 0.25 + nr * 0.06, 0.45 + nr * 0.06));
  });
  const F = requisite(p, p.palmL, 'faecher', bauFaecher); F.position.set(0, -0.075, -0.012); F.rotation.set(-1.75, 0, 0); zeige(F, faech);

  // Rauch steigt von der Glut auf, beim Fächern mehr. Dann fliegen auch Funken.
  const Q = requisite(p, wurzel(p), 'qualm', bauQualm); Q.children.forEach((s, i) => {
    const a = takt(t / 3 + i / WOLKEN, 1), x = 0.8 * (zufall(i) - 0.5); s.position.set(x + 0.09 * sin(a * 5 + i) * a, RAND + 0.04 + 0.85 * a, MITTE - 0.12 * a + 0.05 * cos(a * 4 + i * 2) * a); s.scale.setScalar(0.09 + 0.34 * a);
    s.material.opacity = (0.16 + 0.16 * faech) * ab(a, 0, 0.15) * (1 - a) * ab(t, 0.4, 1.4); s.visible = s.material.opacity > 0.004;
  });
  const N = requisite(p, wurzel(p), 'funken', bauFunken); N.children.forEach((s, i) => {
    const a = takt(t * (0.8 + 0.3 * zufall(i + 40)) + zufall(i), 1); s.position.set(0.7 * (zufall(i + 20) - 0.5) + 0.07 * sin(a * 9 + i), RAND - 0.03 + 0.55 * a, MITTE + 0.2 * (zufall(i + 60) - 0.5)); zeige(s, faech * (1 - a) * ab(a, 0, 0.1));
  });
}

export { stueck, einmal, bunt };
export const EMOTES = [
  { id: 'schaschlik', name: 'Schaschlik', rarity: 'epic', desc: 'Grill aufstellen, Spieße drehen, Glut anfächern. Wer zuerst fragt, ob es fertig ist, kriegt nichts.', pose: schaschlik },
];
