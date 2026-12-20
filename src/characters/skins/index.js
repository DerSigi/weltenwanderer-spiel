// Alle Skins und ihre Freischaltbedingungen an einer Stelle.
// Modelle: skins-wald.js, skins-element.js, skins-spass.js (je 4 Skins, von Subagenten gebaut).
import { SKINS as WALD } from './skins-wald.js';
import { SKINS as ELEMENT } from './skins-element.js';
import { SKINS as SPASS } from './skins-spass.js';
export { buildSkinnedPlayer } from './apply.js';

// Grundfigur ohne Zusatzteile (Farben wie bisher: Jacke in Teamfarbe)
const WANDERER = { id: 'wanderer', name: 'Wanderer', rarity: 'common', desc: 'Der Klassiker: Rucksack, Weste und viel Fernweh.', look: null, dress: null };

// Freischalten: level = Stufe, minuten = Spielzeit, matches = gespielte Runden, kills = Eliminierungen, siege = Siege.
// Reihenfolge = Reihenfolge im Spind.
export const UNLOCKS = {
  wanderer: null,
  pfadfinderin: null,
  'moos-laeufer': { level: 2 },
  pilzpilot: { matches: 3 },
  kaktuskumpel: { minuten: 30 },
  kupferfalke: { level: 4 },
  glutschmied: { kills: 10 },
  tiefseetaucher: { level: 6 },
  nebelfuchs: { minuten: 120 },
  sturmkraehe: { siege: 1 },
  frostzacke: { level: 9 },
  blechwanderer: { matches: 25 },
  lichtritter: { level: 15 },
};

const ALL = [WANDERER, ...WALD, ...ELEMENT, ...SPASS];
export const SKINS = Object.keys(UNLOCKS).map(id => ALL.find(s => s.id === id)).filter(Boolean);
const BY_ID = new Map(SKINS.map(s => [s.id, s]));
/** Skin zu einer ID, unbekannte IDs → null (Grundfigur). */
export function skinById(id) { const s = BY_ID.get(id); return s && s.id !== 'wanderer' ? s : null; }
