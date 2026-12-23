// Clan-Challenges: jede Woche drei Stück (leicht, mittel, schwer), für alle Clans dieselben. Alle Mitglieder zählen zusammen, belohnt wird mit Siegpunkten.
// Läuft im Browser (Zählen, Anzeige) und auf dem Server (clans.js). Die Ereignisse sind dieselben wie bei den täglichen Aufgaben (aufgaben.js).
// Neue Challenge: Eintrag hier genügt; die drei Listen bleiben am besten teilerfremd lang.
import { FERN, tagNr } from './aufgaben.js';

/** Siegpunkte je Mitglied, das mitgeholfen hat */
export const CLAN_PUNKTE = { leicht: 2, mittel: 3, schwer: 5 };
/** Das Ziel wächst mit der Größe des Clans zu Wochenbeginn, höchstens bis GROSS Mitglieder */
export const KLEIN = 2, GROSS = 10;
const mit = (...liste) => (e) => +liste.includes(e.w);
// je = Ziel je Mitglied, was/zaehlt/teiler/gruppe wie in aufgaben.js, max = so viel nimmt der Server je Meldung (alle paar Sekunden) höchstens an,
// text(n) = Beschreibung mit dem Ziel n
export const CHALLENGES = {
  leicht: [
    { id: 'kills', was: 'kill', je: 40, max: 40, text: (n) => `Eliminiert zusammen ${n} Gegner` },
    { id: 'schaden', was: 'schaden', je: 6000, max: 15000, text: (n) => `Verursacht zusammen ${n} Schaden`, zaehlt: (e) => e.n },
    { id: 'zeit', was: 'zeit', je: 5400, max: 60, teiler: 60, text: (n) => `Spielt zusammen ${n} Minuten in Runden`, zaehlt: (e) => e.n },
  ],
  mittel: [
    { id: 'kopf', was: 'kill', je: 12, max: 30, gruppe: 'kopf', text: (n) => `Eliminiert zusammen ${n} Gegner mit einem Kopftreffer`, zaehlt: (e) => +!!e.kopf },
    { id: 'gewehr', was: 'kill', je: 25, max: 40, text: (n) => `Eliminiert zusammen ${n} Gegner mit AR-556 oder BR-7`, zaehlt: mit('grenzer', 'dreischlag') },
    { id: 'kisten', was: 'kiste', je: 25, max: 40, text: (n) => `Öffnet zusammen ${n} Kisten`, wo: 'Battle Royale' },
    { id: 'pistole', was: 'kill', je: 12, max: 30, text: (n) => `Eliminiert zusammen ${n} Gegner mit Pistole oder Revolver`, zaehlt: mit('stechling', 'donnerhahn') },
  ],
  schwer: [
    { id: 'siege', was: 'sieg', je: 4, max: 2, text: (n) => `Gewinnt zusammen ${n} Runden` },
    { id: 'messer', was: 'kill', je: 12, max: 30, text: (n) => `Eliminiert zusammen ${n} Gegner mit dem Messer`, zaehlt: mit('messer') },
    { id: 'fern', was: 'kill', je: 10, max: 30, text: (n) => `Eliminiert zusammen ${n} Gegner aus mehr als ${FERN} Metern`, zaehlt: (e) => +(e.weit > FERN) },
    { id: 'kopfviel', was: 'kill', je: 25, max: 30, gruppe: 'kopf', text: (n) => `Eliminiert zusammen ${n} Gegner mit einem Kopftreffer`, zaehlt: (e) => +!!e.kopf },
    { id: 'scharf', was: 'kill', je: 12, max: 30, text: (n) => `Eliminiert zusammen ${n} Gegner mit dem Scharfschützengewehr`, zaehlt: mit('falkenauge') },
  ],
};
const ALLE = new Map(Object.values(CHALLENGES).flat().map(c => [c.id, c]));
export const challengeById = (id) => ALLE.get(id) || null;

/** Laufende Nummer der Woche, gewechselt wird in der Nacht auf Montag. Tag 0 war ein Donnerstag. */
export const wochenNr = (d = new Date()) => Math.floor((tagNr(d) + 3) / 7);
/** Zeitpunkt (ms), an dem die Woche endet */
export function wochenEnde(w) { const d = new Date(((w + 1) * 7 - 3) * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); }
/** Die drei Challenges einer Woche für einen Clan mit n Mitgliedern */
export function challengesFuer(w, n) {
  const gross = Math.min(GROSS, Math.max(KLEIN, n)), nimm = (stufe, i) => { const l = CHALLENGES[stufe], c = l[i % l.length]; return { ...c, stufe, punkte: CLAN_PUNKTE[stufe], ziel: c.je * gross }; };
  const m = nimm('mittel', w); let i = w, s; do s = nimm('schwer', i++); while (s.gruppe && s.gruppe === m.gruppe);
  return [nimm('leicht', w), m, s];
}
/** Was ein Ereignis zu einer Challenge beiträgt (0 = nichts) */
export function beitrag(c, e) { if (c.was !== e.was) return 0; const n = c.zaehlt ? +c.zaehlt(e) : 1; return n > 0 ? n : 0; }

// ---------- Belohnungen im Profil: d.clan = { '<Woche>:<Challenge>': Siegpunkte } ----------
// Jede Challenge zählt je Woche nur einmal, auch wenn man den Clan wechselt.
/** Unbekanntes säubern, höchstens die neuesten 600 Einträge (rund vier Jahre) */
export function cleanBelohnung(b) {
  return Object.fromEntries(Object.entries(b && typeof b === 'object' && !Array.isArray(b) ? b : {}).filter(([k, v]) => /^\d{4,5}:[a-z]{2,16}$/.test(k) && Number.isInteger(v) && v > 0 && v <= 10)
    .sort((x, y) => parseInt(y[0]) - parseInt(x[0])).slice(0, 600));
}
export function mergeBelohnung(a, b) {
  const r = { ...cleanBelohnung(a) }; for (const [k, v] of Object.entries(cleanBelohnung(b))) r[k] = Math.max(v, r[k] || 0); return r;
}
export const punkteAusClan = (b) => Object.values(b || {}).reduce((s, v) => s + v, 0);
