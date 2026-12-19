# Modell-Vertrag (für alle Modellierer)

Projekt: originelles Open-World-Spiel mit realistischer Grafik (weite Landschaft, natürliche Farben,
weiche Hügel). Läuft mit three.js im Browser/Mac. KEINE Nachbauten von Figuren, Orten, Gebäuden
oder Symbolen aus existierenden Spielen (z. B. Zelda/BotW) – alles eigenes Design.

## Dateiform
Jede Datei ist ein ES-Modul. Jede exportierte Funktion baut ein Modell:

```js
export function buildXyz({ THREE, toon, palette, mesh, rng }) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(4, 3, 4), toon(palette.plaster)));
  g.userData = { name: 'Xyz', footprint: 4 };
  return g;
}
```
- `THREE`: three.js-Namespace. **Nicht selbst `three` importieren** – nur den Parameter nutzen.
- `toon(color, { roughness, metalness })`: gecachtes realistisches PBR-Material (Name historisch; früher Cel-Shading). Nur dieses nutzen (Ausnahme: leuchtende Teile
  dürfen `toon(color, { emissive: color, emissiveIntensity: 0.8 })` nutzen).
- `palette`: Farbpalette in src/world/materials.js – bevorzugt diese Farben verwenden.
- `mesh(geo, mat)`: erzeugt Mesh mit Schatten.
- `rng()`: deterministischer Zufall 0..1 (für Variation, kein Math.random).

## Regeln
- Maßstab: 1 Einheit = 1 Meter, Spielfigur ist 1,8 m groß. Türen ~2,2 m hoch.
- Ursprung = Mitte der Grundfläche auf Bodenhöhe, +Y nach oben. Fundament darf bis y = -1
  in den Boden ragen (gegen Schweben am Hang).
- `userData.footprint` = Radius in Metern, den das Gelände darunter eingeebnet werden soll.
- `userData.name` = Anzeigename (deutsch).
- Optional `userData.update = (t) => {...}` für Animationen (t in Sekunden), z. B. Windmühlenflügel.
- Nur Primitive/prozedurale Geometrie (Box, Cylinder, Cone, Lathe, Extrude, Shape…), keine
  Texturen, keine externen Dateien. Low-Poly, flächige Formen, aber mit Details (Balken, Fenster,
  Dachüberstand, Treppen, Zäune, Fässer…), damit es lebendig wirkt.
- Budget: max. ~15.000 Dreiecke pro Modell, möglichst wenige Meshes (gleiches Material → Geometrien
  mit `BufferGeometryUtils.mergeGeometries` zusammenfassen ist erwünscht, aber dann importiere
  nichts – stattdessen einfach viele Meshes ist ok bis ~150 Meshes).
- Prüfen: `node tools/check.mjs <deine-datei>` muss ohne Fehler laufen.
- Ansehen: `node tools/preview.mjs <deine-datei> [exportName]` rendert ein PNG nach
  previews/ (Materialien wie im Spiel). Sieh dir das PNG mit dem Read-Tool an und
  verbessere das Modell, bis es gut aussieht (mind. 2 Iterationen).
- Fasse nur deine eigene Datei an. Keine anderen Dateien ändern.
