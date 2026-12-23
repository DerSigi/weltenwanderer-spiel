// Kollision: Kapsel gegen statische Welt (BVH) + Strahltests für Schüsse.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { ausserhalb } from './kapselTest.js';
import { Hoehenfeld } from './hoehenfeld.js';
import { InstanzKollision } from '../world/instanzen.js';
import { Navnetz } from '../net/navnetz.js';

function mergePositions(geos) {
  let total = 0; const parts = geos.map(g => { const n = g.index ? g.toNonIndexed() : g; total += n.attributes.position.array.length; return n.attributes.position.array; });
  const arr = new Float32Array(total); let o = 0; for (const a of parts) { arr.set(a, o); o += a.length; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export class Collision {
  /** instanzen: Liste aus world.instanzen (Häuser und Straßenobjekte der Stadtkarten), sonst weglassen. netz: world.plan.netz (Wege für Bots). */
  constructor(colliderGeos, terrainMesh, instanzen = null, netz = null) {
    this.reset(colliderGeos, terrainMesh, instanzen, netz);
    this.seg = new THREE.Line3(); this.box = new THREE.Box3();
    this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3();
    this.ray = new THREE.Ray();
  }
  /** Neue Welt (Kartenwechsel): alle Halter dieses Objekts sehen sofort die neue Geometrie. */
  reset(colliderGeos, terrainMesh, instanzen = null, netz = null) {
    this.naviAus = netz && instanzen?.length ? () => new Navnetz(instanzen, netz, this) : null; this.naviNetz = null;
    this.instanzen = instanzen?.length ? new InstanzKollision(instanzen) : null;
    this.version = (this.version || 0) + 1; // der Server erkennt daran, dass die neue Welt steht
    if (this.geo) this.geo.dispose();
    this.tueren = colliderGeos.tueren || null; this.glocken = colliderGeos.glocken || null; // bewegliche Türblätter und Bedienpunkte (world/interaktiv.js)
    this.verkehr = colliderGeos.verkehr || null; // fahrende Körper (world/nahverkehr.js)
    this.geraete = colliderGeos.geraete || null; // Schalter, Automaten, Radios (world/geraete.js)
    this.interaktiv = colliderGeos.interaktiv || null; this.kistenAus = colliderGeos.kisten || null; this.kistenListe = null;
    // Oberfläche je Dreieck (userData.oberflaeche der Teile) für passende Einschläge
    this.teile = []; let n = 0;
    for (const g of colliderGeos) { n += g.index ? g.index.count : g.attributes.position.count; this.teile.push(n, g.userData.oberflaeche || null); }
    this.geo = mergePositions(colliderGeos);
    this.bvh = new MeshBVH(this.geo, { maxLeafSize: 12 });
    const boden = terrainMesh.geometry; // Gelände aus createTerrain ist ein Raster, nur fremde Netze (Tests) brauchen einen Suchbaum
    if (boden.userData.raster) this.gelaende = new Hoehenfeld(boden); else { const baum = new MeshBVH(boden); this.gelaende = { raycastFirst: (ray, far) => baum.raycastFirst(ray, THREE.DoubleSide, 0, far) }; }
  }
  /** Dieselbe Welt ohne bewegliche Türblätter und Fahrzeuge: für Wegenetze, denn Bots öffnen Türen selbst. */
  ohneTueren() { return Object.create(this, { tueren: { value: null }, verkehr: { value: null } }); }
  /** Feste Kistenplätze der Karte (world/kisten.js), im Browser und auf dem Server gleich; entsteht beim ersten Gebrauch. */
  get kisten() { if (!this.kistenListe) { this.kistenListe = this.kistenAus?.(this) || []; this.kistenAus = null; } return this.kistenListe; }
  /** Wegenetz für Bots (nur Stadtkarten, sonst null); entsteht beim ersten Gebrauch. */
  get navi() { return this.naviNetz ||= this.naviAus?.() || null; }
  /**
   * Schiebt eine senkrechte Kapsel (Fußpunkt feet, Höhe h, Radius r) aus der Geometrie.
   * Gibt { dx, dy, dz, ground } zurück: Korrektur und ob von unten gestützt (Boden/Treppe).
   */
  capsule(feet, h, r) {
    const seg = this.seg; seg.start.set(feet.x, feet.y + r, feet.z); seg.end.set(feet.x, feet.y + Math.max(h - r, r + 0.01), feet.z);
    const sx = seg.start.x, sy = seg.start.y, sz = seg.start.z;
    for (let it = 0; it < 3; it++) {
      this.box.makeEmpty(); this.box.expandByPoint(seg.start); this.box.expandByPoint(seg.end);
      this.box.min.addScalar(-r); this.box.max.addScalar(r);
      let moved = !!this.tueren?.schieben(seg, r);
      if (moved) { this.box.makeEmpty(); this.box.expandByPoint(seg.start); this.box.expandByPoint(seg.end); this.box.min.addScalar(-r); this.box.max.addScalar(r); }
      this.bvh.shapecast({
        intersectsBounds: b => b.intersectsBox(this.box),
        intersectsTriangle: tri => {
          if (ausserhalb(tri, seg, r)) return;
          const d = tri.closestPointToSegment(seg, this.v1, this.v2);
          if (d < r) {
            const depth = r - d; const dir = this.v2.sub(this.v1).normalize();
            if (!isFinite(dir.x)) return;
            seg.start.addScaledVector(dir, depth); seg.end.addScaledVector(dir, depth); moved = true;
          }
        },
      });
      if (this.instanzen?.kapsel(seg, r)) moved = true;
      if (this.verkehr?.kapsel(seg, r)) moved = true;
      if (!moved) break;
    }
    const dx = seg.start.x - sx, dy = seg.start.y - sy, dz = seg.start.z - sz;
    return { dx, dy, dz, ground: dy > Math.hypot(dx, dz) * 0.6 && dy > 1e-4 };
  }
  /** Nächster Treffer gegen Gebäude/Felsen/Bäume und Gelände. */
  raycast(origin, dir, far = 800) {
    this.ray.origin.copy(origin); this.ray.direction.copy(dir);
    let best = null;
    const a = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far);
    if (a) { best = a; best.oberflaeche = this.oberflaeche(a.face.a); }
    const c = this.instanzen?.strahl(this.ray, best ? best.distance : far); if (c) best = c;
    const f = this.verkehr?.strahl(this.ray, best ? best.distance : far); if (f) best = f;
    const b = this.gelaende.raycastFirst(this.ray, best ? best.distance : far);
    if (b && (!best || b.distance < best.distance)) { best = b; best.gelaende = true; }
    return this.tueren?.strahl(origin, dir, best ? best.distance : far) || best;
  }
  oberflaeche(ecke) {
    const T = this.teile; let lo = 0, hi = T.length / 2 - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ecke < T[m * 2]) hi = m; else lo = m + 1; }
    return T[lo * 2 + 1];
  }
  /** Höchster Boden (Gebäudeboden) unter einem Punkt, sonst null. Fahrende Körper zählen nicht: Beute und Gefallene blieben sonst in der Luft hängen. */
  floorBelow(x, y, z, maxDrop = 30) {
    this.ray.origin.set(x, y, z); this.ray.direction.set(0, -1, 0);
    const a = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, maxDrop);
    const b = this.instanzen?.strahl(this.ray, a ? a.distance : maxDrop);
    return b ? b.point.y : a ? a.point.y : null;
  }
}
