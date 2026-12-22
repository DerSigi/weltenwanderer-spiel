// Straßenmöbel der Stadtkarten: Autos, Wracks, Barrikaden, Laternen, Container, Hochbahn … (eigenes Design, keine Marken).
// Aufbau wie src/buildings/stadt.js: fn(ctx) → Group, ctx.stufe 0 nah, 1 mittel, 2 fern. Lange Seite entlang +Z.
import { sammler, requisiten, alsStoff, GLAS, BETON, ROST, SACK, BLECH, GUMMI, TARN } from './baukasten.js';
import { reklame } from './schilder.js';
import { STAHL, RAHMEN, WEISS, KLINKER, DACHPAPPE, KALK } from './stadt.js';

const lack = (c) => alsStoff(c, 'lack');
const GELB = lack(0xc99a1e), SCHWARZ = lack(0x1c1d20), SILBER = lack(0x8b8f92), ROT = lack(0x6e1f1c), BLAU = lack(0x27405c), CREME = lack(0xa39c88), GRUEN = lack(0x33483a), HYDRANT = lack(0x7c2a1e);
const BRAND = alsStoff(0x33271f, 'stahl'), BIRNE = 0xffe2ae;

function start(ctx) {
  const { THREE: T } = ctx, g = new T.Group(), S = sammler(ctx), nah = !ctx.stufe, fern = ctx.stufe === 2 && !ctx.nurKollision; S.mauer = false;
  const K = { T, g, S, nah, fern, P: ctx.palette, z: S.z,
    kasten(x0, x1, y0, y1, z0, z1, f, mod = S.modus) { S.add(f, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mod); },
    optik: (fn) => S.als('optik', fn), nur: (fn) => S.als('nur', fn),
    fertig(name, footprint, extra = {}) { S.fertig(g); g.userData = { name, footprint, ...extra }; return g; } };
  return K;
}

// ---------- Fahrzeuge ----------
/** Karosserie: Seitenprofile (z, y) quer über die Breite gezogen, Kanten gefast, Scheiben eingesetzt. */
function auto(ctx, { farbe, L = 4.8, B = 1.86, H = 1.45, form = 'limo', taxi = false, wrack = false }) {
  const K = start(ctx), { T, S } = K, F = wrack ? BRAND : farbe, h = L / 2, rh = 0.34, rad = form === 'transporter' ? 0.38 : 0.34;
  const haube = form === 'transporter' ? 1.15 : form === 'suv' ? 1.02 : 0.88, [d0, d1, d2, d3] = form === 'transporter' ? [-h + 0.1, -h + 0.2, h - 1.9, h - 1.15] : form === 'suv' ? [-h + 0.12, -h + 0.45, h - 2.45, h - 1.5] : [-h + 0.75, -h + 1.35, h - 2.35, h - 1.45];
  K.nur(() => { K.kasten(-B / 2, B / 2, 0.15, haube, -h, h, F, 'nur'); K.kasten(-B / 2 + 0.12, B / 2 - 0.12, haube, H, (d0 + d1) / 2, (d2 + d3) / 2, F, 'nur'); });
  K.optik(() => {
    if (K.fern) { K.kasten(-B / 2, B / 2, 0.25, haube, -h, h, F); K.kasten(-B / 2 + 0.1, B / 2 - 0.1, haube, H, d1, d2, GLAS); return; }
    const form2 = (pts, breite, f, fase = 0.05) => { const s = new T.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const e = new T.ExtrudeGeometry(s, { depth: breite - fase * 2, bevelEnabled: true, bevelSize: fase * 0.6, bevelThickness: fase, bevelSegments: K.nah ? 2 : 1, steps: 1 }).translate(0, 0, -(breite - fase * 2) / 2).rotateY(-Math.PI / 2); S.add(f, e); };
    // Unterteil mit Radausschnitten; Form-x = Länge (+ = vorn)
    const bogen = (m) => Array.from({ length: K.nah ? 9 : 5 }, (_, i, a) => { const w = i / 8 * (K.nah ? 1 : 2) * Math.PI; return [m - Math.cos(w) * (rad + 0.07), 0.3 + Math.sin(w) * (rad + 0.07)]; });
    const vr = h - 0.92, hr = -h + 0.95;
    form2([[-h, 0.34], ...bogen(hr).map(([a, b]) => [a, Math.max(b, 0.3)]), ...bogen(vr).map(([a, b]) => [a, Math.max(b, 0.3)]), [h - 0.02, 0.32], [h, 0.62], [h - 0.12, haube - 0.14], [d3 + 0.1, haube], [d0, haube], [-h + 0.06, haube - 0.06], [-h, 0.7]], B, F, 0.07);
    form2([[d0 + 0.04, haube - 0.02], [d3 - 0.02, haube - 0.02], [d2 + 0.03, H - 0.07], [d1 - 0.02, H - 0.07]], B - 0.24, wrack ? BRAND : GLAS, 0.05); // Scheiben rundum
    form2([[d1 - 0.05, H - 0.08], [d2 + 0.07, H - 0.08], [d2 - 0.12, H], [d1 + 0.12, H]], B - 0.26, F, 0.05); // Dach
    for (const s of [-1, 1]) for (const [zz, l] of form === 'transporter' ? [[d2 - 0.1, 0.12]] : [[(d1 + d2) / 2 - 0.05, 0.09]]) K.kasten(s * (B / 2 - 0.13) - 0.03, s * (B / 2 - 0.13) + 0.03, haube, H - 0.05, zz - l / 2, zz + l / 2, F);
    if (form === 'transporter') K.kasten(-B / 2 + 0.05, B / 2 - 0.05, haube, H, -h + 0.1, d2 - 0.4, F);
    for (const s of [-1, 1]) for (const q of [vr, hr]) { const r = wrack ? rad * 0.72 : rad; S.add(wrack ? ROST : GUMMI, new T.CylinderGeometry(r, r, 0.22, K.nah ? 20 : 10).rotateZ(Math.PI / 2).translate(s * (B / 2 - 0.13), r, q)); if (K.nah && !wrack) S.add(SILBER, new T.CylinderGeometry(rad * 0.62, rad * 0.55, 0.03, 12).rotateZ(s * -Math.PI / 2).translate(s * (B / 2 - 0.01), rad, q)); }
    if (K.nah) {
      K.kasten(-B / 2 + 0.1, B / 2 - 0.1, 0.3, 0.5, h - 0.03, h + 0.06, wrack ? BRAND : RAHMEN); K.kasten(-B / 2 + 0.1, B / 2 - 0.1, 0.32, 0.52, -h - 0.06, -h + 0.03, wrack ? BRAND : RAHMEN);
      for (const s of [-1, 1]) { K.kasten(s * 0.68 - 0.17, s * 0.68 + 0.17, 0.6, 0.73, h - 0.06, h + 0.02, wrack ? BRAND : WEISS); K.kasten(s * 0.72 - 0.14, s * 0.72 + 0.14, 0.64, 0.78, -h - 0.02, -h + 0.05, wrack ? BRAND : ROT); K.kasten(s * (B / 2 + 0.08) - 0.09, s * (B / 2 + 0.08) + 0.09, haube + 0.02, haube + 0.15, d3 - 0.45, d3 - 0.36, wrack ? BRAND : F); for (const zz of [0.02, 0.98]) K.kasten(s * (B / 2 + 0.002) - 0.006, s * (B / 2 + 0.002) + 0.006, 0.36, haube - 0.08, d1 + (d3 - d1) * zz - 0.006, d1 + (d3 - d1) * zz + 0.006, RAHMEN); K.kasten(s * (B / 2 + 0.01) - 0.012, s * (B / 2 + 0.01) + 0.012, haube - 0.16, haube - 0.12, -0.25, -0.08, RAHMEN); }
      K.kasten(-0.5, 0.5, 0.52, 0.62, h - 0.05, h + 0.012, RAHMEN); K.kasten(-0.26, 0.26, 0.4, 0.51, h + 0.05, h + 0.065, WEISS); K.kasten(-0.26, 0.26, 0.4, 0.51, -h - 0.065, -h - 0.05, WEISS);
      if (taxi) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) K.kasten(s * (B / 2 + 0.004) - 0.005, s * (B / 2 + 0.004) + 0.005, 0.66 + (i % 2) * 0.05, 0.71 + (i % 2) * 0.05, -0.9 + i * 0.12, -0.78 + i * 0.12, RAHMEN);
    }
    if (taxi) { K.kasten(-0.32, 0.32, H, H + 0.17, -0.3, -0.12, WEISS); K.kasten(-0.34, 0.34, H, H + 0.03, -0.32, -0.1, RAHMEN); }
  });
  return K.fertig(wrack ? 'Autowrack' : taxi ? 'Taxi' : 'Auto', L / 2);
}
export const buildLimousine = (c) => auto(c, { farbe: SCHWARZ }), buildLimousineSilber = (c) => auto(c, { farbe: SILBER, L: 4.6 }), buildKombi = (c) => auto(c, { farbe: BLAU, form: 'suv', H: 1.72, B: 1.94 }), buildKombiRot = (c) => auto(c, { farbe: ROT, form: 'suv', H: 1.62, L: 4.4 });
export const buildTaxi = (c) => auto(c, { farbe: GELB, taxi: true, L: 5.1, B: 1.92, H: 1.5 }), buildTransporter = (c) => auto(c, { farbe: CREME, form: 'transporter', L: 5.6, B: 2.05, H: 2.35 }), buildWrack = (c) => auto(c, { farbe: BRAND, wrack: true, H: 1.38 });

/** Ausgebrannter Linienbus als Barrikade: begehbar, Fenster offen. */
export function buildBus(ctx) {
  const K = start(ctx), F = BLAU, L = 11, B = 2.55, y0 = 0.45, H = 3.0, h = L / 2, w = B / 2; K.S.innen = [w - 0.1, h - 0.1, y0, H];
  K.kasten(-w, w, 0.25, y0, -h, h, RAHMEN); K.kasten(-w, w, H - 0.1, H, -h, h, F);
  for (const s of [-1, 1]) { const t = [[-h, h - 3.2], [h - 2.0, h]], x0 = Math.min(s * w, s * (w - 0.07)), x1 = x0 + 0.07; for (const [a, b] of s > 0 ? t : [[-h, h]]) { K.kasten(x0, x1, y0, 1.35, a, b, F); K.kasten(x0, x1, 2.4, H - 0.1, a, b, F); } for (let q = -h; q <= h; q += 1.57) if (!(s > 0 && q > h - 3.1 && q < h - 2.05)) K.kasten(x0, x1, 1.35, 2.4, q - 0.05, q + 0.05, RAHMEN); }
  for (const s of [-1, 1]) { const z0 = s > 0 ? h - 0.08 : -h; K.kasten(-w, w, y0, 1.2, z0, z0 + 0.08, F); K.kasten(-w, w, 2.5, H, z0, z0 + 0.08, F); for (const x of [-w, w - 0.1]) K.kasten(x, x + 0.1, 1.2, 2.5, z0, z0 + 0.08, RAHMEN); }
  K.optik(() => { if (K.fern) return; for (const s of [-1, 1]) for (const q of [h - 2.6 - 1, -h + 2.4]) K.S.add(GUMMI, new K.T.CylinderGeometry(0.46, 0.46, 0.28, 16).rotateZ(Math.PI / 2).translate(s * (w - 0.1), 0.46, q)); });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (!(s > 0 && i > 3)) { const q = -h + 1.2 + i * 1.5; K.kasten(s * 0.72 - 0.42, s * 0.72 + 0.42, y0, y0 + 0.45, q, q + 0.45, BRAND); K.kasten(s * 0.72 - 0.42, s * 0.72 + 0.42, y0 + 0.45, y0 + 1.05, q - 0.06, q + 0.04, BRAND); }
  return K.fertig('Linienbus', h);
}
/** Müll-/Seecontainer als harte Deckung. */
export function buildSeecontainer(ctx) {
  const K = start(ctx), { T, S } = K, L = 6.06, B = 2.44, H = 2.6, F = ROST; K.S.innen = [B / 2 - 0.05, L / 2 - 0.05, 0, H];
  for (const s of [-1, 1]) K.kasten(Math.min(s * B / 2, s * (B / 2 - 0.06)), Math.max(s * B / 2, s * (B / 2 - 0.06)), 0, H, -L / 2, L / 2, F); K.kasten(-B / 2, B / 2, 0, 0.14, -L / 2, L / 2, F); K.kasten(-B / 2, B / 2, H - 0.06, H, -L / 2, L / 2, F); K.kasten(-B / 2, B / 2, 0, H, -L / 2, -L / 2 + 0.06, F);
  K.optik(() => { if (K.fern) return; for (const s of [-1, 1]) { for (let i = 0; i < 20; i++) K.kasten(s * B / 2 - 0.02, s * B / 2 + 0.02, 0.15, H - 0.15, -L / 2 + 0.2 + i * 0.29, -L / 2 + 0.34 + i * 0.29, F); for (const q of [-L / 2, L / 2]) K.kasten(s * B / 2 - 0.06, s * B / 2 + 0.06, 0, H, q - 0.06, q + 0.06, F); } S.setz(F, new T.BoxGeometry(0.05, H - 0.2, 1.15), [B / 2 + 0.45, H / 2, L / 2 + 0.42], [0, 0.8, 0]); });
  return K.fertig('Frachtcontainer', 3);
}
export function buildMuellcontainer(ctx) {
  const K = start(ctx); K.nur(() => K.kasten(-0.75, 0.75, 0, 1.3, -1, 1, GRUEN, 'nur'));
  K.optik(() => { K.kasten(-0.7, 0.7, 0.14, 1.12, -0.98, 0.98, GRUEN); K.S.setz(RAHMEN, new K.T.BoxGeometry(1.5, 0.05, 1.98), [0, 1.2, 0], [0, 0, 0.12]); if (!K.nah) return; for (const q of [-0.6, 0, 0.6]) for (const s of [-1, 1]) K.kasten(s * 0.72 - 0.03, s * 0.72 + 0.03, 0.14, 1.1, q - 0.04, q + 0.04, GRUEN); for (const x of [-0.55, 0.55]) for (const q of [-0.8, 0.8]) K.S.add(GUMMI, new K.T.CylinderGeometry(0.08, 0.08, 0.05, 10).rotateZ(Math.PI / 2).translate(x, 0.08, q)); 
    for (let i = 0; i < 5; i++) { // Müllsäcke: beulig, oben zugebunden, unregelmäßig hingeworfen
      const r = 0.24 + K.z() * 0.12, o = i * 2.1, S = new K.T.SphereGeometry(1, 10, 8), P = S.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j), y = P.getY(j), q = P.getZ(j), f = 1 + 0.13 * Math.sin(x * 5 + o) * Math.cos(q * 4 - o) + 0.07 * Math.sin(y * 9 + x * 6 + o); P.setXYZ(j, x * f, Math.max(-0.62, y * f), q * f); }
      const x = -1.02 - K.z() * 0.22, q = -0.95 + i * 0.47 + (K.z() - 0.5) * 0.16; K.S.setz(SCHWARZ, S, [x, r * 0.6, q], [0, o, (K.z() - 0.5) * 0.4], [r * 1.15, r * 0.98, r]); K.S.setz(SCHWARZ, new K.T.ConeGeometry(0.05, 0.13, 6), [x, r * 1.6, q], [Math.PI, o, 0.2]);
    } });
  return K.fertig('Müllcontainer', 1.2);
}

// ---------- Barrikaden ----------
/** Straßensperre quer (entlang x): Betonsperren, Sandsäcke, Lücke zum Durchlaufen. */
export function buildSperre(ctx) {
  const K = start(ctx), R = requisiten(ctx, K.S);
  K.nur(() => { for (const x of [-3.3, -1.1, 3.1]) K.kasten(x - 1, x + 1, 0, 0.85, -0.2, 0.2, BETON, 'nur'); K.kasten(-2.6, -0.2, 0, 1.0, 0.45, 0.95, SACK, 'nur'); });
  K.optik(() => { if (K.fern) { for (const x of [-3.3, -1.1, 3.1]) K.kasten(x - 1, x + 1, 0, 0.8, -0.15, 0.15, BETON); return; } for (const x of [-3.3, -1.1, 3.1]) R.sperre(x, 0, 0, 2); if (K.nah) R.sandsaecke(-1.4, 0.7, 0, 2.4, 6); else K.kasten(-2.6, -0.2, 0, 1, 0.5, 0.9, SACK); });
  return K.fertig('Straßensperre', 4.4);
}
/** Stellung aus Sandsäcken im Halbkreis. */
export function buildStellung(ctx) {
  const K = start(ctx), R = requisiten(ctx, K.S), T = K.T;
  for (const [x, q, ry, l] of [[0, 1.3, 0, 3], [-1.75, 0.35, Math.PI / 2, 2], [1.75, 0.35, Math.PI / 2, 2]]) { const hx = ry ? 0.25 : l / 2, hz = ry ? l / 2 : 0.25; K.nur(() => K.kasten(x - hx, x + hx, 0, 1.02, q - hz, q + hz, SACK, 'nur')); K.optik(() => K.nah ? R.sandsaecke(x, q, ry, l, 6) : K.kasten(x - hx, x + hx, 0, 1, q - hz, q + hz, SACK)); }
  K.optik(() => { if (K.nah) { R.kiste(-0.9, -0.2, 0.3); R.kiste(-0.9, -0.2, 0.5, 0.36); R.kanister(1.1, 0.2, 0.4); } });
  return K.fertig('Sandsackstellung', 2.3);
}
export function buildTruemmer(ctx) {
  const K = start(ctx), R = requisiten(ctx, K.S), { T, S } = K;
  K.nur(() => { S.add(KLINKER, new T.ConeGeometry(2.4, 0.95, 8).translate(0, 0.45, 0), 'nur'); K.kasten(-1.5, 1.3, 0, 1.15, -0.35, 0.35, BETON, 'nur'); });
  K.optik(() => { S.setz(BETON, new T.BoxGeometry(2.8, 0.3, 1.5), [-0.1, 0.72, 0], [0.5, 0, 0.12]); if (K.fern) return; R.schutt(0, 0, 2.3); if (K.nah) { R.schutt(1.5, 0.6, 1.1); R.schutt(-1.6, -0.5, 1.2); for (let i = 0; i < 7; i++) S.setz(ROST, new T.CylinderGeometry(0.012, 0.012, 1 + K.z(), 5), [K.z() * 2 - 1, 0.95, K.z() - 0.5], [K.z() * 2, 0, K.z() * 2]); } });
  return K.fertig('Trümmer', 2.6);
}

// ---------- Gehweg ----------
export function buildLaterne(ctx) {
  const K = start(ctx), { T, S } = K;
  S.add(STAHL, new T.CylinderGeometry(0.06, 0.1, 7.6, K.fern ? 5 : 10).translate(0, 3.8, 0)); S.add(STAHL, new T.CylinderGeometry(0.17, 0.21, 0.7, 8).translate(0, 0.35, 0));
  K.optik(() => { S.setz(STAHL, new T.BoxGeometry(0.07, 0.07, 1.9), [0, 7.75, 0.9], [-0.12, 0, 0]); K.kasten(-0.14, 0.14, 7.78, 7.92, 1.55, 2.2, STAHL); K.kasten(-0.1, 0.1, 7.75, 7.78, 1.6, 2.15, WEISS); });
  return K.fertig('Straßenlaterne', 0.3);
}
export function buildAmpel(ctx) {
  const K = start(ctx), { T, S } = K;
  S.add(STAHL, new T.CylinderGeometry(0.08, 0.12, 5.4, K.fern ? 5 : 10).translate(0, 2.7, 0));
  K.optik(() => { S.add(STAHL, new T.CylinderGeometry(0.05, 0.07, 5.4, 6).rotateX(Math.PI / 2).translate(0, 5.35, 2.7)); for (const [y, q] of [[5, 5.1], [5, 2.6], [3.1, 0.22]]) { K.kasten(-0.17, 0.17, y - 0.5, y + 0.5, q - 0.17, q + 0.17, GELB); if (K.nah) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S.add(i === 0 ? ROT : i === 1 ? RAHMEN : GRUEN, new T.CylinderGeometry(0.1, 0.1, 0.05, 12).rotateZ(Math.PI / 2).translate(s * 0.18, y + 0.3 - i * 0.3, q)); } });
  return K.fertig('Ampel', 0.3);
}
export function buildHydrant(ctx) {
  const K = start(ctx), { T, S } = K, c = (r, r2, h, y, f = HYDRANT) => S.add(f, new T.CylinderGeometry(r, r2, h, K.nah ? 12 : 6).translate(0, y, 0));
  c(0.13, 0.15, 0.56, 0.28); K.optik(() => { if (K.fern) return; c(0.18, 0.18, 0.05, 0.03); c(0.17, 0.17, 0.05, 0.55); S.add(HYDRANT, new T.SphereGeometry(0.14, 10, 6, 0, 6.3, 0, 1.6).translate(0, 0.57, 0)); c(0.04, 0.04, 0.08, 0.74); for (const s of [-1, 1]) S.add(HYDRANT, new T.CylinderGeometry(0.06, 0.06, 0.12, 8).rotateZ(Math.PI / 2).translate(s * 0.17, 0.4, 0)); });
  return K.fertig('Hydrant', 0.2);
}
export function buildKiosk(ctx) {
  const K = start(ctx), F = GRUEN; K.S.innen = [1.2, 0.8, 0, 2.4];
  K.kasten(-1.4, 1.4, 0, 1.05, 0.85, 0.95, F); K.kasten(-1.4, 1.4, 0, 2.5, -0.95, -0.88, F); K.kasten(-1.4, -1.33, 0, 2.5, -0.88, 0.95, F); K.kasten(1.33, 1.4, 0, 2.5, 0.2, 0.95, F); K.kasten(-1.55, 1.55, 2.5, 2.62, -1.1, 1.35, F); K.kasten(-1.4, 1.4, 1.05, 1.1, 0.6, 1.2, STAHL);
  K.optik(() => { if (!K.nah) return; for (let i = 0; i < 14; i++) K.kasten(-1.25 + i * 0.18, -1.11 + i * 0.18, 1.1, 1.3 + K.z() * 0.12, 0.7, 0.75, [WEISS, ROT, BLAU, CREME][i % 4]); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) K.kasten(-1.25 + i * 0.28, -1.03 + i * 0.28, 0.9 + j * 0.45, 1.22 + j * 0.45, -0.86, -0.83, [CREME, BLAU, WEISS, ROT, SILBER][(i * 3 + j) % 5]); });
  return K.fertig('Zeitungskiosk', 1.8);
}
/** Gehwegüberdachung einer Baustelle: Deckung von oben, 6 m entlang x. */
export function buildGeruest(ctx) {
  const K = start(ctx), { T, S, P } = K;
  for (const x of [-2.9, 0, 2.9]) for (const q of [-1.2, 1.2]) S.add(STAHL, new T.CylinderGeometry(0.05, 0.05, 2.9, 6).translate(x, 1.45, q));
  K.kasten(-3, 3, 2.9, 3.02, -1.35, 1.35, P.wood); K.kasten(-3, 3, 3.02, 4.0, 1.3, 1.35, GRUEN);
  K.optik(() => { if (!K.nah) return; for (const q of [-1.2, 1.2]) for (const s of [-1, 1]) S.setz(STAHL, new T.BoxGeometry(0.04, 0.04, 3.9), [s * 1.45, 1.5, q], [0.75, s * Math.PI / 2, 0]); });
  return K.fertig('Bauschutzdach', 3.2);
}
export function buildPlakatwand(ctx, nr = 1) {
  const K = start(ctx); for (const x of [-3.4, 3.4]) K.kasten(x - 0.12, x + 0.12, 0, 7.5, -0.12, 0.12, STAHL); K.kasten(-4.2, 4.2, 2.6, 7.4, 0.1, 0.35, STAHL);
  K.optik(() => { if (K.fern) return; for (const y of [3.4, 5, 6.6]) K.kasten(-4.1, 4.1, y, y + 0.12, 0, 0.1, STAHL); for (const x of [-2.4, 0, 2.4]) { K.kasten(x - 0.03, x + 0.03, 7.4, 7.5, 0.2, 1.1, STAHL); K.kasten(x - 0.25, x + 0.25, 7.34, 7.44, 1, 1.2, RAHMEN); } });
  K.fertig('Plakatwand', 4); for (const q of [0, 1]) { const b = reklame(ctx, nr + q, 4.02, 4.5, [q * 4.06 - 2.03, 5, 0.36]); if (b) K.g.add(b); } return K.g;
}
/** Leuchttafel am Neonplatz: 10 × 12 m Bild auf einem Stahlgerüst mit Laufstegen. nr = Motiv (schilder.js). */
export function buildLeuchtwand(ctx, nr = 0) {
  const K = start(ctx), { T, S, g } = K; K.kasten(-5, 5, 2.6, 14, 0, 0.45, RAHMEN);
  for (const x of [-4.4, 0, 4.4]) { K.kasten(x - 0.16, x + 0.16, 0, 14, -0.32, 0, STAHL); K.kasten(x - 0.16, x + 0.16, 0, 0.4, -2.2, 0.3, BETON); }
  K.optik(() => {
    if (K.fern) return; const rohr = (a, b, r, f) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), G = new T.CylinderGeometry(r, r, D.length(), 6).translate(0, D.length() / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.clone().normalize())).translate(A.x, A.y, A.z); S.add(f, G); };
    for (const x of [-4.4, 0, 4.4]) { rohr([x, 0.3, -2], [x, 9.5, -0.2], 0.07, STAHL); rohr([x, 5, -1.1], [x, 5, -0.2], 0.05, STAHL); rohr([x, 2.6, -1.6], [x, 5, -0.2], 0.04, STAHL); }
    for (const y of [4.6, 8.4, 12]) { K.kasten(-4.9, 4.9, y, y + 0.05, -1, -0.3, STAHL); for (const d of [0.55, 1.05]) K.kasten(-4.9, 4.9, y + d, y + d + 0.035, -1, -0.965, STAHL); if (K.nah) for (let x = -4.9; x < 5; x += 1.6) K.kasten(x, x + 0.035, y, y + 1.08, -1, -0.965, STAHL); }
    for (let i = 0; i < 8; i++) K.kasten(-4.7 + i * 1.2, -3.7 + i * 1.2, 5.3 + (i % 3) * 2.6, 6.9 + (i % 3) * 2.6, -0.14, 0, RAHMEN); K.kasten(-5.1, 5.1, 14, 14.15, -0.4, 0.6, STAHL); K.kasten(-5.1, 5.1, 2.45, 2.6, -0.3, 0.6, STAHL);
  });
  K.fertig('Leuchttafel', 5.2); const b = reklame(ctx, nr, 9.7, 11.1, [0, 8.3, 0.47], { leucht: 0.75 }); if (b) g.add(b); return g;
}
export function buildParkbank(ctx) {
  const K = start(ctx), P = K.P; K.nur(() => K.kasten(-0.95, 0.95, 0, 0.47, -0.28, 0.28, P.wood, 'nur'));
  K.optik(() => { if (K.fern) return; for (const q of [-0.2, 0, 0.2]) K.kasten(-0.95, 0.95, 0.42, 0.46, q - 0.08, q + 0.08, P.wood); for (const y of [0.62, 0.8]) K.kasten(-0.95, 0.95, y, y + 0.13, -0.33, -0.29, P.wood); for (const x of [-0.8, 0.8]) { K.kasten(x - 0.03, x + 0.03, 0, 0.42, -0.26, 0.26, STAHL); K.kasten(x - 0.03, x + 0.03, 0.42, 0.95, -0.36, -0.32, STAHL); } });
  return K.fertig('Parkbank', 1);
}

// ---------- Hochbahn (Gleise entlang z) ----------
const DECK = 6.4;
function trasse(K, L) {
  const { S, T } = K, h = L / 2;
  for (const x of [-3.1, 3.1]) for (const q of [-h + 5, h - 5]) { K.kasten(x - 0.22, x + 0.22, 0, DECK - 0.9, q - 0.22, q + 0.22, STAHL); K.kasten(x - 0.42, x + 0.42, 0, 0.5, q - 0.42, q + 0.42, BETON); }
  for (const q of [-h + 5, h - 5]) K.kasten(-3.6, 3.6, DECK - 0.95, DECK - 0.35, q - 0.18, q + 0.18, STAHL);
  for (const x of [-3.5, 3.5]) { K.kasten(x - 0.12, x + 0.12, DECK - 0.9, DECK + 0.75, -h, h, STAHL); if (K.nah) K.optik(() => { for (let q = -h + 0.6; q < h; q += 1.6) K.kasten(x - 0.2, x + 0.2, DECK - 0.88, DECK + 0.72, q - 0.03, q + 0.03, STAHL); }); }
  K.kasten(-3.4, 3.4, DECK - 0.35, DECK, -h, h, BETON); // geschlossenes Deck: man kann darauf laufen
  K.optik(() => { if (K.fern) return; for (const x of [-2.45, -1.0, 1.0, 2.45]) K.kasten(x - 0.035, x + 0.035, DECK + 0.1, DECK + 0.22, -h, h, ROST); if (K.nah) for (let q = -h + 0.3; q < h; q += 0.62) for (const x of [-1.72, 1.72]) K.kasten(x - 1.15, x + 1.15, DECK, DECK + 0.1, q - 0.11, q + 0.11, K.P.woodDark); });
}
export function buildHochbahn(ctx) { const K = start(ctx); trasse(K, 20); return K.fertig('Hochbahn', 10); }
/** Haltestelle, 40 m: Bahnsteige auf beiden Seiten, Treppen zum Gehweg. */
export function buildHaltestelle(ctx) {
  const K = start(ctx), { S, T } = K, L = 40, h = L / 2, PY = DECK + 0.95; trasse(K, L);
  const navi = { p: [], k: [], aussen: [], fenster: [] }, kn = (...p) => navi.p.push(p) - 1, kante = (a, b) => navi.k.push([a, b]), beute = [];
  for (const s of [-1, 1]) {
    const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], [x0, x1] = q(3.62, 7.0), [t0, t1] = q(7.0, 8.6), m = Math.round(PY / 0.2), lauf = m * 0.29, zo = s * 6, r = -s;
    K.kasten(x0, x1, PY - 0.25, PY, -h, h, BETON); for (const z of [-h + 5, 0, h - 5]) { const [p0, p1] = q(6.4, 6.8); K.kasten(p0, p1, 0, PY - 0.25, z - 0.2, z + 0.2, STAHL); }
    // Rückwand mit Lücke an der Treppe, Dach auf Stützen
    const l0 = Math.min(zo, zo - r * 1.5), l1 = l0 + 1.5, [w0, w1] = q(6.92, 7.0); for (const [a, b] of [[-h, l0], [l1, h]]) K.kasten(w0, w1, PY, PY + 1.15, a, b, STAHL);
    for (const z of [-h + 1, -h / 3, h / 3, h - 1]) { const [p0, p1] = q(6.7, 6.9); K.kasten(p0, p1, PY, PY + 3, z - 0.1, z + 0.1, STAHL); } K.kasten(...q(3.9, 7.4), PY + 3, PY + 3.12, -h, h, DACHPAPPE);
    // Treppe außen am Bahnsteig, Podest bei zo
    K.kasten(t0, t1, PY - 0.2, PY, l0, l1, STAHL); const za = r > 0 ? l1 : l0;
    for (let i = 0; i < m - 1; i++) { const y = PY - (i + 1) * PY / m, a = za + r * i * 0.29, b = a + r * 0.3; K.kasten(t0, t1, y - 0.24, y, Math.min(a, b), Math.max(a, b), STAHL); }
    K.nur(() => { for (const x of [t0 + 0.02, t1 - 0.02]) for (const v of [0.95, 0.5]) S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, Math.hypot(PY, lauf)), [x, PY / 2 + v, za + r * lauf / 2], [r * Math.atan2(PY, lauf), 0, 0]); }); // Geländer hält auf
    const zu = za + r * (lauf + 0.7), tx = s * 7.8; { const [g0, g1] = q(8.56, 8.6); K.kasten(g0, g1, PY + 0.9, PY + 0.96, l0, l1, STAHL); K.optik(() => { if (!K.nah) return; for (const x of [t0, t1]) S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, Math.hypot(PY, lauf)), [x, PY / 2 + 0.95, za + r * lauf / 2], [r * Math.atan2(PY, lauf), 0, 0]); }); }
    const a = kn(tx, 0, +zu.toFixed(2)), b = kn(tx, PY, +(za - r * 0.2).toFixed(2)), c = kn(tx, PY, (l0 + l1) / 2), d = kn(s * 5.3, PY, (l0 + l1) / 2), e = kn(s * 5.3, PY, -h + 3), f = kn(s * 5.3, PY, h - 3); kante(a, b); kante(b, c); kante(c, d); kante(d, e); kante(d, f); navi.aussen.push({ k: a, strasse: true });
    beute.push({ x: s * 6.1, y: PY, z: s * 12, rot: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); K.kasten(s * 5.3 - 0.3, s * 5.3 + 0.3, PY, PY + 0.45, -s * 9 - 1, -s * 9 + 1, K.P.wood); // Bank
  }
  return K.fertig('Hochbahnhof', 20, { navi, beute, tueren: [], hoehe: 11 });
}

/** Kürzel → Baufunktion. */
export const MOEBEL = {
  limo: buildLimousine, limo2: buildLimousineSilber, kombi: buildKombi, kombi2: buildKombiRot, taxi: buildTaxi, transporter: buildTransporter, wrack: buildWrack, bus: buildBus,
  seecontainer: buildSeecontainer, muell: buildMuellcontainer, sperre: buildSperre, stellung: buildStellung, truemmer: buildTruemmer, laterne: buildLaterne, ampel: buildAmpel, hydrant: buildHydrant,
  kiosk: buildKiosk, geruest: buildGeruest, plakat: (c) => buildPlakatwand(c, 1), plakat2: (c) => buildPlakatwand(c, 3), leuchtwand: (c) => buildLeuchtwand(c, 0), leuchtwand2: (c) => buildLeuchtwand(c, 1), leuchtwand3: (c) => buildLeuchtwand(c, 2), leuchtwand4: (c) => buildLeuchtwand(c, 3), bank: buildParkbank, hochbahn: buildHochbahn, haltestelle: buildHaltestelle,
};
