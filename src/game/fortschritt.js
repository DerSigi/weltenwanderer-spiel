// Fortschritt des Spielers: Spielzeit, Runden, Eliminierungen, Siege, Erfahrung (EP) und Stufe.
// Dazu der Shop: 1 Sieg = 1 Siegpunkt, weitere bringen die täglichen Aufgaben (net/aufgaben.js) und Clan-Challenges (net/clanAufgaben.js), Käufe stehen im Profil, der Punktestand wird daraus gerechnet.
// Gespeichert je Benutzername (localStorage 'ww-profil:<name>' mit Stand, Auswahl und Käufen). In einer LAN-/Tailscale-Runde
// speichert zusätzlich der Host das Profil, wenn man mit einem Konto angemeldet ist (konto.js); beim Beitritt kommt es mit 'welcome' zurück.
import { cleanSets, allePlaetze } from '../net/ausruestungen.js';
import { KATEGORIEN, AUSWEIS, SATZ_PREIS } from './kosmetik.js';
import { SAETZE, satzById } from '../weapons/saetze.js';
import { profilKey, cleanProfil, mergeProfil } from '../net/profile.js';
import { KISTEN, kisteById, inhalt, ziehe } from './kisten.js';
import { gesperrt, kontoName } from './konto.js';
import { leereStat, zaehle, zaehlePartner } from '../net/statistik.js';
import { leererStand, punkteAus, tagesWechsel, aufgabenFuer, melde } from '../net/aufgaben.js';
import { anbauen, cleanAufbau, aufsaetzeFuer, freieAufsaetze, freiAb, AUFSAETZE } from './aufsaetze.js';
import { mergeBelohnung, punkteAusClan } from '../net/clanAufgaben.js';
import { zaehleOrt } from '../net/orte.js';
import { ENDLOS_PUNKTE } from '../net/skinIds.js';

// EP pro Ereignis
export const EP = { minute: 10, match: 100, kill: 50, zombie: 10, sieg: 250 };

const leer = () => ({ sekunden: 0, matches: 0, kills: 0, siege: 0, ep: 0, stat: leereStat(), auf: leererStand(), clan: {}, orte: {}, waffen: {} });
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
// Der Stand eines Kontos bleibt zu, solange es nicht angemeldet ist (man spielt dann als namenloser Gast)
const lsKey = (name) => 'ww-profil:' + (gesperrt(name) ? '' : profilKey(name) || '');
let data = leer(), wahl = { skin: null, gleiter: null, pose: null, messer: null, banner: null, bild: null, titel: null, haut: {}, ts: 0 }, kauf = [], aufbau = {}, aktiv = null;
const listeners = new Set();
/** fn(profil) wird nach jeder Änderung aufgerufen (main.js schickt das Profil dann an den Host). */
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
let spaeter = 0;
const sichern = () => { clearTimeout(spaeter); spaeter = 0; save(); };
const save = () => { ls.set(aktiv, JSON.stringify(profil())); for (const fn of listeners) fn(profil()); };
/** Aktuelles Profil im Format von profile.js */
export const profil = () => ({ d: { ...data }, skin: wahl.skin, glider: wahl.gleiter, siegpose: wahl.pose, messer: wahl.messer, ausweis: Object.fromEntries(AUSWEIS.map(k => [k, wahl[k]])), haut: { ...wahl.haut }, aufbau: { ...aufbau }, kauf: [...kauf], ts: wahl.ts });

/** Profil zum Benutzernamen laden (beim Tippen des Namens und beim Beitritt). Alter Stand ohne Namen wird einmalig übernommen. */
export function setName(name) {
  const k = lsKey(name); if (k === aktiv) return false;
  if (spaeter) sichern();
  aktiv = k; let p = null;
  try { p = JSON.parse(ls.get(k) || 'null'); } catch (e) {}
  if (!p && !ls.get('ww-profil-migriert')) { // Stand von vor den Profilen (ein Profil pro Browser) dem ersten Namen geben
    let alt = null; try { alt = JSON.parse(ls.get('ww-fortschritt') || 'null'); } catch (e) {}
    if (alt) { p = { d: alt, skin: ls.get('ww-skin'), glider: ls.get('ww-gleiter'), ts: 1 }; ls.set('ww-profil-migriert', '1'); }
  }
  data = leer(); wahl = { skin: null, gleiter: null, pose: null, messer: null, banner: null, bild: null, titel: null, haut: {}, ts: 0 }; kauf = []; aufbau = {};
  if (p) { const c = cleanProfil(p); data = { ...leer(), ...c.d }; wahl = { skin: p.skin ? c.skin : null, gleiter: p.glider ? c.glider : null, pose: p.siegpose ? c.siegpose : null, messer: p.messer ? c.messer : null, ...Object.fromEntries(AUSWEIS.map(k => [k, p.ausweis?.[k] ? c.ausweis[k] : null])), haut: c.haut, ts: c.ts }; kauf = c.kauf; aufbau = c.aufbau; ls.set(k, JSON.stringify(profil())); }
  return true;
}
/** Profil vom Host übernehmen (Werte: jeweils das Größere, Käufe: alle, Auswahl: die neuere). */
export function uebernehmen(p) {
  const m = mergeProfil(profil(), p);
  data = { ...leer(), ...m.d }; wahl = { skin: m.skin, gleiter: m.glider, pose: m.siegpose, messer: m.messer, ...m.ausweis, haut: m.haut, ts: m.ts }; kauf = m.kauf; aufbau = m.aufbau;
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

/** Punktestand als Zahl für die Anzeige, ohne Ende ein ∞ */
export const punkteZahl = (n = punkte()) => (n === Infinity ? '∞' : String(n));
export const punkteText = (n) => (n === 1 ? '1 Siegpunkt' : `${punkteZahl(n)} Siegpunkte`);
const BED = {
  level: (n) => `Stufe ${n}`, minuten: (n) => n >= 60 ? `${n / 60} Std. spielen` : `${n} Min. spielen`,
  matches: (n) => `${n} Runden spielen`, kills: (n) => `${n} Eliminierungen`, siege: (n) => n === 1 ? '1 Sieg' : `${n} Siege`,
};
const preisVon = (kat, id) => KATEGORIEN[kat]?.unlocks[id]?.preis || 0;
/** Was ein Eintrag aus kauf gekostet hat: 'skin:x' den Preis der Ware, 'skin:x@star' den der Kiste, 'satz:x@18' den dabei stehenden (er hängt davon ab, was man schon hatte). */
const kosten = (k) => { const [ware, kiste] = k.split('@'); if (ware.startsWith('satz:')) return Math.max(0, Math.floor(+kiste) || 0); return kiste ? kisteById(kiste)?.preis || 0 : preisVon(...ware.split(':')); };
/** Siegpunkte, die noch auszugeben sind. Auf zwei Geräten getrennt Gekauftes kann mehr kosten als verdient, dann bleibt es bei 0. Infinity für die Konten in ENDLOS_PUNKTE. */
export const punkte = () => ENDLOS_PUNKTE.includes(profilKey(kontoName())) ? Infinity : Math.max(0, data.siege + punkteAus(data.auf) + punkteAusClan(data.clan) - kauf.reduce((s, k) => s + kosten(k), 0));
let besitz = null, besitzVon = null; // Käufe als Menge, damit 150 Waffen-Skins nicht jedes Mal die ganze Liste durchsuchen
export const gekauft = (kat, id) => {
  if (besitzVon !== kauf) { besitzVon = kauf; besitz = new Set(kauf.map(k => k.split('@')[0])); }
  return besitz.has(kat + ':' + id) || kat === 'waffe' && besitz.has('satz:' + id.slice(0, id.indexOf('-')));
};
/** Im Shop kaufen. true, wenn es geklappt hat. */
export function kaufen(kat, id) {
  const p = preisVon(kat, id); if (!p || gekauft(kat, id) || p > punkte()) return false;
  kauf = [...kauf, kat + ':' + id].sort(); save(); return true;
}
/** Ganzer Satz Waffen-Skins: { habe, von, preis }. Der Preis sinkt um den Anteil, den man schon hat. preis 0 = nicht zu kaufen oder schon vollständig. */
export function satzInfo(satz, st = stats()) {
  const l = KATEGORIEN.waffe.liste.filter(s => s.satz === satz), habe = l.filter(s => unlockInfo(s.id, st, 'waffe').frei).length;
  return { habe, von: l.length, preis: Math.ceil((SATZ_PREIS[satzById(satz)?.rarity] || 0) * (l.length - habe) / (l.length || 1)) };
}
/** Alles, was am Satz noch fehlt, auf einmal kaufen. true, wenn es geklappt hat. */
export function satzKaufen(satz) {
  const { preis } = satzInfo(satz); if (!preis || preis > punkte()) return false;
  kauf = [...kauf, `satz:${satz}@${preis}`].sort(); save(); return true;
}
/** Kisten, in denen überhaupt etwas steckt. */
export const kisten = () => KISTEN.filter(k => inhalt(k, KATEGORIEN).length);
/** Inhalt einer Kiste: { alle, offen } – offen = was man noch nicht hat. */
export function kistenInhalt(id) { const alle = inhalt(kisteById(id), KATEGORIEN); return { alle, offen: alle.filter(({ kat, s }) => !gekauft(kat, s.id)) }; }
/** Kiste bezahlen und ziehen. Der Gewinn ist sofort gespeichert, die Anzeige läuft danach nur noch ab. → { kat, s } oder null */
export function kisteOeffnen(id, z) {
  const k = kisteById(id); if (!k || k.preis > punkte()) return null;
  const g = ziehe(kistenInhalt(id).offen, z); if (!g) return null;
  kauf = [...kauf, `${g.kat}:${g.s.id}@${id}`].sort(); save(); return g;
}
/** Freischaltstand: { frei, text, anteil (0..1), wert, ziel }, bei Shop-Ware zusätzlich ware und preis (nur aus einer Kiste: kiste). geheim = Einzelstück eines anderen Kontos, darf nirgends auftauchen. kat = 'skin' | 'gleiter' | 'emote' | 'pose' | 'messer' | 'banner' | 'bild' | 'titel'. mit = kommt mit diesem Outfit */
export function unlockInfo(id, st = stats(), kat = 'skin') {
  const u = KATEGORIEN[kat].unlocks[id];
  if (!u) return { frei: true, text: 'Startskin', anteil: 1 };
  if (kat === 'waffe' && !u.preis && !u.kiste && gekauft(kat, id)) return { frei: true, text: 'Mit dem Set gekauft', anteil: 1, wert: 1, ziel: 1, art: 'satz' }; // sonst eine Belohnung
  if (u.nur) { const da = profilKey(kontoName()) === u.nur; return { frei: da, text: 'Einzelstück', anteil: +da, wert: +da, ziel: 1, art: 'nur', geheim: !da }; }
  if (u.kiste) { const da = gekauft(kat, id); return { frei: da, text: `Nur aus der ${kisteById(u.kiste)?.name || 'Kiste'}`, anteil: +da, wert: +da, ziel: 1, art: 'kiste', kiste: u.kiste, ware: true }; }
  if (u.preis) { const wert = Math.min(u.preis, st.punkte ??= punkte()); return { frei: gekauft(kat, id), text: punkteText(u.preis), anteil: wert / u.preis, wert, ziel: u.preis, art: 'preis', preis: u.preis, ware: true }; }
  if (u.skin) { const s = unlockInfo(u.skin, st, 'skin'), da = s.frei; return { frei: da, text: `Outfit „${KATEGORIEN.skin.liste.find(x => x.id === u.skin).name}“`, anteil: +da, wert: +da, ziel: 1, art: 'skin', mit: u.skin }; }
  if (u.stat) { const [spielart, was, soll, text] = u.stat, hat = Math.min(soll, st.stat.m[spielart]?.[was] || 0); return { frei: hat >= soll, text, anteil: hat / soll, wert: hat, ziel: soll, art: 'stat' }; }
  if (u.partner) { const n = Math.min(u.partner, partnerZahl()); return { frei: n >= u.partner, text: `Outfit und ${u.partner} Waffen aus seinem Set tragen`, anteil: n / u.partner, wert: n, ziel: u.partner, art: 'partner', mit: true }; }
  const [art, ziel] = Object.entries(u)[0];
  const wert = Math.min(ziel, st[art] || 0);
  return { frei: wert >= ziel, text: BED[art](ziel), anteil: wert / ziel, wert, ziel, art };
}
export const freieIds = (kat = 'skin') => { const st = stats(); return KATEGORIEN[kat].liste.filter(s => unlockInfo(s.id, st, kat).frei).map(s => s.id); };

/** Emote-Rad: freigeschaltete Emotes, acht je Seite. n darf beliebig weiterzählen. */
export function emoteSeite(n = 0) {
  const st = stats(), alle = KATEGORIEN.emote.liste.filter(e => unlockInfo(e.id, st, 'emote').frei), seiten = Math.max(1, Math.ceil(alle.length / 8)), seite = ((n % seiten) + seiten) % seiten;
  return { liste: alle.slice(seite * 8, seite * 8 + 8), seite, seiten };
}
/** Gewählter Skin, Gleiter, Siegespose bzw. Messer (nur freigeschaltete, sonst Standard) */
export function getAuswahl(kat) {
  const id = wahl[kat];
  return id && freieIds(kat).includes(id) ? id : KATEGORIEN[kat].standard;
}
/** Gewählte Waffen-Skins { <Waffe>: <Satz> }, nur freigeschaltete */
export function getHaut() { const st = stats(); return Object.fromEntries(Object.entries(wahl.haut).filter(([w, s]) => unlockInfo(s + '-' + w, st, 'waffe').frei)); }
/** Skin für eine Waffe wählen, satz null = ohne */
export function setHaut(waffe, satz) {
  if (satz && !(KATEGORIEN.waffe.liste.some(s => s.id === satz + '-' + waffe) && unlockInfo(satz + '-' + waffe, stats(), 'waffe').frei)) return false;
  const haut = { ...wahl.haut }; if (satz) haut[waffe] = satz; else delete haut[waffe];
  wahl = { ...wahl, haut, ts: Math.max(Date.now(), wahl.ts + 1) }; save(); return true;
}
/** So viele Waffen aus dem Satz des getragenen Outfits sind ausgerüstet. */
function partnerZahl() { const satz = SAETZE.find(s => s.figur === getAuswahl('skin'))?.id; return satz ? Object.values(getHaut()).filter(s => s === satz).length : 0; }
/** Spielerkarte { banner, bild, titel } */
export const getAusweis = () => Object.fromEntries(AUSWEIS.map(k => [k, getAuswahl(k)]));
/** Heutige Auswahl ganz festschreiben: Beim Zusammenführen gewinnt die neuere als Ganzes. */
function festhalten() { wahl = { skin: getAuswahl('skin'), gleiter: getAuswahl('gleiter'), pose: getAuswahl('pose'), messer: getAuswahl('messer'), ...getAusweis(), haut: wahl.haut, ts: Math.max(Date.now(), wahl.ts + 1) }; }
export function setAuswahl(kat, id) {
  if (!(kat in wahl) || !freieIds(kat).includes(id)) return;
  festhalten(); wahl[kat] = id; save();
}
/** Gespeicherte Ausrüstungen, sechs Plätze (net/ausruestungen.js). setSet(i, null) leert einen Platz. */
export const sets = () => allePlaetze(data.sets);
export function setSet(i, s) { const l = sets(); if (!l[i]) return; l[i] = { ...s, ts: Math.max(Date.now(), l[i].ts + 1) }; data.sets = cleanSets(l); save(); }
export const getSkin = () => getAuswahl('skin');
export const setSkin = (id) => setAuswahl('skin', id);

// Ereignisse. Jede Funktion liefert die neu freigeschalteten Skins (für eine Meldung im Spiel).
function add(fn) {
  const alle = () => Object.keys(KATEGORIEN).flatMap(k => freieIds(k).map(id => k + ':' + id));
  const vorher = new Set(alle()), stufeVorher = stats().level;
  fn(); save();
  const neu = Object.entries(KATEGORIEN).flatMap(([k, kat]) => kat.liste.filter(s => !vorher.has(k + ':' + s.id) && unlockInfo(s.id, stats(), k).frei && !kat.unlocks[s.id]?.skin).map(s => ({ ...s, kat: k, katName: kat.name })));
  return { neu, aufstieg: stats().level > stufeVorher ? stats().level : 0 };
}
export const addZeit = (sek) => add(() => {
  const m0 = Math.floor(data.sekunden / 60); data.sekunden += sek;
  data.ep += (Math.floor(data.sekunden / 60) - m0) * EP.minute;
});
// art = Spielart, für die Statistik je Spielart (net/statistik.js), karte = für den Stempel im Reisepass (net/orte.js)
export const addMatch = (art, karte) => add(() => { data.matches++; zaehleOrt(data.orte, karte, { n: 1 }); data.ep += EP.match; zaehle(data.stat, art, { n: 1 }); });
/** inRunde = eigene Eliminierungen in dieser Runde (für die beste Runde), mensch = Opfer war kein Bot */
export const addKill = (art, inRunde = 1, mensch = false) => add(() => { data.kills++; data.ep += EP.kill; zaehle(data.stat, art, { k: 1, h: mensch ? 1 : 0, b: inRunde }); });
/** Zombie erledigt: wenig EP, weil es je Runde sehr viele sind. Zählt nur in der Statistik der Spielart, nicht zu den Eliminierungen. */
export const addZombie = (art, inRunde = 1) => add(() => { data.ep += EP.zombie; zaehle(data.stat, art, { k: 1, b: inRunde }); });
export const addSieg = (art, karte) => add(() => { data.siege++; zaehleOrt(data.orte, karte, { s: 1 }); data.ep += EP.sieg; zaehle(data.stat, art, { s: 1 }); });
// Nur Statistik, ohne EP
export const addTod = (art) => { zaehle(data.stat, art, { t: 1 }); save(); };
/** Mitten in eine laufende Runde eingestiegen: zählt als Runde der Spielart, EP gibt es dafür wie bisher keine. */
export const addSpaet = (art, karte) => { zaehleOrt(data.orte, karte, { n: 1 }); zaehle(data.stat, art, { n: 1 }); save(); };
/** Surf: weiteste Strecke ohne Sturz in m. Gespeichert wird nur, wenn sie wächst. */
export const addWeite = (art, m) => { if (Math.floor(m) > weite(art)) { zaehle(data.stat, art, { w: Math.floor(m) }); save(); } };
export const weite = (art) => data.stat.m[art]?.w || 0;
export const addPartner = (namen, sieg) => { if (namen.length) { zaehlePartner(data.stat, namen, sieg); save(); } };

// ---------- Waffenaufsätze (Werkbank) ----------
export const waffenKills = (w) => data.waffen[w] || 0;
/** Eliminierung mit einer Waffe zählen. → gerade freigeschaltete Aufsätze */
export function addWaffenKill(w) {
  if (!aufsaetzeFuer(w).length) return []; const vorher = freieAufsaetze(w, waffenKills(w)).length;
  data.waffen = { ...data.waffen, [w]: waffenKills(w) + 1 }; save(); return freieAufsaetze(w, waffenKills(w)).slice(vorher);
}
/** Alle Aufsätze einer Waffe mit Stand: [{ id, …AUFSAETZE, frei, ab, an }] */
export const werkbank = (w) => aufsaetzeFuer(w).map(id => ({ id, ...AUFSAETZE[id], ab: freiAb(w, id), frei: waffenKills(w) >= freiAb(w, id), an: getAufbau(w).includes(id) }));
/** Gewählte Aufsätze einer Waffe, nur freigeschaltete. Gilt in allen Spielarten ohne Beute. */
export const getAufbau = (w) => (aufbau[w] || []).filter(x => waffenKills(w) >= freiAb(w, x));
/** Die ganze Auswahl lesen und setzen (gespeicherte Ausrüstungen): { <Waffe>: [Aufsätze] }. Noch gesperrte werden beim Lesen ausgelassen. */
export const getAufbauAlle = () => { const r = {}; for (const w in aufbau) { const l = getAufbau(w); if (l.length) r[w] = l; } return r; };
export function setAufbauAlle(o) { aufbau = cleanAufbau(o); festhalten(); save(); }
/** Aufsatz an- oder abbauen. */
export function setAufsatz(w, x, an = true) {
  const l = getAufbau(w), neu = an ? waffenKills(w) >= freiAb(w, x) && anbauen(w, l, x)?.auf : l.filter(o => o !== x); if (!neu) return false;
  aufbau = { ...aufbau, [w]: neu }; festhalten(); save(); return true;
}

// ---------- Tägliche Aufgaben ----------
/** Die drei Aufgaben von heute mit Stand: [{ id, text, ziel, stand, fertig, punkte, stufe, wo?, teiler? }] */
export function aufgaben() {
  data.auf = tagesWechsel(data.auf);
  return aufgabenFuer(data.auf.t).map(a => { const [stand, p] = data.auf.a[a.id] || [0, 0]; return { ...a, stand, fertig: p > 0 }; });
}
/** Ereignis aus einer Runde melden: { was: 'kill', w, kopf, hinten, weit, runde, serie, arten } | { was: 'schaden' | 'zeit', n } | { was: 'sieg', art } | { was: 'kiste' } und die aus aufgabenEreignisse.js. → gerade geschaffte Aufgaben */
export function aufgabe(e) {
  data.auf = tagesWechsel(data.auf); const { geaendert, fertig } = melde(data.auf, e);
  if (fertig.length) sichern(); else if (geaendert && !spaeter) spaeter = setTimeout(sichern, 1500); // Schaden kommt bei Dauerfeuer oft, gespeichert wird gebündelt
  return fertig;
}

// ---------- Clan-Challenges ----------
/** Siegpunkte aus Clan-Challenges vom Server übernehmen. true, wenn neue dabei sind */
export function clanBelohnung(b) {
  const neu = mergeBelohnung(data.clan, b); if (punkteAusClan(neu) === punkteAusClan(data.clan)) return false;
  data.clan = neu; save(); return true;
}
