// Louvre, Paris (src/buildings/orte/louvre.js): Ehrenhof mit Glaspyramide, davor der Platz mit dem Triumphbogen, dahinter die Rue de Rivoli.
// Team 1 beginnt am Triumphbogen im Süden, Team 2 in der Straße im Norden. Sprengsatz: A im Saal der Staaten, B im Skulpturenhof.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = G + 4.72, E2 = G + 9.72, R = 60;
const liste = [
  ['louvre', 0, 0, 0], ...ring('zaun', -R - 1.4, -R - 1.4, R + 1.4, R + 1.4, 6),
  // Hof: Deckung rund um die Pyramide
  ...[[-14, 12, 0], [14, 12, 0], [-15, -4, 1], [15, -4, 1]].map(([x, z, r]) => ['hecke', x, z, r, E1]), ...[[-10, 19, 0], [10, 19, 0]].map(([x, z, r]) => ['stellung', x, z, r, E1]), ['bank', -17, 6, 1, E1], ['bank', 17, 6, 1, E1], ['kisten', -18, 17, 0, E1], ['kistenstapel', 18.4, 14, 0, E1], ['statue', -19, -9.6, 0, E1], ['statue2', 19, -9.6, 0, E1],
  // Platz im Süden
  ['bogen', 0, 45, 0], ['stellung', -13, 41, 0], ['stellung', 13, 41, 0], ['brunnen', -28, 42, 0], ['brunnen', 28, 42, 0], ...reihe('hecke', -52, 34, -38, 34, 4), ...reihe('hecke', 38, 34, 52, 34, 4), ...reihe('heckehoch', -22, 51, -8, 51, 4), ...reihe('heckehoch', 8, 51, 22, 51, 4), ['transporter', -40, 50, 1], ['bus', 42, 49, 1], ['taxi', 20, 34, 1], ['sandsack', -20, 34, 0], ['kiosk', -46, 42, 0], ['betonwand', 3.4, 36.6, 0], ['betonwand', -8, 37.4, 0],
  // Seiten
  ['transporter', -44, 4, 0], ['stellung', -40, -12, 3], ['betonwand', -41, 20, 1], ['seecontainer', -50, -16, 0], ['taxi', -47, 18, 0], ['transporter', 44, -6, 0], ['stellung', 40, 8, 1], ['betonwand', 41, 20, 1], ['seecontainer', 51, 14, 0], ['kistenstapel', 38, -14, 0], ['wrack', 47, -20, 0],
  // Rue de Rivoli
  ['transporter', 24, -33, 1], ['bus', -14, -38, 1], ['taxi', 6, -36, 1], ['taxi', -34, -36, 1], ['stellung', -4, -45, 2], ['stellung', 18, -46, 2], ['stellung', -26, -46, 2], ['betonwand', 0, -33, 0], ['betonwand', -8, -31.6, 0], ['betonwand', 36, -36, 1], ['kiosk', 40, -48, 2], ['muell', -44, -42, 0], ['sandsack', 12, -31.4, 0], ...reihe('heckehoch', -40, -51, -16, -51, 4, [[8, 15]]), ...reihe('heckehoch', 16, -51, 40, -51, 4, [[8, 15]]),
  ...[[-52, 46], [-52, 26], [52, 26], [-52, 8], [52, -4], [-52, -30], [52, -34], [-36, 56], [36, 56], [-50, -54], [50, -54], [0, -56]].map(([x, z], i) => ['eiche', x, z, i]), ...[[-36, 30], [36, 30], [-14, 33], [14, 33], [-37, 0], [37, 0], [-37, -26], [37, -26], [-10, -30], [16, -40]].map(([x, z]) => ['laterne', x, z, 0]), ['fahnenmast', -21, 30, 0],
];
const KULISSE = [['buero2', 18], ['eckHL', 15], ['reihe3', 9], ['buero2', 18], ['eckHR', 15], ['reihe3', 9], ['reihe3', 9]];
// Häuserring als Windrad: Jede Reihe beginnt neben dem Ende der vorigen, so überschneidet sich an den Ecken nichts.
for (let s = 0; s < 4; s++) for (let u = -70, k = s * 3; u < 80; k++) { const [typ, b] = KULISSE[k % KULISSE.length], m = u + b / 2; u += b; liste.push(s === 0 ? [typ, m, -80, 0] : s === 1 ? [typ, 80, m, 3] : s === 2 ? [typ, -m, 80, 2] : [typ, -80, -m, 1]); }

export default () => ({
  id: 'louvre', size: 400, lobby: { x: -4, z: 56 }, pois: [['Ehrenhof', 0, 14], ['Saal der Staaten', -28, -2], ['Skulpturenhof', 23, -1], ['Triumphbogen', 0, 45], ['Rue de Rivoli', 0, -38]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#a39b88'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 220, d: 220 }],
  bloecke: [{ x: 0, z: 1, w: 76, d: 60, art: 'haus' }, { x: 0, z: 46, w: 116, d: 26, art: 'haus' }, { x: 0, z: -53, w: 116, d: 14, art: 'haus' }, { x: 0, z: -81, w: 200, d: 26, art: 'haus' }, { x: 0, z: 81, w: 200, d: 26, art: 'haus' }, { x: -81, z: 0, w: 26, d: 130, art: 'haus' }, { x: 81, z: 0, w: 26, d: 130, art: 'haus' }],
  wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 10.4,
    spawns: {
      1: [...gruppe(-14, G, 56, SUED, 5, 1), ...gruppe(14, G, 56, SUED, 5, 1)], 2: [...gruppe(-10, G, -57, NORD, 5, 1), ...gruppe(12, G, -57, NORD, 5, 1)],
      frei: [[-56, G, 56, SUED], [56, G, 46, WEST], [-56, E, -44, OST], [56, E, -46, WEST], [-56, E, 0, OST], [56, E, 6, WEST], [-40, G, 28, SUED], [30, E, -40, NORD], [-32, E0, -24, NORD], [-14, E0, 6, SUED], [-10, E0, -24, NORD], [31, E0, -24, NORD], [14, E0, 24, SUED], [-14, E0, 24, SUED], [32, E0, 6, WEST], [0, E0, 20, SUED], [-20, E1, 24, SUED], [20, E1, 24, SUED], [0, E1, -9.8, NORD], [-32, E1, -24, NORD], [32, E1, -14, WEST], [-32, E1, 24, SUED], [32, E1, 24, SUED], [-24, E1, -10.6, OST], [24, E1, -10, WEST], [-32, E2, -24, NORD], [32, E2, -14, WEST], [-32, E2, 24, SUED], [32, E2, 18, SUED], [0, E2, -14, NORD], [-32, E2, 0, OST], [32, E2, 0, WEST]],
    },
    flaggen: { 1: [0, G, 38.5], 2: [4, G, -51] },
    huegel: [[0, E1, 14, 6], [-28, E1, -2, 5.5], [22.4, E0, 2, 6], [0, E1, -19, 6], [0, E0, 7.6, 5]],
    punkte: [[-28, E1, -2, 5.5], [0, E1, 14, 6], [22.4, E0, 2, 6]],
    bombe: { plaetze: [{ name: 'A', p: [-28, E1, -1, 5] }, { name: 'B', p: [22, E0, 1.6, 5] }], angreifer: gruppe(0, G, 56, SUED), verteidiger: gruppe(0, E1, -15.6, NORD, 5, 2, 1.7) },
  },
});
