// Weißes Haus: Residenz mit drei Etagen, Säulenhallen im Norden und Süden, Kolonnade und Westflügel mit Oval Office.
// Raumfolge nach dem Vorbild, Maße und Türen fürs Spiel angepasst. Residenz x −10…34, Westflügel x −50…−24; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const M = 12, v = (r) => [r[0] + M, r[1], r[2] + M, r[3]]; // Residenz in eigenen Koordinaten um ihre Mitte
const res = (l) => l.map(r => ({ ...r, r: v(r.r) })), off = (l) => l.map(([a, x, z, ...m]) => [a, x + M, z, ...m]), dinge = (l) => l.map(([n, x, z, ...m]) => [n, x + M, z, ...m]);
const flur = { boden: F.marmorhell, w: F.weiss, licht: 'kron', f: 0 }, H1 = 4.12, H2 = 8.52;

export const weisseshaus = (ctx) => bauwerk(ctx, {
  name: 'Weißes Haus', plan: 1600, haustuer: 'edeldunkel', farbe: F.weiss, zier: F.weiss, dach: F.dach, bruestung: 1.05, fenster: { b: 1.35, y0: 0.7, y1: 3.0, abstand: 3.3 },
  etagen: [
    { h: 4, fenster: { y0: 0.95, y1: 2.6 },
      raeume: [
        ...res([
          { n: 'Gewölbegang', r: [-22, -3, 22, 1], ...flur, boden: F.marmorrot, w: F.creme, stuck: true },
          { n: 'Porzellanzimmer', r: [-22, 1, -14, 12], w: F.rot, boden: F.parkett, p: F.weiss, art: 'salon', vorhang: F.samtrot, licht: 'kron' }, { n: 'Kartenzimmer', r: [-14, 1, -5, 12], w: F.creme, p: F.eiche, art: 'buero', menge: 0.7, vorhang: F.teppichgruen },
          { n: 'Diplomatenempfang', r: [-5, 1, 5, 12], oval: 0.4, f: 2.3, w: F.gelb, p: F.weiss, licht: 'kron', vorhang: F.polster }, { n: 'Silberzimmer', r: [5, 1, 13, 12], w: F.mint, p: F.weiss, art: 'salon', licht: 'kron', vorhang: F.vorhang }, { n: 'Bibliothek', r: [13, 1, 22, 12], w: F.gruen, p: F.mahagoni, leiste: F.mahagoni, art: 'bibliothek', f: 3.3 },
          { n: 'Hauptküche', r: [-22, -12, -11, -3], w: F.weiss, boden: F.fliese, art: 'kueche', menge: 1.1 }, { n: 'Treppe West', r: [-11, -12, -6, -3], boden: F.marmorhell, w: F.creme, f: 0 },
          { n: 'Nordhalle', r: [-6, -12, 6, -3], boden: F.marmorhell, w: F.creme, licht: 'kron' }, { n: 'Treppe Ost', r: [6, -12, 11, -3], boden: F.marmorhell, w: F.creme, f: 0 }, { n: 'Lager', r: [11, -12, 22, -3], w: F.grau, boden: F.estrich, art: 'lager', stuck: false },
        ]),
        { n: 'Presseraum', r: [-24, -9, -10, -3], w: F.blau, boden: F.teppichgrau, p: F.weiss }, { n: 'Kolonnade', r: [-24, -3, -10, 1], w: F.weiss, boden: F.kalkstein, licht: 'feld', f: 0 },
        { n: 'Flur Westflügel', r: [-50, -2, -24, 1], w: F.creme, p: F.weiss, boden: F.teppichblau, licht: 'feld' }, { n: 'Sekretariat', r: [-34, 1, -24, 4], w: F.creme, p: F.weiss, boden: F.parkett, f: 0 },
        { n: 'Oval Office', r: [-34, 4, -24, 14], oval: 0.45, w: F.creme, p: F.weiss, boden: F.parketthell, licht: 'feld', vorhang: F.vorhang, f: 1.9 },
        { n: 'Kabinettssaal', r: [-42, 1, -34, 14], w: F.creme, p: F.weiss, boden: F.teppichrot, licht: 'kron', art: 'kabinett', menge: 0.6, vorhang: F.samtrot },
        { n: 'Stabschef', r: [-50, 1, -42, 8], w: F.gruen, p: F.weiss, art: 'buero', menge: 0.8 }, { n: 'Vizepräsident', r: [-50, 8, -42, 14], w: F.blau, p: F.weiss, art: 'buero', menge: 0.8 },
        { n: 'Roosevelt-Zimmer', r: [-50, -10, -41, -2], w: F.creme, p: F.weiss, licht: 'kron', art: 'kabinett', menge: 0.4 }, { n: 'Empfang', r: [-41, -10, -32, -2], w: F.gelb, p: F.weiss, boden: F.marmorhell, art: 'flur', menge: 0.5 }, { n: 'Lagezentrum', r: [-32, -10, -24, -2], w: F.petrol, boden: F.teppichgrau, f: 0 },
      ],
      oeff: [
        ...off([['d', 22, -1], ['d', 0, 12], ['d', 0, -12], ['t', -22, -10.4], ['t', 22, 6.5], ['t', 18, -12], ['t', -18, 12],
          ['t', -18, 1], ['t', -9.5, 1], ['d', 0, 1], ['t', 9, 1], ['t', 17.5, 1], ['t', -16.5, -3], ['b', -8.5, -3, 2.2], ['b', 0, -3], ['b', 8.5, -3, 2.2], ['t', 16.5, -3], ['l', -14, 6.5], ['t', -5, 6.5], ['t', 5, 6.5], ['t', 13, 7], ['l', -11, -11, 1.5], ['t', 11, -11.05]]),
        ['d', -10, -1], ['t', -17, -3], ['d', -12.5, -3], ['t', -20, -9], ['o', -21.4, 1, 3, { y1: 3.1 }], ['o', -17, 1, 3, { y1: 3.1 }], ['o', -12.6, 1, 3, { y1: 3.1 }], ['o', -14, -9, 1.6, { y0: 0.7, y1: 2.5 }],
        ['d', -24, -0.5], ['b', -29, 1, 2.4], ['t', -29, 4], ['t', -24, 9], ['t', -34, 9], ['d', -38, 1], ['t', -46, 1], ['t', -46, 8], ['t', -42, 11], ['d', -50, -0.5], ['t', -38, 14], ['b', -36.5, -2], ['d', -36.5, -10], ['t', -41, -6], ['t', -45.5, -2], ['t', -28, -2], ['l', -32, -6], ['t', -24, -7],
      ],
      ding: [
        ...dinge([['teppich', 0, 6.5, 0, 6.5, 7, F.teppichblau, F.teppichgold, true], ['sofa', -2.6, 6.5, 1], ['sessel', 2.8, 4.6, 3], ['fahne', 2.4, 11.2, 0], ['klavier', -10, 9, 2], ['tafel', -9.5, 5, 0, 3, 1.4], ['couchtisch', -18.5, 6, 1], ['sofa', -20.6, 6, 1, F.lederrot], ['vitrine', 9, 6.6, 1, 2.2], ['sofa', 17.5, 7.5, 2, F.leder], ['couchtisch', 17.5, 6, 0], ['kamin', 13.8, 3.4, 1, 4],
          ['arbeitsplatte', -16.5, -7.5, 0], ['arbeitsplatte', -16.5, -6.7, 2], ['herd', -14, -11.3, 0], ['bild', -13, -2.85, 0, 1], ['bild', 4, 0.85, 2, 2], ['bild', 13.5, -2.85, 0, 3], ['bild', -14, 0.85, 2, 5], ['bueste', 5, -11.2, 0], ['bueste', -5, -11.2, 0], ['kisten', 16, -8, 0], ['hochkisten', 14.4, -6.6, 0], ['detektor', 0, -9.5, 0]]),
        ['redepult', -22.6, -6, 1], ['fahne', -23.2, -7.6, 0], ['fahne', -23.2, -4.5, 0, 'x'], ['stuhlreihe', -20, -6, 3, 3], ['stuhlreihe', -18.6, -6, 3, 3], ['kamera', -12, -7.6, 3], ['kamera', -11.6, -5.2, 3], ['schirmwand', -17.5, -8.85, 0, 2, 1],
        ['praesidententisch', -29, 11.6, 2], ['teppich', -29, 8.6, 0, 6.4, 7.2, F.teppichgold, F.cremestoff, true], ['sofa', -30.6, 7.6, 1, F.cremestoff], ['sofa', -27.4, 7.6, 3, F.cremestoff], ['couchtisch', -29, 7.6, 1], ['fahne', -31, 12.9, 0], ['fahne', -27.2, 12.9, 0, 'x'], ['bild', -33.75, 7, 1, 1], ['bild', -24.25, 6.6, 3, 4],
        ['tafel', -38, 8, 1, 7.5, 1.7], ['bild', -41.85, 5, 1, 2], ['tafel', -45.6, -6.6, 0, 4.6, 1.6], ['bild', -45.5, -9.7, 0, 6, 1.8, 1.2], ['fahne', -49.2, -9.2, 0],
        ['tafel', -28, -6, 1, 4.2, 1.5, false, F.dunkel], ['schirmwand', -28, -9.85, 0, 5, 2], ['pult', -30.4, -3, 2], ['schreibtisch', -26.2, 2, 0], ['akten', -32.9, 3.4, 2], ['tresen', -34.6, -6.6, 3, 2.4], ['sessel', -39.9, -3.2, 1], ['tafelschild', -36.5, -2.15, 2, 'WESTFLÜGEL', 2.2, 0.36],
      ] },
    { h: 4.4, fenster: { b: 1.5, y0: 0.35, y1: 3.35, giebel: 'spitz' },
      raeume: res([
        { n: 'Eingangshalle', r: [-6, -12, 6, -3], ...flur, f: 3.3 }, { n: 'Querhalle', r: [-13, -3, 11, 1], ...flur }, { n: 'Ostsaal', r: [11, -12, 22, 12], w: F.weiss, boden: F.parketthell, p: F.lackweiss, licht: 'kron', vorhang: F.vorhang, zu: [2.8, -3.2] },
        { n: 'Grünes Zimmer', r: [5, 1, 11, 12], w: F.gruen, p: F.weiss, licht: 'kron', art: 'salon', menge: 0.6, vorhang: F.teppichgruen }, { n: 'Blaues Zimmer', r: [-5, 1, 5, 12], oval: 0.4, f: 2.3, w: F.creme, p: F.weiss, licht: 'kron', vorhang: F.teppichblau }, { n: 'Rotes Zimmer', r: [-13, 1, -5, 12], w: F.rot, p: F.weiss, licht: 'kron', art: 'salon', menge: 0.7, vorhang: F.samtrot },
        { n: 'Speisesaal', r: [-22, -3, -13, 12], w: F.creme, p: F.weiss, licht: 'kron', vorhang: F.vorhang, zu: [5.6] }, { n: 'Familienspeisezimmer', r: [-22, -12, -11, -3], w: F.gelb, p: F.weiss, licht: 'kron', art: 'salon', menge: 0.4 }, { n: 'Treppe West', r: [-11, -12, -6, -3], boden: F.marmorhell, w: F.creme, f: 0 }, { n: 'Treppe Ost', r: [6, -12, 11, -3], boden: F.marmorhell, w: F.creme, f: 0 },
      ]),
      oeff: [...off([['d', 0, -12], ['o', -4, -3, 3, { y1: 3.3 }], ['o', 0, -3, 3, { y1: 3.3 }], ['o', 4, -3, 3, { y1: 3.3 }], ['t', -8.5, -3], ['t', 8.5, -3], ['d', 11, -1], ['d', -13, -1], ['d', 0, 1], ['t', -9, 1], ['t', 8, 1], ['t', -5, 6.5], ['t', 5, 6.5], ['t', -13, 6.5], ['t', 11, 7.5], ['t', -12, -3], ['t', -17.5, -3], ['l', 11, -11.05, 1.4], ['d', 0, 12]]), ['d', -10, -1], ['o', -46.9, 14, 1.5]],
      ding: [
        ...dinge([['teppich', -1, -1, 0, 21, 2.2, F.teppichrot], ['teppich', 0, 6.5, 0, 7, 7.6, F.teppichblau, F.teppichgold, true], ['kommode', 0, 8.6, 2, F.nussbaum], ['sofa', -3.3, 4.7, 1, F.polsterblau], ['sofa', 3.3, 4.7, 3, F.polsterblau], ['sessel', -3.4, 8.6, 1, F.polsterblau], ['sessel', 3.4, 8.6, 3, F.polsterblau], ['kamin', -4.65, 3.1, 1, 0],
          ['klavier', -4, -9.6, 2], ['bueste', 5.2, -10.8, 0], ['bueste', 5.2, -6, 3], ['pflanze', -5.2, -5, 1], ['klavier', 19.5, -8.6, 3], ['kamin', 21.45, 2.8, 3, 1], ['kamin', 21.45, -3.2, 3, 2], ['bank', 13, 4, 1], ['bank', 13, -4, 1], ['stuhlreihe', 16.5, 5.6, 0, 5], ['stuhlreihe', 16.5, 7, 0, 5], ['redepult', 16.5, 2.4, 2], ['bild', 11.15, 3, 1, 1], ['bild', 11.15, -5, 1, 2], ['bueste', 12, 11.2, 2], ['kommode', 19, 11.4, 2],
          ['tafel', -17.5, 5.4, 1, 8.4, 1.8, true], ['kamin', -21.45, 5.6, 1, 1], ['kommode', -15.2, 11.4, 2], ['tafel', -16.5, -7.6, 0, 4, 1.5, true], ['kamin', -5.35, 3.2, 3, 4], ['kamin', 5.35, 3.2, 1, 5], ['bild', -9.8, 0.85, 2, 2], ['bild', 3.5, 0.85, 2, 1], ['bild', -3.5, 0.85, 2, 6]]),
      ] },
    { h: 3.9, fenster: { y0: 0.75, y1: 2.7 },
      raeume: res([
        { n: 'Wohnflur', r: [-22, -3, 22, 1], w: F.creme, p: F.weiss, boden: F.parkett, licht: 'kron' }, { n: 'Schlafzimmer', r: [-22, 1, -13, 12], w: F.blau, p: F.weiss, art: 'schlaf', menge: 0.8, vorhang: F.teppichblau }, { n: 'Ankleide', r: [-13, 1, -5, 12], w: F.creme, p: F.weiss, art: 'umkleide', menge: 0.7, vorhang: F.cremestoff },
        { n: 'Gelber Salon', r: [-5, 1, 5, 12], oval: 0.4, f: 2.3, w: F.gelb, p: F.weiss, licht: 'kron', vorhang: F.vorhang }, { n: 'Vertragszimmer', r: [5, 1, 13, 12], w: F.gruen, p: F.mahagoni, leiste: F.mahagoni, art: 'bibliothek', menge: 0.7, vorhang: F.teppichgruen }, { n: 'Lincoln-Zimmer', r: [13, 1, 22, 12], w: F.gelb, p: F.weiss, art: 'schlaf', menge: 0.8, vorhang: F.vorhang },
        { n: 'Wohnküche', r: [-22, -12, -11, -3], w: F.mint, boden: F.fliese, art: 'kueche', menge: 0.8 }, { n: 'Treppe West', r: [-11, -12, -6, -3], boden: F.marmorhell, w: F.creme, f: 0 }, { n: 'Musikzimmer', r: [-6, -12, 6, -3], w: F.creme, p: F.weiss, art: 'salon', menge: 0.6 }, { n: 'Treppe Ost', r: [6, -12, 11, -3], boden: F.marmorhell, w: F.creme, f: 0 }, { n: 'Gästezimmer', r: [11, -12, 22, -3], w: F.rot, p: F.weiss, art: 'schlaf', menge: 0.8, vorhang: F.samtrot },
      ]),
      oeff: off([['d', 0, 12], ['t', -17.5, 1], ['t', -9, 1], ['d', 0, 1], ['t', 9, 1], ['t', 17.5, 1], ['t', -16.5, -3], ['t', -8.5, -3], ['d', 0, -3], ['t', 8.5, -3], ['t', 16.5, -3], ['t', -13, 7], ['t', -5, 6.5], ['t', 5, 6.5], ['l', 13, 7]]),
      ding: dinge([['teppich', -10, -1, 0, 18, 2, F.teppichrot], ['teppich', 12, -1, 0, 16, 2, F.teppichrot], ['teppich', 0, 6.4, 0, 6, 6.4, F.teppichgold, F.cremestoff, true], ['sofa', -2.6, 5.6, 1, F.polster], ['sofa', 2.6, 5.6, 3, F.polster], ['couchtisch', 0, 5.6, 1], ['bett', -19, 6.6, 1], ['bett', 18.6, 6.6, 3], ['klavier', -3.4, -8.6, 0], ['tafel', 9, 7, 0, 3, 1.4], ['bild', -12.5, 0.85, 2, 3], ['bild', 5, -2.85, 0, 7], ['bild', 14, 0.85, 2, 4], ['sofa', -20, -0.2, 1], ['regal', 4.6, 0.4, 2], ['pflanze', 21, 0.2, 3]]) },
  ],
  treppen: [
    ...[[-10.85, -9.35, -7.65, -6.15], [9.35, 10.85, 6.15, 7.65]].flatMap(([a, b, c, d]) => [{ r: v([a, -10.4, b, -4.6]), ri: 'n', von: 0, nach: 1, laeufer: F.teppichrot }, { r: v([c, -10.4, d, -4.4]), ri: 's', von: 1, nach: 2, laeufer: F.teppichrot }]),
    { r: v([-3.6, -24.6, 3.6, -17.4]), ri: 's', von: { y: 0 }, nach: 1, art: 'block', gel: false },
    { r: v([-12.2, 13, -5, 15]), ri: 'o', von: { y: 0 }, nach: 1, art: 'block', gel: 'r' }, { r: v([5, 13, 12.2, 15]), ri: 'w', von: { y: 0 }, nach: 1, art: 'block', gel: 'r' },
    { r: [-46, 14.4, -40, 15.9], ri: 'w', von: { y: 0 }, nach: 1, art: 'stahl' },
  ],
  saeulen: [
    ...[-5.8, -2, 2, 5.8].map(x => [x + M, -17, 0.5, H1, H2 + 3.4]), ...[-5.8, 5.8].map(x => [x + M, -13.6, 0.5, H1, H2 + 3.4]), ...[-5.8, -2, 2, 5.8].map(x => [x + M, -16.9, 0.55, 0, H1 - 0.3]),
    ...[-4.6, -1.6, 1.6, 4.6].map(x => [x + M, 16.4, 0.36, H1, H2 - 0.3]), ...[-4.6, -1.6, 1.6, 4.6].map(x => [x + M, 16.4, 0.45, 0, H1 - 0.3]), ...[-4.6, -1.6, 1.6, 4.6].map(x => [x + M, 16.4, 0.36, H2, H2 + 3.4]),
    ...[-19.2, -14.8].map(x => [x, 1, 0.24, 0.12, 3.8]), ...[-37.8, -35.2].map(x => [x, -12.6, 0.24, 0, 3.4]),
  ],
  extra({ T, S, kasten, optik, nah, F: f }) {
    const gel = (x0, x1, z0, z1, y) => { kasten(x0, x1, y, y + 0.2, z0, z1, f.weiss); kasten(x0, x1, y + 0.85, y + 1.02, z0, z1, f.weiss); optik(() => { const l = Math.max(x1 - x0, z1 - z0), n = Math.round(l / 0.26), q = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) { const u = (i + 0.5) * l / n; S.add(f.weiss, new T.CylinderGeometry(0.055, 0.075, 0.66, nah ? 8 : 4).translate(q ? x0 + u : (x0 + x1) / 2, y + 0.53, q ? (z0 + z1) / 2 : z0 + u)); } }); };
    const dach = (x0, x1, z0, z1, y, h) => { kasten(x0, x1, y, y + h, z0, z1, f.weiss); optik(() => { kasten(x0 - 0.3, x1 + 0.3, y + h - 0.25, y + h, z0 - 0.3, z1 + 0.3, f.weiss); kasten(x0 - 0.12, x1 + 0.12, y + h * 0.45, y + h * 0.55, z0 - 0.12, z1 + 0.12, f.weiss); }); };
    // Nordportikus
    kasten(M - 7, M + 7, H1 - 0.3, H1, -17.6, -11.9, f.kalkstein); gel(M - 7, M - 3.6, -17.55, -17.35, H1); gel(M + 3.6, M + 7, -17.55, -17.35, H1); gel(M - 7, M - 6.8, -17.4, -12.3, H1); gel(M + 6.8, M + 7, -17.4, -12.3, H1);
    dach(M - 7, M + 7, -17.8, -12, H2 + 3.4, 1); { const s = new T.Shape(); s.moveTo(-7.3, 0); s.lineTo(0, 2.5); s.lineTo(7.3, 0); S.add(f.weiss, new T.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false }).translate(M, H2 + 4.4, -17.8)); optik(() => { const r = new T.Shape(); r.moveTo(-5.7, 0.3); r.lineTo(0, 2.1); r.lineTo(5.7, 0.3); S.add(f.creme, new T.ExtrudeGeometry(r, { depth: 0.05, bevelEnabled: false }).translate(M, H2 + 4.4, -17.86)); }); }
    optik(() => { if (!nah) return; S.add(f.gold, new T.CylinderGeometry(0.02, 0.02, 2.4, 6).translate(M, H2 + 2.2, -14.6)); S.add(f.dunkel, new T.CylinderGeometry(0.42, 0.3, 1.1, 8).translate(M, H2 + 0.6, -14.6)); S.add(f.leuchte, new T.CylinderGeometry(0.32, 0.24, 0.8, 8).translate(M, H2 + 0.6, -14.6)); });
    // Südportikus mit Balkon: halbrund vor dem ovalen Zimmer
    for (const y of [H1, H2]) { kasten(M - 5, M + 5, y - 0.3, y, 11.9, 16.9, f.kalkstein); gel(M - 5, M + 5, 16.7, 16.9, y); for (const s of [-1, 1]) y === H1 ? gel(M + s * 4.9 - 0.1, M + s * 4.9 + 0.1, 15.1, 16.7, y) : gel(M + s * 4.9 - 0.1, M + s * 4.9 + 0.1, 12.3, 16.7, y); }
    dach(M - 5.2, M + 5.2, 12, 17, H2 + 3.4, 0.9);
    // Podest der Stahltreppe am Westflügel: von hier durch die Lücke in der Brüstung aufs Dach
    kasten(-47.8, -46, H1 - 0.1, H1, 13.9, 15.9, f.stahl); for (const v of [0.5, 0.98]) { kasten(-47.8, -47.74, H1 + v, H1 + v + 0.05, 14.1, 15.9, f.stahl); kasten(-47.8, -46, H1 + v, H1 + v + 0.05, 15.84, 15.9, f.stahl); } for (const x of [-47.8, -46.15]) kasten(x, x + 0.15, 0, H1 - 0.1, 15.75, 15.9, f.stahl);
    // Vordach am Westflügel
    kasten(-39.2, -33.8, 3.4, 3.8, -13, -10, f.weiss);
  },
});
