# Stil von Weltenwanderer 3.0

Gilt für alles, was neu gebaut wird: Menüs, Anzeige in der Runde, Fenster, Launcher, Bilder. Ansehen: `node tools/stilblatt.mjs [Bild.png]` → `dist/stilblatt.html`.
**Die Idee:** Du reist zwischen den Welten. Dazwischen ist Nacht, und durch jedes Portal fällt das Licht der Welt dahinter. Deshalb ist die Oberfläche dunkel und ruhig, und genau eine Farbe leuchtet: die der gewählten Karte.

| Datei | Inhalt |
|---|---|
| `src/ui/stil.css` | Alle Farben, Schriften, Zeiten (CSS-Variablen) und Bausteine (`ww-*`). **Einzige Stelle zum Umfärben** |
| `src/ui/welten.js` | Je Karte Akzentfarbe, Motiv, Ort auf der Reisekarte. `setzeWelt(id)`, `welt(id).licht`, `weltMotiv(id)` |
| `src/ui/symbole.js`, `waffenSymbole.js` | `symbol('bombe')`, `waffenSymbol('grenzer')` → SVG-Text |
| `src/ui/logo.js` | Zeichen und Schriftzug |
| `src/game/portal.js` | `createPortal({ farbe, breite, hoehe, bild, offen, funken })` → Object3D mit `update(t)`, `setze({…})`, `dispose()`. Nur three.js, kein Licht |

## Farben
- **Grund** `--nacht`, `--nacht2` … `--nacht4` (heller werdend). Flächen über dem Bild: `--flaeche` (durchscheinend), `--flaeche-dicht` (zum Lesen), `--flaeche2`/`--flaeche3` (Knöpfe, Felder). Linien `--linie`, `--linie2`.
- **Text** `--weiss`, leise `--leise`, auf hellen Flächen `--tinte`.
- **Licht der Welt** `--welt`, dazu `--welt-hell` (Text, Hover), `--welt-tief` (dunkle Fläche), `--glut` (Schein). Wechselt mit der Karte, ohne Karte gilt Portallicht `#6fe0cf`. Nur für die Hauptaktion, die gewählte Sache, Fortschritt und das eine Teil in Symbolen. Text auf `--welt` immer in `--tinte`.
- **Feste Bedeutungen, färben sich nie um:** `--gold` Siegpunkte und Geld, `--gruen` gut, geheilt, online, `--rot` Gefahr, wenig Leben, `--schild` Schild und Rüstung, `--gas` Giftgas. Teamfarben und Seltenheiten bleiben, wie sie sind, Seltenheit immer als `--rar` am Element. Mythisch: `#ff4d6d`.
- **Papier** `--papier`, `--papier2`, `--papier-tinte`, `--stempel`: nur für Dinge, die in der Welt aus Papier sind (Reisekarte, Reisepass, Fahrkarte, Auftragszettel). Knöpfe und Fenster sind nie aus Papier.
- `--bern` und `--bern2` sind alte Namen für `--welt` und `--welt-hell`, in Neuem nicht mehr benutzen. Zeichnet etwas auf ein Canvas: `getComputedStyle(document.documentElement).getPropertyValue('--welt')`.

## Schrift
- **Titel und große Zahlen:** Archivo breit, `var(--titel)`, Stärke 800, normale Schreibweise, eng gesetzt. Baustein `ww-titel`, Zahlen `ww-gross`. Höchstens drei Stück je Bildschirm, nie für Fließtext oder unter 1,1 em.
- **Alles andere:** Barlow Condensed, `var(--tech)`, 500, 600 oder 700.
- Keine durchgehenden Versalien, keine gesperrte Schrift, keine Emojis. Kein kleiner Zusatz über einer Überschrift.

## Form
- Ecken `--rund` (Knöpfe, Karten) und `--rund-gross` (Flächen, Hauptaktion). Keine Rahmen. Ruhige Flächen, wenige davon: Was zusammengehört, trennt eine Linie, kein weiterer Kasten.
- Der **Ring** gehört dem Portal und dem Logo. Runde Formen sonst nur bei Rad und Drehknöpfen.
- Maße in `em`, damit 720p bis 4K gleich wirken. In der Runde von den `--hud-*`-Werten ableiten.

## Bausteine
`ww-haupt` (eine Hauptaktion je Bildschirm, `<b>` = Beschriftung) · `ww-knopf` · `ww-reiter` · `ww-flaeche` (`ww-dicht`) · `ww-karte` (Ware, Skin, Aufsatz) · `ww-zeile` · `ww-balken` (`<i style="width:40%">`) · `ww-marke` · `ww-symbol` · `ww-waffe` · `ww-stempel` (`data-neu` = schlägt ein) · `ww-portal-auf` (öffnet sich aus der Mitte)

## Symbole
Helle Form, dazu **genau ein Teil im Licht der Welt** (Klasse `l`), so wie im Logo die Nadel und der Ring. Raster 24 × 24, Linien 1,8, runde Enden, 2 Einheiten Rand. Auf hellem Grund `--symbol-licht: currentColor` setzen. Waffen sind Umrisse der echten Modelle (`node tools/waffensymbole.mjs`).

## Bewegung
- `--schnell` 0,14 s für Hover, `--ruhig` 0,32 s für Öffnen und Wechseln, `--weit` 0,75 s für Fahrten. Kurve `--schwung` (kommt schnell an, läuft weich aus), `--feder` nur für Stempel und Belohnungen.
- Im Hauptmenü fährt die Kamera von Ort zu Ort, die Fläche dazu kommt danach. Wer etwas gewinnt, sieht es mit Wucht: Zahlen zählen hoch, Stempel schlagen ein.
- In der Runde bewegt sich nur, was sich geändert hat. Bei `prefers-reduced-motion` entfällt jede Bewegung.

## Bild im Menü
Basislager bei Nacht: wenige warme Lampen, dazu das Portal als stärkstes Licht. Figuren und Waffen bleiben realistisch (Regeln in `AGENTS.md`), leuchten darf nur, was mit dem Portal zu tun hat.

## In der Runde
Lesbarkeit zuerst. Fadenkreuz und Mitte bleiben frei, keine großen Flächen, `--welt` nur für Markierungen und das, was man gerade benutzt.
- **Spalten:** Die vier Ecken und die obere Mitte sind Spalten (`#hud-lo`, `#hud-lu`, `#hud-ro`, `#hud-ru`, `#hud-oben`, `#hud-hinweis`). Neues in eine Spalte hängen, nie mit festen Pixeln daneben setzen. Aufträge, Wegmünzen und Ansagen stehen in `#hud-auftrag`, `#hud-muenzen` und `#hud-ereignis`. Leere Behälter verschwinden von selbst.
- **Keine Kästen** um Werte, die immer da sind: Schrift mit dunkler Kontur (`--hud-shadow`), in den unteren Ecken ein weicher Schatten. Flächen nur für kurze Hinweise. Zahlen, die man im Kampf liest (Leben, Munition), in `--titel`.
- **Treffer** haben je Art eine eigene Form und einen eigenen Ton, nicht nur eine Farbe: Leben Striche, Schild Bögen (`--schild`), Rüstung Winkel, Kopf Raute (`--kopf`), Bruch Splitter, Ausschaltung dicke rote Striche.
- Prüfen: `node tools/hud-bilder.mjs [Ordner|-] [Breite] [Szenen] [Größe in %]` stellt jede Lage nach und meldet Überlappungen.

## Neue Karte
Eintrag in `WELTEN` (`src/ui/welten.js`): Farbe mit mindestens 7:1 auf `--nacht` und klar anders als die Nachbarn auf der Reisekarte, Motiv nur aus Linien, Ort in Prozent.
