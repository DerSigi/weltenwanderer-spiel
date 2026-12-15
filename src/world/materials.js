// Gemeinsame Cel-Shading-Materialien. Alle Modelle sollen diese nutzen,
// damit die Welt einheitlich aussieht.
import * as THREE from 'three';

let gradientMap = null;
function getGradient() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([90, 170, 255, 255]); // 3 harte Lichtstufen
  gradientMap = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

const cache = new Map();
/** Cel-Shading-Material in einer Farbe (Hex-Zahl oder CSS-String). */
export function toon(color, opts = {}) {
  const key = String(color) + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: getGradient(), ...opts });
  cache.set(key, m);
  return m;
}

/** Farbpalette der Welt – warm, leicht entsättigt, Aquarell-Anmutung. */
export const palette = {
  grass: 0x8fbf5a, grassDark: 0x5f8f3e, dirt: 0xb49564, sand: 0xe3d3a0,
  rock: 0x9a978f, rockDark: 0x6e6b66, snow: 0xf4f6f8, water: 0x4fa3c7,
  wood: 0x8a5a36, woodDark: 0x5e3b22, woodLight: 0xb98a5a,
  stone: 0xcfc6b4, stoneDark: 0x8f8778, plaster: 0xeee3cc,
  roofRed: 0xb5533c, roofBlue: 0x4f6f9a, roofGreen: 0x5f7f4a, thatch: 0xc9a55a,
  metal: 0x707a80, gold: 0xd8b04a, cloth: 0xc94a3a, clothBlue: 0x3f6fa8,
  ancientStone: 0xb9b3a3, glowCyan: 0x6fe3e8, leaf: 0x6ea84a, leafDark: 0x4c7e37,
};

/** Hilfsfunktion: Mesh mit Schatten erzeugen. */
export function mesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
