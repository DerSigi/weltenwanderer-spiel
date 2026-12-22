// Alle Bauwerke und Außenanlagen der Karten nach echten Orten: Kürzel → Baufunktion, eingetragen in src/world/stadt.js.
import { FREIRAUM } from './freiraum.js';
import { weisseshaus } from './weisseshaus.js';

export const ORTE = { ...FREIRAUM, weisseshaus };
