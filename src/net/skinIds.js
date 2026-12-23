// IDs von Skins, Gleitern, Siegesposen und Messern für den Server (ohne Modelle): Prüfung von hello/look und zufällige Bots.
export const SKIN_IDS = ['wanderer', 'pfadfinderin', 'moos-laeufer', 'pilzpilot', 'kaktuskumpel', 'kupferfalke', 'glutschmied',
  'tiefseetaucher', 'nebelfuchs', 'sturmkraehe', 'frostzacke', 'blechwanderer', 'lichtritter',
  'ombrellone-olivio', 'raviolo-rotolante', 'pantofola-pazza', 'melanzana-maestro', 'lampadino-lunatico', 'tostapane-turbo',
  'formaggio-fortezza', 'spaghettone-spaziale',
  'bob-moos', 'der-stein', 'roundhouse-karl', 'herr-docht', 'elan-rakete', 'chef-bruell', 'onkel-schnupp', 'billie-eilig', 'stahl-toni', 'kristallo-sieben', 'elwis', 'tayla-flink',
  'der-frittenchef', 'don-gastro', 'herr-zufrieden', 'kaeptn-protz', 'lady-glamour', 'masse-maxe', 'der-kock'];
export const GLIDER_IDS = ['standard', 'pizza-schirm', 'melonensegel', 'papierflieger', 'ballonbuendel', 'blaetterdrache', 'sternenfaenger',
  'pfannenwender', 'spielzeugrakete', 'roter-teppich', 'e-gitarre', 'goldschirm'];
export const SIEGPOSE_IDS = ['stolz', 'siegesruf', 'wache', 'jubel', 'salut', 'staubfrei', 'herzensgruss', 'schulterwaffe',
  'verbeugung', 'schattenboxen', 'muskelspiel', 'waffenhoch', 'feierabend', 'kniefall', 'salto'];
export const MESSER_IDS = ['feldmesser', 'feld-nachtwache', 'feld-unterholz', 'jagd-dachbodenfund', 'klapp-hosentasche', 'jagd-wellenstahl', 'klapp-haerteofen',
  'dolch-raureif', 'falter-quecksilber', 'jagd-dschungelkatze', 'klapp-abendglut', 'dolch-spinnenkeller', 'falter-giftkueche',
  'kralle-wellenstahl', 'dolch-tiefsee', 'falter-zuckerwatte', 'kralle-purpurnebel', 'kralle-vulkan', 'feld-goldrausch', 'karambit-creator'];
/** Einzelstücke: Messer → Konto (Schlüssel wie profilKey), das es als einziges besitzt. Alle anderen sehen es nur im Spiel in dessen Hand, nie in Spind, Shop oder Fortschritt. */
export const NUR_FUER = { 'karambit-creator': 'sigi' };
/** Darf dieses Konto (profilKey des angemeldeten Namens, null = Gast) das Messer führen? */
export const darfMesser = (id, konto) => !Object.hasOwn(NUR_FUER, id) || NUR_FUER[id] === konto;
// Stücke aus der Werkstatt heißen 'w-…' und stehen nicht in den Listen. Wer eines nicht kennt, sieht die Grundfigur.
const werkstatt = (s) => typeof s === 'string' && /^w-[a-z0-9-]{1,32}$/.test(s);
export const cleanSkin = (s) => (SKIN_IDS.includes(s) || werkstatt(s) ? s : 'wanderer');
export const cleanGlider = (g) => (GLIDER_IDS.includes(g) || werkstatt(g) ? g : 'standard');
export const cleanSiegpose = (p) => (SIEGPOSE_IDS.includes(p) ? p : 'stolz');
export const cleanMesser = (m) => (MESSER_IDS.includes(m) ? m : 'feldmesser');
/** Käufe aus dem Shop: Liste 'kategorie:id', aus einer Kiste 'kategorie:id@kiste'. Unbekannte IDs bleiben erhalten, damit ein älterer Host keine Käufe löscht. */
export const cleanKauf = (l) => (Array.isArray(l) ? [...new Set(l.filter(k => typeof k === 'string' && /^(skin|gleiter|emote|pose|messer):[a-z0-9-]{1,40}(@[a-z0-9-]{1,20})?$/.test(k)))].sort().slice(0, 300) : []);
