// Prozedurales Inselgelände: Hügel, Gebirge im Norden, Fluss, See, Meer ringsum.
import * as THREE from 'three';
import { makeNoise2D, fbm } from './noise.js';
import { palette } from './materials.js';

export const WORLD_SIZE = 1600;
export const WATER_LEVEL = 0;

const n1 = makeNoise2D(7), n2 = makeNoise2D(13), n3 = makeNoise2D(29), n4 = makeNoise2D(51), n5 = makeNoise2D(63), n6 = makeNoise2D(87);
// Ridged-Multifraktal: scharfe Grate, nach oben feiner werdend (wirkt wie Erosion)
function ridgedMF(x, z, oct) {
  let sum = 0, amp = 0.5, f = 1, w = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    let r = 1 - Math.abs(n3(x * f, z * f)); r *= r; r *= w; w = Math.min(1, Math.max(0, r * 2));
    sum += r * amp; norm += amp; amp *= 0.5; f *= 2.03;
  }
  return sum / norm;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Fluss: vom Gebirge im Nordosten in den See im Südwesten
export const RIVER = [[330, -620], [300, -420], [230, -260], [170, -130], [60, -40], [-40, 60], [-150, 170], [-260, 260], [-330, 330]];
export const LAKE = { x: -380, z: 380, r: 150 };
// Wege (werden als Erdpfade eingefärbt)
export const ROADS = [];

function distToPolyline(x, z, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az; const l2 = dx * dx + dz * dz;
    let t = ((x - ax) * dx + (z - az) * dz) / l2; t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t - x, pz = az + dz * t - z; const d = px * px + pz * pz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

/** Rohhöhe ohne Bauplätze. */
export function rawHeight(x, z) {
  let h = 20 + fbm(n1, x / 420, z / 420, 4) * 22 + fbm(n2, x / 110, z / 110, 3) * 5;
  // Gebirge im Norden (z negativ)
  const m = smooth(-150, -560, z + fbm(n3, x / 300, 0, 2) * 120);
  if (m > 0) {
    // Domain-Warping für verzweigte Täler, dann Ridged-Multifraktal
    const wx = x + fbm(n5, x / 380, z / 380, 3) * 90, wz = z + fbm(n6, x / 380, z / 380, 3) * 90;
    const ridged = ridgedMF(wx / 260, wz / 260, 6);
    // Massiv: breite, weiche Grundform; Grate nur darauf → keine Nadelspitzen
    const massif = smooth(-0.35, 0.55, fbm(n1, x / 420 + 3, z / 420, 3)) * 0.75 + 0.25;
    const peaks = massif * (95 + massif * 85) + ridged * massif * 80;
    // Felsdetail: Rinnen und Stufen
    const gully = (1 - Math.abs(fbm(n4, wx / 38, wz / 38, 3))) * 6 + fbm(n2, x / 14, z / 14, 2) * 1.8;
    h += m * (peaks + 10 + gully * smooth(0.2, 0.6, ridged) * massif + fbm(n2, x / 90, z / 90, 2) * 8);
  }
  // feine Bodenwellen überall
  h += fbm(n6, x / 32, z / 32, 3) * 0.9;
  // Hügel für Ruinen / Wachturm
  h += 28 * Math.exp(-((x + 260) ** 2 + (z + 210) ** 2) / (2 * 70 ** 2));
  h += 22 * Math.exp(-((x - 300) ** 2 + (z + 60) ** 2) / (2 * 50 ** 2));
  // See
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z) + fbm(n4, x / 80, z / 80, 2) * 30;
  h = lerp(-8, h, smooth(LAKE.r * 0.7, LAKE.r * 1.35, dl));
  // Fluss
  const dr = distToPolyline(x, z, RIVER) + fbm(n4, x / 60, z / 60, 2) * 6;
  h = lerp(-3.5, h, smooth(4, 22, dr));
  // Insel-Rand → Meer
  const de = Math.max(Math.abs(x), Math.abs(z)) * 0.6 + Math.hypot(x, z) * 0.4;
  h = lerp(h, -25, smooth(560, 760, de + fbm(n2, x / 200, z / 200, 2) * 60));
  return h;
}

// Bauplätze: { x, z, r, h }
export const pads = [];
export function addPad(x, z, r, h = rawHeight(x, z)) { pads.push({ x, z, r, h }); return h; }

export function heightAt(x, z) {
  let h = rawHeight(x, z);
  for (const p of pads) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 14) h = lerp(p.h, h, smooth(p.r, p.r + 14, d));
  }
  return h;
}

export function roadDist(x, z) {
  let d = 1e9; for (const r of ROADS) d = Math.min(d, distToPolyline(x, z, r)); return d;
}
export function riverDist(x, z) { return distToPolyline(x, z, RIVER); }

export function createTerrain(segments = 400) {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal; const colors = new Float32Array(pos.count * 3);
  const rocky = new Float32Array(pos.count);
  const c = new THREE.Color(), tmp = new THREE.Color();
  const C = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, new THREE.Color(v)]));
  const dryGrass = new THREE.Color(0x8a8648), moss = new THREE.Color(0x4a5a2e), scree = new THREE.Color(0x8d877c), wetSand = new THREE.Color(0x8c7c5c), rockWarm = new THREE.Color(0x857462);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), slope = 1 - nrm.getY(i);
    const v = fbm(n2, x / 60, z / 60, 3), v2 = fbm(n5, x / 18, z / 18, 2);
    c.copy(C.grass).lerp(C.grassDark, smooth(-0.3, 0.5, v) * 0.7);
    c.lerp(dryGrass, smooth(0.15, 0.7, fbm(n1, x / 150, z / 150, 2)) * 0.55);
    c.lerp(moss, smooth(0.2, 0.6, v2) * 0.25);
    if (y < 2.6) c.lerp(C.sand, smooth(2.6, 1.0, y));
    if (y < 0.6) c.lerp(wetSand, smooth(0.6, -0.5, y));
    const rd = roadDist(x, z); if (rd < 4) c.lerp(C.dirt, smooth(4, 1.5, rd));
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) c.lerp(C.dirt, smooth(p.r, p.r * 0.4, d) * 0.4); }
    // Fels: steile Flächen, mit warmen/kalten Bändern (Gesteinsschichten)
    const strata = 0.5 + 0.5 * Math.sin(y * 0.9 + fbm(n4, x / 40, z / 40, 2) * 3);
    tmp.copy(C.rock).lerp(rockWarm, strata * 0.45).lerp(C.rockDark, smooth(0.1, 0.6, v2) * 0.4);
    const rk = Math.max(smooth(0.38, 0.58, slope), y > 95 ? smooth(95, 135, y) * 0.75 : 0);
    c.lerp(tmp, rk);
    // Geröll am Hangfuß im Gebirge
    if (y > 60 && slope > 0.18 && slope < 0.4) c.lerp(scree, smooth(60, 90, y) * 0.5);
    // Schnee: oben, in flachen Mulden länger, auf steilen Wänden nicht
    if (y > 150) c.lerp(C.snow, smooth(150, 185, y + v * 22) * smooth(0.62, 0.38, slope));
    if (y < -1) c.lerp(tmp.set(0x5e5640), 0.7);
    colors.set([c.r, c.g, c.b], i * 3); rocky[i] = rk;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('rocky', new THREE.BufferAttribute(rocky, 1));
  const m = new THREE.Mesh(geo, terrainMaterial());
  m.receiveShadow = true; m.castShadow = false;
  return m;
}

// Gelände-Shader: PBR + prozedurale Detailfarbe und Detail-Normalen (Fels, Gras) im Fragment-Shader
const NOISE_GLSL = `
float tHash(vec2 p){ p = mod(p, 512.0); vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1,0)), u.x), mix(tHash(i + vec2(0,1)), tHash(i + vec2(1,1)), u.x), u.y); }
float tFbm3(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ s += a * tNoise(p); p = p * 2.07 + 17.1; a *= 0.5; } return s / 0.875; }
float tFbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * tNoise(p); p = p * 2.07 + 17.1; a *= 0.5; } return s; }
`;
function terrainMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float rocky; varying float vRocky; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRocky = rocky; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRocky; varying vec3 vWPos;' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist = length(vWPos - cameraPosition);
        float fade = 1.0 - smoothstep(60.0, 260.0, dist);
        float big = tFbm(vWPos.xz * 0.045);
        float fine = tFbm3(vWPos.xz * 0.35);
        float grassN = mix(0.82, 1.14, fine) * mix(0.9, 1.08, big);
        float rockN = mix(0.72, 1.2, tFbm(vec2(vWPos.x + vWPos.z, vWPos.y * 2.5) * 0.35)) * mix(0.85, 1.1, fine);
        diffuseColor.rgb *= mix(mix(1.0, grassN, fade * 0.9 + 0.1), rockN, vRocky);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float e = 0.12; vec2 q = vWPos.xz * mix(0.35, 0.3, vRocky);
          float h0 = tFbm3(q), hx = tFbm3(q + vec2(e, 0.0)), hz = tFbm3(q + vec2(0.0, e));
          float str = mix(0.25, 1.4, vRocky) * (1.0 - smoothstep(25.0, mix(90.0, 220.0, vRocky), length(vWPos - cameraPosition)));
          vec3 pert = vec3(hx - h0, 0.0, hz - h0) / e * str;
          normal = normalize(normal - (viewMatrix * vec4(pert, 0.0)).xyz);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.78, vRocky);');
  };
  return mat;
}
