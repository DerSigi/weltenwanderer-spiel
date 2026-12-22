// Feste Kistenplätze: jede Runde an denselben, sinnvollen Stellen (deterministisch aus dem Weltaufbau).
// - Gebäude: Truhe drinnen (falls begehbar), sonst an der Vorderwand; große Gebäude zwei Truhen.
//   Munitionskiste an einer Seitenwand.
// - Kleine Deckungen (Holzstapel, Mauern, Frachtstapel): Munitionskiste dahinter.
// - Benannte Orte: Truhe am Ortsmittelpunkt.
// - Wege: Munitionskisten am Wegrand, etwa alle 140 m.
// Rückgabe: Liste von { kind: 'chest'|'crate', cands: [{ x, z, rot }] } – der erste freie Kandidat wird genutzt.
import * as THREE from 'three';

const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _b = new THREE.Box3();
/** Ausdehnung eines Gebäudes in seinen eigenen Achsen (ohne Drehung). */
function localBox(obj) {
  obj.updateMatrixWorld(true); _inv.copy(obj.matrixWorld).invert();
  const box = new THREE.Box3();
  obj.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _m.multiplyMatrices(_inv, o.matrixWorld); _b.copy(o.geometry.boundingBox).applyMatrix4(_m); box.union(_b);
  });
  return box;
}

export function lootSpots(world, { roadDist, heightAt }) {
  if (world.beute) return world.beute; // Stadtkarten: Plätze in den Häusern, cands mit Höhe y
  const out = [];
  const toWorld = (b, lx, lz) => { const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y); return { x: b.position.x + lx * c + lz * s, z: b.position.z - lx * s + lz * c }; };
  world.placed.forEach((b, idx) => {
    const fp = b.userData.footprint || 0, ry = b.rotation.y;
    if (fp < 2) { // kleine Deckung: Kiste dahinter
      if (idx % 2 === 0) out.push({ kind: 'crate', cands: [toWorld(b, 0, -(fp + 0.9)), toWorld(b, 0, fp + 0.9)].map(p => ({ ...p, rot: ry })) });
      return;
    }
    const box = localBox(b), gap = 0.8;
    const side = (n) => { // 0 vorn, 1 rechts, 2 hinten, 3 links – mittig vor der Wand, Rücken zur Wand
      const p = n === 0 ? toWorld(b, (box.min.x + box.max.x) / 2 + 1.2, box.max.z + gap) : n === 1 ? toWorld(b, box.max.x + gap, (box.min.z + box.max.z) / 2)
        : n === 2 ? toWorld(b, (box.min.x + box.max.x) / 2, box.min.z - gap) : toWorld(b, box.min.x - gap, (box.min.z + box.max.z) / 2);
      return { ...p, rot: ry + n * Math.PI / 2 };
    };
    const inside = { ...toWorld(b, (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2), rot: ry, inside: true };
    out.push({ kind: 'chest', cands: [inside, side(0), side(1), side(3), side(2)] });
    if (fp > 7) out.push({ kind: 'chest', cands: [side(2), side(3), side(1)] });
    out.push({ kind: 'crate', cands: [side(1), side(3), side(2)] });
  });
  // Ortsmittelpunkte
  for (const p of world.POIS) {
    const c = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.push({ x: p.x + Math.cos(a) * (i ? 3 : 0), z: p.z + Math.sin(a) * (i ? 3 : 0), rot: a }); }
    out.push({ kind: 'chest', cands: c });
  }
  // Wegränder
  const taken = [];
  for (let z = -560; z <= 560; z += 12) for (let x = -560; x <= 560; x += 12) {
    if (roadDist(x, z) > 2 || heightAt(x, z) < 1.5 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < 140)) continue;
    taken.push([x, z]); const c = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, px = x + Math.cos(a) * 5, pz = z + Math.sin(a) * 5; const rd = roadDist(px, pz); if (rd > 3.2 && rd < 7) c.push({ x: px, z: pz, rot: Math.atan2(x - px, z - pz) }); }
    if (c.length) out.push({ kind: 'crate', cands: c });
  }
  return out;
}
