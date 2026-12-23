// Dinge zum Benutzen und Kaputtschießen am Straßenrand: Getränkeautomat, Radio, dazu die beschädigten Fassungen (userData.kaputt, game/zerstoerung.js).
// fn(ctx) → Group wie in stadtmoebel.js, Vorderseite +Z. userData.geraete: siehe world/geraete.js. Eigenes Design, erfundene Marken.
import { start } from './stadtmoebel.js';
import { alsStoff } from './baukasten.js';
import { STAHL, RAHMEN, WEISS } from './stadt.js';
import { stoff, platte } from './neon.js';

const lack = (c) => alsStoff(c, 'lack'), LATTE = alsStoff(0x7a5f45, 'holz'), DUNKEL = lack(0x24282a), CHROM = alsStoff(0xb0b4b4, 'blank'), SCHERBE = alsStoff(0xc2d2d0, 'lack'), PAPIER = alsStoff(0xb9b4a5, 'glatt'), TUCH = [alsStoff(0x2f5a55, 'tuch'), alsStoff(0xc7bea6, 'tuch')];
const OBST = [0xa8421f, 0xb98a1f, 0x5c7a2c, 0x7c1f24, 0xb0632a].map(lack), DOSEN = ['#d8453a', '#3f8fd0', '#e0a52c', '#4fa35a', '#c9d2d4', '#9a55b0'], geht = (ctx) => !ctx.nurKollision && typeof document !== 'undefined';
export const SORTEN = [['NORDQUELL', 0x1f4f7c, '#8fd4ff'], ['ROTE BRAUSE', 0x8c2a24, '#ffd0a0']]; // Name, Gehäuse, Leuchtfarbe

/** Scherben auf dem Boden: flache Splitter um den Ursprung. */
function scherben(K, n, x0, x1, z0, z1, y = 0.004) { if (K.fern) return; for (let i = 0; i < (K.nah ? n : n >> 2); i++) { const r = 0.03 + K.z() * 0.07; K.S.setz(SCHERBE, new K.T.CylinderGeometry(r, r, 0.006, 3), [x0 + K.z() * (x1 - x0), y + i * 0.0002, z0 + K.z() * (z1 - z0)], [0, K.z() * 6.3, 0], [1, 1, 0.5 + K.z() * 0.7]); } }

function front(g, w, h, [name, , licht]) {
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#f4fbff'); v.addColorStop(1, '#b9d3dc'); g.fillStyle = v; g.fillRect(0, 0, w, h); g.fillStyle = licht; g.fillRect(0, 0, w, h * 0.13);
  g.fillStyle = '#12202b'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = h * 0.08; g.font = `bold ${px}px Arial, sans-serif`; px *= Math.min(1, w * 0.88 / g.measureText(name).width); g.font = `bold ${px}px Arial, sans-serif`; g.fillText(name, w / 2, h * 0.068);
  for (let r = 0; r < 5; r++) { const y = h * (0.2 + r * 0.16); g.fillStyle = '#5b7078'; g.fillRect(w * 0.03, y + h * 0.112, w * 0.94, h * 0.012); for (let i = 0; i < 7; i++) { const x = w * (0.09 + i * 0.137), b = w * 0.095, f = DOSEN[(i * 2 + r * 3) % 6]; g.fillStyle = f; g.fillRect(x - b / 2, y, b, h * 0.108); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - b * 0.32, y, b * 0.16, h * 0.108); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + b * 0.26, y, b * 0.24, h * 0.108); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - b * 0.5, y + h * 0.038, b, h * 0.03); } }
}
/** Getränkeautomat, 1 m breit, Rücken an der Wand. */
const getraenke = (nr, kaputt) => (ctx) => {
  const K = start(ctx), S = SORTEN[nr], F = lack(S[1]); K.nur(() => K.kasten(-0.5, 0.5, 0, 1.95, -0.38, 0.38, F));
  K.optik(() => {
    K.kasten(-0.5, 0.5, 0.08, 1.95, -0.38, 0.33, F); K.kasten(-0.46, 0.46, 0, 0.08, -0.34, 0.3, DUNKEL); if (K.fern) { K.kasten(-0.44, 0.24, 0.55, 1.88, 0.33, 0.35, kaputt ? DUNKEL : WEISS); return; }
    for (const [x0, x1, y0, y1] of [[-0.5, -0.44, 0.08, 1.95], [0.24, 0.5, 0.08, 1.95], [-0.44, 0.24, 0.08, 0.55], [-0.44, 0.24, 1.88, 1.95]]) K.kasten(x0, x1, y0, y1, 0.33, 0.38, F);
    K.kasten(-0.34, 0.14, 0.22, 0.42, 0.378, 0.384, DUNKEL); K.kasten(-0.36, 0.16, 0.42, 0.45, 0.37, 0.4, CHROM); K.kasten(0.29, 0.45, 0.95, 1.5, 0.378, 0.386, CHROM); K.kasten(0.31, 0.43, 1.36, 1.46, 0.386, 0.39, DUNKEL);
    if (K.nah) { for (let i = 0; i < 6; i++) K.kasten(0.32 + i % 3 * 0.04, 0.345 + i % 3 * 0.04, 1.2 + (i > 2) * 0.05, 1.23 + (i > 2) * 0.05, 0.386, 0.394, WEISS); K.kasten(0.35, 0.39, 1.06, 1.12, 0.386, 0.392, DUNKEL); for (const y of [0.12, 1.91]) for (const x of [-0.47, 0.47]) K.kasten(x - 0.012, x + 0.012, y - 0.012, y + 0.012, 0.38, 0.385, CHROM); }
    if (!kaputt) return; K.kasten(-0.44, 0.24, 0.55, 1.88, 0.331, 0.334, DUNKEL); for (let r = 0; r < 5; r++) { const y = 0.62 + r * 0.24; K.kasten(-0.44, 0.24, y, y + 0.012, 0.334, 0.36, CHROM); if (K.nah) for (let i = 0; i < 6; i++) if (K.z() < 0.4) K.S.setz(OBST[Math.floor(K.z() * 5)], new K.T.CylinderGeometry(0.03, 0.03, 0.12, 10), [-0.38 + i * 0.11, y + 0.042, 0.35], [0, 0, K.z() < 0.5 ? 0 : 1.57]); }
    for (const [x, y, w, r] of [[-0.42, 0.62, 0.16, 0.3], [0.21, 0.6, 0.14, 2], [-0.41, 1.82, 0.15, 4], [0.2, 1.8, 0.18, 1.1], [-0.1, 0.57, 0.12, 0]]) K.S.setz(SCHERBE, new K.T.CylinderGeometry(w, w, 0.006, 3).rotateY(r), [x, y, 0.368], [Math.PI / 2, 0, 0]); scherben(K, 34, -0.6, 0.4, 0.4, 1.1); for (let i = 0; i < 4; i++) K.S.setz(OBST[i], new K.T.CylinderGeometry(0.032, 0.032, 0.12, 10), [-0.5 + i * 0.3, 0.032, 0.6 + K.z() * 0.5], [Math.PI / 2, 0, K.z() * 3]);
  });
  K.fertig('Getränkeautomat', 0.65, { klein: true, ...(kaputt ? {} : { kaputt: 'getraenke' + (nr + 1) + 'k', haelt: 4 }), geraete: [{ art: 'automat', x: 0, y: 1.2, z: 0.42, rot: 0 }] });
  if (geht(ctx) && !kaputt && !K.fern) platte(K, stoff(K.T, 'automat' + nr, 256, 502, (g, w, h) => front(g, w, h, S), { hell: 1.15 }), 0.68, 1.33, -0.1, 1.215, 0.345); return K.g;
};
/** Kofferradio auf einer Holzkiste. */
function radio(ctx) {
  const K = start(ctx), { S, T } = K, ROT = lack(0x8c2f2a), CREME = lack(0xc9bf9f); K.nur(() => K.kasten(-0.3, 0.3, 0, 0.52, -0.22, 0.22, LATTE));
  K.optik(() => {
    for (let i = 0; i < 4; i++) for (const q of [-0.2, 0.2]) K.kasten(-0.3, 0.3, 0.02 + i * 0.13, 0.13 + i * 0.13, q - 0.012, q + 0.012, LATTE); for (const x of [-0.29, 0.29]) K.kasten(x - 0.012, x + 0.012, 0, 0.52, -0.2, 0.2, LATTE); K.kasten(-0.31, 0.31, 0.51, 0.53, -0.22, 0.22, LATTE);
    K.kasten(-0.21, 0.21, 0.54, 0.8, -0.07, 0.07, ROT); if (K.fern) return; K.kasten(-0.19, 0.05, 0.56, 0.78, 0.068, 0.076, CREME); K.kasten(0.07, 0.19, 0.7, 0.77, 0.068, 0.076, DUNKEL); if (!K.nah) return;
    for (let i = 0; i < 8; i++) K.kasten(-0.175, 0.035, 0.575 + i * 0.024, 0.587 + i * 0.024, 0.076, 0.08, DUNKEL); for (const x of [0.1, 0.16]) S.setz(CHROM, new T.CylinderGeometry(0.02, 0.02, 0.02, 14), [x, 0.62, 0.08], [Math.PI / 2, 0, 0]);
    for (const x of [-0.16, 0.16]) K.kasten(x - 0.008, x + 0.008, 0.8, 0.86, -0.01, 0.01, CHROM); K.kasten(-0.168, 0.168, 0.855, 0.875, -0.014, 0.014, DUNKEL); S.setz(CHROM, new T.CylinderGeometry(0.003, 0.004, 0.55, 5), [0.24, 1.04, -0.04], [0, 0, -0.22]);
  });
  return K.fertig('Radio', 0.4, { klein: true, geraete: [{ art: 'radio', x: 0, y: 0.68, z: 0.1, rot: 0 }] });
}
/** Zerschossene Obstauslage: Kisten umgekippt, Markise abgerissen, Obst auf dem Gehweg. Feste Form wie „auslage“. */
function auslageK(ctx) {
  const K = start(ctx), { S, T } = K, z = K.z; K.nur(() => K.kasten(-1.3, 1.3, 0, 0.85, 0.1, 0.95, LATTE));
  K.optik(() => {
    for (const [x, y, q, a, b, c] of [[-0.95, 0.3, 0.5, 0.5, 0.2, 0.25], [-0.3, 0.52, 0.42, 0.28, -0.1, -0.12], [0.4, 0.2, 0.62, 0.1, 0.4, 0.5], [0.95, 0.5, 0.45, 0.35, 0.1, -0.35]]) { S.setz(LATTE, new T.BoxGeometry(0.6, 0.03, 0.42), [x, y, q], [a, b, c]); for (const s of [-1, 1]) S.setz(LATTE, new T.BoxGeometry(0.6, 0.14, 0.02), [x, y + 0.06, q + s * 0.2], [a, b, c]); }
    for (let i = 0; i < 5; i++) S.setz(LATTE, new T.BoxGeometry(0.5 + z() * 0.5, 0.02, 0.09), [-1 + i * 0.5, 0.12 + z() * 0.3, 0.35 + z() * 0.4], [z(), z() * 3, z() * 0.8]); for (const x of [-1.25, 1.25]) K.kasten(x - 0.03, x + 0.03, 0, 0.62, 0.11, 0.17, LATTE);
    for (let i = 0; i < 8; i++) S.setz(TUCH[i % 2], new T.BoxGeometry(0.36, 0.02, 1.35), [-1.26 + i * 0.36, 2.0 - i * 0.12 + (i % 3) * 0.03, 0.36 + i * 0.02], [1.1 + (i % 2) * 0.05, 0, -0.32]); S.setz(STAHL, new T.CylinderGeometry(0.014, 0.014, 1.3, 6), [-1.4, 2.0, 0.4], [0.7, 0, 0]);
    if (K.fern) return; for (let i = 0; i < (K.nah ? 46 : 14); i++) S.setz(OBST[Math.floor(z() * 5)], new T.SphereGeometry(0.05, K.nah ? 8 : 5, K.nah ? 6 : 4), [(z() - 0.5) * 3.2, z() < 0.7 ? 0.05 : 0.3 + z() * 0.3, 0.2 + z() * 1.5], [0, 0, 0]);
  });
  return K.fertig('Zerstörte Auslage', 1.7, { klein: true });
}
/** Zerschossener Zeitungskiosk: Regale leer, Bretter hängen, Papier auf dem Boden. Feste Form wie „kiosk“. */
function kioskK(ctx) {
  const K = start(ctx), { S, T } = K, F = alsStoff(0x3d5a48, 'anstrich'), z = K.z; S.innen = [1.2, 0.8, 0, 2.4];
  for (const k of [[-1.4, 1.4, 0, 1.05, 0.85, 0.95], [-1.4, 1.4, 0, 2.5, -0.95, -0.88], [-1.4, -1.33, 0, 2.5, -0.88, 0.95], [1.33, 1.4, 0, 2.5, 0.2, 0.95], [-1.55, 1.55, 2.5, 2.62, -1.1, 1.35]]) K.kasten(...k, F); K.nur(() => K.kasten(-1.4, 1.4, 1.05, 1.1, 0.6, 1.2, STAHL));
  K.optik(() => {
    S.setz(STAHL, new T.BoxGeometry(1.5, 0.05, 0.6), [-0.62, 0.98, 0.95], [0.25, 0, 0.12]); S.setz(STAHL, new T.BoxGeometry(1.25, 0.05, 0.6), [0.78, 1.0, 0.93], [-0.1, 0.05, -0.1]); if (K.fern) return;
    for (const [x, y, q, a, b, c] of [[-0.9, 1.9, 1.0, 0.1, 0, 0.5], [0.7, 2.1, 1.05, -0.1, 0.1, -0.35], [0.1, 0.12, 1.5, 1.5, 0.3, 0.2], [-1.1, 0.06, 1.35, 1.55, 1, 0]]) S.setz(F, new T.BoxGeometry(0.16, 1.1, 0.025), [x, y, q], [a, b, c]);
    for (let j = 0; j < 3; j++) S.setz(LATTE, new T.BoxGeometry(2.4, 0.02, 0.2), [0, 0.88 + j * 0.45, -0.78], [0, 0, j === 1 ? 0.12 : 0]);
    for (let i = 0; i < (K.nah ? 36 : 10); i++) { const d = i < 9; S.setz(i % 4 ? PAPIER : OBST[i % 5], new T.BoxGeometry(0.21, 0.004, 0.3), [(z() - 0.5) * 3.2, d ? 1.09 : 0.004 + i * 0.0004, d ? 0.95 : 1.1 + z() * 1.1], [0, z() * 6, 0]); }
  });
  return K.fertig('Zerstörter Kiosk', 1.8);
}
/** Wartehäuschen ohne Glas: Reste im Rahmen, Scherben davor. Feste Form wie „wartehaus“. */
export function wartehausK(ctx, bau) {
  const g = bau(ctx, true), K = start(ctx); K.optik(() => { if (K.fern) return; for (let i = 0; i < 16; i++) { const oben = i % 2, r = 0.07 + K.z() ** 2 * 0.2, x = -1.7 + i * 0.21; K.S.setz(SCHERBE, new K.T.CylinderGeometry(r, r, 0.008, 3).rotateY(K.z() * 6), [x, oben ? 2.17 : 0.2, -0.595], [Math.PI / 2, 0, 0]); } scherben(K, 60, -1.7, 1.6, -1.1, -0.1); });
  K.fertig('', 0); for (const o of [...K.g.children]) g.add(o); g.userData = { name: 'Zerstörtes Wartehäuschen', footprint: 1.9 }; return g;
}
export const GERAETE = { getraenke1: getraenke(0), getraenke2: getraenke(1), getraenke1k: getraenke(0, true), getraenke2k: getraenke(1, true), radio, auslagek: auslageK, kioskk: kioskK };
