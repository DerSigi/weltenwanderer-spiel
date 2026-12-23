// Außenanlagen der Karten nach echten Orten: Zäune, Hecken, Brunnen, Bäume, Betonsperren. fn(ctx) → Group wie in src/buildings/stadtmoebel.js.
// Lange Seite entlang +X, Vorderseite +Z. Kürzel stehen unten in FREIRAUM.
import { sammler, alsStoff } from '../baukasten.js';
import { FARBEN as F, stelle } from './dinge.js';
import { flagge, tafel } from './bilder.js';
import { buildOakTree, buildPineTree, buildBirchTree, buildBush } from '../../nature/nature.js';
import { buildLighthouse, buildWaterTower } from '../landmarks.js';
import { buildWatchtower } from '../outpost.js';

const teil = (name, footprint, bau, extra = {}) => (ctx) => {
  const { THREE: T } = ctx, g = new T.Group(), S = sammler(ctx), nah = !ctx.stufe, fern = ctx.stufe === 2 && !ctx.nurKollision; S.mauer = false; S.ruhig = true;
  const p = (f, b, h, t, x, y, z, dreh = null, mod = S.modus) => { const G = new T.BoxGeometry(b, h, t); dreh ? S.setz(f, G, [x, y, z], dreh) : S.add(f, G.translate(x, y, z), mod); };
  const rund = (f, r0, r1, h, x, y, z, n = 16) => S.add(f, new T.CylinderGeometry(r0, r1, h, n).translate(x, y, z));
  bau({ T, S, g, nah, fern, p, rund, optik: (fn) => S.als('optik', fn), nur: (b, h, t, x, y, z) => S.add(F.beton, new T.BoxGeometry(b, h, t).translate(x, y, z), 'nur'), z: S.z, ctx });
  S.fertig(g); g.userData = { name, footprint, ...extra }; return g;
};
/** Einrichtungsgegenstand aus dinge.js im Freien. */
const ding = (name, footprint, ...mehr) => (ctx) => { const { THREE: T } = ctx, g = new T.Group(), S = sammler(ctx); S.mauer = false; S.ruhig = true; stelle({ T, S, g, ctx, nah: (ctx.stufe || 0) < 2 }, name, 0, 0, 0, 0, mehr); S.fertig(g); g.userData = { name, footprint }; return g; };
/** Fertiges Modell übernehmen: alles nur Optik, dazu ein fester Stamm. */
const baum = (fn, name, r, h, k = 1) => (ctx) => {
  const { THREE: T } = ctx, g = new T.Group(); if (!ctx.nurKollision) { const b = fn({ ...ctx, far: ctx.stufe > 0 }); b.scale.setScalar(k); b.traverse(o => { if (o.isMesh) o.userData = { ...o.userData, optik: true }; }); g.add(b); }
  if (r) { const m = new T.Mesh(new T.CylinderGeometry(r * k, r * k * 1.2, h * k, 7).translate(0, h * k / 2 - 0.2, 0), ctx.toon(0x5a5146, { surf: 'rinde' })); m.visible = false; g.add(m); }
  g.userData = { name, footprint: 4 * k }; return g;
};
const hecke = (l, h, t) => teil('Hecke', l / 2, ({ T, S, p, nah, optik, z }) => { p(F.laub, l, h, t, 0, h / 2, 0); if (nah) optik(() => { const n = Math.round(l * h * 16); for (let i = 0; i < n; i++) { const s = z() < 0.5 ? -1 : 1, oben = z() < 0.3; S.setz(F.laub, new T.IcosahedronGeometry(0.1 + z() * 0.09, 0), [(z() - 0.5) * l, oben ? h : z() * h, oben ? (z() - 0.5) * t : s * t / 2], [z() * 3, z() * 3, 0], [1.3, 0.75, 1]); } }); });

/** Marktbude: Rückwand, Seiten, Theke und Dach fest, Waren und Schild nur Optik. */
function bude(farbe, schrift) {
  return teil('Bude', 2.4, ({ T, S, g, p, optik, nah, ctx, z }) => {
    p(F.eiche, 4, 2.6, 0.18, 0, 1.3, -1.3); for (const x of [-1.92, 1.92]) { p(F.eiche, 0.16, 2.6, 1.3, x, 1.3, -0.65); p(F.eiche, 0.16, 2.6, 0.16, x, 1.3, 1.2); }
    p(F.nussbaum, 4, 1.05, 0.5, 0, 0.525, 1.05); p(farbe, 4.5, 0.16, 3.2, 0, 2.68, 0);
    optik(() => {
      for (let i = 0; i < 9; i++) { p(i % 2 ? F.lackweiss : farbe, 0.5, 0.06, 3.24, -2 + i * 0.5, 2.79, 0); p(i % 2 ? F.lackweiss : farbe, 0.5, 0.35, 0.05, -2 + i * 0.5, 2.43, 1.62); }
      const m = !ctx.nurKollision && tafel(schrift, 2.8, 0.5, { grund: '#f2ead2', schrift: '#5a1a14' });
      if (m) { const q = new T.Mesh(new T.PlaneGeometry(2.8, 0.5).translate(0, 3.15, 1.62), m); q.userData.optik = true; g.add(q); }
      if (nah) for (let i = 0; i < 14; i++) p([F.teppichrot, F.teppichgold, F.cremestoff, F.leder][i % 4], 0.18, 0.12 + z() * 0.2, 0.18, -1.7 + i * 0.26, 1.15, 0.95 + z() * 0.2);
    });
  });
}

export const FREIRAUM = {
  // Zaun aus Eisenstäben auf Steinsockel, 6 m
  zaun: teil('Zaun', 3.1, ({ p, optik, nur, nah, fern, S, T }) => { nur(6, 3, 0.3, 0, 1.5, 0); optik(() => { p(F.sandstein, 6, 0.45, 0.4, 0, 0.225, 0); p(F.sandstein, 0.6, 2.7, 0.6, -3, 1.35, 0); p(F.sandstein, 0.74, 0.12, 0.74, -3, 2.76, 0); if (fern) { return; } for (const y of [0.62, 2.25]) p(F.dunkel, 5.4, 0.05, 0.05, 0, y, 0); for (let i = 0; i < (nah ? 36 : 18); i++) { const x = -2.62 + i * (nah ? 0.15 : 0.3); p(F.dunkel, 0.026, 2.05, 0.026, x, 1.45, 0); if (nah) S.add(F.gold, new T.ConeGeometry(0.03, 0.12, 4).translate(x, 2.53, 0)); } }); }),
  mauer: teil('Mauer', 3.1, ({ p, optik }) => { p(F.haft, 6, 4.2, 0.5, 0, 2.1, 0); optik(() => { p(F.haft, 6.02, 0.2, 0.7, 0, 4.25, 0); p(F.haft, 0.5, 4.2, 0.7, -2.75, 2.1, 0); p(F.dunkel, 6, 0.03, 0.03, 0, 4.6, 0.12); p(F.dunkel, 6, 0.03, 0.03, 0, 4.8, 0.2); for (const x of [-2.6, 0, 2.6]) p(F.dunkel, 0.05, 0.6, 0.05, x, 4.6, 0.1, [0.4, 0, 0]); }); }),
  hecke: hecke(4, 1.15, 0.9), heckehoch: hecke(4, 3, 1.1),
  betonwand: teil('Betonsperre', 1.6, ({ p, optik, nah }) => { p(F.beton, 3, 0.4, 1.2, 0, 0.2, 0); p(F.beton, 3, 2.6, 0.32, 0, 1.5, 0); optik(() => { p(F.orange, 3.02, 0.12, 0.34, 0, 1.2, 0); if (nah) for (const x of [-1, 1]) p(F.dunkel, 0.12, 0.08, 0.12, x, 2.83, 0); }); }),
  poller: teil('Poller', 0.4, ({ rund, optik }) => { rund(F.stahl, 0.13, 0.15, 1, 0, 0.5, 0); optik(() => rund(F.gold, 0.14, 0.14, 0.06, 0, 0.86, 0)); }),
  brunnen: teil('Springbrunnen', 5.2, ({ T, S, rund, optik, nah, z }) => {
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; S.setz(F.kalkstein, new T.BoxGeometry(1.65, 0.62, 0.5), [Math.cos(a) * 5, 0.31, Math.sin(a) * 5], [0, -a + Math.PI / 2, 0]); }
    rund(F.kalkstein, 0.5, 0.8, 1.2, 0, 0.6, 0); rund(F.kalkstein, 1.5, 0.5, 0.35, 0, 1.35, 0, 24); optik(() => { rund(F.wasser, 4.85, 4.85, 0.1, 0, 0.36, 0, 32); rund(F.wasser, 1.35, 1.35, 0.03, 0, 1.52, 0, 24); if (nah) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 1.1 : 3.2, h = i % 2 ? 2.7 : 1.9, C = new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(a) * 0.12, 1.5, Math.sin(a) * 0.12), new T.Vector3(Math.cos(a) * r * 0.55, h + 1, Math.sin(a) * r * 0.55), new T.Vector3(Math.cos(a) * r, i % 2 ? 1.5 : 0.4, Math.sin(a) * r)); S.add(F.gischt, new T.TubeGeometry(C, 10, 0.011, 4)); } }); }),
  beet: teil('Blumenbeet', 1.6, ({ T, S, p, optik, nah, z }) => optik(() => { p(F.sandstein, 3, 0.18, 1.4, 0, 0.07, 0); p(F.laub, 2.8, 0.3, 1.2, 0, 0.16, 0); if (nah) for (let i = 0; i < 60; i++) S.setz([F.teppichrot, F.cremestoff, F.teppichgold][i % 3], new T.IcosahedronGeometry(0.07, 0), [(z() - 0.5) * 2.7, 0.33 + z() * 0.1, (z() - 0.5) * 1.1]); })),
  fahnenmast: teil('Fahnenmast', 1, ({ T, S, g, rund, optik, ctx }) => { rund(F.weiss, 0.05, 0.09, 11, 0, 5.5, 0, 10); optik(() => { S.add(F.gold, new T.SphereGeometry(0.12, 8, 6).translate(0, 11.05, 0)); const m = !ctx.nurKollision && flagge('us'); if (m) { const G = new T.PlaneGeometry(3, 1.6, 14, 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin((P.getX(i) + 1.5) * 2.6) * 0.16 * (P.getX(i) + 1.5) / 3); G.computeVertexNormals(); const q = new T.Mesh(G.translate(1.55, 10, 0), m); q.userData.optik = true; q.castShadow = true; g.add(q); } }); }),
  wachhaus: teil('Wachhaus', 2, ({ p, optik, nah }) => { for (const [b, t, x, z] of [[2.6, 0.15, 0, -1.2], [0.15, 2.4, -1.25, 0], [0.15, 2.4, 1.25, 0]]) { p(F.weiss, b, 1, t, x, 0.5, z); p(F.weiss, b, 0.4, t, x, 2.5, z); } for (const x of [-1.22, 1.22]) for (const z of [-1.2, 1.2]) p(F.weiss, 0.18, 2.7, 0.18, x, 1.35, z); p(F.schiefer, 3.1, 0.2, 3, 0, 2.8, 0); optik(() => { if (nah) { p(F.glas, 0.03, 1.25, 2.1, -1.25, 1.65, 0); p(F.glas, 0.03, 1.25, 2.1, 1.25, 1.65, 0); p(F.eiche, 2, 0.05, 0.6, 0, 1, -0.8); } }); }),
  kantinentisch: ding('kantinentisch', 1.6), statue: ding('statue', 1.2, 0, 1.3), statue2: ding('statue', 1.2, 1, 1.3), kistenstapel: ding('hochkisten', 1.2), kisten: ding('kisten', 1), sandsack: ding('sandsack', 1.4), detektor: ding('detektor', 0.8),
  // ---- Oktoberfest ----
  // Festbude mit gestreiftem Dach und Theke, Vorderseite +z
  bude: bude(F.teppichrot, 'BRATWURST'), bude2: bude(F.teppichblau, 'LEBKUCHEN'),
  maibaum: teil('Maibaum', 1.2, ({ T, S, p, rund, optik, nah }) => { rund(F.lackweiss, 0.22, 0.36, 18, 0, 9, 0, 14); S.add(F.laub, new T.TorusGeometry(1.5, 0.22, 8, 28).rotateX(Math.PI / 2).translate(0, 14, 0), 'nur'); S.add(F.laub, new T.ConeGeometry(0.8, 2, 10).translate(0, 18.8, 0), 'nur'); optik(() => { for (let i = 0; i < 30; i++) S.setz(F.teppichblau, new T.BoxGeometry(0.62 - i * 0.008, 0.28, 0.14), [0, 0.8 + i * 0.57, 0], [0, i * 0.9, 0.35]); S.add(F.laub, new T.TorusGeometry(1.5, 0.22, 8, 28).rotateX(Math.PI / 2).translate(0, 14, 0)); S.add(F.laub, new T.ConeGeometry(0.8, 2, 10).translate(0, 18.8, 0)); if (nah) for (const y of [6, 9, 12]) for (const s of [-1, 1]) { p(F.stahl, 1.8, 0.06, 0.06, s * 0.9, y, 0); p([F.teppichrot, F.teppichgold, F.teppichblau][y / 3 - 2], 0.7, 0.7, 0.06, s * 1.5, y - 0.42, 0); } }); }),
  // Kettenkarussell: Drehscheibe zum Draufsteigen, Mast, Dach und hängende Sitze
  karussell: teil('Karussell', 6, ({ T, S, p, rund, optik, nah }) => { rund(F.eiche, 5.2, 5.4, 0.4, 0, 0.2, 0, 28); rund(F.teppichrot, 1.3, 1.3, 5, 0, 2.9, 0, 18); rund(F.gold, 5.6, 5.6, 0.3, 0, 5.5, 0, 28); S.add(F.teppichrot, new T.ConeGeometry(5.8, 2, 28).translate(0, 6.65, 0), 'nur'); optik(() => { S.add(F.teppichrot, new T.ConeGeometry(5.8, 2, 28).translate(0, 6.65, 0)); S.add(F.gold, new T.SphereGeometry(0.3, 10, 8).translate(0, 7.8, 0)); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; S.add(F.leuchte, new T.SphereGeometry(0.1, 6, 5).translate(Math.cos(a) * 5.6, 5.3, Math.sin(a) * 5.6)); } if (nah) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.cos(a) * 4.4, z = Math.sin(a) * 4.4; for (const d of [-0.22, 0.22]) p(F.stahl, 0.025, 4, 0.025, x + d, 3.4, z); S.setz([F.teppichblau, F.teppichgold, F.teppichgruen][i % 3], new T.BoxGeometry(0.6, 0.12, 0.45), [x, 1.38, z], [0, -a, 0]); S.setz([F.teppichblau, F.teppichgold, F.teppichgruen][i % 3], new T.BoxGeometry(0.1, 0.55, 0.45), [x - Math.cos(a) * 0.28, 1.65, z - Math.sin(a) * 0.28], [0, -a, 0]); } }); }),
  // Riesenrad: Rad in der x-y-Ebene, Stützen und Kassenpodest fest, Gondeln über Kopfhöhe
  riesenrad: teil('Riesenrad', 13, ({ T, S, p, rund, optik, nah, fern }) => { const M = 15, R = 12; for (const z of [-1.8, 1.8]) for (const s of [-1, 1]) { const l = Math.hypot(6, M); S.setz(F.lackweiss, new T.BoxGeometry(0.5, l, 0.5), [s * 3, M / 2, z], [0, 0, s * Math.atan2(6, M)]); p(F.beton, 1.4, 0.7, 1.4, s * 6, 0.35, z); } p(F.eiche, 7, 0.4, 3.2, 0, 0.2, 0); rund(F.stahl, 0.6, 0.6, 0.6, 0, M, 0, 16); p(F.stahl, 0.3, 0.3, 4, 0, M, 0);
    for (const z of [-0.9, 0.9]) S.add(F.beton, new T.TorusGeometry(R, 0.2, 6, 48).translate(0, M, z), 'nur'); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p(F.beton, 1.9, 1.2, 1.7, Math.cos(a) * R, M + Math.sin(a) * R - 0.9, 0, null, 'nur'); }
    optik(() => { for (const z of [-0.9, 0.9]) S.add(F.teppichrot, new T.TorusGeometry(R, 0.14, 6, fern ? 24 : 64).translate(0, M, z)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = Math.cos(a) * R, y = M + Math.sin(a) * R; if (nah) for (const z of [-0.9, 0.9]) S.setz(F.lackweiss, new T.BoxGeometry(R, 0.09, 0.09), [Math.cos(a) * R / 2, M + Math.sin(a) * R / 2, z], [0, 0, a]); p([F.teppichblau, F.teppichgold, F.teppichrot, F.teppichgruen][i % 4], 1.7, 1, 1.5, x, y - 1.2, 0); p(F.lackweiss, 1.9, 0.14, 1.7, x, y - 0.1, 0); for (const s of [-0.7, 0.7]) p(F.stahl, 0.07, 1, 0.07, x + s, y - 0.55, 0); S.add(F.leuchte, new T.SphereGeometry(0.16, 6, 5).translate(x, y, 1.05)); } }); }),
  // ---- Bahnhof ----
  // Gleis: Schotterbett nur als Optik, 40 m
  gleis: teil('Gleis', 20, ({ p, optik, nah }) => optik(() => { p(F.estrich, 40, 0.04, 3.4, 0, 0.02, 0); for (const z of [-0.72, 0.72]) p(F.blank, 40, 0.09, 0.08, 0, 0.1, z); if (nah) for (let x = -19.6; x < 20; x += 0.7) p(F.nussbaum, 0.26, 0.05, 2.5, x, 0.055, 0); })),
  // Offener Waggon, 16 m: begehbar durch je zwei Türen auf beiden Seiten und die Enden
  waggon: teil('Waggon', 8.4, ({ p, rund, optik, nah }) => {
    p(F.stahl, 16, 0.3, 3, 0, 0.2, 0); p(F.gruenstahl, 16.2, 0.2, 3.2, 0, 3.2, 0);
    for (const z of [-1.45, 1.45]) { for (const [x, b] of [[-7, 2], [0, 8], [7, 2]]) { p(F.gruenstahl, b, 1, 0.1, x, 0.85, z); p(F.gruenstahl, b, 0.5, 0.1, x, 2.85, z); } for (const x of [-8, -6, -4, -2, 0, 2, 4, 6, 8]) p(F.gruenstahl, 0.14, 1.25, 0.1, Math.sign(x) * Math.min(7.93, Math.abs(x)), 1.98, z); }
    for (const x of [-7.95, 7.95]) for (const z of [-1.05, 1.05]) p(F.gruenstahl, 0.1, 2.8, 0.9, x, 1.75, z);
    for (const x of [-2.4, 0, 2.4]) p(F.lederrot, 0.6, 0.55, 1, x, 0.62, -0.9);
    optik(() => { for (const z of [-1.52, 1.52]) p(F.gold, 8, 0.08, 0.02, 0, 1.25, z); if (nah) for (const x of [-6, -4.8, 4.8, 6]) for (const z of [-1.1, 1.1]) rund(F.dunkel, 0.34, 0.34, 0.2, x, 0.1, z); p(F.leuchte, 14, 0.04, 0.3, 0, 3.07, 0); });
  }),
  // ---- Ägypten ----
  // Pylon: mächtiger, nach oben schmalerer Turm mit Kehlgesims und Reliefbändern
  pylon: teil('Pylon', 6.5, ({ p, optik }) => { for (let i = 0; i < 6; i++) p(F.sandstein, 11 - i * 0.5, 2, 4.4 - i * 0.3, 0, 1 + i * 2, 0); p(F.kalkstein, 9.2, 0.6, 3.6, 0, 12.3, 0); optik(() => { for (const s of [-1, 1]) for (let i = 1; i < 6; i += 2) { p(F.teppichgold, 11 - i * 0.5 - 0.6, 0.25, 0.04, 0, 0.5 + i * 2, s * (2.2 - i * 0.15 + 0.02)); for (let x = -3; x <= 3; x += 1.5) p(F.lederrot, 0.35, 0.9, 0.04, x, 1.35 + i * 2, s * (2.2 - i * 0.15 + 0.02)); } }); }),
  obelisk: teil('Obelisk', 1.4, ({ T, S, p, optik }) => { p(F.granit, 2.2, 0.9, 2.2, 0, 0.45, 0); for (let i = 0; i < 5; i++) p(F.marmorrot, 1.2 - i * 0.11, 2.2, 1.2 - i * 0.11, 0, 2 + i * 2.2, 0); S.add(F.gold, new T.ConeGeometry(0.54, 1, 4).rotateY(Math.PI / 4).translate(0, 12.4, 0)); }),
  // Sphinx auf Sockel, Blick nach +z
  sphinx: teil('Sphinx', 2.4, ({ T, S, p, optik }) => { p(F.granit, 2, 0.9, 4, 0, 0.45, 0); p(F.sandstein, 1.2, 0.9, 2.6, 0, 1.35, -0.5); p(F.sandstein, 1, 1.5, 0.9, 0, 1.65, 0.9); for (const x of [-0.42, 0.42]) p(F.sandstein, 0.34, 0.3, 1.2, x, 1.05, 1.45); p(F.sandstein, 0.7, 0.75, 0.7, 0, 2.75, 0.95); optik(() => { p(F.teppichgold, 1.15, 0.9, 0.35, 0, 2.6, 0.62); for (const x of [-0.45, 0.45]) p(F.teppichblau, 0.22, 0.9, 0.4, x, 2.3, 0.9); }); }),
  // Stufenpyramide: jede Stufe 40 cm, also zu Fuß bis zur Spitze
  pyramide: teil('Pyramide', 10, ({ p, optik }) => { for (let i = 0; i < 18; i++) { const b = 18 - i * 0.9; p(i % 2 ? F.sandstein : F.kalkstein, b, 0.4, b, 0, 0.2 + i * 0.4, 0); } optik(() => p(F.gold, 1.2, 0.04, 1.2, 0, 7.22, 0)); }),
  palme: teil('Palme', 2.5, ({ T, S, rund, p, optik, nah, z }) => { let x = 0; for (let i = 0; i < 8; i++) { rund(F.nussbaum, 0.2 - i * 0.008, 0.24 - i * 0.008, 0.8, x, 0.4 + i * 0.75, 0, 8); x += i * 0.018; } S.add(F.laub, new T.CylinderGeometry(2.4, 2.4, 0.7, 12).translate(x, 6.3, 0), 'nur'); optik(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; for (let k = 0; k < 4; k++) { const r = 0.45 + k * 0.62; S.setz(F.laub, new T.BoxGeometry(0.75, 0.05, 0.62 - k * 0.11), [x + Math.cos(a) * r, 6.35 + [0.3, 0.38, 0.18, -0.25][k], Math.sin(a) * r], [0, -a, [0.3, 0, -0.45, -0.8][k]]); } } if (nah) for (let i = 0; i < 5; i++) S.add(F.teppichgold, new T.SphereGeometry(0.16, 7, 6).translate(x + Math.cos(i * 1.3) * 0.28, 6, Math.sin(i * 1.3) * 0.28)); }); }),
  // Trümmer einer Säule: Stumpf und liegende Trommeln als Deckung
  saeulenrest: teil('Säulenrest', 2, ({ T, S, rund }) => { rund(F.sandstein, 0.7, 0.8, 2.2, -0.9, 1.1, 0, 14); for (const [x, z, a] of [[0.7, 0.4, 0.4], [1.5, -0.7, 1.3]]) S.setz(F.sandstein, new T.CylinderGeometry(0.6, 0.6, 1.1, 14), [x, 0.6, z], [Math.PI / 2, a, 0]); }),
  // Zelt der Ausgräber: offen, Vorderseite +z
  grabzelt: teil('Zelt', 2.6, ({ p, optik }) => { p(F.cremestoff, 4, 2, 0.1, 0, 1, -1.4); for (const x of [-1.95, 1.95]) { p(F.cremestoff, 0.1, 1.1, 2.8, x, 0.55, 0); p(F.nussbaum, 0.1, 2.3, 0.1, x, 1.15, 1.4); } for (const s of [-1, 1]) p(F.cremestoff, 4.3, 0.08, 1.7, 0, 2.5, s * 0.75, [s * 0.32, 0, 0]); }),
  // ---- Japan ----
  torii: teil('Torii', 3.6, ({ T, S, p, rund, optik }) => { for (const x of [-2.4, 2.4]) { rund(F.teppichrot, 0.24, 0.3, 4.6, x, 2.3, 0, 12); rund(F.schwarz, 0.36, 0.36, 0.35, x, 0.17, 0, 12); } p(F.teppichrot, 5.6, 0.3, 0.3, 0, 3.7, 0); p(F.teppichrot, 6.2, 0.35, 0.45, 0, 4.6, 0); p(F.schwarz, 6.8, 0.22, 0.6, 0, 4.9, 0); optik(() => p(F.gold, 0.5, 0.6, 0.08, 0, 4.15, 0)); }),
  steinlaterne: teil('Steinlaterne', 0.6, ({ T, S, p, rund, optik }) => { p(F.granit, 0.8, 0.25, 0.8, 0, 0.12, 0); rund(F.granit, 0.14, 0.2, 0.9, 0, 0.7, 0, 8); p(F.granit, 0.62, 0.14, 0.62, 0, 1.2, 0); p(F.leuchte, 0.32, 0.34, 0.32, 0, 1.44, 0); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) p(F.granit, 0.08, 0.36, 0.08, x, 1.45, z); S.add(F.granit, new T.ConeGeometry(0.62, 0.4, 4).rotateY(Math.PI / 4).translate(0, 1.82, 0)); }),
  // Kirschbaum in voller Blüte: fester Stamm, Krone über Kopfhöhe
  sakura: teil('Kirschbaum', 3.2, ({ T, S, rund, optik, nah, z }) => { const rosa = alsStoff(0xf0b8c8, 'hecke'), hell = alsStoff(0xf8d8e0, 'hecke'); rund(F.nussbaum, 0.24, 0.36, 3.2, 0, 1.6, 0, 9); const kronen = [[0, 4.4, 0, 1.9], [1.5, 3.9, 0.4, 1.2], [-1.4, 4, -0.5, 1.3], [0.3, 3.8, -1.4, 1.1], [-0.4, 3.9, 1.4, 1.2]]; S.add(F.nussbaum, new T.CylinderGeometry(2.3, 2.3, 3.2, 10).translate(0, 4.6, 0), 'nur'); optik(() => { for (const [x, y, q, r] of kronen) { S.add(rosa, new T.IcosahedronGeometry(r * 0.85, 1).translate(x, y, q)); if (nah) for (let i = 0; i < 26; i++) { const a = z() * 6.28, b = z() * 3.14 - 1.57; S.setz(i % 2 ? rosa : hell, new T.IcosahedronGeometry(0.22 + z() * 0.18, 0), [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r, q + Math.sin(a) * Math.cos(b) * r], [z() * 3, z() * 3, 0]); } } if (nah) for (let i = 0; i < 60; i++) S.setz(hell, new T.BoxGeometry(0.09, 0.008, 0.09), [(z() - 0.5) * 6, 0.02, (z() - 0.5) * 6], [0, z() * 6, 0]); }); }),
  // Lehmmauer mit Ziegelkappe und Schießscharten, 6 m
  burgmauer: teil('Burgmauer', 3.1, ({ p, optik }) => { p(F.granit, 6, 1.2, 0.9, 0, 0.6, 0); p(F.weiss, 6, 2.4, 0.5, 0, 2.4, 0); for (const s of [-1, 1]) p(F.schiefer, 6.05, 0.12, 0.62, 0, 3.78, s * 0.27, [s * 0.45, 0, 0]); optik(() => { for (const s of [-1, 1]) for (const x of [-2, 0, 2]) p(F.dunkel, 0.22, 0.4, 0.02, x, 2.5, s * 0.26); }); }),
  // Bogenbrücke über den Koiteich: Stufen von 25 cm, zu Fuß begehbar
  koibruecke: teil('Brücke', 4.5, ({ p, optik, nah, z }) => { [0.25, 0.5, 0.75, 1].forEach((h, i) => { for (const s of [-1, 1]) p(F.teppichrot, 0.55, h, 2.2, s * (2.65 - i * 0.55), h / 2, 0); }); p(F.teppichrot, 2.2, 1, 2.2, 0, 0.5, 0); for (const zz of [-1.15, 1.15]) { p(F.teppichrot, 2.2, 0.1, 0.1, 0, 1.9, zz); for (const x of [-1.05, 0, 1.05]) p(F.teppichrot, 0.12, 0.9, 0.12, x, 1.45, zz); } optik(() => { for (const s of [-1, 1]) { p(F.wasser, 7, 0.06, 3, 0, 0.04, s * 2.6); p(F.granit, 7.4, 0.14, 0.25, 0, 0.07, s * 4.15); if (nah) for (let i = 0; i < 5; i++) p(i % 2 ? F.orange : F.lackweiss, 0.34, 0.02, 0.12, (z() - 0.5) * 6, 0.08, s * (1.6 + z() * 2), [0, z() * 6, 0]); } }); }),
  // Triumphbogen: großes Mittel- und zwei Seitentore, Säulen, Attika mit Viergespann aus Statuen
  bogen: teil('Triumphbogen', 9, ({ T, S, p, rund, optik, fern }) => {
    for (const s of [-1, 1]) { p(F.kalkstein, 1.6, 5.2, 5, s * 7.2, 2.6, 0); p(F.kalkstein, 1.9, 5.2, 5, s * 3.05, 2.6, 0); p(F.kalkstein, 4.4, 4.2, 5, s * 5.2, 7.3, 0); }
    p(F.kalkstein, 6, 2.2, 5, 0, 8.3, 0); p(F.kalkstein, 16, 2.6, 5, 0, 10.7, 0);
    for (const s of [-1, 1]) for (const x of [-7.2, -3.05, 3.05, 7.2]) { rund(F.marmorrot, 0.34, 0.38, 7.6, x, 4.6, s * 2.85); p(F.kalkstein, 1, 0.8, 1, x, 0.4, s * 2.85); p(F.kalkstein, 0.95, 0.5, 0.95, x, 8.6, s * 2.85); }
    optik(() => { p(F.sandstein, 16.6, 0.35, 5.7, 0, 9.4, 0); p(F.sandstein, 16.5, 0.3, 5.6, 0, 12, 0); for (const s of [-1, 1]) p(F.weiss, 7, 1.4, 0.08, 0, 10.7, s * 2.55); }); if (!fern) for (const x of [-2.2, -0.75, 0.75, 2.2]) { S.setz(F.bronze, new T.CapsuleGeometry(0.4, 1.3, 4, 10), [x, 13.6, 0.2], [Math.PI / 2, 0, 0]); for (const q of [-0.5, 0.9]) p(F.bronze, 0.18, 1.3, 0.18, x, 12.7, q); S.setz(F.bronze, new T.CapsuleGeometry(0.2, 0.9, 4, 8), [x, 14.4, 1.2], [0.6, 0, 0]); S.setz(F.bronze, new T.CapsuleGeometry(0.16, 0.5, 4, 8), [x, 14.9, 1.6], [1.6, 0, 0]); }
  }),
  eiche: baum(buildOakTree, 'Eiche', 0.36, 4), eiche2: baum(buildOakTree, 'Eiche', 0.36, 4, 1.35), kiefer: baum(buildPineTree, 'Kiefer', 0.3, 4), birke: baum(buildBirchTree, 'Birke', 0.2, 5), busch: baum(buildBush, 'Busch', 0, 0),
  leuchtturm: (c) => buildLighthouse(c), wasserturm: (c) => buildWaterTower(c), wachturm: (c) => buildWatchtower(c),
};
