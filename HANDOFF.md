# Übergabe zwischen Claude und ChatGPT

## In Arbeit
_(Hier eintragen, bevor du anfängst: `- [Wer] Aufgabe – Dateien`. Danach wieder entfernen.)_

## Offene Aufgaben
- Rüstung/Westen und Helme (Tarkov-artig), Trefferzonen pro Körperteil
- Fahrzeuge
- Einstellungen (Mausempfindlichkeit, Grafikqualität)
- Echtes Mehrspieler-Match testen (bisher nur automatische Tests)

## Protokoll (neueste oben)
- 2026-12-19 · Claude · Ausrüstung und Spezialitems in Truhen (35 %) und Munitionskisten (8 %): Federstiefel (Doppelsprung), Windsohlen (+15 % Tempo), Lastenkraxe (+50 % Platz), Sanitasche (40 % schneller heilen), Pulsorter (Herzschlag-Radar, Taste X), Späherdrohne (Team sieht Gegner 20 s), Glutregen-Funk (Luftschlag). Neue Nachrichten `special` → `uav`/`strike`. Dateien: neu `src/game/gear.js`, `src/game/gearClient.js`, `src/items/gear-models.js`; kleine Hooks in `src/main.js`, `src/net/gamelogic.js`, `index.template.html`; `tools/preview.mjs` (absoluter Pfad, sonst kein PNG). Test: `?shot=40,402,0,-0.3,1.7&demo=tp&gear=pulsorter,federstiefel`.
- 2026-12-19 · Claude · Issues #2, #8–#13 (Subagenten, Basis 99c4e73): #9 vierzehn neue Orte (`src/world/world.js`, neu `src/buildings/landmarks.js`); #10 große Inselkarte M/Minikarte und #11 Team-Pings Q/Mittelklick, nur ans eigene Team (neu `src/game/map.js`, `tools/test-ping.mjs`); #12 Niederschlagen/Wiederbeleben in Teamrunden, E halten 5 s, Ausbluten 40 s, danach 25 HP (neu `src/net/revive.js`, `src/game/revive.js`, `tools/test-revive.mjs`, Bots beleben wieder); #13 HUD-Kontrast, CSS-Variablen `--hud-*` und `.hud-panel` (`index.template.html`); #8 Testmodus zeichnet nach Größenänderung/Kontextverlust neu, Sonne folgt Kamera; #2 automatischer LAN-Test mit zwei Clients `tools/test-lan-zwei.mjs` (15/15 Schritte ok). Geteilt geändert: `src/main.js`, `src/net/gamelogic.js`, `bots.js`, `player.js`, AGENTS/README. Offen: Test auf zwei echten Geräten, Safari-Gegenprobe Dorfansicht, Pointer-Lock/Mittelklick mit echter Maus, Server prüft Treffer/Aufheben nicht (Anti-Cheat), `tools/preview.mjs` relativer Pfad.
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
