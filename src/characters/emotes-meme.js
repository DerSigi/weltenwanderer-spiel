// Emotes nach Internet-Memes: Petryk (Hase, der den Kohl nicht will), Russenhocke, Raucherpause. Aufbau und Requisiten wie in emotes-promi.js.
import * as THREE from 'three';
import { kopf } from './emotes.js';
import { stelleBein } from './animation.js';
import { arm, stand, weg, ab, zack, misch, HAENGT_R, HAENGT_L } from './siegesposen.js';
import { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';
import { buildHase, buildKohl } from './hase.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;

/** Petryk: Vor der Figur sitzt ein Hase und schaut weg. Sie lockt ihn mit Kohl, winkt immer größer, er bleibt unbeeindruckt. */
function petryk(p, t) {
  const u = takt(t, 7.6), lock = fenster(u, 0.15, 2.9, 0.45), wink = fenster(u, 3.1, 5.0, 0.35), ent = fenster(u, 5.4, 6.9, 0.4), w1 = sin(t * 8.5) * lock, w2 = sin(t * 9.5) * wink;
  stand(p, t, { b: 0.17, tief: 0.17 * lock + 0.02 * ent - 0.012 * Math.abs(w2), vorR: -0.1 * lock + 0.02, vorL: 0.14 * lock - 0.03, gewicht: 0.012 });
  p.torso.rotation.x += -0.42 * lock + 0.04 * wink - 0.16 * ent; p.torso.rotation.y = 0.12 * lock; p.torso.rotation.z += 0.07 * w2;
  for (const a of [p.armL, p.armR]) a.position.y -= 0.018 * ent;
  const H = weg(weg(weg(HAENGT_R, [0.1 + 0.1 * w1, 0.27 + 0.02 * Math.abs(w1), -0.43], lock), [0.3 + 0.17 * w2, 0.79 - 0.05 * w2 * w2, -0.14], wink), [0.27, -0.06, -0.09], ent);
  arm(p, 1, H, [1, -0.8 + 0.4 * wink, 0.1]); arm(p, -1, weg(weg(weg(HAENGT_L, [-0.21, 0.04, -0.27], lock), [-0.11, 0.53, -0.24], wink), [-0.27, -0.07, -0.05], ent), [-1, -0.6, 0.2]);
  kopf(p, -0.2 * lock - 0.14 * wink - 0.28 * ent, 0.13 * sin(t * 5) * ent, 0.12 * sin(t * 4.2) * lock);
  const K = requisite(p, p.torso, 'kohl', () => gruppe(buildKohl())); K.position.set(H[0] - 0.035, H[1] + 0.075 - 0.16 * (1 - Math.max(lock, wink)), H[2] - 0.055); K.rotation.set(0.25 * lock, t * 0.4, -0.35 * w1 - 0.5 * w2);
  // Der Hase erscheint mit einem Hüpfer, zuckt mit den Ohren, mümmelt und dreht sich beim großen Winken noch ein Stück weiter weg
  const h = requisite(p, wurzel(p), 'hase', buildHase), { kopf: k, ohrL, ohrR } = h.userData, da = zack(t, 0.05, 0.4), satz = Math.max(0, sin(PI * ab(u, 3.7, 4.05))) * (u < 4.05 ? 1 : 0), weg_ = ab(u, 3.72, 4.05) * (1 - ab(u, 7.1, 7.5));
  h.position.set(0.02, 0.22 * sin(PI * ab(t, 0.05, 0.5)) + 0.07 * satz, -1.02 - 0.06 * weg_); h.rotation.set(0.1 * satz, -0.42 * weg_, 0); h.scale.setScalar(Math.max(0.01, da * 1.12));
  const zuck = (a) => fenster(u, a, a + 0.12, 0.07) * sin(t * 40) * 0.25; ohrL.rotation.set(0.12 + 0.35 * wink, 0.25, 0.14 + zuck(1.4) + zuck(5.9)); ohrR.rotation.set(0.12 + 0.35 * wink + 0.3 * fenster(u, 2.2, 2.6, 0.15), -0.25, -0.14 - zuck(3.2));
  k.rotation.set(0.03 * sin(t * 17) * fenster(u, 0.6, 2.8, 0.2) + 0.12 * wink, 0.16 * sin(t * 0.8) - 0.3 * weg_, 0);
}

/** Russenhocke: Fersen am Boden, Unterarme auf den Knien, Kopf wippt zum Takt. */
function russenhocke(p, t) {
  const k = ab(t, 0.05, 0.7), nick = sin(t * 6.2), w = 0.012 * sin(t * 1.55), kern = fenster(takt(t, 6.4), 2.6, 3.3, 0.35);
  stand(p, t, { b: 0.2, gewicht: 0 }); p.hips.position.set(w * k, misch(0.93, 0.285, k) + 0.006 * nick * k, 0.17 * k); p.hips.rotation.x = -0.32 * k; p.torso.rotation.set(-0.2 * k + 0.02 * nick, 0.05 * sin(t * 0.78), 0);
  stelleBein(p, true, -0.21, 0.08, misch(-0.03, -0.02, k), 0, 0.5 * k); stelleBein(p, false, 0.21, 0.08, misch(0.02, -0.02, k), 0, -0.5 * k);
  const h = 0.012 * nick;
  arm(p, 1, weg(weg(HAENGT_R, [0.11, 0.2 + h, -0.45], k), [0.06, 0.5, -0.235], kern), [1, -0.6, 0]); arm(p, -1, weg(HAENGT_L, [-0.08, 0.17 + h, -0.44], k), [-1, -0.6, 0]);
  kopf(p, 0.05 * k + 0.09 * nick * k, 0.3 * sin(t * 0.55) * k * (1 - kern), 0.05 * sin(t * 1.55));
}

// Weiches Rauchbild, aus Zahlen gerechnet (läuft auch ohne Browser im Test)
let rauch = null;
export function rauchBild() {
  if (rauch) return rauch; const N = 64, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * 2 - 1, Y = y / N * 2 - 1, a = Math.atan2(Y, X), r = Math.hypot(X, Y) * (1 + 0.13 * sin(a * 3 + 1) + 0.08 * sin(a * 5 + r0(X, Y))), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * Math.max(0, 1 - r) ** 1.6 * (0.75 + 0.25 * sin(X * 9 + Y * 4) * cos(Y * 8)); }
  rauch = new THREE.DataTexture(d, N, N); rauch.magFilter = rauch.minFilter = THREE.LinearFilter; rauch.needsUpdate = true; return rauch;
}
const r0 = (x, y) => x * 4 - y * 3;
const WOLKEN = 22, GLUT = new THREE.Vector3();
const bauRauch = () => gruppe(...Array.from({ length: WOLKEN }, (_, i) => new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchBild(), color: 0xc8ccd0, transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.7 }))));
const bauKippe = () => gruppe(teil(new THREE.CylinderGeometry(0.0042, 0.0042, 0.052, 10), stoff(0xf0eee8, 0.9), 0, 0, -0.012, PI / 2), teil(new THREE.CylinderGeometry(0.0044, 0.0044, 0.024, 10), stoff(0xc88a4c, 0.85), 0, 0, 0.026, PI / 2), teil(new THREE.CylinderGeometry(0.004, 0.0042, 0.006, 10), stoff(0x8a8a88, 1), 0, 0, -0.041, PI / 2), teil(new THREE.SphereGeometry(0.0042, 8, 6), stoff(0xff6a20, 0.6, 0, { emissive: 0xff5010, emissiveIntensity: 5 }), 0, 0, -0.042));
/** Raucherpause: ziehen, kurz halten, langsam ausatmen, Asche abschnippen. */
function raucherpause(p, t) {
  const P = 6.6, u = takt(t, P), an = ab(t, 0, 0.5), zug = fenster(u, 0.6, 1.9, 0.5), aus = fenster(u, 2.7, 4.3, 0.3), tipp = fenster(u, 5.0, 5.5, 0.2), schnipp = 0.012 * sin(t * 30) * tipp;
  stand(p, t, { b: 0.13, vorR: -0.07, vorL: 0.03, gewicht: 0.03 }); p.torso.rotation.x += 0.03 * zug + 0.06 * aus; p.torso.rotation.y = -0.08 * zug;
  const H = weg(weg(weg(HAENGT_R, [0.31, 0.33, -0.27], an), [0.072, 0.468, -0.185], zug), [0.36, 0.14 + schnipp, -0.31], tipp);
  arm(p, 1, H, [1, misch(-0.9, -1.112, zug), misch(0.1, -0.604, zug)]); p.palmR.rotation.set(-0.082 * zug, -1.029 * zug, 0.512 * zug); arm(p, -1, weg(HAENGT_L, [0.06, 0.12, -0.22], an), [-1, -0.5, 0]);
  kopf(p, -0.03 * zug + 0.2 * aus, 0.16 * sin(t * 0.6) * (1 - zug) + 0.12 * aus, 0.04 * zug);
  // Die Zigarette klemmt zwischen Zeige- und Mittelfinger, der Filter zeigt zur Handfläche
  const Z = requisite(p, p.palmR, 'kippe', bauKippe); Z.position.set(0, -0.1, -0.008); Z.rotation.set(0, -PI / 2, 0); zeige(Z, an); zeige(Z.children[3], 0.75 + 0.6 * zug * (0.8 + 0.2 * sin(t * 9)));
  // Zehn Wolken steigen von der Glut auf, zwölf kommen beim Ausatmen aus dem Mund
  const R = requisite(p, p.torso, 'rauch', bauRauch), G = GLUT.set(0.045, -0.1, -0.008); for (const o of [p.palmR, p.foreArmR, p.armR]) { o.updateMatrix(); G.applyMatrix4(o.matrix); } R.children.forEach((s, i) => {
    let a, dichte; if (i < 10) { a = takt(t / 2.2 + i / 10, 1); s.position.set(G.x + 0.02 * sin(a * 7 + i) * a, G.y + 0.34 * a, G.z + 0.03 * sin(a * 5 + i * 2) * a); s.scale.setScalar(0.014 + 0.075 * a); dichte = 0.5 * ab(a, 0, 0.12) * (1 - a) * an; } else {
      const v = (u - 2.75 - (i - 10) * 0.12) / 1.7; a = Math.min(1, Math.max(0, v)); const q = 1 - (1 - a) ** 2; s.position.set(0.05 * sin(i * 2.3) * q, 0.552 + 0.14 * a + 0.05 * sin(i * 3.1) * q, -0.17 - 0.52 * q); s.scale.setScalar(0.03 + 0.26 * q); dichte = v > 0 && v < 1 ? 0.8 * ab(a, 0, 0.08) * (1 - a) ** 1.3 : 0; }
    s.material.opacity = dichte; s.visible = dichte > 0.004;
  });
}

export const EMOTES = [
  { id: 'russenhocke', tief: true, name: 'Russenhocke', rarity: 'uncommon', desc: 'Fersen am Boden, sonst zählt es nicht.', pose: russenhocke },
  { id: 'raucherpause', name: 'Raucherpause', rarity: 'uncommon', desc: 'Nur ganz kurz raus. Die Zone wartet bestimmt.', pose: raucherpause },
  { id: 'petryk', name: 'Petryk, Kohl!', rarity: 'epic', desc: 'Du winkst mit dem Kohl, der Hase schaut lieber woanders hin.', pose: petryk },
];
