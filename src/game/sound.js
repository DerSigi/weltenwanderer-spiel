// Klänge über WebAudio. Schüsse kommen aus Dateien (klangDateien.js), alles andere und das Energiegewehr wird live erzeugt.
// PROFILES: vol = Lautstärke; die übrigen Werte beschreiben den einfachen Ersatzklang, solange eine Datei noch nicht geladen ist.
const SCHALL = 343;        // m/s: ferne Schüsse kommen später an
const MAX_SCHUESSE = 28;   // gleichzeitig klingende Schüsse, darüber weichen die leisesten
const PROFILES = {
  pistol: { dur: 0.12, freq: 1800, q: 0.8, vol: 0.5, thump: 140 }, revolver: { dur: 0.25, freq: 1200, q: 0.7, vol: 0.8, thump: 90 },
  shotgun: { dur: 0.35, freq: 900, q: 0.5, vol: 0.9, thump: 70 }, smg: { dur: 0.08, freq: 2200, q: 0.9, vol: 0.35, thump: 160 },
  rifle: { dur: 0.14, freq: 1500, q: 0.8, vol: 0.55, thump: 110 }, lmg: { dur: 0.13, freq: 1300, q: 0.8, vol: 0.55, thump: 100 },
  battle: { dur: 0.16, freq: 1300, q: 0.8, vol: 0.62, thump: 95 }, doppel: { dur: 0.38, freq: 850, q: 0.5, vol: 0.95, thump: 65 },
  sniper: { dur: 0.5, freq: 1000, q: 0.6, vol: 1.0, thump: 60 }, energy: { dur: 0.16, freq: 600, q: 6, vol: 0.4, zap: true },
};
export class Sound {
  constructor(klaenge = {}) { this.klaenge = klaenge; this.puffer = {}; this.stimmen = []; this.starter = []; this.stumm = this.still = false; }
  /** Lobby-Bildschirm offen: Was die Runde im Hintergrund an Klängen auslöst, bleibt still (main.js klammert damit Spielschritt und
   *  Netznachrichten). Klänge der Menüs und der Lobby selbst laufen außerhalb davon und sind weiter zu hören. */
  ohneTon(still, fn) {
    const neu = still && !this.still; this.still = still; if (!still) return fn();
    const vorher = this.stumm; this.stumm = true;
    if (neu && this.ctx) { for (const s of this.stimmen) s.summe.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); this.stimmen.length = 0; } // laufende und noch unterwegs befindliche Schüsse ausblenden
    try { return fn(); } finally { this.stumm = vorher; }
  }
  init() {
    this.unlock();
    if (this.ctx) { this.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const len = this.ctx.sampleRate * 0.8; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.master = this.ctx.createGain(); const limit=this.ctx.createDynamicsCompressor();
    limit.threshold.value=-12; limit.ratio.value=8;
    this.master.connect(limit).connect(this.ctx.destination);
    // Lautstärke-Gruppen (Einstellungen): Waffen/Explosionen, Umgebung (andere Spieler, Truhen), Eigenes/Oberfläche, Musik und Erzählerstimme (musik.js)
    this.groups = {}; for (const g of ['weapons', 'world', 'ui', 'musik', 'stimme']) { this.groups[g] = this.ctx.createGain(); this.groups[g].connect(this.master); }
    this.applySettings();
    this.resume(); this.ladeKlaenge(); for (const fn of this.starter) fn();
  }
  /** fn läuft, sobald der Ton bereit ist (nach der ersten Eingabe). */
  beimStart(fn) { if (this.ctx) fn(); else this.starter.push(fn); }
  /** Eingebettete Datei (data-URL) → AudioBuffer. */
  entpacke(url) {
    const roh = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(roh.length); for (let i = 0; i < b.length; i++) b[i] = roh.charCodeAt(i);
    return new Promise((ok, fehler) => { const p = this.ctx.decodeAudioData(b.buffer, ok, fehler); if (p) p.then(ok, fehler); });
  }
  /** Schussdateien entpacken (läuft im Hintergrund). */
  ladeKlaenge() {
    const lade = url => {
      return this.entpacke(url).then(buffer => {
        // MP3 beginnt je nach Browser mit etwas Stille: Einsatz suchen, damit der Knall sofort kommt
        const d = buffer.getChannelData(0); let spitze = 0, i = 0; for (const v of d) spitze = Math.max(spitze, Math.abs(v));
        while (i < d.length && Math.abs(d[i]) < spitze * 0.05) i++;
        return { buffer, start: Math.max(0, i / buffer.sampleRate - 0.001) };
      });
    };
    for (const [art, k] of Object.entries(this.klaenge)) Promise.all([...k.nah, k.fern].map(lade))
      .then(p => { this.puffer[art] = { fern: p.pop(), nah: p, zuletzt: -1 }; }).catch(e => console.warn('Klang nicht ladbar:', art, e));
  }
  /** Schuss aus Dateien. Nah und fern werden nach Entfernung überblendet, die Luft schluckt zusätzlich Höhen. */
  schussDatei(k, p, dist, at) {
    const c = this.ctx, t = c.currentTime + Math.min(dist / SCHALL, 2.5), vol = p.vol / (1 + dist / 25);
    // Alle Stimmen belegt (viele Bots): die leiseste weicht, ist der neue Schuss selbst der leiseste, entfällt er
    this.stimmen = this.stimmen.filter(s => s.ende > c.currentTime);
    if (this.stimmen.length >= MAX_SCHUESSE) {
      let l = 0; this.stimmen.forEach((s, i) => { if (s.vol < this.stimmen[l].vol) l = i; });
      if (this.stimmen[l].vol >= vol) return; this.stimmen.splice(l, 1)[0].summe.gain.setTargetAtTime(0, c.currentTime, 0.03);
    }
    const fern = Math.min(1, Math.max(0, (dist - 40) / 80)), rate = 0.97 + Math.random() * 0.06;
    let i = Math.floor(Math.random() * k.nah.length); if (i === k.zuletzt) i = (i + 1) % k.nah.length; k.zuletzt = i;
    const summe = c.createGain(); summe.gain.value = 1;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = Math.max(1400, 20000 / (1 + dist / 45)); summe.connect(lp);
    const spiele = (s, g) => {
      if (g < 0.01) return 0; const q = c.createBufferSource(), a = c.createGain(); q.buffer = s.buffer; q.playbackRate.value = rate; a.gain.value = g * vol;
      q.connect(a).connect(summe); q.start(t, s.start); return s.buffer.duration / rate;
    };
    const dauer = Math.max(spiele(k.nah[i], Math.cos(fern * Math.PI / 2)), spiele(k.fern, Math.sin(fern * Math.PI / 2)));
    const wartet = t - c.currentTime + dauer; lp.connect(this.out(at, wartet, 'weapons'));
    this.stimmen.push({ summe, vol, ende: c.currentTime + wartet });
  }
  // Browser erlauben Ton erst nach einer Eingabe. Startet das Spiel ohne Klick (z. B. Beitritt über Tailscale)
  // oder wird der Ton nach einem Fensterwechsel angehalten, schaltet ihn die nächste Taste bzw. der nächste Klick wieder frei.
  unlock() {
    if (this.unlocking || typeof window === 'undefined') return; this.unlocking = true;
    const wake = () => { if (!this.ctx) this.init(); else this.resume(); };
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.resume(); });
  }
  /** Einstellungen: { master, weapons, world, ui, musik, stimme } je 0..1, hrtf = echter 3D-Klang (Kopfhörer). */
  get settings() {
    if (!this._settings) { let v = {}; try { v = JSON.parse(localStorage.getItem('ww-audio') || '{}'); } catch (e) { } this._settings = { master: 0.8, weapons: 1, world: 1, ui: 0.8, musik: 0.7, stimme: 0.9, hrtf: true, ...v }; }
    return this._settings;
  }
  setSettings(v) {
    Object.assign(this.settings, v); try { localStorage.setItem('ww-audio', JSON.stringify(this.settings)); } catch (e) { }
    this.applySettings();
  }
  applySettings() {
    if (!this.ctx) return; const s = this.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(0.78 * s.master * s.master, t, 0.02); // quadratisch: Regler wirkt gleichmäßiger
    for (const g in this.groups) this.groups[g].gain.setTargetAtTime(s[g] * s[g], t, 0.02);
  }
  resume() { const c = this.ctx; if (c && c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); }
  /** Hörerposition = Kamera (jedes Bild aus main.js). */
  setListener(camera) {
    const c = this.ctx; if (!c) return; const L = c.listener, e = camera.matrixWorld.elements, p = camera.position;
    const fx = -e[8], fy = -e[9], fz = -e[10], ux = e[4], uy = e[5], uz = e[6];
    this.ear = this.ear || { x: 0, y: 0, z: 0 }; this.ear.x = p.x; this.ear.y = p.y; this.ear.z = p.z;
    this.fwd = this.fwd || { x: 0, y: 0, z: -1 }; this.fwd.x = fx; this.fwd.y = fy; this.fwd.z = fz;
    if (L.positionX) {
      const t = c.currentTime;
      L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t);
      L.forwardX.setValueAtTime(fx, t); L.forwardY.setValueAtTime(fy, t); L.forwardZ.setValueAtTime(fz, t);
      L.upX.setValueAtTime(ux, t); L.upY.setValueAtTime(uy, t); L.upZ.setValueAtTime(uz, t);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fx, fy, fz, ux, uy, uz); }
  }
  /** Ziel für einen Klang: ohne Position direkt in seine Lautstärke-Gruppe, sonst über einen 3D-Panner.
   *  HRTF (Kopfhörer) ortet auch vorn/hinten/oben/unten; zusätzlich klingen Geräusche von hinten dumpfer.
   *  Die Lautstärke nach Entfernung rechnen die Klänge selbst, der Panner macht nur die Richtung. */
  out(at, dur = 1, group = null) {
    if (this.stumm) return this.nirgends ||= this.ctx.createGain(); // nicht angeschlossen
    let bus = this.groups[group || (at ? 'world' : 'ui')] || this.master;
    if (this.anteil !== 1) { const g = this.ctx.createGain(), b = bus; g.gain.value = this.anteil; g.connect(b); setTimeout(() => g.disconnect(), (dur + 0.8) * 1000); bus = g; } // Lautstärke dieses Mitspielers
    if (!at || !this.ear) return bus;
    const c = this.ctx, p = c.createPanner(), dx = at.x - this.ear.x, dy = at.y - this.ear.y, dz = at.z - this.ear.z, d = Math.hypot(dx, dy, dz);
    p.panningModel = this.settings.hrtf && d < 120 ? 'HRTF' : 'equalpower'; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.refDistance = 1; p.maxDistance = 1e4;
    if (p.positionX) { p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; } else p.setPosition(at.x, at.y, at.z);
    // hinten = dumpfer (Kopf schattet Höhen ab), deutlicher als HRTF allein, wirkt auch über Lautsprecher
    const back = d > 0.5 ? -(dx * this.fwd.x + dz * this.fwd.z) / (Math.hypot(dx, dz) || 1) : 0;
    let head = p;
    if (back > 0.15) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000 - 6200 * Math.min(1, back); lp.Q.value = 0.5; lp.connect(p); head = lp; setTimeout(() => lp.disconnect(), (dur + 0.6) * 1000); }
    p.connect(bus); setTimeout(() => p.disconnect(), (dur + 0.6) * 1000);
    return head;
  }
  /** Abstand zum Hörer (Kamera), ohne Hörer 0. */
  dist(at) { return at && this.ear ? Math.hypot(at.x - this.ear.x, at.y - this.ear.y, at.z - this.ear.z) : 0; }
  /** Meldet ein hörbares Geräusch an den Visualizer (onEvent wird von main.js gesetzt). */
  emit(kind, at, loud, src) { if (at && this.onEvent) this.onEvent(kind, at, loud, src); }
  env(gain, t, a, dur, v) { gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(v, t + a); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  /** leise = mit Schalldämpfer: dumpf, kurz und nur in der Nähe zu hören */
  shot(kind, dist = 0, at = null, who = null, leise = false) {
    if (leise) { this.gedaempft(kind, dist, at, who); return; }
    if (at) { dist = this.dist(at) || dist; this.emit(kind === 'energy' ? 'energy' : 'shot', at, Math.min(1, (PROFILES[kind] || PROFILES.rifle).vol / (1 + dist / 60)), who); }
    if (!this.ctx || this.stumm) return; const c = this.ctx, t = c.currentTime, p = PROFILES[kind] || PROFILES.rifle;
    const vol = p.vol / (1 + dist / 25); if (vol < 0.01) return;
    if (this.puffer[kind]) { this.schussDatei(this.puffer[kind], p, dist, at); return; }
    const bus = this.out(at, p.dur, 'weapons');
    const src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = p.freq * (dist > 60 ? 0.5 : 1); f.Q.value = p.q;
    const g = c.createGain(); this.env(g, t, 0.003, p.dur, vol);
    src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + p.dur + 0.05);
    const o = c.createOscillator(), og = c.createGain();
    if (p.zap) { o.type = 'sawtooth'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(180, t + p.dur); }
    else { o.type = 'sine'; o.frequency.setValueAtTime(p.thump * 2, t); o.frequency.exponentialRampToValueAtTime(p.thump * 0.5, t + p.dur); }
    this.env(og, t, 0.002, p.dur, vol * 0.7); o.connect(og).connect(bus); o.start(t); o.stop(t + p.dur + 0.05);
  }
  gedaempft(kind, dist, at, who) {
    const p = PROFILES[kind] || PROFILES.rifle; if (at) { dist = this.dist(at) || dist; this.emit('shot', at, Math.min(1, p.vol * 0.25 / (1 + dist / 15)), who); }
    if (!this.ctx || this.stumm) return; const vol = p.vol * 0.34 / (1 + dist / 7); if (vol < 0.012) return;
    const c = this.ctx, t = c.currentTime, bus = this.out(at, 0.3, 'weapons'), r = 0.94 + Math.random() * 0.12;
    const teil = (typ, freq, q, laut, dauer, wann = 0) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = typ; f.frequency.value = freq * r; f.Q.value = q; this.env(g, t + wann, 0.002, dauer, laut); s.connect(f).connect(g).connect(bus); s.start(t + wann, Math.random()); s.stop(t + wann + dauer + 0.05); };
    teil('lowpass', 900, 0.8, vol * 1.5, 0.09); teil('bandpass', 2600, 0.9, vol * 0.5, 0.05); teil('bandpass', 4200, 3, vol * 0.35, 0.03, 0.045); // Druck, Zischen, Verschluss
    const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(170 * r, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08); this.env(og, t, 0.002, 0.08, vol * 0.9); o.connect(og).connect(bus); o.start(t); o.stop(t + 0.15);
  }
  beep(freq, dur, type = 'sine', vol = 0.2, slide = 1, at = null, delay = 0) {
    if (!this.ctx || this.stumm || !(vol > 0.0002)) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    this.env(g, t, 0.005, dur, vol); o.connect(g).connect(this.out(at, dur)); o.start(t); o.stop(t + dur + 0.05);
  }
  hit() { this.beep(1800, 0.06, 'square', 0.08); }
  heartbeat(k = 0.5) { if (this.stumm) return; const v = 0.12 + k * 0.18; this.beep(55, 0.12, 'sine', v, 0.7); setTimeout(() => this.beep(48, 0.14, 'sine', v * 0.8, 0.7), 170); }
  hurt() { this.beep(160, 0.25, 'sawtooth', 0.15, 0.5); }
  reload() { if (this.stumm) return; this.beep(500, 0.05, 'square', 0.08); setTimeout(() => this.beep(700, 0.05, 'square', 0.08), 180); }
  // Einzelne Nachlade-Geräusche (Magazin raus/rein, Durchladen, Patrone …), siehe reloadAnim.js
  click(freq, dur, vol, type = 'bandpass', q = 1.2, delay = 0, at = null) {
    if (!this.ctx || this.stumm || !(vol > 0.0002)) return; const c = this.ctx, t = c.currentTime + delay, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); this.env(g, t, 0.002, dur, vol);
    src.connect(f).connect(g).connect(this.out(at, dur + delay)); src.start(t); src.stop(t + dur + 0.05);
  }
  /** Messer: 'hieb' und 'stich' (Luft), 'treffer', 'wand', 'ziehen'. */
  messer(art, at = null, src = null) {
    const k = at ? 1 / (1 + this.dist(at) / 5) : 1; if (at) { if (k < 0.05) return; this.emit('step', at, k * 0.6, src); } if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, click = (f, d, v, ty = 'bandpass', q = 1.2, de = 0) => this.click(f, d, v * k, ty, q, de, at);
    if (art === 'hieb' || art === 'stich') { // Luftzug: Rauschen, dessen Tonhöhe an- und abschwillt
      const d = art === 'hieb' ? 0.2 : 0.3, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.6;
      f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(art === 'hieb' ? 2600 : 1700, t + d * 0.45); f.frequency.exponentialRampToValueAtTime(600, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * k, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(this.out(at, d, 'weapons')); s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02);
    } else if (art === 'treffer') { click(420, 0.12, 0.9, 'lowpass'); click(2400, 0.06, 0.3, 'bandpass', 1, 0.01); }
    else if (art === 'wand') { click(3400, 0.05, 0.5, 'bandpass', 4); this.beep(2100, 0.16, 'triangle', 0.05 * k, 0.92, at); }
    else { click(5200, 0.09, 0.16, 'bandpass', 3); this.beep(3300, 0.14, 'sine', 0.018 * k, 1.15, at); click(1800, 0.04, 0.2, 'bandpass', 1.5, 0.16); }
  }
  reloadStep(kind, at = null, src = null) {
    // Fremde Spieler: leiser nach Entfernung und aus ihrer Richtung
    const k = at ? 0.9 / (1 + this.dist(at) / 6) : 1; if (at) { if (k < 0.04) return; this.emit('reload', at, k, src); }
    if (!this.ctx || this.stumm) return;
    const click = (f, d, v, ty = 'bandpass', q = 1.2, de = 0) => this.click(f, d, v * k, ty, q, de, at), beep = (f, d, ty, v, sl) => this.beep(f, d, ty, v * k, sl, at);
    switch (kind) {
      case 'out': click(1100, 0.07, 0.35); beep(180, 0.06, 'triangle', 0.08, 0.8); break;
      case 'in': click(2600, 0.05, 0.45); click(900, 0.08, 0.3, 'bandpass', 1.2, 0.03); beep(320, 0.05, 'square', 0.05, 0.7); break;
      case 'rack': click(2000, 0.07, 0.4); click(1400, 0.09, 0.45, 'bandpass', 1.2, 0.12); break;
      case 'slide': click(2400, 0.05, 0.35); click(1700, 0.06, 0.35, 'bandpass', 1.2, 0.08); break;
      case 'open': click(1500, 0.08, 0.3); beep(260, 0.07, 'triangle', 0.06, 1.2); break;
      case 'close': click(1800, 0.05, 0.45); beep(220, 0.06, 'square', 0.05, 0.8); break;
      case 'shell': click(3200, 0.035, 0.3); click(1200, 0.05, 0.22, 'bandpass', 1.2, 0.04); break;
      case 'brass': for (let i = 0; i < 3; i++) setTimeout(() => beep(3800 + i * 300, 0.06, 'triangle', 0.05, 0.9), 120 + i * 70); click(1300, 0.06, 0.25); break;
      case 'charge': { const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.3); this.env(g, t, 0.02, 0.32, 0.1 * k); o.connect(g).connect(this.out(at, 0.4)); o.start(t); o.stop(t + 0.36); break; }
    }
  }
  pickup() { this.beep(660, 0.08, 'triangle', 0.15, 1.5); }
  slide() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = c.createGain(); this.env(g, t, 0.03, 0.55, 0.25);
    src.connect(f).connect(g).connect(this.out(null, 0.6)); src.start(t); src.stop(t + 0.6);
  }
  /** Gerät aufgestellt. Truhen und Munitionskisten klingen in truhenklang.js. */
  open() { if (this.stumm) return; this.beep(330, 0.12, 'triangle', 0.15, 1.6); setTimeout(() => this.beep(520, 0.18, 'triangle', 0.15, 1.5), 110); }
  /** Schritt eines anderen Spielers. kind: walk | run | crouch, weich = Gras/Sand. */
  step(at, kind = 'walk', src = null) {
    const range = kind === 'run' ? 1 : kind === 'crouch' ? 0.35 : 0.65, k = range / (1 + this.dist(at) / (8 * range));
    if (k < 0.05) return; this.emit('step', at, Math.min(1, k * 1.6), src);
    const v = 0.32 * k * (0.85 + Math.random() * 0.3);
    this.click(140 + Math.random() * 60, 0.09, v, 'lowpass', 0.7, 0, at); this.click(900 + Math.random() * 500, 0.04, v * 0.45, 'bandpass', 1.5, 0.01, at);
  }
  /** Eigener Schritt: sehr leise, ohne Richtung. */
  ownStep(kind = 'walk') {
    if (!this.ctx) return; const v = kind === 'run' ? 0.1 : kind === 'crouch' ? 0.03 : 0.06;
    this.click(150 + Math.random() * 50, 0.08, v, 'lowpass', 0.7); this.click(1100 + Math.random() * 400, 0.035, v * 0.4);
  }
  /** Explosion (Glutregen) an einer Stelle. */
  boom(at, src = null) {
    const dist = this.dist(at), vol = 1.2 / (1 + dist / 40); this.emit('boom', at, Math.min(1, vol * 1.5), src);
    if (!this.ctx || vol < 0.02) return; const c = this.ctx, t = c.currentTime, bus = this.out(at, 0.9, 'weapons');
    const n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.6);
    const g = c.createGain(); this.env(g, t, 0.005, 0.6, vol); n.connect(f).connect(g).connect(bus); n.start(t); n.stop(t + 0.6);
    const o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    this.env(og, t, 0.005, 0.8, vol); o.connect(og).connect(bus); o.start(t); o.stop(t + 0.85);
  }
  land() {
    if (!this.ctx || this.ctx.currentTime < (this.nextLand || 0)) return;
    this.nextLand=this.ctx.currentTime+.35;
    this.beep(84,.09,'sine',.09,.55);
  }
  mantle() { this.beep(200, 0.1, 'triangle', 0.08, 1.4); }
  win() { this.melodie([523, 659, 784, 1046], 160, 0.2); }
  melodie(toene, abstand, vol) { if (!this.stumm) toene.forEach((f, i) => setTimeout(() => this.beep(f, 0.3, 'triangle', vol), i * abstand)); }
  whoosh(at = null, vol = 0.3, who = null) {
    if (at) { vol = vol / (1 + this.dist(at) / 30); if (vol < 0.01) return; this.emit('gadget', at, Math.min(1, vol * 3), who); }
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1200, t + 0.5);
    const g = c.createGain(); this.env(g, t, 0.1, 0.6, vol); src.connect(f).connect(g).connect(this.out(at, 0.7)); src.start(t); src.stop(t + 0.65);
  }
}

// Lautstärke je Mitspieler: Klänge mit Absender fragen lauter(id) → 0 bis 1,5 (gesetzt von main.js, Regler in src/ui/mitspieler.js). Zahl = Stelle des Absenders in der Aufrufliste.
Sound.prototype.anteil = 1; Sound.prototype.lauter = null;
for (const [name, stelle] of Object.entries({ shot: 3, messer: 2, reloadStep: 2, step: 2, boom: 1, whoosh: 2 })) {
  const f = Sound.prototype[name];
  Sound.prototype[name] = function (...a) { const v = a[stelle] != null && this.lauter ? this.lauter(a[stelle]) : 1; if (v === 1) return f.apply(this, a); if (v === 0) return; this.anteil = v; try { return f.apply(this, a); } finally { this.anteil = 1; } };
}
