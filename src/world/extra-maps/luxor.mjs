// Luxor, Ägypten (src/buildings/orte/luxor.js): Sphingenallee, Pylone und Obelisken im Süden, Stufenpyramide und Grabung ringsum.
// Team 1 kommt über die Allee im Süden, Team 2 aus der Grabung im Norden. Sprengsatz: A in der Schatzkammer, B in der Grabkammer.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 4.4, DACH = E0 + 8.4, R = 58;
const liste = [
  ['luxor', 0, 0, 0], ...ring('mauer', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 6),
  // Vorhof mit Pylonen, Obelisken und Sphingenallee
  ['pylon', -13, 24, 0], ['pylon', 13, 24, 0], ['obelisk', -5, 29, 0], ['obelisk', 5, 29, 0], ...[35, 41, 47].flatMap(z => [['sphinx', -7, z, 1], ['sphinx', 7, z, 3]]),
  ['palme', -24, 34, 0], ['palme', -28, 46, 1], ['palme', 24, 36, 0], ['palme', 30, 48, 1], ['saeulenrest', -22, 22, 0], ['saeulenrest', 23, 22, 0], ['saeulenrest', -38, 44, 1], ['saeulenrest', 40, 40, 0],
  ['grabzelt', -44, 30, 0], ['grabzelt', 40, 26, 0], ['stellung', -16, 42, 0], ['stellung', 18, 44, 0], ['sandsack', 0, 18, 0], ['kistenstapel', -34, 30, 0],
  // Pyramide im Westen, Grabung im Osten
  ['pyramide', -43, -12, 0], ['palme', -50, 14, 0], ['palme', -34, 8, 1], ['saeulenrest', -34, -26, 0], ['kisten', -33, -2, 0],
  ['saeulenrest', 34, -10, 0], ['saeulenrest', 42, 4, 1], ['grabzelt', 44, -18, 0], ['truemmer', 36, 12, 0], ['sandsack', 33, 2, 1], ['kistenstapel', 46, 12, 0], ['palme', 50, -2, 0], ['palme', 38, -28, 1], ['seecontainer', 50, -34, 0],
  // Norden
  ['saeulenrest', -12, -24, 1], ['saeulenrest', 12, -24, 0], ['sandsack', 0, -20, 0], ['grabzelt', -20, -40, 2], ['grabzelt', 20, -40, 2], ['stellung', -6, -34, 2], ['stellung', 8, -34, 2], ['saeulenrest', -28, -34, 0], ['saeulenrest', 28, -34, 0], ['kistenstapel', 0, -44, 0], ['truemmer', -38, -44, 0], ['transporter', 36, -46, 1],
  ['palme', -12, -48, 0], ['palme', 12, -49, 1], ['palme', -50, -40, 0],
];
export default () => ({
  id: 'luxor', size: 400, lobby: { x: 0, z: 52 }, pois: [['Säulenhalle', 0, 0], ['Sphingenallee', 0, 41], ['Pyramide', -43, -12], ['Grabung', 40, -14]], roads: [],
  colors: ['#2e6a70', '#c9b07a', '#b39a63', '#a88d5c', '#c4ad7c'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 124, d: 124 }],
  boden: { trocken: true, art: 'sand', asphalt: 0xc2a46c, gehweg: 0xcdb079 },
  bloecke: [{ x: 0, z: 0, w: 58, d: 32, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 9.5,
    spawns: {
      1: [...gruppe(-18, E, 53, SUED, 5, 1), ...gruppe(18, E, 53, SUED, 5, 1)], 2: [...gruppe(-12, E, -54, NORD, 5, 1), ...gruppe(12, E, -54, NORD, 5, 1)],
      frei: [[-54, E, 54, SUED], [54, E, 54, SUED], [-54, E, -54, NORD], [54, E, -54, NORD], [-54, E, 4, OST], [54, E, 20, WEST], [-48, E, 40, OST], [48, E, -46, WEST], [-30, E, -46, OST], [32, E, 34, WEST], [0, E, -30, NORD], [0, E, 41, SUED], [-30, E, 18, OST], [31, E, -18, WEST],
        [-20, E0, -6, OST], [-20, E0, 7, OST], [20, E0, -10.5, WEST], [18, E0, 6, WEST], [-2, E0, 10, NORD], [2, E0, -10, SUED], [-10.5, E0, 7, OST], [10.5, E0, -7, WEST], [0, E0, 0, NORD], [6, E0, 11, NORD],
        [-20, E1, -8, OST], [20, E1, 8, WEST], [-6, E1, -11, SUED], [6, E1, 11, NORD], [-12, E1, 4, OST], [12, E1, -4, WEST],
        [-18, DACH, 0, OST], [18, DACH, 0, WEST], [0, DACH, -8, NORD], [0, DACH, 8, SUED]],
    },
    flaggen: { 1: [-30, E, 36], 2: [30, E, -36] },
    huegel: [[0, E0, 0, 6], [-20, E0, -6, 5], [20, E0, 6, 5], [0, E, -30, 7], [0, E, 37, 6]],
    punkte: [[-20, E0, -6, 5], [0, E0, 0, 5.5], [20, E0, 6, 5]],
    bombe: { plaetze: [{ name: 'A', p: [-20, E0, -6.5, 4.5] }, { name: 'B', p: [20, E0, 4.5, 4.5] }], angreifer: gruppe(0, E, 50, SUED), verteidiger: gruppe(0, E, -28, NORD, 5, 2, 1.7) },
  },
});
