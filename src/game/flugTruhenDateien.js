// Schleifen für Helikopter und Jagdflugzeug, Geräusche der Truhen (klaenge/, geschnitten von tools/klangschnitt.py, Herkunft in klaenge/README.md). Nur main.js importiert dieses Modul, siehe klangDateien.js.
import heli_voll from '../../klaenge/heli_voll.mp3';
import jet_leer from '../../klaenge/jet_leer.mp3';
import jet_voll from '../../klaenge/jet_voll.mp3';
import auf_1 from '../../klaenge/truhe_auf_1.mp3';
import auf_2 from '../../klaenge/truhe_auf_2.mp3';
import auf_3 from '../../klaenge/truhe_auf_3.mp3';
import kiste_1 from '../../klaenge/truhe_kiste_1.mp3';
import kiste_2 from '../../klaenge/truhe_kiste_2.mp3';
import nah from '../../klaenge/truhe_nah.mp3';
export const FLUGKLAENGE = { heli: { voll: heli_voll }, jet: { leer: jet_leer, voll: jet_voll } };
export const TRUHENKLAENGE = { truhe: [auf_1, auf_2, auf_3], kiste: [kiste_1, kiste_2], nah };
