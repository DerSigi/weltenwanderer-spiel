// Freie Plätze im Freien für alles, was der Server während der Runde aufstellt: eben, kein Dach darüber, keine Wand daneben.
import { Vector3 } from 'three';
import { heightAt } from '../world/terrain.js';
import { standplatz } from './botWege.js';

const v = new Vector3(), RINGS = [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]];
function passt(col, x, z, y) {
  const dach = col.floorBelow(x, y + 60, z, 59.4); if (dach != null && dach > y + 0.5) return false;
  for (const [dx, dz] of [[0, 0], ...RINGS]) {
    const b = Math.max(heightAt(x + dx, z + dz), col.floorBelow(x + dx, y + 1.2, z + dz, 2.4) ?? -99); if (Math.abs(b - y) > 0.55) return false;
    const r = col.capsule(v.set(x + dx, b + 0.4, z + dz), 1.6, 0.35); if (Math.hypot(r.dx, r.dz) > 0.03) return false;
  }
  return true;
}
/** Platz [x, y, z] im Umkreis bis von (x, z), sonst null. von = Mindestabstand. */
export function freierPlatz(col, x, z, bis = 25, von = 0) {
  const N = col.navi;
  for (let i = 0; i < 40; i++) {
    let p;
    if (N) { const k = N.zufall(x, z, bis, 'frei'); if (k < 0) return null; p = N.punkt(k); if (Math.hypot(p[0] - x, p[2] - z) > bis * 2) return null; }
    else { const a = Math.random() * 6.283, r = von + Math.sqrt(i / 40) * (bis - von), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = heightAt(px, pz); if (h < 1 || h > 130) continue; p = [px, h, pz]; }
    p[1] = Math.max(heightAt(p[0], p[2]), col.floorBelow(p[0], p[1] + 0.6, p[2], 1.2) ?? -99); // auf flache Platten und Wege stellen, nicht hinein
    if (!passt(col, p[0], p[2], p[1]) || !N && !standplatz({ collision: col }, p)) continue;
    return p.slice();
  }
  return null;
}
