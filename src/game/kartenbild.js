// Luftbild der Karte für Minikarte und Inselkarte: Gelände mit Schummerung, Wasser, Wege und die echten Grundrisse der Gebäude.
// Höhen kommen aus dem fertigen Geländenetz und die Grundrisse aus den Kollisionsformen, dadurch kostet das Bild kaum Rechenzeit.
import { WORLD_SIZE, WATER_LEVEL, ROADS, heightAt, extraMapColor } from '../world/terrain.js';

const N = 1024, M = 2048; // Gelände / fertiges Bild (Kantenlänge in Punkten)
const misch = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const FLACH = [58, 92, 104], TIEF = [22, 42, 54], SAND = [164, 150, 116], WIESE = [92, 104, 66], HOCH = [84, 88, 66], FELS = [122, 118, 108], SCHNEE = [214, 219, 222];
function farbe(h, x, z) {
  if (h < WATER_LEVEL) return misch(FLACH, TIEF, -h / 9);
  const e = extraMapColor(h, x, z); if (e) { const g = (e[0] + e[1] + e[2]) / 3; return misch(e, [g, g, g], 0.4).map(v => v * 0.68); }
  return h < 2 ? SAND : h < 60 ? misch(WIESE, HOCH, h / 60) : h < 130 ? misch(HOCH, FELS, (h - 60) / 60) : misch(FELS, SCHNEE, (h - 135) / 25);
}

/** Punkte über Kopfhöhe je Rasterzelle merken. rechtecke (optional): Häuser ohne Kollisionsform als [x, z, breite, tiefe] in Metern. Muss laufen, bevor die Kollisionsformen freigegeben werden. */
export function grundrisse(colliders, rechtecke = []) {
  const maske = new Uint8Array(M * M), s = M / WORLD_SIZE, h = M / 2;
  const punkt = (x, z) => { const i = x * s + h | 0, j = z * s + h | 0; if (i >= 0 && j >= 0 && i < M && j < M) maske[j * M + i] = 1; };
  for (const [x, z, b, t] of rechtecke) for (let v = -t / 2; v <= t / 2; v += 1 / s) for (let u = -b / 2; u <= b / 2; u += 1 / s) punkt(x + u, z + v);
  for (const g of colliders) {
    if (g.userData.oberflaeche === 'rinde' || !g.attributes.position) continue;
    const p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count; if (p.count > 200000) continue;
    g.computeBoundingBox(); const b = g.boundingBox, boden = heightAt((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) + 1.9; if (b.max.y < boden) continue;
    for (let i = 0; i < n; i += 3) {
      const A = idx ? idx.getX(i) : i, B = idx ? idx.getX(i + 1) : i + 1, C = idx ? idx.getX(i + 2) : i + 2;
      if (Math.max(p.getY(A), p.getY(B), p.getY(C)) < boden) continue;
      const ax = p.getX(A), az = p.getZ(A), bx = p.getX(B) - ax, bz = p.getZ(B) - az, cx = p.getX(C) - ax, cz = p.getZ(C) - az;
      const k = Math.min(64, Math.ceil(Math.max(Math.hypot(bx, bz), Math.hypot(cx, cz)) * s * 1.5) || 1);
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) punkt(ax + (bx * u + cx * v) / k, az + (bz * u + cz * v) / k);
    }
  }
  return maske;
}

/** Fertiges Bild als Canvas (Norden oben). terrain = Geländenetz aus buildWorld, maske = grundrisse(). */
export function kartenBild(terrain, maske) {
  const pos = terrain.geometry.attributes.position, G = Math.round(Math.sqrt(pos.count)), H = new Float32Array(N * N), m = WORLD_SIZE / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * (G - 1), z = (j + 0.5) / N * (G - 1), a = Math.min(G - 2, x | 0), b = Math.min(G - 2, z | 0), fx = x - a, fz = z - b, o = b * G + a;
    H[j * N + i] = (pos.getY(o) * (1 - fx) + pos.getY(o + 1) * fx) * (1 - fz) + (pos.getY(o + G) * (1 - fx) + pos.getY(o + G + 1) * fx) * fz;
  }
  const grob = document.createElement('canvas'); grob.width = grob.height = N; const gc = grob.getContext('2d'), img = gc.createImageData(N, N), D = img.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, h = H[o], c = farbe(h, (i + 0.5) * m - WORLD_SIZE / 2, (j + 0.5) * m - WORLD_SIZE / 2); let l = 1;
    if (h > WATER_LEVEL) {
      const dx = (H[o + (i < N - 1 ? 1 : 0)] - H[o - (i ? 1 : 0)]) / (2 * m), dz = (H[o + (j < N - 1 ? N : 0)] - H[o - (j ? N : 0)]) / (2 * m);
      l = 1 + Math.max(-0.5, Math.min(0.42, (dx + dz) * 0.75)); // Licht von Nordwesten
      if (Math.floor(h / 10) !== Math.floor(H[o - (i ? 1 : 0)] / 10) || Math.floor(h / 10) !== Math.floor(H[o - (j ? N : 0)] / 10)) l *= 0.86; // Höhenlinien alle 10 m
    } else if (h > WATER_LEVEL - 0.7) l = 1.3; // Uferlinie
    D[o * 4] = c[0] * l; D[o * 4 + 1] = c[1] * l; D[o * 4 + 2] = c[2] * l; D[o * 4 + 3] = 255;
  }
  gc.putImageData(img, 0, 0);
  const bild = document.createElement('canvas'); bild.width = bild.height = M; const c = bild.getContext('2d'), s = M / WORLD_SIZE; c.imageSmoothingQuality = 'high'; c.drawImage(grob, 0, 0, M, M);
  c.lineCap = c.lineJoin = 'round';
  for (const [breite, f] of [[6.5, '#2d2a22a0'], [4.2, '#c2b38e']]) { c.strokeStyle = f; c.lineWidth = breite * s; for (const r of ROADS) { c.beginPath(); r.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x * s + M / 2, z * s + M / 2)); c.stroke(); } }
  // Gebäude: dunkler Schlagschatten, helle Dachfläche
  const dach = document.createElement('canvas'); dach.width = dach.height = M; const dc = dach.getContext('2d'), di = dc.createImageData(M, M), px = new Uint32Array(di.data.buffer);
  for (let o = 0; o < px.length; o++) if (maske[o]) px[o] = 0xffd3dde2; // ABGR
  dc.putImageData(di, 0, 0);
  c.save(); c.shadowColor = '#000000d0'; c.shadowBlur = 5; c.shadowOffsetX = c.shadowOffsetY = 2; c.drawImage(dach, 0, 0); c.restore();
  return bild;
}
