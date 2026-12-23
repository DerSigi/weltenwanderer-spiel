// Lichtschalter, Getränkeautomaten und Radios im Browser: Hinweis und Taste, dunkle Räume, fallende Dosen, Musik. Zustände: world/geraete.js.
// Die Musik ist selbst geschrieben und folgt der Serverzeit: alle hören dieselbe Stelle. main.js ruft fokus(), onNet(), stand() und update().
import * as THREE from 'three';
import { REICHWEITE, SENDER } from '../world/geraete.js';
import { raumU, RAUM_MAX } from '../world/detail.js';
import { inWelt } from '../world/instanzen.js';
import { einfarbig } from '../buildings/neon.js';

const HOERWEITE = 38, DOSEN = 5, LIEGT = 14, SKALE = [0xff5fb8, 0x4fd2ff, 0xffb347]; // m, Stück, Sekunden; Farbe der Skala je Sender
const ton = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI-Nummer → Hz
/** Sender: takt = Sekunden je Schritt; spiele(i, klang) legt die Töne des Schritts i an. klang(Hz, Dauer, Art, Lautstärke), schlag(Hz, Dauer, Lautstärke, Filter). */
const STUECKE = [
  { takt: 0.22, spiele(i, T, S) { const A = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]][(i >> 4) % 4], n = i % 16; if (n % 4 === 0) T(ton(A[0] - 12), 0.75, 'triangle', 0.8); T(ton(A[[0, 2, 1, 3, 2, 1, 3, 2][n % 8]] + (n > 11 ? 12 : 0)), 0.42, 'sine', 0.42); if (n % 8 === 4) S(1900, 0.13, 0.3, 'bandpass'); if (n % 2) S(7000, 0.03, 0.12, 'highpass'); } }, // langsam und verträumt
  { takt: 0.26, spiele(i, T, S) { const A = [[48, 64, 67], [43, 62, 67], [45, 60, 64], [41, 60, 65]][Math.floor(i / 6) % 4], n = i % 6, M = [72, 0, 76, 74, 72, 67, 71, 0, 74, 72, 71, 67, 69, 0, 72, 71, 69, 64, 65, 0, 69, 72, 71, 74][i % 24]; if (n % 3 === 0) T(ton(A[0]), 0.4, 'triangle', 0.8); else for (const a of [A[1], A[2]]) T(ton(a), 0.15, 'sawtooth', 0.12); if (M) for (const v of [1, 1.006]) T(ton(M) * v, 0.34, 'sawtooth', 0.15); } }, // Hafenwalzer mit Akkordeon
  { takt: 0.125, spiele(i, T, S) { const n = i % 16, B = [45, 45, 41, 43][(i >> 4) % 4]; if (n % 4 === 0) { T(62, 0.16, 'sine', 1.3); S(140, 0.09, 0.6, 'lowpass'); } if (n % 4 === 2) S(8000, 0.06, 0.26, 'highpass'); if (n % 8 === 4) S(1700, 0.11, 0.4, 'bandpass'); if (n % 4) T(ton(B - 12 + (n % 3 === 2 ? 12 : 0)), 0.11, 'square', 0.3); if ([0, 3, 6, 10, 12].includes(n)) for (const a of [12, 15, 19]) T(ton(B + a + 12), 0.12, 'square', 0.09); } }, // Tanzmusik
];
const _r = new THREE.Vector3();

export class GeraeteClient {
  /** ctx: { scene, camera, me, sound, col, jetzt (Serverzeit in ms), get net(), get world() } */
  constructor(ctx) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); this.dosen = []; this.skalen = []; this.schritte = new Map(); const g = new THREE.CylinderGeometry(0.033, 0.033, 0.122, 14), f = [0xb8352a, 0x2f6fae, 0xc98f22, 0x3f8a4c, 0xaab2b4].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.65 })), s = new THREE.PlaneGeometry(0.11, 0.055);
    for (let i = 0; i < DOSEN; i++) { const m = new THREE.Mesh(g, f[i]); m.castShadow = true; m.visible = false; this.scene.add(m); this.dosen.push({ m, t: 1e9 }); }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(s, einfarbig(THREE, SKALE[0], 2.4)); m.visible = false; this.scene.add(m); this.skalen.push(m); } this.neueWelt();
  }
  get G() { return this.world.geraete; }
  neueWelt() { for (const d of this.dosen) { d.t = 1e9; d.m.visible = false; } this.stand(); }
  /** Beitritt oder neue Runde: Zustände vom Server. */
  stand(liste = []) { this.G?.zuruecksetzen(); for (const [id, n] of liste || []) this.G?.setze(id, n); this.schritte.clear(); this.lichter(); }
  /** Räume ohne Licht an die Materialien melden. */
  lichter() { const l = this.G?.dunkel || [], A = raumU.uDunkelA.value, B = raumU.uDunkelB.value; raumU.uDunkelN.value = Math.min(RAUM_MAX, l.length); l.slice(0, RAUM_MAX).forEach((id, i) => { const g = this.G.liste[id], a = inWelt(g.inst, ...g.box.slice(0, 3)), b = inWelt(g.inst, ...g.box.slice(3)); for (let k = 0; k < 3; k++) { A[i * 3 + k] = Math.min(a[k], b[k]); B[i * 3 + k] = Math.max(a[k], b[k]); } }); }

  /** Wie InteraktivClient.fokus. Gezielt wird mit dem Blick, damit Schalter und Tür nebeneinander bedienbar bleiben. */
  fokus(blick, ort) {
    const G = this.G, me = this.me, p = me.pos; if (!G || !me.alive || me.down || me.air || me.seil || me.mantle || me.swimming || me.fly || me.sitz) return null; const c = this.camera.position; let best = -1, wert = 1;
    G.um(p.x, p.z, (id, g) => { if (G.abstand(id, p.x, p.y, p.z) > REICHWEITE) return; _r.set(g.x - c.x, g.y - c.y, g.z - c.z); const l = _r.dot(blick); if (l < 0) return; const q = Math.sqrt(Math.max(0, _r.lengthSq() - l * l)) / (g.art === 'licht' ? 0.26 : ort ? 0.3 : 0.62); if (q < wert) { wert = q; best = id; } });
    if (best < 0) return null; const g = G.liste[best]; if (g.art === 'automat' && g.inst.kaputt) return null;
    _r.set(g.x - c.x, g.y - c.y, g.z - c.z); const weit = _r.length(), h = this.col.raycast(c, _r.divideScalar(weit), weit); if (h && h.distance < weit - 0.35) return null; // hinter einer Wand
    const n = G.naechster(best), text = g.art === 'licht' ? `<b>Licht</b> ${n ? 'ausschalten' : 'einschalten'}` : g.art === 'automat' ? '<b>Getränk</b> ziehen' : n ? `<b>Radio</b> ${n > 1 ? 'umschalten' : 'einschalten'} <small>${SENDER[n - 1]}</small>` : '<b>Radio</b> ausschalten';
    return { type: 'welt', d: 0.5, x: g.x, z: g.z, text, tu: () => this.net.send({ t: 'nutze', was: 'ding', id: best }) };
  }
  onNet(m) {
    if (m.t !== 'ding') return false; const G = this.G, g = G?.liste[m.id]; if (!g) return true; G.setze(m.id, m.n); const S = this.sound, k = 1 / (1 + S.dist(g) / 6);
    if (g.art === 'licht') { this.lichter(); S.click(m.n ? 1500 : 2100, 0.03, 0.5 * k, 'bandpass', 2, 0, g); S.click(320, 0.04, 0.3 * k, 'lowpass', 1, 0.012, g); }
    if (g.art === 'radio') { this.schritte.delete(m.id); S.click(1300, 0.04, 0.4 * k, 'bandpass', 2, 0, g); if (m.n) for (let i = 0; i < 4; i++) S.click(1200 + i * 700, 0.09, 0.22 * k, 'bandpass', 3, 0.05 + i * 0.06, g); }
    if (g.art === 'automat') { S.beep(1240, 0.08, 'sine', 0.12 * k, 1, g); S.click(300, 0.3, 0.3 * k, 'bandpass', 3, 0.15, g); for (const [t, v] of [[0.5, 0.8], [0.6, 0.5], [0.68, 0.25]]) S.click(620, 0.07, v * k, 'bandpass', 1.8, t, g); if (g.inst.typ.daten.geraete.length === 1 && !g.inst.kaputt) this.dose(g); }
    return true;
  }
  /** Eine Dose fällt aus dem Fach und rollt über den Gehweg. */
  dose(g) { const d = this.dosen.reduce((a, b) => a.t > b.t ? a : b), [sx, sz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][g.rot]; Object.assign(d, { t: -0.55, x: g.x - sz * 0.1, y: g.y - 1.2, z: g.z + sx * 0.1, sx, sz, weit: 0.5 + Math.random() * 0.5, dreh: (Math.random() - 0.5) * 0.7 }); d.m.rotation.order = 'YXZ'; }

  update(dt) {
    for (const d of this.dosen) { if (d.t > LIEGT) { d.m.visible = false; continue; } d.t += dt; d.m.visible = d.t > 0; if (d.t < 0) continue; const f = Math.min(1, d.t / 0.25), r = d.t > 0.25 ? 1 - Math.exp(-(d.t - 0.25) * 2.2) : 0, w = 0.05 + f * 0.16 + r * d.weit; d.m.position.set(d.x + d.sx * w, d.y + 0.034 + 0.24 * (1 - f * f), d.z + d.sz * w); d.m.rotation.set(w / 0.033, Math.atan2(d.sx, d.sz) + d.dreh * r, Math.PI / 2); }
    let s = 0; if (this.G?.radios.size) for (const [id, n] of this.G.radios) {
      const g = this.G.liste[id], d = this.sound.dist(g); if (d > HOERWEITE || s >= this.skalen.length) continue; const m = this.skalen[s++], [sx, sz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][g.rot]; m.material = einfarbig(THREE, SKALE[n - 1], 2.4); m.position.set(g.x + sz * 0.13 - sx * 0.022, g.y + 0.055, g.z - sx * 0.13 - sz * 0.022); m.rotation.y = g.rot * Math.PI / 2; m.visible = true;
      const M = STUECKE[n - 1], i = Math.floor(this.jetzt() / 1000 / M.takt); if (this.schritte.get(id) === i || s > 2) continue; this.schritte.set(id, i); const k = 0.2 / (1 + (d / 7) ** 2), S = this.sound; if (k > 0.004) M.spiele(i % 960, (hz, l, art, v) => S.beep(hz, l, art, v * k, 1, g), (hz, l, v, art) => S.click(hz, l, v * k, art, 0.9, 0, g));
    }
    for (; s < this.skalen.length; s++) this.skalen[s].visible = false;
  }
}
