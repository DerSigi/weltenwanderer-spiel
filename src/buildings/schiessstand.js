// Schießstand des Übungsbereichs: Schützenstand mit Waffenwand, vier Bahnen mit Seilzugscheiben, Stahlbahn und Klappscheiben.
// Steht für alle Karten gleich hoch über der Welt, von Mauern umgeben. Ursprung = Mitte der Schützenlinie auf Bodenhöhe, Schussrichtung -z.
// Hier nur Festes und die Einzelteile; Bewegung, Wertung und Bedienung in src/game/schiessstand.js.
import { sammler, alsStoff, BETON } from './baukasten.js';

export const BAHNEN = [-10, -6, -2, 2, 6, 10]; // Mitte jeder Bahn (x); 1 bis 4 Ringscheiben, 5 Stahl, 6 Klappscheiben
export const TIEFE = 10, BREITE = 12.6, BODEN = -0.15, ENDE = -204; // Schützenstand bis z = TIEFE, Bahnboden, Kugelfang
export const STUFEN = [5, 10, 15, 25, 50, 100, 200]; // Entfernungen der Seilzugscheiben in m
/** Stahlziele der Bahn 5: x zur Bahnmitte, Höhe der Mitte, Entfernung, Radius; platte = fällt um, sonst hängender Gong */
export const STAHL = [
  ...[-1.2, -0.6, 0, 0.6, 1.2].map(x => ({ x, y: 1.35, z: 20, r: 0.13, platte: true })),
  { x: -0.9, y: 1.3, z: 50, r: 0.2 }, { x: 0.9, y: 1.3, z: 50, r: 0.2 }, { x: 0, y: 1.6, z: 100, r: 0.3 }, { x: 0.6, y: 1.8, z: 195, r: 0.45 },
];
/** Klappscheiben der Bahn 6: x zur Bahnmitte und Entfernung */
export const KLAPP = [[-0.9, 8], [0.8, 12], [-1.3, 18], [0.2, 25], [1.4, 35], [-0.7, 50], [0.9, 75], [-0.2, 100]];

const HOLZ = alsStoff(0x6e5238, 'holz'), DUNKEL = alsStoff(0x33373a, 'stahl'), HELL = alsStoff(0x9b9a94, 'beton'), KIES = alsStoff(0x867960, 'erde'), WALL = alsStoff(0x6a5a42, 'erde'), LAMPE = alsStoff(0xfff1d6, 'leuchte'), ROT = alsStoff(0x9c2f26, 'lack'), TAFEL = alsStoff(0x4a4f4c, 'glatt'), BLECH = alsStoff(0x5d666a, 'stahl');

const SCHRIFT = '"Barlow Condensed", "Arial Narrow", sans-serif';
/** Beschriftete Tafel: malen(g, w, h) zeichnet auf eine Fläche mit px Bildpunkten je Meter. */
export function tafel({ THREE: T }, b, h, px, malen, { leucht = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(b * px); c.height = Math.round(h * px); malen(c.getContext('2d'), c.width, c.height);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(b, h), new T.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0, ...(leucht && { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: leucht }) }));
  document.fonts?.load(`700 20px ${SCHRIFT}`).then(() => { malen(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; }).catch(() => {}); // die Schrift steckt in der Seite, ist aber beim ersten Zeichnen oft noch nicht bereit
  m.receiveShadow = true; m.userData.optik = true; return m;
}
export const schrift = (g, text, x, y, px, farbe = '#ece8dc', { fett = 700, an = 'center' } = {}) => { g.font = `${fett} ${px}px ${SCHRIFT}`; g.textAlign = an; g.textBaseline = 'middle'; g.fillStyle = farbe; g.fillText(text, x, y); };

const REGELN = ['Lauf immer in Richtung Kugelfang halten', 'Finger erst zum Schuss an den Abzug', 'Niemand betritt die Bahnen', 'Waffe nach dem Üben zurück an die Wand'];

export function buildSchiessstand(ctx) {
  const { THREE: T } = ctx, g = new T.Group(), teile = [];
  // Abschnitte von 40 m: der Sammler hält Texturkoordinaten nur bis 32 m vom Ursprung, und ferne Teile fallen aus dem Bild
  const S = (z) => { const n = Math.max(0, Math.round(-z / 40)); return (teile[n] ||= { s: sammler({ ...ctx, saat: 41 + n }), z: -40 * n }); };
  let optik = false;
  const kiste = (farbe, w, h, d, x, y, z, r) => { const t = S(z); t.s.als(optik ? 'optik' : '', () => t.s.setz(farbe, new T.BoxGeometry(w, h, d), [x, y, z - t.z], r)); };
  const W = BREITE + 0.2, lang = TIEFE - ENDE;
  // Boden: Beton im Stand, Kies auf den Bahnen
  kiste(HELL, 2 * W, 0.4, TIEFE + 1, 0, -0.2, (TIEFE - 1) / 2);
  for (let z = -1; z > ENDE - 4; z -= 20) kiste(KIES, 2 * W, 0.3, 20, 0, BODEN - 0.15, z - 10);
  // Seitenmauern mit Pfeilern, Kugelfang aus Erde vor hoher Mauer
  for (const s of [-1, 1]) for (let i = 0, n = Math.ceil(lang / 12); i < n; i++) {
    const z = TIEFE - 6 - i * 12; kiste(BETON, 0.4, 6, 12, s * (W + 0.2), 2.6, z);
    if (z < -6) kiste(HELL, 0.35, 5.6, 0.5, s * (W - 0.1), 2.5, z + 6);
  }
  kiste(BETON, 2 * W + 0.8, 9, 0.5, 0, 4, ENDE - 6);
  kiste(WALL, 2 * W, 0.6, 9.2, 0, 2.4, ENDE - 2.9, [0.86, 0, 0]);
  // Kugelfangblenden quer über den Bahnen: halten zu hohe Schüsse auf
  for (const z of [-9, -32, -70]) { kiste(HOLZ, 2 * W, 1.3, 0.16, 0, 4.9, z); for (const x of [-W + 0.4, 0, W - 0.4]) kiste(DUNKEL, 0.16, 5.7, 0.16, x, 2.7, z - 0.18); }
  // Schützenstand: Rückwand, Pfosten, Dach
  kiste(BETON, 2 * W + 0.8, 4, 0.4, 0, 1.8, TIEFE + 0.2);
  kiste(BLECH, 2 * W + 0.8, 0.12, TIEFE + 2.4, 0, 3.75, TIEFE / 2 - 0.9, [-0.03, 0, 0]);
  for (let i = 0; i < 7; i++) { const x = -12 + i * 4; if (i && i < 6) kiste(DUNKEL, 0.14, 3.7, 0.14, x, 1.8, -1.35); kiste(DUNKEL, 0.1, 0.2, TIEFE + 2.2, x, 3.5, TIEFE / 2 - 0.9, [-0.03, 0, 0]); }
  kiste(ROT, 2 * W, 0.42, 0.1, 0, 3.4, -1.75);
  // Trennwände, Tische, Schützenlinie
  for (let i = 0; i < 7; i++) if (i && i < 6) { const x = -12 + i * 4; kiste(HOLZ, 0.08, 2.1, 1.7, x, 1.05, -0.35); kiste(DUNKEL, 0.12, 0.06, 1.76, x, 2.12, -0.35); }
  for (const x of BAHNEN) { // Tisch links, rechts frei zum Hinlegen
    kiste(HOLZ, 1.5, 0.06, 0.62, x - 1.15, 0.98, -0.62); kiste(DUNKEL, 1.4, 0.08, 0.5, x - 1.15, 0.91, -0.62); for (const q of [-1.8, -0.5]) kiste(DUNKEL, 0.07, 0.9, 0.5, x + q, 0.45, -0.62);
  }
  optik = true; {
    kiste(ROT, 2 * W, 0.006, 0.1, 0, 0.004, 0);
    for (let i = 0; i < 6; i++) for (const z of [2.4, 7.4]) kiste(LAMPE, 1.6, 0.05, 0.16, BAHNEN[i], 3.42 - z * 0.03, z);
    for (const x of BAHNEN.slice(0, 4)) for (const q of [-0.3, 0.3]) for (let z = -3; z > ENDE; z -= 20) kiste(DUNKEL, 0.05, 0.07, 20, x + q, BODEN + 0.035, z - 10); // Fahrschienen
    kiste(TAFEL, 10.4, 2.1, 0.06, 0, 1.75, TIEFE - 0.04); for (const y of [0.68, 2.82]) kiste(DUNKEL, 10.5, 0.06, 0.1, 0, y, TIEFE - 0.05); // Lochwand
    kiste(LAMPE, 10, 0.05, 0.1, 0, 3.0, TIEFE - 0.42); kiste(DUNKEL, 10.4, 0.05, 0.42, 0, 3.05, TIEFE - 0.22);
    kiste(DUNKEL, 2.9, 0.12, 0.12, BAHNEN[4], 1.1, -20); // Träger der fünf Fallplatten
    for (const q of [-1.4, 1.4]) kiste(DUNKEL, 0.08, 1.3, 0.08, BAHNEN[4] + q, 0.45, -20);
    for (const s of STAHL) if (!s.platte) { const b = s.r + 0.16, o = s.y + s.r + 0.3; for (const q of [-b, b]) kiste(DUNKEL, 0.07, o - BODEN, 0.07, BAHNEN[4] + s.x + q, (o + BODEN) / 2, -s.z); kiste(DUNKEL, 2 * b + 0.07, 0.08, 0.08, BAHNEN[4] + s.x, o, -s.z); }
    for (const [x, z] of KLAPP) { kiste(DUNKEL, 0.6, 0.16, 0.3, BAHNEN[5] + x, BODEN + 0.08, -z); kiste(HOLZ, 0.8, 0.22, 0.08, BAHNEN[5] + x, BODEN + 0.11, -z + 0.3); }
  }
  for (const t of teile) if (t) { const q = new T.Group(); q.position.z = t.z; t.s.fertig(q); g.add(q); }
  // Schilder
  const an = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  BAHNEN.forEach((x, i) => an(tafel(ctx, 2.6, 0.36, 160, (c, w, h) => { c.fillStyle = '#8c2a22'; c.fillRect(0, 0, w, h); schrift(c, `Bahn ${i + 1}   ${i < 4 ? 'Ringscheibe' : i === 4 ? 'Stahl' : 'Klappscheiben'}`, w / 2, h * 0.54, h * 0.72); }), x, 3.4, -1.69));
  for (const m of [10, 25, 50, 75, 100, 150, 200]) for (const s of [-1, 1]) { const b = m < 40 ? 0.7 : m < 120 ? 1.4 : 2.6;
    an(tafel(ctx, b, b * 0.62, 256 / b, (c, w, h) => { c.fillStyle = '#e4dfd0'; c.fillRect(0, 0, w, h); schrift(c, `${m} m`, w / 2, h * 0.54, h * 0.86, '#1b1d1e'); }), s * (W - b / 2 - 0.4), b * 0.31 + 2.1, -m); }
  an(tafel(ctx, 3.4, 1.9, 200, (c, w, h) => {
    c.fillStyle = '#e4dfd0'; c.fillRect(0, 0, w, h); c.fillStyle = '#8c2a22'; c.fillRect(0, 0, w, h * 0.22); schrift(c, 'Schießstandordnung', w * 0.05, h * 0.12, h * 0.15, '#f3eee0', { an: 'left' });
    REGELN.forEach((r, i) => schrift(c, `${i + 1}.  ${r}`, w * 0.05, h * (0.34 + i * 0.17), h * 0.105, '#1b1d1e', { fett: 600, an: 'left' }));
  }), -W + 0.01, 1.8, 5, Math.PI / 2);
  const tuer = an(tafel(ctx, 1.1, 2.2, 200, (c, w, h) => { c.fillStyle = '#3c4a44'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f2724'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.strokeRect(w * 0.14, h * 0.4, w * 0.72, h * 0.5); schrift(c, 'Zum Gelände', w / 2, h * 0.2, h * 0.085); c.fillStyle = '#b9b7ad'; c.fillRect(w * 0.8, h * 0.52, w * 0.1, h * 0.02); }), W - 0.01, 1.1, 6, -Math.PI / 2);
  g.userData = { name: 'Schießstand', tuer: tuer.position };
  return g;
}

/** Fahrgestell einer Ringscheibe: Rahmen auf dem Wagen, das Papier hängt sich der Aufrufer davor. b = Kantenlänge des Papiers */
export function buildScheibenwagen(ctx, b, hoehe) {
  const { THREE: T } = ctx, g = new T.Group(), S = sammler({ ...ctx, saat: 5 }), k = (f, w, h, d, x, y, z) => S.setz(f, new T.BoxGeometry(w, h, d), [x, y, z]), o = hoehe + b / 2 + 0.05;
  k(DUNKEL, 0.8, 0.09, 0.5, 0, BODEN + 0.12, -0.06); for (const q of [-1, 1]) { k(HOLZ, 0.05, o - BODEN - 0.1, 0.04, q * (b / 2 + 0.01), (o + BODEN + 0.1) / 2, -0.04); k(DUNKEL, b / 2 - 0.3, 0.05, 0.05, q * (b / 4 + 0.18), BODEN + 0.16, -0.04); }
  k(HOLZ, b + 0.07, 0.05, 0.04, 0, o, -0.04); k(HOLZ, b + 0.07, 0.05, 0.04, 0, hoehe - b / 2 - 0.05, -0.04);
  return S.fertig(g);
}

/** Umriss einer Klappscheibe: Kopf und Oberkörper bis zum Boden, Maße wie eine stehende Spielfigur. Drehpunkt am Fuß. */
export const FIGUR = { h: 1.8, kopf: { y: 1.62, r: 0.14 }, schulter: 1.42, breit: 0.25, huefte: 0.19 };
export function figurForm(T) {
  const F = FIGUR, s = new T.Shape(), w = Math.asin(0.07 / F.kopf.r); s.moveTo(-F.huefte, 0); s.lineTo(-F.huefte, 0.8); s.lineTo(-F.breit, 1.1); s.lineTo(-F.breit, F.schulter - 0.08); s.quadraticCurveTo(-F.breit, F.schulter, -F.breit + 0.09, F.schulter + 0.01); s.lineTo(-0.07, F.schulter + 0.04);
  s.absarc(0, F.kopf.y, F.kopf.r, -Math.PI / 2 - w, -Math.PI / 2 + w, true);
  s.lineTo(0.07, F.schulter + 0.04); s.lineTo(F.breit - 0.09, F.schulter + 0.01); s.quadraticCurveTo(F.breit, F.schulter, F.breit, F.schulter - 0.08); s.lineTo(F.breit, 1.1); s.lineTo(F.huefte, 0.8); s.lineTo(F.huefte, 0); s.closePath();
  return new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 10 });
}
