// Vereinfachtes Waffenmodell für entfernte Spieler. Eine Waffe hat bis zu 35.000 Dreiecke in sechs Teilen, bei vielen Bots kostet das mehr
// als alle Figuren zusammen. Ab einigen Metern reicht EIN Netz mit wenigen Tausend Dreiecken und Farbe je Eckpunkt.
import * as THREE from 'three';
import { satzById } from '../weapons/saetze.js';

const ZELLE = 0.022; // m, Rasterweite beim Zusammenlegen der Eckpunkte
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.35 }); material.name = 'waffeFern';
const fertig = new Map();

const zierteil = (o) => { for (; o; o = o.parent) if (o.name.startsWith('zier')) return true; return false; };
/** Eckpunkte derselben Rasterzelle und Farbe zusammenlegen, zusammengefallene und doppelte Dreiecke weglassen. */
function vereinfache(modell) {
  const pos = [], farbe = [], idx = [], punkte = new Map(), schon = new Set(), v = new THREE.Vector3(), lage = new THREE.Matrix4();
  const fern = satzById(modell.userData.satz)?.fern.map(c => new THREE.Color(c)); // Waffen-Skin: die Farbe steckt sonst nur im Shader
  modell.updateMatrixWorld(true); const zurueck = modell.matrixWorld.clone().invert(); let teil = 0;
  modell.traverse(o => {
    if (!o.isMesh || !o.visible || o.material.transparent && !o.material.name.startsWith('haut')) return; teil++;
    const P = o.geometry.attributes.position, ix = o.geometry.index?.array, n = ix ? ix.length : P.count, c = o.material.color, F = o.material.vertexColors && o.geometry.attributes.color, st = fern && !zierteil(o) && o.geometry.attributes.stoff, d = []; lage.multiplyMatrices(zurueck, o.matrixWorld);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, ix ? ix[i] : i).applyMatrix4(lage);
      const k = `${teil}:${Math.round(v.x / ZELLE)}:${Math.round(v.y / ZELLE)}:${Math.round(v.z / ZELLE)}`; let q = punkte.get(k);
      if (q === undefined) { punkte.set(k, q = pos.length / 3); pos.push(v.x, v.y, v.z); const e = ix ? ix[i] : i, s = st ? st.getX(e) : -1; if (s >= 0 && s < 13) { const u = fern[s > 4 && s < 10 ? 1 : 0]; farbe.push(u.r, u.g, u.b); } else farbe.push(c.r * (F ? F.getX(e) : 1), c.g * (F ? F.getY(e) : 1), c.b * (F ? F.getZ(e) : 1)); }
      d[i % 3] = q; if (i % 3 < 2 || d[0] === d[1] || d[1] === d[2] || d[0] === d[2]) continue;
      const s = d.slice().sort((a, b) => a - b).join(); if (!schon.has(s)) { schon.add(s); idx.push(d[0], d[1], d[2]); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Waffe eines Fernspielers umschalten: fern = einfaches Netz statt des vollen Modells. id = Waffe, waffe = Gruppe aus weaponModel(). */
export function waffeStufe(waffe, id, fern) {
  if (waffe.userData.fern === fern || waffe.userData.nah) return; // Messer sind klein genug
  let netz = waffe.userData.fernNetz;
  if (fern && !netz) {
    const k = waffe.userData.schluessel || id; let g = fertig.get(k); if (!g) fertig.set(k, g = vereinfache(waffe)); // eigene Kennung je Aufsatz-Auswahl
    netz = waffe.userData.fernNetz = new THREE.Mesh(g, material); netz.castShadow = !!waffe.children[0]?.castShadow; netz.receiveShadow = true; netz.raycast = () => {}; waffe.add(netz);
  }
  waffe.userData.fern = fern; for (const o of waffe.children) o.visible = o === netz ? fern : !fern;
}
