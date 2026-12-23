// Alle Skins und ihre Freischaltbedingungen an einer Stelle.
// Modelle: skins-wald.js, skins-element.js, skins-spass.js, skins-meme-a.js, skins-meme-b.js (je 4 Skins, von Subagenten gebaut).
import { SKINS as WALD } from './skins-wald.js';
import { SKINS as ELEMENT } from './skins-element.js';
import { SKINS as SPASS } from './skins-spass.js';
import { SKINS as MEME_A } from './skins-meme-a.js';
import { SKINS as MEME_B } from './skins-meme-b.js';
import { SKINS as PROMI_A } from './skins-promi-a.js';
import { SKINS as PROMI_B } from './skins-promi-b.js';
import { SKINS as PROMI_C } from './skins-promi-c.js';
import { SKINS as PROMI_D } from './skins-promi-d.js';
import { SKINS as PROMI_E } from './skins-promi-e.js';
import { ZOMBIES } from './zombies.js';
import { SKINS as SERIEN, UNLOCKS as SERIEN_UNLOCKS } from './serien.js';
export { buildSkinnedPlayer } from './apply.js';

// Grundfigur ohne Zusatzteile (Farben wie bisher: Jacke in Teamfarbe)
const WANDERER = { id: 'wanderer', name: 'Wanderer', rarity: 'common', desc: 'Der Klassiker: Rucksack, Weste und viel Fernweh.', look: null, dress: null };

// Freischalten: level = Stufe, minuten = Spielzeit, matches = gespielte Runden, kills = Eliminierungen, siege = Siege, preis = Shop (Siegpunkte).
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
  // Meme-Skins (eigene absurde Figuren im Stil von Internet-Memes)
  'ombrellone-olivio': { matches: 5 },
  'raviolo-rotolante': { level: 3 },
  'pantofola-pazza': { minuten: 60 },
  'melanzana-maestro': { level: 5 },
  'lampadino-lunatico': { kills: 25 },
  'tostapane-turbo': { level: 8 },
  'formaggio-fortezza': { siege: 3 },
  'spaghettone-spaziale': { level: 12 },
  // Shop: Parodien bekannter Leute mit eigenen Namen, bezahlt mit Siegpunkten
  'bob-moos': { preis: 2 },
  'der-stein': { preis: 3 },
  'roundhouse-karl': { preis: 3 },
  'herr-docht': { preis: 3 },
  'elan-rakete': { preis: 3 },
  'chef-bruell': { preis: 3 },
  'onkel-schnupp': { preis: 3 },
  'billie-eilig': { preis: 3 },
  'stahl-toni': { preis: 5 },
  'kristallo-sieben': { preis: 5 },
  elwis: { preis: 5 },
  'tayla-flink': { preis: 5 },
  // Deutsche Parodien, passende Emotes in characters/emotes-promi.js
  'der-frittenchef': { preis: 2 },
  'don-gastro': { preis: 3 },
  'herr-zufrieden': { preis: 3 },
  'kaeptn-protz': { preis: 3 },
  'lady-glamour': { preis: 3 },
  'masse-maxe': { preis: 5 },
  'der-kock': { preis: 5 },
  ...SERIEN_UNLOCKS,
};

const ALL = [WANDERER, ...WALD, ...ELEMENT, ...SPASS, ...MEME_A, ...MEME_B, ...PROMI_A, ...PROMI_B, ...PROMI_C, ...PROMI_D, ...PROMI_E, ...SERIEN];
export const SKINS = Object.keys(UNLOCKS).map(id => ALL.find(s => s.id === id)).filter(Boolean);
const BY_ID = new Map([...SKINS, ...ZOMBIES].map(s => [s.id, s])); // Zombies nicht im Spind, wählen kann sie niemand (skinIds.js)
/** Skin zu einer ID, unbekannte IDs → null (Grundfigur). */
export function skinById(id) { const s = BY_ID.get(id); return s && s.id !== 'wanderer' ? s : null; }
/** Outfits aus der Werkstatt (game/werkstatt.js) kommen zur Laufzeit dazu. */
export function registriereSkin(s, unlock) { SKINS.push(s); BY_ID.set(s.id, s); UNLOCKS[s.id] = unlock; }
export function entferneSkin(id) { const i = SKINS.findIndex(s => s.id === id); if (i >= 0) SKINS.splice(i, 1); BY_ID.delete(id); delete UNLOCKS[id]; }
