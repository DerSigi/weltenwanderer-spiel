// Burg Himeji in Japan: dreigeschossiger Hauptturm mit geschwungenen Ziegeldächern, seitlich Vorratshaus (West) und
// Dojo (Ost). x −28…28, z −11…11; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H = 3.6, TURM = [-12, -11, 12, 11];
const holz = { w: F.lackweiss, boden: F.parkett, decke: F.eiche, p: F.nussbaum, leiste: F.nussbaum, stuck: false }, matte = { ...holz, boden: F.polster };

export const himeji = (ctx) => bauwerk(ctx, {
  name: 'Burg Himeji', plan: 1609, farbe: F.weiss, zier: F.schiefer, dach: F.schiefer, tuer: 'edeldunkel', haustuer: 'edeldunkel', bruestung: 0.95, fenster: { b: 1.1, y0: 1, y1: 2.3, abstand: 3, gitter: true }, band: false,
  etagen: [
    { h: H, raeume: [
        { n: 'Große Halle', r: [-12, -11, 12, 3], ...holz }, { n: 'Eingang', r: [-12, 3, 12, 11], ...holz, boden: F.estrich }, { n: 'Vorratshaus', r: [-28, -7, -12, 7], ...holz, art: 'lager', menge: 0.7 }, { n: 'Dojo', r: [12, -7, 28, 7], ...matte },
      ],
      oeff: [
        ['d', 0, 11], ['t', -8, 11], ['t', 8, 11], ['d', 0, -11], ['b', -6, 3, 2.6], ['b', 6, 3, 2.6], ['b', -12, 0, 2.2], ['t', -12, 5], ['b', 12, 0, 2.2], ['t', 12, 5],
        ['d', -28, 0], ['t', -20, -7], ['t', -20, 7], ['d', 28, 0], ['t', 20, -7], ['t', 20, 7],
      ],
      ding: [
        ['statue', -10.4, 9.6, 0, 1, 1.2], ['statue', 10.4, 9.6, 0, 2, 1.2], ['shoji', -3, -5, 0], ['shoji', 4, -1, 1], ['couchtisch', -7, -7, 0], ['couchtisch', 7, -7, 0], ['couchtisch', 7, 0, 0],
        ['waffenschrank', 17, -6.4, 0], ['waffenschrank', 23, -6.4, 0], ['bank', 23.5, 5.6, 2], ['kisten', -26.6, -5.6, 0], ['hochkisten', -14.2, -5.8, 0],
      ] },
    { h: H, raeume: [
        { n: 'Zweites Geschoss', r: TURM, ...holz },
      ],
      oeff: [['d', -12, 0], ['d', 12, 0], ['o', 0, 11, 2.6], ['o', 0, -11, 2.6]],
      ding: [['shoji', -4, 2, 0], ['shoji', 4, -2, 0], ['shoji', 0, 0, 1], ['couchtisch', -7, -7, 0], ['couchtisch', 7, 7, 0], ['waffenschrank', 8, -10.4, 0], ['hochkisten', -10.4, 9.6, 0]] },
    { h: H, raeume: [
        { n: 'Fürstengemach', r: [-8, -7, 8, 7], ...matte },
      ],
      oeff: [['t', -8, -4.5], ['t', 8, 4.5], ['d', 0, 7], ['d', 0, -7]],
      ding: [['shoji', 0, -4, 0], ['couchtisch', 0, -1.5, 0], ['statue', -6.6, -5.6, 0, 0, 1], ['statue', 6.6, -5.6, 0, 1, 1]] },
  ],
  treppen: [
    { r: [-11.6, -8.3, -10, -2.9], ri: 'n', von: 0, nach: 1, art: 'holz' }, { r: [10, -8.3, 11.6, -2.9], ri: 'n', von: 0, nach: 1, art: 'holz' },
    { r: [-7.6, -2.7, -6, 2.7], ri: 's', von: 1, nach: 2, art: 'holz' }, { r: [6, -2.7, 7.6, 2.7], ri: 'n', von: 1, nach: 2, art: 'holz' },
  ],
  extra({ T, S, kasten, optik, nah, stufe, F: f }) {
    const y = 0.12;
    // Geschwungene Ziegeldächer: schräge Schürzen ringsum, an den Ecken mit hochgezogenen Spitzen
    const dach = (x0, x1, z0, z1, h, weit) => {
      const t = 0.55, l = Math.hypot(weit, weit * t), w = Math.atan(t);
      for (const s of [-1, 1]) {
        S.setz(f.schiefer, new T.BoxGeometry(x1 - x0 + weit * 1.2, 0.16, l), [(x0 + x1) / 2, h - weit * t / 2, (s > 0 ? z1 : z0) + s * weit / 2], [s * w, 0, 0]);
        S.setz(f.schiefer, new T.BoxGeometry(l, 0.16, z1 - z0 + weit * 1.2), [(s > 0 ? x1 : x0) + s * weit / 2, h - weit * t / 2, (z0 + z1) / 2], [0, 0, -s * w]);
      }
      if (stufe < 2) optik(() => { for (const x of [x0 - weit * 0.7, x1 + weit * 0.7]) for (const z of [z0 - weit * 0.7, z1 + weit * 0.7]) S.add(f.gold, new T.SphereGeometry(0.2, 8, 6).translate(x, h - weit * t * 0.55, z)); });
    };
    dach(-12, 12, -11, 11, y + H - 0.1, 1.6); /* bündig mit der Schwelle der Türen darüber */ dach(-12, 12, -11, 11, y + 2 * H + 0.1, 1.8); dach(-8, 8, -7, 7, y + 3 * H + 0.2, 1.8);
    dach(-28, -13.8, -7, 7, y + H + 0.3, 1.2); dach(13.8, 28, -7, 7, y + H + 0.3, 1.2);
    // Firstgiebel auf dem obersten Dach mit zwei goldenen Fischen
    const D = y + 3 * H;
    for (const s of [-1, 1]) S.setz(f.schiefer, new T.BoxGeometry(13, 0.18, 4.2), [0, D + 1.75, s * 1.75], [s * 0.6, 0, 0]);
    for (const x of [-6.3, 6.3]) { const G = new T.Shape(); G.moveTo(-3.4, 0); G.lineTo(0, 2.3); G.lineTo(3.4, 0); S.setz(f.weiss, new T.ExtrudeGeometry(G, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1), [x, D + 0.6, 0], [0, Math.PI / 2, 0]); }
    if (stufe < 2) optik(() => { for (const s of [-1, 1]) S.setz(f.gold, new T.ConeGeometry(0.3, 1.2, 6), [s * 6.2, D + 3.55, 0], [0, 0, s * 0.6]); });
    // Steinsockel ringsum
    for (const [a, b, c, d] of [[-12.5, -9.1, 11.07, 11.55], [-6.9, -1.5, 11.07, 11.55], [1.5, 6.9, 11.07, 11.55], [9.1, 12.5, 11.07, 11.55], [-12.5, -1.5, -11.55, -11.07], [1.5, 12.5, -11.55, -11.07]]) kasten(a, b, -0.3, y + 0.4, c, d, f.granit);
    // Pfeiler in der großen Halle
    S.drin = true;
    for (const x of [-6, 0, 6]) for (const z of [-8, -2.5]) kasten(x - 0.25, x + 0.25, y, y + H - 0.3, z - 0.25, z + 0.25, f.mahagoni);
    S.drin = false;
  },
});
