// Weitere Emotes (eigene Bewegungen): Gesten, Späße und kleine Auftritte mit Requisiten.
// Aufbau wie in emotes-meme.js: pose(parts, t), t = Sekunden seit Beginn, läuft endlos. Hände führt arm() zu Punkten am Oberkörper.
import * as THREE from 'three';
import { bein, kopf } from './emotes.js';
import { arm, stand, weg, ab, misch, HAENGT_R, HAENGT_L, HUEFTE_R, HUEFTE_L, RAUS_R, RAUS_L } from './siegesposen.js';
import { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster } from './emotes-promi.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2;
const abs = Math.abs, max = Math.max;
const kugel = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const zyl = (r1, r2, h, n = 14, offen = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, offen);
const ring = (r, d, n = 32) => new THREE.TorusGeometry(r, d, 8, n);
const quader = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const spiegel = ([x, y, z]) => [-x, y, z];
/** Beide Hände spiegelbildlich: rechts zum Punkt, links zum Spiegelpunkt. */
const beide = (p, ziel, aus = [1, -0.6, 0.2]) => { arm(p, 1, ziel, aus); arm(p, -1, spiegel(ziel), spiegel(aus)); };
/** Hände drehen: Daumen, flache Hand … */
const handflaeche = (p, x, y, z) => { p.palmR.rotation.set(x, y, z); p.palmL.rotation.set(x, -y, -z); };

// ---------- Gesten ----------
function daumenhoch(p, t) {
  const u = takt(t, 3.2), k = fenster(u, 0.1, 2.6, 0.4), n = abs(sin(u * 5)) * fenster(u, 0.6, 2.2);
  stand(p, t, { b: 0.15 }); p.torso.rotation.x -= 0.03 * k;
  beide(p, weg(HAENGT_R, [0.19, 0.34 + 0.04 * n, -0.4], k), [1, -0.8, 0]);
  handflaeche(p, 0, 0, -1.3 * k); kopf(p, 0.06 * k - 0.1 * n, 0, 0.1 * k);
}
function fremdscham(p, t) {
  const u = takt(t, 5), k = fenster(u, 0.3, 3.8, 0.5), s = sin(u * 6) * fenster(u, 1.4, 3.0);
  stand(p, t, { b: 0.13 }); p.torso.rotation.x += 0.1 * k;
  arm(p, 1, weg(HAENGT_R, [0.03, 0.62, -0.19], k), [1, -0.9, -0.3]); p.palmR.rotation.set(-0.4 * k, 0, -0.9 * k);
  arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L); kopf(p, -0.28 * k, 0.16 * s, 0);
}
function keineahnung(p, t) {
  const u = takt(t, 3.4), k = fenster(u, 0.2, 2.4, 0.45);
  stand(p, t, { b: 0.14 }); p.torso.position.y += 0.03 * k;
  beide(p, weg(HAENGT_R, [0.44, 0.24, -0.2], k), [0.5, -1, 0.2]);
  handflaeche(p, 0, 1.4 * k, 0.5 * k); kopf(p, 0.04, 0.1 * sin(t * 1.7), 0.24 * k);
}
function verbeugung(p, t) {
  const u = takt(t, 4.4), k = fenster(u, 0.4, 2.8, 0.8);
  stand(p, t, { b: 0.1, vorR: 0.02 + 0.12 * k, vorL: -0.05, tief: 0.04 * k }); p.torso.rotation.x = -0.02 - 0.75 * k; p.hips.position.z = 0.09 * k;
  arm(p, 1, weg(HAENGT_R, [-0.02, 0.18, -0.24], k), [1, -0.6, -0.2]); arm(p, -1, weg(HAENGT_L, [-0.52, 0.34, 0.12], k), [-0.6, -0.8, 0.4]);
  kopf(p, 0.1 * k, 0, 0);
}
function herzhaende(p, t) {
  const u = takt(t, 4), k = fenster(u, 0.2, 3.1, 0.6), w = sin(t * 3);
  stand(p, t, { b: 0.15 }); p.torso.rotation.z += 0.09 * w * k; p.hips.position.x = -0.03 * w * k;
  beide(p, weg(HAENGT_R, [0.055, 0.82, -0.14], k), [1, 0.2, -0.1]); handflaeche(p, 0, 0, 0.9 * k);
  const g = requisite(p, p.torso, 'herz', () => {
    const s = new THREE.Shape(); s.moveTo(0, -0.1); s.bezierCurveTo(-0.17, 0.0, -0.11, 0.13, 0, 0.055); s.bezierCurveTo(0.11, 0.13, 0.17, 0.0, 0, -0.1);
    return gruppe(teil(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), stoff(0xe0344e, 0.35, 0.1)));
  });
  g.position.set(0, 1.02 + 0.02 * w, -0.16); zeige(g, fenster(u, 0.8, 2.9, 0.3) * (1 + 0.08 * sin(t * 9)));
  kopf(p, 0.1 * k, 0, -0.1 * w * k);
}
function pssst(p, t) {
  const u = takt(t, 3.6), k = fenster(u, 0.2, 2.6, 0.45), s = sin((u - 1.2) * 4) * fenster(u, 1.2, 2.4);
  stand(p, t, { b: 0.12, tief: 0.05 * k }); p.torso.rotation.x -= 0.12 * k; p.torso.rotation.y = 0.35 * s;
  arm(p, 1, weg(HAENGT_R, [0.012, 0.56, -0.22], k), [1, -0.9, -0.2]); arm(p, -1, weg(HAENGT_L, [-0.32, 0.2, -0.3], k), [-1, -0.5, 0.2]);
  kopf(p, 0.04, 0.4 * s, 0);
}
function kullertraenen(p, t) {
  const u = takt(t, 1.3), s = sin(t * 14);
  stand(p, t, { b: 0.1, tief: 0.03, gewicht: 0.008 }); p.torso.rotation.x += 0.14 + 0.02 * s;
  arm(p, 1, [0.085 + 0.025 * sin(t * 7), 0.6, -0.18], [1, -0.9, -0.2]); arm(p, -1, [-0.085 - 0.025 * sin(t * 7), 0.6, -0.18], [-1, -0.9, -0.2]);
  const g = requisite(p, p.head, 'traenen', () => gruppe(...[-1, 1, -1, 1].map(() => teil(kugel(0.018, 8), stoff(0x66c4ff, 0.15, 0, { emissive: 0x1a5a90 })))));
  g.children.forEach((m, i) => { const x = i % 2 ? 1 : -1, v = takt(u + i * 0.33, 1.3) / 1.3; m.position.set(x * (0.09 + 0.3 * v), 0.14 + 0.16 * v - 0.55 * v * v, -0.16 - 0.06 * v); zeige(m, ab(v, 0, 0.1) * (1 - ab(v, 0.85, 1))); });
  kopf(p, -0.3 + 0.03 * s, 0.08 * sin(t * 2), 0);
}
function gaehnen(p, t) {
  const u = takt(t, 6), k = fenster(u, 0.6, 3.6, 1.0), h = fenster(u, 4.3, 5.2, 0.4);
  stand(p, t, { b: 0.14 }); p.torso.rotation.x += 0.16 * k - 0.04 * h;
  arm(p, 1, weg(weg(HAENGT_R, [0.42, 0.78, 0.06], k), [0.02, 0.55, -0.23], h), [1, -0.5, -0.2]); arm(p, -1, weg(HAENGT_L, [-0.42, 0.78, 0.06], k), [-1, -0.2, -0.2]);
  kopf(p, 0.34 * k + 0.08 * h, 0, 0.12 * sin(t));
}
function grueblerin(p, t) {
  const u = takt(t, 6), idee = fenster(u, 3.8, 5.2, 0.3);
  stand(p, t, { b: 0.16, vorR: 0.08 });
  arm(p, -1, [0.08, 0.16, -0.22], [-1, -0.6, -0.2]);
  arm(p, 1, weg([0.05, 0.5, -0.23], [0.3, 0.83, -0.16], idee), [1, -0.8, -0.2]);
  const g = requisite(p, p.head, 'birne', () => gruppe(teil(kugel(0.075), stoff(0xffe27a, 0.2, 0, { emissive: 0xc89a20 })), teil(zyl(0.035, 0.03, 0.06), stoff(0x8a9098, 0.35, 0.8), 0, -0.085, 0)));
  g.position.set(0, 0.46 + 0.015 * sin(t * 5), 0); zeige(g, idee);
  kopf(p, misch(-0.05, 0.12, idee), misch(0.24 * sin(t * 0.9), 0, idee), 0.14 * (1 - idee));
}
function dudaoben(p, t) {
  const u = takt(t, 3), k = fenster(u, 0.15, 2.2, 0.35), s = abs(sin(u * 7)) * fenster(u, 0.6, 1.9);
  stand(p, t, { b: 0.2, vorR: 0.1, vorL: -0.08 }); p.torso.rotation.y = 0.2 * k; p.torso.rotation.x -= 0.08 * k;
  arm(p, 1, weg(HAENGT_R, [0.18, 0.44 + 0.02 * s, -0.42 - 0.05 * s], k), [1, -0.6, 0]); arm(p, -1, weg(HAENGT_L, HUEFTE_L, k), RAUS_L);
  kopf(p, -0.04, -0.1 * k, 0.08 * k);
}
function lachkrampf(p, t) {
  const s = abs(sin(t * 8)), u = takt(t, 4), vor = fenster(u, 1.6, 3.2, 0.7);
  stand(p, t, { b: 0.19, tief: 0.02 + 0.06 * vor + 0.012 * s }); p.torso.rotation.x = misch(0.18, -0.42, vor) + 0.04 * s;
  arm(p, -1, [-0.06, 0.1, -0.21], [-1, -0.4, 0.2]); arm(p, 1, weg([0.09, 0.14, -0.21], [0.2, -0.16, -0.3], vor * (0.6 + 0.4 * s)), [1, -0.4, 0.2]);
  kopf(p, misch(0.32, -0.1, vor) + 0.05 * s, 0.1 * sin(t * 2.3), 0);
}
function winkekatze(p, t) {
  const w = sin(t * 5);
  stand(p, t, { b: 0.11, tief: 0.02 + 0.012 * abs(w) }); p.torso.rotation.z += 0.05 * sin(t * 2.5);
  arm(p, 1, [0.25, 0.64 + 0.05 * w, -0.2 - 0.07 * w], [1, -0.8, 0]); p.palmR.rotation.x = 0.7 * w;
  arm(p, -1, [-0.1, 0.22, -0.24], [-1, -0.7, 0]); kopf(p, 0, 0, 0.17 * sin(t * 2.5));
}

// ---------- Tänze und Sport ----------
function lufttrommler(p, t) {
  const w = t * 9, r = max(0, sin(w)), l = max(0, -sin(w)), u = takt(t, 5), fill = fenster(u, 3.6, 4.6, 0.3);
  stand(p, t, { b: 0.22, tief: 0.09 + 0.02 * abs(sin(w)) }); p.torso.rotation.x -= 0.1;
  const x = 0.2 + 0.2 * fill * sin(t * 4);
  arm(p, 1, [x, 0.14 + 0.16 * r, -0.36], [1, -0.6, 0.3]); arm(p, -1, [-0.2 + 0.12 * fill * sin(t * 4), 0.14 + 0.16 * l, -0.36], [-1, -0.6, 0.3]);
  for (const [s, hand, hub] of [[1, x, r], [-1, -0.2 + 0.12 * fill * sin(t * 4), l]]) {
    const g = requisite(p, p.torso, 'stock' + s, () => gruppe(teil(zyl(0.008, 0.012, 0.3, 8), stoff(0xd9b27a, 0.6), 0, 0, -0.14, PI / 2, 0, 0)));
    g.position.set(hand, 0.14 + 0.16 * hub, -0.38); g.rotation.x = -0.25 + 0.7 * hub;
  }
  kopf(p, -0.1 * abs(sin(w)) + 0.02, 0.2 * sin(t * 1.1), 0);
}
function taktstock(p, t) {
  const w = t * 3.4, u = takt(t, 7), gross = fenster(u, 4.2, 6.2, 0.8);
  stand(p, t, { b: 0.11 }); p.torso.rotation.x -= 0.03 + 0.05 * gross; p.torso.rotation.y = 0.18 * sin(w * 0.5);
  const r = [0.3 + 0.1 * sin(w), 0.42 + 0.1 * abs(cos(w)) + 0.26 * gross, -0.3];
  arm(p, 1, r); arm(p, -1, [-0.3 - 0.1 * sin(w + 1), 0.3 + 0.07 * sin(w * 2) + 0.36 * gross, -0.28], [-1, -0.6, 0.2]);
  const g = requisite(p, p.torso, 'taktstock', () => gruppe(teil(zyl(0.003, 0.007, 0.32, 8), stoff(0xf4f0e4, 0.5), 0, 0.16, 0)));
  g.position.set(r[0], r[1], r[2] - 0.02); g.rotation.set(-0.7 + 0.3 * sin(w * 2), 0, -0.4 * sin(w));
  kopf(p, 0.08 * gross - 0.04 * abs(sin(w)), 0.2 * sin(w * 0.5), 0.06 * sin(w));
}
function schattenboxen(p, t) {
  const w = t * 7, r = max(0, sin(w)) ** 3, l = max(0, -sin(w)) ** 3;
  stand(p, t, { b: 0.2, tief: 0.08 + 0.015 * abs(sin(w)), vorR: 0.13, vorL: -0.13 }); p.torso.rotation.y = 0.28 * (r - l); p.torso.rotation.x -= 0.14;
  arm(p, 1, weg([0.13, 0.46, -0.22], [0.05, 0.46, -0.47], r), [1, -0.9, 0]); arm(p, -1, weg([-0.13, 0.46, -0.22], [-0.05, 0.46, -0.47], l), [-1, -0.9, 0]);
  for (const [s, hand] of [[1, p.palmR], [-1, p.palmL]]) requisite(p, hand, 'box' + s, () => gruppe(teil(kugel(0.075), stoff(0xc4262c, 0.45), 0, -0.03, 0)));
  kopf(p, -0.06, -0.2 * (r - l), 0);
}
function trockenschwimmen(p, t) {
  const u = takt(t, 8), ruecken = fenster(u, 4, 7.4, 0.6), w = t * 4.4;
  stand(p, t, { b: 0.13, tief: 0.05 + 0.02 * sin(w * 2) }); p.torso.rotation.x = -0.3 + 0.45 * ruecken; p.torso.rotation.y = 0.22 * sin(w);
  for (const s of [1, -1]) { const a = w + (s > 0 ? 0 : PI); arm(p, s, [s * (0.24 + 0.06 * sin(a)), 0.45 + 0.34 * sin(a), -0.08 - 0.3 * cos(a)], [s, -0.3, 0.1]); }
  kopf(p, 0.18, 0.3 * sin(w) * (1 - ruecken), 0);
}
function schutzmann(p, t) {
  const u = takt(t, 6), a = fenster(u, 0.2, 1.8, 0.5), b = fenster(u, 2.2, 3.8, 0.5), c = fenster(u, 4.2, 5.6, 0.5);
  stand(p, t, { b: 0.1, gewicht: 0.005 }); p.torso.rotation.y = 0.45 * a - 0.45 * b;
  arm(p, 1, weg(weg(weg(HAENGT_R, [0.7, 0.4, 0], a), [0.3, 0.34, -0.3], b), [0.24, 0.52 + 0.1 * sin(t * 8), -0.38], c), [1, -0.6, 0]);
  arm(p, -1, weg(weg(HAENGT_L, [-0.3, 0.6, -0.34], a), [-0.7, 0.4, 0], b), [-1, -0.6, 0]);
  requisite(p, p.head, 'muetze', () => gruppe(teil(zyl(0.15, 0.135, 0.07, 20), stoff(0x1c2a52, 0.8), 0, 0.27, 0), teil(zyl(0.17, 0.17, 0.012, 20), stoff(0x10141f, 0.4), 0, 0.235, -0.02), teil(kugel(0.022, 8), stoff(0xe8c050, 0.3, 0.9), 0, 0.27, -0.145)));
  kopf(p, 0.02, 0.5 * a - 0.5 * b, 0);
}
function gockel(p, t) {
  const w = t * 8, s = sin(w), u = takt(t, 4), kraeh = fenster(u, 2.6, 3.5, 0.3);
  stand(p, t, { b: 0.18, tief: 0.11 - 0.05 * kraeh + 0.012 * abs(s) }); p.torso.rotation.x = -0.22 + 0.36 * kraeh;
  beide(p, [0.2 + 0.09 * max(0, s) * (1 - kraeh) + 0.18 * kraeh, 0.2 + 0.12 * max(0, s) + 0.1 * kraeh, -0.04], [1, 0.1, 0.5]);
  kopf(p, 0.12 * sin(w * 0.5) * (1 - kraeh) + 0.35 * kraeh, 0, 0.1 * sin(t * 2));
}
function wellenreiter(p, t) {
  const w = t * 2.1, s = sin(w);
  stand(p, t, { b: 0.27, tief: 0.16 + 0.05 * sin(w * 2), vorR: -0.1, vorL: 0.14 }); p.torso.rotation.x = -0.24 + 0.06 * cos(w * 2); p.torso.rotation.z = 0.16 * s; p.torso.rotation.y = 0.45;
  arm(p, 1, [0.55, 0.36 - 0.18 * s, 0.1], [0.3, -1, 0.3]); arm(p, -1, [-0.45, 0.36 + 0.18 * s, -0.28], [-0.3, -1, 0.3]);
  const g = requisite(p, wurzel(p), 'brett', () => { const m = teil(kugel(0.5, 24), stoff(0x2fa8d8, 0.35), 0, 0, 0); m.scale.set(0.5, 0.06, 1.7); const n = teil(quader(0.07, 0.012, 1.55), stoff(0xf4f4f4, 0.4), 0, 0.028, 0); return gruppe(m, n); });
  g.position.set(0, 0.032, 0); g.rotation.set(0, PI / 2 + 0.42, 0); kopf(p, 0.14, -0.45, -0.1 * s);
}
function armwelle(p, t) {
  const w = t * 3.6, h = (v) => 0.4 + 0.11 * sin(w - v);
  stand(p, t, { b: 0.16, tief: 0.02 + 0.02 * sin(w) }); p.torso.rotation.z += 0.07 * sin(w - 1.5); p.hips.position.x = 0.03 * sin(w - 1.5);
  arm(p, -1, [-0.66, h(0), -0.08], [0, -sin(w - 0.7), 0.3]); arm(p, 1, [0.66, h(2.6), -0.08], [0, -sin(w - 1.9), 0.3]);
  p.palmL.rotation.z = 0.6 * sin(w + 0.6); p.palmR.rotation.z = -0.6 * sin(w - 3.2);
  kopf(p, 0, 0, 0.14 * sin(w - 1.3));
}
function kniebeugen(p, t) {
  const u = takt(t, 2.2) / 2.2, k = (1 - cos(u * TAU)) / 2;
  stand(p, t, { b: 0.2, tief: 0.3 * k, gewicht: 0 }); p.torso.rotation.x = -0.42 * k; p.hips.position.z = 0.13 * k;
  beide(p, weg(HUEFTE_R, [0.2, 0.4, -0.48], k), weg(RAUS_R, [1, -1, 0], k)); kopf(p, 0.14 * k, 0, 0);
}
function hampelfrosch(p, t) {
  const P = 1.5, u = takt(t, P) / P, hoch = u > 0.45 ? sin(PI * (u - 0.45) / 0.55) : 0, tief = u < 0.45 ? sin(PI * u / 0.45) : 0, h = 0.28 * hoch;
  stand(p, t, { b: 0.2, tief: 0.28 * tief, gewicht: 0 }); p.hips.position.y += h; p.torso.rotation.x = -0.4 * tief;
  bein(p, -1, -0.2 - 0.06 * hoch, 0, h * 0.8, -0.6 * hoch); bein(p, 1, 0.2 + 0.06 * hoch, 0, h * 0.8, -0.6 * hoch);
  beide(p, weg(weg(HAENGT_R, [0.2, -0.05, -0.3], tief), [0.4, 0.82, -0.05], hoch), [1, -0.4, 0.1]); kopf(p, 0.14 * hoch + 0.1 * tief, 0, 0);
}
function sternzeiger(p, t) {
  const w = t * PI * 2.0, k = (1 - cos(w)) / 2, u = takt(t, 8), seite = fenster(u, 4, 7.5, 0.5);
  stand(p, t, { b: 0.2, tief: 0.03 + 0.03 * abs(sin(w)) }); p.hips.position.x = 0.06 * sin(w * 0.5 + 0.6) + 0.02 * sin(w); p.torso.rotation.z = -0.1 * (k - 0.5);
  const oben = [0.5, 0.74, -0.14], unten = [-0.1, 0.06, -0.25];
  arm(p, 1, weg(weg(unten, oben, k), HUEFTE_R, seite), weg([1, -0.6, -0.1], RAUS_R, seite));
  arm(p, -1, weg(HUEFTE_L, spiegel(weg(unten, oben, k)), seite), weg(RAUS_L, [-1, -0.6, -0.1], seite));
  kopf(p, 0.24 * (k - 0.4), 0.4 * k * (1 - 2 * seite), 0);
}
function hulareifen(p, t) {
  const w = t * 7;
  stand(p, t, { b: 0.16, tief: 0.04, gewicht: 0 }); p.hips.position.x = 0.075 * cos(w); p.hips.position.z = 0.06 * sin(w); p.torso.rotation.z = 0.09 * cos(w); p.torso.rotation.x = -0.09 * sin(w);
  beide(p, [0.44, 0.52 + 0.02 * sin(w * 2), -0.1], [0.4, -1, 0.2]); handflaeche(p, 0, 0, 0.8);
  const g = requisite(p, wurzel(p), 'reifen', () => gruppe(...[0, 1, 2, 3, 4, 5].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 8, TAU / 6), stoff(i % 2 ? 0xf2f2f2 : 0xe8407a, 0.4)); m.rotation.z = i * TAU / 6; return m; })));
  g.position.set(0.14 * cos(w + 1.2), 0.93 + 0.04 * sin(w), 0.13 * sin(w + 1.2)); g.rotation.set(PI / 2 + 0.16 * sin(w), 0.16 * cos(w), w * 0.6);
  kopf(p, 0, 0.1 * sin(t * 1.3), 0);
}

// ---------- Mit Requisiten ----------
function selfie(p, t) {
  const u = takt(t, 5), a = fenster(u, 0.3, 2.3, 0.5), b = fenster(u, 2.6, 4.6, 0.5);
  stand(p, t, { b: 0.13, vorR: 0.08 }); p.torso.rotation.z += 0.08 * a - 0.06 * b; p.torso.rotation.y = -0.1;
  const hand = weg([0.24, 0.3, -0.34], [0.34, 0.66, -0.34], max(a, b));
  arm(p, 1, hand, [1, -0.7, 0]); arm(p, -1, weg(weg(HAENGT_L, [-0.13, 0.56, -0.24], a), HUEFTE_L, b), [-1, -0.6, 0]);
  const g = requisite(p, p.torso, 'handy', () => gruppe(teil(quader(0.085, 0.165, 0.014), stoff(0x14161c, 0.25, 0.4)), teil(quader(0.074, 0.15, 0.002), stoff(0x86d4ff, 0.2, 0, { emissive: 0x2a5a80 }), 0, 0, 0.009), teil(kugel(0.007, 8), stoff(0x303844, 0.1, 0.8), 0.022, 0.06, -0.01)));
  g.position.set(hand[0], hand[1] + 0.07, hand[2] - 0.02); g.rotation.set(0.1, -0.35, 0);
  const blitz = requisite(p, p.torso, 'blitz', () => gruppe(teil(kugel(0.05, 10), stoff(0xffffff, 0.2, 0, { emissive: 0xffffff, transparent: true, opacity: 0.85 }))));
  blitz.position.set(hand[0] + 0.02, hand[1] + 0.13, hand[2] - 0.05); zeige(blitz, fenster(u, 1.5, 1.65, 0.1) + fenster(u, 3.8, 3.95, 0.1));
  kopf(p, 0.08, -0.34, 0.14 * a - 0.12 * b);
}
function kaffeeklatsch(p, t) {
  const u = takt(t, 5.5), trink = fenster(u, 1.4, 3.0, 0.6);
  stand(p, t, { b: 0.12, vorL: 0.09 }); p.torso.rotation.x += 0.07 * trink;
  const hand = weg([0.17, 0.2, -0.3], [0.045, 0.52, -0.27], trink);
  arm(p, 1, hand, [1, -0.8, 0]); arm(p, -1, HUEFTE_L, RAUS_L);
  const g = requisite(p, p.torso, 'tasse', () => gruppe(teil(zyl(0.045, 0.038, 0.09, 18, true), stoff(0xf0ece2, 0.35, 0, { side: THREE.DoubleSide })), teil(zyl(0.043, 0.043, 0.004, 18), stoff(0x4a2a14, 0.3), 0, 0.028, 0), teil(zyl(0.038, 0.038, 0.006, 18), stoff(0xf0ece2, 0.35), 0, -0.043, 0),
    teil(ring(0.026, 0.008, 14), stoff(0xf0ece2, 0.35), 0.055, 0, 0), ...[0, 1, 2].map(() => teil(kugel(0.014, 8), stoff(0xffffff, 1, 0, { transparent: true, opacity: 0.35 })))));
  g.position.set(hand[0], hand[1] + 0.03, hand[2] - 0.035); g.rotation.x = 0.7 * trink;
  g.children.slice(4).forEach((m, i) => { const v = takt(t * 0.6 + i / 3, 1); m.position.set(0.012 * sin(t * 3 + i * 2), 0.06 + 0.14 * v, 0); zeige(m, sin(PI * v) * (1 - trink)); });
  kopf(p, 0.24 * trink - 0.02, 0.15 * sin(t * 0.7) * (1 - trink), 0);
}
function angeln(p, t) {
  const u = takt(t, 7), wurf = fenster(u, 0.2, 0.9, 0.35), biss = fenster(u, 4.6, 6.2, 0.35), r = sin(t * 18) * biss;
  stand(p, t, { b: 0.19, vorR: -0.06, vorL: 0.1 }); p.torso.rotation.x = -0.04 + 0.14 * wurf + 0.2 * biss + 0.03 * r;
  const hand = weg(weg([0.08, 0.17, -0.3], [0.16, 0.6, -0.1], wurf), [0.09, 0.32, -0.22], biss);
  arm(p, 1, hand, [1, -0.7, 0]); arm(p, -1, [hand[0] - 0.13, hand[1] - 0.07, hand[2] - 0.02], [-1, -0.7, 0]);
  const g = requisite(p, p.torso, 'angel', () => gruppe(teil(zyl(0.006, 0.014, 1.2, 8), stoff(0x8a5a30, 0.55), 0, 0.5, 0), teil(zyl(0.0015, 0.0015, 0.8, 5), stoff(0xd8e0e8, 0.3), 0, 0.75, -0.1875, 0.49, 0, 0), teil(kugel(0.028, 10), stoff(0xd8382c, 0.4), 0, 0.4, -0.375),
    teil(zyl(0.03, 0.03, 0.04, 12), stoff(0x8a9098, 0.3, 0.8), 0.03, 0.02, 0, 0, 0, PI / 2)));
  g.position.set(...hand); g.rotation.x = -0.95 + 1.3 * wurf + 0.35 * biss + 0.05 * r;
  const f = requisite(p, p.torso, 'fisch', () => { const k = teil(kugel(0.08), stoff(0x7ab0c8, 0.35, 0.4)); k.scale.set(0.55, 1.5, 0.8); return gruppe(k, teil(new THREE.ConeGeometry(0.055, 0.09, 4), stoff(0x5a90a8, 0.4), 0, -0.14, 0), teil(kugel(0.012, 8), stoff(0x101014, 0.3), 0.04, 0.07, -0.03)); });
  f.position.set(0.04, 0.55, -0.62); f.rotation.z = 0.5 * sin(t * 14); zeige(f, fenster(u, 5.0, 6.0, 0.25));
  kopf(p, 0.05 + 0.15 * biss, 0.06 * sin(t * 0.8), 0);
}
function seifenblasen(p, t) {
  const u = takt(t, 4), pust = fenster(u, 0.6, 2.4, 0.5);
  stand(p, t, { b: 0.12 }); p.torso.rotation.x -= 0.04 * pust;
  const hand = weg([0.15, 0.3, -0.3], [0.02, 0.55, -0.27], pust);
  arm(p, 1, hand, [1, -0.9, 0]); arm(p, -1, [-0.14, 0.16, -0.24], [-1, -0.7, 0]);
  const stab = requisite(p, p.torso, 'blasring', () => gruppe(teil(ring(0.03, 0.005, 16), stoff(0xe8407a, 0.4), 0, 0.07, 0), teil(zyl(0.004, 0.004, 0.08, 6), stoff(0xe8407a, 0.4))));
  stab.position.set(hand[0], hand[1], hand[2] - 0.03);
  const g = requisite(p, p.torso, 'blasen', () => gruppe(...Array.from({ length: 9 }, (_, i) => teil(kugel(0.03 + 0.008 * (i % 4)), stoff([0x9adcff, 0xffc4ec, 0xd4ffc4][i % 3], 0.05, 0.3, { transparent: true, opacity: 0.45 })))));
  g.children.forEach((m, i) => { const v = takt(t * 0.32 + i / 9, 1); m.position.set(0.02 + (sin(i * 2.6) * 0.45) * v + 0.03 * sin(t * 2 + i), 0.62 + (0.15 + 0.35 * abs(cos(i * 1.7))) * v, -0.3 - 0.55 * v); zeige(m, ab(v, 0, 0.12) * (1 - ab(v, 0.9, 1))); });
  kopf(p, -0.03 * pust, 0.15 * sin(t * 0.9) * (1 - pust), 0);
}
function jongleur(p, t) {
  const P = 1.5, w = t * TAU / (P / 3);
  stand(p, t, { b: 0.17, tief: 0.03 + 0.012 * sin(w) });
  arm(p, 1, [0.17 + 0.05 * cos(w * 0.5), 0.17 + 0.04 * sin(w), -0.34], [1, -0.5, 0.3]); arm(p, -1, [-0.17 - 0.05 * cos(w * 0.5), 0.17 - 0.04 * sin(w), -0.34], [-1, -0.5, 0.3]);
  const g = requisite(p, p.torso, 'baelle', () => gruppe(...[0xe8403c, 0xf2c030, 0x3c8ce8].map((f) => teil(kugel(0.045), stoff(f, 0.4)))));
  // Jeder Ball fliegt in einem Bogen von Hand zu Hand (abwechselnd hin und zurück)
  g.children.forEach((m, i) => { const v = takt(t / P + i / 3, 2), hin = v < 1, x = hin ? v : v - 1; m.position.set((hin ? 1 : -1) * misch(0.17, -0.17, x), 0.21 + 0.62 * 4 * x * (1 - x), -0.36); });
  kopf(p, 0.14 + 0.05 * sin(w), 0.12 * sin(t * TAU / P), 0);
}
function hantel(p, t) {
  const u = takt(t, 6), brust = fenster(u, 1.0, 4.8, 0.6), hoch = fenster(u, 2.4, 4.4, 0.6), z = sin(t * 24) * 0.008 * hoch;
  const unten = 1 - brust;
  stand(p, t, { b: 0.24, tief: 0.04 + 0.22 * unten * fenster(u, 0.1, 0.8, 0.6) + 0.2 * unten * fenster(u, 5.0, 5.5, 0.4), gewicht: 0 });
  p.torso.rotation.x = -0.45 * unten * (fenster(u, 0.1, 0.8, 0.6) + fenster(u, 5.0, 5.5, 0.4)); p.hips.position.z = -0.4 * p.torso.rotation.x * 0.25;
  const hand = weg(weg([0.29, -0.06, -0.24], [0.29, 0.42, -0.24], brust), [0.29, 0.86, -0.04], hoch);
  beide(p, [hand[0], hand[1] + z, hand[2]], [1, -0.7, 0.2]);
  const g = requisite(p, p.torso, 'hantel', () => gruppe(teil(zyl(0.017, 0.017, 1.15, 10), stoff(0x9aa0a8, 0.25, 0.9), 0, 0, 0, 0, 0, PI / 2),
    ...[-1, 1].flatMap((s) => [teil(zyl(0.13, 0.13, 0.05, 24), stoff(0x1c1e24, 0.6, 0.3), s * 0.48, 0, 0, 0, 0, PI / 2), teil(zyl(0.1, 0.1, 0.045, 24), stoff(0xc4262c, 0.5), s * 0.54, 0, 0, 0, 0, PI / 2)])));
  g.position.set(0, hand[1] + z, hand[2]);
  kopf(p, 0.06 + 0.1 * hoch, 0, 0.04 * z * 100);
}
function pfannkuchen(p, t) {
  const u = takt(t, 2.6), schwung = fenster(u, 0.3, 0.55, 0.25), v = Math.min(1, max(0, (u - 0.55) / 1.3));
  stand(p, t, { b: 0.16, tief: 0.03 + 0.05 * fenster(u, 0.05, 0.35, 0.25) });
  const hand = [0.2, 0.12 + 0.14 * schwung, -0.33];
  arm(p, 1, hand, [1, -0.6, 0.2]); arm(p, -1, HUEFTE_L, RAUS_L);
  const g = requisite(p, p.torso, 'pfanne', () => gruppe(teil(zyl(0.13, 0.11, 0.025, 24), stoff(0x2a2c32, 0.35, 0.7), 0, 0, -0.17), teil(quader(0.025, 0.018, 0.14), stoff(0x16181c, 0.6), 0, 0, 0)));
  g.position.set(hand[0], hand[1] + 0.01, hand[2] - 0.02); g.rotation.x = 0.35 * schwung - 0.05;
  const k = requisite(p, p.torso, 'kuchen', () => gruppe(teil(zyl(0.095, 0.095, 0.018, 24), stoff(0xd89a48, 0.8))));
  const oben = 4 * v * (1 - v);
  k.position.set(hand[0], hand[1] + 0.035 + 0.62 * oben, -0.52 + 0.02 * oben); k.rotation.x = v >= 1 ? 0 : v * TAU * 2 + 0.35 * schwung * (1 - ab(v, 0, 0.15));
  kopf(p, -0.1 + 0.38 * oben, 0.04, 0);
}
function zauberei(p, t) {
  const u = takt(t, 5), wirbel = fenster(u, 0.3, 2.4, 0.5), da = fenster(u, 2.6, 4.4, 0.3);
  stand(p, t, { b: 0.16, vorR: 0.08, tief: 0.02 }); p.torso.rotation.y = 0.12 * wirbel;
  const a = t * 9, hand = weg([0.24, 0.24, -0.34], [0.14 + 0.09 * cos(a), 0.44 + 0.09 * sin(a), -0.4], wirbel);
  arm(p, 1, weg(hand, [0.42, 0.62, -0.18], da), [1, -0.7, 0]); arm(p, -1, weg([-0.22, 0.24, -0.32], [-0.45, 0.5, -0.18], da), [-1, -0.7, 0]);
  const stab = requisite(p, p.palmR, 'zauberstab', () => gruppe(teil(zyl(0.007, 0.01, 0.28, 8), stoff(0x1a1420, 0.5), 0, 0.02, -0.13, PI / 2, 0, 0), teil(kugel(0.02, 10), stoff(0xfff0a0, 0.2, 0, { emissive: 0xc8a020 }), 0, 0.02, -0.28)));
  stab.rotation.x = 0.4 + 0.3 * wirbel;
  const hase = requisite(p, p.torso, 'hut', () => gruppe(teil(zyl(0.085, 0.085, 0.14, 20), stoff(0x14121a, 0.7), 0, 0, 0), teil(zyl(0.13, 0.13, 0.012, 24), stoff(0x14121a, 0.7), 0, 0.075, 0), teil(kugel(0.065), stoff(0xf4f2ee, 0.9), 0, 0.13, 0),
    teil(kugel(0.03, 10), stoff(0xf4f2ee, 0.9), -0.03, 0.22, 0), teil(kugel(0.03, 10), stoff(0xf4f2ee, 0.9), 0.03, 0.22, 0), teil(kugel(0.009, 6), stoff(0x14121a, 0.4), -0.025, 0.14, -0.06), teil(kugel(0.009, 6), stoff(0x14121a, 0.4), 0.025, 0.14, -0.06)));
  hase.position.set(-0.02, 0.2, -0.5); zeige(hase, da);
  kopf(p, -0.08 * wirbel + 0.08 * da, 0.1 * sin(t * 2), 0.08 * da);
}

export const EMOTES = [
  { id: 'daumen-hoch', name: 'Doppeldaumen', rarity: 'common', desc: 'Zwei Daumen hoch. Läuft.', pose: daumenhoch },
  { id: 'fremdscham', name: 'Hand vorm Gesicht', rarity: 'common', desc: 'Dazu fällt einem nichts mehr ein.', pose: fremdscham },
  { id: 'keine-ahnung', name: 'Keine Ahnung', rarity: 'common', desc: 'Schultern hoch, Hände auf: Woher soll man das wissen?', pose: keineahnung },
  { id: 'verbeugung', name: 'Vorhang zu', rarity: 'uncommon', desc: 'Eine Verbeugung, als hätte das Theater getobt.', pose: verbeugung },
  { id: 'herzhaende', name: 'Herzchen für alle', rarity: 'rare', desc: 'Hände hoch zum Herz. Auch für den Gegner.', pose: herzhaende },
  { id: 'pssst', name: 'Pssst!', rarity: 'common', desc: 'Leise. Irgendwo schleicht jemand.', pose: pssst },
  { id: 'kullertraenen', name: 'Kullertränen', rarity: 'rare', desc: 'Buhuhu. Ganz schlimm. Wirklich.', pose: kullertraenen },
  { id: 'gaehnen', name: 'Mittagstief', rarity: 'common', desc: 'Strecken, gähnen, weiterkämpfen. Vielleicht.', pose: gaehnen },
  { id: 'geistesblitz', name: 'Geistesblitz', rarity: 'rare', desc: 'Lange grübeln, dann geht ein Licht auf.', pose: grueblerin },
  { id: 'du-da', name: 'Du da!', rarity: 'common', desc: 'Ja, genau du.', pose: dudaoben },
  { id: 'lachkrampf', name: 'Lachkrampf', rarity: 'uncommon', desc: 'Der Bauch tut schon weh.', pose: lachkrampf },
  { id: 'winkekatze', name: 'Winkekatze', rarity: 'uncommon', desc: 'Bringt Glück. Angeblich.', pose: winkekatze },
  { id: 'lufttrommler', name: 'Lufttrommler', rarity: 'rare', desc: 'Schlagzeug ohne Schlagzeug, Nachbarn dankbar.', pose: lufttrommler },
  { id: 'taktstock', name: 'Herr Kapellmeister', rarity: 'rare', desc: 'Das Orchester spielt nur im Kopf, dafür perfekt.', pose: taktstock },
  { id: 'schattenboxen', name: 'Schattenboxen', rarity: 'rare', desc: 'Der Schatten hat keine Chance.', pose: schattenboxen },
  { id: 'trockenschwimmen', name: 'Trockenschwimmen', rarity: 'uncommon', desc: 'Kraulen ohne Wasser, mit Seepferdchen-Abzeichen.', pose: trockenschwimmen },
  { id: 'schutzmann', name: 'Verkehrsregler', rarity: 'uncommon', desc: 'Links, rechts, stopp. Keiner hält sich dran.', pose: schutzmann },
  { id: 'gockel', name: 'Stolzer Gockel', rarity: 'uncommon', desc: 'Flügel schlagen, Brust raus, Kikeriki.', pose: gockel },
  { id: 'wellenreiter', name: 'Wellenreiter', rarity: 'epic', desc: 'Surfen geht auch auf dem Trockenen.', pose: wellenreiter },
  { id: 'armwelle', name: 'Durchlaufwelle', rarity: 'uncommon', desc: 'Von links rein, rechts wieder raus.', pose: armwelle },
  { id: 'kniebeugen', name: 'Beintag', rarity: 'common', desc: 'Nie den Beintag auslassen.', pose: kniebeugen },
  { id: 'froschsprung', name: 'Froschhüpfer', rarity: 'uncommon', desc: 'Tief runter, hoch raus. Quak.', pose: hampelfrosch },
  { id: 'sternzeiger', name: 'Kugelblitz-Disko', rarity: 'rare', desc: 'Zur Decke, zum Boden, zur Decke.', pose: sternzeiger },
  { id: 'hulareifen', name: 'Reifenschwung', rarity: 'rare', desc: 'Solange die Hüfte kreist, fällt nichts.', pose: hulareifen },
  { id: 'selfie', name: 'Beweisfoto', rarity: 'rare', desc: 'Ohne Foto ist es nie passiert.', pose: selfie },
  { id: 'kaffeeklatsch', name: 'Kaffeepause', rarity: 'uncommon', desc: 'Erst der Kaffee, dann die Zone.', pose: kaffeeklatsch },
  { id: 'angeln', name: 'Petri Heil', rarity: 'epic', desc: 'Auswerfen, warten, staunen.', pose: angeln },
  { id: 'seifenblasen', name: 'Seifenblasen', rarity: 'rare', desc: 'Pusten statt ballern.', pose: seifenblasen },
  { id: 'jongleur', name: 'Drei Bälle', rarity: 'epic', desc: 'Keiner fällt runter. Fast nie.', pose: jongleur },
  { id: 'gewichtheben', name: 'Reißen und Stoßen', rarity: 'epic', desc: 'Schwere Scheiben, zittrige Arme, große Geste.', pose: hantel },
  { id: 'pfannenwender', name: 'Pfannkuchensalto', rarity: 'epic', desc: 'Doppelter Salto, saubere Landung.', pose: pfannkuchen },
  { id: 'zylindertrick', name: 'Kaninchentrick', rarity: 'legendary', desc: 'Simsalabim, ein Hase im Hut.', pose: zauberei },
];
