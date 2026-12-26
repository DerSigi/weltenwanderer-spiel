# Soundtrack und Erzählerstimme

## Musik (`klaenge/musik/`)
Alle Stücke sind für dieses Spiel gesetzt und gerechnet (`tools/musik/`), es steckt keine fremde Musikaufnahme darin.

- **Melodie:** Motiv aus „Der Wanderer“, D 489, von **Franz Schubert** (1797–1828). Das Werk ist gemeinfrei. Bearbeitung, Begleitung und alle übrigen Stimmen sind neu.
- **Instrumente:** SoundFont **MuseScore_General**, MIT-Lizenz, Teile CC0 oder gemeinfrei, Hinweis unten. Elektronische Klänge, Schläge und Hall rechnet `tools/musik/klang.py` selbst.

| Datei | Wo im Spiel |
|---|---|
| `titel` | Title Card, der Einschlag sitzt bei 3,2 s auf dem Logo |
| `menue` | Hauptmenü und Lobby, Schleife |
| `portal`, `welt_<Karte>` | Gang durch das Portal, Ankunft in einer Welt |
| `finale` | letzte 30 Sekunden, der Schlussakkord sitzt auf 0 |
| `sieg`, `niederlage`, `stufe` | Rundenende, Aufstieg |
| `zombies_1` bis `zombies_4` | vier Schichten übereinander, mit jeder Welle dichter |

Neu erzeugen (Ubuntu: `fluidsynth`, `musescore-general-soundfont-lossless`, `ffmpeg`; Python: `numpy`, `scipy`, `mido`):
`python3 tools/musik/soundtrack.py [wanderer|tor|eigen] [Stück …]`. `tor` und `eigen` sind die beiden nicht gewählten Melodien.

**Neue Karte:** Eintrag in `tools/musik/welten.py`, Satz in `SAETZE` (`src/game/musik.js`), beides erzeugen und in `src/game/musikDateien.js` eintragen. `tools/test-musik.mjs` meldet, was fehlt.

## Erzählerstimme (`klaenge/stimme/`)
**Künstlich erzeugte Stimme**, keine Aufnahme eines Menschen: **Supertonic 3** von Supertone Inc., mitgelieferte Stimme `M2`. Programm MIT, Modell OpenRAIL-M; das Modell selbst liegt nicht im Spiel.
Neu erzeugen: `python3 tools/musik/stimme.py <Modellordner> <Ziel> M2 [Satz …]`.

## Lizenzhinweis MuseScore_General (MIT)
Adaptation for MuseScore_General Copyright © 2018-2021 S. Christian Collins ·
Fluid (R3) Mono GM: Copyright © 2014-2017 Michael Cowgill, Temple Blocks Copyright © 2002 Ethan Winer, Drumline Cymbals Copyright © 2016 Michael Schorsch ·
Fluid (R3) GM: Copyright © 2000-2002, 2008 Frank Wen

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
