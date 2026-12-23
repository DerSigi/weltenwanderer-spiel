# Werkstatt: eigene Kosmetik ohne GitHub

Outfits, Gleiter und Emotes als JSON-Datei direkt auf den laufenden Server laden. Kein Pull Request, kein Merge Train, kein Neustart.

## Hochladen
1. `http://<server>/werkstatt` öffnen.
2. Datei wählen (oder Text einfügen und „Anprobieren“). Sie erscheint sofort an der Figur, nur bei dir.
3. Schlüssel eintragen, „Hochladen“. Das Stück steht bei allen im Spind, offene Spiele holen es binnen 20 Sekunden.

Gleiche `art` und `id` noch einmal hochladen ersetzt das Stück. „Löschen“ steht in derselben Liste.

**Schlüssel:** Der Server erzeugt ihn beim ersten Start, legt ihn neben die Konten (`weltenwanderer-werkstatt-schluessel.txt`)
und schreibt ihn ins Log („Werkstatt: … Schlüssel: …“). Eigenen setzen: Umgebungsvariable `WW_WERKSTATT_SCHLUESSEL`.
Wer ihn hat, darf hochladen und löschen.

Kommandozeile: `node tools/werkstatt.mjs pruefen datei.json` und `WW_WERKSTATT_SCHLUESSEL=… node tools/werkstatt.mjs hochladen http://<server> datei.json`.

## Sicherheit und Regeln
Eine Datei enthält nur Daten. Der Server und jedes Spiel prüfen sie (`src/net/werkstattPruefen.js`): unbekannte Felder, zu große Werte
und Zeichen wie `<` in Namen werden abgelehnt, Code wird nie ausgeführt. Höchstens 64 KB je Datei, 150 Teile, 300 Stücke.
Es gilt wie im Repo: nur Spitznamen, keine echten Namen, Logos oder Fotos, nichts Herabwürdigendes.

Nicht möglich: Messer, Siegesposen, Waffen, Bilder, eigene Klänge, bewegte Requisiten. Dafür bleibt der normale Weg über GitHub.
Die Lobby im Browser-Host über Tailscale (ohne Node-Server) hat keine Werkstatt.

## Format
Beispiele: `werkstatt/beispiel-outfit.json`, `-gleiter.json`, `-emote.json`. Maße in Metern, Winkel in Grad, +X = rechts, −Z = vorn.

Gemeinsam: `art` (`skin`, `gleiter`, `emote`), `id` (a–z, 0–9, `-`), `name`, `desc`, `rarity` (`common` … `legendary`), `preis` (0 = frei, 1–5 Siegpunkte im Shop).

**Teile** (Outfit und Gleiter): `form`, `pos`, `dreh`, `skala`, `farbe`, `material`, `spiegeln` (zweites Stück an −X bzw. am anderen Arm/Bein).

| form | Maße |
|---|---|
| `quader` | `masse` [b, h, t] |
| `kissen` | `masse`, `rund` 0.1–1 |
| `kugel` | `radius` |
| `zylinder` | `radius` (oder [oben, unten]), `hoehe` |
| `kegel` | `radius`, `hoehe` |
| `ring` | `radius`, `dicke`, `bogen` |
| `rohr` | `punkte` [[x, y, z] …], `radius` (oder 2 bis 8 Werte vom Anfang bis zum Ende, z. B. [0.09, 0.06, 0.015] für einen Schwanz, dann mit runden Enden) |
| `dreh` | `profil` [[r, y] …], um die Hochachse gedreht |
| `platte` | `punkte` [[x, y] …], `dicke` |

**Outfit:** `farben` (Plätze `jacke, hose, haut, haar, tuch, kappe, helm, gurt, rucksack, handschuh, stiefel`), `grund` (Grundfigur:
`kleidung` {`stoff`, `hose`, `knie`, `stiefel`} oder `false`, `kopf` {`haare`, `bart`} oder `false`, `weste`, `guertel`, `rucksack`, `headset`,
`kopfbedeckung` `helm`/`muetze`/`feldkappe`), `teile`. Jedes Teil hängt mit `an` an einem Gelenk und zählt ab dort:
`head` (Hals), `torso` (Taille), `hips`, `armL`/`armR` (Schulter), `foreArmL/R` (Ellbogen), `palmL/R` (Handgelenk), `legL/R`, `shinL/R` (Knie), `footL/R`.
`farbe` ist `#rrggbb` oder ein Farbplatz. Materialien: `MATERIAL_SKIN` in der Prüfdatei.
Ohne `stiefel` gehören eigene Füße an `footR` (mit `spiegeln`), der Knöchel darüber bekommt deren Farbe und Material.
Ein Schwanz hängt an `hips`, beginnt im Körper (z unter 0.1) und wird zur Spitze hin dünner.

**Gleiter:** `teile` (Ursprung = Gurtpunkt über den Schultern, Schirm etwa 2,5 m darüber), `leinen` (Punkte, die an die Gurte gebunden werden), `wippen`.
Materialien: `stoff, huelle, lack, stahl, poly, karton, holz, blech`.

**Emote:** `dauer` (Sekunden, läuft in Schleife), `bilder` mit `t`, `huefte` [x, Höhe (Stand: 0.94), z] und je Gelenk [x, y, z] in Grad.
Zwischen den Bildern wird weich überblendet. Beine, die man nicht angibt, bleiben mit den Füßen am Boden. `tief: true` richtet das Vorschaubild auf bodennahe Emotes.
