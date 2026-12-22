// Gemeinsame Bauteile der Fahrzeuge: Glas, Räder, Seitenprofile, Sitze. Maße in Metern, vorn = -Z.
import * as T from 'three';
import { bausatz, vieleck, FARBEN as F } from '../../items/bausatz.js';

let glasStoff = null;
/** Klarglas: kaum getönt, damit man vom Fahrersitz hindurchsieht. */
export function glasMesh(geo) {
  glasStoff ||= new T.MeshStandardMaterial({ color: 0x9fb4b0, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, depthWrite: false, side: T.DoubleSide });
  const m = new T.Mesh(geo, glasStoff); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.name = 'glas'; return m;
}
/** Vier Ecken [x,y,z] → Glasscheibe (oben links, oben rechts, unten links, unten rechts). */
export function scheibe(a, b, c, d) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...c, ...b, ...b, ...c, ...d], 3)); g.computeVertexNormals(); return glasMesh(g); }
/** Leuchtglas, dessen Helligkeit je Fahrzeug schaltbar ist (material.emissiveIntensity). */
export function leuchte(r, x, y, z, farbe = 0xfff0d0, ry = 0) { const g = new T.SphereGeometry(r, 14, 8); g.scale(1, 1, 0.35); g.rotateY(ry); g.translate(x, y, z); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.15, roughness: 0.12 })); m.castShadow = false; m.name = 'licht'; return m; }
/** Seitenprofil [[vor, hoch], …] in Fahrzeugebene, Breite b quer, Mitte bei x. */
export const profil = (k, st, c, pts, b, x = 0, f = 0.006) => k.platte(st, c, vieleck(pts), b, x, 0, 0, 0, Math.PI / 2, 0, f);
/** Radlaufbogen über einem Rad: Mitte (z, y), Innen-/Außenradius, Winkel von/bis in Grad (0 = vorn, 90 = oben). */
export function bogen(k, st, c, z, y, ri, ra, von, bis, b, x) { const p = [], n = 12, w = (i) => (von + (bis - von) * i / n) * Math.PI / 180; for (let i = 0; i <= n; i++) p.push([-z + Math.cos(w(i)) * ra, y + Math.sin(w(i)) * ra]); for (let i = n; i >= 0; i--) p.push([-z + Math.cos(w(i)) * ri, y + Math.sin(w(i)) * ri]); profil(k, st, c, p, b, x, 0.004); }

/** Grobstolliges Rad um die X-Achse, außen = +X. */
export function gelaenderad(ctx, r = 0.42, b = 0.24, felge = 0x3a3d34) {
  const k = bausatz(ctx), g = new T.Group(), h = b / 2, q = Math.PI / 2;
  k.dreh('poly', F.gummi, [[r * 0.6, -h * 0.8], [r * 0.66, -h * 0.98], [r * 0.86, -h], [r * 0.955, -h * 0.86], [r * 0.965, -h * 0.5], [r * 0.965, h * 0.5], [r * 0.955, h * 0.86], [r * 0.86, h], [r * 0.66, h * 0.98], [r * 0.6, h * 0.8]], 0, 0, 0, 30, 0, 0, -q, 0.7);
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = r * 0.965; for (const e of [-1, 1]) { const w = a + e * 0.07; k.box('poly', 0x151615, h * 0.82, r * 0.09, r * 0.15, e * h * 0.5, Math.cos(w) * m, Math.sin(w) * m, w, 0, 0, 0); } }
  k.dreh('lack', felge, [[r * 0.61, -h * 0.85], [r * 0.58, -h * 0.6], [r * 0.52, -h * 0.4], [r * 0.52, h * 0.35], [r * 0.6, h * 0.72], [r * 0.625, h * 0.84]], 0, 0, 0, 24, 0, 0, -q, 0.5);
  k.dreh('lack', felge, [[0, h * 0.34], [r * 0.2, h * 0.34], [r * 0.26, h * 0.2], [r * 0.42, h * 0.12], [r * 0.52, h * 0.3], [r * 0.52, h * 0.16], [0, h * 0.02]], 0, 0, 0, 24, 0, 0, -q, 0.5);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.cyl('poly', 0x121212, r * 0.07, r * 0.07, 0.012, h * 0.19, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 10, 0, 0, -q); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.cyl('stahl', F.stahl, 0.013, 0.013, 0.022, h * 0.4, Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16, 6, 0, 0, -q); }
  k.cyl('lack', F.dunkel, r * 0.09, r * 0.08, 0.05, h * 0.5, 0, 0, 12, 0, 0, -q); k.cyl('stahl', 0x6a6460, r * 0.42, r * 0.42, 0.02, -h * 0.25, 0, 0, 20, 0, 0, -q);
  k.into(g); return g;
}
/** Speichenrad fürs Motorrad um die X-Achse. */
export function speichenrad(ctx, r, b, scheibeSeite = 1) {
  const k = bausatz(ctx), g = new T.Group(), h = b / 2, q = Math.PI / 2;
  k.dreh('poly', F.gummi, [[r * 0.76, -h * 0.7], [r * 0.85, -h], [r * 0.95, -h * 0.75], [r * 0.975, 0], [r * 0.95, h * 0.75], [r * 0.85, h], [r * 0.76, h * 0.7]], 0, 0, 0, 32, 0, 0, -q, 0.9);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; for (const e of i % 2 ? [0] : [-1, 1]) k.box('poly', 0x141514, h * 0.62, 0.02, 0.032, e * h * 0.62, Math.cos(a) * r * (e ? 0.945 : 0.975), Math.sin(a) * r * (e ? 0.945 : 0.975), a, 0, e * -0.5, 0.004); }
  k.dreh('stahl', 0x8a8c8c, [[r * 0.77, -h * 0.62], [r * 0.73, -h * 0.5], [r * 0.71, 0], [r * 0.73, h * 0.5], [r * 0.77, h * 0.62]], 0, 0, 0, 30, 0, 0, -q, 0.9);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, w = a + (i % 4 < 2 ? 0.45 : -0.45), e = i % 2 ? 1 : -1; k.stab('stahl', F.alu, [e * 0.035, Math.cos(w) * 0.045, Math.sin(w) * 0.045], [e * 0.008, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72], 0.0022, 4); }
  k.cyl('stahl', 0x77797a, 0.05, 0.05, 0.1, 0, 0, 0, 14, 0, 0, -q); k.cyl('stahl', F.stahl, 0.013, 0.013, 0.2, 0, 0, 0, 8, 0, 0, -q);
  k.dreh('stahl', 0x9b9d9c, [[r * 0.24, -0.003], [r * 0.4, -0.003], [r * 0.4, 0.003], [r * 0.24, 0.003], [r * 0.24, -0.003]], scheibeSeite * 0.055, 0, 0, 24, 0, 0, -q, 0.4);
  k.into(g); return g;
}
/** Rad einhängen: äußere Gruppe lenkt und federt, innere (userData.dreh) rollt. Linke Räder sind gespiegelt gedreht. */
export function radGruppe(vorlage, x, y, z, links = false) { const g = new T.Group(), d = new T.Group(), k = vorlage.clone(); if (links) k.rotation.y = Math.PI; d.add(k); g.add(d); g.position.set(x, y, z); g.userData.dreh = d; return g; }
/** Schalensitz, (x,y,z) = Mitte der Sitzfläche. */
export function schalensitz(k, x, y, z, { ya = 0, farbe = 0x4a4636, lehne = 0.56, b = 0.45, fuss = 0.2, gurt = true } = {}) {
  const c = Math.cos(ya), s = Math.sin(ya), o = (a, q) => [x + a * c + q * s, z - a * s + q * c];
  const bau = (f, st, col, w, h, d, px, py, pz, rx, n) => { const [X, Z] = o(px, pz); k[f](st, col, w, h, d, X, y + py, Z, ...n(rx)); };
  bau('kissen', 'stoff', farbe, b, 0.13, 0.46, 0, -0.07, 0, 0.05, (r) => [{ rx: r, ry: ya, saat: x * 7 + z, n: 16 }]);
  bau('kissen', 'stoff', farbe, b, lehne, 0.12, 0, lehne / 2 - 0.02, 0.27, 0.14, (r) => [{ rx: r, ry: ya, saat: x * 3 + z, n: 16 }]);
  bau('kissen', 'stoff', 0x35332a, b * 0.62, 0.17, 0.1, 0, lehne + 0.06, 0.33, 0.14, (r) => [{ rx: r, ry: ya, saat: z, n: 12 }]);
  bau('box', 'lack', F.dunkel, b + 0.02, 0.03, 0.46, 0, -0.15, 0, 0, () => [0, ya, 0]); if (fuss > 0) for (const e of [-1, 1]) bau('box', 'lack', F.dunkel, 0.035, fuss, 0.36, e * b * 0.4, -0.16 - fuss / 2, 0, 0, () => [0, ya, 0]);
  if (gurt) for (const e of [-1, 1]) { const p = [[e * 0.11, lehne, 0.27], [e * 0.12, lehne * 0.5, 0.17], [e * 0.13, 0.06, 0.13], [e * 0.2, 0.01, 0.02]].map(([a, h, q]) => { const [X, Z] = o(a, q); return [X, y + h, Z]; }); k.riemen('stoff', 0x26261f, p, 0.045, 0.005, [c, 0, -s]); }
}
/** Lenkrad um die Achse der Lenksäule; Gruppe zum Drehen um Z. */
export function lenkrad(ctx, { p, r, neigung }, speichen = 3) {
  const k = bausatz(ctx), g = new T.Group(), a = new T.Group(); k.torus('poly', 0x161716, r, 0.014, 0, 0, 0, 0, 0, 0, Math.PI * 2, 28); k.cyl('poly', 0x1b1c1c, 0.045, 0.036, 0.035, 0, 0, 0, 14, Math.PI / 2);
  for (let i = 0; i < speichen; i++) { const w = i / speichen * Math.PI * 2 - Math.PI / 2; k.stab('stahl', 0x55575a, [Math.cos(w) * 0.03, Math.sin(w) * 0.03, 0], [Math.cos(w) * r, Math.sin(w) * r, 0], 0.008, 6); }
  k.into(g); a.add(g); a.position.set(...p); a.rotation.x = -neigung; a.userData.dreh = g; return a;
}
export { F, T, bausatz, vieleck };
