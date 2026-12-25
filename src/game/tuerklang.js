// Türgeräusche aus Aufnahmen echter Türen: Klinke und Scharnier beim Öffnen, Aufprall und Schloss beim Schließen.
// Jede Tür behält ihren eigenen Klang (Variante und Tonhöhe aus der Kennung). Der Aufprall steckt in der Datei an der Stelle, an der das Blatt zu ist.
const REICHWEITE = 9, LAUT = 0.14, MAX_STIMMEN = 12; // m bis zur halben Lautstärke; gleichzeitig klingende Türen, darüber entfallen die leiseren
// Hörweite in m, danach ist es still. Öffnen ist leiser und trägt nur OEFFNEN davon. Zum Vergleich: Schritte 45 m.
export const HOERWEITE = { holz: 30, stahl: 40, gitter: 40, scheune: 45, tor: 60 }; const OEFFNEN = 0.75;

/** Bauart nach Türblatt (BLATT in buildings/beweglich.js) und Bedienart. */
export const tuerBauart = (t) => t.typ === 'haus' ? (t.blatt === 'stahl' || t.blatt === 'gitter' ? t.blatt : 'holz') : t.typ;

export class Tuerklang {
  /** dateien: { bauart: { auf: [url], zu: [url] } } */
  constructor(sound, dateien) { this.sound = sound; this.dateien = dateien; this.puffer = {}; this.stimmen = []; sound.beimStart(() => this.lade()); }
  lade() {
    for (const [art, k] of Object.entries(this.dateien)) for (const was of ['auf', 'zu'])
      Promise.all(k[was].map(u => this.sound.entpacke(u))).then(p => { (this.puffer[art] ??= {})[was] = p; }).catch(e => console.warn('Klang nicht ladbar: Tür', art, was, e));
  }
  /** Anteil der Lautstärke in dist Metern, 0 = nicht zu hören. */
  staerke(t, auf, dist) { return Math.max(0, 1 - dist / (HOERWEITE[tuerBauart(t)] * (auf ? OEFFNEN : 1))) / (1 + dist / REICHWEITE); }
  /** Tür t mit Kennung id geht auf oder zu. at = Ort des Geräuschs. */
  spiele(t, id, auf, at) {
    const S = this.sound, c = S.ctx, liste = this.puffer[tuerBauart(t)]?.[auf ? 'auf' : 'zu']; if (!c || !liste) return;
    const dist = S.dist(at), vol = LAUT * this.staerke(t, auf, dist), jetzt = c.currentTime; if (vol <= 0) return;
    this.stimmen = this.stimmen.filter(s => s.ende > jetzt);
    if (this.stimmen.length >= MAX_STIMMEN) { const l = this.stimmen.reduce((a, b) => b.vol < a.vol ? b : a); if (l.vol >= vol) return; this.beende(l); }
    for (const s of this.stimmen) if (s.id === id) this.beende(s); // gleich wieder zugeschlagen: das Knarren bricht ab
    const q = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); q.buffer = liste[id % liste.length]; q.playbackRate.value = 0.95 + (id * 37 % 11) / 100;
    g.gain.value = vol; lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = Math.max(900, 18000 / (1 + dist / 14)); // die Luft und Wände schlucken Höhen
    const dauer = q.buffer.duration / q.playbackRate.value; q.connect(g).connect(lp).connect(S.out(at, dauer)); q.start(jetzt);
    this.stimmen.push({ id, g, vol, ende: jetzt + dauer });
  }
  beende(s) { s.ende = 0; s.g.gain.setTargetAtTime(0, this.sound.ctx.currentTime, 0.03); }
}
