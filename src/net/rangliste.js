// Globale Rangliste über alle Konten des Servers (lobbys.js) und die Rechenregeln, die sie mit der Rangliste unter Freunden teilt (ui/statistik.js).
// Der Server sortiert und schickt nur eine Seite, sonst wären es bei vielen Konten mehrere MB je Aufruf. Partner bleiben privat.
import { MODI } from './modi.js';
import { summe } from './statistik.js';

export const SEITE = 50, MIN_RUNDEN = 10; // ab so vielen Runden zählen Siegquote und K/D, sonst stünde vorn, wer eine einzige Runde gewonnen hat
/** Zahlen eines Spielers { n, s, k, m } für eine Spielart. Ohne Spielart zählen auch Runden von vor der Statistik mit; `neu` = nur die seitdem, denn Tode und Art der Gegner sind von früher nicht bekannt. */
export const werte = (z, art) => { const neu = summe(z, art); return art ? neu : { ...neu, neu, n: z.n, s: z.s, k: z.k }; };
export const botKills = ({ neu, ...w }) => Math.max(0, (neu || w).k - (neu || w).h);
export const kdWert = ({ neu, ...w }) => (neu || w).k / Math.max(1, (neu || w).t);
/** Wonach sich sortieren lässt */
export const WERT = { n: (w) => w.n, s: (w) => w.s, quote: (w) => (w.n ? w.s / w.n : 0), k: (w) => w.k, h: (w) => w.h, bots: botKills, kd: kdWert, b: (w) => w.b, w: (w) => w.w };
/** Zu wenige Runden für einen vorderen Platz nach Siegquote oder K/D */
export const zuWenig = (w, nach) => (nach === 'quote' ? w.n : nach === 'kd' ? (w.neu || w).n : MIN_RUNDEN) < MIN_RUNDEN;

/** Anfrage von außen säubern. ab = null heißt: die Seite mit dem eigenen Platz */
export function cleanAnfrage(m) {
  const art = MODI.some(x => x.id === m.art) ? m.art : null, ab = Math.floor(+m.ab);
  const nach = art === 'surf' ? (m.nach === 'n' ? 'n' : 'w') : typeof m.nach === 'string' && m.nach !== 'w' && Object.hasOwn(WERT, m.nach) ? m.nach : 's';
  return { art, nach, ab: m.ab === null ? null : ab > 0 ? Math.min(ab, 1e6) : 0, suche: typeof m.suche === 'string' ? m.suche.slice(0, 16).trim().toLowerCase() : '' };
}
/** konten = [[Schlüssel, Profil], …] → [{ k, w }, …], der Beste zuerst. Gleichstand: mehr Eliminierungen, dann nach Namen */
export function sortiere(konten, art, nach) {
  const f = WERT[nach], l = konten.map(([k, { d }]) => { const w = werte({ n: d.matches, s: d.siege, k: d.kills, m: d.stat.m }, art); return { k, w, x: f(w), wenig: zuWenig(w, nach) }; });
  return l.sort((a, b) => a.wenig - b.wenig || b.x - a.x || b.w.k - a.w.k || (a.k < b.k ? -1 : 1));
}
/** Eine Seite für den Spieler ich. Die Plätze gelten auch bei einer Suche für die ganze Liste. */
export function seite(liste, a, ich, { zeige = (k) => k, tag = () => '' } = {}) {
  const zeile = (z, i) => ({ platz: i + 1, name: zeige(z.k), clan: tag(z.k) || undefined, ich: z.k === ich || undefined, w: z.w });
  let l = liste.map((z, i) => [z, i]); if (a.suche) l = l.filter(([z]) => z.k.includes(a.suche));
  const wo = liste.findIndex(z => z.k === ich), stelle = l.findIndex(([z]) => z.k === ich), letzte = Math.max(0, Math.ceil(l.length / SEITE) - 1);
  const ab = Math.min(letzte, Math.floor((a.ab ?? Math.max(0, stelle)) / SEITE)) * SEITE;
  return { art: a.art, nach: a.nach, suche: a.suche, ab, n: l.length, alle: liste.length, l: l.slice(ab, ab + SEITE).map(([z, i]) => zeile(z, i)), ich: wo < 0 ? null : zeile(liste[wo], wo) };
}
