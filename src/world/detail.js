// Oberflächen-Shader: legt eine Textur-Ebene (src/render/texturen.js) dreiachsig im Raum des Objekts auf ein
// MeshStandardMaterial. So brauchen die Modelle keine UVs und Details bleiben fest am Objekt.
import { texUniforms, ebene } from '../render/texturen.js';
import { mitSpiegelung } from '../render/spiegelung.js';

export const TEX_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uTexC; uniform sampler2DArray uTexN; uniform vec4 uMittel[16];
// Dreiachsige Projektion: Farbe relativ zum Mittelwert, Rauheit relativ, Normalenversatz im Objektraum
void dreiachs(vec3 p, vec3 n, float lay, out vec4 farbe, out vec3 dn){
  vec3 w=pow(abs(n),vec3(5.0)); w/=w.x+w.y+w.z; farbe=vec4(0.0); dn=vec3(0.0); vec4 m=uMittel[int(lay)];
  vec3 px=dFdx(p), py=dFdy(p);
  if(w.x>.04){ vec4 t=textureGrad(uTexN,vec3(p.zy,lay),px.zy,py.zy); farbe+=w.x*vec4(textureGrad(uTexC,vec3(p.zy,lay),px.zy,py.zy).rgb/m.rgb,t.b/m.a); dn+=w.x*vec3(0.0,t.y*2.0-1.0,t.x*2.0-1.0); }
  if(w.y>.04){ vec4 t=textureGrad(uTexN,vec3(p.xz,lay),px.xz,py.xz); farbe+=w.y*vec4(textureGrad(uTexC,vec3(p.xz,lay),px.xz,py.xz).rgb/m.rgb,t.b/m.a); dn+=w.y*vec3(t.x*2.0-1.0,0.0,t.y*2.0-1.0); }
  if(w.z>.04){ vec4 t=textureGrad(uTexN,vec3(p.xy,lay),px.xy,py.xy); farbe+=w.z*vec4(textureGrad(uTexC,vec3(p.xy,lay),px.xy,py.xy).rgb/m.rgb,t.b/m.a); dn+=w.z*vec3(t.x*2.0-1.0,t.y*2.0-1.0,0.0); }
}`;
const ZUFALL = 'fract(sin(dot(floor((modelMatrix*vec4(0.0,0.0,0.0,1.0)).xz*3.0),vec2(12.99,78.23)))*437.58)';

/** surf = Ebene, kachel = Wiederholungen je Meter, staerke = Normalenstärke, farbe = Anteil der Texturfarbe,
 *  kanten = blank geriebene Kanten (Metall), spiegel = Spiegelungen im Bildraum. */
export function finishSurface(mat, { surf = 'polymer', kachel = 1, staerke = 1, farbe = 1, kanten = 0, spiegel = false } = {}) {
  const lay = ebene(surf).toFixed(1), f = (v) => (+v).toFixed(4);
  mat.userData.surf = surf; // auch für Einschläge und Geräusche
  mat.customProgramCacheKey = () => ['oberfl', lay, kachel, staerke, farbe, kanten, spiegel].join();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        localP=position+${ZUFALL}*7.0; localN=normal;
        #ifdef USE_INSTANCING
          vL2V=mat3(modelViewMatrix)*mat3(instanceMatrix); vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
        #else
          vL2V=mat3(modelViewMatrix); vWelt=(modelMatrix*vec4(transformed,1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt; vec4 obF; vec3 obN;' + TEX_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        dreiachs(localP*${f(kachel)},localN,${lay},obF,obN);
        diffuseColor.rgb*=mix(vec3(1.0),obF.rgb,${f(farbe)});
        ${kanten ? `vec3 aN=abs(normalize(localN)); float kante=smoothstep(.12,.3,1.0-max(aN.x,max(aN.y,aN.z)))*smoothstep(.75,1.25,obF.r*obF.a)*${f(kanten)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.39),kante);` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*obF.a,.05,1.0);${kanten ? 'roughnessFactor=mix(roughnessFactor,.34,kante);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${kanten ? 'metalnessFactor=max(metalnessFactor,kante);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+normalize(vL2V[0])*obN.x*${f(staerke)}+normalize(vL2V[1])*obN.y*${f(staerke)}+normalize(vL2V[2])*obN.z*${f(staerke)});`);
    if (spiegel) mitSpiegelung(sh, 'vWelt');
  };
}
