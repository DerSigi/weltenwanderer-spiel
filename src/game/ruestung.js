// Rüstung im Battle Royale: Weste und Helm in je drei Stufen. Sie schützt das Leben, nachdem der Schild weg ist: Ein Teil jedes Treffers geht
// in die Rüstung statt ins Leben, bis sie zerstört ist. Der Helm wirkt bei Kopftreffern, die Weste bei allen anderen. Gas, Blutung und Stürze gehen vorbei.
// Reparieren: Reparatursatz (MEDS.flick in src/net/heilmittel.js). Der Server führt die Rüstung (p.ruest, src/net/ruesten.js), der Client rechnet
// mit denselben Regeln nur die Schadenszahl vor. Am Boden: { k: 'r', r: 'weste2', h: Haltbarkeit }.
import { RARITIES } from './weapons.js';

/** schutz = Anteil des Treffers, den die Rüstung nimmt; halt = so viel Schaden hält sie insgesamt aus. */
export const RUESTUNG = {
  weste1: { name: 'Schutzweste', teil: 'weste', stufe: 1, rarity: 'uncommon', schutz: 0.15, halt: 50 },
  weste2: { name: 'Kampfweste', teil: 'weste', stufe: 2, rarity: 'rare', schutz: 0.22, halt: 80 },
  weste3: { name: 'Titanweste', teil: 'weste', stufe: 3, rarity: 'epic', schutz: 0.3, halt: 120 },
  helm1: { name: 'Schutzhelm', teil: 'helm', stufe: 1, rarity: 'uncommon', schutz: 0.2, halt: 40 },
  helm2: { name: 'Gefechtshelm', teil: 'helm', stufe: 2, rarity: 'rare', schutz: 0.3, halt: 65 },
  helm3: { name: 'Titanhelm', teil: 'helm', stufe: 3, rarity: 'epic', schutz: 0.4, halt: 100 },
};
export const RUESTUNG_IDS = Object.keys(RUESTUNG), TEILE = ['weste', 'helm'];
export const TEIL_NAMEN = { weste: 'Weste', helm: 'Helm' };
export const REPARATUR = 0.5; // ein Reparatursatz stellt so viel der vollen Haltbarkeit beider Teile wieder her
const RANG = Object.keys(RARITIES);

/** Säubern, h fehlt = neuwertig. → { r, h } oder null */
export function ruestungsTeil(r, h) { const d = typeof r === 'string' && Object.hasOwn(RUESTUNG, r) ? RUESTUNG[r] : null; if (!d) return null; h = Number.isFinite(+h) && h != null ? Math.round(+h) : d.halt; return { r, h: Math.max(0, Math.min(d.halt, h)) }; }
/** Wie viel eines Treffers fängt die Rüstung ab? schaden = was nach dem Schild noch ans Leben ginge. Ändert nichts. */
export function abgefangen(ruest, schaden, kopf) {
  const t = ruest?.[kopf ? 'helm' : 'weste']; if (!t || !(t.h > 0) || !(schaden > 0)) return 0;
  return Math.min(Math.round(schaden * RUESTUNG[t.r].schutz), t.h);
}
/** Wie gut ist ein Teil gerade? Zum Vergleichen beim Aufheben. */
export const guete = (t) => (t && t.h > 0 ? RUESTUNG[t.r].schutz * 100 + t.h * 0.12 : 0);
export const beschaedigt = (ruest) => TEILE.some(n => ruest?.[n] && ruest[n].h < RUESTUNG[ruest[n].r].halt);

/** Zufällige Rüstung als Gegenstand, gewichtet nach Seltenheit. */
export function zufallsRuestung(rng = Math.random, mindestens = 'common') {
  const l = RUESTUNG_IDS.filter(r => RANG.indexOf(RUESTUNG[r].rarity) >= RANG.indexOf(mindestens)); if (!l.length) return null;
  let s = rng() * l.reduce((a, r) => a + RARITIES[RUESTUNG[r].rarity].weight, 0), wahl = l[l.length - 1];
  for (const r of l) { s -= RARITIES[RUESTUNG[r].rarity].weight; if (s <= 0) { wahl = r; break; } }
  return { k: 'r', r: wahl, h: RUESTUNG[wahl].halt };
}
