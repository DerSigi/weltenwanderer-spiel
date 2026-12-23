// Geist im Surf-Parcours: zeichnet jeden Lauf ab seinem Startpunkt (Anfang oder Kontrollpunkt) auf und spielt den besten wieder ab.
// Der weiteste Lauf überhaupt bleibt mit der Startzahl seiner Strecke im Browser gespeichert, damit man sie noch einmal surfen kann.
// Reine Rechenlogik ohne three.js und DOM (Test: tools/test-surf.mjs).
import { kontoName } from './konto.js';

const SCHRITT = 0.1, MAX = 18000, KURZ = 30; // s zwischen zwei Punkten; höchstens 30 Minuten; kürzere Läufe (m) sind keinen Geist wert
const schluessel = () => 'ww-surf-geist2:' + (kontoName() || '').toLowerCase();
const ganz = (v) => Number.isInteger(v);

/** Lauf: { seed, k = Startpunkt (Stück * 2 + Weg), an dem er begann, w = Meter ohne Sturz, m = [[Stück, Nummer des Punkts, Meter], …] je Kontrollpunkt samt Start, d = [x, y, z, Ort auf der Strecke, …] } in dm, ab dem zweiten Punkt als Unterschied */
export function pruefeLauf(l) {
  return !!l && ganz(l.seed) && l.seed > 0 && ganz(l.k) && l.k >= 0 && ganz(l.w) && l.w > 0 && Array.isArray(l.m) && l.m.length > 0 && l.m.every(z => Array.isArray(z) && z.length === 3 && z.every(ganz) && z[1] >= 0 && z[1] < l.d?.length / 4) && Array.isArray(l.d) && l.d.length >= 8 && l.d.length % 4 === 0 && l.d.length <= MAX * 4 && l.d.every(ganz);
}
let gelesen = null; // { s: Schlüssel, l: Lauf }, damit die Lobby nicht bei jedem Zeichnen neu liest
export function ladeLauf() {
  const s = schluessel(); if (gelesen?.s === s) return gelesen.l; let l = null; try { l = JSON.parse(localStorage.getItem(s)); } catch (e) {}
  gelesen = { s, l: pruefeLauf(l) ? l : null }; return gelesen.l;
}
function merkeLauf(l) { const s = schluessel(); gelesen = { s, l }; try { localStorage.setItem(s, JSON.stringify(l)); } catch (e) {} }

/** Spielt einen Lauf ab. ort(t) füllt und gibt { x, y, z, weite, yaw, fertig } */
export class Geist {
  constructor(lauf) { const { d } = this.lauf = lauf, p = this.p = new Float64Array(d.length); for (let i = 0; i < d.length; i++) p[i] = d[i] / 10 + (i > 3 ? p[i - 4] : 0); this.n = d.length / 4; this.o = { yaw: 0 }; }
  /** Nummer des ersten Punkts ab i, der mindestens bei ort liegt */
  ab(i, ort) { let j = i; while (j < this.n - 1 && this.p[j * 4 + 3] < ort - 0.2) j++; return j; }
  get dauer() { return (this.n - 1) * SCHRITT; }
  ort(t) {
    const { p, o, n } = this, f = Math.max(0, Math.min(n - 1, t / SCHRITT)), i = Math.min(n - 2, Math.floor(f)), k = f - i, a = i * 4, m = (j) => p[a + j] + (p[a + 4 + j] - p[a + j]) * k, dx = p[a + 4] - p[a], dz = p[a + 6] - p[a + 2];
    o.x = m(0); o.y = m(1); o.z = m(2); o.weite = m(3); if (Math.hypot(dx, dz) > 0.15) o.yaw = Math.atan2(-dx, -dz); o.fertig = t > (n - 1) * SCHRITT; return o;
  }
}

/** Wie weit ein Lauf ab Stück k noch kam: [Meter, Nummer des Punkts], null = er war dort nie */
function abStueck(l, k) { const z = l.m.find(z => z[0] === k); return z ? [l.d[3] / 10 + l.w - z[2], z[1]] : null; }

/** Aufnahme und Wiedergabe für eine Strecke. Zu jedem Startpunkt bleibt der Lauf, der von dort am weitesten kam. */
export class Laeufe {
  constructor(seed) { this.seed = seed; this.alle = []; this.punkte = null; this.geist = null; this.gT = 0; const l = ladeLauf(); if (l?.seed === seed) this.alle.push(l); }
  /** Bester Lauf ab Stück k: { l, rest, i } */
  bester(k) { let b = null; for (const l of this.alle) { const r = abStueck(l, k); if (r && r[0] >= KURZ && (!b || r[0] > b.rest)) b = { l, rest: r[0], i: r[1] }; } return b; }
  /** Der Spieler steht am Stück k, der Lauf beginnt mit der ersten Bewegung. */
  beginne(k, p, ort) { this.k = k; this.t = 0; this.los = false; this.alt = [...p, ort]; this.punkte = [this.alt]; this.marken = [[k, 0, ort]]; this.setzeGeist(k, ort); }
  /** Der Geist beginnt dort, wo der Spieler gerade ist (nach einem Sturz steht der weiter vorn als beim ersten Ankommen). */
  setzeGeist(k, ort) { const b = this.bester(k); this.geist = b && new Geist(b.l); this.gT = b ? this.geist.ab(b.i, ort) * SCHRITT : 0; }
  /** Kontrollpunkt k im Lauf erreicht: Ist gerade kein Geist unterwegs, startet hier der nächste. */
  kontrolle(k, ort) { this.marken?.push([k, this.punkte.length - 1, Math.round(ort)]); if (!this.ort()) this.setzeGeist(k, ort); }
  /** Nach jedem Bild: Ort und Meter auf der Strecke */
  nimm(dt, p, ort) {
    if (!this.punkte) return; const neu = [p[0], p[1], p[2], ort];
    if (!this.los) { if (Math.hypot(neu[0] - this.alt[0], neu[2] - this.alt[2]) < 0.1) return; this.los = true; }
    const t = this.t + dt; this.gT += dt;
    while (this.punkte.length * SCHRITT <= t && this.punkte.length < MAX) { const f = (this.punkte.length * SCHRITT - this.t) / dt; this.punkte.push(neu.map((v, i) => this.alt[i] + (v - this.alt[i]) * f)); }
    this.t = t; this.alt = neu;
  }
  /** Lauf zu Ende (Sturz, zurückgesetzt, Runde verlassen) nach w Metern ohne Sturz. */
  beende(w) {
    const q = this.punkte; this.punkte = null; w = Math.floor(w); if (!q || q.length < 2 || w < KURZ) return;
    const d = [], z = [0, 0, 0, 0]; for (const p of q) for (let i = 0; i < 4; i++) { const v = Math.round(p[i] * 10); d.push(v - z[i]); z[i] = v; } // Unterschiede der gerundeten Werte, so summiert sich kein Fehler
    const l = { seed: this.seed, k: this.k, w, m: this.marken.map(([k, i, o]) => [k, i, Math.round(o)]), d }; this.alle.push(l); this.alle = this.alle.filter(x => x.m.some(([k]) => this.bester(k)?.l === x)); // wer nirgends der Beste ist, fällt weg
    if (w > (ladeLauf()?.w || 0)) merkeLauf(l);
  }
  /** Wo der Geist gerade ist, null = keiner unterwegs. Vor der ersten Bewegung wartet er am Start. */
  ort() { if (!this.geist) return null; const o = this.geist.ort(this.gT); return o.fertig ? null : o; }
}
