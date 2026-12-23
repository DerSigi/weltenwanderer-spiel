// Lebendige Figuren: Gang aus dem echten Tempo, Übergänge zwischen Haltungen, Stehen mit Gewichtsverlagerung, Blicken und Gesten.
// Je Figur eine Instanz von Leben. Ablauf je Bild: leben.schritt(dt, lage) rechnet Tempo, Schrittphase und Zeitgeber weiter
// (billig, immer aufrufen), leben.pose(…) setzt die Gelenke (nur wenn die Figur zu sehen ist).
// Achsen wie in player.js: Blick -Z, rechts +X. Alles „im Raum der Figur“ meint den Raum von root.
// Posen, die hier nicht vorkommen (fall, prone, slide, down, Fahrzeugsitze …), kommen aus posePlayer und werden weich übergeblendet.
import * as THREE from 'three';
import { M } from './bausatz.js';
import { posePlayer, halteWaffe, armIK } from './player.js';

const { THIGH, SHIN, UPPER_ARM, WRIST, ANKLE_H, HIP, HIPS_Y } = M, TAU = Math.PI * 2, BEIN = THIGH + SHIN, sin = Math.sin, cos = Math.cos;
const klemm = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), misch = (a, b, k) => a + (b - a) * k;
const glatt = (x) => { x = klemm(x); return x * x * (3 - 2 * x); }, stufe = (a, b, x) => glatt((x - a) / (b - a));
const winkel = (a) => Math.atan2(sin(a), cos(a)), nach = (dt, tempo) => 1 - Math.exp(-dt * tempo);

/** Länge eines Doppelschritts (m) zum Tempo. Passt zu den Schrittgeräuschen in main.js. */
export function schrittLaenge(v, ducken = 0) {
  const s = v < 1.4 ? 0.75 + v * 0.4 : v < 4.8 ? 1.31 + (v - 1.4) * 0.468 : Math.min(4.9, 2.9 + (v - 4.8) * 0.59);
  return misch(s, Math.min(1.9, 0.7 + v * 0.48), ducken);
}

const STEHEND = { idle: 1, walk: 1, run: 1, crouch: 1, crouchWalk: 1, aim: 1, glide: 1 };
const TEILE = ['hips', 'torso', 'head', 'armL', 'armR', 'foreArmL', 'foreArmR', 'palmL', 'palmR', 'handR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'];

// Zwischenspeicher, damit im Bildtakt nichts angelegt wird
const E = new THREE.Euler(), qH = new THREE.Quaternion(), qT = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
const vZ = new THREE.Vector3(), vD = new THREE.Vector3(), vU = new THREE.Vector3(), vP = new THREE.Vector3(), aX = new THREE.Vector3(), aY = new THREE.Vector3(), aZ = new THREE.Vector3(), mB = new THREE.Matrix4();
const dreh = (q, nick, gier, roll) => q.setFromEuler(E.set(nick, gier, roll, 'YXZ'));
const WAFFE = { aim: 0, liegt: false, pitch: 0, gier: 0, roll: 0, dy: 0, rueck: 0 };

/** Bein so stellen, dass der Knöchel bei (x, y, z) im Raum der Figur steht; Knie zeigt nach vorn (gier), Fuß bekommt nick/gier. */
export function stelleBein(p, L, x, y, z, nick, gier) {
  const leg = L ? p.legL : p.legR, shin = L ? p.shinL : p.shinR, foot = L ? p.footL : p.footR;
  qA.copy(p.hips.quaternion).invert(); vZ.set(x, y, z).sub(p.hips.position).applyQuaternion(qA).sub(leg.position);
  const d = klemm(vZ.length(), 0.18, BEIN * 0.997); vD.copy(vZ).normalize();
  vP.set(-sin(gier * 0.7) + (L ? -0.09 : 0.09), 0, -1).applyQuaternion(qA); // Knierichtung
  const g = Math.acos(klemm((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)), w = Math.PI - Math.acos(klemm((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  vP.addScaledVector(vD, -vP.dot(vD)).normalize(); vU.copy(vD).multiplyScalar(cos(g)).addScaledVector(vP, sin(g)).normalize();
  aY.copy(vU).negate(); aZ.copy(vP).addScaledVector(vU, -vP.dot(vU)).normalize().negate(); aX.crossVectors(aY, aZ);
  leg.quaternion.setFromRotationMatrix(mB.makeBasis(aX, aY, aZ)); shin.rotation.set(-w, 0, 0);
  foot.quaternion.copy(qB.copy(p.hips.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert()).multiply(dreh(qA, nick, gier, 0));
}

// ---------- Gesten im Stehen ----------
// k = Einblendung 0…1, t = Sekunden seit Beginn, d = Dauer, o = Zusätze (siehe leereZusaetze). l()/r() führen eine Hand zu einem
// Punkt am Oberkörper (x, y, z in Metern: Schulter y 0.40, Hals 0.47, Kopfmitte 0.62, Brust z -0.17), pol = Richtung des Ellbogens.
const hand = (h, k, x, y, z, px, py, pz) => { h.k = k; h.x = x; h.y = y; h.z = z; h.px = px; h.py = py; h.pz = pz; };
const MIT_WAFFE = [
  { d: 3.4, f(t, k, o) { o.wRoll += 0.75 * k; o.wPitch += 0.75 * k; o.wGier -= 0.25 * k; o.wy += 0.05 * k; o.nick -= 0.3 * k; o.kGier += (0.1 + 0.1 * sin(t * 2.2)) * k; } }, // Waffe prüfen
  { d: 3.8, f(t, k, o) { const s = o.seite; o.kGier += s * 1.0 * k; o.tGier += s * 0.38 * k; o.nick += 0.05 * k; } }, // über die Schulter sehen
  { d: 2.6, f(t, k, o) { hand(o.l, k, -0.135, 0.63, -0.03, -1, -0.5, -0.1); o.kRoll += 0.1 * k; o.kGier += 0.18 * k * sin(t * 1.3); } }, // Hand ans Funkgerät
  { d: 2.4, f(t, k, o) { const s = sin(t / 2.4 * TAU); o.heben += 0.028 * k * Math.max(0, s); o.kRoll += 0.2 * k * s; o.tRoll += 0.05 * k * s; } }, // Schultern und Nacken lockern
  { d: 2.8, f(t, k, o) { hand(o.l, k, -0.24 + 0.03 * sin(t * 15), 0.02 + 0.04 * sin(t * 15 + 1), -0.2, -1, -0.4, 0.3); o.nick -= 0.12 * k; } }, // Hand ausschütteln
];
const OHNE_WAFFE = [
  { d: 3.6, f(t, k, o) { const s = 0.02 * sin(t * 2); hand(o.l, k, -0.13, 0.94 + s, -0.04, -1, 0.3, -0.1); hand(o.r, k, 0.13, 0.94 + s, -0.04, 1, 0.3, -0.1); o.tNick += 0.13 * k; o.nick += 0.2 * k; o.hoch += 0.012 * k; } }, // strecken
  { d: 3.0, f(t, k, o) { hand(o.l, k, -0.02, 0.24, -0.33, -1, -0.6, 0); o.nick -= 0.36 * k; o.kGier += 0.12 * k; } }, // auf die Uhr sehen
  { d: 3.2, f(t, k, o) { hand(o.r, k, 0.115, 0.6 + 0.02 * sin(t * 17), 0.125, 1, 0.1, -0.2); o.nick -= 0.14 * k; o.kRoll -= 0.12 * k; } }, // am Hinterkopf kratzen
  { d: 3.4, f(t, k, o) { const s = 0.012 * sin(t * 9); hand(o.l, k, -0.055 + s, 0.16, -0.31, -1, -0.8, 0.2); hand(o.r, k, 0.055 - s, 0.17, -0.31, 1, -0.8, 0.2); o.nick -= 0.3 * k; } }, // Handschuhe richten
  { d: 2.8, f(t, k, o) { const s = sin(t / 2.8 * TAU); o.kRoll += 0.3 * k * s; o.nick -= 0.16 * k * Math.abs(cos(t / 2.8 * TAU)); o.heben += 0.03 * k * Math.max(0, -s); o.tRoll += 0.06 * k * s; } }, // Nacken lockern
  { d: 3.8, f(t, k, o) { const s = o.seite; o.kGier += s * 0.85 * k; o.tGier += s * 0.42 * k; } }, // umsehen
  { d: 3.6, f(t, k, o) { o.tippen = k * Math.max(0, sin(t * 9)); o.nick -= 0.08 * k; } }, // mit dem Fuß tippen
];
const WINKEN = { d: 2.6, f(t, k, o) { hand(o.r, k, 0.36 + 0.07 * sin(t * 11), 0.72, -0.12, 1, -0.6, -0.1); o.kRoll -= 0.08 * k; o.nick += 0.05 * k; } };
// Ruhende Armhaltungen ohne Waffe: hängen lassen, Hände an die Weste, Hände in die Hüfte
const HALTEN = [
  null,
  (k, o) => { hand(o.l, k, -0.115, 0.27, -0.2, -1, -0.75, 0.25); hand(o.r, k, 0.115, 0.27, -0.2, 1, -0.75, 0.25); },
  (k, o) => { hand(o.l, k, -0.235, 0.0, -0.05, -1, -0.1, 0.45); hand(o.r, k, 0.235, 0.0, -0.05, 1, -0.1, 0.45); },
];

export const GESTEN = { MIT_WAFFE, OHNE_WAFFE, HALTEN };

export class Leben {
  /** saat = Zahl je Figur (gleiche Saat, gleiches Verhalten). ruhig = nur Gang und Atmen, keine Gesten (eigener Körper). buehne = Lobby. */
  constructor(parts, saat = 1, { ruhig = false, buehne = false } = {}) {
    this.ruhig = ruhig; this.buehne = buehne; this.z = (Math.abs(saat | 0) * 7919 + 17) >>> 0;
    this.von = TEILE.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
    this.fl = { x: -0.11, z: -0.05, g: 0.14, t: -1, vx: 0, vz: 0, vg: 0 }; this.fr = { x: 0.11, z: 0.06, g: -0.2, t: -1, vx: 0, vz: 0, vg: 0 };
    this.o = { l: { k: 0 }, r: { k: 0 }, seite: 1 }; this.arme = { l: { k: 0 }, r: { k: 0 } };
    this.phase = this.zufall(); this.schritte = 0; this.uhr = this.zufall() * 20;
    this.neu(parts);
  }
  /** Anderer Körper (Skinwechsel) oder neu eingesetzt: ohne Überblenden beginnen. */
  neu(parts) {
    this.parts = parts; this.key = null; this.k = 1; this.kDauer = 0.2; this.stuetzt = false; this.beuge = 0;
    this.vx = this.vz = this.ax = this.az = 0; this.gang = 0; this.ducken = 0; this.aim = 0; this.luft = 0; this.laden = 0; this.nick = 0; this.lauf = 0;
    this.huefte = 0; this.hoehe = 0.93; this.feder = this.federV = 0; this.yaw = null; this.kampf = 0; this.stand = 0; this.prankeT = null; this.stoss = this.treff = 0; this.treffSeite = 1; this.bank = 0;
    this.gewicht = 0; this.gewichtZiel = 0; this.gewichtBis = 0; this.breit = 0; this.blickG = this.blickN = this.zielG = this.zielN = 0; this.blickBis = 0;
    this.geste = null; this.gesteT = 0; this.gesteAb = 2 + this.zufall() * 8; this.arm = 0; this.armK = 0; this.armBis = 4; this.kippG = 0; this.hangX = this.hangZ = 0; this.fallV = 0;
  }
  zufall() { this.z = (this.z + 0x6d2b79f5) >>> 0; let t = Math.imul(this.z ^ (this.z >>> 15), 1 | this.z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  /** Hat geschossen: Waffe in Anschlag, Rückstoß, eine Weile wachsam bleiben. */
  schuss(kraft = 1) { this.aim = Math.max(this.aim, 0.85); this.kampf = 3.5; this.stand = 0; this.stoss = Math.min(1.3, this.stoss + 0.7 * kraft); this.geste = null; }
  /** Messerangriff: kurzer Hieb zur Seite oder Stich nach vorn. */
  hieb(stich) { this.hiebT = 0; this.stich = !!stich; this.hiebSeite = -(this.hiebSeite || -1); this.kampf = 3; this.stand = 0; this.geste = null; }
  /** Zombie: schlurfender Gang mit ausgestreckten Armen. wild = rennt und fuchtelt. */
  alsZombie(wild) { this.zombie = wild ? 2 : 1; this.ruhig = true; return this; }
  /** Zombie holt aus und schlägt zu, ms = Zeit bis zum Treffer. */
  pranke(ms) { this.prankeT = 0; this.prankeD = ms / 1000; this.prankeS = -(this.prankeS || -1); }
  /** Wurde getroffen: kurzes Zusammenzucken. */
  treffer() { this.treff = 1; this.treffSeite = this.zufall() < 0.5 ? -1 : 1; this.kampf = Math.max(this.kampf, 3); this.stand = 0; this.geste = null; }
  winken() { if (!this.geste && !this.bewaffnet) { this.geste = WINKEN; this.gesteT = 0; } }
  get bewaffnet() { return this.parts.handR.children.length > 0; }

  /** lage: { pose, dx, dy, dz = Bewegung in Weltachsen seit dem letzten Bild, yaw, pitch, laden, luft, hangX, hangZ } */
  schritt(dt, lage) {
    if (dt <= 0) return;
    const { pose, yaw } = lage; this.lagePose = pose; this.uhr += dt;
    const dreht = this.yaw === null ? 0 : winkel(yaw - this.yaw), sprung = Math.abs(dreht) > 1.7; this.yaw = yaw;
    let dx = lage.dx || 0, dz = lage.dz || 0; const weit = Math.hypot(dx, dz) > 3; if (weit) dx = dz = 0;
    const c = cos(yaw), s = sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, weg = Math.hypot(lx, lz); // im Raum der Figur
    const k9 = nach(dt, weg / dt < Math.hypot(this.vx, this.vz) * 0.4 ? 16 : 9), vx0 = this.vx, vz0 = this.vz;
    this.vx += (lx / dt - this.vx) * k9; this.vz += (lz / dt - this.vz) * k9;
    this.ax += ((this.vx - vx0) / dt - this.ax) * nach(dt, 6); this.az += ((this.vz - vz0) / dt - this.az) * nach(dt, 6);
    const v = this.v = Math.hypot(this.vx, this.vz), hockt = pose === 'crouch' || pose === 'crouchWalk';
    this.gang += ((v > 0.35 ? 1 : 0) - this.gang) * nach(dt, v > 0.35 ? 13 : 9);
    this.ducken += ((hockt ? 1 : 0) - this.ducken) * nach(dt, 10);
    this.beuge += (Math.abs((hockt ? 1 : 0) - this.ducken) - this.beuge) * nach(dt, 14); // beim Hinhocken und Aufstehen beugt sich der Oberkörper kurz vor
    this.kampf = Math.max(0, this.kampf - dt);
    const zielt = pose === 'aim' || (this.kampf > 2.1 && STEHEND[pose] && !lage.laden && v < 5.5);
    this.aim += ((zielt ? 1 : 0) - this.aim) * nach(dt, zielt ? 16 : 7);
    this.laden += ((lage.laden ? 1 : 0) - this.laden) * nach(dt, 9);
    this.nick += ((lage.pitch || 0) - this.nick) * nach(dt, 16);
    this.lauf = stufe(1.7, 4.2, v) * (1 - this.ducken);
    this.hangX += ((lage.hangX || 0) - this.hangX) * nach(dt, 8); this.hangZ += ((lage.hangZ || 0) - this.hangZ) * nach(dt, 8);
    this.bank += (klemm(dreht / dt * v * 0.008, -0.16, 0.16) - this.bank) * nach(dt, 6);
    // Luft und Landung
    const luft = !!lage.luft && STEHEND[pose];
    if (luft) this.fallV = misch(this.fallV, (lage.dy || 0) / dt, 0.4); else if (this.luft > 0.4 && this.fallV < 0) { this.federV -= Math.min(3.2, -this.fallV * 0.42); this.fallV = 0; }
    this.luft += ((luft ? 1 : 0) - this.luft) * nach(dt, luft ? 11 : 18);
    for (let n = Math.ceil(dt / 0.02), h = dt / n; n > 0; n--) { this.federV += (-this.feder * 190 - this.federV * 19) * h; this.feder += this.federV * h; }
    this.feder = klemm(this.feder, -0.3, 0.05);
    if (this.hiebT != null && (this.hiebT += dt / (this.stich ? 0.7 : 0.42)) >= 1) this.hiebT = null;
    if (this.prankeT != null && (this.prankeT += dt / this.prankeD) > 1.8) this.prankeT = null; // 1 = Treffer, danach zurück
    this.stoss *= Math.exp(-dt * 13); this.treff *= Math.exp(-dt * 6);

    // Schrittphase aus dem zurückgelegten Weg, Zähler für Schrittgeräusche
    if (!luft && v > 0.2) {
      const p0 = this.phase; this.phase += weg / schrittLaenge(v, this.ducken);
      if (Math.floor(p0 * 2) !== Math.floor(this.phase * 2)) this.schritte++;
      if (this.phase > 1000) this.phase -= 1000;
    }
    // Hüfte dreht sich in die Laufrichtung, rückwärts entsprechend gespiegelt
    if (v > 0.35) {
      const r = Math.atan2(-this.vx, -this.vz); this.rueck = Math.abs(r) > (this.rueck ? 1.65 : 1.95);
      const z = klemm((this.rueck ? winkel(r + Math.PI) : r) * 0.6, -0.95, this.bewaffnet ? 0.5 : 0.95); this.huefte += (z - this.huefte) * nach(dt, 9);
    }

    // Füße bleiben im Stand am Boden stehen, auch wenn sich der Blick dreht
    if (sprung || weit) this.fuesseSetzen(); else for (const f of [this.fl, this.fr]) { const cc = cos(dreht), ss = sin(dreht), x = f.x - lx, z = f.z - lz; f.x = x * cc - z * ss; f.z = x * ss + z * cc; f.g -= dreht; if (f.t >= 0) { const a = f.vx - lx, b = f.vz - lz; f.vx = a * cc - b * ss; f.vz = a * ss + b * cc; f.vg -= dreht; } }
    if (this.luft > 0.3 || pose === 'glide' || pose === 'fall') for (const f of [this.fl, this.fr]) { const z = this.fussZiel(f === this.fl); f.x = z[0]; f.z = z[1]; f.g = z[2]; f.t = -1; } // in der Luft wandern die Füße mit
    if (this.gang > 0.5 && Math.hypot(this.fl.x, this.fl.z) > 1.5) this.fuesseSetzen(); // Figur war nicht zu sehen
    this.stehen(dt, pose);
  }
  fussZiel(L) { // Ruheplatz eines Fußes im Raum der Figur: [x, z, gier]
    const w = this.bewaffnet, d = this.ducken, b = this.breit, Z = this._z ??= [0, 0, 0];
    if (L) { Z[0] = misch(-0.12 - b, -0.13, d); Z[1] = misch(w ? -0.12 : -0.03 - b, -0.26, d); Z[2] = misch(0.16 + b, 0.05, d); }
    else { Z[0] = misch(0.12 + b, 0.14, d); Z[1] = misch(w ? 0.12 + b : 0.03 + b, 0.2, d); Z[2] = misch(w ? -0.5 : -0.24 - b, -0.25, d); }
    return Z;
  }
  fuesseSetzen() { for (const f of [this.fl, this.fr]) { const z = this.fussZiel(f === this.fl); f.x = z[0]; f.z = z[1]; f.g = z[2]; f.t = -1; } this.huefte = 0; }
  stehen(dt, pose) {
    const steht = this.v < 0.35 && this.luft < 0.3;
    this.stand = steht && STEHEND[pose] ? this.stand + dt : 0;
    if (steht) {
      let schlimm = null, wert = 0.13;
      for (const f of [this.fl, this.fr]) {
        const z = this.fussZiel(f === this.fl);
        if (f.t >= 0) { // Fuß setzt gerade um
          f.t = Math.min(1, f.t + dt / 0.3); const k = glatt(f.t); f.x = misch(f.vx, z[0], k); f.z = misch(f.vz, z[1], k); f.g = f.vg + winkel(z[2] - f.vg) * k; if (f.t >= 1) f.t = -1; wert = 9; continue;
        }
        const e = Math.hypot(f.x - z[0], f.z - z[1]) + Math.abs(winkel(f.g - z[2])) * 0.24; if (e > wert) { wert = e; schlimm = f; }
      }
      if (schlimm) { schlimm.t = 0; schlimm.vx = schlimm.x; schlimm.vz = schlimm.z; schlimm.vg = schlimm.g; }
      const zl = this.fussZiel(true)[2], zr = this.fussZiel(false)[2], h = (winkel(this.fl.g - zl) + winkel(this.fr.g - zr)) / 2;
      this.huefte += (klemm(h, -1, 1) - this.huefte) * nach(dt, 9);
    }
    if (this.ruhig) return;
    // Gewicht verlagern, Stand gelegentlich wechseln
    if (this.uhr > this.gewichtBis) { this.gewichtBis = this.uhr + 3.5 + this.zufall() * 5; this.gewichtZiel = this.stand > 1 ? (this.gewicht > 0 ? -1 : 1) * (0.55 + this.zufall() * 0.45) : 0; if (this.stand > 3 && this.zufall() < 0.45) this.breit = this.zufall() * 0.09; }
    if (!steht) this.gewichtZiel = 0; this.gewicht += (this.gewichtZiel - this.gewicht) * nach(dt, 2.2);
    // Blick wandert: kurz verweilen, dann rasch zum nächsten Punkt
    const ruhe = this.stand > 2.5 && this.kampf <= 0 && this.aim < 0.1 && this.laden < 0.1;
    if (this.uhr > this.blickBis) {
      this.blickBis = this.uhr + 0.9 + this.zufall() * 3.4; const w = ruhe ? (this.buehne ? 0.4 : 0.75) : 0.16;
      this.zielG = this.zufall() < 0.35 ? 0 : (this.zufall() * 2 - 1) * w; this.zielN = (this.zufall() - 0.55) * (ruhe ? 0.26 : 0.08);
    }
    const kb = nach(dt, 7); this.blickG += (this.zielG - this.blickG) * kb; this.blickN += (this.zielN - this.blickN) * kb;
    // Gesten und Armhaltung
    if (this.geste) { this.gesteT += dt; if (this.gesteT >= this.geste.d || !steht || (this.aim > 0.3 || this.laden > 0.3)) this.geste = null; }
    else if (ruhe && this.ducken < 0.3 && this.uhr > 0 && (this.gesteAb -= dt) <= 0) {
      const l = this.bewaffnet ? MIT_WAFFE : OHNE_WAFFE; let i = Math.floor(this.zufall() * l.length); if (l[i] === this.letzte) i = (i + 1) % l.length;
      this.geste = this.letzte = l[i]; this.gesteT = 0; this.gesteAb = (this.buehne ? 4 : 6) + this.zufall() * 9; this.o.seite = this.zufall() < 0.5 ? -1 : 1;
    }
    if (this.uhr > this.armBis) { this.armBis = this.uhr + 7 + this.zufall() * 10; this.armNeu = ruhe ? Math.floor(this.zufall() * 3) : 0; }
    const an = ruhe && this.arm && this.arm === this.armNeu && !this.bewaffnet && this.ducken < 0.2; this.armK += ((an ? 1 : 0) - this.armK) * nach(dt, an ? 4 : 6);
    if (this.armK < 0.03 && this.armNeu !== undefined) this.arm = this.armNeu;
  }

  // ---------- Überblenden ----------
  /** Läuft seit dem letzten Aufruf eine andere Haltung, wird aus der jetzigen Gelenkstellung weich hinübergeblendet. */
  wechsel(key, dauer) {
    if (key === this.key) return; const erst = this.key === null, vor = this.key; this.key = key; this.stuetzt = !erst && (key === 'prone' && vor === 'steh' || key === 'steh' && vor === 'prone'); if (this.stuetzt) dauer = 0.48; if (erst) { this.k = 1; return; }
    TEILE.forEach((n, i) => { const p = this.parts[n]; this.von[i].p.copy(p.position); this.von[i].q.copy(p.quaternion); }); this.k = 0; this.kDauer = dauer;
  }
  blenden(dt) {
    if (this.k >= 1) return; this.k = Math.min(1, this.k + dt / this.kDauer); const k = glatt(this.k);
    TEILE.forEach((n, i) => { const p = this.parts[n], v = this.von[i]; p.position.lerpVectors(v.p, p.position, k); p.quaternion.copy(qA.copy(v.q).slerp(p.quaternion, k)); });
    if (this.stuetzt) this.stuetzen(this.parts, sin(this.k * Math.PI));
  }
  /** Zwischen Hocken und Liegen: linke Hand geht zum Boden und trägt, der Kopf bleibt oben, Knie und Füße bleiben über dem Boden. */
  stuetzen(p, b) {
    let tief = 0;
    for (const [leg, shin] of [[p.legL, p.shinL], [p.legR, p.shinR]]) {
      const knie = vZ.set(0, -THIGH, 0).applyQuaternion(leg.quaternion).add(leg.position).applyQuaternion(p.hips.quaternion).y + p.hips.position.y;
      const fuss = knie + vD.set(0, -SHIN, 0).applyQuaternion(shin.quaternion).applyQuaternion(leg.quaternion).applyQuaternion(p.hips.quaternion).y;
      tief = Math.max(tief, 0.08 - knie, 0.1 - fuss);
    }
    p.hips.position.y += tief * klemm(b * 3); p.head.rotation.x += 0.25 * b;
    // Von der Waffe zum Boden links vorn: Handgelenk und Ellbogen wandern im Raum des Oberkörpers, so knickt der Arm unterwegs nicht um
    const k = glatt(b), arm = p.armL, fore = p.foreArmL; vD.set(0, -UPPER_ARM, 0).applyQuaternion(arm.quaternion); // Ellbogen
    vU.set(0, -WRIST, 0).applyQuaternion(fore.quaternion).applyQuaternion(arm.quaternion).add(vD); aX.copy(vD).addScaledVector(vU, -vD.dot(vU) / Math.max(1e-6, vU.lengthSq())).normalize(); vU.add(arm.position);
    qH.copy(p.hips.quaternion).multiply(p.torso.quaternion);
    vP.copy(p.torso.position).applyQuaternion(p.hips.quaternion).add(p.hips.position); vZ.copy(p.armL.position).applyQuaternion(qH).add(vP);
    vZ.set(vZ.x - 0.1, 0.05, vZ.z - 0.16).sub(vP).applyQuaternion(qH.invert());
    const weit = misch(vU.distanceTo(arm.position), Math.min(vZ.distanceTo(arm.position), (UPPER_ARM + WRIST) * 0.98), k); vU.lerp(vZ, k).sub(arm.position).setLength(weit).add(arm.position); // im Bogen um die Schulter
    armIK(arm, fore, vU, aX.lerp(vP.set(-1, 0.2, 0.3), k)); p.palmL.quaternion.slerp(qA.identity(), k);
  }
  /** Fremde Pose (Emote): fn setzt die Gelenke, hier wird nur übergeblendet. */
  fremd(dt, key, fn) { this.wechsel(key, 0.3); fn(); this.blenden(dt); this.stand = 0; }
  /** Pose setzen. dt = Zeit seit dem letzten pose-Aufruf. */
  pose(dt, pose = this.lagePose) {
    const p = this.parts;
    if (STEHEND[pose]) { this.wechsel(pose === 'glide' ? 'glide' : 'steh', 0.26); this.aufrecht(p, pose === 'glide'); }
    else {
      this.wechsel(pose.startsWith('down') ? 'down' : pose, pose === 'slide' ? 0.16 : 0.32);
      posePlayer(p, pose, this.uhr, this.laden > 0.5 ? this.nick * 0.4 : this.nick);
      if (pose === 'prone') this.kriechen(p);
    }
    this.blenden(dt);
  }
  /** Bauchlage: Beine schieben beim Robben abwechselnd, sonst atmet nur der Rücken. */
  kriechen(p) {
    const w = this.phase * TAU * 1.4, k = this.gang, l = Math.max(0, sin(w)) * k, r = Math.max(0, -sin(w)) * k;
    p.legL.rotation.z -= 0.55 * l; p.shinL.rotation.x -= 0.4 * l; p.legR.rotation.z += 0.55 * r; p.shinR.rotation.x -= 0.25 * r; p.hips.rotation.z += 0.07 * sin(w) * k; p.head.rotation.z += -0.06 * sin(w) * k;
    if (!k || k < 0.05) { p.head.rotation.y += this.blickG * 0.5; p.footL.rotation.x += 0.08 * sin(this.uhr * 0.7); }
  }

  aufrecht(p, haengt) {
    const o = this.zusaetze(), u = this.uhr, w = this.bewaffnet, g = this.gang * (1 - this.luft) * (haengt ? 0 : 1), d = this.ducken, l = this.lauf, a = this.aim, v = this.v, sp = stufe(5, 7.4, v) * g;
    const still = 1 - this.gang, atem = sin(u * (1.55 + this.kampf * 0.25)) * (1 + this.kampf * 0.3), ph = this.phase, w1 = ph * TAU;
    for (const n of TEILE) { const q = p[n]; if (q.userData.rest) q.position.copy(q.userData.rest); if (q.userData.restRot) q.rotation.copy(q.userData.restRot); else q.rotation.set(0, 0, 0); }
    p.handR.rotation.set(-Math.PI / 2, 0, 0);

    // --- Becken ---
    const T = misch(0.8, 1, d), LG = schrittLaenge(Math.max(v, 0.3), d), stand = klemm(T / LG, 0.2, 0.62), spann = Math.min(T, LG * stand);
    const mitte = cos((ph - stand / 2) * TAU * 2), gew = this.gewicht * still * (1 - d);
    const hg = this.huefte - cos(w1) * misch(0.09, 0.15, l) * g + (w ? -0.12 : 0.04) * still;
    const hr = -sin(w1 + 0.3) * 0.045 * g * (1 - d * 0.5) - gew * 0.055 + this.bank * 0.5;
    dreh(qH, (-0.05 * l - 0.05 * d) * g, hg, hr); p.hips.quaternion.copy(qH);
    const fx = (this.fl.x + this.fr.x) / 2, fz = (this.fl.z + this.fr.z) / 2;
    // Am Gleiter hängt der Körper fest im Gurt (Ursprung der Figur)
    const hx = haengt ? 0 : misch(fx + gew * 0.055 + 0.006 * sin(u * 0.63), -sin(w1) * misch(0.022, 0.012, l), g), hz = haengt ? 0 : misch(fz, 0, g);
    let hy = misch(misch(0.935, 0.905, l * g) - sp * 0.02 + mitte * misch(0.014, -0.036, l) * g, 0.6 + mitte * 0.012 * g, d) + this.feder - Math.abs(gew) * 0.008 + atem * 0.002 + o.hoch - this.treff * 0.03;

    // --- Füße: Gangbahn und fester Stand gemischt ---
    const rx = v > 0.05 ? this.vx / v : 0, rz = v > 0.05 ? this.vz / v : -1, vorw = klemm(-(rx * sin(this.huefte) + rz * cos(this.huefte)), -1, 1);
    let grenze = 9;
    for (let i = 0; i < 2; i++) {
      const L = i === 0, f = L ? this.fl : this.fr, q = L ? A : B, x = (ph + (L ? 0 : 0.5)) % 1, vorn = spann * misch(0.47, 0.4, l);
      // Gangbahn entlang der Laufrichtung
      let s, h = 0, nk, last;
      if (x < stand) { const e = x / stand; s = vorn - spann * e; last = Math.min(1, e * 8, (1 - e) * 5); nk = misch(0.3, 0.06, l) * (1 - stufe(0, 0.22, e)) - misch(0.62, 0.85, l) * Math.pow(klemm((e - 0.5) / 0.5), 2); }
      else {
        const e = (x - stand) / (1 - stand), m = -spann * (1 - stand) / stand * 0.3, e2 = e * e, e3 = e2 * e; last = 0;
        s = (2 * e3 - 3 * e2 + 1) * (vorn - spann) + (e3 - 2 * e2 + e) * m + (3 * e2 - 2 * e3) * vorn + (e3 - e2) * m;
        h = misch(misch(0.05, 0.2, l) + sp * 0.2, 0.09, d) * sin(Math.PI * Math.pow(e, 0.75)) * klemm(v / 1.2, 0.4, 1);
        nk = misch(-misch(0.62, 0.85, l), misch(0.3, 0.06, l), stufe(0.15, 0.95, e)) - l * 0.45 * sin(Math.PI * Math.min(1, e * 1.7));
      }
      nk *= Math.max(0, vorw) * 0.7 + 0.3; if (vorw < 0 && nk > 0) nk *= 0.2;
      const br = (L ? -1 : 1) * misch(misch(0.085, 0.05, l), 0.12, d), gh = cos(this.huefte), gs = sin(this.huefte);
      let X = br * gh + rx * s, Z = -br * gs + rz * s, H = h, N = nk, G = this.huefte + (L ? 0.07 : -0.07);
      // Stand: Umsetzen hebt den Fuß kurz an, beim Ducken steht der hintere Fuß auf dem Ballen
      const hebt = f.t >= 0 ? sin(Math.PI * f.t) : 0;
      X = misch(f.x, X, g); Z = misch(f.z, Z, g); H = misch(hebt * 0.055, H, g); N = misch(-0.25 * hebt - (L ? 0 : 0.6 * d) - Math.max(0, (L ? gew : -gew)) * 0.12 + (L ? 0 : 0.28 * o.tippen), N, g); G = f.g + winkel(G - f.g) * g;
      if (g > 0.5) { f.x = X; f.z = Z; f.g = G; f.t = -1; } // beim Anhalten steht der Fuß dort, wo er gerade ist
      if (this.luft > 0.01) { const y = this.luft; X = misch(X, (L ? -0.1 : 0.12), y); Z = misch(Z, L ? -0.24 : 0.2, y); H = misch(H, L ? 0.26 : 0.16, y); N = misch(N, L ? -0.25 : -0.75, y); }
      if (haengt) { X = L ? -0.1 : 0.1; Z = (L ? -0.1 : 0.06) + 0.05 * sin(u * 1.7 + i * 1.3); H = 0.07 + 0.03 * sin(u * 1.3 + i * 2); N = -0.55; G = L ? 0.1 : -0.1; }
      // Knöchel über der Sohle: um den Ballen bzw. die Ferse gekippt
      const n = Math.abs(N), hinten = N < 0 ? 0.12 - (0.12 * cos(n) - ANKLE_H * sin(n)) : 0, boden = haengt ? 0 : klemm(this.hangX * X + this.hangZ * Z, -0.32, 0.32) * (1 - this.luft);
      q.x = X - sin(G) * hinten; q.z = Z - cos(G) * hinten; q.y = H + ANKLE_H * cos(n) + (N < 0 ? 0.12 : 0.05) * sin(n) + boden; q.n = N + (1 - klemm(H * 8)) * Math.atan(-this.hangZ) * (haengt ? 0 : 0.9); q.g = G;
      const traegt = misch(hebt ? 0 : 1, last, g) * (1 - this.luft);
      if (traegt > 0) { const hor = Math.hypot(q.x - hx - (L ? -HIP[0] : HIP[0]), q.z - hz), m = q.y + Math.sqrt(Math.max(0.05, (BEIN * 0.992) ** 2 - hor * hor)) - HIP[1]; grenze = Math.min(grenze, m + (1 - traegt) * 0.2); }
    }
    hy = Math.min(hy, grenze); if (haengt) hy = HIPS_Y;
    p.hips.position.set(hx, hy, hz);
    stelleBein(p, true, A.x, A.y, A.z, A.n, A.g); stelleBein(p, false, B.x, B.y, B.z, B.n, B.g);

    // --- Oberkörper: im Raum der Figur vorgeben, damit er ruhig über dem Becken steht ---
    const vorR = -this.vz, neig = -(misch(0.02, 0.1, l) + sp * 0.17) * klemm(vorR / Math.max(v, 0.5), -0.5, 1) * g + klemm(this.az * 0.012, -0.13, 0.16);
    const ruhig = this.stand > 0 ? stufe(1.6, 3.2, this.stand) * (1 - a) * (1 - this.laden) * (this.kampf > 0 ? 0 : 1) * (this.ruhig ? 0 : 1) * (1 - d * 0.6) : 0;
    const tn = neig - 0.02 - 0.3 * d - 0.06 * a + atem * 0.011 - this.luft * 0.1 + o.tNick + this.nick * misch(w ? 0.55 : 0.4, 0.75, a) - this.treff * 0.22 + this.stoss * 0.05 + this.feder * 1.1 - 0.24 * this.beuge * (1 - a * 0.6) + mitte * 0.012 * l * g;
    const tg = (w ? misch(-0.42 * (1 - ruhig * 0.55), -0.5, a) * (1 - sp * 0.35) : 0) + cos(w1) * misch(0.07, w ? 0.09 : 0.2, l) * g + this.blickG * 0.28 * (1 - a) + o.tGier + this.treff * 0.3 * this.treffSeite + hg * (w ? 0.12 : 0.3) * still;
    const tr = gew * 0.03 - hr * 0.35 + this.bank + klemm(-this.ax * 0.008, -0.1, 0.1) + o.tRoll;
    dreh(qT, tn, tg, tr); p.torso.quaternion.copy(qA.copy(qH).invert()).multiply(qT);

    // --- Kopf: hält den Blick, wandert im Stehen ---
    const kg = klemm(this.blickG * (1 - a) + o.kGier, -1.15, 1.15), kn = this.nick * 0.85 + this.blickN * (1 - a) + o.nick - this.treff * 0.25 - 0.32 * this.laden + atem * 0.004;
    dreh(qB, kn, tg + klemm(kg - tg, -1.15, 1.15), -0.16 * a * (w ? 1 : 0) + o.kRoll + tr * 0.3); p.head.quaternion.copy(qA.copy(qT).invert()).multiply(qB);

    // --- Arme ---
    const heb = atem * 0.0035 + o.heben + this.luft * 0.03; p.armL.position.y += heb; p.armR.position.y += heb;
    if (haengt) { // Hände in den Steuerschlaufen (tragegurte in vehicles/schirm.js, Gleiter sitzt 1,45 m über den Füßen)
      const y = 1.87 - p.hips.position.y - p.torso.position.y + 0.012 * sin(u * 1.1);
      hand(o.l, 1, -0.3, y, -0.19, -1, -0.35, -0.1); hand(o.r, 1, 0.3, y, -0.19, 1, -0.35, -0.1); this.fuehre(p, true, o.l); this.fuehre(p, false, o.r); return;
    }
    if (w) {
      const wippe = sin(w1 * 2 + 0.6) * g, q = cos(w1) * g, lad = this.laden;
      WAFFE.aim = a; WAFFE.pitch = this.nick * (1 - ruhig * 0.6) * (1 - lad * 0.6) - ruhig * 0.55 - sp * 0.42 + lad * 0.28 + this.stoss * 0.07 + o.wPitch + 0.02 * wippe * (1 - a);
      WAFFE.gier = ruhig * 0.42 + sp * 0.75 + l * g * (1 - sp) * (1 - a) * 0.16 + 0.05 * q * (1 - a) + o.wGier + lad * 0.15; WAFFE.roll = -sp * 0.2 + lad * 0.4 + o.wRoll - 0.04 * q * (1 - a);
      WAFFE.dy = -0.03 * l * g * (1 - a) + atem * 0.004 + 0.012 * wippe * (1 - a * 0.7) + o.wy - ruhig * 0.02 + this.feder * 0.15; WAFFE.rueck = this.stoss * 0.045;
      WAFFE.hieb = this.hiebT ?? 0; WAFFE.stich = this.stich; WAFFE.seite = this.hiebSeite || 1;
      halteWaffe(p, WAFFE);
      if (lad > 0.02) { // linke Hand holt ein Magazin vom Gürtel und führt es zur Waffe
        const c = (u * 0.75) % 1, k = c < 0.5 ? stufe(0.05, 0.4, c) : 1 - stufe(0.55, 0.9, c);
        hand(o.l, Math.max(o.l.k, lad), misch(0.03, -0.17, k), misch(0.12, -0.03, k), misch(-0.36, -0.2, k), -0.7, -1, 0.1);
      }
    } else {
      const A1 = misch(0.42, 0.8, l) * g * klemm(v / 1.3) * (this.rueck ? -0.6 : 1), sw = cos(w1 - 0.25), k = A1 * sw, bg = misch(0.22, 1.4, l * g) + 0.5 * d + this.luft * 0.4, vor = misch(0.03, 0.02, l) + 0.5 * d + 0.25 * this.luft;
      const ab = 0.24 + 0.05 * d + this.luft * 0.55 + sp * 0.05, pend = 0.03 * sin(u * 0.9) * still;
      p.armL.rotation.set(vor - k + pend, 0.25 * l * g, -ab - (o.heben || 0) * 2 + tr * 0.5); p.armR.rotation.set(vor + k - pend * 0.7, -0.25 * l * g, ab + (o.heben || 0) * 2 + tr * 0.5);
      p.foreArmL.rotation.set(bg - k * 0.45, 0, 0.22 * l * g); p.foreArmR.rotation.set(bg + k * 0.45, 0, -0.22 * l * g);
      p.palmL.rotation.x = 0.12 + 0.05 * sin(u * 0.8); p.palmR.rotation.x = 0.12 + 0.05 * sin(u * 0.8 + 1);
      if (this.arm && this.armK > 0.01) { HALTEN[this.arm](glatt(this.armK), this.arme); this.fuehre(p, true, this.arme.l); this.fuehre(p, false, this.arme.r); }
    }
    if (o.l.k > 0.01) this.fuehre(p, true, o.l); if (o.r.k > 0.01) this.fuehre(p, false, o.r);
  }
  /** Hand weich zu einem Punkt am Oberkörper führen. */
  fuehre(p, L, h) {
    const arm = L ? p.armL : p.armR, fore = L ? p.foreArmL : p.foreArmR, palm = L ? p.palmL : p.palmR; qH.copy(arm.quaternion); qT.copy(fore.quaternion); qB.copy(palm.quaternion);
    armIK(arm, fore, vZ.set(h.x, h.y, h.z), vP.set(h.px, h.py, h.pz));
    qA.copy(arm.quaternion); arm.quaternion.copy(qH.slerp(qA, h.k)); qA.copy(fore.quaternion); fore.quaternion.copy(qT.slerp(qA, h.k)); palm.quaternion.copy(qB.slerp(qA.identity(), h.k));
  }
  schlurfen(o) {
    const u = this.uhr, w = this.phase * TAU, g = this.gang, wild = this.zombie === 2, a = this.saatW ??= this.zufall(), b = this.saatB ??= this.zufall();
    o.tNick -= (wild ? 0.3 : 0.16 + 0.1 * a) * (0.6 + 0.4 * g); o.tRoll += (0.05 + 0.08 * b) * sin(w) * g + 0.05 * sin(u * 0.8 + a * 9); o.tGier += (a - 0.5) * 0.3; o.nick += wild ? 0.25 : 0.1; o.kRoll += (a - 0.5) * 0.55 + 0.12 * sin(u * 1.3 + b * 9); o.kGier += 0.12 * sin(u * 0.9 + a * 5);
    const f = wild ? 0.13 : 0.035, y = 0.36 + 0.14 * a, ym = 0.36 + 0.14 * b, sw = wild ? w : u * 1.7 + a * 6;
    hand(o.l, 0.95, -0.17, y + f * sin(sw), -0.5 + f * 0.7 * cos(sw), -1, -0.7, 0.2); hand(o.r, 0.95, 0.17, ym + f * sin(sw + 2.6), -0.47 - 0.05 * b + f * 0.7 * cos(sw + 2.6), 1, -0.7, 0.2);
    if (this.prankeT == null) return;
    // Hieb: Arme hoch und zurück, dann schnell nach vorn unten
    const t = this.prankeT, hoch = stufe(0, 0.6, t) * (1 - stufe(0.72, 1, t)), schlag = stufe(0.72, 1, t) * (1 - stufe(1.2, 1.8, t)), l = this.prankeS > 0 ? o.l : o.r, r = this.prankeS > 0 ? o.r : o.l;
    for (const [h, k] of [[l, 1], [r, 0.55]]) { h.y += (0.42 * hoch - 0.12 * schlag) * k; h.z += (0.22 * hoch - 0.12 * schlag) * k; h.x *= 1 - 0.5 * schlag * k; } o.tNick += 0.16 * hoch - 0.3 * schlag; o.nick += 0.15 * schlag; o.tGier += this.prankeS * (0.25 * hoch - 0.3 * schlag);
  }
  zusaetze() {
    const o = this.o; o.l.k = o.r.k = o.wRoll = o.wPitch = o.wGier = o.wy = o.nick = o.kGier = o.kRoll = o.tGier = o.tNick = o.tRoll = o.heben = o.hoch = o.tippen = 0;
    if (this.zombie) this.schlurfen(o);
    if (this.geste) { const t = this.gesteT, d = this.geste.d; this.geste.f(t, stufe(0, 0.55, t) * (1 - stufe(d - 0.6, d, t)), o); }
    return o;
  }
}
const A = { x: 0, y: 0, z: 0, n: 0, g: 0 }, B = { x: 0, y: 0, z: 0, n: 0, g: 0 };
