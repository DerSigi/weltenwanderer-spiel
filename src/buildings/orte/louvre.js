// Louvre, Paris: drei Flügel um den Ehrenhof mit der Glaspyramide. Der Hof ist das Dach der unteren Ebene (Halle unter der Pyramide,
// Passage, Antike, Skulpturenhof), darüber zwei Etagen Galerien. x −34…34, z −26…26; Norden ist −z, Freitreppe zum Hof im Süden.
import { bauwerk, FARBEN as F } from './bauwerk.js';

const H1 = 4.72, H3 = 14.12;
const stein = { w: F.kalkstein, boden: F.marmorhell, leiste: F.kalkstein, stuck: false }, saal = { boden: F.parkett, leiste: F.eiche, licht: 'feld' }, treppe = { w: F.kalkstein, boden: F.marmorhell, leiste: F.kalkstein, f: 0 };

export const louvre = (ctx) => bauwerk(ctx, {
  name: 'Louvre', plan: 1793, farbe: F.sandstein, zier: F.kalkstein, dach: F.pflaster, tuer: 'edeldunkel', haustuer: 'edeldunkel', gelaender: F.messing, bruestung: 0.95, fenster: { b: 1.6, y0: 0.6, y1: 3.4, abstand: 4, giebel: 'rund' },
  etagen: [
    { h: 4.6, fenster: { b: 1.5, y0: 1, y1: 3, giebel: null }, raeume: [
        { n: 'Halle unter der Pyramide', r: [-12, -10, 12, 12], ...stein, licht: 'feld' }, { n: 'Mittelalterlicher Graben', r: [-12, -26, 12, -10], ...stein, w: F.granit, boden: F.estrich }, { n: 'Ägypten', r: [-34, -26, -12, -10], ...stein, w: F.sandstein, f: 5 }, { n: 'Depot', r: [12, -26, 34, -10], w: F.grau, boden: F.estrich, stuck: false, art: 'lager', menge: 1, f: 5 },
        { n: 'Antike', r: [-34, -10, -12, 8], ...stein, w: F.museumrot }, { n: 'Treppe West', r: [-34, 8, -22, 16], ...treppe }, { n: 'Gang West', r: [-22, 8, -12, 16], ...stein }, { n: 'Garderobe', r: [-34, 16, -12, 26], ...stein, w: F.creme, art: 'umkleide', menge: 0.6 },
        { n: 'Passage', r: [-12, 12, 12, 26], ...stein }, { n: 'Café', r: [12, 16, 34, 26], ...stein, w: F.mint, art: 'flur', menge: 0.3 }, { n: 'Gang Ost', r: [12, 8, 22, 16], ...stein }, { n: 'Treppe Ost', r: [22, 8, 34, 16], ...treppe }, { n: 'Skulpturenhof', r: [12, -10, 34, 8], ...stein },
      ],
      oeff: [
        ['d', -9.2, 26], ['d', 9.2, 26], ['d', -34, 21], ['d', 34, 21], ['d', 34, -1], ['t', -34, -1], ['d', 0, -26], ['t', -23, -26], ['g', 23, -26, 3.6],
        ['b', 0, 12, 5, { y1: 3.4 }], ['b', -8.4, 12, 2.6], ['b', 8.4, 12, 2.6], ['b', 0, -10, 3.4, { y1: 3.2 }], ['b', -12, 1, 3, { y1: 3.2 }], ['b', 12, -1, 3.2, { y1: 3.2 }], ['b', -12, -18], ['t', 12, -18], ['b', -23, -10, 3, { y1: 3.2 }], ['b', 23, -10, 2.6], ['b', -17, 8], ['b', 17, 8], ['b', -22, 12.1, 2.2], ['b', 22, 12.1, 2.2], ['t', -17, 16], ['t', 17, 16], ['b', -12, 21], ['b', 12, 21], ['l', -31, 16], ['l', 23.9, 8, 1.6], ['b', -12, 10, 2], ['b', 12, 10, 2],
      ],
      ding: [
        ['tresen', -7.5, 1, 1, 5, F.marmorhell], ['tresen', 7.5, 3, 3, 5, F.marmorhell], ['detektor', -1.2, 10, 0], ['detektor', 1.2, 10, 0], ['bank', -9.6, -7, 0], ['bank', 9.6, -7, 0], ['absperrung', -3.4, 9, 1, 3.4], ['absperrung', 3.4, 9, 1, 3.4], ['pflanze', -11, -9, 0], ['pflanze', 11, -9, 0], ['tafelschild', 9, -9.85, 0, 'DENON  ←   → RICHELIEU', 4, 0.5],
        ...[-31, -26, -20, -15].flatMap((x, i) => [['statue', x, -4.6, 0, i, 1.1], ['statue', x, 2.4, 2, i + 2, 1.1]]), ['bank', -23, -1, 0], ['bueste', -33, -8.8, 1], ['bueste', -33, 6.8, 1], ['statue', -23, 6.6, 2, 1, 1.4],
        ['vitrine', -30, -22, 0, 2.4], ['vitrine', -25.4, -22, 0, 2.4], ['vitrine', -30, -15, 0, 2.4], ['vitrine', -25.4, -15, 0, 2.4], ['statue', -18, -23.6, 0, 1, 1.3, F.sandstein], ['statue', -14.6, -14, 3, 4, 1.3, F.sandstein], ['statue', -32.6, -18.4, 1, 7, 1.3, F.sandstein], ['hochkisten', -19, -14, 0],
        ['statue', 23, -1, 1, 0, 1.9], ['statue', 17, -6.4, 0, 2, 1.2], ['statue', 29, -6.4, 0, 3, 1.2], ['statue', 17, 4.6, 2, 5, 1.2], ['statue', 28, 4.4, 2, 4, 1.2], ['bank', 20.6, -5.6, 0], ['bank', 25.6, 3.8, 0], ['pflanze', 13.2, 6.9, 0], ['pflanze', 32.8, -8.8, 0],
        ['tafel', 18, 22, 0, 1.8, 1], ['tafel', 23, 20, 0, 1.8, 1], ['tafel', 23, 23.4, 0, 1.8, 1], ['tafel', 28, 21.6, 0, 1.8, 1], ['tresen', 31.4, 24.6, 2, 4], ['tresen', -20, 19.4, 0, 6], ['spind', -26, 22, 0], ['spind', -26, 22.6, 2], ['spind', -24.8, 22, 0], ['spind', -24.8, 22.6, 2],
        ['tresen', -5, 19, 1, 5], ['regal', 4.4, 18, 1, F.lackweiss], ['regal', 4.8, 18, 3, F.lackweiss], ['regal', 4.4, 21.6, 1, F.lackweiss], ['regal', 4.8, 21.6, 3, F.lackweiss], ['tafelschild', 0, 12.12, 0, 'LOUVRE', 3, 0.6], ['hochkisten', 18, -20, 0], ['hochkisten', 26, -18, 1], ['hochkisten', 30, -14, 0], ['kisten', 19.6, -20, 0],
      ] },
    { h: 5, offen: [[-5, -5, 5, 3]], raeume: [
        { n: 'Französische Malerei', r: [-34, -26, -12, -12], ...saal, w: F.museumrot, bilder: [2.7, 2, 1.7], art: 'museum', menge: 0.4 }, { n: 'Apollo-Galerie', r: [-12, -26, 12, -12], w: F.creme, boden: F.parketthell, p: F.gold, leiste: F.gold, licht: 'kron', bilder: [4, 1.6, 2], f: 4 }, { n: 'Gemächer Napoleons', r: [12, -26, 34, -12], w: F.rot, p: F.gold, leiste: F.gold, boden: F.teppichrot, licht: 'kron', art: 'salon', menge: 0.9, vorhang: F.samtrot },
        { n: 'Saal der Staaten', r: [-34, -12, -22, 8], ...saal, w: F.museumblau, bilder: [3, 2, 1.6], f: 0 }, { n: 'Treppe West', r: [-34, 8, -22, 16], ...treppe }, { n: 'Rote Säle', r: [-34, 16, -22, 26], ...saal, w: F.museumrot, bilder: [2.6, 2, 1.6], art: 'museum', menge: 0.5 },
        { n: 'Niederländer', r: [22, -12, 34, 8], ...saal, w: F.gruen, bilder: [2.4, 1.5, 1.5], art: 'museum', menge: 0.5 }, { n: 'Treppe Ost', r: [22, 8, 34, 16], ...treppe }, { n: 'Kunsthandwerk', r: [22, 16, 34, 26], ...saal, w: F.creme, bilder: [2.6, 1.4, 1.3] },
      ],
      oeff: [
        ['d', -22, 3], ['d', 22, 3], ['d', 0, -12], ['d', -22, 21], ['d', 22, 21], ['o', 0, 26, 11.4], ['b', -12, -19, 3, { y1: 3.4 }], ['b', 12, -19, 3, { y1: 3.4 }], ['b', -28, -12, 3, { y1: 3.4 }], ['b', 28, -12, 3, { y1: 3.4 }], ['b', -24, 8, 2.2], ['b', 24, 8, 2.2], ['b', -24, 16, 2.2], ['b', 24, 16, 2.2], ['l', -22, -7.4], ['t', -17, -12], ['t', 17, -12],
      ],
      ding: [
        ['bild', -33.68, -2, 1, 0, 1.3, 1.7], ['absperrung', -31.4, -2, 1, 4], ['bank', -26, -2, 1], ['vitrine', -27.6, -8.4, 0, 2], ['vitrine', -27, 5.4, 0, 2], ['bank', -28, -19, 0], ['bank', -20, -19, 0], ['statue', -24, -19, 1, 2, 1.1], ['vitrine', -6, -19, 0, 2.2], ['vitrine', 6, -19, 0, 2.2], ['statue', -9.6, -23.6, 0, 3, 1], ['statue', 9.6, -23.6, 0, 1, 1], ['teppich', 0, -19, 0, 20, 4, F.teppichrot],
        ['tafel', 23, -19, 0, 7, 1.8, true], ['bank', 28, -2, 1], ['bank', 28, 4, 1], ['statue', 28, -7, 0, 5, 1.1], ['vitrine', 26, 21, 1, 2], ['vitrine', 30, 21, 1, 2], ['bank', -28, 21, 0], ['bueste', -33, 25, 1], ['kamin', 33.4, -19, 3, 2],
      ] },
    { h: 4.4, fenster: { y0: 0.8, y1: 3, giebel: null }, raeume: [
        { n: 'Große Galerie West', r: [-34, -26, -12, -12], ...saal, w: F.museumrot, bilder: [2.4, 1.7, 1.5], art: 'museum', menge: 0.4 }, { n: 'Große Galerie', r: [-12, -26, 12, -12], ...saal, w: F.museumblau, bilder: [2.4, 1.7, 1.5], art: 'museum', menge: 0.4 }, { n: 'Restaurierung', r: [12, -26, 34, -12], w: F.weiss, boden: F.fliese, art: 'lager', menge: 0.8 },
        { n: 'Italiener', r: [-34, -12, -22, 8], ...saal, w: F.gruen, bilder: [2.4, 1.6, 1.5] }, { n: 'Treppe West', r: [-34, 8, -22, 16], ...treppe }, { n: 'Zeichnungen', r: [-34, 16, -22, 26], ...saal, w: F.creme, bilder: [2, 1, 1.2], art: 'museum', menge: 0.4 },
        { n: 'Spanier', r: [22, -12, 34, 8], ...saal, w: F.museumrot, bilder: [2.4, 1.6, 1.5] }, { n: 'Treppe Ost', r: [22, 8, 34, 16], ...treppe }, { n: 'Verwaltung', r: [22, 16, 34, 26], w: F.creme, p: F.eiche, art: 'buero', menge: 0.8 },
      ],
      oeff: [['b', -12, -19, 3, { y1: 3.2 }], ['b', 12, -19, 2.4], ['b', -28, -12, 3, { y1: 3.2 }], ['b', 28, -12, 2.4], ['b', -24, 8, 2.2], ['b', 24, 8, 2.2], ['b', -24, 16, 2.2], ['t', 24, 16]],
      ding: [['bank', -28, -19, 0], ['bank', -20, -19, 0], ['bank', -5, -19, 0], ['statue', 0, -19, 0, 6, 1.1], ['bank', 5, -19, 0], ['tafel', 20, -19, 0, 3.4, 1.4, false, F.eiche], ['hochkisten', 27, -20, 0], ['kisten', 29, -17, 0], ['vitrine', -28, -2, 1, 2.4], ['bank', -28, 4, 1], ['vitrine', 28, -2, 1, 2.4], ['bank', 28, 4, 1], ['vitrine', -28, 21, 0, 2.4], ['tafel', 28, 21, 0, 3.6, 1.4]] },
  ],
  treppen: [
    ...[-1, 1].flatMap(s => { const R = (a, b, c, d) => s < 0 ? [a, b, c, d] : [-c, b, -a, d]; return [{ r: R(-32.4, 8.5, -25.6, 10.6), ri: s < 0 ? 'o' : 'w', von: 0, nach: 1 }, { r: R(-32.4, 13.4, -25.4, 15.5), ri: s < 0 ? 'w' : 'o', von: 1, nach: 2 }]; }),
    { r: [-1.5, -4.2, 1.5, 3], ri: 's', von: 0, nach: 1, umwehrung: false }, { r: [-6, 26.3, 6, 35.1], ri: 'n', von: { y: 0 }, nach: 1, art: 'block', gel: false },
  ],
  saeulen: [...[-8, -3, 3, 8].flatMap(x => [-22.4, -13.6].map(z => [x, z, 0.4, 0.12, 4.42, F.granit])), ...[-9.4, 9.4].flatMap(x => [-7.4, 7.4].map(z => [x, z, 0.4, 0.12, 4.42, F.kalkstein]))],
  extra({ T, S, g, ctx, kasten, optik, nah, stufe, F: f }) {
    const y = H1, B = 8, H = 8.4;
    // Loch unter der Pyramide: Geländer aus Glas und Messing
    for (const [a, b, c, d] of [[-5.05, -4.97, -5, 3], [4.97, 5.05, -5, 3], [-5, 5, -5.05, -4.97], [-5, -1.5, 2.97, 3.05], [1.5, 5, 2.97, 3.05]]) { kasten(a, b, y + 0.95, y + 1.02, c, d, f.messing); kasten(a, b, y + 0.05, y + 0.5, c, d, f.glas, 'nur'); optik(() => { const l = Math.max(b - a, d - c), n = Math.max(1, Math.round(l / 1.1)), q = b - a > d - c; for (let i = 0; i <= n; i++) { const u = i * l / n; q ? kasten(a + u - 0.02, a + u + 0.02, y, y + 0.98, c, d, f.messing) : kasten(a, b, y, y + 0.98, c + u - 0.02, c + u + 0.02, f.messing); } }); }
    kasten(-6, 6, y - 0.3, y, 25.9, 26.35, f.kalkstein);
    // Sockel mit Eingängen im Norden und Süden
    for (const s of [-1, 1]) { kasten(s * B - 0.2, s * B + 0.2, y, y + 0.5, -B - 0.2, B + 0.2, f.granit); for (const q of [-1, 1]) kasten(q > 0 ? 1.7 : -B, q > 0 ? B : -1.7, y, y + 0.5, s * B - 0.2, s * B + 0.2, f.granit); }
    // Glaspyramide: hält Spieler auf, Schüsse und Blicke gehen durch (userData.durchschuss). In den Vorbauten im Norden und Süden ist die Fläche offen.
    const TB = 1.6, TH = 2.55, tv = (TH - 0.5) / H; // Durchgang: halbe Breite, Höhe, dieselbe Höhe als Anteil der Pyramide
    optik(() => {
      const spitze = new T.Vector3(0, y + 0.5 + H, 0), stab = (a, b, r) => { const d = b.clone().sub(a), l = d.length(), G = new T.CylinderGeometry(r, r, l, 5); G.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); G.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); S.add(f.blank, G); }, n = nah ? 10 : 4;
      const sprosse = (a, b, r, tor) => { // Strebe, im Durchgang ausgespart
        let t0 = 0, t1 = 1; const d = b.clone().sub(a); if (tor) for (const [p, v, lo, hi] of [[a.x, d.x, -TB, TB], [a.y, d.y, y, y + TH]]) { if (Math.abs(v) < 1e-6) { if (p <= lo || p >= hi) t1 = -1; continue; } const u = (lo - p) / v, w = (hi - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
        if (!tor || t1 - t0 < 1e-3) return stab(a, b, r); const P = (t) => a.clone().addScaledVector(d, t); if (t0 > 0.01) stab(a, P(t0), r); if (t1 < 0.99) stab(P(t1), b, r); };
      for (let w = 0; w < 4; w++) { const c = Math.round(Math.cos(w * Math.PI / 2)), s = Math.round(Math.sin(w * Math.PI / 2)), tor = c !== 0, P = (u, v) => { const k = 1 - v; return new T.Vector3((u * c + s) * B * k, y + 0.5 + H * v, (-u * s + c) * B * k); }; stab(P(-1, 0), spitze, 0.07);
        for (let i = 1; i < n; i++) { const t = i / n; sprosse(P(-1, t), P(1, t), 0.03, tor); const a = -1 + 2 * t, e = 1 - Math.abs(a); sprosse(P(a, 0), new T.Vector3((a * c + s * (1 - e)) * B, y + 0.5 + H * e, (-a * s + c * (1 - e)) * B), 0.024, tor); if (nah) { sprosse(P(a, 0), punkt(a, e / 2, 1), 0.02, tor); sprosse(P(a, 0), punkt(a, e / 2, -1), 0.02, tor); } }
        function punkt(a, h, q) { const u = a + q * h; return new T.Vector3((u * c + s * (1 - h)) * B, y + 0.5 + H * h, (-u * s + c * (1 - h)) * B); } }
    });
    for (const s of [-1, 1]) { kasten(-1.75, -1.6, y, y + 2.7, s > 0 ? B - 2.7 : -B - 0.3, s > 0 ? B + 0.3 : -B + 2.7, f.blank); kasten(1.6, 1.75, y, y + 2.7, s > 0 ? B - 2.7 : -B - 0.3, s > 0 ? B + 0.3 : -B + 2.7, f.blank); kasten(-1.75, 1.75, y + 2.55, y + 2.7, s > 0 ? B - 2.7 : -B - 0.3, s > 0 ? B + 0.3 : -B + 2.7, f.blank); }
    { const v = []; for (let w = 0; w < 4; w++) { const c = [1, 0, -1, 0][w], s = [0, 1, 0, -1][w], P = (u, h) => [u * c + s * B * (1 - h), y + 0.5 + H * h, -u * s + c * B * (1 - h)], drei = (...p) => v.push(...p.flat()), bt = B * (1 - tv); // P: Meter quer, Höhe als Anteil
        if (!c) { drei(P(-B, 0), P(B, 0), P(0, 1)); continue; } drei(P(-bt, tv), P(bt, tv), P(0, 1)); for (const q of [-1, 1]) { const E = [P(q * B, 0), P(q * TB, 0), P(q * TB, tv), P(q * bt, tv)]; if (q > 0) E.reverse(); drei(E[0], E[1], E[2]); drei(E[0], E[2], E[3]); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); G.computeVertexNormals(); const m = new T.Mesh(G, ctx.nurKollision ? undefined : new T.MeshStandardMaterial({ color: 0x8fb0bd, transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.3, side: T.DoubleSide, depthWrite: false })); m.userData.optik = m.userData.durchschuss = true; m.castShadow = false; g.add(m); }
    // Mansarddächer der Flügel, Statuen auf der Brüstung
    if (stufe < 2) { const dach = (x0, x1, z0, z1, h, fa) => { const e = 1.6, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O = [[x0 + e, z0 + e], [x1 - e, z0 + e], [x1 - e, z1 - e], [x0 + e, z1 - e]], v = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = [P[i][0], H3, P[i][1]], b = [P[j][0], H3, P[j][1]], c = [O[j][0], H3 + h, O[j][1]], d = [O[i][0], H3 + h, O[i][1]]; v.push(...a, ...c, ...b, ...a, ...d, ...c); } const o = O.map(p => [p[0], H3 + h, p[1]]); v.push(...o[0], ...o[2], ...o[1], ...o[0], ...o[3], ...o[2]); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.computeVertexNormals(); S.add(fa, G); kasten(x0 + e - 0.15, x1 - e + 0.15, H3 + h, H3 + h + 0.2, z0 + e - 0.15, z1 - e + 0.15, f.kupfer); };
      dach(-33.6, 33.6, -25.6, -12.4, 3.4, f.schiefer); dach(-33.6, -22.4, -12.4, 25.6, 3.4, f.schiefer); dach(22.4, 33.6, -12.4, 25.6, 3.4, f.schiefer); dach(-6, 6, -26, -11.6, 5.6, f.schiefer); dach(-34, -22, 14.6, 26, 5.6, f.schiefer); dach(22, 34, 14.6, 26, 5.6, f.schiefer); }
  },
});
