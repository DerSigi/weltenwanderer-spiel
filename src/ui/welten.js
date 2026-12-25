// Die Welten (= Karten) in Farbe und Zeichen: Akzentfarbe fürs Menü, Licht im Portal, Stempel im Reisepass, Ort auf der Reisekarte.
// Neue Karte: hier einen Eintrag ergänzen, sonst gilt das Portallicht. Beschreibung in STIL.md. Ohne three.js und ohne Bilder, läuft auch in Node.
//  licht = Akzentfarbe (hell genug für dunkle Schrift darauf, mindestens 7:1 auf --nacht) · land = Zeile im Pass und auf der Karte
//  ort = Platz auf der Reisekarte in Prozent [x, y] · motiv = Zeichnung für Stempel und Karte, viewBox 0 0 48 48, nur Linien
export const PORTALLICHT = '#6fe0cf';
export const WELTEN = {
  insel: { licht: '#a5d67c', land: 'Lindenau', ort: [27, 36], motiv: '<path d="M17 40l3-18h8l3 18M14 40h20M24 22V9M24 15L10 8l3-3 11 7 11-7 3 3-14 7M22 40v-6h4v6"/>' },
  fjord: { licht: '#8ed2f2', land: 'Nordmeer', ort: [40, 11], motiv: '<path d="M4 34L17 12l7 11 5-7 15 18M12 20l5 4 4-3M6 40c4-3 7 3 12 0s8 3 12 0 8 3 12 0"/>' },
  mesa: { licht: '#f2946b', land: 'Rotes Land', ort: [13, 57], motiv: '<path d="M5 39h38M9 39l3-20h13l2 9h8l4 11M12 26h14M16 19v-3h6v3M36 13a4 4 0 1 1-.1 0"/>' },
  delta: { licht: '#66d6a4', land: 'Südküste', ort: [31, 76], motiv: '<path d="M24 26c-9 1-14-4-13-9 1-6 8-5 10-8 4-4 12-2 13 3 5 1 6 9 0 12-3 2-6 2-10 2zM24 26v6M24 30c-5 0-8 4-9 9M24 30c5 0 8 4 9 9M24 32v7M7 42h34"/>' },
  stadt: { licht: '#ff8fc0', land: 'Eisenhafen', ort: [55, 30], motiv: '<path d="M8 40V8h5v32M13 11h26l-26 7M33 13v9M30 22h6v5h-6zM18 40V30h12v10M22 34h4M4 40h40"/>' },
  ahrweiler: { licht: '#f08a97', land: 'Ahrtal', ort: [47, 40], motiv: '<path d="M11 40V18h26v22M11 18v-5h4v3h5v-3h8v3h5v-3h4v5M18 40V31a6 6 0 0 1 12 0v9M17 23v3M31 23v3M7 40h34"/>' },
  viertel: { licht: '#eaa676', land: 'Speicherstadt', ort: [56, 19], motiv: '<path d="M10 40V18l6-8 6 8v22M22 40V18l8-9 8 9v22M14 23h4M14 30h4M27 22h6M27 29h6M30 9V5M6 40h36"/>' },
  weisseshaus: { licht: '#bccff5', land: 'Washington', ort: [11, 30], motiv: '<path d="M6 40V24h36v16M15 24l9-7 9 7M17 24v16M22 24v16M26 24v16M31 24v16M4 40h40M24 17V8h7l-2 2 2 2h-7"/>' },
  bank: { licht: '#e9cd6e', land: 'Notenbank', ort: [60, 45], motiv: '<path d="M24 7a17 17 0 1 1-.1 0M24 15a9 9 0 1 1-.1 0M24 15v-3M24 33v3M15 24h-3M33 24h3M24 24l5-5"/>' },
  alcatraz: { licht: '#a9c4d8', land: 'Kalifornien', ort: [6, 43], motiv: '<path d="M8 36l4-9h24l4 9M14 27v-7h14v7M31 27V9h5v18M29 9h9M33.5 9V6M4 40c4-3 7 3 12 0s8 3 12 0 8 3 16 0"/>' },
  louvre: { licht: '#c4b2ff', land: 'Paris', ort: [41, 50], motiv: '<path d="M6 38L24 12l18 26zM24 12v26M15 25h18M12 38l12-13 12 13M10 32l5 6M38 32l-5 6"/>' },
  wiesn: { licht: '#7fb4ff', land: 'München', ort: [53, 57], motiv: '<path d="M24 6a15 15 0 1 1-.1 0M24 6v30M9 21h30M13.5 10.5l21 21M34.5 10.5l-21 21M24 21L15 42M24 21l9 21M10 42h28"/>' },
  reichstag: { licht: '#d9d08c', land: 'Berlin', ort: [64, 32], motiv: '<path d="M5 40V25h38v15M15 25c0-13 18-13 18 0M24 15V9M19 17l-1 8M29 17l1 8M17 25v15M31 25v15M22 40v-9h4v9M3 40h42"/>' },
  grandcentral: { licht: '#74d3dc', land: 'New York', ort: [17, 20], motiv: '<path d="M24 7a10 10 0 1 1-.1 0M24 11v6l4 3M8 41V29h32v12M14 41v-6a3 3 0 0 1 6 0v6M28 41v-6a3 3 0 0 1 6 0v6M5 41h38"/>' },
  luxor: { licht: '#f7bd62', land: 'Oberägypten', ort: [67, 74], motiv: '<path d="M22 40l1-28 3-5 3 5 1 28M18 40h16M4 40l9-14 7 10M34 18a4 4 0 1 1 7 3M37 40l3-8 4 8"/>' },
  himeji: { licht: '#ffb0c4', land: 'Japan', ort: [89, 45], motiv: '<path d="M10 40l3-9h22l3 9M8 31c4 0 6-3 8-6h16c2 3 4 6 8 6M16 25v-4M32 25v-4M12 21c4 0 5-3 7-6h10c2 3 3 6 7 6M20 15c2 0 3-3 4-6 1 3 2 6 4 6M21 40v-5h6v5"/>' },
  calvarienberg: { licht: '#f4b98d', land: 'Ahrweiler', ort: [43, 31], motiv: '<path d="M14 40V22l10-9 10 9v18M24 13V5M21 8h6M21 40v-7a3 3 0 0 1 6 0v7M24 21a2.5 2.5 0 1 1-.1 0M5 40c5-1 6-5 9-7M43 40c-5-1-6-5-9-7"/>' },
  zufall: { licht: PORTALLICHT, land: 'Unbekannt', ort: [78, 20], motiv: '<path d="M24 5a19 19 0 1 1-.1 0M24 11l4 11-4-2-4 2zM24 37l-4-11 4 2 4-2z"/>' },
};
const LEER = { licht: PORTALLICHT, land: 'Zwischen den Welten', ort: [50, 50], motiv: WELTEN.zufall.motiv };
export const welt = (id) => WELTEN[id] || LEER;
/** Oberfläche in das Licht einer Welt tauchen (ohne Angabe: Portallicht). el = nur für diesen Teil der Seite */
export function setzeWelt(id, el = document.documentElement) { el.style.setProperty('--welt', welt(id).licht); el.dataset.welt = id || ''; }
/** Motiv einer Welt als SVG, Linien in der Textfarbe */
export const weltMotiv = (id, cls = '') => `<svg class="ww-motiv ${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${welt(id).motiv}</svg>`;
