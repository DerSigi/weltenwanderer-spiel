// Das Basislager zwischen den Welten: Kulisse des Hauptmenüs. Die Figur steht in der Mitte, um sie herum liegen fünf Orte im Kreis, je 72° auseinander:
// das Portal (Spielen), die Werkbank (Waffen), das Zelt (Outfits), Tisch mit Feuer und Wegweiser (Karriere) und der Stand des Händlers (Shop).
// Zu jedem Reiter fährt die Kamera auf die Gegenseite, deshalb steht der passende Ort immer hinter der Figur. Aufbau wie in kulissen.js, die Bühne ist buehne.js.
// Das Bild der gewählten Karte steht im Portal: portal.setze({ farbe, bild }).
import * as THREE from 'three';
import { toon } from '../world/materials.js';
import { bevel } from '../modelDetails.js';
import { buildArch } from '../buildings/ruins.js';
import { buildCampfire } from '../buildings/outpost.js';
import { buildMarketStall } from '../buildings/village.js';
import { buildCrateStack, buildLogPile } from '../buildings/landmarks.js';
import { buildPineTree, buildBush, buildRockLarge, buildRockSmall, buildGrassTuft } from '../nature/nature.js';
import { createPortal } from '../game/portal.js';

const G = Math.PI / 180, PORTAL_R = 9.4, R = 6.6;
/** Orte: winkel = Richtung von der Mitte aus (0 = Norden, im Uhrzeigersinn), abstand = Mitte → Ort.
 *  kamera: ziel = Blickpunkt auf der Linie zum Ort (0 = Figur), weit = Abstand der Kamera davon, hoch und blick = Höhe der Kamera und des Blickpunkts, lampe = Licht [Farbe, Stärke, Höhe, vor dem Ort] */
export const ORTE = {
  portal: { winkel: 0, abstand: PORTAL_R, ziel: 0, weit: 6.5, hoch: 1.2, blick: 1.16, lampe: [0xd8efe8, 95, 3.6, 4.2] },
  werkbank: { winkel: -72 * G, abstand: R, ziel: 5.9, weit: 3.1, hoch: 1.66, blick: 1.28, lampe: [0xffc27a, 20, 2.2, 1.1] },
  zelt: { winkel: -144 * G, abstand: R, ziel: 0, weit: 6.3, hoch: 1.12, blick: 0.98, lampe: [0xffb468, 44, 1.9, 0.3] },
  tisch: { winkel: 144 * G, abstand: R, ziel: 5.2, weit: 5.6, hoch: 1.75, blick: 1.0, lampe: [0xffb060, 26, 1.7, 1.6] },
  stand: { winkel: 72 * G, abstand: R, ziel: 0, weit: 6.3, hoch: 1.12, blick: 0.98, lampe: [0xffbe78, 105, 2.3, 0.2] },
};
/** Punkt auf der Linie zu einem Ort: a Meter von der Mitte, s Meter nach rechts (von der Kamera aus gesehen) */
export const punkt = (o, a, s = 0) => [Math.sin(o.winkel) * a + Math.cos(o.winkel) * s, -Math.cos(o.winkel) * a + Math.sin(o.winkel) * s];

export const LAGER = {
  ohneMarken: true, sonne: [-0.62, 0.74, 0.3], licht: [0x9cc0e2, 2.6], kante: 0x6fe0cf, kanteFest: [0, 3.6, -6.8], umgebung: 0.7, fuehrung: 0.8, rueck: 0.85, weite: 26,
  himmel: [[.045, .115, .14], [.012, .038, .058], [.003, .010, .020], [.012, .026, .036], [.05, .10, .12], [.05, .09, .11], [0, 0, 0]], wolken: 0.55, sterne: 1.3,
  dunst: [[.012, .034, .043], [.02, .05, .06], [16, .016, .8]], strahlen: [.02, .04, .05], unscharf: 1.5, hell: 1.12, teilchen: [1.1, .75, .32], fall: 0,
  boden: { surf: 'erde', kachel: 0.42, staerke: 1, farbe: 0x4e4a40, nass: -0.3, rau: [.72, .92] },
  baue,
};

const kasten = (w, h, d, r = 0.015) => bevel(THREE, w, h, d, r), rohr = (r, l, n = 12, r2 = r) => new THREE.CylinderGeometry(r, r2, l, n);

function baue(K) {
  const S = K.S, M = {
    holz: toon(0x75593a, { surf: 'holz', kachel: 0.9, staerke: 1.1 }), dunkel: toon(0x43352a, { surf: 'holz', kachel: 0.9, staerke: 1.1 }), stahl: toon(0x3b4247, { surf: 'metall', metalness: 0.7, roughness: 0.45, kachel: 0.8, staerke: 0.6 }),
    messing: toon(0xa58546, { surf: 'metall', metalness: 0.8, roughness: 0.38, kachel: 1, staerke: 0.4 }), tuch: toon(0x8b8468, { surf: 'stoff', kachel: 1.5, staerke: 1.2, roughness: 0.92, side: THREE.DoubleSide }), decke: toon(0x7a3f2e, { surf: 'stoff', kachel: 2, staerke: 1.2, roughness: 0.95 }), blau: toon(0x2d5560, { surf: 'stoff', kachel: 2, staerke: 1.2, roughness: 0.95 }),
    papier: toon(0xc9c3a4, { surf: 'stoff', kachel: 3, staerke: 0.4, roughness: 0.95 }), leder: toon(0x4a2f20, { surf: 'leder', kachel: 1.6, staerke: 1, roughness: 0.65 }), oliv: toon(0x4a5038, { surf: 'polymer', kachel: 1.4, staerke: 0.6, roughness: 0.6 }), gummi: toon(0x14181a, { surf: 'polymer', roughness: 0.8 }),
    glut: K.leucht(9, 4.6, 1.5), hell: K.leucht(7, 4.8, 2.4),
  };
  /** Teile an einem Ort ablegen: x nach rechts, z zur Mitte hin */
  const am = (o, fn, a = o.abstand, s = 0, dreh = 0) => { const [x, z] = punkt(o, a, s); S.ort(x, 0, z, -o.winkel + dreh); fn(); S.ort(0, 0, 0); };
  const stelleAm = (o, fn, a, s = 0, dreh = 0, opt) => { const [x, z] = punkt(o, a, s); K.stelle(fn, x, z, -o.winkel + dreh, { stufe: 0, ...opt }); };
  const laterne = (x, y, z) => { S.t(M.messing, rohr(0.075, 0.03), x, y + 0.015, z); S.t(M.hell, rohr(0.03, 0.09, 10, 0.024), x, y + 0.1, z); for (let i = 0; i < 4; i++) S.t(M.messing, rohr(0.006, 0.17, 6), x + Math.cos(i * 1.571 + 0.785) * 0.06, y + 0.11, z + Math.sin(i * 1.571 + 0.785) * 0.06); S.t(M.messing, new THREE.ConeGeometry(0.085, 0.07, 14), x, y + 0.225, z); S.t(M.messing, new THREE.TorusGeometry(0.035, 0.005, 6, 14), x, y + 0.285, z); };

  // ---------- Portal im gebrochenen Torbogen ----------
  K.stelle((c) => buildArch({ ...c, ohneEfeu: true }), 0, -PORTAL_R - 0.35, 0, { stufe: 0, saat: 3, k: 0.98 });
  const portal = createPortal({ breite: 4.2, hoehe: 4.6, funken: 90 }); portal.position.set(0, 0.26, -PORTAL_R + 0.45); K.gruppe.add(portal);
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).scale(2.1, 2.3, 1), new THREE.MeshBasicMaterial({ colorWrite: false })); m.position.set(0, 2.61, -PORTAL_R + 0.44); K.gruppe.add(m); } // nur Tiefe: hält die Unschärfe der Ferne aus dem Portal
  for (const [x, z, k, s] of [[-4.9, -9.6, 1.0, 2], [5.2, -10.2, 1.25, 3], [-6.2, -11.6, 1.6, 1], [7.0, -12.7, 1.9, 2]]) K.stelle(buildRockLarge, x, z, x * 2, { k: k * 0.62, saat: s, stufe: 0, y: -0.1 });

  // ---------- Werkbank ----------
  am(ORTE.werkbank, () => {
    S.t(M.holz, kasten(2.7, 0.09, 0.95), 0, 0.93, 0); for (const x of [-1.2, 1.2]) for (const z of [-0.36, 0.36]) S.t(M.dunkel, kasten(0.12, 0.9, 0.12), x, 0.45, z); S.t(M.dunkel, kasten(2.4, 0.06, 0.7), 0, 0.3, 0); S.t(M.dunkel, kasten(2.4, 0.12, 0.05), 0, 0.82, 0.4);
    for (const x of [-1.3, 1.3]) S.t(M.dunkel, kasten(0.11, 2.5, 0.09), x, 1.25, -0.5); for (let i = 0; i < 6; i++) S.t(i % 2 ? M.holz : M.dunkel, kasten(2.62, 0.195, 0.03), 0, 1.12 + i * 0.2, -0.5);
    S.t(M.dunkel, kasten(2.9, 0.05, 1.0), 0, 2.5, -0.2, 0.16); // Dach
    for (const [x, l] of [[-1.05, 0.34], [-0.92, 0.28], [-0.8, 0.4], [-0.68, 0.24]]) { S.t(M.stahl, rohr(0.012, l, 8), x, 1.78 - l / 2, -0.46); S.t(M.decke, rohr(0.022, 0.12, 10), x, 1.78 - l - 0.04, -0.46); } // Schraubendreher
    S.t(M.stahl, rohr(0.02, 0.4), -0.42, 1.62, -0.45, 0, 0, 0.1); S.t(M.stahl, kasten(0.17, 0.07, 0.06), -0.44, 1.83, -0.45, 0, 0, 0.1); S.t(M.stahl, new THREE.TorusGeometry(0.1, 0.014, 8, 22), 0.82, 1.68, -0.46); S.t(M.gummi, new THREE.TorusGeometry(0.14, 0.02, 8, 24), 1.08, 1.6, -0.45);
    S.t(M.papier, kasten(0.42, 0.3, 0.006, 0.001), 0.36, 1.7, -0.47, 0, 0, -0.04); S.t(M.papier, kasten(0.2, 0.27, 0.006, 0.001), 0.02, 1.68, -0.47, 0, 0, 0.05);
    S.t(M.blau, kasten(1.35, 0.012, 0.62, 0.004), 0.08, 0.982, 0.06); // Matte
    S.t(M.stahl, kasten(0.2, 0.14, 0.26), -1.08, 1.05, 0.22); S.t(M.stahl, kasten(0.22, 0.12, 0.05), -1.08, 1.17, 0.36); S.t(M.stahl, kasten(0.22, 0.12, 0.05), -1.08, 1.17, 0.25); S.t(M.messing, rohr(0.012, 0.3), -1.08, 1.08, 0.46, 0, 0, Math.PI / 2); // Schraubstock
    S.t(M.oliv, kasten(0.4, 0.2, 0.22), 1.08, 1.08, -0.22); S.t(M.stahl, kasten(0.3, 0.02, 0.03), 1.08, 1.2, -0.22); S.t(M.oliv, kasten(0.75, 0.32, 0.42), -0.55, 0.49, 0); S.t(M.dunkel, kasten(0.62, 0.36, 0.5), 0.55, 0.51, 0);
    for (let i = 0; i < 5; i++) S.t(M.messing, rohr(0.012, 0.055, 8), 0.93 + i * 0.035, 1.0, 0.24 + (i % 2) * 0.03);
    S.t(M.stahl, rohr(0.008, 0.28, 6), 0, 2.33, 0.02); S.t(M.gummi, new THREE.ConeGeometry(0.17, 0.14, 20, 1, true), 0, 2.16, 0.02); S.t(M.hell, new THREE.SphereGeometry(0.045, 12, 8), 0, 2.12, 0.02);
  });
  stelleAm(ORTE.werkbank, buildCrateStack, R + 0.5, 2.7, -0.3, { k: 0.55, saat: 2 });

  // ---------- Zelt ----------
  am(ORTE.zelt, () => {
    const b = 1.9, h = 2.55, t = 1.7, l = Math.hypot(b, h - 0.5), w = Math.atan2(h - 0.5, b); // Hauszelt mit offener Vorderseite
    for (const s of [-1, 1]) { S.t(M.tuch, bahn(l + 0.18, t * 2, 0.05), s * b / 2, (h + 0.5) / 2, 0, 0, 0, -s * w); S.t(M.tuch, bahn(t * 2, 0.55, 0.02), s * b, 0.27, 0, Math.PI / 2, 0, Math.PI / 2); }
    { const f = new THREE.Shape([[-b, 0], [b, 0], [b, 0.5], [0, h], [-b, 0.5]].map(q => new THREE.Vector2(...q))); S.t(M.tuch, new THREE.ShapeGeometry(f), 0, 0, -t); }
    for (const s of [-1, 1]) { const f = new THREE.Shape([[s * b, 0], [s * b, 0.5], [s * 0.35, h - 0.45], [s * (b - 0.35), 0.35], [s * (b - 0.5), 0]].map(q => new THREE.Vector2(...q))); S.t(M.tuch, new THREE.ShapeGeometry(f), 0, 0, t); }
    for (const z of [-t + 0.06, t + 0.03]) S.t(M.dunkel, rohr(0.035, h), 0, h / 2, z); S.t(M.dunkel, rohr(0.03, t * 2 + 0.5), 0, h - 0.03, 0, Math.PI / 2);
    for (const s of [-1, 1]) for (const z of [-t, 0, t]) S.t(M.papier, rohr(0.006, 1.25, 5), s * (b + 0.5), 0.26, z, 0, 0, s * 1.15);
    S.t(M.dunkel, kasten(0.8, 0.3, 1.9), -1.2, 0.24, -0.35); S.t(M.decke, kasten(0.78, 0.12, 1.7, 0.05), -1.2, 0.44, -0.3); S.t(M.papier, kasten(0.6, 0.14, 0.35, 0.06), -1.2, 0.5, -1.05); // Feldbett
    S.t(M.leder, kasten(0.85, 0.42, 0.5, 0.04), 1.2, 0.22, -0.8); for (const x of [-0.25, 0.25]) S.t(M.messing, kasten(0.05, 0.44, 0.52, 0.01), 1.2 + x, 0.22, -0.8); laterne(1.2, 0.44, -0.8);
    S.t(M.dunkel, rohr(0.02, 1.7), 0.35, 1.75, -1.2, 0, 0, Math.PI / 2); for (const [x, m] of [[-0.2, M.oliv], [0.12, M.blau], [0.42, M.leder], [0.74, M.oliv]]) S.t(m, kasten(0.1, 0.85, 0.42, 0.04), x, 1.28, -1.2, 0, 0.25); // Kleiderstange
    S.t(M.hell, new THREE.SphereGeometry(0.05, 12, 8), 0, 1.98, 0.3); S.t(M.gummi, rohr(0.005, 0.5, 5), 0, 2.25, 0.3);
  });
  stelleAm(ORTE.zelt, buildLogPile, R + 0.6, -3.4, 0.5, { k: 0.6 });

  // ---------- Tisch, Lagerfeuer und Wegweiser ----------
  stelleAm(ORTE.tisch, buildCampfire, R + 1.1, 1.5, 0, { k: 0.8, saat: 2 });
  am(ORTE.tisch, () => {
    S.t(M.holz, kasten(1.5, 0.06, 0.85), 0, 0.78, 0); for (const s of [-1, 1]) for (const z of [-1, 1]) S.t(M.dunkel, kasten(0.07, 0.95, 0.07), s * 0.5, 0.39, 0, z * 0.6, 0, 0); S.t(M.dunkel, kasten(1.0, 0.05, 0.05), 0, 0.39, 0);
    S.t(M.papier, kasten(0.78, 0.006, 0.56, 0.001), -0.2, 0.815, 0.02, 0, 0.12); S.t(M.leder, kasten(0.2, 0.025, 0.28, 0.006), 0.4, 0.823, 0.12, 0, -0.35); S.t(M.messing, rohr(0.05, 0.016, 20), 0.02, 0.827, 0.2); laterne(-0.6, 0.81, -0.25); S.t(M.messing, rohr(0.035, 0.09, 14), 0.6, 0.855, -0.22);
  }, 4.7, -1.05, 0.2);
  am(ORTE.tisch, () => { // Wegweiser: je Pfeil eine Welt
    S.t(M.dunkel, rohr(0.07, 3.1, 10, 0.09), 0, 1.55, 0); S.t(M.dunkel, new THREE.ConeGeometry(0.1, 0.16, 10), 0, 3.17, 0);
    [[2.85, 0.35, 1.0, 1], [2.55, -0.3, 0.86, -1], [2.25, 0.15, 1.1, 1], [1.97, 0.5, 0.8, -1], [1.7, -0.45, 0.95, 1]].forEach(([y, ry, l, s], i) => { const f = new THREE.Shape([[0.02, -0.095], [l - 0.13, -0.095], [l, 0], [l - 0.13, 0.095], [0.02, 0.095]].map(q => new THREE.Vector2(q[0] * s, q[1]))); S.t(i % 2 ? M.holz : M.dunkel, new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: false }), 0, y, 0.07, 0, ry * 0.5, i % 2 ? 0.03 : -0.02); });
  }, R + 0.9, -0.75, -0.15);
  for (const [a, s, d] of [[R + 0.1, 2.9, 0.9], [R + 2.3, 0.2, -0.3]]) stelleAm(ORTE.tisch, buildLogPile, a, s, d, { k: 0.42 });

  // ---------- Stand des Händlers ----------
  stelleAm(ORTE.stand, buildMarketStall, R + 0.5, 0, 0, { saat: 3 });
  am(ORTE.stand, () => { laterne(-1.2, 0.98, 0.7); laterne(1.25, 0.98, 0.6); S.t(M.hell, new THREE.SphereGeometry(0.05, 12, 8), 0, 2.15, 0.5); S.t(M.gummi, rohr(0.005, 0.4, 5), 0, 2.38, 0.5); S.t(M.leder, kasten(0.8, 0.4, 0.5, 0.04), -2.3, 0.2, 0.6, 0, 0.3); S.t(M.oliv, kasten(0.9, 0.45, 0.55, 0.03), 2.4, 0.23, 0.4, 0, -0.25); S.t(M.oliv, kasten(0.7, 0.32, 0.45, 0.03), 2.38, 0.62, 0.38, 0, -0.1); }, R + 0.5);

  // ---------- Umgebung: Lichtung im Kiefernwald auf einer Hochebene ----------
  const frei = (x, z) => { const r = Math.hypot(x, z); if (r < 11.5) return true; return Object.values(ORTE).some(o => { const [ox, oz] = punkt(o, 1); return x * ox + z * oz > r * 0.985 && r < 15; }); };
  K.streue(buildPineTree, 54, [-46, 46, -46, 46], { gross: [0.8, 1.35], aus: frei, frei: 12, stufe: 1, arten: 3 });
  K.streue(buildRockLarge, 12, [-26, 26, -26, 26], { gross: [0.5, 1.1], aus: frei, frei: 12, stufe: 1 });
  const amRand = (x, z) => { const r = Math.hypot(x, z); return r < 7.4 || Object.values(ORTE).some(o => { const [ox, oz] = punkt(o, o.abstand); return Math.hypot(x - ox, z - oz) < 2.9; }); };
  K.streue(buildBush, 12, [-13, 13, -13, 13], { gross: [0.5, 0.9], aus: amRand, stufe: 0 }); K.streue(buildRockSmall, 26, [-12, 12, -12, 12], { gross: [0.5, 1.2], aus: amRand, stufe: 0 });
  K.streue(buildGrassTuft, 150, [-14, 14, -14, 14], { gross: [0.7, 1.3], frei: 4.6, stufe: 0, aus: (x, z) => Object.values(ORTE).some(o => { const [ox, oz] = punkt(o, o.abstand); return Math.hypot(x - ox, z - oz) < 1.7; }) });
  bergring(K);

  /** Was die Bühne sonst noch braucht: Portal zum Einfärben, Platz der Waffe auf der Werkbank, Bewegung je Bild */
  const [wx, wz] = punkt(ORTE.werkbank, ORTE.werkbank.abstand - 0.06), waffenplatz = new THREE.Group(); waffenplatz.position.set(wx, 1.3, wz); waffenplatz.rotation.y = -ORTE.werkbank.winkel; K.gruppe.add(waffenplatz);
  K.mit = { portal, waffenplatz, update: (t) => portal.update(t), ende: () => { waffenplatz.clear(); portal.dispose(); } };
}

/** Durchhängende Stoffbahn b × t, liegt waagrecht */
function bahn(b, t, tief) { const g = new THREE.PlaneGeometry(b, t, 8, 10).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -Math.sin((p.getX(i) / b + 0.5) * Math.PI) * tief * (0.6 + 0.4 * Math.cos(p.getZ(i) / t * 12.6))); g.computeVertexNormals(); return g; }

/** Bergkette rundherum, zwei Ringe als Silhouetten mit Schneekanten */
function bergring(K) {
  const h1 = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5; return s - Math.floor(s); }, r1 = (x, per) => { const i = Math.floor(x), f = x - i, w = (q) => h1(((q % per) + per) % per + per * 7); return w(i) + (w(i + 1) - w(i)) * f * f * (3 - 2 * f); };
  for (const [r, hoch, fuss, spitze, saat] of [[125, 30, 0x0b1a20, 0x16303a, 0], [230, 78, 0x0d222a, 0x37606c, 3]]) {
    const n = 360, pos = [], farbe = [], ix = [], a = new THREE.Color(fuss), b = new THREE.Color(spitze);
    for (let i = 0; i <= n; i++) {
      const u = i / n, w = u * Math.PI * 2, y = hoch * (0.22 + 0.42 * (1 - Math.abs(2 * r1(u * 17 + saat, 17) - 1)) + 0.24 * (1 - Math.abs(2 * r1(u * 47 + saat, 47) - 1)) + 0.08 * r1(u * 180, 180));
      for (const [k, dy] of [[0, -3], [0.55, y * 0.55], [1, y]]) { pos.push(Math.sin(w) * (r + k * hoch * 0.7), dy, -Math.cos(w) * (r + k * hoch * 0.7)); const c = a.clone().lerp(b, k * k * (0.5 + 0.5 * r1(u * 90, 90))); farbe.push(c.r, c.g, c.b); }
      if (i < n) for (let k = 0; k < 2; k++) { const p = i * 3 + k; ix.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3)); g.setIndex(ix);
    K.netz(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }
}
