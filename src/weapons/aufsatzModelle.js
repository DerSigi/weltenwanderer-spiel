// 3D-Modelle der Waffenaufsätze (Werte und Regeln: src/game/aufsaetze.js). Gebaut mit demselben Baukasten wie die Waffen, in Millimetern im Raum der Waffe.
// Ein Aufsatz ist ein eigenes kleines Modell, das an die fertige Waffe gehängt wird: so muss nicht jede Kombination neu gebaut werden (eine Waffe kostet rund 200 ms).
// Was er ersetzt, hat im Waffenmodell eine eigene Gruppe: 'optik' (Visier) und 'muendung' (Feuerdämpfer, Bremse). Ohne Aufsätze werden beide wieder
// mit dem Hauptteil verschmolzen (ganz()), eine Waffe ohne Aufsätze kostet also keinen Zeichenaufruf mehr als früher.
// Neue Waffe: Zeile in ORT. Neuer Aufsatz: Eintrag in BAU. Ansehen: node tools/aufsatzbilder.mjs
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AUFSAETZE } from '../game/aufsaetze.js';
import { werkbank, eck, spiegel } from './baukasten.js';
import { zweibein } from './waffen.js';

const LICHT = 0x3fc6e8, ROT = 0xff2a12;
/** Unterkante eines gebogenen Stangenmagazins, wie magazin() in waffen.js. */
function ende(v0, v1, y0, y1, b, kruemm, neig) { const g = Math.PI / 180, w = (neig + kruemm) * g; return { v: (v0 + v1) / 2 + (Math.cos(neig * g) - Math.cos(w)) / (kruemm * g) * (y0 - y1), y: y1, w, t: v1 - v0, b }; }

// visier: v = Mitte, y = Auflage. lauf: Mündung bei v (nach dem Entfernen der Gruppe 'muendung'), Höhe y, Außenradius r, Bohrung ri. griff: v und Unterkante y des Vorderschafts,
// laser: Ort und Seite (-1 = hängt, 1 = steht auf der Schiene). mag: Unterkante des Magazins (Mitte v, Höhe y, Neigung w, Länge t, Breite b).
const ORT = {
  stechling:    { visier: { v: 6, y: 34.4, teil: 'schlitten' }, lauf: { v: 147, y: 22, r: 8, ri: 4.6 }, laser: { v: 104, y: -11, s: -1 }, mag: { v: -30, y: -102, w: -17 * Math.PI / 180, t: 50, b: 29 } },
  flintbuechse: { visier: { v: 80, y: 61 }, lauf: { v: 714, y: 36, r: 10.8, ri: 9.2 }, laser: { v: 566, y: -4.4, s: -1 } },
  wespe:        { visier: { v: 44, y: 61 }, lauf: { v: 288, y: 36, r: 9.4, ri: 4.8 }, griff: { v: 208, y: 5 }, laser: { v: 196, y: 61, s: 1 }, mag: ende(74, 109, 14, -172, 21.5, 11, 3) },
  grenzer:      { visier: { v: 66, y: 71 }, lauf: { v: 511, y: 40, r: 9, ri: 4.4 }, griff: { v: 318, y: 16 }, zweibein: { v: 412, y: 17 }, laser: { v: 366, y: 71, s: 1 }, mag: ende(66, 125, 12, -152, 23.5, 17, 4) },
  dreischlag:   { visier: { v: 66, y: 75 }, lauf: { v: 569, y: 42, r: 9.8, ri: 5 }, griff: { v: 330, y: 12 }, zweibein: { v: 452, y: 12.5 }, mag: ende(69, 143, 14, -128, 26, 7, 3) },
  donnerhahn:   { visier: { v: 22, y: 51 }, lauf: { v: 246, y: 36, r: 11.6, ri: 5.6 } },
  hornisse:     { visier: { v: 118, y: 91 }, lauf: { v: 562, y: 50, r: 9.6, ri: 4.6 }, griff: { v: 286, y: -6 }, mag: { v: 124, y: -100, w: 0, t: 92, b: 72, x: -4 } },
  falkenauge:   { visier: { v: 91, y: 61 }, lauf: { v: 784, y: 36, r: 10.6, ri: 5.6 }, mag: { v: 124, y: -61, w: 0.07, t: 84, b: 29 } },
  doppelzorn:   { visier: { v: 112, y: 42, teil: 'laeufe' }, lauf: { v: 739, y: 26, r: 10.7, ri: 9.3, x: 11.2, teil: 'laeufe' } },
  sternbrecher: { visier: { v: 60, y: 78 }, lauf: { v: 603, y: 46, r: 19, ri: 9 }, griff: { v: 326, y: -2 }, laser: { v: 330, y: 78, s: 1 }, mag: { v: 109, y: -100, w: 0.06, t: 70, b: 30 } },
};
const kreis = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]);
const riffel = (n, tief, ab = 0) => (a, w, r) => (r > ab ? r - (Math.floor(w / Math.PI * n) % 2) * tief : r);
/** Klemme an einer Schiene: s = 1 über der Fläche y, -1 darunter. */
const klemme = (K, v, y, l, s = 1, b = 12.4) => { K.strang('alu', spiegel(s > 0 ? [[b, y - 5, 0.6], [b + 0.6, y + 2, 0.8], [b - 3, y + 8, 1]] : [[b - 3, y - 8, 1], [b + 0.6, y - 2, 0.8], [b, y + 4, 0.6]]), v - l / 2, v + l / 2, { fase: 0.6 }); for (const q of [-l / 4, l / 4]) K.schraube(b + 0.4, y - s, v + q, 3.2, 'x', 'inbus', { h: 1.6 }); };
/** Je Lauf einmal (die Doppelflinte hat zwei). */
const jeLauf = (o, fn) => (o.x ? [o.x, -o.x] : [0]).forEach(fn);

// Jeder Eintrag baut in K und liefert, was sich an der Waffe ändert: sight [x, y, v] und optik, laenge (Mündung wandert so weit nach vorn), hand [x, y, v]
const BAU = {
  // Kleines offenes Leuchtpunktvisier auf flacher Platte
  rotpunkt(K, o) {
    const { v, y } = o, u = y + 9, h = 25, a = u + h / 2 + 1, b = 14.5, dicht = o.teil === 'laeufe' ? -9 : 0;
    K.strang('alu', spiegel([[10.5, y + dicht, 0.6], [12, y + 1.5, 0.8], [12, y + 6, 1], [b, u, 1]]), v - 21, v + 21, { fase: 0.9 });
    K.strang('alu', spiegel([[b, u - 0.5, 0.6], [b, u + h - 7, 3], [b - 6, u + h + 2.4, 3]]), v + 8, v + 20, { fase: 0.8, loecher: [spiegel([[b - 2.4, u + 2, 1.5], [b - 2.4, u + h - 8, 2.5], [b - 7.2, u + h, 2.5]])] });
    K.beid(s => { K.platte('alu', [[v - 6, u - 0.5, 0.5], [v + 9, u - 0.5, 0], [v + 9, u + 13, 0], [v + 5, u + 8, 3]], 2.2, { x: s * (b - 1.1), fase: 0.5 }); K.schraube(s * 7, y + 9, v - 14, 2.2, 'y', 'inbus', { h: 0.4 }); });
    K.kasten('gummi', -b - 0.3, y + 5, v - 8, 1.6, 4, 9, { fase: 0.5 }); K.schraube(b - 1, y + 5, v - 4, 3.4, 'x', 'schlitz', { h: 1.6, stoff: 'alu' });
    K.glas(0, u + h / 2 + 0.5, v + 14, 2 * b - 4, h - 2, { farbe: 0xc8a070, dicht: 0.1 }); K.leuchtpunkt(u + h / 2 + 0.5, v + 13, 2 * b - 5, h - 3, ROT);
    return { sight: [0, a, v - 18], optik: 'rotpunkt' };
  },
  // Kurzes Prismenvisier: Okular hinten, weites Objektiv vorn, damit man beim Zielen ganz hindurchsieht
  fern3(K, { v, y }) {
    const a = y + 38, T = { y: a, seg: 44 }, h = v - 44;
    K.dreh('alu', [[h, 17], [h, 19.6], [h + 1.2, 20.8], [h + 14, 20.8], [h + 15, 19.4], [h + 30, 19.4], [h + 52, 26.6], [h + 54, 28], [h + 86, 28], [h + 87.4, 26.8], [h + 87.4, 25.2], [h + 84, 25]], { ...T, offen: true, rf: (q, w, r) => (q > h + 1 && q < h + 14.5 && r > 20.5 ? r - (Math.floor(w / Math.PI * 11) % 2) * 0.8 : r) });
    K.dreh('loch', [[h + 86, 25], [h + 60, 24.4], [h + 28, 17.4], [h, 17]], { ...T, offen: true, farbe: 0x0c0d0e });
    K.dreh('gummi', [[h - 7, 17.2], [h - 7, 20.4], [h - 5, 21.6], [h + 1, 21], [h + 1, 17]], { ...T, zu: true });
    K.strang('alu', spiegel([[13, y - 5.4, 0.6], [13.4, y + 2, 0.6], [10.5, y + 10, 1], [10.5, a - 17, 0]]), v - 22, v + 26, { fase: 0.8 }); K.beid(s => K.platte('loch', [[v - 14, y + 9, 2], [v + 18, y + 9, 2], [v + 18, y + 15, 2], [v - 14, y + 15, 2]], 0.4, { x: s * 10.6, fase: 0 }));
    for (const q of [-12, 16]) K.schraube(13.2, y - 1, v + q, 4, 'x', 'schlitz', { h: 3 });
    const turm = (achse, l) => K.dreh('alu', [[18.4, 0], [18.4, 8], [20, 8], [20.6, 10], [l, 10], [l + 1, 9], [l + 1, 0]], { y: a, v: h + 24, achse, seg: 40, rf: riffel(12, 0.6, 9.5) }); turm('y', 29); turm('x', 28);
    K.dreh('glut', [[h + 78, 28], [h + 78, 28.5], [h + 80, 28.5], [h + 80, 28]], { ...T, zu: true, farbe: ROT, hell: 0.12 });
    K.glas(0, a, h + 2, 0, 0, { r: 16.8, farbe: 0x90b0c8, dicht: 0.04 }); K.glas(0, a, h + 80, 0, 0, { r: 24.6, farbe: 0xb08860, dicht: 0.08 }); K.leuchtpunkt(a, h + 76, 46, 46, ROT, 1);
    return { sight: [0, a, h - 5], optik: 'fernrohr', auge: 0.072 };
  },
  // Großes Zielfernrohr für das Präzisionsgewehr (beim Zielen zeichnet das Spiel das Fernrohrbild)
  fern8(K, { y }) {
    const a = y + 33, T = { y: a, seg: 48 };
    K.dreh('alu', [[-104, 21], [-104, 24.6], [-102, 26], [-66, 26], [-64, 24], [-40, 24], [-22, 18.5], [196, 18.5], [230, 32], [233, 34.5], [322, 34.5], [324, 33], [324, 31], [250, 30]], { ...T, offen: true, rf: (q, w, r) => (q > -64.5 && q < -39 && r > 23.5 ? r - (Math.floor(w / Math.PI * 12) % 2) : r) });
    K.dreh('gummi', [[-112, 21.6], [-112, 25.6], [-109, 27.4], [-94, 26.8], [-93, 24]], { ...T, offen: true }); K.dreh('gummi', [[-93, 24], [-112, 21.6]], { ...T, offen: true });
    for (let i = 0; i < 4; i++) K.rohr('alu', 296 + i * 6, 299 + i * 6, 35.4, 34, { ...T, fase: 0.3 }); K.rohr('alu', 62, 122, 21.4, 17, T);
    const turm = (achse, h, r) => K.dreh('alu', [[16, 0], [16, r - 3], [23, r - 3], [23.6, r], [h, r], [h + 1.2, r - 1.2], [h + 1.2, 0]], { y: a, v: 92, achse, seg: 60, rf: riffel(16, 0.8, r - 0.5) }); turm('y', 50, 16.5); turm('x', 42, 15); turm('-x', 38, 16);
    K.dreh('glut', [[44, 16.6], [44, 17], [45.6, 17], [45.6, 16.6]], { y: a, v: 92, achse: 'y', seg: 40, zu: true, farbe: LICHT, hell: 0.25 });
    for (const v of [34, 164]) { K.strang('alu', spiegel([[13, y - 5.4, 0.8], [13.6, y + 1, 0.8], [10, y + 7, 1.5], [10, a - 15, 0]]), v - 12, v + 12, { fase: 0.9 }); K.rohr('alu', v - 12, v + 12, 23.4, 18, { ...T, fase: 0.9 }); K.beid(s => { K.kasten('alu', s * 23.4, a, v, 7, 12, 24, { fase: 1 }); for (const q of [-7, 7]) K.schraube(s * 23.6, a + 6, v + q, 2.4, 'y', 'inbus', { h: 1.2 }); }); K.schraube(13.4, y - 1, v, 5, 'x', 'inbus', { h: 4 }); }
    K.glas(0, a, -82, 0, 0, { r: 20.6, farbe: 0x141a24, dicht: 0.93 }); K.glas(0, a, 306, 0, 0, { r: 31, farbe: 0x1c2a3a, dicht: 0.9 });
    return { sight: [0, a, -104], optik: 'fernrohr' };
  },
  // Kantiger Block mit Öffnungen nach oben
  kompensator(K, o) {
    const l = o.r > 9.7 ? 74 : o.r > 8.5 ? 60 : 46, b = o.r + 4, u = o.y - o.r - 3.5, q = o.y + o.r + 3.5, n = l > 50 ? 4 : 3, s = (l - 14) / n;
    const ganz = spiegel([[b - 5, u, 1.5], [b, u + 5, 1.5], [b, q - 5, 1.5], [b - 5, q, 1.5]]);
    const seite = [[b - 5, u, 1.5], [b, u + 5, 1.5], [b, o.y + 3, 0.5], [o.ri + 1, o.y + 3, 0.3], [o.ri + 1, o.y - 3, 0], [-o.ri - 1, o.y - 3, 0], [-o.ri - 1, o.y + 3, 0.3], [-b, o.y + 3, 0.5], [-b, u + 5, 1.5], [-b + 5, u, 1.5]];
    K.strang('stahl', ganz, o.v - 1, o.v + 10, { fase: 0.8, loecher: [kreis(0, o.y, o.ri)] }); for (let i = 0; i < n; i++) { const v = o.v + 10 + i * s; K.strang('stahl', seite, v - 0.5, v + s * 0.55, { fase: 0 }); K.strang('stahl', ganz, v + s * 0.55, v + s + (i === n - 1 ? 4 : 0), { fase: 0.7, loecher: [kreis(0, o.y, o.ri)] }); }
    K.beid(d => { K.platte('stahl', [[o.v + 6, o.y - 5, 1.5], [o.v + l - 8, o.y - 5, 1.5], [o.v + l - 12, o.y + 1, 1.5], [o.v + 6, o.y + 1, 1.5]], 1.2, { x: d * b, fase: 0.5 }); }); K.schraube(b, o.y + 5, o.v + 5, 2.2, 'x', 'inbus'); return { laenge: l };
  },
  // Gerändelter Ring mit Kerben, schnürt die Garbe zusammen
  wuerge(K, o) {
    const l = 52; jeLauf(o, x => { K.dreh('stahl', [[-2, o.ri], [-2, o.r + 1.4], [-0.6, o.r + 2.6], [26, o.r + 2.6], [27, o.r + 1.2], [l - 2, o.r - 0.2], [l, o.r - 1.4], [l, o.ri - 1.2]], { x, y: o.y, v: o.v, seg: 48, zu: true, hell: 1.3, rf: (a, w, r) => (a > 0 && a < 25 && r > o.r + 2 ? r - (Math.floor(w / Math.PI * 14) % 2) * 0.9 : r) });
      K.dreh('kupfer', [[29, o.r + 0.8], [29, o.r + 1.7], [32, o.r + 1.5], [32, o.r + 0.6]], { x, y: o.y, v: o.v, seg: 36, zu: true }); K.dreh('loch', [[l - 1, o.ri - 1.2], [l - 24, o.ri - 1.2], [l - 24, 0]], { x, y: o.y, v: o.v, seg: 24, offen: true }); for (let i = 0; i < 4; i++) K.lage({ x, y: o.y, rz: i * Math.PI / 2 }, () => K.kasten('loch', 0, o.r - 0.9, o.v + l - 5, 2.2, 1.6, 9, { fase: 0 })); });
    return { laenge: l };
  },
  // Laufverlängerung mit Längsnuten und Mutter
  langlauf(K, o, w) {
    const S = w === 'donnerhahn' ? 'edel' : 'stahl', l = o.r > 15 ? 96 : 84, r = o.r > 15 ? 13 : o.r;
    K.dreh(S, [[-3, o.ri], [-3, o.r + 0.6], [-2, o.r + 1.8], [10, o.r + 1.8], [11, r + 0.6], [16, r], [l - 12, r - 0.6], [l - 11, r + 1.4], [l - 1, r + 1.4], [l, r], [l, o.ri]], { y: o.y, v: o.v, seg: 48, zu: true, rf: (a, w, q) => (a < 10.5 && q > o.r + 1 ? q / Math.cos(((w + 7) % (Math.PI / 3)) - Math.PI / 6) * 0.93 : a > 18 && a < l - 14 && Math.cos(w * 6) > 0.4 ? q - 1.5 : q) });
    K.dreh('loch', [[l - 1, o.ri], [l - 20, o.ri], [l - 20, 0]], { y: o.y, v: o.v, seg: 24, offen: true }); if (o.r > 15) for (let i = 0; i < 4; i++) K.dreh('glut', [[22 + i * 15, r + 0.2], [22 + i * 15, r + 1.6], [26 + i * 15, r + 1.6], [26 + i * 15, r + 0.2]], { y: o.y, v: o.v, seg: 36, zu: true, farbe: LICHT, hell: 0.3 });
    return { laenge: l };
  },
  daempfer(K, o) {
    const l = o.v < 200 ? 118 : o.v > 700 ? 205 : 158, r = o.v < 200 ? 14 : o.v > 700 ? 21 : 18.5;
    K.dreh('alu', [[-2, o.ri], [-2, o.r + 1.5], [0, o.r + 2.4], [7, o.r + 2.4], [9, r - 2], [11, r], [30, r], [31, r - 0.9], [34, r - 0.9], [35, r], [l - 16, r], [l - 15, r - 0.9], [l - 12, r - 0.9], [l - 11, r], [l - 2, r], [l, r - 2], [l, o.ri + 1.6], [l - 4, o.ri]], { y: o.y, v: o.v, seg: 52, zu: true, hell: 0.72, abrieb: 0.7, rf: (a, w, q) => (a > 10 && a < 31 && q > r - 0.5 ? q - (Math.floor(w / Math.PI * 16) % 2) * 0.7 : q) });
    K.dreh('loch', [[l - 4, o.ri + 0.2], [l - 40, o.ri + 0.2], [l - 40, 0]], { y: o.y, v: o.v, seg: 24, offen: true }); for (let i = 0; i < 6; i++) K.lage({ y: o.y, rz: i * Math.PI / 3 }, () => K.bolzen('loch', 0, (r + o.ri) / 2 + 1, o.v + l, 1.5, 0.8, 'v', { fase: 0 }));
    K.schrift('LANDWEHR S-7', -1, r - 0.4, o.y - 2.4, o.v + l * 0.72, 4.6, { hell: 0.3 }); return { laenge: l };
  },
  // Stehender Griff mit Fingerrillen
  vordergriff(K, { v, y }) {
    klemme(K, v, y, 40, -1);
    const s = (d, b, t) => ({ v: v - 3 - (d - 6) * 0.1, y: y - d, b, t, w: -5, e: 2.7 }); K.huelle('poly', [s(6, 25, 38), s(12, 24, 32), s(24, 25, 30), s(40, 26, 31), s(56, 26.5, 31), s(68, 27.5, 33), s(74, 26, 31)], { fase: 1.8, n: 28 });
    for (let i = 0; i < 6; i++) K.huelle('gummi', [s(20 + i * 7.6, 27, 32.5), s(23.4 + i * 7.6, 27.4, 33)], { fase: 0.9, n: 28 }); K.huelle('gummi', [s(72, 28.6, 34), s(77, 28, 33)], { fase: 1.4, n: 28 }); K.schraube(0, y - 77, v - 10, 5, '-y', 'schlitz', { h: 0.6 });
    return { hand: [0, y - 40, v - 6] };
  },
  laser(K, { v, y, s }) {
    klemme(K, v, y, 34, s, 12); const m = y + s * 14.5, vorn = v + 33;
    K.strang('poly', spiegel([[8, m - 8.5, 2], [13, m - 4, 2], [13, m + 4, 2], [8, m + 8.5, 2]]), v - 30, vorn - 6, { fase: 1.2 }); K.strang('alu', spiegel([[7.4, m - 7.6, 2], [12, m - 3.6, 2], [12, m + 3.6, 2], [7.4, m + 7.6, 2]]), vorn - 7, vorn, { fase: 0.9, loecher: [kreis(-5, m, 4), kreis(5.4, m, 3)] });
    K.bolzen('glut', 5.4, m, vorn - 4, 2.8, 2, 'v', { fase: 0.2, farbe: ROT, hell: 0.6 }); K.bolzen('blank', -5, m, vorn - 5, 3.9, 2, 'v', { hell: 0.5 }); K.beid(d => { for (let i = 0; i < 4; i++) K.kasten('poly', d * 13.2, m, v - 20 + i * 6, 1, 9, 2.6, { fase: 0.4 }); });
    K.kasten('gummi', -13.2, m, v + 12, 1.6, 7, 14, { fase: 0.6 }); K.schrift('LASER', 1, 13.1, m - 2, v + 5, 4, { hell: 0.6 }); return {};
  },
  zweibein(K, { v, y }) { klemme(K, v, y, 34, -1, 13); zweibein(K, v, y - 6, { l: 190, b: 26, spreiz: 4 }); return {}; },
  // Verlängerung unter dem Magazin
  erweitert(K, o, w) {
    if (w === 'flintbuechse') { K.dreh('stahl', [[655, 0], [655, 15.6], [657, 16.6], [664, 16.6], [665, 14], [738, 14], [738.5, 15.2], [750, 15.2], [752, 13], [752, 0]], { y: 8, seg: 40, rf: (a, q, r) => (a > 738 && r > 14.5 ? r - (Math.floor(q / Math.PI * 14) % 2) * 0.8 : r) }); K.strang('stahl', spiegel([[8, 6, 2], [15, 8, 4], [14, 30, 5], [9, 49, 4]]), 700, 712, { fase: 1 }); return { teil: null }; }
    const h = w === 'hornisse' ? 34 : w === 'stechling' ? 27 : 38, t = o.t / 2;
    K.lage({ x: o.x || 0, y: o.y, v: o.v, rx: o.w }, () => { K.platte('poly', [[-t, -h, 3], [t, -h, 3], [t, 8, 1], [-t, 8, 1]], o.b + 1, { fase: 1.8, hell: 1.35 }); for (let i = 0; i < 3; i++) K.platte('poly', eck(-t - 1, t + 1, -h + 7 + i * (h - 9) / 3, -h + 11 + i * (h - 9) / 3, 1.4), o.b + 3, { fase: 0.8, hell: 1.35 });
      K.platte('gummi', [[-t - 4, -h - 7, 3], [t + 5, -h - 7, 3], [t + 5, -h + 2, 2], [-t - 4, -h + 2, 2]], o.b + 6, { fase: 1.8 }); K.beid(s => K.kasten('lack', s * (o.b / 2 + 1.7), -h / 2 + 4, 0, 0.5, 2, o.t * 0.5, { fase: 0.1, farbe: 0xd9a441, hell: 0.7 })); });
    return { teil: 'magazin' };
  },
  // Zugschlaufe am Magazin; bei Flinten, Doppelflinte und Revolver Halter für Patronen
  schnell(K, o, w) {
    if (w === 'flintbuechse' || w === 'doppelzorn') {
      const x = w === 'doppelzorn' ? 21 : 20, y = w === 'doppelzorn' ? 2 : 12, v = w === 'doppelzorn' ? -178 : -150, n = 4; K.platte('gummi', eck(v - 12, v + n * 25 - 12, y - 15, y + 15, 4), 4, { x, fase: 1.2 });
      for (let i = 0; i < n; i++) { const q = v + 1 + i * 25; K.dreh('lack', [[-14, 0], [-14, 9.2], [-13, 10], [36, 10], [38, 9], [38, 0]], { x: x + 11, y, v: q, achse: 'y', seg: 20, farbe: w === 'doppelzorn' ? 0x2c4a34 : 0x7d1f18, hell: 0.7, kante: 0 }); K.dreh('messing', [[-26, 0], [-26, 10.2], [-25, 11], [-24, 11], [-23.6, 10.1], [-12, 10.1]], { x: x + 11, y, v: q, achse: 'y', seg: 20, offen: true }); K.dreh('gummi', [[-5, 9.8], [-5, 11.4], [7, 11.4], [7, 9.8]], { x: x + 11, y, v: q, achse: 'y', seg: 20, zu: true }); }
      return { teil: null };
    }
    if (w === 'donnerhahn') { // Schnelllader mit sechs Patronen, unter dem Lauf eingeklemmt
      K.strang('stahl', spiegel([[6, -3, 1], [8, 4, 1], [8, 13, 1]]), 138, 156, { fase: 0.8 }); K.dreh('gummi', [[132, 0], [132, 6], [133, 7], [140, 7], [141, 12], [142, 13.4], [152, 13.4], [153, 12.4], [153, 0]], { y: -11, seg: 36, rf: riffel(12, 0.8, 13) });
      for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3, x = Math.cos(q) * 8, y = -11 + Math.sin(q) * 8; K.dreh('messing', [[152, 3.7], [178, 3.7], [178, 3.3]], { x, y, seg: 14, offen: true }); K.dreh('kupfer', [[178, 3.4], [183, 2.6], [186, 0]], { x, y, seg: 14, offen: true }); } return { teil: null };
    }
    const t = o.t / 2, l = Math.min(t * 0.72, 22); K.lage({ x: o.x || 0, y: o.y, v: o.v, rx: o.w }, () => { K.platte('gummi', [[-t - 2, -9, 3], [t + 3, -9, 3], [t + 3, 7, 2], [-t - 2, 7, 2]], o.b + 5.5, { fase: 1.6 }); for (let i = 0; i < 2; i++) K.platte('gummi', eck(-t - 2.6, t + 3.6, -6 + i * 7, -3 + i * 7, 1), o.b + 7, { fase: 0.8 });
      K.band('gummi', [[-l, -7, 5], [-l * 0.95, -20, 4.4], [-l * 0.5, -30, 4.4], [l * 0.5, -30, 4.4], [l * 0.95, -20, 4.4], [l, -7, 5]], 15, 4.4, { fase: 1, k: 5, farbe: 0x7a3a1c, hell: 0.9 }); });
    return { teil: 'magazin' };
  },
};

const teile = new Map(), _v = new THREE.Vector3();
/** Aufsatz x für die Waffe w: { modell, neu } (einmal gebaut, Geometrien geteilt). */
function aufsatzTeil(w, x, ctx) {
  const k = w + '+' + x; let t = teile.get(k); if (t) return t;
  const O = ORT[w], platz = AUFSAETZE[x].platz, o = (platz === 'visier' ? O.visier : platz === 'muendung' ? O.lauf : platz === 'magazin' ? O.mag : O[x] || O.griff) || {}, K = werkbank(ctx), neu = { teil: o.teil || null, ...BAU[x](K, o, w) }, modell = K.fertig(AUFSAETZE[x].name, { aufsatz: x });
  modell.name = 'aufsatz'; teile.set(k, t = { modell, neu, o }); return t;
}
const weg = (g, name) => { const o = g.getObjectByName(name); if (o) o.removeFromParent(); };

/** Untergruppen 'optik' und 'muendung' in den Hauptteil zurückführen (spart zwei Zeichenaufrufe). g wird verändert. */
export function ganz(g) {
  const haupt = g.children.find(c => c.isMesh && c.geometry.attributes.stoff); if (!haupt) return g; const dazu = [];
  for (const n of ['optik', 'muendung']) { const u = g.getObjectByName(n); if (!u) continue; for (const c of [...u.children]) if (c.geometry.attributes.stoff) dazu.push(c.geometry); else g.add(c); u.removeFromParent(); }
  if (dazu.length) { const alle = [haupt.geometry, ...dazu], gross = alle.reduce((s, q) => s + q.attributes.position.count, 0) > 65535; const geo = mergeGeometries(gross ? alle.map(q => { const c = q.clone(); c.setIndex(new THREE.BufferAttribute(new Uint32Array(q.index.array), 1)); return c; }) : alle); geo.computeBoundingBox(); geo.computeBoundingSphere(); haupt.geometry = geo; }
  return g;
}
/** Aufsätze an ein Waffenmodell hängen. g = Kopie des Rohmodells, wird verändert. ctx = { toon } wie bei den Waffen. */
export function baueAn(g, w, auf, ctx) {
  const u = g.userData;
  for (const x of auf) {
    const { modell, neu, o } = aufsatzTeil(w, x, ctx), platz = AUFSAETZE[x].platz, m = modell.clone(true), ziel = (neu.teil && g.getObjectByName(neu.teil)) || g; m.userData = { aufsatz: x };
    if (platz === 'visier') { weg(g, 'optik'); weg(g, 'punkt'); }
    if (platz === 'muendung') weg(g, 'muendung');
    if (ziel !== g) m.position.copy(ziel.position).negate(); ziel.add(m);
    if (neu.sight) { u.sight = [neu.sight[0] / 1000, neu.sight[1] / 1000, -neu.sight[2] / 1000]; u.optik = neu.optik; if (neu.auge) u.auge = neu.auge; }
    if (neu.laenge) u.muzzle = [0, o.y / 1000, -(o.v + neu.laenge) / 1000];
    if (neu.hand) { u.hand = [neu.hand[0] / 1000, neu.hand[1] / 1000, -neu.hand[2] / 1000]; }
  }
  u.auf = [...auf]; return g;
}
/** Loser Aufsatz für Boden und Vorschau: das Teil allein, mittig im Ursprung. */
export function aufsatzModell(x, ctx) {
  const w = AUFSAETZE[x].fuer.includes('grenzer') ? 'grenzer' : AUFSAETZE[x].fuer[0], m = aufsatzTeil(w, x, ctx).modell.clone(true), g = new THREE.Group(); new THREE.Box3().setFromObject(m).getCenter(_v); m.position.sub(_v); g.add(m); g.userData = { aufsatz: x }; return g;
}
