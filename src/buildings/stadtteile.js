// Alle Modelle der Stadtkarten: Kürzel → Baufunktion fn(ctx) → Group. Gemeinsame Liste für die Karte (world/stadt.js) und die Lobby (ui/kulissen.js).
import { HAEUSER } from './stadt.js';
import { MOEBEL } from './stadtmoebel.js';
import { AUTOS } from './autos.js';
import { HAFEN } from './hafen.js';
import { STRASSE } from './strasse.js';
import { NEON } from './neon.js';
import { SCHAECHTE } from './nahverkehr.js';
import { ORTE } from './orte/index.js';

export const STADTTEILE = { ...HAEUSER, ...MOEBEL, ...AUTOS, ...HAFEN, ...STRASSE, ...NEON, ...SCHAECHTE, ...ORTE };
