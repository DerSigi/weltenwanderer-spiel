// Emote „Seerosen-Cabrio“: Ausfahrt in einem Auto aus Seerosenblatt, Blüte und Schilf, mit Winken, Hupe und Panne. Requisiten wie in emotes-promi.js.
import * as THREE from 'three';
import { kopf } from './emotes.js';
import { stelleBein } from './animation.js';
import { arm, stand, weg, ab, misch, HAENGT_R, HAENGT_L } from './siegesposen.js';
import { requisite, wurzel, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TROPFEN = 26, LENK = [0, 0.2, -0.43];

/** Rundes Blatt mit Kerbe hinten, flach auf der Seite liegend. */
function blatt(r, dick) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, -PI / 2 + 0.24, PI * 1.5 - 0.24, false); s.lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: dick, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 40 }).rotateX(-PI / 2);
}
function bauAuto() {
  const gruen = stoff(0x2f8f5a, 0.45), hell = stoff(0x8fce7a, 0.6), rosa = stoff(0xf48fb8, 0.5), creme = stoff(0xfff0d8, 0.6), gelb = stoff(0xffc83a, 0.5), braun = stoff(0x7a5230, 0.85);
  const g = gruppe(teil(blatt(0.66, 0.04), gruen, 0, 0.17, -0.12));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.35, r = teil(new THREE.CylinderGeometry(0.007, 0.012, 0.56, 6), hell, 0.31 * sin(a), 0.226, -0.12 + 0.31 * cos(a), PI / 2, 0, 0); r.rotation.set(PI / 2, 0, -a); g.add(r); }
  // Hochgebogener Blattrand als Karosserie, vorn offen für die Blüte
  g.add(teil(new THREE.CylinderGeometry(0.72, 0.65, 0.17, 40, 1, true, PI + 0.55, PI * 2 - 1.1), stoff(0x2f8f5a, 0.45, 0, { side: THREE.DoubleSide }), 0, 0.28, -0.12));
  // Motorhaube: Seerosenblüte
  const bl = new THREE.Group(); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = (i + k * 0.5) / 9 * PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), k ? creme : rosa); b.scale.set(0.42, 0.14, 1); b.position.set(sin(a) * (0.15 - k * 0.05), 0.03 + k * 0.05, cos(a) * (0.15 - k * 0.05)); b.rotation.set(-0.5 - k * 0.4, a, 0, 'YXZ'); bl.add(b); }
  bl.add(teil(new THREE.SphereGeometry(0.055, 14, 10), gelb, 0, 0.07, 0)); bl.position.set(0, 0.25, -0.78); g.add(bl);
  // Lehne aus zwei Rohrkolben, Glühwürmchen als Scheinwerfer
  for (const s of [-1, 1]) { g.add(teil(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), hell, s * 0.17, 0.5, 0.36, 0.12), teil(new THREE.CapsuleGeometry(0.035, 0.13, 4, 12), braun, s * 0.17, 0.86, 0.4, 0.12)); g.add(teil(new THREE.SphereGeometry(0.05, 14, 10), stoff(0xffe88a, 0.4, 0, { emissive: 0xffc030, emissiveIntensity: 1.6 }), s * 0.3, 0.3, -0.72)); }
  g.add(teil(new THREE.BoxGeometry(0.42, 0.1, 0.36), stoff(0xc9683a, 0.8), 0, 0.27, 0.12));
  // Räder: Orangenscheiben
  g.userData.raeder = []; for (const s of [-1, 1]) for (const z of [-0.5, 0.3]) {
    const r = gruppe(teil(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 28), stoff(0xf08020, 0.6), 0, 0, 0, 0, 0, PI / 2), teil(new THREE.CylinderGeometry(0.132, 0.132, 0.066, 28), stoff(0xffd9a0, 0.7), 0, 0, 0, 0, 0, PI / 2));
    for (let i = 0; i < 4; i++) r.add(teil(new THREE.BoxGeometry(0.07, 0.012, 0.25), stoff(0xf08020, 0.6), 0, 0, 0, i * PI / 4)); r.position.set(s * 0.62, 0.15, z); g.add(r); g.userData.raeder.push(r);
  }
  g.userData.bluete = bl; return g;
}
const bauLenkrad = () => gruppe(teil(new THREE.TorusGeometry(0.15, 0.014, 8, 30), stoff(0x7a5230, 0.8)), teil(new THREE.BoxGeometry(0.28, 0.02, 0.016), stoff(0x8fce7a, 0.6)), teil(new THREE.SphereGeometry(0.035, 12, 8), stoff(0xf48fb8, 0.5)), teil(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 8), stoff(0x8fce7a, 0.6), 0, 0, -0.13, PI / 2));
const bauWasser = () => gruppe(...Array.from({ length: TROPFEN }, () => teil(new THREE.SphereGeometry(0.022, 8, 6), stoff(0x7fd0f0, 0.1, 0, { transparent: true, opacity: 0.85 }))));

/** Fahrt (Kurven, Winken, Hupe), dann spuckt die Blüte Wasser, das Auto sackt ab, ein Klaps aufs Lenkrad und es läuft wieder. */
function seerosenCabrio(p, t) {
  const u = takt(t, 9), da = ab(t, 0, 0.45), sitz = ab(t, 0.15, 0.8), kurve = (fenster(u, 0.9, 1.7, 0.4) - fenster(u, 2.2, 3.0, 0.4)), wink = fenster(u, 3.4, 4.7, 0.35), panne = fenster(u, 5.3, 7.5, 0.3), seufz = fenster(u, 5.9, 6.7, 0.35), klaps = fenster(u, 7.15, 7.3, 0.14), fahrt = 1 - panne;
  const holper = 0.012 * sin(t * 13) * fahrt + 0.02 * Math.abs(sin(t * 3.1)) * fahrt - 0.05 * panne + 0.02 * sin(t * 46) * fenster(u, 5.0, 5.4, 0.15), roll = 0.07 * kurve;
  stand(p, t, { b: 0.15, gewicht: 0 });
  p.hips.position.set(0.03 * kurve * sitz, misch(0.93, 0.44 + holper, sitz), misch(0, 0.12, sitz)); p.hips.rotation.set(0, 0, -roll * sitz);
  p.torso.rotation.set((0.1 - 0.22 * seufz - 0.05 * wink) * sitz, 0.12 * wink * sitz, -1.6 * roll * sitz);
  for (const L of [true, false]) { const s = L ? -1 : 1; stelleBein(p, L, misch(s * 0.13, s * 0.17, sitz), misch(0.08, 0.3 + holper, sitz), misch(0, -0.42, sitz), (L ? 0.3 : 0.3 - 0.25 * fahrt) * sitz, -s * 0.15 * sitz); }
  // Hände am Lenkrad, die linke winkt den Fußgängern, die rechte gibt dem Lenkrad nach der Panne einen Klaps
  const w = 0.9 * kurve, gr = (s) => [LENK[0] + s * 0.15 * cos(w), LENK[1] + s * 0.15 * sin(w), LENK[2] + 0.02];
  arm(p, 1, weg(HAENGT_R, weg(gr(1), [0.06, 0.36, -0.4], klaps), sitz), [1, -0.7, 0.2]);
  arm(p, -1, weg(HAENGT_L, weg(gr(-1), [-0.42 + 0.07 * sin(t * 9), 0.68, -0.12], wink), sitz), [-1, -0.7, 0.2]);
  kopf(p, 0.12 * wink - 0.38 * seufz + 0.05 * sin(t * 6.2) * fahrt, 0.45 * wink - 0.25 * kurve, 0.1 * sin(t * 3.1) * fahrt);
  const A = requisite(p, wurzel(p), 'seerosenauto', bauAuto); A.position.set(0, holper * sitz, 0); A.rotation.set(0.05 * panne, 0, -roll); A.scale.setScalar(Math.max(0.01, da));
  for (const r of A.userData.raeder) { r.rotation.x = -t * 9 + 4 * panne; r.position.y = 0.15 - holper * sitz + r.position.x * sin(roll) + r.position.z * sin(0.05 * panne); } // Räder bleiben auf dem Boden
  A.userData.bluete.rotation.x = 0.35 * panne * (1 + 0.15 * sin(t * 24)); A.userData.bluete.scale.setScalar(1 + 0.16 * fenster(u, 4.9, 5.3, 0.2));
  const R = requisite(p, p.torso, 'schilflenkrad', bauLenkrad); R.position.set(...LENK); R.rotation.set(-0.35, 0, w); R.scale.setScalar(Math.max(0.01, sitz));
  const W = requisite(p, wurzel(p), 'fontaene', bauWasser), an = fenster(u, 5.4, 6.9, 0.25); W.visible = an > 0.02;
  W.children.forEach((o, i) => { const a = takt(t * 1.25 + i / TROPFEN, 1), q = i * 2.4; o.position.set(0.3 * a * sin(q), 0.32 + 2.5 * a * (1 - a) * an, -0.8 + 0.3 * a * cos(q)); o.scale.setScalar(Math.max(0.01, an * (1.1 - 0.6 * a))); });
}

export const EMOTES = [
  { id: 'seerosen-cabrio', tief: true, name: 'Seerosen-Cabrio', rarity: 'epic', desc: 'Sonntagsausflug auf vier Orangenscheiben. Pannenhilfe: ein Klaps.', pose: seerosenCabrio },
];
