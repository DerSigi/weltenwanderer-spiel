// Bots heißen wie ihr Outfit. Die Namen stehen hier noch einmal, damit der Server ohne die Modelle auskommt (characters/skins/).
// tools/test-bot-namen.mjs prüft, dass jedes Outfit aus BOT_SKIN_IDS hier so heißt wie im Spind.
export const OUTFIT_NAMEN = {
  'wanderer': 'Wanderer', 'kaktuskumpel': 'Kaktuskumpel', 'nebelfuchs': 'Nebelfuchs', 'lichtritter': 'Lichtritter', 'melanzana-maestro': 'Melanzana Maestro', 'spaghettone-spaziale': 'Spaghettone Spaziale',
  'herr-docht': 'Herr Docht', 'billie-eilig': 'Billie Eilig', 'tayla-flink': 'Tayla Flink', 'kaeptn-protz': 'Käpt’n Protz', 'kapitaen-kumulus': 'Kapitän Kumulus', 'frau-raureif': 'Frau Raureif',
  'magnet-manni': 'Magnet-Manni', 'kurt-pfeilfein': 'Kurt Pfeilfein', 'admiral-aschfahl': 'Admiral Aschfahl', 'ziggi-von-zeta': 'Ziggi von Zeta', 'leerenlaeufer': 'Leerenläufer', 'ninja-giftgruen': 'Gassen-Gecko',
  'fuchsmaske': 'Fuchsgeist', 'ritter-rost': 'Ritter Rostfrei', 'magier-murmel': 'Magier Murmel', 'koenig-kurt': 'König Kurt', 'paladin-pius': 'Paladin Pius', 'klapper-klaus': 'Klapper-Klaus',
  'frisch-gewickelt': 'Frisch Gewickelt', 'doktor-schnabel': 'Doktor Schnabel', 'panda-paula': 'Panda Paula', 'wolfgang-wolf': 'Wolfgang Wolf', 'hai-herbert': 'Hai Herbert', 'mieze-moni': 'Mieze Moni',
  'eisbaer-edda': 'Eisbär Edda', 'donut-doris': 'Donut-Doris', 'ananas-anke': 'Ananas-Anke', 'koechin-kaethe': 'Küchenchefin Käthe', 'rentier-ronny': 'Rentier Ronny', 'christbaum-christa': 'Christbaum-Christa',
  'gluehwein-gerd': 'Glühwein-Gerd', 'boxer-bodo': 'Boxer Bodo', 'lil-ruecklicht': 'Lil Rücklicht', 'taucher-tim': 'Tiefen-Tim', 'lasso-lara': 'Lasso-Lara',
};
const ENDE = ' · Bot';

/** Name für einen neuen Bot mit diesem Outfit. Trägt es in der Runde schon ein Bot, bekommt der nächste die kleinste freie Nummer: „Kaktuskumpel 2“. */
export function botName(game, skin) {
  const name = OUTFIT_NAMEN[skin] || OUTFIT_NAMEN.wanderer, belegt = new Set();
  for (const p of game.players.values()) if (p.bot) belegt.add(p.name);
  let n = 1, voll = name + ENDE; while (belegt.has(voll)) voll = name + ' ' + ++n + ENDE;
  return voll;
}
