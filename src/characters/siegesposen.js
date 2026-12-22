// Siegesposen: Format wie Emotes (emotes.js): pose(parts, t), t = Sekunden seit Beginn.
// Optional: waffe: true (Figur trägt ein Gewehr, siehe ruesten) und foto = Sekunde für das Vorschaubild (sonst 2).
// Neue Pose: hier in POSEN, dazu ID in src/net/skinIds.js und Freischaltung in src/game/kosmetik.js.
import { grundhaltung } from './emotes.js';

function stolz(p, t) {
  grundhaltung(p);
  const a = Math.sin(t * 1.6) * 0.02;
  p.torso.rotation.x = -0.05 + a; p.head.rotation.x = -0.06 - a;
  p.armR.rotation.set(0, 0, 0.75); p.armL.rotation.set(0, 0, -0.75);
  p.foreArmR.rotation.set(0.5, 0, -1.6); p.foreArmL.rotation.set(0.5, 0, 1.6);
  p.legR.rotation.z = 0.12; p.legL.rotation.z = -0.12; p.footR.rotation.z = -0.12; p.footL.rotation.z = 0.12;
}
/** Hängt der Figur die Waffe der Pose an oder nimmt sie wieder ab (pose = null). Vor jedem pose() aufrufen. */
export function ruesten(figur, pose) {}

export const POSEN = [
  { id: 'stolz', name: 'Stolz', rarity: 'common', desc: 'Hände in die Hüften, Brust raus.', pose: stolz },
];
