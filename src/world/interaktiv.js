// Sammelt alles Bedienbare der Karte aus den Gebäuden (userData), gleich im Browser und auf dem Server:
//   tueren:   userData.tueren = [{ x, y, z, ry, b, h, art, fluegel, griffe }] im Koordinatensystem des Gebäudes (siehe tueren.js)
//   winden:   userData.winden = [{ seil: [x, z], oben, aus: [x, y, z] }] Seilwinde an der Außenseite, zieht zur Plattform hoch
//   rutschen: userData.seilpunkt = { y, boden, r, eckig, seiten: [[x, z], …] } oberer Anschlag einer Seilrutsche; das untere Ende sucht seilrutschen()
//   glocken:  userData.glocken = [{ x, y, z }]
// Nur Daten; Modelle und Bedienung stehen in game/interaktivClient.js.
import { Vector3 } from 'three';
import { Tueren } from './tueren.js';

export const SEIL_HANG = 2.05; // so weit hängt man unter dem Seil (Füße)
export const PFOSTEN = 2.9;    // Höhe des unteren Seilbocks
/** Höhe des Seils an der Stelle k (0 oben, 1 unten) mit leichtem Durchhang. */
export const seilHoehe = (s, k) => s.a[1] + (s.b[1] - s.a[1]) * k - s.len * 0.09 * k * (1 - k);

/** Gewählt wird je Turm die Strecke, die frei über dem Boden und an Gebäuden vorbei zu einem Nachbarort zeigt. */
function seilrutschen(placed, orte, heightAt, frei) {
  const out = [], v = new Vector3();
  placed.forEach((g) => {
    const p = g.userData.seilpunkt; if (!p) return;
    const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), y = g.position.y + p.y; let best = null, bw = Infinity;
    for (const [sx, sz] of p.seiten) for (let q = -2; q <= 2; q++) {
      const w = Math.atan2(sx, sz) + q * 0.2, lx = Math.sin(w), lz = Math.cos(w), r = p.eckig ? p.r / Math.max(Math.abs(lx), Math.abs(lz)) : p.r;
      const dx = lx * c + lz * s, dz = -lx * s + lz * c, ax = g.position.x + dx * r, az = g.position.z + dz * r;
      for (let len = 60; len <= 160; len += 10) {
        const bx = ax + dx * len, bz = az + dz * len, bh = heightAt(bx, bz); if (bh < 2 || !frei(bx, bz)) continue;
        const e = 1.5, hang = Math.hypot(heightAt(bx + e, bz) - heightAt(bx - e, bz), heightAt(bx, bz + e) - heightAt(bx, bz - e)) / (2 * e); if (hang > 0.35) continue;
        const seil = { a: [ax, y, az], b: [bx, bh + PFOSTEN, bz], len }, fall = (y - seil.b[1]) / len; if (fall < 0.05 || fall > 0.5) continue;
        let gut = true;
        for (let d = 4; d < len - 6 && gut; d += 4) if (seilHoehe(seil, d / len) - SEIL_HANG < heightAt(ax + dx * d, az + dz * d) + 0.7) gut = false;
        for (const o of placed) {
          if (!gut) break; const f = o.userData.footprint || 0; if (o === g) continue;
          const u = (o.position.x - ax) * dx + (o.position.z - az) * dz; if (u < -f || u > len + f) continue;
          const q2 = Math.abs((o.position.x - ax) * dz - (o.position.z - az) * dx); if (q2 > f + 1) continue;
          if (u > len - f - 3 || seilHoehe(seil, Math.max(0, Math.min(1, u / len))) - SEIL_HANG < o.position.y + (f < 2.5 ? 3.5 : 11)) gut = false;
        }
        if (!gut) continue;
        const nah = Math.min(...orte.filter(o => Math.hypot(o.x - g.position.x, o.z - g.position.z) > 60).map(o => Math.hypot(o.x - bx, o.z - bz)), 400);
        const wert = nah - len * 0.6; if (wert < bw) { bw = wert; best = { ...seil, dx, dz, lx, lz, r }; }
      }
    }
    if (!best) return;
    const innen = p.eckig ? 0.6 : 0.72; // Standplatz hinter dem Geländer
    v.set(best.lx * best.r * innen, p.boden, best.lz * best.r * innen).applyMatrix4(g.matrixWorld);
    out.push({ a: best.a, b: best.b, len: best.len, dx: best.dx, dz: best.dz, oben: v.toArray(), unten: [best.b[0] - best.dx * 1.4, best.b[1] - PFOSTEN, best.b[2] - best.dz * 1.4] });
  });
  return out;
}

export function sammleInteraktives(placed, orte, heightAt, frei) {
  const v = new Vector3(), tueren = [], winden = [], glocken = [];
  for (const g of placed) {
    g.updateMatrixWorld(true); const u = g.userData, ry = g.rotation.y;
    for (const t of u.tueren || []) {
      v.set(t.x, t.y, t.z).applyMatrix4(g.matrixWorld); const w = { ...t, x: v.x, y: v.y, z: v.z, ry: ry + (t.ry || 0) };
      if (t.griffe) w.griffe = t.griffe.map(([x, z]) => { v.set(x, 0, z).applyMatrix4(g.matrixWorld); return [v.x, v.z]; });
      tueren.push(w);
    }
    for (const w of u.winden || []) {
      const L = Math.hypot(...w.seil), oben = v.set(w.seil[0], w.oben, w.seil[1]).applyMatrix4(g.matrixWorld).toArray();
      const a = v.set(w.seil[0] / L, 0, w.seil[1] / L).applyAxisAngle(new Vector3(0, 1, 0), ry); const dx = a.x, dz = a.z; // nach außen
      winden.push({ oben, fuss: heightAt(oben[0], oben[2]), dx, dz, wand: L - (w.wand || 0), aus: v.set(...w.aus).applyMatrix4(g.matrixWorld).toArray() });
    }
    for (const q of u.glocken || []) glocken.push(v.set(q.x, q.y, q.z).applyMatrix4(g.matrixWorld).toArray());
  }
  const rutschen = seilrutschen(placed, orte, heightAt, frei);
  return { tueren: new Tueren(tueren), winden, rutschen, glocken };
}
/** Liegt der Punkt in der Schneise einer Seilrutsche (dort wachsen keine Bäume)? */
export function inSchneise(rutschen, x, z, weite = 3.2) {
  return rutschen.some(s => { const u = (x - s.a[0]) * s.dx + (z - s.a[2]) * s.dz; return u > -2 && u < s.len + 2 && Math.abs((x - s.a[0]) * s.dz - (z - s.a[2]) * s.dx) < weite; });
}
