// Nur die sichtbaren Kisten besitzen ein Modell. Kleine getrennte Vorräte
// für Truhen und Munitionskisten vermeiden ständiges Klonen am Sichtrand.
export function kistenModelle(scene, vorlage, bewegteDeckel) {
  const frei = { chest: [], crate: [] };
  function entfernen(c) {
    const g = c.group;
    if (!g) return;
    scene.remove(g);
    if (frei[c.kind].length < 32) frei[c.kind].push(g);
    c.group = c.lid = null; // Geometrie und Material gehören auch der Vorlage.
  }
  function zeigen(c, d, auge) {
    const innen = c.weit < 60;
    if (!(d < c.weit && Math.abs(c.y - auge.y) < (innen ? 7 : 90))) return entfernen(c);
    if (c.group) return;
    const g = c.group = frei[c.kind].pop() || vorlage(c.kind).clone(true);
    g.position.set(c.x, c.y, c.z); g.rotation.y = c.rot;
    g.traverse(o => { if (o.isMesh) o.castShadow = !innen; });
    c.lid = g.getObjectByName('Deckel');
    if (c.lid) {
      if (c.opened && !bewegteDeckel.has(c)) c.openT = 1;
      c.lid.rotation.x = c.opened ? -1.75 * c.openT : 0;
    }
    scene.add(g);
  }
  return { zeigen, entfernen };
}
