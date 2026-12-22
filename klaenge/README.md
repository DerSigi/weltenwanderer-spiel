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

# Türgeräusche
`tuer_<bauart>_<auf|zu>_<n>` sind aus Aufnahmen echter Türen gemischt (Klinke, Scharnier, Aufprall, Schloss), alle von Wikimedia Commons und dort als gemeinfrei (Public Domain) bzw. CC0 ausgewiesen:

| Aufnahme | Verwendet für |
|---|---|
| [Door handle creaking](https://commons.wikimedia.org/wiki/File:Door_handle_creaking.ogg) | Klinke, Knarren (Holz) |
| [Springlocked cellar door](https://commons.wikimedia.org/wiki/File:Springlocked_cellar_door.ogg) | Schloss, Einrasten, Ratsche am Tor |
| [Squeaky door](https://commons.wikimedia.org/wiki/File:Squeaky_door.ogg) | Knarren (Holz, Scheune) |
| [Squeaky door hinge](https://commons.wikimedia.org/wiki/File:Squeaky_door_hinge.ogg) | Scharnier (Gitter) |
| [Garage door closing](https://commons.wikimedia.org/wiki/File:Garage_door_closing.ogg), [Garage door opening](https://commons.wikimedia.org/wiki/File:Garage_door_opening.ogg) | Aufprall, Lauf des Tors |
| [Dreadful jarring of dis](https://commons.wikimedia.org/wiki/File:Dreadful_jarring_of_dis.ogg) | Aufprall |
| [Rusty metal door clasp](https://commons.wikimedia.org/wiki/File:Rusty_metal_door_clasp.ogg) | Riegel, Aufprall (Stahl, Gitter) |
| [Metal cabinet door jarring](https://commons.wikimedia.org/wiki/File:Metal_cabinet_door_jarring.ogg), [Open metallic door](https://commons.wikimedia.org/wiki/File:Open_metallic_door.ogg) | Scharnier (Stahl, Gitter) |
| [Portail du cimetière du Mas Rillier](https://commons.wikimedia.org/wiki/File:Son_de_l%27ouverture_et_fermeture_du_portail_du_cimeti%C3%A8re_du_Mas_Rillier.ogg) (CC0, als `Portail.ogg` speichern) | Scheune, Tor, Scheppern |

Neu erzeugen: Aufnahmen in einen Ordner laden, dann `python3 -I tools/tuerklaenge.py <Ordner>`.

# Sprengsatz entschärfen
`bombe_hand` (7 s), `bombe_zange` (4 s, mit Entschärfzange), `bombe_abbruch` und `bombe_fertig` sind aus Aufnahmen von Wikimedia Commons gemischt, gemeinfrei bzw. CC0. Tastenfeld, Brummen und das Auslaufen der Elektronik sind gerechnet.

| Aufnahme | Verwendet für |
|---|---|
| [Tools Ratchet](https://commons.wikimedia.org/wiki/File:Tools_Ratchet.ogg) (CC0) | Schrauben, Tasten, Zange |
| [Springlocked cellar door](https://commons.wikimedia.org/wiki/File:Springlocked_cellar_door.ogg) | Verschlüsse, Zange, Stecker, Abschalten |
| [Rusty metal door clasp](https://commons.wikimedia.org/wiki/File:Rusty_metal_door_clasp.ogg) | Verschlüsse, fallendes Werkzeug |
| [Metal cabinet door jarring](https://commons.wikimedia.org/wiki/File:Metal_cabinet_door_jarring.ogg) | Deckel |

Neu erzeugen: `python3 -I tools/bombenklaenge.py <Ordner>`.
