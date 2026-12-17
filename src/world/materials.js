import { finishSurface } from './detail.js';
import * as THREE from 'three';

const timber=new Set([0x8a5a36,0x5e3b22,0xb98a5a]);
const masonry=new Set([0xcfc6b4,0x8f8778,0xeee3cc,0xb9b3a3,0x6a665f,0x44413d]);
const cache = new Map();
const METALS = new Set([0x707a80, 0xd8b04a]);
/** Realistisches PBR-Material (MeshStandardMaterial, gecacht). */
export function pbr(color, opts = {}) {
  const key = 'p' + String(color) + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
  if(timber.has(color) || masonry.has(color)) finishSurface(m,timber.has(color));
  cache.set(key, m);
  return m;
}
/** Früher Cel-Shading. Heißt aus Kompatibilitätsgründen weiter so, liefert jetzt aber
 *  ein realistisches PBR-Material. Metallfarben der Palette werden automatisch metallisch. */
export function toon(color, opts = {}) {
  const { gradientMap, ...rest } = opts;
  const metal = typeof color === 'number' && METALS.has(color);
  return pbr(color, { roughness: metal ? 0.38 : 0.82, metalness: metal ? 0.75 : 0, ...rest });
}

/** Farbpalette der Welt – natürliche, realistische Töne. */
export const palette = {
  grass: 0x4e6c2a, grassDark: 0x3c5622, dirt: 0x7d6446, sand: 0xc2b28a,
  rock: 0x6a665f, rockDark: 0x44413d, snow: 0xeef2f6, water: 0x1f4a5a,
  wood: 0x8a5a36, woodDark: 0x5e3b22, woodLight: 0xb98a5a,
  stone: 0xcfc6b4, stoneDark: 0x8f8778, plaster: 0xeee3cc,
  roofRed: 0xb5533c, roofBlue: 0x4f6f9a, roofGreen: 0x5f7f4a, thatch: 0xc9a55a,
  metal: 0x707a80, gold: 0xd8b04a, cloth: 0xc94a3a, clothBlue: 0x3f6fa8,
  ancientStone: 0xb9b3a3, glowCyan: 0x6fe3e8, leaf: 0x4f7a32, leafDark: 0x34552a,
};

/** Hilfsfunktion: Mesh mit Schatten erzeugen. */
export function mesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
