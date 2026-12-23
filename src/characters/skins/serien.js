// Alle Serien-Outfits an einer Stelle, mit Freischaltung: fast alles liegt im Shop (Preis nach Seltenheit),
// jedes siebte gibt es stattdessen durch Spielen. IDs auch in src/net/skinIds.js (SERIEN_IDS).
import { HELDEN, WELTRAUM, KLINGEN, SAGEN } from './serien-1.js';
import { GRUSEL, PLUESCH, IMBISS, WINTER, BUEHNE } from './serien-2.js';

export const SERIEN = [HELDEN, WELTRAUM, KLINGEN, SAGEN, GRUSEL, PLUESCH, IMBISS, WINTER, BUEHNE];
export const SKINS = SERIEN.flat();
const PREIS = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 5 };
// Freispielbar: immer nur günstige Stücke, die Bedingungen wachsen mit der Liste
const SPIELEN = [{ level: 3 }, { matches: 4 }, { kills: 15 }, { minuten: 90 }, { level: 7 }, { siege: 2 }, { matches: 12 }, { kills: 40 }, { level: 11 }, { minuten: 240 }, { siege: 4 }, { matches: 30 }, { kills: 80 }, { level: 14 }, { siege: 8 }, { level: 18 }, { kills: 150 }, { matches: 60 }, { level: 22 }, { siege: 15 }];
let n = 0, frei = 0;
export const UNLOCKS = Object.fromEntries(SKINS.map((s) => {
  const spielen = (s.rarity === 'uncommon' || s.rarity === 'rare') && n++ % 3 === 0 && frei < SPIELEN.length;
  return [s.id, spielen ? SPIELEN[frei++] : { preis: PREIS[s.rarity] }];
}));
