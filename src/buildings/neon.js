// Licht der Stadtkarten: Neonschilder, LED-Kanten, Laufschriften, Lichterketten, Flutlichtmasten (erfundene Namen).
// Keine echten Lichtquellen: Die Flächen leuchten über 1 hinaus, den Schein macht das „Leuchten“ der Grafik. Bewegung nur über Uniforms:
// leuchte(t) wird einmal je Bild aus game/stadtleben.js gerufen. fn(ctx) → Group, Ursprung an der Fassade, Vorderseite +Z.
import { start } from './stadtmoebel.js';
import { alsStoff } from './baukasten.js';
import { STAHL, RAHMEN } from './stadt.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const KASTEN = alsStoff(0x17181b, 'lack'), geht = (ctx) => !ctx.nurKollision && typeof document !== 'undefined';
const stoffe = new Map(), takt = []; // takt: { m, art, saat, hell } wird in leuchte() bewegt
const css = (c, a = 1) => `rgba(${c >> 16},${c >> 8 & 255},${c & 255},${a})`;
export function stoff(T, key, w, h, malen, { art = 'ruhig', hell = 2.2, wieder = false } = {}) {
  let m = stoffe.get(key); if (m) return m;
  const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (wieder) t.wrapS = t.wrapT = T.RepeatWrapping;
  m = new T.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: hell }); stoffe.set(key, m); takt.push({ m, t, art, hell, saat: stoffe.size * 7.3 }); return m;
}
export const einfarbig = (T, farbe, hell, art = 'ruhig') => { const key = ['e', farbe, hell, art].join(); let m = stoffe.get(key); if (!m) { m = new T.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, emissive: farbe, emissiveIntensity: hell }); stoffe.set(key, m); takt.push({ m, art, hell, saat: stoffe.size * 3.1 }); } return m; };
export const netz = (K, geo, m, schatten = false) => { const o = new K.T.Mesh(geo, m); o.userData.optik = true; o.castShadow = schatten; K.g.add(o); return o; };
export const platte = (K, m, b, h, x, y, z, ry = 0) => netz(K, new K.T.PlaneGeometry(b, h).rotateY(ry).translate(x, y, z), m);

/** Bewegt alle Lichter: Flackern defekter Röhren, Pulsieren, wandernde LEDs, laufende Schrift. */
export function leuchte(t) {
  for (const l of takt) {
    if (l.art === 'defekt') { const q = Math.sin(t * 1.7 + l.saat) + Math.sin(t * 0.61 + l.saat * 2); l.m.emissiveIntensity = l.hell * (q > 1.15 ? (Math.sin(t * 61) * Math.sin(t * 37 + l.saat) > 0 ? 1 : 0.12) : 1); }
    else if (l.art === 'puls') l.m.emissiveIntensity = l.hell * (0.72 + 0.28 * Math.sin(t * 2.1 + l.saat));
    else if (l.art === 'blink') l.m.emissiveIntensity = l.hell * (t * 0.7 % 1 < 0.45 ? 1 : 0.05);
    else if (l.art === 'lauf') l.t.offset.x = t * 0.045 % 1;
    else if (l.art === 'welle') l.t.offset.y = -t * 0.16 % 1;
  }
}

// ---------- Röhren ----------
const ROT = 0xff3b46, ROSA = 0xff4fb0, BLAU = 0x4aa6ff, TUERKIS = 0x35ffe0, GELB = 0xffc23d, GRUEN = 0x5dff7a, WARM = 0xffd9a0;
function roehre(g, farbe, breit, zug) { g.lineCap = g.lineJoin = 'round'; for (const [b, f] of [[breit * 4.5, css(farbe, 0.1)], [breit * 2.6, css(farbe, 0.22)], [breit * 1.25, css(farbe)], [breit * 0.45, 'rgba(255,255,255,.42)']]) { g.lineWidth = b; g.strokeStyle = f; zug(); } }
const schrift = (g, text, x, y, px, farbe, br = 1e9) => { g.font = `bold ${px}px Arial, sans-serif`; const w = g.measureText(text).width; if (w > br) g.font = `bold ${px * br / w}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; roehre(g, farbe, px * 0.055, () => g.strokeText(text, x, y)); };
/** Bilder neben der Schrift, jeweils in einem Quadrat mit Mitte (x, y) und halber Größe s. */
const ZEICHEN = {
  anker: (g, x, y, s) => { const z = () => { g.beginPath(); g.arc(x, y - s * 0.72, s * 0.2, 0, 7); g.moveTo(x, y - s * 0.5); g.lineTo(x, y + s * 0.85); g.moveTo(x - s * 0.4, y - s * 0.25); g.lineTo(x + s * 0.4, y - s * 0.25); g.stroke(); g.beginPath(); g.arc(x, y + s * 0.1, s * 0.75, 0.25, Math.PI - 0.25); g.stroke(); }; roehre(g, BLAU, s * 0.09, z); },
  glas: (g, x, y, s) => { roehre(g, ROSA, s * 0.09, () => { g.beginPath(); g.moveTo(x - s * 0.7, y - s * 0.7); g.lineTo(x + s * 0.7, y - s * 0.7); g.lineTo(x, y + s * 0.1); g.closePath(); g.moveTo(x, y + s * 0.1); g.lineTo(x, y + s * 0.8); g.moveTo(x - s * 0.4, y + s * 0.82); g.lineTo(x + s * 0.4, y + s * 0.82); g.stroke(); }); roehre(g, GRUEN, s * 0.07, () => { g.beginPath(); g.arc(x + s * 0.2, y - s * 0.42, s * 0.13, 0, 7); g.stroke(); }); },
  fisch: (g, x, y, s) => roehre(g, TUERKIS, s * 0.09, () => { g.beginPath(); g.ellipse(x - s * 0.15, y, s * 0.65, s * 0.36, 0, 0.35, 5.93); g.moveTo(x + s * 0.44, y + s * 0.13); g.lineTo(x + s * 0.9, y + s * 0.42); g.lineTo(x + s * 0.9, y - s * 0.42); g.lineTo(x + s * 0.44, y - s * 0.13); g.moveTo(x - s * 0.45, y - s * 0.08); g.lineTo(x - s * 0.44, y - s * 0.07); g.stroke(); }),
  tasse: (g, x, y, s) => { roehre(g, GELB, s * 0.09, () => { g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.1); g.lineTo(x + s * 0.4, y - s * 0.1); g.lineTo(x + s * 0.28, y + s * 0.7); g.lineTo(x - s * 0.48, y + s * 0.7); g.closePath(); g.moveTo(x + s * 0.38, y + s * 0.05); g.arc(x + s * 0.42, y + s * 0.24, s * 0.22, -1.4, 1.7); g.stroke(); }); roehre(g, WARM, s * 0.06, () => { g.beginPath(); for (const d of [-0.3, 0.1]) { g.moveTo(x + s * d, y - s * 0.3); g.bezierCurveTo(x + s * (d - 0.25), y - s * 0.5, x + s * (d + 0.25), y - s * 0.65, x + s * d, y - s * 0.88); } g.stroke(); }); },
  stern: (g, x, y, s) => roehre(g, GELB, s * 0.09, () => { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.2832 - 1.571, r = i % 2 ? s * 0.38 : s * 0.85; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }),
  note: (g, x, y, s) => roehre(g, ROSA, s * 0.1, () => { g.beginPath(); g.ellipse(x - s * 0.4, y + s * 0.55, s * 0.22, s * 0.16, -0.3, 0, 7); g.moveTo(x - s * 0.18, y + s * 0.5); g.lineTo(x - s * 0.18, y - s * 0.7); g.lineTo(x + s * 0.55, y - s * 0.85); g.lineTo(x + s * 0.55, y + s * 0.35); g.stroke(); g.beginPath(); g.ellipse(x + s * 0.33, y + s * 0.4, s * 0.22, s * 0.16, -0.3, 0, 7); g.stroke(); }),
};
/** Senkrechtes Schild quer zur Wand (beidseitig): Zeichen oben, Buchstaben untereinander. 0,95 m vor der Wand. */
const fahne = (text, zeichen, farbe, art) => (ctx) => {
  const K = start(ctx), b = 0.8, h = 0.95 + text.length * 0.62, z = 0.55; K.optik(() => { K.kasten(-0.07, 0.07, 0, h, z - b / 2 - 0.05, z + b / 2 + 0.05, KASTEN); if (!K.fern) for (const y of [0.4, h - 0.4]) K.kasten(-0.03, 0.03, y - 0.03, y + 0.03, -0.02, z - b / 2, KASTEN); });
  K.fertig('Neonschild', 1.2, { hoehe: 0 }); if (geht(ctx)) { const W = 128, H = Math.round(W * h / b), m = stoff(K.T, ['f', text, zeichen].join(), W, H, (g) => { ZEICHEN[zeichen](g, W / 2, W * 0.58, W * 0.36); [...text].forEach((c, i) => schrift(g, c, W / 2, W * 1.2 + (i + 0.5) * (H - W * 1.3) / text.length, W * 0.66, farbe)); roehre(g, farbe, 3, () => g.strokeRect(9, 9, W - 18, H - 18)); }, { art }); netz(K, mergeGeometries([-1, 1].map(s => new K.T.PlaneGeometry(b, h).rotateY(s * Math.PI / 2).translate(s * 0.076, h / 2, z))), m); } return K.g;
};
/** Schild flach an der Wand oder im Schaufenster. */
const flach = (text, zeichen, farbe, b, h, art, hell) => (ctx) => {
  const K = start(ctx); K.optik(() => K.kasten(-b / 2 - 0.04, b / 2 + 0.04, -h / 2 - 0.04, h / 2 + 0.04, 0.02, 0.1, KASTEN)); K.fertig('Neonschild', b / 2 + 0.1);
  if (geht(ctx)) { const H = 160, W = Math.round(H * b / h); platte(K, stoff(K.T, ['w', text, zeichen, b].join(), W, H, (g) => { const q = zeichen ? H : 0; if (zeichen) ZEICHEN[zeichen](g, H * 0.55, H / 2, H * 0.36); schrift(g, text, q + (W - q) / 2 - (q ? H * 0.06 : 0), H * 0.53, H * 0.6, farbe, (W - q) * 0.84); roehre(g, farbe, 3.5, () => g.strokeRect(10, 10, W - 20, H - 20)); }, { art, hell }), b, h, 0, 0, 0.108); } return K.g;
};

// ---------- LED ----------
const LAUFTEXT = ['EISENHAFEN AKTUELL  +++  HAFEN MELDET VOLLE LAGER  +++  HOCHBAHN FÄHRT WIEDER  +++  STURMWARNUNG FÜR DEN WESTKAI  +++  ', 'BÖRSE: STAHL +3,4  ▲   KAFFEE -1,2  ▼   FISCH +7,8  ▲   KOHLE +0,6  ▲   GLAS -2,1  ▼   HOLZ +1,9  ▲   ', 'HEUTE ABEND: TANZ IM ANKER  ★  LICHTSPIELE NEONPLATZ: NACHTZUG  ★  FISCHMARKT AB FÜNF UHR FRÜH  ★  '];
/** Laufschrift, 9 m breit: Punktraster, die Schrift wandert. */
const laufschrift = (nr) => (ctx) => {
  const K = start(ctx), b = 9, h = 0.8, farbe = [GELB, GRUEN, ROT][nr]; K.optik(() => { K.kasten(-b / 2 - 0.1, b / 2 + 0.1, -0.05, h + 0.05, 0, 0.2, KASTEN); }); K.fertig('Laufschrift', 4.6);
  if (geht(ctx)) { const m = stoff(K.T, 'l' + nr, 4096, 64, (g, W, H) => { g.fillStyle = css(farbe); g.font = 'bold 50px Arial, sans-serif'; g.textBaseline = 'middle'; const w = g.measureText(LAUFTEXT[nr]).width; g.save(); g.scale(W / w, 1); g.fillText(LAUFTEXT[nr], 0, H * 0.54); g.restore(); g.fillStyle = 'rgba(0,0,0,.8)'; for (let x = 0; x < W; x += 5) g.fillRect(x, 0, 1.6, H); for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 1.6); }, { art: 'lauf', hell: 3, wieder: true }); const p = platte(K, m, b, h, 0, h / 2, 0.206), uv = p.geometry.attributes.uv, anteil = b / h * 64 / 4096; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * anteil); } return K.g;
};
const LEDFARBEN = [[TUERKIS, BLAU], [ROSA, 0x8a5cff], [GELB, ROT]];
/** Stoff der wandernden LED-Leisten, nr 0 türkis, 1 rosa, 2 gelb; eine Wiederholung je 12 m. */
export const ledStoff = (T, nr) => stoff(T, 'k' + nr, 8, 256, (g, W, H) => { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, css(LEDFARBEN[nr][0])); v.addColorStop(0.35, css(LEDFARBEN[nr][1])); v.addColorStop(0.7, css(LEDFARBEN[nr][1], 0.25)); v.addColorStop(1, css(LEDFARBEN[nr][0])); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = v; g.fillRect(0, 0, W, H); }, { art: 'welle', hell: 2.4, wieder: true });
/** Senkrechte LED-Leiste an einer Hausecke, Licht wandert nach oben. h = Länge in m. */
const ledkante = (h, nr) => (ctx) => {
  const K = start(ctx); K.optik(() => { if (!K.fern) K.kasten(-0.13, 0.13, 0, h, 0, 0.07, KASTEN); }); K.fertig('LED-Leiste', 0.5, { hoehe: h });
  if (geht(ctx)) { const m = ledStoff(K.T, nr), geo = new K.T.BoxGeometry(0.14, h, 0.05).translate(0, h / 2, 0.09), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * h / 12); netz(K, geo, m); } return K.g;
};
/** Lichterkette quer über die Straße, entlang Z, Aufhängung auf y = 0. */
const lichterkette = (l, bunt) => (ctx) => {
  const K = start(ctx), n = Math.round(l / 0.62), T = K.T, y = (q) => -0.85 * (1 - (2 * q - 1) ** 2), farben = bunt ? [ROT, GELB, GRUEN, BLAU] : [WARM]; K.optik(() => { if (K.fern) return; const p = []; for (let i = 0; i <= 14; i++) p.push(new T.Vector3(0, y(i / 14), (i / 14 - 0.5) * l)); K.S.add(RAHMEN, new T.TubeGeometry(new T.CatmullRomCurve3(p), K.nah ? 28 : 14, 0.014, 4)); }); K.fertig('Lichterkette', l / 2, {});
  if (geht(ctx)) farben.forEach((f, k) => { const P = [], N = [], b = new T.SphereGeometry(K.nah ? 0.055 : 0.07, K.nah ? 8 : 4, K.nah ? 6 : 3).toNonIndexed(); for (let i = k; i <= n; i += farben.length) { const q = i / n, a = b.attributes.position.array, c = b.attributes.normal.array; for (let j = 0; j < a.length; j += 3) { P.push(a[j], a[j + 1] + y(q) - 0.07, a[j + 2] + (q - 0.5) * l); N.push(c[j], c[j + 1], c[j + 2]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); netz(K, g, einfarbig(T, f, 3.2, bunt ? 'puls' : 'ruhig')); }); return K.g;
};
/** Flutlichtmast am Kai, 14 m: vier Strahler und ein rotes Warnlicht. */
function flutlicht(ctx) {
  const K = start(ctx), { T, S } = K; S.add(STAHL, new T.CylinderGeometry(0.11, 0.2, 14, K.fern ? 5 : 10).translate(0, 7, 0)); K.kasten(-0.5, 0.5, 0, 0.6, -0.5, 0.5, STAHL);
  K.optik(() => { K.kasten(-1.7, 1.7, 13.6, 13.75, -0.08, 0.08, STAHL); for (const x of [-1.35, -0.45, 0.45, 1.35]) S.setz(KASTEN, new T.BoxGeometry(0.66, 0.5, 0.2), [x, 13.98, 0.12], [0.6, 0, 0]); }); K.fertig('Flutlicht', 1.8, { hoehe: 14 });
  if (!ctx.nurKollision) { netz(K, mergeGeometries([-1.35, -0.45, 0.45, 1.35].map(x => new T.PlaneGeometry(0.56, 0.4).translate(0, 0, 0.106).rotateX(0.6).translate(x, 13.98, 0.12))), einfarbig(T, 0xdfeaff, 3.4)); netz(K, new T.SphereGeometry(0.12, 8, 6).translate(0, 14.2, 0), einfarbig(T, 0xff2418, 5, 'blink')); } return K.g;
}

const H34 = [3, 4, 5].map(n => n * 3.4 - 1.6);
const ohneSchatten = (o) => Object.fromEntries(Object.entries(o).map(([k, fn]) => [k, (ctx) => { const g = fn(ctx); g.userData.schattenlos = true; return g; }]));
/** Kürzel → Baufunktion. */
export const NEON = ohneSchatten({
  neonanker: fahne('ANKER', 'anker', ROT, 'ruhig'), neonbar: fahne('BAR', 'glas', TUERKIS, 'defekt'), neontanz: fahne('TANZ', 'note', BLAU, 'puls'), neonkino: fahne('KINO', 'stern', ROT, 'ruhig'), neonfisch: fahne('FISCH', 'fisch', GELB, 'defekt'), neonkaffee: fahne('CAFÉ', 'tasse', ROSA, 'ruhig'),
  offen: flach('OFFEN', null, ROT, 1.05, 0.36, 'defekt', 1.7), offen2: flach('OFFEN', null, TUERKIS, 1.05, 0.36, 'ruhig', 1.7), neontafel: flach('SPÄTI', 'tasse', GRUEN, 2.4, 0.8, 'ruhig'), neonwestkai: flach('WESTKAI', 'anker', BLAU, 6.4, 1.15, 'ruhig'),
  laufschrift1: laufschrift(0), laufschrift2: laufschrift(1), laufschrift3: laufschrift(2),
  ...Object.fromEntries([3, 4, 5].flatMap((n, i) => [0, 1, 2].map(k => [`led${n}${'abc'[k]}`, ledkante(H34[i], k)]))),
  lichterkette: lichterkette(16, false), lichterkette2: lichterkette(16, true), flutlicht,
});
