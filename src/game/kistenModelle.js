// Truhen und Munitionskisten gesammelt zeichnen: je Art eine Instanz je Material (Korpus und Deckel getrennt),
// statt jede Kiste einzeln. Eine sichtbare Kiste trägt nur ihren Zustand (group, lid), in der Szene stehen die Instanzen.
import * as THREE from 'three';

const DECKEL_AUF = -1.75; // Drehung des offenen Deckels
const SCHATTEN_BIS = 60; // m, weiter weg sieht man den Schatten einer Kiste nicht mehr
const IMMER = 30; // m, so nah bleiben Kisten auch hinter der Kamera gezeichnet (ihr Schatten fällt ins Bild)
const KUGEL = new THREE.Sphere(), FRUSTUM = new THREE.Frustum(), _vp = new THREE.Matrix4();
const M = new THREE.Matrix4(), D = new THREE.Matrix4(), R = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0);

export function kistenModelle(scene, vorlage, bewegteDeckel) {
  const arten = {}; // Art → { korpus, deckel, gelenk, stapel: [fern, nah] }

  /** Teile der Vorlage nach Korpus und Deckel trennen, Lage in die Geometrie rechnen. */
  function art(kind) {
    if (arten[kind]) return arten[kind];
    const v = vorlage(kind), lid = v.getObjectByName('Deckel'), a = { korpus: [], deckel: [], gelenk: new THREE.Vector3(), stapel: [null, null] };
    v.updateMatrixWorld(true);
    const zurueck = v.matrixWorld.clone().invert(), lidZurueck = new THREE.Matrix4();
    if (lid) { a.gelenk.copy(lid.position); lidZurueck.copy(lid.matrixWorld).invert(); }
    v.traverse(o => {
      if (!o.isMesh) return;
      let imDeckel = false; for (let p = o; p; p = p.parent) if (p === lid) imDeckel = true;
      const geometry = o.geometry.clone().applyMatrix4(_vp.multiplyMatrices(imDeckel ? lidZurueck : zurueck, o.matrixWorld));
      (imDeckel ? a.deckel : a.korpus).push({ geometry, material: o.material, schatten: o.castShadow });
    });
    return arten[kind] = a;
  }
  /** Instanzen für eine Art, mit oder ohne Schatten. Wächst, wenn mehr Kisten zu sehen sind. */
  function stapel(a, nah, anzahl) {
    let s = a.stapel[nah];
    if (s && s.platz >= anzahl) return s;
    if (s) for (const im of s.netze) { scene.remove(im); im.dispose(); }
    let platz = s ? s.platz : 32; while (platz < anzahl) platz *= 2;
    s = a.stapel[nah] = { platz, netze: [], n: 0, matrizen: [null, null] };
    [a.korpus, a.deckel].forEach((teile, t) => {
      s.matrizen[t] = new THREE.InstancedBufferAttribute(new Float32Array(platz * 16), 16).setUsage(THREE.DynamicDrawUsage);
      for (const teil of teile) {
        const im = new THREE.InstancedMesh(teil.geometry, teil.material, 0);
        im.instanceMatrix = s.matrizen[t]; im.count = 0; im.visible = false; im.frustumCulled = false; im.name = 'Kisten';
        im.castShadow = !!nah && teil.schatten; im.receiveShadow = true; scene.add(im); s.netze.push(im);
      }
    });
    return s;
  }

  function entfernen(c) { c.group = c.lid = null; }
  function zeigen(c, d, auge) {
    const innen = c.weit < 60;
    if (!(d < c.weit && Math.abs(c.y - auge.y) < (innen ? 7 : 90))) return entfernen(c);
    if (c.group) return;
    c.group = { schatten: !innen };
    c.lid = { rotation: { x: 0 } };
    if (c.opened && !bewegteDeckel.has(c)) c.openT = 1;
    c.lid.rotation.x = c.opened ? DECKEL_AUF * c.openT : 0;
  }
  /** Jedes Bild: die sichtbaren Kisten der Liste in die Instanzen schreiben. zoom < 1 beim Zielfernrohr. */
  function zeichnen(liste, camera, zoom = 1) {
    camera.updateMatrixWorld();
    FRUSTUM.setFromProjectionMatrix(_vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    const auge = camera.position, wahl = { chest: [[], []], crate: [[], []] };
    for (const c of liste) {
      if (!c.group) continue;
      const d = Math.hypot(c.x - auge.x, c.z - auge.z);
      KUGEL.center.set(c.x, c.y + 0.4, c.z); KUGEL.radius = 1.2;
      if (d > IMMER && !FRUSTUM.intersectsSphere(KUGEL)) continue;
      wahl[c.kind][c.group.schatten && d * zoom < SCHATTEN_BIS ? 1 : 0].push(c);
    }
    for (const kind in wahl) wahl[kind].forEach((kisten, nah) => {
      if (!kisten.length && !arten[kind]?.stapel[nah]) return;
      const a = art(kind), s = stapel(a, nah, kisten.length);
      kisten.forEach((c, i) => {
        M.makeRotationY(c.rot).setPosition(c.x, c.y, c.z);
        M.toArray(s.matrizen[0].array, i * 16);
        D.makeRotationAxis(X, c.lid?.rotation.x || 0).setPosition(a.gelenk);
        R.multiplyMatrices(M, D).toArray(s.matrizen[1].array, i * 16);
      });
      for (const p of s.matrizen) if (kisten.length) { p.clearUpdateRanges(); p.addUpdateRange(0, kisten.length * 16); p.needsUpdate = true; }
      for (const im of s.netze) { im.count = kisten.length; im.visible = kisten.length > 0; }
    });
  }
  /** Kartenwechsel: nichts mehr anzeigen, bis neu gezeichnet wird. */
  function leeren() { for (const a of Object.values(arten)) for (const s of a.stapel) for (const im of s?.netze || []) { im.count = 0; im.visible = false; } }
  return { zeigen, entfernen, zeichnen, leeren };
}
