// Siegesposen: So steht eine Figur nach einem Sieg auf der Bühne (Siegerehrung, src/ui/siegerehrung.js) und in der Vorschau im Spind.
// Jede Pose hat pose(parts, t) wie ein Emote: t = Sekunden seit Beginn. Erst kommt der Auftritt, danach hält sie sich lebendig, beliebig lange.
//  waffe: true → die Figur hält ein Gewehr; dafür VOR pose() einmal ruesten(figur, pose) aufrufen (nimmt es sonst auch wieder weg)
//  foto        → Zeitpunkt (s) für Standbilder
// Neue Pose: hier in POSEN, dazu ID in src/net/skinIds.js und Freischaltung in src/game/kosmetik.js.
// Hände führt armIK zu Punkten am Oberkörper in Metern: Schulter (±0.215, 0.40, 0), Hals y 0.47, Kopfmitte y 0.62, Brust z -0.17,
// Hüftknochen y 0. Reichweite ab Schulter 0.50. Rechts = +X, vorn = -Z. Beine: bein(p, Seite, x, z, Höhe) wie in emotes.js.
import * as THREE from 'three';
import { armIK, halteWaffe, halteEinhand } from './player.js';
import { stelleBein } from './animation.js';
import { grundhaltung, bein, kopf } from './emotes.js';
import { buildGrenzer } from '../weapons/waffen.js';
import { toon } from '../world/materials.js';
import { SAETZE, beziehe } from '../weapons/saetze.js';
import { eigenesMaterial, hautWerte } from '../weapons/haut.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2;
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), misch = (a, b, k) => a + (b - a) * k;
const glatt = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
/** 0 → 1 zwischen den Zeiten a und b */
const ab = (t, a, b) => glatt((t - a) / (b - a));
/** wie ab, schießt am Ende etwas über (für zackige Bewegungen) */
const zack = (t, a, b) => { const x = klemm((t - a) / (b - a)); return x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
const atem = (t) => sin(t * 1.9);
const zu = new THREE.Vector3(), pol = new THREE.Vector3();
/** Hand zu einem Punkt [x, y, z] führen; aussen = Richtung des Ellbogens. Für links x spiegelbildlich angeben. */
function arm(p, s, [x, y, z], [px, py, pz] = [s, -0.6, 0.2]) { armIK(s < 0 ? p.armL : p.armR, s < 0 ? p.foreArmL : p.foreArmR, zu.set(x, y, z), pol.set(px, py, pz)); }
const weg = (a, b, k) => [misch(a[0], b[0], k), misch(a[1], b[1], k), misch(a[2], b[2], k)];
const HAENGT_R = [0.29, -0.09, -0.05], HAENGT_L = [-0.29, -0.09, -0.05], HUEFTE_R = [0.225, 0.0, -0.03], HUEFTE_L = [-0.225, 0.0, -0.03], RAUS_R = [1, -0.1, 0.45], RAUS_L = [-1, -0.1, 0.45];

/** Fester Stand: Füße auf Breite b, Gewicht pendelt leicht. */
function stand(p, t, { b = 0.15, tief = 0, vorR = 0.02, vorL = -0.03, gier = 0, gewicht = 0.02 } = {}) {
  grundhaltung(p); const x = gewicht * sin(t * 0.9);
  p.hips.position.x = x; p.hips.position.y = 0.935 - tief + 0.004 * atem(t); p.hips.rotation.y = gier;
  p.torso.rotation.x = -0.02 + 0.012 * atem(t); p.torso.rotation.z = -x * 1.2;
  bein(p, -1, -b - x, vorL); bein(p, 1, b - x, vorR);
}

// ---------- Ohne Waffe ----------
/** Arme verschränkt, Kinn hoch, zufriedenes Nicken */
function stolz(p, t) {
  const k = ab(t, 0.1, 0.8), n = ab(t % 5, 1.6, 1.9) * (1 - ab(t % 5, 2.0, 2.5));
  stand(p, t, { b: 0.17 }); p.torso.rotation.x -= 0.05 * k;
  const h = 0.006 * atem(t);
  arm(p, 1, weg(HAENGT_R, [-0.065, 0.205 + h, -0.235], k), [1, -0.75, -0.2]); arm(p, -1, weg(HAENGT_L, [0.05, 0.15 + h, -0.29], k), [-1, -0.75, -0.2]);
  p.palmR.rotation.z = -0.5 * k; p.palmL.rotation.z = 0.5 * k; kopf(p, 0.1 * k - 0.16 * n, 0.12 * sin(t * 0.6), 0.02);
}
/** Rechten Arm dreimal nach oben, dann oben lassen */
function siegesruf(p, t) {
  const stoss = t < 2.4 ? zack((t % 0.8), 0.16, 0.42) * (1 - (t < 1.6 ? ab(t % 0.8, 0.58, 0.8) : 0)) : 1, hub = t < 2.4 ? 0.03 * sin(PI * klemm((t % 0.8) / 0.5)) : 0;
  stand(p, t, { b: 0.18, tief: 0.035 - hub }); p.torso.rotation.y = 0.14 * stoss; p.torso.rotation.z += 0.05 * stoss;
  arm(p, 1, weg([0.30, 0.30, -0.27], [0.27, 0.885, -0.05], stoss), [1, -0.5, -0.25]);
  arm(p, -1, weg(HAENGT_L, [-0.24, 0.14, -0.22], 0.7 + 0.3 * stoss), [-1, -0.7, 0.4]);
  kopf(p, 0.14 * stoss, -0.1, 0);
}
/** Haltung annehmen, salutieren, langsam absetzen und wieder */
function salut(p, t) {
  const u = t % 7, k = zack(u, 0.35, 0.65) * (1 - ab(u, 5.6, 6.2));
  stand(p, t, { b: 0.09, vorR: 0, vorL: 0, gewicht: 0.004 }); p.torso.rotation.x -= 0.035;
  arm(p, 1, weg(HAENGT_R, [0.205, 0.61, -0.16], k), [1, -0.35, -0.15]); p.palmR.rotation.set(0.1 * k, -0.7 * k, -0.35 * k);
  arm(p, -1, [-0.262, -0.09, 0], [-0.6, -0.3, 1]); kopf(p, 0.05, 0, 0);
}
/** Beide Arme hoch, Freudensprünge */
function jubel(p, t) {
  const P = 0.62, n = t % 4.2, huepf = n < P * 3 ? sin(PI * ((n % P) / P)) : 0, k = ab(t, 0, 0.35), h = 0.2 * huepf;
  grundhaltung(p); const steht = n < P * 3 ? 0.9 : misch(0.9, 0.93, ab(n, P * 3, P * 3 + 0.3));
  p.hips.position.y = steht + h; p.torso.rotation.x = 0.05 * k; p.torso.rotation.z = 0.05 * sin(t * 2.6);
  bein(p, -1, -0.17, 0.02 + 0.1 * huepf, h * 0.9, -0.7 * huepf); bein(p, 1, 0.17, -0.02 + 0.16 * huepf, h * 0.95, -0.7 * huepf);
  const w = 0.045 * sin(t * 10);
  arm(p, 1, weg(HAENGT_R, [0.42 + w, 0.83, -0.08], k), [1, -0.3, -0.2]); arm(p, -1, weg(HAENGT_L, [-0.42 + w, 0.83, -0.08], k), [-1, -0.3, -0.2]);
  kopf(p, 0.2 * k, 0, 0.06 * sin(t * 2.6));
}
/** Faust aufs Herz, dann zeigt sie nach vorn: Das war für euch */
function herzensgruss(p, t) {
  const u = t % 6, klopf = u < 1.6 ? 0.045 * Math.abs(sin(u * TAU * 0.95)) : 0, v = zack(u, 2.0, 2.4) * (1 - ab(u, 4.9, 5.6)), k = ab(t, 0.05, 0.45);
  stand(p, t, { b: 0.15 }); p.torso.rotation.y = 0.12 * k + 0.1 * v; p.torso.rotation.x -= 0.03 * v;
  arm(p, 1, weg(HAENGT_R, weg([-0.055, 0.3, -0.215 - klopf], [0.17, 0.42, -0.49], v), k), [1, -0.6 - 0.4 * v, 0]);
  arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L); kopf(p, 0.02 - 0.1 * (1 - v) * k, -0.12 * v, 0.05 * (1 - v));
}
/** Staub von der Schulter wischen, dann Arme ausbreiten: War da was? */
function staubfrei(p, t) {
  const u = t % 6.4, k = ab(u, 0.1, 0.5) * (1 - ab(u, 2.3, 2.6)), w = Math.max(0, sin((u - 0.5) * 8)), v = ab(u, 2.5, 3.0) * (1 - ab(u, 5.6, 6.2));
  stand(p, t, { b: 0.15 }); p.torso.rotation.x -= 0.05 * v; p.hips.position.y -= 0.01 * v;
  arm(p, 1, weg(weg(HAENGT_R, [-0.17 - 0.1 * w, 0.475 + 0.03 * w, -0.13], k), [0.52, 0.2, -0.22], v), weg([0.7, -0.9, -0.6], [0.4, -1, 0.4], v));
  arm(p, -1, weg(HAENGT_L, [-0.52, 0.2, -0.22], v), [-0.4, -1, 0.4]); p.palmR.rotation.y = -1.2 * v; p.palmL.rotation.y = 1.2 * v;
  kopf(p, 0.04 * v - 0.12 * k, 0.6 * k, 0.12 * v);
}
/** Tiefe Verbeugung mit weitem Armschwung */
function verbeugung(p, t) {
  const u = t % 6, aus = ab(u, 0.1, 0.7), k = ab(u, 0.7, 1.4) * (1 - ab(u, 3.0, 3.8)), zur = 1 - ab(u, 4.6, 5.4), a = aus * zur;
  stand(p, t, { b: 0.1, tief: 0.05 * k, vorR: 0.16 * k + 0.02, vorL: -0.12 * k - 0.03, gewicht: 0.008 });
  p.hips.rotation.x = -0.3 * k; p.torso.rotation.x = -0.62 * k; p.hips.position.z = 0.08 * k;
  stelleBein(p, false, 0.11, 0.08, 0.02 + 0.2 * k, 0, -0.25 * k); stelleBein(p, true, -0.1, 0.08, -0.03 - 0.12 * k, 0, 0); // Füße bleiben beim Vorbeugen stehen
  arm(p, 1, weg(HAENGT_R, weg([0.6, 0.42, -0.2], [-0.12, 0.1, -0.24], k), a), [1, -0.7, 0.1]);
  arm(p, -1, weg(HAENGT_L, weg([-0.5, 0.3, -0.05], [-0.42, 0.42, 0.26], k), a), [-1, 0.2, 0.6]);
  kopf(p, -0.35 * k, 0, 0);
}
/** Doppelbizeps, abwechselnd zu beiden Seiten */
function muskelspiel(p, t) {
  const k = ab(t, 0.1, 0.6), s = sin(t * 1.3), an = 0.02 * sin(t * 9) * Math.max(0, sin(t * 1.3 * 2));
  stand(p, t, { b: 0.2, tief: 0.03, gewicht: 0.03 }); p.torso.rotation.y = 0.24 * s * k; p.torso.rotation.x -= 0.04 * k;
  arm(p, 1, weg(HAENGT_R, [0.36 - an, 0.63 + an, -0.07], k), [1, 0.06, -0.05]); arm(p, -1, weg(HAENGT_L, [-0.36 + an, 0.63 + an, -0.07], k), [-1, 0.06, -0.05]);
  kopf(p, 0.03, -0.55 * s * k, 0);
}
/** Schattenboxen: Deckung, zwei Geraden, Haken, danach Fäuste hoch */
function schattenboxen(p, t) {
  const u = t % 4.4, f = sin(t * 9) * 0.014, st = (a) => sin(PI * klemm((u - a) / 0.3)) ** 1.5, gL = st(0.5) + st(1.7), gR = st(0.85), hk = st(2.1), hoch = ab(u, 2.7, 3.0) * (1 - ab(u, 4.0, 4.4));
  grundhaltung(p); p.hips.position.y = misch(0.875, 0.93, hoch) + f; p.hips.rotation.y = -0.45 * (1 - hoch) + 0.35 * (gR + hk) - 0.15 * gL;
  p.torso.rotation.x = -0.12 * (1 - hoch); p.torso.rotation.y = 0.35 * (gR + hk) - 0.25 * gL;
  bein(p, -1, -0.15, -0.17 * (1 - 0.7 * hoch)); bein(p, 1, 0.16, 0.18 * (1 - 0.7 * hoch), 0, -0.35 * (1 - hoch));
  arm(p, -1, weg(weg([-0.12, 0.5, -0.3], [-0.12, 0.47, -0.5], gL), [-0.36, 0.86, -0.06], hoch), [-0.8, -1, 0]);
  arm(p, 1, weg(weg(weg([0.12, 0.46, -0.24], [0.08, 0.47, -0.52], gR), [-0.06, 0.52, -0.4], hk), [0.36, 0.86, -0.06], hoch), [0.8, -1 + 1.1 * hk, 0]);
  kopf(p, 0.1 * hoch, -(p.hips.rotation.y + p.torso.rotation.y) * 0.8, 0);
}
/** Hinsetzen, ein Bein ausgestreckt, auf eine Hand gestützt */
function feierabend(p, t) {
  const k = ab(t, 0.1, 1.1); grundhaltung(p);
  p.hips.position.set(0, misch(0.935, 0.15, k), 0.22 * k); p.hips.rotation.x = 0.3 * k; p.torso.rotation.x = 0.06 * k + 0.012 * atem(t);
  stelleBein(p, true, misch(-0.13, -0.17, k), 0.08, -0.2 * k, 0, 0.12); stelleBein(p, false, misch(0.13, 0.2, k), 0.08 + 0.1 * sin(PI * k), misch(0, -0.56, k), 1.1 * k + 0.12 * Math.max(0, sin(t * 3)) * k, -0.3 * k);
  arm(p, 1, weg(HAENGT_R, [0.33, 0.0, 0.2], k), [1, 0.1, 0.8]); arm(p, -1, weg(HAENGT_L, [-0.13, 0.2, -0.36], k), [-1, -0.4, 0.2]);
  p.palmR.rotation.x = -0.9 * k; kopf(p, 0.02 * k, 0.22 * sin(t * 0.7) * k, 0.05 * sin(t * 1.4));
}
/** Rückwärtssalto, Landung auf einem Knie, langsam aufstehen, Arme verschränken */
function salto(p, t) {
  const hocke = ab(t, 0.15, 0.55) * (1 - ab(t, 0.55, 0.72)), f = klemm((t - 0.68) / 0.72), luft = f > 0 && f < 1, h = 4 * f * (1 - f) * 0.95, rolle = sin(PI * f), d = glatt(f * 0.96 + 0.02) * (f > 0 ? 1 : 0);
  const lande = ab(t, 1.4, 1.56) * (1 - ab(t, 2.5, 3.3)), k = ab(t, 3.1, 3.8);
  grundhaltung(p);
  if (luft) { // gehockt durch die Luft, Drehung um die Körpermitte
    p.hips.position.y = 0.93 + h; p.hips.rotation.x = TAU * d; p.torso.rotation.x = -0.75 * rolle;
    for (const [l, s] of [[p.legL, p.shinL], [p.legR, p.shinR]]) { l.rotation.x = 1.9 * rolle; s.rotation.x = -2.1 * rolle; }
    arm(p, 1, weg(weg([0.3, 0.8, -0.1], [0.34, 0.08, -0.28], f), [0.14, -0.05, -0.42], rolle), [1, -0.3, 0]); arm(p, -1, weg(weg([-0.3, 0.8, -0.1], [-0.34, 0.08, -0.28], f), [-0.14, -0.05, -0.42], rolle), [-1, -0.3, 0]); p.head.rotation.x = -0.4 * rolle; return;
  }
  p.hips.position.y = 0.935 - 0.27 * hocke - 0.4 * lande; p.torso.rotation.x = -0.35 * hocke - 0.42 * lande; p.torso.rotation.y = 0.2 * lande;
  bein(p, -1, -0.16 - 0.04 * lande, -0.26 * lande); bein(p, 1, 0.16 + 0.05 * lande, 0.25 * lande, 0.05 * lande, -0.9 * lande);
  const schwung = ab(t, 0.55, 0.68), vor = t < 1 ? 1 : 0;
  const ruheR = vor ? weg(weg(HAENGT_R, [0.36, 0.05, 0.24], hocke), [0.3, 0.8, -0.1], schwung) : weg([0.34, 0.08, -0.28], [0.2, -0.13, -0.33], lande), ruheL = vor ? weg(weg(HAENGT_L, [-0.36, 0.05, 0.24], hocke), [-0.3, 0.8, -0.1], schwung) : weg([-0.34, 0.08, -0.28], [-0.52, 0.42, 0.18], lande);
  arm(p, 1, weg(ruheR, [-0.13, 0.215, -0.235], k), [1, -0.75, -0.2]); arm(p, -1, weg(ruheL, [0.12, 0.165, -0.29], k), [-1, -0.75, vor ? 0.4 : -0.2]);
  kopf(p, 0.15 * lande + 0.08 * k, 0, 0);
}

export { arm, stand, weg, ab, zack, misch, klemm, HAENGT_R, HAENGT_L, HUEFTE_L, HUEFTE_R, RAUS_L, RAUS_R }; // Bausteine auch für emotes-promi.js

// ---------- Mit Gewehr ----------
const W = { aim: 0, liegt: false, pitch: 0, gier: 0, roll: 0, dy: 0, rueck: 0, ort: [0.12, 0.1, -0.31] };
const bewaffnet = (p) => p.handR.children.length > 0;
/** Gewehr schräg vor der Brust, wachsamer Blick, dann ein Nicken */
function wache(p, t) {
  const n = ab(t % 6, 3.4, 3.6) * (1 - ab(t % 6, 3.7, 4.2)); stand(p, t, { b: 0.18, gier: -0.22 });
  if (bewaffnet(p)) { W.pitch = 0.72; W.gier = 1.0; W.roll = 0.15; W.ort[1] = 0.1 + 0.004 * atem(t); halteWaffe(p, W); }
  kopf(p, 0.05 - 0.2 * n, 0.22 + 0.4 * sin(t * 0.55), 0);
}
/** Gewehr lässig auf der Schulter, andere Hand in der Hüfte */
function schulterwaffe(p, t) {
  const k = ab(t, 0.2, 0.9); stand(p, t, { b: 0.17, vorR: -0.06, vorL: 0.05, gewicht: 0.03 }); p.torso.rotation.y = -0.12; p.torso.rotation.z += 0.03;
  if (bewaffnet(p)) halteEinhand(p, weg([0.3, 0.02, -0.3], [0.235, 0.345, -0.245], k), { pitch: misch(-0.5, 2.45, k) + 0.01 * atem(t), gier: -0.08 * k, roll: 0 }, new THREE.Vector3(0.9, -1, -0.1));
  arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L); kopf(p, 0.07, 0.1 + 0.16 * sin(t * 0.7), 0.05);
}
/** Gewehr mit ausgestrecktem Arm in die Höhe stoßen */
function waffenhoch(p, t) {
  const n = t % 4.4, hub = n < 1.8 ? 0.5 - 0.5 * cos(n / 0.6 * TAU) : 0, k = ab(t, 0, 0.45);
  stand(p, t, { b: 0.2, tief: 0.02 + 0.02 * hub }); p.torso.rotation.y = 0.12 * k; p.torso.rotation.x += 0.04;
  if (bewaffnet(p)) halteEinhand(p, weg([0.3, 0.1, -0.3], [0.31, 0.89 - 0.15 * hub, -0.13], k), { pitch: misch(0, 0.62, k), gier: misch(0, -1.15, k), roll: 0 }, new THREE.Vector3(1, -0.4, -0.2));
  arm(p, -1, weg(HAENGT_L, [-0.27, 0.2 + 0.05 * hub, -0.24], k), [-1, -0.7, 0.3]); kopf(p, 0.18 * k, -0.18, 0);
}
/** Auf einem Knie, Gewehr aufrecht an der Seite */
function kniefall(p, t) {
  const k = ab(t, 0.15, 1.0); grundhaltung(p); p.hips.position.y = misch(0.935, 0.535, k) + 0.003 * atem(t); p.torso.rotation.x = -0.09 * k + 0.012 * atem(t);
  bein(p, -1, -0.14, -0.36 * k); stelleBein(p, false, 0.14, misch(0.08, 0.1, k) + 0.08 * sin(PI * k), 0.415 * k, -1.15 * k, 0);
  if (bewaffnet(p)) halteEinhand(p, weg([0.3, 0.05, -0.3], [0.37, 0.06, -0.3], k), { pitch: misch(0, 1.5, k), gier: 1.15 * k, roll: 0 }, new THREE.Vector3(1, -0.6, 0.3));
  arm(p, -1, weg(HAENGT_L, [-0.135, 0.02, -0.33], k), [-1, -0.2, 0.2]); kopf(p, -0.16 * k * (1 - ab(t, 2.4, 3.2)) + 0.04, 0.12 * sin(t * 0.5) * k, 0);
}

export const POSEN = [
  { id: 'stolz', name: 'Stolz', rarity: 'common', desc: 'Arme verschränkt, Kinn hoch. Mehr muss man nicht sagen.', foto: 1.4, pose: stolz },
  { id: 'siegesruf', name: 'Siegesruf', rarity: 'common', desc: 'Dreimal den Arm in die Höhe, dann bleibt er oben.', foto: 3, pose: siegesruf },
  { id: 'wache', name: 'Auf Wache', rarity: 'common', desc: 'Gewehr vor der Brust, der Blick bleibt wachsam.', foto: 0.4, waffe: true, pose: wache },
  { id: 'jubel', name: 'Freudensprung', rarity: 'uncommon', desc: 'Arme hoch und dreimal in die Luft.', foto: 0.93, pose: jubel },
  { id: 'salut', name: 'Salut', rarity: 'uncommon', desc: 'Haltung annehmen, Hand an die Stirn.', foto: 2, pose: salut },
  { id: 'staubfrei', name: 'War da was?', rarity: 'uncommon', desc: 'Kurz die Schulter abklopfen, dann ein Achselzucken.', foto: 4, pose: staubfrei },
  { id: 'herzensgruss', name: 'Für euch', rarity: 'uncommon', desc: 'Faust aufs Herz, dann die Hand nach vorn: Das war für das Team.', foto: 3.4, pose: herzensgruss },
  { id: 'schulterwaffe', name: 'Feierabend mit Gewehr', rarity: 'rare', desc: 'Das Gewehr auf der Schulter, die Hand in der Hüfte.', foto: 2, waffe: true, pose: schulterwaffe },
  { id: 'verbeugung', name: 'Große Verbeugung', rarity: 'rare', desc: 'Weiter Schwung, tiefer Knicks, Applaus bitte.', foto: 2.2, pose: verbeugung },
  { id: 'schattenboxen', name: 'Schattenboxen', rarity: 'rare', desc: 'Zwei Geraden, ein Haken, Fäuste in die Luft.', foto: 0.65, pose: schattenboxen },
  { id: 'muskelspiel', name: 'Muskelspiel', rarity: 'epic', desc: 'Beide Arme anspannen und nach links und rechts zeigen.', foto: 1.2, pose: muskelspiel },
  { id: 'waffenhoch', name: 'Triumph', rarity: 'epic', desc: 'Das Gewehr mit ausgestrecktem Arm in die Höhe.', foto: 2.4, waffe: true, pose: waffenhoch },
  { id: 'feierabend', name: 'Sitzstreik', rarity: 'epic', desc: 'Erst mal hinsetzen, die Arbeit ist getan.', foto: 2.4, pose: feierabend },
  { id: 'kniefall', name: 'Ehrenwache', rarity: 'epic', desc: 'Auf einem Knie, das Gewehr aufrecht an der Seite.', foto: 2, waffe: true, pose: kniefall },
  { id: 'salto', name: 'Salto rückwärts', rarity: 'legendary', desc: 'Überschlag, Landung auf einem Bein, dann ganz lässig aufstehen.', foto: 2, pose: salto },
];

/** Gewehr in die Hand geben oder wegnehmen, passend zur Pose. Mehrfach aufrufen schadet nicht.
 *  outfit = Kennung des Outfits: Für Posen mit partner bekommt das Gewehr den Waffen-Skin, der zum Outfit gehört. */
export function ruesten(figur, pose, outfit = null) {
  const hand = figur.userData.parts.handR, da = hand.children.find((c) => c.userData.siegwaffe);
  if (pose?.waffe && !hand.children.length) { const g = buildGrenzer({ toon, rarityColor: 0x8a8f94 }); g.userData.siegwaffe = true;
    const satz = pose.partner && SAETZE.find((s) => s.figur === outfit)?.id;
    if (satz) { const glut = new Set(), eigen = new Map(); beziehe(g, 'grenzer', satz).traverse((o) => { if (!o.isMesh) return; let m = eigen.get(o.material); if (!m) eigen.set(o.material, m = eigenesMaterial(o.material)); o.material = m; if (m.name.startsWith('haut')) glut.add(hautWerte(m).h1.value); }); g.userData.glut = [...glut]; }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); hand.add(g); }
  else if (!pose?.waffe && da) { hand.remove(da); da.traverse((o) => { o.geometry?.dispose(); if (da.userData.glut && o.material?.name.startsWith('haut')) o.material.dispose(); }); }
}
