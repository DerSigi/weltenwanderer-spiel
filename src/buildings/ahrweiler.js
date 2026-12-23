// Ahrweiler: Fachwerkhäuser nach echten Grundrissen, Stadtmauer mit vier Toren, St. Laurentius, Gassen und Bäche.
// Anders als die übrigen Stadtkarten stehen die Häuser in beliebigen Winkeln, deshalb wird die Karte in Kacheln zu 64 m
// zusammengefasst: je Kachel eine Grundform (sichtbar und fest) und Feinteile (Balken, Rahmen), die nur aus der Nähe erscheinen.
// Alles mit Kollision entsteht auch im Server gleich; 'optik' fehlt dort.
import * as THREE from 'three';
import { sammler, alsStoff, GLAS } from './baukasten.js';
import { toon } from '../world/materials.js';
import { finishSurface } from '../world/detail.js';
import { karten } from '../nature/fernwald.js';
import { laubMaterial } from '../nature/laub.js';
import { ladenschild } from './schilder.js';
import { HAEUSER, KIRCHE, MAUERN, WASSER, WEGE } from '../world/extra-maps/ahrweiler-daten.mjs';
import { TORE, ALTSTADT, HALB, inFlaeche, abstand, lage } from '../world/extra-maps/ahrweiler.mjs';

const KACHEL = 64, NAH = 95, HOCH = 3.2; // Kachelgröße, Sichtweite der Feinteile, Höhe des Erdgeschosses
const farben = (l, art) => l.map(c => alsStoff(c, art));
const PUTZ = farben([0xd9d2c0, 0xcfc3a4, 0xc9b48c, 0xb9a58a, 0xd2c8b4, 0xbfae92, 0xa8ada0, 0xc4a78f], 'wandrein'); // gepflegte Altstadt
const SOCKEL = farben([0x8d8478, 0x9a9080, 0x7d766c], 'stein'), KLINKER = farben([0x86503c, 0x75483a], 'klinker');
const BALKEN = farben([0x3c2a1e, 0x4a3326, 0x2f2620, 0x5a2f24], 'holz'), TUER = farben([0x5a3f2a, 0x41503f, 0x4a3430], 'holz'), LADEN = farben([0x4f5f4a, 0x6b3b30, 0x44505c], 'holz');
const SCHIEFER = farben([0x3a3d42, 0x45474b, 0x33363b], 'dach'), ZIEGEL = farben([0x6d4034, 0x7a4a3a], 'dach');
const RAHMEN = alsStoff(0xd8d4c8, 'glatt'), BRUCH = alsStoff(0x837a6b, 'stein'), BRUCH2 = alsStoff(0x756d61, 'stein'), KALK = alsStoff(0xb8ad96, 'kalk'), TUFF = alsStoff(0xa89a80, 'stein');
const DIELE = alsStoff(0x6b5038, 'holz'), DECKE = alsStoff(0xc9c1ae, 'wandrein'), LICHT = alsStoff(0xffe2b0, 'leuchte'), FASS = alsStoff(0x6a4a2c, 'holz'), REIF = alsStoff(0x3a3a38, 'stahl'), TUCH = farben([0x7d3b32, 0x36556b, 0x5a6a44], 'stoff'), WASSERF = alsStoff(0x2f4a4c, 'nass'), GRUEN = alsStoff(0x55663a, 'moos');

const zufall = (s) => { s = (s * 7919 + 101) % 2147483647; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); z(); return z; };
const waehle = (l, z) => l[Math.floor(z() * l.length)];

/** Dreiecke aus Punktlisten (gegen den Uhrzeigersinn von außen gesehen). */
function netz(ecken) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3)); g.computeVertexNormals(); return g;
}
const viereck = (a, b, c, d) => netz([...a, ...c, ...b, ...a, ...d, ...c]); // a→b entlang der Kante, c und d oben
/** Waagerechte Fläche über einem Grundriss, oben = 1 nach oben, -1 nach unten sichtbar. */
function deckel(l, y, oben = 1) {
  const tri = THREE.ShapeUtils.triangulateShape(l.map(p => new THREE.Vector2(p[0], p[1])), []), out = [];
  for (const [i, j, k] of tri) {
    const a = l[i], b = l[j], c = l[k], n = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); // y-Anteil der Normalen
    for (const p of (n * oben > 0 ? [a, b, c] : [a, c, b])) out.push(p[0], y, p[1]);
  }
  return netz(out);
}
/** Kante a→b eines Grundrisses (Fläche links herum in x/z): u = entlang, n = nach außen. */
function kante(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
  return { a, b, L, ux, uz, nx: uz, nz: -ux, ry: Math.atan2(-uz, ux), bei: (s, q = 0) => [a[0] + ux * s + uz * q, a[1] + uz * s - ux * q] };
}

/** nur(x, z): nur dieser Ausschnitt mit Häusern und Kirche, ohne Mauer, Tore und Boden (Lobby-Hintergrund). */
export function baueAhrweiler(szene, plan, { ctxFor, collisionOnly = false, nur = null } = {}) {
  const E = plan.ebene, L = lage(), colliders = [], beute = [], kacheln = new Map();
  const ctx = { ...ctxFor(31), nurKollision: collisionOnly };
  const kachel = (x, z) => {
    const i = Math.floor(x / KACHEL), j = Math.floor(z / KACHEL), k = i * 1000 + j; let t = kacheln.get(k);
    if (!t) kacheln.set(k, t = { x: (i + 0.5) * KACHEL, z: (j + 0.5) * KACHEL, grob: sammler(ctx), fein: sammler(ctx) });
    for (const S of [t.grob, t.fein]) { S.mauer = false; S.lokal = true; }
    return t;
  };
  /** Quader entlang einer Kante: s0..s1 auf der Kante, q = Abstand nach außen. */
  const balken = (S, K, s0, s1, y0, y1, q0, q1, f, mod) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
    const [x, z] = K.bei((s0 + s1) / 2, (q0 + q1) / 2), g = new THREE.BoxGeometry(s1 - s0, y1 - y0, Math.abs(q1 - q0));
    g.rotateY(K.ry); g.translate(x, (y0 + y1) / 2, z); S.add(f, g, mod);
  };
  const wand = (S, K, s0, s1, y0, y1, f, q = 0, mod = '') => {
    const [ax, az] = K.bei(s0, q), [bx, bz] = K.bei(s1, q); S.add(f, viereck([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]), mod);
  };
  /** Steht vor der Kante ein anderes Haus? Dann weder Fenster noch Tür. */
  const offen = (K) => [0.25, 0.5, 0.75].every(t => !L.haus(...K.bei(K.L * t, 0.45)));
  const anStrasse = (K) => L.weg(...K.bei(K.L / 2, 3), 2.5);

  // ---------- Dach: jede Kante läuft zum First hinauf, so folgt das Dach jedem Grundriss ----------
  function dach(S, l, y, steil, f, giebel, rand = 0.35) {
    let cx = 0, cz = 0; for (const p of l) { cx += p[0] / l.length; cz += p[1] / l.length; }
    let best = null; // Achse: Richtung des kleinsten umschließenden Rechtecks
    for (let i = 0; i < l.length; i++) {
      const K = kante(l[(i || l.length) - 1], l[i]); if (K.L < 1) continue;
      const u = l.map(p => (p[0] - cx) * K.ux + (p[1] - cz) * K.uz), v = l.map(p => -(p[0] - cx) * K.uz + (p[1] - cz) * K.ux);
      const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), A = (u1 - u0) * (v1 - v0);
      if (!best || A < best.A) best = { A, ux: K.ux, uz: K.uz, u0, u1, v0, v1 };
    }
    let { ux, uz, u0, u1, v0, v1 } = best;
    if (v1 - v0 > u1 - u0) { [ux, uz] = [-uz, ux]; [u0, u1, v0, v1] = [v0, v1, -u1, -u0]; }
    const breit = (v1 - v0) / 2, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, halb = Math.max(0, (u1 - u0) / 2 - (giebel ? 0 : breit)), h = Math.min(6, breit * steil);
    const first = (p) => { const t = Math.max(-halb, Math.min(halb, (p[0] - cx) * ux + (p[1] - cz) * uz - um)) + um; return [cx + ux * t - uz * vm, y + h, cz + uz * t + ux * vm]; };
    const n = l.length, K = l.map((p, i) => kante(p, l[(i + 1) % n])), istGiebel = K.map(k => !!giebel && Math.abs(k.ux * ux + k.uz * uz) < 0.5), ab = istGiebel.map(g => g ? 0 : rand);
    const ecke = l.map((p, i) => { // Schnitt der beiden versetzten Kanten, die sich in p treffen
      const A = K[(i + n - 1) % n], B = K[i], a = ab[(i + n - 1) % n], b = ab[i], det = A.nx * B.nz - A.nz * B.nx;
      if (Math.abs(det) < 0.25) return [p[0] + B.nx * Math.max(a, b), p[1] + B.nz * Math.max(a, b)];
      return [p[0] + (a * B.nz - b * A.nz) / det, p[1] + (b * A.nx - a * B.nx) / det];
    });
    for (let i = 0; i < n; i++) {
      const [ax, az] = ecke[i], [bx, bz] = ecke[(i + 1) % n], a = [ax, y - 0.05, az], b = [bx, y - 0.05, bz], pa = first(l[i]), pb = first(l[(i + 1) % n]);
      S.add(istGiebel[i] ? giebel : f, viereck(a, b, pb, pa));
    }
    return y + h;
  }

  // ---------- Häuser ----------
  let nr = 0;
  function haus([saat, hoehe, l]) {
    const z = zufall(saat + 17 * nr++), K = l.map((p, i) => kante(p, l[(i + 1) % l.length]));
    let A = 0, cx = 0, cz = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; A += (p[0] * q[1] - q[0] * p[1]) / 2; cx += p[0] / l.length; cz += p[1] / l.length; }
    const T = kachel(cx, cz), S = T.grob, F = T.fein, alt = inFlaeche(cx, cz, ALTSTADT);
    const klein = A < 35, h = klein ? 2.8 + z() * 0.6 : Math.max(HOCH + 1.6, Math.min(12, hoehe ? hoehe * 0.72 : HOCH + 2.7 * (z() < (alt ? 0.6 : 0.25) ? 2 : 1)));
    const fachwerk = alt ? z() < 0.62 : z() < 0.12, klinker = !fachwerk && z() < 0.18;
    const putz = klinker ? waehle(KLINKER, z) : waehle(PUTZ, z), unten = fachwerk && z() < 0.55 ? waehle(SOCKEL, z) : putz, holz = waehle(BALKEN, z), ladenF = waehle(LADEN, z), tuerF = waehle(TUER, z);
    const bedachung = alt || z() < 0.6 ? waehle(SCHIEFER, z) : waehle(ZIEGEL, z);
    const frei = K.map(k => k.L > 1.6 && offen(k)), strasse = K.map((k, i) => frei[i] && anStrasse(k));
    // Haustür an der längsten Straßenseite
    let tuerKante = -1; for (let i = 0; i < K.length; i++) if (strasse[i] && (tuerKante < 0 || K[i].L > K[tuerKante].L)) tuerKante = i;
    if (tuerKante < 0) tuerKante = frei.indexOf(true);
    const begehbar = alt && !klein && A > 60 && A < 520 && tuerKante >= 0 && K[tuerKante].L > 3.4 && strasse[tuerKante] && z() < 0.42;
    let zweite = -1; if (begehbar) for (let i = 0; i < K.length; i++) if (i !== tuerKante && frei[i] && K[i].L > 2.8 && (zweite < 0 || K[i].L > K[zweite].L)) zweite = i;

    for (let i = 0; i < K.length; i++) {
      const k = K[i];
      // Erdgeschoss
      if (!begehbar) wand(S, k, 0, k.L, E - 0.2, E + Math.min(h, HOCH), unten);
      else {
        const oeff = [];
        if (i === tuerKante || i === zweite) oeff.push({ s: k.L / 2, b: 1.5, y0: 0, y1: 2.45 });
        if (frei[i]) for (const s of achsen(k.L, 2.6)) if (!oeff.some(o => Math.abs(o.s - s) < (o.b + 1.1) / 2 + 0.3)) oeff.push({ s, b: 1.1, y0: 1.0, y1: 2.35, fenster: true });
        oeff.sort((a, b) => a.s - b.s);
        let s = 0;
        const stueck = (s0, s1, y0, y1) => balken(S, k, s0, s1, E + y0, E + y1, -0.3, 0, unten);
        for (const o of oeff) {
          stueck(s, o.s - o.b / 2, -0.1, HOCH); stueck(o.s - o.b / 2, o.s + o.b / 2, -0.1, o.y0 || -0.09); stueck(o.s - o.b / 2, o.s + o.b / 2, o.y1, HOCH); s = o.s + o.b / 2;
          for (const t of [o.s - o.b / 2, o.s + o.b / 2 - 0.09]) balken(S, k, t, t + 0.09, E + o.y0, E + o.y1, -0.32, 0.05, holz, 'optik');
          balken(S, k, o.s - o.b / 2 - 0.1, o.s + o.b / 2 + 0.1, E + o.y1, E + o.y1 + 0.14, -0.32, 0.07, holz, 'optik');
          if (o.fenster) balken(S, k, o.s - o.b / 2 - 0.05, o.s + o.b / 2 + 0.05, E + o.y0 - 0.08, E + o.y0, -0.34, 0.14, BRUCH, 'optik');
        }
        stueck(s, k.L, -0.1, HOCH);
      }
      // Obergeschosse
      if (h > HOCH) wand(S, k, 0, k.L, E + HOCH, E + h, putz);
      // Fenster, Tür und Fachwerk
      const achse = frei[i] ? achsen(k.L, 2.3) : [];
      for (let y = 0; y < h - 1.4; y += y ? 2.7 : HOCH) {
        if (!y && (begehbar || klein)) continue;
        for (const s of achse) {
          if (!y && i === tuerKante && Math.abs(s - k.L / 2) < 1.3) continue;
          const y0 = E + (y ? y + 0.8 : 1.0), y1 = Math.min(E + h - 0.25, y0 + 1.3); if (y1 - y0 < 0.6) continue;
          wand(S, k, s - 0.45, s + 0.45, y0, y1, GLAS, 0.025, 'optik');
          for (const [a, b] of [[-0.53, -0.45], [0.45, 0.53], [-0.04, 0.04]]) balken(F, k, s + a, s + b, y0, y1, 0, 0.07, fachwerk ? holz : RAHMEN, 'optik');
          balken(F, k, s - 0.55, s + 0.55, y0 - 0.1, y0, 0, 0.11, RAHMEN, 'optik'); balken(F, k, s - 0.55, s + 0.55, y1, y1 + 0.09, 0, 0.08, fachwerk ? holz : RAHMEN, 'optik');
          if (saat % 3 === 0 && y) for (const t of [s - 0.98, s + 0.56]) balken(F, k, t, t + 0.42, y0, y1, 0.005, 0.06, ladenF, 'optik');
          if (saat % 5 === 1 && y && strasse[i]) { balken(F, k, s - 0.5, s + 0.5, y0 - 0.32, y0 - 0.12, 0.02, 0.24, DIELE, 'optik'); balken(F, k, s - 0.45, s + 0.45, y0 - 0.12, y0 + 0.02, 0.05, 0.22, waehle([...TUCH, GRUEN], z), 'optik'); }
        }
      }
      if (i === tuerKante && !begehbar && !klein) {
        wand(S, k, k.L / 2 - 0.6, k.L / 2 + 0.6, E, E + 2.2, tuerF, 0.03, 'optik');
        balken(F, k, k.L / 2 - 0.75, k.L / 2 + 0.75, E + 2.2, E + 2.36, 0, 0.12, BRUCH, 'optik');
      }
      if (fachwerk && h > HOCH + 0.8) {
        for (const y of [HOCH, ...(h > 7.4 ? [HOCH + 2.7] : []), h - 0.2]) balken(F, k, -0.05, k.L + 0.05, E + y, E + y + 0.18, 0, 0.08, holz, 'optik');
        if (frei[i]) {
          const n = Math.max(1, Math.round(k.L / 1.15));
          for (let j = 0; j <= n; j++) {
            const s = k.L * j / n; if (achse.some(a => Math.abs(a - s) < 0.56)) continue;
            balken(F, k, Math.max(0, s - 0.08), Math.min(k.L, s + 0.08), E + HOCH, E + h, 0, 0.06, holz, 'optik');
          }
          for (const s of k.L > 3 ? [0.55, k.L - 0.55] : []) { // Streben an den Ecken
            const [x, zz] = k.bei(s, 0.035), g = new THREE.BoxGeometry(0.13, Math.min(2.6, h - HOCH) * 1.1, 0.05);
            g.rotateZ(s < k.L / 2 ? -0.42 : 0.42); g.rotateY(k.ry); g.translate(x, E + HOCH + (Math.min(h, HOCH + 2.7) - HOCH) / 2, zz); F.add(holz, g, 'optik');
          }
        }
      } else if (!klein && frei[i]) balken(F, k, 0, k.L, E + HOCH - 0.05, E + HOCH + 0.12, 0, 0.09, BRUCH, 'optik');
    }
    const first = dach(S, l, E + h, klein ? 0.45 : alt ? 1.15 : 0.8, bedachung, klein ? null : putz);
    if (!klein && z() < 0.6) { const [x, zz] = [cx + (z() - 0.5) * 1.5, cz + (z() - 0.5) * 1.5]; F.add(waehle(KLINKER, z), new THREE.BoxGeometry(0.5, first - E - h + 0.6, 0.5).translate(x, (first + E + h) / 2 + 0.2, zz), 'optik'); }
    if (begehbar) innen(T, l, K, [tuerKante, zweite].filter(i => i >= 0).map(i => K[i]), cx, cz, saat, z);
    // Ladenschild ohne Namen an einzelnen Häusern
    if (!collisionOnly && alt && tuerKante >= 0 && strasse[tuerKante] && K[tuerKante].L > 4.5 && saat % 9 === 0) {
      const k = K[tuerKante], [x, zz] = k.bei(k.L / 2, 0.1), m = ladenschild(ctx, waehle(['Weinstube', 'Bäckerei', 'Eiscafé', 'Weinhaus', 'Gasthaus', 'Metzgerei', 'Buchladen'], z), 2.2, 0.42, [x, E + 2.82, zz], { ry: Math.atan2(k.nx, k.nz), grund: waehle([0x2b3a35, 0x3f2a24, 0x25303c], z) });
      if (m) szene.add(m);
    }
  }
  function achsen(L2, w) { const n = Math.floor((L2 - 0.5) / w); return n < 1 ? (L2 > 1.5 ? [L2 / 2] : []) : Array.from({ length: n }, (_, i) => L2 / 2 + (i - (n - 1) / 2) * w); }

  /** Erdgeschoss eines begehbaren Hauses: Boden, Decke, Tische, Theke, Fässer und eine Kiste. */
  function innen(T, l, K, tueren, cx, cz, saat, z) {
    const S = T.grob, F = T.fein;
    S.drin = F.drin = true; S.licht = F.licht = 'gleich';
    S.add(DIELE, deckel(l, E + 0.012), 'optik');
    S.add(DECKE, deckel(l, E + HOCH - 0.12, -1));
    S.add(DIELE, deckel(l, E + HOCH), '');
    const wandAbstand = (x, zz) => inFlaeche(x, zz, l) ? Math.min(...K.map(k => abstand(x, zz, k.a, k.b))) : -1;
    const xs = l.map(p => p[0]), zs = l.map(p => p[1]), plaetze = [];
    for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 0.8) for (let zz = Math.min(...zs) + 1; zz < Math.max(...zs); zz += 0.8) {
      const d = wandAbstand(x, zz); if (d < 0.95 || tueren.some(k => Math.hypot(...k.bei(k.L / 2).map((v, i) => v - [x, zz][i])) < 2.6)) continue;
      plaetze.push([x, zz, d]);
    }
    const belegt = [], nimm = (r, lieberRand) => {
      const l2 = plaetze.filter(p => belegt.every(b => Math.hypot(p[0] - b[0], p[1] - b[1]) > r + b[2] + 0.7) && p[2] > r + 0.35);
      if (!l2.length) return null;
      l2.sort((a, b) => lieberRand ? a[2] - b[2] : b[2] - a[2]); const p = l2[Math.floor(z() * Math.min(5, l2.length))]; belegt.push([p[0], p[1], r]); return p;
    };
    const kiste = nimm(0.7, true);
    if (kiste) beute.push({ kind: saat % 3 ? 'chest' : 'crate', cands: [{ x: kiste[0], y: E, z: kiste[1], rot: Math.floor(z() * 4) * Math.PI / 2, inside: true }] });
    const ry = K.reduce((a, b) => b.L > a.L ? b : a).ry;
    const teil = (S2, f, w, h, d, x, y, zz, mod) => { const g = new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, zz); S2.add(f, g, mod); };
    for (let i = 0; i < 3; i++) {
      const p = nimm(0.75, false); if (!p) break;
      teil(S, DIELE, 1.3, 0.08, 0.85, p[0], E + 0.76, p[1]); teil(F, DIELE, 0.12, 0.72, 0.12, p[0], E + 0.36, p[1], 'optik');
      teil(F, waehle(TUCH, z), 1.34, 0.02, 0.5, p[0], E + 0.81, p[1], 'optik');
    }
    for (let i = 0; i < 3; i++) { const p = nimm(0.45, true); if (!p) break; fass(S, p[0], p[1]); }
    const theke = nimm(1.1, true); if (theke) { teil(S, waehle(TUER, z), 2, 1.05, 0.6, theke[0], E + 0.52, theke[1]); teil(F, DIELE, 2.15, 0.07, 0.72, theke[0], E + 1.08, theke[1], 'optik'); }
    F.add(LICHT, new THREE.SphereGeometry(0.16, 8, 6).translate(cx, E + HOCH - 0.45, cz), 'optik');
    S.drin = F.drin = false;
  }
  function fass(S, x, z, y = E) {
    S.add(FASS, new THREE.CylinderGeometry(0.34, 0.34, 0.95, 10).translate(x, y + 0.47, z));
    for (const h of [0.16, 0.78]) S.add(REIF, new THREE.CylinderGeometry(0.352, 0.352, 0.06, 10).translate(x, y + h, z), 'optik');
  }

  // ---------- Stadtmauer: Bruchstein, 6 m hoch, offen an Gassen und Toren ----------
  function mauer() {
    const schnitte = [];
    for (const m of MAUERN) for (let i = 1; i < m.length; i++) for (const [b, w] of WEGE) {
      if (!b) continue;
      for (let j = 1; j < w.length; j++) {
        const [p, q, r, s] = [m[i - 1], m[i], w[j - 1], w[j]], d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (Math.abs(d) < 1e-9) continue;
        const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) schnitte.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, b / 2 + 0.9]);
      }
    }
    for (const m of MAUERN) {
      let n = 0;
      for (let i = 1; i < m.length; i++) {
        const k = kante(m[i - 1], m[i]); if (k.L < 0.05) continue;
        const teile = Math.ceil(k.L / 1.6);
        for (let j = 0; j < teile; j++) {
          const s0 = k.L * j / teile, s1 = k.L * (j + 1) / teile, [x, z] = k.bei((s0 + s1) / 2);
          n++; if (schnitte.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || TORE.some(t => Math.hypot(t.x - x, t.z - z) < (t.rund ? 7.4 : 5.4))) continue;
          const T = kachel(x, z), h = 6 + ((n >> 3) % 3) * 0.25;
          balken(T.grob, k, s0 - 0.12, s1 + 0.12, E - 0.2, E + h, -0.55, 0.55, n % 5 ? BRUCH : BRUCH2);
          balken(T.fein, k, s0 - 0.05, s1 + 0.05, E + h, E + h + 0.16, -0.66, 0.66, KALK, 'optik');
          if (n % 2) balken(T.grob, k, s0, s1, E + h, E + h + 0.75, -0.55, -0.25, BRUCH);
        }
      }
    }
  }

  // ---------- Stadttore ----------
  function tor(t) {
    const T = kachel(t.x, t.z), S = T.grob, F = T.fein, c = Math.cos(t.ry), s = Math.sin(t.ry);
    const welt = (u, v) => [t.x + u * c + v * s, t.z - u * s + v * c]; // u entlang der Mauer, v durch das Tor
    const q = (f, b, h, d, u, y, v, mod = '', S2 = S) => { const [x, z] = welt(u, v); S2.add(f, new THREE.BoxGeometry(b, h, d).rotateY(t.ry).translate(x, E + y + h / 2, z), mod); };
    const fenster = (u, y, v) => { q(GLAS, 0.7, 1.1, 0.06, u, y, v, 'optik'); q(TUFF, 0.95, 0.14, 0.14, u, y + 1.1, v, 'optik', F); q(TUFF, 0.95, 0.12, 0.18, u, y - 0.12, v, 'optik', F); };
    const durch = t.rund ? 4.8 : 4.4, D = 8;
    if (t.rund) { // Ahrtor: zwei Rundtürme, dazwischen die Durchfahrt unter dem Mittelbau
      for (const u of [-5.8, 5.8]) {
        const [x, z] = welt(u, 0);
        S.add(BRUCH, new THREE.CylinderGeometry(3.4, 3.6, 15, 16).translate(x, E + 7.3, z));
        S.add(KALK, new THREE.CylinderGeometry(3.65, 3.65, 0.35, 16).translate(x, E + 14.8, z), 'optik');
        S.add(SCHIEFER[0], new THREE.ConeGeometry(4.1, 9, 16).translate(x, E + 19.3, z));
        for (const v of [-1, 1]) for (const y of [4.5, 9.5]) fenster(u, y, v * 3.52);
      }
      q(BRUCH, durch + 0.6, 6, D - 2.5, 0, 4.4, 0); for (const v of [-1, 1]) for (const u of [-1.3, 1.3]) fenster(u, 6.4, v * 2.8);
      dach(S, [welt(-3, -2.75), welt(3, -2.75), welt(3, 2.75), welt(-3, 2.75)].reverse(), E + 10.4, 1.4, SCHIEFER[0], BRUCH, 0.2);
    } else {
      const B = 10.5, pfeiler = (B - durch) / 2, H = 13;
      for (const v of [-1, 1]) q(BRUCH, pfeiler, 4.4, D, v * (durch + pfeiler) / 2, 0, 0);
      q(BRUCH, B, H - 4.4, D, 0, 4.4, 0);
      for (const v of [-1, 1]) { for (const u of [-2.6, 0, 2.6]) { fenster(u, 6.2, v * (D / 2 + 0.03)); fenster(u, 9.6, v * (D / 2 + 0.03)); } q(KALK, B + 0.3, 0.3, 0.2, 0, H - 0.2, v * D / 2, 'optik'); }
      let l = [welt(-B / 2, -D / 2), welt(B / 2, -D / 2), welt(B / 2, D / 2), welt(-B / 2, D / 2)];
      let A = 0; for (let i = 0; i < 4; i++) A += l[i][0] * l[(i + 1) % 4][1] - l[(i + 1) % 4][0] * l[i][1]; if (A < 0) l = l.reverse();
      dach(S, l, E + H, 1.5, SCHIEFER[1], null, 0.4);
    }
    // Torbogen: Quader in den Ecken der Durchfahrt
    for (const v of [-1, 1]) for (const [i, br] of [[0, 0.55], [1, 1.1], [2, 1.8]]) for (const w of [-1, 1]) q(TUFF, br, 0.3, 0.45, w * (durch / 2 - br / 2), 3.45 + i * 0.32, v * (t.rund ? 2.7 : D / 2 - 0.2), 'optik');
    const [x, z] = welt(durch / 2 + 1.4, -(t.rund ? 6 : D / 2 + 1.5));
    beute.push({ kind: 'chest', cands: [{ x, y: E, z, rot: t.ry, inside: false }] });
    for (const u of [-1, 1]) { const [a, b] = welt(u * (durch / 2 + 0.8), (t.rund ? 4.6 : D / 2 + 0.6)); fass(S, a, b); }
  }

  // ---------- St. Laurentius ----------
  function kirche() {
    const l = KIRCHE, K = l.map((p, i) => kante(p, l[(i + 1) % l.length]));
    let cx = 0, cz = 0; for (const p of l) { cx += p[0] / l.length; cz += p[1] / l.length; }
    const T = kachel(cx, cz), S = sammler(ctx), F = T.fein, H = 12; S.mauer = false; S.lokal = true; T.kirche = S;
    // Portale: die beiden längsten Wände nach Süden und der Chor gegenüber bleiben je nach Lage offen
    const tueren = K.map((k, i) => [i, k.L, k.nz]).filter(([, len]) => len > 3.6).sort((a, b) => (b[2] * 3 + b[1]) - (a[2] * 3 + a[1])).slice(0, 1).map(v => v[0]);
    const nord = K.map((k, i) => [i, k.L, -k.nz]).filter(([i, len]) => len > 3.6 && !tueren.includes(i)).sort((a, b) => (b[2] * 3 + b[1]) - (a[2] * 3 + a[1]))[0]; if (nord) tueren.push(nord[0]);
    K.forEach((k, i) => {
      const tuer = tueren.includes(i);
      if (tuer) {
        balken(S, k, 0, k.L / 2 - 1.3, E - 0.2, E + H, -0.6, 0, TUFF); balken(S, k, k.L / 2 + 1.3, k.L, E - 0.2, E + H, -0.6, 0, TUFF); balken(S, k, k.L / 2 - 1.3, k.L / 2 + 1.3, E + 3.6, E + H, -0.6, 0, TUFF);
        for (const [b, y] of [[0.4, 3.0], [0.8, 3.3]]) for (const [a, e] of [[-1.3, -1.3 + b], [1.3 - b, 1.3]]) balken(S, k, k.L / 2 + a, k.L / 2 + e, E + y, E + y + 0.3, -0.62, 0.12, KALK, 'optik');
      } else balken(S, k, 0, k.L, E - 0.2, E + H, -0.6, 0, TUFF);
      if (k.L > 2.4) for (const s of achsen(k.L, 4.5)) { // Spitzbogenfenster außen und innen
        if (tuer && Math.abs(s - k.L / 2) < 2) continue;
        for (const [q, seite] of [[0.02, 1], [-0.62, -1]]) {
          const form = new THREE.Shape(); form.moveTo(-0.6, 0); form.lineTo(0.6, 0); form.lineTo(0.6, 4.4); form.quadraticCurveTo(0.5, 5.3, 0, 5.8); form.quadraticCurveTo(-0.5, 5.3, -0.6, 4.4);
          const g = new THREE.ShapeGeometry(form, 6).toNonIndexed(), [x, z] = k.bei(s, q); g.rotateY(Math.atan2(k.nx * seite, k.nz * seite)); g.translate(x, E + 3.6, z); S.add(GLAS, g, 'optik');
        }
        balken(F, k, s - 0.04, s + 0.04, E + 3.6, E + 9.2, 0, 0.09, KALK, 'optik'); balken(F, k, s - 0.75, s + 0.75, E + 3.4, E + 3.6, 0, 0.18, KALK, 'optik');
      }
      if (k.L > 2) balken(S, k, -0.45, 0.45, E - 0.2, E + H - 1.6, 0, 0.75, KALK); // Strebepfeiler
      balken(S, k, 0, k.L, E + H - 0.25, E + H + 0.05, -0.05, 0.25, KALK, 'optik');
    });
    S.drin = true; S.licht = 'gleich';
    S.add(BRUCH, deckel(l, E + 0.012), 'optik'); S.add(DECKE, deckel(l, E + H - 0.1, -1)); S.drin = false;
    dach(S, l, E + H, 1.0, SCHIEFER[0], null, 0.5);
    // Innen: Achse vom Westende zum Chor, Säulen, Bänke, Altar
    const ang = -0.45, ux = Math.cos(ang), uz = Math.sin(ang), proj = (p) => (p[0] - cx) * ux + (p[1] - cz) * uz, u0 = Math.min(...l.map(proj)), u1 = Math.max(...l.map(proj));
    const welt = (u, v) => [cx + u * ux - v * uz, cz + u * uz + v * ux];
    const drin = (x, z, r) => inFlaeche(x, z, l) && K.every(k => abstand(x, z, k.a, k.b) > r) && tueren.every(i => Math.hypot(...K[i].bei(K[i].L / 2).map((v, j) => v - [x, z][j])) > 3.4);
    const q = (S2, f, b, h, d, u, v, y, mod = '') => { const [x, z] = welt(u, v); S2.add(f, new THREE.BoxGeometry(b, h, d).rotateY(-ang).translate(x, E + y + h / 2, z), mod); };
    S.drin = true;
    for (let u = u0 + 7; u < u1 - 7; u += 6.5) for (const v of [-4.6, 4.6]) { const [x, z] = welt(u, v); if (!drin(x, z, 1)) continue; S.add(KALK, new THREE.CylinderGeometry(0.5, 0.55, H, 10).translate(x, E + H / 2, z)); S.add(TUFF, new THREE.CylinderGeometry(0.75, 0.75, 0.3, 10).translate(x, E + 0.15, z), 'optik'); }
    for (let u = u0 + 9; u < u1 - 11; u += 1.7) for (const v of [-2.3, 2.3]) { if (!drin(...welt(u, v), 1)) continue; q(S, DIELE, 0.45, 0.45, 2.8, u, v, 0); q(F, DIELE, 0.09, 0.5, 2.8, u - 0.22, v, 0.45, 'optik'); }
    const altar = u1 - 5;
    if (drin(...welt(altar, 0), 1)) { q(S, KALK, 1.1, 1.05, 2.8, altar, 0, 0); q(S, LICHT, 0.05, 0.5, 0.05, altar, -0.9, 1.05, 'optik'); q(S, LICHT, 0.05, 0.5, 0.05, altar, 0.9, 1.05, 'optik'); beute.push({ kind: 'chest', cands: [{ x: welt(altar + 1.8, 0)[0], y: E, z: welt(altar + 1.8, 0)[1], rot: -ang + Math.PI / 2, inside: true }] }); }
    for (const u of [u0 + 12, 0, u1 - 12]) S.add(LICHT, new THREE.TorusGeometry(0.9, 0.07, 6, 16).rotateX(Math.PI / 2).translate(welt(u, 0)[0], E + 6, welt(u, 0)[1]), 'optik');
    S.drin = false;
    // Westturm mit spitzem Helm
    const tu = u0 + 3.6, [tx, tz] = welt(tu, 0), th = 29;
    S.add(TUFF, new THREE.BoxGeometry(7.2, th - H, 7.2).rotateY(-ang).translate(tx, E + (th + H) / 2, tz));
    for (const [a, r] of [[0, 3.63], [Math.PI, 3.63], [Math.PI / 2, 3.63], [-Math.PI / 2, 3.63]]) {
      const w = a - ang, g = new THREE.PlaneGeometry(1.3, 3).rotateY(w).translate(tx + Math.sin(w) * r, E + th - 3.4, tz + Math.cos(w) * r); S.add(GLAS, g, 'optik');
      S.add(RAHMEN, new THREE.CircleGeometry(1, 20).rotateY(w).translate(tx + Math.sin(w) * r, E + th - 7.2, tz + Math.cos(w) * r), 'optik');
    }
    S.add(KALK, new THREE.BoxGeometry(7.8, 0.45, 7.8).rotateY(-ang).translate(tx, E + th, tz));
    S.add(SCHIEFER[2], new THREE.ConeGeometry(5.2, 19, 8).rotateY(Math.PI / 8 - ang).translate(tx, E + th + 9.6, tz));
    S.add(REIF, new THREE.BoxGeometry(0.12, 2.2, 0.12).translate(tx, E + th + 20, tz), 'optik'); S.add(REIF, new THREE.BoxGeometry(0.9, 0.12, 0.12).translate(tx, E + th + 20.4, tz), 'optik');
  }

  // ---------- Marktplatz: Stände, Tische mit Schirmen, Fässer ----------
  function markt() {
    const [mx, mz] = [plan.lobby.x, plan.lobby.z];
    const platz = (x, z, r) => !L.haus(x, z, r);
    const T = kachel(mx, mz), S = T.grob, F = T.fein;
    for (const [dx, dz, i] of [[-9, 9, 0], [11, 10, 1], [-15, 3, 2], [15, 2, 0]]) {
      const x = mx + dx, z = mz + dz; if (!platz(x, z, 2.2)) continue;
      S.add(DIELE, new THREE.BoxGeometry(2.6, 0.95, 0.9).translate(x, E + 0.47, z));
      for (const s of [-1.25, 1.25]) for (const t of [-0.4, 0.9]) S.add(DIELE, new THREE.BoxGeometry(0.1, 2.3, 0.1).translate(x + s, E + 1.15, z + t));
      S.add(TUCH[i], new THREE.BoxGeometry(2.9, 0.1, 1.9).rotateX(0.18).translate(x, E + 2.35, z + 0.25));
      for (let n = 0; n < 6; n++) F.add(waehle([GRUEN, TUCH[0], FASS], zufall(n + i)), new THREE.SphereGeometry(0.14, 7, 5).translate(x - 1 + n * 0.4, E + 1.07, z), 'optik');
    }
    for (const [dx, dz, i] of [[-6, -9, 0], [-1, -11, 1], [5, -9, 2], [12, -8, 0]]) {
      const x = mx + dx, z = mz + dz; if (!platz(x, z, 1.8)) continue;
      S.add(REIF, new THREE.CylinderGeometry(0.55, 0.55, 0.05, 12).translate(x, E + 0.74, z)); F.add(REIF, new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6).translate(x, E + 1.15, z), 'optik');
      S.add(TUCH[i], new THREE.ConeGeometry(1.5, 0.55, 8).translate(x, E + 2.45, z), 'optik');
      for (const s of [-1, 1]) { S.add(DIELE, new THREE.BoxGeometry(0.45, 0.45, 0.45).translate(x + s * 0.95, E + 0.22, z)); F.add(DIELE, new THREE.BoxGeometry(0.07, 0.5, 0.45).translate(x + s * 1.15, E + 0.7, z), 'optik'); }
    }
    // Brunnen
    const bx = mx + 3, bz = mz + 4;
    if (platz(bx, bz, 2)) {
      S.add(TUFF, new THREE.CylinderGeometry(1.9, 2, 0.7, 8).translate(bx, E + 0.35, bz)); S.add(WASSERF, new THREE.CylinderGeometry(1.7, 1.7, 0.06, 8).translate(bx, E + 0.71, bz), 'optik');
      S.add(TUFF, new THREE.CylinderGeometry(0.22, 0.3, 2.4, 8).translate(bx, E + 1.6, bz)); S.add(KALK, new THREE.SphereGeometry(0.34, 10, 8).translate(bx, E + 3, bz), 'optik');
    }
    // Weinfässer und Kisten am Straßenrand der Altstadt
    const z = zufall(99); let rest = 12;
    for (const [b, w] of WEGE) {
      if (!b) continue;
      for (let i = 1; i < w.length; i++) {
        const k = kante(w[i - 1], w[i]); let s = rest;
        for (; s < k.L; s += 26 + z() * 14) {
          const q = (z() < 0.5 ? -1 : 1) * Math.max(0.4, b / 2 - 0.5), [x, zz] = k.bei(s, q);
          if (!inFlaeche(x, zz, ALTSTADT) || L.haus(x, zz, 0.6) || Math.hypot(x - mx, zz - mz) < 16) continue;
          const T2 = kachel(x, zz), w2 = z();
          if (w2 < 0.3) { fass(T2.grob, x, zz); if (z() < 0.6) fass(T2.grob, x + k.ux * 0.75, zz + k.uz * 0.75); }
          else if (w2 < 0.5) T2.grob.add(DIELE, new THREE.BoxGeometry(0.9, 0.9, 0.9).rotateY(k.ry + z()).translate(x, E + 0.45, zz));
          else if (w2 < 0.62) T2.grob.add(GRUEN, new THREE.BoxGeometry(1.4, 0.5, 0.5).rotateY(k.ry).translate(x, E + 0.25, zz), 'optik');
          else beute.push({ kind: w2 < 0.75 ? 'chest' : 'crate', cands: [{ x, y: E, z: zz, rot: k.ry, inside: false }] });
        }
        rest = s - k.L;
      }
    }
  }

  for (const h of HAEUSER) if (!nur || nur(h[2][0][0], h[2][0][1])) haus(h);
  if (!nur) { mauer(); TORE.forEach(tor); }
  kirche(); markt();

  // ---------- Kacheln zusammensetzen ----------
  const fest = (gruppe) => gruppe.traverse(o => { if (!o.isMesh || o.userData.optik && !o.userData.durchschuss) return; const g = o.geometry.clone(); g.userData = { oberflaeche: o.material?.userData?.surf }; colliders.push(g); });
  const fertig = (S) => { const g = new THREE.Group(); S.fertig(g); g.traverse(o => { if (o.isMesh) o.layers.enable(1); }); return g; };
  for (const t of kacheln.values()) {
    const grob = fertig(t.grob), fein = fertig(t.fein); fest(grob); fest(fein);
    if (t.kirche) { const k = fertig(t.kirche); fest(k); if (!collisionOnly) szene.add(k); }
    if (collisionOnly) continue;
    szene.add(grob);
    const lod = new THREE.LOD(), nah = new THREE.Group(); nah.add(fein); fein.position.set(-t.x, -E, -t.z);
    fein.traverse(o => { if (o.isMesh) o.castShadow = false; });
    lod.position.set(t.x, E, t.z); lod.addLevel(nah, 0); lod.addLevel(new THREE.Group(), NAH); szene.add(lod);
  }

  if (!nur) boden(szene, E, colliders, collisionOnly);
  return { beute, colliders };
}

/** Boden: Pflaster in der Altstadt, Wiese außen, Gassen, Gleise, Bäche und die Weinberge rundherum. */
function boden(szene, E, colliders, collisionOnly) {
  const [B, T] = HALB;
  const platte = new THREE.PlaneGeometry(B * 2, T * 2, 24, 20).rotateX(-Math.PI / 2).translate(0, E, 0).toNonIndexed(); platte.userData.oberflaeche = 'beton'; colliders.push(platte);
  // Unsichtbare Grenze am Rand: dahinter sind die Hänge nur Kulisse
  for (const [w, d, x, z] of [[B * 2, 1, 0, -T], [B * 2, 1, 0, T], [1, T * 2, -B, 0], [1, T * 2, B, 0]]) { const g = new THREE.BoxGeometry(w, 30, d).translate(x, E + 15, z).toNonIndexed(); g.userData.oberflaeche = 'erde'; colliders.push(g); }
  if (collisionOnly) return;
  const flaeche = (ecken, farbe, opts, name) => {
    const n = ecken.length / 3; if (!n) return;
    const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), c = new THREE.Color(farbe);
    for (let i = 0; i < n; i++) { uv[i * 2] = ecken[i * 3] * 1000; uv[i * 2 + 1] = ecken[i * 3 + 2] * 1000; col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('zusatz', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, ...opts })); m.receiveShadow = true; m.name = name; m.layers.enable(1); szene.add(m);
  };
  const vonOben = (out, a, b, c, y) => { const hoch = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); for (const p of hoch > 0 ? [a, b, c] : [a, c, b]) out.push(p[0], y, p[1]); };
  const pflaster = []; for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ALTSTADT.map(p => new THREE.Vector2(...p)), [])) vonOben(pflaster, ALTSTADT[i], ALTSTADT[j], ALTSTADT[k], E + 0.004);
  flaeche(pflaster, 0x8a8174, { surf: 'stein', kachel: 0.7, staerke: 0.6, farbe: 0.5, roughness: 0.9, wetter: 'gehweg' }, 'Pflaster');
  // Wiese außen: Kacheln von 6 m, die Altstadt bleibt frei
  const wiese = [];
  for (let x = -B; x < B; x += 6) for (let z = -T; z < T; z += 6) {
    const e = [[x, z], [x + 6, z], [x + 6, z + 6], [x, z + 6]]; if (e.every(p => inFlaeche(p[0], p[1], ALTSTADT))) continue;
    vonOben(wiese, e[0], e[1], e[2], E - 0.006); vonOben(wiese, e[0], e[2], e[3], E - 0.006);
  }
  flaeche(wiese, 0x5c6b3c, { surf: 'gras', kachel: 0.35, staerke: 0.7, farbe: 0.7, roughness: 0.95 }, 'Wiese');
  const gassen = [], strassen = [], schotter = [], schienen = [], bach = [], ufer = [];
  const band = (out, l, halb, y, rund = true) => {
    for (let i = 1; i < l.length; i++) {
      const k = kante(l[i - 1], l[i]); if (k.L < 0.01) continue;
      const a = k.bei(0, halb), b = k.bei(k.L, halb), c = k.bei(k.L, -halb), d = k.bei(0, -halb); vonOben(out, a, b, c, y); vonOben(out, a, c, d, y);
      if (rund && i < l.length - 1) { const [x, z] = l[i]; for (let w = 0; w < 8; w++) vonOben(out, [x, z], [x + Math.cos(w * Math.PI / 4) * halb, z + Math.sin(w * Math.PI / 4) * halb], [x + Math.cos((w + 1) * Math.PI / 4) * halb, z + Math.sin((w + 1) * Math.PI / 4) * halb], y); }
    }
  };
  let n = 0;
  for (const [b, l] of WEGE) {
    n = (n + 1) % 5;
    if (!b) { band(schotter, l, 1.8, E + 0.02); for (const s of [-0.75, 0.75]) for (let i = 1; i < l.length; i++) { const k = kante(l[i - 1], l[i]); band(schienen, [k.bei(0, s), k.bei(k.L, s)], 0.05, E + 0.07, false); } continue; }
    const innen = l.some(p => inFlaeche(p[0], p[1], ALTSTADT));
    band(innen ? gassen : strassen, l, b / 2, E + (innen ? 0.018 : 0.012) + n * 0.0009);
  }
  for (const l of WASSER) { band(ufer, l, 1.25, E + 0.026); band(bach, l, 0.85, E + 0.034); }
  flaeche(gassen, 0x6f685e, { surf: 'stein', kachel: 1.1, staerke: 0.9, farbe: 0.8, roughness: 0.8, spiegel: true, wetter: 'gehweg' }, 'Gassen');
  flaeche(strassen, 0x4b4a48, { surf: 'erde', kachel: 0.9, staerke: 0.35, farbe: 0.35, roughness: 0.86, spiegel: true, wetter: 'asphalt' }, 'Straße');
  flaeche(schotter, 0x5a544c, { surf: 'fels', kachel: 1.4, staerke: 1.2, farbe: 0.8, roughness: 0.95 }, 'Gleisbett');
  flaeche(schienen, 0x8a8078, { surf: 'metall', kachel: 1.6, staerke: 0.3, roughness: 0.35, metalness: 0.7 }, 'Schienen');
  flaeche(ufer, 0x8d8478, { surf: 'stein', kachel: 0.8, staerke: 1, roughness: 0.85 }, 'Bachrand');
  flaeche(bach, 0x233a3c, { surf: 'polymer', kachel: 0.5, staerke: 0.05, farbe: 0.2, roughness: 0.05, spiegel: true }, 'Bach');
  weinberge(szene, E);
}

/** Hänge rund um die Stadt: unten Rebzeilen, oben Wald (nur Kulisse). */
function weinberge(szene, E) {
  const [B, T] = HALB, N = 360, R = 18, P = [], C = [], c = new THREE.Color(), waelder = [], z = zufall(7);
  const ort = (i, t) => {
    const a = i / N * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a), rand = 1 / Math.max(Math.abs(cx) / (B + 0.5), Math.abs(cz) / (T + 0.5));
    const hoch = (cz < 0 ? 85 : 55) + 22 * Math.sin(a * 3 + 1) + 12 * Math.sin(a * 7), d = rand + t * 260;
    return [cx * d, E - 0.3 + Math.sin(Math.min(1, t * 1.15) * Math.PI / 2) ** 2 * hoch * (t > 0.9 ? 1 - (t - 0.9) * 3 : 1), cz * d];
  };
  const reben = (i, t) => t > 0.07 && t < 0.52 + 0.08 * Math.sin(i / N * 40) && Math.sin(i / N * Math.PI * 2 * 5) > -0.55;
  const ton = (i, t) => { c.setHex(reben(i, t) ? (i % 2 ? 0x747238 : 0x54502f) : t > 0.55 ? 0x2c3a24 : 0x4c5a34).offsetHSL(0, 0, 0.012 * Math.sin(i * 0.11 + t * 31)); return [c.r, c.g, c.b]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) {
    const t0 = j / R, t1 = (j + 1) / R, a = ort(i, t0), b = ort(i + 1, t0), d = ort(i, t1), e = ort(i + 1, t1), f0 = ton(i, t0), f1 = ton(i, t1);
    for (const [p, f] of [[a, f0], [b, f0], [e, f1], [a, f0], [e, f1], [d, f1]]) { P.push(...p); C.push(...f); }
  }
  for (let n = 0; n < 2200; n++) { const i = z() * N, t = 0.5 + z() * 0.45; if (!reben(i, t)) waelder.push([ort(i, t), 2.2 + z() * 2.6]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const hang = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); finishSurface(hang, { surf: 'gras', kachel: 0.16, staerke: 1, farbe: 0.8 });
  const m = new THREE.Mesh(g, hang); m.name = 'Weinberge'; m.layers.enable(1); szene.add(m);
  // Wald aus denselben Laubkarten wie die Bäume der Karte: Laub- und einige Nadelbäume, je ein Zeichenaufruf
  const M = new THREE.Matrix4(), dreh = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), ort3 = new THREE.Vector3(), mass = new THREE.Vector3();
  for (const nadel of [false, true]) {
    const [KP, KN, KU, KI] = karten(nadel), G = new THREE.BufferGeometry(), l = waelder.filter((_, i) => (i % 6 === 0) === nadel); G.setAttribute('position', new THREE.Float32BufferAttribute(KP, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(KN, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(KU, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(KP.map((_, i) => 0.5 + 0.6 * KP[i - i % 3 + 1]), 3)); G.setIndex(KI);
    const kronen = new THREE.InstancedMesh(G, laubMaterial(THREE), l.length);
    l.forEach(([p, r], i) => { const h = r * (nadel ? 3.6 : 2.7), b = r * (nadel ? 3 : 3.1); kronen.setMatrixAt(i, M.compose(ort3.set(p[0], p[1] - 0.4, p[2]), dreh.setFromAxisAngle(hoch, i * 2.4), mass.set(b, h, b))); });
    kronen.name = 'Wald'; kronen.layers.enable(1); szene.add(kronen);
  }
}
