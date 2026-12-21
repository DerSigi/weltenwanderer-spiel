# Modell-Vertrag (für alle Modellierer)

Projekt: originelles Battle Royale aus der Ich-Perspektive mit realistischer Grafik in der Anmutung moderner
Militär-Shooter (three.js, eine HTML-Datei). Modelle sollen auf einem Foto nicht auffallen: echte Maße, echte
Bauweise, gebrauchte Oberflächen. Skins dürfen lustig sein, aber aus glaubwürdigen Materialien.
KEINE Nachbauten von Marken, Logos oder von Figuren, Orten, Gebäuden und Waffen aus existierenden Spielen.
Alles eigenes Design.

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
- `toon(farbe, opts)`: gecachtes PBR-Material mit Textur, Normalen und Rauheit (Name historisch, kein Cel-Shading).
  Nur dieses nutzen. Farben der Palette bringen ihre Oberfläche schon mit. Optionen:
  | Option | Bedeutung |
  |---|---|
  | `surf` | Oberfläche: `gras erde fels sand schnee putz holz stein ziegel metall stoff polymer leder rinde beton haut` oder `false` (glatt) |
  | `kachel` | Kacheln je Meter |
  | `staerke` | Stärke der Unebenheiten |
  | `roughness`, `metalness` | wie in three.js, blankes Metall: `metalness` über 0,5 |
  | `farbe` | wie stark die Textur die Farbe mitbestimmt |
  | `kanten` | abgeriebene Kanten (0 bis 1) |
  | `spiegel` | Spiegelungen aus dem Bild (nasse und glatte Flächen, Glas) |
  | `roh` | Farbe unverändert lassen, sonst wird sie auf natürliche Werte gedämpft |
  | `emissive`, `emissiveIntensity` | nur für leuchtende Teile |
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
- Nur prozedurale Geometrie (Box, Cylinder, Lathe, Extrude, Shape …), keine externen Dateien und keine eigenen
  Bilder: Texturen kommen aus `texturen/` über `surf`. Sichtbare Kanten fasen (`bevel` in `src/modelDetails.js`), sonst
  fehlt das Glanzlicht und es wirkt wie Spielzeug. Baudetails zeigen: Balken, Fensterrahmen, Dachüberstand, Fugen, Schrauben.
- Budget: max. ~15.000 Dreiecke pro Modell und wenige Meshes. Teile mit gleichem Material zu einer Geometrie
  zusammenführen (`mergeGeometries`), jedes Mesh kostet einen Zeichenaufruf in Bild und Schatten.
- Keine eigenen Lichter, keine eigenen Shader ohne Absprache. Nichts im Bildtakt neu anlegen.
- Module, die auch der Server lädt, dürfen keine Bilddateien importieren.
- Prüfen: `node tools/check.mjs <deine-datei>` muss ohne Fehler laufen.
- Ansehen: `node tools/preview.mjs <deine-datei> [exportName] [bild.png]` rendert ein PNG nach previews/ (Materialien
  und Texturen wie im Spiel). Danach im Spiel prüfen, denn Licht, Nebel und Filmkurve gibt es nur dort:
  `tools/shot.sh "x,z,yaw,pitch,höhe" bild.jpg "demo=fp&grafik=hoch"`. Bild ansehen und verbessern (mind. 2 Iterationen).
- Fasse nur deine eigene Datei an. Keine anderen Dateien ändern.
