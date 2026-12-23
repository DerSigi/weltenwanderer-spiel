// Spielfigur: Soldat/Söldner in Einsatzkleidung, ein gehäutetes Netz über gegliederten Gelenken für Code-Animationen.
// Ursprung zwischen den Füßen auf dem Boden, Blick nach -Z (rechts = +X). Form und Material: koerper.js, bausatz.js.
//
// Hierarchie (alles Pivot-Gruppen, in userData.parts):
//   root
//    └ hips (Hüfte, y≈0.95)
//       ├ legL / legR (Hüftgelenk) └ shinL / shinR (Knie) └ footL / footR (Knöchel)
//       └ torso (Taille)
//          ├ head (Hals)
//          ├ armL (Schulter) └ foreArmL (Ellbogen) └ palmL (Handgelenk)
//          └ armR (Schulter) └ foreArmR (Ellbogen) └ palmR, handR (Waffen-Halterung, -Z = Laufrichtung)
import * as DREI from 'three';
import { M, KNOCHEN, GELENKE, Bau, faerbe, haeute } from './bausatz.js';
import * as K from './koerper.js';

const { ANKLE_H, THIGH, SHIN, UPPER_ARM, FORE_ARM, WRIST, HIP: HIP_JOINT } = M;

function shade(hex, f) { const k = (s) => Math.min(255, Math.round(((hex >> s) & 255) * f)); return (k(16) << 16) | (k(8) << 8) | k(0); }

/** Teamfarbe als ausgewaschener Tarnstoff: deutlich erkennbar, aber nicht grell. */
export function teamstoff(hex) { const c = hex ?? 0x3f6fa8, k = (s, o) => Math.round(((c >> s) & 255) * 0.62 + o * 0.38) << s; return k(16, 0x58) | k(8, 0x5a) | k(0, 0x50); }
/** Hautfarbe: heller Ton aus look → gemessene, wärmere Haut. */
function hautton(hex, f) { return shade(hex & 0xff0000, f) | shade(hex & 0x00ff00, f * 0.88) | shade(hex & 0x0000ff, f * 0.8); }

// ---------- Grundfigur: Ausrüstung je Kopfbedeckung ----------
// kopfart: 0 Haare, 1 Mütze, 2 Feldkappe, 3 nur Grundfrisur, 'helm' Einsatzhelm
export function grundfigur(b, kopfart) {
  K.kleidung(b); K.guertel(b); K.weste(b); K.rucksack(b);
  const helm = kopfart === 'helm';
  K.kopf(b, { unterHut: helm || kopfart === 1 || kopfart === 2, haare: helm ? 0 : kopfart === 0 ? 1.2 : 0.7, bart: helm ? 0.55 : kopfart === 1 ? 1 : 0.45, saat: 2 });
  if (helm) { K.helm(b); K.schlauchtuch(b, false); }
  else if (kopfart === 1) { K.muetze(b); K.headset(b); K.schlauchtuch(b, false); }
  else if (kopfart === 2) { K.feldkappe(b); K.headset(b); K.schlauchtuch(b, false); }
  else { K.schlauchtuch(b, false); if (kopfart === 0) K.headset(b); }
}

const formen = new Map(), farben = new Map(); // Geometrie je Kostüm, Farbattribut je Farbzusammenstellung
function form(key, fn) { let f = formen.get(key); if (!f) { const b = new Bau(); fn(b, K); formen.set(key, f = b.fertig()); f.key = key; } return f; }
function farbe(roh, plaetze) {
  const key = roh.key + '|' + roh.farben.map((f) => (typeof f === 'number' ? '' : plaetze[f])).join(); let a = farben.get(key);
  if (a) farben.delete(key); else a = faerbe(roh, plaetze);
  farben.set(key, a); if (farben.size > 120) farben.delete(farben.keys().next().value); return a;
}

// look (optional, für Skins): { jacket, skin, hair, scarf, pants, cap, leather, leatherDark, headStyle }
// headStyle: 0 Haare, 1 Mütze, 2 Feldkappe, 3 nur Grundfrisur
// kostuem (optional): { id, bau(b, K), farben: { platz: hex, … } } ersetzt die Einsatzkleidung durch ein eigenes Kostüm (siehe skins/).
export function buildPlayer({ THREE = DREI, palette, mesh, rng, bodyColor, look = null, kostuem = null }) {
  const R = typeof rng === 'function' ? rng : () => 0.5;
  const L = look || {};
  const jacket = L.jacket ?? teamstoff(bodyColor);
  const skinTones = [0xf1c8a0, 0xe0ac84, 0xc68a62, 0x8f5f3f];
  const hairTones = [0x3b2a1e, 0x6b4428, 0xb07a3c, 0x222222, 0xd9b36a];
  const scarfTones = [palette.cloth, 0x8a7a52, 0x8d5534, palette.leaf, 0xb5aa8c];
  const pantsTones = [0x5a5248, 0x4c5a3e, 0x6b5a44, 0x3e4450];
  const pick = (a) => a[Math.floor(R() * a.length) % a.length];
  // Zufallsfolge immer gleich ziehen, damit Figuren unverändert bleiben
  const skin = L.skin ?? pick(skinTones);
  const hairCol = L.hair ?? pick(hairTones);
  const scarfCol = L.scarf ?? pick(scarfTones);
  const pants = L.pants ?? pick(pantsTones);
  const headStyle = L.headStyle ?? Math.floor(R() * 3) % 3;
  const leather = L.leather ?? 0x5c4a38, leatherDark = L.leatherDark ?? 0x2f2a26;
  const capCol = L.cap ?? pick([0x5a3a32, 0x4f5a3a, 0x8f7d55, 0x3a4450]);
  if (headStyle === 0) for (let i = 0; i < 17; i++) R();

  const root = new THREE.Group(), g = {};
  for (const n of KNOCHEN) { const [e, x, y, z] = GELENKE[n], p = g[n] = new THREE.Bone(); p.name = n; p.position.set(x, y, z); p.userData.rest = p.position.clone(); (e ? g[e] : root).add(p); }
  // Ruhepose: Arme hängen leicht seitlich, Ellbogen minimal gebeugt
  g.armL.rotation.z = -0.13; g.armR.rotation.z = 0.13; g.foreArmL.rotation.x = g.foreArmR.rotation.x = 0.12;
  for (const p of [g.armL, g.armR, g.foreArmL, g.foreArmR]) p.userData.restRot = p.rotation.clone();
  const handR = new THREE.Object3D();
  handR.name = 'handR'; handR.position.set(0, -FORE_ARM, -0.005);
  handR.rotation.set(-Math.PI / 2, 0, 0); // -Z zeigt entlang des Unterarms (zu den Fingern)
  handR.userData.rest = handR.position.clone(); g.foreArmR.add(handR);

  const kopfart = L.headStyle == null && headStyle === 0 ? 'helm' : headStyle;
  const roh = kostuem ? form(kostuem.formKey || kostuem.id, kostuem.bau) : form('grund' + kopfart, (b) => grundfigur(b, kopfart));
  haeute(root, g, roh, farbe(roh, {
    jacke: jacket, hose: pants, haut: hautton(skin, 0.8), lippe: hautton(skin, 0.6), haar: hairCol, braue: hairCol, haube: 0x3a3a34, iris: [0x5a3d24, 0x4a5f6e, 0x55603a][hairCol % 3], weiss_auge: 0xb9afa3,
    tuch: scarfCol, kappe: capCol, helm: shade(pants, 1.05), traeger: 0x4b4a3a, gurt: 0x554f40, rucksack: 0x55513e, schwarz: 0x1b1c1d, geraet: 0x3b3e36, abzeichen: jacket,
    handschuh: leatherDark, stiefel: leather, schnuer: 0x24211d, ...kostuem?.farben,
  }), mesh);

  root.userData = {
    name: 'Spielfigur', footprint: 0.4, height: 1.8, parts: { ...g, handR },
    style: { headStyle, skin, hairCol, scarfCol, pants, jacket },
  };
  return root;
}

// ------------------------------------------------------------------
// Posen
// ------------------------------------------------------------------

// 2-Gelenk-IK für ein Bein in der Sagittalebene (Hüfte unrotiert angenommen).
// fz: Fußziel relativ zum Hüftgelenk (−Z = vorne), fy: Fußziel relativ zum Hüftgelenk (negativ = unten).
export function legIK(leg, shin, fz, fy) {
  fy += ANKLE_H; // Ziel = Knöchel
  const d = Math.min(Math.hypot(fz, fy), (THIGH + SHIN) * 0.999);
  const beta = Math.atan2(-fz, -fy); // Winkel von "unten" Richtung vorne
  const g = Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))));
  const dd = Math.acos(Math.max(-1, Math.min(1, (SHIN * SHIN + d * d - THIGH * THIGH) / (2 * SHIN * d))));
  leg.rotation.x = beta + g;
  shin.rotation.x = -(g + dd);
}

// 2-Gelenk-IK für einen Arm im Torso-Raum: bringt das Handgelenk nach target, Ellbogen Richtung pole.
const V3 = DREI.Vector3, Qt = DREI.Quaternion, X1 = new V3(1, 0, 0);
const iD = new V3(), iU = new V3(), iF = new V3(), iX = new V3(), iZ = new V3(), iM = new DREI.Matrix4();
export function armIK(arm, fore, target, pole) {
  iD.subVectors(target, arm.position); const d = Math.min(iD.length(), (UPPER_ARM + WRIST) * 0.995); iD.normalize();
  const g = Math.acos(Math.max(-1, Math.min(1, (UPPER_ARM * UPPER_ARM + d * d - WRIST * WRIST) / (2 * UPPER_ARM * d))));
  iU.copy(pole).addScaledVector(iD, -pole.dot(iD)).normalize().multiplyScalar(Math.sin(g)).addScaledVector(iD, Math.cos(g)).normalize(); // Oberarm
  iF.copy(iD).multiplyScalar(d).addScaledVector(iU, -UPPER_ARM).normalize();
  iZ.copy(iD).addScaledVector(iU, -iD.dot(iU)).normalize().negate(); const w = Math.acos(Math.max(-1, Math.min(1, iU.dot(iF)))); iU.negate();
  arm.quaternion.setFromRotationMatrix(iM.makeBasis(iX.crossVectors(iU, iZ), iU, iZ)); fore.rotation.set(w, 0, 0);
}
// Griff: Lage der Hand (palmL/palmR) im Raum der Waffe (Lauf -Z, oben +Y). HOHL = Mitte der geschlossenen Faust in Handkoordinaten.
const achsen = (x, y) => new Qt().setFromRotationMatrix(new DREI.Matrix4().makeBasis(new V3(...x), new V3(...y), new V3(...x).cross(new V3(...y))));
const dreh = (x, y, z) => new Qt().setFromEuler(new DREI.Euler(x, y, z, 'YXZ'));
const GRIFF_R = dreh(0.2, 0, 0).multiply(achsen([1, 0, 0], [0, 0, 1])), HOHL_R = new V3(-0.03, -0.068, 0.004), MITTE_R = new V3(0, -0.048, 0.012);
const GRIFF_L = dreh(0, 0.55, -0.55).multiply(achsen([0, 1, 0], [-1, 0, 0])), HOHL_L = new V3(0.036, -0.066, 0);
const GRIFF_P = dreh(0.45, -0.25, 0).multiply(achsen([1, 0, 0], [0, 0, 1])), HOHL_P = new V3(0.05, -0.075, 0);
const VORN = new V3(0, 0.035, -0.29), POL_R = new V3(0.75, -1, 0.3), POL_L = new V3(-0.55, -1, 0.05);

const NAMES = ['hips', 'torso', 'head', 'armL', 'armR', 'foreArmL', 'foreArmR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR', 'palmL', 'palmR', 'handR'];

/**
 * Setzt eine Pose. pose: 'idle'|'walk'|'run'|'crouch'|'crouchWalk'|'prone'|'slide'|'aim'|'dead'.
 * t: Zeit in Sekunden (Gangzyklus, Atmen). aimPitch (optional, rad, + = nach oben) neigt
 * Oberkörper und Waffe. Hängt an handR eine Waffe, liegt sie beidhändig im Anschlag und handR ist so ausgerichtet, dass sie
 * exakt nach -Z der Figur (um aimPitch geneigt) zeigt.
 */
export function posePlayer(parts, pose = 'idle', t = 0, aimPitch = 0) {
  if (!parts || !parts.hips || !parts.hips.isObject3D) return;
  const { hips, torso, head, armL, armR, foreArmL, foreArmR, legL, legR, shinL, shinR, footL, footR, palmL, palmR, handR } = parts;
  for (const n of NAMES) {
    const o = parts[n];
    if (!o) continue;
    if (o.userData.rest) o.position.copy(o.userData.rest);
    if (o.userData.restRot) o.rotation.copy(o.userData.restRot); else o.rotation.set(0, 0, 0);
  }
  handR.rotation.set(-Math.PI / 2, 0, 0);
  const hipJ = (y) => y + HIP_JOINT[1]; // Höhe Hüftgelenk über Boden
  const breathe = Math.sin(t * 1.8) * 0.012;

  let aim = false;          // Gewehr an der Schulter
  let hold = true;          // Waffe halten
  let swing = 0, bend = 0.3, ph0 = 0; // Armschwung ohne Waffe
  const armed = handR.children.length > 0;
  const blade = armed ? (pose === 'aim' ? -0.5 : pose === 'run' ? -0.3 : -0.4) : 0; // linke Schulter vor
  let flat = true;          // Füße waagerecht auf den Boden stellen
  let toeR = 0, toeL = 0;   // zusätzliche Fußneigung (- = Zehen nach unten)

  switch (pose) {
    case 'walk':
    case 'run': {
      const run = pose === 'run';
      const w = run ? 9.5 : 6.0, ph = t * w;
      const S = run ? 0.42 : 0.26, lift = run ? 0.2 : 0.08;
      const bob = run ? 0.05 : 0.025;
      hips.position.y = (run ? 0.9 : 0.93) + bob * Math.abs(Math.cos(ph)) - bob * 0.5;
      hips.rotation.y = Math.sin(ph) * (run ? 0.18 : 0.12);
      torso.rotation.y = -hips.rotation.y * 0.8;
      torso.rotation.x = run ? -0.24 : -0.08;
      swing = run ? 0.75 : 0.42; bend = run ? 1.45 : 0.35; ph0 = ph;
      const hj = hipJ(hips.position.y);
      for (const [leg, shin, p] of [[legL, shinL, ph], [legR, shinR, ph + Math.PI]]) {
        const fz = -S * Math.sin(p) + (run ? -0.05 : 0);
        const fy = -hj + lift * Math.max(0, Math.cos(p)) + 0.02;
        legIK(leg, shin, fz, fy);
      }
      break;
    }
    case 'crouch':
    case 'crouchWalk': {
      const moving = pose === 'crouchWalk';
      const ph = t * 5.0;
      hips.position.y = 0.6 + (moving ? 0.015 * Math.abs(Math.cos(ph)) : breathe * 0.5);
      torso.rotation.x = -0.32;
      const hj = hipJ(hips.position.y);
      if (moving) {
        hips.rotation.y = Math.sin(ph) * 0.08;
        for (const [leg, shin, p, z0] of [[legL, shinL, ph, -0.12], [legR, shinR, ph + Math.PI, 0.12]]) {
          legIK(leg, shin, z0 - 0.17 * Math.sin(p), -hj + 0.07 * Math.max(0, Math.cos(p)));
        }
      } else {
        legIK(legL, shinL, -0.24, -hj);
        legIK(legR, shinR, 0.2, -hj + 0.07);
        toeR = -0.55;
      }
      legL.rotation.z = -0.12; legR.rotation.z = 0.1;
      break;
    }
    case 'fall': {
      // Bauchlage mit ausgestreckten Armen. Beim Sturzflug neigt sich die Hüfte.
      const dive=Math.max(0,-aimPitch-.25);
      hips.position.y=.95;
      hips.rotation.x=-1.42-dive*.88;
      torso.rotation.x=.1;
      head.rotation.x=.88;
      armL.rotation.set(.15,0,-1.62); armR.rotation.set(.15,0,1.62);
      foreArmL.rotation.x=foreArmR.rotation.x=.42;
      legL.rotation.z=-.29; legR.rotation.z=.29;
      shinL.rotation.x=-.58+Math.sin(t*3)*.07; shinR.rotation.x=-.58-Math.sin(t*3)*.07;
      return;
    }
    case 'prone': {
      hips.position.y = 0.17;
      hips.rotation.x = -Math.PI / 2;
      torso.rotation.x = 0.04;
      legL.rotation.set(0, 0, -0.16); legR.rotation.set(0.0, 0, 0.12);
      shinR.rotation.x = -0.25;
      head.rotation.x = 1.05;
      flat = false;
      break;
    }
    case 'down':
    case 'downCrawl': {
      // Niedergeschlagen: Bauchlage, Oberkörper auf die Unterarme gestützt, beim Kriechen abwechselnd ziehen
      hold = false; flat = false;
      const crawl = pose === 'downCrawl', ph = t * (crawl ? 6 : 1.2);
      const sL = crawl ? Math.sin(ph) : 0, sR = crawl ? Math.sin(ph + Math.PI) : 0;
      hips.position.y = 0.2;
      hips.rotation.x = -Math.PI / 2;
      hips.rotation.z = 0.12 + (crawl ? Math.sin(ph) * 0.06 : 0);
      torso.rotation.x = 0.32 + breathe * 2;
      head.rotation.x = 0.7;
      armL.rotation.set(1.75 + 0.35 * sL, 0, -0.25); foreArmL.rotation.x = 1.25 - 0.3 * sL;
      armR.rotation.set(1.75 + 0.35 * sR, 0, 0.25); foreArmR.rotation.x = 1.25 - 0.3 * sR;
      legL.rotation.set(0, 0, -0.18 - 0.3 * Math.max(0, sR)); shinL.rotation.x = -0.25 - 0.8 * Math.max(0, sR);
      legR.rotation.set(0, 0, 0.14 + 0.3 * Math.max(0, sL)); shinR.rotation.x = -0.35 - 0.8 * Math.max(0, sL);
      if (footL) { footL.rotation.x = 0.5; footR.rotation.x = 0.5; }
      break;
    }
    case 'slide': {
      hips.position.y = 0.3;
      hips.rotation.x = 1.0;
      torso.rotation.x = -0.4;
      legL.rotation.x = 0.4;  shinL.rotation.x = -0.05;
      legR.rotation.x = 1.0; shinR.rotation.x = -2.35; legR.rotation.z = 0.2;
      if (footL) { footL.rotation.x = -0.2; footR.rotation.x = 0.4; }
      flat = false;
      break;
    }
    case 'aim': {
      aim = true;
      hips.position.y = 0.94 + breathe * 0.3;
      hips.rotation.y = -0.12;
      torso.rotation.x = -0.1;
      legIK(legL, shinL, -0.16, -hipJ(hips.position.y) + 0.0);
      legIK(legR, shinR, 0.14, -hipJ(hips.position.y) + 0.0);
      legL.rotation.z = -0.06; legR.rotation.z = 0.08;
      break;
    }
    case 'dead': {
      hold = false;
      flat = false;
      // auf dem Rücken, Oberkörper liegt auf dem Rucksack
      hips.position.y = 0.2;
      hips.rotation.x = Math.PI / 2 - 0.12;
      hips.rotation.z = 0.1;
      torso.rotation.x = 0.05;
      head.rotation.set(0.2, 0.75, 0.1);
      legL.rotation.set(0.02, 0.25, -0.25); shinL.rotation.x = -0.1;
      legR.rotation.set(0.25, -0.1, 0.12); shinR.rotation.x = -0.75;
      armL.rotation.set(-0.15, 0, -1.3); foreArmL.rotation.x = 0.15;
      armR.rotation.set(-0.15, 0, 1.15); foreArmR.rotation.x = 0.25;
      break;
    }
    default: { // idle
      hips.position.y = 0.94 + breathe * 0.4;
      torso.rotation.x = -0.03 + breathe;
      hips.rotation.y = armed ? -0.1 : 0.06;
      legIK(legL, shinL, -0.06, -hipJ(hips.position.y));
      legIK(legR, shinR, 0.05, -hipJ(hips.position.y));
      legL.rotation.z = -0.07; legR.rotation.z = 0.07;
      break;
    }
  }

  if (flat && footL && footR) {
    const clampA = (a) => Math.max(-1.1, Math.min(1.1, a));
    footL.rotation.x = clampA(-(hips.rotation.x + legL.rotation.x + shinL.rotation.x) + toeL);
    footR.rotation.x = clampA(-(hips.rotation.x + legR.rotation.x + shinR.rotation.x) + toeR);
  }
  if (pose === 'prone' && footL) { footL.rotation.x = 0.5; footR.rotation.x = 0.5; }

  if (hold && pose !== 'prone' && pose !== 'slide') torso.rotation.y += blade;
  // Oberkörper nach Zielrichtung neigen
  if (hold && aimPitch) torso.rotation.x += aimPitch * 0.75;
  // Kopf hält den Blick ungefähr waagerecht
  if (pose !== 'dead' && pose !== 'prone' && pose !== 'down' && pose !== 'downCrawl') {
    head.rotation.x = -(hips.rotation.x + torso.rotation.x) * 0.75 + (aim ? -0.1 : 0) + (hold ? aimPitch * 0.25 : 0);
    head.rotation.y = -(hips.rotation.y + torso.rotation.y) * (armed ? 0.92 : 0.6);
    if (armed && hold) head.rotation.z = aim ? -0.16 : -0.05;
  }

  if (!hold) return;

  if (!armed) { // freie Hände: Arme hängen locker und schwingen gegengleich zu den Beinen
    const k = swing * Math.sin(ph0), cr = pose === 'crouch' || pose === 'crouchWalk' ? 0.55 : 0;
    armL.rotation.set(-k + cr + (swing ? 0.08 : 0.02 + breathe), 0, -0.2); armR.rotation.set(k + cr + (swing ? 0.08 : 0.02 + breathe), 0, 0.2);
    foreArmL.rotation.x = bend + cr - k * 0.4; foreArmR.rotation.x = bend + cr + k * 0.4;
    if (swing > 0.5) { foreArmL.rotation.z = 0.25; foreArmR.rotation.z = -0.25; }
    if (pose === 'prone') { armL.rotation.set(2.5, 0, -0.5); armR.rotation.set(2.5, 0, 0.5); foreArmL.rotation.x = foreArmR.rotation.x = 1.0; }
    return;
  }

  WAFFE.aim = aim ? 1 : 0; WAFFE.liegt = pose === 'prone'; WAFFE.pitch = aimPitch; WAFFE.gier = WAFFE.roll = WAFFE.rueck = 0;
  WAFFE.dy = (pose === 'run' ? -0.03 : 0) + (aim || pose === 'prone' ? 0 : breathe * 0.4 + swing * 0.02 * Math.sin(ph0 * 2));
  halteWaffe(parts, WAFFE);
}
const WAFFE = { aim: 0, liegt: false, pitch: 0, gier: 0, roll: 0, dy: 0, rueck: 0 };

/**
 * Waffe an handR beidhändig halten (IK). Hüfte und Oberkörper müssen schon stehen.
 * o: aim 0…1 (Schulteranschlag), pitch/gier/roll = Richtung der Waffe im Raum der Figur (0 = genau -Z, gier + = nach links),
 * dy/rueck = Versatz nach oben/hinten, liegt = Bauchlage, ort = fester Platz [x, y, z] der Waffe im Raum des Oberkörpers.
 */
export function halteWaffe(parts, o) {
  const { hips, torso, armL, armR, foreArmL, palmL, handR } = parts;
  // qW: Waffe → Torso
  const w = handR.children[0].userData, zwei = w.hand2 === 'pistole', a = o.aim, mi = (x, y) => x + (y - x) * a;
  if (w.nah) { halteMesser(parts, o); return; }
  qHT.copy(hips.quaternion).multiply(torso.quaternion);
  qW.copy(qHT).invert().multiply(qPitch.setFromEuler(eW.set(o.pitch, o.gier, o.roll, 'YXZ')));
  // Ursprung der Waffe: Schaft in der rechten Schulter, Kurzwaffen mit gestreckten Armen vor der Brust
  if (zwei) pW.set(-0.17, mi(-0.02, 0.13), mi(-0.34, -0.4)); else pW.set(mi(-0.075, -0.1), mi(-0.035, 0.075), mi(-0.31, -0.3));
  if (o.liegt) pW.set(-0.12, 0.06, -0.33);
  pW.y += o.dy; pW.z += o.rueck;
  pW.applyQuaternion(qW).add(armR.position); if (o.ort) pW.fromArray(o.ort);

  greifeRechts(parts);
  // linke Hand am Vorderschaft bzw. um die rechte
  const G = zwei ? GRIFF_P : GRIFF_L; if (w.hand) pV.fromArray(w.hand); else pV.copy(VORN); if (!zwei) pV.z = Math.max(pV.z, -0.34);
  pH.copy(zwei ? HOHL_P : HOHL_L).applyQuaternion(G).negate().add(pV).applyQuaternion(qW).add(pW);
  armIK(armL, foreArmL, pH, POL_L); palmL.quaternion.copy(qK.copy(armL.quaternion).multiply(foreArmL.quaternion).invert()).multiply(qP.copy(qW).multiply(G));
}
/** Messer in der rechten Faust vor dem Körper, linke Hand als Deckung. o.hieb = Verlauf eines Angriffs 0…1 (0 = keiner), o.stich, o.seite. */
function halteMesser(parts, o) {
  const { hips, torso, armL, armR, foreArmL, palmL } = parts, k = o.hieb || 0, aus = Math.sin(Math.min(1, k / 0.3) * Math.PI / 2) * (1 - Math.max(0, (k - 0.55) / 0.45)), zug = k > 0 ? Math.sin(Math.min(1, k / 0.5) * Math.PI) : 0, s = o.seite || 1;
  const quer = k > 0 && !o.stich ? Math.sin((Math.min(1, k / 0.6) - 0.25) * Math.PI * 0.9) * aus * s : 0;
  qHT.copy(hips.quaternion).multiply(torso.quaternion);
  qW.copy(qHT).invert().multiply(qPitch.setFromEuler(eW.set(o.pitch * 0.6 - 0.55 - aus * (o.stich ? 0.75 : 0.55), o.gier * 0.5 + 0.25 + quer * 0.9, o.roll + 0.2 - quer * 0.5, 'YXZ')));
  pW.set(-0.02 - quer * 0.2, -0.13 + o.dy + aus * 0.13, -0.33 + (o.stich ? zug * 0.06 - aus * 0.2 : -aus * 0.12)); if (o.liegt) pW.set(-0.06, 0.02, -0.38); pW.add(armR.position);
  greifeRechts(parts);
  pH.set(-0.15 - aus * 0.04, 0.17 + o.dy, -0.3 + aus * 0.08); armIK(armL, foreArmL, pH, POL_L); palmL.quaternion.identity();
}
/** Waffe nur mit der rechten Hand halten: Griff bei (x, y, z) im Raum des Oberkörpers, Richtung wie in halteWaffe im Raum der Figur. */
export function halteEinhand(parts, [x, y, z], { pitch = 0, gier = 0, roll = 0 }, pol = POL_R) {
  qHT.copy(parts.hips.quaternion).multiply(parts.torso.quaternion);
  qW.copy(qHT).invert().multiply(qPitch.setFromEuler(eW.set(pitch, gier, roll, 'YXZ'))); pW.set(x, y, z);
  greifeRechts(parts, pol);
}
/** Rechte Hand an den Griff der Waffe, die bei pW mit Drehung qW liegt (beide im Raum des Oberkörpers). */
function greifeRechts({ armR, foreArmR, palmR, handR }, pol = POL_R) {
  qP.copy(qW).multiply(GRIFF_R); pH.copy(HOHL_R).applyQuaternion(GRIFF_R).negate().add(MITTE_R).applyQuaternion(qW).add(pW);
  armIK(armR, foreArmR, pH, pol); qK.copy(armR.quaternion).multiply(foreArmR.quaternion).invert();
  palmR.quaternion.copy(qK).multiply(qP); handR.quaternion.copy(qK).multiply(qW);
  handR.position.copy(pW).sub(armR.position).applyQuaternion(qP.copy(armR.quaternion).invert()).sub(foreArmR.position).applyQuaternion(qP.copy(foreArmR.quaternion).invert());
}
const eW = new DREI.Euler();
const qHT = new Qt(), qW = new Qt(), qPitch = new Qt(), qP = new Qt(), qK = new Qt(), pW = new V3(), pH = new V3(), pV = new V3();
