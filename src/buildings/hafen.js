// Hafen von Eisenhafen: Frachtschiff, Portalkran, Container, Stege, Kutter und Ladung (eigenes Design, erfundene Namen).
// Aufbau wie stadtmoebel.js: fn(ctx) → Group, ctx.stufe 0 nah, 1 mittel, 2 fern. Lange Seite entlang +Z.
// Schiffe, Boote und Stege haben ihren Ursprung auf der Wasserlinie (y = 0), alles andere auf dem Kai.
import { start } from './stadtmoebel.js';
import { requisiten, alsStoff, GLAS, BETON, ROST, GUMMI, SACK } from './baukasten.js';
import { STAHL, RAHMEN, WEISS } from './stadt.js';
import { aufschrift } from './schilder.js';

const lack = (c) => alsStoff(c, 'lack');
export const CONTAINER = [lack(0x8a3b2b), lack(0x2b5170), lack(0x3a6350), lack(0xb07f2c), lack(0x868b8c), lack(0x7a2f45)];
const REEDEREI = ['NORDLICHT', 'EISENHAFEN', 'KORMORAN', 'HANSEN & SOHN', 'MERIDIAN', 'SALZWIND'];
const KRANGELB = lack(0xc08f1d), RUMPF = lack(0x1f2c38), UNTERWASSER = lack(0x6e2a22), AUFBAU = lack(0xb9b8ae), DECKROT = alsStoff(0x5f3a30, 'stahl'), LUKE = lack(0x47564d), KUTTER = [lack(0x2e5a78), lack(0x6d2b26), lack(0x3f5f4a)];
const PLANKE = alsStoff(0x6d5a45, 'holz'), PFAHL = alsStoff(0x443628, 'holz'), GRANIT = alsStoff(0x7d7a73, 'stein'), NETZ = alsStoff(0x3d5a52, 'tuch'), PLANE = alsStoff(0x3b4f5e, 'tuch'), WARNGELB = lack(0xbf9a22), RETTUNG = lack(0xb8541d);
export const KAI_HOCH = 3; // Oberkante des Kais über dem Wasser

/** Schiffsseiten: stationen [[z, halbe Breite je Höhe …]], hoehen [y …]; beide Seiten und der Heckspiegel. */
function seiten(T, stationen, hoehen) {
  const P = [], I = [], m = hoehen.length, n = stationen.length;
  for (const s of [1, -1]) {
    const o = P.length / 3; for (const [z, ...w] of stationen) hoehen.forEach((y, l) => P.push(s * w[l], y, z));
    for (let i = 0; i < n - 1; i++) for (let l = 0; l < m - 1; l++) { const a = o + i * m + l, b = a + m, d = a + 1, c = b + 1; s > 0 ? I.push(a, d, b, b, d, c) : I.push(a, b, d, b, c, d); }
  }
  { const [z, ...w] = stationen[0], o = P.length / 3; hoehen.forEach((y, l) => P.push(-w[l], y, z, w[l], y, z)); for (let l = 0; l < m - 1; l++) { const a = o + l * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Deck mit Umriss aus [[z, halbe Breite]] und rechteckigem Loch [x0, x1, z0, z1]. */
function deck(T, umriss, y, dicke, loch) {
  const s = new T.Shape(); umriss.forEach(([z, w], i) => i ? s.lineTo(w, -z) : s.moveTo(w, -z)); for (const [z, w] of umriss.slice().reverse()) s.lineTo(-w, -z); s.closePath();
  if (loch) { const [a, b, c, d] = loch, h = new T.Path(); h.moveTo(a, -c); h.lineTo(b, -c); h.lineTo(b, -d); h.lineTo(a, -d); h.closePath(); s.holes.push(h); }
  return new T.ExtrudeGeometry(s, { depth: dicke, bevelEnabled: false, steps: 1 }).rotateX(-Math.PI / 2).translate(0, y - dicke, 0);
}
/** Stange zwischen zwei Punkten. */
export function stange(K, a, b, r, f, n = 6) {
  const T = K.T, A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), l = D.length();
  K.S.add(f, new T.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize())).translate(A.x, A.y, A.z));
}
/** Wand entlang x (achse 'x', bei z = c) oder z mit Öffnungen [u0, u1, y0, y1]. */
export function wand(K, achse, c, u0, u1, y0, y1, f, oeff = [], d = 0.12) {
  const k = (a, b, h0, h1) => { if (b - a > 0.01 && h1 - h0 > 0.01) achse === 'x' ? K.kasten(a, b, h0, h1, c - d / 2, c + d / 2, f) : K.kasten(c - d / 2, c + d / 2, h0, h1, a, b, f); };
  let u = u0; for (const [a, b, h0, h1] of oeff) { k(u, a, y0, y1); k(a, b, y0, y0 + h0); k(a, b, y0 + h1, y1); u = b; } k(u, u1, y0, y1);
}
/** Geländer: Kollision als dünne Wand, sichtbar als Rohre. */
export function reling(K, a, b, h = 1.05, f = STAHL) {
  const [x0, y0, z0] = a, [x1, y1, z1] = b, l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.6)), T = K.T, ry = Math.atan2(x1 - x0, z1 - z0), rx = -Math.atan2(y1 - y0, l);
  K.nur(() => { for (const v of [h, h / 2]) K.S.setz(f, new T.BoxGeometry(0.06, 0.06, Math.hypot(l, y1 - y0)), [(x0 + x1) / 2, (y0 + y1) / 2 + v, (z0 + z1) / 2], [rx, ry, 0]); });
  K.optik(() => { for (const v of K.fern ? [h] : [h, h * 0.66, h * 0.33]) stange(K, [x0, y0 + v, z0], [x1, y1 + v, z1], v === h ? 0.028 : 0.016, f, K.nah ? 6 : 4); if (!K.fern) for (let i = 0; i <= n; i++) { const t = i / n; stange(K, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + h, z0 + (z1 - z0) * t], 0.022, f, 5); } });
}
/** Treppe entlang z: von (z0, y0) nach (z1, y1), Breite x0…x1. Volle Stufen, damit man nicht darunter hängen bleibt. */
export function treppe(K, x0, x1, z0, z1, y0, y1, f = STAHL, gelaender = [1, 1]) {
  const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.2)), dz = (z1 - z0) / n, dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + i * dz, b = a + dz * 1.15, y = y0 + (i + 1) * dy; K.kasten(x0, x1, y - 0.16, y, Math.min(a, b), Math.max(a, b), f); }
  [x0 + 0.04, x1 - 0.04].forEach((x, i) => { if (gelaender[i]) reling(K, [x, y0 + dy, z0], [x, y1, z1], 1, f); });
}
const netz = () => { const navi = { p: [], k: [], aussen: [], fenster: [] }; return { navi, kn: (...p) => navi.p.push(p.map(v => +v.toFixed(2))) - 1, weg: (...l) => { for (let i = 1; i < l.length; i++) navi.k.push([l[i - 1], l[i]]); }, aussen: (k) => navi.aussen.push({ k, strasse: true }) }; };

// ---------- Container ----------
/** Ein Container (Mitte x, Boden y, Mitte z). offen = beide Enden offen, man kann hindurchlaufen. */
function container(K, x, y, z, nr, { L = 12.2, offen = false } = {}) {
  const { T, S } = K, B = 2.44, H = 2.6, F = CONTAINER[nr % CONTAINER.length], h = L / 2, b = B / 2;
  if (offen) { K.nur(() => { for (const s of [-1, 1]) K.kasten(x + s * b - 0.05, x + s * b + 0.05, y, y + H, z - h, z + h, F); K.kasten(x - b, x + b, y, y + 0.14, z - h, z + h, F); K.kasten(x - b, x + b, y + H - 0.08, y + H, z - h, z + h, F); }); }
  else K.nur(() => K.kasten(x - b, x + b, y, y + H, z - h, z + h, F));
  K.optik(() => {
    if (!K.nah) { if (offen) { for (const s of [-1, 1]) K.kasten(x + s * b - 0.05, x + s * b + 0.05, y, y + H, z - h, z + h, F); K.kasten(x - b, x + b, y + H - 0.08, y + H, z - h, z + h, F); K.kasten(x - b, x + b, y, y + 0.14, z - h, z + h, F); } else K.kasten(x - b + 0.03, x + b - 0.03, y, y + H, z - h, z + h, F); return; }
    // Wellblech: Längswände als gezogener Zickzack, Dach und Stirnseiten glatt mit Sicken
    const n = Math.round((L - 0.3) / 0.28), wt = 0.036; for (const s of [-1, 1]) { const p = new T.Shape(), a = [], q = (L - 0.3) / n; for (let i = 0; i < n; i++) { const u = -h + 0.15 + i * q; a.push([u, 0], [u + q * 0.3, 0], [u + q * 0.5, wt], [u + q * 0.8, wt]); } a.push([h - 0.15, 0]); a.forEach(([u, t], i) => { const X = s * (b - 0.02 - t); i ? p.lineTo(X, -u) : p.moveTo(X, -u); }); p.lineTo(s * (b - 0.09), -(h - 0.15)); p.lineTo(s * (b - 0.09), h - 0.15); p.closePath(); S.add(F, new T.ExtrudeGeometry(p, { depth: H - 0.28, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(x, y + 0.15, z)); }
    for (const s of [-1, 1]) { for (const v of [0, H - 0.13]) K.kasten(x + s * b - 0.06, x + s * b + 0.005, y + v, y + v + (v ? 0.13 : 0.16), z - h, z + h, F); for (const e of [-1, 1]) { K.kasten(x + s * b - 0.09, x + s * b + 0.01, y, y + H, z + e * h - 0.09, z + e * h + 0.09, F); for (const v of [0, H - 0.12]) K.kasten(x + s * b - 0.1, x + s * b + 0.02, y + v, y + v + 0.12, z + e * h - 0.11, z + e * h + 0.11, RAHMEN); } }
    K.kasten(x - b, x + b, y + H - 0.05, y + H - 0.02, z - h, z + h, F); for (let i = 0; i < n; i += 2) K.kasten(x - b + 0.12, x + b - 0.12, y + H - 0.02, y + H, z - h + 0.3 + i * 0.28, z - h + 0.44 + i * 0.28, F);
    K.kasten(x - b, x + b, y + 0.02, y + 0.14, z - h, z + h, offen ? PLANKE : F);
    if (offen) for (const e of [-1, 1]) for (const s of [-1, 1]) S.setz(F, new T.BoxGeometry(0.05, H - 0.25, 1.15), [x + s * (b + 0.06), y + H / 2, z + e * (h + 0.58)], [0, s * e * 0.06, 0]);
    else { K.kasten(x - b + 0.05, x + b - 0.05, y + 0.1, y + H - 0.1, z - h + 0.02, z - h + 0.06, F); for (let i = 0; i < 6; i++) K.kasten(x - b + 0.2 + i * 0.38, x - b + 0.34 + i * 0.38, y + 0.15, y + H - 0.15, z - h - 0.005, z - h + 0.03, F);
      for (const s of [-1, 1]) { K.kasten(x + s * 0.57 - 0.55, x + s * 0.57 + 0.55, y + 0.14, y + H - 0.13, z + h - 0.05, z + h + 0.01, F); for (const q of [0.25, 0.85]) { stange(K, [x + s * q, y + 0.1, z + h + 0.04], [x + s * q, y + H - 0.1, z + h + 0.04], 0.018, STAHL, 6); K.kasten(x + s * q - 0.03, x + s * q + 0.2, y + 1.1, y + 1.15, z + h + 0.03, z + h + 0.07, STAHL); } } }
  });
  if (!K.fern && !offen) for (const s of [-1, 1]) K.bild(aufschrift(K.ctx, REEDEREI[nr % REEDEREI.length], Math.min(6.4, L * 0.52), 0.95, [x + s * (b + 0.012), y + 1.5, z], { ry: s * Math.PI / 2 }));
}
function mitBild(ctx) { const K = start(ctx), l = []; K.ctx = ctx; K.bild = (m) => { if (m) l.push(m); }; const f = K.fertig; K.fertig = (...a) => { const g = f(...a); for (const m of l) g.add(m); return g; }; return K; }
const stapel = (name, liste, fuss) => (ctx) => { const K = mitBild(ctx); for (const [x, y, z, nr, o] of liste) container(K, x, y * 2.6, z, nr, o); return K.fertig(name, fuss); };
const S20 = { L: 6.06 };

// ---------- Kaikante ----------
/** 20 m Kaimauer: Granitkante, Poller, Reifen als Fender, Leiter. Wasser liegt bei −x, Ursprung auf der Kante. */
export function buildKaikante(ctx) {
  const K = start(ctx), { T, S } = K; K.kasten(0, 0.9, 0, 0.12, -10, 10, GRANIT);
  for (const z of [-6, 6]) { S.add(STAHL, new T.CylinderGeometry(0.2, 0.26, 0.55, K.nah ? 14 : 7).translate(0.95, 0.4, z)); K.optik(() => { S.add(STAHL, new T.CylinderGeometry(0.31, 0.27, 0.16, K.nah ? 14 : 7).translate(0.95, 0.72, z)); if (K.nah) { S.add(STAHL, new T.CylinderGeometry(0.42, 0.44, 0.06, 14).translate(0.95, 0.14, z)); for (let i = 0; i < 3; i++) S.setz(SACK, new T.TorusGeometry(0.27, 0.035, 6, 16), [0.95, 0.24 + i * 0.07, z], [Math.PI / 2 + 0.04 * i, 0, 0]); } }); }
  K.optik(() => {
    if (K.fern) return; for (let z = -9.99; z < 9.9; z += 2) K.kasten(-0.012, 0.91, 0.121, 0.124, z, z + 0.02, RAHMEN);
    for (const z of [-8.5, -3, 3, 8.5]) { S.setz(GUMMI, new T.TorusGeometry(0.42, 0.17, K.nah ? 8 : 5, K.nah ? 18 : 9), [-0.2, -1.3, z], [0, Math.PI / 2, 0]); for (const q of [-0.2, 0.2]) stange(K, [-0.05, 0, z + q], [-0.2, -0.95, z + q], 0.015, ROST, 4); }
    for (const q of [-0.22, 0.22]) stange(K, [-0.12, 0.1, q], [-0.12, -4, q], 0.025, ROST, 5); if (K.nah) for (let i = 0; i < 13; i++) stange(K, [-0.12, -0.1 - i * 0.3, -0.22], [-0.12, -0.1 - i * 0.3, 0.22], 0.018, ROST, 5);
    K.kasten(0.95, 1.05, 0.004, 0.008, -10, 10, WARNGELB); for (const x of [5.05, 5.25, 15.55, 15.75]) K.kasten(x, x + 0.07, 0, 0.012, -10, 10, STAHL); // Kranschienen im Boden
  });
  return K.fertig('Kaikante', 10);
}

// ---------- Portalkran ----------
/** Portal auf Schienen (Spur 10,5 m), Plattform auf 11 m mit Seilwinde an der Nordseite. Der Ausleger dreht sich (hafenleben.js). */
export function buildPortalkran(ctx) {
  const K = mitBild(ctx), { T, S } = K, H = 11, sx = 5.25, sz = 4.2, F = KRANGELB;
  for (const x of [-sx, sx]) {
    K.kasten(x - 0.35, x + 0.35, 0.45, 1.15, -sz - 1, sz + 1, F);
    for (const z of [-sz, sz]) { K.kasten(x - 0.3, x + 0.3, 1.1, H - 0.7, z - 0.3, z + 0.3, F); K.optik(() => { for (const q of [-0.7, 0, 0.7]) S.add(STAHL, new T.CylinderGeometry(0.3, 0.3, 0.22, K.nah ? 14 : 7).rotateZ(Math.PI / 2).translate(x, 0.3, z + q)); if (K.nah) for (let i = 0; i < 9; i++) K.kasten(x - 0.33, x + 0.33, 1.6 + i * 1.02, 1.66 + i * 1.02, z - 0.33, z + 0.33, F); }); }
    K.optik(() => { stange(K, [x, 1.3, -sz], [x, H - 0.9, sz], 0.11, F); stange(K, [x, 1.3, sz], [x, H - 0.9, -sz], 0.11, F); });
  }
  for (const z of [-sz, sz]) { K.kasten(-sx, sx, H - 1.1, H - 0.2, z - 0.25, z + 0.25, F); K.optik(() => { for (const s of [-1, 1]) stange(K, [s * sx, H - 3.4, z], [s * (sx - 2.4), H - 1, z], 0.12, F); }); }
  K.kasten(-sx - 0.6, sx + 0.6, H - 0.2, H, -sz - 0.6, sz + 0.6, STAHL);
  const X = sx + 0.55, Z = sz + 0.55; reling(K, [-X, H, Z], [X, H, Z]); reling(K, [-X, H, -Z], [-X, H, Z]); reling(K, [X, H, -Z], [X, H, Z]); reling(K, [-X, H, -Z], [-0.9, H, -Z]); reling(K, [0.9, H, -Z], [X, H, -Z]);
  S.add(F, new T.CylinderGeometry(1.5, 1.8, 2, K.fern ? 8 : 20).translate(0, H + 1, 0)); K.optik(() => S.add(STAHL, new T.CylinderGeometry(1.75, 1.75, 0.22, K.fern ? 8 : 24).translate(0, H + 2.05, 0)));
  K.kasten(3, 5, H, H + 1.2, 1.6, 3.8, LUKE); K.optik(() => { if (!K.nah) return; for (let i = 0; i < 6; i++) K.kasten(2.98, 5.02, H + 0.2 + i * 0.14, H + 0.26 + i * 0.14, 1.58, 3.82, STAHL); for (const q of [-1, 1]) for (let i = 0; i < 8; i++) S.setz(i % 2 ? RAHMEN : F, new T.BoxGeometry(0.02, 0.3, 0.36), [q * (sx + 0.36), 0.8, -1.3 + i * 0.36], [0, 0, 0]); });
  if (!K.fern) K.bild(aufschrift(ctx, 'EISENHAFEN 7', 6, 0.7, [0, H - 0.65, sz + 0.262]));
  return K.fertig('Portalkran', 7, { hoehe: 14, winden: [{ seil: [0, -sz - 1.6], wand: sz + 0.6, oben: H + 2.6, aus: [0, H, -sz + 0.5] }], beute: [{ x: -3.8, y: H, z: 2.6, rot: Math.PI / 2 }] });
}
/** Drehteil des Krans: Kabine, Gegengewicht, Gitterausleger. Ursprung = Drehkranz, Ausleger nach +z. Nur Optik. */
export function buildKranarm(ctx) {
  const K = start(ctx), { T, S } = K, F = KRANGELB, L = 27, steig = 0.62;
  K.optik(() => {
    K.kasten(-1.6, 1.6, 0, 0.5, -4.6, 2, STAHL); K.kasten(-1.5, 1.5, 0.5, 2.9, -4.4, -0.6, F); K.kasten(-1.55, 1.55, 0.5, 2.2, -5.6, -4.4, BETON); K.kasten(-1.6, 1.6, 2.9, 3.05, -4.5, -0.5, STAHL);
    K.kasten(0.7, 2.1, 0.5, 2.7, 0, 2.1, F); K.kasten(0.75, 2.05, 1.2, 2.5, 2.1, 2.13, GLAS); K.kasten(2.1, 2.13, 1.2, 2.5, 0.3, 2, GLAS);
    const o = (t, x, y) => [x, 1 + Math.sin(steig) * t + y * Math.cos(steig), 1.4 + Math.cos(steig) * t - y * Math.sin(steig)], br = (t) => 0.75 * (1 - t / L * 0.65), n = 13;
    for (const x of [-1, 1]) for (const y of [-1, 1]) stange(K, o(0, x * 0.75, y * 0.6), o(L, x * br(L), y * 0.22), 0.07, F);
    for (let i = 0; i < n; i++) { const a = i / n * L, b = (i + 1) / n * L, ya = 0.6 - 0.38 * a / L, yb = 0.6 - 0.38 * b / L, w = i % 2 ? 1 : -1; for (const x of [-1, 1]) stange(K, o(a, x * br(a), w * ya), o(b, x * br(b), -w * yb), 0.035, F, 5); for (const y of [-1, 1]) stange(K, o(a, w * br(a), y * ya), o(b, -w * br(b), y * yb), 0.03, F, 5); }
    stange(K, [0, 3, -2], [0, 7, -1.2], 0.12, F); for (const s of [-1, 1]) { stange(K, [s * 0.3, 7, -1.2], o(L, s * 0.2, 0.2), 0.03, STAHL, 4); stange(K, [s * 0.9, 3, -4.2], [0, 7, -1.2], 0.05, STAHL, 5); }
    S.setz(STAHL, new T.CylinderGeometry(0.35, 0.35, 0.3, 14), o(L, 0, 0), [0, 0, Math.PI / 2]);
  });
  const g = K.fertig('Kranarm', 28); g.userData.spitze = [0, 1 + Math.sin(steig) * L, 1.4 + Math.cos(steig) * L]; return g;
}
/** Last am Haken: Traverse und Container, Ursprung = Seilansatz oben am Haken. */
export function buildKranlast(ctx) { const K = mitBild(ctx); container(K, 0, -4.6, 0, 1, S20); K.optik(() => { K.kasten(-0.2, 0.2, -0.5, 0, -0.2, 0.2, WARNGELB); for (const s of [-1, 1]) for (const z of [-2.9, 2.9]) stange(K, [0, -0.4, 0], [s * 1.15, -2, z], 0.02, STAHL, 4); }); return K.fertig('Last', 3); }

// ---------- Frachtschiff ----------
/** Stückgutfrachter „Marlene“, 92 m: Deck, offener Laderaum mit Treppe, Aufbau mit drei Ebenen, Brücke. Gangway zum Kai bei +x. */
export function buildFrachter(ctx) {
  const K = mitBild(ctx), { T, S } = K, D = 5.2, N = netz(), { kn, weg } = N, beute = [];
  const st = [[-45, 1.4, 4.6, 6.1], [-42, 2.8, 6, 6.8], [-36, 5, 7, 7], [-20, 6.2, 7, 7], [17.4, 6.2, 7, 7], [20.2, 6.1, 6.95, 7], [28, 4.9, 6.4, 6.9], [35, 2.9, 4.7, 6.2], [40, 1.3, 2.7, 4.8], [44, 0.3, 0.9, 2.7], [46.6, 0.02, 0.06, 0.12]];
  S.add(UNTERWASSER, seiten(T, st.map(([z, a, b]) => [z, a, b]), [-3.5, 0.5])); S.add(RUMPF, seiten(T, st.map(([z, , b, c]) => [z, b, c]), [0.5, D]));
  const um = st.map(([z, , , c]) => [z, c]), loch = [-4.4, 4.4, -5, 14], [lx0, lx1, lz0, lz1] = loch, L0 = 0.9; S.add(DECKROT, deck(T, um, D, 0.22, loch));
  // Schanzkleid mit Lücke an der Gangway, oben ein weißer Streifen
  for (const s of [-1, 1]) for (let i = 0; i < um.length - 1; i++) {
    const [z0, w0] = um[i], [z1, w1] = um[i + 1]; if (s > 0 && z0 === 17.4) continue; const l = Math.hypot(z1 - z0, w1 - w0), ry = Math.atan2(s * (w1 - w0), z1 - z0), vorn = z0 > 27 ? 0.35 : 0;
    S.setz(RUMPF, new T.BoxGeometry(0.12, 1.05 + vorn, l + 0.08), [s * ((w0 + w1) / 2 - 0.06), D + (1.05 + vorn) / 2, (z0 + z1) / 2], [0, ry, 0]); K.optik(() => S.setz(AUFBAU, new T.BoxGeometry(0.2, 0.08, l + 0.1), [s * ((w0 + w1) / 2 - 0.06), D + 1.09 + vorn, (z0 + z1) / 2], [0, ry, 0]));
  }
  K.kasten(-6.1, 6.1, D, D + 1.05, -45.05, -44.93, RUMPF);
  // Laderaum
  K.kasten(lx0 - 0.15, lx1 + 0.15, L0 - 0.2, L0, lz0 - 0.15, lz1 + 0.15, DECKROT); for (const x of [lx0 - 0.08, lx1 + 0.08]) K.kasten(x - 0.07, x + 0.07, L0, D, lz0, lz1, LUKE); for (const z of [lz0 - 0.08, lz1 + 0.08]) K.kasten(lx0 - 0.1, lx1 + 0.1, L0, D, z - 0.07, z + 0.07, LUKE);
  K.optik(() => { if (!K.fern) for (let z = lz0 + 1; z < lz1; z += 1.6) for (const s of [-1, 1]) K.kasten(s * 4.36 - 0.05, s * 4.36 + 0.05, L0, D - 0.25, z - 0.08, z + 0.08, STAHL); });
  treppe(K, lx1 - 1.35, lx1 - 0.05, 5.6, 12.6, L0, D, STAHL, [1, 0]); K.kasten(lx1 - 1.4, lx1 + 0.02, D - 0.2, D, 12.5, lz1 + 0.05, STAHL);
  const S0 = 1.0; reling(K, [lx0 - 0.3, D, lz0 - 0.3], [lx1 + 0.3, D, lz0 - 0.3], S0); reling(K, [lx0 - 0.3, D, lz0 - 0.3], [lx0 - 0.3, D, lz1 + 0.3], S0); reling(K, [lx1 + 0.3, D, lz0 - 0.3], [lx1 + 0.3, D, 12.4], S0); reling(K, [lx0 - 0.3, D, lz1 + 0.3], [lx1 - 1.5, D, lz1 + 0.3], S0);
  const R = requisiten(ctx, S);
  for (const [x, z, w, h, l] of [[-3.2, -3.4, 1, 1.1, 1.2], [-3.1, -1.9, 0.9, 0.9, 0.9], [1.3, -3.2, 1.2, 1.3, 1.2], [-3.1, 6.5, 1.1, 1.2, 2.4], [-3, 12, 1.1, 1, 1.1]]) { K.nur(() => K.kasten(x - w, x + w, L0, L0 + h, z - l, z + l, PLANKE)); K.optik(() => { K.kasten(x - w, x + w, L0 + 0.1, L0 + h, z - l, z + l, PLANKE); if (K.nah) for (const q of [-1, 0, 1]) { K.kasten(x - w - 0.02, x + w + 0.02, L0 + 0.1, L0 + h + 0.02, z + q * (l - 0.08) - 0.06, z + q * (l - 0.08) + 0.06, PFAHL); K.kasten(x - w * 0.95, x + w * 0.95, L0, L0 + 0.1, z + q * l * 0.7 - 0.07, z + q * l * 0.7 + 0.07, PFAHL); } }); }
  // Deckslast: Container vor der Ladeluke, dahinter Ladebaum
  for (const [x, y, z, nr] of [[-2.5, 0, 29, 0], [0, 0, 29, 3], [2.5, 0, 29, 2], [-1.25, 1, 29, 1], [1.25, 1, 29, 4], [-2.6, 0, -16.5, 5], [0, 0, -16.5, 1], [0, 1, -16.5, 0]]) container(K, x, D + y * 2.6, z, nr, z > 0 ? {} : S20);
  K.kasten(-0.5, 0.5, D, D + 1.4, -9.8, -8.8, AUFBAU); S.add(KRANGELB, new T.CylinderGeometry(0.28, 0.36, 9, K.fern ? 6 : 12).translate(0, D + 5.4, -9.3)); K.optik(() => { stange(K, [0, D + 2.2, -8.9], [0, D + 9.4, 6.4], 0.16, KRANGELB); stange(K, [0, D + 9.8, -9.3], [0, D + 9.4, 6.4], 0.03, STAHL, 4); stange(K, [0, D + 9.3, 6.3], [0, D + 4.2, 6.3], 0.02, STAHL, 4); K.kasten(-0.14, 0.14, D + 3.7, D + 4.2, 6.16, 6.44, WARNGELB); });
  // Aufbau achtern: Messe (A), Kammern (B), Brücke (C). Treppen außen, A→B an Steuerbord (+x), B→C an Backbord
  const h = 2.8, A = D, B = A + h, C = B + h, X = 4.9, z0 = -41, z1 = -26, tuer = (u) => [u - 0.6, u + 0.6, 0, 2.15], F = AUFBAU;
  wand(K, 'z', X, z0, z1, A, B - 0.15, F, [[-39.4, -38.6, 1, 1.8], tuer(-32.5), [-29.4, -28.6, 1, 1.8]]); wand(K, 'z', -X, z0, z1, A, B - 0.15, F, [tuer(-37), [-33.4, -32.6, 1, 1.8], [-29.4, -28.6, 1, 1.8]]); wand(K, 'x', z0, -X, X, A, B - 0.15, F, [[-2.4, -1.6, 1, 1.8], [1.6, 2.4, 1, 1.8]]); wand(K, 'x', z1, -X, X, A, B - 0.15, F, [[-3.4, -2.6, 1, 1.8], tuer(0), [2.6, 3.4, 1, 1.8]]);
  const s0 = -27.2, s1 = -31.5; // Lauf der Treppen
  K.kasten(-X - 1.6, X, B - 0.15, B, z0 - 1, z1 + 0.9, DECKROT); K.kasten(X, X + 1.6, B - 0.15, B, z0 - 1, s1 + 0.02, DECKROT); treppe(K, X + 0.25, X + 1.5, s0, s1, A, B, STAHL, [0, 1]);
  wand(K, 'z', X, z0 + 1, z1, B, C - 0.15, F, [[-38.4, -37.6, 1, 1.8], tuer(-33.5), [-29.4, -28.6, 1, 1.8]]); wand(K, 'z', -X, z0 + 1, z1, B, C - 0.15, F, [[-37.6, -36.8, 1, 1.8], tuer(-34.5), [-29.4, -28.6, 1, 1.8]]); wand(K, 'x', z0 + 1, -X, X, B, C - 0.15, F, [[-2.4, -1.6, 1, 1.8], [1.6, 2.4, 1, 1.8]]); wand(K, 'x', z1, -X, X, B, C - 0.15, F, [[-3.4, -2.6, 1, 1.8], tuer(0), [2.6, 3.4, 1, 1.8]]);
  wand(K, 'x', -33, -X, X, B, C - 0.15, F, [[-3.3, -2.1, 0, 2.15], [2.1, 3.3, 0, 2.15]]); // Trennwand der Kammern
  const BW = X + 1.6; reling(K, [-BW, B, z1 + 0.85], [X, B, z1 + 0.85]); reling(K, [-BW, B, z0 - 0.95], [BW, B, z0 - 0.95]); reling(K, [BW, B, z0 - 0.95], [BW, B, s1]); reling(K, [-BW, B, z0 - 0.95], [-BW, B, z1 + 0.85]); reling(K, [X + 0.02, B, z1 + 0.85], [X + 0.02, B, z1]);
  K.kasten(-X, X + 1.6, C - 0.15, C, z0 + 1, z1 + 0.3, DECKROT); K.kasten(-X - 1.6, -X, C - 0.15, C, z0 + 1, s1 + 0.02, DECKROT); treppe(K, -X - 1.4, -X - 0.15, s0, s1, B, C, STAHL, [1, 0]);
  const cz0 = -36, cz1 = z1; wand(K, 'x', cz1, -X, X, C, C + 2.6, F, [[-4.6, -1.7, 1, 2.05], [-1.5, 1.5, 1, 2.05], [1.7, 4.6, 1, 2.05]]); wand(K, 'x', cz0, -X, X, C, C + 2.6, F, [tuer(0)]); wand(K, 'z', X, cz0, cz1, C, C + 2.6, F, [tuer(-33.4), [-31.8, -26.5, 1, 2.05]]); wand(K, 'z', -X, cz0, cz1, C, C + 2.6, F, [tuer(-33.4), [-31.8, -26.5, 1, 2.05]]);
  K.kasten(-X - 0.3, X + 0.3, C + 2.6, C + 2.75, cz0 - 0.3, cz1 + 0.5, DECKROT);
  reling(K, [BW, C, z0 + 1.05], [BW, C, z1 + 0.25]); reling(K, [-BW, C, z0 + 1.05], [-BW, C, s1]); reling(K, [-BW, C, z0 + 1.05], [BW, C, z0 + 1.05]); reling(K, [X + 0.05, C, z1 + 0.25], [BW, C, z1 + 0.25]);
  // Fahrstand, Kartentisch, Kojen, Tische
  K.kasten(-2.6, 2.6, C, C + 1.02, cz1 - 1.05, cz1 - 0.35, LUKE); K.kasten(-4.6, -2.8, C, C + 0.9, -31, -29.4, PLANKE); K.kasten(-1.1, 1.1, A, A + 0.76, -38.6, -37.4, PLANKE); K.kasten(2.6, 4.7, A, A + 0.92, -40.8, -40.1, LUKE); for (const x of [-4.2, 4.2]) K.kasten(x - 0.6, x + 0.6, B, B + 0.5, -39.8, -37.9, PLANE);
  K.optik(() => {
    if (K.nah) {
      S.setz(PFAHL, new T.TorusGeometry(0.32, 0.03, 8, 22), [0, C + 1.18, cz1 - 1.16], [0.35, 0, 0]); for (let i = 0; i < 4; i++) S.setz(PFAHL, new T.CylinderGeometry(0.015, 0.015, 0.8, 5), [0, C + 1.18, cz1 - 1.16], [0.35, 0, i * Math.PI / 4]); for (const x of [-1.9, -1.2, 1.2, 1.9]) { K.kasten(x - 0.24, x + 0.24, C + 1.02, C + 1.3, cz1 - 0.6, cz1 - 0.5, RAHMEN); K.kasten(x - 0.2, x + 0.2, C + 1.06, C + 1.26, cz1 - 0.61, cz1 - 0.6, GLAS); }
      for (let i = 0; i < 12; i++) K.kasten(-2.4 + i * 0.4, -2.34 + i * 0.4, C + 1.02, C + 1.06, cz1 - 0.95, cz1 - 0.89, i % 3 ? WEISS : RETTUNG);
      for (const [x, z, s] of [[X + 0.1, -36.5, 1], [-X - 0.1, -30.8, -1]]) { S.setz(RETTUNG, new T.TorusGeometry(0.3, 0.075, 8, 22), [x, B + 1.3, z], [0, Math.PI / 2, 0]); }
      for (let i = 0; i < 4; i++) R.fass(-5.6 + (i % 2) * 0.62, 24 + i * 0.4); 
    }
    // Schornstein, Mast mit Radar, Rettungsboote
    S.add(RETTUNG, new T.CylinderGeometry(1.15, 1.35, 4.6, K.fern ? 8 : 20).translate(0, C + 2.3, -38.3)); S.add(RAHMEN, new T.CylinderGeometry(1.18, 1.18, 0.7, K.fern ? 8 : 20).translate(0, C + 4.6, -38.3)); S.add(AUFBAU, new T.CylinderGeometry(1.24, 1.27, 0.7, K.fern ? 8 : 20).translate(0, C + 3, -38.3));
    stange(K, [0, C + 2.7, -31], [0, C + 9, -31], 0.09, AUFBAU, 8); K.kasten(-1.3, 1.3, C + 6, C + 6.1, -31.05, -30.95, AUFBAU); K.kasten(-0.9, 0.9, C + 4.6, C + 4.75, -30.75, -30.6, WEISS); for (const s of [-1, 1]) stange(K, [s * 1.3, C + 6.1, -31], [0, C + 9, -31], 0.012, STAHL, 4);
    if (!K.fern) for (const s of [-1, 1]) S.setz(RETTUNG, new T.CapsuleGeometry(0.75, 3, 6, 12), [s * 6.1, B + 3.4, -39.2], [Math.PI / 2, 0, 0], [0.9, 1, 1]);
    // Ankerklüse, Anker, Winden am Bug
    for (const s of [-1, 1]) { S.setz(STAHL, new T.CylinderGeometry(0.3, 0.3, 0.3, 10), [s * 4.25, 3.9, 40], [0, 0, Math.PI / 2]); if (!K.fern) { K.kasten(s * 4.45 - 0.08, s * 4.45 + 0.08, 2.4, 3.8, 39.85, 40.15, STAHL); K.kasten(s * 4.4 - 0.12, s * 4.4 + 0.12, 2.3, 2.6, 39.3, 40.7, STAHL); } }
  });
  K.nur(() => S.add(RETTUNG, new T.CylinderGeometry(1.35, 1.4, 4.6, 8).translate(0, C + 2.3, -38.3))); K.kasten(-0.9, 0.9, D, D + 0.85, 39.4, 40.4, STAHL);
  // Gangway: schräge Rampe mit Trittleisten auf den Kai
  const gz = 18.8, g0 = 6.7, g1 = 13.6, gl = Math.hypot(g1 - g0, D - KAI_HOCH), gw = Math.atan2(D - KAI_HOCH, g1 - g0); S.setz(STAHL, new T.BoxGeometry(gl, 0.1, 1.5), [(g0 + g1) / 2, (D + KAI_HOCH) / 2 - 0.05, gz], [0, 0, -gw]);
  for (const z of [gz - 0.75, gz + 0.75]) reling(K, [g0 + 0.3, D, z], [g1 - 0.2, KAI_HOCH, z], 1); K.optik(() => { if (K.nah) for (let i = 1; i < 18; i++) { const t = i / 18; S.setz(PFAHL, new T.BoxGeometry(0.05, 0.03, 1.4), [g0 + (g1 - g0) * t, D + (KAI_HOCH - D) * t + 0.01, gz], [0, 0, -gw]); } });
  if (!K.fern) { for (const s of [-1, 1]) K.bild(aufschrift(ctx, 'MARLENE', 6, 1.1, [s * 7.03, 3.7, 12], { ry: s * Math.PI / 2 })); K.bild(aufschrift(ctx, 'EISENHAFEN', 4.4, 0.7, [0, 3.6, -45.14], { ry: Math.PI })); }
  // Wege der Bots
  const p0 = kn(g1 + 1, KAI_HOCH, gz), p1 = kn(g1, KAI_HOCH, gz), p2 = kn(g0 - 0.4, D, gz), p3 = kn(5.7, D, 13.2), p4 = kn(3.7, D, 13.2), p5 = kn(3.7, D, 12.7), p6 = kn(3.7, L0, 5.2), p7 = kn(0.6, L0, 4.4), p8 = kn(0.6, L0, 10), p9 = kn(-0.4, L0, -0.4); weg(p0, p1, p2, p3, p4, p5, p6, p7, p8); weg(p7, p9); N.aussen(p0);
  const q1 = kn(5.7, D, -8), q2 = kn(5.7, D, -23.8), q3 = kn(0, D, -23.8), q4 = kn(-5.7, D, -23.8), q5 = kn(-5.7, D, -8), q6 = kn(-5.7, D, 16), q7 = kn(0, D, 16.4), q8 = kn(5.4, D, 16.4), q9 = kn(-5.4, D, 23), qa = kn(-5, D, 33), qb = kn(0, D, 36.6); weg(p3, q1, q2, q3, q4, q5, q6, q7, q8, p2); weg(q6, q9, qa, qb);
  const a1 = kn(0, A, z1), a2 = kn(0, A, -29.5), a3 = kn(3, A, -32.5), a4 = kn(X, A, -32.5), a5 = kn(5.7, A, -32.5), a6 = kn(-3, A, -36), a7 = kn(5.78, A, -26.4); weg(q3, a1, a2, a3, a4, a5); weg(a2, a6); weg(q2, a7);
  const b1 = kn(5.78, B, -31.9), b2 = kn(5.78, B, -33.5), b3 = kn(X, B, -33.5), b4 = kn(2.7, B, -34.6), b5 = kn(2.7, B, -31), b6 = kn(-2.7, B, -31), b7 = kn(-2.7, B, -34.5), b8 = kn(-X, B, -34.5), b9 = kn(-5.7, B, -34.5); weg(a7, b1, b2, b3, b4, b5, b6, b7, b8, b9); weg(b4, b7); const c1 = kn(-5.7, C, -31.9), c2 = kn(-5.7, C, -33.4), c3 = kn(-X, C, -33.4), c4 = kn(0, C, -33.4), c5 = kn(X, C, -33.4), c6 = kn(5.7, C, -33.4), c7 = kn(0, C, -28.2); const o = kn(-X - 0.75, B, -26.4), u = kn(-X - 0.75, B, -25.62), v = kn(0, B, -25.62); weg(kn(0, B, -30.6), kn(0, B, z1), v, u, o, c1, c2, c3, c4, c5, c6); weg(c4, c7); weg(b5, N.navi.p.length - 2, b6); 
  for (const [k, b] of [[c7, 0], [q7, -Math.PI / 2], [b6, 0]]) N.navi.fenster.push([k, b]);
  beute.push({ x: -0.6, y: L0, z: 13, rot: Math.PI }, { x: 3.4, y: L0, z: -1.4, rot: -Math.PI / 2 }, { x: -3.9, y: A, z: -27.4, rot: Math.PI / 2 }, { x: 3.8, y: B, z: -27.2, rot: -Math.PI / 2 }, { x: -3.8, y: C, z: -35, rot: 0 }, { x: 0, y: D, z: 38, rot: Math.PI }, { x: -5.6, y: D, z: 2, rot: Math.PI / 2 });
  return K.fertig('Frachtschiff', 47, { hoehe: 20, navi: N.navi, beute, tueren: [] });
}

// ---------- Boote ----------
/** Fischkutter, 13 m: Arbeitsdeck auf 1,1 m, offenes Steuerhaus. */
const kutter = (nr, name) => (ctx) => {
  const K = mitBild(ctx), { T, S } = K, F = KUTTER[nr], D = 1.1, st = [[-6.2, 1, 1.6, 1.75], [-4.5, 1.3, 2, 2.1], [0, 1.4, 2.1, 2.2], [3, 1, 1.75, 2.1], [5, 0.4, 0.9, 1.5], [6.6, 0.03, 0.1, 0.25]];
  S.add(UNTERWASSER, seiten(T, st.map(([z, a, b]) => [z, a, b]), [-1.1, 0.25])); S.add(F, seiten(T, st.map(([z, , b, c]) => [z, b, c]), [0.25, D])); const um = st.map(([z, , , c]) => [z, c]); S.add(PLANKE, deck(T, um, D, 0.1));
  for (const s of [-1, 1]) for (let i = 0; i < um.length - 1; i++) { const [a, v] = um[i], [b, w] = um[i + 1], l = Math.hypot(b - a, w - v), ry = Math.atan2(s * (w - v), b - a), h = i > 2 ? 0.85 : 0.5; S.setz(F, new T.BoxGeometry(0.09, h, l + 0.06), [s * ((v + w) / 2 - 0.05), D + h / 2, (a + b) / 2], [0, ry, 0]); K.optik(() => S.setz(PFAHL, new T.BoxGeometry(0.18, 0.06, l + 0.08), [s * ((v + w) / 2 - 0.05), D + h + 0.02, (a + b) / 2], [0, ry, 0])); }
  const W = AUFBAU, y1 = D + 2.3; wand(K, 'x', 2.6, -1.15, 1.15, D, y1, W, [[-0.95, 0.95, 1.15, 1.95]], 0.08); for (const s of [-1, 1]) wand(K, 'z', s * 1.15, 0.6, 2.6, D, y1, W, [[0.8, 2.4, 1.15, 1.95]], 0.08); K.kasten(-1.35, 1.35, y1, y1 + 0.1, 0.3, 2.95, F); K.kasten(-0.8, 0.8, D, D + 0.95, 2.05, 2.5, PLANKE);
  K.optik(() => {
    stange(K, [0, D, -0.6], [0, D + 6, -0.8], 0.07, PFAHL, 8); if (K.fern) return; stange(K, [0, D + 1.6, -0.8], [0, D + 4, -5.4], 0.05, PFAHL, 6); stange(K, [0, D + 6, -0.8], [0, D + 0.9, 6.4], 0.012, RAHMEN, 4); stange(K, [0, D + 6, -0.8], [0, D + 4, -5.4], 0.012, RAHMEN, 4);
    S.setz(NETZ, new T.SphereGeometry(0.75, 12, 8), [0.6, D + 0.25, -4.6], [0, 0.4, 0], [1.2, 0.55, 1.1]); S.setz(NETZ, new T.CylinderGeometry(0.08, 0.5, 2.2, 10), [0, D + 2.7, -4.8]);
    if (K.nah) { for (let i = 0; i < 5; i++) K.kasten(-1.7 + (i % 2) * 0.02, -1.15, D + 0.02 + (i % 3) * 0.24, D + 0.23 + (i % 3) * 0.24, -3.6 + Math.floor(i / 3) * 0.62, -3.05 + Math.floor(i / 3) * 0.62, [RETTUNG, KUTTER[0], WEISS][i % 3]); for (const s of [-1, 1]) for (const z of [-3, 0.4, 2.6]) S.setz(RETTUNG, new T.SphereGeometry(0.2, 12, 8), [s * 2.32, 0.75, z], [0, 0, 0], [1, 1.35, 1]); S.setz(PFAHL, new T.TorusGeometry(0.22, 0.02, 6, 18), [0, D + 1.1, 1.98]); K.kasten(-0.2, 0.2, y1 + 0.1, y1 + 0.28, 1, 1.3, WEISS); }
  });
  if (!K.fern) for (const s of [-1, 1]) K.bild(aufschrift(ctx, name, 1.7, 0.32, [s * 2.07, 0.78, 3.1], { ry: s * (Math.PI / 2 + 0.14) }));
  return K.fertig('Fischkutter', 6.6);
};
export function buildRuderboot(ctx) {
  const K = start(ctx), { T, S } = K, st = [[-1.9, 0.35, 0.62], [-1, 0.5, 0.76], [0.4, 0.5, 0.78], [1.4, 0.25, 0.5], [2, 0.02, 0.06]];
  S.add(KUTTER[2], seiten(T, st, [-0.25, 0.42])); S.add(PLANKE, deck(T, st.map(([z, a, b]) => [z, (a + b) / 2]), 0.08, 0.05)); for (const z of [-1.2, 0, 1]) K.kasten(-0.62, 0.62, 0.28, 0.32, z - 0.13, z + 0.13, PLANKE);
  K.optik(() => { if (!K.fern) for (const s of [-1, 1]) stange(K, [s * 0.35, 0.36, -1.3], [s * 0.5, 0.38, 1.2], 0.025, PLANKE); }); return K.fertig('Ruderboot', 2);
}

// ---------- Steg ----------
/** Holzsteg, 26 m nach +z aufs Wasser hinaus; Treppe vom Kai (y = 3), Rampe ins Wasser zum Herausklettern. */
export function buildSteg(ctx) {
  const K = start(ctx), { T, S } = K, Y = 1.05, B = 1.5, L = 26, N = netz();
  K.kasten(-B, B, KAI_HOCH - 0.2, KAI_HOCH, -0.2, 0.9, PLANKE); treppe(K, -B, B, 0.9, 4, KAI_HOCH, Y, PLANKE, [1, 1]); K.nur(() => K.kasten(-B, B, Y - 0.16, Y, 3.6, L, PLANKE));
  K.optik(() => { if (K.nah) for (let i = 0, z = 3.7; z < L; z += 0.24, i++) K.kasten(-B - ((i * 7) % 5) * 0.012, B + ((i * 11) % 5) * 0.012, Y - 0.05, Y - ((i * 5) % 3) * 0.004, z, z + 0.215, PLANKE); else K.kasten(-B, B, Y - 0.05, Y, 3.7, L, PLANKE); for (const x of [-1.2, 1.2]) K.kasten(x - 0.09, x + 0.09, Y - 0.24, Y - 0.05, 3.7, L, PFAHL); });
  for (let z = 5; z <= L; z += 5.2) for (const x of [-B - 0.12, B + 0.12]) { const o = z > 9.8 && z < 16 && x > 0 ? 0 : 0.85; S.add(PFAHL, new T.CylinderGeometry(0.14, 0.17, 10 + o, K.nah ? 9 : 5).translate(x, Y + o - (10 + o) / 2, z)); K.optik(() => { if (K.nah && o) S.setz(SACK, new T.TorusGeometry(0.17, 0.03, 6, 14), [x, Y + 0.45, z], [Math.PI / 2, 0, 0]); }); }
  // Rampe an der Seite: flach genug, um aus dem Wasser herauszulaufen
  { const a = 10.6, b = 17.6, l = Math.hypot(b - a, Y + 2.2), w = Math.atan2(Y + 2.2, b - a); S.setz(PLANKE, new T.BoxGeometry(1.7, 0.1, l), [B + 0.86, (Y - 2.2) / 2 - 0.05, (a + b) / 2], [w, 0, 0]); K.kasten(B - 0.05, B + 1.7, Y - 0.12, Y, a - 1.6, a + 0.02, PLANKE); K.optik(() => { if (K.nah) for (let i = 1; i < 16; i++) { const t = i / 16; S.setz(PFAHL, new T.BoxGeometry(1.6, 0.035, 0.06), [B + 0.86, Y + (-2.2 - Y) * t + 0.01, a + (b - a) * t], [w, 0, 0]); } }); }
  K.optik(() => { if (!K.nah) return; const R = requisiten(ctx, S); S.setz(NETZ, new T.SphereGeometry(0.6, 12, 8), [-0.8, Y + 0.15, 22.6], [0, 0.6, 0], [1, 0.45, 1.2]); for (let i = 0; i < 3; i++) S.setz(SACK, new T.TorusGeometry(0.3 - i * 0.03, 0.035, 6, 18), [0.8, Y + 0.05 + i * 0.05, 7.4], [Math.PI / 2, 0, 0]); K.kasten(-1.35, -0.75, Y, Y + 0.3, 8, 8.9, RETTUNG); });
  const a = N.kn(0, KAI_HOCH, -0.9), b = N.kn(0, KAI_HOCH, 0.5), c = N.kn(0, Y, 4.4), d = N.kn(0, Y, 14), e = N.kn(0, Y, L - 1.2); N.weg(a, b, c, d, e); N.aussen(a);
  return K.fertig('Steg', 26, { hoehe: 3, navi: N.navi, beute: [{ x: 0.9, y: Y, z: L - 1.2, rot: -Math.PI / 2 }], tueren: [] });
}
/** Mole aus Wasserbausteinen vor einer Kaifläche: 10 m Böschung entlang z, Wasser bei −x. */
export function buildSteinwurf(ctx) {
  const K = start(ctx), { T, S } = K; K.optik(() => { const n = K.fern ? 10 : K.nah ? 46 : 26; for (let i = 0; i < n; i++) { const u = K.z(), r = (0.55 + K.z() * 0.6) * (K.fern ? 1.7 : 1); S.setz(GRANIT, new T.DodecahedronGeometry(r, 0), [-0.3 - u * 4, KAI_HOCH - 0.7 - u * 3.6, (K.z() - 0.5) * 10.4], [K.z() * 6, K.z() * 6, 0], [1.2, 0.8, 1]); } }); return K.fertig('Steinwurf', 5.5);
}

// ---------- Ladung und Gerät ----------
const palette = (K, x, z, h, f, dreh = 0) => { const { S, T } = K; K.nur(() => S.setz(PLANKE, new T.BoxGeometry(1.2, h + 0.15, 1), [x, (h + 0.15) / 2, z], [0, dreh, 0])); K.optik(() => { const t = (g, y, dx = 0, dz = 0, c = PLANKE) => S.setz(c, g, [x + dx * Math.cos(dreh) + dz * Math.sin(dreh), y, z - dx * Math.sin(dreh) + dz * Math.cos(dreh)], [0, dreh, 0]); if (K.nah) { for (const d of [-0.42, 0, 0.42]) { t(new T.BoxGeometry(1.2, 0.09, 0.1), 0.05, 0, d); t(new T.BoxGeometry(1.2, 0.022, 0.17), 0.12, 0, d); } } t(new T.BoxGeometry(1.12, h, 0.94), 0.14 + h / 2, 0, 0, f); if (K.nah) for (const d of [-0.3, 0.3]) t(new T.BoxGeometry(1.135, h + 0.01, 0.03), 0.14 + h / 2, 0, d, RAHMEN); }); };
export function buildLadung(ctx) { const K = start(ctx), R = requisiten(ctx, K.S); palette(K, -0.9, -0.7, 1.05, SACK, 0.1); palette(K, 0.8, -0.8, 0.7, PLANE, -0.08); palette(K, -0.1, 0.75, 1.25, PLANKE, 0.05); K.optik(() => { if (K.nah) for (let i = 0; i < 3; i++) R.fass(1.45, 0.4 + i * 0.62); }); return K.fertig('Stückgut', 2); }
export function buildTrommeln(ctx) {
  const K = start(ctx), { T, S } = K, tr = (x, z, r) => { S.add(PLANKE, new T.CylinderGeometry(r * 0.62, r * 0.62, 0.9, 16).rotateZ(Math.PI / 2).translate(x, r, z), 'nur'); for (const s of [-1, 1]) S.add(PLANKE, new T.CylinderGeometry(r, r, 0.09, K.nah ? 24 : 10).rotateZ(Math.PI / 2).translate(x + s * 0.48, r, z)); K.optik(() => { S.add(RAHMEN, new T.CylinderGeometry(r * 0.78, r * 0.78, 0.86, K.nah ? 20 : 10).rotateZ(Math.PI / 2).translate(x, r, z)); if (K.nah) for (let i = 0; i < 10; i++) S.setz(GUMMI, new T.TorusGeometry(r * 0.785, 0.03, 5, 22), [x - 0.38 + i * 0.085, r, z], [0, Math.PI / 2, 0]); }); };
  tr(0, -0.95, 0.9); tr(0.1, 1, 1.05); return K.fertig('Kabeltrommeln', 2);
}
/** Hummerkörbe, Netze und Bojen. */
export function buildNetze(ctx) {
  const K = start(ctx), { T, S } = K; K.nur(() => { K.kasten(-1.2, 0.5, 0, 1.1, -0.9, 0.9, PLANKE); });
  for (let i = 0; i < 7; i++) { const x = -0.8 + (i % 2) * 0.86, y = Math.floor(i / 4) * 0.5, z = -0.5 + (Math.floor(i / 2) % 2) * 1; K.optik(() => { if (K.fern) { K.kasten(x - 0.4, x + 0.4, y, y + 0.48, z - 0.45, z + 0.45, PLANKE); return; } K.kasten(x - 0.4, x + 0.4, y, y + 0.04, z - 0.45, z + 0.45, PLANKE); for (const q of [-0.42, -0.14, 0.14, 0.42]) S.setz(PFAHL, new T.TorusGeometry(0.38, 0.02, 5, 10, Math.PI), [x, y + 0.04, z + q]); if (K.nah) for (let j = 1; j < 8; j++) { const w = j / 8 * Math.PI; K.kasten(x + Math.cos(w) * 0.38 - 0.012, x + Math.cos(w) * 0.38 + 0.012, y + 0.03 + Math.sin(w) * 0.38, y + 0.055 + Math.sin(w) * 0.38, z - 0.44, z + 0.44, PLANKE); } }); }
  K.optik(() => { S.setz(NETZ, new T.SphereGeometry(0.8, 14, 9), [1.2, 0.2, 0.1], [0, 0.4, 0], [1, 0.5, 1.2]); if (K.nah) for (let i = 0; i < 5; i++) S.setz(RETTUNG, new T.SphereGeometry(0.14, 12, 8), [1 + Math.cos(i * 2.1) * 0.6, 0.5 - (i % 2) * 0.15, Math.sin(i * 2.1) * 0.6]); }); return K.fertig('Fanggeschirr', 1.8);
}
export function buildStapler(ctx) {
  const K = start(ctx), { T, S } = K, F = WARNGELB; K.nur(() => { K.kasten(-0.6, 0.6, 0.1, 1.2, -1.3, 0.8, F); K.kasten(-0.6, 0.6, 1.2, 2.2, -0.8, 0.5, F); });
  K.optik(() => {
    K.kasten(-0.58, 0.58, 0.32, 0.72, -1.2, 0.7, F); K.kasten(-0.58, 0.58, 0.72, 1.12, -1.35, -0.35, F); K.kasten(-0.6, 0.6, 0.3, 0.95, -1.5, -1.3, RAHMEN); for (const s of [-1, 1]) for (const [z, r] of [[0.55, 0.33], [-0.95, 0.27]]) S.add(GUMMI, new T.CylinderGeometry(r, r, 0.24, K.nah ? 18 : 8).rotateZ(Math.PI / 2).translate(s * 0.52, r, z));
    for (const s of [-1, 1]) { stange(K, [s * 0.52, 0.7, 0.45], [s * 0.48, 2.15, 0.2], 0.03, RAHMEN); stange(K, [s * 0.52, 1.1, -0.8], [s * 0.48, 2.15, -0.7], 0.03, RAHMEN); K.kasten(s * 0.32 - 0.05, s * 0.32 + 0.05, 0.1, 2.5, 0.82, 0.94, STAHL); K.kasten(s * 0.3 - 0.07, s * 0.3 + 0.07, 0.12, 0.17, 0.95, 2.1, STAHL); } K.kasten(-0.52, 0.52, 2.13, 2.2, -0.75, 0.25, RAHMEN); K.kasten(-0.45, 0.45, 0.2, 0.75, 0.94, 0.99, STAHL);
    if (K.nah) { K.kasten(-0.26, 0.26, 0.95, 1.08, -0.5, -0.02, RAHMEN); K.kasten(-0.26, 0.26, 1.08, 1.6, -0.52, -0.42, RAHMEN); S.setz(RAHMEN, new T.TorusGeometry(0.17, 0.02, 6, 18), [0, 1.25, 0.32], [1.1, 0, 0]); for (let i = 0; i < 6; i++) K.kasten(-0.45 + i * 0.16, -0.43 + i * 0.16, 2.21, 2.23, -0.75, 0.25, RAHMEN); }
  }); return K.fertig('Gabelstapler', 1.8);
}
export function buildHafenschild(ctx) { const K = mitBild(ctx); for (const x of [-3.4, 3.4]) K.kasten(x - 0.12, x + 0.12, 0, 5.4, -0.12, 0.12, STAHL); K.kasten(-3.8, 3.8, 4, 5.3, -0.08, 0.08, CONTAINER[1]); if (!K.fern) for (const s of [-1, 1]) K.bild(aufschrift(ctx, 'WESTKAI', 6, 1, [0, 4.65, s * 0.09], { ry: s > 0 ? 0 : Math.PI })); return K.fertig('Hafentor', 3.8); }

/** Kürzel → Baufunktion. */
export const HAFEN = {
  kaikante: buildKaikante, portalkran: buildPortalkran, frachter: buildFrachter, kutter1: kutter(0, 'MÖWE'), kutter2: kutter(1, 'ANTJE'), kutter3: kutter(2, 'HELGE'), ruderboot: buildRuderboot, steg: buildSteg, steinwurf: buildSteinwurf,
  cont1: stapel('Container', [[0, 0, 0, 0]], 6.2), cont2: stapel('Container', [[0, 0, 0, 1]], 6.2), cont3: stapel('Container', [[0, 0, 0, 3, S20]], 3.3), contoffen: stapel('Offener Container', [[0, 0, 0, 2, { offen: true }]], 6.2),
  stapel1: stapel('Containerstapel', [[-1.25, 0, 0, 1], [1.25, 0, 0, 0], [-1.25, 1, 0, 4], [1.25, 1, -3.05, 3, S20]], 6.6), stapel2: stapel('Containerstapel', [[-1.25, 0, 0, 2], [1.25, 0, 0, 5], [-1.25, 1, 0, 0], [1.25, 1, 0, 1], [0, 2, 0, 3]], 6.6), stapel3: stapel('Containerstapel', [[0, 0, 0, 4], [0, 1, 0, 2], [0, 2, 3.05, 5, S20]], 6.4),
  ladung: buildLadung, trommeln: buildTrommeln, netze: buildNetze, stapler: buildStapler, hafentor: buildHafenschild,
};
