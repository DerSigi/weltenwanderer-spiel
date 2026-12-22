// Nachlade-Animationen für die Waffe in der Hand (Ich-Perspektive).
// Jede Waffe hat in weapons.js eine Art `rl`. Ein Plan beschreibt pro Art:
//  - pose(k): Versatz/Drehung der Waffe bei Fortschritt k (0..1),
//  - steps: Zeitpunkte für Geräusche und sichtbare Teile (neues Magazin, Hülsen, Patrone),
//  - raus/mag: Weg des alten bzw. neuen Magazins (0 = sitzt, 1 = weit weg),
//  - offen/trommel/knick/deckel: Stellung von Verschluss oder Schlitten, Trommel, Läufen, Deckel (0..1),
//  - hand/rechts: wohin die linke/rechte Hand greift, als Liste [von, bis, Ziel] (egoWaffe.js bewegt die Hände).
// Bewegt werden die echten Untergruppen des Waffenmodells ('magazin', 'schlitten', 'verschluss', 'pumpe', 'trommel', 'laeufe').
// Taktisches Nachladen (Magazin nicht leer) spart das Durchladen und ist kürzer.
import * as THREE from 'three';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, k) => { const x = clamp01((k - a) / (b - a)); return x * x * (3 - 2 * x); };
// Hoch und wieder runter zwischen a und b (für Ruckler beim Einrasten usw.)
const bump = (a, b, k) => { if (k <= a || k >= b) return 0; return Math.sin((k - a) / (b - a) * Math.PI); };
// Grundhaltung: zwischen in und out gehalten, sonst 0
const hold = (k, i0, i1, o0, o1) => smooth(i0, i1, k) * (1 - smooth(o0, o1, k));

/** Zeit für dieses Nachladen. ammo = Patronen noch im Magazin. */
export function reloadDuration(def, ammo) {
  if (def.rl === 'shell') return def.reload;               // pro Patrone
  if (ammo > 0 && !['revolver', 'break'].includes(def.rl)) return def.reload * 0.82; // taktisch: kein Durchladen
  return def.reload;
}

// Weg der Hand beim Einlegen einzelner Patronen: 1 = weit weg, 0 = Patrone sitzt (zu den Zeiten t)
function ladeWeg(k, t, vor) {
  if (k <= t[0]) return 1 - smooth(t[0] - vor, t[0], k);
  for (let i = 1; i < t.length; i++) if (k <= t[i]) return 0.55 * Math.sin((k - t[i - 1]) / (t[i] - t[i - 1]) * Math.PI);
  return smooth(t[t.length - 1], t[t.length - 1] + 0.1, k);
}

// Zeitpunkte (k) pro Art. tac = taktisch (Magazin nicht leer).
const PLANS = {
  mag: (tac) => ({
    steps: [{ k: 0.16, s: 'out' }, { k: 0.3, show: 'mag' }, { k: tac ? 0.62 : 0.52, s: 'in', hide: 'mag' }, ...(tac ? [] : [{ k: 0.72, s: 'rack' }])],
    pose(k) {
      const h = hold(k, 0, 0.16, tac ? 0.75 : 0.84, 1), ins = tac ? 0.62 : 0.52;
      return { x: -0.055 * h, y: 0.05 * h + 0.018 * bump(ins - 0.02, ins + 0.08, k) - 0.02 * bump(0.14, 0.24, k),
        z: -0.05 * h + (tac ? 0 : 0.025 * bump(0.68, 0.8, k)), rx: 0.3 * h + (tac ? 0 : 0.06 * bump(0.68, 0.8, k)), ry: 0.16 * h, rz: -0.55 * h + (tac ? 0 : 0.5 * smooth(0.58, 0.67, k) * h) };
    },
    mag: (k) => { const ins = tac ? 0.62 : 0.52; return 1 - smooth(0.3, ins, k); }, // 1 = weit unten, 0 = eingesetzt
    raus: (k) => smooth(0.15, 0.29, k), offen: (k) => tac ? 0 : smooth(0.665, 0.715, k) * (1 - smooth(0.745, 0.765, k)),
    hand: tac ? [[0.01, 0.13, 'magazin'], [0.67, 0.86, 'vorn']] : [[0.01, 0.13, 'magazin'], [0.555, 0.66, 'verschluss'], [0.775, 0.93, 'vorn']],
  }),
  pistol: (tac) => ({
    steps: [{ k: 0.18, s: 'out' }, { k: 0.3, show: 'mag' }, { k: 0.6, s: 'in', hide: 'mag' }, ...(tac ? [] : [{ k: 0.78, s: 'slide' }])],
    pose(k) {
      const h = hold(k, 0, 0.18, tac ? 0.72 : 0.86, 1);
      return { x: -0.035 * h, y: 0.055 * h + 0.015 * bump(0.58, 0.68, k), z: -0.02 * h + (tac ? 0 : 0.03 * bump(0.76, 0.86, k)),
        rx: 0.45 * h, ry: 0.12 * h, rz: -0.5 * h + (tac ? 0 : 0.15 * bump(0.76, 0.86, k)) };
    },
    mag: (k) => 1 - smooth(0.3, 0.6, k),
    raus: (k) => smooth(0.17, 0.29, k), offen: (k) => tac ? 0 : 1 - smooth(0.775, 0.795, k), gefangen: true,
    hand: tac ? [[0, 0.15, 'magazin'], [0.65, 0.84, 'vorn']] : [[0, 0.15, 'magazin'], [0.62, 0.73, 'schlitten'], [0.8, 0.94, 'vorn']],
  }),
  box: (tac) => ({
    steps: [{ k: 0.12, s: 'open' }, { k: 0.24, s: 'out' }, { k: 0.34, show: 'mag' }, { k: 0.56, s: 'in', hide: 'mag' }, { k: 0.7, s: 'close' }, ...(tac ? [] : [{ k: 0.84, s: 'rack' }])],
    pose(k) {
      const h = hold(k, 0, 0.14, 0.88, 1);
      return { x: -0.05 * h, y: 0.01 * h + 0.02 * bump(0.68, 0.76, k), z: -0.05 * h + (tac ? 0 : 0.03 * bump(0.82, 0.92, k)),
        rx: 0.24 * h - 0.06 * bump(0.68, 0.76, k), ry: 0.3 * h, rz: -0.3 * h };
    },
    mag: (k) => 1 - smooth(0.34, 0.56, k),
    raus: (k) => smooth(0.22, 0.33, k), deckel: (k) => smooth(0.09, 0.14, k) * (1 - smooth(0.66, 0.7, k)), offen: (k) => tac ? 0 : smooth(0.8, 0.838, k) * (1 - smooth(0.86, 0.875, k)),
    hand: [[0, 0.08, 'deckel'], [0.13, 0.21, 'magazin'], [0.58, 0.65, 'deckel'], ...(tac ? [[0.72, 0.86, 'vorn']] : [[0.72, 0.79, 'verschluss'], [0.88, 0.97, 'vorn']])],
  }),
  cell: (tac) => ({
    steps: [{ k: 0.15, s: 'out' }, { k: 0.28, show: 'mag' }, { k: 0.55, s: 'in', hide: 'mag' }, { k: 0.62, s: 'charge' }],
    pose(k) {
      const h = hold(k, 0, 0.15, 0.82, 1);
      return { x: -0.05 * h, y: 0.05 * h + 0.016 * bump(0.53, 0.62, k), z: -0.05 * h, rx: 0.28 * h, ry: 0.12 * h, rz: -0.6 * h };
    },
    mag: (k) => 1 - smooth(0.28, 0.55, k),
    raus: (k) => smooth(0.14, 0.27, k), offen: (k) => bump(0.58, 0.68, k),
    hand: [[0, 0.12, 'magazin'], [0.6, 0.8, 'vorn']],
  }),
  bolt: (tac) => ({
    steps: [{ k: 0.1, s: 'open' }, { k: 0.2, s: 'slide' }, { k: 0.3, s: 'out' }, { k: 0.36, show: 'mag' }, { k: 0.6, s: 'in', hide: 'mag' }, { k: 0.78, s: 'close' }],
    pose(k) {
      const h = hold(k, 0, 0.12, 0.86, 1);
      return { x: -0.05 * h, y: 0.02 * h + 0.015 * bump(0.58, 0.66, k), z: -0.06 * h + 0.03 * bump(0.16, 0.3, k) + 0.03 * bump(0.72, 0.84, k),
        rx: 0.2 * h, ry: 0.2 * h, rz: -0.25 * h - 0.12 * bump(0.06, 0.2, k) - 0.12 * bump(0.74, 0.88, k) };
    },
    mag: (k) => 1 - smooth(0.36, 0.6, k),
    raus: (k) => smooth(0.28, 0.35, k), offen: (k) => smooth(0.09, 0.2, k) * (1 - smooth(0.7, 0.79, k)),
    hand: [[0.12, 0.26, 'magazin'], [0.64, 0.84, 'vorn']], rechts: [[0, 0.085, 'verschluss'], [0.21, 0.3, 'griff'], [0.6, 0.69, 'verschluss'], [0.8, 0.92, 'griff']],
  }),
  revolver: () => ({
    steps: [{ k: 0.12, s: 'open' }, { k: 0.26, s: 'brass', eject: 6 }, { k: 0.48, s: 'shell' }, { k: 0.58, s: 'shell' }, { k: 0.68, s: 'shell' }, { k: 0.84, s: 'close' }],
    pose(k) {
      const open = hold(k, 0.02, 0.14, 0.8, 0.88), up = hold(k, 0.16, 0.24, 0.32, 0.4), down = hold(k, 0.36, 0.44, 0.76, 0.82);
      return { x: -0.03 * open, y: 0.055 * open + 0.02 * up - 0.05 * down, z: -0.03 * open,
        rx: 0.8 * up - 0.2 * down + 0.15 * open + 0.012 * (bump(0.46, 0.5, k) + bump(0.56, 0.6, k) + bump(0.66, 0.7, k)),
        ry: -0.2 * open, rz: -0.85 * open - 0.25 * bump(0.82, 0.92, k) };
    },
    trommel: (k) => smooth(0.09, 0.14, k) * (1 - smooth(0.8, 0.84, k)), stoss: (k) => bump(0.22, 0.31, k),
    shell: (k) => ladeWeg(k, [0.48, 0.58, 0.68], 0.1), hand: [[0, 0.09, 'trommel'], [0.31, 0.38, 'patrone'], [0.7, 0.78, 'trommel'], [0.85, 0.97, 'vorn']],
  }),
  break: () => ({
    steps: [{ k: 0.14, s: 'open' }, { k: 0.26, s: 'brass', eject: 2 }, { k: 0.5, s: 'shell' }, { k: 0.64, s: 'shell' }, { k: 0.8, s: 'close' }],
    pose(k) {
      const open = hold(k, 0.04, 0.16, 0.76, 0.82), tip = hold(k, 0.18, 0.24, 0.32, 0.4);
      return { x: -0.05 * open, y: 0.04 * tip + 0.02 * bump(0.78, 0.86, k), z: -0.05 * open,
        rx: 0.02 * open + 0.5 * tip + 0.25 * bump(0.78, 0.86, k), ry: 0.25 * open, rz: 0.2 * open };
    },
    knick: (k) => smooth(0.07, 0.15, k) * (1 - smooth(0.75, 0.8, k)),
    shell: (k) => ladeWeg(k, [0.5, 0.64], 0.13), hand: [[0.27, 0.37, 'patrone'], [0.66, 0.74, 'vorn']],
  }),
  shell: () => ({ // eine Patrone pro Durchlauf, Waffe bleibt seitlich gekippt
    steps: [{ k: 0.25, show: 'shell' }, { k: 0.7, s: 'shell', hide: 'shell' }],
    pose(k) { return { x: -0.05, y: 0.035 + 0.01 * bump(0.6, 0.8, k), z: -0.05, rx: 0.2, ry: 0.3, rz: -0.7 }; },
    shell: (k) => k < 0.7 ? 1 - smooth(0.25, 0.68, k) : smooth(0.74, 1, k),
    hand: [[0, 0.2, 'patrone']], dauer: true,
  }),
};

/** Erzeugt den Plan für ein Nachladen. */
export function reloadPlan(def, ammo) {
  const kind = PLANS[def.rl] ? def.rl : 'mag';
  return { kind, tac: ammo > 0, done: 0, ...PLANS[kind](ammo > 0) };
}

// ---------- Bewegliche Teile des Waffenmodells ----------
const TEILE = ['magazin', 'schlitten', 'verschluss', 'pumpe', 'trommel', 'laeufe', 'deckel', 'ladehebel'];
const teileVon = new WeakMap();
/** Bewegliche Untergruppen eines Modells mit ihrer Ruhelage: { name: { o, p, q } }. */
export function waffenteile(weapon) {
  let t = teileVon.get(weapon); if (t) return t; t = {};
  for (const n of TEILE) { const o = weapon.getObjectByName(n); if (o) t[n] = { o, p: o.position.clone(), q: o.quaternion.clone() }; }
  teileVon.set(weapon, t); return t;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
const lage = (t, x, y, z, rx = 0, ry = 0, rz = 0) => { if (!t) return; t.o.position.set(t.p.x + x, t.p.y + y, t.p.z + z); t.o.quaternion.copy(t.q).multiply(_q.setFromEuler(_e.set(rx, ry, rz))); };
/** Weg des Magazins: erst gerade aus dem Schacht, dann nach links unten zur Tasche. Schreibt x,y,z,rx,rz nach ziel. */
export function magazinWeg(f, ziel) {
  const a = Math.min(1, f / 0.4), b = smooth(0.25, 1, f);
  ziel[0] = -0.13 * b; ziel[1] = -0.11 * a - 0.2 * b; ziel[2] = 0.02 * a + 0.1 * b; ziel[3] = 0.55 * b; ziel[4] = -0.5 * b; return ziel;
}
const weg = [0, 0, 0, 0, 0];

// Platzhalter für Modelle ohne eigenes Magazin: Größe [b,h,t] und Sitz [x,y,z] relativ zum Griff
const MAG_SHAPES = {
  mag:    { size: [0.026, 0.15, 0.055], at: [0, -0.08, -0.1] },
  pistol: { size: [0.022, 0.1, 0.034], at: [0, -0.05, 0.012] },
  box:    { size: [0.09, 0.1, 0.11], at: [0.02, -0.07, -0.13] },
  cell:   { size: [0.034, 0.08, 0.05], at: [0, -0.06, -0.12], glow: true },
  bolt:   { size: [0.03, 0.05, 0.08], at: [0, -0.045, -0.09] },
};
let mats = null;
function getMats() {
  if (!mats) mats = {
    steel: new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.7, roughness: 0.45 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x3fe0ff, emissive: 0x2ad0ff, emissiveIntensity: 1.4, roughness: 0.3 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd8a640, metalness: 0.85, roughness: 0.3 }),
    blei: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, metalness: 0.6, roughness: 0.45 }),
    red: new THREE.MeshStandardMaterial({ color: 0x7a1a14, roughness: 0.6 }),
  };
  return mats;
}
const geoCache = new Map();
const box = (s) => { const key = s.join(); if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(...s)); return geoCache.get(key); };
const cyl = (r, h) => { const key = 'c' + r + ',' + h; if (!geoCache.has(key)) { const g = new THREE.CylinderGeometry(r, r, h, 10); g.rotateX(Math.PI / 2); geoCache.set(key, g); } return geoCache.get(key); };

/**
 * Steuert die Waffe in der Ich-Perspektive während des Nachladens.
 * update() glättet die Haltung, damit Ein- und Ausstieg (auch Abbruch) weich wirken.
 * sound.reloadStep(art) wird zu den Zeitpunkten des Plans gerufen; huelse(anzahl, art) optional statt der eingebauten Hülsen.
 */
export class ReloadAnimator {
  constructor(sound, { huelse = null, material = (m) => m } = {}) {
    this.sound = sound; this.huelse = huelse; this.material = material; this.cur = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }; this.parts = []; this.plan = null; this.weapon = null; this.k = null;
    this.extra = { offen: 0, pumpe: 0, trommel: 0, mag: 0, auf: 0, knick: 0, deckel: 0 }; // Bewegung durch Schüsse und Ansehen (egoWaffe.js), wird mit dem Nachladen verrechnet
    this.links = { von: 'vorn', nach: 'vorn', w: 0 }; this.rechts = { von: 'griff', nach: 'griff', w: 0 }; // Handwege
    this.patrone = new THREE.Group(); this.port = new THREE.Vector3(0.0, -0.03, -0.1); this.patronenWeg = 1;
  }
  /** Neues Nachladen beginnt (oder nächster Patronen-Durchlauf). */
  start(def, ammo) { this.clearParts(); this.plan = reloadPlan(def, ammo); this.def = def; this.folge = this.warLaden && this.plan.dauer; this.warLaden = true; }
  stop() { this.plan = null; this.warLaden = false; this.clearParts(); }
  clearParts() { for (const p of this.parts) p.mesh.parent?.remove(p.mesh); this.parts.length = 0; }
  /** k = Fortschritt 0..1 oder null (kein Nachladen). weapon = Viewmodel-Gruppe. Liefert die Haltung. */
  update(k, weapon, dt) {
    if (weapon !== this.weapon) { this.clearParts(); this.weapon = weapon; this.warLaden = false; if (weapon) weapon.add(this.patrone); }
    const plan = k == null ? null : this.plan, T = weapon ? waffenteile(weapon) : null; this.k = plan ? k : null;
    if (plan && weapon) {
      while (plan.done < plan.steps.length && k >= plan.steps[plan.done].k) this.step(plan.steps[plan.done++], weapon, T);
    }
    if (!plan) this.warLaden = false; const X = this.extra;
    const target = plan ? plan.pose(k) : null, a = 1 - Math.exp(-dt * 22);
    for (const key in this.cur) this.cur[key] += ((target ? target[key] : 0) - this.cur[key]) * a;
    // Handwege
    spur(plan?.hand, k, 'vorn', this.links, plan && this.folge); spur(plan?.rechts, k, 'griff', this.rechts, false);
    // Echte Teile des Modells
    if (T) {
      const offen = Math.max(this.extra.offen, plan?.offen?.(k) ?? 0), rep = this.def?.rl === 'bolt';
      if (T.magazin) {
        let f = X.mag; if (plan?.mag) { const neu = plan.steps.find(s => s.show === 'mag').k; f = k < neu ? plan.raus(k) : plan.mag(k); T.magazin.o.visible = !(plan.abgeworfen && k < neu); } else T.magazin.o.visible = true;
        magazinWeg(f, weg); lage(T.magazin, weg[0], weg[1], weg[2], weg[3], 0, weg[4]);
      }
      lage(T.schlitten, 0, 0, 0.036 * offen);
      if (rep) lage(T.verschluss, 0, 0, 0.085 * smooth(0.3, 1, offen), 0, 0, 1.0 * smooth(0, 0.3, offen)); else lage(T.verschluss, 0, 0, 0.05 * offen);
      lage(T.ladehebel, 0, 0, 0.06 * (plan?.offen?.(k) ?? 0)); // optional: eigener Durchladehebel, steht beim Schießen still
      lage(T.pumpe, 0, 0, 0.075 * this.extra.pumpe);
      const tr = plan?.trommel?.(k) ?? X.auf; lage(T.trommel, -0.034 * tr, -0.012 * tr, 0.012 * (plan?.stoss?.(k) ?? 0), 0, 0, this.extra.trommel ?? 0);
      lage(T.laeufe, 0, 0, 0, -0.62 * (plan?.knick?.(k) ?? X.knick)); lage(T.deckel, 0, 0, 0, 1.25 * (plan?.deckel?.(k) ?? X.deckel));
    }
    // Lose Teile bewegen
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      if (p.v) {
        p.t += dt; p.v.y -= 9 * dt; p.mesh.position.addScaledVector(p.v, dt); p.mesh.rotation.x += dt * p.dreh;
        if (p.t > 0.9) { p.mesh.parent?.remove(p.mesh); this.parts.splice(i, 1); }
      } else if (plan?.mag) {
        const neu = plan.steps.find(s => s.show === 'mag').k; magazinWeg(k < neu ? plan.raus(k) : plan.mag(k), weg);
        p.mesh.position.set(p.at[0] + weg[0], p.at[1] + weg[1], p.at[2] + weg[2]); p.mesh.rotation.set(weg[3], 0, weg[4]);
      }
    }
    const f = this.patronenWeg = plan?.shell ? plan.shell(k) : 1; this.patrone.visible = !!plan?.shell && !!this.patronenMesh;
    if (this.patrone.visible) {
      const w = this.ladeRichtung(); this.patrone.position.set(this.port.x + w[0] * f, this.port.y + w[1] * f, this.port.z + w[2] * f);
      if (plan.kind === 'break') { const c = Math.cos(0.62), s = Math.sin(0.62), h = T?.laeufe?.p; this.patrone.rotation.x = -0.62; if (h) { const y = this.port.y - h.y, z = this.port.z - h.z; this.patrone.position.y += y * c + z * s - y; this.patrone.position.z += -y * s + z * c - z; } } else this.patrone.rotation.x = 0;
      const t = plan.kind === 'shell' ? [0.7] : plan.steps.filter(s => s.s === 'shell').map(s => s.k); // in der Hand nur auf dem Hinweg sichtbar
      this.patronenMesh.visible = this.links.nach === 'patrone' && this.links.w > 0.5 && k < t[0] || this.links.nach === 'patrone' && t.some((v, i) => i && k < v && k > (v + t[i - 1]) / 2);
    }
    if (!plan) this.parts = this.parts.filter(p => { if (p.v) return true; p.mesh.parent?.remove(p.mesh); return false; });
    return this.cur;
  }
  ladeRichtung() { const r = this.def?.rl; return r === 'shell' ? RICHT_UNTEN : RICHT_HINTEN; }
  step(st, weapon, T) {
    if (st.s) this.sound?.reloadStep(st.s);
    const M = getMats(), kind = this.plan.kind;
    if (!this.patronenArt || this.patronenArt !== kind) { // Patrone in der Hand passend zur Waffe
      this.patronenArt = kind; if (this.patronenMesh) this.patrone.remove(this.patronenMesh); this.patronenMesh = null;
      if (this.plan.shell) { const rot = kind !== 'revolver'; this.patronenMesh = new THREE.Group(); const h = new THREE.Mesh(cyl(rot ? 0.0101 : 0.0058, rot ? 0.05 : 0.03), this.material(rot ? M.red : M.brass)), b = new THREE.Mesh(cyl(rot ? 0.0105 : 0.0056, rot ? 0.016 : 0.012), this.material(rot ? M.brass : M.blei)); b.position.z = rot ? 0.03 : -0.02; this.patronenMesh.add(h, b); this.patrone.add(this.patronenMesh); }
    }
    if (st.s === 'out' && T.magazin && !this.plan.tac && kind !== 'box') { // leeres Magazin fällt, die Hand holt schon das neue
      const m = T.magazin.o, mesh = m.clone(true); this.plan.abgeworfen = true; weapon.updateMatrix(); m.updateMatrix();
      const ziel = weapon.parent || weapon; if (ziel === weapon) mesh.matrix.copy(m.matrix); else mesh.matrix.multiplyMatrices(weapon.matrix, m.matrix);
      mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.visible = true; ziel.add(mesh);
      const v = new THREE.Vector3(0, -0.7, 0.05).applyQuaternion(mesh.quaternion); this.parts.push({ kind: 'leer', mesh, t: 0, v, dreh: 1.6 });
    }
    if (st.show === 'mag' && !T.magazin && MAG_SHAPES[kind]) {
      const sh = MAG_SHAPES[kind], mesh = new THREE.Mesh(box(sh.size), this.material(sh.glow ? M.glow : M.steel));
      weapon.add(mesh); this.parts.push({ kind: 'mag', mesh, at: sh.at });
    }
    if (st.hide) this.parts = this.parts.filter(p => { if (p.kind !== st.hide) return true; p.mesh.parent?.remove(p.mesh); return false; });
    if (st.eject && this.huelse) this.huelse(st.eject, kind);
    else if (st.eject) {
      const big = kind === 'break', o = (T.trommel || T.laeufe)?.o.position;
      for (let i = 0; i < st.eject; i++) {
        const mesh = new THREE.Mesh(cyl(big ? 0.0101 : 0.0058, big ? 0.065 : 0.032), this.material(big ? M.red : M.brass));
        if (o && !big) mesh.position.copy(o); else mesh.position.set(0, 0.02, 0); mesh.position.x += (i % 3 - 1) * 0.01; mesh.position.z += 0.03 + (i >> 1) * 0.005; weapon.add(mesh);
        this.parts.push({ kind: 'brass', mesh, t: 0, dreh: 14, v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, 0.6 + Math.random() * 0.4) });
      }
    }
  }
}
const RICHT_UNTEN = [-0.12, -0.2, 0.08], RICHT_HINTEN = [-0.09, -0.16, 0.13];
// Sucht im Handweg das vorige und das nächste Ziel
export function spur(liste, k, ruhe, z, folge) {
  z.von = z.nach = ruhe; z.w = 0; if (!liste) return; let vorher = ruhe;
  for (const [a, b, ziel] of liste) { if (folge) { z.von = z.nach = ziel; return; } if (k < a) break; z.von = vorher; z.nach = ziel; z.w = smooth(a, b, k); vorher = ziel; }
}
