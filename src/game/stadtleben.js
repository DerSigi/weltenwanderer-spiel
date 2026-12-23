// Leben in Eisenhafen: drehende Hafenkräne, Möwen, Tauben, Dampf aus Kanaldeckeln, Schornsteinrauch, Leuchtfeuer, bewegte Lichter und Hafengeräusche.
// Nur Optik und Klang im Browser, nichts davon beeinflusst das Spiel. Daten: plan.kraene, plan.dampf, plan.kais (extra-maps/eisenhafen.mjs).
// main.js ruft neueWelt() nach jedem Kartenwechsel und update() je Bild. Alles liegt in festen Puffern.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildKranarm, buildKranlast } from '../buildings/hafen.js';
import { leuchte } from '../buildings/neon.js';
import { ART } from './effekte.js';

const MOEWEN = 26, SCHARREN = 5, TAUBEN = 7, SCHEU = 5.5; // Tauben: Trupps zugleich, Vögel je Trupp, Fluchtabstand in m
const HAKEN = 12, KRANHOEHE = 13.1; // Seillänge am Kran, Drehkranz über dem Kai
const PLATZ = new Set(['bank', 'cafe1', 'cafe2', 'cafe3', 'kiosk', 'wartehaus']), RASTER = 40;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const zahl = (n) => { const q = Math.sin(n * 12.9898) * 43758.5453; return q - Math.floor(q); };

/** Vogelkörper aus wenigen Kegeln und Kugeln, Schnabel nach +z; Farben als Eckfarben. */
function vogel(teile) {
  return mergeGeometries(teile.map(([g, farbe]) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(farbe), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }));
}
const kugel = (rx, ry, rz, x, y, z) => new THREE.SphereGeometry(1, 9, 7).scale(rx, ry, rz).translate(x, y, z);
/** Flügel: zwei Glieder nach +x, hinten spitz zulaufend. */
function fluegel(l, t, innen, aussen) {
  const g = new THREE.BufferGeometry(), a = [[0, 0, t * 0.5], [l * 0.45, 0.03, t * 0.62], [l, 0, -t * 0.2], [l * 0.45, 0.03, -t * 0.42], [0, 0, -t * 0.5]], P = [], C = [], ci = new THREE.Color(innen), ca = new THREE.Color(aussen);
  for (const [i, j, k, c] of [[0, 1, 3, ci], [0, 3, 4, ci], [1, 2, 3, ca]]) for (const q of [i, j, k]) { P.push(...a[q]); C.push(c.r, c.g, c.b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const moeweLeib = () => vogel([[kugel(0.1, 0.095, 0.24, 0, 0, 0), 0xe9e9e4], [kugel(0.068, 0.068, 0.08, 0, 0.045, 0.25), 0xf1f1ec], [new THREE.ConeGeometry(0.02, 0.1, 5).rotateX(Math.PI / 2).translate(0, 0.035, 0.36), 0xd9a02a], [new THREE.ConeGeometry(0.09, 0.2, 4).rotateX(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, -0.28), 0xe4e4de]]);
const taubeLeib = () => vogel([[kugel(0.07, 0.075, 0.13, 0, 0.13, 0), 0x6d737c], [kugel(0.042, 0.05, 0.045, 0, 0.225, 0.1), 0x465a5c], [new THREE.ConeGeometry(0.012, 0.045, 4).rotateX(Math.PI / 2).translate(0, 0.222, 0.16), 0x2f2c2a], [new THREE.ConeGeometry(0.055, 0.16, 4).rotateX(-Math.PI / 2).scale(1, 0.3, 1).translate(0, 0.115, -0.17), 0x4b5058], [new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4).translate(-0.025, 0.035, 0.01), 0xa8543f], [new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4).translate(0.025, 0.035, 0.01), 0xa8543f]]);

export class Stadtleben {
  /** ctx: { scene, camera, me, remotes, sound, effekte, grafik, bauCtx, boden, get world() } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); this.tiere = true; this.uhr = 0; this.horn = 25; this.ruf = 4; this.dampfT = 0; this.trupps = [];
    this.grafik.onStufe(q => { this.tiere = q.gras > 0.3; if (this.moewen && !this.tiere) for (const n of [...this.moewen, ...this.tauben]) n.count = 0; });
    this.neueWelt();
  }
  neueWelt() {
    if (this.gruppe) { this.scene.remove(this.gruppe); this.gruppe = null; } this.strahl = this.moewen = this.tauben = null; this.arme = []; this.trupps.length = 0; this.rauschen?.gain.setTargetAtTime(0, this.sound.ctx.currentTime, 0.3);
    const plan = this.world.plan; this.plan = plan?.kraene ? plan : null; if (!this.plan) return;
    const g = this.gruppe = new THREE.Group(); g.name = 'Stadtleben'; this.scene.add(g);
    // Kräne: ein Ausleger, eine Last, beides je Kran an denselben Netzen
    const arm = buildKranarm(this.bauCtx()), last = buildKranlast(this.bauCtx()), seil = new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, -0.5, 0), stahl = new THREE.MeshStandardMaterial({ color: 0x2e3431, roughness: 0.6 }), S = arm.userData.spitze, E = plan.ebene;
    for (const [x, z, phase] of plan.kraene) {
      const a = new THREE.Group(), l = new THREE.Group(); for (const [von, nach] of [[arm, a], [last, l]]) for (const o of von.children) if (o.visible) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = m.receiveShadow = true; nach.add(m); }
      const s = new THREE.Mesh(seil, stahl); s.position.set(S[0], S[1], S[2]); l.position.set(S[0], S[1], S[2]); a.position.set(x, E + KRANHOEHE, z); a.add(s, l); g.add(a); this.arme.push({ a, l, s, phase, y: S[1] });
    }
    // Leuchtfeuer: zwei gegenläufige Lichtkegel
    const turm = plan.objekte.find(o => o.typ === 'leuchtturm');
    if (turm) {
      const kegel = new THREE.CylinderGeometry(0.35, 4.2, 70, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 35), stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vL; varying vec3 vN,vB; void main(){ vL=position.z/70.; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vB=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float vL; varying vec3 vN,vB; void main(){ float r=abs(dot(normalize(vN),normalize(vB))); gl_FragColor=vec4(vec3(1.,.86,.6)*.5*pow(1.-vL,1.6)*smoothstep(0.,.8,r),1.); }' });
      this.strahl = new THREE.Group(); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(kegel, stoff); m.rotation.y = r; this.strahl.add(m); } const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.4, 4.6) })); this.strahl.add(lampe); this.strahl.position.set(turm.x, (turm.y ?? E) + 16.6, turm.z); g.add(this.strahl);
    }
    // Vögel
    const f = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), netz = (geo, n) => { const m = new THREE.InstancedMesh(geo, f, n); m.frustumCulled = false; m.count = 0; m.castShadow = false; m.receiveShadow = true; g.add(m); return m; };
    this.moewen = [netz(moeweLeib(), MOEWEN), netz(fluegel(0.62, 0.17, 0xc9ced1, 0x5b6063), MOEWEN * 2)]; this.tauben = [netz(taubeLeib(), SCHARREN * TAUBEN), netz(fluegel(0.24, 0.13, 0x7a808a, 0x4a4f57), SCHARREN * TAUBEN * 2)];
    const schiff = plan.objekte.find(o => o.typ === 'frachter'), K = plan.kais[0]; this.kaiX = K.x - K.w / 2; this.schiff = schiff && { x: schiff.x, y: 18, z: schiff.z - 38.3 };
    this.kreise = [schiff && [schiff.x, 26, schiff.z], [this.kaiX - 12, 13, -298], turm && [turm.x, 22, turm.z], [K.x, 21, -30], [this.kaiX - 25, 12, 230], [K.x + 20, 24, 330]].filter(Boolean);
    this.plaetze = new Map(); for (const o of plan.objekte) if (PLATZ.has(o.typ)) { const k = Math.floor(o.x / RASTER) * 1000 + Math.floor(o.z / RASTER); if (!this.plaetze.has(k)) this.plaetze.set(k, []); this.plaetze.get(k).push(o); }
  }

  update(dt, t) {
    if (!this.plan) return; leuchte(t); const c = this.camera.position, amHafen = Math.max(0, 1 - Math.max(0, c.x - this.kaiX - 55) / 90);
    if (this.gruppe && c.x < 150) for (const k of this.arme) { k.a.rotation.y = -Math.PI / 2 + Math.sin(t * 0.045 + k.phase) * 1.15; const l = HAKEN + Math.sin(t * 0.11 + k.phase * 2) * 3; k.s.scale.y = l; k.l.position.y = k.y - l; k.l.rotation.y = Math.sin(t * 0.21 + k.phase) * 0.35; }
    if (this.strahl) this.strahl.rotation.y = t * 0.7;
    if (this.tiere) { this.fliege(t, c); this.scharre(dt, t, c); }
    this.dampf(dt, t, c); this.klinge(dt, c, amHafen);
  }

  // ---------- Vögel ----------
  setze(netze, i, x, y, z, gier, neigung, rollen, schlag, k = 1) {
    _e.set(neigung, gier, rollen); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(k)); _m.toArray(netze[0].instanceMatrix.array, i * 16);
    for (const s of [0, 1]) { FLUEGEL.makeRotationZ(schlag); if (s) FLUEGEL.premultiply(SPIEGEL); FLUEGEL.premultiply(_m); FLUEGEL.toArray(netze[1].instanceMatrix.array, (i * 2 + s) * 16); }
  }
  zeige(netze, n) { netze[0].count = n; netze[1].count = n * 2; for (const m of netze) if (n) m.instanceMatrix.needsUpdate = true; }
  /** Möwen kreisen über festen Orten am Wasser; meist segeln sie, ab und zu schlagen sie mit den Flügeln. */
  fliege(t, c) {
    let n = 0; if (c.x < this.kaiX + 420) for (let i = 0; i < MOEWEN; i++) {
      const [kx, ky, kz] = this.kreise[i % this.kreise.length], R = 9 + zahl(i) * 24, w = (0.16 + zahl(i + 50) * 0.12) * (i % 3 ? 1 : -1), a = t * w + zahl(i + 90) * 6.28, x = kx + Math.cos(a) * R + Math.sin(t * 0.05 + i) * 12, z = kz + Math.sin(a) * R * 1.4 + Math.cos(t * 0.04 + i * 2) * 14, y = ky + zahl(i + 7) * 10 + Math.sin(t * 0.3 + i) * 1.6;
      if ((x - c.x) ** 2 + (z - c.z) ** 2 > 260 * 260) continue; const segelt = Math.sin(t * 0.5 + i * 2.4) > -0.25;
      this.setze(this.moewen, n++, x, y, z, Math.atan2(-Math.sin(a) * w, Math.cos(a) * 1.4 * w), 0, -Math.sign(w) * 0.32, segelt ? 0.12 + Math.sin(t * 1.3 + i) * 0.05 : Math.sin(t * 9 + i) * 0.6 + 0.1, 1.15);
    }
    this.zeige(this.moewen, n);
  }
  /** Taubentrupps an Bänken und Cafés nahe der Kamera: picken, laufen, fliegen bei Annäherung oder Schüssen auf und kommen später zurück. */
  scharre(dt, t, c) {
    if ((this.suche = (this.suche || 0) - dt) <= 0) { this.suche = 1.1; this.trupps = this.trupps.filter(p => Math.hypot(p.x - c.x, p.z - c.z) < 75);
      const i0 = Math.floor(c.x / RASTER), j0 = Math.floor(c.z / RASTER); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const o of this.plaetze.get(i * 1000 + j) || []) { if (this.trupps.length >= SCHARREN) break; const s = zahl(o.x * 0.71 + o.z * 1.37), d = Math.hypot(o.x - c.x, o.z - c.z); if (s > 0.5 || d > 55 || d < 14 || this.trupps.some(p => p.o === o)) continue; const r = o.rot * Math.PI / 2, v = o.typ.startsWith('cafe') ? 1.9 : 1.6; this.trupps.push({ o, x: o.x + Math.sin(r) * v, z: o.z + Math.cos(r) * v, y: (o.y ?? this.boden(o.x, o.z)), saat: s * 100, weg: -1 }); } }
    let n = 0; const p = this.me.pos;
    for (const T of this.trupps) {
      if (T.weg < 0) { let nah = this.me.alive && Math.hypot(p.x - T.x, p.z - T.z) < SCHEU && Math.abs(p.y - T.y) < 4; if (!nah) for (const r of this.remotes.values()) if (r.alive && r.cur && Math.hypot(r.cur.x - T.x, r.cur.z - T.z) < SCHEU) { nah = true; break; } if (nah) this.auf(T); }
      else if ((T.weg += dt) > 34) T.weg = -1;
      for (let i = 0; i < TAUBEN; i++) {
        const q = (k) => zahl(T.saat + i * 7.13 + k * 3.7), takt = t * 0.22 + q(1) * 9, e = Math.floor(takt), u = Math.min(1, (takt - e) * 2.6), ort = (k, s) => (zahl(T.saat + i * 5.1 + k * 1.7 + s) - 0.5) * 2.6, x0 = ort(e, 0), z0 = ort(e, 40), x1 = ort(e + 1, 0), z1 = ort(e + 1, 40), laeuft = u < 1;
        let x = T.x + x0 + (x1 - x0) * u, z = T.z + z0 + (z1 - z0) * u, y = T.y, gier = Math.atan2(x1 - x0, z1 - z0), neig = laeuft ? Math.abs(Math.sin(t * 11 + i)) * 0.07 : Math.max(0, Math.sin(t * 5 + i * 2)) * 0.75, schlag = -1.35, k = 1;
        if (T.weg >= 0) { const f = Math.max(0, T.weg - q(2) * 0.35), rueck = Math.max(0, T.weg - 31), a = T.flucht + (q(3) - 0.5) * 1.3; if (rueck > 0) { const w = 1 - rueck / 3; x += Math.sin(a) * w * 14; z += Math.cos(a) * w * 14; y += w * w * 9; gier = a + Math.PI; neig = 0.2; schlag = Math.sin(t * 28 + i) * 0.9; } else { x += Math.sin(a) * f * 7; z += Math.cos(a) * f * 7; y += 13 * (1 - Math.exp(-f * 0.6)); gier = a; neig = -0.35; schlag = Math.sin(t * 34 + i) * 1; if (f > 5) k = 0; } }
        if (k) this.setze(this.tauben, n++, x, y + (T.weg >= 0 ? 0 : 0.003), z, gier, neig, 0, schlag, 1.05);
      }
    }
    this.zeige(this.tauben, n);
  }
  auf(T, von = this.me.pos) { T.weg = 0; T.flucht = Math.atan2(T.x - von.x, T.z - von.z); for (let i = 0; i < 8; i++) this.sound.click(620 + Math.random() * 600, 0.06, 0.16 / (1 + this.sound.dist(T) / 12), 'bandpass', 1.1, i * 0.055 + Math.random() * 0.03, T); }
  /** Schuss oder Explosion: Trupps in der Umgebung fliegen auf. */
  knall(at) { for (const T of this.trupps) if (T.weg < 0 && Math.hypot(at.x - T.x, at.z - T.z) < 45) this.auf(T, at); }

  // ---------- Dampf und Rauch ----------
  dampf(dt, t, c) {
    if ((this.dampfT -= dt) > 0) return; this.dampfT = 0.13; const P = this.effekte.partikel, y = this.plan.ebene; P.schatten = 0;
    for (const [x, z] of this.plan.dampf) { const d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d > 95 * 95) continue; const stoss = 0.6 + 0.4 * Math.sin(t * 0.8 + x); P.setze(x + (Math.random() - 0.5) * 0.4, y + 0.05, z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.2, 0.8 + stoss * 0.7, (Math.random() - 0.5) * 0.2, 2.6 + Math.random(), 0.16, 1.1, 0.5, -0.05, 0.86, 0.88, 0.9, 0.16 + 0.12 * stoss, ART.RAUCH, 0, Math.random() - 0.5); }
    if (this.schiff && (this.rauchT = !this.rauchT)) { const s = this.schiff; if ((s.x - c.x) ** 2 + (s.z - c.z) ** 2 < 300 * 300) P.setze(s.x, s.y + 1.3, s.z, 0.2, 1.7, 0.1, 6, 0.7, 3.4, 0.3, -0.02, 0.3, 0.3, 0.31, 0.4, ART.RAUCH, 0, Math.sin(t * 5) * 0.3); }
  }

  // ---------- Klang ----------
  klinge(dt, c, nah) {
    const S = this.sound, a = S.ctx; if (!a || S.stumm) { this.rauschen?.gain.setTargetAtTime(0, a.currentTime, 0.2); return; }
    if (!this.rauschen) { // Wasser am Kai: tiefes Rauschen, das langsam an- und abschwillt
      const q = a.createBufferSource(), f = a.createBiquadFilter(), g = this.rauschen = a.createGain(), w = a.createGain(), o = a.createOscillator(), og = a.createGain(); q.buffer = S.noise; q.loop = true; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0; w.gain.value = 0.6; o.frequency.value = 0.19; og.gain.value = 0.38; o.connect(og).connect(w.gain); q.connect(f).connect(w).connect(g).connect(S.groups.world); q.start(); o.start();
    }
    if ((this.uhr -= dt) <= 0) { this.uhr = 0.4; const kante = Math.abs(c.x - this.kaiX) + Math.max(0, c.y - 8) * 1.5; this.rauschen.gain.setTargetAtTime(nah > 0 ? 0.11 / (1 + (kante / 22) ** 2) : 0, a.currentTime, 0.5); }
    if (nah > 0 && (this.ruf -= dt) <= 0) { this.ruf = 2.5 + Math.random() * 9; if (this.tiere) this.moewenruf(this.kreise[Math.floor(Math.random() * this.kreise.length)]); }
    if ((this.horn -= dt) <= 0) { this.horn = 75 + Math.random() * 90; if (this.schiff && c.x < 100) this.schiffshorn(this.schiff); }
  }
  moewenruf([x, y, z]) {
    const at = { x, y, z }, k = 0.5 / (1 + this.sound.dist(at) / 35); if (k < 0.03) return; const n = 2 + Math.floor(Math.random() * 4), f = 1150 + Math.random() * 300, S = this.sound, a = S.ctx, aus = S.out(at, n * 0.3 + 0.5);
    for (let i = 0; i < n; i++) { const t = a.currentTime + i * (0.24 + Math.random() * 0.05), o = a.createOscillator(), b = a.createBiquadFilter(), g = a.createGain(), d = i ? 0.2 : 0.34; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + d * 0.3); o.frequency.exponentialRampToValueAtTime(f * 0.72, t + d); b.type = 'bandpass'; b.frequency.value = 2300; b.Q.value = 2.2; S.env(g, t, 0.03, d, 0.16 * k); o.connect(b).connect(g).connect(aus); o.start(t); o.stop(t + d + 0.05); }
  }
  schiffshorn(at) {
    const S = this.sound, k = 1 / (1 + S.dist(at) / 160), a = S.ctx, aus = S.out(at, 6);
    for (const [von, l] of [[0, 2.4], [2.9, 1.5]]) for (const [f, v] of [[87, 1], [110.5, 0.8], [174.6, 0.3]]) { const t = a.currentTime + von, o = a.createOscillator(), b = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f, t + 0.25); b.type = 'lowpass'; b.frequency.value = 420 + 500 * k; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * v * k, t + 0.22); g.gain.setValueAtTime(0.16 * v * k, t + l - 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + l); o.connect(b).connect(g).connect(aus); o.start(t); o.stop(t + l + 0.05); }
  }
}
const FLUEGEL = new THREE.Matrix4(), SPIEGEL = new THREE.Matrix4().makeScale(-1, 1, 1);
