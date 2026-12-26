// Besuchte Welten: Runden und Siege je Karte. Steht im Profil unter d.orte und wird im Reisepass zu Stempeln (ui/reisepass.js).
// Form: { <Karte>: [Runden, Siege] }. Wie im übrigen Profil zählt beim Zusammenführen je Wert der größere. Läuft im Browser und auf dem Server.
const MAX_ORTE = 48, zahl = (v) => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? Math.min(v, 1e9) : 0; };
const ortOk = (k) => /^[a-z]{2,20}$/.test(k) && k !== 'constructor';
export function mergeOrte(a, b) {
  const r = {};
  for (const x of [a, b]) for (const [k, w] of Object.entries(x && typeof x === 'object' ? x : {})) {
    if (!ortOk(k) || !Array.isArray(w) || (!r[k] && Object.keys(r).length >= MAX_ORTE)) continue;
    r[k] = [Math.max(r[k]?.[0] || 0, zahl(w[0])), Math.max(r[k]?.[1] || 0, zahl(w[1]))];
  }
  return r;
}
export const cleanOrte = (o) => mergeOrte(o, null);
/** Eine Runde (n) oder ein Sieg (s) auf dieser Karte. true, wenn es dadurch einen neuen Stempel gibt */
export function zaehleOrt(orte, karte, { n = 0, s = 0 }) {
  if (!ortOk(karte)) return false; const neu = !orte[karte]?.[0] && n > 0 || !orte[karte]?.[1] && s > 0, w = orte[karte] ??= [0, 0]; w[0] += n; w[1] += s; return neu;
}
