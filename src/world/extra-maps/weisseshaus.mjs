// Weißes Haus, Washington: Residenz und Westflügel (src/buildings/orte/weisseshaus.js) auf dem umzäunten Gelände mit Nord- und Südrasen.
// Team 1 kommt vom Südrasen, Team 2 von der Nordzufahrt. Sprengsatz: A im Oval Office, B im Blauen Zimmer.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';

const E0 = G + 0.12, E1 = G + 4.12, E2 = G + 8.52, R = 58;
const liste = [
  ['weisseshaus', 0, 0, 0], ...ring('zaun', -R - 1.5, -R - 1.5, R + 1.5, R + 1.5, 6),
  // Südrasen: Brunnen, Hecken, Rosengarten zwischen Westflügel und Residenz
  ['brunnen', 12, 40, 0], ...reihe('heckehoch', -30, 47, 6, 47, 4, [[25, 31]]), ...reihe('heckehoch', -24, 44, -12, 44, 4), ...reihe('heckehoch', 22, 47, 50, 47, 4, [[11, 17]]), ...reihe('hecke', -8, 28, 4, 28, 4), ...reihe('hecke', 20, 28, 32, 28, 4), ...reihe('hecke', -44, 24, -30, 24, 4),
  ...reihe('hecke', -22, 14.5, -11, 14.5, 4), ['beet', -20, 5, 0], ['beet', -20, 10, 0], ['beet', -14, 5, 0], ['beet', -14, 10, 0], ['bank', -17, 7.5, 0], ['statue', -17, 12, 0],
  ['stellung', 14, 24, 0], ['stellung', -4, 36, 0], ['stellung', 30, 36, 0], ['stellung', -34, 34, 0], ['betonwand', -18, 24, 0], ['betonwand', 40, 20, 1], ['betonwand', 42, 4, 1], ['limo', -54, 30, 0], ['transporter', 48, 30, 0],
  ['eiche2', -48, 44, 0], ['eiche', -20, 37, 1], ['eiche2', 46, 42, 2], ['eiche', 38, 27, 3], ['eiche', -28, 53, 2], ['eiche', 53, 12, 1], ['eiche2', 54, 54, 0], ['birke', -55, 16, 0], ['birke', 24, 54, 1],
  // Nordseite: Zufahrt, Wachhäuser, Wagenkolonne
  ['brunnen', 12, -40, 0], ['limo', 4, -31, 1], ['limo', 21, -31.4, 1], ['transporter', 28, -30, 1], ['wachhaus', -6, -53, 2], ['wachhaus', 30, -53, 2], ['fahnenmast', -4, -20, 0], ['fahnenmast', 28, -20, 0],
  ...reihe('heckehoch', -20, -47, 2, -47, 4, [[8.5, 14]]), ...reihe('heckehoch', 22, -47, 46, -47, 4, [[9, 15]]), ...reihe('hecke', -6, -24, 6, -24, 4, [[8, 20]]), ...reihe('hecke', 18, -24, 30, -24, 4), ...reihe('hecke', -46, -16, -40, -16, 4), ...reihe('hecke', -33, -16, -27, -16, 4),
  ['stellung', -14, -36, 2], ['stellung', 38, -36, 2], ['stellung', -36.5, -22, 2], ['betonwand', -20, -18, 0], ['betonwand', 42, -14, 1], ['poller', 9.5, -28, 0], ['poller', 14.5, -28, 0], ['taxi', -52, -30, 0], ['stellung', -54, -6, 1],
  ['eiche2', -46, -42, 1], ['eiche', -28, -32, 0], ['eiche2', 48, -42, 3], ['eiche', 40, -26, 2], ['eiche', 53, -10, 1], ['eiche', -30, -54, 3], ['birke', 10, -55, 0],
  ...[[-2, 22], [26, 22], [-2, -30], [28, -40], [44, -4], [-56, 4], [-24, 20], [-24, -14]].map(([x, z]) => ['laterne', x, z, 0]), ...[[-9.2, 13.4], [35.2, 13.4], [-9.2, -13.4], [35.2, -13.4], [36, 6], [36, -6], [-51.5, 15], [-51.5, -11], [-23, -10.4]].map(([x, z]) => ['busch', x, z, 0]),
];
// Umgebung: Straßen, Bäume und Häuser hinter dem Zaun (nur Kulisse)
for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const u = -73 + i * 7; liste.push(['eiche', u + (i * 37 % 5) * 0.4, s * (76 + (i * 53 % 7)), i]); liste.push(['eiche', s * (76 + (i * 29 % 7)), u, i + 1]); }
for (const [t, x] of [['buero1', -60], ['buero2', -34], ['miet1', -12], ['buero1', 14], ['buero2', 40], ['buero1', 66]]) liste.push([t, x, -100, 0]);

export default () => ({
  id: 'weisseshaus', size: 400, lobby: { x: -4, z: 52 }, pois: [['Weißes Haus', 12, 0], ['Oval Office', -29, 9], ['Nordrasen', 12, -40], ['Südrasen', 12, 40]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'], beuteDichte: 0,
  zellen: [{ x: 0, z: 0, w: 236, d: 236 }],
  bloecke: [{ x: 0, z: 0, w: 124, d: 124, art: 'park' }, { x: 0, z: -98, w: 200, d: 34, art: 'haus' }, { x: 0, z: 90, w: 200, d: 40, art: 'park' }, { x: 90, z: 0, w: 40, d: 124, art: 'park' }, { x: -90, z: 0, w: 40, d: 124, art: 'park' }],
  wege: [{ x: 12, z: 0, w: 45, d: 25 }, { x: -37, z: 2, w: 27, d: 25 }, { x: -17, z: -4, w: 15, d: 11 }, { x: 12, z: -30, w: 60, d: 7 }, { x: 12, z: -20, w: 16, d: 14 }, { x: -8, z: -44, w: 5, d: 26 }, { x: 32, z: -44, w: 5, d: 26 }, { x: 12, z: 18, w: 26, d: 9 }, { x: -36.5, z: -22, w: 5, d: 24 }, { x: 12, z: -40, w: 14, d: 14 }, { x: 12, z: 40, w: 14, d: 14 }, { x: -17, z: 7.5, w: 3, d: 12 }],
  objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 10,
    spawns: {
      1: [...gruppe(-6, G, 53, SUED), ...gruppe(28, G, 52, SUED, 4, 1)], 2: [...gruppe(12, G, -52, NORD, 5, 1), ...gruppe(-18, G, -52, NORD, 4, 1), ...gruppe(40, G, -52, NORD, 4, 1)],
      frei: [[-50, G, -52, NORD], [52, G, -30, WEST], [-52, G, 50, SUED], [52, G, 34, WEST], [-53, G, 8, OST], [44, G, -8, WEST], [-17, G, 9, SUED], [-17, G, -16, NORD], [-46, E0, 11, SUED], [-46, E0, -4, NORD], [-28, E0, -8.7, NORD], [-14, E0, -5, NORD], [-6, E0, 4, SUED], [30, E0, 9, SUED], [30, E0, -5, NORD], [-6, E0, -5, NORD], [12, E1, -5, NORD], [30, E1, -9, NORD], [-6, E1, 10, SUED], [-7, E1, -5, NORD], [20, E1, 3, SUED], [-6, E2, 10, SUED], [31, E2, 3, SUED], [30, E2, -5, NORD], [-6, E2, -5, NORD], [12, E2, 9, SUED], [12, G, 21, SUED], [36, G, -20, NORD]],
    },
    flaggen: { 1: [12, G, 31], 2: [12, G, -34] },
    huegel: [[12, E1, 6.5, 5], [-29, E0, 8, 5], [28, E1, 0, 6], [12, E1, -7, 6], [-38, E0, 7, 5.5]],
    punkte: [[-29, E0, 8, 5], [12, E1, 6.5, 5], [28, E1, 0, 6]],
    bombe: { plaetze: [{ name: 'A', p: [-29, E0, 9, 4.5] }, { name: 'B', p: [28.5, E1, -5, 4.5] }], angreifer: gruppe(3, G, 54.6, SUED), verteidiger: gruppe(10.5, E0, -7.4, NORD, 4, 3, 1.7) },
  },
});
