// Endloser Surf-Parcours: die Strecke. Reine Rechenlogik ohne three.js und DOM, läuft im Browser und auf dem Server.
// Aus einer Startzahl (seed) entsteht Stück für Stück immer dieselbe Strecke, deshalb surfen alle Spieler einer Runde dieselben Rampen.
//
// Ein Stück ist ein Bogen: Anfangspunkt, Blickrichtung `yaw` (wie im Spiel, vorn = (-sin, 0, -cos)), Drehung `k` je Meter (links positiv),
// Länge `L` und Gefälle von `m0` bis `m1`. Quer dazu liegt entweder ein Dach (art 'rampe', First auf dem Bogen) oder eine Laufbahn (art 'bahn').
// Der Bau folgt einer Ideallinie: Flugbahn über die Lücke ausrechnen, das nächste Stück genau dort hinstellen, wo man landet.
// Ob wirklich jede Strecke schaffbar ist, prüft tools/test-surf.mjs mit einem Autopiloten.
import { makeRng } from '../world/noise.js';

export const SURF_G = 20;                    // Schwerkraft in m/s²
const HOEHE = 520, KREIS = 430;              // Flughöhe über der Karte und Radius, auf dem die Strecke um die Kartenmitte zieht
export const TEMPO = (etappe) => Math.min(42, 25 + 2.2 * etappe); // Solltempo in m/s, steigt mit jeder Etappe

const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Punkt des Bogens bei s: { x, y, z, yaw, m } */
export function punkt(e, s, z = {}) {
  const w = e.yaw + e.k * s;
  if (Math.abs(e.k) < 1e-6) { z.x = e.x - Math.sin(e.yaw) * s; z.z = e.z - Math.cos(e.yaw) * s; }
  else { z.x = e.x + (Math.cos(w) - Math.cos(e.yaw)) / e.k; z.z = e.z - (Math.sin(w) - Math.sin(e.yaw)) / e.k; }
  z.y = e.y + e.m0 * s + (e.m1 - e.m0) * s * s / (2 * e.L); z.m = e.m0 + (e.m1 - e.m0) * s / e.L; z.yaw = w; return z;
}
/** Lage eines Punkts zum Bogen: s längs, u quer (rechts positiv), v über dem Bogen, yaw und Gefälle m dort. */
export function lage(e, x, y, z, o = {}) {
  let s, u;
  if (Math.abs(e.k) < 1e-6) { const dx = x - e.x, dz = z - e.z, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw); s = -dx * sn - dz * cs; u = dx * cs - dz * sn; }
  else {
    const r = 1 / e.k, qx = x - (e.x - Math.cos(e.yaw) * r), qz = z - (e.z + Math.sin(e.yaw) * r), q = Math.hypot(qx, qz), v = e.k > 0 ? 1 : -1;
    s = winkel(Math.atan2(-qz * v, qx * v) - e.yaw - e.k * e.L / 2) / e.k + e.L / 2; u = v * q - r;
  }
  const t = klemm(s, 0, e.L); o.s = s; o.u = u; o.m = e.m0 + (e.m1 - e.m0) * t / e.L; o.yaw = e.yaw + e.k * s;
  o.v = y - (e.y + e.m0 * t + (e.m1 - e.m0) * t * t / (2 * e.L)); return o;
}

export class Strecke {
  constructor(seed) {
    this.seed = seed >>> 0; this.rng = makeRng(this.seed || 1); this.stuecke = []; this.etappe = 0; this.weite = 0; this.seite = this.rng() < 0.5 ? 1 : -1; this.rest = 0;
    const w = this.rng() * Math.PI * 2; // Start irgendwo auf dem Kreis, Blick entlang des Kreises
    this.p = { x: Math.cos(w) * KREIS, y: HOEHE, z: Math.sin(w) * KREIS }; this.yaw = Math.atan2(Math.sin(w), -Math.cos(w)); this.m = 0; this.v = TEMPO(0);
    this.bahn(true);
  }
  /** Stück i, wird bei Bedarf gebaut. */
  stueck(i) { while (this.stuecke.length <= i) this.weiter(); return this.stuecke[i]; }
  zufall(a, b) { return a + (b - a) * this.rng(); }
  /** Wie weit zeigt die Strecke neben die Richtung, die sie im Kreis um die Karte hält? Positiv = nach links drehen. */
  abweichung() {
    const { x, z } = this.p, r = Math.hypot(x, z) || 1, aus = klemm((r - KREIS) / 130, -1, 1) * 0.9;
    return winkel(Math.atan2(z / r, -x / r) - aus - this.yaw); // außen nach innen lenken und umgekehrt
  }
  /** Flug über eine Lücke: g Meter weit mit Tempo v. */
  flug(g) {
    this.p.x -= Math.sin(this.yaw) * g; this.p.z -= Math.cos(this.yaw) * g; this.p.y += this.m * g - SURF_G * g * g / (2 * this.v * this.v); this.m -= SURF_G * g / (this.v * this.v); this.weite += g;
  }
  anfuegen(e) {
    e.i = this.stuecke.length; e.etappe = this.etappe; e.weite = this.weite; e.v0 = this.v; e.soll = TEMPO(this.etappe); this.stuecke.push(e);
    const a = punkt(e, e.L), dy = e.y - a.y; this.v = klemm(Math.sqrt(Math.max(100, this.v * this.v + 2 * SURF_G * dy)), e.soll * 0.8, e.soll * 1.2); e.v1 = this.v; // Tempo aus dem Höhenunterschied
    this.yaw = a.yaw; this.m = e.m1; this.weite += e.L; return a;
  }
  weiter() {
    if (this.rest > 0) { this.rest--; this.rampe(); } else { this.bahn(false); }
  }
  rampe() {
    const n = this.etappe, soll = TEMPO(n), neu = this.stuecke.at(-1).art === 'bahn';
    if (!neu) this.flug(this.v * this.zufall(0.45, Math.min(0.85, 0.6 + n * 0.03))); // nach einem Tor steht die Landestelle schon fest
    const ab = this.abweichung(), seite = this.seite = Math.abs(ab) > 0.25 ? (this.rng() < 0.85 ? -Math.sign(ab) : Math.sign(ab)) : this.rng() < 0.7 ? -this.seite : this.seite;
    const grad = this.zufall(48, Math.min(54, 50 + n * 0.5)) * Math.PI / 180, steil = Math.tan(grad), h = this.zufall(0.92, 1.08) * Math.max(7.5, 11 - n * 0.35), L = this.zufall(60, 105) * (0.85 + soll / 170);
    // Die Schräge drückt zur eigenen Seite, deshalb dreht die Rampe nur dorthin
    const k = Math.sign(ab) === -seite ? klemm(ab / L, -1 / 105, 1 / 105) * this.zufall(0.8, 1) : 0;
    const m0 = klemm(this.m, -0.55, 0.05), v1 = soll * this.zufall(0.95, 1.1), dy = (this.v * this.v - v1 * v1) / (2 * SURF_G) - this.zufall(1, 5), m1 = klemm(2 * dy / L - m0, -0.1, 0.32);
    // Ideallinie knapp unter halber Höhe der Schräge, 0,8 m unter der Flugbahn, damit man von oben aufsetzt
    const tief = h * 0.45, a = tief / steil, rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const e = { art: 'rampe', x: this.p.x - seite * a * rx, y: this.p.y + tief - 0.8, z: this.p.z - seite * a * rz, yaw: this.yaw, k, L, m0, m1, seite, steil, h, w: h / steil, halb: n >= 2 && this.rng() < 0.3 };
    const b = this.anfuegen(e), r2x = Math.cos(this.yaw), r2z = -Math.sin(this.yaw);
    this.p = { x: b.x + seite * a * r2x, y: b.y - tief, z: b.z + seite * a * r2z };
  }
  /** Laufbahn zum Sprinten und Hüpfen, am Ende das Schubtor. Sie ist zugleich Kontrollpunkt. */
  bahn(erste) {
    const n = this.etappe; if (!erste) this.flug(this.v * 0.55);
    const teile = []; let L = 0;
    if (erste) { teile.push([0, 26, 6]); L = 26; }
    else {
      teile.push([0, 30, 8.5]); L = 30;
      for (let i = 0, z = 3 + Math.floor(this.rng() * 3); i < z; i++) { const l = this.zufall(11, 16); L += 2.4; teile.push([L, L + l, i === z - 1 ? 5.5 : this.zufall(3.6, 4.8)]); L += l; }
    }
    const k = erste ? 0 : klemm(this.abweichung() / L, -1 / 130, 1 / 130), m = erste ? 0 : -0.03;
    const e = { art: 'bahn', x: this.p.x, y: this.p.y - (erste ? 0 : 2.6), z: this.p.z, yaw: this.yaw, k, L, m0: m, m1: m, teile, tor: null, start: teile.at(-1)[0] + 3, erste };
    this.p = this.anfuegen(e);
    // Schubtor: wirft auf die erste Rampe der nächsten Etappe und holt die verlorene Höhe zurück
    if (!erste) this.etappe++;
    const v = TEMPO(this.etappe), dreh = klemm(this.abweichung(), -0.6, 0.6), hoch = klemm(HOEHE - this.p.y, 6, 48), ende = -0.34 * v, start = Math.sqrt(ende * ende + 2 * SURF_G * hoch), T = (start - ende) / SURF_G;
    this.yaw += dreh; this.p = { x: this.p.x - Math.sin(this.yaw) * v * T, y: this.p.y + hoch, z: this.p.z - Math.cos(this.yaw) * v * T }; this.m = -0.34; this.v = v; this.weite += v * T;
    e.tor = { x: this.p.x, y: this.p.y, z: this.p.z, T }; e.naechste = this.etappe; this.rest = Math.min(9, 5 + Math.floor(this.etappe / 2)); // Rampen bis zur nächsten Laufbahn
  }
}
/** Startplatz auf der Laufbahn i (Kontrollpunkt), versetzt um q Meter zur Seite. */
export function startplatz(strecke, i = 0, q = 0) {
  const e = strecke.stueck(i), p = punkt(e, e.start); return [p.x + Math.cos(p.yaw) * q, p.y + 0.05, p.z - Math.sin(p.yaw) * q, p.yaw];
}
