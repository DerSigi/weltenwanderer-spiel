// Fortschritt des Spielers: Spielzeit, Runden, Eliminierungen, Siege, Erfahrung (EP) und Stufe.
// Wird nur lokal im Browser gespeichert (localStorage 'ww-fortschritt'), ebenso der gewählte Skin ('ww-skin').
import { SKINS, UNLOCKS } from '../characters/skins/index.js';

const KEY = 'ww-fortschritt', SKIN_KEY = 'ww-skin';
// EP pro Ereignis
export const EP = { minute: 10, match: 100, kill: 50, sieg: 250 };

const leer = () => ({ sekunden: 0, matches: 0, kills: 0, siege: 0, ep: 0 });
let data = leer();
try { data = { ...leer(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };

/** EP, die man für den Aufstieg von Stufe n auf n+1 braucht. */
export const epFuerStufe = (n) => 300 + 50 * n;
/** Stufe aus Gesamt-EP: { stufe, rest, noetig } */
export function stufeAus(ep) {
  let stufe = 1, rest = Math.max(0, ep | 0);
  while (rest >= epFuerStufe(stufe)) { rest -= epFuerStufe(stufe); stufe++; }
  return { stufe, rest, noetig: epFuerStufe(stufe) };
}

export function stats() {
  const s = stufeAus(data.ep);
  return { ...data, minuten: Math.floor(data.sekunden / 60), level: s.stufe, stufe: s };
}

const BED = {
  level: (n) => `Stufe ${n}`, minuten: (n) => n >= 60 ? `${n / 60} Std. spielen` : `${n} Min. spielen`,
  matches: (n) => `${n} Runden spielen`, kills: (n) => `${n} Eliminierungen`, siege: (n) => n === 1 ? '1 Sieg' : `${n} Siege`,
};
/** Freischaltstand eines Skins: { frei, text, anteil (0..1), wert, ziel } */
export function unlockInfo(id, st = stats()) {
  const u = UNLOCKS[id];
  if (!u) return { frei: true, text: 'Startskin', anteil: 1 };
  const [art, ziel] = Object.entries(u)[0];
  const wert = Math.min(ziel, st[art] || 0);
  return { frei: wert >= ziel, text: BED[art](ziel), anteil: wert / ziel, wert, ziel, art };
}
const freieIds = () => { const st = stats(); return SKINS.filter(s => unlockInfo(s.id, st).frei).map(s => s.id); };

export function getSkin() {
  let id = null; try { id = localStorage.getItem(SKIN_KEY); } catch (e) {}
  return id && freieIds().includes(id) ? id : 'wanderer';
}
export function setSkin(id) { if (freieIds().includes(id)) try { localStorage.setItem(SKIN_KEY, id); } catch (e) {} }

// Ereignisse. Jede Funktion liefert die neu freigeschalteten Skins (für eine Meldung im Spiel).
function add(fn) {
  const vorher = new Set(freieIds()), stufeVorher = stats().level;
  fn(); save();
  const neu = SKINS.filter(s => !vorher.has(s.id) && unlockInfo(s.id).frei);
  return { neu, aufstieg: stats().level > stufeVorher ? stats().level : 0 };
}
export const addZeit = (sek) => add(() => {
  const m0 = Math.floor(data.sekunden / 60); data.sekunden += sek;
  data.ep += (Math.floor(data.sekunden / 60) - m0) * EP.minute;
});
export const addMatch = () => add(() => { data.matches++; data.ep += EP.match; });
export const addKill = () => add(() => { data.kills++; data.ep += EP.kill; });
export const addSieg = () => add(() => { data.siege++; data.ep += EP.sieg; });
