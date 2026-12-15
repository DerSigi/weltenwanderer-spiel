// Prozedurales Inselgelände: Hügel, Gebirge im Norden, Fluss, See, Meer ringsum.
import * as THREE from 'three';
import { makeNoise2D, fbm } from './noise.js';
import { toon, palette } from './materials.js';

export const WORLD_SIZE = 1600;
export const WATER_LEVEL = 0;

const n1 = makeNoise2D(7), n2 = makeNoise2D(13), n3 = makeNoise2D(29), n4 = makeNoise2D(51);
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
  const ridged = 1 - Math.abs(fbm(n3, x / 260, z / 260, 4));
  const big = 0.5 + 0.5 * fbm(n1, x / 500 + 3, z / 500, 2);
  h += m * (Math.pow(ridged, 2.2) * (110 + big * 120) + 25 + fbm(n2, x / 90, z / 90, 2) * 8);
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
  const c = new THREE.Color(), tmp = new THREE.Color();
  const C = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, new THREE.Color(v)]));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), slope = 1 - nrm.getY(i);
    const v = fbm(n2, x / 60, z / 60, 2);
    c.copy(C.grass).lerp(C.grassDark, smooth(-0.3, 0.5, v) * 0.6);
    c.lerp(tmp.set(0xb7c46a), smooth(0.2, 0.7, fbm(n1, x / 150, z / 150, 2)) * 0.5); // trockene Wiesen
    if (y < 2.2) c.lerp(C.sand, smooth(2.2, 0.8, y));
    const rd = roadDist(x, z); if (rd < 4) c.lerp(C.dirt, smooth(4, 1.5, rd));
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) c.lerp(C.dirt, smooth(p.r, p.r * 0.4, d) * 0.35); }
    c.lerp(C.rock, smooth(0.42, 0.6, slope));
    c.lerp(C.rockDark, smooth(0.65, 0.85, slope) * 0.6);
    if (y > 90) c.lerp(C.rock, smooth(90, 125, y) * 0.7);
    if (y > 125) c.lerp(C.snow, smooth(125, 145, y + v * 15) * smooth(0.75, 0.5, slope));
    if (y < -1) c.lerp(tmp.set(0x8a8060), 0.6);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const m = new THREE.Mesh(geo, toon(0xffffff, { vertexColors: true }));
  m.receiveShadow = true; m.castShadow = false;
  return m;
}
