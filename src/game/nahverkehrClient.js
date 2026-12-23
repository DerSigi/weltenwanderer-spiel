// Nahverkehr im Browser: zeichnet Hochbahn, Fähre und Aufzüge, nimmt mit, wer darauf steht, bedient Aufzüge, malt die Anzeigen und macht Geräusche.
// Lage und Kollision rechnet world/nahverkehr.js aus der Serverzeit. main.js ruft schritt() vor der Bewegung und update() beim Zeichnen.
import * as THREE from 'three';
import { ABFAHRT } from '../buildings/hallen.js';
import { VERKEHR, buildTuerblatt, buildTafel, buildBahnsteiglicht } from '../buildings/nahverkehr.js';

const NAH = { bahn: 95, faehre: 80, aufzug: 45 }, WEIT = { bahn: 900, faehre: 900, aufzug: 420 }, KOERPER = 0.34; // m: volle Einzelheiten, Sichtweite; Radius der Spielfigur
const AMBER = '#ffb52e', GRUEN = '#6dff8c';
const uhrzeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class NahverkehrClient {
  /** ctx: { scene, camera, me, remotes, sound, col, effekte, bauCtx, jetzt (Serverzeit in ms), get net(), get world() } */
  constructor(ctx) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(ctx)); this.vorlagen = new Map(); this.stell = null; this.mit = null; this.tafelT = 0; this.neueWelt(); }
  get V() { return this.world.verkehr; }

  // ---------- Aufbau ----------
  vorlage(key, bau) { let v = this.vorlagen.get(key); if (!v) this.vorlagen.set(key, v = bau()); return v; }
  kopie(v, schatten) { const g = new THREE.Group(); for (const o of v.children) if (o.isMesh && o.visible) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = schatten && o.name !== 'Glas' && !o.userData.optik; m.receiveShadow = true; m.renderOrder = o.renderOrder; g.add(m); } return g; }
  schild(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t, g: c.getContext('2d'), text: null, m: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 2.1 }) }; }
  neueWelt() {
    if (this.gruppe) { this.scene.remove(this.gruppe); for (const s of [...this.bilder.map(b => b.schild), ...this.tafeln.flatMap(t => [t.schild, t.name])]) if (s) { s.t.dispose(); s.m.dispose(); } }
    this.gruppe = null; this.bilder = []; this.tafeln = []; this.mit = null; this.zeit = 0; this.laut(0, 0, 0); const V = this.V; if (!V) return;
    V.uhr = () => this.zeit || this.jetzt(); const G = this.gruppe = new THREE.Group(); G.name = 'Nahverkehr'; this.scene.add(G);
    for (const K of V.koerper) {
      const D = K.daten, bau = (stufe) => VERKEHR[K.art].rumpf({ ...this.bauCtx(), stufe }), nah = this.kopie(this.vorlage(K.art + 0, () => bau(0)), true), fern = this.kopie(this.vorlage(K.art + 2, () => bau(2)), false), B = { K, nah, fern, tueren: [], fest: [], schild: null };
      const blaetter = (liste, name, ziel, seite) => { for (const r of [-1, 1]) { const l = liste.filter(t => t.seite === seite).flatMap(t => t.blaetter).filter(b => Math.sign(b[6] + b[7]) === r); if (!l.length) continue; const g = this.kopie(this.vorlage(name + seite + r, () => buildTuerblatt(this.bauCtx(), l.map(b => b.slice(0, 6)), D.blatt)), true); ziel.push({ g, seite, dx: l[0][6], dz: l[0][7] }); } };
      for (const s of ['a', 'b']) blaetter(D.tueren, K.art, B.tueren, s); for (const t of B.tueren) nah.add(t.g);
      if (K.art === 'aufzug') for (const [s, h] of [['a', 0], ['b', K.plan.hub]]) { const l = []; blaetter(D.schacht, 'schacht', l, s); const g = new THREE.Group(); g.position.set(K.o.x, K.basis.y + h, K.o.z); g.rotation.y = K.rot * Math.PI / 2; for (const t of l) g.add(t.g); G.add(g); B.fest.push({ g, l }); }
      if (D.anzeigen.length) { const s = B.schild = this.schild(512, 72); for (const [x, y, z, b, h, ry] of D.anzeigen) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h).rotateY(ry).translate(x, y, z), s.m); nah.add(m); } }
      for (const g of [nah, fern]) { g.rotation.y = K.rot * Math.PI / 2; g.visible = false; G.add(g); } this.bilder.push(B);
    }
    // Anzeigetafeln an den Bahnsteigen: je Bahnhof ein Bild auf vier Tafeln
    const bahn = V.koerper.filter(K => K.art === 'bahn'); if (!bahn.length) return; const P = bahn[0].plan, mitte = bahn.reduce((s, K) => s + K.o.x, 0) / bahn.length, tafel = this.vorlage('tafel', () => buildTafel(this.bauCtx()));
    P.halte.forEach((z, i) => { const s = this.schild(512, 118), g = new THREE.Group(); for (const x of [-5.7, 5.7]) for (const q of [-9, 9]) { const k = this.kopie(tafel, false); for (const r of [0, Math.PI]) k.add(new THREE.Mesh(this.vorlage('bild' + r, () => new THREE.PlaneGeometry(2.5, 0.54).rotateY(r).translate(0, 0, r ? -0.075 : 0.075)), s.m)); k.position.set(mitte + x, P.y + 0.95 + 2.25, z + q); g.add(k); }
      const n = this.schild(512, 72), l = this.kopie(this.vorlage('licht', () => buildBahnsteiglicht(this.bauCtx())), false); this.male(n, [[P.namen[i], '', '#e8f4ff']]); n.m.emissiveIntensity = 1.3; l.position.set(mitte, P.y + 0.95, z); // Leuchtröhren und Namensschilder
      for (const s of [-1, 1]) for (const q of [-14.5, 0, 14.5]) l.add(new THREE.Mesh(this.vorlage('name' + s + q, () => new THREE.PlaneGeometry(3.4, 0.48).rotateY(-s * Math.PI / 2).translate(s * 6.66, 2.2, q)), n.m)); g.add(l);
      g.visible = false; G.add(g); this.tafeln.push({ name: n, g, i, z, x: mitte, schild: s, zuege: bahn }); });
    // Große Abfahrtstafel in der Bahnhofshalle: dasselbe Bild wie am Bahnsteig daneben
    for (const h of this.world.instanzen.filter(o => o.typ.id === 'bahnhofshalle')) { const T = this.tafeln.reduce((a, b) => Math.abs(b.z - h.z) < Math.abs(a.z - h.z) ? b : a), m = new THREE.Mesh(this.vorlage('abfahrt', () => new THREE.PlaneGeometry(7.4, 1.7).rotateY(-Math.PI / 2)), T.schild.m); m.position.set(h.x + ABFAHRT[0] - 0.13, h.y + ABFAHRT[1], h.z + ABFAHRT[2]); T.g.add(m); }
  }

  // ---------- Mitfahren ----------
  /** Vor der Bewegung: alle Körper auf die Zeit dieses Bildes stellen und mitnehmen, wer darauf steht. */
  schritt() {
    const V = this.V; if (!V) return; const real = performance.now(), dt = Math.min(1000, real - (this.real ?? real)), soll = this.jetzt(); this.real = real;
    if (this.stell != null) this.zeit = this.stell; else { this.zeit += dt; const d = soll - this.zeit; this.zeit = Math.abs(d) > 400 ? soll : this.zeit + d * Math.min(1, dt * 0.0015); } // gleitet der Serveruhr nach, damit Schwankungen der Leitung nicht ruckeln
    const me = this.me, p = me.pos, frei = me.alive && !me.sitz && !me.seil && !me.fly && (!me.air), mit = frei ? V.traegt(p.x, p.y, p.z) : null;
    if (mit !== this.mit && frei) { if (this.mit && this.mit.art !== 'aufzug') me.vel.z += this.mit.v; if (mit && mit.art !== 'aufzug') me.vel.z -= mit.v; } // Schwung beim Ab- und Aufspringen
    this.mit = mit; for (const K of V.koerper) { K.vor.y = K.o.y; K.vor.z = K.o.z; } V.setze(this.zeit);
    for (const K of V.koerper) {
      K.dy = K.o.y - K.vor.y; K.dz = K.o.z - K.vor.z; if (!K.dy && !K.dz || Math.abs(K.dy) + Math.abs(K.dz) > 30) { K.dy = K.dz = 0; continue; }
      if (K === mit) { p.y += K.dy; p.z += K.dz; if (me.mantle) for (const q of [me.mantle.from, me.mantle.to]) { q.y += K.dy; q.z += K.dz; } } else if (frei) this.schiebe(K, p);
      for (const r of this.remotes.values()) if (r.mit === K && r.alive) { r.cur.y += K.dy; r.cur.z += K.dz; r.tgt.y += K.dy; r.tgt.z += K.dz; }
    }
  }
  /** Wer im Weg steht, wird vor dem Bug hergeschoben. Bei wenigen Bildern je Sekunde spränge der Rumpf sonst über ihn hinweg. */
  schiebe(K, p) {
    const [hx, hz] = K.daten.halb, D = K.daten, x = Math.abs(p.x - K.o.x); if (x > hx + KOERPER) return;
    if (K.art === 'aufzug') { if (Math.abs(p.z - K.o.z) < hz && K.dy < 0 && p.y < K.o.y + D.boden && p.y + 1.8 > K.o.y) p.y = K.o.y + D.boden + 0.02; return; }
    const v = p.y - K.o.y; if (v > D.dach - 0.1 || v < -2 || x > hx - 0.3) return; const s = Math.sign(K.dz), vorn = K.o.z + s * (hz + KOERPER), alt = K.vor.z + s * (hz + KOERPER - 0.05);
    if ((p.z - alt) * s >= 0 && (vorn - p.z) * s > 0) { p.z = vorn; if (this.me.vel.z * s < Math.abs(K.v)) this.me.vel.z = 0; }
  }
  /** Zusatz für „state“: Standort auf dem Körper, damit andere die Figur dort sehen, wo sie wirklich steht. */
  lage() { const K = this.mit, p = this.me.pos; return K ? [K.id, +(p.x - K.o.x).toFixed(2), +(p.y - K.o.y).toFixed(2), +(p.z - K.o.z).toFixed(2)] : undefined; }
  /** Meldung eines Fernspielers: auf einem Körper gilt sein Standort dort. */
  fern(r, mi) { const K = Array.isArray(mi) && this.V?.koerper[mi[0]]; r.mit = K || null; if (K && [mi[1], mi[2], mi[3]].every(Number.isFinite)) r.tgt.set(K.o.x + mi[1], K.o.y + mi[2], K.o.z + mi[3]); }

  // ---------- Aufzüge bedienen ----------
  /** Wie InteraktivClient.fokus: { type: 'welt', d, text, tu } oder null. */
  fokus(ort) {
    const V = this.V, me = this.me, p = me.pos; if (!V || ort || !me.alive || me.down || me.air || me.seil || me.mantle || me.swimming || me.fly || me.sitz) return null;
    for (const K of V.koerper) {
      if (K.art !== 'aufzug') continue; const n = V.wohin(K, p.x, p.y, p.z); if (n < 0) continue; const drin = V.inKoerper(K, p.x, p.y, p.z, 0), da = drin || n !== (Math.abs(p.y - K.basis.y) < 1.6 ? 0 : 1), oben = K.plan.haus === 'buero1' ? 'aufs Dach' : 'zur Dachterrasse';
      if (!drin && da) continue; // die Kabine steht schon hier: einsteigen
      return { type: 'welt', d: 1, x: K.o.x, z: K.o.z, text: drin ? `<b>Aufzug</b> ${n ? oben : 'hinunter in den Hof'}` : '<b>Aufzug</b> rufen', tu: () => this.net.send({ t: 'nutze', was: 'aufzug', id: K.id }) };
    }
    return null;
  }
  onNet(m) { if (m.t !== 'aufzug') return false; this.V?.schalte(m.id, m.n, m.ab); const K = this.V?.koerper[m.id]; if (K) this.klick(K.o, 0.5, 1500); return true; }
  /** Beitritt oder neue Runde: Stand der Aufzüge vom Server. */
  stand(liste = []) { this.V?.zuruecksetzen(); for (const [id, n, ab] of liste || []) this.V?.schalte(id, n, ab); }

  // ---------- Zeichnen ----------
  update(dt, zoom = 1) {
    if (!this.V) return; const c = this.camera.position; let bahn = 0, faehre = 0, lift = 0;
    for (const B of this.bilder) {
      const { K, nah, fern } = B, weit = Math.hypot(K.o.x - c.x, K.o.z - c.z), e = weit * zoom, n = e < NAH[K.art] && weit < WEIT[K.art]; nah.visible = n; fern.visible = !n && e < WEIT[K.art];
      const m = n ? nah : fern; m.position.set(K.o.x, K.o.y, K.o.z);
      if (n) for (const t of B.tueren) t.g.position.set(t.dx * K.tuer[t.seite], 0, t.dz * K.tuer[t.seite]);
      for (const f of B.fest) { f.g.visible = Math.hypot(K.o.x - c.x, f.g.position.y - c.y, K.o.z - c.z) * zoom < NAH.aufzug * 1.6; if (f.g.visible) for (const t of f.l) t.g.position.x = t.dx * K.tuer[t.seite]; }
      const d = Math.hypot(Math.max(0, Math.abs(K.o.x - c.x) - K.daten.halb[0]), K.o.y + 1 - c.y, Math.max(0, Math.abs(K.o.z - c.z) - K.daten.halb[1])), k = 1 / (1 + (d / 13) ** 2), v = Math.abs(K.v) / K.F.v;
      if (K.art === 'bahn') bahn = Math.max(bahn, k * (v ? 0.2 + 0.8 * v : 0.05)); else if (K.art === 'faehre') faehre = Math.max(faehre, k * (0.35 + 0.65 * v)); else if (v) lift = Math.max(lift, k * v);
      if (d < 90) this.toene(B, d); if (n && B.schild) this.beschrifte(B);
      if (K.art === 'faehre' && v > 0.15 && weit < 160 && (this.gischtT = (this.gischtT || 0) - dt) <= 0) { this.gischtT = 0.07; const s = Math.sign(K.v), P = this.effekte.partikel; P.schatten = 0; for (const q of [-1, 1]) P.setze(K.o.x + q * (2 + Math.random()), 0.1, K.o.z + s * 7.4, q * (0.8 + Math.random()), 0.5 + Math.random() * 0.8, s * 1.5, 0.9, 0.25, 1.3, 0.5, 2.4, 0.72, 0.77, 0.79, 0.5); }
    }
    this.laut(bahn, faehre, lift);
    if ((this.tafelT -= dt) <= 0) { this.tafelT = 0.5; for (const T of this.tafeln) { T.g.visible = Math.hypot(T.x - c.x, T.z - c.z) < 130; if (T.g.visible) this.fahrgastinfo(T); } }
  }
  male(s, zeilen) {
    const text = zeilen.map(z => z.join('|')).join('#'); if (s.text === text) return; s.text = text; const { g, c } = s, h = c.height / zeilen.length; g.fillStyle = '#050505'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'middle';
    zeilen.forEach(([links, rechts, farbe = AMBER], i) => { let px = h * 0.66; const y = h * (i + 0.54); g.font = `bold ${px}px Arial, sans-serif`; const r = rechts ? g.measureText(rechts).width + 14 : 0, w = g.measureText(links).width, platz = c.width - 24 - r; g.fillStyle = farbe; g.textAlign = 'left'; if (w > platz) g.font = `bold ${px *= platz / w}px Arial, sans-serif`; g.fillText(links, 12, y); if (rechts) { g.font = `bold ${h * 0.66}px Arial, sans-serif`; g.textAlign = 'right'; g.fillText(rechts, c.width - 12, y); } });
    g.fillStyle = 'rgba(0,0,0,.45)'; for (let x = 0; x < c.width; x += 4) g.fillRect(x, 0, 1, c.height); for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1); s.t.needsUpdate = true;
  }
  beschrifte(B) { const K = B.K, N = K.plan.namen; this.male(B.schild, [K.faehrt ? ['NÄCHSTER HALT  ' + N[K.ziel], '', AMBER] : ['NACH ' + N[K.ziel], uhrzeit(K.rest), GRUEN]]); }
  fahrgastinfo(T) {
    const t = this.zeit / 1000, l = []; for (const K of T.zuege) { const { l: F, zeit } = K.fahrplan, u = (((t + (K.plan.phase || 0) * zeit) % zeit) + zeit) % zeit; for (const e of F) if (e.i === T.i) { const steht = u >= e.an && u < e.ab, w = steht ? 0 : (e.an - u + zeit) % zeit; l.push({ w, ziel: K.plan.namen[e.j > e.i ? K.plan.namen.length - 1 : 0], gleis: K.rot ? 1 : 2 }); } }
    l.sort((a, b) => a.w - b.w); this.male(T.schild, l.slice(0, 2).map(e => [`GL ${e.gleis}  ${e.ziel.replace('BAHNHOF ', '')}`, e.w ? uhrzeit(e.w) : 'JETZT', e.w ? AMBER : GRUEN]));
  }

  // ---------- Klang ----------
  klick(o, k, f) { this.sound.click(f, 0.07, 0.3 * k, 'bandpass', 2.2, 0, { x: o.x, y: o.y + 1.2, z: o.z }); }
  toene(B, d) {
    const K = B.K, S = this.sound, k = 1 / (1 + d / 9), at = { x: K.o.x, y: K.o.y + 2, z: Math.abs(this.camera.position.z - K.o.z) < K.daten.halb[1] ? this.camera.position.z : K.o.z }, auf = Math.max(K.tuer.a, K.tuer.b) > 0.02, voll = Math.max(K.tuer.a, K.tuer.b) > 0.98;
    if (B.auf !== undefined) {
      if (auf && !B.auf) { if (K.art === 'aufzug') for (const [f, t] of [[1320, 0], [990, 0.22]]) setTimeout(() => S.beep(f, 0.5, 'sine', 0.12 * k, 1, at), t * 1000); S.click(500, 0.35, 0.3 * k, 'lowpass', 0.8, 0, at); }
      if (!voll && B.voll) { if (K.art === 'bahn') for (let i = 0; i < 3; i++) setTimeout(() => S.beep(880, 0.12, 'triangle', 0.13 * k, 1, at), i * 190); S.click(420, 0.4, 0.28 * k, 'lowpass', 0.8, 0.25, at); if (K.art === 'faehre' && d < 90) S.beep(196, 1.1, 'sawtooth', 0.1 * k + 0.03, 1, at); }
      if (!auf && B.auf) S.click(170, 0.12, 0.5 * k, 'lowpass', 1, 0, at);
    }
    B.auf = auf; B.voll = voll;
    if (K.art === 'bahn' && K.v) { const n = Math.floor(K.o.z / 9.5); if (n !== B.stoss && d < 60) for (const v of [0, 0.075]) S.click(230, 0.05, 0.34 * k * Math.min(1, Math.abs(K.v) / 9), 'lowpass', 2, v, at); B.stoss = n; } // Schienenstöße
  }
  /** Dauergeräusche: Rollen der Bahn, Maschine der Fähre, Motor des Aufzugs. Entstehen erst, wenn sie zu hören sind. */
  laut(bahn, faehre, lift) {
    const S = this.sound, a = S.ctx; if (!a || !this.dauer && bahn + faehre + lift < 0.02) return; if (S.stumm) bahn = faehre = lift = 0;
    if (!this.dauer) {
      const an = (quelle, filter, hz, q = 0.7) => { const f = a.createBiquadFilter(), g = a.createGain(); f.type = filter; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; quelle.connect(f).connect(g).connect(S.groups?.world || S.master); quelle.start(); return { g: g.gain, f: f.frequency }; }, rausch = () => { const q = a.createBufferSource(); q.buffer = S.noise; q.loop = true; return q; }, ton = (hz, art) => { const o = a.createOscillator(); o.type = art; o.frequency.value = hz; return o; };
      this.dauer = { bahn: an(rausch(), 'lowpass', 240, 1.2), faehre: an(ton(41, 'sawtooth'), 'lowpass', 150), lift: an(ton(96, 'triangle'), 'lowpass', 420) };
    }
    const D = this.dauer, t = a.currentTime; D.bahn.g.setTargetAtTime(0.5 * bahn, t, 0.12); D.bahn.f.setTargetAtTime(140 + 420 * bahn, t, 0.2); D.faehre.g.setTargetAtTime(0.16 * faehre, t, 0.3); D.lift.g.setTargetAtTime(0.09 * lift, t, 0.1);
  }
}
