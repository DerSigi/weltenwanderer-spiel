# Übergabe zwischen Claude und ChatGPT

## In Arbeit
_(Hier eintragen, bevor du anfängst: `- [Wer] Aufgabe – Dateien`. Danach wieder entfernen.)_

## Offene Aufgaben
- Rüstung/Westen und Helme (Tarkov-artig), Trefferzonen pro Körperteil
- Mehr Orte/Gebäude in der Inselmitte und im Norden
- Fahrzeuge
- Einstellungen (Mausempfindlichkeit, Grafikqualität)
- Echtes Mehrspieler-Match testen (bisher nur automatische Tests)

## Protokoll (neueste oben)
- 2026-12-19 · Claude · Ausrüstung und Spezialitems in Truhen (35 %) und Munitionskisten (8 %): Federstiefel (Doppelsprung), Windsohlen (+15 % Tempo), Lastenkraxe (+50 % Platz), Sanitasche (40 % schneller heilen), Pulsorter (Herzschlag-Radar, Taste X), Späherdrohne (Team sieht Gegner 20 s), Glutregen-Funk (Luftschlag). Neue Nachrichten `special` → `uav`/`strike`. Dateien: neu `src/game/gear.js`, `src/game/gearClient.js`, `src/items/gear-models.js`; kleine Hooks in `src/main.js`, `src/net/gamelogic.js`, `index.template.html`; `tools/preview.mjs` (absoluter Pfad, sonst kein PNG). Test: `?shot=40,402,0,-0.3,1.7&demo=tp&gear=pulsorter,federstiefel`.
- 2026-12-15 · Claude · Startskript robust (baut selbst, klare Fehlermeldungen); AGENTS.md/HANDOFF.md für Zusammenarbeit; Tool-Pfade relativ gemacht.
- 2026-12-15 · Claude · Realistischer Tod: Blutungen leicht/stark, Verband/Aderpresse/Medkit, Blutspritzer, Zusammensacken, Blutlache, Low-HP-Effekte (`blood.js`, `main.js`, `gamelogic.js`, `sound.js`, `index.template.html`).
- 2026-12-15 · Claude · Battle Royale: Lobby, Luftschiff, Gleiter, Zone, Teams, Truhen, Munitionsarten, realistische Waffennamen, Bunny-Hop/Klettern.
- 2026-12-15 · Claude · Shooter-Grundlage: 10 Waffen, Kollision, Ducken/Hinlegen/Sliden, LAN-Server.
- 2026-12-15 · Claude · Insel-Map mit Dorf, Hof, Ruinen, Außenposten (Modelle von Subagenten).
