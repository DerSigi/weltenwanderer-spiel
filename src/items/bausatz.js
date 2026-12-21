// Bausatz für Gegenstände, Luftschiff und Gleiter: sammelt Bauteile je Werkstoff und führt sie zu einem Mesh pro Werkstoff zusammen.
// Die Farbe steckt in den Eckpunkten, dadurch bleibt es bei wenigen Zeichenaufrufen. Maße in Metern.
// Aufdrucke (Kaliber, Warnhinweise, Bildschirme) liegen gemeinsam auf einer Leinwand („Druckbogen“), die beim ersten Gebrauch gemalt wird.
import * as T from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- Werkstoffe ----------
const STOFFE = {
  lack: { surf: 'metall', kachel: 2.6, staerke: 0.35, farbe: 0.75, kanten: 0.55, roughness: 0.58, metalness: 0.1 },  // lackiertes Blech
  stahl: { surf: 'metall', kachel: 5, staerke: 0.25, farbe: 0.6, kanten: 0.3, roughness: 0.4, metalness: 0.88 },      // blankes Metall, Messing
  poly: { surf: 'polymer', kachel: 6, staerke: 0.35, farbe: 0.5, roughness: 0.66 },                                  // Kunststoff, Gummi
  stoff: { surf: 'stoff', kachel: 7, staerke: 0.85, farbe: 0.8, roughness: 0.93 },                                   // Cordura, Gurtband
  karton: { surf: 'putz', kachel: 5, staerke: 0.12, farbe: 0.5, roughness: 0.92 },
  holz: { surf: 'holz', kachel: 1.4, staerke: 0.7, farbe: 0.9, roughness: 0.8 },
  blech: { surf: 'metall', kachel: 0.45, staerke: 0.18, farbe: 0.5, roughness: 0.6, metalness: 0.1 },                 // große lackierte Flächen
  huelle: { surf: 'stoff', kachel: 0.7, staerke: 0.22, farbe: 0.12, roughness: 0.6 },                                 // beschichtete Ballonhülle
  glas: { surf: false, roughness: 0.07, metalness: 0 },
};
const F = {
  oliv: 0x524f38, olivD: 0x3b392b, sand: 0x8b7a5a, coyote: 0x73603f, schwarz: 0x1d1e1f, grau: 0x4c5052, dunkel: 0x2b2d2f, gummi: 0x191a1a,
  stahl: 0x9a9c9c, alu: 0xb3b5b5, messing: 0xc09448, kupfer: 0xb06a3c, karton: 0x9c7f58, weiss: 0xd9d8d0, rot: 0x9c2620, orange: 0xc4611c, gelb: 0xc79a1e, blau: 0x2d4a6b,
};
export { F as FARBEN };

// ---------- Druckbogen ----------
const BOGEN = [2048, 1280];
const schablone = (zeilen, farbe = '#fff') => (c, w, h) => { // Schablonenschrift mit Stegen
  const zh = h / zeilen.length; c.fillStyle = farbe; c.textBaseline = 'middle';
  zeilen.forEach((z, i) => { const f = i ? 0.72 : 0.92; c.font = `900 ${zh * f}px "Arial Narrow","Liberation Sans Narrow",Arial,sans-serif`; const b = c.measureText(z).width, s = Math.min(1, (w - 6) / b), y = zh * (i + 0.53);
    c.save(); c.translate(3, y); c.scale(s, 1); c.fillText(z, 0, 0); let x = 0;
    for (const q of z) { const l = c.measureText(q).width; if (/[0O68A4DBPRQ9ÄÖ]/.test(q)) c.clearRect(x + l * 0.46, -zh / 2, l * 0.09, zh); x += l; } c.restore(); });
  for (let i = 0; i < w * h / 160; i++) { const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * w, y = (Math.sin(i * 78.233) * 12543.123 % 1 + 1) % 1 * h; c.clearRect(x, y, 1 + i % 2, 1); } // abgeriebene Farbe
};
const etikett = (grund, tinte, gross, klein, streifen, oben = '') => (c, w, h) => { // Papieretikett
  c.fillStyle = grund; c.fillRect(0, 0, w, h); if (streifen) { c.fillStyle = streifen; c.fillRect(0, h * 0.78, w, h * 0.22); }
  c.fillStyle = tinte; c.textBaseline = 'middle'; const zeile = (t, y, g, fett) => { c.font = `${fett} ${g}px Arial,"Liberation Sans",sans-serif`; const b = c.measureText(t).width, s = Math.min(1, w * 0.9 / b); c.save(); c.translate(w * 0.05, y); c.scale(s, 1); c.fillText(t, 0, 0); c.restore(); };
  if (oben) zeile(oben, h * 0.11, h * 0.1, 600); zeile(gross, h * 0.33, h * 0.32, 900); klein.forEach((t, i) => zeile(t, h * (0.55 + i * 0.13), h * 0.1, 600));
  if (streifen) { for (let x = w * 0.62, i = 0; x < w * 0.94; i++) { const b = 1 + (i * 7 % 4); c.fillStyle = '#eee'; c.fillRect(x, h * 0.82, b, h * 0.13); x += b + 1 + i * 5 % 3; } }
};
const kreuz = (grund, farbe, rand = 0.16) => (c, w, h) => { c.fillStyle = grund; c.fillRect(0, 0, w, h); c.fillStyle = farbe; c.fillRect(w * (0.5 - rand / 1.1), h * 0.16, w * rand * 1.82, h * 0.68); c.fillRect(w * 0.16, h * (0.5 - rand / 1.1), w * 0.68, h * rand * 1.82); };
const warnband = (c, w, h) => { c.fillStyle = '#c79c1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#17171a'; for (let x = -h; x < w; x += h * 1.2) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * 0.6, h); c.lineTo(x + h * 1.6, 0); c.lineTo(x + h, 0); c.fill(); } };
const schirmGrund = (c, w, h, f) => { c.fillStyle = '#04100c'; c.fillRect(0, 0, w, h); c.strokeStyle = f; c.fillStyle = f; };
// Name: [Breite px, Höhe px, Malfunktion]
const DRUCKE = {
  k9: [320, 200, etikett('#a3845b', '#1c1712', '9 mm × 19', ['50 PATRONEN · VOLLMANTEL 8,0 g', 'LOS 41-207 · TROCKEN LAGERN'], '#22324a', 'MUNITION FÜR HANDWAFFEN')],
  k12: [320, 200, etikett('#6b1f1a', '#efe6d2', 'KAL. 12/70', ['25 SCHROTPATRONEN · 8,5 mm', 'NUR FÜR FLINTEN MIT 70-mm-LAGER'], '#1b1b1c', 'GROBSCHROT')],
  k44: [320, 200, etikett('#25272a', '#d9b56a', '.44 MAGNUM', ['50 PATRONEN · TEILMANTEL 15,6 g', 'REVOLVER'], '#8f2a1c', 'JAGD UND DIENST')],
  k300: [320, 200, etikett('#cfc9b6', '#15233a', '.300 MAG', ['20 PATRONEN · 12,3 g · PRÄZISION', 'V0 = 900 m/s · LOS 08-113'], '#2c4a74', 'SCHARFSCHÜTZENMUNITION')],
  k762: [320, 200, etikett('#a3845b', '#1c1712', '7,62 × 51', ['20 PATRONEN · WEICHKERN', 'LOS 19-044'], '#4b5a2c', 'GEWEHRPATRONEN')],
  s556: [512, 230, schablone(['5,56 mm × 45', '840 PATR. · STREIFEN', 'LOS 22-318  ▲  1.4 S'])],
  s762: [512, 230, schablone(['7,62 mm × 51', '200 PATR. · GEGURTET', 'LOS 19-044  ▲  1.4 S'])],
  kiste: [640, 210, schablone(['MUNITION 1.4 S', 'NICHT WERFEN · MAX 38 kg'])],
  truhe: [640, 230, schablone(['AUSRÜSTUNG · SATZ 7', 'FELDVERSORGUNG / LUFTVERLASTBAR'])],
  nr: [220, 96, schablone(['W-0417'])],
  zelle: [256, 300, (c, w, h) => { etikett('#c9cccb', '#141619', 'ENERGIEZELLE', ['28,8 V · 12,4 Ah · 357 Wh', 'Li-Ion · NICHT ÖFFNEN'], '#b5461a', 'TYP EZ-20')(c, w, h); }],
  verband: [300, 200, etikett('#5b6040', '#101208', 'VERBAND', ['DRUCKVERBAND 15 cm · STERIL', 'HIER AUFREISSEN  ▶'], '', 'ERSTE HILFE')],
  zeit: [120, 160, (c, w, h) => { c.fillStyle = '#dedcd2'; c.fillRect(0, 0, w, h); c.fillStyle = '#a3241c'; c.fillRect(0, 0, w, h * 0.3); c.fillStyle = '#fff'; c.font = `900 ${h * 0.2}px Arial`; c.fillText('ZEIT', 10, h * 0.22); c.fillStyle = '#333'; for (let i = 0; i < 3; i++) c.fillRect(10, h * (0.5 + i * 0.17), w - 20, 3); }],
  kreuz: [160, 160, kreuz('#1f5a35', '#e6e8e2')],
  kreuzS: [160, 160, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(w * 0.35, h * 0.1, w * 0.3, h * 0.8); c.fillRect(w * 0.1, h * 0.35, w * 0.8, h * 0.3); }],
  vorrat: [320, 200, etikett('#7a6846', '#1b150c', 'VERSORGUNG', ['SCHUTZPLATTE STUFE IV · 1 STÜCK', 'FELDVERPFLEGUNG · 1 TAG'], '#3a3322', 'EINMANNPAKET')],
  warn: [512, 64, warnband],
  rauch: [320, 170, schablone(['RAUCH', 'WEISS · 90 s', 'LOS 7-22'])],
  funk: [256, 128, etikett('#b9b9b0', '#141414', 'FG-90', ['30–512 MHz · 20 W'], '', 'FUNKGERÄT, TRAGBAR')],
  platte: [512, 120, schablone(['ABSTAND HALTEN · 600 kPa'])],
  luft: [900, 200, schablone(['LTG-7  LUFTTRANSPORT'])],
  notaus: [320, 120, schablone(['AUSSTIEG'], '#fff')],
  schirmFunk: [200, 80, (c, w, h) => { schirmGrund(c, w, h, '#ffb347'); c.font = `700 ${h * 0.5}px monospace`; c.textBaseline = 'middle'; c.fillText('046.750', 10, h * 0.38); c.font = `600 ${h * 0.2}px monospace`; c.fillText('KANAL 3  ▮▮▮▮', 12, h * 0.8); }],
  schirmPuls: [256, 300, (c, w, h) => { schirmGrund(c, w, h, '#58e8a4'); const x = w / 2, y = h * 0.44; c.lineWidth = 2; c.globalAlpha = 0.6; for (const r of [34, 68, 102]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x, y - 106); c.lineTo(x, y + 106); c.moveTo(x - 106, y); c.lineTo(x + 106, y); c.stroke();
    const g = c.createConicGradient(-1.2, x, y); g.addColorStop(0, '#58e8a400'); g.addColorStop(0.8, '#58e8a400'); g.addColorStop(1, '#58e8a4cc'); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, 104, 0, 7); c.fill();
    c.fillStyle = '#ff6a50'; for (const [a, b] of [[40, -46], [-58, 20], [22, 60]]) { c.beginPath(); c.arc(x + a, y + b, 7, 0, 7); c.fill(); }
    c.strokeStyle = '#58e8a4'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, h * 0.9); for (let i = 0; i < 4; i++) { const q = 14 + i * 60; c.lineTo(q + 14, h * 0.9); c.lineTo(q + 21, h * 0.83); c.lineTo(q + 28, h * 0.97); c.lineTo(q + 34, h * 0.9); } c.stroke(); }],
  schirmFlug: [320, 160, (c, w, h) => { schirmGrund(c, w, h, '#7fd0ff'); c.fillStyle = '#16415f'; c.fillRect(6, 6, w * 0.44, h * 0.42); c.fillStyle = '#4b3a22'; c.fillRect(6, 6 + h * 0.42, w * 0.44, h * 0.46); c.strokeStyle = '#ffdf70'; c.lineWidth = 4; c.beginPath(); c.moveTo(40, h * 0.47); c.lineTo(120, h * 0.47); c.stroke(); c.strokeStyle = '#6fe39a'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(w * 0.73, h * 0.46, 14 + i * 15, 0, 7); c.stroke(); } c.fillStyle = '#7fd0ff'; for (let i = 0; i < 6; i++) c.fillRect(10 + i * 50, h * 0.93, 34, 6); }],
  lampen: [320, 80, (c, w, h) => { c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { c.fillStyle = ['#ffb040', '#58e8a4', '#e8e8e0', '#ff5a40'][i * 7 % 4]; c.fillRect(10 + (i % 12) * 26, 14 + (i / 12 | 0) * 34, 14, 14); } }],
};
let bogen = null;
function druckbogen() {
  if (bogen) return bogen;
  bogen = { feld: {}, tex: null }; const [W, H] = BOGEN; let x = 4, y = 4, zeile = 0;
  const kann = typeof document !== 'undefined', cv = kann ? document.createElement('canvas') : null, c = kann ? cv.getContext('2d') : null; if (kann) { cv.width = W; cv.height = H; }
  for (const [n, [w, h, malen]] of Object.entries(DRUCKE).sort((a, b) => b[1][1] - a[1][1])) {
    if (x + w + 4 > W) { x = 4; y += zeile + 6; zeile = 0; }
    bogen.feld[n] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H, h / w]; zeile = Math.max(zeile, h);
    if (c) { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); malen(c, w, h); c.restore(); }
    x += w + 6;
  }
  if (y + zeile > H) console.warn('Druckbogen ist zu klein', y + zeile);
  if (kann) { bogen.tex = new T.CanvasTexture(cv); bogen.tex.colorSpace = T.SRGBColorSpace; bogen.tex.anisotropy = 8; }
  bogen.druck = new T.MeshStandardMaterial({ map: bogen.tex, alphaTest: 0.4, roughness: 0.78, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  bogen.schirm = new T.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: bogen.tex, emissiveIntensity: 2.2, roughness: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return bogen;
}

// ---------- Formen ----------
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _c = new T.Color();
/** Matrix aus Ort und Drehung (für frame). */
export const lage = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s));
/** Rechteck mit runden Ecken als Shape, Mitte im Ursprung. */
export function rundEck(w, h, r) { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }
export const vieleck = (pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));

/** Quader mit gebrochenen Kanten (44 Dreiecke), Normalen laufen weich über die Fase. */
function kante(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2], P = [], N = []; r = Math.min(r, Math.min(w, h, d) * 0.3);
  const pt = (s, a) => { for (let q = 0; q < 3; q++) { P.push(s[q] * (H[q] - (q === a ? 0 : r))); N.push(q === a ? s[q] : 0); } };
  const dreieck = (a, b, c) => { const n = P.length; pt(...a); pt(...b); pt(...c); const u = [0, 1, 2].map(q => P[n + 3 + q] - P[n + q]), v = [0, 1, 2].map(q => P[n + 6 + q] - P[n + q]), m = [0, 1, 2].map(q => N[n + q] + N[n + 3 + q] + N[n + 6 + q]);
    if ((u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2] < 0) for (const A of [P, N]) for (let q = 0; q < 3; q++) [A[n + 3 + q], A[n + 6 + q]] = [A[n + 6 + q], A[n + 3 + q]]; };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, e = (x, y, z) => { const o = []; o[a] = x; o[b] = y; o[c] = z; return o; };
    for (const s of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => [e(s, y, z), a]); dreieck(q[0], q[1], q[2]); dreieck(q[0], q[2], q[3]);
      for (const t of S) { const k0 = [e(-1, s, t), b], k1 = [e(1, s, t), b], k2 = [e(1, s, t), c], k3 = [e(-1, s, t), c]; dreieck(k0, k1, k2); dreieck(k0, k2, k3); } } }
  for (const x of S) for (const y of S) for (const z of S) dreieck([[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}
// Patronen: Bodenradius, Hülsenlänge, Schulter (ab, Halsradius) oder null, Gesamtlänge, Geschossfarbe
const PATRONE = {
  '9mm': [0.005, 0.0191, null, 0.0297, F.kupfer], '44': [0.0058, 0.0327, null, 0.041, F.kupfer], '556': [0.0048, 0.0447, [0.0365, 0.0032], 0.0574, F.kupfer],
  '762': [0.006, 0.0512, [0.0396, 0.0044], 0.071, F.kupfer], '300': [0.0067, 0.066, [0.054, 0.0045], 0.089, F.kupfer],
};

export function bausatz({ toon, mesh }) {
  const teile = new Map(); let rahmen = null, lauf = 0;
  function put(stoff, farbe, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ton = true) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s); g.applyMatrix4(_m); if (rahmen) g.applyMatrix4(rahmen);
    const key = stoff === 'glut' ? 'glut' + farbe : stoff; if (!teile.has(key)) teile.set(key, { stoff, farbe, geos: [] });
    _c.set(farbe); if (ton && stoff !== 'glut' && stoff !== 'druck') { const f = 0.94 + 0.12 * ((++lauf * 0.618) % 1); _c.multiplyScalar(f); }
    g.userData.f = _c.toArray(); teile.get(key).geos.push(g); return g;
  }
  function vereinen({ stoff, geos }) {
    const uv = stoff === 'druck' || stoff === 'schirm'; let n = 0; for (const g of geos) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = uv ? new Float32Array(n * 2) : null; let o = 0;
    for (const g of geos) { const a = g.attributes, z = a.position.count; P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (uv) U.set(a.uv.array, o * 2);
      if (a.color) C.set(a.color.array, o * 3); else for (let i = 0; i < z; i++) C.set(g.userData.f, (o + i) * 3); o += z; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (stoff !== 'glut') g.setAttribute('color', new T.BufferAttribute(C, 3)); if (uv) g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.computeBoundingSphere(); return g;
  }
  const stoffVon = (t) => t.stoff === 'druck' ? druckbogen().druck : t.stoff === 'schirm' ? druckbogen().schirm : t.stoff === 'glut' ? toon(t.farbe, { emissive: t.farbe, emissiveIntensity: 1.1, roughness: 0.4, surf: false }) : toon(0xffffff, { ...STOFFE[t.stoff], vertexColors: true });
  const weich = (g, w = 0.6) => toCreasedNormals(g, w);
  const k = {
    put, weich, frame(m) { rahmen = m; }, leer: () => !teile.size,
    /** Quader mit gebrochenen Kanten, Mitte (x,y,z). */
    box(st, c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.004) { put(st, c, r ? kante(w, h, d, r) : new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
    /** Zylinder längs Y mit Fasen, Mitte (x,y,z); r0 unten, r1 oben. */
    cyl(st, c, r0, r1, h, x, y, z, seg = 16, rx = 0, ry = 0, rz = 0) { const f = Math.min(r0, r1, h) * 0.12, a = h / 2; k.dreh(st, c, [[0, -a], [r0 - f, -a], [r0, -a + f], [r1, a - f], [r1 - f, a], [0, a]], x, y, z, seg, rx, ry, rz); },
    /** Drehteil um Y aus [Radius, Höhe]. */
    dreh(st, c, p, x = 0, y = 0, z = 0, seg = 20, rx = 0, ry = 0, rz = 0, w = 0.6) { put(st, c, weich(new T.LatheGeometry(p.map(q => new T.Vector2(Math.max(q[0], 0), q[1])), seg), w), x, y, z, rx, ry, rz); },
    /** Form in XY, um d in +Z ausgezogen (mittig), Fase f. */
    platte(st, c, form, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, f = 0.002, ks = 5) { const g = new T.ExtrudeGeometry(form, { depth: Math.max(d - 2 * f, 1e-4), bevelEnabled: f > 0, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: 1, curveSegments: ks }); g.translate(0, 0, -d / 2 + f); put(st, c, weich(g, 0.7), x, y, z, rx, ry, rz); },
    torus(st, c, r, t, x, y, z, rx = 0, ry = 0, rz = 0, bogen = Math.PI * 2, seg = 20) { put(st, c, new T.TorusGeometry(r, t, r < 0.03 ? 5 : 7, seg, bogen), x, y, z, rx, ry, rz); },
    kugel(st, c, r, sx, sy, sz, x, y, z, seg = 14) { const g = new T.SphereGeometry(r, seg, Math.max(6, seg * 0.6 | 0)); g.scale(sx, sy, sz); g.computeVertexNormals(); put(st, c, g, x, y, z); },
    /** Rohr oder Seil entlang der Punkte. */
    rohr(st, c, pts, r, seg = 6, n = pts.length * 5) { put(st, c, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, seg, false)); },
    stab(st, c, a, b, r, seg = 6) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), seg, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(0.5); put(st, c, g, A.x, A.y, A.z); },
    feder(st, c, r, h, gaenge, t, x, y, z, rx = 0, ry = 0, rz = 0) { const p = [], n = Math.ceil(gaenge * 14); for (let i = 0; i <= n; i++) { const a = i / n * gaenge * Math.PI * 2; p.push(new T.Vector3(Math.cos(a) * r, h * i / n, Math.sin(a) * r)); } put(st, c, new T.TubeGeometry(new T.CatmullRomCurve3(p), n, t, 5, false), x, y, z, rx, ry, rz); },
    /** Gurtband entlang der Punkte: Breite b in Richtung seite, Dicke d. */
    riemen(st, c, pts, b, d, seite = [1, 0, 0], glatt = true) {
      const kurve = glatt ? new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))) : null, q = glatt ? kurve.getSpacedPoints(pts.length * 5) : pts.map(p => new T.Vector3(...p)), s = new T.Vector3(...seite), t = new T.Vector3(), n = new T.Vector3(), P = [], I = [];
      q.forEach((p, i) => { t.copy(q[Math.min(i + 1, q.length - 1)]).sub(q[Math.max(i - 1, 0)]).normalize(); n.crossVectors(t, s).normalize(); for (const [a, e] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) P.push(p.x + s.x * a * b / 2 + n.x * e * d / 2, p.y + s.y * a * b / 2 + n.y * e * d / 2, p.z + s.z * a * b / 2 + n.z * e * d / 2); });
      for (let i = 0; i < q.length - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, e = i * 4 + (j + 1) % 4; I.push(a, a + 4, e, e, a + 4, e + 4); }
      const l = (q.length - 1) * 4; I.push(0, 1, 2, 0, 2, 3, l, l + 2, l + 1, l, l + 3, l + 2);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); put(st, c, weich(g.toNonIndexed(), 0.7));
    },
    /** Gurtschlaufe um einen Querschnitt w×h (in XY), Breite b längs Z. */
    schlaufe(st, c, w, h, r, b, d, x, y, z, rx = 0, ry = 0, rz = 0) { const s = rundEck(w + 2 * d, h + 2 * d, r + d); s.holes.push(new T.Path(rundEck(w, h, r).getPoints(4).reverse())); const g = new T.ExtrudeGeometry(s, { depth: b, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -b / 2); put(st, c, weich(g, 0.7), x, y, z, rx, ry, rz); },
    /** Weiche, gefüllte Tasche: Quader mit runden Kanten und Falten. e = Eckigkeit (0 eckig … 1 rund). */
    kissen(st, c, w, h, d, x, y, z, { e = 0.35, falten = 0.006, saat = 1, rx = 0, ry = 0, rz = 0, n = 20 } = {}) {
      const g = new T.SphereGeometry(1, n, n * 0.7 | 0), p = g.attributes.position, f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
      for (let i = 0; i < p.count; i++) { const a = f(p.getX(i)), b = f(p.getY(i)), q = f(p.getZ(i)), w1 = falten * (Math.sin(a * 5 + b * 7 + saat) * Math.cos(q * 6 - b * 4 + saat * 2) + 0.6 * Math.sin(a * 11 - q * 9 + b * 3 + saat * 3)); p.setXYZ(i, a * (w / 2 + w1), b * (h / 2 + w1), q * (d / 2 + w1)); }
      g.computeVertexNormals(); const N = g.attributes.normal, s1 = n + 1; for (let r = 0; r < p.count / s1; r++) { const a = r * s1, b = a + n; for (let q = 0; q < 3; q++) { const m = (N.getComponent(a, q) + N.getComponent(b, q)) / 2; N.setComponent(a, q, m); N.setComponent(b, q, m); } }
      put(st, c, g, x, y, z, rx, ry, rz);
    },
    /** Aufdruck name mit Breite w, Blick nach +Z. */
    druck(name, w, x, y, z, rx = 0, ry = 0, rz = 0, farbe = 0xffffff, stoff = 'druck') { const [u0, v0, u1, v1, q] = druckbogen().feld[name], g = new T.PlaneGeometry(w, w * q), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) ? u1 : u0, u.getY(i) ? v1 : v0); put(stoff, farbe, g, x, y, z, rx, ry, rz); },
    schirm(name, w, x, y, z, rx = 0, ry = 0, rz = 0) { k.druck(name, w, x, y, z, rx, ry, rz, 0xffffff, 'schirm'); },
    /** Aufdruck auf einem stehenden Zylinder (Radius r), Mitte zeigt nach ry. */
    druckRund(name, r, w, x, y, z, ry = 0, farbe = 0xffffff) { const [u0, v0, u1, v1, q] = druckbogen().feld[name], a = w / r, g = new T.CylinderGeometry(r, r, w * q, 14, 1, true, -a / 2, a), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u0 + (u1 - u0) * u.getX(i), v0 + (v1 - v0) * u.getY(i)); put('druck', farbe, g, x, y, z, 0, ry, 0); },
    /** Freie Fläche f(u,v) → [x,y,z]; ton(u,v) → Helligkeit oder [r,g,b]. um = Blickseite tauschen. */
    flaeche(st, c, f, nu, nv, { um = false, ton = null } = {}) { const P = [], C = [], I = []; _c.set(c); const b = _c.toArray(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); if (ton) { const t = ton(i / nu, j / nv); C.push(b[0] * t, b[1] * t, b[2] * t); } if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, q = a + nv + 1; if (um) I.push(a, a + 1, q, a + 1, q + 1, q); else I.push(a, q, a + 1, a + 1, q, q + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (ton) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); put(st, c, g); },
    /** Druckbild auf einer freien Fläche f(u,v) → [x,y,z]. */
    druckFlaeche(name, f, nu, nv, farbe = 0xffffff) { const [u0, v0, u1, v1] = druckbogen().feld[name], P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv); if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); put('druck', farbe, g); },
    /** Patrone; Boden im Ursprung, Spitze nach +Y (vor der Drehung). */
    patrone(typ, x, y, z, rx = 0, ry = 0, rz = 0, spitze, seg = 8) {
      const [r, l, s, ges, f] = PATRONE[typ], h = s ? s[1] : r, b = ges - l, m = typ === '44';
      const p = [[0, 0], [r * 0.95, 0], [r, 0.0006], [r, 0.0012], [r * 0.86, 0.0018], [r * 0.99, 0.0032]]; if (s) p.push([r * 0.95, s[0]], [h, s[0] + (r - h) * 1.8]); p.push([h, l]);
      const o = lage(x, y, z, rx, ry, rz), alt = rahmen; rahmen = alt ? alt.clone().multiply(o) : o;
      k.dreh('stahl', F.messing, p, 0, 0, 0, seg, 0, 0, 0, 0.9); k.dreh('stahl', spitze ?? f, [[h * 0.93, l - 0.0005], [h * 0.9, l + b * 0.3], [h * (m ? 0.62 : 0.52), l + b * 0.78], [h * (m ? 0.5 : 0.12), ges], [0, ges]], 0, 0, 0, seg, 0, 0, 0, 1.2); rahmen = alt;
    },
    schrotpatrone(x, y, z, rx = 0, ry = 0, rz = 0, farbe = 0x8c1f1a) { const o = lage(x, y, z, rx, ry, rz), alt = rahmen; rahmen = alt ? alt.clone().multiply(o) : o;
      k.dreh('stahl', F.messing, [[0, 0.0006], [0.004, 0.0006], [0.004, 0], [0.0107, 0], [0.011, 0.0006], [0.011, 0.0018], [0.0103, 0.0024], [0.0103, 0.0155], [0.0099, 0.016]], 0, 0, 0, 14); k.dreh('poly', farbe, [[0.0101, 0.0155], [0.0101, 0.066], [0.0092, 0.0685], [0.007, 0.0688], [0.0055, 0.0668], [0, 0.0655]], 0, 0, 0, 14); rahmen = alt; },
    into(g) { for (const t of teile.values()) { const m = mesh(vereinen(t), stoffVon(t)); if (t.stoff === 'druck' || t.stoff === 'schirm') m.castShadow = false; g.add(m); } teile.clear(); rahmen = null; return g; },
  };
  return k;
}
