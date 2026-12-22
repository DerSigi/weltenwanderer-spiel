# Weltenwanderer – Regeln für KI-Assistenten (Claude, ChatGPT/Codex, …)

Dieses Projekt wird von **mehreren KI-Assistenten parallel** bearbeitet (Claude und ChatGPT), Auftraggeber ist Kai.
Diese Datei ist die gemeinsame Arbeitsgrundlage. **Vor jeder Arbeit lesen: `AGENTS.md` und `HANDOFF.md`.**

## Das Spiel
Originelles Battle Royale in der Anmutung moderner Militär-Shooter und Bodycam-Aufnahmen: realistisches Licht, nasse und spiegelnde Flächen, realistische Waffen. **Nur Ich-Perspektive** (keine Schulterkamera, keine Taste V). Läuft als EINE HTML-Datei im Browser (three.js), Mehrspieler im LAN.
Skins dürfen lustig sein, aber mit echten Materialien (Stoff, Leder, Metall) statt Comic-Look. Kein Cel-Shading, keine Umrisslinien, keine Volltonflächen.
Sprache im Spiel, in Kommentaren und Doku: **Deutsch**. Lizenz MIT.
**Eigenes Design:** keine Figuren, Orte, Namen, Logos oder Assets aus existierenden Spielen nachbauen.

## Repository und Desktop-App
Gemeinsamer Stand ist das **öffentliche** Repo `https://github.com/DerSigi/weltenwanderer-spiel` (seit 20.12.2026, das alte private `DerSigi/weltenwanderer` ist nur noch Archiv).
Commits nur mit anonymer Adresse (`123293667+DerSigi@users.noreply.github.com` o. ä.), nie mit privater Mail.
Jeder Merge auf `main` wird automatisch als Spiel-Update an die Desktop-App ausgeliefert. Details und Regeln: **`DESKTOP-APP.md`**.

## Bauen und testen
```
npm install
node tools/test-match.mjs      # Lobby, Bots, Teamgrößen und Rundenwechsel
node tools/test-modi.mjs [Art] # Spielarten der kleinen Karte: jede läuft mit Bots bis zum Ende
node tools/test-karten.mjs     # Kartenwahl, Spätbeitritt, Beute und Bots auf allen Karten
node tools/test-stadt.mjs      # Eisenhafen: Türen, Kisten, Wege in jedem Haustyp, 60 Bots im Häuserkampf bis zum Sieg
node build.mjs                 # → dist/index.html (Spiel) + dist/weltenwanderer-server.cjs (LAN-Server)
node dist/weltenwanderer-server.cjs 8080   # Server, dann http://localhost:8080 öffnen
```
- Fertige Kopien liegen zusätzlich im Hauptordner: `Weltenwanderer.html`, `weltenwanderer-server.cjs`.
  Nach jedem Build aktualisieren: `cp dist/index.html Weltenwanderer.html && cp dist/weltenwanderer-server.cjs .`
- Einzelmodell prüfen: `node tools/check.mjs <datei>` · Vorschau-PNG: `node tools/preview.mjs <datei> [export]`
- Screenshot ohne Fenster (Linux, Chrome nötig): `tools/shot.sh "x,z,yaw,pitch,höhe" out.jpg "demo=fp&w=grenzer&grafik=hoch"`
  Test-Parameter in der URL: `?shot=…&demo=fp|bus|fall|glide&w=<waffe>&ads=1&karte=<id>&grafik=niedrig|mittel|hoch|ultra&killdummy=1|selfdie=1&kt=Sekunden`, Lobby: `?lobby=1|spind|fortschritt`
- Ganzer Durchlauf mit echten Tasten (Lobby, Übungsplatz, Runde, Tod, Zuschauen, Lobby): `node tools/test-durchlauf.mjs [Bildordner] [platz|runde]`, braucht Playwright. `?test=1` stellt dafür `window.__ww` bereit
- Konsolenfehler suchen: `tools/errs.sh "shot=40,402,0,-0.2,1.7&demo=fp"`

## Aufbau
| Ordner/Datei | Inhalt |
|---|---|
| `src/main.js` | Spielschleife, Bewegung, Schießen, HUD, Netzwerk-Client, Tod/Blut-Anzeige |
| `src/render/` | **Grafik.** `grafik.js`: einziger Zeichenweg des Spiels (`grafik.render(dt)`), Qualitätsstufen `STUFEN`, Sonne mit zwei Schattenkaskaden, Umgebungskarte. `texturen.js` + `texturDateien.js`: Texturstapel. `spiegelung.js`: Bildschirm-Spiegelungen (SSR). `gas.js`: Giftgas der Zone (Gasbank im Raum, `grafik.setGas({x,z,r})`, Schritte je Stufe in `STUFEN.gas`). `himmel.js`: Himmel und Sonnenstand |
| `klaenge/` | Aufnahmen echter Schüsse (CC0, Herkunft in `klaenge/README.md`), geschnitten von `tools/klaenge.py`, eingebettet über `src/game/klangDateien.js` |
| `texturen/` | Kachelbare PBR-Bilder (`_c` Farbe, `_n` Normale + Rauheit), erzeugt von `tools/texturen.py`, werden in die HTML-Datei eingebettet |
| `src/net/gamelogic.js` | **Server-Logik** (läuft im Node-Server UND im Browser für Solo): Match, Zone, Truhen-Beute, Treffer, Blutung |
| `src/net/bots.js` | Bot-Absprung, Navigation und Gegnerverhalten; auf Stadtkarten `haeuserkampf()` |
| `src/net/navnetz.js` | Wegenetz der Stadtkarten (`collision.navi`, sonst `null`): Gehwege, Höfe, Türen, Treppen, Räume; `weg(a,b)`, `naechster`, `zufall`. Bots laufen auf den Kanten, ohne eigene Kollision |
| `src/net/modi.js`, `botsArena.js`, `rasternetz.js` | **Spielarten der kleinen Karte** (Deathmatch, Team-Deathmatch, Gungame, CTF, King of the Hill, Herrschaft, Marken sammeln): Liste `MODI` mit Zielen und Zeiten, Ausrüstungen `KLASSEN`, Waffenfolge `LEITER`, Klasse `Modus`. In `gamelogic.js` hängt nur `game.modus` (null = Battle Royale). Bots laufen auf einem Wegenetz aus der Kollision. Orte stehen im Kartenmodul unter `arena` |
| `src/game/modusClient.js`, `modusWelt.js`, `src/ui/modusHud.js` | Client der Spielarten: Nachrichten und Zustand, Flaggen/Zonen/Marken in der Welt, Punktestand/Zielmarken/Wiedereinstieg/Tabelle |
| `src/net/spielnetz.js`, `Spielrunde/` | Tailscale-Spielnetz mit lokalem Browser-Host und eigenem tsnet-Gerät. Build und Integrationstest in `Spielrunde/README.md`. |
| `src/net/server.js` | HTTP + WebSocket (`/ws`), Port aus argv |
| `src/game/` | `weapons.js` (Waffen, Seltenheit, Munition), `gear.js` + `gearClient.js` (Ausrüstung/Spezialitems, Synergien `SYNERGIES`), `reloadAnim.js` (Nachlade-Animationen), `compass.js` (Kompass), `egoWaffe.js` + `haende.js` (Waffe und Hände in der Ich-Ansicht), `effekte.js` (Mündungsfeuer, Hülsen, Einschläge, Leuchtspuren), `bewegung.js` (Ducken und Sprinten mit Anlauf), `sichtfeld.js` (Bildwinkel nach Tempo), `kartenbild.js` (Luftbild mit Gebäudegrundrissen für beide Karten), `minimap.js` (Minikarte, dreht sich mit dem Blick; Gas-Anzeige; eigene Zeichen über `extras`), `map.js` (große Karte, Markierungen), `collision.js` (three-mesh-bvh), `sound.js` (WebAudio, 3D-Panner, Lautstärke-Gruppen), `soundViz.js` (Geräusch-Anzeige, F2), `blood.js`; Pause und Einstellungen in `src/ui/`: `menue.js` (Bildschirm, Esc), `audioSettings.js` (Ton, F3), `grafikSettings.js` (Grafik, F4), `steuerung.js` (Maus und Tasten, F1) |
| `src/ui/buehne.js` | 3D-Bühne der Lobby (Hangar, nasser Boden, eigenes Licht), benutzt den Renderer des Spiels. `frei()` gibt beim Schließen der Lobby den Grafikspeicher zurück |
| `src/ui/lobby.js`, `src/game/fortschritt.js`, `src/game/kosmetik.js`, `src/characters/skins/`, `src/characters/emotes.js`, `src/vehicles/gliders.js` | Lobby mit Mitspielern und Spind (Outfits, Gleiter, Emotes; Freischaltungen in `kosmetik.js`; Emotes = Pose `emote:<id>`, Taste N, auch in der Lobby; Tailscale-Freunde in der Lobby über `setupSpielnetz(…, onFriends)` → `lobby.setFriends`), EP/Stufe/Freischaltungen (je Konto, siehe Konten und Profile unten), Skins: `index.js` listet alle Skins mit Freischaltbedingung, je Skin `look` (Farben für `buildPlayer`) + `dress()` (Zusatzteile an Gelenken). Neue Skin-IDs auch in `src/net/skinIds.js` eintragen. |
| `src/characters/animation.js` | **Bewegung der Figuren.** Klasse `Leben` (eine je Figur): Gang aus dem echten Tempo, Übergänge, Umsetzen der Füße, Idle mit Gewichtsverlagerung, Blicken und Gesten (`MIT_WAFFE`, `OHNE_WAFFE`), Rückstoß, Treffer, Sprung. `schritt()` jedes Bild, `pose()` nur wenn sichtbar. Posen außerhalb von `STEHEND` (z. B. `prone`, `slide`, neue Sitzposen) kommen aus `posePlayer` in `player.js` und werden automatisch übergeblendet. Test: `node tools/test-animation.mjs` |
| `src/world/` | Gelände (`terrain.js`, mit Kartenkatalog `MAPS` und `setMap(id)`), Weltaufbau/Platzierung (`world.js`, `buildWorld(target,{map})` → `dispose()`), Materialien/Palette (`materials.js`), Oberflächen-Shader (`detail.js`), `gras.js`, `wasser.js` |
| Stadtkarten | Plan: `src/world/extra-maps/stadt.mjs` (`stadtPlan()` = Raster aus Blöcken, Format oben in der Datei), Liste `staedte.mjs`. Aufbau: `src/world/stadt.js` (Straßen, Türen `world.tueren`, Kisten, Grundrisse). Häuser: `src/buildings/stadt.js` (`HAUSTYPEN`, ein parametrischer Bauplan mit Etagen, Treppen, Räumen, Feuerleitern), Straßenobjekte `stadtmoebel.js`, Schrift und Reklame `schilder.js`. `src/world/instanzen.js`: gleiche Modelle als Instanzen mit drei Detailstufen und gemeinsamer Kollision, Drehung nur in 90°-Schritten. Maße der Haustypen nicht ändern, ohne `test-stadt` laufen zu lassen |
| `src/world/extra-maps/` | Zusatzkarten Frostfjord (`fjord`), Rotfels (`mesa`), Mangrovendelta (`delta`): Höhenfunktion, Orte, Wege, Farben; `makeWorld(id)` ergänzt die Dämme. Neue Karte: Modul anlegen und in `index.mjs` eintragen, optional Pflanzenmengen in `VEGETATION` (`world.js`). Test: `node test.mjs` im Ordner |
| `src/game/field/` | Regelmodule Schild/Versorgung (`vitals.mjs`, vom Server genutzt), Kistenbeute (`loot.mjs`), Bot-Fähigkeiten Barriere/Fokus (`tactics.mjs`, von `bots.js` genutzt), 2D-Testarena (`node src/game/field/build.mjs Inselkampf.html`). Tests: `node --test src/game/field/*.test.mjs`, Server: `node tools/test-schild.mjs` |
| `src/buildings/`, `src/nature/`, `src/weapons/`, `src/characters/`, `src/vehicles/`, `src/items/` | Modelle als JS-Funktionen |
| `desktop/`, `.github/workflows/desktop.yml` | Desktop-App (Electron) mit Auto-Update, siehe `DESKTOP-APP.md` |
| `index.template.html` | HUD/CSS, `/*BUNDLE*/` wird beim Build ersetzt |
| `CONTRACT.md`, `WEAPONS_CONTRACT.md` | Pflichtregeln für neue Modelle |

## Grafik: so ist sie gebaut
- **Ablauf je Bild** (`grafik.render`): Szene in ein HDR-Ziel mit MSAA → Nebel → Umgebungsverdeckung → Giftgas → Bloom → Bewegungsunschärfe → automatische Belichtung → Filmkurve, Farbstimmung, Kamerarauschen. Nichts anderes zeichnet auf den Bildschirm. Ausnahme ist die Lobby-Bühne, solange die Lobby offen ist.
- **Stufen** `niedrig`, `mittel`, `hoch`, `ultra` in `STUFEN` (Auflösung, Kantenglättung, Schatten, Spiegelungen, Gras …). `auto` beginnt bei „hoch“ und geht herunter, wenn die Bildrate dauerhaft unter 45 liegt. Auswahl im Spiel mit **F4**, gespeichert in `localStorage` `ww-grafik`, Test mit `&grafik=<stufe>`. Neue Effekte müssen sich je Stufe abschalten lassen (`grafik.onStufe(fn)`).
- **Materialien** nur über `toon(farbe, opts)` (Name historisch, liefert PBR). Optionen stehen in `CONTRACT.md`.
- **Texturen** sind eigene, mit `python3 tools/texturen.py [name …]` gerechnete Bilder. Keine fremden Fotos oder Texturpakete. Neue Oberfläche: Funktion in `texturen.py`, dann `texturen.js` und `texturDateien.js` ergänzen. Nur `main.js` darf (über `texturDateien.js` und `kartenBilder.js`) `.webp` importieren, sonst bricht der Node-Server.
- **Leistung:** Geometrien je Material zusammenführen, keine weiteren Echtzeitlichter in der Welt, im Bildtakt nichts allokieren. Weggeworfene Figuren und Modelle mit `geometry.dispose()` freigeben.
- **Menüs und HUD:** ein Stil mit dem Launcher (`desktop/start/`). Schrift Barlow Condensed (`var(--tech)`, 500/600/700, bindet `build.mjs` ein), Knochenweiß `--weiss` für Text und Hauptaktion, Dämmerungsorange `--bern` als einziger Akzent, leiser Text `--leise`, Flächen `--flaeche`/`--flaeche2` ohne Rahmen und Rundungen. Große Überschriften in Versalien, sonst normale Schreibweise, keine gesperrte Schrift, keine Emojis. HUD-CSS und Variablen in `index.template.html`, alles andere in `src/ui/menue.css` (Maße in `em`, damit 720p bis 4K gleich wirken).
- **Neue Einstellung oder neuer Bereich im Menü:** `menue.bereich({ id, name, taste?, el, auf?, zu? })` aus `src/ui/menue.js`, Zeilen mit `regler()`/`schalter()`. **Neue Taste:** auch in die Tastenliste `#help` in `index.template.html` eintragen.
- **Kartenbilder** (Lobby, Pause): `node tools/kartenbilder.mjs [karte]` nimmt sie im Spiel auf (`texturen/karten/`). Neue Karte: Kamera dort und Bild in `src/ui/kartenBilder.js` ergänzen.

## Netzwerk-Protokoll (JSON über WebSocket)
Client → Server: `hello {name, skin, glider, profil, konto}, look {skin, glider}, profil {profil}, state, shot, hit, pickup, drop, open, spawnLoot, team, settings, start, returnLobby, heal, special, chat, ping, unping, revive, reviveStop`
Server → Client: `welcome, anmeldung, lobby, map, join, leave, look, state, states, shot, hp, kill, phase, zone, end, items, itemDel, opened, got, bleed, toast, uav, strike, smoke, pad, totem, cloak, ping, unping, down, reviving, revived`
Team-Markierungen: `ping {x,y,z}` setzt bzw. ersetzt die eigene Markierung, `unping` löscht sie (nur im Match). Der Server schickt `ping {id,x,y,z}` / `unping {id}` **nur an Menschen im eigenen Team** (`sendTeam`), Gegner erfahren nichts. Clients löschen alle Markierungen bei `phase` und `leave`. Test: `node tools/test-ping.mjs`.
Niederschlagen (Teamrunden, Logik in `src/net/revive.js`): `down {id, by, w, until}` (auch bei verkürzter Ausblutzeit erneut), `revive {target}` startet das Helfen, `reviveStop` bricht ab, `reviving {id, by, until}` (`by: 0` = abgebrochen), `revived {id, by, hp}`. Niedergeschlagene bleiben `alive`, zählen aber nicht als handlungsfähig (`aliveTeams`); Pose `down`/`downCrawl`.
Karten: Der Host wählt in der Lobby über `settings.map` (`insel`, `fjord`, `mesa`, `delta`, `stadt`; Unbekanntes → `insel`). Der Server baut dann Gelände und Bot-Kollision neu und schickt jedem Menschen `map {map, spawn}`; `welcome` und `lobby` enthalten `map`, damit Spätbeitreter dieselbe Welt bauen. Im Browser tauscht `switchWorld()` in `main.js` Welt, `Collision.reset`, Kisten, Minikarte und Inselkarte aus. Flugroute und Zonenradien skalieren mit `WORLD_SIZE` (Insel 1600 m, Zusatzkarten 1040 m). `LOBBY` (Übungsplatz) ist auf Zusatzkarten der südlichste Ort.
Der Host wählt in der Lobby über `settings.botCount` 0 bis `MAX_BOTS` (99, aus `gamelogic.js`, steht als `maxBots` in `lobby`) Bots. Bot-Zustände eines Ticks gehen gebündelt als `states {l:[[id,state],…]}` raus. Lasttest: `node tools/test-viele-bots.mjs [Anzahl]`. `returnLobby` beendet die Zuschauerphase, sobald alle Menschen ausgeschieden sind; mit `aufgeben: 1` scheidet man vorher lebend aus (Pausemenü), `kill.w` ist dann `aufgabe`. Bots verwenden die gleichen Zustandsmeldungen wie Spieler. Im `state` steht `rl: 1`, solange ein Spieler nachlädt. `lu: 1` heißt: Spieler ist im Sprung oder Sturz.
Spielarten: Auswahl in der Lobby (`artenListe()` in `main.js`, vor und nach dem Beitreten), im Übungsplatz mit J, gemerkt in `localStorage` `ww-spielart`. Kleine Karten haben im Katalog `STADTKARTEN` `arena: true` und tauchen in der Kartenwahl nicht auf; `src/world/extra-maps/viertel.mjs` (Speicherviertel) ist punktsymmetrisch, damit beide Teams gleiche Wege haben. Test: `node tools/test-modi.mjs [Spielart] [karte]` (`karte` = echtes Speicherviertel statt Übungsbau). Der Host wählt `settings.spielart` (`royale` oder eine ID aus `MODI`), der Server wechselt dazu selbst zwischen großer und kleiner Karte; `lobby` und `welcome` enthalten `spielart`. Rundenbeginn `phase {phase:'arena', modus}` (`modus` auch in `welcome` für Spätbeitritt), dann `respawn {id, p, y, waffen, schutz}` je Einstieg. `stand {p, l:[[id, punkte, abschüsse, tode, stufe, team]]}`, `stufe {id, stufe, w}` (Gungame), `flagge {f, was, id}`, `huegel {h}`, `orte {o}`, `ort {name, team}`, `marke`/`markeWeg`, `kill.wieder` = Zeitpunkt des Wiedereinstiegs, `end.modus`. Client → Server: `klasse {k}` (Ausrüstung ab dem nächsten Einstieg), `wieder` (aus dem Lobby-Bildschirm zurück). Keine Beute, Blutung, Zone oder Niederschlag; nach 5 s ohne Treffer heilt man von selbst.
Konten (Benutzername + Passwort, `src/net/konto.js`): Der Client rechnet das Passwort mit scrypt (Salz = Name) in einen Anmeldeschlüssel um, nur dieser geht als `hello.konto {key, neu}` an den Host. Der Host speichert davon einen zweiten scrypt-Hash mit zufälligem Salz je Konto. `neu` = Konto anlegen, falls es fehlt (gerade erstellt oder anderswo schon bestätigt). Lehnt der Host ab, kommt `anmeldung {grund, warte}` (`konto`, `passwort`, `unbekannt`, `gesperrt`, `name`, `voll`), danach darf der Client auf derselben Verbindung ein neues `hello` schicken. Nach 5 falschen Versuchen ist der Name 60 s gesperrt. Beitritt immer über `game.hello()` (asynchron), `game.join()` prüft nichts. Client: `src/game/konto.js` (`localStorage` `ww-konto`, `ww-konten`), Maske `src/ui/konto.js`. Schlüssel, Salz und Hash nie an andere Spieler schicken oder ins Protokoll schreiben. Grenzen: Konten gelten je Host (kein zentraler Server, der Client bringt seinen Stand mit), der Schlüssel geht im LAN unverschlüsselt über `ws://`, die Werte meldet der Client selbst. Passwort vergessen: Host beendet den Server und löscht `konto` beim Namen in der Profildatei, der nächste mit dem Namen legt es neu an.
Profile (`src/net/profile.js`): Profil = `{d:{sekunden,matches,kills,siege,ep}, skin, glider, ts}`. Der Client schickt sein Profil mit `hello` und nach jeder Änderung als `profil` (gebündelt, 1 s). Der Host führt es bei angemeldeten Spielern mit dem gespeicherten Stand zusammen (Werte nur wachsend, neuere Skinwahl nach `ts` gewinnt), setzt Skin/Gleiter daraus und schickt es in `welcome.profil` zurück (`welcome.konto`: `ok` oder `neu`). Gäste spielen mit, der Host speichert für sie nichts. Speicher: Node-Server `weltenwanderer-profile.json` neben der `.cjs` (oder `WW_PROFILE`), Tailscale-Browser-Host `localStorage` `ww-host-profile`, Solo keiner. Im Browser liegt jedes Profil unter `ww-profil:<name>` (Name klein, max. 16 Zeichen; leer/„Spieler“ oder abgemeldetes Konto = Gastprofil). Tests: `node tools/test-profile.mjs`, im Browser `node tools/test-konto.mjs`.
Neue Nachrichten in **beiden** Dateien (`gamelogic.js` und `main.js` → `onNet`) ergänzen und hier eintragen.

## Zusammenarbeit – so vermeiden wir Konflikte
1. **Vor dem Start** in `HANDOFF.md` unter „In Arbeit“ eintragen: wer (Claude/ChatGPT), was, welche Dateien.
   Dateien, die dort von jemand anderem gelistet sind, nicht gleichzeitig ändern.
2. **Kleine, gezielte Änderungen.** Keine Dateien komplett neu schreiben oder umformatieren, keine Umbenennungen
   ohne Absprache – sonst gehen die Änderungen des anderen verloren.
3. **Vor dem Abgeben:** `node build.mjs` muss fehlerfrei laufen, Spiel kurz testen, Kopien im Hauptordner aktualisieren.
4. **Nach dem Abgeben** in `HANDOFF.md`: Eintrag aus „In Arbeit“ entfernen, unter „Protokoll“ oben eine Zeile
   ergänzen (Datum, wer, was, welche Dateien), offene Punkte unter „Offene Aufgaben“ pflegen.
5. Wenn Git vorhanden ist: pro Aufgabe ein Commit mit klarer Nachricht, vorher `git pull`.
6. Bestehende Spielwerte (Waffenschaden, Zonenzeiten …) nur ändern, wenn Kai es verlangt; dann im Protokoll nennen.
