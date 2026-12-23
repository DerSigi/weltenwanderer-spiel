// Bilder der Karten für Lobby, Pause und Rundenstart, aufgenommen im Spiel mit tools/kartenbilder.mjs. Nur main.js importiert diese Datei (Node kann .webp nicht laden).
import insel from '../../texturen/karten/insel.webp';
import fjord from '../../texturen/karten/fjord.webp';
import mesa from '../../texturen/karten/mesa.webp';
import delta from '../../texturen/karten/delta.webp';
import stadt from '../../texturen/karten/stadt.webp';
import ahrweiler from '../../texturen/karten/ahrweiler.webp';
import viertel from '../../texturen/karten/viertel.webp';
import weisseshaus from '../../texturen/karten/weisseshaus.webp';
import bank from '../../texturen/karten/bank.webp';
import alcatraz from '../../texturen/karten/alcatraz.webp';
import louvre from '../../texturen/karten/louvre.webp';
import wiesn from '../../texturen/karten/wiesn.webp';
import zufall from '../../texturen/karten/zufall.webp';
import zufallKlein from '../../texturen/karten/zufall-klein.webp';
import reichstag from '../../texturen/karten/reichstag.webp';
import grandcentral from '../../texturen/karten/grandcentral.webp';
const BILD = { insel, fjord, mesa, delta, stadt, ahrweiler, viertel, weisseshaus, bank, alcatraz, louvre, wiesn, reichstag, grandcentral, zufall, 'zufall-klein': zufallKlein };
export const kartenBild = (id) => BILD[id] || insel;
