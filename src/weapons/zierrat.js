// Zierteile der Waffen-Skins: je Satz ein Schmuckstück (A, sitzt auf der Seite des Gehäuses) und ein kleines Beiwerk (B, am Vorderschaft und am Schaft).
// Jedes Stück wird einmal gebaut und an allen Waffen wiederverwendet. Bauraum: x rechts, y oben, z zum Betrachter, Halbmesser etwa 10 mm, Boden bei z = 0.
// Bewegliche Teile heißen „z-…“, wie sie sich bewegen steht in BEWEGE, wann in ../game/ansehenSaetze.js (Feld zier).
// Mündung, Schienen, Visier und Magazinboden bleiben frei, dort sitzen Aufsätze.
import * as THREE from 'three';
import { werkbank } from './baukasten.js';
import { toon } from '../world/materials.js';
import { satzMaterial, eigenesMaterial } from './haut.js';

const { sin, cos, PI } = Math, U = 2 * PI;
/** Wo die Stücke sitzen: [nach vorn, hoch, Halbmesser, bewegliche Gruppe] in mm. */
export const ANKER = {
  stechling: { A: [62, 22, 10, 'schlitten'], B: [118, 3, 5], C: [-14, -62, 11] }, flintbuechse: { A: [195, 36, 12], B: [300, 36, 8] }, wespe: { A: [25, 25, 13], B: [240, 28, 9] },
  grenzer: { A: [30, 35, 15], B: [400, 45, 11], C: [-230, 38, 12] }, dreischlag: { A: [40, 38, 16], B: [430, 45, 11], C: [-150, 30, 12] }, donnerhahn: { A: [170, 34, 11], B: [215, 30, 6], C: [-12, -50, 11] },
  hornisse: { A: [10, 38, 16], B: [215, 45, 9], C: [-180, 45, 12] }, falkenauge: { A: [30, 30, 12], B: [440, 16, 10], C: [-150, 25, 11] }, doppelzorn: { A: [75, 0, 11], B: [330, 28, 8, 'laeufe'], C: [-150, -30, 20] }, sternbrecher: { A: [60, 45, 16], B: [400, 50, 10], C: [-240, 40, 12] },
};

function helfer(K) {
  const H = {
    /** Platte aus einem Umriss in der Ansicht von vorn, von z0 bis z1. */
    P: (s, p, z0, z1, o) => K.strang(s, p, -z1, -z0, o),
    scheibe: (s, x, y, r, z0, z1, o = {}) => K.bolzen(s, x, y, -(z0 + z1) / 2, r, z1 - z0, 'v', { seg: r < 2 ? 10 : 22, fase: Math.min(0.35, r * 0.2), ...o }),
    /** Kugel, mit sx, sy, sz gestreckt. */
    kugel(s, x, y, z, r, o = {}) { const n = o.n ?? (r < 1.4 ? 5 : 9), p = []; for (let i = 0; i <= n; i++) p.push([-cos(i / n * PI) * r, sin(i / n * PI) * r]); K.lage({ x, y, v: -z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 }, () => K.dreh(s, p, { achse: 'y', seg: o.seg ?? (r < 1.4 ? 7 : 16), glatt: 80, form: (q) => { q.x *= o.sx ?? 1; q.y *= o.sy ?? 1; q.v *= o.sz ?? 1; o.form?.(q); }, ...o.stil })); },
    /** Spitz zulaufend von (x,y,z) nach oben, gedreht um rz (links) und rx (nach vorn), Spitze um bx, bz gebogen. */
    zapfen(s, x, y, z, l, r, o = {}) { const n = o.n ?? 5, p = [[0, 0]]; for (let i = 0; i <= n; i++) p.push([i / n * l, r * (1 - (i / n) ** (o.hoch ?? 1.3)) + 0.02]); K.lage({ x, y, v: -z, rx: o.rx || 0, rz: o.rz || 0, ry: o.ry || 0 }, () => K.dreh(s, p, { achse: 'y', seg: o.seg ?? 7, glatt: 70, form: (q) => { const k = q.y / l; q.x = q.x * (o.sx ?? 1) + (o.bx || 0) * k * k; q.v = q.v * (o.sz ?? 1) - (o.bz || 0) * k * k; }, ...o.stil })); },
    ring(s, x, y, z, R, r, o = {}) { const p = []; for (let i = 0; i < 6; i++) p.push([cos(i / 6 * U) * r * (o.flach ?? 1), R + sin(i / 6 * U) * r]); K.lage({ x, y, v: -z, rx: o.rx || 0, ry: o.ry || 0 }, () => K.dreh(s, p, { zu: true, seg: o.seg ?? 28, glatt: 70, kante: 0, ...o.stil })); },
    stern(n, r0, r1, w = PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = w + i / n * PI, r = i % 2 ? r1 : r0; p.push([cos(a) * r, sin(a) * r]); } return p; },
    teil: (name, o, fn) => K.gruppe('z-' + name, [o[0], o[1], -(o[2] || 0)], fn),
  };
  return H;
}
export const GOLD = { farbe: 0xd8a038 }, ROT = { farbe: 0xa80f12 };
export const herz = (r) => Array.from({ length: 26 }, (_, i) => { const t = -i / 26 * U; return [r * 0.062 * 16 * sin(t) ** 3, r * 0.062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + r * 0.1]; });

export const BAU = {
  yokai: {
    A(K, { P, kugel, zapfen, scheibe, teil }) { // Dämonenmaske: rotes Gesicht, goldene Hörner, weiße Mähne, beweglicher Kiefer
      const haut = { farbe: 0xb01210, abrieb: 0.4 };
      for (let i = 0; i < 13; i++) { const w = -0.35 + i / 12 * (PI + 0.7), q = i % 2 ? 1 : 0.82; zapfen('lack', cos(w) * 7.2, 1 + sin(w) * 6.6, 1.2, 7.5 * q, 1.7, { rz: w - PI / 2, bx: cos(w) * -1.6 + (i % 2 ? 1.2 : -1.2), stil: { farbe: 0xd9d2c4 } }); }
      kugel('lack', 0, 1.6, 0.6, 8.2, { sz: 0.66, sy: 0.92, form: (q) => { if (q.y < -3.4) q.y = -3.4 + (q.y + 3.4) * 0.12; q.v *= 1 - 0.018 * Math.abs(q.x); }, stil: haut });
      for (const s of [1, -1]) {
        zapfen('messing', s * 4.6, 7, 2.6, 9.5, 1.75, { rz: -s * 0.42, bx: s * -2.8, bz: 2.4, n: 7, seg: 9, stil: GOLD });
        K.draht('messing', [[s * 1.1, 2.7, -6.1], [s * 3.3, 4.5, -5.6], [s * 6.4, 6.6, -3.4]], 0.85, { ...GOLD, seg: 6 }); // Brauen
        kugel('loch', s * 3.2, 2.1, 4.9, 1.65, { sx: 1.15, sy: 0.72, rz: s * 0.35 }); kugel('glut', s * 3.15, 2.05, 6.0, 1.0, { sx: 1.1, sy: 0.62, rz: s * 0.35, stil: { farbe: 0xffb020 } });
        kugel('lack', s * 4.9, -0.8, 3.9, 2.5, { sz: 0.8, stil: haut }); // Wangen
        K.draht('messing', [[s * 1.7, -1.7, -5.9], [s * 4.4, -2.2, -5], [s * 6.6, -0.6, -2.8]], 0.42, { ...GOLD, seg: 5 });
        kugel('lack', s * 1.15, -0.55, 6, 1.05, { stil: haut }); zapfen('lack', s * 2.7, -2.1, 5.2, -3.3, 0.68, { rx: 0, stil: { farbe: 0xf2ead2 } });
        for (const x of [0.7, 1.6]) kugel('lack', s * x, -2.6, 5.4, 0.5, { sy: 1.2, stil: { farbe: 0xf2ead2 } });
      }
      zapfen('lack', 0, -1.5, 5.6, 5, 1.5, { rx: -0.12, bz: -0.9, sz: 1.1, stil: haut }); kugel('messing', 0, 5.2, 5.6, 0.95, { stil: GOLD }); kugel('loch', 0, -3.6, 2.4, 5.4, { sy: 0.3, sz: 0.5 });
      teil('kiefer', [0, -2.6, 0.5], () => {
        kugel('lack', 0, -3.6, 1, 5.9, { sz: 0.78, sy: 0.75, form: (q) => { if (q.y > -0.3) q.y = -0.3 + (q.y + 0.3) * 0.1; }, stil: haut });
        for (const s of [1, -1]) { zapfen('lack', s * 3.4, -3.9, 4.2, 4.1, 0.72, { rz: -s * 0.12, bx: s * 0.5, stil: { farbe: 0xf2ead2 } }); for (const x of [0.65, 1.6, 2.4]) kugel('lack', s * x, -3.7, 5 - x * 0.2, 0.46, { sy: 1.2, stil: { farbe: 0xf2ead2 } }); zapfen('lack', s * 1.1, -7, 3.6, -5, 1.1, { bx: s * 0.8, stil: { farbe: 0xd9d2c4 } }); }
        zapfen('lack', 0, -7.2, 4, -6.4, 1.3, { stil: { farbe: 0xd9d2c4 } }); K.draht('messing', [[-3.6, -5.4, -4.4], [0, -6.2, -5.7], [3.6, -5.4, -4.4]], 0.4, { ...GOLD, seg: 5 });
      });
    },
    B(K, { P, kugel, teil }) { // Papierstreifen mit Bannzeichen an einer Kordel
      K.draht('lack', [[-7, 4, -1.4], [-2.5, 2.8, -2], [2.5, 2.8, -2], [7, 4, -1.4]], 1.1, { ...ROT, seg: 7 }); kugel('messing', 0, 3, 2.2, 1.9, { stil: GOLD });
      for (const [i, x] of [-4.6, 0, 4.6].entries()) teil('zettel' + i, [x, 2.6, 1.6], () => { P('lack', [[x - 1.7, 2.6], [x - 1.7, -10], [x + 1.7, -10], [x + 1.7, 2.6]], 1.5, 1.8, { farbe: 0xe9dfc2, fase: 0 }); for (const [a, b, c, d] of [[-1, 0, 1, 0.5], [-0.25, -5, 0.25, 0.5], [-1.1, -2.4, 1.1, -1.9], [-1, -5, 1, -4.5], [-0.8, -8, 0.8, -7.3]]) P('lack', [[x + a, b], [x + c, b], [x + c, d], [x + a, d]], 1.78, 1.95, { ...ROT, fase: 0 }); });
    },
  },
  roentgen: {
    A(K, { ring, scheibe, kugel, teil }) { // Zahnräder hinter Glas
      const rad = (x, y, z, r, n) => { K.strang('messing', Array.from({ length: n * 4 }, (_, i) => { const a = i / (n * 4) * U, q = i % 4 < 2 ? r : r * 0.82; return [x + cos(a) * q, y + sin(a) * q]; }), -z - 1.1, -z, { fase: 0.12, loecher: [Array.from({ length: 12 }, (_, i) => [x + cos(i / 12 * U) * r * 0.55, y + sin(i / 12 * U) * r * 0.55])] }); for (let i = 0; i < 4; i++) K.lage({ x, y, v: -z - 0.5, rz: i * PI / 4 }, () => K.kasten('messing', 0, 0, 0, r * 1.2, r * 0.13, 0.7)); scheibe('blank', x, y, r * 0.2, z - 0.4, z + 1.6); };
      teil('rad1', [-2.6, 1.4, 0], () => rad(-2.6, 1.4, -2, 5.6, 14)); teil('rad2', [4.7, -2.6, 0], () => rad(4.7, -2.6, -1.4, 3.8, 10)); ring('edel', 0, 0, 0.3, 9.6, 0.7); for (let i = 0; i < 6; i++) { const w = i / 6 * U; kugel('glut', cos(w) * 9.6, sin(w) * 9.6, 0.9, 0.55, { stil: { farbe: 0x7fe9ff } }); }
    },
    B(K, { kugel }) { K.draht('blank', Array.from({ length: 57 }, (_, i) => [-10 + i / 56 * 20, cos(i / 8 * U) * 3, -(-3.5 + sin(i / 8 * U) * 3)]), 0.42, { k: 170, seg: 5 }); kugel('kupfer', -11, 0, -3.5, 2.4, { sx: 0.4 }); kugel('kupfer', 11, 0, -3.5, 2.4, { sx: 0.4 }); },
  },
  spieluhr: {
    A(K, { P, ring, scheibe, kugel, zapfen, teil }) { // runde Dose mit Deckel, innen dreht sich eine Tänzerin
      K.dreh('messing', [[0, 0], [0, 10], [1.8, 10.4], [3.4, 9.8], [3.4, 8.6], [1.2, 8.4], [1.2, 0]], { achse: '-v', seg: 36, ...GOLD }); scheibe('lack', 0, 0, 8.3, 1, 1.35, { farbe: 0x7a1428 }); for (let i = 0; i < 16; i++) { const w = i / 16 * U; kugel('messing', cos(w) * 9.6, sin(w) * 9.6, 3.2, 0.62, { stil: GOLD }); }
      teil('taenzerin', [0, 0, 1.4], () => { // steht in Blickrichtung aus der Dose heraus: Körper entlang z
        K.lage({ v: -1.5, y: -3.4 }, () => { kugel('lack', 0, 2.6, 0, 3.4, { sy: 0.2, seg: 18, form: (q) => { q.y += 0.35 * sin(Math.atan2(q.v, q.x) * 7) * Math.hypot(q.x, q.v) / 3.4; }, stil: { farbe: 0xf4b8c4 } }); zapfen('lack', 0, 0, 0, 2.7, 0.42, { stil: { farbe: 0xf0d8c4 }, hoch: 6 }); zapfen('lack', 0, 2.5, 0, 2.6, 0.85, { hoch: 5, stil: { farbe: 0xf6dfe2 } }); kugel('lack', 0, 5.75, 0, 0.82, { stil: { farbe: 0xf0d8c4 } }); kugel('holz', 0, 6.5, -0.2, 0.55);
          for (const s of [1, -1]) K.draht('lack', [[s * 0.6, 4.7, 0], [s * 1.9, 5.9, 0], [s * 0.7, 7.5, 0]], 0.22, { farbe: 0xf0d8c4, seg: 5 }); K.draht('lack', [[0.2, 2.2, 0], [2, 1.5, 0], [0.2, 1, 0]], 0.26, { farbe: 0xf0d8c4, seg: 5 }); }); });
      teil('deckel', [-9.8, 0, 3.6], () => { K.dreh('messing', [[3.5, 0], [3.5, 9.9], [4.3, 10.1], [5.4, 8.6], [6.4, 5], [6.8, 0]], { achse: '-v', seg: 36, ...GOLD }); K.dreh('lack', [[5.3, 7.9], [6.55, 5], [6.95, 0]], { achse: '-v', seg: 30, offen: true, farbe: 0x1a8a94 }); P('lack', Array.from({ length: 40 }, (_, i) => { const w = i / 40 * U, r = 3.1 + 1.2 * cos(5 * w); return [cos(w) * r, sin(w) * r]; }), 6.4, 7.05, { farbe: 0xe9dcc0, fase: 0.1 }); kugel('messing', 0, 0, 7, 1.1, { stil: GOLD }); });
      teil('kurbel', [11, -3, 1.6], () => { K.draht('messing', [[9.5, -3, -1.6], [13, -3, -1.6], [13, -6.4, -1.6]], 0.55, { ...GOLD, seg: 6 }); kugel('lack', 13, -7, 1.6, 1.1, { stil: { farbe: 0x7a1428 } }); });
    },
    B(K, { P, kugel }) { for (const s of [1, -1]) K.draht('messing', Array.from({ length: 22 }, (_, i) => { const w = i * 0.42, r = 0.6 + i * 0.16; return [s * (3.6 + cos(w) * r), sin(w) * r, -0.8]; }), 0.45, { ...GOLD, seg: 5 }); kugel('lack', 0, 0, 1, 2, { sz: 0.6, stil: { farbe: 0x7a1428 } }); K.draht('messing', [[-10, -3.6, -0.6], [0, -4.6, -0.8], [10, -3.6, -0.6]], 0.4, { ...GOLD, seg: 5 }); },
  },
  gewitterglas: {
    A(K, { ring, kugel, scheibe, teil }) { // Glaskugel mit gefangenem Blitz, von Kupfer gehalten
      K.dreh('kupfer', [[0, 0], [0, 10], [1.4, 10.2], [3, 8.8], [3, 7.6], [0.8, 7.4], [0.8, 0]], { achse: '-v', seg: 30 }); kugel('lack', 0, 0, 2.6, 7.4, { sz: 0.8, stil: { farbe: 0x0a1424, abrieb: 0 } });
      for (let j = 0; j < 5; j++) { const w = j / 5 * U + 0.3, p = []; for (let i = 0; i < 6; i++) { const u = i / 5 * 1.25, r = 7.55 * sin(u), z = 2.6 + 6.05 * cos(u), a = w + (i % 2 ? 0.16 : -0.16) * (i ? 1 : 0); p.push([cos(a) * r, sin(a) * r, -z]); } K.draht('glut', p, 0.22, { farbe: 0x8fb4ff, seg: 4, spannung: 0.05 }); }
      for (let i = 0; i < 4; i++) { const w = i / 4 * U + PI / 4; K.draht('kupfer', [[cos(w) * 9.4, sin(w) * 9.4, -1.5], [cos(w) * 8.4, sin(w) * 8.4, -5.4], [cos(w) * 5.4, sin(w) * 5.4, -8.1]], 0.7, { seg: 6 }); } kugel('glut', 0, 0, 8.6, 1.1, { stil: { farbe: 0xb8ccff } });
    },
    B(K, { kugel, scheibe }) { scheibe('poly', 0, 0, 3.2, 0, 1.4); K.draht('kupfer', Array.from({ length: 49 }, (_, i) => [cos(i / 8 * U) * (4.6 - i * 0.055), sin(i / 8 * U) * (4.6 - i * 0.055), -1.4 - i * 0.12]), 0.45, { k: 130, seg: 5 }); kugel('glut', 0, 0, 8.2, 1.5, { stil: { farbe: 0x9dbcff } }); },
  },
  zirkus: {
    A(K, { P, kugel, stern, scheibe, zapfen, teil }) { // Zirkuszelt mit Stern, darum Glühlampen
      P('lack', Array.from({ length: 30 }, (_, i) => [cos(i / 30 * U) * 9, sin(i / 30 * U) * 9]), 0, 1, { farbe: 0x1c1030 }); for (let i = 0; i < 14; i++) { const w = i / 14 * U; scheibe('messing', cos(w) * 9.2, sin(w) * 9.2, 1.05, 0.4, 1.5, GOLD); kugel('glut', cos(w) * 9.2, sin(w) * 9.2, 1.9, 0.82, { stil: { farbe: i % 2 ? 0xffc060 : 0xff5a4a } }); }
      for (let i = 0; i < 6; i++) { const a = -6 + i * 2, b = a + 2; P('lack', [[a, -4.4], [b, -4.4], [b * 0.84, 0], [a * 0.84, 0]], 1, 2.2 - Math.abs(i - 2.5) * 0.25, { farbe: i % 2 ? 0xe8dcc4 : 0x8a1020, fase: 0 }); P('lack', [[a * 0.95, 0], [b * 0.95, 0], [0, 5.6]], 1.2, 2.7 - Math.abs(i - 2.5) * 0.25, { farbe: i % 2 ? 0x8a1020 : 0xe8dcc4, fase: 0 }); }
      K.kasten('messing', 0, 6.6, -2, 0.35, 2.6, 0.35, GOLD); teil('stern', [0, 0, 3], () => P('messing', stern(5, 3.4, 1.5), 2.6, 3.6, { ...GOLD, fase: 0.3 }));
    },
    B(K, { P, kugel }) { const y = (x) => -2 - 3.6 * (1 - (x / 11) ** 2); K.draht('gummi', Array.from({ length: 9 }, (_, i) => { const x = -11 + i * 2.75; return [x, y(x) + 5, -0.9]; }), 0.4, { seg: 5 }); for (let i = 0; i < 7; i++) { const x = -9 + i * 3; kugel('glut', x, y(x) + 3.9, 1, 0.85, { sy: 1.25, stil: { farbe: [0xffc060, 0xff5a4a, 0x7ab8ff][i % 3] } }); } },
  },
  sternenkarte: {
    A(K, { P, ring, scheibe, kugel, stern, teil }) { // Astrolabium aus drei Ringen
      scheibe('brueniert', 0, 0, 9, 0, 0.8, { farbe: 0x10143c }); ring('messing', 0, 0, 1.2, 9.6, 0.85, { stil: GOLD }); for (let i = 0; i < 24; i++) { const w = i / 24 * U, l = i % 6 ? 0.8 : 1.6; K.lage({ rz: w }, () => K.kasten('messing', 9 - l, 0, -1.1, l, 0.22, 0.5, { ...GOLD, fase: 0.05 })); }
      teil('ring1', [0, 0, 2.6], () => { ring('messing', 0, 0, 2.6, 7.4, 0.45, { stil: GOLD }); kugel('glut', 7.4, 0, 2.6, 0.9, { stil: { farbe: 0xcfe0ff } }); kugel('messing', -7.4, 0, 2.6, 0.7, { stil: GOLD }); });
      teil('ring2', [0, 0, 2.6], () => { ring('messing', 0, 0, 2.6, 5.4, 0.42, { stil: { farbe: 0xc8ccd8 } }); kugel('glut', 0, 5.4, 2.6, 0.75, { stil: { farbe: 0xffe2a0 } }); }); kugel('messing', 0, 0, 2.6, 2.2, { stil: GOLD }); teil('nadel', [0, 0, 5], () => P('messing', stern(4, 5.6, 0.9), 4.6, 5.1, { ...GOLD, fase: 0.1 }));
    },
    B(K, { P, kugel, stern }) { P('messing', stern(8, 4.6, 1.7), 0, 1.1, { ...GOLD, fase: 0.3 }); kugel('glut', 0, 0, 1.3, 1.1, { stil: { farbe: 0xcfe0ff } }); for (const [x, y] of [[-8, 1.6], [7.4, -1.8], [9.6, 1.4]]) P('messing', stern(4, 1.7, 0.5).map(([a, b]) => [a + x, b + y]), 0, 0.7, { ...GOLD, fase: 0.1 }); },
  },
  drachenei: {
    A(K, { kugel, zapfen, scheibe, teil }) { // Ei in goldenen Krallen, Schale in zwei Hälften
      const ei = { farbe: 0xa81428, abrieb: 0.2 }, zack = (q, s) => { const w = Math.atan2(q.v, q.x), g = 1.2 + 1.1 * sin(w * 5) * Math.sign(cos(w * 3)); if (s > 0 ? q.y < g : q.y > g) q.y = g; };
      scheibe('messing', 0, -1, 7.8, 0, 1.4, GOLD); teil('schaleU', [0, 0, 3], () => { kugel('lack', 0, 0, 3.6, 7, { sy: 1.22, sz: 0.78, n: 14, seg: 26, form: (q) => { q.x *= 1 - q.y * 0.018; zack(q, -1); }, stil: ei }); });
      teil('schaleO', [0, 2, -1], () => { kugel('lack', 0, 0, 3.6, 7, { sy: 1.22, sz: 0.78, n: 14, seg: 26, form: (q) => { q.x *= 1 - q.y * 0.018; zack(q, 1); }, stil: ei }); for (let i = 0; i < 7; i++) kugel('messing', sin(i * 2.1) * 3.6, 4 + cos(i * 2.7) * 2, 7.2 - Math.abs(sin(i * 2.1)) * 1.4, 0.55, { sz: 0.6, stil: GOLD }); });
      for (const w of [-2.5, -1.57, -0.64, 0.2, 2.94]) { zapfen('messing', cos(w) * 7.6, sin(w) * 8 - 1, 0.6, 8.2, 1.3, { rx: PI / 2.4, rz: 0, bx: -cos(w) * 4.4, bz: 0, stil: GOLD, ry: 0, seg: 7, n: 7 }); kugel('messing', cos(w) * 7.6, sin(w) * 8 - 1, 1, 1.7, { stil: GOLD }); } kugel('glut', 0, 0.6, 3.6, 4.6, { sz: 0.7, stil: { farbe: 0xff7a18 } });
    },
    B(K, { zapfen, kugel }) { for (let i = 0; i < 5; i++) zapfen('lack', -8 + i * 4, -1, 0.2, 6.6 - Math.abs(i - 1.5) * 0.9, 1.5, { rz: 0.5, bx: -1.6, rx: 0.55, sz: 0.6, stil: { farbe: 0xd8b46a } }); K.draht('messing', [[-10, -1.6, -0.6], [0, -2.2, -0.9], [10, -1.6, -0.6]], 0.8, { ...GOLD, seg: 6 }); },
  },
  welten: {
    A(K, { P, ring, scheibe, kugel, stern, zapfen, teil }) { // Kompass mit offenem Riss in der Mitte
      K.dreh('messing', [[0, 6.6], [0, 10], [1.2, 10.4], [2.6, 9.6], [2.6, 7], [1.4, 6.6]], { achse: '-v', seg: 40, zu: true, ...GOLD }); scheibe('glut', 0, 0, 6.7, 0.1, 0.7, { farbe: 0x2a4cff }); for (let i = 0; i < 4; i++) { const w = i * PI / 2; K.lage({ rz: w }, () => { P('messing', [[8.4, -1.5], [12.4, 0], [8.4, 1.5]], 1, 3.1, { ...GOLD, fase: 0.3 }); }); }
      teil('ring', [0, 0, 2.8], () => { ring('edel', 0, 0, 2.9, 8.3, 0.62); for (let i = 0; i < 12; i++) { const w = i / 12 * U; kugel('glut', cos(w) * 8.3, sin(w) * 8.3, 3.4, 0.55, { stil: { farbe: [0x7ec850, 0x9fdcff, 0xff8a4a, 0x4ad28a, 0xff4fd0, 0xffb0c8, 0xffc84a, 0x5a9cff, 0xf0ead8, 0xb06ad8, 0xd86a3a, 0xffffff][i] } }); } });
      teil('nadel', [0, 0, 3.8], () => { P('messing', [[-1.3, 0], [0, -5.8], [1.3, 0]], 3.4, 4.1, { farbe: 0xe8ecf4, fase: 0.15 }); P('messing', [[1.3, 0], [0, 5.8], [-1.3, 0]], 3.4, 4.1, { farbe: 0xc0202c, fase: 0.15 }); kugel('messing', 0, 0, 4, 1, { stil: GOLD }); });
    },
    B(K, { P, kugel, ring }) { ring('messing', 0, 0, 0.8, 4.4, 0.7, { stil: GOLD }); kugel('glut', 0, 0, 0.8, 2.7, { sz: 0.4, stil: { farbe: 0x3a62ff } }); for (const s of [1, -1]) P('messing', [[s * 5, -1.1], [s * 11, 0], [s * 5, 1.1]], 0, 0.9, { ...GOLD, fase: 0.25 }); },
  },
  startbahn: {
    A(K, { P, ring, scheibe, kugel, teil }) { // Triebwerk mit Schaufelrad
      K.dreh('blank', [[0, 0], [0, 9.4], [2.4, 10.2], [5, 9.6], [6, 8.8], [5, 8.2], [1, 8], [1, 0]], { achse: '-v', seg: 40, farbe: 0xd4d8dc }); teil('rotor', [0, 0, 2], () => { for (let i = 0; i < 15; i++) K.lage({ rz: i / 15 * U }, () => K.lage({ x: 4.8, v: -2.4, rx: 0.7 }, () => K.kasten('stahl', 0, 0, 0, 6.4, 2.1, 0.3, { farbe: 0x70777f, fase: 0.05 }))); K.dreh('lack', [[1.4, 2.5], [3, 2.3], [5, 1.2], [5.8, 0]], { achse: '-v', seg: 18, farbe: 0x16181c }); K.draht('lack', Array.from({ length: 10 }, (_, i) => { const w = i * 0.55, r = 2.2 - i * 0.2; return [cos(w) * r, sin(w) * r, -3.2 - i * 0.28]; }), 0.24, { farbe: 0xffffff, seg: 4 }); });
      for (let i = 0; i < 12; i++) { const w = i / 12 * U; kugel('blank', cos(w) * 9.7, sin(w) * 9.7, 3.2, 0.4); }
    },
    B(K, { P, kugel, scheibe }) { P('lack', [[-7, -3], [6, -3], [9, 4], [5, 4]], 0, 1, { farbe: 0x0b3a8c, fase: 0.3 }); P('lack', [[-3, -1.4], [6.4, -1.4], [7.4, 1], [0, 1]], 0.9, 1.25, { farbe: 0xe8edf2, fase: 0 }); scheibe('stahl', -8.6, 0, 1.5, 0, 0.8); kugel('glut', -8.6, 0, 1.1, 1.05, { stil: { farbe: 0xff2a1a } }); },
  },
  kommtwieder: {
    A(K, { ring, scheibe, kugel, teil }) { // rotes Auge in blankem Stahl, daneben Kolben
      K.dreh('blank', [[0, 0], [0, 9.6], [1.6, 9.8], [3.2, 8], [4.6, 6.2], [4.6, 5.2], [2, 4.8], [2, 0]], { achse: '-v', seg: 34 }); scheibe('loch', 0, 0, 4.9, 1.9, 2.2); for (let i = 0; i < 6; i++) { const w = i / 6 * U; K.schraube(cos(w) * 8.2, sin(w) * 8.2, -2.4, 0.95, '-v', 'inbus'); }
      teil('auge', [0, 0, 2], () => { kugel('brueniert', 0, 0, 2, 4.2, { sz: 0.85 }); ring('blank', 0, 0, 5, 2.1, 0.4); kugel('glut', 0, 0, 4.6, 1.8, { sz: 0.75, stil: { farbe: 0xff1408 } }); });
      for (const y of [3, -3]) { K.bolzen('stahl', -14, y, -1.6, 1.5, 7, 'x'); K.bolzen('blank', -10, y, -1.6, 0.75, 8, 'x'); }
    },
    B(K, { kugel, scheibe }) { for (const y of [2.6, 0, -2.6]) { K.bolzen('blank', 0, y, -1.1, 0.7, 19, 'x'); K.bolzen('stahl', -5, y, -1.1, 1.1, 8, 'x'); } for (const x of [-9.4, 9.4]) K.kasten('blank', x, 0, -0.9, 2, 7.6, 2, { fase: 0.4 }); },
  },
  himmel: {
    A(K, { P, ring, kugel, stern, zapfen, teil }) { // Fußball aus Diamant und Gold im Lorbeerkranz
      teil('ball', [0, 0, 3], () => { kugel('lack', 0, 0, 3, 6.2, { n: 12, seg: 24, stil: { farbe: 0xeef6f8, abrieb: 0 } }); const phi = (1 + Math.sqrt(5)) / 2, e = []; for (const a of [1, -1]) for (const b of [phi, -phi]) e.push([0, a, b], [a, b, 0], [b, 0, a]); for (const q of e) { const l = Math.hypot(...q), v = new THREE.Vector3(...q).divideScalar(l), r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); K.lage({ x: v.x * 6, y: v.y * 6, v: -(3 + v.z * 6), rx: r.x, ry: r.y, rz: r.z }, () => K.dreh('messing', [[-0.6, 0], [-0.6, 2.3], [0.1, 2.2], [0.45, 0]], { achse: 'y', seg: 5, glatt: 10, farbe: 0x128f96 })); } });
      for (const s of [1, -1]) { K.draht('messing', Array.from({ length: 8 }, (_, i) => { const w = -PI / 2 + s * i * 0.36; return [cos(w) * 9.4, sin(w) * 9.4, -1]; }), 0.45, { ...GOLD, seg: 5 }); for (let i = 0; i < 8; i++) { const w = -PI / 2 + s * (0.25 + i * 0.33); for (const q of [1, -1]) kugel('messing', cos(w) * (9.4 + q), sin(w) * (9.4 + q), 1.3, 1.45, { sx: 0.45, sz: 0.35, rz: w + s * q * 0.5, stil: GOLD }); } }
    },
    B(K, { P, kugel, stern }) { for (const [x, r] of [[-7, 2.5], [0, 3.6], [7, 2.5]]) { P('messing', stern(5, r, r * 0.45).map(([a, b]) => [a + x, b]), 0, 1, { ...GOLD, fase: 0.25 }); kugel('glut', x, 0, 1.2, r * 0.22, { stil: { farbe: 0x9ff4ff } }); } },
  },
  nachtschicht: {
    A(K, { P, ring, scheibe, kugel, stern, teil }) { // Uhr der Zapfsäule mit Neonring, Strass am Rand
      scheibe('lack', 0, 0, 9.8, 0, 1.6, { farbe: 0xefe8d8 }); ring('messing', 0, 0, 1.8, 9.6, 0.9, { stil: GOLD }); ring('glut', 0, 0, 2, 7.9, 0.42, { stil: { farbe: 0xff2a50 } }); for (let i = 0; i < 9; i++) { const w = PI * 1.2 - i / 8 * PI * 1.4; K.lage({ rz: w }, () => K.kasten('lack', 6.1, 0, -1.7, i % 2 ? 0.9 : 1.6, 0.34, 0.4, { farbe: 0x181818, fase: 0 })); }
      for (let i = 0; i < 18; i++) { const w = i / 18 * U; kugel('blank', cos(w) * 9.6, sin(w) * 9.6, 2.7, 0.62, { seg: 6, n: 4, stil: { farbe: 0xffffff, glatt: 5 } }); }
      teil('zeiger', [0, 0, 2.4], () => { P('lack', [[-0.5, -1.6], [0.5, -1.6], [0.12, 6.4], [-0.12, 6.4]], 2, 2.5, { farbe: 0xc01020, fase: 0 }); kugel('messing', 0, 0, 2.4, 1.1, { stil: GOLD }); }); P('messing', stern(5, 1.9, 0.8).map(([a, b]) => [a, b - 4.2]), 1.5, 2.2, { ...GOLD, fase: 0.2 });
    },
    B(K, { P, kugel, stern }) { K.draht('gummi', [[-11, 2, -1], [-6, -3.6, -1.6], [0, -4.6, -1.8], [5, -2.6, -1.6], [6.4, 1, -1.4]], 1, { seg: 7 }); P('lack', [[4.4, 0.6], [8.4, 0.6], [8.8, 4], [11.6, 5.4], [11.2, 6.6], [7.6, 5.4], [4.2, 5]], 0.4, 2.4, { ...ROT, fase: 0.35 }); K.draht('blank', [[11.2, 6, -1.4], [13.4, 6.2, -1.4], [14.4, 4.6, -1.4]], 0.6, { seg: 6 }); kugel('messing', -11, 2, 1, 1.6, { stil: GOLD }); },
  },
  ausverkauft: {
    A(K, { P, kugel, scheibe, teil }) { // Herz voller Glitzer, umgeben von Perlen
      teil('herz', [0, 0, 0], () => { P('messing', herz(9), 0, 1.6, { farbe: 0xf0a090, fase: 0.4 }); P('blank', herz(7.4), 1.5, 3.2, { farbe: 0xff3a86, fase: 0.9 }); for (let i = 0; i < 30; i++) { const w = i * 2.4, r = Math.sqrt(i / 30) * 4.6; kugel('blank', cos(w) * r, sin(w) * r * 0.85 + 0.8, 3.2, 0.42, { seg: 5, n: 3, stil: { farbe: [0xff9ad0, 0xffffff, 0xc58aff][i % 3], glatt: 5 } }); } });
      for (let i = 0; i < 22; i++) { const w = i / 22 * U; kugel('lack', cos(w) * 10.6, sin(w) * 10.2 - 0.4, 0.9, 1.25, { stil: { farbe: [0xff6fae, 0xffd257, 0x7fd8ff, 0xb48cff, 0xffffff][i % 5] } }); }
    },
    B(K, { kugel, P }) { K.draht('lack', [[-12, 3, -0.7], [0, -2.4, -1], [12, 3, -0.7]], 0.3, { farbe: 0xffffff, seg: 4 }); for (let i = 0; i < 11; i++) { const x = -11 + i * 2.2, y = 2.5 - 4.9 * (1 - (x / 12) ** 2); if (i === 5) P('messing', herz(2.6).map(([a, b]) => [a + x, b + y - 0.6]), 0.2, 1.8, { farbe: 0xff3a86, fase: 0.3 }); else kugel('lack', x, y, 1, 1.12, { stil: { farbe: [0xffd257, 0x7fd8ff, 0xff6fae, 0xb48cff, 0xffffff][i % 5] } }); } },
  },
  schwur: {
    A(K, { P, kugel, zapfen, teil, scheibe }) { // Schild mit Kreuz und Flügeln
      const schild = (r) => [[-r, r * 0.95], [0, r * 1.12], [r, r * 0.95], [r * 0.96, -r * 0.15], [r * 0.6, -r * 0.85], [0, -r * 1.35], [-r * 0.6, -r * 0.85], [-r * 0.96, -r * 0.15]];
      for (const s of [1, -1]) teil(s > 0 ? 'fluegelR' : 'fluegelL', [s * 5.4, 1, 0.6], () => { for (let i = 0; i < 6; i++) kugel('messing', s * (9.6 + i * 0.5), 6.4 - i * 2.5, 0.9 - i * 0.06, 5.4 - i * 0.52, { sy: 0.24, sz: 0.16, rz: s * (0.62 - i * 0.2), stil: { farbe: i % 2 ? 0xf2e6c8 : 0xe0b050 } }); });
      P('messing', schild(7.6), 0, 2, { ...GOLD, fase: 0.6 }); P('blank', schild(6.3), 1.8, 2.7, { farbe: 0x1740a8, fase: 0.3 }); P('messing', [[-0.9, 6], [0.9, 6], [0.9, 2.8], [4.6, 2.8], [4.6, 1], [0.9, 1], [0.9, -6.6], [-0.9, -6.6], [-0.9, 1], [-4.6, 1], [-4.6, 2.8], [-0.9, 2.8]], 2.4, 3.6, { ...GOLD, fase: 0.3 }); kugel('glut', 0, 1.9, 3.7, 1.35, { stil: { farbe: 0xfff0b0 } });
    },
    B(K, { P, kugel }) { P('blank', [[-12, 0], [-9.6, -1.1], [5.4, -1.1], [5.4, 1.1], [-9.6, 1.1]], 0.3, 1.1, { farbe: 0xe8eef8, fase: 0.3 }); K.kasten('messing', 6, 0, -0.9, 1.2, 6.4, 1.6, { ...GOLD, fase: 0.3 }); K.bolzen('holz', 8.6, 0, -0.9, 0.75, 4, 'x'); kugel('glut', 11.2, 0, 0.9, 1.1, { stil: { farbe: 0xffe6a0 } }); },
  },
  aldente: {
    A(K, { P, ring, kugel, zapfen, teil }) { // Planet aus Hackfleisch mit Nudelring und Basilikum
      kugel('lack', 0, 0, 3.4, 6.4, { n: 12, seg: 22, form: (q) => { const f = 1 + 0.07 * sin(q.x * 2.1 + q.v) * cos(q.y * 1.9) + 0.05 * sin(q.v * 3.1 + q.y * 2.3); q.x *= f; q.y *= f; q.v *= f; }, stil: { farbe: 0x6a2c12, glatt: 60 } });
      kugel('lack', 0, 2.4, 3.8, 5.7, { sy: 0.72, form: (q) => { if (q.y < 0) q.y *= 0.5 + 0.5 * sin(Math.atan2(q.v, q.x) * 5); }, stil: { farbe: 0x9c1408 } });
      teil('nudelring', [0, 0, 3.4], () => { for (const [R, r, y] of [[9, 0.62, 0], [10.2, 0.6, 0.35], [11.3, 0.56, -0.2]]) K.draht('lack', Array.from({ length: 22 }, (_, i) => { const w = i / 22 * U, q = R + 0.25 * sin(w * 5 + R); return [cos(w) * q, sin(w) * q * 0.3 + y + 0.2 * sin(w * 3 + R), -(3.4 + sin(w) * q * 0.62)]; }), r, { ring: true, k: 60, farbe: 0xe2b458, seg: 6 }); });
      for (const s of [1, -1]) kugel('lack', s * 1.9, 7.2, 4, 2.4, { sx: 1.1, sy: 0.24, sz: 0.62, rz: s * 0.5, stil: { farbe: 0x1f7a26 } });
    },
    B(K, { P, kugel }) { K.lage({ rz: PI / 2 }, () => { P('blank', [[-0.7, -11], [0.7, -11], [0.55, 2], [2.4, 4], [2.4, 11], [1.8, 11], [1.7, 5.2], [1, 5.2], [0.9, 11], [0.3, 11], [0.3, 5.2], [-0.3, 5.2], [-0.3, 11], [-0.9, 11], [-1, 5.2], [-1.7, 5.2], [-1.8, 11], [-2.4, 11], [-2.4, 4], [-0.55, 2]], 0.6, 1.5, { fase: 0.2 }); }); for (let i = 0; i < 4; i++) K.draht('lack', Array.from({ length: 12 }, (_, j) => { const w = j / 12 * U; return [-7.6 + i * 0.9, cos(w) * 3.2, -(1 + sin(w) * 1.7)]; }), 0.55, { ring: true, k: 22, farbe: 0xe2b458, seg: 5 }); },
  },
};

/** Wie sich bewegliche Teile bewegen: v = Wert der Spur. o = Gruppe, r = ihre Ruhelage (position). */
const dreh = (o, r, v) => { o.rotation.z = v * U; };
export const BEWEGE = {
  kiefer: (o, r, v) => { o.rotation.x = v * 0.75; o.position.y = r.y - v * 0.0012; }, zettel0: (o, r, v) => { o.rotation.set(-0.5 * Math.abs(v), 0, v * 0.5); }, zettel1: (o, r, v) => { o.rotation.set(-0.6 * Math.abs(v), 0, -v * 0.35); }, zettel2: (o, r, v) => { o.rotation.set(-0.4 * Math.abs(v), 0, v * 0.45); },
  rad1: dreh, rad2: (o, r, v) => { o.rotation.z = -v * 1.4 * U; }, taenzerin: (o, r, v) => { const k = Math.min(1, Math.max(0, v)); o.scale.set(0.7 + 2 * k, 0.7 + 2 * k, 0.08 + 2.6 * k); o.position.z = r.z + 0.009 * k; o.position.y = r.y + 0.002 * k; o.rotation.y = v * U * 3 * k; }, deckel: (o, r, v) => { o.rotation.y = -v * 2.3; }, kurbel: (o, r, v) => { o.rotation.x = v * U; },
  stern: (o, r, v) => { o.rotation.y = v * U; }, ring1: (o, r, v) => { o.rotation.set(v * U, v * U * 0.5, 0); }, ring2: (o, r, v) => { o.rotation.set(0, -v * U, v * U * 0.5); }, nadel: dreh, ring: dreh, rotor: dreh,
  schaleO: (o, r, v) => { o.rotation.x = -v * 1.5; o.position.y = r.y + v * 0.004; o.position.z = r.z - v * 0.002; }, schaleU: (o, r, v) => { o.rotation.z = Math.sin(v * 40) * 0.05 * Math.min(1, v * 4) * (1 - v); },
  auge: (o, r, v) => { o.rotation.set(Math.sin(v * 9) * 0.25, Math.sin(v * U) * 0.6, 0); }, ball: (o, r, v) => { o.rotation.set(v * U, v * U * 0.7, 0); }, zeiger: (o, r, v) => { o.rotation.z = -v * 2.1 + 1.05; }, herz: (o, r, v) => { o.scale.setScalar(1 + 0.22 * v); },
  fluegelR: (o, r, v) => { o.rotation.y = -v * 0.7; o.rotation.z = v * 0.25; }, fluegelL: (o, r, v) => { o.rotation.y = v * 0.7; o.rotation.z = -v * 0.25; }, nudelring: (o, r, v) => { o.rotation.y = v * U; },
};
const rechts = (o) => { for (let p = o; p; p = p.parent) if (p.userData.rechts) return true; return false; }; // die Stücke auf der abgewandten Seite stehen still
/** Ruhelage merken und alle Teile einmal hineinstellen. Rückgabe: { Name: [[Gruppe, Ruheort], …] } */
export function zierTeile(modell) { const T = {}; modell.traverse(o => { if (o.name.startsWith('z-') && !rechts(o)) (T[o.name.slice(2)] ||= []).push([o, o.position.clone()]); }); return T; }
export function stelle(T, name, v) { for (const [o, r] of T[name] || []) BEWEGE[name]?.(o, r, v); }

/** Etwas Eigenes aus denselben Werkstoffen bauen (Requisiten der Szenen): fn(K, helfer), Maße in mm. */
export function requisit(satz, fn) { const K = werkbank({ toon }); fn(K, helfer(K)); const g = K.fertig('requisit', {}); g.traverse(o => { if (o.isMesh) { o.material = eigenesMaterial(satzMaterial(o.material, satz, [0, 1], true)); o.castShadow = o.receiveShadow = o.frustumCulled = false; } }); return g; }
const stuecke = new Map();
/** Ein Schmuckstück (geteilte Geometrie), Maße in Metern, blickt nach +z. */
export function stueck(satz, welches = 'A') {
  const k = satz + welches; let g = stuecke.get(k); if (!g) { if (!BAU[satz]?.[welches]) return null; const K = werkbank({ toon }); BAU[satz][welches](K, helfer(K)); g = K.fertig('zier', {}); g.traverse(o => { if (o.isMesh) o.material = satzMaterial(o.material, satz, [0, 1], true); }); const T = zierTeile(g); for (const n in T) stelle(T, n, 0); stuecke.set(k, g); }
  return g.clone(true);
}
/** Schmuckstücke an eine Waffe setzen (beide Seiten). */
export function zierrat(m, waffe, satz) {
  const plan = ANKER[waffe]; if (!plan || !BAU[satz]) return; m.updateMatrixWorld(true); const strahl = new THREE.Raycaster(), inv = m.matrixWorld.clone().invert(), p = new THREE.Vector3();
  const netze = []; m.traverse(o => { if (o.isMesh && !o.material.transparent || o.isMesh && o.material.name.startsWith('haut')) netze.push(o); });
  for (const [n, [v, y, r, gruppe]] of Object.entries(plan)) for (const s of [-1, 1]) {
    strahl.set(p.set(s * 0.4, y / 1000, -v / 1000).applyMatrix4(m.matrixWorld), new THREE.Vector3(-s, 0, 0).transformDirection(m.matrixWorld)); const t = strahl.intersectObjects(netze, false)[0]; if (!t) continue; const x = t.point.clone().applyMatrix4(inv).x;
    const g = stueck(satz, n === 'A' ? 'A' : 'B'); if (!g) continue; g.name = 'zier' + n; g.userData.rechts = s > 0; g.position.set(x - s * 0.0006, y / 1000, -v / 1000); g.rotation.y = s * PI / 2; g.scale.setScalar(r / 10 * (n === 'A' ? 1.4 : 1.2));
    const ziel = gruppe && m.getObjectByName(gruppe) || m; if (ziel !== m) g.position.sub(ziel.position); ziel.add(g); if (n === 'A' && s < 0) m.userData.anker = [x, y / 1000, -v / 1000, r / 1000];
  }
}
