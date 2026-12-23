// Rolltreppen im Browser: bewegte Stufen auf der festen Rampe (buildings/hallen.js), wer darauf steht, fährt mit; dazu das leise Surren.
// world.rolltreppen: [{ a, b, y0, y1, z0, z1, dir }], steigt entlang x von a (unten) nach b (oben). Bewegt wird nur die eigene Figur, die anderen melden ihren Standort wie immer.
import * as THREE from 'three';

export const TEMPO = 0.65, TRITT = 0.36, WEIT = 75; // m/s waagrecht; Tiefe einer Stufe; Sichtweite der Bewegung

/** Rolltreppe unter einem Punkt oder null. */
export const unter = (liste, x, y, z) => liste.find(r => { const s = Math.sign(r.b - r.a), t = (x - r.a) / (r.b - r.a); return t > -0.02 && t < 1.02 && z > r.z0 - 0.05 && z < r.z1 + 0.05 && Math.abs(y - (r.y0 + Math.max(0, Math.min(1, t)) * (r.y1 - r.y0))) < 0.45 && s; }) || null;
/** Fährt einen Punkt dt Sekunden weit mit. Am Ende bleibt er auf dem Podest stehen. */
export function fahre(r, p, dt) {
  const s = Math.sign(r.b - r.a) * r.dir, L = r.b - r.a, x = p.x + s * TEMPO * dt, t = Math.max(0, Math.min(1, (x - r.a) / L)), alt = Math.max(0, Math.min(1, (p.x - r.a) / L)); p.x = x; p.y += (t - alt) * (r.y1 - r.y0);
}

export class RolltreppenClient {
  /** ctx: { scene, camera, me, sound, get world() } */
  constructor(ctx) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); this.m = new THREE.Matrix4(); this.t = 0; this.neueWelt(); }
  neueWelt() {
    if (this.stufen) { this.scene.remove(this.stufen); this.stufen.geometry.dispose(); this.stufen.material.dispose(); this.stufen.dispose(); this.stufen = null; }
    const l = this.liste = this.world.rolltreppen || []; if (!l.length) return; this.n = l.map(r => Math.floor(Math.abs(r.b - r.a) / TRITT));
    const tritt = new THREE.BoxGeometry(TRITT - 0.012, 0.34, 1), farbe = []; for (let i = 0; i < 24; i++) farbe.push(...(i >= 8 && i < 12 ? [0.42, 0.44, 0.46] : [0.13, 0.14, 0.15])); tritt.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3)); // Trittfläche heller als die Setzstufe
    const S = this.stufen = new THREE.InstancedMesh(tritt, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 }), this.n.reduce((a, b) => a + b, 0)); S.frustumCulled = false; S.receiveShadow = true; S.name = 'Rolltreppen'; S.userData.optik = true; this.scene.add(S); this.setze(true);
  }
  setze(alle) {
    const c = this.camera.position, e = this.m.elements; let k = 0, neu = false, naechste = Infinity;
    this.liste.forEach((r, j) => {
      const n = this.n[j], L = r.b - r.a, s = Math.sign(L), H = r.y1 - r.y0, d = Math.hypot((r.a + r.b) / 2 - c.x, (r.z0 + r.z1) / 2 - c.z); if (d < naechste) naechste = d; if (!alle && d > WEIT) { k += n; return; } neu = true;
      const weg = Math.abs(L), v = ((this.t * TEMPO * r.dir) % TRITT + TRITT) % TRITT;
      for (let i = 0; i < n; i++) { const q = Math.min(weg - TRITT / 2, i * TRITT + v + TRITT / 2), y = r.y0 + H * q / weg + 0.02; e[0] = 1; e[5] = 1; e[10] = r.z1 - r.z0 - 0.02; e[12] = r.a + s * q; e[13] = Math.max(r.y0 - 0.14, Math.min(r.y1 - 0.165, y - 0.17)); e[14] = (r.z0 + r.z1) / 2; this.stufen.setMatrixAt(k++, this.m); }
    });
    if (neu) this.stufen.instanceMatrix.needsUpdate = true; this.stufen.visible = naechste < 220; return naechste;
  }
  /** Vor der Bewegung: nimmt die eigene Figur mit. */
  schritt(dt) {
    const me = this.me; if (!this.liste.length || !me.alive || me.sitz || me.seil || me.fly || me.air || me.mantle) return; const r = unter(this.liste, me.pos.x, me.pos.y, me.pos.z); if (r) fahre(r, me.pos, Math.min(dt, 0.1));
  }
  update(dt) { if (!this.stufen) return; this.t = (this.t + dt) % 3600; this.setze(false); }
}
