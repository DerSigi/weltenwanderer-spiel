// Wegenetz für Bots auf der kleinen Häuserkampf-Karte (große Karten: zu viele Punkte): wird einmal je Karte aus der Kollision erzeugt und kennt Türen, Treppen und Stockwerke.
// Von den Startplätzen aus wird die Karte in kleinen Schritten „abgelaufen“. Jeder erreichte Punkt ist ein Knoten; zwei
// Knoten sind verbunden, wenn ein Mensch den Weg dazwischen aufrecht gehen kann (Stufen bis STUFE hoch).
import { Vector3 } from 'three';

const ZELLE = 0.7, STUFE = 0.45, R = 0.31, KNIE = 0.4, HOEHE = 1.75, TEIL = 3;
const NACHBARN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const v = new Vector3();

export class Rasternetz {
  /** starts = [[x, y, z], …]; grenze = halbe Seitenlänge des erlaubten Gebiets; hoch = höchster erlaubter Punkt; heightAt = Geländehöhe */
  constructor(col, heightAt, starts, grenze, hoch = Infinity, max = 60000) {
    Object.assign(this, { col: col.ohneTueren(), heightAt, grenze, hoch }); this.x = []; this.y = []; this.z = []; this.kanten = []; this.zellen = new Map();
    this.offen = []; this.i = 0; this.max = max; this.fertig = false; const offen = this.offen;
    for (const s of starts) { const y = this.boden(s[0], s[1] + 0.3, s[2], 2.5); if (y == null) continue; this.knoten(Math.round(s[0] / ZELLE), Math.round(s[2] / ZELLE), y, offen); }
  }
  /** Baut höchstens ms Millisekunden weiter (verteilt die Arbeit auf mehrere Takte). true, sobald das Netz fertig ist. */
  bauen(ms = Infinity) {
    if (this.fertig) return true;
    const ende = performance.now() + ms, { offen } = this;
    for (; this.i < offen.length && this.x.length < this.max; this.i++) {
      if (this.i % 16 === 0 && performance.now() > ende) return false;
      const a = offen[this.i];
      for (const [dx, dz] of NACHBARN) {
        const y = this.gehe(this.x[a], this.y[a], this.z[a], dx * ZELLE, dz * ZELLE); if (y == null) continue;
        const b = this.knoten(this.x[a] / ZELLE + dx, this.z[a] / ZELLE + dz, y, offen);
        if (b >= 0 && !this.kanten[a].includes(b)) this.kanten[a].push(b);
      }
    }
    this.schraegen(); this.stufen = new Int32Array(this.x.length); this.vor = new Int32Array(this.x.length); this.kosten = new Float32Array(this.x.length); this.lauf = 0;
    this.offen = null; return this.fertig = true;
  }
  get anzahl() { return this.x.length; }
  punkt(i) { return [this.x[i], this.y[i], this.z[i]]; }
  boden(x, vonY, z, tief) {
    const g = this.heightAt(x, z), f = this.col.floorBelow(x, vonY, z, tief), h = Math.max(f ?? -Infinity, g <= vonY ? g : -Infinity);
    return h >= vonY - tief ? h : null;
  }
  frei(x, y, z) { const r = this.col.capsule(v.set(x, y + KNIE, z), HOEHE - KNIE, R); return Math.hypot(r.dx, r.dz) < 0.03 && Math.abs(r.dy) < 0.03; }
  /** Ein Schritt um (dx, dz) in Teilschritten. Zielhöhe oder null, wenn etwas im Weg ist. */
  gehe(x, y, z, dx, dz) {
    for (let k = 1; k <= TEIL; k++) {
      const px = x + dx * k / TEIL, pz = z + dz * k / TEIL; if (Math.abs(px) > this.grenze || Math.abs(pz) > this.grenze) return null;
      const h = this.boden(px, y + STUFE, pz, STUFE * 2); if (h == null || h < -0.5 || h > this.hoch || !this.frei(px, h, pz)) return null; y = h;
    }
    return y;
  }
  schluessel(ix, iz) { return (Math.round(ix) + 5000) * 10007 + Math.round(iz) + 5000; }
  knoten(ix, iz, y, offen) {
    const k = this.schluessel(ix, iz); let l = this.zellen.get(k);
    if (l) for (const n of l) if (Math.abs(this.y[n] - y) < 0.5) return n;
    const x = Math.round(ix) * ZELLE, z = Math.round(iz) * ZELLE; if (!this.frei(x, y, z)) return -1;
    const n = this.x.length; this.x.push(x); this.y.push(y); this.z.push(z); this.kanten.push([]);
    if (l) l.push(n); else this.zellen.set(k, [n]); offen.push(n); return n;
  }
  bei(ix, iz, y, tol = 0.6) { const l = this.zellen.get(this.schluessel(ix, iz)); if (l) for (const n of l) if (Math.abs(this.y[n] - y) < tol) return n; return -1; }
  /** Schräge Verbindungen, wenn beide Wege über Eck frei sind. */
  schraegen() {
    const E = this.kanten.map(k => k.slice());
    for (let a = 0; a < E.length; a++) for (const b of E[a]) for (const c of E[b]) {
      if (c === a || this.x[c] === this.x[a] || this.z[c] === this.z[a] || this.kanten[a].includes(c)) continue;
      if (E[a].some(d => d !== b && E[d].includes(c))) this.kanten[a].push(c);
    }
  }
  /** Nächster Knoten zu einer Position (auch wenn sie etwas abseits liegt), -1 wenn keiner in der Nähe ist. */
  naechster(p, weite = 4) {
    const ix = Math.round(p[0] / ZELLE), iz = Math.round(p[2] / ZELLE); let best = -1, bd = Infinity;
    for (let r = 0; r <= weite; r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const l = this.zellen.get(this.schluessel(ix + i, iz + j)); if (!l) continue;
        for (const n of l) { const d = Math.hypot(this.x[n] - p[0], this.z[n] - p[2]) + Math.abs(this.y[n] - p[1]) * 3; if (d < bd) { bd = d; best = n; } }
      }
      if (best >= 0 && bd < 1.5) break;
    }
    return best;
  }
  /** Kürzester Weg als Knotenliste (ohne Start) oder null. teuer(n) macht Knoten teurer, damit Bots verschiedene Wege nehmen. */
  weg(a, b, teuer = null) {
    if (a < 0 || b < 0) return null; if (a === b) return [];
    const lauf = ++this.lauf, G = this.kosten, V = this.vor, S = this.stufen, X = this.x, Y = this.y, Z = this.z;
    const schaetz = (n) => Math.hypot(X[n] - X[b], Y[n] - Y[b], Z[n] - Z[b]);
    const H = [], F = []; // binärer Haufen: Knoten und ihre Schätzkosten
    const rein = (n, f) => { let i = H.length; H.push(n); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = n; F[i] = f; };
    const raus = () => { const n = H[0], e = H.pop(), f = F.pop(), L = H.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = e; F[i] = f; } return n; };
    S[a] = lauf; G[a] = 0; V[a] = -1; rein(a, schaetz(a));
    while (H.length) {
      const n = raus();
      if (n === b) { const w = []; for (let i = b; i !== a; i = V[i]) w.push(i); return w.reverse(); }
      for (const m of this.kanten[n]) {
        const g = G[n] + Math.hypot(X[m] - X[n], Y[m] - Y[n], Z[m] - Z[n]) * (teuer ? teuer(m) : 1);
        if (S[m] === lauf && g >= G[m] - 1e-4) continue;
        S[m] = lauf; G[m] = g; V[m] = n; rein(m, g + schaetz(m));
      }
    }
    return null;
  }
  /** Kann man von a geradewegs nach b gehen? Prüft nur das Netz, keine Kollision. */
  gerade(a, b) {
    const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], n = Math.ceil(Math.hypot(dx, dz) / (ZELLE * 0.35)); let y = this.y[a];
    for (let i = 1; i <= n; i++) { const k = this.bei((this.x[a] + dx * i / n) / ZELLE, (this.z[a] + dz * i / n) / ZELLE, y); if (k < 0 || Math.abs(this.y[k] - this.y[a]) > 0.12) return false; y = this.y[k]; }
    return true;
  }
}
