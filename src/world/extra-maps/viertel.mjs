// Speicherviertel: kleine Häuserkampf-Karte für die Spielarten (src/net/modi.js), etwa 130 × 130 m, aus den Häusern von Eisenhafen.
// Format wie stadt.mjs, dazu das Feld `arena`. Die Karte ist um die Mitte gedreht gleich (Punkt x,z ↔ -x,-z), damit beide Teams
// dieselben Wege haben: Team 1 beginnt im Süden (+z), Team 2 im Norden. Nur die Nordhälfte wird beschrieben, gespiegelt wird unten.
//   arena: grenze (halbe Seitenlänge des Spielfelds) · hoch (höchster Punkt im Wegenetz der Bots)
//          spawns { frei, 1, 2 } [x, y, z, Blickrichtung] · flaggen { 1, 2 } · huegel, punkte [x, y, z, Radius] · bombe { plaetze, angreifer, verteidiger }
import { EBENE, GEHWEG } from './stadt.mjs';
import { gruppe } from './ortsplan.mjs';

const G = EBENE + GEHWEG, HAUS = G + 0.12, GRENZE = 63.5;                  // Höhe Gehweg, ungefähre Höhe Erdgeschoss
const NORD = [ // [typ, x, z, rot]
  // Häuserzeile zwischen Startstraße und Mitte
  ['parkhaus', -46, -35, 0], ['laden1', -18, -35, 0], ['reihe2', -7.5, -35, 0], ['miet3', 7, -35, 2], ['reihe1', 17.5, -35, 0], ['lager2', 46, -35, 2],
  // Startstraße: Deckung vor der Flagge
  ['stellung', -7, -51, 0], ['stellung', 7, -51, 0], ['transporter', -20, -52, 1], ['taxi', 24, -53, 1], ['truemmer', -34, -54, 0], ['kombi', 38, -51, 1], ['muell', -27.5, -44, 1], ['muell', 12.8, -47.5, 0], ['wrack', -48, -52, 1], ['stellung', 52, -56, 3],
  // Querstraße und Platz
  ['bus', -11, -19.5, 1], ['stellung', 6, -17, 0], ['stellung', -20, -12, 1], ['taxi', 17, -20.5, 1], ['truemmer', 21, -10, 0], ['kiosk', -13.5, -9.5, 0], ['seecontainer', 12.5, -11.5, 0], ['wrack', 34, -19, 1], ['sperre', -29, -20, 0], ['bank', -4, -10.5, 0], ['bank', 4, -10.5, 0],
  // Seitengassen neben den Lagerhäusern
  ['seecontainer', -56, -14, 0], ['stellung', -54, -3, 2], ['muell', -48.6, 8, 0], ['transporter', -59.5, 6, 0], ['truemmer', -52, 17.5, 0], ['geruest', -28, -31, 1],
  // Licht und Kleinkram
  ['laterne', -26.5, -22.5, 0], ['laterne', 1, -22.5, 0], ['laterne', 27, -22.5, 0], ['laterne', -10.5, -48.5, 2], ['laterne', 30, -48.5, 2], ['laterne', -40, -48.5, 2], ['laterne', -47.5, 14.5, 3], ['ampel', 25, -23, 0], ['hydrant', -14, -22.8, 0],
  ['plakat', -20, -62, 0], ['plakat', 34, -62, 0],
];
const objekte = [['diner', 0, 0, 0], ['lager1', -36, 0, 1], ['lager1', 36, 0, 3], ...NORD, ...NORD.map(([t, x, z, r]) => [t, -x, -z, r + 2])].map(([typ, x, z, rot]) => ({ typ, x: x || 0, z: z || 0, rot: rot % 4 }));
// Umfassung: zwei Lagen Seecontainer, dahinter die Kulisse der Stadt
for (let i = -10; i <= 10; i++) for (const s of [-1, 1]) for (const y of [0, 2.6]) objekte.push({ typ: 'seecontainer', x: i * 6.15, z: s * 65.2, rot: 1, y: EBENE + y }, { typ: 'seecontainer', x: s * 65.2, z: i * 6.15, rot: 0, y: EBENE + y });
const KULISSE = [['hoch1', 24], ['miet1', 12], ['buero2', 18], ['eckHL', 15], ['hoch3', 24], ['miet2', 15], ['reihe3', 9], ['buero1', 21]];
for (let s = 0; s < 4; s++) for (let u = -74, k = s * 3; u < 64; k++) { const [typ, b] = KULISSE[k % KULISSE.length], m = u + b / 2; u += b + 1; objekte.push(s === 0 ? { typ, x: m, z: -84, rot: 0 } : s === 1 ? { typ, x: 84, z: m, rot: 3 } : s === 2 ? { typ, x: -m, z: 84, rot: 2 } : { typ, x: -84, z: -m, rot: 1 }); }

const bloecke = [{ x: -46, z: -35, w: 34, d: 25 }, { x: 0.5, z: -35, w: 49, d: 25 }, { x: 46, z: -35, w: 34, d: 25 }];
for (const b of bloecke.slice()) bloecke.push({ ...b, x: -b.x, z: -b.z });
bloecke.push({ x: 0, z: 0, w: 27, d: 24 }, { x: -37, z: 0, w: 25, d: 30 }, { x: 37, z: 0, w: 25, d: 30 }, { x: 0, z: -86, w: 200, d: 30 }, { x: 0, z: 86, w: 200, d: 30 }, { x: -86, z: 0, w: 30, d: 142 }, { x: 86, z: 0, w: 30, d: 142 });

const S = Math.PI, seite = [[-44, -59], [-30, -60], [-14, -60], [-3, -61], [3, -61], [12, -60], [20, -59], [30, -59], [44, -59], [56, -61]], nord = seite.map(([x, z]) => [x, EBENE, z, S]), sued = seite.map(([x, z]) => [-x, EBENE, -z, 0]);
const frei = [[-58, -58], [-27.5, -36], [26.5, -40], [-58, -22], [58, -20], [-24.5, 3], [-16, -14.5], [27, -14], [-57, 0], [-40, -20], [2, -20.5], [14, -5]].flatMap(([x, z]) => [[x, EBENE, z, Math.atan2(x, z)], [-x, EBENE, -z, Math.atan2(-x, -z)]]);

export default () => ({
  id: 'viertel', size: 400, lobby: { x: 0, z: 55 }, pois: [['Speicherviertel', 0, 0], ['Parkdeck Nord', -46, -35], ['Parkdeck Süd', 46, 35], ['Weststapel', -36, 0], ['Oststapel', 36, 0]], roads: [],
  colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'], ebene: EBENE, beuteDichte: 0,
  zellen: [{ x: 0, z: 0, w: 204, d: 204 }], bloecke: bloecke.map(b => ({ ...b, art: 'haus' })), wege: [], objekte, netz: { punkte: [], kanten: [] }, frei: () => false,
  arena: {
    grenze: GRENZE, hoch: EBENE + 9.5, spawns: { frei: [...frei, ...nord.slice(0, 9).filter((_, i) => i % 2), ...sued.slice(0, 9).filter((_, i) => i % 2)], 1: sued, 2: nord },
    flaggen: { 1: [0, EBENE, 54], 2: [0, EBENE, -54] },
    huegel: [[0, HAUS, 0, 6.5], [-36, HAUS, 0, 8], [36, HAUS, 0, 8], [-17, EBENE, -19, 6], [17, EBENE, 19, 6]],
    punkte: [[-36, HAUS, 0, 7], [0, HAUS, 0, 6], [36, HAUS, 0, 7]],
    // Sprengsatz (src/net/bombe.js): genau zwei Plätze, je mindestens acht Startplätze
    bombe: { plaetze: [{ name: 'A', p: [-36, HAUS, 0, 6] }, { name: 'B', p: [36, HAUS, 0, 6] }], angreifer: gruppe(0, EBENE, 60, 0), verteidiger: gruppe(0, EBENE, -22, S) },
  },
});
