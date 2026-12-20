// Meme-Skins (Gruppe A): Raviolo Rotolante, Lampadino Lunatico, Tostapane Turbo, Ombrellone Olivio.
// Absurde Alltagsgegenstand-Figuren mit pseudo-italienischen Namen – alles eigenes Design.
// Zusatzteile hängen an den Gelenken aus player.js (Blick nach -Z, rechts = +X).
import { buildSkinnedPlayer } from './apply.js';

// ---------- kleine Geometrie-Helfer (nur über den THREE-Parameter) ----------
function helfer(THREE, toon, mesh) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const xf = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(e.set(rx, ry, rz));
    geo.applyMatrix4(m4.compose(p.set(x, y, z), q, s.set(sx, sy, sz)));
    return geo;
  };
  const box = (w, h, d, ...a) => xf(new THREE.BoxGeometry(w, h, d), ...a);
  const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) =>
    xf(new THREE.SphereGeometry(r, ws, hs), x, y, z, 0, 0, 0, sx, sy, sz);
  // Zylinder entlang Y, danach gedreht
  const cyl = (rT, rB, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) =>
    xf(new THREE.CylinderGeometry(rT, rB, h, seg), x, y, z, rx, ry, rz);
  const cone = (r, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) =>
    xf(new THREE.ConeGeometry(r, h, seg), x, y, z, rx, ry, rz);
  // Ring (Torus) – standardmäßig liegend (Achse Y)
  const ring = (r, t, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, seg = 16, rad = 6, arc = Math.PI * 2) =>
    xf(new THREE.TorusGeometry(r, t, rad, seg, arc), x, y, z, rx, ry, rz, sx, sy, sz);
  // Röhre entlang einer Punktliste
  const rohr = (punkte, r, seg = 24, rad = 6) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map(([x, y, z]) => new THREE.Vector3(x, y, z))), seg, r, rad, false);
  function merge(geos) {
    let n = 0;
    const list = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; if (!ng.attributes.normal) ng.computeVertexNormals(); n += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o);
      nor.set(g.attributes.normal.array, o);
      o += g.attributes.position.count * 3;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // je Farbe ein Mesh am Gelenk; Eintrag: [farbe, geos, leuchtend?, extraOpts?]
  function anziehen(pivot, liste) {
    for (const [col, geos, glow, extra] of liste) {
      if (!geos.length) continue;
      const opts = { ...(extra || {}) };
      if (glow) Object.assign(opts, { emissive: col, emissiveIntensity: glow === true ? 0.8 : glow });
      pivot.add(mesh(merge(geos), toon(col, opts)));
    }
  }
  // Gesicht: zwei Augen (weiß + Pupille + Glanzpunkt) auf einer Fläche bei z, nach -Z blickend
  function augen(x, y, z, r, out) {
    for (const sx of [-1, 1]) {
      out.weiss.push(sph(r, sx * x, y, z, 1, 1.15, 0.45, 14, 10));
      out.schwarz.push(sph(r * 0.55, sx * x + sx * r * 0.08, y - r * 0.12, z - r * 0.3, 1, 1.1, 0.45, 12, 8));
      out.weiss.push(sph(r * 0.18, sx * x - r * 0.15, y + r * 0.15, z - r * 0.52, 1, 1, 0.5, 8, 6));
    }
  }
  return { xf, box, sph, cyl, cone, ring, rohr, anziehen, augen, merge };
}

// ============================================================
// 1) Raviolo Rotolante – Raviolo-Kissen statt Kopf, Soßen-Umhang
// ============================================================
const ravioloRotolante = {
  id: 'raviolo-rotolante', name: 'Raviolo Rotolante', rarity: 'rare',
  desc: 'Rollt aus dem Topf direkt in den Sturm – al dente und unaufhaltsam.',
  look: { jacket: 0xd23a22, pants: 0xf0e4c8, skin: 0xf2d27a, hair: 0xf2d27a, scarf: 0xf7f1dc, cap: 0xd23a22, leather: 0x8a3a1e, leatherDark: 0x4a1e10, headStyle: 3 },
  dress({ THREE, toon, mesh, parts, rng }) {
    const { xf, box, sph, cyl, ring, anziehen, augen } = helfer(THREE, toon, mesh);
    const R = typeof rng === 'function' ? rng : () => 0.5;
    const PASTA = 0xf3cf6e, RAND = 0xe9b94e, RILLE = 0xc58e2e, SOSSE = 0xcc2a16, SOSSE_D = 0x9a1c0c, BASILIKUM = 0x3f9a2e, PARMESAN = 0xfff3c4;

    // --- Raviolo-Kissen: gepolsterte Box (Mitte gewölbt) ---
    const W = 0.36, H = 0.34, D = 0.32, cy = 0.17, cz = -0.005;
    const kissen = new THREE.BoxGeometry(W, H, D, 10, 10, 4);
    const kp = kissen.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      const x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i);
      const u = x / (W / 2), v = y / (H / 2);
      const bauch = (1 - u * u * 0.85) * (1 - v * v * 0.85);
      // Ecken etwas runden
      const ecke = 1 - 0.06 * (u * u * v * v);
      kp.setXYZ(i, x * ecke, y * ecke, z * Math.max(0.1, Math.sqrt(bauch)));
    }
    kissen.computeVertexNormals();
    xf(kissen, 0, cy, cz);

    // --- gezackter Gabelrand: flacher Rahmen mit Zickzack-Außenkante ---
    const rahmenForm = new THREE.Shape();
    const A = 0.25, Bh = 0.235, zack = 10;
    const pts = [];
    // Außenkontur im Uhrzeigersinn mit Zacken
    const kanten = [[[-A, -Bh], [A, -Bh]], [[A, -Bh], [A, Bh]], [[A, Bh], [-A, Bh]], [[-A, Bh], [-A, -Bh]]];
    for (const [[x0, y0], [x1, y1]] of kanten) {
      for (let i = 0; i < zack; i++) {
        const t0 = i / zack, tm = (i + 0.5) / zack;
        const nx = (y1 - y0), ny = -(x1 - x0), nl = Math.hypot(nx, ny);
        pts.push([x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0]);
        pts.push([x0 + (x1 - x0) * tm + (nx / nl) * 0.025, y0 + (y1 - y0) * tm + (ny / nl) * 0.025]);
      }
    }
    rahmenForm.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) rahmenForm.lineTo(x, y);
    const loch = new THREE.Path();
    loch.moveTo(-0.14, -0.13); loch.lineTo(-0.14, 0.13); loch.lineTo(0.14, 0.13); loch.lineTo(0.14, -0.13); loch.lineTo(-0.14, -0.13);
    rahmenForm.holes.push(loch);
    const rahmen = new THREE.ExtrudeGeometry(rahmenForm, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 });
    xf(rahmen, 0, cy, cz - 0.02);
    // Gabelrillen auf dem Rand (vorne und hinten)
    const rillen = [];
    for (const zz of [-0.03, 0.03]) {
      for (let i = 0; i < 9; i++) {
        const t = -0.2 + i * 0.05;
        rillen.push(box(0.008, 0.06, 0.006, t, cy - 0.19, cz + zz * 1.05));
        rillen.push(box(0.008, 0.06, 0.006, t, cy + 0.19, cz + zz * 1.05));
      }
      for (let i = 0; i < 8; i++) {
        const t = -0.175 + i * 0.05;
        rillen.push(box(0.06, 0.008, 0.006, -0.2, cy + t, cz + zz * 1.05));
        rillen.push(box(0.06, 0.008, 0.006, 0.2, cy + t, cz + zz * 1.05));
      }
    }

    // --- Gesicht auf der Vorderseite ---
    const fz = cz - D / 2 - 0.004;
    const g = { weiss: [], schwarz: [] };
    augen(0.055, cy + 0.035, fz, 0.034, g);
    const mund = [ring(0.04, 0.011, 0, cy - 0.035, fz - 0.004, 0, 0, Math.PI, 1, 0.8, 0.6, 16, 6, Math.PI)];
    const brauen = [box(0.05, 0.012, 0.01, -0.058, cy + 0.088, fz - 0.006, 0, 0, 0.25), box(0.05, 0.012, 0.01, 0.058, cy + 0.088, fz - 0.006, 0, 0, -0.25)];
    const wangen = [sph(0.022, -0.1, cy - 0.02, fz + 0.012, 1, 0.7, 0.4), sph(0.022, 0.1, cy - 0.02, fz + 0.012, 1, 0.7, 0.4)];
    // Soßenklecks + Basilikumblatt oben auf dem Kissen
    const klecks = [sph(0.07, 0.03, cy + 0.17, cz - 0.01, 1.3, 0.35, 1.1), sph(0.03, 0.1, cy + 0.155, cz - 0.03, 1, 0.5, 1),
      sph(0.018, 0.085, cy + 0.12, fz + 0.02, 0.9, 1.8, 0.6)];
    const blatt = [sph(0.05, -0.04, cy + 0.205, cz - 0.02, 1.2, 0.18, 0.6), sph(0.04, 0.0, cy + 0.215, cz + 0.02, 1.0, 0.18, 0.55)];
    xf(blatt[0], 0, 0, 0, 0, 0.5, 0); xf(blatt[1], 0, 0, 0, 0, 0, 0);
    // Hals verbergen: kleiner Teigkragen
    const kragen = [cyl(0.075, 0.085, 0.06, 16, 0, 0.0, 0)];
    anziehen(parts.head, [
      [PASTA, [kissen, ...kragen]], [RAND, [rahmen]], [RILLE, rillen],
      [0xffffff, g.weiss], [0x1e1410, [...g.schwarz, ...mund, ...brauen]], [0xf08a6a, wangen],
      [SOSSE, klecks], [BASILIKUM, blatt],
    ]);

    // --- Tomatensoßen-Umhang (hinter dem Rucksack, tropfender Saum) ---
    const umhang = new THREE.PlaneGeometry(1, 1, 10, 14);
    const up = umhang.attributes.position;
    for (let i = 0; i < up.count; i++) {
      const u = up.getX(i) + 0.5, v = 0.5 - up.getY(i); // u 0..1 quer, v 0..1 runter
      const breite = 0.36 + v * 0.26;
      let x = (u - 0.5) * breite;
      let y = 0.47 - v * 0.95;
      // Tropfen am Saum
      if (v > 0.99) y -= (0.06 * Math.max(0, Math.sin(u * Math.PI * 5 + 0.6)) ** 2 + 0.02 * Math.sin(u * 23));
      const zBogen = 0.33 + 0.07 * v + 0.04 * Math.cos((u - 0.5) * Math.PI) - 0.07 * (u - 0.5) ** 2;
      const welle = 0.018 * Math.sin(u * Math.PI * 4 + v * 3) * v;
      up.setXYZ(i, x, y, zBogen + welle);
    }
    umhang.computeVertexNormals();
    const umhangDoppel = umhang.clone(); // Rückseite, damit von innen nicht unsichtbar
    umhangDoppel.scale(1, 1, 1);
    const ui = umhangDoppel.index.array;
    for (let i = 0; i < ui.length; i += 3) { const t = ui[i]; ui[i] = ui[i + 2]; ui[i + 2] = t; }
    umhangDoppel.computeVertexNormals();
    umhangDoppel.translate(0, 0, -0.004);
    // Soße läuft über die Schultern: dicke Wulst + Tropfen vorne
    const schulterSosse = [ring(0.15, 0.045, 0, 0.455, 0.03, Math.PI / 2, 0, 0, 1.25, 1.05, 1, 22, 7)];
    const tropfen = [];
    for (const [x, l] of [[-0.13, 0.08], [-0.06, 0.05], [0.07, 0.1], [0.14, 0.06]]) {
      tropfen.push(cyl(0.016, 0.02, l, 8, x, 0.43 - l / 2, -0.13), sph(0.022, x, 0.43 - l, -0.13, 1, 1.2, 1));
    }
    // Parmesanflocken auf den Schultern
    const flocken = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const a = R() * Math.PI * 2, r = 0.02 + R() * 0.06;
        flocken.push(box(0.03 + R() * 0.02, 0.01, 0.022 + R() * 0.015, s * (0.2 + Math.cos(a) * r * 0.7), 0.485 + R() * 0.02, Math.sin(a) * r, R() * 0.5, R() * 3, R() * 0.5));
      }
    }
    // Gabel-Abzeichen auf der Brust
    const gabel = [box(0.012, 0.07, 0.008, 0, 0.17, -0.172), box(0.05, 0.012, 0.008, 0, 0.21, -0.172)];
    for (let i = 0; i < 4; i++) gabel.push(box(0.008, 0.04, 0.008, -0.019 + i * 0.0127, 0.235, -0.172));
    anziehen(parts.torso, [
      [SOSSE, [umhang, umhangDoppel, ...schulterSosse]], [SOSSE_D, tropfen], [PARMESAN, flocken], [0xd8dde3, gabel, false, { metalness: 0.8, roughness: 0.3 }],
    ]);
    // Parmesan auch auf den Oberarmen (bewegt sich mit)
    for (const [arm, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      const f = [];
      for (let i = 0; i < 5; i++) f.push(box(0.025, 0.009, 0.02, s * 0.01 + (R() - 0.5) * 0.07, 0.055 + R() * 0.01, (R() - 0.5) * 0.08, R() * 0.4, R() * 3, R() * 0.4));
      anziehen(arm, [[PARMESAN, f], [SOSSE, [sph(0.072, 0, 0.0, 0, 1, 0.6, 1, 14, 8)]]]);
    }
    // Teig-Stulpen an den Stiefeln
    for (const sh of [parts.shinL, parts.shinR]) anziehen(sh, [[RAND, [ring(0.08, 0.02, 0, -0.26, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16, 5)]]]);
  },
};

// ============================================================
// 2) Lampadino Lunatico – Glühbirnen-Kopf mit Kabelschwanz
// ============================================================
const lampadinoLunatico = {
  id: 'lampadino-lunatico', name: 'Lampadino Lunatico', rarity: 'epic',
  desc: 'Hat immer eine Idee – leider meistens eine schlechte.',
  look: { jacket: 0xf6c514, pants: 0x1c1c22, skin: 0xfff2b0, hair: 0xfff2b0, scarf: 0x1c1c22, cap: 0x1c1c22, leather: 0x26262c, leatherDark: 0x101014, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, cone, ring, rohr, anziehen, augen } = helfer(THREE, toon, mesh);
    const GLAS = 0xfff4b8, FADEN = 0xff8a1c, SOCKEL = 0xb8bec6, ISO = 0x1c1c22, GELB = 0xf6c514, SCHWARZ = 0x1c1c22, KUPFER = 0xd08a3a;

    // --- Glaskolben (Lathe) ---
    const prof = [[0.0, 0.6], [0.07, 0.595], [0.13, 0.575], [0.18, 0.535], [0.205, 0.47], [0.21, 0.4],
      [0.195, 0.32], [0.165, 0.25], [0.14, 0.19], [0.13, 0.14], [0.128, 0.1]];
    const kolben = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32);
    // Radius des Kolbens in Höhe y (für Teile, die auf der Oberfläche liegen)
    const rAt = (y) => {
      for (let i = 0; i < prof.length - 1; i++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
        if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / (y0 - y1);
      }
      return 0.13;
    };
    const aufFlaeche = (x, y, d = 0.006) => [x, y, -Math.sqrt(Math.max(0, rAt(y) ** 2 - x * x)) - d];
    // --- Schraubsockel als Hals: Gewinderinge ---
    const sockel = [cyl(0.132, 0.125, 0.13, 28, 0, 0.045, 0)];
    for (let i = 0; i < 4; i++) sockel.push(ring(0.132, 0.014, 0, -0.005 + i * 0.032, 0, Math.PI / 2 + 0.06, 0, 0, 1, 1, 1, 28, 6));
    const iso = [cyl(0.1, 0.11, 0.05, 24, 0, -0.035, 0)];
    // --- Glühfaden (auf der Vorderseite sichtbar, leuchtend) ---
    const faden = [];
    const punkteZ = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; punkteZ.push(aufFlaeche(-0.09 + t * 0.18, 0.47 + 0.026 * Math.sin(t * Math.PI * 10), 0.01)); }
    faden.push(rohr(punkteZ, 0.009, 72, 6));
    const draht = [rohr([aufFlaeche(-0.09, 0.47, 0.006), aufFlaeche(-0.1, 0.33, 0.004), aufFlaeche(-0.085, 0.2, 0.004)], 0.005, 12, 4),
      rohr([aufFlaeche(0.09, 0.47, 0.006), aufFlaeche(0.1, 0.33, 0.004), aufFlaeche(0.085, 0.2, 0.004)], 0.005, 12, 4)];
    // Gesicht unter dem Glühfaden
    const g = { weiss: [], schwarz: [] };
    augen(0.055, 0.37, aufFlaeche(0.055, 0.37, -0.008)[2], 0.034, g);
    const mund = [ring(0.04, 0.01, 0, 0.29, aufFlaeche(0, 0.29, 0.0)[2], -0.4, 0, Math.PI, 1, 0.9, 0.6, 14, 5, Math.PI)];
    // Lichtstrahlen um den Kolben (Silhouette)
    const strahlen = [];
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.4 + i * (Math.PI * 0.8 / 6);
      const r = 0.3;
      strahlen.push(xf(new THREE.BoxGeometry(0.026, 0.09, 0.026), Math.sin(a) * r, 0.38 + Math.cos(a) * r, 0.0, 0, 0, -a));
    }
    anziehen(parts.head, [
      [GLAS, [kolben], 0.55], [SOCKEL, sockel, false, { metalness: 0.85, roughness: 0.3 }], [ISO, [...iso, ...g.schwarz, ...mund]],
      [FADEN, faden, 1.6], [0x8a6a3a, draht], [0xffffff, g.weiss], [0xffe066, strahlen, 1.0],
    ]);

    // --- Kleidung: gelb-schwarze Streifen + Blitz ---
    const streifen = [];
    for (const y of [0.04, 0.16]) streifen.push(cyl(0.185, 0.18, 0.045, 20, 0, y, 0.0, 0, 0, 0));
    for (const st of streifen) st.scale(1, 1, 0.78);
    const blitzForm = new THREE.Shape();
    blitzForm.moveTo(0.02, 0.07); blitzForm.lineTo(-0.035, 0.0); blitzForm.lineTo(0.0, 0.0); blitzForm.lineTo(-0.025, -0.07);
    blitzForm.lineTo(0.04, 0.012); blitzForm.lineTo(0.005, 0.012); blitzForm.lineTo(0.03, 0.07); blitzForm.lineTo(0.02, 0.07);
    const blitz = new THREE.ExtrudeGeometry(blitzForm, { depth: 0.012, bevelEnabled: false });
    xf(blitz, 0, 0.3, -0.2, 0, 0, 0, 1.3, 1.3, 1);
    // Schulterpolster als kleine Steckdosen
    const dosen = [], dosenL = [];
    for (const s of [-1, 1]) {
      dosen.push(cyl(0.085, 0.085, 0.04, 20, s * 0.21, 0.46, 0));
      dosenL.push(cyl(0.012, 0.012, 0.01, 8, s * 0.21 - 0.025, 0.482, 0), cyl(0.012, 0.012, 0.01, 8, s * 0.21 + 0.025, 0.482, 0));
    }
    anziehen(parts.torso, [[SCHWARZ, [...streifen, ...dosenL]], [0xfff7d0, dosen], [0xffe066, [blitz], 1.0]]);

    // --- Kabel als Schwanz mit Stecker ---
    const kabel = rohr([[0, 0.0, 0.16], [0, -0.12, 0.3], [0.05, -0.45, 0.42], [0.15, -0.8, 0.5], [0.12, -0.92, 0.72], [-0.02, -0.88, 0.85]], 0.018, 40, 7);
    const stecker = [box(0.07, 0.055, 0.1, -0.03, -0.86, 0.9, 0.3, 0.4, 0)];
    const stifte = [cyl(0.008, 0.008, 0.06, 8, -0.045, -0.845, 0.96, Math.PI / 2 - 0.3, 0.4, 0), cyl(0.008, 0.008, 0.06, 8, -0.01, -0.845, 0.975, Math.PI / 2 - 0.3, 0.4, 0)];
    xf(stifte[0], 0, 0, 0);
    const anschluss = [cyl(0.03, 0.03, 0.05, 12, 0, 0.0, 0.16, Math.PI / 2, 0, 0)];
    anziehen(parts.hips, [[SCHWARZ, [kabel, ...stecker, ...anschluss]], [KUPFER, stifte, false, { metalness: 0.8, roughness: 0.3 }]]);
    // gelbe Stiefelringe
    for (const sh of [parts.shinL, parts.shinR]) anziehen(sh, [[GELB, [ring(0.078, 0.016, 0, -0.27, 0, Math.PI / 2, 0, 0, 1, 1, 1, 16, 5)]]]);
    for (const fa of [parts.foreArmL, parts.foreArmR]) anziehen(fa, [[GELB, [ring(0.056, 0.014, 0, -0.15, 0, Math.PI / 2, 0, 0, 1, 1, 1, 14, 5)]]]);
  },
};

// ============================================================
// 3) Tostapane Turbo – Chrom-Toaster-Helm mit Raketenschuhen
// ============================================================
const tostapaneTurbo = {
  id: 'tostapane-turbo', name: 'Tostapane Turbo', rarity: 'epic',
  desc: 'Von null auf knusprig in drei Sekunden.',
  look: { jacket: 0xe8552a, pants: 0x2a3a5c, skin: 0xe8b98f, hair: 0x3b2a1e, scarf: 0xf4ead2, leather: 0x3a3a40, leatherDark: 0x1e1e22, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, cone, ring, anziehen } = helfer(THREE, toon, mesh);
    const CHROM = 0xdfe4ea, CHROM_D = 0x9aa2ac, TOAST = 0xe9b968, KRUSTE = 0x9a5a24, SCHWARZ = 0x18181c, GLUT = 0xff7a1c, BUTTER = 0xffe27a;
    const chrom = { metalness: 0.3, roughness: 0.28 };

    // --- Toaster-Gehäuse: abgerundete Box ---
    const TW = 0.34, TH = 0.3, TD = 0.27, ty = 0.2;
    const geh = new THREE.BoxGeometry(TW, TH, TD, 8, 8, 8);
    const gp = geh.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < gp.count; i++) {
      v.set(gp.getX(i) / (TW / 2), gp.getY(i) / (TH / 2), gp.getZ(i) / (TD / 2));
      // superelliptische Rundung
      const k = 0.35;
      const nx = v.x, ny = v.y, nz = v.z;
      const fx = 1 - k * 0.35 * (ny * ny + nz * nz) * nx * nx;
      const fz = 1 - k * 0.35 * (nx * nx + ny * ny) * nz * nz;
      const fy = 1 - k * 0.25 * (nx * nx + nz * nz) * Math.max(0, ny) * ny;
      gp.setXYZ(i, nx * fx * TW / 2, ny * fy * TH / 2, nz * fz * TD / 2);
    }
    geh.computeVertexNormals();
    xf(geh, 0, ty, 0);
    // Bodenplatte und Zierleisten
    const leisten = [box(TW + 0.02, 0.03, TD + 0.02, 0, ty - TH / 2 + 0.005, 0), box(TW - 0.02, 0.012, 0.006, 0, ty - 0.08, -TD / 2 - 0.002)];
    // Schlitze oben (schwarz) + Toastscheiben
    const schlitze = [], toast = [], kruste = [];
    const brot = new THREE.Shape();
    brot.moveTo(-0.1, 0); brot.lineTo(-0.1, 0.11);
    brot.absarc(-0.06, 0.12, 0.045, Math.PI, Math.PI / 2, true);
    brot.lineTo(0.06, 0.165);
    brot.absarc(0.06, 0.12, 0.045, Math.PI / 2, 0, true);
    brot.lineTo(0.1, 0); brot.lineTo(-0.1, 0);
    for (const [zz, rot, hoch] of [[-0.055, -0.08, 0.13], [0.055, 0.1, 0.1]]) {
      schlitze.push(box(0.23, 0.01, 0.04, 0, ty + TH / 2 - 0.012, zz));
      const sch = new THREE.ExtrudeGeometry(brot, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 6 });
      xf(sch, 0, 0, -0.011);
      xf(sch, 0, ty + TH / 2 - 0.1 + hoch, zz, rot, 0, rot * 0.6);
      kruste.push(sch);
      const innen = new THREE.ExtrudeGeometry(brot, { depth: 0.042, bevelEnabled: false, curveSegments: 6 });
      xf(innen, 0, 0.014, -0.021, 0, 0, 0, 0.84, 0.84, 1);
      xf(innen, 0, ty + TH / 2 - 0.1 + hoch, zz, rot, 0, rot * 0.6);
      toast.push(innen);
    }
    // Butterstück auf der vorderen Scheibe
    const butter = [box(0.05, 0.02, 0.04, 0.02, ty + TH / 2 + 0.205, -0.06, 0, 0.3, -0.05)];
    // Seitlicher Hebel (rechts, +X)
    const hebelSchlitz = [box(0.006, 0.16, 0.025, TW / 2 + 0.002, ty + 0.0, 0.03)];
    const hebel = [box(0.06, 0.03, 0.05, TW / 2 + 0.03, ty + 0.05, 0.03)];
    // Gesicht: dunkles Visier-Band mit glühenden Augen + Drehregler als "Mund"
    const fz = -TD / 2 - 0.004;
    const visier = [box(0.27, 0.07, 0.012, 0, ty + 0.03, fz)];
    const augenGlut = [box(0.06, 0.025, 0.008, -0.065, ty + 0.03, fz - 0.007, 0, 0, 0.12), box(0.06, 0.025, 0.008, 0.065, ty + 0.03, fz - 0.007, 0, 0, -0.12)];
    const regler = [cyl(0.026, 0.026, 0.02, 16, 0.09, ty - 0.085, fz - 0.006, Math.PI / 2)];
    const reglerMarke = [box(0.006, 0.02, 0.006, 0.09, ty - 0.075, fz - 0.018)];
    const knopf = [cyl(0.012, 0.012, 0.012, 12, -0.09, ty - 0.085, fz - 0.004, Math.PI / 2)];
    // Hitzerillen an den Seiten
    const rillen = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) rillen.push(box(0.006, 0.008, 0.18, s * (TW / 2 + 0.001), ty - 0.06 + i * 0.03, -0.01));
    anziehen(parts.head, [
      [CHROM, [geh], false, chrom], [CHROM_D, [...leisten, ...rillen], false, chrom], [SCHWARZ, [...schlitze, ...visier, ...hebelSchlitz, ...regler]],
      [KRUSTE, kruste], [TOAST, toast], [BUTTER, butter], [0xd8322a, [...hebel, ...knopf]], [0xffffff, reglerMarke],
      [GLUT, augenGlut, 1.4],
    ]);

    // --- Oberkörper: Chrom-Schulterplatten + Brustplatte mit Glühspirale ---
    const platten = [];
    for (const s of [-1, 1]) platten.push(xf(new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), s * 0.21, 0.42, 0, 0, 0, s * -0.35, 1, 0.55, 1));
    const brust = [box(0.2, 0.12, 0.02, 0, 0.29, -0.175)];
    const spirale = [];
    for (let i = 0; i < 4; i++) spirale.push(box(0.15, 0.01, 0.008, 0, 0.255 + i * 0.023, -0.188));
    anziehen(parts.torso, [[CHROM, [...platten, ...brust], false, chrom], [GLUT, spirale, 1.2]]);
    // Chrom-Handschuhkappen
    for (const fa of [parts.foreArmL, parts.foreArmR]) anziehen(fa, [[CHROM, [cyl(0.058, 0.054, 0.06, 14, 0, -0.2, 0)], false, chrom]]);

    // --- Raketendüsen mit Flammen an den Schuhen ---
    for (const ft of [parts.footL, parts.footR]) {
      // Düse und Flamme zeigen nach hinten, leicht nach unten
      const rx = Math.PI / 2 + 0.35;
      const duese = [cyl(0.052, 0.034, 0.08, 14, 0, -0.012, 0.1, rx, 0, 0), ring(0.05, 0.008, 0, -0.026, 0.138, rx, 0, 0, 1, 1, 1, 14, 5)];
      const halter = [box(0.06, 0.04, 0.05, 0, 0.0, 0.065)];
      const flAussen = [cone(0.048, 0.22, 12, 0, -0.064, 0.245, rx, 0, 0)];
      const flInnen = [cone(0.03, 0.15, 10, 0, -0.05, 0.21, rx, 0, 0)];
      const streifen = [box(0.115, 0.02, 0.06, 0, -0.035, -0.12)];
      anziehen(ft, [[CHROM_D, [...duese, ...halter], false, chrom], [0xff6a1a, flAussen, 1.3], [0xffe27a, flInnen, 1.6], [0xe8552a, streifen]]);
    }
  },
};

// ============================================================
// 4) Ombrellone Olivio – Sonnenschirm-Hut, Schwimmring, Badelatschen
// ============================================================
const ombrelloneOlivio = {
  id: 'ombrellone-olivio', name: 'Ombrellone Olivio', rarity: 'uncommon',
  desc: 'Hat seinen eigenen Schatten immer dabei.',
  look: { jacket: 0x22b6c8, pants: 0xf2d9a0, skin: 0xd99a6a, hair: 0x2a1c14, scarf: 0xff6aa0, leather: 0x8a5a36, leatherDark: 0x4e3220, headStyle: 3 },
  dress({ THREE, toon, mesh, parts }) {
    const { xf, box, sph, cyl, ring, anziehen } = helfer(THREE, toon, mesh);
    const ROT = 0xf04a4a, WEISS = 0xfaf6ec, STANGE = 0xe8e0cc, OLIVE = 0x6f8a2a, PIMENT = 0xe0302a, PINK = 0xff5fa0, GLAS = 0x1a2a3a, GELB = 0xffd23a;

    // --- Sonnenschirm-Hut: 8 Segmente abwechselnd rot/weiß ---
    const hy = 0.47, rS = 0.42, hS = 0.13;
    const rotSeg = [], weissSeg = [], volants = [[], []];
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.ConeGeometry(rS, hS, 4, 1, true, i * Math.PI / 4, Math.PI / 4);
      seg.rotateY(0);
      xf(seg, 0, hy, 0);
      (i % 2 ? weissSeg : rotSeg).push(seg);
      // Volant: kleiner Bogen am Rand zwischen den Speichen
      const vo = new THREE.CylinderGeometry(rS, rS * 1.02, 0.045, 4, 1, true, i * Math.PI / 4, Math.PI / 4);
      const vp = vo.attributes.position;
      for (let k = 0; k < vp.count; k++) if (vp.getY(k) < 0) vp.setY(k, vp.getY(k) - 0.02 * Math.abs(Math.sin(Math.atan2(vp.getX(k), vp.getZ(k)) * 4 * 2)));
      vo.computeVertexNormals();
      xf(vo, 0, hy - hS / 2 - 0.022, 0);
      volants[(i + 1) % 2].push(vo);
    }
    // Unterseite (damit von unten nicht hohl)
    const unten = new THREE.ConeGeometry(rS * 0.99, hS * 0.95, 16, 1, true);
    const ui = unten.index.array; for (let i = 0; i < ui.length; i += 3) { const t = ui[i]; ui[i] = ui[i + 2]; ui[i + 2] = t; }
    unten.computeVertexNormals();
    xf(unten, 0, hy - 0.004, 0);
    // Stange, Speichen und Olive als Spitze
    const stange = [cyl(0.012, 0.012, 0.28, 8, 0, 0.36, 0)];
    stange.push(cyl(0.022, 0.022, 0.03, 10, 0, hy - hS / 2 + 0.02, 0)); // Schirmkrone
    const olive = [sph(0.045, 0, hy + hS / 2 + 0.035, 0, 0.85, 1.15, 0.85, 14, 10)];
    const piment = [sph(0.018, 0, hy + hS / 2 + 0.077, 0, 1, 0.5, 1, 10, 6)];
    // Stirnband, das den Schirm hält
    const band = [ring(0.1, 0.02, 0, 0.22, 0, Math.PI / 2, 0, 0, 1, 1, 1.15, 20, 6)];
    // Riesige Sonnenbrille
    const rahmen = [], glas = [];
    for (const s of [-1, 1]) {
      rahmen.push(ring(0.058, 0.012, s * 0.065, 0.17, -0.128, 0, s * 0.12, 0, 1, 0.85, 1, 20, 6));
      glas.push(xf(new THREE.CircleGeometry(0.056, 20), s * 0.065, 0.17, -0.126, 0, Math.PI + s * 0.12, 0, 1, 0.85, 1));
      glas.push(xf(new THREE.CircleGeometry(0.056, 20), s * 0.065, 0.17, -0.13, 0, s * 0.12, 0, 1, 0.85, 1));
      rahmen.push(box(0.012, 0.014, 0.13, s * 0.122, 0.175, -0.06));
    }
    rahmen.push(box(0.03, 0.012, 0.012, 0, 0.18, -0.135));
    // Schnurrbart für Charakter
    const bart = [sph(0.03, -0.028, 0.115, -0.122, 1.3, 0.5, 0.6), sph(0.03, 0.028, 0.115, -0.122, 1.3, 0.5, 0.6)];
    anziehen(parts.head, [
      [ROT, [...rotSeg, ...volants[0]]], [WEISS, [...weissSeg, ...volants[1], unten]], [STANGE, stange],
      [OLIVE, olive], [PIMENT, piment], [PINK, [...rahmen, ...band]], [GLAS, glas, false, { metalness: 0.6, roughness: 0.15 }],
      [0x2a1c14, bart],
    ]);

    // --- Hawaii-Blüten auf dem Hemd ---
    const blueten = [], mitten = [];
    const stellen = [[-0.1, 0.12, -0.14], [0.11, 0.05, -0.14], [0.02, 0.33, -0.12], [-0.13, 0.35, -0.11], [0.15, 0.3, -0.12]];
    for (const [x, y, z] of stellen) {
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; blueten.push(sph(0.016, x + Math.cos(a) * 0.017, y + Math.sin(a) * 0.017, z - 0.035, 1, 1, 0.4, 8, 6)); }
      mitten.push(sph(0.009, x, y, z - 0.04, 1, 1, 0.5, 8, 6));
    }
    anziehen(parts.torso, [[GELB, blueten], [ROT, mitten]]);

    // --- Aufblasbarer Schwimmring um die Hüfte (rot/weiß gestreift) ---
    const ringRot = [], ringWeiss = [];
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.TorusGeometry(0.255, 0.075, 10, 6, Math.PI / 4);
      seg.rotateZ(i * Math.PI / 4);
      xf(seg, 0, 0.0, 0, Math.PI / 2, 0, 0, 1, 1, 0.85);
      (i % 2 ? ringWeiss : ringRot).push(seg);
    }
    const ventil = [cyl(0.014, 0.014, 0.03, 8, 0.2, 0.07, -0.12)];
    // Ente-freie Deko: kleine gelbe Sonne auf dem Ring
    const sonne = [sph(0.03, -0.17, 0.05, -0.16, 1, 1, 0.5, 12, 8)];
    anziehen(parts.hips, [[ROT, ringRot], [WEISS, [...ringWeiss, ...ventil]], [GELB, sonne]]);

    // --- Badelatschen: dicke Sohle + Y-Riemen ---
    for (const ft of [parts.footL, parts.footR]) {
      const sohle = [box(0.135, 0.03, 0.3, 0, -0.085, -0.055)];
      sohle[0] = xf(new THREE.CylinderGeometry(0.075, 0.07, 0.03, 16), 0, -0.085, -0.06, 0, 0, 0, 1, 1, 2.1);
      const riemen = [box(0.12, 0.022, 0.04, 0, -0.04, -0.1), box(0.022, 0.03, 0.1, 0, -0.035, -0.14)];
      const bluete = [sph(0.022, 0, -0.02, -0.12, 1, 0.6, 1, 10, 6)];
      anziehen(ft, [[PINK, sohle], [GELB, riemen], [WEISS, bluete]]);
    }
  },
};

export const SKINS = [ravioloRotolante, lampadinoLunatico, tostapaneTurbo, ombrelloneOlivio];

// ---------- Vorschauen (Vorderansicht) ----------
export function vorschauRaviolo(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[0]); r.rotation.y = Math.PI; return r; }
export function vorschauLampadino(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[1]); r.rotation.y = Math.PI; return r; }
export function vorschauTostapane(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[2]); r.rotation.y = Math.PI; return r; }
export function vorschauOmbrellone(ctx) { const r = buildSkinnedPlayer(ctx, SKINS[3]); r.rotation.y = Math.PI; return r; }
