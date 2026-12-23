// Außenanlagen am Calvarienberg: Kreuzwegstationen, Kreuzigungsgruppe, Klostertreppe, Bruchsteinmauern, Reben, Winzerhütte und
// die Häuser im Tal. fn(ctx) → Group, lange Seite entlang +X, Vorderseite +Z. Karte: src/world/extra-maps/calvarienberg.mjs.
// Am Hang stehen alle Sockel tief genug im Boden (T), damit talseitig kein Spalt bleibt.
import { alsStoff } from '../baukasten.js';
import { FARBEN as F, figur } from './dinge.js';
import { teil, ding, baum } from './freiraum.js';
import { tafel, relief } from './bilder.js';
import { buildKirsche, buildHeckenlaub } from '../../nature/ziergehoelz.js';

export const BRUCH = alsStoff(0x857b69, 'stein'); // Bruchstein mit Fugen (S.mauer)
const TUFF = alsStoff(0xa89a80, 'quader'), T0 = 1.6;
const ROEMISCH = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];

/** Satteldach als geschlossener Körper: First entlang x, b × t Grundfläche, Traufe bei y, Firsthöhe h. */
export function satteldach(T, b, t, h) { const s = new T.Shape(); s.moveTo(-t / 2, 0); s.lineTo(0, h); s.lineTo(t / 2, 0); return new T.ExtrudeGeometry(s, { depth: b, bevelEnabled: false }).translate(0, 0, -b / 2).rotateY(Math.PI / 2); }

/** Station: gemauerter Bildstock mit Nische, Relief, Wappen und Schieferdach. */
const station = (n) => teil('Kreuzwegstation', 1, ({ T, S, g, p, optik, nah, fern, ctx }) => {
  S.mauer = true; p(BRUCH, 1.7, T0 + 0.5, 1.1, 0, (0.5 - T0) / 2, 0); p(F.sandstein, 1.4, 2.1, 0.8, 0, 1.55, 0); S.add(F.sandstein, satteldach(T, 0.8, 1.4, 0.75).rotateY(Math.PI / 2).translate(0, 2.6, 0));
  if (fern) return;
  optik(() => {
    for (const v of [-1, 1]) S.setz(F.schiefer, new T.BoxGeometry(1.15, 0.08, 1), [v * 0.42, 3.04, 0], [0, 0, -v * 0.82]);
    p(F.sandstein, 1.56, 0.12, 0.96, 0, 0.56, 0); p(F.sandstein, 1.56, 0.1, 0.96, 0, 2.56, 0);
    for (const x of [-0.56, 0.56]) p(F.kalkstein, 0.16, 1.5, 0.1, x, 1.75, 0.43); p(F.kalkstein, 1.28, 0.14, 0.12, 0, 2.44, 0.43); p(F.kalkstein, 1.28, 0.12, 0.16, 0, 1.06, 0.44);
    p(F.stahl, 0.05, 0.5, 0.05, 0, 3.6, 0); p(F.stahl, 0.3, 0.05, 0.05, 0, 3.68, 0);
    if (!nah) return; if (!ctx.nurKollision) for (const [m, b, h, y, z] of [[relief(n), 0.96, 1.24, 1.75, 0.405], [tafel(ROEMISCH[n], 0.42, 0.24, { grund: '#8d7f63', schrift: '#2c2418', rahmen: false }), 0.42, 0.24, 0.84, 0.405]]) if (m) { const q = new T.Mesh(new T.PlaneGeometry(b, h).translate(0, y, z), m); q.userData.optik = true; g.add(q); }
    S.setz(F.kalkstein, new T.CylinderGeometry(0.15, 0.15, 0.08, 6), [0, 2.82, 0.42], [Math.PI / 2, 0, 0]);
    for (const x of [-0.42, 0.42]) { S.add(F.teppichrot, new T.CylinderGeometry(0.05, 0.05, 0.14, 8).translate(x, 1.19, 0.5)); S.add(F.leuchte, new T.SphereGeometry(0.03, 6, 5).translate(x, 1.29, 0.5)); }
  });
});

/** Station XII: fünf überlebensgroße Figuren auf einem Sockel aus Tuff. */
const kreuzigung = teil('Kreuzigungsgruppe', 2.8, ({ T, S, p, optik, nah, fern, rund }) => {
  p(TUFF, 5.2, 1, 1.7, 0, 0.3, 0); p(TUFF, 2.2, 0.9, 1.3, 0, 1.2, 0);
  const kreuz = (x, h, y) => { p(F.nussbaum, 0.22, h, 0.18, x, y + h / 2, -0.2); p(F.nussbaum, h * 0.52, 0.2, 0.16, x, y + h * 0.78, -0.2); };
  kreuz(0, 4.4, 1.6); if (fern) return;
  const K = { T, z: S.z, geo: (f, G, x, y, z = 0, r = [0, 0, 0], k = [1, 1, 1]) => S.setz(f, G, [x, y, z], r, k) }; // Figuren aus Stein
  for (const [x, nr, k] of [[-1.9, 1, 1.15], [-1.25, 4, 1.05], [1.25, 1, 1.12], [1.9, 7, 1.15]]) { S.als('nur', () => rund(TUFF, 0.24, 0.3, 2, x, 1.8, 0.1, 8)); optik(() => figur({ ...K, geo: (f, G, u, v, l, r, s) => K.geo(f, G, x + u, v, 0.1 + (l || 0), r, s) }, F.kalkstein, 0.8, k, nr)); }
  optik(() => { // Christus am Kreuz
    const y = 4.1, c = F.kalkstein; S.setz(c, new T.CapsuleGeometry(0.17, 0.62, 4, 10), [0, y + 0.35, 0], [0.05, 0, 0], [1, 1, 0.75]); S.setz(c, new T.SphereGeometry(0.14, 12, 9), [0.06, y + 1.02, 0.08], [0.3, 0, -0.3], [0.9, 1.15, 1]);
    for (const s of [-1, 1]) { S.setz(c, new T.CapsuleGeometry(0.055, 0.8, 4, 8), [s * 0.52, y + 0.86, -0.02], [0, 0, s * -1.2]); S.setz(c, new T.CapsuleGeometry(0.075, 0.95, 4, 8), [s * 0.08, y - 0.62, 0.02], [0.08, 0, s * 0.06]); }
    S.setz(c, new T.CylinderGeometry(0.19, 0.22, 0.34, 10), [0, y - 0.06, 0], [0, 0, 0], [1, 1, 0.8]); p(F.papier, 0.5, 0.2, 0.04, 0, 5.75, -0.08);
    if (nah) p(F.kalkstein, 1.5, 0.4, 0.05, 0, 1.25, 0.67);
  });
});

/** Klostertreppe: 5,6 m hoch, 22 m lang, zwei Absätze; Fuß bei z = −11, oben bei z = +11. Boden darunter ist abgesenkt (hoehe() der Karte). */
const klostertreppe = teil('Klostertreppe', 11.5, ({ T, S, p, optik, nah, fern }) => {
  S.mauer = true; let z = -11, y = 0; const st = 0.175, tr = 0.5;
  for (let i = 0; i < 32; i++) { y += st; const lang = i === 10 || i === 21 ? 3 : 0; p(i % 2 ? F.granit : F.kalkstein, 5.1, y + 1.4, tr + lang + 0.02, 0, (y - 1.4) / 2, z + (tr + lang) / 2); if (!fern) optik(() => p(F.kalkstein, 5.06, 0.05, 0.06, 0, y - 0.03, z - 0.02)); z += tr + lang; }
  // Wangenmauern in Stufen, oben und an den Absätzen Pfeiler mit Kugeln
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) { const m = -10 + i * 2, h = Math.max(0, (m + 11) * 5.6 / 22) + 1.25; p(BRUCH, 0.5, h + 1.4, 2.02, s * 2.8, (h - 1.4) / 2, m); optik(() => p(F.sandstein, 0.66, 0.12, 2.04, s * 2.8, h + 0.05, m)); }
    for (const [m, h] of [[-11.2, 1.7], [11.2, 7.2]]) { p(F.sandstein, 0.8, h + 1.4, 0.8, s * 2.8, (h - 1.4) / 2, m); optik(() => { p(F.kalkstein, 0.96, 0.16, 0.96, s * 2.8, h + 0.06, m); S.add(F.kalkstein, new T.SphereGeometry(0.32, nah ? 16 : 8, 10).translate(s * 2.8, h + 0.42, m)); }); }
  }
});

const mauer = (h, name) => teil(name, 3.1, ({ S, p }) => { S.mauer = true; p(BRUCH, 6, h + T0, 0.55, 0, (h - T0) / 2, 0); p(F.schiefer, 6.04, 0.12, 0.74, 0, h + 0.04, 0); });

/** Stützmauer am Vorplatz der Krypta, 14 m: talseitig (−x) niedrig, am Gebäude 4,4 m hoch. */
const stuetzmauer = teil('Stützmauer', 7.1, ({ S, p }) => { S.mauer = true; p(BRUCH, 5, 2.6, 1.1, -4.5, 0.5, 0); p(BRUCH, 9, 5.2, 1.1, 2.5, 1.8, 0); p(F.sandstein, 5.1, 0.12, 1.26, -4.5, 1.84, 0); p(F.sandstein, 9.1, 0.12, 1.26, 2.5, 4.44, 0); });

/** Rebzeile, 4 m: Pfähle, Drähte und eine dichte Laubwand auf Brusthöhe. */
const reben = teil('Reben', 2, ({ p, rund, optik, nah, fern, pflanze, S, T, z }) => {
  p(F.laub, 4, 1.75 + T0, 0.4, 0, (1.75 - T0) / 2, 0, null, 'nur'); optik(() => {
    p(F.laubkern, 3.96, 1.05, 0.24, 0, 1.15, 0); if (!nah) return; for (const x of [-1.95, 0, 1.95]) p(F.nussbaum, 0.08, 2 + T0, 0.08, x, (2 - T0) / 2, 0);
    for (let i = 0; i < 4; i++) { const x = -1.5 + i, a = (z() - 0.5) * 0.3; S.setz(F.nussbaum, new T.CylinderGeometry(0.035, 0.06, 1, 6), [x, 0.35, 0], [0, 0, a]); }
    for (let i = 0; i < 7; i++) { const x = (z() - 0.5) * 3.6, s = i % 2 ? 1 : -1; S.setz(F.traube, new T.ConeGeometry(0.075, 0.22, 7), [x, 0.75 + z() * 0.2, s * 0.24], [Math.PI, 0, 0]); }
  });
  if (!fern) pflanze((c) => { const g = buildHeckenlaub(c, 4, 1.15, 0.42); g.position.y = 0.6; return g; });
});

const karren = teil('Holzkarren', 1.6, ({ T, S, p, optik, nah, rund }) => {
  p(F.eiche, 2.4, 0.14, 1.25, 0, 0.72, 0); for (const z of [-0.6, 0.6]) p(F.eiche, 2.4, 0.42, 0.06, 0, 1, z); for (const x of [-1.18, 1.18]) p(F.eiche, 0.06, 0.42, 1.2, x, 1, 0); p(F.eiche, 1.7, 0.65, 0.9, 0, 0.33, 0, null, 'nur');
  optik(() => { for (const z of [-0.76, 0.76]) { S.add(F.nussbaum, new T.TorusGeometry(0.55, 0.06, 6, nah ? 22 : 10).translate(-0.1, 0.6, z)); for (let i = 0; i < 4; i++) S.setz(F.nussbaum, new T.BoxGeometry(1.06, 0.05, 0.04), [-0.1, 0.6, z], [0, 0, i * Math.PI / 4]); } for (const z of [-0.5, 0.5]) S.setz(F.eiche, new T.BoxGeometry(1.5, 0.07, 0.07), [1.8, 0.5, z], [0, 0, -0.3]); if (nah) for (let i = 0; i < 6; i++) S.setz(F.eiche, new T.CylinderGeometry(0.2, 0.17, 0.4, 10), [-0.8 + (i % 3) * 0.75, 1.05, i < 3 ? -0.28 : 0.28], [0, 0, 0]); });
});

/** Brunnen im Kreuzgarten: Schöpfbrunnen mit schmiedeeisernem Bogen. */
const hofbrunnen = teil('Hofbrunnen', 1.6, ({ T, S, p, rund, optik, nah }) => {
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; S.setz(F.sandstein, new T.BoxGeometry(1.2, 1, 0.3), [Math.sin(a) * 1.3, 0.5, Math.cos(a) * 1.3], [0, a, 0]); S.setz(F.kalkstein, new T.BoxGeometry(1.3, 0.12, 0.44), [Math.sin(a) * 1.3, 1.02, Math.cos(a) * 1.3], [0, a, 0]); }
  rund(F.wasser, 1.2, 1.2, 0.7, 0, 0.35, 0, 8);
  optik(() => { for (const x of [-1.25, 1.25]) p(F.dunkel, 0.07, 1.7, 0.07, x, 1.9, 0); S.add(F.dunkel, new T.TorusGeometry(1.25, 0.035, 6, 20, Math.PI).translate(0, 2.72, 0)); rund(F.dunkel, 0.03, 0.03, 0.5, 0, 4.2, 0, 6); p(F.dunkel, 0.26, 0.05, 0.04, 0, 4.28, 0); if (nah) { S.add(F.dunkel, new T.TorusGeometry(0.18, 0.03, 6, 16).translate(0, 3.75, 0)); rund(F.nussbaum, 0.16, 0.13, 0.3, 0, 1.5, 0, 12); rund(F.papier, 0.012, 0.012, 2.1, 0, 2.7, 0, 5); } });
});
/** Schmiedeeiserne Laterne auf Steinfuß. */
const altlaterne = teil('Laterne', 0.4, ({ T, S, p, rund, optik, nah }) => {
  p(F.sandstein, 0.5, 0.5, 0.5, 0, 0.1, 0); rund(F.dunkel, 0.045, 0.07, 2.7, 0, 1.6, 0, 8); optik(() => { rund(F.leuchte, 0.13, 0.09, 0.32, 0, 3.12, 0, 6); rund(F.dunkel, 0.05, 0.24, 0.2, 0, 3.4, 0, 6); rund(F.dunkel, 0.15, 0.12, 0.04, 0, 2.95, 0, 6); if (nah) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; S.setz(F.dunkel, new T.BoxGeometry(0.018, 0.34, 0.018), [Math.sin(a) * 0.125, 3.12, Math.cos(a) * 0.125], [0, a, 0]); } S.add(F.dunkel, new T.SphereGeometry(0.05, 8, 6).translate(0, 3.54, 0)); p(F.dunkel, 0.5, 0.03, 0.03, 0, 2.6, 0); } });
});
const steinbank = teil('Steinbank', 1, ({ p, optik }) => { p(F.sandstein, 2, 0.14, 0.55, 0, 0.35, 0); for (const x of [-0.7, 0.7]) p(F.sandstein, 0.25, 0.7, 0.45, x, 0, 0); });

/** Häuser im Tal: Kulisse mit Fachwerk (nr 0 Fachwerk, 1 Bruchstein, 2 verputzt). */
const haus = (nr, b, t, h, putz) => teil('Haus im Tal', Math.hypot(b, t) / 2, ({ T, S, p, optik, nah, fern }) => {
  S.mauer = true; p(nr === 1 ? BRUCH : putz, b, h + 3, t, 0, (h - 3) / 2, 0); S.add(F.schiefer, satteldach(T, b + 0.8, t + 1, t * 0.52).translate(0, h, 0)); p(F.ziegel, 0.8, 2.4, 0.8, b * 0.28, h + t * 0.42, t * 0.12); if (fern) return;
  S.add(putz, satteldach(T, b + 0.1, t, t * 0.5).translate(0, h, 0)); // Giebelwand, das Dach darüber steht über
  optik(() => {
    for (const s of [-1, 1]) for (const v of [1, 3.6]) if (v + 1.4 < h) for (let x = -b / 2 + 1.6; x < b / 2 - 1; x += 2.6) { p(F.weiss, 1.2, 1.5, 0.08, x, v + 0.75, s * (t / 2 + 0.02)); p(F.glas, 1, 1.3, 0.1, x, v + 0.75, s * (t / 2 + 0.02)); for (const q of [-0.85, 0.85]) p(nr === 2 ? F.holzgruen : F.holzrot, 0.42, 1.5, 0.06, x + q, v + 0.75, s * (t / 2 + 0.04)); }
    for (const s of [-1, 1]) for (const v of [1, 3.6]) if (v + 1.4 < h) for (const z of [-t / 4, t / 4]) { p(F.weiss, 0.08, 1.5, 1.1, s * (b / 2 + 0.02), v + 0.75, z); p(F.glas, 0.1, 1.3, 0.9, s * (b / 2 + 0.02), v + 0.75, z); }
    if (nr === 0) for (const s of [-1, 1]) { const w = s * (t / 2 + 0.03); for (const y of [0.4, 3, 5.6]) if (y < h) p(F.nussbaum, b, 0.22, 0.12, 0, y, w); for (let x = -b / 2 + 0.1; x <= b / 2; x += (b - 0.2) / 6) p(F.nussbaum, 0.2, h, 0.12, x, h / 2, w); for (const x of [-1, 1]) S.setz(F.nussbaum, new T.BoxGeometry(0.18, 3, 0.11), [x * (b / 2 - 0.9), 4.3, w], [0, 0, x * 0.55]); }
  });
});

/** Stadttor im Hintergrund: Torturm mit Spitzbogen und Schieferhaube. */
const stadttor = teil('Stadttor', 7, ({ T, S, p, optik }) => {
  S.mauer = true; for (const s of [-1, 1]) p(BRUCH, 3, 9, 7, s * 3.5, 1.5, 0); p(BRUCH, 10, 7, 7, 0, 9.5, 0); p(F.sandstein, 10.6, 0.5, 7.6, 0, 13, 0);
  S.add(F.schiefer, new T.CylinderGeometry(1.2, 7, 5.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75).translate(0, 16, 0)); S.add(F.schiefer, new T.ConeGeometry(1.4, 3, 8).translate(0, 20.2, 0));
  for (const s of [-1, 1]) for (const x of [-4, 4]) { p(BRUCH, 2, 3.4, 2, x, 13.4, s * 2.6); S.add(F.schiefer, new T.ConeGeometry(1.7, 3.2, 8).translate(x, 16.6, s * 2.6)); }
  optik(() => { for (const x of [-2.4, 0, 2.4]) for (const s of [-1, 1]) p(F.glas, 0.8, 1.6, 0.1, x, 10, s * 3.52); });
});

/** Winzerhütte: offen nach vorn, Bruchstein, begehbar. */
const winzerhaus = teil('Winzerhütte', 3.2, ({ T, S, p, optik, nah, rund }) => {
  S.mauer = true; p(BRUCH, 5, T0 + 0.1, 4, 0, (0.1 - T0) / 2, 0); p(BRUCH, 5, 2.6, 0.4, 0, 1.3, -1.8); for (const x of [-2.3, 2.3]) p(BRUCH, 0.4, 2.6, 4, x, 1.3, 0); for (const x of [-1.65, 1.65]) p(BRUCH, 1, 2.6, 0.4, x, 1.3, 1.8); p(F.eiche, 5, 0.25, 0.45, 0, 2.6, 1.8);
  S.add(F.schiefer, satteldach(T, 5.6, 4.8, 1.9).translate(0, 2.7, 0)); optik(() => { if (!nah) return; for (let i = 0; i < 3; i++) p(F.eiche, 0.5, 0.3, 0.36, -1.6 + i * 0.6, 0.25, -1.3); p(F.nussbaum, 2, 0.08, 0.5, 0.9, 0.9, -1.35); });
});

/** Steg über die Ahr, 14 m. */
const ahrsteg = teil('Steg', 7, ({ T, S, p, optik }) => {
  p(F.eiche, 15, 0.16, 1.8, 0, 0.12, 0); for (const z of [-0.85, 0.85]) { p(F.eiche, 15, 0.09, 0.09, 0, 1.15, z); for (let x = -7; x <= 7; x += 2) p(F.eiche, 0.1, 1.1, 0.1, x, 0.65, z); } for (const x of [-4, 0, 4]) p(F.granit, 0.7, 2.6, 1.9, x, -1.24, 0);
  optik(() => { for (let x = -7.4; x < 7.5; x += 0.24) p(F.nussbaum, 0.02, 0.012, 1.8, x, 0.205, 0); });
});

export const KREUZWEG = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13].map(n => ['station' + n, station(n)])), kreuzigung, klostertreppe, bruchmauer: mauer(1.3, 'Bruchsteinmauer'), klostermauer: mauer(2.8, 'Klostermauer'), stuetzmauer, reben, karren, hofbrunnen, altlaterne, steinbank, winzerhaus, ahrsteg, stadttor,
  helena: ding('statue', 1.3, 1, 1.45, F.sandstein), helena2: ding('statue', 1.3, 0, 1.45, F.sandstein), fass: ding('weinfass', 1.2), fassstapel: ding('fassstapel', 1.6),
  obstbaum: baum(buildKirsche, 'Obstbaum', 0.22, 2.8, 0.72),
  talhaus1: haus(0, 11, 8, 6, F.weiss), talhaus2: haus(1, 9, 8, 5.4, F.creme), talhaus3: haus(2, 13, 9, 6.6, F.gelb),
};
