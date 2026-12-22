// Zweite Lieferung Gleiter-Skins, passend zu den Parodie-Figuren: Spielzeugrakete, Roter Teppich, Goldschirm, Sechs Saiten, Bratpfanne.
// Lustige Motive aus echtem Material: Weißblech und Klebeband, Teppichflor und Messing, Lamé und Pelz, Lack und Chrom, Gusseisen und Holz.
// Konventionen wie in gliders.js: Ursprung = Gurtpunkt über den Schultern, Flugrichtung -Z, +Y oben, Schirm ca. 2,5 m darüber.
import * as T from 'three';
import { buildPlayer } from '../characters/player.js';
import { bausatz, lage } from '../items/bausatz.js';
import { bild, gewebe, naht, gebraucht, schirmNaehte, fluegel, leinen, leine, tragegurte, GURTE } from './schirm.js';

const PI = Math.PI, zufall = (s) => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const mix = (a, b, q) => a + (b - a) * q, stufe = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
/** Netz aus Parameterfläche f(u,v) → [x,y,z]; uv(u,v) → Druckbild-Koordinaten. um = Vorderseite tauschen. */
function netz({ mesh }, mat, f, nu, nv, { uv = (u, v) => [u, v], um = false } = {}) {
  const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(...uv(i / nu, j / nv)); if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, b = a + nv + 1; if (um) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
const kreis = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const klecks = (c, x, y, r, z, n = 11, wild = 0.25) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i % n / n * PI * 2, q = r * (1 - wild / 2 + wild * ((Math.sin(i % n * 12.9 + z * 78) * 43758.5 % 1 + 1) % 1)); i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
/** Bedruckte feste Oberfläche (Blech, Lack, Lamé): wie Gewebe, nur ohne Lichtdurchlass und mit Metallanteil. */
const druckhaut = (key, { metall = 0, ...o } = {}) => { const m = gewebe(key, { durch: 0, kaestchen: 0, ...o }); m.metalness = metall; return m; };

/** Bausatz mit eigenem Werkstoff statt der eingebauten einhängen (alle Teile in einem Stoff gesammelt). */
const eigenerStoff = (g, k, mat) => { const q = new T.Group(); k.into(q); for (const m of [...q.children]) { m.material = mat; g.add(m); } };

/** Steuerschlaufen an die Tragegurte hängen (leinen() tut das bei Flächenschirmen selbst). */
const schlaufenLeine = (k, farbe) => { for (const G of GURTE) { const e = Math.sign(G[0]); k.stab('stoff', farbe, [e * 0.3, 0.6, -0.2], [G[0], G[1], -0.022], 0.0032, 4); } };

// =====================================================================================
// 1) Spielzeugrakete: Blechflügel, mit Klebeband zwischen zwei Blechraketen befestigt, Aufziehschlüssel obendrauf
const flammeMat = (() => { let m = null; return () => m || (m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); })();
/** Flamme nach +Z: heller Kern, orange Hülle, zur Spitze durchsichtig. */
function flammeGeo() {
  const P = [], C = [], I = [], n = 14, m = 9;
  for (const [r, l, a, b, deck] of [[0.062, 0.42, [1.7, 1.25, 0.42], [1.5, 0.55, 0.06], 1], [0.115, 0.78, [1.5, 0.36, 0.03], [0.95, 0.08, 0.01], 0.85]]) { const o = P.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const t = j / m, w = i / n * PI * 2, q = r * Math.pow(1 - t, 0.75) * (0.8 + 0.75 * Math.sin(Math.min(1, t * 2.2) * PI * 0.8)) * (1 + 0.1 * t * Math.sin(w * 3 + t * 9)); P.push(Math.cos(w) * q, Math.sin(w) * q, t * l); C.push(...[0, 1, 2].map(k => mix(a[k], b[k], t)), deck * Math.pow(1 - t, 0.8)); if (j) { const x = o + (j - 1) * n, y = (i + 1) % n; I.push(x + i, x + y, x + n + i, x + y, x + n + y, x + n + i); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const blechBild = (ob) => bild('raketenfluegel' + ob, 2048, 640, (c, w, h) => { const r = zufall(ob ? 23 : 61); // u quer, oben im Bild = Vorderkante
  c.fillStyle = '#ddd5bd'; c.fillRect(0, 0, w, h); const X = (m) => w * (0.5 + m / 3.7), voll = (a, b, f) => { c.fillStyle = f; c.fillRect(X(a), 0, X(b) - X(a), h); };
  for (const s of [-1, 1]) { voll(s * 1.36, s * 1.5, '#a32a20'); voll(s * 1.52, s * 1.56, '#22566b'); voll(s * 1.68, s * 1.85, '#a32a20'); voll(s * 0.66, s * 0.72, '#22566b'); }
  c.fillStyle = '#a32a20'; c.fillRect(0, 0, w, h * 0.09); c.fillStyle = '#22566b'; c.fillRect(X(-0.66), h * 0.8, X(0.66) - X(-0.66), h * 0.06);
  c.save(); c.translate(X(0), h * 0.4); c.fillStyle = '#d29a2b'; kreis(c, 0, 0, h * 0.235); c.fill(); c.fillStyle = '#22566b'; kreis(c, 0, 0, h * 0.205); c.fill(); c.fillStyle = '#ddd5bd'; c.beginPath(); c.moveTo(18, -h * 0.17); c.lineTo(-62, 16); c.lineTo(-10, 16); c.lineTo(-26, h * 0.17); c.lineTo(62, -22); c.lineTo(8, -22); c.closePath(); c.fill(); c.restore();
  c.fillStyle = '#26282a'; c.textAlign = 'center'; c.font = '900 42px "Arial Narrow",Arial,sans-serif'; c.fillText(ob ? 'NICHT IM FLUG AUFZIEHEN' : 'DIESE SEITE NACH UNTEN', X(0), h * 0.715, w * 0.23); c.textAlign = 'left';
  c.strokeStyle = '#4a4a4488'; c.lineWidth = 4; c.beginPath(); for (const x of [-1.6, -1.28, -0.74, -0.24, 0.24, 0.74, 1.28, 1.6]) { c.moveTo(X(x), 0); c.lineTo(X(x), h); } c.moveTo(0, h * 0.74); c.lineTo(w, h * 0.74); c.stroke(); // Blechstöße mit Nieten
  for (const x of [-1.6, -1.28, -0.74, -0.24, 0.24, 0.74, 1.28, 1.6]) for (let i = 1; i < 14; i++) for (const e of [-11, 11]) { c.fillStyle = '#00000055'; kreis(c, X(x) + e + 1.5, h * i / 14 + 1.5, 4.5); c.fill(); c.fillStyle = '#c8c4b4'; kreis(c, X(x) + e, h * i / 14, 3.6); c.fill(); }
  for (let i = 0; i < 150; i++) { const x = r() * w, y = r() < 0.5 ? r() * h * 0.12 : r() * h, q = 1.5 + r() * r() * 13; c.fillStyle = i % 3 ? '#8c8f90' : '#5c3a2466'; klecks(c, x, y, q, i, 9, 0.9); c.fill(); } gebraucht(c, w, h, 90); });
function baueRakete(ctx) {
  const g = new T.Group(), k = bausatz(ctx), H = 2.55, RX = 1.0, ZR = 0.05, R = 0.235, rot = 0x9c2a1f;
  const pkt = (s, v, ob, off = 0) => { const a = Math.sqrt(s * s + 0.012), x = s * 1.85, tiefe = 1.06 - 0.46 * a, end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 30)), 0.5), prof = 2.6 * Math.sqrt(v) * (1 - v) * end, yy = (ob ? 0.085 : -0.04) * prof + (ob ? off : -off); return [x, H + 0.3 * Math.pow(Math.max(0, a - 0.6), 1.3) + yy, -0.5 + 0.34 * a + v * tiefe]; };
  for (const ob of [true, false]) g.add(netz(ctx, druckhaut('raketenfluegel' + ob, { map: blechBild(ob), rauh: 0.42, surf: 'metall', metall: 0.25 }), (u, v) => pkt(u * 2 - 1, v * v, ob), 56, 14, { uv: (u, v) => [ob ? u : 1 - u, 1 - v * v], um: !ob }));
  for (const e of [-1, 1]) { const f = lage(e * RX, H, ZR, -PI / 2); k.frame(f); // örtlich: +Y nach vorn, +Z nach oben
    k.dreh('stahl', 0xb9bcbd, [[0.1, -1.0], [0.135, -0.98], [0.175, -0.88], [0.222, -0.6], [R, -0.3], [R, 0.08], [R + 0.008, 0.085], [R + 0.008, 0.115], [R, 0.12], [R, 0.5], [0.226, 0.62]], 0, 0, 0, 32);
    k.dreh('blech', rot, [[0.226, 0.6], [0.233, 0.61], [0.231, 0.65], [0.2, 0.86], [0.145, 1.06], [0.07, 1.2], [0.03, 1.235]], 0, 0, 0, 28); k.dreh('stahl', 0xc79c4a, [[0.03, 1.225], [0.034, 1.25], [0.014, 1.27], [0.012, 1.34], [0.022, 1.36], [0.016, 1.385], [0, 1.39]], 0, 0, 0, 12);
    k.dreh('stahl', 0x6d6f70, [[0.075, -0.94], [0.1, -1.0], [0.135, -1.12], [0.145, -1.12], [0.112, -0.99], [0.1, -0.93]], 0, 0, 0, 24); // Düse
    for (const y of [-0.62, 0.5]) { k.torus('stahl', 0x9b9e9f, y < 0 ? 0.22 : R, 0.009, 0, y, 0, PI / 2, 0, 0, PI * 2, 32); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + 0.2, q = y < 0 ? 0.229 : R; k.put('stahl', 0xd0d2d2, new T.IcosahedronGeometry(0.009, 0), Math.cos(a) * q, y + 0.035, Math.sin(a) * q); } }
    for (const y of [0.24, 0.37]) k.dreh('blech', 0x22566b, [[R, y - 0.025], [R + 0.003, y - 0.024], [R + 0.003, y + 0.024], [R, y + 0.025]], 0, 0, 0, 32);
    const flosse = new T.Shape(); flosse.moveTo(0.17, -0.42); flosse.quadraticCurveTo(0.33, -0.6, 0.47, -0.98); flosse.lineTo(0.5, -1.24); flosse.quadraticCurveTo(0.34, -1.06, 0.13, -0.95); for (const a of [PI / 2, PI / 2 + 2.094, PI / 2 - 2.094]) k.platte('blech', rot, flosse, 0.016, 0, 0, 0, 0, -a, 0, 0.004, 6);
    for (const s of [-1, 1]) { k.put('stahl', 0xc79c4a, new T.TorusGeometry(0.066, 0.014, 6, 20), s * (R - 0.004), 0.31, 0, 0, PI / 2, 0); k.kugel('glas', 0x16242c, 0.058, 0.3, 1, 1, s * (R - 0.004), 0.31, 0, 14); } // Bullaugen
    k.frame(null);
    // Klebeband: über die Rakete gespannt und auf dem Flügel festgedrückt, dazu Wickel um den Rumpf
    const D = 0.44, th = Math.acos(R / D), band = (z0, dreh, ob, l) => { const v = ob ? 1 : -1, f = (u, b) => { const t = u * 2 - 1, a = Math.abs(t), q = Math.sign(t); let x, y = 0; if (a < 0.4) { const w = a / 0.4 * (PI / 2 - th - 0.09); x = Math.sin(w) * (R + 0.006); y = Math.cos(w) * (R + 0.006); } else if (a < 0.72) { const w = PI / 2 - th - 0.09, m = (a - 0.4) / 0.32; x = mix(Math.sin(w) * (R + 0.006), D, m); } else x = D + (a - 0.72) / 0.28 * l; const X = e * RX + q * x, z = z0 + dreh * q * x + (b - 0.5) * 0.105 + 0.004 * Math.sin(u * 40) * (b - 0.5) * 2, s = X / 1.85, ze = z - (-0.5 + 0.34 * Math.abs(s)), vv = Math.min(0.99, Math.max(0.01, ze / (1.06 - 0.46 * Math.abs(s)))), auf = pkt(s, vv, ob, 0.005)[1]; if (a >= 0.72) return [X, auf, z]; const wy = Math.cos(PI / 2 - th - 0.09) * (R + 0.006); const yy = a < 0.4 ? H + v * y : mix(H + v * wy, auf, (a - 0.4) / 0.32); return [X, yy + v * 0.0025 * Math.sin(u * 31 + b * 5), z]; }; k.flaeche('poly', 0x8d9294, f, 36, 2, { um: ob, ton: (u, b) => 0.88 + 0.16 * Math.abs(Math.sin(u * 23 + b * 3)) }); };
    band(-0.12, 0.07, true, 0.14); band(0.24, -0.1, true, 0.18); band(-0.1, -0.06, false, 0.13); band(0.25, 0.08, false, 0.16);
    for (const [y, s] of [[-0.42, 0.12], [-0.36, -0.1], [0.44, 0.09]]) k.flaeche('poly', 0x959a9c, (u, b) => { const a = u * PI * 2, q = R + 0.006 + 0.0025 * Math.sin(a * 9 + b * 4) + (y < -0.4 ? -0.006 : 0); return [e * RX + Math.cos(a) * q, H + Math.sin(a) * q, ZR - y - s * Math.cos(a + 1) * 0.5 + (b - 0.5) * 0.09]; }, 40, 2, { um: true, ton: (u, b) => 0.9 + 0.14 * Math.abs(Math.sin(u * 27 + b * 3)) });
    // Flügelspitze: stehendes Blech mit Lampe
    { const p = pkt(e * 0.985, 0.5, true), s = new T.Shape(); s.moveTo(-0.3, -0.03); s.quadraticCurveTo(-0.22, 0.24, 0.14, 0.3); s.lineTo(0.3, 0.3); s.quadraticCurveTo(0.22, 0.1, 0.3, -0.03); k.platte('blech', rot, s, 0.014, p[0], p[1], p[2], 0, -PI / 2, 0, 0.004, 6); k.kugel('glut', 0xffa53a, 0.026, 1, 1, 1.5, p[0], p[1] + 0.31, p[2] + 0.2, 10); k.cyl('stahl', 0x8e9190, 0.02, 0.02, 0.03, p[0], p[1] + 0.29, p[2] + 0.2, 10); }
    // Leinen: Ringe am Rumpf, Augen am Flügel
    const G = GURTE[e < 0 ? 0 : 1]; for (const z of [-0.44, 0.52]) { k.torus('stahl', 0xa7aaa9, 0.02, 0.005, e * RX * 0.985, H - R - 0.018, z, 0, 0, 0, PI * 2, 12); k.stab('stoff', 0xb9b6a4, G, [e * RX * 0.985, H - R - 0.036, z], 0.0036, 4); }
    for (const [s, v] of [[0.84, 0.25], [0.84, 0.72], [0.2, 0.2], [0.2, 0.75]]) { const p = pkt(e * s, v, false); k.torus('stahl', 0xa7aaa9, 0.014, 0.004, p[0], p[1] - 0.01, p[2], 0, 0, 0, PI * 2, 10); k.stab('stoff', 0xa23a2c, G, [p[0], p[1] - 0.022, p[2]], 0.003, 4); } }
  tragegurte(ctx, k, 0x3a3d44, 0xa8372a); schlaufenLeine(k, 0xa8372a); k.into(g);
  // Aufziehschlüssel (dreht sich)
  const schluessel = new T.Group(), sk = bausatz(ctx); schluessel.position.fromArray(pkt(0, 0.62, true, -0.01)); sk.cyl('stahl', 0xc79c4a, 0.045, 0.04, 0.03, 0, 0.015, 0, 18); sk.cyl('stahl', 0xc79c4a, 0.019, 0.019, 0.2, 0, 0.12, 0, 12); for (const e of [-1, 1]) sk.put('stahl', 0xc79c4a, new T.TorusGeometry(0.075, 0.017, 7, 24).scale(1.15, 0.9, 1), e * 0.088, 0.27, 0); sk.cyl('stahl', 0xc79c4a, 0.026, 0.026, 0.09, 0, 0.24, 0, 12); sk.into(schluessel); g.add(schluessel);
  const flammen = new T.Group(), fg = flammeGeo(); for (const e of [-1, 1]) { const m = ctx.mesh(fg, flammeMat()); m.castShadow = m.receiveShadow = false; m.position.set(e * RX, H, ZR + 1.06); flammen.add(m); } g.add(flammen);
  g.userData = { name: 'Spielzeugrakete', update(t) { schluessel.rotation.y = -t * 2.4; const f = flammen.children; for (let i = 0; i < 2; i++) { const q = t * 23 + i * 2.1, b = 0.9 + 0.1 * Math.sin(q * 1.31) + 0.06 * Math.sin(q * 2.7 + 1); f[i].scale.set(b, b, 0.86 + 0.2 * Math.sin(q) + 0.1 * Math.sin(q * 1.73 + i)); f[i].rotation.z = q * 0.35; } } };
  g.userData.update(0); return g;
}

// =====================================================================================
// 2) Roter Teppich: vorn noch aufgerollt, Goldkordel an den Kanten, Fransen hinten, Absperrpfosten auf den Ecken
const teppichBild = () => bild('teppich', 512, 2048, (c, w, h) => { const r = zufall(19); c.fillStyle = '#8f1119'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#b3202822' : '#5c080f2a'; c.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 14); } for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#c2303412' : '#4d060c1c'; klecks(c, r() * w, r() * h, 40 + r() * 90, i, 14, 0.5); c.fill(); } // Flor, Strichrichtung
  for (const s of [0, 1]) for (const [x, b] of [[0.075, 0.03], [0.118, 0.009]]) { c.fillStyle = '#b98d3a'; c.fillRect(w * (s ? 1 - x - b : x), 0, w * b, h); for (let y = 0; y < h; y += 7) { c.fillStyle = '#6b4a1866'; c.fillRect(w * (s ? 1 - x - b : x), y, w * b, 2); } }
  c.fillStyle = '#b98d3a'; c.fillRect(0, h * 0.965, w, h * 0.012); });
function baueTeppich(ctx) {
  const g = new T.Group(), k = bausatz(ctx), H = 2.5, B = 1.25, ZV = -1.45, ZH = 1.75, F = 34, W = 46, N = F + W, GOLD = 0xc39a4c, KORDEL = 0xb08a3a;
  const wo = (z, t) => 0.055 * Math.sin(z * 2.3 - t * 2.4) + 0.02 * Math.sin(z * 4.3 - t * 3.7 + 1), steig = (z, t) => 0.1265 * Math.cos(z * 2.3 - t * 2.4) + 0.086 * Math.cos(z * 4.3 - t * 3.7 + 1);
  const rR = (q) => 0.25 - 0.05 * q * 2.3; // Rolle: Halbmesser über 2,3 Umdrehungen
  /** Längsschnitt: j = 0 Hinterkante … F Beginn der Rolle … N Rollenkern → [z, y, Tangente z, Tangente y]. */
  const profil = (j) => { if (j <= F) { const z = mix(ZH, ZV, j / F), q = Math.max(0, z - 1.25); return [z, H - 0.3 * q * q, -1, 0.6 * q]; } const q = (j - F) / W, a = q * 2.3 * PI * 2, r = rR(q); return [ZV - Math.sin(a) * r, H + rR(0) - Math.cos(a) * r, -Math.cos(a), Math.sin(a)]; };
  const NX = 8, P = [], NO = [], U = [], I = []; for (const ob of [1, -1]) { const o = P.length / 3; for (let j = 0; j <= N; j++) { const [z, y, tz, ty] = profil(j), l = Math.hypot(tz, ty); for (let i = 0; i <= NX; i++) { P.push((i / NX * 2 - 1) * B, y - (ob < 0 ? 0.018 * -tz / l : 0), z - (ob < 0 ? 0.018 * ty / l : 0)); NO.push(0, ob * -tz / l, ob * ty / l); U.push(i / NX, j / N); if (i && j) { const a = o + (j - 1) * (NX + 1) + i - 1, b = a + NX + 1; if (ob > 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); } } } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(NO, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  g.add(ctx.mesh(geo, gewebe('teppich', { map: teppichBild(), rauh: 0.96, durch: 0.12, kaestchen: 0 })));
  // Kordel an den Längskanten (gedreht) und an der Rolle, Fransen, Querrohre und Leinen: alles wogt mit dem Teppich
  for (const e of [-1, 1]) { const p = []; for (let j = 0; j <= N; j += j < F ? 2 : 1) { const [z, y, tz, ty] = profil(j); p.push([e * (B + 0.006), y - 0.009 * -tz, z - 0.009 * ty]); } k.rohr('stoff', KORDEL, p, 0.02, 5, 110);
    const zug = (a, b, tief) => { for (const ph of [0, PI]) { const q = []; for (let i = 0; i <= 100; i++) { const u = i / 100, w = u * 92 + ph; q.push([mix(a[0], b[0], u) + Math.cos(w) * 0.011, mix(a[1], b[1], u) - tief * 4 * u * (1 - u) + Math.sin(w) * 0.011, mix(a[2], b[2], u)]); } k.rohr('stoff', KORDEL, q, 0.0135, 3, 100); } };
    zug([e * 1.06, H + 0.6, -0.98], [e * 1.06, H + 0.6, 1.36], 0.24); if (e > 0) zug([-1.0, H + 0.6, 1.42], [1.0, H + 0.6, 1.42], 0.24);
    for (const z of [-1.15, -0.4, 0.35, 1.1]) { const p = [e * (B + 0.004), H - 0.035, z]; k.torus('stahl', 0xb99a55, 0.018, 0.004, p[0], p[1] - 0.012, p[2], 0, 0, 0, PI * 2, 10); k.stab('stoff', 0x8a6a2c, GURTE[e < 0 ? 0 : 1], [p[0], p[1] - 0.028, p[2]], 0.0036, 4); } }
  for (const z of [-1.15, -0.4, 0.35, 1.1]) k.stab('stahl', 0xb99a55, [-B - 0.01, H - 0.032, z], [B + 0.01, H - 0.032, z], 0.013, 8);
  { const [z, y] = profil(0); k.riemen('stoff', KORDEL, [[-B, y - 0.009, z + 0.006], [B, y - 0.009, z + 0.006]], 0.03, 0.012, [0, 0.9, 0.3], false); for (let i = 0; i < 64; i++) { const x = mix(-B + 0.02, B - 0.02, i / 63), r = ctx.rng, a = [x, y - 0.012, z + 0.012], b = [x + (r() - 0.5) * 0.012, y - 0.055, z + 0.05]; k.kugel('stoff', KORDEL, 0.012, 1, 1, 1, b[0], b[1], b[2], 5); k.stab('stoff', KORDEL, a, b, 0.006, 4); for (const q of [-1, 1]) k.stab('stoff', KORDEL, b, [b[0] + q * 0.009 + (r() - 0.5) * 0.02, b[1] - 0.09 - r() * 0.03, b[2] + 0.1 + r() * 0.03], 0.0055, 3); } }
  tragegurte(ctx, k, 0x5a1418, 0xb08a3a); schlaufenLeine(k, 0xb08a3a); const weich = new T.Group(); k.into(weich); g.add(weich);
  // Pfosten: Messing, Tellerfuß, Kugelknauf mit Ringen für die Kordel; vorderes und hinteres Paar je eine Gruppe
  const paare = [-0.98, 1.4].map((z) => { const p = new T.Group(), pk = bausatz(ctx); for (const e of [-1, 1]) { const x = e * 1.06; pk.dreh('stahl', GOLD, [[0.125, 0], [0.13, 0.006], [0.13, 0.016], [0.12, 0.024], [0.06, 0.038], [0.032, 0.06], [0.021, 0.085], [0.02, 0.09], [0.02, 0.56], [0.03, 0.565], [0.03, 0.635], [0.02, 0.64], [0.02, 0.665], [0.034, 0.672], [0.034, 0.682], [0.018, 0.69], [0.018, 0.7]], x, H, 0, 20); pk.kugel('stahl', GOLD, 0.045, 1, 1, 1, x, H + 0.735, 0, 16); pk.torus('stahl', GOLD, 0.02, 0.005, x, H + 0.6, z < 0 ? 0.036 : -0.036, 0, PI / 2, 0, PI * 2, 12); if (z > 0) pk.torus('stahl', GOLD, 0.02, 0.005, x - e * 0.036, H + 0.6, 0.01, 0, 0, 0, PI * 2, 12); } pk.into(p); p.position.z = z; g.add(p); return p; });
  // Verformung ohne neue Felder: Ausgangshöhen bleiben stehen, je Bild werden nur Höhen und Neigungen neu gesetzt
  const anteil = (y) => Math.min(1, Math.max(0, (y - 0.76) / (H - 0.063 - 0.76))), netze = weich.children.map(m => { const p = m.geometry.attributes.position, y0 = new Float32Array(p.count), a = new Float32Array(p.count); let mal = 0; for (let i = 0; i < p.count; i++) { y0[i] = p.getY(i); a[i] = anteil(y0[i]); if (a[i] > 0) mal = 1; } return { p, y0, a, mal }; });
  const tp = geo.attributes.position, tn = geo.attributes.normal, ty0 = new Float32Array(tp.count), reihe = NX + 1; for (let i = 0; i < tp.count; i++) ty0[i] = tp.getY(i);
  g.userData = { name: 'Roter Teppich', update(t) {
    const p = tp.array, n = tn.array; for (let j = 0; j < 2 * (N + 1); j++) { const o = j * reihe, z = p[o * 3 + 2], w = wo(z, t), flach = j % (N + 1) < F, s = steig(z, t) - (z > 1.25 ? 0.6 * (z - 1.25) : 0), l = (j > N ? -1 : 1) / Math.sqrt(1 + s * s); for (let i = o; i < o + reihe; i++) { p[i * 3 + 1] = ty0[i] + w; if (flach) { n[i * 3 + 1] = l; n[i * 3 + 2] = -s * l; } } }
    tp.needsUpdate = tn.needsUpdate = true;
    for (let q = 0; q < netze.length; q++) { const m = netze[q]; if (!m.mal) continue; const v = m.p.array, y0 = m.y0, a = m.a; for (let i = 0; i < a.length; i++) if (a[i]) v[i * 3 + 1] = y0[i] + a[i] * wo(v[i * 3 + 2], t); m.p.needsUpdate = true; }
    for (let i = 0; i < 2; i++) { const q = paare[i], z = q.position.z; q.position.y = wo(z, t); } } };
  g.userData.update(0); return g;
}

// =====================================================================================
// 3) Goldschirm: stark gewölbter Flächenschirm aus Lamé mit Rautensteppung, Hermelinkante und Kristallen an den Leinen
const rautenBild = (unten) => bild('rauten' + unten, 2048, 1024, (c, w, h) => { const nx = 20, ny = 8, a = w / nx, b = h / ny; c.fillStyle = '#d9a63a'; c.fillRect(0, 0, w, h);
  for (let j = -1; j <= ny * 2; j++) for (let i = -1; i <= nx; i++) { const x = (i + (j % 2 ? 0.5 : 0) + 0.5) * a, y = j * b / 2, g = c.createRadialGradient(x - a * 0.12, y - b * 0.2, 2, x, y, a * 0.56); g.addColorStop(0, unten ? '#ffdf8c' : '#f6cf74'); g.addColorStop(0.45, '#dca83c'); g.addColorStop(0.85, '#b98527'); g.addColorStop(1, '#8f601a'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - b / 2); c.lineTo(x + a / 2, y); c.lineTo(x, y + b / 2); c.lineTo(x - a / 2, y); c.fill();
    c.strokeStyle = '#f7e2a855'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - a * 0.43, y); c.lineTo(x, y - b * 0.43); c.lineTo(x + a * 0.43, y); c.stroke(); }
  const z = []; for (let i = -ny; i <= nx + ny; i++) z.push([[i * a, 0], [i * a + ny * a, h]], [[i * a, 0], [i * a - ny * a, h]]); for (const q of z) naht(c, q, 5, 'rgba(255,240,190,.7)', 'rgba(60,34,6,.35)');
  gebraucht(c, w, h, 70); schirmNaehte(c, w, h, 10); });
function baueGold(ctx) {
  const g = new T.Group(), k = bausatz(ctx), Z = 10, rng = ctx.rng;
  const gold = (n, d) => { const m = gewebe('gold' + n, { map: rautenBild(n === 'U'), rauh: 0.56, durch: d, kaestchen: 0, surf: 'polymer' }); m.metalness = n === 'O' ? 0.85 : 0.5; return m; };
  const f = fluegel(ctx, { zellen: Z, H: 2.65, AR: 2.12, halb: 1.92, tiefe: 1.3, dicke: 0.24, vor: 0.24, oben: gold('O', 0.25), unten: gold('U', 0.6) }); for (const m of f.netze) g.add(m);
  // Pelzkante: Wulst um die Nase, darauf Haarbüschel; schwarze Schwanzspitzen wie bei Hermelin
  const kante = (s) => { const a = f.punkt(s, 0.012, true), b = f.punkt(s, 0.05, false); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.012, Math.min(a[2], b[2]) - 0.005]; }, wulst = (s, a, r) => { const p = kante(s), w = s * Math.asin(1.92 / 2.12); return [p[0] + Math.sin(w) * Math.cos(a) * r, p[1] + Math.cos(w) * Math.cos(a) * r, p[2] + Math.sin(a) * r]; };
  const P = [], C = [], I = [], farbe = new T.Color(), punkt = (p, c) => { P.push(...p); C.push(c.r, c.g, c.b); }, hell = new T.Color(0xe9e2d2), grau = new T.Color(0xa99c86), schwarz = new T.Color(0x15110e), NS = 110, NA = 9;
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NA; j++) { const s = i / NS * 2.02 - 1.01, r = 0.066 + 0.012 * Math.sin(i * 1.9 + j * 2.4) + 0.006 * Math.sin(i * 4.7); punkt(wulst(s, j % NA / NA * PI * 2, r), farbe.copy(grau).lerp(hell, 0.45)); if (i && j) { const a = (i - 1) * (NA + 1) + j - 1, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const haar = [], radial = (s, a) => { const w = s * Math.asin(1.92 / 2.12); return [Math.sin(w) * Math.cos(a), Math.cos(w) * Math.cos(a), Math.sin(a)]; };
  for (let i = 0; i < 3400; i++) { const fleck = i < 320, b = i / 16 | 0, q = fleck ? (b + 0.5) / 20 * 2 - 1 + (rng() - 0.5) * 0.02 : rng() * 2.02 - 1.01, a = fleck ? 4.6 + (b % 3 - 1) * 0.8 + (rng() - 0.5) * 0.3 : rng() * PI * 2, l = fleck ? 0.03 : 0.012 + rng() * 0.022, o = P.length / 3, da = 0.04 + rng() * 0.05, ds = 0.0045, dir = Math.cos(a) > 0 ? 1 : -1; // nach hinten gekämmt
    const x = [wulst(q - ds, a - da * dir, 0.068), wulst(q + ds, a - da * dir, 0.068), wulst(q + (rng() - 0.5) * 0.022, a + dir * (0.55 + rng() * 0.45), 0.07 + l)], n = radial(q, a), u = x[1].map((v, i) => v - x[0][i]), v = x[2].map((v, i) => v - x[0][i]), aussen = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0;
    farbe.copy(grau).lerp(hell, 0.25 + rng() * 0.6); punkt(x[0], fleck ? schwarz : farbe); punkt(x[1], fleck ? schwarz : farbe); punkt(x[2], fleck ? schwarz : hell); if (aussen) I.push(o, o + 1, o + 2); else I.push(o, o + 2, o + 1); haar.push([o, n]); }
  { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); q.setIndex(I); q.computeVertexNormals(); for (const [o, n] of haar) for (let i = 0; i < 3; i++) q.attributes.normal.setXYZ(o + i, ...n); g.add(ctx.mesh(q, gewebe('hermelin', { vertexColors: true, rauh: 1, durch: 0.4, kaestchen: 0 }))); }
  leinen(k, f, Z, [0x9a7a34, 0x9a7a34, 0x7d6430]); tragegurte(ctx, k, 0x2a211c, 0xb08a3a);
  // Hinterkante: Goldborte; an den Enden Quasten
  { const p = []; for (let i = 0; i <= 60; i++) p.push(f.punkt(i / 30 - 1, 1, false)); k.rohr('stoff', 0xb08a3a, p, 0.014, 5, 120); }
  for (const e of [-1, 1]) for (const u of [0.45, 0.98]) { const p = f.punkt(e, u, false), y = p[1]; k.stab('stoff', 0xb08a3a, p, [p[0], y - 0.09, p[2]], 0.006, 5); k.kugel('stoff', 0xb08a3a, 0.03, 1, 1, 1, p[0], y - 0.11, p[2], 10); k.torus('stahl', 0xc9a04c, 0.022, 0.006, p[0], y - 0.14, p[2], PI / 2, 0, 0, PI * 2, 12); k.dreh('stoff', 0xa88236, [[0, -0.3], [0.045, -0.295], [0.04, -0.2], [0.02, -0.14], [0, -0.135]], p[0], y, p[2], 12); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.stab('stoff', 0xc09a4a, [p[0] + Math.cos(a) * 0.024, y - 0.145, p[2] + Math.sin(a) * 0.024], [p[0] + Math.cos(a) * 0.05, y - 0.31, p[2] + Math.sin(a) * 0.05], 0.005, 3); } }
  // Kristalle: geschliffene Tropfen an den Leinenknoten, Perlen darunter
  const kr = bausatz(ctx), stein = (p, r, farbe) => { const q = new T.LatheGeometry([[0, -1.5], [0.62, -0.75], [1, 0], [0.8, 0.42], [0.42, 0.7], [0, 0.72]].map(([a, b]) => new T.Vector2(a * r, b * r)), 8).toNonIndexed(); q.deleteAttribute('normal'); q.computeVertexNormals(); kr.put('stahl', farbe, q, p[0], p[1], p[2], 0, rng() * 3, 0); }, h = Z / 2;
  for (const e of [-1, 1]) { const G = GURTE[e < 0 ? 0 : 1]; [0.1, 0.4, 0.68].forEach((u, r) => { const start = [G[0], G[1], (r - 1) * 0.022]; for (let gr = 0; gr < 3; gr++) { const z = [gr * 2 + 0.0001, gr * 2 + 1, gr * 2 + 2].map(n => n * e / h).filter(s => Math.abs(s) <= 1.001 && !(gr && Math.abs(s) * h < gr * 2 + 0.5)).map(s => f.punkt(s, u, false)), m = [0, 1, 2].map(i => start[i] + (z.reduce((a, p) => a + p[i], 0) / z.length - start[i]) * 0.66); stein(m, 0.034, 0xf2f7ff); for (const q of [0.55, 0.68, 0.8, 0.9]) stein(start.map((a, i) => mix(a, m[i], q)), 0.013, q === 0.8 ? 0xf0d9a0 : 0xe6eefc); } }); }
  eigenerStoff(g, kr, ctx.toon(0xffffff, { surf: false, vertexColors: true, metalness: 0.85, roughness: 0.06, roh: true }));
  k.into(g); g.userData = { name: 'Goldschirm' }; return g;
}

// =====================================================================================
// 4) Sechs Saiten: Drachenflieger als riesige E-Gitarre, der Korpus ist der Flügel, der Hals zeigt nach vorn
const UMRISS = [[0, -0.6], [0.17, -0.6], [0.29, -0.4], [0.6, -0.58], [0.98, -0.95], [1.1, -0.55], [1.06, -0.12], [1.42, 0.2], [1.86, 0.74], [1.38, 0.74], [0.75, 0.66], [0.3, 0.84], [0, 0.9], [-0.3, 0.86], [-0.8, 0.76], [-1.4, 0.92], [-1.78, 0.96], [-1.46, 0.3], [-1.1, -0.08], [-1.16, -0.55], [-1.12, -1.2], [-0.62, -0.68], [-0.29, -0.42], [-0.17, -0.6]];
const korpusBild = () => bild('korpus', 256, 1024, (c, w, h) => { const v = c.createLinearGradient(0, h, 0, 0); v.addColorStop(0, '#c9822a'); v.addColorStop(0.3, '#bd6a20'); v.addColorStop(0.56, '#96281a'); v.addColorStop(0.8, '#4a0d0e'); v.addColorStop(0.92, '#150708'); v.addColorStop(1, '#0c0606'); c.fillStyle = v; c.fillRect(0, 0, w, h); });
function baueGitarre(ctx) {
  const g = new T.Group(), gi = new T.Group(), k = bausatz(ctx), D = 0.075, CHROM = 0xc6c9ca, MZ = 0.12;
  const kurve = new T.CatmullRomCurve3(UMRISS.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal'), NU = 112, rand = []; for (let i = 0; i <= NU; i++) { const p = kurve.getPoint(i % NU / NU); rand.push([p.x, p.z]); }
  const biege = (x) => 0.24 * Math.pow(Math.max(0, Math.abs(x) - 0.8), 2), V = [0, 0.35, 0.6, 0.78, 0.89, 0.94, 0.965, 0.985, 1];
  const korpus = (u, v, ob) => { const [x, z] = rand[Math.round(u * NU)], q = V[Math.round(v * 8)], X = x * q, n = Math.max(0, (q - 0.93) / 0.07), h = D * (n ? Math.sqrt(Math.max(0, 1 - n * n)) * 0.75 + 0.25 * (1 - n) : 1); return [X, biege(X) + (ob ? h : -h), MZ + (z - MZ) * q]; };
  const tiefeVon = (x, z) => { let d = 9; for (let i = 0; i < NU; i++) { const [a, b] = rand[i], [c, e] = rand[i + 1], px = c - a, pz = e - b, t = Math.min(1, Math.max(0, ((x - a) * px + (z - b) * pz) / (px * px + pz * pz || 1))); d = Math.min(d, Math.hypot(x - a - px * t, z - b - pz * t)); } return d; }; // Abstand zum Rand: der Farbverlauf folgt dem Umriss
  const lack = druckhaut('korpus', { map: korpusBild(), rauh: 0.17, surf: 'holz' }); for (const ob of [true, false]) gi.add(netz(ctx, lack, (u, v) => korpus(u, v, ob), NU, 8, { uv: (u, v) => { const p = korpus(u, v, ob); return [u, Math.max(0.01, 1 - tiefeVon(p[0], p[2]) / 0.52)]; }, um: ob }));
  k.rohr('poly', 0xd8cfb4, rand.map(([x, z]) => [x, biege(x), z]), 0.013, 4, 160); // Einfassung
  // Schlagbrett
  { const sb = new T.CatmullRomCurve3([[0.16, -0.36], [0.4, -0.34], [0.68, -0.5], [0.86, -0.66], [0.9, -0.4], [0.82, -0.02], [0.9, 0.34], [0.82, 0.5], [0.5, 0.5], [0.24, 0.42], [0.18, 0.1]].map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal'), p = []; for (let i = 0; i < 48; i++) { const q = sb.getPoint(i / 48); p.push(new T.Vector2(q.x, -q.z)); }
    k.platte('poly', 0xd6cfba, new T.Shape(p), 0.012, 0, D + 0.006, 0, -PI / 2, 0, 0, 0.004); k.platte('poly', 0x1a1a1b, new T.Shape(p.map(q => new T.Vector2((q.x - 0.5) * 1.025 + 0.5, (q.y - 0.02) * 1.025 + 0.02))), 0.006, 0, D + 0.003, 0, -PI / 2, 0, 0, 0.001); for (let i = 0; i < 48; i += 6) k.cyl('stahl', CHROM, 0.011, 0.011, 0.006, (p[i].x - 0.5) * 0.93 + 0.5, D + 0.014, -((p[i].y - 0.02) * 0.93 + 0.02), 8); }
  // Hals, Griffbrett, Bünde, Einlagen
  const SAT = -2.36, STEG = 0.5, L = STEG - SAT, breit = (z) => mix(0.27, 0.19, (z + 0.3) / (SAT + 0.3)), OB = D + 0.05;
  k.flaeche('holz', 0xb98a50, (u, v) => { const z = mix(-0.28, SAT - 0.02, v), a = u * PI, b = breit(z) / 2, t = 0.085 + 0.03 * stufe(-0.75, -0.55, z); return [Math.cos(a) * b, D + 0.022 - Math.sin(a) * t, z]; }, 12, 12);
  { const s = new T.Shape(); s.moveTo(-breit(-0.32) / 2, 0.32); s.lineTo(breit(-0.32) / 2, 0.32); s.lineTo(breit(SAT) / 2, -SAT); s.lineTo(-breit(SAT) / 2, -SAT); k.platte('holz', 0x3b2418, s, 0.03, 0, D + 0.035, 0, -PI / 2, 0, 0, 0.004); }
  k.box('poly', 0xe0dac6, breit(SAT), 0.05, 0.03, 0, D + 0.04, SAT - 0.012); for (let n = 1; n <= 21; n++) { const z = SAT + L * (1 - Math.pow(2, -n / 12)), zv = SAT + L * (1 - Math.pow(2, -(n - 1) / 12)); k.box('stahl', CHROM, breit(z) - 0.006, 0.009, 0.009, 0, OB + 0.002, z, 0, 0, 0, 0.002); if ([3, 5, 7, 9, 15, 17, 19].includes(n)) k.cyl('poly', 0xe6e2d6, 0.016, 0.016, 0.003, 0, OB + 0.001, (z + zv) / 2, 14); if (n === 12) for (const e of [-1, 1]) k.cyl('poly', 0xe6e2d6, 0.014, 0.014, 0.003, e * 0.055, OB + 0.001, (z + zv) / 2, 14); }
  // Kopfplatte (leicht nach hinten geneigt), sechs Mechaniken
  k.frame(lage(0, D + 0.012, SAT - 0.02, 0.13)); { const s = new T.CatmullRomCurve3([[-0.095, 0], [-0.13, 0.12], [-0.17, 0.24], [-0.15, 0.5], [-0.2, 0.7], [-0.02, 0.62], [0.17, 0.76], [0.14, 0.5], [0.16, 0.24], [0.13, 0.12], [0.095, 0]].map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(44).map(p => new T.Vector2(p.x, p.y)); k.platte('blech', 0x4a0f10, new T.Shape(s), 0.05, 0, -0.004, 0, -PI / 2, 0, 0, 0.007); }
  const kopf = lage(0, D + 0.012, SAT - 0.02, 0.13), pfosten = []; for (let i = 0; i < 6; i++) { const e = i < 3 ? -1 : 1, r = i < 3 ? i : 5 - i, x = e * 0.095, z = -0.18 - r * 0.15; k.cyl('stahl', CHROM, 0.026, 0.026, 0.008, x, 0.024, z, 14); k.dreh('stahl', CHROM, [[0.014, 0], [0.014, 0.03], [0.009, 0.038], [0.009, 0.05], [0.014, 0.058], [0.012, 0.064], [0, 0.064]], x, 0.024, z, 12); k.stab('stahl', CHROM, [x, -0.036, z], [e * 0.215, -0.036, z], 0.008, 8); k.box('stahl', CHROM, 0.05, 0.03, 0.05, x, -0.038, z, 0, 0, 0, 0.006); k.kugel('poly', 0xd8cfb4, 0.036, 1.05, 0.42, 0.85, e * 0.238, -0.036, z, 12); pfosten.push(new T.Vector3(x, 0.068, z).applyMatrix4(kopf).toArray()); }
  k.frame(null);
  // Tonabnehmer, Steg, Saiten
  for (const [z, dr] of [[-0.12, 0], [0.24, 0.09]]) { k.box('stahl', CHROM, 0.36, 0.02, 0.15, 0, D + 0.012, z, 0, dr, 0, 0.005); k.box('poly', 0x161617, 0.32, 0.05, 0.11, 0, D + 0.028, z, 0, dr, 0, 0.01); for (let i = 0; i < 6; i++) for (const q of [-0.024, 0.024]) { const x = (i - 2.5) * 0.044; k.cyl('stahl', CHROM, 0.0095, 0.0095, 0.006, x, D + 0.054, z - x * dr + q, 6); } }
  k.box('stahl', CHROM, 0.36, 0.026, 0.17, 0, D + 0.013, STEG + 0.04, 0, 0, 0, 0.006); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.044, xs = (i - 2.5) * 0.031, r = 0.0062 - i * 0.0006, y = OB + 0.032; k.box('stahl', 0xb0b3b4, 0.034, 0.03, 0.075, x, D + 0.04, STEG + 0.03, 0, 0, 0, 0.005); k.stab('stahl', 0xb0b3b4, [x, D + 0.043, STEG + 0.05], [x, D + 0.043, STEG + 0.115], 0.005, 6); const S = [xs, D + 0.069, SAT - 0.012]; k.stab('stahl', i < 3 ? 0xb8925a : 0xd6d8d9, [x, y, STEG], S, r, 6); k.stab('stahl', i < 3 ? 0xb8925a : 0xd6d8d9, S, pfosten[i], r, 5); k.stab('stahl', 0xb0b3b4, [x, y, STEG], [x, D + 0.02, STEG + 0.03], r, 5); }
  // Vibratohebel, Regler, Schalter
  k.rohr('stahl', CHROM, [[0.15, D + 0.02, STEG + 0.03], [0.17, D + 0.09, STEG + 0.02], [0.24, D + 0.12, STEG - 0.08], [0.36, D + 0.125, STEG - 0.32]], 0.009, 8, 22); k.kugel('poly', 0xd8cfb4, 0.017, 1, 1, 2, 0.363, D + 0.125, STEG - 0.34, 10);
  for (const [x, z] of [[0.56, 0.36], [0.7, 0.26], [0.72, 0.42]]) { k.dreh('poly', 0x19191a, [[0.045, 0], [0.043, 0.012], [0.032, 0.018], [0.03, 0.042], [0.026, 0.046], [0, 0.046]], x, D + 0.01, z, 20); k.box('poly', 0xe6e2d6, 0.005, 0.003, 0.026, x, D + 0.056, z - 0.013, 0, 0, 0, 0); } k.cyl('stahl', CHROM, 0.018, 0.018, 0.012, 0.66, D + 0.016, -0.34, 12); k.stab('stahl', CHROM, [0.66, D + 0.02, -0.34], [0.675, D + 0.065, -0.36], 0.006, 8); k.kugel('poly', 0xd8cfb4, 0.013, 1, 1, 1, 0.677, D + 0.07, -0.363, 8);
  // Rückseite: Halsplatte, Deckel, Querrohr, Gurtknöpfe
  k.box('stahl', CHROM, 0.22, 0.01, 0.2, 0, -D - 0.004, -0.36, 0, 0, 0, 0.003); for (const x of [-0.08, 0.08]) for (const z of [-0.43, -0.29]) k.cyl('stahl', 0x8e9190, 0.014, 0.014, 0.008, x, -D - 0.011, z, 10); k.box('poly', 0x18181a, 0.44, 0.012, 0.26, 0, -D - 0.005, 0.24, 0, 0, 0, 0.004); for (const x of [-0.19, 0.19]) for (const z of [0.14, 0.34]) k.cyl('stahl', CHROM, 0.01, 0.01, 0.006, x, -D - 0.012, z, 8);
  k.stab('stahl', 0xb4b7b6, [-1.05, -D - 0.035, 0.05], [1.05, -D - 0.035, 0.05], 0.02, 12); for (const x of [-1.0, -0.4, 0.4, 1.0]) k.box('poly', 0x1c1e1f, 0.05, 0.06, 0.06, x, -D - 0.02, 0.05, 0, 0, 0, 0.008);
  const augen = [[-1.03, -0.8], [0.92, -0.68], [-1.55, 0.72], [1.55, 0.62], [-0.62, 0.62], [0.58, 0.55]].map(([x, z]) => { const y = biege(x) - D; k.cyl('stahl', CHROM, 0.024, 0.024, 0.008, x, y - 0.002, z, 12); k.torus('stahl', CHROM, 0.017, 0.0045, x, y - 0.018, z, 0, 0, 0, PI * 2, 12); return [x, y - 0.034, z]; }); augen.push([-1.0, -D - 0.055, 0.05], [1.0, -D - 0.055, 0.05]);
  k.into(gi); gi.position.y = 2.55; gi.rotation.x = 0.1; gi.updateMatrix(); const welt = (p) => new T.Vector3(...p).applyMatrix4(gi.matrix).toArray();
  // Klinkenkabel als Schweif: Wendelkabel mit Stecker am losen Ende, schwingt um die Buchse
  const kabel = new T.Group(), kk = bausatz(ctx); kabel.position.set(0.3, 0, 0.85); kk.cyl('stahl', CHROM, 0.034, 0.034, 0.012, 0, 0, 0, 14, PI / 2); kk.cyl('poly', 0x19191a, 0.024, 0.019, 0.1, 0, 0, 0.055, 12, PI / 2); kk.feder('poly', 0x1b1b1d, 0.042, 0.72, 14, 0.0095, 0, 0, 0.13, PI / 2); kk.rohr('poly', 0x1b1b1d, [[0, 0, 0.1], [0.02, 0, 0.115], [0.042, 0, 0.13]], 0.0095, 5); kk.rohr('poly', 0x1b1b1d, [[0.042, 0, 0.85], [0.03, -0.02, 0.9], [0, -0.03, 0.96]], 0.0095, 5); kk.cyl('poly', 0x19191a, 0.018, 0.024, 0.11, 0, -0.03, 1.01, 12, PI / 2); kk.stab('stahl', 0xc9a95a, [0, -0.03, 1.06], [0, -0.03, 1.16], 0.011, 10); kk.dreh('stahl', 0xc9a95a, [[0.006, 0], [0.012, 0.012], [0, 0.034]], 0, -0.03, 1.16, 10, PI / 2); kk.into(kabel); gi.add(kabel); g.add(gi);
  const lk = bausatz(ctx); for (const p of augen) leine(lk, welt(p), 0x2a2a2c, 0.0036); tragegurte(ctx, lk, 0x201c1a, 0x8f2a1c); schlaufenLeine(lk, 0x8f2a1c); lk.into(g);
  g.userData = { name: 'Sechs Saiten', update(t) { kabel.rotation.x = 0.42 + 0.1 * Math.sin(t * 2.6); kabel.rotation.y = 0.18 * Math.sin(t * 1.9 + 0.6); } };
  g.userData.update(0); return g;
}

// =====================================================================================
// 5) Bratpfanne: gusseiserne Pfanne kopfüber als Rundkappe, innen ein Spiegelei aus Stoff, am Griff baumelt der Pfannenwender
const eiBild = () => bild('ei', 1024, 1024, (c, w, h) => { const r = zufall(8), g = c.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5); g.addColorStop(0, '#efece2'); g.addColorStop(0.8, '#e9e4d4'); g.addColorStop(0.92, '#dcc796'); g.addColorStop(0.975, '#a8702f'); g.addColorStop(1, '#6d3f18'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const a = r() * 6.3, d = (0.38 + r() * 0.12) * w; c.fillStyle = i % 2 ? '#8a562444' : '#f4eedd77'; klecks(c, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 4 + r() * 15, i); c.fill(); } for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = r() * 0.42 * w; c.strokeStyle = '#b9b19a55'; c.lineWidth = 2; kreis(c, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 5 + r() * 16); c.stroke(); }
  gebraucht(c, w, h, 90); const n = (q) => { const p = []; for (let i = 0; i <= 80; i++) p.push([w / 2 + Math.cos(i / 80 * 6.2832) * w * q, h / 2 + Math.sin(i / 80 * 6.2832) * w * q]); naht(c, p, 7, 'rgba(120,110,90,.8)'); }; n(0.455); });
function bauePfanne(ctx) {
  const g = new T.Group(), k = bausatz(ctx), guss = bausatz(ctx), GUSS = 0x2b2a2a, H = 2.3;
  // Pfannenkörper als geschlossenes Drehteil, links und rechts ein Ausguss
  { const pr = [[0, 0.5], [0.7, 0.5], [1.25, 0.5], [1.33, 0.485], [1.385, 0.44], [1.66, 0.03], [1.67, 0.008], [1.69, 0], [1.715, 0.004], [1.725, 0.02], [1.725, 0.05], [1.71, 0.065], [1.455, 0.47], [1.42, 0.53], [1.37, 0.56], [1.33, 0.572], [1.3, 0.572], [1.285, 0.556], [1.06, 0.556], [1.05, 0.549], [1.035, 0.549], [1.025, 0.556], [0.72, 0.556], [0.71, 0.549], [0.695, 0.549], [0.685, 0.556], [0.36, 0.556], [0.35, 0.549], [0.335, 0.549], [0.325, 0.556], [0, 0.556]], q = new T.LatheGeometry(pr.map(([r, y]) => new T.Vector2(r, y)), 72), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), w = Math.abs(z / (r || 1)), s = r > 1.3 && Math.abs(x) > 1 ? Math.exp(-w * w / 0.012) * stufe(0.35, 0, y) : 0; p.setXYZ(i, x * (1 + 0.075 * s), y - 0.012 * s, z); } guss.put('stahl', GUSS, k.weich(q, 0.55), 0, H, 0); }
  // Gegengriff vorn
  { const s = new T.Shape(); s.moveTo(-0.3, 0); s.quadraticCurveTo(-0.24, 0.17, -0.1, 0.19); s.lineTo(0.1, 0.19); s.quadraticCurveTo(0.24, 0.17, 0.3, 0); s.lineTo(-0.3, 0); const l = new T.Path(); l.moveTo(-0.15, 0.06); l.quadraticCurveTo(-0.13, 0.125, -0.07, 0.13); l.lineTo(0.07, 0.13); l.quadraticCurveTo(0.13, 0.125, 0.15, 0.06); l.lineTo(-0.15, 0.06); s.holes.push(l); guss.platte('stahl', GUSS, s, 0.05, 0, H + 0.05, -1.665, -PI / 2, 0, 0, 0.012, 8); }
  // Griff: gegossener Ansatz, Messingzwinge, gedrechseltes Holz, Öse. Örtlich +Y = nach hinten
  for (const q of [k, guss]) q.frame(lage(0, H + 0.13, 1.56, PI / 2 + 0.03)); { const s = new T.Shape(); s.moveTo(-0.2, 0); s.quadraticCurveTo(-0.075, 0.12, -0.065, 0.36); s.lineTo(0.065, 0.36); s.quadraticCurveTo(0.075, 0.12, 0.2, 0); guss.platte('stahl', GUSS, s, 0.085, 0, 0, 0, 0, 0, 0, 0.018, 10); }
  guss.dreh('stahl', GUSS, [[0, 0.3], [0.07, 0.3], [0.078, 0.32], [0.078, 0.4], [0, 0.4]], 0, 0, 0, 20); k.dreh('stahl', 0xb98f45, [[0.07, 0.39], [0.081, 0.392], [0.082, 0.45], [0.076, 0.458], [0.07, 0.458]], 0, 0, 0, 24);
  k.dreh('holz', 0x8a5a30, [[0.06, 0.45], [0.072, 0.455], [0.078, 0.5], [0.068, 0.6], [0.07, 0.75], [0.086, 1.0], [0.09, 1.15], [0.08, 1.32], [0.066, 1.43], [0.072, 1.5], [0.074, 1.55], [0.06, 1.59], [0, 1.6]], 0, 0, 0, 24, 0, 0, 0, 0.9); for (const y of [0.62, 0.66, 1.4]) k.torus('holz', 0x3a2414, y < 1 ? 0.0675 : 0.0695, 0.004, 0, y, 0, PI / 2, 0, 0, PI * 2, 24);
  k.cyl('stahl', 0x6d6f70, 0.03, 0.022, 0.04, 0, 1.61, 0, 14); k.torus('stahl', 0x6d6f70, 0.055, 0.011, 0, 1.675, 0, 0, PI / 2, 0, PI * 2, 24); k.frame(null);
  // Spiegelei: gefülltes Segeltuch, mit Bandschlaufen in der Pfanne verspannt
  const EX = 0.06, EZ = -0.06, umriss = (a) => 1.02 + 0.09 * Math.sin(a * 2 + 0.7) + 0.065 * Math.sin(a * 3 + 2.1) + 0.035 * Math.sin(a * 5 + 0.4), DX = -0.14, DZ = 0.1;
  const weiss = (u, v) => { const a = u * PI * 2, r = v * umriss(a), dick = 0.075 * Math.pow(Math.max(0, 1 - Math.pow(v, 7)), 0.5) + 0.018 * Math.sin(a * 7 + v * 9) * v * (1 - v) * 3 + 0.022 * Math.exp(-Math.pow((v - 0.84) / 0.07, 2)); return [EX + Math.cos(a) * r, H + 0.478 - dick, EZ + Math.sin(a) * r]; };
  g.add(netz(ctx, gewebe('ei', { map: eiBild(), durch: 0.5, rauh: 0.5 }), weiss, 72, 16, { uv: (u, v) => [0.5 + Math.cos(u * PI * 2) * v * 0.5, 0.5 + Math.sin(u * PI * 2) * v * 0.5], um: true }));
  g.add(netz(ctx, gewebe('dotter', { farbe: 0xd98a14, durch: 0.5, rauh: 0.22, kaestchen: 0, surf: 'polymer' }), (u, v) => { const a = u * PI * 2, q = v * PI / 2, r = 0.37 * Math.sin(q) * (1 + 0.03 * Math.sin(a * 3)); return [DX + Math.cos(a) * r, H + 0.41 - 0.2 * Math.pow(Math.cos(q), 0.8), DZ + Math.sin(a) * r]; }, 36, 12, { um: true }));
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + 0.2, r = umriss(a), c = Math.cos(a), s = Math.sin(a); k.riemen('stoff', 0xb7aa88, [[EX + c * (r - 0.05), H + 0.43, EZ + s * (r - 0.05)], [EX + c * (r + 0.04), H + 0.465, EZ + s * (r + 0.04)], [EX + c * (r + 0.1), H + 0.497, EZ + s * (r + 0.1)]], 0.035, 0.004, [-s, 0, c]); k.cyl('stahl', 0x8e9190, 0.014, 0.014, 0.01, EX + c * (r + 0.085), H + 0.494, EZ + s * (r + 0.085), 8); }
  // Leinen an Augenschrauben im Pfannenrand
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI * 2, x = Math.cos(a) * 1.69, z = Math.sin(a) * 1.69, G = GURTE[x < 0 ? 0 : 1]; k.torus('stahl', 0x8e9190, 0.018, 0.005, x, H - 0.017, z, 0, -a, 0, PI * 2, 10); k.stab('stoff', 0xb9b09a, [x, H - 0.034, z], [G[0], G[1], z * 0.013], 0.0034, 4); }
  tragegurte(ctx, k, 0x3b3530, 0x9a2f22); schlaufenLeine(k, 0x9a2f22); k.into(g); eigenerStoff(g, guss, ctx.toon(0xffffff, { vertexColors: true, surf: 'metall', kachel: 2.2, staerke: 0.5, farbe: 0.35, roughness: 0.55, metalness: 0.3 })); // eingebranntes Gusseisen
  // Pfannenwender am Lederriemen, schwingt an der Griff-Öse
  const wender = new T.Group(), w = bausatz(ctx); wender.position.set(0, H + 0.13 - Math.sin(0.03) * 1.73, 1.56 + 1.73);
  w.riemen('stoff', 0x4a2d1b, [[0, 0.012, 0], [0.022, -0.05, 0], [0.012, -0.15, 0], [0, -0.19, 0], [-0.012, -0.15, 0], [-0.022, -0.05, 0], [0, 0.012, 0]], 0.014, 0.004, [0, 0, 1]); w.torus('stahl', 0xa7aaa9, 0.018, 0.005, 0, -0.2, 0, 0, 0, 0, PI * 2, 14);
  w.dreh('holz', 0x8a5a30, [[0, -0.5], [0.02, -0.495], [0.024, -0.45], [0.029, -0.34], [0.024, -0.24], [0.016, -0.215], [0, -0.212]], 0, 0, 0, 14, 0, 0, 0, 0.9); w.stab('stahl', 0xb3b5b5, [0, -0.48, 0], [0, -0.8, 0], 0.009, 8); { const s = new T.Shape(); s.moveTo(-0.035, 0); s.lineTo(0.035, 0); s.lineTo(0.1, -0.07); s.lineTo(0.115, -0.27); s.lineTo(-0.115, -0.27); s.lineTo(-0.1, -0.07); s.closePath(); for (const x of [-0.06, -0.02, 0.02, 0.06]) { const l = new T.Path(); l.moveTo(x - 0.008, -0.09); l.lineTo(x - 0.008, -0.22); l.lineTo(x + 0.008, -0.22); l.lineTo(x + 0.008, -0.09); s.holes.push(l); } w.platte('stahl', 0xb3b5b5, s, 0.007, 0, -0.77, 0, 0.16, 0, 0, 0.002); }
  w.into(wender); g.add(wender);
  g.userData = { name: 'Bratpfanne', update(t) { wender.rotation.x = -0.22 + 0.12 * Math.sin(t * 2.3); wender.rotation.z = 0.16 * Math.sin(t * 1.7 + 0.8); } };
  g.userData.update(0); return g;
}

// =====================================================================================
export const GLIDERS = [
  { id: 'spielzeugrakete', name: 'Spielzeugrakete', rarity: 'epic', desc: 'Das ist kein Fliegen, das ist Klebeband mit sehr viel Selbstvertrauen.', build: baueRakete },
  { id: 'roter-teppich', name: 'Roter Teppich', rarity: 'epic', desc: 'Wer berühmt ist, landet nicht, sondern hat einen Auftritt.', build: baueTeppich },
  { id: 'goldschirm', name: 'Goldschirm', rarity: 'legendary', desc: 'Kostet mehr als das Luftschiff, fällt aber genauso schnell.', build: baueGold },
  { id: 'e-gitarre', name: 'Sechs Saiten', rarity: 'epic', desc: 'Endlich ein Solo, bei dem wirklich alle nach oben schauen.', build: baueGitarre },
  { id: 'pfannenwender', name: 'Bratpfanne', rarity: 'rare', desc: 'Außen Gusseisen, innen Spiegelei, unten hoffentlich eine weiche Landung.', build: bauePfanne },
];

// ---------- Vorschau: Gleiter + Figur ----------
function vorschau(ctx, i) {
  const g = new ctx.THREE.Group(); g.add(buildPlayer(ctx)); const gl = GLIDERS[i].build(ctx); gl.position.y = 1.45; g.add(gl); g.rotation.y = Math.PI * 0.8; g.userData.update = gl.userData.update; return g;
}
export function vorschauRakete(ctx) { return vorschau(ctx, 0); }
export function vorschauTeppich(ctx) { return vorschau(ctx, 1); }
export function vorschauGold(ctx) { return vorschau(ctx, 2); }
export function vorschauGitarre(ctx) { return vorschau(ctx, 3); }
export function vorschauPfanne(ctx) { return vorschau(ctx, 4); }
