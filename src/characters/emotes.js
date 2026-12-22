// Tanz-Emotes für die Spielfigur (eigene, originelle Bewegungen).
// Jedes Emote hat pose(parts, t): t = Sekunden seit Emote-Start, läuft endlos periodisch.
// Gelenke wie in player.js: Figur blickt nach -Z, rechts = +X, Arme hängen an der Schulter nach unten.
//  - arm.rotation.z: rechter Arm + = nach außen/oben, linker Arm − = nach außen/oben
//  - arm.rotation.x: + = nach vorne heben; foreArm.rotation.x: + = Ellbogen beugen (nie negativ)
//  - leg.rotation.x: + = Oberschenkel nach vorne; shin.rotation.x: − = Knie beugen
import { buildPlayer } from './player.js';

const TAU = Math.PI * 2;
// Maße wie in player.js
const HUEFT_X = 0.09, HUEFT_Y = -0.05, OBERSCHENKEL = 0.42, SCHIENBEIN = 0.40, KNOECHEL = 0.08;
const NAMEN = ['hips', 'torso', 'head', 'armL', 'armR', 'foreArmL', 'foreArmR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR', 'palmL', 'palmR', 'handR'];

// ---------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------
const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const glatt = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
const sin = Math.sin, cos = Math.cos;

// Setzt alle Gelenke auf Ruhe zurück (Position rest, Rotation restRot bzw. 0, handR wie in posePlayer)
export function grundhaltung(parts) {
  if (!parts || !parts.hips || !parts.hips.isObject3D) return;
  for (const n of NAMEN) {
    const o = parts[n];
    if (!o) continue;
    if (o.userData.rest) o.position.copy(o.userData.rest);
    if (o.userData.restRot) o.rotation.copy(o.userData.restRot); else o.rotation.set(0, 0, 0);
  }
  if (parts.handR) parts.handR.rotation.set(-Math.PI / 2, 0, 0);
  for (const g of parts.hips.userData.requisiten || []) g.visible = false; // Pommes, Flasche … eines anderen Emotes (emotes-promi.js)
}

// Dreht ein Gelenk nacheinander um die Achsen des Elternraums: dreh(o, ['y', a], ['z', b]) = erst y, dann z.
function quat(obj, schritte) {
  const Q = obj.quaternion.constructor, V = obj.position.constructor;
  const q = new Q(), t = new Q(), ax = new V();
  for (const [a, w] of schritte) {
    ax.set(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0);
    q.premultiply(t.setFromAxisAngle(ax, w));
  }
  return q;
}
export function dreh(obj, ...schritte) { obj.quaternion.copy(quat(obj, schritte)); }
// Mischt zwei Armhaltungen (Listen wie bei dreh) per Slerp
function drehMisch(obj, a, b, f) {
  const qa = quat(obj, a);
  obj.quaternion.copy(f <= 0 ? qa : qa.slerp(quat(obj, b), klemm(f)));
}

// Bein per IK: Fuß (Sohle) an Position fx (seitlich), fz (vorne = −), Höhe h über Boden.
// Koordinaten im Raum der Hüfte (Drehung um y wird mitgenommen). zehen: − = Zehen nach unten.
export function bein(p, s, fx, fz, h = 0, zehen = 0) {
  const leg = s < 0 ? p.legL : p.legR, shin = s < 0 ? p.shinL : p.shinR, foot = s < 0 ? p.footL : p.footR;
  const hp = p.hips.position;
  const dx = fx - s * HUEFT_X; // seitlicher Versatz relativ zum Hüftgelenk
  const dy = (hp.y + HUEFT_Y) - (h + KNOECHEL);
  const dz = fz;
  const seit = Math.atan2(dx, dy);
  const senk = Math.hypot(dx, dy);
  const d = Math.min(Math.hypot(dz, senk), (OBERSCHENKEL + SCHIENBEIN) * 0.999);
  const beta = Math.atan2(-dz, senk);
  const g = Math.acos(klemm((OBERSCHENKEL ** 2 + d * d - SCHIENBEIN ** 2) / (2 * OBERSCHENKEL * d), -1, 1));
  const dd = Math.acos(klemm((SCHIENBEIN ** 2 + d * d - OBERSCHENKEL ** 2) / (2 * SCHIENBEIN * d), -1, 1));
  leg.rotation.set(beta + g, 0, seit);
  shin.rotation.x = -(g + dd);
  if (foot) {
    foot.rotation.x = klemm(-(p.hips.rotation.x + leg.rotation.x + shin.rotation.x) + zehen, -1.1, 1.1);
    foot.rotation.z = -seit;
  }
}
// Beine stehen fest am Boden, auch wenn die Hüfte seitlich (hips.position.x) wandert
function beineFest(p, breite = 0.12, vorR = 0, vorL = 0) {
  const x = p.hips.position.x;
  bein(p, -1, -breite - x, vorL);
  bein(p, 1, breite - x, vorR);
}
// Kopf hält den Blick grob waagerecht, plus Zusatz
export function kopf(p, ex = 0, ey = 0, ez = 0) {
  const { hips, torso, head } = p;
  head.rotation.set(-(hips.rotation.x + torso.rotation.x) * 0.8 + ex, ey, -(hips.rotation.z + torso.rotation.z) * 0.6 + ez);
}

// Schlüsselbilder: liste = [[u, {werte}], …] mit u in [0,1), erstes u = 0. Schleift zum ersten zurück.
function schluessel(liste, u, ease = glatt) {
  u = ((u % 1) + 1) % 1;
  let i = 0;
  for (let k = 0; k < liste.length; k++) if (liste[k][0] <= u) i = k;
  const [u0, a] = liste[i];
  const [u1r, b] = liste[(i + 1) % liste.length];
  const u1 = i + 1 < liste.length ? u1r : 1;
  const f = ease((u - u0) / Math.max(1e-6, u1 - u0));
  const out = {};
  for (const k in a) out[k] = a[k] + ((b[k] ?? a[k]) - a[k]) * f;
  return out;
}

// ---------------------------------------------------------------
// Die Emotes
// ---------------------------------------------------------------

// 1. Hallo! – rechter Arm winkt, Körper wippt
function winken(p, t) {
  grundhaltung(p);
  const P = 2.0, w = TAU * t / P;
  p.hips.position.y = 0.925 + 0.018 * cos(2 * w);
  p.hips.position.x = 0.03 * sin(w);
  p.torso.rotation.z = -0.05 * sin(w) - 0.04;
  p.torso.rotation.x = -0.03;
  beineFest(p, 0.12);
  // Oberarm seitlich etwas über die Waagerechte, Ellbogen beugt nach oben, Unterarm pendelt
  dreh(p.armR, ['y', -Math.PI / 2], ['z', 1.55 + 0.06 * sin(2 * w)], ['x', -0.1]);
  p.foreArmR.rotation.x = 1.4 + 0.5 * sin(4 * w);
  p.armL.rotation.set(0.08 * sin(w), 0, -0.16 - 0.04 * sin(w));
  p.foreArmL.rotation.x = 0.25;
  kopf(p, 0, -0.15, 0.12 * sin(w) + 0.06);
}

// 2. Wackelpudding – alles wabbelt, Arme schlackern hinterher
function wackelpudding(p, t) {
  grundhaltung(p);
  const P = 1.6, w = TAU * t / P;
  const j1 = sin(2 * w), j2 = sin(2 * w - 0.9), j3 = sin(2 * w - 1.8);
  p.hips.position.x = 0.05 * j1;
  p.hips.position.y = 0.895 + 0.025 * cos(4 * w);
  p.hips.rotation.y = 0.08 * sin(w);
  p.torso.rotation.z = -0.15 * j2;
  p.torso.rotation.x = 0.05 + 0.05 * sin(4 * w);
  p.torso.rotation.y = 0.12 * sin(2 * w - 0.5);
  beineFest(p, 0.14);
  // Arme werden von der Bewegung mitgerissen (beide schwingen in dieselbe Richtung)
  p.armR.rotation.set(0.2 * sin(4 * w - 1), 0, 0.55 - 0.32 * j3);
  p.armL.rotation.set(0.2 * sin(4 * w - 1.6), 0, -0.55 - 0.32 * j3);
  p.foreArmR.rotation.x = 0.35 + 0.3 * (1 + sin(2 * w - 2.6));
  p.foreArmL.rotation.x = 0.35 + 0.3 * (1 - sin(2 * w - 2.6));
  kopf(p, 0.08 * sin(4 * w - 1.2), 0.1 * sin(2 * w - 1.4), 0.25 * sin(2 * w - 2.4));
}

// 3. Hampelmann – Sprung auf, Beine breit, Arme über den Kopf; Sprung zu
function hampelmann(p, t) {
  grundhaltung(p);
  const P = 1.0, w = TAU * t / P;
  const auf = (1 - cos(w)) / 2;           // 0 = geschlossen, 1 = offen
  const luft = Math.abs(sin(w));          // in der Luft zwischen den Haltungen
  p.hips.position.y = 0.88 + 0.2 * luft;
  p.torso.rotation.x = 0.04 - 0.06 * luft;
  const h = Math.max(0, p.hips.position.y - 0.92);
  const b = 0.1 + 0.2 * auf;
  bein(p, -1, -b, 0, h, -0.5 * luft);
  bein(p, 1, b, 0, h, -0.5 * luft);
  const a = 0.15 + 2.95 * auf;
  p.armR.rotation.set(0.15 * auf, 0, a);
  p.armL.rotation.set(0.15 * auf, 0, -a);
  p.foreArmR.rotation.x = p.foreArmL.rotation.x = 0.15 + 0.2 * auf;
  kopf(p, -0.1 * auf);
}

// 4. Nudelarme – Welle läuft von der linken Hand durch den Körper in die rechte Hand
function nudelarme(p, t) {
  grundhaltung(p);
  const P = 2.0, w = TAU * t / P, f = 2 * w;
  p.hips.position.x = 0.07 * sin(w);
  p.hips.position.y = 0.9 + 0.02 * cos(f);
  p.hips.rotation.y = 0.12 * sin(w);
  p.torso.rotation.z = -0.1 * sin(w) + 0.05 * sin(f - 1.6);
  p.torso.rotation.y = -0.08 * sin(w);
  beineFest(p, 0.15);
  // Ellbogenbeugung zeigt nach oben (Oberarm verdreht); Phase verzögert = Welle
  dreh(p.armL, ['y', Math.PI / 2], ['z', -(1.15 + 0.55 * sin(f + 0.9))], ['x', -0.2 + 0.25 * sin(f + 2.4)]);
  dreh(p.armR, ['y', -Math.PI / 2], ['z', 1.15 + 0.55 * sin(f - 0.9)], ['x', -0.2 + 0.25 * sin(f - 2.4)]);
  p.foreArmL.rotation.x = 0.8 + 0.75 * sin(f + 2.6);
  p.foreArmR.rotation.x = 0.8 + 0.75 * sin(f - 2.6);
  kopf(p, 0.05 * sin(f), 0, 0.18 * sin(f - 0.2));
}

// 5. Blechschritt – Roboter rastet Takt für Takt in neue Haltungen ein
const BLECH = [
  // aRx, aRz, fR: rechter Arm; aLx, aLz, fL: linker Arm; ty Oberkörperdrehung; ky/kz Kopf; hy Hüfthöhe
  { aRx: 0, aRz: 0.13, fR: 1.57, aLx: 0, aLz: -0.13, fL: 1.57, ty: 0, ky: 0, kz: 0, hy: 0.94 },
  { aRx: 0, aRz: 1.5, fR: 1.57, aLx: 0, aLz: -0.13, fL: 1.57, ty: -0.25, ky: -0.55, kz: 0, hy: 0.91 },
  { aRx: 0, aRz: 1.5, fR: 1.57, aLx: 0, aLz: -1.5, fL: 1.57, ty: 0, ky: 0, kz: 0, hy: 0.94 },
  { aRx: 1.57, aRz: 1.5, fR: 1.57, aLx: -1.57, aLz: -1.5, fL: 1.57, ty: 0.25, ky: 0.5, kz: 0, hy: 0.91 },
  { aRx: -1.57, aRz: 1.5, fR: 1.57, aLx: 1.57, aLz: -1.5, fL: 1.57, ty: -0.25, ky: -0.5, kz: 0, hy: 0.94 },
  { aRx: 1.57, aRz: 1.5, fR: 1.57, aLx: 1.57, aLz: -1.5, fL: 1.57, ty: 0, ky: 0, kz: 0.25, hy: 0.86 },
  { aRx: 1.5, aRz: 0.05, fR: 0.05, aLx: 1.5, aLz: -0.05, fL: 0.05, ty: 0, ky: 0, kz: -0.25, hy: 0.92 },
  { aRx: 0, aRz: 0.13, fR: 1.57, aLx: 0, aLz: -0.13, fL: 1.57, ty: 0, ky: 0, kz: -0.25, hy: 0.88 },
];
function blechschritt(p, t) {
  grundhaltung(p);
  const TAKT = 0.3, P = TAKT * BLECH.length;
  const u = ((t % P) + P) % P;
  const n = Math.floor(u / TAKT), tau = u - n * TAKT;
  const a = BLECH[(n + BLECH.length - 1) % BLECH.length], b = BLECH[n];
  const f = glatt(tau / 0.1);                        // schnell einrasten
  const zit = 0.05 * sin(tau * 70) * Math.exp(-tau * 25); // Nachzittern
  const v = {};
  for (const k in a) v[k] = a[k] + (b[k] - a[k]) * f;
  p.hips.position.y = v.hy - Math.abs(zit) * 0.3;
  p.torso.rotation.y = v.ty + zit * 0.3;
  beineFest(p, 0.14);
  p.armR.rotation.set(v.aRx, 0, v.aRz + zit);
  p.armL.rotation.set(v.aLx, 0, v.aLz - zit);
  p.foreArmR.rotation.x = v.fR;
  p.foreArmL.rotation.x = v.fL;
  kopf(p, zit, v.ky - p.torso.rotation.y * 0.3, v.kz);
}

// 6. Pizzabäcker – Teig kneten, hochwerfen, über dem Kopf kreisen lassen, fangen mit Ausfallschritt
const PIZZA = [
  [0.00, { hy: 0.9, tx: 0.15, kx: 0.05, aRx: 0.9, aRz: -0.15, fR: 1.25, aLx: 0.9, aLz: 0.15, fL: 1.25, l: 0 }],
  [0.2, { hy: 0.84, tx: 0.22, kx: 0.1, aRx: 0.55, aRz: -0.1, fR: 1.35, aLx: 0.55, aLz: 0.1, fL: 1.35, l: 0 }],
  [0.32, { hy: 0.95, tx: -0.08, kx: 0.5, aRx: 2.75, aRz: 0.05, fR: 0.25, aLx: 2.75, aLz: -0.05, fL: 0.25, l: 0 }],
  [0.44, { hy: 0.93, tx: -0.05, kx: 0.45, aRx: 2.85, aRz: 0.2, fR: 0.45, aLx: 0.6, aLz: -0.55, fL: 0.7, l: 0 }],
  [0.66, { hy: 0.93, tx: -0.05, kx: 0.45, aRx: 2.85, aRz: 0.2, fR: 0.45, aLx: 0.6, aLz: -0.55, fL: 0.7, l: 0 }],
  [0.78, { hy: 0.8, tx: 0.12, kx: 0.05, aRx: 1.15, aRz: -0.15, fR: 1.05, aLx: 1.15, aLz: 0.15, fL: 1.05, l: 1 }],
  [0.9, { hy: 0.81, tx: 0.1, kx: 0, aRx: 1.0, aRz: -0.15, fR: 1.15, aLx: 1.0, aLz: 0.15, fL: 1.15, l: 1 }],
];
function pizzabaecker(p, t) {
  grundhaltung(p);
  const P = 3.0, u = (((t / P) % 1) + 1) % 1;
  const v = schluessel(PIZZA, u);
  // Kneten: kleine Kreise der Hände am Anfang
  const knet = sin(Math.PI * klemm(u / 0.22)) ** 2;
  const kw = TAU * 4 * t / P;
  // Kreisen über dem Kopf (Hüllkurve 0 an den Rändern)
  const dreh_ = sin(Math.PI * klemm((u - 0.38) / 0.34)) ** 2;
  const dw = TAU * 6 * t / P;
  p.hips.position.y = v.hy;
  p.hips.position.z = -0.08 * v.l;
  p.torso.rotation.x = v.tx;
  bein(p, -1, -0.12, 0.08 + 0.2 * v.l, 0.05 * v.l, -0.45 * v.l);
  bein(p, 1, 0.12, -0.08 - 0.3 * v.l);
  p.armR.rotation.set(v.aRx + 0.12 * knet * sin(kw) + 0.16 * dreh_ * sin(dw), 0, v.aRz + 0.12 * knet * cos(kw) + 0.16 * dreh_ * cos(dw));
  p.armL.rotation.set(v.aLx + 0.12 * knet * sin(kw + Math.PI), 0, v.aLz - 0.12 * knet * cos(kw + Math.PI));
  p.foreArmR.rotation.x = v.fR + 0.1 * dreh_ * sin(dw + 1);
  p.foreArmL.rotation.x = v.fL;
  kopf(p, v.kx + 0.06 * dreh_ * sin(dw), 0.12 * dreh_ * cos(dw) - 0.1 * dreh_, 0);
}

// 7. Windmühle – Arme kreisen gegenläufig wie Flügel, Oberkörper dreht mit, Knie federn
function windmuehle(p, t) {
  grundhaltung(p);
  const P = 1.6, w = TAU * t / P;
  p.hips.position.y = 0.87 + 0.035 * cos(2 * w);
  p.torso.rotation.x = 0.14 + 0.05 * sin(2 * w);
  p.torso.rotation.y = 0.3 * sin(w);
  bein(p, -1, -0.22, 0.04);
  bein(p, 1, 0.22, -0.04);
  p.armR.rotation.set(w, 0, 0.42);
  p.armL.rotation.set(w + Math.PI, 0, -0.42);
  p.foreArmR.rotation.x = p.foreArmL.rotation.x = 0.12;
  kopf(p, 0.05 * sin(2 * w), -0.4 * sin(w), 0);
}

// 8. Erntestampfer – Hände in die Hüften, stampfen links/rechts, zweimal über dem Kopf klatschen, Drehung
const HUEFTE_R = [['y', Math.PI / 2], ['z', 0.75], ['x', -0.25]];
const HUEFTE_L = [['y', -Math.PI / 2], ['z', -0.75], ['x', -0.25]];
function erntestampfer(p, t) {
  grundhaltung(p);
  const TAKT = 0.4, P = TAKT * 8;
  const u = ((t % P) + P) % P;
  const n = Math.floor(u / TAKT), tau = (u - n * TAKT) / TAKT;
  let hy = 0.92, hL = 0, hR = 0, zL = 0, zR = 0, dreh_ = 0, klatsch = 0;
  if (n < 4) {
    // stampfen: Fuß langsam heben, schnell aufstampfen, Körper sackt kurz ein
    const hub = tau < 0.6 ? glatt(tau / 0.6) : 1 - klemm((tau - 0.6) / 0.12) ** 2;
    const sack = tau > 0.72 ? sin(Math.PI * klemm((tau - 0.72) / 0.28)) : 0;
    hy = 0.92 - 0.05 * sack;
    if (n % 2 === 0) { hL = 0.2 * hub; zL = -0.1 * hub; } else { hR = 0.2 * hub; zR = -0.1 * hub; }
  } else if (n < 6) {
    // Hüpfer mit Klatschen über dem Kopf
    hy = 0.92 + 0.1 * sin(Math.PI * tau);
    klatsch = sin(Math.PI * tau);
  } else {
    // Drehung mit Trippelschritten
    const v = (u - 6 * TAKT) / (2 * TAKT);
    dreh_ = TAU * glatt(v);
    hy = 0.905 + 0.015 * cos(TAU * 2 * v);
    const s = sin(TAU * 4 * v);
    const huell = sin(Math.PI * v);
    hL = 0.07 * huell * Math.max(0, s) ** 2; hR = 0.07 * huell * Math.max(0, -s) ** 2;
  }
  const k = u / P;
  p.hips.position.y = hy;
  p.hips.rotation.y = dreh_;
  p.torso.rotation.x = 0.02;
  const luft = Math.max(0, hy - 0.94);
  bein(p, -1, -0.13, zL, hL + luft, -0.3 * (hL + luft) * 3);
  bein(p, 1, 0.13, zR, hR + luft, -0.3 * (hR + luft) * 3);
  // Armhaltungen mischen: Hüfte → Klatschen (oben) → ausgebreitet → Hüfte
  const oben = (s) => [['z', s * (Math.PI + 0.28 - 0.45 * klatsch)], ['x', 0.2]];
  const aus = (s) => [['z', s * 1.85], ['x', 0.15]];
  const zuOben = glatt((k - 0.46) / 0.04), zuAus = glatt((k - 0.72) / 0.05), zuHuefte = glatt((k - 0.94) / 0.06);
  for (const [arm, fore, s, hf] of [[p.armR, p.foreArmR, 1, HUEFTE_R], [p.armL, p.foreArmL, -1, HUEFTE_L]]) {
    let fb;
    if (k < 0.72) { drehMisch(arm, hf, oben(s), zuOben); fb = 1.6 + (0.3 - 1.6) * zuOben; }
    else if (k < 0.94) { drehMisch(arm, oben(s), aus(s), zuAus); fb = 0.3 + 0.1 * zuAus; }
    else { drehMisch(arm, aus(s), hf, zuHuefte); fb = 0.4 + 1.2 * zuHuefte; }
    fore.rotation.x = fb;
  }
  kopf(p, n >= 4 && n < 6 ? -0.25 : 0.05, 0, n < 4 ? 0.12 * (n % 2 ? 1 : -1) * sin(Math.PI * tau) : 0);
}

// ---------- Shop-Emotes ----------
const zyklus = (t, P) => (((t / P) % 1) + 1) % 1;
const huelle = (u, a, b, r = 0.06) => glatt((u - a) / r) * (1 - glatt((u - b + r) / r)); // 0 → 1 → 0 zwischen a und b

// 9. Langsamer Applaus – klatscht betont träge und nickt anerkennend
function applaus(p, t) {
  grundhaltung(p);
  const P = 0.95, u = zyklus(t, P), zu = u < 0.2 ? glatt(u / 0.2) : 1 - glatt((u - 0.3) / 0.6), w = TAU * t / (P * 4);
  p.hips.position.set(0.035 * sin(w), 0.915, 0); p.torso.rotation.set(0.05 - 0.03 * zu, 0.06 * sin(w), -0.04 * sin(w));
  beineFest(p, 0.13, -0.05, 0.05);
  const y = 0.32 + 0.6 * zu;
  dreh(p.armR, ['y', y], ['x', 0.62]); dreh(p.armL, ['y', -y], ['x', 0.7]);
  p.foreArmR.rotation.x = 1.25; p.foreArmL.rotation.x = 1.15;
  kopf(p, 0.05 - 0.1 * glatt(1 - Math.abs(u - 0.4) * 3), 0.1 * sin(w), 0.08 * sin(w));
}

// 10. Bizepsschau – Doppelbizeps, dann Seitpose mit angezogenem Arm, im Wechsel
function bizepsschau(p, t) {
  grundhaltung(p);
  const u = zyklus(t, 5.2), f = huelle(u, 0.5, 1, 0.09), puls = 0.09 * Math.max(0, sin(TAU * t / 0.65));
  p.hips.position.y = 0.91 - 0.03 * f; p.hips.rotation.y = -0.65 * f;
  p.torso.rotation.set(0.05 - 0.09 * f, -0.12 * f, 0);
  bein(p, -1, -0.17, 0.05); bein(p, 1, 0.17, -0.04 - 0.12 * f, 0.05 * f, -0.35 * f);
  drehMisch(p.armR, [['y', -Math.PI / 2], ['z', 1.62], ['x', -0.05]], [['y', 1.25], ['x', 0.28]], f);
  drehMisch(p.armL, [['y', Math.PI / 2], ['z', -1.62], ['x', -0.05]], [['y', -1.15], ['x', 0.3]], f);
  p.foreArmR.rotation.x = 2.0 + puls - 0.45 * f; p.foreArmL.rotation.x = 2.0 + puls - 0.6 * f;
  kopf(p, 0.02, 0.55 * f + 0.45 * sin(TAU * t / 2.6) * (1 - f), 0);
}

// 11. Hüftkreisel – Knie federn, Hüfte kreist, ein Finger zeigt zur Decke
function hueftkreisel(p, t) {
  grundhaltung(p);
  const P = 0.86, w = TAU * t / P, u = zyklus(t, P * 8), re = 1 - glatt((u - 0.46) / 0.05) + glatt((u - 0.95) / 0.05);
  p.hips.position.set(0.075 * sin(w), 0.865 + 0.02 * cos(2 * w), 0.05 * cos(w));
  p.hips.rotation.set(0.1 * cos(w), 0.28 * sin(w), 0.1 * sin(w)); p.torso.rotation.set(-0.12 * cos(w), -0.3 * sin(w), -0.16 * sin(w));
  const x = p.hips.position.x, z = p.hips.position.z;
  bein(p, -1, -0.2 - x, 0.1 - z, 0.045 * Math.max(0, sin(w)), -0.4 * Math.max(0, sin(w))); bein(p, 1, 0.2 - x, -0.08 - z, 0.045 * Math.max(0, -sin(w)), -0.4 * Math.max(0, -sin(w)));
  for (const [arm, fore, s, k] of [[p.armR, p.foreArmR, 1, re], [p.armL, p.foreArmL, -1, 1 - re]]) {
    drehMisch(arm, [['z', s * (0.45 + 0.1 * sin(w))], ['x', 0.25 + 0.2 * sin(w)]], [['z', s * 2.55], ['x', 0.25 + 0.08 * sin(2 * w)]], k); fore.rotation.x = 1.05 - 0.9 * k;
  }
  kopf(p, 0.1 * k01(sin(w)), 0.35 * (2 * re - 1), 0.12 * sin(w));
}
const k01 = (x) => (x + 1) / 2;

// 12. Luftgitarre – breite Beine, wilder Anschlag, Kopf nickt, am Ende die große Windmühle
function luftgitarre(p, t) {
  grundhaltung(p);
  const B = 0.42, w = TAU * t / B, u = zyklus(t, B * 12), gross = huelle(u, 0.68, 1, 0.05), W = TAU * 2 * klemm((u - 0.7) / 0.27);
  p.hips.position.set(0.03 * sin(w / 4), 0.84 + 0.025 * cos(w), 0); p.torso.rotation.set(0.16 - 0.28 * gross + 0.05 * cos(w), -0.2, 0.05 * sin(w / 4));
  beineFest(p, 0.26, -0.12, 0.12);
  p.armL.rotation.set(0.72 + 0.12 * gross, 0, -0.75 - 0.06 * sin(w / 2)); p.foreArmL.rotation.x = 1.15 + 0.18 * sin(w / 2);
  const schlag = 0.22 * sin(w * 2);
  drehMisch(p.armR, [['y', 0.95], ['x', 0.12 + schlag * 0.35]], [['x', 0.2 + W], ['z', 0.18]], gross); p.foreArmR.rotation.x = 1.42 + schlag - 1.25 * gross;
  kopf(p, -0.2 + 0.28 * cos(w) * (1 - gross) + 0.3 * gross, 0.3 * (1 - gross), 0.1 * sin(w / 2));
}

// 13. Torjubel – Anlauf, Sprung mit halber Drehung, breite Landung mit Armen nach unten außen
function torjubel(p, t) {
  grundhaltung(p);
  const T = 3.6, s = zyklus(t, T) * T, hoch = klemm((s - 0.45) / 0.62), luft = sin(Math.PI * hoch), ab = glatt((s - 0.1) / 0.3) * (1 - glatt((s - 0.42) / 0.12)), land = glatt((s - 0.98) / 0.1) * (1 - glatt((s - 3.1) / 0.45)), auf = glatt((s - 0.45) / 0.2) * (1 - glatt((s - 0.92) / 0.14));
  const sack = land * Math.exp(-Math.max(0, s - 1.07) * 5) * 0.1, h = 0.42 * luft;
  p.hips.position.y = 0.92 - 0.2 * ab + h - 0.075 * land - sack;
  p.hips.rotation.y = TAU * glatt((s - 0.5) / 0.52);
  p.torso.rotation.set(-0.3 * ab + 0.1 * auf + 0.13 * land, 0, 0);
  const b = 0.11 + 0.22 * land + 0.05 * auf;
  bein(p, -1, -b, 0.02 + 0.12 * auf, Math.max(0, h - 0.06 * auf), -0.6 * auf); bein(p, 1, b, -0.02 - 0.05 * auf, h + 0.1 * auf, -0.6 * auf);
  for (const [arm, fore, q] of [[p.armR, p.foreArmR, 1], [p.armL, p.foreArmL, -1]]) {
    arm.rotation.set(-0.7 * ab + 0.35 * auf - 0.38 * land, 0, q * (0.15 + 2.55 * auf + 0.5 * land)); fore.rotation.x = 0.2 + 0.7 * ab + 0.1 * auf - 0.12 * land;
  }
  kopf(p, 0.12 * land + 0.2 * auf, 0, 0);
}

// 14. Rundtritt – Ausholen, eingesprungene Drehung auf dem Standbein, Fuß auf Kopfhöhe, ruhige Kampfstellung
function rundtritt(p, t) {
  grundhaltung(p);
  const T = 2.6, s = zyklus(t, T) * T, hol = glatt((s - 0.35) / 0.3) * (1 - glatt((s - 0.62) / 0.15)), tritt = glatt((s - 0.66) / 0.2) * (1 - glatt((s - 1.12) / 0.26)), wipp = 0.012 * sin(TAU * s / 0.65);
  p.hips.position.y = 0.885 + wipp - 0.05 * hol + 0.035 * tritt; p.hips.rotation.y = -0.6 - 0.45 * hol + (TAU + 0.45 * hol) * glatt((s - 0.62) / 0.88);
  p.hips.rotation.z = 0.42 * tritt; p.torso.rotation.set(-0.08 * (1 - tritt), -0.3 * hol + 0.3 * tritt, 0.32 * tritt);
  bein(p, -1, -0.13 + 0.05 * tritt, 0.14 * (1 - tritt), 0.0); p.legL.rotation.z -= 0.42 * tritt;
  bein(p, 1, 0.13, -0.16 * (1 - tritt), 0.02 * hol, -0.2 * hol);
  const streck = glatt((s - 0.76) / 0.12) * (1 - glatt((s - 1.05) / 0.16));
  p.legR.rotation.x += (0.35 - p.legR.rotation.x) * tritt; p.legR.rotation.z += (1.55 - p.legR.rotation.z) * tritt; p.shinR.rotation.x += (-1.5 * (1 - streck) - p.shinR.rotation.x) * tritt; p.footR.rotation.x += (-0.5 - p.footR.rotation.x) * tritt; p.footR.rotation.z *= 1 - tritt;
  // Fäuste oben, beim Tritt fliegt der rechte Arm als Gegengewicht nach hinten
  drehMisch(p.armR, [['y', 0.5], ['x', 0.75]], [['z', 0.95], ['x', -0.45]], tritt); p.foreArmR.rotation.x = 1.95 - 1.2 * tritt;
  dreh(p.armL, ['y', -0.45], ['x', 0.95 - 0.1 * tritt]); p.foreArmL.rotation.x = 1.75 + wipp * 4;
  kopf(p, 0, 0.45 * hol - 0.25 * tritt, -0.3 * tritt);
}

// 15. Rückwärtsgleiter – eine Ferse hoch, das andere Bein rutscht flach nach hinten, im Kreis
function rueckwaertsgleiter(p, t) {
  grundhaltung(p);
  const P = 1.3, u = zyklus(t, P), w = TAU * u, halb = u < 0.5, v = glatt((u % 0.5) * 2);
  // gleitender Fuß flach von vorn nach hinten, der andere steht hinten auf der Spitze und senkt sich nach vorn
  const zGleit = -0.17 + 0.36 * v, hStand = 0.085 * (1 - glatt((v - 0.72) / 0.28)), zStand = 0.19 - 0.36 * v;
  p.hips.position.set(0.02 * sin(w), 0.885 + 0.012 * cos(2 * w), 0); p.hips.rotation.y = TAU * zyklus(t, P * 6) ; p.torso.rotation.set(0.07, 0.12 * sin(w), 0.03 * sin(w));
  const a = halb ? -1 : 1; bein(p, a, a * 0.09 - p.hips.position.x, zGleit, 0, 0); bein(p, -a, -a * 0.09 - p.hips.position.x, zStand, hStand, -hStand * 9);
  p.armR.rotation.set(0.42 * sin(w), 0, 0.2); p.armL.rotation.set(-0.42 * sin(w), 0, -0.2); p.foreArmR.rotation.x = 0.55 + 0.25 * sin(w); p.foreArmL.rotation.x = 0.55 - 0.25 * sin(w);
  // zwischendurch eine Hand an die Hutkrempe
  const hut = huelle(zyklus(t, P * 6), 0.55, 0.9, 0.06);
  if (hut > 0) { p.armR.quaternion.slerp(quat(p.armR, [['y', 0.95], ['x', 1.75]]), hut); p.foreArmR.rotation.x += (2.0 - p.foreArmR.rotation.x) * hut; }
  kopf(p, -0.12 - 0.14 * hut + 0.05 * cos(2 * w), 0, 0.1 * sin(w));
}

// 16. Liegestütze – flach am Boden, zwischendurch einarmig
const LIEGE = Math.PI / 2 - 0.2;
function liegestuetze(p, t) {
  grundhaltung(p);
  const P = 1.25, u = zyklus(t, P), tief = (1 - cos(TAU * u)) / 2, ein = huelle(zyklus(t, P * 6), 0.5, 1, 0.05), w = LIEGE + 0.17 * tief;
  // Körper als Brett um die Fußspitzen: Hüfte 0,92 m davon entfernt
  p.hips.rotation.x = -w; p.hips.position.set(0, 0.1 + 0.93 * cos(w), -0.93 * sin(w) + 0.75); p.torso.rotation.x = 0;
  for (const [leg, shin, foot, s] of [[p.legL, p.shinL, p.footL, -1], [p.legR, p.shinR, p.footR, 1]]) { leg.rotation.set(0, 0, s * (0.05 + 0.13 * ein)); shin.rotation.x = -0.02; foot.rotation.x = 0.35; }
  // Schulterhöhe über dem Boden bestimmt die Ellbogenbeugung (Oberarm 0,28, Unterarm 0,27 bis zum Handteller)
  const schulter = p.hips.position.y + 0.48 * cos(w), d = klemm(schulter - 0.03, 0.2, 0.545), g = Math.acos(klemm((0.28 ** 2 + d * d - 0.27 ** 2) / (0.56 * d), -1, 1)), e = Math.acos(klemm((0.27 ** 2 + d * d - 0.28 ** 2) / (0.54 * d), -1, 1));
  p.armR.rotation.set(w - g, 0, 0.12); p.foreArmR.rotation.x = g + e;
  p.armL.rotation.set(w - g, 0, -0.12); p.foreArmL.rotation.x = g + e;
  if (ein > 0) { p.armL.quaternion.slerp(quat(p.armL, [['y', -1.9], ['x', -0.55], ['z', -0.25]]), ein); p.foreArmL.rotation.x += (1.6 - p.foreArmL.rotation.x) * ein; p.torso.rotation.y = -0.06 * ein; }
  p.head.rotation.set(0.75 - 0.2 * tief, 0.25 * sin(TAU * t / (P * 3)), 0);
}

export const EMOTES = [
  { id: 'winken', name: 'Hallo!', rarity: 'common', desc: 'Freundliches Winken mit leichtem Wippen.', pose: winken },
  { id: 'wackelpudding', name: 'Wackelpudding', rarity: 'common', desc: 'Der ganze Körper wabbelt wie Götterspeise.', pose: wackelpudding },
  { id: 'hampelmann', name: 'Hampelmann', rarity: 'uncommon', desc: 'Auf, zu, auf, zu – Fitness im Takt.', pose: hampelmann },
  { id: 'nudelarme', name: 'Nudelarme', rarity: 'uncommon', desc: 'Arme wie frisch gekochte Nudeln, die Hüfte schwingt mit.', pose: nudelarme },
  { id: 'blechschritt', name: 'Blechschritt', rarity: 'rare', desc: 'Abgehackte Roboterbewegungen, Takt für Takt eingerastet.', pose: blechschritt },
  { id: 'pizzabaecker', name: 'Pizzabäcker', rarity: 'rare', desc: 'Teig hoch, drehen, fangen – mit Ausfallschritt.', pose: pizzabaecker },
  { id: 'windmuehle', name: 'Windmühle', rarity: 'epic', desc: 'Arme kreisen wie Mühlenflügel im Sturm.', pose: windmuehle },
  { id: 'erntestampfer', name: 'Erntestampfer', rarity: 'epic', desc: 'Stampfen, klatschen, drehen – Volkstanz zum Erntefest.', pose: erntestampfer },
  { id: 'applaus', name: 'Langsamer Applaus', rarity: 'uncommon', desc: 'Ganz großes Kino. Wirklich. Bravo.', pose: applaus },
  { id: 'liegestuetze', tief: true, name: 'Liegestütze', rarity: 'uncommon', desc: 'Während die anderen nachladen, wird hier trainiert.', pose: liegestuetze },
  { id: 'bizepsschau', name: 'Bizepsschau', rarity: 'rare', desc: 'Links der Berg, rechts der Berg, dazwischen viel Selbstvertrauen.', pose: bizepsschau },
  { id: 'hueftkreisel', name: 'Hüftkreisel', rarity: 'rare', desc: 'Die Hüfte macht, was sie will, der Finger zeigt zur Decke.', pose: hueftkreisel },
  { id: 'luftgitarre', name: 'Luftgitarre', rarity: 'rare', desc: 'Kein Instrument, kein Verstärker, trotzdem viel zu laut.', pose: luftgitarre },
  { id: 'rueckwaertsgleiter', name: 'Rückwärtsgleiter', rarity: 'epic', desc: 'Geht vorwärts und kommt trotzdem hinten an.', pose: rueckwaertsgleiter },
  { id: 'rundtritt', name: 'Rundtritt', rarity: 'epic', desc: 'Der Luftzug allein reicht schon für eine Verwarnung.', pose: rundtritt },
  { id: 'torjubel', name: 'Torjubel', rarity: 'legendary', desc: 'Anlauf, Drehung, Landung. Das Tor davor ist Nebensache.', pose: torjubel },
];

// ---------------------------------------------------------------
// Vorschau: 5 Figuren nebeneinander zu t = 0, 0.3, 0.6, 0.9, 1.2 s (Vorderansicht)
// ---------------------------------------------------------------
const ZEITEN = [0, 0.3, 0.6, 0.9, 1.2];
function vorschau(ctx, id, zeiten = ZEITEN, dreh = Math.PI) {
  const g = new ctx.THREE.Group();
  const e = EMOTES.find((x) => x.id === id);
  zeiten.forEach((t, i) => {
    const f = buildPlayer(ctx);
    f.rotation.y = dreh;
    f.position.x = i * 1.0;
    e.pose(f.userData.parts, t);
    g.add(f);
  });
  g.userData.name = 'Emote ' + e.name;
  return g;
}
export const vorschauEmote = (id, zeiten) => (ctx) => vorschau(ctx, id, zeiten);
export function vorschauWinken(ctx) { return vorschau(ctx, 'winken'); }
export function vorschauWackelpudding(ctx) { return vorschau(ctx, 'wackelpudding'); }
export function vorschauHampelmann(ctx) { return vorschau(ctx, 'hampelmann'); }
export function vorschauNudelarme(ctx) { return vorschau(ctx, 'nudelarme'); }
export function vorschauBlechschritt(ctx) { return vorschau(ctx, 'blechschritt'); }
export function vorschauPizzabaecker(ctx) { return vorschau(ctx, 'pizzabaecker'); }
export function vorschauWindmuehle(ctx) { return vorschau(ctx, 'windmuehle'); }
export function vorschauErntestampfer(ctx) { return vorschau(ctx, 'erntestampfer'); }
