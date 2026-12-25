// Luftschiff-Kabine: node tools/test-kabine.mjs   (im Browser: tools/test-kabine-browser.mjs)
// Jeder im Team hat einen eigenen Stehplatz, alle Clients rechnen denselben aus, die Plätze liegen in der Kabine.
import { PLAETZE, platzNummer, createKabine } from '../src/game/kabine.js';
let fehler = 0; const pruefe = (ok, text) => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}`); };
const team = [17, 4, 203, 9], nr = team.map(id => platzNummer(id, team));
pruefe(new Set(nr).size === 4, `vier Leute, vier Plätze (${nr})`);
pruefe(team.every(id => platzNummer(id, [...team].reverse()) === platzNummer(id, team)), 'Reihenfolge der Liste ist egal');
pruefe(PLAETZE.every(([x, z]) => Math.abs(x) < 1.9 && z > 0.5 && z < 5.1), 'Plätze stehen an den offenen Türen');
pruefe(PLAETZE.every((a, i) => PLAETZE.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.5)), 'mindestens 1,5 m Abstand');
const k = createKabine(), vor = k.ort(203, team, 0.016, true).clone(), rest = team.filter(id => id !== 4), nach = k.ort(203, rest, 0.016, false).clone();
pruefe(vor.distanceTo(nach) < 0.3, `Aufrücken ohne Sprung (${vor.distanceTo(nach).toFixed(2)} m im ersten Bild)`);
for (let i = 0; i < 200; i++) k.ort(203, rest, 0.016, false);
const [zx, zz] = PLAETZE[platzNummer(203, rest)], ende = k.ort(203, rest, 0, false); pruefe(Math.hypot(ende.x - zx, ende.z - zz) < 0.05, 'danach auf dem neuen Platz');
console.log(fehler ? `${fehler} Fehler` : 'Kabine in Ordnung'); process.exit(fehler ? 1 : 0);
