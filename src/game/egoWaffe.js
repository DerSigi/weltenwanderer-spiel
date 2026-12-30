// Ego-Ansicht: Waffe und Hände vor der Kamera. Haltung, Zielen über das Visier, Federn für Rückstoß und Nachziehen,
// Schritt, Sprint, Landung, Waffenwechsel und Nachladen. Hängt an der Kamera und wird mit der Welt gezeichnet.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { LICHT } from '../render/himmel.js';
import { weaponModel } from './weapons.js';
import { weaponOffsets } from './aim.js';
import { schluessel } from './aufsaetze.js';
import { ReloadAnimator, waffenteile, spur } from './reloadAnim.js';
import { Ansehen, ansehenVon, ansehenTon, ansehenTeilchen } from './ansehen.js';
import { Feder, Hueftschuss } from './hueftschuss.js';
import { klingenLicht } from '../weapons/messer.js';
import { createDrache } from './drache.js';
import { createFlasche } from './austrinken.js';
import { createSzene } from './satzSzenen.js';
import { hautWerte, hautZeit, hautWelt } from '../weapons/haut.js';
import { zierTeile, stelle } from '../weapons/zierrat.js';
import { LANG } from '../weapons/saetze.js';
import { Hand, haltung, mischeHaltung, richtung, greife, zeige, handKapseln, handschuhMaterial, aermelMaterial } from './haende.js';

const { max, min, sin, cos, abs, exp, PI } = Math;
const klemm = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sanft = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };

// ---------- Material: der eigene Körper soll die Waffe nicht verschatten ----------
const SCHUB = 'vec4(uSonneR*1.2,0.0)'; // die Sonne steht je Karte anders: Richtung kommt als Uniform (LICHT)
const kopien = new WeakMap();
/** Kopie eines Materials, deren Schattenabfrage 1,2 m zur Sonne verschoben ist. */
export function egoMaterial(mat, { okklusion = false } = {}) {
  if (Array.isArray(mat)) return mat.map(m => egoMaterial(m)); if (!mat.isMeshStandardMaterial && !mat.isMeshPhongMaterial && !mat.isMeshLambertMaterial) return mat;
  if (kopien.has(mat)) return kopien.get(mat);
  const m = mat.clone(), schluessel = mat.customProgramCacheKey();
  m.customProgramCacheKey = () => 'ego' + okklusion + schluessel;
  m.onBeforeCompile = (sh, r) => {
    mat.onBeforeCompile.call(m, sh, r); sh.uniforms.uSonneR = LICHT.uSonneR;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSonneR;').replace('#include <shadowmap_vertex>', `
      #ifdef USE_SHADOWMAP
        worldPosition+=${SCHUB};
      #endif
      #include <shadowmap_vertex>
      #ifdef USE_SHADOWMAP
        worldPosition-=${SCHUB};
      #endif`);
    if (okklusion) sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat okk=smoothstep(.1,.8,vColor.r); reflectedLight.directSpecular*=okk; reflectedLight.indirectSpecular*=okk; reflectedLight.indirectDiffuse*=mix(.4,1.0,okk);');
  };
  kopien.set(mat, m); return m;
}

// Rückstoß je Klangart: zurück (m/s), hoch, seitlich, Rollen (rad/s)
const STOSS = { pistol: [1.0, 4.6, 0.9, 1.6], revolver: [1.5, 7.5, 1.2, 2.4], shotgun: [2.1, 5.2, 1.2, 2.2], smg: [0.75, 1.5, 0.7, 1.2], rifle: [1.05, 1.7, 0.8, 1.4], lmg: [0.95, 1.3, 0.8, 1.3], sniper: [2.3, 5.0, 1.0, 2.0], energy: [0.5, 0.9, 0.4, 0.6] };

// ---------- Griffpunkte aus dem Modell bestimmen ----------
function netz(teile, inv) { // Dreiecke mehrerer Meshes im Raum der Waffe
  const pos = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const o of teile) { m.multiplyMatrices(inv, o.matrixWorld); const q = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : q.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, ix ? ix.getX(i) : i).applyMatrix4(m); pos.push(v.x, v.y, v.z); } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingBox(); const roh = g.attributes.position.array.slice(); return { roh, bvh: new MeshBVH(g), box: g.boundingBox };
}
const F = (...w) => { const a = new Float32Array(20); w.forEach((f, i) => a.set(f, i * 4)); return a; };
const OFFEN = F([0.02, 0.15, 0.25, 0.15], [0, 0.15, 0.25, 0.15], [-0.02, 0.15, 0.25, 0.15], [-0.06, 0.15, 0.25, 0.15], [0, 0.05, 0.1, 0.1]);
const ZANGE = F([0.0, 0.55, 0.75, 0.3], [0, 0.62, 0.8, 0.35], [-0.02, 0.75, 0.9, 0.4], [-0.05, 0.85, 1.0, 0.5], [0, 0.45, 0.35, 0.4]);
const ABZUG = [0.0, 0.42, 0.62, 0.3], GESTRECKT = [0.02, 0.1, 0.12, 0.08];

function analysiere(modell, def) {
  modell.updateMatrixWorld(true); const inv = modell.matrixWorld.clone().invert(), T = waffenteile(modell), u = modell.userData;
  const gruppen = { rest: [] }; modell.traverse(o => { if (!o.isMesh) return; let p = o, n = null; while (p && p !== modell) { if (T[p.name]?.o === p) n = n || p.name; p = p.parent; } (gruppen[n || 'rest'] ||= []).push(o); });
  const ohneMag = netz(Object.entries(gruppen).filter(([n]) => n !== 'magazin').flatMap(([, l]) => l), inv), teil = {}; for (const n in gruppen) if (n !== 'rest') teil[n] = netz(gruppen[n], inv);
  const alles = teil.magazin ? netz(Object.values(gruppen).flat(), inv) : ohneMag;
  const ziel = {}, strahl = new THREE.Ray(), treffer = (n, x, y, z, dx, dy, dz) => { strahl.origin.set(x, y, z); strahl.direction.set(dx, dy, dz); return n.bvh.raycastFirst(strahl, THREE.DoubleSide)?.point ?? null; };
  const abstand = (n, kap) => (p) => { ziel.distance = undefined; const r = n?.bvh.closestPointToPoint(p, ziel, 0, 0.06); let d = r ? r.distance : 0.06; if (kap) for (let i = 0; i < kap.length; i += 4) d = min(d, Math.hypot(p.x - kap[i], p.y - kap[i + 1], p.z - kap[i + 2]) - kap[i + 3]); return d; };
  const Z = {}; // Griffziele: { h: Haltung, teil: Untergruppe, die die Hand mitnimmt }
  const lege = (h, q, mitte, w) => { h.quat.copy(q); h.w.set(w); h.pos.fromArray(mitte).sub(new THREE.Vector3(0, 0, -0.055).applyQuaternion(q)); return h; };

  // Rechte Hand: Griff vermessen (Tiefe bei zwei Höhen → Neigung)
  const tiefe = (y) => { let best = null, von = null, voll = -1; for (let z = -0.07; z <= 0.1; z += 0.003) { const da = treffer(alles, 0.3, y, z, -1, 0, 0); if (da && von == null) von = z; if (von != null && (!da || z > 0.097)) { const l = [von, z]; const m = abs((von + z) / 2 - 0.02); if (z - von > 0.012 && m < 0.055 && (!best || m < voll)) { best = l; voll = m; } von = null; } } return best; };
  const t1 = tiefe(-0.04), t2 = tiefe(-0.075), vorne = t1 ? t1[0] : -0.005, hinten = t1 ? t1[1] : 0.045, neig = klemm(t1 && t2 ? ((t2[0] + t2[1]) - (t1[0] + t1[1])) / 2 / 0.035 : 0.25, -0.1, 0.5);
  const g = haltung(), qR = richtung([0.36, -neig * 0.55 - 0.02, -0.93], [-0.93, 0.05, -0.36]);
  const kn = min(vorne + 0.012, 0.012); g.quat.copy(qR); g.w.set(F([0.06, 0.1, 0.1, 0.1], [0, 0.35, 0.3, 0.15], [-0.03, 0.35, 0.3, 0.15], [-0.07, 0.35, 0.3, 0.15], [-0.12, 0.25, 0.2, 0.15]));
  // Mittelfinger-Grundgelenk knapp unter dem Abzugsbügel, seitlich rechts vorn am Griff
  g.pos.set(0.036, -0.036, kn).sub(new THREE.Vector3(-0.0095, 0.003, -0.0955).applyQuaternion(qR));
  greife(g, 1, abstand(ohneMag), { finger: [1, 2, 3], heran: 0.035 });
  // Abzug suchen: erste schmale Stelle vor dem Griff
  let ab = null; for (const y of [-0.022, -0.028, -0.016, -0.034]) { let leer = false; for (let z = vorne; z > -0.09 && ab == null; z -= 0.0015) { const da = treffer(alles, 0.3, y, z, -1, 0, 0), schmal = da && da.x < 0.012; if (!da) leer = true; else if (leer && schmal) { ab = [0, y, z - 0.004]; break; } else if (leer) break; } if (ab) break; }
  const T0 = u.abzug || ab || [0, -0.024, vorne - 0.03]; zeige(g, 1, 0, new THREE.Vector3(0.001, T0[1], T0[2] - 0.006), ABZUG);
  Z.griff = { h: g, teil: null }; Z.abzug = T0; const gerade = haltung(); mischeHaltung(gerade, g, g, 0); gerade.w.set(GESTRECKT, 0); zeige(gerade, 1, 0, new THREE.Vector3(0.022, 0.004, T0[2] - 0.05), GESTRECKT); Z.gerade = { h: gerade, teil: null };

  // Linke Hand am Vorderschaft oder um die rechte Hand
  const v = haltung(); let vornTeil = null;
  if (u.hand2 === 'pistole') {
    const q = richtung([0.52, -0.42, -0.74], [0.8, 0.1, 0.5]);
    lege(v, q, [-0.05, -0.062, kn + 0.002], F([0.03, 0.45, 0.35, 0.15], [0, 0.45, 0.35, 0.15], [-0.03, 0.45, 0.35, 0.15], [-0.06, 0.45, 0.35, 0.15], [0.1, 0.0, 0.05, 0.05]));
    greife(v, -1, abstand(ohneMag, handKapseln(g, 1)), { heran: 0.05, weg: [1, 0, -0.15] });
  } else {
    const h = u.hand || [0, 0.01, max(ohneMag.box.min.z * 0.55, -0.42)];
    const unten = treffer(alles, 0, -0.5, h[2], 0, 1, 0)?.y ?? h[1] - 0.025, q = richtung([0.46, 0.20, -0.86], [0.55, 0.83, 0.05]);
    lege(v, q, [-0.016, min(unten, h[1]) - 0.02, h[2] + 0.005], F([0.03, 0.3, 0.3, 0.15], [0, 0.3, 0.3, 0.15], [-0.03, 0.3, 0.3, 0.15], [-0.07, 0.3, 0.3, 0.15], [0.15, 0.0, 0.05, 0.05]));
    greife(v, -1, abstand(alles), { heran: 0.03 });
    for (const n of ['pumpe', 'laeufe']) if (teil[n] && h[2] > teil[n].box.min.z - 0.01 && h[2] < teil[n].box.max.z + 0.01) vornTeil = n;
  }
  Z.vorn = { h: v, teil: vornTeil };

  // Magazin
  const ohne = { mag: [0, -0.08, -0.1], pistol: [0, -0.05, 0.012], box: [0.02, -0.07, -0.13], cell: [0, -0.06, -0.12], bolt: [0, -0.045, -0.09] }[def.rl];
  if (teil.magazin || ohne) {
    const b = teil.magazin?.box ?? new THREE.Box3(new THREE.Vector3(ohne[0] - 0.014, ohne[1] - 0.075, ohne[2] - 0.028), new THREE.Vector3(ohne[0] + 0.014, ohne[1] + 0.075, ohne[2] + 0.028)), m = haltung(), c = b.getCenter(new THREE.Vector3());
    const seitlich = (def.rl === 'mag' || def.rl === 'cell') && b.max.y - b.min.y > 0.07;
    const start = F([0.02, 0.35, 0.3, 0.15], [0, 0.35, 0.3, 0.15], [-0.02, 0.35, 0.3, 0.15], [-0.05, 0.35, 0.3, 0.15], [0.1, 0.05, 0.1, 0.1]);
    if (seitlich) lege(m, richtung([0.42, 0.30, -0.86], [0.88, 0.05, 0.46]), [b.min.x - 0.03, b.min.y + 0.035, c.z + 0.012], start);
    else lege(m, richtung([0.62, 0.22, -0.75], [0.12, 0.98, 0.15]), [c.x - 0.004, b.min.y - 0.03, c.z + 0.01], start);
    greife(m, -1, abstand(teil.magazin), { heran: 0.035 }); Z.magazin = { h: m, teil: 'magazin' };
  } else Z.magazin = Z.vorn;

  // Durchladen: linke Hand von oben über den Schlitten bzw. an den Ladehebel
  const oben = haltung(), sb = teil.schlitten?.box ?? ohneMag.box;
  lege(oben, richtung([0.86, -0.12, -0.42], [0.1, -0.98, 0.1]), [-0.012, sb.max.y + 0.03, min(sb.max.z, 0.05) - 0.035], F([0.03, 0.3, 0.3, 0.2], [0, 0.3, 0.3, 0.2], [-0.03, 0.3, 0.3, 0.2], [-0.06, 0.3, 0.3, 0.2], [0.1, 0, 0.1, 0.1]));
  greife(oben, -1, abstand(ohneMag), { heran: 0.04 }); Z.schlitten = { h: oben, teil: 'schlitten' };
  const griffTeil = teil.ladehebel ? 'ladehebel' : 'verschluss', vb = teil[griffTeil]?.box, rechts = vb ? vb.max.x > -vb.min.x - 0.004 : true, vp = vb ? new THREE.Vector3(rechts ? vb.max.x : vb.min.x, (vb.min.y + vb.max.y) / 2, (vb.min.z + vb.max.z) / 2) : new THREE.Vector3(0, 0.05, 0.02);
  if (vb) { // Griffstück = seitlich am weitesten ausladende Stelle
    const q = teil[griffTeil].roh, m = new THREE.Vector3(), rand = abs(vp.x) - 0.003; let n = 0; for (let i = 0; i < q.length; i += 3) if (q[i] * (rechts ? 1 : -1) > rand) { m.x += q[i]; m.y += q[i + 1]; m.z += q[i + 2]; n++; } if (n) vp.copy(m.divideScalar(n));
  }
  const zange = (seite, q) => { const h = haltung(); h.quat.copy(q); h.w.set(ZANGE); return h; }, spitze = (h, x, y, z) => { h.pos.copy(vp).sub(new THREE.Vector3(x, y, z).applyQuaternion(h.quat)); return h; };
  Z.verschluss = { h: spitze(zange(-1, richtung(rechts ? [0.78, -0.30, -0.55] : [0.45, -0.05, -0.89], rechts ? [-0.1, -0.95, 0.3] : [0.75, -0.65, 0.1])), 0.03, -0.036, -0.125), teil: griffTeil, punkt: vp };
  Z.verschlussR = { h: spitze(zange(1, richtung([-0.35, -0.05, -0.93], [-0.75, -0.65, 0])), -0.03, -0.036, -0.125), teil: griffTeil, punkt: vp };
  if (teil.deckel) { const b = teil.deckel.box, h = haltung(); lege(h, richtung([0.75, -0.15, -0.6], [0.1, -0.98, 0.1]), [-0.01, b.max.y + 0.03, b.max.z - 0.03], OFFEN); greife(h, -1, abstand(teil.deckel), { heran: 0.04 }); Z.deckel = { h, teil: 'deckel' }; }
  else { const h = haltung(); lege(h, richtung([0.75, -0.15, -0.6], [0.1, -0.98, 0.1]), [-0.01, ohneMag.box.max.y, -0.08], OFFEN); greife(h, -1, abstand(ohneMag), { heran: 0.08 }); Z.deckel = { h, teil: null }; }
  if (teil.trommel) { const b = teil.trommel.box, h = haltung(), c = b.getCenter(new THREE.Vector3()); lege(h, richtung([0.5, 0.25, -0.83], [0.75, 0.62, 0.1]), [b.min.x - 0.028, b.min.y - 0.02, c.z + 0.02], OFFEN); greife(h, -1, abstand(teil.trommel), { heran: 0.03 }); Z.trommel = { h, teil: 'trommel' }; } else Z.trommel = Z.vorn;
  // Einzelne Patronen: Ladeöffnung
  const port = new THREE.Vector3(0, -0.03, -0.1);
  if (def.rl === 'shell') { const p = u.lade ? null : treffer(ohneMag, 0, -0.4, -0.1, 0, 1, 0); if (u.lade) port.fromArray(u.lade); else if (p) port.set(0, p.y + 0.004, -0.1); }
  else if (teil.trommel) { const b = teil.trommel.box; port.set((b.min.x + b.max.x) / 2 - 0.034, (b.min.y + b.max.y) / 2, b.max.z + 0.004); }
  else if (teil.laeufe) { const b = teil.laeufe.box; port.set(0.011, (treffer(teil.laeufe, 0.011, b.max.y - 0.004, 0.3, 0, 0, -1)?.y ?? b.max.y) - 0.012, b.max.z); }
  const pq = def.rl === 'shell' ? richtung([0.5, 0.55, -0.67], [0.5, 0.35, 0.6]) : richtung([0.42, 0.22, -0.88], [0.8, 0.45, 0.3]), ph = haltung(); ph.quat.copy(pq); ph.w.set(ZANGE); ph.pos.copy(port).sub(new THREE.Vector3(0.022, -0.04, -0.122).applyQuaternion(pq)); if (def.rl !== 'shell') ph.pos.z += 0.02;
  Z.patrone = { h: ph, teil: 'patrone' };
  return { Z, port };
}

// Hände beim Ansehen: offene Hand (Winkel wie OFFEN), Ort und Drehung der Hände im Bild, wenn sie loslassen
const LOCKER = F([0.05, 0.05, 0.12, 0.1], [0.01, 0.12, 0.2, 0.15], [-0.03, 0.2, 0.28, 0.2], [-0.09, 0.28, 0.35, 0.25], [0.12, -0.05, 0.05, 0.05]);
const WEG = { links: { p: new THREE.Vector3(-0.2, -0.46, -0.24), q: richtung([0.25, 0.35, -0.9], [0.5, 0.8, 0.2]) }, stuetz: { p: new THREE.Vector3(-0.2, -0.3, -0.42), q: richtung([-0.15, -0.35, -0.92], [0.15, -0.94, 0.3]) }, halte: { p: new THREE.Vector3(-0.2, -0.17, -0.4), q: richtung([0.42, 0.2, -0.88], [-0.15, -0.95, -0.25]) }, kamera: { p: new THREE.Vector3(-0.185, -0.1, -0.36), q: richtung([0.35, 0.55, -0.76], [-0.9, 0.2, -0.3]) }, tief: { p: new THREE.Vector3(0.13, -0.3, -0.25), q: richtung([-0.2, 0.3, -0.93], [0.85, 0.5, 0.1]) } };
const LEER = { rotor: 2, zettel0: 0.8, zettel1: -0.8, zettel2: 0.7, herz: 0.6, rad1: 0.5, rad2: 0.5, ring: 0.25, nudelring: 0.5, zeiger: 0.6, auge: 0.2 }; // Zierteile, die nach einem Schuss kurz nachschwingen
const KLINGE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 68 * PI / 180), KLINGE_IV = KLINGE.clone().invert(); // Lage der Klinge im Messermodell (messer.js)
const HOCH = new THREE.Vector3(0, 1, 0), RING = [0, -0.107, 0.025], FADEN = new THREE.Vector3(0.012, -0.045, 0), KNAUF = new THREE.Vector3(0, -0.118, 0.048);
const zeigend = (seite, vor, ruecken) => { const h = haltung(); h.quat.copy(richtung(vor, ruecken)); h.w.set(F([0.02, 0.08, 0.1, 0.08], [0, 1.2, 1.4, 0.8], [-0.02, 1.25, 1.45, 0.8], [-0.04, 1.3, 1.45, 0.8], [0, 0.5, 0.6, 0.5])); const k = handKapseln(h, seite), o = 11 * 4; return { h, spitze: new THREE.Vector3(k[o], k[o + 1], k[o + 2]) }; };

/** Messer: nur die rechte Faust um den Griff, die linke Hand bleibt unten und kommt nur beim Ansehen dazu. */
function analysiereMesser(modell) {
  modell.updateMatrixWorld(true); const inv = modell.matrixWorld.clone().invert(), teile = []; modell.traverse(o => { if (o.isMesh && o.parent.name !== 'klinge') teile.push(o); });
  const n = netz(teile, inv), ziel = {}, g = haltung(), neig = 0.4, q = richtung([0.36, -neig * 0.55 - 0.02, -0.93], [-0.93, 0.05, -0.36]);
  g.quat.copy(q); g.w.set(F([0.04, 0.3, 0.3, 0.15], [0, 0.3, 0.3, 0.15], [-0.03, 0.3, 0.3, 0.15], [-0.07, 0.3, 0.3, 0.15], [-0.12, 0.25, 0.2, 0.15]));
  g.pos.set(0.034, -0.034, 0.006).sub(new THREE.Vector3(-0.0095, 0.003, -0.0955).applyQuaternion(q));
  greife(g, 1, (p) => { ziel.distance = undefined; const r = n.bvh.closestPointToPoint(p, ziel, 0, 0.06); return r ? r.distance : 0.06; }, { heran: 0.035 });
  const h = { h: g, teil: null }, faust = haltung(); faust.pos.copy(g.pos).x *= -1; faust.quat.set(g.quat.x, -g.quat.y, -g.quat.z, g.quat.w); faust.w.set(g.w);
  const k = handKapseln(g, 1), o = (3 * 3 + 1) * 16 + 4, ring = new THREE.Vector3(k[o] - RING[0], k[o + 1] - RING[1], k[o + 2] - RING[2]); // vom Fingerring zum kleinen Finger
  return { ring, Z: { griff: h, gerade: h, vorn: h, faust: { h: faust, teil: null }, finger: zeigend(-1, [0.72, 0.42, -0.55], [0.5, -0.15, -0.85]), spitze: zeigend(1, [-0.1, 0.96, -0.25], [0.5, 0.25, 0.83]) }, port: new THREE.Vector3() };
}
// Bewegungen des Messers: [Zeitpunkt 0…1, nicken, gieren, rollen, x, y, z] gegenüber der Ruhehaltung, dazwischen weich
const NULL = [0, 0, 0, 0, 0, 0], BAHN = {
  hieb1: { d: 0.44, p: [[0, ...NULL], [0.2, 0.05, -0.5, -0.95, 0.07, 0.07, 0.03], [0.46, -0.4, 0.45, 0.95, -0.24, 0.03, -0.12], [0.6, -0.3, 0.6, 1.15, -0.3, -0.03, -0.07], [1, ...NULL]] },
  hieb2: { d: 0.44, p: [[0, ...NULL], [0.2, -0.05, 0.5, 0.95, -0.24, 0.07, 0], [0.46, -0.05, -0.3, -0.95, 0.03, 0.03, -0.13], [0.6, 0, -0.45, -1.15, 0.09, -0.03, -0.08], [1, ...NULL]] },
  stich: { d: 0.85, p: [[0, ...NULL], [0.2, -0.05, -0.1, 0.1, 0.03, 0.02, 0.12], [0.34, -0.42, 0.2, 0.15, -0.12, 0.05, -0.24], [0.5, -0.38, 0.2, 0.15, -0.12, 0.04, -0.2], [1, ...NULL]] },
};
function bahn(b, k, z) { const p = b.p; let i = 1; while (i < p.length - 1 && k > p[i][0]) i++; const u = p[i - 1], v = p[i], t = sanft((k - u[0]) / (v[0] - u[0])); for (let j = 0; j < 6; j++) z[j] = u[j + 1] + (v[j + 1] - u[j + 1]) * t; return z; }

/** z siehe update(). modell(id) liefert ein neues Waffenmodell, sound.reloadStep(art), huelse(anzahl, art) und partikel() (Teilchen aus effekte.js) sind optional. */
export function createEgoWaffe({ camera, scene = null, modell = weaponModel, sound = null, huelse = null, partikel = null }) {
  const gruppe = new THREE.Group(), traeger = new THREE.Group(); gruppe.name = 'egoWaffe'; gruppe.add(traeger); camera.add(gruppe); if (scene && !camera.parent) scene.add(camera);
  const handMat = egoMaterial(handschuhMaterial()), stoffMat = egoMaterial(aermelMaterial(), { okklusion: true }), rechts = new Hand(1, handMat, stoffMat), links = new Hand(-1, handMat, stoffMat);
  traeger.add(rechts.gruppe, links.gruppe); stoffMat.color.set(0x3f4a38); gruppe.visible = false;
  const laden = new ReloadAnimator(sound, { huelse, material: egoMaterial }), speicher = new Map();
  let akt = null, neu = undefined, wechsel = 1, wdef = null, munition = Infinity, schussT = 9, zufall = 0;
  // Federn: Rückstoß (zurück, hoch, seitlich, rollen), Nachziehen (gieren, nicken), Stoß (Landung), Neigung beim Seitwärtsblick
  const rZ = new Feder(260, 24), rX = new Feder(210, 19), rY = new Feder(170, 17), rR = new Feder(190, 14), nY = new Feder(120, 15), nX = new Feder(120, 15), stossY = new Feder(130, 15), stossR = new Feder(110, 13), hubY = new Feder(150, 13);
  let yaw0 = null, pitch0 = 0, amBoden = true, luft = 0, gang = 0, spr = 0, duck = 0, wand = 0, eile = 0, lad = 0, finger = 0, zeit = 0, trommelW = 0;
  const hs = new Hueftschuss(); let letztes = null; // Schießen aus der Hüfte (hueftschuss.js), Zustand des letzten Bildes
  let nahB = null, nahT = 0, nahN = 0; const nP = [0, 0, 0, 0, 0, 0]; // laufende Messerbewegung
  // Ansehen: Ablauf aus ansehen.js, Handwege, Drehung der Waffe gegenüber der Hand, Faden
  const ans = new Ansehen(), aL = { von: 'vorn', nach: 'vorn', w: 0 }, aR = { von: 'griff', nach: 'griff', w: 0 }, qF = new THREE.Quaternion(), qT = new THREE.Quaternion(), pF = new THREE.Vector3(), pT = new THREE.Vector3(), hF = haltung(), hG = haltung();
  const faden = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 5), new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.35 })); faden.visible = false; faden.frustumCulled = false; traeger.add(faden);
  const ton = (art) => ansehenTon(sound, art), teilchen = (art) => { // aus der Klinge bzw. der Waffe heraus
    const p = partikel?.(); if (!p || !gruppe.visible) return; const u = Math.random(), T = akt.T; akt.w.updateWorldMatrix(true, true);
    if (akt.flasche?.ort(art, pT)) ; else if (akt.klingeN) pT.set(0, (Math.random() - 0.5) * 0.02, -0.01 - u * 0.11).applyMatrix4(akt.klingeN.matrixWorld); else if (art === 'strom' && T.magazin) pT.set((Math.random() - 0.5) * 0.03, -0.03 - u * 0.05, (Math.random() - 0.5) * 0.05).applyMatrix4(T.magazin.o.matrixWorld); else pT.set((Math.random() - 0.5) * 0.05, 0.03, 0.05 - (ans.t % 0.4) / 0.4 * 0.5 - u * 0.05).applyMatrix4(akt.w.matrixWorld);
    ansehenTeilchen(p, art, pT);
  };
  // Waffen-Skins: Szene je Satz, bewegliche Werte der Oberfläche und Zierteile (haut.js, zierrat.js, satzSzenen.js)
  const szenen = new Map(), sz = { anker: new THREE.Vector3(), quer: new THREE.Quaternion(), m: new THREE.Matrix4(), hand: new THREE.Vector3(), griff: new THREE.Vector3(), laenge: null, gross: 1, g: 0, welt: [0, 0, 0], teilchen: null }, qLinks = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -PI / 2);
  function hautSetzen(e, dt) {
    const H = ans.haut, an = ans.an && ans.def.satz === e.satz, nachgluehen = exp(-schussT * 2.6) * (schussT < 3 ? 1 : 0), W = sz.welt; W[0] = W[1] = hautWelt.value; W[2] = 0;
    if (an && ans.def.welt) { let l = hautWelt.value; for (const [a, b, n] of ans.def.welt) { const z = n === ans.def.welt.length - 1 ? hautWelt.value : (hautWelt.value + 1 + n * 3) % 11; if (ans.t >= a && ans.t < b) { W[0] = l; W[1] = z; W[2] = (ans.t - a) / (b - a); break; } if (ans.t >= b) { l = z; W[0] = W[1] = l; } } if (ans.stopp) { W[0] = W[1] = hautWelt.value; W[2] = 0; } }
    for (const h of e.haut) { h.h1.value.set(an ? H.kraft : 0, an ? H.lauf : 0, nachgluehen, an ? H.weg : 0); h.h2.value.set(an ? H.schmelz : 0, W[0], W[1], e.satz === 'roentgen' ? (an ? H.spreiz : 0) : W[2]); }
    const ohne = an && !ans.stopp && !!ans.def.ohneA && ans.t > ans.def.ohneA[0] && ans.t < ans.def.ohneA[1]; for (const o of e.zierA) o.visible = !ohne; const fest = !an || H.weg < 0.45 && H.schmelz < 0.2; for (const o of e.glas) o.visible = fest;
    for (const n in e.zier) stelle(e.zier, n, (an ? ans.zier[n] || 0 : 0) + (LEER[n] ? nachgluehen * LEER[n] : 0));
  }
  function szeneZeigen(e) {
    for (const [n, s] of szenen) if (n !== e.satz || !ans.an || ans.t < ans.def.szene) s.ruhe(); if (!e.satz || !ans.an || ans.t < ans.def.szene) return;
    const q = traeger.quaternion; sz.m.compose(e.w.position, e.w.quaternion, einh).premultiply(m1.compose(traeger.position, q, einh)); sz.anker.copy(e.anker).applyMatrix4(sz.m); sz.quer.copy(q).multiply(e.w.quaternion).multiply(qLinks); sz.hand.set(0, 0, -0.1).applyQuaternion(hL.quat).add(hL.pos).applyQuaternion(q).add(traeger.position); sz.griff.set(0, 0, -0.07).applyQuaternion(hR.quat).add(hR.pos).applyQuaternion(q).add(traeger.position); sz.laenge = e.lang; sz.gross = e.gross; sz.g = ans.g; sz.teilchen = dTeil; szenen.get(e.satz).update(ans.t - ans.def.szene, sz);
  }
  let drache = null; const dK = new THREE.Vector3(), dO = new THREE.Vector3(), dTeil = (art, o) => { const p = partikel?.(); if (p) ansehenTeilchen(p, art, dO.copy(o).applyMatrix4(gruppe.matrixWorld)); }; // Drache des Creator-Karambits (drache.js)
  const hA = haltung(), hB = haltung(), hR = haltung(), hL = haltung(), qE = new THREE.Quaternion(), eE = new THREE.Euler(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3(), ellR = new THREE.Vector3(), ellL = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), einh = new THREE.Vector3(1, 1, 1);

  function hole(id, def) {
    const k = schluessel(id, def.auf); if (speicher.has(k)) return speicher.get(k); // Waffe samt Aufsätzen (def.auf)
    const [wid, satz = null] = id.split('@'), w = modell(wid, def.auf, satz), a = def.nah ? analysiereMesser(w) : analysiere(w, def), T = waffenteile(w), ruhe = {};
    for (const n in T) { T[n].o.updateMatrix(); ruhe[n] = new THREE.Matrix4(); let p = T[n].o; ruhe[n].copy(p.matrix); while ((p = p.parent) && p !== w) { p.updateMatrix(); ruhe[n].premultiply(p.matrix); } ruhe[n].invert(); }
    w.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; o.material = egoMaterial(o.material); } });
    const e = { id, k, def, w, ...a, T, ruhe, off: def.nah ? { hip: new THREE.Vector3(0.15, -0.165, -0.4), sight: new THREE.Vector3(), auge: 0.4 } : weaponOffsets(w, def.zoom || 1), klinge: def.nah && w.userData.klappt ? w.getObjectByName('klinge') : null, klingeN: def.nah ? w.getObjectByName('klinge') : null, schenkel: def.nah ? w.getObjectByName('schenkel') : null }; if (def.nah) e.licht = klingenLicht(e.klingeN.children[0].material); if (e.schenkel) e.schenkelOrt = e.schenkel.position.clone(); if (def.nah && w.userData.form === 'flasche') e.flasche = createFlasche(gruppe, w); if (ansehenVon(id).drache) drache ??= createDrache(gruppe);
    if (satz) {
      const l = new Set(); e.satz = satz; e.zierA = []; e.glas = [];
      w.traverse(o => { if (o.name === 'zierA' && !o.userData.rechts) e.zierA.push(o); if (!o.isMesh) return; if (o.material.name?.startsWith('haut')) l.add(o.material); else e.glas.push(o); });
      e.haut = [...l].map(hautWerte); e.zier = zierTeile(w); e.anker = new THREE.Vector3(...(w.userData.anker || [0, 0.02, -0.05])); e.gross = (w.userData.anker?.[3] ?? 0.012) * 140; e.lang = LANG[wid]; if (!szenen.has(satz)) szenen.set(satz, createSzene(gruppe, satz));
    }
    speicher.set(k, e); return e;
  }
  function einsetzen(e) {
    ans.ende(true); leuchte(); faden.visible = false; akt?.flasche?.ruhe(); e?.flasche?.neu(); if (akt) { akt.w.position.set(0, 0, 0); akt.w.quaternion.identity(); traeger.remove(akt.w); } akt = e; wdef = e?.def ?? null; laden.stop(); rZ.null(); rX.null(); rY.null(); rR.null(); hs.setze(e && !e.def.nah ? e.id.split('@')[0] : null, e?.def.sound); schussT = 9; zufall = 0; nahB = null; links.gruppe.visible = !e?.def.nah;
    if (e) { if (e.def.nah) sound?.messer?.('ziehen'); traeger.add(e.w); laden.port.copy(e.port); laden.def = e.def; }
  }
  function leuchte() { const l = akt?.licht; if (!l) return; const f = ans.def?.licht?.farbe; if (f) l.farbe.value.setRGB(f[0], f[1], f[2]); l.wert.value.set(ans.lauf[0], ans.an ? ans.lauf[1] : 0, ans.an ? ans.glut : 0); }
  /** Handziel beim Ansehen: feste Orte im Bild, Ziele am Messer oder die Griffe vom Nachladen. */
  function ansGriff(name, seite, z) {
    if (name === 'vorn' && akt.def.nah || name === 'weg' || name === 'tief' || name === 'stuetz' || name === 'halte' || name === 'kamera') { const o = WEG[name] || WEG.links; qT.copy(traeger.quaternion).invert(); z.pos.copy(o.p).sub(traeger.position).applyQuaternion(qT); z.quat.multiplyQuaternions(qT, o.q); z.w.set(LOCKER); return z; }
    const Z = akt.Z;
    if (name === 'finger') { z.w.set(Z.finger.h.w); z.quat.multiplyQuaternions(akt.w.quaternion, Z.finger.h.quat); z.pos.set(-0.004 - ans.finger[1] / 1000, 0, -ans.finger[0] / 1000).applyQuaternion(KLINGE).applyQuaternion(akt.w.quaternion).add(akt.w.position); z.pos.sub(pT.copy(Z.finger.spitze).applyQuaternion(akt.w.quaternion)); return z; }
    if (name === 'spitze') { z.w.set(Z.spitze.h.w); z.quat.copy(Z.spitze.h.quat); z.pos.copy(KNAUF).sub(Z.spitze.spitze); z.pos.x += ans.frei[3]; z.pos.y += ans.frei[4]; z.pos.z += ans.frei[5]; return z; }
    if (name === 'faust') { mischeHaltung(z, Z.faust.h, Z.faust.h, 0); z.pos.x += ans.fang[3]; z.pos.y += ans.fang[4]; z.pos.z += ans.fang[5]; oeffne(z, ans.aufL, -1); return z; }
    return griff(name, seite, z);
  }
  /** Finger strecken bis auf die, die halten. */
  function oeffne(z, k, seite) { if (k <= 0) return; const h = ans.def.haelt; for (let i = 0; i < 5; i++) if (!h || !h.includes(i)) for (let j = i * 4; j < i * 4 + 4; j++) z.w[j] += (LOCKER[j] - z.w[j]) * k; if (akt.def.nah) z.pos.x += 0.012 * k * seite; }
  // Haltung eines Griffziels, mitgenommen von seiner beweglichen Untergruppe
  function griff(name, seite, z) {
    const t = akt.Z[seite > 0 && name === 'verschluss' ? 'verschlussR' : name] || akt.Z.vorn; mischeHaltung(z, t.h, t.h, 0);
    if (!t.teil) return z;
    if (t.teil === 'patrone') { z.pos.add(laden.patrone.position).sub(akt.port); return z; }
    const T = akt.T[t.teil]; if (!T) { if (t.teil === 'magazin' && laden.magDelta) z.pos.add(laden.magDelta); return z; }
    let p = T.o; p.updateMatrix(); m1.copy(p.matrix); while ((p = p.parent) && p !== akt.w) m1.premultiply(p.matrix);
    m1.multiply(akt.ruhe[t.teil]); if (t.punkt) { z.pos.sub(t.punkt).add(p3.copy(t.punkt).applyMatrix4(m1)); return z; } z.pos.applyMatrix4(m1); qE.setFromRotationMatrix(m1); if (t.teil !== 'trommel') z.quat.premultiply(qE); return z;
  }
  const api = {
    gruppe, laden, haende: { rechts, links },
    get waffe() { return neu !== undefined ? neu?.w ?? null : akt?.w ?? null; },
    get def() { return wdef; },
    /** Optik der Waffe in der Hand: 'rotpunkt', 'fernrohr' oder undefined (Kimme und Korn). */
    get optik() { return api.waffe?.userData.optik; },
    /** Waffe wechseln (null = keine). ammo = Patronen im Magazin (offener Verschluss, wenn leer). */
    setWaffe(id, def, ammo = Infinity) {
      munition = ammo ?? Infinity; const jetzt = neu !== undefined ? neu : akt; if ((jetzt?.k ?? null) === (id ? schluessel(id, def.auf) : null)) return;
      const e = id ? hole(id, def) : null; if (!akt) { einsetzen(e); neu = undefined; wechsel = 0.14; } else { if (neu === undefined) wechsel = 0; neu = e; }
    },
    /** Modell und Griffpunkte vorab berechnen (sonst beim ersten Aufheben, einmalig einige 10 ms). */
    vorbereiten(id, def) { return hole(id, def).w; },
    /** Jackenfarbe des Skins für die Ärmel. */
    setAermel(hex) { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); stoffMat.color.setHSL(h.h, min(h.s, 0.2 + h.s * 0.3), min(0.03 + h.l * 0.68, 0.6), THREE.SRGBColorSpace); },
    schuss() {
      if (!akt) return; const s = STOSS[akt.def.sound] || STOSS.rifle, r = Math.random; schussT = 0; munition--; zufall = r() * 2 - 1; laden.stop(); ans.ende(); hs.schuss(r());
      rZ.v += s[0] * (0.9 + r() * 0.2); rX.v += s[1] * (0.85 + r() * 0.3); rY.v += s[2] * (r() * 2 - 1); rR.v += s[3] * (r() * 2 - 1);
    },
    /** Kurz vor einem Schuss aus dem Sprint: die Waffe sofort nach vorn nehmen, damit Mündungsfeuer und Leuchtspur aus dem Lauf kommen. */
    anlegen() { if (!akt || akt.def.nah || !letztes || spr < 0.08) return; spr *= 0.2; hs.an = max(hs.an, 0.8); hs.t = 0; api.update(1e-4, letztes); },
    /** Messer: 'hieb' (abwechselnd von rechts und links) oder 'stich'. */
    hieb(art) { if (!akt?.def.nah) return; ans.ende(); nahB = BAHN[art === 'stich' ? 'stich' : ++nahN % 2 ? 'hieb1' : 'hieb2']; nahT = 0; },
    /** Waffe oder Messer ansehen (ansehen.js). Schießen, Zielen, Nachladen und Wechseln brechen ab, im Sprint läuft es weiter. */
    ansehen() { if (!akt || nahB || neu !== undefined || wechsel < 0.45 || ans.an) return false; ans.start(akt.id); return true; },
    get siehtAn() { return ans.an; },
    ansehenEnde() { ans.ende(); },
    /** Nachladen beginnt (bei Einzelpatronen: je Patrone). */
    nachladen(def, ammo) { munition = ammo; laden.start(def, ammo); if (!def.rl || def.rl !== 'shell') munition = def.mag ?? Infinity; api.leer = ammo <= 0; },
    /** z = { zielen, tempo, sprint, ducken, boden, laden, yaw, pitch, phase, sichtbar, t, wand? (0..1 Wand nah), nah?, dazu aus haltungsbild.js liegen, stuetz, rutsch, hub } */
    update(dt, z) {
      dt = min(dt, 0.1); zeit += dt; hautZeit.value += dt; letztes = z; gruppe.visible = z.sichtbar !== false && !!akt; schussT += dt;
      // Waffenwechsel: 0 → 0,14 s herunter, dann die neue herauf
      if (neu !== undefined) { wechsel += dt; if (wechsel >= 0.14) { einsetzen(neu); neu = undefined; } } else if (wechsel < 1) wechsel += dt;
      const unten = neu !== undefined ? sanft(wechsel / 0.14) : 1 - sanft((wechsel - 0.14) / 0.34);
      const ziel = sanft(z.zielen || 0), frei = 1 - ziel, a = (r) => 1 - exp(-dt * r); if (!akt) { yaw0 = null; return; }
      const e = akt, art = e.def.rl, nah = !!e.def.nah, kurz = nah || e.w.userData.hand2 === 'pistole', ruhig = 1 - 0.9 * ziel;
      gang += (klemm((z.boden === false ? 0 : z.tempo || 0) / 6, 0, 1.25) - gang) * a(9); lad += ((z.laden != null ? 1 : 0) - lad) * a(12); 
      const H = hs.update(dt, z.laden != null), an = hs.an * frei, seht = ans.an && !ans.stopp; // beim Schießen und beim Ansehen kommt die Waffe auch im Sprint nach vorn
      eile += ((z.sprint || 0) * frei - eile) * a(9); spr += ((seht ? 0 : (z.sprint || 0) * (1 - lad) * (1 - hs.an) * (1 - (z.rutsch || 0)) * frei) - spr) * a(seht ? 8 : hs.an > 0.5 ? 22 : 11); duck += ((z.ducken || 0) - duck) * a(10); wand += ((z.wand || 0) - wand) * a(14);
      // Nachziehen beim Umsehen
      if (yaw0 == null) { yaw0 = z.yaw || 0; pitch0 = z.pitch || 0; }
      let dy = (z.yaw || 0) - yaw0; dy = Math.atan2(sin(dy), cos(dy)); let dp = (z.pitch || 0) - pitch0; yaw0 = z.yaw || 0; pitch0 = z.pitch || 0; if (abs(dy) > 0.8) dy = 0; if (abs(dp) > 0.8) dp = 0;
      const gy = dt > 0 ? klemm(dy / dt, -7, 7) : 0, gp = dt > 0 ? klemm(dp / dt, -5, 5) : 0; nY.schritt(dt, -gy * 0.016); nX.schritt(dt, -gp * 0.015);
      // Landung und Absprung
      const boden = z.boden !== false; if (!boden) luft += dt; if (boden && !amBoden) { const s = klemm(luft * 1.6, 0.15, 1); stossY.v -= 0.75 * s; stossR.v -= 2.2 * s; luft = 0; } else if (!boden && amBoden) { stossY.v += 0.16; stossR.v += 0.5; } if (boden) luft = 0; amBoden = boden;
      stossY.schritt(dt); stossR.schritt(dt, boden ? 0 : 0.05); rZ.schritt(dt); rX.schritt(dt); rY.schritt(dt); rR.schritt(dt);
      if (ans.an) { if (z.laden != null || (z.zielen || 0) > 0.02 || !gruppe.visible) ans.ende(); ans.update(dt, ton, teilchen); leuchte(); }
      const A = ans.teile, seh = ans.an;
      // Verschluss, Pumpe, Trommel durch Schüsse
      const T = laden.extra, takt = min(0.09, 0.8 / (e.def.rps || 8)), lauf = schussT < takt ? sin(schussT / takt * PI) : 0; T.pumpe = 0; T.offen = art === 'bolt' ? 0 : lauf;
      if (munition <= 0 && z.laden == null && (art === 'pistol')) T.offen = schussT < takt * 0.5 ? lauf : 1;
      let pumpe = 0; if (art === 'shell' && z.laden == null) { const k = (schussT - 0.2) / 0.42; pumpe = T.pumpe = k > 0 && k < 1 ? sin(sanft(k) * PI) : 0; T.offen = pumpe; }
      if (art === 'bolt') { const k = (schussT - 0.35) / 0.8; T.offen = k > 0 && k < 1 && z.laden == null ? sin(sanft(k) * PI) : 0; }
      if (art === 'revolver' && schussT < 0.12) { trommelW += dt / 0.12 * PI / 3; } else trommelW = Math.round(trommelW / (PI / 3)) * PI / 3 % (2 * PI); T.trommel = trommelW + A.dreh;
      T.offen = max(T.offen, A.offen); T.pumpe = max(T.pumpe, A.pumpe); T.mag = A.mag; T.auf = A.trommel; T.knick = A.knick; T.deckel = A.deckel;
      const rp = laden.update(z.laden ?? null, e.w, dt);

      // ---------- Haltung ----------
      const ph = z.phase || 0, g = gang * ruhig * (1 - 0.45 * an), lauf2 = 1 + max(spr, eile * 0.45) * 1.5, atem = zeit * 1.55;
      const sx = sin(ph) * 0.0085 * g * lauf2, sy = (-abs(cos(ph)) + 0.6) * 0.0095 * g * lauf2, at = (1 - gang * 0.6) * (ziel > 0.5 ? 0.22 : 1);
      let rx = rp.rx * 1 + sin(atem) * 0.0055 * at + cos(ph * 2) * 0.007 * g * lauf2 + stossR.x * ruhig + nX.x * (0.35 + 0.65 * frei), ry = rp.ry + sin(atem * 0.53 + 1) * 0.0045 * at + sin(ph) * 0.012 * g * lauf2 + nY.x * (0.35 + 0.65 * frei), rz = rp.rz + sin(ph + 0.6) * 0.016 * g * lauf2 + nY.x * 0.9 * frei;
      rx += rX.x * (1 - 0.62 * ziel); ry += rY.x * (1 - 0.6 * ziel); rz += rR.x * (1 - 0.55 * ziel);
      // Grundstellung in der Hüfte leicht zur Mitte gedreht, Ducken neigt die Waffe nach innen
      ry += 0.045 * frei * (1 - spr); rx += 0.02 * frei; rz += (-0.03 + duck * 0.16) * frei;
      // Haltungswechsel: Die Waffe hinkt der Körperhöhe federnd nach. Zum Liegen und zurück stützt die linke Hand, die rechte zieht die Waffe an die Brust
      const nied = (z.stuetz || 0) * (1 - lad) * (1 - 0.8 * hs.an) * (seh ? 1 - ans.g : 1) * frei, rut = (z.rutsch || 0) * (1 - lad) * (1 - 0.6 * hs.an) * (seh ? 1 - ans.g : 1) * frei, robbt = (z.liegen || 0) * klemm((z.boden === false ? 0 : z.tempo || 0) / 0.9) * frei * (1 - an);
      hubY.schritt(dt, -klemm(z.hub || 0, -4, 4) * 0.011); rx += (hubY.x * 1.5 + nied * (nah ? 0.1 : 0.2)) * frei; ry += nied * (kurz ? 0.12 : 0.34) + rut * 0.08; rz += nied * (kurz ? 0.2 : 0.3) + rut * (nah ? 0.12 : 0.24);
      rz += sin(ph) * 0.13 * robbt; ry += cos(ph) * 0.05 * robbt; rx -= abs(sin(ph)) * 0.05 * robbt; // Robben: von Ellbogen zu Ellbogen
      if (!nah) { rx += H[0] * frei; ry += H[1] * frei; rz += H[2] * frei; }
      // Sprint: Lauf nach links unten, Waffe vor den Körper
      if (kurz) { rx += spr * 0.62; ry += spr * 0.22; rz += spr * 0.1; } else { rx -= spr * 0.34; ry += spr * 0.88; rz += spr * 0.22; }
      rx += wand * 0.75 * (1 - 0.3 * ziel); ry += wand * 0.3; rx -= unten * 0.75; rz += unten * 0.25;
      if (nah) {
        nP.fill(0); if (nahB) { nahT += dt / nahB.d; if (nahT >= 1) nahB = null; else bahn(nahB, nahT, nP); }
        rx += nP[0] - 0.42; ry += nP[1] + 0.3; rz += nP[2] + 0.3;
        if (seh) { rx += ans.lage[0]; ry += ans.lage[1]; rz += ans.lage[2]; }
        const griffRx = max(rx, -0.6); e.w.rotation.set(rx - griffRx, 0, 0); rx = griffRx; // weiter kippt nur das Messer in der Faust, sonst knickt das Handgelenk
        const auf = 1 - sanft((wechsel - 0.2) / 0.3); if (e.klinge) e.klinge.rotation.x = neu === undefined ? auf * PI + A.klinge * PI : 0;
        if (e.schenkel) { e.schenkel.rotation.x = neu === undefined ? -auf * PI * 2 + A.schenkel * PI : 0; const w = e.klinge.rotation.x, k = e.klinge.position, o = e.schenkelOrt, y = o.y - k.y, zz = o.z - k.z; e.schenkel.position.set(o.x, k.y + y * cos(w) - zz * sin(w), k.z + y * sin(w) + zz * cos(w)); } // hängt am Ende der Klinge
      } else if (seh) { rx += ans.lage[0]; ry += ans.lage[1]; rz += ans.lage[2]; }
      // Waffe gegenüber der Hand: Drehung um den Drehpunkt der Bewegung, beim Messer im Raum der Klinge
      if (!nah) e.w.quaternion.identity(); e.w.position.set(0, 0, 0);
      if (seh && ans.def.frei) {
        const f = ans.frei, um = ans.def.um === 'abzug' ? e.Z.abzug : ans.def.um === 'ring' ? RING : ans.def.um; qF.setFromEuler(eE.set(f[0], f[1], f[2], 'XYZ')); if (nah) qF.premultiply(KLINGE).multiply(KLINGE_IV); pT.set(f[3], f[4], f[5]);
        if (ans.def.faden) { qT.copy(traeger.quaternion).multiply(e.w.quaternion).invert(); qE.identity().slerp(qT, min(1, ans.auf / 0.7)); qF.premultiply(qE); pT.applyQuaternion(qE).addScaledVector(p2.subVectors(FADEN, KNAUF), min(1, ans.auf / 0.7)); } // am Faden hängt es lotrecht
        const li = um === RING ? klemm(-f[3] / 0.2) : 0; if (um === RING) qF.premultiply(qT.setFromAxisAngle(HOCH, -0.68 * (ans.auf + (ans.aufL - ans.auf) * li) * (1 - 2 * li))); // Kreis leicht verdreht, damit die Klinge am Unterarm vorbeigeht
        pF.set(-um[0], -um[1], -um[2]).applyQuaternion(qF).add(pT); pF.x += um[0]; pF.y += um[1]; pF.z += um[2]; if (um === RING) { const l = li, k = ans.auf + (ans.aufL - ans.auf) * l; pF.x += (e.ring.x + 0.012 * k) * k * (1 - 2 * l); pF.y += e.ring.y * k; pF.z += e.ring.z * k; } e.w.position.copy(pF.applyQuaternion(e.w.quaternion)); e.w.quaternion.multiply(qF);
      }
      faden.visible = seh && ans.faden; if (faden.visible) { p2.copy(KNAUF).applyQuaternion(e.w.quaternion).add(e.w.position); p3.copy(FADEN); pT.subVectors(p2, p3); const l = pT.length(); faden.position.addVectors(p2, p3).multiplyScalar(0.5); faden.scale.set(1, l, 1); faden.quaternion.setFromUnitVectors(p1.set(0, 1, 0), pT.divideScalar(l)); }
      traeger.quaternion.setFromEuler(eE.set(rx, ry, rz, 'YXZ'));
      // Griffpunkt: Hüfte frei, beim Zielen so, dass der Visierpunkt genau auf der Blickachse bleibt
      p1.copy(e.off.hip); p1.x += sx + rp.x - duck * 0.03 + nY.x * 0.10 - spr * (kurz ? 0.02 : 0.075) - wand * 0.03; p1.y += sy + sin(atem) * 0.0022 * at + rp.y + duck * 0.018 - nX.x * 0.07 - spr * (kurz ? 0.03 : 0.045) + wand * 0.02; p1.z += rp.z - spr * 0.02;
      p1.x += sin(ph) * 0.022 * robbt - nied * 0.035 - rut * 0.03; p1.y += hubY.x * frei - nied * 0.045 - rut * 0.012 - (1 - abs(cos(ph))) * 0.016 * robbt; p1.z += nied * (kurz ? 0.03 : 0.07) + rut * 0.02; if (!nah) { p1.x += H[3]; p1.y += H[4]; p1.z += H[5]; }
      p2.copy(e.off.sight).applyQuaternion(traeger.quaternion); p2.set(-p2.x, -p2.y, -e.off.auge - p2.z); p2.x += sx * 0.5 + nY.x * 0.03; p2.y += sy * 0.5 + sin(atem) * 0.0009 * at - nX.x * 0.03; p2.x += rp.x; p2.y += rp.y;
      p1.lerp(p2, ziel); p1.y += stossY.x * (1 - 0.7 * ziel) - unten * 0.24; p1.z += rZ.x * (1 - 0.35 * ziel) + wand * 0.16; if (nah) { p1.x += nP[3]; p1.y += nP[4]; p1.z += nP[5]; } if (seh) { p1.x += ans.lage[3]; p1.y += ans.lage[4]; p1.z += ans.lage[5]; } traeger.position.copy(p1);
      if (drache) { if (ans.an && ans.def.drache) { dK.set(0, 0.018, -0.05).applyQuaternion(KLINGE).applyQuaternion(e.w.quaternion).add(e.w.position).applyQuaternion(traeger.quaternion).add(p1); drache.update(ans.t, ans.g, dK, dTeil); } else drache.ruhe(); }

      // ---------- Hände ----------
      const L = laden.links, R = laden.rechts; if (!e.T.magazin && laden.parts.length) { const p = laden.parts.find(p => p.kind === 'mag'); laden.magDelta = p ? p2.set(p.mesh.position.x - p.at[0], p.mesh.position.y - p.at[1], p.mesh.position.z - p.at[2]) : null; } else laden.magDelta = null;
      griff(L.von, -1, hA); if (L.w > 0) { griff(L.nach, -1, hB); mischeHaltung(hL, hA, hB, L.w); const b = sin(L.w * PI); hL.pos.y -= b * 0.035; hL.pos.x -= b * 0.03; } else mischeHaltung(hL, hA, hA, 0);
      const strecke = max(spr, sanft((lad - 0.2) * 1.4), wand > 0.3 ? 1 : 0, seh && !ans.stopp ? 1 : 0); finger += ((strecke > 0.4 ? 1 : 0) - finger) * a(12);
      if (R.nach !== 'griff' || R.von !== 'griff') { griff(R.von, 1, hA); griff(R.nach, 1, hB); mischeHaltung(hR, hA, hB, R.w); const b = sin(R.w * PI); hR.pos.x += b * 0.03; hR.pos.y += b * 0.01; } else mischeHaltung(hR, e.Z.griff.h, e.Z.gerade.h, finger);
      if (hs.hand > 0) { griff('verschluss', 1, hB); mischeHaltung(hR, hR, hB, hs.hand); hR.pos.x += sin(hs.hand * PI) * 0.02; } // repetieren
      const zug = schussT < 0.16 ? sin(schussT / 0.16 * PI) : 0; hR.w[2] += zug * 0.12; hR.w[3] += zug * 0.1;
      if (seh) { // Handwege beim Ansehen, bei Abbruch zurück an die Waffe
        const d = ans.def, t = ans.t, g = ans.g;
        if (d.links) { spur(d.links, t, 'vorn', aL); ansGriff(aL.von, -1, hF); if (aL.w > 0) { ansGriff(aL.nach, -1, hG); mischeHaltung(hB, hF, hG, aL.w); hB.pos.y -= sin(aL.w * PI) * 0.03; } else mischeHaltung(hB, hF, hF, 0); if (nah) { if (g < 1) ansGriff('weg', -1, hL); mischeHaltung(hL, g < 1 ? hL : hB, hB, g); } else mischeHaltung(hL, hL, hB, g); }
        if (nah) links.gruppe.visible = !!d.links && (aL.w > 0.01 || aL.von !== 'vorn' && aL.von !== 'weg');
        if (ans.mit > 0) { hB.w.set(hL.w); hB.pos.copy(hL.pos).applyQuaternion(e.w.quaternion).add(e.w.position); hB.quat.multiplyQuaternions(e.w.quaternion, hL.quat); mischeHaltung(hL, hL, hB, ans.mit * g); }
        if (d.rechts) { spur(d.rechts, t, 'griff', aR); ansGriff(aR.von, 1, hF); if (aR.w > 0) { ansGriff(aR.nach, 1, hG); mischeHaltung(hB, hF, hG, aR.w); } else mischeHaltung(hB, hF, hF, 0); mischeHaltung(hR, hR, hB, g); }
        if (ans.auf > 0 && !(d.rechts && aR.w === 1 && aR.nach !== 'griff')) oeffne(hR, ans.auf * (d.rechts ? aR.nach === 'griff' ? aR.w || 1 : 1 - aR.w : 1), 1);
      } else if (nah) links.gruppe.visible = nied > 0.02;
      if (nied > 0.02) { const k = sanft(nied * 1.5); if (nah) ansGriff('weg', -1, hL); ansGriff('stuetz', -1, hB); mischeHaltung(hL, hL, hB, k); }
      // Ellbogen bleiben am Körper, die Unterarme folgen den Händen
      traeger.updateMatrix(); m2.copy(traeger.matrix).invert();
      const stossZ = klemm(rZ.x + (nah ? 0 : H[5]), 0, 0.12) * frei; // Ellbogen geben beim Rückstoß nach
      ellR.set(0.27 + stossZ * 0.4 + (kurz ? 0.05 : -0.01) * ziel - spr * 0.02, -0.42 - (kurz ? 0.08 * ziel : 0) - unten * 0.2, (kurz ? 0.10 - 0.12 * ziel : 0.10) + stossZ * 0.8); if (seh) e.flasche?.ellbogen(ans, ellR); ellR.applyMatrix4(m2); ellL.set(-0.22 - (kurz ? 0.04 * ziel : 0), -0.43 - (kurz ? 0.06 * ziel : 0) - unten * 0.2, kurz ? 0.02 - 0.05 * ziel : -0.06).applyMatrix4(m2);
      rechts.setze(hR, ellR, nah ? 1.3 : 0.95); links.setze(hL, ellL);
      e.flasche?.update(dt, ans);
      if (e.satz) hautSetzen(e, dt); if (szenen.size) szeneZeigen(e);
    },
    /** Mündung im Weltraum. */
    muendung(ziel) { if (!akt) return ziel.setFromMatrixPosition(camera.matrixWorld); traeger.updateMatrix(); akt.w.updateWorldMatrix(true, false); return ziel.fromArray(akt.w.userData.muzzle || [0, 0.02, -0.5]).applyMatrix4(akt.w.matrixWorld); },
    /** Hülsenauswurf im Weltraum: Ort und Flugrichtung (nach rechts oben, leicht zufällig). */
    auswurf(ziel, richt) { if (!akt) return ziel; akt.w.updateWorldMatrix(true, false); ziel.fromArray(akt.w.userData.auswurf || [0.02, 0.03, -0.04]).applyMatrix4(akt.w.matrixWorld); richt?.set(0.86 + Math.random() * 0.2, 0.42 + Math.random() * 0.25, 0.18 + Math.random() * 0.25).normalize().transformDirection(akt.w.matrixWorld); return ziel; },
  };
  return api;
}
