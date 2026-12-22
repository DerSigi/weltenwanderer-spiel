// Deterministisches 2D-Simplex-Rauschen + fBm.
export function makeRng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function makeNoise2D(seed = 1) {
  const rnd = makeRng(seed); const p = new Uint8Array(512); const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  // Richtungen als flache Felder und die drei Ecken ausgeschrieben: das Rauschen läuft beim Kartenbau zig Millionen Mal
  const GX = new Float64Array([1, -1, 1, -1, 1, -1, 0, 0]), GY = new Float64Array([1, 1, -1, -1, 0, 0, 1, -1]);
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  return (xin, yin) => {
    const s = (xin + yin) * F2; const i = Math.floor(xin + s), j = Math.floor(yin + s);
    const t = (i + j) * G2; const x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255; let n = 0;
    let tt = 0.5 - x0 * x0 - y0 * y0; if (tt >= 0) { tt *= tt; const q = p[ii + p[jj]] & 7; n += tt * tt * (GX[q] * x0 + GY[q] * y0); }
    tt = 0.5 - x1 * x1 - y1 * y1; if (tt >= 0) { tt *= tt; const q = p[ii + i1 + p[jj + j1]] & 7; n += tt * tt * (GX[q] * x1 + GY[q] * y1); }
    tt = 0.5 - x2 * x2 - y2 * y2; if (tt >= 0) { tt *= tt; const q = p[ii + 1 + p[jj + 1]] & 7; n += tt * tt * (GX[q] * x2 + GY[q] * y2); }
    return 70 * n;
  };
}
export function fbm(noise, x, y, oct = 5, lac = 2, gain = 0.5) {
  let a = 1, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); n += a; a *= gain; f *= lac; }
  return s / n;
}
