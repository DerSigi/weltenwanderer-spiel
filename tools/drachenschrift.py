# Schrift des Drachen (src/game/drachenschrift.js): python3 tools/drachenschrift.py <YujiBoku-Regular.ttf> [Vorschau.png]
# Schrift: Yuji Boku von Kinuta Font Factory, SIL OFL 1.1, https://github.com/google/fonts/tree/main/ofl/yujiboku
# Bild mit vier Feldern, wie sie in der Luft stehen: 天 蒼 / 翔 龍, gelesen rechts zuerst: 蒼龍天翔 („Der blaue Drache steigt zum Himmel auf“).
# Rot = Abstand zum Rand (128 = Rand, innen heller), Grün = Zeit 0…1, zu der der Pinsel dort ankommt (je Zeichen). Dazu der Weg des Pinsels.
# Braucht Pillow, numpy und scipy.
import base64, io, json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

FELD, GROSS, WEIT = 320, 1280, 9.0  # Feld in Pixeln, Rechengröße, Abstand bis 0 bzw. 255 in Hundertstel eines Feldes
# Striche in Schreibreihenfolge, Mittellinien in Hundertstel eines Feldes
ZEICHEN = {
 '蒼': [[(18,27),(25,31),(40,29.5),(60,28),(75,27.5),(85,30)], [(31,18),(36,25),(36.5,38)], [(64,16),(67,23),(66,30),(63,36)],
       [(46,33),(40,43),(30,53),(20,61),(7,68)], [(47,33),(55,39),(65,48),(78,57),(90,63)], [(46,43),(50,45),(50,50)],
       [(38,52),(38,62),(36,73),(30,83),(19,94)], [(39,52),(50,51),(60,51),(64,53),(63,62),(61,68)], [(41,61),(50,60),(58,60)], [(40,70),(50,68.5),(62,67.5)],
       [(38,76),(38,86),(40,96)], [(39,77),(50,76),(62,75),(70,78),(65,83),(63,90)], [(40,93),(50,92),(67,92)]],
 '龍': [[(31,18),(37,20),(38,27)], [(13,30),(20,33),(35,31.5),(49,31)], [(22,36),(26,41),(27,47)], [(44,35),(43,40),(41,47)], [(9,50),(17,52),(30,49.5),(48,48.5)],
       [(21,58),(24.5,66),(24,78),(22,87),(25,93)], [(22,57.5),(35,56.5),(44,57),(44,70),(44,86),(41,91),(29,86)], [(26,67),(32,66.5),(39,68)], [(25,76),(32,76),(39,77)],
       [(54,19),(58,25),(57,34),(57,40)], [(59,31),(70,30),(80,32)], [(54,41),(65,41),(74,41),(75,48),(74,54),(62,54),(54,53)],
       [(57,55),(57,70),(57,83),(62,89),(74,90),(85,87),(84,80),(81,70)], [(61,62.5),(70,62),(76,63)], [(61,71),(70,70),(76,71)], [(60,79),(68,79),(76,80)]],
 '天': [[(23,27),(31,31),(50,29.5),(65,28),(74,29)], [(18,52),(25,55),(45,52.5),(65,50.5),(77,52)], [(47,33),(48,45),(46,58),(40,72),(30,83),(14,91)], [(50,56),(58,65),(68,77),(80,85),(87,86)]],
 '翔': [[(15,24),(20,28),(23,32)], [(40,19),(42,24),(36,30),(31,33)], [(14,39),(22,39),(32,37),(41,37)], [(14,54),(22,54.5),(37,52.5)], [(9,72),(20,70),(30,67),(38,65.5)],
       [(28,39),(28,52),(27,68),(25,82),(20,94)], [(42,33),(50,34),(60,32),(59,45),(57.5,65),(58,82),(56,89),(48,86),(39,80)], [(40,50),(46,51),(53,50)], [(40,66),(46,66),(53,65)],
       [(68,32),(75,32),(85,31),(82,42),(80.5,60),(81.5,80),(79,88),(70,85),(64,82)], [(63,50.5),(70,50),(78,50)], [(63,66),(70,65.5),(77,65.5)]],
}
ORT = {'天': (0, 0), '蒼': (1, 0), '翔': (0, 1), '龍': (1, 1)}

def fein(z):  # Mittellinie in Schritten von etwa 0,5
    z = np.array(z, float); out = [z[0]]
    for a, b in zip(z, z[1:]):
        n = max(1, int(np.hypot(*(b - a)) / 0.5)); out += [a + (b - a) * i / n for i in range(1, n + 1)]
    return np.array(out)

schrift = ImageFont.truetype(sys.argv[1], round(GROSS * 0.9)); bild = np.zeros((2 * FELD, 2 * FELD, 3), np.uint8); wege = {}
for z, striche in ZEICHEN.items():
    im = Image.new('L', (GROSS, GROSS), 0); ImageDraw.Draw(im).text((GROSS * 0.05, GROSS * 0.5), z, font=schrift, fill=255, anchor='lm')
    voll = np.asarray(im) > 127; sd = (distance_transform_edt(voll) - distance_transform_edt(~voll)) * 100 / GROSS
    s = GROSS // FELD; sd = sd.reshape(FELD, s, FELD, s).mean((1, 3))
    linien = [fein(l) for l in striche]; dauer = [6 + len(l) * 0.5 for l in linien]; pause = 3; ges = sum(dauer) + pause * (len(linien) - 1)
    t, P, T, weg = 0, [], [], []
    for l, d in zip(linien, dauer):
        k = (t + d * np.linspace(0, 1, len(l))) / ges; P.append(l); T.append(k); t += d + pause
        weg.append([[round(float(k[i]), 3), round(float(l[i][0])), round(float(l[i][1]))] for i in sorted({*range(0, len(l), 8), len(l) - 1})])
    P, T = np.concatenate(P), np.concatenate(T); m = (np.arange(FELD) + 0.5) * 100 / FELD; xx, yy = np.meshgrid(m, m)
    _, i = cKDTree(P).query(np.stack([xx, yy], -1)); a, b = ORT[z]; f = bild[b * FELD:(b + 1) * FELD, a * FELD:(a + 1) * FELD]
    f[..., 0] = np.clip(127.5 + sd / WEIT * 127.5, 0, 255); f[..., 1] = np.round(T[i] * 255); wege[z] = weg
b = io.BytesIO(); Image.fromarray(bild).save(b, 'WEBP', lossless=True, quality=100, method=6)
with open('src/game/drachenschrift.js', 'w', encoding='utf-8') as f:
    f.write('// Erzeugt von tools/drachenschrift.py, nicht von Hand ändern. Schrift: Yuji Boku (Kinuta Font Factory, SIL OFL 1.1).\n')
    f.write('/** Weg des Pinsels je Zeichen: Striche aus [Zeit 0…1, x, y] in Hundertstel des Feldes, y nach unten. feld = Ort im Bild (Spalte, Zeile). */\n')
    f.write('export const ZEICHEN = [\n' + ''.join(f"  {{ z: '{z}', feld: {json.dumps(list(ORT[z]))}, striche: {json.dumps(wege[z], separators=(',', ':'))} }},\n" for z in '蒼龍天翔') + '];\n')
    f.write(f"/** Rot = Abstand zum Rand (Mitte = Rand), Grün = Zeit im Zeichen. */\nexport const BILD = 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}';\n")
print(len(b.getvalue()), 'Bytes Bild')
if len(sys.argv) > 2:
    out = np.zeros((2 * FELD, 8 * FELD, 3), np.uint8)
    for k in range(4): out[:, k * 2 * FELD:(k + 1) * 2 * FELD] = np.where((bild[..., :1] > 127) & (bild[..., 1:2] <= 64 * (k + 1)), np.array([60, 140, 255], np.uint8), 12)
    Image.fromarray(out).save(sys.argv[2])
