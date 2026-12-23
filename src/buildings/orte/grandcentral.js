// Grand Central Station in New York: hohe Haupthalle mit Sternenhimmel, Auskunft mit Uhr und zwei Treppen zu den Balkonen,
// im Westen der Wartesaal, im Osten Austernbar und Läden, im Norden der Zugang zu den Gleisen. x −28…28, z −16…12; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H = 4.6, HALLE = [-18, -12, 18, 8];
const marmor = { w: F.kalkstein, boden: F.marmorhell, leiste: F.marmorrot, f: 0 }, saal = { w: F.creme, boden: F.fliese, p: F.marmordunkel, leiste: F.marmordunkel }, buero = { w: F.creme, boden: F.parkett, p: F.eiche, leiste: F.eiche };

export const grandcentral = (ctx) => bauwerk(ctx, {
  name: 'Grand Central', plan: 1913, farbe: F.kalkstein, zier: F.weiss, dach: F.kupfer, tuer: 'edeldunkel', haustuer: 'edeldunkel', bruestung: 1, fenster: { b: 1.8, y0: 1, y1: 3.4, abstand: 3.8, giebel: 'rund' },
  etagen: [
    { h: H, raeume: [
        { n: 'Haupthalle', r: HALLE, ...marmor, licht: null }, { n: 'Eingangshalle', r: [-18, 8, 18, 12], ...marmor }, { n: 'Gleiszugang', r: [-18, -16, 18, -12], ...marmor },
        { n: 'Wartesaal', r: [-28, -16, -18, 12], ...saal }, { n: 'Austernbar', r: [18, -16, 28, 0], ...saal, w: F.lackweiss }, { n: 'Ladenzeile', r: [18, 0, 28, 12], ...buero, art: 'lager', menge: 0.5 },
      ],
      oeff: [
        ['d', -10, 12], ['d', 0, 12], ['d', 10, 12], ['b', -10, 8, 3], ['b', 0, 8, 3], ['b', 10, 8, 3], ['b', -10, -12, 3], ['b', 0, -12, 3], ['b', 10, -12, 3], ['d', -10, -16], ['d', 0, -16], ['d', 10, -16],
        ['b', -18, -7, 2.6], ['b', -18, 5.5, 2.6], ['b', 18, -7, 2.6], ['b', 18, 5.5, 2.6], ['t', -18, 10], ['t', 18, 10], ['t', -18, -14], ['t', 18, -14], ['t', 23, 0],
        ['d', -28, -10], ['d', -28, 4], ['d', 28, -8], ['t', 28, 6], ['t', -23, 12], ['t', -23, -16], ['t', 23, 12], ['t', 23, -16],
      ],
      ding: [
        ['bank', -25, -12, 0], ['bank', -25, -6, 0], ['bank', -25, -4.6, 2], ['bank', -25, 1, 0], ['bank', -25, 2.4, 2], ['bank', -25, 8, 2], ['bank', -21, -6, 0], ['bank', -21, -4.6, 2], ['bank', -21, 1, 0], ['bank', -21, 2.4, 2],
        ['tresen', 24, -8, 1, 6, F.mahagoni], ['couchtisch', 20.5, -12, 0], ['couchtisch', 20.5, -4, 0], ['kantinentisch', 22, -13.6, 0], ['tresen', 20.6, 6, 1, 3, F.eiche],
        ['absperrung', -5, -14, 0, 2], ['absperrung', 5, -14, 0, 2], ['kisten', 14, 10.6, 0], ['tresen', -12, -6.5, 0, 3, F.messing], ['tresen', 12, -6.5, 0, 3, F.messing], ['tresen', -9, 5, 0, 3, F.messing], ['tresen', 9, 5, 0, 3, F.messing], ['hochkisten', 0, -9.5, 0],
        ['tafelschild', 0, -11.85, 0, 'ABFAHRT · DEPARTURES', 7, 1.1, { grund: '#14201c', schrift: '#e9d9a0' }],
      ] },
    { h: 5, raeume: [
        { n: 'Haupthalle oben', r: [-12, -12, 12, 8], luft: true, ...marmor, decke: F.petrol, licht: null }, { n: 'Balkone', r: [[-18, -12, -12, 8], [12, -12, 18, 8]], ...marmor, decke: F.petrol },
        { n: 'Südgalerie', r: [-18, 8, 18, 12], ...marmor, f: 3.8 }, { n: 'Nordgalerie', r: [-18, -16, 18, -12], ...marmor, f: 3.8 },
        { n: 'Stationsbüros', r: [-28, -16, -18, 12], ...buero, art: 'buero', menge: 0.6 }, { n: 'Klubrestaurant', r: [18, -16, 28, 12], ...buero, art: 'salon', menge: 0.7 },
      ],
      oeff: [['o', -15, 8, 4], ['o', 15, 8, 4], ['o', -15, -12, 4], ['o', 15, -12, 4], ['t', -18, 10], ['t', -18, -14], ['t', 18, 10], ['t', 18, -14], ['d', -18, -2], ['d', 18, -2]],
      ding: [['kantinentisch', -15, 3, 1], ['kantinentisch', 15, -6, 1], ['bank', 0, 11, 2], ['bank', 0, -15, 0]] },
  ],
  treppen: [{ r: [-17.6, -4, -15.4, 3], ri: 'n', von: 0, nach: 1, art: 'stein', laeufer: F.teppichrot }, { r: [15.4, -4, 17.6, 3], ri: 's', von: 0, nach: 1, art: 'stein', laeufer: F.teppichrot }],
  extra({ T, S, kasten, optik, nah, stufe, F: f }) {
    const y = 0.12;
    S.drin = true;
    // Auskunft: runder Schalter mit der vierseitigen Messinguhr
    S.add(f.marmorhell, new T.CylinderGeometry(1.9, 2, 1.15, 16).translate(0, y + 0.575, -2));
    S.add(f.messing, new T.CylinderGeometry(0.22, 0.3, 2.4, 10).translate(0, y + 2.3, -2));
    S.add(f.messing, new T.SphereGeometry(0.48, 16, 12).translate(0, y + 3.8, -2));
    optik(() => {
      S.add(f.messing, new T.CylinderGeometry(2.1, 2.1, 0.08, 24).translate(0, y + 1.2, -2));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.add(f.leuchte, new T.CylinderGeometry(0.3, 0.3, 0.06, 20).rotateX(Math.PI / 2).rotateY(dx ? Math.PI / 2 : 0).translate(dx * 0.47, y + 3.8, -2 + dz * 0.47));
      // Sternenhimmel an der Decke und die großen Bogenlampen
      if (nah) for (let i = 0; i < 220; i++) { const x = (S.z() - 0.5) * 35, z = -12 + S.z() * 20, r = 0.03 + (i % 13 ? 0 : 0.05) + S.z() * 0.025; kasten(x - r, x + r, y + H + 4.66, y + H + 4.69, z - r, z + r, f.leuchte); }
      for (const x of [-9, 0, 9]) for (const z of [-7, 3]) { kasten(x - 0.02, x + 0.02, y + 7.6, y + H + 4.7, z - 0.02, z + 0.02, f.messing); S.add(f.leuchte, new T.SphereGeometry(0.34, 10, 8).translate(x, y + 7.4, z)); }
    });
    S.drin = false;
    // Figurengruppe mit großer Uhr über dem Haupteingang
    const D = y + H + 5;
    kasten(-7, 7, D, D + 1.6, 10.6, 12.2, f.kalkstein); kasten(-3, 3, D + 1.6, D + 4.4, 11, 11.9, f.kalkstein);
    for (const s of [-1, 1]) { S.setz(f.skulptur, new T.CapsuleGeometry(0.4, 1.4, 4, 10), [s * 4.6, D + 2.5, 11.4], [0, 0, s * 0.5]); S.add(f.skulptur, new T.SphereGeometry(0.28, 10, 8).translate(s * 4.2, D + 3.65, 11.4)); }
    if (stufe < 2) optik(() => {
      S.add(f.weiss, new T.CylinderGeometry(1.35, 1.35, 0.1, 32).rotateX(Math.PI / 2).translate(0, D + 2.9, 11.96));
      S.add(f.gold, new T.TorusGeometry(1.4, 0.1, 8, 36).translate(0, D + 2.9, 12));
      kasten(-0.05, 0.05, D + 2.9, D + 3.9, 12.02, 12.05, f.schwarz); kasten(0, 0.7, D + 2.85, D + 2.95, 12.02, 12.05, f.schwarz);
    });
  },
});
