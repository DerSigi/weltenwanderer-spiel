// Geländemaschine „Hornisse“: Einzylinder mit Speichenrädern, langer Sitzbank und Packtaschen. Gabel lenkt um den Lenkkopf.
import { T, F, bausatz, leuchte, profil, bogen, speichenrad, radGruppe } from './teile.js';

export function buildMotorrad(ctx) {
  const g = new T.Group(), k = bausatz(ctx), L = 0x6b3a1c, LD = 0x2c2d2c, S = F.schwarz, H = Math.PI / 2, R = 0.34, vz = -0.73, hz = 0.73;
  // Rahmen: Lenkkopf (0,0.92,-0.42), Zentralrohr, Unterzug, Heckrahmen
  const rohr = (p, r = 0.018, n) => k.rohr('lack', 0x26282a, p, r, 8, n); k.cyl('lack', 0x26282a, 0.034, 0.034, 0.17, 0, 0.92, -0.42, 14, 0.45);
  rohr([[0, 0.95, -0.4], [0, 0.88, -0.15], [0, 0.76, 0.16], [0, 0.55, 0.24]], 0.026);
  for (const s of [-1, 1]) { rohr([[0, 0.86, -0.42], [s * 0.05, 0.66, -0.36], [s * 0.1, 0.36, -0.24], [s * 0.11, 0.3, -0.05], [s * 0.1, 0.32, 0.2], [s * 0.09, 0.56, 0.24]]); rohr([[s * 0.04, 0.8, 0.08], [s * 0.1, 0.8, 0.3], [s * 0.12, 0.84, 0.86]], 0.013); rohr([[s * 0.09, 0.5, 0.24], [s * 0.115, 0.68, 0.42], [s * 0.12, 0.82, 0.66]], 0.012);
    k.box('lack', 0x3a3c3e, 0.035, 0.06, 0.52, s * 0.095, 0.37, 0.5, 0.06, 0, 0, 0.01); // Schwinge
    for (const [z, y] of [[0.12, 0.33], [0.5, 0.41]]) { k.cyl('poly', 0x191a1a, 0.014, 0.014, 0.1, s * 0.19, y, z, 10, 0, 0, H); k.stab('stahl', 0x6c6e6e, [s * 0.11, y + 0.02, z - 0.02], [s * 0.16, y, z], 0.01, 6); } }
  k.cyl('lack', 0x8d1f18, 0.034, 0.034, 0.1, 0, 0.66, 0.34, 12, -0.5); k.feder('lack', 0xb8a02c, 0.034, 0.2, 6, 0.006, 0, 0.44, 0.44, -0.5); k.cyl('stahl', F.stahl, 0.014, 0.014, 0.28, 0, 0.55, 0.39, 8, -0.5);
  // Motor: Gehäuse, Zylinder mit Kühlrippen, Kopf, Vergaser, Krümmer
  k.box('stahl', 0x6f7173, 0.2, 0.2, 0.34, 0, 0.42, 0, 0, 0, 0, 0.03); k.cyl('stahl', 0x818384, 0.1, 0.1, 0.05, 0.115, 0.42, -0.04, 18, 0, 0, H); k.cyl('stahl', 0x5d5f61, 0.08, 0.08, 0.05, -0.115, 0.42, 0.02, 18, 0, 0, H); for (let i = 0; i < 6; i++) k.cyl('stahl', F.stahl, 0.006, 0.006, 0.01, 0.143, 0.42 + Math.cos(i * 1.05) * 0.085, -0.04 + Math.sin(i * 1.05) * 0.085, 6, 0, 0, H);
  for (let i = 0; i < 9; i++) k.box('stahl', 0x8b8d8e, 0.17 - i % 2 * 0.004, 0.006, 0.18, 0, 0.54 + i * 0.016, -0.09 + i * -0.003, 0.18, 0, 0, 0); k.cyl('stahl', 0x5c5e60, 0.06, 0.06, 0.18, 0, 0.6, -0.1, 14, 0.18); k.box('stahl', 0x707274, 0.14, 0.07, 0.16, 0, 0.71, -0.12, 0.18, 0, 0, 0.018);
  k.stab('poly', S, [0.07, 0.72, -0.16], [0.09, 0.8, -0.24], 0.007, 5); k.cyl('poly', 0x222424, 0.035, 0.045, 0.12, 0, 0.68, 0.04, 12, H); k.box('poly', S, 0.17, 0.18, 0.17, 0, 0.66, 0.19, 0, 0, 0, 0.03);
  k.rohr('stahl', 0x9b7b58, [[0.03, 0.69, -0.2], [0.07, 0.62, -0.31], [0.12, 0.42, -0.3], [0.15, 0.33, -0.1], [0.155, 0.36, 0.18], [0.15, 0.5, 0.36]], 0.021, 10, 40); k.dreh('stahl', 0x6e7070, [[0, -0.23], [0.03, -0.23], [0.05, -0.19], [0.052, 0.17], [0.036, 0.21], [0.02, 0.21], [0.016, 0.16]], 0.165, 0.6, 0.62, 18, H - 0.22); k.box('lack', S, 0.012, 0.075, 0.24, 0.222, 0.61, 0.58, -0.2, 0, 0, 0.006);
  // Kette, Ritzel
  k.cyl('stahl', 0x4d4a46, 0.095, 0.095, 0.008, -0.075, R, hz, 24, 0, 0, H); for (const d of [0.09, -0.09]) k.stab('lack', 0x3c3630, [-0.075, 0.4 + d * 0.35, 0.12], [-0.075, R + d, hz], 0.007, 5);
  // Tank, Seitenverkleidung, Sitzbank, Schutzbleche
  k.flaeche('lack', L, (u, v) => { const z = -0.4 + u * 0.44, w = Math.sin(Math.min(1, u * 1.35 + 0.35) * H) * (1 - Math.max(0, u - 0.62) * 1.25) * 0.135, a = (v - 0.5) * Math.PI * 1.25, h = 0.145 - 0.03 * u - 0.05 * Math.max(0, u - 0.75) * 4; return [Math.sin(a) * w, 0.865 - u * 0.02 + Math.cos(a) * h * (Math.cos(a) > 0 ? 0.85 : 0.75), z]; }, 16, 20, { um: true });
  k.kugel('lack', L, 0.1, 1.05, 1.05, 0.3, 0, 0.87, -0.39, 14); k.cyl('stahl', F.stahl, 0.034, 0.034, 0.02, 0, 0.99, -0.24, 16, 0.05); k.druck('nr', 0.13, 0.137, 0.87, -0.2, 0, H, 0, 0xd8d2be); k.druck('nr', 0.13, -0.137, 0.87, -0.2, 0, -H, 0, 0xd8d2be);
  for (const s of [-1, 1]) { profil(k, 'lack', L, [[-0.02, 0.8], [-0.1, 0.6], [-0.32, 0.66], [-0.5, 0.82]], 0.014, s * 0.118, 0.004); profil(k, 'poly', LD, [[0.42, 0.9], [0.36, 0.62], [0.14, 0.7], [0.12, 0.84]], 0.014, s * 0.135, 0.004); }
  k.kissen('stoff', 0x201f1d, 0.23, 0.11, 0.44, 0, 0.83, 0.16, { e: 0.42, falten: 0.002, n: 18 }); k.kissen('stoff', 0x201f1d, 0.25, 0.12, 0.42, 0, 0.88, 0.55, { e: 0.42, falten: 0.002, n: 18, saat: 3 });
  bogen(k, 'lack', L, hz, R, 0.42, 0.432, 62, 172, 0.15, 0); k.box('poly', 0x8c1512, 0.1, 0.05, 0.03, 0, 0.8, 1.1, -0.5, 0, 0, 0.01); k.rohr('lack', 0x26282a, [[-0.12, 0.85, 0.7], [-0.13, 0.9, 0.86], [0, 0.9, 1.02], [0.13, 0.9, 0.86], [0.12, 0.85, 0.7]], 0.011, 6, 24);
  k.kissen('stoff', F.coyote, 0.34, 0.14, 0.17, 0, 0.98, 0.9, { e: 0.55, falten: 0.01, n: 16, saat: 5 }); for (const x of [-0.1, 0.1]) k.riemen('stoff', 0x2b2a22, [[x, 0.92, 0.8], [x, 1.02, 0.82], [x, 1.056, 0.9], [x, 1.02, 0.98], [x, 0.92, 1.0]], 0.025, 0.004);
  k.kissen('stoff', 0x55543c, 0.12, 0.26, 0.3, -0.2, 0.62, 0.7, { e: 0.35, falten: 0.008, n: 16, saat: 2 }); k.kissen('stoff', 0x4a4934, 0.13, 0.08, 0.31, -0.205, 0.74, 0.7, { e: 0.35, falten: 0.004, n: 14 });
  k.into(g);
  // Gabel: Ursprung im Lenkkopf, Y-Achse = Lenkachse (nach hinten geneigt)
  const halter = new T.Group(), gabel = new T.Group(), q = bausatz(ctx), n = 0.45; halter.position.set(0, 0.92, -0.42); halter.rotation.x = n; halter.add(gabel); g.add(halter);
  const lokal = (x, y, z) => { const v = new T.Vector3(x, y - 0.92, z + 0.42).applyAxisAngle(new T.Vector3(1, 0, 0), -n); return [v.x, v.y, v.z]; }; // Fahrzeug → Gabelraum
  for (const s of [-1, 1]) { q.stab('stahl', F.alu, [s * 0.088, 0.13, -0.03], [s * 0.088, -0.36, -0.03], 0.019, 12); const a = lokal(s * 0.088, R, vz); q.stab('lack', 0x3a3c3e, [s * 0.088, -0.26, -0.03], a, 0.026, 12); q.cyl('poly', S, 0.028, 0.028, 0.06, s * 0.088, -0.25, -0.03, 12); }
  for (const y of [0.115, -0.075]) q.box('stahl', 0x55585a, 0.24, 0.032, 0.085, 0, y, -0.015, 0, 0, 0, 0.012);
  const e = (x, y, z) => lokal(x, y, z), lp = [e(-0.4, 1.1, -0.325), e(-0.3, 1.115, -0.36), e(-0.14, 1.1, -0.43), e(-0.06, 1.055, -0.455), e(0.06, 1.055, -0.455), e(0.14, 1.1, -0.43), e(0.3, 1.115, -0.36), e(0.4, 1.1, -0.325)]; q.rohr('lack', 0x2a2c2e, lp, 0.012, 8, 50);
  for (const s of [-1, 1]) { q.stab('poly', S, e(s * 0.31, 1.112, -0.354), e(s * 0.425, 1.095, -0.313), 0.018, 10); q.stab('stahl', F.alu, e(s * 0.27, 1.105, -0.4), e(s * 0.4, 1.085, -0.39), 0.006, 6); q.box('poly', S, 0.05, 0.035, 0.04, ...e(s * 0.26, 1.115, -0.375), 0, 0, 0, 0.008);
    q.riemen('poly', LD, [e(s * 0.43, 1.09, -0.33), e(s * 0.42, 1.09, -0.43), e(s * 0.33, 1.1, -0.48), e(s * 0.24, 1.1, -0.44)], 0.075, 0.008, [0, 1, 0]); // Handschutz
    q.stab('stahl', 0x3a3c3e, e(s * 0.22, 1.11, -0.4), e(s * 0.29, 1.2, -0.4), 0.006, 6); q.cyl('poly', S, 0.042, 0.036, 0.02, ...e(s * 0.31, 1.225, -0.4), 16, H - n); q.cyl('stahl', 0xc6cccc, 0.037, 0.037, 0.004, ...e(s * 0.31, 1.225, -0.388), 16, H - n);
    q.rohr('poly', S, [e(s * 0.25, 1.11, -0.38), e(s * 0.16, 1.16, -0.5), e(s * 0.05, 1.02, -0.52), e(s * 0.03, 0.9, -0.4)], 0.005, 5, 18); }
  q.box('poly', S, 0.2, 0.09, 0.05, ...e(0, 1.13, -0.49), -n + 0.7, 0, 0, 0.012); for (const x of [-0.045, 0.045]) { q.torus('stahl', F.alu, 0.036, 0.004, ...e(x, 1.147, -0.466), -n - 0.88, 0, 0, Math.PI * 2, 16); q.box('glut', 0xd06a28, 0.004, 0.03, 0.002, ...e(x + 0.006, 1.15, -0.466), -n - 0.88, 0, 0.6, 0); }
  q.kissen('lack', L, 0.24, 0.3, 0.07, ...e(0, 0.98, -0.58), { e: 0.6, falten: 0, rx: -n - 0.25, n: 18 }); q.torus('stahl', 0x3a3c3e, 0.078, 0.01, ...e(0, 0.96, -0.625), -n - 0.05, 0, 0, Math.PI * 2, 20);
  q.frame(new T.Matrix4().makeRotationX(-n).multiply(new T.Matrix4().makeTranslation(0, -0.92, 0.42))); bogen(q, 'lack', L, vz, R, 0.385, 0.397, 66, 176, 0.12, 0); q.box('lack', 0x3a3c3e, 0.012, 0.09, 0.05, 0.1, 0.44, -0.66, 0.3, 0, 0, 0.008); q.frame(null); q.into(gabel);
  const licht = leuchte(0.072, 0, 0, 0, 0xfff0d0); licht.position.set(...e(0, 0.96, -0.625)); licht.rotation.x = -n; gabel.add(licht);
  const vr = radGruppe(speichenrad(ctx, R, 0.085, 1), ...lokal(0, R, vz)), hr = radGruppe(speichenrad(ctx, R, 0.11, 1), 0, R, hz); vr.rotation.x = -n; gabel.add(vr); g.add(hr);
  g.userData = { name: 'Motorrad', footprint: 1.1, height: 1.3, gabel, raeder: [vr, hr], licht: [licht], glas: [] }; return g;
}
