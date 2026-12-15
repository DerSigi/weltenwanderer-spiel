# Waffen-Vertrag (zusätzlich zu CONTRACT.md)

Jede Waffe ist eine exportierte Funktion `buildXyz({ THREE, toon, palette, mesh, rng, rarityColor })`,
die eine `THREE.Group` zurückgibt. `rarityColor` kann fehlen → Standard 0xb0b0b0 verwenden.

- Maßstab realistisch in Metern (Pistole ~0,22 m lang, Sturmgewehr ~0,9 m, Scharfschützengewehr ~1,2 m).
- Ausrichtung: Lauf zeigt nach **-Z** (vorne), +Y oben. Ursprung (0,0,0) = Griffstück, wo die rechte
  Hand greift (Hand umschließt den Griff unterhalb des Abzugs).
- `userData.muzzle = [x, y, z]` = Mündung (für Mündungsfeuer/Projektile).
- `userData.name` = Waffenname (deutsch, wie unten vorgegeben).
- Stil: stilisiert, Cel-Shading, klar lesbare Silhouette, leicht übertriebene Proportionen (comic-artig,
  nicht fotorealistisch). Eigenes Design – KEINE Nachbauten echter Markenwaffen oder Waffen aus
  bekannten Spielen. Fantasie-/Abenteuer-Anmutung passend zu einer Fachwerkdorf-Welt ist erwünscht
  (Holz, Messing, Stahl, Lederriemen).
- Die Seltenheitsfarbe `rarityColor` als Akzent einbauen (z. B. Streifen, Visier, Gravur, Leuchtelement).
- Budget: max. ~2.500 Dreiecke und max. 8 Meshes pro Waffe (gleiche Farbe zusammenführen, eigene kleine
  Merge-Hilfe in der Datei, nichts importieren).
- Prüfen: `node tools/check.mjs <datei>`; ansehen: `node tools/preview.mjs <datei> [export]`.
  Waffen sind klein: die Vorschau zoomt automatisch auf die Bounding-Box.
