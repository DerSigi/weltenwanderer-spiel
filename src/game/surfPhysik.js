// Bewegung im Surf-Parcours, wie man sie von Surf-Karten kennt: keine Reibung auf den Schrägen, in der Luft zählt nur die Seitwärtstaste
// zusammen mit der Maus, beim Aufkommen geht nur das Tempo in die Fläche hinein verloren. Fester Takt, damit es bei jeder Bildrate gleich ist.
// Reine Rechenlogik ohne three.js und DOM (Test: tools/test-surf.mjs). Die Flächen kommen exakt aus surfStrecke.js, nicht aus Dreiecken.
import { lage, SURF_G, startplatz, sperreTrifft, BONUS } from './surfStrecke.js';

export const TAKT = 1 / 100;
const RADIUS = 0.4, SPRUNG = 6.6, LUFT_KAPPE = 0.8, LAUF = 7.7;
const L = {};

export class SurfLauf {
  /** melden(art, stück): 'aufsetzen', 'sprung', 'landung', 'tor', 'kontrolle', 'sturz' */
  constructor(strecke, melden = () => {}) { this.strecke = strecke; this.melden = melden; this.p = [0, 0, 0]; this.alt = [0, 0, 0]; this.v = [0, 0, 0]; this.stuerze = 0; this.weite = 0; this.serie = 0; this.besteSerie = 0; this.ab = 0; this.kontrolle = 0; this.kontrollWeg = 0; this.kontrollBonus = 0; this.versatz = 0; this.setze(0); }
  /** An den Kontrollpunkt i stellen. */
  setze(i) {
    const z = i === this.kontrolle ? this.kontrollWeg : 0; this.weg = z; this.bonus = i === this.kontrolle ? this.kontrollBonus : 0; this.wurfBahn = null;
    const s = startplatz(this.strecke, i, this.versatz, z); this.p[0] = s[0]; this.p[1] = s[1]; this.p[2] = s[2]; this.alt = this.p.slice(); this.v.fill(0); this.yaw = s[3];
    this.i = i; this.boden = true; this.schraeg = false; this.luftT = 0; this.rest = 0; this.sAlt = null; this.wurf = false; const e = this.strecke.stueck(i, z); this.ort = this.ab = e.weite + e.start + this.bonus; this.serie = 0;
  }
  /** Stück i auf dem Weg, den man an der letzten Gabelung gewählt hat. */
  stueck(i) { return this.strecke.stueck(i, this.weg); }
  get tempo() { return Math.hypot(this.v[0], this.v[2]); }
  /** dt beliebig; e = { yaw, vor, seite, sprung }: vor und seite von -1 bis 1. Gibt den Rest im Takt (0…1) zum Glätten zurück. */
  update(dt, e) {
    this.rest = Math.min(this.rest + dt, 0.25);
    while (this.rest >= TAKT) { this.rest -= TAKT; this.alt[0] = this.p[0]; this.alt[1] = this.p[1]; this.alt[2] = this.p[2]; if (!this.schritt(e)) break; }
    return this.rest / TAKT;
  }
  schritt(e) {
    if (this.wurfBahn) return this.fliege();
    const dt = TAKT, p = this.p, v = this.v, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw); let wx = -sn * e.vor + cs * e.seite, wz = -cs * e.vor - sn * e.seite; const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
    const S = this.strecke, soll = this.stueck(this.i).soll, warBoden = this.boden, warSchraeg = this.schraeg;
    // ---------- Tempo ----------
    let sprung = false;
    if (this.boden && e.sprung) { v[1] = Math.max(v[1], 0) + SPRUNG; this.boden = false; sprung = true; this.melden('sprung'); }
    if (this.boden) { // Laufbahn: aus dem Stand anlaufen, Schwung aus den Rampen läuft nur langsam aus
      const sp = this.tempo, ziel = wl ? Math.max(LAUF, sp * (1 - 0.1 * dt)) : Math.max(0, sp - 6 * dt), zx = wl ? wx * ziel : sp ? v[0] / sp * ziel : 0, zz = wl ? wz * ziel : sp ? v[2] / sp * ziel : 0, dx = zx - v[0], dz = zz - v[2], d = Math.hypot(dx, dz), a = Math.min(d, 45 * dt);
      if (d > 0) { v[0] += dx / d * a; v[2] += dz / d * a; }
    } else if (wl) { const rein = LUFT_KAPPE - (v[0] * wx + v[2] * wz); if (rein > 0) { v[0] += wx * rein; v[2] += wz * rein; } }
    const sp = this.tempo, grenze = soll * 1.1; if (sp > grenze) { const f = 1 - Math.min(0.9, (sp - grenze) / sp * 2.5 * dt); v[0] *= f; v[2] *= f; } // Luftwiderstand, sonst wächst das Tempo ohne Ende
    v[1] -= SURF_G * dt;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    // ---------- Flächen ----------
    this.boden = false; this.schraeg = false; let hier = null;
    for (let i = Math.max(0, this.i - 1); i <= this.i + 2; i++) {
      const t = this.stueck(i), o = lage(t, p[0], p[1], p[2], L); if (o.s < -1 || o.s > t.L + 1) { if (i === this.i) this.sAlt = o.s; continue; }
      if (i > this.i && o.s >= 0 && Math.abs(o.v) < 40 && Math.abs(o.u) < 30) { this.i = i; this.sAlt = null; }
      if (t.art === 'rampe') { if (sperreTrifft(t, o)) return this.sturz(true); this.rampe(t, o); } else if (this.bahn(t, o, sprung)) return true;
      if (this.wurfBahn) return true;
      if (i === this.i) { hier = t; this.ort = t.weite + Math.max(0, Math.min(t.L, o.s)) + this.bonus; this.sAlt = o.s; }
    }
    if (this.boden && !warBoden && this.luftT > 0.15) this.melden('landung'); if (this.schraeg && !warSchraeg && this.luftT > 0.15) this.melden('aufsetzen');
    this.luftT = this.boden || this.schraeg ? 0 : this.luftT + dt;
    this.weite = Math.max(this.weite, this.ort); this.serie = Math.max(0, this.ort - this.ab); this.besteSerie = Math.max(this.besteSerie, this.serie);
    // ---------- Sturz ----------
    const a = this.stueck(this.i), b = this.stueck(this.i + 1), tief = Math.min(a.y, a.y + (a.m0 + a.m1) / 2 * a.L, b.y) - (a.h || 0) - 14;
    if (v[1] < 0) this.wurf = false; // beim Wurf durch das Tor liegt das Ziel weit über einem
    if (p[1] < tief && !this.wurf) return this.sturz();
    return true;
  }
  /** Geführter Wurf an Gabelungen: geradeaus gleichmäßig, die Seite weich, damit man ohne Querfahrt genau auf der Linie ankommt. */
  fliege() {
    const w = this.wurfBahn, z = w.z, p = this.p, v = this.v, sn = Math.sin(w.yaw), cs = Math.cos(w.yaw), dx = z.x - w.x, dz = z.z - w.z0, vor = -dx * sn - dz * cs, quer = dx * cs - dz * sn;
    w.t = Math.min(z.T, w.t + TAKT); const f = w.t / z.T, g = f * f * (3 - 2 * f), q = quer * g, a = vor * f, y = w.y + w.vy * w.t - SURF_G * w.t * w.t / 2;
    p[0] = w.x - sn * a + cs * q; p[2] = w.z0 - cs * a - sn * q; p[1] = y; const av = vor / z.T, qv = quer * 6 * f * (1 - f) / z.T;
    v[0] = -sn * av + cs * qv; v[2] = -cs * av - sn * qv; v[1] = w.vy - SURF_G * w.t; this.boden = this.schraeg = false; this.luftT += TAKT;
    if (f >= 1) this.wurfBahn = null; return true;
  }
  /** Abgestürzt oder in eine Sperre geflogen: zurück zum Kontrollpunkt. */
  sturz(sperre = false) { this.stuerze++; this.melden('sturz', sperre); this.setze(this.kontrolle); return false; }
  rampe(t, o) {
    if (o.s < 0 || o.s > t.L) return; const p = this.p, v = this.v, u = o.u, sei = u >= 0 ? 1 : -1; if (Math.abs(u) > t.w + 0.3 || (t.halb && u * t.seite < -0.4)) return;
    // Abstand der Fußkugel zur Schräge; Normale aus Quergefälle und Längsgefälle
    const ml = o.m / (1 + t.k * u), sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), l = 1 / Math.hypot(1, t.steil, ml), nx = (ml * sn + sei * t.steil * cs) * l, ny = l, nz = (ml * cs - sei * t.steil * sn) * l, d = (o.v + RADIUS + Math.abs(u) * t.steil) * l - RADIUS;
    if (d >= 0) return;
    if (d < -1.6) { if (this.sAlt != null && this.sAlt < 0 && o.v > -t.h) { v[0] *= 0.1; v[2] *= 0.1; } return; } // gegen die Stirnseite geflogen, oder längst darunter
    p[0] -= nx * d; p[1] -= ny * d; p[2] -= nz * d; const rein = v[0] * nx + v[1] * ny + v[2] * nz; if (rein < 0) { v[0] -= nx * rein; v[1] -= ny * rein; v[2] -= nz * rein; }
    this.schraeg = true; this.nah = sei;
    // Wer zu langsam ist, wird sacht auf das Tempo gezogen, mit dem die nächste Lücke zu schaffen ist
    const f = Math.max(0, Math.min(1, o.s / t.L)), ziel = (t.v0 + (t.v1 - t.v0) * f) * 0.98, laengs = -v[0] * sn - v[2] * cs; if (laengs < ziel) { const a = Math.min(ziel - laengs, 14 * TAKT); v[0] -= sn * a; v[2] -= cs * a; v[1] += o.m * a; }
  }
  /** Laufbahn und Schubtor. Gibt true zurück, wenn das Tor geworfen hat. */
  bahn(t, o, sprung) {
    const p = this.p, v = this.v;
    if (o.s >= t.L - 0.6 && o.v > -1 && o.v < 9 && Math.abs(o.u) < 9 && this.i === t.i) { // Tor: Wurf genau auf die Landestelle, egal wo man durchkommt
      // An der Gabelung entscheidet die Seite, durch welches Tor man läuft; hinter dem Ende eines Wegs zählt der schwere extra
      let z = t.tor; if (t.tore) { this.weg = o.u > 0 ? 1 : 0; z = t.tore[this.weg]; }
      this.kontrolle = t.i; this.kontrollWeg = t.ende ? this.weg : 0; this.kontrollBonus = this.bonus; this.ort = t.weite + t.L + this.bonus;
      if (t.ende) { if (t.schwer) this.bonus += BONUS; this.weg = 0; }
      this.i = t.i + 1; this.sAlt = null; this.boden = false; this.wurf = true; this.luftT = 0;
      if (z.quer) this.wurfBahn = { z, t: 0, x: p[0], y: p[1], z0: p[2], yaw: t.yaw + t.k * t.L, vy: (z.y - p[1]) / z.T + SURF_G * z.T / 2 };
      else { v[0] = (z.x - p[0]) / z.T; v[2] = (z.z - p[2]) / z.T; v[1] = (z.y - p[1]) / z.T + SURF_G * z.T / 2; }
      this.weite = Math.max(this.weite, this.ort); this.melden('tor', t); return true;
    }
    if (sprung || o.v > 0 || o.v < -1.4) return false;
    for (const [a, b, w] of t.teile) if (o.s > a - 0.8 && o.s < b + 0.8 && Math.abs(o.u) < w + 0.3) {
      p[1] -= o.v; const vh = -v[0] * Math.sin(o.yaw) - v[2] * Math.cos(o.yaw); if (v[1] < vh * o.m) v[1] = vh * o.m; this.boden = true;
      if (this.kontrolle < t.i) { this.kontrolle = t.i; this.kontrollWeg = t.ende ? this.weg : 0; this.kontrollBonus = this.bonus; this.melden('kontrolle', t); } return false;
    }
    return false;
  }
}
