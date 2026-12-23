// Straßenleben der Stadtkarten: Bäume, Cafétische, Zeitungskästen, Briefkästen, Gullys, Auslagen … (eigenes Design, erfundene Namen).
// Aufbau wie stadtmoebel.js: fn(ctx) → Group, ctx.stufe 0 nah, 1 mittel, 2 fern. Vorderseite +Z, lange Seite entlang X.
// Dinge für die Hauswand (WAND) haben ihren Ursprung an der Fassade und ragen höchstens 1,6 m vor: Dort laufen die Wege der Bots vorbei.
import { start } from './stadtmoebel.js';
import { alsStoff, GUMMI } from './baukasten.js';
import { STAHL, RAHMEN, WEISS } from './stadt.js';
import { ladenschild, reklame, aufschrift } from './schilder.js';
import { FREIRAUM } from './orte/freiraum.js';
import { buildBush, buildFlowers } from '../nature/nature.js';

const lack = (c) => alsStoff(c, 'lack'), tuch = (c) => alsStoff(c, 'tuch'), holz = (c) => alsStoff(c, 'holz');
const BLAU = lack(0x2a4d6e), ROT = lack(0x7f2620), GELB = lack(0xbd9124), GRUEN = lack(0x2f5140), CREME = lack(0xb5ad98), DUNKEL = lack(0x24282a), CHROM = alsStoff(0xb0b4b4, 'blank');
const BLATT = alsStoff(0x55663c, 'glatt'), ERDE = alsStoff(0x3f342a, 'glatt'), TERRA = alsStoff(0x8f5a3f, 'putz'), LATTE = holz(0x7a5f45), PAPIER = alsStoff(0xb9b4a5, 'glatt'), GUSS = alsStoff(0x35383a, 'stahl');
const MARKISE = [[tuch(0x8c3b2f), tuch(0xc9c0a8)], [tuch(0x2f5a55), tuch(0xc7bea6)], [tuch(0x35506e), tuch(0xc5bda7)]];
const OBST = [lack(0xa8421f), lack(0xb98a1f), lack(0x5c7a2c), lack(0x7c1f24), lack(0xb0632a)];

/** Fertiges Naturmodell als reine Optik dazustellen. */
function pflanze(K, ctx, fn, x, y, z, k = 1, ry = 0) { if (ctx.nurKollision) return; const b = fn({ ...ctx, far: !!ctx.stufe }); b.scale.setScalar(k); b.position.set(x, y, z); b.rotation.y = ry; b.traverse(o => { if (o.isMesh) o.userData = { ...o.userData, optik: true }; }); K.g.add(b); }
const bild = (K, m) => { if (m) K.g.add(m); };
const rund = (K, f, r0, r1, h, x, y, z, n = 16) => K.S.add(f, new K.T.CylinderGeometry(r0, r1, h, K.nah ? n : Math.max(5, n >> 1)).translate(x, y + h / 2, z));
const rohr = (K, f, a, b, r, n = 6) => { const { T } = K, A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), l = D.length(); K.S.add(f, new T.CylinderGeometry(r, r, l, K.nah ? n : 4).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize())).translate(A.x, A.y, A.z)); };

/** Straßenbaum in einer Baumscheibe mit Gussrost. */
const strassenbaum = (art, k) => (ctx) => {
  const g = FREIRAUM[art](ctx), K = start(ctx); g.children.forEach(b => b.scale.multiplyScalar(k));
  K.optik(() => { if (K.fern) return; K.kasten(-0.62, 0.62, 0, 0.025, -0.62, 0.62, ERDE); for (const s of [-1, 1]) { K.kasten(-0.66, 0.66, 0, 0.04, s * 0.63 - 0.04, s * 0.63 + 0.04, GUSS); K.kasten(s * 0.63 - 0.04, s * 0.63 + 0.04, 0, 0.04, -0.66, 0.66, GUSS); } if (K.nah) for (let i = 0; i < 11; i++) { const x = -0.55 + i * 0.11; if (Math.abs(x) > 0.25) K.kasten(x - 0.02, x + 0.02, 0.01, 0.035, -0.6, 0.6, GUSS); else for (const s of [-1, 1]) K.kasten(x - 0.02, x + 0.02, 0.01, 0.035, Math.min(s * 0.28, s * 0.6), Math.max(s * 0.28, s * 0.6), GUSS); } });
  g.add(K.fertig('', 1)); g.userData = { name: 'Straßenbaum', footprint: 4 * k }; return g;
};

/** Zwei Cafétische mit Stühlen und Schirmen an der Hauswand, 5 m breit. */
const cafe = (nr) => (ctx) => {
  const K = start(ctx), { S, T } = K, [A, B] = MARKISE[nr];
  for (const x of [-1.35, 1.35]) {
    K.nur(() => K.kasten(x - 0.33, x + 0.33, 0, 0.74, 0.47, 1.13, STAHL));
    K.optik(() => {
      rund(K, CREME, 0.36, 0.36, 0.03, x, 0.72, 0.8, 24); if (!K.fern) { rund(K, GUSS, 0.03, 0.03, 0.7, x, 0.02, 0.8, 8); rund(K, GUSS, 0.2, 0.24, 0.03, x, 0, 0.8, 16); }
      rund(K, CHROM, 0.022, 0.022, 2.35, x, 0.05, 0.8, 8); const n = 8; for (let i = 0; i < n; i++) S.add(i % 2 ? A : B, new T.ConeGeometry(1.22, 0.42, 2, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n).translate(x, 2.38, 0.8)); if (K.nah) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; S.setz(i % 2 ? A : B, new T.BoxGeometry(0.92, 0.14, 0.012), [x + Math.sin(a) * 1.125, 2.11, 0.8 + Math.cos(a) * 1.125], [0, a, 0]); }
      for (const s of [-1, 1]) { const q = x + s * 0.72; if (K.fern) { K.kasten(q - 0.2, q + 0.2, 0.42, 0.46, 0.6, 1, LATTE); continue; } for (let i = 0; i < 4; i++) K.kasten(q - 0.2 + i * 0.105, q - 0.11 + i * 0.105, 0.44, 0.465, 0.6, 1, LATTE); for (const a of [-0.18, 0.18]) { for (const b of [0.62, 0.98]) rohr(K, GUSS, [q + a, 0, b], [q + a, 0.45, b], 0.011, 5); } for (const b of [0.62, 0.98]) rohr(K, GUSS, [q + s * 0.19, 0.45, b], [q + s * 0.25, 0.9, b], 0.011, 5); for (const y of [0.62, 0.74, 0.86]) K.kasten(q + s * 0.225 - 0.012, q + s * 0.225 + 0.012, y - 0.035, y + 0.035, 0.6, 1, LATTE); }
      if (K.nah) { rund(K, WEISS, 0.035, 0.026, 0.06, x - 0.17, 0.75, 0.87, 12); rund(K, WEISS, 0.07, 0.05, 0.012, x - 0.17, 0.75, 0.87, 14); K.kasten(x + 0.06, x + 0.27, 0.75, 0.756, 0.62, 0.77, PAPIER); rund(K, GRUEN, 0.03, 0.03, 0.17, x + 0.15, 0.75, 0.96, 10); }
    });
  }
  return K.fertig('Cafétische', 2.6);
};
/** Kisten mit Obst und Gemüse vor einem Laden, 2,6 m breit. */
function auslage(ctx) {
  const K = start(ctx), { S, T } = K, [A, B] = MARKISE[1]; K.nur(() => K.kasten(-1.3, 1.3, 0, 0.85, 0.1, 0.95, LATTE));
  K.optik(() => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -0.96 + i * 0.64, y = 0.42 + (1 - r) * 0.26, z = 0.32 + r * 0.42; S.setz(LATTE, new T.BoxGeometry(0.6, 0.03, 0.42), [x, y, z], [0.28, 0, 0]); for (const s of [-1, 1]) S.setz(LATTE, new T.BoxGeometry(0.6, 0.14, 0.02), [x, y + 0.06 - s * 0.06, z + s * 0.2], [0.28, 0, 0]); if (K.fern) { S.setz(OBST[(i + r * 2) % 5], new T.BoxGeometry(0.55, 0.1, 0.36), [x, y + 0.06, z], [0.28, 0, 0]); continue; } const n = K.nah ? 18 : 6; for (let j = 0; j < n; j++) { const q = K.nah ? 6 : 3, u = (j % q - (q - 1) / 2) * 0.55 / q, w = (Math.floor(j / q) - (n / q - 1) / 2) * 0.36 / (n / q); S.setz(OBST[(i + r * 2) % 5], new T.SphereGeometry(K.nah ? 0.05 : 0.085, K.nah ? 8 : 5, K.nah ? 6 : 4), [x + u + (K.z() - 0.5) * 0.02, y + 0.075 - w * 0.29, z + w], [0, 0, 0]); } }
    for (const x of [-1.25, 1.25]) for (const z of [0.14, 0.9]) K.kasten(x - 0.03, x + 0.03, 0, z < 0.5 ? 0.62 : 0.36, z - 0.03, z + 0.03, LATTE);
    for (let i = 0; i < 8; i++) { S.setz(i % 2 ? A : B, new T.BoxGeometry(0.36, 0.02, 1.35), [-1.26 + i * 0.36, 2.52, 0.64], [0.32, 0, 0]); if (!K.fern) K.kasten(-1.44 + i * 0.36, -1.08 + i * 0.36, 2.12, 2.31, 1.265, 1.28, i % 2 ? A : B); } for (const x of [-1.4, 1.4]) rohr(K, STAHL, [x, 2.2, 0.02], [x, 2.31, 1.26], 0.014);
  });
  return K.fertig('Auslage', 1.7, { kaputt: 'auslagek', haelt: 5 });
}
/** Drei Zeitungskästen nebeneinander. */
function zeitungskasten(ctx) {
  const K = start(ctx); [ROT, BLAU, GELB].forEach((f, i) => { const x = (i - 1) * 0.5; K.nur(() => K.kasten(x - 0.23, x + 0.23, 0, 1.12, -0.2, 0.2, f)); K.optik(() => { K.kasten(x - 0.22, x + 0.22, 0.38, 1.02, -0.19, 0.17, f); K.S.setz(f, new K.T.BoxGeometry(0.44, 0.03, 0.4), [x, 1.05, -0.01], [0.12, 0, 0]); if (K.fern) return; K.kasten(x - 0.05, x + 0.05, 0.03, 0.38, -0.05, 0.05, RAHMEN); K.kasten(x - 0.2, x + 0.2, 0, 0.03, -0.16, 0.16, RAHMEN); if (!K.nah) return; K.kasten(x - 0.17, x + 0.17, 0.6, 0.97, 0.17, 0.18, DUNKEL); K.kasten(x - 0.14, x + 0.14, 0.63, 0.93, 0.18, 0.186, PAPIER); K.kasten(x - 0.1, x + 0.1, 0.76, 0.85, 0.186, 0.189, DUNKEL); K.kasten(x - 0.12, x + 0.12, 0.88, 0.91, 0.186, 0.189, f); K.kasten(x - 0.08, x + 0.08, 0.54, 0.56, 0.17, 0.2, CHROM); K.kasten(x + 0.1, x + 0.17, 0.44, 0.53, 0.17, 0.19, CHROM); }); });
  return K.fertig('Zeitungskästen', 0.9);
}
function briefkasten(ctx) {
  const K = start(ctx), { S, T } = K; K.nur(() => K.kasten(-0.28, 0.28, 0, 1.3, -0.26, 0.26, GELB)); K.optik(() => { K.kasten(-0.27, 0.27, 0.16, 1.04, -0.25, 0.25, GELB); S.setz(GELB, new T.CylinderGeometry(0.25, 0.25, 0.54, K.nah ? 20 : 8), [0, 1.04, 0], [0, 0, Math.PI / 2]); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) K.kasten(x - 0.03, x + 0.03, 0, 0.17, z - 0.03, z + 0.03, GUSS); if (!K.nah) return; S.setz(DUNKEL, new T.BoxGeometry(0.36, 0.045, 0.02), [0, 1.13, 0.235], [-0.4, 0, 0]); K.kasten(-0.2, 0.2, 0.35, 0.85, 0.25, 0.258, GELB); K.kasten(-0.13, 0.13, 0.6, 0.78, 0.258, 0.262, WEISS); K.kasten(0.13, 0.16, 0.48, 0.54, 0.258, 0.28, CHROM); });
  if (K.nah) bild(K, aufschrift(ctx, 'POST', 0.36, 0.11, [0, 0.93, 0.262], { farbe: '#22252a' })); return K.fertig('Briefkasten', 0.4);
}
/** Münztelefon in einer offenen Haube. */
function telefon(ctx) {
  const K = start(ctx), { T, S } = K; K.nur(() => { K.kasten(-0.45, 0.45, 0, 2.2, -0.42, -0.34, STAHL); for (const s of [-1, 1]) K.kasten(s * 0.43 - 0.03, s * 0.43 + 0.03, 0.7, 2.2, -0.4, 0.3, STAHL); K.kasten(-0.46, 0.46, 2.2, 2.32, -0.42, 0.36, BLAU); });
  K.optik(() => { K.kasten(-0.45, 0.45, 0, 2.2, -0.42, -0.36, STAHL); for (const s of [-1, 1]) { K.kasten(s * 0.43 - 0.02, s * 0.43 + 0.02, 0.7, 2.2, -0.36, 0.28, BLAU); } K.kasten(-0.48, 0.48, 2.18, 2.42, -0.44, 0.38, BLAU); if (K.fern) return; K.kasten(-0.18, 0.18, 1.05, 1.62, -0.36, -0.2, DUNKEL); K.kasten(-0.42, 0.42, 0.9, 0.94, -0.36, 0.06, CHROM); if (!K.nah) return; for (let i = 0; i < 12; i++) K.kasten(-0.02 + (i % 3) * 0.055, 0.02 + (i % 3) * 0.055, 1.22 + Math.floor(i / 3) * 0.055, 1.255 + Math.floor(i / 3) * 0.055, -0.2, -0.19, CHROM); S.setz(GUMMI, new T.CapsuleGeometry(0.026, 0.17, 4, 8), [-0.13, 1.4, -0.16]); for (const y of [1.3, 1.5]) S.setz(GUMMI, new T.SphereGeometry(0.04, 10, 8), [-0.13, y, -0.17]); K.kasten(-0.02, 0.15, 1.48, 1.56, -0.2, -0.19, PAPIER); S.setz(CHROM, new T.TorusGeometry(0.16, 0.008, 5, 18, Math.PI), [0.02, 1.2, -0.12], [0, 0, Math.PI]); K.kasten(0.2, 0.38, 0.94, 1.01, -0.3, -0.05, PAPIER); });
  if (!K.fern) bild(K, ladenschild(ctx, 'TELEFON', 0.9, 0.18, [0, 2.3, 0.385], { grund: 0x1f3a55, leucht: 0.6 })); return K.fertig('Münztelefon', 0.6);
}
function parkuhr(ctx) { const K = start(ctx), { S, T } = K; rund(K, GUSS, 0.035, 0.045, 1.15, 0, 0, 0, 8); K.optik(() => { if (K.fern) return; S.setz(STAHL, new T.CapsuleGeometry(0.09, 0.16, 5, 12), [0, 1.28, 0], [0, 0, 0], [1, 1, 0.7]); if (K.nah) { S.setz(PAPIER, new T.CylinderGeometry(0.062, 0.062, 0.02, 16), [0, 1.35, 0.055], [Math.PI / 2, 0, 0]); K.kasten(-0.03, 0.03, 1.2, 1.22, 0.055, 0.068, CHROM); } }); return K.fertig('Parkuhr', 0.15); }
/** Fahrradständer mit zwei Rädern, entlang X. */
function fahrraeder(ctx) {
  const K = start(ctx), { S, T } = K; K.nur(() => K.kasten(-1, 1, 0, 0.8, -0.18, 0.18, STAHL)); const kreis = (f, R, r, x, y, z, w = Math.PI * 2, n = 24) => S.setz(f, new T.TorusGeometry(R, r, K.nah ? 7 : 4, K.nah ? n : 10, w), [x, y, z]);
  K.optik(() => { for (const x of [-0.75, 0.75]) { kreis(CHROM, 0.3, 0.022, x, 0.5, 0, Math.PI); for (const s of [-1, 1]) rohr(K, CHROM, [x + s * 0.3, 0, 0], [x + s * 0.3, 0.5, 0], 0.022); } if (K.fern) return;
    [[0.1, 0.13, ROT, 1], [-0.12, -0.13, GRUEN, -1]].forEach(([x0, z, F, d]) => { const p = (x, y, q = 0) => [x0 + d * x, y, z + q], a = p(-0.5, 0.34), t = p(-0.08, 0.3), s = p(-0.2, 0.82), l = p(0.32, 0.8), v = p(0.5, 0.34); for (const m of [a, v]) { kreis(GUMMI, 0.32, 0.02, ...m); kreis(CHROM, 0.295, 0.01, ...m); if (K.nah) for (let i = 0; i < 10; i++) { const w = i / 10 * Math.PI * 2; rohr(K, CHROM, m, [m[0] + Math.cos(w) * 0.29, m[1] + Math.sin(w) * 0.29, m[2]], 0.002, 3); } } for (const [b, c] of [[a, t], [a, s], [t, s], [t, l], [s, l], [l, v]]) rohr(K, F, b, c, 0.016); rohr(K, CHROM, l, p(0.29, 0.95), 0.012); rohr(K, GUSS, p(0.29, 0.95, -0.24), p(0.29, 0.95, 0.24), 0.013); rohr(K, CHROM, s, p(-0.22, 0.92), 0.012); S.setz(GUMMI, new T.CapsuleGeometry(0.05, 0.14, 4, 8), p(-0.22, 0.94), [0, 0, Math.PI / 2], [0.6, 1, 1.2]); S.setz(CHROM, new T.CylinderGeometry(0.075, 0.075, 0.008, 18), t, [Math.PI / 2, 0, 0]); }); });
  return K.fertig('Fahrräder', 1.1);
}
/** Pflanzkübel mit Busch oder Blumen. */
const kuebel = (blumen) => (ctx) => { const K = start(ctx); if (blumen) { K.kasten(-0.9, 0.9, 0, 0.42, -0.24, 0.24, LATTE); K.optik(() => { K.kasten(-0.86, 0.86, 0.41, 0.435, -0.2, 0.2, ERDE); if (K.nah) for (const y of [0.13, 0.28]) K.kasten(-0.91, 0.91, y, y + 0.012, -0.245, 0.245, DUNKEL); }); if (K.nah) for (const x of [-0.45, 0.4]) pflanze(K, ctx, buildFlowers, x, 0.42, 0, 0.6, x * 7); else K.optik(() => K.kasten(-0.82, 0.82, 0.42, 0.6, -0.17, 0.17, BLATT)); } else { rund(K, TERRA, 0.36, 0.27, 0.55, 0, 0, 0, 20); K.optik(() => { rund(K, TERRA, 0.4, 0.4, 0.07, 0, 0.52, 0, 20); rund(K, ERDE, 0.34, 0.34, 0.01, 0, 0.585, 0, 14); }); pflanze(K, ctx, buildBush, 0, 0.5, 0, 0.42); } return K.fertig('Pflanzkübel', blumen ? 1 : 0.6); };
/** Klapptafel vor einem Laden. */
const aufsteller = (text) => (ctx) => { const K = start(ctx); K.nur(() => K.kasten(-0.32, 0.32, 0, 1, -0.2, 0.2, LATTE)); K.optik(() => { for (const s of [-1, 1]) K.S.setz(LATTE, new K.T.BoxGeometry(0.64, 1.02, 0.03), [0, 0.5, s * 0.13], [-s * 0.22, 0, 0]); }); if (K.nah) for (const s of [-1, 1]) { const m = ladenschild(ctx, text, 0.54, 0.8, [0, 0, 0], { grund: 0x1d2422, schrift: 0xd9d4c2, leucht: 0 }); if (m) { m.position.set(0, 0.52, s * 0.148); m.rotation.set(s > 0 ? -0.22 : 0.22, s > 0 ? 0 : Math.PI, 0, 'XYZ'); K.g.add(m); } } return K.fertig('Aufsteller', 0.4); };
/** Litfaßsäule mit Plakaten. */
function litfass(ctx) {
  const K = start(ctx), { S, T } = K; rund(K, GRUEN, 0.7, 0.74, 0.4, 0, 0, 0, 24); rund(K, PAPIER, 0.62, 0.62, 2.5, 0, 0.4, 0, 28); K.optik(() => { rund(K, GRUEN, 0.76, 0.7, 0.16, 0, 2.9, 0, 24); S.add(GRUEN, new T.SphereGeometry(0.66, K.nah ? 24 : 10, K.nah ? 8 : 4, 0, 6.3, 0, 1.57).scale(1, 0.55, 1).translate(0, 3.05, 0)); S.add(GELB, new T.SphereGeometry(0.09, 10, 8).translate(0, 3.48, 0)); });
  if (!K.fern) for (let i = 0; i < 4; i++) { const m = reklame(ctx, i, 0.9, 1.9, [0, 0, 0]); if (!m) break; const g = new T.CylinderGeometry(0.632, 0.632, 1.95, 10, 1, true, i * Math.PI / 2 + 0.1, Math.PI / 2 - 0.2).translate(0, 1.62, 0); m.geometry.dispose(); m.geometry = g; K.g.add(m); }
  return K.fertig('Litfaßsäule', 0.8);
}
/** Wartehäuschen an der Fahrbahn: Rückwand aus Glas, Bank, Werbetafel. 3,6 m breit, 1,1 m tief. */
function wartehaus(ctx, ohneGlas = false) {
  const K = start(ctx); K.kasten(-1.8, 1.8, 2.35, 2.45, -0.65, 0.65, RAHMEN); for (const x of [-1.76, 1.76]) for (const z of [-0.58, 0.5]) K.kasten(x - 0.04, x + 0.04, 0, 2.35, z - 0.04, z + 0.04, RAHMEN); K.kasten(1.62, 1.8, 0.3, 2.1, -0.56, 0.5, STAHL); K.nur(() => { K.kasten(-1.3, 0.9, 0, 0.47, -0.5, -0.12, LATTE); });
  K.optik(() => { for (const y of [0.18, 1.2, 2.2]) K.kasten(-1.76, 1.62, y - 0.025, y + 0.025, -0.62, -0.57, RAHMEN); for (const x of [-0.6, 0.5]) K.kasten(x - 0.02, x + 0.02, 0.18, 2.35, -0.62, -0.57, RAHMEN); if (K.fern) return; for (let i = 0; i < 4; i++) K.kasten(-1.3, 0.9, 0.43, 0.46, -0.5 + i * 0.1, -0.42 + i * 0.1, LATTE); for (const x of [-1.1, 0.7]) K.kasten(x - 0.03, x + 0.03, 0, 0.43, -0.46, -0.16, STAHL); });
  if (K.nah && !ohneGlas) { const m = new K.T.Mesh(new K.T.BoxGeometry(3.4, 1.98, 0.012).translate(-0.07, 1.2, -0.595), scheibe(K.T)); m.userData.optik = m.userData.durchschuss = true; K.g.add(m); } // hält Leute auf, Kugeln nicht
  if (!K.fern) { bild(K, reklame(ctx, 1, 0.9, 1.6, [1.612, 1.2, -0.03], { ry: -Math.PI / 2, leucht: 0.35 })); bild(K, reklame(ctx, 2, 0.9, 1.6, [1.808, 1.2, -0.03], { ry: Math.PI / 2, leucht: 0.35 })); bild(K, ladenschild(ctx, 'HALTESTELLE', 1.8, 0.16, [0, 2.4, 0.655], { grund: 0x20455c, leucht: 0.3 })); }
  return K.fertig('Wartehäuschen', 1.9, { kaputt: 'wartehausk', scheiben: [[-0.07, 1.2, -0.595, 1.7, 0.99, 0]] });
}
let glas = null; const scheibe = (T) => glas ||= new T.MeshStandardMaterial({ color: 0xa9bcb8, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, depthWrite: false });
/** Drei Mülltonnen und ein paar Kartons an der Wand. */
function tonnen(ctx) {
  const K = start(ctx), { S, T } = K; K.nur(() => K.kasten(-1, 0.95, 0, 0.9, 0.1, 0.75, DUNKEL)); [-0.68, 0, 0.64].forEach((x, i) => K.optik(() => { const f = [GUSS, GRUEN, GUSS][i], z = 0.42 + (i % 2) * 0.05; rund(K, f, 0.28, 0.24, 0.78, x, 0, z, 18); if (K.nah) { for (const y of [0.2, 0.45, 0.7]) S.setz(f, new T.TorusGeometry(0.262 + y * 0.03, 0.012, 5, 20), [x, y, z], [Math.PI / 2, 0, 0]); for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; K.kasten(x + Math.cos(a) * 0.268 - 0.008, x + Math.cos(a) * 0.268 + 0.008, 0.05, 0.74, z + Math.sin(a) * 0.268 - 0.008, z + Math.sin(a) * 0.268 + 0.008, f); } } if (i !== 1) { S.setz(f, new T.SphereGeometry(0.3, K.nah ? 18 : 8, 6, 0, 6.3, 0, 1.57), [x, 0.78, z], [i ? 0.12 : 0, 0, 0], [1, 0.32, 1]); if (K.nah) S.setz(f, new T.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), [x, 0.86, z]); } else if (K.nah) for (let j = 0; j < 3; j++) S.setz(DUNKEL, new T.SphereGeometry(0.16, 9, 7), [x - 0.08 + j * 0.09, 0.8, z + (j % 2) * 0.1], [j, 0, 0], [1, 0.8, 1]); }));
  return K.fertig('Mülltonnen', 1.1);
}
/** Kanaldeckel (Dampf steigt in stadtleben.js auf) und Gullyrost am Bordstein: nur Optik, liegt auf der Fahrbahn. */
const deckel = (ctx) => { const K = start(ctx), { S, T } = K; K.optik(() => { if (K.fern) return; rund(K, GUSS, 0.42, 0.42, 0.018, 0, 0, 0, 28); S.setz(RAHMEN, new T.TorusGeometry(0.43, 0.022, 4, K.nah ? 32 : 14), [0, 0.012, 0], [Math.PI / 2, 0, 0], [1, 1, 0.6]); if (K.nah) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 10) K.kasten(i * 0.11 - 0.035, i * 0.11 + 0.035, 0.018, 0.026, j * 0.11 - 0.035, j * 0.11 + 0.035, GUSS); }); return K.fertig('Kanaldeckel', 0.5); };
const gully = (ctx) => { const K = start(ctx); K.optik(() => { if (K.fern) return; K.kasten(-0.4, 0.4, 0, 0.012, -0.22, 0.22, DUNKEL); for (const s of [-1, 1]) { K.kasten(-0.42, 0.42, 0, 0.025, s * 0.22 - 0.025, s * 0.22 + 0.025, GUSS); K.kasten(s * 0.41 - 0.025, s * 0.41 + 0.025, 0, 0.025, -0.22, 0.22, GUSS); } if (K.nah) for (let i = 0; i < 9; i++) K.kasten(-0.34 + i * 0.085 - 0.018, -0.34 + i * 0.085 + 0.018, 0.005, 0.024, -0.2, 0.2, GUSS); }); return K.fertig('Gully', 0.4); };

/** Was an der Hauswand stehen darf: [Kürzel, halbe Breite]. */
export const WAND = [['cafe1', 2.6], ['cafe2', 2.6], ['cafe3', 2.6], ['auslage', 1.45], ['tonnen', 1.05], ['blumenkasten', 0.95], ['kuebel', 0.45], ['aufsteller1', 0.4], ['aufsteller2', 0.4]];
/** Kleinkram: nah sichtbar, Schatten nur aus der Nähe (Instanzen liest userData.klein). */
const klein = (o) => Object.fromEntries(Object.entries(o).map(([k, fn]) => [k, (ctx) => { const g = fn(ctx); g.userData.klein = true; return g; }]));
/** Kürzel → Baufunktion. */
export const STRASSE = {
  strassenbaum: strassenbaum('birke', 0.82), strassenbaum2: strassenbaum('eiche', 0.72), litfass, wartehaus,
  ...klein({ cafe1: cafe(0), cafe2: cafe(1), cafe3: cafe(2), auslage, tonnen, zeitungskasten, briefkasten, telefon, parkuhr, fahrraeder, kuebel: kuebel(false), blumenkasten: kuebel(true),
  aufsteller1: aufsteller('SUPPE'), aufsteller2: aufsteller('KAFFEE'), deckel, gully }),
};
