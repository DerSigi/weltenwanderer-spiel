# Schussgeräusche
Echte Aufnahmen aus **The Free Firearm Sound Library** von Ben Jaszczak, Brian Nelson, Kevin Heras und Matthew Nanney,
Lizenz **CC0 1.0** (gemeinfrei, Weitergabe ohne Auflagen): https://opengameart.org/content/the-free-firearm-sound-library

| Dateien | Waffe im Spiel | Aufgenommene Waffe |
|---|---|---|
| `pistol_*` | P9 Dienstpistole | Walther PPQ, 9 mm |
| `smg_*` | MPK-9 | Carl Gustav M45, 9 mm |
| `revolver_*` | .44 Magnum | Smith & Wesson 642, .38 Special, tiefer abgespielt |
| `shotgun_*` | Model 87 Pumpgun | Mossberg 190, 12 Gauge |
| `doppel_*` | SxS 12 Doppelflinte | Winchester Model 12, 12 Gauge, etwas tiefer abgespielt |
| `rifle_*` | AR-556 | AR-15, 5,56 mm |
| `battle_*` | BR-7 Battle Rifle | Mosin-Nagant, 7,62×54 mm |
| `lmg_*` | LMG-249 | AK-47, 7,62×39 mm |
| `sniper_*` | AWR .300 | Tikka T3, .30-06 |

`_1` bis `_3` sind verschiedene Schüsse aus der Nähe, `_fern` ist eine eigene Aufnahme aus größerer Entfernung.
Das Energiegewehr hat kein echtes Vorbild, sein Klang wird weiter live erzeugt.
Neu erzeugen: Archiv entpacken, dann `python3 -I tools/klaenge.py "<Ordner>/Prepared SFX Library"`.

# Türen, Truhen, Helikopter und Jagdflugzeug
Geschnitten von `tools/klangschnitt.py` aus drei Sammlungen auf archive.org, alle dort als **CC0 1.0** (gemeinfrei, ohne Auflagen) ausgewiesen:
- **Gold Tapes** und **Red Library**: Archiv der USC School of Cinematic Arts bzw. Sunset Editorial
- **SSE Library**: Sunset Editorial
- **The Designer's Choice Collection** von Nicholas A. Judy

| Sammlung | Aufnahme | Verwendet für |
|---|---|---|
| [GOLD TAPE: 36 Helicopters](https://archive.org/details/GOLD_TAPE_36_Helicopters) | G36-19 Helicopter Constant Hover | Helikopter |
| [GOLD TAPE: 08 09 10 11 Aircraft Jets](https://archive.org/details/GOLD_TAPE_08_09_10_11_Aircraft-Jets) | G08-26 Jet Idles | Jagdflugzeug im Leerlauf |
| | G10-04 F-105 Jet Constant Whine | Jagdflugzeug mit Schub |
| [GOLD TAPE: 31 Doors](https://archive.org/details/GOLD_TAPE_31_Doors) | G31-02, G31-07, G31-08 | Haus- und Zimmertüren |
| | G31-09, G31-15, G31-42 | Stahltüren |
| [Red Library: Doors](https://archive.org/details/Red_Library_Doors) | R09-01 Metal Door Slam | Stahltüren |
| | R18-51 Door Hinge Squeaks, R30-22 Wood Door Hardware Variety | Deckel und Schloss der Truhe, Riegel am Tor |
| [SSE Library: DOORS](https://archive.org/details/SSE_Library_DOORS) | Wooden door opens and closes, Light wooden door open & close | Haus- und Zimmertüren |
| | Large wooden door opens slowly with extreme … | Scheune, Tor, Deckel der Truhe |
| | Sliding wooden door | Tor |
| | Jail door squeak | Gittertüren |
| [Designer's Choice: Doors](https://archive.org/details/Designers-Choice-Collection-Doors) | Wooden Treasure Chest Close | Anschlag des Truhendeckels |
| [Designer's Choice: Objects](https://archive.org/details/Designers-Choice-Collection-Objects) | Lunchbox, Metal; Toolbox | Munitionskiste |
| [Designer's Choice: Musical](https://archive.org/details/Designers-Choice-Collection-Musical) | Wind Chimes, Large, Pentatonic | Klingen geschlossener Truhen |

`heli_*`, `jet_*` und `truhe_nah` sind Schleifen: 0,1 s Überhang vorn und hinten, dazwischen genau ganze Sekunden.
Neu erzeugen: Aufnahmen in einen Ordner laden (Leerzeichen im Namen als Unterstrich), dann `python3 -I tools/klangschnitt.py <Ordner>`.

# Sprengsatz entschärfen
`bombe_hand` (7 s), `bombe_zange` (4 s, mit Entschärfzange), `bombe_abbruch` und `bombe_fertig` sind aus Aufnahmen von Wikimedia Commons gemischt, gemeinfrei bzw. CC0. Tastenfeld, Brummen und das Auslaufen der Elektronik sind gerechnet.

| Aufnahme | Verwendet für |
|---|---|
| [Tools Ratchet](https://commons.wikimedia.org/wiki/File:Tools_Ratchet.ogg) (CC0) | Schrauben, Tasten, Zange |
| [Springlocked cellar door](https://commons.wikimedia.org/wiki/File:Springlocked_cellar_door.ogg) | Verschlüsse, Zange, Stecker, Abschalten |
| [Rusty metal door clasp](https://commons.wikimedia.org/wiki/File:Rusty_metal_door_clasp.ogg) | Verschlüsse, fallendes Werkzeug |
| [Metal cabinet door jarring](https://commons.wikimedia.org/wiki/File:Metal_cabinet_door_jarring.ogg) | Deckel |

Neu erzeugen: `python3 -I tools/bombenklaenge.py <Ordner>`.

# Eigene Treffer
`treffer_*` sind aus Aufnahmen der CC0-Sammlungen von [rubberduck](https://opengameart.org/users/rubberduck) auf OpenGameArt gemischt, tiefer gestimmt und auf einen scharfen Anschlag geschnitten.

| Sammlung (alle CC0) | Verwendet für |
|---|---|
| [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | Körper aller Schläge (Holz), Hammer und Glocke beim Kopftreffer, Blech bei der Rüstung |
| [75 CC0 breaking / falling / hit SFX](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) | heller Anschlag, Glas beim Schild, Metall bei der Rüstung, Splitter beim Bruch |
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | Anschlag beim Lebenstreffer |
| [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) | Anschlag, Glas, Metall der Ausschaltung |

Neu erzeugen: alle vier Archive in einen Ordner entpacken, dann `python3 -I tools/trefferklaenge.py <Ordner>`.

# Musik und Erzählerstimme
Herkunft und Lizenzen: [`musik/README.md`](musik/README.md).
