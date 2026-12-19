import { Box3, Vector3 } from 'three';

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

// Der Nullpunkt des Modells liegt am Griff. Die Mündung verrät weder
// die Höhe der Optik noch die Länge des Schafts hinter dem Griff.
export function weaponOffsets(model, zoom) {
  const { max } = new Box3().setFromObject(model, true);
  const reach = Math.max(.36, max.z + .16);
  // Mindestens 3,5 % Bildhöhe zwischen Fadenkreuz und höchstem sichtbaren
  // Punkt. Bei langem Lauf liegt das Korn deutlich weiter weg als die Kimme.
  const slope = .07 * halfAngle / zoom;
  let clearance = max.y;
  const point = new Vector3();
  model.traverse(part => {
    if (!part.isMesh) return;
    const vertices = part.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(part.matrixWorld);
      clearance = Math.max(clearance, point.y + (reach - point.z) * slope);
    }
  });
  return {
    hip: new Vector3(.24, -Math.max(.25, clearance), -Math.max(.50, reach)),
    aim: new Vector3(0, -clearance, -reach),
  };
}
