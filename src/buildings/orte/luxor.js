// Tempel von Luxor in Ägypten: Säulenhalle mit Obergaden und Galerien, seitlich Schatzkammer, Priesterräume, Grabkammer und
// Werkstatt der Ausgräber, begehbares Dach. x −26…26, z −13…13; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H = 4.4, HALLE = [-14, -13, 14, 13];
const stein = { w: F.sandstein, boden: F.pflaster, decke: F.sandstein, leiste: F.teppichgold, f: 0, stuck: false, licht: null }, kammer = { w: F.sandstein, boden: F.estrich, decke: F.sandstein, p: F.lederrot, leiste: F.teppichblau, stuck: false };

export const luxor = (ctx) => bauwerk(ctx, {
  name: 'Tempel von Luxor', plan: 1400, farbe: F.sandstein, zier: F.kalkstein, dach: F.sandstein, tuer: 'edeldunkel', haustuer: 'edeldunkel', bruestung: 1.1, fenster: { b: 1, y0: 1.2, y1: 2.6, abstand: 4.5, gitter: true },
  etagen: [
    { h: H, raeume: [
        { n: 'Säulenhalle', r: HALLE, ...stein }, { n: 'Schatzkammer', r: [-26, -13, -14, 0], ...kammer }, { n: 'Priesterräume', r: [-26, 0, -14, 13], ...kammer, art: 'lager', menge: 0.5 },
        { n: 'Grabkammer', r: [14, -13, 26, 0], ...kammer }, { n: 'Grabungslager', r: [14, 0, 26, 13], ...kammer, art: 'lager', menge: 0.6 },
      ],
      oeff: [
        ['o', -7, 13, 4], ['o', 0, 13, 4], ['o', 7, 13, 4], ['b', -7, -13, 3], ['b', 7, -13, 3],
        ['b', -14, -8, 2.6], ['b', -14, 8, 2.6], ['b', 14, -8, 2.6], ['b', 14, 8, 2.6], ['t', -20, 0], ['t', 20, 0],
        ['b', -26, -7, 2.4], ['t', -26, 7], ['b', 26, -7, 2.4], ['t', 26, 7], ['t', -20, -13], ['t', -20, 13], ['t', 20, -13], ['t', 20, 13],
      ],
      ding: [
        ['goldstapel', -23, -10, 0, 5], ['goldstapel', -23, -3, 0, 3], ['goldstapel', -17.6, -10.4, 1, 4], ['statue', -24.6, -2, 1, 2, 1.2], ['statue', -15.6, -3.2, 3, 0, 1.2],
        ['statue', 24.6, -4, 3, 1, 1.3], ['statue', 24.6, -10.4, 3, 2, 1.3], ['kisten', 16, 2.4, 0], ['hochkisten', 24, 10.6, 0], ['schreibtisch', 18, 10.8, 2],
        ['statue', -12.4, -11.2, 0, 1, 1.6], ['statue', 12.4, -11.2, 0, 2, 1.6], ['sandsack', -3, 6, 0], ['sandsack', 4, -5, 0], ['kisten', 9, 7.6, 0], ['hochkisten', -10, -4, 0],
      ] },
    { h: 4, raeume: [
        { n: 'Säulenhalle oben', r: [-10, -9, 10, 9], luft: true, ...stein }, { n: 'Galerien', r: [[-14, -13, 14, -9], [-14, 9, 14, 13], [-14, -9, -10, 9], [10, -9, 14, 9]], ...stein, f: 4.5 },
        { n: 'Sonnenkapelle West', r: [-26, -13, -14, 13], ...kammer, art: 'kabinett', menge: 0.5 }, { n: 'Sonnenkapelle Ost', r: [14, -13, 26, 13], ...kammer, art: 'kabinett', menge: 0.5 },
      ],
      oeff: [['b', -14, -11, 2], ['b', -14, 11, 2], ['b', 14, -11, 2], ['b', 14, 11, 2], ['o', -20, 13, 3], ['o', 20, 13, 3]],
      ding: [] },
  ],
  treppen: [
    { r: [-13.6, -3.3, -11.8, 3.3], ri: 'n', von: 0, nach: 1, art: 'stein' }, { r: [11.8, -3.3, 13.6, 3.3], ri: 's', von: 0, nach: 1, art: 'stein' },
    { r: [-25.6, -3.1, -23.8, 3.3], ri: 's', von: 1, nach: 2, art: 'stein' }, { r: [23.8, -3.3, 25.6, 3.1], ri: 'n', von: 1, nach: 2, art: 'stein' },
  ],
  extra({ T, S, kasten, optik, nah, stufe, F: f }) {
    const y = 0.12, D = y + H + 4;
    S.drin = true;
    // Papyrussäulen der Halle: zwei Reihen beiderseits des Mittelgangs, dazu je eine zweite außen
    for (const x of [-8, -4, 4, 8]) for (const z of [-9, -5.4, -1.8, 1.8, 5.4, 9]) {
      const h = Math.abs(x) < 5 ? H + 3.7 : H;
      S.add(f.sandstein, new T.CylinderGeometry(0.55, 0.68, h, nah ? 18 : 10).translate(x, y + h / 2, z));
      optik(() => {
        S.add(f.kalkstein, new T.CylinderGeometry(0.85, 0.55, 0.5, nah ? 18 : 10).translate(x, y + h - 0.25, z));
        for (const [v, c] of [[0.5, f.teppichblau], [0.72, f.teppichgold], [0.94, f.lederrot]]) S.add(c, new T.CylinderGeometry(0.69, 0.69, 0.16, nah ? 18 : 10).translate(x, y + v, z));
      });
    }
    // Sarkophag in der Grabkammer
    kasten(18, 22, y, y + 0.35, -8, -4.6, f.granit); kasten(18.6, 21.4, y + 0.35, y + 1.25, -7.4, -5.2, f.gold);
    optik(() => { for (let i = 0; i < 6; i++) kasten(18.7 + i * 0.5, 18.9 + i * 0.5, y + 1.25, y + 1.33, -7.35, -5.25, f.teppichblau); S.add(f.gold, new T.SphereGeometry(0.34, 12, 9).translate(18.9, y + 1.45, -6.3)); });
    // Fackeln
    if (stufe < 2) optik(() => { for (const x of [-13.7, 13.7]) for (const z of [-6, 6]) { kasten(x - 0.08, x + 0.08, y + 2.1, y + 2.7, z - 0.08, z + 0.08, f.nussbaum); S.add(f.leuchte, new T.ConeGeometry(0.17, 0.5, 8).translate(x, y + 2.95, z)); } });
    S.drin = false;
    // Balkone vor den Sonnenkapellen: Die Öffnungen führten sonst ins Leere. Über die Brüstung kann man in den Vorhof springen
    for (const x of [-20, 20]) { const b = y + H; kasten(x - 2.2, x + 2.2, b - 0.3, b, 13, 15.2, f.sandstein); kasten(x - 2.2, x + 2.2, b, b + 0.9, 15, 15.2, f.sandstein); for (const s of [-1, 1]) kasten(x + s * 2.1 - 0.1, x + s * 2.1 + 0.1, b, b + 0.9, 13.06, 15, f.sandstein); for (const s of [-1.6, 1.6]) kasten(x + s - 0.2, x + s + 0.2, b - 1, b - 0.3, 13.06, 14.2, f.kalkstein); }
    // Gesims (Hohlkehle) um das Dach
    for (const [a, b, c, d] of [[-26.6, 26.6, -13.6, -13.1], [-26.6, 26.6, 13.1, 13.6], [-26.6, -26.1, -13.1, 13.1], [26.1, 26.6, -13.1, 13.1]]) kasten(a, b, D + 0.7, D + 1.25, c, d, f.kalkstein);
  },
});
