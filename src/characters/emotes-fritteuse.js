// Emote „Frittenschicht“: Mütze auf, Korb aus der Fritteuse, Pommes schwenken, in die Packung kippen und aus großer Höhe salzen.
// Requisiten wie in emotes-promi.js. Alle Teile hängen an der Wurzel der Figur, die Mütze am Kopf. Maße in Metern, vorn = -Z. Zeichen und Muster sind eigene Entwürfe.
import * as THREE from 'three';
import { kopf } from './emotes.js';
import { arm, stand, weg, ab, zack, misch, klemm, HAENGT_R, HAENGT_L, HUEFTE_L, RAUS_L } from './siegesposen.js';
import { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';
import { rauchBild } from './emotes-meme.js';
import { stueck, einmal, bunt } from './emotes-grill.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const RAND = 0.9, MITTE = -0.58, BREIT = 0.98, TIEF = 0.48;   // Oberkante, Mitte und Maße der Fritteuse
const BECKEN = [0.21, -0.585, 0.25, 0.37], SCHALE = [-0.2, -0.61, 0.4, 0.3], OEL = 0.868; // je [x, z, Breite, Tiefe], Höhe des Öls
const ROT = 0xc01f18, GELB = 0xf6b81c, CREME = 0xf4efe2, STAHL = 0xb4b9bd;
const POMMES = 46, KOERNER = 44, BLASEN = 34, FUNKEN = 22, WOLKEN = 10;
/** Fester Zufall 0 bis 1 */
const zufall = (n) => { const x = sin(n * 127.1 + 9.2) * 43758.5453; return x - Math.floor(x); };

// ---------- Modelle ----------
const kiste = (b, h, t, farbe, lage, dreh) => stueck(new THREE.BoxGeometry(b, h, t), farbe, lage, dreh);
const rolle = (r, l, farbe, lage, dreh, n = 14) => stueck(new THREE.CylinderGeometry(r, r, l, n), farbe, lage, dreh);
/** Stab zwischen zwei Punkten */
function stab(a, b, r, farbe, n = 5) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return stueck(g, farbe, A.addScaledVector(d, 0.5).toArray());
}
/** Das W der Weltenwanderer als Platte mit geraden Kanten, von beiden Seiten lesbar */
const W_FORM = [[-0.58, 0.5], [-0.38, 0.5], [-0.23, -0.12], [-0.09, 0.28], [0.09, 0.28], [0.23, -0.12], [0.38, 0.5], [0.58, 0.5], [0.32, -0.5], [0.14, -0.5], [0, -0.06], [-0.14, -0.5], [-0.32, -0.5]];
function zeichen(gross, farbe, lage, dicke = 0.004) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(W_FORM.map(([x, y]) => new THREE.Vector2(x * gross, y * gross))), { depth: dicke, bevelEnabled: false }); g.translate(0, 0, -dicke / 2); return stueck(g, farbe, lage);
}
/** Freie Fläche aus Punkten f(u, v), Farbe je Feld. Felder teilen keine Ecken, damit Streifen scharf bleiben. */
function flaeche(nu, nv, f, farbe) {
  const P = [], C = [], c = new THREE.Color();
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = f(i / nu, j / nv), b = f((i + 1) / nu, j / nv), d = f(i / nu, (j + 1) / nv), e = f((i + 1) / nu, (j + 1) / nv); P.push(...a, ...b, ...e, ...a, ...e, ...d);
    c.set(farbe((i + 0.5) / nu, (j + 0.5) / nv)); for (let k = 0; k < 6; k++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals(); return g;
}
/** flaeche() hat keine Bildkoordinaten, beim Zusammenfassen müssen alle Teile gleich sein */
const ohneUv = (g) => { g.deleteAttribute('uv'); return g; };
const papier = () => stoff(0xffffff, 0.82, 0, { vertexColors: true, side: THREE.DoubleSide });

function bauFritteuse() {
  const blech = einmal('fritteuse', () => {
    const l = [], v = MITTE - TIEF / 2, h = MITTE + TIEF / 2, U = 0.1, H = RAND - U, y = U + H / 2, d = 0.012;
    // Seiten und Zwischenwand, oben offen für Becken und Schale
    for (const x of [-BREIT / 2, BREIT / 2]) l.push(kiste(d, H, TIEF, STAHL, [x, y, MITTE]));
    l.push(kiste(BREIT, H, d, STAHL, [0, y, v]), kiste(BREIT, H, d, STAHL, [0, y, h]), kiste(BREIT, d, TIEF, 0x5c6063, [0, U, MITTE]));
    // Deckblech um die beiden Öffnungen
    const [bx, bz, bb, bt] = BECKEN, [sx, sz, sb, st] = SCHALE, zu = (x0, x1, z0, z1) => x1 - x0 > 0.001 && z1 - z0 > 0.001 && l.push(kiste(x1 - x0, 0.012, z1 - z0, 0xc6cbce, [(x0 + x1) / 2, RAND - 0.006, (z0 + z1) / 2]));
    const L = -BREIT / 2 - 0.012, R = BREIT / 2 + 0.012, V = v - 0.012, N = h + 0.012, m = (sx + sb / 2 + bx - bb / 2) / 2;
    zu(L, sx - sb / 2, V, N); zu(sx + sb / 2, m, V, N); zu(m, bx - bb / 2, V, N); zu(bx + bb / 2, R, V, N);
    for (const [x, z, b, t] of [BECKEN, SCHALE]) { zu(x - b / 2, x + b / 2, V, z - t / 2); zu(x - b / 2, x + b / 2, z + t / 2, N); }
    // Wände von Becken und Schale
    for (const [x, z, b, t, tief] of [[...BECKEN, 0.2], [...SCHALE, 0.07]]) {
      const f = 0x8d9296; for (const s of [-1, 1]) { l.push(kiste(0.006, tief, t, f, [x + s * b / 2, RAND - tief / 2, z]), kiste(b, tief, 0.006, f, [x, RAND - tief / 2, z + s * t / 2])); l.push(kiste(0.012, 0.01, t + 0.024, 0xd8dcde, [x + s * (b / 2 + 0.006), RAND + 0.004, z]), kiste(b, 0.01, 0.012, 0xd8dcde, [x, RAND + 0.004, z + s * (t / 2 + 0.006)])); }
      l.push(kiste(b, 0.006, t, f, [x, RAND - tief, z]));
    }
    // Füße, Regler und Thermometer auf der Seite der Köchin oder des Kochs
    for (const a of [-1, 1]) for (const b of [-1, 1]) l.push(rolle(0.02, U, 0x3a3d40, [a * (BREIT / 2 - 0.05), U / 2, MITTE + b * (TIEF / 2 - 0.05)]));
    for (const x of [0.13, 0.29]) l.push(rolle(0.026, 0.03, 0x1b1c1e, [x, 0.79, h + 0.02], [PI / 2, 0, 0], 20), kiste(0.005, 0.024, 0.004, 0xffffff, [x, 0.797, h + 0.037]));
    return l;
  });
  const front = einmal('fritteusenfront', () => { // Schauseite für die Zuschauer: Rot mit hellen Streifen und W
    const v = MITTE - TIEF / 2 - 0.007, l = [kiste(BREIT - 0.03, 0.62, 0.008, ROT, [0, 0.5, v]), kiste(BREIT - 0.03, 0.035, 0.01, GELB, [0, 0.79, v]), kiste(BREIT - 0.03, 0.02, 0.01, GELB, [0, 0.2, v])];
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (i < 3) l.push(kiste(0.03, 0.5, 0.01, CREME, [s * (0.24 + i * 0.09), 0.49, v]));
    return [...l, zeichen(0.27, GELB, [0, 0.5, v - 0.008], 0.012)];
  });
  const vorrat = einmal('pommesvorrat', () => { // Haufen in der warmen Schale
    const l = []; for (let i = 0; i < 90; i++) { const a = zufall(i), b = zufall(i + 200), c = zufall(i + 400), mitte = 1 - Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)) * 1.6; l.push(kiste(0.0105, 0.0105, 0.06 + 0.025 * c, [0xe9b544, 0xdfa436, 0xf0c25a][i % 3], [SCHALE[0] + (a - 0.5) * 0.31, RAND - 0.058 + 0.06 * c * mitte + 0.012, SCHALE[1] + (b - 0.5) * 0.21], [(c - 0.5) * 0.7, zufall(i + 600) * PI, 0])); }
    return l;
  });
  const oel = teil(new THREE.PlaneGeometry(BECKEN[2] - 0.006, BECKEN[3] - 0.006), stoff(0xc9850f, 0.08, 0.1, { emissive: 0x7a4300, emissiveIntensity: 0.45, transparent: true, opacity: 0.9 }), BECKEN[0], OEL, BECKEN[1], -PI / 2);
  const lampe = teil(new THREE.SphereGeometry(0.011, 12, 8), stoff(0xff5a30, 0.4, 0, { emissive: 0xff2a08, emissiveIntensity: 2.4 }), 0.21, 0.83, MITTE + TIEF / 2 + 0.008);
  return gruppe(new THREE.Mesh(blech, bunt(0.32, 0.75)), new THREE.Mesh(front, bunt(0.35)), new THREE.Mesh(vorrat, bunt(0.65)), oel, lampe);
}
/** Frittierkorb: Ursprung am Griff, der Korb hängt nach -Z und unten */
const KORB = { b: 0.17, h: 0.11, t: 0.23, y: -0.085, z: -0.255 };
function bauKorb() {
  const { b, h, t, y, z } = KORB, D = 0xd2d6d9, r = 0.0014;
  const draht = einmal('fritierkorb', () => {
    const l = [], e = (x, k, w) => [x * b * (1 - 0.1 * k), y - k * h, z + w * t * (1 - 0.08 * k)]; // k: 0 Rand, 1 Boden
    for (const k of [0, 0.34, 0.67, 1]) { const q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]; q.forEach((p, i) => { const n = q[(i + 1) % 4]; l.push(stab(e(p[0], k, p[1]), e(n[0], k, n[1]), k ? r : 0.0036, D, k ? 4 : 8)); }); }
    for (let i = 0; i <= 9; i++) { const x = i / 9 - 0.5; for (const w of [-0.5, 0.5]) l.push(stab(e(x, 0, w), e(x, 1, w), r, D, 4)); l.push(stab(e(x, 1, -0.5), e(x, 1, 0.5), r, D, 4)); }
    for (let i = 0; i <= 12; i++) { const w = i / 12 - 0.5; for (const x of [-0.5, 0.5]) l.push(stab(e(x, 0, w), e(x, 1, w), r, D, 4)); l.push(stab(e(-0.5, 1, w), e(0.5, 1, w), r, D, 4)); }
    for (const s of [-1, 1]) l.push(stab([s * 0.03, y, z + t / 2], [s * 0.008, -0.004, -0.06], 0.0036, D, 8));
    return l;
  });
  const griff = einmal('korbgriff', () => [stueck(new THREE.CapsuleGeometry(0.0125, 0.115, 6, 14), 0x1d1e20, [0, 0, 0], [PI / 2, 0, 0]), rolle(0.0145, 0.012, ROT, [0, 0, -0.06], [PI / 2, 0, 0])]);
  return gruppe(new THREE.Mesh(draht, bunt(0.25, 0.9)), new THREE.Mesh(griff, bunt(0.6)));
}
/** Packung: Ursprung unten in der Mitte. Zwei gewölbte Seiten, hinten hoch und rund, vorn niedrig ausgeschnitten */
const breite = (y) => 0.036 + 0.018 * y / 0.13;
function bauPackung() {
  const seite = (s, hoch) => (u, v) => { const x = u * 2 - 1, y = v * hoch(x), w = breite(y); return [x * w, y, s * (0.012 + 0.012 * y / 0.13) * (1 - x * x)]; };
  const karton = einmal('packung', () => [
    flaeche(18, 6, seite(-1, (x) => 0.088 + 0.018 * x * x), (u) => (Math.floor(u * 9) % 2 && Math.abs(u - 0.5) > 0.24 ? CREME : ROT)),
    flaeche(18, 6, seite(1, (x) => 0.132 - 0.036 * x * x), (u) => (Math.floor(u * 9) % 2 && Math.abs(u - 0.5) > 0.24 ? CREME : ROT)),
    zeichen(0.036, GELB, [0, 0.05, -0.0175], 0.003), zeichen(0.036, GELB, [0, 0.055, 0.0175], 0.003),
  ].map(ohneUv));
  return gruppe(new THREE.Mesh(karton, papier()));
}
/** Salzstreuer: Ursprung in der Mitte, Löcher oben */
const bauStreuer = () => gruppe(new THREE.Mesh(einmal('salzstreuer', () => {
  const l = [rolle(0.021, 0.075, CREME, [0, -0.01, 0], undefined, 24), rolle(0.0215, 0.012, ROT, [0, -0.012, 0], undefined, 24), rolle(0.0225, 0.022, 0xc9ced2, [0, 0.036, 0], undefined, 24), stueck(new THREE.SphereGeometry(0.0225, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), 0xd6dadd, [0, 0.047, 0])];
  for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, r = i < 6 ? 0.011 : 0; l.push(rolle(0.0018, 0.003, 0x151515, [cos(a) * r, i < 6 ? 0.0577 : 0.059, sin(a) * r], undefined, 8)); }
  return l;
}), bunt(0.35, 0.2)));
/** Mütze: gefaltetes Papierschiffchen mit rotem Umschlag. Ursprung in der Mitte des unteren Rands, 1 = Kopf ohne Hut */
function bauMuetze() {
  const L = 0.137, B = 0.104, rund = (u, y, plus = 0) => { const a = u * PI * 2, k = 1 - 0.8 * klemm(y / 0.105) ** 1.5, s = sin(a), c = cos(a); return [Math.sign(s) * Math.abs(s) ** 0.9 * (B + plus) * k, y + 0.022 * c * c * klemm(y / 0.05), -c * (L + plus) * (1 - 0.1 * y / 0.105)]; };
  const stoffbahn = einmal('muetze', () => [
    flaeche(56, 8, (u, v) => rund(u, v * 0.105), () => CREME), flaeche(56, 1, (u, v) => { const [x, y, z] = rund(u, 0.105); return [x * (1 - v), y - 0.014 * v, z]; }, () => 0xe4ddcc),
    flaeche(56, 4, (u, v) => rund(u, v * 0.05, 0.0035 + 0.003 * v), (u, v) => (v > 0.75 ? GELB : ROT)), flaeche(56, 1, (u, v) => rund(u, 0.05, 0.0065 * (1 - v)), () => GELB),
  ]);
  const W = einmal('muetzenzeichen', () => [zeichen(0.034, GELB, [0, 0.023, 0], 0.004).rotateX(-0.12).translate(0, 0, -L - 0.004), ...[-1, 1].map((s) => zeichen(0.03, GELB, [0, 0, 0], 0.004).rotateY(PI / 2).translate(s * (B - 0.0042), 0.022, 0))]);
  return gruppe(new THREE.Mesh(stoffbahn, papier()), new THREE.Mesh(W, bunt(0.5)));
}
/** Viele gleiche Kleinteile in einem Netz, Lage setzt die Bewegung in jedem Bild */
function schwarm(geo, mat, n, farben) {
  const m = new THREE.InstancedMesh(geo, mat, n), c = new THREE.Color(); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (farben) for (let i = 0; i < n; i++) m.setColorAt(i, c.set(farben[i % farben.length])); return gruppe(m);
}
const kugel = (r) => new THREE.SphereGeometry(r, 8, 6);
const bauPommes = () => schwarm(new THREE.BoxGeometry(0.0105, 0.078, 0.0105), stoff(0xffffff, 0.6), POMMES, [0xf0bd4c, 0xe6ac3a, 0xf5cb68, 0xdb9c30]);
const bauSalz = () => schwarm(new THREE.BoxGeometry(0.0034, 0.0034, 0.0034), stoff(0xffffff, 0.4, 0, { emissive: 0xffffff, emissiveIntensity: 0.35 }), KOERNER);
const bauBlasen = () => schwarm(kugel(0.009), stoff(0xffd27a, 0.15, 0, { emissive: 0xa86410, emissiveIntensity: 0.35 }), BLASEN);
const bauTropfen = () => schwarm(kugel(0.0038), stoff(0xe8a320, 0.1, 0, { emissive: 0x8a5200, emissiveIntensity: 0.5 }), 12);
const bauFunken = () => schwarm(new THREE.OctahedronGeometry(0.0085).scale(0.6, 1.5, 0.6), stoff(0xffd34a, 0.3, 0.2, { emissive: 0xffb010, emissiveIntensity: 2.2 }), FUNKEN);
const bauDampf = () => gruppe(...Array.from({ length: WOLKEN }, (_, i) => new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchBild(), color: 0xe6e8ea, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.9 }))));

// ---------- Mütze anpassen ----------
/** Platz für die Mütze auf diesem Kopf: [Höhe, Breite, Länge, Mitte z]. Über Helmen und Hüten sitzt sie obenauf. */
function kopfmass(p) {
  let netz = null; wurzel(p).traverse((o) => { if (!netz && o.isSkinnedMesh && o.skeleton.bones.includes(p.head)) netz = o; });
  let y = 0.235, b = 1, l = 1, z = 0.01; if (!netz) return [y, b, l, z];
  const { position: P, skinIndex: I, skinWeight: G } = netz.geometry.attributes, nr = netz.skeleton.bones.indexOf(p.head), M = netz.skeleton.boneInverses[nr].clone().multiply(netz.bindMatrix), v = new THREE.Vector3(), Q = [];
  for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === nr) w += G.getComponent(i, k); if (w > 0.5) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y > 0.2) Q.push(v.toArray()); } }
  if (!Q.length) return [y, b, l, z];
  const mass = (ab_) => { let x = 0, vorn = 0, hinten = 0; for (const q of Q) if (q[1] > ab_) { x = Math.max(x, Math.abs(q[0])); vorn = Math.min(vorn, q[2]); hinten = Math.max(hinten, q[2]); } return [x, vorn, hinten]; };
  const oben = Q.reduce((m, q) => (Math.abs(q[0]) < 0.03 && Math.abs(q[2]) < 0.07 ? Math.max(m, q[1]) : m), 0); // nur die Mitte zählt, Ohren und Hörner ragen heraus
  let [x, vorn, hinten] = mass(y);
  if (oben > 0.345 || x > 0.135 || hinten - vorn > 0.33) { y = Math.max(y, oben - 0.045); [x, vorn, hinten] = mass(y); }
  return [y, klemm((x + 0.006) / 0.1, 1, 1.45), klemm(((hinten - vorn) / 2 + 0.006) / 0.128, 1, 1.45), klemm((vorn + hinten) / 2, -0.06, 0.06)];
}

// ---------- Bewegung ----------
const DAUER = 12.4, V = new THREE.Vector3(), M = new THREE.Matrix4(), K = new THREE.Matrix4(), KQ = new THREE.Quaternion(), CQ = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), EINS = new THREE.Vector3(1, 1, 1), S = new THREE.Vector3(), A = new THREE.Vector3(), Z = new THREE.Vector3();
const SCHWUENGE = [3.0, 3.5, 4.0], WURF = 0.46;                 // Schwenken: Beginn der drei Würfe und Flugzeit
const KIPPT = [5.05, 6.05], FAELLT = [5.62, 6.4], FLUG = 0.34;  // Korb kippt, Pommes rutschen, Flugzeit
const TAUCHT = [0.21, 0.988, -0.335], OBEN = [0.17, 1.27, -0.3], GIESST = [0.15, 1.36, -0.21];
const STAPEL = [-0.36, RAND + 0.012, -0.42], FUELLT = [-0.035, 1.03, -0.455], PRAESENTIERT = [-0.06, 1.3, -0.47], STREUER = [0.41, RAND + 0.05, -0.395];
/** Eine Pommes: Platz im Korb, Platz in der Packung und Eigenheiten */
const FRITTEN = Array.from({ length: POMMES }, (_, i) => {
  const a = zufall(i), b = zufall(i + 50), c = zufall(i + 100), d = zufall(i + 150), x = (i % 9) / 8 * 2 - 1, r = Math.floor(i / 9) / 5 * 2 - 1;
  return {
    korb: [(a - 0.5) * 0.115, KORB.y - KORB.h + 0.012 + 0.05 * c, KORB.z + (b - 0.5) * 0.15], korbQ: new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 + (c - 0.5) * 0.5, 0, d * PI * 2)),
    tuete: [x * 0.036, 0.078 + 0.03 * d - 0.016 * x * x, r * 0.011 * (1 - 0.6 * x * x) + 0.002], tueteQ: new THREE.Quaternion().setFromEuler(new THREE.Euler(r * 0.14 + (a - 0.5) * 0.12, b * PI, -x * 0.24 + (c - 0.5) * 0.14)),
    los: misch(FAELLT[0], FAELLT[1], klemm((a + 0.35 * c) / 1.35)), hoch: 0.55 + 0.45 * d, dreh: (d > 0.5 ? 1 : -1) * PI * 2,
  };
});
/** Frittenschicht: frittieren, abtropfen und schwenken, einfüllen, salzen, servieren. */
function frittenschicht(p, t) {
  const u = takt(t, DAUER), an = ab(t, 0.1, 0.6), auf = ab(u, 2.1, 2.7) * (1 - ab(u, 6.95, 7.45)), giess = ab(u, 4.6, 5.1) * (1 - ab(u, 6.5, 6.95)), kipp = ab(u, ...KIPPT) * (1 - ab(u, 6.6, 7.1));
  const inHand = 1 - fenster(u, 7.5, 11.85, 0.35), salz = fenster(u, 7.95, 9.75, 0.4), greift = fenster(u, 7.55, 10.15, 0.3), streut = fenster(u, 8.4, 9.65, 0.2), stolz = fenster(u, 10.35, 11.5, 0.35), koch = 1 - ab(u, 1.9, 2.5) + ab(u, 7.3, 7.7);
  let wurf = 0, ruck = 0; for (const a of SCHWUENGE) { wurf += fenster(u, a - 0.16, a - 0.1, 0.1); ruck += u > a && u < a + WURF ? sin(PI * (u - a) / WURF) : 0; }
  const nimmt = fenster(u, 4.2, 11.7, 0.35), tuete = ab(u, 4.5, 5.05) * (1 - ab(u, 11.45, 11.95)), rh = sin(t * 21), schuettel = streut * rh;

  stand(p, t, { b: 0.17, tief: 0.02 + 0.02 * wurf + 0.012 * streut * rh * rh, vorR: 0.03, vorL: -0.05, gewicht: 0.015 });
  p.torso.rotation.x += (-0.27 + 0.14 * auf * (1 - giess) + 0.1 * giess + 0.05 * salz + 0.24 * stolz) * an; p.torso.rotation.y = (0.1 * (1 - tuete) - 0.1 * giess + 0.22 * fenster(u, 4.2, 4.5, 0.3) - 0.2 * (greift - salz) + 0.12 * salz) * an; p.torso.rotation.z += 0.06 * salz - 0.05 * stolz;
  p.hips.updateMatrix(); p.torso.updateMatrix(); M.multiplyMatrices(p.hips.matrix, p.torso.matrix).invert(); const lokal = (q) => V.set(...q).applyMatrix4(M).toArray();

  // Lage von Korb, Packung und Streuer im Raum der Wurzel
  let G = weg(TAUCHT, OBEN, auf); G = weg(G, GIESST, giess); G[1] += 0.055 * wurf - 0.045 * ruck + 0.006 * sin(t * 9) * (1 - auf) * inHand + 0.05 * sin(PI * auf); G[2] += 0.045 * wurf - 0.05 * ruck;
  K.compose(A.set(...G), KQ.setFromEuler(E.set(0.2 * auf * (1 - giess) + 0.3 * wurf - 0.16 * ruck, -0.12 * giess, 2.0 * kipp + 0.07 * sin(t * 23) * fenster(u, 5.7, 6.3, 0.15), 'YXZ')), EINS);
  let C = weg(STAPEL, FUELLT, tuete); C = weg(C, PRAESENTIERT, stolz); C[1] += 0.05 * salz + 0.07 * sin(PI * tuete) + 0.012 * stolz * sin(t * 6); C[0] += 0.004 * schuettel;
  CQ.setFromEuler(E.set(0.12 * stolz, 0.1 * salz + 0.2 * stolz * sin(t * 2.4), 0.05 * sin(t * 2) * tuete - 0.1 * giess));
  const D = weg(STREUER, [0.075, 1.5 + 0.022 * schuettel, -0.44], salz);

  // Hände: rechts Korb, dann Streuer, dann große Geste. Links Hüfte, dann Packung.
  const amGriff = [G[0] + 0.012, G[1] + 0.035 * (1 - giess), G[2] + 0.035], amStreuer = [D[0] + 0.028, D[1] + misch(0.045, 0.02, salz), D[2] + 0.03];
  const R = weg(weg(lokal(amGriff), lokal(amStreuer), greift), [0.44, 0.47 + 0.02 * sin(t * 6), -0.2], stolz), L = weg(HUEFTE_L, lokal([C[0] - 0.06, C[1] + 0.035, C[2] + 0.045]), nimmt);
  arm(p, 1, weg(HAENGT_R, R, an), [1, -0.35 + 0.5 * salz, 0.35]); arm(p, -1, weg(HAENGT_L, L, an), weg(RAUS_L, [-1, -0.5, 0.3], nimmt));
  p.palmR.rotation.z = 0.5 * kipp * an; p.palmR.rotation.x = 0.9 * salz - 0.7 * stolz + 0.2 * schuettel; p.palmL.rotation.z = -0.25 * nimmt;
  kopf(p, (-0.36 + 0.2 * auf * (1 - giess) + 0.2 * ruck + 0.14 * salz + 0.42 * stolz + 0.05 * stolz * sin(t * 6)) * an, (-0.2 * (1 - nimmt) + 0.22 * fenster(u, 4.2, 4.5, 0.3) - 0.3 * (greift - salz) + 0.1 * salz) * an, (0.12 * salz - 0.1 * stolz) * an);

  const W = wurzel(p), F = requisite(p, W, 'fritteuse', bauFritteuse); zeige(F, zack(t, 0, 0.4)); const da = ab(t, 0.25, 0.5);
  const korb = requisite(p, W, 'frittierkorb', bauKorb); korb.position.set(...G); korb.quaternion.copy(KQ); zeige(korb, da);
  const packung = requisite(p, W, 'pommespackung', bauPackung), voll = 1 - ab(u, 11.95, 12.2), neu = ab(u, 0.3, 0.6) * voll; packung.position.set(...C); packung.quaternion.copy(CQ); zeige(packung, neu);
  const streuer = requisite(p, W, 'salzstreuer', bauStreuer); streuer.position.set(...D); streuer.rotation.set(-0.25 * salz, 0, 2.55 * salz + 0.12 * schuettel); zeige(streuer, da);

  const H = requisite(p, p.head, 'imbissmuetze', bauMuetze), [my, mb, ml, mz] = (H.userData.mass ||= kopfmass(p)), sitzt = zack(t, 0.15, 0.55); H.position.set(0, my + 0.3 * (1 - sitzt), mz); H.rotation.set(0.07, 0, -0.09 * sitzt); H.scale.set(mb, (mb + ml) / 2, ml).multiplyScalar(Math.max(0.01, ab(t, 0.1, 0.3)));

  // Pommes: liegen im Korb, fliegen beim Schwenken, rutschen in die Packung und bleiben dort
  const N = requisite(p, W, 'fritten', bauPommes).children[0], frisch = ab(u, 0.5, 1.1);
  FRITTEN.forEach((f, i) => {
    const s = klemm((u - f.los) / FLUG), imKorb = u < f.los; let k = da * (u < 1.2 ? frisch : voll);
    const rutsch = ab(u, f.los - 0.4, f.los); A.set(misch(f.korb[0], -0.075, rutsch), misch(f.korb[1], KORB.y + 0.005, rutsch * rutsch), f.korb[2]).applyMatrix4(K); // rutscht über die Seitenwand zum Rand
    Q1.copy(KQ).multiply(f.korbQ);
    if (imKorb) for (const a of SCHWUENGE) { const w = (u - a) / WURF; if (w > 0 && w < 1) { A.y += 4 * w * (1 - w) * 0.2 * f.hoch; Q1.premultiply(Q2.setFromAxisAngle(S.set(1, 0, 0), f.dreh * w)); } }
    if (!imKorb) { Z.set(...f.tuete).applyQuaternion(CQ); Z.x += C[0]; Z.y += C[1]; Z.z += C[2]; A.lerp(Z, s); A.y += 0.12 * 4 * s * (1 - s) * (1 - 0.5 * s); Q1.slerp(Q2.copy(CQ).multiply(f.tueteQ), ab(s, 0.1, 1)); }
    N.setMatrixAt(i, M.compose(A, Q1, S.setScalar(Math.max(0.001, k))));
  }); N.instanceMatrix.needsUpdate = true;

  const setze = (netz, i, x, y, z, k, w = 0) => netz.setMatrixAt(i, M.compose(A.set(x, y, z), Q1.setFromEuler(E.set(w, w * 1.7, w * 0.6, 'XYZ')), S.setScalar(Math.max(0.001, k))));
  // Öl brodelt, solange der Korb darin hängt
  const B = requisite(p, W, 'oelblasen', bauBlasen), bl = B.children[0]; for (let i = 0; i < BLASEN; i++) { const r = t * (1.6 + zufall(i)) + zufall(i + 9), a = takt(r, 1), n = Math.floor(r); setze(bl, i, BECKEN[0] + (zufall(i + n * 7) - 0.5) * 0.22, OEL - 0.003 + 0.006 * a, BECKEN[1] + (zufall(i + n * 3 + 80) - 0.5) * 0.33, da * (0.35 + 0.95 * koch) * sin(PI * a) * (0.5 + zufall(i + 30))); } bl.instanceMatrix.needsUpdate = true;
  // Öl tropft vom Korb
  const T = requisite(p, W, 'oeltropfen', bauTropfen), tropft = fenster(u, 2.3, 4.3, 0.3); T.visible = tropft > 0.02; if (T.visible) { const n = T.children[0]; for (let i = 0; i < 12; i++) { const a = takt(t * 2.2 + zufall(i), 1); V.set((zufall(i + 5) - 0.5) * 0.14, KORB.y - KORB.h, KORB.z + (zufall(i + 7) - 0.5) * 0.2).applyMatrix4(K); setze(n, i, V.x, misch(V.y, OEL, a * a), V.z, tropft * (1 - 0.3 * a)); } n.instanceMatrix.needsUpdate = true; }
  // Salz rieselt aus großer Höhe
  const X = requisite(p, W, 'salzkoerner', bauSalz); X.visible = streut > 0.02; if (X.visible) { const n = X.children[0]; for (let i = 0; i < KOERNER; i++) { const a = takt(t * 2.1 + i / KOERNER, 1), q = i * 2.4, r = 0.012 + 0.03 * zufall(i); setze(n, i, misch(D[0] - 0.034, C[0], a ** 0.8) + r * a * cos(q), misch(D[1] - 0.05, C[1] + 0.11, a * a * 0.7 + a * 0.3), misch(D[2] - 0.012, C[2], a) + r * a * sin(q), streut, a * 7 + i); } n.instanceMatrix.needsUpdate = true; }
  // Zum Servieren glitzert es golden
  const Y = requisite(p, W, 'goldfunken', bauFunken); Y.visible = stolz > 0.02; if (Y.visible) { const n = Y.children[0]; for (let i = 0; i < FUNKEN; i++) { const a = takt(t * 0.9 + zufall(i), 1), q = i * 2.4 + t * 0.7, r = 0.07 + 0.2 * a; setze(n, i, C[0] + r * cos(q), C[1] + 0.1 + 0.2 * (zufall(i + 3) - 0.35) + 0.16 * a, C[2] + r * 0.6 * sin(q), stolz * sin(PI * a) * (0.6 + 0.7 * zufall(i + 60)), 0.3 * sin(t * 5 + i)); } n.instanceMatrix.needsUpdate = true; }
  // Dampf über dem Öl, beim Herausziehen kräftiger
  const O = requisite(p, W, 'frittendampf', bauDampf), dicht = 0.13 + 0.13 * fenster(u, 2.1, 3.2, 0.4); O.children.forEach((s, i) => {
    const a = takt(t / 2.4 + i / WOLKEN, 1); s.position.set(BECKEN[0] + 0.2 * (zufall(i) - 0.5) + 0.06 * sin(a * 5 + i) * a, RAND + 0.02 + 0.6 * a, BECKEN[1] - 0.06 * a); s.scale.setScalar(0.09 + 0.26 * a); s.material.opacity = dicht * ab(a, 0, 0.15) * (1 - a) * ab(t, 0.4, 1.2); s.visible = s.material.opacity > 0.004;
  });
}

export const EMOTES = [
  { id: 'frittenschicht', name: 'Frittenschicht', rarity: 'legendary', desc: 'Mütze auf, Korb raus, schwenken, einpacken. Und Salz kommt immer von ganz oben.', pose: frittenschicht, foto: 3.25 },
];
