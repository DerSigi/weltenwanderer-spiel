// Waffen-Skins: Liste der Sätze, dazu je Waffe ein Skin. Oberfläche: haut.js, Zierteile: zierrat.js, Ansehen: ../game/ansehenSaetze.js und satzSzenen.js.
// Neuer Satz: hier eintragen, dann in haut.js (G), zierrat.js (BAU) und ansehenSaetze.js (CHOREO), Kennung in ../net/skinIds.js (SATZ_IDS), Freischaltung in ../game/kosmetik.js.
// figur = Outfit, zu dem der Satz gehört. Parodien: eigene Namen, keine echten Logos.
import { satzMaterial } from './haut.js';
import { zierrat } from './zierrat.js';

export const SAETZE = [
  { id: 'roentgen', name: 'Röntgen', rarity: 'rare', desc: 'Durchleuchtet bis auf die letzte Feder. Du siehst die Mechanik arbeiten.' },
  { id: 'spieluhr', name: 'Spieluhr', rarity: 'rare', desc: 'Emaille, Gold und eine kleine Tänzerin, die nur für dich tanzt.' },
  { id: 'gewitterglas', name: 'Gewitterglas', rarity: 'epic', desc: 'Ein Sturm, hinter Glas gefangen. Er wäre gern woanders.' },
  { id: 'zirkus', name: 'Mitternachtszirkus', rarity: 'epic', desc: 'Samt, Lichterketten und ein Trick, den niemand verrät.' },
  { id: 'sternenkarte', name: 'Sternenkarte', rarity: 'legendary', desc: 'Jäger und Bär stehen hier seit Jahrtausenden. Still stehen sie nicht.' },
  { id: 'drachenei', name: 'Drachenei', rarity: 'legendary', desc: 'Die Schuppen atmen. Irgendwann schlüpft etwas.' },
  { id: 'yokai', name: 'Yokai', rarity: 'legendary', desc: 'Die Maske schläft. Sieh sie lieber nicht zu lange an.' },
  { id: 'welten', name: 'Zwischen den Welten', rarity: 'mythic', desc: 'Sieht auf jeder Karte anders aus. Der Riss darin führt überallhin.' },
  { id: 'startbahn', name: 'Startbahn', rarity: 'legendary', figur: 'der-kock', desc: 'Flugzeugblech, Nieten, Warnstreifen. Kamera bereithalten!' },
  { id: 'kommtwieder', name: 'Kommt wieder', rarity: 'legendary', figur: 'stahl-toni', desc: 'Schmilzt, sammelt sich, steht wieder auf.' },
  { id: 'himmel', name: 'Siebter Himmel', rarity: 'legendary', figur: 'kristallo-sieben', desc: 'Türkis, Gold und mehr Diamanten als nötig.' },
  { id: 'nachtschicht', name: 'Nachtschicht', rarity: 'legendary', figur: 'elwis', desc: 'Weißes Leder, Strass und das Licht der letzten Zapfsäule.' },
  { id: 'ausverkauft', name: 'Ausverkauft', rarity: 'legendary', figur: 'tayla-flink', desc: 'Glitzer, Freundschaftsbänder und ein Stadion, das mitsingt.' },
  { id: 'schwur', name: 'Schwur', rarity: 'legendary', figur: 'lichtritter', desc: 'Buntglas und Eid. Das Licht findet den Weg.' },
  { id: 'aldente', name: 'Al Dente', rarity: 'legendary', figur: 'spaghettone-spaziale', desc: 'Raumfahrt aus Nudeln. Mit Soße wasserdicht.' },
];
export const satzById = (id) => SAETZE.find(s => s.id === id) || null;

/** Mündung und Ende jeder Waffe in mm nach vorn, für Muster, die an der Waffe entlanglaufen. */
export const LANG = { stechling: [-50, 150], flintbuechse: [-340, 716], wespe: [-255, 322], grenzer: [-300, 562], dreischlag: [-330, 640], donnerhahn: [-60, 247], hornisse: [-350, 612], falkenauge: [-355, 862], doppelzorn: [-345, 740], sternbrecher: [-320, 604] };

/** Fertiges Waffenmodell mit einem Satz überziehen (ändert m). Nur die Werkstoffe aus baukasten.js werden getauscht, Glas und Leuchtpunkt bleiben. */
export function beziehe(m, waffe, satz) {
  if (!satzById(satz)) return m; const l = LANG[waffe] || [-300, 600];
  m.traverse(o => { if (o.isMesh) o.material = satzMaterial(o.material, satz, l); });
  zierrat(m, waffe, satz, l); m.userData.satz = satz; return m;
}
