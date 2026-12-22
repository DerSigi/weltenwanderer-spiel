// Geräusche beim Entschärfen des Sprengsatzes: Koffer öffnen, schrauben, Tastenfeld, Drähte durchtrennen, dazu Abbruch und Erfolg.
// `hand` und `zange` laufen genau so lange wie das Entschärfen, der letzte Schnitt fällt mit dem Ende zusammen.
import { ZANGE_MS } from '../net/bombe.js';
const REICHWEITE = 7, LAUT = { hand: 0.6, zange: 0.6, abbruch: 0.35, fertig: 0.5 }; // m bis zur halben Lautstärke
const LANGE = new Set(['hand', 'zange']); // folgen der Zeitlupe Bild für Bild, die kurzen Klänge werden nur etwas tiefer
const WARTEN = 150, KURZ = 600; // ms: so lange kann nach dem Loslassen noch die Erfolgsmeldung kommen; kürzere Versuche enden still

export class Bombenklang {
  /** dateien: { hand, zange, abbruch, fertig } als url */
  constructor(sound, dateien) {
    this.sound = sound; this.puffer = {}; this.laufend = null; this.offen = null; this.tempo = 1; // tempo < 1: Zeitlupe der Wiederholung
    sound.beimStart(() => { for (const [n, u] of Object.entries(dateien)) sound.entpacke(u).then(p => { this.puffer[n] = p; }).catch(e => console.warn('Klang nicht ladbar: Sprengsatz', n, e)); });
  }
  laut(name, at) { return this.sound.stumm ? 0 : LAUT[name] / (1 + this.sound.dist(at) / REICHWEITE); }
  /** at = null: eigenes Geräusch ohne Richtung. ab = Stelle in der Datei (s). */
  spiele(name, at, ab = 0) {
    const c = this.sound.ctx, tempo = LANGE.has(name) ? this.tempo : Math.max(0.6, this.tempo), p = this.puffer[name]; if (!c || !p || ab >= p.duration) return null;
    const q = c.createBufferSource(), g = c.createGain(); q.buffer = p; q.playbackRate.value = tempo; g.gain.value = this.laut(name, at);
    q.connect(g).connect(this.sound.out(at, (p.duration - ab) / Math.min(1, tempo))); q.start(c.currentTime, ab); return { name, q, g, at };
  }
  /** Spieler id beginnt. dauer = ganze Dauer, vergangen = schon verstrichen (ms, bei Netzverzögerung). */
  start(id, dauer, vergangen, at) {
    this.stopp(); const s = this.spiele(dauer <= ZANGE_MS ? 'zange' : 'hand', at, vergangen < 250 ? 0 : vergangen / 1000); this.laufend = { id, at, t: performance.now(), s };
  }
  /** Losgelassen, getroffen oder fertig: Der Server meldet beides gleich, deshalb klingt der Abbruch erst, wenn kein Erfolg folgt. */
  ende(id) { const l = this.laufend; if (l?.id !== id) return; const jetzt = performance.now(); this.stopp(); if (jetzt - l.t > KURZ) this.offen = { at: l.at, t: jetzt + WARTEN }; }
  fertig(at) { this.stopp(); this.spiele('fertig', at); }
  /** Sofort still, ohne Abbruchgeräusch. */
  stopp() { const s = this.laufend?.s; this.laufend = this.offen = null; if (s) { const t = this.sound.ctx.currentTime; s.g.gain.setTargetAtTime(0, t, 0.02); s.q.stop(t + 0.15); } }
  /** Jedes Bild: Lautstärke nach Entfernung und Tempo führen. */
  schritt() {
    const s = this.laufend?.s; if (s) { const t = this.sound.ctx.currentTime; s.g.gain.setTargetAtTime(this.laut(s.name, s.at), t, 0.04); s.q.playbackRate.value = this.tempo; }
    if (this.offen && performance.now() > this.offen.t) { const { at } = this.offen; this.offen = null; this.spiele('abbruch', at); }
  }
}
