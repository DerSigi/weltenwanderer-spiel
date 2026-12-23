// Notenbank an der Wall Street, nach dem Vorbild der Federal Reserve Bank und der Federal Hall in New York: Freitreppe mit Säulen,
// Kassenhalle mit Galerie, darunter Tresor, Schließfächer und Geldverladung. x −28…28, z −18…18; Norden ist −z, Eingang im Süden.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H1 = 4.12, H2 = 9.12, H3 = 13.12, treppe = { boden: F.marmorhell, w: F.wand, f: 0 }, keller = { w: F.grau, boden: F.estrich, stuck: false };

export const bank = (ctx) => bauwerk(ctx, {
  name: 'Notenbank', plan: 1914, farbe: F.sandstein, zier: F.kalkstein, dach: F.dach, tuer: 'edeldunkel', haustuer: 'stahl', gelaender: F.messing, fenster: { b: 1.5, y0: 0.9, y1: 2.9, abstand: 3.6 },
  etagen: [
    { h: 4, fenster: { y0: 1.3, y1: 2.8, gitter: true },
      raeume: [
        { n: 'Tresorraum', r: [-28, -6, -13, 8], w: F.blank, boden: F.marmorhell, p: F.gruenstahl, decke: F.decke, leiste: F.blank, stuck: false, f: 0 }, { n: 'Schließfächer', r: [-28, 8, -13, 18], w: F.marmorgruen, boden: F.marmorhell, leiste: F.messing, art: 'fach', menge: 1.4, f: 0 }, { n: 'Geldverladung', r: [-28, -18, -13, -6], ...keller, art: 'geld', menge: 0.8 },
        { n: 'Tresorvorraum', r: [-13, -6, -6, 8], w: F.marmorgruen, boden: F.marmorhell, leiste: F.messing }, { n: 'Akten', r: [-13, 8, -6, 18], ...keller, art: 'server', menge: 0.3, f: 0 },
        { n: 'Treppe West', r: [-13, -18, -6, -6], ...treppe }, { n: 'Garage', r: [-6, -18, 6, -6], ...keller, art: null }, { n: 'Treppe Ost', r: [6, -18, 13, -6], ...treppe },
        { n: 'Kellerhalle', r: [-6, -6, 6, 8], w: F.wand, p: F.marmorgruen, boden: F.marmorhell }, { n: 'Archiv', r: [-6, 8, 6, 18], ...keller, f: 0 }, { n: 'Gang', r: [6, -6, 13, 8], w: F.wand, p: F.marmorgruen, boden: F.marmorhell }, { n: 'Personal', r: [6, 8, 13, 18], w: F.mint, boden: F.fliese, art: 'umkleide', menge: 0.8 },
        { n: 'Geldzählung', r: [13, -6, 28, 8], w: F.mint, boden: F.fliese, art: 'geld', menge: 0.7 }, { n: 'Sicherheitszentrale', r: [13, 8, 28, 18], w: F.petrol, boden: F.teppichgrau, art: 'wache', menge: 0.6, f: 0 }, { n: 'Heizung', r: [13, -18, 28, -6], ...keller, art: 'technik', menge: 0.8 },
      ],
      oeff: [
        ['g', 0, -18, 4], ['g', -20.5, -18, 3.4], ['t', -28, -13], ['t', -28, 14.5], ['l', -20.5, 18], ['t', 9.5, 18], ['t', 28, 13], ['t', 28, -12], ['l', 0, 18, 2],
        ['b', -13, 1, 2.6], ['t', -20.5, -6, null, { blatt: 'stahl' }], ['l', -25, 8, 1.7], ['v', -16, 8, 2.2], ['t', -13, 13, null, { blatt: 'gitter' }], ['b', -6, 1, 2.6], ['t', -9.5, 8, null, { blatt: 'stahl' }], ['b', -9.5, -6, 2.2], ['t', -13, -7.1, null, { blatt: 'stahl' }], ['t', -6, -16.2, null, { blatt: 'stahl' }],
        ['d', 0, -6, null, { blatt: 'stahl' }], ['t', 6, -16.2, null, { blatt: 'stahl' }], ['b', 6, 1, 2.6], ['b', 9.5, -6, 2.2], ['t', 0, 8, null, { blatt: 'stahl' }], ['t', -6, 16], ['t', 6, 12], ['t', 9.5, 8], ['t', 13, 1, null, { blatt: 'gitter' }], ['t', 13, 13, null, { blatt: 'stahl' }], ['t', 22, 8, null, { blatt: 'stahl' }], ['t', 20, -6], ['t', 13, -7.1],
      ],
      ding: [
        ['goldstapel', -20.5, 1, 0, 6], ['goldstapel', -24.4, 4.6, 0, 5], ['goldstapel', -16.8, -2.8, 1, 5], ['goldstapel', -24.6, -2.6, 1, 6], ['goldregal', -27.2, 1, 1], ['goldregal', -27.2, 4.4, 1], ['goldregal', -27.2, -2.4, 1], ['goldregal', -15.6, -5.3, 0], ['goldregal', -25, -5.3, 0], ['goldregal', -19.6, 7.3, 2], ['geldwagen', -16.4, 4.6, 0], ['tresortuer', -11.8, 4.4, 0], ['detektor', -8.2, 1, 1], ['schreibtisch', -11.9, -3.2, 1],
        ['bank', -20.5, 13, 0], ['schliessfach', -22.6, 12.8, 1], ['schliessfach', -18.4, 12.8, 1], ['kisten', -20, -12, 0], ['geldwagen', -24, -11, 1], ['hochkisten', -17.6, -9, 0],
        ['lagerregal', -3.6, 10.6, 0], ['lagerregal', -3.6, 13, 0], ['lagerregal', 3.6, 15.4, 0], ['akten', 3.4, 9.6, 0], ['akten', 2.2, 12.4, 1], ['server', -11, 12, 1], ['server', -8.4, 12, 1], ['server', -8.4, 10.6, 1],
        ['kisten', 4.9, -9, 0], ['spind', -5.4, -9.6, 1], ['lagerregal', 4, -17.2, 0], ['geldtisch', 18, 2.2, 0], ['geldtisch', 22.4, 2.2, 0], ['geldtisch', 18, -1.6, 0], ['geldtisch', 22.4, -1.6, 0], ['pult', 19, 15.6, 2], ['pult', 22.4, 15.6, 2], ['schirmwand', 20.6, 17.65, 2, 6, 2], ['tafel', 17.4, 11.2, 0, 3, 1.4, false, F.dunkel], ['tafelschild', -9.5, -5.85, 0, 'TRESOR', 1.6, 0.34], ['tafelschild', 3, 7.85, 2, 'ARCHIV', 1.6, 0.34], ['bank', 11.6, 4.6, 3],
      ] },
    { h: 5, fenster: { b: 1.9, y0: 0.6, y1: 3.9 },
      raeume: [
        { n: 'Kassenhalle', r: [-13, -6, 13, 18], w: F.kalkstein, boden: F.marmorhell, p: F.marmorgruen, leiste: F.marmorhell, licht: 'kron' }, { n: 'Treppe West', r: [-13, -18, -6, -6], ...treppe }, { n: 'Kreditabteilung', r: [-6, -18, 6, -6], w: F.creme, p: F.mahagoni, leiste: F.mahagoni, art: 'buero', menge: 0.6, vorhang: F.samtrot }, { n: 'Treppe Ost', r: [6, -18, 13, -6], ...treppe },
        { n: 'Kundenberatung', r: [-28, -6, -13, 8], w: F.gruen, p: F.mahagoni, leiste: F.mahagoni, boden: F.teppichgruen, art: 'buero', menge: 0.5 }, { n: 'Wartesalon', r: [-28, 8, -13, 18], w: F.creme, p: F.mahagoni, leiste: F.mahagoni, art: 'salon', menge: 0.7, licht: 'kron', vorhang: F.vorhang }, { n: 'Buchhaltung', r: [-28, -18, -13, -6], w: F.mint, boden: F.teppichgrau, art: 'buero', menge: 1 },
        { n: 'Handelssaal', r: [13, -6, 28, 8], w: F.petrol, boden: F.teppichblau, leiste: F.nussbaum }, { n: 'Rechnerraum', r: [13, 8, 28, 18], w: F.grau, boden: F.estrich, art: 'server', menge: 1.2, stuck: false }, { n: 'Kantine', r: [13, -18, 28, -6], w: F.gelb, boden: F.fliese, art: 'kueche', menge: 0.4 },
      ],
      oeff: [
        ['d', -7, 18, 2.6, { y1: 3.2 }], ['d', 0, 18, 2.6, { y1: 3.2 }], ['d', 7, 18, 2.6, { y1: 3.2 }], ['b', -13, 1, 2.8, { y1: 3 }], ['b', 13, 1, 2.8, { y1: 3 }], ['d', 0, -6], ['b', -9.5, -6, 2.6, { y1: 3 }], ['b', 9.5, -6, 2.6, { y1: 3 }],
        ['t', -13, 13], ['t', 13, 14], ['t', -20.5, -6], ['t', -20.5, 8], ['l', 24.5, 8, 1.8], ['t', 20.5, -6], ['t', -13, -16.8], ['t', 13, -16.8], ['t', -6, -16.6], ['t', 6, -16.6], ['t', 28, -2.2, null, { blatt: 'stahl' }],
      ],
      ding: [
        ['schalter', -8.4, 4, 1, 6.4, 1], ['schalter', 8.4, 4, 3, 6.4, 5], ['tresen', 0, 9.6, 2, 3.4, F.mahagoni], ['absperrung', -3.6, 5, 1, 5], ['absperrung', 3.6, 5, 1, 5], ['teppich', 0, 7, 0, 3.4, 17, F.teppichrot], ['bank', -5, 13.6, 1], ['bank', 5, 13.6, 1], ['pflanze', -12, 17, 0], ['pflanze', 12, 17, 0], ['statue', -11, 9.6, 1, 1], ['statue', 11, 9.6, 3, 0], ['schreibtisch', -11.6, 6, 1], ['schreibtisch', -11.6, -3, 1], ['schreibtisch', 11.6, 6, 3], ['schreibtisch', 11.6, -3, 3], ['uhr', 0, -5.85, 0, 0.6],
        ['tafel', 17.6, 1, 1, 6.4, 1.7, false, F.dunkel], ['tafel', 23.4, 1, 1, 6.4, 1.7, false, F.dunkel], ['schirmwand', 17.4, -5.65, 0, 4, 2], ['schirmwand', 18.4, 7.65, 2, 6, 2], ['tafelschild', 20.5, 7.6, 2, 'HANDELSSAAL', 3.2, 0.4], ['pult', 26.9, 3.6, 3], ['akten', 14, 6.6, 1], ['pflanze', 27, 7, 3],
        ['tafel', -20.5, 1, 0, 4.4, 1.5], ['sofa', -23, 13, 1, F.leder], ['sofa', -18, 13, 3, F.leder], ['couchtisch', -20.5, 13, 1], ['teppich', -20.5, 13, 0, 6, 5, F.teppichgruen], ['kantinentisch', 18.4, -12, 0], ['kantinentisch', 23, -12, 0], ['kantinentisch', 18.4, -9.4, 0], ['server', 18, 13, 1], ['server', 18, 14, 1], ['server', 21, 13, 3], ['server', 21, 14, 3], ['tafel', 0, -13, 0, 4.4, 1.5],
      ] },
    { h: 4, fenster: { b: 1.6, y0: 0.7, y1: 2.9 },
      raeume: [
        { n: 'Galerie', r: [[-13, -6, 13, -2.6], [-13, 14.6, 13, 18], [-13, -2.6, -9.5, 14.6], [9.5, -2.6, 13, 14.6]], w: F.kalkstein, boden: F.marmorhell, leiste: F.marmorhell, licht: 'feld' }, { n: 'Luftraum', r: [-9.5, -2.6, 9.5, 14.6], luft: true }, { n: 'Treppe West', r: [-13, -18, -6, -6], ...treppe }, { n: 'Bibliothek', r: [-6, -18, 6, -6], w: F.gruen, p: F.mahagoni, leiste: F.mahagoni, art: 'bibliothek', menge: 1 }, { n: 'Treppe Ost', r: [6, -18, 13, -6], ...treppe },
        { n: 'Sitzungssaal', r: [13, -6, 28, 8], w: F.creme, p: F.mahagoni, leiste: F.mahagoni, boden: F.teppichrot, licht: 'kron', art: 'kabinett', menge: 0.5, vorhang: F.samtrot }, { n: 'Rechtsabteilung', r: [13, 8, 28, 18], w: F.blau, p: F.weiss, art: 'buero', menge: 1 }, { n: 'Prüfer', r: [13, -18, 28, -6], w: F.mint, boden: F.teppichgrau, art: 'buero', menge: 1 },
        { n: 'Direktor', r: [-28, -6, -13, 8], w: F.gruen, p: F.mahagoni, leiste: F.mahagoni, licht: 'kron', art: 'salon', menge: 0.4, vorhang: F.vorhang }, { n: 'Vorzimmer', r: [-28, 8, -13, 18], w: F.creme, p: F.weiss, art: 'buero', menge: 0.8 }, { n: 'Ruheraum', r: [-28, -18, -13, -6], w: F.blau, p: F.weiss, art: 'schlaf', menge: 0.8 },
      ],
      oeff: [['d', -13, 1], ['d', 13, 1], ['b', -9.5, -6, 2.4], ['b', 9.5, -6, 2.4], ['d', 0, -6], ['t', -13, 12], ['t', 13, 12], ['t', -20.5, 8], ['l', 20.5, 8], ['t', -20.5, -6], ['t', 20.5, -6], ['t', -6, -16.6], ['t', 6, -16.6], ['t', -13, -16.8], ['t', 13, -16.8]],
      ding: [['bank', -11.8, 6, 1], ['bank', 11.8, 6, 3], ['bueste', -12.2, 17.2, 2], ['bueste', 12.2, 17.2, 2], ['bild', -4.5, -5.85, 0, 1], ['bild', 4.5, -5.85, 0, 2], ['tafel', 20.5, 1, 0, 8, 1.8], ['praesidententisch', -24.4, 1, 1], ['teppich', -21, 1, 0, 8, 6, F.teppichgruen], ['sofa', -17.4, 4, 2, F.leder], ['tafel', 0, -12, 0, 4, 1.4], ['bild', -20.5, 7.65, 2, 4, 2, 1.2]] },
    { raeume: [], luken: [] },
  ],
  treppen: [
    ...[[-12.6, -10.6, -8.4, -6.4], [10.6, 12.6, 6.4, 8.4]].flatMap(([a, b, c, d]) => [{ r: [a, -14.8, b, -8.8], ri: 'n', von: 0, nach: 1 }, { r: [c, -14.8, d, -7.6], ri: 's', von: 1, nach: 2 }]), { r: [-12.6, -14.8, -10.6, -8.8], ri: 'n', von: 2, nach: 3, art: 'stahl' },
    { r: [-14, 23, 14, 31], ri: 'n', von: { y: 0 }, nach: 1, art: 'block', gel: false, farbe: F.kalkstein }, { r: [28.9, -9.6, 30.5, -3.6], ri: 's', von: { y: 0 }, nach: 1, art: 'stahl' },
  ],
  saeulen: [
    ...[-12, -7.2, -2.4, 2.4, 7.2, 12].map(x => [x, 22, 0.62, H1, H3 - 0.6, F.kalkstein]), ...[-9.5, 9.5].flatMap(x => [-2.6, 3.1, 8.9, 14.6].map(z => [x, z, 0.36, H1, H2 - 0.3, F.marmorgruen])), ...[-9.5, 9.5].flatMap(x => [-2.6, 3.1, 8.9, 14.6].map(z => [x, z, 0.3, H2, H3 - 0.3, F.marmorgruen])),
  ],
  extra({ T, S, kasten, optik, nah, F: f }) {
    // Terrasse mit Säulenvorhalle und Giebel; darunter Durchgang zu den Kellertüren
    kasten(-14.4, 14.4, H1 - 0.35, H1, 17.9, 23, f.kalkstein); for (const s of [-1, 1]) { kasten(s * 14.4 - 0.4, s * 14.4 + 0.4, 0, H1 + 0.9, 22.4, 31, f.sandstein); kasten(s * 14.2 - 0.15, s * 14.2 + 0.15, H1, H1 + 1, 18, 22.4, f.kalkstein); optik(() => kasten(s * 14.4 - 0.5, s * 14.4 + 0.5, H1 + 0.9, H1 + 1.05, 22.3, 31.1, f.kalkstein)); }
    kasten(-14, 14, 0, H1 - 0.35, 22.4, 23, f.sandstein); kasten(-13.4, 13.4, H3 - 0.6, H3 + 0.9, 18, 23, f.kalkstein); kasten(-13.8, 13.8, H3 + 0.6, H3 + 0.95, 17.8, 23.4, f.kalkstein); { const s = new T.Shape(); s.moveTo(-13.8, 0); s.lineTo(0, 3.6); s.lineTo(13.8, 0); S.add(f.kalkstein, new T.ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: false }).translate(0, H3 + 0.95, 18)); optik(() => { const r = new T.Shape(); r.moveTo(-11.8, 0.35); r.lineTo(0, 3.1); r.lineTo(11.8, 0.35); S.add(f.sandstein, new T.ExtrudeGeometry(r, { depth: 0.05, bevelEnabled: false }).translate(0, H3 + 0.95, 23.2)); }); }
    // Podest der Stahltreppe am Handelssaal
    kasten(28, 30.6, H1 - 0.1, H1, -3.6, -0.9, f.stahl); for (const v of [0.5, 0.98]) { kasten(30.5, 30.56, H1 + v, H1 + v + 0.05, -3.6, -0.9, f.stahl); kasten(28.1, 30.56, H1 + v, H1 + v + 0.05, -0.95, -0.9, f.stahl); } kasten(30.4, 30.55, 0, H1, -1.05, -0.9, f.stahl); kasten(30.4, 30.55, 0, H1, -3.5, -3.35, f.stahl);
    // Dach: Oberlichter über der Kassenhalle und Klimageräte als Deckung
    for (const x of [-5, 5]) { kasten(x - 3.4, x + 3.4, H3, H3 + 0.7, 1, 11, f.kalkstein); S.setz(f.glas, new T.BoxGeometry(3.7, 0.06, 9.8), [x - 1.7, H3 + 1.35, 6], [0, 0, 0.38]); S.setz(f.glas, new T.BoxGeometry(3.7, 0.06, 9.8), [x + 1.7, H3 + 1.35, 6], [0, 0, -0.38]); for (const q of [1.12, 10.73]) { const s = new T.Shape(); s.moveTo(-3.38, 0); s.lineTo(0, 1.32); s.lineTo(3.38, 0); S.add(f.kalkstein, new T.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false }).translate(x, H3 + 0.7, q)); } // Stirnseiten zu
      optik(() => { if (nah) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) S.setz(f.stahl, new T.BoxGeometry(3.7, 0.08, 0.06), [x + s * 1.7, H3 + 1.38, 1.4 + i * 1.15], [0, 0, -s * 0.38]); }); }
    for (const [x, z] of [[-20, 10], [-22, -10], [20, -10], [21, 6]]) { kasten(x - 1.4, x + 1.4, H3, H3 + 1.6, z - 1, z + 1, f.blank); optik(() => { if (nah) for (let i = 0; i < 9; i++) kasten(x - 1.3, x + 1.3, H3 + 0.3 + i * 0.13, H3 + 0.35 + i * 0.13, z + 1, z + 1.03, f.dunkel); }); }
  },
});
