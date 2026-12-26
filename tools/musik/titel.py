"""Titelmelodie in drei Fassungen: Auftakt zur Title Card (Einschlag nach 3,2 s mit dem Logo) und Schleife fürs Hauptmenü."""
from klang import *; from noten import *
BPM = 93.75; Q = 60 / BPM   # fünf Viertel = 3,2 s
VIERTEL = [(i, 1) for i in range(4)]
def auftakt(M):
    s = Stueck(BPM, 11); T = 5; z = KLANG[M['ziel']]
    m = [(1 + sum(l for _, l in M['auftakt'][:i]), M['auftakt'][i][1], M['auftakt'][i][0]) for i in range(len(M['auftakt']))]
    s.orch([(q, l * 1.2, t + 12, 80) for q, l, t in m], 8, 0, raum=.7); s.orch([(q, l, t, 84) for q, l, t in m], 46, -4, raum=.6)           # Celesta, Harfe
    s.orch([(q, l, t, 70 + 10 * i) for i, (q, l, t) in enumerate(m)], 60, -5, raum=.5)                                                      # Horn aus der Ferne
    s.synth([(0, 5, 38, 70), (0, 5, 45, 60), (0, 5, 57, 45)], 'flaeche', -6, .4, eq=lambda y: fahrt(y, np.interp(np.arange(y.shape[1]) / SR, [0, 3.2, 3.3], [200, 2600, 900])))
    s.synth([(1 + k * .25, .2, t, 40 + 3 * k) for k in range(16) for t in [(50, 57, 62, 69)[k % 4]]], 'puls', -8, .3, echo=.75)              # Puls setzt ein
    s.aufzug(0, T, 'portal', -7); s.aufzug(2, T, 'rausch', -9); s.aufzug(3, T, 'becken', -8)
    s.pauke([(T, 110)], 'boom', 3, .3); s.orch([(T, 4, 36, 118), (T, 4, 41, 112)], 48, -2, trommel=True, raum=.5); s.orch([(T, 4, 57, 110), (T, 4, 49, 100)], 48, -9, trommel=True, raum=.4)
    ak = lage(M['ziel'], 50, 69, None, 5); zug = [(0, 60), (T, 118), (T + 2, 96), (T + 5, 60), (T + 9, 20)]
    s.orch([(T, 6, t, 108) for t in ak], 48, 1, bank=0, zug=zug); s.orch([(T, 6, t, 112) for t in ak[:4]], 60, 0, zug=zug); s.orch([(T, 5, z[0] - 12, 115), (T, 5, z[0] - 5, 105), (T, 5, z[0], 105)], 57, 0, zug=zug, raum=.4)
    s.orch([(T, 1.5, M['zielton'], 108), (T + 1.5, .5, M['zielton'] - 2, 98), (T + 2, 5, M['zielton'], 104)], 56, -2, zug=zug); s.orch([(T, 7, t + 12, 90) for t in ak[-3:]], 52, -1, zug=[(0, 100), (T + 3, 100), (T + 9, 30)], raum=.7)
    s.synth([(T, 6, z[0] - 24, 90)], 'sub', -4, .05); s.synth([(T + k * .5, .4, t + 12, 80 - 5 * k) for k, t in enumerate(lage(M['ziel'], 62, 86, None, 6)[::-1])], 'glas', -7, .6)
    return s.mische(-15, ende=2.2)
def menue(M, elektro=0):
    """24 Takte: geheimnisvoll (1 bis 8), elektronisch (9 bis 16), episch (17 bis 24). elektro: mehr Synthesizer."""
    s = Stueck(BPM, 24 * 4 * Q + 6); (m1, a1), (m2, a2), (m3, a3) = M['s1'], M['s2'], M['s3']; e = elektro; X = a1 + a2 + a3
    # Fläche unter allem, öffnet sich über das Stück
    s.synth(flaeche(X, 0, 50, 69, 60, 3), 'flaeche', -9 + e, .4, eq=lambda y: fahrt(y, np.interp(np.arange(y.shape[1]) / SR / Q, [0, 30, 62, 66, 92, 96], [500, 900, 2600, 1800, 2600, 500])), duck=[q + 32 for q in range(0, 64)])
    # I geheimnisvoll
    s.orch(melodie(m1[:4], 0, 1, 72), 8, -1, .15, .75); s.orch(melodie(m1[4:], 16, 0, 78), 73, -1, -.15, .6); s.orch(melodie(m1[4:], 16, 1, 52), 8, -9, .2, .8)
    s.orch(brechung(a1, 0, 50, 77, .5, v=58), 46, -5, -.3, .6); s.orch(bass(a1, 0, 1, v=70), 42, -5, .25, .5, zug=[(0, 80)]); s.orch(flaeche(a1[4:], 16, 57, 74, 58), 49, -7, raum=.6)
    s.pauke([(q, 60) for q in range(0, 32, 4)] + [(q + .35, 42) for q in range(0, 32, 4)], 'herz', -8, .3)
    s.synth(brechung(a1[4:], 16, 50, 74, .25, (0, 2, 1, 3, 2, 4, 3, 1), 46), 'puls', -11 + e, .25, echo=.75, eq=lambda y: fahrt(y, np.interp(np.arange(y.shape[1]) / SR / Q, [16, 32], [400, 3500])))
    s.aufzug(28, 32, 'rausch', -12); s.aufzug(29, 32, 'becken', -11)
    # II elektronischer Puls, Streicher tragen die Melodie
    kick = [q + 32 for q in range(0, 32)]
    s.pauke([(q, 92) for q in kick], 'kick', -4 + e / 2, .04); s.pauke([(q + .5, 60 + 18 * (q % 2)) for q in kick] + [(q + .25, 28) for q in kick] + [(q + .75, 34) for q in kick], 'hat', -15, .08); s.pauke([(q, 80) for q in kick if q % 2], 'klatsch', -12, .3)
    s.synth(brechung(a2, 32, 50, 81, .25, (0, 2, 4, 3, 5, 4, 2, 3), 66), 'puls', -6 + e, .25, duck=kick, echo=.75); s.synth(bass(a2, 32, 0, [(b / 2, .42, 0 if b % 4 != 3 else 12, 1 if b % 2 else .8) for b in range(8)], 82), 'bass', -4 + e / 2, .05, duck=kick)
    s.orch(melodie(m2, 32, 0, 88), 48, 0, -.2, .45, bank=20); s.orch(melodie(m2, 32, -1, 82), 42, -4, .3, .4); s.orch(melodie(m2[4:], 48, 0, 78), 60, -4, .15, .5); s.orch(flaeche(a2, 32, 55, 74, 60), 49, -7, raum=.5)
    if e: s.synth(melodie(m2, 32, 1, 70), 'leit', -7 + e, .35, echo=.75)
    s.aufzug(56, 64, 'rausch', -8); s.aufzug(61, 64, 'becken', -7); s.orch([(62 + k / 4, .25, 38, 40 + 9 * k) for k in range(8)], 48, -9, trommel=True, raum=.4)
    # III großes Orchester
    s.pauke([(64, 105), (80, 95)], 'boom', 0, .3); s.orch([(64, 3, 57, 112), (64, 3, 49, 100), (72, 3, 57, 84), (80, 3, 49, 108), (88, 3, 57, 90)], 48, -9, trommel=True, raum=.4)
    tr = [(0, 41, 112), (.75, 41, 84), (1.5, 43, 96), (2, 41, 104), (2.75, 45, 84), (3, 43, 92), (3.5, 41, 98)]; s.orch(schlag(8, 64, tr), 48, -3, trommel=True, raum=.45); s.orch([(q, d, t - 7, v) for q, d, t, v in schlag(8, 64, [(0, 45, 115), (1.5, 45, 90), (2, 45, 105), (3, 45, 88), (3.5, 45, 95)])], 116, -3, raum=.45)
    s.orch(schlag(8, 64, [(1, 38, 78), (3, 38, 84), (3.75, 38, 52)]), 48, -9, trommel=True, raum=.4)
    s.orch(treiben(a3, 64, 50, v=84), 48, -4, -.35, .3, bank=30); s.orch(treiben(a3, 64, 38, v=84), 48, -4, .35, .3, bank=40)
    s.orch(melodie(m3, 64, 0, 104), 56, 0, .1, .45); s.orch(melodie(m3, 64, -1, 108), 60, 1, -.2, .5); s.orch(melodie(m3, 64, 1, 98), 48, 0, -.1, .45, bank=20)
    s.orch(flaeche(a3, 64, 46, 65, 100, 4, .15), 57, -2, .25, .4); s.orch(flaeche(a3, 64, 60, 79, 92), 52, -1, raum=.65); s.orch(bass(a3, 64, 0, v=108), 58, -3, raum=.35); s.orch(bass(a3, 64, 1, v=95), 43, -4, raum=.35)
    s.synth(bass(a3, 64, 0, [(b / 2, .42, 0, 1 if b % 2 else .85) for b in range(8)], 78), 'bass', -7 + e, .05); s.synth(brechung(a3, 64, 62, 86, .25, (0, 2, 4, 3, 5, 4, 2, 3), 60), 'puls', -11 + e, .25, echo=.75)
    if e: s.synth(melodie(m3, 64, 0, 80), 'leit', -5 + e, .3, echo=.75)
    s.synth([(94 + k * .25, .3, t, 70 - 5 * k) for k, t in enumerate((93, 88, 85, 81, 76, 73, 69, 64))], 'glas', -10, .7)
    return s.mische(-17, schleife=24 * 4 * Q, verlauf=[(0, -3), (28, -1.5), (32, 3), (62, 3.5), (64, 0), (96, 0), (97, -4)])
FASSUNGEN = {'wanderer': (WANDERER, 0), 'tor': (GROSSES_TOR, 0), 'eigen': (EIGEN, 3)}
if __name__ == '__main__':
    import sys
    from concurrent.futures import ProcessPoolExecutor
    for n in sys.argv[2:] or FASSUNGEN: M, e = FASSUNGEN[n]; schreibe(auftakt(M), f'{sys.argv[1]}/titel_{n}.wav'); schreibe(menue(M, e), f'{sys.argv[1]}/menue_{n}.wav'); print(n)
