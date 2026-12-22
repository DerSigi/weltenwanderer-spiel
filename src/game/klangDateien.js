// Schussgeräusche (klaenge/, Herkunft in klaenge/README.md). Nur main.js importiert dieses Modul: esbuild bettet die Dateien in die HTML-Datei ein.
import pistol_1 from '../../klaenge/pistol_1.mp3';
import pistol_2 from '../../klaenge/pistol_2.mp3';
import pistol_3 from '../../klaenge/pistol_3.mp3';
import pistol_fern from '../../klaenge/pistol_fern.mp3';
import smg_1 from '../../klaenge/smg_1.mp3';
import smg_2 from '../../klaenge/smg_2.mp3';
import smg_3 from '../../klaenge/smg_3.mp3';
import smg_fern from '../../klaenge/smg_fern.mp3';
import revolver_1 from '../../klaenge/revolver_1.mp3';
import revolver_2 from '../../klaenge/revolver_2.mp3';
import revolver_fern from '../../klaenge/revolver_fern.mp3';
import shotgun_1 from '../../klaenge/shotgun_1.mp3';
import shotgun_2 from '../../klaenge/shotgun_2.mp3';
import shotgun_fern from '../../klaenge/shotgun_fern.mp3';
import doppel_1 from '../../klaenge/doppel_1.mp3';
import doppel_2 from '../../klaenge/doppel_2.mp3';
import doppel_fern from '../../klaenge/doppel_fern.mp3';
import rifle_1 from '../../klaenge/rifle_1.mp3';
import rifle_2 from '../../klaenge/rifle_2.mp3';
import rifle_fern from '../../klaenge/rifle_fern.mp3';
import battle_1 from '../../klaenge/battle_1.mp3';
import battle_2 from '../../klaenge/battle_2.mp3';
import battle_3 from '../../klaenge/battle_3.mp3';
import battle_fern from '../../klaenge/battle_fern.mp3';
import lmg_1 from '../../klaenge/lmg_1.mp3';
import lmg_2 from '../../klaenge/lmg_2.mp3';
import lmg_3 from '../../klaenge/lmg_3.mp3';
import lmg_fern from '../../klaenge/lmg_fern.mp3';
import sniper_1 from '../../klaenge/sniper_1.mp3';
import sniper_2 from '../../klaenge/sniper_2.mp3';
import sniper_fern from '../../klaenge/sniper_fern.mp3';

/** Je Klangart (WEAPONS[…].klang, sonst .sound) Varianten aus der Nähe und eine aus der Ferne. */
export const KLAENGE = {
  pistol: { nah: [pistol_1, pistol_2, pistol_3], fern: pistol_fern },
  smg: { nah: [smg_1, smg_2, smg_3], fern: smg_fern },
  revolver: { nah: [revolver_1, revolver_2], fern: revolver_fern },
  shotgun: { nah: [shotgun_1, shotgun_2], fern: shotgun_fern },
  doppel: { nah: [doppel_1, doppel_2], fern: doppel_fern },
  rifle: { nah: [rifle_1, rifle_2], fern: rifle_fern },
  battle: { nah: [battle_1, battle_2, battle_3], fern: battle_fern },
  lmg: { nah: [lmg_1, lmg_2, lmg_3], fern: lmg_fern },
  sniper: { nah: [sniper_1, sniper_2], fern: sniper_fern },
};
