// Sitzposen für Fahrzeuge. Die Wurzel der Figur liegt auf der Sitzfläche, Blick nach -Z. Der Fahrer greift per IK an Lenkrad,
// Lenker oder Steuerknüppel; Mitfahrer halten sich fest oder haben die Waffe im Anschlag.
import * as THREE from 'three';
import { posePlayer, armIK, legIK } from './player.js';

const HOCH = new THREE.Vector3(0, 1, 0), qY = new THREE.Quaternion(), qT = new THREE.Quaternion(), ziel = new THREE.Vector3(), POL_L = new THREE.Vector3(-0.7, -1, 0.15), POL_R = new THREE.Vector3(0.7, -1, 0.15);
const HUEFTE = 0.11, GELENK = [0.09, -0.05];
// Neigung des Oberkörpers, Spreizung der Knie und Fußpunkte relativ zur Sitzfläche
const ART = {
  lenkrad: { neigung: 0.1, spreiz: 0.12 }, knueppel: { neigung: 0.02, spreiz: 0.16 }, motorrad: { neigung: -0.3, spreiz: 0.3 },
  sitz: { neigung: 0.1, spreiz: 0.08, fuss: [[-0.12, -0.2, -0.52], [0.12, -0.2, -0.52]] }, sozius: { neigung: -0.1, spreiz: 0.34, fuss: [[-0.21, -0.46, -0.06], [0.21, -0.46, -0.06]] },
  luke: { neigung: -0.06, spreiz: 0.1, fuss: [[-0.12, -0.75, -0.05], [0.12, -0.75, 0.05]] },
  tuer: { neigung: 0.04, spreiz: 0.14, fuss: [[-0.13, -0.5, -0.5], [0.13, -0.5, -0.46]] },
};
function beine(p, fuss, spreiz, gier, t) {
  for (const [bein, knie, f, s] of [[p.legL, p.shinL, fuss[0], -1], [p.legR, p.shinR, fuss[1], 1]]) {
    legIK(bein, knie, f[2], f[1] - HUEFTE - GELENK[1]); const fuesse = s < 0 ? p.footL : p.footR;
    bein.rotation.y = 0; bein.rotation.z = Math.atan2((f[0] - s * GELENK[0]) * 0.55, 0.7) + s * spreiz * 0.5 + Math.sin(t * 0.7 + s) * 0.01;
    fuesse.rotation.x = Math.max(-0.9, Math.min(0.9, -(bein.rotation.x + knie.rotation.x)));
    if (gier) bein.quaternion.premultiply(qY.setFromAxisAngle(HOCH, gier));
  }
}
function greifen(p, seite, x, y, z) {
  qT.copy(p.hips.quaternion).multiply(p.torso.quaternion).invert();
  ziel.set(x, y - p.hips.position.y, z).applyQuaternion(qT.copy(p.hips.quaternion).invert()).sub(p.torso.position).applyQuaternion(qT.copy(p.torso.quaternion).invert());
  if (seite < 0) armIK(p.armL, p.foreArmL, ziel, POL_L); else armIK(p.armR, p.foreArmR, ziel, POL_R);
}
/**
 * o: { sitz, griffe, fuss (Fahrzeugkoordinaten oder null), lenk (-1..1), pitch, gier (Drehung der Figur gegen den Sitz), waffe, zielt }
 */
export function sitzPose(p, t, o) {
  const a = ART[o.sitz.art] || ART.sitz, [sx, sy, sz] = o.sitz.p, faehrt = !!o.griffe, waffe = o.waffe && !faehrt;
  posePlayer(p, waffe && o.zielt ? 'aim' : 'idle', t, waffe ? o.pitch * 0.8 : 0);
  p.hips.position.set(0, HUEFTE, 0); if (!waffe) p.hips.rotation.set(0, 0, 0);
  if (!waffe) {
    const l = o.lenk || 0; p.torso.rotation.set(a.neigung + Math.sin(t * 1.7) * 0.012, 0, o.sitz.art === 'motorrad' ? l * 0.06 : -l * 0.05); p.head.rotation.set(-a.neigung * 0.8 + o.pitch * 0.5, Math.max(-1.1, Math.min(1.1, o.kopf || 0)), 0);
    if (faehrt) {
      for (const s of [-1, 1]) { let [x, y, z] = o.griffe[s < 0 ? 0 : 1]; const r = o.rad; // Hände drehen mit dem Lenkrad bzw. Lenker mit
        if (r?.r) { const w = -l * 1.1, dx = x - r.p[0], dy = y - r.p[1]; x = r.p[0] + dx * Math.cos(w) - dy * Math.sin(w); y = r.p[1] + dx * Math.sin(w) + dy * Math.cos(w); }
        else if (r) { const w = -l * 0.5, dx = x - r.p[0], dz = z - r.p[2]; x = r.p[0] + dx * Math.cos(w) + dz * Math.sin(w); z = r.p[2] - dx * Math.sin(w) + dz * Math.cos(w); }
        else if (s > 0) { x += l * 0.05; z += (o.nick || 0) * -0.06; }
        greifen(p, s, x - sx, y - sy, z - sz); }
    } else if (o.sitz.art === 'sozius') for (const s of [-1, 1]) greifen(p, s, s * 0.17, 0.2, -0.3); else for (const s of [-1, 1]) greifen(p, s, s * 0.15, 0.16, -0.3);
  }
  beine(p, o.fuss ? o.fuss.map(([x, y, z]) => [x - sx, y - sy, z - sz]) : a.fuss, a.spreiz, (o.gier || 0) - p.hips.rotation.y, t);
}
