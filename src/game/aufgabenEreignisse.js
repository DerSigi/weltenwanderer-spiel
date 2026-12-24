// Was in der Runde passiert, als Ereignisse für die täglichen Aufgaben (src/net/aufgaben.js): liest die Nachrichten des Servers mit
// und merkt sich, was über einen Augenblick hinausgeht (Serie ohne Tod, Waffen dieser Runde, überstandene Wellen).
// Schaden, Kisten, Zeit und Siege meldet main.js selbst, Kontrollpunkte der Surf-Client.

/** me = eigener Spieler, melde(e) = Ereignis verbuchen (zählt nur, wer an der Runde teilnimmt) */
export function createAufgabenEreignisse({ me, melde }) {
  let serie = 0, wellen = 0, kampf = 0; const waffen = new Set();
  const neu = () => { serie = wellen = kampf = 0; waffen.clear(); };
  return {
    /** Jede Nachricht genau einmal, bevor das Spiel sie auswertet */
    nachricht(m) {
      switch (m.t) {
        case 'welcome': case 'phase': neu(); break;
        case 'kill': if (m.victim === me.id) serie = 0; break;
        case 'end': melde({ was: 'runde' }); break;
        case 'flagge': if (m.was === 'erobert' && m.id === me.id) melde({ was: 'flagge' }); break;
        case 'markeWeg': if (m.von === me.id) melde({ was: 'marke' }); break;
        case 'bombe': if ((m.was === 'gelegt' || m.was === 'entschaerft') && m.id === me.id) melde({ was: 'sprengsatz' }); break;
        case 'revived': if (m.by === me.id && m.id !== me.id) melde({ was: 'helfen' }); break;
        case 'welle': // kommt je Welle mehrmals; überstanden ist sie, wenn auf den Kampf die Pause folgt
          if (m.w.phase === 'kampf') kampf = m.w.nr; else if (kampf && kampf === m.w.nr) { kampf = 0; melde({ was: 'welle', runde: ++wellen }); } break;
      }
    },
    /** Eigene Eliminierung. v = Opfer; meinTreffer = mein letzter Treffer an ihm, beim Messer heißt „kopf“: von hinten */
    kill(v, w) {
      if (v?.zombie) { melde({ was: 'zombie' }); return; }
      const t = v?.meinTreffer, passt = t && t.w === w; if (w) waffen.add(w);
      melde({ was: 'kill', w, runde: me.kills, serie: ++serie, arten: waffen.size, weit: passt ? t.weit : 0, kopf: passt && w !== 'messer' && t.kopf, hinten: passt && w === 'messer' && t.kopf });
    },
  };
}
