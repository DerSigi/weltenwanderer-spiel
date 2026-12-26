# Desktop-App und automatische Updates

Stand 2026-12-20 · Claude · gilt für Claude und ChatGPT. Zuerst `AGENTS.md` und `HANDOFF.md` lesen.

## Kurz
- **Neues, öffentliches Repo:** `https://github.com/DerSigi/weltenwanderer-spiel` (ab 20.12.2026 der gemeinsame Stand).
  Das alte private Repo `DerSigi/weltenwanderer` bleibt nur als Archiv (alte Issues, PRs und Releases). Nicht mehr dorthin pushen.
  Der Verlauf wurde beim Umzug bereinigt: private Autor-Adressen sind durch `123293667+DerSigi@users.noreply.github.com` ersetzt.
  **Commits nur mit einer anonymen Adresse** (z. B. `git config user.email "123293667+DerSigi@users.noreply.github.com"`), nie mit einer privaten Mail, denn das Repo ist öffentlich.
- Kai installiert **eine** App, danach aktualisiert sie sich selbst:
  - Windows: `Weltenwanderer-Setup.exe`
  - Mac (Apple-Chip und Intel): `Weltenwanderer-Mac.dmg`
  - Download immer unter `https://github.com/DerSigi/weltenwanderer-spiel/releases/tag/desktop`
- **Jeder Merge auf `main` ist automatisch ein Spiel-Update.** Die GitHub Action baut das Spiel und legt es ins Release `desktop`. Beim nächsten Start der App ist es da. Niemand muss etwas von Hand hochladen.

## Wie es funktioniert
```
main  ──push──▶  GitHub Action (.github/workflows/desktop.yml)
                   ├─ Tests (test-match, test-revive, test-ping, desktop/test-updater)
                   ├─ node build.mjs  → Weltenwanderer.html + weltenwanderer-server.cjs
                   ├─ node tools/spiel-manifest.mjs  → spiel-manifest.json (Version, SHA-256)
                   ├─ Upload ins Release "desktop" (Spieldateien zuerst, Manifest zuletzt)
                   └─ nur wenn desktop/ geändert: App-Hülle für Windows + Mac bauen und hochladen

App-Start  ──▶  lädt spiel-manifest.json  ──▶  neuer? Dateien laden, SHA-256 prüfen,
                nach <Benutzerdaten>/spiel/<version>/ legen  ──▶  „Spielen“ startet
                weltenwanderer-server.cjs als Kindprozess (Port 8080 oder nächster freier)
                und zeigt http://localhost:<port>/ im Fenster
```
Zwei Update-Ebenen:
1. **Spiel** (fast alles: `src/`, `index.template.html`, Server-Logik). Kommt bei jedem Start, auf beiden Systemen, ohne Signatur. Ein kaputter oder unvollständiger Download wird verworfen, dann läuft der vorherige Stand weiter.
2. **App-Hülle** (`desktop/` und der Tailscale-Starter `Spielrunde/`). Ändert sich selten. Windows: `electron-updater` lädt im Hintergrund und installiert beim Beenden. Mac: ohne Apple-Entwicklerkonto gibt es kein stilles Update, die Startseite zeigt dann „Neue App-Version, Herunterladen“.

## Launcher und Tailscale (ab App 1.2.0)
- **„Lobby starten“** öffnet in einem Klick eine Lobby über Tailscale. Beim ersten Mal geht die Tailscale-Anmeldung im Browser auf, danach verbindet sich die App bei jedem Start von selbst.
- **Gemerkte Anmeldung:** Die App übergibt dem Starter `SPIELRUNDE_DATEN` (`<Benutzerdaten>/tailscale`). Damit ist das Spielgerät dauerhaft (`weltenwanderer-<Rechnername>`) statt temporär. „Abmelden“ meldet es ab und löscht die Schlüssel. Ohne die Variable (Spielen.cmd/.command) bleibt alles temporär wie bisher.
- **Wer darf beitreten:** Aus dem Launcher gestartete Lobbys lassen jedes Gerät zu, das das Spielgerät über Tailscale erreicht (`Open`), auch wenn es erst später dazukommt. Im Tailscale-Fenster des Spiels (F8) wählt man weiterhin einzelne Geräte aus.
- **Offene Lobbys:** Ein Gastgeber beantwortet `GET /lobby` mit Name und Spielerzahl, aber nur zugelassenen Geräten. Der Starter fragt nur Geräte, deren Name mit `weltenwanderer-` oder `spielrunde-` beginnt (`Spielrunde/lobby.go`).
- **Übergabe ans Spiel:** `#ww=host|join&geraet=<ID>&modus=1–4&name=<Rufname>`, gelesen von `readLaunch` in `src/net/spielnetz.js`. Ältere Spielstände ignorieren den Zusatz.
- **Ein Port für beide Wege:** Spielserver und Starter laufen nie gleichzeitig und nutzen denselben Port (`SPIELRUNDE_PORT`). Dadurch bleiben Name, Skins und Fortschritt zwischen WLAN und Tailscale gleich.

## Dateien
| Datei | Inhalt |
|---|---|
| `desktop/main.cjs` | Electron-Hauptprozess: Fenster, Menü, Spielserver starten/stoppen, Beitreten, App-Update |
| `desktop/updater.cjs` | Spiel-Updates (reines Node, ohne Electron testbar) |
| `desktop/start/`, `desktop/preload.cjs` | Launcher (HTML, CSS, JS, Hintergrundbild `kulisse.jpg`, Schrift Barlow Condensed, OFL). Zum Tauschen des Hintergrunds genügt ein neues 16:9-Bild; das rote Blinklicht am Turm (`.leuchtfeuer` in `start.css`) dann verschieben oder entfernen. |
| `desktop/test-launcher.mjs` | Ende-zu-Ende-Test: zwei Apps in einem lokalen Test-Tailnet, vom Klick bis in die gemeinsame Lobby (Aufruf steht im Dateikopf) |
| `desktop/package.json` | Version der App-Hülle, Update-Adresse (`weltenwanderer.updateUrl`), electron-builder-Einstellungen |
| `desktop/test-updater.mjs` | 9 Prüfungen: offline, neu, aktuell, Prüfsumme falsch, App zu alt, Aufräumen |
| `Spielrunde/` → `desktop/spielrunde/` | Tailscale-Starter (Go, tsnet). Die Action baut ihn für Windows (`Spielrunde.exe`) und Mac (`Spielrunde-Mac`, universal) und legt ihn der App bei. Die App startet ihn mit `--no-browser` und `SPIELRUNDE_HTML=<aktueller Spielstand>`, liest die Adresse `http://127.0.0.1:<port>/` aus der Ausgabe und zeigt sie im Fenster. |
| `desktop/build/icon.png` | App-Symbol (1024², wird für .ico/.icns umgerechnet) |
| `tools/spiel-manifest.mjs` | erzeugt `spiel-manifest.json`, enthält `MIN_APP` |
| `.github/workflows/desktop.yml` | Build und Veröffentlichung (mit Caches, siehe „Wie lange dauert ein Update?“) |

## Wie lange dauert ein Update?
Gemessen am 20.12.2026, ab Merge auf `main`:
- **Nur Spiel geändert** (der Normalfall): etwa **40 Sekunden** bis zum Release, plus Wartezeit auf einen freien GitHub-Rechner (meist unter 1 Minute). Tests laufen parallel.
- **Nur Doku/Grafik-Vorschauen** (`*.md`, `grafik/`): kein Lauf, kein Update.
- **App-Hülle geändert** (`desktop/`, `Spielrunde/`): Windows etwa 2–3 Minuten, Mac etwa 4–5 Minuten (der Mac-Rechner muss bei GitHub oft erst frei werden). Der Tailscale-Starter kommt aus dem Cache, solange `Spielrunde/` gleich bleibt; Electron-Downloads und npm-Pakete sind ebenfalls zwischengespeichert. Mac baut nur noch die `.dmg` (kein `.zip`), `latest-mac.yml` schreibt die Action selbst, falls electron-builder keine erzeugt.
- In Pull Requests werden .exe/.dmg nur gebaut, wenn `desktop/`, `Spielrunde/` oder der Workflow geändert sind. Sonst ist der PR-Check nach etwa 30 Sekunden fertig.
- Die App lädt ein neues Spiel beim **nächsten Start** (oder „nach Updates suchen“ auf der Startseite).

## Regeln für Änderungen
- **Spiel ändern:** wie immer (`AGENTS.md`). Nach dem Merge auf `main` bekommt jede App das Update automatisch. Nichts in `desktop/` anfassen.
- **Neue Version nennen:** In `neuigkeiten.json` oben einen Eintrag mit `version`, `datum` und `punkte` (Titel, Satz) ergänzen. Der Launcher zeigt ihn als „Neu in Version …“, die Release-Seite auf GitHub ebenso. Ohne neuen Eintrag bleibt der Name gleich. Für eine große Version kommt ein ausführlicher Text nach `neuigkeiten/<version>.md`, den zeigt das Spiel unter „Neuigkeiten“ (Aufbau: `artikel()` in `tools/neues.mjs`).
- **Das Spiel braucht eine neue Funktion der App-Hülle** (z. B. neue Brücke in `preload.cjs`):
  1. `desktop/` ändern und `version` in `desktop/package.json` erhöhen (z. B. 1.0.0 → 1.1.0).
  2. In `tools/spiel-manifest.mjs` `MIN_APP` auf diese Version setzen.
  Dann bekommen ältere Apps den neuen Spielstand nicht, spielen den alten weiter und zeigen den App-Update-Hinweis.
- **App-Hülle neu bauen ohne Änderung:** Actions → „Desktop-App und Spiel-Updates“ → „Run workflow“ mit Haken bei „app“.
- Ein Pull Request, der `desktop/` ändert, baut die App zur Probe (Download als Artefakt in der Action), veröffentlicht aber nichts.
- Das Spiel erkennt in der App den Server-Modus von selbst (`onServer` in `src/main.js`, Adresse `localhost:<port>`). Solo mit Bots läuft dort über denselben Server.
- Freunde im selben WLAN: auf der Startseite stehen die Adressen (z. B. `192.168.1.23:8080`). Sie geben die Adresse unter „Beitreten“ ein oder öffnen sie im Browser. Das Spiel kommt dabei immer vom Gastgeber, also passen die Versionen zusammen.

## Lokal testen
```
npm install && node build.mjs
cd desktop && npm install
mkdir -p spiel && cp ../dist/index.html spiel/Weltenwanderer.html && cp ../dist/weltenwanderer-server.cjs spiel/
(cd .. && node tools/spiel-manifest.mjs desktop/spiel)
npm start                       # App starten (WW_UPDATE_URL=… überschreibt die Update-Adresse)
node test-updater.mjs           # Update-Logik prüfen
npx electron-builder --win      # bzw. --mac, Ergebnis in desktop/release/
```

## Bekannte Grenzen / offen
- **Mac ohne Apple-Signatur:** Beim ersten Öffnen meldet macOS „nicht verifizierter Entwickler“. Lösung: Rechtsklick → Öffnen, oder Systemeinstellungen → Datenschutz & Sicherheit → „Dennoch öffnen“. Hilft das nicht: `xattr -cr /Applications/Weltenwanderer.app` im Terminal. Mit Apple-Entwicklerkonto (99 €/Jahr) ließe sich das und das stille Mac-Update lösen.
- **Windows ohne Signatur:** SmartScreen warnt beim ersten Start („Weitere Informationen → Trotzdem ausführen“). Die Windows-Firewall fragt beim ersten „Spielen“ nach Netzwerkzugriff: für LAN-Spiele „Private Netzwerke“ erlauben.
- Tailscale-Spielnetz: seit App 1.1.0 eingebaut (Knopf „Über Tailscale spielen“ auf der Startseite). Änderungen in `Spielrunde/` brauchen eine neue App-Hülle (die Action baut sie automatisch, Version in `desktop/package.json` erhöhen).
- Ein laufendes Spiel wird nicht mitten in der Runde aktualisiert. Ein neuer Stand gilt ab dem nächsten App-Start (oder „nach Updates suchen“ auf der Startseite und dann „Spielen“).
