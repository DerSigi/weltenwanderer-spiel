// Kostüm-Baukasten: Ein Outfit ist eine kurze Beschreibung aus Körper, Kopf, Hut und Zubehör.
// So entstehen die Serien (serien-*.js). Alle Teile sitzen in Gelenkkoordinaten (Blick nach -Z, rechts = +X).
//
//   outfit('id', 'Name', 'rare', 'Beschreibung', {
//     k: ['anzug', { farbe, hose, stiefel, hand }],      // Körper
//     h: ['mensch', { haut, haar, frisur, bart }],        // Kopf
//     hut: ['krone', { farbe }],                          // Kopfbedeckung (mehrere: [[…], […]])
//     z: [['umhang', { farbe }], ['emblem', { form }]],   // Zubehör
//   })
import { CatmullRomCurve3, Vector3 } from 'three';
import { schlauch, flaeche, doppelt, xf, box, kissen, sph, cyl, ring, rohr, cone, dreh, schale, platte, form, richte, setze, feder, fell, gewichte, stufe, misch, rausch, wuerfel, kurve } from '../bausatz.js';
import { PI, sin, cos, SEITEN, ansicht, amHals, amBein, umhang, schoss, kapuze, kulleraugen, pelzkragen, schal, niet } from './teile.js';

const abs = Math.abs;
/** Vorderfläche des Rumpfs (z) je Höhe, damit Aufdrucke bündig aufliegen. */
const brustZ = (y) => -kurve([[0.45, 0.085], [0.38, 0.112], [0.27, 0.123], [0.15, 0.113], [0.05, 0.11], [-0.05, 0.115]], y)[0];

// ---------- Formen (2D, Höhe etwa 1) ----------
const stern = (n, innen) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * PI * 2, r = i % 2 ? innen : 0.5; return [sin(a) * r, cos(a) * r]; });
const vieleck = (n, dreh_ = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + dreh_; return [sin(a) * 0.5, cos(a) * 0.5]; });
export const FORMEN = {
  stern: stern(5, 0.21), sonne: stern(10, 0.32), zacke: stern(8, 0.18), raute: [[0, 0.55], [0.38, 0], [0, -0.55], [-0.38, 0]],
  kreis: vieleck(24), sechseck: vieleck(6), dreieck: [[0, -0.5], [0.52, 0.42], [-0.52, 0.42]],
  blitz: [[0.12, 0.55], [-0.3, -0.03], [-0.02, -0.03], [-0.14, -0.55], [0.3, 0.08], [0.02, 0.08]],
  herz: Array.from({ length: 28 }, (_, i) => { const t = i / 28 * PI * 2; return [sin(t) ** 3 * 0.5, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 32]; }),
  schild: [[-0.45, 0.45], [0.45, 0.45], [0.42, -0.05], [0, -0.55], [-0.42, -0.05]],
  mond: [...Array.from({ length: 15 }, (_, i) => { const a = 0.55 + i / 14 * (PI * 2 - 1.1); return [sin(a) * 0.5, cos(a) * 0.5]; }), ...Array.from({ length: 11 }, (_, i) => { const a = -1.05 - i / 10 * (PI * 2 - 2.1); return [sin(a) * 0.36, cos(a) * 0.36 + 0.14]; })],
  tropfen: [[0, 0.55], [0.3, 0.05], [0.34, -0.2], [0.2, -0.45], [0, -0.52], [-0.2, -0.45], [-0.34, -0.2], [-0.3, 0.05]],
  kreuz: [[-0.16, 0.5], [0.16, 0.5], [0.16, 0.16], [0.5, 0.16], [0.5, -0.16], [0.16, -0.16], [0.16, -0.5], [-0.16, -0.5], [-0.16, -0.16], [-0.5, -0.16], [-0.5, 0.16], [-0.16, 0.16]],
  fledermaus: [[0, 0.12], [0.08, 0.28], [0.13, 0.1], [0.55, 0.3], [0.42, 0], [0.5, -0.22], [0.25, -0.12], [0.12, -0.3], [0, -0.16], [-0.12, -0.3], [-0.25, -0.12], [-0.5, -0.22], [-0.42, 0], [-0.55, 0.3], [-0.13, 0.1], [-0.08, 0.28]],
  krone: [[-0.5, -0.3], [-0.55, 0.3], [-0.25, 0.02], [0, 0.45], [0.25, 0.02], [0.55, 0.3], [0.5, -0.3]],
};
/** Flache Form in XY, Dicke nach vorn (-Z), Mitte bei (x, y, z). */
export const plakette = (name, gross, x, y, z, dicke = 0.006) => xf(platte(form(FORMEN[name].map(([a, b]) => [a * gross, b * gross])), dicke, 0.0015, 4), x, y, z - dicke);

// ---------- Körper ----------
const grund = (b, K, o, { ob, obHose, falten = 1, knie = false, stiefel = true, hand = 'leder', weit = 0, grob = 0.82, bein = {} } = {}) => {
  K.kleidung(b, { ob, obHose, falten, knie, stiefel, knoechel: { ob: obHose, ...bein }, handschuhe: o.hand === 'haut' ? false : hand, weit, grob });
  if (o.hand === 'haut') for (const [, s] of SEITEN) K.hand(b, s, 'haut', 'haut', { handschuh: false });
};
const hosenbund = (b, farbe, ob = 'leder', schnalle = 0xc9a24a) => {
  b.add('hips', farbe, ob, flaeche(30, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.006 : 0; return [sin(a) * (0.181 + d), 0.032 - v * 0.052, 0.004 + cos(a) * (0.132 + d)]; }));
  b.add('hips', schnalle, 'messing', kissen(0.058, 0.042, 0.014, 0, 0.006, -0.134, 0, 0, 0, { e: 0.25 }));
};
/** Gewölbte Platte, der Brust oder dem Rücken angepasst (s = 1 vorn, -1 hinten). */
const harnisch = (K, w, h, y, s = 1) => K.biege(kissen(w, h, 0.05, 0, y, -s * 0.138, 0, 0, 0, { e: 0.34, nu: 22, nv: 9 }), 1.9, s);

export const KOERPER = {
  /** Glatter Ganzkörperanzug; muster = Farbe für Seitenstreifen und Stulpen. */
  anzug(b, K, o) {
    grund(b, K, o, { ob: 'satin', obHose: 'satin', falten: 0.35, hand: 'gummi' });
    if (o.guertel !== false) hosenbund(b, o.guertel ?? 'akzent', 'leder');
    for (const [n, s] of SEITEN) {
      b.add('foreArm' + n, 'akzent', 'vinyl', flaeche(18, 3, (u, v) => { const a = u * PI * 2, r = misch(0.058, 0.043, v) + (v === 0 || v === 1 ? -0.008 : 0); return [cos(a) * r, -0.07 - v * 0.15, sin(a) * r]; }));
      b.add('shin' + n, 'akzent', 'vinyl', flaeche(18, 3, (u, v) => { const a = u * PI * 2, r = misch(0.078, 0.06, v) + (v === 0 || v === 1 ? -0.01 : 0); return [cos(a) * r, -0.17 - v * 0.16, 0.004 + sin(a) * r]; }));
    }
  },
  /** Einsatzkleidung; weste/rucksack abschaltbar. */
  einsatz(b, K, o) { grund(b, K, o, { ob: o.ob || 'tarn', obHose: o.ob || 'tarn', knie: true }); K.guertel(b); if (o.weste !== false) K.weste(b); if (o.rucksack) K.rucksack(b); },
  /** Alltagskleidung: Pullover und Hose. */
  freizeit(b, K, o) {
    grund(b, K, o, { ob: o.ob || 'wolle', obHose: o.obHose || 'cordura', falten: 1.2, hand: 'wolle' }); hosenbund(b, 'gurt', 'leder', 0x9a9a9a);
    b.add('torso', 'akzent', 'wolle', flaeche(32, 3, (u, v) => { const a = u * PI * 2; return [sin(a) * 0.079, 0.492 - v * 0.028, 0.012 + cos(a) * 0.076]; }));
  },
  /** Sakko mit Hemd und Krawatte bzw. Fliege. */
  smoking(b, K, o) {
    grund(b, K, o, { ob: 'satin', obHose: 'satin', falten: 0.6, hand: 'leder' }); hosenbund(b, 0x141416);
    b.add('torso', 0xe8e6df, 'satin', doppelt(flaeche(6, 10, (u, v) => { const y = misch(0.455, 0.09, v), w = 0.115 * (1 - v * 0.85) + 0.012, x = (u - 0.5) * w; return [x, y, brustZ(y) - 0.004 + x * x * 1.6]; }, { offen: true, dreh: true })));
    for (const s of [-1, 1]) b.add('torso', 'akzent', 'satin', gewichte(K.schlaufe([[s * 0.022, 0.475, -0.075], [s * 0.075, 0.38, -0.122], [s * 0.05, 0.26, -0.128], [s * 0.012, 0.11, -0.118]], 0.036, 0.006, 14, [1, 0, 0]), K.gewTorso));
    if (o.fliege) for (const s of [-1, 1]) b.add('torso', 0x8a1420, 'satin', kissen(0.036, 0.026, 0.014, s * 0.022, 0.44, -0.108, 0, 0, s * 0.2, { e: 0.5 }));
    else b.add('torso', o.krawatte ?? 0x8a1420, 'satin', xf(platte(form([[-0.012, 0.2], [0.012, 0.2], [0.022, -0.01], [0, -0.045], [-0.022, -0.01]]), 0.004, 0.0015), 0, 0.235, -0.134));
    for (const y of [0.2, 0.13]) b.add('torso', 0xc9a24a, 'messing', xf(cyl(0.008, 0.008, 0.004, 10), 0.04, y, brustZ(y) - 0.003, PI / 2));
  },
  /** Plattenrüstung; leder = Unterzeug. */
  ruestung(b, K, o) {
    grund(b, K, o, { ob: 'cordura', obHose: 'cordura', falten: 0.4, hand: 'metall', grob: 0.75 }); const ob = o.ob || 'metall';
    b.add('torso', 'platte', ob, harnisch(K, 0.31, 0.34, 0.25), harnisch(K, 0.31, 0.34, 0.25, -1));
    b.add('torso', 'akzent', ob, K.biege(kissen(0.3, 0.035, 0.058, 0, 0.09, -0.136, 0, 0, 0, { e: 0.3 }), 1.9), K.biege(kissen(0.26, 0.03, 0.055, 0, 0.415, -0.128, 0, 0, 0, { e: 0.3 }), 1.9));
    b.add('hips', 'platte', ob, gewichte(flaeche(34, 5, (u, v) => { const a = u * PI * 2, r = 1 + 0.12 * v + (Math.round(u * 34) % 2 ? 0.015 : 0), d = v === 0 ? -0.01 : 0; return [sin(a) * (0.188 * r + d), 0.045 - v * 0.16, 0.004 + cos(a) * (0.14 * r + d)]; }), amBein));
    hosenbund(b, 'akzent', 'leder', 0xc9a24a);
    for (const [n, s] of SEITEN) {
      for (const [r, y] of [[0.088, 0.008], [0.082, -0.045]]) b.add('arm' + n, y > 0 ? 'platte' : 'akzent', ob, xf(schale(r, 0, PI * 2, 0, 1.35, 18, 6), -s * 0.002, y, 0, 0, 0, -s * 0.3, 1, 0.9, 1.05));
      b.add('foreArm' + n, 'platte', ob, flaeche(18, 4, (u, v) => { const a = u * PI * 2, r = misch(0.062, 0.047, v) + (v === 0 || v === 1 ? -0.01 : 0); return [cos(a) * r, -0.04 - v * 0.19, sin(a) * r]; }));
      b.add('leg' + n, 'platte', ob, K.biege(kissen(0.12, 0.26, 0.05, 0, -0.22, -0.082, 0, 0, 0, { e: 0.45 }), 5));
      b.add('shin' + n, 'platte', ob, K.biege(kissen(0.115, 0.29, 0.05, 0, -0.19, -0.056, 0, 0, 0, { e: 0.5 }), 5), sph(0.048, 0, 0, -0.06, 1, 1, 0.8));
    }
  },
  /** Langes Gewand mit weiten Ärmeln. */
  robe(b, K, o) {
    grund(b, K, o, { ob: 'wolle', obHose: 'wolle', falten: 1, hand: 'leder' });
    const saum = o.lang ?? 0.72;
    b.add('hips', 'jacke', 'wolle', gewichte(doppelt(flaeche(40, 10, (u, v) => { const a = u * PI * 2, f = sin(a * 9) * 0.012 * v, w = 0.13 * v; return [sin(a) * (0.186 + w + f), 0.03 - v * saum, 0.004 + cos(a) * (0.137 + w + f), 0.92 + f * 9]; }, { offen: false, dreh: false })), (x, y) => amBein(x, y)));
    b.add('hips', 'akzent', 'satin', gewichte(flaeche(40, 2, (u, v) => { const a = u * PI * 2, f = sin(a * 9) * 0.012, y = 0.03 - saum + 0.05 * (1 - v); return [sin(a) * (0.319 + f), y, 0.004 + cos(a) * (0.27 + f)]; }), (x, y) => amBein(x, y)));
    hosenbund(b, 'akzent', 'satin');
    for (const [n] of SEITEN) b.add('foreArm' + n, 'jacke', 'wolle', doppelt(flaeche(18, 5, (u, v) => { const a = u * PI * 2, r = 0.052 + 0.05 * v * v; return [cos(a) * r, -0.03 - v * 0.19, sin(a) * r + 0.015 * v]; }, { dreh: false })));
    if (o.stola !== false) for (const s of [-1, 1]) b.add('torso', 'akzent', 'satin', gewichte(K.schlaufe([[s * 0.06, 0.475, -0.07], [s * 0.08, 0.38, -0.125], [s * 0.072, 0.2, -0.13], [s * 0.07, 0.03, -0.122]], 0.04, 0.007, 14, [1, 0, 0]), K.gewTorso));
  },
  /** Offener langer Mantel über Hemd. */
  mantel(b, K, o) {
    grund(b, K, o, { ob: o.ob || 'leder_alt', obHose: 'cordura', hand: 'leder' }); hosenbund(b, 'gurt');
    schoss(b, 'jacke', o.ob || 'leder_alt', { a0: -2.55, a1: 2.55, lang: o.lang ?? 0.5, weit: 0.1, falten: 6, nu: 30, nv: 10, dick: 0.012 });
    for (const s of [-1, 1]) b.add('torso', 'akzent', o.ob || 'leder_alt', gewichte(K.schlaufe([[s * 0.04, 0.478, -0.072], [s * 0.1, 0.4, -0.118], [s * 0.052, 0.24, -0.128]], 0.052, 0.01, 12, [1, 0, 0]), K.gewTorso));
    for (const y of [0.18, 0.11, 0.04]) b.add('torso', 0xc9a24a, 'messing', sph(0.011, 0.045, y, brustZ(y) - 0.004, 1, 1, 0.6));
  },
  /** Weiches Fellkostüm mit hellem Bauch (Maskottchen, Tiere). */
  fell(b, K, o) {
    grund(b, K, o, { ob: 'wolle', obHose: 'wolle', falten: 0.25, stiefel: false, hand: 'wolle', weit: 0.008, bein: { dick: 0.072, fein: 0.058 } });
    if (o.bauch !== false) b.add('torso', 'bauch', 'filz', gewichte(doppelt(flaeche(16, 12, (u, v) => { const a = (u - 0.5) * 2, h = sin(v * PI) ** 0.5, y = 0.43 - v * 0.46; return [a * 0.125 * h, y, brustZ(y) - 0.012 - 0.022 * h * (1 - a * a) + a * a * 0.03]; }, { offen: true, dreh: true })), K.gewTorso));
    for (const [n, s] of SEITEN) {
      b.add('foot' + n, 'jacke', 'wolle', kissen(0.14, 0.11, 0.25, 0, -0.035, -0.055, 0, 0, 0, { e: 0.7, knitter: 0.004, nu: 18, nv: 9 }));
      for (let i = -1; i <= 1; i++) b.add('foot' + n, 'bauch', 'filz', sph(0.022, i * 0.038, -0.055, -0.175, 1, 0.8, 0.9, 8, 5));
      const t = kissen(0.095, 0.12, 0.11, s * 0.004, -0.04, 0, 0, 0, 0, { e: 0.8, knitter: 0.003, nu: 14, nv: 8 }); b.add('palm' + n, 'jacke', 'wolle', t);
    }
    pelzkragen(b, 'jacke', { r: 0.088, dick: 0.028, n: 220, ob: 'wolle' });
  },
  /** Gerippe auf schwarzem Anzug. */
  skelett(b, K, o) {
    grund(b, K, o, { ob: 'satin', obHose: 'satin', falten: 0.3, hand: 'gummi' }); const F = 'knochen', O = 'keramik';
    b.add('torso', F, O, box(0.022, 0.34, 0.012, 0, 0.24, -0.122));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 0.37 - i * 0.052, w = 0.15 - i * 0.012; b.add('torso', F, O, rohr([[s * 0.012, y, brustZ(y) - 0.004], [s * w * 0.55, y + 0.006, brustZ(y) - 0.004], [s * w, y - 0.018, brustZ(y) + 0.035]], 0.0085, 10, 5)); }
    b.add('hips', F, O, kissen(0.19, 0.075, 0.02, 0, -0.01, -0.115, 0, 0, 0, { e: 0.8 }));
    for (const [n] of SEITEN) for (const [teil, y, l, z, r] of [['arm', -0.14, 0.2, -0.066, 0.011], ['foreArm', -0.12, 0.18, -0.052, 0.009], ['leg', -0.22, 0.3, -0.094, 0.014], ['shin', -0.2, 0.3, -0.066, 0.012]]) {
      b.add(teil + n, F, O, cyl(r, r, l, 8, 0, y, z)); for (const e of [-1, 1]) b.add(teil + n, F, O, sph(r * 1.7, 0, y + e * l / 2, z, 1, 0.8, 0.7, 8, 5));
    }
  },
  /** Segmentierter Blech- und Lackkörper mit Leuchtfeld. */
  roboter(b, K, o) {
    grund(b, K, o, { ob: 'gummi', obHose: 'gummi', falten: 0.15, hand: 'metall', stiefel: false, grob: 0.75, bein: { dick: 0.058, fein: 0.05 } }); const ob = o.ob || 'blech';
    b.add('torso', 'platte', ob, kissen(0.37, 0.27, 0.27, 0, 0.3, 0, 0, 0, 0, { e: 0.3 }), kissen(0.29, 0.11, 0.22, 0, 0.09, 0, 0, 0, 0, { e: 0.35 }));
    b.add('torso', 'licht', 'glimmen', plakette(o.form || 'kreis', 0.075, 0, 0.3, -0.137));
    b.add('torso', 'akzent', ob, ring(0.05, 0.009, 0, 0.3, -0.137, 0, 0, 0), kissen(0.1, 0.012, 0.01, 0, 0.12, -0.112), kissen(0.1, 0.012, 0.01, 0, 0.085, -0.112));
    b.add('hips', 'platte', ob, kissen(0.31, 0.12, 0.22, 0, -0.03, 0, 0, 0, 0, { e: 0.35 }));
    for (const [n, s] of SEITEN) {
      b.add('arm' + n, 'akzent', ob, sph(0.078, -s * 0.004, 0, 0, 1, 1, 1, 14, 9)); b.add('arm' + n, 'platte', ob, kissen(0.105, 0.17, 0.105, 0, -0.15, 0, 0, 0, 0, { e: 0.3 }));
      b.add('foreArm' + n, 'platte', ob, kissen(0.112, 0.17, 0.112, 0, -0.14, 0, 0, 0, 0, { e: 0.35 })); b.add('foreArm' + n, 'licht', 'glimmen', box(0.012, 0.09, 0.006, 0, -0.13, -0.058));
      b.add('leg' + n, 'platte', ob, kissen(0.135, 0.25, 0.15, 0, -0.2, 0, 0, 0, 0, { e: 0.3 })); b.add('shin' + n, 'akzent', ob, sph(0.058, 0, 0, -0.035, 1, 1, 0.9, 12, 8));
      b.add('shin' + n, 'platte', ob, kissen(0.13, 0.27, 0.14, 0, -0.22, 0, 0, 0, 0, { e: 0.3 })); b.add('foot' + n, 'platte', ob, kissen(0.14, 0.1, 0.25, 0, -0.035, -0.05, 0, 0, 0, { e: 0.35 }));
    }
  },
  /** Großer Schaumstoffkörper um den Rumpf (Essen, Dinge). profil = [[Höhe, Radius], …] von unten nach oben. */
  schaum(b, K, o) {
    grund(b, K, o, { ob: 'stoff', obHose: 'stoff', falten: 0.6, hand: 'wolle' });
    const prof = o.profil, y0 = prof[0][0], y1 = prof[prof.length - 1][0], tief = o.tief ?? 0.8;
    const g = flaeche(44, 24, (u, v) => {
      const a = u * PI * 2, y = misch(y0, y1, v), r = kurve(prof, y)[0], k = 1 + (o.rillen ? o.rillen * abs(sin(a * 7)) : 0) + 0.015 * rausch(cos(a) * 4, y * 14, sin(a) * 4), ende = v === 0 || v === 1 ? 0.35 : 1;
      return [sin(a) * r * k * ende, y, cos(a) * r * k * tief * ende];
    });
    b.add('torso', 'fuell', o.ob || 'schaum', gewichte(g, () => ['torso', 1]));
    const vorn = (y, x = 0) => { const r = kurve(prof, y)[0]; return -tief * Math.sqrt(Math.max(0.0004, r * r - x * x)) - 0.004; };
    for (const [y, f, dick = 0.022] of o.baender || []) { const r = kurve(prof, y)[0]; b.add('torso', f, 'schaum', xf(ring(r, dick, 0, 0, 0, PI / 2, 0, 0, 1, 1, 1, 40, 8), 0, y, 0, 0, 0, 0, 1.02, 1, tief * 1.03)); }
    if (o.tupfen) { const [f, n, gr] = o.tupfen, R = wuerfel(7); for (let i = 0; i < n; i++) { const a = R() * PI * 2, y = misch(y0, y1, 0.12 + R() * 0.76), r = kurve(prof, y)[0]; b.add('torso', f, 'vinyl', richte(sph(gr, 0, 0, 0, 1, 0.35, 1, 10, 5), [sin(a) * r * 1.01, y, cos(a) * r * tief * 1.01], [sin(a), 0, cos(a) / tief])); } }
    if (o.gesicht) { const y = o.gesicht; for (const s of [-1, 1]) { b.add('torso', 0xf4f2ea, 'lack', sph(0.035, s * 0.062, y, vorn(y, 0.062), 1, 1.1, 0.45)); b.add('torso', 0x111111, 'lack', sph(0.017, s * 0.058, y - 0.004, vorn(y, 0.058) - 0.014, 1, 1.1, 0.45)); } b.add('torso', 0x3a1410, 'gummi', rohr([[-0.07, y - 0.065, vorn(y - 0.065, 0.07)], [0, y - 0.095, vorn(y - 0.095) - 0.006], [0.07, y - 0.065, vorn(y - 0.065, 0.07)]], 0.009, 16, 6)); }
    return vorn;
  },
};

// ---------- Köpfe ----------
const haarFrisur = (b, K, o) => {
  const f = o.frisur || 'kurz', H = 'haar';
  if (f === 'glatze') return;
  if (f === 'kurz') K.haarschnitt(b, 1.3, o.saat || 3);
  if (f === 'voll') K.haarschnitt(b, 2.6, o.saat || 3);
  if (f === 'lang') { K.haarschnitt(b, 2, o.saat || 4); b.add('head', H, 'haar', gewichte(doppelt(flaeche(20, 10, (u, v) => { const a = (u - 0.5) * 3.5, f_ = sin(u * 34) * 0.006; return [sin(a) * (0.098 + 0.035 * v + f_), 0.225 - v * 0.3, 0.012 + cos(a) * (0.11 + 0.03 * v + f_), 0.8 + f_ * 30]; }, { offen: true, dreh: false })), amHals)); }
  if (f === 'stachel') { K.haarschnitt(b, 1.4, 5); const R = wuerfel(o.saat || 9); for (let i = 0; i < 26; i++) { const a = i * 2.39996, t = 0.08 + 1.15 * Math.sqrt(i / 26), n = [sin(a) * sin(t), cos(t), cos(a) * sin(t) * (cos(a) > 0 ? 1 : 0.55)]; b.add('head', H, 'haar', richte(cone(0.028, 0.1 + 0.07 * R(), 5, 0, 0.04, 0), [n[0] * 0.084, 0.2 + n[1] * 0.085, 0.012 + n[2] * 0.098], [n[0], n[1] + 0.35, n[2] + 0.45])); } }
  if (f === 'irokese') { K.haarschnitt(b, 0.35, 2); for (let i = 0; i < 9; i++) { const t = -0.85 + i * 0.27, n = [0, cos(t), sin(t)]; b.add('head', H, 'haar', richte(cone(0.02, 0.085, 5, 0, 0.04, 0), [0, 0.2 + n[1] * 0.088, 0.012 + n[2] * 0.1], [0, n[1], n[2] + 0.25])); } }
  if (f === 'dutt') { K.haarschnitt(b, 1.2, 6); const q = sph(0.05, 0, 0.3, 0.045); b.add('head', H, 'haar', q, fell(q, { n: 140, lang: 0.02, dick: 0.0018, neig: [1, 0.2, 0] })); }
  if (f === 'zopf') { K.haarschnitt(b, 1.6, 7); for (let i = 0; i < 7; i++) b.add('head', H, 'haar', gewichte(sph(0.037 - i * 0.0035, 0, 0.2 - i * 0.048, 0.118 + 0.03 * sin(i * 0.5), 1, 0.85, 0.85, 10, 7), amHals)); b.add('head', 'akzent', 'stoff', gewichte(sph(0.018, 0, -0.13, 0.13, 1, 0.7, 1, 8, 5), amHals)); }
  if (f === 'locken') { const R = wuerfel(o.saat || 2); for (let i = 0; i < 70; i++) { const a = i * 2.39996, t = 0.06 + 1.55 * Math.sqrt(i / 70), x = sin(a) * sin(t), z = cos(a) * sin(t); if (z < -0.5 && t > 0.9) continue; b.add('head', H, 'haar', sph(0.032 + 0.012 * R(), x * 0.098, 0.2 + cos(t) * 0.1, 0.018 + z * 0.112, 1, 1, 1, 8, 6)); } }
};
const augenPaar = (b, farbe, ob, { y = 0.172, x = 0.036, z = -0.098, r = 0.019 } = {}) => { for (const s of [-1, 1]) b.add('head', farbe, ob, sph(r, s * x, y, z, 1.25, 0.6, 0.45, 12, 8)); };
const hals = (b, farbe, ob = 'gummi', r = 0.058) => b.add('torso', farbe, ob, cyl(r * 0.92, r, 0.11, 16, 0, 0.49, 0.008));

export const KOEPFE = {
  /** Gesicht mit Frisur und Bart. */
  mensch(b, K, o) {
    K.kopf(b, { haare: 0, bart: o.bart ?? 0, saat: o.saat || 3, zartesGesicht: !!o.zart, wimpern: !!o.zart });
    haarFrisur(b, K, o);
    if (o.vollbart) { const g = kissen(0.115, 0.11 + o.vollbart, 0.06, 0, 0.055 - o.vollbart / 2, -0.07, 0.12, 0, 0, { e: 0.9, knitter: 0.006, nu: 20, nv: 10 }); b.add('head', 'bart', 'haar', g, fell(g, { n: 380, lang: 0.028, dick: 0.0016, neig: [0, -2, -0.3] })); b.add('head', 'bart', 'haar', rohr([[-0.055, 0.1, -0.09], [-0.022, 0.118, -0.107], [0, 0.113, -0.11], [0.022, 0.118, -0.107], [0.055, 0.1, -0.09]], 0.0085, 14, 6)); }
  },
  /** Sturmhaube mit Augenschlitz (Ninja, Spezialeinheit). */
  maske(b, K, o) { K.kopf(b, { sturmhaube: true, haare: 0, bart: 0 }); if (o.augen) augenPaar(b, o.augen, 'glimmen', { z: -0.094, y: 0.167, r: 0.013 }); },
  /** Geschlossener Helm mit Visier. */
  visier(b, K, o) {
    hals(b, 'schwarz');
    b.add('head', 'platte', o.ob || 'lack', kissen(0.235, 0.265, 0.26, 0, 0.18, 0.006, 0, 0, 0, { e: 0.82, nu: 28, nv: 16 }));
    b.add('head', 'licht', o.matt ? 'lack' : 'glimmen', gewichte(flaeche(24, 6, (u, v) => { const a = (u - 0.5) * 2.1, y = misch(0.215, o.gross ? 0.11 : 0.16, v), r = 0.1215 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.18) / 0.15) ** 2 * 0.55)) + 0.0045; return [sin(a) * r * 0.98, y, 0.006 - cos(a) * r * 1.06]; }, { offen: true, dreh: true }), () => ['head', 1]));
    for (const s of [-1, 1]) b.add('head', 'akzent', 'metall', xf(cyl(0.036, 0.04, 0.03, 16), s * 0.12, 0.165, 0.012, 0, 0, PI / 2));
    b.add('head', 'akzent', o.ob || 'lack', rohr([[0, 0.265, -0.095], [0, 0.318, 0.0], [0, 0.27, 0.105]], 0.011, 18, 8));
  },
  /** Kantiger Roboterkopf mit Leuchtaugen und Antenne. */
  blechkopf(b, K, o) {
    hals(b, 'schwarz');
    b.add('head', 'platte', o.ob || 'blech', kissen(0.225, 0.21, 0.205, 0, 0.175, 0.005, 0, 0, 0, { e: 0.22 }));
    b.add('head', 'schwarz', 'lack', kissen(0.18, 0.085, 0.02, 0, 0.19, -0.097, 0, 0, 0, { e: 0.3 }));
    for (const s of [-1, 1]) { b.add('head', 'licht', 'glimmen', sph(0.022, s * 0.043, 0.19, -0.106, 1, 1, 0.4)); b.add('head', 'akzent', 'metall', xf(cyl(0.032, 0.032, 0.035, 14), s * 0.122, 0.175, 0.005, 0, 0, PI / 2)); }
    for (let i = -3; i <= 3; i++) b.add('head', 'akzent', 'metall', box(0.008, 0.032, 0.008, i * 0.019, 0.108, -0.099));
    if (o.antenne !== false) { b.add('head', 'akzent', 'metall', cyl(0.004, 0.004, 0.08, 8, 0, 0.315, 0)); b.add('head', 'licht', 'glimmen', sph(0.017, 0, 0.36, 0)); }
  },
  /** Tierkopf. ohren: rund, spitz, lang, haenge, keine; schnauze: kurz, lang, schnabel, ruessel, keine. */
  tier(b, K, o) {
    hals(b, 'fell', 'wolle', 0.075);
    const F = o.ob || 'wolle', kopf = kissen(0.27, 0.245, 0.245, 0, 0.19, 0.008, 0, 0, 0, { e: 0.86, nu: 28, nv: 16 }); b.add('head', 'fell', F, kopf);
    if (o.flaum !== false && F === 'wolle') b.add('head', 'fell', F, fell(kopf, { n: 520, lang: 0.016, dick: 0.0016, neig: [0, -0.8, 0.2], filter: (x, y, z) => z > -0.06 }));
    const s_ = o.schnauze || 'kurz';
    if (s_ === 'kurz' || s_ === 'lang') { const l = s_ === 'lang' ? 0.14 : 0.075; b.add('head', 'bauch', F, kissen(0.125, 0.085, l, 0, 0.14, -0.1 - l / 2 + 0.02, 0.08, 0, 0, { e: 0.8 })); b.add('head', 'nase', 'gummi', sph(0.027, 0, 0.165, -0.085 - l, 1.25, 0.85, 0.9)); b.add('head', 0x2a1612, 'gummi', rohr([[-0.035, 0.12, -0.08 - l], [0, 0.11, -0.09 - l], [0.035, 0.12, -0.08 - l]], 0.005, 10, 5)); }
    if (s_ === 'schnabel') { b.add('head', 'nase', 'vinyl', xf(cone(0.062, 0.14, 20), 0, 0.148, -0.175, -PI / 2, 0, 0, 1.25, 1, 0.55)); b.add('head', 'nase', 'vinyl', xf(cone(0.048, 0.09, 20), 0, 0.122, -0.15, -PI / 2 - 0.12, 0, 0, 1.2, 1, 0.4)); }
    if (s_ === 'ruessel') { b.add('head', 'nase', F, xf(cyl(0.05, 0.056, 0.06, 20), 0, 0.14, -0.135, PI / 2)); for (const s of [-1, 1]) b.add('head', 0x3a1a18, 'gummi', sph(0.012, s * 0.02, 0.14, -0.166, 0.8, 1.2, 0.4)); }
    const oh = o.ohren || 'rund';
    for (const s of [-1, 1]) {
      if (oh === 'rund') { b.add('head', 'fell', F, xf(sph(0.058, 0, 0, 0, 1, 1, 0.45), s * 0.115, 0.3, 0.015)); b.add('head', 'bauch', 'filz', xf(sph(0.033, 0, 0, 0, 1, 1, 0.4), s * 0.115, 0.3, -0.008)); }
      if (oh === 'spitz') { b.add('head', 'fell', F, xf(cone(0.058, 0.13, 14), s * 0.092, 0.335, 0.01, 0, 0, -s * 0.3, 1, 1, 0.55)); b.add('head', 'bauch', 'filz', xf(cone(0.032, 0.08, 10), s * 0.09, 0.325, -0.012, 0, 0, -s * 0.3, 1, 1, 0.35)); }
      if (oh === 'lang') { b.add('head', 'fell', F, xf(kissen(0.072, 0.25, 0.04, 0, 0.1, 0, 0, 0, 0, { e: 0.9 }), s * 0.062, 0.29, 0.02, 0.05, 0, -s * 0.16)); b.add('head', 'bauch', 'filz', xf(kissen(0.038, 0.19, 0.012, 0, 0.105, -0.018, 0, 0, 0, { e: 0.9 }), s * 0.062, 0.29, 0.02, 0.05, 0, -s * 0.16)); }
      if (oh === 'haenge') b.add('head', 'bauch', F, xf(kissen(0.04, 0.17, 0.095, 0, -0.06, 0, 0, 0, 0, { e: 0.85 }), s * 0.138, 0.27, 0.012, 0, 0, s * 0.22));
    }
    if (o.augen === 'boese') { augenPaar(b, o.augenfarbe ?? 0xffc21a, 'glimmen', { y: 0.215, x: 0.055, z: -0.108, r: 0.023 }); for (const s of [-1, 1]) b.add('head', 'fell', F, xf(box(0.06, 0.014, 0.02, 0, 0, 0), s * 0.056, 0.238, -0.114, 0, 0, s * 0.35)); }
    else kulleraugen(b, 0.055, o.augenhoch ?? 0.228, -0.102, o.augengross ?? 0.028, { blick: [0, -0.05] });
    if (o.zaehne) for (let i = -2; i <= 2; i++) if (i) b.add('head', 0xf2efe2, 'keramik', xf(cone(0.009, 0.028, 6), i * 0.022, 0.1, s_ === 'lang' ? -0.19 : -0.135, PI));
    if (o.streifen) { for (const [x, y, w] of [[-0.05, 0.285, 0.3], [0, 0.295, 0], [0.05, 0.285, -0.3]]) b.add('head', 'maehne', 'filz', xf(kissen(0.016, 0.055, 0.014, 0, 0, 0, 0, 0, 0, { e: 0.8 }), x, y, -0.105, 0.35, 0, w)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add('head', 'maehne', 'filz', xf(kissen(0.014, 0.018, 0.075, 0, 0, 0, 0, 0, 0, { e: 0.8 }), s * 0.134, 0.14 + i * 0.045, -0.02)); }
    if (o.maehne && !o.ringe && !o.streifen) { const R = wuerfel(3); for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2, r = 0.15 + 0.025 * R(); b.add('head', 'maehne', 'wolle', richte(cone(0.035, 0.11, 6, 0, 0.045, 0), [sin(a) * r * 0.92, 0.19 + cos(a) * r * 0.9, -0.01 + (i % 2) * 0.035], [sin(a), cos(a), 0.15])); } }
    if (o.ringe) for (const s of [-1, 1]) b.add('head', 'maehne', F, xf(sph(0.05, 0, 0, 0, 1.1, 1, 0.3), s * 0.058, 0.222, -0.092, 0, -s * 0.2, s * 0.3));
  },
  /** Geschnitzter Kürbis mit Glut darin. */
  kuerbis(b, K) {
    hals(b, 0x3d4a22, 'leder_alt');
    b.add('head', 0xd9731a, 'latex', flaeche(48, 14, (u, v) => { const a = u * PI * 2, t = v * PI, k = 1 + 0.1 * abs(sin(a * 5)), r = Math.max(0.02, sin(t)); return [sin(a) * r * 0.152 * k, 0.19 - cos(t) * 0.118 * k, 0.006 + cos(a) * r * 0.147 * k]; }));
    b.add('head', 0x4a5a26, 'leder_alt', rohr([[0, 0.3, 0.006], [0.008, 0.35, 0.0], [0.035, 0.375, -0.01]], 0.014, 8, 8));
    for (const s of [-1, 1]) b.add('head', 0xffb52e, 'licht', plakette('dreieck', 0.052, s * 0.052, 0.215, -0.158));
    b.add('head', 0xffb52e, 'licht', plakette('zacke', 0.035, 0, 0.175, -0.166));
    b.add('head', 0xffb52e, 'licht', xf(platte(form([[-0.085, 0.015], [-0.05, -0.02], [-0.025, -0.005], [0, -0.03], [0.025, -0.005], [0.05, -0.02], [0.085, 0.015], [0.05, -0.035], [0, -0.052], [-0.05, -0.035]]), 0.012, 0.001), 0, 0.14, -0.163));
  },
  /** Totenschädel. */
  schaedel(b, K, o) {
    hals(b, 'schwarz');
    b.add('head', 'knochen', 'keramik', kissen(0.2, 0.185, 0.215, 0, 0.21, 0.01, 0, 0, 0, { e: 0.9, nu: 26, nv: 14 }), kissen(0.12, 0.075, 0.11, 0, 0.11, -0.035, 0, 0, 0, { e: 0.55 }));
    for (const s of [-1, 1]) { b.add('head', 0x0a0a0a, 'gummi', sph(0.035, s * 0.043, 0.19, -0.082, 1, 1, 0.55)); b.add('head', o.augen ?? 0x39e0ff, 'glimmen', sph(0.012, s * 0.043, 0.19, -0.101)); }
    b.add('head', 0x0a0a0a, 'gummi', plakette('dreieck', 0.03, 0, 0.148, -0.099));
    for (let i = -3; i <= 3; i++) b.add('head', 'knochen', 'keramik', box(0.012, 0.022, 0.012, i * 0.014, 0.108, -0.09));
    b.add('head', 0x0a0a0a, 'gummi', box(0.1, 0.004, 0.006, 0, 0.109, -0.095));
  },
  /** Außerirdischer mit großen Augen. */
  alien(b, K, o) {
    hals(b, 'fell', 'latex', 0.04);
    b.add('head', 'fell', 'latex', flaeche(36, 18, (u, v) => { const a = u * PI * 2, y = -0.0 + v * 0.34 + 0.06, r = kurve([[0.06, 0.008], [0.09, 0.05], [0.14, 0.076], [0.22, 0.135], [0.31, 0.148], [0.37, 0.11], [0.4, 0.004]], y)[0]; return [sin(a) * r, y, 0.012 + cos(a) * r * 0.95]; }));
    for (const s of [-1, 1]) b.add('head', o.augen ?? 0x08090c, 'lack', xf(sph(0.046, 0, 0, 0, 1.25, 0.72, 0.45, 18, 12), s * 0.056, 0.205, -0.112, 0, -s * 0.3, s * 0.45));
    if (o.fuehler) for (const s of [-1, 1]) { b.add('head', 'fell', 'latex', rohr([[s * 0.06, 0.36, 0], [s * 0.1, 0.44, -0.01], [s * 0.14, 0.46, -0.03]], 0.008, 10, 6)); b.add('head', 'akzent', 'glimmen', sph(0.022, s * 0.14, 0.46, -0.03)); }
  },
  /** Schneemannkopf mit Möhrennase. */
  schneekopf(b, K) {
    hals(b, 0xf0f4f7, 'schaum');
    b.add('head', 0xf2f6f8, 'schaum', kissen(0.25, 0.235, 0.24, 0, 0.19, 0.005, 0, 0, 0, { e: 0.95, knitter: 0.004, nu: 28, nv: 16 }));
    for (const s of [-1, 1]) b.add('head', 0x15161a, 'lack', sph(0.018, s * 0.045, 0.22, -0.112));
    b.add('head', 0xe8701a, 'latex', xf(cone(0.024, 0.14, 12), 0, 0.18, -0.18, -PI / 2));
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.022; b.add('head', 0x15161a, 'guss', sph(0.0085, x, 0.125 + x * x * 7, -0.11 + x * x * 3)); }
  },
  /** Kugelförmiger Raumhelm mit Gesicht darin (offenes Visier). */
  raumhelm(b, K, o) {
    K.kopf(b, { haare: 0.9, bart: o.bart ?? 0, saat: 5 });
    const loch = (x, y, z) => z < -0.06 && ((x / 0.115) ** 2 + ((y - 0.17) / 0.11) ** 2) < 1;
    b.add('head', 'platte', 'lack', doppelt(flaeche(36, 20, (u, v) => { const a = u * PI * 2, t = 0.02 + v * 2.55; let x = sin(a) * sin(t) * 0.168, y = 0.19 + cos(t) * 0.17, z = 0.008 + cos(a) * sin(t) * 0.168; if (loch(x, y, z)) { const l = Math.hypot(x / 0.115, (y - 0.17) / 0.11) || 1; x /= l; y = 0.17 + (y - 0.17) / l; z = -Math.sqrt(Math.max(0, 0.168 ** 2 - x * x - (y - 0.19) ** 2)) + 0.008; } return [x, y, z]; }, { dreh: null })));
    b.add('head', 'akzent', 'metall', xf(ring(0.113, 0.011, 0, 0, 0, 0, 0, 0, 1, 1, 1, 40, 8), 0, 0.17, -0.123, -0.04));
    b.add('torso', 'akzent', 'metall', ring(0.095, 0.022, 0, 0.475, 0.008, PI / 2, 0, 0, 1, 1, 1, 30, 8));
    for (const s of [-1, 1]) b.add('head', 'akzent', 'metall', xf(cyl(0.032, 0.032, 0.03, 14), s * 0.165, 0.18, 0.012, 0, 0, PI / 2));
  },
  /** Würfelkopf (Würfel, Kasten, Fernseher): bild = 'smiley' | 'punkte' | 'gesicht'. */
  kasten(b, K, o) {
    hals(b, 'schwarz');
    b.add('head', 'platte', o.ob || 'polymer', kissen(0.28, 0.235, 0.21, 0, 0.19, 0.008, 0, 0, 0, { e: 0.14 }));
    b.add('head', 'schirm', 'lack', kissen(0.23, 0.175, 0.012, -0.0, 0.192, -0.1, 0, 0, 0, { e: 0.2 }));
    for (const s of [-1, 1]) b.add('head', 'licht', 'glimmen', o.bild === 'punkte' ? sph(0.02, s * 0.05, 0.21, -0.108, 1, 1, 0.3) : box(0.035, 0.014, 0.004, s * 0.05, 0.215, -0.108, 0, 0, s * (o.bild === 'gesicht' ? -0.4 : 0)));
    b.add('head', 'licht', 'glimmen', rohr([[-0.055, 0.158, -0.108], [0, 0.138, -0.108], [0.055, 0.158, -0.108]], 0.006, 12, 6));
    if (o.antenne) for (const s of [-1, 1]) { b.add('head', 'akzent', 'metall', xf(cyl(0.0035, 0.0035, 0.17, 6), s * 0.05, 0.38, 0.01, 0, 0, -s * 0.45)); b.add('head', 'akzent', 'metall', sph(0.012, s * 0.087, 0.455, 0.01)); }
  },
};

// ---------- Kopfbedeckungen und Gesichtsschmuck ----------
const krempe = (b, farbe, ob, r0, r1, y, biegung = 0) => b.add('head', farbe, ob, doppelt(flaeche(36, 4, (u, v) => { const a = u * PI * 2, r = misch(r0, r1, v); return [sin(a) * r, y + biegung * v * v * sin(a) ** 2 - 0.006 * v * cos(a), 0.012 + cos(a) * r * 1.08]; })));
const kappe = (b, farbe, ob, tab) => b.add('head', farbe, ob, xf(dreh(tab, 30), 0, 0, 0.012, 0, 0, 0, 1, 1, 1.1));
export const HUETE = {
  zylinder(b, K, o) { kappe(b, o.farbe ?? 0x141418, 'satin', [[0.092, 0.255], [0.088, 0.3], [0.095, 0.42], [0.09, 0.43], [0, 0.43]]); krempe(b, o.farbe ?? 0x141418, 'satin', 0.09, 0.15, 0.257, 0.02); b.add('head', o.band ?? 0x8a1420, 'satin', ring(0.092, 0.012, 0, 0.275, 0.012, PI / 2, 0, 0, 1, 1.1, 1)); },
  krone(b, K, o) { const f = o.farbe ?? 0xe0b03a; b.add('head', f, 'messing', doppelt(flaeche(40, 3, (u, v) => { const a = u * PI * 2, z = v === 1 ? 0.045 * Math.max(0, 1 - abs(((u * 8) % 1) - 0.5) * 2.4) : 0; return [sin(a) * (0.092 + v * 0.018), 0.262 + v * 0.052 + z, 0.012 + cos(a) * (0.104 + v * 0.018)]; }, { dreh: false }))); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.add('head', o.stein ?? 0xc22040, 'lack', sph(0.012, sin(a) * 0.101, 0.288, 0.012 + cos(a) * 0.114)); } },
  hexe(b, K, o) { const f = o.farbe ?? 0x241a35; krempe(b, f, 'filz', 0.09, 0.23, 0.258, -0.03); b.add('head', f, 'filz', rohr([[0, 0.25, 0.012], [0, 0.29, 0.012]], 0.094, 4, 24), xf(cone(0.092, 0.2, 24), 0, 0.385, 0.015), xf(cone(0.04, 0.13, 14), 0.028, 0.485, 0.045, 0.55, 0, -0.45)); b.add('head', o.band ?? 0x7a3a9a, 'satin', ring(0.092, 0.014, 0, 0.29, 0.012, PI / 2, 0, 0, 1, 1.05, 1)); b.add('head', 0xd9b03a, 'messing', box(0.036, 0.028, 0.008, 0, 0.29, -0.095)); },
  zauber(b, K, o) { const f = o.farbe ?? 0x24357a; krempe(b, f, 'filz', 0.09, 0.19, 0.258); kappe(b, f, 'filz', [[0.096, 0.256], [0.07, 0.33], [0.04, 0.43], [0.008, 0.53], [0, 0.535]]); for (const [x, y, z, g] of [[0, 0.33, -0.09, 0.045], [-0.04, 0.4, -0.055, 0.03], [0.02, 0.45, -0.035, 0.022]]) b.add('head', 0xffd75a, 'glimmen', plakette('stern', g, x, y, z)); },
  pirat(b, K, o) { const f = o.farbe ?? 0x1a1a1c; kappe(b, f, 'filz', [[0.102, 0.25], [0.1, 0.29], [0.07, 0.33], [0, 0.34]]); b.add('head', f, 'filz', doppelt(flaeche(36, 4, (u, v) => { const a = u * PI * 2, k = abs(cos(a * 1.5 + PI / 2)), r = 0.1 + v * (0.04 + 0.07 * (1 - abs(cos(a)))); return [sin(a) * r, 0.258 + v * (0.035 + 0.065 * abs(cos(a))) + 0 * k, 0.012 + cos(a) * r * 1.05]; }, { dreh: false }))); b.add('head', 0xe9e4d4, 'keramik', sph(0.024, 0, 0.318, -0.13, 1, 1, 0.4)); for (const s of [-1, 1]) b.add('head', 0xe9e4d4, 'keramik', xf(box(0.072, 0.01, 0.006, 0, 0, 0), 0, 0.3, -0.126, 0, 0, s * 0.6)); },
  cowboy(b, K, o) { const f = o.farbe ?? 0x6b4726; krempe(b, f, 'leder_alt', 0.092, 0.2, 0.252, 0.075); kappe(b, f, 'leder_alt', [[0.097, 0.25], [0.088, 0.31], [0.086, 0.345], [0.06, 0.358], [0, 0.34]]); b.add('head', o.band ?? 0x3a2414, 'leder', ring(0.095, 0.011, 0, 0.272, 0.012, PI / 2, 0, 0, 1, 1.1, 1)); },
  wikinger(b, K, o) { const f = o.farbe ?? 0x8a8e92; kappe(b, f, 'metall', [[0.112, 0.235], [0.108, 0.28], [0.085, 0.325], [0.045, 0.35], [0, 0.358]]); b.add('head', 0x6a5430, 'messing', ring(0.113, 0.011, 0, 0.24, 0.012, PI / 2, 0, 0, 1, 1.1, 1, 36, 8)); b.add('head', f, 'metall', box(0.02, 0.085, 0.012, 0, 0.21, -0.114)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4; b.add('head', 0xe8dcc0, 'keramik', richte(cyl(0.028 - 0.006 * (i + 1), 0.03 - 0.0055 * i, 0.048, 10), [s * (0.115 + 0.075 * sin(t * 1.7)), 0.27 + 0.13 * t * t + 0.02 * t, 0.012], [s * (1 - t), 0.3 + t * 1.3, 0])); } },
  hoerner(b, K, o) { const f = o.farbe ?? 0x7a1d18; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4; b.add('head', f, 'lack', richte(cyl(0.022 - 0.0045 * (i + 1), 0.024 - 0.0045 * i, 0.04, 10), [s * (0.062 + 0.045 * sin(t * 2)), 0.285 + 0.11 * t, -0.03 - 0.02 * sin(t * PI)], [s * (0.8 - t), 0.6 + t, -0.1])); } },
  heiligenschein(b, K, o) { b.add('head', o.farbe ?? 0xffe27a, 'glimmen', ring(0.085, 0.011, 0, 0.385, 0.02, PI / 2 - 0.2, 0, 0, 1, 1, 1, 40, 8)); },
  kochmuetze(b, K) { kappe(b, 0xf1efe8, 'stoff', [[0.1, 0.25], [0.097, 0.31], [0, 0.315]]); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.add('head', 0xf1efe8, 'stoff', sph(0.062, sin(a) * 0.062, 0.35, 0.012 + cos(a) * 0.07, 1, 0.9, 1)); } b.add('head', 0xf1efe8, 'stoff', sph(0.075, 0, 0.375, 0.012)); },
  weihnacht(b, K, o) { const f = o.farbe ?? 0xb3141c; kappe(b, f, 'filz', [[0.104, 0.25], [0.09, 0.31], [0.055, 0.36], [0, 0.38]]); b.add('head', f, 'filz', xf(cone(0.058, 0.17, 18), 0.075, 0.37, 0.035, 0.2, 0, -1.9)); b.add('head', 0xf2f0ea, 'wolle', sph(0.038, 0.17, 0.325, 0.05)); const m = ring(0.104, 0.024, 0, 0.255, 0.012, PI / 2, 0, 0, 1, 1.1, 1, 34, 10); b.add('head', 0xf2f0ea, 'wolle', m); },
  cap(b, K, o) { const f = o.farbe ?? 0x1c2c4c; kappe(b, f, 'cordura', [[0.103, 0.238], [0.098, 0.285], [0.075, 0.322], [0.035, 0.338], [0, 0.34]]); b.add('head', o.schirm ?? f, 'cordura', xf(kissen(0.15, 0.014, 0.11, 0, 0, 0, 0, 0, 0, { e: 0.6 }), 0, 0.247, o.hinten ? 0.155 : -0.135, o.hinten ? -0.15 : 0.12)); b.add('head', o.schirm ?? f, 'cordura', sph(0.012, 0, 0.342, 0.012, 1, 0.6, 1)); },
  propeller(b, K, o) { HUETE.cap(b, K, { farbe: o.farbe ?? 0x2255aa, schirm: 0xd8b21a }); b.add('head', 0x888888, 'metall', cyl(0.005, 0.005, 0.05, 8, 0, 0.365, 0.012)); for (const s of [-1, 1]) b.add('head', s > 0 ? 0xc22222 : 0x22a04a, 'vinyl', xf(kissen(0.085, 0.006, 0.032, 0, 0, 0, 0, 0, 0, { e: 0.9 }), s * 0.047, 0.392, 0.012, s * 0.25)); },
  muetze(b, K) { K.muetze(b); },
  helm(b, K) { K.helm(b); },
  kapuze(b, K, o) { kapuze(b, o.farbe ?? 'jacke', o.ob || 'wolle', { saat: 3 }); },
  stirnband(b, K, o) { const f = o.farbe ?? 'akzent'; b.add('head', f, 'stoff', flaeche(36, 3, (u, v) => { const a = u * PI * 2, d = v === 0 || v === 1 ? -0.004 : 0.002; return [sin(a) * (0.0885 + d), 0.232 - v * 0.028, 0.012 - cos(a) * (0.11 + d)]; })); for (const s of [-1, 1]) b.add('head', f, 'stoff', doppelt(K.schlaufe([[s * 0.012, 0.218, 0.122], [s * 0.035, 0.15, 0.165], [s * 0.06, 0.07, 0.17]], 0.024, 0.003, 10, [1, 0, 0]))); if (o.platte) b.add('head', 0xb8bcc0, 'chrom', kissen(0.062, 0.026, 0.008, 0, 0.218, -0.101)); },
  brille(b, K, o) { const f = o.farbe ?? 0x151515; for (const s of [-1, 1]) { b.add('head', f, 'polymer', ring(0.023, 0.0035, s * 0.033, 0.167, -0.106, 0, 0, 0)); b.add('head', f, 'polymer', box(0.004, 0.004, 0.1, s * 0.08, 0.17, -0.055, 0, -s * 0.18)); } b.add('head', f, 'polymer', box(0.022, 0.004, 0.004, 0, 0.174, -0.107)); },
  sonnenbrille(b, K, o) { const f = o.farbe ?? 0x0c0c10; for (const s of [-1, 1]) { b.add('head', o.glas ?? 0x101418, 'lack', kissen(0.052, 0.03, 0.008, s * 0.033, 0.168, -0.107, 0, -s * 0.12, 0, { e: 0.5 })); b.add('head', f, 'polymer', box(0.004, 0.006, 0.1, s * 0.08, 0.175, -0.055, 0, -s * 0.18)); } b.add('head', f, 'polymer', box(0.066, 0.006, 0.006, 0, 0.183, -0.108)); },
  domino(b, K, o) { const f = o.farbe ?? 'akzent'; for (const s of [-1, 1]) b.add('head', f, 'leder', xf(ring(0.024, 0.011, 0, 0, 0, 0, 0, 0, 1.15, 0.82, 0.45), s * 0.033, 0.167, -0.099, 0, -s * 0.25, s * 0.15)); b.add('head', f, 'leder', box(0.024, 0.012, 0.006, 0, 0.17, -0.101)); },
  augenklappe(b) { b.add('head', 0x141212, 'leder', sph(0.021, -0.033, 0.167, -0.098, 1, 1.05, 0.4)); b.add('head', 0x141212, 'leder', rohr([[-0.085, 0.215, -0.04], [-0.04, 0.183, -0.104], [-0.015, 0.155, -0.104], [0.07, 0.13, -0.07], [0.085, 0.13, 0.02]], 0.003, 18, 5)); },
  kopfhoerer(b, K, o) { const f = o.farbe ?? 'akzent'; b.add('head', 0x17181a, 'polymer', ring(0.108, 0.009, 0, 0.19, 0.014, 0, 0, 0, 1, 1.12, 2, 24, 6, PI)); for (const s of [-1, 1]) { b.add('head', f, 'lack', xf(cyl(0.044, 0.044, 0.036, 20), s * 0.108, 0.168, 0.014, 0, 0, PI / 2)); b.add('head', 0x17181a, 'leder', xf(ring(0.034, 0.012, 0, 0, 0, 0, PI / 2, 0), s * 0.092, 0.168, 0.014)); } },
  blume(b, K, o) { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.add('head', o.farbe ?? 0xe86a9a, 'satin', sph(0.02, 0.085 + cos(a) * 0.024, 0.25 + sin(a) * 0.024, -0.06, 1, 1, 0.45)); } b.add('head', 0xf2c531, 'filz', sph(0.015, 0.085, 0.25, -0.07)); },
};

// ---------- Zubehör ----------
const fluegelFlach = (b, umriss, farbe, ob, { y = 0.34, z = 0.19, gross = 1, winkel = 0.42 } = {}) => {
  for (const s of [-1, 1]) b.add('torso', farbe, ob, gewichte(xf(platte(form(umriss.map(([x, v]) => [s * x * gross, v * gross])), 0.008, 0.002, 6), s * 0.045, y, z, 0, -s * winkel), () => ['torso', 1]));
};
// Schwänze: Verlauf ab der Hüfte (beginnt im Körper) und Dicke vom Ansatz bis zur Spitze
const SCHWAENZE = {
  fuchs: [[[0, -0.01, 0.09], [0, -0.07, 0.2], [0, -0.22, 0.33], [0.01, -0.35, 0.47], [0.02, -0.38, 0.64]], [0.03, 0.036, 0.058, 0.078, 0.082, 0.066, 0.02]],
  echse: [[[0, -0.0, 0.05], [0, -0.07, 0.19], [0, -0.22, 0.34], [0.02, -0.36, 0.52], [0.05, -0.38, 0.72], [0.08, -0.29, 0.9]], [0.1, 0.094, 0.078, 0.058, 0.04, 0.025, 0.012]],
  lang: [[[0, 0.0, 0.09], [0, -0.05, 0.2], [0, -0.21, 0.32], [0.02, -0.31, 0.47], [0.05, -0.22, 0.62], [0.07, -0.05, 0.66], [0.06, 0.06, 0.74]], [0.032, 0.028, 0.025, 0.023, 0.021, 0.019, 0.014]],
  kurz: [[[0, 0.0, 0.09], [0, 0.0, 0.2], [0.01, 0.06, 0.31], [0.02, 0.17, 0.37]], [0.034, 0.028, 0.02, 0.01]],
  teufel: [[[0, 0.0, 0.09], [0, -0.06, 0.2], [0, -0.24, 0.31], [0.03, -0.34, 0.46], [0.07, -0.25, 0.61], [0.09, -0.09, 0.66]], [0.03, 0.025, 0.02, 0.017, 0.014, 0.011]],
  ringel: [[[0, 0.0, 0.1], [0, 0.0, 0.14], ...Array.from({ length: 17 }, (_, i) => { const a = i / 8 * PI * 2, q = 0.036 - i * 0.0009; return [sin(a) * q, cos(a) * q, 0.165 + i * 0.0062]; })], [0.02, 0.017, 0.015, 0.013, 0.008]],
};
export const ZUBEHOER = {
  umhang(b, K, o) { umhang(b, o.farbe ?? 'akzent', o.ob || 'satin', { lang: o.lang ?? 0.98, saum: o.zacken ? (u) => 0.1 * abs(((u * 5) % 1) - 0.5) : () => 0 }); for (const s of [-1, 1]) b.add('torso', 0xc9a24a, 'messing', sph(0.022, s * 0.105, 0.44, -0.082, 1, 1, 0.55)); },
  emblem(b, K, o) { const y = o.y ?? 0.3, z = brustZ(y) - (o.vor ?? 0.008); if (o.grund !== false) b.add('torso', o.grund ?? 0xf2f0e8, 'vinyl', plakette(o.rahmen || 'kreis', (o.gross ?? 0.085) * 1.4, 0, y, z)); b.add('torso', o.farbe ?? 'akzent', 'vinyl', plakette(o.form || 'stern', o.gross ?? 0.085, 0, y, z - 0.008)); },
  schulter(b, K, o) { for (const [n, s] of SEITEN) { b.add('arm' + n, o.farbe ?? 'platte', o.ob || 'metall', xf(schale(0.098, 0, PI * 2, 0, 1.3, 20, 6), -s * 0.004, 0.012, 0, 0, 0, -s * 0.35, 1.05, 0.95, 1.08)); if (o.dorn) b.add('arm' + n, o.dornfarbe ?? 0xd9d4c4, 'metall', richte(cone(0.022, 0.085, 10, 0, 0.04, 0), [s * 0.03, 0.095, 0], [s * 0.6, 1, 0])); } },
  fluegel_engel(b, K, o) { const f = o.farbe ?? 0xf4f2ec; for (const s of [-1, 1]) for (let R = 0; R < 3; R++) for (let i = 0; i < 9 - R * 2; i++) { const t = i / (8 - R * 2), l = 0.2 + 0.3 * sin(t * 2.4 + 0.3) * (1 - R * 0.28); b.add('torso', f, 'feder', setze(feder(0.085 - R * 0.012, l, 0.14, i + R * 9), [s * (0.05 + t * (0.42 - R * 0.09)), 0.34 + 0.16 * sin(t * 2.2) - R * 0.02, 0.17 + R * 0.014 + t * 0.03], [s * (0.15 + t * 0.55), -1 + t * 0.5, 0.15], [0, 0.1, 1])); } },
  fluegel_fledermaus(b, K, o) { fluegelFlach(b, [[0, 0.03], [0.22, 0.22], [0.62, 0.3], [0.52, 0.08], [0.58, -0.14], [0.41, -0.07], [0.36, -0.27], [0.23, -0.13], [0.13, -0.3], [0, -0.14]], o.farbe ?? 0x2b1a30, 'leder', { gross: o.gross ?? 1 }); },
  fluegel_drache(b, K, o) { fluegelFlach(b, [[0, 0.05], [0.18, 0.3], [0.3, 0.52], [0.4, 0.34], [0.78, 0.4], [0.62, 0.12], [0.7, -0.16], [0.47, -0.05], [0.4, -0.34], [0.22, -0.14], [0.08, -0.34], [0, -0.16]], o.farbe ?? 0x8a2018, 'leder', { gross: o.gross ?? 1 }); for (const s of [-1, 1]) b.add('torso', o.rippe ?? 0x2a0f0c, 'leder', rohr([[s * 0.05, 0.36, 0.19], [s * 0.21, 0.6, 0.27], [s * 0.32, 0.84, 0.3]], 0.014, 12, 6), rohr([[s * 0.21, 0.6, 0.27], [s * 0.52, 0.66, 0.38], [s * 0.74, 0.72, 0.47]], 0.01, 12, 6)); },
  fluegel_falter(b, K, o) { const o_ = [[0, 0.02], [0.16, 0.28], [0.4, 0.42], [0.54, 0.34], [0.5, 0.14], [0.3, 0.02], [0.44, -0.1], [0.4, -0.3], [0.24, -0.36], [0.08, -0.2], [0, -0.04]]; fluegelFlach(b, o_, o.farbe ?? 0x2f8fd0, 'satin'); fluegelFlach(b, o_.map(([x, y]) => [x * 0.62, y * 0.62]), o.innen ?? 0xf2c531, 'satin', { z: 0.202 }); },
  duesen(b, K, o) { for (const s of [-1, 1]) { b.add('torso', o.farbe ?? 0x9aa0a6, 'metall', cyl(0.06, 0.06, 0.3, 18, s * 0.075, 0.23, 0.19), sph(0.06, s * 0.075, 0.38, 0.19, 1, 0.9, 1)); b.add('torso', 'akzent', 'lack', cyl(0.062, 0.062, 0.035, 18, s * 0.075, 0.3, 0.19)); b.add('torso', 0x26282c, 'guss', cyl(0.035, 0.052, 0.05, 16, s * 0.075, 0.055, 0.19)); b.add('torso', o.flamme ?? 0x5ad8ff, 'glimmen', xf(cone(0.032, 0.09, 14), s * 0.075, -0.01, 0.19, PI)); } b.add('torso', 0x26282c, 'guss', box(0.16, 0.14, 0.05, 0, 0.25, 0.15)); },
  rucksack(b, K) { K.rucksack(b); },
  koecher(b, K, o) { const f = o.farbe ?? 0x5a3a22; b.add('torso', f, 'leder', xf(cyl(0.055, 0.044, 0.42, 14), 0.02, 0.24, 0.175, 0, 0, -0.55)); for (let i = 0; i < 6; i++) { const x = 0.11 + (i % 3) * 0.026, y = 0.45 + (i % 2) * 0.03, z = 0.16 + Math.floor(i / 3) * 0.032; b.add('torso', 0xc8a878, 'holz', xf(cyl(0.004, 0.004, 0.16, 6), x, y, z, 0, 0, -0.55)); b.add('torso', o.federn ?? 'akzent', 'feder', xf(doppelt(flaeche(2, 3, (u, v) => [(u - 0.5) * 0.034 * sin(v * PI), v * 0.08, 0], { offen: true, dreh: false })), x + 0.03, y + 0.05, z, 0, 0, -0.55)); } },
  schwert(b, K, o) { const n = o.zwei ? [-1, 1] : [1]; for (const s of n) { const g = (teil, f, ob) => b.add('torso', f, ob, xf(teil, 0, 0.25, 0.185 + (s < 0 ? 0.022 : 0), 0, 0, s * -0.68)); g(box(0.045, 0.62, 0.012, 0, -0.04, 0), o.klinge ?? 0xc8ccd2, o.licht ? 'glimmen' : 'chrom'); g(box(0.15, 0.026, 0.028, 0, 0.29, 0), o.farbe ?? 0x6a5430, 'messing'); g(cyl(0.014, 0.014, 0.13, 10, 0, 0.368, 0), 0x2a1c14, 'leder'); g(sph(0.022, 0, 0.445, 0), o.farbe ?? 0x6a5430, 'messing'); } },
  rundschild(b, K, o) { const R = o.r ?? 0.21, M = (g) => xf(g, 0, 0.24, 0.19, PI / 2); b.add('torso', o.farbe ?? 0x8a2a1e, 'holz', M(cyl(R, R, 0.028, 32))); b.add('torso', o.rand ?? 0x9a9ea4, 'metall', ring(R, 0.013, 0, 0.24, 0.19, 0, 0, 0, 1, 1, 1, 40, 8), sph(0.05, 0, 0.24, 0.212, 1, 1, 0.55)); },
  /** art: fuchs (buschig), puschel, ringel, teufel, lang (Katze, Hund), echse. Setzt im Rücken an und wird zur Spitze hin dünner. ende: quaste, raute oder flosse; ringe = Farbe der Streifen. */
  schwanz(b, K, o) {
    const art = o.art || 'fuchs', f = o.farbe ?? 'fell', [pts, radien] = SCHWAENZE[o.kurz ? 'kurz' : art] || [], fest = (g) => gewichte(g, () => ['hips', 1]), an = (farbe, ob, ...g) => b.add('hips', farbe, ob, ...g.map(fest));
    if (art === 'puschel') { const q = sph(0.075, 0, -0.01, 0.165, 1, 1, 1, 14, 10); an(f, 'wolle', q, fell(q, { n: 420, lang: 0.026, dick: 0.0034, neig: [0, -0.3, 0.3], wurzel: 0.85, saat: 3 })); return; }
    if (art === 'fuchs') {
      for (const [von, bis, farbe, n, saat] of [[0, 0.76, f, 520, 5], [0.76, 1, o.spitze ?? 0xf2f0ea, 260, 6]]) { const g = schlauch(pts, radien, { von, bis, nv: 18 }); an(farbe, 'wolle', g, fell(g, { n, lang: 0.045, dick: 0.0046, neig: [0, -0.5, 1.5], wurzel: 0.85, saat })); }
      return;
    }
    const ob = o.ob || (art === 'echse' && f !== 'fell' ? 'latex' : 'wolle'), weg = new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), ort = (t) => [weg.getPointAt(t), weg.getTangentAt(t)], dicke = (t) => kurve(radien.map((r, i) => [i / (radien.length - 1), r]), t)[0];
    an(f, ob, schlauch(pts, radien, { nu: art === 'echse' ? 18 : 12, nv: art === 'ringel' ? 40 : 26 }));
    if (o.ringe !== undefined) for (let i = 0; i < 6; i++) an(o.ringe, ob, schlauch(pts, radien, { von: 0.24 + i * 0.13, bis: 0.285 + i * 0.13, nv: 3, mehr: 0.0025 }));
    const [p, d] = ort(1), spitze = o.spitze ?? f;
    // Endstücke: flache Form, die in Verlängerung der Spitze steht (hochkant, von der Seite sichtbar)
    const blattform = (umriss, dick) => { const w = Math.atan2(-d.y, Math.hypot(d.x, d.z)) + PI / 2; return xf(xf(platte(form(umriss), dick, 0.003, 4), 0, 0, -dick / 2, 0, PI / 2), p.x, p.y, p.z, w, 0, 0); };
    if (art === 'teufel') an(spitze, 'lack', blattform([[-0.012, -0.01], [-0.058, -0.028], [0, 0.095], [0.058, -0.028], [0.012, -0.01]], 0.014));
    if (o.ende === 'raute') an(spitze, 'latex', blattform([[0, -0.03], [-0.06, 0.035], [0, 0.13], [0.06, 0.035]], 0.016));
    if (o.ende === 'flosse') an(spitze, ob, blattform([[-0.03, -0.07], [-0.11, 0.03], [-0.2, 0.13], [-0.09, 0.1], [0, 0.06], [0.07, 0.09], [0.14, 0.1], [0.08, 0.01], [0.03, -0.07]], 0.02));
    if (o.ende === 'quaste') { const q = richte(sph(0.036, 0, 0.02, 0, 1, 1.5, 1, 10, 8), [p.x, p.y, p.z], [d.x, d.y, d.z]); an(spitze, 'wolle', q, fell(q, { n: 220, lang: 0.045, dick: 0.004, neig: [d.x * 2, d.y * 2, d.z * 2], wurzel: 0.85, saat: 4 })); }
    // Zacken oben auf dem Echsenschwanz, senkrecht zum Verlauf und leicht nach hinten geneigt
    if (art === 'echse' && o.ende !== 'flosse') for (let i = 0; i < 7; i++) { const t = 0.2 + i * 0.105, [q, r] = ort(t), R = dicke(t), l = Math.hypot(r.y, r.z), n = [0, r.z / l, -r.y / l], g = 0.35 + 0.65 * (1 - t); an(spitze, 'latex', richte(cone(0.034 * g, 0.1 * g, 8, 0, 0.035 * g, 0), [q.x, q.y + n[1] * R, q.z + n[2] * R], [0, n[1] + r.y * 0.5, n[2] + r.z * 0.5])); }
  },
  ruecken_zacken(b, K, o) { for (let i = 0; i < 5; i++) b.add('torso', o.farbe ?? 'akzent', 'latex', xf(cone(0.032 - i * 0.002, 0.11, 8), 0, 0.44 - i * 0.09, 0.15, 1.15)); },
  flossen(b, K, o) { const f = o.farbe ?? 'fell'; b.add('torso', f, 'latex', xf(platte(form([[0, 0], [0.2, 0.08], [0.13, -0.02], [0.12, -0.16], [0, -0.22]]), 0.016, 0.004), 0.008, 0.36, 0.12, 0, -PI / 2)); },
  schal(b, K, o) { schal(b, o.farbe ?? 'akzent'); b.add('torso', o.farbe ?? 'akzent', 'wolle', gewichte(doppelt(K.schlaufe([[0.05, 0.47, -0.09], [0.09, 0.33, -0.145], [0.1, 0.17, -0.142]], 0.065, 0.008, 12, [1, 0, 0])), K.gewTorso)); },
  halskette(b, K, o) { const f = o.farbe ?? 0xe0b03a; b.add('torso', f, 'messing', gewichte(rohr([[-0.085, 0.45, -0.085], [-0.06, 0.37, -0.128], [0, 0.31, -0.14], [0.06, 0.37, -0.128], [0.085, 0.45, -0.085]], 0.007, 24, 6), K.gewTorso)); b.add('torso', f, 'messing', plakette(o.form || 'kreis', o.gross ?? 0.06, 0, 0.29, -0.14)); },
  guertel(b, K) { K.guertel(b); },
  schaerpe(b, K, o) { b.add('torso', o.farbe ?? 'akzent', 'satin', gewichte(K.schlaufe([[0.14, 0.44, -0.07], [0.07, 0.35, -0.13], [-0.03, 0.23, -0.134], [-0.13, 0.1, -0.118], [-0.17, 0.04, -0.07]], 0.065, 0.006, 16, [1, 1, 0]), K.gewTorso)); },
  pelz(b, K, o) { pelzkragen(b, o.farbe ?? 0xe8e0d0); },
  fass(b, K, o) { b.add('torso', o.farbe ?? 0x2f7a46, 'metall', cyl(0.095, 0.095, 0.32, 20, 0, 0.24, 0.215), sph(0.095, 0, 0.4, 0.215, 1, 0.5, 1)); b.add('torso', 0x9aa0a6, 'chrom', ring(0.096, 0.008, 0, 0.14, 0.215), ring(0.096, 0.008, 0, 0.33, 0.215), cyl(0.012, 0.012, 0.07, 8, 0, 0.47, 0.215)); },
  ballon(b, K, o) { b.add('torso', 0xdddddd, 'stoff', rohr([[0.1, 0.3, 0.14], [0.2, 0.62, 0.2], [0.18, 0.95, 0.22]], 0.0028, 16, 4)); b.add('torso', o.farbe ?? 0xd8222a, 'latex', sph(0.13, 0.18, 1.09, 0.22, 1, 1.18, 1, 20, 14), cone(0.022, 0.03, 8, 0.18, 0.93, 0.22)); },
};

// ---------- Zusammensetzen ----------
/** Grundfarben jedes Kostüms; alles lässt sich in o.farben überschreiben. */
const STANDARD = { jacke: 0x3a4a5a, hose: 0x2c3038, akzent: 0xc9a24a, platte: 0x8a9098, haut: 0xd6a07a, haar: 0x3b2a1e, braue: 0x3b2a1e, bart: 0x3b2a1e, lippe: 0xb8766a, iris: 0x4a5f6e, weiss_auge: 0xb9afa3, handschuh: 0x2a2622, stiefel: 0x2f2620, gurt: 0x40382c, schwarz: 0x1b1c1d, knochen: 0xe6e0cc, licht: 0x46d8ff, fell: 0x8a5a30, bauch: 0xe8d5b0, nase: 0x2a1a16, maehne: 0x5a3414, haube: 0x25262a, traeger: 0x4b4a3a, rucksack: 0x55513e, tuch: 0x8a3b2c, kappe: 0x3a4450, helm: 0x50584a, geraet: 0x3b3e36, schnuer: 0x24211d, fuell: 0xd8a13a, schirm: 0x10161c };

export function outfit(id, name, rarity, desc, bau) {
  const k = bau.k, h = bau.h, huete = !bau.hut ? [] : Array.isArray(bau.hut[0]) ? bau.hut : [bau.hut], z = bau.z || [];
  const ko = k[1] || {}, kp = h ? h[1] || {} : {}, farben = { ...STANDARD, ...bau.farben };
  if (ko.farbe !== undefined) farben.jacke = ko.farbe;
  if (ko.hose !== undefined) farben.hose = ko.hose; else if (ko.farbe !== undefined) farben.hose = ko.farbe;
  for (const key of ['akzent', 'platte', 'licht', 'bauch', 'fuell', 'stiefel']) if (ko[key] !== undefined) farben[key] = ko[key];
  if (ko.hand !== undefined && ko.hand !== 'haut') farben.handschuh = ko.hand;
  for (const key of ['haut', 'haar', 'bart', 'akzent', 'platte', 'licht', 'fell', 'bauch', 'nase', 'maehne', 'schirm']) if (kp[key] !== undefined) farben[key] = kp[key];
  if (kp.haar !== undefined) { farben.braue = kp.haar; if (kp.bart === undefined || typeof kp.bart !== 'number' || kp.bart <= 1) farben.bart = kp.haar; }
  if (kp.haut !== undefined && kp.lippe === undefined) farben.lippe = mischFarbe(kp.haut, 0x8a3a34, 0.35);
  if (kp.farbe !== undefined) farben.haube = kp.farbe;
  if (k[0] === 'fell') farben.fell = farben.jacke;
  const s = {
    id, name, rarity, desc, farben,
    look: { jacket: farben.jacke, aermel: k[0] === 'fell' ? farben.jacke : farben.jacke, pants: farben.hose, skin: farben.haut, hair: farben.haar, leather: farben.stiefel, leatherDark: farben.handschuh, headStyle: 3 },
    bau(b, K) {
      KOERPER[k[0]](b, K, ko);
      if (h) KOEPFE[h[0]](b, K, kp);
      for (const [n, o] of huete) HUETE[n](b, K, o || {});
      for (const [n, o] of z) ZUBEHOER[n](b, K, o || {});
    },
  };
  s.vorschau = ansicht(s);
  return s;
}
const mischFarbe = (a, b, t) => [16, 8, 0].reduce((r, s) => r | (Math.round(misch((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
