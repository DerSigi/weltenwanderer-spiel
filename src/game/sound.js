// Synthetische Klänge (WebAudio, keine Dateien).
const PROFILES = {
  pistol: { dur: 0.12, freq: 1800, q: 0.8, vol: 0.5, thump: 140 }, revolver: { dur: 0.25, freq: 1200, q: 0.7, vol: 0.8, thump: 90 },
  shotgun: { dur: 0.35, freq: 900, q: 0.5, vol: 0.9, thump: 70 }, smg: { dur: 0.08, freq: 2200, q: 0.9, vol: 0.35, thump: 160 },
  rifle: { dur: 0.14, freq: 1500, q: 0.8, vol: 0.55, thump: 110 }, lmg: { dur: 0.13, freq: 1300, q: 0.8, vol: 0.55, thump: 100 },
  sniper: { dur: 0.5, freq: 1000, q: 0.6, vol: 1.0, thump: 60 }, energy: { dur: 0.16, freq: 600, q: 6, vol: 0.4, zap: true },
};
export class Sound {
  init() {
    if (this.ctx) {
      if (this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
      return;
    }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const len = this.ctx.sampleRate * 0.6; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5; const limit=this.ctx.createDynamicsCompressor();
    limit.threshold.value=-12; limit.ratio.value=8;
    this.master.connect(limit).connect(this.ctx.destination);
  }
  env(gain, t, a, dur, v) { gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(v, t + a); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  shot(kind, dist = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, p = PROFILES[kind] || PROFILES.rifle;
    const vol = p.vol / (1 + dist / 25); if (vol < 0.01) return;
    const src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = p.freq * (dist > 60 ? 0.5 : 1); f.Q.value = p.q;
    const g = c.createGain(); this.env(g, t, 0.003, p.dur, vol);
    src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + p.dur + 0.05);
    const o = c.createOscillator(), og = c.createGain();
    if (p.zap) { o.type = 'sawtooth'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(180, t + p.dur); }
    else { o.type = 'sine'; o.frequency.setValueAtTime(p.thump * 2, t); o.frequency.exponentialRampToValueAtTime(p.thump * 0.5, t + p.dur); }
    this.env(og, t, 0.002, p.dur, vol * 0.7); o.connect(og).connect(this.master); o.start(t); o.stop(t + p.dur + 0.05);
  }
  beep(freq, dur, type = 'sine', vol = 0.2, slide = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    this.env(g, t, 0.005, dur, vol); o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  hit() { this.beep(1800, 0.06, 'square', 0.08); }
  heartbeat(k = 0.5) { const v = 0.12 + k * 0.18; this.beep(55, 0.12, 'sine', v, 0.7); setTimeout(() => this.beep(48, 0.14, 'sine', v * 0.8, 0.7), 170); }
  hurt() { this.beep(160, 0.25, 'sawtooth', 0.15, 0.5); }
  reload() { this.beep(500, 0.05, 'square', 0.08); setTimeout(() => this.beep(700, 0.05, 'square', 0.08), 180); }
  // Einzelne Nachlade-Geräusche (Magazin raus/rein, Durchladen, Patrone …), siehe reloadAnim.js
  click(freq, dur, vol, type = 'bandpass', q = 1.2, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); this.env(g, t, 0.002, dur, vol);
    src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + dur + 0.05);
  }
  reloadStep(kind) {
    if (!this.ctx) return;
    switch (kind) {
      case 'out': this.click(1100, 0.07, 0.35); this.beep(180, 0.06, 'triangle', 0.08, 0.8); break;
      case 'in': this.click(2600, 0.05, 0.45); this.click(900, 0.08, 0.3, 'bandpass', 1.2, 0.03); this.beep(320, 0.05, 'square', 0.05, 0.7); break;
      case 'rack': this.click(2000, 0.07, 0.4); this.click(1400, 0.09, 0.45, 'bandpass', 1.2, 0.12); break;
      case 'slide': this.click(2400, 0.05, 0.35); this.click(1700, 0.06, 0.35, 'bandpass', 1.2, 0.08); break;
      case 'open': this.click(1500, 0.08, 0.3); this.beep(260, 0.07, 'triangle', 0.06, 1.2); break;
      case 'close': this.click(1800, 0.05, 0.45); this.beep(220, 0.06, 'square', 0.05, 0.8); break;
      case 'shell': this.click(3200, 0.035, 0.3); this.click(1200, 0.05, 0.22, 'bandpass', 1.2, 0.04); break;
      case 'brass': for (let i = 0; i < 3; i++) setTimeout(() => this.beep(3800 + i * 300, 0.06, 'triangle', 0.05, 0.9), 120 + i * 70); this.click(1300, 0.06, 0.25); break;
      case 'charge': { const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.3); this.env(g, t, 0.02, 0.32, 0.1); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.36); break; }
    }
  }
  pickup() { this.beep(660, 0.08, 'triangle', 0.15, 1.5); }
  slide() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = c.createGain(); this.env(g, t, 0.03, 0.55, 0.25);
    src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + 0.6);
  }
  open() { this.beep(330, 0.12, 'triangle', 0.15, 1.6); setTimeout(() => this.beep(520, 0.18, 'triangle', 0.15, 1.5), 110); }
  land() {
    if (!this.ctx || this.ctx.currentTime < (this.nextLand || 0)) return;
    this.nextLand=this.ctx.currentTime+.35;
    this.beep(84,.09,'sine',.09,.55);
  }
  mantle() { this.beep(200, 0.1, 'triangle', 0.08, 1.4); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.3, 'triangle', 0.2), i * 160)); }
  whoosh() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1200, t + 0.5);
    const g = c.createGain(); this.env(g, t, 0.1, 0.6, 0.3); src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + 0.65);
  }
}
