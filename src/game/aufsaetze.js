// Waffenaufsätze: Visier, Mündung, Griff und Magazin. Ein Aufsatz ändert Streuung, Rückstoß, Reichweite, Vergrößerung, Magazin oder Nachladen, nie den Schaden.
// Im Battle Royale findet man sie, in den anderen Spielarten schaltet man sie je Waffe mit Eliminierungen frei und baut sie an der Werkbank an (src/ui/werkbank.js).
// Wird vom Server, von den Bots und vom Client genutzt. Aussehen: src/weapons/aufsatzModelle.js. Test: tools/test-aufsaetze.mjs.
//
// Ein loser Aufsatz am Boden ist { k: 'u', u: '<Aufsatz>' } (x ist dort schon der Ort).
// Eine Waffe mit Aufsätzen ist { w, ammo, auf: ['rotpunkt', …] } im Client, { w, m, x: […] } im Netzzustand und { k: 'w', w, mag, auf } am Boden.
// Gerechnet wird überall mit waffeMit(w, auf), das liefert eine fertige Waffendefinition wie in WEAPONS (immer dasselbe Objekt für dieselbe Auswahl).
import { WEAPONS, WEAPON_IDS, RARITIES } from './weapons.js';

export const PLAETZE = ['visier', 'muendung', 'griff', 'magazin'];
export const PLATZ_NAMEN = { visier: 'Visier', muendung: 'Mündung', griff: 'Griff', magazin: 'Magazin' };
export const TASCHE_MAX = 8; // so viele lose Aufsätze kann man tragen

// werte: Faktoren auf spread (Hüfte), zielStreu (beim Zielen), rueck (Rückstoß), range, reload, mag; zoom ist ein fester Wert; leise: Schuss kaum zu hören.
// tiefStreu, tiefRueck gelten nur geduckt und liegend.
export const AUFSAETZE = {
  rotpunkt:   { name: 'Reflexvisier', platz: 'visier', rarity: 'common', fuer: ['stechling', 'donnerhahn', 'flintbuechse', 'hornisse', 'doppelzorn'], werte: { zielStreu: 0.75, zoomMin: 1.5 }, text: 'Klarer Leuchtpunkt, 25 % weniger Streuung beim Zielen' },
  fern3:      { name: 'Kampfvisier 3×', platz: 'visier', rarity: 'rare', fuer: ['wespe', 'grenzer', 'dreischlag', 'hornisse', 'sternbrecher'], werte: { zoom: 3 }, text: 'Dreifache Vergrößerung' },
  fern8:      { name: 'Fernvisier 8×', platz: 'visier', rarity: 'epic', fuer: ['falkenauge'], werte: { zoom: 8 }, text: 'Achtfache statt fünffacher Vergrößerung' },
  kompensator: { name: 'Kompensator', platz: 'muendung', rarity: 'uncommon', fuer: ['stechling', 'wespe', 'grenzer', 'dreischlag', 'hornisse', 'falkenauge'], werte: { rueck: 0.75 }, text: '25 % weniger Rückstoß' },
  wuerge:     { name: 'Würgebohrung', platz: 'muendung', rarity: 'uncommon', fuer: ['flintbuechse', 'doppelzorn'], werte: { spread: 0.8 }, text: 'Schrot bleibt enger zusammen, 20 % weniger Streuung' },
  langlauf:   { name: 'Verlängerter Lauf', platz: 'muendung', rarity: 'uncommon', fuer: ['wespe', 'grenzer', 'donnerhahn', 'sternbrecher'], werte: { range: 1.2 }, text: '20 % mehr Reichweite' },
  daempfer:   { name: 'Schalldämpfer', platz: 'muendung', rarity: 'rare', fuer: ['stechling', 'wespe', 'grenzer', 'dreischlag', 'falkenauge'], werte: { range: 0.85, leise: true }, text: 'Leiser Schuss ohne Mündungsfeuer, dafür 15 % weniger Reichweite' },
  vordergriff: { name: 'Vordergriff', platz: 'griff', rarity: 'common', fuer: ['wespe', 'grenzer', 'dreischlag', 'hornisse', 'sternbrecher'], werte: { rueck: 0.88, spread: 0.9 }, text: '12 % weniger Rückstoß, 10 % weniger Streuung aus der Hüfte' },
  laser:      { name: 'Laser', platz: 'griff', rarity: 'uncommon', fuer: ['stechling', 'flintbuechse', 'wespe', 'grenzer', 'sternbrecher'], werte: { spread: 0.75 }, fuerSchrot: { spread: 0.9 }, text: '25 % weniger Streuung aus der Hüfte (Schrotflinte 10 %)' },
  zweibein:   { name: 'Zweibein', platz: 'griff', rarity: 'rare', fuer: ['grenzer', 'dreischlag'], werte: { tiefRueck: 0.5, tiefStreu: 0.7 }, text: 'Geduckt und liegend halber Rückstoß und 30 % weniger Streuung' },
  erweitert:  { name: 'Großes Magazin', platz: 'magazin', rarity: 'uncommon', fuer: ['stechling', 'flintbuechse', 'wespe', 'grenzer', 'dreischlag', 'hornisse', 'falkenauge', 'sternbrecher'], werte: { reload: 1.1 }, mag: { stechling: 20, flintbuechse: 7, wespe: 40, grenzer: 40, dreischlag: 33, hornisse: 130, falkenauge: 7, sternbrecher: 52 }, text: 'Mehr Schuss im Magazin, Nachladen dauert 10 % länger' },
  schnell:    { name: 'Schnelllader', platz: 'magazin', rarity: 'rare', fuer: ['stechling', 'flintbuechse', 'wespe', 'grenzer', 'dreischlag', 'donnerhahn', 'hornisse', 'falkenauge', 'doppelzorn', 'sternbrecher'], werte: { reload: 0.78 }, text: 'Nachladen geht 22 % schneller' },
};
export const AUFSATZ_IDS = Object.keys(AUFSAETZE);
export const RANG = ['common', 'uncommon', 'rare', 'epic', 'legendary']; // beim Laden nichts aus weapons.js benutzen, das lädt über die Modelle diese Datei
const rang = (id) => RANG.indexOf(AUFSAETZE[id].rarity);

export const passt = (x, w) => !!AUFSAETZE[x]?.fuer.includes(w);
/** Alle Aufsätze einer Waffe, die häufigsten zuerst. */
export const aufsaetzeFuer = (w) => AUFSATZ_IDS.filter(x => passt(x, w)).sort((a, b) => rang(a) - rang(b));
/** Auswahl von außen säubern: nur bekannte und passende, je Platz höchstens einer, in fester Reihenfolge. */
export function sauber(w, liste) {
  if (!WEAPONS[w] || !Array.isArray(liste)) return [];
  const l = liste.filter(x => typeof x === 'string' && Object.hasOwn(AUFSAETZE, x) && passt(x, w));
  return PLAETZE.map(p => l.find(x => AUFSAETZE[x].platz === p)).filter(Boolean);
}
export const aufPlatz = (auf, platz) => (auf || []).find(x => AUFSAETZE[x]?.platz === platz) || null;
/** Aufsatz anbauen. → { auf: neue Auswahl, alt: der abgelöste Aufsatz oder null } oder null, wenn er nicht passt */
export function anbauen(w, auf, x) {
  if (!passt(x, w)) return null; const alt = aufPlatz(auf, AUFSAETZE[x].platz);
  return { auf: sauber(w, [...(auf || []).filter(o => o !== alt), x]), alt };
}

const fertig = new Map();
/** Kennung einer Waffe samt Aufsätzen, für Zwischenspeicher. */
export const schluessel = (w, auf) => (auf?.length ? w + '+' + auf.join('+') : w);
/** Waffendefinition mit Aufsätzen. Ohne Aufsätze ist es der Eintrag aus WEAPONS selbst. */
export function waffeMit(w, auf) {
  const grund = WEAPONS[w]; if (!grund || !auf?.length) return grund;
  const k = schluessel(w, auf); let d = fertig.get(k); if (d) return d;
  const l = sauber(w, auf); if (schluessel(w, l) !== k) return waffeMit(w, l); // unsaubere Listen nicht zwischenspeichern
  d = { ...grund, auf: l };
  for (const x of l) {
    const A = AUFSAETZE[x], v = { ...A.werte, ...(grund.pellets > 1 && A.fuerSchrot) };
    for (const n of ['spread', 'range', 'reload']) if (v[n]) d[n] *= v[n];
    for (const n of ['zielStreu', 'rueck', 'tiefStreu', 'tiefRueck']) if (v[n]) d[n] = (d[n] ?? 1) * v[n];
    if (v.zoom) d.zoom = v.zoom; if (v.zoomMin) d.zoom = Math.max(d.zoom, v.zoomMin); if (v.leise) d.leise = true; if (A.mag) d.mag = A.mag[w];
  }
  fertig.set(k, d); return d;
}

// ---------- Freischalten für die Spielarten ohne Beute ----------
/** Eliminierungen mit der Waffe bis zum ersten, zweiten … Aufsatz (Reihenfolge wie aufsaetzeFuer). */
export const FREI_AB = [5, 15, 30, 50, 75, 100, 130, 160, 200];
export const freiAb = (w, x) => FREI_AB[aufsaetzeFuer(w).indexOf(x)] ?? Infinity;
export const freieAufsaetze = (w, kills) => aufsaetzeFuer(w).filter(x => (kills || 0) >= freiAb(w, x));
/** Zähler je Waffe säubern und zusammenführen (Profil, d.waffen). */
export const cleanWaffen = (o) => { const r = {}; if (o && typeof o === 'object') for (const w of WEAPON_IDS) { const n = Math.floor(+o[w]); if (n > 0) r[w] = Math.min(n, 1e7); } return r; };
export const mergeWaffen = (a, b) => { const r = { ...a }; for (const w in b) r[w] = Math.max(r[w] || 0, b[w]); return r; };
/** Auswahl der Werkbank säubern: { <Waffe>: [Aufsätze] }. */
export const cleanAufbau = (o) => { const r = {}; if (o && typeof o === 'object') for (const w of WEAPON_IDS) { const l = sauber(w, o[w]); if (l.length) r[w] = l; } return r; };

// ---------- Beute und Bots ----------
/** Zufälliger Aufsatz, gewichtet nach Seltenheit. w = nur passend zu dieser Waffe, mindestens = niedrigste Seltenheit. */
export function zufallsAufsatz(rng = Math.random, w = null, mindestens = 'common') {
  const l = AUFSATZ_IDS.filter(x => (!w || passt(x, w)) && rang(x) >= RANG.indexOf(mindestens)); if (!l.length) return null;
  let r = rng() * l.reduce((s, x) => s + RARITIES[AUFSAETZE[x].rarity].weight, 0);
  for (const x of l) { r -= RARITIES[AUFSAETZE[x].rarity].weight; if (r <= 0) return x; } return l[l.length - 1];
}
/** Zufällige Ausstattung: jeder Platz ist mit der Wahrscheinlichkeit p belegt. */
export function zufallsAufbau(w, p = 0.35, rng = Math.random) {
  return sauber(w, PLAETZE.map(pl => { const l = aufsaetzeFuer(w).filter(x => AUFSAETZE[x].platz === pl); return l.length && rng() < p ? l[Math.floor(rng() * l.length)] : null; }));
}
