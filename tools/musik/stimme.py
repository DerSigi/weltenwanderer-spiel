"""Erzählerstimme aus dem freien Sprachmodell Supertonic 3 (Supertone Inc., Modell OpenRAIL-M, Code MIT), eine künstliche Stimme aus dem Modell, keiner echten Person nachgebildet.
Aufruf: python3 stimme.py <Modellordner> <Ziel> [Stimme=M2|F3] [Satz …]
Modellordner: Dateien aus den npm-Paketen @3sln/donki-lle-voice-multi, -2 und -3, nebeneinander entpackt als multi, multi-2, multi-3. Braucht `pip install supertonic onnxruntime faster-whisper`.
Mit PRUEFER=<Ordner eines Whisper-Modells> spricht das Modell jeden Satz fünfmal, eine Spracherkennung wählt die deutlichste Fassung."""
import base64, difflib, json, os, re, sys, tempfile
import numpy as np
from klang import SR, begrenze, band, hall, hoch, lautheit, resample_poly, schreibe
SAETZE = {  # Schlüssel: (Text, wie er gesprochen wird)
    'titel': 'Weltenwanderer.',
    'welt_insel': 'Die Lindenau-Insel. Hier beginnt jede Reise.', 'welt_fjord': 'Der Fjord. Kaltes Wasser, hohe Wände.', 'welt_mesa': 'Die Mesa. Roter Stein, so weit das Auge reicht.',
    'welt_delta': 'Das Mangroven-Delta. Achtet auf das Wasser.', 'welt_stadt': 'Eisenhafen. Die Stadt, die niemals schläft.', 'welt_ahrweiler': 'Ahrweiler. Vier Tore, eine Stadt.',
    'welt_viertel': 'Das Speicherviertel. Hinter jeder Ecke lauert jemand.', 'welt_weisseshaus': 'Das Weiße Haus. Heute ohne Einladung.', 'welt_bank': 'Die Notenbank. Der Tresor wartet.',
    'welt_alcatraz': 'Alcatraz. Von hier ist noch niemand entkommen.', 'welt_louvre': 'Das große Museum. Bitte nichts berühren.', 'welt_wiesn': 'Das Oktoberfest. Das Zelt ist voll, die Magazine auch.',
    'welt_reichstag': 'Der Reichstag. Unter der Kuppel fällt die Entscheidung.', 'welt_grandcentral': 'Grand Central. Der letzte Zug fährt gleich ab.', 'welt_luxor': 'Luxor. Die alten Götter sehen zu.',
    'welt_himeji': 'Himeji. Die Burg des weißen Reihers.', 'welt_calvarienberg': 'Der Kalvarienberg. Stille über dem Tal.',
    'zombies': 'Sie kommen. Haltet zusammen.', 'zombies_letzte': 'Die letzte Welle. Haltet durch.',
    'zwei_teams': 'Nur noch zwei Teams.', 'ein_gegner': 'Nur noch ein Gegner.', 'letzte_sekunden': 'Noch dreißig Sekunden.',
    'sieg_1': 'Sieg! Diese Welt gehört euch.', 'sieg_2': 'Sieg! Das Portal steht euch offen.', 'sieg_allein': 'Sieg! Du hast diese Welt bezwungen.',
    'niederlage_1': 'Niederlage. Die nächste Welt wartet schon.', 'niederlage_2': 'Diese Reise endet hier.',
}
STIMMEN = {n: i for i, n in enumerate(['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'])}
def lade(ordner):
    import onnxruntime as ort; from supertonic.core import Style, Supertonic, UnicodeProcessor
    teil = lambda q: open(os.path.join(ordner, re.sub(r'^@3sln/donki-lle-voice-(multi(-\d)?)@[\d.]+', r'\1', q))).read().split('"')[1]
    man = json.loads(re.search(r'export default (\{.*\});', open(f'{ordner}/multi/voice.js').read(), re.S)[1]); f = {n: b''.join(base64.b64decode(teil(q)) for q in d['parts']) for n, d in man['files'].items()}
    v = f['voice.bin']; m = np.frombuffer(v[:48], np.int64); w = np.frombuffer(v[48:], np.float32); a = int(np.prod(m[:3])); ttl, dp = w[:a].reshape(m[:3]), w[a:].reshape(m[3:])
    with tempfile.NamedTemporaryFile('w', suffix='.json') as t: json.dump(np.frombuffer(f['unicode_indexer.bin'], np.int32).tolist(), t); t.flush(); woerter = UnicodeProcessor(t.name)
    tts = Supertonic(json.loads(f['tts.json']), woerter, *(ort.InferenceSession(f[n + '.onnx'], providers=['CPUExecutionProvider']) for n in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')))
    def sprich(text, stimme, saat, tempo=.88):
        np.random.seed(saat); i = STIMMEN[stimme]; y, d = tts([text], Style(ttl[i:i + 1], dp[i:i + 1]), 14, tempo, 'de'); return np.asarray(y).reshape(-1)[:int(float(np.ravel(d)[0]) * tts.sample_rate)], tts.sample_rate
    return sprich
def fertig(y, sr):
    """Trockene Stimme → Erzähler: Ränder weg, wärmer, verdichtet, etwas Raum."""
    y = resample_poly(y, SR // 300, sr // 300).astype(np.float32); an = np.flatnonzero(np.abs(y) > .02 * np.abs(y).max()); y = y[max(0, an[0] - 700):an[-1] + 2400]; y[-2000:] *= np.linspace(1, 0, 2000)
    y = hoch(y, 70); y = y + .35 * band(y, 110, 240, 1) + .3 * hoch(y, 3500, 1); n = int(.02 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same')) + 1e-4; y = y * (np.maximum(e, .02) / .1) ** -.45
    y = np.concatenate([y, np.zeros(int(.9 * SR), np.float32)]); z = np.array([y, y]); r = hall(z, 1.5, 4200, .035); x = z + .16 * hoch(r, 250); x = x.mean(0)[None]
    x = x * 10 ** ((-17 - lautheit(np.array([x[0], x[0]]))) / 20); x[:, -int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); return begrenze(x)
def pruefer():
    from faster_whisper import WhisperModel; w = WhisperModel(os.environ['PRUEFER'], device='cpu', compute_type='int8', cpu_threads=2); rein = lambda s: re.sub(r'[^a-zäöüß0-9 ]', '', s.lower().replace('-', ' ').replace('30', 'dreißig').replace('ph', 'f'))
    def note(y, sr, text):
        s = list(w.transcribe(resample_poly(y, 16000 // 100, sr // 100).astype(np.float32), language='de', beam_size=2)[0]); h = ' '.join(x.text.strip() for x in s)
        return (difflib.SequenceMatcher(None, rein(h), rein(text)).ratio() + .3 * np.mean([x.avg_logprob for x in s]) if s else -9), h
    return note
if __name__ == '__main__':
    ordner, ziel, stimme, *nur = sys.argv[1:]; sprich = lade(ordner); note = pruefer() if os.environ.get('PRUEFER') else None
    for k in nur or SAETZE:
        t = SAETZE[k]; f = [sprich(t, stimme, s) for s in range(1, 6 if note else 2)]; n = [note(*y, t) for y in f] if note else [(0, '')]; i = max(range(len(f)), key=lambda i: n[i][0]); x = fertig(*f[i]); schreibe(x, f'{ziel}/stimme_{k}.opus', 32); print(f'{k:20} {x.shape[1] / SR:4.1f} s  {n[i][0]:.2f}  {n[i][1]}', flush=True)
