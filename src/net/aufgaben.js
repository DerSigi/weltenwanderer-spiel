// Tägliche Aufgaben: jeden Tag drei Stück (leicht, mittel, schwer), für alle dieselben, belohnt mit Siegpunkten für den Shop.
// Der Stand steht im Profil unter d.auf (profile.js), diese Datei läuft im Browser und auf dem Server.
// Form: { t: Tag, alt: Punkte früherer Tage, a: { <Aufgabe>: [Stand, erhaltene Punkte] } }
// Die Punkte werden beim Erfüllen festgeschrieben: Wer hier Belohnungen ändert, ändert nichts an schon verdienten Punkten.

export const PUNKTE = { leicht: 1, mittel: 1, schwer: 2 };
const PISTOLEN = ['stechling', 'donnerhahn'], MP = ['wespe'], GEWEHRE = ['grenzer', 'dreischlag'], FLINTEN = ['flintbuechse', 'doppelzorn'], SCHARF = ['falkenauge'], MESSER = ['messer'], MG = ['hornisse'];
export const FERN = 40; // Meter, ab denen eine Eliminierung als weit entfernt zählt
export const NAH = 8; // Meter, bis zu denen sie als nah zählt
const mit = (liste) => (e) => +liste.includes(e.w);
// was = Ereignis (kill, schaden, kiste, zeit, sieg und die aus src/game/aufgabenEreignisse.js), zaehlt(e) = wie viel es bringt (sonst 1), hoechst = bester Einzelwert statt Summe,
// teiler = Anzeige in größeren Einheiten, gruppe = nie zwei Aufgaben derselben Gruppe an einem Tag, wo = geht nur in dieser Spielart (Hinweis für die Anzeige)
export const AUFGABEN = {
  leicht: [
    { id: 'runden', was: 'runde', ziel: 3, text: 'Spiele 3 Runden bis zum Ende' },
    { id: 'kills', was: 'kill', ziel: 10, text: 'Eliminiere 10 Gegner' },
    { id: 'nah', was: 'kill', ziel: 5, text: `Eliminiere 5 Gegner aus weniger als ${NAH} Metern`, zaehlt: (e) => +(e.weit > 0 && e.weit < NAH) },
    { id: 'kisten', was: 'kiste', ziel: 8, text: 'Öffne 8 Kisten', wo: 'Battle Royale' },
    { id: 'schaden', was: 'schaden', ziel: 1500, text: 'Verursache 1.500 Schaden', zaehlt: (e) => e.n },
    { id: 'pistole', was: 'kill', ziel: 4, text: 'Eliminiere 4 Gegner mit Pistole oder Revolver', zaehlt: mit(PISTOLEN) },
    { id: 'zombies', was: 'zombie', ziel: 40, text: 'Erledige 40 Zombies', wo: 'Zombies' },
    { id: 'zeit', was: 'zeit', ziel: 1200, teiler: 60, text: 'Spiele 20 Minuten in Runden', zaehlt: (e) => e.n },
    { id: 'lauf', was: 'kill', ziel: 3, hoechst: true, text: 'Schaffe 3 Eliminierungen, ohne zu sterben', zaehlt: (e) => e.serie },
  ],
  mittel: [
    { id: 'fern', was: 'kill', ziel: 3, gruppe: 'fern', text: `Eliminiere 3 Gegner aus mehr als ${FERN} Metern`, zaehlt: (e) => +(e.weit > FERN) },
    { id: 'flaggen', was: 'flagge', ziel: 2, text: 'Erobere 2 Flaggen', wo: 'Capture the Flag' },
    { id: 'kopf', was: 'kill', ziel: 5, gruppe: 'kopf', text: 'Eliminiere 5 Gegner mit einem Kopftreffer', zaehlt: (e) => +!!e.kopf },
    { id: 'wellen', was: 'welle', ziel: 6, text: 'Überstehe 6 Zombie-Wellen', wo: 'Zombies' },
    { id: 'mg', was: 'kill', ziel: 6, text: 'Eliminiere 6 Gegner mit dem LMG-249', zaehlt: mit(MG) },
    { id: 'sprengsatz', was: 'sprengsatz', ziel: 2, text: 'Lege oder entschärfe 2 Sprengsätze', wo: 'Sprengsatz' },
    { id: 'mp', was: 'kill', ziel: 6, text: 'Eliminiere 6 Gegner mit der Maschinenpistole', zaehlt: mit(MP) },
    { id: 'kontrollen', was: 'kontrolle', ziel: 4, text: 'Erreiche 4 Kontrollpunkte beim Surfen', wo: 'Surf' },
    { id: 'helfen', was: 'helfen', ziel: 2, text: 'Hilf 2 Mitspielern wieder auf', wo: 'Battle Royale im Team, Zombies' },
    { id: 'marken', was: 'marke', ziel: 8, text: 'Hebe 8 Marken auf', wo: 'Marken sammeln' },
    { id: 'messer', was: 'kill', ziel: 3, gruppe: 'messer', text: 'Eliminiere 3 Gegner mit dem Messer', zaehlt: mit(MESSER) },
    { id: 'gewehr', was: 'kill', ziel: 10, text: 'Eliminiere 10 Gegner mit AR-556 oder BR-7', zaehlt: mit(GEWEHRE) },
    { id: 'flinte', was: 'kill', ziel: 5, gruppe: 'flinte', text: 'Eliminiere 5 Gegner mit einer Schrotflinte', zaehlt: mit(FLINTEN) },
  ],
  schwer: [
    { id: 'royale', was: 'sieg', ziel: 1, text: 'Gewinne eine Runde Battle Royale', wo: 'Battle Royale', zaehlt: (e) => +(e.art === 'royale') },
    { id: 'scharf', was: 'kill', ziel: 4, gruppe: 'fern', text: 'Eliminiere 4 Gegner mit dem Scharfschützengewehr', zaehlt: mit(SCHARF) },
    { id: 'arten', was: 'kill', ziel: 4, hoechst: true, text: 'Eliminiere Gegner mit 4 verschiedenen Waffen in einer Runde', zaehlt: (e) => e.arten },
    { id: 'flinteviel', was: 'kill', ziel: 10, gruppe: 'flinte', text: 'Eliminiere 10 Gegner mit einer Schrotflinte', zaehlt: mit(FLINTEN) }, // Platz der Aufgabe mit den Bordwaffen (kanone, turmmg, bordkanone), die ohne Panzer und Jagdflugzeug im Battle Royale (#217) nicht zu schaffen ist
    { id: 'kopfviel', was: 'kill', ziel: 12, gruppe: 'kopf', text: 'Eliminiere 12 Gegner mit einem Kopftreffer', zaehlt: (e) => +!!e.kopf },
    { id: 'gungame', was: 'sieg', ziel: 1, text: 'Gewinne eine Runde Gungame', wo: 'Gungame', zaehlt: (e) => +(e.art === 'gungame') },
    { id: 'laufviel', was: 'kill', ziel: 8, hoechst: true, text: 'Schaffe 8 Eliminierungen, ohne zu sterben', zaehlt: (e) => e.serie },
    { id: 'hinten', was: 'kill', ziel: 3, gruppe: 'messer', text: 'Eliminiere 3 Gegner mit dem Messer von hinten', zaehlt: (e) => +(e.w === 'messer' && !!e.hinten) },
    { id: 'siege', was: 'sieg', ziel: 2, text: 'Gewinne 2 Runden' },
    { id: 'serie', was: 'kill', ziel: 12, hoechst: true, text: 'Schaffe 12 Eliminierungen in einer Runde', zaehlt: (e) => e.runde },
    { id: 'welle', was: 'welle', ziel: 8, hoechst: true, text: 'Überstehe 8 Zombie-Wellen in einer Runde', wo: 'Zombies', zaehlt: (e) => e.runde },
    { id: 'fernviel', was: 'kill', ziel: 8, gruppe: 'fern', text: `Eliminiere 8 Gegner aus mehr als ${FERN} Metern`, zaehlt: (e) => +(e.weit > FERN) },
    { id: 'messerviel', was: 'kill', ziel: 8, gruppe: 'messer', text: 'Eliminiere 8 Gegner mit dem Messer', zaehlt: mit(MESSER) },
    { id: 'kopffern', was: 'kill', ziel: 3, gruppe: 'kopf', text: `Eliminiere 3 Gegner mit einem Kopftreffer aus mehr als ${FERN} Metern`, zaehlt: (e) => +(!!e.kopf && e.weit > FERN) },
  ],
};
const TAG_MS = 864e5;
/** Laufende Nummer des Kalendertags, gewechselt wird um Mitternacht Ortszeit. */
export const tagNr = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / TAG_MS);
/** Die drei Aufgaben eines Tages. Jede Liste läuft der Reihe nach durch, die Längen sind teilerfremd, also wechseln die Kombinationen lange.
 *  Die schwere wird übersprungen, wenn sie zur mittleren zu ähnlich ist oder eine zweite Spielart verlangen würde. */
export function aufgabenFuer(tag) {
  const nimm = (stufe, i) => { const l = AUFGABEN[stufe]; return { ...l[i % l.length], stufe, punkte: PUNKTE[stufe] }; };
  const l = nimm('leicht', tag), m = nimm('mittel', tag); let i = tag, s; do s = nimm('schwer', i++); while (s.gruppe && s.gruppe === m.gruppe || s.wo && (l.wo || m.wo));
  return [l, m, s];
}

export const leererStand = () => ({ t: 0, alt: 0, a: {} });
const zahl = (v, max) => { v = Math.floor(+v); return Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0; };
const heutePunkte = (s) => Object.values(s.a).reduce((n, [, p]) => n + p, 0);
/** Alle Siegpunkte, die Aufgaben je gebracht haben */
export const punkteAus = (s) => s.alt + heutePunkte(s);
const abgeschlossen = (s) => ({ t: 0, alt: punkteAus(s), a: {} });
/** Unbekanntes säubern. Ein Tag aus der Zukunft (verstellte Uhr) wird abgeschlossen, sonst bliebe das Konto dort hängen. */
export function cleanAufgaben(s, jetzt = Date.now()) {
  const r = { t: zahl(s?.t, 1e6), alt: zahl(s?.alt, 1e6), a: {} };
  for (const [id, z] of Object.entries(s?.a && typeof s.a === 'object' ? s.a : {}).slice(0, 6)) if (/^[a-z]{2,16}$/.test(id) && id !== 'constructor' && Array.isArray(z)) r.a[id] = [zahl(z[0], 1e6), zahl(z[1], 10)];
  return r.t > Math.floor(jetzt / TAG_MS) + 1 ? abgeschlossen(r) : r;
}
/** Zwei Stände zusammenführen: am selben Tag zählt je Aufgabe der größere Wert, sonst der neuere Tag; verdiente Punkte bleiben. */
export function mergeAufgaben(a, b) {
  a = cleanAufgaben(a); b = cleanAufgaben(b);
  if (a.t !== b.t) { const [neu, alt] = a.t > b.t ? [a, b] : [b, a]; return { ...neu, alt: Math.max(neu.alt, punkteAus(alt)) }; }
  const r = { t: a.t, alt: Math.max(a.alt, b.alt), a: { ...a.a } };
  for (const [id, z] of Object.entries(b.a)) r.a[id] = r.a[id] ? r.a[id].map((v, i) => Math.max(v, z[i])) : z;
  return r;
}
/** Neuer Tag: verdiente Punkte sichern und von vorn beginnen. Eine zurückgestellte Uhr bringt keine zweite Runde Aufgaben. */
export function tagesWechsel(s, tag = tagNr()) { return tag > s.t ? { ...abgeschlossen(s), t: tag } : s; }
/** Ereignis verbuchen (verändert s). → { geaendert, fertig: [Aufgabe, …] } mit den gerade geschafften Aufgaben */
export function melde(s, e) {
  const fertig = []; let geaendert = false;
  for (const a of aufgabenFuer(s.t)) {
    const z = s.a[a.id] || [0, 0]; if (a.was !== e.was || z[1]) continue;
    const n = a.zaehlt ? a.zaehlt(e) : 1; if (!(n > 0)) continue;
    const stand = Math.min(a.ziel, Math.floor(a.hoechst ? Math.max(z[0], n) : z[0] + n)); if (stand === z[0]) continue;
    s.a[a.id] = [stand, stand >= a.ziel ? a.punkte : 0]; geaendert = true; if (stand >= a.ziel) fertig.push(a);
  }
  return { geaendert, fertig };
}
