// Kisten aus dem Shop: lackierte Stahltruhe mit Beschlägen, Zeichen der Kiste vorn und Licht im Inneren.
// Ursprung = Mitte der Grundfläche, Front nach -Z (wie die Figuren). userData.oeffnen(0..1) klappt den Deckel auf.
import { bausatz, lage, vieleck } from './bausatz.js';

const ZEICHEN = { // Umriss auf der Vorderseite, etwa 0,2 m groß
  star: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.044 : 0.108, a = i * Math.PI / 5; return [Math.sin(a) * r, Math.cos(a) * r]; }),
  flug: [[0, 0.03], [0.05, 0.075], [0.15, 0.09], [0.11, 0.055], [0.13, 0.045], [0.085, 0.015], [0.095, 0.0], [0.04, -0.02], [0.018, -0.075], [0, -0.05], [-0.018, -0.075], [-0.04, -0.02], [-0.095, 0.0], [-0.085, 0.015], [-0.13, 0.045], [-0.11, 0.055], [-0.15, 0.09], [-0.05, 0.075]],
  waffen: [[0.135, 0.05], [0.135, 0.018], [0.03, 0.018], [0.03, -0.005], [-0.012, -0.008], [-0.03, -0.022], [-0.052, -0.1], [-0.105, -0.1], [-0.088, 0.0], [-0.115, 0.03], [-0.115, 0.05], [-0.1, 0.05], [-0.095, 0.066], [-0.08, 0.05], [0.11, 0.05], [0.115, 0.064], [0.128, 0.064]],
  klingen: [[0, 0.12], [0.022, 0.07], [0.02, -0.02], [0.055, -0.022], [0.055, -0.042], [0.016, -0.042], [0.016, -0.1], [0.024, -0.116], [-0.024, -0.116], [-0.016, -0.1], [-0.016, -0.042], [-0.055, -0.042], [-0.055, -0.022], [-0.02, -0.02], [-0.02, 0.05]],
};

export function buildShopKiste(ctx, kiste) {
  const { THREE } = ctx, g = new THREE.Group(), k = bausatz(ctx), W = 1.05, D = 0.66, H = 0.44, C = kiste.farbe, M = kiste.metall;
  // Wanne: Boden, vier Wände, dunkel ausgeschlagen
  k.box('lack', C, W, 0.05, D, 0, 0.055, 0, 0, 0, 0, 0.01);
  for (const s of [-1, 1]) {
    k.box('lack', C, W, H - 0.04, 0.04, 0, 0.04 + (H - 0.04) / 2, s * (D / 2 - 0.02), 0, 0, 0, 0.008); k.box('lack', C, 0.04, H - 0.04, D, s * (W / 2 - 0.02), 0.04 + (H - 0.04) / 2, 0, 0, 0, 0, 0.008);
    k.box('stoff', 0x1a1718, W - 0.08, H - 0.1, 0.012, 0, H / 2 + 0.03, s * (D / 2 - 0.046)); k.box('stoff', 0x1a1718, 0.012, H - 0.1, D - 0.08, s * (W / 2 - 0.046), H / 2 + 0.03, 0);
    // Rahmen, Füße, Bänder, Ecken
    k.box('stahl', M, W + 0.016, 0.034, 0.03, 0, H - 0.01, s * (D / 2 - 0.007), 0, 0, 0, 0.005); k.box('stahl', M, 0.03, 0.034, D + 0.016, s * (W / 2 - 0.007), H - 0.01, 0, 0, 0, 0, 0.005);
    k.box('stahl', M, W + 0.016, 0.03, 0.03, 0, 0.045, s * (D / 2 - 0.007), 0, 0, 0, 0.005); k.box('stahl', M, 0.03, 0.03, D + 0.016, s * (W / 2 - 0.007), 0.045, 0, 0, 0, 0, 0.005);
    for (const x of [-0.33, 0.33]) { k.box('stahl', M, 0.06, H - 0.08, 0.012, x, H / 2 + 0.02, s * (D / 2 + 0.004), 0, 0, 0, 0.003); for (let i = 0; i < 4; i++) k.kugel('stahl', M, 0.011, 1, 1, 0.6, x, 0.11 + i * 0.09, s * (D / 2 + 0.01)); }
    for (const z of [-1, 1]) { k.box('stahl', M, 0.05, H, 0.05, s * (W / 2 - 0.014), H / 2 + 0.02, z * (D / 2 - 0.014), 0, 0, 0, 0.008); k.box('poly', 0x17181a, 0.09, 0.03, 0.09, s * (W / 2 - 0.05), 0.015, z * (D / 2 - 0.05), 0, 0, 0, 0.006); }
    k.riemen('stahl', M, [[s * (W / 2 + 0.006), 0.31, -0.09], [s * (W / 2 + 0.03), 0.25, -0.085], [s * (W / 2 + 0.034), 0.23, 0], [s * (W / 2 + 0.03), 0.25, 0.085], [s * (W / 2 + 0.006), 0.31, 0.09]], 0.016, 0.016, [1, 0, 0]);
  }
  // Schild mit dem Zeichen
  k.cyl('stahl', M, 0.145, 0.15, 0.018, 0, 0.235, -D / 2 - 0.006, 40, Math.PI / 2); k.cyl('lack', 0x141517, 0.13, 0.13, 0.008, 0, 0.235, -D / 2 - 0.017, 40, Math.PI / 2);
  k.into(g);
  const zeichen = new THREE.Mesh(new THREE.ExtrudeGeometry(vieleck(ZEICHEN[kiste.id] || ZEICHEN.star), { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), ctx.toon(M, { metalness: 0.95, roughness: 0.25, surf: false }));
  zeichen.rotation.y = Math.PI; zeichen.position.set(0, 0.235, -D / 2 - 0.02); zeichen.castShadow = true; g.add(zeichen);
  // Licht aus der Truhe: leuchtende Fläche, erst beim Öffnen sichtbar
  const licht = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, D - 0.12), new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0, depthWrite: false })); licht.rotation.x = -Math.PI / 2; licht.position.y = H - 0.07; g.add(licht);
  // Deckel: flach gewölbt, Scharnier hinten
  const deckel = new THREE.Group(), L = bausatz(ctx); deckel.position.set(0, H + 0.008, D / 2); L.frame(lage(0, 0, -D / 2));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.9, z = Math.sin(a) * D * 0.405 * 1.52 / Math.sin(0.95) * 0.76, y = 0.05 + 0.13 * (Math.cos(a) - Math.cos(0.95)) / (1 - Math.cos(0.95)); L.box('lack', C, W, 0.035, D / 6.2, 0, y, z, a * 0.55, 0, 0, 0.008); for (const x of [-0.33, 0.33]) L.box('stahl', M, 0.06, 0.012, D / 6.2, x, y + 0.022, z, a * 0.55, 0, 0, 0.003); }
  for (const s of [-1, 1]) { L.box('lack', C, 0.035, 0.09, D - 0.03, s * (W / 2 - 0.02), 0.06, 0, 0, 0, 0, 0.008); L.box('lack', C, 0.035, 0.07, D * 0.62, s * (W / 2 - 0.02), 0.125, 0, 0, 0, 0, 0.008); L.box('stahl', M, W + 0.016, 0.034, 0.03, 0, 0.022, s * (D / 2 - 0.007), 0, 0, 0, 0.005); L.box('stahl', M, 0.03, 0.034, D + 0.016, s * (W / 2 - 0.007), 0.022, 0, 0, 0, 0, 0.005); L.cyl('stahl', 0x6c6e70, 0.014, 0.014, 0.12, s * 0.33, 0, D / 2 + 0.006, 12, 0, 0, Math.PI / 2); }
  L.box('stahl', M, 0.13, 0.1, 0.02, 0, -0.005, -D / 2 - 0.012, 0, 0, 0, 0.006); L.cyl('poly', 0x0d0e0f, 0.013, 0.013, 0.01, 0, 0.0, -D / 2 - 0.022, 14, Math.PI / 2); L.box('poly', 0x0d0e0f, 0.009, 0.03, 0.01, 0, -0.016, -D / 2 - 0.022);
  L.box('stoff', 0x1a1718, W - 0.09, 0.01, D - 0.09, 0, 0.03, 0); L.into(deckel); g.add(deckel);
  g.traverse(o => { if (o.isMesh && o !== licht) o.castShadow = o.receiveShadow = true; });
  g.userData = { name: kiste.name, footprint: 0.6, oeffnen(z) { deckel.rotation.x = z * 1.75; licht.material.opacity = Math.min(1, z * 1.6) * 0.9; } };
  return g;
}
const vorschau = (id, farbe, metall, z) => (ctx) => { const g = buildShopKiste(ctx, { id, farbe, metall, name: id }); g.userData.oeffnen(z); g.rotation.y = Math.PI + 0.45; return g; };
export const vorschauStar = vorschau('star', 0x6b2430, 0xc79a4a, 0), vorschauFlug = vorschau('flug', 0x2c4a66, 0xb3b8bb, 0), vorschauKlingen = vorschau('klingen', 0x24282b, 0xb5632c, 1);
