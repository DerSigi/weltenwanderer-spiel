// Kampfpanzer „Keiler“: Keilwanne mit Kettenschürzen, drehbarer Turm mit Kanone, Maschinengewehr an der Luke, zwei Plätze auf dem Heck.
// Bewegliche Teile: turm (dreht), rohr (hebt), mg (folgt dem Schützen), raeder (rollen), ketten (Glieder als Instanzen, laufeKetten()).
import { T, F, bausatz, leuchte, radGruppe } from './teile.js';
import { FAHRZEUGE } from '../../game/fahrzeugDaten.js';

const H = Math.PI / 2, GLIEDER = 74;
// Laufbahn der Kette von der Seite: [z, y], unten nach vorn, oben zurück
const BAHN = new T.CatmullRomCurve3([[2.15, 0.05], [1, 0.045], [-1, 0.045], [-2.15, 0.05], [-2.62, 0.22], [-2.98, 0.6], [-2.86, 0.94], [-2.5, 1.04], [-1, 1.0], [1, 1.0], [2.5, 1.04], [2.9, 0.93], [3.0, 0.62], [2.66, 0.24]].map(([z, y]) => new T.Vector3(0, y, z)), true, 'catmullrom', 0.4);
let tafel = null; const LAENGE = BAHN.getLength();
const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), X = new T.Vector3(1, 0, 0);
/** Kettenglieder setzen: weg = gefahrene Strecke der Kette in Metern. */
export function laufeKette(netz, weg) {
  tafel ||= Array.from({ length: 513 }, (_, i) => { const p = BAHN.getPointAt(i / 512 % 1), t = BAHN.getTangentAt(i / 512 % 1); return [p.y, p.z, Math.atan2(-t.y, t.z)]; });
  for (let i = 0; i < GLIEDER; i++) { let u = (i / GLIEDER + weg / LAENGE) % 1; if (u < 0) u++; const [y, z, a] = tafel[u * 512 | 0]; netz.setMatrixAt(i, _m.compose(_p.set(0, y, z), _q.setFromAxisAngle(X, a), _s)); } netz.instanceMatrix.needsUpdate = true;
}
/** Körper zwischen zwei Vielecken gleicher Eckenzahl [[x, vor], …] auf den Höhen y0 und y1, mit Boden und Deckel und harten Kanten. */
function keil(k, st, c, a, y0, b, y1) {
  const P = [], n = a.length, A = a.map(([x, v]) => [x, y0, -v]), B = b.map(([x, v]) => [x, y1, -v]), d = (p, q, r) => P.push(...p, ...q, ...r);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; d(A[i], A[j], B[j]); d(A[i], B[j], B[i]); if (i > 0 && i < n - 1) { d(B[0], B[i], B[i + 1]); d(A[0], A[i + 1], A[i]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); k.put(st, c, g);
}
const spiegel = (l) => [...l.map(([x, v]) => [-x, v]), ...l.slice().reverse()]; // linke Hälfte von hinten nach vorn, dann rechts zurück: gegen den Uhrzeiger von oben gesehen

export function buildPanzer(ctx) {
  const g = new T.Group(), k = bausatz(ctx), D = FAHRZEUGE.panzer, L = 0x545841, LD = 0x40442f, S = F.schwarz, ST = 0x4a4b48;
  // Wanne: unten schmal zwischen den Ketten, darüber die Kettenabdeckung mit flachem Bug
  const recht = (b, h, v) => [[-b, -h], [b, -h], [b, v], [-b, v]].map(([x, z]) => [x, z]);
  keil(k, 'blech', LD, recht(0.98, 2.75, 2.35), 0.42, recht(0.98, 3.05, 3.0), 1.06); keil(k, 'blech', L, recht(1.62, 3.15, 3.12), 1.05, recht(1.62, 3.2, 1.55), 1.5);
  for (const s of [-1, 1]) {
    // Kettenschürzen aus Platten mit Schrauben, Schmutzfänger, Laufrollen kommen als eigene Räder
    for (let i = 0; i < 5; i++) { const z = -2.32 + i * 1.16; k.box('lack', i % 2 ? L : 0x4f533d, 0.05, 0.56, 1.12, s * 1.67, 0.92, z, 0, 0, s * -0.03, 0.014); for (const q of [-0.45, 0.45]) for (const y of [0.76, 1.12]) k.cyl('stahl', 0x5d5f5a, 0.022, 0.022, 0.016, s * 1.7, y, z + q, 6, 0, 0, H); }
    k.box('poly', S, 0.6, 0.34, 0.025, s * 1.32, 0.9, 3.17, 0.12, 0, 0, 0.006); k.box('poly', S, 0.6, 0.22, 0.025, s * 1.32, 0.96, -3.14, -0.2, 0, 0, 0.006);
    // Scheinwerfer mit Bügel, Abschleppösen, Rücklicht, Werkzeug, Staukästen
    k.cyl('lack', S, 0.1, 0.085, 0.12, s * 1.28, 1.25, -2.92, 16, H); k.rohr('lack', LD, [[s * 1.44, 1.1, -3.0], [s * 1.44, 1.36, -3.02], [s * 1.12, 1.36, -3.02], [s * 1.12, 1.1, -3.0]], 0.014, 6, 20);
    k.torus('stahl', ST, 0.085, 0.026, s * 0.66, 0.78, -2.94, 0, H, 0, Math.PI * 2, 16); k.torus('stahl', ST, 0.085, 0.026, s * 0.66, 0.78, 3.06, 0, H, 0, Math.PI * 2, 16); k.box('glut', 0x7a1210, 0.12, 0.05, 0.02, s * 1.3, 1.3, 3.2, 0, 0, 0, 0);
    k.box('lack', LD, 0.42, 0.2, 0.95, s * 1.36, 1.6, 1.1, 0, 0, 0, 0.02); k.box('lack', LD, 0.36, 0.17, 0.8, s * 1.4, 1.58, -0.95, 0, 0, 0, 0.02); for (const z of [0.82, 1.38]) k.box('stahl', 0x6b6d66, 0.02, 0.07, 0.05, s * 1.575, 1.62, z, 0, 0, 0, 0.004);
    k.stab('stahl', 0x6d6e68, [s * 1.15, 1.54, 0.5], [s * 1.15, 1.54, 1.7], 0.018, 8); k.riemen('stahl', 0x55564f, [[s * 0.95, 1.535, -1.6], [s * 1.05, 1.54, -0.8], [s * 1.12, 1.54, 0.2]], 0.045, 0.02);
    // Haltegriffe und Trittblech für die Plätze auf dem Heck
    k.rohr('lack', S, [[s * 1.02, 1.5, 2.2], [s * 1.02, 1.8, 2.22], [s * 1.02, 1.8, 2.88], [s * 1.02, 1.5, 2.9]], 0.018, 6, 24); k.kissen('stoff', 0x3f3e30, 0.44, 0.07, 0.56, s * 1.36, 1.5, 2.55, { e: 0.3, falten: 0.006, n: 14 });
    // Auspuff
    k.cyl('lack', S, 0.1, 0.1, 0.12, s * 0.55, 1.2, 3.2, 14, H); k.cyl('stahl', 0x3a2f28, 0.075, 0.075, 0.14, s * 0.55, 1.2, 3.21, 14, H);
  }
  // Motordeck mit Gittern, Fahrerluke mit Winkelspiegeln, Bugplatte
  k.box('lack', LD, 1.7, 0.04, 1.35, 0, 1.52, 2.42, 0, 0, 0, 0.012); for (const x of [-0.42, 0.42]) { k.box('poly', 0x141514, 0.7, 0.012, 1.1, x, 1.546, 2.42, 0, 0, 0, 0); for (let i = 0; i < 13; i++) k.box('lack', 0x4a4e39, 0.7, 0.03, 0.03, x, 1.558, 1.92 + i * 0.083, 0.5, 0, 0, 0.004); }
  const bug = Math.atan2(0.45, 1.57); k.cyl('lack', LD, 0.34, 0.34, 0.06, 0, 1.36, -2.02, 24, bug); for (const x of [-0.24, 0, 0.24]) { k.box('lack', S, 0.17, 0.1, 0.1, x, 1.34, -2.36, bug, x * -0.7, 0, 0.012); k.box('stahl', 0x6f8790, 0.13, 0.055, 0.006, x + x * 0.1, 1.35, -2.415, bug, x * -0.7, 0, 0); }
  for (let i = 0; i < 4; i++) k.box('stahl', ST, 0.26, 0.05, 0.12, -0.45 + i * 0.3, 1.17, -2.72, bug, 0, 0, 0.012); k.druck('nr', 0.62, 1.1, 1.335, -2.13, -H + bug, 0, 0, 0xb9bcaa);
  k.box('lack', LD, 0.5, 0.3, 0.14, 0, 0.9, 3.12, 0, 0, 0, 0.02); k.druck('warn', 0.5, 0, 1.34, 3.2, 0.05); k.into(g);

  // ---------- Turm ----------
  const turm = new T.Group(), t = bausatz(ctx); turm.position.set(...D.turm.p);
  t.cyl('lack', S, 1.12, 1.12, 0.06, 0, 0.02, 0, 40);
  keil(t, 'blech', L, spiegel([[1.02, -1.95], [1.36, -1.5], [1.36, 0.45], [0.66, 1.72]]).reverse(), 0.05, spiegel([[1.08, -1.98], [1.4, -1.5], [1.42, 0.5], [0.6, 1.9]]).reverse(), 0.34);
  keil(t, 'blech', L, spiegel([[1.08, -1.98], [1.4, -1.5], [1.42, 0.5], [0.6, 1.9]]).reverse(), 0.34, spiegel([[0.94, -1.8], [1.12, -1.4], [1.1, 0.3], [0.52, 1.1]]).reverse(), 0.74);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const w = s * (0.5 + i * 0.16); t.stab('lack', LD, [s * 1.26, 0.5, -0.05 + i * 0.15], [s * 1.26 + Math.sin(w) * 0.2, 0.62, -0.05 + i * 0.15 - Math.cos(w) * 0.2], 0.044, 12); } // Nebelwerfer
    for (let i = 0; i < 2; i++) t.box('lack', 0x4b4f3a, 0.05, 0.3, 0.72, s * 1.3, 0.55, 0.55 + i * 0.76, 0, 0, s * 0.62, 0.02); t.druck('nr', 0.5, s * 1.405, 0.2, -0.02, 0, s * H, 0, 0xb9bcaa);
  }
  // Staukorb am Heck mit Planen und Kanistern
  for (const y of [0.16, 0.42, 0.66]) t.rohr('lack', LD, [[-1.0, y, 1.9], [-1.0, y, 2.42], [1.0, y, 2.42], [1.0, y, 1.9]].map(p => p), 0.014, 5, 30); for (let i = 0; i < 9; i++) t.stab('lack', LD, [-1 + i * 0.25, 0.14, 2.42], [-1 + i * 0.25, 0.68, 2.42], 0.01, 5);
  t.kissen('stoff', 0x5d583f, 0.85, 0.3, 0.38, -0.45, 0.34, 2.15, { e: 0.5, falten: 0.018, saat: 3 }); t.kissen('stoff', 0x4a4a38, 0.5, 0.36, 0.34, 0.3, 0.36, 2.15, { e: 0.4, falten: 0.014, saat: 5 }); t.box('lack', F.oliv, 0.17, 0.42, 0.33, 0.76, 0.38, 2.15, 0, 0, 0, 0.03);
  // Dach: Zielgerät, Luke mit Ring, Antennen
  const [ox, oy, oz] = D.optik; t.box('lack', LD, 0.34, 0.34, 0.36, ox, 0.88, oz + 0.32, 0, 0, 0, 0.03); t.box('stahl', 0x31424a, 0.2, 0.14, 0.012, ox, 0.93, oz + 0.135, 0, 0, 0, 0); t.box('lack', S, 0.4, 0.03, 0.44, ox, 1.06, oz + 0.3, 0, 0, 0, 0.008);
  const lx = D.sitze[1].p[0], lz = D.sitze[1].p[2] - D.turm.p[2]; t.torus('lack', LD, 0.4, 0.05, lx, 0.77, lz, H, 0, 0, Math.PI * 2, 30); t.cyl('poly', 0x0c0d0c, 0.38, 0.38, 0.01, lx, 0.752, lz, 28); t.cyl('lack', L, 0.36, 0.36, 0.05, lx, 1.03, lz + 0.62, 26, H - 0.3); t.stab('stahl', ST, [lx, 0.76, lz + 0.42], [lx, 0.82, lz + 0.56], 0.03, 8);
  t.cyl('lack', LD, 0.3, 0.3, 0.05, -0.52, 0.77, 0.62, 24); t.box('stahl', ST, 0.14, 0.03, 0.05, -0.52, 0.81, 0.78, 0, 0, 0, 0.006);
  for (const [x, h] of [[-0.98, 1.7], [0.98, 1.35]]) { t.cyl('poly', S, 0.035, 0.025, 0.14, x, 0.72, 1.5, 10); t.stab('poly', 0x191a19, [x, 0.75, 1.5], [x * 1.03, 0.75 + h, 1.62], 0.007, 5); }
  t.into(turm); g.add(turm);
  // Rohr mit Blende, Rauchabsauger und Mündungsbremse, Lager vorn im Turm
  const rohr = new T.Group(), r = bausatz(ctx), R = D.rohr.l; rohr.position.set(...D.rohr.p);
  keil(r, 'lack', LD, [[-0.42, -0.3], [0.42, -0.3], [0.3, 0.52], [-0.3, 0.52]], -0.24, [[-0.42, -0.3], [0.42, -0.3], [0.26, 0.4], [-0.26, 0.4]], 0.24); const lauf = (a, b, r0, r1, st = 'lack', c = L) => r.cyl(st, c, r0, r1, b - a, 0, 0, -(a + b) / 2, 22, -H);
  lauf(0.4, 0.95, 0.15, 0.125, 'lack', LD); lauf(0.9, R - 0.32, 0.098, 0.082); for (const q of [1.15, 1.65, 2.75, 3.2]) lauf(q, q + 0.05, 0.106, 0.106, 'stahl', ST); lauf(2.0, 2.55, 0.135, 0.135, 'lack', LD);
  lauf(R - 0.34, R, 0.118, 0.118, 'lack', LD); for (const s of [-1, 1]) for (const q of [0.1, 0.23]) r.box('poly', 0x101110, 0.02, 0.12, 0.07, s * 0.112, 0, -(R - q), 0, 0, 0, 0.004); r.cyl('poly', 0x080808, 0.062, 0.062, 0.02, 0, 0, -R - 0.004, 18, H); r.cyl('stahl', ST, 0.03, 0.025, 0.3, 0.29, 0.02, -0.5, 10, H);
  r.into(rohr); turm.add(rohr);
  // Maschinengewehr auf der Luke
  const mg = new T.Group(), m = bausatz(ctx); mg.position.fromArray(D.sitze[1].p.map((v, i) => v - D.turm.p[i] + D.mg[i]));
  m.box('lack', 0x26282a, 0.09, 0.12, 0.5, 0, 0.02, 0, 0, 0, 0, 0.012); m.cyl('stahl', 0x2b2d2f, 0.03, 0.03, 0.42, 0, 0.03, -0.45, 14, H); for (let i = 0; i < 6; i++) m.torus('stahl', 0x1e2021, 0.032, 0.004, 0, 0.03, -0.3 - i * 0.055, 0, 0, 0, Math.PI * 2, 14); m.cyl('stahl', 0x232526, 0.016, 0.016, 0.42, 0, 0.03, -0.84, 12, H); m.cyl('stahl', 0x1b1c1d, 0.025, 0.02, 0.08, 0, 0.03, -1.06, 12, H);
  m.box('lack', F.oliv, 0.17, 0.2, 0.28, -0.17, -0.02, -0.04, 0, 0, 0, 0.012); m.riemen('stahl', F.messing, [[-0.12, 0.09, -0.04], [-0.08, 0.11, -0.04], [-0.04, 0.08, -0.04]], 0.06, 0.012, [0, 0, 1]); for (const s of [-1, 1]) { m.stab('poly', S, [s * 0.12, -0.06, 0.24], [s * 0.12, 0.08, 0.24], 0.017, 8); m.stab('stahl', ST, [0, 0.02, 0.22], [s * 0.12, 0.02, 0.24], 0.012, 6); }
  m.box('lack', LD, 0.62, 0.3, 0.016, 0, 0.0, -0.24, -0.12, 0, 0, 0.004); m.stab('lack', S, [0, -0.04, 0], [0, -0.3, 0.02], 0.028, 8); m.torus('stahl', 0x2b2d2f, 0.03, 0.004, 0, 0.13, -0.2, 0, 0, 0, Math.PI * 2, 14); m.into(mg); turm.add(mg);

  // ---------- Laufwerk ----------
  const rolle = new T.Group(), q = bausatz(ctx), W = D.rad; q.dreh('poly', F.gummi, [[W * 0.7, -0.17], [W * 0.98, -0.17], [W, -0.15], [W, -0.03], [W * 0.75, -0.02], [W * 0.75, 0.02], [W, 0.03], [W, 0.15], [W * 0.98, 0.17], [W * 0.7, 0.17]], 0, 0, 0, 26, 0, 0, -H, 0.5);
  q.dreh('lack', L, [[W * 0.76, 0.0], [W * 0.74, 0.16], [W * 0.68, 0.1], [W * 0.4, 0.06], [W * 0.25, 0.11], [0, 0.12]], 0, 0, 0, 22, 0, 0, -H, 0.5); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; q.cyl('stahl', ST, 0.02, 0.02, 0.03, 0.09, Math.cos(a) * W * 0.5, Math.sin(a) * W * 0.5, 6, 0, 0, -H); } q.into(rolle);
  const treib = new T.Group(), zr = bausatz(ctx); zr.dreh('lack', LD, [[0.1, -0.14], [0.28, -0.14], [0.28, 0.14], [0.26, 0.08], [0.16, 0.06], [0.12, 0.12], [0, 0.12]], 0, 0, 0, 24, 0, 0, -H, 0.5); for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; zr.box('stahl', ST, 0.06, 0.08, 0.07, 0, Math.cos(a) * 0.3, Math.sin(a) * 0.3, a, 0, 0, 0.01); } zr.into(treib);
  const raeder = []; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) raeder.push(radGruppe(rolle, s * 1.32, W + 0.07, -2.05 + i * 0.82, s < 0)); for (const z of [-2.62, 2.64]) raeder.push(radGruppe(treib, s * 1.32, 0.66, z, s < 0)); } g.add(...raeder);
  // Kette: ein Glied als Vorlage, 74 Instanzen je Seite
  const gl = new T.Group(), gk = bausatz(ctx), GL = LAENGE / GLIEDER; gk.box('stahl', 0x3b3a36, 0.5, 0.04, GL * 0.94, 0, 0, 0, 0, 0, 0, 0.008); gk.box('stahl', 0x35342f, 0.4, 0.035, GL * 0.3, 0, -0.03, 0, 0, 0, 0, 0.006); gk.box('stahl', 0x45443f, 0.05, 0.09, GL * 0.4, 0, 0.06, 0, 0, 0, 0, 0.008); for (const s of [-1, 1]) gk.cyl('stahl', 0x504f49, 0.022, 0.022, 0.07, s * 0.26, 0, GL * 0.4, 8, 0, 0, H); gk.into(gl);
  const ketten = [-1, 1].map(s => { const n = new T.InstancedMesh(gl.children[0].geometry, gl.children[0].material, GLIEDER); n.position.x = s * 1.32; n.name = 'kette'; laufeKette(n, 0); n.computeBoundingSphere(); return n; }); g.add(...ketten);
  const licht = [-1, 1].map(s => leuchte(0.08, s * 1.28, 1.25, -2.99, 0xfff0d0)); g.add(...licht);
  g.userData = { name: 'Panzer', footprint: 4, height: 2.6, turm, rohr, mg, raeder, ketten, licht, glas: [] }; return g;
}
