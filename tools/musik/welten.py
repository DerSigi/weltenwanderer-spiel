"""Die Titelmelodie in jeder Welt anders gespielt: vier Takte zur Ankunft, danach klingt es aus."""
from klang import *; from noten import *
BPM = 93.75
def welt(M, id):
    s = Stueck(BPM, 14, seed=5); K, mo = M['kurz'], dict(luxor='hijaz', wiesn='dur', weisseshaus='dur', louvre='dur', insel='dur', mesa='dorisch', viertel='dorisch', grandcentral='dorisch').get(id, 'moll')
    ak = TOENE[dict(himeji='karg', fjord='nordisch', stadt='nordisch', calvarienberg='nordisch').get(id, mo)]
    if M is WANDERER and mo == 'moll' and ak is TOENE['nordisch']: ak = ['Dm', 'F', ('Bb', 'C'), 'Dm']
    mel = lambda okt=0, v=92, kurz=1.: melodie(K, 0, okt, v, kurz, MODUS[mo]); T = 4
    def solo(prog, laut=2, okt=0, v=94, bank=0, pan=0, raum=.45, kurz=1.05, zier=None):
        """Leitstimme. zier: Vorschlag von unten oder oben (Halbtöne) auf betonten Tönen."""
        m = mel(okt, v, kurz); n = []
        for q, l, t, st in m:
            if zier and l >= 1 and q > 0 and q % 2 == 0: n.append((q - .09, .1, t + zier, st - 22))
            n.append((q, l, t, st))
        s.orch(n, prog, laut, pan, raum, bank)
    def tremolo(prog, laut, okt=0, teil=6, bank=0, pan=0): s.orch([(q + k / teil, 1 / teil, t, v - 14 + 10 * (k % 2 == 0)) for q, l, t, v in mel(okt) for k in range(int(l * teil))], prog, laut, pan, .4, bank)
    def grund(prog=49, laut=-6, von=53, bis=74, v=70, raum=.55): s.orch(flaeche(ak, 0, von, bis, v), prog, laut, raum=raum)
    def ende(prog=49, laut=-7, t=(38, 50, 57)): s.orch([(16, 2.4, x, 70) for x in t], prog, laut, raum=.7, zug=[(0, 90), (16, 90), (19, 20)])
    dr = lambda muster, laut=-3, satz=48, raum=.35, takte=4: s.orch(schlag(takte, 0, muster), satz, laut, trommel=True, raum=raum)
    if id == 'insel':        # Flöte, Gitarre, Streicher: draußen, hell
        solo(73, 1, 0, zier=2); s.orch(brechung(ak, 0, 50, 74, .5, v=72), 24, -2, -.3, .3); grund(49, -7); s.orch(bass(ak, 0, 1), 32, -4); dr([(0, 70, 60), (1, 70, 40), (1.5, 70, 50), (2, 70, 60), (3, 70, 40), (3.5, 70, 50)], -14, 0); s.orch(mel(-1, 66), 60, -6, .3, .5)
    elif id == 'fjord':      # Fiedel über Bordun, Rahmentrommel, Chor
        solo(110, 1, 0, zier=-2, raum=.55); s.orch([(0, 16, 38, 80), (0, 16, 45, 72), (0, 16, 50, 60)], 43, -4, raum=.5); grund(53, -5, 55, 72, 74, .7); s.orch(mel(-1, 80), 42, -4, .3, .5)
        s.orch([(q, d, t - 9, v) for q, d, t, v in schlag(4, 0, [(0, 45, 105), (1.5, 45, 70), (2, 45, 92), (3.5, 45, 66)])], 116, -3, raum=.5); s.aufzug(0, 3, 'becken', -20)
    elif id == 'mesa':       # Pfeifen, Twang-Gitarre, galoppierende Trommel
        solo(78, 0, 1, 84, zier=-1, raum=.6); s.orch([(q + b, .4, t - 12, v) for q, l, t, v in mel(0, 88) for b in (0,)], 27, -1, -.25, .5); s.orch(brechung(ak, 0, 45, 69, .25, (0, 2, 4, 2), 64), 25, -6, .3, .3)
        dr([(b + o, 38, v) for b in range(4) for o, v in ((0, 78), (.5, 48), (.75, 60))], -9, 48); s.orch(bass(ak, 0, 1, [(0, .8, 0, 1), (2, .8, 7, .9)]), 32, -4); grund(52, -6, 57, 74, 78, .7); s.orch(mel(-1, 78), 22, -7, .35, .5); s.pauke([(16, 80)], 'metall', -12, .7)
    elif id == 'delta':      # Marimba, Kalimba, Panflöte
        solo(75, 1, 0, 88, zier=2); s.orch(brechung(ak, 0, 50, 79, .25, (0, 3, 1, 4, 2, 5, 3, 1), 72), 12, -3, -.35, .3); s.orch(brechung(ak, 0, 62, 86, .5, (4, 2, 3, 1), 66), 108, -6, .35, .4)
        dr([(b + o, n, v) for b in range(4) for o, n, v in ((0, 64, 84), (.5, 63, 62), (.75, 63, 74), (.25, 70, 44), (.75, 70, 50))], -7, 0); s.orch(bass(ak, 0, 1), 35, -4); grund(89, -9)
    elif id == 'stadt':      # Neon: Leitsynthesizer, Bass, Hammerschläge, Cello
        k = list(range(16)); s.synth(mel(0, 92), 'leit', 0, .35, echo=.75); s.orch(mel(-1, 88), 42, -3, -.2, .4); s.synth(bass(ak, 0, 0, [(b / 2, .42, 0, 1 if b % 2 else .8) for b in range(8)]), 'bass', -2, .05, duck=k); s.synth(brechung(ak, 0, 50, 81, .25, (0, 2, 4, 3, 5, 4, 2, 3), 66), 'puls', -6, .25, duck=k, echo=.75)
        s.pauke([(q, 100) for q in k], 'kick', -2, .05); s.pauke([(q, 84) for q in k if q % 2], 'klatsch', -9, .3); s.pauke([(1.5, 60), (5.5, 74), (9.5, 60), (13.5, 74), (16, 100)], 'metall', -9, .5); s.synth(flaeche(ak, 0, 50, 69, 70, 3), 'flaeche', -7, .4, duck=k)
    elif id == 'ahrweiler':  # Blockflöte, Laute, Glocke, Handtrommel
        solo(74, 0, 0, 90, zier=2); s.orch(brechung(ak, 0, 50, 72, .5, v=78), 24, -2, -.3, .35); s.orch(brechung(ak, 0, 62, 81, 1, (2, 1, 3, 1), 66), 15, -6, .35, .4); s.orch([(0, 6, 50, 84), (8, 6, 50, 70), (16, 4, 50, 84)], 14, -7, .1, .8, 8)
        dr([(0, 61, 88), (1, 60, 58), (1.5, 60, 66), (2, 61, 78), (3, 60, 62), (3, 54, 52)], -8, 0); grund(49, -8, 50, 69); s.orch(bass(ak, 0, 1), 42, -6)
    elif id == 'calvarienberg':  # Orgel, Chor, Glocken
        solo(19, -1, 0, 84, raum=.7); s.orch(flaeche(ak, 0, 50, 69, 78), 19, -5, raum=.7); s.orch(flaeche(ak, 0, 57, 76, 84), 52, -1, raum=.8); s.orch(mel(1, 60), 53, -6, .2, .8); s.orch([(q, 4, 50 if q % 8 == 0 else 57, 84) for q in range(0, 17, 4)], 14, -4, -.2, .8, 8); s.orch(bass(ak, 0, 0, v=84), 19, -4, raum=.5)
    elif id == 'viertel':    # Nacht am Hafen: gedämpfte Trompete, E-Piano, Besen, 808
        solo(59, 0, 0, 90, zier=-1, raum=.55); s.orch([(q + b, .45, t, 70) for q, l, t, v in flaeche(ak, 0, 55, 74) for b in (.5, 1.5) if b < l], 4, -4, -.25, .35); s.orch(bass(ak, 0, 1, [(0, .9, 0, 1), (1, .9, 7, .85), (2, .9, 12, .9), (3, .9, 7, .85)]), 32, 0, raum=.15)
        dr([(0, 36, 84), (1, 38, 70), (2.5, 36, 74), (3, 38, 76)] + [(b / 2 + (.08 if b % 2 else 0), 42, 60 - 16 * (b % 2)) for b in range(8)], -10, 40); grund(49, -11)
    elif id == 'weisseshaus':  # Trompete, kleine Trommel, Blechsatz
        solo(56, 1, 0, 100); s.orch(mel(-1, 88), 60, -3, -.25, .5); s.orch(flaeche(ak, 0, 50, 69, 88), 61, -5, .2, .4); s.orch(bass(ak, 0, 1, [(0, 1.8, 0, 1), (2, 1.8, 7, .9)]), 58, -3)
        dr([(0, 38, 92), (.75, 38, 50), (1, 38, 78), (1.5, 38, 56), (1.75, 38, 60), (2, 38, 88), (2.75, 38, 50), (3, 38, 78), (3.25, 38, 60), (3.5, 38, 66), (3.75, 38, 72), (0, 36, 90), (2, 36, 80)], -6, 48); s.orch([(0, 3, 57, 96), (16, 3, 57, 106)], 48, -10, trommel=True, raum=.4); grund(48, -7, 57, 76, 80)
    elif id == 'bank':       # Einbruch: Pizzicato, Uhrwerk, Vibraphon, Kontrabass
        solo(11, 0, 0, 90, raum=.5); s.orch([(q + b, .3, t, 82 - 16 * (b % 1 > 0)) for q, l, t, v in flaeche(ak, 0, 55, 72, dichte=3) for b in (.5, 1, 1.75) if b < l], 45, -2, -.3, .35); s.orch(bass(ak, 0, 1, [(0, .4, 0, 1), (.75, .3, 0, .7), (1.5, .4, 7, .9), (2, .4, 12, .9), (3, .4, 10, .8), (3.5, .3, 7, .7)]), 32, 0, raum=.15)
        dr([(b / 2, 76 if b % 2 == 0 else 77, 62) for b in range(8)] + [(b / 4, 42, 34 + 16 * (b % 4 == 2)) for b in range(16)], -10, 0); s.orch(mel(-1, 74), 71, -4, .3, .45); grund(44, -10, 55, 72, 60)
    elif id == 'alcatraz':   # Mundharmonika, tiefes Klavier, Kettenschläge
        solo(22, 0, 0, 90, zier=-1, raum=.65); s.orch(bass(ak, 0, 0, [(0, 1.9, 0, 1), (2, 1.9, 0, .8)]) + bass(ak, 0, 1, [(0, 1.9, 0, 1), (2, 1.9, 0, .8)]), 0, -1, raum=.45); s.pauke([(q, 90 if q % 4 == 1 else 62) for q in (1, 3, 5, 7, 9, 11, 13, 16)], 'metall', -10, .7); grund(44, -7, 50, 69, 66, .6); s.pauke([(0, 80), (8, 70), (16, 90)], 'boom', -7, .4)
    elif id == 'louvre':     # Cembalo, Akkordeon, Streichquartett
        solo(21, -1, 0, 86, raum=.45); s.orch(brechung(ak, 0, 50, 81, .25, (0, 2, 4, 2, 5, 4, 2, 1), 74), 6, -4, -.3, .4); s.orch(mel(0, 80), 40, -2, .25, .5, 20); s.orch([(q + b, .4, t, 70) for q, l, t, v in flaeche(ak, 0, 55, 72, dichte=3) for b in (1,) if b < l], 45, -3, .1, .35); s.orch(bass(ak, 0, 1, [(0, 1.6, 0, 1), (2, 1.6, 7, .9)]), 42, -4); s.orch([(16 + k / 6, 1, t, 74 - 3 * k) for k, t in enumerate((62, 66, 69, 74, 78, 81, 86))], 46, -5, raum=.6)
    elif id == 'wiesn':      # Blaskapelle
        s.bpm, s.sek = 125, 11; m = mel(0, 100, .85); s.orch(m, 56, 1, -.2, .3); s.orch([(q, l, t - (4 if t % 12 in (9, 1, 6) else 3), v - 12) for q, l, t, v in m], 56, -4, .2, .3); s.orch(mel(1, 80, .8), 71, -5, .35, .3); s.orch(bass(ak, 0, 1, [(b, .55, 0 if b % 2 == 0 else 7, 1) for b in range(4)], 104), 58, 1, raum=.2)
        s.orch([(q + b, .3, t, 88) for q, l, t, v in flaeche(ak, 0, 57, 72, dichte=3) for b in (.5, 1.5, 2.5, 3.5) if b < l], 60, -3, .3, .25); s.orch(mel(-1, 86), 57, -5, -.3, .3); dr([(b, 35, 96) for b in range(4)] + [(b + .5, 38, 74) for b in range(4)] + [(0, 57, 70)], -5, 0, .2); s.orch([(q + b, .3, t, 74) for q, l, t, v in flaeche(ak, 0, 62, 78, dichte=3) for b in (.5, 1.5) if b < l], 21, -7, 0, .25)
        s.orch([(16, .5, t, 108) for t in (50, 57, 62, 66, 69, 74)] + [(17, .8, t, 114) for t in (50, 57, 62, 66, 69, 74)], 61, 0, raum=.35); s.orch([(16, 1, 57, 90), (17, 2, 49, 106), (17, 1, 35, 110)], 0, -6, trommel=True)
    elif id == 'reichstag':  # Hörner feierlich, darunter Berliner Puls
        k = list(range(0, 16)); solo(60, 1, 0, 98, raum=.5); s.orch(flaeche(ak, 0, 50, 72, 84), 48, -4, raum=.5); s.orch(mel(-1, 84), 57, -5, .25, .4); s.orch([(q, 1.8, t - 12, v) for q, l, t, v in bass(ak, 0, 2)], 47, -3, raum=.4)
        s.pauke([(q, 92) for q in k], 'kick', -6, .06); s.pauke([(q + .5, 66) for q in k], 'hat', -16, .1); s.synth(bass(ak, 0, 0, [(b / 4, .2, 0, .75 if b % 4 == 0 else 1) for b in range(16)]), 'bass', -8, .05, duck=k); s.orch(bass(ak, 0, 1), 43, -4)
    elif id == 'grandcentral':  # Swing: Vibraphon, Besen, gehender Bass, Zug
        sw = lambda q: q if q % 1 != .5 else q + .16; m = [(sw(q), l * .9, t, v) for q, l, t, v in mel(0, 92)]; s.orch(m, 59, 0, -.15, .4); s.orch([(q, l, t + 12, v - 10) for q, l, t, v in m], 11, -3, .25, .45); s.orch(bass(ak, 0, 1, [(0, .9, 0, 1), (1, .9, 4, .85), (2, .9, 7, .9), (3, .9, 9, .85)]), 32, 1, raum=.15)
        dr([(b, 51, 74) for b in range(4)] + [(1.66, 51, 56), (3.66, 51, 60), (1, 44, 66), (3, 44, 66), (2.66, 38, 46)], -13, 32, .25); s.orch([(q + b, .3, t, 82) for q, l, t, v in flaeche(ak, 0, 58, 77) for b in (.66, 1.66) if b < l], 61, -6, .3, .35); s.orch([(16, .3, t, 100) for t in (50, 57, 60, 65, 71, 76)], 61, -2, raum=.5)
        s.roh(np.concatenate([np.zeros((2, 1), np.float32), band(np.random.default_rng(2).standard_normal((2, 14 * SR - 1)).astype(np.float32), 700, 3200) * (np.abs(np.sin(np.arange(14 * SR - 1) / SR * np.pi * 93.75 / 60 * 2)) ** 6 * np.linspace(1, 0, 14 * SR - 1)).astype(np.float32)], 1), -24)
    elif id == 'luxor':      # Schalmei und Laute über Bordun, Darbuka
        solo(111, 0, 0, 84, zier=1, raum=.55); tremolo(24, -2, 0, 4, pan=-.3); s.orch([(0, 18, 38, 84), (0, 18, 45, 74)], 43, -4, raum=.5); s.orch([(q + b, .4, t, 74) for q, l, t, v in bass(ak, 0, 2) for b in (0, .75, 1.5) if b < l], 24, -5, .2, .3)
        dr([(0, 61, 104), (.75, 60, 62), (1, 60, 86), (1.75, 60, 56), (2, 61, 96), (2.5, 61, 80), (3, 60, 90), (3.25, 60, 54), (3.5, 60, 62), (3.75, 60, 58), (0, 54, 54), (1, 54, 64), (2, 54, 54), (3, 54, 64)], -3, 0, .3); grund(52, -7, 57, 74, 66, .7); s.orch(mel(-1, 78), 42, -5, .3, .45)
    elif id == 'himeji':     # Koto, Shakuhachi, Taiko
        solo(107, 1, 0, 98, zier=-1, raum=.45); solo(77, -2, 0, 80, pan=.25, raum=.65); s.orch(brechung(ak, 0, 50, 74, 1, (0, 2, 3, 4), 68), 107, -6, -.35, .4); s.orch([(q + .5, .4, 50, 80) for q in range(0, 16, 2)], 106, -6, .35, .3)
        s.orch([(q, d, t - 9, v) for q, d, t, v in schlag(4, 0, [(0, 45, 112), (1.5, 45, 62), (2, 45, 84), (3, 45, 58), (3.5, 45, 66), (3.75, 45, 74)])], 116, -2, raum=.5); s.orch([(16, 2, 36, 112)], 116, 0, raum=.6); grund(49, -10, 57, 74, 58); s.orch([(k / 12, 1.5, t, 60 + 2 * k) for k, t in enumerate((50, 57, 58, 62, 64, 65, 69, 70, 74, 76))], 107, -7, .1, .5)
    if id not in ('wiesn', 'grandcentral'): ende()
    return s.mische(-18, ende=2.5)
ALLE = ['insel', 'fjord', 'mesa', 'delta', 'stadt', 'ahrweiler', 'viertel', 'weisseshaus', 'bank', 'alcatraz', 'louvre', 'wiesn', 'reichstag', 'grandcentral', 'luxor', 'himeji', 'calvarienberg']
if __name__ == '__main__':
    import sys
    for i in sys.argv[2:] or ALLE: schreibe(welt(WANDERER, i), f'{sys.argv[1]}/welt_{i}.wav'); print(i, flush=True)
