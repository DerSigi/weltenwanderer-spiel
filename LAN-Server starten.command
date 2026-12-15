#!/bin/bash
# Weltenwanderer – LAN-Server starten (Port 8080)
cd "$(dirname "$0")"
fehler() { echo; echo "FEHLER: $1"; echo; echo "Taste drücken zum Schließen …"; read -n1; exit 1; }

command -v node >/dev/null 2>&1 || fehler "Node.js fehlt. Installieren mit: brew install node"

SERVER=""
for f in weltenwanderer-server.cjs dist/weltenwanderer-server.cjs; do [ -f "$f" ] && { SERVER="$f"; break; }; done

# Server fehlt, aber Quellcode ist da → selbst bauen
if [ -z "$SERVER" ] && [ -f build.mjs ] && [ -f package.json ]; then
  echo "Server-Datei fehlt – baue das Spiel aus dem Quellcode (einmalig, ca. 1 Minute) …"
  command -v npm >/dev/null 2>&1 || fehler "npm fehlt (kommt mit Node.js: brew install node)"
  [ -d node_modules ] || npm install --no-audit --no-fund || fehler "npm install ist fehlgeschlagen (Internet nötig)."
  node build.mjs || fehler "Bauen ist fehlgeschlagen."
  SERVER="dist/weltenwanderer-server.cjs"
fi

[ -n "$SERVER" ] || fehler "In diesem Ordner fehlt weltenwanderer-server.cjs.
Bitte das Spiel-Paket (weltenwanderer-spiel.zip) entpacken und das Startskript aus diesem Ordner starten."

# Spieldatei neben den Server legen, falls sie fehlt
DIR="$(dirname "$SERVER")"
if [ ! -f "$DIR/Weltenwanderer.html" ] && [ ! -f "$DIR/index.html" ]; then
  if [ -f Weltenwanderer.html ]; then cp Weltenwanderer.html "$DIR/"; elif [ -f dist/index.html ]; then cp dist/index.html "$DIR/Weltenwanderer.html"; else fehler "Weltenwanderer.html fehlt."; fi
fi

echo "Starte $SERVER …"
node "$SERVER" 8080 || fehler "Der Server ist abgestürzt oder Port 8080 ist belegt (läuft er schon in einem anderen Fenster?)."
