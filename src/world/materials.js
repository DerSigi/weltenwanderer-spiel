import { finishSurface, lampenlicht } from './detail.js';
import * as THREE from 'three';

const cache = new Map();
const METALS = new Set([0x707a80, 0xd8b04a]);
/** Farbpalette der Welt – natürliche, gedeckte Töne. */
export const palette = {
  grass: 0x4c5a2c, grassDark: 0x3b4722, dirt: 0x5f4f3b, sand: 0xb3a37e,
  rock: 0x6a665f, rockDark: 0x44413d, snow: 0xe8edf2, water: 0x16302f,
  wood: 0x73543a, woodDark: 0x4a3526, woodLight: 0x9a7c5a,
  stone: 0xa59d8d, stoneDark: 0x77705f, plaster: 0xc9bfaa,
  roofRed: 0x7d4635, roofBlue: 0x47505c, roofGreen: 0x4f5746, thatch: 0x8f7b51,
  metal: 0x707a80, gold: 0xd8b04a, cloth: 0x86392c, clothBlue: 0x3b4f68,
  ancientStone: 0x948d7d, glowCyan: 0x6fe3e8, leaf: 0x4c5f2f, leafDark: 0x33452a,
};
// Oberfläche je Palettenfarbe: Textur-Ebene, Kacheln je Meter, Normalenstärke
const P = palette;
const OBERFLAECHE = new Map([
  ...[P.wood, P.woodDark, P.woodLight].map(c => [c, { surf: 'holz', kachel: 0.7, staerke: 0.9 }]),
  ...[P.stone, P.stoneDark, P.ancientStone, P.rock, P.rockDark].map(c => [c, { surf: 'stein', kachel: 0.55, staerke: 1.1 }]),
  [P.plaster, { surf: 'putz', kachel: 0.42, staerke: 0.9 }],
  ...[P.roofRed, P.roofBlue, P.roofGreen].map(c => [c, { surf: 'ziegel', kachel: 0.9, staerke: 0.9 }]),
  [P.thatch, { surf: 'holz', kachel: 1.6, staerke: 1.3 }],
  ...[P.cloth, P.clothBlue].map(c => [c, { surf: 'stoff', kachel: 3, staerke: 0.8 }]),
  ...[P.dirt, P.sand].map(c => [c, { surf: 'erde', kachel: 0.5, staerke: 1 }]),
]);
// Grelle Farben auf fotografisch glaubwürdige Werte bringen (Farbton bleibt, Sättigung und Helligkeit gedämpft)
const _hsl = {};
export function natuerlich(color) {
  const c = new THREE.Color(color); c.getHSL(_hsl, THREE.SRGBColorSpace);
  return c.setHSL(_hsl.h, _hsl.s > 0.3 ? 0.3 + (_hsl.s - 0.3) * 0.55 : _hsl.s, Math.min(0.03 + _hsl.l * 0.9, 0.86), THREE.SRGBColorSpace);
}
/** Realistisches PBR-Material (MeshStandardMaterial, gecacht). Zusätzlich zu den three-Optionen:
 *  surf (Textur-Ebene, siehe src/render/texturen.js; false = ohne Textur), kachel, staerke, farbe, kanten, spiegel, wetter (Verwitterung an Gebäuden, siehe detail.js), roh (Farbe nicht dämpfen), raumlicht (leuchtet nur, solange im Raum Licht an ist). */
export function pbr(color, opts = {}) {
  const key = 'p' + String(color) + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const { surf, kachel, staerke, farbe, kanten, spiegel, wetter, roh, raumlicht, ...rest } = opts;
  const metal = (rest.metalness ?? 0) > 0.5, glow = rest.emissive != null && rest.emissiveIntensity !== 0;
  const m = new THREE.MeshStandardMaterial({ color: roh || glow || rest.vertexColors ? color : natuerlich(color), roughness: 0.85, metalness: 0, ...rest });
  if (glow) m.emissiveIntensity = (rest.emissiveIntensity ?? 1) * 1.6;
  const std = OBERFLAECHE.get(color) || (metal ? { surf: 'metall', kachel: 1.6, staerke: 0.5, kanten: 0.7 } : { surf: 'polymer', kachel: 1.6, staerke: 0.35 });
  const glas = !metal && (rest.roughness ?? 1) < 0.2;
  if (surf !== false && !rest.map) finishSurface(m, { ...std, ...(glas ? { farbe: 0, staerke: 0.06, spiegel: true } : {}), ...Object.fromEntries(Object.entries({ surf, kachel, staerke, farbe, kanten, spiegel, wetter }).filter(([, v]) => v !== undefined)) });
  if (raumlicht) lampenlicht(m);
  cache.set(key, m);
  return m;
}
/** Früher Cel-Shading. Heißt aus Kompatibilitätsgründen weiter so, liefert jetzt aber
 *  ein realistisches PBR-Material. Metallfarben der Palette werden automatisch metallisch. */
export function toon(color, opts = {}) {
  const { gradientMap, ...rest } = opts;
  const metal = typeof color === 'number' && METALS.has(color);
  return pbr(color, { roughness: metal ? 0.42 : 0.82, metalness: metal ? 0.85 : 0, ...rest });
}

/** Hilfsfunktion: Mesh mit Schatten erzeugen. */
export function mesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
