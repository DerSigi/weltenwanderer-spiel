// Prüft die Karten nach echten Orten (und jede andere kleine Karte): node tools/test-orte.mjs [karte …]
// Startplätze, Flaggen, Hügel und Punkte erreichbar · jeder Raum erreichbar · Möbel vor Türen · Netzgröße · Orte des Sprengsatzes.
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { extraMap, MAPS } from '../src/world/terrain.js';
import { heightAt } from '../src/world/terrain.js';
import { Rasternetz } from '../src/net/rasternetz.js';
import { inWelt } from '../src/world/instanzen.js';

const wahl = process.argv.slice(2), karten = MAPS.filter(m => m.arena && (!wahl.length || wahl.includes(m.id))).map(m => m.id); assert(karten.length, 'Karte unbekannt'); let schlecht = 0;
for (const id of karten) {
  const w = buildWorld(new Scene(), { collisionOnly: true, map: id }), col = new Collision(w.colliders, w.terrain, w.instanzen), a = extraMap().arena, fehler = [], hinweise = [];
  const S = [...a.spawns.frei, ...a.spawns[1], ...a.spawns[2]], t = performance.now(), n = new Rasternetz(col, heightAt, [a.spawns[1][0]], a.grenze, a.hoch); n.bauen(); const ms = performance.now() - t;
  if (n.anzahl >= 60000) fehler.push('Netz ist voll (60000 Punkte): Spielfeld verkleinern');
  const start = n.naechster(a.flaggen[1]), da = (p, was, weit = 0.9) => { const k = n.naechster(p, 2); if (k < 0 || Math.abs(n.y[k] - p[1]) > 0.5 || Math.hypot(n.x[k] - p[0], n.z[k] - p[2]) > weit) fehler.push(`${was} nicht erreichbar: ${p.slice(0, 3).map(v => +v.toFixed(1))}`); else if (!n.weg(start, k)) fehler.push(`${was} eingesperrt (zwischen Möbeln?): ${p.slice(0, 3).map(v => +v.toFixed(1))}`); };
  S.forEach(p => da(p, 'Startplatz')); for (const s of [1, 2]) da(a.flaggen[s], 'Flagge'); a.huegel.forEach(p => da(p, 'Hügel', 1.5)); a.punkte.forEach(p => da(p, 'Punkt', 1.5)); if (a.spawns.frei.length < 24) hinweise.push(`nur ${a.spawns.frei.length} freie Startplätze`);
  if (a.bombe) { const { plaetze, angreifer, verteidiger } = a.bombe; assert.equal(plaetze.length, 2); for (const p of plaetze) da(p.p, 'Platz ' + p.name, 1.5); for (const l of [angreifer, verteidiger]) { assert(l.length >= 8, 'zu wenige Startplätze'); l.forEach(p => da(p, 'Bombenstart')); }
    for (const { name, p } of plaetze) { let da = 0, alle = 0; for (let x = -p[3]; x <= p[3]; x += 0.7) for (let z = -p[3]; z <= p[3]; z += 0.7) if (Math.hypot(x, z) <= p[3]) { alle++; if (n.bei((p[0] + x) / 0.7, (p[2] + z) / 0.7, p[1], 0.3) >= 0) da++; } if (da / alle < 0.45) hinweise.push(`Platz ${name}: nur ${Math.round(100 * da / alle)} % begehbar`); }
    const [p, q] = plaetze.map(x => x.p); if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 35) hinweise.push('A und B liegen näher als 35 m'); }
  let raeume = 0; for (const o of w.instanzen) { const d = o.typ.daten; if (!d.hinweise) continue; hinweise.push(...d.hinweise);
    for (const b of d.beute) { const p = inWelt(o, b.x, b.y, b.z); if (p[1] > a.hoch) continue; raeume++; let k = false; for (let r = 0; r < 6 && !k; r++) for (let i = -r; i <= r && !k; i++) for (let j = -r; j <= r && !k; j++) if (n.bei(p[0] / 0.7 + i, p[2] / 0.7 + j, p[1], 0.4) >= 0) k = true; if (!k) fehler.push(`Raum nicht erreichbar bei ${p.map(v => +v.toFixed(1))} (${b.n || ''})`); } }
  console.log(`${id}: ${n.anzahl} Punkte in ${(ms / 1000).toFixed(1)} s, ${raeume} Räume, ${S.length} Startplätze`); for (const h of hinweise) console.log('  Hinweis: ' + h); for (const f of fehler) console.log('  FEHLER: ' + f); schlecht += fehler.length;
}
if (schlecht) process.exit(1); console.log('OK · Karten geprüft');
