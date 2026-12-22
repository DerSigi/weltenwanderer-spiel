#!/usr/bin/env python3
"""Erzeugt die Schussgeräusche des Spiels nach klaenge/ (werden von build.mjs in das Spiel eingebettet).
Aufruf: python3 tools/klaenge.py [art …]   → klaenge/<art>_1..3.mp3 (nah) und <art>_fern.mp3 (ab etwa 80 m)
Braucht numpy, scipy und ffmpeg.
Aufbau eines Schusses: Druckwelle der Mündung, Überschallknall des Geschosses, Körper, Verschluss, Bodenreflexion,
einzelne Echos und ein Nachhall, dessen Höhen schneller abklingen als die Tiefen."""
import os, subprocess, sys, zlib
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'klaenge')

# welle = Dauer der Druckwelle (ms), koerper = (Mitte Hz, Abklingzeit s), bass = (von Hz, bis Hz, Abklingzeit s, Anteil),
# knall = Überschallknall, hall = (Nachhallzeit s, Anteil), schluss = Verschlussgeräusch nach s (0 = keines), dauer in s
ARTEN = {
    'pistol':   dict(welle=0.45, koerper=(900, 0.028), bass=(170, 75, 0.045, 0.6), knall=0.0, hall=(0.75, 0.20), schluss=0.045, dauer=1.0),
    'smg':      dict(welle=0.40, koerper=(1050, 0.022), bass=(180, 85, 0.035, 0.5), knall=0.0, hall=(0.55, 0.16), schluss=0.038, dauer=0.7),
    'revolver': dict(welle=0.75, koerper=(620, 0.045), bass=(135, 52, 0.080, 0.9), knall=0.35, hall=(1.1, 0.26), schluss=0, dauer=1.4),
    'shotgun':  dict(welle=1.10, koerper=(430, 0.060), bass=(110, 42, 0.110, 1.1), knall=0.0, hall=(1.2, 0.28), schluss=0, dauer=1.5),
    'rifle':    dict(welle=0.55, koerper=(800, 0.034), bass=(145, 62, 0.060, 0.7), knall=0.7, hall=(1.0, 0.24), schluss=0.050, dauer=1.2),
    'lmg':      dict(welle=0.65, koerper=(700, 0.036), bass=(135, 58, 0.065, 0.8), knall=0.6, hall=(0.9, 0.22), schluss=0.052, dauer=1.0),
    'sniper':   dict(welle=1.00, koerper=(480, 0.065), bass=(105, 38, 0.130, 1.1), knall=0.9, hall=(1.9, 0.34), schluss=0, dauer=2.3),
}

def filt(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(n, min(hi, SR * 0.45), 'low', fs=SR, output='sos'), x)
    return x
def add(y, x, t, g=1.0):
    i = int(t * SR); k = min(len(x), len(y) - i)
    if k > 0: y[i:i + k] += g * x[:k]
def druckwelle(ms):
    """Friedlander-Welle: steiler Überdruck, dann längerer Unterdruck."""
    t = np.arange(int(SR * ms * 8e-3)) / (SR * ms * 1e-3)
    return (1 - t) * np.exp(-1.1 * t)
def trocken(p, r):
    """Der Schuss selbst, ohne Umgebung."""
    n = int(SR * 0.4); y = np.zeros(n); t = np.arange(n) / SR; v = r.uniform(0.94, 1.06)
    add(y, druckwelle(p['welle'] * v), 0.001, 1.6)
    if p['knall']:                                   # N-Welle des Geschosses, kurz vor der Mündung zu hören
        m = int(SR * 0.0003); add(y, np.linspace(1, -1, m), 0, p['knall'])
    zisch = filt(r.standard_normal(n), 1500) * np.exp(-t / 0.006)
    mitte, ab = p['koerper']; ab *= v
    rausch = r.standard_normal(n)
    k = filt(rausch, mitte * 0.35, mitte * 2.6) * np.exp(-t / ab) + 0.35 * filt(rausch, mitte * 2) * np.exp(-t / (ab * 0.45))
    f0, f1, tb, g = p['bass']; f1 = f1 * 0.6 + 40; f = f1 + (f0 - f1) * np.exp(-t / 0.018)
    b = np.sin(2 * np.pi * np.cumsum(f * v) / SR) * np.exp(-t / tb) * (1 - np.exp(-t / 0.0012))
    y += 0.6 * zisch + 1.5 * k / (np.abs(k).max() + 1e-9) + 0.38 * g * b
    return y
def verschluss(r):
    """Metall auf Metall: wenige gedämpfte Eigenschwingungen, zweimal (zurück und vor)."""
    y = np.zeros(int(SR * 0.12)); t = np.arange(int(SR * 0.05)) / SR
    for t0, g in ((0, 0.7), (0.032, 1)):
        k = sum(r.uniform(0.4, 1) * np.sin(2 * np.pi * f * r.uniform(0.95, 1.05) * t) * np.exp(-t / r.uniform(0.003, 0.009)) for f in (1650, 2480, 3700, 5200, 7100))
        add(y, k + 0.8 * filt(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.004), t0, g)
    return y / np.abs(y).max()
def raum(rt, dauer, r, hoehe=9000):
    """Impulsantwort im Freien: dichter werdende Echos, Höhen klingen zuerst ab."""
    n = int(SR * dauer); t = np.arange(n) / SR; y = np.zeros(n)
    for lo, hi, k in ((None, 250, 1.0), (250, 900, 0.8), (900, 2800, 0.5), (2800, hoehe, 0.26)):
        b = filt(r.standard_normal(n), lo, hi); b /= b.std()
        y += b * np.exp(-6.9 * t / (rt * k)) * {250: 1.0, 900: 0.8, 2800: 0.42}.get(hi, 0.16)
    y *= 1 - np.exp(-t / 0.018)
    for _ in range(7):                               # Hauswände, Hänge
        t0 = r.uniform(0.03, 0.45); e = filt(r.standard_normal(int(SR * 0.02)), 120, 2600 - 3000 * t0) * np.hanning(int(SR * 0.02))
        add(y, e / np.abs(e).max(), t0, 5 * np.exp(-3 * t0 / rt))
    return y / np.sqrt((y ** 2).sum())
def fertig(y, dauer, druck):
    y = filt(y, 65)
    y = np.tanh(druck * y / np.abs(y).max())         # Mikrofon und Ohr übersteuern: dichter, lauter
    n = y.shape[-1]; aus = np.ones(n); m = int(SR * dauer * 0.3); aus[-m:] = np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    y = y * aus; return 0.93 * y / np.abs(y).max()
def nah(p, r):
    n = int(SR * p['dauer']); d = trocken(p, r); dry = np.zeros(n); add(dry, d, 0)
    add(dry, filt(d, None, 3200), r.uniform(0.004, 0.006), 0.45)     # Boden
    mech = np.zeros(n)
    if p['schluss']: add(mech, verschluss(r), p['schluss'], 0.13)
    rt, g = p['hall']; e = np.sqrt((d ** 2).sum())
    lr = [dry + mech * s + g * 2.2 * e / np.sqrt(SR * 0.02) * 3 * fftconvolve(d / e, raum(rt, p['dauer'], r))[:n] for s in (0.85, 1.0)]
    return fertig(np.stack(lr), p['dauer'], 2.4)
def fern(p, r):
    """Aus der Ferne: kaum Höhen, der Nachhall trägt den Klang."""
    dauer = p['dauer'] + 0.5; n = int(SR * dauer); d = filt(trocken(p, r), 180, 1800, 1); y = np.zeros(n); add(y, d, 0.002, 0.8)
    if p['knall']:
        m = int(SR * 0.0005); add(y, filt(np.r_[np.linspace(1, -1, m), np.zeros(400)], None, 5000), 0, 0.7 * p['knall'])
    e = np.sqrt((d ** 2).sum()); rt = p['hall'][0] * 1.4
    lr = [y + 1.6 * fftconvolve(d / e, raum(rt, dauer, r, 3500))[:n] * np.abs(d).max() * 0.9 for _ in (0, 1)]
    return fertig(filt(np.stack(lr), None, 3600, 1), dauer, 1.5)
def schreibe(name, y):
    roh = (np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes(); os.makedirs(OUT, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1',
                    os.path.join(OUT, name + '.mp3')], input=roh, check=True)
if __name__ == '__main__':
    for art in sys.argv[1:] or ARTEN:
        r = np.random.default_rng(zlib.crc32(art.encode()))
        for i in (1, 2, 3): schreibe(f'{art}_{i}', nah(ARTEN[art], r))
        schreibe(art + '_fern', fern(ARTEN[art], r)); print(art)
