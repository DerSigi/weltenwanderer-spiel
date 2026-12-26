// Töne für eigene Treffer, passend zu den Marken in src/ui/treffermarke.js. Echte Aufnahmen, kurz und trocken, damit sie auch bei Dauerfeuer nicht nerven.
// Alle haben einen scharfen Anschlag über einem tiefen Körper (Torbens Wunsch: schärfer, tiefer, nicht dumpf). Leben = harter Schlag, Schild = Glas,
// Rüstung = Metall, Kopf = heller Metallschlag dazu, Bruch = Splitter, Ausschaltung = tiefer Doppelschlag. Klang ändern: tools/trefferklaenge.py. Lautstärke: Gruppe „Eigene Aktionen und Menü“.
const LAUT = { leben: 0.48, schild: 0.38, ruestung: 0.4, kopf: 0.5, bruch_schild: 0.6, bruch_ruestung: 0.5, kill: 0.85 };
const ABSTAND = 0.035; // s: Treffer in kürzerem Abstand klingen als einer

/** sound = Sound-Instanz (sound.js), dateien: { leben: [url, …], … } aus trefferklangDateien.js */
export function createTrefferklang(sound, dateien) {
  const puffer = {}, zuletzt = {}; let naechster = 0;
  /** MP3 beginnt je nach Browser mit etwas Stille: Einsatz suchen, damit der Anschlag sofort kommt */
  async function lade(url) { const buffer = await sound.entpacke(url), d = buffer.getChannelData(0); let spitze = 0, i = 0; for (const v of d) spitze = Math.max(spitze, Math.abs(v)); while (i < d.length && Math.abs(d[i]) < spitze * 0.08) i++; return { buffer, start: Math.max(0, i / buffer.sampleRate - 0.0005) }; }
  const geladen = new Promise(fertig => sound.beimStart(() => fertig(Promise.all(Object.entries(dateien).map(([n, urls]) => Promise.all(urls.map(lade)).then(p => { puffer[n] = p; }).catch(e => console.warn('Klang nicht ladbar: Treffer', n, e)))))));
  /** Mehrere Fassungen wechseln sich ab, dazu kleine Unterschiede in der Tonhöhe */
  function spiele(name, laut = 1, wann = 0) {
    const c = sound.ctx, liste = puffer[name]; if (!c || !liste || sound.stumm) return;
    const i = zuletzt[name] = ((zuletzt[name] ?? -1) + 1) % liste.length, s = liste[i], q = c.createBufferSource(), g = c.createGain();
    q.buffer = s.buffer; q.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = LAUT[name] * laut;
    q.connect(g).connect(sound.out(null, wann + s.buffer.duration / 0.97, 'ui')); q.start(c.currentTime + wann, s.start);
  }
  return {
    geladen,
    treffer(art = 'leben', kopf = false) {
      if (!sound.ctx) return; const jetzt = sound.ctx.currentTime; if (jetzt < naechster) return; naechster = jetzt + ABSTAND;
      if (kopf) { spiele('kopf'); if (art !== 'leben') spiele(art, 0.5); } else spiele(LAUT[art] ? art : 'leben');
    },
    /** Schild oder Rüstungsteil des Gegners ist gerade zerbrochen */
    bruch(art = 'schild') { spiele('bruch_' + art); },
    kill(kopf = false) { spiele('kill'); if (kopf) spiele('kopf', 0.7, 0.11); }, // der helle Schlag fällt auf den zweiten der Ausschaltung
  };
}
