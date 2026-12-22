// Flussbrücke: keine Lücken im Belag, kein Gelände über dem Deck, freier Durchgang in beide Richtungen auf jeder Spur.
// Start: node tools/test-bruecke.mjs
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { buildWorld } from '../src/world/world.js';
import { heightAt } from '../src/world/terrain.js';
import { Collision } from '../src/game/collision.js';

const w = buildWorld(new Scene(), { collisionOnly: true }), col = new Collision(w.colliders, w.terrain);
const B = w.placed.find(g => g.userData.name === 'Holzbrücke'); B.updateMatrixWorld(true);
const welt = (s, q) => new Vector3(s, 0, q).applyMatrix4(B.matrixWorld);
const HALB = 12;
// Belag: überall Boden, nirgends höher liegendes Gelände, keine Stufen
let alt = null;
for (let s = -HALB + 0.02; s <= HALB - 0.02; s += 0.02) for (const q of [-1, 0, 1]) {
  const p = welt(s, q), y = col.floorBelow(p.x, 6.5, p.z, 4);
  assert(y != null, `Lücke im Belag bei ${s.toFixed(2)}/${q}`);
  assert(heightAt(p.x, p.z) < y - 0.05, `Gelände ragt bei ${s.toFixed(2)}/${q} durch: ${heightAt(p.x, p.z).toFixed(2)} über ${y.toFixed(2)}`);
  if (q === 0) { assert(alt == null || Math.abs(y - alt) < 0.03, `Stufe bei ${s.toFixed(2)}`); alt = y; }
}
// Laufen mit der Bewegung des Spiels (vereinfacht: Schwerkraft, Schritt, Kapsel), auch schräg am Geländer entlang
const R = 0.35, dt = 1 / 90;
for (const richtung of [1, -1]) for (const [q, schub] of [[0, 0], [0.8, 0], [-0.8, 0], [0.9, 0.5], [-0.9, -0.5]]) for (const h of [1.8, 1.2, 0.6]) {
  const a = welt(-richtung * 14.5, q), pos = a.clone(); pos.y = heightAt(pos.x, pos.z);
  const vor = welt(richtung, 0).sub(welt(0, 0)).normalize(), quer = welt(0, 1).sub(welt(0, 0)).normalize(), gerade = vor.clone().multiplyScalar(4.2), schraeg = vor.clone().addScaledVector(quer, schub).normalize().multiplyScalar(4.2);
  let vy = 0, t = 0, v = gerade; const inv = B.matrixWorld.clone().invert(), lok = new Vector3();
  while (t < 14) {
    t += dt; const oy = pos.y; vy -= 20 * dt; pos.x += v.x * dt; pos.z += v.z * dt; pos.y += vy * dt; const tx = pos.x, tz = pos.z;
    const g = heightAt(pos.x, pos.z); if (pos.y <= g) { pos.y = g; vy = 0; }
    const r = col.capsule(pos, h, R); pos.x += r.dx; pos.y += r.dy; pos.z += r.dz; if (r.ground) vy = 0;
    if (Math.hypot(r.dx, r.dz) > 1e-4) { // Stufe wie in main.js
      const f = col.floorBelow(tx + v.x / 4.2 * (R + 0.035), oy + 0.46, tz + v.z / 4.2 * (R + 0.035), 0.49);
      if (f != null && f > oy + 0.005 && f <= oy + 0.45) { const st = new Vector3(tx, f + 0.001, tz), k = col.capsule(st, h, R); if (Math.hypot(k.dx, k.dy, k.dz) < 0.004) { pos.copy(st); vy = 0; } }
    }
    lok.copy(pos).applyMatrix4(inv); if (lok.x * richtung > 11.6) break; v = Math.abs(lok.x) < 11 ? schraeg : gerade; // erst auf der Brücke ans Geländer drücken
    assert(pos.y > 2.8, `von der Brücke gefallen bei ${lok.x.toFixed(1)} (Spur ${q}, Schub ${schub}, Höhe ${h})`);
  }
  assert(lok.x * richtung > 11.6, `hängen geblieben bei ${lok.x.toFixed(2)}/${lok.z.toFixed(2)} (Richtung ${richtung}, Spur ${q}, Schub ${schub}, Höhe ${h})`);
  const soll = 26.3 * 1.5 / 4.2 / (schub ? 0.8 : 1); assert(t < soll * 1.35, `gebremst: ${t.toFixed(1)} s statt ${soll.toFixed(1)} s (Spur ${q}, Schub ${schub}, Höhe ${h})`);
}
console.log('Brücke ok');
