// Alle Werte der Aufträge, Händler, Rückkehr, Ereignisse und Lieferungen vom Himmel im Battle Royale.
// Server, Bots und Client lesen dieselbe Liste. Zeiten in ms, Strecken in m, Preise und Lohn in Wegmünzen.
// Eine Runde dauert rund acht Minuten (ZONE_PHASES in gamelogic.js), danach richten sich die Fristen.

export const MUENZEN = {
  truhe: { chance: 0.65, von: 10, bis: 25 },
  kiste: { chance: 0.25, von: 5, bis: 10 },
  abschuss: 25,           // für jede Eliminierung, dazu alles, was der Gegner bei sich trug
};

export const AUFTRAG = {
  frist: { kopfgeld: 150000, lieferung: 130000, tresor: 130000 },
  lohn: { kopfgeld: 100, lieferung: 80, tresor: 60 }, // je lebendes Teammitglied
  trost: 0.4,             // Kopfgeld: Anteil, wenn jemand anders die Zielperson erwischt
  ueberlebt: 40,          // bekommt die Zielperson, wenn sie die Frist übersteht
  abgefangen: 40,         // für das Ausschalten eines Boten, der ein Paket trägt
  peilung: 4000, unschaerfe: 25, // Kopfgeld: so oft und so ungenau zeigt die Karte die Zielperson
  bote: 8000,             // so oft sehen alle auf der Karte, wo ein Paket getragen wird
  paketWeit: [45, 120], zielWeit: [110, 260], tresorWeit: [55, 150],
};

export const RUECKKEHR = {
  passZeit: 90000,        // so lange liegt der Reisepass eines Gefallenen
  mal: 1,                 // so oft kann jeder in einer Runde zurückkommen
  schutz: 3000,           // nach der Rückkehr unverwundbar, endet mit dem ersten eigenen Schuss
  waffe: 'stechling', hp: 100,
  ende: 4,                // ab diesem Zonenabschnitt sind alle Rückkehrportale erloschen
};

export const LIEFERUNG = { warnung: 8000, fall: 22000, hoehe: 190, abschnitte: [0, 1, 2, 3], bleibt: 60000, muenzen: 60 };
export const BEUTEPORTAL = { warnung: 12000, abstand: 3500, stuecke: 9, abschnitte: [1, 3] };
/** Der Sturm dreht: einmal sicher in Abschnitt 1 oder 2, danach mit dieser Wahrscheinlichkeit ein zweites Mal in Abschnitt 3. */
export const STURM = { zweites: 0.3, bei: 0.45, aufschub: 15000 };

export const HAENDLER = {
  ab: 45000,              // so lange nach dem Abflug öffnen die ersten
  bleibt: 20000,          // schließt so lange, nachdem das Gas auf ihn zurückt
  bisAbschnitt: 4, weite: 3.6,
};
/** Feste Waren; „muni“ passt zur Waffe in der Hand. Dazu kommen je Händler drei seltene Stücke. */
export const WAREN = [
  { id: 'bandage', k: 'm', m: 'bandage', n: 2, preis: 15 },
  { id: 'supply', k: 'm', m: 'supply', n: 1, preis: 30 },
  { id: 'medkit', k: 'm', m: 'medkit', n: 1, preis: 40 },
  { id: 'muni', k: 'a', preis: 20 },
];
export const PREIS = { waffe: { uncommon: 60, rare: 90, epic: 140, legendary: 200 }, sonst: { uncommon: 45, rare: 70, epic: 110, legendary: 160 }, rueck: 150 };

/** Dauer in ms, die man E an einem Ort halten muss, und Reichweite in m. */
export const HALTEN = { brett: 500, paket: 600, ziel: 1000, tresor: 12000, abwurf: 2500, station: 6000 };
export const REICHWEITE = { brett: 2.4, paket: 2, ziel: 2.8, tresor: 2.4, abwurf: 2.6, station: 3, haendler: 3.6 };
/** Anzahl je Karte: [große Insel, kleinere Karten] */
export const ANZAHL = { brett: [10, 7], station: [6, 4], haendler: [3, 2] };

export const AUFTRAG_NAME = { kopfgeld: 'Kopfgeld', lieferung: 'Lieferung', tresor: 'Tresor' };
