// Gespeicherte Ausrüstungen im Profil (d.sets, profile.js): feste Plätze, je Platz { n: Name, w: { <Teil>: Wert }, ts } oder leer { ts }.
// Der Server prüft nur Form und Größe. Was ein Wert bedeutet und ob er freigeschaltet ist, weiß der Client beim Anziehen (src/ui/ausruestungen.js).
export const PLAETZE = 6, NAME_LAENGE = 20, MAX_WERT = 1200;
const SCHLUESSEL = /^[a-zA-Z0-9_:@.-]{1,40}$/, zeit = (v) => { v = Math.floor(+v); return v > 0 && v < 1e14 ? v : 0; };
export const cleanName = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, NAME_LAENGE);
/** Nur kurze Texte und flache Gruppen davon, etwa { <Waffe>: <Satz> }, bis zwei Ebenen tief */
function cleanWert(v, tief = 2) {
  if (typeof v === 'string') return SCHLUESSEL.test(v) ? v : undefined; if (!v || typeof v !== 'object' || !tief) return undefined;
  if (Array.isArray(v)) return v.slice(0, 12).map(x => cleanWert(x, tief - 1)).filter(x => x !== undefined);
  return Object.fromEntries(Object.entries(v).slice(0, 40).filter(([k]) => SCHLUESSEL.test(k) && k !== '__proto__').map(([k, x]) => [k, cleanWert(x, tief - 1)]).filter(([, x]) => x !== undefined));
}
const cleanSet = (s) => {
  if (!s || typeof s !== 'object') return { ts: 0 }; const ts = zeit(s.ts), w = s.w && !Array.isArray(s.w) && cleanWert(s.w, 3), n = cleanName(s.n);
  return n && w && typeof w === 'object' && Object.keys(w).length && JSON.stringify(w).length <= MAX_WERT ? { n, w, ts } : { ts };
};
/** Alle Plätze, auch die leeren */
export const allePlaetze = (l) => Array.from({ length: PLAETZE }, (_, i) => cleanSet(Array.isArray(l) ? l[i] : null));
/** Fürs Profil: wer nie etwas gespeichert hat, braucht keine leeren Plätze */
export const cleanSets = (l) => { l = allePlaetze(l); return l.some(s => s.ts) ? l : []; };
/** Je Platz gewinnt die neuere Fassung, auch wenn sie ihn geleert hat. */
export const mergeSets = (a, b) => { a = allePlaetze(a); b = allePlaetze(b); return cleanSets(a.map((s, i) => (b[i].ts > s.ts ? b[i] : s))); };
