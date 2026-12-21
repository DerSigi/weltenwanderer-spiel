# Waffen-Vertrag (zusätzlich zu CONTRACT.md)

Alle Waffen stehen in `src/weapons/waffen.js` und werden mit dem Baukasten `src/weapons/baukasten.js` gebaut.
Jede Waffe ist eine Funktion `buildXyz({ THREE, toon, palette, mesh, rarityColor })` → `THREE.Group`.
`rarityColor` kann fehlen (dann 0xb0b0b0).

## Stil
- Realistisch, Anmutung moderner Militär-Shooter: echte Maße, phosphatierter oder eloxierter Stahl, Kunststoff mit
  Griffstruktur, Holz nur bei den Flinten, abgeriebene Kanten, Schrauben, Stifte, Schienen, Auswurffenster, Bedienhebel.
- Eigene Formen und Fantasienamen. KEINE Markenlogos, keine Nachbauten realer Waffen oder Waffen aus anderen Spielen.
- Seltenheitsfarbe nur dezent: ein schmaler Ring oder Punkt (`ring(...)`).
- Man sieht die Waffe aus 30 cm von hinten oben und beim Zielen durch das Visier. Jede sichtbare Kante braucht eine Fase.

## Lage und Maße
- Meter, Lauf nach **-Z**, +Y oben, +X rechts. Ursprung = oberes Griffende (rechte Hand am Griff darunter).
- Im Baukasten wird in **Millimetern** gebaut: x rechts, y oben, **v nach vorn** (v = -z).

## userData
| Feld | Bedeutung |
|---|---|
| `name` | Anzeigename |
| `muzzle` [x,y,z] | Mündung |
| `sight` [x,y,z] | Punkt auf der Visierlinie am hinteren Visier bzw. an der Optik (x = 0). Beim Zielen liegt das Auge auf dieser Höhe, Blick parallel zum Lauf |
| `hand` [x,y,z] | Mitte des Querschnitts am Vorderschaft, wo die linke Hand greift (die Handfläche liegt etwa `breite/2` darunter) |
| `breite` | Schaftbreite dort |
| `hand2: 'pistole'` | linke Hand umfasst die rechte; `hand` liegt dann links am Griff |
| `auswurf` [x,y,z] | Hülsenauswurf |
| `optik` | `'rotpunkt'` oder `'fernrohr'`, fehlt bei offener Visierung |
| `schlitten`, `pumpe`, `verschluss`, `trommel`, `laeufe` | Name der beweglichen Untergruppe, falls vorhanden |

Untergruppen (über `getObjectByName`): `magazin` (Ursprung am Magazinschacht, beim LMG samt Gurt), `schlitten`, `pumpe`, `verschluss` (jeweils entlang z
verschieben, +z = nach hinten), `trommel` (Drehachse z), `laeufe` (Drehpunkt am Scharnier, Abkippen um x). `punkt` ist das Leuchtabsehen:
Es liegt optisch im Unendlichen, zeigt also immer dorthin, wohin der Lauf zeigt, und ist nur beim Blick durch die Optik sichtbar.

## Material
Alle festen Teile einer Gruppe liegen in einem Mesh mit einem gemeinsamen Shader. Werkstoff, Farbe und Kantenabrieb stecken in den Vertexdaten
(`STOFFE` in `baukasten.js`), dazu kommt je Waffe eine kleine 3D-Textur mit Umgebungsverdeckung. Material deshalb **nicht** klonen oder ersetzen
(`Material.clone()` verliert den Shader). Helligkeit im Schatten: `waffenLicht.value`.

## Budget und Prüfung
- Unter 40.000 Dreiecke und höchstens 12 Meshes je Waffe.
- `node tools/check.mjs src/weapons/waffen.js`. Das Modul muss ohne Browser in Node ladbar bleiben (keine Bild-Importe, kein `document`).
