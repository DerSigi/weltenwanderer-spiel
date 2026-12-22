// Geräusche beim Entschärfen (klaenge/bombe_*, gemischt von tools/bombenklaenge.py, Herkunft in klaenge/README.md). Nur main.js importiert dieses Modul, siehe klangDateien.js.
import hand from '../../klaenge/bombe_hand.mp3';
import zange from '../../klaenge/bombe_zange.mp3';
import abbruch from '../../klaenge/bombe_abbruch.mp3';
import fertig from '../../klaenge/bombe_fertig.mp3';
export const BOMBENKLAENGE = { hand, zange, abbruch, fertig };
