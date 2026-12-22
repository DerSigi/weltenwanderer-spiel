// Wegsuche der Bots auf den offenen Karten (Insel, Fjord, Rotfels, Delta). Zwei Stufen:
// - grob: Raster von 8 m über die ganze Karte, kennt Wasser, Steilhänge und Brücken und liefert die Richtung.
// - fein: Raster von 0,75 m aus der Kollision, wird nur dort geprüft, wo jemand hinwill, und dann behalten. Kennt Türöffnungen,
//   Treppen, Stockwerke, Absätze zum Hinaufspringen und Hinunterfallen. Türblätter zählen nicht, denn Bots öffnen sie.
// Die feine Suche läuft in Scheiben (arbeite), damit auch im Browser kein Bild hängen bleibt. Eisenhafen nutzt für lange Wege navnetz.js.
import { Vector3 } from 'three';
import { heightAt, WORLD_SIZE } from '../world/terrain.js';

const Z = 0.75, GROB = 8, STUFE = 0.6, SPRUNG = 1.05, TIEF = 3.2;
const RICHTUNG = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], v = new Vector3();
/** Kleinster zuerst: Knoten n mit Schätzwert f. */
class Haufen {
  n = []; f = [];
  get leer() { return !this.n.length; }
  rein(k, w) { const { n, f } = this; let i = n.length; n.push(k); f.push(w); while (i) { const o = (i - 1) >> 1; if (f[o] <= w) break; n[i] = n[o]; f[i] = f[o]; i = o; } n[i] = k; f[i] = w; }
  raus() { const { n, f } = this, r = n[0], k = n.pop(), w = f.pop(), L = n.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && f[c + 1] < f[c]) c++; if (f[c] >= w) break; n[i] = n[c]; f[i] = f[c]; i = c; } n[i] = k; f[i] = w; } return r; }
}

const netze = new WeakMap();
/** Wegsuche der gerade geladenen Welt (nach einem Kartenwechsel im Browser eine neue). */
export function wegsuche(col) {
  let w = netze.get(col); if (!w || w.version !== col.version) netze.set(col, w = new Wegsuche(col)); return w;
}

class Wegsuche {
  constructor(col) {
    this.version = col.version; this.col = col.ohneTueren(); this.von = new Map(); this.knoten = new Map(); this.liste = [];
    const n = this.n = Math.ceil(WORLD_SIZE / GROB) + 2; this.kosten = new Float32Array(n * n).fill(-1); this.hoehe = new Float32Array(n * n);
    this.g = new Float32Array(n * n); this.her = new Int32Array(n * n); this.lauf = new Uint32Array(n * n); this.nr = this.vor = 0;
  }
  // ---------- fein ----------
  /** Standplatz in der Zelle, wenn man aus der Höhe y kommt; null, wenn dort nichts Begehbares ist. */
  zelle(ix, iz, y) {
    const k = (ix + 4096) * 8192 + iz + 4096, q = Math.round(y * 2), a = k * 1024 + q + 128; let o = this.von.get(a); if (o !== undefined) return o;
    const x = ix * Z, z = iz * Z, oben = q / 2 + SPRUNG + 0.3, g = heightAt(x, z), f = this.col.floorBelow(x, oben, z, TIEF + 1.6); o = null;
    const h = f != null && (f > g || g > oben) ? f : g <= oben ? g : null;
    if (h != null && h > -0.4 && h > oben - TIEF - 1.6) {
      const b = k * 2048 + Math.round(h * 4) + 256; o = this.knoten.get(b);
      if (o === undefined) { this.knoten.set(b, o = this.platz(x, h, z)); if (o) { o.ix = ix; o.iz = iz; } }
    }
    this.von.set(a, o); return o;
  }
  /** Freier Stand bei (x, h, z). Steht dort etwas im Weg, rückt er bis zu 40 cm zur Seite: so liegen auch schmale Türen im Raster, die zwischen zwei Zellen fallen. */
  platz(x, h, z) {
    const frei = (c) => Math.hypot(c.dx, c.dz) <= 0.04 && Math.abs(c.dy) <= 0.04; let c = this.col.capsule(v.set(x, h + 0.45, z), 1.36, 0.36); if (frei(c)) return { x, y: h, z, gerade: true, erde: Math.abs(h - heightAt(x, z)) < 0.02 };
    if (Math.hypot(c.dx, c.dz) > 0.38 || Math.abs(c.dy) > 0.15) return null; const X = x + c.dx * 1.04, Q = z + c.dz * 1.04, f = this.col.floorBelow(X, h + 0.42, Q, 1.1), y = Math.max(f ?? -9, heightAt(X, Q)); if (Math.abs(y - h) > 0.45) return null;
    c = this.col.capsule(v.set(X, y + 0.45, Q), 1.36, 0.36); return frei(c) ? { x: X, y, z: Q, gerade: false } : null;
  }
  /** Geht man von a nach b ohne Sprung? Auf offenem Gelände sind auch steilere Hänge begehbar als Stufen im Haus. */
  eben(a, b) { const d = Math.abs(b.y - a.y); return d <= STUFE || a.erde && b.erde && d <= 1.15; }
  /** Ist der Übergang zwischen zwei Nachbarzellen frei (dünne Geländer und Wände zwischen den Zellen)? */
  kante(a, b) {
    const k = a.ix < b.ix || (a.ix === b.ix && a.iz < b.iz) ? a : b, o = k === a ? b : a, m = k.kanten ||= new Map(); let e = m.get(o); if (e !== undefined) return e;
    e = true; const n = Math.hypot(a.x - b.x, a.z - b.z) > 0.85 || !a.gerade || !b.gerade ? 3 : 2; for (let i = 1; i < n && e; i++) { const c = this.col.capsule(v.set(a.x + (b.x - a.x) * i / n, Math.max(a.y, b.y) + 0.45, a.z + (b.z - a.z) * i / n), 1.36, 0.36); e = Math.hypot(c.dx, c.dz) <= 0.04 && Math.abs(c.dy) <= 0.04; } m.set(o, e); return e;
  }
  /** Hürde (Geländer, Zaun, Fensterbank, Lücke) in Richtung r überspringen: die Zelle dahinter oder null. */
  huerde(a, r) {
    const m = a.huerden ||= []; if (m[r] !== undefined) return m[r]; m[r] = null; const [i, j] = RICHTUNG[r], hoch = a.y + SPRUNG;
    for (const n of [1, 2]) {
      const b = this.zelle(a.ix + i * n, a.iz + j * n, a.y); if (!b || b.y - a.y > SPRUNG - 0.2 || b.y - a.y < -TIEF) continue; let ok = true;
      for (let k = 1; k < 2 * n + 1 && ok; k++) { const c = this.col.capsule(v.set(a.x + i * Z * k / 2, hoch, a.z + j * Z * k / 2), 1.3, 0.3); ok = Math.hypot(c.dx, c.dz) <= 0.05 && Math.abs(c.dy) <= 0.05; }
      if (ok) return m[r] = b;
    }
    return null;
  }
  /** Nächste freie Zelle zu einem Ort. */
  bei(p, weit = 2) {
    const ix = Math.round(p[0] / Z), iz = Math.round(p[2] / Z); let best = null, bd = 1e9;
    for (let r = 0; r <= weit && !best; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const o = this.zelle(ix + i, iz + j, p[1]); if (!o || Math.abs(o.y - p[1]) > 1.1) continue;
      const d = Math.hypot(o.x - p[0], o.z - p[2]); if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  /** Kann man ohne Umweg und ohne Sprung geradeaus gehen? */
  gerade(a, b, hoehe = true) {
    const dx = b[0] - a[0], dz = b[2] - a[2], n = Math.ceil(Math.hypot(dx, dz) / 0.6); let y = a[1], alt = null;
    for (let i = 1; i <= n; i++) {
      const ix = Math.round((a[0] + dx * i / n) / Z), iz = Math.round((a[2] + dz * i / n) / Z); if (alt && alt.ix === ix && alt.iz === iz) continue;
      const o = this.zelle(ix, iz, y); if (!o?.gerade || (alt ? !this.eben(alt, o) : Math.abs(o.y - y) > (o.erde ? 1 : STUFE)) || alt && !this.kante(alt, o)) return false; y = o.y; alt = o;
    }
    return !hoehe || Math.abs(y - b[1]) < 1.3;
  }
  /** Feine Suche in Auftrag geben. Ergebnis steht nach einigen Takten in .fertig, .weg ([[x, y, z], …]) und .ganz (Ziel erreicht). */
  suche(von, ziel, nah = 0.9, max = 3200, sperr = null) { // sperr = Zellen „ix,iz“, an denen der Bot schon hängen blieb
    const s = { a: this.bei(von), ziel, sperr, nah, max, weg: null, fertig: false, ganz: false, zahl: 0, offen: new Haufen(), g: new Map(), her: new Map(), zu: new Set(), best: null, bh: 1e9 };
    if (!s.a) { s.fertig = true; return s; }
    s.g.set(s.a, 0); s.offen.rein(s.a, 0); this.liste.push(s); return s;
  }
  /** Aufträge weiterrechnen, höchstens ms Millisekunden. */
  arbeite(ms) {
    const ende = performance.now() + ms, N = this.kosten.length;
    while (this.liste.length && performance.now() < ende) { const s = this.liste.shift(); for (let i = 0; i < 4 && !s.fertig; i++) this.scheibe(s); if (!s.fertig && !s.aus) this.liste.push(s); }
    if (!this.liste.length && !this.col.naviAus) while (this.vor < N && performance.now() < ende) for (let i = 0; i < 40 && this.vor < N; i++) this.grobKosten(this.vor++); // in ruhigen Takten die Übersichtskarte vorbereiten
  }
  scheibe(s) {
    const [zx, zy, zz] = s.ziel;
    for (let i = 0; i < 24; i++) {
      const a = s.offen.leer ? null : s.offen.raus(); if (!a || s.zahl > s.max) { this.ergebnis(s, s.best, false); return; }
      if (s.zu.has(a)) continue; s.zu.add(a); s.zahl++;
      const d = Math.hypot(a.x - zx, a.z - zz), dy = Math.abs(a.y - zy); if (d <= s.nah && dy < 1.4) { this.ergebnis(s, a, true); return; }
      const h = d + dy * 1.5; if (h < s.bh) { s.bh = h; s.best = a; }
      const g = s.g.get(a), frei = [];
      for (let r = 0; r < 8; r++) {
        if (r > 3 && !(frei[r - 4] && frei[(r - 3) % 4])) continue; // schräg nur, wenn beide Seiten frei sind
        const [i, j] = RICHTUNG[r]; let b = this.zelle(a.ix + i, a.iz + j, a.y), dh = b ? b.y - a.y : 9, sprung = false;
        if (r < 4 && (dh > SPRUNG || !s.zu.has(b) && !this.kante(a, b))) { b = this.huerde(a, r); if (!b) continue; dh = b.y - a.y; sprung = true; } else if (dh > SPRUNG || dh < -TIEF) continue;
        const flach = !sprung && this.eben(a, b); if (r > 3 && !(a.gerade && b.gerade)) continue; if (r < 4) frei[r] = flach; if (s.zu.has(b)) continue; if (s.sperr?.has(b.ix + ',' + b.iz)) { if (r < 4) frei[r] = false; continue; }
        const c = g + (r > 3 ? 1.414 : 1) * Z + (flach ? Math.abs(dh) * (dh > 0.5 ? 1.6 : 0.6) : 2.5); if (c >= (s.g.get(b) ?? 1e9)) continue;
        s.g.set(b, c); s.her.set(b, a); s.offen.rein(b, c + (Math.hypot(b.x - zx, b.z - zz) + Math.abs(b.y - zy)) * 1.15);
      }
    }
  }
  ergebnis(s, n, ganz) {
    s.fertig = true; s.ganz = ganz; if (!n || (n === s.a && !ganz)) return; const roh = []; for (let k = n; k; k = s.her.get(k)) roh.push([k.x, k.y, k.z]); roh.reverse();
    // Ecken abkürzen, wo man geradeaus gehen kann; Sprünge bleiben einzeln stehen
    const w = [roh[0]]; for (let i = 0; i < roh.length - 1;) { let k = i + 1; while (k + 1 < roh.length && k - i < 40 && Math.abs(roh[k + 1][1] - roh[k][1]) <= STUFE && Math.abs(roh[k][1] - roh[k - 1][1]) <= STUFE && this.gerade(roh[i], roh[k + 1])) k++; w.push(roh[k]); i = k; }
    s.weg = w; s.offen = s.g = s.her = s.zu = null;
  }

  // ---------- grob ----------
  grobKosten(i) {
    if (this.kosten[i] >= 0) return this.kosten[i];
    const x = (i % this.n - this.n / 2) * GROB, z = (Math.floor(i / this.n) - this.n / 2) * GROB, h = heightAt(x, z), e = GROB / 2; let nass = 0, steil = 0, trocken = h > -0.3 ? h : null;
    for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const q = heightAt(x + a, z + b); if (q < -0.3) nass++; steil = Math.max(steil, Math.abs(q - h) / e); }
    if (trocken == null || nass > 1) for (let a = -3; a <= 3 && trocken == null; a += 1.5) for (let b = -3; b <= 3; b += 1.5) { const f = this.col.floorBelow(x + a, 14, z + b, 14); if (f != null && f > 0.2 && heightAt(x + a, z + b) < f - 0.1) { trocken = f; nass = steil = 0; break; } } // Brücke oder Steg
    if (h < -0.3 && trocken === null && nass < 4) for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const q = heightAt(x + a, z + b); if (q > 0) trocken = q; } // Ufer
    this.hoehe[i] = trocken ?? h; return this.kosten[i] = trocken == null ? 1e6 : 1 + nass * 1.2 + (steil > 0.45 ? (steil - 0.45) * 7 : 0);
  }
  /** Grobe Wegpunkte [[x, y, z], …] von a nach b oder null. meide = [{ x, z, r }] sind teure Gegenden (Gas, Gegner). */
  grob(a, b, meide = null) {
    const { n, g, her, lauf } = this, idx = (p) => Math.max(0, Math.min(n - 1, Math.round(p[0] / GROB + n / 2))) + n * Math.max(0, Math.min(n - 1, Math.round(p[2] / GROB + n / 2))), s = idx(a), t = idx(b), nr = ++this.nr;
    const tx = t % n, tz = Math.floor(t / n), H = new Haufen(), fertig = new Set(); lauf[s] = nr; g[s] = 0; her[s] = -1; H.rein(s, 0); let zahl = 0;
    while (!H.leer && zahl++ < 9000) {
      const i = H.raus(); if (i === t) { const w = []; for (let k = t; k >= 0; k = her[k]) w.push([(k % n - n / 2) * GROB, this.hoehe[k], (Math.floor(k / n) - n / 2) * GROB]); w.reverse(); w.shift(); if (w.length) w.pop(); w.push(b); return w; }
      if (fertig.has(i)) continue; fertig.add(i); const x = i % n, z = Math.floor(i / n); this.grobKosten(i);
      for (let r = 0; r < 8; r++) {
        const X = x + RICHTUNG[r][0], Q = z + RICHTUNG[r][1]; if (X < 0 || Q < 0 || X >= n || Q >= n) continue; const k = Q * n + X; let c = k === t ? 1 : this.grobKosten(k); if (c >= 1e6) continue;
        const l = r > 3 ? 1.414 : 1, st = Math.abs(this.hoehe[k] - this.hoehe[i]) / (GROB * l); if (k !== t && st > 1.3) continue; c += st > 0.5 ? (st - 0.5) * 8 : 0;
        if (meide) for (const m of meide) if (Math.hypot((X - n / 2) * GROB - m.x, (Q - n / 2) * GROB - m.z) < m.r) c += 4;
        const w = g[i] + l * c; if (lauf[k] === nr && w >= g[k]) continue; lauf[k] = nr; g[k] = w; her[k] = i; H.rein(k, w + Math.hypot(X - tx, Q - tz));
      }
    }
    return null;
  }
}
