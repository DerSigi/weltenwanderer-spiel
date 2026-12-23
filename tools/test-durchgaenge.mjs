// Durchgänge der kleinen Karten: node tools/test-durchgaenge.mjs [karte …]  (LOG=1 zeigt auch knappe Stellen)
// Jede Tür, jeder Bogen und jeder Mauerdurchbruch ist von beiden Seiten geradeaus begehbar, jede Treppe hat unten und oben Platz.
// test-interaktiv reicht eine freie Seite, deshalb fielen Treppen direkt hinter einer Tür dort nicht auf.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { Scene } from 'three';
import { Collision } from '../src/game/collision.js';
import { buildWorld } from '../src/world/world.js';
import { extraMap, heightAt, MAPS } from '../src/world/terrain.js';
import { Rasternetz } from '../src/net/rasternetz.js';
import { inWelt } from '../src/world/instanzen.js';

const TIEF = 1.1, SCHRITT = 0.1; // so weit muss man hinter der Öffnung geradeaus gehen können (m)
const wahl = process.argv.slice(2), karten = MAPS.filter(m => m.arena).map(m => m.id);
if (wahl.length !== 1) { // je Karte ein eigener Prozess
  const codes = await Promise.all((wahl.length ? wahl : karten).map(id => new Promise(f => spawn(process.execPath, [fileURLToPath(import.meta.url), id], { stdio: 'inherit' }).on('close', f))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const id = wahl[0]; assert(karten.includes(id), 'Karte unbekannt: ' + id);
const w = buildWorld(new Scene(), { collisionOnly: true, map: id }), col = new Collision(w.colliders, w.terrain, w.instanzen), a = extraMap().arena, n = new Rasternetz(col, heightAt, [a.spawns[1][0]], a.grenze, a.hoch);
n.bauen(); const fehler = [], knapp = []; let tueren = 0, treppen = 0;

/** Wie weit kommt man von p aus in Richtung (dx, dz) geradeaus? */
function weit(p, dx, dz, ziel) { let [x, y, z] = p, d = 0; while (d < ziel - 1e-6) { const s = Math.min(SCHRITT, ziel - d), h = n.boden(x + dx * s, y + 0.45, z + dz * s, 0.9); if (h == null || !n.frei(x + dx * s, h, z + dz * s)) break; x += dx * s; z += dz * s; y = h; d += s; } return d; }
/** Bahnen nebeneinander über die Breite b; je Bahn die freie Strecke. */
function bahnen(m, b, laengs, richtung, ziel) {
  const rand = Math.max(0, b / 2 - 0.37), k = Math.max(1, Math.ceil(rand / 0.2)), l = [];
  for (let i = -k; i <= k; i++) { const u = rand * i / k, p = [m[0] + laengs[0] * u, m[1], m[2] + laengs[1] * u], y = n.boden(p[0], p[1] + 0.45, p[2], 0.9); l.push(y == null || !n.frei(p[0], y, p[2]) ? 0 : weit([p[0], y, p[2]], ...richtung, ziel)); }
  return l;
}
const r1 = (p) => p.map(v => +v.toFixed(1)).join(', '), netz = (p) => { const k = n.naechster(p, 2); return k >= 0 && Math.abs(n.y[k] - p[1]) < 0.5 && Math.hypot(n.x[k] - p[0], n.z[k] - p[2]) < 0.9; };
for (const o of w.instanzen) {
  const d = o.typ.daten, dreh = (x, z) => { const p = inWelt({ x: 0, y: 0, z: 0, rot: o.rot }, x, 0, z); return [p[0], p[2]]; };
  const ORT = !!d.durch, alle = d.durch?.filter(t => !t.klettern) || (d.tueren || []).map(t => ({ art: 't', x: t.x, y: t.y, z: t.z, b: t.b, quer: Math.abs(Math.sin(t.ry || 0)) > 0.5 }));
  for (const t of alle) {
    const m = inWelt(o, t.x, t.y, t.z); if (m[1] > a.hoch || Math.abs(m[0]) > a.grenze || Math.abs(m[2]) > a.grenze) continue; tueren++;
    const laengs = dreh(...(t.quer ? [0, 1] : [1, 0])), q = dreh(...(t.quer ? [1, 0] : [0, 1]));
    for (const s of [1, -1]) {
      const l = bahnen(m, t.b, laengs, [q[0] * s, q[1] * s], TIEF + 0.3), frei = l.filter(v => v >= TIEF).length / l.length, ort = `${o.typ.id} ${t.art} ${t.x}, ${t.z} Etage ${t.etage ?? t.y.toFixed(1)} (Karte ${r1(m)}) Seite ${(t.quer ? 'x' : 'z') + (s > 0 ? '+' : '-')}: frei ${Math.round(frei * 100)} %, weiteste Bahn ${Math.max(...l).toFixed(1)} m`;
      // Stadthäuser haben schmale Flure: dort genügt es, dass man durch die Tür kommt und dahinter abbiegen kann (Wege prüft test-stadt)
      if (ORT ? frei < 0.5 : Math.max(...l) < 0.85) fehler.push(ort); else if (frei < 0.99) knapp.push(ort);
    }
    if (ORT && !netz(m)) fehler.push(`${o.typ.id} ${t.art} ${t.x}, ${t.z} (Karte ${r1(m)}): nicht im Wegenetz`);
  }
  for (const t of d.treppen || []) {
    const [x0, z0, x1, z1] = t.r, laengsX = t.ri === 'o' || t.ri === 'w', v = t.ri === 's' || t.ri === 'o' ? 1 : -1, b = laengsX ? z1 - z0 : x1 - x0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (inWelt(o, 0, t.y1, 0)[1] > a.hoch) continue; treppen++;
    const quer = dreh(...(laengsX ? [0, 1] : [1, 0])), ri = dreh(...(laengsX ? [v, 0] : [0, v])), L = (laengsX ? x1 - x0 : z1 - z0) / 2, name = `${o.typ.id} Treppe ${t.r} (${t.ri}, ${t.y0.toFixed(1)} → ${t.y1.toFixed(1)})`;
    for (const [oben, y, s] of [[false, t.y0, -1], [true, t.y1, 1]]) {
      const e = [mx + (laengsX ? v * s * (L + 0.36) : 0), mz + (laengsX ? 0 : v * s * (L + 0.36))], m = inWelt(o, e[0], y, e[1]), l = bahnen(m, b - 0.1, quer, [ri[0] * s, ri[1] * s], 0.8), frei = l.filter(q => q >= 0.55).length / l.length, ort = `${name} ${oben ? 'oben' : 'unten'} (Karte ${r1(m)}): frei ${Math.round(frei * 100)} %`;
      if (frei < 0.5) fehler.push(ort); else if (frei < 0.99) knapp.push(ort);
      if (!netz(m)) fehler.push(ort + ', nicht im Wegenetz');
    }
    // in der Mitte hinauf, Kopffreiheit eingeschlossen
    const u = inWelt(o, mx - (laengsX ? v * (L + 0.36) : 0), t.y0, mz - (laengsX ? 0 : v * (L + 0.36))), d = weit(u, ...ri, 2 * L + 0.7); if (d < 2 * L + 0.65) fehler.push(`${name}: hinauf nur ${d.toFixed(1)} von ${(2 * L + 0.7).toFixed(1)} m`);
  }
}
console.log(`${fehler.length ? 'FEHLER' : 'OK'} · ${id}: ${tueren} Durchgänge, ${treppen} Treppen` + [...fehler.map(f => '\n  FEHLER: ' + f), ...(process.env.LOG ? knapp.map(f => '\n  knapp: ' + f) : [])].join(''));
process.exit(fehler.length ? 1 : 0);
