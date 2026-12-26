import { Vector3 } from 'three';

export const BASE_FOV = 72;
const halfAngle = Math.tan(BASE_FOV * Math.PI / 360);
const sprintScale = halfAngle / Math.tan((BASE_FOV + 6) * Math.PI / 360);

// Die Brennweite skaliert mit dem Kehrwert des halben Bildwinkeltangens.
export function fovForZoom(factor) {
  return Math.atan(halfAngle / factor) * 360 / Math.PI;
}

export function canAim(player, held, def) {
  return !!(held && def && player.alive && !player.air && !player.fly &&
    !player.swimming && !player.mantle && !player.sliding && !player.using &&
    player.reloadT <= 0);
}

export class AimView {
  factor = 1;
  blend = 0;
  scoped = false;
  update(dt, player, def) {
    const aiming = player.ads && !!def;
    const fast = player.alive && !player.air && (player.sprint || Math.hypot(player.vel.x, player.vel.z) > 8);
    const target = aiming ? def.zoom : fast ? sprintScale : 1;
    // Dieselbe Übergangsdauer unabhängig von der Bildrate. Bei einem
    // Waffenwechsel wird die alte Optik nicht auf das neue Modell übertragen.
    if (def !== this.weapon || !player.alive || player.air) {
      this.weapon = def;
      this.blend = 0;
      this.factor = 1;
      this.scoped = false;
    }
    const damping = Math.exp(-dt * (aiming ? 22 : 28));
    const raised = aiming ? 1 : 0;
    this.blend = raised + (this.blend - raised) * damping;
    this.factor = target + (this.factor - target) * damping;
    if (Math.abs(this.factor - target) < .001) this.factor = target;
    this.scoped = !!def?.scope && (aiming || (this.scoped && this.blend > .04));
    return fovForZoom(this.factor);
  }
}

/** Beim Zielen durch eine Optik gilt nur deren eigenes Absehen, das Fadenkreuz der Anzeige verschwindet. Über Kimme und Korn bleibt es. optik = userData.optik der Waffe. */
export const fadenkreuzWeg = (view, optik) => view.scoped || !!optik && view.blend > .5;

// ---------- Haltung der Ego-Waffe ----------
// Beim Zielen liegt das Auge genau auf der Visierlinie: userData.sight (Punkt am hinteren Visier bzw. an der Optik)
// sitzt mittig vor der Kamera, im Augenabstand der Waffe.
export const HUEFTE = { lang: new Vector3(.16, -.17, -.33), kurz: new Vector3(.13, -.155, -.40) };
const NAH = .05; // vordere Schnittebene der Kamera
const p = new Vector3();
/** Alle Dreiecksecken des Modells im Raum der Waffe: cb(Koordinaten, Mesh). */
function dreiecke(model, cb) {
  model.updateMatrixWorld(true);
  const inv = model.matrixWorld.clone().invert(), t = [new Vector3(), new Vector3(), new Vector3()];
  model.traverse(o => {
    if (!o.isMesh) return;
    const m = inv.clone().multiply(o.matrixWorld), q = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : q.count;
    for (let i = 0; i + 2 < n; i += 3) { for (let k = 0; k < 3; k++) t[k].fromBufferAttribute(q, ix ? ix.getX(i + k) : i + k).applyMatrix4(m); cb(t, o); }
  });
}
/** Visierpunkt des Modells. Ohne Angabe: knapp über dem höchsten Punkt, damit nichts die Mitte verdeckt. */
export function visierpunkt(model) {
  const s = model.userData.sight; if (s) return new Vector3().fromArray(s);
  let y = -Infinity; dreiecke(model, t => { for (const v of t) y = Math.max(y, v.y); });
  return new Vector3(0, y + .003, .02);
}
/** true, wenn die vordere Schnittebene die Waffe im sichtbaren Bild aufschneiden würde. */
export function angeschnitten(model, ort, zoom, breite = 21 / 9) {
  const h = NAH * halfAngle / zoom * 1.02, b = h * breite; let ja = false;
  dreiecke(model, t => {
    if (ja) return;
    for (let i = 0; i < 3; i++) {
      const a = t[i], c = t[(i + 1) % 3], za = a.z + ort.z + NAH, zc = c.z + ort.z + NAH;
      if (za > 0 === zc > 0) continue;
      p.lerpVectors(a, c, za / (za - zc)).add(ort); if (Math.abs(p.y) < h && Math.abs(p.x) < b) ja = true;
    }
  });
  return ja;
}
/** Abstand Auge – Visierpunkt in Metern: Pistolen am ausgestreckten Arm, Optiken nah, offene Visierung dazwischen. */
export function augenabstand(model, zoom = 1) {
  const u = model.userData, s = visierpunkt(model);
  let d = u.auge ?? (u.hand2 === 'pistole' ? .40 : u.optik === 'fernrohr' ? .1 : u.optik ? .21 : .25);
  for (let i = 0; i < 30 && angeschnitten(model, p2.set(-s.x, -s.y, -d - s.z), zoom); i++) d += .01;
  return d;
}
const p2 = new Vector3();
/** hip = Griffpunkt in Hüfthaltung, aim = Griffpunkt beim Zielen, sight und auge siehe oben. */
export function weaponOffsets(model, zoom) {
  const sight = visierpunkt(model), auge = augenabstand(model, zoom);
  return { hip: (model.userData.hand2 === 'pistole' ? HUEFTE.kurz : HUEFTE.lang).clone(), aim: new Vector3(-sight.x, -sight.y, -auge - sight.z), sight, auge };
}
