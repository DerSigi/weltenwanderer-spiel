// Waffen-Skins: Liste der Sätze, dazu je Waffe ein Skin. Oberfläche: haut.js, Zierteile: zierrat.js, Ansehen: ../game/ansehenSaetze.js und satzSzenen.js.
// Neuer Satz: hier eintragen, dann in haut.js (G), zierrat.js (BAU) und ansehenSaetze.js (AUFTRITT), Kennung in ../net/skinIds.js (SATZ_IDS), Freischaltung in ../game/kosmetik.js.
// fern = Farben auf Entfernung (Metall; Griff und Schaft), dort zeichnet waffeFern.js die Waffe ohne eigene Oberfläche.
// figur = Outfit, zu dem der Satz gehört. Parodien: eigene Namen, keine echten Logos.
import { satzMaterial } from './haut.js';
import { zierrat } from './zierrat.js';

export const SAETZE = [
  { id: 'roentgen', name: 'Röntgen', rarity: 'rare', fern: [0x1d5a72, 0x123a4c], desc: 'Durchleuchtet bis auf die letzte Feder. Du siehst die Mechanik arbeiten.' },
  { id: 'spieluhr', name: 'Spieluhr', rarity: 'rare', fern: [0x1a6f78, 0xcfb377], desc: 'Emaille, Gold und eine kleine Tänzerin, die nur für dich tanzt.' },
  { id: 'gewitterglas', name: 'Gewitterglas', rarity: 'epic', fern: [0x3a4a6a, 0x8a5230], desc: 'Ein Sturm, hinter Glas gefangen. Er wäre gern woanders.' },
  { id: 'zirkus', name: 'Mitternachtszirkus', rarity: 'epic', fern: [0x7a1420, 0x2c1040], desc: 'Samt, Lichterketten und ein Trick, den niemand verrät.' },
  { id: 'sternenkarte', name: 'Sternenkarte', rarity: 'legendary', fern: [0x141a4a, 0x9a7a3a], desc: 'Jäger und Bär stehen hier seit Jahrtausenden. Still stehen sie nicht.' },
  { id: 'drachenei', name: 'Drachenei', rarity: 'legendary', fern: [0x1e5a34, 0x5a1a14], desc: 'Die Schuppen atmen. Irgendwann schlüpft etwas.' },
  { id: 'yokai', name: 'Yokai', rarity: 'legendary', fern: [0x141012, 0x6a1010], desc: 'Die Maske schläft. Sieh sie lieber nicht zu lange an.' },
  { id: 'welten', name: 'Zwischen den Welten', rarity: 'mythic', fern: [0x5a4632, 0x3a6ab0], desc: 'Sieht auf jeder Karte anders aus. Der Riss darin führt überallhin.' },
  { id: 'startbahn', name: 'Startbahn', rarity: 'legendary', figur: 'der-kock', fern: [0xd4d8dc, 0x3a5a9a], desc: 'Flugzeugblech, Nieten, Warnstreifen. Kamera bereithalten!' },
  { id: 'kommtwieder', name: 'Kommt wieder', rarity: 'legendary', figur: 'stahl-toni', fern: [0xa8adb2, 0x202226], desc: 'Schmilzt, sammelt sich, steht wieder auf.' },
  { id: 'himmel', name: 'Siebter Himmel', rarity: 'legendary', figur: 'kristallo-sieben', fern: [0x2ab0b0, 0xc89a3a], desc: 'Türkis, Gold und mehr Diamanten als nötig.' },
  { id: 'nachtschicht', name: 'Nachtschicht', rarity: 'legendary', figur: 'elwis', fern: [0xe4e0d4, 0xb8923a], desc: 'Weißes Leder, Strass und das Licht der letzten Zapfsäule.' },
  { id: 'ausverkauft', name: 'Ausverkauft', rarity: 'legendary', figur: 'tayla-flink', fern: [0xc83a90, 0x6a4ad0], desc: 'Glitzer, Freundschaftsbänder und ein Stadion, das mitsingt.' },
  { id: 'schwur', name: 'Schwur', rarity: 'legendary', figur: 'lichtritter', fern: [0xd8c070, 0x4a5a9a], desc: 'Buntglas und Eid. Das Licht findet den Weg.' },
  { id: 'aldente', name: 'Al Dente', rarity: 'legendary', figur: 'spaghettone-spaziale', fern: [0xe8e2d0, 0xd08a2a], desc: 'Raumfahrt aus Nudeln. Mit Soße wasserdicht.' },
];
export const satzById = (id) => SAETZE.find(s => s.id === id) || null;

/** Mündung und Ende jeder Waffe in mm nach vorn, für Muster, die an der Waffe entlanglaufen. */
export const LANG = { stechling: [-50, 150], flintbuechse: [-340, 716], wespe: [-255, 322], grenzer: [-300, 562], dreischlag: [-330, 640], donnerhahn: [-60, 247], hornisse: [-350, 612], falkenauge: [-355, 862], doppelzorn: [-345, 740], sternbrecher: [-320, 604] };

/** Fertiges Waffenmodell mit einem Satz überziehen (ändert m). Nur die Werkstoffe aus baukasten.js werden getauscht, Glas und Leuchtpunkt bleiben. */
export function beziehe(m, waffe, satz) {
  if (!satzById(satz)) return m; const l = LANG[waffe] || [-300, 600];
  m.traverse(o => { if (o.isMesh) o.material = satzMaterial(o.material, satz, l, false, satzById(satz).fern); });
  zierrat(m, waffe, satz, l); m.userData.satz = satz; return m;
}
