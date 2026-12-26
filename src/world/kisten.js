// Feste Kistenplätze einer Karte: aus den Vorschlägen (lootSpots.js) wird je Platz der erste freie genommen.
// Läuft im Browser (Darstellung, Bedienung) und auf dem Server (Bots gehen looten). Die Kennung cid ist der Platz in der Liste,
// deshalb müssen beide dieselbe Liste bauen; Collision.kisten ruft das hier auf.
import { Vector3 } from 'three';
import { lootSpots } from './lootSpots.js';
import { heightAt, roadDist, extraMap, insSpielfeld } from './terrain.js';

/** So viele Truhen hat jede große Karte mindestens: zwei je Teilnehmer im Battle Royale (100, siehe modi.js), auf viel Land mehr. */
export const TRUHEN_MIN = 200, TRUHEN_JE_KM2 = 200;

/** Liste von { cid, kind: 'chest' | 'crate', x, y, z, rot, weit }. weit = Sichtweite im Browser. */
export function kistenListe(world, col) {
  const out = []; if (extraMap()?.arena) return out; // kleine Karte der Spielarten: feste Ausrüstung statt Kisten
  const raster = new Map(), anzahl = { chest: 0, crate: 0 }, feld = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4), e = 0.8;
  const free = (x, z, hoehe) => { // hoehe: Stockwerk (Stadtkarten)
    let y = hoehe ?? heightAt(x, z); if (y < 1.5) return null;
    const f = hoehe != null ? null : col.floorBelow(x, y + 3, z, 3.5); if (f != null && f > y && f - y < 1.2) y = f; // Holzboden in Gebäuden
    if (y === heightAt(x, z) && Math.hypot((heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)) > 0.45) return null;
    const r = col.capsule(new Vector3(x, y + 0.02, z), 1.0, 0.7);
    return Math.abs(r.dx) + Math.abs(r.dz) + Math.abs(r.dy) > 1e-3 ? null : y;
  };
  const put = (kind, { x, z, rot, y: hoehe, inside }) => {
    for (const a of [-4, 0, 4]) for (const b of [-4, 0, 4]) if (raster.get(feld(x + a, z + b))?.some(c => Math.hypot(c.x - x, c.z - z) < 1.8 && (hoehe == null || Math.abs(c.y - hoehe) < 2))) return false;
    const y = free(x, z, hoehe); if (y == null) return false;
    const c = { cid: (kind === 'chest' ? 'c' : 'a') + anzahl[kind]++, kind, x, y, z, rot, weit: hoehe == null ? 160 : inside ? 32 : 100 }, f = feld(x, z);
    out.push(c); if (!raster.has(f)) raster.set(f, []); raster.get(f).push(c); return true;
  };
  const drin = (x, z) => { const [a, b] = insSpielfeld(x, z, 6); return a === x && b === z; };
  const orte = lootSpots(world, { roadDist, heightAt, drin });
  for (const spot of orte) for (const c of spot.cands) if (put(spot.kind, c)) break;
  let land = 0; if (anzahl.chest < 1000) for (let x = -780; x < 800; x += 40) for (let z = -780; z < 800; z += 40) if (heightAt(x, z) > 2) land += 0.0016; // km²
  const soll = Math.max(TRUHEN_MIN, Math.round(land * TRUHEN_JE_KM2));
  // Auffüllen aus der Reserve, erst weit weg von anderen Truhen, dann enger
  const einsam = (c, weit) => !out.some(k => k.kind === 'chest' && Math.hypot(k.x - c.x, k.z - c.z) < weit);
  for (const weit of [45, 30, 20, 12]) for (const spot of orte.mehr) {
    if (anzahl.chest >= soll) return out;
    for (const c of spot.cands) if (einsam(c, weit) && put('chest', c)) break;
  }
  return out;
}
