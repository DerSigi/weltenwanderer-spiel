// Alle freischaltbaren Dinge im Spind: Outfits (Skins), Gleiter, Emotes, Siegesposen, Messer, Waffen-Skins und Spielerkarte (Banner, Profilbild, Titel), mit Freischaltbedingungen.
// Bedingungen: level = Stufe, minuten = Spielzeit, matches = Runden, kills = Eliminierungen, siege = Siege; null = von Anfang an frei.
// preis = Ware im Shop, bezahlt mit Siegpunkten (1 Sieg = 1 Punkt). kiste = steckt nur in dieser Kiste (kisten.js).
// skin = kommt mit diesem Outfit. partner = Outfit mit eigenem Waffen-Satz tragen und so viele Waffen dieses Satzes ausgerüstet haben.
// nur = Einzelstück für ein einziges Konto (NUR_FUER in skinIds.js), für alle anderen unsichtbar.
import { SKINS, UNLOCKS as SKIN_UNLOCKS } from '../characters/skins/index.js';
import { GLIDERS as GLEITER_MODELLE } from '../vehicles/gliders.js';
import { GLIDERS as GLEITER_SHOP } from '../vehicles/gliders-2.js';
import { GLIDERS as GLEITER_SERIEN } from '../vehicles/gliders-3.js';
import { EMOTES as EMOTE_LISTE } from '../characters/emotes.js';
import { EMOTES as EMOTES_PROMI } from '../characters/emotes-promi.js';
import { EMOTES as EMOTES_MEME } from '../characters/emotes-meme.js';
import { EMOTES as EMOTES_FROSCH } from '../characters/emotes-frosch.js';
import { EMOTES as EMOTES_GRILL } from '../characters/emotes-grill.js';
import { EMOTES as EMOTES_PISSOIR } from '../characters/emotes-pissoir.js';
import { EMOTES as EMOTES_FRITTEUSE } from '../characters/emotes-fritteuse.js';
import { EMOTES as EMOTES_SERIEN } from '../characters/emotes-serien.js';
import { POSEN } from '../characters/siegesposen.js';
import { POSEN_SERIE } from '../characters/posen-serie.js';
import { MESSER as MESSER_LISTE } from '../weapons/messer.js';
import { BANNER, MOTIVE, TITEL, STANDARD } from './ausweis.js';
import { NUR_FUER, HAUT_WAFFEN } from '../net/skinIds.js';
import { SAETZE } from '../weapons/saetze.js';
import { WEAPONS } from './weapons.js';

const STANDARD_GLEITER = { id: 'standard', name: 'Gleitschirm', rarity: 'common', desc: 'Der bewährte Schirm in deiner Teamfarbe.', build: null };
const GLEITER_UNLOCKS = {
  standard: null, 'pizza-schirm': null, melonensegel: { matches: 2 }, papierflieger: { level: 3 },
  ballonbuendel: { minuten: 45 }, blaetterdrache: { level: 7 }, sternenfaenger: { siege: 2 },
  pfannenwender: { preis: 1 }, spielzeugrakete: { preis: 2 }, 'roter-teppich': { preis: 2 }, 'e-gitarre': { preis: 2 }, goldschirm: { preis: 3 },
  // Gleiter-Serien (vehicles/gliders-3.js): Shop nach Seltenheit, ein paar durch Spielen
  wuestenschirm: { matches: 6 }, bienenschwarm: { kills: 20 }, zielflagge: { level: 5 }, zuckerstange: { minuten: 90 }, ozeanwelle: { siege: 3 },
  ...Object.fromEntries(GLEITER_SERIEN.filter(g => !['wuestenschirm', 'bienenschwarm', 'zielflagge', 'zuckerstange', 'ozeanwelle'].includes(g.id)).map(g => [g.id, { preis: { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 5 }[g.rarity] }])),
};
const EMOTE_UNLOCKS = {
  winken: null, wackelpudding: null, hampelmann: { matches: 1 }, nudelarme: { level: 2 },
  blechschritt: { minuten: 20 }, pizzabaecker: { level: 5 }, windmuehle: { kills: 5 }, erntestampfer: { level: 10 },
  applaus: { preis: 1 }, liegestuetze: { preis: 1 }, bizepsschau: { preis: 1 }, hueftkreisel: { preis: 1 }, luftgitarre: { preis: 1 }, rueckwaertsgleiter: { preis: 2 }, rundtritt: { preis: 2 }, torjubel: { preis: 3 },
  frittenpause: { preis: 1 }, zufriedenheitsgarantie: { preis: 1 }, jachtruf: { preis: 1 }, 'most-muscular': { preis: 2 }, korkenknall: { preis: 2 }, spotter: { preis: 2 }, gig: { preis: 3 },
  russenhocke: { preis: 1 }, raucherpause: { preis: 1 }, petryk: { preis: 2 }, 'seerosen-cabrio': { preis: 3 }, schaschlik: { preis: 2 }, pinkeln: { preis: 2 }, frittenschicht: { preis: 5 },
  // characters/emotes-serien.js
  'daumen-hoch': null, 'keine-ahnung': { matches: 2 }, fremdscham: { level: 3 }, pssst: { minuten: 45 }, gaehnen: { matches: 8 }, 'du-da': { kills: 10 }, kniebeugen: { level: 8 },
  verbeugung: { siege: 2 }, lachkrampf: { preis: 1 }, winkekatze: { preis: 1 }, trockenschwimmen: { preis: 1 }, schutzmann: { preis: 1 }, gockel: { preis: 1 }, armwelle: { preis: 1 }, froschsprung: { preis: 1 }, kaffeeklatsch: { preis: 1 },
  herzhaende: { preis: 2 }, kullertraenen: { preis: 2 }, geistesblitz: { preis: 2 }, lufttrommler: { preis: 2 }, taktstock: { preis: 2 }, schattenboxen: { preis: 2 }, sternzeiger: { preis: 2 }, hulareifen: { preis: 2 }, selfie: { preis: 2 }, seifenblasen: { preis: 2 },
  wellenreiter: { preis: 3 }, angeln: { preis: 3 }, jongleur: { preis: 3 }, gewichtheben: { preis: 3 }, pfannenwender: { preis: 3 }, zylindertrick: { preis: 5 },
};
const POSE_UNLOCKS = {
  stolz: null, siegesruf: null, wache: null, jubel: { matches: 3 }, salut: { level: 3 }, staubfrei: { preis: 1 }, herzensgruss: { preis: 1 },
  schulterwaffe: { level: 6 }, verbeugung: { preis: 2 }, schattenboxen: { kills: 25 }, muskelspiel: { preis: 3 }, waffenhoch: { preis: 3 },
  feierabend: { preis: 3 }, kniefall: { siege: 5 }, salto: { preis: 5 },
  heldenblick: { matches: 12 }, 'nummer-eins': { siege: 3 }, 'alle-meine': { preis: 1 }, schleicher: { preis: 2 }, denkerpose: { preis: 2 }, kusshand: { preis: 2 },
  rockstar: { preis: 3 }, rauchfahne: { kills: 75 }, gewehrgitarre: { preis: 3 }, schwebesitz: { preis: 5 }, eingespielt: { partner: 3 },
};
const MESSER_UNLOCKS = {
  feldmesser: null, 'feld-nachtwache': { matches: 3 }, 'feld-unterholz': { level: 4 }, 'jagd-dachbodenfund': { minuten: 60 }, 'klapp-hosentasche': { kills: 15 },
  'jagd-wellenstahl': { level: 9 }, 'klapp-haerteofen': { preis: 2 }, 'dolch-raureif': { preis: 2 }, 'falter-quecksilber': { kills: 60 },
  'jagd-dschungelkatze': { preis: 3 }, 'klapp-abendglut': { preis: 3 }, 'dolch-spinnenkeller': { preis: 3 }, 'falter-giftkueche': { preis: 4 }, 'kralle-wellenstahl': { level: 20 },
  'dolch-tiefsee': { preis: 5 }, 'falter-zuckerwatte': { kiste: 'klingen' }, 'kralle-purpurnebel': { kiste: 'klingen' }, 'kralle-vulkan': { kiste: 'klingen' }, 'feld-goldrausch': { siege: 25 }, 'karambit-creator': { nur: NUR_FUER['karambit-creator'] },
  'feld-bretterbude': { matches: 10 }, 'kukri-blank': { kills: 30 }, 'beil-metzgerei': { minuten: 120 }, 'machete-gestruepp': { level: 7 }, 'jagd-bienenstock': { preis: 2 }, 'klapp-platine': { preis: 2 },
  'dolch-marmorsaal': { preis: 2 }, 'feld-zuckerstange': { preis: 2 }, 'machete-koi': { preis: 3 }, 'kukri-sternenhimmel': { preis: 3 }, 'falter-oelfilm': { preis: 3 }, 'beil-marmorschwarz': { preis: 3 },
  'kralle-drachenhaut': { preis: 5 }, 'machete-magma': { preis: 4 }, 'kukri-magma': { kiste: 'klingen' }, wodkaflasche: { preis: 5 },
};
const ordne = (unlocks, liste) => Object.keys(unlocks).map(id => liste.find(x => x.id === id)).filter(Boolean);

export const GLEITER = ordne(GLEITER_UNLOCKS, [STANDARD_GLEITER, ...GLEITER_MODELLE, ...GLEITER_SHOP, ...GLEITER_SERIEN]);
export const EMOTES = ordne(EMOTE_UNLOCKS, [...EMOTE_LISTE, ...EMOTES_PROMI, ...EMOTES_MEME, ...EMOTES_FROSCH, ...EMOTES_GRILL, ...EMOTES_PISSOIR, ...EMOTES_FRITTEUSE, ...EMOTES_SERIEN]);
export const SIEGESPOSEN = ordne(POSE_UNLOCKS, [...POSEN, ...POSEN_SERIE]);

export const MESSER = ordne(MESSER_UNLOCKS, MESSER_LISTE);

// Spielerkarte: Freischaltung steht beim Eintrag in ausweis.js. Profilbilder sind die Motive und je Outfit ein Porträt, das mit dem Outfit kommt.
const BILDER = [...MOTIVE, ...SKINS.map(s => ({ id: s.id, name: s.name, rarity: s.rarity, desc: `Porträt zum Outfit „${s.name}“.`, unlock: SKIN_UNLOCKS[s.id] ? { skin: s.id } : null }))];
const ausListe = (l) => Object.fromEntries(l.map(x => [x.id, x.unlock]));

// Waffen-Skins: je Satz ein Skin für jede Waffe, Kennung '<satz>-<waffe>'. Einzelpreis und Preis des ganzen Satzes nach Seltenheit, Mythisches gibt es nicht im Laden.
const WAFFEN_PREIS = { rare: 2, epic: 3, legendary: 4 };
export const SATZ_PREIS = { rare: 12, epic: 18, legendary: 25 };
// Erspielbar oder mit dem Outfit des Satzes, alles Übrige ist Ware
const WAFFEN_LOHN = {
  'roentgen-stechling': { matches: 5 }, 'roentgen-wespe': { kills: 20 }, 'roentgen-grenzer': { level: 6 }, 'spieluhr-flintbuechse': { siege: 2 }, 'spieluhr-donnerhahn': { minuten: 120 },
  'gewitterglas-sternbrecher': { level: 12 }, 'gewitterglas-doppelzorn': { kills: 100 }, 'zirkus-dreischlag': { matches: 40 }, 'sternenkarte-falkenauge': { siege: 10 }, 'drachenei-flintbuechse': { kills: 250 },
  'yokai-stechling': { level: 25 }, 'welten-grenzer': { level: 30 }, 'welten-sternbrecher': { siege: 30 },
  'startbahn-falkenauge': { skin: 'der-kock' }, 'kommtwieder-doppelzorn': { skin: 'stahl-toni' }, 'himmel-stechling': { skin: 'kristallo-sieben' }, 'nachtschicht-donnerhahn': { skin: 'elwis' },
  'ausverkauft-wespe': { skin: 'tayla-flink' }, 'schwur-flintbuechse': { skin: 'lichtritter' }, 'aldente-sternbrecher': { skin: 'spaghettone-spaziale' },
};
const WAFFEN_SKINS = SAETZE.flatMap(s => HAUT_WAFFEN.map(w => ({ id: s.id + '-' + w, satz: s.id, waffe: w, name: `${s.name}: ${WEAPONS[w].name}`, rarity: s.rarity, desc: s.desc })));
const WAFFEN_UNLOCKS = Object.fromEntries(WAFFEN_SKINS.map(s => [s.id, WAFFEN_LOHN[s.id] || (WAFFEN_PREIS[s.rarity] ? { preis: WAFFEN_PREIS[s.rarity] } : { kiste: 'waffen' })]));

export const KATEGORIEN = {
  skin: { name: 'Outfits', liste: SKINS, unlocks: SKIN_UNLOCKS, key: 'ww-skin', standard: 'wanderer' },
  gleiter: { name: 'Gleiter', liste: GLEITER, unlocks: GLEITER_UNLOCKS, key: 'ww-gleiter', standard: 'standard' },
  emote: { name: 'Emotes', liste: EMOTES, unlocks: EMOTE_UNLOCKS, key: null, standard: 'winken' },
  pose: { name: 'Siegesposen', liste: SIEGESPOSEN, unlocks: POSE_UNLOCKS, key: null, standard: 'stolz' },
  messer: { name: 'Messer', liste: MESSER, unlocks: MESSER_UNLOCKS, key: null, standard: 'feldmesser' },
  waffe: { name: 'Waffen', liste: WAFFEN_SKINS, unlocks: WAFFEN_UNLOCKS, key: null, standard: null }, // je Waffe eine Auswahl: getHaut/setHaut in fortschritt.js
  banner: { name: 'Banner', liste: BANNER, unlocks: ausListe(BANNER), key: null, standard: STANDARD.banner },
  bild: { name: 'Profilbilder', liste: BILDER, unlocks: ausListe(BILDER), key: null, standard: STANDARD.bild },
  titel: { name: 'Titel', liste: TITEL, unlocks: ausListe(TITEL), key: null, standard: STANDARD.titel },
};
/** Teile der Spielerkarte */
export const AUSWEIS = ['banner', 'bild', 'titel'];
/** Ein Wort je Kategorie, für Listen und Meldungen */
export const ART_NAME = { skin: 'Outfit', gleiter: 'Gleiter', emote: 'Emote', pose: 'Siegespose', messer: 'Messer', waffe: 'Waffen-Skin', banner: 'Banner', bild: 'Profilbild', titel: 'Titel' };

/** Gleiter-Modell bauen; unbekannt/standard → null (dann baut main.js den Standardschirm). */
export function gleiterById(id) { const g = GLEITER.find(x => x.id === id); return g && g.build ? g : null; }
export function emoteById(id) { return EMOTES.find(x => x.id === id) || null; }
export function poseById(id) { return SIEGESPOSEN.find(x => x.id === id) || null; }
