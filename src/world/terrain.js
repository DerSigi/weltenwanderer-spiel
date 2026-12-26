// Prozedurales Inselgelände: Hügel, Gebirge im Norden, Fluss, See, Meer ringsum.
import * as THREE from 'three';
import { TEX_GLSL } from './detail.js';
import { texUniforms } from '../render/texturen.js';
import { mitSpiegelung } from '../render/spiegelung.js';
import { makeNoise2D, fbm } from './noise.js';
import { palette } from './materials.js';
import { maps as EXTRA_MAPS, makeWorld } from './extra-maps/index.mjs';
import { STADTKARTEN, stadtWelt } from './extra-maps/staedte.mjs';

export const WATER_LEVEL = 0;

// ---------- Kartenkatalog ----------
// „insel“ ist die bisherige Lindenau-Insel (1600 m). Die Zusatzkarten aus extra-maps/
// reichen von −500 bis 500 m; ihr Gelände kommt aus makeWorld(id).heightAt (mit Dämmen).
export const DEFAULT_MAP = 'insel';
export const MAPS = [
  { id: DEFAULT_MAP, name: 'Lindenau-Insel', description: 'Dorf, Gebirge im Norden, Fluss und See. Die bewährte Insel.' },
  ...EXTRA_MAPS.map(({ id, name, description }) => ({ id, name, description })),
  ...STADTKARTEN.map(({ id, name, description, arena, bombe }) => ({ id, name, description, arena: !!arena, bombe: !!bombe })), // Stadtkarten (Format: extra-maps/stadt.mjs)
];
/** Karten für eine Spielart aus net/modi.js: kleine für die Runden-Modi (der Sprengsatz braucht `bombe`), große für Battle Royale und Surf (`gross`). */
export const kartenFuer = (art) => MAPS.filter(m => !!m.arena === (!!art.arena && !art.gross) && (!art.karte || art.karte === m.id) && (art.id !== 'bombe' || m.bombe));
/** Letzter Eintrag der Kartenwahl: Der Server lost vor jeder Runde eine Karte der Spielart aus (gamelogic.js, `auslosen`). */
export const ZUFALL = { id: 'zufall', name: 'Zufällige Karte', description: 'Vor jeder Runde wird eine neue Karte ausgelost.' };
export const cleanMap = (id) => MAPS.some(m => m.id === id) ? id : DEFAULT_MAP;
export const mapName = (id) => id === ZUFALL.id ? ZUFALL.name : (MAPS.find(m => m.id === id) || MAPS[0]).name;
const EXTRA_SIZE = 1040;
/** Seitenlänge der aktiven Karte (live, ändert sich mit setMap). */
export let WORLD_SIZE = 1600;
export let MAP_ID = DEFAULT_MAP;
let extra = null;
/** Übungsplatz/Lobby-Treffpunkt der aktiven Karte (wird von setMap angepasst). */
export const LOBBY = { x: 40, z: 418, r: 14 };
/** Aktive Zusatzkarte ({ pois, roads, colors, heightAt, … }) oder null für die Lindenau-Insel. */
export const extraMap = () => extra;
/** Punkt ins umgrenzte Spielfeld rücken, rand = Abstand zur unsichtbaren Mauer. Die haben nur Karten mit Altstadt (Ahrweiler), dahinter ist Kulisse. */
export function insSpielfeld(x, z, rand = 0) {
  const f = extra?.altstadt && extra.zellen?.[0]; if (!f) return [x, z];
  const a = f.w / 2 - rand, b = f.d / 2 - rand; return [Math.max(f.x - a, Math.min(f.x + a, x)), Math.max(f.z - b, Math.min(f.z + b, z))];
}
/** Index des Orts, der auf Zusatzkarten als Übungsplatz dient: der südlichste. */
export function lobbyPoiIndex(w) { let best = 0; w.pois.forEach((p, i) => { if (p[2] > w.pois[best][2]) best = i; }); return best; }
/** Wechselt das Gelände. Gebäude, Wege und Bauplätze baut erst buildWorld neu auf. */
export function setMap(id) {
  id = cleanMap(id); MAP_ID = id;
  extra = id === DEFAULT_MAP ? null : STADTKARTEN.some(m => m.id === id) ? stadtWelt(id) : makeWorld(id);
  WORLD_SIZE = extra ? extra.size || EXTRA_SIZE : 1600;
  if (extra?.lobby) Object.assign(LOBBY, extra.lobby);
  else if (extra) { const [, x, z] = extra.pois[lobbyPoiIndex(extra)]; Object.assign(LOBBY, { x, z }); }
  else Object.assign(LOBBY, { x: 40, z: 418 });
  return id;
}
function extraHeight(x, z) {
  if (extra.stadt) return extra.heightAt(x, z);
  const m = Math.max(Math.abs(x), Math.abs(z));
  if (m <= 500) return extra.heightAt(x, z);
  const cx = Math.max(-500, Math.min(500, x)), cz = Math.max(-500, Math.min(500, z));
  return Math.min(extra.heightAt(cx, cz), 0) - Math.min(15, (m - 500) * 0.1);
}
const hex = (s) => s.slice(1).match(/../g).map(v => parseInt(v, 16));
/** Farbe loser Felsen auf der aktiven Karte { farbe, flechten 0..1 }: gemischt aus Grau und dem Hochland der Karte, damit sie aus demselben Gestein wirken wie der Boden. */
export function gestein() {
  if (!extra || extra.stadt) return undefined;
  const c = new THREE.Color(extra.colors[3]), h = c.getHSL({}, THREE.SRGBColorSpace), warm = h.h < 0.14;
  return { farbe: new THREE.Color().setHSL(warm ? 0.065 : h.h, warm ? 0.30 : 0.05, warm ? 0.35 : 0.52, THREE.SRGBColorSpace).lerp(new THREE.Color(0x89857a), warm ? 0.12 : 0.5).getHex(), flechten: warm ? 0.15 : 1 };
}
/** Kartenfarbe (Minikarte/Inselkarte) einer Zusatzkarte, sonst null. Auf Stadtkarten mit x, z: Straße, Gehweg, Haus, Park. */
export function extraMapColor(h, x, z) {
  if (!extra) return null;
  if (extra.stadt && x != null) { const f = extra.kartenfarbe(x, z); if (f) return f; }
  const c = extra.colors.map(hex), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
  if (h < WATER_LEVEL) return mix(c[0], c[0].map(v => v * 0.6), -h / 15);
  if (h < 2) return c[1];
  if (h < 18) return mix(c[2], c[3], (h - 8) / 10);
  return mix(c[3], c[4], (h - 26) / 14);
}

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
  if (extra) return extraHeight(x, z);
  let h = 20 + fbm(n1, x / 420, z / 420, 4) * 22 + fbm(n2, x / 110, z / 110, 3) * 5;
  // Gebirge im Norden (z negativ)
  // Rauschen an den Übergängen nur dort rechnen, wo es etwas ändern kann (Reserve 1,5 × Ausschlag)
  const m = z > 30 ? 0 : smooth(-150, -560, z + fbm(n3, x / 300, 0, 2) * 120);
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
  let dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < LAKE.r * 1.35 + 45) dl += fbm(n4, x / 80, z / 80, 2) * 30;
  h = lerp(-8, h, smooth(LAKE.r * 0.7, LAKE.r * 1.35, dl));
  // Fluss
  let dr = distToPolyline(x, z, RIVER); if (dr < 31) dr += fbm(n4, x / 60, z / 60, 2) * 6;
  h = lerp(-3.5, h, smooth(4, 22, dr));
  // Insel-Rand → Meer
  const de = Math.max(Math.abs(x), Math.abs(z)) * 0.6 + Math.hypot(x, z) * 0.4;
  if (de > 470) h = lerp(h, -25, smooth(560, 760, de + fbm(n2, x / 200, z / 200, 2) * 60));
  return h;
}

// Bauplätze: { x, z, r, h }
export const pads = [];
export function addPad(x, z, r, h = rawHeight(x, z)) { pads.push({ x, z, r, h }); return h; }

export function heightAt(x, z, liste = pads) {
  let h = rawHeight(x, z);
  for (const p of liste) {
    if (Math.abs(x-p.x)>p.r+14 || Math.abs(z-p.z)>p.r+14) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 14) h = lerp(p.h, h, smooth(p.r, p.r + 14, d));
  }
  return h;
}

export function roadDist(x, z, wege = ROADS) {
  let best = 1e18;
  for (const r of wege) for (let i = 0; i < r.length - 1; i++) {
    const ax = r[i][0], az = r[i][1], bx = r[i + 1][0], bz = r[i + 1][1];
    // Abstand zum umschließenden Rechteck: weit entfernte Wegstücke gar nicht erst ausrechnen
    const ex = ax < bx ? (x < ax ? ax - x : x > bx ? x - bx : 0) : (x < bx ? bx - x : x > ax ? x - ax : 0), ez = az < bz ? (z < az ? az - z : z > bz ? z - bz : 0) : (z < bz ? bz - z : z > az ? z - az : 0);
    if (ex * ex + ez * ez >= best) continue;
    const dx = bx - ax, dz = bz - az; let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz; if (d < best) best = d;
  }
  return Math.sqrt(best);
}
/** Quadratisches Raster in der xz-Ebene, Aufbau wie eine gedrehte PlaneGeometry, aber ohne deren Millionen Zwischenwerte. */
function rasterNetz(groesse, segmente) {
  const n = segmente + 1, P = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), I = new Uint32Array(segmente * segmente * 6), s = groesse / segmente, h = groesse / 2;
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { P[k * 3] = i * s - h; P[k * 3 + 2] = j * s - h; U[k * 2] = i / segmente; U[k * 2 + 1] = 1 - j / segmente; }
  for (let j = 0, k = 0; j < segmente; j++) for (let i = 0; i < segmente; i++) { const a = j * n + i, b = a + n; I[k++] = a; I[k++] = b; I[k++] = a + 1; I[k++] = b; I[k++] = b + 1; I[k++] = a + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.raster = true; return g;
}
export function riverDist(x, z) { return distToPolyline(x, z, RIVER); }

export function createTerrain(segments = 400, collisionOnly = false) {
  const geo = rasterNetz(WORLD_SIZE, segments);
  const pos = geo.attributes.position;
  const hoehe = extra?.gelaende || heightAt; // Stadt: das Gelände liegt knapp unter Straßen und Gehwegen (die baut stadt.js)
  // Je Rasterzeile nur die Bauplätze und Wegstücke prüfen, die sie berühren (n = Punkte je Zeile)
  const n = segments + 1, PA = pos.array, platzZeile = (z, rand) => pads.filter(p => Math.abs(z - p.z) <= p.r + rand), wegZeile = (z) => ROADS.flatMap(r => r.slice(1).map((b, i) => [r[i], b])).filter(([a, b]) => z > Math.min(a[1], b[1]) - 5 && z < Math.max(a[1], b[1]) + 5);
  for (let j = 0, i = 0; j < n; j++) { const z = PA[i * 3 + 2], nah = platzZeile(z, 14); for (let k = 0; k < n; k++, i++) PA[i * 3 + 1] = hoehe(PA[i * 3], z, nah); }
  if (collisionOnly) return new THREE.Mesh(geo);
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal; const colors = new Float32Array(pos.count * 3);
  // Anteile der Bodenarten je Punkt: Weg/Erde, Sand, Fels, Schnee (Rest: Gras)
  const boden = new Float32Array(pos.count * 4);
  const c = new THREE.Color(), tmp = new THREE.Color();
  const C = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, new THREE.Color(v)]));
  const dryGrass = new THREE.Color(0x8a8648), moss = new THREE.Color(0x4a5a2e), scree = new THREE.Color(0x8d877c), wetSand = new THREE.Color(0x8c7c5c), rockWarm = new THREE.Color(0x857462);
  // Zusatzkarten: Farben aus dem Kartenmodul (Wasser, Strand, Boden, Hochland, Gipfel)
  // Für den Boden werden die plakativen Kartenfarben auf natürliche Töne gebracht (die Übersichtskarte behält sie)
  const hsl = {}, MC = extra && extra.colors.map((s, i) => {
    const f = new THREE.Color(s); f.getHSL(hsl, THREE.SRGBColorSpace); if (i === 0 || hsl.l > 0.82) return f;
    const gruen = hsl.h > 0.18 && hsl.h < 0.55;
    return f.setHSL(gruen ? hsl.h + (0.215 - hsl.h) * 0.94 : hsl.h, gruen ? 0.26 + Math.min(hsl.s, 0.3) * 0.2 : Math.min(hsl.s, hsl.h > 0.5 ? 0.09 : 0.27), Math.min(hsl.l * 0.85, gruen ? 0.28 : 0.45), THREE.SRGBColorSpace); // gleiche Helligkeit und Sättigung wie die Wiesen der Insel, nur der Farbton bleibt je Karte
  });
  if (MC) {
    C.sand.copy(MC[1]); C.grass.copy(MC[2]); C.grassDark.copy(MC[2]).multiplyScalar(0.78);
    dryGrass.copy(MC[2]).lerp(MC[1], 0.35); moss.copy(MC[2]).lerp(MC[3], 0.3).multiplyScalar(0.85);
    if (!extra.stadt) C.dirt.lerp(MC[3], 0.45); // Wege aus der Erde der Karte
    wetSand.copy(MC[1]).multiplyScalar(0.72); C.rock.lerp(MC[3], 0.45); rockWarm.copy(MC[3]).lerp(MC[4], 0.3);
  }
  const heu = new THREE.Color(0x8d8350), saat = new THREE.Color(0x556b2c), klee = new THREE.Color(0x3f5426), waldboden = new THREE.Color(0x39401f), wald = makeNoise2D(77);
  let plaetze, wege; const ufer = extra?.ufer ?? 0; // Bach und Fluss: um so viele Meter schmalerer Sandstreifen als am Meer
  for (let i = 0; i < pos.count; i++) {
    const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2], slope = 1 - nrm.getY(i);
    if (i % n === 0) { plaetze = platzZeile(z, 0); wege = wegZeile(z); }
    const v = fbm(n2, x / 60, z / 60, 3), v2 = fbm(n5, x / 18, z / 18, 2);
    c.copy(C.grass).lerp(C.grassDark, smooth(-0.3, 0.5, v) * 0.7);
    c.lerp(dryGrass, smooth(0.15, 0.7, fbm(n1, x / 150, z / 150, 2)) * 0.55);
    c.lerp(moss, smooth(0.2, 0.6, v2) * 0.25);
    if (!MC) { // Flur: Mähwiesen, Klee und Saat als verzogene Parzellen, dazwischen dunkle Raine; unter dem Wald dunkler Boden
      const flur = smooth(0.22, 0.1, slope) * smooth(-190, -90, z) * smooth(70, 50, y) * smooth(3, 6, y), dicht = smooth(-0.02, 0.22, fbm(wald, x / 260, z / 260, 3));
      if (flur > 0) {
      const a = 0.42, fx = (x * Math.cos(a) + z * Math.sin(a) + n5(x / 170, z / 170) * 26) / 92, fz = (z * Math.cos(a) - x * Math.sin(a) + n6(x / 170, z / 170) * 26) / 58, ix = Math.floor(fx), iz = Math.floor(fz + (ix & 1) * 0.5);
      const zu = Math.abs(Math.sin(ix * 12.9898 + iz * 78.233) * 43758.5453) % 1, ux = fx - ix, uz = fz + (ix & 1) * 0.5 - iz, rain = Math.min(ux, 1 - ux) * 92, rain2 = Math.min(uz, 1 - uz) * 58;
      const k = flur * (1 - dicht * 0.8); c.lerp(zu < 0.3 ? heu : zu < 0.55 ? saat : klee, k * (zu < 0.3 ? 0.42 : 0.42) * (zu > 0.8 ? 0.2 : 1));
      c.lerp(waldboden, Math.max(dicht * 0.5, k * smooth(2.6, 0.6, Math.min(rain, rain2)) * 0.55));
      } else c.lerp(waldboden, dicht * 0.5);
    }
    const strand = y + ufer; if (strand < 2.6) c.lerp(C.sand, smooth(2.6, 1.0, strand));
    if (y < 0.6) c.lerp(wetSand, smooth(0.6, -0.5, y));
    const rd = wege.length ? roadDist(x, z, wege) : 1e9; let weg = smooth(4.2, 1.6, rd); if (rd < 4) c.lerp(C.dirt, smooth(4, 1.5, rd));
    for (const p of plaetze) { if (Math.abs(x-p.x)>p.r || Math.abs(z-p.z)>p.r) continue; const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) { const k = smooth(p.r, p.r * 0.35, d); c.lerp(C.dirt, k * 0.12); weg = Math.max(weg, k * 0.26); } }
    if (extra?.stadt) weg = Math.max(weg, 1 - extra.wiese(x, z));
    // Fels: steile Flächen, mit warmen/kalten Bändern (Gesteinsschichten)
    const rk = Math.max(smooth(0.38, 0.58, slope), y > 95 ? smooth(95, 135, y) * 0.75 : 0);
    if (rk > 0) {
    const strata = 0.5 + 0.5 * Math.sin(y * 0.9 + fbm(n4, x / 40, z / 40, 2) * 3);
    tmp.copy(C.rock).lerp(rockWarm, strata * 0.45).lerp(C.rockDark, smooth(0.1, 0.6, v2) * 0.4);
    c.lerp(tmp, rk);
    }
    // Geröll am Hangfuß im Gebirge
    if (y > 60 && slope > 0.18 && slope < 0.4) c.lerp(scree, smooth(60, 90, y) * 0.5);
    // Schnee: oben, in flachen Mulden länger, auf steilen Wänden nicht
    if (y > 150) c.lerp(C.snow, smooth(150, 185, y + v * 22) * smooth(0.62, 0.38, slope));
    if (MC) { c.lerp(MC[3], smooth(14, 30, y + v * 6) * 0.75); c.lerp(MC[4], smooth(32, 46, y + v * 5) * smooth(0.7, 0.4, slope) * 0.85); }
    if (y < -1) c.lerp(tmp.set(0x5e5640), 0.7);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    const sn = Math.max(y > 150 ? smooth(150, 185, y + v * 22) * smooth(0.62, 0.38, slope) : 0, MC && MC[4].r > 0.6 && MC[4].b > 0.6 ? smooth(32, 46, y + v * 5) * smooth(0.7, 0.4, slope) : 0);
    boden[i * 4] = weg; boden[i * 4 + 1] = smooth(2.9, 1.2, strand); boden[i * 4 + 2] = rk; boden[i * 4 + 3] = sn;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('boden', new THREE.BufferAttribute(boden, 4));
  const m = new THREE.Mesh(geo, terrainMaterial(extra && !extra.stadt ? 0.5 : 0.25));
  // In 64 Felder geteilt, die sich Punkte und Material teilen: nur Felder im Blick werden gezeichnet
  const F = 8, ix = geo.index.array, p = new THREE.Vector3();
  for (let fz = 0; fz < F; fz++) for (let fx = 0; fx < F; fx++) {
    const x0 = Math.floor(fx * segments / F), x1 = Math.floor((fx + 1) * segments / F), z0 = Math.floor(fz * segments / F), z1 = Math.floor((fz + 1) * segments / F), I = new Uint32Array((x1 - x0) * (z1 - z0) * 6);
    const box = new THREE.Box3(); let k = 0;
    for (let z = z0; z < z1; z++) { const a = (z * segments + x0) * 6, b = (z * segments + x1) * 6; I.set(ix.subarray(a, b), k); k += b - a; }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) box.expandByPoint(p.fromBufferAttribute(pos, z * (segments + 1) + x));
    const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const f = new THREE.Mesh(g, m.material); f.receiveShadow = true; f.castShadow = false; m.add(f);
  }
  m.layers.mask = 0; m.layers.enable = () => {}; // das Gesamtnetz bleibt nur für Kollision und Bodentextur, gezeichnet werden die Felder
  m.receiveShadow = true; m.castShadow = false;
  return m;
}

// Gelände-Shader: fünf Bodenarten aus der Textur-Sammlung, nach Höhe des Reliefs ineinander verzahnt.
// Nahe Kacheln und große Fernkacheln werden gemischt, damit sich nichts sichtbar wiederholt. Auf Wegen und
// Plätzen stehen Pfützen, die Himmel, Häuser und Figuren spiegeln.
const NOISE_GLSL = `
float tHash(vec2 p){ p = mod(p, 512.0); vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1,0)), u.x), mix(tHash(i + vec2(0,1)), tHash(i + vec2(1,1)), u.x), u.y); }
float tFbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * tNoise(p); p = p * 2.07 + 17.1; a *= 0.5; } return s / 0.9375; }
`;
const BODEN_GLSL = `
// Eine Bodenart zumischen: basis = Grundfarbe, die Textur liefert nur das Relief dazu (kontrast 0..1)
void bodenart(float lay, float g, vec2 p, float nah, vec3 basis, float kontrast, vec2 dx, vec2 dy, inout vec3 f, inout float ro, inout vec2 nn, inout float ges){
  if(g<.015) return; vec4 m=uMittel[int(lay)]; vec2 q=p.yx*.137+.3, qx=dx.yx*.137, qy=dy.yx*.137;
  vec3 b=textureGrad(uTexC,vec3(q,lay),qx,qy).rgb/m.rgb, u=textureGrad(uTexN,vec3(q,lay),qx,qy).rgb, a=b, t=u; vec2 n=(u.yx*2.0-1.0)*.4;
  if(nah>.01){ a=textureGrad(uTexC,vec3(p,lay),dx,dy).rgb/m.rgb; t=textureGrad(uTexN,vec3(p,lay),dx,dy).rgb; n+=(t.xy*2.0-1.0)*nah; }
  vec3 c=mix(mix(vec3(1.0),b,.6),a*mix(vec3(1.0),b,.35),nah); float h=dot(c,vec3(.33));
  float w=pow(g,1.6)*(.12+h*h); f+=basis*mix(vec3(1.0),c,kontrast)*w; ro+=mix(u.b,t.b,nah)*w; nn+=n*w; ges+=w;
}`;
function terrainMaterial(erde = 0.25) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms); sh.uniforms.uErde = { value: erde }; // Anteil der Kartenfarbe an Wegen und Erde
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 boden; varying vec3 vTerrainN; varying vec4 vBoden; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainN=normal; vBoden=boden; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uErde; varying vec3 vTerrainN; varying vec4 vBoden; varying vec3 vWPos; float bRauh, bPfuetze; vec3 bN;' + TEX_GLSL + NOISE_GLSL + BODEN_GLSL)
      .replace('#include <color_fragment>', `
        vec3 tint=vColor.rgb, gN=normalize(vTerrainN); float dist=length(vWPos-cameraPosition);
        float gross=tFbm(vWPos.xz*.045), mittel=tFbm(vWPos.xz*.31+7.0), nah=1.0-smoothstep(10.0,60.0,dist);
        // Wiese in der Ferne: Horste, Kräuter und Gebüsch als weiche Flecken, damit Hänge nicht glatt wirken
        float weit=smoothstep(25.0,120.0,dist), horst=tFbm(vWPos.xz*.11+3.0), busch=tNoise(vWPos.xz*.23+tNoise(vWPos.xz*.09)*3.0), hang=smoothstep(.95,.80,gN.y);
        vec4 B=vBoden; B.z+=hang*smoothstep(.42,.75,horst*.6+busch*.4)*.55; float wegMitte=smoothstep(.5,.95,B.x); B.x=smoothstep(.22,.66,B.x+(mittel-.5)*.6); B.y=smoothstep(.25,.75,B.y+(mittel-.5)*.5); B.z=smoothstep(.3,.62,B.z+(gross-.5)*.35); B.w=smoothstep(.35,.6,B.w+(mittel-.5)*.35);
        float wF=B.z, wS=B.w, wR=(1.0-wF); wF*=1.0-wS; wR*=1.0-wS; float wSand=B.y*wR; wR-=wSand; float wErde=B.x*wR, wGras=wR-wErde;
        vec2 q=vWPos.xz*.42, dx=dFdx(q), dy=dFdy(q); vec3 f=vec3(0.0); float ro=0.0, ges=0.0; vec2 nn=vec2(0.0);
        vec3 wiese=tint*mix(vec3(1.03,1.0,.80),vec3(.82,1.0,.82),gross)*mix(.80,1.22,mittel)*(1.0-weit*.5*smoothstep(.46,.70,horst))*(1.0-weit*.5*smoothstep(.55,.85,busch))*(1.0-hang*.22);
        bodenart(0.0,wGras,q*.9,nah,wiese,.62,dx*.9,dy*.9,f,ro,nn,ges);
        bodenart(1.0,wErde,q*.8,nah,uMittel[1].rgb*mix(vec3(1.0),tint/max(dot(tint,vec3(.333)),.02)*.9,uErde)*mix(1.0,clamp(dot(tint,vec3(.333))/.082,.8,1.7),step(.3,uErde)*.6)*vec3(.94,.99,1.0),.75,dx*.8,dy*.8,f,ro,nn,ges);
        bodenart(3.0,wSand,q*.7,nah,mix(uMittel[3].rgb,tint,.55),.8,dx*.7,dy*.7,f,ro,nn,ges); bodenart(4.0,wS,q*.5,nah,uMittel[4].rgb,.8,dx*.5,dy*.5,f,ro,nn,ges);
        bN=vec3(nn.x,0.0,nn.y);
        if(wF>.01){ vec4 a,b; vec3 na,nb; float fn=1.0-smoothstep(30.0,190.0,dist); dreiachs(vWPos*.17,gN,2.0,a,na); dreiachs(vWPos.yzx*.021+.4,gN.yzx,2.0,b,nb);
          vec3 c=mix(uMittel[2].rgb,tint,.5)*.80*mix(b.rgb,a.rgb*mix(vec3(1.0),b.rgb,.6),fn); float w=pow(wF,1.4)*(.2+a.g);
          float moos=smoothstep(.55,.8,gN.y+(horst-.5)*.5)*smoothstep(150.0,90.0,vWPos.y)*.55; c=mix(c,vec3(.075,.088,.038)*(.6+.8*a.g),moos); // Grasbänder auf Absätzen
          f+=c*w; ro+=mix(b.a,a.a,fn)*uMittel[2].a*w; bN+=(na*fn*1.3+nb.zxy*1.1)*w; ges+=w; }
        f/=ges; bRauh=ro/ges; bN/=ges; f*=mix(.86,1.14,gross);
        // Pfützen: wenige, nur in Mulden flacher Wege. Ruhiges Rauschen ohne Texturanteil gibt glatte Ränder; außen nasser Saum.
        float flach=smoothstep(.985,.997,gN.y), mulde=tFbm(vWPos.xz*vec2(.17,.20)+31.0)-(1.0-wegMitte)*.22, kw=max(fwidth(mulde)*1.2,.006);
        bPfuetze=smoothstep(.63,.63+kw,mulde)*flach*step(.001,wegMitte); float nassW=max(smoothstep(.50,.63,mulde)*flach*wErde,bPfuetze), tief=smoothstep(.63,.70,mulde);
        float ufer=(1.0-smoothstep(.10,.65,vWPos.y+(mittel-.5)*.35))*(1.0-wF); nassW=max(nassW,ufer);
        f*=mix(1.0,.48,nassW); bRauh=mix(bRauh,.30,nassW*.85); f=mix(f,f*vec3(.62,.58,.50)*mix(1.0,.45,tief),bPfuetze); bRauh=mix(bRauh,.05,bPfuetze); bN*=(1.0-bPfuetze)*(1.0-nassW*.55);
        diffuseColor.rgb=f;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(mix(normal,(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz,bPfuetze)+(viewMatrix*vec4(bN*.85,0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = bRauh;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularF90=mix(.35,1.0,smoothstep(.75,.35,bRauh)); material.specularColor=mix(material.specularColor,vec3(.075),bPfuetze); material.specularColorBlended=mix(material.specularColorBlended,vec3(.075),bPfuetze);`);
    mitSpiegelung(sh, 'vWPos', 0.42, 'gN');
  };
  return mat;
}
