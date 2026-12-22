// Behandschuhte Hände der Ego-Ansicht. Die Form entsteht aus einer Abstandsfunktion (Handrücken, Ballen, Finger mit
// drei Gliedern, Knöchelschutz, Bund), wird einmal als glattes Netz berechnet und mit 17 Knochen verformt.
// Ruheraum der rechten Hand: Handgelenk im Ursprung, Finger nach -Z, Handrücken +Y, Daumen -X. Links = gespiegelt.
import * as THREE from 'three';
import { TEX_GLSL } from '../world/detail.js';
import { toon } from '../world/materials.js';
import { texUniforms, ebene } from '../render/texturen.js';

const { max, min, sqrt, abs, hypot, sin, PI } = Math;
const klemm = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const stufe = (a, b, v) => { const x = klemm((v - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------- Maße (Meter) ----------
// Finger: Grundgelenk, Spreizung in Ruhe, Längen der drei Glieder, Radien an den vier Enden
const FINGER = [
  { o: [-0.0315, 0.001, -0.0905], spreiz: 0.14, l: [0.045, 0.027, 0.0205], r: [0.0112, 0.0106, 0.0099, 0.0086] },
  { o: [-0.0095, 0.003, -0.0955], spreiz: 0.03, l: [0.049, 0.031, 0.0215], r: [0.0115, 0.0108, 0.0100, 0.0087] },
  { o: [0.0125, 0.001, -0.0905], spreiz: -0.08, l: [0.045, 0.029, 0.0215], r: [0.0110, 0.0103, 0.0096, 0.0084] },
  { o: [0.0325, -0.003, -0.0815], spreiz: -0.2, l: [0.036, 0.0215, 0.0195], r: [0.0100, 0.0093, 0.0087, 0.0077] },
];
const DAUMEN = { o: [-0.021, -0.007, -0.018], d: [-0.66, -0.27, -0.70], n: [-0.62, 0.74, 0.2], l: [0.046, 0.034, 0.0255], r: [0.0155, 0.0128, 0.0114, 0.0092] };
const RUHE = [0.24, 0.62, 0.34], RUHE_D = [0, 0.2, 0.3]; // Beugung, in der das Netz entsteht (halb gekrümmt: kaum Verzerrung beim Greifen)
export const WINKEL = 20; // je Finger [Spreizung, Grund-, Mittel-, Endgelenk], zuletzt der Daumen

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
/** Drehung aus Fingerrichtung (-Z) und Richtung der Handfläche (-Y). */
export function richtung(finger, flaeche, ziel = new THREE.Quaternion()) {
  _z.fromArray(finger).negate().normalize(); _y.fromArray(flaeche).negate(); _y.addScaledVector(_z, -_y.dot(_z)).normalize(); _x.crossVectors(_y, _z);
  return ziel.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const DAUMEN_Q = richtung(DAUMEN.d, DAUMEN.n.map(v => -v));

/** Knochengerüst als lose Gruppe (nicht in der Szene): 0 Hand, 1 Arm, 2–13 Finger, 14–16 Daumen. */
function geruest(s) {
  const k = [new THREE.Bone(), new THREE.Bone()]; k[0].add(k[1]);
  for (const f of [...FINGER, DAUMEN]) for (let j = 0; j < 3; j++) {
    const b = new THREE.Bone(); if (j) b.position.set(0, 0, -f.l[j - 1]); else b.position.set(f.o[0] * s, f.o[1], f.o[2]);
    (j ? k[k.length - 1] : k[0]).add(b); k.push(b);
  }
  return k;
}
function beuge(k, w, s) {
  for (let i = 0; i < 4; i++) {
    const b = 2 + i * 3, o = i * 4;
    k[b].quaternion.setFromEuler(_e.set(-w[o + 1], w[o] * s, 0, 'YXZ')); k[b + 1].rotation.set(-w[o + 2], 0, 0); k[b + 2].rotation.set(-w[o + 3], 0, 0);
  }
  _q.setFromEuler(_e.set(-w[17], w[16], 0, 'YXZ')); k[14].quaternion.copy(DAUMEN_Q).multiply(_q);
  if (s < 0) { const q = k[14].quaternion; q.set(q.x, -q.y, -q.z, q.w); }
  k[15].rotation.set(-w[18], 0, 0); k[16].rotation.set(-w[19], 0, 0);
}
const ruhewinkel = () => { const w = new Float32Array(WINKEL); FINGER.forEach((f, i) => w.set([f.spreiz, ...RUHE], i * 4)); w.set([0, ...RUHE_D], 16); return w; };

// ---------- Form ----------
let form = null;
function baueForm() {
  const k = geruest(1); beuge(k, ruhewinkel(), 1); k[0].updateMatrixWorld(true);
  // Kapseln je Finger im Ruheraum: [ax,ay,az, bx,by,bz, ra, rb]
  const ketten = [...FINGER, DAUMEN].map((f, i) => f.l.map((l, j) => {
    const m = k[2 + i * 3 + j].matrixWorld, a = new THREE.Vector3().setFromMatrixPosition(m), b = new THREE.Vector3(0, 0, -(l - (j === 2 ? f.r[3] : 0))).applyMatrix4(m);
    return [a.x, a.y, a.z, b.x, b.y, b.z, f.r[j], f.r[j + 1]];
  }));
  const inv = k.map(b => b.matrixWorld.clone().invert());
  const kaps = (c, x, y, z) => {
    const bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2], px = x - c[0], py = y - c[1], pz = z - c[2];
    const h = klemm((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    return hypot(px - bx * h, py - by * h, pz - bz * h) - (c[6] + (c[7] - c[6]) * h);
  };
  const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, l = sqrt(a * a + b * b + c * c); return (l - 1) * min(rx, ry, rz) * (l < 1 ? 1 : 0.55 + 0.45 / l); };
  const weich = (a, b, r) => { const h = max(r - abs(a - b), 0) / r; return min(a, b) - h * h * r * 0.25; };
  // Mittelhandknochen und Ballen
  const mittel = FINGER.map((f, i) => [(-0.013 + i * 0.0087), 0, -0.008, f.o[0] * 0.98, f.o[1] - 0.0005, f.o[2] + 0.004, 0.0165, 0.0128 - i * 0.0006]);
  const klein = [0.021, -0.005, -0.012, 0.030, -0.005, -0.066, 0.0155, 0.0125], gross = [-0.017, -0.008, -0.018, -0.037, -0.0135, -0.056, 0.0165, 0.0135];
  const finger = (i, x, y, z) => {
    const c = ketten[i]; let d = weich(weich(kaps(c[0], x, y, z), kaps(c[1], x, y, z), 0.004), kaps(c[2], x, y, z), 0.004);
    return d;
  };
  const handflaeche = (x, y, z) => {
    let d = 1; for (const m of mittel) d = weich(d, kaps(m, x, y, z), 0.014);
    d = weich(d, kaps(klein, x, y, z), 0.014); d = weich(d, kaps(gross, x, y, z), 0.018);
    // Mulde der Handfläche
    const mu = ell(x, y, z, -0.002, -0.027, -0.052, 0.02, 0.013, 0.03); return max(d, -weich(mu, -d - 0.004, 0.012) * 0.6);
  };
  const bund = (x, y, z) => { // Bund mit Klettriegel
    const a = Math.atan2(y, x), e = 1 / sqrt((Math.cos(a) / 0.0315) ** 2 + (Math.sin(a) / 0.0245) ** 2), w = 0.0012 * Math.sin(z * 520 + Math.sin(a * 3) * 1.2) * stufe(0.03, 0.04, z);
    const riegel = 0.0022 * stufe(0.012, 0.0135, z) * stufe(0.034, 0.0325, z), saum = 0.0016 * stufe(0.053, 0.055, z);
    return max((hypot(x, y) - e - stufe(0.0, 0.06, z) * 0.005 - w - riegel - saum) * 0.85, z - 0.06, -0.012 - z);
  };
  // Knöchelschutz: gewölbte Kappen auf den Grundgelenken mit Steg, kleine Polster auf den Grundgliedern
  const schutz = (x, y, z) => {
    let d = 1; for (let i = 0; i < 4; i++) { const o = FINGER[i].o; const u = abs(x - o[0]) / (0.0118 - i * 0.0006), v = (y - o[1] - 0.0066 - 0.10 * (z - o[2])) / 0.0082, w = abs(z - o[2] - 0.004) / 0.0165, l = (u ** 3.4 + abs(v) ** 2.6 + w ** 3.4) ** 0.3; d = weich(d, (l - 1) * 0.0082 * (l < 1 ? 1 : 0.6 + 0.4 / l), 0.0035); }
    // Steg hinter den Kappen, Lüftungsrillen
    d = weich(d, max(abs(z + 0.0785 + abs(x) * 0.12) - 0.0035, abs(y - 0.0118 + x * x * 6) - 0.0022, abs(x) - 0.034) , 0.003);
    return d + 0.0007 * stufe(0.35, 0.95, Math.sin(z * 1250)) * stufe(0.0085, 0.0115, y);
  };
  const polster = (i, x, y, z) => { const c = ketten[i][0], m = inv[2 + i * 3].elements; const lx = m[0] * x + m[4] * y + m[8] * z + m[12], ly = m[1] * x + m[5] * y + m[9] * z + m[13], lz = m[2] * x + m[6] * y + m[10] * z + m[14];
    let d = 1; for (let n = 0; n < 3; n++) d = min(d, ell(lx, ly, lz, 0, c[6] * 0.90, -0.0195 - n * 0.0066, c[6] * 0.70, 0.0026, 0.0036)); return d; };
  const sdf = (x, y, z) => {
    let d = handflaeche(x, y, z); d = weich(d, bund(x, y, z), 0.008); let r = 1;
    if (z < -0.035 || x < -0.02) { const f = d; for (let i = 0; i < 5; i++) r = min(r, weich(f, finger(i, x, y, z), i === 4 ? 0.016 : 0.007)); d = min(d, r); }
    if (y > 0 && z < -0.05) { d = min(d, schutz(x, y, z)); }
    if (z < -0.08) for (let i = 0; i < 4; i++) if (abs(x - FINGER[i].o[0]) < 0.03) d = min(d, polster(i, x, y, z));
    return d;
  };

  // Netz (Surface Nets) mit grober Vorprüfung, damit nur Zellen nahe der Oberfläche gerechnet werden
  const H = 0.0019, B = 6, lo = [-0.098, -0.092, -0.182], nx = 78, ny = 66, nz = 132, S = nx * ny, F = new Float32Array(S * nz).fill(1);
  for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
    const m = (B - 1) / 2; if (abs(sdf(lo[0] + (a + m) * H, lo[1] + (b + m) * H, lo[2] + (c + m) * H)) > H * B * 1.25) { // sicher außen oder innen
      const v = sdf(lo[0] + (a + m) * H, lo[1] + (b + m) * H, lo[2] + (c + m) * H) > 0 ? 1 : -1; if (v < 0) for (let k = c; k < min(nz, c + B); k++) for (let j = b; j < min(ny, b + B); j++) for (let i = a; i < min(nx, a + B); i++) F[i + j * nx + k * S] = -1; continue; }
    for (let k = c; k < min(nz, c + B); k++) for (let j = b; j < min(ny, b + B); j++) for (let i = a; i < min(nx, a + B); i++) F[i + j * nx + k * S] = sdf(lo[0] + i * H, lo[1] + j * H, lo[2] + k * H);
  }
  const P = [], I = [], id = new Int32Array(S * nz).fill(-1), n = [0, 0, 0];
  const grad = (x, y, z) => { const e = 0.0005; n[0] = sdf(x + e, y, z) - sdf(x - e, y, z); n[1] = sdf(x, y + e, z) - sdf(x, y - e, z); n[2] = sdf(x, y, z + e) - sdf(x, y, z - e); const l = hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return l / (2 * e); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * nx + k * S; let mask = 0; for (let c = 0; c < 8; c++) if (F[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * S] < 0) mask |= 1 << c;
    if (!mask || mask === 255) continue; let x = 0, y = 0, z = 0, q = 0;
    for (let c = 0; c < 8; c++) for (const d of [1, 2, 4]) { if (c & d) continue; const e = c | d; if ((mask >> c & 1) === (mask >> e & 1)) continue;
      const fa = F[o + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * S], fb = F[o + (e & 1) + (e >> 1 & 1) * nx + (e >> 2) * S], t = fa / (fa - fb);
      x += (c & 1) + (d === 1 ? t : 0); y += (c >> 1 & 1) + (d === 2 ? t : 0); z += (c >> 2) + (d === 4 ? t : 0); q++; }
    id[o] = P.length / 3; P.push(lo[0] + (i + x / q) * H, lo[1] + (j + y / q) * H, lo[2] + (k + z / q) * H);
  }
  const vier = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; um ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * nx + k * S, f = F[o] < 0;
    if (f !== F[o + 1] < 0) vier(id[o - nx - S], id[o - S], id[o], id[o - nx], !f);
    if (f !== F[o + nx] < 0) vier(id[o - 1 - S], id[o - 1], id[o], id[o - S], !f);
    if (f !== F[o + S] < 0) vier(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], !f);
  }
  const N = P.length / 3, nor = new Float32Array(N * 3), zone = new Float32Array(N * 4), extra = new Float32Array(N * 3), si = new Uint8Array(N * 4), sw = new Float32Array(N * 4), g = new Float32Array(17), lok = [0, 0, 0];
  const insLok = (b, x, y, z) => { const m = inv[b].elements; lok[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; lok[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; lok[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; };
  for (let v = 0; v < N; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    for (let r = 0; r < 2; r++) { const d = sdf(x, y, z), l = grad(x, y, z), t = klemm(d / max(l, 0.5), -0.001, 0.001); x -= n[0] * t; y -= n[1] * t; z -= n[2] * t; }
    grad(x, y, z); P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; nor.set(n, v * 3);
    // Zu welchem Finger gehört der Punkt, wie weit liegt er hinter dem Grundgelenk?
    let bi = -1, bd = 1; const fd = []; for (let i = 0; i < 5; i++) { const d = finger(i, x, y, z); fd.push(d); if (d < bd) { bd = d; bi = i; } }
    g.fill(0); let rest = 1, laengs = z, gelenk = 0, leder = -y - 0.005 - 0.35 * n[1] * 0.012, fw = 0;
    for (let i = 0; i < 5; i++) {
      const w = stufe(0.007, 0.0005, fd[i] - bd); if (w <= 0) continue; const f = i < 4 ? FINGER[i] : DAUMEN, b = 2 + i * 3;
      insLok(b, x, y, z); const s0 = -lok[2], u = stufe(i < 4 ? -0.009 : -0.006, i < 4 ? 0.012 : 0.022, s0) * stufe(0.014, 0.004, fd[i]) * w; if (u <= 0) continue;
      insLok(b + 1, x, y, z); const s1 = -lok[2], v1 = stufe(-0.0065, 0.0065, s1 + (lok[1] > 0 ? 0 : 0)) * stufe(0.05, 0.03, s1 * 0 + abs(lok[1])); insLok(b + 2, x, y, z); const s2 = -lok[2], v2 = stufe(-0.0055, 0.0055, s2) * v1, ly2 = lok[1];
      const t = u * min(1, rest); g[b] += t * (1 - v1); g[b + 1] += t * (v1 - v2); g[b + 2] += t * v2; rest -= t;
      if (i === bi) { fw = u; insLok(v2 > 0.5 ? b + 2 : v1 > 0.5 ? b + 1 : b, x, y, z); const r = f.r[1];
        laengs = v1 > 0.5 ? (v2 > 0.5 ? f.l[0] + f.l[1] + s2 : f.l[0] + s1) : s0;
        const kappe = v2 * (s2 - f.l[2] * 0.34); let lf = max(-lok[1] - r * 0.22, i === 0 || i === 4 ? min(kappe, 0.02) : kappe * 0.999 + (v2 < 0.5 ? -0.02 : 0));
        leder = leder + (lf - leder) * stufe(0.1, 0.8, u); gelenk = max(Math.exp(-((s1 / 0.0085) ** 2)), Math.exp(-((s2 / 0.0065) ** 2)) * 0.8) * u; }
    }
    if (z > -0.002) leder = max(-0.02, leder - (z + 0.002) * 3); // Bund aus Stoff
    const ks = schutz(x, y, z), ps = bi >= 0 && bi < 4 && z < -0.08 ? polster(bi, x, y, z) : 1, tpr = stufe(0.0008, 0.0002, min(y > 0 ? ks : 1, ps));
    if (ks < 0.004 && y > 0) { const t = stufe(0.004, 0.001, ks) * 0.85; for (let i = 2; i < 17; i++) g[i] *= 1 - t * 0.7; rest = 1; for (let i = 2; i < 17; i++) rest -= g[i]; }
    const arm = stufe(-0.012, 0.016, z); for (let i = 2; i < 17; i++) g[i] *= 1 - arm; let sum = 0; for (let i = 2; i < 17; i++) sum += g[i]; g[1] = arm; g[0] = max(0, 1 - sum - arm);
    // vier stärkste Knochen
    const ord = [0, 0, 0, 0], we = [0, 0, 0, 0]; for (let i = 0; i < 17; i++) for (let c = 0; c < 4; c++) if (g[i] > we[c]) { for (let e = 3; e > c; e--) { we[e] = we[e - 1]; ord[e] = ord[e - 1]; } we[c] = g[i]; ord[c] = i; break; }
    const ws = we[0] + we[1] + we[2] + we[3]; for (let c = 0; c < 4; c++) { si[v * 4 + c] = ord[c]; sw[v * 4 + c] = we[c] / ws; }
    let ao = 1; for (const h of [0.004, 0.009]) ao -= 0.45 * klemm(1 - sdf(x + n[0] * h, y + n[1] * h, z + n[2] * h) / h);
    zone.set([leder * 1000, tpr, laengs * 1000, gelenk], v * 4);
    extra.set([stufe(0.011, 0.0125, z) * stufe(0.035, 0.0335, z), klemm(ao, 0.25, 1), fw], v * 3);
  }
  form = { pos: new Float32Array(P), nor, zone, extra, si, sw, idx: I, ketten };
  return form;
}
function geometrie(s) {
  const f = form || baueForm(), g = new THREE.BufferGeometry(), p = f.pos.slice(), n = f.nor.slice(), idx = f.idx.slice();
  if (s < 0) { for (let i = 0; i < p.length; i += 3) { p[i] *= -1; n[i] *= -1; } for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aZone', new THREE.BufferAttribute(f.zone, 4)); g.setAttribute('aExtra', new THREE.BufferAttribute(f.extra, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(f.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(f.sw, 4)); g.setIndex(p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  return g;
}

// ---------- Handschuhmaterial: Stoff, Lederbesatz, Knöchelschutz; Nähte und Falten im Shader ----------
export function handschuhMaterial({ stoff = 0x4b4a3b, leder = 0x6b563c, schutz = 0x17181a } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const farben = { uStoff: { value: new THREE.Color(stoff) }, uLeder: { value: new THREE.Color(leder) }, uSchutz: { value: new THREE.Color(schutz) } };
  m.customProgramCacheKey = () => 'handschuh';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, farben);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aZone; attribute vec3 aExtra; varying vec4 vZone; varying vec3 vExtra; varying vec3 vRP; varying vec3 vRN; varying mat3 vRV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvZone=aZone; vExtra=aExtra; vRP=position; vRN=normal; vRV=mat3(modelViewMatrix);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vZone; varying vec3 vExtra; varying vec3 vRP; varying vec3 vRN; varying mat3 vRV; uniform vec3 uStoff,uLeder,uSchutz; vec3 hN; float hR,hH,hLeder,hTpr;` + TEX_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 rn=normalize(vRN); vec4 f1,f2; vec3 n1,n2; hTpr=smoothstep(.35,.65,vZone.y); float g=vZone.x, aa=fwidth(g)+.05; hLeder=smoothstep(-aa,aa,g)*(1.0-hTpr);
        dreiachs(vRP*8.0,rn,${ebene('stoff').toFixed(1)},f1,n1); dreiachs(vRP*vec3(6.0),rn,${ebene('leder').toFixed(1)},f2,n2);
        vec3 c=mix(uStoff*f1.rgb,uLeder*mix(vec3(1.0),f2.rgb,.75),hLeder); c=mix(c,uSchutz,hTpr);
        // Kappnaht: Lederkante mit doppelter Stichreihe
        float stich=(smoothstep(.42,.2,abs(g-1.5)))*smoothstep(.15,.3,abs(fract(vZone.z/2.6)-.5))*(1.0-hTpr)*(1.0-hLeder*0.0);
        float rille=exp(-g*g*5.0)*(1.0-hTpr);
        c*=1.0-.55*rille; c=mix(c,uLeder*1.45,stich*.65*step(.0,g));
        // Falten quer über den Gelenken und lockere Längsfalten im Stoff
        float fal=sin(vZone.z*1.75+sin(vRP.x*310.0+vRP.y*170.0)*1.1)*vZone.w*(1.0-hTpr);
        float zug=(sin(vRP.z*330.0+sin(vRP.x*150.0)*2.2+vRP.x*190.0)+.6*sin(vRP.z*210.0-vRP.x*260.0+1.7))*.5*(1.0-vZone.w)*(1.0-hTpr)*(1.0-vExtra.x)*(1.0-vExtra.z*.75);
        float band=smoothstep(.3,.7,vExtra.x);
        c=mix(c,uSchutz*2.1*f1.rgb,band*(1.0-hTpr));
        c*=1.0+.10*fal+.05*zug; c*=mix(.45,1.0,vExtra.y);
        // Abrieb und Staub
        float ab=clamp((f2.r-.95)*1.6,0.0,1.0); c=mix(c,vec3(.26,.22,.17),ab*.16*(1.0-hTpr*.4)+hTpr*.05);
        diffuseColor.rgb*=c; hH=.00042*fal*(1.0-.4*hLeder)+.00030*zug-.00035*rille+.00022*hLeder+.00016*stich+band*.00006*sin(vRP.z*2600.0);
        hN=mix(n1*.55,n2*.28,hLeder)*(1.0-hTpr*.9); hR=mix(mix(.93,.66*f2.a,hLeder),.5,hTpr); `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(hR,.1,1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal+vRV*hN);
        { vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1); vec3 gr=sign(dt)*(dFdx(hH)*r1+dFdy(hH)*r2); normal=normalize(abs(dt)*normal-gr); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vExtra.y; reflectedLight.indirectSpecular*=vExtra.y;');
  };
  return m;
}

// ---------- Ärmel ----------
let aermelGeo = null;
export const AERMEL_LAENGE = 0.36;
/** Jackenärmel: beginnt am Handgelenk (Ursprung) und läuft nach +Z; Stauchfalten, Bündchen mit Riegel, dunkle Innenseite. */
function aermelGeometrie() {
  if (aermelGeo) return aermelGeo; const U = 72, V = 120, pos = [], idx = [], falt = [];
  const L = AERMEL_LAENGE, grund = (t) => 0.0352 + 0.0118 * stufe(0.03, 0.6, t) + 0.006 * t;
  const grat = (v) => 1 - abs(sin(v)) ** 0.8; // scharfer Faltenkamm, runde Täler
  const rad = (a, z) => {
    const t = z / L, st = stufe(0.052, 0.075, z) , saum = 0.0014 * stufe(0.053, 0.051, z) * (1 - 0.5 * stufe(0.0015, 0.0005, abs(z - 0.046)));
    let rg = 0; const da = Math.atan2(sin(a - 1.9), Math.cos(a - 1.9)); rg = 0.0026 * stufe(0.62, 0.56, abs(da)) * stufe(0.0255, 0.027, z) * stufe(0.0445, 0.043, z); // Klettriegel am Bündchen
    const stau = Math.exp(-(((t - 0.24) / 0.13) ** 2)) + 0.75 * Math.exp(-(((t - 0.72) / 0.2) ** 2)) + 0.25;
    const f1 = grat(z * 88 + 1.3 * sin(a + 0.4) + 0.7 * sin(2 * a + z * 35)), f2 = grat(z * 61 - 1.5 * sin(a - 1.2) + 0.5 * sin(3 * a) + 1.1), f3 = sin(3 * a + z * 44 + 2 * sin(z * 27)), f4 = grat(a * 1.5 + z * 38 + sin(z * 60));
    return grund(t) + saum + rg + st * (0.0044 * f1 * stau * (0.6 + 0.4 * sin(a * 2 + z * 30)) + 0.0036 * f2 * stau + 0.0012 * f3 + 0.0018 * f4 * (1 - 0.5 * stau) - 0.0014);
  };
  for (let j = -6; j <= V; j++) for (let i = 0; i <= U; i++) { // erste Ringe: umgeschlagener Saum nach innen
    const a = i / U * 2 * PI, innen = j < 0, z = innen ? 0.024 + (-j) * 0.005 : 0.024 + (L - 0.024) * (j / V) ** 1.15, r = innen ? 0.0350 - min(1, -j / 2) * 0.0012 : rad(a, z);
    pos.push(Math.cos(a) * r * 1.03, Math.sin(a) * r * 0.93 - 0.002, z); falt.push(j < 1 ? 0.12 : 1);
  }
  for (let j = 0; j < V + 6; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j < V + 7; j++) { const a = j * (U + 1), b = a + U; _x.fromBufferAttribute(n, a).add(_y.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, _x.x, _x.y, _x.z); n.setXYZ(b, _x.x, _x.y, _x.z); }
  // Falten abdunkeln (Vertiefungen), Innenseite dunkel
  const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = hypot(p.getX(i) / 1.03, (p.getY(i) + 0.002) / 0.93), t = z / L, s = r - grund(t), k = falt[i] < 1 ? 0.12 : 0.5 + 0.5 * klemm((s + 0.001) / 0.0055) - 0.3 * stufe(0.0016, 0.0004, abs(z - 0.052)); col.fill(k, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return aermelGeo = g;
}
export const aermelMaterial = () => { const v = toon(0xffffff, { surf: 'stoff', kachel: 5, staerke: 0.9, vertexColors: true, roughness: 0.92, metalness: 0, roh: true }); return v; };

// ---------- Hand ----------
/** Haltung: pos und quat im Raum der Waffe, w = 20 Gelenkwinkel (rad). */
export const haltung = () => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), w: new Float32Array(WINKEL) });
export function mischeHaltung(z, a, b, t) { z.pos.lerpVectors(a.pos, b.pos, t); z.quat.slerpQuaternions(a.quat, b.quat, t); for (let i = 0; i < WINKEL; i++) z.w[i] = a.w[i] + (b.w[i] - a.w[i]) * t; return z; }

const _v = new THREE.Vector3(), _iq = new THREE.Quaternion(), ACHSE_Z = new THREE.Vector3(0, 0, 1);
export class Hand {
  /** seite: 1 rechts, -1 links */
  constructor(seite, handMat, stoffMat) {
    this.seite = seite; this.gruppe = new THREE.Group(); this.knochen = geruest(seite);
    const g = geometrie(seite); beuge(this.knochen, ruhewinkel(), seite); this.knochen[0].updateMatrixWorld(true);
    this.netz = new THREE.SkinnedMesh(g, handMat); this.netz.bindMode = THREE.DetachedBindMode; this.netz.bind(new THREE.Skeleton(this.knochen), new THREE.Matrix4());
    this.aermel = new THREE.Mesh(aermelGeometrie(), stoffMat); if (seite < 0) this.aermel.rotation.z = 0.4;
    for (const m of [this.netz, this.aermel]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; this.gruppe.add(m); }
    this.arm = new THREE.Quaternion();
  }
  /** Haltung anwenden. ellbogen = Ort des Ellbogens im Raum der Elterngruppe. */
  setze(h, ellbogen, knick = 0.95) { // knick = größter Winkel im Handgelenk
    this.gruppe.position.copy(h.pos); this.gruppe.quaternion.copy(h.quat); beuge(this.knochen, h.w, this.seite);
    _v.copy(ellbogen).sub(h.pos).applyQuaternion(_iq.copy(h.quat).invert()).normalize();
    const bieg = Math.acos(klemm(_v.z, -1, 1)); this.arm.setFromUnitVectors(ACHSE_Z, _v); if (bieg > knick) this.arm.slerp(_iq.identity(), 1 - knick / bieg);
    this.knochen[1].quaternion.copy(this.arm); this.aermel.quaternion.copy(this.arm); this.knochen[0].updateMatrixWorld(true);
  }
}

// ---------- Anlegen an die echte Waffenform ----------
const probe = geruest(1), probeL = geruest(-1), _p = new THREE.Vector3();
function punkte(k, i, j, cb) { const f = i < 4 ? FINGER[i] : DAUMEN, m = k[2 + i * 3 + j].matrixWorld; for (let n = 1; n <= 4; n++) { const t = n / 4, l = f.l[j] - (j === 2 ? f.r[3] : 0); cb(_p.set(0, 0, -l * t).applyMatrix4(m), f.r[j] + (f.r[j + 1] - f.r[j]) * t); } }
/** Kapseln einer Hand in Haltung h (für die zweite Hand, die sie umfasst): flache Liste x,y,z,r. */
export function handKapseln(h, seite) {
  const k = seite > 0 ? probe : probeL, liste = []; beuge(k, h.w, seite); k[0].position.copy(h.pos); k[0].quaternion.copy(h.quat); k[0].updateMatrixWorld(true);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) punkte(k, i, j, (p, r) => liste.push(p.x, p.y, p.z, r));
  for (let n = 0; n < 5; n++) for (const x of [-0.025, 0, 0.025]) { _p.set(x * seite, 0, -0.02 - n * 0.016).applyMatrix4(k[0].matrixWorld); liste.push(_p.x, _p.y, _p.z, 0.0135); } return liste;
}
/** Führt die Hand entlang ihrer Handfläche an die Form und schließt die Finger bis zur Berührung. abstand(p) = Entfernung zur Waffe. */
export function greife(h, seite, abstand, { heran = 0.05, druck = 0.0015, max: grenz = [1.35, 1.75, 1.15], finger = [0, 1, 2, 3], daumen = true, weg = null } = {}) {
  const k = seite > 0 ? probe : probeL, P = [[0, -0.001, -0.075, 0.0125], [0.012, -0.001, -0.05, 0.0135], [-0.012, -0.001, -0.05, 0.0135], [0.024, -0.005, -0.04, 0.0135], [-0.024, -0.008, -0.04, 0.0145], [0, -0.001, -0.025, 0.0155], [-0.028, 0.001, -0.086, 0.0118], [0.03, -0.003, -0.076, 0.011]];
  const dir = weg ? new THREE.Vector3(...weg).normalize() : new THREE.Vector3(0, -1, 0).applyQuaternion(h.quat); let gefunden = false;
  if (heran) { const start = h.pos.clone(); for (let s = -heran; s < heran; s += 0.001) { h.pos.copy(start).addScaledVector(dir, s); let nah = 1; for (const q of P) nah = min(nah, abstand(_p.set(q[0] * seite, q[1], q[2]).applyQuaternion(h.quat).add(h.pos)) - q[3]); if (nah < -druck) { gefunden = true; break; } } if (!gefunden) h.pos.copy(start); }
  k[0].position.copy(h.pos); k[0].quaternion.copy(h.quat);
  const beruehrt = (i, von) => { let t = false; for (let j = von; j < 3; j++) punkte(k, i, j, (p, r) => { if (!t && abstand(p) < r - druck) t = true; }); return t; };
  for (const i of daumen ? [...finger, 4] : finger) for (let j = i === 4 ? 1 : 0; j < 3; j++) {
    const o = i * 4 + 1 + j, ziel = (i === 4 ? [0.6, 0.8, 0.9] : grenz)[j]; let w = h.w[o], ok = w;
    for (; w <= ziel; w += 0.035) { h.w[o] = w; beuge(k, h.w, seite); k[0].updateMatrixWorld(true); if (beruehrt(i, j)) break; ok = w; } h.w[o] = ok;
  }
  return h;
}
/** Stellt einen Finger so ein, dass seine Kuppe möglichst nah an ziel liegt (Zeigefinger am Abzug). */
export function zeige(h, seite, i, ziel, start) {
  const k = seite > 0 ? probe : probeL, f = FINGER[i], o = i * 4; h.w.set(start, o); k[0].position.copy(h.pos); k[0].quaternion.copy(h.quat);
  const fehler = () => { beuge(k, h.w, seite); k[0].updateMatrixWorld(true); _p.set(0, -f.r[3] * 0.7, -f.l[2] * 0.62).applyMatrix4(k[2 + i * 3 + 2].matrixWorld); let e = _p.distanceTo(ziel) * 1000; for (let n = 0; n < 4; n++) e += (h.w[o + n] - start[n]) ** 2 * 1.2; return e; };
  let best = fehler(); for (let s = 0.2; s > 0.01; s *= 0.6) for (let r = 0; r < 6; r++) for (let n = 0; n < 4; n++) for (const v of [s, -s]) { const alt = h.w[o + n]; h.w[o + n] = klemm(alt + v, n ? -0.1 : -0.35, n ? 1.6 : 0.3); const e = fehler(); if (e < best) best = e; else h.w[o + n] = alt; }
  return best;
}
