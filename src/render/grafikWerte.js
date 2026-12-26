// Grafikwerte: Qualitätsstufen, alle einzeln einstellbaren Werte und ihr Speicher. Ohne three und ohne DOM (Test: tools/test-grafik.mjs).
// Zwei Sorten: QUALITAET kostet Leistung und gehört zur Stufe (wer etwas ändert, spielt mit der Stufe „Eigene“).
// PERSOENLICH ist Geschmack (Bildfarben, Kamera, Bildrate) und bleibt beim Wechsel der Stufe erhalten.
// Neue Einstellung: Eintrag hier genügt für Menü, Prüfung und Speicher. Wirken muss sie in grafik.js bzw. main.js.

/** Qualitätsstufen. skala = Auflösung, msaa/fxaa = Kantenglättung, schatten/weite/schattenTakt = Schattenkarte (Kantenlänge, Meter, ferner Teil jedes wievielte Bild), ssr = Strahlschritte,
 *  ao = Abfragen der Umgebungsverdeckung, gras/grasweite = Dichte und Meter, gas = Abtastschritte im Giftgas, umgebung = Kantenlänge der Umgebungskarte, himmel = Breite des Himmelsbilds, textur/filter = Texturgröße und anisotrope Filterung, detail = Faktor für Detailstufen. */
export const STUFEN = {
  niedrig: { name: 'Niedrig', skala: 0.75, msaa: 0, fxaa: 0, schatten: 1024, weite: 90, schattenTakt: 2, ssr: 0, ao: 0, gras: 0.25, grasweite: 55, gas: 10, umgebung: 64, himmel: 1024, textur: 512, filter: 8, detail: 1 },
  mittel: { name: 'Mittel', skala: 1, msaa: 2, fxaa: 0, schatten: 2048, weite: 130, schattenTakt: 2, ssr: 14, ao: 6, gras: 0.55, grasweite: 75, gas: 16, umgebung: 128, himmel: 2048, textur: 512, filter: 8, detail: 1 },
  hoch: { name: 'Hoch', skala: 1, msaa: 4, fxaa: 0, schatten: 3072, weite: 170, schattenTakt: 2, ssr: 24, ao: 10, gras: 1, grasweite: 96, gas: 24, umgebung: 128, himmel: 3072, textur: 1024, filter: 8, detail: 1 },
  ultra: { name: 'Ultra', skala: 1.25, msaa: 4, fxaa: 0, schatten: 4096, weite: 230, schattenTakt: 2, ssr: 40, ao: 16, gras: 1.6, grasweite: 96, gas: 36, umgebung: 256, himmel: 4096, textur: 1024, filter: 8, detail: 1 },
};

const prozent = (v) => Math.round(v * 100) + ' %', meter = (v) => v + ' m', grad = (v) => v + '°';
const an = [[0, 'Aus'], [1, 'An']];
// Je Eintrag: [Schlüssel, Name, Hinweis, Werte]. Werte = Liste [[Wert, Name], …] (Auswahl, genau [0, 1] = Schalter) oder { min, max, step, text } (Regler).
// Untergrenzen von Gras und Giftgas sind die der Stufe „Niedrig“: Niemand soll durch Abschalten mehr sehen als andere.
export const QUALITAET = {
  leistung: [
    ['skala', 'Auflösung im Spiel', 'Unter 100 % läuft es schneller und wird weicher, darüber schärfer. Größter Einfluss auf die Bildrate.', { min: 0.5, max: 2, step: 0.05, text: prozent }],
    ['msaa', 'Kantenglättung', 'Glättet die Ränder von Häusern, Zäunen und Waffen.', [[0, 'Aus'], [2, '2-fach'], [4, '4-fach'], [8, '8-fach']]],
    ['fxaa', 'Schnelle Kantenglättung', 'Glättet das fertige Bild. Kostet fast nichts und macht es etwas weicher.', an],
    ['textur', 'Texturen', 'Schärfe der Oberflächen. Braucht vor allem Grafikspeicher.', [[256, 'Niedrig'], [512, 'Mittel'], [1024, 'Hoch']]],
    ['filter', 'Texturfilter', 'Hält Boden und Wände auch bei schrägem Blick scharf.', [[1, 'Aus'], [2, '2-fach'], [4, '4-fach'], [8, '8-fach'], [16, '16-fach']]],
  ],
  licht: [
    ['schatten', 'Schattenauflösung', 'Wie scharf die Schatten der Sonne sind.', [[512, 'Sehr niedrig'], [1024, 'Niedrig'], [2048, 'Mittel'], [3072, 'Hoch'], [4096, 'Sehr hoch']]],
    ['weite', 'Schattenweite', 'Bis zu dieser Entfernung werfen Dinge Schatten.', { min: 60, max: 300, step: 10, text: meter }],
    ['schattenTakt', 'Ferne Schatten', 'Wie oft Schatten in der Ferne neu gezeichnet werden.', [[2, 'Jedes zweite Bild'], [1, 'Jedes Bild']]],
    ['ao', 'Umgebungsschatten', 'Weiche Schatten in Ecken, unter Möbeln und Fahrzeugen.', [[0, 'Aus'], [6, 'Niedrig'], [10, 'Mittel'], [16, 'Hoch'], [24, 'Sehr hoch']]],
    ['ssr', 'Spiegelungen', 'Spiegelt die Umgebung in Wasser, Pfützen, Glas und glatten Böden.', [[0, 'Aus'], [14, 'Niedrig'], [24, 'Mittel'], [40, 'Hoch'], [64, 'Sehr hoch']]],
    ['umgebung', 'Umgebungslicht', 'Schärfe von Himmel und Häusern in Metall und Glas.', [[64, 'Niedrig'], [128, 'Mittel'], [256, 'Hoch']]],
    ['himmel', 'Himmel', 'Wie fein Wolken und Berge am Horizont gezeichnet werden. Kostet nur Grafikspeicher, keine Bildrate.', [[1024, 'Niedrig'], [2048, 'Mittel'], [3072, 'Hoch'], [4096, 'Sehr hoch']]],
  ],
  welt: [
    ['detail', 'Detailweite', 'Ab welcher Entfernung Bäume, Häuser und Verzierungen einfacher werden.', { min: 0.6, max: 2, step: 0.1, text: prozent }],
    ['gras', 'Grasdichte', 'Wie viele Halme auf den Wiesen stehen.', { min: 0.25, max: 2, step: 0.05, text: prozent }],
    ['grasweite', 'Grasweite', 'Bis zu dieser Entfernung wächst sichtbares Gras.', [[55, '55 m'], [75, '75 m'], [96, '96 m'], [130, '130 m']]],
    ['gas', 'Giftgas', 'Wie fein die Schwaden der Zone gezeichnet werden. Die Dichte bleibt gleich.', [[10, 'Niedrig'], [16, 'Mittel'], [24, 'Hoch'], [36, 'Sehr hoch'], [48, 'Ultra']]],
  ],
};
export const PERSOENLICH = {
  leistung: [
    ['grenze', 'Bildrate begrenzen', 'Weniger Bilder halten Rechner und Akku kühl.', [[0, 'Unbegrenzt'], [30, '30'], [60, '60'], [75, '75'], [90, '90'], [120, '120'], [144, '144'], [165, '165'], [240, '240']]],
    ['lobbySparen', 'In der Lobby Strom sparen', 'Höchstens 60 Bilder pro Sekunde, solange du in der Lobby bist.', an],
    ['mindest', 'Automatik greift unter', 'Nur bei „Auto“: Unter dieser Bildrate wechselt das Spiel eine Stufe tiefer.', [[30, '30 FPS'], [45, '45 FPS'], [55, '55 FPS'], [75, '75 FPS']]],
  ],
  bild: [
    ['helligkeit', 'Helligkeit', '', { min: 0.5, max: 1.5, step: 0.05, text: prozent }],
    ['schattenHell', 'Dunkle Stellen aufhellen', 'Zeigt mehr in Schatten und dunklen Räumen.', { min: 0, max: 1, step: 0.05, text: prozent }],
    ['kontrast', 'Kontrast', '', { min: 0.7, max: 1.3, step: 0.05, text: prozent }],
    ['saettigung', 'Farbsättigung', '0 % ist Schwarz-Weiß.', { min: 0, max: 2, step: 0.05, text: prozent }],
    ['temperatur', 'Farbtemperatur', 'Links kühler, rechts wärmer.', { min: -1, max: 1, step: 0.1, text: (v) => (v ? `${Math.abs(Math.round(v * 100))} % ${v < 0 ? 'kühl' : 'warm'}` : 'Neutral') }],
    ['schaerfe', 'Nachschärfen', 'Hilft besonders bei niedriger Auflösung.', { min: 0, max: 3, step: 0.1, text: prozent }],
    ['bloom', 'Leuchten', 'Schein um helle Flächen und Lampen.', { min: 0, max: 2, step: 0.1, text: prozent }],
    ['strahlen', 'Sonnenstrahlen', 'Lichtschein der Sonne durch Bäume und Fenster.', { min: 0, max: 2, step: 0.1, text: prozent }],
    ['unschaerfe', 'Unschärfe beim Zielen', 'Lässt die Waffe nah am Auge verschwimmen.', an],
    ['korn', 'Filmkorn', 'Feines Rauschen wie bei einer Kamera.', { min: 0, max: 3, step: 0.1, text: prozent }],
    ['rand', 'Dunkler Bildrand', '', { min: 0, max: 1.5, step: 0.1, text: prozent }],
    ['farbsaum', 'Farbsäume am Rand', 'Leichte Farbfehler wie bei einem echten Objektiv.', { min: 0, max: 2, step: 0.1, text: prozent }],
    ['farbsehen', 'Hilfe bei Farbsehschwäche', 'Verschiebt schwer trennbare Farben in der Spielwelt, nicht in den Anzeigen.', [[0, 'Aus'], [1, 'Rot (Protan)'], [2, 'Grün (Deutan)'], [3, 'Blau (Tritan)']]],
  ],
  kamera: [
    ['sichtfeld', 'Sichtfeld', 'Größer zeigt mehr zur Seite, kleiner holt alles näher heran. Beim Zielen gilt immer die Vergrößerung des Visiers.', { min: 60, max: 100, step: 1, text: grad }],
    ['tempoSicht', 'Sichtfeld beim Sprinten', 'Wie stark sich das Bild bei hohem Tempo weitet.', { min: 0, max: 1, step: 0.1, text: prozent }],
    ['wippen', 'Kopfbewegung beim Laufen', 'Weniger hilft, wenn dir beim Spielen schnell übel wird.', { min: 0, max: 1, step: 0.1, text: prozent }],
    ['beben', 'Wackeln bei Explosionen', '', { min: 0, max: 1, step: 0.1, text: prozent }],
  ],
};
/** Werte ohne eigene Einstellung: So sieht das Spiel von Haus aus aus. */
export const STANDARD = { grenze: 0, lobbySparen: 0, mindest: 45, helligkeit: 1, schattenHell: 0, kontrast: 1, saettigung: 1, temperatur: 0, schaerfe: 1, bloom: 1, strahlen: 1, unschaerfe: 1, korn: 1, rand: 1, farbsaum: 1, farbsehen: 0,
  sichtfeld: 72, tempoSicht: 1, wippen: 1, beben: 1 };

const alle = (gruppen) => Object.values(gruppen).flat(), JE = new Map([...alle(QUALITAET), ...alle(PERSOENLICH)].map((e) => [e[0], e[3]]));
/** Gültigen Wert zu einem Schlüssel: Auswahl → nächster vorhandener Wert, Regler → im Bereich und auf dem Raster. Unbrauchbares → ersatz */
export function pruefeWert(k, v, ersatz) {
  const w = JE.get(k); if (typeof v === 'boolean') v = +v; if (!w || typeof v !== 'number' || !Number.isFinite(v)) return ersatz;
  if (Array.isArray(w)) return w.reduce((a, [x]) => (Math.abs(x - v) < Math.abs(a - v) ? x : a), w[0][0]);
  return +(w.min + Math.round((Math.max(w.min, Math.min(w.max, v)) - w.min) / w.step) * w.step).toFixed(3);
}
export const textZu = (k, v) => { const w = JE.get(k); return Array.isArray(w) ? w.find(([x]) => x === v)?.[1] ?? String(v) : w.text(v); };
const satz = (gruppen, roh, vorgabe) => Object.fromEntries(alle(gruppen).map(([k]) => [k, pruefeWert(k, roh?.[k], vorgabe[k])]));
/** Vollständige Stufe „Eigene“ aus gespeicherten Werten; was fehlt, kommt von „Hoch“. */
export const eigeneStufe = (roh) => ({ name: 'Eigene', ...satz(QUALITAET, roh, STUFEN.hoch) });
export const persoenlich = (roh) => satz(PERSOENLICH, roh, STANDARD);

export function lies(schluessel) { try { const o = JSON.parse(localStorage.getItem(schluessel)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
export function merke(schluessel, wert) { try { localStorage.setItem(schluessel, typeof wert === 'string' ? wert : JSON.stringify(wert)); } catch (e) { /* ohne Speicher */ } }

/** Bildratengrenze: bildFrei(t, grenze) → false, wenn dieses Bild ausgelassen wird. Hält den Mittelwert auch, wenn der Bildschirm kein Vielfaches davon schafft. */
export function createTakt() {
  let soll = 0;
  return (t, grenze) => {
    if (!grenze) { soll = 0; return true; } const s = 1000 / grenze;
    if (t < soll - 1) return false; soll = t - soll > s ? t + s : soll + s; return true;
  };
}

// Farbsehschwäche: Was das Auge nicht unterscheidet (Machado u. a. 2009, volle Ausprägung), wandert in Farben, die es trennt.
const SEHEN = [null, [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881], [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900]];
const SCHIEBEN = [null, [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1], [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1], [1, 0, 0.7, 0, 1, 0.7, 0, 0, 0]];
/** 3×3-Matrix (zeilenweise, lineares RGB): Farbe + SCHIEBEN · (Farbe − gesehene Farbe). art 0 = Einheitsmatrix */
export function farbMatrix(art) {
  const E = [1, 0, 0, 0, 1, 0, 0, 0, 1]; if (!SEHEN[art]) return E; const S = SEHEN[art], V = SCHIEBEN[art];
  return E.map((e, i) => { const z = Math.floor(i / 3), s = i % 3; let m = e; for (let k = 0; k < 3; k++) m += V[z * 3 + k] * ((k === s ? 1 : 0) - S[k * 3 + s]); return m; });
}
