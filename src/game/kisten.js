// Kisten im Shop: Man öffnet sie mit Siegpunkten (1 Sieg = 1 Punkt), es gibt nirgends echtes Geld.
// Inhalt einer Kiste sind alle Waren ihrer Kategorien (preis in kosmetik.js) und Dinge, die nur in ihr stecken ({ kiste: '<id>' }).
// Was man schon hat, wird nicht gezogen, eine Kiste bringt also immer etwas Neues. Die Chancen stehen offen im Shop.
// Reine Rechnung ohne Speicher und Oberfläche: kauft und merkt fortschritt.js, zeigt src/ui/lobby.js und src/ui/kisten.js.

/** Gewicht je Seltenheit. Es verteilt sich auf alle noch fehlenden Dinge dieser Seltenheit. */
export const GEWICHT = { common: 40, uncommon: 34, rare: 26, epic: 12, legendary: 4, mythic: 1.5 };
export const KISTEN = [
  { id: 'star', name: 'Starkiste', preis: 2, kats: ['skin', 'emote', 'pose'], rarity: 'epic', farbe: 0x6b2430, metall: 0xc79a4a, desc: 'Berühmte Gesichter, große Gesten. Outfits, Emotes und Siegesposen.' },
  { id: 'flug', name: 'Flugkiste', preis: 1, kats: ['gleiter'], rarity: 'rare', farbe: 0x2c4a66, metall: 0xb3b8bb, desc: 'Alles, was oben bleibt. Oder zumindest langsam fällt.' },
  { id: 'klingen', name: 'Klingenkiste', preis: 2, kats: ['messer'], rarity: 'legendary', farbe: 0x24282b, metall: 0xb5632c, desc: 'Scharf gepackt. Jede Kiste enthält genau ein Messer.' },
  { id: 'waffen', name: 'Waffenkiste', preis: 2, kats: ['waffe'], rarity: 'mythic', farbe: 0x1d2a33, metall: 0xd0a24a, desc: 'Ein Waffen-Skin aus einem der Sets. Nur hier steckt „Zwischen den Welten“.' },
];
export const kisteById = (id) => KISTEN.find(k => k.id === id) || null;

/** Alles, was in der Kiste sein kann: [{ kat, s }]. kategorien = KATEGORIEN aus kosmetik.js */
export const inhalt = (kiste, kategorien) => kiste.kats.flatMap(kat => (kategorien[kat]?.liste || []).filter(s => { const u = kategorien[kat].unlocks[s.id]; return u && (u.preis || u.kiste === kiste.id); }).map(s => ({ kat, s })));

/** Chance (0..1) je Ding einer Auswahl aus inhalt(), in derselben Reihenfolge. */
export function chancen(auswahl) {
  const zahl = {}; for (const { s } of auswahl) zahl[s.rarity] = (zahl[s.rarity] || 0) + 1;
  const summe = Object.keys(zahl).reduce((n, r) => n + GEWICHT[r], 0);
  return auswahl.map(({ s }) => GEWICHT[s.rarity] / summe / zahl[s.rarity]);
}
/** Zufallszahl 0..1 aus dem Zufall des Browsers (nicht vorhersagbar wie Math.random). */
export const wuerfeln = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
/** Eines ziehen; z = Zufallszahl 0..1. Leere Auswahl → null. */
export function ziehe(auswahl, z = wuerfeln()) {
  const c = chancen(auswahl); for (let i = 0; i < c.length; i++) if ((z -= c[i]) < 0) return auswahl[i];
  return auswahl.at(-1) || null;
}
