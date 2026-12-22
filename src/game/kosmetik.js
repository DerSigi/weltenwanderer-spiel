// Alle freischaltbaren Dinge im Spind: Outfits (Skins), Gleiter, Emotes, Siegesposen und Messer, mit Freischaltbedingungen.
// Bedingungen: level = Stufe, minuten = Spielzeit, matches = Runden, kills = Eliminierungen, siege = Siege; null = von Anfang an frei.
// kiste = nur aus einer Kiste ('messer:<id>' steht dann in den Käufen).
// preis = Ware im Shop, bezahlt mit Siegpunkten (1 Sieg = 1 Punkt).
import { SKINS, UNLOCKS as SKIN_UNLOCKS } from '../characters/skins/index.js';
import { GLIDERS as GLEITER_MODELLE } from '../vehicles/gliders.js';
import { EMOTES as EMOTE_LISTE } from '../characters/emotes.js';
import { POSEN } from '../characters/siegesposen.js';
import { MESSER as MESSER_LISTE } from '../weapons/messer.js';

const STANDARD_GLEITER = { id: 'standard', name: 'Gleitschirm', rarity: 'common', desc: 'Der bewährte Schirm in deiner Teamfarbe.', build: null };
const GLEITER_UNLOCKS = {
  standard: null, 'pizza-schirm': null, melonensegel: { matches: 2 }, papierflieger: { level: 3 },
  ballonbuendel: { minuten: 45 }, blaetterdrache: { level: 7 }, sternenfaenger: { siege: 2 },
};
const EMOTE_UNLOCKS = {
  winken: null, wackelpudding: null, hampelmann: { matches: 1 }, nudelarme: { level: 2 },
  blechschritt: { minuten: 20 }, pizzabaecker: { level: 5 }, windmuehle: { kills: 5 }, erntestampfer: { level: 10 },
};
const POSE_UNLOCKS = {
  stolz: null,
};
const MESSER_UNLOCKS = {
  feldmesser: null, 'feld-nachtwache': { matches: 3 }, 'feld-unterholz': { level: 4 }, 'jagd-dachbodenfund': { minuten: 60 }, 'klapp-hosentasche': { kills: 15 },
  'jagd-wellenstahl': { level: 9 }, 'klapp-haerteofen': { preis: 2 }, 'dolch-raureif': { preis: 2 }, 'falter-quecksilber': { kills: 60 },
  'jagd-dschungelkatze': { preis: 3 }, 'klapp-abendglut': { preis: 3 }, 'dolch-spinnenkeller': { preis: 3 }, 'falter-giftkueche': { preis: 4 }, 'kralle-wellenstahl': { level: 20 },
  'dolch-tiefsee': { preis: 5 }, 'falter-zuckerwatte': { preis: 6 }, 'kralle-purpurnebel': { preis: 6 }, 'kralle-vulkan': { preis: 6 }, 'feld-goldrausch': { siege: 25 },
};
const ordne = (unlocks, liste) => Object.keys(unlocks).map(id => liste.find(x => x.id === id)).filter(Boolean);

export const GLEITER = ordne(GLEITER_UNLOCKS, [STANDARD_GLEITER, ...GLEITER_MODELLE]);
export const EMOTES = ordne(EMOTE_UNLOCKS, EMOTE_LISTE);
export const SIEGESPOSEN = ordne(POSE_UNLOCKS, POSEN);

export const MESSER = ordne(MESSER_UNLOCKS, MESSER_LISTE);

export const KATEGORIEN = {
  skin: { name: 'Outfits', liste: SKINS, unlocks: SKIN_UNLOCKS, key: 'ww-skin', standard: 'wanderer' },
  gleiter: { name: 'Gleiter', liste: GLEITER, unlocks: GLEITER_UNLOCKS, key: 'ww-gleiter', standard: 'standard' },
  emote: { name: 'Emotes', liste: EMOTES, unlocks: EMOTE_UNLOCKS, key: null, standard: 'winken' },
  pose: { name: 'Siegesposen', liste: SIEGESPOSEN, unlocks: POSE_UNLOCKS, key: null, standard: 'stolz' },
  messer: { name: 'Messer', liste: MESSER, unlocks: MESSER_UNLOCKS, key: null, standard: 'feldmesser' },
};

/** Gleiter-Modell bauen; unbekannt/standard → null (dann baut main.js den Standardschirm). */
export function gleiterById(id) { const g = GLEITER.find(x => x.id === id); return g && g.build ? g : null; }
export function emoteById(id) { return EMOTES.find(x => x.id === id) || null; }
export function poseById(id) { return SIEGESPOSEN.find(x => x.id === id) || null; }
