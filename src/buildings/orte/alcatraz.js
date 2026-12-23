// Gefängnis auf Alcatraz, San Francisco: Zellenhalle mit drei Etagen Zellen beiderseits des „Broadway“, Speisesaal, Küche, Bücherei,
// Krankenstation, Verwaltung mit Waffenkammer und Leitstand. x −36…36, z −13…13; Norden ist −z.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const E = 3, HALLE = [-16, -13, 24, 13], kahl = { w: F.anstalt, boden: F.estrich, stuck: false, leiste: F.gruenstahl, decke: F.grau }, buero = { w: F.creme, boden: F.fliese, p: F.anstalt, stuck: false, leiste: F.gruenstahl };
const XE = [-12.5, 20.5], N = 14, ZB = (XE[1] - XE[0]) / N; // Zellenblöcke entlang x
const hallengitter = { b: 1.4, y0: 1.2, y1: 2.55, abstand: 3.4, gitter: true };

export const alcatraz = (ctx) => bauwerk(ctx, {
  name: 'Alcatraz', plan: 1934, farbe: F.haft, zier: F.haft, dach: F.dach, tuer: 'stahl', haustuer: 'stahl', bruestung: 0.95, fenster: hallengitter,
  etagen: [
    { h: E, raeume: [
        { n: 'Zellenhalle', r: HALLE, ...kahl, f: 3.4, licht: null }, { n: 'Speisesaal', r: [-36, -13, -16, 3], ...kahl, w: F.creme, p: F.anstalt }, { n: 'Küche', r: [-36, 3, -22, 13], ...kahl, w: F.lackweiss, boden: F.fliese, art: 'kueche' }, { n: 'Treppe West', r: [-22, 3, -16, 13], ...kahl, f: 0 },
        { n: 'Leitstand', r: [24, -4, 31, 3], ...buero, w: F.petrol, f: 0 }, { n: 'Treppe Ost', r: [31, -4, 36, 5], ...kahl, f: 0 }, { n: 'Direktion', r: [24, -13, 36, -4], ...buero, art: 'buero', menge: 0.8 }, { n: 'Besucherraum', r: [[24, 3, 31, 13], [31, 5, 36, 13]], ...buero },
      ],
      oeff: [
        ['d', -36, -5], ['d', -26, -13], ['t', -36, 9], ['t', -29, 13], ['l', -19, 13], ['t', 4, 13], ['l', -9, -13], ['t', 15, -13], ['t', 36, 9], ['t', 36, -9.5], ['t', 27.5, 13],
        ['d', -16, 0, 2.4, { blatt: 'gitter' }], ['b', -16, -10.7, 2], ['b', -16, 10.6, 2], ['t', -32, 3], ['t', -25, 3], ['b', -19, 3, 2.4], ['t', -22, 11.6], ['d', 24, -0.5, 2.4, { blatt: 'gitter' }], ['t', 24, -10.6, null, { blatt: 'gitter' }], ['t', 24, 10.8, null, { blatt: 'gitter' }], ['t', 31, 1.6], ['t', 28, -4], ['t', 28, 3], ['t', 32.6, 5], ['l', 33, -4, 1.6],
      ],
      ding: [
        ...[-33, -29.4, -25.8, -22.2].flatMap(x => [['kantinentisch', x, -9.4, 1], ['kantinentisch', x, -1.8, 1]]), ['tresen', -18, -4.4, 3, 4.4, F.blank], ['arbeitsplatte', -29, 7.4, 0], ['arbeitsplatte', -29, 8.2, 2], ['herd', -26, 7.6, 1], ['tafelschild', -26, 2.85, 2, 'SPEISESAAL', 2.4, 0.4, { grund: '#d9d2bd', schrift: '#1d1d1b' }],
        ['pult', 25.7, -3.2, 0], ['schirmwand', 26, -3.65, 0, 2, 1], ['waffenschrank', 30.6, -2.4, 3], ['spind', 25, 2.6, 2], ['stuhlreihe', 26.4, 7, 1, 4], ['tresen', 29, 8, 1, 4, F.gruenstahl], ['stuhlreihe', 31.4, 8, 3, 4], ['tresen', 33.8, 10.6, 0, 3, F.gruenstahl], ['akten', 24.8, 5.2, 1], ['detektor', 34.4, 9, 1], ['tafelschild', 24.15, 6, 1, 'BESUCH', 2, 0.4, { grund: '#d9d2bd', schrift: '#1d1d1b' }],
        ['sandsack', 7, 0.9, 0], ['kantinentisch', 13, -1.2, 0], ['kisten', -6, -1.4, 0], ['spind', -13.6, 12.4, 2], ['kisten', 18.6, -11.8, 0], ['hochkisten', 0, -12, 0], ['hochkisten', 10, 12, 0], ['geldwagen', -2, 11.9, 1], ['uhr', -15.85, 0, 1, 0.5],
      ] },
    { h: E, raeume: [
        { n: 'Zellenhalle', r: HALLE, luft: true, wand: true, ...kahl }, { n: 'Speisesaal oben', r: [-36, -13, -16, 3], luft: true, wand: true, ...kahl, w: F.creme }, { n: 'Bücherei', r: [-36, 3, -22, 13], ...buero, w: F.gruen, boden: F.parkett, art: 'bibliothek', menge: 0.9 }, { n: 'Treppe West', r: [-22, 3, -16, 13], ...kahl, f: 0 },
        { n: 'Wachraum', r: [24, -13, 31, -4], ...buero, art: 'umkleide', menge: 0.8 }, { n: 'Funkraum', r: [31, -13, 36, -4], ...buero, w: F.petrol, art: 'server', menge: 0.5 }, { n: 'Galeriegang', r: [24, -4, 31, 13], ...buero, menge: 0.5, art: 'buero' }, { n: 'Treppe Ost', r: [31, -4, 36, 5], ...kahl, f: 0 }, { n: 'Archiv', r: [31, 5, 36, 13], ...buero, art: 'lager' },
      ],
      oeff: [['t', -16, 11.6, null, { blatt: 'gitter' }], ['t', -22, 11.6], ['b', 24, 0, 2.4], ['t', 24, -11.6, null, { blatt: 'gitter' }], ['t', 24, 11.6, null, { blatt: 'gitter' }], ['t', 31, 3.9], ['t', 27, -4], ['t', 31, -8], ['t', 31, 9], ['t', 33.5, 5]],
      ding: [['regal', -29, 7.6, 0], ['regal', -29, 8.4, 2], ['regal', -26, 7.6, 0], ['regal', -26, 8.4, 2], ['sofa', 27, 8, 1, F.leder]] },
    { h: 3.6, fenster: { b: 1.6, y0: 1, y1: 2.8, gitter: false }, raeume: [
        { n: 'Zellenhalle', r: HALLE, luft: true, wand: true, ...kahl, licht: null }, { n: 'Krankenstation', r: [-36, -13, -16, 3], ...kahl, w: F.lackweiss, boden: F.fliese, p: F.anstalt, art: 'kranken', menge: 0.6 }, { n: 'Operationsraum', r: [-36, 3, -22, 13], ...kahl, w: F.lackweiss, boden: F.fliese, art: 'kranken', menge: 0.6 }, { n: 'Treppe West', r: [-22, 3, -16, 13], ...kahl, f: 0 },
        { n: 'Aufenthalt', r: [24, -13, 36, -4], ...buero, art: 'salon', menge: 0.6 }, { n: 'Obergang', r: [24, -4, 31, 13], ...buero }, { n: 'Treppe Ost', r: [31, -4, 36, 5], ...kahl, f: 0 }, { n: 'Dienstzimmer', r: [31, 5, 36, 13], ...buero, art: 'schlaf', menge: 0.7 },
      ],
      oeff: [['t', -16, 11.6, null, { blatt: 'gitter' }], ['t', -22, 11.6], ['t', -29, 3], ['b', -19, 3, 2.2], ['l', -16, -11.4, 1.6], ['b', 24, 0, 2.4], ['t', 24, 11.6, null, { blatt: 'gitter' }], ['t', 24, -11.6, null, { blatt: 'gitter' }], ['t', 31, 3.9], ['t', 28, -4], ['t', 31, 9]],
      ding: [['pritsche', -31, -4, 0], ['pritsche', -28.5, -4, 0], ['pritsche', -26, -4, 0], ['pritsche', -23.5, -4, 0], ['tafel', -29, 8, 0, 2.6, 1, false, F.blank], ['kantinentisch', 27.5, 7, 1], ['sandsack', 26, 2.4, 1]] },
  ],
  treppen: [
    { r: [-21.6, 5.2, -20, 9.8], ri: 's', von: 0, nach: 1, art: 'stahl' }, { r: [-18.2, 5.2, -16.4, 9.8], ri: 'n', von: 1, nach: 2, art: 'stahl' }, { r: [31.4, -2.4, 32.8, 2.2], ri: 's', von: 0, nach: 1, art: 'stahl' }, { r: [34.2, -2.4, 35.6, 2.2], ri: 'n', von: 1, nach: 2, art: 'stahl' },
    { r: [-15.4, 3.6, -14.2, 8.2], ri: 's', von: 0, nach: { y: 0.12 + E }, art: 'stahl', umwehrung: false }, { r: [22.4, -8.2, 23.6, -3.6], ri: 'n', von: 0, nach: { y: 0.12 + E }, art: 'stahl', umwehrung: false },
  ],
  extra({ T, S, kasten, optik, nah, stufe, F: f, D }) {
    // ---------- Zellenblöcke: je zwei Reihen Rücken an Rücken, drei Etagen, davor Laufstege ----------
    const y0 = 0.12, DK = 0.14, bloecke = [[-8.4, -3.2], [3.2, 8.4]], offen = (b, k, r, i) => (b * 7 + k * 5 + r * 3 + i * 11) % (k ? 5 : 3) === 0;
    S.drin = true;
    const stab = (x, z, y, h) => kasten(x - 0.013, x + 0.013, y, y + h, z - 0.013, z + 0.013, f.gruenstahl);
    bloecke.forEach(([z0, z1], b) => { const m = (z0 + z1) / 2, SCH = 0.35; // Versorgungsschacht in der Mitte
      for (let k = 0; k < 3; k++) {
        const y = y0 + k * E; if (k) kasten(XE[0], XE[1], y - DK, y, z0, z1, f.grau); if (k === 2) kasten(XE[0], XE[1], y + E - 0.5, y + E - 0.5 + DK, z0, z1, f.grau); const H = k === 2 ? E - 0.5 : E - DK;
        for (const s of [-1, 1]) { const zz = m + s * SCH; kasten(XE[0], XE[1], y, y + H, zz - 0.06, zz + 0.06, f.anstalt); }
        for (let i = 0; i <= N; i++) { const x = XE[0] + i * ZB; kasten(x - 0.08, x + 0.08, y, y + H, z0, z1, f.anstalt); }
        [z0 + 0.06, z1 - 0.06].forEach((zf, r) => { const aus = r ? 1 : -1; kasten(XE[0], XE[1], y + 2.25, y + H, zf - 0.05, zf + 0.05, f.anstalt);
          for (let i = 0; i < N; i++) { const x = XE[0] + i * ZB, auf = offen(b, k, r, i), t0 = x + 0.45, t1 = t0 + 0.95; // Tür links, Gitter rechts
            for (let u = x + 0.14; u < x + ZB - 0.08; u += 0.135) if (!(u > t0 && u < t1)) stab(u, zf, y, 2.25); if (!auf) for (let u = t0 + 0.05; u < t1; u += 0.135) stab(u, zf, y, 2.25);
            { const w = m + aus * (SCH + 0.06); kasten(x + ZB - 0.87, x + ZB - 0.09, y + 0.38, y + 0.54, Math.min(w, w + aus * 1.9), Math.max(w, w + aus * 1.9), f.stahl, 'nur'); } // Pritsche
            optik(() => { for (const v of [0.06, 1.1, 2.18]) { kasten(x + 0.08, t0, y + v, y + v + 0.05, zf - 0.02, zf + 0.02, f.gruenstahl); kasten(t1, x + ZB - 0.08, y + v, y + v + 0.05, zf - 0.02, zf + 0.02, f.gruenstahl); if (!auf) kasten(t0, t1, y + v, y + v + 0.05, zf - 0.02, zf + 0.02, f.gruenstahl); }
              if (auf && nah) { for (let u = 0; u < 7; u++) kasten(t1 + 0.02 + u * 0.13, t1 + 0.045 + u * 0.13, y, y + 2.2, zf + aus * 0.05, zf + aus * 0.075, f.gruenstahl); for (const v of [0.06, 1.1, 2.12]) kasten(t1, t1 + 0.85, y + v, y + v + 0.05, zf + aus * 0.045, zf + aus * 0.08, f.gruenstahl); }
              if (!nah) return; const hi = m + (r ? 1 : -1) * (SCH + 0.06), v = (d) => hi + (r ? d : -d); // Pritsche, Waschbecken, Klo, Brett
              kasten(x + ZB - 0.85, x + ZB - 0.1, y + 0.42, y + 0.5, Math.min(v(0.02), v(1.85)), Math.max(v(0.02), v(1.85)), f.laken); kasten(x + ZB - 0.87, x + ZB - 0.09, y + 0.5, y + 0.54, Math.min(v(0.55), v(1.85)), Math.max(v(0.55), v(1.85)), f.wolldecke); kasten(x + ZB - 0.86, x + ZB - 0.09, y + 0.38, y + 0.42, Math.min(v(0), v(1.9)), Math.max(v(0), v(1.9)), f.stahl);
              kasten(x + 0.95, x + 1.35, y + 0.72, y + 0.86, Math.min(v(0), v(0.34)), Math.max(v(0), v(0.34)), f.lackweiss); S.add(f.lackweiss, new T.CylinderGeometry(0.19, 0.13, 0.4, 10).translate(x + 0.5, y + 0.2, v(0.3))); kasten(x + 0.3, x + 1.4, y + 1.6, y + 1.64, Math.min(v(0), v(0.22)), Math.max(v(0), v(0.22)), f.eiche);
              if ((i + k) % 3 === 0) kasten(x + 0.4, x + 0.75, y + 1.64, y + 1.86, Math.min(v(0.03), v(0.17)), Math.max(v(0.03), v(0.17)), [f.teppichrot, f.teppichblau, f.karton][i % 3]); }); }
        });
        if (!k) continue; // Laufstege mit Geländer beiderseits des Blocks
        for (const [a, c, q] of [[z0 - 1.25, z0, z0 - 1.22], [z1, z1 + 1.25, z1 + 1.22]]) { kasten(XE[0], XE[1], y - DK, y, a, c, f.grau); for (const v of [0.5, 0.98]) kasten(XE[0], XE[1], y + v, y + v + 0.045, q - 0.025, q + 0.025, f.gruenstahl); optik(() => { if (nah) for (let u = XE[0]; u < XE[1]; u += 1.2) kasten(u, u + 0.045, y, y + 1, q - 0.022, q + 0.022, f.gruenstahl); }); }
      }
      if (nah) optik(() => { for (let i = 0; i < 6; i++) for (const zz of [z0 - 1, z1 + 1]) { const x = XE[0] + 3 + i * 5.6; for (let k = 0; k < 2; k++) { kasten(x - 0.6, x + 0.6, y0 + E * (k + 1) - DK - 0.09, y0 + E * (k + 1) - DK - 0.02, zz - 0.09, zz + 0.09, f.leuchte); } } });
    });
    // Querstege an beiden Enden auf Etage 1 und 2 (die Treppen hinauf stehen vor den Stirnwänden der Blöcke, nicht vor den Gittertüren), von dort Türen in die Flügel; Treppen von Etage 1 nach 2 stehen in den Flügeln
    for (const k of [1, 2]) { const y = y0 + k * E; for (const [a, c, innen] of [[-16, XE[0], 1], [XE[1], 24, -1]]) {
        const loch = innen > 0 ? [-15.45, -14.15] : [22.35, 23.65], [l0, l1] = innen > 0 ? [3.5, 8.2] : [-8.2, -3.5], fuss = innen > 0 ? l0 : l1; if (k === 1) { kasten(a, c, y - DK, y, -12.9, l0, f.haft); kasten(a, c, y - DK, y, l1, 12.9, f.haft); kasten(a, loch[0], y - DK, y, l0, l1, f.haft); kasten(loch[1], c, y - DK, y, l0, l1, f.haft); } else kasten(a, c, y - DK, y, -12.9, 12.9, f.haft);
        const x = innen > 0 ? XE[0] - 0.03 : XE[1] + 0.03; for (const [p, q] of [[-12.9, -9.65], [-1.95, 1.95], [9.65, 12.9]]) for (const v of [0.5, 0.98]) kasten(x - 0.025, x + 0.025, y + v, y + v + 0.045, p, q, f.gruenstahl);
        if (k === 1) for (const xx of loch) for (const v of [0.5, 0.98]) kasten(xx - 0.025, xx + 0.025, y + v, y + v + 0.045, l0, l1, f.gruenstahl); if (k === 1) for (const v of [0.5, 0.98]) kasten(loch[0], loch[1], y + v, y + v + 0.045, fuss - 0.025, fuss + 0.025, f.gruenstahl);
      } }
    if (stufe < 2) optik(() => { // Oberlichter und Lampen im Broadway
      const yd = y0 + 2 * E + 3.6 - D; for (let i = 0; i < 6; i++) { const x = -10 + i * 5.6; kasten(x - 1.6, x + 1.6, yd - 0.08, yd - 0.02, -1.2, 1.2, f.leuchte); for (let u = -1.6; u < 1.7; u += 0.4) kasten(x + u - 0.02, x + u + 0.02, yd - 0.13, yd - 0.06, -1.25, 1.25, f.stahl); for (const zz of [-11, 11]) kasten(x - 0.8, x + 0.8, yd - 0.08, yd - 0.02, zz - 0.15, zz + 0.15, f.leuchte); } });
    S.drin = false;
    // Dachaufbauten
    for (const [x, z] of [[-26, -4], [4, 0], [30, 4]]) { const y = y0 + 2 * E + 3.6; kasten(x - 2.4, x + 2.4, y, y + 1.3, z - 1.4, z + 1.4, f.haft); optik(() => { kasten(x - 2.6, x + 2.6, y + 1.3, y + 1.42, z - 1.6, z + 1.6, f.dach); if (nah) for (let i = 0; i < 8; i++) kasten(x - 2.2 + i * 0.58, x - 1.75 + i * 0.58, y + 0.3, y + 1.1, z + 1.4, z + 1.43, f.glas); }); }
    S.add(f.haft, new T.CylinderGeometry(0.7, 0.9, 7, 14).translate(-33, y0 + 2 * E + 7, 10));
  },
});
