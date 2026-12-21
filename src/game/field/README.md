# Weltenwanderer – Versorgung und Bots

Die drei Regelmodule sind unabhängig von der Darstellung. Die 2D-Testarena bindet sie vollständig ein. Die Anbindung an den aktuellen 3D-Branch muss beim Zusammenführen erfolgen.

## Übergabe für Claude

Auf dem aktuellen Entwicklungsbranch im Repository zuerst den Kartenpatch einspielen, sofern dessen Dateien fehlen und die Arena gebaut werden soll. Dann `git am ~/Downloads/Weltenwanderer-Schild-Bots.patch` ausführen. Die neuen Dateien liegen unter `src/game/field/`. Die ersten drei Commits funktionieren ohne Inselpatch. Der vierte enthält die lokale Arena. Keine vorhandene Datei wird ersetzt.

1. In der Spielserver-Initialisierung die Felder aus `freshVitals()` bei jedem Rundenstart zurücksetzen. Bestehende Spieler- und Team-IDs erhalten. Bots mit leeren Waffenplätzen und ohne Reservemunition erzeugen, auch nach Neustart. Keine Ersatzwaffe im Bot-Update oder bei der Darstellung einsetzen. `spawn` zeigt das Datenformat. Die 3D-Position auf x, y, z abbilden. Für Solo eindeutige Teams verwenden.
2. In der bestehenden Schadenverarbeitung nach Treffer- und Teamprüfung `damage(p, amount, source)` genau einmal aufrufen. Normale Treffer gehen zuerst in den Schild. Sturm und Sturz verwenden 'storm' und 'fall'. Bei lethal den bestehenden Ablauf für Niederschlag und Ausscheiden aufrufen. Bereits niedergeschlagene Spieler über den vorhandenen Wiederbelebungsablauf behandeln. Bei Wiederbelebung Schild auf 0 setzen. Schildbruch über broken signalisieren. Schaden nicht doppelt abziehen.
3. Alte Heilgegenstände in Versorgungspakete umwandeln. H fordert `startCare` an. Bei Spielern `tickCare` serverseitig je Tick ausführen. Bei Bots übernimmt das `think`. Treffer unterbrechen die Nutzung. Bei Waffenwechsel oder Wiederbelebungsbeginn `cancelUse` aufrufen. Ein Paket gibt nach 1,8 s bis zu 50 Punkte, zuerst Leben und den Rest als Schild. Maximal fünf Pakete. Im HUD blaues Schild, grünes Leben, Vorrat und Fortschritt anzeigen.
4. Kisten und Beute stammen vom Server. Das kompakte Kistenformat ist {x,y,z,weapon,ammo,supplies,opened}. Für das bestehende Inventar die echte Gegenstandsvergabe in openChest einsetzen, Restbeute in der Welt belassen und das bestehende Kistenereignis an alle verteilen. rules.clear muss Sichtlinie und Hindernisse prüfen. rules.reach ist in der 3D-Welt 2,5 m. Die großzügigeren Distanzen der Arena gelten nur für die Vorschau.
5. `think(p,actors,boxes,now,rules)` erst nach Landung aufrufen. Für move den bestehenden Wegfinder verwenden. rules.cost liefert Wegkosten und Infinity für nicht erreichbare Ziele. seek sucht Bodenbeute, patrol nutzt die vorhandene Zonenlogik. Zum Schießen das bestehende Waffensystem anstelle des einfachen Arena-Treffermodells nutzen. In think erzeugte Treffer und geöffnete Kisten sind bereits verarbeitet. Ereignisse nur übertragen, nicht erneut ausführen.
6. Barriere gewährt sofort bis zu 30 Schild, Fokus verstärkt Treffer für 3,5 s um 35 %. Gemeinsame Abklingzeit 12 s. Bestehende Fähigkeiten bei Bedarf über den gleichen serverseitigen Einsatzpfad aufrufen. Die Tasten 1 und 2 sind nur für die Arena, die Waffenplätze des Hauptspiels beibehalten.
7. Serverzeit in Millisekunden verwenden. An Clients hp, shield, supplies, usingUntil, skillAt, focusUntil und Ausrüstung übertragen. Nur Aktionswünsche und IDs von Clients entgegennehmen. In Solo, LAN und Spielnetz je eine Runde mit Neustart, konkurrierendem Kistenzugriff und Wiederbelebung testen. Anleitungen und Build des Hauptprojekts aktualisieren.

## Tests und Vorschau

Im Projektstamm mit Node.js `node --test src/game/field/*.test.mjs` ausführen. Bei installiertem Kartenpatch kommen drei Rundentests hinzu. Mit `node src/game/field/build.mjs Inselkampf.html` die eigenständige Vorschau erzeugen. Das mitgelieferte Inselkampf.html lässt sich direkt im Desktop-Browser öffnen.

E öffnet eine Kiste. H versorgt dich. WASD bewegt dich. Leertaste schießt automatisch auf das nächste Ziel in Reichweite. 1 aktiviert die Barriere, 2 den Fokus. R startet neu. Bewege dich zum Kartenmittelpunkt, sobald der violette Sturm näher kommt.
