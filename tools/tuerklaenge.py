#!/usr/bin/env python3
"""Mischt die Türgeräusche des Spiels aus Aufnahmen echter Türen → klaenge/tuer_<bauart>_<auf|zu>_<n>.mp3.
Quellen: gemeinfreie Aufnahmen von Wikimedia Commons, Liste in klaenge/README.md. Dateinamen wie dort, Leerzeichen als Unterstrich.
Aufruf: python3 -I tools/tuerklaenge.py <Ordner mit den Aufnahmen> [bauart …]     Braucht numpy, scipy und ffmpeg.
Der Aufprall beim Schließen liegt so, dass er mit dem Ende der Bewegung zusammenfällt (TUER_ZEIT in src/world/tueren.js)."""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfiltfilt
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klaenge')
# Ausschnitte: Name: (Datei, von, bis) in Sekunden
S = {
    # Schloss, Klinke, Riegel
    'klinke': ('Door_handle_creaking', 0.10, 0.30), 'falle': ('Springlocked_cellar_door', 16.03, 16.32), 'schloss': ('Springlocked_cellar_door', 3.78, 4.02),
    'einrasten': ('Springlocked_cellar_door', 6.62, 7.02), 'schnapp': ('Springlocked_cellar_door', 4.21, 4.62), 'riegel': ('Rusty_metal_door_clasp', 10.73, 11.0),
    # Aufprall
    'schlag1': ('Garage_door_closing', 7.70, 8.0), 'schlag2': ('Dreadful_jarring_of_dis', 1.24, 1.62), 'schlag3': ('Dreadful_jarring_of_dis', 6.87, 7.15),
    'schlag4': ('Garage_door_opening', 0.68, 0.87), 'eisen': ('Rusty_metal_door_clasp', 14.645, 15.1), 'scheppern': ('Portail', 14.88, 15.65),
    # Scharniere
    'knarr1': ('Door_handle_creaking', 0.42, 1.10), 'knarr2': ('Door_handle_creaking', 1.66, 2.55), 'knarr3': ('Squeaky_door', 4.35, 5.55), 'knarr4': ('Squeaky_door', 5.90, 6.95),
    'knarr5': ('Squeaky_door_hinge', 3.55, 4.60), 'blech': ('Metal_cabinet_door_jarring', 1.30, 2.25), 'metall': ('Open_metallic_door', 1.92, 2.85),
    'portal': ('Portail', 3.0, 5.9), 'garage': ('Garage_door_closing', 2.65, 5.45),
}
# Mischung: (Ausschnitt, Beginn s, Pegel dB, Abspieltempo[, Länge s[, Tiefpass Hz]])
MISCHUNG = {
    'holz_auf_1': [('klinke', 0, -3, 1), ('falle', .03, -9, .9), ('knarr1', .09, -9, .92, .55)],
    'holz_auf_2': [('schloss', 0, -6, .95), ('klinke', .05, -5, .9), ('knarr3', .10, -11, 1.05, .6)],
    'holz_auf_3': [('falle', 0, -5, .85), ('klinke', .02, -4, 1.12), ('knarr2', .12, -14, .85, .45)],
    'holz_zu_1': [('knarr2', 0, -17, .9, .36), ('schlag1', .37, 0, .68, None, 5000), ('schlag2', .37, -3, .75), ('einrasten', .385, -9, .95)],
    'holz_zu_2': [('knarr3', 0, -18, .95, .36), ('schlag3', .37, 0, .70), ('schlag4', .37, -2, .62, None, 4000), ('schnapp', .40, -11, .9)],
    'holz_zu_3': [('knarr1', 0, -19, .8, .36), ('schlag2', .37, 0, .64), ('schlag1', .372, -5, .8, None, 3500), ('falle', .41, -8, .9)],
    'stahl_auf_1': [('riegel', 0, -3, .9), ('schnapp', .03, -6, .8), ('blech', .12, -11, .85, .7)],
    'stahl_auf_2': [('schnapp', 0, -4, .75), ('riegel', .06, -5, .8), ('metall', .13, -13, .8, .65)],
    'stahl_zu_1': [('blech', 0, -18, .9, .36), ('eisen', .37, 0, .62), ('schlag1', .37, -1, .55), ('einrasten', .40, -9, .8)],
    'stahl_zu_2': [('metall', 0, -19, .8, .36), ('schlag2', .37, 0, .52), ('eisen', .372, -2, .72), ('riegel', .42, -8, .75)],
    'gitter_auf_1': [('schloss', 0, -3, .85), ('riegel', .04, -5, 1.1), ('metall', .10, -8, 1.05, .6)],
    'gitter_auf_2': [('schnapp', 0, -4, .95), ('riegel', .05, -6, 1), ('knarr5', .10, -11, .9, .6)],
    'gitter_zu_1': [('metall', 0, -15, 1, .36), ('eisen', .37, 0, .95), ('scheppern', .37, -3, 1), ('schnapp', .42, -9, .9)],
    'gitter_zu_2': [('knarr5', 0, -17, .85, .36), ('eisen', .37, 0, .85), ('riegel', .375, -2, .9), ('scheppern', .38, -6, 1.12)],
    'scheune_auf_1': [('riegel', 0, -4, .7), ('schlag4', .03, -9, .6), ('knarr4', .12, -5, .8, 1.1)],
    'scheune_auf_2': [('scheppern', 0, -7, .8, .5), ('riegel', .02, -5, .8), ('portal', .12, -7, .85, 1.1)],
    'scheune_zu_1': [('knarr4', 0, -10, .85, .86), ('schlag1', .86, 0, .48), ('schlag3', .86, -3, .55), ('scheppern', .88, -11, .8)],
    'scheune_zu_2': [('portal', 0, -11, .9, .86), ('schlag2', .86, 0, .48), ('schlag4', .865, -3, .5), ('riegel', .95, -11, .8)],
    'tor_auf_1': [('riegel', 0, -4, .6), ('garage', .10, -8, .95, 2.4), *[('falle', .1 + i * .18, -13 + i % 3, .7 + i % 2 * .05) for i in range(13)], ('schlag2', 2.36, -7, .5)],
    'tor_zu_1': [('portal', 0, -9, .95, 2.4), *[('falle', .05 + i * .18, -13 + i % 3, .74 - i % 2 * .05) for i in range(13)], ('schlag1', 2.36, 0, .42), ('schlag2', 2.36, -2, .45), ('eisen', 2.38, -10, .6)],
}
RAUM = {'holz': (.10, -19), 'stahl': (.28, -15), 'gitter': (.30, -16), 'scheune': (.22, -18), 'tor': (.25, -20)}  # Nachklang: Abklingzeit s, Pegel dB
_roh = {}
def lade(ordner, datei):
    if datei not in _roh:
        pfad = next(p for e in ('.ogg', '.wav') if os.path.exists(p := os.path.join(ordner, datei + e)))
        roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', pfad, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        _roh[datei] = sosfiltfilt(butter(2, 55, 'high', fs=SR, output='sos'), np.frombuffer(roh, '<f4').astype(float))
    return _roh[datei]
def stueck(ordner, name, tempo, laenge=None, tief=None):
    datei, a, b = S[name]; y = lade(ordner, datei)[int(a * SR):int(b * SR)]
    n = int(len(y) / tempo); y = np.interp(np.arange(n) * tempo, np.arange(len(y)), y)
    if laenge: y = y[:int(laenge * SR)]
    if tief: y = sosfiltfilt(butter(2, tief, 'low', fs=SR, output='sos'), y)
    y = y / np.abs(y).max(); lang = name.startswith(('knarr', 'blech', 'metall', 'portal', 'garage')); ein = int((.03 if lang else .001) * SR); aus = int(len(y) * (.35 if lang else .5))
    y[:ein] *= np.linspace(0, 1, ein); y[-aus:] *= np.cos(np.linspace(0, np.pi / 2, aus)) ** 2; return y
def mische(ordner, name):
    teile = [(int(t * SR), 10 ** (db / 20) * stueck(ordner, s, tempo, *rest)) for s, t, db, tempo, *rest in MISCHUNG[name]]
    zeit, pegel = RAUM[name.split('_')[0]]; y = np.zeros(max(a + len(p) for a, p in teile) + int(zeit * SR))
    for a, p in teile: y[a:a + len(p)] += p
    if '_zu' in name: y += .7 * sosfiltfilt(butter(2, 180, 'low', fs=SR, output='sos'), y)      # Gewicht des Blatts
    n = int(zeit * 1.6 * SR); h = np.random.default_rng(7).standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / (zeit * 1.6)); h = sosfiltfilt(butter(1, 3500, 'low', fs=SR, output='sos'), h); h[:int(.006 * SR)] = 0
    y += 10 ** (pegel / 20) * fftconvolve(y, h / np.sqrt((h ** 2).sum()))[:len(y)]
    y = np.tanh(1.5 * y / np.abs(y).max()); k = int(.06 * SR); y[-k:] *= np.linspace(1, 0, k)
    return y / np.abs(y).max() * (.89 if '_zu' in name else .6)                                # Öffnen ist leiser als Zuschlagen
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for name in MISCHUNG:
        if sys.argv[2:] and name.split('_')[0] not in sys.argv[2:]: continue
        y = mische(sys.argv[1], name); datei = os.path.join(OUT, f'tuer_{name}.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', datei], input=(y * 32767).astype('<i2').tobytes(), check=True)
        print(name, f'{len(y) / SR:.2f} s', os.path.getsize(datei))
