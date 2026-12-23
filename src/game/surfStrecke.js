// Endloser Surf-Parcours: die Strecke. Reine Rechenlogik ohne three.js und DOM, läuft im Browser und auf dem Server.
// Aus einer Startzahl (seed) entsteht Stück für Stück immer dieselbe Strecke, deshalb surfen alle Spieler einer Runde dieselben Rampen.
//
// Ein Stück ist ein Bogen: Anfangspunkt, Blickrichtung `yaw` (wie im Spiel, vorn = (-sin, 0, -cos)), Drehung `k` je Meter (links positiv),
// Länge `L` und Gefälle von `m0` bis `m1`. Quer dazu liegt entweder ein Dach (art 'rampe', First auf dem Bogen) oder eine Laufbahn (art 'bahn').
// Der Bau folgt einer Ideallinie: Flugbahn über die Lücke ausrechnen, das nächste Stück genau dort hinstellen, wo man landet.
// Jede zweite Etappe ist eine Gabelung wie auf klassischen Surf-Karten: Die Laufbahn davor hat zwei Tore, dahinter laufen ein leichter und ein
// schwerer Weg nebeneinander und enden je in einer eigenen Laufbahn, deren Tor beide wieder auf dieselbe Linie wirft. `stueck(i, 1)` ist der rechte Weg.
// Ob wirklich jede Strecke schaffbar ist, prüft tools/test-surf.mjs mit einem Autopiloten.
import { makeRng } from '../world/noise.js';

export const SURF_G = 20;                    // Schwerkraft in m/s²
const HOEHE = 520, KREIS = 430;              // Flughöhe über der Karte und Radius, auf dem die Strecke um die Kartenmitte zieht
export const TEMPO = (etappe) => Math.min(42, 26 + 2.3 * etappe); // Solltempo in m/s, steigt mit jeder Etappe
export const GABEL_QUER = 26, BONUS = 200;                          // Abstand der beiden Wege von der Mitte; Zusatzmeter für den schweren
/** Sperren auf den Rampen: 'oben' verlangt, tief zu fahren (tiefer als `oben` der Rampenhöhe), 'unten' hoch (höher als `unten`). */
export const SPERRE = { oben: 0.37, unten: 0.6, dick: 0.8 };
export function sperreTrifft(e, o) {
  const s = e.sperre; if (!s || Math.abs(o.s - s.s) > SPERRE.dick || Math.abs(o.u) > e.w + 1) return false;
  return s.art === 'oben' ? o.v > -e.h * SPERRE.oben && o.v < 9 : o.v < -e.h * SPERRE.unten && o.v > -e.h - 3;
}
const GABEL_RAMPEN = 3, GABEL_LANG = 650, WURF_T = 2, WURF_HOCH = 30;          // Sekunden und höchster Höhengewinn eines Wurfs an Gabelungen
const wurfGefaelle = (hoch, v) => (hoch / WURF_T - SURF_G * WURF_T / 2) / v; // Gefälle beim Ankommen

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
    this.seed = seed >>> 0; this.rng = makeRng(this.seed || 1); this.stuecke = []; this.etappe = 0; this.weite = 0; this.seite = this.rng() < 0.5 ? 1 : -1; this.rest = 0; this.zick = 1;
    const w = this.rng() * Math.PI * 2; // Start irgendwo auf dem Kreis, Blick entlang des Kreises
    this.p = { x: Math.cos(w) * KREIS, y: HOEHE, z: Math.sin(w) * KREIS }; this.yaw = Math.atan2(Math.sin(w), -Math.cos(w)); this.m = 0; this.v = TEMPO(0);
    this.bahn(true);
  }
  /** Stück i auf dem Weg z (0 links, 1 rechts; zählt nur in einer Gabelung), wird bei Bedarf gebaut. */
  stueck(i, z = 0) { while (this.stuecke.length <= i) this.weiter(); const e = this.stuecke[i]; return z && e.anders || e; }
  zufall(a, b) { return a + (b - a) * this.rng(); }
  /** Wie weit zeigt die Strecke neben die Richtung, die sie im Kreis um die Karte hält? Positiv = nach links drehen. */
  abweichung() {
    const { x, z } = this.p, r = Math.hypot(x, z) || 1, aus = klemm((r - KREIS) / 130, -1, 1) * 0.9;
    return winkel(Math.atan2(z / r, -x / r) - aus - this.yaw); // außen nach innen lenken und umgekehrt
  }
  /** Eine Gabelung läuft lange geradeaus: Drehung zur Sehne, die wieder auf dem Kreis endet. */
  sehne() {
    const { x, z } = this.p, w = Math.atan2(z, x) + 2 * Math.asin(GABEL_LANG / 2 / KREIS);
    return winkel(Math.atan2(x - Math.cos(w) * KREIS, z - Math.sin(w) * KREIS) - this.yaw);
  }
  /** Flug über eine Lücke: g Meter weit mit Tempo v. */
  flug(g, dreh = 0) { // dreh: Richtungswechsel in der Luft, als Bogen geflogen
    this.p.x -= Math.sin(this.yaw + dreh / 2) * g; this.p.z -= Math.cos(this.yaw + dreh / 2) * g; this.yaw += dreh; this.p.y += this.m * g - SURF_G * g * g / (2 * this.v * this.v); this.m -= SURF_G * g / (this.v * this.v); this.weite += g;
  }
  anfuegen(e) {
    e.i = this.stuecke.length; e.etappe = this.etappe; e.weite = this.weite; e.v0 = this.v; e.soll = TEMPO(this.etappe); this.stuecke.push(e);
    const a = punkt(e, e.L), dy = e.y - a.y; this.v = klemm(Math.sqrt(Math.max(100, this.v * this.v + 2 * SURF_G * dy)), e.soll * 0.8, e.soll * 1.2); e.v1 = this.v; // Tempo aus dem Höhenunterschied
    this.yaw = a.yaw; this.m = e.m1; this.weite += e.L; return a;
  }
  weiter() {
    if (this.gabel) this.gabelung(); else if (this.rest > 0) { this.rest--; this.rampe(); } else { this.bahn(false); }
  }
  /** Beide Wege einer Gabelung bauen: stuecke[i] ist der linke, stuecke[i].anders der rechte. */
  gabelung() {
    const g = this.gabel, haupt = this.stuecke, start = haupt.length, schwerRechts = haupt[start - 1].schwerRechts, wege = [], sn = Math.sin(g.yaw), cs = Math.cos(g.yaw);
    const entlang = (p) => -(p.x - g.x) * sn - (p.z - g.z) * cs; // Meter seit dem Gabeltor, geradeaus
    this.gabel = null;
    for (let z = 0; z < 2; z++) {
      const schwer = (z === 1) === schwerRechts, weg = this.stuecke = haupt.slice(0, start);
      this.p = { ...g.ziele[z] }; this.yaw = g.yaw; this.m = g.m; this.v = g.v; this.weite = g.weite; this.seite = this.rng() < 0.5 ? 1 : -1;
      for (let i = 0; i < GABEL_RAMPEN; i++) this.rampe({ gerade: true, schwer });
      this.flug(this.v * 0.55); wege.push({ weg, schwer, p: { ...this.p }, v: this.v, m: this.m, weite: this.weite });
    }
    // Beide Endbahnen reichen gleich weit, damit ihre Tore nebeneinander stehen
    const bis = Math.max(...wege.map(w => entlang(w.p))) + 34;
    for (const w of wege) {
      this.stuecke = w.weg; this.p = w.p; this.yaw = g.yaw; this.m = w.m; this.v = w.v; this.weite = w.weite; const L = bis - entlang(w.p);
      const e = { art: 'bahn', x: w.p.x, y: w.p.y - 2.6, z: w.p.z, yaw: g.yaw, k: 0, L, m0: -0.03, m1: -0.03, teile: [[0, L, 8.5]], tor: null, start: Math.max(3, L - 30), ende: true, schwer: w.schwer };
      this.p = this.anfuegen(e); w.e = e; w.tor = this.p; w.weite = this.weite;
    }
    // Gemeinsames Ziel: auf der Mittellinie hinter beiden Toren
    this.etappe++;
    const v = TEMPO(this.etappe), oben = Math.max(...wege.map(w => w.tor.y)), hoch = klemm(HOEHE - oben, 0, WURF_HOCH), G = v * WURF_T, weit = bis + G;
    const ziel = { x: g.x - sn * weit, y: oben + hoch, z: g.z - cs * weit };
    wege.forEach((w) => { w.e.tor = { ...ziel, T: WURF_T, quer: true }; w.e.naechste = this.etappe; });
    for (let i = start; i < wege[0].weg.length; i++) { wege[0].weg[i].anders = wege[1].weg[i]; wege[0].weg[i].gabel = true; }
    this.stuecke = wege[0].weg; this.p = ziel; this.yaw = g.yaw; this.m = wurfGefaelle(hoch, v); this.v = v; this.weite = Math.max(wege[0].weite, wege[1].weite) + G; this.rest = this.rampenZahl();
  }
  rampenZahl() { return Math.min(10, 6 + Math.floor(this.etappe / 2)); } // Rampen bis zur nächsten Laufbahn
  /** gerade und schwer gelten in Gabelungen: keine Kurven, dafür ein leichter oder ein schwerer Weg. */
  rampe({ gerade = false, schwer = null } = {}) {
    const n = this.etappe, soll = TEMPO(n), neu = this.stuecke.at(-1).art === 'bahn', hart = schwer === true, mild = schwer === false;
    const ab = this.abweichung(), davor = this.seite, seite = this.seite = gerade ? (hart || this.rng() < 0.4 ? -this.seite : this.seite) : Math.abs(ab) > 0.25 ? (this.rng() < 0.85 || Math.abs(ab) > 0.6 ? -Math.sign(ab) : Math.sign(ab)) : this.rng() < 0.85 ? -this.seite : this.seite;
    let sturz = false;
    if (!neu) { // nach einem Tor steht die Landestelle schon fest
      sturz = !mild && this.rng() < (hart ? 0.3 : 0.2); // Sturzflug: lange in der Luft, die nächste Rampe liegt weit unten
      const zeit = sturz ? this.zufall(0.95, 1.2) : mild ? this.zufall(0.5, 0.7) : this.zufall(0.7, Math.min(1.05, 0.85 + n * 0.03)) * (hart ? 1.05 : 1);
      // Richtungswechsel: im Zickzack, aber weiter um den Kreis (in Gabelungen geradeaus)
      const dreh = gerade || sturz ? 0 : klemm(ab * 0.5 + (this.zick = -this.zick) * this.zufall(0.15, 0.35), -0.45, 0.45);
      this.flug(this.v * zeit * (seite === davor ? 0.85 : 1), dreh);
    }
    const grad = this.zufall(49, Math.min(56, 51 + n * 0.6)) * Math.PI / 180, steil = Math.tan(grad), h = this.zufall(0.92, 1.08) * Math.max(6.5, 9.8 - n * 0.35) * (hart ? 0.8 : mild ? 1.2 : 1), L = this.zufall(52, 95) * (0.85 + soll / 170) * (hart ? 0.85 : 1);
    // Die Schräge drückt zur eigenen Seite, deshalb dreht die Rampe nur dorthin
    const k = !gerade && Math.sign(ab) === -seite ? klemm(ab / L, -1 / 160, 1 / 160) * this.zufall(0.8, 1) : 0;
    const m0 = klemm(this.m, sturz ? -0.8 : -0.55, 0.05), v1 = soll * this.zufall(0.95, 1.1), dy = (this.v * this.v - v1 * v1) / (2 * SURF_G) - this.zufall(1, 5), m1 = klemm(2 * dy / L - m0, -0.1, 0.32);
    // Ideallinie knapp unter halber Höhe der Schräge, 0,8 m unter der Flugbahn, damit man von oben aufsetzt
    const tief = h * 0.45, a = tief / steil, rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const e = { art: 'rampe', x: this.p.x - seite * a * rx, y: this.p.y + tief - 0.8, z: this.p.z - seite * a * rz, yaw: this.yaw, k, L, m0, m1, seite, steil, h, w: h / steil, halb: !mild && (hart || (n >= 1 && this.rng() < Math.min(0.5, 0.2 + n * 0.1))) && (neu || seite !== davor), schwer };
    if (!neu && !mild && L >= 55 && this.rng() < (hart ? 0.8 : Math.min(0.75, 0.45 + n * 0.08))) e.sperre = { s: L * this.zufall(0.32, 0.5), art: this.rng() < 0.5 ? 'oben' : 'unten' };
    const b = this.anfuegen(e), r2x = Math.cos(this.yaw), r2z = -Math.sin(this.yaw);
    this.p = { x: b.x + seite * a * r2x, y: b.y - tief, z: b.z + seite * a * r2z };
  }
  /** Laufbahn zum Sprinten und Hüpfen, am Ende das Schubtor. Sie ist zugleich Kontrollpunkt. */
  bahn(erste) {
    const n = this.etappe; if (!erste) this.flug(this.v * 0.55);
    const teile = []; let L = 0;
    if (erste) { teile.push([0, 26, 6]); L = 26; }
    else {
      teile.push([0, 40, 8.5]); L = 40;
      for (let i = 0, z = 3 + Math.floor(this.rng() * 3); i < z; i++) { const l = this.zufall(9, 14); L += 2.8; teile.push([L, L + l, i === z - 1 ? 5 : this.zufall(2.6, 3.6)]); L += l; }
    }
    const gabelt = !erste && this.etappe % 2 === 0; // vor einer Gabelung dreht die Bahn schon in deren Richtung
    const k = erste ? 0 : klemm((gabelt ? this.sehne() : this.abweichung()) / L, -1 / 130, 1 / 130), m = erste ? 0 : -0.03;
    const e = { art: 'bahn', x: this.p.x, y: this.p.y - (erste ? 0 : 2.6), z: this.p.z, yaw: this.yaw, k, L, m0: m, m1: m, teile, tor: null, start: teile.at(-1)[0] + 3, erste };
    this.p = this.anfuegen(e);
    // Schubtor: wirft auf die erste Rampe der nächsten Etappe und holt die verlorene Höhe zurück. Jede zweite Laufbahn gabelt sich in zwei Tore.
    if (!erste) this.etappe++;
    const v = TEMPO(this.etappe), dreh = gabelt ? klemm(this.sehne(), -0.8, 0.8) : klemm(this.abweichung(), -0.6, 0.6), hoch = klemm(HOEHE - this.p.y, gabelt ? 0 : 6, gabelt ? WURF_HOCH : 80), ende = -0.34 * v, start = Math.sqrt(ende * ende + 2 * SURF_G * hoch), T = gabelt ? WURF_T : (start - ende) / SURF_G;
    this.yaw += dreh; const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), tor = { x: this.p.x - sn * v * T, y: this.p.y + hoch, z: this.p.z - cs * v * T }; e.naechste = this.etappe;
    if (gabelt) {
      e.schwerRechts = this.rng() < 0.5; // steht schon hier fest, für Torfarben und Hinweis
      e.tore = [-GABEL_QUER, GABEL_QUER].map(q => ({ x: tor.x + cs * q, y: tor.y, z: tor.z - sn * q, T, quer: true }));
      this.gabel = { x: this.p.x, z: this.p.z, yaw: this.yaw, v, m: wurfGefaelle(hoch, v), weite: this.weite + v * T, ziele: e.tore.map(({ x, y, z }) => ({ x, y, z })) };
    } else { e.tor = { ...tor, T }; this.p = { ...tor }; this.m = -0.34; this.v = v; this.weite += v * T; this.rest = this.rampenZahl(); }
  }
}
/** Startplatz auf der Laufbahn i (Kontrollpunkt), versetzt um q Meter zur Seite. */
export function startplatz(strecke, i = 0, q = 0, z = 0) {
  const e = strecke.stueck(i, z), p = punkt(e, e.start); return [p.x + Math.cos(p.yaw) * q, p.y + 0.05, p.z - Math.sin(p.yaw) * q, p.yaw];
}
