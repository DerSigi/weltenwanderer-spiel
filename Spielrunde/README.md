# Spielrunde

[Anleitung für Gastgeber und Mitspieler](Anleitung.txt)

Der Starter verwaltet ein eigenes temporäres Tailscale-Gerät über tsnet. Bis zum Klick auf „Spielnetz verbinden“ läuft nur die lokale Oberfläche. Identitätsdaten liegen im Arbeitsspeicher, außer die Desktop-App gibt mit `SPIELRUNDE_DATEN` einen Ordner für die gemerkte Anmeldung vor (siehe `DESKTOP-APP.md`). Eine eingehende Freigabe erfordert die Auswahl konkreter Geräte oder den Start aus dem Launcher, der alle Geräte im Tailscale-Netz zulässt. Verliert eine ausgewählte IP ihre Zuordnung zur Geräte-ID, endet die Freigabe bei der nächsten Statusprüfung. Der GameServer lebt im Browser des Gastgebers. Das Spielnetz bedient ausschließlich die Spielseite und den WebSocket. Das Protokoll zum lokalen Host überträgt eine serverseitig vergebene Verbindungsnummer und eine Spielnachricht. Die Verwaltungsoberfläche prüft Host und Origin und bleibt lokal.

## Bauen

Im Hauptordner zunächst den Spielserver gemäß AGENTS.md bauen und die Kopien aktualisieren. Dann mit Go 1.27.5 im Verzeichnis Spielrunde arbeiten.

```sh
bash mac-build.sh test -v -timeout 80s .
bash mac-build.sh build -trimpath -ldflags="-s -w" -o ../Spielrunde-Mac .
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags ts_omit_logtail -trimpath -ldflags="-s -w" -o ../Spielrunde.exe .
```

Der Mac-Build verwendet in einer temporären Kopie des Tailscale-Moduls bei fehlenden Rechten für den Routing-Socket den vorhandenen portablen Netzwerkmonitor. Der Test startet eine lokale Tailscale-Testumgebung mit drei Geräten sowie bei vorhandenem Node.js eine automatisierte Weltenwanderer-Lobby mit Spielstart. Der Test benötigt keine privaten Zugangsdaten. Node.js dient hier nur dem Test und dem Build. Der Spielbetrieb über Tailscale kommt ohne Node.js aus.
