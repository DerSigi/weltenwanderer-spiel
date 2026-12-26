// Die gezeichnete Reisekarte: Küsten, Gebirge, Wälder und Routen als SVG. Alles wird gerechnet, es gibt kein Bild dazu.
// Land entsteht dort, wo Welten liegen (ort in welten.js, Prozent der Karte): Eine neue Welt bekommt also von selbst Land unter die Füße.
// Benutzt von kartenwahl.js. Ohne three.js, läuft auch in Node.
import { WELTEN } from './welten.js';

const B = 1000, H = 600, R = 10, NX = B / R, NY = H / R;
const zufall = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rausch = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, w = (a, b) => zufall(a * 57.3 + b * 131.9), u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (w(i, j) * (1 - u) + w(i + 1, j) * u) * (1 - v) + (w(i, j + 1) * (1 - u) + w(i + 1, j + 1) * u) * v; };
/** Zusätzliches Land [x, y, Radius] in Prozent, damit die Kontinente zusammenwachsen */
const LAND = [[12, 40, 11], [17, 30, 9], [21, 66, 6], [48, 34, 13], [57, 44, 11], [66, 40, 11], [74, 32, 9], [60, 66, 10], [66, 84, 10], [72, 62, 7], [36, 72, 7], [84, 72, 5], [90, 58, 4], [87, 33, 4], [30, 8, 4]];
let fertig = null;

function hoehe(x, y) { // > 0,5 = Land
  let h = 0; for (const [lx, ly, r] of LAND) h += Math.exp(-(((x / 10 - lx) ** 2) + ((y / 6 - ly) * 0.62) ** 2) / (r * r * 0.62));
  for (const w of Object.values(WELTEN)) if (w !== WELTEN.zufall) h += 0.75 * Math.exp(-(((x / 10 - w.ort[0]) ** 2) + ((y / 6 - w.ort[1]) * 0.62) ** 2) / 11);
  const rand = Math.min(x, B - x, y * 1.2, (H - y) * 1.2) / 60; return h + (rausch(x / 46, y / 46) - 0.5) * 0.62 + (rausch(x / 17, y / 17) - 0.5) * 0.24 - Math.max(0, 1 - rand) * 1.2;
}
/** Höhenlinie als geschlossene Wege (Marching Squares, Strecken zu Ketten verbunden und geglättet) */
function linie(feld, s) {
  const ende = new Map(), f = (i, j) => feld[j * (NX + 1) + i], k = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1), zw = (a, b, va, vb) => { const t = (s - va) / (vb - va); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const e = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = e.map(q => f(...q)), p = e.map(q => [q[0] * R, q[1] * R]), an = v.map(q => q > s), schnitt = [];
    for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; if (an[n] !== an[m]) schnitt.push([zw(p[n], p[m], v[n], v[m]), an[n]]); }
    for (let n = 0; n < schnitt.length; n++) if (schnitt[n][1]) { const z = schnitt[(n + 1) % schnitt.length]; ende.set(k(schnitt[n][0]), [schnitt[n][0], z[0]]); } // Land liegt immer auf derselben Seite
  }
  let d = '';
  while (ende.size) {
    const [start, [p0]] = ende.entries().next().value, kette = [p0]; let q = ende.get(start)[1]; ende.delete(start);
    while (ende.has(k(q))) { kette.push(q); const n = ende.get(k(q)); ende.delete(k(q)); q = n[1]; }
    if (kette.length < 7) continue; const m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
    d += `M${m(kette.at(-1), kette[0])}` + kette.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m(p, kette[(i + 1) % kette.length])}`).join('') + 'Z';
  }
  return d;
}
const berg = (x, y, g) => `<path class="papier" d="M${x - 11 * g} ${y}l${7 * g} ${-13 * g} ${3 * g} ${4 * g} ${3 * g} ${-7 * g} ${9 * g} ${16 * g}z"/><path d="M${x - 11 * g} ${y}l${7 * g} ${-13 * g} ${3 * g} ${4 * g} ${3 * g} ${-7 * g} ${9 * g} ${16 * g}M${x + 2 * g} ${y - 14 * g}l${1.5 * g} ${6 * g}-${2 * g} ${3 * g}M${x - 4 * g} ${y - 12 * g}l1 ${5 * g}"/>`;
const baum = (x, y, g) => `<path d="M${x} ${y}v${-4 * g}M${x - 3.4 * g} ${y - 3.5 * g}l${3.4 * g} ${-8 * g} ${3.4 * g} ${8 * g}z"/>`;
const welle = (x, y) => `<path d="M${x} ${y}q4-4 8 0t8 0"/>`;

/** Zeichnung der Karte, viewBox 0 0 1000 600. Wird einmal gerechnet (etwa 10 ms) */
export function kartenZeichnung() {
  if (fertig) return fertig;
  const feld = new Float32Array((NX + 1) * (NY + 1)); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) feld[j * (NX + 1) + i] = hoehe(i * R, j * R);
  const weltNah = (x, y, d) => Object.values(WELTEN).some(w => Math.hypot(x - w.ort[0] * 10, (y - w.ort[1] * 6 - 8) * 1.1) < d), kueste = linie(feld, 0.5);
  const zeichen = [], frei = (x, y, d) => !zeichen.some(z => Math.hypot(z[0] - x, z[1] - y) < d); let berge = '', baeume = '', wellen = '';
  for (let n = 0; n < 900; n++) {
    const x = 20 + zufall(n * 3.1) * (B - 40), y = 20 + zufall(n * 7.7 + 4) * (H - 40), h = hoehe(x, y), rau = rausch(x / 120 + 9, y / 120 + 3); if (weltNah(x, y, 46)) continue;
    if (h > 0.95 && rau > 0.55 && frei(x, y, 21)) { zeichen.push([x, y]); berge += berg(x, y, 0.8 + zufall(n) * 0.6); }
    else if (h > 0.66 && rau < 0.5 && frei(x, y, 11)) { zeichen.push([x, y]); baeume += baum(x, y, 0.8 + zufall(n) * 0.4); }
    else if (h < -0.05 && n % 4 === 0 && frei(x, y, 54)) { zeichen.push([x, y]); wellen += welle(x, y); }
  }
  let netz = ''; for (let x = 100; x < B; x += 100) netz += `M${x} 14V${H - 14}`; for (let y = 100; y < H; y += 100) netz += `M14 ${y}H${B - 14}`;
  const rose = `<g transform="translate(905 515)">${[0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M0-46L8-8 0 0z" class="voll"/><path transform="rotate(${a})" d="M0-46L-8-8 0 0z"/>`).join('')}${[45, 135, 225, 315].map(a => `<path transform="rotate(${a})" d="M0-28L5-7 0 0-5-7z"/>`).join('')}<circle r="33"/><circle r="36"/><text y="-52">N</text></g>`;
  return fertig = `<path class="netz" d="${netz}"/>${[[0.12, 'fern'], [0.24, 'mittel'], [0.37, 'nah']].map(([s, k]) => `<path class="see ${k}" d="${linie(feld, s)}"/>`).join('')}<path class="land" d="${kueste}"/><g class="strich">${wellen}${baeume}${berge}${rose}</g><path class="rahmen" d="M8 8h984v584H8zM14 14h972v572H14z"/>`;
}
/** Gestrichelte Route durch die Welten ids, von der westlichsten jeweils zur nächsten */
export function route(ids) {
  const p = ids.filter(i => WELTEN[i] && i !== 'zufall').map(i => [WELTEN[i].ort[0] * 10, WELTEN[i].ort[1] * 6]).sort((a, b) => a[0] - b[0]); if (p.length < 2) return '';
  for (let i = 1; i < p.length - 1; i++) { const d = (q) => Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); let n = i; for (let j = i; j < p.length; j++) if (d(p[j]) < d(p[n])) n = j; [p[i], p[n]] = [p[n], p[i]]; } // immer zur nächsten Welt
  return `<path class="route" d="M${p[0]}${p.slice(1).map((q, i) => { const a = p[i], mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2 - Math.min(40, Math.hypot(q[0] - a[0], q[1] - a[1]) * 0.18); return `Q${mx} ${my} ${q}`; }).join('')}"/>`;
}
