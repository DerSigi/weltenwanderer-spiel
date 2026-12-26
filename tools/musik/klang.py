"""Werkzeug für den Soundtrack: Noten → Orchesterklang (fluidsynth), gerechnete Synthesizer, Hall, Mischung, Lautheit.
Klangbibliothek: MuseScore_General (Lizenz MIT, Teile CC0), unter Ubuntu das Paket musescore-general-soundfont-lossless.
Zeiten in Vierteln (q), Tonhöhen als MIDI-Nummer (60 = c')."""
import hashlib, os, struct, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, resample_poly
SR, RAND = 48000, .1
SF = os.environ.get('SOUNDFONT', '/usr/share/sounds/sf2/MuseScore_General_Full.sf2')
LAGER = os.path.join(tempfile.gettempdir(), 'ww-musik'); os.makedirs(LAGER, exist_ok=True)

# ---------- MIDI ----------
def _zahl(n):
    b = [n & 127]; n >>= 7
    while n: b.append(n & 127 | 128); n >>= 7
    return bytes(b[::-1])
def midi(noten, programm, bpm, zug=None, bank=0, schlagzeug=False):
    """noten: [(Beginn q, Dauer q, Ton, Stärke 0..127)], zug: [(q, Ausdruck 0..127)]"""
    T, ch, ev = 960, 9 if schlagzeug else 0, []
    if not schlagzeug: ev += [(0, 0, bytes([0xB0, 0, bank])), (0, 0, bytes([0xB0, 32, 0]))]
    ev.append((0, 1, bytes([0xC0 | ch, programm])))
    for q, w in zug or []: ev.append((int(q * T), 1, bytes([0xB0 | ch, 11, int(max(1, min(127, w)))])))
    for q, d, t, v in noten:
        a = max(0, int(q * T)); ev += [(a, 3, bytes([0x90 | ch, int(t), int(max(1, min(127, v)))])), (max(a + 20, int((q + d) * T)), 2, bytes([0x80 | ch, int(t), 0]))]
    ev.sort(key=lambda e: (e[0], e[1])); aus, z = b'\0\xff\x51\x03' + struct.pack('>I', int(6e7 / bpm))[1:], 0
    for t, _, b in ev: aus += _zahl(t - z) + b; z = t
    aus += b'\0\xff\x2f\0'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, T) + b'MTrk' + struct.pack('>I', len(aus)) + aus
def spiele(m, laenge):
    """Eine Stimme abspielen, trocken. laenge in s."""
    k = os.path.join(LAGER, hashlib.sha1(m + SF.encode()).hexdigest())
    if not os.path.exists(k + '.f32'):
        open(k + '.mid', 'wb').write(m)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.4', '-r', str(SR), '-o', 'synth.dynamic-sample-loading=1', '-o', 'synth.polyphony=512', '-O', 'float', '-T', 'raw', '-F', k + '.tmp', SF, k + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.rename(k + '.tmp', k + '.f32')
    x = np.fromfile(k + '.f32', dtype='<f4').reshape(-1, 2).T; n = int(laenge * SR); y = np.zeros((2, n), np.float32); m = min(n, x.shape[1]); y[:, :m] = x[:, :m]
    return y

# ---------- Filter und Raum ----------
def tief(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x).astype(np.float32)
def hoch(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x).astype(np.float32)
def band(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x).astype(np.float32)
def fahrt(x, f):
    """Tiefpass, dessen Grenze sich bewegt (f je Abtastwert oder feste Stützen): Überblendung zwischen acht festen Filtern."""
    stufen = np.geomspace(120, 16000, 10); i = np.interp(np.log(np.clip(f, 120, 16000)), np.log(stufen), np.arange(10)); y = np.zeros_like(x)
    for k, s in enumerate(stufen):
        g = np.clip(1 - np.abs(i - k), 0, 1)
        if g.max() > 0: y += tief(x, s) * g
    return y.astype(np.float32)
_hall = {}
def hall(x, dauer=2.6, hell=5200, vor=.025):
    """Künstlicher Saal: zwei unabhängige Rauschfahnen, Höhen klingen schneller ab."""
    if (dauer, hell) not in _hall:
        r = np.random.default_rng(7); n = int(dauer * 1.25 * SR); t = np.arange(n) / SR; ir = []
        for _ in range(2):
            w = r.standard_normal(n); lo = tief(w, 700) * 10 ** (-3 * t / dauer); mi = band(w, 700, 2600) * 10 ** (-3 * t / (dauer * .8)); ho = hoch(w, 2600) * 10 ** (-3 * t / (dauer * .45)); h = lo * 1.1 + mi + ho * .6
            h[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR)); v = np.zeros(int(vor * SR)); h = tief(np.concatenate([v, h]), hell)
            for z in (.011, .017, .023, .031, .041): h[int(z * SR * (1 + .13 * _))] += .9 * abs(h).max()
            ir.append(h / np.sqrt((h ** 2).sum()))
        _hall[dauer, hell] = np.array(ir, np.float32)
    ir = _hall[dauer, hell]; m = x.mean(0) * .5
    return np.array([fftconvolve(x[c] * .75 + m, ir[c])[:x.shape[1]] for c in (0, 1)], np.float32)
def echo(x, zeit, rueck=.45, mal=5):
    """Echo, das zwischen links und rechts springt."""
    y = np.zeros_like(x); d = int(zeit * SR); q = tief(x, 3800)
    for i in range(1, mal + 1):
        if d * i >= x.shape[1]: break
        s = q[::-1] if i % 2 else q; y[:, d * i:] += s[:, :-d * i] * rueck ** i
    return y

# ---------- Lautheit (ITU-R BS.1770, vereinfacht) ----------
def lautheit(x, nurAktiv=True):
    y = hoch(x, 60); y = y + .58 * hoch(y, 1700); n = int(.4 * SR); e = []
    for i in range(0, max(1, y.shape[1] - n), n // 4): e.append((y[:, i:i + n] ** 2).mean(1).sum())
    e = np.array(e) + 1e-12; l = -.691 + 10 * np.log10(e); a = e[l > -60]
    if not len(a): return -70.
    g = -.691 + 10 * np.log10(a.mean()) - (10 if nurAktiv else 0); a = e[l > max(-60, g)]; return float(-.691 + 10 * np.log10(a.mean()))
def begrenze(x, spitze=.84):
    """Vorausschauender Begrenzer, dann nichts über spitze."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    n = int(.005 * SR) | 1; p = maximum_filter1d(np.abs(x).max(0), 2 * n + 1); g = np.minimum(1, spitze / np.maximum(p, 1e-9)); g = -maximum_filter1d(-g, int(.03 * SR)); g = uniform_filter1d(g, n)
    return np.clip(x * g, -spitze, spitze).astype(np.float32)

# ---------- Synthesizer ----------
hz = lambda t: 440 * 2 ** ((t - 69) / 12)
def _saege(f, n, ph=0.):  # bandbegrenzt genug: vierfach gerechnet und heruntergesetzt
    t = (np.arange(n * 2) / (2 * SR) * f + ph) % 1; dt = f / (2 * SR); y = 2 * t - 1
    a = t < dt; y[a] -= -(t[a] / dt - 1) ** 2; b = t > 1 - dt; y[b] -= ((t[b] - 1) / dt + 1) ** 2
    return resample_poly(y, 1, 2)[:n].astype(np.float32)
def huelle(n, an, ab, halt=1., weg=.05):
    y = np.full(n, halt, np.float32); a = min(n, int(an * SR)); y[:a] = np.linspace(0, 1, a, False); d = min(n - a, int(ab * SR))
    if d > 0: y[a:a + d] = halt + (1 - halt) * np.exp(-5 * np.linspace(0, 1, d))
    r = min(n, int(weg * SR)); y[-r:] *= np.linspace(1, 0, r); return y
def synth(noten, bpm, laenge, art='flaeche', seed=1):
    """noten wie bei midi(). Arten: flaeche (breite Sägezähne), puls (gezupft, gefiltert), bass, sub, leit (Leitstimme), glas (Glocken)."""
    r = np.random.default_rng(seed); N = int(laenge * SR); y = np.zeros((2, N + SR), np.float32); q = 60 / bpm
    for a, d, t, v in noten:
        i = int(a * q * SR); 
        if i >= N: continue
        f, g = hz(t), (v / 100) ** 1.5; zus = {'flaeche': 1.2, 'puls': .12, 'bass': .06, 'sub': .06, 'leit': .25, 'glas': 1.8}[art]; n = min(int((d * q + zus) * SR), N + SR - i); z = np.arange(n) / SR
        if art == 'flaeche':
            s = np.zeros((2, n), np.float32)
            for k, c in enumerate((-11, -6, -2, 3, 7, 12)): s[k % 2] += _saege(f * 2 ** (c / 1200), n, r.random()); s[(k + 1) % 2] += .25 * s[k % 2]
            s *= huelle(n, min(.9, d * q * .4), .1, 1, zus) * .16
        elif art == 'puls':
            w = _saege(f * 1.003, n, r.random()) + _saege(f * .997, n, r.random()) + .5 * np.sign(np.sin(np.pi * f * z)).astype(np.float32); hell = 400 + 5200 * g; b = tief(w, min(hell, 9000)); c = tief(w, 500); e = np.exp(-z * 16); s = (b * e + c * (1 - e) * np.exp(-z * 5)) * huelle(n, .002, .1, 1, .05) * .3; p = .5 + .35 * (1 if t % 2 else -1); s = np.array([s * (1 - p), s * p])
        elif art == 'bass':
            w = _saege(f, n) + _saege(f * 1.006, n, .3) + .8 * np.sin(np.pi * 2 * f * z); e = np.exp(-z * 7); s = (tief(w, 900) * e + tief(w, 260) * (1 - e)) * huelle(n, .004, .1, 1, .04) * .4; s = np.array([s, s])
        elif art == 'sub': s = np.tanh(1.6 * np.sin(2 * np.pi * f * z)) * huelle(n, .01, .2, 1, .06) * .6; s = np.array([s, s])
        elif art == 'leit':
            vib = np.cumsum(f * 2 ** (np.clip(z - .25, 0, .4) * 2.2 * .12 * np.sin(2 * np.pi * 5.3 * z) / 12)) / SR; w = np.zeros((2, n), np.float32)
            for k, c in enumerate((-.007, 0, .007)): h = 2 * ((vib * (1 + c) + r.random()) % 1) - 1; w[0] += h * (1 - k * .4); w[1] += h * (.2 + k * .4)
            s = tief(w, 3200, 4) * huelle(n, .02, .3, .8, .25) * .22
        else:
            s = np.zeros((2, n), np.float32)
            for m, (h, st) in enumerate(((1, 1), (2.01, .5), (2.76, .35), (5.4, .2), (8.9, .08))):
                w = np.sin(2 * np.pi * f * h * z + r.random() * 6) * np.exp(-z * (1.6 + 1.5 * m)) * st; s[m % 2] += w; s[1 - m % 2] += .5 * w
            s *= .25
        y[:, i:i + n] += (s * g).astype(np.float32)
    return y[:, :N]
def pauke(noten, bpm, laenge, art='kick'):
    """Gerechnete Schläge: noten [(q, Stärke)]. kick, boom (tiefer Einschlag), hat, klatsch, metall, herz."""
    r = np.random.default_rng(3); N = int(laenge * SR); y = np.zeros((2, N + 6 * SR), np.float32)
    for a, v in noten:
        i = int(a * 60 / bpm * SR); 
        if i >= N: continue
        g = v / 100; n = int({'kick': .4, 'boom': 4.5, 'hat': .09, 'klatsch': .35, 'metall': 1.6, 'herz': .5}[art] * SR); z = np.arange(n) / SR; w = r.standard_normal((2, n))
        if art == 'kick': s = np.sin(2 * np.pi * (46 * z + 95 / 34 * (1 - np.exp(-34 * z)))) * np.exp(-z * 9); s = np.array([s, s]) + band(w, 1500, 6000) * np.exp(-z * 260) * .25
        elif art == 'boom': s = np.sin(2 * np.pi * (31 * z + 70 / 9 * (1 - np.exp(-9 * z)))) * np.exp(-z * 1.5); s = np.tanh(1.8 * np.array([s, s])) * .8 + tief(w, 420) * np.exp(-z * 4) * 2 + tief(w, 2600) * np.exp(-z * 12) * .5
        elif art == 'hat': s = hoch(w, 7000) * np.exp(-z * 55) * .5
        elif art == 'klatsch': s = band(w, 900, 5200) * (np.exp(-z * 18) + .5 * np.exp(-((z - .018) * 300) ** 2)) * .9
        elif art == 'metall':
            s = sum(np.sin(2 * np.pi * f * z + p) * np.exp(-z * d) for f, p, d in ((211, 0, 4), (547, 1, 5), (893, 2, 7), (1430, 3, 6), (2317, 4, 9), (3391, 5, 12))); s = np.array([s, np.roll(s, 90)]) * .25 + hoch(w, 2000) * np.exp(-z * 60) * .5
        else: s = np.sin(2 * np.pi * (41 * z + 25 / 30 * (1 - np.exp(-30 * z)))) * np.exp(-z * 13); s = np.array([s, s])
        s[:, -200:] *= np.linspace(1, 0, 200); y[:, i:i + n] += (s * g).astype(np.float32)
    return y[:, :N]
def aufzug(von, bis, bpm, laenge, art='rausch'):
    """Anlauf auf einen Einschlag: steigendes Rauschen, glitzernde Töne (portal) oder rückwärts laufendes Becken."""
    r = np.random.default_rng(11); N = int(laenge * SR); a, b = int(von * 60 / bpm * SR), min(N, int(bis * 60 / bpm * SR)); n = b - a; y = np.zeros((2, N), np.float32); u = np.linspace(0, 1, n); w = r.standard_normal((2, n)).astype(np.float32)
    if art == 'rausch': s = fahrt(w, 200 * 60 ** u) * u ** 2.2 * .5
    elif art == 'becken': s = hoch(w, 3500) * u ** 4 * .5
    else:
        s = np.zeros((2, n), np.float32)
        for k in range(26):
            p = r.random() * .9; i = int(p * n); m = min(n - i, int(.9 * SR)); z = np.arange(m) / SR; f = hz(r.choice([74, 77, 81, 86, 89, 93, 98])); c = r.random(); t = np.sin(2 * np.pi * f * z) * np.exp(-z * 5) * np.minimum(1, z * 60) * (.15 + p) * .22; s[0, i:i + m] += t * c; s[1, i:i + m] += t * (1 - c)
        s += fahrt(w, 300 + 5000 * u) * (.02 + .12 * u ** 2)
    e = min(n, int(.02 * SR)); s[:, -e:] *= np.linspace(1, 0, e); y[:, a:b] = s; return y

# ---------- Stück ----------
class Stueck:
    """Spuren sammeln, dann mischen. laut = Zielpegel der Spur in LU gegenüber dem Bezug, damit das Verhältnis der Instrumente ohne Nachhören stimmt."""
    def __init__(self, bpm=96, sekunden=30, hall_s=2.6, seed=1): self.bpm, self.sek, self.hs, self.spuren, self.r = bpm, sekunden, hall_s, [], np.random.default_rng(seed)
    def _mensch(self, noten, streu): return [(max(0, a + self.r.normal(0, streu)), d, t, v + self.r.normal(0, 4)) for a, d, t, v in noten] if streu else noten
    def orch(self, noten, prog, laut=0, pan=0, raum=.35, bank=0, zug=None, trommel=False, eq=None, streu=.008, spitze=False):
        if noten: self.spuren.append(dict(m=midi(self._mensch(noten, streu), prog, self.bpm, zug, bank, trommel), laut=laut, pan=pan, raum=raum, eq=eq, spitze=spitze or trommel))
    def roh(self, y, laut=0, pan=0, raum=.2, spitze=False, eq=None, duck=None, echo=None): self.spuren.append(dict(y=y, laut=laut, pan=pan, raum=raum, spitze=spitze, eq=eq, duck=duck, echo=echo))
    def synth(self, noten, art, laut=0, raum=.2, eq=None, duck=None, echo=None, pan=0):
        if noten: self.roh(synth(noten, self.bpm, self.sek, art), laut, pan, raum, eq=eq, duck=duck, echo=echo)
    def pauke(self, noten, art, laut=0, raum=.15):
        if noten: self.roh(pauke(noten, self.bpm, self.sek, art), laut, raum=raum, spitze=True)
    def aufzug(self, von, bis, art='rausch', laut=-6, raum=.4): self.roh(aufzug(von, bis, self.bpm, self.sek, art), laut, raum=raum, spitze=True)
    def mische(self, ziel=-16, schleife=None, ende=None, verlauf=None):
        """ziel: LUFS. verlauf: [(q, dB)] Lautstärke über das Stück. schleife: Länge in s, der Nachklang läuft vorn wieder hinein. ende: Ausblenden über s."""
        with ThreadPoolExecutor(4) as p: ys = list(p.map(lambda s: s['y'] if 'y' in s else spiele(s['m'], self.sek), self.spuren))
        N = int(self.sek * SR); trocken, nass = np.zeros((2, N), np.float32), np.zeros((2, N), np.float32)
        for s, y in zip(self.spuren, ys):
            if s['eq']: y = s['eq'](y)
            pegel = 20 * np.log10(np.percentile(np.abs(y).max(0), 99.9) + 1e-9) - (-9) if s['spitze'] else lautheit(y) - (-23)  # Bezug: Schläge −9 dBFS Spitze, Töne −23 LUFS
            y = y * 10 ** ((s['laut'] - pegel) / 20)
            if s.get('echo'): y = y + echo(y, s['echo'] * 60 / self.bpm)
            if s.get('duck'):
                g = np.ones(N, np.float32); w = int(.32 * SR)
                for q in s['duck']: i = int(q * 60 / self.bpm * SR); m = max(0, min(w, N - i)); g[i:i + m] = np.minimum(g[i:i + m], (.3 + .7 * np.linspace(0, 1, w) ** 1.5)[:m])
                y = y * g
            if s['pan']: th = (s['pan'] + 1) * np.pi / 4; mono = y.mean(0); y = np.array([y[0] * .4 + mono * .6, y[1] * .4 + mono * .6]) * np.array([[np.cos(th)], [np.sin(th)]]) * 1.41
            trocken += y; nass += y * s['raum']
        x = trocken + hoch(hall(nass, self.hs), 140); self.spuren_y = ys
        x = x + .5 * hoch(x, 3200, 1) - .22 * band(x, 180, 380, 1)  # etwas mehr Glanz, weniger Mulm
        if verlauf: x = x * 10 ** (np.interp(np.arange(N) / SR * self.bpm / 60, *zip(*verlauf)) / 20).astype(np.float32)
        x = hoch(x, 28)
        if schleife:  # RAND Überhang vorn und hinten, damit Ränder der Datei nicht hörbar werden (musik.js: loopStart = RAND)
            n = int(round(schleife * SR)); rest = x[:, n:]; x = x[:, :n].copy(); m = min(n, rest.shape[1]); x[:, :m] += rest[:, :m]; r = int(RAND * SR); v = SR; x = np.concatenate([x[:, -v:], x, x[:, :v]], 1)
        x = x * 10 ** ((ziel - lautheit(x)) / 20); x = np.tanh(x * .9) / .9 if np.abs(x).max() > 1.6 else x
        x = begrenze(x); x = begrenze(x * 10 ** (min(3, ziel - lautheit(x)) / 20))
        if schleife: x = x[:, v - r:v + n + r]
        if ende: n = int(ende * SR); x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
        return x
def schreibe(x, pfad, kbit=80):
    """Als Opus, je nach Endung auch MP3 oder WAV."""
    a = {'.opus': ['-c:a', 'libopus', '-b:a', f'{kbit}k', '-vbr', 'constrained', '-application', 'audio'], '.mp3': ['-c:a', 'libmp3lame', '-b:a', f'{kbit}k'], '.wav': ['-c:a', 'pcm_s16le']}[os.path.splitext(pfad)[1]]
    x = np.atleast_2d(x); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(len(x)), '-i', '-', '-map_metadata', '-1', *a, pfad], input=x.T.astype('<f4').tobytes(), check=True)
