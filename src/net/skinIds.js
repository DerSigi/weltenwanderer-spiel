// Skin- und Gleiter-IDs für den Server (ohne Modelle): Prüfung von hello/look und zufällige Bot-Skins.
export const SKIN_IDS = ['wanderer', 'pfadfinderin', 'moos-laeufer', 'pilzpilot', 'kaktuskumpel', 'kupferfalke', 'glutschmied',
  'tiefseetaucher', 'nebelfuchs', 'sturmkraehe', 'frostzacke', 'blechwanderer', 'lichtritter',
  'ombrellone-olivio', 'raviolo-rotolante', 'pantofola-pazza', 'melanzana-maestro', 'lampadino-lunatico', 'tostapane-turbo',
  'formaggio-fortezza', 'spaghettone-spaziale'];
export const GLIDER_IDS = ['standard', 'pizza-schirm', 'melonensegel', 'papierflieger', 'ballonbuendel', 'blaetterdrache', 'sternenfaenger'];
export const cleanSkin = (s) => (SKIN_IDS.includes(s) ? s : 'wanderer');
export const cleanGlider = (g) => (GLIDER_IDS.includes(g) ? g : 'standard');
