// Zombie-Arten und Wellen des Zombie-Modus. Vom Server (zombies.js, zombieHirn.js) und vom Client (Größe, Aussehen, Stimme) benutzt.
//   leben   Lebenspunkte in Welle 1        tempo   m/s in Welle 1            schaden  je Treffer in Welle 1
//   ausholen/takt  ms bis zum Treffer / bis zum nächsten Schlag              groesse  Maßstab der Figur
//   sold    Belohnung (60 % für den letzten Treffer, 40 % nach Schadensanteil) spuckt  wirft Säure aus der Entfernung
export const ARTEN = {
  schlurfer: { name: 'Schlurfer', leben: 70, tempo: 2.5, schaden: 14, ausholen: 480, takt: 1300, groesse: 1, sold: 90 },
  laeufer: { name: 'Läufer', leben: 45, tempo: 5.0, schaden: 11, ausholen: 320, takt: 950, groesse: 0.96, sold: 110 },
  spucker: { name: 'Spucker', leben: 80, tempo: 2.6, schaden: 18, ausholen: 480, takt: 1300, groesse: 1, sold: 140, spuckt: true },
  brocken: { name: 'Brocken', leben: 330, tempo: 2.2, schaden: 34, ausholen: 650, takt: 1700, groesse: 1.14, sold: 260 },
  koloss: { name: 'Koloss', leben: 1200, tempo: 2.9, schaden: 48, ausholen: 750, takt: 1800, groesse: 1.28, sold: 900 },
};
export const ART_IDS = Object.keys(ARTEN);
export const SIEG_WELLE = 10;   // so viele überstandene Wellen zählen als Sieg
export const KOLOSS_ALLE = 5;   // jede fünfte Welle bringt mindestens einen Koloss
export const HOECHSTENS = 36;   // gleichzeitig lebende Zombies (Rechenzeit und Bildrate)

/** Wie viel stärker Zombies in Welle nr sind als in der ersten. */
export const lebenFaktor = (nr) => 1 + 0.13 * (nr - 1), schadenFaktor = (nr) => Math.min(2.4, 1 + 0.06 * (nr - 1)), tempoFaktor = (nr) => Math.min(1.45, 1 + 0.03 * (nr - 1));
/** Zahl der Zombies, leute = Überlebende (Menschen und Bots). */
export const wellenGroesse = (nr, leute) => Math.round((6 + 3 * nr) * (0.6 + 0.4 * Math.max(1, leute)));
export const gleichzeitig = (nr, leute) => Math.min(HOECHSTENS, 8 + nr + 4 * Math.max(1, leute));
/** Arten einer Welle in der Reihenfolge ihres Auftritts. zufall() liefert 0…1. */
export function welle(nr, leute, zufall = Math.random) {
  const n = wellenGroesse(nr, leute), l = [], dazu = (art, k) => { for (let i = 0; i < k && l.length < n; i++) l.push(art); };
  if (nr >= 5) dazu('brocken', Math.max(1, Math.round(n * Math.min(0.12, 0.02 * (nr - 3)))));
  if (nr >= 4) dazu('spucker', Math.max(1, Math.round(n * Math.min(0.14, 0.03 * (nr - 2)))));
  if (nr >= 3) dazu('laeufer', Math.round(n * Math.min(0.4, 0.08 * (nr - 1))));
  while (l.length < n) l.push('schlurfer');
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  if (nr % KOLOSS_ALLE === 0) { const k = Math.min(4, Math.ceil(nr / 10) + (leute > 4 ? 1 : 0)); for (let i = 0; i < k; i++) l.splice(Math.floor(l.length * (0.4 + 0.2 * i)), 0, 'koloss'); }
  return l;
}
