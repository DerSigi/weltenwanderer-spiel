// Kulissen der Lobby: zu jeder Karte ein eigener Hintergrund für die Bühne (buehne.js). Die Stadtkarten zeigen einen echten Blick
// in die Karte: Häuser und Dinge kommen aus demselben Plan wie im Spiel. Die Naturkarten sind aus den Modellen des Spiels gestellt.
// Neue Kulisse: Eintrag in KULISSEN mit der ID der Karte. Was fehlt, gilt wie im HANGAR. Farben sind lineares RGB und dürfen über 1 liegen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { stadtWelt } from '../world/extra-maps/staedte.mjs';
import { HAEUSER } from '../buildings/stadt.js';
import { STADTTEILE } from '../buildings/stadtteile.js';
import { baueAhrweiler } from '../buildings/ahrweiler.js';
import { buildCottage, buildInn, buildWell } from '../buildings/village.js';
import { buildWindmill, buildBarn } from '../buildings/farm.js';
import { buildLighthouse, buildWaterTower, buildMineEntrance, buildChapel, buildStoneWall, buildLogPile, buildCrateStack, buildShed } from '../buildings/landmarks.js';
import { buildWatchtower, buildCampfire } from '../buildings/outpost.js';
import { LAGER } from './basislager.js';
import { buildOakTree, buildPineTree, buildBirchTree, buildBush, buildRockLarge, buildRockSmall, buildGrassTuft, buildFlowers } from '../nature/nature.js';

/** Vorgabe und Ausgangszustand der Bühne.
 *  sonne = Richtung zur Sonne, licht = [Farbe, Stärke], kante = Farbe des Kantenlichts, umgebung = Stärke des Umgebungslichts, fuehrung und rueck = Anteil des Lichts von vorn und des Kantenlichts, weite = halbe Breite des Schattenbereichs (0 = Halle),
 *  himmel = [Horizont, Mitte, Zenit, Wolken im Schatten, Wolken im Licht, Schein um die Sonne, Sonnenscheibe], wolken = Deckung, sterne = Helligkeit,
 *  dunst = [Farbe, Farbe zur Sonne hin, [ab Meter, Dichte, Höchstmaß]], strahlen = Lichtschein im Dunst, unscharf = Unschärfe in der Ferne, hell = Belichtung,
 *  teilchen = Farbe der Schwebeteilchen, fall = Fallgeschwindigkeit (Schnee, Regen; 0 = schweben),
 *  boden = { surf, kachel, staerke, farbe, nass (−1 trocken … 0 Pfützen … 1 nass), rau: [von, bis], ufer: ab diesem z Wasser, wasser: Farbe, weg: [halbe Breite, Farbe], marken: Hallenboden } */
export const HANGAR = {
  sonne: [-0.33, 0.2, -1], licht: [0xff9d58, 8.5], kante: 0xffb070, umgebung: 0.7, fuehrung: 1, rueck: 1, weite: 0,
  himmel: [[.62, .34, .19], [.13, .165, .23], [.035, .055, .10], [.05, .055, .075], [1.15, .52, .24], [1.9, .95, .38], [30, 17, 8]], wolken: 0.82, sterne: 0,
  dunst: [[.062, .066, .085], [.36, .18, .085], [19, .017, .88]], strahlen: [.62, .34, .18], unscharf: 5.5, hell: 1.12, teilchen: [1.5, .95, .55], fall: 0,
  boden: { surf: 'beton', kachel: 0.32, staerke: 0.55, farbe: 0x4d4f50, nass: 0, rau: [.34, .52], marken: true },
};

const FREI = 5; // so weit um die Figuren herum steht nichts
const ctx = (saat, stufe) => ({ THREE, toon, palette, mesh, rng: makeRng(saat), saat, stufe, far: stufe > 1 });
const MODELLE = STADTTEILE;
const wiese = { surf: 'gras', kachel: 0.45, staerke: 1, farbe: 0x55632f, nass: -1, rau: [.85, .95] };
const pflaster = { surf: 'stein', kachel: 0.4, staerke: 0.7, farbe: 0x8a8274, nass: -0.02, rau: [.45, .7] };
const strasse = { surf: 'beton', kachel: 0.4, staerke: 0.6, farbe: 0x4b4b4b, nass: 0.02, rau: [.6, .8] };

/** Werkzeug für die Kulissen. Gleiche Modelle werden gesammelt und am Ende als Instanzen angelegt. */
function werkzeug(sammler) {
  const gruppe = new THREE.Group(), lager = new Map(), S = sammler(), eigene = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), k3 = new THREE.Vector3();
  const K = {
    gruppe, S, zufall: makeRng(4),
    /** Modell fn an x, z (Drehung ry, Größe k, Höhe y). stufe = Detailstufe, saat = Variante */
    stelle(fn, x, z, ry = 0, { k = 1, y = 0, stufe = z < -45 ? 2 : z < -14 ? 1 : 0, saat = 1 } = {}) {
      if (!lager.has(fn)) lager.set(fn, new Map()); const l = lager.get(fn), s = saat * 4 + stufe; if (!l.has(s)) l.set(s, { saat, stufe, orte: [], nah: -1e3 });
      const e = l.get(s); e.nah = Math.max(e.nah, z); e.orte.push(new THREE.Matrix4().compose(o.set(x, y, z), q.setFromAxisAngle(hoch, ry), k3.setScalar(k)));
    },
    /** Eigenes Teil ohne Schattenwurf (Berge, Leuchtendes) */
    netz(geo, mat, schatten = false) { const m = new THREE.Mesh(geo, mat); m.castShadow = schatten; m.receiveShadow = schatten; eigene.push(m); gruppe.add(m); return m; },
    leucht: (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); eigene.push({ material: m }); return m; },
    /** n Dinge zufällig im Feld [x0, x1, z0, z1], nie auf der Standfläche und nie dort, wo aus(x, z) wahr ist */
    streue(fn, n, [x0, x1, z0, z1], { gross = [0.8, 1.2], arten = 3, aus = null, frei = FREI, stufe } = {}) {
      for (let i = 0, v = 0; i < n && v < n * 9; v++) {
        const x = x0 + (x1 - x0) * K.zufall(), z = z0 + (z1 - z0) * K.zufall(); if (Math.hypot(x, z) < frei || aus?.(x, z)) continue;
        K.stelle(fn, x, z, K.zufall() * 6.28, { k: gross[0] + (gross[1] - gross[0]) * K.zufall(), saat: 1 + (i++ % arten), ...(stufe != null ? { stufe } : {}) });
      }
    },
    fertig() {
      S.fertig(gruppe);
      for (const [fn, l] of lager) for (const e of l.values()) {
        const g = fn(ctx(e.saat, e.stufe)); g.updateMatrixWorld(true);
        g.traverse(t => {
          if (!t.isMesh || !t.visible) return;
          if (t.material.isShaderMaterial) { for (const p of e.orte) { const f = K.netz(t.geometry, t.material); f.matrixAutoUpdate = false; f.matrix.multiplyMatrices(p, t.matrixWorld); } return; } // Flammen kennen keine Instanzen
          const im = new THREE.InstancedMesh(t.geometry, t.material, e.orte.length); eigene.push(im); im.frustumCulled = false;
          e.orte.forEach((p, i) => im.setMatrixAt(i, m4.multiplyMatrices(p, t.matrixWorld))); im.castShadow = t.castShadow && e.nah > -60 && !t.userData.nahbei; im.receiveShadow = t.receiveShadow; gruppe.add(im);
        });
      }
      return { gruppe, ...K.mit, frei() { K.mit?.ende?.(); gruppe.removeFromParent(); gruppe.traverse(t => { t.geometry?.dispose(); if (t.isInstancedMesh) t.dispose(); }); for (const e of eigene) if (e.material?.type === 'MeshBasicMaterial' || e.material?.userData?.kulisse) e.material.dispose(); } };
    },
  };
  return K;
}

/** Blick in eine Stadtkarte: ort = Standpunkt der Figur [x, z], dreh = Blickrichtung (0 = Norden, positiv nach links), y = Höhe über der Straße, aus = Kürzel, die im Bild stören, nur(o) = Auswahl. */
function ausKarte(K, id, [ox, oz], { dreh = 0, y = 0, weit = 170, aus = [], nur = () => true, wege = null, hoehe = -0.03 } = {}) {
  const plan = stadtWelt(id), c = Math.cos(dreh), s = Math.sin(dreh), hier = (x, z) => [(x - ox) * c - (z - oz) * s, (x - ox) * s + (z - oz) * c];
  for (const o of plan.objekte) {
    if (aus.includes(o.typ) || !nur(o)) continue; const [x, z] = hier(o.x, o.z), gross = !!(HAEUSER[o.typ] || o.typ === 'hochbahn' || o.x === 0 && o.z === 0), rand = gross ? 45 : 6;
    if (z > (gross ? 14 : -3) || z < -weit || Math.abs(x) > 12 - z * 0.75 + rand || !gross && Math.hypot(x, z) < FREI + 3) continue;
    K.stelle(MODELLE[o.typ], x, z, o.rot * Math.PI / 2 + dreh, { y: (o.y ?? (plan.relief ? plan.relief.hoehe(o.x, o.z) : plan.block(o.x, o.z) ? plan.ebene + 0.15 : plan.ebene)) - plan.ebene - y + hoehe, saat: 7, stufe: HAEUSER[o.typ] ? (z < -90 ? 2 : 1) : gross ? 1 : z < -30 ? 1 : 0 });
  }
  if (plan.relief) { // Karte mit Gefälle: der Hang als eigenes Netz, die Figuren stehen auf der ebenen Fläche davor
    const g = new THREE.PlaneGeometry(200, 150, 125, 94).rotateX(-Math.PI / 2).translate(0, 0, -78), P = g.attributes.position, F = new Float32Array(P.count * 3), gras = new THREE.Color(0x55632f), weg = new THREE.Color(0x7d6f58);
    for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getZ(i), x = ox + a * c + b * s, z = oz - a * s + b * c; P.setY(i, plan.relief.hoehe(x, z) - plan.ebene - y - 0.05); F.set((plan.relief.wiese(x, z) ? gras : weg).toArray(), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(F, 3)); g.computeVertexNormals(); K.netz(g, toon(0xffffff, { vertexColors: true, surf: 'gras', kachel: 0.45, staerke: 1, roughness: 0.95 }), true);
  }
  // Gehwege (höher als die Straße) oder Wege auf dem Rasen als flache Platten
  for (const b of wege ? plan.wege : y < 0.1 ? plan.bloecke : []) {
    const [x, z] = hier(b.x, b.z); if (z - Math.max(b.w, b.d) / 2 > 0 || z < -weit || Math.abs(x) < b.w / 2 + 3 && Math.abs(z) < b.d / 2 + 3) continue; // nie unter den Figuren
    K.S.t(toon(wege || 0x8f8b82, { surf: 'beton', kachel: 0.6, staerke: 0.5, farbe: 0.6, roughness: 0.88 }), new THREE.BoxGeometry(b.w, 0.15, b.d), x, wege ? -0.065 : 0.07, z, 0, dreh, 0);
  }
}

/** Bergkette: gezackter Kamm mit Tiefe, damit das Licht darauf spielt. schnee = Höhe, ab der es weiß wird */
function berge(K, z, breit, hoehe, { saat = 1, farbe = 0x5d6064, schnee = 1e3, form = null, x0 = 0, tief = 0.9 } = {}) {
  const nx = 150, nz = 26, g = new THREE.PlaneGeometry(breit, hoehe * tief * 2.4, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, h = (n) => { const s = Math.sin(n * 127.1 + saat * 311.7) * 43758.5; return s - Math.floor(s); };
  const r1 = (x) => { const i = Math.floor(x), f = x - i; return h(i) + (h(i + 1) - h(i)) * f; }, r2 = (x, y) => { const i = Math.floor(y), f = y - i; return r1(x + i * 57) * (1 - f) + r1(x + (i + 1) * 57) * f; };
  const farben = new Float32Array(p.count * 3), c = new THREE.Color(), fels = new THREE.Color(farbe), weiss = new THREE.Color(0xdfe6ec);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = 1 - Math.abs(p.getZ(i)) / (hoehe * tief * 1.2), u = x / hoehe; let y;
    const grat = (a, b) => 1 - Math.abs(2 * r2(u * a + 9, b) - 1), w = p.getZ(i) / hoehe;
    y = form ? form(x, t) : Math.max(0, t) * (0.30 + 0.45 * grat(0.9, w * 0.9) + 0.22 * grat(2.3, w * 2.2 + 4) + 0.10 * grat(5.7, w * 5 + 8)) * (0.55 + 0.6 * r1(u * 0.42 + 3)); y = y * hoehe - 1;
    p.setY(i, y); c.copy(fels).multiplyScalar(0.75 + 0.5 * r2(u * 6, w * 6 + y * 0.2)).lerp(weiss, THREE.MathUtils.smoothstep(y + (r2(u * 7, w * 7) - 0.5) * hoehe * 0.22, schnee, schnee + hoehe * 0.08)); farben.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(farben, 3)); const f = g.toNonIndexed(); g.dispose(); f.computeVertexNormals(); f.translate(x0, 0, z);
  K.netz(f, toon(0xffffff, { vertexColors: true, surf: 'fels', kachel: 0.06, staerke: 1.4, roughness: 0.95 }));
}

/** Tafelberg aus waagrechten Schichten: jede Lage etwas schmaler und anders gefärbt */
function tafelberg(K, x, z, r, h, saat = 1) {
  const n = 15, rng = makeRng(saat), wellen = [3, 5, 9, 17, 31].map((f, i) => [f, rng() * 6.28, [0.12, 0.09, 0.06, 0.035, 0.02][i]]), teile = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = i / n, halde = Math.max(0, 0.34 - t) * 1.5, stufe = 1 - t * 0.12 + halde + (rng() - 0.5) * 0.05, y0 = h * t - 0.5, dy = h / n + 0.02, unten = stufe + (t < 0.34 ? 0.1 : 0.012);
    const g = new THREE.CylinderGeometry(r * stufe, r * unten, dy, 72, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), d = Math.hypot(p.getX(k), p.getZ(k)); if (d < 0.01) continue; const w = 1 + wellen.reduce((s, [f, ph, st]) => s + Math.sin(a * f + ph + i * 0.13) * st, 0); p.setX(k, p.getX(k) * w); p.setZ(k, p.getZ(k) * w * 0.8); }
    c.setHex([0x8a5a40, 0xa3754f, 0x744835, 0xb58a60, 0x966347][Math.floor(rng() * 5)]); const f = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) f.set([c.r, c.g, c.b], k * 3);
    g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.translate(x, y0 + dy / 2, z); teile.push(g);
  }
  const g = mergeGeometries(teile).toNonIndexed(); for (const t of teile) t.dispose(); g.computeVertexNormals();
  K.netz(g, toon(0xffffff, { vertexColors: true, surf: 'fels', kachel: 0.12, staerke: 1.5, roughness: 0.95 }), true);
}

function kaktus(K, x, z, h, saat) {
  const m = toon(0x4c6038, { surf: 'rinde', kachel: 1.4, staerke: 0.9, roughness: 0.9 }), rng = makeRng(saat), r = 0.09 * h;
  const saeule = (r, h) => { const g = new THREE.CapsuleGeometry(r, h, 5, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.09 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  K.S.ort(x, 0, z, rng() * 3); K.S.t(m, saeule(r, h), 0, h / 2, 0);
  for (const s of [-1, 1]) { const y = h * (0.38 + rng() * 0.2), l = h * (0.28 + rng() * 0.18), w = r * 3.1; K.S.t(m, saeule(r * 0.62, w * 0.7), s * w * 0.55, y, 0, 0, 0, Math.PI / 2); K.S.t(m, saeule(r * 0.62, l), s * w, y + l / 2, 0); }
  K.S.ort(0, 0, 0);
}

/** Holzsteg von (x, z0) nach (x, z1) auf Pfählen */
function steg(K, x, z0, z1, breit = 1.8, y = 0.45) {
  const holz = toon(0x6b563c, { surf: 'holz', kachel: 0.8, staerke: 1 }), n = Math.round(Math.abs(z1 - z0) / 0.19), rng = makeRng(8);
  for (let i = 0; i < n; i++) K.S.t(holz, new THREE.BoxGeometry(breit + (rng() - 0.5) * 0.14, 0.045, 0.165), x + (rng() - 0.5) * 0.05, y, z0 + (z1 - z0) * (i + 0.5) / n, 0, (rng() - 0.5) * 0.03);
  for (let z = Math.max(z0, z1) - 0.4; z > Math.min(z0, z1); z -= 2.4) for (const s of [-1, 1]) { K.S.t(holz, new THREE.CylinderGeometry(0.09, 0.1, 1.5 + (rng() < 0.4 ? 0.7 : 0), 9), x + s * breit / 2, y - 0.35, z); K.S.t(holz, new THREE.BoxGeometry(0.1, 0.12, 2.5), x + s * breit * 0.4, y - 0.09, z - 1.2); }
}
/** Hütte auf Stelzen mit Schilfdach */
function pfahlhuette(K, x, z, ry, licht) {
  const holz = toon(0x5e4a34, { surf: 'holz', kachel: 0.7, staerke: 1 }), hell = toon(0x7d6748, { surf: 'holz', kachel: 0.8, staerke: 0.9 }), dach = toon(palette.thatch, { surf: 'holz', kachel: 1.6, staerke: 1.3 }), { S } = K, b = (m, w, h, d, X, Y, Z, rx = 0, r = 0, rz = 0) => S.t(m, new THREE.BoxGeometry(w, h, d), X, Y, Z, rx, r, rz);
  S.ort(x, 0, z, ry); for (const X of [-2.3, 0, 2.3]) for (const Z of [-1.8, 1.8, 3.1]) S.t(holz, new THREE.CylinderGeometry(0.1, 0.12, 2.4, 8), X, 0.6, Z);
  b(holz, 5.4, 0.14, 5.6, 0, 1.75, 0.5); for (let i = 0; i < 14; i++) { const X = -2.2 + i * 0.338; b(i % 3 ? hell : holz, 0.32, 2.3, 0.08, X, 2.95, -1.8); if (i < 3 || i > 10 || i === 6 || i === 7) b(i % 3 ? hell : holz, 0.32, 2.3, 0.08, X, 2.95, 1.7); else { b(hell, 0.32, 0.8, 0.08, X, 2.2, 1.7); b(hell, 0.32, 0.45, 0.08, X, 3.88, 1.7); } }
  for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) b(i % 3 ? hell : holz, 0.08, 2.3, 0.33, s * 2.35, 2.95, -1.6 + i * 0.35); b(dach, 5.9, 0.22, 3.1, 0, 4.75, s * 1.25, s * 0.62); b(holz, 0.09, 1, 0.09, s * 2.55, 2.3, 3.15); }
  b(holz, 5.1, 0.07, 0.07, 0, 2.75, 3.15); b(K.leucht(...licht), 4.3, 1.3, 0.03, 0, 3.1, 1.45); S.ort(0, 0, 0);
}

export const KULISSEN = {
  lager: LAGER, // Hauptmenü, keine Karte
  // Lindenau-Insel: Dorfrand am frühen Morgen, Windmühle, dahinter das Gebirge im Norden
  insel: {
    sonne: [-0.9, 0.42, 0.12], licht: [0xffcf9a, 6.5], kante: 0xffd6a0, umgebung: 0.6, fuehrung: 0.5, rueck: 0.2, weite: 36,
    himmel: [[1.52, 1.178, .836], [.684, .874, 1.14], [.19, .38, .76], [.684, .722, .836], [2.66, 1.995, 1.406], [1.6, 1, .5], [30, 20, 11]], wolken: 0.7,
    dunst: [[.30, .34, .38], [.80, .55, .32], [40, .006, .8]], strahlen: [.42, .30, .16], unscharf: 2.6, hell: 0.95, teilchen: [1.3, 1.1, .6], boden: { ...wiese, weg: [1.7, [.115, .078, .045]] },
    baue(K) {
      const weg = (x, z) => Math.abs(x - 0.4 + 1.3 * Math.sin(z * 0.11)) < 2.2;
      K.stelle(buildCottage, 9.5, -31, -0.4); K.stelle(buildInn, -15, -42, 0.5); K.stelle(buildWindmill, 1.5, -62, -0.2, { stufe: 1 }); K.stelle(buildChapel, -30, -72, 0.4, { stufe: 1 }); K.stelle(buildBarn, 27, -58, -0.5, { stufe: 1 }); K.stelle(buildWell, 3.9, -14, 0.4);
      for (let i = 0; i < 5; i++) K.stelle(buildStoneWall, -5.4 - i * 3.9, -14 - i * 0.7, -0.18, { saat: 1 + i % 2 }); K.stelle(buildLogPile, 7.4, -13.4, -0.5);
      for (const [x, z, k] of [[-10.5, -21, 0.9], [-23, -26, 1.1], [16, -22, 1], [18, -44, 1.1], [-7, -52, 1]]) K.stelle(buildOakTree, x, z, x, { k, saat: 1 + (z & 1) }); K.stelle(buildBirchTree, 6.8, -47, 1); K.stelle(buildBirchTree, -17, -30, 2);
      K.streue(buildOakTree, 60, [-95, 90, -145, -78], { aus: weg, stufe: 2 }); K.streue(buildPineTree, 50, [-110, 110, -165, -115], { stufe: 2 });
      K.streue(buildRockSmall, 14, [-13, 13, -30, -6], { aus: weg }); K.streue(buildBush, 14, [-22, 20, -40, -15], { aus: weg }); K.streue(buildFlowers, 60, [-12, 12, -22, -2], { aus: weg, frei: 3, gross: [0.6, 1] }); K.streue(buildGrassTuft, 1500, [-14, 13, -24, 2], { aus: weg, frei: 1.9, gross: [0.3, 0.6], stufe: 0 });
      berge(K, -240, 460, 58, { saat: 3, schnee: 30, x0: 10 });
    },
  },
  // Frostfjord: verschneites Ufer, Walfängerhütten, Berge auf beiden Seiten des Fjords
  fjord: {
    sonne: [0.8, 0.42, 0.3], licht: [0xffdcc0, 5], kante: 0xbcd8ff, umgebung: 0.62, fuehrung: 0.3, rueck: 0.15, weite: 36,
    himmel: [[1.19, 1.02, .986], [.51, .714, .986], [.136, .289, .578], [.476, .578, .748], [1.87, 1.462, 1.326], [1.3, .85, .6], [22, 15, 10]], wolken: 0.8,
    dunst: [[.33, .41, .50], [.72, .58, .50], [34, .008, .82]], strahlen: [.26, .26, .28], unscharf: 2.4, hell: 0.92, teilchen: [1.5, 1.6, 1.75], fall: 0.5,
    boden: { surf: 'schnee', kachel: 0.35, staerke: 0.9, farbe: 0xc2ccd6, nass: -1, rau: [.75, .95], ufer: -15, wasser: [.012, .028, .038] },
    baue(K) {
      K.stelle(buildCottage, 14, -20, -0.7, { saat: 3 }); K.stelle(buildShed, -11.5, -17, 0.6); steg(K, 1.8, -12.5, -31, 2.2); K.stelle(buildCrateStack, 5, -11.4, 0.4); K.stelle(buildLogPile, -5.6, -12, -0.3); K.stelle(buildLighthouse, -13, -74, 0.3, { stufe: 1, y: 1 });
      for (const [x, z, k] of [[-14.5, -12, 1], [-19, -19, 1.2], [18, -14, 1.1], [21, -21, 0.9], [-24, -16, 1.1]]) K.stelle(buildPineTree, x, z, x, { k, saat: 1 + (z & 1) });
      K.streue(buildRockSmall, 26, [-17, 17, -17, -6], { gross: [0.7, 1.6] }); K.streue(buildRockLarge, 6, [-26, 26, -21, -15], { gross: [0.4, 0.8], aus: (x) => Math.abs(x - 1.6) < 5 }); for (const [x, z, k] of [[-13, -74, 3.2], [-9.5, -72, 1.6], [-17, -73, 2]]) K.stelle(buildRockLarge, x, z, x, { k, y: -k * 1.4, stufe: 0 });
      berge(K, -165, 170, 54, { saat: 5, schnee: 15, x0: -112, farbe: 0x4c5358 }); berge(K, -175, 170, 60, { saat: 8, schnee: 17, x0: 112, farbe: 0x4c5358 }); berge(K, -262, 480, 58, { saat: 11, schnee: 12, farbe: 0x565f68 });
    },
  },
  // Rotfels: Trockental im Abendlicht, Tafelberge, Kakteen und die alte Mine
  mesa: {
    sonne: [-0.88, 0.36, 0.22], licht: [0xffb67e, 7], kante: 0xffa860, umgebung: 0.68, fuehrung: 0.4, rueck: 0.25, weite: 40,
    himmel: [[1.365, .676, .312], [.676, .468, .468], [.13, .169, .351], [.442, .26, .234], [2.21, .936, .364], [2, .95, .35], [34, 18, 7]], wolken: 0.75,
    dunst: [[.42, .29, .23], [.95, .52, .26], [50, .006, .75]], strahlen: [.55, .28, .12], unscharf: 2.4, hell: 0.95, teilchen: [1.6, .9, .45], boden: { surf: 'sand', kachel: 0.4, staerke: 1, farbe: 0x9a7048, nass: -1, rau: [.85, .95], weg: [1.8, [.19, .11, .062]] },
    baue(K) {
      const weg = (x, z) => Math.abs(x - 0.4 + 1.3 * Math.sin(z * 0.11)) < 2.6;
      tafelberg(K, -34, -78, 17, 27, 2); tafelberg(K, 27, -96, 22, 34, 5); tafelberg(K, 3, -170, 34, 40, 9); tafelberg(K, -88, -150, 32, 38, 12); tafelberg(K, 92, -165, 40, 36, 15); tafelberg(K, -4, -92, 5, 23, 21);
      K.stelle(buildMineEntrance, -15, -40, 0.5); K.stelle(buildWaterTower, 8.4, -31, 0.3); K.stelle(buildShed, 13.5, -17, -0.6, { saat: 2 }); K.stelle(buildCrateStack, 5.4, -10.5, -0.4);
      kaktus(K, -5.3, -9.2, 2.7, 1); kaktus(K, 6.2, -15, 3, 2); kaktus(K, -13, -13, 3.1, 3); kaktus(K, 4.2, -27, 3.8, 4); kaktus(K, -6.6, -34, 4, 5); kaktus(K, 15, -33, 4.2, 6);
      K.streue(buildRockSmall, 46, [-18, 18, -34, -5], { aus: weg, gross: [0.6, 1.8] }); K.streue(buildRockLarge, 16, [-42, 42, -62, -15], { aus: weg, gross: [0.6, 1.5] }); K.streue(buildBush, 9, [-16, 16, -30, -8], { aus: weg, gross: [0.4, 0.7] });
    },
  },
  // Mangrovendelta: Steg ins stille Wasser, Pfahlhütten, Bäume im Morgennebel
  delta: {
    sonne: [0.85, 0.42, 0.1], licht: [0xffe0a8, 5.5], kante: 0xf2ffd0, umgebung: 0.85, fuehrung: 0.45, rueck: 0.3, weite: 34,
    himmel: [[1.036, .98, .7], [.56, .728, .7], [.182, .35, .434], [.476, .56, .532], [1.68, 1.47, .952], [1.4, 1.1, .6], [22, 17, 10]], wolken: 0.7,
    dunst: [[.33, .41, .36], [.84, .72, .44], [16, .015, .88]], strahlen: [.46, .42, .24], unscharf: 2.6, hell: 0.95, teilchen: [1.3, 1.4, .6],
    boden: { surf: 'erde', kachel: 0.45, staerke: 1, farbe: 0x6f6446, nass: -0.14, rau: [.8, .95], ufer: -6.5, wasser: [.016, .030, .020] },
    baue(K) {
      steg(K, 1.7, -5.4, -26, 1.9); pfahlhuette(K, 7.4, -19, -0.5, [2.6, 1.5, .6]); pfahlhuette(K, -11.5, -31, 0.5, [2.6, 1.5, .6]); pfahlhuette(K, 13, -45, -0.3, [2.2, 1.3, .5]);
      for (const [x, z, k] of [[-7.6, -13, .8], [-13, -17, 1], [12.8, -12.5, .95], [-4.6, -27, .9], [16.5, -25, 1.1], [-19, -26, 1.1]]) wurzelbaum(K, x, z, k);
      K.streue(buildOakTree, 46, [-70, 70, -120, -48], { stufe: 2, aus: (x) => Math.abs(x + 1) < 6 }); K.streue(buildBush, 12, [-16, 16, -10, -5], { frei: 7, gross: [0.5, 0.9], aus: (x) => Math.abs(x) < 5.5 }); K.streue(buildGrassTuft, 300, [-13, 13, -10, -3], { frei: 4.6, gross: [0.7, 1.4], stufe: 0, aus: (x, z) => Math.abs(x - 0.6) < 3.2 + 1.4 * Math.sin(z * 2) }); K.streue(buildGrassTuft, 420, [-12, 12, -5, 2], { frei: 2.4, gross: [0.25, 0.5], stufe: 0 }); K.streue(buildRockSmall, 12, [-12, 12, -9, -4]); K.stelle(buildCrateStack, 4.6, -6.2, 0.5);
      berge(K, -215, 460, 26, { saat: 6, farbe: 0x37472c });
    },
  },
  // Eisenhafen: Straßenschlucht zwischen den Hochhäusern, spätes Licht am Ende der Straße
  stadt: {
    sonne: [-0.03, 0.26, -1], licht: [0xffb880, 2], kante: 0xffc080, umgebung: 0.9, fuehrung: 0.6, rueck: 0.35, weite: 40,
    himmel: [[1.0, .62, .36], [.40, .42, .50], [.10, .16, .28], [.24, .24, .28], [1.5, .82, .42], [1.8, 1.0, .5], [30, 18, 9]], wolken: 0.8,
    dunst: [[.20, .20, .24], [.80, .46, .24], [45, .007, .88]], strahlen: [.24, .15, .085], unscharf: 2.2, hell: 1.05, boden: { ...strasse, nass: -0.03 },
    baue(K) { ausKarte(K, 'stadt', [1.2, 556], { weit: 260 }); },
  },
  // Ahrweiler: Marktplatz mit St. Laurentius im Abendlicht
  ahrweiler: {
    sonne: [-0.75, 0.45, 0.3], licht: [0xffdcae, 4.6], kante: 0xffd6a0, umgebung: 0.8, fuehrung: 0.4, rueck: 0.2, weite: 55,
    himmel: [[1.2, .98, .72], [.55, .70, 1.0], [.18, .36, .72], [.40, .42, .46], [2.2, 1.7, 1.1], [1.2, .9, .6], [24, 18, 10]], wolken: 0.7,
    dunst: [[.34, .38, .46], [.80, .62, .42], [38, .007, .85]], strahlen: [.07, .05, .035], unscharf: 1.8, hell: 0.95, boden: { ...pflaster },
    baue(K) {
      const O = [-90, 46], plan = stadtWelt('ahrweiler'), g = new THREE.Group();
      baueAhrweiler(g, plan, { ctxFor: (saat) => ctx(saat, 0), nur: (x, z) => z < O[1] - 8 && z > O[1] - 130 && Math.abs(x - O[0]) < 30 + (O[1] - z) * 0.8 });
      g.position.set(-O[0], -plan.ebene, -O[1]); K.gruppe.add(g);
    },
  },
  // Speicherviertel: Backsteinhäuser mit Feuerleitern nach dem Regen
  viertel: {
    sonne: [-0.8, 0.5, -0.35], licht: [0xdfe6f0, 3.6], kante: 0xd8e4f4, umgebung: 1.5, fuehrung: 0.6, rueck: 0.25, weite: 36,
    himmel: [[.50, .53, .57], [.36, .40, .46], [.22, .26, .32], [.24, .26, .30], [.72, .74, .78], [.5, .5, .5], [0, 0, 0]], wolken: 0.9,
    dunst: [[.28, .31, .35], [.40, .42, .45], [26, .009, .8]], strahlen: [.16, .18, .20], unscharf: 2.2, hell: 1.05, teilchen: [.7, .8, .95], fall: 3.4, boden: { ...strasse, nass: 0.07 },
    baue(K) { ausKarte(K, 'viertel', [2, 66], { weit: 110 }); },
  },
  // Weißes Haus: Südrasen mit Brunnen am klaren Vormittag
  weisseshaus: {
    sonne: [-0.7, 0.75, 0.55], licht: [0xfff0d8, 5.5], kante: 0xffffff, umgebung: 0.5, fuehrung: 0.25, rueck: 0.12, weite: 50,
    himmel: [[1.054, 1.224, 1.428], [.408, .714, 1.224], [.119, .323, .782], [1.054, 1.156, 1.292], [2.21, 2.125, 2.04], [.6, .6, .6], [0, 0, 0]], wolken: 0.75,
    dunst: [[.46, .56, .68], [.6, .66, .72], [60, .0045, .7]], strahlen: [.05, .05, .05], unscharf: 1.8, hell: 0.85, teilchen: [.5, .5, .4], boden: { ...wiese, farbe: 0x4d6a2c },
    baue(K) { ausKarte(K, 'weisseshaus', [15, 62], { y: 0.15, aus: ['heckehoch', 'stellung', 'betonwand'], wege: 0xa59b86 }); K.streue(buildGrassTuft, 1500, [-14, 13, -17, 2], { frei: 1.5, gross: [0.12, 0.24], stufe: 0 }); },
  },
  // Notenbank: Platz an der Wall Street, die Sonne steht zwischen den Türmen
  bank: {
    sonne: [0.8, 0.55, 0.35], licht: [0xffe8cc, 5.5], kante: 0xffe0b4, umgebung: 0.58, fuehrung: 0.35, rueck: 0.15, weite: 55,
    himmel: [[1.462, 1.258, .986], [.748, .884, 1.054], [.238, .408, .68], [.612, .646, .714], [2.55, 2.04, 1.445], [1.5, 1.1, .7], [28, 21, 13]], wolken: 0.7,
    dunst: [[.36, .37, .40], [.86, .66, .42], [34, .008, .85]], strahlen: [.03, .03, .025], unscharf: 1.8, hell: 0.92, boden: { ...strasse, farbe: 0x6b6862, nass: 0.02 },
    baue(K) { ausKarte(K, 'bank', [-3, 78], { aus: ['bus', 'transporter', 'betonwand'], nur: (o) => o.z < 60 }); },
  },
  // Alcatraz: Gefängnis bei Nacht, Mond über der Bucht, Suchscheinwerfer im Dunst
  alcatraz: {
    sonne: [-0.42, 0.42, -0.9], licht: [0xa9c4ff, 3.4], kante: 0x9fc0ff, umgebung: 1.2, fuehrung: 0.5, rueck: 0.4, weite: 50,
    himmel: [[.10, .14, .20], [.035, .060, .11], [.008, .016, .04], [.03, .04, .06], [.24, .30, .42], [.16, .21, .32], [7, 8, 10]], wolken: 0.7, sterne: 0.9,
    dunst: [[.055, .080, .115], [.13, .17, .24], [20, .012, .85]], strahlen: [.20, .27, .42], unscharf: 2.2, hell: 1.5, teilchen: [.5, .65, .9], boden: { ...strasse, nass: 0.04 },
    baue(K) { ausKarte(K, 'alcatraz', [-16, 62], { dreh: -0.42, aus: ['leuchtturm', 'transporter'] }); K.stelle(buildLighthouse, 9, -58, 0, { stufe: 1 }); K.stelle(buildWatchtower, -9, -36, 0.3, { stufe: 0 });
      strahl(K, [9, 13.5, -58], [-60, 24, -46], [.30, .34, .40]); strahl(K, [-9, 8, -36], [16, 0, -24], [.30, .34, .42]); },
  },
  // Louvre: Ehrenhof mit der Glaspyramide zur blauen Stunde
  louvre: {
    sonne: [0.7, 0.2, -0.8], licht: [0xff9a80, 3.2], kante: 0xffb48a, umgebung: 0.9, fuehrung: 0.5, rueck: 0.35, weite: 44,
    himmel: [[.66, .38, .36], [.17, .21, .40], [.028, .055, .16], [.09, .10, .18], [.92, .46, .40], [1.0, .5, .4], [0, 0, 0]], wolken: 0.8, sterne: 0.25,
    dunst: [[.12, .13, .21], [.36, .22, .22], [30, .008, .8]], strahlen: [.24, .16, .15], unscharf: 2, hell: 1.35, teilchen: [1.0, .7, .5], boden: pflaster,
    baue(K) { ausKarte(K, 'louvre', [3, 24], { y: 4.85 });
      // Licht unter der Pyramide und in den Sälen
      const Z = -24, glut = K.leucht(1.0, .56, .26), p = new THREE.ConeGeometry(11.2, 8.3, 4, 1, true).rotateY(Math.PI / 4).toNonIndexed().translate(-3, 4.5, Z), schein = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying float h; void main(){ gl_FragColor=vec4(vec3(1.0,.60,.28)*(.05+.42*pow(1.0-h,1.7)),1.0); }' });
      schein.userData.kulisse = true; K.netz(p, schein); K.S.t(glut, new THREE.BoxGeometry(9.6, 0.05, 7.6), -3, 0.02, Z - 1);
      for (const y of [1.9, 6.8]) { K.S.t(glut, new THREE.BoxGeometry(40, 2.9, 0.05), -3, y, Z - 12.9); for (const s of [-1, 1]) K.S.t(glut, new THREE.BoxGeometry(0.05, 2.9, 34), -3 + s * 23, y, Z + 6); } },
  },
  // Oktoberfest: Abendsonne über der Budengasse, Festzelt und Riesenrad im Hintergrund
  wiesn: {
    sonne: [-0.7, 0.4, 0.45], licht: [0xffd2a0, 5], kante: 0xffc890, umgebung: 0.7, fuehrung: 0.4, rueck: 0.25, weite: 50,
    himmel: [[1.3, .9, .66], [.56, .62, .82], [.14, .25, .55], [.4, .4, .48], [2.4, 1.7, 1.1], [1.4, .9, .55], [26, 17, 9]], wolken: 0.8,
    dunst: [[.32, .3, .34], [.8, .55, .34], [34, .008, .8]], strahlen: [.05, .04, .025], unscharf: 1.9, hell: 1, teilchen: [1, .8, .5], boden: pflaster,
    baue(K) { ausKarte(K, 'wiesn', [6, 52], { aus: ['transporter', 'stellung', 'seecontainer'], nur: (o) => o.z < 45 }); },
  },
  // Reichstag: Morgenlicht auf dem Platz vor dem Portikus
  reichstag: {
    sonne: [0.75, 0.45, 0.5], licht: [0xffe6c8, 5.2], kante: 0xffe0b8, umgebung: 0.65, fuehrung: 0.35, rueck: 0.2, weite: 55,
    himmel: [[1.3, 1.15, .95], [.7, .84, 1.05], [.22, .4, .7], [.55, .6, .68], [2.3, 1.9, 1.4], [1.4, 1.05, .7], [26, 20, 13]], wolken: 0.7,
    dunst: [[.4, .44, .52], [.72, .66, .56], [40, .006, .8]], strahlen: [.03, .03, .025], unscharf: 1.8, hell: 0.92, boden: pflaster,
    baue(K) { ausKarte(K, 'reichstag', [6, 58], { aus: ['bus', 'transporter', 'betonwand', 'stellung'], nur: (o) => o.z < 45 }); },
  },
  // Grand Central: die Fassade zur 42. Straße am Abend
  grandcentral: {
    sonne: [-0.6, 0.3, 0.55], licht: [0xffc48c, 4.8], kante: 0xffb884, umgebung: 0.75, fuehrung: 0.45, rueck: 0.3, weite: 52,
    himmel: [[.9, .62, .5], [.34, .42, .66], [.07, .14, .36], [.24, .25, .34], [1.8, 1.2, .8], [1.2, .75, .5], [18, 11, 6]], wolken: 0.7, sterne: 0.15,
    dunst: [[.2, .2, .28], [.55, .38, .28], [34, .008, .8]], strahlen: [.12, .09, .06], unscharf: 1.9, hell: 1.15, teilchen: [1, .75, .5], boden: strasse,
    baue(K) { ausKarte(K, 'grandcentral', [6, 46], { aus: ['bus', 'transporter', 'betonwand', 'stellung', 'wrack'], nur: (o) => o.z < 30 }); },
  },
  // Luxor: tiefe Wüstensonne auf Obelisken und Pylonen
  luxor: {
    sonne: [0.8, 0.28, 0.45], licht: [0xffc070, 5.6], kante: 0xffb060, umgebung: 0.7, fuehrung: 0.4, rueck: 0.25, weite: 55,
    himmel: [[1.5, 1.0, .55], [.62, .58, .68], [.14, .24, .5], [.52, .42, .34], [2.7, 1.7, .9], [1.7, 1.0, .5], [30, 18, 7]], wolken: 0.25,
    dunst: [[.5, .38, .26], [1.0, .66, .34], [36, .009, .8]], strahlen: [.07, .045, .02], unscharf: 1.9, hell: 1, teilchen: [1, .75, .4], boden: { ...pflaster, farbe: 0xb89a62, nass: -1 },
    baue(K) { ausKarte(K, 'luxor', [3, 60], { aus: ['stellung', 'sandsack', 'mauer'], nur: (o) => o.z < 50 }); },
  },
  // Burg Himeji: rosa Morgenhimmel, Kirschblüten vor dem weißen Turm
  calvarienberg: { // aus dem Tal die Klostertreppe hinauf
    sonne: [0.7, 0.42, 0.45], licht: [0xffdcae, 4.6], kante: 0xffd6a0, umgebung: 0.85, fuehrung: 0.4, rueck: 0.25, weite: 60,
    himmel: [[1.2, .98, .74], [.55, .70, 1.0], [.18, .36, .72], [.42, .44, .48], [2.2, 1.7, 1.1], [1.2, .9, .6], [24, 18, 10]], wolken: 0.65,
    dunst: [[.38, .42, .46], [.80, .64, .44], [45, .006, .8]], strahlen: [.06, .045, .03], unscharf: 1.6, hell: 0.95, teilchen: [1, .9, .6], boden: wiese,
    baue(K) { ausKarte(K, 'calvarienberg', [7, -79], { dreh: Math.PI, y: 0.2, aus: ['kistenstapel', 'fass', 'karren', 'busch', 'stellung', 'transporter', 'klostermauer'] }); },
  },
  himeji: {
    sonne: [-0.75, 0.32, 0.5], licht: [0xffd6c8, 4.8], kante: 0xffc4d0, umgebung: 0.75, fuehrung: 0.4, rueck: 0.25, weite: 50,
    himmel: [[1.2, .85, .82], [.66, .62, .84], [.2, .3, .6], [.45, .42, .5], [2.2, 1.6, 1.3], [1.4, .9, .8], [22, 15, 12]], wolken: 0.7,
    dunst: [[.4, .36, .44], [.82, .62, .6], [34, .009, .8]], strahlen: [.05, .035, .035], unscharf: 1.9, hell: 1, teilchen: [1, .7, .8], boden: pflaster,
    baue(K) { ausKarte(K, 'himeji', [4, 50], { aus: ['stellung', 'sandsack', 'betonwand', 'burgmauer'], nur: (o) => o.z < 40 }); },
  },
};

/** Scheinwerferkegel von a nach b, läuft nach außen aus */
function strahl(K, a, b, [r, g, bl], weit = 0.055) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), geo = new THREE.CylinderGeometry(l * weit, 0.12, l, 28, 1, true).translate(0, l / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: new THREE.Vector3(r, g, bl) } }, vertexShader: 'varying float t; varying vec3 n,v; void main(){ t=uv.y; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.0); v=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float t; varying vec3 n,v; uniform vec3 f; void main(){ gl_FragColor=vec4(f*pow(abs(dot(normalize(n),normalize(v))),2.0)*pow(1.0-t,1.6),1.0); }' });
  m.userData.kulisse = true; const k = K.netz(geo, m); k.position.copy(A); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); K.netz(new THREE.SphereGeometry(0.3, 14, 10).translate(...a), K.leucht(r * 30, g * 30, bl * 30));
}
/** Baum auf Stelzwurzeln im Wasser */
function wurzelbaum(K, x, z, k) {
  K.stelle(buildOakTree, x, z, x * 3, { k, y: 1.1 * k, saat: 1 + (Math.round(z) & 1), stufe: z < -20 ? 1 : 0 }); const m = toon(0x54483a, { surf: 'rinde', kachel: 0.9, staerke: 1.2 }), rng = makeRng(Math.round(x * 7 + 99));
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + rng() * 0.4, r = (1.2 + rng() * 1.1) * k, h = (1.3 + rng() * 0.7) * k, kurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, h, z), new THREE.Vector3(x + Math.cos(a) * r * 0.8, h * 0.95, z + Math.sin(a) * r * 0.8), new THREE.Vector3(x + Math.cos(a) * r, -0.3, z + Math.sin(a) * r)); K.S.t(m, new THREE.TubeGeometry(kurve, 9, 0.055 * k, 6)); }
}

/** Kulisse einer Karte bauen: { gruppe, frei() }. sammler = Werkzeug aus buehne.js, das Einzelteile je Material zusammenführt */
export function baueKulisse(id, sammler) { const K = werkzeug(sammler); KULISSEN[id].baue(K); return K.fertig(); }
