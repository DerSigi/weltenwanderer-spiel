#!/usr/bin/env python3
"""Mischt die Geräusche beim Entschärfen des Sprengsatzes → klaenge/bombe_<name>.mp3.
Quellen: gemeinfreie Aufnahmen von Wikimedia Commons, Liste in klaenge/README.md. Dateinamen wie dort, Leerzeichen als Unterstrich. Tastenfeld und Abschalten sind gerechnet.
Aufruf: python3 -I tools/bombenklaenge.py <Ordner mit den Aufnahmen> [name …]     Braucht numpy, scipy und ffmpeg.
`hand` und `zange` laufen genau so lange wie das Entschärfen (ENTSCHAERFEN_MS und ZANGE_MS in src/net/bombe.js): Wer die Zeiten ändert, mischt neu."""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfiltfilt
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klaenge')
# Ausschnitte: Name: (Datei, von, bis) in Sekunden
S = {
    'ratsche1': ('Tools_Ratchet', .14, .66), 'ratsche2': ('Tools_Ratchet', 1.40, 1.72), 'ratsche3': ('Tools_Ratchet', 2.50, 2.74), 'ratsche4': ('Tools_Ratchet', 8.14, 8.95), 'klick': ('Tools_Ratchet', 16.225, 16.32),
    'riegel': ('Rusty_metal_door_clasp', 10.73, 11.0), 'klirr': ('Rusty_metal_door_clasp', 13.28, 13.46), 'eisen': ('Rusty_metal_door_clasp', 14.645, 15.1), 'fall': ('Rusty_metal_door_clasp', 20.68, 21.25),
    'schnapp': ('Springlocked_cellar_door', 4.21, 4.62), 'stecker': ('Springlocked_cellar_door', 6.62, 7.02), 'schloss': ('Springlocked_cellar_door', 3.78, 4.02), 'blech': ('Metal_cabinet_door_jarring', 1.30, 2.25),
}
def koffer(t): return [('riegel', t, -5, 1.25), ('schnapp', t + .02, -6, 1.3), ('riegel', t + .24, -7, 1.4), ('schnapp', t + .26, -6, 1.4), ('blech', t + .42, -20, 1.5)]
def schnitt(t, h=1): return [('zisch', t - .05, -17, 1), ('klick', t, -3, .62 * h), ('schnapp', t + .004, -5, 2.1 * h), ('schloss', t + .05, -15, 1.7 * h)]  # Zange beißt den Draht durch
def tasten(t, *hoehen): return [x for i, f in enumerate(hoehen) for x in ((f, t + i * .17, -16, .07), ('klick', t + i * .17, -19, 1.3))]
# Mischung: (Ausschnitt, Beginn s, Pegel dB, Abspieltempo); steht vorn eine Zahl, ist es ein Ton in Hz und die letzte Zahl seine Länge in s
MISCHUNG = {
    'hand': (7.0, [*koffer(0), ('ratsche1', 1.0, -8, .92), ('ratsche2', 1.72, -9, .88), ('ratsche3', 2.2, -8, .85), ('klirr', 2.6, -12, 1.9), ('klirr', 2.72, -18, 2.2), *tasten(3.05, 2093, 1760, 2349, 1976),
                   ('ratsche4', 3.95, -9, .95), ('stecker', 4.92, -8, 1.45), *schnitt(5.4, .92), *tasten(5.72, 2093, 2349), *schnitt(6.2), ('schloss', 6.5, -10, 1.3), *schnitt(6.72, 1.08)]),
    'zange': (4.0, [*koffer(0), ('ratsche2', .86, -9, 1), *schnitt(1.4, .92), *schnitt(1.85), *tasten(2.12, 2093, 2349), *schnitt(2.62, 1.05), ('stecker', 2.88, -9, 1.5), *schnitt(3.3, .96), *schnitt(3.74, 1.1)]),
    'abbruch': (None, [('klick', 0, -6, .7), ('fall', .03, -4, 1.35), ('klirr', .22, -9, 1.7), ('klirr', .36, -15, 2.0), ('brumm', .05, -13, 1)]),
    'fertig': (None, [('eisen', 0, -6, 1.5), ('schnapp', .005, -2, .85), ('stecker', .13, -10, 1.1), ('aus', .06, -8, 1), ('schloss', .78, -12, 1.1)]),
}
_roh = {}
def lade(ordner, datei):
    if datei not in _roh:
        roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ordner, datei + '.ogg'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        _roh[datei] = sosfiltfilt(butter(2, 110, 'high', fs=SR, output='sos'), np.frombuffer(roh, '<f4').astype(float))
    return _roh[datei]
def phase(f): return 2 * np.pi * np.cumsum(f) / SR
def stueck(ordner, name, tempo):
    if isinstance(name, (int, float)): # Taste auf dem Bedienfeld
        n = int(tempo * SR); y = np.sin(phase(np.full(n, float(name)))) + .25 * np.sin(phase(np.full(n, 3. * name))); y[:90] *= np.linspace(0, 1, 90); y[-400:] *= np.linspace(1, 0, 400); return y / 1.25
    if name == 'zisch': n = int(.055 * SR); y = sosfiltfilt(butter(2, [3000, 9000], 'band', fs=SR, output='sos'), np.random.default_rng(3).standard_normal(n)); y *= np.linspace(0, 1, n) ** 2; return y / np.abs(y).max()
    if name == 'aus': # Elektronik läuft aus: Ton sinkt und verstummt
        t = np.arange(int(.8 * SR)) / SR; p = phase(70 + 980 * np.exp(-t * 4.2)); return (np.sin(p) + .3 * np.sin(2 * p) + .12 * np.sin(3 * p)) / 1.3 * np.minimum(1, t / .01) * (1 - t / .8) ** 1.3
    if name == 'brumm': t = np.arange(int(.24 * SR)) / SR; y = np.tanh(3 * np.sin(phase(np.full(len(t), 155.)))); return sosfiltfilt(butter(2, 1400, 'low', fs=SR, output='sos'), y) * np.minimum(1, t / .008) * np.minimum(1, (.24 - t) / .05)
    datei, a, b = S[name]; y = lade(ordner, datei)[int(a * SR):int(b * SR)]; n = int(len(y) / tempo); y = np.interp(np.arange(n) * tempo, np.arange(len(y)), y); y = y / np.abs(y).max()
    ein = int((.05 if name == 'blech' else .001) * SR); aus = int(n * (.12 if name.startswith('ratsche') else .5)); y[:ein] *= np.linspace(0, 1, ein); y[-aus:] *= np.cos(np.linspace(0, np.pi / 2, aus)) ** 2; return y
def mische(ordner, name):
    dauer, liste = MISCHUNG[name]; teile = [(int(t * SR), 10 ** (db / 20) * stueck(ordner, s, tempo)) for s, t, db, tempo in liste]
    y = np.zeros(max(max(a + len(p) for a, p in teile) + int(.12 * SR), int((dauer or 0) * SR)))
    for a, p in teile: y[a:a + len(p)] += p
    n = int(.2 * SR); h = np.random.default_rng(7).standard_normal(n) * np.exp(-np.arange(n) / SR * 45); h = sosfiltfilt(butter(1, 4500, 'low', fs=SR, output='sos'), h); h[:int(.004 * SR)] = 0  # kurzer Nachklang im Koffer
    y += .16 * fftconvolve(y, h / np.sqrt((h ** 2).sum()))[:len(y)]
    if dauer: y = y[:int(dauer * SR)]
    y = np.tanh(1.6 * y / np.abs(y).max()); k = int(.03 * SR); y[-k:] *= np.linspace(1, 0, k); return .85 * y / np.abs(y).max()
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for name in MISCHUNG:
        if sys.argv[2:] and name not in sys.argv[2:]: continue
        y = mische(sys.argv[1], name); datei = os.path.join(OUT, f'bombe_{name}.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', datei], input=(y * 32767).astype('<i2').tobytes(), check=True)
        print(name, f'{len(y) / SR:.2f} s', os.path.getsize(datei), f'RMS {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB')
