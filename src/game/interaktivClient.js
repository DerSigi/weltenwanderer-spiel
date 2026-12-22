// Bedienbares im Browser: Türen und Tore (Blätter instanziert, nur in der Nähe), Seilwinden, Seilrutschen, Kapellenglocken,
// dazu etwas Leben: Rauch aus Schornsteinen und auffliegende Vögel. Daten: world/interaktiv.js und world/tueren.js, Server: net/interaktiv.js.
// main.js ruft nur die Methoden dieser Klasse auf.
import * as THREE from 'three';
import { TUER_ZEIT, TUER_WINKEL, GRIFF_WEITE } from '../world/tueren.js';
import { SEIL_HANG, seilHoehe } from '../world/interaktiv.js';
import { BLATT, baueBlatt, baueAusleger, baueWinde, baueSeilbock, baueRolle, baueGlockenseil } from '../buildings/beweglich.js';
import { ART } from './effekte.js';
import { armIK } from '../characters/player.js';

const SICHT = 120, MAX_BLATT = 600, VOEGEL = 14, SCHWAERME = 3; // m, Blätter zusammen, Vögel je Schwarm
const TOENE = [0xffffff, 0xd8cdbd, 0xb9c0b4, 0xe6d3b8].map(c => new THREE.Color(c));
const OBEN = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _v = new THREE.Vector3();
const sanft = (k) => k * k * (3 - 2 * k);

export class InteraktivClient {
  /** ctx: { scene, camera, me, remotes, sound, col, effekte, grafik, toast, bauCtx, get net(), get world(), get frei() } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx));
    this.anim = new Map(); this.schmutzig = true; this.auge = new THREE.Vector3(1e9, 0, 0); this.leben = true;
    this.blaetter = {}; this.gruppe = null; this.rauchT = 0; this.ton = 0; this.schwaerme = [];
    this.grafik.onStufe(q => { this.leben = q.gras > 0.3; this.vogelNetz && (this.vogelNetz.visible = this.leben); });
    this.neueWelt();
  }
  get T() { return this.col.tueren; }

  // ---------- Aufbau ----------
  modell(art, bau) { // einmal gebaute Teile: Liste aus { geometry, material }
    this.vorlagen ??= {}; return this.vorlagen[art] ??= bau().children.map(o => ({ geometry: o.geometry, material: o.material }));
  }
  /** Fester Gegenstand: Netze einer Vorlage an einen Ort stellen. */
  stelle(teile, x, y, z, ry) {
    const g = new THREE.Group(); for (const t of teile) { const o = new THREE.Mesh(t.geometry, t.material); o.castShadow = o.receiveShadow = true; g.add(o); }
    g.position.set(x, y, z); g.rotation.y = ry; this.gruppe.add(g); return g;
  }
  seil(punkte, r = 0.022) {
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte), Math.max(2, punkte.length * 2), r, 5), this.seilMat ??= new THREE.MeshStandardMaterial({ color: 0x3d372c, roughness: 0.9 }));
    o.userData.eigen = true; o.castShadow = r > 0.02; this.gruppe.add(o); return o;
  }
  /** Nach dem Laden und nach jedem Kartenwechsel. */
  neueWelt() {
    if (this.gruppe) { this.scene.remove(this.gruppe); this.gruppe.traverse(o => { if (o.userData.eigen) o.geometry.dispose(); }); }
    this.gruppe = new THREE.Group(); this.gruppe.name = 'Bedienbares'; this.scene.add(this.gruppe);
    this.anim.clear(); this.schmutzig = true; if (this.me.seil) this.loslassen();
    const I = this.world.interaktiv, bau = this.bauCtx; if (!I) return;
    for (const w of I.winden) {
      const ry = Math.atan2(w.dx, w.dz), [x, y, z] = w.oben;
      this.stelle(this.modell('ausleger' + w.wand.toFixed(1), () => baueAusleger(bau(), w.wand)), x, y, z, ry); this.stelle(this.modell('winde', () => baueWinde(bau())), x, w.fuss, z, ry);
      for (const s of [-0.13, 0.13]) this.seil([_v.set(x + w.dz * s, y + 0.02, z - w.dx * s).clone(), new THREE.Vector3(x + w.dz * s * 0.4, w.fuss + 0.15, z - w.dx * s * 0.4)], 0.012);
      w.griff = this.stelle(this.modell('rolle', () => baueRolle(bau())), x, w.fuss + 2, z, ry); w.griffY = w.fuss + 2; w.griffZiel = w.griffY;
    }
    for (const s of I.rutschen) {
      const ry = Math.atan2(s.dx, s.dz);
      this.stelle(this.modell('bockOben', () => baueSeilbock(bau(), 2.35, false)), ...s.a, ry); this.stelle(this.modell('bockUnten', () => baueSeilbock(bau())), ...s.b, ry);
      const p = []; for (let i = 0; i <= 12; i++) { const k = i / 12; p.push(new THREE.Vector3(s.a[0] + s.dx * s.len * k, seilHoehe(s, k), s.a[2] + s.dz * s.len * k)); } this.seil(p, 0.026);
      s.name = this.ort(s.b) || 'ins Tal'; s.nameOben = this.ort(s.a) || 'nach oben';
    }
    for (const g of I.glocken) this.stelle(this.modell('glockenseil', () => baueGlockenseil(bau(), 3.6)), g[0], g[1], g[2], 0);
    this.schlote = this.world.placed.filter(o => o.userData.rauch).map(o => _v.set(...o.userData.rauch).applyMatrix4(o.matrixWorld).clone()).filter((_, i) => i % 3 !== 1); // nicht jeder heizt
  }
  ort(p) { let n = null, d = 95; for (const o of this.world.POIS) { const e = Math.hypot(o.x - p[0], o.z - p[2]); if (e < d) { d = e; n = 'nach ' + o.name; } } return n; }

  // ---------- Bedienen ----------
  /** Nächstes bedienbares Ding vor dem Spieler: { type: 'welt', d, text, tu } oder null. ort/weite = bisheriger Fokus (Kiste, Beute): was man ansieht, geht vor. */
  fokus(blick, ort, weite) {
    const me = this.me; if (!me.alive || me.down || me.air || me.seil || me.mantle || me.swimming || me.fly) return null;
    const I = this.world.interaktiv, p = me.pos; let best = null;
    const nimm = (x, z, y, d, weit, text, tu, genau = 0.35) => {
      if (d > weit || best && d >= best.d) return; const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), b = Math.hypot(blick.x, blick.z) || 1;
      if (l > 0.7 && (dx * blick.x + dz * blick.z) / (l * b) < genau) return; best = { type: 'welt', d, text, tu, x, z };
    };
    for (const id of this.T?.zelle(p.x, p.z) || []) {
      const t = this.T.liste[id], d = this.T.griffAbstand(id, p.x, p.y, p.z); if (d > GRIFF_WEITE[t.typ]) continue;
      const g = t.griffe.reduce((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) < Math.hypot(b[0] - p.x, b[1] - p.z) ? a : b), auf = this.T.zustand[id];
      nimm(g[0], g[1], t.y, d, GRIFF_WEITE[t.typ], t.typ === 'tor' ? `<b>Torwinde</b> ${auf ? 'zudrehen' : 'aufdrehen'}` : `<b>${t.typ === 'haus' ? 'Tür' : 'Scheunentor'}</b> ${auf ? 'schließen' : 'öffnen'}`, () => this.net.send({ t: 'nutze', was: 'tuer', id }), t.typ === 'haus' ? 0.35 : 0.1);
    }
    for (const w of I.winden) {
      const h = Math.hypot(w.oben[0] - p.x, w.oben[2] - p.z);
      if (Math.abs(p.y - w.fuss) < 2) nimm(w.oben[0], w.oben[2], w.fuss, h, 2.3, '<b>Seilwinde</b> hochziehen lassen', () => this.winde(w, true));
      const a = Math.hypot(w.aus[0] - p.x, w.aus[2] - p.z); if (Math.abs(p.y - w.aus[1]) < 1.2) nimm(w.oben[0], w.oben[2], w.aus[1], a, 1.5, '<b>Seilwinde</b> abseilen', () => this.winde(w, false));
    }
    for (const s of I.rutschen) {
      const o = Math.hypot(s.oben[0] - p.x, s.oben[2] - p.z), u = Math.hypot(s.unten[0] - p.x, s.unten[2] - p.z);
      if (Math.abs(p.y - s.oben[1]) < 1.2) nimm(s.a[0], s.a[2], 0, o, 1.5, `<b>Seilrutsche</b> ${s.name}`, () => this.rutsche(s, true));
      if (Math.abs(p.y - s.unten[1]) < 2.2) nimm(s.b[0], s.b[2], 0, u, 2.4, `<b>Seilrutsche</b> ${s.nameOben} hinaufziehen`, () => this.rutsche(s, false), -1);
    }
    I.glocken.forEach((g, id) => { if (Math.abs(p.y - g[1]) < 1.5) nimm(g[0], g[2], 0, Math.hypot(g[0] - p.x, g[2] - p.z), 1.8, '<b>Glocke</b> läuten', () => this.net.send({ t: 'nutze', was: 'glocke', id })); });
    if (best && ort) { const zu = (o) => { const dx = o.x - p.x, dz = o.z - p.z; return (dx * blick.x + dz * blick.z) / ((Math.hypot(dx, dz) || 1e-3) * (Math.hypot(blick.x, blick.z) || 1)); }, a = zu(best), c = zu(ort); if (Math.abs(a - c) > 0.12 ? a < c : best.d >= weite) return null; }
    return best;
  }

  // ---------- Fahrt am Seil ----------
  winde(w, hoch) {
    const x = w.oben[0] + w.dx * 0.3, z = w.oben[2] + w.dz * 0.3, unten = [x, w.fuss + 0.25, z], ueber = w.aus[1] + 1.2, oben = [x, ueber, z], drin = [w.aus[0], ueber, w.aus[2]];
    const weg = hoch ? [unten, oben, drin, w.aus] : [[w.aus[0], ueber, w.aus[2]], oben, [x, w.fuss + 0.1, z]];
    this.fahrt(weg, hoch ? [3, 5.5, 3.5, 5] : [3.5, 3.5, 7], { winde: w, haken: hoch ? 1 : 2 });
  }
  rutsche(s, runter) {
    const seil = []; for (let i = 0; i <= 16; i++) { const k = (0.4 + (s.len - 1.8) * i / 16) / s.len; seil.push([s.a[0] + s.dx * s.len * k, seilHoehe(s, k) - SEIL_HANG, s.a[2] + s.dz * s.len * k]); }
    const drueber = [s.oben[0], s.oben[1] + 1.25, s.oben[2]], kante = [s.a[0], s.oben[1] + 1.2, s.a[2]];
    const weg = runter ? [drueber, kante, ...seil] : [...seil.reverse(), kante, drueber, s.oben], v = weg.map((_, i) => runter ? (i < 2 ? 3.5 : i === 2 ? 4 : 15) : (i === 0 ? 4 : i < seil.length ? 9 : 3.5));
    this.fahrt(weg, v, { rutsche: s, haken: runter ? 2 : 0, bis: runter ? weg.length : seil.length });
  }
  fahrt(weg, tempo, extra) {
    const me = this.me, start = [me.pos.x, me.pos.y, me.pos.z];
    me.seil = { weg: [start, ...weg].map(p => new THREE.Vector3(...p)), tempo, i: 0, k: 0, v: 2, ...extra, seit: performance.now() };
    me.sliding = false; me.stance = 'stand'; me.vel.set(0, 0, 0); me.reloadT = 0; me.using = null; me.grounded = false; me.jumpBuf = -1; this.klick(me.pos, 1, 900);
  }
  /** Eigene Hände an die Griffstange, nachdem main.js den Körper unter die Kamera gestellt hat. */
  greifeSelbst(parts) {
    const p = this.me.pos, v = this.me.vel, s = this.me.seil, f = Math.hypot(v.x, v.z) || 1, y = p.y + GRIFF_HOCH;
    if (s.rutsche) greifen(parts, p.x + v.x / f * 0.34, y + v.y / f * 0.34, p.z + v.z / f * 0.34, s.rutsche.dz, -s.rutsche.dx); else greifen(parts, s.winde.oben[0], y, s.winde.oben[2], s.winde.dz, -s.winde.dx);
  }
  loslassen() { const s = this.me.seil; this.me.seil = null; if (s?.winde) s.winde.griffZiel = s.winde.fuss + 2; if (this.rolle) this.rolle.visible = false; }
  /** Bewegung am Seil; true, solange gefahren wird (main.js überspringt dann das Laufen). */
  bewege(dt) {
    const me = this.me, s = me.seil; if (!s) return false;
    if (me.down) { this.loslassen(); return false; }
    if (me.jumpBuf > 0) { me.jumpBuf = -1; this.loslassen(); me.jumped = true; return false; } // Leertaste: loslassen, Schwung bleibt
    const ziel = s.tempo[s.i]; s.v += Math.max(-14 * dt, Math.min(7 * dt, ziel - s.v)); let rest = s.v * dt;
    while (rest > 0 && s.i < s.weg.length - 1) {
      const a = s.weg[s.i], b = s.weg[s.i + 1], l = a.distanceTo(b) || 1e-4, n = Math.min(rest, l * (1 - s.k)); s.k += n / l; rest -= n;
      me.pos.lerpVectors(a, b, Math.min(1, s.k)); me.vel.subVectors(b, a).multiplyScalar(s.v / l); if (s.k >= 1 - 1e-6) { s.i++; s.k = 0; }
    }
    me.moving = false; me.sprint = false; me.grounded = false; me.surface = { name: s.winde ? 'Seilwinde' : 'Seilrutsche' };
    if (s.i >= s.weg.length - 1) { const v = Math.min(5, s.v); me.vel.normalize().multiplyScalar(s.rutsche && s.haken ? v : 0); me.vel.y = 0; this.klick(me.pos, 1, 1300); this.loslassen(); return false; }
    return true;
  }

  // ---------- Netz ----------
  /** true, wenn die Nachricht hierher gehörte. */
  onNet(m) {
    if (m.t === 'tuer') { this.T?.setze(m.id, m.z); this.dreheTuer(m.id, m.z, m.by); return true; }
    if (m.t === 'glocke') { this.glocke(m.id, m.by); return true; }
    return false;
  }
  /** Beitritt: offene Türen vom Server übernehmen. */
  stand(liste = []) { this.T?.zuruecksetzen(); for (const [id, z] of liste) { this.T?.setze(id, z); if (this.T) this.T.seit[id] = -1e9; } this.anim.clear(); this.gezeigt = new Map(liste); this.schmutzig = true; }
  dreheTuer(id, z, by) {
    const t = this.T?.liste[id]; if (!t) return; this.gezeigt ??= new Map();
    const a = this.anim.get(id), von = a ? a.jetzt : this.gezeigt.get(id) || 0; if (!a && von === z) return;
    this.gezeigt.set(id, z); if (!a && Math.hypot(t.x - this.auge.x, t.z - this.auge.z) > SICHT + 10) return; // außer Sicht: Stadtkarten haben Zehntausende Türen
    this.anim.set(id, { von, nach: z, jetzt: von, t: 0, dauer: TUER_ZEIT[t.typ] }); this.schmutzig = true;
    const at = { x: t.x, y: t.y + 1.2, z: t.z }, S = this.sound, k = 1 / (1 + S.dist(at) / 9); if (k < 0.05) return;
    if (by !== this.me.id) S.emit('door', at, k, 'tuer' + id);
    if (t.typ === 'tor') for (let i = 0; i < 13; i++) { S.click(1500 + (i % 3) * 500, 0.05, 0.3 * k, 'bandpass', 3, i * 0.18, at); if (i % 4 === 0) S.click(240, 0.3, 0.35 * k, 'lowpass', 1, i * 0.18, at); }
    else {
      S.click(z ? 2100 : 1500, 0.05, 0.3 * k, 'bandpass', 2, 0, at); const gross = t.typ === 'scheune';
      S.beep(gross ? 95 : 210 + (id * 37) % 90, gross ? 0.8 : 0.32, 'sawtooth', 0.05 * k, z ? 1.35 : 0.75, at); S.click(gross ? 260 : 420, gross ? 0.6 : 0.3, 0.16 * k, 'bandpass', 2.5, 0.04, at);
      if (!z) { S.click(160, 0.16, 0.8 * k, 'lowpass', 0.8, t.typ === 'haus' ? 0.36 : 0.85, at); S.click(1900, 0.04, 0.25 * k, 'bandpass', 2, t.typ === 'haus' ? 0.4 : 0.9, at); }
    }
  }
  glocke(id, by) {
    const g = this.world.interaktiv?.glocken[id]; if (!g) return; const at = { x: g[0], y: g[1] + 6, z: g[2] }, S = this.sound, k = 1 / (1 + S.dist(at) / 70);
    for (const [i, schlag] of [0, 1.5, 3].entries()) setTimeout(() => { for (const [f, v, d] of [[1, 0.26, 3.6], [0.5, 0.2, 4], [1.19, 0.13, 2.6], [2, 0.09, 1.7], [2.67, 0.06, 1.1]]) S.beep(392 * f, d, 'sine', v * k * (1 - i * 0.12), 0.997, at); S.click(1800, 0.04, 0.2 * k, 'bandpass', 2, 0, at); }, schlag * 1000);
    if (by !== this.me.id) S.emit('door', at, Math.min(1, k * 1.5), 'glocke' + id); this.aufscheuchen(at, true);
  }
  klick(at, k, f) { this.sound.click(f, 0.06, 0.35 * k, 'bandpass', 2.5, 0, at === this.me.pos ? null : at); this.sound.click(f * 2.2, 0.04, 0.2 * k, 'bandpass', 3, 0.05, at === this.me.pos ? null : at); }

  // ---------- Türblätter zeichnen ----------
  zeichne(art) {
    return this.blaetter[art] ??= this.modell('blatt-' + art, () => baueBlatt(this.bauCtx(), art)).map(t => {
      const im = new THREE.InstancedMesh(t.geometry, t.material, MAX_BLATT); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
      im.setColorAt(0, TOENE[0]); im.name = 'Türblätter'; this.scene.add(im); return im;
    });
  }
  tuerenZeichnen() {
    const T = this.T, zahl = {}, cx = this.auge.x, cz = this.auge.z, n = Math.ceil(SICHT / 16); let summe = 0; if (!T) return;
    this.gesehen ??= new Set(); this.gesehen.clear();
    // Zellen von innen nach außen, damit bei sehr vielen Türen die nahen Vorrang haben
    for (let r = 0; r <= n; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r || 1) {
      for (const id of T.zelle(cx + i * 16, cz + j * 16) || []) {
        const t = T.liste[id], bl = BLATT[t.blatt] ? t.blatt : t.typ; zahl[bl] ??= 0; if (this.gesehen.has(id) || Math.hypot(t.x - cx, t.z - cz) > SICHT || summe + t.fluegel > MAX_BLATT) continue; this.gesehen.add(id); summe += t.fluegel;
        const netze = this.zeichne(bl), w = (this.anim.get(id)?.jetzt ?? T.zustand[id]) * TUER_WINKEL, [bw, bh] = BLATT[bl];
        for (let b = 0; b < t.fluegel; b++) {
          const o = T.blatt(t, b, w); _m.compose(_p.set(o.ax, t.y + 0.01, o.az), _q.setFromAxisAngle(OBEN, T.drehung(t, b, w)), _s.set(o.w / bw, (t.h - 0.02) / bh, 1));
          for (const im of netze) { im.setMatrixAt(zahl[bl], _m); im.setColorAt(zahl[bl], TOENE[t.blatt ? 0 : id % TOENE.length]); } zahl[bl]++;
        }
      }
    }
    for (const art in this.blaetter) for (const im of this.blaetter[art]) { im.count = zahl[art] || 0; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  }

  // ---------- jedes Bild ----------
  update(dt, t) {
    const me = this.me, c = this.camera.position;
    for (const [id, a] of this.anim) { a.t += dt; const k = Math.min(1, a.t / a.dauer); a.jetzt = a.von + (a.nach - a.von) * sanft(k); if (k >= 1) this.anim.delete(id); this.schmutzig = true; }
    if (this.schmutzig || this.auge.distanceToSquared(c) > 36) { this.auge.copy(c); this.schmutzig = false; this.tuerenZeichnen(); }
    // Laufrolle über dem Fahrer, Griff der Winde fährt mit
    const s = me.seil; let rolle = false;
    if (s?.rutsche && s.i >= s.haken && s.i < (s.bis ?? 99)) { const r = this.rolle ??= this.stelleRolle(); const f = Math.hypot(me.vel.x, me.vel.z) || 1, vx = me.vel.x / f * 0.34, vz = me.vel.z / f * 0.34; r.position.set(me.pos.x + vx, me.pos.y + SEIL_HANG + me.vel.y / f * 0.34, me.pos.z + vz); // etwas voraus, damit man die Griffe sieht
       r.rotation.y = Math.atan2(s.rutsche.dx, s.rutsche.dz); rolle = true; }
    if (this.rolle) this.rolle.visible = rolle;
    if (s?.winde) { if (s.i === s.haken) s.winde.griffZiel = null, s.winde.griffY = me.pos.y + SEIL_HANG; }
    for (const w of this.world.interaktiv?.winden || []) { if (w.griffZiel != null && w.griffY !== w.griffZiel) w.griffY += Math.max(-8 * dt, Math.min(8 * dt, w.griffZiel - w.griffY)); if (w.griff) w.griff.position.y = Math.min(w.griffY, w.oben[1] - 0.2); }
    // Surren am Seil, eigenes und das anderer in der Nähe
    if ((this.ton -= dt) <= 0) {
      this.ton = 0.09;
      if (s && s.i > 0) this.sound.click(s.winde ? 420 : 900 + s.v * 90, 0.11, s.winde ? 0.16 : 0.05 + s.v * 0.011, 'bandpass', s.winde ? 4 : 1.6);
      for (const r of this.remotes.values()) if (r.alive && r.pose === 'seil') { const k = 1 / (1 + this.sound.dist(r.cur) / 8); if (k > 0.08) { this.sound.click(1600, 0.11, 0.2 * k, 'bandpass', 1.6, 0, r.cur); this.sound.emit('gadget', r.cur, k, r.id); } }
    }
    if (this.leben) this.lebe(dt, t); 
  }
  stelleRolle() { const g = this.stelle(this.modell('rolle', () => baueRolle(this.bauCtx())), 0, 0, 0, 0); this.scene.add(g); return g; }

  // ---------- Rauch und Vögel ----------
  lebe(dt, t) {
    if ((this.rauchT -= dt) <= 0) {
      this.rauchT = 0.28; const c = this.camera.position, P = this.effekte.partikel; P.schatten = 0;
      for (const p of this.schlote || []) if (p.distanceToSquared(c) < 210 * 210) P.setze(p.x, p.y, p.z, 0.15, 1.1, 0.1, 7, 0.32, 2.2, 0.3, -0.02, 0.4, 0.4, 0.4, 0.5, ART.RAUCH, 0, Math.sin(t * 7 + p.x) * 0.4);
    }
    this.voegel(dt);
  }
  /** Schuss oder Glocke: in den Bäumen der Umgebung fliegt ein Schwarm auf. */
  aufscheuchen(at, weit = false) {
    if (!this.leben || this.schwaerme.length >= SCHWAERME || (this.vogelRuhe || 0) > performance.now()) return;
    const c = this.camera.position; if (Math.hypot(at.x - c.x, at.z - c.z) > (weit ? 260 : 130)) return; this.vogelRuhe = performance.now() + 6000;
    const a = Math.random() * 6.283, d = 14 + Math.random() * 22, x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d, y = Math.max(this.boden(x, z), 0) + 5;
    this.schwaerme.push({ x, y, z, a, t: 0, saat: Math.random() * 100, nr: [0, 1, 2].find(n => !this.schwaerme.some(s => s.nr === n)) });
    for (let i = 0; i < 7; i++) this.sound.click(700 + Math.random() * 500, 0.07, 0.1 / (1 + this.sound.dist({ x, y, z }) / 30), 'bandpass', 1, i * 0.08, { x, y, z });
  }
  voegel(dt) {
    if (!this.schwaerme.length) { if (this.vogelNetz) this.vogelNetz.count = 0; return; }
    if (!this.vogelNetz) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.17, 0.2, 0.02, 0.05, 0, 0, -0.16, 0.2, 0.02, 0.05, 0.42, 0, 0.1, 0, 0, -0.16, 0.42, 0, 0.1, 0.24, 0.02, -0.05], 3));
      this.vogelNetz = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x15140f, side: THREE.DoubleSide }), VOEGEL * SCHWAERME * 2); this.vogelNetz.frustumCulled = false; this.vogelNetz.name = 'Vögel'; this.scene.add(this.vogelNetz);
    }
    let n = 0;
    for (const s of this.schwaerme) {
      s.t += dt;
      for (let i = 0; i < VOEGEL; i++) {
        const h = (k) => { const q = Math.sin(s.saat + i * 12.9 + k * 78.2) * 43758.5; return q - Math.floor(q); }, u = Math.max(0, s.t - h(1) * 0.8), a = s.a + (h(2) - 0.5) * 1.1 + u * 0.09 * (h(3) - 0.4), v = 6 + h(4) * 3;
        const x = s.x + (h(5) - 0.5) * 6 + Math.sin(a) * v * u, z = s.z + (h(6) - 0.5) * 6 + Math.cos(a) * v * u, y = s.y + h(7) * 3 + 14 * (1 - Math.exp(-u * 0.35)) + Math.sin(u * 1.7 + i) * 0.5, flug = u > 0 ? Math.sin(u * (17 + h(8) * 5)) * 0.9 + 0.15 : 0;
        for (const seite of [1, -1]) { _q.setFromEuler(_e.set(0, a, flug * seite, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(seite, 1, 1)); this.vogelNetz.setMatrixAt(n++, _m); }
      }
    }
    this.vogelNetz.count = n; this.vogelNetz.instanceMatrix.needsUpdate = true;
    this.schwaerme = this.schwaerme.filter(s => s.t < 11);
  }
}
const POL = [new THREE.Vector3(-0.8, -1, 0.3), new THREE.Vector3(0.8, -1, 0.3)], GRIFF_HOCH = SEIL_HANG - 0.23, _t = new THREE.Vector3();
/** Beide Hände an die Griffstange: Mitte in Weltkoordinaten, ax/az = Richtung der Stange. */
export function greifen(parts, x, y, z, ax, az) {
  parts.torso.updateWorldMatrix(true, false); const rechts = parts.torso.matrixWorld.elements, s = rechts[0] * ax + rechts[2] * az >= 0 ? 1 : -1; // linke Hand an das linke Ende
  for (const [i, arm, fore] of [[0, parts.armL, parts.foreArmL], [1, parts.armR, parts.foreArmR]]) { const u = (i ? 0.16 : -0.16) * s; armIK(arm, fore, parts.torso.worldToLocal(_t.set(x + ax * u, y, z + az * u)), POL[i]); }
}
/** Haltung am Seil: gestreckt hängen, Beine pendeln. Fremde Figuren (wurzel gesetzt) greifen vor sich nach oben, die eigene danach über greifeSelbst(). */
export function poseSeil(parts, posePlayer, t, wurzel = null) {
  posePlayer(parts, 'idle', t); const { legL, legR, shinL, shinR } = parts, w = Math.sin(t * 2.3) * 0.05;
  if (legL) { legL.rotation.x = 0.22 + w; legR.rotation.x = 0.05 - w; shinL.rotation.x = -0.45; shinR.rotation.x = -0.3; }
  if (wurzel) { const y = wurzel.rotation.y, p = wurzel.position; greifen(parts, p.x - Math.sin(y) * 0.2, p.y + GRIFF_HOCH, p.z - Math.cos(y) * 0.2, Math.cos(y), -Math.sin(y)); }
}
