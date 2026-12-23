// Alle Stadtkarten. Neue Karte: Datenmodul im Format von stadt.mjs anlegen und hier eintragen (Plan wird erst beim Wählen berechnet).
import stadt, { EBENE, GEHWEG } from './stadt.mjs';
import viertel from './viertel.mjs';
import weisseshaus from './weisseshaus.mjs';
import bank from './bank.mjs';
import alcatraz from './alcatraz.mjs';
import louvre from './louvre.mjs';
import ahrweiler, { wiese as ahrWiese, kartenfarbe as ahrFarbe } from './ahrweiler.mjs';
import wiesn from './wiesn.mjs';
import reichstag from './reichstag.mjs';
import grandcentral from './grandcentral.mjs';
import luxor from './luxor.mjs';
import himeji from './himeji.mjs';
import calvarienberg from './calvarienberg.mjs';

export const STADTKARTEN = [
  { id: 'stadt', name: 'Eisenhafen', description: 'Riesige Hafenstadt mit Hochhäusern und Hochbahn. Fast jedes Haus ist begehbar, gekämpft wird Zimmer für Zimmer.', plan: stadt },
  { id: 'ahrweiler', name: 'Ahrweiler', description: 'Die Altstadt in der Stadtmauer: vier Tore, St. Laurentius, Marktplatz und Fachwerkgassen. Kartendaten © OpenStreetMap-Mitwirkende, Overture Maps.', plan: ahrweiler },
  { id: 'viertel', name: 'Speicherviertel', description: 'Kleine Häuserkampf-Karte für Deathmatch, Capture the Flag und die anderen Spielarten.', arena: true, bombe: true, plan: viertel },
  { id: 'weisseshaus', name: 'Weißes Haus', description: 'Residenz und Westflügel in Washington. Drei Etagen, enge Flure, Oval Office und viele Wege hinein.', arena: true, bombe: true, plan: weisseshaus },
  { id: 'bank', name: 'Notenbank', description: 'Bank an der Wall Street in New York. Kassenhalle mit Galerie, darunter Tresor, Schließfächer und Geldverladung.', arena: true, bombe: true, plan: bank },
  { id: 'alcatraz', name: 'Alcatraz', description: 'Gefängnisinsel vor San Francisco. Drei Etagen Zellen, Laufstege, Speisesaal, Hof und Wachtürme.', arena: true, bombe: true, plan: alcatraz },
  { id: 'louvre', name: 'Louvre', description: 'Museum in Paris. Glaspyramide im Ehrenhof, Halle darunter, zwei Etagen Gemäldegalerien und Skulpturensäle.', arena: true, bombe: true, plan: louvre },
  { id: 'wiesn', name: 'Oktoberfest', description: 'Wiesn in München. Großes Festzelt mit Galerie, ringsum Buden, Karussell und Riesenrad.', arena: true, bombe: true, plan: wiesn },
  { id: 'reichstag', name: 'Reichstag', description: 'Parlament in Berlin. Plenarsaal mit Tribünen, Wandelhallen, Portikus und die Glaskuppel auf dem Dach.', arena: true, bombe: true, plan: reichstag },
  { id: 'grandcentral', name: 'Grand Central', description: 'Bahnhof in New York. Hohe Haupthalle mit Balkonen und Sternenhimmel, dahinter Gleise mit offenen Waggons.', arena: true, bombe: true, plan: grandcentral },
  { id: 'luxor', name: 'Luxor', description: 'Tempel in Ägypten. Säulenhalle, Schatzkammer und Grabkammer, draußen Sphingen, Obelisken und eine Stufenpyramide.', arena: true, bombe: true, plan: luxor },
  { id: 'himeji', name: 'Burg Himeji', description: 'Burg in Japan. Dreistöckiger Turm mit Ziegeldächern, dazu Torii, Kirschblüten und Koiteich.', arena: true, bombe: true, plan: himeji },
  { id: 'calvarienberg', name: 'Calvarienberg', description: 'Klosterberg über der Ahr in Ahrweiler. Kreuzgang, Kirche mit Krypta, Weinkeller und Bibliotheksturm, draußen Kreuzweg und Weinberg am Hang. Kartendaten © OpenStreetMap-Mitwirkende, Overture Maps.', arena: true, bombe: true, plan: calvarienberg },
];
const fertig = new Map();
const glatt = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Plan mit Höhenfunktionen: heightAt (begehbare Höhe), gelaende (Netz darunter), wiese (0..1), kartenfarbe. */
export function stadtWelt(id) {
  if (fertig.has(id)) return fertig.get(id);
  const p = STADTKARTEN.find(m => m.id === id).plan(), ebene = p.ebene ?? EBENE, R = 40, raster = new Map(), UFER = 62;
  const rein = (art, b, rand) => { for (let i = Math.floor((b.x - b.w / 2 - rand) / R); i <= Math.floor((b.x + b.w / 2 + rand) / R); i++) for (let j = Math.floor((b.z - b.d / 2 - rand) / R); j <= Math.floor((b.z + b.d / 2 + rand) / R); j++) { const k = i * 1000 + j; if (!raster.has(k)) raster.set(k, { z: [], b: [], w: [] }); raster.get(k)[art].push(b); } };
  for (const c of p.zellen) rein('z', c, UFER); for (const b of p.bloecke) rein('b', b, 0); for (const w of p.wege || []) rein('w', w, 0);
  const feld = (x, z) => raster.get(Math.floor(x / R) * 1000 + Math.floor(z / R)), drin = (b, x, z, r = 0) => Math.abs(x - b.x) <= b.w / 2 - r && Math.abs(z - b.z) <= b.d / 2 - r;
  const block = (x, z) => feld(x, z)?.b.find(b => drin(b, x, z)) || null;
  function stadtrand(x, z) { const f = feld(x, z); if (!f) return UFER; let d = UFER; for (const c of f.z) { d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - c.x) - c.w / 2), Math.max(0, Math.abs(z - c.z) - c.d / 2))); if (d === 0) break; } return d; }
  const kai = (x, z) => p.kais?.some(k => drin(k, x, z)) || false; // Beton über tiefem Wasser: das Gelände darunter fällt normal ab
  const kueste = (d) => ebene - 0.12 - glatt((d - 5) / (UFER - 6)) * 13;
  const welt = { ...p, id, ebene, stadt: true, block,
    heightAt(x, z) { const d = stadtrand(x, z); if (d > 0) return kai(x, z) ? ebene : kueste(d); return block(x, z) ? ebene + GEHWEG : ebene; },
    gelaende(x, z) { const d = stadtrand(x, z); if (d > 0) return kueste(d); const b = block(x, z); return b?.art === 'park' && drin(b, x, z, 2.2) ? ebene + GEHWEG : ebene - 0.12; },
    wiese(x, z) { const d = stadtrand(x, z); if (d > 0) return kai(x, z) ? 0 : glatt((d - 1) / 4); const b = block(x, z); return b?.art === 'park' && drin(b, x, z, 3.6) && !feld(x, z).w.some(w => drin(w, x, z, -0.6)) ? 1 : 0; },
    kartenfarbe(x, z) { if (stadtrand(x, z) > 0) return kai(x, z) ? [128, 126, 120] : null; const b = block(x, z); if (!b) return [74, 76, 78]; if (b.art === 'park') return feld(x, z).w.some(w => drin(w, x, z)) ? [150, 144, 128] : [86, 104, 62]; if (welt.grundriss?.(x, z)) return [168, 150, 134]; return [118, 117, 112]; },
  };
  if (p.altstadt) Object.assign(welt, { wiese: ahrWiese, kartenfarbe: (x, z) => (stadtrand(x, z) > 0 ? null : ahrFarbe(x, z)) });
  if (p.relief) { const { hoehe, wiese, farbe, ufer } = p.relief; Object.assign(welt, { ufer, heightAt: hoehe, gelaende: hoehe, wiese, kartenfarbe: (x, z) => farbe(x, z, hoehe(x, z), !!welt.grundriss?.(x, z)) }); } // Karte mit Gefälle: das Gelände selbst ist der Boden
  fertig.set(id, welt); return welt;
}
