// Bordwaffen im Browser: feuern (Kanone, Turm-MG, Bordkanonen), Zielanzeige, Granaten in der Luft, Mündungsfeuer und Einschläge.
// Gehört zu fahrzeugClient.js (F). Server und Nachrichten: src/net/bordwaffen.js, Werte: BORDWAFFEN in fahrzeugDaten.js.
import * as THREE from 'three';
import { BORDWAFFEN, muendung, zurWelt, sitzPunkt } from './fahrphysik.js';
import { heightAt, WATER_LEVEL } from '../world/terrain.js';
import { ART } from './effekte.js';

const zufall = (a, b) => a + Math.random() * (b - a), HOCH = new THREE.Vector3(0, 1, 0);
const CSS = `
#bord{position:fixed;inset:0;pointer-events:none;display:none;color:var(--hud-text)}#bord.an{display:block}
#bord .blick,#bord .rohr{position:absolute;left:0;top:0;will-change:transform}
#bord .blick::before{content:"";position:absolute;width:4px;height:4px;margin:-2px;border-radius:50%;background:#fffd;box-shadow:0 0 2px #000}
#bord .rohr{width:44px;height:44px;margin:-22px;border:2px solid #ffffffc9;border-radius:50%;box-shadow:0 0 3px #000a,inset 0 0 3px #000a}
#bord.kanone .rohr::before,#bord.kanone .rohr::after{content:"";position:absolute;background:#ffffffc9;box-shadow:0 0 2px #000}
#bord.kanone .rohr::before{left:19px;top:40px;width:2px;height:22px}#bord.kanone .rohr::after{left:12px;top:49px;width:16px;height:2px}
#bord.laedt .rohr{border-color:#f2c14e;opacity:.75}#bord.leer .rohr{border-color:#e8483b}#bord.bereit .rohr{border-color:#8fe39a}`;

export class BordClient {
  constructor(F) {
    this.F = F; this.cd = 0; this.hitze = 0; this.zuHeiss = false; this.nr = 0; this.granaten = new Map(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.r = new THREE.Vector3(); this.u = new THREE.Vector3(); this.zoom = 0; this.rueck = new Map();
    if (typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); this.el = document.createElement('div'); this.el.id = 'bord'; this.el.innerHTML = '<div class="blick"></div><div class="rohr"></div>'; document.getElementById('hud').prepend(this.el); [this.elBlick, this.elRohr] = this.el.children; }
  }
  /** Bordwaffe am eigenen Platz: { id, w } oder null. */
  get waffe() { const F = this.F, s = F.ich && !F.ich.wrack && F.daten().sitze[F.sitz]; return s?.waffe ? { id: s.waffe, w: BORDWAFFEN[s.waffe] } : null; }
  neuerPlatz() { this.hitze = 0; this.zuHeiss = false; this.cd = 0.35; }
  /** Mündung { p, r } am Platz i von f. MG und Blick folgen dem Schützen. */
  ort(f, i, yaw, pitch) {
    const d = this.F.daten(f); if (i === 0) return muendung(f.a, f.z, this.nr); const q = zurWelt(f.z, sitzPunkt(d, f.z, i)); q.x += Math.sin(yaw) * d.mg[2]; q.y += d.mg[1]; q.z += Math.cos(yaw) * d.mg[2]; const c = Math.cos(pitch), r = { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }; return { p: { x: q.x + r.x * 1.1, y: q.y + r.y * 1.1, z: q.z + r.z * 1.1 }, r };
  }
  schritt(dt) {
    const F = this.F, b = this.waffe, me = F.me; this.cd -= dt; const frei = b && me.alive && !F.gesperrt?.() && !F.pause?.(), f = F.ich, zieht = frei && F.keys.Mouse0; this.zoom += ((frei && F.keys.Mouse2 ? 1 : 0) - this.zoom) * (1 - Math.exp(-12 * dt));
    if (b?.w.dauer) { if (!zieht || this.zuHeiss) this.hitze = Math.max(0, this.hitze - dt * 0.42); if (this.hitze < 0.25) this.zuHeiss = false; }
    if (f && f.ladeT > 0) f.ladeT -= dt;
    if (zieht && this.cd <= 0) {
      if (b.w.mun && !(f.mun > 0)) { this.cd = 0.4; F.sound.click(2200, 0.03, 0.25, 'bandpass', 3); }
      else if (b.w.fall) { if (!(f.ladeT > 0)) this.kanone(f, b); } else if (!this.zuHeiss) for (let n = 0; this.cd <= 0 && n < 4 && !this.zuHeiss && !(b.w.mun && !(f.mun > 0)); n++) { this.cd += b.w.takt; this.schnell(f, b); }
    }
    if (this.cd < 0) this.cd = 0;
    for (const [id, g] of this.granaten) { g.t += dt; const n = Math.min(4, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { g.v.y -= BORDWAFFEN.kanone.fall * h; g.p.addScaledVector(g.v, h); if (Math.random() < 0.6) F.fx(g.p.x, g.p.y, g.p.z, 0, 0.1, 0, zufall(0.3, 0.7), 0.06, 0.3, 1, 0, 0.55, 0.53, 0.5, 0.2, ART.RAUCH, 0, 0.5); } F.fx(g.p.x, g.p.y, g.p.z, 0, 0, 0, 0.05, 0.5, 0.5, 0, 0, 9, 5, 2, 1, ART.SCHEIN); if (g.t > 5) this.granaten.delete(id); }
    for (const [id, k] of this.rueck) { const n = k - dt * 1.6; if (n <= 0) this.rueck.delete(id); else this.rueck.set(id, n); }
  }
  kanone(f, b) {
    const m = muendung(f.a, f.z), l = (o) => [o.x, o.y, o.z].map(v => +v.toFixed(3)); f.ladeT = b.w.takt; this.cd = 0.2; this.F.net.send({ t: 'bordschuss', f: f.id, p: l(m.p), r: l(m.r) }); this.F.beben(0.4);
  }
  schnell(f, b) {
    const F = this.F, w = b.w, m = this.ort(f, F.sitz, F.me.yaw, F.me.pitch); this.nr++; this.hitze += w.takt / w.dauer; if (this.hitze >= 1) { this.hitze = 1; this.zuHeiss = true; F.sound.click(3800, 0.5, 0.16, 'highpass', 0.7); } if (w.mun) f.mun--;
    const o = this.v.copy(m.p), r = this.r.copy(m.r); // Rohre laufen auf 220 m zusammen, das MG schießt auf die Blickmitte
    if (F.sitz === 0) { zurWelt(f.z, [0, 1.35, -220], this.w); r.copy(this.w).sub(o).normalize(); } else { F.camera.getWorldDirection(this.w); const p = F.camera.position, h = F.col.raycast(p, this.w, w.range); r.copy(this.w).multiplyScalar(h ? Math.max(4, h.distance) : 120).add(p).sub(o).normalize(); }
    const s = Math.sqrt(Math.random()) * w.spread * Math.PI / 180, a = Math.random() * 6.283; this.u.crossVectors(r, HOCH).normalize(); this.w.crossVectors(this.u, r); r.addScaledVector(this.u, Math.cos(a) * s).addScaledVector(this.w, Math.sin(a) * s).normalize();
    const wh = F.col.raycast(o, r, w.range); let t = wh ? wh.distance : w.range; const wasser = r.y < 0 && o.y > WATER_LEVEL ? (WATER_LEVEL - o.y) / r.y : 1e9; const nass = wasser < t; if (nass) t = wasser;
    const ph = F.trefferPerson(o, r, t), fh = F.strahl(o, r, ph ? ph.t : t), end = o.clone().addScaledVector(r, fh ? fh.t : ph ? ph.t : t), fall = (q) => q > w.range * 0.5 ? 1 - 0.5 * (q - w.range * 0.5) / (w.range * 0.5) : 1;
    if (fh) { F.effekte.treffer(end, null, 'metall'); F.treffer(fh.f, w.fz * fall(fh.t), b.id); F.trefferZeigen(); } else if (ph) { F.personGetroffen(ph.r, Math.max(1, Math.round(w.dmg * fall(ph.t) * (ph.head ? 1.5 : 1))), ph.head, b.id, end, r); F.trefferZeigen(); } else if (nass) F.effekte.treffer(end, HOCH, 'wasser'); else if (wh && t < 350) F.einschlag(wh);
    const l = (q) => [q.x, q.y, q.z].map(v => +v.toFixed(2)); F.net.send({ t: 'shot', a: l(o), b: l(end), w: b.id }); F.effekte.leuchtspur(o, end); this.feuer(o, r, true); F.sound.shot(w.sound, 0); F.beben(F.sitz ? 0.03 : 0.05);
  }
  feuer(p, r, ego = false) { const f = this.F; f.effekte.feuer(p, r, { art: 'lmg' }); f.fx(p.x, p.y, p.z, r.x * 0.5, r.y * 0.5, r.z * 0.5, 0.04, 0.22, 0.3, 0, 0, 8, 6, 4, ego ? 0.7 : 1, ART.FLAMME); }

  onNet(m) {
    const F = this.F;
    if (m.t === 'fzmun') { const f = F.liste.get(m.f); if (f) f.mun = m.m; return true; }
    if (m.t === 'granate') {
      const f = F.liste.get(m.f), p = new THREE.Vector3(...m.p), v = new THREE.Vector3(...m.v), r = v.clone().normalize(); if (f) { f.mun = m.m; if (F.ich === f) { f.ladeT = Math.max(f.ladeT || 0, BORDWAFFEN.kanone.takt - 0.2); if (F.sitz) F.beben(0.3); } this.rueck.set(f.id, 1); } this.granaten.set(m.id, { p: p.clone(), v, t: 0 }); this.abschuss(p, r, m.by); return true;
    }
    if (m.t === 'einschlag') { const g = this.granaten.get(m.id); this.granaten.delete(m.id); this.explosion(new THREE.Vector3(...m.p), g); return true; }
    return false;
  }
  abschuss(p, r, by) {
    const F = this.F, d = F.sound.dist(p), k = 1 / (1 + d / 70); F.effekte.feuer(p, r, { art: 'sniper' }); const fx = (q, s, v, l, a, b, zug, ...rest) => F.fx(p.x + r.x * q, p.y + r.y * q, p.z + r.z * q, r.x * v + zufall(-s, s), r.y * v + zufall(-s, s), r.z * v + zufall(-s, s), l, a, b, zug, ...rest);
    fx(0.4, 0, 0, 0.09, 2.2, 3, 0, 0, 9, 5, 2, 1, ART.SCHEIN); fx(0.3, 0, 0, 0.06, 0.9, 1.3, 0, 0, 9, 7, 4, 1, ART.FLAMME); for (let i = 0; i < 5; i++) fx(0.2, 1.2, zufall(6, 18), zufall(0.12, 0.25), 0.3, zufall(0.7, 1.2), 5, 0, 8, 4, 1.4, 1, ART.FEUERBALL, 0, zufall(-1, 1)); for (let i = 0; i < 14; i++) fx(0.3, 2.4, zufall(2, 14), zufall(1, 2.6), 0.3, zufall(1.2, 2.4), 3.5, -0.3, 0.5, 0.48, 0.45, 0.4, ART.RAUCH, 0, zufall(-0.6, 0.6));
    const g = Math.max(heightAt(p.x, p.z), WATER_LEVEL); if (p.y - g < 5) for (let i = 0; i < 12; i++) { const w = i / 12 * 6.283; F.fx(p.x + Math.sin(w), g + 0.2, p.z + Math.cos(w), Math.sin(w) * zufall(3, 7), zufall(0.2, 1), Math.cos(w) * zufall(3, 7), zufall(0.8, 1.8), 0.4, 1.8, 2.4, 0, 0.42, 0.37, 0.28, 0.28, ART.RAUCH, 0, zufall(-0.6, 0.6)); }
    F.sound.boom(p, by); F.sound.click(150, 0.5, 1.1 * k, 'lowpass', 0.8, 0, p); F.sound.click(2600, 0.09, 0.7 * k, 'bandpass', 0.8, 0, p);
  }
  explosion(p, g) {
    const F = this.F, nass = p.y < WATER_LEVEL + 0.3 && heightAt(p.x, p.z) < WATER_LEVEL, fx = (a, b, c, l, g0, g1, zug, fall, ...rest) => F.fx(p.x + zufall(-0.4, 0.4), p.y + zufall(0.1, 0.6), p.z + zufall(-0.4, 0.4), a, b, c, l, g0, g1, zug, fall, ...rest); F.sound.boom(p, 'granate'); F.aufscheuchen?.(p);
    if (nass) { for (let i = 0; i < 16; i++) fx(zufall(-1.5, 1.5), zufall(4, 11), zufall(-1.5, 1.5), zufall(0.8, 1.5), 0.3, zufall(0.8, 1.6), 0.9, 9, 0.62, 0.68, 0.7, 0.7, ART.FONTAENE, 0.14); }
    else {
      fx(0, 0, 0, 0.14, 4, 6, 0, 0, 9, 5, 2, 1, ART.SCHEIN); for (let i = 0; i < 7; i++) fx(zufall(-4, 4), zufall(1, 6), zufall(-4, 4), zufall(0.3, 0.75), 0.5, zufall(1.4, 2.5), 3, -1.2, 9, 4.2, 1.3, 1, ART.FEUERBALL, 0, zufall(-1, 1)); for (let i = 0; i < 12; i++) fx(zufall(-3, 3), zufall(1, 6), zufall(-3, 3), zufall(1.5, 3.4), 0.7, zufall(2, 3.8), 1.6, -0.7, ...(i % 3 ? [0.3, 0.26, 0.2] : [0.07, 0.065, 0.06]), 0.6, ART.RAUCH, 0, zufall(-0.5, 0.5));
      for (let i = 0; i < 22; i++) fx(zufall(-12, 12), zufall(3, 14), zufall(-12, 12), zufall(0.3, 1), 0.018, 0.008, 0.8, 9.8, 20, 11, 4, 1, ART.FUNKE, 0.03); for (let i = 0; i < 18; i++) fx(zufall(-7, 7), zufall(3, 10), zufall(-7, 7), zufall(0.8, 1.6), zufall(0.03, 0.1), 0.03, 0.3, 9.8, 0.13, 0.11, 0.08, 1, ART.BROCKEN, 0, zufall(-12, 12));
    }
    const d = F.me.pos.distanceTo(p); if (d < 40) F.beben((1 - d / 40) * 0.7);
  }

  /** Zielanzeige: Punkt = Blick, Kreis = wohin Rohr oder Nase gerade wirklich zeigen. */
  anzeige() {
    const el = this.el; if (!el) return; const F = this.F, b = this.waffe, an = !!b && F.me.alive; if (an !== this.an) { this.an = an; el.classList.toggle('an', an); } if (!an) return;
    const f = F.ich, cam = F.camera; let m = this.ort(f, F.sitz, F.me.yaw, F.me.pitch); if (F.sitz === 0 && b.w.fall) { // Kanone: Einschlagpunkt der Flugbahn suchen
      const p = this.v.copy(m.p), v = this.w.copy(m.r).multiplyScalar(b.w.v), h = 0.06; for (let i = 0; i < 60; i++) { this.r.copy(v).normalize(); const l = v.length() * h, t = F.col.raycast(p, this.r, l), q = F.strahl(p, this.r, l); if (t || q) { p.addScaledVector(this.r, Math.min(t?.distance ?? 1e9, q?.t ?? 1e9)); break; } p.addScaledVector(v, h); v.y -= b.w.fall * h; if (p.y < WATER_LEVEL) break; } this.v.copy(p); this.weit = Math.round(p.distanceTo(cam.position));
    } else if (F.sitz === 0) zurWelt(f.z, [0, 1.35, -220], this.v); else { cam.getWorldDirection(this.v).multiplyScalar(50).add(cam.position); }
    this.v.project(cam); const da = this.v.z < 1, B = innerWidth, H = innerHeight; this.elRohr.style.visibility = da ? '' : 'hidden'; if (da) this.elRohr.style.transform = `translate(${((this.v.x + 1) / 2 * B).toFixed(1)}px,${((1 - this.v.y) / 2 * H).toFixed(1)}px)`; this.elBlick.style.transform = `translate(${B / 2}px,${H / 2}px)`;
    const k = [b.id, b.w.mun && !(f.mun > 0) ? 'leer' : f.ladeT > 0 && b.w.fall || this.zuHeiss ? 'laedt' : b.w.fall ? 'bereit' : ''].join(' '); if (k !== this.klasse) { this.klasse = k; el.className = (an ? 'an ' : '') + k; }
  }
  /** Text und Balken für die Fahrzeuganzeige: [Text, 0..1, warnt]. */
  stand() { const b = this.waffe, f = this.F.ich; if (!b) return null; const n = b.w.mun ? (f.mun > 0 ? `${f.mun} Schuss` : 'leer') : ''; if (b.w.fall) return [f.ladeT > 0 && f.mun > 0 ? `lädt · ${n}` : n, f.mun > 0 ? 1 - Math.max(0, f.ladeT || 0) / b.w.takt : 0, false]; return [this.zuHeiss ? 'überhitzt' : n || 'bereit', this.hitze, this.zuHeiss]; }
}
