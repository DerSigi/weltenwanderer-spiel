// Statistik je Spielart und häufigste Partner. Steht im Profil unter d.stat (profile.js) und läuft im Browser und auf dem Server.
// Form: { m: { <Spielart>: { n, s, k, h, t, b, w } }, p: [[Name, Runden, Siege], …] }
// n = Runden, s = Siege, k = Eliminierungen, h = davon Menschen (k - h = Bots), t = Tode, b = meiste Eliminierungen in einer Runde, w = weiteste Strecke ohne Sturz in m (nur Surf); p = Menschen aus dem eigenen Team.
// Wie im übrigen Profil können Werte nur wachsen: Beim Zusammenführen zählt je Wert der größere.
export const WERTE = ['n', 's', 'k', 'h', 't', 'b', 'w'];
const HOECHST = new Set(['b', 'w']), nullen = () => ({ n: 0, s: 0, k: 0, h: 0, t: 0, b: 0, w: 0 }); // Höchstwerte werden nie addiert
const MAX_ARTEN = 24, MAX_PARTNER = 100, MAX_WERT = 1e9;
const zahl = (v) => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? Math.min(v, MAX_WERT) : 0; };
const artOk = (k) => /^[a-z]{2,16}$/.test(k) && k !== 'constructor';
const klein = (name) => name.toLowerCase();
const nameOk = (name) => typeof name === 'string' && name.trim() && !/^spieler( \d+)?$/i.test(name.trim()); // Gäste ohne Namen zählen nicht als Partner
const sortiert = (p) => p.sort((a, b) => b[1] - a[1] || b[2] - a[2] || (klein(a[0]) < klein(b[0]) ? -1 : 1)).slice(0, MAX_PARTNER);

export const leereStat = () => ({ m: {}, p: [] });
export function mergeStat(a, b) {
  const m = {}, p = new Map();
  for (const x of [a, b]) {
    for (const [art, w] of Object.entries(x?.m && typeof x.m === 'object' ? x.m : {})) {
      if (!artOk(art) || (!m[art] && Object.keys(m).length >= MAX_ARTEN)) continue;
      m[art] ??= nullen(); for (const k of WERTE) m[art][k] = Math.max(m[art][k], zahl(w?.[k]));
    }
    for (const z of Array.isArray(x?.p) ? x.p.slice(0, MAX_PARTNER) : []) {
      if (!Array.isArray(z) || !nameOk(z[0])) continue;
      const name = z[0].trim().slice(0, 16), alt = p.get(klein(name));
      p.set(klein(name), [name, Math.max(alt?.[1] || 0, zahl(z[1])), Math.max(alt?.[2] || 0, zahl(z[2]))]);
    }
  }
  return { m, p: sortiert([...p.values()]) };
}
export const cleanStat = (s) => mergeStat(s, null);

/** Werte einer Spielart erhöhen: zaehle(stat, 'dm', { n: 1 }). `b` und `w` sind Höchstwerte, alles andere wird addiert. */
export function zaehle(stat, art, plus) {
  if (!artOk(art)) return;
  const w = stat.m[art] ??= nullen();
  for (const [k, v] of Object.entries(plus)) w[k] = HOECHST.has(k) ? Math.max(w[k], v) : w[k] + v;
}
/** Nach einer Runde: jeder Name bekommt eine gemeinsame Runde und bei einem Sieg einen gemeinsamen Sieg. */
export function zaehlePartner(stat, namen, sieg) {
  for (const name of namen) {
    if (!nameOk(name)) continue; let z = stat.p.find(x => klein(x[0]) === klein(name));
    if (!z) stat.p.push(z = [name, 0, 0]); z[1]++; if (sieg) z[2]++;
  }
  stat.p = sortiert(stat.p);
}
/** Eine Spielart oder, ohne `art`, alle zusammen */
export function summe(stat, art = null) {
  const r = nullen();
  for (const [a, w] of Object.entries(stat?.m || {})) if (!art || a === art) for (const k of WERTE) r[k] = HOECHST.has(k) ? Math.max(r[k], w[k]) : r[k] + w[k];
  return r;
}
