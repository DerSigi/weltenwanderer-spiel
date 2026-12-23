// Reichstag, Berlin (src/buildings/orte/reichstag.js): Platz der Republik im Süden, Straße an der Spree im Norden.
// Team 1 kommt über die Wiese im Süden, Team 2 von Norden. Sprengsatz: A im Restaurant, B im Fraktionssaal.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 4, DACH = E0 + 8, R = 58;
const liste = [
  ['reichstag', 0, 0, 0], ...ring('betonwand', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 3.02),
  // Platz der Republik
  ['beet', -18, 30, 0], ['beet', -9, 30, 0], ['beet', 9, 30, 0], ['beet', 18, 30, 0], ['statue2', 0, 36, 0], ['stellung', -12, 40, 0], ['stellung', 12, 40, 0], ['sandsack', 0, 26, 0],
  ...[-21, -13, -5, 5, 13, 21].map(x => ['poller', x, 22.5, 0]), ['bus', -30, 48, 1], ['transporter', 30, 46, 1], ['kiosk', 40, 30, 3], ['bank', -30, 28, 1], ['bank', 30, 28, 3], ['betonwand', -26, 40, 1], ['betonwand', 26, 40, 1], ['kistenstapel', -44, 34, 0], ['seecontainer', 46, 44, 0], ['wrack', -46, 48, 0],
  // Seiten
  ['transporter', -42, -6, 0], ['seecontainer', -47, 10, 0], ['stellung', -38, 4, 3], ['muell', -36, -18, 1], ['kisten', -40, 16, 0], ['geruest', -34, -4, 1],
  ['transporter', 42, 8, 0], ['seecontainer', 47, -12, 0], ['stellung', 38, -2, 1], ['muell', 36, 20, 1], ['kisten', 40, -18, 0], ['truemmer', 46, 20, 0],
  // Norden: Uferstraße
  ['limo', -20, -26, 1], ['taxi', -4, -28, 1], ['transporter', 16, -26, 1], ['sandsack', 8, -21, 0], ['stellung', -30, -30, 2], ['stellung', 30, -30, 2], ['betonwand', -12, -36, 0], ['betonwand', 12, -36, 0], ['seecontainer', -38, -40, 1], ['seecontainer', 38, -40, 1], ['kistenstapel', 0, -42, 0], ['wrack', 22, -46, 1], ['taxi', -24, -48, 1],
  ...[[-24, 23], [24, 23], [-33, 0], [33, 0], [-20, -21], [20, -21], [-8, 46], [8, 46], [-40, -46], [40, -46]].map(([x, z]) => ['laterne', x, z, 0]),
  ...[[-52, 22], [-52, 40], [52, 24], [52, 36], [-52, -26], [52, -28], [-40, 52], [40, 52]].map(([x, z]) => ['eiche', x, z, 0]), ...[[-33.5, 14], [33.5, -14], [-33.5, -12], [33.5, 12]].map(([x, z]) => ['busch', x, z, 0]),
];
export default () => ({
  id: 'reichstag', size: 400, lobby: { x: 0, z: 52 }, pois: [['Plenarsaal', 0, 0], ['Platz der Republik', 0, 36], ['Uferstraße', 0, -28], ['Restaurant', 21, 12]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f6134', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 124, d: 124 }],
  bloecke: [{ x: 0, z: 1.5, w: 66, d: 39, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 9.5,
    spawns: {
      1: [...gruppe(-12, E, 54, SUED, 5, 1), ...gruppe(12, E, 54, SUED, 5, 1)], 2: [...gruppe(-12, E, -54, NORD, 5, 1), ...gruppe(12, E, -54, NORD, 5, 1)],
      frei: [[-54, E, 54, SUED], [54, E, 54, SUED], [-54, E, -54, NORD], [54, E, -54, NORD], [-54, E, 0, OST], [54, E, 4, WEST], [-48, E, -34, OST], [48, E, -34, WEST], [-36, E, 36, OST], [36, E, 38, WEST], [0, E, -32, NORD], [0, E, 44, SUED], [-44, E, 24, OST], [44, E, -24, WEST],
        [-24, E0, -3, OST], [-16, E0, -13, SUED], [-18, E0, 12, WEST], [24, E0, -12, WEST], [16, E0, 4, WEST], [22, E0, 14, NORD], [0, E0, 8, NORD], [-9, E0, -8, SUED], [6, E0, 13, NORD], [-6, E0, -13, SUED],
        [-24, E1, -4, OST], [-16, E1, 12, WEST], [16, E1, -12, WEST], [18, E1, 4, WEST], [24, E1, 12, WEST], [0, E1, 12.5, SUED], [0, E1, -12.5, NORD],
        [-18, DACH, 0, OST], [18, DACH, 0, WEST], [0, DACH, -12, NORD], [0, DACH, 12, SUED]],
    },
    flaggen: { 1: [-30, E, 32], 2: [30, E, -30] },
    huegel: [[0, E0, -3, 6], [-21, E0, -5, 6], [22, E0, 12, 4.5], [0, E1, 13, 5], [0, E, 33, 7]],
    punkte: [[-21, E0, -5, 5], [0, E0, -3, 5.5], [22, E0, 12, 4]],
    bombe: { plaetze: [{ name: 'A', p: [22, E0, 12, 4.5] }, { name: 'B', p: [-21, E0, -5, 5] }], angreifer: gruppe(0, E, 52, SUED), verteidiger: gruppe(0, E, -22, NORD, 5, 2, 1.7) },
  },
});
