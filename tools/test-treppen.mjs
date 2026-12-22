// Treppen: hinauf und hinunter, gehen und sprinten, geduckt, schräg an der Wand entlang, stehen bleiben.
// Eisenhafen und Speicherviertel: jede Treppe jedes Haustyps (Treppenhaus, Freitreppe, Feuerleiter, Bahnhof), dazu der Tempel auf der Insel.
// Start: node tools/test-treppen.mjs [karte] (alle ohne Angabe)
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js';
import { heightAt, MAPS } from '../src/world/terrain.js';
import { Collision } from '../src/game/collision.js';
import { steige, setzeAuf } from '../src/game/stufen.js';

const R = 0.35, dt = 1 / 90; let col, fehler = 0, laeufe = 0, offen = 0;
const melde = (ok, was) => { laeufe++; if (!ok) { fehler++; if (fehler <= 40) console.log('FEHLER', was); } };
/** Wie updateMovement() in main.js, mit festem Tempo in Laufrichtung. l = Laufrichtung oder null (stehen). */
function schritt(s, l, v, h) {
  const alt = s.pos.y, vx = l ? l[0] * v : 0, vz = l ? l[1] * v : 0; s.vy -= 20 * dt; s.pos.x += vx * dt; s.pos.z += vz * dt; s.pos.y += s.vy * dt;
  const zx = s.pos.x, zz = s.pos.z, war = s.boden, g = heightAt(zx, zz); s.boden = false; if (s.pos.y <= g) { s.pos.y = g; s.vy = Math.max(0, s.vy); s.boden = true; }
  const res = col.capsule(s.pos, h, R); s.pos.x += res.dx; s.pos.y += res.dy; s.pos.z += res.dz; if (res.ground) { s.boden = true; s.vy = Math.max(0, s.vy); }
  if (Math.hypot(res.dx, res.dz) > 1e-4 && war) { const t = steige(col, zx, zz, alt, g, h, R, res, l?.[0] || 0, l?.[1] || 0); if (t) { s.pos.set(t.x, t.y, t.z); s.boden = true; s.vy = 0; } }
  if (!s.boden && war && s.vy <= 0) { const t = setzeAuf(col, s.pos.x, s.pos.z, alt, heightAt(s.pos.x, s.pos.z), h, R); if (t) { s.pos.y = t.y; s.vy = 0; s.boden = true; } }
}
/** Punktfolge ablaufen. Gibt null zurück oder sagt, wo es klemmt. */
function laufe(weg, v, h, schub = 0, vor = 0) {
  const s = { pos: new Vector3(...weg[0]), vy: 0, boden: true }; s.pos.y += 0.02; let luft = 0, ruck = 0;
  for (let i = 1; i < weg.length; i++) {
    const [x, y, z] = weg[i], len = Math.hypot(x - s.pos.x, z - s.pos.z), max = len / v * (1.12 + Math.abs(schub) * 0.6) + 0.35; let t = 0;
    for (;;) {
      const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz); if (d < 0.15 || (schub && dx * (x - weg[i - 1][0]) + dz * (z - weg[i - 1][2]) < 0)) break;
      let l = [dx / d, dz / d]; if (schub && d > 0.8 && Math.hypot(s.pos.x - weg[i - 1][0], s.pos.z - weg[i - 1][2]) > vor) { const ax = x - weg[i - 1][0], az = z - weg[i - 1][2], q = Math.hypot(ax, az), k = Math.hypot(1, schub); l = [(ax - az * schub) / q / k, (az + ax * schub) / q / k]; }
      const alt = s.pos.y; schritt(s, l, v, h); t += dt; luft = s.boden ? 0 : luft + dt; ruck = Math.max(ruck, Math.abs(s.pos.y - alt));
      if (t > max) return `hängt auf Abschnitt ${i} bei Höhe ${(s.pos.y - weg[0][1]).toFixed(2)}, noch ${d.toFixed(2)} m`;
      if (luft > 0.12) return `fällt auf Abschnitt ${i} bei Höhe ${(s.pos.y - weg[0][1]).toFixed(2)}`;
    }
    if (Math.abs(s.pos.y - y) > 0.3) return `Abschnitt ${i}: Höhe ${s.pos.y.toFixed(2)} statt ${y.toFixed(2)}`;
  }
  return null;
}
/** Mitten auf der Treppe anhalten: nicht abrutschen. */
function stehe(a, b) {
  const s = { pos: new Vector3(...a), vy: 0, boden: true }, len = Math.hypot(b[0] - a[0], b[2] - a[2]), l = [(b[0] - a[0]) / len, (b[2] - a[2]) / len]; s.pos.y += 0.02;
  for (let w = 0; w < len * 0.52; w += 4.8 * dt) schritt(s, l, 4.8, 1.8); const p = s.pos.clone(); for (let i = 0; i < 180; i++) schritt(s, null, 0, 1.8);
  return p.distanceTo(s.pos) < 0.05 ? null : `rutscht im Stand ${p.distanceTo(s.pos).toFixed(2)} m`;
}
/** Offene Seite: Neben der Treppe geht es hinunter, bevor eine Wand oder ein Geländer kommt. Dort darf man seitlich herunterlaufen. */
function offeneSeite(a, b, schub) {
  const dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz), nx = -dz * Math.sign(schub) / q, nz = dx * Math.sign(schub) / q;
  return [0.35, 0.7].some(f => {
    const x = a[0] + dx * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + dz * f, n = new Vector3(nx, 0, nz), wand = Math.min(...[0.3, 0.6, 0.9].map(h => col.raycast(new Vector3(x, y + h, z), n, 8)?.distance ?? 8));
    for (let d = 0.2; d < wand; d += 0.1) if (Math.max(col.floorBelow(x + nx * d, y + 0.5, z + nz * d, 9) ?? -Infinity, heightAt(x + nx * d, z + nz * d)) < y - 0.5) return true;
    return false;
  });
}
const ARTEN = [['gehen', 4.8, 1.8], ['sprinten', 7.7, 1.8], ['geduckt', 2.4, 1.2], ['schräg links', 4.8, 1.8, 0.6], ['schräg rechts', 4.8, 1.8, -0.6]];
function treppe(name, weg, seiten = Math.abs(weg.at(-1)[1] - weg[0][1]) > 1, vor = 0) { // seiten = Wand oder Geländer daneben, vor = erst nach so vielen Metern schräg
  for (const [r, w] of [['hinauf', weg], ['hinunter', [...weg].reverse()]]) for (const [art, v, h, schub] of ARTEN) { if (schub && !seiten) continue; const f = laufe(w, v, h, schub, vor); if (f?.startsWith('fällt') && schub && w.length === 2 && offeneSeite(w[0], w[1], schub)) { offen++; continue; } melde(!f, `${name} ${r} ${art}: ${f}`); }
  for (let i = 1; i < weg.length; i++) if (weg[i][1] - weg[i - 1][1] > 1) { const f = stehe(weg[i - 1], weg[i]); melde(!f, `${name} Lauf ${i}: ${f}`); }
}

const nur = process.argv[2], karten = nur ? [nur] : ['insel', 'stadt', ...MAPS.filter(m => m.arena).map(m => m.id)];
for (const map of karten) {
  const w = buildWorld(new Scene(), { collisionOnly: true, map }); col = new Collision(w.colliders, w.terrain, w.instanzen, w.plan?.netz).ohneTueren();
  offen = 0; const vorher = laeufe, gesehen = new Set();
  // Häuser und Bahnhöfe: jede Wegkante mit deutlicher Steigung ist eine Treppe
  for (const e of w.instanzen || []) {
    const n = e.typ.daten.navi, id = e.typ.id; if (!n || gesehen.has(id)) continue; gesehen.add(id);
    const c = [1, 0, -1, 0][e.rot], s = [0, 1, 0, -1][e.rot], welt = ([x, y, z]) => [e.x + x * c + z * s, e.y + y, e.z - x * s + z * c];
    const orte = new Map(); // gleiche Läufe übereinander: unterster und oberster genügen
    for (const [a, b] of n.k) { let p = n.p[a], q = n.p[b]; if (Math.abs(p[1] - q[1]) < 0.35) continue; if (p[1] > q[1]) [p, q] = [q, p]; const k = [p[0], p[2], q[0], q[2], q[1] - p[1]].map(v => v.toFixed(1)).join(), l = orte.get(k) || orte.set(k, []).get(k); l[!l.length ? 0 : 1] = [p, q]; }
    const L = e.typ.daten.steigen || []; for (const [i, [p, q]] of L.entries()) if (i < 2 || i === L.length - 1) treppe(`${map} ${id} Feuerleiter ${i} ${p.map(v => +v.toFixed(1))}`, [welt(p), welt(q)], true, 1.4);
    for (const l of orte.values()) for (const [p, q] of l) treppe(`${map} ${id} ${p.map(v => +v.toFixed(1))}`, [welt(p), welt(q)]);
  }
  // Tempel auf der Insel: Haupttreppe
  const EINGANG = { 'Tempelruine der Stufenerbauer': [[1.4, 0, 10.5], [1.4, 1.5, 6.95]] };
  for (const g of w.placed || []) { const E = EINGANG[g.userData.name]; if (!E) continue; g.updateMatrixWorld(true); treppe(`${map} ${g.userData.name}`, E.map(([x, y, z]) => { const p = new Vector3(x, y, z).applyMatrix4(g.matrixWorld); return [p.x, y ? p.y : heightAt(p.x, p.z), p.z]; }), false); }
  console.log(`${map}: ${laeufe - vorher} Läufe, ${gesehen.size} Bautypen${offen ? `, ${offen}-mal über eine offene Seite hinunter` : ''}`);
}
assert.equal(fehler, 0, `${fehler} von ${laeufe} Läufen klemmen`);
console.log('Treppen ok');
