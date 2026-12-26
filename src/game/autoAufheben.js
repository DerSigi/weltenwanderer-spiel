// Munition hebt sich beim Drüberlaufen selbst auf: passende zu den getragenen Waffen schon aus etwas Entfernung, übrige nur direkt vor den Füßen.
// Was man selbst abgelegt hat (Feld `von` am Gegenstand), bleibt liegen, bis man einmal weg war. Sonst ließe sich für Mitspieler nichts ablegen.
export const NAH = 1.3, PASSEND = 2.4, WEG = 6, NOCHMAL = 1500; // m, m, m, ms bis zum nächsten Versuch

/** ich = eigene Spieler-ID, passt(sorte) = Waffe dafür dabei?, platz(sorte) = wie viel noch passt */
export function createAutoAufheben({ ich, passt, platz }) {
  const versucht = new Map(), verlassen = new Set();
  return {
    /** Jetzt aufheben? it = Gegenstand, d = Entfernung (Stockwerke zählen mit), jetzt in ms */
    nimm(it, d, jetzt) {
      if (it.k !== 'a') return false;
      if (it.von === ich() && !verlassen.has(it.id)) { if (d > WEG) verlassen.add(it.id); return false; }
      if (d >= (passt(it.a) ? PASSEND : NAH) || !(platz(it.a) > 0) || jetzt - (versucht.get(it.id) ?? -Infinity) < NOCHMAL) return false;
      versucht.set(it.id, jetzt); return true;
    },
    vergiss(id) { versucht.delete(id); verlassen.delete(id); },
  };
}
