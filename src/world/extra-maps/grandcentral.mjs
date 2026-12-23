// Grand Central, New York (src/buildings/orte/grandcentral.js): 42. Straße im Süden, Gleisfeld mit offenen Waggons im Norden.
// Team 1 kommt von der Straße, Team 2 über die Gleise. Sprengsatz: A in der Austernbar, B im Wartesaal.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 4.6, R = 58;
const liste = [
  ['grandcentral', 0, 0, 0], ...ring('mauer', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 6),
  // Gleisfeld: drei Züge mit Lücken, dazwischen Bahnsteige
  ['gleis', -29, -26, 0], ['gleis', 29, -26, 0], ['gleis', -29, -36, 0], ['gleis', 29, -36, 0], ['gleis', -29, -46, 0], ['gleis', 29, -46, 0],
  ['waggon', -30, -26, 0], ['waggon', 4, -26, 0], ['waggon', 36, -26, 0], ['waggon', -14, -36, 0], ['waggon', 22, -36, 0], ['waggon', -38, -46, 0], ['waggon', 0, -46, 0],
  ['kistenstapel', -12, -26, 0], ['kisten', -10.4, -26, 0], ['stellung', 18, -31, 2], ['stellung', -28, -31, 2], ['kisten', 40, -36, 0], ['sandsack', -2, -21, 0], ['muell', -44, -36, 1], ['seecontainer', 46, -46, 0],
  // 42. Straße
  ['taxi', -30, 24, 1], ['taxi', -12, 24, 1], ['taxi', 14, 24, 1], ['bus', 32, 25, 1], ['limo', 2, 34, 1], ['taxi', -22, 36, 1], ['transporter', 22, 36, 1], ['wrack', -40, 40, 0], ['kiosk', -36, 17, 0], ['kiosk', 38, 17, 0], ['stellung', -8, 42, 0], ['stellung', 10, 42, 0], ['betonwand', -28, 45, 0], ['betonwand', 30, 45, 0], ['sandsack', 0, 19, 0], ['truemmer', 44, 40, 0],
  // Seiten
  ['transporter', -38, -4, 0], ['seecontainer', -46, 10, 0], ['stellung', -36, 10, 3], ['muell', -34, -14, 1], ['kisten', -44, -12, 0],
  ['transporter', 38, 6, 0], ['seecontainer', 46, -8, 0], ['stellung', 36, -10, 1], ['muell', 34, 14, 1], ['geruest', 33, -2, 1],
  ...[[-24, 16], [24, 16], [-8, 29], [8, 29], [-31, -2], [31, 2], [-40, 50], [40, 50], [-20, -20], [20, -20]].map(([x, z]) => ['laterne', x, z, 0]), ['ampel', -46, 28, 0], ['ampel', 46, 30, 2], ['hydrant', 18, 16, 0], ...[-14, -7, 7, 14].map(x => ['poller', x, 15, 0]),
  ...[['hoch1', 24], ['buero2', 18], ['hoch3', 24], ['nadel', 36]].map(([t], i) => [t, -42 + i * 28, 80, 2]), ['buero1', -80, -20, 1], ['hoch2', -80, 24, 1], ['hoch1', 80, -24, 3], ['buero2', 80, 20, 3],
];
export default () => ({
  id: 'grandcentral', size: 400, lobby: { x: 0, z: 50 }, pois: [['Haupthalle', 0, -2], ['Gleise', 0, -36], ['42. Straße', 0, 28], ['Wartesaal', -23, 0]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 220, d: 220 }],
  bloecke: [{ x: 0, z: -2, w: 62, d: 32, art: 'haus' }, { x: 0, z: 80, w: 200, d: 30, art: 'haus' }, { x: -80, z: 0, w: 30, d: 110, art: 'haus' }, { x: 80, z: 0, w: 30, d: 110, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 6,
    spawns: {
      1: [...gruppe(-12, E, 52, SUED, 5, 1), ...gruppe(12, E, 52, SUED, 5, 1)], 2: [...gruppe(-12, E, -54, NORD, 5, 1), ...gruppe(12, E, -54, NORD, 5, 1)],
      frei: [[-54, E, 54, SUED], [54, E, 54, SUED], [-54, E, -54, NORD], [54, E, -54, NORD], [-54, E, 2, OST], [54, E, 4, WEST], [-50, E, -31, OST], [50, E, -31, WEST], [-48, E, 28, OST], [48, E, 30, WEST], [0, E, -31, NORD], [0, E, 46, SUED], [-44, E, -20, OST], [44, E, 20, WEST],
        [-23, E0, -10, OST], [-23, E0, 5, OST], [23, E0, -12, WEST], [25, E0, 9, WEST], [-6, E0, 3, NORD], [8, E0, -5, SUED], [-12, E0, 10, NORD], [12, E0, -14, SUED], [-4, E0, -10, SUED], [6, E0, 6, NORD],
        [-15, E1, -9, SUED], [15, E1, 6, NORD], [-6, E1, 10, NORD], [6, E1, -14, SUED], [-23, E1, -6, OST], [23, E1, 4, WEST], [23, E1, -12, WEST]],
    },
    flaggen: { 1: [-30, E, 32], 2: [30, E, -31] },
    huegel: [[0, E0, 2, 6], [-23, E0, -2, 5], [23, E0, -8, 5], [0, E, -31, 7], [0, E, 29, 7]],
    punkte: [[-23, E0, -2, 5], [0, E0, 2, 5.5], [23, E0, -8, 5]],
    bombe: { plaetze: [{ name: 'A', p: [21.5, E0, -8, 4.5] }, { name: 'B', p: [-23, E0, -2, 5] }], angreifer: gruppe(0, E, 50, SUED), verteidiger: gruppe(-22, E, -50, NORD, 5, 2, 1.7) },
  },
});
