// Ziergehölze der Karten nach echten Orten: Kirschbaum, Palme, Hecke, Kranz und Blumenbeet. Gebaut wie die Bäume in nature.js
// (gewachsene Äste, Laubkarten aus dem Atlas), damit alle Pflanzen des Spiels zusammenpassen. Nur Optik, die Kollision steht in freiraum.js.
// ctx.stufe: 0 nah, 1 mittel, 2 fern.
import { limb, tint, merge, group } from './nature.js';
import { laubGeometrie, laubMaterial } from './laub.js';

const rinde = (toon) => toon(0xffffff, { vertexColors: true, surf: 'rinde', kachel: 0.9, staerke: 1.2, farbe: 0.9, roughness: 0.95 });
const alsOptik = (g) => { g.traverse(o => { if (o.isMesh) o.userData = { ...o.userData, optik: true }; }); return g; };

/** Kirschbaum in voller Blüte: kurzer Stamm, weit ausladende Äste, lockere Blütenwolken. */
export function buildKirsche({ THREE: T, toon, mesh, rng, stufe = 0 }) {
  const V = T.Vector3, holz = [], tips = [], nah = !stufe;
  const ast = (a, b, r, s, n) => holz.push(tint(T, limb(T, r, s, a, b, nah ? n : 5), 0x54443c, (x, y, z, i) => 0.84 + 0.16 * Math.sin(i * 5 + y * 3)));
  const gabel = new V(0.05, 1.9, -0.04); ast(new V(0, -0.4, 0), gabel, 0.36, 0.25, 12);
  for (let i = 0; i < 5 && nah; i++) { const a = i * 2.4; ast(new V(0, 0.4, 0), new V(Math.cos(a) * 0.55, -0.12, Math.sin(a) * 0.55), 0.17, 0.05, 6); }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.898 + rng() * 0.4, l = 1.05 + rng() * 0.55, m = new V(Math.cos(a) * l * 0.6, 3 + rng() * 0.5, Math.sin(a) * l * 0.6); ast(gabel, m, 0.15, 0.09, 7);
    for (const d of [-0.42, 0.3]) { const e = new V(Math.cos(a + d) * (l + 0.45), 3.65 + rng() * 1.05, Math.sin(a + d) * (l + 0.45)); if (stufe < 2) ast(m, e, 0.085, 0.02, 5); tips.push([e, 0.62 + rng() * 0.3, 0.5]); }
    tips.push([m.clone().add(new V(0, 1 + rng() * 0.6, 0)), 0.72, 0.55]);
  }
  tips.push([new V(0, 5, 0), 0.95, 0.75], [new V(0.5, 5.4, -0.3), 0.6, 0.5]);
  const krone = laubGeometrie(T, rng, tips, new V(0, 4.1, 0), 'Birke', [9, 5, 3][stufe], [0.8, 1.05, 1.35][stufe], 1.12), teile = [[merge(T, holz, { normals: 'glatt' }), rinde(toon)], [krone, laubMaterial(T, 'bluete')]];
  return alsOptik(group(T, mesh, 'Kirschbaum', teile));
}

/** Dattelpalme: geringelter, leicht geneigter Stamm und gefiederte Wedel. */
export function buildPalme({ THREE: T, toon, mesh, rng, stufe = 0 }) {
  const V = T.Vector3, holz = [], P = [], N = [], C = [], nah = !stufe, ringe = [16, 8, 4][stufe], mitte = (h) => new V(h * h * 0.0035, h, 0), gruen = new T.Color(), v = new V(), q = new V();
  for (let i = 0; i < ringe; i++) { const h0 = i * 6.3 / ringe - (i ? 0 : 0.3), h1 = (i + 1) * 6.3 / ringe; holz.push(tint(T, limb(T, 0.2 - i / ringe * 0.05, 0.235 - i / ringe * 0.05, mitte(h0), mitte(h1), nah ? 10 : 6), 0x6b5a48, (x, y) => 0.72 + 0.4 * Math.min(1, Math.max(0, (y - h0) / (h1 - h0))))); }
  const kopf = mitte(6.25), dreieck = (a, b, c, hell) => { for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); v.copy(p).sub(kopf).setY(0).normalize().multiplyScalar(0.35).setY(0.94).normalize(); N.push(v.x, v.y, v.z); C.push(gruen.r * hell, gruen.g * hell, gruen.b * hell); } };
  const wedel = 21, paare = [20, 11, 6][stufe], dick = [2, 3.4, 5.4][stufe];
  for (let w = 0; w < wedel; w++) {
    const a = w * 2.4, steil = 0.95 - w / wedel * 1.25 + (rng() - 0.5) * 0.15, L = 2.5 + rng() * 0.5, ri = new V(Math.cos(a), 0, Math.sin(a)), quer = new V(-ri.z, 0, ri.x); gruen.setHex(w > wedel - 4 ? 0x7a6c3c : 0x4c6130);
    const ort = (s) => kopf.clone().addScaledVector(ri, Math.sin(s * 1.35) * L * 0.85).add(new V(0, s * steil * L * 0.62 - s * s * L * 0.62, 0)); // Rippe hängt nach außen durch
    for (let i = 0; i < 6; i++) { const A = ort(i / 6), B = ort((i + 1) / 6), d = 0.03 * (1 - i / 7); dreieck(A.clone().addScaledVector(quer, d), A.clone().addScaledVector(quer, -d), B, 0.85); }
    for (let i = 1; i <= paare; i++) {
      const s = i / (paare + 0.5), A = ort(s), B = ort(Math.min(1, s + 0.05)), l = (0.16 + 0.52 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08))) * (0.9 + rng() * 0.2), vor = q.copy(B).sub(A).normalize().clone(), hell = 0.75 + 0.4 * rng();
      for (const seite of [-1, 1]) { const ende = A.clone().addScaledVector(quer, seite * l * 0.8).addScaledVector(vor, l * 0.55).add(new V(0, -l * 0.28, 0)), knick = A.clone().lerp(ende, 0.5).add(new V(0, l * 0.09, 0)), b = 0.024 * dick; dreieck(A.clone().addScaledVector(vor, -b), A.clone().addScaledVector(vor, b), knick, hell); dreieck(knick.clone().addScaledVector(vor, -b), ende, knick.clone().addScaledVector(vor, b), hell); }
    }
  }
  const laub = new T.BufferGeometry(); laub.setAttribute('position', new T.Float32BufferAttribute(P, 3)); laub.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); laub.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  if (nah) for (let i = 0; i < 26; i++) holz.push(tint(T, new T.SphereGeometry(0.045, 6, 5).translate(kopf.x + Math.cos(i * 2.4) * (0.2 + rng() * 0.1), 5.72 + rng() * 0.36, Math.sin(i * 2.4) * (0.2 + rng() * 0.1)), 0x8a5a2a, 1));
  return alsOptik(group(T, mesh, 'Palme', [[merge(T, holz, { normals: 'glatt' }), rinde(toon)], [laub, toon(0xffffff, { vertexColors: true, surf: 'gras', kachel: 2, staerke: 0.3, farbe: 0.35, roughness: 0.62, side: T.DoubleSide })]]));
}

/** Blattkleid einer geschnittenen Hecke (l × h × t), sitzt auf dem dunklen Kern aus freiraum.js. */
export function buildHeckenlaub({ THREE: T, mesh, rng, stufe = 0 }, l, h, t) {
  const tips = [], s = [0.42, 0.62, 0.9][stufe], reihe = (n) => Array.from({ length: n }, (_, i) => (i + 0.5) / n), nx = Math.ceil(l / s), ny = Math.ceil(h / s), nz = Math.ceil(t / s), r = s * 0.75;
  const setz = (x, y, z) => tips.push([new T.Vector3(x + (rng() - 0.5) * 0.1, y + (rng() - 0.5) * 0.08, z + (rng() - 0.5) * 0.06), r, r * 0.8]);
  for (const u of reihe(nx)) { for (const v of reihe(ny)) for (const d of [-1, 1]) setz((u - 0.5) * l, v * h, d * (t / 2 - 0.06)); for (const w of reihe(nz)) setz((u - 0.5) * l, h - 0.08, (w - 0.5) * t); }
  for (const d of [-1, 1]) for (const v of reihe(ny)) for (const w of reihe(nz)) setz(d * (l / 2 - 0.06), v * h, (w - 0.5) * t);
  return alsOptik(group(T, mesh, 'Hecke', [[laubGeometrie(T, rng, tips, new T.Vector3(0, h * 0.3, 0), 'Busch', [4, 3, 2][stufe], [0.85, 0.95, 1.05][stufe], 1.05), laubMaterial(T)]]));
}

/** Gebundenes Tannengrün: Kranz mit Radius R auf Höhe y, darüber Krone (Maibaum). */
export function buildKranz({ THREE: T, mesh, rng, stufe = 0 }, R, y, krone) {
  const tips = [], n = [34, 22, 14][stufe]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; tips.push([new T.Vector3(Math.cos(a) * R, y, Math.sin(a) * R), 0.3, 0.3]); }
  for (let i = 0; i < 16; i++) { const h = i / 16, a = i * 2.4, r = (1 - h) * 0.55; tips.push([new T.Vector3(Math.cos(a) * r, krone + h * 2, Math.sin(a) * r), 0.42 - h * 0.2, 0.3]); }
  return alsOptik(group(T, mesh, 'Kranz', [[laubGeometrie(T, rng, tips, new T.Vector3(0, y, 0), 'Busch', [8, 5, 3][stufe], [0.95, 1.1, 1.3][stufe], 0.95), laubMaterial(T)]]));
}

/** Bepflanzung eines Beets (l × t): Blattgrün und Blüten in Reihen. */
export function buildBeet({ THREE: T, mesh, rng, stufe = 0 }, l, t) {
  const tips = []; for (let i = 0; i < 24; i++) tips.push([new T.Vector3(((i % 8) + 0.5) / 8 * l - l / 2, 0.26, (Math.floor(i / 8) + 0.5) / 3 * t - t / 2), 0.26, 0.16]);
  const teile = [[laubGeometrie(T, rng, tips, new T.Vector3(0, 0, 0), 'Busch', [5, 3, 2][stufe], 0.85, 1.05), laubMaterial(T)]];
  if (stufe < 2) for (const [k, art] of [[0, 'bluete-rot'], [1, 'bluete-weiss'], [2, 'bluete-gelb']]) { const b = []; for (let i = 0; i < 16; i++) b.push([new T.Vector3((i + 0.5) / 16 * l - l / 2, 0.36 + rng() * 0.07, (k + 0.5) / 3 * t - t / 2 + (rng() - 0.5) * 0.2), 0.12, 0.08]); teile.push([laubGeometrie(T, rng, b, new T.Vector3(0, 0, 0), 'Birke', [4, 2][stufe], 0.75, 1.1), laubMaterial(T, art)]); }
  return alsOptik(group(T, mesh, 'Blumenbeet', teile, { shadows: false }));
}
