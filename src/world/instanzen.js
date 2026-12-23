// Viele gleiche Modelle (Häuser, Autos, Laternen) als Instanzen: je Typ drei Detailstufen und EINE Kollisionsgeometrie.
// Drehungen nur in 90°-Schritten, damit Kollision und Suche exakt und billig bleiben. Läuft auch im Server (nurKollision).
import * as THREE from 'three';
import { ausserhalb } from '../game/kapselTest.js';
import { MeshBVH } from 'three-mesh-bvh';

export const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1]; // rot 0–3 = Drehung um y in Vierteldrehungen (wie rotation.y = rot·π/2)
/** Punkt eines Modells in Weltkoordinaten. */
export const inWelt = (o, x, y, z) => [o.x + x * COS[o.rot] + z * SIN[o.rot], o.y + y, o.z - x * SIN[o.rot] + z * COS[o.rot]];

/** Kollisionsdreiecke eines Modells zusammenfassen; teile = Oberfläche je Dreiecksbereich (für Einschläge), glas = hält nur Spieler auf, keine Strahlen (userData.durchschuss). */
export function kollision(gruppe) {
  const l = [], glas = [], teile = []; let n = 0; gruppe.updateMatrixWorld(true);
  gruppe.traverse(o => { if (!o.isMesh || o.userData.optik && !o.userData.durchschuss) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), a = g.attributes.position; if (o.userData.durchschuss) { glas.push(a.array); return; } l.push(a.array); n += a.count; teile.push(n, o.material?.userData?.surf || null); });
  if (!n) return null;
  const netz = (l) => { const p = new Float32Array(l.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of l) { p.set(a, o); o += a.length; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.computeBoundingBox(); return { geo, bvh: new MeshBVH(geo, { maxLeafSize: 8 }) }; };
  const k = { ...netz(l), teile, glas: glas.length ? netz(glas) : null }; k.box = k.geo.boundingBox.clone(); if (k.glas) k.box.union(k.glas.geo.boundingBox); return k;
}

const kolCache = new Map(); // Typ → fertige Kollision und Daten: beim nächsten Kartenwechsel sofort da

export class Instanzen {
  /** bauer: { typ: fn(ctx) }, ctxFor(seed) wie in world.js. weiten = [bis hier mit Einrichtung, bis hier mit Öffnungen]. */
  constructor(bauer, ctxFor, { nurKollision = false } = {}) { this.bauer = bauer; this.ctxFor = ctxFor; this.nurKollision = nurKollision; this.typen = new Map(); this.liste = []; }
  typ(id) {
    let t = this.typen.get(id); if (t) return t;
    let k = kolCache.get(id);
    if (!k && !this.bauer[id]) throw new Error("Unbekanntes Kürzel im Stadtplan: " + id);
    if (!k) { const g = this.bauer[id]({ ...this.ctxFor(7), nurKollision: true }); k = { kol: kollision(g), daten: g.userData }; kolCache.set(id, k); }
    t = { id, ...k, liste: [], stufen: [] }; this.typen.set(id, t); return t;
  }
  add(id, x, y, z, rot = 0) { const t = this.typ(id), o = { typ: t, x, y, z, rot: ((rot % 4) + 4) % 4 }; t.liste.push(o); this.liste.push(o); return o; }

  /** Tauscht das Aussehen gegen das beschädigte Modell (userData.kaputt) oder zurück. Die Kollision bleibt, wie sie ist. */
  tausche(o, kaputt) {
    const a = o.typ, b = a.daten.kaputt && this.typen.get(a.daten.kaputt); if (!b?.stufen.length || !!o.kaputt === kaputt) return false;
    const [von, nach] = kaputt ? [a, b] : [b, a], i = von.liste.indexOf(o); von.liste.splice(i, 1); nach.liste.push(o); o.kaputt = kaputt; this.neu = true; return true; // neu: nächstes Bild verteilt neu, auch wenn die Kamera steht
  }

  /** Zeichenpuffer anlegen. haus(id) = großes Modell: drei Stufen mit weiten Grenzen. */
  zeichnen(szene) {
    if (this.nurKollision) return;
    for (const t of [...this.typen.values()]) if (t.daten.kaputt) this.typ(t.daten.kaputt).platz = t.liste.length;
    for (const t of this.typen.values()) {
      const H = t.daten.hoehe || 0; t.radius = Math.hypot(t.daten.footprint || 1, H / 2); t.mitte = H / 2; t.gross = !!H;
      t.grenzen = t.daten.klein ? [28, 120, 120] /* Kleinkram am Straßenrand: keine Fernstufe, Schatten nur nah */ : t.daten.masse ? [40, 260, Infinity] : t.gross ? [60, 300, Infinity] : [32, 110, (t.daten.footprint || 1) > 3.9 ? 900 : 380];
      // Alle Teile eines Typs leben bis zum gemeinsamen Kartenwechsel. Pro Detailstufe
      // teilen sie eine Matrixliste, die Einrichtung hat eine eigene Sichtweite.
      t.puffer = [null, null, null, null];
      t.anzahl = [0, 0, 0, 0];
      for (let s = 0; s < (t.daten.klein ? 2 : 3); s++) {
        const g = this.bauer[t.id]({ ...this.ctxFor(7), stufe: s }); g.updateMatrixWorld(true); const m = [];
        g.traverse(o => { if (!o.isMesh || !o.visible) return; const geo = o.matrixWorld.equals(EINS) ? o.geometry : o.geometry.clone().applyMatrix4(o.matrixWorld);
          const fach = o.userData.nahbei ? 3 : s;
          const im = new THREE.InstancedMesh(geo, o.material, 0);
          im.instanceMatrix = t.puffer[fach] ||= new THREE.InstancedBufferAttribute(new Float32Array((t.platz || t.liste.length) * 16), 16).setUsage(THREE.DynamicDrawUsage);
          im.name = t.id + '/' + s; im.nahbei = !!o.userData.nahbei; im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = o.castShadow && !(s === 0 && o.userData.fein) && !t.daten.schattenlos && !(s && t.daten.klein) && !(s === 2 && !t.gross); /* Schatten kleiner Dinge jenseits von 110 m sieht niemand */ im.receiveShadow = true; im.layers.enable(1); szene.add(im); m.push(im); });
        t.stufen.push(m);
      }
      for (const o of t.liste) o.m = new THREE.Matrix4().makeRotationY(o.rot * Math.PI / 2).setPosition(o.x, o.y, o.z);
    }
  }
  /** Instanzen nach Entfernung und Blickfeld auf die Stufen verteilen. Zielfernrohr: Entfernung schrumpft mit dem Bildwinkel. detail = Detailweite aus den Grafikeinstellungen; ganz verschwinden darf dadurch nichts früher. */
  aktualisieren(auge, frustum, zoom = 1, detail = 1) {
    this.neu = false;
    for (const t of this.typen.values()) {
      if (!t.stufen.length) continue;
      const n = t.anzahl, [g0, g1, g2] = t.grenzen;
      n.fill(0);
      // Durch die offenen Seiten sind Paletten, Kisten und Rohre in der ganzen Nahstufe zu sehen.
      const innen = t.id === 'rohbau' ? g0 : INNEN;
      for (const o of t.liste) {
        const dx = o.x - auge.x, dz = o.z - auge.z, d = Math.max(0, Math.hypot(dx, dz) - t.radius * 0.6), e = d * zoom / detail;
        if (e * Math.min(1, detail) > g2) continue;
        if (frustum && d > (t.daten.klein || t.daten.schattenlos ? 6 : 90)) { KUGEL.center.set(o.x, o.y + t.mitte, o.z); KUGEL.radius = t.radius + 2 + d * 0.06; if (!frustum.intersectsSphere(KUGEL)) continue; } // in der Nähe bleiben Schattenwerfer hinter der Kamera
        const s = e < g0 ? 0 : e < g1 ? 1 : 2;
        if (t.puffer[s]) o.m.toArray(t.puffer[s].array, n[s]++ * 16);
        if (s === 0 && t.puffer[3] && e < innen && imBild(o, t, frustum)) o.m.toArray(t.puffer[3].array, n[3]++ * 16);
      }
      for (let i = 0; i < 4; i++) {
        const p = t.puffer[i];
        if (!n[i]) continue;
        p.clearUpdateRanges(); p.addUpdateRange(0, n[i] * 16); p.needsUpdate = true;
      }
      for (let s = 0; s < t.stufen.length; s++) for (const im of t.stufen[s]) {
        im.count = n[im.nahbei ? 3 : s]; im.visible = im.count > 0;
      }
    }
  }
}
const imBild = (o, t, frustum) => { if (!frustum) return true; KUGEL.center.set(o.x, o.y + t.mitte, o.z); KUGEL.radius = t.radius + 1; return frustum.intersectsSphere(KUGEL); }; // Einrichtung wirft keinen Schatten, hinter der Kamera fällt sie weg
const INNEN = 9, EINS = new THREE.Matrix4(), KUGEL = new THREE.Sphere();

/** Kollision aller Instanzen: Raster aus Zellen, darin die Suchbäume der Typen. Von src/game/collision.js benutzt. */
export class InstanzKollision {
  constructor(liste, zelle = 20) {
    this.zelle = zelle; this.raster = new Map(); this.lauf = 0; this.box = new THREE.Box3(); this.a = new THREE.Vector3();
    for (const o of liste) {
      const k = o.typ.kol; if (!k) continue; const p = inWelt(o, k.box.min.x, k.box.min.y, k.box.min.z), q = inWelt(o, k.box.max.x, k.box.max.y, k.box.max.z);
      const e = { o, k, c: COS[o.rot], s: SIN[o.rot], lauf: 0, box: new THREE.Box3(new THREE.Vector3(Math.min(p[0], q[0]), p[1], Math.min(p[2], q[2])), new THREE.Vector3(Math.max(p[0], q[0]), q[1], Math.max(p[2], q[2]))) };
      for (let i = Math.floor(e.box.min.x / zelle); i <= Math.floor(e.box.max.x / zelle); i++) for (let j = Math.floor(e.box.min.z / zelle); j <= Math.floor(e.box.max.z / zelle); j++) { const s = i * 4096 + j; let z = this.raster.get(s); if (!z) this.raster.set(s, z = []); z.push(e); }
    }
  }
  /** Kapselachse (in Weltkoordinaten) aus nahen Instanzen herausschieben. Gibt true zurück, wenn etwas verschoben wurde. */
  kapsel(seg, r) {
    const Z = this.zelle, B = this.box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end).expandByScalar(r), lauf = ++this.lauf; let bewegt = false;
    for (let i = Math.floor(B.min.x / Z); i <= Math.floor(B.max.x / Z); i++) for (let j = Math.floor(B.min.z / Z); j <= Math.floor(B.max.z / Z); j++) for (const e of this.raster.get(i * 4096 + j) || LEER) {
      if (e.lauf === lauf || !e.box.intersectsBox(B)) continue; e.lauf = lauf;
      if (kapselAn(e, seg, r)) bewegt = true;
    }
    return bewegt;
  }
  /** Nächster Treffer eines Strahls, sonst null. Ergebnis wie three-mesh-bvh (point, distance, face.normal in Weltkoordinaten), dazu oberflaeche. */
  strahl(ray, far) {
    const Z = this.zelle, O = ray.origin, D = ray.direction, lauf = ++this.lauf; let best = null, grenze = far;
    let i = Math.floor(O.x / Z), j = Math.floor(O.z / Z); const si = D.x > 0 ? 1 : -1, sj = D.z > 0 ? 1 : -1, di = Math.abs(Z / D.x), dj = Math.abs(Z / D.z);
    let ti = D.x ? ((si > 0 ? i + 1 : i) * Z - O.x) / D.x : Infinity, tj = D.z ? ((sj > 0 ? j + 1 : j) * Z - O.z) / D.z : Infinity, t = 0;
    for (let n = 0; n < 400 && t <= grenze; n++) {
      for (const e of this.raster.get(i * 4096 + j) || LEER) {
        if (e.lauf === lauf) continue; e.lauf = lauf; const p = ray.intersectBox(e.box, this.a); if (!p || p.distanceTo(O) > grenze && !e.box.containsPoint(O)) continue;
        const h = strahlAn(e, ray, grenze); if (h) { grenze = h.distance; best = h; best.e = e; }
      }
      if (ti < tj) { t = ti; ti += di; i += si; } else { t = tj; tj += dj; j += sj; } if (t === Infinity) break;
    }
    return best && strahlFertig(best);
  }
}
const LEER = [], LB = new THREE.Box3(), SEG = new THREE.Line3(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), RAY = new THREE.Ray();
const rein = (v, w, { o, c, s }) => { const x = w.x - o.x, z = w.z - o.z; v.set(x * c - z * s, w.y - o.y, x * s + z * c); };
/** Kapselachse aus einem Eintrag { o: { x, y, z }, k: Kollision, c, s: Kosinus und Sinus der Drehung } schieben; true, wenn etwas verschoben wurde. Auch für bewegte Körper (nahverkehr.js). */
export function kapselAn(e, seg, r) {
  const L = SEG, { o, c, s } = e; rein(L.start, seg.start, e); rein(L.end, seg.end, e);
  const lb = LB.makeEmpty().expandByPoint(L.start).expandByPoint(L.end).expandByScalar(r); let hier = false;
  const pruefe = ({ bvh }) => bvh.shapecast({ intersectsBounds: b => b.intersectsBox(lb), intersectsTriangle: tri => {
    if (ausserhalb(tri, L, r)) return;
    const d = tri.closestPointToSegment(L, VA, VB); if (d >= r) return; const dir = VB.sub(VA).normalize(); if (!isFinite(dir.x)) return;
    L.start.addScaledVector(dir, r - d); L.end.addScaledVector(dir, r - d); hier = true; } });
  pruefe(e.k); if (e.k.glas) pruefe(e.k.glas); if (!hier) return false;
  for (const [w, v] of [[seg.start, L.start], [seg.end, L.end]]) w.set(o.x + v.x * c + v.z * s, o.y + v.y, o.z - v.x * s + v.z * c);
  return true;
}
/** Treffer eines Strahls auf einen Eintrag, noch in dessen Koordinaten; strahlFertig() rechnet ihn in die Welt um. */
export function strahlAn(e, { origin: O, direction: D }, weit) {
  const { o, c, s } = e, x = O.x - o.x, z = O.z - o.z; RAY.origin.set(x * c - z * s, O.y - o.y, x * s + z * c); RAY.direction.set(D.x * c - D.z * s, D.y, D.x * s + D.z * c);
  const h = e.k.bvh.raycastFirst(RAY, THREE.DoubleSide, 0, weit); return h && h.distance <= weit ? h : null;
}
export function strahlFertig(best) {
  const { o, c, s, k } = best.e, p = best.point, q = best.face.normal; p.set(o.x + p.x * c + p.z * s, o.y + p.y, o.z - p.x * s + p.z * c); q.set(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
  let l = 0; while (l < k.teile.length - 2 && best.face.a >= k.teile[l]) l += 2; best.oberflaeche = k.teile[l + 1]; best.inst = o; delete best.e; return best;
}
