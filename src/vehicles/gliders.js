// Gleiter-Skins: freischaltbare Alternativen zum Standard-Gleitschirm (buildGlider in airship.js).
// Lustige Motive, aber aus echtem Material: bedrucktes Ripstop-Gewebe mit Nähten, Aluminium- und Karbonrohre, Latex, Leinen.
// Konventionen: Ursprung = Gurtpunkt über den Schultern, Flugrichtung -Z, +Y oben, Schirm ca. 2,5 m über dem Ursprung,
// Spannweite ca. 3–4 m. Im Spiel: glider.position.y = 1.45 relativ zur Figur.
import * as T from 'three';
import { buildPlayer } from '../characters/player.js';
import { bausatz, lage } from '../items/bausatz.js';
import { bild, gewebe, naht, gebraucht, schirmNaehte, fluegel, leinen, leine, tragegurte, GURTE } from './schirm.js';

const zufall = (s) => () => (s = (s * 9301 + 49297) % 233280) / 233280;
/** Netz aus Parameterfläche f(u,v) → [x,y,z]; uv(u,v) → Druckbild-Koordinaten. um = Vorderseite tauschen. */
function netz({ mesh }, mat, f, nu, nv, { uv = (u, v) => [u, v], um = false } = {}) {
  const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(...uv(i / nu, j / nv)); if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, b = a + nv + 1; if (um) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
const kreis = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
const klecks = (c, x, y, r, z, n = 11, wild = 0.25) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i % n / n * Math.PI * 2, q = r * (1 - wild / 2 + wild * ((Math.sin(i % n * 12.9 + z * 78) * 43758.5 % 1 + 1) % 1)); i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };

// =====================================================================================
// 1) Pizzaschirm: Flächenschirm in Form eines Pizzastücks, Belag als Foto-Druck und aufgenähte Flicken
const pizzaBild = () => bild('pizza', 1024, 1024, (c, w, h) => { const r = zufall(41); // u quer, v 0 Spitze (unten im Bild) … 1 Kruste (oben)
  c.fillStyle = '#b98a3d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = ['#d9a83e55', '#e9c46866', '#a8651f44', '#c4892f55', '#f0d58a44'][i % 5]; klecks(c, r() * w, r() * h, 12 + r() * 46, i); c.fill(); }
  for (let i = 0; i < 34; i++) { c.fillStyle = '#93261a66'; klecks(c, r() * w, r() * h, 14 + r() * 34, i + 9, 14, 0.7); c.fill(); }
  for (let i = 0; i < 80; i++) { const x = r() * w, y = r() * h, q = 6 + r() * 16; c.fillStyle = '#6b351655'; klecks(c, x, y, q, i); c.fill(); c.fillStyle = '#f3dc9c55'; kreis(c, x - q * 0.2, y - q * 0.2, q * 0.6); c.fill(); }
  const salami = [[0.5, 0.86], [0.22, 0.62], [0.72, 0.6], [0.48, 0.43], [0.12, 0.3], [0.86, 0.3], [0.36, 0.2], [0.66, 0.2]];
  for (const [u, v] of salami) { const x = u * w, y = v * h, q = 86, s = 1 / Math.max(0.45, 1 - v * 0.55); c.save(); c.translate(x, y); c.scale(s, 1); c.fillStyle = '#00000040'; kreis(c, 5, 7, q * 1.03); c.fill(); const g = c.createRadialGradient(0, 0, q * 0.1, 0, 0, q); g.addColorStop(0, '#a83a26'); g.addColorStop(0.8, '#95291b'); g.addColorStop(1, '#5f150f'); c.fillStyle = g; klecks(c, 0, 0, q, u * 9, 26, 0.07); c.fill();
    for (let i = 0; i < 46; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * q * 0.86; c.fillStyle = i % 3 ? '#d99a7a88' : '#4f0f0b77'; klecks(c, Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 7, i); c.fill(); } const n = []; for (let i = 0; i <= 40; i++) n.push([Math.cos(i / 40 * 6.283) * q * 0.94, Math.sin(i / 40 * 6.283) * q * 0.94]); naht(c, n, 7); c.restore(); }
  for (let i = 0; i < 11; i++) { const x = (0.08 + r() * 0.84) * w, y = (0.12 + r() * 0.7) * h; c.save(); c.translate(x, y); c.rotate(r() * 6); c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(4, 6, 46, 21, 0, 0, 7); c.fill(); c.fillStyle = i % 3 ? '#38602a' : '#2b4c22'; c.beginPath(); c.moveTo(-48, 0); c.quadraticCurveTo(-8, -34, 48, 0); c.quadraticCurveTo(-8, 34, -48, 0); c.fill(); c.strokeStyle = '#86a26688'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-44, 0); c.lineTo(44, 0); for (const q of [-24, -6, 12]) { c.moveTo(q, 0); c.lineTo(q + 13, -12); c.moveTo(q, 0); c.lineTo(q + 13, 12); } c.stroke(); c.restore(); }
  gebraucht(c, w, h, 80); schirmNaehte(c, w, h, 8); });
const krusteBild = () => bild('kruste', 1024, 128, (c, w, h) => { const r = zufall(5), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a5f27'); g.addColorStop(0.5, '#c08a44'); g.addColorStop(1, '#8a5221'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = ['#5f331466', '#e0b87466', '#7a451c55'][i % 3]; klecks(c, r() * w, r() * h, 4 + r() * 20, i); c.fill(); } for (let i = 0; i <= 16; i++) naht(c, [[w * i / 16, 0], [w * i / 16, h]], 7); });
function baukPizza(ctx) {
  const g = new T.Group(), k = bausatz(ctx), ZV = -1.75, ZH = 1.1, AR = 2.6, AM = Math.asin(1.85 / AR), Z = 8;
  const pkt = (s, v, ob, off = 0) => { const a = s * (0.1 + 0.9 * v) * AM, b = Math.abs(Math.sin((s + 1) / 2 * Z * Math.PI)), rand = Math.pow(1 - Math.pow(Math.abs(s), 6), 0.5), t = (ob ? 0.13 : -0.055) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.8)), 0.6) * (0.7 + 0.4 * b) * rand + (ob ? off : -off), r = AR + t; return [r * Math.sin(a), 2.9 - AR + r * Math.cos(a) + 0.12 * Math.sin(v * Math.PI) - 0.25 * (1 - v), ZV + (ZH - ZV) * v]; };
  for (const ob of [true, false]) g.add(netz(ctx, gewebe('pizza' + ob, { map: pizzaBild(), durch: ob ? 0.5 : 0.4 }), (u, v) => pkt(u * 2 - 1, v, ob), Z * 5, 16, { um: !ob }));
  // Kruste: luftgefüllter Schlauch mit Abnähern
  g.add(netz(ctx, gewebe('kruste', { map: krusteBild(), durch: 0.3 }), (u, v) => { const s = u * 2 - 1, a = v * Math.PI * 2, p = pkt(s, 1, true), q = pkt(s, 1, false), r = 0.135 * (0.84 + 0.18 * Math.abs(Math.sin(u * 16 * Math.PI))) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 22)), 0.5), w = s * AM; return [(p[0] + q[0]) / 2 + Math.sin(w) * Math.cos(a) * r, (p[1] + q[1]) / 2 + Math.cos(w) * Math.cos(a) * r, ZH + 0.07 + Math.sin(a) * r]; }, 96, 12));
  // Käsefäden: genähte Windbänder aus gelbem Nylon (animiert)
  const faeden = new T.Group(), band = gewebe('kaeseband', { farbe: 0xc99a35, durch: 0.7 }), r = ctx.rng, teile = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) teile.push([pkt(s * 0.985, 0.14 + i * 0.16, false), 0.28 + r() * 0.42, r() * 6]); teile.push([pkt(0, 0.01, false), 0.5, 1]);
  { const P = [], U = [], I = []; for (const [p, l, ph] of teile) { const o = P.length / 3; for (let j = 0; j <= 9; j++) { const t = j / 9, b = 0.032 * (1 - 0.55 * Math.sin(t * 2.4)) + (t > 0.8 ? (t - 0.8) * 0.06 : 0); for (const e of [-1, 1]) { P.push(p[0] + 0.02 * Math.sin(t * 5 + ph), p[1] - t * l, p[2] + e * b + 0.05 * t * Math.sin(t * 4 + ph)); U.push(e, t); } if (j) { const a = o + (j - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); faeden.add(ctx.mesh(q, band)); }
  for (const e of [-1, 1]) for (const v of [0.35, 0.65, 0.95]) { const G = GURTE[e < 0 ? 0 : 1], z = [0.06, 0.5, 0.96].map(s => pkt(s * e, v, false, 0.004)), m = [0, 1, 2].map(i => G[i] + (z.reduce((a, p) => a + p[i], 0) / 3 - G[i]) * 0.62); k.stab('stoff', 0x8b2a1c, G, m, 0.0034, 4); for (const p of z) k.stab('stoff', 0x8b2a1c, m, p, 0.0025, 3); }
  leine(k, pkt(0, 0.08, false), 0x8b2a1c); tragegurte(ctx, k, 0x4b3a28); k.into(g); g.add(faeden);
  g.userData = { name: 'Pizzaschirm', update(t) { faeden.scale.y = 1 + 0.06 * Math.sin(t * 3.1); faeden.position.y = -0.03 * Math.sin(t * 3.1) - (faeden.scale.y - 1) * 2.3; } };
  return g;
}

// =====================================================================================
// 2) Melonensegel: Rundkappe, außen Melonenschale, innen Fruchtfleisch als Druck
function baueMelone(ctx) {
  const g = new T.Group(), k = bausatz(ctx), R = 1.85, H = 1.85, FY = 0.66, N = 16;
  const aussen = bild('melone', 1024, 512, (c, w, h) => { const r = zufall(12); c.fillStyle = '#49733a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = i % 2 ? '#6d925033' : '#2f552a33'; klecks(c, r() * w, r() * h, 8 + r() * 26, i); c.fill(); }
    for (let i = 0; i < 12; i++) { const x = (i + 0.5) * w / 12; c.fillStyle = '#1b3a1d'; c.beginPath(); for (let j = 0; j <= 40; j++) { const y = h * j / 40; c.lineTo(x - 13 - 9 * Math.abs(Math.sin(j * 1.3 + i)) - r() * 8, y); } for (let j = 40; j >= 0; j--) { const y = h * j / 40; c.lineTo(x + 13 + 9 * Math.abs(Math.sin(j * 1.7 + i * 2)) + r() * 8, y); } c.fill(); }
    gebraucht(c, w, h, 60); for (let i = 0; i <= N; i++) naht(c, [[w * i / N, 0], [w * i / N, h]], 6); for (const v of [0.3, 0.62, 0.96]) naht(c, [[0, h * v], [w, h * v]], 5); });
  const innen = bild('melone-innen', 1024, 512, (c, w, h) => { const r = zufall(3), v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#b52f35'); v.addColorStop(0.78, '#c23b40'); v.addColorStop(0.87, '#d98a80'); v.addColorStop(0.92, '#dfe0bd'); v.addColorStop(1, '#8fae6a'); c.fillStyle = v; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#e2646333' : '#8f1f2633'; klecks(c, r() * w, r() * h * 0.82, 4 + r() * 16, i); c.fill(); }
    for (let q = 0; q < 4; q++) { const y = h * (0.3 + q * 0.15), n = 14 + q * 4; for (let i = 0; i < n; i++) { const x = (i + (q % 2) / 2 + r() * 0.3) * w / n, s = 1 / Math.max(0.35, Math.sin(y / h * Math.PI / 2)); c.save(); c.translate(x, y + r() * 14); c.scale(s, 1); c.fillStyle = '#e9b0a866'; c.beginPath(); c.ellipse(0, 0, 9, 17, 0, 0, 7); c.fill(); c.fillStyle = '#17100e'; c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(10, 4, 0, 13); c.quadraticCurveTo(-10, 4, 0, -14); c.fill(); c.restore(); } }
    gebraucht(c, w, h, 60); for (let i = 0; i <= N; i++) naht(c, [[w * i / N, 0], [w * i / N, h]], 6); for (const q of [0.3, 0.62, 0.96]) naht(c, [[0, h * q], [w, h * q]], 5); });
  const p = (u, v, d) => { const a = u * Math.PI * 2, th = (0.055 + 0.945 * v) * Math.PI / 2, b = Math.abs(Math.sin(u * N * Math.PI)), r = (R - d) * (1 + (0.075 * b - 0.03) * Math.sin(th)), z = -0.09 * b * Math.pow(v, 8); return [r * Math.sin(th) * Math.cos(a), H - z + r * Math.cos(th) * FY, r * Math.sin(th) * Math.sin(a)]; };
  g.add(netz(ctx, gewebe('melone', { map: aussen, durch: 0.35 }), (u, v) => p(u, v, 0), N * 6, 18, { uv: (u, v) => [u, 1 - v] })); g.add(netz(ctx, gewebe('melone-innen', { map: innen, durch: 0.55 }), (u, v) => p(u, v, 0.02), N * 6, 18, { uv: (u, v) => [u, 1 - v], um: true }));
  // Scheitelöffnung, Saumband, Stiel als Hilfsschirm-Kappe
  k.torus('stoff', 0x3b4a2c, R * 0.087, 0.012, 0, H + R * 0.997 * FY, 0, Math.PI / 2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; k.stab('stoff', 0x3b4a2c, [Math.cos(a) * R * 0.087, H + R * FY, Math.sin(a) * R * 0.087], [-Math.cos(a) * R * 0.087, H + R * FY, -Math.sin(a) * R * 0.087], 0.005, 4); } k.rohr('stoff', 0x6b5a34, [[0, H + R * FY, 0], [0.02, H + R * FY + 0.1, 0.03], [0.09, H + R * FY + 0.19, 0.06], [0.17, H + R * FY + 0.2, 0.05]], 0.03, 7);
  const saum = []; for (let i = 0; i <= N * 6; i++) saum.push(p(i / N / 6, 1, 0.01)); k.rohr('stoff', 0x2e4a26, saum, 0.011, 5, N * 6);
  for (let i = 0; i < N; i++) { const q = p(i / N, 1, 0.01), G = GURTE[q[0] < 0 ? 0 : 1]; k.stab('stoff', 0xb9b6a4, q, [G[0], G[1], q[2] * 0.012], 0.0034, 4); }
  tragegurte(ctx, k, 0x3c4a2e); k.into(g); g.userData = { name: 'Melonensegel' }; return g;
}

// =====================================================================================
// 3) Papierflieger: Drachenflieger in Faltflieger-Form, Segeltuch mit Rechenheft-Druck auf Alurohren
function bauePapier(ctx) {
  const g = new T.Group(), flieger = new T.Group(), k = bausatz(ctx), H = 2.45, N = [0, H - 0.05, -1.9];
  const papier = bild('papier', 1024, 1024, (c, w, h) => { c.fillStyle = '#d9d7cc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6d92bd'; c.lineWidth = 1.6; c.globalAlpha = 0.6; c.beginPath(); for (let i = 0; i <= 40; i++) { const q = i * w / 40; c.moveTo(q, 0); c.lineTo(q, h); c.moveTo(0, q); c.lineTo(w, q); } c.stroke(); c.globalAlpha = 0.75; c.strokeStyle = '#b5483c'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.88, 0); c.lineTo(w * 0.88, h); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = '#28406b'; c.font = 'italic 40px "Comic Sans MS","Segoe Print",cursive'; ['17 × 24 = 408', '3x + 5 = 20', 'x = 5', 'v = s : t', '86 − 59 = 27'].forEach((t, i) => c.fillText(t, w * (0.1 + i % 2 * 0.42), h * (0.32 + i * 0.13))); c.strokeStyle = '#b5281e'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.42, h * 0.3); c.lineTo(w * 0.445, h * 0.33); c.lineTo(w * 0.5, h * 0.26); c.stroke(); gebraucht(c, w, h, 110); for (const v of [0.25, 0.5, 0.75]) naht(c, [[0, h * v], [w, h * v]], 6); });
  const stoff = gewebe('papier', { map: papier, durch: 0.6, kaestchen: 0, rauh: 0.7 }), tip = (s) => [s * 1.85, H + 0.35, 1.5], falz = (s) => [s * 0.32, H + 0.02, 1.5], heck = [0, H, 1.5];
  const dreieck = (a, b, c, bausch, um) => { const f = (u, v) => { const q = [0, 1, 2].map(i => a[i] + ((b[i] + (c[i] - b[i]) * u) - a[i]) * v); q[1] += bausch * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.8); return q; }; return netz(ctx, stoff, f, 14, 14, { uv: (u, v) => { const q = f(u, v); return [q[0] / 3.7 + 0.5 + q[1] * 0.0, 1 - (q[2] + 1.9) / 3.5]; }, um }); };
  for (const s of [-1, 1]) { flieger.add(dreieck(N, falz(s), tip(s), 0.13, s < 0)); flieger.add(dreieck(N, heck, falz(s), 0.05, s < 0));
    // Kieltasche und hochgestellte Flügelspitzen
    const kiel = (u, v) => [s * 0.035 * Math.sin(u * Math.PI) + s * 0.012, H - 0.05 * (1 - v) - 0.5 * u * v, -1.9 + 3.4 * v]; flieger.add(netz(ctx, stoff, kiel, 6, 14, { uv: (u, v) => [v, u * 0.2 + 0.4], um: s > 0 })); const w = (u, v) => [s * (1.72 + 0.14 * u + 0.06 * v), H + 0.33 + 0.36 * u, 0.98 + 0.52 * v + 0.05 * u]; flieger.add(netz(ctx, stoff, w, 3, 3, { uv: (u, v) => [v * 0.2, u * 0.15], um: s > 0 }));
    // Vorderkantenrohr, Querrohr, Segellatten, Hinterkantenband
    const t = tip(s), l = (a, b, q) => a.map((x, i) => x + (b[i] - x) * q), u = (p) => [p[0], p[1] - 0.025, p[2]]; k.stab('stahl', 0xb4b7b6, u(N), u(t), 0.02, 12); for (const q of [0.12, 0.5, 0.94]) { const p = u(l(N, t, q)); k.kugel('poly', 0x1c1e1f, 0.028, 1, 1, 1, ...p, 8); } k.stab('stahl', 0xb4b7b6, [0, H - 0.09, 0.1], u(l(N, t, 0.62)), 0.017, 10);
    for (const q of [0.45, 0.72]) { const a = l(N, t, q), b = [a[0], H + 0.05 + 0.3 * q * q, 1.5]; k.stab('poly', 0x222425, [a[0], a[1] + 0.0, a[2] + 0.05], b, 0.007, 6); } k.riemen('stoff', 0xa83a2e, [falz(s), l(falz(s), t, 0.5), t], 0.045, 0.004, [0, 0, 1], false); k.stab('stoff', 0x33383a, [0, H + 0.75, -0.1], l(N, t, 0.62), 0.003, 4); k.stab('stoff', 0x33383a, [0, H + 0.75, -0.1], [s * 0.02, H, 1.45], 0.003, 4); k.stab('stoff', 0x33383a, [GURTE[s < 0 ? 0 : 1][0], 0.75, 0], u(l(N, t, 0.62)), 0.0032, 4); }
  k.stab('stahl', 0xb4b7b6, [0, H - 0.075, -1.92], [0, H - 0.04, 1.5], 0.022, 12); k.stab('stahl', 0xb4b7b6, [0, H - 0.05, -0.1], [0, H + 0.76, -0.1], 0.014, 10); k.kugel('poly', 0x1c1e1f, 0.03, 1, 0.8, 1, 0, H + 0.76, -0.1, 10); k.stab('stoff', 0x33383a, [0, H + 0.75, -0.1], N, 0.003, 4); k.dreh('poly', 0x1c1e1f, [[0, 0], [0.05, 0.02], [0.055, 0.1], [0, 0.12]], 0, H - 0.05, -1.86, 14, -Math.PI / 2);
  // Trapez: zwei Rohre zu den Gurten
  for (const s of [-1, 1]) { const G = GURTE[s < 0 ? 0 : 1]; k.stab('stahl', 0xb4b7b6, [s * 0.05, H - 0.09, 0], [G[0], G[1] + 0.02, 0], 0.013, 10); k.stab('stoff', 0x33383a, [G[0], G[1], 0], [0, H - 0.08, -1.7], 0.0032, 4); k.stab('stoff', 0x33383a, [G[0], G[1], 0], [0, H - 0.05, 1.4], 0.0032, 4); }
  tragegurte(ctx, k, 0x7a4b1f); k.into(flieger); g.add(flieger);
  g.userData = { name: 'Papierflieger', update(t) { flieger.rotation.z = 0.04 * Math.sin(t * 1.3); flieger.rotation.x = 0.025 * Math.sin(t * 0.9 + 1); } }; return g;
}

// =====================================================================================
// 4) Ballonbündel: zwölf prall gefüllte Latexballons an Nylonschnüren
function baueBallons(ctx) {
  const { mesh, rng } = ctx, g = new T.Group(), FARBEN = [0xb3202c, 0xc98a18, 0x1f78a8, 0x3f8f3a, 0x74409c, 0xc45a1a, 0xb84a80, 0x1f8f80, 0xc9a91c, 0x2f449c, 0xa83420, 0x6c9a28], K = [0, 0.95, 0], ballons = [], kits = [];
  for (let c = 0; c < 4; c++) { const p = new T.Group(); p.position.set(...K); p.userData.ph = rng() * 6; p.userData.amp = 0.035 + rng() * 0.03; g.add(p); ballons.push(p); kits.push(bausatz(ctx)); }
  const mat = gewebe('latex', { rauh: 0.16, durch: 0.75, kaestchen: 0, surf: 'polymer', vertexColors: true });
  for (let i = 0; i < 12; i++) {
    const innen = i < 4, a = innen ? (i / 4) * Math.PI * 2 + 0.4 : ((i - 4) / 8) * Math.PI * 2, rad = innen ? 0.42 : 1.05 + rng() * 0.2, y = innen ? 3.25 + rng() * 0.2 : 2.55 + rng() * 0.35, d = [Math.cos(a) * rad, y - K[1], Math.sin(a) * rad * 0.85], s = 0.42 + rng() * 0.08, k = kits[i % 4], col = new T.Color(FARBEN[i]);
    // Umriss eines echten Ballons: oben rund, unten zum Hals verjüngt; am Hals und Scheitel dichter
    const prof = []; for (let j = 0; j <= 22; j++) { const t = j / 22 * Math.PI, yy = -Math.cos(t), r = Math.sin(t) * (yy < 0 ? 1 - 0.2 * yy * yy : 1); prof.push(new T.Vector2(Math.max(0.012 * (j < 3 ? 1 : 0), r * s), (yy * (yy < 0 ? 1.28 : 1.02) + 1.28) * s)); } const L = new T.LatheGeometry(prof, 26), C = [], pa = L.attributes.position; for (let j = 0; j < pa.count; j++) { const h = pa.getY(j) / (2.3 * s), f = 0.62 + 0.45 * Math.sin(Math.min(1, h * 1.15) * Math.PI * 0.75); C.push(col.r * f, col.g * f, col.b * f); } L.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const neig = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(d[0] * 0.5, d[1], d[2] * 0.5).normalize()); L.applyQuaternion(neig); L.translate(...d); const m = mesh(L, mat); ballons[i % 4].add(m);
    k.dreh('poly', FARBEN[i], [[0.012, 0.02], [0.02, 0.0], [0.012, -0.012], [0.03, -0.045], [0.026, -0.047], [0.006, -0.02]], ...d, 10); k.torus('stoff', 0xd8d4c4, 0.014, 0.004, d[0], d[1] - 0.008, d[2], Math.PI / 2, 0, 0, Math.PI * 2, 8);
    const p = []; for (let j = 0; j <= 5; j++) { const t = j / 5, q = Math.sin(t * Math.PI) * 0.05; p.push([d[0] * t + q * Math.sin(a), d[1] * t - 0.02, d[2] * t - q * Math.cos(a)]); } k.rohr('stoff', 0xd8d4c4, p, 0.0032, 4, 12);
  }
  kits.forEach((k, c) => k.into(ballons[c]));
  const k = bausatz(ctx), [x, y, z] = K; k.dreh('stahl', 0xa9acab, [[0, -0.14], [0.03, -0.135], [0.034, -0.1], [0.034, 0.02], [0.045, 0.03], [0.045, 0.045], [0.03, 0.05], [0, 0.05]], x, y - 0.03, z, 20); k.schlaufe('stoff', 0xa3241c, 0.07, 0.07, 0.034, 0.03, 0.003, x, y - 0.07, z, Math.PI / 2); for (const G of GURTE) k.riemen('stoff', 0x3f4131, [[x, y - 0.15, z], G], 0.02, 0.004, [0, 0, 1], false);
  tragegurte(ctx, k); k.into(g);
  g.userData = { name: 'Ballonbündel', update(t) { for (const b of ballons) { b.rotation.z = b.userData.amp * Math.sin(t * 1.4 + b.userData.ph); b.rotation.x = b.userData.amp * Math.cos(t * 1.1 + b.userData.ph * 1.3); } } };
  return g;
}

// =====================================================================================
// 5) Blätterdrache: Lenkdrachen aus genähten Blattsegeln auf Karbonstäben, langer Bänderschwanz
function baueBlaetter(ctx) {
  const { mesh } = ctx, g = new T.Group(), drache = new T.Group(), k = bausatz(ctx);
  const blattBild = (key, a, b, ad) => bild('blatt' + key, 512, 512, (c, w, h) => { const r = zufall(key * 31 + 7), v = c.createRadialGradient(w / 2, h * 0.85, 10, w / 2, h * 0.5, w * 0.6); v.addColorStop(0, a); v.addColorStop(1, b); c.fillStyle = v; c.fillRect(0, 0, w, h); for (let i = 0; i < 320; i++) { c.fillStyle = [a + '55', b + '55', '#4a220e33', '#d9b45a2a'][i % 4]; klecks(c, r() * w, r() * h, 5 + r() * 26, i, 11, 0.8); c.fill(); }
    const ader = (x0, y0, x1, y1, d) => { c.strokeStyle = ad; c.lineWidth = d; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y1 + (y0 - y1) * 0.35, x1, y1); c.stroke(); }; ader(w / 2, h, w / 2, 8, 9); for (let i = 1; i < 8; i++) { const y = h * (1 - i / 8.2); for (const s of [-1, 1]) { ader(w / 2, y, w / 2 + s * w * 0.44, y - h * 0.16, 5); for (let q = 1; q < 4; q++) ader(w / 2 + s * w * 0.11 * q, y - h * 0.018 * q * q, w / 2 + s * w * (0.11 * q + 0.07), y - h * 0.018 * q * q + h * 0.05, 1.6); } } gebraucht(c, w, h, 40); for (const x of [0.28, 0.72]) naht(c, [[w * x, 0], [w * x, h]], 5); naht(c, [[w * 0.485, 0], [w * 0.485, h]], 4); naht(c, [[w * 0.515, 0], [w * 0.515, h]], 4); });
  // Drachen-Ebene: x quer, y = Längsachse (Spitze vorn = +y), z = Normale
  const blatt = (key, farben, x, y, l, b, z = 0) => { const w = Math.atan2(-x, y), breite = (t) => b * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.985 + 0.008), 0.8)), 0.8) * (0.86 + 0.2 * Math.max(0, Math.sin(t * Math.PI * 6.4 - 0.3)) + 0.05 * Math.sin(t * 60)), f = (u, v) => { const s = u * 2 - 1, q = s * breite(v), yy = v * l, zz = z - 0.16 * s * s * b + 0.05 * b * Math.sin(Math.abs(s) * Math.PI) * Math.sin(v * 22) * 0.5; return [q * Math.cos(w) - yy * Math.sin(w), q * Math.sin(w) + yy * Math.cos(w), zz]; };
    drache.add(netz(ctx, gewebe('blatt' + key, { map: blattBild(key, ...farben), durch: 0.65 }), f, 12, 48, { uv: (u, v) => [0.5 + (u - 0.5) * Math.min(1, breite(v) / b), v], um: true })); for (const u of [0, 1]) { const p = []; for (let i = 0; i <= 40; i++) p.push(f(u, i / 40)); k.rohr('stoff', 0x4a2a16, p, 0.007, 4, 60); } k.stab('poly', 0x1c1d1e, [0, 0, z - 0.02], [-Math.sin(w) * l * 0.97, Math.cos(w) * l * 0.97, z - 0.02], 0.011, 8); };
  blatt(1, ['#a23c1c', '#7a1f14', '#4a1a0e'], 0, 1.9, 1.95, 0.85); blatt(2, ['#c79a2c', '#a8741c', '#6a4414'], 0, -1.6, 1.7, 0.75); blatt(3, ['#bd6a1e', '#9a451a', '#5a2a10'], 1.75, 0.35, 1.8, 0.7, 0.012); blatt(4, ['#bd6a1e', '#94401a', '#5a2a10'], -1.75, 0.35, 1.8, 0.7, 0.012);
  // Rahmen: Mittelkreuz, Endkappen, Saumleine
  k.cyl('poly', 0x1c1d1e, 0.07, 0.07, 0.05, 0, 0, -0.03, 20, Math.PI / 2); k.cyl('stahl', 0x9a9d9c, 0.03, 0.03, 0.06, 0, 0, -0.03, 16, Math.PI / 2); const E = [[0, 1.9], [1.72, 0.344], [0, -1.6], [-1.72, 0.344], [0, 1.9]]; for (let i = 0; i < 4; i++) { k.stab('stoff', 0xc9c0a4, [...E[i], -0.03], [...E[i + 1], -0.03], 0.004, 4); k.kugel('poly', 0x1c1d1e, 0.024, 1, 1, 1, ...E[i], -0.03, 8); }
  k.into(drache); drache.rotation.x = -Math.PI / 2 + 0.38; drache.position.set(0, 2.55, 0.05); g.add(drache); drache.updateMatrix(); const welt = (x, y) => new T.Vector3(x, y, -0.05).applyMatrix4(drache.matrix).toArray();
  const lk = bausatz(ctx); for (const [x, y] of [[0, 1.3], [0, -1.1], [1.25, 0.25], [-1.25, 0.25], [0.6, 0.12], [-0.6, 0.12]]) leine(lk, welt(x, y), 0x7a2a1a); tragegurte(ctx, lk, 0x5a3a22); lk.into(g);
  // Schwanz: Kette aus Segmenten, jedes ein Kind des vorherigen
  const schwanz = [], BAND = [0x8f2c1c, 0xb58a24, 0xa8561a, 0x5f7a2c]; let eltern = new T.Group(); eltern.position.fromArray(welt(0, -1.6)); g.add(eltern); const SL = 0.55;
  for (let i = 0; i < 7; i++) { const seg = new T.Group(); if (i) seg.position.z = SL; const sk = bausatz(ctx); sk.stab('stoff', 0xc9c0a4, [0, 0, 0], [0, 0, SL], 0.004, 4); sk.box('stoff', 0x3a2414, 0.045, 0.03, 0.05, 0, 0, SL / 2, 0, 0, 0, 0.008); sk.into(seg); const s = 0.21 - i * 0.012, mat = gewebe('band' + i % 4, { farbe: BAND[i % 4], durch: 0.7 });
    seg.add(netz(ctx, mat, (u, v) => { const x = (u * 2 - 1) * s * 1.7, a = Math.abs(u * 2 - 1); return [x, 0.05 * Math.sin(v * 9 + x * 6) * a, SL / 2 + (v - 0.5) * 2 * s * (0.12 + 0.88 * a)]; }, 14, 6)); seg.userData.i = i; eltern.add(seg); schwanz.push(seg); eltern = seg; }
  g.userData = { name: 'Blätterdrache', update(t) { for (const s of schwanz) { const i = s.userData.i; s.rotation.y = 0.22 * Math.sin(t * 3.2 - i * 0.7); s.rotation.x = (i ? 0.1 : 0.75) + 0.06 * Math.sin(t * 2.4 - i * 0.6); s.rotation.z = 0.25 * Math.sin(t * 4 - i); } drache.rotation.z = 0.04 * Math.sin(t * 1.7); } };
  g.userData.update(0); return g;
}

// =====================================================================================
// 6) Sternenfänger: nachtblauer Flächenschirm mit Sternkarten-Druck, Lichterkette und Folienballon-Sternen
function baueSterne(ctx) {
  const { mesh, rng } = ctx, g = new T.Group(), k = bausatz(ctx), NC = 12;
  const BILDER = [[[[0.08, 0.3], [0.15, 0.55], [0.22, 0.35], [0.3, 0.6], [0.2, 0.82]], [[0, 1], [1, 2], [2, 3], [1, 4]]], [[[0.42, 0.25], [0.5, 0.46], [0.6, 0.27], [0.57, 0.74], [0.43, 0.72]], [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4]]], [[[0.72, 0.66], [0.78, 0.34], [0.86, 0.52], [0.94, 0.3], [0.92, 0.74]], [[0, 1], [1, 2], [2, 3], [2, 4], [4, 0]]]];
  const nacht = bild('nacht', 2048, 768, (c, w, h) => { const r = zufall(77), v = c.createLinearGradient(0, 0, w, h); v.addColorStop(0, '#10183c'); v.addColorStop(0.5, '#1c2452'); v.addColorStop(1, '#141a40'); c.fillStyle = v; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const t = r(), x = t * w, y = h * (0.75 - 0.5 * t) + (r() - 0.5) * h * 0.45, q = 20 + r() * 90, m = c.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, ['#6a5aa022', '#4a6ab01e', '#a07a9a18'][i % 3]); m.addColorStop(1, '#0000'); c.fillStyle = m; c.fillRect(x - q, y - q, 2 * q, 2 * q); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${220 + r() * 35 | 0},${215 + r() * 35 | 0},255,${0.25 + r() * 0.7})`; kreis(c, r() * w, r() * h, 0.7 + r() * r() * 3.2); c.fill(); }
    c.lineWidth = 2; c.strokeStyle = '#8f9bd088'; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(w / 2, h * 1.4, w * 0.2 * i, h * 0.42 * i, 0, 0, 7); c.stroke(); }
    for (const [p, l] of BILDER) { c.strokeStyle = '#c9c3f0'; c.lineWidth = 3.5; for (const [a, b] of l) { c.beginPath(); c.moveTo(p[a][0] * w, p[a][1] * h); c.lineTo(p[b][0] * w, p[b][1] * h); c.stroke(); } p.forEach(([x, y], i) => { c.save(); c.translate(x * w, y * h); c.rotate(i); c.fillStyle = '#e6d58c'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, q = j % 2 ? 13 : 30; c.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } c.fill(); c.restore(); }); }
    gebraucht(c, w, h, 80); schirmNaehte(c, w, h, NC); });
  const f = fluegel(ctx, { zellen: NC, tiefe: 1.4, oben: gewebe('nachtO', { map: nacht, durch: 0.35 }), unten: gewebe('nachtU', { map: nacht, durch: 0.85 }) }); f.netze.forEach(m => g.add(m));
  // LED-Perlen an den Sternen des Drucks und Lichterkette an der Hinterkante
  for (const [p] of BILDER) for (const [x, y] of p) { const q = f.punkt(x * 2 - 1, y, false, 0.006); k.kugel('glut', 0xffe9a8, 0.011, 1, 0.7, 1, ...q, 8); } const kette = []; for (let i = 0; i <= 48; i++) { const s = i / 24 - 1, q = f.punkt(s, 1, false); q[1] -= 0.03 * Math.abs(Math.sin(i * Math.PI / 4)); q[2] += 0.012; kette.push(q); if (i % 2) k.kugel('glut', i % 4 === 1 ? 0xffe9a8 : 0xb9a6ff, 0.0085, 1, 1, 1, q[0], q[1] - 0.008, q[2], 6); } k.rohr('poly', 0x15171c, kette, 0.003, 4, 96);
  leinen(k, f, NC, [0x8f7f45, 0x5a5f8a, 0x2d3358]); tragegurte(ctx, k, 0x23284e, 0x8f7f45);
  // Mondsichel als polierter Anhänger
  { const s = new T.Shape(); s.absarc(0, 0, 0.06, 0.6, Math.PI * 2 - 0.6, false); s.absarc(0.03, 0, 0.046, Math.PI * 2 - 0.9, 0.9, true); k.platte('stahl', 0xc9a95a, s, 0.012, 0, -0.07, 0.03, 0, 0, 0.4, 0.003, 14); }
  k.into(g);
  // Folienballon-Sterne an dünnen Leinen, die um den Schirm schweben
  const schweber = [], FO = [0xc9a43a, 0x8f78c4, 0x6aa3b8, 0xc9a43a, 0xb87a96, 0xc9a43a, 0x6aa3b8], stern = (() => { const P = [], I = [], n = 40; for (const e of [1, -1]) { const o = P.length / 3; for (let j = 0; j <= 6; j++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, z = Math.pow(0.5 + 0.5 * Math.cos(a * 5), 1.5), r = (0.55 + 0.45 * z) * Math.sin(j / 6 * Math.PI / 2), h = 0.34 * Math.pow(Math.cos(j / 6 * Math.PI / 2), 0.7) * (0.86 + 0.14 * Math.cos(a * 5)) + (j === 6 ? 0 : 0.012 * Math.sin(a * 25 + j)); P.push(Math.sin(a) * r, Math.cos(a) * r, e * h); if (j) { const q = o + (j - 1) * n, b = (i + 1) % n; if (e > 0) I.push(q + i, q + n + i, q + b, q + b, q + n + i, q + n + b); else I.push(q + i, q + b, q + n + i, q + b, q + n + b, q + n + i); } } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; })();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3, st = new T.Group(), m = mesh(stern, ctx.toon(FO[i], { metalness: 0.95, roughness: 0.2, surf: false, side: T.DoubleSide })); m.scale.setScalar(0.15 + rng() * 0.06); st.add(m); st.position.set(Math.cos(a) * 2.2, 2.75 + rng() * 0.6, Math.sin(a) * 1.2 + 0.2); const lk = bausatz(ctx); lk.stab('stoff', 0xb9b6a4, [0, -0.13, 0], [0, -0.75, 0], 0.0022, 3); lk.into(st); st.userData.y0 = st.position.y; st.userData.ph = rng() * 6; st.userData.m = m; g.add(st); schweber.push(st); }
  g.userData = { name: 'Sternenfänger', update(t) { for (const s of schweber) { const q = s.userData; s.position.y = q.y0 + 0.12 * Math.sin(t * 1.6 + q.ph); q.m.rotation.y = t * 0.8 + q.ph; s.rotation.z = 0.2 * Math.sin(t + q.ph); } } };
  return g;
}

// =====================================================================================
export const GLIDERS = [
  { id: 'pizza-schirm', name: 'Pizzaschirm', rarity: 'uncommon', desc: 'Frisch aus dem Ofen – die Käsefäden ziehen sich bis zur Landung.', build: baukPizza },
  { id: 'melonensegel', name: 'Melonensegel', rarity: 'uncommon', desc: 'Eine halbe Wassermelone, saftig rot von unten, gestreift von oben.', build: baueMelone },
  { id: 'papierflieger', name: 'Papierflieger', rarity: 'rare', desc: 'Aus dem Rechenheft gefaltet und erstaunlich flugtauglich.', build: bauePapier },
  { id: 'ballonbuendel', name: 'Ballonbündel', rarity: 'rare', desc: 'Zwölf bunte Luftballons tragen dich sanft wippend zu Boden.', build: baueBallons },
  { id: 'blaetterdrache', name: 'Blätterdrache', rarity: 'epic', desc: 'Ein Drachen aus Herbstlaub mit flatterndem Bänderschwanz.', build: baueBlaetter },
  { id: 'sternenfaenger', name: 'Sternenfänger', rarity: 'legendary', desc: 'Nachtblauer Schirm voller leuchtender Sternbilder, umschwirrt von Sternen.', build: baueSterne },
];

// ---------- Vorschau: Gleiter + Figur ----------
function vorschau(ctx, i) {
  const g = new ctx.THREE.Group(); g.add(buildPlayer(ctx)); const gl = GLIDERS[i].build(ctx); gl.position.y = 1.45; g.add(gl); g.rotation.y = Math.PI * 0.8; return g;
}
export function vorschauPizza(ctx) { return vorschau(ctx, 0); }
export function vorschauMelone(ctx) { return vorschau(ctx, 1); }
export function vorschauPapier(ctx) { return vorschau(ctx, 2); }
export function vorschauBallons(ctx) { return vorschau(ctx, 3); }
export function vorschauBlaetter(ctx) { return vorschau(ctx, 4); }
export function vorschauSterne(ctx) { return vorschau(ctx, 5); }
