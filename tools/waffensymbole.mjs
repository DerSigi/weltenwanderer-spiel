// Symbole der Waffen aus den Spielmodellen: Seitenansicht als Umriss → src/ui/waffenSymbole.js. Aufruf: node tools/waffensymbole.mjs
// Neue Waffe: einfach neu laufen lassen. Messer: das Feldmesser steht für alle.
import * as THREE from 'three'; import fs from 'node:fs';
import { WEAPONS } from '../src/game/weapons.js'; import { messerModell } from '../src/weapons/messer.js';
import { toon, palette, mesh } from '../src/world/materials.js'; import { makeRng } from '../src/world/noise.js';
const N = 640, B = 100, H = 40; // Rasterbreite, Größe des Symbols (viewBox)
function umriss(o) {
  o.updateMatrixWorld(true); const dreiecke = [], v = new THREE.Vector3(); let l = 1e9, r = -1e9, u = 1e9, ob = -1e9;
  o.traverse(m => {
    if (!m.isMesh || !m.visible || m.material?.transparent && m.material.opacity < 0.3) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i + 2 < n; i += 3) { const t = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); t.push(v.z, v.y); l = Math.min(l, v.z); r = Math.max(r, v.z); u = Math.min(u, v.y); ob = Math.max(ob, v.y); } dreiecke.push(t); }
  });
  const k = Math.min((N - 8) / (r - l), (N * H / B - 8) / (ob - u)), W = N + 2, G = Math.round(N * H / B) + 2, f = new Uint8Array(W * G), dx = (W - (r - l) * k) / 2, dy = (G - (ob - u) * k) / 2;
  for (const t of dreiecke) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2, 3, 4, 5].map(i => i % 2 ? (ob - t[i]) * k + dy : (t[i] - l) * k + dx), d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-6) continue;
    for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++) for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
      const q = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / d, w = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / d; if (q >= -0.02 && w >= -0.02 && q + w <= 1.02 && x > 0 && y > 0 && x < W - 1 && y < G - 1) f[y * W + x] = 1;
    }
  }
  // Ränder verfolgen: Kanten zwischen vollen und leeren Feldern zu geschlossenen Zügen verketten
  const kanten = new Map(), an = (x, y) => f[y * W + x]; const e = (a, b, c, d) => { const s = a + ',' + b; (kanten.get(s) || kanten.set(s, []).get(s)).push([c, d]); };
  for (let y = 1; y < G - 1; y++) for (let x = 1; x < W - 1; x++) if (an(x, y)) { if (!an(x, y - 1)) e(x, y, x + 1, y); if (!an(x + 1, y)) e(x + 1, y, x + 1, y + 1); if (!an(x, y + 1)) e(x + 1, y + 1, x, y + 1); if (!an(x - 1, y)) e(x, y + 1, x, y); }
  const zuege = []; for (const [s, l2] of kanten) while (l2.length) { let p = s.split(',').map(Number); const zug = [p]; for (;;) { const m = kanten.get(p.join()); if (!m?.length) break; p = m.pop(); if (p.join() === s) break; zug.push(p); } zuege.push(zug); }
  const flaeche = (z) => Math.abs(z.reduce((a, p, i) => { const q = z[(i + 1) % z.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const abstand = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y); return n ? Math.abs((p[0] - a[0]) * y - (p[1] - a[1]) * x) / n : Math.hypot(p[0] - a[0], p[1] - a[1]); };
  const glatt = (z, tol) => { if (z.length < 3) return z; let m = 0, i = 0; for (let k2 = 1; k2 < z.length - 1; k2++) { const d = abstand(z[k2], z[0], z.at(-1)); if (d > m) { m = d; i = k2; } } return m <= tol ? [z[0], z.at(-1)] : [...glatt(z.slice(0, i + 1), tol).slice(0, -1), ...glatt(z.slice(i), tol)]; };
  return zuege.filter(z => flaeche(z) > 60).map(z => { const h = z.length >> 1, q = [...glatt(z.slice(0, h + 1), 1.5).slice(0, -1), ...glatt([...z.slice(h), z[0]], 1.5).slice(0, -1)]; return 'M' + q.map(([x, y]) => `${+(x * B / W).toFixed(1)} ${+(y * H / G).toFixed(1)}`).join('L') + 'Z'; }).join('');
}
const aus = {};
for (const [id, w] of Object.entries(WEAPONS)) aus[id] = umriss(w.build({ THREE, toon, palette, mesh, rng: makeRng(7), rarityColor: 0xffffff }));
{ const m = messerModell('feldmesser'), g = new THREE.Group(); g.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true); g.rotation.x = b.max.y - b.min.y > b.max.z - b.min.z ? Math.PI / 2 : 0; aus.messer = umriss(g); }
fs.writeFileSync(new URL('../src/ui/waffenSymbole.js', import.meta.url), '// Erzeugt von tools/waffensymbole.mjs, nicht von Hand ändern. Umrisse der Waffenmodelle, viewBox 0 0 100 40, Lauf nach links.\nexport const WAFFEN_SYMBOLE = ' + JSON.stringify(aus, null, 1) + ';\n');
for (const k in aus) console.log(k, aus[k].length);
