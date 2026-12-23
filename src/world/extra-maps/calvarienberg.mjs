// Calvarienberg in Ahrweiler: Klosterberg über der Ahr. Erste kleine Karte mit echtem Gefälle (relief statt ebener Straße).
// Lage und Maße nach OpenStreetMap/Overture Maps und Höhendaten, begradigt auf ein rechtwinkliges Raster: Ahr im Westen, Kreuzweg und
// Klostertreppe im Norden, Weinberg im Süden, Fahrweg mit Klostermauer im Osten. Schulen gibt es hier nicht, die Innenräume sind erfunden.
// Gebäude: src/buildings/orte/calvarienberg.js, Kreuzweg und Außenanlagen: kreuzweg.js.
// Team 1 kommt aus dem Tal im Norden, Team 2 aus dem Weinberg im Süden. Sprengsatz: A in der Kirche, B in der Weinstube.
import { SUED, NORD, OST, WEST, objekte, reihe } from './ortsplan.mjs';

export const FUSS = 5.4, HOF = 9; // Boden der Krypta (Fuß des Gebäudes) und des Klosterhofs
const R = 66, E0 = FUSS + 0.12, E1 = E0 + 3.6, E2 = E1 + 4, E3 = E2 + 3.8; // Geschosse
const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, stufe = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const strecke = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// ---------- Gelände ----------
/** Unter dem Gebäude ausgeschachtet: [x0, z0, x1, z1] auf Höhe FUSS, der Rand steigt auf 0,8 m an und liegt immer unter Mauern und Böden. */
const GRUBEN = [[-47, 20.7, -32.5, 31.3], [-33, 21.2, -15.6, 30.8], [-22.9, 7, -19.1, 22], [-24.9, -6.4, -15.6, 8.4]];
function hang(x, z) {
  let h = HOF - 5.6 * stufe(-35, -57, z) - 0.8 * glatt(-68, -100, z) + 34 * glatt(-134, -176, z);                  // Norden: Hang ins Tal
  h += 3.4 * glatt(49, 66, z) + 30 * glatt(64, 172, z);                                     // Süden: Weinberg
  if (x > 45) h += 1.2 * glatt(45, 60, x) + 30 * glatt(56, 172, x) * (0.6 + 0.4 * glatt(-60, 40, z));      // Osten: Gegenhang
  const w = glatt(-37, -57.5, x) * 0.35 + stufe(-37, -57.5, x) * 0.65; h += (0.75 - h) * w; // Westen: Steilhang zur Ahr
  const fluss = -63.5 + Math.sin(z / 38) * 2.2, d = Math.abs(x - fluss); h += (-0.42 - h) * glatt(6.6, 4.2, d);
  if (x < fluss) h = Math.max(h, 0) * 0 + (d < 6.6 ? h : 0.75 + 1.4 * glatt(8, 40, d) + 32 * glatt(48, 108, d));
  h = Math.max(h, 26 * glatt(146, 176, Math.abs(z)) - 0.42); // an den Enden biegt das Tal ab, dahinter stehen wieder Hänge
  const rand = Math.max(Math.abs(x), Math.abs(z)); return h + (-9 - h) * glatt(178, 198, rand);
}
export function hoehe(x, z) {
  let h = hang(x, z); if (x < -48 || x > 40 || z > 40) return h;
  if (z < -34) return h - 0.75 * glatt(3.5, 2.7, Math.abs(x - 3)) * glatt(-57.4, -56.6, z) * glatt(-35, -35.8, z); // unter der Klostertreppe
  for (const [x0, z0, x1, z1] of GRUBEN) { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1); if (d < 0.8) h = Math.min(h, FUSS + (h - FUSS) * stufe(0, 0.8, d)); }
  return h;
}

// ---------- Wege ----------
export const KREUZWEG = [[36, -60], [10, -56], [33, -50], [10, -43.5], [30, -38], [12, -32.5]];
const WEGE = [[2.6, KREUZWEG], [3.4, [[3, -66], [3, -26]]], [3, [[-34, -61], [36, -61]]], [2.6, [[12, -32], [-34.6, -32], [-35, 17], [-40, 26], [-46, 26]]], [2, [[-46, 26], [-51, 8], [-52, -30], [-34, -61]]], [2, [[-46, 26], [-44, 44], [-20, 46]]],
  [5, [[38, -64], [37.5, 40], [30, 47]]], [3, [[-34, 47], [32, 47]]], [2.6, [[1, 47], [1, 66]]], [2.6, [[-17, 32], [-17, 47]]], [2.6, [[12, 20], [12, 47]]], [2.6, [[25.7, 20], [25.7, 47]]]];
const weg = (x, z, rand = 0) => WEGE.some(([b, l]) => l.some((p, i) => i && strecke(x, z, l[i - 1], p) < b / 2 + rand));
const HAUS = [[-33, -30, -13, -13], [-27, -20, -14, 21], [-33, 19, 5, 33], [-14, -26, 21, -13], [20, -33, 32, 21], [-27, 9, 21, 21]];
const haus = (x, z, r = 0) => HAUS.some(a => x > a[0] - r && x < a[2] + r && z > a[1] - r && z < a[3] + r), imHof = (x, z) => x > -14 && x < 17 && z > -13 && z < 9;
const kreuzgarten = (x, z) => imHof(x, z) && !(Math.abs(x - 1.5) < 1.6 || Math.abs(z + 2) < 1.6 || Math.hypot(x - 1.5, z + 2) < 5 || x < -12.2 || x > 15.2 || z < -11.2 || z > 7.2);
const wiese = (x, z) => (kreuzgarten(x, z) || !haus(x, z, 0.4) && !imHof(x, z) && !weg(x, z, 0.2) && !(x > -48 && x < -32 && z > 20 && z < 32) ? 1 : 0);

// ---------- Objekte ----------
const y = (x, z) => +hoehe(x, z).toFixed(3), stell = (l) => l.map(([t, x, z, r = 0, h]) => [t, x, z, r, h ?? y(x, z)]);
/** Stationen I bis VIII bergauf am Kreuzweg, immer auf der Hangseite. */
function stationen() {
  const l = [], L = KREUZWEG.slice(1).map((p, i) => Math.hypot(p[0] - KREUZWEG[i][0], p[1] - KREUZWEG[i][1])), ganz = L.reduce((a, b) => a + b);
  for (let n = 0; n < 8; n++) { let u = ganz * (n + 0.55) / 8.3, i = 0; while (u > L[i]) u -= L[i++]; const [a, b] = [KREUZWEG[i], KREUZWEG[i + 1]], t = u / L[i]; l.push(['station' + (n + 1), +(a[0] + (b[0] - a[0]) * t).toFixed(1), +(a[1] + (b[1] - a[1]) * t + 2.1).toFixed(1), 2]); }
  return [...l, ['station9', -20, -33.6, 2], ['station10', -36.6, -22, 1], ['station11', -36.6, 0, 1], ['kreuzigung', -29.2, 18.4, 2], ['station13', -43, 33.5, 0]];
}
const reben = [52.4, 55, 57.6, 60.2].flatMap((z, k) => reihe('reben', -34, z, 34, z, 4, [[14 + k % 2 * 4, 18 + k % 2 * 4], [32, 38], [50 - k % 2 * 4, 54 - k % 2 * 4]]));
const liste = stell([
  ...stationen(), ...reben, ['calvarienberg', 0, 0, 0, FUSS], ['stuetzmauer', -39.1, 20.15, 0, FUSS], ['stuetzmauer', -39.1, 31.85, 0, FUSS], ['klostertreppe', 3, -46, 0, 3.4], ['helena', 9.5, -33.2, 2], ['helena2', -3.5, -33.2, 2],
  // Klostermauer: Osten, Süden hinter dem Weinberg, Stücke im Tal
  ...reihe('klostermauer', 43.2, -66, 43.2, 66, 6), ...reihe('klostermauer', -40, 66.6, 43, 66.6, 6), ...reihe('bruchmauer', -34, 49.4, 28, 49.4, 6, [[11, 19], [32, 38], [49, 56]]), ...reihe('bruchmauer', -33, -57.6, -4, -57.6, 6, [[11, 18]]), ['bruchmauer', 20, -63.6, 0], ['bruchmauer', -12, -63.8, 0],
  // Vorplatz am Portal und Westhang
  ['bank', -6, -27.4, 0], ['bank', 11.5, -27.4, 0], ['altlaterne', -2.4, -28.4], ['altlaterne', 8.4, -28.4], ['fass', 16.6, -27.2, 0], ['karren', -20, -30.9, 1], ['eiche', -10, -30.4], ['eiche', 17, -30.2], ['stellung', -31, -33.6, 2],
  ...[[-43, -18], [-46, -4], [-42, 9], [-49, 14], [-45, -30], [-50, -44], [-41, -48], [-53, 38], [-48, 50], [-54, 58], [-53, -56]].map(([a, b], i) => [i % 3 ? 'eiche' : 'birke', a, b, i % 4]), ...[[-40, -10], [-44, 2], [-47, 18], [-40, 40], [-50, 30], [-54, -12], [-39, -26], [-55, 48], [-46, -38]].map(([a, b], i) => ['busch', a, b, i % 4]),
  ['bruchmauer', -48, -10, 1], ['bruchmauer', -47.6, 4, 1], ['truemmer', -52, 20, 0], ['bruchmauer', -51, 42, 1], ['kistenstapel', -50, -24, 0],
  // Nordhang zwischen Treppe und Westen
  ...[[-8, -40], [-18, -44], [-28, -40], [-24, -51], [-10, -51]].map(([a, b], i) => [i % 2 ? 'eiche' : 'birke', a, b, i % 4]), ['bruchmauer', -14, -46.5, 0], ['bruchmauer', -26, -46.5, 0], ...[[-20, -38], [-4.5, -46], [-33, -48], [21, -45.2], [23, -54.6], [6.6, -52]].map(([a, b], i) => ['busch', a, b, i % 4]),
  // Tal: Bäume und Deckung am Startplatz
  ['eiche', -36, -64], ['eiche', 26, -64.4], ['kistenstapel', 9, -63.5, 0], ['karren', -24, -62.8, 0], ['fass', -5, -59.4, 0],
  // Innenhof: Kreuzgarten mit Brunnen
  ['hofbrunnen', 1.5, -2], ...[[-7.5, -8], [10.5, -8], [-7.5, 4], [10.5, 4]].map(([a, b]) => ['obstbaum', a, b]), ...[[-3.4, -7], [6.4, -7], [-3.4, 3], [6.4, 3]].map(([a, b]) => ['beet', a, b, 0]), ...[[-9.4, -3.9], [12.4, -0.1]].map(([a, b], i) => ['steinbank', a, b, i ? 2 : 0]), ['statue2', -11, -2, 1], ['sandsack', 5.6, -10.6, 0], ['sandsack', -3, 6.6, 0], ['kisten', 14.4, 6.2, 0], ['kisten', -11.6, -10.4, 0],
  // Osten: Fahrweg
  ['transporter', 40, -20, 0], ['fassstapel', 33.6, 11, 1], ['karren', 40.6, 8, 0], ['stellung', 36, -2, 1], ['kistenstapel', 41.4, 24, 0], ['betonwand', 35.4, 27, 0], ['eiche', 40.4, 36], ['altlaterne', 33, -12], ['altlaterne', 33, 23], ['truemmer', 35, -26, 0], ['bruchmauer', 35.6, -38.5, 0],
  // Süden: Klostergarten
  ...[[-28, 38], [-10, 38], [5, 38], [19, 38]].flatMap(([a, b]) => [['beet', a, b, 0], ['beet', a, b + 2.4, 0]]), ...[[-24, 43], [-4, 43], [7, 43.4], [20, 43.4], [32, 40]].map(([a, b]) => ['obstbaum', a, b]), ['steinbank', -12, 44.6, 2], ['steinbank', 16.6, 44.6, 2], ...reihe('hecke', -14, 35.4, 9, 35.4, 4, [[9, 12]]), ['altlaterne', -19.2, 34], ['altlaterne', 14, 34], ['kistenstapel', 4.8, 24, 0], ['sandsack', 9, 30, 0], ['fassstapel', 18.6, 24, 0], ['eiche', 7.5, 26.5], ['stellung', -30, 44.5, 0], ['stellung', 29.4, 34, 0],
  ['winzerhaus', -36.8, 57, 1], ['karren', 22, 63.4, 0], ['fassstapel', -14, 63.6, 0], ['kistenstapel', 9, 63.4, 0], ['bruchmauer', 32, 63.8, 0], ['bruchmauer', -26, 63.8, 0],
  // Außerhalb: Steg über die Ahr, Häuser im Tal
  ['ahrsteg', -63.5, -24, 0, 0.75],
  ...[...[-83, -99, -115, -131].flatMap((z, k) => Array.from({ length: 9 }, (_, i) => [-48 + i * 15.5 + k % 2 * 6, z + [0, 2, -1.5, 1][(i + k) % 4], (i * 2 + k) % 3, (i + k) % 3 ? 2 : 1]).filter(([x]) => Math.abs(x + 22) > 6)), ...[[-90, -40, 1, 1], [-88, -14, 2, 1], [-94, 14, 0, 1], [-92, -70, 1, 2], [-104, -28, 0, 1], [-106, 0, 2, 1], [-86, -92, 0, 1], [-102, -84, 2, 0], [-90, 38, 1, 1]]].map(([a, b, n, r]) => ['talhaus' + (n + 1), a, b, r]), ['stadttor', -22, -96, 0],
  // Weinhänge im Süden und Osten hinter der Mauer
  ...Array.from({ length: 13 }, (_, k) => reihe('reben', -44, 71 + k * 3.4, 52, 71 + k * 3.4, 4, [[46 + k % 3, 49 + k % 3]])).flat(), ...Array.from({ length: 11 }, (_, k) => reihe('reben', 62 + k * 4, -24, 62 + k * 4, 64, 4, [[42, 46]])).flat(),
]);

const st = (x, z, blick) => [x, y(x, z), z, blick], trupp = (x, z, blick, n = 5, m = 2, a = 1.9) => Array.from({ length: n * m }, (_, i) => st(+(x + (i % n - (n - 1) / 2) * a).toFixed(2), +(z + (Math.floor(i / n) - (m - 1) / 2) * a).toFixed(2), blick));
export default () => ({
  id: 'calvarienberg', size: 400, lobby: { x: 12, z: 44 },
  pois: [['Klosterkirche', -14, 26], ['Kreuzgang', 1.5, -2], ['Refektorium', -23, -23], ['Bibliotheksturm', 26, -26], ['Kreuzweg', 21, -48], ['Weinberg', 0, 57], ['Ahrufer', -54, 0]], roads: [],
  colors: ['#3a4f48', '#7d7763', '#56663a', '#59633f', '#6d6a58'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 132, d: 132 }],
  boden: { trocken: true }, bloecke: [], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] },
  frei: (x, z, r) => (Math.abs(x) > R + 6 || Math.abs(z) > R + 8) && hoehe(x, z) > 1 && !(z < -74 && z > -140 && x > -64 && x < 90) && !(x < -78 && x > -114 && z < 46 && z > -100) && !(z > 60 && z < 116 && x > -50 && x < 58) && !(x > 56 && x < 108 && z > -28 && z < 70) && !weg(x, z, r + 2),
  relief: { hoehe, wiese, ufer: 1.8, farbe: (x, z, h, grundriss) => (h < 0 ? null : grundriss ? [172, 158, 138] : weg(x, z) || imHof(x, z) && !kreuzgarten(x, z) ? [158, 148, 124] : z > 50 && z < 63 && Math.abs(x) < 35 ? [112, 122, 58] : [92, 108, 62]) },
  arena: {
    grenze: R, hoch: E3 + 0.4,
    spawns: {
      1: [...trupp(-15.5, -53.8, NORD), ...trupp(19, -48.6, NORD, 5, 1, 1.7), ...trupp(20, -59.4, NORD, 5, 1)], 2: [...trupp(-6, 63.4, SUED), ...trupp(16, 63, SUED, 5, 2)],
      frei: [st(-30, -61, NORD), st(38, -58, NORD), st(38, -30, NORD), st(-34, -31, OST), st(-51, -20, OST), st(-52, 10, OST), st(-43, 26, OST), st(-47, 46, OST), st(-24, 46, SUED), st(26, 45, SUED), st(38, 30, WEST), st(38, 4, WEST), st(0, 54, SUED), st(-30, 60, SUED), st(30, 58, SUED), st(-12, -8, OST), st(14, 2, WEST),
        [-29, E1, -26, OST], [-22, E1, -12, SUED], [-22, E1, 15, OST], [10, E1, 18.4, NORD], [27, E1, 12, WEST], [26, E1, -13, SUED], [24, E1, -28, NORD], [-10, E1, -20, OST], [-24, E1, 24.5, OST], [-2, E1, 15, SUED],
        [-20, E0, 5, SUED], [-22, E0, 23, OST], [-29, E2, 26, WEST], [-24, E2, -22, OST], [26, E2, -5, WEST], [11, E2, -20, SUED], [-15.7, E2, 0, SUED], [26, E3, -30, NORD]],
    },
    flaggen: { 1: st(-6, -42.5, NORD).slice(0, 3), 2: st(-4, 46.6, SUED).slice(0, 3) },
    huegel: [[...st(1.5, 1.8, 0).slice(0, 3), 6], [-23, E1, -22, 6], [-14, E1, 26, 6], [26, E1, -22, 5], [25.7, E1, 14.5, 5]],
    punkte: [[-23, E1, -22, 5.5], [...st(1.5, 2, 0).slice(0, 3), 6], [-14, E1, 26, 5.5]],
    bombe: { plaetze: [{ name: 'A', p: [-13, E1, 26, 5] }, { name: 'B', p: [25.7, E1, 14, 4.8] }], angreifer: trupp(3, -61.5, NORD), verteidiger: trupp(4, 45, SUED, 5, 2, 1.7) },
  },
});
