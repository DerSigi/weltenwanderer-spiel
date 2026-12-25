// Kabine des Luftschiffs vor dem Absprung: Wer steht wo, und das Licht der Deckenleuchten.
import * as THREE from 'three';

/** Stehplätze in Schiffskoordinaten [x, z], je zwei an der rechten und linken Tür. Ein Team hat höchstens vier Leute. */
export const PLAETZE = [[1.42, 3.7], [-1.42, 3.7], [1.42, 1.35], [-1.42, 1.35]];
/** Platz einer Figur: Reihenfolge der Nummern im Team, dadurch rechnet jeder Client dasselbe aus. */
export const platzNummer = (id, team) => { let n = 0; for (const o of team) if (o < id) n++; return n % PLAETZE.length; };

/** Merkt sich, wo in der Kabine jeder steht. Rückt jemand auf (Mitspieler getrennt), geht er hinüber statt zu springen. */
export function createKabine() {
  const orte = new Map();
  return {
    leeren() { orte.clear(); },
    /** Ort in Schiffskoordinaten; sofort = ohne Übergang (vor dem Abflug stehen die Teams noch nicht fest). */
    ort(id, team, dt, sofort) {
      const [x, z] = PLAETZE[platzNummer(id, team)]; let o = orte.get(id); if (!o) orte.set(id, o = new THREE.Vector3(x, 0, z));
      const k = sofort ? 1 : 1 - Math.exp(-3 * dt); o.x += (x - o.x) * k; o.z += (z - o.z) * k; return o;
    },
    /** Bots schicken im Luftschiff keinen Blick: Sie stehen zur Kabine gedreht und sehen sich um. */
    botBlick: (id, ort, yaw, t) => yaw + Math.sign(ort.x) * 0.7 + Math.sin(t * 0.35 + id) * 0.45,
  };
}

// Zwei Lichtleisten unter der Decke, als Linien geschlossen ausgerechnet: kein Echtzeitlicht, keine Schattenkarte.
// Himmel und Spiegelungen von oben kommen in der Kabine nur durch Türen und Fenster an, deshalb werden sie dort gedämpft.
const LICHT = (h) => `#include <aomap_fragment>
  { vec3 kN=normalize(vKabN)*(gl_FrontFacing?1.0:-1.0); float kE=0.0;
    float innen=step(abs(vKab.x),2.3)*step(-0.05,vKab.y)*step(vKab.y,${(h + 0.58).toFixed(2)})*smoothstep(-9.5,-5.0,vKab.z)*smoothstep(10.5,6.0,vKab.z)*(1.0-step(${h.toFixed(2)},vKab.y)*step(0.2,kN.y));
    if(innen>0.0){ for(int i=0;i<2;i++){ vec2 q=vec2(i==0?-0.75:0.75,${(h + 0.32).toFixed(2)})-vKab.xy; float hh=max(dot(q,q),0.09), a=-4.31-vKab.z, b=5.61-vKab.z, ra=inversesqrt(hh+a*a), rb=inversesqrt(hh+b*b); kE+=max(dot(kN.xy,q)/hh*(b*rb-a*ra)+kN.z*(ra-rb),0.0); }
      vec3 licht=vec3(1.0,.86,.68)*(kE*KSTAERKE+KSTREU)*innen;
      reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*mix(1.0,.6,innen)+diffuseColor.rgb*(1.0-metalnessFactor)*licht;
      reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*mix(1.0,.55,innen)+material.specularColor*licht*.35; } }`;

/** Lässt die Deckenleuchten auf alle festen Teile des Luftschiffs scheinen. Die Werkstoffe werden kopiert, denn Kisten und Waffen teilen sie. h = Wandhöhe der Kabine. */
export function kabinenlicht(schiff, h) {
  const kopien = new Map();
  for (const m of schiff.children) {
    if (!m.isMesh || m.material.transparent || m.material.emissive.getHex()) continue;
    const alt = m.material; let neu = kopien.get(alt);
    if (!neu) {
      kopien.set(alt, neu = alt.clone()); const key = alt.customProgramCacheKey();
      neu.customProgramCacheKey = () => 'kabine' + key;
      neu.onBeforeCompile = (sh, r) => {
        alt.onBeforeCompile(sh, r);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKab, vKabN;').replace('#include <project_vertex>', '#include <project_vertex>\nvKab=position; vKabN=normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define KSTAERKE .85\n#define KSTREU .3\nvarying vec3 vKab, vKabN;').replace('#include <aomap_fragment>', LICHT(h));
      };
    }
    m.material = neu;
  }
}
