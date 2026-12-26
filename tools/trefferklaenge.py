#!/usr/bin/env python3
"""Mischt die Töne für eigene Treffer aus echten Aufnahmen → klaenge/treffer_<name>.mp3 (Aufruf im Spiel: src/game/trefferklang.js).
Quellen: CC0-Sammlungen von rubberduck auf opengameart.org, Liste in klaenge/README.md. Die vier Zip-Dateien in einen gemeinsamen Ordner entpacken.
Aufruf: python3 -I tools/trefferklaenge.py <Ordner> [Name …]     Braucht numpy und ffmpeg.
Aufbau: ein heller, sehr kurzer Anschlag (scharf) genau auf dem Einschlag eines tieferen Körpers. Mulm zwischen 250 und 500 Hz ist abgesenkt, sonst klingt es dumpf."""
import glob, os, subprocess, sys
import numpy as np
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klaenge')
# Name: (Länge s, [(Aufnahme, Pegel dB, Tempo = Tonhöhe, Beginn s, Länge s)])
MISCHUNG = {
    'leben_1': (.13, [('wood_slam_01', 0, .85, 0, .12), ('bfh1_hit_05', -3, .8, 0, .03)]),
    'leben_2': (.13, [('wood_hit_08', 0, .8, 0, .12), ('sfx100v2_hit_03', -2, .8, 0, .03), ('hit_02', -6, .8, 0, .05)]),
    'leben_3': (.13, [('wood_close_01', 0, .85, 0, .12), ('bfh1_metal_hit_01', -5, .6, 0, .03), ('wood_hit_01', -5, .8, 0, .06)]),
    'schild_1': (.16, [('bfh1_glass_hit_01', 0, .55, 0, .15), ('wood_hit_08', 1, .8, 0, .08)]),
    'schild_2': (.16, [('bfh1_glass_hit_02', 0, .55, 0, .15), ('sfx100v2_glass_01', -5, .7, 0, .1), ('wood_hit_08', 1, .8, 0, .08)]),
    'ruestung_1': (.17, [('bfh1_metal_hit_04', 0, .8, 0, .16), ('hammer_04', -4, .7, 0, .1)]),
    'ruestung_2': (.17, [('bfh1_metal_hit_05', 0, .85, 0, .16), ('metal_sheet_04', -4, .7, 0, .1)]),
    'kopf': (.26, [('hammer_03', -3, .55, 0, .25), ('bell_02', -8, .5, 0, .25), ('wood_slam_01', 0, .8, 0, .12)]),
    'bruch_schild': (.42, [('bfh1_glass_breaking_03', 0, .7, 0, .42), ('bfh1_glass_breaking_05', -6, .75, .02, .3), ('wood_slam_01', 1, .7, 0, .14)]),
    'bruch_ruestung': (.4, [('bfh1_metal_hit_03', -4, .6, 0, .3), ('bfh1_metal_falling_03', -8, .65, .05, .3), ('wood_slam_01', 2, .65, 0, .16)]),
    'kill': (.42, [('wood_slam_01', 0, .55, 0, .2), ('sfx100v2_metal_hit_01', -2, .7, 0, .3), ('bfh1_hit_03', -4, .8, 0, .1), ('hammer_02', -7, .6, .11, .25), ('wood_slam_01', -5, .8, .11, .1)]),
}

def lade(ordner, name):
    d = glob.glob(os.path.join(ordner, '**', glob.escape(name) + '.ogg'), recursive=True)
    if not d: sys.exit(f'{name}.ogg fehlt in {ordner}')
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sorted(d)[0], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def stueck(ordner, name, tempo, lang):
    y = lade(ordner, name); a = np.abs(y); an = int(np.argmax(a > a.max() * .3)); y = y[max(0, an - 30):] # ab dem Einschlag, ohne Vorlauf
    y = np.interp(np.arange(int(len(y) / tempo)) * tempo, np.arange(len(y)), y)[:int(lang * SR)]; n = len(y); aus = int(n * .6)
    y[:20] *= np.linspace(0, 1, 20); y[-aus:] *= np.cos(np.linspace(0, np.pi / 2, aus)) ** 2; return y / np.abs(y).max()
def klangbild(y):
    """unter 60 Hz weg, Mulm um 350 Hz -5 dB, ab 2,5 kHz +3 dB"""
    n = len(y); Y = np.fft.rfft(y, 2 * n); f = np.fft.rfftfreq(2 * n, 1 / SR) + 1e-9
    db = -5 * np.exp(-(np.log2(f / 350) / .7) ** 2) + 3 / (1 + (2500 / f) ** 4); return np.fft.irfft(Y * 10 ** (db / 20) / np.sqrt(1 + (60 / f) ** 6), 2 * n)[:n]
def mische(ordner, name):
    dauer, liste = MISCHUNG[name]; y = np.zeros(int(dauer * SR))
    for s, db, tempo, ab, lang in liste:
        p = stueck(ordner, s, tempo, lang)[:len(y) - int(ab * SR)]; i = int(ab * SR); y[i:i + len(p)] += 10 ** (db / 20) * p
    y = klangbild(y); y = np.tanh(1.8 * y / np.abs(y).max()); k = int(.03 * SR); y[-k:] *= np.linspace(1, 0, k); return .85 * y / np.abs(y).max()
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    for name in MISCHUNG:
        if sys.argv[2:] and name not in sys.argv[2:]: continue
        y = mische(sys.argv[1], name); datei = os.path.join(OUT, f'treffer_{name}.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '2', '-map_metadata', '-1', datei], input=(y * 32767).astype('<i2').tobytes(), check=True)
        S = np.abs(np.fft.rfft(y, 32768)) ** 2; f = np.fft.rfftfreq(32768, 1 / SR); an = lambda a, b: S[(f >= a) & (f < b)].sum() / S.sum()
        print(f'{name:15s} {len(y) / SR:.2f} s {os.path.getsize(datei):6d} B  Spitze nach {np.argmax(np.abs(y)) / SR * 1000:4.0f} ms  tief {an(0, 250):.2f}  Mulm {an(250, 600):.2f}  Mitte {an(600, 2500):.2f}  hell {an(2500, 22050):.2f}')
