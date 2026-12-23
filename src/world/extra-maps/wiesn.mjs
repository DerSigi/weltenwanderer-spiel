// Oktoberfest, München: Festzelt (src/buildings/orte/wiesn.js) in der Mitte, Buden, Karussell, Riesenrad und Maibaum ringsum.
// Team 1 kommt vom Haupteingang im Süden, Team 2 vom Norden. Sprengsatz: A an der Schänke, B in der Sanitätswache.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 3.4, DACH = E0 + 6.8, R = 56;
const liste = [
  ['wiesn', 0, 0, 0], ...ring('zaun', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 6),
  // Südwiese: Budengasse, Maibaum, Biertische
  ['maibaum', 0, 33, 0], ['bude', -30, 26, 0], ['bude2', -20, 26, 0], ['bude', 20, 26, 0], ['bude2', 30, 26, 0], ['bude2', -26, 40, 2], ['bude', -14, 40, 2], ['bude2', 14, 40, 2], ['bude', 26, 40, 2],
  ['kantinentisch', -6, 24, 0], ['kantinentisch', 6, 24, 0], ['stellung', -8, 44, 0], ['stellung', 8, 44, 0], ['kistenstapel', -40, 33, 0], ['kistenstapel', 40, 33, 0], ['transporter', -44, 44, 1], ['seecontainer', 46, 44, 0],
  // Westen: Karussell, Osten: Riesenrad
  ['karussell', -42, -4, 0], ['bude', -40, 14, 1], ['bude2', -40, -22, 1], ['stellung', -48, 18, 1], ['muell', -34, -14, 1], ['kisten', -34, 12, 0], ['betonwand', -34, 3, 1],
  ['riesenrad', 45, -6, 1], ['bude2', 38, 17, 3], ['bude', 38, -28, 3], ['stellung', 49, 24, 3], ['sandsack', 35, -10, 1], ['kisten', 34, 8, 0], ['muell', 49, -34, 0],
  // Norden: Wirtschaftshof hinter dem Zelt
  ['transporter', -20, -22, 1], ['transporter', 14, -24, 1], ['seecontainer', -32, -36, 1], ['seecontainer', -25.6, -36, 1], ['seecontainer', 28, -38, 0], ['kistenstapel', -8, -30, 0], ['kisten', -6.4, -30, 0], ['kistenstapel', 6, -40, 0],
  ['bude', -14, -44, 0], ['bude2', 16, -44, 0], ['stellung', 0, -26, 2], ['stellung', -40, -46, 2], ['stellung', 40, -46, 2], ['betonwand', 24, -18, 0], ['betonwand', -28, -18, 0], ['truemmer', 44, -48, 0],
  ...[[-24, 17], [-8, 17], [8, 17], [24, 17], [-18, -15], [18, -15], [-32, 46], [32, 46], [-30, -28], [30, -28]].map(([x, z]) => ['laterne', x, z, 0]),
  ...[[-52, 30], [52, 36], [-52, -30], [-52, -48], [52, 14]].map(([x, z]) => ['eiche', x, z, 0]), ...[[-30, 13.5], [30, 13.5], [-31, -13.5], [31, -13.5]].map(([x, z]) => ['busch', x, z, 0]),
];
export default () => ({
  id: 'wiesn', size: 400, lobby: { x: 0, z: 50 }, pois: [['Festzelt', 0, 0], ['Budengasse', 0, 33], ['Karussell', -42, -4], ['Riesenrad', 45, -6]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f6134', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 120, d: 120 }],
  boden: { asphalt: 0x6f6455, gehweg: 0x8a7a63 },
  bloecke: [{ x: 0, z: 0, w: 62, d: 28, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 8.5,
    spawns: {
      1: [...gruppe(-12, E, 52, SUED, 5, 1), ...gruppe(12, E, 52, SUED, 5, 1)], 2: [...gruppe(-12, E, -52, NORD, 5, 1), ...gruppe(12, E, -52, NORD, 5, 1)],
      frei: [[-52, E, 52, SUED], [52, E, 52, SUED], [-52, E, -52, NORD], [52, E, -52, NORD], [-52, E, 8, OST], [52, E, -22, WEST], [-48, E, -38, OST], [34, E, 36, WEST], [-34, E, 34, OST], [0, E, 46, SUED], [0, E, -36, NORD], [-18, E, -32, NORD], [22, E, -30, NORD], [40, E, 6, WEST], [-33, E, -28, OST],
        [-23, E0, -5, OST], [-26, E0, 7, OST], [23, E0, -6, WEST], [23, E0, 4, WEST], [-6, E0, -4.5, SUED], [6, E0, 4.5, NORD], [-10, E0, 9, NORD], [10, E0, -9, SUED], [-15, E1, -9, OST], [15, E1, 9, WEST], [0, E1, -10, SUED], [0, E1, 10, NORD], [-23, E1, 0, OST], [23, E1, 0, WEST]],
    },
    flaggen: { 1: [-34, E, 28], 2: [34, E, -28] },
    huegel: [[0, E0 + 0.4, 0, 4], [-23, E0, 5, 5], [23, E0, -5, 5], [0, E, 33, 7], [0, E, -34, 7]],
    punkte: [[-23, E0, 5, 5], [0, E0, 8.8, 5], [23, E0, -5, 5]],
    bombe: { plaetze: [{ name: 'A', p: [-23.5, E0, 5.5, 4.5] }, { name: 'B', p: [23, E0, 5.5, 4.5] }], angreifer: gruppe(0, E, 50, SUED), verteidiger: gruppe(0, E, -20, NORD, 5, 2, 1.7) },
  },
});
