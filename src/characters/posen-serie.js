// Weitere Siegesposen (eigene). Aufbau und Maße wie in siegesposen.js: pose(parts, t), erst der Auftritt, dann beliebig lange.
import * as THREE from 'three';
import { halteEinhand } from './player.js';
import { stelleBein } from './animation.js';
import { grundhaltung, bein, kopf } from './emotes.js';
import { arm, stand, weg, ab, zack, misch, klemm, HAENGT_R, HAENGT_L, HUEFTE_R, HUEFTE_L, RAUS_R, RAUS_L } from './siegesposen.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const atem = (t) => sin(t * 1.9);
const bewaffnet = (p) => p.handR.children.length > 0;

/** Fäuste in die Hüften, Brust raus, Blick in die Ferne */
function heldenblick(p, t) {
  const k = ab(t, 0.1, 0.8);
  stand(p, t, { b: 0.23, gewicht: 0.008 }); p.torso.rotation.x += 0.09 * k;
  arm(p, 1, weg(HAENGT_R, [0.2, 0.02, -0.07], k), RAUS_R); arm(p, -1, weg(HAENGT_L, [-0.2, 0.02, -0.07], k), RAUS_L);
  kopf(p, 0.16 * k, -0.45 * k + 0.08 * sin(t * 0.5), 0);
}
/** Ein Finger in den Himmel */
function nummereins(p, t) {
  const k = zack(t, 0.3, 0.65), w = 0.015 * sin(t * 5);
  stand(p, t, { b: 0.19, vorR: 0.07, vorL: -0.06 }); p.torso.rotation.y = -0.12 * k; p.torso.rotation.x += 0.05 * k;
  arm(p, 1, weg(HAENGT_R, [0.29, 0.89 + w, -0.04], k), [1, -0.4, -0.3]); arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L);
  kopf(p, 0.24 * k, 0.12, -0.05);
}
/** Tief geduckt, eine Hand am Boden */
function schleicher(p, t) {
  const k = ab(t, 0.1, 0.7);
  grundhaltung(p); p.hips.position.y = misch(0.935, 0.56, k) + 0.006 * atem(t); p.torso.rotation.x = -0.6 * k; p.torso.rotation.y = 0.25 * k;
  stelleBein(p, true, misch(-0.13, -0.34, k), 0.085, -0.22 * k, 0, 0); stelleBein(p, false, misch(0.13, 0.36, k), 0.085, 0.24 * k, 0, 0);
  arm(p, -1, weg(HAENGT_L, [-0.1, -0.02, -0.45], k), [-1, 0.3, 0.3]); arm(p, 1, weg(HAENGT_R, [0.5, 0.36, 0.14], k), [0.5, -0.4, 1]);
  kopf(p, 0.1 * k, -0.2 * k + 0.25 * sin(t * 0.6) * k, 0);
}
/** Auf die Knie, unsichtbare Gitarre */
function rockstar(p, t) {
  const k = ab(t, 0.15, 0.7), s = sin(t * 13), nick = sin(t * 4.2);
  grundhaltung(p); p.hips.position.y = misch(0.935, 0.56, k); p.torso.rotation.x = 0.3 * k + 0.05 * nick * k;
  bein(p, -1, -0.24, -0.34 * k); bein(p, 1, 0.24, 0.32 * k);
  arm(p, 1, weg(HAENGT_R, [0.06, 0.08 + 0.05 * s, -0.24], k), [1, -0.5, 0.2]); arm(p, -1, weg(HAENGT_L, [-0.42, 0.42, -0.26], k), [-1, -0.8, 0]);
  kopf(p, 0.3 * k + 0.16 * nick * k, 0.15 * sin(t * 2.1), 0);
}
/** Im Schneidersitz, schwebt ein Stück über dem Boden */
function schwebesitz(p, t) {
  const k = ab(t, 0.2, 1.4), s = sin(t * 1.4);
  grundhaltung(p); p.hips.position.y = misch(0.935, 0.66, k) + 0.045 * s * k;
  for (const [leg, shin, x] of [[p.legL, p.shinL, -1], [p.legR, p.shinR, 1]]) { leg.rotation.set(1.45 * k, -x * 0.75 * k, x * 0.12 * k); shin.rotation.x = -2.3 * k; }
  arm(p, 1, weg(HAENGT_R, [0.36, 0.14, -0.27], k), [1, -0.6, 0.2]); arm(p, -1, weg(HAENGT_L, [-0.36, 0.14, -0.27], k), [-1, -0.6, 0.2]);
  p.palmR.rotation.z = 1.5 * k; p.palmL.rotation.z = -1.5 * k; kopf(p, 0.05, 0, 0.02 * s);
}
/** Beide Arme weit zum V, leicht zurückgelehnt */
function allemeine(p, t) {
  const k = zack(t, 0.25, 0.7), w = 0.02 * sin(t * 2.4);
  stand(p, t, { b: 0.3, gewicht: 0.012 }); p.torso.rotation.x += 0.17 * k;
  arm(p, 1, weg(HAENGT_R, [0.6, 0.72 + w, -0.06], k), [0.6, -1, 0]); arm(p, -1, weg(HAENGT_L, [-0.6, 0.72 + w, -0.06], k), [-0.6, -1, 0]);
  kopf(p, 0.34 * k, 0.08 * sin(t * 0.8), 0);
}
/** Kinn in die Hand, das andere Bein locker davor */
function denkerpose(p, t) {
  const k = ab(t, 0.15, 0.9), n = ab(t % 6, 3.5, 3.9) * (1 - ab(t % 6, 4.4, 4.9));
  stand(p, t, { b: 0.11, vorL: -0.17 * k - 0.03, gewicht: 0.008 }); p.torso.rotation.z += 0.07 * k; p.hips.position.x += 0.04 * k;
  arm(p, -1, weg(HAENGT_L, [0.08, 0.17, -0.22], k), [-1, -0.6, -0.2]); arm(p, 1, weg(HAENGT_R, [0.03, 0.5, -0.23], k), [1, -0.9, -0.2]);
  kopf(p, -0.06 * k + 0.14 * n, 0.28 * k - 0.4 * n, 0.1 * k);
}
/** Kusshand in die Menge */
function kusshand(p, t) {
  const u = t % 5, hin = ab(u, 0.3, 0.8) * (1 - ab(u, 3.8, 4.5)), weit = zack(u, 1.6, 2.1);
  stand(p, t, { b: 0.11, vorR: 0.14, vorL: -0.04 }); p.torso.rotation.y = 0.14 * weit * hin; p.torso.rotation.z += 0.04 * hin;
  arm(p, 1, weg(HAENGT_R, weg([0.02, 0.56, -0.2], [0.34, 0.5, -0.45], weit), hin), [1, -0.8, -0.1]); arm(p, -1, weg(HAENGT_L, HUEFTE_L, hin), RAUS_L);
  p.palmR.rotation.z = -0.8 * weit * hin; kopf(p, 0.1 * weit * hin, -0.08, 0.14 * hin);
}
/** Gewehr hochkant, einmal über die Mündung pusten */
function rauchfahne(p, t) {
  const k = ab(t, 0.2, 0.9), puste = ab(t % 6, 2.0, 2.4) * (1 - ab(t % 6, 3.0, 3.4));
  stand(p, t, { b: 0.15, vorR: 0.08 }); p.torso.rotation.y = -0.2 * k;
  if (bewaffnet(p)) halteEinhand(p, weg([0.3, 0.05, -0.3], [0.2, 0.22, -0.28], k), { pitch: misch(0, 1.52, k), gier: 0.12 * k, roll: 0 }, new THREE.Vector3(1, -0.7, 0));
  arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L); kopf(p, -0.08 * puste, -0.5 * puste - 0.1, 0.12 * k);
}
/** Gewehr als Gitarre */
function gewehrgitarre(p, t) {
  const k = ab(t, 0.15, 0.8), s = sin(t * 12), wippe = Math.abs(sin(t * 4));
  stand(p, t, { b: 0.27, tief: 0.09 * k + 0.02 * wippe }); p.torso.rotation.x += 0.1 * k * sin(t * 2); p.torso.rotation.y = 0.2 * k;
  if (bewaffnet(p)) halteEinhand(p, weg([0.3, 0.05, -0.3], [0.1, 0.1 + 0.035 * s, -0.3], k), { pitch: 0.55 * k, gier: 1.45 * k, roll: 0.2 * k }, new THREE.Vector3(1, -0.5, 0.2));
  arm(p, -1, weg(HAENGT_L, [-0.36, 0.34, -0.3], k), [-1, -0.8, 0]); kopf(p, 0.12 * k - 0.16 * wippe * k, 0.2 * sin(t * 1.7), 0);
}

/** Gewehr einmal um die Hand wirbeln, hochreißen und präsentieren. Der Waffen-Skin glüht dabei auf. */
function eingespielt(p, t) {
  const k = ab(t, 0.15, 0.6), dreh = ab(t, 0.7, 1.75), hoch = zack(t, 1.75, 2.15), u = Math.max(0, t - 5) % 7, zeig = ab(u, 0.2, 1) * (1 - ab(u, 5.2, 6.2)) * ab(t, 5, 5.1);
  stand(p, t, { b: 0.22, vorR: 0.1, tief: 0.05 * k * (1 - hoch) }); p.torso.rotation.y = -0.22 * k + 0.34 * hoch - 0.25 * zeig; p.torso.rotation.x += 0.07 * hoch;
  const oben = weg([0.3, 0.05, -0.3], weg([0.34, 0.16, -0.36], weg([0.33, 0.86, -0.08], [0.1, 0.3, -0.42], zeig), hoch), k);
  if (bewaffnet(p)) {
    halteEinhand(p, oben, { pitch: misch(0, 0.3, k) + dreh * PI * 2 + misch(1.05, 0.12, zeig) * hoch, gier: misch(-0.35 * k, misch(-0.9, 1.5, zeig), hoch), roll: 0.1 * zeig }, new THREE.Vector3(1, -0.6, -0.1));
    const g = p.handR.children.find((c) => c.userData.glut), kraft = Math.max(hoch * (0.25 + 0.75 * Math.exp(-Math.max(0, t - 2.1) * 0.9)), 0.8 * zeig); for (const h of g?.userData.glut || []) h.x = klemm(kraft);
  } else arm(p, 1, weg(HAENGT_R, oben, k), [1, -0.5, -0.2]);
  arm(p, -1, weg(HAENGT_L, weg(HUEFTE_L, [-0.26, 0.2, -0.36], zeig), k), RAUS_L); kopf(p, 0.2 * hoch * (1 - zeig) - 0.1 * zeig, -0.12 * hoch + 0.1 * zeig, 0.04 * hoch);
}

export const POSEN_SERIE = [
  { id: 'heldenblick', name: 'Heldenblick', rarity: 'common', desc: 'Fäuste in die Hüften, Blick in die Ferne.', foto: 2, pose: heldenblick },
  { id: 'nummer-eins', name: 'Nummer eins', rarity: 'uncommon', desc: 'Ein Finger in den Himmel, damit es alle wissen.', foto: 2, pose: nummereins },
  { id: 'schleicher', name: 'Schattenläufer', rarity: 'rare', desc: 'Tief geduckt, eine Hand am Boden.', foto: 2, pose: schleicher },
  { id: 'denkerpose', name: 'Alles geplant', rarity: 'rare', desc: 'Kinn in die Hand: Genau so war das gedacht.', foto: 2, pose: denkerpose },
  { id: 'kusshand', name: 'Kusshand', rarity: 'rare', desc: 'Ein Gruß an die Verlierer.', foto: 2.5, pose: kusshand },
  { id: 'alle-meine', name: 'Arme zum V', rarity: 'uncommon', desc: 'Weit ausgebreitet, Kopf in den Nacken.', foto: 2, pose: allemeine },
  { id: 'rockstar', name: 'Kniefall-Solo', rarity: 'epic', desc: 'Auf die Knie und in die unsichtbaren Saiten.', foto: 2, pose: rockstar },
  { id: 'rauchfahne', name: 'Rauchender Lauf', rarity: 'epic', desc: 'Einmal über die Mündung pusten. Revierheld.', foto: 2.6, waffe: true, pose: rauchfahne },
  { id: 'gewehrgitarre', name: 'Schießeisen-Solo', rarity: 'epic', desc: 'Ein Gewehr hat auch nur eine Saite weniger.', foto: 2, waffe: true, pose: gewehrgitarre },
  { id: 'schwebesitz', name: 'Schwebesitz', rarity: 'legendary', desc: 'Schneidersitz, eine Handbreit über den Dingen.', foto: 2.4, pose: schwebesitz },
  { id: 'eingespielt', name: 'Eingespielt', rarity: 'legendary', desc: 'Figur und Waffe aus einem Guss. Einmal wirbeln, dann glänzen.', foto: 2.6, waffe: true, partner: true, pose: eingespielt },
];
