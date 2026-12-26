// Himeji, Japan (src/buildings/orte/himeji.js): Burghof mit Torii, Kirschbäumen, Koiteich und Lehmmauern.
// Team 1 kommt durch das Tor im Süden, Team 2 durch den Garten im Norden. Sprengsatz: A im Vorratshaus, B im Dojo.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 3.6, E2 = E0 + 7.2, R = 54;
const liste = [
  ['himeji', 0, 0, 0], ...ring('burgmauer', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 6),
  // Innerer Mauerring mit Durchgängen
  ...reihe('burgmauer', -42, 26, 42, 26, 6, [[12, 22], [37, 47], [62, 72]]), ...reihe('burgmauer', -42, -26, 42, -26, 6, [[18, 30], [54, 66]]),
  // Süden: Torii-Weg und Kirschgarten
  ['torii', 0, 18, 0], ['torii', 0, 34, 0], ['torii', 0, 42, 0], ...[[-6, 22], [6, 22], [-6, 30], [6, 30], [-6, 38], [6, 38]].map(([x, z]) => ['steinlaterne', x, z, 0]),
  ...[[-22, 36], [22, 36], [-36, 44], [36, 44], [-18, 18], [18, 18], [-46, 30], [46, 30]].map(([x, z]) => ['sakura', x, z, 0]), ['stellung', -14, 44, 0], ['stellung', 14, 44, 0], ['kistenstapel', -30, 32, 0], ['betonwand', 30, 32, 0], ['sandsack', -28, 18, 0], ['sandsack', 28, 18, 0],
  // Westen: Koiteich, Osten: Übungshof
  ['koibruecke', -42, 0, 1], ['sakura', -48, -14, 0], ['sakura', -36, 14, 0], ['sakura', -48, 16, 0], ['steinlaterne', -34, -8, 0], ['steinlaterne', -34, 8, 0], ['stellung', -34, -18, 3],
  ['kistenstapel', 36, -6, 0], ['kisten', 37.6, -6, 0], ['stellung', 40, 8, 1], ['sandsack', 34, 4, 1], ['betonwand', 44, -4, 1], ['seecontainer', 46, 14, 0], ['sakura', 36, -18, 0], ['sakura', 48, -16, 0], ['truemmer', 40, 18, 0],
  // Norden: Garten
  ...[[-14, -34], [14, -34], [-30, -44], [30, -44], [-44, -36], [44, -36], [0, -46]].map(([x, z]) => ['sakura', x, z, 0]), ['torii', 0, -34, 0], ['steinlaterne', -5, -20, 0], ['steinlaterne', 5, -20, 0], ['stellung', -20, -20, 2], ['stellung', 20, -20, 2], ['kistenstapel', -8, -40, 0], ['sandsack', 10, -40, 0], ['betonwand', -24, -34, 0], ['betonwand', 24, -34, 0],
  ...[[-30, -12], [30, -12], [-30, 12], [30, 12]].map(([x, z]) => ['steinlaterne', x, z, 0]),
];
export default () => ({
  id: 'himeji', size: 400, lobby: { x: 0, z: 48 }, pois: [['Hauptturm', 0, 0], ['Torii-Weg', 0, 34], ['Koiteich', -42, 0], ['Garten', 0, -36]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f6134', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 116, d: 116 }],
  boden: { trocken: true, art: 'kies', asphalt: 0x8d877a, gehweg: 0xa39d8e },
  bloecke: [{ x: 0, z: 0, w: 62, d: 28, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 9,
    spawns: {
      1: [...gruppe(-14, E, 49, SUED, 5, 1), ...gruppe(14, E, 49, SUED, 5, 1)], 2: [...gruppe(-14, E, -51, NORD, 5, 1), ...gruppe(14, E, -51, NORD, 5, 1)],
      frei: [[-50, E, 50, SUED], [50, E, 50, SUED], [-50, E, -50, NORD], [50, E, -50, NORD], [-50, E, 8, OST], [50, E, 2, WEST], [-48, E, -22, OST], [48, E, -24, WEST], [-48, E, 22, OST], [48, E, 22, WEST], [0, E, -40, NORD], [0, E, 46, SUED], [-24, E, 30, OST], [24, E, -30, WEST],
        [-20, E0, -3, OST], [-24, E0, 3, OST], [20, E0, -2, WEST], [24, E0, 2, WEST], [-6, E0, 7, NORD], [6, E0, 7, NORD], [-3, E0, -9, SUED], [4, E0, -6, SUED], [-9, E0, 0, OST], [9, E0, 1, WEST],
        [-9, E1, 6, OST], [9, E1, -6, WEST], [0, E1, -8, SUED], [0, E1, 8, NORD], [-9, E1, -8, SUED], [9, E1, 8, NORD],
        [-4, E2, 2, OST], [4, E2, 2, WEST], [0, E2, 5, NORD]],
    },
    flaggen: { 1: [-26, E, 34], 2: [26, E, -36] },
    huegel: [[0, E0, -5, 6], [-20, E0, 0, 5], [20, E0, 0, 5], [0, E, -34, 7], [0, E, 34, 6]],
    punkte: [[-20, E0, 0, 5], [0, E0, -5, 5.5], [20, E0, 0, 5]],
    bombe: { plaetze: [{ name: 'A', p: [-20, E0, 0, 5] }, { name: 'B', p: [20, E0, 0, 5] }], angreifer: gruppe(0, E, 34, SUED), verteidiger: gruppe(0, E, -20, NORD, 5, 2, 1.7) },
  },
});
