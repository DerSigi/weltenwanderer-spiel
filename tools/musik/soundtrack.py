#!/usr/bin/env python3
"""Baut den ganzen Soundtrack nach klaenge/musik/ (Opus, 48 kHz). Herkunft und Lizenzen: klaenge/musik/README.md.
Aufruf: python3 tools/musik/soundtrack.py [Fassung=wanderer|tor|eigen] [Stück …]     Braucht numpy, scipy, ffmpeg, fluidsynth und musescore-general-soundfont-lossless.
Die Fassung bestimmt die Melodie. Alle Welten und kurzen Stücke folgen ihr, ein Wechsel ist also nur ein neuer Lauf. Rechnet auf vier Kernen etwa zwei Minuten."""
import os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stuecke, titel, welten
from klang import schreibe
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'klaenge', 'musik')
KBIT = {'titel': 72, 'menue': 72, 'sieg': 64, 'niederlage': 56, 'portal': 56, 'stufe': 56}   # sonst 44: kleine Dateien, das Spiel ist eine einzige HTML-Datei
def baue(a):
    fassung, n = a; M, e = titel.FASSUNGEN[fassung]
    if n == 'zombies': x = {f'zombies_{i}': y for i, y in enumerate(stuecke.zombies(M), 1)}
    else: x = {n: titel.auftakt(M) if n == 'titel' else titel.menue(M, e) if n == 'menue' else stuecke.EINZELN[n](M) if n in stuecke.EINZELN else welten.welt(M, n[5:])}
    for k, y in x.items(): schreibe(y, f'{OUT}/{k}.opus', KBIT.get(n, 44))
    return n
if __name__ == '__main__':
    fassung, *nur = sys.argv[1:] or ['wanderer']; os.makedirs(OUT, exist_ok=True); namen = nur or ['menue', 'zombies', 'titel', *stuecke.EINZELN, *('welt_' + w for w in welten.ALLE)]
    with ProcessPoolExecutor(2) as p:
        for n in p.map(baue, [(fassung, n) for n in namen]): print(n, flush=True)
