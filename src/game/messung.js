// Leistungsmessung: Dauer jedes Bilds, Zeit je Spielteil (Prozessor und Grafikkarte), Ruckler mit wahrscheinlicher Ursache.
// Ausgeschaltet kostet jeder Aufruf nur eine Abfrage. Anzeige und Schalter: src/ui/leistung.js, Regeln und Bericht: src/net/leistung.js.
// Ein Bild reicht von einem Aufruf von bild() zum nächsten, also mit allem, was dazwischen im Browser läuft (Nachrichten, Timer, Seitenaufbau).
import { TEILE, ursache } from '../net/leistung.js';

const NAMEN = ['', ...Object.keys(TEILE)], NR = Object.fromEntries(NAMEN.map((n, i) => [n, i])), N = NAMEN.length;
const RING = 24, REIF = 14, REIF_OHNE = 3; // Ergebnisse der Grafikkarte kommen einige Bilder später, so lange bleibt ein Bild offen
export const ABSCHNITT_MS = 10000, RUCK_MS = 28, RUCK_FAKTOR = 1.8, MAX_HAENGER = 12, VERLAUF = 360;

export class Messung {
  constructor() {
    this.an = false; this.jetzt = 0; this.seit = 0; this.nr = 0; this.kontext = () => ({}); this.lage = () => ''; this.k = {}; this.kLage = null; this.kUm = 0; this.abschnittMs = ABSCHNITT_MS; this.beiAbschnitt = null; this.verlauf = []; this.letzte = []; this.geraet = {};
    this.sitzung = Math.random().toString(36).slice(2, 10);
    this.ring = Array.from({ length: RING }, () => ({ nr: -1, t: 0, dt: 0, cpu: new Float64Array(N), gpu: new Float64Array(N), gpuDa: false, shader: 0, texturen: 0, geometrien: 0, aufrufe: 0, dreiecke: 0, ereignis: '', post: '', postMs: 0, k: null, lage: '' }));
    this.b = null; this.dts = new Float32Array(120); this.dtN = 0; this.fragen = []; this.frei = []; this.frage = null; this.lang = []; this.leer();
  }
  leer() { this.A = { dts: [], dauer: 0, cpu: new Float64Array(N), cpuMax: new Float64Array(N), gpu: new Float64Array(N), gpuMax: new Float64Array(N), gpuN: 0, ruckler: 0, ruckMs: 0, haenger: [], aufrufe: 0, dreiecke: 0, k: null, lage: '' }; }

  /** Einmal beim Start. kontext() → { map, art, phase, stufe, … }, lage() → kurzer Text; ändert er sich (Runde beginnt, Lobby zu), beginnt ein neuer Abschnitt. */
  einrichten(renderer, kontext, lage) {
    this.renderer = renderer; this.kontext = kontext; this.lage = lage; const gl = this.gl = renderer.getContext(), m = this;
    this.uhr = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    let karte = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); karte = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* gesperrt */ }
    const ua = navigator.userAgent; this.geraet = { karte: karte.slice(0, 90), system: [navigator.userAgentData?.platform || /Windows|Mac OS|Android|Linux/.exec(ua)?.[0], /(Electron|Edg|Firefox|Chrome|Version)\/\d+/.exec(ua)?.[0]].filter(Boolean).join(' '), kerne: navigator.hardwareConcurrency || 0, gpuZeit: !!this.uhr };
    // Schatten zeichnet three mitten im Aufruf für die Welt
    const s = renderer.shadowMap, echt = s.render; s.render = function (licht, ...r) { if (!m.an || !(s.autoUpdate || s.needsUpdate) || !licht.length) return echt.call(s, licht, ...r); const v = m.teil('schatten', true); try { return echt.call(s, licht, ...r); } finally { m.zurueck(v); } };
    renderer.domElement.addEventListener('webglcontextlost', () => { this.fragen = []; this.frei = []; this.frage = null; });
    document.addEventListener('visibilitychange', () => this.unterbrechen());
    // Lange Bilder meldet Chrome selbst, mit der Zeit für den Seitenaufbau und dem Auslöser
    try { this.waechter = new PerformanceObserver(l => { if (!this.an) return; for (const e of l.getEntries()) { const top = [...e.scripts || []].sort((a, b) => b.duration - a.duration)[0]; this.lang.push({ von: e.startTime, bis: e.startTime + e.duration, layout: (e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0) + (e.scripts || []).reduce((n, x) => n + (x.forcedStyleAndLayoutDuration || 0), 0), skript: top ? String(top.invoker).slice(0, 60) : '' }); if (this.lang.length > 40) this.lang.shift(); } }); this.waechter.observe({ type: 'long-animation-frame' }); } catch { /* andere Browser */ }
  }
  schalte(an) { an = !!an; if (an === this.an) return; if (!an) this.gpuEnde(); this.an = an; this.unterbrechen(); this.leer(); this.jetzt = 0; }
  /** Pause (Tab im Hintergrund): das laufende Bild zählt nicht. */
  unterbrechen() { this.b = null; for (const b of this.ring) b.nr = -1; }

  // ---------- Im Bildtakt ----------
  /** Beginn eines Bilds, t = Zeitstempel aus requestAnimationFrame */
  bild(t) {
    if (!this.an) return; if (typeof document !== 'undefined' && document.hidden) { this.b = null; return; }
    this.buchen(); this.jetzt = 0; const info = this.renderer?.info, v = this.b;
    if (v) { v.dt = t - v.t; if (!(v.dt > 0)) { v.nr = -1; } else { v.aufrufe = info?.render.calls || 0; v.dreiecke = info?.render.triangles || 0; } }
    info?.reset(); // die Lobby setzt die Zähler nicht selbst zurück
    const alt = this.uhr ? REIF : REIF_OHNE; this.abholen(); const reif = this.ring[(this.nr + 1 + RING - alt) % RING]; if (reif.nr >= 0 && reif.nr === this.nr + 1 - alt) this.auswerten(reif);
    const b = this.b = this.ring[++this.nr % RING]; b.nr = this.nr; b.t = t; b.dt = 0; b.cpu.fill(0); b.gpu.fill(0); b.gpuDa = false; b.ereignis = ''; b.post = ''; b.postMs = 0;
    b.shader = info?.programs?.length || 0; b.texturen = info?.memory.textures || 0; b.geometrien = info?.memory.geometries || 0;
    const lage = b.lage = this.lage(); if (lage !== this.kLage || t - this.kUm > 500) { this.k = this.kontext(); this.kLage = lage; this.kUm = t; } b.k = this.k;
  }
  buchen() { const t = performance.now(); if (this.b && this.jetzt) this.b.cpu[this.jetzt] += t - this.seit; this.seit = t; }
  /** Ab hier läuft dieser Spielteil, gpu = auch auf der Grafikkarte messen. Gibt den vorigen für zurueck() zurück. */
  teil(name, gpu = false) { if (!this.an) return 0; const v = this.jetzt * 2 + (this.frage ? 1 : 0); this.buchen(); this.jetzt = NR[name]; this.gpuEnde(); if (gpu) this.gpuStart(this.jetzt); return v; }
  zurueck(v) { if (!this.an) return; this.buchen(); this.jetzt = v >> 1; this.gpuEnde(); if (v & 1) this.gpuStart(this.jetzt); }
  ende() { if (this.an) { this.buchen(); this.jetzt = 0; this.gpuEnde(); } }
  misst(name, fn, gpu = false) { if (!this.an) return fn(); const v = this.teil(name, gpu); try { return fn(); } finally { this.zurueck(v); } }
  /** Nachricht vom Server: zusätzlich merken, welche am längsten dauerte */
  nachricht(art, fn) { if (!this.an) return fn(); const t = performance.now(), b = this.b; try { return this.misst('netz', fn); } finally { const d = performance.now() - t; if (b && d > b.postMs) { b.postMs = d; b.post = art; } } }
  /** Etwas Besonderes in diesem Bild (Karte geladen, Stufe gewechselt) */
  ereignis(text) { if (this.b) this.b.ereignis = this.b.ereignis ? `${this.b.ereignis}, ${text}`.slice(0, 80) : text; }

  gpuStart(teil) { if (!this.uhr || !this.b || this.fragen.length > 160) return; const q = this.frei.pop() || this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.uhr.TIME_ELAPSED_EXT, q); this.frage = { q, teil, nr: this.nr }; }
  gpuEnde() { if (!this.frage) return; this.gl.endQuery(this.uhr.TIME_ELAPSED_EXT); this.fragen.push(this.frage); this.frage = null; }
  abholen() {
    const gl = this.gl; if (!this.fragen.length) return; const gestoert = gl.getParameter(this.uhr.GPU_DISJOINT_EXT);
    while (this.fragen.length && gl.getQueryParameter(this.fragen[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const f = this.fragen.shift(), b = this.ring[f.nr % RING]; if (!gestoert && b.nr === f.nr) { b.gpu[f.teil] += gl.getQueryParameter(f.q, gl.QUERY_RESULT) / 1e6; b.gpuDa = true; } this.frei.push(f.q);
    }
  }

  // ---------- Auswerten ----------
  median() { const n = Math.min(this.dtN, 120); return n < 20 ? 0 : this.dts.slice(0, n).sort()[n >> 1]; }
  auswerten(b) {
    const dt = b.dt; b.nr = -1; if (!(dt > 0)) return;
    if (this.A.dts.length && b.lage !== this.A.lage) { if (this.A.dts.length > 30 || this.A.ruckler) this.abschliessen(); else this.leer(); }
    const A = this.A; A.k = b.k; A.lage = b.lage;
    A.dts.push(dt); A.dauer += dt; for (let i = 1; i < N; i++) { A.cpu[i] += b.cpu[i]; if (b.cpu[i] > A.cpuMax[i]) A.cpuMax[i] = b.cpu[i]; if (b.gpuDa) { A.gpu[i] += b.gpu[i]; if (b.gpu[i] > A.gpuMax[i]) A.gpuMax[i] = b.gpu[i]; } }
    if (b.gpuDa) A.gpuN++; A.aufrufe = Math.max(A.aufrufe, b.aufrufe); A.dreiecke = Math.max(A.dreiecke, b.dreiecke);
    const m = this.median(); if (m && dt > RUCK_MS && dt > m * RUCK_FAKTOR) this.ruckler(b, m); this.dts[this.dtN++ % 120] = dt;
    if (A.dauer >= this.abschnittMs) this.abschliessen();
  }
  ruckler(b, normal) {
    const A = this.A, r1 = (v) => Math.round(v * 10) / 10, werte = (a) => { const o = {}; for (let i = 1; i < N; i++) if (a[i] >= 0.3) o[NAMEN[i]] = r1(a[i]); return o; };
    // Die Karte arbeitet versetzt: Ein zu teures Bild bremst oft erst das nächste oder übernächste
    let g = b; for (const v of [this.ring[(b.t && this.platz(b) + RING - 1) % RING], this.ring[(this.platz(b) + RING - 2) % RING]]) if (v.t < b.t && b.t - v.t < 1000 && v.gpuDa && this.gpuSumme(v) > this.gpuSumme(g)) g = v;
    const nach = this.ring[(this.platz(b) + 1) % RING], l = this.lang.filter(x => x.von < b.t + b.dt && x.bis > b.t), k = b.k, neu = (f) => Math.max(0, nach[f] - b[f]);
    const r = { ms: r1(b.dt), sonst: r1(normal), teile: werte(b.cpu), gpu: werte(g.gpu), layout: r1(Math.min(b.dt, l.reduce((s, x) => s + x.layout, 0))), neu: { shader: neu('shader'), texturen: neu('texturen'), geometrien: neu('geometrien') }, ereignis: b.ereignis, nachricht: b.postMs > 3 ? b.post : '', skript: l[0]?.skript || '', x: k.x, z: k.z };
    A.ruckler++; A.ruckMs += b.dt; A.haenger.push(r); if (A.haenger.length > MAX_HAENGER) A.haenger.splice(A.haenger.reduce((j, x, i, a) => (x.ms < a[j].ms ? i : j), 0), 1);
    this.letzte.unshift({ ...r, um: Date.now(), grund: ursache(r) }); this.letzte.length = Math.min(this.letzte.length, 30);
  }
  platz(b) { return this.ring.indexOf(b); }
  gpuSumme(b) { let s = 0; for (const v of b.gpu) s += v; return s; }
  abschliessen() {
    const A = this.A, d = A.dts.sort((a, b) => a - b), n = d.length, q = (p) => Math.round(d[Math.min(n - 1, Math.floor(n * p))] * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, info = this.renderer?.info;
    const je = (s, max, c) => { const o = {}; if (c) for (let i = 1; i < N; i++) if (max[i] > 0.05) o[NAMEN[i]] = [r2(s[i] / c), r2(max[i])]; return o; };
    const f = { bilder: n, dauer: Math.round(A.dauer), fps: Math.round(n * 1000 / A.dauer), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), teile: je(A.cpu, A.cpuMax, n), gpu: je(A.gpu, A.gpuMax, A.gpuN), ruckler: A.ruckler, ruckMs: Math.round(A.ruckMs), haenger: A.haenger,
      z: { aufrufe: A.aufrufe, dreiecke: A.dreiecke, shader: info?.programs?.length || 0, texturen: info?.memory.textures || 0, geometrien: info?.memory.geometries || 0 }, k: A.k };
    if (n > 60) { const hz = Math.round(1000 / q(0.05)); if (hz > (this.geraet.hz || 0) && hz < 500) this.geraet.hz = hz; } // schnellste Bilder ≈ Takt des Bildschirms
    this.leer(); this.verlauf.push({ um: Date.now(), ...f }); if (this.verlauf.length > VERLAUF) this.verlauf.shift(); this.beiAbschnitt?.(f);
  }
}
export const messung = new Messung();
