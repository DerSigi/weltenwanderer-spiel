// Notenbank an der Wall Street, New York (src/buildings/orte/bank.js): Platz mit Statue im Süden, Straßenschlucht, Häuserzeile im Norden.
// Team 1 beginnt auf dem Platz im Süden, Team 2 in der Straße hinter der Bank. Sprengsatz: A im Tresorraum, B im Handelssaal.
import { BODEN as G, SUED, NORD, OST, WEST, objekte, reihe, ring, gruppe } from './ortsplan.mjs';
import { EBENE as E } from './stadt.mjs';

const E0 = G + 0.12, E1 = G + 4.12, E2 = G + 9.12, DACH = G + 13.12, R = 60;
const liste = [
  ['notenbank', 0, 0, 0], ['reihe2', -42.5, -42, 0], ['laden1', -32, -42, 0], ['miet3', -9, -42, 0], ['buero1', 14.5, -42, 0], ['reihe1', 44, -42, 0],
  ...ring('betonwand', -R - 1.2, -R - 1.2, R + 1.2, R + 1.2, 3.02),
  // Platz im Süden
  ['statue2', 0, 38, 0], ['stellung', -7, 41, 0], ['stellung', 7, 41, 0], ['beet', -14, 37, 0], ['beet', 14, 37, 0], ['kiosk', -24, 38, 1], ['bank', -10, 35, 0], ['bank', 10, 35, 0], ['fahnenmast', -17, 28, 0], ['fahnenmast', 17, 28, 0],
  ['transporter', -8, 50, 1], ['taxi', 6, 49.5, 1], ['taxi', 14, 50, 1], ['limo', -20, 49, 1], ['bus', 27, 48, 1], ['truemmer', -31, 47, 0], ['sperre', -38, 53, 0], ['stellung', 36, 40, 1], ['stellung', -38, 38, 3],
  // Seitenstraßen
  ['transporter', -45, 6, 0], ['taxi', -47, -8, 0], ['wrack', -44, 22, 0], ['stellung', -40, -4, 3], ['seecontainer', -52, 14, 0], ['muell', -37, 13, 1], ['transporter', 46, -8, 0], ['taxi', 44, 10, 0], ['stellung', 40, 2, 1], ['seecontainer', 53, -4, 0], ['muell', 37, -13, 1], ['truemmer', 45, 24, 0], ['geruest', 33, 8, 1], ['betonwand', -36, 24, 1], ['betonwand', 35, 24, 1],
  // Nordstraße
  ['transporter', -20.5, -24.5, 1], ['transporter', 5, -25.5, 1], ['sandsack', -6, -23, 0], ['taxi', 18, -25, 1], ['stellung', 28, -25, 2], ['stellung', -30, -24, 2], ['limo', 0, -56, 1], ['stellung', -14, -55.5, 2], ['stellung', 12, -56, 2], ['truemmer', 30, -45, 0], ['wrack', -22, -45, 0], ['kistenstapel', 27, -52, 0],
  ...[[-30, 31], [30, 31], [-33, 0], [33, -2], [-33, -20], [33, -20], [-10, 46], [10, 46]].map(([x, z]) => ['laterne', x, z, 0]), ['ampel', -31, 33, 0], ['ampel', 31, -21, 2], ['hydrant', 24, 32, 0], ['hydrant', -24, -21, 0], ...[-9, -3, 3, 9].map(x => ['poller', x, 33, 0]),
];
const KULISSE = [['hoch1', 24], ['buero2', 18], ['hoch3', 24], ['nadel', 36], ['buero1', 21], ['hoch2', 30]];
// Häuserring als Windrad: Jede Reihe beginnt neben dem Ende der vorigen, so überschneidet sich an den Ecken nichts.
for (let s = 0; s < 4; s++) for (let u = -67, k = s * 2; u < 78; k++) { const [typ, b] = KULISSE[k % KULISSE.length], m = u + b / 2; u += b + 1; liste.push(s === 0 ? [typ, m, -78, 0] : s === 1 ? [typ, 78, m, 3] : s === 2 ? [typ, -m, 78, 2] : [typ, -78, -m, 1]); }

export default () => ({
  id: 'bank', size: 400, lobby: { x: 0, z: 54 }, pois: [['Notenbank', 0, 0], ['Tresor', -20.5, 1], ['Wall Street', 0, 44], ['Hintere Gasse', 0, -26]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'], beuteDichte: 0, zellen: [{ x: 0, z: 0, w: 220, d: 220 }],
  bloecke: [{ x: 0, z: 6, w: 68, d: 54 }, { x: -29.5, z: -42, w: 37, d: 21 }, { x: 5.5, z: -42, w: 43, d: 21 }, { x: 44, z: -42, w: 14, d: 21 }, { x: 0, z: -80, w: 200, d: 30 }, { x: 0, z: 80, w: 200, d: 30 }, { x: -80, z: 0, w: 30, d: 130 }, { x: 80, z: 0, w: 30, d: 130 }].map(b => ({ ...b, art: 'haus' })),
  wege: [], objekte: objekte(liste), netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: R, hoch: G + 14,
    spawns: {
      1: [...gruppe(-12, E, 56.5, SUED, 5, 1), ...gruppe(12, E, 56.5, SUED, 5, 1)], 2: [...gruppe(-12, E, -58, NORD, 5, 1), ...gruppe(12, E, -58.4, NORD, 5, 1)],
      frei: [[-52, E, -56, NORD], [52, E, -56, NORD], [-54, E, 54, SUED], [54, E, 54, SUED], [-54, E, -20, OST], [54, E, 14, WEST], [-54, E, 30, OST], [54, E, 34, WEST], [-32, G, -8, OST], [33, G, 14, WEST], [0, G, 20, SUED], [-26, E0, -12, NORD], [-24, E0, 16, SUED], [0, E0, -10, NORD], [0, E0, 3, SUED], [26, E0, -9, WEST], [25, E0, 12, SUED], [9.5, E0, 15, SUED], [-26, E1, -9, OST], [-26, E1, 16, SUED], [0, E1, 15, SUED], [26, E1, -16, NORD], [26, E1, 10, SUED], [-4, E1, -8, NORD], [-25, E2, 15, SUED], [25, E2, 15, SUED], [25, E2, -9, NORD], [-25, E2, -9, NORD], [0, E2, 16, SUED], [0, E2, -4.5, NORD], [-24, DACH, 0, OST], [24, DACH, 0, WEST], [0, DACH, -10, NORD]],
    },
    flaggen: { 1: [0, G, 33], 2: [0, E, -24] },
    huegel: [[0, E1, 5, 6.5], [-20.5, E0, 1, 6], [20.5, E1, 1, 6], [0, E0, 1, 5], [0, E2, -4.2, 5]],
    punkte: [[-20.5, E0, 1, 6], [0, E1, 5, 6], [20.5, E1, 1, 6]],
    // Zwischen Goldstapel und Tresortür, dann zum Transporter am südlichen Platz.
    geldraub: { tresor: [-17.8, E0, 1, 2], wagen: [-8, E, 47.4, 2], wache: gruppe(0, E0, -12, NORD, 5, 2, 1.65) },
    bombe: { plaetze: [{ name: 'A', p: [-20.5, E0, 1, 5] }, { name: 'B', p: [20.5, E1, 1, 5] }], angreifer: gruppe(-4, E, 56, SUED), verteidiger: gruppe(0, E1, -9.6, NORD, 5, 2, 1.7) },
  },
});
