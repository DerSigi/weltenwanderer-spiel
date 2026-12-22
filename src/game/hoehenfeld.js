// Strahltest gegen das Geländenetz ohne Suchbaum: Das Netz ist ein regelmäßiges Raster, der Strahl läuft Zelle für Zelle hindurch.
// Ein BVH über die zwei Millionen Dreiecke kostete bei jedem Kartenwechsel über eine Sekunde, dieses Feld nur Millisekunden.
import * as THREE from 'three';

const B = 16; // Zellen je Block; Blöcke außerhalb der Strahlhöhe werden übersprungen
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), EPS = 1e-3;

/** Läuft in der xz-Ebene durch ein Raster (Kantenlänge s, Ecke bei o, Zellen i0..i1/j0..j1) von t0 bis t1; fn(i, j, tEin, tAus) → true beendet. */
function laufen(ray, o, s, i0, i1, j0, j1, t0, t1, fn) {
  const { origin: O, direction: D } = ray, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  let i = klemm(Math.floor((O.x + D.x * t0 - o) / s), i0, i1), j = klemm(Math.floor((O.z + D.z * t0 - o) / s), j0, j1), t = t0;
  const si = D.x > 0 ? 1 : -1, sj = D.z > 0 ? 1 : -1;
  for (;;) {
    const tx = D.x ? (o + (i + (si > 0 ? 1 : 0)) * s - O.x) / D.x : Infinity, tz = D.z ? (o + (j + (sj > 0 ? 1 : 0)) * s - O.z) / D.z : Infinity, aus = Math.min(tx, tz, t1);
    if (fn(i, j, t, Math.max(t, aus))) return true;
    if (aus >= t1) return false;
    if (tx <= tz) { i += si; if (i < i0 || i > i1) return false; } else { j += sj; if (j < j0 || j > j1) return false; }
    t = Math.max(t, aus);
  }
}

export class Hoehenfeld {
  /** geometry aus createTerrain(): quadratisches Raster, zeilenweise nach z, Dreiecke wie PlaneGeometry. */
  constructor(geometry) {
    const P = this.pos = geometry.attributes.position.array, n = this.n = Math.round(Math.sqrt(P.length / 3)), z = this.zellen = n - 1;
    this.o = P[0]; this.s = (P[(n - 1) * 3] - P[0]) / z; const m = this.m = Math.ceil(z / B);
    this.min = new Float32Array(m * m).fill(Infinity); this.max = new Float32Array(m * m).fill(-Infinity);
    for (let bj = 0; bj < m; bj++) for (let bi = 0; bi < m; bi++) {
      let lo = Infinity, hi = -Infinity;
      for (let j = bj * B; j <= Math.min(z, bj * B + B); j++) for (let i = bi * B; i <= Math.min(z, bi * B + B); i++) { const y = P[(j * n + i) * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
      this.min[bj * m + bi] = lo; this.max[bj * m + bi] = hi;
    }
  }
  /** Erster Treffer bis far, von beiden Seiten: { point, distance, face: { a, b, c, normal } } oder null. */
  raycastFirst(ray, far = Infinity) {
    const { pos: P, n, m, o, s, zellen } = this, O = ray.origin, D = ray.direction, rand = o + zellen * s; let t0 = 0, t1 = far;
    for (const k of ['x', 'z']) {
      if (!D[k]) { if (O[k] < o || O[k] > rand) return null; continue; }
      const a = (o - O[k]) / D[k], b = (rand - O[k]) / D[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 > t1) return null;
    if (t1 === Infinity) t1 = 1e6; // senkrechter Strahl ohne Grenze
    let treffer = null;
    const drueber = (lo, hi, ein, aus) => { const u = O.y + D.y * ein, v = O.y + D.y * aus; return Math.min(u, v) > hi + EPS || Math.max(u, v) < lo - EPS; };
    const dreieck = (a, b, c) => {
      _a.fromArray(P, a * 3); _b.fromArray(P, b * 3); _c.fromArray(P, c * 3); if (!ray.intersectTriangle(_a, _b, _c, false, _p)) return;
      const d = _p.distanceTo(O); if (d > far || treffer && treffer.distance <= d) return;
      treffer = { point: _p.clone(), distance: d, face: { a, b, c, normal: THREE.Triangle.getNormal(_a, _b, _c, new THREE.Vector3()), materialIndex: 0 } };
    };
    laufen(ray, o, s * B, 0, m - 1, 0, m - 1, t0, t1, (bi, bj, ein, aus) => {
      if (drueber(this.min[bj * m + bi], this.max[bj * m + bi], ein, aus)) return false;
      return laufen(ray, o, s, bi * B, Math.min(zellen, bi * B + B) - 1, bj * B, Math.min(zellen, bj * B + B) - 1, ein, aus, (i, j, e, a) => {
        const q = j * n + i, ya = P[q * 3 + 1], yb = P[(q + n) * 3 + 1], yc = P[(q + n + 1) * 3 + 1], yd = P[(q + 1) * 3 + 1];
        if (drueber(Math.min(ya, yb, yc, yd), Math.max(ya, yb, yc, yd), e, a)) return false;
        dreieck(q, q + n, q + 1); dreieck(q + n, q + n + 1, q + 1); return !!treffer;
      });
    });
    return treffer;
  }
}
