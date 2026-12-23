// Was in den Stadtkarten kaputtgeht: Fensterscheiben, Hydranten, Alarmanlagen geparkter Autos, Obstauslagen, Kioske, Automaten, Wartehäuschen.
// Nur Bild und Ton: Jeder Browser wertet die gemeldeten Schüsse selbst aus, Deckung und Treffer bleiben unverändert. Eine neue Runde stellt alles wieder her.
// Modelle nennen in userData: kaputt (Kürzel des beschädigten Modells), haelt (Treffer bis dahin), scheiben [[x, y, z, halbe Breite, halbe Höhe, 1 = steht entlang z]].
// main.js ruft schuss() je Kugelbahn, treffer() je Einschlag, explosion() je Knall und update() je Bild.
import * as THREE from 'three';
import { AUTOS } from '../buildings/autos.js';
import { raumU, BRUCH_MAX } from '../world/detail.js';
import { inWelt } from '../world/instanzen.js';
import { ART } from './effekte.js';

const SICHT = 60, ALARM = 9, RUHE = 25, WASSER = 14, R = Math.random, sp = (a, b) => a + R() * (b - a); // m: so weit gehen Scheiben zu Bruch; Sekunden
const TEILE = { auslagek: [[0.5, 0.1, 0.04], [0.55, 0.32, 0.04], [0.15, 0.28, 0.06], [0.3, 0.2, 0.1]], kioskk: [[0.6, 0.58, 0.5], [0.12, 0.2, 0.15], [0.3, 0.2, 0.1]] }, BLECH = [[0.5, 0.52, 0.55], [0.6, 0.08, 0.06], [0.1, 0.3, 0.55]]; // Farben der Bruchstücke

/** Zackige Reste im Rahmen einer Scheibe, Einheitsquadrat ±1. */
function zacken() {
  const P = [], z = (n) => { const q = Math.sin(n * 91.7) * 4375.5; return q - Math.floor(q); };
  for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) { const a = -1 + i / 3, b = a + 1 / 3, h = 0.05 + z(s * 9 + i) ** 3 * 0.75, m = a + z(s * 5 + i * 3) / 3; for (const [u, v] of s % 2 ? [[b, -1], [a, -1], [m, -1 + h]] : [[a, -1], [b, -1], [m, -1 + h]]) P.push(...[[u, v], [u, -v], [v, u], [-v, u]][s], 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);

export class Zerstoerung {
  /** ctx: { scene, camera, sound, effekte, get world() } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); this.t = 0; this.alarme = []; this.brunnen = []; this.beschaedigt = []; this.kaputt = new Map();
    this.reste = new THREE.InstancedMesh(zacken(), new THREE.MeshStandardMaterial({ color: 0xb4c6c4, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), BRUCH_MAX);
    this.reste.count = 0; this.reste.frustumCulled = false; this.reste.visible = false; this.scene.add(this.reste); this.neueWelt();
  }
  neueWelt() { this.beschaedigt.length = 0; this.haeuser = (this.world.instanzen || []).filter(o => o.typ.daten.scheiben?.length); this.dinge = (this.world.instanzen || []).filter(o => o.typ.daten.kaputt || o.typ.id === 'hydrant' || this.auto(o)); this.zuruecksetzen(); }
  /** Neue Runde: alles wieder heil. */
  zuruecksetzen() { for (const o of this.beschaedigt) { this.world.instanz?.tausche(o, false); o.treffer = 0; o.alarmAb = 0; } this.beschaedigt.length = this.alarme.length = this.brunnen.length = 0; this.kaputt.clear(); this.scheibe = 0; raumU.uBruchN.value = 0; this.reste.count = 0; this.reste.visible = false; this.rauschen?.gain.setTargetAtTime(0, this.sound.ctx.currentTime, 0.1); }
  auto(o) { return o.typ.id !== 'wrack' && Object.hasOwn(AUTOS, o.typ.id); }
  nah(o, weit) { const c = this.camera.position; return (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < weit * weit; }

  // ---------- Glas ----------
  /** Kugelbahn von a nach b: alle Scheiben auf dem Weg brechen. */
  schuss(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    for (const o of this.haeuser) {
      const D = o.typ.daten, r = D.footprint + 1; if (!this.nah(o, SICHT + r)) continue;
      const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / l2)); if ((a.x + dx * t - o.x) ** 2 + (a.z + dz * t - o.z) ** 2 > r * r) continue;
      D.scheiben.forEach((s, i) => { // Schnitt der Bahn mit der Ebene der Scheibe
        const [x, y, z] = inWelt(o, s[0], s[1], s[2]), laengsZ = (s[5] + o.rot) % 2, k = laengsZ ? (x - a.x) / dx : (z - a.z) / dz; if (!(k > 0 && k < 1)) return;
        if (Math.abs(a.y + dy * k - y) < s[4] && Math.abs(laengsZ ? a.z + dz * k - z : a.x + dx * k - x) < s[3]) this.bruch(o, i, x, y, z, s, laengsZ, laengsZ ? Math.sign(dx) : Math.sign(dz));
      });
    }
  }
  bruch(o, i, x, y, z, s, laengsZ, seite) {
    if (o.typ.daten.kaputt) { if (o.kaputt) return; this.world.instanz.tausche(o, true); this.beschaedigt.push(o); } // eigenes Modell ohne Glas
    else {
      let weg = this.kaputt.get(o); if (weg?.has(i)) return; if (!weg) this.kaputt.set(o, weg = new Set()); weg.add(i);
      const n = this.scheibe++ % BRUCH_MAX, A = raumU.uBruchA.value, B = raumU.uBruchB.value, h = laengsZ ? [0.02, s[4] + 0.01, s[3] + 0.01] : [s[3] + 0.01, s[4] + 0.01, 0.02], alt = this.wer?.[n]; if (alt && this.scheibe > BRUCH_MAX) this.kaputt.get(alt[0])?.delete(alt[1]); (this.wer ||= [])[n] = [o, i]; // die älteste wird wieder heil
      [x, y, z].forEach((v, k) => { A[n * 3 + k] = v - h[k]; B[n * 3 + k] = v + h[k]; }); raumU.uBruchN.value = Math.min(BRUCH_MAX, this.scheibe);
      this.reste.setMatrixAt(n, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(OBEN, laengsZ ? Math.PI / 2 : 0), _s.set(s[3], s[4], 1))); this.reste.count = raumU.uBruchN.value; this.reste.visible = true; this.reste.instanceMatrix.needsUpdate = true;
    }
    this.splitter(x, y, z, laengsZ ? 0 : s[3], s[4], laengsZ ? s[3] : 0, laengsZ ? seite : 0, laengsZ ? 0 : seite); this.klirren({ x, y, z }, 1);
  }
  splitter(x, y, z, hx, hy, hz, vx = 0, vz = 0, n = 26) {
    const P = this.effekte.partikel; P.schatten = 0; for (let i = 0; i < n; i++) { const v = sp(0.2, 2.6), h = sp(0.5, 0.95); P.setze(x + sp(-hx, hx), y + sp(-hy, hy), z + sp(-hz, hz), vx * v + sp(-0.6, 0.6), sp(-0.4, 1.1), vz * v + sp(-0.6, 0.6), sp(0.6, 1.1), sp(0.008, 0.03), 0.008, 0.6, 9.8, h * 0.8, h * 0.95, h, 0.75, ART.SPLITTER, 0.0001, sp(-12, 12)); }
  }
  klirren(at, laut) {
    const S = this.sound, k = laut / (1 + S.dist(at) / 11); if (!S.ctx || k < 0.02) return; S.click(5200, 0.16, 0.5 * k, 'highpass', 0.7, 0, at); S.click(2900, 0.09, 0.4 * k, 'bandpass', 2, 0.01, at);
    for (let i = 0; i < 6; i++) S.click(sp(3200, 7600), 0.05, 0.22 * k * R(), 'bandpass', 14, 0.09 + i * 0.07 + R() * 0.05, at);
  }

  // ---------- Treffer an Dingen ----------
  /** Einschlag aus collision.raycast; h.inst = getroffenes Modell. */
  treffer(h) {
    const o = h.inst, p = h.point; if (!o?.typ) return; if (o.typ.id === 'hydrant') this.fontaene(o); else if (this.auto(o)) { this.alarm(o); if (p.y - o.y > 0.95 && p.y - o.y < o.typ.kol.box.max.y - 0.06) { this.splitter(p.x, p.y, p.z, 0.15, 0.1, 0.15, 0, 0, 12); this.klirren(p, 0.5); } } else if (o.typ.daten.kaputt) this.schaden(o, 1, p);
  }
  schaden(o, n, p) {
    if (o.kaputt) return; const D = o.typ.daten, F = TEILE[D.kaputt] || BLECH; if (!o.treffer) this.beschaedigt.push(o); o.treffer = (o.treffer || 0) + n; const voll = o.treffer >= D.haelt, P = this.effekte.partikel, B = o.typ.kol.box; P.schatten = 0;
    for (let i = 0, z = voll ? 44 : 7; i < z; i++) { const f = F[Math.floor(R() * F.length)], [x, y, q] = voll ? inWelt(o, sp(B.min.x, B.max.x), sp(0.4, Math.min(1.8, B.max.y + 0.4)), sp(B.min.z, B.max.z)) : [p.x, p.y, p.z], k = sp(0.6, 1.2); P.setze(x, y, q, sp(-2.2, 2.2), sp(0.8, 4.2), sp(-2.2, 2.2), sp(0.6, 1.2), sp(0.015, 0.05), 0.012, 0.4, 9.8, f[0] * k, f[1] * k, f[2] * k, 1, i % 3 ? ART.BROCKEN : ART.SPLITTER, i % 3 ? 0 : 0.0001, sp(-12, 12)); }
    if (!voll) return; this.world.instanz.tausche(o, true); const at = { x: o.x, y: o.y + 1, z: o.z }, S = this.sound, k = 1 / (1 + S.dist(at) / 12);
    if (/^getraenke/.test(D.kaputt)) { this.splitter(...inWelt(o, -0.1, 1.2, 0.4), 0.3, 0.6, 0.3); this.klirren(at, 1.2); const [x, y, z] = inWelt(o, 0, 1.1, 0.42); for (let i = 0; i < 14; i++) P.setze(x, y, z, 0, 0, 0, 0.09, 0.1, 0.3, 0, 0, 3, 8, 14, 1, ART.SCHEIN, 0, 0, i * 0.05 + R() * 0.2); }
    for (let i = 0; i < 5; i++) S.click(sp(180, 700), sp(0.08, 0.2), 0.5 * k, 'bandpass', 1.4, i * 0.06 + R() * 0.04, at);
  }
  /** Knall: Scheiben in der Nähe platzen, Autos schlagen Alarm, Stände fallen zusammen. */
  explosion(p, weit = 7) {
    let n = 0; for (const o of this.haeuser) { const r = o.typ.daten.footprint + weit; if (!this.nah(o, SICHT + r) || (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > r * r) continue; o.typ.daten.scheiben.forEach((s, i) => { if (n >= 14) return; const [x, y, z] = inWelt(o, s[0], s[1], s[2]); if (Math.hypot(x - p.x, y - p.y, z - p.z) > weit) return; n++; const q = (s[5] + o.rot) % 2; this.bruch(o, i, x, y, z, s, q, Math.sign(q ? x - p.x : z - p.z) || 1); }); }
    for (const o of this.dinge) { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z); if (d > weit * 3 || !this.nah(o, 160)) continue; if (this.auto(o)) this.alarm(o); else if (d < weit * 0.8) { if (o.typ.id === 'hydrant') this.fontaene(o); else this.schaden(o, 99, p); } }
  }
  alarm(o) { if (this.alarme.length >= 3 || this.t < (o.alarmAb || 0)) return; if (!o.alarmAb) this.beschaedigt.push(o); o.alarmAb = this.t + RUHE; this.alarme.push({ o, t: 0, takt: -1 }); }
  fontaene(o) { const b = this.brunnen.find(b => b.o === o); if (b) { b.t = Math.min(b.t, 1); return; } if (this.brunnen.length >= 4) this.brunnen.shift(); this.brunnen.push({ o, t: 0, w: R() * 6.283, rest: 0 }); const at = { x: o.x, y: o.y + 0.5, z: o.z }, k = 1 / (1 + this.sound.dist(at) / 10); this.sound.click(900, 0.5, 0.7 * k, 'bandpass', 0.8, 0, at); this.sound.beep(420, 0.18, 'triangle', 0.18 * k, 0.6, at); }

  update(dt) {
    this.t += dt; const P = this.effekte.partikel, S = this.sound; let nass = 0;
    for (let i = this.alarme.length - 1; i >= 0; i--) { // Blinker und Hupe im Wechsel
      const A = this.alarme[i], o = A.o, B = o.typ.kol.box; A.t += dt; if (A.t > ALARM) { this.alarme.splice(i, 1); continue; } const n = Math.floor(A.t / 0.36); if (n === A.takt) continue; A.takt = n; const at = { x: o.x, y: o.y + 1, z: o.z }; if (!this.nah(o, 220)) continue; S.beep(n % 2 ? 660 : 880, 0.3, 'square', 0.17 / (1 + S.dist(at) / 11), 1, at); if (n % 2) continue; P.schatten = 0;
      for (const x of [B.min.x + 0.2, B.max.x - 0.2]) for (const z of [B.min.z - 0.03, B.max.z + 0.03]) { const [a, b, c] = inWelt(o, x, 0.72, z); P.setze(a, b, c, 0, 0, 0, 0.34, 0.09, 0.08, 0, 0, 14, 5, 0.4, 1, ART.SCHEIN); P.setze(a, b, c, 0, 0, 0, 0.34, 0.5, 0.45, 0, 0, 1.6, 0.55, 0.05, 1, ART.SCHEIN); }
    }
    for (let i = this.brunnen.length - 1; i >= 0; i--) { // Wassersäule, die zum Ende hin zusammensinkt
      const b = this.brunnen[i], o = b.o; b.t += dt; if (b.t > WASSER) { this.brunnen.splice(i, 1); continue; } const k = Math.min(1, (WASSER - b.t) / 3) * Math.min(1, b.t * 5), d = S.dist(o); nass = Math.max(nass, k / (1 + (d / 9) ** 2)); if (!this.nah(o, 130)) continue; P.schatten = 0;
      for (b.rest += Math.min(dt, 0.1) * 26; b.rest > 1; b.rest--) {
        const y = o.y + 0.62, x = o.x, z = o.z; P.setze(x, y, z, sp(-0.5, 0.5), sp(6.6, 8.2) * k, sp(-0.5, 0.5), 1.5 * k + 0.2, 0.1, 0.55, 0.25, 9.8, 0.68, 0.76, 0.8, 0.7, ART.FONTAENE, 0.09);
        P.setze(x, y - 0.2, z, Math.cos(b.w) * sp(3, 4.4) * k, sp(0.8, 1.7), Math.sin(b.w) * sp(3, 4.4) * k, 0.75, 0.05, 0.26, 0.4, 9.8, 0.68, 0.76, 0.8, 0.55, ART.FONTAENE, 0.08);
        const w = R() * 6.283, v = sp(0.8, 2.6); P.setze(x, y, z, Math.cos(w) * v, sp(4, 7.4) * k, Math.sin(w) * v, sp(1, 1.5), sp(0.01, 0.026), 0.008, 0.3, 9.8, 0.62, 0.7, 0.74, 0.85, ART.TROPFEN, 0.014);
        if (R() < 0.35) P.setze(x + sp(-1.2, 1.2), o.y + 0.02, z + sp(-1.2, 1.2), 0, 1, 0, 0.7, 0.04, sp(0.3, 0.8), 0, 0, 0.55, 0.62, 0.65, 0.4, ART.RING); if (R() < 0.2) P.setze(x + sp(-0.6, 0.6), y + sp(0.3, 2.4), z + sp(-0.6, 0.6), sp(-0.5, 0.5), 0.2, sp(-0.5, 0.5), 1.4, 0.3, 1.2, 0.6, 1.2, 0.7, 0.76, 0.8, 0.14, ART.RAUCH, 0, sp(-0.5, 0.5));
      }
    }
    const a = S.ctx; if (!a || !this.rauschen && !nass) return;
    if (!this.rauschen) { const q = a.createBufferSource(), f = a.createBiquadFilter(), g = this.rauschen = a.createGain(); q.buffer = S.noise; q.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; g.gain.value = 0; q.connect(f).connect(g).connect(S.groups?.world || S.master); q.start(); }
    if (nass !== this.laut) { this.laut = nass; this.rauschen.gain.setTargetAtTime(S.stumm ? 0 : 0.34 * nass, a.currentTime, 0.12); }
  }
}
