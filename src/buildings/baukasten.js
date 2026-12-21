// Gemeinsamer Zusammenbau aller Gebäude: fasst Teile nach Oberfläche zusammen (Farbe steckt in den Eckpunkten, daher wenige
// Drawcalls), gibt ihnen Verwitterung und trennt Kollision von Optik.
// Modus je Teil:  ''      sichtbar und fest          'fein'  wie '', wird aber in der Ferne ausgeblendet (Ziegelreihen, Steinlagen)
//                 'nur'   nur Kollision, unsichtbar  'optik' nur sichtbar, keine Kollision (fehlt im Server)
// Wer Kollision ändert, ändert Server und Bots mit: neue Zierde immer als 'optik'.
import { natuerlich, palette as P } from '../world/materials.js';

export const GLAS = 0x1d262a, PUTZ = [0xc9bfaa, 0xb5aa93, 0xa9a69b, 0xbfae88, 0x9fa394, 0xb9a08a], ZIEGELROT = 0x7a4a3a, BETON = 0x8f8c84, ROST = 0x6b4a36, SACK = 0x8c7f62, ETERNIT = 0x6d6a63, BLECH = 0x7c8285, TARN = 0x565b45, DUNKEL = 0x2b2724, GUMMI = 0x262524, LEINEN = 0x8b8370, LACK = 0x5d6b66;
// Oberfläche je Farbe
const ART = new Map([
  ...[P.wood, P.woodDark, P.woodLight, 0x2e2118, 0x5a3a2a].map(c => [c, 'holz']), ...[P.stone, P.stoneDark, P.ancientStone, P.rock, P.rockDark, 0x948679, 0xc0b29e, 0xa69682, 0xa29986, 0x918a7f].map(c => [c, 'stein']),
  ...PUTZ.map(c => [c, 'putz']), ...[P.roofRed, P.roofBlue, P.roofGreen, 0x93402f, 0x506048, 0x495969, ETERNIT, ZIEGELROT].map(c => [c, 'dach']), ...[P.thatch, 0xa68958].map(c => [c, 'stroh']),
  ...[P.cloth, P.clothBlue, P.sand, SACK, TARN, LEINEN].map(c => [c, 'stoff']), ...[P.dirt, 0x8f7246].map(c => [c, 'erde']), ...[P.metal, P.gold, BLECH, ROST, LACK].map(c => [c, 'metall']), [BETON, 'beton'],
  ...[P.leaf, P.leafDark, 0x465b34, 0x748449, 0x697037, 0xa9cf74].map(c => [c, 'moos']), [P.water, 'nass'], ...[GLAS, 0x46627a, 0x34465a, 0x2c3a44].map(c => [c, 'glas']),
]);
// Bunte Töne der alten Modelle → gedeckte, ausgeblichene
const BLASS = new Map([[P.roofRed, 0x6d4a3d], [0x93402f, 0x6d4a3d], [P.roofBlue, 0x4c4e50], [0x495969, 0x4c4e50], [P.roofGreen, 0x66635a], [0x506048, 0x66635a], [P.thatch, 0x7c7058], [0xa68958, 0x7c7058], [P.cloth, 0x66503f], [P.clothBlue, 0x50574c],
  [P.gold, 0x7d6f4e], [0xe0892f, 0x7f6038], [0xd9822b, 0x7f6038], [0xc8423a, 0x5f4030], [0xe58fb0, 0x7a705a], [0xa9cf74, 0x6f7448], [0xe0782a, 0x7a5636], [P.leaf, 0x59593a], [P.leafDark, 0x47482f], [0x748449, 0x626040], [0x46627a, GLAS], [0x34465a, GLAS], [0x2c3a44, GLAS], [P.wood, 0x6b5644], [P.woodDark, 0x4b3f35], [P.woodLight, 0x857460]]);
const hell = (h) => ((h >> 16) & 255) + ((h >> 8) & 255) + (h & 255);
/** Abgeleiteter Farbton (Abdunklung, Ziegelreihe) behält die Oberfläche und Dämpfung seiner Grundfarbe. */
export function verwandt(hex, basis) {
  if (!ART.has(hex)) { ART.set(hex, ART.get(basis) || 'glatt'); if (BLASS.has(basis)) { const b = BLASS.get(basis), f = hell(hex) / Math.max(1, hell(basis)), k = (s) => Math.min(255, Math.round(((b >> s) & 255) * f)); BLASS.set(hex, k(16) << 16 | k(8) << 8 | k(0)); } }
  return hex;
}
// Materialwerte je Oberfläche. kachel = Wiederholungen je Meter, bei Holz und Stroh [quer, längs]
const STOFFE = {
  holz: { surf: 'holz', kachel: [1.9, 0.62], staerke: 0.8, roughness: 0.88, wetter: 'holz' }, stein: { surf: 'stein', kachel: 0.8, staerke: 1.0, farbe: 0.85, roughness: 0.92, wetter: 'stein' },
  putz: { surf: 'putz', kachel: 0.42, staerke: 0.7, farbe: 0.55, roughness: 0.92, wetter: 'putz' }, dach: { surf: 'ziegel', kachel: 0.9, staerke: 0.9, farbe: 0.8, roughness: 0.86, wetter: 'dach' },
  stroh: { surf: 'holz', kachel: [5.5, 1.1], staerke: 1.5, roughness: 0.96, wetter: 'stein' }, stoff: { surf: 'stoff', kachel: 2.2, staerke: 0.8, roughness: 0.95, wetter: 'stoff' },
  erde: { surf: 'erde', kachel: 0.5, staerke: 0.8, roughness: 0.96 }, metall: { surf: 'metall', kachel: 1.6, staerke: 0.5, roughness: 0.46, metalness: 0.85, kanten: 0.3, wetter: 'rost' },
  beton: { surf: 'beton', kachel: 0.5, staerke: 0.9, roughness: 0.9, wetter: 'beton' }, moos: { surf: 'gras', kachel: 0.9, staerke: 1, roughness: 0.95 },
  nass: { surf: 'polymer', kachel: 0.5, staerke: 0.05, farbe: 0.2, roughness: 0.06, spiegel: true }, glas: { surf: 'polymer', kachel: 0.8, staerke: 0.04, farbe: 0, roughness: 0.07, spiegel: true, wetter: 'glas' },
  glatt: { surf: 'polymer', kachel: 1.6, staerke: 0.4, roughness: 0.8, wetter: 'stoff' },
};
const _farben = new Map(), RUND = /^(Cylinder|Cone|Lathe|Sphere|Torus)/;
// Faserrichtung und Abmessungen eines Bauteils aus seinen (schon gedrehten) Eckpunkten
function lage(geo, a) {
  const q = geo.parameters || {}, d = (i, j) => { const x = a[i * 3] - a[j * 3], y = a[i * 3 + 1] - a[j * 3 + 1], z = a[i * 3 + 2] - a[j * 3 + 2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l, l]; };
  if (geo.type === 'BoxGeometry') {
    const n = (q.depthSegments || 1) + 1, m = q.heightSegments || 1, r = n * (m + 1), A = [d(0, n - 1), d(0, n * m), d(0, r + n - 1)].sort((u, v) => v[3] - u[3]);
    const hoch = A.find(v => Math.abs(v[1]) > 0.8), breit = A[1][3] > 0.42; // große Wandflächen: senkrechte Bretter
    return { f: breit && hoch && hoch[3] > 1.2 ? hoch : A[0], breit };
  }
  if (/^C(ylinder|one)/.test(geo.type)) { const rs = (q.radialSegments || 8) + 1, hs = q.heightSegments || 1, k = Math.floor(rs / 2) * (q.thetaLength < 6 ? 0 : 1), A = d(0, rs * hs), B = d(k, rs * hs + k), l = [A[0] + B[0], A[1] + B[1], A[2] + B[2]], n = Math.hypot(...l) || 1; return { f: l.map(v => v / n), breit: false }; }
  return { f: [0, 1, 0], breit: geo.type === 'ExtrudeGeometry' };
}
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
    /** Fertig gedrehtes Teil ablegen (Box-/Zylindergeometrien nicht vorher in „nonIndexed“ umwandeln, sonst fehlt die Faserrichtung). */
    add(farbe, geo, mod = modus) { if (mod === 'optik' && nurKollision) return; teile.push([farbe, geo, mod]); },
    /** Teil mit Lage und Drehung ablegen (YXZ). */
    setz(farbe, geo, p, r = [0, 0, 0], k = [1, 1, 1]) { if (modus === 'optik' && nurKollision) return; geo.applyMatrix4(m.compose(v.set(...p), q.setFromEuler(e.set(r[0], r[1], r[2], 'YXZ')), g1.set(...k))); S.add(farbe, geo); },
    fertig(gruppe) {
      const eimer = new Map(), I = S.innen;
      const in_ = (k, n) => { if (!eimer.has(k)) eimer.set(k, { art: k.split('|')[0], mod: k.split('|')[1] || '', l: [], n: 0 }); const E = eimer.get(k); E.n += n; return E.l; };
      for (const [farbe, geo, mod] of teile) {
        const f0 = S.tausch.get(farbe) ?? farbe, art = mod === 'nur' || nurKollision ? 'kollision' : ART.get(f0) || 'glatt', g = geo.index ? geo.toNonIndexed() : geo, P0 = g.attributes.position.array, c0 = P0.length / 3;
        if (art === 'kollision') { in_(art, c0).push([P0]); continue; }
        const f = BLASS.get(f0) ?? f0, N0 = g.attributes.normal.array, L = lage(geo, geo.attributes.position.array), rund = RUND.test(geo.type), faser = art === 'holz', zf = z();
        let mx = 0, my = 0, mz = 0; for (let i = 0; i < P0.length; i += 3) { mx += P0[i]; my += P0[i + 1]; mz += P0[i + 2]; } mx /= c0; my /= c0; mz /= c0;
        const uv = new Float32Array(c0 * 2), zus = new Uint8Array(c0 * 4), unten = art === 'dach' && geo.type === 'BoxGeometry' && L.breit ? [] : null, o1 = faser ? zf * 9 - 4 : 0, o2 = faser ? (zf * 41) % 13 - 6 : 0, F = L.f;
        for (let i = 0; i < P0.length; i += 9) {
          let nx = (P0[i + 4] - P0[i + 1]) * (P0[i + 8] - P0[i + 2]) - (P0[i + 5] - P0[i + 2]) * (P0[i + 7] - P0[i + 1]), ny = (P0[i + 5] - P0[i + 2]) * (P0[i + 6] - P0[i]) - (P0[i + 3] - P0[i]) * (P0[i + 8] - P0[i + 2]), nz = (P0[i + 3] - P0[i]) * (P0[i + 7] - P0[i + 1]) - (P0[i + 4] - P0[i + 1]) * (P0[i + 6] - P0[i]); const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          let fx = 0, fy = 1, fz = 0, hirn = false; if (faser) { fx = F[0]; fy = F[1]; fz = F[2]; }
          let d = nx * fx + ny * fy + nz * fz; if (Math.abs(d) > 0.93) { hirn = faser && !L.breit; if (Math.abs(nz) > 0.8) { fx = 1; fy = fz = 0; } else { fx = fy = 0; fz = 1; } d = nx * fx + ny * fy + nz * fz; }
          fx -= nx * d; fy -= ny * d; fz -= nz * d; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
          const tx = fy * nz - fz * ny, ty = fz * nx - fx * nz, tz = fx * ny - fy * nx; let u0 = o1;
          if (rund && !hirn) { // Mantel abwickeln: Winkel × Abstand zur Achse
            let ax = F[0], ay = F[1], az = F[2], w; if (Math.abs(ay) > 0.6) w = Math.atan2(nx, nz); else { const h = Math.hypot(ax, az) || 1; w = Math.atan2(ny, (nx * az - nz * ax) / h); }
            u0 += w * Math.abs(nx * (P0[i] - mx) + ny * (P0[i + 1] - my) + nz * (P0[i + 2] - mz)) - (tx * mx + ty * my + tz * mz);
          }
          let drin = !!I; if (I) for (let k = i; k < i + 9; k += 3) drin &&= Math.abs(P0[k]) < I[0] && Math.abs(P0[k + 2]) < I[1] && P0[k + 1] > I[2] - 0.05 && P0[k + 1] < I[3];
          for (let k = 0; k < 3; k++) {
            const j = i / 3 + k, x = P0[i + k * 3], y = P0[i + k * 3 + 1], w = P0[i + k * 3 + 2];
            if (hirn) { uv[j * 2] = tx * (x - mx) + ty * (y - my) + tz * (w - mz); uv[j * 2 + 1] = fx * (x - mx) + fy * (y - my) + fz * (w - mz); } else { uv[j * 2] = tx * x + ty * y + tz * w + u0; uv[j * 2 + 1] = fx * x + fy * y + fz * w + o2; }
            zus[j * 4] = drin ? 255 : 0; zus[j * 4 + 1] = zf * 255; zus[j * 4 + 2] = faser && L.breit ? 255 : 0; zus[j * 4 + 3] = hirn ? 255 : 0;
          }
          if (unten && ny < -0.3) unten.push(i);
        }
        if (!unten?.length) in_(art + '|' + mod, c0).push([P0, N0, uv, zus, f, zf]);
        else { // Dachplatten: Unterseite ist Schalung aus Brettern
          const teil = (idx) => { const nimm = (a, n) => { const r = new a.constructor(idx.length * 3 * n); idx.forEach((i, j) => r.set(a.subarray(i / 3 * n, (i / 3 + 3) * n), j * 3 * n)); return r; }; return [nimm(P0, 3), nimm(N0, 3), nimm(uv, 2), nimm(zus, 4)]; };
          const rest = []; for (let i = 0; i < P0.length; i += 9) if (!unten.includes(i)) rest.push(i);
          const A = teil(rest), B = teil(unten); for (let i = 0; i < B[3].length; i += 4) { B[3][i] = 150; B[3][i + 2] = 255; }
          in_(art + '|' + mod, rest.length * 3).push([...A, f, zf]); in_('holz|' + mod, unten.length * 3).push([...B, BLASS.get(P.wood), zf]);
        }
      }
      for (const { art, mod, l, n } of eimer.values()) {
        const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); let o = 0;
        for (const [p] of l) { pos.set(p, o); o += p.length; }
        if (art === 'kollision') { const k = mesh(geo, ctx.toon(0x808080, { surf: false })); k.visible = false; k.userData.kollision = true; gruppe.add(k); continue; }
        const nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), zus = new Uint8Array(n * 4), uv = new Int16Array(n * 2); o = 0;
        for (const [p, N0, u, zu, f, zf] of l) {
          const c0 = p.length / 3, ton = 0.9 + 0.2 * zf; if (!_farben.has(f)) _farben.set(f, natuerlich(f)); const F = _farben.get(f), r = Math.min(255, F.r * ton * 255), g = Math.min(255, F.g * ton * 255), b = Math.min(255, F.b * ton * 255);
          for (let i = 0; i < u.length; i++) uv[o * 2 + i] = Math.max(-32767, Math.min(32767, Math.round(u[i] * 1000))); zus.set(zu, o * 4); // Millimeter
          for (let i = 0; i < c0; i++) { const a = (o + i) * 4; for (let k = 0; k < 3; k++) nor[a + k] = Math.round(N0[i * 3 + k] * 127); col[a] = r; col[a + 1] = g; col[a + 2] = b; col[a + 3] = 255; }
          o += c0;
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); geo.setAttribute('zusatz', new THREE.BufferAttribute(zus, 4, true)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.computeBoundingSphere();
        if (mod === 'optik') { geo.boundingBox = new THREE.Box3(); geo.computeBoundingBox = () => {}; } // zählt nicht zur Gebäudegröße (Kistenplätze)
        const b = mesh(geo, ctx.toon(0xffffff, { vertexColors: true, ...STOFFE[art] })); if (mod) b.userData[mod] = true; gruppe.add(b);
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
