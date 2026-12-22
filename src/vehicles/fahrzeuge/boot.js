// Schlauchboot „Kormoran“: Festrumpf mit Tragschläuchen, Steuerstand, Geräteträger und Außenborder. Ursprung auf der Wasserlinie.
import { T, F, bausatz, scheibe, leuchte, schalensitz, lenkrad } from './teile.js';
import { FAHRZEUGE } from '../../game/fahrzeugDaten.js';

export function buildBoot(ctx) {
  const g = new T.Group(), k = bausatz(ctx), S = F.schwarz, D = 0x33363a, G = 0x4a4f4c, H = Math.PI / 2;
  // Rumpf: V-Boden, Spiegel, Deck
  const kiel = (u) => -0.42 + 0.02 * u + Math.max(0, u - 0.6) ** 2 * 5.6, halb = (u) => 0.98 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.42) / 0.6) ** 2.4)), laengs = (u) => 2.65 - u * 5.5;
  for (const s of [-1, 1]) k.flaeche('lack', 0x2b3236, (u, v) => { const w = halb(u), y0 = kiel(u), y1 = 0.24 + Math.max(0, u - 0.5) * 0.4; return [s * w * v, y0 + (y1 - y0) * v ** 1.5, laengs(u)]; }, 20, 6, { um: s > 0 });
  k.box('lack', 0x2b3236, 1.92, 0.62, 0.06, 0, 0.22, 2.66, 0, 0, 0, 0.01);
  k.flaeche('poly', 0x565a58, (u, v) => [(v * 2 - 1) * halb(u) * 0.99, 0.235 + Math.max(0, u - 0.62) * 0.32, laengs(u)], 20, 2, { um: true });
  for (let i = 0; i < 17; i++) k.box('poly', 0x3c403e, i > 13 ? 0.8 : 1.5, 0.012, 0.055, 0, 0.243 + Math.max(0, (i * 0.27) / 5.5 + 0.03 - 0.62) * 0.32, 2.4 - i * 0.27, 0, 0, 0, 0.003);
  // Tragschläuche mit Scheuerleiste, Kammern und Greifleine
  const weg = [[1.03, 0.36, 2.86], [1.04, 0.36, 1.6], [1.03, 0.37, 0], [0.98, 0.4, -1.1], [0.78, 0.47, -2.05], [0.42, 0.55, -2.68], [0, 0.6, -2.9]], ganz = [...weg.map(([x, y, z]) => [-x, y, z]), ...weg.slice(0, -1).reverse()];
  k.rohr('huelle', G, ganz, 0.225, 16, 84); for (const s of [-1, 1]) { k.dreh('huelle', G, [[0.225, 0], [0.2, 0.09], [0.12, 0.2], [0, 0.26]], s * 1.03, 0.36, 2.85, 16, H); k.rohr('poly', S, weg.map(([x, y, z], i) => [s * (x + (i < 5 ? 0.215 : 0.12)), y - 0.03, z - (i > 4 ? 0.2 : 0)]), 0.032, 6, 40);
    for (const z of [2.0, 1.0, 0.0]) k.torus('poly', D, 0.228, 0.012, s * 1.035, 0.362, z, 0, 0, 0, Math.PI * 2, 20);
    const l = []; for (let i = 0; i <= 16; i++) { const z = 2.4 - i * 0.24; l.push([s * (1.06 + (i % 2 ? 0.05 : 0)) , 0.585 - (i % 2 ? 0.045 : 0), z]); } k.rohr('stoff', 0xb5a06a, l, 0.009, 5, 64); for (let i = 0; i <= 16; i += 2) k.box('poly', S, 0.07, 0.012, 0.05, s * 1.05, 0.585, 2.4 - i * 0.24, 0, 0, 0, 0.003);
    k.druck('nr', 0.62, s * 1.263, 0.42, 0.75, 0, s * H, 0, 0xd6d8d2); k.cyl('stahl', F.stahl, 0.02, 0.02, 0.06, s * 0.62, 0.68, -2.3, 10); }
  k.box('poly', S, 0.2, 0.03, 0.16, 0, 0.82, -2.86, 0.2, 0, 0, 0.008); k.torus('stahl', F.stahl, 0.04, 0.011, 0, 0.62, -3.13, 0, H, 0, Math.PI * 2, 14); k.torus('stoff', 0x8d7f55, 0.15, 0.022, 0.0, 0.42, -2.05, H, 0, 0); k.torus('stoff', 0x8d7f55, 0.13, 0.022, 0.02, 0.455, -2.05, H, 0, 0);
  // Steuerstand
  k.platte('lack', D, new T.Shape([[-0.02, 0.24], [-0.02, 1.02], [0.1, 1.2], [0.22, 1.2], [0.36, 0.95], [0.4, 0.24]].map(p => new T.Vector2(...p))), 1.3, 0, 0, 0.12, 0, H, 0, 0.02);
  k.box('poly', S, 1.18, 0.16, 0.012, 0, 1.09, 0.075, -0.6, 0, 0, 0.004); for (const x of [-0.2, -0.62]) void x; for (const [x, r] of [[-0.05, 0.05], [0.08, 0.05]]) { k.torus('stahl', F.alu, r, 0.005, x, 1.1, 0.09, -0.6, 0, 0, Math.PI * 2, 18); k.box('glut', 0xc05a20, 0.004, r * 0.8, 0.003, x + 0.01, 1.105, 0.09, -0.6, 0, 0.8, 0); }
  k.box('lack', S, 0.3, 0.2, 0.05, 0.36, 1.27, 0.0, -0.25, 0, 0, 0.012); k.schirm('schirmFlug', 0.25, 0.36, 1.275, 0.028, -0.25); k.box('lack', S, 0.22, 0.09, 0.05, 0.36, 1.08, 0.09, -0.6, 0, 0, 0.008); k.schirm('schirmFunk', 0.14, 0.36, 1.085, 0.122, -0.6);
  k.stab('stahl', F.stahl, [-0.42, 1.1, 0.03], [-0.42, 1.235, 0.095], 0.02, 8); k.box('poly', S, 0.07, 0.09, 0.12, -0.12, 1.1, 0.16, -0.4, 0, 0, 0.015); k.stab('stahl', F.stahl, [-0.12, 1.12, 0.17], [-0.12, 1.26, 0.13], 0.01, 6); k.kugel('poly', S, 0.028, 1.4, 1, 1, -0.12, 1.27, 0.13, 10);
  const sb = 0.6; k.rohr('stahl', 0x5c6062, [[-0.66, 0.9, -0.2], [-0.66, 1.3, -0.12], [-0.6, 1.48, -0.06], [0.6, 1.48, -0.06], [0.66, 1.3, -0.12], [0.66, 0.9, -0.2]], 0.016, 8, 40); for (const s of [-1, 1]) k.rohr('stahl', 0x5c6062, [[s * 0.67, 0.5, 0.05], [s * 0.7, 0.9, 0.12], [s * 0.67, 1.12, 0.05]], 0.014, 6, 14);
  k.box('lack', 0x2b2e31, 1.0, 0.5, 0.012, 0, 0.62, -0.285, 0.05, 0, 0, 0.004); k.druck('kreuz', 0.17, 0.32, 0.66, -0.298, 0, Math.PI); k.box('stahl', F.stahl, 0.08, 0.02, 0.02, -0.3, 0.66, -0.3, 0, 0, 0, 0.004);
  // Sitze: vorn Bank im Bug, hinten zwei gefederte Stühle
  const sz = FAHRZEUGE.boot.sitze; for (const i of [0, 1]) { schalensitz(k, ...sz[i].p, { fuss: 0, farbe: 0x2f3233, lehne: 0.46, gurt: false }); k.cyl('stahl', 0x707476, 0.05, 0.05, 0.42, sz[i].p[0], 0.47, sz[i].p[2], 12); k.cyl('lack', S, 0.17, 0.15, 0.03, sz[i].p[0], 0.26, sz[i].p[2], 16); k.box('lack', S, 0.3, 0.02, 0.16, sz[i].p[0], 0.36, sz[i].p[2] - 0.32, 0, 0, 0, 0.006); }
  k.box('lack', D, 1.42, 0.3, 0.52, 0, 0.4, -1.02, 0, 0, 0, 0.02); k.kissen('stoff', 0x2f3233, 1.4, 0.13, 0.5, 0, 0.6, -1.03, { e: 0.28, falten: 0.004, n: 22 }); k.kissen('stoff', 0x2f3233, 1.4, 0.34, 0.1, 0, 0.8, -0.73, { e: 0.3, falten: 0.004, n: 20 }); for (const s of [-1, 1]) k.stab('stahl', 0x5c6062, [s * 0.55, 0.5, -0.72], [s * 0.55, 0.9, -0.67], 0.014, 6);
  // Geräteträger mit Rundumlicht, Antennen, Radardose
  for (const s of [-1, 1]) { k.rohr('lack', S, [[s * 0.84, 0.3, 2.3], [s * 0.82, 1.2, 2.12], [s * 0.72, 1.92, 1.98], [s * 0.55, 2.0, 1.96], [0, 2.02, 1.96]], 0.028, 8, 30); k.stab('lack', S, [s * 0.84, 0.3, 1.7], [s * 0.82, 1.2, 2.12], 0.02, 8); k.stab('poly', F.weiss, [s * 0.7, 1.95, 2.0], [s * 0.78, 3.1, 2.3], 0.007, 5); }
  k.stab('lack', S, [-0.82, 1.2, 2.12], [0.82, 1.2, 2.12], 0.018, 8); k.dreh('poly', F.weiss, [[0, 0], [0.21, 0], [0.23, 0.04], [0.21, 0.12], [0.1, 0.16], [0, 0.165]], 0, 2.05, 1.96, 22); k.cyl('glut', 0x2a5fb0, 0.035, 0.03, 0.07, 0.42, 2.07, 1.96, 12);
  // Ladung im Heck
  for (const [x, c] of [[-0.56, 0x7a1c16], [-0.3, 0x7a1c16]]) { k.box('poly', c, 0.2, 0.32, 0.32, x, 0.41, 2.2, 0, 0, 0, 0.03); k.cyl('poly', S, 0.03, 0.03, 0.03, x, 0.585, 2.12, 10); } k.box('poly', 0x2e3a33, 0.62, 0.3, 0.36, 0.42, 0.4, 2.18, 0, 0, 0, 0.025); k.druck('notaus', 0.3, 0.42, 0.42, 1.992, 0, Math.PI, 0, 0xc8c6b4); k.torus('poly', 0xc4611c, 0.2, 0.05, 0.42, 0.6, 2.18, H, 0, 0, Math.PI * 2, 22);
  k.box('lack', 0x22282b, 0.5, 0.34, 0.12, 0, 0.55, 2.72, 0, 0, 0, 0.02); k.into(g);
  // Außenborder: dreht um die Y-Achse am Spiegel
  const motor = new T.Group(), m = bausatz(ctx); motor.position.set(0, 0.6, 2.86);
  m.box('lack', S, 0.2, 0.26, 0.16, 0, 0, -0.02, 0, 0, 0, 0.02); m.kissen('lack', 0x25282b, 0.42, 0.5, 0.62, 0, 0.42, 0.2, { e: 0.45, falten: 0, n: 24 }); m.kissen('lack', 0x53585a, 0.43, 0.08, 0.63, 0, 0.29, 0.2, { e: 0.4, falten: 0, n: 20 }); m.box('poly', S, 0.2, 0.06, 0.02, 0, 0.56, 0.5, 0.3, 0, 0, 0.006); m.druck('nr', 0.3, 0.217, 0.46, 0.2, 0, H, 0, 0xd6d8d2); m.druck('nr', 0.3, -0.217, 0.46, 0.2, 0, -H, 0, 0xd6d8d2);
  m.kissen('lack', S, 0.17, 0.8, 0.3, 0, -0.2, 0.18, { e: 0.4, falten: 0, n: 16 }); m.box('lack', S, 0.34, 0.016, 0.42, 0, -0.52, 0.22, 0, 0, 0, 0.005); m.dreh('lack', S, [[0, -0.26], [0.04, -0.2], [0.062, -0.06], [0.06, 0.12], [0.045, 0.2], [0, 0.2]], 0, -0.76, 0.2, 14, H); m.box('lack', S, 0.05, 0.3, 0.2, 0, -0.66, 0.2, 0, 0, 0, 0.012); m.platte('lack', S, new T.Shape([[-0.12, 0], [0.12, 0], [0.02, -0.2], [-0.08, -0.2]].map(p => new T.Vector2(...p))), 0.018, 0, -0.8, 0.2, 0, H, 0);
  m.into(motor); const schraube = new T.Group(), sk = bausatz(ctx); schraube.position.set(0, -0.76, 0.44); sk.cyl('stahl', F.stahl, 0.045, 0.035, 0.12, 0, 0, 0, 12, H); for (let i = 0; i < 3; i++) { const a = i * 2.094; sk.kugel('stahl', F.stahl, 0.075, 1, 1, 0.12, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, 10); } sk.into(schraube); motor.add(schraube); motor.userData.schraube = schraube; g.add(motor);
  const lr = lenkrad(ctx, FAHRZEUGE.boot.lenkrad, 5), glas = [scheibe([-sb, 1.48, -0.06], [sb, 1.48, -0.06], [-0.65, 1.05, -0.17], [0.65, 1.05, -0.17])], licht = [-0.3, 0.3].map(x => leuchte(0.06, x, 2.0, 1.9)); g.add(lr, ...glas, ...licht);
  g.userData = { name: 'Boot', footprint: 3, height: 2.2, motor, lenkrad: lr, glas, licht, raeder: [] }; return g;
}
