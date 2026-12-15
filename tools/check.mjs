// Prüft ein Modellmodul: node tools/check.mjs src/buildings/xyz.js
import * as THREE from 'three';
import { toon, palette, mesh } from '../src/world/materials.js';
import { makeRng } from '../src/world/noise.js';
import path from 'node:path';
const file = path.resolve(process.argv[2]);
const mod = await import(file);
const fns = Object.entries(mod).filter(([, v]) => typeof v === 'function');
for (const [name, fn] of fns) {
  const g = fn({ THREE, toon, palette, mesh, rng: makeRng(42) });
  if (!(g instanceof THREE.Object3D)) { console.log(name, '-> kein Object3D'); continue; }
  let tris = 0, meshes = 0; const box = new THREE.Box3().setFromObject(g);
  g.traverse(o => { if (o.isMesh) { meshes++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } });
  const s = box.getSize(new THREE.Vector3());
  console.log(`${name}: meshes=${meshes} tris=${tris|0} size=${s.x.toFixed(1)}x${s.y.toFixed(1)}x${s.z.toFixed(1)} minY=${box.min.y.toFixed(2)} footprint=${g.userData.footprint} name=${g.userData.name}`);
}
