// Spielerprofile nach Benutzername: Fortschritt (EP, Runden, …) und gewählter Skin/Gleiter.
// Läuft im Browser (fortschritt.js, Browser-Host) und auf dem Node-Server (gamelogic.js).
// Ein Profil: { d: { sekunden, matches, kills, siege, ep, stat, auf, clan, orte, sets, waffen }, skin, glider, siegpose, messer, ausweis, haut, aufbau, kauf, ts } – ts = Zeitpunkt der letzten Auswahl (ms),
// ausweis = Spielerkarte { banner, bild, titel } (game/ausweis.js), haut = Waffen-Skins { <Waffe>: <Satz> }, kauf = im Shop gekaufte Dinge ('skin:<id>', …). Der Punktestand steht nirgends: Punkte = Siege und Aufgaben minus Preise der Käufe (fortschritt.js).
// d.stat = Zahlen je Spielart und Partner (statistik.js), d.auf = tägliche Aufgaben (aufgaben.js), d.clan = Siegpunkte aus Clan-Challenges (clanAufgaben.js), d.orte = Runden und Siege je Karte (orte.js),
// d.waffen = Eliminierungen je Waffe, aufbau = gewählte Aufsätze je Waffe (beides game/aufsaetze.js). d.sets = gespeicherte Ausrüstungen (ausruestungen.js).
import { cleanSkin, cleanGlider, cleanSiegpose, cleanMesser, cleanAusweis, cleanHaut, cleanKauf } from './skinIds.js';
import { cleanSets, mergeSets } from './ausruestungen.js';
import { cleanKonto } from './konto.js';
import { cleanStat, mergeStat } from './statistik.js';
import { cleanAufgaben, mergeAufgaben } from './aufgaben.js';
import { cleanWaffen, mergeWaffen, cleanAufbau } from '../game/aufsaetze.js';
import { cleanBelohnung, mergeBelohnung } from './clanAufgaben.js';
import { cleanOrte, mergeOrte } from './orte.js';

export const STAT_KEYS = ['sekunden', 'matches', 'kills', 'siege', 'ep'];
const MAX_WERT = 1e9, MAX_PROFILE = 2000;

/** Schlüssel aus dem Namen (wie der Server ihn kürzt, ohne Groß/Klein). Leer oder „Spieler“ → null (kein gemeinsames Profil). */
export function profilKey(name) {
  const k = String(name ?? '').trim().slice(0, 16).trim().toLowerCase();
  return !k || /^spieler( \d+)?$/.test(k) ? null : k;
}
const zahl = (v, max = MAX_WERT) => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0; };
/** Unbekanntes von außen säubern. */
export function cleanProfil(p) {
  p = p && typeof p === 'object' ? p : {};
  const d = {}; for (const k of STAT_KEYS) d[k] = zahl(p.d?.[k]);
  d.stat = cleanStat(p.d?.stat); d.auf = cleanAufgaben(p.d?.auf); d.clan = cleanBelohnung(p.d?.clan); d.waffen = cleanWaffen(p.d?.waffen);
  d.sets = cleanSets(p.d?.sets); d.orte = cleanOrte(p.d?.orte);
  return { d, skin: cleanSkin(p.skin), glider: cleanGlider(p.glider), siegpose: cleanSiegpose(p.siegpose), messer: cleanMesser(p.messer), ausweis: cleanAusweis(p.ausweis), haut: cleanHaut(p.haut), aufbau: cleanAufbau(p.aufbau), kauf: cleanKauf(p.kauf), ts: zahl(p.ts, 1e14) };
}
/** Zwei Stände zusammenführen: Werte können nur wachsen, Käufe werden vereinigt, die neuere Auswahl gewinnt. */
export function mergeProfil(a, b) {
  if (!a) return cleanProfil(b); if (!b) return cleanProfil(a);
  a = cleanProfil(a); b = cleanProfil(b);
  const d = {}; for (const k of STAT_KEYS) d[k] = Math.max(a.d[k], b.d[k]);
  d.stat = mergeStat(a.d.stat, b.d.stat); d.auf = mergeAufgaben(a.d.auf, b.d.auf); d.clan = mergeBelohnung(a.d.clan, b.d.clan); d.waffen = mergeWaffen(a.d.waffen, b.d.waffen);
  d.sets = mergeSets(a.d.sets, b.d.sets); d.orte = mergeOrte(a.d.orte, b.d.orte);
  const neu = b.ts > a.ts ? b : a;
  return { d, skin: neu.skin, glider: neu.glider, siegpose: neu.siegpose, messer: neu.messer, ausweis: neu.ausweis, haut: neu.haut, aufbau: neu.aufbau, kauf: cleanKauf([...a.kauf, ...b.kauf]), ts: neu.ts };
}

/**
 * Profilspeicher des Hosts. load() → { key: profil } (oder null), write(obj) speichert alles (verzögert gebündelt).
 * Zu einem Profil gehört ein Konto (`konto` = gehashter, gesalzener Anmeldeschlüssel, siehe konto.js). Es bleibt im Speicher des Hosts
 * und steht nie in get()/update(). Profile ohne Konto stammen von vor der Anmeldung; wer den Namen zuerst anlegt, übernimmt sie.
 * get(name) / update(name, profil) → zusammengeführtes Profil oder null (ohne gültigen Namen).
 */
export function createProfilStore({ load = () => null, write = () => {}, delay = 1500 } = {}) {
  const map = new Map(), konten = new Map();
  try { for (const [k, v] of Object.entries(load() || {})) if (profilKey(k) === k) { map.set(k, cleanProfil(v)); const c = cleanKonto(v?.konto); if (c) konten.set(k, c); } } catch (e) {}
  let timer = null;
  const flush = () => { timer = null; try { write(Object.fromEntries([...map].map(([k, p]) => [k, konten.has(k) ? { ...p, konto: konten.get(k) } : p]))); } catch (e) {} };
  const spaeter = () => { if (!timer) timer = setTimeout(flush, delay); };
  return {
    get(name) { const k = profilKey(name); return k ? map.get(k) || null : null; },
    update(name, profil) {
      const k = profilKey(name); if (!k) return null;
      if (!map.has(k) && map.size >= MAX_PROFILE) return cleanProfil(profil);
      const p = mergeProfil(map.get(k), profil); map.set(k, p);
      spaeter(); return p;
    },
    konto(name) { return konten.get(profilKey(name)) || null; },
    /** Konto anlegen; false, wenn der Speicher voll ist */
    setKonto(name, konto) {
      const k = profilKey(name), c = cleanKonto(konto); if (!k || !c || (!map.has(k) && map.size >= MAX_PROFILE)) return false;
      if (!map.has(k)) map.set(k, cleanProfil(null));
      konten.set(k, c); spaeter(); return true;
    },
    flush() { if (timer) { clearTimeout(timer); flush(); } },
    /** Alle Konten mit ihrem Profil: [[Schlüssel, Profil], …] */
    alle: () => [...konten.keys()].map(k => [k, map.get(k)]),
    size: () => konten.size,
  };
}

/** Speicher für den Browser-Host (Tailscale-Lobby): localStorage des Gastgebers. */
export function browserProfilStore(key = 'ww-host-profile') {
  return createProfilStore({
    load: () => JSON.parse(localStorage.getItem(key) || '{}'),
    write: (obj) => localStorage.setItem(key, JSON.stringify(obj)),
  });
}
