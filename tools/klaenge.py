#!/usr/bin/env python3
"""Schneidet die Schussgeräusche des Spiels aus echten Aufnahmen → klaenge/<art>_1..n.mp3 (nah) und <art>_fern.mp3.
Quelle: The Free Firearm Sound Library (CC0), https://opengameart.org/content/the-free-firearm-sound-library
Aufruf: python3 -I tools/klaenge.py <entpackter Ordner "Prepared SFX Library"> [art …]     Braucht numpy, scipy und ffmpeg.
build.mjs bettet die Dateien über src/game/klangDateien.js in das Spiel ein. Welche Waffe woher stammt: klaenge/README.md"""
import os, subprocess, sys
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klaenge')
# nah: (Datei, Sekunden der Schüsse), fern: (Datei, Sekunde), dauer in s, tiefer = Abspieltempo (unter 1 klingt schwerer)
ARTEN = {
    'pistol':   dict(nah=('Walther PPQ/X_39P', (1.40, 6.44, 10.66)), fern=('Walther PPQ/X_31P', 1.08), dauer=1.0),
    'smg':      dict(nah=('Carl Gustav M45/G_31P', (0.31, 3.50, 6.72)), fern=('Carl Gustav M45/G_20P', 0.34), dauer=0.8),
    'revolver': dict(nah=('Smith & Wesson 642/V_27P', (0.80, 6.21)), fern=('Smith & Wesson 642/V_22P', 0.67), dauer=1.4, tiefer=0.86),
    'shotgun':  dict(nah=('Mossberg/N_30P', (1.69, 4.96)), fern=('Mossberg/N_26P', 0.78), dauer=1.5),
    'doppel':   dict(nah=('Model 12/K_22P', (0.84, 7.44)), fern=('Model 12/K_17P', 0.90), dauer=1.5, tiefer=0.93),
    'rifle':    dict(nah=('AR-15/D_32P', (0.70, 5.64)), fern=('AR-15/D_24P', 0.54), dauer=1.1),
    'battle':   dict(nah=('Mosin Nagant/M_21P', (1.03, 5.01, 9.15)), fern=('Mosin Nagant/M_26P', 1.13), dauer=1.2),
    'lmg':      dict(nah=('AK-47/C_28P', (3.25, 6.02, 9.15)), fern=('AK-47/C_31P', 0.33), dauer=0.9),
    'sniper':   dict(nah=('Tikka/W_29P', (0.57, 5.66)), fern=('Tikka/W_24P', 0.75), dauer=2.2),
}
def lade(ordner, datei, tempo):
    roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ordner, datei + '.wav'), '-f', 'f32le', '-ac', '2', '-ar', str(round(SR / tempo)), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(roh, '<f4').reshape(-1, 2).T.astype(float)
def filt(x, f, art): return sosfilt(butter(2, f, art, fs=SR, output='sos'), x)
def schnitt(y, t, tempo, dauer):
    """Ab dem Einsatz des Knalls (2 ms Vorlauf), am Ende weich ausgeblendet."""
    a = int(max(0, t - 0.03) / tempo * SR); m = np.abs(y[:, a:a + SR // 4]).max(0); a += max(0, int(np.argmax(m > 0.08 * m.max())) - SR // 500)
    y = y[:, a:a + int(dauer * SR)].copy(); n = y.shape[1]; k = int(n * 0.45); y[:, -k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    y[:, :60] *= np.linspace(0, 1, 60); return y
def dichter(y, bass, druck, staerke=0, hall=0):
    """Eine Aufnahme hat etwa 60 dB zwischen Knall und Nachhall, Kopfhörer im Spiel nicht: leise Teile anheben, Tiefen betonen, Spitze weich begrenzen."""
    y = filt(y, 45, 'high'); y = y + bass * filt(y, 170, 'low'); y /= np.abs(y).max()
    if hall:                                         # nah: Verlauf an einen gleichmäßig ausklingenden Schuss angleichen, sonst klingt das Echo des Kugelfangs (150 ms) wie ein zweiter Schuss
        n = y.shape[1]; h = np.maximum(uniform_filter1d(maximum_filter1d(np.abs(y).max(0), 500), 500), 0.0015); t = np.arange(n) / SR
        ziel = 10 ** (np.interp(t / hall, (0, 0.004, 0.02, 0.05, 0.10, 0.20, 0.40, 1.0), (0, 0, -8, -14, -19, -25, -33, -52)) / 20)
        g = np.where(t < 0.004, 1, np.minimum((ziel / h) ** 0.85, 20)); y = y * uniform_filter1d(g, 300)
    else:
        h = uniform_filter1d(maximum_filter1d(np.abs(y).max(0), 700), 700); y = y * np.maximum(h, 0.004) ** -staerke
    y = np.tanh(druck * y / np.abs(y).max()); return 0.89 * y / np.abs(y).max()
def schreibe(name, y):
    roh = (np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes(); os.makedirs(OUT, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '3', '-map_metadata', '-1',
                    os.path.join(OUT, name + '.mp3')], input=roh, check=True)
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for art in sys.argv[2:] or ARTEN:
        p = ARTEN[art]; tempo = p.get('tiefer', 1)
        quelle = lade(sys.argv[1], p['nah'][0], tempo)
        for i, t in enumerate(p['nah'][1], 1): schreibe(f'{art}_{i}', dichter(schnitt(quelle, t, tempo, p['dauer']), 0.9, 2.2, hall=p['dauer'] ** 0.7))
        datei, t = p['fern']; schreibe(art + '_fern', dichter(schnitt(lade(sys.argv[1], datei, tempo), t, tempo, p['dauer'] + 0.6), 0.5, 1.5, staerke=0.25)); print(art)
