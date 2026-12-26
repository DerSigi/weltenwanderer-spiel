// Tastenbelegung: jeder Spieler legt seine Tasten selbst fest (Menü → Steuerung, src/ui/steuerung.js).
//
// Prinzip: Im Spielcode steht überall die STANDARDTASTE einer Aktion (`e.code === 'KeyE'`, `keys.KeyW`). Bevor ein Druck dort ankommt,
// übersetzt runter() die wirklich gedrückte Taste (oder Maustaste, Mausrad) in diese Standardtaste. Der Spielcode kennt die Belegung nicht.
//
// Neue Taste im Spiel: eine Zeile in AKTIONEN, im keydown von main.js mit der Standardtaste vergleichen, Hinweise mit kbd('KeyE') schreiben.
// Keine eigenen keydown-Listener für Spieltasten. Muss es doch einer sein (Lobby): `deute(e.code)` statt `e.code`.
//
// Codes: KeyboardEvent.code, dazu Mouse0 bis Mouse4 und WheelUp/WheelDown.
import { profilKey } from '../net/profile.js';
import { kontoName } from './konto.js';

/** code: Standardtaste und Name der Aktion im Spielcode. zweit: zweite Standardtaste. ort 'fahrzeug': gilt nur im Fahrzeug und hat dort Vorrang.
 *  fz: allgemeine Aktion, die auch im Fahrzeug wirkt und deshalb keine Taste mit den Fahrzeug-Aktionen teilen darf. */
export const AKTIONEN = [
  { code: 'KeyW', zweit: 'ArrowUp', name: 'Vorwärts', gruppe: 'Bewegung', fz: 1 },
  { code: 'KeyS', zweit: 'ArrowDown', name: 'Rückwärts', gruppe: 'Bewegung', fz: 1 },
  { code: 'KeyA', zweit: 'ArrowLeft', name: 'Links', gruppe: 'Bewegung', fz: 1 },
  { code: 'KeyD', zweit: 'ArrowRight', name: 'Rechts', gruppe: 'Bewegung', fz: 1 },
  { code: 'ShiftLeft', zweit: 'ShiftRight', name: 'Sprinten', gruppe: 'Bewegung', fz: 1 },
  { code: 'Space', name: 'Springen, klettern, Schirm öffnen', gruppe: 'Bewegung', fz: 1 },
  { code: 'KeyC', name: 'Ducken, im Sprint rutschen', gruppe: 'Bewegung' },
  { code: 'KeyZ', zweit: 'KeyY', name: 'Hinlegen', gruppe: 'Bewegung' },
  { code: 'Mouse0', name: 'Schießen, Messerhieb', gruppe: 'Kampf', fz: 1 },
  { code: 'Mouse2', name: 'Zielen, Messerstich', gruppe: 'Kampf', fz: 1 },
  { code: 'KeyR', name: 'Nachladen, bei vollem Magazin ansehen', gruppe: 'Kampf', fz: 1 },
  { code: 'KeyI', name: 'Waffe oder Messer ansehen', gruppe: 'Kampf', fz: 1 },
  { code: 'Digit1', name: 'Erste Waffe', gruppe: 'Kampf', fz: 1 },
  { code: 'Digit2', name: 'Zweite Waffe', gruppe: 'Kampf', fz: 1 },
  { code: 'Digit3', name: 'Messer', gruppe: 'Kampf', fz: 1 },
  { code: 'WheelDown', zweit: 'WheelUp', name: 'Waffe wechseln', gruppe: 'Kampf', fz: 1 },
  { code: 'KeyG', name: 'Waffe wegwerfen, Sprengsatz ablegen, im Surf zurück', gruppe: 'Kampf' },
  { code: 'KeyX', name: 'Spezialitem', gruppe: 'Kampf' },
  { code: 'KeyH', name: 'Automatisch wählen, halten für Heilrad', gruppe: 'Behandeln', fz: 1 },
  { code: 'Digit4', name: 'Verband', gruppe: 'Behandeln', fz: 1 },
  { code: 'Digit5', name: 'Aderpresse', gruppe: 'Behandeln', fz: 1 },
  { code: 'Digit6', name: 'Medkit', gruppe: 'Behandeln', fz: 1 },
  { code: 'Digit7', name: 'Versorgungspaket', gruppe: 'Behandeln', fz: 1 },
  { code: 'Digit8', name: 'Reparatursatz', gruppe: 'Behandeln', fz: 1 },
  { code: 'KeyE', name: 'Benutzen, einsteigen, helfen, Sprengsatz', gruppe: 'Welt und Team', fz: 1 },
  { code: 'KeyQ', zweit: 'Mouse1', name: 'Markieren, halten für Auswahl', gruppe: 'Welt und Team', fz: 1 },
  { code: 'KeyM', name: 'Karte, Teamgröße (Übungsplatz)', gruppe: 'Welt und Team', fz: 1 },
  { code: 'Tab', name: 'Inventar, Spielerliste', gruppe: 'Welt und Team', fz: 1 },
  { code: 'KeyN', name: 'Emotes', gruppe: 'Welt und Team' },
  { code: 'KeyB', name: 'Einkaufen, Bots (Übungsplatz)', gruppe: 'Welt und Team' },
  { code: 'KeyT', name: 'Chat, auch mit Bots im Team', gruppe: 'Welt und Team', fz: 1 },
  { code: 'KeyV', name: 'Platz wechseln', gruppe: 'Fahrzeuge', ort: 'fahrzeug' },
  { code: 'KeyG', name: 'Hupe', gruppe: 'Fahrzeuge', ort: 'fahrzeug' },
  { code: 'KeyC', name: 'Im Helikopter oder Jagdflugzeug sinken', gruppe: 'Fahrzeuge', ort: 'fahrzeug' },
  { code: 'KeyO', name: 'Zur Lobby und zurück', gruppe: 'Übungsplatz' },
  { code: 'KeyU', name: 'Team wechseln', gruppe: 'Übungsplatz' },
  { code: 'KeyJ', name: 'Spielart wechseln', gruppe: 'Übungsplatz' },
  { code: 'KeyK', name: 'Karte wechseln', gruppe: 'Übungsplatz' },
  { code: 'KeyL', name: 'Beute zum Üben', gruppe: 'Übungsplatz' },
  { code: 'KeyF', name: 'Erkundungsflug', gruppe: 'Übungsplatz' },
  { code: 'KeyP', name: 'Schießstand oder Gelände', gruppe: 'Übungsplatz' },
];
for (const a of AKTIONEN) { a.id = (a.ort ? a.ort + ':' : '') + a.code; a.standard = [a.code, a.zweit || '']; }
const nachId = new Map(AKTIONEN.map(a => [a.id, a]));
const standardTasten = new Set(AKTIONEN.flatMap(a => a.standard).filter(Boolean));
/** Tasten des Menüs, des Browsers und des Systems lassen sich nicht vergeben. */
const FEST = /^(Escape|Enter|F\d+|Meta\w*|OS\w*|ContextMenu|PrintScreen|Unidentified|)$/;
export const istFest = (taste) => FEST.test(taste);

// ---------- Belegung und Speicher ----------
// localStorage `ww-tasten`: { <Konto oder ''>: { <id>: [erste, zweite] } }, nur Abweichungen vom Standard. Ein Konto ohne eigene Belegung nimmt die des Gastes.
let belegung = new Map(), allgemein = new Map(), imFahrzeug = new Map();
const wer = () => profilKey(kontoName() || '') || '';
const alle = () => { try { const o = JSON.parse(localStorage.getItem('ww-tasten') || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];

function ordne() {
  allgemein = new Map(); imFahrzeug = new Map();
  for (const a of AKTIONEN) for (const t of belegung.get(a.id)) if (t) { const m = a.ort ? imFahrzeug : allgemein; if (!m.has(t)) m.set(t, a); }
}
/** Belegung des angemeldeten Kontos lesen, nach jedem Kontowechsel aufrufen. */
export function lade() {
  const o = alle(), e = (Object.hasOwn(o, wer()) ? o[wer()] : o['']) || {};
  belegung = new Map(AKTIONEN.map(a => {
    const w = Object.hasOwn(e, a.id) ? e[a.id] : null;
    return [a.id, Array.isArray(w) ? [0, 1].map(i => (typeof w[i] === 'string' && !istFest(w[i]) ? w[i] : '')) : [...a.standard]];
  }));
  // Kommt mit einem Update eine Aktion dazu, deren Standardtaste der Spieler schon vergeben hat, behält seine Wahl Vorrang
  for (const a of AKTIONEN) if (!Object.hasOwn(e, a.id)) belegung.set(a.id, belegung.get(a.id).map(t => (t && AKTIONEN.some(b => b !== a && Object.hasOwn(e, b.id) && stoert(a, b) && belegung.get(b.id).includes(t)) ? '' : t)));
  geaendert();
}
function sichere() {
  const o = alle(), e = {}; for (const a of AKTIONEN) if (!gleich(belegung.get(a.id), a.standard)) e[a.id] = belegung.get(a.id);
  try { localStorage.setItem('ww-tasten', JSON.stringify({ ...o, [wer()]: e })); } catch (err) {}
}
const hoerer = new Set();
export const beiAenderung = (fn) => { hoerer.add(fn); };
function geaendert() { ordne(); beschrifte(); for (const f of hoerer) f(); }

export const tastenVon = (id) => belegung.get(id);
/** Dürfen zwei Aktionen nicht auf derselben Taste liegen? */
function stoert(a, b) { return a.ort === b.ort || !!(a.ort ? b.fz : a.fz); }
/** Taste vergeben (platz 0 oder 1, taste '' = leeren). Lag sie woanders, bekommt jene Aktion die bisherige Taste, wenn sie dort frei ist.
 *  Rückgabe: [{ name, taste, leer }] der betroffenen Aktionen (leer = hat jetzt gar keine Taste). */
export function belege(id, platz, taste) {
  const a = nachId.get(id), mein = belegung.get(id), alt = mein[platz], folgen = [];
  if (taste === alt || istFest(taste) && taste) return folgen;
  if (taste && mein[1 - platz] === taste) mein[1 - platz] = alt;
  mein[platz] = taste;
  if (taste) for (const b of AKTIONEN) {
    const i = b === a ? -1 : belegung.get(b.id).indexOf(taste); if (i < 0 || !stoert(a, b)) continue;
    const frei = alt && !mein.includes(alt) && !AKTIONEN.some(c => belegung.get(c.id).includes(alt) && (c === b || stoert(b, c)));
    belegung.get(b.id)[i] = frei ? alt : '';
    folgen.push({ name: b.name, taste: frei ? alt : '', leer: !belegung.get(b.id).some(Boolean) });
  }
  sichere(); geaendert(); return folgen;
}
export function zuruecksetzen() { for (const a of AKTIONEN) belegung.set(a.id, [...a.standard]); sichere(); geaendert(); }

// ---------- Übersetzen ----------
let fahrzeug = () => false;
/** fn() → true, solange der Spieler in einem Fahrzeug sitzt */
export const setzeFahrzeug = (fn) => { fahrzeug = fn; };
/** Gedrückte Taste → Standardtaste der Aktion. '' = ohne Aktion. Feste Tasten (Esc, Enter, F1 …) bleiben, wie sie sind. */
export function deute(taste) {
  const drin = fahrzeug();
  if (drin && imFahrzeug.has(taste)) return imFahrzeug.get(taste).code;
  const a = allgemein.get(taste);
  if (a) return drin && nachId.has('fahrzeug:' + a.code) ? '' : a.code; // z. B. „Waffe wegwerfen“ darf im Auto nicht hupen
  return standardTasten.has(taste) ? '' : taste;
}
const unten = new Map(); // gedrückte Taste → Standardtaste beim Drücken
/** Druck annehmen. Ergebnis verhält sich im Spielcode wie das Ereignis: code = Standardtaste, roh = echte Taste. */
export function runter(ev, taste = ev.code) {
  const code = unten.get(taste) || deute(taste); unten.set(taste, code);
  return { code, roh: taste, repeat: !!ev.repeat, shiftKey: ev.shiftKey, ctrlKey: ev.ctrlKey, target: ev.target, preventDefault: () => ev.preventDefault() };
}
/** Loslassen. Rückgabe: Standardtaste, oder '' solange eine zweite Taste derselben Aktion noch gedrückt ist. */
export function hoch(taste) {
  const code = unten.has(taste) ? unten.get(taste) : deute(taste); unten.delete(taste);
  return [...unten.values()].includes(code) ? '' : code;
}
export const alleLos = () => unten.clear();

// ---------- Beschriftung ----------
const NAMEN = {
  Space: 'Leertaste', ShiftLeft: 'Umschalt', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg', ControlRight: 'Strg rechts', AltLeft: 'Alt', AltRight: 'Alt Gr',
  Tab: 'Tab', CapsLock: 'Feststelltaste', Backspace: 'Rücktaste', Delete: 'Entf', Insert: 'Einfg', Home: 'Pos1', End: 'Ende', PageUp: 'Bild auf', PageDown: 'Bild ab',
  ArrowUp: 'Pfeil hoch', ArrowDown: 'Pfeil runter', ArrowLeft: 'Pfeil links', ArrowRight: 'Pfeil rechts', NumLock: 'Num', ScrollLock: 'Rollen', Pause: 'Pause', NumpadEnter: 'Num Enter',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num ,',
  Mouse0: 'Linksklick', Mouse1: 'Mittelklick', Mouse2: 'Rechtsklick', Mouse3: 'Maustaste 4', Mouse4: 'Maustaste 5', WheelUp: 'Mausrad hoch', WheelDown: 'Mausrad runter',
};
// Deutsche Tastatur, falls der Browser die echte nicht verrät (nur Chromium über https, localhost oder die App kann das)
const DEUTSCH = { KeyY: 'Z', KeyZ: 'Y', BracketLeft: 'Ü', BracketRight: '+', Semicolon: 'Ö', Quote: 'Ä', Backslash: '#', IntlBackslash: '<', Minus: 'ß', Equal: '´', Backquote: '^', Comma: ',', Period: '.', Slash: '-' };
let tastatur = null;
export function tastenName(taste) {
  if (!taste) return 'nicht belegt';
  const n = NAMEN[taste] || (/^Numpad\d$/.test(taste) ? 'Num ' + taste[6] : ''); if (n) return n;
  return (tastatur?.get(taste) || DEUTSCH[taste] || taste.replace(/^(Key|Digit)/, '')).toUpperCase().replace('SS', 'ß');
}
/** Name der Taste, auf der die Aktion gerade liegt, z. B. für Meldungen: taste('KeyE') → „E“ */
export function taste(code, ort) { const b = belegung.get((ort ? ort + ':' : '') + code); return b ? tastenName(b[0] || b[1]) : tastenName(code); }
const sicher = (s) => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
/** Tastenhinweis als HTML. Bleibt nach dem Umbelegen von selbst richtig; in festem HTML genügt <kbd data-t="KeyE"></kbd>. */
export const kbd = (code, ort = '') => `<kbd data-t="${code}"${ort && ` data-ort="${ort}"`}>${sicher(taste(code, ort))}</kbd>`;
/** Die vier Lauftasten */
export const kbdLaufen = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => kbd(c)).join(' ');
export function beschrifte() { if (typeof document !== 'undefined') for (const k of document.querySelectorAll('kbd[data-t]')) k.textContent = taste(k.dataset.t, k.dataset.ort); }

// ---------- Aufnahme im Menü ----------
let aufnahme = null;
/** Nächste gedrückte Taste, Maustaste oder Radbewegung an fn(taste, ereignis) geben. null beendet. */
export const nimmAuf = (fn) => { aufnahme = fn; };
if (typeof window !== 'undefined') {
  // Läuft vor dem Menü und dem Spiel, weil dieses Modul zuerst geladen wird
  const fang = (ev, t) => { if (!aufnahme) return; ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) aufnahme(t, ev); };
  addEventListener('keydown', e => fang(e, e.code), true);
  // Der Klick, der zu einer aufgenommenen Maustaste gehört, darf keinen Knopf mehr auslösen
  let schluck = false;
  addEventListener('mousedown', e => { schluck = !!aufnahme; fang(e, 'Mouse' + e.button); }, true);
  for (const art of ['click', 'auxclick']) addEventListener(art, e => { if (schluck && e.detail) { schluck = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('wheel', e => fang(e, e.deltaY < 0 ? 'WheelUp' : 'WheelDown'), { capture: true, passive: false });
  lade();
  navigator.keyboard?.getLayoutMap?.().then(m => { tastatur = m; geaendert(); }).catch(() => {});
}
