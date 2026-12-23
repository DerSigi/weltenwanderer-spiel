// Kloster Calvarienberg in Ahrweiler: vier Flügel um den Kreuzgarten, im Süden die Klosterkirche (sechs Joche, Schwesternchor,
// Orgelempore, Dachreiter), darunter Krypta und Weinkeller, im Nordosten der Bibliotheksturm. x −32…31, z −32…32; Norden ist −z.
// Der Berg steigt an: Etage 0 (Keller) liegt im Hang, Etage 1 auf Höhe des Hofs (grund: 1). Fuß des Modells = Boden der Krypta.
// Kirche nach Beschreibungen des Originals (Heilig Kreuz, 1678), die übrigen Räume sind erfunden; Schulräume gibt es nicht.
import { bauwerk, FARBEN as F } from './bauwerk.js';
import { alsStoff } from '../baukasten.js';
import { BRUCH } from './kreuzweg.js';
import { kirchenfenster } from './bilder.js';
import { stelle } from './dinge.js';

const H0 = 3.6, H1 = 4, H2 = 3.8, H3 = 3.6, Y0 = 0.12, Y1 = Y0 + H0, Y2 = Y1 + H1, Y3 = Y2 + H2, Y4 = Y3 + H3;
const PUTZ = alsStoff(0xd8cba8, 'wandrein'), GEWOELBE = F.weiss, JURA = alsStoff(0xb3a88f, 'marmor'), RIPPE = alsStoff(0x6b5038, 'moebel');
const keller = { w: F.sandstein, boden: F.estrich, decke: F.haft, stuck: false, leiste: F.granit, f: 0, licht: 'laterne' }, gang = { w: F.weiss, boden: F.pflaster, leiste: F.sandstein, stuck: false, licht: 'laterne' }, stube = { w: alsStoff(0xc4b58c, 'wandrein'), boden: F.parkett, p: F.eiche, leiste: F.nussbaum, licht: 'laterne' }, zelle = { w: F.weiss, boden: F.parketthell, leiste: F.nussbaum, stuck: false, licht: 'laterne' }, kirche = { w: F.weiss, boden: JURA, leiste: F.sandstein, stuck: false, f: 0, licht: 'kron' };
const HOF = [[-17.5, -16.5, 20.5, -13], [-17.5, 9, 20.5, 12.5], [-17.5, -13, -14, 9], [17, -13, 20.5, 9]], SCHIFF = [[-32, 20, 4, 32], [-8, 12.5, 4, 20]];
const bogen = (y0) => [ // Arkaden zum Hof: in der Mitte jeder Seite offen, sonst mit Brüstung
  ...[-11.7, -7.9, -4.1, 7.1, 10.9, 14.7].flatMap(x => [['b', x, -13, 2.5, { y0, y1: 3 }], ['b', x, 9, 2.5, { y0, y1: 3 }]]), ...[-10.4, -6.6, 2.8, 6.4].flatMap(z => [['b', -14, z, 2.5, { y0, y1: 3 }], ['b', 17, z, 2.5, { y0, y1: 3 }]]),
  ['b', 1.5, -13, 3.2, { y1: 3 }], ['b', 1.5, 9, 3.2, { y1: 3 }], ['b', -14, -2, 3.2, { y1: 3 }], ['b', 17, -2, 3.2, { y1: 3 }]];
const HOCH = [-23, -17, -11, -5, 1], KF = { y0: 0.1, y1: 3.3 }; // Kirchenfenster in der oberen Etage

/** Walmdach über [x0, z0, x1, z1] als geschlossener Körper; First längs der langen Seite, giebel: ohne Walm an diesen Enden. */
function walm(T, [x0, z0, x1, z1], y, h, giebel = [false, false]) {
  const quer = z1 - z0 > x1 - x0, b = quer ? x1 - x0 : z1 - z0, [l0, l1] = quer ? [z0, z1] : [x0, x1], m = quer ? (x0 + x1) / 2 : (z0 + z1) / 2, a = Math.min(b / 2, (l1 - l0) / 2), f0 = l0 + (giebel[0] ? 0 : a), f1 = l1 - (giebel[1] ? 0 : a), P = (l, q, v) => quer ? [q, v, l] : [l, v, q];
  const A = P(l0, m - b / 2, y), B = P(l1, m - b / 2, y), C = P(l1, m + b / 2, y), D = P(l0, m + b / 2, y), E = P(f0, m, y + h), G = P(f1, m, y + h), tri = [[A, E, G], [A, G, B], [C, G, E], [C, E, D], [D, E, A], [B, G, C], [A, B, C], [A, C, D]].map(t => quer ? t : [t[0], t[1], t[2]]);
  const pos = [], mitte = [(x0 + x1) / 2, y + h * 0.3, (z0 + z1) / 2]; for (const [p, q, r] of tri) { const u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-6) continue; pos.push(...p, ...(n.reduce((s, v, i) => s + v * (p[i] - mitte[i]), 0) > 0 ? [...q, ...r] : [...r, ...q])); } // immer nach außen gewickelt
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
}
/** Alle Dächer, auch für die Fernansicht. */
function daecher({ T, S, stufe }) {
  const d = (r, h, y = Y3 + 0.28, u = 0.55, g) => S.add(F.schiefer, walm(T, [r[0] - u, r[1] - u, r[2] + u, r[3] + u], y, h, g));
  d([-32, -29, -14, -16.5], 5.4); d([-15, -25, 20.5, -13], 5.2); d([-26, -17, -14, 20], 5.2); d([17, -22, 31, 20], 5.8); d([-26, 9, 31, 20], 4.9);
  S.add(PUTZ, new T.BoxGeometry(36.12, 1.1, 12.12).translate(-14, Y3 + 0.55, 26)); d([-32, 20, 4, 32], 7.6, Y3 + 1.1); d([-8, 11, 4, 26], 6.6, Y3 + 0.7, 0.4);
  d([20.5, -32, 31, -21.5], 9.5, Y4 + 0.28, 0.6);
  // Dachreiter: achteckig mit geschweifter Haube, Knauf und Kreuz
  const x = -8, z = 26, y = Y3 + 8.2, r8 = (f, a, b, h, v) => S.add(f, new T.CylinderGeometry(a, b, h, 8).translate(x, v + h / 2, z)); r8(F.schiefer, 1.15, 1.35, 1.6, y - 0.9); r8(PUTZ, 1.05, 1.05, 1.5, y + 0.7); [[1.45, 1.2, 0.25], [1.25, 1.45, 0.35], [0.75, 1.25, 0.6], [0.4, 0.75, 0.7], [0.12, 0.4, 1.7]].reduce((v, [a, b, h]) => (r8(F.schiefer, a, b, h, v), v + h), y + 2.2);
  if (stufe < 2 || stufe === undefined) S.als('optik', () => { const k = y + 5.8; S.add(F.gold, new T.SphereGeometry(0.2, 10, 8).translate(x, k, z)); for (const [b, h, v] of [[0.07, 1.4, 0.8], [0.7, 0.07, 1.05]]) S.add(F.gold, new T.BoxGeometry(b, h, 0.07).translate(x, k + v, z)); for (let i = 0; i < 4; i++) S.setz(F.dunkel, new T.BoxGeometry(0.42, 0.95, 0.06), [x + Math.sin(i * Math.PI / 2) * 0.98, y + 1.45, z + Math.cos(i * Math.PI / 2) * 0.98], [0, i * Math.PI / 2, 0]); });
}

export const calvarienberg = (ctx) => bauwerk(ctx, {
  name: 'Kloster Calvarienberg', plan: 1678, grund: 1, farbe: PUTZ, zier: F.sandstein, dach: F.schiefer, tuer: 'edeldunkel', haustuer: 'edeldunkel', bruestung: 0.28, fenster: { b: 1.2, y0: 0.95, y1: 2.75, abstand: 3 },
  etagen: [
    { h: H0, farbe: BRUCH, raeume: [{ n: 'Krypta', r: [-32, 21.5, -16, 30.5], ...keller, boden: F.pflaster }, { n: 'Kellergang', r: [-22.5, 8, -19.5, 21.5], ...keller }, { n: 'Weinkeller', r: [-24.5, -6, -16, 8], ...keller }],
      oeff: [['d', -32, 26], ['b', -21, 21.5, 2.2], ['b', -21, 8, 2.2]],
      ding: [['heiligesgrab', -17.4, 24.4, 3], ['stuhlreihe', -23, 23.2, 1, 3], ['kirchenbank', -21.6, 26, 3, 2.6], ['heiliger', -30.9, 22.3, 0, 1], ['heiliger', -30.9, 29.7, 2, 4], ['sandsack', -27.4, 25, 1], ['weinfass', -16.8, -4.4, 3], ['weinfass', -16.8, -2.7, 3], ['weinfass', -16.8, 3.2, 3], ['weinfass', -16.8, 4.9, 3], ['fassstapel', -19.5, 0.4, 1], ['weinregal', -22.6, -5.5, 0], ['weinregal', -20.2, -5.5, 0], ['kelter', -18, 6.4, 0], ['kisten', -22.1, 11.4, 0]] },
    { h: H1, raeume: [
        { n: 'Kreuzgang', r: HOF, ...gang, f: 0, bilder: [6.4, 1.1, 1.4] }, { n: 'Refektorium', r: [-32, -29, -14, -16.5], ...stube, licht: 'kron' }, { n: 'Klosterküche', r: [-26, -16.5, -17.5, -4], ...gang, boden: F.fliese, art: 'kueche', menge: 0.75 }, { n: 'Speisekammer', r: [-26, -4, -17.5, 6], ...gang, art: 'lager', menge: 0.35 }, { n: 'Waschküche', r: [-26, 6, -17.5, 12.5], ...gang, boden: F.fliese },
        { n: 'Sprechzimmer', r: [-14, -25, -2, -16.5], ...stube, w: F.gruen, art: 'salon', menge: 0.6 }, { n: 'Eingangshalle', r: [-2, -25, 8, -16.5], ...stube, boden: F.marmorhell, licht: 'kron' }, { n: 'Pforte', r: [8, -25, 20.5, -16.5], ...stube, art: 'kabinett', menge: 0.4 }, { n: 'Bibliothek', r: [20.5, -32, 31, -16.5], ...stube, art: 'bibliothek', menge: 0.9 },
        { n: 'Krankenstube', r: [20.5, -16.5, 31, -6], ...zelle }, { n: 'Gästezimmer', r: [20.5, -6, 31, 3], ...stube, w: F.blau, art: 'schlaf', menge: 0.6 }, { n: 'Osttreppe', r: [20.5, 3, 31, 9], ...gang }, { n: 'Weinstube', r: [20.5, 9, 31, 20], ...stube, w: F.gelb, licht: 'kron' },
        { n: 'Sakristei', r: [-26, 12.5, -8, 20], ...stube }, { n: 'Kapitelsaal', r: [4, 12.5, 20.5, 20], ...stube, w: F.rot, licht: 'kron' }, { n: 'Klosterkirche', r: SCHIFF, ...kirche },
      ],
      oeff: [
        ...bogen(0.95), ['t', -15.75, -16.5], ['t', -8, -16.5], ['b', 2, -16.5, 3], ['t', 14, -16.5], ['t', -17.5, -10], ['t', -17.5, 1], ['t', -17.5, 10.6], ['t', 20.5, -11], ['t', 20.5, -2], ['t', 20.5, 4.8], ['t', 20.5, 10.8], ['t', -12.5, 12.5], ['d', -1, 12.5], ['t', 12, 12.5],
        ['t', -21.5, -16.5], ['t', -14, -21], ['t', -2, -21], ['t', 20.5, -20.5], ['t', 24, -16.5], ['t', 27, -6], ['t', 23.5, 3], ['t', 29.8, 9], ['t', -20, -4], ['t', -22, 12.5], ['t', -8, 16], ['t', -17, 20], ['t', 4, 16], ['t', 20.5, 16.5],
        ['d', 3, -25], ['d', -32, -22], ['t', -23, -29], ['t', -26, -10], ['t', 31, -20], ['d', 31, 4.8], ['d', 31, 14], ['d', 25.7, 20], ['d', 12, 20], ['t', -26, 16], ['d', -14, 32], ['t', 0, 32],
      ],
      ding: [
        ['tafel', -26.5, -25.4, 0, 6, 1.1], ['tafel', -18.6, -19.3, 0, 3.4, 1.1], ['tafel', -19, -25.4, 0, 4.6, 1.1], ['tafel', -27.5, -19.3, 0, 4.6, 1.1], ['redepult', -15, -27.6, 3], ['kamin', -14.6, -24, 3], ['schrank', -31.2, -27.5, 1], ['hochkisten', -22.7, -21.6, 0],
        ['arbeitsplatte', -21.8, -11.2, 0], ['waschmaschine', -20, 11.8, 2], ['kisten', -25, 9.6, 0], ['absperrung', -0.6, -19.6, 1, 2], ['bank', -1.1, -23.6, 1], ['teppich', 3, -22, 0, 2.4, 4.6], ['tresen', 14.2, -21.4, 0, 3.6], ['bueste', 9, -24, 0],
        ['tafel', 26, -24.4, 1, 4.4, 1.3], ...[-29.8, -27.9].flatMap(z => [23.4, 28.2].flatMap(x => [['regal', x - 0.21, z, 3], ['regal', x + 0.21, z, 1]])), ['globus', 25.8, -29.4, 0], ['teppich', 26, -24.4, 1, 6, 3.4],
        ...[-14.6, -12, -8.6].map(z => ['pritsche', 29.6, z, 3]), ['pritsche', 22, -14.4, 1], ['pritsche', 22, -8, 1], ['schirmwand', 25, -16.2, 0, 1], ['kommode', 25.8, -11.4, 1],
        ['tresen', 27.9, 17.4, 3, 3.6], ['weinregal', 30.4, 17.4, 3], ['weinregal', 27.8, 9.6, 0], ['couchtisch', 23, 13.6, 0], ['couchtisch', 26.4, 12.6, 1], ['tafel', 27.6, 14.2, 1, 2.6, 0.9], ['teppich', 23.4, 13.6, 0, 3.6, 3, F.teppichgruen], ['weinfass', 21.7, 19, 1], ['fassstapel', 24.2, 16.6, 0], ['bank', 23, 14.7, 2],
        ['schrank', -24.9, 13.3, 0], ['kommode', -20, 19.3, 2], ['chorgestuehl', -15.4, 13.2, 0, 2], ['tafel', -20.6, 16.2, 0, 2.6, 1], ['schrank', -11, 19.2, 2], ['kisten', -9.2, 13.8, 0],
        ['tafel', 12.2, 16.2, 0, 6.5, 1.4], ['teppich', 12.2, 16.2, 0, 9, 3.6], ['chorgestuehl', 7.6, 13.2, 0, 4], ['chorgestuehl', 16.4, 13.2, 0, 4], ['kamin', 7, 19.5, 2],
        ['bank', -4.6, -16, 0], ['bank', 7.6, 12, 2], ['heiliger', -17, -15.9, 0, 0], ['heiliger', 19.9, -15.9, 0, 1], ['heiliger', 17.6, 11.9, 2, 4], ['heiliger', -16.6, 11.9, 2, 7],
        // Kirche: Bänke mit Mittelgang, Altar im Osten
        ...[-23.5, -21.9, -18.8, -17.2, -10.4, -8.8, -7.2].flatMap(x => [['kirchenbank', x, 23.4, 3, x < -18 ? 3 : 3.8], ['kirchenbank', x, 28 - (x < -18 ? 0.6 : 0), 3, x < -18 ? 1.6 : 3.8]]), ['beichtstuhl', -10.6, 31.1, 2], ['beichtstuhl', -29, 20.9, 0], ['heiliger', -7.2, 31.2, 2, 1], ['heiliger', -17.4, 31.2, 2, 4], ['heiliger', -20.6, 31.2, 2, 0], ['heiliger', -9.4, 20.8, 0, 7], ['heiliger', -13.6, 20.8, 0, 3],
        ['chorgestuehl', -5.6, 13.1, 0, 3], ['chorgestuehl', 2, 13.1, 0, 3], ['chorgestuehl', -7.4, 18.6, 1, 2], ['kirchenbank', -4.6, 17.2, 2, 2.4], ['kirchenbank', 0.6, 17.2, 2, 2.4],
      ] },
    { h: H2, raeume: [
        { n: 'Oberer Kreuzgang', r: HOF, ...gang, boden: F.parketthell, bilder: [5.6, 1, 1.2] }, { n: 'Schlafsaal', r: [-32, -29, -14, -16.5], ...zelle, art: 'schlaf', menge: 0.8 }, { n: 'Zimmer der Oberin', r: [-26, -16.5, -17.5, -4], ...stube, art: 'buero', menge: 0.6 }, { n: 'Archiv', r: [-26, -4, -17.5, 6], ...zelle, art: 'bibliothek', menge: 1 }, { n: 'Nähstube', r: [-26, 6, -17.5, 12.5], ...zelle },
        { n: 'Musikzimmer', r: [-14, -25, -2, -16.5], ...stube, w: F.blau, licht: 'kron' }, { n: 'Oberes Foyer', r: [-2, -25, 8, -16.5], ...stube }, { n: 'Kammer Nord', r: [8, -25, 14.2, -16.5], ...zelle, art: 'schlaf', menge: 0.5 }, { n: 'Kammer Turm', r: [14.2, -25, 20.5, -16.5], ...zelle, art: 'schlaf', menge: 0.5 }, { n: 'Obere Bibliothek', r: [20.5, -32, 31, -16.5], ...stube, art: 'bibliothek', menge: 0.8 },
        { n: 'Kammer Ost', r: [20.5, -16.5, 31, -6], ...zelle, art: 'schlaf', menge: 0.55 }, { n: 'Kammer Garten', r: [20.5, -6, 31, 3], ...zelle, art: 'schlaf', menge: 0.55 }, { n: 'Obere Osttreppe', r: [20.5, 3, 31, 9], ...gang }, { n: 'Noviziat', r: [20.5, 9, 31, 20], ...stube, w: F.gruen, art: 'salon', menge: 0.7 },
        { n: 'Kapellenzimmer', r: [-26, 12.5, -8, 20], ...stube, art: 'salon', menge: 0.35 }, { n: 'Paramentenkammer', r: [4, 12.5, 20.5, 20], ...stube, art: 'umkleide', menge: 0.5 }, { n: 'Orgelempore', r: [-32, 20, -26, 32], ...kirche }, { n: 'Kirche oben', r: [[-26, 20, 4, 32], [-8, 12.5, 4, 20]], ...kirche, luft: true, wand: true },
      ],
      oeff: [
        ['t', -15.75, -16.5], ['t', -8, -16.5], ['b', 2, -16.5, 3], ['t', 11, -16.5], ['t', 17, -16.5], ['t', -17.5, -10], ['t', -17.5, 1], ['t', -17.5, 10.6], ['t', 20.5, -11], ['t', 20.5, -2], ['t', 20.5, 4.8], ['t', 20.5, 10.8], ['t', -12.5, 12.5], ['t', 12, 12.5],
        ['t', -21.5, -16.5], ['t', -14, -21], ['t', -2, -21], ['t', 20.5, -20.5], ['t', 24, -16.5], ['t', 29.8, 9], ['t', -20, -4], ['t', -22, 12.5], ['t', 20.5, 16.5], ['o', -26, 21, 1.5], ['o', -26, 26.75, 9.8, { y0: 0.95 }],
        ['b', -2, 12.5, 2.6, { y0: 0.95 }], ['b', 4, 16.2, 2.6, { y0: 0.95 }], ...[-18.5, -14.4, -10.4].map(x => ['b', x, 20, 2.4, { y0: 0.95 }]),
        ...HOCH.map(x => ['f', x, 32, 1.5, KF]), ['f', 4, 23.4, 1.5, KF], ['f', 4, 28.6, 1.5, KF], ['f', -32, 23.2, 1.4, KF], ['f', -32, 28.8, 1.4, KF], ['f', -29, 32, 1.5, KF],
      ],
      ding: [
        ['orgel', -30.9, 26, 1], ['klavier', -8, -22, 0], ['stuhlreihe', -8.6, -18.6, 2, 4], ['stuhlreihe', -4.6, -19.4, 2, 2], ['bank', 1.4, -24.4, 0], ['couchtisch', 0.4, -21.6, 0], ['schreibtisch', -19.4, 9.2, 1], ['schrank', -25, 9.6, 1], ['tafel', 26.4, -20.4, 0, 3.4, 1.2], ['teppich', 26.4, -20.4, 0, 5.4, 3, F.teppichblau], ...[-29.6, -27.7].flatMap(z => [['regal', 24.4, z, 3], ['regal', 24.82, z, 1]]), ['tafel', 26, 14.6, 1, 3.6, 1.2], ['hochkisten', -24, -23, 0],
      ] },
    { h: H3, raeume: [{ n: 'Turmstube', r: [20.5, -32, 31, -21.5], ...stube, w: F.weiss }], fenster: { abstand: 2.6 }, ding: [['teppich', 24.6, -27, 1, 4, 3.2], ['schreibtisch', 26.6, -23, 2], ['tafel', 24.6, -27, 1, 2.4, 1.1], ['globus', 22, -30.6, 0], ['regal', 21.1, -23.4, 1], ['sandsack', 26.4, -30.6, 0]] },
  ],
  treppen: [
    { r: [-25.6, 28.7, -20.2, 30.2], ri: 'o', von: 0, nach: 1, farbe: F.sandstein }, { r: [-24.2, -0.5, -22.7, 4.9], ri: 'n', von: 0, nach: 1, farbe: F.sandstein }, { r: [5.9, -23.4, 7.5, -18], ri: 'n', von: 1, nach: 2, art: 'holz', laeufer: F.teppichrot }, { r: [22.4, 6.9, 28.2, 8.5], ri: 'o', von: 1, nach: 2, farbe: F.sandstein }, { r: [-24.3, 6.4, -18.9, 7.6], ri: 'w', von: 1, nach: 2, art: 'holz' },
    { r: [-26, 20.3, -20.2, 21.7], ri: 'w', von: 1, nach: 2, art: 'holz', umwehrung: false }, { r: [28.9, -27.5, 30.5, -22], ri: 'n', von: 2, nach: 3, art: 'holz' },
  ],
  saeulen: [...[-29, -25, -21].flatMap(x => [24, 28].map(z => [x, z, 0.26, Y0, Y1 - 0.3, F.sandstein])), [-27, 22.6, 0.2, Y1, Y2 - 0.3, F.sandstein], [-26.4, 29.8, 0.2, Y1, Y2 - 0.3, F.sandstein]],
  fern: daecher,
  extra({ T, S, g, ctx, kasten, optik, nah, stufe, F: f }) {
    S.mauer = true; daecher({ T, S, stufe }); // Fugen nur im Bruchstein
    // Stufe vor dem Portal
    kasten(0.6, 5.4, 3, Y1, -26.2, -25.06, f.sandstein);
    // Gaupen auf der Hof- und der Talseite
    const gaupe = (x, z, dx, dz, h) => { const y = Y3 + h; S.setz(PUTZ, new T.BoxGeometry(1.5, 1.7, 2.4), [x, y, z], [0, dx ? Math.PI / 2 : 0, 0]); const s = new T.Shape(); s.moveTo(-1.05, 0); s.lineTo(0, 1); s.lineTo(1.05, 0); S.setz(f.schiefer, new T.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5), [x, y + 0.85, z], [0, dx ? Math.PI / 2 : 0, 0]); if (stufe < 2) optik(() => { const p = [x + dx * 1.22, y + 0.1, z + dz * 1.22]; S.setz(f.weiss, new T.BoxGeometry(1.06, 1.16, 0.06), p, [0, dx ? Math.PI / 2 : 0, 0]); S.setz(f.glas, new T.BoxGeometry(0.88, 1, 0.09), p, [0, dx ? Math.PI / 2 : 0, 0]); }); };
    for (const x of [-10, -3, 9, 15]) { gaupe(x, -23.4, 0, -1, 2); gaupe(x, -14.8, 0, 1, 2); } for (const x of [-28, -20]) gaupe(x, -27.4, 0, -1, 2); for (const z of [-10, -3, 4]) { gaupe(-24.4, z, -1, 0, 2); gaupe(29.4, z, 1, 0, 2); gaupe(18.6, z, -1, 0, 2); gaupe(-15.6, z, 1, 0, 2); } for (const x of [10, 24]) gaupe(x, 18.4, 0, 1, 1.9);
    for (const [x, z, h] of [[-23, -19, 6.6], [-16.4, -19, 6.6], [12, -17, 6.6], [26, -12, 7], [22.6, 14, 6.6], [-22, 14, 6.4]]) { kasten(x - 0.45, x + 0.45, Y3, Y3 + h, z - 0.45, z + 0.45, f.ziegel); optik(() => kasten(x - 0.56, x + 0.56, Y3 + h, Y3 + h + 0.16, z - 0.56, z + 0.56, f.sandstein)); }
    // Strebepfeiler der Kirche und Eckquader des Turms
    for (const x of [-31.6, -26, -20, -8, -2.6, 3.6]) { kasten(x - 0.4, x + 0.4, 2.9, Y2 + 0.6, 32.06, 33, f.sandstein); kasten(x - 0.36, x + 0.36, Y2 + 0.6, Y3 - 0.8, 32.06, 32.6, f.sandstein); }
    if (stufe < 2) optik(() => { for (const [x, z] of [[20.44, -32.06], [31.06, -32.06], [31.06, 20.06], [-32.06, -29.06], [-32.06, 32.06], [-14.06, -29.06]]) for (let i = 0; i < (x > 20 && z < -30 ? 20 : 14); i++) { const b = i % 2 ? 0.55 : 0.38, y = Y1 + i * 0.6 - 0.3; kasten(x - b, x + b, y, y + 0.56, z - 0.04, z + 0.04, f.sandstein); kasten(x - 0.04, x + 0.04, y, y + 0.56, z - b, z + b, f.sandstein); } });
    // Spitzbogen zwischen Kirche und Schwesternchor
    S.drin = true;
    { const s = new T.Shape(); s.moveTo(-8, 0); s.lineTo(-8, 7.5); s.lineTo(4, 7.5); s.lineTo(4, 0); s.lineTo(2.6, 0); s.lineTo(2.6, 3.6); s.quadraticCurveTo(2.2, 6, -2, 7); s.quadraticCurveTo(-6.2, 6, -6.6, 3.6); s.lineTo(-6.6, 0); S.add(f.weiss, new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: nah ? 10 : 4 }).translate(0, Y1, 19.7)); }
    // Chorstufen mit Altar, Täfelung an der Orgelempore
    kasten(-1.2, 3.7, Y1, Y1 + 0.17, 20.4, 31.7, f.sandstein); kasten(-0.7, 3.7, Y1 + 0.17, Y1 + 0.34, 20.4, 31.7, f.sandstein); optik(() => kasten(-0.68, 3.7, Y1 + 0.34, Y1 + 0.35, 20.42, 31.7, f.marmorhell));
    for (const [n, x, z, r, ...a] of [['hochaltar', 3.1, 26, 3], ['altar', 0.6, 26, 3], ['heiliger', 3.2, 21, 3, 1], ['heiliger', 3.2, 31.2, 3, 0]]) stelle({ T, S, g, ctx, nah }, n, x, Y1 + 0.34, z, r, a);
    if (stufe < 2) optik(() => { kasten(-26.16, -25.84, Y2 + 0.95, Y2 + 1.02, 21.85, 31.65, f.nussbaum); if (nah) for (let z = 22.4; z < 31.5; z += 1.02) kasten(-25.9, -25.86, Y2 + 0.12, Y2 + 0.85, z - 0.42, z + 0.42, f.eiche); });
    if (nah) { gewoelbe(T, S, optik); keller_(T, S, optik); }
    if (stufe < 2) optik(() => { boegen(T, S); fenster(T, S, g, ctx); });
    S.drin = false;
  },
});

/** Kreuzrippengewölbe der Kirche: sechs Joche im Schiff, zwei im Schwesternchor. Nur Optik, die Decke darüber hält. */
function gewoelbe(T, S, optik) {
  const joch = (x0, x1, z0, z1) => {
    const n = 10, unten = Y1 + 4.4, hoch = 2.95, sp = (t) => 1 - Math.pow(Math.abs(t), 1.75), h = (u, v) => unten + hoch * Math.max(sp(u), sp(v)), P = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1; return [(x0 + x1) / 2 + u * (x1 - x0) / 2, h(u, v), (z0 + z1) / 2 + v * (z1 - z0) / 2]; }, pos = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pos.push(...P(i, j), ...P(i + 1, j), ...P(i + 1, j + 1), ...P(i, j), ...P(i + 1, j + 1), ...P(i, j + 1)); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.computeVertexNormals(); S.add(GEWOELBE, G);
    const rippe = (f, dick) => { const K = new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new T.Vector3(...f(i / 6 - 1)))); S.add(RIPPE, new T.TubeGeometry(K, 16, dick, 5)); }, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    rippe(t => [mx + t * hx, unten + hoch * sp(t) - 0.05, mz + t * hz], 0.09); rippe(t => [mx + t * hx, unten + hoch * sp(t) - 0.05, mz - t * hz], 0.09); rippe(t => [x0, unten + hoch * sp(t) - 0.05, mz + t * hz], 0.12); S.add(F.gold, new T.CylinderGeometry(0.32, 0.22, 0.16, 12).translate(mx, unten + hoch - 0.12, mz));
    for (const x of [x0, x1]) for (const z of [z0, z1]) { const dz = z === z0 ? 0.12 : -0.12; S.add(F.sandstein, new T.CylinderGeometry(0.13, 0.13, 4.4, 8).translate(x, Y1 + 2.2, z + dz)); S.add(F.sandstein, new T.CylinderGeometry(0.3, 0.14, 0.4, 8).translate(x, unten - 0.1, z + dz)); }
  };
  optik(() => { for (let i = 0; i < 6; i++) { const x0 = -32 + i * 6; if (i) joch(x0, x0 + 6 - (i === 5 ? 0.3 : 0), 20.3, 31.7); } joch(-7.7, -2, 12.8, 19.7); joch(-2, 3.7, 12.8, 19.7); });
}
/** Gurtbögen in Krypta und Weinkeller. */
function keller_(T, S, optik) {
  const gurt = (x, z, w, quer) => { const s = new T.Shape(), h = 3.28; s.moveTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 2.2); s.quadraticCurveTo(w / 2, 3.05, 0, 3.05); s.quadraticCurveTo(-w / 2, 3.05, -w / 2, 2.2); S.setz(F.sandstein, new T.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.2), [x, Y0, z], [0, quer ? Math.PI / 2 : 0, 0]); };
  optik(() => { for (const x of [-29, -25, -21]) for (const [z, w] of [[22.9, 2.2], [26, 4], [29.1, 2.2]]) gurt(x, z, w, true); for (const z of [-3, 0, 3]) gurt(-19.4, z, 6.4, false); });
}
/** Rundbögen in den Arkaden des Kreuzgangs: Zwickel in den oberen Ecken. */
function boegen(T, S) {
  const zwickel = (x, z, b, quer) => { for (const v of [-1, 1]) { const s = new T.Shape(), r = b / 2; s.moveTo(v * r, 0); s.lineTo(v * r, -r * 0.9); s.quadraticCurveTo(v * r * 0.95, -0.02, 0, 0); S.setz(F.sandstein, new T.ExtrudeGeometry(v > 0 ? s : new T.Shape(s.getPoints(8).reverse()), { depth: 0.4, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.2), [x, Y1 + 2.95, z], [0, quer ? Math.PI / 2 : 0, 0]); } };
  for (const [, x, z, b] of bogen(0)) { const quer = Math.abs(x + 14) < 0.1 || Math.abs(x - 17) < 0.1; const a = x < 0 && quer || z < -10 && !quer ? -0.12 : 0.12; /* Mitte der Wand */ zwickel(quer ? x + a : x, quer ? z : z + a, b, quer); }
}
/** Bleiglas und Spitzbögen der Kirchenfenster. */
function fenster(T, S, g, ctx) {
  const l = [...HOCH.map(x => [x, 32.0, 0]), [-29, 32, 0], [4, 23.4, 1], [4, 28.6, 1], [-32, 23.2, 1], [-32, 28.8, 1]];
  l.forEach(([x, z, quer], i) => {
    const b = quer && x < 0 ? 1.4 : 1.5, aus = x === -32 && quer ? -1 : 1, m = ctx.nurKollision ? null : kirchenfenster(i), dreh = quer ? Math.PI / 2 : 0, an = (v) => quer ? [x + aus * v, z] : [x, z + v];
    if (m) { const [px, pz] = an(-0.24), q = new T.Mesh(new T.PlaneGeometry(b, 3.2).rotateY(dreh).translate(px, Y2 + 1.7, pz), m); q.userData.optik = true; g.add(q); }
    for (const v of [0.02, -0.22]) for (const s of [-1, 1]) { const f = new T.Shape(), r = b / 2 + 0.02; f.moveTo(s * r, 0.02); f.lineTo(s * r, -1.1); f.quadraticCurveTo(s * r * 0.85, -0.4, 0, 0.02); const [px, pz] = an(v); S.setz(F.sandstein, new T.ExtrudeGeometry(s > 0 ? f : new T.Shape(f.getPoints(8).reverse()), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), [px, Y2 + 3.3, pz], [0, dreh, 0]); }
  });
}
