// Skin-IDs für den Server (ohne Modelle): Prüfung von hello.skin und zufällige Bot-Skins.
export const SKIN_IDS = ['wanderer', 'pfadfinderin', 'moos-laeufer', 'pilzpilot', 'kaktuskumpel', 'kupferfalke', 'glutschmied',
  'tiefseetaucher', 'nebelfuchs', 'sturmkraehe', 'frostzacke', 'blechwanderer', 'lichtritter'];
export const cleanSkin = (s) => (SKIN_IDS.includes(s) ? s : 'wanderer');
