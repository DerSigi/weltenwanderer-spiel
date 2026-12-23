// Jagdflugzeug „Habicht“: Senkrechtstarter mit Knickflügel, zwei Seitenleitwerken, Glaskanzel und zwei Bordkanonen in den Flügelwurzeln.
// Bewegliche Teile: fahrwerk (im Flug eingezogen), klappen (Hubschacht, nur beim Schweben offen), knueppel, glut (Triebwerksglut).
import { T, F, bausatz, glasMesh, leuchte, schalensitz } from './teile.js';
import { FAHRZEUGE } from '../../game/fahrzeugDaten.js';

export function buildJet(ctx) {
  const g = new T.Group(), k = bausatz(ctx), H = Math.PI / 2, D = FAHRZEUGE.jet, L = 0x5f6a70, LD = 0x48525a, U = 0x7a858a, S = F.schwarz;
  const ring = (z, b, u, o, e = 0.75) => ({ z, b, u, o, e }), punkt = (r, a) => { const c = Math.cos(a), s = Math.sin(a), f = (v) => Math.sign(v) * Math.abs(v) ** r.e; return [f(c) * r.b, (r.o + r.u) / 2 + f(s) * (r.o - r.u) / 2, r.z]; };
  const zwischen = (R, u) => { const t = Math.min(R.length - 1.0001, u * (R.length - 1)), i = t | 0, f = t - i, a = R[i], b = R[i + 1], q = f * f * (3 - 2 * f) * 0.35 + f * 0.65, s = (n) => a[n] + (b[n] - a[n]) * q; return { z: a.z + (b.z - a.z) * f, b: s('b'), u: s('u'), o: s('o'), e: s('e') }; };
  const haut = (st, c, R, a0, a1, nu, nv, { x = 0, um = true, ton = null } = {}) => k.flaeche(st, c, (u, v) => { const p = punkt(zwischen(R, u), a0 + (a1 - a0) * v); p[0] += x; return p; }, nu, nv, { um, ton });
  /** Tragfläche aus Wurzel- und Randprofil: [x, y, zVorn, zHinten, Dicke]. */
  const flosse = (a, b, c = L, st = 'blech') => { const P = [], prof = [[0, 0], [0.12, 0.42], [0.35, 0.5], [0.7, 0.3], [1, 0.03], [1, -0.03], [0.7, -0.22], [0.35, -0.38], [0.12, -0.32]], n = prof.length, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * Math.sign(dx || 1), ny = Math.abs(dx) / l || 0; const p = ([x, y, v, h, d], [t, q]) => [x + nx * q * d + (ny ? 0 : q * d), y + ny * q * d, v + (h - v) * t], um = dx < 0; const tri = (A, B, C) => um ? P.push(...A, ...B, ...C) : P.push(...A, ...C, ...B);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = p(a, prof[i]), B = p(a, prof[j]), C = p(b, prof[j]), E = p(b, prof[i]); tri(A, B, C); tri(A, C, E); if (i > 0 && i < n - 1) tri(p(b, prof[0]), p(b, prof[i + 1]), p(b, prof[i])); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); k.put(st, c, k.weich(q, 0.5)); };
  // Rumpf: Nase, Kanzelwanne (oben offen), Rücken, Heck
  const oben = (u, v) => 1 - 0.18 * Math.max(0, -Math.sin(v * Math.PI * 2)); // Bauch heller lackiert wirkt wie Luftspiegelung
  const nase = [ring(-5.55, 0.015, 1.2, 1.23, 1), ring(-5.2, 0.14, 1.07, 1.37, 0.95), ring(-4.6, 0.3, 0.92, 1.55, 0.88), ring(-3.75, 0.47, 0.8, 1.78, 0.8)]; haut('blech', L, nase, 0, Math.PI * 2, 22, 26, { ton: oben }); k.stab('stahl', F.stahl, [0, 1.215, -5.5], [0, 1.215, -6.0], 0.012, 8);
  const st = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, sims = (z) => 1.29 + 0.42 * st((z + 3.75) / 0.75) + 0.2 * st((z + 3.2) / 1.6); // Unterkante der Kanzel: vorn an der Nase, dann hoch über die Schultern
  const wanne = []; for (let i = 0; i <= 12; i++) { const z = -3.75 + i * 2.4 / 12, u = i / 12, t = 0.8 - 0.12 * st(u); wanne.push(ring(z, 0.47 + 0.21 * st(u * 1.2), t, 2 * sims(z) - t, 0.8 - 0.05 * u)); } haut('blech', L, wanne, Math.PI, Math.PI * 2, 24, 24); haut('poly', 0x2b2e30, wanne.map(r => ring(r.z, r.b * 0.93, r.u + 0.25, 2 * sims(r.z) - r.u - 0.25, r.e)), Math.PI, Math.PI * 2, 24, 20, { um: false });
  const rumpf = [ring(-1.7, 0.7, 0.68, 2.1), ring(-0.9, 0.78, 0.66, 2.4, 0.7), ring(0.6, 0.86, 0.66, 2.34, 0.68), ring(2.4, 0.84, 0.7, 2.18, 0.68), ring(4.0, 0.7, 0.86, 1.98, 0.75), ring(4.7, 0.6, 0.95, 1.9, 0.85)]; haut('blech', L, rumpf, 0, Math.PI * 2, 34, 30, { ton: oben }); k.box('lack', LD, 1.12, 1.1, 0.06, 0, 1.62, -1.72, 0, 0, 0, 0.02);
  for (const s of [-1, 1]) {
    // Lufteinläufe mit schwarzem Schacht
    const ein = [ring(-1.75, 0.3, 0.95, 1.95, 0.45), ring(-0.6, 0.36, 0.86, 2.0, 0.5), ring(1.2, 0.36, 0.82, 1.9, 0.6), ring(2.8, 0.2, 0.95, 1.7, 0.8)]; haut('blech', L, ein, 0, Math.PI * 2, 20, 22, { x: s * 0.86 }); haut('poly', 0x0d0e0f, [ring(-1.76, 0.27, 0.99, 1.91, 0.45), ring(-0.9, 0.24, 1.05, 1.8, 0.6)], 0, Math.PI * 2, 6, 18, { x: s * 0.86, um: false }); k.box('poly', 0x060707, 0.5, 0.8, 0.02, s * 0.86, 1.43, -0.95, 0, 0, 0, 0); k.box('lack', LD, 0.03, 0.92, 0.7, s * 0.56, 1.45, -1.9, 0, s * 0.05, 0, 0.008);
    // Flügel mit Klappen, Randbogen, Höhenleitwerk, Seitenleitwerk
    flosse([s * 0.95, 1.5, -0.9, 3.05, 0.3], [s * 2.6, 1.52, 0.75, 3.0, 0.18]); flosse([s * 2.6, 1.52, 0.75, 3.0, 0.18], [s * 3.8, 1.4, 2.0, 2.95, 0.07]); k.box('poly', 0x2c3134, 1.5, 0.012, 0.025, s * 1.8, 1.585, 2.5, 0.05, s * 0.012, 0, 0); k.box('poly', 0x2c3134, 0.02, 0.012, 0.5, s * 1.1, 1.61, 2.75, 0, 0, 0, 0); k.box('lack', LD, 0.05, 0.06, 1.2, s * 3.8, 1.4, 2.5, 0, 0, 0, 0.015);
    flosse([s * 0.6, 1.4, 3.9, 5.15, 0.13], [s * 1.9, 1.32, 4.75, 5.4, 0.05], LD); flosse([s * 0.62, 1.85, 3.2, 4.85, 0.14], [s * 1.12, 3.45, 4.35, 5.15, 0.05]); k.cyl('glut', s < 0 ? 0x8c1512 : 0x1c7a34, 0.03, 0.03, 0.12, s * 3.83, 1.4, 2.05, 10, H);
    // Bordkanone in der Flügelwurzel
    const [mx, my, mz] = D.muendungen[s < 0 ? 0 : 1]; k.cyl('lack', LD, 0.13, 0.1, 1.5, mx * 1.02, my, mz + 1.25, 16, -H); k.cyl('stahl', 0x34373a, 0.045, 0.045, 0.7, mx, my, mz + 0.35, 14, H); k.cyl('stahl', 0x222426, 0.062, 0.055, 0.16, mx, my, mz + 0.08, 14, H); k.cyl('poly', 0x050505, 0.03, 0.03, 0.01, mx, my, mz - 0.004, 12, H); for (let i = 0; i < 4; i++) k.box('poly', 0x15171a, 0.012, 0.03, 0.09, mx + s * 0.112, my + 0.02, mz + 0.85 + i * 0.13, 0, 0, 0, 0);
    k.druck('nr', 0.62, s * 0.715, 1.25, -2.05, 0, s * H, 0, 0xb9bcaa); k.druck('luft', 1.25, s * 0.873, 1.75, 1.6, 0, s * H, 0, 0xb9bcaa); k.druck('notaus', 0.26, s * 0.655, 1.5, -2.75, 0, s * (H - 0.12), 0, 0xc79a1e);
  }
  // Paneelfugen, Antennen, Hubschacht auf dem Rücken
  for (const z of [0.1, 1.4, 2.6]) k.torus('poly', 0x33393d, 0.5, 0.006, 0, z < 1 ? 1.87 : 1.75, z, 0, 0, 0.35, Math.PI - 0.7, 18); k.stab('lack', LD, [0, 2.34, 0.9], [0, 2.62, 1.08], 0.014, 6);
  k.box('poly', 0x101213, 0.72, 0.02, 0.9, 0, 2.375, -0.25, 0.03, 0, 0, 0); for (let i = 0; i < 6; i++) k.box('stahl', 0x4c5255, 0.7, 0.02, 0.03, 0, 2.388 - i * 0.004, -0.6 + i * 0.14, 0.6, 0, 0, 0);
  // Triebwerksdüse
  k.dreh('stahl', 0x3d3a37, [[0.56, 0], [0.55, 0.25], [0.44, 0.62], [0.4, 0.62], [0.42, 0.2], [0.4, 0.0]], 0, 1.42, 4.68, 30, H, 0, 0, 0.5); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.box('stahl', 0x55504a, 0.03, 0.02, 0.56, Math.cos(a) * 0.51, 1.42 + Math.sin(a) * 0.51, 4.98, 0, 0, a, 0.004); }
  k.cyl('stahl', 0x1a1817, 0.4, 0.4, 0.02, 0, 1.42, 4.72, 26, H);
  // Cockpit: Schleudersitz, Instrumente, Zielanzeige
  schalensitz(k, ...D.sitze[0].p, { fuss: 0.1, farbe: 0x3b3e36, lehne: 0.7, b: 0.46 }); k.box('lack', S, 0.4, 0.95, 0.09, 0, 1.85, -2.13, 0.14, 0, 0, 0.02); k.box('lack', 0x1b1d1f, 0.86, 0.3, 0.1, 0, 1.86, -3.36, -0.2, 0, 0, 0.02); k.kissen('poly', 0x191b1c, 0.9, 0.07, 0.42, 0, 2.02, -3.5, { e: 0.4, falten: 0, n: 16 });
  k.schirm('schirmFlug', 0.27, -0.24, 1.87, -3.3, -0.2); k.schirm('schirmFlug', 0.27, 0.24, 1.87, -3.3, -0.2); k.schirm('schirmFunk', 0.16, 0, 1.75, -3.27, -0.2); for (const s of [-1, 1]) { k.box('poly', 0x232628, 0.18, 0.1, 0.9, s * 0.42, 1.55, -2.7, 0, 0, 0, 0.015); k.druck('lampen', 0.14, s * 0.42, 1.606, -2.8, -H, 0, 0); k.box('stahl', 0x5f6162, 0.09, 0.13, 0.014, s * 0.14, 1.27, -3.38, -0.5, 0, 0, 0.004); }
  k.box('lack', S, 0.045, 0.16, 0.045, -0.33, 1.68, -2.88, 0.2, 0, 0, 0.012); // Schubhebel
  for (const s of [-1, 1]) k.stab('lack', S, [s * 0.09, 2.03, -3.42], [s * 0.1, 2.16, -3.38], 0.006, 5); k.into(g);
  // Kanzelglas mit Rahmen
  const glasR = [ring(-3.76, 0.46, 0, 1.79, 0.8), ring(-3.3, 0.52, 0, 2.3, 0.9), ring(-2.7, 0.57, 0, 2.55, 0.9), ring(-2.1, 0.6, 0, 2.55, 0.9), ring(-1.55, 0.6, 0, 2.38, 0.9)], P = [], I = [], nu = 18, nv = 20;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const r = zwischen(glasR, i / nu), sill = sims(r.z); r.u = 2 * sill - r.o; const p = punkt(r, Math.PI * j / nv); P.push(...p); if (i && j) { const a = (i - 1) * (nv + 1) + j - 1, b = a + nv + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gg.setIndex(I); gg.computeVertexNormals(); const glas = [glasMesh(gg), glasMesh(new T.PlaneGeometry(0.2, 0.2).rotateX(-0.45).translate(0, 2.2, -3.42))]; g.add(...glas);
  const f = bausatz(ctx), rg = new T.Group(), bogen = (u, d) => { const q = []; for (let j = 0; j <= 14; j++) { const r = zwischen(glasR, u), sill = sims(r.z); r.u = 2 * sill - r.o; q.push(punkt(r, Math.PI * j / 14)); } f.rohr('lack', LD, q, d, 6, 28); }; bogen(0.3, 0.018); bogen(0.99, 0.028); for (const s of [-1, 1]) f.rohr('lack', LD, [0, 0.06, 0.12, 0.2, 0.3, 0.45, 0.6, 0.8, 0.99].map(u => { const r = zwischen(glasR, u); return [s * (r.b + 0.03), sims(r.z), r.z]; }), 0.02, 6, 20); f.into(rg); g.add(...rg.children.slice());
  // Fahrwerk
  const fahrwerk = new T.Group(), w = bausatz(ctx); for (const [x, z, r] of [[0, -3.1, 0.24], [-1.2, 1.6, 0.31], [1.2, 1.6, 0.31]]) { w.stab('stahl', 0x8a8e90, [x, r, z], [x * 0.75, 1.0, z - 0.08], 0.05, 12); w.stab('stahl', F.stahl, [x * 0.96, r + 0.2, z], [x * 0.7, 0.95, z + 0.45], 0.022, 8); for (const s of x ? [0] : [-0.09, 0.09]) { w.dreh('poly', F.gummi, [[r * 0.5, -0.07], [r * 0.93, -0.075], [r, -0.04], [r, 0.04], [r * 0.93, 0.075], [r * 0.5, 0.07]], x + s + Math.sign(x) * 0.09, r, z, 24, 0, 0, -H, 0.7); w.cyl('lack', 0x9a9d9b, r * 0.5, r * 0.5, 0.1, x + s + Math.sign(x) * 0.09, r, z, 16, 0, 0, H); } w.box('lack', U, 0.025, 0.5, 0.62, x ? x * 0.86 : 0.24, 0.72, z, 0, 0, x ? Math.sign(x) * 0.3 : -0.1, 0.006); if (!x) w.box('lack', U, 0.025, 0.5, 0.62, -0.24, 0.72, z, 0, 0, 0.1, 0.006); } w.into(fahrwerk); g.add(fahrwerk);
  // Klappen des Hubschachts, beim Schweben offen
  const klappen = new T.Group(), kl = bausatz(ctx); for (const s of [-1, 1]) kl.box('lack', L, 0.4, 0.02, 0.92, s * 0.5, 2.5, -0.25, 0.03, 0, s * 1.0, 0.006); kl.into(klappen); const zu = new T.Group(), kz = bausatz(ctx); kz.box('lack', L, 0.78, 0.03, 0.98, 0, 2.395, -0.25, 0.03, 0, 0, 0.01); kz.into(zu); g.add(klappen, zu);
  // Glut in der Düse
  const glutStoff = new T.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), glut = new T.Mesh(new T.ConeGeometry(0.34, 2.6, 20, 1, true).rotateX(H).translate(0, 1.42, 6.1), glutStoff); glut.name = 'rotorscheibe'; glut.castShadow = false; g.add(glut);
  const kn = new T.Group(), q = bausatz(ctx); kn.position.set(0.02, 1.4, -2.98); q.rohr('lack', S, [[0, 0, 0], [0, 0.2, -0.01], [0, 0.32, 0]], 0.013, 8, 12); q.kissen('poly', 0x191a1a, 0.045, 0.13, 0.05, 0, 0.38, 0, { e: 0.6, falten: 0, n: 10 }); q.into(kn); g.add(kn);
  const licht = [leuchte(0.07, 0, 0.82, -3.6, 0xfff4e0)]; g.add(...licht);
  g.userData = { name: 'Jagdflugzeug', footprint: 6, height: 3.6, fahrwerk, klappen, klappenZu: zu, glut, knueppel: kn, glas, licht, raeder: [] }; return g;
}
