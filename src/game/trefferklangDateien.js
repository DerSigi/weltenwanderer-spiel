// Töne für eigene Treffer (klaenge/treffer_*, gemischt von tools/trefferklaenge.py, Herkunft in klaenge/README.md). Nur main.js importiert dieses Modul, siehe klangDateien.js.
import leben_1 from '../../klaenge/treffer_leben_1.mp3';
import leben_2 from '../../klaenge/treffer_leben_2.mp3';
import leben_3 from '../../klaenge/treffer_leben_3.mp3';
import schild_1 from '../../klaenge/treffer_schild_1.mp3';
import schild_2 from '../../klaenge/treffer_schild_2.mp3';
import ruestung_1 from '../../klaenge/treffer_ruestung_1.mp3';
import ruestung_2 from '../../klaenge/treffer_ruestung_2.mp3';
import kopf from '../../klaenge/treffer_kopf.mp3';
import bruch_schild from '../../klaenge/treffer_bruch_schild.mp3';
import bruch_ruestung from '../../klaenge/treffer_bruch_ruestung.mp3';
import kill from '../../klaenge/treffer_kill.mp3';
export const TREFFERKLAENGE = { leben: [leben_1, leben_2, leben_3], schild: [schild_1, schild_2], ruestung: [ruestung_1, ruestung_2], kopf: [kopf], bruch_schild: [bruch_schild], bruch_ruestung: [bruch_ruestung], kill: [kill] };
