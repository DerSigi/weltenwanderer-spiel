// IDs von Skins, Gleitern und Siegesposen für den Server (ohne Modelle): Prüfung von hello/look und zufällige Bots.
export const SKIN_IDS = ['wanderer', 'pfadfinderin', 'moos-laeufer', 'pilzpilot', 'kaktuskumpel', 'kupferfalke', 'glutschmied',
  'tiefseetaucher', 'nebelfuchs', 'sturmkraehe', 'frostzacke', 'blechwanderer', 'lichtritter',
  'ombrellone-olivio', 'raviolo-rotolante', 'pantofola-pazza', 'melanzana-maestro', 'lampadino-lunatico', 'tostapane-turbo',
  'formaggio-fortezza', 'spaghettone-spaziale'];
export const GLIDER_IDS = ['standard', 'pizza-schirm', 'melonensegel', 'papierflieger', 'ballonbuendel', 'blaetterdrache', 'sternenfaenger'];
export const SIEGPOSE_IDS = ['stolz', 'siegesruf', 'wache', 'jubel', 'salut', 'staubfrei', 'herzensgruss', 'schulterwaffe',
  'verbeugung', 'schattenboxen', 'muskelspiel', 'waffenhoch', 'feierabend', 'kniefall', 'salto'];
export const cleanSkin = (s) => (SKIN_IDS.includes(s) ? s : 'wanderer');
export const cleanGlider = (g) => (GLIDER_IDS.includes(g) ? g : 'standard');
export const cleanSiegpose = (p) => (SIEGPOSE_IDS.includes(p) ? p : 'stolz');
/** Käufe aus dem Shop: Liste 'kategorie:id'. Unbekannte IDs bleiben erhalten, damit ein älterer Host keine Käufe löscht. */
export const cleanKauf = (l) => (Array.isArray(l) ? [...new Set(l.filter(k => typeof k === 'string' && /^(skin|gleiter|emote|pose):[a-z0-9-]{1,40}$/.test(k)))].sort().slice(0, 300) : []);
