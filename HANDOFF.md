# Übergabe zwischen Claude und ChatGPT

## In Arbeit
_(Hier eintragen, bevor du anfängst: `- [Wer] Aufgabe – Dateien`. Danach wieder entfernen.)_
- [Claude] #9 neue Orte – src/world/world.js, src/buildings/*
- [Claude] #10 große Karte + #11 Team-Pings – src/main.js, src/net/gamelogic.js, index.template.html
- [Claude] #12 Niederschlag/Wiederbeleben – src/net/gamelogic.js, src/net/bots.js, src/main.js, src/characters/player.js
- [Claude] #13 HUD-Lesbarkeit – index.template.html
- [Claude] #8 Grafik-Review, #2 LAN-Test – nur Prüfung/Tests

## Offene Aufgaben
- Rüstung/Westen und Helme (Tarkov-artig), Trefferzonen pro Körperteil
- Fahrzeuge
- Einstellungen (Mausempfindlichkeit, Grafikqualität)
- Echtes Mehrspieler-Match testen (bisher nur automatische Tests)

## Protokoll (neueste oben)
- 2026-12-19 · ChatGPT · Waffenzoom über Brennweite, mitlaufende Mausgeschwindigkeit, freie Visierlinie und aktuelles Kamerabild beim Schießen. Geändert in src/game/aim.js, src/main.js, index.template.html, README, tools/test-zoom.mjs und HTML-Build. 120 Projektionsprüfungen, 20 simulierte Durchläufe und lokaler tsnet-Test bestanden. Visueller Browsertest und Windows-Praxistest offen.
- 2026-12-17 · ChatGPT · Eigenständiges Tailscale-Spielgerät und Host-/Gast-Menü in Weltenwanderer integriert. Geändert in Spielrunde/, src/net/spielnetz.js, src/main.js, index.template.html, Startdateien, Tests, README und HTML-Build. Über tsnet zwei Browser bis ins Match mit acht Bots, F8, Austritt und Trennung lokal getestet. Internet-Test über zwei echte Konten und Windows-Praxistest offen.
- 2026-12-17 · ChatGPT · Lobby und Spielstart, 0–16 Bots, steuerbarer Freifall, Öffnung ab 48 m, flüssigere Bewegung und Landetöne, sieben neue Orte, Detailtexturen und Sichtprüfung für Vegetation. Geändert in index.template.html, src/main.js, src/net, src/game, src/characters, src/world, README, AGENTS und beiden Builds. Browser, beide Tore, Flug, Bot-Runden (node tools/test-match.mjs) und Serverstart mit zwei Clients geprüft. Ton am Windows-PC noch vor Ort prüfen.
- 2026-12-17 · ChatGPT · Grafikstand #3–5 mit Claude #6 (9d0f18e) integriert. Windows-Starter, README, Serverausgabe und Build aktualisiert. ZIP mit zwei lokalen WebSocket-Clients bis zum Matchstart geprüft. Windows-Praxistest und vollständiges LAN-Match noch offen.
- 2026-12-17 · ChatGPT · #5 Detaillierte Spielfigur, Waffen, Kisten und bewegliche Deckel – src/characters, src/weapons, src/items, grafik; Spiel neu gebaut.
- 2026-12-17 · ChatGPT · #4 Gebäude mit Schindeln, Mauerwerk und begehbaren Eingängen – src/buildings, src/modelDetails.js, grafik/Bauten.png; Spiel neu gebaut.
- 2026-12-17 · ChatGPT · #3 Natur mit verzweigten Bäumen, verwitterten Felsen und Fernstufen – src/nature/nature.js, src/world/world.js, grafik/Natur.png; Spiel neu gebaut.
- 2026-12-17 · Claude · Realistische Grafik, Grundlage: PBR-Materialien (`toon()` liefert jetzt MeshStandardMaterial, neu `pbr()`), ACES-Tonemapping, physikalischer Himmel mit Wolken + Umgebungsreflexionen, weiche Schatten, Gelände mit 1024² Segmenten, neue Berge (Massiv + Ridged-Multifraktal, Gesteinsschichten, Geröll, Schnee), Detail-Shader für Gras/Fels, spiegelndes Wasser mit Wellen. Modelle folgen in #3, #4, #5 (ChatGPT).
- 2026-12-15 · Claude · Startskript robust (baut selbst, klare Fehlermeldungen); AGENTS.md/HANDOFF.md für Zusammenarbeit; Tool-Pfade relativ gemacht.
- 2026-12-15 · Claude · Realistischer Tod: Blutungen leicht/stark, Verband/Aderpresse/Medkit, Blutspritzer, Zusammensacken, Blutlache, Low-HP-Effekte (`blood.js`, `main.js`, `gamelogic.js`, `sound.js`, `index.template.html`).
- 2026-12-15 · Claude · Battle Royale: Lobby, Luftschiff, Gleiter, Zone, Teams, Truhen, Munitionsarten, realistische Waffennamen, Bunny-Hop/Klettern.
- 2026-12-15 · Claude · Shooter-Grundlage: 10 Waffen, Kollision, Ducken/Hinlegen/Sliden, LAN-Server.
- 2026-12-15 · Claude · Insel-Map mit Dorf, Hof, Ruinen, Außenposten (Modelle von Subagenten).
