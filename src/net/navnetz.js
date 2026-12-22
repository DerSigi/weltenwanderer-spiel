// Wegenetz der Stadtkarten für Bots: Gehwege und Höfe (plan.netz) plus die Räume, Türen und Treppen jedes Hauses (navi der Haustypen).
// Haustüren und Bahnhofstreppen hängen sich an die nächste freie Kante im Freien. Wegesuche mit A*, fremde Häuser bleiben dabei außen vor.
// Wege in Häusern prüft tools/test-stadt.mjs je Haustyp; Wege im Freien prüft das Netz selbst beim ersten Gebrauch gegen die Kollision.
import { Vector3 } from 'three';
import { inWelt } from '../world/instanzen.js';
import { heightAt } from '../world/terrain.js';

const ZELLE = 10, GESPERRT = 2;
const schluessel = (x, z) => Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE);

export class Navnetz {
  constructor(instanzen, netz, col) {
    this.col = col = col.ohneTueren(); const P = [], haus = [], kanten = [], raster = new Map(); this.fenster = new Map(); this.haeuser = [];
    const pt = (x, y, z, h) => { P.push(x, y, z); haus.push(h); return haus.length - 1; };
    for (const [x, z] of netz.punkte) pt(x, col.floorBelow(x, heightAt(x, z) + 1, z, 1.2) ?? heightAt(x, z), z, 0);
    // Kanten im Freien ins Raster, damit Türen schnell die nächste finden
    const frei = netz.kanten.map(([a, b]) => ({ a, b, teile: [] }));
    for (const e of frei) { const ax = P[e.a * 3], az = P[e.a * 3 + 2], dx = P[e.b * 3] - ax, dz = P[e.b * 3 + 2] - az, n = Math.ceil(Math.hypot(dx, dz) / (ZELLE / 2)) || 1; let alt; for (let i = 0; i <= n; i++) { const k = schluessel(ax + dx * i / n, az + dz * i / n); if (k !== alt) { let l = raster.get(k); if (!l) raster.set(k, l = []); l.push(e); alt = k; } } }
    const v = new Vector3(), D = new Vector3();
    const anschliessen = (k, um = 2) => {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], kand = new Map();
      for (let i = -um; i <= um; i++) for (let j = -um; j <= um; j++) for (const e of raster.get(schluessel(x + i * ZELLE, z + j * ZELLE)) || []) {
        if (kand.has(e)) continue; const ax = P[e.a * 3], az = P[e.a * 3 + 2], dx = P[e.b * 3] - ax, dz = P[e.b * 3 + 2] - az, q = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (q || 1))); kand.set(e, { e, t, d: Math.hypot(ax + dx * t - x, az + dz * t - z), x: ax + dx * t, z: az + dz * t });
      }
      for (const c of [...kand.values()].sort((a, b) => a.d - b.d).slice(0, 6)) {
        if (c.d > um * 12) break; v.set(x, y + 0.7, z); D.set(c.x - x, 0, c.z - z); if (c.d > 0.1 && col.raycast(v, D.normalize(), c.d)) continue;
        const p = c.t < 0.02 ? c.e.a : c.t > 0.98 ? c.e.b : pt(c.x, col.floorBelow(c.x, heightAt(c.x, c.z) + 1, c.z, 1.2) ?? heightAt(c.x, c.z), c.z, 0);
        if (p >= this.freiAb) c.e.teile.push([c.t, p]); kanten.push([k, p, 0]); return true;
      }
      return false;
    };
    this.freiAb = netz.punkte.length; const tueren = [];
    for (const o of instanzen) {
      const n = o.typ.daten.navi; if (!n) continue; const h = this.haeuser.length + 1, von = haus.length;
      for (const q of n.p) pt(...inWelt(o, ...q), h); for (const [a, b] of n.k) kanten.push([von + a, von + b, 1]);
      for (const [q, blick] of n.fenster) this.fenster.set(von + q, blick + o.rot * Math.PI / 2);
      for (const a of n.aussen) tueren.push(von + a.k); let dach = 0; for (let i = 1; i < n.p.length; i++) if (n.p[i][1] > n.p[dach][1]) dach = i; this.haeuser.push({ x: o.x, z: o.z, von, bis: von + n.p.length, art: o.typ.id, dach: von + dach, hoch: o.typ.daten.masse ? n.p[dach][1] : 0 });
    }
    this.offen = 0; for (const t of tueren) if (!anschliessen(t) && !anschliessen(t, 5)) this.offen++;
    for (const e of frei) { let a = e.a; for (const [, p] of e.teile.sort((q, r) => q[0] - r[0])) { if (p !== a) kanten.push([a, p, 0]); a = p; } kanten.push([a, e.b, 0]); }
    // Festes Format: Nachbarn je Punkt hintereinander
    const n = this.anzahl = haus.length; this.p = Float32Array.from(P); this.haus = Uint16Array.from(haus);
    const start = this.start = new Uint32Array(n + 1); for (const [a, b] of kanten) { start[a + 1]++; start[b + 1]++; } for (let i = 0; i < n; i++) start[i + 1] += start[i];
    const fuell = start.slice(); this.nachbar = new Uint32Array(kanten.length * 2); this.stand = new Uint8Array(kanten.length * 2); // 0 ungeprüft, 1 frei, 2 gesperrt
    for (const [a, b, s] of kanten) { let i = fuell[a]++; this.nachbar[i] = b; this.stand[i] = s; i = fuell[b]++; this.nachbar[i] = a; this.stand[i] = s; }
    this.raster = new Map(); for (let i = 0; i < n; i++) { const k = schluessel(P[i * 3], P[i * 3 + 2]); let l = this.raster.get(k); if (!l) this.raster.set(k, l = []); l.push(i); }
    this.draussen = []; for (let i = 0; i < n; i++) if (!haus[i]) this.draussen.push(i);
    this.g = new Float32Array(n); this.her = new Int32Array(n); this.lauf = new Uint32Array(n); this.zu = new Uint32Array(n); this.nr = 0;
  }
  punkt(i) { return [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]; }

  /** Nächster Punkt auf gleicher Höhe; sicht = nur, wenn der Weg dorthin frei ist. −1, wenn keiner in der Nähe liegt. */
  naechster(x, y, z, { sicht = false, weit = 3 } = {}) {
    const l = []; for (let i = -weit; i <= weit; i++) for (let j = -weit; j <= weit; j++) for (const k of this.raster.get(schluessel(x + i * ZELLE, z + j * ZELLE)) || []) { const dy = Math.abs(this.p[k * 3 + 1] - y); if (dy < 1.7) l.push([Math.hypot(this.p[k * 3] - x, this.p[k * 3 + 2] - z) + dy * 2, k]); }
    l.sort((a, b) => a[0] - b[0]); if (!sicht) return l.length ? l[0][1] : -1;
    for (const [, k] of l.slice(0, 8)) if (this.freieLinie(x, y, z, k)) return k; return -1;
  }
  freieLinie(x, y, z, k) {
    const dx = this.p[k * 3] - x, dz = this.p[k * 3 + 2] - z, d = Math.hypot(dx, dz); if (d < 0.3) return true; _d.set(dx / d, 0, dz / d); const s = -_d.z * 0.3, t = _d.x * 0.3;
    for (const [h, q] of [[0.5, 1], [0.5, -1], [1.4, 0]]) if (this.col.raycast(_v.set(x + s * q, y + h, z + t * q), _d, d)) return false; return true;
  }
  /** Passt eine Figur überall auf dieser Kante? (nur im Freien nötig) */
  frei(a, b) {
    const p = this.p, dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1], dz = p[b * 3 + 2] - p[a * 3 + 2], n = Math.ceil(Math.hypot(dx, dz) / 0.45) || 1;
    let y = p[a * 3 + 1];
    for (let i = 0; i <= n; i++) { const x = p[a * 3] + dx * i / n, z = p[a * 3 + 2] + dz * i / n, f = this.col.floorBelow(x, y + 0.75, z, 1.7) ?? heightAt(x, z); if (Math.abs(f - y) > 0.62) return this.grund = 'stufe', false; y = f; const h = this.col.capsule(_v.set(x, f + 0.03, z), 1.75, 0.28); if (Math.hypot(h.dx, h.dz) > (dy ? 0.2 : 0.1)) return this.grund = 'eng ' + [i, n, h.dx.toFixed(2), h.dz.toFixed(2)], false; }
    if (Math.abs(y - p[b * 3 + 1]) > 0.5) return this.grund = 'ziel', false;
    return true;
  }
  sperren(a, b, stand = GESPERRT) { for (const [q, r] of [[a, b], [b, a]]) for (let i = this.start[q]; i < this.start[q + 1]; i++) if (this.nachbar[i] === r) this.stand[i] = stand; }

  /** Weg von Punkt a nach b als Liste von Punkten (mit a und b), sonst null. */
  weg(a, b) { for (let v = 0; v < 12; v++) { const w = this.suche(a, b); if (!w) return null; let gut = true; for (let i = 1; i < w.length; i++) { const s = this.kante(w[i - 1], w[i]); if (this.stand[s]) continue; const f = this.frei(w[i - 1], w[i]); this.sperren(w[i - 1], w[i], f ? 1 : GESPERRT); if (!f) gut = false; } if (gut) return w; } return null; }
  kante(a, b) { for (let i = this.start[a]; i < this.start[a + 1]; i++) if (this.nachbar[i] === b) return i; return -1; }
  suche(a, b) {
    const { p, g, her, lauf, zu, start, nachbar, stand, haus } = this, nr = ++this.nr, ha = haus[a], hb = haus[b], bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], H = [], F = [];
    const h = (i) => Math.hypot(p[i * 3] - bx, (p[i * 3 + 1] - by) * 1.5, p[i * 3 + 2] - bz);
    const rein = (i, f) => { let k = H.length; H.push(i); F.push(f); while (k) { const o = (k - 1) >> 1; if (F[o] <= f) break; H[k] = H[o]; F[k] = F[o]; k = o; } H[k] = i; F[k] = f; };
    const raus = () => { const r = H[0], i = H.pop(), f = F.pop(), n = H.length; if (n) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[k] = H[c]; F[k] = F[c]; k = c; } H[k] = i; F[k] = f; } return r; };
    g[a] = 0; her[a] = -1; lauf[a] = nr; rein(a, h(a));
    while (H.length) {
      const i = raus(); if (i === b) { const w = []; for (let k = b; k >= 0; k = her[k]) w.push(k); return w.reverse(); } if (zu[i] === nr) continue; zu[i] = nr;
      for (let q = start[i]; q < start[i + 1]; q++) { const k = nachbar[q], hk = haus[k]; if (stand[q] === GESPERRT || zu[k] === nr || hk && hk !== ha && hk !== hb) continue; const c = g[i] + Math.hypot(p[k * 3] - p[i * 3], (p[k * 3 + 1] - p[i * 3 + 1]) * 1.5, p[k * 3 + 2] - p[i * 3 + 2]); if (lauf[k] === nr && c >= g[k]) continue; lauf[k] = nr; g[k] = c; her[k] = i; rein(k, c + h(k)); }
    }
    return null;
  }
  /** Höchster Punkt eines begehbaren Daches im Umkreis, sonst −1. */
  dach(x, z, r, rnd = Math.random) { const l = this.haeuser.filter(h => h.hoch && h.hoch < 45 && Math.hypot(h.x - x, h.z - z) < r); return l.length ? l[Math.floor(rnd() * l.length)].dach : -1; }
  /** Zufälliger Punkt in Haus nr (Eintrag aus haus[]). */
  imHaus(nr, rnd = Math.random) { const h = this.haeuser[nr - 1]; return h.von + Math.floor(rnd() * (h.bis - h.von)); }
  /** Zufälliger Punkt im Umkreis: 'fenster' (Lauerplatz im Haus), 'haus', 'frei'. −1, wenn nichts passt. */
  zufall(x, z, r, art, rnd = Math.random) {
    if (art === 'frei') { for (let i = 0; i < 40; i++) { const k = this.draussen[Math.floor(rnd() * this.draussen.length)]; if (Math.hypot(this.p[k * 3] - x, this.p[k * 3 + 2] - z) < r) return k; } let best = -1, bd = Infinity; for (const k of this.draussen) { const d = Math.hypot(this.p[k * 3] - x, this.p[k * 3 + 2] - z); if (d < bd) { bd = d; best = k; } } return best; }
    const l = this.haeuser.filter(h => Math.hypot(h.x - x, h.z - z) < r); if (!l.length) return -1;
    for (let i = 0; i < 24; i++) { const h = l[Math.floor(rnd() * l.length)], k = h.von + Math.floor(rnd() * (h.bis - h.von)); if (art === 'haus' || this.fenster.has(k)) return k; } return -1;
  }
}
const _v = new Vector3(), _d = new Vector3();
