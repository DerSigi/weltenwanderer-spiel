// Leichthubschrauber „Libelle“: verglaste Kanzel, offene Seiten mit zwei Türsitzen nach außen, Kufen, Fünfblattrotor.
import { T, F, bausatz, vieleck, glasMesh, leuchte, schalensitz } from './teile.js';
import { FAHRZEUGE } from '../../game/fahrzeugDaten.js';

export function buildHeli(ctx) {
  const g = new T.Group(), k = bausatz(ctx), L = 0x3b4238, LD = 0x2a2f2a, S = F.schwarz, H = Math.PI / 2, D = FAHRZEUGE.heli;
  const ring = (z, b, u, o, e = 0.55) => ({ z, b, u, o, e }), punkt = (r, a) => { const c = Math.cos(a), s = Math.sin(a), f = (v) => Math.sign(v) * Math.abs(v) ** r.e; return [f(c) * r.b, (r.o + r.u) / 2 + f(s) * (r.o - r.u) / 2, r.z]; };
  const zwischen = (R, u) => { const t = Math.min(R.length - 1.0001, u * (R.length - 1)), i = t | 0, f = t - i, a = R[i], b = R[i + 1], s = (n) => a[n] + (b[n] - a[n]) * f; return { z: s('z'), b: s('b'), u: s('u'), o: s('o'), e: s('e') }; };
  const haut = (st, c, R, a0, a1, nu, nv, um = true) => k.flaeche(st, c, (u, v) => punkt(zwischen(R, u), a0 + (a1 - a0) * v), nu, nv, { um });
  // Unterschale (Boden bis Brüstung), Kabinenboden
  const unten = [ring(-2.42, 0.02, 0.92, 0.96, 0.9), ring(-2.3, 0.38, 0.68, 1.24, 0.75), ring(-2.0, 0.68, 0.52, 1.42, 0.65), ring(-1.5, 0.86, 0.44, 1.5), ring(-0.6, 0.92, 0.42, 1.5), ring(0.4, 0.92, 0.42, 1.5), ring(1.1, 0.86, 0.5, 1.6), ring(1.7, 0.6, 0.85, 1.9, 0.65)];
  haut('lack', L, unten, Math.PI * 1.02, Math.PI * 1.98, 28, 18); haut('poly', 0x2a2c2a, unten.map(r => ring(r.z + 0.02, r.b * 0.97, r.u + 0.02, r.o, r.e)), Math.PI * 1.02, Math.PI * 1.98, 28, 18, false); // außen und innen
  k.box('poly', 0x262826, 1.66, 0.04, 2.7, 0, 0.75, -0.28, 0, 0, 0, 0.006); for (let i = 0; i < 9; i++) k.box('lack', 0x34382f, 0.03, 0.01, 2.5, -0.72 + i * 0.18, 0.773, -0.26, 0, 0, 0, 0);
  // Dach mit Triebwerksverkleidung
  const dach = [ring(-1.75, 0.5, 2.12, 2.22, 0.6), ring(-1.3, 0.72, 2.18, 2.34), ring(-0.4, 0.82, 2.2, 2.42), ring(0.5, 0.84, 2.2, 2.46), ring(1.1, 0.8, 2.16, 2.5), ring(1.7, 0.62, 1.95, 2.45, 0.65)]; haut('lack', L, dach, 0, Math.PI * 2, 18, 24);
  const trieb = [ring(-0.55, 0.12, 2.42, 2.5, 0.7), ring(-0.3, 0.42, 2.36, 2.72, 0.6), ring(0.4, 0.5, 2.36, 2.84, 0.6), ring(1.2, 0.46, 2.3, 2.78, 0.6), ring(1.9, 0.3, 2.1, 2.5, 0.75), ring(2.2, 0.17, 2.02, 2.32, 0.9)]; haut('lack', LD, trieb, 0, Math.PI * 2, 18, 20);
  for (const s of [-1, 1]) { k.box('poly', S, 0.02, 0.2, 0.44, s * 0.475, 2.6, 0.02, 0, 0, s * -0.1, 0.006); for (let i = 0; i < 5; i++) k.box('stahl', 0x6a6d6c, 0.03, 0.18, 0.012, s * 0.482, 2.6, -0.14 + i * 0.08, 0, s * 0.5, s * -0.1, 0.002); k.rohr('stahl', 0x6b5548, [[s * 0.3, 2.6, 1.2], [s * 0.5, 2.62, 1.42], [s * 0.6, 2.62, 1.72]], 0.085, 12, 14); k.cyl('poly', S, 0.072, 0.072, 0.01, s * 0.603, 2.62, 1.725, 14, H, 0, s * -0.3); }
  // Holme: Bug, Türpfosten, Rückwand
  for (const s of [-1, 1]) {
    k.rohr('lack', LD, [[s * 0.44, 1.02, -2.27], [s * 0.52, 1.5, -2.14], [s * 0.54, 1.95, -1.88], [s * 0.56, 2.2, -1.6]], 0.024, 8, 24); k.rohr('lack', LD, [[s * 0.85, 0.98, -1.52], [s * 0.84, 1.6, -1.45], [s * 0.72, 2.24, -1.3]], 0.03, 8, 20);
    k.box('lack', L, 0.07, 1.5, 0.12, s * 0.83, 1.5, -0.28, 0, 0, s * 0.04, 0.018); k.rohr('lack', LD, [[s * 0.86, 0.96, -1.5], [s * 0.9, 0.97, -0.9], [s * 0.9, 0.97, -0.3]], 0.02, 6, 14);
    k.stab('lack', 0xa67c1c, [s * 0.8, 1.3, -0.18], [s * 0.8, 1.9, -0.18], 0.014, 8); k.box('lack', L, 0.05, 1.46, 0.5, s * 0.83, 1.6, 1.16, 0, 0, s * 0.04, 0.02); k.druck('nr', 0.5, s * 0.925, 0.86, -0.85, 0, s * H, 0, 0xb9bcaa); k.druck('warn', 0.46, s * 0.885, 1.02, 1.12, 0, s * H, 0);
  }
  k.rohr('lack', LD, [[0, 1.0, -2.39], [0, 1.5, -2.26], [0, 1.95, -1.98], [0, 2.18, -1.7]], 0.018, 6, 24); k.box('lack', L, 1.62, 1.5, 0.05, 0, 1.5, 0.94, 0, 0, 0, 0.012); k.kissen('stoff', 0x3c3a30, 1.5, 1.3, 0.05, 0, 1.52, 0.9, { e: 0.2, falten: 0.006, n: 16 });
  k.box('poly', 0x2d2f2b, 1.4, 0.03, 2.3, 0, 2.17, -0.25, 0, 0, 0, 0.01); k.box('lack', S, 0.36, 0.07, 0.42, 0, 2.13, -1.15, 0, 0, 0, 0.012); for (let i = 0; i < 10; i++) k.box('stahl', F.alu, 0.01, 0.024, 0.01, -0.13 + (i % 5) * 0.065, 2.085, -1.24 + (i / 5 | 0) * 0.14, 0.3, 0, 0, 0);
  // Instrumentenbrett auf Mittelkonsole, Pedale, Hebel
  k.box('lack', S, 0.26, 0.42, 0.55, 0, 0.98, -1.62, 0, 0, 0, 0.02); k.box('lack', 0x1b1c1d, 0.94, 0.3, 0.12, 0, 1.24, -1.84, -0.22, 0, 0, 0.02); k.kissen('poly', S, 1.0, 0.05, 0.22, 0, 1.4, -1.86, { e: 0.35, falten: 0, n: 14 });
  k.schirm('schirmFlug', 0.26, -0.27, 1.25, -1.773, -0.22); k.schirm('schirmFlug', 0.26, 0.27, 1.25, -1.773, -0.22); for (const x of [-0.06, 0.06]) for (const y of [1.17, 1.31]) { k.torus('stahl', F.alu, 0.042, 0.004, x, y, -1.772 - (y - 1.24) * 0.22, -0.22, 0, 0, Math.PI * 2, 16); k.box('glut', 0xd8d4c0, 0.004, 0.032, 0.002, x + 0.006, y + 0.006, -1.77 - (y - 1.24) * 0.22, -0.22, 0, x * 12, 0); }
  k.schirm('schirmFunk', 0.17, 0, 1.196, -1.55, -H); k.druck('lampen', 0.18, 0, 1.196, -1.43, -H);
  for (const x of [-0.54, -0.3, 0.3, 0.54]) { k.box('stahl', 0x5f6162, 0.07, 0.12, 0.014, x, 0.86, -1.72, -0.5, 0, 0, 0.004); k.stab('lack', S, [x, 0.86, -1.73], [x, 0.78, -1.86], 0.009, 5); }
  // Sitze: zwei vorn, zwei Türsitze nach außen auf Trägern
  D.sitze.forEach((s, i) => schalensitz(k, ...s.p, { ya: s.ya, fuss: 0.12, farbe: 0x44443a, lehne: i < 2 ? 0.56 : 0.4, b: 0.44 }));
  for (const s of [-1, 1]) { k.box('lack', LD, 0.2, 0.03, 0.5, s * 0.97, 0.52, 0.32, 0, 0, 0, 0.008); k.stab('lack', LD, [s * 0.86, 0.6, 0.12], [s * 1.0, 0.52, 0.12], 0.014, 6); k.stab('lack', LD, [s * 0.86, 0.6, 0.52], [s * 1.0, 0.52, 0.52], 0.014, 6); }
  k.box('lack', F.oliv, 0.42, 0.24, 0.3, 0, 0.9, 0.7, 0, 0, 0, 0.012); k.druck('kreuz', 0.16, 0, 0.93, 0.548, 0, Math.PI);
  // Kufen mit Streben und Trittstufe
  for (const s of [-1, 1]) { k.rohr('lack', S, [[s * 0.98, 0.3, -2.0], [s * 0.98, 0.1, -1.82], [s * 0.98, 0.05, -1.5], [s * 0.98, 0.05, 0], [s * 0.98, 0.05, 1.5], [s * 0.98, 0.07, 1.62]], 0.042, 10, 40); for (const z of [-1.05, 0.75]) { k.rohr('lack', LD, [[s * 0.98, 0.07, z], [s * 0.9, 0.3, z], [s * 0.6, 0.48, z], [0, 0.5, z]], 0.034, 8, 16); k.cyl('lack', S, 0.055, 0.055, 0.12, s * 0.98, 0.05, z, 10, H); } k.box('stahl', 0x4c4e4c, 0.1, 0.016, 1.3, s * 0.98, 0.1, -0.2, 0, 0, 0, 0.003); }
  // Heckausleger mit Leitwerk
  const heck = [ring(1.1, 0.72, 0.62, 2.42, 0.7), ring(1.7, 0.5, 1.05, 2.4, 0.8), ring(2.3, 0.28, 1.6, 2.24, 0.95), ring(3.2, 0.2, 1.75, 2.16, 1), ring(6.4, 0.11, 1.9, 2.12, 1)]; haut('lack', L, heck, 0, Math.PI * 2, 30, 18);
  k.rohr('lack', LD, [[0, 2.24, 2.2], [0, 2.17, 3.2], [0, 2.13, 6.2]], 0.03, 6, 16); for (const z of [3.2, 4.3, 5.4]) k.torus('lack', LD, 0.2 - (z - 3.2) * 0.028, 0.008, 0, 1.955 + (z - 3.2) * 0.017, z, 0, 0, 0, Math.PI * 2, 18);
  k.platte('lack', L, vieleck([[-5.75, 2.05], [-6.25, 3.05], [-6.62, 3.05], [-6.55, 2.05], [-6.5, 1.75], [-6.72, 1.12], [-6.42, 1.12], [-6.0, 1.9]]), 0.06, 0, 0, 0, 0, H, 0, 0.012); k.box('lack', L, 1.7, 0.04, 0.34, 0, 2.02, 5.1, 0.04, 0, 0, 0.012); for (const s of [-1, 1]) { k.box('lack', L, 0.03, 0.42, 0.38, s * 0.85, 2.05, 5.12, 0, 0, 0, 0.008); k.cyl('glut', s < 0 ? 0x8c1512 : 0x1c7a34, 0.022, 0.022, 0.05, s * 0.88, 2.03, 4.92, 10, H); }
  k.box('lack', 0xb5461a, 0.066, 0.2, 0.37, 0, 2.93, 6.42, 0, 0, 0, 0.01); k.rohr('stahl', 0x55585a, [[0, 1.12, 6.55], [0, 0.98, 6.68], [0, 1.0, 6.95]], 0.016, 6, 12); k.druck('luft', 1.3, 0.262, 1.94, 3.25, 0, H - 0.03, 0, 0xb9bcaa); k.druck('luft', 1.3, -0.262, 1.94, 3.25, 0, -H + 0.03, 0, 0xb9bcaa); k.cyl('stahl', 0x55585a, 0.05, 0.05, 0.2, 0.12, 2.0, 6.3, 12, 0, 0, H);
  k.cyl('lack', S, 0.11, 0.09, 0.1, 0, 0.42, -1.75, 14); k.kugel('poly', 0x141515, 0.1, 1, 1, 1, 0, 0.36, -1.75, 14); // Kamerakugel
  // Rotormast mit Taumelscheibe
  k.cyl('stahl', 0x6a6d6c, 0.065, 0.055, 0.36, 0, 2.94, 0.2, 14); k.dreh('stahl', 0x55585a, [[0.06, -0.02], [0.17, -0.015], [0.17, 0.015], [0.06, 0.02]], 0, 2.9, 0.2, 18); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.stab('stahl', F.stahl, [Math.cos(a) * 0.15, 2.9, 0.2 + Math.sin(a) * 0.15], [Math.cos(a) * 0.12, 3.04, 0.2 + Math.sin(a) * 0.12], 0.007, 5); }
  k.into(g);
  // Glas: Bugkanzel zwischen Unterschale und Dach, geschlossen bis zum vorderen Türpfosten
  const oben = [ring(-2.42, 0.02, 0.92, 0.96, 0.9), ring(-2.36, 0.36, 0.5, 1.5, 0.8), ring(-2.18, 0.55, 0.3, 1.85, 0.75), ring(-1.85, 0.7, 0.2, 2.12, 0.7), ring(-1.45, 0.84, 0.2, 2.26, 0.6)], P = [], I = []; const nu = 16, nv = 22;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const r = zwischen(oben, i / nu); r.u = 1.92 - r.o; const p = punkt(r, Math.PI * j / nv); P.push(p[0], Math.max(p[1], 0.95), p[2]); if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, b = a + nv + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gg.setIndex(I); gg.computeVertexNormals(); const glas = [glasMesh(gg)]; g.add(...glas);
  // Hauptrotor: Blätter und verwischte Scheibe
  const rotor = new T.Group(), blaetter = new T.Group(), r = bausatz(ctx), R = D.rotor.r; rotor.position.set(0, 3.0, 0.2); r.cyl('stahl', 0x55585a, 0.13, 0.11, 0.12, 0, 0.04, 0, 16); r.dreh('stahl', 0x6a6d6c, [[0.09, 0.1], [0.07, 0.17], [0, 0.19]], 0, 0, 0, 14);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); r.stab('stahl', 0x5d6062, [c * 0.1, 0.05, -s * 0.1], [c * 0.55, 0.05, -s * 0.55], 0.032, 8); r.frame(new T.Matrix4().makeRotationY(a)); r.box('poly', 0x202224, R - 0.6, 0.022, 0.2, 0.45 + (R - 0.45) / 2 + 0.05, 0.045, 0.03, 0.07, 0, -0.012, 0.006); r.box('poly', 0xb08a20, 0.16, 0.023, 0.202, R - 0.12, 0.02, 0.03, 0.07, 0, -0.012, 0); r.frame(null); }
  r.into(blaetter); rotor.add(blaetter);
  const wisch = (rad, n) => { const q = new T.RingGeometry(rad * 0.12, rad, 48, 4), p = q.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)) / rad, w = Math.atan2(p.getY(i), p.getX(i)); c.set([0.09, 0.1, 0.1, (0.5 + 0.35 * Math.cos(w * n)) * (l > 0.97 ? 0.5 : 0.75)], i * 4); } q.setAttribute('color', new T.BufferAttribute(c, 4)); const m = new T.Mesh(q, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.castShadow = false; m.renderOrder = 3; m.visible = false; m.name = 'rotorscheibe'; return m; };
  const sch = wisch(R, 5); sch.rotation.x = -H; sch.position.y = 0.04; rotor.add(sch); g.add(rotor);
  const heckrotor = new T.Group(), h = bausatz(ctx), hb = new T.Group(), hr = D.heckrotor.r; heckrotor.position.set(...D.heckrotor.p); h.cyl('stahl', 0x55585a, 0.06, 0.05, 0.08, 0, 0, 0, 12, 0, 0, H); for (let i = 0; i < 4; i++) { const a = i * H; h.frame(new T.Matrix4().makeRotationX(a)); h.box('poly', 0x202224, 0.014, hr - 0.06, 0.1, 0.02, hr / 2 + 0.03, 0, 0, 0.12, 0, 0.004); h.box('poly', 0xa8301c, 0.015, 0.09, 0.102, 0.02, hr - 0.06, 0, 0, 0.12, 0, 0); h.frame(null); } h.into(hb); const hs = wisch(hr, 4); hs.rotation.y = H; heckrotor.add(hb, hs); g.add(heckrotor);
  // Steuerknüppel (kippt) und Blattverstellhebel
  const kn = new T.Group(), q = bausatz(ctx); kn.position.set(-0.42, 0.78, -1.28); q.rohr('lack', S, [[0, 0, 0], [0, 0.3, -0.05], [0, 0.48, -0.07], [0, 0.54, -0.06]], 0.013, 8, 16); q.kissen('poly', 0x191a1a, 0.045, 0.13, 0.05, 0, 0.6, -0.055, { e: 0.6, falten: 0, n: 10 }); q.cyl('poly', 0x8c1f1a, 0.008, 0.008, 0.012, 0.008, 0.665, -0.045, 8); q.into(kn); g.add(kn);
  const heb = bausatz(ctx), hg = new T.Group(); heb.stab('lack', S, [-0.7, 0.86, -0.62], [-0.7, 1.2, -1.02], 0.014, 8); heb.stab('poly', 0x191a1a, [-0.7, 1.12, -0.93], [-0.7, 1.24, -1.07], 0.021, 10); heb.into(hg); g.add(...hg.children.slice());
  const licht = [leuchte(0.09, 0, 0.56, -2.02, 0xfff4e0)]; g.add(...licht);
  g.userData = { name: 'Helikopter', footprint: 5, height: 3.2, rotor, blaetter, scheibe: sch, heckrotor, heckblaetter: hb, heckscheibe: hs, knueppel: kn, glas, licht, raeder: [] }; return g;
}
