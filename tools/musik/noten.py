"""Melodien und Begleitmuster des Soundtracks. Eine Melodie ist eine Liste von Takten, ein Takt eine Liste (Ton, Länge in Vierteln)."""
# Franz Schubert, „Der Wanderer“ D 489 (1816), Thema aus „Die Sonne dünkt mich hier so kalt“, auch zweiter Satz der Wanderer-Fantasie D 760 (1822). Gemeinfrei. Von cis-Moll nach d-Moll gesetzt.
A, Bb, C, D, E, F, G, d, e, f, g, a = 69, 70, 72, 62, 64, 65, 67, 74, 76, 77, 79, 81
KOPF = [[(A, 2), (A, 1), (A, 1)], [(A, 1.5), (Bb, .5), (A, 2)], [(F, 2), (G, 2)], [(A, 4)]]
SCHLUSS = [[(A, 2), (A, 1), (A, 1)], [(C, 2), (Bb, 1), (G, 1)], [(F, 2), (E, 2)], [(D, 4)]]
HOFFNUNG = [[(A, 2), (A, 1), (A, 1)], [(d, 2), (Bb, 1), (G, 1)], [(C, 2), (E, 2)], [(F, 4)]]
# Eigene Steigerung aus demselben Rhythmus
GROSS = [[(A, 2), (A, 1), (A, 1)], [(d, 2), (C, 1), (d, 1)], [(f, 2), (C, 2)], [(e, 3), (C, 1)], [(d, 2), (d, 1), (d, 1)], [(f, 2), (e, 1), (d, 1)], [(d, 2), (Bb, 2)], [(A, 2), (73, 2)]]
KLANG = {'Dm': (50, 0, 3, 7), 'D': (50, 0, 4, 7), 'D7': (50, 0, 4, 7, 10), 'A': (45, 0, 4, 7), 'A7': (45, 0, 4, 7, 10), 'Am': (45, 0, 3, 7), 'Gm': (43, 0, 3, 7), 'G': (43, 0, 4, 7), 'Bb': (46, 0, 4, 7), 'F': (41, 0, 4, 7), 'C': (48, 0, 4, 7), 'C7': (48, 0, 4, 7, 10), 'Eb': (51, 0, 4, 7), 'Ab': (44, 0, 4, 7), 'Fm': (41, 0, 3, 7), 'Dsus': (50, 0, 5, 7), 'D5': (50, 0, 7), 'Bbmaj': (46, 0, 4, 7, 11), 'Em': (52, 0, 3, 7)}
AKK = {'kopf': ['Dm', 'A7', ('Dm', 'Gm'), 'A'], 'schluss': ['Dm', ('D7', 'Gm'), ('Dm', 'A7'), 'Dm'], 'hoffnung': ['D7', 'Gm', ('F', 'C7'), 'F'], 'gross': ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A']}
WANDERER = dict(name='Der Wanderer', s1=(KOPF + SCHLUSS, AKK['kopf'] + AKK['schluss']), s2=(HOFFNUNG + KOPF, AKK['hoffnung'] + AKK['kopf']), s3=(GROSS, AKK['gross']), auftakt=[(A, 2), (A, 1), (A, 1)], ziel='Dm', zielton=d)

# Modest Mussorgski, „Das große Tor von Kiew“ aus „Bilder einer Ausstellung“ (1874). Gemeinfrei. Von Es-Dur nach D-Dur gesetzt, der erste Teil nach Moll gewendet.
def _v(t, n): return [[(x + n, l) for x, l in b] for b in t]
TOR = _v([[(75, 4)], [(77, 4)], [(79, 2), (75, 1), (79, 1)], [(77, 2), (70, 2)], [(79, 1), (82, 1), (77, 1), (75, 1)], [(74, 2), (70, 2)], [(79, 1), (82, 1), (77, 1), (75, 1)], [(74, 2), (70, 2)]], -1)
TOR2 = _v([[(75, 1), (75, 1), (74, 1), (70, 1)], [(72, 1), (72, 1), (68, 1), (72, 1)], [(70, 2), (68, 1), (67, 1)], [(65, 2), (70, 2)]], -1)
moll = lambda t: [[({78: 77, 73: 72, 66: 65, 71: 70, 83: 82, 79: 79}.get(x, x), l) for x, l in b] for b in t]
TORMOLL = [[(x - 12, l) for x, l in b] for b in moll(TOR)]
KLANG |= {'Bm': (47, 0, 3, 7), 'F#m': (54, 0, 3, 7), 'E': (52, 0, 4, 7), 'A4': (45, 0, 5, 7)}
GROSSES_TOR = dict(name='Das große Tor', s1=(TORMOLL, ['Dm', 'Am', 'Dm', 'Am', 'Dm', 'Am', 'Dm', 'Am']), s2=(TOR2 + TOR[:4], ['G', ('Em', 'G'), ('D', 'Em'), 'A', 'D', 'A', ('D', 'Bm'), 'A']), s3=(TOR, ['D', 'A', ('D', 'Bm'), 'A', ('D', 'Bm'), 'F#m', ('D', 'G'), 'A']), auftakt=[(69, 1), (69, 1), (71, 1), (73, 1)], ziel='D', zielton=d)

# Eigene Melodie „Zwischen den Welten“: offene Quinten nach oben
E1 = [[(D, 1), (A, 2), (G, 1)], [(E, 1), (G, 3)], [(F, 1), (d, 2), (C, 1)], [(A, 4)], [(D, 1), (A, 2), (C, 1)], [(Bb, 1), (G, 3)], [(F, 1), (G, 1), (A, 1), (C, 1)], [(A, 4)]]
E2 = [[(A, 1), (d, 2), (C, 1)], [(C, 1), (A, 3)], [(Bb, 1), (d, 2), (f, 1)], [(e, 4)], [(D + 12, 1), (C, 1), (A, 2)], [(G, 1), (A, 1), (C, 2)], [(Bb, 2), (A, 1), (G, 1)], [(A, 4)]]
E3 = [[(d, 1), (a, 2), (g, 1)], [(e, 1), (g, 3)], [(f, 1), (a, 1), (g, 1), (f, 1)], [(e, 2), (C, 2)], [(d, 1), (a, 2), (g, 1)], [(f, 1), (g, 1), (a, 2)], [(Bb + 12, 1), (a, 1), (g, 1), (f, 1)], [(e, 2), (A, 2)]]
EIGEN = dict(name='Zwischen den Welten', s1=(E1, ['Dm', 'C', 'Bb', 'Am', 'Dm', 'Gm', ('Bb', 'C'), 'A']), s2=(E2, ['Dm', 'F', 'Bb', 'C', 'Dm', 'C', 'Gm', 'A']), s3=(E3, ['Dm', 'C', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A']), auftakt=[(D, 1), (A, 2), (C, 1)], ziel='Dm', zielton=d)

# ---------- Muster ----------
def melodie(takte, ab=0, oktave=0, v=90, kurz=1., zuordnung=None):
    aus, q = [], ab
    for t in takte:
        z = 0
        for ton, l in t: aus.append((q + z, l * kurz, (zuordnung or {}).get(ton % 12, 0) + ton + 12 * oktave, v + (6 if z == 0 else 0) + (4 if l >= 2 else 0))); z += l
        q += 4
    return aus
def teile(akk, ab=0):
    """Akkordfolge → [(q, Länge, Name)]"""
    aus = []
    for i, c in enumerate(akk): c = c if isinstance(c, tuple) else (c,); aus += [(ab + 4 * i + 4 / len(c) * k, 4 / len(c), n) for k, n in enumerate(c)]
    return aus
def lage(name, von, bis, vorher=None, dichte=4):
    """Töne eines Akkords im Bereich, möglichst nah am vorigen Akkord."""
    g, *iv = KLANG[name]; t = [x for x in range(von, bis + 1) if (x - g) % 12 in {i % 12 for i in iv}]; w = [t[i:i + dichte] for i in range(max(1, len(t) - dichte + 1))]
    if vorher: return min(w, key=lambda s: sum(min(abs(x - y) for y in vorher) for x in s))
    return w[len(w) // 2]
def flaeche(akk, ab, von=53, bis=76, v=70, dichte=4, luecke=.05):
    aus, vor = [], None
    for q, l, n in teile(akk, ab): vor = lage(n, von, bis, vor, dichte); aus += [(q, l - luecke, t, v) for t in vor]
    return aus
def bass(akk, ab, oktave=0, muster=None, v=85):
    aus = []
    for q, l, n in teile(akk, ab):
        g = KLANG[n][0]; g = (g - 26) % 12 + 26 + 12 * oktave  # tiefste Lage ab d1
        if not muster: aus.append((q, l - .03, g, v))
        else: aus += [(q + b, d, g + i, v * s) for b, d, i, s in muster if b < l]
    return aus
def brechung(akk, ab, von=57, bis=81, schritt=.5, folge=(0, 1, 2, 3, 4, 3, 2, 1), v=66, lang=1.5, betont=4):
    aus = []
    for q, l, n in teile(akk, ab):
        g, *iv = KLANG[n]; t = [x for x in range(von, bis + 1) if (x - g) % 12 in {i % 12 for i in iv}]
        for k in range(int(round(l / schritt))): i = folge[k % len(folge)]; aus.append((q + k * schritt, schritt * lang, t[min(i, len(t) - 1)], v * (1.15 if k % betont == 0 else .88)))
    return aus
def treiben(akk, ab, grund=50, schritt=.25, v=80):
    """Kurze Streicherstöße: Grundton mit Akkordtönen als Akzenten, die typische treibende Figur."""
    aus = []
    for q, l, n in teile(akk, ab):
        g, *iv = KLANG[n]; g = (g - grund) % 12 + grund; m = [0, 0, iv[2], 0, 0, iv[1], 0, 0] if len(iv) > 2 else [0, 0, 7, 0, 0, 7, 0, 0]
        for k in range(int(round(l / schritt))): i = m[k % 8]; aus.append((q + k * schritt, schritt * .7, g + i, v * (1.22 if i or k % 8 == 0 else .8)))
    return aus
def schlag(takte, ab, muster): return [(ab + 4 * t + q, .3, ton, v) for t in range(takte) for q, ton, v in muster]
def takt(takte, ab, stellen, v=90): return [(ab + 4 * t + q, v * (s if isinstance(s, (int, float)) else 1)) for t in range(takte) for q, s in stellen]
def welle(ab, bis, von, zu, mal=24): return [(ab + (bis - ab) * k / mal, von + (zu - von) * (k / mal) ** 1.5) for k in range(mal + 1)]

# ---------- Kurzfassung für die Welten: vier Takte, enden auf dem Grundton ----------
WANDERER['kurz'] = KOPF[:2] + SCHLUSS[2:]
GROSSES_TOR['kurz'] = [[(D + 12, 2), (D + 12, 2)], [(E + 12, 3), (A, 1)], [(F + 12, 2), (D + 12, 1), (F + 12, 1)], [(D + 12, 4)]]
EIGEN['kurz'] = E1[4:7] + [[(D + 12, 4)]]
MODUS = {'moll': {}, 'dur': {5: 1, 0: 1, 10: 1}, 'hijaz': {5: 1, 4: -1}, 'dorisch': {10: 1}}
TOENE = {'moll': ['Dm', 'A7', ('Dm', 'A7'), 'Dm'], 'dur': ['D', 'A7', ('D', 'A7'), 'D'], 'hijaz': ['D', 'D', ('D', 'Eb'), 'D'], 'dorisch': ['Dm', 'G', ('Dm', 'C'), 'Dm'], 'karg': ['D5', 'Bb', ('D5', 'Am'), 'D5'], 'nordisch': ['Dm', 'C', ('Bb', 'C'), 'Dm']}
