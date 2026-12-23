// Geparkte Autos der Stadtkarten: runde Karosserie aus Querschnitten, in der Nähe mit Glas, Innenraum, Spiegeln und Kennzeichen.
// Lange Seite entlang +Z, vorn = +Z. Die Kollision sind zwei Quader wie bisher: Wer sie ändert, ändert Deckung und Botwege.
import { alsStoff, GLAS, ROST, GUMMI } from './baukasten.js';
import { RAHMEN, WEISS } from './stadt.js';
import { start } from './stadtmoebel.js';
import { aufschrift } from './schilder.js';

const lack = (c) => alsStoff(c, 'lack');
const SILBER = lack(0x8b8f92), CHROM = alsStoff(0xb4b8b8, 'blank'), BRAND = alsStoff(0x33271f, 'stahl'), ROTLICHT = lack(0x8a1512), ORANGE = lack(0xb8661a), SCHILD = lack(0xc9c7bd), SITZ = [alsStoff(0x3a3836, 'tuch'), alsStoff(0x5b4a38, 'tuch'), alsStoff(0x2c3440, 'tuch')], TAFEL = alsStoff(0x232322, 'glatt'), LINSE = lack(0xd4d6d0);
const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const linie = (p, z) => { if (z <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (z <= p[i][0]) { const [a, u] = p[i - 1], [b, v] = p[i]; return u + (v - u) * (z - a) / (b - a || 1); } return p[p.length - 1][1]; };
let klar = null;
const glasStoff = (T) => klar ||= new T.MeshStandardMaterial({ color: 0x8fa39f, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0.1, depthWrite: false, side: T.DoubleSide });

/** Haut aus Querschnitten: schnitte = [{ z, p: [[x, y] …] }] von der Kante außen bis zur Mitte, wird gespiegelt; deckel schließt die Enden. */
function haut(T, schnitte, deckel = true) {
  const P = [], I = [], m = schnitte[0].p.length, breit = 2 * m - 1, n = schnitte.length;
  for (const { z, p } of schnitte) { for (let i = 0; i < m; i++) P.push(p[i][0], p[i][1], z); for (let i = m - 2; i >= 0; i--) P.push(-p[i][0], p[i][1], z); }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < breit - 1; k++) { const a = i * breit + k, b = a + breit; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const G = [g];
  if (deckel) for (const [r, s] of [[0, -1], [n - 1, 1]]) { const Q = [], o = r * breit; for (let k = 1; k < breit - 1; k++) for (const e of s > 0 ? [0, k + 1, k] : [0, k, k + 1]) Q.push(...P.slice((o + e) * 3, (o + e) * 3 + 3)); const d = new T.BufferGeometry(); d.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); d.computeVertexNormals(); if (d.attributes.normal.getZ(0) * s < 0) for (let i = 0; i < Q.length / 3; i++) d.attributes.normal.setXYZ(i, 0, 0, s); G.push(d); }
  return G;
}

/** Formen: haube = Gürtellinie, dach [Heckansatz, Dach hinten, Dach vorn, Fuß der Frontscheibe] ab Heck bzw. Front, kiel = Bodenfreiheit. */
const FORMEN = {
  limo: { haube: 0.92, bug: 0.72, heck: 0.9, dach: (h) => [-h + 0.72, -h + 1.4, h - 2.4, h - 1.42], rad: 0.33, tueren: 2 },
  suv: { haube: 1.04, bug: 0.86, heck: 1.02, dach: (h) => [-h + 0.12, -h + 0.42, h - 2.4, h - 1.5], rad: 0.37, tueren: 2 },
  klein: { haube: 0.94, bug: 0.76, heck: 0.94, dach: (h) => [-h + 0.1, -h + 0.5, h - 1.85, h - 0.95], rad: 0.29, tueren: 1 },
  pickup: { haube: 1.08, bug: 0.92, heck: 1.0, dach: (h) => [h - 3.35, h - 3.15, h - 2.3, h - 1.6], rad: 0.39, tueren: 1 },
  transporter: { haube: 1.16, bug: 0.86, heck: 1.16, dach: (h) => [-h + 0.06, -h + 0.14, h - 1.55, h - 0.72], rad: 0.35, tueren: 1 },
};
export function auto(ctx, { farbe, L = 4.8, B = 1.86, H = 1.45, form = 'limo', taxi = false, wrack = false, kasten = null }) {
  const K = start(ctx), { T, S, nah, fern } = K, h = L / 2, w = B / 2, O = FORMEN[form], F = wrack ? BRAND : farbe, [d0, d1, d2, d3] = O.dach(h), rad = O.rad, vr = h - (form === 'transporter' ? 0.78 : 0.86), hr = -h + (form === 'pickup' ? 1.15 : 0.92);
  const [k0, k1, k2] = kasten || [O.haube, (d0 + d1) / 2, (d2 + d3) / 2]; // feste Form
  K.nur(() => { K.kasten(-w, w, 0.15, k0, -h, h, F, 'nur'); K.kasten(-w + 0.12, w - 0.12, k0, H, k1, k2, F, 'nur'); });
  if (ctx.nurKollision) return K.fertig(wrack ? 'Autowrack' : taxi ? 'Taxi' : 'Auto', h);
  const ladung = form === 'pickup', oben = [[-h, O.heck - 0.12], [-h + 0.12, O.heck], [d0, O.haube], [d3 - 0.05, O.haube], [d3 + 0.12, O.haube - 0.02], [h - 0.32, O.bug + 0.06], [h - 0.1, O.bug - 0.03], [h, O.bug - 0.14]], R = rad + 0.065;
  const breite = (z) => w * (1 - 0.13 * glatt(h - 0.75, h, z) ** 1.5 - 0.09 * glatt(-h + 0.6, -h, z) ** 1.5), unten = (z) => { let y = 0.24 + 0.1 * glatt(h - 0.3, h, z) + 0.1 * glatt(-h + 0.3, -h, z); for (const c of [vr, hr]) { const d = Math.abs(z - c); if (d < R) y = Math.max(y, rad + Math.sqrt(R * R - d * d) - 0.01); } return y; };
  const schnitt = (z, ein = 0) => { const b = breite(z) - ein, o = linie(oben, z) - ein * 0.6, u = unten(z) + ein * 0.6, y = (v, i) => Math.min(o - (6 - i) * 0.004, Math.max(v, u + i * 0.012)); return { z, p: [[b - 0.07, u], [b - 0.012, y(u + 0.09, 1)], [b, y(0.56, 2)], [b - 0.012, y(o - 0.2, 3)], [b - 0.035, y(o - 0.075, 4)], [b - 0.085, y(o - 0.02, 5)], [b - 0.17, o], [b * 0.45, o + 0.014], [0, o + 0.02]] }; };
  const teil = (f, l) => { for (const g of l) S.add(f, g); };
  K.optik(() => {
    // Karosserie
    const zs = new Set([-h + 0.05, -h + 0.14, h - 0.05, h - 0.14, d0, d3]); for (const c of [vr, hr]) for (let i = 0, n = nah ? 10 : fern ? 2 : 4; i <= n; i++) zs.add(c + R * Math.cos(Math.PI * i / n) * 0.999); for (let z = -h + 0.3; z < h - 0.2; z += nah ? 0.3 : 0.9) zs.add(z); const Z = [...zs].sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 0.012);
    teil(F, haut(T, [schnitt(-h, 0.045), ...Z.map(z => schnitt(z)), schnitt(h, 0.045)])); K.kasten(-w + 0.16, w - 0.16, 0.2, 0.4, -h + 0.25, h - 0.25, RAHMEN);
    for (const c of [vr, hr]) for (const s of [-1, 1]) { K.kasten(Math.min(s * (w - 0.34), s * (w - 0.3)), Math.max(s * (w - 0.34), s * (w - 0.3)), 0.2, rad + R - 0.03, c - R, c + R, RAHMEN); // Radkasten
      const r = wrack ? rad * 0.74 : rad, x = s * (w - 0.125); if (nah && !wrack) { S.setz(GUMMI, new T.TorusGeometry(r - 0.075, 0.078, 10, 26), [x, r, c], [0, Math.PI / 2, 0], [1, 1, 1.3]); S.add(TAFEL, new T.CylinderGeometry(r * 0.72, r * 0.72, 0.1, 22).rotateZ(Math.PI / 2).translate(x + s * 0.02, r, c)); S.setz(SILBER, new T.TorusGeometry(r * 0.66, 0.018, 6, 24), [x + s * 0.085, r, c], [0, Math.PI / 2, 0]); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + 0.3; S.setz(SILBER, new T.BoxGeometry(0.03, 0.055, r * 0.62), [x + s * 0.078, r + Math.sin(a) * r * 0.34, c + Math.cos(a) * r * 0.34], [-a, 0, 0]); } S.add(SILBER, new T.CylinderGeometry(0.05, 0.06, 0.05, 12).rotateZ(Math.PI / 2).translate(x + s * 0.085, r, c)); }
      else { S.add(wrack ? ROST : GUMMI, new T.CylinderGeometry(r, r, 0.2, fern ? 8 : 14).rotateZ(Math.PI / 2).translate(x, r, c)); if (!fern && !wrack) S.add(SILBER, new T.CylinderGeometry(r * 0.64, r * 0.6, 0.02, 10).rotateZ(Math.PI / 2).translate(x + s * 0.11, r, c)); } }
    // Kabine: Glas rundum, Dach und Säulen lackiert
    const g0 = O.haube - 0.02, wk = w - 0.1, tum = form === 'transporter' ? 0.07 : 0.15, dachlinie = [[d0, g0 + 0.02], [d1, H - 0.05], [d1 + 0.25, H - 0.005], [(d1 + d2) / 2, H], [d2 - 0.2, H - 0.01], [d2, H - 0.05], [d3, g0 + 0.02]];
    const kab = (z, ein) => { const o = linie(dachlinie, z) - ein, t = Math.max(0.02, (o - g0) / (H - g0)), b = wk - ein - 0.03 * glatt(d2, d3, z), x = (v) => b - tum * v * t; return { z, p: [[b, g0], [x(0.45), g0 + (o - g0) * 0.45], [x(0.85), g0 + (o - g0) * 0.86], [x(1) - 0.05, o - 0.015], [b * 0.45, o + 0.012 * t], [0, o + 0.018 * t]] }; };
    const KZ = [d0, d0 + (d1 - d0) * 0.5, d1, d1 + 0.12, d1 + 0.25, (d1 + d2) / 2, d2 - 0.2, d2 - 0.1, d2, d2 + (d3 - d2) * 0.5, d3]; const blech = form === 'transporter' ? (z) => z < d2 - 0.35 : () => false;
    if (!wrack) { const G = haut(T, KZ.map(z => kab(z, 0.012)), false); if (nah) { const m = new T.Mesh(G[0], glasStoff(T)); m.userData.optik = true; m.castShadow = false; K.scheiben = m; } else teil(GLAS, G); }
    teil(F, haut(T, KZ.filter(z => z >= d1 && z <= d2).map(z => { const q = kab(z, 0); return { z, p: q.p.slice(2) }; }), false));
    const ecke = (z, s, v) => { const q = kab(z, 0).p; return [s * q[v][0], q[v][1], z]; }, saeule = (a, b, r) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), l = D.length(); S.add(F, new T.CylinderGeometry(r, r * 1.15, l, nah ? 7 : 4).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize())).translate(A.x, A.y, A.z)); };
    if (!fern) for (const s of [-1, 1]) { const rand = (z) => ecke(z, s, 2); saeule([s * (wk - 0.02), g0, d3 - 0.02], rand(d2), 0.032); saeule([s * (wk - 0.02), g0, d0 + 0.02], rand(d1), 0.045); if (O.tueren > 1 || form === 'klein') { const m = (d1 + d2) / 2 + (form === 'klein' ? -0.35 : -0.02); saeule([s * wk, g0, m], rand(m), 0.035); } if (O.tueren > 1) saeule([s * wk, g0, d1 + 0.12], rand(d1 + 0.18), 0.04); }
    if (form === 'transporter') { const q = [-h + 0.1, d2 - 0.35]; teil(F, haut(T, [q[0], q[0] + 0.12, q[1] - 0.1, q[1]].map(z => { const p = kab(Math.max(z, d1 + 0.25), -0.006).p; return { z, p }; }))); if (nah) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.kasten(s * (wk - 0.02) - 0.012, s * (wk - 0.02) + 0.012, 1.3 + i * 0.16, 1.32 + i * 0.16, q[0] + 0.4, q[1] - 0.3, F); }
    if (ladung) { K.kasten(-w + 0.17, w - 0.17, O.haube + 0.02, O.haube + 0.05, -h + 0.14, d0 - 0.08, TAFEL); for (const s of [-1, 1]) K.kasten(s * (w - 0.12) - 0.06, s * (w - 0.12) + 0.06, O.haube - 0.02, O.haube + 0.14, -h + 0.1, d0, F); K.kasten(-w + 0.1, w - 0.1, O.haube - 0.02, O.haube + 0.14, -h + 0.05, -h + 0.13, F); if (!fern) for (let i = 0; i < 3; i++) K.kasten(-0.5 + i * 0.05, 0.4 - i * 0.08, O.haube + 0.05 + i * 0.13, O.haube + 0.17 + i * 0.13, -h + 0.5 + i * 0.1, -h + 1.4, [ROST, SITZ[1], RAHMEN][i]); }
    if (fern) return;
    // Front und Heck
    const vb = breite(h - 0.06) - 0.05, hb = breite(-h + 0.06) - 0.05, yl = O.bug - 0.13, yr = O.heck - 0.2, X = wrack ? BRAND : null;
    K.kasten(-vb * 0.62, vb * 0.62, yl - 0.09, yl + 0.045, h - 0.06, h + 0.012, X || TAFEL); K.kasten(-vb - 0.01, vb + 0.01, 0.34, 0.48, h - 0.1, h + 0.07, X || (taxi || form === 'limo' ? CHROM : TAFEL)); K.kasten(-hb - 0.01, hb + 0.01, 0.36, 0.5, -h - 0.07, -h + 0.1, X || (taxi || form === 'limo' ? CHROM : TAFEL));
    for (const s of [-1, 1]) {
      if (!wrack) { S.setz(LINSE, new T.SphereGeometry(1, nah ? 14 : 7, nah ? 9 : 5), [s * (vb - 0.13), yl - 0.01, h - 0.045], [0, s * 0.25, 0], [0.155, 0.08, 0.075]); K.kasten(s * (vb - 0.02) - 0.03, s * (vb - 0.02) + 0.05, yl - 0.05, yl + 0.03, h - 0.16, h - 0.07, ORANGE); K.kasten(s * (hb - 0.12) - 0.13, s * (hb - 0.12) + 0.13, yr - 0.02, yr + 0.11, -h - 0.006, -h + 0.05, ROTLICHT); K.kasten(s * (hb - 0.12) - 0.05, s * (hb - 0.12) + 0.05, yr - 0.02, yr + 0.03, -h - 0.012, -h + 0.05, LINSE); }
      S.setz(F, new T.SphereGeometry(1, nah ? 12 : 6, nah ? 8 : 4), [s * (w + 0.07), O.haube + 0.07, d3 - 0.36], [0, 0, 0], [0.11, 0.075, 0.06]); if (nah && !wrack) K.kasten(s * (w + 0.07) - 0.08, s * (w + 0.07) + 0.08, O.haube + 0.02, O.haube + 0.12, d3 - 0.425, d3 - 0.415, CHROM);
    }
    if (!nah) { if (taxi) K.kasten(-0.32, 0.32, H, H + 0.17, -0.2, -0.02, WEISS); return; }
    for (let i = 0; i < 4; i++) K.kasten(-vb * 0.6, vb * 0.6, yl - 0.075 + i * 0.03, yl - 0.063 + i * 0.03, h + 0.008, h + 0.02, X || CHROM); K.kasten(-0.27, 0.27, 0.355, 0.465, h + 0.068, h + 0.08, X || SCHILD); K.kasten(-0.27, 0.27, yr - 0.03, yr + 0.08, -h - 0.02, -h - 0.004, X || SCHILD); S.add(RAHMEN, new T.CylinderGeometry(0.03, 0.03, 0.16, 8).rotateX(Math.PI / 2).translate(w * 0.5, 0.28, -h - 0.02));
    // Türfugen, Griffe, Zierleiste, Schweller
    const tz = O.tueren > 1 ? [d3 - 0.22, (d1 + d2) / 2 - 0.02, hr + R + 0.04] : [d3 - 0.16, Math.max(hr + R + 0.06, d3 - 1.45)];
    for (const s of [-1, 1]) { const x = (z, y) => s * (breite(z) - (y > O.haube - 0.12 ? 0.03 : 0.004)); tz.forEach((z, i) => { K.kasten(x(z) - 0.007, x(z) + 0.007, Math.max(0.34, unten(z) + 0.05), O.haube - 0.09, z - 0.006, z + 0.006, TAFEL); if (i < tz.length - 1) { const q = tz[i + 1] + 0.16; K.kasten(x(q) - 0.02, x(q) + 0.022, O.haube - 0.2, O.haube - 0.165, q - 0.08, q + 0.08, X || CHROM); } }); if (!wrack) K.kasten(s * w - 0.012, s * w + 0.012, 0.52, 0.56, hr + R + 0.03, vr - R - 0.03, TAFEL); K.kasten(s * (w - 0.03) - 0.03, s * (w - 0.03) + 0.03, 0.22, 0.3, hr + R, vr - R, TAFEL); }
    if (!ladung) { K.kasten(-0.5, 0.5, O.haube + 0.018, O.haube + 0.024, d3 + 0.14, d3 + 0.15, TAFEL); } for (const x of [-0.5, 0.12]) S.setz(TAFEL, new T.BoxGeometry(0.52, 0.012, 0.016), [x + 0.2, O.haube + 0.045, d3 - 0.02], [0, 0.1, 0.03]); S.setz(TAFEL, new T.CylinderGeometry(0.004, 0.006, 0.7, 4), [-w + 0.24, O.haube + 0.33, d3 + 0.1], [-0.15, 0, 0]);
    // Innenraum
    const s0 = SITZ[Math.floor(K.z() * 3)], sy = O.haube - 0.52, bank = O.tueren > 1 || form === 'klein'; K.kasten(-w + 0.16, w - 0.16, O.haube + 0.022, O.haube + 0.03, bank || ladung ? d3 - 0.42 : d3 - 0.42, d3 - 0.02, TAFEL);
    if (!wrack) { const vs = d3 - 1.12; for (const s of [-1, 1]) { S.setz(s0, new T.BoxGeometry(0.46, 0.62, 0.13), [s * 0.37, O.haube + 0.05, vs - 0.18], [-0.18, 0, 0]); S.setz(s0, new T.BoxGeometry(0.26, 0.17, 0.09), [s * 0.37, O.haube + 0.44, vs - 0.27], [-0.18, 0, 0]); } if (bank) S.setz(s0, new T.BoxGeometry(1.2, 0.5, 0.13), [0, O.haube + 0.04, Math.max(d1 + 0.1, hr - 0.1)], [-0.2, 0, 0]);
      S.setz(TAFEL, new T.TorusGeometry(0.18, 0.018, 7, 20), [0.37, O.haube + 0.07, d3 - 0.56], [0.45, 0, 0]); K.kasten(-0.12, 0.12, H - 0.16, H - 0.09, d2 + 0.02, d2 + 0.04, TAFEL); }
    if (wrack) { K.kasten(-w + 0.2, w - 0.2, O.haube - 0.3, O.haube + 0.03, d0 + 0.2, d3 - 0.2, RAHMEN); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.setz(ROST, new T.BoxGeometry(0.4, 0.03, 0.03), [s * 0.37, O.haube + 0.08 + i * 0.1, d3 - 1.3 - i * 0.03], [0, 0, 0]); S.setz(BRAND, new T.BoxGeometry(B - 0.3, 0.03, 1.05), [0, O.haube + 0.32, h - 0.85], [0.62, 0, 0.05]); }
    if (taxi) { K.kasten(-0.32, 0.32, H, H + 0.17, -0.2, -0.02, WEISS); K.kasten(-0.34, 0.34, H, H + 0.03, -0.22, 0, TAFEL); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) K.kasten(s * w - 0.013, s * w + 0.013, 0.64 + (i % 2) * 0.05, 0.69 + (i % 2) * 0.05, -0.9 + i * 0.12, -0.78 + i * 0.12, TAFEL); }
  });
  const g = K.fertig(wrack ? 'Autowrack' : taxi ? 'Taxi' : 'Auto', h); if (K.scheiben) g.add(K.scheiben);
  if (nah && !wrack) { const t = 'EH ' + 'KTWBNS'[Math.floor(K.z() * 6)] + ' ' + (100 + Math.floor(K.z() * 899)), v = aufschrift(ctx, t, 0.48, 0.09, [0, 0.41, h + 0.082], { farbe: '#1b1c1e' }), r = aufschrift(ctx, t, 0.48, 0.09, [0, O.heck - 0.175, -h - 0.022], { ry: Math.PI, farbe: '#1b1c1e' }); for (const m of [v, r]) if (m) g.add(m); if (taxi) for (const [z, ry] of [[-0.018, 0], [-0.202, Math.PI]]) { const m = aufschrift(ctx, 'TAXI', 0.5, 0.13, [0, H + 0.095, z], { ry, farbe: '#1b1c1e' }); if (m) g.add(m); } }
  return g;
}
const alt = (haube, d) => (h) => [haube, ...d(h)], LIMO = alt(0.88, (h) => [-h + 1.05, h - 1.9]), SUV = alt(1.02, (h) => [-h + 0.285, h - 1.975]), BULLI = alt(1.15, (h) => [-h + 0.15, h - 1.525]);
const wagen = (o, kasten) => (c) => auto(c, { ...o, kasten: kasten?.((o.L ?? 4.8) / 2) });
/** Kürzel → Baufunktion. */
export const AUTOS = {
  limo: wagen({ farbe: lack(0x1c1d20) }, LIMO), limo2: wagen({ farbe: SILBER, L: 4.6 }, LIMO), kombi: wagen({ farbe: lack(0x27405c), form: 'suv', H: 1.72, B: 1.94 }, SUV), kombi2: wagen({ farbe: lack(0x6e1f1c), form: 'suv', H: 1.62, L: 4.4 }, SUV),
  taxi: wagen({ farbe: lack(0xc99a1e), taxi: true, L: 5.1, B: 1.92, H: 1.5 }, LIMO), transporter: wagen({ farbe: lack(0xa39c88), form: 'transporter', L: 5.6, B: 2.05, H: 2.35 }, BULLI), wrack: wagen({ farbe: BRAND, wrack: true, H: 1.38 }, LIMO),
  klein: wagen({ farbe: lack(0x7d8f6a), form: 'klein', L: 3.75, B: 1.68, H: 1.46 }), klein2: wagen({ farbe: lack(0xb7ad92), form: 'klein', L: 3.75, B: 1.68, H: 1.46 }), pickup: wagen({ farbe: lack(0x4a5f63), form: 'pickup', L: 5.3, B: 1.95, H: 1.82 }), limo3: wagen({ farbe: lack(0x3d2f45), L: 4.9, H: 1.42 }, LIMO),
};
