// Client-Seite für Ausrüstung und Spezialitems: Inventar, Effekte (Doppelsprung, Tempo, Heilzeit, Kapazität),
// Pulsorter-Radar, Späherdrohnen-Markierungen und Glutregen-Luftschlag (Anzeige und Klang).
// main.js ruft nur die Methoden dieser Klasse auf, damit dort wenig geändert werden muss.
import { kbd } from './tasten.js';
import * as THREE from 'three';
import { GEAR, GEAR_FX, SLOT_NAMES, SYN, SYNERGIES, gearTier, gearRarity, gearModel, activeSynergies, synergiesWith } from './gear.js';
import { RARITIES } from './weapons.js';

const CSS = `
#gearlist{position:fixed;left:16px;bottom:150px;display:flex;flex-direction:column;gap:3px;font-size:12px}
#gearlist span{background:#0005;padding:2px 8px;border-radius:6px;border-left:3px solid var(--rc,#888)}#gearlist span.none{opacity:.4;border-left-color:#666}
#gearlist small{opacity:.75;margin-left:4px}
#pulsar{display:none;position:fixed;right:24px;top:200px;width:150px;height:150px;border-radius:50%;background:#062018d8;border:2px solid #6fe3b0;box-shadow:0 0 12px #6fe3b088}
#help .synhelp{margin-top:6px;padding-top:6px;border-top:1px solid #fff2;font-size:11px;line-height:1.45}
#synlist{position:fixed;left:16px;bottom:216px;display:flex;flex-direction:column;gap:3px;font-size:12px;max-width:300px}
#synlist span{background:linear-gradient(90deg,#3a2a0ad8,#0006);padding:3px 8px;border-radius:6px;border-left:3px solid #ffd45a;color:#ffe9a8;font-weight:700;animation:synIn .5s ease-out}
#synlist small{display:block;font-weight:400;color:#f3e6c4;opacity:.85}
#gearlist .syn{color:#ffd45a;margin-left:4px}
@keyframes synIn{0%{transform:translateX(-30px);opacity:0;box-shadow:0 0 0 #ffd45a}60%{box-shadow:0 0 16px #ffd45a}100%{transform:none;opacity:1}}
#gearbanner{display:none;position:fixed;left:50%;top:96px;transform:translateX(-50%);background:#0008;padding:4px 12px;border-radius:8px;font-size:13px;font-weight:700}`;

const _v = new THREE.Vector3();
// Weiche Rauchballen als Bildtafeln: vier Varianten auf Leinwand gemalt, oben heller (Himmel), unten dunkler
let ballen = null;
function rauchBild(i) {
  if (!ballen) ballen = [0, 1, 2, 3].map(n => {
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), d = c.createImageData(N, N);
    const h = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return q - Math.floor(q); }, g = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t; };
    const w = (x, y) => g(x * 4, y * 4) * 0.5 + g(x * 9 + 3, y * 9) * 0.28 + g(x * 19, y * 19 + 7) * 0.22, f = (x, y) => g(x * 4, y * 4) * 0.65 + g(x * 9 + 3, y * 9) * 0.35; // f: grob, nur fürs Licht
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, k = w(u, v), rr = Math.hypot(u - 0.5, v - 0.5) * 2, a = Math.max(0, Math.min(1, (1 - rr - (0.62 - k) * 0.9) * 2.4)), l = 255 * Math.min(1, 0.78 + 0.55 * (f(u, v) - f(u - 0.06, v - 0.09)) + 0.18 * (0.5 - v)), o = (y * N + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = l; d.data[o + 3] = 255 * a * a * (3 - 2 * a); }
    c.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  return ballen[i % 4];
}
const rauchMat = (i, farbe, hell = 1.5, o = {}) => new THREE.SpriteMaterial({ map: rauchBild(i), color: new THREE.Color(farbe).multiplyScalar(hell), transparent: true, depthWrite: false, rotation: i * 2.4, ...o });
// Nebel am Boden: läuft über dem Gelände weich aus (keine Schnittkante) und ist oben heller als unten
function bodenNebel(mat, y) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGrund = { value: y };
    s.vertexShader = 'varying float vHoch;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvHoch = dot(mvPosition.xyz - viewMatrix[3].xyz, viewMatrix[1].xyz);');
    s.fragmentShader = 'uniform float uGrund; varying float vHoch;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat hoch = vHoch - uGrund; diffuseColor.a *= smoothstep(-0.05, 0.7, hoch); diffuseColor.rgb *= mix(0.62, 1.12, smoothstep(0.0, 5.0, hoch));');
  };
  mat.customProgramCacheKey = () => 'bodenNebel'; return mat;
}

export class GearClient {
  /** ctx: { scene, camera, me, net, remotes, isMate, toast, sound, col, heightAt, esc, $, damageDummy } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); // Getter (z. B. net) erhalten
    this.slots = { feet: null, back: null, special: null }; // special = { g, n }
    this.pulseOn = false; this.airJumps = 0; this.uav = null; this.strikes = []; this.fx = [];
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const hud = this.$('hud');
    this.list = document.createElement('div'); this.list.id = 'gearlist'; hud.appendChild(this.list);
    this.synList = document.createElement('div'); this.synList.id = 'synlist'; hud.appendChild(this.synList); this.syns = new Set();
    // Übersicht aller Synergien in der Steuerungshilfe (F1)
    const help = this.$('help');
    if (help) { const d = document.createElement('div'); d.className = 'synhelp'; d.innerHTML = '<b style="color:#ffd45a">⚡ Synergien</b><br>' + SYNERGIES.map(sy => `<b>${this.esc(sy.same ? 'Gleiche Seltenheit ×3' : sy.needs.map(n => Array.isArray(n) ? n.map(x => GEAR[x].name).join('/') : GEAR[n].name).join(' + '))}</b> → ${this.esc(sy.name)}: ${this.esc(sy.desc.replace(/^Alle drei Plätze in derselben Seltenheit: /, ''))}`).join('<br>'); help.appendChild(d); }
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
  /** Ist die Synergie gerade aktiv? */
  syn(id) { return this.syns.has(id); }
  cloaked() { return this.cloakedUntil && (this._now || 0) < this.cloakedUntil; }
  speedMult() {
    const t = this.tier('windsohlen'); let m = t ? t.speed : 1;
    if (this.syn('gleichklang')) m *= 1.06;
    if (this.cloakSyns && this.cloakSyns.has('schattenlaeufer') && this.cloaked()) m *= 1.15;
    if (this.inSmoke) m *= 1.15;
    return m;
  }
  capMult() { const t = this.tier('lastenkraxe'); return t ? t.cap : 1; }
  healMult() {
    const t = this.tier('sanitasche'); let m = t ? t.heal : 1;
    if (this.syn('gleichklang')) m *= 0.85;
    if (this.cloakSyns && this.cloakSyns.has('stillepflege') && this.cloaked()) m *= 0.5;
    return m;
  }
  /** Synergien neu bestimmen und neu aktive melden. */
  updateSyns(quiet) {
    const now = new Set(activeSynergies(this.slots).map(s => s.id));
    const fresh = [...now].filter(id => !this.syns.has(id));
    this.syns = now;
    if (!quiet && fresh.length) { this.toast(`⚡ Synergie: ${fresh.map(id => SYN[id].name).join(' + ')} – ${SYN[fresh[0]].desc}`, '#ffd45a'); this.sound.beep(660, 0.12, 'triangle', 0.12, 1.5); setTimeout(() => this.sound.beep(990, 0.18, 'triangle', 0.1, 1.2), 110); }
    const s = this.slots.special;
    if (s) { s.max = Math.max(s.max || 0, s.n); s.packT = 0; if (s.n <= 0 && !now.has('packesel')) { this.slots.special = null; this.updateSyns(true); } }
  }
  stateList() { return Object.values(this.slots).filter(Boolean).map(s => ({ g: s.g, r: s.r, n: Math.ceil(s.n) })); }

  /** Aufgehobenen Gegenstand anlegen; alter Gegenstand im selben Platz fällt zu Boden. */
  give(item) {
    const def = GEAR[item.g]; if (!def) return;
    const old = this.slots[def.slot];
    if (old) this.dropSlot(def.slot);
    const r = gearRarity(item), tier = gearTier({ g: item.g, r });
    this.slots[def.slot] = { g: item.g, r, n: item.n != null ? item.n : (tier.n || 1) };
    if (def.slot === 'special') this.slots.special.max = Math.max(tier.n || 1, this.slots.special.n);
    if (def.slot === 'feet') this.landed();
    this.toast(`${def.name} (${RARITIES[r].name}): ${def.desc(tier)}`, RARITIES[r].css); this.sound.pickup();
    this.updateSyns(); this.hud();
  }
  /** Gadget ohne Meldung anlegen (Shop und Rundenbeginn im Bombenmodus). */
  setze(it) { const slot = GEAR[it.g].slot; this.slots[slot] = { g: it.g, r: it.r, n: it.n, max: it.n }; this.updateSyns(true); this.hud(); }
  /** Teil aus dem Platz nehmen. → Gegenstand oder null (leere Spezialitems verschwinden) */
  raus(slot) {
    const s = this.slots[slot]; if (!s) return null; if (slot === 'special') this.pulseOn = false;
    this.slots[slot] = null; this.updateSyns(true); this.hud(); return Math.ceil(s.n) > 0 ? { k: 'g', g: s.g, r: s.r, n: Math.ceil(s.n) } : null;
  }
  dropSlot(slot) {
    const it = this.raus(slot), me = this.me; if (!it) return;
    const a = Math.random() * Math.PI * 2;
    this.net.send({ t: 'drop', ...it, x: me.pos.x + Math.cos(a) * 1.1, z: me.pos.z + Math.sin(a) * 1.1, y: me.pos.y });
  }
  reset() { this.slots = { feet: null, back: null, special: null }; this.pulseOn = false; this.airJumps = 0; this.syns = new Set(); this.cloakSyns = null; this.nebelArmed = false; this.hud(); }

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
    if (s.n <= 0) { this.toast(`${GEAR[s.g].name}: keine Ladung – Packesel füllt nach`, '#e8a03b'); return; }
    if (s.g === 'spaeher') {
      const t = gearTier(s), relay = this.syn('funkrelais');
      this.net.send({ t: 'special', s: 'spaeher', x: +me.pos.x.toFixed(1), z: +me.pos.z.toFixed(1), range: relay ? Math.round(t.range * 1.25) : t.range, time: relay ? t.time * 1.5 : t.time });
      this.consume(); this.toast('Späherdrohne gestartet', RARITIES.epic.css); this.sound.whoosh(); return;
    }
    if (s.g === 'glutregen') {
      const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
      const hit = this.col.raycast(this.camera.position.clone(), dir, GEAR_FX.strikeRange);
      if (!hit) { this.toast(`Kein Ziel – auf den Boden zielen (max. ${GEAR_FX.strikeRange} m)`, '#e8a03b'); return; }
      const p = hit.point;
      this.net.send({ t: 'special', s: 'glutregen', x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), shells: gearTier(s).shells + (this.syn('feuerleitung') ? 3 : 0) });
      this.consume(); this.toast('Glutregen angefordert – in Deckung!', RARITIES.legendary.css); this.sound.beep(300, 0.4, 'square', 0.12, 2);
      return;
    }
    const t = gearTier(s), r3 = (v) => +v.toFixed(2);
    if (s.g === 'wurfanker') {
      if (me.air) return;
      if (this.syn('luftakrobat')) t.range = Math.round(t.range * 1.3);
      const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
      const hit = this.col.raycast(this.camera.position.clone(), dir, t.range + 4);
      if (!hit || hit.point.distanceTo(me.pos) > t.range + 1) { this.toast(`Nichts in Reichweite (${t.range} m)`, '#e8a03b'); return; }
      const p = hit.point, d = new THREE.Vector3().subVectors(p, me.pos), dist = d.length(), sp = 20, tt = dist / sp;
      me.vel.set(d.x / tt, d.y / tt + 0.5 * 20 * tt + 2.5, d.z / tt); // Gravitation ausgleichen, leicht über das Ziel
      me.grounded = false; me.jumped = true; me.sliding = false; this.landed(); if (this.syn('luftakrobat')) this.airJumps++;
      const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([me.pos.clone(), p.clone()]), new THREE.LineBasicMaterial({ color: 0x8a6a3a }));
      this.scene.add(rope); this.ropes.push({ obj: rope, to: p.clone(), t: 0, life: Math.min(1.2, tt + 0.2) });
      this.sound.beep(900, 0.15, 'square', 0.1, 0.4); this.sound.whoosh(); this.consume(); return;
    }
    if (s.g === 'rauchtopf') {
      const p = this.aimPoint(GEAR_FX.throwRange) || this.ahead(12);
      this.net.send({ t: 'special', s: 'rauch', x: r3(p.x), y: r3(p.y), z: r3(p.z), r: this.syn('nebelwind') ? r3(t.radius * 1.25) : t.radius }); this.nebelArmed = this.syn('nebelwind'); this.consume(); this.sound.whoosh(); return;
    }
    if (s.g === 'sprungplatte' || s.g === 'heilquelle') {
      if (me.air || !me.grounded) { this.toast('Nur am Boden aufstellen'); return; }
      const p = this.ahead(1.6);
      if (s.g === 'sprungplatte') this.net.send({ t: 'special', s: 'platte', x: r3(p.x), y: r3(p.y), z: r3(p.z), v: t.v, r: s.r });
      else this.net.send({ t: 'special', s: 'quelle', x: r3(p.x), y: r3(p.y), z: r3(p.z), hps: this.syn('feldlazarett') ? Math.round(t.hps * 1.5) : t.hps, r: s.r });
      this.consume(); this.sound.open(); return;
    }
    if (s.g === 'tarnumhang') {
      const sec = this.syn('schattenlaeufer') ? t.time * 1.5 : t.time;
      this.cloakSyns = new Set(['schattenlaeufer', 'stillepflege'].filter(id => this.syn(id))); // wirken weiter, auch wenn der Umhang verbraucht ist
      this.net.send({ t: 'special', s: 'tarn', time: sec * 1000 }); this.consume();
      this.toast(`Getarnt für ${sec} s`, RARITIES[s.r].css); this.sound.beep(300, 0.5, 'sine', 0.12, 2.5);
    }
  }
  /** Punkt, auf den das Fadenkreuz zeigt (oder null). */
  aimPoint(range) { const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir); const h = this.col.raycast(this.camera.position.clone(), dir, range); return h ? h.point.clone() : null; }
  /** Boden vor dem Spieler. */
  ahead(dist) {
    const me = this.me, x = me.pos.x - Math.sin(me.yaw) * dist, z = me.pos.z - Math.cos(me.yaw) * dist;
    const f = this.col.floorBelow(x, me.pos.y + 1.2, z, 3); return new THREE.Vector3(x, f != null ? f : Math.max(this.heightAt(x, z), me.pos.y - 2), z);
  }
  consume() {
    const s = this.slots.special; if (!s) return; s.n--;
    if (s.n <= 0 && !this.syn('packesel')) { this.slots.special = null; this.updateSyns(true); }
    this.hud();
  }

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
      const rot = rauchMat(1, 0xb81e12, 1.6, { opacity: 0.6 }); // Signalrauch: steigt auf, wird breiter und zieht mit dem Wind ab
      for (let i = 0; i < 22; i++) { const k = i / 21, b = new THREE.Sprite(rot); b.position.set(k * k * 7 + Math.sin(i * 2.1) * 0.35 * (1 + k * 2), 0.4 + 24 * Math.pow(k, 1.25), Math.cos(i * 1.7) * 0.4 * (1 + k * 2)); b.scale.setScalar(1.3 + k * 5.5); marker.add(b); }
      const ring = new THREE.Mesh(new THREE.RingGeometry(GEAR_FX.strikeSpread - 0.15, GEAR_FX.strikeSpread, 64), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; marker.add(ring);
      marker.userData.mats = [rot, ring.material]; this.scene.add(marker);
      this.strikes.push({ by: m.by, tgt, marker, shells: m.pts.map(p => ({ x: p[0], y: p[1], z: p[2], at: p[3], done: false, trail: null })), end: Math.max(...m.pts.map(p => p[3])) + 800 });
      const d = tgt.distanceTo(this.me.pos);
      if (m.by !== this.me.id && d < 60) this.toast('⚠ Luftschlag in deiner Nähe!', '#ff6b3b');
      this.sound.beep(700, 0.25, 'sawtooth', 0.1 / (1 + d / 60), 0.6, tgt); if (m.by !== this.me.id) this.sound.emit('gadget', tgt, Math.min(1, 1.5 / (1 + d / 60)), m.by);
      return true;
    }
    if (m.t === 'smoke') {
      const g = new THREE.Group(); g.position.set(m.x, m.y, m.z); const parts = [];
      let seed = Math.abs(Math.floor(m.x * 73 + m.z * 37)) % 233280; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; // gleiches Bild bei allen
      for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * m.r * 0.75, shade = 0xb8 + Math.floor(rnd() * 0x30);
        const b = new THREE.Sprite(bodenNebel(rauchMat(i, (shade << 16) | (shade << 8) | (shade - 4), 1.5, { opacity: 0 }), m.y));
        b.position.set(Math.cos(a) * rr, 0.6 + rnd() * 3.4, Math.sin(a) * rr); b.material.rotation = rnd() * 6;
        b.userData.s = m.r * (0.3 + rnd() * 0.22) * 2.9; g.add(b); parts.push(b);
      }
      this.scene.add(g); this.smokes.push({ g, parts, t0: now, until: m.until, r: m.r, wind: m.by === this.me.id && this.nebelArmed });
      if (m.by !== this.me.id) this.sound.whoosh(g.position, 0.4, m.by); return true;
    }
    if (m.t === 'pad' || m.t === 'totem') {
      const g = gearModel(m.t === 'pad' ? 'sprungplatte' : 'heilquelle', m.r); g.position.set(m.x, m.y, m.z);
      if (m.t === 'totem') g.scale.setScalar(1.6);
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.scene.add(g);
      if (m.t === 'pad') this.pads.set(m.id, { g, x: m.x, y: m.y, z: m.z, v: m.v, until: m.until });
      else {
        const ring = new THREE.Mesh(new THREE.RingGeometry(GEAR_FX.springRadius - 0.07, GEAR_FX.springRadius, 72), new THREE.MeshBasicMaterial({ color: 0x7af0a0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(m.x, m.y + 0.12, m.z); this.scene.add(ring);
        this.totems.push({ g, ring, until: m.until, team: m.team });
      }
      return true;
    }
    if (m.t === 'cloak') { this.cloaks.set(m.id, m.until); if (m.id === this.me.id) this.cloakedUntil = m.until; return true; }
    return false;
  }

  update(dt, t, now) {
    this._now = now;
    this.updateDeployables(dt, t, now);
    const me = this.me;
    this.inSmoke = this.smokes.some(sm => sm.wind && Math.hypot(me.pos.x - sm.g.position.x, me.pos.z - sm.g.position.z) < sm.r && Math.abs(me.pos.y - sm.g.position.y) < 5);
    // Packesel: verbrauchte Ladungen kommen nach und nach zurück
    const ps = this.slots.special;
    if (ps && this.syn('packesel') && ps.n < ps.max) {
      ps.packT = (ps.packT || 0) + dt;
      if (ps.packT >= GEAR_FX.packeselTime) { ps.packT = 0; ps.n++; this.toast(`⚡ Packesel: ${GEAR[ps.g].name} +1 Ladung`, '#ffd45a'); this.hud(); }
      else if ((this._packHud = (this._packHud || 0) + dt) > 1) { this._packHud = 0; this.hud(); }
    }
    // Pulsorter-Akku
    const s = this.slots.special;
    if (this.pulseOn && s && s.g === 'pulsorter') {
      s.n -= dt * (this.syn('faehrtenleser') ? 0.5 : 1); if (s.n <= 0) { this.slots.special = null; this.pulseOn = false; this.updateSyns(true); this.toast('Pulsorter-Akku leer', '#e8a03b'); this.hud(); }
      else if ((this._hudT = (this._hudT || 0) + dt) > 1) { this._hudT = 0; this.hud(); }
    } else if (this.pulseOn) this.pulseOn = false;
    this.drawRadar(t);
    // Späherdrohne: Markierungen über Gegnern (durch Wände sichtbar)
    const uavOn = this.uav && now < this.uav.until && me.alive;
    for (const r of this.remotes.values()) {
      const show = uavOn && r.alive && r.hasPos && !this.isMate(r) && r.shown && Math.hypot(r.cur.x - this.uav.x, r.cur.z - this.uav.z) < this.uav.r;
      let mk = this.marks.get(r.id);
      if (show && !mk) { mk = new THREE.Mesh(this.markGeo, this.markMat); mk.renderOrder = 10; this.scene.add(mk); this.marks.set(r.id, mk); }
      if (mk) { mk.visible = !!show; if (show) { mk.position.set(r.cur.x, r.cur.y + 2.9 + Math.sin(t * 3) * 0.1, r.cur.z); mk.rotation.y = t * 2; mk.scale.setScalar(1 + r.cur.distanceTo(me.pos) / 40); } }
    }
    for (const [id, mk] of this.marks) if (!this.remotes.has(id)) { this.scene.remove(mk); this.marks.delete(id); }
    const cloakOn = this.cloakedUntil && now < this.cloakedUntil && me.alive;
    this.banner.style.display = uavOn || cloakOn ? 'block' : 'none';
    this.banner.textContent = [uavOn ? `🛰 Späherdrohne aktiv · ${Math.ceil((this.uav.until - now) / 1000)} s` : '', cloakOn ? `Getarnt · ${Math.ceil((this.cloakedUntil - now) / 1000)} s${this.cloakSyns && this.cloakSyns.size ? ' · ⚡ ' + [...this.cloakSyns].map(id => SYN[id].name).join(', ') : ''}` : '',
      this.inSmoke ? '⚡ Nebelwind: +15 % Tempo' : ''].filter(Boolean).join(' · ');
    // Luftschläge
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const st = this.strikes[i];
      st.marker.userData.mats.forEach((m, j) => m.opacity = j ? 0.3 + 0.15 * Math.sin(t * 6) : 0.6 + 0.06 * Math.sin(t * 3));
      for (const sh of st.shells) {
        const left = sh.at - now;
        if (!sh.done && left < 700 && left > 0) { // fallende Granate als Leuchtstreifen
          if (!sh.trail) { sh.trail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false })); this.scene.add(sh.trail); }
          sh.trail.position.set(sh.x, sh.y + 3 + left / 700 * 140, sh.z);
        }
        if (!sh.done && left <= 0) { sh.done = true; if (sh.trail) { this.scene.remove(sh.trail); sh.trail.geometry.dispose(); } this.explode(new THREE.Vector3(sh.x, sh.y, sh.z), st.by === me.id); }
      }
      if (now > st.end) { this.scene.remove(st.marker); st.marker.userData.mats[0].dispose(); st.marker.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.strikes.splice(i, 1); }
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
    const glut = (color >> 16) === 0xff, m = new THREE.Sprite(rauchMat(this.fxNr = ((this.fxNr || 0) + 1) % 97, color, glut ? 5 : 1.4, { opacity: o0, ...(glut ? { blending: THREE.AdditiveBlending } : {}) })); size *= 2.6; // Feuer leuchtet, Rauch nicht
    m.position.copy(p); m.scale.setScalar(size); this.scene.add(m);
    this.fx.push({ obj: m, t: 0, life, s0: size, grow: size * grow, vel: vel || new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2), rise, o0 });
  }
  explode(p, mine, stumm = false) {
    const R = GEAR_FX.strikeRadius;
    this.puff(p.clone().setY(p.y + 0.8), 0xfff0a0, 0.18, R * 0.2, new THREE.Vector3(), 0, 1.6, 1); // Blitz
    for (let i = 0; i < 6; i++) this.puff(p.clone().add(_v.set((Math.random() - 0.5) * 2, 0.4 + Math.random(), (Math.random() - 0.5) * 2)), i < 3 ? 0xff7a2a : 0xffb347, 0.4 + Math.random() * 0.2, 0.5 + Math.random() * 0.4, new THREE.Vector3((Math.random() - 0.5) * 8, 3 + Math.random() * 5, (Math.random() - 0.5) * 8), -6, 1.2);
    for (let i = 0; i < 4; i++) this.puff(p.clone().add(_v.set((Math.random() - 0.5) * 3, 0.8, (Math.random() - 0.5) * 3)), 0x55504a, 2 + Math.random(), 0.6 + Math.random() * 0.4, new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 3), 0.4, 1.8, 0.55);
    for (let i = 0; i < 8; i++) this.puff(p.clone().setY(p.y + 0.3), 0x6a5a48, 0.9, 0.1, new THREE.Vector3((Math.random() - 0.5) * 16, 6 + Math.random() * 6, (Math.random() - 0.5) * 16), -18, 0.2, 1); // Erdbrocken
    const d = p.distanceTo(this.me.pos);
    if (!stumm) this.sound.boom(p);
    if (d < 40) this.shake = Math.max(this.shake || 0, (1 - d / 40) * 0.6);
    // Übungspuppen (nur lokal) nehmen Schaden durch eigene Luftschläge
    if (mine && this.damageDummy) for (const r of this.remotes.values()) if (r.dummy && r.alive) {
      const dd = r.cur.distanceTo(p); if (dd < R) this.damageDummy(r, Math.round(GEAR_FX.strikeDmg * (1 - dd / R * 0.7)));
    }
  }
  /** Kamera-Wackeln nach Explosionen (von main.js nach updateCamera aufrufen). */
  applyShake(dt) {
    if (!this.shake) return; const s = this.shake, k = s * 0.05 * (this.beben ?? 1); // beben = Stärke aus den Einstellungen
    this.camera.rotation.x += (Math.random() - 0.5) * k; this.camera.rotation.y += (Math.random() - 0.5) * k;
    this.shake = Math.max(0, s - dt * 1.2);
  }
  drawRadar(t) {
    const show = this.pulseOn && this.me.alive;
    this.radar.style.display = show ? 'block' : 'none'; if (!show) return;
    const ps = this.slots.special, c = this.radar.getContext('2d'), W = 150, C = W / 2, R = Math.round((ps && ps.g === 'pulsorter' ? gearTier(ps).range : 45) * (this.syn('faehrtenleser') ? 1.3 : 1)), me = this.me;
    c.clearRect(0, 0, W, W);
    c.strokeStyle = '#6fe3b055'; c.lineWidth = 1; for (const k of [0.33, 0.66, 1]) { c.beginPath(); c.arc(C, C, (C - 4) * k, 0, 7); c.stroke(); }
    const sweep = (t * 1.2) % 1; c.strokeStyle = `rgba(111,227,176,${1 - sweep})`; c.lineWidth = 2; c.beginPath(); c.arc(C, C, (C - 4) * sweep, 0, 7); c.stroke();
    const cs = Math.cos(me.yaw), sn = Math.sin(me.yaw);
    for (const r of this.remotes.values()) {
      if (!r.alive || !r.hasPos || this.isMate(r) || !r.shown) continue;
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
      sm.parts.forEach((b, j) => { b.scale.setScalar(b.userData.s * (0.5 + 0.5 * Math.min(1, age / 2)) * (1 + 0.06 * Math.sin(t * 0.7 + j))); b.material.opacity = 0.9 * k; b.material.rotation += dt * (j % 2 ? 0.05 : -0.05); b.position.y += dt * 0.05; });
      if (left <= 0) { this.scene.remove(sm.g); sm.parts.forEach(b => b.material.dispose()); this.smokes.splice(i, 1); }
    }
    this.padCd -= dt;
    for (const [id, p] of this.pads) {
      if (now > p.until) { this.scene.remove(p.g); this.pads.delete(id); continue; }
      if (me.alive && !me.down && !me.air && this.padCd <= 0 && me.vel.y <= 1 && Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < GEAR_FX.padRadius && Math.abs(me.pos.y - p.y) < 0.8) {
        const sky = this.syn('himmelsstuermer');
        me.vel.y = p.v * (sky ? 1.25 : 1); me.grounded = false; me.jumped = true; me.sliding = false; this.padCd = 0.6; this.landed(); if (sky) this.airJumps++;
        this.sound.beep(220, 0.3, 'triangle', 0.18, 3); this.puff(new THREE.Vector3(p.x, p.y + 0.2, p.z), 0xeaf4ff, 0.4, 0.5);
      }
    }
    for (let i = this.totems.length - 1; i >= 0; i--) {
      const to = this.totems[i]; to.ring.material.opacity = 0.22 + 0.08 * Math.sin(t * 3);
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
      if (!r.alive || !r.hasPos || this.isMate(r) || !r.shown) continue;
      if (Math.hypot(r.cur.x - this.uav.x, r.cur.z - this.uav.z) > this.uav.r) continue;
      mctx.beginPath(); mctx.arc(toM(r.cur.x), toM(r.cur.z), 3, 0, 7); mctx.fill();
    }
  }
  /** Text für die Aufheben-Anzeige. */
  prompt(it) {
    const def = GEAR[it.g], rk = gearRarity(it), r = RARITIES[rk];
    const cur = this.slots[def.slot];
    const swap = cur ? ` <small>tauscht ${this.esc(GEAR[cur.g].name)} (${RARITIES[cur.r].name})</small>` : '';
    return `${kbd('KeyE')} <b style="color:${r.css}">${this.esc(def.name)}</b> aufheben <small>${r.name} · ${SLOT_NAMES[def.slot]} · ${this.esc(def.desc(gearTier({ g: it.g, r: rk })))}</small>${swap}${this.synHint(it.g, rk)}`;
  }
  /** Hinweis beim Aufheben: welche Synergien das Gadget auslösen würde bzw. mit welchem Gadget es eine bildet. */
  synHint(id, r) {
    const slot = GEAR[id].slot, after = { ...this.slots, [slot]: { g: id, r } };
    const gain = activeSynergies(after).filter(sy => !this.syns.has(sy.id));
    if (gain.length) return `<br><small style="color:#ffd45a">⚡ Synergie: ${gain.map(sy => `<b>${this.esc(sy.name)}</b> – ${this.esc(sy.desc)}`).join(' · ')}</small>`;
    const partners = synergiesWith(id).map(sy => sy.needs.flat().filter(n => n !== id).map(n => GEAR[n].name).join(' oder ')).filter(Boolean);
    return partners.length ? `<br><small style="color:#d9c48a">⚡ Synergie mit ${this.esc([...new Set(partners)].join(', '))}</small>` : '';
  }
  hud() {
    const row = (slot) => {
      const s = this.slots[slot];
      if (!s) return `<span class="none">${SLOT_NAMES[slot]}: –</span>`;
      const def = GEAR[s.g], r = RARITIES[s.r];
      const extra = slot === 'special' ? (s.g === 'pulsorter' ? ` <small>${Math.ceil(s.n)} s${this.pulseOn ? ' · an' : ''}</small>` : s.n > 1 ? ` <small>×${s.n}</small>` : '') : '';
      const inSyn = [...this.syns].some(id => SYN[id].same || SYN[id].needs.flat().includes(s.g));
      const pack = slot === 'special' && this.syn('packesel') && s.n < s.max ? ` <small>↻ ${Math.ceil(GEAR_FX.packeselTime - (s.packT || 0))} s</small>` : '';
      return `<span style="--rc:${r.css}">${slot === 'special' ? kbd('KeyX') + ' ' : ''}${this.esc(def.name)}${extra}${pack}${inSyn ? '<b class="syn">⚡</b>' : ''}</span>`;
    };
    this.list.innerHTML = row('feet') + row('back') + row('special');
    const key = [...this.syns].join();
    if (key !== this._synKey) { this._synKey = key; this.synList.innerHTML = [...this.syns].map(id => `<span>⚡ ${this.esc(SYN[id].name)}<small>${this.esc(SYN[id].desc)}</small></span>`).join(''); }
  }
}
