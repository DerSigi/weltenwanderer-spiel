// Festzelt auf der Theresienwiese, München: Bierhalle mit Musikbühne in der Mitte und umlaufender Galerie, im Westen Küche und
// Schänke, im Osten Büro und Sanitätswache. x −28…28, z −11…11; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const HALLE = [-18, -11, 18, 11], zelt = { w: F.creme, boden: F.parketthell, decke: F.lackweiss, p: F.eiche, leiste: F.teppichblau, stuck: false }, kahl = { w: F.lackweiss, boden: F.fliese, leiste: F.eiche, stuck: false };

export const wiesn = (ctx) => bauwerk(ctx, {
  name: 'Festzelt', plan: 1810, farbe: F.cremestoff, zier: F.teppichblau, dach: F.dach, tuer: 'edel', bruestung: 0.95, fenster: { b: 1.4, y0: 1, y1: 2.6, abstand: 3.6 },
  etagen: [
    { h: 3.4, raeume: [
        { n: 'Bierhalle', r: HALLE, ...zelt }, { n: 'Küche', r: [-28, -11, -18, 0], ...kahl, art: 'kueche' }, { n: 'Schänke', r: [-28, 0, -18, 11], ...zelt },
        { n: 'Festbüro', r: [18, -11, 28, 0], ...zelt, art: 'buero', menge: 0.7 }, { n: 'Sanitätswache', r: [18, 0, 28, 11], ...kahl, w: F.mint, art: 'kranken', menge: 0.5 },
      ],
      oeff: [
        ['g', -10, -11], ['g', 10, -11], ['d', 0, -11], ['g', 0, 11], ['d', -12, 11], ['d', 12, 11],
        ['b', -18, -7, 2], ['t', -18, 8], ['t', -23, 0], ['t', 18, -8], ['b', 18, 7, 2], ['t', 23, 0],
        ['t', -28, -6], ['t', -28, 6], ['t', -23, -11], ['d', -23, 11], ['t', 28, -6], ['t', 28, 6], ['t', 23, -11], ['d', 23, 11],
      ],
      ding: [
        ...[-12.5, -8.5, 8.5, 12.5].flatMap(x => [['kantinentisch', x, -7, 0], ['kantinentisch', x, -3, 0], ['kantinentisch', x, 3, 0], ['kantinentisch', x, 7, 0]]),
        ['kantinentisch', -3, -7, 0], ['kantinentisch', 3, -7, 0], ['kantinentisch', -3, 7, 0], ['kantinentisch', 3, 7, 0],
        ['tresen', -21, 4.5, 1, 5, F.eiche], ['kisten', -26.6, 9.4, 0], ['tafelschild', -18.15, 3, 3, 'AUSSCHANK', 2.4, 0.45, { grund: '#2c3f63', schrift: '#f2ead2' }],
      ] },
    { h: 3.4, raeume: [
        { n: 'Galerie', r: [[-18, -11, 18, -6], [-18, 6, 18, 11], [-18, -6, -12, 6], [12, -6, 18, 6]], ...zelt }, { n: 'Bierhalle oben', r: [-12, -6, 12, 6], luft: true, ...zelt },
        { n: 'Vorratsboden', r: [-28, -11, -18, 11], ...zelt, boden: F.eiche, art: 'lager', menge: 0.8 }, { n: 'Kapellenzimmer', r: [18, -11, 28, 11], ...zelt, art: 'salon', menge: 0.6 },
      ],
      oeff: [['t', -18, -8.5], ['t', -18, 8.5], ['t', 18, -8.5], ['t', 18, 8.5]],
      ding: [...[-11, -5, 1, 7].flatMap(x => [['kantinentisch', x, -8.4, 0], ['kantinentisch', x, 8.4, 0]])] },
  ],
  treppen: [{ r: [-17.6, -4.6, -16, 0.6], ri: 'n', von: 0, nach: 1, art: 'holz' }, { r: [16, -0.6, 17.6, 4.6], ri: 's', von: 0, nach: 1, art: 'holz' }],
  extra({ T, S, kasten, optik, nah, stufe, F: f }) {
    const y = 0.12;
    S.drin = true;
    // Musikbühne: 40 cm hoch, zu Fuß begehbar, mit Pfosten und Baldachin
    kasten(-4.2, 4.2, y, y + 0.4, -2.6, 2.6, f.eiche);
    for (const x of [-4, 4]) for (const z of [-2.4, 2.4]) kasten(x - 0.1, x + 0.1, y + 0.4, y + 3.6, z - 0.1, z + 0.1, f.lackweiss);
    optik(() => {
      for (let i = 0; i < 14; i++) kasten(-4.2 + i * 0.6, -3.6 + i * 0.6, y + 3.6, y + 3.75, -2.6, 2.6, i % 2 ? f.lackweiss : f.teppichblau);
      for (const [x, z] of [[-2.2, -0.8], [0, 0.9], [2.2, -0.6]]) { S.add(f.messing, new T.CylinderGeometry(0.32, 0.12, 0.6, 12).translate(x, y + 1.5, z)); kasten(x - 0.02, x + 0.02, y + 0.4, y + 1.3, z - 0.02, z + 0.02, f.stahl); }
      S.add(f.teppichrot, new T.CylinderGeometry(0.55, 0.55, 0.45, 18).rotateX(Math.PI / 2).translate(0, y + 1, -1.6));
    });
    // Fässer an der Schänke (Deckung)
    for (const [x, z, n] of [[-26.5, 2, 2], [-26.5, 4, 1], [-24.5, 9.4, 2], [-26, -9, 1]]) for (let k = 0; k < n; k++) {
      S.add(f.eiche, new T.CylinderGeometry(0.55, 0.55, 0.95, 16).translate(x, y + 0.48 + k * 0.95, z));
      optik(() => { for (const v of [0.15, 0.8]) S.add(f.stahl, new T.CylinderGeometry(0.575, 0.575, 0.06, 16).translate(x, y + v + k * 0.95, z)); });
    }
    S.drin = false;
    // Girlanden in Weiß und Blau, Lampions und das Schild über dem Haupteingang
    if (stufe < 2) optik(() => {
      S.drin = true;
      for (const z of [-4, 0, 4]) for (let i = 0; i < 30; i++) { const x = -11.6 + i * 0.8, h = 6.2 - Math.sin((i % 10) / 10 * Math.PI) * 0.45; kasten(x - 0.36, x + 0.36, y + h, y + h + 0.12, z - 0.05, z + 0.05, i % 2 ? f.lackweiss : f.teppichblau); if (i % 5 === 0) S.add(f.leuchte, new T.SphereGeometry(0.16, 8, 6).translate(x, y + h - 0.2, z)); }
      S.drin = false;
      for (const z of [-11.12, 11.12]) for (let i = 0; i < 56; i++) kasten(-28 + i, -27 + i, y + 6.45, y + 6.75, z - 0.03, z + 0.03, i % 2 ? f.teppichblau : f.lackweiss);
    });
    // Zeltdach: zwei schräge Bahnen in Weiß und Blau, dazu die Giebel
    const D = y + 6.8, H = 4.6, B = 11.4, L = Math.hypot(B, H), w = Math.atan2(H, B);
    for (const s of [-1, 1]) for (let i = 0; i < 28; i++) S.setz(i % 2 ? f.teppichblau : f.lackweiss, new T.BoxGeometry(2.02, 0.16, L), [-27 + i * 2, D + 0.95 + H / 2, s * B / 2], [s * w, 0, 0]);
    for (const x of [-27.9, 27.9]) { const G = new T.Shape(); G.moveTo(-B, 0); G.lineTo(0, H); G.lineTo(B, 0); S.setz(f.cremestoff, new T.ExtrudeGeometry(G, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1), [x, D + 0.95, 0], [0, Math.PI / 2, 0]); }
    if (nah) optik(() => { kasten(-28.2, 28.2, D + 0.95 + H, D + 1.12 + H, -0.2, 0.2, f.gold); for (const x of [-26, -13, 0, 13, 26]) { kasten(x - 0.04, x + 0.04, D + H + 0.95, D + H + 2.6, -0.04, 0.04, f.stahl); kasten(x + 0.04, x + 1, D + H + 2.1, D + H + 2.6, -0.02, 0.02, f.teppichblau); } });
  },
});
