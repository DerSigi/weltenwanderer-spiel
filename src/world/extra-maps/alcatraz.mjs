// Alcatraz, San Francisco: Gefängnis (src/buildings/orte/alcatraz.js) auf der Insel in der Bucht, mit Hof, Werkstatt, Leuchtturm und Wachtürmen.
// Team 1 landet am Südufer, Team 2 beginnt am Hof im Norden. Sprengsatz: A im Speisesaal, B im Besucherraum.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = E0 + 3, E2 = E0 + 6, R = 56;
const liste = [
  ['alcatraz', 0, 0, 0], ...reihe('zaun', -R - 1, R + 1.2, R + 1, R + 1.2, 6), ...reihe('zaun', R + 1.2, -20, R + 1.2, R + 1, 6), ...reihe('mauer', -R - 1, -R - 1.2, R + 1, -R - 1.2, 6), ...reihe('mauer', -R - 1.2, -R - 1, -R - 1.2, R + 1, 6), ...reihe('mauer', R + 1.2, -R - 1, R + 1.2, -20, 6),
  // Hof im Nordwesten mit Mauer und Durchgängen
  ...reihe('mauer', -56, -21, -8, -21, 6, [[18, 24]]), ...reihe('mauer', -8, -56, -8, -22, 5.7, [[11, 17]]), ['kantinentisch', -40, -30, 0], ['kantinentisch', -40, -34, 0], ['kantinentisch', -26, -46, 1], ['stellung', -30, -30, 2], ['stellung', -18, -38, 3], ['kistenstapel', -48, -44, 0], ['kisten', -46.4, -44, 0], ['betonwand', -34, -42, 1], ['betonwand', -20, -28, 0], ['wachturm', -50, -50, 0],
  // Werkstatt im Nordosten
  ['lager1', 26, -37, 0], ['transporter', 6, -36, 0], ['seecontainer', 46, -40, 0], ['kistenstapel', 9, -26, 0], ['sandsack', 2, -20, 0], ['muell', 41.5, -30, 1], ['wrack', 47, -26, 0], ['stellung', 20, -21, 2], ['wachturm', 50, -50, 0], ['betonwand', 38, -19, 0],
  // Südseite: Anleger, Leuchtturm, Wasserturm
  ['leuchtturm', 46, 26, 0], ['wasserturm', -46, 32, 0], ['transporter', -16, 28, 1], ['seecontainer', 14, 34, 1], ['seecontainer', 20.4, 34, 1], ['seecontainer', -30, 40, 1], ['kistenstapel', -8, 38, 0], ['kisten', -6.4, 38.4, 0], ['stellung', 2, 26, 0], ['stellung', 28, 24, 0], ['stellung', -34, 24, 0], ['sandsack', -14, 21, 0], ['sandsack', 14, 20, 0], ['betonwand', 32, 40, 0], ['betonwand', -44, 20, 1], ['wrack', 38, 44, 1], ['truemmer', -46, 46, 0], ['truemmer', 8, 44, 0], ['betonwand', 0, 40, 0], ['betonwand', 3.2, 40, 0], ['kistenstapel', 24, 48, 0],
  ['sandsack', -41, -4, 1], ['sandsack', 41, 9, 1], ['stellung', 48, 4, 1], ['stellung', -49, 0, 3], ['seecontainer', 44, -8, 0], ['limo', -48, 12, 0], ['fahnenmast', 40, 16, 0],
  ...[[-20, 17], [4, 17], [28, 17], [-20, -17], [8, -17], [32, -17], [-40, 14], [40, -14], [-30, -52], [20, 52], [-20, 52]].map(([x, z]) => ['laterne', x, z, 0]), ['kiefer', -52, 24, 0], ['kiefer', 52, 38, 1], ['eiche', 34, 52, 0], ['birke', -38, 50, 0], ...[[-37.5, 5], [-37.5, 11], [37.2, -7], [-10, 14.2], [20, 14.2], [-24, -14.2]].map(([x, z]) => ['busch', x, z, 0]),
];
export default () => ({
  id: 'alcatraz', size: 400, lobby: { x: 0, z: 48 }, pois: [['Zellenhalle', 4, 0], ['Gefängnishof', -32, -38], ['Werkstatt', 26, -37], ['Anleger', 0, 46]], roads: [],
  colors: ['#27505c', '#8b8674', '#5b6240', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 120, d: 120 }],
  bloecke: [{ x: 0, z: 0, w: 78, d: 32, art: 'haus' }, { x: 26, z: -37, w: 28, d: 24, art: 'haus' }], wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 9.2,
    spawns: {
      1: [...gruppe(-12, E, 52.5, SUED, 5, 1), ...gruppe(12, E, 52.5, SUED, 5, 1)], 2: [...gruppe(-20, E, -52.5, NORD, 5, 1), ...gruppe(4, E, -52.5, NORD, 5, 1)],
      frei: [[-52, E, 52, SUED], [52, E, 50, WEST], [-52, E, -28, OST], [-14, E, -50, WEST], [52, E, -12, WEST], [40, E, -52, NORD], [-52, E, 6, OST], [44, E, 14, WEST], [26, G + 0.12, -33, SUED], [-2, E, -30, NORD], [-34, E0, -11.5, NORD], [-34, E0, 1, SUED], [-24, E0, 11.8, SUED], [-13.5, E0, -11, OST], [18, E0, 11, WEST], [18, E0, 0, WEST], [-8, E0, 1.8, OST], [34, E0, -12, WEST], [25, E0, 11.8, SUED], [-33, E1, 11.5, SUED], [26, E1, -5.2, NORD], [28, E1, 11.6, SUED], [34, E1, -5.4, NORD], [-14, E1, -8, OST], [-34, E2, -11.6, NORD], [-24, E2, 11.6, SUED], [26, E2, -12, NORD], [29.8, E2, 11.8, SUED], [-14, E2, 8, OST]],
    },
    flaggen: { 1: [6, E, 30], 2: [-2, E, -42] },
    huegel: [[6, E0, 0, 6], [-26, E0, -5, 6.5], [29, E0, 8, 5], [-28, E2, -5, 6], [23.4, G + 0.12, -36.6, 7]],
    punkte: [[-26, E0, -5, 6], [6, E0, 0, 5.5], [29, E0, 8, 5]],
    bombe: { plaetze: [{ name: 'A', p: [-26, E0, -5.6, 5] }, { name: 'B', p: [29.4, E0, 8, 4.5] }], angreifer: gruppe(0, E, 52, SUED), verteidiger: gruppe(3, E, -30, NORD, 5, 2, 1.7) },
  },
});
