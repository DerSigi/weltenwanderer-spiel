// Kamerafahrt durchs Basislager: Zu jedem Reiter gehört ein Ort (ORTE in basislager.js), die Kamera fährt in einem Bogen um die Figur dorthin.
// fahre(ort, dt, zeit) je Bild. Licht (Führungslicht, Lampe des Ortes, Feuer) zieht mit.
import { ORTE, punkt } from './basislager.js';

const DAUER = 1.05, WERTE = ['winkel', 'ziel', 'weit', 'hoch', 'blick', 'fov'], weich = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const FEUER = punkt(ORTE.tisch, ORTE.tisch.abstand + 1.1, 1.5);

/** ruhig = Fahrten auslassen (Nutzer wünscht weniger Bewegung) */
export function createLagerKamera(buehne, { ruhig = matchMedia?.('(prefers-reduced-motion:reduce)').matches } = {}) {
  let ort = null, von = null, k = 1; const jetzt = { winkel: 0, ziel: 0, weit: 6.3, hoch: 1.12, blick: 0.98, fov: 30 };
  const L = {
    /** Läuft gerade eine Fahrt? 0 = eben los, 1 = angekommen */
    get fortschritt() { return k; }, get ort() { return ort; }, winkel: 0,
    /** name = Ort, zusatz = Abweichungen (z. B. { weit: 8.4 } für eine Gruppe). Weiter als 11 m von der Mitte weg stehen Felsen und Bäume: für Großes lieber fov (Bildwinkel, sonst 30) erhöhen. */
    fahre(name, dt, t, zusatz) {
      const z = { fov: 30, ...ORTE[name], ...zusatz };
      if (name !== ort) { k = ort && !ruhig ? 0 : 1; von = { ...jetzt }; const d = z.winkel - von.winkel; von.winkel += Math.round(d / (2 * Math.PI)) * 2 * Math.PI; ort = name; if (k === 0) dispatchEvent(new CustomEvent('ww-klang', { detail: { was: 'ort', ort: name } })); }
      if (k < 1) { k = Math.min(1, k + dt / DAUER); const e = weich(k); for (const n of WERTE) jetzt[n] = von[n] + (z[n] - von[n]) * e; const bogen = Math.sin(Math.PI * e) * Math.min(1, Math.abs(z.winkel - von.winkel)); jetzt.hoch += bogen * 0.35; jetzt.weit += bogen * 0.5; }
      else { jetzt.winkel = z.winkel; const f = ruhig ? 1 : Math.min(1, dt * 4); for (const n of WERTE) if (n !== 'winkel') jetzt[n] += (z[n] - jetzt[n]) * f; }
      const w = L.winkel = -jetzt.winkel, B = buehne; B.drehe(w);
      const [farbe, staerke, hoehe, vor] = z.lampe, [lx, lz] = punkt(z, z.abstand - vor), an = Math.max(0, k * 2 - 1); B.lampe.color.setHex(farbe); B.lampe.position.set(lx, hoehe, lz); B.lampe.intensity = staerke * an * (0.97 + 0.03 * Math.sin(t * 9));
      B.feuer.position.set(FEUER[0], 0.75, FEUER[1]); B.feuer.intensity = 34 * (0.86 + 0.09 * Math.sin(t * 11.3) + 0.05 * Math.sin(t * 23.7 + 1));
      return jetzt;
    },
    /** Kamera setzen: x = seitlicher Versatz im Bild, hx, hy = ruhige Handkamera */
    stelle(camera, x, hx, hy) {
      const o = { winkel: jetzt.winkel }, [cx, cz] = punkt(o, jetzt.ziel - jetzt.weit, x + hx), [zx, zz] = punkt(o, jetzt.ziel, x + hx * 0.4);
      camera.fov = jetzt.fov; camera.position.set(cx, jetzt.hoch + hy, cz); camera.lookAt(zx, jetzt.blick + hy * 0.4, zz);
    },
    /** Steht die Figur in der Mitte im Bild? */
    figurSichtbar: () => Math.abs(jetzt.ziel - jetzt.weit) > 2.2 && !(ORTE[ort]?.ziel > 0 && k > 0.45),
  };
  return L;
}
