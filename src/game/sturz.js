// Sturz lebloser Körper: Wer in der Luft stirbt oder niedergeschlagen wird (Helikopter, Gleiter, Sprung), fällt bis zum Boden.
// Läuft im Browser (Leichen) und auf dem Server (niedergeschlagene Bots).
import { heightAt, WATER_LEVEL } from '../world/terrain.js';

const G = 14, V_MAX = 48, LUFT = 0.5; // Fallbeschleunigung, Endtempo, Bremsen des seitlichen Schwungs je Sekunde
const _o = { x: 0, y: 0, z: 0 };

/** Nächster Boden unter einem Punkt: Gebäude oder Gelände, über Wasser die Oberfläche. Höchstens eine Stufe über dem Punkt. */
export function grundUnter(col, x, y, z) {
  const h = heightAt(x, z), f = col ? col.floorBelow(x, y + 0.4, z, 600) : null;
  let g = h > y + 0.5 ? f ?? y : Math.max(f ?? h, h); // unter dem Gelände (Keller) zählt nur das Gebäude
  if (g < WATER_LEVEL - 0.1) g = Math.min(y, WATER_LEVEL - 0.1); // wer schon tiefer schwimmt, bleibt dort
  return g;
}

/** Ein Schritt Fall. k = { vx, vy, vz, liegt }, pos wird bewegt. Rückgabe: Aufpralltempo beim Auftreffen, sonst 0. */
export function falle(k, pos, dt, col) {
  if (k.liegt) return 0;
  k.vx ||= 0; k.vy ||= 0; k.vz ||= 0;
  const v = Math.hypot(k.vx, k.vz);
  if (v > 0.5) { // Schwung aus dem Fahrzeug mitnehmen, an Wänden endet er
    _o.x = pos.x; _o.y = pos.y + 0.6; _o.z = pos.z; const wand = col?.raycast(_o, { x: k.vx / v, y: 0, z: k.vz / v }, v * dt + 0.5);
    const hang = heightAt(pos.x + k.vx * dt, pos.z + k.vz * dt) > pos.y + 0.45 && heightAt(pos.x, pos.z) <= pos.y + 0.45; // nicht unter das Gelände schieben
    if (wand || hang) k.vx = k.vz = 0; else { pos.x += k.vx * dt; pos.z += k.vz * dt; const b = Math.exp(-LUFT * dt); k.vx *= b; k.vz *= b; }
  }
  let g = grundUnter(col, pos.x, pos.y, pos.z); k.vy = Math.max(-V_MAX, Math.min(0, k.vy) - G * dt);
  const y = pos.y + k.vy * dt; if (y > g) { pos.y = y; return 0; }
  for (let i = 0; i < 10; i++) { const o = grundUnter(col, pos.x, g, pos.z); if (o <= g + 0.001) break; g = o; } // seitlich in einen gestuften Gegenstand geweht: ganz obenauf statt mitten darin
  const tempo = -k.vy; pos.y = g; k.liegt = true; k.nass = g <= WATER_LEVEL && heightAt(pos.x, pos.z) < WATER_LEVEL; k.vx = k.vy = k.vz = 0; return tempo;
}
