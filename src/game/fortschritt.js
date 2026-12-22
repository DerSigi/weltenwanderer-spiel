// Fortschritt des Spielers: Spielzeit, Runden, Eliminierungen, Siege, Erfahrung (EP) und Stufe.
// Gespeichert je Benutzername (localStorage 'ww-profil:<name>' mit Stand, Skin und Gleiter). In einer LAN-/Tailscale-Runde
// speichert zusätzlich der Host das Profil, wenn man mit einem Konto angemeldet ist (konto.js); beim Beitritt kommt es mit 'welcome' zurück.
import { KATEGORIEN } from './kosmetik.js';
import { profilKey, cleanProfil, mergeProfil } from '../net/profile.js';
import { gesperrt, kontoName } from './konto.js';
import { leereStat, zaehle, zaehlePartner } from '../net/statistik.js';

// EP pro Ereignis
export const EP = { minute: 10, match: 100, kill: 50, sieg: 250 };

const leer = () => ({ sekunden: 0, matches: 0, kills: 0, siege: 0, ep: 0, stat: leereStat() });
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
// Der Stand eines Kontos bleibt zu, solange es nicht angemeldet ist (man spielt dann als namenloser Gast)
const lsKey = (name) => 'ww-profil:' + (gesperrt(name) ? '' : profilKey(name) || '');
let data = leer(), wahl = { skin: null, gleiter: null, ts: 0 }, aktiv = null;
const listeners = new Set();
/** fn(profil) wird nach jeder Änderung aufgerufen (main.js schickt das Profil dann an den Host). */
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const save = () => { ls.set(aktiv, JSON.stringify(profil())); for (const fn of listeners) fn(profil()); };
/** Aktuelles Profil im Format von profile.js */
export const profil = () => ({ d: { ...data }, skin: wahl.skin, glider: wahl.gleiter, ts: wahl.ts });

/** Profil zum Benutzernamen laden (beim Tippen des Namens und beim Beitritt). Alter Stand ohne Namen wird einmalig übernommen. */
export function setName(name) {
  const k = lsKey(name); if (k === aktiv) return false;
  aktiv = k; let p = null;
  try { p = JSON.parse(ls.get(k) || 'null'); } catch (e) {}
  if (!p && !ls.get('ww-profil-migriert')) { // Stand von vor den Profilen (ein Profil pro Browser) dem ersten Namen geben
    let alt = null; try { alt = JSON.parse(ls.get('ww-fortschritt') || 'null'); } catch (e) {}
    if (alt) { p = { d: alt, skin: ls.get('ww-skin'), glider: ls.get('ww-gleiter'), ts: 1 }; ls.set('ww-profil-migriert', '1'); }
  }
  data = leer(); wahl = { skin: null, gleiter: null, ts: 0 };
  if (p) { const c = cleanProfil(p); data = { ...leer(), ...c.d }; wahl = { skin: p.skin ? c.skin : null, gleiter: p.glider ? c.glider : null, ts: c.ts }; ls.set(k, JSON.stringify(profil())); }
  return true;
}
/** Profil vom Host übernehmen (Werte: jeweils das Größere, Skin/Gleiter: die neuere Wahl). */
export function uebernehmen(p) {
  const m = mergeProfil(profil(), p);
  data = { ...leer(), ...m.d }; wahl = { skin: m.skin, gleiter: m.glider, ts: m.ts };
  ls.set(aktiv, JSON.stringify(profil()));
}
setName(kontoName() || ls.get('ww-name') || '');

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
  const id = wahl[kat];
  return id && freieIds(kat).includes(id) ? id : KATEGORIEN[kat].standard;
}
export function setAuswahl(kat, id) {
  if (!(kat in wahl) || !freieIds(kat).includes(id)) return;
  wahl = { skin: getAuswahl('skin'), gleiter: getAuswahl('gleiter'), ts: Math.max(Date.now(), wahl.ts + 1) }; wahl[kat] = id; save();
}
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
// art = Spielart, für die Statistik je Spielart (net/statistik.js)
export const addMatch = (art) => add(() => { data.matches++; data.ep += EP.match; zaehle(data.stat, art, { n: 1 }); });
/** inRunde = eigene Eliminierungen in dieser Runde (für die beste Runde), mensch = Opfer war kein Bot */
export const addKill = (art, inRunde = 1, mensch = false) => add(() => { data.kills++; data.ep += EP.kill; zaehle(data.stat, art, { k: 1, h: mensch ? 1 : 0, b: inRunde }); });
export const addSieg = (art) => add(() => { data.siege++; data.ep += EP.sieg; zaehle(data.stat, art, { s: 1 }); });
// Nur Statistik, ohne EP
export const addTod = (art) => { zaehle(data.stat, art, { t: 1 }); save(); };
/** Mitten in eine laufende Runde eingestiegen: zählt als Runde der Spielart, EP gibt es dafür wie bisher keine. */
export const addSpaet = (art) => { zaehle(data.stat, art, { n: 1 }); save(); };
export const addPartner = (namen, sieg) => { if (namen.length) { zaehlePartner(data.stat, namen, sieg); save(); } };
