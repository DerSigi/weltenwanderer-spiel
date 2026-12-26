// Lichtstimmung je Karte: Sonnenstand, Farben von Licht, Himmel und Dunst, Wolken, Landschaft am Horizont, Bildton.
// Ohne three und ohne DOM (Test: tools/test-stimmung.mjs). Wirkt in himmel.js (Panorama), grafik.js (Licht, Nebel, Bildton) und world.js (Umland).
// Neue Karte: Eintrag in STIMMUNGEN, was fehlt, gilt wie in BASIS. Danach `node tools/kartenbilder.mjs <karte>`.
//
// Fairness: Licht und Wetter nehmen niemandem die Sicht. Deshalb steht die Sonne nie tiefer als SONNE_MIN, der Dunst ist nie dichter als DUNST_MAX,
// und auf den kleinen Karten scheint sie quer zu den Startseiten (die liegen im Norden und Süden), damit kein Team geblendet wird.
export const SONNE_MIN = 27, DUNST_MAX = 1.05;

/** luft = was in der Luft treibt, höchstens winzig: { art: 'blatt'|'staub'|'schnee', farben: [a, b], zahl, gross (Meter) } (luft.js)
 *  sonne = [Himmelsrichtung in Grad (0 = Osten, 90 = Süden, 180 = Westen, 270 = Norden), Höhe in Grad] · licht = [Farbe, Stärke] · fuell = [Himmel, Boden, Stärke]
 *  himmel = [Zenit, Mitte, Horizont, zur Sonne hin] · hell = Helligkeit des Himmels · dunst = Dichte (1 = klares Inselwetter)
 *  wolken = { menge 0–1, dicht, schleier 0–1 (Federwolken), ton: [Licht, Schatten], samen } · neutral = wie weit das Umgebungslicht entfärbt wird (1 = grau)
 *  ferne = Landschaft am Horizont, von hinten nach vorn: { art: 'berge'|'huegel'|'duenen'|'tafel'|'stadt'|'wald', hoch (Grad), farbe, dunst 0–1, schnee?, von?, bis? (Himmelsrichtung), samen? }
 *  umland = Farbe des Landes hinter der Kartengrenze, ohne Angabe liegt dort Meer · wasser = [flach, tief]
 *  ton = { schatten: [r, g, b], lichter: [r, g, b], satt, kontrast } */
export const BASIS = {
  luft: null, sonne: [20, 38], licht: ['#ffe6c8', 5.8], fuell: ['#cfdcec', '#6a5f4c', 0.32],
  himmel: ['#2f66b0', '#6fa3d8', '#c3d3de', '#ffe2b8'], hell: 1, dunst: 0.8, neutral: 0.55,
  wolken: { menge: 0.45, dicht: 1, schleier: 0.21, ton: ['#fff4e6', '#8fa3ba'], samen: 1 },
  ferne: [], umland: null, wasser: ['#3f7a78', '#0d2a33'],
  ton: { schatten: [0.97, 1.0, 1.035], lichter: [1.025, 1.0, 0.965], satt: 0.95, kontrast: 0.16 },
};
export const STIMMUNGEN = {
  // Sommernachmittag nach dem Regen: große Haufenwolken, satte Wiesen
  insel: { luft: { art: 'staub', farben: ['#fff0c8', '#fff0c8'], zahl: 270, gross: 0.012 }, sonne: [28, 36], himmel: ['#2a62b4', '#6aa4dd', '#c9d8de', '#ffe3b4'], wolken: { menge: 0.34, schleier: 0.18, samen: 3 },
    ferne: [{ art: 'huegel', hoch: 2.0, farbe: '#5d7a86', dunst: 0.52, von: 20, bis: 170 }, { art: 'huegel', hoch: 1.2, farbe: '#4a6a62', dunst: 0.40, von: 195, bis: 250, samen: 4 }], wasser: ['#3f8f86', '#0c3140'] },
  // Kalte, klare Nordluft, Schneeberge auf der anderen Seite des Wassers
  fjord: { luft: { art: 'schnee', farben: ['#ffffff', '#e6f0ff'], zahl: 390, gross: 0.014 }, sonne: [35, 29], licht: ['#ffe2c4', 5.7], fuell: ['#bcd6f2', '#5f6468', 0.5], himmel: ['#1f5296', '#6ba6d4', '#cfe0e8', '#ffdcb8'], dunst: 0.62, neutral: 0.42,
    wolken: { menge: 0.3, schleier: 0.45, ton: ['#fff6ee', '#8ba6c4'], samen: 7 },
    ferne: [{ art: 'berge', hoch: 10.1, farbe: '#5a7690', dunst: 0.45, schnee: 1, samen: 2 }, { art: 'berge', hoch: 5.9, farbe: '#3f5b6c', dunst: 0.29, schnee: 0.6, samen: 9 }], wasser: ['#2f6f80', '#08222f'],
    ton: { schatten: [0.94, 1.0, 1.07], lichter: [1.015, 1.0, 0.985], satt: 0.93, kontrast: 0.20 } },
  // Abendsonne auf rotem Fels
  mesa: { luft: { art: 'staub', farben: ['#ffc890', '#ffc890'], zahl: 450, gross: 0.012 }, sonne: [150, 30], licht: ['#ffcf9a', 6.2], fuell: ['#d8cfd6', '#8a5a3c', 0.62], himmel: ['#3a6aa8', '#8fb0cc', '#ecc9a4', '#ffc27a'], dunst: 0.85, neutral: 0.6,
    wolken: { menge: 0.22, schleier: 0.42, ton: ['#ffe2c0', '#a58f9a'], samen: 12 },
    ferne: [{ art: 'tafel', hoch: 5.7, farbe: '#9a6a58', dunst: 0.43, samen: 3 }, { art: 'tafel', hoch: 3.2, farbe: '#8a4f38', dunst: 0.27, samen: 8 }], wasser: ['#5f8a80', '#17323a'],
    ton: { schatten: [0.99, 0.985, 1.03], lichter: [1.05, 1.0, 0.93], satt: 0.98, kontrast: 0.20 } },
  // Schwüle Tropenluft: hohe Sonne, Wolkentürme, türkises Wasser
  delta: { luft: { art: 'staub', farben: ['#f4f6d8', '#f4f6d8'], zahl: 330, gross: 0.012 }, sonne: [45, 47], licht: ['#fff0d6', 6], fuell: ['#cfe6ea', '#5e6a48', 0.36], himmel: ['#1f6cb4', '#66b2da', '#cde4e2', '#fff0cc'], dunst: 0.9, neutral: 0.5,
    wolken: { menge: 0.38, dicht: 1.3, schleier: 0.12, ton: ['#fffaf0', '#8aa6b8'], samen: 21 },
    ferne: [{ art: 'huegel', hoch: 3.2, farbe: '#4f7f7a', dunst: 0.49, samen: 5 }], wasser: ['#4fb09a', '#0b4350'],
    ton: { schatten: [0.96, 1.01, 1.02], lichter: [1.02, 1.005, 0.965], satt: 1.0, kontrast: 0.16 } },
  // Hafenstadt kurz vor der blauen Stunde: rosa Dunst zwischen den Türmen
  stadt: { sonne: [150, 44], licht: ['#ffd3b0', 5.9], fuell: ['#d3cfe6', '#7a6f6c', 0.85], himmel: ['#38609e', '#90a9d0', '#eac9cc', '#ffc2a0'], dunst: 0.9, neutral: 0.5,
    wolken: { menge: 0.36, schleier: 0.36, ton: ['#ffe6dc', '#9493b2'], samen: 33 },
    ferne: [{ art: 'huegel', hoch: 2.4, farbe: '#7d7f98', dunst: 0.52, samen: 6 }], wasser: ['#3f6f7a', '#10283a'],
    ton: { schatten: [0.98, 0.985, 1.06], lichter: [1.04, 1.0, 0.965], satt: 0.96, kontrast: 0.18 } },
  // Weinlese im Ahrtal
  ahrweiler: { luft: { art: 'blatt', farben: ['#c98a3a', '#8f5a28'], zahl: 120, gross: 0.035 }, sonne: [30, 34], licht: ['#ffdcae', 5.3], himmel: ['#3268ae', '#7fabd6', '#d6d8d0', '#ffdca4'], wolken: { menge: 0.33, schleier: 0.27, samen: 41 },
    ferne: [{ art: 'huegel', hoch: 7.0, farbe: '#5f7a6c', dunst: 0.43, samen: 3 }, { art: 'huegel', hoch: 4.6, farbe: '#4f6a42', dunst: 0.26, samen: 7 }], umland: '#4c5c30',
    ton: { schatten: [0.98, 1.0, 1.025], lichter: [1.035, 1.0, 0.95], satt: 0.98, kontrast: 0.16 } },
  // Regen gerade vorbei, die Sonne trifft den Backstein
  viertel: { sonne: [28, 34], licht: ['#ffd6a6', 5.7], fuell: ['#c4d2e4', '#6a5448', 0.7], himmel: ['#40608c', '#86a2c0', '#d0cfca', '#ffd6a6'], dunst: 0.95, neutral: 0.5,
    wolken: { menge: 0.4, dicht: 1.2, schleier: 0.18, ton: ['#ffe9d0', '#75849c'], samen: 52 },
    ferne: [{ art: 'stadt', hoch: 4.3, farbe: '#77808e', dunst: 0.48 }], umland: '#56564f' },
  // Klarer Frühlingsmorgen in Washington
  weisseshaus: { sonne: [12, 40], licht: ['#fff0dc', 5.7], himmel: ['#2560b4', '#6faae2', '#cfe0ea', '#fff0d2'], dunst: 0.6, wolken: { menge: 0.32, schleier: 0.24, ton: ['#ffffff', '#93abc8'], samen: 61 },
    ferne: [{ art: 'stadt', hoch: 1.4, farbe: '#8b97a4', dunst: 0.48, samen: 4 }, { art: 'wald', hoch: 2.3, farbe: '#4d6644', dunst: 0.22 }], umland: '#46582c' },
  // Goldene Stunde zwischen den Hochhäusern
  bank: { sonne: [160, 44], licht: ['#ffd196', 6.3], fuell: ['#cfd6e6', '#75654c', 0.7], himmel: ['#38659f', '#8daccb', '#ead6b2', '#ffcf8a'], dunst: 0.9, wolken: { menge: 0.38, schleier: 0.30, ton: ['#ffeacb', '#8f95ab'], samen: 71 },
    ferne: [{ art: 'stadt', hoch: 8.8, farbe: '#8a8f98', dunst: 0.45, samen: 2 }, { art: 'stadt', hoch: 4.9, farbe: '#6c6f76', dunst: 0.29, samen: 5 }], umland: '#55554f',
    ton: { schatten: [0.98, 0.995, 1.035], lichter: [1.045, 1.0, 0.935], satt: 0.97, kontrast: 0.18 } },
  // Silbriges Licht über der Bucht, Küstennebel nur in der Ferne
  alcatraz: { sonne: [170, 39], licht: ['#f6ecdc', 4.9], fuell: ['#cfdbe6', '#62656a', 0.6], himmel: ['#5b83a8', '#9cb9ca', '#d9e0e0', '#fff2dc'], dunst: 1.0, neutral: 0.5,
    wolken: { menge: 0.47, dicht: 0.8, schleier: 0.36, ton: ['#fbf6ee', '#8c9cac'], samen: 82 },
    ferne: [{ art: 'huegel', hoch: 3.5, farbe: '#6f8088', dunst: 0.52, samen: 11 }, { art: 'stadt', hoch: 3.5, farbe: '#7c8a94', dunst: 0.45, von: 215, bis: 285, samen: 3 }, { art: 'huegel', hoch: 1.9, farbe: '#5f6f62', dunst: 0.40, von: 290, bis: 400, samen: 13 }], wasser: ['#4a7a80', '#122f38'],
    ton: { schatten: [0.95, 1.0, 1.045], lichter: [1.01, 1.0, 0.985], satt: 0.88, kontrast: 0.18 } },
  // Pariser Abend, Himmel ins Violette
  louvre: { sonne: [140, 46], licht: ['#ffd8ae', 5.9], fuell: ['#d6d0ec', '#746a5c', 0.62], himmel: ['#4460a4', '#98a6d4', '#e6cfce', '#ffcf9e'], dunst: 0.8, neutral: 0.45,
    wolken: { menge: 0.42, schleier: 0.42, ton: ['#ffe8d6', '#9a92b8'], samen: 93 },
    ferne: [{ art: 'stadt', hoch: 3.0, farbe: '#8d8898', dunst: 0.45, samen: 7 }], umland: '#6a665c',
    ton: { schatten: [0.98, 0.98, 1.055], lichter: [1.04, 1.0, 0.95], satt: 0.96, kontrast: 0.16 } },
  // Weiß-blauer Himmel, Föhn holt die Alpen heran
  wiesn: { sonne: [15, 42], licht: ['#fff0d4', 6], himmel: ['#1a58b8', '#5a9ee4', '#c8dff0', '#fff0ce'], dunst: 0.55, wolken: { menge: 0.34, schleier: 0.21, ton: ['#ffffff', '#93aed2'], samen: 104 },
    ferne: [{ art: 'berge', hoch: 4.6, farbe: '#6c8ab0', dunst: 0.43, schnee: 0.9, von: 20, bis: 200, samen: 5 }, { art: 'stadt', hoch: 2.0, farbe: '#93907f', dunst: 0.36, samen: 9 }, { art: 'wald', hoch: 1.4, farbe: '#4f6a40', dunst: 0.23, samen: 3 }], umland: '#66664f',
    ton: { schatten: [0.96, 1.0, 1.045], lichter: [1.025, 1.0, 0.965], satt: 1.02, kontrast: 0.16 } },
  // Hoher Wolkenhimmel über Berlin
  reichstag: { sonne: [165, 35], licht: ['#ffe4b6', 5.7], fuell: ['#cad6e4', '#666357', 0.65], himmel: ['#3c669e', '#86a9c9', '#d9d8c8', '#ffe2ae'], dunst: 0.75, wolken: { menge: 0.4, dicht: 1.1, schleier: 0.18, ton: ['#fff2d8', '#7d8ea6'], samen: 115 },
    ferne: [{ art: 'stadt', hoch: 2.6, farbe: '#87898c', dunst: 0.43, samen: 12 }, { art: 'wald', hoch: 2.0, farbe: '#4c5f3e', dunst: 0.22, samen: 6 }], umland: '#4b5834' },
  // Klarer Morgen in Manhattan
  grandcentral: { sonne: [10, 36], licht: ['#ffe8cc', 5.8], fuell: ['#c6dce6', '#626568', 0.4], himmel: ['#22609f', '#6cb0cf', '#cfe2e2', '#ffe9c6'], dunst: 0.75, neutral: 0.45, wolken: { menge: 0.3, schleier: 0.36, ton: ['#fff6ea', '#88a6b4'], samen: 126 },
    ferne: [{ art: 'stadt', hoch: 9.5, farbe: '#7f98a2', dunst: 0.45, samen: 21 }, { art: 'stadt', hoch: 5.4, farbe: '#5f747c', dunst: 0.29, samen: 24 }], umland: '#50534f',
    ton: { schatten: [0.94, 1.01, 1.045], lichter: [1.025, 1.0, 0.965], satt: 0.95, kontrast: 0.20 } },
  // Goldener Staub über dem Nil
  luxor: { luft: { art: 'staub', farben: ['#ffe2a8', '#ffe2a8'], zahl: 480, gross: 0.012 }, sonne: [168, 34], licht: ['#ffd79a', 6], fuell: ['#d9d6d0', '#a8844e', 0.62], himmel: ['#3f7ab4', '#94b9cc', '#efd9ae', '#ffd896'], dunst: 0.95, neutral: 0.65, wolken: { menge: 0.12, schleier: 0.30, ton: ['#fff0d2', '#b3a698'], samen: 137 },
    ferne: [{ art: 'tafel', hoch: 3.8, farbe: '#b08c66', dunst: 0.48, samen: 5 }, { art: 'duenen', hoch: 2.7, farbe: '#c79c5e', dunst: 0.30, pyramiden: 1 }, { art: 'duenen', hoch: 1.4, farbe: '#cda263', dunst: 0.14, samen: 6 }], umland: '#c49a5a',
    ton: { schatten: [1.0, 0.99, 1.0], lichter: [1.045, 1.005, 0.92], satt: 0.98, kontrast: 0.18 } },
  // Kirschblüte am frühen Morgen
  himeji: { luft: { art: 'blatt', farben: ['#ffc4d2', '#f7a4ba'], zahl: 450, gross: 0.026 }, sonne: [12, 32], licht: ['#ffdcc4', 5.6], fuell: ['#e2d6e6', '#7a6e68', 0.6], himmel: ['#4a78b8', '#a0bade', '#f0d3d4', '#ffd2bc'], dunst: 0.8, neutral: 0.5, wolken: { menge: 0.3, schleier: 0.45, ton: ['#fff0ea', '#ad9fba'], samen: 148 },
    ferne: [{ art: 'vulkan', hoch: 10.6, farbe: '#7f8fb4', dunst: 0.43, schnee: 1, von: 285, bis: 335 }, { art: 'huegel', hoch: 5.4, farbe: '#7a86a0', dunst: 0.48, samen: 14 }, { art: 'huegel', hoch: 3.2, farbe: '#5f7568', dunst: 0.30, samen: 17 }, { art: 'wald', hoch: 1.4, farbe: '#4e6444', dunst: 0.16, samen: 8 }], umland: '#58653c',
    ton: { schatten: [0.99, 0.985, 1.04], lichter: [1.03, 0.998, 0.975], satt: 0.98, kontrast: 0.18 } },
  // Spätsommer über dem Tal, warmes Licht auf dem Kloster
  calvarienberg: { luft: { art: 'blatt', farben: ['#c79b45', '#7f6a2c'], zahl: 120, gross: 0.035 }, sonne: [152, 34], licht: ['#ffd9a8', 5.9], himmel: ['#3a6cb0', '#88b0d6', '#dcd8cc', '#ffd8a0'], wolken: { menge: 0.34, schleier: 0.27, ton: ['#fff0da', '#8f9cb4'], samen: 159 },
    ferne: [{ art: 'huegel', hoch: 6.2, farbe: '#66806f', dunst: 0.43, samen: 23 }, { art: 'huegel', hoch: 3.8, farbe: '#506a42', dunst: 0.26, samen: 27 }], umland: '#4c5c30',
    ton: { schatten: [0.98, 1.0, 1.03], lichter: [1.04, 1.0, 0.945], satt: 0.98, kontrast: 0.16 } },
};
/** Vollständige Stimmung einer Karte (Vorgaben ergänzt). */
export function stimmung(id) {
  const s = STIMMUNGEN[id] || STIMMUNGEN.insel; return { ...BASIS, ...s, wolken: { ...BASIS.wolken, ...s.wolken }, ton: { ...BASIS.ton, ...s.ton } };
}
/** Richtung zur Sonne als [x, y, z], Länge 1. */
export function sonnenRichtung([azimut, hoehe]) { const a = azimut * Math.PI / 180, h = hoehe * Math.PI / 180; return [Math.cos(a) * Math.cos(h), Math.sin(h), Math.sin(a) * Math.cos(h)]; }
