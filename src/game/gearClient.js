// Client-Seite für Ausrüstung und Spezialitems: Inventar, Effekte (Doppelsprung, Tempo, Heilzeit, Kapazität),
// Pulsorter-Radar, Späherdrohnen-Markierungen und Glutregen-Luftschlag (Anzeige und Klang).
// main.js ruft nur die Methoden dieser Klasse auf, damit dort wenig geändert werden muss.
import * as THREE from 'three';
import { GEAR, GEAR_FX, SLOT_NAMES, gearTier, gearRarity, gearModel } from './gear.js';
import { RARITIES } from './weapons.js';

const CSS = `
#gearlist{position:fixed;left:16px;bottom:150px;display:flex;flex-direction:column;gap:3px;font-size:12px}
#gearlist span{background:#0005;padding:2px 8px;border-radius:6px;border-left:3px solid var(--rc,#888)}#gearlist span.none{opacity:.4;border-left-color:#666}
#gearlist small{opacity:.75;margin-left:4px}
#pulsar{display:none;position:fixed;right:24px;top:200px;width:150px;height:150px;border-radius:50%;background:#062018d8;border:2px solid #6fe3b0;box-shadow:0 0 12px #6fe3b088}
#gearbanner{display:none;position:fixed;left:50%;top:96px;transform:translateX(-50%);background:#0008;padding:4px 12px;border-radius:8px;font-size:13px;font-weight:700}`;

const _v = new THREE.Vector3();

export class GearClient {
  /** ctx: { scene, camera, me, net, remotes, isMate, toast, sound, col, heightAt, esc, $, damageDummy } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); // Getter (z. B. net) erhalten
    this.slots = { feet: null, back: null, special: null }; // special = { g, n }
    this.pulseOn = false; this.airJumps = 0; this.uav = null; this.strikes = []; this.fx = [];
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const hud = this.$('hud');
    this.list = document.createElement('div'); this.list.id = 'gearlist'; hud.appendChild(this.list);
    this.radar = document.createElement('canvas'); this.radar.id = 'pulsar'; this.radar.width = this.radar.height = 150; hud.appendChild(this.radar);
    this.banner = document.createElement('div'); this.banner.id = 'gearbanner'; hud.appendChild(this.banner);
    this.markGeo = new THREE.OctahedronGeometry(0.35, 0);
    this.markMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, depthTest: false, transparent: true, opacity: 0.85, fog: false });
    this.marks = new Map();
    this.smokes = []; this.pads = new Map(); this.totems = []; this.cloaks = new Map(); this.ropes = []; this.padCd = 0;
    this.hud();
  }
  has(id) { return Object.values(this.slots).some(s => s && s.g === id); }
  tier(id) { const s = Object.values(this.slots).find(s => s && s.g === id); return s ? gearTier(s) : null; }
  // --- Werte für main.js ---
  speedMult() { const t = this.tier('windsohlen'); return t ? t.speed : 1; }
  capMult() { const t = this.tier('lastenkraxe'); return t ? t.cap : 1; }
  healMult() { const t = this.tier('sanitasche'); return t ? t.heal : 1; }
  stateList() { return Object.values(this.slots).filter(Boolean).map(s => ({ g: s.g, r: s.r, n: Math.ceil(s.n) })); }

  /** Aufgehobenen Gegenstand anlegen; alter Gegenstand im selben Platz fällt zu Boden. */
  give(item) {
    const def = GEAR[item.g]; if (!def) return;
    const old = this.slots[def.slot];
    if (old) this.dropSlot(def.slot);
    const r = gearRarity(item), tier = gearTier({ g: item.g, r });
    this.slots[def.slot] = { g: item.g, r, n: item.n != null ? item.n : (tier.n || 1) };
    if (def.slot === 'feet') this.landed();
    this.toast(`${def.name} (${RARITIES[r].name}): ${def.desc(tier)}`, RARITIES[r].css); this.sound.pickup(); this.hud();
  }
  dropSlot(slot) {
    const s = this.slots[slot]; if (!s) return;
    if (slot === 'special') this.pulseOn = false;
    this.slots[slot] = null; const me = this.me;
    const a = Math.random() * Math.PI * 2;
    this.net.send({ t: 'drop', k: 'g', g: s.g, r: s.r, n: Math.ceil(s.n), x: me.pos.x + Math.cos(a) * 1.1, z: me.pos.z + Math.sin(a) * 1.1, y: me.pos.y });
    this.hud();
  }
  reset() { this.slots = { feet: null, back: null, special: null }; this.pulseOn = false; this.airJumps = 0; this.hud(); }

  /** Federstiefel: zweiter Sprung in der Luft. Gibt true zurück, wenn gesprungen wurde. */
  tryAirJump() {
    const me = this.me;
    const t = this.tier('federstiefel');
    if (!t || me.down || me.grounded || me.swimming || me.air || this.airJumps < 1) return false;
    this.airJumps--; me.vel.y = t.v; me.jumped = true;
    // Schub nach vorn (in Blick- bzw. Laufrichtung)
    me.vel.x += -Math.sin(me.yaw) * t.push; me.vel.z += -Math.cos(me.yaw) * t.push;
    this.sound.beep(420, 0.12, 'triangle', 0.15, 1.8);
    for (let i = 0; i < 6; i++) this.puff(me.pos.clone().add(_v.set((Math.random() - 0.5) * 0.6, 0.05, (Math.random() - 0.5) * 0.6)), 0xe8f2ff, 0.35, 0.6);
    return true;
  }
  landed() { const t = this.tier('federstiefel'); this.airJumps = t ? t.jumps : 0; }

  /** Taste X: Spezialitem einsetzen. */
  useSpecial() {
    const s = this.slots.special, me = this.me;
    if (!s) { this.toast('Kein Spezialitem dabei'); return; }
    if (!me.alive || me.down || me.air === 'bus') return;
    if (s.g === 'pulsorter') {
      if (s.n <= 0) { this.toast('Pulsorter-Akku leer', '#e8a03b'); return; }
      this.pulseOn = !this.pulseOn; this.sound.beep(this.pulseOn ? 880 : 440, 0.1, 'sine', 0.12); this.hud(); return;
    }
    if (s.g === 'spaeher') {
      const t = gearTier(s);
      this.net.send({ t: 'special', s: 'spaeher', x: +me.pos.x.toFixed(1), z: +me.pos.z.toFixed(1), range: t.range, time: t.time });
      this.consume(); this.toast('Späherdrohne gestartet', RARITIES.epic.css); this.sound.whoosh(); return;
    }
    if (s.g === 'glutregen') {
      const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
      const hit = this.col.raycast(this.camera.position.clone(), dir, GEAR_FX.strikeRange);
      if (!hit) { this.toast(`Kein Ziel – auf den Boden zielen (max. ${GEAR_FX.strikeRange} m)`, '#e8a03b'); return; }
      const p = hit.point;
      this.net.send({ t: 'special', s: 'glutregen', x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), shells: gearTier(s).shells });
      this.consume(); this.toast('Glutregen angefordert – in Deckung!', RARITIES.legendary.css); this.sound.beep(300, 0.4, 'square', 0.12, 2);
      return;
    }
    const t = gearTier(s), r3 = (v) => +v.toFixed(2);
    if (s.g === 'wurfanker') {
      if (me.air) return;
      const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
      const hit = this.col.raycast(this.camera.position.clone(), dir, t.range + 4);
      if (!hit || hit.point.distanceTo(me.pos) > t.range + 1) { this.toast(`Nichts in Reichweite (${t.range} m)`, '#e8a03b'); return; }
      const p = hit.point, d = new THREE.Vector3().subVectors(p, me.pos), dist = d.length(), sp = 20, tt = dist / sp;
      me.vel.set(d.x / tt, d.y / tt + 0.5 * 20 * tt + 2.5, d.z / tt); // Gravitation ausgleichen, leicht über das Ziel
      me.grounded = false; me.jumped = true; me.sliding = false; this.landed();
      const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([me.pos.clone(), p.clone()]), new THREE.LineBasicMaterial({ color: 0x8a6a3a }));
      this.scene.add(rope); this.ropes.push({ obj: rope, to: p.clone(), t: 0, life: Math.min(1.2, tt + 0.2) });
      this.sound.beep(900, 0.15, 'square', 0.1, 0.4); this.sound.whoosh(); this.consume(); return;
    }
    if (s.g === 'rauchtopf') {
      const p = this.aimPoint(GEAR_FX.throwRange) || this.ahead(12);
      this.net.send({ t: 'special', s: 'rauch', x: r3(p.x), y: r3(p.y), z: r3(p.z), r: t.radius }); this.consume(); this.sound.whoosh(); return;
    }
    if (s.g === 'sprungplatte' || s.g === 'heilquelle') {
      if (me.air || !me.grounded) { this.toast('Nur am Boden aufstellen'); return; }
      const p = this.ahead(1.6);
      if (s.g === 'sprungplatte') this.net.send({ t: 'special', s: 'platte', x: r3(p.x), y: r3(p.y), z: r3(p.z), v: t.v, r: s.r });
      else this.net.send({ t: 'special', s: 'quelle', x: r3(p.x), y: r3(p.y), z: r3(p.z), hps: t.hps, r: s.r });
      this.consume(); this.sound.open(); return;
    }
    if (s.g === 'tarnumhang') {
      this.net.send({ t: 'special', s: 'tarn', time: t.time * 1000 }); this.consume();
      this.toast(`Getarnt für ${t.time} s`, RARITIES[s.r].css); this.sound.beep(300, 0.5, 'sine', 0.12, 2.5);
    }
  }
  /** Punkt, auf den das Fadenkreuz zeigt (oder null). */
  aimPoint(range) { const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir); const h = this.col.raycast(this.camera.position.clone(), dir, range); return h ? h.point.clone() : null; }
  /** Boden vor dem Spieler. */
  ahead(dist) {
    const me = this.me, x = me.pos.x - Math.sin(me.yaw) * dist, z = me.pos.z - Math.cos(me.yaw) * dist;
    const f = this.col.floorBelow(x, me.pos.y + 1.2, z, 3); return new THREE.Vector3(x, f != null ? f : Math.max(this.heightAt(x, z), me.pos.y - 2), z);
  }
  consume() { const s = this.slots.special; if (!s) return; s.n--; if (s.n <= 0) this.slots.special = null; this.hud(); }

  /** Server-Nachrichten 'uav' und 'strike'. Gibt true zurück, wenn behandelt. */
  onNet(m, now) {
    if (m.t === 'uav') {
      if (m.team === this.me.team || m.by === this.me.id) { this.uav = { x: m.x, z: m.z, r: m.r, until: m.until }; if (m.by !== this.me.id) this.toast('Späherdrohne deines Teams ist aktiv', RARITIES.epic.css); }
      return true;
    }
    if (m.t === 'strike') {
      const tgt = new THREE.Vector3(m.x, m.y, m.z);
      // Markierung: rote Rauchsäule und Ring am Boden, für alle sichtbar
      const marker = new THREE.Group(); marker.position.copy(tgt);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.7, 30, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      col.position.y = 15; marker.add(col);
      const ring = new THREE.Mesh(new THREE.RingGeometry(GEAR_FX.strikeSpread - 0.4, GEAR_FX.strikeSpread, 40), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; marker.add(ring);
      marker.userData.mats = [col.material, ring.material]; this.scene.add(marker);
      this.strikes.push({ by: m.by, tgt, marker, shells: m.pts.map(p => ({ x: p[0], y: p[1], z: p[2], at: p[3], done: false, trail: null })), end: Math.max(...m.pts.map(p => p[3])) + 800 });
      const d = tgt.distanceTo(this.me.pos);
      if (m.by !== this.me.id && d < 60) this.toast('⚠ Luftschlag in deiner Nähe!', '#ff6b3b');
      this.sound.beep(700, 0.25, 'sawtooth', 0.1 / (1 + d / 60), 0.6);
      return true;
    }
    if (m.t === 'smoke') {
      const g = new THREE.Group(); g.position.set(m.x, m.y, m.z); const parts = [];
      let seed = Math.abs(Math.floor(m.x * 73 + m.z * 37)) % 233280; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; // gleiches Bild bei allen
      this.smokeGeo = this.smokeGeo || new THREE.IcosahedronGeometry(1, 0);
      for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * m.r * 0.75, shade = 0xb8 + Math.floor(rnd() * 0x30);
        const b = new THREE.Mesh(this.smokeGeo, new THREE.MeshLambertMaterial({ color: (shade << 16) | (shade << 8) | (shade - 6), transparent: true, opacity: 0, depthWrite: false, flatShading: true }));
        b.position.set(Math.cos(a) * rr, 0.6 + rnd() * 3.4, Math.sin(a) * rr); b.rotation.set(rnd() * 6, rnd() * 6, 0);
        b.userData.s = m.r * (0.3 + rnd() * 0.22); g.add(b); parts.push(b);
      }
      this.scene.add(g); this.smokes.push({ g, parts, t0: now, until: m.until, r: m.r });
      this.sound.whoosh(); return true;
    }
    if (m.t === 'pad' || m.t === 'totem') {
      const g = gearModel(m.t === 'pad' ? 'sprungplatte' : 'heilquelle', m.r); g.position.set(m.x, m.y, m.z);
      if (m.t === 'totem') g.scale.setScalar(1.6);
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.scene.add(g);
      if (m.t === 'pad') this.pads.set(m.id, { g, x: m.x, y: m.y, z: m.z, v: m.v, until: m.until });
      else {
        const ring = new THREE.Mesh(new THREE.RingGeometry(GEAR_FX.springRadius - 0.25, GEAR_FX.springRadius, 48), new THREE.MeshBasicMaterial({ color: 0x7af0a0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(m.x, m.y + 0.12, m.z); this.scene.add(ring);
        this.totems.push({ g, ring, until: m.until, team: m.team });
      }
      return true;
    }
    if (m.t === 'cloak') { this.cloaks.set(m.id, m.until); if (m.id === this.me.id) this.cloakedUntil = m.until; return true; }
    return false;
  }

  update(dt, t, now) {
    this.updateDeployables(dt, t, now);
    const me = this.me;
    // Pulsorter-Akku
    const s = this.slots.special;
    if (this.pulseOn && s && s.g === 'pulsorter') {
      s.n -= dt; if (s.n <= 0) { this.slots.special = null; this.pulseOn = false; this.toast('Pulsorter-Akku leer', '#e8a03b'); this.hud(); }
      else if ((this._hudT = (this._hudT || 0) + dt) > 1) { this._hudT = 0; this.hud(); }
    } else if (this.pulseOn) this.pulseOn = false;
    this.drawRadar(t);
    // Späherdrohne: Markierungen über Gegnern (durch Wände sichtbar)
    const uavOn = this.uav && now < this.uav.until && me.alive;
    for (const r of this.remotes.values()) {
      const show = uavOn && r.alive && r.hasPos && !this.isMate(r) && r.root.visible && Math.hypot(r.cur.x - this.uav.x, r.cur.z - this.uav.z) < this.uav.r;
      let mk = this.marks.get(r.id);
      if (show && !mk) { mk = new THREE.Mesh(this.markGeo, this.markMat); mk.renderOrder = 10; this.scene.add(mk); this.marks.set(r.id, mk); }
      if (mk) { mk.visible = !!show; if (show) { mk.position.set(r.cur.x, r.cur.y + 2.9 + Math.sin(t * 3) * 0.1, r.cur.z); mk.rotation.y = t * 2; mk.scale.setScalar(1 + r.cur.distanceTo(me.pos) / 40); } }
    }
    for (const [id, mk] of this.marks) if (!this.remotes.has(id)) { this.scene.remove(mk); this.marks.delete(id); }
    const cloakOn = this.cloakedUntil && now < this.cloakedUntil && me.alive;
    this.banner.style.display = uavOn || cloakOn ? 'block' : 'none';
    this.banner.textContent = [uavOn ? `🛰 Späherdrohne aktiv · ${Math.ceil((this.uav.until - now) / 1000)} s` : '', cloakOn ? `Getarnt · ${Math.ceil((this.cloakedUntil - now) / 1000)} s` : ''].filter(Boolean).join(' · ');
    // Luftschläge
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const st = this.strikes[i];
      st.marker.userData.mats.forEach((m, j) => m.opacity = (j ? 0.5 : 0.25) + 0.2 * Math.sin(t * 10));
      for (const sh of st.shells) {
        const left = sh.at - now;
        if (!sh.done && left < 700 && left > 0) { // fallende Granate als Leuchtstreifen
          if (!sh.trail) { sh.trail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false })); this.scene.add(sh.trail); }
          sh.trail.position.set(sh.x, sh.y + 3 + left / 700 * 140, sh.z);
        }
        if (!sh.done && left <= 0) { sh.done = true; if (sh.trail) { this.scene.remove(sh.trail); sh.trail.geometry.dispose(); } this.explode(new THREE.Vector3(sh.x, sh.y, sh.z), st.by === me.id); }
      }
      if (now > st.end) { this.scene.remove(st.marker); st.marker.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.strikes.splice(i, 1); }
    }
    // Rauch/Feuer-Partikel
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt; const k = f.t / f.life;
      if (f.vel) { f.obj.position.addScaledVector(f.vel, dt); f.vel.multiplyScalar(1 - dt * 1.5); f.vel.y += f.rise * dt; }
      f.obj.scale.setScalar(f.s0 + k * f.grow); f.obj.material.opacity = Math.max(0, f.o0 * (1 - k));
      if (k >= 1) { this.scene.remove(f.obj); f.obj.material.dispose(); this.fx.splice(i, 1); }
    }
  }
  puff(p, color, life, size, vel, rise = 0, grow = 2, o0 = 0.9) {
    const m = new THREE.Mesh(this.puffGeo || (this.puffGeo = new THREE.IcosahedronGeometry(1, 1)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o0, depthWrite: false }));
    m.position.copy(p); m.scale.setScalar(size); this.scene.add(m);
    this.fx.push({ obj: m, t: 0, life, s0: size, grow: size * grow, vel: vel || new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2), rise, o0 });
  }
  explode(p, mine) {
    const R = GEAR_FX.strikeRadius;
    this.puff(p.clone().setY(p.y + 0.8), 0xfff0a0, 0.18, R * 0.2, new THREE.Vector3(), 0, 1.6, 1); // Blitz
    for (let i = 0; i < 6; i++) this.puff(p.clone().add(_v.set((Math.random() - 0.5) * 2, 0.4 + Math.random(), (Math.random() - 0.5) * 2)), i < 3 ? 0xff7a2a : 0xffb347, 0.4 + Math.random() * 0.2, 0.5 + Math.random() * 0.4, new THREE.Vector3((Math.random() - 0.5) * 8, 3 + Math.random() * 5, (Math.random() - 0.5) * 8), -6, 1.2);
    for (let i = 0; i < 4; i++) this.puff(p.clone().add(_v.set((Math.random() - 0.5) * 3, 0.8, (Math.random() - 0.5) * 3)), 0x55504a, 2 + Math.random(), 0.6 + Math.random() * 0.4, new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 3), 0.4, 1.8, 0.55);
    for (let i = 0; i < 8; i++) this.puff(p.clone().setY(p.y + 0.3), 0x6a5a48, 0.9, 0.1, new THREE.Vector3((Math.random() - 0.5) * 16, 6 + Math.random() * 6, (Math.random() - 0.5) * 16), -18, 0.2, 1); // Erdbrocken
    const d = p.distanceTo(this.me.pos);
    this.boomSound(d);
    if (d < 40) this.shake = Math.max(this.shake || 0, (1 - d / 40) * 0.6);
    // Übungspuppen (nur lokal) nehmen Schaden durch eigene Luftschläge
    if (mine && this.damageDummy) for (const r of this.remotes.values()) if (r.dummy && r.alive) {
      const dd = r.cur.distanceTo(p); if (dd < R) this.damageDummy(r, Math.round(GEAR_FX.strikeDmg * (1 - dd / R * 0.7)));
    }
  }
  boomSound(dist) {
    const c = this.sound.ctx; if (!c) return; const t = c.currentTime, vol = 1.2 / (1 + dist / 40); if (vol < 0.02) return;
    const src = c.createBufferSource(); src.buffer = this.sound.noise; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.6);
    const g = c.createGain(); this.sound.env(g, t, 0.005, 0.6, vol); src.connect(f).connect(g).connect(this.sound.master); src.start(t); src.stop(t + 0.6);
    const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    this.sound.env(og, t, 0.005, 0.8, vol); o.connect(og).connect(this.sound.master); o.start(t); o.stop(t + 0.85);
  }
  /** Kamera-Wackeln nach Explosionen (von main.js nach updateCamera aufrufen). */
  applyShake(dt) {
    if (!this.shake) return; const s = this.shake;
    this.camera.rotation.x += (Math.random() - 0.5) * s * 0.05; this.camera.rotation.y += (Math.random() - 0.5) * s * 0.05;
    this.shake = Math.max(0, s - dt * 1.2);
  }
  drawRadar(t) {
    const show = this.pulseOn && this.me.alive;
    this.radar.style.display = show ? 'block' : 'none'; if (!show) return;
    const ps = this.slots.special, c = this.radar.getContext('2d'), W = 150, C = W / 2, R = ps && ps.g === 'pulsorter' ? gearTier(ps).range : 45, me = this.me;
    c.clearRect(0, 0, W, W);
    c.strokeStyle = '#6fe3b055'; c.lineWidth = 1; for (const k of [0.33, 0.66, 1]) { c.beginPath(); c.arc(C, C, (C - 4) * k, 0, 7); c.stroke(); }
    const sweep = (t * 1.2) % 1; c.strokeStyle = `rgba(111,227,176,${1 - sweep})`; c.lineWidth = 2; c.beginPath(); c.arc(C, C, (C - 4) * sweep, 0, 7); c.stroke();
    const cs = Math.cos(me.yaw), sn = Math.sin(me.yaw);
    for (const r of this.remotes.values()) {
      if (!r.alive || !r.hasPos || this.isMate(r) || !r.root.visible) continue;
      const dx = r.cur.x - me.pos.x, dz = r.cur.z - me.pos.z, d = Math.hypot(dx, dz); if (d > R) continue;
      // in Blickrichtung drehen: vorne = oben
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      const x = C + lx / R * (C - 6), y = C + lz / R * (C - 6);
      const pulse = 0.6 + 0.4 * Math.sin(t * 8 + r.id);
      c.fillStyle = `rgba(255,80,60,${pulse})`; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill();
    }
    c.fillStyle = '#6fe3b0'; c.beginPath(); c.moveTo(C, C - 5); c.lineTo(C + 3, C + 3); c.lineTo(C - 3, C + 3); c.fill(); // du
    c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText(`${R} m`, C, W - 8);
  }
  /** Rauch, Sprungplatten, Heilquellen, Tarnung, Seile. */
  updateDeployables(dt, t, now) {
    const me = this.me;
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const sm = this.smokes[i], age = (now - sm.t0) / 1000, left = (sm.until - now) / 1000;
      const k = Math.min(1, age / 1.5) * Math.min(1, left / 3);
      sm.parts.forEach((b, j) => { b.scale.setScalar(b.userData.s * (0.5 + 0.5 * Math.min(1, age / 2)) * (1 + 0.06 * Math.sin(t * 0.7 + j))); b.material.opacity = 0.9 * k; b.rotation.y += dt * 0.08; b.position.y += dt * 0.05; });
      if (left <= 0) { this.scene.remove(sm.g); sm.parts.forEach(b => b.material.dispose()); this.smokes.splice(i, 1); }
    }
    this.padCd -= dt;
    for (const [id, p] of this.pads) {
      if (now > p.until) { this.scene.remove(p.g); this.pads.delete(id); continue; }
      if (me.alive && !me.down && !me.air && this.padCd <= 0 && me.vel.y <= 1 && Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < GEAR_FX.padRadius && Math.abs(me.pos.y - p.y) < 0.8) {
        me.vel.y = p.v; me.grounded = false; me.jumped = true; me.sliding = false; this.padCd = 0.6; this.landed();
        this.sound.beep(220, 0.3, 'triangle', 0.18, 3); this.puff(new THREE.Vector3(p.x, p.y + 0.2, p.z), 0xeaf4ff, 0.4, 0.5);
      }
    }
    for (let i = this.totems.length - 1; i >= 0; i--) {
      const to = this.totems[i]; to.ring.material.opacity = 0.35 + 0.2 * Math.sin(t * 4);
      if (now > to.until) { this.scene.remove(to.g); this.scene.remove(to.ring); to.ring.geometry.dispose(); to.ring.material.dispose(); this.totems.splice(i, 1); }
    }
    for (const r of this.remotes.values()) {
      const until = this.cloaks.get(r.id);
      if (until && now < until && !this.isMate(r) && r.cur.distanceTo(me.pos) > GEAR_FX.cloakSeen) r.root.visible = false;
    }
    for (const [id, until] of this.cloaks) if (now > until) this.cloaks.delete(id);
    for (let i = this.ropes.length - 1; i >= 0; i--) {
      const rp = this.ropes[i]; rp.t += dt; const pos = rp.obj.geometry.attributes.position;
      pos.setXYZ(0, me.pos.x, me.pos.y + 1.2, me.pos.z); pos.needsUpdate = true;
      if (rp.t > rp.life) { this.scene.remove(rp.obj); rp.obj.geometry.dispose(); this.ropes.splice(i, 1); }
    }
  }
  clearDeployables() {
    for (const sm of this.smokes) this.scene.remove(sm.g); for (const p of this.pads.values()) this.scene.remove(p.g);
    for (const to of this.totems) { this.scene.remove(to.g); this.scene.remove(to.ring); }
    this.smokes = []; this.pads.clear(); this.totems = []; this.cloaks.clear(); this.cloakedUntil = 0;
  }
  /** Minikarte: Gegner aus Späherdrohne einzeichnen. */
  drawMini(mctx, toM, now) {
    if (!this.uav || now > this.uav.until) return;
    mctx.strokeStyle = '#ff6b5b88'; mctx.lineWidth = 1; mctx.beginPath(); mctx.arc(toM(this.uav.x), toM(this.uav.z), this.uav.r * (toM(1) - toM(0)), 0, 7); mctx.stroke();
    mctx.fillStyle = '#ff4a3a';
    for (const r of this.remotes.values()) {
      if (!r.alive || !r.hasPos || this.isMate(r) || !r.root.visible) continue;
      if (Math.hypot(r.cur.x - this.uav.x, r.cur.z - this.uav.z) > this.uav.r) continue;
      mctx.beginPath(); mctx.arc(toM(r.cur.x), toM(r.cur.z), 3, 0, 7); mctx.fill();
    }
  }
  /** Text für die Aufheben-Anzeige. */
  prompt(it) {
    const def = GEAR[it.g], rk = gearRarity(it), r = RARITIES[rk];
    const cur = this.slots[def.slot];
    const swap = cur ? ` <small>tauscht ${this.esc(GEAR[cur.g].name)} (${RARITIES[cur.r].name})</small>` : '';
    return `<kbd>E</kbd> <b style="color:${r.css}">${this.esc(def.name)}</b> aufheben <small>${r.name} · ${SLOT_NAMES[def.slot]} · ${this.esc(def.desc(gearTier({ g: it.g, r: rk })))}</small>${swap}`;
  }
  hud() {
    const row = (slot) => {
      const s = this.slots[slot];
      if (!s) return `<span class="none">${SLOT_NAMES[slot]}: –</span>`;
      const def = GEAR[s.g], r = RARITIES[s.r];
      const extra = slot === 'special' ? (s.g === 'pulsorter' ? ` <small>${Math.ceil(s.n)} s${this.pulseOn ? ' · an' : ''}</small>` : s.n > 1 ? ` <small>×${s.n}</small>` : '') : '';
      return `<span style="--rc:${r.css}">${slot === 'special' ? '<kbd>X</kbd> ' : ''}${this.esc(def.name)}${extra}</span>`;
    };
    this.list.innerHTML = row('feet') + row('back') + row('special');
  }
}
