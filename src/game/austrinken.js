// Wodkaflasche ansehen: Etikett zeigen, Kappe mit den Zähnen abziehen und ausspucken, die Flasche leer trinken, die leere wegwerfen und eine neue ziehen.
// AUSTRINKEN = Ablauf für ansehen.js, createFlasche() = Inhalt und Kappe in der Ich-Ansicht. Rein zur Anzeige, niemand wird im Spiel betrunken.
import * as THREE from 'three';
import { spur, lies } from './ansehen.js';
import { pegel, pegelFuer, OEFFNUNG } from '../weapons/flasche.js';

const PI = Math.PI, U = 2 * PI, { sin, cos, min, max, exp } = Math;
const _h = new THREE.Quaternion(), SEIT = 0.05, ROLL = -0.8;
const VOLL = 0.93; // Rest ist Luft, sonst sähe man keine Oberfläche
const MUND = [0.01, -0.13, -0.115];
const _b = new THREE.Quaternion(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _r = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
/** Stützpunkt mit der Öffnung am Mund: grad = Steigung der Flasche vom Mund zum Boden, seit = Boden nach rechts gedreht, roll = Faust um den Flaschenhals gedreht, weg = Abstand vom Mund in m. */
function amMund(t, grad, seit = SEIT, weg = 0, roll = ROLL) {
  _b.setFromEuler(_e.set(grad * PI / 180, -seit, roll, 'YXZ')); const lage = (e) => _e.setFromQuaternion(_q.copy(_b).multiply(_h.setFromAxisAngle(X, -68 * PI / 180 - e)), 'YXZ');
  let kipp = 0; if (lage(0).x < -0.6) { let u = -2, o = 0; for (let i = 0; i < 40; i++) { kipp = (u + o) / 2; if (lage(kipp).x < -0.6) o = kipp; else u = kipp; } lage(kipp); } // egoWaffe neigt den Arm höchstens um 0,6, den Rest macht das Handgelenk
  _r.set(0, 0, -0.124).applyQuaternion(_b); return [t, _e.x + kipp + 0.4, _e.y - 0.345, _e.z - 0.27, MUND[0] + _r.x - 0.105, MUND[1] + _r.y + 0.115 - weg * 0.6, MUND[2] + _r.z + 0.28 - weg];
}
const SCHLUCK = [2.75, 3.15, 3.55, 3.95, 4.35, 4.75, 5.15, 5.55]; // Zeitpunkte
const NEU = 7.35; // da ist die Hand unten aus dem Bild: leere Flasche weg, volle her

export const AUSTRINKEN = { d: 8.3, flasche: 1,
  lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.2, -0.2, -0.2, -0.09, 0.09, -0.02], [0.75, 0.74, -0.3, -0.27, -0.06, 0.2, -0.12], [1.3, 0.82, -0.42, -0.25, -0.06, 0.205, -0.1], [1.6, 0.3, -0.35, -0.27, -0.08, 0.13, 0],
    amMund(1.95, 34), amMund(2.08, 28), amMund(2.2, 42, 0.15, 0.06), amMund(2.4, 32, 0.1, 0.03),
    ...SCHLUCK.flatMap((t, i) => [amMund(t - 0.12, 26 + i * 6), amMund(t + 0.1, 31 + i * 6)]),
    amMund(5.85, 76), [6.3, 0.2, -0.1, -0.2, -0.05, 0.13, -0.1], [6.62, 0.24, -0.2, -0.2, -0.05, 0.135, -0.1], [6.72, 0.12, -0.2, -0.2, -0.05, 0.1, -0.1], [6.82, 0.24, -0.2, -0.2, -0.05, 0.135, -0.1], [7, 0.2, -0.2, -0.2, -0.05, 0.12, -0.08],
    [7.3, -0.5, -0.3, -0.3, 0, -0.42, 0], [7.42, -0.5, -0.3, -0.3, 0, -0.42, 0], [7.85, 0.12, 0, 0, -0.02, 0.02, 0], [8.3, 0, 0, 0, 0, 0, 0]],
  ellbogen: [[0.3, 0, 0, 0], [0.7, 0.16, 0.2, -0.2], [1.3, 0.16, 0.2, -0.2], [1.8, 0.2, 0.06, -0.26], [5.7, 0.22, 0.16, -0.26], [6.25, 0.1, 0.1, -0.1], [7, 0.1, 0.1, -0.1], [7.3, 0, 0, 0]], // rechter Ellbogen gegenüber sonst, damit der Arm nicht durchs Gesicht geht
  um: [0, -0.055, 0.02], frei: [[0.2, 0, 0, 0, 0, 0, 0], [0.7, PI, 0, PI, 0, 0, 0], [1.35, PI, 0, PI, 0, 0, 0], [1.9, U, 0, U + 0.8, 0, 0, 0], [5.8, U, 0, U + 0.8, 0, 0, 0], [6.3, U, 0, U, 0, 0, 0]],
  auf: [[0.18, 0], [0.32, 0.7], [0.58, 0.7], [0.72, 0], [1.33, 0], [1.45, 0.7], [1.68, 0.7], [1.82, 0]],
  licht: { farbe: [0.9, 1.05, 1.2], lauf: [[0.75, 0, 0], [0.85, 0.1, 1.2], [1.25, 1, 1.2], [1.35, 1.1, 0]] },
  ton: [[0.3, 'wirbel'], [0.7, 'fang'], [0.9, 'glitzern'], [1.45, 'wirbel'], [1.8, 'fang'], [2.12, 'plopp'], [2.36, 'spucken'], ...SCHLUCK.map(t => [t, 'schluck']), [5.95, 'aah'], [6.45, 'ruelps'], [7.4, 'scherben'], [7.55, 'fang']],
  teilchen: [[2.1, 2.18, 160, 'spritzer'], ...SCHLUCK.slice(0, 7).map(t => [t, t + 0.2, 70, 'perlen']), [6.7, 6.76, 22, 'neige'], [6.95, 7, 22, 'neige']],
  stand: [[2.6, 1], ...SCHLUCK.flatMap((t, i) => [[t, 1 - i / 8], [t + 0.24, 1 - (i + 1) / 8]])],
};
const STAND = spur(AUSTRINKEN.stand), ELLBOGEN = spur(AUSTRINKEN.ellbogen), KAPPE_AB = 2.12, SPUCK = 2.36, FLUG = 0.8;

/** Inhalt und Kappe einer Flasche in der Ich-Ansicht. gruppe = Raum der Kamera, w = Modell. */
export function createFlasche(gruppe, w) {
  const wodka = w.getObjectByName('wodka'), kappe = w.getObjectByName('kappe'), p = pegel(wodka.material), flug = new THREE.Group(), stueck = kappe.clone(true); stueck.position.set(0, 0, 0.007); flug.add(stueck); flug.visible = false; flug.name = 'kappe-flug'; gruppe.add(flug);
  const oben = new THREE.Vector3(), q = new THREE.Quaternion(), ort = new THREE.Vector3(), alt = new THREE.Vector3(), v = new THREE.Vector3(), eins = [0], drei = [0, 0, 0]; let rest = 1, start = 1, lief = false, erst = true;
  const api = {
    /** Füllstand 0…1 (für Tests). */
    get stand() { return rest; },
    neu() { rest = 1; erst = true; },
    ruhe() { flug.visible = false; kappe.visible = true; lief = false; },
    /** Ort für Teilchen, die nicht irgendwo an der Klinge entstehen. */
    ort(art, z) {
      if (art === 'spritzer' || art === 'neige') { z.set(0, 0, -(OEFFNUNG - 2) / 1000).applyMatrix4(kappe.parent.matrixWorld); return true; }
      if (art !== 'perlen') return false; const r = Math.random() * 0.024, a = Math.random() * U; z.set(cos(a) * r, sin(a) * r, -0.02 - Math.random() * 0.1).applyMatrix4(kappe.parent.matrixWorld); return true;
    },
    /** Rechten Ellbogen (Raum der Kamera) beim Ansehen zur Seite nehmen. */
    ellbogen(ans, z) { if (!ans.def.flasche) return; lies(ELLBOGEN, ans.t, drei); z.x += drei[0] * ans.g; z.y += drei[1] * ans.g; z.z += drei[2] * ans.g; },
    update(dt, ans) {
      const an = ans.an && !!ans.def.flasche, t = an && !ans.stopp ? ans.t : -1; if (an && !lief) start = rest; lief = an;
      if (t >= NEU) rest = 1; else if (t >= 0) rest = start * lies(STAND, t, eins)[0]; // bei Abbruch bleibt der Rest in der Flasche
      kappe.visible = !(t >= KAPPE_AB && t < NEU); flug.visible = t >= KAPPE_AB + 0.1 && t < SPUCK + FLUG;
      if (flug.visible) { const s = max(0, t - SPUCK); flug.position.set(-0.004 - s * 0.35, MUND[1] - 0.012 + s * 0.75 - s * s * 2.4, -0.07 - s * 1.5); flug.rotation.set(s * 17, s * 6, 0.4); }
      // Oberfläche: Lot in der Welt, dazu ein gedämpftes Schwappen aus der Bewegung der Flasche
      wodka.updateWorldMatrix(true, false); ort.setFromMatrixPosition(wodka.matrixWorld); const S = p.schwapp.value;
      if (erst || dt <= 0) { alt.copy(ort); v.set(0, 0, 0); S.set(0, 0, 0); erst = false; }
      for (const k of ['x', 'z']) { const a = dt > 0 ? max(-1.2, min(1.2, (ort[k] - alt[k]) / dt * 0.12)) : 0; v[k] += (-S[k] * 160 + (a - S[k]) * 60) * min(dt, 0.03); v[k] *= exp(-dt * 5); S[k] = max(-0.5, min(0.5, S[k] + v[k] * min(dt, 0.03))); } alt.copy(ort);
      oben.set(S.x, 1, S.z).normalize().applyQuaternion(wodka.getWorldQuaternion(q).invert()); p.hoehe.value = pegelFuer(rest * VOLL, oben);
    },
  };
  return api;
}
