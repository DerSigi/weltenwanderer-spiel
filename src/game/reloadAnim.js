// Nachlade-Animationen für die Waffe in der Hand (Ich-Perspektive).
// Jede Waffe hat in weapons.js eine Art `rl`. Ein Plan beschreibt pro Art:
//  - pose(k): Versatz/Drehung der Waffe bei Fortschritt k (0..1),
//  - steps: Zeitpunkte für Geräusche und sichtbare Teile (neues Magazin, Hülsen, Patrone).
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

// Zeitpunkte (k) pro Art. tac = taktisch (Magazin nicht leer).
const PLANS = {
  mag: (tac) => ({
    steps: [{ k: 0.16, s: 'out' }, { k: 0.3, show: 'mag' }, { k: tac ? 0.62 : 0.52, s: 'in', hide: 'mag' }, ...(tac ? [] : [{ k: 0.72, s: 'rack' }])],
    pose(k) {
      const h = hold(k, 0, 0.16, tac ? 0.75 : 0.84, 1), ins = tac ? 0.62 : 0.52;
      return { x: -0.03 * h, y: -0.07 * h + 0.018 * bump(ins - 0.02, ins + 0.08, k) - 0.02 * bump(0.14, 0.24, k),
        z: 0.02 * h + (tac ? 0 : 0.05 * bump(0.68, 0.8, k)), rx: 0.22 * h + (tac ? 0 : 0.1 * bump(0.68, 0.8, k)), ry: 0.12 * h, rz: 0.42 * h };
    },
    mag: (k) => { const ins = tac ? 0.62 : 0.52; return 1 - smooth(0.3, ins, k); }, // 1 = weit unten, 0 = eingesetzt
  }),
  pistol: (tac) => ({
    steps: [{ k: 0.18, s: 'out' }, { k: 0.3, show: 'mag' }, { k: 0.6, s: 'in', hide: 'mag' }, ...(tac ? [] : [{ k: 0.78, s: 'slide' }])],
    pose(k) {
      const h = hold(k, 0, 0.18, tac ? 0.72 : 0.86, 1);
      return { x: 0.015 * h, y: -0.05 * h + 0.015 * bump(0.58, 0.68, k), z: -0.02 * h + (tac ? 0 : 0.03 * bump(0.76, 0.86, k)),
        rx: 0.45 * h, ry: -0.2 * h, rz: -0.35 * h + (tac ? 0 : 0.15 * bump(0.76, 0.86, k)) };
    },
    mag: (k) => 1 - smooth(0.3, 0.6, k),
  }),
  box: (tac) => ({
    steps: [{ k: 0.12, s: 'open' }, { k: 0.24, s: 'out' }, { k: 0.34, show: 'mag' }, { k: 0.56, s: 'in', hide: 'mag' }, { k: 0.7, s: 'close' }, ...(tac ? [] : [{ k: 0.84, s: 'rack' }])],
    pose(k) {
      const h = hold(k, 0, 0.14, 0.88, 1);
      return { x: -0.05 * h, y: -0.1 * h + 0.02 * bump(0.68, 0.76, k), z: 0.03 * h + (tac ? 0 : 0.05 * bump(0.82, 0.92, k)),
        rx: 0.38 * h - 0.1 * bump(0.68, 0.76, k), ry: 0.35 * h, rz: 0.3 * h };
    },
    mag: (k) => 1 - smooth(0.34, 0.56, k),
  }),
  cell: (tac) => ({
    steps: [{ k: 0.15, s: 'out' }, { k: 0.28, show: 'mag' }, { k: 0.55, s: 'in', hide: 'mag' }, { k: 0.62, s: 'charge' }],
    pose(k) {
      const h = hold(k, 0, 0.15, 0.82, 1);
      return { x: 0.02 * h, y: -0.06 * h + 0.016 * bump(0.53, 0.62, k), z: 0.02 * h, rx: 0.22 * h, ry: -0.25 * h, rz: -0.5 * h };
    },
    mag: (k) => 1 - smooth(0.28, 0.55, k),
  }),
  bolt: (tac) => ({
    steps: [{ k: 0.1, s: 'open' }, { k: 0.2, s: 'slide' }, { k: 0.3, s: 'out' }, { k: 0.36, show: 'mag' }, { k: 0.6, s: 'in', hide: 'mag' }, { k: 0.78, s: 'close' }],
    pose(k) {
      const h = hold(k, 0, 0.12, 0.86, 1);
      return { x: -0.02 * h, y: -0.06 * h + 0.015 * bump(0.58, 0.66, k), z: 0.02 * h + 0.03 * bump(0.16, 0.3, k) + 0.03 * bump(0.72, 0.84, k),
        rx: 0.2 * h, ry: 0.2 * h, rz: -0.25 * h - 0.2 * bump(0.06, 0.2, k) - 0.2 * bump(0.74, 0.88, k) };
    },
    mag: (k) => 1 - smooth(0.36, 0.6, k),
  }),
  revolver: () => ({
    steps: [{ k: 0.12, s: 'open' }, { k: 0.26, s: 'brass', eject: 6 }, { k: 0.48, s: 'shell' }, { k: 0.58, s: 'shell' }, { k: 0.68, s: 'shell' }, { k: 0.84, s: 'close' }],
    pose(k) {
      const open = hold(k, 0.02, 0.14, 0.8, 0.88), up = hold(k, 0.16, 0.24, 0.32, 0.4), down = hold(k, 0.36, 0.44, 0.76, 0.82);
      return { x: 0.03 * open, y: -0.04 * open + 0.02 * up - 0.05 * down, z: -0.03 * open,
        rx: 0.8 * up - 0.2 * down + 0.15 * open + 0.012 * (bump(0.46, 0.5, k) + bump(0.56, 0.6, k) + bump(0.66, 0.7, k)),
        ry: -0.2 * open, rz: -0.85 * open - 0.25 * bump(0.82, 0.92, k) };
    },
  }),
  break: () => ({
    steps: [{ k: 0.14, s: 'open' }, { k: 0.26, s: 'brass', eject: 2 }, { k: 0.5, s: 'shell' }, { k: 0.64, s: 'shell' }, { k: 0.8, s: 'close' }],
    pose(k) {
      const open = hold(k, 0.04, 0.16, 0.76, 0.82), tip = hold(k, 0.18, 0.24, 0.32, 0.4);
      return { x: -0.02 * open, y: -0.09 * open + 0.04 * tip + 0.02 * bump(0.78, 0.86, k), z: 0.04 * open,
        rx: -0.32 * open + 0.5 * tip + 0.25 * bump(0.78, 0.86, k), ry: 0.25 * open, rz: 0.2 * open };
    },
  }),
  shell: () => ({ // eine Patrone pro Durchlauf, Waffe bleibt seitlich gekippt
    steps: [{ k: 0.25, show: 'shell' }, { k: 0.7, s: 'shell', hide: 'shell' }],
    pose(k) { return { x: -0.04, y: -0.06 + 0.012 * bump(0.6, 0.8, k), z: 0.01, rx: 0.15, ry: 0.3, rz: 0.75 }; },
    shell: (k) => 1 - smooth(0.25, 0.7, k),
  }),
};

/** Erzeugt den Plan für ein Nachladen. */
export function reloadPlan(def, ammo) {
  const kind = PLANS[def.rl] ? def.rl : 'mag';
  return { kind, tac: ammo > 0, done: 0, ...PLANS[kind](ammo > 0) };
}

// ---------- Sichtbare Teile im Viewmodel ----------
const MAG_SHAPES = { // Größe [b,h,t] und Sitz [x,y,z] relativ zum Griff (Waffen-Ursprung)
  mag:    { size: [0.032, 0.15, 0.055], at: [0, -0.08, -0.1] },
  pistol: { size: [0.026, 0.1, 0.034], at: [0, -0.05, 0.012] },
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
    red: new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.6 }),
  };
  return mats;
}
const geoCache = new Map();
const box = (s) => { const key = s.join(); if (!geoCache.has(key)) geoCache.set(key, new THREE.BoxGeometry(...s)); return geoCache.get(key); };
const cyl = (r, h) => { const key = 'c' + r + ',' + h; if (!geoCache.has(key)) { const g = new THREE.CylinderGeometry(r, r, h, 10); g.rotateX(Math.PI / 2); geoCache.set(key, g); } return geoCache.get(key); };

/**
 * Steuert die Waffe in der Ich-Perspektive während des Nachladens.
 * update() glättet die Haltung, damit Ein- und Ausstieg (auch Abbruch) weich wirken.
 */
export class ReloadAnimator {
  constructor(sound) { this.sound = sound; this.cur = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }; this.parts = []; this.plan = null; this.weapon = null; }
  /** Neues Nachladen beginnt (oder nächster Patronen-Durchlauf). */
  start(def, ammo) { this.clearParts(); this.plan = reloadPlan(def, ammo); }
  stop() { this.plan = null; this.clearParts(); }
  clearParts() { for (const p of this.parts) p.mesh.parent?.remove(p.mesh); this.parts.length = 0; }
  /** k = Fortschritt 0..1 oder null (kein Nachladen). weapon = Viewmodel-Gruppe. Liefert die Haltung. */
  update(k, weapon, dt) {
    if (weapon !== this.weapon) { this.clearParts(); this.weapon = weapon; }
    const plan = k == null ? null : this.plan;
    if (plan && weapon) {
      while (plan.done < plan.steps.length && k >= plan.steps[plan.done].k) this.step(plan.steps[plan.done++], weapon);
    }
    const target = plan ? plan.pose(k) : null, a = 1 - Math.exp(-dt * 22);
    for (const key in this.cur) this.cur[key] += ((target ? target[key] : 0) - this.cur[key]) * a;
    // Teile bewegen
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      if (p.kind === 'brass') {
        p.t += dt; p.v.y -= 9 * dt; p.mesh.position.addScaledVector(p.v, dt); p.mesh.rotation.x += dt * 14;
        if (p.t > 0.9) { p.mesh.parent?.remove(p.mesh); this.parts.splice(i, 1); }
      } else if (plan) {
        const f = p.kind === 'mag' ? plan.mag?.(k) ?? 0 : plan.shell?.(k) ?? 0; // 1 = weit weg, 0 = eingesetzt
        p.mesh.position.set(p.at[0] - 0.05 * f, p.at[1] - 0.22 * f, p.at[2] + 0.06 * f);
        p.mesh.rotation.set(0.5 * f, 0, -0.6 * f);
      }
    }
    if (!plan && this.parts.some(p => p.kind !== 'brass')) this.parts = this.parts.filter(p => { if (p.kind === 'brass') return true; p.mesh.parent?.remove(p.mesh); return false; });
    return this.cur;
  }
  step(st, weapon) {
    if (st.s) this.sound?.reloadStep(st.s);
    const M = getMats(), kind = this.plan.kind;
    if (st.show === 'mag' && MAG_SHAPES[kind]) {
      const sh = MAG_SHAPES[kind], mesh = new THREE.Mesh(box(sh.size), sh.glow ? M.glow : M.steel);
      weapon.add(mesh); this.parts.push({ kind: 'mag', mesh, at: sh.at });
    }
    if (st.show === 'shell') {
      const mesh = new THREE.Mesh(cyl(0.011, 0.065), M.red); weapon.add(mesh); this.parts.push({ kind: 'shell', mesh, at: [0.012, -0.03, -0.12] });
    }
    if (st.hide) this.parts = this.parts.filter(p => { if (p.kind !== st.hide) return true; p.mesh.parent?.remove(p.mesh); return false; });
    if (st.eject) {
      const big = kind === 'break';
      for (let i = 0; i < st.eject; i++) {
        const mesh = new THREE.Mesh(cyl(big ? 0.011 : 0.006, big ? 0.065 : 0.03), big ? M.red : M.brass);
        mesh.position.set((i % 3 - 1) * 0.01, 0.02, 0.02 + (i >> 1) * 0.005); weapon.add(mesh);
        this.parts.push({ kind: 'brass', mesh, t: 0, v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.4 + Math.random() * 0.3, 0.5 + Math.random() * 0.3) });
      }
    }
  }
}
