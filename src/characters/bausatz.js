// Bausatz für Figuren und Kostüme: Geometrie-Helfer, gemeinsames Figurenmaterial und der „Bau“, der alles zu
// EINER gehäuteten Geometrie zusammenführt (weiche Gelenke, ein Material, ein Zeichenaufruf je Figur).
// Farbe und Oberfläche stecken je Eckpunkt im Attribut aFarbe (rgb = Farbe sRGB, a = Nummer der Oberfläche).
import * as THREE from 'three';
import { TEX_GLSL } from '../world/detail.js';
import { texUniforms, ebene } from '../render/texturen.js';

// ---------- Maße (Meter) ----------
export const M = {
  HIPS_Y: 0.95, HIP: [0.09, -0.05], THIGH: 0.42, SHIN: 0.40, ANKLE_H: 0.08, TORSO_Y: 0.08,
  SHOULDER: [0.215, 0.40], NECK_Y: 0.47, UPPER_ARM: 0.28, FORE_ARM: 0.27, WRIST: 0.228,
};
// Gelenke: Name → [Elternteil, x, y, z]. palmL/palmR sind zusätzliche Handgelenke (nur für die Griffhaltung).
export const GELENKE = {
  hips: [null, 0, M.HIPS_Y, 0], torso: ['hips', 0, M.TORSO_Y, 0], head: ['torso', 0, M.NECK_Y, 0],
  armL: ['torso', -M.SHOULDER[0], M.SHOULDER[1], 0], armR: ['torso', M.SHOULDER[0], M.SHOULDER[1], 0],
  foreArmL: ['armL', 0, -M.UPPER_ARM, 0], foreArmR: ['armR', 0, -M.UPPER_ARM, 0],
  palmL: ['foreArmL', 0, -M.WRIST, 0], palmR: ['foreArmR', 0, -M.WRIST, 0],
  legL: ['hips', -M.HIP[0], M.HIP[1], 0], legR: ['hips', M.HIP[0], M.HIP[1], 0],
  shinL: ['legL', 0, -M.THIGH, 0], shinR: ['legR', 0, -M.THIGH, 0],
  footL: ['shinL', 0, -M.SHIN, 0], footR: ['shinR', 0, -M.SHIN, 0],
};
export const KNOCHEN = Object.keys(GELENKE), NR = Object.fromEntries(KNOCHEN.map((n, i) => [n, i]));
/** Lage jedes Gelenks in der Bindehaltung (Arme hängen gerade, alles unverdreht). */
export const LAGE = {};
for (const n of KNOCHEN) { const [e, x, y, z] = GELENKE[n], p = e ? LAGE[e] : [0, 0, 0]; LAGE[n] = [p[0] + x, p[1] + y, p[2] + z]; }
const GRUPPEN = ['rumpf', 'arme', 'kopf']; // Reihenfolge der Dreiecke: so lassen sich Kopf und Arme für die Ich-Ansicht abtrennen
const gruppeVon = (teil) => (teil === 'head' ? 'kopf' : /^(arm|foreArm|palm)/.test(teil) ? 'arme' : 'rumpf');
const HALS_Y = LAGE.torso[1] + 0.435; // was am Oberkörper darüber liegt (Kragen, Tuch, Riemen), gehört zum Kopf

// ---------- Oberflächen: [Textur-Ebene, Rauheit, Metall, Kacheln/m, Normalenstärke, Farbanteil, Leuchten, Art] ----------
// Art: 0 normal, 1 Fell/Wolle (weicher Rand), 2 Tarnmuster, 3 Gewebe (leichter Rand)
const OB = {
  stoff: ['stoff', 0.92, 0, 4.2, 1.0, 0.85, 0, 3], tarn: ['stoff', 0.93, 0, 4.2, 1.0, 0.7, 0, 2], cordura: ['stoff', 0.86, 0, 2.6, 1.3, 0.9, 0, 3],
  wolle: ['leder', 1.0, 0, 3.0, 1.5, 0.7, 0, 1], filz: ['putz', 0.98, 0, 5, 0.7, 0.4, 0, 1], fell: ['leder', 0.95, 0, 6, 1.1, 0.9, 0, 1],
  satin: ['stoff', 0.42, 0, 9, 0.35, 0.5, 0, 3], leder: ['leder', 0.55, 0, 2.6, 0.55, 0.7, 0, 0], leder_alt: ['leder', 0.7, 0, 1.7, 0.9, 1.0, 0, 0],
  polymer: ['polymer', 0.55, 0, 3, 0.4, 0.6, 0, 0], gummi: ['polymer', 0.8, 0, 3, 0.5, 0.8, 0, 0], latex: ['haut', 0.34, 0, 2.2, 0.35, 0.35, 0, 0],
  vinyl: ['polymer', 0.2, 0, 1.2, 0.12, 0.2, 0, 0], schaum: ['putz', 0.9, 0, 4.5, 0.55, 0.45, 0, 0], keramik: ['putz', 0.8, 0, 2.5, 0.35, 0.7, 0, 0],
  metall: ['metall', 0.42, 0.95, 1.8, 0.45, 0.9, 0, 0], chrom: ['metall', 0.13, 1, 1.4, 0.12, 0.35, 0, 0], blech: ['metall', 0.5, 0.55, 1.6, 0.6, 1.0, 0, 0],
  messing: ['metall', 0.3, 1, 1.7, 0.35, 0.8, 0, 0], guss: ['putz', 0.6, 0.85, 3, 0.7, 0.8, 0, 0],
  haut: ['haut', 0.52, 0, 3.6, 0.5, 0.75, 0, 0], lippe: ['haut', 0.36, 0, 5, 0.4, 0.5, 0, 0], auge: ['polymer', 0.06, 0, 1, 0, 0, 0, 0], lack: ['polymer', 0.12, 0, 1, 0.05, 0.1, 0, 0],
  haar: ['holz', 0.85, 0, 9, 0.6, 0.6, 0, 0], holz: ['holz', 0.65, 0, 2.2, 0.7, 1, 0, 0], eis: ['putz', 0.1, 0, 1.6, 0.25, 0.25, 0.05, 0],
  feder: ['stoff', 0.5, 0, 12, 0.5, 0.6, 0, 3], brot: ['sand', 0.95, 0, 5, 1.1, 1, 0, 0], teig: ['haut', 0.5, 0, 2.6, 0.5, 0.9, 0, 0],
  licht: ['polymer', 0.5, 0, 1, 0, 0, 2.6, 0], glimmen: ['polymer', 0.5, 0, 1, 0, 0, 0.9, 0],
};
const OB_NR = Object.fromEntries(Object.keys(OB).map((n, i) => [n, i])), OB_N = Object.keys(OB).length;
const uOb = { value: Object.values(OB).flatMap(([e, r, m, k, s, f, g, a]) => [new THREE.Vector4(ebene(e), r, m, k), new THREE.Vector4(s, f, g, a)]) };

/** Ein Material für alle Figuren. Textur haftet am Bindekörper und folgt der Häutung. */
export const figurMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 });
figurMat.name = 'figur';
figurMat.customProgramCacheKey = () => 'figur';
figurMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, texUniforms, { uOb });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aFarbe; varying vec3 vFarbe; flat varying float vOb; varying vec3 localP; varying vec3 localN; varying mat3 vL2V;`)
    .replace('#include <project_vertex>', `#include <project_vertex>
      vFarbe=pow(aFarbe.rgb,vec3(2.2)); vOb=floor(aFarbe.a*255.0+.5); localP=position; localN=normal;
      #ifdef USE_SKINNING
        vL2V=mat3(modelViewMatrix)*mat3(bindMatrixInverse)*mat3(skinMatrix)*mat3(bindMatrix);
      #else
        vL2V=mat3(modelViewMatrix);
      #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vFarbe; flat varying float vOb; varying vec3 localP; varying vec3 localN; varying mat3 vL2V; uniform vec4 uOb[${OB_N * 2}]; vec4 obF; vec3 obN; vec4 oA; vec4 oB;
${TEX_GLSL}
float hz(vec3 p){ p=fract(p*.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rz(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hz(i),hz(i+vec3(1,0,0)),f.x),mix(hz(i+vec3(0,1,0)),hz(i+vec3(1,1,0)),f.x),f.y),mix(mix(hz(i+vec3(0,0,1)),hz(i+vec3(1,0,1)),f.x),mix(hz(i+vec3(0,1,1)),hz(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `
      int oi=int(vOb+.5)*2; oA=uOb[oi]; oB=uOb[oi+1]; vec3 nL=normalize(localN);
      dreiachs(localP*oA.w,nL,oA.x,obF,obN);
      vec3 gf=vFarbe; if(abs(oB.w-2.0)<.1){ // eigenes Fleckenmuster, drei Töne aus der Grundfarbe
        vec3 q=localP*vec3(1.0,1.45,1.0)*15.0; float a=rz(q)*.62+rz(q*2.3+7.0)*.38, b=rz(q*.8+31.0)*.6+rz(q*2.7+3.0)*.4, c=rz(q*1.3+57.0)*.55+rz(q*3.4+11.0)*.45;
        float g=dot(gf,vec3(.3,.6,.1)); gf=mix(gf,mix(gf,vec3(g),.5)*1.4+.01,smoothstep(.53,.56,a)); gf=mix(gf,vFarbe*vec3(.42,.44,.42),smoothstep(.54,.565,b)); gf=mix(gf,vec3(g)*vec3(.27,.24,.2),smoothstep(.64,.66,c)); }
      diffuseColor.rgb=gf*mix(vec3(1.0),obF.rgb,oB.y);
      float staub=oB.z>0.0?0.0:smoothstep(.62,.02,localP.y+rz(localP*9.0)*.2)*.34*(1.0-oA.z*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.12)*obF.g,staub);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(oA.y*mix(1.0,obF.a,.8)+staub*.4,.04,1.0);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=oA.z*(1.0-staub);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=normalize(normal+(normalize(vL2V[0])*obN.x+normalize(vL2V[1])*obN.y+normalize(vL2V[2])*obN.z)*oB.x);
      float rnd=1.0-saturate(dot(normal,normalize(vViewPosition))); if(oB.w>.5) diffuseColor.rgb*=1.0+rnd*rnd*(oB.w<1.5?1.1:.45);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vFarbe*oB.z;');
};
/** Unsichtbar für die Kamera, wirft aber weiter Schatten. */
export const nurSchatten = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
nurSchatten.name = 'nurSchatten';

// ---------- Rechenhelfer ----------
export const klemm = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const stufe = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const misch = (a, b, t) => a + (b - a) * t;
/** Eigene Zufallsfolge für Formdetails (rührt den Zufall der Figur nicht an). */
export function wuerfel(s = 1) { s = (s * 7919 + 13) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
/** Weiches Rauschen −1…1. */
export function rausch(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const q = (k) => misch(misch(hs(X, Y, Z + k), hs(X + 1, Y, Z + k), u), misch(hs(X, Y + 1, Z + k), hs(X + 1, Y + 1, Z + k), u), v);
  return misch(q(0), q(1), w);
}
/** Glatte Kurve durch Stützstellen [[s, a, b, …], …] (s aufsteigend oder absteigend). */
export function kurve(tab, s) {
  const n = tab.length, auf = tab[n - 1][0] > tab[0][0]; let i = 0;
  while (i < n - 2 && (auf ? s > tab[i + 1][0] : s < tab[i + 1][0])) i++;
  const a = tab[Math.max(0, i - 1)], b = tab[i], c = tab[i + 1], d = tab[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = klemm((s - b[0]) / h), t2 = t * t, t3 = t2 * t, r = [];
  for (let k = 1; k < b.length; k++) {
    const mb = i ? (c[k] - a[k]) / (c[0] - a[0]) * h : c[k] - b[k], mc = i < n - 2 ? (d[k] - b[k]) / (d[0] - b[0]) * h : c[k] - b[k];
    r.push((2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * mb + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * mc);
  }
  return r;
}

// ---------- Geometrie ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
export function xf(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))); return g;
}
/** Fläche aus fn(u, v) → [x, y, z] mit u rundum (geschlossen) und v entlang. offen = u nicht schließen, dreh = Richtung umkehren. */
export function flaeche(nu, nv, fn, { offen = false, dreh = null } = {}) {
  const pos = [], hell = [], idx = [], w = offen ? nu + 1 : nu;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); hell.push(p[3] ?? 1); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; idx.push(a, c, b, b, c, d); }
  if (dreh ?? (!offen && volumen(pos, idx) < 0)) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('hell', new THREE.Float32BufferAttribute(hell, 1)); g.setIndex(idx); g.computeVertexNormals(); return ganzeNormalen(g, w);
}
/** Zusammenfallende Punkte (Blattspitzen, Pole) haben keine eigene Normale – sonst NaN im Shader und grelle Blitzer. */
function ganzeNormalen(g, w) {
  const N = g.attributes.normal.array, l = (i) => Math.hypot(N[i], N[i + 1], N[i + 2]);
  for (let i = 0; i < N.length; i += 3) if (l(i) < 0.5) { let q = -1; for (const d of [-3, 3, -w * 3, w * 3]) if (N[i + d] !== undefined && l(i + d) >= 0.5) { q = i + d; break; } if (q < 0) N[i + 1] = 1; else { N[i] = N[q]; N[i + 1] = N[q + 1]; N[i + 2] = N[q + 2]; } }
  return g;
}
function volumen(p, ix) {
  let cx = 0, cy = 0, cz = 0, v = 0; const n = p.length / 3; for (let i = 0; i < p.length; i += 3) { cx += p[i] / n; cy += p[i + 1] / n; cz += p[i + 2] / n; }
  for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[b] - cx, by = p[b + 1] - cy, bz = p[b + 2] - cz, dx = p[c] - cx, dy = p[c + 1] - cy, dz = p[c + 2] - cz; v += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx); }
  return v;
}
/** Quader mit angefasten Kanten (44 Dreiecke, weiche Fase). */
export function box(w, h, d, x, y, z, rx, ry, rz) {
  const r = Math.min(0.006, Math.min(w, h, d) * 0.3), H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = t * (H[b] - r); p[c] = u * (H[c] - r); n[a] = s;
    const sg = [0, 0, 0]; sg[a] = s; sg[b] = t; sg[c] = u; id[a + ':' + sg] = pos.length / 3; pos.push(...p); nor.push(...n);
  }
  const V = (a, s) => id[a + ':' + s], tri = (i, j, k) => { // Umlauf nach außen
    const P = (q) => [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]], [A, B, C] = [P(i), P(j), P(k)], e = B.map((v, q) => v - A[q]), f = C.map((v, q) => v - A[q]);
    const o = (e[1] * f[2] - e[2] * f[1]) * (A[0] + B[0] + C[0]) + (e[2] * f[0] - e[0] * f[2]) * (A[1] + B[1] + C[1]) + (e[0] * f[1] - e[1] * f[0]) * (A[2] + B[2] + C[2]); o > 0 ? idx.push(i, j, k) : idx.push(i, k, j);
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, sg = (s, t, u) => { const q = [0, 0, 0]; q[a] = s; q[b] = t; q[c] = u; return q; };
    for (const s of S) { const q = [V(a, sg(s, -1, -1)), V(a, sg(s, 1, -1)), V(a, sg(s, 1, 1)), V(a, sg(s, -1, 1))]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    for (const t of S) for (const u of S) { const q = [V(b, sg(-1, t, u)), V(b, sg(1, t, u)), V(c, sg(1, t, u)), V(c, sg(-1, t, u))]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
  }
  for (const s of S) for (const t of S) for (const u of S) tri(V(0, [s, t, u]), V(1, [s, t, u]), V(2, [s, t, u]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return xf(g, x, y, z, rx, ry, rz);
}
const pot = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
/** Gepolsterter Körper (Superquadrik): Außenmaße w×h×d, e = Kantigkeit (0.2 kantig … 1 rund), knitter = Unebenheit in Metern. */
export function kissen(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, { e = 0.35, knitter = 0, nu = 16, nv = 8, saat = 1 } = {}) {
  nu = Math.max(8, Math.round(nu * 0.335) * 2); nv = Math.max(3, Math.round(nv * 0.75));
  const g = flaeche(nu, nv, (u, v) => {
    const a = u * Math.PI * 2 + Math.PI / nu, b = (v - 0.5) * Math.PI, cb = pot(Math.cos(b), e), k = knitter ? knitter * rausch(Math.cos(a) * 2.2 + saat * 7, v * 5, Math.sin(a) * 2.2) : 0;
    return [(w / 2 + k) * cb * pot(Math.cos(a), e), (h / 2) * pot(Math.sin(b), e), (d / 2 + k) * cb * pot(Math.sin(a), e), 1 + k * 40];
  });
  return xf(g, x, y, z, rx, ry, rz);
}
export const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs_ = 7) => xf(new THREE.SphereGeometry(r, ws, hs_), x, y, z, 0, 0, 0, sx, sy, sz);
export const sphR = (r, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1, ws = 12, h = 7) => xf(new THREE.SphereGeometry(r, ws, h), x, y, z, rx, ry, rz, sx, sy, sz);
/** Kugelausschnitt: breite von p0 über pl, höhe von t0 über tl */
export const schale = (r, p0, pl, t0, tl, ws, hs_, ...a) => xf(new THREE.SphereGeometry(r, ws, hs_, p0, pl, t0, tl), ...a);
export const cyl = (rT, rB, h, seg, ...a) => xf(new THREE.CylinderGeometry(rT, rB, h, seg), ...a);
/** Offener Mantel (Bogen a0 über al). */
export const mantel = (rT, rB, h, seg, a0, al, ...a) => xf(new THREE.CylinderGeometry(rT, rB, h, seg, 3, true, a0, al), ...a);
export const cone = (r, h, seg, ...a) => xf(new THREE.ConeGeometry(r, h, seg), ...a);
/** Ring, liegt ohne Drehung waagerecht (Achse Y). */
export const ring = (r, t, x = 0, y = 0, z = 0, rx = Math.PI / 2, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, seg = 20, rad = 6, arc = Math.PI * 2) => xf(new THREE.TorusGeometry(r, t, rad, seg, arc), x, y, z, rx, ry, rz, sx, sy, sz);
export const rohr = (pts, r, seg = 20, rad = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad, false);
/**
 * Geschlossener Schlauch entlang pts mit eigener Dicke je Stelle (radien gleichmäßig über die Länge verteilt) und runden Enden, z. B. für Schwänze.
 * von/bis = nur dieser Abschnitt (0…1), mehr = Aufschlag auf die Dicke (Ringe, Streifen).
 */
export function schlauch(pts, radien, { nu = 14, nv = 26, von = 0, bis = 1, mehr = 0 } = {}) {
  const k = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), F = k.computeFrenetFrames(200, false), tab = radien.map((r, i) => [i / (radien.length - 1), r]), E = 4, p = new THREE.Vector3();
  return flaeche(nu, nv + 2 * E, (u, v) => {
    // Die ersten und letzten E Ringe bilden die Halbkugeln der Enden
    const j = Math.round(v * (nv + 2 * E)), h = j < E ? (E - j) / E : j > nv + E ? (j - nv - E) / E : 0, t = von + (bis - von) * Math.max(0, Math.min(1, (j - E) / nv)), i = Math.round(t * 200), r = kurve(tab, t)[0] + mehr;
    const a = u * Math.PI * 2, q = h === 1 ? 0 : r * Math.cos(h * Math.PI / 2), l = r * Math.sin(h * Math.PI / 2) * (j < E ? -1 : 1);
    k.getPointAt(t, p).addScaledVector(F.tangents[i], l).addScaledVector(F.normals[i], Math.cos(a) * q).addScaledVector(F.binormals[i], Math.sin(a) * q); return [p.x, p.y, p.z];
  });
}
/** Drehkörper aus [radius, y] von unten nach oben. */
export const dreh = (pts, seg = 28, ...a) => xf(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0002), y)), seg), ...a);
export const form = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
/** Platte aus Umriss, Dicke entlang Z, angefaste Kante. */
export const platte = (shape, dicke, fase = 0.004, seg = 10) => new THREE.ExtrudeGeometry(shape, { depth: dicke, bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelSegments: 2, curveSegments: seg });
export const okta = (r, ...a) => xf(new THREE.OctahedronGeometry(r), ...a);
/** Setzt eine Geometrie mit Achse +Y an p, Richtung d. */
export function richte(g, p, d) { _q.setFromUnitVectors(OBEN, _s.set(...d).normalize()); g.applyMatrix4(_m.compose(_p.set(...p), _q, _s.set(1, 1, 1))); return g; }
/** Längs +Y, Fläche +Z → an pos mit Längsrichtung dir und Flächennormale ungefähr n. */
export function setze(g, pos, dir, n) {
  const y = new THREE.Vector3(...dir).normalize(), z = new THREE.Vector3(...n); z.addScaledVector(y, -z.dot(y)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize();
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(...pos)); return g;
}
/** Feder: gewölbte Fahne mit Kiel und ausgefranstem Rand, Basis y=0, Spitze y=l. */
export function feder(b, l, biege = 0.15, saat = 1, fein = false) {
  const g = flaeche(fein ? 4 : 2, fein ? 10 : 5, (u, v) => { const x = (u - 0.5) * 2, br = b / 2 * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.12 + v * 0.86)), 0.6) * (1 + 0.18 * rausch(v * 9, x * 3 + saat * 5)), z = biege * l * (v - v * v) * 1.2 - Math.abs(x) * b * 0.16; return [x * br, v * l - Math.abs(x) * b * 0.25, z, 0.62 + 0.5 * v - (Math.abs(x) < 0.1 ? 0.14 : 0)]; }, { offen: true, dreh: false });
  return doppelt(g);
}
/** Blatt/Lappen: flach, spitz zulaufend. */
export function blatt(b, l, biege = 0.2) { return doppelt(flaeche(2, 4, (u, v) => { const x = (u - 0.5) * 2, br = b / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)), 0.75); return [x * br, v * l, biege * l * (v - v * v) - Math.abs(x) * b * 0.15, 0.8 + 0.3 * v]; }, { offen: true, dreh: false })); }
/** Dünne Fläche von beiden Seiten sichtbar machen. */
export function doppelt(g) {
  const n = g.attributes.position.count, o = new THREE.BufferGeometry(), ix = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i), P = g.attributes.position.array, N = g.attributes.normal.array;
  const p = new Float32Array(n * 6), q = new Float32Array(n * 6), h = new Float32Array(n * 2).fill(1);
  for (let i = 0; i < n * 3; i++) { p[i] = P[i]; p[i + n * 3] = P[i] - N[i] * 0.0012; q[i] = N[i]; q[i + n * 3] = -N[i]; }
  if (g.attributes.hell) for (let i = 0; i < n; i++) h[i] = h[i + n] = g.attributes.hell.array[i];
  const rr = []; for (let i = 0; i < ix.length; i += 3) rr.push(ix[i] + n, ix[i + 2] + n, ix[i + 1] + n);
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(q, 3)); o.setAttribute('hell', new THREE.BufferAttribute(h, 1)); o.setIndex(ix.concat(rr)); o.userData = { ...g.userData }; return o;
}
/** Eckpunkte verformen: fn(x, y, z) → [x, y, z]; danach neue Normalen (nur bei Geometrien ohne Nahtlinie sauber). */
export function verforme(g, fn, normalen = true) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i))); if (normalen) g.computeVertexNormals(); return g; }
/** Fell, Haare, Fransen: n dünne Spitzen auf der Oberfläche von g. Normale = Grundfläche, dadurch weiche Schattierung. */
export function fell(g, { n = 400, lang = 0.02, dick = 0.0022, streu = 0.35, neig = [0, -0.4, 0], filter = null, saat = 1, wurzel = lang < 0.03 ? 0.82 : 0.55, spitze = lang < 0.03 ? 1.08 : 1.15, seiten = 3, kruemm = 0.35 } = {}) {
  const R = wuerfel(saat), P = g.attributes.position.array, N = g.attributes.normal.array, ix = g.index ? g.index.array : null, nt = (ix ? ix.length : P.length / 3) / 3, sum = new Float32Array(nt);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), nn = new THREE.Vector3(), I = (t, k) => (ix ? ix[t * 3 + k] : t * 3 + k) * 3; let S = 0;
  for (let t = 0; t < nt; t++) { a.fromArray(P, I(t, 0)); b.fromArray(P, I(t, 1)).sub(a); c.fromArray(P, I(t, 2)).sub(a); S += b.cross(c).length(); sum[t] = S; }
  const pos = [], nor = [], hell = [], idx = [];
  for (let k = 0, v = 0; k < n && v < n * 6; v++) {
    const z = R() * S; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < z) lo = m + 1; else hi = m; }
    let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const q = 1 - u - w, i0 = I(lo, 0), i1 = I(lo, 1), i2 = I(lo, 2);
    a.set(0, 0, 0); nn.set(0, 0, 0); for (const [i, f] of [[i0, q], [i1, u], [i2, w]]) { a.x += P[i] * f; a.y += P[i + 1] * f; a.z += P[i + 2] * f; nn.x += N[i] * f; nn.y += N[i + 1] * f; nn.z += N[i + 2] * f; }
    nn.normalize(); if (filter && !filter(a.x, a.y, a.z)) continue; k++;
    const L = lang * (0.65 + 0.7 * R()), nv = typeof neig === 'function' ? neig(a.x, a.y, a.z) : neig;
    d.copy(nn).add(t1.set(nv[0], nv[1], nv[2])).add(t1.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(streu * 2)).normalize();
    t1.crossVectors(d, Math.abs(d.y) < 0.9 ? OBEN : t2.set(1, 0, 0)).normalize(); t2.crossVectors(d, t1); const o = pos.length / 3, ton = 0.88 + 0.24 * R();
    const knick = kruemm > 0 && lang > 0.065;
    for (let r = 0; r < (knick ? 2 : 1); r++) for (let s = 0; s < seiten; s++) { const w2 = s / seiten * 6.283, rr = dick * (r ? 0.8 : 1), f = r ? L * 0.5 : -0.001; pos.push(a.x + (t1.x * Math.cos(w2) + t2.x * Math.sin(w2)) * rr + d.x * f, a.y + (t1.y * Math.cos(w2) + t2.y * Math.sin(w2)) * rr + d.y * f, a.z + (t1.z * Math.cos(w2) + t2.z * Math.sin(w2)) * rr + d.z * f); nor.push(nn.x, nn.y, nn.z); hell.push((r ? (wurzel + spitze) / 2 : wurzel) * ton); }
    d.x += nv[0] * kruemm; d.y += nv[1] * kruemm; d.z += nv[2] * kruemm; d.normalize();
    pos.push(a.x + d.x * L, a.y + d.y * L, a.z + d.z * L); nor.push(nn.x, nn.y, nn.z); hell.push(spitze * ton);
    const e = o + (knick ? seiten : 0); if (knick) for (let s = 0; s < seiten; s++) { const t = (s + 1) % seiten; idx.push(o + s, o + t, e + s, o + t, e + t, e + s); }
    for (let s = 0; s < seiten; s++) idx.push(e + s, e + (s + 1) % seiten, e + seiten);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('hell', new THREE.Float32BufferAttribute(hell, 1)); o.setIndex(idx); o.userData = { ...g.userData }; return o;
}
/** Knochengewichte festlegen: fn(x, y, z) → [Knochen, Gewicht, Knochen, Gewicht, …] in Koordinaten des Teils. */
export const gewichte = (g, fn) => { g.userData.gew = fn; return g; };

// ---------- Farben ----------
export function ton(hex, f) { const k = (s) => Math.min(255, Math.round(((hex >> s) & 255) * f)); return (k(16) << 16) | (k(8) << 8) | k(0); }
const _c = new THREE.Color(), _h = {};
/** Grelle Farben auf fotografisch glaubwürdige Werte dämpfen (wie materials.js), Ergebnis sRGB 0…1. */
function natur(hex) {
  _c.setHex(hex).getHSL(_h, THREE.SRGBColorSpace); if (_h.h > 0.07 && _h.h < 0.18) _h.h -= 0.016; // Gelbtöne kippen im Himmelslicht sonst ins Grüne
  _c.setHSL(_h.h, (_h.s > 0.3 ? 0.3 + (_h.s - 0.3) * 0.55 : _h.s) * 0.78, Math.min(0.03 + _h.l * 0.86, 0.74), THREE.SRGBColorSpace);
  _c.convertLinearToSRGB(); return [_c.r, _c.g, _c.b];
}

// ---------- Bau: sammelt Teile, führt sie zu einer gehäuteten Geometrie zusammen ----------
export class Bau {
  constructor() { this.pos = []; this.nor = []; this.hell = []; this.ob = []; this.farbe = []; this.si = []; this.sw = []; this.idx = { rumpf: [], arme: [], kopf: [] }; this.farben = []; this.fest = []; }
  /** teil = Gelenkname, farbe = Hex oder Name eines Farbplatzes ('jacke', 'hose', …), ob = Oberfläche (siehe OB). */
  add(teil, farbe, ob, ...geos) {
    const [ox, oy, oz] = LAGE[teil], nr = OB_NR[ob]; if (nr === undefined) throw new Error('Oberfläche ' + ob);
    let fi = this.farben.indexOf(farbe); if (fi < 0) fi = this.farben.push(farbe) - 1;
    for (const g of geos.flat()) {
      const P = g.attributes.position, N = g.attributes.normal, H = g.attributes.hell, o = this.pos.length / 3, gew = g.userData.gew;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i); this.pos.push(x + ox, y + oy, z + oz); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); this.hell.push(H ? H.getX(i) : 1); this.ob.push(nr); this.farbe.push(fi);
        const k = [0, 0, 0, 0], w = [0, 0, 0, 0];
        if (gew) { const l = gew(x, y, z); let q = 0, s = 0; for (let j = 0; j < l.length && q < 4; j += 2) if (l[j + 1] > 0.001) { k[q] = NR[l[j]]; w[q++] = l[j + 1]; s += l[j + 1]; } for (let j = 0; j < 4; j++) w[j] /= s; } else { k[0] = NR[teil]; w[0] = 1; }
        this.si.push(...k); this.sw.push(...w);
      }
      const grp = g.userData.gruppe || gruppeVon(teil), ix = g.index ? g.index.array : null, m = ix ? ix.length : P.count, Y = (i) => this.pos[i * 3 + 1];
      for (let i = 0; i < m; i += 3) { const [a, b, c] = ix ? [ix[i] + o, ix[i + 1] + o, ix[i + 2] + o] : [i + o, i + o + 1, i + o + 2]; this.idx[grp === 'rumpf' && Math.max(Y(a), Y(b), Y(c)) > HALS_Y ? 'kopf' : grp].push(a, b, c); }
    }
    return this;
  }
  /** Durchsichtige Teile (Glas) bleiben eigene Meshes an ihrem Gelenk: fn() → Mesh. */
  glas(teil, geo, opt) { this.fest.push([teil, geo, opt]); return this; }
  fertig() {
    const n = this.pos.length / 3, B = (A, a, s, nz) => new THREE.BufferAttribute(A.from(a), s, nz), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { let r = 255; for (let j = 1; j < 4; j++) r -= sw[i * 4 + j] = Math.round(this.sw[i * 4 + j] * 255); sw[i * 4] = r; }
    const roh = { n, farben: this.farben, farbe: Uint8Array.from(this.farbe), hell: Float32Array.from(this.hell), ob: Uint8Array.from(this.ob), fest: this.fest,
      attr: { position: B(Float32Array, this.pos, 3), normal: B(Float32Array, this.nor, 3), skinIndex: B(Uint8Array, this.si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) }, stufen: [] };
    for (const z of [0, 0.023, 0.05, 0.1]) {
      const l = GRUPPEN.map((n) => (z ? this.vergroebern(this.idx[n], n === 'rumpf' ? z : z * 0.8) : this.idx[n])), alle = l.flat();
      roh.stufen.push({ index: new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(alle) : Uint32Array.from(alle), 1), rumpf: l[0].length, arme: l[0].length + l[1].length, alle: alle.length });
    }
    this.pos = this.nor = null; return roh;
  }
  // Fernstufe: Eckpunkte je Rasterzelle, Farbe und Normalenrichtung auf einen vorhandenen Punkt zusammenlegen
  vergroebern(ix, z) {
    const m = new Map(), P = this.pos, N = this.nor, v = (i) => {
      const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]), k = ax > ay && ax > az ? 0 : ay > az ? 1 : 2, r = N[i * 3 + k] < 0 ? k + 3 : k;
      const s = Math.round(P[i * 3] / z) + 128 + (Math.round(P[i * 3 + 1] / z) + 128) * 512 + (Math.round(P[i * 3 + 2] / z) + 128) * 262144 + ((z < 0.1 ? r + this.farbe[i] * 6 : this.farbe[i])) * 134217728; let q = m.get(s); if (q === undefined) m.set(s, q = i); return q; };
    const o = [], schon = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = v(ix[i]), b = v(ix[i + 1]), c = v(ix[i + 2]); if (a === b || b === c || a === c) continue; const k = Math.min(a, b, c) + ':' + (a + b + c) + ':' + Math.max(a, b, c); if (schon.has(k)) continue; schon.add(k); o.push(a, b, c); }
    return o;
  }
}
/** Farbattribut zu einem Rohling: plaetze = { jacke: hex, … }. */
export function faerbe(roh, plaetze) {
  const tab = roh.farben.map((f) => natur(typeof f === 'number' ? f : plaetze[f] ?? 0xff00ff)), a = new Uint8Array(roh.n * 4);
  for (let i = 0; i < roh.n; i++) { const c = tab[roh.farbe[i]], h = roh.hell[i]; for (let k = 0; k < 3; k++) a[i * 4 + k] = klemm(c[k] * h) * 255; a[i * 4 + 3] = roh.ob[i]; }
  return new THREE.BufferAttribute(a, 4, true);
}
const _o = new THREE.Vector3(), FERN = [0, 16, 48, 95];
/** Fernstufen richten sich nach der scheinbaren Größe (Zielfernrohr zählt mit). Kopf-Gelenk unsichtbar → Figur ohne Kopf. */
class FigurStufen extends THREE.LOD {
  update(cam) {
    const d = _o.setFromMatrixPosition(this.matrixWorld).distanceTo(_p.setFromMatrixPosition(cam.matrixWorld)) * (cam.isPerspectiveCamera ? Math.tan(cam.fov * 0.00872665) / 0.7 : 1); let k = 0;
    while (k < 3 && d >= FERN[k + 1]) k++;
    if (this.k !== k) { this.k = k; this.levels.forEach((l, i) => { l.object.visible = i === k; }); }
    const s = this.roh.stufen[k]; this.levels[k].object.geometry.setDrawRange(0, this.kopf.visible ? s.alle : s.arme);
  }
  /** Ich-Ansicht: der ganze Körper wirft Schatten, zu sehen ist nur der Rumpf ohne Hals, Arme und Kopf. */
  ego(an) {
    if (an && !this.sicht) { const v = this.levels[0].object, m = this.sicht = new THREE.SkinnedMesh(teilGeometrie(this.roh, 0, v.geometry.attributes.aFarbe), figurMat); m.geometry.setDrawRange(0, this.roh.stufen[0].rumpf); m.name = 'sicht'; m.receiveShadow = true; m.raycast = () => {}; m.boundingSphere = KUGEL.clone(); m.bind(v.skeleton, v.bindMatrix); this.add(m); }
    if (this.sicht) this.sicht.visible = an;
    for (const l of this.levels) l.object.material = an ? nurSchatten : figurMat;
  }
}
const KUGEL = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.75);
function teilGeometrie(roh, k, farbe) { const g = new THREE.BufferGeometry(); for (const a in roh.attr) g.setAttribute(a, roh.attr[a]); g.setAttribute('aFarbe', farbe); g.setIndex(roh.stufen[k].index); g.boundingSphere = KUGEL; return g; }
/** Hängt die gehäuteten Meshes unter root. teile = Gelenkgruppen nach Namen. */
export function haeute(root, teile, roh, farbe, mesh) {
  const sk = new THREE.Skeleton(KNOCHEN.map((n) => teile[n]), KNOCHEN.map((n) => new THREE.Matrix4().makeTranslation(-LAGE[n][0], -LAGE[n][1], -LAGE[n][2]))), eins = new THREE.Matrix4();
  const lod = new FigurStufen(); lod.name = 'koerper'; lod.roh = roh; lod.kopf = teile.head; lod.k = 0;
  roh.stufen.forEach((s, k) => {
    const m = new THREE.SkinnedMesh(teilGeometrie(roh, k, farbe), figurMat); m.name = 'figur'; m.castShadow = m.receiveShadow = true; m.boundingSphere = KUGEL.clone(); m.raycast = () => {}; m.bind(sk, eins); lod.addLevel(m, FERN[k]); m.visible = k === 0;
  });
  root.add(lod);
  for (const [teil, geo, opt] of roh.fest) { const m = mesh(geo, glasMat(opt)); m.name = 'glas'; m.castShadow = false; m.receiveShadow = false; teile[teil].add(m); }
  return lod;
}
const glasCache = new Map();
function glasMat(o) { const k = JSON.stringify(o); if (!glasCache.has(k)) glasCache.set(k, new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.03, metalness: 0, envMapIntensity: 1.6, premultipliedAlpha: false, ...o })); return glasCache.get(k); }
