// Blut: Spritzer, Tropfen, Flecken am Boden und langsam wachsende Blutlachen.
import * as THREE from 'three';

const dropGeo = new THREE.TetrahedronGeometry(0.055, 0);
const dropMat = new THREE.MeshBasicMaterial({ color: 0x8a0f0f });
const decalMats = [0x5a0606, 0x6e0a0a, 0x4a0404].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));

function blobGeometry(rng = Math.random) {
  const n = 18, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.75 + rng() * 0.35; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2); return g;
}
const poolMat = new THREE.MeshBasicMaterial({ color: 0x4a0303, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
const blobs = Array.from({ length: 6 }, () => blobGeometry());

export class Blood {
  constructor(scene, groundAt) {
    this.scene = scene; this.groundAt = groundAt; this.drops = []; this.decals = []; this.pools = [];
  }
  /** Spritzer an einem Trefferpunkt; dir = Schussrichtung (Blut spritzt nach hinten weg). */
  spray(point, dir, count = 14, power = 1) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat); m.position.copy(point);
      const v = new THREE.Vector3((Math.random() - 0.5) * 2.2, Math.random() * 1.6, (Math.random() - 0.5) * 2.2);
      if (dir) v.addScaledVector(dir, 2.5 + Math.random() * 3);
      v.multiplyScalar(power); m.scale.setScalar(0.6 + Math.random() * 1.2);
      this.scene.add(m); this.drops.push({ m, v, life: 1.6 });
    }
    // Nebel aus feinem Blut
    const mist = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0x9a1414, transparent: true, opacity: 0.7, depthWrite: false }));
    mist.position.copy(point); this.scene.add(mist); this.drops.push({ m: mist, v: dir ? dir.clone().multiplyScalar(0.8) : new THREE.Vector3(), life: 0.35, mist: true, t: 0 });
  }
  /** Fleck am Boden (x/z, ab Höhe y gesucht). */
  splat(x, y, z, r = 0.15) {
    const gy = this.groundAt(x, y, z);
    const m = new THREE.Mesh(blobs[Math.floor(Math.random() * blobs.length)], decalMats[Math.floor(Math.random() * decalMats.length)]);
    m.position.set(x, gy + 0.025, z); m.rotation.y = Math.random() * 6.28; m.scale.setScalar(r); m.renderOrder = 2;
    this.scene.add(m); this.decals.push(m);
    if (this.decals.length > 400) { const old = this.decals.shift(); this.scene.remove(old); if (!blobs.includes(old.geometry)) old.geometry.dispose(); }
    return m;
  }
  /** Blutlache, die über `dur` Sekunden auf `maxR` anwächst (langsames Verbluten). Schmiegt sich an den Boden. */
  pool(x, y, z, maxR = 1.2, dur = 30) {
    const seg = 28, rings = 5, rad = [];
    for (let i = 0; i < seg; i++) rad.push(0.82 + Math.random() * 0.1 + 0.1 * Math.sin(i / seg * Math.PI * 2 * 3));
    for (let k = 0; k < 2; k++) { const i0 = Math.floor(Math.random() * seg); for (let d = -3; d <= 3; d++) rad[(i0 + d + seg) % seg] += 0.28 * Math.cos(d / 4 * Math.PI / 2); }
    const pos = [0, 0, 0], local = [[0, 0]], idx = [];
    for (let r = 1; r <= rings; r++) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, f = r / rings * rad[i]; local.push([Math.cos(a) * f, Math.sin(a) * f]); pos.push(0, 0, 0); }
    for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; idx.push(0, 1 + n, 1 + i); }
    for (let r = 1; r < rings; r++) for (let i = 0; i < seg; i++) {
      const n = (i + 1) % seg, a = 1 + (r - 1) * seg + i, b = 1 + (r - 1) * seg + n, c = 1 + r * seg + i, d = 1 + r * seg + n;
      idx.push(a, b, d, a, d, c);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, poolMat); m.renderOrder = 3; m.position.set(x, 0, z); this.scene.add(m);
    this.pools.push({ m, t: 0, maxR, dur, local, y, nextT: 0 });
    this.decals.push(m);
  }
  _drape(p, R) {
    const arr = p.m.geometry.attributes.position.array, cx = p.m.position.x, cz = p.m.position.z;
    for (let i = 0; i < p.local.length; i++) {
      const lx = p.local[i][0] * R, lz = p.local[i][1] * R;
      arr[i * 3] = lx; arr[i * 3 + 2] = lz; arr[i * 3 + 1] = this.groundAt(cx + lx, p.y, cz + lz) + 0.035;
    }
    p.m.geometry.attributes.position.needsUpdate = true; p.m.geometry.computeBoundingSphere();
  }
  update(dt) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.life -= dt;
      if (d.mist) { d.t += dt; d.m.scale.setScalar(1 + d.t * 6); d.m.material.opacity = Math.max(0, 0.7 * (1 - d.t / 0.35)); d.m.position.addScaledVector(d.v, dt); }
      else {
        d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 8;
        const gy = this.groundAt(d.m.position.x, d.m.position.y + 0.3, d.m.position.z);
        if (d.m.position.y <= gy) { this.splat(d.m.position.x, d.m.position.y + 0.3, d.m.position.z, 0.06 + Math.random() * 0.12); d.life = 0; }
      }
      if (d.life <= 0) { this.scene.remove(d.m); if (d.mist) { d.m.geometry.dispose(); d.m.material.dispose(); } this.drops.splice(i, 1); }
    }
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i]; p.t += dt; const k = Math.min(1, p.t / p.dur);
      p.nextT -= dt; if (p.nextT <= 0 || k >= 1) { p.nextT = 0.25; this._drape(p, 0.05 + (p.maxR - 0.05) * (1 - Math.pow(1 - k, 2))); }
      if (k >= 1) this.pools.splice(i, 1);
    }
  }
  clear() { for (const d of this.decals) { this.scene.remove(d); if (!blobs.includes(d.geometry)) d.geometry.dispose(); } for (const d of this.drops) this.scene.remove(d.m); this.decals = []; this.drops = []; this.pools = []; }
}
