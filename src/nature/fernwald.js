// Fernbewuchs: tausende kleine Bäume und Büsche aus wenigen Laubkarten, ein einziger Zeichenaufruf. Sie füllen Wälder und Hänge in
// der Ferne auf und schrumpfen beim Näherkommen weg, bevor man sie erreicht (dort stehen dann die ausmodellierten Bäume).
import * as THREE from 'three';
import { makeNoise2D, fbm, makeRng } from '../world/noise.js';
import { laubTextur } from '../render/texturen.js';

const NAH = [210, 330]; // m: darunter unsichtbar, darüber voll
export function karten(nadel) { // drei gekreuzte Karten, Lichtnormalen rund um die Krone; Einheitsgröße: 1 hoch, etwa 1 breit
  const P = [], N = [], U = [], I = [], u0 = nadel ? 0.02 : 0.02, v0 = nadel ? 0.02 : 0.52;
  for (let i = 0; i < 3; i++) {
    const a = i * 1.047, x = Math.cos(a), z = Math.sin(a), q = P.length / 3;
    const pkt = nadel ? [[-0.24, 0], [0.24, 0], [0.13, 0.55], [-0.13, 0.55], [0, 1.08]] : [[-0.42, 0.1], [0.42, 0.1], [0.5, 0.62], [-0.5, 0.62], [0.26, 1], [-0.26, 1]];
    for (const [r, y] of pkt) { P.push(x * r, y, z * r); const l = Math.hypot(r * 1.6, y - 0.3, 0.35); N.push(x * r * 1.6 / l + z * 0.1, (y - 0.3 + 0.35) / l, z * r * 1.6 / l - x * 0.1); U.push(u0 + (r + 0.5) * 0.46, v0 + Math.min(1, y) * 0.46); }
    I.push(q, q + 1, q + 2, q, q + 2, q + 3, q + 3, q + 2, q + 4); if (!nadel) I.push(q + 3, q + 4, q + 5);
  }
  return [P, N, U, I];
}
/** boden = Bodentextur (Höhe, Wiesenanteil), menge = Pflanzenmenge der Karte. */
export function createFernwald(boden, menge) {
  const [P, N, U, I] = karten(false), [P2, N2, U2, I2] = karten(true), nv = P.length / 3, art = new Float32Array(nv + P2.length / 3).fill(1, nv);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P2], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...N, ...N2], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([...U, ...U2], 2)); g.setAttribute('art', new THREE.BufferAttribute(art, 1)); g.setIndex([...I, ...I2.map(i => i + nv)]);
  const D = boden.image.data, n = boden.image.width, w = boden.userData.welt, rng = makeRng(4242), wald = makeNoise2D(77), hang = makeNoise2D(91), O = [], Z = [], ziel = Math.round(6500 * Math.min(1.3, menge) * (w / 1600) ** 2);
  for (let v = 0; v < ziel * 25 && Z.length < ziel * 4; v++) {
    const i = Math.floor(rng() * n), j = Math.floor(rng() * n), k = (j * n + i) * 4; if (D[k] < 3 || D[k + 1] < 0.35) continue;
    const x = (i / (n - 1) - 0.5) * w, z = (j / (n - 1) - 0.5) * w, y = D[k], f = fbm(wald, x / 260, z / 260, 3), h = fbm(hang, x / 200, z / 200, 3), hoch = y > 45;
    if (hoch ? h < -0.12 && rng() > 0.06 : f < 0.1 && rng() > 0.05) continue;
    const nadel = hoch ? rng() < 0.85 : rng() < 0.12; O.push(x, y - 0.3, z); Z.push(nadel ? 6 + rng() * 7 : 2.5 + rng() * rng() * 7, nadel ? 1 : 0, rng(), 0.8 + rng() * 0.5);
  }
  g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(O), 3)); g.setAttribute('gestalt', new THREE.InstancedBufferAttribute(new Float32Array(Z), 4)); g.instanceCount = Z.length / 4;
  const mat = new THREE.MeshLambertMaterial({ map: laubTextur, alphaTest: 0.2, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float art; attribute vec3 ort; attribute vec4 gestalt; varying float vTon;')
      .replace('#include <begin_vertex>', `float da=smoothstep(${NAH[0].toFixed(1)},${NAH[1].toFixed(1)},distance(ort,cameraPosition)+gestalt.z*60.0-30.0)*step(abs(art-gestalt.y),.5), dw=gestalt.z*6.283;
        vec3 transformed=position*gestalt.x*da; transformed.xz=mat2(cos(dw),sin(dw),-sin(dw),cos(dw))*transformed.xz*gestalt.w; transformed+=ort; vTon=(.45+.65*position.y)*(.75+.5*gestalt.z);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTon;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vTon;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  mat.customProgramCacheKey = () => 'fernwald';
  const m = new THREE.Mesh(g, mat); m.name = 'Fernbewuchs'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; return m;
}
