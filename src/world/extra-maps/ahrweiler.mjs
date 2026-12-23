// Ahrweiler, Altstadt in der Stadtmauer: Häuser, Mauer, Gassen und Bachläufe stehen dort, wo sie wirklich sind (ahrweiler-daten.mjs).
// Gebaut wird in src/buildings/ahrweiler.js (beliebige Winkel, deshalb keine Instanzen wie in den anderen Stadtkarten).
// Keine Schulen, keine echten Namen von Geschäften oder Personen.
import { HAEUSER, KIRCHE, MAUERN, WASSER, WEGE } from './ahrweiler-daten.mjs';

export const HALB = [345, 290]; // halbe Spielfläche in x und z
/** Die vier Stadttore: Mitte, Richtung der Mauer (Bogenmaß um y, die Durchfahrt liegt quer dazu), Name. */
export const TORE = [
  { name: 'Ahrtor', x: 117.4, z: 173.9, ry: 0.482, rund: true },
  { name: 'Obertor', x: -263.5, z: 210.8, ry: -0.391 },
  { name: 'Niedertor', x: 235.4, z: -182.2, ry: -0.628 },
  { name: 'Adenbachtor', x: -83.8, z: -139, ry: 0.464 },
];
export const MARKT = [-92, 8];

export function inFlaeche(x, z, l) {
  let d = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > z) !== (l[j][1] > z) && x < (l[j][0] - l[i][0]) * (z - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) d = !d;
  return d;
}
export function abstand(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
}
/** Umriss der Altstadt: alle Mauerpunkte rund um die Mitte sortiert. */
export const ALTSTADT = MAUERN.flat().sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));

/** Raster der Grundrisse und Wege, damit Abfragen je Punkt billig bleiben. */
function raster(zelle) {
  const m = new Map(), k = (i, j) => i * 4096 + j;
  return {
    rein(x0, x1, z0, z1, wert) { for (let i = Math.floor(x0 / zelle); i <= Math.floor(x1 / zelle); i++) for (let j = Math.floor(z0 / zelle); j <= Math.floor(z1 / zelle); j++) { let l = m.get(k(i, j)); if (!l) m.set(k(i, j), l = []); l.push(wert); } },
    bei: (x, z) => m.get(k(Math.floor(x / zelle), Math.floor(z / zelle))) || [],
  };
}
let _lage = null;
/** { haus(x, z, rand), weg(x, z, rand) } */
export function lage() {
  if (_lage) return _lage;
  const H = raster(16), W = raster(16);
  for (const l of [...HAEUSER.map(h => h[2]), KIRCHE]) { const xs = l.map(p => p[0]), zs = l.map(p => p[1]); H.rein(Math.min(...xs) - 4, Math.max(...xs) + 4, Math.min(...zs) - 4, Math.max(...zs) + 4, l); }
  for (const [b, l] of WEGE) for (let i = 1; i < l.length; i++) { const a = l[i - 1], c = l[i], r = b / 2 + 6; W.rein(Math.min(a[0], c[0]) - r, Math.max(a[0], c[0]) + r, Math.min(a[1], c[1]) - r, Math.max(a[1], c[1]) + r, [a, c, b || 5]); }
  return _lage = {
    haus: (x, z, rand = 0) => H.bei(x, z).some(l => inFlaeche(x, z, l) || rand && l.some((p, i) => abstand(x, z, l[(i || l.length) - 1], p) < rand)),
    weg: (x, z, rand = 0) => W.bei(x, z).some(([a, c, b]) => abstand(x, z, a, c) < b / 2 + rand),
  };
}

/** Bäume, Laternen und Bänke; überall nur, wo weder Haus noch Weg noch Mauer im Weg ist. */
function objekte() {
  const L = lage(), out = [], setz = (typ, x, z, rot = 0) => out.push({ typ, x: +x.toFixed(1), z: +z.toFixed(1), rot: ((rot % 4) + 4) % 4 });
  let s = 4711; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const frei = (x, z, rand) => !L.haus(x, z, rand) && !L.weg(x, z, rand * 0.6) && !MAUERN.some(m => m.some((p, i) => i && abstand(x, z, m[i - 1], p) < rand)) && !TORE.some(t => Math.hypot(t.x - x, t.z - z) < 14);
  // Grüngürtel um die Mauer und Gärten
  for (let x = -HALB[0] + 8; x < HALB[0] - 8; x += 11) for (let z = -HALB[1] + 8; z < HALB[1] - 8; z += 11) {
    const px = x + (r() - 0.5) * 8, pz = z + (r() - 0.5) * 8, drin = inFlaeche(px, pz, ALTSTADT), w = r();
    if (w > (drin ? 0.12 : 0.34) || !frei(px, pz, 3.6)) continue;
    setz(drin ? (w < 0.06 ? 'busch' : 'birke') : w < 0.06 ? 'busch' : w < 0.18 ? 'eiche2' : 'eiche', px, pz, Math.floor(r() * 4));
  }
  // Laternen an den Gassen der Altstadt
  let rest = 0, seite = 1;
  for (const [b, l] of WEGE) {
    if (!b) continue;
    for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i], d = Math.hypot(bx - ax, bz - az); if (!d) continue;
      for (let u = rest; u < d; u += 24) {
        const x = ax + (bx - ax) * u / d, z = az + (bz - az) * u / d, q = (b / 2 - 0.35) * (seite = -seite), px = x - (bz - az) / d * q, pz = z + (bx - ax) / d * q;
        if (inFlaeche(px, pz, ALTSTADT) && !L.haus(px, pz, 0.6)) setz('laterne', px, pz);
      }
      rest = (rest - d % 24 + 24) % 24;
    }
  }
  // Marktplatz: Brunnen und Bänke
  const [mx, mz] = MARKT;
  for (const [typ, dx, dz, rot] of [['bank', -7, 4, 1], ['bank', 7, 6, 3], ['kisten', 10, -3, 0], ['kistenstapel', -12, -2, 1], ['bank', 1, 11, 2]]) if (!L.haus(mx + dx, mz + dz, 1.5)) setz(typ, mx + dx, mz + dz, rot);
  return out;
}

export default () => ({
  id: 'ahrweiler', size: 760, altstadt: true,
  lobby: { x: MARKT[0], z: MARKT[1] },
  pois: [['Marktplatz', ...MARKT], ['St. Laurentius', -76, -28], ['Ahrtor', 112, 165], ['Obertor', -255, 195], ['Niedertor', 222, -172], ['Adenbachtor', -77, -126], ['Niederhut', 90, -90], ['Oberhut', -170, 90], ['Ahrhut', 55, 80], ['Adenbachhut', -40, -75]],
  roads: [], colors: ['#2c4a55', '#8b8674', '#4f5b38', '#77736a', '#8f8b82'], beuteDichte: 1,
  zellen: [{ x: 0, z: 0, w: HALB[0] * 2, d: HALB[1] * 2 }], bloecke: [], wege: [], objekte: objekte(), netz: null, frei: () => false,
});

/** Farbe der Minikarte und Wiese für das Gras: außerhalb der Mauer grün, Wege und Häuser nicht. */
export const wiese = (x, z) => (Math.abs(x) < HALB[0] && Math.abs(z) < HALB[1] && !inFlaeche(x, z, ALTSTADT) && !lage().weg(x, z, 1) && !lage().haus(x, z, 1.5) ? 1 : 0);
export function kartenfarbe(x, z) {
  const L = lage();
  if (L.weg(x, z)) return [160, 152, 136];
  return inFlaeche(x, z, ALTSTADT) ? [128, 116, 100] : [86, 104, 62];
}
