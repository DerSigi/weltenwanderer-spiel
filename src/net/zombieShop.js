// Warenliste des Zombie-Modus: dieselben Waffen und Preise wie im Sprengsatz-Modus (shop.js), dazu mehr Schutz. Gekauft wird zwischen den Wellen.
import { SHOP } from './shop.js';

const schutz = (id, preis, n, name) => ({ id, art: 'schutz', preis, schutz: n, name, text: `${n} Schild` });
export const ZOMBIE_SHOP = SHOP.map(g => g.name !== 'Schutz' ? g : { name: 'Schutz', waren: [...g.waren.filter(w => w.art === 'schutz'), schutz('panzerung', 2200, 100, 'Volle Panzerung')] });
export const ZOMBIE_WAREN = Object.fromEntries(ZOMBIE_SHOP.flatMap(g => g.waren).map(w => [w.id, w]));
