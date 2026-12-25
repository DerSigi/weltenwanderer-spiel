// Emote „Pinkeln“: Vor der Figur wächst ein Stück Fliesenwand mit Pissoir aus dem Boden, ein gelber Strahl trifft hinein.
// Die Figur bleibt vollständig bekleidet, die Hände liegen vor der Hüfte. Aufbau und Requisiten wie in emotes-promi.js, Maße in Metern, vorn = -Z.
import * as THREE from 'three';
import { kopf } from './emotes.js';
import { arm, stand, weg, ab, zack, misch, HAENGT_R, HAENGT_L, HUEFTE_L, RAUS_L } from './siegesposen.js';
import { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';
import { stueck, einmal, bunt } from './emotes-grill.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const WAND = -0.8, MITTE_Y = 0.86; // Vorderseite der Wand, Mitte des Beckens
const ZIEL = [0, 0.8, WAND + 0.05]; // hier trifft der Strahl, genau auf die Fliege

// ---------- Modelle ----------
/** Becken aus Ringen: hinten an der Wand beginnend, außen nach vorn, über den Rand und innen zurück zur Rückwand */
function beckenGeo() {
  const N = 56, W = 0.2, H = 0.34, V = [], I = [];
  // [Größe, Tiefe (Anteil), Tiefe (fest), Anhebung der Lippe]
  const RINGE = [[0.86, 0, 0, 0], [0.95, 0.3, 0, 0], [1, 0.62, 0, 0.35], [1.01, 0.9, 0, 0.8], [1, 0.97, 0, 0.95], [0.975, 1, 0, 1], [0.93, 1, 0, 1], [0.895, 0.97, 0, 0.97], [0.875, 0.88, 0, 0.88], [0.85, 0.6, 0.008, 0.5], [0.78, 0.3, 0.014, 0.2], [0.62, 0.1, 0.02, 0.05], [0.35, 0, 0.026, 0], [0.001, 0, 0.026, 0]];
  for (const [g, anteil, fest, lippe] of RINGE) for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2, c = cos(a), s = sin(a), unten = (1 - s) / 2, e = 0.8;
    V.push(Math.sign(c) * Math.abs(c) ** e * W * g, MITTE_Y + Math.sign(s) * Math.abs(s) ** e * H * g + 0.11 * unten ** 3 * lippe, (0.11 + 0.23 * unten ** 1.6) * anteil + fest);
  }
  for (let r = 0; r < RINGE.length - 1; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = r * N + i, b = r * N + j, c = a + N, d = b + N; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
  g.computeVertexNormals(); return g;
}
const BECKEN = {};
function bauPissoir() {
  const wand = einmal('fliesenwand', () => {
    const l = [stueck(new THREE.BoxGeometry(0.76, 1.36, 0.05), 0x8f9698, [0, 0.68, WAND - 0.032])], K = 0.15;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) for (const s of [-1, 1]) l.push(stueck(new THREE.BoxGeometry(K - 0.006, K - 0.006, 0.01), j === 7 ? 0x2f6f8a : [0xd9dedd, 0xe3e6e4, 0xd2d9d9][(i * 7 + j * 3) % 3], [(i - 2) * K, 0.08 + j * K, WAND - 0.032 + s * 0.027]));
    return l;
  });
  const metall = einmal('pissoirrohr', () => [
    stueck(new THREE.BoxGeometry(0.8, 0.02, 0.09), 0xb9bec2, [0, 1.37, WAND - 0.032]),
    stueck(new THREE.CylinderGeometry(0.013, 0.013, 0.12, 16), 0xd0d4d8, [0, 1.235, WAND + 0.045]), stueck(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 20), 0xd0d4d8, [0, 1.195, WAND + 0.045]),
    stueck(new THREE.CylinderGeometry(0.032, 0.036, 0.045, 24), 0xd0d4d8, [0, 1.29, WAND + 0.022], [PI / 2, 0, 0]), stueck(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 20), 0xeef0f2, [0, 1.29, WAND + 0.052], [PI / 2, 0, 0]),
    stueck(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 16), 0xd0d4d8, [0, 0.47, WAND + 0.07]), stueck(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 16), 0xd0d4d8, [0, 0.375, WAND + 0.035], [PI / 2, 0, 0]),
  ]);
  const fliege = einmal('pissoirfliege', () => [ // aufgemaltes Ziel
    stueck(new THREE.SphereGeometry(0.008, 10, 8).scale(0.8, 1.3, 0.4), 0x16181a, [0, ZIEL[1], WAND + 0.029]),
    ...[-1, 1].map((s) => stueck(new THREE.SphereGeometry(0.007, 8, 6).scale(0.6, 1.4, 0.2), 0x6b7378, [s * 0.007, ZIEL[1] - 0.004, WAND + 0.031], [0, 0, s * 0.5])),
  ]);
  const becken = new THREE.Mesh(BECKEN.geo ||= beckenGeo(), stoff(0xf4f5f2, 0.12, 0, { side: THREE.DoubleSide })); becken.position.z = WAND;
  return gruppe(new THREE.Mesh(wand, bunt(0.25)), new THREE.Mesh(metall, bunt(0.18, 0.9)), new THREE.Mesh(fliege, bunt(0.6)), becken);
}

const LAENGS = 28, RUND = 7, TROPFEN = 12;
const gelb = () => stoff(0xffe000, 0.4, 0, { emissive: 0xe8bc00, emissiveIntensity: 0.55 });
/** Schlauch, dessen Punkte strahlForm() in jedem Bild neu setzt */
function bauStrahl() {
  const g = new THREE.BufferGeometry(), I = [], n = (LAENGS + 1) * RUND;
  for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i < LAENGS; i++) for (let k = 0; k < RUND; k++) { const a = i * RUND + k, b = i * RUND + (k + 1) % RUND; I.push(a, b, a + RUND, b, b + RUND, a + RUND); }
  g.setIndex(I); const m = new THREE.Mesh(g, gelb()); m.frustumCulled = false; return gruppe(m);
}
const bauSpritzer = () => { const k = new THREE.SphereGeometry(0.0055, 8, 6); return gruppe(...Array.from({ length: TROPFEN }, () => teil(k, gelb()))); };

/** Punkt auf dem Bogen: s = 0 an der Figur, 1 im Becken */
const BOGEN = 0.13, bahn = (von, nach, s) => [misch(von[0], nach[0], s * s), misch(von[1], nach[1], s) + BOGEN * 4 * s * (1 - s) * 0.5, misch(von[2], nach[2], s)];
/** Strahl zwischen den Anteilen a und b des Bogens */
function strahlForm(netz, von, nach, a, b, t) {
  const P = netz.geometry.attributes.position, N = netz.geometry.attributes.normal;
  for (let i = 0; i <= LAENGS; i++) {
    const s = misch(a, b, i / LAENGS), q = bahn(von, nach, s), v = bahn(von, nach, s + 0.01), dy = v[1] - q[1], dz = v[2] - q[2], l = Math.hypot(dy, dz);
    const spitz = Math.min(1, (i + 0.3) / 2, (LAENGS - i + 0.3) / 2), r = 0.0085 * spitz * (1 + 0.16 * sin(s * 34 - t * 38) + 0.1 * sin(s * 61 - t * 57)), x = q[0] + 0.0035 * s * sin(s * 21 - t * 31);
    for (let k = 0; k < RUND; k++) { const w = k / RUND * PI * 2, c = cos(w), h = sin(w), n = i * RUND + k, ny = h * -dz / l, nz = h * dy / l; N.setXYZ(n, c, ny, nz); P.setXYZ(n, x + c * r, q[1] + ny * r, q[2] + nz * r); }
  }
  P.needsUpdate = N.needsUpdate = true;
}

// ---------- Bewegung ----------
const DAUER = 9.5, V = new THREE.Vector3(), M = new THREE.Matrix4();
/** Schübe [Beginn, Ende]: erst lange, dann zwei kleine Nachzügler */
const SCHUEBE = [[1.3, 6.0], [6.35, 6.6], [6.85, 7.0]], FLUG = 0.24;
/** Hinstellen, laufen lassen, aufatmen, unschuldig umschauen, abschütteln, Hose zurechtrücken. */
function pinkeln(p, t) {
  const u = takt(t, DAUER), vorn = fenster(u, 0.35, 7.6, 0.6), wohl = fenster(u, 1.9, 3.5, 0.6), pfeif = fenster(u, 4.0, 5.6, 0.45), rest = fenster(u, 6.1, 7.4, 0.3), hose = fenster(u, 7.9, 8.6, 0.35), locker = fenster(u, 1.9, 5.7, 0.5);
  const wippen = rest * Math.abs(sin((u - 6.1) * 7)), umschau = pfeif * sin((u - 4.0) * PI / 1.05);
  stand(p, t, { b: 0.19, tief: 0.02 + 0.035 * wippen - 0.015 * hose * sin((u - 7.9) * 9) ** 2, vorR: 0.02, vorL: -0.02, gewicht: 0 });
  p.torso.rotation.x += 0.07 * vorn + 0.05 * wohl - 0.09 * rest; p.torso.rotation.y = 0.05 * umschau;
  kopf(p, -0.42 * vorn * (1 - wohl) * (1 - pfeif) + 0.34 * wohl + 0.12 * pfeif - 0.2 * hose, 0.6 * umschau, 0.05 * wohl * sin(t * 2));

  // Rechte Hand bleibt vorn, die linke stützt sich zwischendurch in die Hüfte
  const zug = 0.035 * hose * sin((u - 7.9) * 9) ** 2; let R = weg(HAENGT_R, [0.035, 0, -0.215], vorn), L = weg(HAENGT_L, [-0.035, -0.005, -0.215], vorn);
  L = weg(L, HUEFTE_L, locker); R = weg(R, [0.17, 0.02 + zug, -0.16], hose); L = weg(L, [-0.17, 0.02 + zug, -0.16], hose);
  arm(p, 1, R, [1, -0.3, 0.4]); arm(p, -1, L, weg([-1, -0.3, 0.4], RAUS_L, locker));

  const B = requisite(p, wurzel(p), 'pissoir', bauPissoir); zeige(B, zack(t, 0, 0.4));

  // Der Strahl beginnt an den Händen und zielt im Becken leicht hin und her
  p.hips.updateMatrix(); p.torso.updateMatrix(); const von = V.set(0, -0.045, -0.25).applyMatrix4(M.multiplyMatrices(p.hips.matrix, p.torso.matrix)).toArray();
  const nach = [ZIEL[0] + 0.05 * sin(t * 1.7) * (1 - 0.6 * wohl), ZIEL[1] + 0.02 * sin(t * 2.3), ZIEL[2]], S = requisite(p, wurzel(p), 'strahl', bauStrahl); let trifft = 0; S.visible = false;
  for (const [a, b] of SCHUEBE) { const kopfende = Math.min(1, (u - a) / FLUG), ende = Math.max(0, (u - b) / FLUG); if (kopfende > 0.02 && ende < 0.98) { S.visible = true; strahlForm(S.children[0], von, nach, ende, kopfende, t); if (kopfende >= 1) trifft = 1; } }
  const T = requisite(p, wurzel(p), 'spritzer', bauSpritzer); T.visible = !!trifft;
  T.children.forEach((o, i) => { const a = takt(t * 3.1 + i / TROPFEN, 1), q = i * 2.4; o.position.set(nach[0] + 0.05 * a * cos(q), nach[1] + 0.045 * a * sin(q) - 0.09 * a * a, nach[2] + 0.06 * a); zeige(o, 1 - 0.7 * a); });
}

export const EMOTES = [
  // seite: In der Lobby dreht sich die Figur so weit zur Seite, sonst verdeckt die Wand sie. foto: Zeitpunkt für das Vorschaubild
  { id: 'pinkeln', name: 'Pinkeln', rarity: 'rare', desc: 'Wenn es drückt, steht das Pissoir schon da. Bitte auf die Fliege zielen.', pose: pinkeln, seite: 1.3, foto: 1.75 },
];
