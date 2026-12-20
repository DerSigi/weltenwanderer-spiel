// Fortschritt des Spielers: Spielzeit, Runden, Eliminierungen, Siege, Erfahrung (EP) und Stufe.
// Wird nur lokal im Browser gespeichert (localStorage 'ww-fortschritt'), ebenso Skin ('ww-skin') und Gleiter ('ww-gleiter').
import { KATEGORIEN } from './kosmetik.js';

const KEY = 'ww-fortschritt';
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
/** Freischaltstand: { frei, text, anteil (0..1), wert, ziel }. kat = 'skin' | 'gleiter' | 'emote' */
export function unlockInfo(id, st = stats(), kat = 'skin') {
  const u = KATEGORIEN[kat].unlocks[id];
  if (!u) return { frei: true, text: 'Startskin', anteil: 1 };
  const [art, ziel] = Object.entries(u)[0];
  const wert = Math.min(ziel, st[art] || 0);
  return { frei: wert >= ziel, text: BED[art](ziel), anteil: wert / ziel, wert, ziel, art };
}
export const freieIds = (kat = 'skin') => { const st = stats(); return KATEGORIEN[kat].liste.filter(s => unlockInfo(s.id, st, kat).frei).map(s => s.id); };

/** Gewählter Skin bzw. Gleiter (nur freigeschaltete, sonst Standard) */
export function getAuswahl(kat) {
  const k = KATEGORIEN[kat]; let id = null; try { id = localStorage.getItem(k.key); } catch (e) {}
  return id && freieIds(kat).includes(id) ? id : k.standard;
}
export function setAuswahl(kat, id) { if (freieIds(kat).includes(id)) try { localStorage.setItem(KATEGORIEN[kat].key, id); } catch (e) {} }
export const getSkin = () => getAuswahl('skin');
export const setSkin = (id) => setAuswahl('skin', id);

// Ereignisse. Jede Funktion liefert die neu freigeschalteten Skins (für eine Meldung im Spiel).
function add(fn) {
  const alle = () => Object.keys(KATEGORIEN).flatMap(k => freieIds(k).map(id => k + ':' + id));
  const vorher = new Set(alle()), stufeVorher = stats().level;
  fn(); save();
  const neu = Object.entries(KATEGORIEN).flatMap(([k, kat]) => kat.liste.filter(s => !vorher.has(k + ':' + s.id) && unlockInfo(s.id, stats(), k).frei).map(s => ({ ...s, kat: k, katName: kat.name })));
  return { neu, aufstieg: stats().level > stufeVorher ? stats().level : 0 };
}
export const addZeit = (sek) => add(() => {
  const m0 = Math.floor(data.sekunden / 60); data.sekunden += sek;
  data.ep += (Math.floor(data.sekunden / 60) - m0) * EP.minute;
});
export const addMatch = () => add(() => { data.matches++; data.ep += EP.match; });
export const addKill = () => add(() => { data.kills++; data.ep += EP.kill; });
export const addSieg = () => add(() => { data.siege++; data.ep += EP.sieg; });
