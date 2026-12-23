// Alle Bauwerke und Außenanlagen der Karten nach echten Orten: Kürzel → Baufunktion, eingetragen in src/world/stadt.js.
import { FREIRAUM } from './freiraum.js';
import { weisseshaus } from './weisseshaus.js';
import { bank as notenbank } from './bank.js';
import { alcatraz } from './alcatraz.js';
import { louvre } from './louvre.js';
import { wiesn } from './wiesn.js';
import { reichstag } from './reichstag.js';
import { grandcentral } from './grandcentral.js';
import { luxor } from './luxor.js';
import { himeji } from './himeji.js';
import { calvarienberg } from './calvarienberg.js';
import { KREUZWEG } from './kreuzweg.js';

export const ORTE = { ...FREIRAUM, weisseshaus, notenbank, alcatraz, louvre, wiesn, reichstag, grandcentral, luxor, himeji, ...KREUZWEG, calvarienberg };
