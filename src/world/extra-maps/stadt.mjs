// Eisenhafen: riesige Hafenstadt auf einer Insel, Straßenraster nach dem Vorbild New Yorks. Norden ist negatives z.
// Dieses Modul liefert nur Daten; Straßen, Häuser und Kollision baut src/world/stadt.js. Format einer Stadtkarte:
//   size      Seitenlänge der Welt · lobby {x,z} · pois [[Name,x,z]] · colors wie bei den anderen Karten
//   ebene     Höhe der Fahrbahn; Gehwege liegen GEHWEG höher
//   zellen    [{ x, z, w, d }] asphaltierte Rechtecke (Mitte, Maße). Außerhalb fällt das Land zum Wasser ab.
//   bloecke   [{ x, z, w, d, art: 'haus'|'platz'|'park' }] Gehwegflächen mit Bordstein, Park = Wiese mit Wegen
//   wege      [{ x, z, w, d }] befestigte Wege im Park
//   objekte   [{ typ, x, z, rot 0–3, y? }] Kürzel aus HAUSTYPEN (stadt.js) und MOEBEL (stadtmoebel.js), rot 0 = Tür nach Süden (+z)
//   kais      [{ x, z, w, d }] befestigte Flächen über tiefem Wasser (freiwillig, eisenhafen.mjs)
//   relief    { hoehe(x, z), wiese(x, z), farbe(x, z, h, imHaus) } Gelände mit Gefälle statt ebener Straßen (freiwillig, calvarienberg.mjs)
//   netz      { punkte: [[x,z]], kanten: [[a,b]] } Wege für Bots im Freien; Haustüren hängt navnetz.js selbst an
import { HAUSTYPEN } from '../../buildings/stadt.js';
import { ausbau } from './eisenhafen.mjs';
import { stelleMarkthalle, stelleBahnhofshalle } from '../../buildings/hallen.js';

export const EBENE = 3, GEHWEG = 0.15;
const zufall = (s) => { const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); return z; };

/** Baut eine Stadtkarte aus einem Raster. viertel(i, j, x, z) → { art, enden, mitte, … } je Block oder null (Wasser). */
export function stadtPlan({ id, name, description, spalten, zeilen, size, viertel, pois, lobby, bahn = null, ausbau = null, samen = 11, colors = ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'] }) {
  const PX = 100, PZ = 70, AVE = 14, STR = 9, W = PX - AVE, D = PZ - STR, GA = 4, GS = 3.5; // Raster, Fahrbahnen, Gehwege
  const parks = [], z = zufall(samen), zellen = [], bloecke = [], wege = [], objekte = [], punkte = [], kanten = [], ecken = new Map(), haeuser = [];
  const kx = (i) => (i - (spalten - 1) / 2) * PX, kz = (j) => (j - (zeilen - 1) / 2) * PZ, wahl = (l) => l[Math.floor(z() * l.length)];
  const obj = (typ, x, zz, rot = 0, mehr) => objekte.push({ typ, x: +x.toFixed(2), z: +zz.toFixed(2), rot: ((rot % 4) + 4) % 4, ...mehr });
  const pt = (x, zz) => punkte.push([+x.toFixed(2), +zz.toFixed(2)]) - 1, kette = (l) => { for (let i = 1; i < l.length; i++) kanten.push([l[i - 1], l[i]]); };
  const art = (i, j) => i < 0 || j < 0 || i >= spalten || j >= zeilen ? null : viertel(i, j, kx(i), kz(j));

  /** Häuserzeile: 78 m, Enden mit Eckhäusern, dazwischen Häuser und mindestens eine Gasse. rot 0 blickt nach Süden, 2 nach Norden. */
  function zeile(cx, cz, rot, v) {
    const L = W - 2 * GA, dir = rot === 0 ? 1 : -1, front = cz + dir * (D / 2 - GS), gassen = [];
    const setze = (typ, u) => { const h = HAUSTYPEN[typ], x = cx + dir * (u + h.b / 2 - L / 2); obj(typ, x, front - dir * h.t / 2, rot); haeuser.push({ typ, x, front, dir }); return h.b; };
    if (v.sued && rot === 0) { let u = 0; for (const t of v.sued) if (t) u += setze(t, u); else { gassen.push(cx + dir * (u + 1.5 - L / 2)); u += 3; } return gassen; }
    const l = wahl(v.links), r = wahl(v.rechts), folge = []; let rest = L - HAUSTYPEN[l].b - HAUSTYPEN[r].b, luecken = 0;
    while (rest >= 9) { if (luecken < 2 && rest >= 12 && z() < 0.3) { folge.push(null); rest -= 3; luecken++; continue; } const m = v.mitte.filter(t => HAUSTYPEN[t].b <= rest && (HAUSTYPEN[t].b === rest || rest - HAUSTYPEN[t].b >= 3)); if (!m.length) break; const t = wahl(m); folge.push(t); rest -= HAUSTYPEN[t].b; }
    while (rest >= 3) { folge.splice(Math.floor(z() * (folge.length + 1)), 0, null); rest -= 3; luecken++; }
    let u = setze(l, 0); for (const t of folge) if (t) u += setze(t, u); else { gassen.push(cx + dir * (u + 1.5 - L / 2)); u += 3; } setze(r, u);
    return gassen;
  }

  for (let i = 0; i < spalten; i++) for (let j = 0; j < zeilen; j++) {
    const v = art(i, j); if (!v) continue; const x = kx(i), zz = kz(j), nx = W / 2 - 2.9, nz = D / 2 - 1.3;
    zellen.push({ x, z: zz, w: PX, d: PZ });
    if (v.art === 'park') { if (v.start) park(v, i, j); continue; }
    bloecke.push({ x, z: zz, w: W, d: D, art: v.art });
    // Gehwegring: Ecken, Gassen, Hofmitte
    const E = [[-nx, -nz], [nx, -nz], [nx, nz], [-nx, nz]].map(([a, b]) => pt(x + a, zz + b)); ecken.set(i + ',' + j, E);
    const reihe = (ziel, liste) => { const s = liste.map(q => [q, pt(q, ziel)]).sort((a, b) => a[0] - b[0]); return s; };
    const vorher = v.halle && [objekte, punkte, kanten, haeuser].map(l => [l, l.length]);
    if (v.art === 'haus') {
      const gN = zeile(x, zz, 2, v), gS = zeile(x, zz, 0, v);
      const hof = [x - nx, ...gN, ...gS, x + nx].sort((a, b) => a - b).map(q => [q, pt(q, zz)]), hofP = (q) => hof.find(h => h[0] === q)[1]; kette(hof.map(h => h[1]));
      for (const [g, zl, a, b] of [[gN, zz - nz, E[0], E[1]], [gS, zz + nz, E[3], E[2]]]) { const r = reihe(zl, g); kette([a, ...r.map(p => p[1]), b]); for (const [q, p] of r) kanten.push([p, hofP(q)]); }
      kette([E[0], hof[0][1], E[3]]); kette([E[1], hof[hof.length - 1][1], E[2]]);
      // Hinterhof: Müllcontainer, Kisten, Stellungen neben den Laufwegen
      const gassen = [...gN, ...gS]; for (let k = 0; k < 5; k++) { const q = x + (z() - 0.5) * (W - 24), s = z() < 0.5 ? -1 : 1; if (gassen.some(g => Math.abs(g - q) < 3.6)) continue; const t = z(); if (v.hof) obj('seecontainer', q, zz + s * 3.1, 1); else if (t < 0.6) obj('muell', q, zz + s * 3.4, 1); else if (t < 0.8) obj('stellung', q, zz + s * 3.6, s > 0 ? 0 : 2); else obj('truemmer', q, zz + s * 4, 0); }
      if (z() < 0.35) for (const g of [wahl([...gN, ...gS])]) if (g != null) obj('geruest', g + 1.5, zz + (gS.includes(g) ? 1 : -1) * (D / 2 - 1.75), 0);
    } else { // Platz: Mitte und Seiten verbunden
      const M = pt(x, zz), S = [[0, -nz], [nx, 0], [0, nz], [-nx, 0]].map(([a, b]) => pt(x + a, zz + b)); kette([E[0], S[0], E[1], S[1], E[2], S[2], E[3], S[3], E[0]]); for (const p of [...S, ...E]) kanten.push([M, p]);
      v.platz?.(obj, x, zz, z, { W, D });
    }
    if (v.halle) { for (const [l, n] of vorher) l.length = n; bloecke.at(-1).art = 'halle'; kette([...E, E[0]]); v.halle(obj, x, zz); } // Der Block wird erst wie immer gewürfelt und dann geräumt: So bleiben alle übrigen Häuser, wo sie sind
    moebel(i, j, x, zz, v);
  }
  // Übergänge an den Kreuzungen
  for (const [k, E] of ecken) { const [i, j] = k.split(',').map(Number), r = ecken.get(i + 1 + ',' + j), u = ecken.get(i + ',' + (j + 1)); if (r) kanten.push([E[1], r[0]], [E[2], r[3]]); if (u) kanten.push([E[3], u[0]], [E[2], u[1]]); }

  /** Laternen, Autos, Barrikaden rund um einen Block. Jede Straße gehört dem Block nördlich bzw. westlich davon. */
  function moebel(i, j, x, zz, v) {
    const hx = W / 2, hz = D / 2, bahnAve = bahn && Math.abs(x + PX / 2 - bahn.x) < 1, bahnWest = bahn && Math.abs(x - PX / 2 - bahn.x) < 1;
    for (const u of [-28, 0, 28]) { obj('laterne', x + u, zz + hz - 0.45, 0); if (u) obj('laterne', x + u, zz - hz + 0.45, 2); }
    if (!bahnAve) for (const u of [-16, 16]) obj('laterne', x + hx - 0.45, zz + u, 1); if (!bahnWest) for (const u of [-16, 16]) obj('laterne', x - hx + 0.45, zz + u, 3);
    obj('ampel', x + hx - 0.5, zz + hz - 0.5, 0); obj('ampel', x - hx + 0.5, zz - hz + 0.5, 2);
    if (z() < 0.7) obj('hydrant', x - 20 + z() * 8, zz + hz - 0.5, 0); if (z() < 0.7) obj('hydrant', x + 12 + z() * 8, zz - hz + 0.5, 0);
    if (v.leer) return;
    const autos = v.autos || ['limo', 'limo2', 'limo3', 'klein', 'klein2', 'kombi', 'kombi2', 'pickup', 'taxi', 'taxi', 'transporter', 'wrack'];
    for (const s of [-1, 1]) for (let u = -hz + 7; u < hz - 6; u += 6.6) if (z() < 0.42) obj(wahl(autos), x + s * (hx + 1.15 + z() * 0.25), zz + u, s > 0 ? 2 : 0);
    const seite = z() < 0.5 ? 1 : -1; for (let u = -hx + 9; u < hx - 8; u += 6.8) if (z() < 0.36 && Math.abs(u) > 8) obj(wahl(autos), x + u, zz + seite * (hz + 1.15 + z() * 0.2), seite > 0 ? 1 : 3);
    // Barrikaden mitten im Block (nicht auf den Übergängen)
    if (art(i, j + 1)) { const t = z(), q = x + (z() - 0.5) * 8; if (t < 0.3) obj('sperre', q, zz + hz + STR / 2, 1); else if (t < 0.42) obj('truemmer', q, zz + hz + STR / 2, 0); else if (t < 0.5) obj('bus', q, zz + hz + STR / 2 - 0.6, 1); }
    if (art(i + 1, j) && !bahnAve) { const t = z(), q = zz + (z() - 0.5) * 16; if (t < 0.28) { obj('sperre', x + hx + AVE / 2 - 1.9, q, 0); obj('stellung', x + hx + AVE / 2 + 4, q + 1, z() < 0.5 ? 0 : 2); } else if (t < 0.4) obj('bus', x + hx + AVE / 2 - 0.5, q, 1); else if (t < 0.55) obj('taxi', x + hx + AVE / 2 + 1, q, z() < 0.5 ? 1 : 0); }
    if (art(i + 1, j) && art(i, j + 1) && art(i + 1, j + 1) && !bahnAve && z() < 0.3) obj('stellung', x + PX / 2, zz + PZ / 2, Math.floor(z() * 4));
  }
  function park(v, i, j) { // großer Park über mehrere Zellen, v.breit × v.tief
    const x = kx(i) + (v.breit - 1) * PX / 2, zz = kz(j) + (v.tief - 1) * PZ / 2, w = v.breit * PX - AVE, d = v.tief * PZ - STR; bloecke.push({ x, z: zz, w, d, art: 'park' });
    const nx = w / 2 - 2.9, nz = d / 2 - 1.3, gx = [-nx, -w / 6, w / 6, nx], gz = [-nz, -d / 6, d / 6, nz], G = gz.map(b => gx.map(a => pt(x + a, zz + b)));
    for (let a = 0; a < 4; a++) { kette(G[a]); kette(G.map(r => r[a])); }
    for (const a of [-w / 6, w / 6]) wege.push({ x: x + a, z: zz, w: 4, d: d - 8 }); for (const b of [-d / 6, d / 6]) wege.push({ x, z: zz + b, w: w - 8, d: 4 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { obj('stellung', x + a * w / 6 + 6, zz + b * d / 6 + 6, a > 0 ? 1 : 3); obj('bank', x + a * w / 6 + 3, zz + b * d / 12, 1); obj('bank', x + a * w / 12, zz + b * d / 6 + 3, 0); obj('truemmer', x + a * w / 3, zz + b * d / 3, 0); }
    obj('diner', x, zz, 0); obj('kiosk', x + w / 6 + 5, zz - 6, 1); obj('kiosk', x - w / 6 - 5, zz + 8, 3);
    for (let u = -w / 2 + 14; u < w / 2 - 10; u += 27) { obj('laterne', x + u, zz - d / 2 + 0.45, 2); obj('laterne', x + u, zz + d / 2 - 0.45, 0); }
    for (let a = 0; a < v.breit; a++) for (let b = 0; b < v.tief; b++) for (const [q, c] of [[i + a, j - 1], [i + a, j + v.tief], [i - 1, j + b], [i + v.breit, j + b]]) (v.rand ??= []).push([q, c]);
    v.netzRand = [G[0], G[3], G.map(r => r[0]), G.map(r => r[3])]; parks.push({ v, i, j, x, zz, w, d });
  }
  // Park an die Ecken der Nachbarblöcke anschließen
  for (const { v, i, j } of parks) for (let a = 0; a < Math.max(v.breit, v.tief); a++) for (const [q, c, e] of [[i + a, j - 1, [2, 3]], [i + a, j + v.tief, [0, 1]], [i - 1, j + a, [1, 2]], [i + v.breit, j + a, [0, 3]]]) {
    const E = ecken.get(q + ',' + c); if (!E || c < j && q >= i + v.breit || (c === j - 1 || c === j + v.tief) && a >= v.breit || (q === i - 1 || q === i + v.breit) && a >= v.tief) continue;
    for (const k of e) { let best = null, bd = 60; for (const p of v.netzRand.flat()) { const dd = Math.hypot(punkte[p][0] - punkte[E[k]][0], punkte[p][1] - punkte[E[k]][1]); if (dd < bd && (Math.abs(punkte[p][0] - punkte[E[k]][0]) < 24 || Math.abs(punkte[p][1] - punkte[E[k]][1]) < 24)) { bd = dd; best = p; } } if (best != null) kanten.push([E[k], best]); }
  }
  // Hochbahn über einer Avenue, Bahnhöfe ersetzen zwei Trassenstücke
  if (bahn) for (let q = bahn.von; q < bahn.bis - 1; q += 20) { if (bahn.halte.includes(q)) { obj(bahn.halle === q ? 'haltestelle2' : 'haltestelle', bahn.x, q + 20, 0); q += 20; } else obj('hochbahn', bahn.x, q + 10, 0); }

  const mehr = ausbau?.({ haeuser, bloecke, objekte, punkte, kanten, obj, pt, kette, ecken, kz, bahn, W, D }); // Hafen und Straßenleben (eisenhafen.mjs)
  const parkBloecke = bloecke.filter(b => b.art === 'park');
  return { id, name, description, colors, size, lobby, pois, roads: [], stadt: true, ebene: EBENE, zellen, bloecke, wege, objekte, netz: { punkte, kanten }, bahn, ...mehr,
    /** Darf hier etwas wachsen? (Wiese im Park abseits der Wege) */
    frei: (x, zz, rand = 2) => parkBloecke.some(b => Math.abs(x - b.x) < b.w / 2 - 4 - rand && Math.abs(zz - b.z) < b.d / 2 - 4 - rand) && !wege.some(g => Math.abs(x - g.x) < g.w / 2 + rand && Math.abs(zz - g.z) < g.d / 2 + rand) && !objekte.some(o => o.typ in HAUSTYPEN && Math.abs(o.x - x) < 10 + rand && Math.abs(o.z - zz) < 9 + rand) };
}

// ---------- Viertel ----------
const NORD = { art: 'haus', links: ['eckL', 'eckHL'], rechts: ['eckR', 'eckHR'], mitte: ['reihe1', 'reihe1', 'reihe2', 'reihe2', 'reihe3', 'reihe3', 'miet1'] };
const MIET = { art: 'haus', links: ['eckL', 'eckL', 'eckHL'], rechts: ['eckR', 'eckR', 'eckHR'], mitte: ['miet1', 'miet2', 'miet3', 'miet1', 'miet3', 'laden1', 'reihe2'] };
const MITTE = { art: 'haus', links: ['eckHL', 'hoch3', 'buero1'], rechts: ['eckHR', 'hoch1', 'buero1'], mitte: ['buero2', 'hoch1', 'miet2', 'laden1', 'buero2', 'miet1', 'reihe3'] };
const FINANZ = { art: 'haus', links: ['hoch1', 'hoch3', 'buero1'], rechts: ['hoch3', 'hoch1', 'hoch2'], mitte: ['hoch2', 'hoch1', 'hoch3', 'buero2', 'reihe3', 'buero1'] };
const HAFEN = { art: 'haus', hof: true, links: ['lager1', 'lager2'], rechts: ['lager2', 'lager1'], mitte: ['lager1', 'lager1', 'miet3', 'laden1', 'reihe2'], autos: ['transporter', 'transporter', 'wrack', 'kombi'] };
const BAU = { art: 'haus', links: ['parkhaus', 'eckL'], rechts: ['rohbau', 'eckR'], mitte: ['rohbau', 'miet3', 'miet1', 'laden1', 'reihe2'] };
const TURM = { art: 'haus', links: ['hoch3'], rechts: ['hoch1'], mitte: ['reihe3', 'buero2', 'buero2', 'reihe3'], sued: ['hoch3', null, 'nadel', 'eckHR'] };
const neon = { art: 'platz', platz: (obj, x, z, r) => { obj('leuchtwand', x - 34, z - 6, 1); obj('leuchtwand2', x + 34, z + 6, 3); obj('leuchtwand3', x - 9, z - 20, 0); obj('leuchtwand4', x + 9, z - 20, 0); obj('plakat', x + 26, z + 22, 2); obj('plakat2', x - 24, z - 22, 0); for (const u of [-20, -14, 14, 20]) obj('sperre', x + u, z + 25, 0); obj('wrack', x + 17, z + 4, 1); obj('wrack', x - 18, z + 1, 0); obj('muell', x + 23, z - 23, 0); obj('stellung', x + 2, z + 1, 0); obj('kiosk', x - 14, z + 12, 0); obj('kiosk', x + 12, z - 9, 2); obj('taxi', x - 8, z + 6, 1); obj('taxi', x + 9, z + 10, 0); obj('bus', x + 6, z + 18, 1); obj('stellung', x - 4, z - 9, 2); obj('stellung', x + 22, z - 15, 1); obj('truemmer', x - 22, z + 18, 0); for (const u of [-8, 8]) obj('bank', x + u, z - 4, 0); } };
const markt = { art: 'platz', platz: (obj, x, z) => { for (const [a, b, r] of [[-26, -14, 0], [-12, -14, 0], [12, 14, 2], [26, 14, 2], [-24, 12, 1]]) obj('kiosk', x + a, z + b, r); obj('stellung', x + 14, z - 12, 0); obj('stellung', x - 12, z + 12, 2); obj('seecontainer', x + 27, z - 14, 1); obj('truemmer', x + 7, z - 8, 0); obj('plakat', x - 30, z - 20, 0); for (const u of [-18, 18]) obj('bank', x + u, z + 5, 0); } };
const parade = { art: 'platz', leer: true, autos: ['limo2'], platz: () => {} };

export default () => stadtPlan({
  id: 'stadt', name: 'Eisenhafen', description: 'Riesige Hafenstadt: Hochhäuser, Mietskasernen, Hochbahn. Fast jedes Haus ist begehbar, gekämpft wird Zimmer für Zimmer.',
  spalten: 10, zeilen: 18, size: 1500, samen: 2027, lobby: { x: 0, z: 595 },
  bahn: { x: 300, von: -560, bis: 560, halte: [-460, -120, 200, 440], halle: 200 }, ausbau,
  viertel(i, j, x, z) {
    const breit = z > 420 ? 500 - (z - 420) * 1.0 : z < -420 ? 500 - (-420 - z) * 0.9 : 500; if (Math.abs(x) + 50 > breit + 20) return null;
    if (i >= 3 && i <= 6 && j >= 3 && j <= 6) return { art: 'park', start: i === 3 && j === 3, breit: 4, tief: 4 };
    if (j === 17) return i === 4 || i === 5 ? parade : FINANZ;
    if (j === 9 && (i === 4 || i === 5)) return neon; if (i === 1 && j === 12) return { ...markt, halle: stelleMarkthalle }; if (i === 7 && j === 12) return { ...MIET, halle: (obj, x, z) => stelleBahnhofshalle(obj, x + 6, z) }; if (i === 8 && j === 4) return markt; if (i === 6 && j === 14) return markt;
    if (i === 4 && j === 13) return TURM; if (i === 0 && j >= 4 && j <= 14) return HAFEN; if (i === 9 && j >= 9 && j <= 13) return HAFEN;
    if ((i * 7 + j * 5) % 17 === 0) return BAU; if (j >= 12 && i >= 3 && i <= 6) return FINANZ; if (j >= 14) return i < 3 ? MITTE : FINANZ;
    if (j >= 7 && j <= 11 && i >= 2 && i <= 6) return MITTE; if (j <= 2) return NORD; return i >= 7 || i <= 2 ? (j < 7 ? NORD : MIET) : MIET;
  },
  pois: [['Paradeplatz', 0, 595], ['Neonplatz', 0, 35], ['Stadtpark', 0, -280], ['Eisenhafener Turm', -50, 315], ['Bankenviertel', 50, 385], ['Südspitze', -50, 525], ['Westkai', -450, 105], ['Alter Speicher', -450, -175], ['Nordkai', -450, -280],
    ['Ostwerft', 450, 175], ['Backsteinviertel', -150, -525], ['Kastanienallee', 50, -455], ['Nordtor', 50, -595], ['Fischmarkt', -350, 245], ['Trödelmarkt', 350, -315], ['Börsenmarkt', 150, 385], ['Bahnhof Nord', 300, -440], ['Bahnhof Ost', 300, -100], ['Bahnhof Mitte', 300, 220], ['Bahnhof Süd', 300, 460],
    ['Schneidergasse', -250, 35], ['Theaterviertel', -150, 105], ['Mietskasernen', 150, -35], ['Gerberviertel', 350, 105], ['Laternenviertel', -250, -385], ['Frachthafen', -530, 80], ['Fischereihafen', -535, -300], ['Leuchtturm', -612, 396], ['Hutmacherviertel', -250, 385]],
});
