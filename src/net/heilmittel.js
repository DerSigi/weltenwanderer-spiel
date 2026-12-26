// Heilmittel (Name, Höchstmenge, Dauer in s). Eigene Datei, damit die Bots sie nicht über gamelogic.js laden: das ergäbe einen Ladekreis mit modi.js und bombe.js.
import { MAX_SUPPLIES } from '../game/field/vitals.mjs';

export const MEDS = { bandage: { name: 'Verband', max: 8, time: 2.5 }, tourniquet: { name: 'Aderpresse', max: 4, time: 3.5 }, medkit: { name: 'Medkit', max: 3, time: 6 },
  // Versorgungspaket (src/game/field/vitals.mjs): bis zu 50 Punkte, zuerst Leben, der Rest wird Schild.
  supply: { name: 'Versorgungspaket', max: MAX_SUPPLIES, time: 1.8 },
  // Reparatursatz (src/game/ruestung.js): halbe Haltbarkeit für Weste und Helm.
  flick: { name: 'Reparatursatz', max: 3, time: 4 } };
