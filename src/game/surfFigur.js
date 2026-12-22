// Der Geist als durchscheinende Figur mit Leuchtrand. Gebaut wird sie erst, wenn zum ersten Mal einer mitsurft.
import * as THREE from 'three';
import { posePlayer } from '../characters/player.js';

const NAH = 2.5, FREI = 7; // m: näher als NAH ist er unsichtbar, ab FREI voll da, damit er nie die Sicht nimmt

export function createSurfFigur(scene, bauen) {
  let f = null; const alt = new THREE.Vector3();
  const stoff = new THREE.MeshBasicMaterial({ color: 0xa43dff, transparent: true, opacity: 0, depthWrite: false });
  stoff.onBeforeCompile = (s) => { // am Umriss hell, zur Mitte hin fast durchsichtig
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gN, gV;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_SKINNING\ngN = transformedNormal;\n#else\ngN = normalMatrix * normal;\n#endif\ngV = -mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gN, gV;').replace('#include <opaque_fragment>', 'float r = 1.0 - abs(dot(normalize(gN), normalize(gV))); diffuseColor.a *= 0.45 + 0.55 * r;\n#include <opaque_fragment>');
  };
  return {
    get figur() { return f; },
    /** o = Ort vom Geist ({ x, y, z, yaw }) oder null */
    update(o, t, auge) {
      if (!o) { if (f) f.visible = false; return; }
      if (!f) { f = bauen(); f.name = 'Surf-Geist'; f.userData.optik = true; f.traverse(m => { if (m.isMesh) { m.material = stoff; m.castShadow = m.receiveShadow = false; m.renderOrder = 5; } }); scene.add(f); alt.set(o.x, o.y, o.z); }
      f.position.set(o.x, o.y, o.z); f.rotation.y = o.yaw; const weg = alt.distanceToSquared(f.position), a = f.position.distanceTo(auge); alt.copy(f.position);
      posePlayer(f.userData.parts, weg > 1e-4 ? 'slide' : 'idle', t); stoff.opacity = 0.75 * Math.max(0, Math.min(1, (a - NAH) / (FREI - NAH))); f.visible = stoff.opacity > 0;
    },
    leeren() { if (f) { f.removeFromParent(); f.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); } f = null; stoff.dispose(); },
  };
}
