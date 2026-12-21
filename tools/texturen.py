#!/usr/bin/env python3
"""Erzeugt die kachelbaren PBR-Texturen des Spiels (eigene, prozedurale Bilder, keine fremden Vorlagen).
Aufruf: python3 tools/texturen.py [name …]   → texturen/<name>_c.webp (Farbe) und <name>_n.webp (Normale xy + Rauheit)
Braucht numpy, scipy, Pillow. Die Dateien werden von build.mjs in das Spiel eingebettet.
Reihenfolge und Bedeutung der Ebenen: src/render/texturen.js"""
import sys, os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
N = 1024
OUT = os.path.join(os.path.dirname(__file__), '..', 'texturen')
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)

def noise(seed, beta=2.0, lo=1, hi=N, sx=1.0, sy=1.0):
    """Spektrales, nahtlos kachelbares Rauschen: Amplitude ~ f^-beta/2, 0..1 normiert (Mittel 0,5)."""
    r = np.random.default_rng(seed)
    fx, fy = np.fft.rfftfreq(N) * N, np.fft.fftfreq(N)[:, None] * N
    f = np.hypot(fx * sx, fy * sy); f[0, 0] = 1
    a = f ** (-beta / 2) * (f >= lo) * np.exp(-(f / hi) ** 2)
    a[0, 0] = 0
    n = np.fft.irfft2(a * np.exp(2j * np.pi * r.random(a.shape)), s=(N, N))
    return np.clip(0.5 + n / (n.std() * 6), 0, 1).astype(np.float32)
def blur(a, s): return gaussian_filter(a, s, mode='wrap')
def warp(a, dx, dy): return map_coordinates(a, [yy + dy, xx + dx], order=1, mode='grid-wrap')
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cells(seed, n, jx=0, jy=0):
    """Voronoi: Abstand zum nächsten und zweitnächsten Punkt (in Pixeln) und Zellnummer."""
    r = np.random.default_rng(seed); p = r.random((n, 2)) * N
    d, i = cKDTree(p, boxsize=N).query(np.stack([(yy + jy) % N, (xx + jx) % N], -1).reshape(-1, 2), k=2, workers=1)
    return d[:, 0].reshape(N, N).astype(np.float32), d[:, 1].reshape(N, N).astype(np.float32), i[:, 0].reshape(N, N)
def col(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
def ramp(t, *stops):
    """Farbverlauf über t: ramp(t, (0,'332211'), (1,'aabbcc'))"""
    ks = [s[0] for s in stops]; cs = np.array([col(s[1]) for s in stops])
    return np.stack([np.interp(t, ks, cs[:, c]) for c in range(3)], -1).astype(np.float32)
def mix(a, b, t): return a + (b - a) * t[..., None]
def stamp(h, c, shapes):
    """Steine/Blätter übereinander legen. shapes: Liste (cx, cy, Funktion → (Maske, Höhe, Farbe))"""
    for cx, cy, R, fn in shapes:
        R = int(R) + 2; ys = np.arange(int(cy) - R, int(cy) + R + 1); xs = np.arange(int(cx) - R, int(cx) + R + 1)
        v, u = np.meshgrid(ys - cy, xs - cx, indexing='ij'); m, hh, cc = fn(u, v)
        ix = np.ix_(ys % N, xs % N); m = np.clip(m, 0, 1)
        h[ix] = h[ix] * (1 - m) + (hh + h[ix] * 0.25) * m
        c[ix] = c[ix] * (1 - m[..., None]) + cc * m[..., None]
def save(name, c, h, rough, strength):
    """h = Höhe in Pixeln, strength = Verstärkung der Normalen; Vertiefungen werden in der Farbe leicht verschattet."""
    ao = np.clip(1 + (h - blur(h, 6)) * 0.05 * strength + (h - blur(h, 24)) * 0.02 * strength, 0.45, 1.25)
    c = np.clip(c * ao[..., None], 0, 1)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * strength
    l = np.sqrt(dx * dx + dy * dy + 1)
    n = np.stack([-dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, np.clip(rough, 0.03, 1)], -1)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    im(c).save(f'{OUT}/{name}_c.webp', quality=60, method=6); im(n).save(f'{OUT}/{name}_n.webp', quality=42, method=6)

def pebbles(seed, h, c, count, rmin, rmax, tones):
    r = np.random.default_rng(seed); L = []; grain = noise(seed + 5, 1.2)
    for _ in range(count):
        R = rmin + (rmax - rmin) * r.random() ** 3; a, e, ph = r.random() * 6.3, 0.6 + 0.4 * r.random(), r.random(4) * 6.3
        t = col(tones[r.integers(len(tones))]) * (0.75 + 0.5 * r.random())
        def fn(u, v, R=R, a=a, e=e, ph=ph, t=t):
            x, y = u * np.cos(a) + v * np.sin(a), (v * np.cos(a) - u * np.sin(a)) / e; th = np.arctan2(y, x)
            d = np.hypot(x, y) / (R * (1 + 0.12 * np.sin(2 * th + ph[0]) + 0.08 * np.sin(3 * th + ph[1]) + 0.04 * np.sin(5 * th + ph[2])))
            g = grain[(np.abs(u).astype(int) * 3 + int(ph[3] * 90)) % N, (np.abs(v).astype(int) * 3) % N]
            return ss(1.0, 0.86, d), np.sqrt(np.clip(1 - d * d, 0, 1)) * R * 0.5 + 1, t * (0.86 + 0.28 * g)[..., None] * (1.05 - 0.3 * np.clip(d, 0, 1))[..., None]
        L.append((r.random() * N, r.random() * N, R * 1.3, fn))
    L.sort(key=lambda s: s[2]); stamp(h, c, L)

def gras():
    base = noise(1, 2.0); h = base * 6; c = ramp(noise(2, 1.4), (0, '1d1810'), (.5, '342b1b'), (1, '4d4229'))
    r = np.random.default_rng(3); macro = noise(4, 2.2, 1, 20)
    # Halme: viele dünne, gebogene Striche von dunkel (unten) nach hell (oben)
    for layer, n in enumerate((12000, 15000, 13000)):
        x, y = r.random(n) * N, r.random(n) * N; a = r.random(n) * 6.283; bend = (r.random(n) - .5) * 1.6; ln = 16 + r.random(n) * 34; w = 1.1 + r.random(n) * 1.3
        dry = r.random(n) < 0.2 + 0.3 * macro[y.astype(int), x.astype(int)]
        green = np.stack([col(k) for k in ('3b4a1e', '4a5a26', '56652d', '2f3d1a', '66703a')])[r.integers(5, size=n)]
        straw = np.stack([col(k) for k in ('8a7d4c', '7a6b3e', '9b8f60')])[r.integers(3, size=n)]
        cc = np.where(dry[:, None], straw, green) * (0.6 + 0.2 * layer + 0.3 * r.random(n))[:, None]
        for s in np.linspace(0, 1, 46):
            px = x + np.cos(a + bend * s) * ln * s; py = y + np.sin(a + bend * s) * ln * s
            wd = w * (1 - s * 0.8); k = (0.45 + 0.75 * s)[None, None] if np.ndim(s) else 0.45 + 0.75 * s
            for o in (-0.5, 0.5):
                ix = (np.round(px - np.sin(a) * wd * o).astype(int) % N); iy = (np.round(py + np.cos(a) * wd * o).astype(int) % N)
                c[iy, ix] = cc * k * (1.1 if o > 0 else 0.9); h[iy, ix] = 6 + layer * 4 + 6 * np.sin(s * 2.4)
    c = gaussian_filter(c, (.55, .55, 0), mode='wrap'); h = blur(h, .8)
    save('gras', c, h, 0.86 - 0.12 * noise(5, 1.5), 0.42)
def erde():
    h = noise(11, 2.3) * 26 + noise(12, 1.3, 16) * 11; t = noise(13, 1.9)
    c = ramp(t, (0, '3a3227'), (.45, '51473a'), (.7, '62574a'), (1, '736859')) * (0.86 + 0.28 * noise(14, .7))[..., None]
    pebbles(15, h, c, 1500, 1.5, 9, ('5f574c', '6e6558', '51493f', '7a7062', '645a4c'))
    save('erde', c, h, 0.9 - 0.2 * noise(16, 2) - 0.08 * t, 0.5)
def fels():
    w1, w2 = noise(21, 2.6, 1, 60) - .5, noise(22, 2.6, 1, 60) - .5
    f1 = np.zeros((N, N), np.float32)
    for i, (n, amp) in enumerate(((14, 1), (60, .5), (260, .24))):  # gebrochene Flächen in drei Größen
        a, b, k = cells(23 + i, n, w1 * 260, w2 * 260); r = np.random.default_rng(30 + i); g = r.random((n, 3)) - .5
        f1 += amp * (g[k, 0] * 60 + (g[k, 1] * w1 + g[k, 2] * w2) * 160 - 26 * ss(9 * amp + 2, 0, b - a))
    layers = np.sin((yy / N * 14 + w1 * 5) * 2 * np.pi); h = f1 * .8 + layers * 4 + noise(26, 1.7, 8) * 34
    t = np.clip(.5 + (h - blur(h, 40)) * .012 + (noise(27, 2) - .5) * .9, 0, 1)
    c = ramp(t, (0, '34322f'), (.4, '5c5852'), (.7, '7d776d'), (1, '9c968a')) * (.85 + .3 * noise(28, .9))[..., None]
    c = mix(c, c * np.array([1.12, .95, .78]), ss(.5, .75, noise(29, 2.2)) * .7)
    lich = ss(.62, .7, noise(31, 1.7, 6)) * ss(.45, .6, noise(32, 2.2, 1, 12)); c = mix(c, ramp(noise(33, 1), (0, '6a6c4c'), (1, '9b9c7c')), lich * .7)
    save('fels', c, h, .86 - .2 * noise(34, 1.6) + .1 * lich, .3)
def sand():
    rip = np.sin((yy / N * 22 + (noise(41, 2.8, 1, 14) - .5) * 9) * 2 * np.pi); h = rip * 3.5 + noise(42, 2.2) * 14 + noise(43, .2) * 3.2
    c = ramp(noise(44, 1.8), (0, '9a8a6a'), (.5, 'b5a480'), (1, 'cbbc99')) * (.82 + .36 * noise(45, .1))[..., None]
    pebbles(46, h, c, 420, 1.5, 9, ('8a8070', 'd8cfb8', '6f665a', 'b8a890')); save('sand', c, h, .92 - .1 * noise(47, 2), .5)
def schnee():
    h = noise(51, 2.8) * 40 + noise(52, .8, 30) * 3; c = ramp(noise(53, 2), (0, 'ccd6e2'), (1, 'f4f6f9'))
    save('schnee', c, h, .62 - .3 * ss(.7, .9, noise(54, .2)), .4)
def putz():
    trowel = noise(61, 2.1, 2, 140, 1, 2.2); h = trowel * 14 + noise(62, .9, 12) * 5
    a, b, _ = cells(63, 26, (noise(64, 2.4) - .5) * 220, (noise(65, 2.4) - .5) * 220); crack = ss(1.6, 0, b - a) * ss(.52, .66, noise(66, 2.4, 1, 10))
    c = ramp(noise(67, 2.2), (0, 'b9b0a0'), (.5, 'cfc7b8'), (1, 'ddd6c9')); c *= (.93 + .14 * noise(68, .8))[..., None]
    streak = noise(69, 2, 2, 90, 1, .07); c = mix(c, c * np.array([.72, .68, .6]), ss(.55, .8, streak) * .55)
    chip = ss(.7, .73, noise(70, 1.9, 3)); c = mix(c, ramp(noise(71, 1), (0, '6e5f52'), (1, '93806e')), chip); h -= chip * 9 + crack * 9; c *= (1 - .55 * crack)[..., None]
    save('putz', c, h, .93 - .1 * noise(72, 2), .45)
def holz():
    # Maserung längs der Y-Achse: Jahresringe als verzogene Streifen, Astlöcher, Risse
    w = (noise(81, 2.6, 1, 12, 1, 3.5) - .5) * 260; dx = np.zeros((N, N), np.float32); r = np.random.default_rng(82); knots = np.zeros((N, N), np.float32)
    for _ in range(5):
        cx, cy, R = r.random() * N, r.random() * N, 12 + 20 * r.random(); u, v = (xx - cx + N / 2) % N - N / 2, (yy - cy + N / 2) % N - N / 2; d = np.hypot(u, v * .55)
        dx += np.sign(u) * R * 1.6 * np.exp(-(d / (R * 2.2)) ** 2); knots = np.maximum(knots, np.exp(-(d / (R * .8)) ** 4))
    rings = np.sin((xx + w + dx) / N * 2 * np.pi * 26); fine = noise(83, 1.2, 20, N, .35, 9)
    crack = ss(.76, .84, noise(84, 1.5, 8, 500, .55, 16)); h = rings * 2.6 + fine * 9 - crack * 9 - knots * 4
    t = np.clip(.5 + rings * .17 + (fine - .5) * .9, 0, 1); c = ramp(t, (0, '4b3a2b'), (.5, '7a6350'), (1, 'a08a72'))
    c = mix(c, c * .42, knots * .8); c *= (1 - .6 * crack)[..., None]; c = mix(c, np.full_like(c, .5) * c.mean((0, 1)) / .42, ss(.5, .8, noise(85, 2.2, 1, 30)) * .45)
    save('holz', c, h, .84 - .22 * t + .08 * crack, .5)
def stein():
    h = noise(91, 2.2) * 34 + noise(92, 1, 14) * 13; pit = ss(.68, .8, noise(93, 1.2, 14)); h -= pit * 9
    c = ramp(noise(94, 1.8), (0, '716a60'), (.5, '938b7e'), (1, 'b0a898')) * (.84 + .32 * noise(95, .7))[..., None]
    c = mix(c, c * np.array([.6, .62, .5]), ss(.55, .75, noise(96, 2.3)) * .6); c *= (1 - .3 * pit)[..., None]
    save('stein', c, h, .9 - .16 * noise(97, 1.8), .38)
def ziegel():
    h = noise(101, 2) * 14 + noise(102, .7, 20) * 5; c = ramp(noise(103, 1.9), (0, '6b6460'), (.5, '8f8782'), (1, 'b2aaa4')) * (.85 + .3 * noise(104, .8))[..., None]
    lich = ss(.6, .68, noise(105, 1.5, 6)); c = mix(c, ramp(noise(106, 1), (0, '6f7358'), (1, 'a8a88e')), lich * .75); h += lich * 5
    soot = ss(.5, .85, noise(107, 2, 1, 60, 1, .3)); c *= (1 - .45 * soot)[..., None]; save('ziegel', c, h, .8 - .2 * noise(108, 1.5) + .1 * lich, .5)
def metall():
    brush = noise(111, .8, 6, N, .25, 5); h = noise(112, 2, 4) * 3 + brush * 1.6; r = np.random.default_rng(113); sc = np.zeros((N, N), np.float32)
    for _ in range(520):
        x, y, a, ln = r.random() * N, r.random() * N, r.normal(0, .5) + (1.57 if r.random() < .4 else 0), 10 + 120 * r.random() ** 3; s = np.arange(0, ln, .5)
        sc[(y + np.sin(a) * s).astype(int) % N, (x + np.cos(a) * s).astype(int) % N] = .3 + .7 * r.random()
    sc = blur(sc, .5); smudge = noise(114, 2.2, 1, 50); c = ramp(np.clip(.5 + (brush - .5) * .6 + (smudge - .5) * .7 + sc * .5, 0, 1), (0, '8a8a8a'), (.5, 'a8a8a8'), (1, 'd0d0d0'))
    save('metall', c, h - sc * 3, .42 + .5 * (smudge - .5) + .24 * (brush - .5) - .1 * sc, .35)
def stoff():
    k = 2 * np.pi / 8; wv = ((xx // 8 + yy // 8) % 2); warpT, weft = np.abs(np.sin(xx * k / 2)), np.abs(np.sin(yy * k / 2))
    h = np.where(wv == 0, warpT * (.6 + .4 * np.cos(yy * k / 2) ** 2), weft * (.6 + .4 * np.cos(xx * k / 2) ** 2)) * 3.4 + noise(121, 2.6, 1, 40) * 26
    c = ramp(np.clip(h / 3.4 * .1 + noise(122, .3) * .4 + noise(123, 2.2) * .5, 0, 1), (0, '6e6e6e'), (.5, '969696'), (1, 'bcbcbc')); save('stoff', c, h, .95 - .08 * noise(124, 2), .55)
def polymer():
    r = np.random.default_rng(131); d, d2, _ = cells(132, 14000); h = np.sqrt(np.clip(1 - (d / 5.2) ** 2, 0, 1)) * 2.2; s = noise(133, 2.2, 2, 80)
    c = ramp(np.clip(noise(134, .5) * .4 + s * .6, 0, 1), (0, '838383'), (.5, '969696'), (1, 'b0b0b0')); save('polymer', c, h, .6 + .26 * (s - .5) - .05 * h, .5)
def leder():
    a, b, k = cells(141, 5200, (noise(142, 2) - .5) * 40, (noise(143, 2) - .5) * 40); e = ss(0, 5, b - a); h = e * 3.4 + noise(144, 2.4) * 22
    c = ramp(np.clip(e * .35 + noise(145, 2) * .75, 0, 1), (0, '606060'), (.5, '8e8e8e'), (1, 'b8b8b8')); save('leder', c, h, .62 - .18 * e + .3 * (noise(146, 2) - .5), .5)
def rinde():
    w = (noise(151, 2.4, 1, 24) - .5); a, b, k = cells(152, 210, w * 120, 0); a, b, k = cells(153, 330, w * 160 + (xx * 2.0) % N - xx, (yy * .5) % N * 0)
    rid = noise(154, 1.7, 5, 260, .5, 3.2); f = 1 - np.abs(rid * 2 - 1) * 2.4; f = np.clip(f, -1, 1); h = -f * 22 + noise(155, 1.4, 12) * 16
    t = np.clip(.5 - f * .35 + (noise(156, 1.4) - .5) * .8, 0, 1); c = ramp(t, (0, '241d17'), (.5, '54473a'), (1, '86786a')); c = mix(c, ramp(noise(157, 1), (0, '4d5433'), (1, '7d835c')), ss(.6, .72, noise(158, 2, 3)) * .6)
    save('rinde', c, h, .92 - .1 * t, .42)
def beton():
    h = noise(161, 2.2) * 10 + noise(162, .8, 24) * 3; r = np.random.default_rng(163); pit = np.zeros((N, N), np.float32)
    for _ in range(300): x, y, R = r.random() * N, r.random() * N, 1.5 + 4 * r.random() ** 2; pit = np.maximum(pit, ss(R, R * .6, np.hypot((xx - x + N / 2) % N - N / 2, (yy - y + N / 2) % N - N / 2)))
    c = ramp(noise(164, 2), (0, '77746e'), (.5, '918e87'), (1, 'aaa79f')) * (.9 + .2 * noise(165, .6))[..., None]; c = mix(c, c * .7, ss(.55, .8, noise(166, 2, 1, 80, 1, .1)) * .6); c *= (1 - .5 * pit)[..., None]
    save('beton', c, h - pit * 6, .86 - .2 * noise(167, 2), .4)
def haut():
    a, b, k = cells(171, 9000); h = ss(0, 4, b - a) * 1.5 + noise(172, 2) * 6; c = ramp(np.clip(noise(173, 1.8) + .1 * ss(0, 4, b - a), 0, 1), (0, '9c8a84'), (.5, 'aa9c97'), (1, 'b8b0ac')); save('haut', c, h, .56 + .3 * (noise(174, 1.6) - .5), .4)

def leaf(draw_n, seed, tones, needle=False):
    """Blätterbüschel mit Transparenz: Zweig mit einzelnen, geäderten Blättern."""
    S = 512; q = np.zeros((S, S, 4), np.float32); r = np.random.default_rng(seed); Y, X = np.mgrid[0:S, 0:S].astype(np.float32)
    def put(px, py, a, L, W, tone, z):
        R = int(L) + 3; x0, x1, y0, y1 = max(0, int(px) - R), min(S, int(px) + R), max(0, int(py) - R), min(S, int(py) + R)
        if x0 >= x1 or y0 >= y1: return
        u, v = X[y0:y1, x0:x1] - px, Y[y0:y1, x0:x1] - py; s, t = (u * np.cos(a) + v * np.sin(a)) / L, (v * np.cos(a) - u * np.sin(a))
        if needle: prof = W * np.clip(np.minimum(s * 12, (1 - s) * 5), 0, 1)
        else: prof = W * np.sqrt(np.clip(np.sin(np.clip(s, 0, 1) ** .8 * np.pi), 0, 1)) * (1 + .14 * np.sin(s * 26))
        m = np.clip(prof - np.abs(t) + .5, 0, 1) * ((s > 0) & (s < 1)); rib = np.exp(-(t / 1.2) ** 2) if not needle else 0
        vein = .06 * np.sin((s * 9 - np.abs(t) / max(W, 1) * 1.5) * 6.28) if not needle else 0
        c = tone * (.8 + .3 * s + .22 * rib + vein + .16 * np.sign(t) * .5)[..., None]; k = q[y0:y1, x0:x1]
        k[..., :3] = k[..., :3] * (1 - m[..., None]) + c * m[..., None]; k[..., 3] = np.maximum(k[..., 3], m)
    def twig(x, y, a, L, w, depth):
        n = int(L / 3)
        for i in range(n):
            s = i / n; x += np.cos(a) * 3; y += np.sin(a) * 3; a += r.normal(0, .035); put(x, y, a, 5, w * (1 - s * .6), col('3a2d20'), 0) if not needle else put(x, y, a, 5, w, col('4a3524'), 0)
            if needle:
                for sd in (-1, 1): put(x, y, a + sd * (.75 + r.random() * .35), 34 + 20 * r.random(), 1.5, col(tones[r.integers(len(tones))]) * (.6 + .6 * r.random()), 0)
            elif i % 3 == 0 and i > 1: sd = 1 if r.random() < .5 else -1; put(x, y, a + sd * (.5 + r.random() * .9), draw_n[0] * (.7 + .5 * r.random()), draw_n[1] * (.8 + .4 * r.random()), col(tones[r.integers(len(tones))]) * (.55 + .7 * r.random()), 0)
            if depth and i % (7 if needle else 8) == 5: twig(x, y, a + r.choice([-1, 1]) * (.5 + .5 * r.random()), L * .5 * (1 - s * .5), w * .6, depth - 1)
    for k in range(3 if needle else 7): twig(S * .5, S * .5, k * 6.283 / (3 if needle else 7) + r.random() * .5, S * .42, 2.4, 1 if needle else 2)
    # Farbe unter die Transparenz ausbluten lassen (keine dunklen Säume in den Mipmaps)
    a = q[..., 3:]; b = q[..., :3] * a
    for s in (2, 6, 20, 60): bb, aa = gaussian_filter(b, (s, s, 0)), gaussian_filter(a, (s, s, 0)); q[..., :3] = np.where(q[..., 3:] > .5, q[..., :3], np.where(aa > .02, bb / np.maximum(aa, 1e-4), q[..., :3]))
    return q
def laub():
    # Atlas 2×2: Eiche, Birke, Kiefer, Busch
    A = [leaf((30, 9), 201, ('4c5a26', '5d6b2e', '3e4d20', '6f7a3a')), leaf((22, 8), 202, ('6d7a34', '7e8a40', '5c6a2c', '95984e')), leaf(None, 203, ('2c3d22', '3a4c2a', '243319', '4a5a34'), True), leaf((26, 10), 204, ('46552a', '57663a', '38461f', '6a744a'))]
    im = np.concatenate([np.concatenate(A[:2], 1), np.concatenate(A[2:], 1)], 0)
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/laub.webp', quality=66, method=6, exact=True)

ALLE = [gras, erde, fels, sand, schnee, putz, holz, stein, ziegel, metall, stoff, polymer, leder, rinde, beton, haut, laub]
def run(n): next(f for f in ALLE if f.__name__ == n)(); return n
if __name__ == '__main__':
    names = sys.argv[1:] or [f.__name__ for f in ALLE]
    with ProcessPoolExecutor(4) as ex:
        for n in ex.map(run, names): print(n, flush=True)
