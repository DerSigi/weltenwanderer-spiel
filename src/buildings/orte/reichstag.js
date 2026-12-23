// Reichstagsgebäude in Berlin: Plenarsaal mit Tribünen in der Mitte, Wandelhallen, Fraktionssaal, Bibliothek und Restaurant,
// Portikus mit Säulen im Süden, vier Ecktürme und eine offene Glaskuppel auf dem begehbaren Dach. x −30…30, z −16…16; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H = 4, SAAL = [-12, -10, 12, 10];
const halle = { w: F.kalkstein, boden: F.marmorhell, leiste: F.marmordunkel }, holz = { w: F.creme, boden: F.parkett, p: F.eiche, leiste: F.nussbaum }, saal = { w: F.lackweiss, boden: F.teppichgrau, p: F.eiche, leiste: F.eiche, stuck: false };
const reihen = [-1.5, 1, 3.5, 6].flatMap(z => [['stuhlreihe', -6, z, 2, 5], ['stuhlreihe', 6, z, 2, 5]]);

export const reichstag = (ctx) => bauwerk(ctx, {
  name: 'Reichstag', plan: 1894, farbe: F.sandstein, zier: F.kalkstein, dach: F.dach, tuer: 'edeldunkel', haustuer: 'edeldunkel', bruestung: 1, fenster: { b: 1.6, y0: 1, y1: 3.1, abstand: 3.6 },
  etagen: [
    { h: H, raeume: [
        { n: 'Plenarsaal', r: SAAL, ...saal }, { n: 'Wandelhalle Süd', r: [-12, 10, 12, 16], ...halle }, { n: 'Nordhalle', r: [-12, -16, 12, -10], ...halle },
        { n: 'Fraktionssaal', r: [-30, -16, -12, 0], ...holz }, { n: 'Bibliothek', r: [-30, 0, -12, 16], ...holz, art: 'bibliothek', menge: 0.8 },
        { n: 'Büros', r: [12, -16, 30, -8], ...holz, art: 'buero', menge: 0.7 }, { n: 'Treppenhalle', r: [12, -8, 30, 8], ...halle }, { n: 'Restaurant', r: [12, 8, 30, 16], ...holz, w: F.petrol },
      ],
      oeff: [
        ['d', -6, 16], ['d', 0, 16], ['d', 6, 16], ['d', 0, -16], ['t', -30, -8], ['t', -30, 8], ['t', 30, 0], ['t', 30, 12], ['t', -21, -16], ['t', -21, 16], ['t', 21, -16], ['t', 21, 16],
        ['d', 0, 10], ['b', -7, 10], ['b', 7, 10], ['d', -8.5, -10], ['d', 8.5, -10], ['d', -12, -5], ['d', -12, 5], ['d', 12, 0], ['t', -12, 13], ['t', -12, -13], ['t', 12, 13], ['t', 12, -13], ['d', -21, 0], ['t', 18, -8], ['b', 20, 8],
      ],
      ding: [
        ...reihen, ['redepult', 0, -6, 0], ['pult', -4.5, -8.4, 0], ['pult', 4.5, -8.4, 0],
        ['tafel', -21, -8, 0, 7, 2], ['bueste', -10.8, 15, 2], ['bueste', 10.8, 15, 2], ['bank', 0, -13, 0], ['absperrung', -4, 13.6, 0, 2], ['absperrung', 4, 13.6, 0, 2],
        ['tresen', 27, 12, 3, 4, F.mahagoni], ['couchtisch', 17, 11, 0], ['couchtisch', 17, 13.5, 0], ['couchtisch', 24, 11.5, 0], ['klavier', 15, -5, 0],
      ] },
    { h: H, raeume: [
        { n: 'Plenarsaal oben', r: SAAL, luft: true, ...saal }, { n: 'Pressetribüne', r: [-12, 10, 12, 16], ...holz }, { n: 'Besuchertribüne', r: [-12, -16, 12, -10], ...holz },
        { n: 'Ausschusssaal', r: [-30, -16, -12, 0], ...holz }, { n: 'Archiv', r: [-30, 0, -12, 16], ...holz, art: 'lager', menge: 0.6 },
        { n: 'Präsidialbüro', r: [12, -16, 30, -8], ...holz, art: 'buero', menge: 0.6 }, { n: 'Obere Halle', r: [12, -8, 30, 8], ...halle, art: 'flur', menge: 0.6 }, { n: 'Klubraum', r: [12, 8, 30, 16], ...holz, art: 'salon', menge: 0.6 },
      ],
      oeff: [['t', -12, -13], ['t', -12, 13], ['t', 12, -13], ['t', 12, 13], ['t', -21, 0], ['t', 18, -8], ['t', 18, 8]],
      ding: [['tafel', -21, -8, 0, 6, 1.6], ['stuhlreihe', -5, 14, 2, 5], ['stuhlreihe', 5, 14, 2, 5], ['stuhlreihe', -5, -14, 0, 5], ['stuhlreihe', 5, -14, 0, 5]] },
  ],
  treppen: [
    { r: [-28.6, 4, -26.8, 10.2], ri: 's', von: 0, nach: 1, art: 'holz' }, { r: [26.4, -4.6, 28.2, 1.6], ri: 'n', von: 0, nach: 1, art: 'stein' },
    { r: [-23, 4.3, -21.2, 10.5], ri: 'n', von: 1, nach: 2, art: 'stahl' }, { r: [21.4, -4.6, 23.2, 1.6], ri: 's', von: 1, nach: 2, art: 'stahl' },
  ],
  saeulen: [-10, -6, -2, 2, 6, 10].map(x => [x, 18.4, 0.55, 0.12, 8.1, F.kalkstein]),
  extra({ T, S, kasten, optik, nah, stufe, F: f }) {
    const y = 0.12, D = y + 2 * H;
    // Portikus: Stufe, Gebälk, Giebel und Inschrift
    kasten(-12, 12, -0.3, y, 16, 19.6, f.granit);
    kasten(-11.6, 11.6, D, D + 1.1, 16, 19.2, f.kalkstein);
    const G = new T.Shape(); G.moveTo(-11.6, 0); G.lineTo(0, 3); G.lineTo(11.6, 0);
    S.setz(f.kalkstein, new T.ExtrudeGeometry(G, { depth: 3.2, bevelEnabled: false }), [0, D + 1.1, 16]);
    // Ecktürme mit Fahnen
    for (const [x, z] of [[-27.5, -13.5], [27.5, -13.5], [-27.5, 13.5], [27.5, 13.5]]) {
      kasten(x - 2.6, x + 2.6, D, D + 3.4, z - 2.6, z + 2.6, f.sandstein); kasten(x - 2.9, x + 2.9, D + 3.4, D + 3.8, z - 2.9, z + 2.9, f.kalkstein);
      if (stufe < 2) optik(() => { kasten(x - 0.05, x + 0.05, D + 3.8, D + 7.4, z - 0.05, z + 0.05, f.stahl); [f.schwarz, f.teppichrot, f.gold].forEach((c, i) => kasten(x + 0.05, x + 2.1, D + 6.9 - i * 0.4, D + 7.3 - i * 0.4, z - 0.02, z + 0.02, c)); });
    }
    // Kuppel: Stahlrippen und Ringe, in der Mitte der Lichttrichter
    const R = 8, K = D + 0.1;
    for (let i = 0; i < 20; i++) for (let k = 0; k < 6; k++) {
      const a = i / 20 * Math.PI * 2, p = (j) => { const w = j / 6 * Math.PI / 2; return new T.Vector3(Math.cos(a) * R * Math.cos(w), K + R * Math.sin(w), Math.sin(a) * R * Math.cos(w)); };
      const u = p(k), v = p(k + 1), l = u.distanceTo(v), balken = new T.BoxGeometry(0.12, 0.12, l).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v.clone().sub(u).normalize()));
      S.add(f.blank, balken.translate((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2));
    }
    for (const k of [0, 2, 4]) { const w = k / 6 * Math.PI / 2; S.add(f.blank, new T.TorusGeometry(R * Math.cos(w), 0.09, 5, 48).rotateX(Math.PI / 2).translate(0, K + R * Math.sin(w), 0)); }
    S.add(f.blank, new T.CylinderGeometry(2.2, 0.5, R, 24).translate(0, K + R / 2, 0));
    // Blaue Stirnwand im Plenarsaal und Lichtbänder
    S.drin = true;
    kasten(-5, 5, y + 1.2, y + 3.4, -9.72, -9.66, f.teppichblau);
    if (nah) optik(() => { for (const x of [-9, 9]) kasten(x - 0.25, x + 0.25, y + 7.5, y + 7.58, -8, 8, f.leuchte); });
    S.drin = false;
  },
});
