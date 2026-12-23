# Weltenwanderer

Open-Source-Battle-Royale aus der Ich-Perspektive, mit realistischer Grafik in der Anmutung von Bodycam-Aufnahmen (three.js). Solo oder im LAN spielbar. Alle Modelle, Texturen und Namen sind eigene Entwürfe, die Schüsse sind gemeinfreie Aufnahmen echter Waffen (`klaenge/README.md`). Lizenz: MIT.

## Schnellstart: Desktop-App für Windows und Mac
1. Unter [Releases → desktop](https://github.com/DerSigi/weltenwanderer-spiel/releases/tag/desktop) für Windows **Weltenwanderer-Setup.exe** oder für Mac **Weltenwanderer-Mac.dmg** laden und installieren.
2. App öffnen und **Spielen** klicken. Freunde im selben WLAN tippen unter **Beitreten** die angezeigte Adresse ein.
3. Die App holt sich bei jedem Start die neueste Spielversion selbst. Einmal installieren reicht.

Erster Start: Windows zeigt eventuell „Der Computer wurde durch Windows geschützt“ → *Weitere Informationen* → *Trotzdem ausführen*. Der Mac meldet einen nicht verifizierten Entwickler → im Programme-Ordner Rechtsklick auf Weltenwanderer → *Öffnen*. Technik und Regeln: [DESKTOP-APP.md](DESKTOP-APP.md).

Ohne App geht es weiter wie bisher: `Weltenwanderer.html` doppelklicken (Solo) oder `Spielen.cmd` / `Spielen.command`.

## Ablauf einer Runde
1. **Lobby betreten** und am Flugfeld mit `WASD` üben. Mit `L` bekommst du Übungsbeute. Der Host tippt die Bot-Anzahl als Zahl ein (0–1000, in jeder Spielart) oder wählt sie mit `B` in Stufen. Ab etwa 300 Bots auf den großen Karten und 100 auf der kleinen kann es je nach Rechner ruckeln. Die Bots steigen beim Matchstart ins Luftschiff und landen wie du ohne Waffe. In Teamrunden füllen sie auch dein Team auf: Sie folgen dir, gehen zu deinen Markierungen, helfen dir auf und verstehen im Team-Chat (Taste **T**) zum Beispiel „folgt mir“, „wartet“, „Angriff“, „Rückzug“ oder „brauche Munition“.
2. Der Host drückt **Enter**: Alle steigen ins **Luftschiff**, das quer über die Insel fliegt.
3. Drücke die **Leertaste** zum Abspringen. Im freien Fall lenkst du mit **WASD** und der Maus. Schau nach unten, um schneller zu fallen. Drücke die **Leertaste erneut**, um den Schirm zu öffnen. Bei 48 Metern über dem Boden öffnet er sich automatisch.
4. **Truhen** (Waffe + passende Munition, oft Medizin) und **Munitionskisten** öffnen. Waffen liegen nicht mehr einfach herum.
5. Die **Zone** zieht sich in 6 Phasen zusammen. Draußen verliert man Leben.
6. Das letzte überlebende Team gewinnt. Nach 12 Sekunden geht es zurück in die **Lobby** (Startbildschirm mit Spind und Fortschritt). **Spielen** bringt dich wieder auf den Übungsplatz, dort startet der Host die nächste Runde. Wer ausgeschieden ist, kommt mit **Enter** sofort in die Lobby: Lebt kein Mensch mehr, endet die Runde für alle, sonst wartet man dort bis zum Rundenende.

Oben in der Mitte zeigt ein **Kompass** die Blickrichtung, Team-Markierungen, Mitspieler und die Mitte der nächsten Zone (lila).

**Nachladen:** Jede Waffenart lädt sichtbar anders nach (Magazin, Trommel, Kipplauf, Kammerverschluss, Energiezelle). Ist noch Munition im Magazin, geht es etwa 18 % schneller („Schnelles Nachladen“). Die Pumpgun lädt Patrone für Patrone, ein Schuss bricht das Nachladen ab.

## Solo spielen
`Weltenwanderer.html` doppelklicken. Wähle die Bot-Anzahl (Standard 8) und klicke auf **Lobby betreten**. Starte mit **Match starten** oder **Enter**. Wenn du ausgeschieden bist, kannst du mit **Enter** direkt zur Lobby zurückkehren. Mit 0 Bots spielst du allein zum Üben.

## Konto
**Anmelden** neben dem Namensfeld in der Lobby: Mit Benutzername und Passwort gehören Stufe, Freischaltungen und Skins dir. Fortschritt, den es unter dem Namen schon gibt, wird beim Erstellen übernommen. Ohne Konto spielst du als Gast, dein Fortschritt bleibt dann nur auf diesem Gerät.
Der Gastgeber speichert vom Passwort nur einen gesalzenen Hash. Es gibt keinen zentralen Server: Jeder Gastgeber führt seine eigenen Konten, auf einem Gerät, auf dem du angemeldet bist, kommt dein Fortschritt aber überallhin mit. Vergessenes Passwort: Server beenden und in `weltenwanderer-profile.json` beim Namen den Eintrag `konto` löschen.

## Ruckler finden
**F6** öffnet das Menü „Leistung“. Eingeschaltet misst es Bildrate, Ruckler und die Zeit je Spielteil. Auf einem eigenen Server landen die Werte im Ordner `leistung` neben den Konten, `node weltenwanderer-server.cjs leistung` macht daraus einen Bericht.

## Grafik einstellen
**F4** oder der Bildschirm-Knopf oben in der Lobby öffnet die Grafik-Einstellungen. Dort steht auch die aktuelle Bildrate.

| Stufe | Für |
|---|---|
| Auto (Standard) | Beginnt mit „Hoch“ und geht herunter, wenn die Bildrate dauerhaft unter 45 fällt |
| Niedrig | Ältere Rechner: geringere Auflösung, wenig Gras, keine Spiegelungen |
| Mittel | Volle Auflösung, Spiegelungen, mittlere Grasdichte |
| Hoch | Aktuelle Macs und Spiele-PCs: dichtes Gras, feine Schatten |
| Ultra | Starke Grafikkarten: höhere Auflösung als der Bildschirm, größte Sichtweite der Schatten |

## Mit Freunden spielen (LAN)
1. Nur der LAN-Host braucht [Node.js LTS](https://nodejs.org/). Auf Windows `LAN-Server starten.cmd` oder auf Mac `LAN-Server starten.command` doppelklicken.
2. Im Terminal erscheinen Adressen wie `http://192.168.1.23:8080`.
3. Alle Spieler (auch der Host) öffnen diese Adresse im Browser (Chrome oder Safari), Name eingeben, „Lobby betreten“.
   Alle müssen im selben WLAN sein. Fragt macOS nach eingehenden Verbindungen für „node“: erlauben.
4. In der Lobby: `T` Team wechseln, Host: `M` Teamgröße (Solo/Duo/Trio/Squad), `Enter` Match starten.

## Privates Spielnetz über das Internet

Mit dem eingebauten Starter kann ein eigenes temporäres Spielgerät parallel zum privaten Tailscale laufen. Im Spiel **Über Tailscale spielen → Spielnetz verbinden** wählen und mit dem zweiten Konto anmelden. Teile ausschließlich das neue Spielgerät mit deinen Freunden. Sie nehmen die Einladung mit ihren eigenen Konten an. Unter **Hosten** die gewünschten Geräte freigeben, dann **Lobby erstellen**. Die Gäste wählen **Beitreten** und das Gerät des Gastgebers.

**F8** öffnet die Verwaltung während der Runde. Der Gastgeber lässt seinen Tab geöffnet und aktiv. **Spielnetz trennen** beendet die Sitzung. Der Starter trennt sie automatisch nach vier Stunden. Details stehen in der [Anleitung](Spielrunde/Anleitung.txt). Für das herkömmliche LAN ohne Tailscale steht zusätzlich der Node.js-Server bereit.

## Steuerung
WASD laufen · Shift sprinten · Leertaste springen / klettern · C ducken (beim Sprinten: rutschen) · Y/Z hinlegen
Linksklick schießen · Rechte Maustaste zum Zielen halten · R nachladen · E öffnen/aufheben, Türen, Seilwinden, Seilrutschen (halten: Teammitglied wiederbeleben) · G wegwerfen · 1/2 Waffe wechseln
Fahrzeuge: E ein-/aussteigen · V Platz wechseln · WASD fahren · Leertaste Handbremse (Helikopter: steigen) · C oder Shift sinken · G Hupe · Mitfahrer können schießen
H automatisch behandeln · 4 Verband · 5 Aderpresse · 6 Medkit
Esc Pause · F1 Steuerung (Maus und Tasten) · F2 Geräusch-Anzeige · F3 Ton · F4 Grafik · F6 Leistung · N Emote · O Lobby und Spind (auf dem Übungsplatz) · Tab Spielerliste · F Erkundungsflug (nur Solo-Lobby)
Q (im Match; im Erkundungsflug sinken) oder mittlere Maustaste: Team-Markierung am Fadenkreuz setzen (erneut auf die eigene Markierung zielen löscht sie) · auf der großen Karte Linksklick markieren, Rechtsklick löschen. Jeder hat eine Markierung, nur das eigene Team sieht sie mit Entfernung, zum Rundenwechsel verschwinden alle.
M oder Klick auf die Minikarte: große Inselkarte mit Orten, Zone, Team und Flugroute (schließen mit M oder Esc; in der Lobby wechselt der Host mit M den Modus)
J (Host, in der Lobby): Spielart wechseln, Umschalt+J zurück. Neben Battle Royale gibt es auf der kleinen Häuserkampf-Karte Speicherviertel Deathmatch, Team-Deathmatch, Gungame, Capture the Flag, King of the Hill, Herrschaft und Marken sammeln, alle auch mit Bots (bis 23). Nach dem Tod steigst du nach wenigen Sekunden wieder ein und wählst mit 1 bis 5 deine Ausrüstung. Dazu kommt **Sprengsatz**: 5 gegen 5 mit einem Leben je Runde. Die Angreifer legen den Sprengsatz an Platz A oder B (E halten), die Verteidiger entschärfen ihn (E halten). Vor jeder Runde kaufst du mit B Waffen, Schutz und Gadgets, G legt den Sprengsatz ab. Nach 6 Runden werden die Seiten getauscht, 7 gewonnene Runden sind der Sieg. Freie Plätze füllen Bots. **Zombies** spielt ihr alle zusammen: Die Wellen werden immer größer und stärker, jede fünfte bringt einen Koloss. Zwischen den Wellen kaufst du mit B ein und meldest dich mit Enter bereit. Wer am Boden liegt, dem hilft man mit E auf; wer ausscheidet, ist ab der nächsten Welle wieder dabei. Ab zehn überstandenen Wellen zählt die Runde als Sieg.
K (Host, in der Lobby): Karte wechseln, Umschalt+K zurück. Zur Wahl stehen Lindenau-Insel, Frostfjord, Rotfels, Mangrovendelta und die Großstadt Eisenhafen (Häuserkampf: fast jedes Haus ist vom Erdgeschoss bis zum Dach begehbar, Fenster im Erdgeschoss lassen sich mit der Leertaste durchklettern); die Pfeile auf der Modus-Karte und in der Lobby tun dasselbe.

**Bewegung:** Bunny-Hop (beim Springen strafen und die Maus mitziehen), Slide-Hop, an Kanten hochziehen, Tempo hängt von Untergrund und Steigung ab.

Beim Zielen wird die Vergrößerung eingeblendet. Je nach Waffe reicht sie von 1,2× bis 5×. Die Maus reagiert passend zum aktuellen Bildausschnitt. Zielen unterbricht einen Sprint. Nach dem Nachladen kehrt das Visier zurück, solange du die rechte Maustaste hältst.

## Verletzungen und Tod
- Treffer können **leichte** oder **starke Blutungen** auslösen. Leichte kosten 1 HP pro Sekunde, starke 3 HP.
- **Verband** stoppt leichte Blutungen, **Aderpresse** stoppt starke, **Medkit** heilt 50 HP und stoppt leichte Blutungen. Während der Behandlung kann man nicht schießen und läuft langsam.
- Wer blutet, hinterlässt eine Blutspur. Mit starker Blutung kann man nicht sprinten, unter 30 HP humpelt man.
- Wenig Leben: Farben verblassen, Herzschlag. Wer verblutet, wird dem Schützen angerechnet.
- **Teamrunden:** Wer auf 0 HP fällt, während ein Teammitglied noch steht, wird **niedergeschlagen** statt sofort auszuscheiden. Am Boden kriecht man langsam (WASD), ohne Waffen und ohne Selbstheilung. Nach 40 Sekunden blutet man aus; jeder weitere Treffer, die Zone und Blutungen verkürzen die Zeit. Ein Teammitglied in höchstens 2 m Abstand hält **E** 5 Sekunden lang gedrückt. Danach steht man mit 25 HP wieder auf, Blutungen sind gestoppt. Loslassen, Weggehen oder ein Treffer am Helfer brechen ab. Liegen alle Teammitglieder am Boden, scheidet das Team sofort aus. Den Kill bekommt, wer niedergeschlagen hat.
- Beim Tod sackt die Figur zusammen und fällt, darunter breitet sich langsam eine Blutlache aus. Danach schaut man Mitspielern zu.

## Waffen und Munition
| Waffe | Art | Munition | Seltenheit |
|---|---|---|---|
| P9 Dienstpistole | Pistole | 9 mm | Gewöhnlich |
| Model 87 Pumpgun | Pump-Schrotflinte | Kaliber 12 | Gewöhnlich |
| MPK-9 | Maschinenpistole | 9 mm | Ungewöhnlich |
| AR-556 | Sturmgewehr | 5,56 mm | Ungewöhnlich |
| BR-7 Battle Rifle | Feuerstoß-Gewehr | 7,62 mm | Selten |
| .44 Magnum | Revolver | .44 | Selten |
| LMG-249 | Leichtes MG | 5,56 mm | Episch |
| AWR .300 | Scharfschützengewehr | .300 | Episch |
| SxS 12 Doppelflinte | Doppelflinte | Kaliber 12 | Legendär |
| XM-E1 Energiegewehr | Energiegewehr | Energiezellen | Legendär |

Seltenere Waffen sind seltener in Truhen. Werte stehen in `src/game/weapons.js`.

## Entwickeln
```
npm install
node build.mjs     # baut dist/index.html (Spiel) und dist/weltenwanderer-server.cjs (LAN-Server)
```
- `src/render/` Grafik: HDR-Bild, Schatten, Spiegelungen, Himmel, Qualitätsstufen (`grafik.js`) · `texturen/` eigene PBR-Texturen, berechnet mit `tools/texturen.py`
- `src/ui/` Lobby mit 3D-Bühne, Ton- und Grafik-Einstellungen
- `src/world/` Gelände, Welt-Aufbau, Materialien · `src/buildings/`, `src/nature/` Modelle
- `src/weapons/` Waffenmodelle · `src/characters/player.js` Spielfigur mit Posen · `src/game/egoWaffe.js`, `haende.js` Waffe und Hände in der Ich-Ansicht
- `src/vehicles/` Luftschiff und Gleiter · `src/items/` Truhen, Kisten, Munition
- `src/game/` Kollision (three-mesh-bvh), Waffenwerte, Effekte, Sound, Blut · `src/net/` Spiellogik (Server) + LAN-Server
- `src/main.js` Bewegung, Schießen, HUD, Netzwerk · `CONTRACT.md`, `WEAPONS_CONTRACT.md` Regeln für Modelle · `AGENTS.md` Aufbau und Regeln im Einzelnen
