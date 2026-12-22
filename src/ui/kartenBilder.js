// Bilder der Karten für Lobby, Pause und Rundenstart, aufgenommen im Spiel mit tools/kartenbilder.mjs. Nur main.js importiert diese Datei (Node kann .webp nicht laden).
import insel from '../../texturen/karten/insel.webp';
import fjord from '../../texturen/karten/fjord.webp';
import mesa from '../../texturen/karten/mesa.webp';
import delta from '../../texturen/karten/delta.webp';
import stadt from '../../texturen/karten/stadt.webp';
import viertel from '../../texturen/karten/viertel.webp';
const BILD = { insel, fjord, mesa, delta, stadt, viertel };
export const kartenBild = (id) => BILD[id] || insel;
