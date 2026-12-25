#!/usr/bin/env python3
"""Schneidet Türen, Truhen, Helikopter und Jagdflugzeug aus echten Aufnahmen → klaenge/<name>.mp3.
Quellen: CC0-Sammlungen auf archive.org, Liste in klaenge/README.md. Dateinamen wie dort, Leerzeichen als Unterstrich, alle in einem Ordner.
Aufruf: python3 -I tools/klangschnitt.py <Ordner mit den Aufnahmen> [Anfang des Namens …]     Braucht numpy, scipy und ffmpeg.
Anders als eine Mischung aus vielen Schnipseln bleibt jedes Geräusch möglichst ein Stück derselben Aufnahme, damit Raum und Nachklang stimmen.
Der Aufprall beim Schließen fällt mit dem Ende der Bewegung zusammen (TUER_ZEIT in src/world/tueren.js)."""
import glob, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klaenge')
Q = {  # Kürzel: Anfang des Dateinamens
    'holz': 'DOORWood_Wooden_door_opens_and_closes_CS', 'leicht': 'DOORWood_Light_wooden_door', 'schrank': 'G31-07', 'zimmer': 'G31-02', 'haus': 'G31-08', 'gross': 'DOORWood_Large_wooden_door_opens_slowly',
    'schiebe': 'DOORSlid_Sliding_wooden_door_CHS', 'stahl': 'G31-42', 'blech': 'G31-09', 'klein': 'G31-15', 'knall': 'R09-01', 'gitter': 'DOORPrisn_Jail', 'riegel': 'R30-22',
    'dose': 'OBJCont-Blue_Snowball_Microphone,_CU_Lunchbox,_Metal,_Open', 'koffer': 'OBJCont-Samsung_Galaxy_Smartphone,_CU_Toolbox', 'truhe': 'DOORAntq-Samsung_Galaxy_Smartphone,_CU_Wooden_Treasure', 'knarren': 'R18-51', 'spiel': 'MUSCChim-Tascam_DR05,_CU_Wind_Chimes,_Large',
    'heli': 'G36-19', 'leerlauf': 'G08-26', 'schub': 'G10-04',
}
# Name: Teile (Aufnahme, von, bis, Beginn, Pegel dB[, Abspieltempo]) in Sekunden. Der erste Teil trägt das Geräusch.
SCHNITT = {
    # Haus- und Zimmertüren: Klinke und Falle, dann schwingt das Blatt; beim Schließen Aufprall bei 0,37 s
    'tuer_holz_auf_1': [('leicht', .24, 1.30, 0, 0)],
    'tuer_holz_auf_2': [('holz', .96, 1.55, .12, 0), ('holz', .50, .74, 0, 3)],          # Pause zwischen Klinke und Falle gekürzt
    'tuer_holz_auf_3': [('schrank', 4.49, 5.20, 0, 0)],
    'tuer_holz_auf_4': [('zimmer', 4.96, 5.62, 0, 0)],
    'tuer_holz_zu_1': [('holz', 3.31, 4.12, 0, 0)],
    'tuer_holz_zu_2': [('leicht', 2.50, 3.45, 0, 0)],
    'tuer_holz_zu_3': [('schrank', 6.70, 7.55, 0, 0)],
    'tuer_holz_zu_4': [('haus', 10.05, 11.0, 0, 0)],
    'tuer_stahl_auf_1': [('stahl', 6.57, 7.40, 0, 0)],
    'tuer_stahl_auf_2': [('blech', 4.45, 5.05, 0, 0)],
    'tuer_stahl_zu_1': [('stahl', 7.67, 8.90, 0, 0)],
    'tuer_stahl_zu_2': [('knall', .65, 1.75, 0, 0)],
    'tuer_stahl_zu_3': [('klein', 5.12, 6.0, 0, 0)],
    'tuer_gitter_auf_1': [('gitter', 13.60, 14.66, 0, 0)],
    'tuer_gitter_auf_2': [('gitter', 9.06, 9.50, 0, 0), ('gitter', 9.80, 10.55, .34, -3)],
    'tuer_gitter_zu_1': [('gitter', 6.14, 7.30, 0, 0)],
    'tuer_gitter_zu_2': [('gitter', 11.0, 12.0, 0, 0)],
    # Scheune: Aufprall bei 0,86 s
    'tuer_scheune_auf_1': [('gross', 43.02, 44.40, 0, 0)],
    'tuer_scheune_auf_2': [('gross', 57.03, 58.25, 0, 0)],
    'tuer_scheune_zu_1': [('gross', 39.73, 41.30, 0, 0)],
    'tuer_scheune_zu_2': [('gross', 54.17, 55.70, 0, 0)],
    'tuer_scheune_zu_3': [('gross', 61.43, 62.95, 0, 0)],
    # Tor: Lauf 2,4 s, Aufprall bei 2,36 s
    'tuer_tor_auf_1': [('schiebe', 1.42, 4.20, .10, 0), ('riegel', 12.70, 13.0, 0, -2)],
    'tuer_tor_zu_1': [('schiebe', 1.30, 2.50, 0, -4), ('schiebe', 5.60, 7.05, .98, 2), ('gross', 40.55, 41.30, 2.33, 5)],
    # Truhe: Schloss springt auf, Deckel knarrt, schlägt hinten an; Windspiel wie in truhe_nah
    'truhe_auf_1': [('riegel', 14.55, 14.85, 0, 0), ('gross', 57.10, 57.75, .13, -6), ('truhe', 0, .30, .52, -3), ('spiel', 7.40, 9.0, .10, -15)],
    'truhe_auf_2': [('riegel', 9.88, 10.22, 0, 0), ('gross', 43.10, 43.72, .16, -6), ('truhe', 0, .30, .55, -3, .92), ('spiel', .85, 2.5, .12, -15)],
    'truhe_auf_3': [('riegel', 12.70, 13.0, 0, 0), ('knarren', 5.95, 6.60, .14, -8, .72), ('truhe', 0, .30, .54, -3, 1.06), ('spiel', 5.05, 6.7, .12, -15)],
    # Munitionskiste: Blechverschlüsse und Deckel
    'truhe_kiste_1': [('dose', .05, .32, 0, 0), ('dose', .65, .98, .16, -1), ('dose', 2.60, 3.05, .38, -2)],
    'truhe_kiste_2': [('koffer', 4.50, 5.25, 0, 0), ('koffer', 3.75, 4.20, .38, 0)],
}
# Schleifen: (Aufnahme, Beginn, Länge in ganzen Sekunden, Überblendung s[, langsamster, schnellster Takt Hz]). Mit Takt endet die Schleife nach ganzen Rotorschlägen.
SCHLEIFE = { 'heli_voll': ('heli', 3, 6, .25, 10, 14), 'jet_leer': ('leerlauf', 50, 6, .8), 'jet_voll': ('schub', 49.5, 6, .8), 'truhe_nah': ('spiel', 26, 12, 1.5) }
RAND = .1  # s Überhang der Schleife vorn und hinten, damit die Pausen der MP3-Datei nicht hörbar werden (motorklang.js, truhenklang.js)

_roh = {}
def lade(ordner, k):
    if k not in _roh:
        pfade = glob.glob(os.path.join(glob.escape(ordner), glob.escape(Q[k]) + '*'))
        if not pfade: sys.exit(f'Aufnahme fehlt: {Q[k]}…')
        roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', pfade[0], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        _roh[k] = sosfiltfilt(butter(2, 45, 'high', fs=SR, output='sos'), np.frombuffer(roh, '<f4').astype(float))
    return _roh[k]
def entrausche(y):
    """Bandrauschen senken; ein kurzer Ausschnitt ist zu kurz dafür, deshalb läuft das über die ganze Umgebung."""
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'afftdn=nr=12:nf=-50:tn=1', '-f', 'f32le', '-'], input=y.astype('<f4').tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(r, '<f4').astype(float)
def teil(ordner, k, von, bis, tempo=1):
    y = lade(ordner, k); vor = max(0, int((von - 1.5) * SR)); a = int(von * SR) - vor; n = int((bis - von) * SR); z = entrausche(y[vor:int((bis + .3) * SR)] / np.abs(y[int(von * SR):int(bis * SR)]).max() * .5)[a:a + n]
    if tempo != 1: m = int(len(z) / tempo); z = np.interp(np.arange(m) * tempo, np.arange(len(z)), z)
    z = z / np.abs(z).max(); ein, aus = int(.004 * SR), int(min(.3, .4 * len(z) / SR) * SR); z[:ein] *= np.linspace(0, 1, ein); z[-aus:] *= np.cos(np.linspace(0, np.pi / 2, aus)) ** 2; return z
def schneide(ordner, name):
    teile = [(int(t * SR), 10 ** (db / 20) * teil(ordner, k, a, b, *rest)) for k, a, b, t, db, *rest in SCHNITT[name]]
    y = np.zeros(max(a + len(p) for a, p in teile) + int(.02 * SR))
    for a, p in teile: y[a:a + len(p)] += p
    y = np.tanh(1.3 * y / np.abs(y).max()); return y / np.abs(y).max() * (.6 if '_auf' in name and 'tuer' in name else .89)  # Tür öffnen ist leiser als Zuschlagen
def schleife(ordner, name):
    k, von, lang, blende, *takt = SCHLEIFE[name]; y = lade(ordner, k)[int(von * SR):]; n, b = int(lang * SR), int(blende * SR)
    if takt:  # Länge suchen, bei der Anfang und Ende im Rotorschlag übereinstimmen
        h = np.convolve(np.abs(y[:n + b + SR]), np.ones(441) / 441, 'same'); kopf = h[:SR] - h[:SR].mean(); spanne = range(n - int(SR / takt[0]), n + int(SR / takt[0]), 20)
        n = max(spanne, key=lambda i: np.dot(kopf, h[i:i + SR] - h[i:i + SR].mean()))
    voll = int(lang * SR); z = y[b:b + n].copy(); w = np.linspace(0, np.pi / 2, b); z[-b:] = z[-b:] * np.cos(w) + y[:b] * np.sin(w)   # Ende geht in das Stück vor dem Anfang über
    if n != voll: z = np.interp(np.arange(voll) * n / voll, np.arange(n + 1), np.append(z, z[0])); n = voll                # genau ganze Sekunden, danach richtet sich das Spiel
    if name == 'truhe_nah':
        z = sosfiltfilt(butter(2, [300, 5000], 'band', fs=SR, output='sos'), np.tile(z, 3))[n:2 * n]; g = np.sqrt(np.convolve(np.tile(z, 3) ** 2, np.ones(SR // 2) / (SR // 2), 'same')[n:2 * n]); z = z / (g + g.mean() * .3)  # ruhiger, gleichmäßiger
    r = int(RAND * SR); z = np.concatenate([z[-r:], z, z[:r]]); z = z / np.sqrt((z ** 2).mean()) * .16
    return np.tanh(z / .9) * .9
def schreibe(name, y, guete):
    datei = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', str(guete), '-map_metadata', '-1', datei], input=(y * 32767).astype('<i2').tobytes(), check=True)
    print(name, f'{len(y) / SR:.2f} s', f'Spitze {np.abs(y).max():.2f} bei {np.abs(y).argmax() / SR:.2f} s', os.path.getsize(datei))
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for name in [*SCHNITT, *SCHLEIFE]:
        if sys.argv[2:] and not name.startswith(tuple(sys.argv[2:])): continue
        if name in SCHNITT: schreibe(name, schneide(sys.argv[1], name), 4)
        else: schreibe(name, schleife(sys.argv[1], name), 5)
