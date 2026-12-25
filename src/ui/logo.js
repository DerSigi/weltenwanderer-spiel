// Zeichen und Schriftzug. Das W trägt in der Mitte eine Kompassnadel, die nach oben aus dem Portalring hinausführt.
// Der Ring leuchtet immer im Licht der Welt (--welt), das W bleibt hell. Kleinste Größe: 16 px. Nie drehen, nie in Kästen setzen.
/** Linien des Zeichens im Quadrat 0…100 (die Nadel ragt bis y = 2) */
export const RING = 'M60.4 8.28A43 43 0 1 1 39.6 8.28', W_FORM = 'M17 34H27L37 60 50 2 63 60 73 34H83L64.5 80 50 38 35.5 80Z';
export const zeichen = (cls = '') => `<svg class="ww-logo ${cls}" viewBox="3 0 94 97" aria-hidden="true"><path class="ring" d="${RING}"/><path class="w" d="${W_FORM}"/></svg>`;
/** Zeichen und Name nebeneinander; der Name ist echter Text */
export const schriftzug = () => `${zeichen()}<span class="ww-name">Weltenwanderer</span>`;
