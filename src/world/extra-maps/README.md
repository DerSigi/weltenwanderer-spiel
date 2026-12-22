# Zusätzliche Inseln für Weltenwanderer

Die Dateien ergänzen den Quellbaum und ändern keine vorhandene Karte. **Eingebaut** (21.12.2026): Kartenwahl, Netz, Bots, Beute und Minikarte siehe `AGENTS.md` und `src/world/terrain.js` (`MAPS`, `setMap`). Die Schritte unten beschreiben, wie die Anbindung entstanden ist.

## Einbau im Zielbranch

1. Im Git-Stamm auf einem neuen Branch den Patch mit `git am /Pfad/Weltenwanderer-Maps.patch` einspielen. Bei bereits entpackten Quelldateien entfällt dieser Schritt.
2. In der Lobby die bestehende Standardkarte behalten und die Einträge aus `maps` in `index.mjs` ergänzen. Nur der Host darf vor dem Start wechseln. Auf dem Server die ID gegen den Katalog prüfen und an alle Clients inklusive später beitretender Spieler im Lobby- und Matchzustand senden. Bei fehlender ID den bisherigen Spielstand verwenden.
3. Für neue IDs `const world = makeWorld(id)` vor dem Weltaufbau aufrufen. Alle Höhenabfragen für Mesh, Kollision, Bots, Loot und Kartenansicht müssen dasselbe `world.heightAt(x,z)` nutzen. Die Rohmodule enthalten keine Dämme. Koordinaten in Metern von −500 bis 500, Norden bei negativem z, Wasserhöhe 0. Die Dammkrone ist 10 m breit. Für das Kollisionsmesh bei Übergängen höchstens 4 m Rasterweite verwenden.
4. `world.pois` enthält je Ort [Name, x, z] mit 25 m freier Baufläche. Dort die vorhandenen Gebäude und Beute platzieren. `world.roads` verbindet jeweils zwei Ortsindizes. Die Fahrbahn und Eingänge freihalten. `world.colors` liefert Wasser-, Strand-, Boden-, Hochland- und Gipfelfarben.
5. Bei Wechsel Terrain, Kollision, Minimap, Loot und Bots neu erzeugen. Busroute und Sturm an die Kartengrenzen anpassen. Solo, LAN und Spielnetz mit zwei Clients einschließlich Rückkehr zur bisherigen Karte prüfen. Anschließend den normalen Projektbuild ausführen.

## Lokaler Test

Im Ordner dieser Datei mit Node.js `node test.mjs` aufrufen. `node preview.mjs` erzeugt Inseltest.html als eigenständige 2D-Teststrecke für den Browser. Die Vorschau ist unabhängig von der 3D-Engine.

## Stadtkarten

`stadt.mjs` (Eisenhafen) und die Liste `staedte.mjs` funktionieren anders als die Naturkarten: kein Höhenmodell, sondern ein Plan aus Blöcken, Häusern und Straßenobjekten auf ebenem Boden. Format steht oben in `stadt.mjs`, gebaut wird er von `src/world/stadt.js`. Neue Stadt: `stadtPlan({...})` mit eigener Funktion `viertel(i, j, x, z)` aufrufen und in `staedte.mjs` eintragen, danach `node tools/test-stadt.mjs` anpassen und laufen lassen.

## Kleine Karten nach echten Orten

`weisseshaus.mjs`, `bank.mjs`, `alcatraz.mjs` und `louvre.mjs` stellen ein großes Gebäude aus `src/buildings/orte/` in die Mitte und Deckung darum herum. Startplätze, Flaggen, Hügel, Punkte und Bombenplätze stehen unter `arena`. Neue Karte: Gebäude in `src/buildings/orte/index.js` und Karte in `staedte.mjs` eintragen (`arena: true`, `bombe: true`), dann `node tools/test-orte.mjs <id>`, `node tools/test-modi.mjs <id>` und `node tools/test-bombe.mjs <id> spiele=4`. Kartenbild: Blick in `tools/kartenbilder.mjs`, Import in `src/ui/kartenBilder.js`.
