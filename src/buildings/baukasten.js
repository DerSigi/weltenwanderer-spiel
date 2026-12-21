// Gemeinsamer Zusammenbau aller Gebäude: fasst Teile nach Oberfläche zusammen (Farbe steckt in den Eckpunkten, daher wenige
// Drawcalls), gibt ihnen Verwitterung und trennt Kollision von Optik.
// Modus je Teil:  ''      sichtbar und fest          'fein'  wie '', wird aber in der Ferne ausgeblendet (Ziegelreihen, Steinlagen)
//                 'nur'   nur Kollision, unsichtbar  'optik' nur sichtbar, keine Kollision (fehlt im Server)
// Wer Kollision ändert, ändert Server und Bots mit: neue Zierde immer als 'optik'.
import { natuerlich, palette as P } from '../world/materials.js';

export const GLAS = 0x1d262a, PUTZ = [0xc9bfaa, 0xb5aa93, 0xa9a69b, 0xbfae88, 0x9fa394, 0xb9a08a], ZIEGELROT = 0x7a4a3a, BETON = 0x8f8c84, ROST = 0x6b4a36, SACK = 0x8c7f62, ETERNIT = 0x6d6a63, BLECH = 0x7c8285, TARN = 0x565b45, DUNKEL = 0x2b2724, GUMMI = 0x262524, LACK = 0x5d6b66;
// Oberfläche je Farbe
const ART = new Map([
  ...[P.wood, P.woodDark, P.woodLight, 0x2e2118, 0x5a3a2a].map(c => [c, 'holz']), ...[P.stone, P.stoneDark, P.ancientStone, P.rock, P.rockDark, 0x948679, 0xc0b29e, 0xa69682, 0xa29986, 0x918a7f].map(c => [c, 'stein']),
  ...PUTZ.map(c => [c, 'putz']), ...[P.roofRed, P.roofBlue, P.roofGreen, 0x93402f, 0x506048, 0x495969, 0xa68958, ETERNIT, ZIEGELROT].map(c => [c, 'dach']), [P.thatch, 'stroh'],
  ...[P.cloth, P.clothBlue, P.sand, SACK, TARN].map(c => [c, 'stoff']), ...[P.dirt, 0x8f7246].map(c => [c, 'erde']), ...[P.metal, P.gold, BLECH, ROST, LACK].map(c => [c, 'metall']), [BETON, 'beton'],
  ...[P.leaf, P.leafDark, 0x465b34, 0x748449, 0x697037, 0xa9cf74].map(c => [c, 'moos']), [P.water, 'nass'], ...[GLAS, 0x46627a, 0x34465a, 0x2c3a44].map(c => [c, 'glas']),
]);
/** Abgeleiteter Farbton (Abdunklung, Ziegelreihe) behält die Oberfläche seiner Grundfarbe. */
export function verwandt(hex, basis) { if (!ART.has(hex)) ART.set(hex, ART.get(basis) || 'glatt'); return hex; }
// Materialwerte je Oberfläche
const STOFFE = {
  holz: { surf: 'holz', kachel: 0.7, staerke: 0.9, roughness: 0.86, wetter: 'holz' }, stein: { surf: 'stein', kachel: 0.55, staerke: 1.1, roughness: 0.9, wetter: 'stein' },
  putz: { surf: 'putz', kachel: 0.42, staerke: 0.8, farbe: 0.6, roughness: 0.9, wetter: 'putz' }, dach: { surf: 'ziegel', kachel: 0.9, staerke: 0.9, roughness: 0.84, wetter: 'dach' },
  stroh: { surf: 'gras', kachel: 1.3, staerke: 1.2, roughness: 0.95, wetter: 'stein' }, stoff: { surf: 'stoff', kachel: 2.2, staerke: 0.8, roughness: 0.95, wetter: 'stoff' },
  erde: { surf: 'erde', kachel: 0.5, staerke: 0.8, roughness: 0.96 }, metall: { surf: 'metall', kachel: 1.6, staerke: 0.5, roughness: 0.46, metalness: 0.85, kanten: 0.4, wetter: 'rost' },
  beton: { surf: 'beton', kachel: 0.5, staerke: 0.9, roughness: 0.9, wetter: 'beton' }, moos: { surf: 'gras', kachel: 0.9, staerke: 1, roughness: 0.95 },
  nass: { surf: 'polymer', kachel: 0.5, staerke: 0.05, farbe: 0.2, roughness: 0.06, spiegel: true }, glas: { surf: 'metall', kachel: 0.8, staerke: 0.03, farbe: 0, roughness: 0.09, spiegel: true, wetter: 'glas' },
  glatt: { surf: 'polymer', kachel: 1.6, staerke: 0.4, roughness: 0.8, wetter: 'stoff' },
};
const _farben = new Map();
/** Sammler für ein Gebäude. innen = [halbe Breite, halbe Tiefe, Boden, Decke]: Flächen darin bekommen weniger Himmelslicht. */
export function sammler(ctx) {
  const { THREE, mesh, nurKollision = false, saat = 7 } = ctx, teile = []; let modus = '';
  let s = (saat * 7919 + 17) % 2147483647; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) z();
  const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), g1 = new THREE.Vector3(), m = new THREE.Matrix4();
  const S = {
    z, tausch: new Map(), innen: null,
    get modus() { return modus; },
    /** Führt fn aus; alle Teile darin bekommen den Modus. */
    als(neu, fn) { if (neu === 'optik' && nurKollision) return; const alt = modus; modus = alt === 'nur' ? alt : neu; fn(); modus = alt; },
    add(farbe, geo, mod = modus) { if (mod === 'optik' && nurKollision) return; teile.push([farbe, geo.index ? geo.toNonIndexed() : geo, mod]); },
    /** Teil mit Lage und Drehung ablegen (YXZ). */
    setz(farbe, geo, p, r = [0, 0, 0], k = [1, 1, 1]) { if (modus === 'optik' && nurKollision) return; const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m.compose(v.set(...p), q.setFromEuler(e.set(r[0], r[1], r[2], 'YXZ')), g1.set(...k))); S.add(farbe, g); },
    fertig(gruppe) {
      const eimer = new Map();
      for (const [farbe, g, mod] of teile) {
        const f = S.tausch.get(farbe) ?? farbe, art = mod === 'nur' || nurKollision ? 'kollision' : ART.get(f) || 'glatt', k = art === 'kollision' ? art : art + '|' + mod;
        if (!eimer.has(k)) eimer.set(k, { art, mod, l: [] }); eimer.get(k).l.push([f, g]);
      }
      for (const { art, mod, l } of eimer.values()) {
        let n = 0; for (const [, g] of l) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); let o = 0;
        if (art === 'kollision') {
          for (const [, g] of l) { pos.set(g.attributes.position.array, o * 3); o += g.attributes.position.count; }
          const k = mesh(geo, ctx.toon(0x808080, { surf: false })); k.visible = false; k.userData.kollision = true; gruppe.add(k); continue;
        }
        const nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), zus = new Uint8Array(n * 4), I = S.innen;
        for (const [f, g] of l) {
          const P0 = g.attributes.position.array, N0 = g.attributes.normal.array, c0 = g.attributes.position.count, zf = z(), ton = 0.9 + 0.2 * zf;
          if (!_farben.has(f)) _farben.set(f, natuerlich(f)); const F = _farben.get(f), r = Math.min(255, F.r * ton * 255), gr = Math.min(255, F.g * ton * 255), b = Math.min(255, F.b * ton * 255);
          pos.set(P0, o * 3);
          for (let i = 0; i < c0; i++) {
            const a = (o + i) * 4; for (let k = 0; k < 3; k++) nor[a + k] = Math.round(N0[i * 3 + k] * 127); col[a] = r; col[a + 1] = gr; col[a + 2] = b; col[a + 3] = 255; zus[a + 1] = zf * 255;
          }
          if (I) for (let i = 0; i < c0; i += 3) { let d = true; for (let k = i * 3; k < i * 3 + 9; k += 3) d &&= Math.abs(P0[k]) < I[0] && Math.abs(P0[k + 2]) < I[1] && P0[k + 1] > I[2] - 0.05 && P0[k + 1] < I[3]; if (d) for (let k = 0; k < 3; k++) zus[(o + i + k) * 4] = 255; }
          o += c0;
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); geo.setAttribute('zusatz', new THREE.BufferAttribute(zus, 4, true));
        geo.computeBoundingSphere();
        const b = mesh(geo, ctx.toon(0xffffff, { vertexColors: true, ...STOFFE[art] })); if (mod === 'fein') b.userData.fein = true; if (mod === 'optik') b.userData.optik = true; gruppe.add(b);
      }
      teile.length = 0; return gruppe;
    },
  };
  return S;
}

// ---------- Requisiten (nur Optik) ----------
const box = (T, w, h, d) => new T.BoxGeometry(w, h, d);
export function requisiten(ctx, S) {
  const T = ctx.THREE, z = S.z, R = {
    /** Sandsackwall: len Meter, Lagen */
    sandsaecke(x, zz, ry, len = 2, lagen = 3) {
      const c = Math.cos(ry), s = Math.sin(ry);
      for (let l = 0; l < lagen; l++) { const n = Math.max(1, Math.round(len / 0.52) - (l % 2)); for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 0.52 + (z() - 0.5) * 0.05, g = new T.SphereGeometry(1, 9, 6), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), f = (a) => Math.sign(a) * Math.abs(a) ** 0.55; p.setXYZ(k, f(X) * 0.3, f(Y) * 0.095, f(Z) * 0.19 * (1 + 0.12 * Math.sin(X * 5 + i))); }
        g.computeVertexNormals(); S.setz(SACK, g, [x + u * c, 0.08 + l * 0.165, zz - u * s], [(z() - 0.5) * 0.12, ry + (z() - 0.5) * 0.12, (z() - 0.5) * 0.08]);
      } }
    },
    /** Betonsperre mit Fuß */
    sperre(x, zz, ry, len = 2) {
      const sh = new T.Shape(); for (const [i, [a, b]] of [[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.13, 0.3], [0.08, 0.8], [-0.08, 0.8], [-0.13, 0.3], [-0.3, 0.08]].entries()) i ? sh.lineTo(a, b) : sh.moveTo(a, b);
      S.setz(BETON, new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).translate(0, 0, -len / 2), [x, 0, zz], [0, ry + Math.PI / 2, 0]);
      for (const u of [-1, 1]) S.setz(ROST, new T.TorusGeometry(0.07, 0.012, 5, 10), [x + Math.cos(ry) * u * len * 0.3, 0.83, zz - Math.sin(ry) * u * len * 0.3], [0, ry, 0]);
    },
    fass(x, zz, farbe = ROST, liegt = false, y = 0) {
      const h = 0.88, r = 0.29, pr = [[0, 0], [r - 0.01, 0], [r, 0.02], [r - 0.012, 0.03], [r - 0.012, 0.28], [r, 0.3], [r - 0.012, 0.32], [r - 0.012, 0.57], [r, 0.59], [r - 0.012, 0.61], [r - 0.012, 0.85], [r, 0.87], [r - 0.012, h], [r - 0.03, h - 0.02], [0, h - 0.02]];
      S.setz(farbe, new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), 18), liegt ? [x, y + r, zz] : [x, y, zz], liegt ? [Math.PI / 2, z() * 6, 0] : [0, z() * 6, 0]);
    },
    palette(x, zz, ry = 0, n = 1, y = 0) {
      for (let k = 0; k < n; k++) { const c = Math.cos(ry), s = Math.sin(ry), t = (u, v, w, h, d, yy) => S.setz(k % 2 ? 0x9a7c5a : 0x73543a, box(T, w, h, d), [x + u * c + v * s, y + k * 0.15 + yy, zz - u * s + v * c], [0, ry, 0]);
        for (const v of [-0.36, 0, 0.36]) { t(0, v, 1.2, 0.022, 0.1, 0.011); for (const u of [-0.53, 0, 0.53]) t(u, v, 0.14, 0.08, 0.1, 0.062); } for (let i = 0; i < 6; i++) t(-0.54 + i * 0.216, 0, 0.12, 0.022, 0.8, 0.114); }
    },
    /** Schutthaufen aus Ziegeln, Betonbrocken und Staub */
    schutt(x, zz, r = 0.9, farben = [ZIEGELROT, BETON, 0xa9a69b, 0x7a4a3a]) {
      const g = new T.ConeGeometry(r, r * 0.34, 11, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + 0.3 * Math.sin(i * 4.1) ** 2), p.getY(i), p.getZ(i) * (0.85 + 0.3 * Math.cos(i * 2.7) ** 2)); g.computeVertexNormals(); S.setz(P.dirt, g, [x, r * 0.1, zz], [0, z() * 6, 0]);
      for (let i = 0; i < 26; i++) { const a = z() * 6.283, d = Math.sqrt(z()) * r * 1.15, y = Math.max(0.03, r * 0.27 * (1 - d / r)), f = farben[i % farben.length], ziegel = f === ZIEGELROT || f === 0x7a4a3a;
        S.setz(f, ziegel ? box(T, 0.24, 0.07, 0.115) : new T.DodecahedronGeometry(0.06 + z() * 0.13, 0), [x + Math.cos(a) * d, y, zz + Math.sin(a) * d], [z() * 1.2, z() * 6, z() * 1.2], ziegel ? [1, 1, 1] : [1.3, 0.7, 1]); }
    },
    /** Bretter vor einer Öffnung (Wand bei Tiefe t vor dem Mittelpunkt) */
    bretter(x, y, zz, ry, w, h, n = 4) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const u = (z() - 0.5) * 0.1; S.setz(i % 2 ? P.woodLight : P.wood, box(T, w + 0.24 + z() * 0.14, h / n * 0.8, 0.026), [x + u * c + s * i * 0.006, y - h / 2 + (i + 0.5) * h / n, zz - u * s + c * i * 0.006], [0, ry, (z() - 0.5) * 0.16]); } },
    /** Wellblech-Tafel */
    blech(x, y, zz, rot, w = 0.9, h = 1.9, farbe = BLECH) { const g = new T.PlaneGeometry(w, h, 36, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / 0.076 * 6.283) * 0.016); g.computeVertexNormals(); const b = g.clone().toNonIndexed(), a = b.attributes.position.array, n = b.attributes.normal.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + k]; a[i + k] = a[i + 6 + k]; a[i + 6 + k] = t; const u = n[i + k]; n[i + k] = -n[i + 6 + k]; n[i + 6 + k] = -u; n[i + 3 + k] *= -1; } S.setz(farbe, g, [x, y, zz], rot); S.setz(farbe, b, [x, y, zz], rot); },
    reifen(x, zz, n = 1) { for (let i = 0; i < n; i++) S.setz(GUMMI, new T.TorusGeometry(0.27, 0.1, 7, 18), [x + (z() - 0.5) * 0.06, 0.1 + i * 0.19, zz + (z() - 0.5) * 0.06], [Math.PI / 2, 0, 0]); },
    kiste(x, zz, ry, y = 0, farbe = TARN) { S.setz(farbe === TARN ? LACK : farbe, box(T, 0.82, 0.3, 0.38), [x, y + 0.17, zz], [0, ry, 0]); S.setz(LACK, box(T, 0.84, 0.05, 0.4), [x, y + 0.33, zz], [0, ry, 0]); for (const u of [-0.25, 0.25]) S.setz(P.woodDark, box(T, 0.06, 0.03, 0.42), [x + Math.cos(ry) * u, y + 0.015, zz - Math.sin(ry) * u], [0, ry, 0]); },
    /** Kabel mit Durchhang */
    kabel(a, b, tief = 0.4, r = 0.012) { const A = new T.Vector3(...a), B = new T.Vector3(...b), M = A.clone().add(B).multiplyScalar(0.5); M.y -= tief * 2; S.add(GUMMI, new T.TubeGeometry(new T.QuadraticBezierCurve3(A, M, B), 10, r, 4)); },
  };
  return R;
}
