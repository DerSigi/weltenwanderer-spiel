// Truhen: leises Klingen geschlossener Truhen in der Nähe, dazu das Öffnen von Truhen und Munitionskisten, alles aus Aufnahmen (klaenge/truhe_*).
const LAUT = { truhe: 0.16, kiste: 0.14, nah: 0.055 }, WEIT = { truhe: 30, kiste: 25 }, REICHWEITE = 9; // Lautstärke; Hörweite beim Öffnen (m), danach still; m bis zur halben Lautstärke
const HOERWEITE = 13, ETAGE = 2.6, STIMMEN = 2, RAND = 0.1;             // m, so weit klingt eine geschlossene Truhe; m Höhe, darüber liegt sie in einem anderen Stockwerk; s Überhang der Schleife vorn und hinten

export class Truhenklang {
  /** dateien: { truhe: [url], kiste: [url], nah: url } */
  constructor(sound, dateien) {
    this.sound = sound; this.puffer = {}; this.stimmen = new Map(); this.zuletzt = -1;
    const lade = (name, urls) => Promise.all(urls.map(u => sound.entpacke(u))).then(p => { this.puffer[name] = p; }).catch(e => console.warn('Klang nicht ladbar: Truhe', name, e));
    sound.beimStart(() => { lade('truhe', dateien.truhe); lade('kiste', dateien.kiste); lade('nah', [dateien.nah]); });
  }
  /** kind: chest | crate. at = null: selbst geöffnet, ohne Richtung. src = Kennung für die Geräusch-Anzeige. */
  oeffne(kind, at = null, src = null) {
    const S = this.sound, c = S.ctx, name = kind === 'chest' ? 'truhe' : 'kiste', liste = this.puffer[name]; if (!c || S.stumm || !liste) return;
    const dist = S.dist(at), k = Math.max(0, 1 - dist / WEIT[name]) / (1 + dist / REICHWEITE); if (k <= 0) return; if (at) S.emit('chest', at, k, src);
    let i = Math.random() * liste.length | 0; if (i === this.zuletzt) i = (i + 1) % liste.length; this.zuletzt = i; // nie zweimal dieselbe Aufnahme
    const q = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); q.buffer = liste[i]; q.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = LAUT[name] * k;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = Math.max(900, 18000 / (1 + dist / 14));
    q.connect(g).connect(lp).connect(S.out(at, q.buffer.duration / q.playbackRate.value)); q.start();
  }
  /** Lautstärke des Klingens einer Truhe c für das Ohr. */
  naehe(c) {
    const o = this.sound.ear; if (!o || c.opened || c.kind !== 'chest' || Math.abs(c.y + 1.2 - o.y) > ETAGE) return 0;
    const d = Math.hypot(c.x - o.x, c.z - o.z); return d >= HOERWEITE ? 0 : (1 - d / HOERWEITE) ** 1.5;
  }
  /** Jedes Bild. kisten = Kisten im Umkreis, an = false: still (Lobby, Wiederholung). */
  schritt(kisten, an = true) {
    const S = this.sound, c = S.ctx, p = this.puffer.nah?.[0]; if (!c || !p) return; const nah = [];
    if (an && !S.stumm) for (const k of kisten) { const n = this.naehe(k); if (n > 0) nah.push([n, k]); }
    nah.sort((a, b) => b[0] - a[0]); nah.length = Math.min(nah.length, STIMMEN); const t = c.currentTime;
    for (const [id, s] of this.stimmen) if (!nah.some(([, k]) => k.cid === id)) { s.g.gain.setTargetAtTime(0, t, 0.12); s.q.stop(t + 0.7); setTimeout(() => s.p.disconnect(), 900); this.stimmen.delete(id); }
    for (const [n, k] of nah) {
      let s = this.stimmen.get(k.cid);
      if (!s) {
        const q = c.createBufferSource(), g = c.createGain(), pan = c.createPanner(); q.buffer = p; q.loop = true; q.loopStart = RAND; q.loopEnd = RAND + Math.round(p.duration - 2 * RAND); g.gain.value = 0;
        pan.panningModel = S.settings?.hrtf ? 'HRTF' : 'equalpower'; pan.distanceModel = 'linear'; pan.rolloffFactor = 0;
        if (pan.positionX) { pan.positionX.value = k.x; pan.positionY.value = k.y + 0.5; pan.positionZ.value = k.z; } else pan.setPosition(k.x, k.y + 0.5, k.z);
        q.connect(g).connect(pan).connect(S.groups.world); q.start(t, RAND + Math.random() * (p.duration - 2 * RAND)); this.stimmen.set(k.cid, s = { q, g, p: pan });
      }
      s.g.gain.setTargetAtTime(LAUT.nah * n, t, 0.1);
    }
  }
}
