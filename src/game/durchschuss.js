// Durchschuss: Kugeln gehen durch Holztüren, aber nur aus stärkeren Waffen (alle außer der Dienstpistole, `durchschuss: false` in weapons.js).
// Stahl, Gitter, das Palisadentor aus ganzen Stämmen und alles Feste halten jede Kugel auf. Der Schaden bleibt hinter der Tür gleich.
import { WEAPONS } from './weapons.js';
import { tuerBauart } from './tuerklang.js';

export const istHolztuer = (t) => ['holz', 'scheune'].includes(tuerBauart(t));
export const schlaegtDurch = (waffe) => !!WEAPONS[waffe] && WEAPONS[waffe].durchschuss !== false;

/**
 * Weg einer Kugel. wand = was sie aufhält (wie col.raycast, null = nichts bis weit), loecher = durchschlagene Türblätter davor,
 * der Reihe nach: { point, face, distance } vorn wie bei jedem Treffer, dazu hinten = Entfernung des Austritts.
 */
export function schussweg(col, von, dir, weit, waffe) {
  const T = col.tueren, erst = col.raycast(von, dir, weit), haelt = (h) => h.tuer == null || !istHolztuer(T.liste[h.tuer]);
  if (!erst || haelt(erst) || !schlaegtDurch(waffe)) return { wand: erst, loecher: [] };
  const loecher = [], ab = von.clone(); let wand = col.ohneTueren().raycast(von, dir, weit), weg = 0; const grenze = wand ? wand.distance : weit;
  for (let h; (h = T.strahl(ab, dir, grenze - weg)); ab.copy(von).addScaledVector(dir, weg)) {
    h.distance += weg; h.hinten += weg; if (haelt(h)) { wand = h; break; }
    loecher.push(h); weg = h.hinten + 1e-4; if (weg >= grenze) break;
  }
  return { wand, loecher };
}
