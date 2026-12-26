"""Kurze Stücke (Portal, Sieg, Niederlage, Stufenaufstieg), die letzten 30 Sekunden und die Zombie-Musik in vier Schichten."""
from klang import *; from noten import *
BPM = 93.75
def kopfmotiv(M): return M['kurz'][0] if M is not WANDERER else [(A, 2), (A, 1), (A, 1)]
def portal(M):
    """3,2 s Anlauf, dann der Sprung hindurch."""
    s = Stueck(BPM, 6.5); s.aufzug(0, 5, 'portal', -4); s.aufzug(1, 5, 'rausch', -5); s.aufzug(3, 5, 'becken', -8); s.pauke([(5, 105)], 'boom', 2, .4)
    s.synth([(0, 5, 38, 70), (0, 5, 45, 70), (0, 5, 57, 60), (0, 5, 62, 50)], 'flaeche', -3, .4, eq=lambda y: fahrt(y, np.interp(np.arange(y.shape[1]) / SR, [0, 3.2], [180, 5200])))
    q = 1; m = []
    for t, l in kopfmotiv(M): m.append((q, l * 1.1, t, 74 + 6 * q)); q += l
    s.orch(m, 60, -2, raum=.6); s.orch([(a, b, t + 12, v) for a, b, t, v in m], 8, -3, raum=.7); s.synth([(5 + k * .12, 1, t, 80 - 6 * k) for k, t in enumerate((86, 81, 78, 74, 69, 66, 62))], 'glas', -3, .8); s.orch([(5, 2.5, t, 88) for t in (50, 57, 62, 66, 69, 74)], 52, -2, raum=.8, zug=[(0, 110), (5, 110), (9, 20)])
    return s.mische(-16, ende=1.6)
def sieg(M):
    """Fanfare: dasselbe Motiv in Dur."""
    s = Stueck(BPM, 10.5); m = [[(A, 1), (A, .5), (A, .5), (d, 2)], [(A, .5), (d, .5), (f + 1, 1), (e, 1), (C + 1, 1)], [(d, 1), (f + 1, 1), (a, 2)], [(a, 4)]] if M is not GROSSES_TOR else [[(d, 2), (e, 2)], [(f + 1, 1), (d, .5), (f + 1, .5), (e, 1), (A, 1)], [(f + 1, .5), (a, .5), (e, .5), (d, .5), (C + 1, 2)], [(d, 4)]]
    ak = ['D', ('D', 'A'), ('Bb', 'C'), 'D'] if M is not GROSSES_TOR else [('D', 'A'), ('D', 'A'), ('D', 'A'), 'D']; z = [(0, 112), (12, 116), (13, 104), (16, 18)]
    if M is not GROSSES_TOR: m[2] = [(d, 1), (f, 1), (g, 2)]; m[3] = [(a, 4)]
    s.orch(melodie(m, 0, 0, 106), 56, 1, .1, .45, zug=z); s.orch(melodie(m, 0, -1, 106), 60, 0, -.2, .5, zug=z); s.orch(melodie(m, 0, 0, 96), 48, -1, -.1, .45, 20, zug=z); s.orch(flaeche(ak, 0, 48, 69, 100), 57, -2, .25, .4, zug=z); s.orch(flaeche(ak, 0, 60, 81, 92), 52, -1, raum=.65, zug=z); s.orch(bass(ak, 0, 0, v=108), 58, -3, zug=z); s.orch(bass(ak, 0, 1), 43, -4, zug=z)
    s.orch(treiben(ak[:3], 0, 50), 48, -6, -.3, .3, 30); s.orch([(q, .3, t, v) for q, t, v in ((0, 41, 112), (1.5, 41, 80), (1.75, 41, 86), (2, 45, 104), (4, 41, 104), (6, 43, 98), (7, 43, 80), (7.5, 43, 92), (8, 41, 108), (10, 41, 104))] + [(11 + k / 6, .2, 41, 60 + 9 * k) for k in range(6)] + [(12, 1, 41, 118)], 48, -3, trommel=True, raum=.45)
    s.orch([(0, 3, 57, 108), (8, 3, 57, 90), (12, 4, 57, 116), (12, 4, 49, 110)], 48, -8, trommel=True, raum=.4); s.aufzug(9, 12, 'becken', -8); s.pauke([(0, 90), (12, 105)], 'boom', -1, .3); s.synth([(12 + k / 4, 1, t, 74 - 5 * k) for k, t in enumerate((93, 90, 86, 81, 78, 74))], 'glas', -7, .7); s.synth(brechung(ak[:3], 0, 62, 86, .25, (0, 2, 4, 3, 5, 4, 2, 3), 60), 'puls', -9, .25, echo=.75)
    return s.mische(-14.5, ende=2.2)
def niederlage(M):
    """Langsam und still: Klavier und Cello, das Ende bleibt offen."""
    s = Stueck(70, 11); m = [[(A, 2), (A, 1), (A, 1)], [(Bb, 1), (A, 1), (F, 2)], [(E, 4)]] if M is not GROSSES_TOR else [[(D, 2), (E, 2)], [(F, 2), (D, 1), (C - 12, 1)], [(A - 12, 4)]]; ak = ['Dm', ('Bb', 'Dm'), 'A']
    s.orch(melodie(m, 0, 0, 74), 0, 0, -.1, .6, 8); s.orch(melodie(m, 0, -1, 84), 42, 0, .15, .5, zug=[(0, 96), (8, 104), (11.5, 40)]); s.orch(flaeche(ak, 0, 50, 69, 62), 49, -5, raum=.65, zug=[(0, 60), (4, 92), (8, 88), (11.8, 20)]); s.orch(bass(ak, 0, 1, v=72), 43, -5); s.orch(bass(ak, 0, 1, v=66), 0, -7, raum=.5, bank=8); s.pauke([(0, 70)], 'boom', -6, .5); s.synth([(8, 3, 81, 50), (9, 3, 88, 40)], 'glas', -10, .8)
    return s.mische(-18, ende=2.4)
def stufe(M):
    s = Stueck(BPM * 1.25, 4); t = [62, 66, 69, 74, 78, 81, 86, 90]
    s.orch([(k / 8, .8, x, 78 + 4 * k) for k, x in enumerate(t)], 46, -2, raum=.5); s.orch([(k / 8, .6, x + 12, 70 + 4 * k) for k, x in enumerate(t[:6])], 9, -8, raum=.6); s.orch([(1, .4, 69, 92), (1.5, .4, 69, 96), (2, 2.4, 74, 108), (2, 2.4, 66, 100), (2, 2.4, 69, 100)], 61, 0, raum=.45, zug=[(0, 110), (2.4, 104), (4.4, 20)]); s.orch([(2, 2.6, x, 88) for x in (62, 66, 69, 74)], 52, -4, raum=.7, zug=[(0, 110), (4.6, 20)]); s.orch([(2, 1, 41, 108), (1.5, .4, 41, 78)], 48, -4, trommel=True); s.orch([(2, 2, 57, 88)], 48, -12, trommel=True); s.synth([(2 + k / 6, 1, x, 70 - 5 * k) for k, x in enumerate((93, 90, 86, 81))], 'glas', -7, .7)
    return s.mische(-16, ende=1.2)
def finale(M):
    """Die letzten 30 Sekunden: zwölf Takte bei 96 Schlägen, der Schlusspunkt sitzt genau bei 30,0 s. Beginnt sehr leise."""
    s = Stueck(96, 33.5); ak = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Dm', 'Bb', 'A', 'Dm', 'Bb', 'Gm', 'A']; T = 48
    s.pauke([(q + o, v) for q in range(0, T) for o, v in ((0, 70), (.32, 46))], 'herz', -4, .2); s.orch([(q / 2, .2, 76 if q % 2 == 0 else 77, 58 + q / 3) for q in range(T * 2)], 0, -13, trommel=True, raum=.4)
    s.orch(treiben(ak[4:], 16, 50, v=76), 48, -4, -.3, .3, 30, zug=welle(16, T, 58, 122)); s.orch(treiben(ak[8:], 32, 38, v=82), 48, -3, .3, .3, 40); s.orch(flaeche(ak, 0, 50, 69, 64), 44, -8, raum=.5, zug=welle(0, T, 44, 122)); s.synth(bass(ak, 0, 0), 'sub', -7, .05)
    motiv = [(q + a, l, t, 88) for q in (16, 24, 32, 36, 40, 44) for a, l, t in ((0, 2, A), (2, 1, A), (3, .9, A + (1 if q % 8 == 0 else 0)))]; s.orch([(q, l, t - 12, v) for q, l, t, v in motiv], 60, -2, raum=.5, zug=welle(0, T, 60, 124)); s.orch([x for x in motiv if x[0] >= 32], 56, -3, raum=.45)
    s.orch([(q, .3, t, v) for b in range(32, 48, 4) for q, t, v in ((b, 41, 108), (b + .75, 41, 74), (b + 1.5, 43, 90), (b + 2, 41, 100), (b + 3, 43, 86), (b + 3.5, 41, 94))] + [(46 + k / 4, .2, 38, 50 + 8 * k) for k in range(8)], 48, -4, trommel=True, raum=.4)
    s.pauke([(q, 88) for q in range(32, 48)], 'kick', -6, .05); s.aufzug(40, T, 'rausch', -7); s.aufzug(44, T, 'becken', -6); s.pauke([(T, 110)], 'boom', 2, .4); s.orch([(T, 1.4, t, 112) for t in (38, 50, 57, 62, 69, 74)], 61, 0, raum=.5); s.orch([(T, 3, 57, 108)], 48, -8, trommel=True)
    return s.mische(-17, ende=1.8, verlauf=[(0, -9), (16, -5), (32, -1), (46, 1), (48, 1)])
def zombies(M):
    """Acht Takte (20,48 s) in vier Schichten, die gleichzeitig laufen: 1 Unruhe, 2 Schlagwerk, 3 Streicher und Chor, 4 volles Blech."""
    N = 8 * 4 * 60 / BPM; ak = ['Dm', 'Dm', 'Eb', 'Dm', 'Dm', 'Bb', 'Eb', 'A']; out = []; neu = lambda i: Stueck(BPM, N + 5, 3.2, seed=i)
    s = neu(1); s.synth([(0, 32, 26, 80), (0, 32, 38, 60), (0, 32, 39, 34)], 'flaeche', 0, .5, eq=lambda y: fahrt(y, 420 + 260 * np.sin(np.arange(y.shape[1]) / SR * 2 * np.pi / N * 2))); s.pauke([(q + o, v) for q in range(0, 32, 2) for o, v in ((0, 78), (.4, 52))], 'herz', -3, .3)
    # Spieluhr, leicht verstimmt: das Motiv, das jeder aus dem Menü kennt
    sp = [(q + a, l, t + 12, v) for q in (0, 16) for a, l, t, v in ((0, 2, A, 60), (2, 1, A, 52), (3, 1, A, 50), (4, 1.5, A, 58), (5.5, .5, Bb, 50), (6, 2, A - 1, 60))]; s.orch(sp, 10, -5, .3, .9); s.orch([(q + .04, l, t - 12, v - 10) for q, l, t, v in sp], 10, -10, -.4, .9); s.orch([(8, 6, 63, 60), (8, 6, 68, 60), (24, 6, 62, 60), (24, 6, 69, 56)], 44, -9, raum=.7, zug=[(0, 30), (8, 30), (13, 100), (14, 20), (24, 30), (29, 105), (30.5, 20)]); s.pauke([(12, 60), (28, 74)], 'metall', -13, .9); out.append(s)
    s = neu(2); s.orch([(q, d, t - 9, v) for q, d, t, v in schlag(8, 0, [(0, 45, 112), (.75, 45, 70), (1.5, 45, 90), (2.5, 45, 98), (3, 45, 66), (3.5, 45, 84)])], 116, 2, raum=.45, eq=lambda y: y + 1.2 * band(y, 250, 2500, 1)); s.pauke([(q, 90) for q in range(0, 32, 2)], 'kick', -9, .1); s.orch(schlag(8, 0, [(k / 2, 42, 50 + 20 * (k % 2)) for k in range(8)]), 0, -12, trommel=True); s.pauke([(q, 72) for q in (3, 11, 19, 27, 30)], 'metall', -5, .6); s.orch(schlag(8, 0, [(.5, 43, 70), (1.25, 45, 78), (1.75, 47, 84), (3.25, 45, 70), (3.75, 43, 88)]), 48, -5, trommel=True, raum=.4); s.synth(bass(ak, 0, 0, [(b / 2, .42, 0, 1 if b % 2 else .8) for b in range(8)]), 'bass', -7, .05); out.append(s)
    s = neu(3); s.orch(treiben(ak, 0, 50, v=88), 48, 0, -.35, .35, 30); s.orch(treiben(ak, 0, 38, v=86), 48, -1, .35, .3, 40); s.orch(flaeche(ak, 0, 55, 73, 86), 52, -2, raum=.8); s.orch([(q + k / 2, .5, t, 80) for q in range(0, 32, 8) for k, t in enumerate((74, 73, 72, 71, 70, 69, 68, 69))], 44, -6, .2, .5, 20); out.append(s)
    s = neu(4); s.orch(melodie(SCHLUSS[:1] + KOPF[1:2] + [[(A + 1, 2), (G, 1), (Bb, 1)], [(A, 4)]] + GROSS[:2] + [[(75, 2), (Bb, 2)], [(A, 2), (73, 2)]], 0, -1, 112), 60, 1, -.15, .45); s.orch(melodie(SCHLUSS[:1] + KOPF[1:2] + [[(A + 1, 2), (G, 1), (Bb, 1)], [(A, 4)]] + GROSS[:2] + [[(75, 2), (Bb, 2)], [(A, 2), (73, 2)]], 0, 0, 104), 56, -2, .15, .4)
    s.orch(flaeche(ak, 0, 43, 62, 104, 3, .3), 57, -2, .25, .35); s.orch(bass(ak, 0, 0, [(0, 1.4, 0, 1), (1.5, .4, 0, .9), (2, 1.8, 0, 1)], 112), 58, -2); s.orch(schlag(8, 0, [(1, 38, 92), (3, 38, 98), (3.75, 38, 60), (0, 36, 104), (1.5, 36, 84), (2.5, 36, 92)]), 48, -4, trommel=True, raum=.4); s.orch([(0, 3, 57, 104), (16, 3, 57, 98)], 48, -9, trommel=True); s.synth(brechung(ak, 0, 50, 74, .25, (0, 2, 1, 3, 2, 4, 3, 1), 80), 'puls', -5, .2, echo=.75); out.append(s)
    return [x.mische(z, schleife=N) for x, z in zip(out, (-23, -21, -20, -18))]
EINZELN = dict(portal=portal, sieg=sieg, niederlage=niederlage, stufe=stufe, finale=finale)
