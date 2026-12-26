// Zehn Waffenmodelle in echten Maßen (Millimeter beim Bauen, siehe baukasten.js). Eigene Entwürfe ohne reale Vorbilder oder Marken.
// Schnittstelle: WEAPONS_CONTRACT.md. Ursprung = oberes Griffende, Lauf nach -Z.
import { werkbank, eck, spiegel, linie } from './baukasten.js';

const m = (x, y, v) => [x / 1000, y / 1000, -v / 1000];
const TRITIUM = 0x35d070, FDE = 0x6b5a43, OLIV = 0x44462f, GRAU = 0x4a4d50;

// ---------- Gemeinsame Baugruppen ----------
/** Pistolengriff aus Kunststoff mit Griffflächen. Oberkante y0, Mitte v0, Länge l, Neigung nach hinten w (Grad). */
function pistolengriff(K, { v0 = 0, y0 = 2, l = 98, w = 24, b = 27, t = 44, farbe, mulden = true, kappe = true, wurzel = true }) {
  const s = Math.tan(w * Math.PI / 180), an = (k) => ({ v: v0 - l * k * s, y: y0 - l * k, w: -w });
  const T = (k) => t * (1.06 - 0.16 * Math.sin(Math.min(1, k * 1.5) * Math.PI) + 0.06 * k), Bb = (k) => b * (0.92 + 0.12 * Math.sin(k * Math.PI));
  const sch = (ks, dz) => ks.map(k => ({ ...an(k), b: Bb(k) + dz, t: T(k) + dz, e: 2.9 }));
  K.huelle('poly', sch([0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.93, 1], 0), { fase: 1.4, farbe });
  K.huelle('griff', sch([0.17, 0.3, 0.42, 0.55, 0.68, 0.8, 0.88], 1.1), { fase: 0.6, farbe });
  if (mulden) for (const k of [0.3, 0.56]) { const p = an(k), h = T(k) / 2; K.huelle('poly', [-5, -2, 2, 5].map((d, i) => ({ v: p.v + Math.cos(w * Math.PI / 180) * h - 2 - d * s, y: p.y - Math.sin(w * Math.PI / 180) * h - d, w: -w, b: (i % 3 ? 17 : 13), t: i % 3 ? 7.5 : 4, e: 2.2 })), { n: 14, fase: 0.4, farbe }); }
  if (wurzel) K.platte('poly', [[v0 - t * 0.5 - 13, y0 - 1.5, 1], [v0 - t * 0.5 - 14, y0 - 6, 2], [v0 - t * 0.5 - 5 - 10 * s, y0 - 20, 12], [v0 + t * 0.4, y0 - 19, 4], [v0 + t * 0.52, y0 - 6, 3], [v0 + t * 0.52, y0 - 1.5, 1]], b * 0.86, { fase: 3, farbe });
  if (kappe) { const p = an(1); K.huelle('gummi', [0, 3.4].map(d => ({ v: p.v - d * s, y: p.y - d, w: -w, b: b * 0.94, t: T(1) + 0.6, e: 3.2 })), { fase: 1 }); }
}
/** Abzug: geschwungenes Züngel mit Drehpunkt (v,y). */
function abzug(K, v, y, l = 24, { b = 7, farbe, stoff = 'stahl', sicherung = false } = {}) {
  K.band(stoff, [[v - 1, y + 4, 7], [v, y - l * 0.25, 6], [v - 2.2, y - l * 0.6, 4.4], [v + 0.6, y - l * 0.88, 3.4], [v + 4, y - l, 2.4]], b, 5, { fase: 1, farbe, k: 4 });
  if (sicherung) K.band('poly', [[v + 2, y - l * 0.2, 3], [v + 0.9, y - l * 0.6, 3], [v + 3, y - l * 0.88, 2]], 2.4, 3, { fase: 0.4 });
}
/** Abzugsbügel als Blechstreifen. */
const buegel = (K, p, b = 12, d = 3, o = {}) => K.band(o.stoff || 'alu', p, b, d, { fase: 0.8, k: 4, ...o });
/** Kreuzstifte/Schraubenköpfe auf beiden Seiten. */
const stifte = (K, l, b, o = {}) => { for (const [v, y, r = 2.6, art = 'stift'] of l) K.beid(s => K.schraube(s * b / 2, y, v, r, s > 0 ? 'x' : '-x', art, o)); };
/** Offenes Rotpunktvisier. y = Schienenoberkante, h = Höhe der Visierlinie darüber, v = Mitte der Klemme. */
function rotpunkt(K, { v, y, h = 36, b = 31, hoch = 27, l = 42, farbe, punkt = 0xff1c0a, art = 0, haube = 20 }) {
  const a = y + h, u = a - hoch / 2, fuss = y + 9, o = { farbe }, vh = v + l / 2 - haube;
  K.strang('alu', spiegel([[13, y - 5.4, 0.6], [13.4, y + 2, 0.6], [11, fuss, 1]]), v - l / 2 + 3, v + l / 2 - 3, { fase: 0.6, ...o });            // Klemmfuß
  K.beid(s => { K.schraube(s * 13.2, y - 1.2, v + 9, 3.6, s > 0 ? 'x' : '-x', s > 0 ? 'schlitz' : 'stift', { h: 2.4 }); K.schraube(s * 13.2, y - 1.2, v - 9, 3.6, s > 0 ? 'x' : '-x', s > 0 ? 'schlitz' : 'stift', { h: 2.4 }); });
  K.strang('alu', spiegel([[9.5, fuss - 1, 0], [9.5, u - 6, 1], [b / 2 - 1, u - 5, 1.5], [b / 2 + 1.2, u - 1, 1], [b / 2 + 1.2, u + 2.5, 1]]), v - l / 2, v + l / 2, { fase: 0.8, ...o }); // Grundkörper
  // Haube: Rahmen um das Fenster, oben abgeschrägt
  K.strang('alu', spiegel([[b / 2 + 2, u + 1, 0.8], [b / 2 + 2, a + hoch / 2 - 5, 1.5], [b / 2 - 5, a + hoch / 2 + 3, 2]]), vh, vh + haube, { fase: 0.7, ...o, loecher: [spiegel([[b / 2 - 1.2, u + 3.2, 1.5], [b / 2 - 1.2, a + hoch / 2 - 6, 1.5], [b / 2 - 6.6, a + hoch / 2, 1.5]])] });
  K.beid(s => K.platte('alu', [[vh - 13, u + 2, 0.5], [vh + 2, u + 2, 0], [vh + 2, a + 3, 0], [vh - 1, a + 2, 1]], 2.6, { x: s * (b / 2 + 0.7), fase: 0.5, ...o }));   // Schutzwangen
  K.glas(0, (u + a + hoch / 2 + 3) / 2, vh + haube - 3, b - 2.6, hoch - 3.4, { farbe: 0xc8a070, dicht: 0.1 }); K.glas(0, (u + a + hoch / 2 + 3) / 2, vh + 4, b - 2.6, hoch - 3.4, { farbe: 0x9fc0cc, dicht: 0.05 });
  K.leuchtpunkt((u + a + hoch / 2 + 3) / 2, vh + haube - 4, b - 3, hoch - 4, punkt, art);
  K.huelle('alu', [[v - l / 2 + 3, 6], [v - l / 2 + 5, 8], [v - l / 2 + 10, 8], [v - l / 2 + 14, 5]].map(([q, k]) => ({ v: q, y: u + 1.6, b: 9, t: k, w: 90, e: 3 })), { n: 16, fase: 0.6, ...o }); // Sender (unter der Sichtlinie)
  K.schraube(b / 2 + 1, u - 1.4, v - 4, 5.6, 'x', 'schlitz', { h: 3, stoff: 'alu' }); K.schrift('+', 1, b / 2 + 1.3, u - 3, v + 4, 3);
  for (const q of [-13, -5]) K.schraube(-b / 2 - 1.1, u - 1.2, v + q, 2.9, '-x', 'stift', { h: 1.3, stoff: 'gummi' });
  K.schraube(0, a + hoch / 2 + 3, vh + haube / 2, 2.6, 'y', 'schlitz', { h: 0.4 });
  return a;
}
/** Zugeklappte Klappkimme/-korn auf der Schiene. */
function klappvisier(K, v, y, { vorn = false } = {}) {
  K.strang('poly', spiegel([[12.6, y - 5, 0.8], [13, y + 1, 1], [11, y + 4.4, 1]]), v - 14, v + 14, { fase: 0.8 });
  K.platte('stahl', [[v - 11, y + 4, 0.5], [v + 12, y + 4, 0.5], [v + 12, y + 7.4, 1.5], [v - 8, y + 8.2, 2]], 14, { fase: 0.8 });
  K.bolzen('stahl', 0, y + 5.4, v + (vorn ? -9 : 9), 2.6, 21); K.schraube(13, y - 1.5, v, 3, 'x', 'inbus');
  for (let i = 0; i < 4; i++) K.kasten('stahl', 0, y + 8.1, v - 4 + i * 3, 12, 0.8, 1.2, { fase: 0.2 });
}
/** Schulterstütze-Rohr mit Rastkerben. */
function stuetzrohr(K, v0, v1, y, r = 14.6) {
  K.dreh('alu', [[v0, 0], [v0, r - 1], [v0 + 1, r], [v1 - 1, r], [v1, r - 1], [v1, 0]], { y });
  K.strang('alu', spiegel([[4.5, y - r - 4, 0.6], [4.5, y - r + 3, 0]]), v0 + 2, v1 - 8, { fase: 0.5 });
  K.dreh('stahl', [[v1 - 9, r], [v1 - 9, r + 4], [v1 - 8.2, r + 4.6], [v1 - 2, r + 4.6], [v1 - 1.2, r + 4], [v1 - 1.2, r]], { y, seg: 32, rf: (a, w, q) => q > r + 1 && (w % (Math.PI / 3)) < 0.32 ? q - 2 : q });
}
/** Stangenmagazin mit Rippen in der Gruppe 'magazin'. mitte(k) → [v,y,Winkel] entlang der Krümmung. */
function magazin(K, { v0, v1, y0, y1, b, kruemm = 0, stoff = 'poly', farbe, rippen = 5, fenster = false, patrone = 0xb98a3c, schacht = -30, neig = 0 }) {
  const n = 9, vm = (v0 + v1) / 2, h = (v1 - v0) / 2;
  const an = (k) => { const w = (neig + kruemm * k) * Math.PI / 180, d = (y0 - y1) * k; const vx = kruemm ? (Math.cos(neig * Math.PI / 180) - Math.cos(w)) / (kruemm * Math.PI / 180) * (y0 - y1) : Math.tan(w) * d; return [vm + vx, y0 - d, w]; };
  const rand = (e, k0 = 0, k1 = 1) => { const a = [], c = []; for (let i = 0; i <= n; i++) { const [v, y, w] = an(k0 + (k1 - k0) * i / n); a.push([v + Math.cos(w) * (h + e), y + Math.sin(w) * (h + e)]); c.push([v - Math.cos(w) * (h + e), y - Math.sin(w) * (h + e)]); } return [...a, ...c.reverse()]; };
  K.gruppe('magazin', [0, schacht, vm], () => {
    const o = { farbe };
    K.platte(stoff, rand(0), b, { fase: 1.6, ...o });
    const kS = Math.min(0.42, (y0 - schacht + 9) / (y0 - y1));
    // Versteifungsrippen: schräg umlaufende Leisten und Rückenband
    for (let i = 0; i < rippen; i++) { const k0 = kS + 0.06 + (0.86 - kS) * i / rippen, k1 = k0 + (0.86 - kS) / rippen * 0.52; K.platte(stoff, rand(0.9, k0, k1), b + 1.7, { fase: 0.8, ...o }); }
    K.platte(stoff, rand(-h * 0.62, kS, 0.93), b + 2.4, { fase: 0.8, ...o });
    if (fenster) K.beid(s => { for (let i = 0; i < 7; i++) { const [v, y, w] = an(kS + 0.09 + i * 0.075); K.lage({ x: s * (b / 2 + 1.3), y, v: v, rx: w }, () => K.bolzen('messing', 0, 0, 0, 2.2, 1.2, 'x', { farbe: patrone })); } });
    const [ve, ye, we] = an(1); K.lage({ y: ye, v: ve, rx: we }, () => { K.platte(stoff, [[-h - 3, -4, 2], [h + 4, -4, 3], [h + 4, 4, 1.5], [-h - 3, 4, 1.5]], b + 5, { fase: 1.4, ...o }); K.kasten('stahl', 0, -4, -2, 7, 1.2, 12, { fase: 0.3 }); });
    // Lippen und oberste Patrone (sichtbar, wenn das Magazin draußen ist)
    const [va, ya, wa] = an(0); K.lage({ y: ya, v: va, rx: wa }, () => { K.beid(s => K.kasten('stahl', s * (b / 2 - 2.6), 2.4, -4, 3, 6, h * 1.5, { fase: 0.6 })); K.dreh('messing', [[-h + 5, 0], [-h + 5, 4.4], [-h + 6, 4.8], [h * 0.3, 4.6], [h * 0.42, 3], [h * 0.55, 2.9], [h * 0.8, 1.6], [h * 0.92, 0]], { y: 4, seg: 14, farbe: patrone }); });
  });
}
/** Schubstange/Verschlussknebel-Griff links am Gehäuse usw.: kleine geriffelte Taste. */
function taste(K, s, x, y, v, h, l, { stoff = 'stahl', rillen = 3, d = 2.4 } = {}) {
  K.kasten(stoff, s * (x + d / 2 - 0.4), y, v, d, h, l, { fase: 0.6, r: 1 }); for (let i = 0; i < rillen; i++) K.kasten(stoff, s * (x + d - 0.1), y - h / 2 + h * (i + 1) / (rillen + 1), v, 0.8, 0.8, l * 0.76, { fase: 0.2 });
}
/** Sicherungs-/Feuerwahlhebel links mit Markierungen. */
function wahlhebel(K, v, y, x, { l = 19, w = -20, marken = true, seite = -1, farbe } = {}) {
  K.schraube(seite * x, y, v, 5.4, seite > 0 ? 'x' : '-x', 'stift', { h: 2 });
  K.lage({ x: seite * (x + 2.6), y, v, rx: w * Math.PI / 180 }, () => K.platte('stahl', [[-l, -2.6, 1.5], [2, -4.6, 2], [4.6, 0, 2], [2, 4.6, 2], [-l, 2.4, 1.5]], 3, { fase: 0.8, farbe }));
  if (marken) { K.bolzen('lack', seite * x, y + 11, v, 1.1, 0.5, 'x'); K.bolzen('lack', seite * x, y + 1, v + 12, 1.1, 0.5, 'x', { farbe: 0xb03020 }); K.bolzen('lack', seite * x, y - 11, v + 1, 1.1, 0.5, 'x', { farbe: 0xb03020 }); }
}
/** Mündungsfeuerdämpfer mit Schlitzen. */
function feuerdaempfer(K, y, v0, v1, r, ri, { schlitze = 5, stoff = 'stahl' } = {}) {
  const l = v1 - v0, a = v0 + l * 0.38, e = v1 - 5;
  K.rohr(stoff, v0, a, r, ri, { y }); K.rohr(stoff, e, v1, r, ri, { y }); K.rohr('loch', a - 1, e + 1, ri + 0.7, ri, { y, fase: 0 });
  for (let i = 0; i < schlitze; i++) K.lage({ y, rz: (i + 0.5) / schlitze * Math.PI * 2 + Math.PI / 2 }, () => K.strang(stoff, [[-r * Math.sin(1.95 / schlitze), ri], [r * Math.sin(1.95 / schlitze), ri], [r * Math.sin(1.95 / schlitze), r * Math.cos(1.95 / schlitze), 0.6], [0, r + 0.2], [-r * Math.sin(1.95 / schlitze), r * Math.cos(1.95 / schlitze), 0.6]], a - 0.5, e + 0.5, { fase: 0 }));
  K.dreh(stoff, [[v0 - 3, r - 3], [v0 - 3, r - 0.8], [v0 - 2.2, r], [v0 - 0.8, r], [v0, r - 0.8]], { y, seg: 24 });
}
/** Mündungsbremse mit seitlichen Kammern. */
function muendungsbremse(K, y, v0, v1, b, h, ri, { kammern = 3, stoff = 'stahl' } = {}) {
  const l = v1 - v0, q = [[b / 2, y - h / 2 + 3, 1], [b / 2 - 3, y - h / 2, 1]].reverse(), quer = spiegel([[b / 2 - 4, y - h / 2, 1], [b / 2, y - h / 2 + 4, 1], [b / 2, y + h / 2 - 4, 1], [b / 2 - 4, y + h / 2, 1]]), kreis = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 8 * Math.PI) * ri, y + Math.sin(i / 8 * Math.PI) * ri]);
  const w = l / (kammern * 1.9 + 1.2); let v = v0;
  K.strang(stoff, quer, v, v + w * 1.6, { loecher: [kreis], fase: 0.7 }); v += w * 1.6;
  for (let i = 0; i < kammern; i++) { K.strang(stoff, spiegel([[b / 2 - 4, y - h / 2, 1], [b / 2 - 2, y - h / 2 + 2, 0], [ri + 1, y - h / 2 + 3, 0]]), v - 0.5, v + w + 0.5, { fase: 0 }); K.strang(stoff, spiegel([[ri + 1, y + h / 2 - 3, 0], [b / 2 - 2, y + h / 2 - 2, 0], [b / 2 - 4, y + h / 2, 1]]), v - 0.5, v + w + 0.5, { fase: 0 });
    v += w; const d = i === kammern - 1 ? w * 1.1 : w * 0.9; K.strang(stoff, quer, v, v + d, { loecher: [kreis], fase: 0.7 }); v += d; }
}
/** Zweibein, nach vorn an den Vorderschaft geklappt. */
export function zweibein(K, v, y, { l = 190, b = 22, spreiz = 5 } = {}) {
  K.strang('alu', spiegel([[b / 2 - 3, y - 13, 2], [b / 2, y - 8, 1], [b / 2, y, 0.8]]), v - 16, v + 16, { fase: 0.9 }); K.bolzen('stahl', 0, y - 9, v + 9, 4.4, b + 9); K.schraube(b / 2, y - 4, v - 7, 3.6, 'x', 'inbus'); K.schraube(-b / 2, y - 4, v - 7, 5, '-x', 'schlitz', { h: 5 });
  K.beid(s => K.lage({ x: s * (b / 2 + 1), y: y - 10, v: v + 9, ry: -s * spreiz * Math.PI / 180, rx: -0.03 }, () => {
    K.kasten('alu', 0, 0, 5, 9, 13, 24, { fase: 1, r: 2 });
    K.dreh('alu', [[14, 0], [14, 5.6], [15, 6.4], [l * 0.55, 6.4], [l * 0.55 + 1, 5.6], [l * 0.55 + 1, 4.4], [l - 14, 4.4], [l - 14, 0]], { seg: 16 });
    for (let i = 0; i < 5; i++) K.rohr('stahl', l * 0.6 + i * 8, l * 0.6 + i * 8 + 4.4, 5.1, 4.2, { seg: 14, fase: 0.4 }); K.dreh('alu', [[l * 0.5, 6], [l * 0.5, 7.8], [l * 0.5 + 1, 8.4], [l * 0.55, 8.4], [l * 0.55 + 1, 7.6], [l * 0.55 + 1, 4]], { seg: 16 });
    K.huelle('gummi', [[l - 16, 9], [l - 12, 13], [l - 4, 14], [l, 11]].map(([q, k]) => ({ v: q, y: -1, b: k, t: k + 2, w: 90, e: 3 })), { n: 16, fase: 1.2 });
    K.draht('blank', [[s * 5, 5, 14], [s * 5.4, 6, 40], [s * 5, 5, 62]], 1, { seg: 6 });
  }));
}
/** Dezente Seltenheitsmarke: schmaler Farbring. */
const ring = (K, v, y, r, farbe, b = 1.8) => K.dreh('lack', [[v, r - 0.5], [v, r], [v + 0.3, r + 0.35], [v + b - 0.3, r + 0.35], [v + b, r], [v + b, r - 0.5]], { y, farbe, seg: 28, abrieb: 0, hell: 0.5 });
const kreis = (x, y, r, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]);

// ---------- P9 Dienstpistole ----------
export function buildStechling({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 22, S = 'stahl';
  // Griffstück
  pistolengriff(K, { v0: 2, y0: -5, l: 94, w: 17, b: 29.5, t: 50, kappe: false, wurzel: false });
  K.platte('poly', [[-44, 6.5, 3], [-38, 1, 3], [-28, -4, 6], [-20, -14, 8], [18, -14, 3], [27, -8, 4], [88, -6, 3], [96, -4.5, 1], [128, -4.5, 2], [132, 0, 1.5], [132, 9.2, 0.8], [-41, 9.2, 1]], 25.6, { fase: 1.2 });
  K.beid(s => { K.platte('poly', [[30, -2, 2], [92, -1, 2], [92, 6, 1], [30, 6, 1]], 1.4, { x: s * 13, fase: 0.6 }); K.strang('poly', eck(s * 9.4 - 3.2, s * 9.4 + 3.2, -7.5, -4, 0.8), 97, 127, { fase: 0.5 }); });
  for (const v of [103, 112, 121]) K.kasten('loch', 0, -4.6, v, 22.6, 0.9, 4, { fase: 0 });
  buegel(K, [[24, -9, 6], [27, -20, 5], [35, -31, 4], [50, -35.5, 3.6], [68, -35.5, 3.6], [80, -32, 3.8], [85, -22, 4.4], [87, -8, 7]], 13, 4, { stoff: 'poly' });
  for (let i = 0; i < 6; i++) K.lage({ v: 82.5 + i * 0.35, y: -29 + i * 3.4 }, () => K.kasten('poly', 0, 0, 2.6, 11, 1.4, 1.6, { fase: 0.4 }));
  abzug(K, 47, -7, 23, { b: 7.4, stoff: 'poly', sicherung: true });
  // Bedienteile links und rechts
  K.platte(S, [[8, 4.6, 1], [40, 3.4, 1.5], [44, 7, 1.5], [40, 10.4, 1], [22, 9.4, 1], [8, 9.8, 1]], 2.2, { x: -13.6, fase: 0.6 }); for (let i = 0; i < 5; i++) K.kasten(S, -14.9, 7.1, 10.5 + i * 2.2, 0.8, 4.4, 1, { fase: 0.2 });
  K.kasten(S, -13.4, 4, 66, 1.8, 4, 12, { fase: 0.6, r: 1.4 }); K.kasten(S, 13.4, 4, 66, 1.8, 4, 12, { fase: 0.6, r: 1.4 });
  K.beid(s => taste(K, s, 13, -13, 24, 7, 8, { stoff: 'poly', d: 2 })); stifte(K, [[36, 1.5, 1.9], [2, 2.5, 1.9], [-22, 0, 1.7]], 25.6, { h: 0.3 });
  K.kasten('blank', 0, -4.6, 74, 8, 0.7, 14, { fase: 0.2 }); K.schrift('A07-4419', 1, 13.7, 0.8, 74, 2); K.bolzen('lack', -13.8, -3.6, 50, 1.6, 0.5, 'x', { farbe: rarityColor });
  // Lauf und Federführung
  K.rohr('blank', 74, 150, 6.8, 4.5, { y, fase: 0.8 }); K.strang('blank', spiegel([[8.6, y - 8, 0.5], [8.6, y + 9.8, 1.6]]), 33, 73, { fase: 0.6 }); K.rohr('loch', 60, 149, 4.6, 4.4, { y, fase: 0 }); K.bolzen('blank', 0, 11.6, 143, 2.6, 9, 'v');
  K.gruppe('magazin', [0, -100, -32], () => { K.lage({ rx: -17 * Math.PI / 180, y: -48, v: -17 }, () => { K.kasten('stahl', 0, 2, 0, 21, 104, 32, { fase: 1.5, r: 3 }); K.dreh('messing', [[-12, 0], [-12, 4.5], [-11, 4.9], [6, 4.8], [7, 4.4], [11, 3.6], [15, 0]], { y: 57, seg: 14 }); K.platte('poly', [[-22, -60, 2], [27, -60, 3], [28, -51.5, 1.5], [-23, -51.5, 1.5]], 29, { fase: 1.6 }); K.kasten('poly', 0, -56, 28, 20, 3, 2, { fase: 0.6 }); }); });
  K.gruppe('schlitten', [0, y, 0], () => {
    const quer = (b = 12.2) => spiegel([[b, 9.4, 0.6], [b, 27, 1.5], [8.4, 34.4, 2.4]]), f = 0.8;
    K.strang(S, quer(), -40, 33, { enden: [1.2, 0] }); K.strang(S, quer(), 76, 141, { enden: [0, 0] });
    K.strang(S, spiegel([[12.2, 9.4, 0.6], [12.2, 27, 1.5], [8.4, 34.4, 2.4]]), 141, 147, { enden: [0, 1.2], loecher: [kreis(0, y, 7.4), kreis(0, 11.6, 3.2, 12)] });
    K.strang(S, [[-12.2, 9.4, 0.6], [12.2, 9.4, 0.6], [12.2, 19.5, 0.6], [9.2, 19.5, 0.3], [9.2, 12, 0], [-9.2, 12, 0], [-9.2, 31.6, 0.3], [-6.8, 34.4, 1], [-8.4, 34.4, 1], [-12.2, 27, 1.5]], 32.9, 76.1, { enden: [0, 0] });
    K.kasten('loch', 0, 13.5, 55, 17, 2, 42, { fase: 0 });
    // Seitenflächen mit Griffrillen hinten und vorn
    K.beid(s => { K.platte(S, [[-9, 10, 0.4], [144, 10, 0.6], [144, 13, 0.4], [112, 13, 0.4], [119, 26, 0.4], [-2, 26, 0.4]], 1, { x: s * 12.4, fase: 0.45, ...(s > 0 && { }) });
      for (let i = 0; i < 8; i++) K.platte(S, [[-38 + i * 4, 11, 0.3], [-36 + i * 4, 11, 0.3], [-29.4 + i * 4, 26.4, 0.3], [-31.4 + i * 4, 26.4, 0.3]], 1.1, { x: s * 12.4, fase: 0.4 });
      for (let i = 0; i < 5; i++) K.platte(S, [[117 + i * 4, 14.5, 0.3], [119 + i * 4, 14.5, 0.3], [124.5 + i * 4, 26.4, 0.3], [122.5 + i * 4, 26.4, 0.3]], 1.1, { x: s * 12.4, fase: 0.4 }); });
    K.kasten('stahl', 12.7, 22.5, 25, 1.6, 4.4, 26, { fase: 0.4, hell: 1.6 }); K.dreh('stahl', [[-41.4, 0], [-41.4, 3.4], [-40.8, 4], [-39, 4]], { y: 17, seg: 16, hell: 1.7 }); K.bolzen('loch', 0, 17, -41.3, 1.6, 0.6, 'v');
    K.schrift('P9', -1, 12.95, 16, 86, 5); K.schrift('9×19 - DIENST', -1, 12.95, 16.4, 72, 2.4);
    // Kimme und Korn mit Tritiumpunkten
    K.strang('stahl', [[-9.4, 33.8, 0], [9.4, 33.8, 0], [8.6, 40, 0.7], [1.9, 40, 0.2], [1.9, 36.6, 0.2], [-1.9, 36.6, 0.2], [-1.9, 40, 0.2], [-8.6, 40, 0.7]], -33, -23, { fase: 0.5, hell: 0.6 });
    K.strang('stahl', spiegel([[2.4, 33.6, 0], [1.75, 40, 0.3]]), 131, 139, { fase: 0.4, hell: 0.6 });
    for (const [x, v] of [[-5.1, -33], [5.1, -33], [0, 131]]) { K.bolzen('lack', x, 37.6, v, 1.35, 0.3, 'v', { fase: 0, hell: 0.9 }); K.bolzen('glut', x, 37.6, v - 0.1, 0.85, 0.4, 'v', { fase: 0, farbe: TRITIUM, hell: 0.55 }); }
  });
  return K.fertig('P9 Dienstpistole', { muzzle: m(0, y, 150), sight: m(0, 40, -28), hand: m(-6, -36, 12), breite: 0.03, auswurf: m(12, 28, 52), hand2: 'pistole', schlitten: 'schlitten' });
}

/** Gehäuse-Querschnitt (rechte Hälfte von unten nach oben) von v0 bis v1 mit offenem Auswurffenster rechts. */
function gehaeuse(K, s, halb, v0, v1, [f0, f1, y0, y1, xi], o = {}) {
  const e = o.enden || [0.8, 0.8], bei = (y) => { for (let i = 0; i < halb.length - 1; i++) { const a = halb[i], b = halb[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return halb[halb.length - 1][0]; };
  const links = halb.slice().reverse().filter(q => Math.abs(q[0]) > 1e-6).map(q => [-q[0], q[1], q[2]]);
  K.strang(s, spiegel(halb), v0, f0, { ...o, enden: [e[0], 0] }); K.strang(s, spiegel(halb), f1, v1, { ...o, enden: [0, e[1]] });
  K.strang(s, [...halb.filter(q => q[1] < y0 - 0.5), [bei(y0), y0, 0.6], [xi, y0, 0.3], [xi, y1, 0.3], [bei(y1), y1, 0.6], ...halb.filter(q => q[1] > y1 + 0.5), ...links], f0, f1, { ...o, enden: [0, 0] });
}
/** Schlitzreihe für den Handschutz: n Langlöcher der Länge l zwischen v0 und v1. */
const schlitze = (v0, v1, n, l, s0 = 0.22, s1 = 0.78, r = 3) => Array.from({ length: n }, (_, i) => { const c = v0 + (v1 - v0) * (i + 0.5) / n; return [c - l / 2, c + l / 2, s0, s1, r]; });
const achteck = (b, u, o, f = 10, g = f) => [[-(b - f), u], [b - f, u], [b, u + f], [b, o - g], [b - g, o], [-(b - g), o], [-b, o - g], [-b, u + f]];

// ---------- AR-556 Sturmgewehr ----------
export function buildGrenzer({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 40, A = 'alu';
  pistolengriff(K, { v0: -3, y0: 1, l: 96, w: 24, b: 28, t: 43 });
  // Unteres Gehäuse mit Magazinschacht
  K.platte(A, [[-76, 26.6, 0.8], [-76, 8, 4], [-64, 1, 5], [-24, -1, 3], [-18, -5, 1], [15, -5, 1], [20, 0, 2], [60, 0, 2], [60, 26.6, 0.5]], 23, { fase: 0.9 });
  K.platte(A, [[59, 26.6, 0.5], [59, 0, 1], [61, -31, 2], [66, -34, 2], [131, -29, 2.5], [133, 8, 4], [150, 13, 3], [150, 26.6, 0.8]], 23, { fase: 0.9 });
  K.platte(A, [[61, 18, 3], [62.5, -32, 2], [129.5, -27, 2], [130, 18, 3]], 28.5, { fase: 1.8 }); K.platte(A, [[70, 11, 2], [71, -19, 2], [121, -15, 2], [122, 11, 2]], 29.4, { fase: 0.45 });
  K.beid(s => { K.schrift(s > 0 ? 'AR-556' : 'LANDWEHR WERK 7', s, 14.75, s > 0 ? -4 : 2, s > 0 ? 80 : 117, s > 0 ? 6 : 3); if (s < 0) K.schrift('KAL. 5.56 - NR 204817', s, 14.75, -4, 117, 2.6); });
  buegel(K, [[62, -3, 4], [58, -18, 3.4], [50, -25, 3], [32, -26, 3], [18, -20, 3], [12, -8, 4]]); abzug(K, 40, -1, 23);
  stifte(K, [[-60, 17, 3.2], [143, 19.5, 3.2], [38, 8, 2.4], [16, 12, 2.4], [62, -5, 1.6]], 23);
  wahlhebel(K, -6, 13, 11.5); K.schraube(11.5, 13, -6, 4.6, 'x', 'schlitz', { h: 1 }); taste(K, 1, 14.2, 9, 63, 11, 9); K.schraube(-11.5, 14, 63, 3.4, '-x', 'stift');
  K.platte('stahl', [[47, 5, 1], [57, 5, 1], [57, 25, 1.5], [50, 25, 1.5]], 2.6, { x: -12.4, fase: 0.6 }); for (let i = 0; i < 4; i++) K.kasten('stahl', -13.9, 17 + i * 2.2, 53, 0.7, 0.9, 6, { fase: 0.2 });
  // Oberes Gehäuse
  const oben = [[11.5, 27, 0.8], [15, 31, 1.5], [16.6, 36, 1.5], [16.6, 52, 1.5], [12.5, 61, 2], [8.5, 64, 0]];
  gehaeuse(K, A, oben, -76, 150, [56, 112, 35.5, 51, 6.5]); K.schiene(-74, 150, 71, { fuss: 8 });
  K.gruppe('verschluss', [0, y, 84], () => { K.bolzen('blank', 0, y + 1, 78, 10.4, 72, 'v', { fase: 1.2, hell: 0.62 }); for (let i = 0; i < 6; i++) K.kasten('loch', 9.7, y + 1, 58 + i * 4, 1.6, 8, 1.3, { fase: 0 }); K.kasten('stahl', 9.4, y + 5, 96, 2.4, 4, 20, { fase: 0.5 }); });
  K.lage({ x: 17.4, y: 35, v: 84, rz: -0.2 }, () => { K.platte('stahl', eck(-28, 28, -15.5, 0, 1.5), 1.4, { fase: 0.4 }); K.kasten('stahl', 0.9, -8, 0, 1, 6, 26, { fase: 0.4 }); K.bolzen('stahl', 0, 0.6, 0, 1.6, 58, 'v'); });
  K.platte(A, [[42, 34, 1], [55, 35, 1], [55, 52, 1], [46, 53, 3]], 8, { x: 15.6, fase: 1.8 }); K.bolzen(A, 17, 43, 24, 7.6, 22, 'v', { fase: 1 }); K.bolzen('stahl', 17.4, 43, 9, 5.6, 14, 'v', { fase: 1 }); K.kasten(A, 13, 43, 24, 8, 13, 20, { fase: 1 });
  K.platte(A, [[-86, 57, 1.5], [-76, 57, 0], [-76, 63.5, 0], [-86, 63.5, 1.5]], 44, { fase: 1.2 }); K.beid(s => { K.kasten(A, s * 21, 60, -80, 9, 6, 13, { fase: 1.3 }); for (let i = 0; i < 3; i++) K.kasten(A, s * 25.4, 60, -83 + i * 3.2, 0.9, 5, 1.4, { fase: 0.3 }); });
  // Schulterstütze
  stuetzrohr(K, -236, -76, y); K.strang('poly', spiegel([[12, 18, 5], [19, 26, 5], [19.5, 48, 7], [11, 58.5, 5]]), -290, -140, { fase: 1.8 });
  K.platte('poly', [[-288, 24, 1], [-288, -58, 5], [-270, -58, 5], [-252, -46, 9], [-214, -1, 14], [-150, 12, 6], [-141, 18, 3], [-146, 26, 1]], 25, { fase: 2, loecher: [[[-276, 9, 5], [-276, -34, 5], [-262, -34, 6], [-226, 9, 5]]] });
  K.platte('gummi', [[-298, 57, 4], [-300, 0, 20], [-298, -60, 5], [-288, -60, 1], [-288, 58, 1]], 35, { fase: 2.5 }); for (let i = 0; i < 11; i++) K.kasten('gummi', 0, 50 - i * 10, -299.4, 30, 3.6, 2.6, { fase: 0.8 });
  K.platte('poly', [[-205, 18, 2], [-205, 9, 3], [-172, 12, 3], [-166, 18, 2]], 12, { fase: 1 }); K.beid(s => { K.bolzen('stahl', s * 19, 33, -272, 5.5, 2, 'x'); K.bolzen('loch', s * 19.9, 33, -272, 3.4, 0.6, 'x'); });
  // Handschutz, Lauf, Gasblock
  const hs = achteck(21.5, 16, 63.5, 10, 9);
  K.mantel(A, hs, 152, 436, 2.6, (i) => i === 0 || i === 2 || i === 6 ? schlitze(160, 430, 6, 33) : i === 1 || i === 7 ? schlitze(160, 430, 6, 33, 0.28, 0.72) : i === 3 || i === 5 ? schlitze(182, 408, 5, 26, 0.24, 0.62, 2) : []);
  K.strang(A, spiegel([[13, 13, 1], [24, 26, 1], [24, 53, 1], [13, 65, 1]]), 150, 158, { fase: 1 }); K.schiene(151, 436, 71, { fuss: 7.4 }); K.beid(s => { K.schraube(s * 21.4, 24, 175, 2.6, s > 0 ? 'x' : '-x', 'inbus'); K.schraube(s * 21.4, 24, 166, 2.6, s > 0 ? 'x' : '-x', 'inbus'); });
  K.dreh('stahl', [[150, 14], [180, 14], [181, 10.4], [330, 9.6], [331, 8.8], [509, 8.8], [510, 7]], { y, abrieb: 0.6, offen: true }); K.kasten('stahl', 0, 44, 345, 21, 27, 24, { fase: 1.5 }); K.bolzen('stahl', 0, 56, 250, 2.6, 190, 'v');
  K.gruppe('muendung', [0, 0, 0], () => feuerdaempfer(K, y, 512, 562, 11, 4.4)); ring(K, 503, y, 8.8, rarityColor, 3);
  magazin(K, { v0: 66, v1: 125, y0: 12, y1: -152, b: 23.5, kruemm: 17, neig: 4, rippen: 6, schacht: -32 });
  klappvisier(K, -54, 71); klappvisier(K, 418, 71, { vorn: true }); let a; K.gruppe('optik', [0, 0, 0], () => { a = rotpunkt(K, { v: 62, y: 71, h: 36 }); });
  return K.fertig('AR-556', { muzzle: m(0, y, 562), sight: m(0, a, 42), hand: m(0, 40, 300), breite: 0.043, auswurf: m(17, 43, 84), optik: 'rotpunkt', verschluss: 'verschluss' });
}

// ---------- BR-7 Kampfgewehr ----------
export function buildDreischlag({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 42, A = 'alu', F = { farbe: FDE };
  pistolengriff(K, { v0: -3, y0: 1, l: 100, w: 21, b: 29, t: 46, ...F });
  K.platte(A, [[-98, 27.6, 1], [-98, 6, 5], [-84, 0, 4], [-24, -1, 3], [-18, -5, 1], [15, -5, 1], [20, 0, 2], [62, 0, 1], [64, -24, 2.5], [148, -20, 2.5], [150, 6, 4], [170, 14, 3], [170, 27.6, 1]], 25, { fase: 1 });
  K.platte(A, [[64, 20, 3], [66, -22.5, 2], [146, -18.5, 2], [147, 20, 3]], 32.5, { fase: 2.2 }); for (let i = 0; i < 4; i++) K.beid(s => K.kasten(A, s * 16.4, 0, 78 + i * 18, 1.4, 26, 6, { fase: 0.5, r: 2.5 }));
  buegel(K, [[66, -3, 4], [62, -20, 3.4], [52, -28, 3], [32, -28, 3], [18, -21, 3], [12, -8, 4]], 13, 3.2); abzug(K, 42, -1, 24, { farbe: 0x8a7a55 });
  stifte(K, [[-82, 15, 3.4], [160, 21, 3.4], [40, 9, 2.4], [16, 13, 2.4]], 25); wahlhebel(K, -8, 14, 12.5, { w: 32 }); wahlhebel(K, -8, 14, 12.5, { seite: 1, l: 13, w: 32, marken: false }); taste(K, 1, 16, 12, 64, 12, 10); taste(K, -1, 12, 14, 56, 18, 9, { rillen: 5 });
  const oben = [[12.5, 28, 1], [18, 34, 2], [18, 57, 2.5], [12, 66, 2], [9, 67.5, 0]];
  gehaeuse(K, A, oben, -98, 170, [58, 132, 36, 54, 7]); K.schiene(-96, 170, 75, { fuss: 9 });
  K.beid(s => { K.platte(A, [[-88, 38, 2], [44, 38, 2], [36, 53, 2], [-88, 53, 2]], 1.6, { x: s * 18, fase: 0.6 }); }); K.schrift('BR-7', -1, 18.9, 42.6, 20, 7); K.schrift('7.62 × 51', -1, 18.9, 43.6, -10, 3.4); K.schrift('S-E-3', 1, 12.7, 3, -4, 2.6);
  K.gruppe('verschluss', [0, y, 95], () => { K.bolzen('blank', 0, y + 2, 92, 11.6, 88, 'v', { fase: 1.4, hell: 0.6 }); K.kasten('stahl', 10.4, y + 7, 112, 3, 5, 26, { fase: 0.6 }); K.dreh('stahl', [[0, 4.6], [16, 4.6], [17, 6.6], [18, 7.4], [30, 7.4], [31, 6.4], [31, 0]], { x: -16, y: 48, v: 118, achse: '-x', seg: 20 }); });
  K.kasten('loch', -18.2, 48, 92, 0.6, 5, 60, { fase: 0 }); K.platte(A, [[40, 34, 1], [57, 35, 1], [57, 54, 1], [44, 56, 3]], 9, { x: 17, fase: 2 });
  // Fester Schaft mit Wangenauflage
  K.strang('poly', spiegel([[11, 8, 4], [18, 18, 5], [18.5, 46, 8], [11, 57, 5]]), -200, -97, { fase: 2, ...F });
  K.platte('poly', [[-120, 53, 6], [-306, 56, 3], [-306, -66, 7], [-286, -66, 7], [-262, -46, 10], [-205, -24, 10], [-190, 2, 12], [-120, 8, 6]], 33, { fase: 4, ...F, loecher: [[[-280, 14, 5], [-280, -28, 6], [-258, -26, 6], [-216, -8, 6], [-208, 14, 6]]] });
  K.platte('poly', [[-292, 52, 2], [-290, 66, 5], [-190, 66, 6], [-172, 56, 3], [-172, 50, 1]], 37, { fase: 4, ...F }); K.beid(s => { K.schraube(s * 18.4, 57, -262, 4.4, s > 0 ? 'x' : '-x', 'inbus'); K.schraube(s * 18.4, 57, -206, 4.4, s > 0 ? 'x' : '-x', 'inbus'); });
  K.platte('gummi', [[-326, 56, 5], [-330, 0, 25], [-326, -68, 6], [-314, -68, 1], [-314, 58, 1]], 39, { fase: 3 }); K.platte(A, eck(-314.5, -305.5, -62, 52, 2), 30, { fase: 0.8 });
  for (let i = 0; i < 6; i++) K.beid(s => K.kasten('gummi', s * 18.6, 46 - i * 19, -320, 3, 6, 8, { fase: 1 }));
  // Handschutz
  K.mantel(A, achteck(23.5, 12, 67, 9, 7), 172, 478, 3, (i) => i === 2 || i === 6 ? [...schlitze(182, 470, 4, 58, 0.12, 0.42), ...schlitze(218, 434, 3, 58, 0.58, 0.88)] : i === 0 ? schlitze(182, 470, 6, 33) : [], F);
  K.strang(A, spiegel([[15, 9, 1], [26, 20, 1], [26, 60, 1], [16, 69, 1]]), 170, 178, { fase: 1 }); K.schiene(171, 478, 75, { fuss: 8 });
  K.dreh('stahl', [[170, 16], [200, 16], [202, 12], [360, 11], [361, 10], [570, 9.6], [571, 8]], { y, abrieb: 0.6, offen: true }); K.kasten('stahl', 0, 47, 400, 24, 30, 28, { fase: 1.5 }); K.bolzen('stahl', 0, 60, 300, 3.4, 200, 'v');
  K.gruppe('muendung', [0, 0, 0], () => muendungsbremse(K, y, 570, 640, 25, 25, 5)); ring(K, 562, y, 9.7, rarityColor, 3);
  magazin(K, { v0: 69, v1: 143, y0: 14, y1: -128, b: 26, kruemm: 7, neig: 3, rippen: 4, schacht: -22, stoff: 'poly', fenster: false });
  klappvisier(K, -76, 75); klappvisier(K, 458, 75, { vorn: true });
  // Röhrenvisier mit klarer Durchsicht
  const a = 75 + 38, vz = 60, R = 18.6, ri = 15.6;
  K.gruppe('optik', [0, 0, 0], () => {
  K.dreh(A, [[vz - 36, ri + 0.5], [vz - 36, R], [vz - 35, R + 1], [vz - 25, R + 1], [vz - 24, R - 0.6], [vz + 22, R - 0.6], [vz + 23, R + 1.4], [vz + 41, R + 1.4], [vz + 42, R + 0.4], [vz + 42, ri], [vz + 3, ri - 0.6]], { y: a, seg: 40, zu: true });
  for (let i = 0; i < 6; i++) K.rohr(A, vz - 34 + i * 1.5, vz - 33.2 + i * 1.5, R + 1.6, R, { y: a, seg: 40, fase: 0.2 });
  K.strang(A, spiegel([[13, 70, 0.8], [13.6, 77, 0.8], [9, 84, 2], [9, a - R + 3, 0]]), vz - 20, vz + 20, { fase: 0.8 }); for (const q of [-14, 14]) { K.rohr(A, vz + q - 5, vz + q + 5, R + 2.2, R - 1, { y: a, seg: 36 }); K.beid(s => { K.kasten(A, s * (R + 2), a, vz + q, 5, 9, 9, { fase: 0.8 }); K.schraube(s * (R + 1), a + 4.4, vz + q, 2.2, 'y', 'inbus'); }); K.schraube(13.6, 74, vz + q, 4.2, 'x', 'schlitz', { h: 3 }); }
  K.dreh(A, [[R - 2, 0], [R - 2, 8], [R + 3, 8], [R + 4, 9], [R + 10, 9], [R + 11, 8], [R + 11, 0]], { y: a, v: vz, achse: 'y', rf: (q, w, r) => r > 8.5 ? r - (Math.floor(w / Math.PI * 12) % 2) * 0.5 : r, seg: 48 }); K.dreh(A, [[R - 2, 0], [R - 2, 8], [R + 3, 8], [R + 4, 9], [R + 12, 9], [R + 13, 8], [R + 13, 0]], { y: a, v: vz, achse: 'x', rf: (q, w, r) => r > 8.5 ? r - (Math.floor(w / Math.PI * 12) % 2) * 0.5 : r, seg: 48 });
  K.bolzen('gummi', -R - 1.5, a, vz, 6, 6, 'x', { fase: 1 }); K.lage({ y: a + R + 1.6, v: vz + 41, rx: -0.25 }, () => { K.bolzen('gummi', 0, R + 1, 2, R + 0.6, 3.4, 'v', { seg: 36 }); K.bolzen('stahl', 0, 0.4, 0, 1.4, 12); });
  K.glas(0, a, vz + 34, 0, 0, { r: ri, farbe: 0xc09060, dicht: 0.12 }); K.glas(0, a, vz - 30, 0, 0, { r: ri, farbe: 0x90b0c8, dicht: 0.05 }); K.leuchtpunkt(a, vz + 30, 30, 30, 0xff1c0a, 1);
  });
  return K.fertig('BR-7 Battle Rifle', { muzzle: m(0, y, 640), sight: m(0, a, vz - 36), hand: m(0, 40, 325), breite: 0.047, auswurf: m(18, 45, 95), optik: 'rotpunkt', verschluss: 'verschluss' });
}

// ---------- MPK-9 Maschinenpistole ----------
export function buildWespe({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 36, P = 'poly', S = 'stahl';
  pistolengriff(K, { v0: -2, y0: 0, l: 92, w: 14, b: 28, t: 46, kappe: false }); 
  // Griffgehäuse aus Kunststoff mit Magazinschacht
  K.platte(P, [[-64, 19, 1], [-64, 8, 5], [-40, -1, 8], [-20, -3, 4], [16, -5, 2], [22, 2, 3], [66, 2, 3], [70, -30, 3], [114, -26, 3], [118, 4, 6], [150, 8, 4], [150, 19, 1]], 27, { fase: 1.6 });
  K.platte(P, [[68.5, 10, 3], [71, -31, 2.5], [113, -27, 2.5], [115, 10, 3]], 31, { fase: 2 }); for (let i = 0; i < 5; i++) K.beid(s => K.kasten(P, s * 15.6, -20 + i * 5, 92, 1.4, 2.4, 32, { fase: 0.6 }));
  buegel(K, [[72, -2, 7], [68, -18, 5], [58, -28, 4], [36, -30, 4], [20, -24, 5], [14, -12, 8]], 15, 4, { stoff: P }); abzug(K, 44, 1, 25, { stoff: P, b: 8 });
  stifte(K, [[-54, 11, 3], [142, 13.5, 3], [40, 11, 2.2], [14, 12, 2.2]], 27); K.beid(s => wahlhebel(K, -4, 9, 13.5, { seite: s, l: 16, w: 24, marken: true })); K.platte(S, [[62, -4, 1], [68, -8, 1], [69, -24, 2], [62, -20, 2]], 12, { fase: 1 });
  // Gehäuse aus Stahlblech mit Sicken
  const oben = [[13, 19.4, 0.8], [15.6, 23, 2], [15.6, 44, 5], [9, 53, 3]];
  gehaeuse(K, S, oben, -64, 158, [64, 106, 32, 45, 6]); K.beid(s => { K.platte(S, eck(-52, 50, 26, 30, 1.9), 1.6, { x: s * 15.6, fase: 0.6 }); K.platte(S, eck(112, 150, 26, 30, 1.9), 1.6, { x: s * 15.6, fase: 0.6 }); });
  K.gruppe('verschluss', [0, y, 85], () => { K.bolzen('blank', 0, y + 1, 84, 9.6, 58, 'v', { fase: 1, hell: 0.62 }); K.kasten(S, 9, y + 4, 92, 2, 3.4, 14, { fase: 0.4 }); K.dreh(S, [[0, 3.6], [13, 3.6], [14, 5], [15, 5.8], [25, 5.8], [26, 4.8], [26, 0]], { x: -12, y: 41, v: 128, achse: '-x', seg: 18 }); });
  K.kasten('loch', -15.7, 41, 100, 0.6, 4.4, 66, { fase: 0 }); K.schiene(-40, 160, 61, { fuss: 9 });
  K.schrift('MPK-9', -1, 15.75, 33, 50, 5); K.schrift('9×19 NR 11862', -1, 15.75, 34, 18, 2.6);
  K.platte(S, [[-70, 17, 2], [-63, 17, 0], [-63, 52, 0], [-70, 50, 3]], 30, { fase: 1.2 });
  // Kompakter Handschutz mit Handstopp
  K.huelle(P, [[156, 38], [162, 43], [190, 43], [240, 40], [262, 36]].map(([v, t]) => ({ v, y: 26.5, b: t + 2, t, w: 90, e: 3.6 })), { fase: 1.6, n: 28 }); K.huelle('griff', [[172, 43.6], [205, 43.6], [240, 41]].map(([v, t]) => ({ v, y: 25.4, b: t + 2.2, t: t - 1.8, w: 90, e: 3.6 })), { fase: 0.6, n: 28 });
  K.platte(P, [[244, 12, 2], [262, 12, 2], [266, -12, 4], [257, -14, 4], [248, -2, 8]], 20, { fase: 3 }); K.beid(s => { for (let i = 0; i < 4; i++) K.platte('loch', eck(170 + i * 20, 183 + i * 20, 38.4, 42.4, 1.9), 0.8, { x: s * 20.6, fase: 0 }); });
  K.schiene(160, 262, 61, { fuss: 13 });
  K.dreh(S, [[258, 13], [264, 13], [265, 9.6], [288, 9.2], [289, 7]], { y, offen: true }); for (let i = 0; i < 3; i++) K.lage({ y, rz: i * 2.094 }, () => K.kasten(S, 0, 10.4, 276, 5, 4, 7, { fase: 0.6 }));
  K.gruppe('muendung', [0, 0, 0], () => feuerdaempfer(K, y, 289, 322, 10.6, 4.8, { schlitze: 3 })); ring(K, 283, y, 9.4, rarityColor, 2.4);
  // Seitlich klappbare Schulterstütze
  K.bolzen(S, -13, 34, -70, 5, 34, 'y'); K.kasten(S, 0, 34, -73, 26, 26, 8, { fase: 1.2 });
  K.beid(s => K.draht(S, [[s * 9, 44, -74], [s * 9.5, 44, -120], [s * 9.5, 42, -200], [s * 9.5, 38, -238]], 4, { k: 14 })); K.draht(S, [[0, 24, -74], [0, 14, -130], [0, -18, -200], [0, -34, -238]], 4, { k: 14 });
  K.kasten(P, 0, 43, -160, 27, 13, 96, { fase: 3, r: 4 }); K.platte(P, [[-236, 54, 3], [-236, -46, 4], [-246, -48, 4], [-250, 0, 30], [-246, 56, 4]], 32, { fase: 2.4 }); K.platte('gummi', [[-246, 54, 3], [-250, 0, 30], [-246, -47, 4], [-252, -46, 3], [-256, 0, 30], [-252, 54, 3]], 30, { fase: 1.6 });
  magazin(K, { v0: 74, v1: 109, y0: 14, y1: -172, b: 21.5, kruemm: 11, neig: 3, stoff: S, rippen: 0, schacht: -28 });
  let a; K.gruppe('optik', [0, 0, 0], () => { a = rotpunkt(K, { v: 40, y: 61, h: 31, b: 27, hoch: 23, l: 38, haube: 13 }); }); klappvisier(K, 246, 61, { vorn: true });
  return K.fertig('MPK-9', { muzzle: m(0, y, 322), sight: m(0, a, 22), hand: m(0, 26, 208), breite: 0.045, auswurf: m(16, 39, 85), optik: 'rotpunkt', verschluss: 'verschluss' });
}

// ---------- LMG-249 leichtes Maschinengewehr ----------
export function buildHornisse({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 50, S = 'stahl', P = 'poly';
  pistolengriff(K, { v0: -4, y0: 5, l: 102, w: 20, b: 29, t: 45 });
  K.platte(S, [[-60, 12, 2], [-54, 3, 3], [-20, 0, 2], [66, 0, 2], [70, 12, 2]], 25, { fase: 1.2 }); buegel(K, [[68, 1, 4], [64, -16, 3.4], [54, -25, 3], [32, -26, 3], [18, -18, 3], [12, -4, 4]], 14, 3.2, { stoff: S }); abzug(K, 42, 2, 25);
  stifte(K, [[-46, 7, 3], [58, 7, 3], [38, 6, 2.2]], 25); K.bolzen(S, 0, 8, 14, 4, 34); K.bolzen('lack', 17.1, 8, 14, 2.6, 0.4, 'x', { farbe: 0xb03020 });
  // Gehäuse aus Stahlblech mit Führungsschienen und Nieten
  const g = [[17, 10, 1], [20.5, 14, 1.5], [20.5, 58, 1.5]];
  gehaeuse(K, S, g, -128, 200, [104, 176, 32, 47, 9]); K.beid(s => { K.platte(S, eck(-118, 96, 24, 31, 2), 2.2, { x: s * 20.6, fase: 0.7 }); K.platte(S, [[-118, 38, 2], [60, 38, 2], [50, 52, 2], [-118, 52, 2]], 1.6, { x: s * 20.6, fase: 0.6 }); for (let i = 0; i < 9; i++) K.dreh(S, [[0, 2.7], [0.8, 2.5], [1.5, 1.5], [1.7, 0]], { x: s * 20.4, y: 18, v: -112 + i * 25 + (i > 7 ? 60 : 0), achse: s > 0 ? 'x' : '-x', seg: 12, kante: 0 }); });
  K.schrift('LMG-249', -1, 21.5, 41.5, 34, 6.6); K.schrift('5.56 - NR 03317', -1, 21.5, 42.4, -12, 3.4);
  K.gruppe('verschluss', [0, y, 140], () => { K.kasten('blank', 8, 40, 138, 12, 13, 76, { fase: 1.2, hell: 0.6 }); K.dreh(S, [[0, 4], [15, 4], [16, 6], [17, 7], [31, 7], [32, 6], [32, 0]], { x: 19, y: 30, v: 116, achse: 'x', seg: 20 }); K.kasten(S, 20, 30, 116, 5, 10, 22, { fase: 1 }); });
  // Zuführungsdeckel mit Schiene und hinterer Visierung
  K.strang(S, spiegel([[19.5, 57, 1], [19.5, 63, 2], [15, 69, 2]]), -126, 38, { fase: 1.2 });
  K.strang(S, spiegel([[21, 66, 1], [21.5, 74, 2.5], [14, 83, 3]]), 34, 196, { fase: 1.6 }); K.strang(S, [[4, 57, 0.5], [21, 57, 1], [21, 67, 0.5], [4, 67, 0.5]], 40, 194, { fase: 0.6 }); K.strang(S, [[-21, 57, 1], [-6, 57, 0.5], [-6, 60, 0.5], [-24, 60, 1]], 96, 170, { fase: 0.6 }); for (const [a, b] of [[40, 98], [168, 194]]) K.strang(S, eck(-21, 5, 57, 67, 0.8), a, b, { fase: 0.6 });
  K.strang(S, spiegel([[10, 68, 0], [8.6, 70.4, 0.8]]), -112, 20, { fase: 1 }); for (let i = 0; i < 7; i++) K.kasten(S, 0, 70.6, -100 + i * 9, 14, 0.9, 3, { fase: 0.3 }); K.deckel(S, [[-9, -122, 2], [9, -122, 2], [7, -113, 2], [-7, -113, 2]], 66, 72.5, { fase: 0.8 }); K.beid(s => { for (const v of [-20, 8]) K.schraube(s * 12.4, 69, v, 2.4, 'y', 'inbus', { h: 0.6 }); });
  for (let i = 0; i < 3; i++) K.platte(S, eck(50 + i * 48, 82 + i * 48, 70, 75, 2.4), 1.4, { x: 21.3, fase: 0.6 }); K.bolzen(S, 0, 63, 197, 5, 44); K.beid(s => taste(K, s, 20.5, 70, 40, 7, 10, {})); K.schiene(66, 186, 91, { fuss: 9, stoff: S });
  // Kimme: Lochvisier auf Stellschiene
  K.gruppe('optik', [0, 0, 0], () => {
  K.kasten(S, 0, 85, 48, 26, 5, 24, { fase: 0.8 }); K.beid(s => K.platte(S, [[40, 86, 1], [58, 86, 1], [55, 104, 2], [44, 106, 2]], 2.6, { x: s * 10.6, fase: 0.7 })); K.strang(S, spiegel([[4, 87, 0.5], [4, 92, 1.5], [7.4, 97, 2.5], [7.4, 107, 3.5], [3.4, 109.6, 2]]), 47, 50, { fase: 0.6, loecher: [kreis(0, 102, 5, 26)] }); K.dreh(S, [[0, 5.4], [5, 5.4], [6, 4.6], [6, 0]], { x: 10.6, y: 93, v: 48, achse: 'x', seg: 24, rf: (a, w, r) => r > 5 ? r - (Math.floor(w / Math.PI * 12) % 2) * 0.5 : r });
  });
  // Lauf, Gasrohr, Korn
  K.dreh(S, [[196, 17], [216, 17], [217, 13], [300, 12.4], [301, 11], [560, 9.6], [561, 8]], { y, offen: true, abrieb: 0.7 }); K.dreh(S, [[196, 11], [432, 11], [433, 12.6], [446, 12.6], [447, 11], [452, 0]], { y: 24, seg: 22 });
  K.platte(S, [[404, 14, 3], [438, 14, 3], [438, 62, 3], [430, 66, 2], [412, 66, 2], [404, 60, 3]], 24, { fase: 2 }); K.platte(S, [[410, 64, 0], [432, 64, 0], [428, 92, 2], [416, 92, 2]], 9, { fase: 1 }); K.bolzen(S, 0, 97, 422, 1.05, 11, 'y', { fase: 0.2 }); K.beid(s => K.platte(S, [[414, 88, 0.5], [430, 88, 0.5], [428, 110, 2.5], [418, 110, 2.5]], 1.8, { x: s * 6.4, fase: 0.5 })); K.kasten(S, 0, 90, 422, 14.4, 4, 15, { fase: 0.6 });
  K.gruppe('muendung', [0, 0, 0], () => feuerdaempfer(K, y, 563, 612, 11.6, 4.6, { schlitze: 6 })); ring(K, 552, y, 9.7, rarityColor, 3);
  // Tragegriff, seitlich weggeklappt
  K.lage({ y, v: 226, rz: 1.05 }, () => { K.rohr(S, -8, 8, 17, 12, { seg: 28 }); K.draht(S, [[0, 15, 0], [0, 30, 0], [0, 42, 6], [0, 44, 22]], 3.6, { k: 16 }); K.huelle('gummi', [[16, 13], [22, 17], [60, 18], [98, 17], [104, 13]].map(([v, t]) => ({ v, y: 44, b: t, t: t + 3, w: 90, e: 2.6 })), { n: 18, fase: 1.6 }); for (let i = 0; i < 6; i++) K.kasten('gummi', 0, 34.6, 34 + i * 10, 13, 2, 4, { fase: 0.6 }); });
  // Handschutz unten, Hitzeblech oben
  K.huelle(P, [[199, 44], [206, 50], [330, 50], [352, 45], [358, 40]].map(([v, t]) => ({ v, y: 20, b: t + 2, t: t, w: 90, e: 4 })), { n: 28, fase: 2, form: q => { if (q.y > 38) q.y = 38; } }); for (let i = 0; i < 9; i++) K.huelle(P, [0, 6].map(d => ({ v: 220 + i * 13 + d, y: 17, b: 54.4, t: 47, w: 90, e: 4 })), { n: 28, fase: 1.4 });
  K.mantel(S, [[17, 40], [17, 56], [9, 66], [-9, 66], [-17, 56], [-17, 40]], 240, 396, 1.6, (i) => i === 0 || i === 4 ? schlitze(246, 392, 6, 15, 0.3, 0.75, 3) : i === 2 ? schlitze(246, 392, 6, 15, 0.25, 0.75, 4) : i < 5 ? schlitze(246, 392, 6, 15, 0.3, 0.7, 2) : [], { ohne: [5], fase: 0.4 });
  // Schulterstütze
  K.platte(P, [[-128, 60, 4], [-330, 66, 4], [-340, -52, 6], [-318, -56, 6], [-292, -40, 10], [-232, 6, 16], [-128, 12, 6]], 34, { fase: 4, loecher: [[[-308, 34, 7], [-312, -18, 6], [-292, -14, 6], [-240, 26, 8], [-240, 36, 4]]] }); K.platte('gummi', [[-346, 66, 5], [-356, -54, 6], [-340, -56, 1], [-329, 67, 1]], 37, { fase: 3 }); K.platte(P, [[-318, 62, 3], [-310, 71, 5], [-196, 68, 6], [-180, 60, 3]], 30, { fase: 4 }); K.kasten(S, 0, 36, -131, 42, 48, 10, { fase: 1.6 });
  K.beid(s => { K.schraube(s * 21, 24, -131, 3, s > 0 ? 'x' : '-x', 'inbus'); K.schraube(s * 21, 50, -131, 3, s > 0 ? 'x' : '-x', 'inbus'); }); K.draht(S, [[-17, 40, -300], [-23, 42, -303], [-23, 42, -325], [-17, 40, -328]], 1.8);
  zweibein(K, 372, 0, { l: 215, b: 30, spreiz: 3 });
  // Gurtkasten mit Gurt (alles in der Gruppe 'magazin')
  K.gruppe('magazin', [0, 4, 122], () => {
    const O = { farbe: OLIV }; K.platte(P, [[76, -100, 6], [172, -100, 6], [174, -14, 5], [168, -4, 2], [80, -4, 2], [74, -14, 5]], 74, { x: -4, fase: 3.5, ...O });
    for (let i = 0; i < 4; i++) K.beid(s => K.platte(P, eck(84 + i * 22, 97 + i * 22, -90, -22, 3), 3, { x: -4 + s * 37.4, fase: 1.2, ...O })); K.platte(P, [[72, -22, 1.5], [176, -22, 1.5], [175, -12, 1.5], [73, -12, 1.5]], 78, { x: -4, fase: 1.4, ...O });
    K.kasten(S, 0, -1, 122, 30, 9, 60, { fase: 1.2 }); K.kasten(S, -4, -52, 176, 18, 26, 4, { fase: 1 }); K.kasten(P, -27, 2, 131, 26, 14, 72, { fase: 1.5, ...O }); K.schrift('100 PATR. 5.56', -1, 43, -9.6 - 9, 158, 5, { hell: 0.6 });
    // Gurt: Patronen quer zur Laufrichtung gestapelt, durch Glieder verbunden
    const weg = linie([[-29, 4], [-31.5, 16], [-34, 30], [-36, 44], [-34, 56], [-25, 63.4], [-13, 64], [-1, 64]], 12); let l = 0, naechst = 2; for (let i = 1; i < weg.length; i++) { const [ax, ay] = weg[i - 1], [bx, by] = weg[i], d = Math.hypot(bx - ax, by - ay); while (naechst < l + d) { const t = (naechst - l) / d, x = ax + (bx - ax) * t, q = ay + (by - ay) * t, w = Math.atan2(by - ay, bx - ax);
      K.dreh('messing', [[104, 0], [104, 4.2], [104.6, 4.7], [105.4, 4.7], [106.4, 4], [107.2, 4.7], [139, 4.5], [142, 3], [146, 2.9]], { x, y: q, seg: 14, offen: true }); K.dreh('kupfer', [[146, 2.75], [152, 2.5], [158, 1.5], [161, 0]], { x, y: q, seg: 12, offen: true });
      K.lage({ x, y: q, rz: w }, () => { for (const v of [114, 128]) K.dreh(S, [[v, 5], [v, 5.6], [v + 7, 5.6], [v + 7, 5]], { seg: 14, zu: true, hell: 1.5 }); K.kasten(S, 5.4, 4.2, 124, 7, 1.2, 6, { fase: 0.3, hell: 1.5 }); }); naechst += 10.6; } l += d; }
  });
  return K.fertig('LMG-249', { muzzle: m(0, y, 612), sight: m(0, 102, 48), hand: m(0, 18, 275), breite: 0.053, auswurf: m(21, 38, 140), verschluss: 'verschluss' });
}

// ---------- AWR .300 Repetiergewehr ----------
export function buildFalkenauge({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 36, A = 'alu', S = 'stahl', O = { farbe: OLIV };
  pistolengriff(K, { v0: -6, y0: 2, l: 102, w: 12, b: 30, t: 46 });
  // Systemhülse
  const rund = Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * (i + 0.5) / 11; return [Math.cos(a) * 17.6, y + Math.sin(a) * 17.6]; });
  gehaeuse(K, S, rund, 14, 216, [74, 156, 27, 47, 1], { glatt: 40 }); K.strang(S, spiegel([[10, 50, 0], [10, 55, 0.5]]), 16, 72, { fase: 0.6 }); K.strang(S, spiegel([[10, 50, 0], [10, 55, 0.5]]), 158, 214, { fase: 0.6 }); K.schiene(16, 212, 61, { fuss: 7, stoff: S });
  K.gruppe('verschluss', [0, y, 0], () => { K.dreh('blank', [[-46, 0], [-46, 6], [-44.6, 7.4], [-20, 9.4], [-19, 9.4], [150, 9.4]], { y, seg: 28, hell: 0.75, offen: true, rf: (a, w, r) => a > -10 && Math.sin(w * 6) > 0.72 ? r - 1.1 : r }); K.dreh(S, [[-58, 0], [-58, 8], [-56, 10.4], [-16, 11.4], [-15, 10.4], [-15, 8]], { y, seg: 28 }); K.kasten('lack', 0, y + 10.6, -40, 2, 0.6, 5, { fase: 0.1, farbe: 0xb03020 });
    K.dreh(S, [[-13, 8], [-13, 11.6], [-12, 12.4], [8, 12.4], [9, 11.4], [9, 8]], { y, seg: 28 }); K.draht(S, [[9, 35, -2], [20, 31, -3], [33, 22, -8], [43, 11, -13]], 4.2, { k: 18, seg: 12 }); K.lage({ x: 47.5, y: 5.6, v: -15, rz: 0.88 }, () => K.dreh('griff', [[-12, 0], [-12, 5.4], [-9, 7.6], [0, 9.2], [9, 9.8], [14, 8], [16, 4.4], [16, 0]], { achse: '-y', seg: 22, kante: 0 })); });
  // Aluminiumschaft
  K.platte(A, [[-70, 30, 2], [-70, 10, 4], [-44, -2, 6], [-22, -3, 2], [18, -4, 2], [22, 2, 2], [78, 2, 1], [78, -14, 2.5], [170, -12, 2.5], [172, 4, 4], [230, 4, 1], [230, 30, 1.5]], 42, { fase: 2, ...O });
  K.beid(s => { K.platte(A, [[-60, 14, 3], [70, 10, 3], [70, 26, 3], [-60, 26, 3]], 1.6, { x: s * 21, fase: 0.7, ...O }); }); K.schrift('AWR .300', -1, 21.9, 14.4, 60, 6); K.schrift('NR 0098', -1, 21.9, 15, 8, 3.4);
  buegel(K, [[78, -4, 4], [74, -20, 3.4], [64, -28, 3], [36, -29, 3], [22, -22, 3], [15, -8, 4]], 14, 3.2, O); abzug(K, 46, -1, 25, { b: 8, stoff: 'blank' }); K.platte(S, [[74, -2, 1], [79, -6, 1], [80, -24, 2], [73, -20, 2]], 12, { fase: 1 });
  stifte(K, [[-34, 8, 3.4, 'inbus'], [176, 14, 3.4, 'inbus'], [60, 7, 2.6], [36, 7, 2.6]], 42); K.lage({ x: 20, y: 38, v: 4, rx: 0.5 }, () => { K.platte(S, [[-4, -3, 1.5], [15, -2.4, 2], [15, 2.4, 2], [-4, 3, 1.5]], 4, { fase: 0.8 }); });
  K.mantel(A, [[-13, -6], [13, -6], [22.5, 4], [22.5, 27], [18, 32], [-18, 32], [-22.5, 27], [-22.5, 4]], 228, 470, 3.2, (i) => i === 2 || i === 6 ? schlitze(240, 460, 5, 33, 0.3, 0.65) : i === 1 || i === 7 ? schlitze(240, 460, 5, 33, 0.3, 0.7) : i === 0 ? schlitze(240, 390, 3, 33, 0.35, 0.65) : [], { ohne: [4], ...O }); K.strang(A, [[-14, -7, 1], [14, -7, 1], [23, 3, 1], [23, 28, 1], [18, 32, 1], [14, 30, 0.5], [14, 12, 6], [-14, 12, 6], [-14, 30, 0.5], [-18, 32, 1], [-23, 28, 1], [-23, 3, 1]], 466, 474, { fase: 1, ...O });
  // Kannelierter Lauf mit Mündungsbremse
  const l = [[214, 15], [262, 15], [280, 12.6], [300, 12.3], [301, 12.3], [330, 12.2], [740, 10.9], [760, 10.8], [762, 10.8], [784, 10.6], [785, 9]];
  K.dreh(S, l, { y, seg: 48, offen: true, glatt: 34, abrieb: 0.6, rf: (a, w, r) => a > 310 && a < 750 && Math.cos(w * 6) > 0.35 ? r - 1.9 * Math.min(1, (Math.cos(w * 6) - 0.35) * 2.4) : r }); K.gruppe('muendung', [0, 0, 0], () => muendungsbremse(K, y, 785, 862, 27, 25, 5.6, { kammern: 3 })); ring(K, 772, y, 10.7, rarityColor, 3);
  // Schaft hinten: Rückgrat, Wangenauflage, verstellbare Kappe
  K.strang(A, spiegel([[12, 6, 2], [18, 12, 2], [18, 32, 3], [12, 38, 3]]), -300, -68, { fase: 1.6, ...O }); K.platte(A, [[-190, 12, 2], [-316, 12, 1], [-316, -72, 6], [-296, -76, 6], [-268, -58, 8], [-226, -20, 14], [-186, 2, 8]], 27, { fase: 2.4, ...O, loecher: [[[-304, 0, 5], [-304, -50, 5], [-286, -52, 5], [-240, -10, 6], [-240, 0, 4]]] });
  K.platte('poly', [[-262, 44, 4], [-262, 62, 7], [-132, 62, 8], [-118, 50, 4], [-118, 44, 3]], 36, { fase: 6, ...O }); K.beid(s => { for (const v of [-232, -154]) K.bolzen('blank', s * 7, 40, v, 3.6, 20, 'y', { hell: 0.7 }); }); K.dreh(S, [[0, 8], [7, 8], [8, 7], [8, 0]], { x: 18, y: 24, v: -190, achse: 'x', seg: 36, rf: (a, w, r) => r > 7.5 ? r - (Math.floor(w / Math.PI * 12) % 2) * 0.7 : r });
  for (const q of [22, -38]) K.bolzen('blank', 0, q, -322, 4.4, 24, 'v', { hell: 0.7 }); K.platte(A, eck(-334, -328, -74, 44, 3), 30, { fase: 1, ...O }); K.platte('gummi', [[-352, 46, 6], [-356, -14, 30], [-352, -78, 6], [-334, -78, 1], [-334, 48, 1]], 38, { fase: 3.4 }); for (let i = 0; i < 9; i++) K.kasten('gummi', 0, 34 - i * 12, -353.6, 30, 4, 4, { fase: 1 });
  // Magazin
  K.gruppe('magazin', [0, -12, 124], () => { K.platte(S, [[84, 16, 2], [84, -58, 3], [164, -52, 3], [164, 16, 2]], 25, { fase: 1.4 }); K.beid(s => { for (let i = 0; i < 3; i++) K.platte(S, [[94 + i * 24, -46, 2], [104 + i * 24, -45, 2], [104 + i * 24, -18, 2], [94 + i * 24, -18, 2]], 1.4, { x: s * 12.6, fase: 0.6 }); }); K.platte('poly', [[80, -56, 3], [168, -50, 3], [168, -60, 4], [80, -67, 4]], 30, { fase: 1.8 }); K.dreh('messing', [[88, 0], [88, 6], [89, 6.6], [136, 6.2], [142, 4.2], [148, 4.1], [156, 2.6], [162, 0]], { y: 17, seg: 16 }); });
  zweibein(K, 428, -6, { l: 215, b: 26, spreiz: 4 });
  // Zielfernrohr: Mittelrohr 34 mm, Okular hinten, Objektiv vorn
  const a = 87, T = { y: a, seg: 44 };
  K.gruppe('optik', [0, 0, 0], () => {
  K.dreh(A, [[-92, 19.5], [-92, 21.6], [-90.5, 22.8], [-58, 22.8], [-57, 21.8], [-55, 21.8], [-54, 22.6], [-34, 22.6], [-20, 17], [26, 17], [200, 17], [226, 27], [228, 28.6], [296, 28.6], [297.5, 27.6], [297.5, 25.6], [240, 25]], { ...T, offen: true, rf: (q, w, r) => q > -54.5 && q < -33 && r > 22.5 ? r - (Math.floor(w / Math.PI * 11) % 2) * 0.9 : r });
  K.dreh(A, [[-70, 18.4], [-92, 19.5]], { ...T, offen: true, hell: 0.4 }); K.dreh('gummi', [[-99, 20.4], [-99, 23], [-97, 24.2], [-84, 23.6], [-83, 22]], { ...T, offen: true }); K.dreh('gummi', [[-83, 22], [-99, 20.4]], { ...T, offen: true });
  K.kasten('lack', 0, a + 22.8, -44, 1.6, 0.5, 8, { fase: 0.1 }); K.rohr(A, 64, 118, 19.6, 16, { ...T });
  const turm = (achse, h, r) => { K.dreh(A, [[15, 0], [15, r - 3], [21, r - 3], [21.4, r - 1], [23, r - 1], [23.6, r], [h, r], [h + 1, r - 1], [h + 1, 0]], { y: a, v: 91, achse, seg: 60, rf: (q, w, k) => k > r - 0.5 ? k - (Math.floor(w / Math.PI * 15) % 2) * 0.7 : k }); }; turm('y', 42, 14); turm('x', 38, 13); turm('-x', 34, 14.5);
  for (let i = 0; i < 9; i++) K.lage({ y: a + 22.3, v: 91, ry: (i - 4) * 0.3 }, () => K.kasten('lack', 0, 0, -13.05, 0.6, i % 4 ? 1.2 : 2, 0.4, { fase: 0 }));
  for (const v of [38, 160]) { K.strang(A, spiegel([[13, 55.6, 0.8], [13.6, 62, 0.8], [9.6, 67, 1.5], [9.6, a - 14, 0]]), v - 10, v + 10, { fase: 0.8 }); K.rohr(A, v - 10, v + 10, 21.6, 16.5, { ...T, fase: 0.8 }); K.beid(s => { K.kasten(A, s * 21.6, a, v, 7, 11, 20, { fase: 0.9 }); for (const q of [-5.5, 5.5]) K.schraube(s * 21.8, a + 5.4, v + q, 2.3, 'y', 'inbus', { h: 1.4 }); }); K.schraube(13.4, 59, v, 5, 'x', 'inbus', { h: 4 }); }
  K.glas(0, a, -72, 0, 0, { r: 18.6, farbe: 0x141a24, dicht: 0.93 }); K.glas(0, a, 286, 0, 0, { r: 25.4, farbe: 0x2a1c3a, dicht: 0.9 });
  });
  return K.fertig('AWR .300', { muzzle: m(0, y, 862), sight: m(0, a, -92), hand: m(0, 13, 300), breite: 0.045, auswurf: m(18, 38, 112), optik: 'fernrohr', verschluss: 'verschluss' });
}

// ---------- Holzschaft für die Flinten ----------
function holzschaft(K, { fisch = [-46, 26], kopf = 46, h0 = 46, y0 = 6, senkung = 0, hals = 15, farbe }) {
  const o = { farbe }, S = (v, oben, unten, b, w = 90) => ({ v, y: (oben + unten) / 2, b, t: oben - unten, w, e: 2.5 });
  const sch = [S(kopf, y0 + h0 / 2, y0 - h0 / 2, 40), S(kopf - 14, y0 + h0 / 2 - 2, y0 - h0 / 2 + 1, 40), S(20, hals, -25, 36, 86), S(-6, 11 + (hals - 15) * 0.35, -27, 33.5, 80), S(-30, 9.5, -31, 33.5, 77), S(-56, 10.5, -39, 36, 79), S(-84, 13 - senkung * 0.2, -48, 39, 83), S(-130, 13 - senkung * 0.4, -62, 42, 86), S(-210, 8 - senkung * 0.7, -84, 43, 88), S(-300, 2 - senkung, -109, 41, 90), S(-318, 1 - senkung, -114, 40, 90)];
  K.huelle('holz', sch, { ...o, n: 32, weich: 4, fase: 0.6, abrieb: 0.4 });
  const [f0, f1] = fisch, fs = linie(sch.map(c => [c.v, c.y, c.b, c.t, c.w]), 8).filter(c => c[0] > f0 && c[0] < f1); K.huelle('fisch', fs.map(c => ({ v: c[0], y: c[1], b: c[2] + 0.7, t: c[3] + 0.7, w: c[4], e: 2.5 })), { n: 32, fase: 0.3, form: q => { const g = 7 - (q.v - f0) * 0.03; if (q.y > g) { q.y = Math.min(q.y, g + 1.4); q.x *= 0.93; } } });
  K.huelle('gummi', [[-318, 0], [-322, 0], [-336, -1.4], [-340, -4]].map(([v, d]) => ({ v, y: -56.5 - senkung, b: 40 + d, t: 115 - senkung * 0 + d, w: 90, e: 2.6 })), { n: 32, fase: 1.4 }); K.huelle('lack', [[-316.6, 0.6], [-318.4, 0.6]].map(([v, d]) => ({ v, y: -56.4 - senkung, b: 40 + d, t: 115 + d, w: 90, e: 2.5 })), { n: 32, fase: 0.2, farbe: 0x15130f });
}

// ---------- Model 87 Repetierflinte ----------
export function buildFlintbuechse({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 36, S = 'stahl', H = { farbe: 0x47301f };
  holzschaft(K, { kopf: 47, h0: 50, y0: 13, senkung: 4, hals: 25, fisch: [-46, 12], ...H });
  // Gehäuse
  gehaeuse(K, S, [[12, -10, 3], [17.5, -5, 4], [17.5, 42, 6], [9.5, 55, 6]], 44, 238, [112, 188, 24, 43, 4], { enden: [2, 1] });
  K.gruppe('verschluss', [0, y, 150], () => { K.kasten('blank', 3, 34, 150, 14, 19.5, 84, { fase: 1.2, hell: 0.66 }); K.kasten(S, 10, 40, 174, 1.6, 4, 22, { fase: 0.4 }); });
  K.platte('loch', eck(120, 214, -10.5, -9.8, 0), 19, { fase: 0 }); K.platte('blank', [[122, -9.6, 0], [205, -9.6, 0], [212, -8, 0], [205, -11, 0.4], [122, -11, 0.4]], 15, { fase: 0.3, hell: 0.6 });
  K.platte(S, [[44, -4, 2], [44, -14, 3], [58, -17, 3], [112, -16, 3], [118, -10, 1], [118, -4, 1]], 20, { fase: 1.4 }); buegel(K, [[108, -13, 5], [105, -28, 4], [92, -38, 3.6], [72, -39, 3.6], [56, -32, 4], [50, -14, 6]], 13, 3.6, { stoff: S }); abzug(K, 74, -14, 23, { b: 8, stoff: 'blank' });
  K.bolzen(S, 0, -11, 100, 3.4, 25); K.bolzen('lack', 11.6, -11, 100, 3.5, 1.2, 'x', { farbe: 0xb03020, fase: 0 }); stifte(K, [[60, 0, 3], [104, 0, 3]], 35);
  K.schrift('MODEL 87', 1, 17.7, 2, 116, 6); K.schrift('KAL. 12/70', 1, 17.7, 2.6, 160, 3.4);
  // Lauf, Magazinrohr, Klemme
  K.dreh(S, [[236, 14.6], [252, 14.6], [262, 11.6], [712, 10.6], [712.6, 10]], { y, seg: 32, offen: true, abrieb: 0.6 }); K.rohr(S, 700, 716, 10.7, 9.2, { y, seg: 32, fase: 0.6 }); K.rohr('loch', 640, 714, 9.4, 9.2, { y, fase: 0 }); K.bolzen('loch', 0, y, 690, 9.2, 2, 'v', { fase: 0 });
  K.dreh(S, [[236, 13], [640, 13], [640, 14.4], [641, 15], [662, 15], [663.5, 13.6], [664, 6], [664, 0]], { y: 8, seg: 36, abrieb: 0.6, rf: (a, w, r) => a > 640 && a < 663 && r > 14 ? r - (Math.floor(w / Math.PI * 18) % 2) * 0.7 : r }); ring(K, 636, 8, 13.1, rarityColor, 2.6);
  K.strang(S, spiegel([[6, -9, 3], [15, -2, 6], [15, 14, 5], [8, 22, 3], [12.6, 30, 4], [12.6, 42, 5], [6, 49, 3]]), 612, 630, { fase: 1.2 }); K.beid(s => K.schraube(s * 8.6, 22, 621, 3.6, s > 0 ? 'x' : '-x', 'inbus', { h: 2 }));
  // Pumpe
  K.gruppe('pumpe', [0, 8, 420], () => {
    const p = (v, t) => ({ v, y: 5, b: t + 1, t, w: 90, e: 3 }), f = q => { if (q.y > 24) q.y = 24 + (q.y - 24) * 0.12; }; K.huelle('holz', [p(338, 40), p(346, 47), p(500, 47), p(510, 41)], { n: 32, fase: 2, form: f, ...H });
    for (let i = 0; i < 9; i++) K.huelle('holz', [p(359 + i * 15.4, 48.5), p(361 + i * 15.4, 50.4), p(366 + i * 15.4, 50.4), p(368 + i * 15.4, 48.5)], { n: 32, fase: 0.8, form: f, ...H });
    K.rohr(S, 330, 338, 17, 13.3, { y: 8, seg: 32 }); K.rohr(S, 510, 516, 17, 13.3, { y: 8, seg: 32 }); K.beid(s => K.kasten(S, s * 14.6, 12, 285, 2.2, 8, 110, { fase: 0.5, hell: 1.4 }));
  });
  // Lochkimme und Kornsattel mit Tritiumpunkt
  K.schiene(50, 108, 61, { fuss: 7, stoff: S }); K.gruppe('optik', [0, 0, 0], () => { K.kasten(S, 0, 63, 66, 22, 5, 20, { fase: 0.8 }); K.beid(s => K.platte(S, [[57, 64, 1], [76, 64, 1], [72, 80, 2], [61, 82, 2]], 2.6, { x: s * 10.4, fase: 0.7 })); K.strang(S, spiegel([[4, 65, 0.5], [4, 67, 1], [7.4, 71, 2.5], [7.4, 81, 3.5], [3.4, 83.6, 2]]), 64.5, 67.5, { fase: 0.6, loecher: [kreis(0, 76, 5.2, 26)] }); });
  K.strang(S, spiegel([[12.8, 34, 4], [12.8, 42, 4], [7, 49, 3]]), 672, 694, { fase: 1 }); K.platte(S, [[673, 46, 1], [693, 46, 1], [690, 66, 1], [684, 76, 0.4], [681.5, 76, 0.4]], 2.4, { fase: 0.4 }); K.beid(s => K.platte(S, [[674, 47, 1], [692, 47, 1], [690, 80, 3], [680, 80, 3]], 1.8, { x: s * 6.6, fase: 0.5 })); K.bolzen('glut', 0, 73.6, 681.4, 0.8, 0.5, 'v', { fase: 0, farbe: TRITIUM, hell: 0.6 });
  // Patronenhalter links
  K.platte('poly', eck(76, 226, 4, 34, 3), 4, { x: -19.6, fase: 1.2 }); for (let i = 0; i < 6; i++) { const v = 88 + i * 25; K.dreh('lack', [[-14, 0], [-14, 9.4], [-13, 10.1], [38, 10.1], [40, 9], [40, 0]], { x: -32, y: 8, v, achse: 'y', seg: 20, farbe: 0x7d1f18, hell: 0.55, kante: 0 }); K.dreh('messing', [[-27, 0], [-27, 10.4], [-26.4, 11.2], [-25, 11.2], [-24.6, 10.3], [-12, 10.3], [-11.6, 9.8]], { x: -32, y: 8, v, achse: 'y', seg: 20, offen: true }); K.bolzen('kupfer', -32, -19.2, v, 3, 0.8, 'y', { fase: 0.2 }); for (const h of [10, 28]) K.dreh('gummi', [[h - 4, 10], [h - 4, 11.6], [h + 4, 11.6], [h + 4, 10]], { x: -32, y: 0, v, achse: 'y', seg: 20, zu: true }); }
  return K.fertig('Model 87 Pumpgun', { muzzle: m(0, y, 716), sight: m(0, 76, 66), hand: m(0, 5, 422), breite: 0.05, auswurf: m(18, 34, 150), pumpe: 'pumpe', verschluss: 'verschluss' });
}

// ---------- SxS 12 Doppelflinte ----------
export function buildDoppelzorn({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 26, B = 'brueniert', G = 'edel', g = { hell: 0.62 }; holzschaft(K, { kopf: 44, h0: 48, y0: 5, senkung: 8 });
  // Baskül mit Stoßboden, Gravurlinien und Verschlusshebel
  K.platte(G, [[36, 28, 2], [36, -16, 4], [60, -20, 4], [104, -18, 6], [118, -8, 7], [118, 4, 3], [112, 11, 1], [62, 11, 0.5], [62, 26, 1]], 45, { fase: 3.4, ...g });
  K.strang(G, spiegel([[20, -2, 4], [27, 8, 5], [27, 30, 9], [14, 41, 8], [3, 40, 3]]), 44, 61.5, { enden: [4, 0.6], ...g }); K.beid(s => { K.dreh(G, [[0, 11.4], [0.8, 11.2], [1, 0]], { x: s * 13.4, y, v: 61, achse: 'v', seg: 26, offen: true, hell: 0.8 }); K.bolzen('loch', s * 13.4, y, 61.9, 1.4, 0.5, 'v');
    const L = (p) => K.draht(B, p.map(([v, h]) => [s * 22.5, h, v]), 0.35, { seg: 5, k: p.length * 5, hell: 0.5 }); L([[42, -11], [60, -15], [100, -13], [111, -5], [110, 5], [62, 7], [42, 18], [42, -11]]); for (let i = 0; i < 4; i++) L([[52 + i * 13, -8], [58 + i * 13, -2], [54 + i * 13, 3], [50 + i * 13, -1], [54 + i * 13, -4], [60 + i * 13, 2], [66 + i * 13, -6]]); K.dreh(G, [[0, 6.4], [1, 5.8], [1, 0]], { x: s * 22.4, y: -3, v: 104, achse: s > 0 ? 'x' : '-x', seg: 24, ...g }); K.schraube(s * 23.2, -3, 104, 3.6, s > 0 ? 'x' : '-x', 'schlitz', { h: 0.6 }); K.schraube(s * 22.4, 8, 50, 2.6, s > 0 ? 'x' : '-x', 'schlitz', { h: 0.5 }); });
  K.platte(B, [[-26, 11, 2], [46, 27, 1], [46, 31, 2], [-26, 14, 2]], 12, { fase: 1.4 }); K.lage({ y: 31.5, v: 40, rx: 0.2 }, () => { K.bolzen(B, 0, 0, 4, 8, 9, 'y', { fase: 1.6 }); K.platte(B, [[-38, 0, 2], [-30, 5, 2], [4, 3, 1], [4, -2, 1], [-26, -1, 2]], 9, { fase: 1.8 }); }); K.kasten(B, 0, 18, -5, 8, 5, 15, { fase: 1.4 }); for (let i = 0; i < 4; i++) K.kasten(B, 0, 20.8, -9 + i * 2.6, 7, 0.9, 1.2, { fase: 0.2 });
  buegel(K, [[78, -17, 5], [74, -32, 3.6], [62, -42, 3], [34, -43, 3], [14, -37, 3], [4, -26, 3], [-26, -30, 2.6], [-44, -38, 2.4]], 12, 3, { stoff: B }); abzug(K, 34, -17, 21, { b: 6, stoff: 'blank' }); abzug(K, 56, -18, 21, { b: 6, stoff: 'blank' });
  K.gruppe('laeufe', [0, -3, 104], () => {
    K.beid(s => K.lage({ x: s * 13.4, v: 62, ry: s * 0.0036 }, () => { const w = [[0, 9.6], [0, 13], [0.6, 13.6], [60, 13.4], [120, 12], [300, 11], [676, 10.6], [677.4, 9.8], [677.4, 9.2]]; K.dreh(B, [...w, [672, 9.2], [70, 9.6]], { y, seg: 36, zu: true, abrieb: 0.5 }); K.dreh('loch', [[677, 9.25], [560, 9.2], [560, 0]], { y, seg: 24, offen: true, glatt: 60 });
      K.dreh('messing', [[1.4, 0], [1.4, 2.4], [0.6, 2.5], [0.6, 10], [1.6, 10.8], [3, 10.8]], { y, seg: 24, offen: true }); K.bolzen('kupfer', 0, y, 1.6, 2.3, 0.5, 'v', { fase: 0.1 }); }));
    K.platte(B, [[62, 4, 1], [116, 4, 2], [120, 14, 2], [120, 22, 1], [62, 22, 1]], 34, { fase: 2 }); K.platte(G, [[72, 6, 1], [92, 6, 1], [90, -9, 3], [76, -9, 3]], 9, { fase: 0.8, ...g });
    K.platte(B, [[62, 28, 0], [738, 30, 0], [738, 40.6, 0.6], [62, 42, 0.6]], 8, { fase: 0.6 }); for (let i = 0; i < 66; i++) K.kasten(B, 0, 42 - i * 10 * 0.00207 + 0.1, 68 + i * 10, 6.4, 0.7, 1.1, { fase: 0.2 }); K.platte(B, [[110, 13, 0], [738, 17, 0], [738, 23, 0], [110, 23, 0]], 9, { fase: 0.5 });
    K.dreh('messing', [[-2, 1.2], [0.4, 1.3], [1.6, 2], [2.8, 1.9], [4, 1], [4.3, 0]], { y: 40.6, v: 733, achse: 'y', seg: 16, kante: 0 }); K.beid(s => K.rohr('lack', 727, 728.6, 11.1, 10, { x: s * 11.2, y, farbe: rarityColor, hell: 0.5, seg: 32, fase: 0.2 }));
    // Vorderschaft aus Nussholz
    const p = (v, u, b, o = 20) => ({ v, y: (o + u) / 2, b, t: o - u, w: 90, e: 2.7 }), f = q => { if (q.y > 15) q.y = 15 + (q.y - 15) * 0.4; }; K.huelle('holz', [p(119, -14, 46), p(150, -15, 48), p(230, -13, 47), p(300, -7, 44), p(326, 2, 38), p(334, 9, 28)], { n: 32, weich: 3, fase: 0.8, form: f }); K.huelle('fisch', [p(150, -15.4, 48.8), p(230, -13.4, 47.8), p(284, -9, 45.6)], { n: 32, weich: 3, fase: 0.3, form: q => { if (q.y > 8) { q.y = 8 + (q.y - 8) * 0.1; q.x *= 0.96; } } }); K.dreh(B, [[0, 6], [1.2, 5.4], [1.4, 0]], { y: -14.6, v: 190, achse: '-y', seg: 20 }); K.platte(B, eck(118, 124, -13, 14, 3), 44, { fase: 2 });
  });
  return K.fertig('SxS 12 Doppelflinte', { muzzle: m(0, y, 740), sight: m(0, 45.4, 64), hand: m(0, 6, 220), breite: 0.048, auswurf: m(10, 34, 58), laeufe: 'laeufe' });
}

// ---------- .44 Revolver ----------
export function buildDonnerhahn({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 36, E = 'edel', ym = 21.6;
  // Griff aus Gummi mit Fingermulden
  const gr = [[3, 6, 19.5, 36, -8], [0, -8, 25, 40, -14], [-6, -24, 30, 38, -20], [-13, -42, 32, 41, -22], [-21, -58, 32, 40, -22], [-29, -74, 33, 44, -20], [-35, -90, 34, 47, -16], [-38, -100, 33, 46, -12]].map(([v, h, b, t, w]) => ({ v, y: h, b, t, w, e: 2.6 }));
  K.huelle('gummi', gr, { n: 28, weich: 4, fase: 2 }); K.huelle('griff', gr.slice(1, 7).map(c => ({ ...c, b: c.b + 0.8, t: c.t - 7 })), { n: 28, weich: 4, fase: 0.4 }); K.beid(s => { K.dreh('messing', [[-1, 5.4], [0.6, 5.4], [1.2, 4.8], [1.2, 0]], { x: s * 15.4, y: -30, v: -8, achse: s > 0 ? 'x' : '-x', seg: 24, hell: 0.8 }); }); K.schraube(16.6, -84, -32, 3, 'x', 'schlitz', { stoff: E });
  // Rahmen mit Trommelfenster
  K.platte(E, [[-20, 27, 5], [-10, 44, 7], [4, 50.6, 3], [90, 50.6, 1], [90, 10, 2], [84, -8, 6], [60, -13, 6], [22, -12, 5], [6, -14, 6], [-16, -2, 8], [-26, 12, 6]], 17, { fase: 2, loecher: [eck(27.5, 75.5, -2.6, 45, 2.4)] });
  K.strang(E, [...Array.from({ length: 15 }, (_, i) => { const a = -1.2 + i / 14 * (Math.PI + 1.6); return [Math.cos(a) * 21.5, ym + Math.sin(a) * 21.5]; }), [-17, ym - 10]], 14, 27.5, { fase: 1.6, glatt: 40 });
  K.platte(E, [[-14, 28, 4], [-4, 38, 4], [22, 38, 2], [24, 0, 3], [4, -8, 5], [-12, 0, 5]], 18.4, { fase: 0.5 }); K.beid(s => { for (const [v, h] of [[-6, 6], [14, -6], [4, 32]]) K.schraube(s * 9, h, v, 2.6, s > 0 ? 'x' : '-x', 'schlitz', { h: 0.6, stoff: E }); }); taste(K, -1, 9.6, 26, 8, 9, 14, { stoff: E, d: 3.6, rillen: 4 });
  buegel(K, [[80, -8, 6], [79, -24, 4], [70, -36, 3.4], [48, -39, 3.2], [28, -34, 3.4], [17, -20, 5], [14, -10, 7]], 12, 3.4, { stoff: E }); abzug(K, 46, -8, 25, { b: 9, stoff: E });
  // Hahn mit geriffeltem Sporn
  K.platte('stahl', [[-22, 24, 3], [-6, 22, 3], [2, 44, 2], [-6, 47, 2], [-16, 46, 3], [-32, 53, 2.5], [-35, 49, 2.5], [-20, 38, 5]], 8, { fase: 1 }); for (let i = 0; i < 4; i++) K.kasten('stahl', 0, 52.6 - i * 1.5, -31 + i * 3.4, 9.6, 1.2, 1.3, { fase: 0.3 });
  // Lauf mit Laufschiene und Ausstoßergehäuse
  const lk = Array.from({ length: 6 }, (_, i) => { const a = -0.75 + i * 0.3; return [Math.cos(a) * 11.8, y + Math.sin(a) * 11.8]; }); K.strang(E, spiegel([[5, 11, 3], [8.4, 15, 3], [8.4, 24, 2], ...lk, [5.2, 48, 1], [5.2, 53, 0.8]]), 88, 246, { fase: 1.4, glatt: 40, loecher: [kreis(0, y, 5.6, 22)] }); K.rohr('loch', 180, 244, 5.65, 5.55, { y, fase: 0 }); K.bolzen('loch', 0, y, 180, 5.6, 1, 'v', { fase: 0 }); K.rohr(E, 84, 247, 7.6, 5.6, { y, fase: 0.6 });
  for (let i = 0; i < 5; i++) K.beid(s => K.platte('loch', eck(112 + i * 25, 130 + i * 25, 48.4, 51, 1.2), 0.5, { x: s * 5.1, fase: 0 })); K.bolzen('stahl', 0, 18, 88, 3.4, 8, 'v'); K.beid(s => K.strang('loch', eck(s * 8.3 - 0.4, s * 8.3 + 0.4, 17, 22, 1), 104, 200, { fase: 0 }));
  K.schrift('.44 MAGNUM', -1, 12.05, y - 2.6, 206, 5.4, { hell: 0.03, farbe: 0xffffff }); K.schrift('LANDWEHR - NR 7731', 1, 11.95, y - 2, 118, 4, { hell: 0.03, farbe: 0xffffff }); K.rohr('lack', 240, 241.6, 12, 11.4, { y, farbe: rarityColor, hell: 0.5, fase: 0.1, seg: 36 });
  // Visierung
  K.platte('stahl', [[232, 52, 0], [244, 52, 0], [243, 60, 0.5], [240, 62, 0.4]], 3.2, { fase: 0.5 }); K.platte('lack', [[233.2, 54, 0], [241.6, 54, 0], [240.4, 61.2, 0], [239.4, 61.2, 0]], 2.4, { fase: 0.1, farbe: 0xc03a18 }); K.platte('stahl', [[-4, 50, 0.5], [26, 50, 0.5], [24, 54, 1], [4, 55, 1]], 10, { fase: 0.7 });
  K.strang('stahl', [[-8, 52, 0.5], [8, 52, 0.5], [7.4, 62, 0.6], [2, 62, 0.2], [2, 58, 0.2], [-2, 58, 0.2], [-2, 62, 0.2], [-7.4, 62, 0.6]], -4, 1, { fase: 0.5 }); K.strang('lack', [[2.05, 57.4], [3, 57.4], [3, 61.4], [2.05, 61.4]], -4.12, -3.9, { fase: 0 }); K.strang('lack', [[-3, 57.4], [-2.05, 57.4], [-2.05, 61.4], [-3, 61.4]], -4.12, -3.9, { fase: 0 }); K.strang('lack', [[-3, 56.6], [3, 56.6], [3, 57.5], [-3, 57.5]], -4.12, -3.9, { fase: 0 });
  // Trommel mit sechs Kammern
  K.gruppe('trommel', [0, ym, 52], () => {
    const R = 22, kam = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 3; return [Math.cos(a) * 14.4, ym + Math.sin(a) * 14.4]; }), loch = kam.map(([a, b]) => kreis(a, b, 5.7, 16));
    const nut = Array.from({ length: 96 }, (_, i) => { const w = i / 96 * Math.PI * 2, d = Math.cos((w - Math.PI / 2 - Math.PI / 6) * 6), r = d > 0.2 ? R - 3.4 * Math.sqrt((d - 0.2) / 0.8) : R; return [Math.cos(w) * r, ym + Math.sin(w) * r]; });
    K.strang(E, kreis(0, ym, R, 64), 30.5, 44, { fase: 0.8, loecher: loch, glatt: 34 }); K.strang(E, nut, 44, 73.5, { enden: [0, 1.2], loecher: loch, glatt: 40 }); K.dreh(E, [[73, 6], [75, 6], [75, 0]], { y: ym, seg: 20 });
    for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3 + 0.2; K.lage({ x: Math.cos(w) * R, y: ym + Math.sin(w) * R, v: 36, rz: w }, () => K.kasten('loch', 0, 0, 0, 0.5, 3.4, 5, { fase: 0 })); }
    kam.forEach(([x, q]) => { K.dreh('messing', [[28.8, 0], [28.8, 2.3], [28.4, 2.4], [28.4, 5.6], [29, 6.4], [30, 6.4], [30.6, 5.6], [40, 5.5]], { x, y: q, seg: 18, offen: true }); K.bolzen('kupfer', x, q, 28.8, 2.2, 0.5, 'v', { fase: 0.1 }); K.dreh('kupfer', [[56, 5.5], [64, 5.2], [69, 3.4], [69, 0]], { x, y: q, seg: 16, offen: true, hell: 0.7 }); }); K.bolzen('stahl', 0, ym, 29, 4.4, 3, 'v');
  });
  return K.fertig('.44 Magnum', { muzzle: m(0, y, 247), sight: m(0, 62, -2), hand: m(-6, -38, 6), breite: 0.034, auswurf: m(16, 24, 30), hand2: 'pistole', trommel: 'trommel' });
}

// ---------- XM-E1 Energiegewehr ----------
export function buildSternbrecher({ toon, rarityColor = 0xb0b0b0 }) {
  const K = werkbank({ toon }), y = 46, A = 'alu', P = 'poly', S = 'stahl', C = { farbe: 0x5c6063 }, LICHT = 0x3fc6e8;
  pistolengriff(K, { v0: -3, y0: 2, l: 100, w: 19, b: 29, t: 45 });
  K.platte(A, [[-120, 26, 1], [-120, 10, 5], [-92, 0, 6], [-24, 0, 3], [-18, -4, 1], [15, -4, 1], [20, 1, 2], [66, 1, 1], [68, -24, 3], [142, -20, 3], [146, 4, 5], [176, 12, 4], [176, 26, 1]], 29, { fase: 1.6 });
  buegel(K, [[70, -2, 4], [66, -20, 3.4], [56, -28, 3], [32, -28, 3], [18, -20, 3], [12, -6, 4]], 14, 3.4); abzug(K, 43, 0, 25, { b: 8, farbe: 0x6a6d70 }); stifte(K, [[-104, 17, 3.4, 'inbus'], [164, 19, 3.4, 'inbus'], [38, 9, 2.4], [16, 12, 2.4]], 29); wahlhebel(K, -8, 13, 14.5, { w: 24 }); taste(K, 1, 14.4, 12, 60, 12, 10);
  // Oberteil: gefräster Block mit Wartungsklappen
  K.strang(A, spiegel([[14.5, 26.6, 1], [22, 33, 2], [22, 58, 3], [13, 69, 2], [9, 70, 0]]), -122, 178, { fase: 1.6, ...C }); K.schiene(-118, 176, 78, { fuss: 9 });
  K.beid(s => { K.platte(A, [[-108, 34, 2], [-8, 34, 2], [2, 44, 2], [2, 57, 2], [-108, 57, 2]], 2, { x: s * 22, fase: 0.8, ...C }); K.platte(A, [[16, 34, 2], [166, 34, 2], [166, 57, 2], [26, 57, 2], [16, 47, 2]], 2, { x: s * 22, fase: 0.8, hell: 0.8, ...C }); for (const [v, h] of [[-103, 38], [-103, 53], [-3, 53], [-14, 38], [161, 38], [161, 53], [31, 53], [21, 38]]) K.schraube(s * 23, h, v, 2, s > 0 ? 'x' : '-x', 'inbus', { h: 0.5 });
    for (let i = 0; i < 9; i++) K.platte('loch', [[52 + i * 11, 37.5, 1.5], [56 + i * 11, 37.5, 1.5], [62 + i * 11, 53.5, 1.5], [58 + i * 11, 53.5, 1.5]], 0.6, { x: s * 22.95, fase: 0 }); });
  K.schrift('XM-E1', 1, 23.1, 44.5, -96, 7.4); K.schrift('PROTOTYP 04', 1, 23.1, 38, -96, 3.4); K.schrift('ACHTUNG HOCHSPANNUNG', -1, 23.1, 37.6, -8, 3, { farbe: 0xd8a020, hell: 0.6 });
  // Ladestandsanzeige links, zum Schützen geneigt
  K.lage({ x: -20.5, y: 63, v: -66, rz: 0.62 }, () => { K.kasten(P, 0, 1.4, 0, 15, 5, 40, { fase: 1.2 }); K.kasten('loch', 0, 4, 0, 11, 0.4, 34, { fase: 0 }); for (let i = 0; i < 6; i++) K.kasten('glut', 1.6, 4.3, -13 + i * 5, 5, 0.3, 3, { fase: 0, farbe: LICHT, hell: i < 5 ? 0.16 : 0.03 }); K.kasten('glut', -3.4, 4.3, -1, 1.2, 0.3, 28, { fase: 0, farbe: LICHT, hell: 0.06 }); });
  // Beschleuniger: Keramikrohr mit Kupferspulen, sichtbar hinter offenem Rahmen
  K.dreh('lack', [[176, 9], [470, 9]], { y, seg: 28, offen: true, farbe: 0x8d887b, hell: 0.4 });
  for (let i = 0; i < 6; i++) { const v = 200 + i * 40; K.dreh('kupfer', Array.from({ length: 15 }, (_, k) => [v - 11 + k * 1.571, 16.2 + (k % 2 ? 1.1 : 0)]), { y, seg: 24, offen: true, glatt: 75, kante: 0 }); for (const q of [-13.4, 11.2]) K.dreh(P, [[v + q, 9], [v + q, 18.2], [v + q + 0.6, 18.8], [v + q + 1.8, 18.8], [v + q + 2.4, 18.2], [v + q + 2.4, 9]], { y, seg: 24, farbe: 0x1b1b1d }); K.rohr('glut', v + 18.4, v + 21, 11, 9, { y, seg: 28, fase: 0.3, farbe: LICHT, hell: 0.3 }); }
  K.mantel(A, achteck(26, 16, 71, 11, 11), 182, 440, 3.2, (i) => i === 2 || i === 6 ? schlitze(182, 440, 6, 32, 0.12, 0.88, 4) : i === 1 || i === 7 ? schlitze(182, 440, 6, 30, 0.25, 0.75, 3) : i === 3 || i === 5 ? schlitze(182, 440, 6, 30, 0.25, 0.75, 3) : [], C); K.strang(A, spiegel([[16, 13, 1.5], [29, 26, 1.5], [29, 61, 1.5], [16, 74, 1.5]]), 176, 186, { fase: 1.4 }); K.schiene(178, 440, 78, { fuss: 8 });
  K.huelle(P, [[190, 30], [200, 34], [400, 34], [424, 28]].map(([v, t]) => ({ v, y: 13, b: t + 12, t: t - 8, w: 90, e: 4 })), { n: 28, fase: 2 }); K.huelle('griff', [[214, 34], [390, 34]].map(([v, t]) => ({ v, y: 12.4, b: t + 13, t: t - 7.6, w: 90, e: 4 })), { n: 28, fase: 0.6 });
  // Kühlrippen und Mündung mit vier Elektroden
  K.strang(A, spiegel([[16, 13, 1.5], [29, 26, 1.5], [29, 61, 1.5], [16, 74, 1.5]]), 436, 446, { fase: 1.4, loecher: [kreis(0, y, 12, 24)] }); K.dreh(S, [[444, 13], [556, 12]], { y, seg: 28, offen: true });
  for (let i = 0; i < 13; i++) K.strang(A, achteck(23 - i * 0.35, y - 23 + i * 0.35, y + 23 - i * 0.35, 10), 451 + i * 7, 453.6 + i * 7, { fase: 0.6, hell: 1.5, ...C }); for (const [x, q] of [[17, 14], [-17, 14], [17, -14], [-17, -14]]) K.bolzen('blank', x * 0.85, y + q * 0.85, 495, 1.8, 100, 'v', { hell: 0.7 });
  K.strang(S, achteck(19, y - 19, y + 19, 8).map(q => [...q, 1.4]), 546, 556, { fase: 1.2, loecher: [kreis(0, y, 9, 24)] }); for (let i = 0; i < 4; i++) K.lage({ y, rz: Math.PI / 4 + i * Math.PI / 2 }, () => K.platte(S, [[552, 11, 0], [552, 19, 1], [590, 17, 2], [604, 12, 2], [604, 9, 1], [590, 10.4, 1]], 8, { fase: 1.2 }));
  K.rohr('glut', 557, 560, 9.6, 7.2, { y, seg: 28, fase: 0.4, farbe: LICHT, hell: 0.35 }); K.bolzen('loch', 0, y, 556, 9, 2, 'v', { fase: 0 }); K.dreh('lack', [[540, 13], [540, 14.2], [543, 14.2], [543, 13]], { y, farbe: rarityColor, hell: 0.5, zu: true, seg: 28 });
  // Kabel und Kondensatoren
  K.draht('gummi', [[-20, 30, 150], [-29, 26, 172], [-31, 22, 210], [-29, 20, 260], [-24, 20, 290]], 3.2, { k: 28 }); K.draht('gummi', [[-18, 24, 156], [-26, 18, 178], [-28, 14, 214], [-26, 13, 250], [-22, 14, 276]], 2.6, { k: 28, farbe: 0x5a2015 }); K.beid(s => K.rohr(S, 0, 7, 5, 3, { x: s * 23, y: 30, v: 146, seg: 16 }));
  // Schulterstütze
  stuetzrohr(K, -250, -120, 44, 15); K.strang(P, spiegel([[13, 22, 5], [20, 30, 5], [20, 54, 7], [12, 64, 5]]), -306, -170, { fase: 2 }); K.platte(P, [[-304, 28, 1], [-304, -56, 6], [-284, -58, 6], [-262, -42, 8], [-236, -10, 10], [-180, 16, 8], [-172, 28, 1]], 27, { fase: 2.4, loecher: [[[-290, 14, 5], [-290, -34, 5], [-274, -34, 6], [-246, 2, 6], [-222, 14, 5]]] }); K.platte('gummi', [[-318, 63, 5], [-322, 0, 25], [-318, -60, 6], [-303, -60, 1], [-303, 64, 1]], 38, { fase: 3 }); for (let i = 0; i < 9; i++) K.kasten('gummi', 0, 50 - i * 12, -319, 32, 4, 4, { fase: 1 });
  K.beid(s => { for (let i = 0; i < 3; i++) K.bolzen('loch', s * 20.1, 42, -206 - i * 26, 4, 0.8, 'x', { fase: 0 }); });
  // Energiezelle
  K.gruppe('magazin', [0, -22, 106], () => { K.platte(P, [[76, 16, 2], [78, -96, 4], [140, -92, 4], [138, 16, 2]], 27, { fase: 2 }); K.beid(s => { K.platte(A, [[84, -84, 3], [133, -81, 3], [131, -30, 3], [84, -30, 3]], 2, { x: s * 14, fase: 0.8, ...C }); K.platte('glut', [[90, -76, 1.4], [93, -76, 1.4], [93, -36, 1.4], [90, -36, 1.4]], 0.6, { x: s * 15, fase: 0.1, farbe: LICHT, hell: 0.28 }); for (let i = 0; i < 5; i++) K.kasten('loch', s * 15, -40 - i * 8, 113, 0.5, 3, 28, { fase: 0 }); }); K.platte('gummi', [[73, -94, 3], [145, -89.6, 3], [145, -100, 4], [73, -105, 4]], 31, { fase: 2 }); K.beid(s => K.kasten('kupfer', s * 6, 16.4, 106, 4, 1.4, 34, { fase: 0.4 })); K.schrift('ZELLE 40', 1, 14.1, -25, 88, 4.4, { hell: 0.5 }); });
  klappvisier(K, 424, 78, { vorn: true }); let a; K.gruppe('optik', [0, 0, 0], () => { a = rotpunkt(K, { v: 56, y: 78, h: 38, b: 35, hoch: 28, l: 60, haube: 26, art: 1 }); });
  return K.fertig('XM-E1 Energiegewehr', { muzzle: m(0, y, 604), sight: m(0, a, 28), hand: m(0, 20, 300), breite: 0.05, auswurf: m(23, 44, 100), optik: 'rotpunkt' });
}
