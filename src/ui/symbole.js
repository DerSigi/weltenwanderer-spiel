// Eigene Symbole für Spielarten, Orte im Menü, Ausrüstung und Meldungen. Regel: helle Form, dazu genau ein Teil im Licht der Welt (Klasse l),
// so wie im Logo die Nadel und der Ring. Raster 24 × 24, Linien 1,8 breit, runde Enden, 2 Einheiten Rand. f = gefüllt statt Linie.
// Waffen haben echte Umrisse aus den Modellen (waffenSymbole.js, erzeugt von tools/waffensymbole.mjs).
// Benutzen: symbol('bombe') → SVG-Text, Größe über font-size, Farbe über color. Neues Symbol: eine Zeile in SYMBOLE. Ansehen: node tools/stilblatt.mjs
import { WAFFEN_SYMBOLE } from './waffenSymbole.js';

const p = (d, cls) => `<path${cls ? ` class="${cls}"` : ''} d="${d}"/>`, k = (x, y, r, cls) => `<circle${cls ? ` class="${cls}"` : ''} cx="${x}" cy="${y}" r="${r}"/>`;
export const SYMBOLE = {
  // Spielarten (Schlüssel = ID in MODI)
  royale: p('M4 11a8 8 0 0 1 16 0zM4 11l7 7M20 11l-7 7M12 11v7') + p('M9.5 18.5h5v3h-5z', 'l'),
  dm: k(12, 12, 6.5) + p('M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5', 'l'),
  tdm: k(7, 7, 3) + p('M2 20.5c0-9 10-9 10 0') + k(17, 7, 3, 'l') + p('M14.5 13.8c3.5-1.8 7.5.5 7.5 6.7', 'l'),
  gungame: p('M3 20h5v-5h5v-5h5V5h3') + p('M5 8l4-4 4 4M9 4v7', 'l'),
  ctf: p('M6 21.5V3') + p('M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0z', 'l'),
  koth: p('M2.5 20.5C7 20 8 12 12 12s5 8 9.5 8.5z') + p('M7.5 8l-1-5 3.5 2.5L12 2l2 3.5L17.5 3l-1 5z', 'l'),
  herrschaft: p('M12 9v5M12 14l-5 3M12 14l5 3') + k(12, 5.5, 3, 'l') + k(5, 18.5, 2.8) + k(19, 18.5, 2.8),
  marken: p('M8.5 3L12 9l3.5-6') + p('M7.5 11.5a4.5 4.5 0 0 1 9 0V17a4.5 4.5 0 0 1-9 0zM10.5 13h3M10.5 16h3', 'l'),
  geldraub: p('M9 7C4 10 3 14 3 17c0 3 2 4.5 5 4.5h8c3 0 5-1.5 5-4.5 0-3-1-7-6-10zM8 3h8l-1.5 4h-5z') + p('M14.5 12.5c-3-1.5-5 0-5 2.5s2 4 5 2.5M8.5 14.3h4M8.5 16.3h4', 'l'),
  bombe: p('M4 9h16v12H4zM8 9V6h8v3M7.5 17.5h3') + p('M7.5 12.5h4M15.5 12.5h.01M15.5 17h.01M12 6V2.5', 'l'),
  zombies: p('M7 21.5V12M7 13V6.5a1.5 1.5 0 0 1 3 0V11M10 10.5V4a1.5 1.5 0 0 1 3 0v6.5M13 10.5V5a1.5 1.5 0 0 1 3 0v7M16 11.5l1.5-3a1.5 1.5 0 0 1 2.7 1.3C19 13 18.5 17 16 19v2.5') + p('M3 21.5h18', 'l'),
  surf: p('M2.5 20.5L21 7v13.5z') + p('M4 13l7-5M6 8.5l5-3.5M14 4.5a1.5 1.5 0 1 1-.01 0', 'l'),
  // Orte im Menü
  spielen: p('M5 21.5V11a7 7 0 0 1 14 0v10.5M3 21.5h18') + p('M12 8.5l3 5.5-3-1.5L9 14z', 'l'),
  ausruestung: p('M3 21l8.5-8.5M12.5 7.5l4 4M9.5 6.5L13 3l8 8-3.5 3.5z') + p('M4 5l4 4M4 5v3M4 5h3', 'l'),
  karriere: p('M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5zM8.5 17h7') + k(12, 10, 3.3, 'l'),
  shop: p('M4 9.5V21h16V9.5M9.5 21v-6h5v6') + p('M3 9.5L5 4h14l2 5.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z', 'l'),
  einstellungen: p('M4 6.5h9M19 6.5h1M4 12h2M12 12h8M4 17.5h7M17 17.5h3') + k(16, 6.5, 2.3, 'l') + k(9, 12, 2.3, 'l') + k(14, 17.5, 2.3, 'l'),
  neuigkeiten: p('M4 10v5h3l8 4.5v-14L7 10zM7 15l1.5 5.5') + p('M18.5 9.5a4 4 0 0 1 0 6', 'l'),
  freunde: k(9, 8, 3.5) + p('M2.5 20.5c0-9 13-9 13 0') + p('M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14c2.5 1 3.5 3.5 3.5 6.5', 'l'),
  clan: p('M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z') + p('M8.5 10l3.5-2.5 3.5 2.5M8.5 14.5L12 12l3.5 2.5', 'l'),
  statistik: p('M4 3.5v17h17') + p('M8 16v-4M12.5 16V8M17 16v-6', 'l'),
  aufgaben: p('M5 4h14v17H5zM9.5 2.5h5v3h-5z') + p('M8.5 13l2.5 2.5 4.5-5', 'l'),
  pass: p('M5 2.5h12a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H5zM9 17.5h6') + k(12, 10, 3.5, 'l') + p('M8.5 10h7', 'l'),
  karte: p('M3 6l6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5zM9 3.5V18M15 6v14.5') + p('M5.5 14c2-3 3.5 1 6-1.5s3-2 6.5-4', 'l'),
  werkbank: p('M2.5 12h19M5 12v9M19 12v9M5 16.5h14') + p('M8 8.5L14 3l3 3-5.5 5.5', 'l'),
  outfit: p('M8.5 3L3 6l1.5 5L7 10v11h10V10l2.5 1L21 6l-5.5-3') + p('M8.5 3a3.5 3.5 0 0 0 7 0', 'l'),
  gleiter: p('M2.5 10C6 4 18 4 21.5 10L12 8.5zM6 10l6 9 6-9') + k(12, 20, 1.5, 'l'),
  emote: k(12, 5, 2.3) + p('M12 9v6M12 15l-4 6M12 15l4 5M12 10.5l6-4M12 10.5L6 13') + p('M3 5.5l2 1M4.5 2.5L6 4.5M20.5 12l-2-.5', 'l'),
  siegpose: p('M7 3h10v5a5 5 0 0 1-10 0zM12 13v4M8 21h8M9.5 21c0-3 5-3 5 0') + p('M7 4.5H3.5c0 4 1.5 5 3.5 5.5M17 4.5h3.5c0 4-1.5 5-3.5 5.5', 'l'),
  banner: p('M5 2.5v19M5 4h15l-3.5 5L20 14H5') + p('M8.5 9h5', 'l'),
  profilbild: p('M4 3.5h16v17H4zM7.5 20.5c.5-3.5 2.3-5 4.5-5s4 1.5 4.5 5') + k(12, 10.5, 3, 'l'), titel: p('M4 6.5h16v8H4zM4 9L1.5 6M20 9l2.5-3') + p('M8 10.5h8M9 14.5v5l3-2 3 2v-5', 'l'),
  kiste: p('M3 10h18v10.5H3zM3 10l2-5.5h14l2 5.5') + p('M10 10h4v4h-4z', 'l'),
  // Ausrüstung und Beute
  schild: p('M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z') + p('M12 7v9', 'l'),
  ruestung: p('M7 3L4 5v6l1.5 2v7.5h13V13L20 11V5l-3-2-1.5 3.5h-7z') + p('M8.5 11h7M8.5 15.5h7', 'l'),
  helm: p('M3.5 15C3.5 1.5 20.5 1.5 20.5 15l-1 1.5h-15zM16.5 16.5v3a3 3 0 0 1-3 2') + p('M7 12h10', 'l'),
  verband: p('M4.5 7h15v12.5h-15zM9 7V4h6v3') + p('M12 10v6.5M8.7 13.2h6.6', 'l'),
  binde: k(10, 10, 6.5) + p('M10 16.5h11v-4.8h-4.7') + k(10, 10, 2, 'l'),
  flick: p('M14.5 9.5L4.5 19.5M8 16l3.5 3.5M14 5a5 5 0 0 0 5.5 6.5') + p('M14 5l3 1.5L19.5 11.5', 'l'),
  kopf: k(12, 9.5, 5) + p('M4 21.5c0-8 16-8 16 0') + p('M12 1.5v5M4.5 9.5h5M14.5 9.5h5', 'l'),
  synergie: p('M10.5 13.5L7 17a3.5 3.5 0 0 1-5-5l3.5-3.5a3.5 3.5 0 0 1 5 0') + p('M13.5 10.5L17 7a3.5 3.5 0 0 1 5 5l-3.5 3.5a3.5 3.5 0 0 1-5 0', 'l'),
  munition: p('M5 20.5V9.5C5 6 6.5 4.5 7 3c.5 1.5 2 3 2 6.5v11zM15 20.5V9.5c0-3.5 1.5-5 2-6.5.5 1.5 2 3 2 6.5v11z') + p('M5 17h4M15 17h4', 'l'),
  visier: k(12, 12, 8.5) + p('M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5') + k(12, 12, 1.2, 'l f'),
  lauf: p('M2.5 9.5h13v5h-13zM15.5 11h3v2h-3z') + p('M20.5 8v8M5.5 9.5v5M9 9.5v5', 'l'),
  schaft: p('M3 7l9 1 9-1v5h-5l-3 3H9l-4 4H3z') + p('M6 11h6', 'l'),
  magazin: p('M8 3h8l1 18H7z') + p('M10 7h4M10 11h4M10 15h4', 'l'),
  griff: p('M3 5h18v4H3zM9 9l-1.5 12h6L14 9') + p('M10.2 13h2.6M10 17h2.6', 'l'),
  inventar: p('M3.5 3.5h7v7h-7zM13.5 13.5h7v7h-7zM3.5 13.5h7v7h-7z') + p('M13.5 3.5h7v7h-7z', 'l'),
  // Ereignisse der Runde
  kopfgeld: p('M5 3h14v18H5zM8.5 17.5h7') + k(12, 10, 3.5, 'l') + p('M12 5v3M12 12v3M7 10h3M14 10h3', 'l'),
  lieferung: p('M3 7.5L12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9') + p('M7.5 5.3l9 4.5V14', 'l'),
  tresor: p('M3 3.5h18v15.5H3zM6 19v2.5M18 19v2.5') + k(11, 11.3, 3.8, 'l') + p('M11 7.5v7.6M7.2 11.3h7.6', 'l') + p('M18 9v4.5'),
  haendler: p('M12 3l9 9-9 9-9-9z') + p('M14.5 9.5c-2.5-1.5-5-.5-5 1 0 2.5 5 1 5 3.3 0 1.7-3 2.2-5 .7M12 7.5v9', 'l'),
  rueckkehr: p('M12 21.5V10M8 13.5L12 9.5l4 4') + p('M5.5 18a9 9 0 1 1 13 0', 'l'),
  beuteportal: k(12, 12, 9) + p('M12 6.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z', 'l'),
  lootdrop: p('M4 9a8 7 0 0 1 16 0zM4 9l5.5 6M20 9l-5.5 6') + p('M8 15h8v6.5H8zM8 18h8', 'l'),
  sturm: p('M3 8h11a3 3 0 1 0-3-3M3 16h8a3 3 0 1 1-3 3') + p('M3 12h15a3 3 0 1 1-3 3', 'l'),
  ping: p('M12 21.5C7 15.5 5 12.5 5 9.5a7 7 0 0 1 14 0c0 3-2 6-7 12z') + k(12, 9.5, 2.3, 'l'),
  // Markierungen und Heilrad
  gegner: k(12, 12, 8.5) + p('M12 2v5M12 17v5M2 12h5M17 12h5') + k(12, 12, 1.8, 'l f'),
  achtung: p('M12 3.5L21.5 20h-19z') + p('M12 9.5v5M12 17v.3', 'l'),
  hilfe: k(9, 6.5, 3) + p('M3.5 20.5c0-9.5 11-9.5 11 0') + p('M18.5 4v7M18.5 14.5v.3', 'l'),
  beute: p('M3.5 10.5h17V20h-17zM3.5 10.5c0-8 17-8 17 0') + p('M10 10.5h4v4h-4z', 'l'),
  medkit: p('M3 8h18v12H3zM8.5 8V4.5h7V8') + p('M12 11v6M9 14h6', 'l'),
  aderpresse: p('M7.5 3v18M16.5 3v18M7.5 9.5h9M7.5 14.5h9') + p('M4 12h16', 'l'),
  versorgung: p('M4 8l8-4.5L20 8v8.5L12 21l-8-4.5zM4 8l8 4.5L20 8') + p('M12 12.5V21', 'l'),
  ton: p('M3 9.5v5h4l5.5 4.5V5L7 9.5z') + p('M16 9c1.7 1.8 1.7 4.2 0 6M18.8 6.5c3.2 3.2 3.2 7.8 0 11', 'l'), stumm: p('M3 9.5v5h4l5.5 4.5V5L7 9.5z') + p('M16 9.5l5 5M21 9.5l-5 5', 'l'),
  // Allgemein
  sieg: p('M4 18.5L3 7l5.5 4.5L12 4l3.5 7.5L21 7l-1 11.5z') + p('M4.5 21.5h15', 'l'),
  siegpunkt: k(12, 12, 9) + p('M12 6.5l2 3.8 4.2.7-3 3 .7 4.2-3.9-2-3.9 2 .7-4.2-3-3 4.2-.7z', 'l'),
  schloss: p('M5 10.5h14V21H5zM8 10.5V7.5a4 4 0 0 1 8 0v3') + p('M12 14.5v2.5', 'l'),
  haken: p('M4 12.5l5.5 5.5L20 6.5', 'l'), zu: p('M5.5 5.5l13 13M18.5 5.5l-13 13'), plus: p('M12 4.5v15M4.5 12h15'), minus: p('M4.5 12h15'),
  links: p('M15 4.5L7.5 12l7.5 7.5'), rechts: p('M9 4.5l7.5 7.5L9 19.5'), zeit: k(12, 12, 9) + p('M12 6.5V12l3.5 2.5', 'l'), suchen: k(10.5, 10.5, 6.5) + p('M15.5 15.5l5.5 5.5', 'l'),
};
/** Symbol als SVG-Text. Unbekannte Namen geben einen leeren Text. */
export const symbol = (name, cls = '') => (SYMBOLE[name] ? `<svg class="ww-symbol ${cls}" viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[name]}</svg>` : '');
/** Umriss einer Waffe (id aus WEAPONS, 'messer' oder 'messer:<id>'), 100 × 40, Lauf nach links */
export const waffenSymbol = (id, cls = '') => { const d = WAFFEN_SYMBOLE[String(id).split(':')[0]]; return d ? `<svg class="ww-waffe ${cls}" viewBox="0 0 100 40" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>` : ''; };
