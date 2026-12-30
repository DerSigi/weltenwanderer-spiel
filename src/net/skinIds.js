// IDs von Skins, Gleitern, Siegesposen, Messern und Spielerkarten (Banner, Profilbild, Titel) für den Server (ohne Modelle): Prüfung von hello/look und zufällige Bots.
// Outfits der Serien (characters/skins/serien.js)
export const SERIEN_IDS = [
  'kapitaen-kumulus', 'die-nachteule', 'turbo-tina', 'herr-gemuese', 'frau-raureif', 'donnerwart', 'der-blechbaron', 'schildmaid-sigrun',
  'magnet-manni', 'schattenkatze', 'supertoni', 'quantenquirl', 'kurt-pfeilfein', 'meteorit-mira', 'kosmonautin-kira', 'mondschlosser-max',
  'admiral-aschfahl', 'glimmermeisterin', 'lehrling-pelle', 'helmjaegerin', 'ziggi-von-zeta', 'grauer-gustav', 'droide-piepsi', 'goldi-protokoll',
  'leerenlaeufer', 'pilotin-polaris', 'ninja-nebel', 'ninja-kirsche', 'ninja-giftgruen', 'samurai-sturm', 'stachel-sora', 'silber-saya',
  'fuchsmaske', 'mecha-mika', 'mondkriegerin', 'kampfmoench', 'ritter-rost', 'schwarzritter', 'goldritterin', 'drachenritter',
  'magier-murmel', 'hexe-holunder', 'waldlaeuferin', 'wikinger-wulf', 'koenig-kurt', 'prinzessin-pfeffer', 'hofnarr-hannes', 'barbarin-berta',
  'paladin-pius', 'fee-funkel', 'steingolem', 'kuerbis-kalle', 'klapper-klaus', 'neon-knochen', 'graf-gurgel', 'werwolf-willi',
  'frisch-gewickelt', 'bettlaken-bernd', 'teufelchen-tom', 'engel-erna', 'doktor-schnabel', 'vogelscheuche-vera', 'kaeptn-modergrog', 'brummi-baer',
  'panda-paula', 'hoppel-horst', 'rosa-hase', 'fuchs-frieda', 'wolfgang-wolf', 'loewe-leo', 'tiger-tilda', 'frosch-fred',
  'hai-herbert', 'pinguin-paul', 'enten-emil', 'glueckssau-gisela', 'mieze-moni', 'dackel-detlef', 'dino-dennis', 'drache-doro',
  'eisbaer-edda', 'bananen-benno', 'burger-boris', 'pommes-petra', 'donut-doris', 'tomaten-theo', 'orangen-ottilie', 'brokkoli-bert',
  'ananas-anke', 'kaese-konrad', 'gurken-gabi', 'dosen-dieter', 'koechin-kaethe', 'nikolaus-norbert', 'weihnachtsfrau-wanda', 'wichtel-willibald',
  'rentier-ronny', 'schneemann-sven', 'lebkuchen-lotte', 'nussknacker-nils', 'christbaum-christa', 'paeckchen-pia', 'krampus-korbinian', 'ski-silke',
  'gluehwein-gerd', 'stuermer-stefan', 'torfrau-tanja', 'korbjaeger-kevin', 'boxer-bodo', 'rockerin-rosa', 'dj-donnerbass', 'popstar-lilo',
  'lil-ruecklicht', 'feuerwehr-fiona', 'polier-pohl', 'rallye-rolf', 'taucher-tim', 'agent-anton', 'direktorin-dagmar', 'sheriff-sepp',
  'lasso-lara', 'piratin-pola', 'zirkus-zampano', 'clown-kuno', 'opa-ottmar', 'oma-ortrud'];
export const SKIN_IDS = ['wanderer', 'pfadfinderin', 'moos-laeufer', 'pilzpilot', 'kaktuskumpel', 'kupferfalke', 'glutschmied',
  'tiefseetaucher', 'nebelfuchs', 'sturmkraehe', 'frostzacke', 'blechwanderer', 'lichtritter',
  'ombrellone-olivio', 'raviolo-rotolante', 'pantofola-pazza', 'melanzana-maestro', 'lampadino-lunatico', 'tostapane-turbo',
  'formaggio-fortezza', 'spaghettone-spaziale',
  'bob-moos', 'der-stein', 'roundhouse-karl', 'herr-docht', 'elan-rakete', 'chef-bruell', 'onkel-schnupp', 'billie-eilig', 'stahl-toni', 'kristallo-sieben', 'elwis', 'tayla-flink',
  'der-frittenchef', 'don-gastro', 'herr-zufrieden', 'kaeptn-protz', 'lady-glamour', 'masse-maxe', 'der-kock', ...SERIEN_IDS];
// Bots ziehen nur aus jedem vierten Outfit: höchstens so viele verschiedene Figurennetze wie vor den Serien (Ladezeit, Speicher)
export const BOT_SKIN_IDS = SKIN_IDS.filter((_, i) => i % 4 === 0).slice(0, 41);
export const GLIDER_IDS = ['standard', 'pizza-schirm', 'melonensegel', 'papierflieger', 'ballonbuendel', 'blaetterdrache', 'sternenfaenger',
  'pfannenwender', 'spielzeugrakete', 'roter-teppich', 'e-gitarre', 'goldschirm',
  // vehicles/gliders-3.js
  'regenbogen', 'zielflagge', 'fliegenpilz', 'feuerstuhl', 'sternennacht', 'waldtarnschirm', 'wuestenschirm', 'leopardenschirm', 'milchkuh', 'sonnenaufgang', 'herzflieger', 'ozeanwelle', 'grinsekeks', 'gewitterfront', 'salamipizza', 'spinnweb', 'glueckskleeblatt', 'zuckerstange', 'neonraver', 'bienenschwarm', 'fledermausschwingen', 'drachenschwingen', 'smaragddrache', 'monarchfalter', 'blaufalter', 'adlerschwingen', 'engelsschwingen', 'sternschnuppe', 'libellenfluegel'];
export const SIEGPOSE_IDS = ['stolz', 'siegesruf', 'wache', 'jubel', 'salut', 'staubfrei', 'herzensgruss', 'schulterwaffe',
  'verbeugung', 'schattenboxen', 'muskelspiel', 'waffenhoch', 'feierabend', 'kniefall', 'salto',
  'heldenblick', 'nummer-eins', 'schleicher', 'denkerpose', 'kusshand', 'alle-meine', 'rockstar', 'rauchfahne', 'gewehrgitarre', 'schwebesitz', 'eingespielt'];
// Waffen-Skins: Sätze (weapons/saetze.js) und Waffen, für die es sie gibt (game/weapons.js)
export const SATZ_IDS = ['roentgen', 'spieluhr', 'gewitterglas', 'zirkus', 'sternenkarte', 'drachenei', 'yokai', 'welten', 'startbahn', 'kommtwieder', 'himmel', 'nachtschicht', 'ausverkauft', 'schwur', 'aldente'];
export const HAUT_WAFFEN = ['stechling', 'flintbuechse', 'wespe', 'grenzer', 'dreischlag', 'donnerhahn', 'hornisse', 'falkenauge', 'doppelzorn', 'sternbrecher'];
export const MESSER_IDS = ['feldmesser', 'feld-nachtwache', 'feld-unterholz', 'jagd-dachbodenfund', 'klapp-hosentasche', 'jagd-wellenstahl', 'klapp-haerteofen',
  'dolch-raureif', 'falter-quecksilber', 'jagd-dschungelkatze', 'klapp-abendglut', 'dolch-spinnenkeller', 'falter-giftkueche',
  'kralle-wellenstahl', 'dolch-tiefsee', 'falter-zuckerwatte', 'kralle-purpurnebel', 'kralle-vulkan', 'feld-goldrausch', 'karambit-creator',
  'feld-bretterbude', 'kukri-blank', 'beil-metzgerei', 'machete-gestruepp', 'jagd-bienenstock', 'klapp-platine', 'dolch-marmorsaal', 'feld-zuckerstange', 'machete-koi', 'kukri-sternenhimmel', 'falter-oelfilm', 'beil-marmorschwarz', 'kralle-drachenhaut', 'machete-magma', 'kukri-magma', 'wodkaflasche'];
// Spielerkarte (src/game/ausweis.js). Profilbilder: ein Porträt je Outfit und die eigenen Motive
export const BANNER_IDS = ['feldweg', 'stahlblech', 'waldtarn', 'altholz', 'fjordlicht', 'auwald', 'kugelfang', 'tafelland', 'hinterhof', 'inselknast', 'blutmond',
  'grossstadt', 'siegesgold', 'warnband', 'stadttarn', 'wuestentarn', 'sattelleder', 'glaspyramide', 'karbon', 'glutriss', 'polarlicht'];
export const BILD_IDS = [...SKIN_IDS, 'motiv-truhe', 'motiv-verband', 'motiv-gewehr', 'motiv-drohne', 'motiv-motorrad', 'motiv-heli', 'motiv-zombie', 'motiv-goldmesser',
  'motiv-scharfschuetze', 'motiv-kralle'];
export const TITEL_IDS = ['neuling', 'weltenwanderer', 'kistenknacker', 'frischluftfan', 'ruhiger-finger', 'stammgast', 'gipfelstuermer', 'tueroeffner',
  'flaggendieb', 'huegelkoenig', 'roter-draht', 'zombieschreck', 'wellenreiter', 'waffensammler', 'alter-hase', 'albtraum', 'seriensieger',
  'legende', 'spaetzuender', 'dauerlaeufer', 'sammelwut', 'frontschwein', 'knochenbrecher', 'unverwuestlich', 'dreierpack', 'dorfaeltester', 'grossmeister', 'snackpause', 'nur-gucken', 'mama-ruft', 'kein-plan', 'erst-kaffee', 'buschbewohner', 'heimwerker', 'dachschaden', 'gratis-loot', 'hauptfigur', 'campingurlauber', 'lag-schuld', 'chef-vom-dienst', 'beruflich-hier', 'unbezahlbar'];
/** Einzelstücke: Messer → Konto (Schlüssel wie profilKey), das es als einziges besitzt. Alle anderen sehen es nur im Spiel in dessen Hand, nie in Spind, Shop oder Fortschritt. */
export const NUR_FUER = { 'karambit-creator': 'sigi' };
/** Konten (Schlüssel wie profilKey), denen die Siegpunkte nie ausgehen. Zählt nur angemeldet, Siege und Ranglisten bleiben echt. */
export const ENDLOS_PUNKTE = ['sigi'];
/** Darf dieses Konto (profilKey des angemeldeten Namens, null = Gast) das Messer führen? */
export const darfMesser = (id, konto) => !Object.hasOwn(NUR_FUER, id) || NUR_FUER[id] === konto;
// Stücke aus der Werkstatt heißen 'w-…' und stehen nicht in den Listen. Wer eines nicht kennt, sieht die Grundfigur.
const werkstatt = (s) => typeof s === 'string' && /^w-[a-z0-9-]{1,32}$/.test(s);
export const cleanSkin = (s) => (SKIN_IDS.includes(s) || werkstatt(s) ? s : 'wanderer');
export const cleanGlider = (g) => (GLIDER_IDS.includes(g) || werkstatt(g) ? g : 'standard');
export const cleanSiegpose = (p) => (SIEGPOSE_IDS.includes(p) ? p : 'stolz');
export const cleanMesser = (m) => (MESSER_IDS.includes(m) ? m : 'feldmesser');
/** Waffen-Skins { <Waffe>: <Satz> }: nur Bekanntes, in fester Reihenfolge. Ohne Skin fehlt die Waffe. */
export const cleanHaut = (h) => Object.fromEntries(HAUT_WAFFEN.filter(w => h && typeof h === 'object' && Object.hasOwn(h, w) && SATZ_IDS.includes(h[w])).map(w => [w, h[w]]));
/** Spielerkarte { banner, bild, titel }, Unbekanntes wird zum Standard */
export const cleanAusweis = (a) => ({ banner: BANNER_IDS.includes(a?.banner) ? a.banner : 'feldweg', bild: BILD_IDS.includes(a?.bild) ? a.bild : 'wanderer', titel: TITEL_IDS.includes(a?.titel) ? a.titel : 'neuling' });
/** Spielerkarte für einen Bot: aus der Nummer, damit er überall gleich aussieht. Das Bild passt zum Outfit. */
export const botAusweis = (n, skin) => cleanAusweis({ banner: BANNER_IDS[n * 5 % BANNER_IDS.length], bild: skin, titel: TITEL_IDS[n * 7 % TITEL_IDS.length] });
/** Käufe aus dem Shop: Liste 'kategorie:id', aus einer Kiste 'kategorie:id@kiste', ein ganzer Satz Waffen-Skins 'satz:id@gezahlt'. Unbekannte IDs bleiben erhalten, damit ein älterer Host keine Käufe löscht. */
export const cleanKauf = (l) => (Array.isArray(l) ? [...new Set(l.filter(k => typeof k === 'string' && /^(skin|gleiter|emote|pose|messer|banner|bild|titel|waffe|satz):[a-z0-9-]{1,40}(@[a-z0-9-]{1,20})?$/.test(k)))].sort().slice(0, 800) : []);
