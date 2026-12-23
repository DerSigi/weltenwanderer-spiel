// Türen und Tore: Zustand und Kollision, gleich im Browser und auf dem Server (ohne Darstellung, die steht in game/interaktivClient.js).
// Eine Tür: { x, y, z, ry, b, h, art, fluegel, griffe }: Mitte der Öffnung auf Bodenhöhe in Weltkoordinaten. Die Wand läuft entlang
// der um ry gedrehten X-Achse. b = Breite, h = Höhe, art = 'haus' | 'scheune' | 'tor', fluegel = 1 | 2, blatt = anderes Aussehen (BLATT in buildings/beweglich.js),
// griffe = [[x, z], …] Bedienpunkte (sonst die Mitte der Öffnung). Kennung = Platz in der Liste, daher muss die Reihenfolge überall gleich sein.
// Zustand: 0 zu, 1 offen zur +Z-Seite der Tür, -1 offen zur anderen Seite. Nur offene Türen gehen übers Netz.
import { Vector3 } from 'three';

const ZELLE = 16, DICK = 0.05, WINKEL = 1.5; // Rastermaß (m), halbe Blattdicke (m), Öffnungswinkel (rad)
/** Dauer einer Bewegung in Sekunden. */
export const TUER_ZEIT = { haus: 0.4, scheune: 0.9, tor: 2.4 };
/** So nah muss man am Griff sein (m). */
export const GRIFF_WEITE = { haus: 1.9, scheune: 2.8, tor: 2.0 };
const key = (i, j) => (i + 4096) * 8192 + j + 4096;

export class Tueren {
  constructor(liste = []) {
    this.liste = liste; this.zustand = new Int8Array(liste.length); this.seit = new Float64Array(liste.length).fill(-1e9); this.raster = new Map();
    this.jetzt = () => performance.now();
    liste.forEach((t, id) => {
      t.typ = TUER_ZEIT[t.art] ? t.art : 'haus'; t.fluegel ??= 1; // unbekannte Arten bedienen sich wie eine Haustür
      t.griffe ??= [[t.x, t.z]];
      const r = t.b / 2 + (t.fluegel === 2 ? t.b / 2 : t.b) + 0.6;
      for (let i = Math.floor((t.x - r) / ZELLE); i <= Math.floor((t.x + r) / ZELLE); i++) for (let j = Math.floor((t.z - r) / ZELLE); j <= Math.floor((t.z + r) / ZELLE); j++) {
        const k = key(i, j); if (!this.raster.has(k)) this.raster.set(k, []); this.raster.get(k).push(id);
      }
    });
    this.b = { ax: 0, az: 0, dx: 0, dz: 0, w: 0 }; // Arbeitsspeicher für blatt()
  }
  zelle(x, z) { return this.raster.get(key(Math.floor(x / ZELLE), Math.floor(z / ZELLE))); }
  /** Drehung eines Blatts um die Hochachse (Blatt läuft im Modell vom Scharnier entlang +X). */
  drehung(t, blatt, winkel) { return blatt ? t.ry + Math.PI + winkel : t.ry - winkel; }
  /** Scharnier, Richtung und Breite eines Blatts beim Öffnungswinkel. */
  blatt(t, nr, winkel) {
    const o = this.b, c = Math.cos(t.ry), s = Math.sin(t.ry), u = nr ? t.b / 2 : -t.b / 2, a = this.drehung(t, nr, winkel);
    o.ax = t.x + u * c; o.az = t.z - u * s; o.dx = Math.cos(a); o.dz = -Math.sin(a); o.w = t.b / t.fluegel - 0.02; return o;
  }
  /** Auf welcher Seite der Tür liegt der Punkt? 1 = +Z-Seite, -1 = andere. */
  seite(t, x, z) { return (x - t.x) * Math.sin(t.ry) + (z - t.z) * Math.cos(t.ry) >= 0 ? 1 : -1; }
  setze(id, zustand) {
    if (!(id >= 0 && id < this.liste.length) || this.zustand[id] === zustand) return false;
    this.zustand[id] = zustand; this.seit[id] = this.jetzt(); return true;
  }
  /** Alle Türen zu (neue Runde). */
  zuruecksetzen() { this.zustand.fill(0); this.seit.fill(-1e9); }
  offene() { const l = []; this.zustand.forEach((z, id) => { if (z) l.push([id, z]); }); return l; }
  /** Abstand zum nächsten Griff; Infinity, wenn die Höhe nicht passt. */
  griffAbstand(id, x, y, z) {
    const t = this.liste[id]; if (!t || y < t.y - 1.3 || y > t.y + t.h) return Infinity;
    let d = Infinity; for (const [gx, gz] of t.griffe) d = Math.min(d, Math.hypot(gx - x, gz - z)); return d;
  }
  /** Nächste bedienbare Tür in Reichweite, sonst -1. */
  naechste(x, y, z, passt = null) {
    let best = -1, bd = 1;
    for (const id of this.zelle(x, z) || []) {
      const d = this.griffAbstand(id, x, y, z) / GRIFF_WEITE[this.liste[id].typ]; if (d < bd && (!passt || passt(id))) { bd = d; best = id; }
    }
    return best;
  }
  /** Steht jemand so in der Öffnung, dass die Tür nicht zugehen kann? */
  versperrt(id, x, y, z) {
    const t = this.liste[id]; if (y > t.y + t.h || y < t.y - 1.3) return false;
    const dx = x - t.x, dz = z - t.z, c = Math.cos(t.ry), s = Math.sin(t.ry);
    return Math.abs(dx * c - dz * s) < t.b / 2 + 0.2 && Math.abs(dx * s + dz * c) < 0.42;
  }
  /** Schiebt eine senkrechte Kapsel waagerecht aus den Blättern. seg = Achse (start/end), r = Radius. Blätter in Bewegung sind durchlässig. */
  schieben(seg, r) {
    const p = seg.start, l = this.zelle(p.x, p.z); if (!l) return false;
    let bewegt = false, zeit = -1;
    for (const id of l) {
      const t = this.liste[id]; if (p.y - r > t.y + t.h || seg.end.y + r < t.y) continue;
      if (Math.abs(p.x - t.x) + Math.abs(p.z - t.z) > t.b * 2.2 + 2) continue;
      if (zeit < 0) zeit = this.jetzt(); if (zeit - this.seit[id] < TUER_ZEIT[t.typ] * 1000) continue;
      for (let n = 0; n < t.fluegel; n++) {
        const o = this.blatt(t, n, this.zustand[id] * WINKEL), ex = p.x - o.ax, ez = p.z - o.az, k = Math.max(0, Math.min(o.w, ex * o.dx + ez * o.dz));
        let nx = ex - o.dx * k, nz = ez - o.dz * k, d = Math.hypot(nx, nz); const R = r + DICK; if (d >= R) continue;
        if (d < 1e-5) { nx = -o.dz; nz = o.dx; d = 1; nx *= R; nz *= R; } else { const f = (R - d) / d; nx *= f; nz *= f; }
        seg.start.x += nx; seg.end.x += nx; seg.start.z += nz; seg.end.z += nz; bewegt = true;
      }
    }
    return bewegt;
  }
  /** Erster Treffer eines Strahls auf ein Blatt näher als weit, sonst null. Läuft das Raster entlang des Strahls ab. */
  strahl(von, dir, weit) {
    if (!this.liste.length) return null;
    let i = Math.floor(von.x / ZELLE), j = Math.floor(von.z / ZELLE), best = null, bd = weit, t0 = 0; const flach = Math.hypot(dir.x, dir.z);
    const si = dir.x > 0 ? 1 : -1, sj = dir.z > 0 ? 1 : -1, di = Math.abs(ZELLE / dir.x), dj = Math.abs(ZELLE / dir.z);
    let ti = dir.x ? ((i + (si > 0 ? 1 : 0)) * ZELLE - von.x) / dir.x : Infinity, tj = dir.z ? ((j + (sj > 0 ? 1 : 0)) * ZELLE - von.z) / dir.z : Infinity;
    while (t0 <= bd) {
      for (const id of this.raster.get(key(i, j)) || []) {
        const t = this.liste[id], qx = t.x - von.x, qz = t.z - von.z; if (Math.abs(qx * dir.z - qz * dir.x) > (t.b * 1.5 + 0.1) * flach) continue; // Strahl läuft an der Tür vorbei
        for (let n = 0; n < t.fluegel; n++) {
          // Strahl gegen dünnen Quader: a = entlang des Blatts, q = quer dazu
          const o = this.blatt(t, n, this.zustand[id] * WINKEL), ex = von.x - o.ax, ez = von.z - o.az;
          const pa = ex * o.dx + ez * o.dz, pq = -ex * o.dz + ez * o.dx, va = dir.x * o.dx + dir.z * o.dz, vq = -dir.x * o.dz + dir.z * o.dx;
          let ein = 0, aus = bd, achse = 1;
          const schnitt = (p, v, lo, hi, a) => { if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) aus = -1; return; } const u = (lo - p) / v, w = (hi - p) / v, m = Math.min(u, w); if (m > ein) { ein = m; achse = a; } aus = Math.min(aus, Math.max(u, w)); };
          schnitt(pq, vq, -DICK, DICK, 1); schnitt(pa, va, 0, o.w, 0); schnitt(von.y - t.y, dir.y, 0, t.h, 2);
          if (ein >= aus || ein <= 1e-6 || ein >= bd) continue;
          bd = ein; const g = achse === 1 ? (vq > 0 ? -1 : 1) : (va > 0 ? -1 : 1);
          best ??= { point: new Vector3(), face: { normal: new Vector3() }, oberflaeche: 'holz' };
          best.distance = ein; best.hinten = aus; best.tuer = id; // hinten: hier tritt der Strahl wieder aus
          if (achse === 2) best.face.normal.set(0, dir.y > 0 ? -1 : 1, 0); else if (achse === 1) best.face.normal.set(-o.dz * g, 0, o.dx * g); else best.face.normal.set(o.dx * g, 0, o.dz * g);
        }
      }
      if (ti < tj) { t0 = ti; ti += di; i += si; } else { t0 = tj; tj += dj; j += sj; }
      if (t0 === Infinity) break;
    }
    if (best) best.point.copy(von).addScaledVector(dir, best.distance);
    return best;
  }
}
export const TUER_WINKEL = WINKEL;
