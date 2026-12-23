// Persönlichkeiten der Bots. Jeder Bot bekommt eine Art und kleine eigene Abweichungen, danach richten sich Mut, Abstand, Deckung,
// Beutehunger, Fahrzeuge, Waffenwahl und wie viel er im Teamchat redet. Alle Werte 0 bis 1, wo nichts anderes steht.
//   mut      wie schlecht es stehen darf, bevor er flieht      druck    rückt im Gefecht nach vorn statt Abstand zu halten
//   flucht   ab so wenig Leben + Schild sucht er das Weite      weite    Wunschabstand im Gefecht (Faktor auf den der Waffe)
//   deckung  sucht im Gefecht Deckung                           lauer    legt sich nach einem Weg auf die Lauer
//   gier     wie viel Ausrüstung er will, bevor er kämpfen geht neugier  geht Schüssen nach
//   fahrt    nimmt Fahrzeuge                                    turm     fährt mit der Seilwinde auf Türme
//   koennen  Treffsicherheit (Faktor)                           reaktion Millisekunden, bis er einen Gegner bemerkt
//   hilfe    beeilt sich für Teammitglieder                     rede     redet im Teamchat
//   sprung   hüpft im Gefecht                                   waffen   Vorlieben (Zuschlag auf den Wert)
export const TYPEN = {
  angsthase: { name: 'vorsichtig', mut: 0.15, druck: 0.05, flucht: 70, weite: 1.35, deckung: 0.95, lauer: 0.7, gier: 0.8, neugier: 0.02, fahrt: 0.6, turm: 0.1, koennen: 0.85, reaktion: 650, hilfe: 0.5, rede: 0.7, sprung: 0.1, waffen: { dreischlag: 1, falkenauge: 1 }, gruss: 'Ich halte mich lieber im Hintergrund. Pass bitte auf mich auf!' },
  stuermer: { name: 'stürmisch', mut: 0.8, druck: 0.95, flucht: 22, weite: 0.55, deckung: 0.25, lauer: 0.05, gier: 0.35, neugier: 0.8, fahrt: 0.7, turm: 0.02, koennen: 0.98, reaktion: 450, hilfe: 0.7, rede: 0.7, sprung: 0.6, waffen: { wespe: 1.5, doppelzorn: 2, flintbuechse: 1.5 }, gruss: 'Los geht’s, ich gehe vor!' },
  draufgaenger: { name: 'aggressiv', mut: 1, druck: 0.75, flucht: 8, weite: 0.75, deckung: 0.15, lauer: 0.02, gier: 0.2, neugier: 0.95, fahrt: 0.85, turm: 0.02, koennen: 0.95, reaktion: 490, hilfe: 0.35, rede: 0.5, sprung: 0.5, waffen: { hornisse: 1.5, grenzer: 0.5, doppelzorn: 1 }, gruss: 'Wo sind die Gegner? Ich will was zu tun haben.' },
  lauerer: { name: 'passiv', mut: 0.45, druck: 0.05, flucht: 45, weite: 1.1, deckung: 0.85, lauer: 0.95, gier: 0.55, neugier: 0.05, fahrt: 0.25, turm: 0.35, koennen: 1.02, reaktion: 520, hilfe: 0.5, rede: 0.3, sprung: 0.05, waffen: { doppelzorn: 0.5, grenzer: 0.5 }, gruss: 'Ruhig bleiben, die kommen schon zu uns.' },
  taktiker: { name: 'taktisch', mut: 0.6, druck: 0.45, flucht: 45, weite: 1, deckung: 0.75, lauer: 0.3, gier: 0.6, neugier: 0.4, fahrt: 0.5, turm: 0.15, koennen: 1.08, reaktion: 470, hilfe: 0.85, rede: 0.8, sprung: 0.2, waffen: { grenzer: 1, dreischlag: 1, sternbrecher: 1 }, gruss: 'Setzt Markierungen, dann ziehen wir zusammen.' },
  schuetze: { name: 'Scharfschütze', mut: 0.5, druck: 0.08, flucht: 50, weite: 1.6, deckung: 0.8, lauer: 0.7, gier: 0.6, neugier: 0.2, fahrt: 0.35, turm: 0.85, koennen: 1.15, reaktion: 540, hilfe: 0.5, rede: 0.45, sprung: 0.05, waffen: { falkenauge: 3, dreischlag: 2, sternbrecher: 1 }, gruss: 'Ich gebe euch aus der Ferne Deckung.' },
  sammler: { name: 'Sammler', mut: 0.45, druck: 0.2, flucht: 50, weite: 1, deckung: 0.6, lauer: 0.15, gier: 1, neugier: 0.15, fahrt: 0.5, turm: 0.1, koennen: 0.92, reaktion: 560, hilfe: 0.55, rede: 0.6, sprung: 0.2, waffen: {}, gruss: 'Erst mal alle Truhen, dann der Rest. Sagt, was ihr braucht!' },
  helfer: { name: 'Teamspieler', mut: 0.6, druck: 0.35, flucht: 40, weite: 0.95, deckung: 0.6, lauer: 0.1, gier: 0.5, neugier: 0.3, fahrt: 0.6, turm: 0.05, koennen: 1, reaktion: 500, hilfe: 1, rede: 1, sprung: 0.2, waffen: { wespe: 0.5, hornisse: 0.5 }, gruss: 'Ich bleibe bei euch. Ruft, wenn ihr was braucht!' },
};
export const TYP_IDS = Object.keys(TYPEN);

const FEST = new Set(['name', 'waffen', 'gruss', 'flucht', 'reaktion', 'weite', 'koennen']);
/** Persönlichkeit mit leichten eigenen Abweichungen, damit zwei Stürmer nicht gleich spielen. */
export function neuerTyp(id = TYP_IDS[Math.floor(Math.random() * TYP_IDS.length)]) {
  const t = { ...TYPEN[id], id }, w = () => Math.random() - 0.5;
  for (const k in t) if (typeof t[k] === 'number' && !FEST.has(k)) t[k] = Math.max(0, Math.min(1, t[k] + w() * 0.2));
  t.flucht *= 1 + w() * 0.3; t.weite *= 1 + w() * 0.25; t.reaktion *= 1 + w() * 0.4; t.koennen *= 1 + w() * 0.24;
  return t;
}
