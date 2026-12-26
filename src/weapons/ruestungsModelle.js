// 3D-Modelle der Rüstung (Werte: src/game/ruestung.js): Westen und Helme in drei Stufen, wie sie am Boden stehen. Gebaut mit dem Baukasten der Waffen, in Millimetern.
// Stufe 1 = Stoff, Stufe 2 = Platten und Taschen, Stufe 3 = Titan. Eigene Entwürfe ohne Marken. Ansehen: node tools/aufsatzbilder.mjs <Ordner> alle ruestung
import { werkbank, eck, spiegel } from './baukasten.js';

const OLIV = 0x4b4f36, SAND = 0x75664a, GRAU = 0x34383c, TITAN = 0x8b9198;
const oval = (b, t, n = 36) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.8 * b, Math.sign(s) * Math.abs(s) ** 0.8 * t]; });
/** Brust- oder Rückenteil: gewölbt wie der Körper. s = 1 vorn, -1 hinten */
const teil = (K, stoff, halb, s, v, d, o = {}) => K.strang(stoff, spiegel(halb), s > 0 ? v : -v - d, s > 0 ? v + d : -v, { fase: 5, ...o, form: (p) => { p.v -= s * (p.x * p.x) / 620; } });

function weste(K, stufe) {
  const stoff = { farbe: [0, OLIV, SAND, GRAU][stufe] }, dick = [0, 26, 34, 38][stufe];
  const brust = [[118, 22, 14], [142, 60, 18], [142, 250, 30], [112, 330, 24], [104, 418, 14], [66, 424, 10], [48, 372, 26], [14, 352, 18]];
  for (const s of [1, -1]) teil(K, 'griff', s > 0 ? brust : brust.map(([x, y, r]) => [x, y > 340 && x < 50 ? y + 42 : y, r]), s, 86, dick, stoff);
  K.deckel('griff', oval(158, 104), 62, 214, { loecher: [oval(140, 86)], fase: 4, ...stoff }); // Bauchgurt
  K.beid(s => K.lage({ x: s * 84 }, () => { K.band('griff', [[112, 396], [104, 440], [60, 474], [0, 484], [-60, 474], [-104, 440], [-112, 396]], 46, 15, { fase: 3, ...stoff }); K.band('gummi', [[70, 480], [30, 490], [-30, 490], [-70, 480]], 50, 9, { fase: 2 }); }));
  for (const y of [96, 140, 184]) K.deckel('poly', oval(161, 107), y - 8, y + 8, { loecher: [oval(150, 96)], fase: 1.5, farbe: 0x26282a }); // Gurtband
  // Flache Plattentasche auf der gewölbten Brust, darauf sitzen Klett und Schlaufen
  const flach = (stoff, halb, v, d, o) => K.strang(stoff, spiegel(halb), v, v + d, o), vorn = 86 + dick + 5;
  if (stufe < 3) flach('griff', [[104, 78, 12], [108, 236, 16], [100, 316, 22], [70, 334, 16]], vorn - 24, 24, { fase: 5, ...stoff });
  if (stufe === 1) { flach('poly', [[82, 250, 6], [82, 296, 6]], vorn - 2, 6, { fase: 1.5, farbe: 0x2c2f22 }); for (const y of [108, 148, 188]) flach('gummi', [[92, y, 3], [92, y + 18, 3]], vorn - 2, 5, { fase: 1.2 }); return; }
  if (stufe === 2) {
    K.beid(s => K.kasten('griff', s * 138, 138, 0, 46, 120, 92, { fase: 7, r: 12, ...stoff }));
    for (const x of [-78, 0, 78]) { const v = vorn - 4; K.kasten('griff', x, 122, v + 14, 68, 132, 34, { fase: 6, r: 8, ...stoff }); K.kasten('griff', x, 178, v + 18, 72, 40, 36, { fase: 5, r: 8, ...stoff, hell: 0.85 }); K.kasten('gummi', x, 150, v + 35, 18, 34, 5, { fase: 1.5 }); }
    for (let i = 0; i < 3; i++) flach('poly', [[92, 226 + i * 26, 3], [92, 240 + i * 26, 3]], vorn - 2, 5, { fase: 1, farbe: 0x4a4130 }); return;
  }
  // Titan: gestufte Platten auf Brust und Bauch, Schulterstücke
  const M = { farbe: TITAN, abrieb: 0.6 }, v = 86 + dick;
  teil(K, 'edel', [[70, 232, 8], [122, 246, 14], [116, 316, 26], [94, 376, 12], [58, 376, 14], [40, 344, 16], [12, 336, 10]], 1, v, 12, { fase: 4, ...M }); teil(K, 'edel', [[60, 256, 8], [84, 270, 8], [80, 316, 12], [12, 316, 6]], 1, v + 11, 9, { fase: 2.5, ...M, hell: 1.12 });
  for (let i = 0; i < 3; i++) teil(K, 'edel', [[76 - i * 5, 176 - i * 54, 8], [118 - i * 6, 186 - i * 54, 10], [118 - i * 5, 222 - i * 54, 10], [74 - i * 5, 224 - i * 54, 8]], 1, v - i * 2, 11, { fase: 3.5, ...M });
  teil(K, 'edel', [[118, 90, 16], [122, 250, 24], [94, 376, 14]], -1, v, 12, { fase: 4, ...M }); K.beid(s => { K.lage({ x: s * 86, y: 462 }, () => { K.deckel('edel', [[-32, -56, 16], [32, -56, 16], [36, 0, 10], [32, 56, 16], [-32, 56, 16], [-36, 0, 10]], 20, 34, { fase: 4, ...M }); K.schraube(0, 36, 30, 6, 'y', 'inbus'); K.schraube(0, 36, -30, 6, 'y', 'inbus'); }); K.kasten('edel', s * 152, 138, 0, 14, 112, 100, { fase: 5, r: 16, ...M }); });
  K.kasten('glut', 0, 327, v + 13.6, 44, 4, 4, { fase: 0.5, farbe: 0x3fc6e8, hell: 0.25 });
}

function helm(K, stufe) {
  const M = stufe === 3 ? { farbe: TITAN, abrieb: 0.6 } : { farbe: [0, OLIV, SAND][stufe] }, S = stufe === 3 ? 'edel' : 'poly';
  const kopf = [[8, 122], [14, 126], [50, 127], [90, 116], [120, 94], [142, 60], [152, 26], [154, 0]], innen = [[150, 0], [138, 58], [116, 90], [88, 110], [50, 120], [8, 118]];
  // Schale: oval, vorn und über den Ohren ausgeschnitten
  const form = (p) => { const u = Math.max(0, 1 - p.y / 74), vorn = Math.max(0, Math.min(1, (p.v - 20) / 60)), ohr = Math.max(0, 1 - Math.abs(p.v + 6) / 52); p.y += u * (vorn * 62 + ohr * 26 * (1 - vorn)) ; p.x *= 0.86; p.v *= 1.06; };
  K.dreh(S, [...kopf], { achse: 'y', seg: 56, offen: true, form, ...M }); K.dreh('gummi', innen, { achse: 'y', seg: 56, offen: true, form, hell: 0.8 }); K.dreh('gummi', [[7, 117], [4, 120], [4, 125], [9, 128], [15, 127]], { achse: 'y', seg: 56, offen: true, form, um: undefined });
  K.beid(s => { K.draht('gummi', [[s * 98, 40, 20], [s * 88, -10, 30], [s * 48, -52, 52], [0, -62, 58]], 5, { k: 18 }); K.draht('gummi', [[s * 98, 30, -48], [s * 90, -6, 0], [s * 60, -42, 42]], 4.4, { k: 14 }); }); K.kasten('gummi', 0, -61, 58, 46, 12, 26, { fase: 4 });
  if (stufe === 1) { K.dreh('gummi', [[38, 128], [38, 131], [50, 132], [62, 130], [62, 127]], { achse: 'y', seg: 56, offen: true, form, hell: 0.7 }); return; }
  K.beid(s => { K.platte('poly', [[-62, 52, 6], [52, 62, 8], [40, 84, 8], [-58, 76, 8]], 12, { x: s * 110, fase: 3, farbe: 0x2b2d2f }); for (const v of [-44, 0, 34]) K.schraube(s * 116, 68, v, 4.5, s > 0 ? 'x' : '-x', 'inbus', { h: 1.4 }); }); // Seitenschienen
  if (stufe === 2) K.lage({ y: 98, v: 122, rx: 0.32 }, () => { K.kasten('poly', 0, 0, 0, 44, 46, 14, { fase: 3, r: 5, farbe: 0x2b2d2f }); K.kasten('stahl', 0, -2, 8, 26, 26, 8, { fase: 2 }); K.schraube(-14, 16, 7, 3, 'y', 'inbus'); });
  if (stufe === 2) { for (const [x, v] of [[0, -20], [-46, -30], [46, -30]]) K.lage({ x, v, y: x ? 137 : 153, rz: -x * 0.009 }, () => K.deckel('griff', eck(-19, 19, -40, 34, 8), -2, 4, { fase: 1.5, farbe: 0x5a4f3a })); return; }
  // Titan: Kamm, Kinnbügel und getöntes Visier
  K.platte('edel', [[108, 112, 10], [70, 150, 20], [0, 166, 40], [-80, 146, 30], [-122, 96, 16], [-114, 84, 8], [-70, 128, 24], [0, 148, 40], [62, 134, 20], [96, 100, 8]], 26, { fase: 5, ...M, hell: 1.12 });
  K.beid(s => K.platte('edel', [[-30, 46, 10], [40, 50, 10], [104, 20, 14], [128, -22, 12], [112, -48, 12], [60, -34, 16], [10, 2, 16]], 12, { x: s * 92, fase: 4, ...M, form: p => { if (p.v > 60) p.x -= s * (p.v - 60) * 0.62; } })); K.kasten('edel', 0, -34, 124, 96, 40, 12, { fase: 4, r: 10, ...M });
  K.strang('glut', spiegel([[74, 6, 12], [84, 40, 14], [80, 66, 10]]), 118, 121, { fase: 1, farbe: 0x1b3d4a, hell: 0.12, form: p => { p.v -= p.x * p.x / 150; } });
}

const fertig = new Map();
/** Neues Modell eines Rüstungsteils (geteilte Geometrien). Steht auf dem Boden, Mitte im Ursprung. */
export function ruestungsModell(id, ctx) {
  let m = fertig.get(id); if (!m) { const K = werkbank(ctx), stufe = +id.at(-1); (id.startsWith('helm') ? helm : weste)(K, stufe); m = K.fertig(id, {}); if (id.startsWith('helm')) for (const c of m.children) c.position.y = 0.068; fertig.set(id, m); }
  const g = m.clone(true); g.userData = { ruestung: id }; return g;
}
