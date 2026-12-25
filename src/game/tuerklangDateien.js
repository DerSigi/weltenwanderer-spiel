// Türgeräusche (klaenge/tuer_*, geschnitten von tools/klangschnitt.py, Herkunft in klaenge/README.md). Nur main.js importiert dieses Modul, siehe klangDateien.js.
import gitter_auf_1 from '../../klaenge/tuer_gitter_auf_1.mp3';
import gitter_auf_2 from '../../klaenge/tuer_gitter_auf_2.mp3';
import gitter_zu_1 from '../../klaenge/tuer_gitter_zu_1.mp3';
import gitter_zu_2 from '../../klaenge/tuer_gitter_zu_2.mp3';
import holz_auf_1 from '../../klaenge/tuer_holz_auf_1.mp3';
import holz_auf_2 from '../../klaenge/tuer_holz_auf_2.mp3';
import holz_auf_3 from '../../klaenge/tuer_holz_auf_3.mp3';
import holz_auf_4 from '../../klaenge/tuer_holz_auf_4.mp3';
import holz_zu_1 from '../../klaenge/tuer_holz_zu_1.mp3';
import holz_zu_2 from '../../klaenge/tuer_holz_zu_2.mp3';
import holz_zu_3 from '../../klaenge/tuer_holz_zu_3.mp3';
import holz_zu_4 from '../../klaenge/tuer_holz_zu_4.mp3';
import scheune_auf_1 from '../../klaenge/tuer_scheune_auf_1.mp3';
import scheune_auf_2 from '../../klaenge/tuer_scheune_auf_2.mp3';
import scheune_zu_1 from '../../klaenge/tuer_scheune_zu_1.mp3';
import scheune_zu_2 from '../../klaenge/tuer_scheune_zu_2.mp3';
import scheune_zu_3 from '../../klaenge/tuer_scheune_zu_3.mp3';
import stahl_auf_1 from '../../klaenge/tuer_stahl_auf_1.mp3';
import stahl_auf_2 from '../../klaenge/tuer_stahl_auf_2.mp3';
import stahl_zu_1 from '../../klaenge/tuer_stahl_zu_1.mp3';
import stahl_zu_2 from '../../klaenge/tuer_stahl_zu_2.mp3';
import stahl_zu_3 from '../../klaenge/tuer_stahl_zu_3.mp3';
import tor_auf_1 from '../../klaenge/tuer_tor_auf_1.mp3';
import tor_zu_1 from '../../klaenge/tuer_tor_zu_1.mp3';

/** Je Bauart (tuerBauart in tuerklang.js) Varianten fürs Öffnen und Schließen. */
export const TUERKLAENGE = {
  holz: { auf: [holz_auf_1, holz_auf_2, holz_auf_3, holz_auf_4], zu: [holz_zu_1, holz_zu_2, holz_zu_3, holz_zu_4] },
  stahl: { auf: [stahl_auf_1, stahl_auf_2], zu: [stahl_zu_1, stahl_zu_2, stahl_zu_3] },
  gitter: { auf: [gitter_auf_1, gitter_auf_2], zu: [gitter_zu_1, gitter_zu_2] },
  scheune: { auf: [scheune_auf_1, scheune_auf_2], zu: [scheune_zu_1, scheune_zu_2, scheune_zu_3] },
  tor: { auf: [tor_auf_1], zu: [tor_zu_1] },
};
