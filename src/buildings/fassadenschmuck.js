// Efeu und Graffiti an den Häusern von Eisenhafen (nur Optik, eigene Bilder). fn(ctx) → Group, Ursprung an der Fassade auf Höhe des Erdgeschossbodens, Vorderseite +Z.
// Der Efeu lässt die Fenster des Rasters aus stadt.js frei: Achsen alle 2,45 m, Fenster 1,2 m breit von 0,7 bis 2,6 m je Stockwerk (3,4 m). Er steht mittig vor einem Pfeiler.
import { start } from './stadtmoebel.js';

const fertig = new Map(), geht = (ctx) => !ctx.nurKollision && typeof document !== 'undefined', zufall = (s) => { s = s * 7919 + 101; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); return z; };
function bild(T, key, w, h, malen, mehr) {
  let m = fertig.get(key); if (m) return m; const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  m = new T.MeshStandardMaterial({ map: t, roughness: 0.85, ...mehr }); fertig.set(key, m); return m;
}
const platte = (K, m, b, h, x, y, z) => { const q = new K.T.Mesh(new K.T.PlaneGeometry(b, h).translate(x, y, z), m); q.userData.optik = true; q.castShadow = false; q.receiveShadow = true; K.g.add(q); return q; };

// ---------- Efeu ----------
const EB = 4.6, GRUEN = [[46, 74, 34], [60, 92, 40], [36, 60, 32], [78, 104, 46], [92, 98, 44]];
/** Blätter auf durchsichtigem Grund. lage 0 = dicht an der Wand, 1 = einzelne Ranken davor. */
function malEfeu(g, W, H, nr, hoch, lage) {
  const z = zufall(nr * 31 + 7 + lage * 5), P = W / EB, unten = 0.9, wx = (x) => (x + EB / 2) * P, wy = (y) => H - (y + unten) * P; g.clearRect(0, 0, W, H);
  const fenster = (x, y) => { for (const m of [-1.225, 1.225]) if (Math.abs(x - m) < 0.7) { const e = ((y % 3.4) + 3.4) % 3.4; if (y < 2.78 || e > 0.6 && e < 2.78) return true; /* unten kann auch eine Tür sein */ } return false; };
  const breite = (y) => { const t = Math.max(0, y) / hoch; return (0.42 + 1.75 * Math.sin(Math.min(1, 0.12 + t * 0.8) * Math.PI) ** 0.7 * (0.75 + 0.25 * Math.sin(y * 1.7 + nr * 2))) * (t > 0.82 ? Math.max(0, (1 - t) / 0.18) : 1); };
  g.strokeStyle = '#3b3122'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = (z() - 0.5) * 0.5, y = -unten; g.lineWidth = 5 - i * 0.4; g.beginPath(); g.moveTo(wx(x), wy(y)); while (y < hoch * (0.5 + z() * 0.45)) { y += 0.3; x += (z() - 0.5) * 0.34; if (fenster(x, y)) x -= Math.sign(x) * 0.2; g.lineTo(wx(x), wy(y)); } g.stroke(); }
  const n = Math.round((lage ? 95 : 300) * hoch); for (let i = 0; i < n; i++) {
    const y = -unten + z() * (hoch + unten), b = breite(y), x = (z() + z() - 1) * b * 1.15; if (Math.abs(x) > EB / 2 - 0.12 || fenster(x, y)) continue; const c = GRUEN[Math.floor(z() * z() * 5 + z() * 1.2) % 5], q = 0.62 + z() * 0.55 + lage * 0.12, r = (0.045 + z() * 0.045) * P, w = z() * 6.3;
    g.save(); g.translate(wx(x), wy(y)); g.rotate((z() - 0.5) * 1.8 + Math.PI); g.fillStyle = `rgb(${c.map(v => Math.round(v * q)).join()})`; g.beginPath(); for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, l = r * (k % 2 ? 0.68 : k === 0 || k === 10 ? 1.35 : 1.0); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.fill(); g.strokeStyle = `rgba(160,175,110,${0.18 + 0.12 * Math.sin(w)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, r * 0.8); g.lineTo(0, -r * 1.1); g.stroke(); g.restore();
  }
}
const efeu = (nr, hoch) => (ctx) => {
  const K = start(ctx); if (geht(ctx)) for (const lage of K.fern ? [0] : [0, 1]) { const h = hoch + 0.9, W = 512, H = Math.min(1536, Math.round(W * h / EB)), m = bild(K.T, `efeu${nr},${lage}`, W, H, (g) => malEfeu(g, W, W * h / EB, nr, hoch, lage), { alphaTest: 0.45, side: K.T.DoubleSide }); platte(K, m, EB, h, 0, hoch / 2 - 0.45, lage ? 0.17 : 0.06); if (lage) { const s = platte(K, m, EB, h, 0.35, hoch / 2 - 0.5, 0.11); const U = s.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, 1 - U.getX(i)); } }
  return K.fertig('Efeu', EB / 2, { hoehe: hoch });
};

// ---------- Graffiti ----------
const WORT = ['FLUT', 'ROST', 'KRAKE', 'MÖWE', 'EBBE', 'KAI 9', 'NACHT', 'STURM'], PALETTE = [['#ff4f7b', '#ffd23f', '#1b1b2f'], ['#2ec4b6', '#e8fff6', '#0b2b3a'], ['#ff9f1c', '#fff1c1', '#4a1231'], ['#8f6bff', '#d9f4ff', '#15123a'], ['#7bd12f', '#f6ffd0', '#14301a'], ['#3fa7ff', '#ffffff', '#101c3f'], ['#ff5a36', '#ffe0a3', '#2a0f12'], ['#e6e6e6', '#9fb3c8', '#111111']];
/** Großes Schriftbild: Farbwolke, Schlagschatten, runde Buchstaben mit Verlauf, Glanz, Läufer. */
function malBild(g, W, H, nr) {
  const z = zufall(nr + 40), [a, b, c] = PALETTE[nr % 8], text = WORT[nr % 8], n = text.length, s = Math.min(H * 0.74, W * 1.25 / n); g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 26; i++) { const x = W * (0.12 + z() * 0.76), y = H * (0.22 + z() * 0.56), r = H * (0.1 + z() * 0.14), v = g.createRadialGradient(x, y, r * 0.2, x, y, r); v.addColorStop(0, i % 3 ? c : a); v.addColorStop(0.75, i % 3 ? c : a); v.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.75; g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.font = `900 ${s}px Arial Black, Arial, sans-serif`; const breit = [...text].map(t => t === ' ' ? s * 0.3 : g.measureText(t).width * 1.18 + s * 0.02), ganz = breit.reduce((m, q) => m + q, 0), k0 = Math.min(1, W * 0.84 / ganz), mitte = breit.map((q, i) => (breit.slice(0, i).reduce((m, l) => m + l, 0) + q / 2 - ganz / 2) * k0);
  const buch = (dx, dy, f) => [...text].forEach((t, i) => { g.save(); g.translate(W * 0.5 + mitte[i] + dx, H * (0.51 + (i % 2 ? 0.03 : -0.03)) + dy); g.rotate((i % 2 ? 1 : -1) * 0.09); g.scale(1.18 * k0, 1); f(t); g.restore(); });
  for (let k = 9; k > 0; k--) buch(k * W * 0.0022, k * H * 0.006, (t) => { g.strokeStyle = c; g.lineWidth = s * 0.2; g.strokeText(t, 0, 0); }); buch(0, 0, (t) => { g.strokeStyle = '#f4f1e6'; g.lineWidth = s * 0.17; g.strokeText(t, 0, 0); g.strokeStyle = c; g.lineWidth = s * 0.09; g.strokeText(t, 0, 0); const v = g.createLinearGradient(0, -s * 0.4, 0, s * 0.4); v.addColorStop(0, b); v.addColorStop(0.5, a); v.addColorStop(1, a); g.fillStyle = v; g.fillText(t, 0, 0); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-s * 0.16, -s * 0.24, s * 0.07, s * 0.035, -0.5, 0, 7); g.fill(); g.restore(); });
  for (let i = 0; i < 9; i++) { const x = W * (0.15 + z() * 0.7), y = H * (0.62 + z() * 0.12), l = H * (0.08 + z() * 0.2); g.strokeStyle = i % 2 ? a : c; g.lineWidth = W * 0.004; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } abrieb(g, W, H, z, 260);
}
/** Kleines Kürzel aus der Dose: ein Zug, dazu Krone, Stern oder Pfeil. */
function malKuerzel(g, W, H, nr) {
  const z = zufall(nr + 90), f = ['#12131a', '#c4252f', '#e9e6da', '#2566b0', '#12131a', '#1f8a5b'][nr % 6]; g.clearRect(0, 0, W, H); g.strokeStyle = f; g.lineCap = g.lineJoin = 'round'; g.shadowColor = f; g.shadowBlur = 5; g.lineWidth = W * 0.035; g.save(); g.translate(W * 0.5, H * 0.52); g.rotate(-0.12); let x = -W * 0.36; g.beginPath(); g.moveTo(x, 0); for (let i = 0; i < 6; i++) { const y = (i % 2 ? 1 : -1) * H * (0.1 + z() * 0.14), d = W * 0.12; g.bezierCurveTo(x + d * 0.2, y * 1.5, x + d * 1.3, y * 1.2, x + d, y * 0.1); x += d; } g.quadraticCurveTo(x + W * 0.05, H * 0.12, -W * 0.3, H * 0.24); g.stroke();
  g.lineWidth = W * 0.02; g.beginPath(); if (nr % 3 === 0) { g.moveTo(-W * 0.12, -H * 0.24); for (const [u, v] of [[-0.14, -0.38], [-0.05, -0.3], [0, -0.41], [0.05, -0.3], [0.14, -0.38], [0.12, -0.24]]) g.lineTo(u * W, v * H); g.closePath(); } else if (nr % 3 === 1) for (let i = 0; i <= 5; i++) { const w = i * 4 * Math.PI / 5 - Math.PI / 2; g.lineTo(W * 0.24 + Math.cos(w) * W * 0.09, -H * 0.3 + Math.sin(w) * W * 0.09); } else { g.moveTo(-W * 0.3, H * 0.34); g.lineTo(W * 0.32, H * 0.3); g.lineTo(W * 0.22, H * 0.25); g.moveTo(W * 0.32, H * 0.3); g.lineTo(W * 0.24, H * 0.37); } g.stroke(); g.restore(); g.shadowBlur = 0; for (let i = 0; i < 4; i++) { const q = W * (0.25 + z() * 0.5), y = H * (0.55 + z() * 0.15); g.lineWidth = W * 0.012; g.beginPath(); g.moveTo(q, y); g.lineTo(q, y + H * (0.05 + z() * 0.14)); g.stroke(); } abrieb(g, W, H, z, 120);
}
function abrieb(g, W, H, z, n) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${0.12 + z() * 0.45})`; g.fillRect(z() * W, z() * H, 1 + z() * 7, 1 + z() * 4); } g.globalCompositeOperation = 'source-over'; }
const aufWand = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.75 };
const graffiti = (art, nr, b, h, malen, W) => (ctx) => { const K = start(ctx); if (geht(ctx) && !(K.fern && b < 2)) platte(K, bild(K.T, art + nr, W, Math.round(W * h / b), (g, w, q) => malen(g, w, q, nr), aufWand), b, h, 0, h / 2, 0.012); return K.fertig('Graffiti', b < 2 ? b / 2 : 3.6, { klein: b < 2 }); };

export const EFEU = { efeu1: 6.2, efeu2: 9.4, efeu3: 12.6 }, BILDER = 8, KUERZEL = 6; // Höhe je Efeu, Anzahl der Bilder und Kürzel
const teile = { ...Object.fromEntries(Object.entries(EFEU).map(([id, h], i) => [id, efeu(i + 1, h)])), ...Object.fromEntries(Array.from({ length: BILDER }, (_, i) => ['graffiti' + (i + 1), graffiti('bild', i, 5.2, 2.3, malBild, 768)])), ...Object.fromEntries(Array.from({ length: KUERZEL }, (_, i) => ['kuerzel' + (i + 1), graffiti('kuerzel', i, 0.95, 1.1, malKuerzel, 192)])) };
export const FASSADENSCHMUCK = Object.fromEntries(Object.entries(teile).map(([k, f]) => [k, (ctx) => { const g = f(ctx); g.userData.schattenlos = true; return g; }]));
