// Lichtstimmungen (src/render/stimmung.js): jede Karte hat eine, und keine nimmt jemandem die Sicht. node tools/test-stimmung.mjs
import { STIMMUNGEN, SONNE_MIN, DUNST_MAX, stimmung, sonnenRichtung } from '../src/render/stimmung.js';
import { MAPS } from '../src/world/terrain.js';
import { WELTEN } from '../src/ui/welten.js';
let fehler = 0; const pruef = (ok, was, info = '') => { if (!ok) { fehler++; console.log('FEHLER', was, info); } };
const ARTEN = ['berge', 'huegel', 'duenen', 'tafel', 'stadt', 'wald', 'vulkan'], hex = (f) => /^#[0-9a-f]{6}$/i.test(f);
for (const { id, arena } of MAPS) {
  pruef(STIMMUNGEN[id], `${id}: hat eine eigene Stimmung`); const s = stimmung(id), [az, hoch] = s.sonne, r = sonnenRichtung(s.sonne);
  pruef(hoch >= SONNE_MIN && hoch <= 70, `${id}: Sonne hoch genug, niemand wird flach geblendet`, hoch); pruef(Math.abs(Math.hypot(...r) - 1) < 1e-9, `${id}: Sonnenrichtung hat Länge 1`);
  if (arena) pruef(Math.abs(Math.sin(az * Math.PI / 180)) <= 0.68, `${id}: Sonne steht quer zu den Startseiten`, az);
  pruef(s.dunst > 0 && s.dunst <= DUNST_MAX, `${id}: Dunst nicht dichter als bisher`, s.dunst); pruef(s.fuell[2] >= 0.3 && s.licht[1] >= 4, `${id}: Schatten und Licht hell genug`);
  pruef(s.ferne.length <= 4 && s.ferne.every(f => ARTEN.includes(f.art) && f.hoch > 0 && f.hoch < 14 && f.dunst >= 0 && f.dunst <= 1 && hex(f.farbe)), `${id}: Landschaft am Horizont`);
  pruef([s.licht[0], s.fuell[0], s.fuell[1], ...s.himmel, ...s.wolken.ton, ...s.wasser, ...(s.umland ? [s.umland] : []), ...(s.luft?.farben || [])].every(hex), `${id}: Farben gültig`);
  pruef(!s.luft || s.luft.gross <= 0.04 && s.luft.zahl <= 480 && ['staub', 'schnee', 'blatt'].includes(s.luft.art), `${id}: Teilchen in der Luft klein und wenige`);
  pruef(s.ton.satt >= 0.8 && s.ton.satt <= 1.05 && s.ton.kontrast <= 0.25 && [...s.ton.schatten, ...s.ton.lichter].every(v => v > 0.88 && v < 1.12), `${id}: Bildton zurückhaltend`);
}
for (const id of Object.keys(STIMMUNGEN)) pruef(WELTEN[id], `${id}: Karte gibt es`);
console.log(fehler ? `${fehler} Fehler` : `ok    ${MAPS.length} Karten mit eigener Lichtstimmung`); process.exit(fehler ? 1 : 0);
