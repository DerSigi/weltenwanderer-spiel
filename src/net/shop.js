// Warenliste des Bombenmodus „Sprengsatz“ (bombe.js). Vom Server (prüft und bucht) und vom Client (src/ui/shop.js) benutzt.
// Währung: Sold. haupt/neben = Waffe im ersten/zweiten Platz, schutz = Schildpunkte, gadget = Spezialitem (Taste X), werkzeug = nur Verteidiger.
import { WEAPONS } from '../game/weapons.js';
import { GEAR, gearItem, gearTier } from '../game/gear.js';

export const START_SOLD = 800, MAX_SOLD = 9000;
export const SOLD = { abschuss: 250, sieg: 3000, legen: 300, entschaerfen: 300, niederlage: [1900, 2400, 2900], entscheidung: 5000 };
export const PISTOLE = 'stechling';

const waffe = (w, preis, platz = 'haupt') => ({ id: w, art: platz, w, preis, name: WEAPONS[w].name, text: WEAPONS[w].type });
const gadget = (g, r, preis, text) => { const it = gearItem(g, r); return { id: g, art: 'gadget', g, r, n: it.n, preis, name: GEAR[g].name, text: text || GEAR[g].desc(gearTier(it)) }; };
/** Gruppen in der Reihenfolge des Shops. */
export const SHOP = [
  { name: 'Pistolen', waren: [{ ...waffe(PISTOLE, 0, 'neben'), text: 'Hast du immer dabei' }, waffe('donnerhahn', 700, 'neben')] },
  { name: 'Nahkampf', waren: [waffe('flintbuechse', 1100), waffe('wespe', 1500), waffe('doppelzorn', 1900)] },
  { name: 'Gewehre', waren: [waffe('dreischlag', 2500), waffe('grenzer', 2800), waffe('hornisse', 3300), waffe('sternbrecher', 4200), waffe('falkenauge', 4600)] },
  { name: 'Schutz', waren: [
    { id: 'weste', art: 'schutz', preis: 400, schutz: 25, name: 'Leichte Weste', text: '25 Schild' },
    { id: 'platten', art: 'schutz', preis: 1000, schutz: 50, name: 'Plattenträger', text: '50 Schild' },
    { id: 'zange', art: 'werkzeug', preis: 400, name: 'Entschärfzange', text: 'Entschärfen in 4 statt 7 Sekunden' }] },
  { name: 'Gadgets', waren: [
    gadget('rauchtopf', 'uncommon', 400, 'Zwei Rauchwolken, Taste X'), gadget('wurfanker', 'uncommon', 500, 'Zieht dich zweimal hoch, Taste X'),
    gadget('heilquelle', 'rare', 700, 'Heilt dein Team, Taste X'), gadget('spaeher', 'rare', 1000, 'Zeigt Gegner 12 Sekunden, Taste X')] },
];
export const WAREN = Object.fromEntries(SHOP.flatMap(g => g.waren).map(w => [w.id, w]));

export const neuerBesitz = () => ({ haupt: null, neben: PISTOLE, schutz: 0, gadget: null, zange: false });
export const hatSchon = (b, w) => w.art === 'haupt' ? b.haupt === w.w : w.art === 'neben' ? b.neben === w.w : w.art === 'schutz' ? b.schutz >= w.schutz : w.art === 'werkzeug' ? b.zange : b.gadget?.g === w.g && b.gadget.n >= w.n;
/** Warum man eine Ware gerade nicht kaufen kann ('' = geht). */
export function hindernis(b, geld, w, verteidigt) {
  if (hatSchon(b, w)) return 'dabei';
  if (w.art === 'werkzeug' && !verteidigt) return 'nur Verteidiger';
  return geld < w.preis ? 'zu teuer' : '';
}
/** Ware in den Besitz übernehmen (ersetzt, was auf dem Platz liegt). */
export function einpacken(b, w) {
  if (w.art === 'haupt') b.haupt = w.w; else if (w.art === 'neben') b.neben = w.w; else if (w.art === 'schutz') b.schutz = w.schutz;
  else if (w.art === 'werkzeug') b.zange = true; else b.gadget = { g: w.g, r: w.r, n: w.n };
}
