// Beim Laden einmal alles zeichnen, was in der Runde zum ersten Mal auftauchen kann: Shader entstehen und Texturen wandern sonst erst beim
// ersten Anblick auf die Grafikkarte, dann steht das Bild 0,1 bis 0,3 Sekunden. Übersetzen allein genügt nicht, weil der Schatten eigene
// Shader hat und mancher Treiber den Rest beim ersten Zeichnen nachholt.

/** Je Material und Bauart (Instanzen, Knochen, Farben, Schatten) ein Objekt, das dafür stehen kann. Auch Ausgeblendetes zählt. */
export function vertreter(wurzeln) {
  const da = new Map();
  for (const w of wurzeln) w.traverse(o => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; const a = o.geometry?.attributes || {};
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue; const k = [m.uuid, +!!o.isInstancedMesh, +!!o.instanceColor, +!!o.isSkinnedMesh, +!!o.castShadow, +!!a.color, a.color?.itemSize || 0, +!!a.tangent, +!!a.uv1].join();
      if (!da.has(k)) da.set(k, o);
    }
  });
  return [...new Set(da.values())];
}

/** Objekte samt Eltern für die Dauer von tun() sichtbar und ohne Prüfung des Bildausschnitts. Danach ist alles wie vorher. */
export function sichtbarFuer(objekte, tun) {
  const alt = new Map(), merke = o => { if (!alt.has(o)) alt.set(o, [o.visible, o.frustumCulled]); };
  for (const o of objekte) { merke(o); o.frustumCulled = false; for (let p = o; p; p = p.parent) { merke(p); p.visible = true; } }
  try { return tun(); } finally { for (const [o, [v, f]] of alt) { o.visible = v; o.frustumCulled = f; } }
}
