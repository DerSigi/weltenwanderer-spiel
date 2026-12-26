// Fahrzeuge im Browser: Modelle, Einsteigen, Steuern, Mitfahren, Sitzposen der anderen, Anzeige, Staub/Rauch und Motorklang.
// Der Fahrer rechnet sein Fahrzeug selbst (fahrphysik.js) und schickt es als `fahrt`; alle anderen bekommen `fz` und rechnen dazwischen weiter.
// Server: src/net/fahrbetrieb.js. main.js ruft: onNet, schritt (vor der Kamera), kamera, figur/meineFigur, schieben, strahl, taste, update, drawMini.
import { kbd, kbdLaufen } from './tasten.js';
import * as THREE from 'three';
import { FAHRZEUGE, BORDWAFFEN, neuerZustand, simuliere, packen, entpacken, zurWelt, insFahrzeug, sitzPunkt, vomTurm, winkel, strahlTreffer, fussgaenger } from './fahrphysik.js';
import { heightAt, roadDist, WATER_LEVEL } from '../world/terrain.js';
import { bausatz } from '../items/bausatz.js';
import { buildAuto } from '../vehicles/fahrzeuge/auto.js';
import { buildMotorrad } from '../vehicles/fahrzeuge/motorrad.js';
import { buildBoot } from '../vehicles/fahrzeuge/boot.js';
import { buildHeli } from '../vehicles/fahrzeuge/heli.js';
import { buildPanzer, laufeKette } from '../vehicles/fahrzeuge/panzer.js';
import { buildJet } from '../vehicles/fahrzeuge/jet.js';
import { BordClient } from './bordClient.js';
import { sitzPose } from '../characters/sitzposen.js';
import { Motorklang } from './motorklang.js';
import { ART } from './effekte.js';

const BAU = { auto: buildAuto, motorrad: buildMotorrad, boot: buildBoot, heli: buildHeli, panzer: buildPanzer, jet: buildJet };
const NAH = 130, FERN = 1100, SCHATTEN = 75, AUGE = 0.8, SENDEN = 1 / 15; // Meter bzw. Sekunden
const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), zufall = (a, b) => a + Math.random() * (b - a);
const CSS = `
#fahrt{display:none;position:fixed;left:50%;bottom:var(--hud-edge);transform:translateX(-50%);text-align:center;font-family:var(--tech);color:var(--hud-text);text-shadow:var(--hud-shadow);min-width:clamp(230px,34vmin,380px);padding:.5em 1.2em calc(var(--hud-fs-3) * 3.6);background:radial-gradient(ellipse at 50% 70%,#0a171ea6,#0a171e66 55%,#0a171e00 78%)}
#fahrt.an{display:block}#fahrt .kopf{display:flex;align-items:flex-end;justify-content:center;gap:1.1em}
#fahrt .wert b{font:800 calc(var(--hud-fs-1) * 1.05)/1 var(--titel);letter-spacing:-.03em;font-variant-numeric:tabular-nums}#fahrt .wert small{font-size:var(--hud-fs-3);color:var(--hud-text-dim);margin-left:.35em}
#fahrt .name{font-size:var(--hud-fs-3);color:var(--hud-text);margin-bottom:.15em}
#fahrt .huelle{height:4px;border-radius:2px;overflow:hidden;margin:.45em 0 .5em;background:#ffffff2b;box-shadow:0 0 0 1px #0006}#fahrt .huelle i{display:block;height:100%;background:#e9f1e4}
#fahrt .waffe{display:flex;align-items:center;justify-content:center;gap:.7em;margin:0 0 .5em;font-size:var(--hud-fs-3)}#fahrt .waffe i{display:block;width:7em;height:3px;background:#ffffff2b}#fahrt .waffe i b{display:block;height:100%;background:#f3c064}
#fahrt .sitze{display:flex;justify-content:center;gap:5px;font-size:var(--hud-fs-3)}#fahrt .sitze span{padding:.12em .6em;background:var(--hud-bg);border-radius:var(--rund);border-bottom:2px solid #ffffff2e;color:var(--hud-text-dim);white-space:nowrap;max-width:11em;overflow:hidden;text-overflow:ellipsis}
#fahrt .sitze .da{color:var(--hud-text);border-color:#ffffff8c}#fahrt .sitze .ich{border-color:var(--welt);color:var(--welt-hell)}
#fahrt .tasten{position:absolute;left:50%;bottom:.3em;transform:translateX(-50%);width:44vw;line-height:1.65;text-wrap:balance;font-size:var(--hud-fs-3);color:var(--hud-text-dim);transition:opacity .6s}#fahrt .tasten span{white-space:nowrap}#fahrt .tasten.weg{opacity:0}`;

/** Vorlage zerlegen: Bezüge auf bewegliche Teile als Nummern in der Traverse-Folge, damit Kopien sie wiederfinden. */
function vorlage(proto) {
  const nr = new Map(); let i = 0; proto.traverse(o => nr.set(o, i++)); const u = proto.userData, n = (o) => o ? nr.get(o) : null, l = (a) => (a || []).map(n);
  const t = { raeder: l(u.raeder), roll: l((u.raeder || []).map(r => r.userData.dreh)), lenk: n(u.lenkrad?.userData.dreh), gabel: n(u.gabel), motor: n(u.motor), schraube: n(u.motor?.userData.schraube), rotor: n(u.rotor), blaetter: n(u.blaetter), scheibe: n(u.scheibe), heckblaetter: n(u.heckblaetter), heckscheibe: n(u.heckscheibe), knueppel: n(u.knueppel), turm: n(u.turm), rohr: n(u.rohr), mg: n(u.mg), ketten: l(u.ketten), fahrwerk: n(u.fahrwerk), klappen: n(u.klappen), klappenZu: n(u.klappenZu), glut: n(u.glut), glas: l(u.glas), licht: l(u.licht) };
  proto.traverse(o => { o.userData = {}; }); return { proto, t };
}
function kopie({ proto, t }) {
  const g = proto.clone(true), alle = []; g.traverse(o => alle.push(o)); const h = (n) => Array.isArray(n) ? n.map(h) : n == null ? null : alle[n], teile = {}; for (const k in t) teile[k] = h(t[k]);
  for (const s of [teile.scheibe, teile.heckscheibe, teile.glut]) if (s) s.material = s.material.clone(); return { g, teile };
}
/** Grobes Modell für große Entfernung: ein Netz je Fahrzeug. */
function fernmodell(ctx, a) {
  const k = bausatz(ctx), g = new THREE.Group(), d = FAHRZEUGE[a], H = Math.PI / 2, F = { auto: 0x5b5a43, motorrad: 0x5a3520, boot: 0x4a4f4c, heli: 0x3b4238, panzer: 0x545841, jet: 0x5f6a70 }[a]; for (const [x, y, z, hx, hy, hz] of d.boxen) k.box('lack', F, hx * 2, hy * 2, hz * 2, x, y, z, 0, 0, 0, 0);
  if (d.kette) { for (const x of [-1.32, 1.32]) k.box('lack', 0x24241f, 0.6, 0.95, 5.8, x, 0.5, 0, 0, 0, 0, 0); k.cyl('lack', F, 0.1, 0.1, 3.9, 0, 1.9, -3.4, 8, H); } else if (d.art === 'land') for (const z of d.achsen) for (const x of d.zwei ? [0] : [-0.79, 0.79]) k.cyl('lack', 0x191a1a, d.rad, d.rad, d.zwei ? 0.1 : 0.25, x, d.rad, z, 10, 0, 0, H);
  if (a === 'auto') for (const z of [0.52, 1.5, -0.46]) { k.box('lack', 0x1d1e1f, 1.26, 0.06, 0.06, 0, 1.93, z, 0, 0, 0, 0); for (const x of [-0.62, 0.62]) k.box('lack', 0x1d1e1f, 0.06, 0.9, 0.06, x, 1.5, z, 0, 0, 0, 0); }
  if (a === 'boot') { for (const x of [-1.03, 1.03]) k.cyl('lack', F, 0.22, 0.22, 4.4, x, 0.38, 0.7, 8, H); for (const x of [-0.8, 0.8]) k.box('lack', 0x1d1e1f, 0.06, 1.7, 0.06, x, 1.15, 2.1, 0, 0, 0, 0); k.box('lack', 0x1d1e1f, 1.6, 0.08, 0.1, 0, 2, 2, 0, 0, 0, 0); }
  if (a === 'heli') { k.box('lack', F, 1.7, 0.2, 2.6, 0, 2.3, -0.1, 0, 0, 0, 0); k.box('lack', 0x20241f, 1.6, 1.4, 1.2, 0, 1.5, 1.1, 0, 0, 0, 0); k.box('lack', F, 0.08, 1.8, 0.6, 0, 2.2, 6.3, 0, 0, 0, 0); for (const x of [-0.98, 0.98]) k.box('lack', 0x1d1e1f, 0.08, 0.08, 3.4, x, 0.05, -0.2, 0, 0, 0, 0); for (const r of [0, H]) k.box('lack', 0x202224, 9.2, 0.03, 0.2, 0, 3.04, 0.2, 0, r, 0, 0); }
  if (a === 'jet') { k.cyl('lack', F, 0.45, 0.02, 2.2, 0, 1.25, -4.5, 10, -H); k.box('lack', 0x20262a, 0.8, 0.5, 1.8, 0, 2.1, -2.5, 0, 0, 0, 0); k.box('lack', 0x2a2725, 0.9, 0.9, 0.8, 0, 1.42, 4.9, 0, 0, 0, 0); }
  return k.into(g);
}
const WRACK = new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: 0.96, metalness: 0.2 });
const LICHT_AN = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xfff0d0, emissiveIntensity: 3.2, roughness: 0.12 });

export class FahrzeugClient {
  constructor(o) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.liste = new Map(); this.ich = null; this.sitz = -1; this.sitzVon = new Map(); this.hart = 0; this.sendT = 0; this.nahe = null; this.eingabe = { gas: 0, lenk: 0, hoch: 0, bremse: false, an: true }; this.klang = new Motorklang(o.sound, o.flugklaenge);
    this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.p = {}; this.tipT = 0; this.bord = new BordClient(this);
    if (typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); this.el = document.createElement('div'); this.el.id = 'fahrt'; document.getElementById('hud').appendChild(this.el); }
  }
  get faehrt() { return !!this.ich && this.sitz === 0; }
  /** Hände am Steuer oder an einer Bordwaffe: die eigene Waffe bleibt weg. */
  get belegt() { return !!this.ich && (this.sitz === 0 || !!this.daten().sitze[this.sitz].waffe); }
  /** Blick steuert Turm oder Flugzeugnase und dreht nicht mit dem Fahrzeug. */
  get zielt() { const d = this.ich && this.daten(); return !!d && this.sitz === 0 && !!(d.turm || d.jet); }
  get tempo() { return this.ich ? Math.hypot(this.ich.z.vx, this.ich.z.vz) : 0; }
  daten(f = this.ich) { return FAHRZEUGE[f.a]; }

  // ---------- Netzwerk ----------
  onNet(m) {
    switch (m.t) {
      case 'fahrzeuge': if (!m.teil) this.leeren(); for (const i of m.l) this.setze(i); this.sitzeNeu(); return true;
      case 'fz': for (const [id, ...z] of m.l) { const f = this.liste.get(id); if (!f || (f === this.ich && this.faehrt)) continue; const ya = f.ziel.ya, alt = f.ruf || 0; entpacken(z, f.ziel); f.ruf = this.zeit; f.om = this.zeit - alt < 0.5 && this.zeit > alt ? klemme(winkel(f.ziel.ya - ya) / Math.max(0.05, this.zeit - alt), -3, 3) : 0; f.wach = this.zeit; } return true;
      case 'sitz': this.sitzNachricht(m); return true;
      case 'fzhp': { const f = this.liste.get(m.f); if (f) { if (f === this.ich && m.hp < f.hp - 20) this.beben(0.25); f.hp = m.hp; } return true; }
      case 'fzknall': { const f = this.liste.get(m.f); if (f) this.knall(f, m.still); return true; }
      case 'hupe': { const f = this.liste.get(m.f); if (f) this.klang.hupe(f.z); return true; }
    }
    return this.bord.onNet(m);
  }
  setze(i) {
    let f = this.liste.get(i.id); if (f && f.a !== i.a) { this.weg(f); f = null; }
    if (!f) this.liste.set(i.id, f = { id: i.id, a: i.a, z: neuerZustand(0, 0, 0), roll: 0, dreh: 0, lenk: 0, staub: 0 });
    f.ziel = entpacken(i.z, {}); Object.assign(f.z, f.ziel); f.hp = i.hp; f.mun = i.m; f.ladeT = 0; f.s = i.s; f.om = 0; f.ruf = -9; f.wach = this.zeit || 0; if (!!i.w !== !!f.wrack) this.wrack(f, i.w); f.wrack = i.w ? (this.zeit || 0) - 60 : 0;
  }
  weg(f) { for (const g of [f.g, f.fern]) g?.removeFromParent(); for (const s of [f.teile?.scheibe, f.teile?.heckscheibe, f.teile?.glut]) s?.material.dispose(); this.liste.delete(f.id); }
  leeren() { this.bord.granaten.clear(); for (const f of [...this.liste.values()]) this.weg(f); this.verlassen(); this.klang.aus(); }
  verlassen() { this.ich = null; this.sitz = -1; this.me.sitz = null; }
  sitzeNeu() { this.sitzVon.clear(); for (const f of this.liste.values()) f.s.forEach((id, i) => { if (id) this.sitzVon.set(id, { f, i }); }); }
  sitzNachricht(m) {
    const f = this.liste.get(m.f), me = this.me; if (!f) return; f.s = m.s; this.sitzeNeu(); const i = f.s.indexOf(me.id);
    if (i >= 0) {
      const neu = this.ich !== f; if (neu || i !== this.sitz) { if (neu) { me.yaw = f.z.ya + this.daten(f).sitze[i].ya; me.pitch = -0.08; this.tipT = 0; this.sound.click(700, 0.09, 0.3, 'lowpass', 1); this.sound.click(240, 0.12, 0.35, 'lowpass', 1, 0.05); } else if (i !== this.sitz) me.yaw = f.z.ya + this.daten(f).sitze[i].ya; this.tipT = 0; }
      if (neu || i !== this.sitz) this.bord.neuerPlatz(); this.ich = f; this.sitz = i; me.sitz = { f: f.id, i }; me.vel.set(0, 0, 0); me.reloadT = i === 0 ? 0 : me.reloadT; me.stance = 'stand'; me.sliding = false; me.mantle = null; if (i === 0) Object.assign(f.z, f.ziel); this.hudKey = null;
    } else if (this.ich === f) {
      this.verlassen(); const a = m.aus?.[me.id]; if (a && me.alive) { me.pos.fromArray(a.p); me.vel.fromArray(a.v || [0, 0, 0]); me.eye = 1.65; me.air = null; if (a.luft) { me.air = 'fall'; me.pitch = Math.min(-0.24, me.pitch); } else me.vel.multiplyScalar(0.25); me.grounded = false; me.swimming = false; me.lastGround = this.uhr(); this.beimAussteigen?.(); }
    }
    for (const id in m.aus || {}) { const r = this.remotes.get(+id); if (r) { r.cur.fromArray(m.aus[id].p); r.tgt.copy(r.cur); if (!r.alive) r.wurf = m.aus[id].v; } else if (+id === me.id && !me.alive) { me.pos.fromArray(m.aus[id].p); me.wurf = m.aus[id].v; } } // Tote fallen mit dem Schwung des Fahrzeugs (sturz.js)
  }

  // ---------- Modelle ----------
  modell(f) {
    this.vorlagen ||= {}; const v = this.vorlagen[f.a] ||= (() => { const g = BAU[f.a](this.ctx0(5)); g.traverse(o => { if (o.isMesh && !['glas', 'licht', 'rotorscheibe'].includes(o.name)) { o.castShadow = true; o.receiveShadow = true; } }); return vorlage(g); })();
    Object.assign(f, kopie(v)); f.g.rotation.order = 'YXZ'; f.schatten = true; this.scene.add(f.g); if (f.wrack) this.wrack(f, true);
  }
  fernbild(f) { this.fernVorlagen ||= {}; f.fern = (this.fernVorlagen[f.a] ||= fernmodell(this.ctx0(5), f.a)).clone(true); f.fern.rotation.order = 'YXZ'; this.scene.add(f.fern); if (f.wrack) f.fern.traverse(o => { if (o.isMesh) { o.userData.echt = o.material; o.material = WRACK; } }); }
  wrack(f, an) {
    for (const g of [f.g, f.fern]) g?.traverse(o => { if (!o.isMesh) return; const klar = ['glas', 'licht', 'rotorscheibe'].includes(o.name); if (an) { if (klar) o.visible = false; else if (!o.userData.echt) { o.userData.echt = o.material; o.material = WRACK; } } else { if (o.userData.echt) { o.material = o.userData.echt; o.userData.echt = null; } if (klar) o.visible = o.name !== 'rotorscheibe'; } });
  }
  knall(f, still) {
    f.wrack = this.zeit; f.hp = 0; f.z.n = 0; this.wrack(f, true); const { x, y, z } = f.z; if (still) { for (let i = 0; i < 14; i++) this.fx(x + zufall(-1, 1), WATER_LEVEL, z + zufall(-1, 1), zufall(-1, 1), zufall(1, 3), zufall(-1, 1), 0.9, 0.2, 0.9, 1, 9, 0.6, 0.66, 0.68, 0.6, ART.FONTAENE, 0.1); return; }
    this.sound.boom({ x, y: y + 1, z }, 'fz' + f.id); const p = (vx, vy, vz, l, g0, g1, zug, fall, r, g, b, a, art, s = 0, d = 0, sp = 0) => this.fx(x + zufall(-0.8, 0.8), y + zufall(0.5, 1.4), z + zufall(-0.8, 0.8), vx, vy, vz, l, g0, g1, zug, fall, r, g, b, a, art, s, d, sp);
    p(0, 0, 0, 0.16, 5, 7, 0, 0, 9, 5, 2, 1, ART.SCHEIN); for (let i = 0; i < 9; i++) p(zufall(-5, 5), zufall(2, 8), zufall(-5, 5), zufall(0.5, 1.1), 0.7, zufall(2.2, 3.6), 2.6, -1.5, 9, 4.2, 1.3, 1, ART.FEUERBALL, 0, zufall(-1, 1));
    for (let i = 0; i < 12; i++) p(zufall(-3, 3), zufall(2, 7), zufall(-3, 3), zufall(2.5, 5), 1, zufall(3, 5.5), 1.2, -1.2, 0.05, 0.047, 0.045, 0.75, ART.RAUCH, 0, zufall(-0.5, 0.5), zufall(0, 0.4)); for (let i = 0; i < 34; i++) p(zufall(-14, 14), zufall(3, 16), zufall(-14, 14), zufall(0.5, 1.4), 0.02, 0.008, 0.8, 9.8, 20, 11, 4, 1, ART.FUNKE, 0.03);
    for (let i = 0; i < 16; i++) p(zufall(-9, 9), zufall(4, 11), zufall(-9, 9), zufall(1, 1.8), zufall(0.03, 0.09), 0.03, 0.3, 9.8, 0.06, 0.055, 0.05, 1, ART.BROCKEN, 0, zufall(-12, 12)); const d = this.me.pos.distanceTo(this.v.set(x, y, z)); if (d < 45) this.beben((1 - d / 45) * 0.8);
  }
  fx(...a) { this.effekte.partikel.setze(...a); }

  // ---------- Steuern ----------
  /** Vor der Kamera: eigenes Fahrzeug rechnen, fremde weiterbewegen, eigenen Sitzplatz setzen. */
  schritt(dt, zeit) {
    this.zeit = zeit; const me = this.me, k = this.keys;
    if (this.ich && !me.alive) this.verlassen();
    if (this.faehrt && !this.ich.wrack) {
      const f = this.ich, e = this.eingabe, hoch = !this.gesperrt?.(), t = (...c) => hoch && c.some(x => k[x]) ? 1 : 0; e.gas = t('KeyW', 'ArrowUp') - t('KeyS', 'ArrowDown'); e.lenk = t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft'); const luft = this.daten().art === 'luft';
      e.hoch = luft ? t('Space') - t('KeyC', 'ShiftLeft', 'ShiftRight') : 0; e.bremse = !luft && !!t('Space'); if (this.zielt) { e.blick ||= {}; e.blick.ya = me.yaw; e.blick.ni = me.pitch; } const ya = f.z.ya, h = simuliere(f.a, f.z, e, Math.min(dt, 0.1), { col: this.col, andere: [...this.liste.values()] }); this.hart = Math.max(this.hart, h); Object.assign(f.ziel, f.z);
      if (h > 4 && zeit - (f.schepper || 0) > 0.3) { f.schepper = zeit; this.klang.scheppern(f.z, h); this.beben(Math.min(0.5, h * 0.025)); }
      if (!this.zielt) me.yaw += winkel(f.z.ya - ya); this.sendT += dt; if (this.sendT >= SENDEN) { this.sendT = 0; const m = { t: 'fahrt', f: f.id, z: packen(f.z) }; if (this.hart > 4) m.h = +this.hart.toFixed(1); this.hart = 0; this.net.send(m); }
    }
    for (const f of this.liste.values()) {
      if (f === this.ich && this.faehrt) continue; const z = f.z, q = f.ziel, alt = zeit - f.ruf; if (zeit - f.wach > 2.5 && Math.abs(z.x - q.x) + Math.abs(z.y - q.y) < 0.02) { if (z.n || z.vx || z.vz) { z.n = q.n; z.vx = q.vx; z.vz = q.vz; } continue; }
      if (alt < 0.45) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.ya = winkel(q.ya + f.om * dt); } const ya = z.ya, g = Math.hypot(q.x - z.x, q.y - z.y, q.z - z.z) > 12 ? 1 : 1 - Math.exp(-11 * dt);
      z.x += q.vx * dt * (alt < 0.45 ? 1 : 0); z.y += q.vy * dt * (alt < 0.45 ? 1 : 0); z.z += q.vz * dt * (alt < 0.45 ? 1 : 0); for (const n of ['x', 'y', 'z', 'ni', 'ro', 'st', 'n']) z[n] += (q[n] - z[n]) * g; z.ya = winkel(z.ya + winkel(q.ya - z.ya) * g); if (q.tu != null) { z.tu = winkel((z.tu || 0) + winkel(q.tu - (z.tu || 0)) * g); z.hr = (z.hr || 0) + (q.hr - (z.hr || 0)) * g; } z.vx = q.vx; z.vy = q.vy; z.vz = q.vz; z.b = q.b; z.nass = q.nass;
      if (f === this.ich) me.yaw += winkel(z.ya - ya);
    }
    if (this.ich) {
      const f = this.ich, s = this.daten().sitze[this.sitz]; zurWelt(f.z, sitzPunkt(this.daten(), f.z, this.sitz), me.pos); me.eye = AUGE; const grenze = this.daten().turm && this.sitz < 2 ? 4 : this.sitz === 0 ? this.daten().jet ? 1.9 : 2.2 : 2.5; me.yaw = f.z.ya + s.ya + klemme(winkel(me.yaw - f.z.ya - s.ya), -grenze, grenze); me.pitch = klemme(me.pitch, -1.2, 1.2);
      me.vel.set(0, 0, 0); me.grounded = true; me.moving = Math.hypot(f.z.vx, f.z.vz) > 6; me.sprint = false; me.swimming = false; me.sliding = false; me.air = null; me.jumpBuf = -1; me.surface = { name: this.daten().kurz };
    }
    this.bord.schritt(dt);
  }
  /** Kamera im Sitz: kippt mit dem Fahrzeug. */
  kamera(camera) {
    const zoom = this.bord.zoom > 0.01 && this.bord.waffe?.w.zoom; if (zoom) { camera.fov /= 1 + (zoom - 1) * this.bord.zoom; camera.updateProjectionMatrix(); }
    if (this.zielt || this.daten().sitze[this.sitz].turm) { this.zielKamera(camera, this.ich, this.sitz, this.me.yaw, this.me.pitch); return; }
    const f = this.ich, s = this.daten().sitze[this.sitz], z = f.z, rel = winkel(this.me.yaw - z.ya), c = Math.cos(s.ya), sn = Math.sin(s.ya); zurWelt(z, [s.p[0] - sn * 0.06, s.p[1] + AUGE, s.p[2] - c * 0.06], camera.position);
    const v = Math.hypot(z.vx, z.vz), rau = z.b && this.daten().art === 'land' ? Math.min(1, v / 22) * (roadDist(z.x, z.z) < 3 ? 0.3 : 1) : z.n > 0.5 ? 0.35 : 0, t = this.zeit; camera.position.y += (Math.sin(t * 37) + Math.sin(t * 23.7)) * 0.0022 * rau;
    this.q.setFromEuler(this.e.set(z.ni, z.ya, z.ro * (f.a === 'motorrad' ? 0.45 : 1))); /* Kopf bleibt in der Kurve aufrechter als das Motorrad */ camera.quaternion.copy(this.q).multiply(this.q2.setFromEuler(this.e.set(this.me.pitch + Math.sin(t * 41) * 0.0012 * rau, rel, 0)));
  }
  /** Panzer und Jagdflugzeug: Der Blick steht ruhig in der Welt, Turm oder Nase folgen ihm. Der Panzerfahrer sieht durch das Zielgerät auf dem Turm. */
  zielKamera(camera, f, i, yaw, pitch) {
    const d = this.daten(f), z = f.z, s = d.sitze[i], t = this.zeit, v = Math.hypot(z.vx, z.vz), p = sitzPunkt(d, z, i), rau = d.jet ? (z.n > 0.5 ? 0.3 : 0) + klemme((v - 60) / 60, 0, 0.4) : z.b ? Math.min(1, v / 9) : 0;
    zurWelt(z, s.optik ? vomTurm(d, z, d.optik) : [p[0], p[1] + AUGE, p[2] - (d.jet ? 0.06 : 0)], camera.position); if (s.turm) { camera.position.x -= Math.sin(yaw) * 0.05; camera.position.z -= Math.cos(yaw) * 0.05; } camera.position.y += (Math.sin(t * 31) + Math.sin(t * 19.3)) * 0.0025 * rau;
    camera.quaternion.setFromEuler(this.e.set(pitch + Math.sin(t * 37) * 0.0008 * rau, yaw, d.jet ? z.ro * 0.6 : z.ro * 0.25 * Math.cos(winkel(yaw - z.ya))));
  }
  /** Beim Zuschauen: Auge des Fahrers von Panzer oder Jagdflugzeug. */
  zuschauen(r, camera) { const s = this.sitzVon.get(r.id); if (!s) return; const d = this.daten(s.f); if ((d.turm && s.i < 2) || d.jet) this.zielKamera(camera, s.f, s.i, r.blick.yaw, r.blick.pitch); }
  /** Tasten im Fahrzeug. true = verbraucht. */
  taste(code) {
    if (!this.ich) return false;
    if (code === 'KeyE') { this.net.send({ t: 'aussteigen' }); return true; } if (code === 'KeyV') { this.net.send({ t: 'sitzwechsel' }); return true; }
    if (code === 'KeyG') { if (this.sitz === 0) { this.net.send({ t: 'hupe' }); this.klang.hupe(this.ich.z); } return true; }
    if (this.belegt && ['KeyR', 'KeyI', 'Digit1', 'Digit2'].includes(code)) return true; return ['Space', 'KeyC', 'KeyZ', 'KeyY', 'KeyF', 'KeyX', 'KeyN'].includes(code);
  }
  einsteigen() { if (!this.nahe) return false; this.melden?.(); /* der Server prüft den Abstand: erst die aktuelle Position */ this.net.send({ t: 'einsteigen', f: this.nahe.id }); return true; }
  /** Nächstes Fahrzeug zum Einsteigen und Text der Anzeige. */
  suchen() {
    this.nahe = null; const me = this.me; if (this.ich || !me.alive || me.down || me.air || me.fly) return null; let best = 1e9;
    for (const f of this.liste.values()) { if (f.wrack) continue; const d = this.daten(f), dx = me.pos.x - f.z.x, dz = me.pos.z - f.z.z; if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || Math.abs(me.pos.y - f.z.y) > 3.2) continue; const q = insFahrzeug(f.z, dx, 0, dz, this.p), a = Math.hypot(Math.max(0, Math.abs(q.x) - d.breite / 2), Math.max(0, Math.abs(q.z) - Math.min(d.laenge, 5) / 2)); if (a < (f.a === 'boot' ? 3 : 2.1) && a < best && !f.s.some(id => id && this.gegner(id))) { best = a; this.nahe = f; } }
    if (!this.nahe) return null; const f = this.nahe, d = this.daten(f), frei = f.s.filter(x => !x).length; return frei ? `${kbd('KeyE')} <b>${this.esc(d.name)}</b> ${f.s[0] ? 'mitfahren' : { land: 'fahren', wasser: 'steuern', luft: 'fliegen' }[d.art]} <small>${frei} von ${f.s.length} Plätzen frei</small>` : `<b>${this.esc(d.name)}</b> <small>voll besetzt</small>`;
  }
  gegner(id) { const r = this.remotes.get(id); return !!r && this.phase() !== 'lobby' && !this.isMate(r); }

  // ---------- Stöße und Treffer ----------
  /** Fußgänger aus Karosserien schieben. true = steht auf einem Fahrzeug. */
  schieben(pos, h, vel) {
    let auf = false; for (const f of this.liste.values()) { if (Math.abs(f.z.x - pos.x) > 9 || Math.abs(f.z.z - pos.z) > 9 || Math.abs(f.z.y - pos.y) > 4) continue; const r = fussgaenger(f.a, f.z, pos, 0.33, h); if (!r) continue;
      if (r.dx || r.dz) { pos.x += r.dx; pos.z += r.dz; const l = Math.hypot(r.dx, r.dz), n = (vel.x * r.dx + vel.z * r.dz) / l; if (n < 0) { vel.x -= n * r.dx / l; vel.z -= n * r.dz / l; } } else if (r.auf != null && vel.y <= 0.5) { pos.y = Math.max(pos.y, r.auf); auf = true; } }
    return auf;
  }
  strahl(o, r, weit) { let best = null; for (const f of this.liste.values()) { if (f === this.ich || f.wrack) continue; const t = strahlTreffer(f.a, f.z, o, r, best ? best.t : weit); if (t != null) best = { t, f }; } return best; }
  treffer(f, dmg, w) { this.net.send({ t: 'fztreffer', f: f.id, dmg, w }); }

  // ---------- Figuren ----------
  setzeFigur(root, parts, f, i, yaw, pitch, waffe, zielt) {
    const d = this.daten(f), s = d.sitze[i], z = f.z; let rel = winkel(yaw - z.ya - s.ya); const dreh = i && waffe ? klemme(rel, -2.6, 2.6) : 0, rest = i ? klemme(rel - dreh, -1.2, 1.2) : klemme(rel, -1.2, 1.2), platz = sitzPunkt(d, z, i);
    if (s.turm) { // an der Waffe in der Luke: der ganze Schütze dreht mit seinem Ziel
      zurWelt(z, platz, root.position); root.quaternion.setFromEuler(this.e.set(0, yaw, 0)); sitzPose(parts, this.zeit + f.id, { sitz: { p: [0, 0, 0], art: s.art }, griffe: s.griffe, rad: null, fuss: null, lenk: 0, nick: 0, pitch, kopf: 0, gier: 0, waffe: false, zielt: false }); return;
    }
    zurWelt(z, platz, root.position); root.quaternion.setFromEuler(this.e.set(z.ni, z.ya, z.ro)).multiply(this.q2.setFromEuler(this.e.set(0, s.ya + dreh, 0)));
    sitzPose(parts, this.zeit + i * 1.7 + f.id, { sitz: s, griffe: i === 0 ? d.griffe : null, rad: d.lenkrad, fuss: i === 0 ? d.fuss : s.art === 'sozius' ? d.fussSozius : null, lenk: f.lenk, nick: i === 0 ? f.nick || 0 : 0, pitch, kopf: rest, gier: klemme(-dreh, -1.5, 1.5), waffe, zielt });
  }
  /** Fernspieler in seinen Sitz setzen; true, wenn er sitzt. */
  figur(r) {
    const s = r.alive && this.sitzVon.get(r.id); if (!s) return false; const dt0 = this.daten(s.f), eigen = s.i > 0 && !dt0.sitze[s.i].waffe; zurWelt(s.f.z, sitzPunkt(dt0, s.f.z, s.i), r.cur); r.tgt.copy(r.cur);
    if (r.root.visible) this.setzeFigur(r.root, r.parts, s.f, s.i, r.yaw, r.pitch, eigen && !!r.weapon, true); if (r.weapon) r.weapon.visible = eigen; return true;
  }
  meineFigur(root, parts, waffe) { this.setzeFigur(root, parts, this.ich, this.sitz, this.me.yaw, this.sitz ? this.me.pitch : 0, !this.belegt && waffe, this.me.ads); }

  // ---------- Bild ----------
  update(dt, zoom = 1) {
    const cam = this.camera.position;
    for (const f of this.liste.values()) {
      const z = f.z, d = this.daten(f), weit = Math.hypot(z.x - cam.x, z.y - cam.y, z.z - cam.z) * zoom, v = Math.hypot(z.vx, z.vz), nah = weit < NAH || f === this.ich; f.laeuft = !f.wrack && (!!f.s[0] || z.n > 0.02); f.gas = f === this.ich && this.faehrt ? this.eingabe.gas !== 0 : v > (f.v0 ?? 0) + 0.01 || v > d.vmax * 0.5; f.v0 = v;
      if (nah && !f.g) this.modell(f); if (!nah && weit < FERN && !f.fern) this.fernbild(f); if (f.g) f.g.visible = nah; if (f.fern) f.fern.visible = !nah && weit < FERN;
      const m = nah ? f.g : f.fern; if (!m || weit > FERN) continue; m.position.set(z.x, z.y, z.z); m.rotation.set(z.ni, z.ya, z.ro); if (!nah) { this.spuren(f, d, v, dt, weit); continue; }
      const T = f.teile, vf = -z.vx * Math.sin(z.ya) - z.vz * Math.cos(z.ya); f.lenk += (z.st - f.lenk) * (1 - Math.exp(-12 * dt)); f.nick = (f.nick || 0) + (klemme(vf / d.vmax, -1, 1) - (f.nick || 0)) * (1 - Math.exp(-4 * dt)); if (d.rad) f.roll = (f.roll - vf / d.rad * dt) % (Math.PI * 2);
      if ((weit < SCHATTEN) !== f.schatten) { f.schatten = weit < SCHATTEN; f.g.traverse(o => { if (o.isMesh && !['glas', 'licht', 'rotorscheibe'].includes(o.name)) o.castShadow = f.schatten; }); }
      for (const r of T.roll) r.rotation.x = f.roll; if (d.art === 'land' && !d.zwei && !d.kette) { T.raeder[0].rotation.y = T.raeder[1].rotation.y = -f.lenk * d.lenkung; } if (T.lenk) T.lenk.rotation.z = -f.lenk * 1.1 * (f.a === 'boot' ? 1.3 : 1); if (T.gabel) T.gabel.rotation.y = -f.lenk * 0.5;
      if (T.motor) { T.motor.rotation.y = f.lenk * 0.45; T.schraube.rotation.z += (f.laeuft ? 6 + v * 2 : 0) * dt; }
      if (T.rotor) { f.dreh = (f.dreh + z.n * 34 * dt) % (Math.PI * 2); T.rotor.rotation.y = -f.dreh; T.heckblaetter.rotation.x = f.dreh * 5; const w = klemme((z.n - 0.45) / 0.4, 0, 1); T.blaetter.visible = w < 0.95; T.heckblaetter.visible = w < 0.95; T.scheibe.visible = T.heckscheibe.visible = w > 0.02 && !f.wrack; T.scheibe.material.opacity = w * 0.55; T.heckscheibe.material.opacity = w * 0.6; T.knueppel.rotation.set(-f.nick * 0.16, 0, -f.lenk * 0.14); }
      if (T.turm) { // Turm, Rohr mit Rücklauf, Maschinengewehr, Ketten
        T.turm.rotation.y = z.tu || 0; T.rohr.rotation.x = z.hr || 0; const k = this.bord.rueck.get(f.id) || 0; T.rohr.position.z = d.rohr.p[2] + (k > 0.85 ? (1 - k) / 0.15 : k / 0.85) * 0.34 * (k > 0 ? 1 : 0);
        const id = f.s[1], wer = id && (id === this.me.id ? this.me : this.remotes.get(id)); T.mg.rotation.order = 'YXZ'; T.mg.rotation.y = wer ? winkel(wer.yaw - z.ya - (z.tu || 0)) : 0; { const p = d.sitze[1].p, t = d.turm.p, a = T.mg.rotation.y; T.mg.position.set(p[0] - t[0] + Math.sin(a) * d.mg[2], p[1] - t[1] + d.mg[1], p[2] - t[2] + Math.cos(a) * d.mg[2]); } T.mg.rotation.x = wer ? klemme(wer.pitch, -0.5, 0.9) : -0.08;
        const om = klemme(winkel(z.ya - (f.ya0 ?? z.ya)) / Math.max(dt, 1e-3), -2, 2); f.ya0 = z.ya; f.kette ||= [0, 0]; f.roll2 ||= [0, 0]; for (const i of [0, 1]) { const w = (vf + (i ? 1 : -1) * om * 1.32) * dt; f.kette[i] += w; f.roll2[i] = (f.roll2[i] - w / d.rad) % (Math.PI * 2); if (weit < 70 && Math.abs(w) > 1e-4) laufeKette(T.ketten[i], f.kette[i]); } T.roll.forEach((r, i) => { r.rotation.x = f.roll2[i < T.roll.length / 2 ? 0 : 1]; });
      }
      if (T.fahrwerk) { const v3 = Math.hypot(v, z.vy), schwebt = v3 < 30; T.fahrwerk.visible = schwebt || z.b; T.klappen.visible = schwebt && z.n > 0.3; T.klappenZu.visible = !T.klappen.visible; T.glut.visible = z.n > 0.05 && !f.wrack; const s = 0.35 + 0.65 * klemme(v3 / d.vmax, 0, 1); T.glut.scale.set(1, 1, 1); T.glut.material.opacity = z.n * (0.1 + 0.5 * s) * (0.85 + Math.random() * 0.15); T.knueppel.rotation.set(-klemme(this.ich === f ? winkel(this.me.pitch - z.ni) : 0, -1, 1) * 0.25, 0, klemme(z.ro, -1, 1) * 0.25); }
      const an = f.laeuft; if (an !== f.licht) { f.licht = an; for (const l of T.licht) { l.userData.aus ||= l.material; l.material = an ? LICHT_AN : l.userData.aus; } }
      this.spuren(f, d, v, dt, weit);
    }
    this.klang.update(dt, this.liste.values(), this.ich); this.bord.anzeige(); this.hud(dt);
  }
  /** Staub, Gischt, Rotorwind, Rauch und Feuer. */
  spuren(f, d, v, dt, weit) {
    if (weit > 320) return; const z = f.z, s = Math.sin(z.ya), c = Math.cos(z.ya), ort = (x, y, w) => zurWelt(z, [x, y, w], this.p); f.staub += dt * (weit < 120 ? 1 : 0.4);
    if (d.art === 'land' && z.b && v > (d.kette ? 2 : 5) && f.staub > 0.05) { f.staub = 0; const strasse = roadDist(z.x, z.z) < 3, nass = z.y < WATER_LEVEL + 0.15, sand = z.y < 2.4, t = nass ? [0.6, 0.65, 0.67] : z.y > 118 ? [0.8, 0.83, 0.86] : sand ? [0.55, 0.47, 0.34] : strasse ? [0.34, 0.29, 0.22] : [0.25, 0.22, 0.15], quer = Math.abs(z.vx * c - z.vz * s);
      for (const x of d.zwei ? [0] : [-d.spur / 2, d.spur / 2]) { const p = ort(x, 0.1, d.achsen[1] + 0.2); this.fx(p.x, p.y, p.z, -z.vx * 0.06 + zufall(-0.7, 0.7), zufall(0.4, 1.4) + quer * 0.12, -z.vz * 0.06 + zufall(-0.7, 0.7), zufall(0.8, 1.9), 0.25, zufall(1.1, 2) * (0.7 + v / 34), 1.6, -0.15, ...t, klemme((v - 4) / 26 + quer * 0.05, 0.05, nass ? 0.5 : 0.34), ART.RAUCH, 0, zufall(-0.6, 0.6)); } }
    if (d.art === 'wasser' && v > 2.5 && f.staub > 0.04) { f.staub = 0; for (const x of [-1, 1]) { const p = ort(x * 0.95, 0, zufall(-1.6, 0.4)), q = zufall(0.5, 1.6) * Math.min(1.6, v / 9); this.fx(p.x, WATER_LEVEL + 0.05, p.z, z.vx * 0.35 + c * x * q * 1.4, q * 1.3, z.vz * 0.35 - s * x * q * 1.4, zufall(0.4, 0.8), 0.12, 0.5 * Math.min(1.6, v / 10), 1, 7, 0.68, 0.73, 0.75, 0.42, ART.RAUCH, 0, 1); } const h = ort(zufall(-0.4, 0.4), 0, 3.2); this.fx(h.x, WATER_LEVEL + 0.04, h.z, zufall(-0.4, 0.4), zufall(0.2, 0.8), zufall(-0.4, 0.4), zufall(1.2, 2.2), 0.4, 1.7, 1, 0.6, 0.66, 0.71, 0.73, 0.3, ART.RAUCH, 0, 0.6); }
    if (d.art === 'luft' && z.n > 0.6 && f.staub > 0.05) { const g = Math.max(heightAt(z.x, z.z), WATER_LEVEL), h = z.y - g; if (h < 11) { f.staub = 0; const w = Math.random() * 6.28, r = zufall(2, 4.5), nass = g <= WATER_LEVEL + 0.05, t = nass ? [0.6, 0.65, 0.67] : g < 2.4 ? [0.55, 0.47, 0.34] : [0.3, 0.27, 0.19]; for (const e of [0, 2.1, 4.2]) this.fx(z.x + Math.sin(w + e) * r, g + 0.15, z.z + Math.cos(w + e) * r, Math.sin(w + e) * 7, zufall(0.2, 0.9), Math.cos(w + e) * 7, zufall(0.7, 1.5), 0.4, 2, 1.8, 0, ...t, 0.26 * (1 - h / 11) * z.n, ART.RAUCH, 0, zufall(-0.8, 0.8)); } }
    const wund = f.wrack ? 1 : f.hp / d.hp; f.qualm = (f.qualm || 0) + dt; const alt = f.wrack ? this.zeit - f.wrack : 0;
    if ((f.wrack ? alt < 45 : wund < 0.45) && !z.nass && f.qualm > (f.wrack ? 0.09 : 0.06 + wund * 0.2)) { f.qualm = 0; const p = ort(zufall(-0.3, 0.3), (f.wrack ? 0.8 : 1) + (d.kette || d.jet ? 0.7 : 0), d.kette ? 2.4 : d.art === 'luft' ? 0.8 : d.art === 'wasser' ? 2.9 : -d.laenge * 0.3), schwarz = f.wrack || wund < 0.2; this.fx(p.x, p.y, p.z, zufall(-0.4, 0.4), zufall(1.2, 2.4), zufall(-0.4, 0.4), zufall(1.6, 3.4), 0.3, zufall(1.4, 2.6), 0.7, -0.8, ...(schwarz ? [0.045, 0.042, 0.04] : [0.3, 0.3, 0.3]), schwarz ? 0.6 : 0.35, ART.RAUCH, 0, zufall(-0.5, 0.5));
      if (f.wrack ? alt < 25 : wund < 0.18) this.fx(p.x + zufall(-0.4, 0.4), p.y - 0.1, p.z + zufall(-0.4, 0.4), 0, zufall(0.8, 1.8), 0, zufall(0.3, 0.6), 0.35, 0.75, 0.6, -1, 7, 3.2, 0.9, 0.9, ART.FEUERBALL, 0, zufall(-1, 1)); }
  }

  // ---------- Anzeige ----------
  hud(dt) {
    const el = this.el; if (!el) return; if (!this.ich) { if (this.hudKey !== '') { this.hudKey = ''; el.classList.remove('an'); } return; }
    const f = this.ich, d = this.daten(), kmh = Math.round(Math.hypot(f.z.vx, f.z.vz, d.art === 'luft' ? f.z.vy : 0) * 3.6), hoehe = d.art === 'luft' ? Math.max(0, Math.round(f.z.y - Math.max(heightAt(f.z.x, f.z.z), WATER_LEVEL))) : null, warm = d.art === 'luft' && f.z.n < 0.88 ? Math.round(f.z.n / 0.88 * 100) : null; this.tipT += dt;
    const key = f.id + '|' + this.sitz + '|' + f.s.join(); if (key !== this.hudKey) {
      this.hudKey = key; const wer = (id) => id === this.me.id ? 'Du' : this.remotes.get(id)?.name || '?'; el.classList.add('an');
      const tasten = this.sitz === 0 && d.jet ? `${kbd('KeyW')} ${kbd('KeyS')} Schub und Bremse · Maus lenkt · ${kbd('Space')} ${kbd('KeyC', 'fahrzeug')} schweben auf und ab · ${kbd('Mouse0')} feuern · ${kbd('Mouse2')} Zoom` : this.sitz === 0 && d.turm ? `${kbdLaufen()} fahren · Maus dreht den Turm · ${kbd('Mouse0')} Kanone · ${kbd('Mouse2')} Zoom` : this.sitz === 0 ? (d.art === 'luft' ? `${kbd('Space')} steigen · ${kbd('KeyC', 'fahrzeug')} sinken · ${kbdLaufen()} fliegen` : `${kbdLaufen()} fahren${d.art === 'land' ? ` · ${kbd('Space')} Handbremse` : ''} · ${kbd('KeyG', 'fahrzeug')} Hupe`) : `${kbd('Mouse0')} schießen · ${kbd('Mouse2')} zielen`;
      el.innerHTML = `<div class="name">${this.esc(d.name)}</div><div class="kopf"><span class="wert"><b data-v></b><small>km/h</small></span>${hoehe != null ? '<span class="wert"><b data-h></b><small data-e></small></span>' : ''}</div><div class="huelle"><i></i></div>${d.sitze[this.sitz].waffe ? `<div class="waffe"><span>${BORDWAFFEN[d.sitze[this.sitz].waffe].name}</span><i><b></b></i><span data-m></span></div>` : ''}<div class="sitze">${f.s.map((id, i) => `<span class="${i === this.sitz ? 'ich' : id ? 'da' : ''}">${this.esc(d.sitze[i].name)}${id ? ' · ' + this.esc(wer(id)) : ''}</span>`).join('')}</div><div class="tasten">${`${tasten}${f.s.length > 1 ? ` · ${kbd('KeyV', 'fahrzeug')} Platz wechseln` : ''} · ${kbd('KeyE')} aussteigen`.split(' · ').map((t, i, l) => `<span>${t}${i < l.length - 1 ? ' ·' : ''}</span>`).join(' ')}</div>`;
      this.teileHud = { v: el.querySelector('[data-v]'), h: el.querySelector('[data-h]'), e: el.querySelector('[data-e]'), b: el.querySelector('.huelle i'), w: el.querySelector('.waffe b'), m: el.querySelector('[data-m]'), t: el.querySelector('.tasten') };
    }
    const T = this.teileHud, setz = (e, s) => { if (e && e.textContent !== s) e.textContent = s; }; setz(T.v, String(kmh)); const dreht = warm != null && f.z.b; setz(T.h, String(dreht ? warm : hoehe)); setz(T.e, dreht ? (d.jet ? '% Triebwerk' : '% Rotor') : 'm Höhe'); const bw = T.w && this.bord.stand(); if (bw) { setz(T.m, bw[0]); T.w.style.width = Math.round(bw[1] * 100) + '%'; T.w.style.background = bw[2] ? '#e8483b' : '#f3c064'; } const a = f.hp / d.hp; T.b.style.width = a * 100 + '%'; T.b.style.background = a > 0.5 ? '#e9f1e4' : a > 0.25 ? '#f2c14e' : '#e8483b'; T.t.classList.toggle('weg', this.tipT > 12);
  }
  /** Fahrzeuge auf der Minikarte: freie hell, belegte in Bernstein (nur eigene Mitfahrer), Wracks gar nicht. */
  drawMini(ctx, toM) {
    const me = this.me; ctx.save(); for (const f of this.liste.values()) { if (f.wrack || f === this.ich || Math.hypot(f.z.x - me.pos.x, f.z.z - me.pos.z) > 260 || f.s.some(id => id && this.gegner(id))) continue; const x = toM(f.z.x), y = toM(f.z.z), r = 3; ctx.fillStyle = f.s.some(Boolean) ? '#f3c064' : '#dfe6e8'; ctx.strokeStyle = '#0009'; ctx.lineWidth = 1; ctx.beginPath();
      if (f.a === 'jet') { ctx.save(); ctx.translate(x, y); ctx.rotate(-f.z.ya); ctx.moveTo(0, -5); ctx.lineTo(4.5, 3.5); ctx.lineTo(0, 1.8); ctx.lineTo(-4.5, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } else if (f.a === 'panzer') { ctx.save(); ctx.translate(x, y); ctx.rotate(-f.z.ya); ctx.rect(-2.8, -3.8, 5.6, 7.6); ctx.rect(-0.7, -7, 1.4, 4); ctx.fill(); ctx.stroke(); ctx.restore(); } else if (f.a === 'heli') { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.8; ctx.stroke(); } else if (f.a === 'boot') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.7); ctx.lineTo(x - r, y + r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); } else { const b = f.a === 'motorrad' ? 1.6 : 2.6; ctx.rect(x - b, y - b, b * 2, b * 2); ctx.fill(); ctx.stroke(); } }
    ctx.restore();
  }
}
