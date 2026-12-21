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
// Verwitterung der Gebäude im Raum des Modells (y = Höhe über dem Boden): Spritzwasser, Laufspuren, abgeplatzter Putz mit Ziegeln
// darunter, Risse, vergrautes Holz, Moos, Rost, blinde und eingeschlagene Scheiben. vZus: x = innen, y = Zufall je Bauteil.
const WETTER_GLSL = `
varying vec3 vOrt; varying vec4 vZus; varying float vZf;
float wh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }
float wf(vec2 p){ return wn(p)*.52+wn(p*2.13+7.1)*.29+wn(p*4.7+3.3)*.19; }`;
const WETTER = {
  putz: `float ab=smoothstep(.615,.635,wg+wu2*.13+(wf(wu*9.0)-.5)*.09-wi*.1), rand=smoothstep(.56,.615,wg+wu2*.13+(wf(wu*9.0)-.5)*.09-wi*.1)*(1.0-ab);
    vec2 zi=wu*vec2(3.9,12.6); zi.x+=.5*mod(floor(zi.y),2.0); vec2 zf=fract(zi); float fuge=smoothstep(.0,.05,min(zf.x,1.0-zf.x))*smoothstep(.0,.16,min(zf.y,1.0-zf.y)), zt=wh(floor(zi)+3.0);
    vec3 zc=mix(vec3(.30,.27,.235),mix(vec3(.20,.085,.055),vec3(.30,.155,.10),zt)*(.75+.5*wk),fuge);
    float ri=abs(wf(wu*.9+21.0)-.5), riss=smoothstep(.011,.002,ri)*smoothstep(.42,.6,wk+wu2*.2);
    diffuseColor.rgb*=mix(1.0,.60,wl*.75)*mix(.80,1.12,wk); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.43,.33),wu2*.8);
    diffuseColor.rgb*=1.0-rand*.22; diffuseColor.rgb*=1.0-riss*.62; diffuseColor.rgb=mix(diffuseColor.rgb,zc*mix(1.0,.6,wu2),ab); wHub=-ab*.014-(1.0-fuge)*ab*.012-riss*.006;`,
  beton: `float ri=abs(wf(wu*.8+11.0)-.5); float riss=smoothstep(.008,.001,ri)*smoothstep(.5,.65,wk); diffuseColor.rgb*=mix(1.0,.55,wl*.8)*mix(.75,1.15,wg); diffuseColor.rgb*=1.0-riss*.6;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.10,.05),smoothstep(.66,.8,wn(vec2(wu.x*2.3+5.0,wu.y*.3)))*.3); diffuseColor.rgb*=mix(1.0,.62,wu2); wHub=-riss*.006;`,
  holz: `float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.12,1.04,.94),(.30+.45*wg)*(1.0-wi*.6)); diffuseColor.rgb*=mix(1.12,.62,wl*.7)*mix(.75,1.15,wk)*mix(1.0,.55,wu2*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.028),smoothstep(.62,.8,wg)*max(oben,wu2)*.5);`,
  stein: `diffuseColor.rgb*=mix(1.05,.58,wl*.7)*mix(.72,1.15,wk)*mix(1.0,.66,wu2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.082,.036)*(.7+.6*wk),smoothstep(.5,.72,wg)*(.25+.55*oben+.3*wu2));`,
  dach: `diffuseColor.rgb*=mix(.68,1.22,vZus.y)*mix(.62,1.12,wk); float mo=smoothstep(.54,.70,wg+(vZus.y-.5)*.12); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.075,.085,.038),vec3(.115,.11,.085),wk),mo*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.25),smoothstep(.70,.78,wf(wu*5.0+4.0))*.35);`,
  stoff: `diffuseColor.rgb*=mix(.62,1.12,wg)*mix(.85,1.08,wk)*mix(1.0,.6,wu2*.8);`,
  rost: `wRost=smoothstep(.40,.60,wk*.5+wg*.42+wu2*.12+(vZus.y-.5)*.2+wl*.06); vec3 rf=mix(vec3(.085,.036,.018),vec3(.24,.105,.042),wf(wu*17.0)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(.7,1.0,wk),rf,wRost);`,
  glas: `wLoch=step(.62,vZus.y)*smoothstep(.40,.43,wn(wu*3.7+vZus.y*40.0)+.25*wn(wu*11.0)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.21,.17),.10+.42*wk*wk); wStaub=wk*wk; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.020,.018),wLoch);`,
};
const ZUFALL = 'fract(sin(dot(floor((modelMatrix*vec4(0.0,0.0,0.0,1.0)).xz*3.0),vec2(12.99,78.23)))*437.58)';

/** surf = Ebene, kachel = Wiederholungen je Meter, staerke = Normalenstärke, farbe = Anteil der Texturfarbe,
 *  kanten = blank geriebene Kanten (Metall), spiegel = Spiegelungen im Bildraum,
 *  wetter = Verwitterung (nur für Geometrie aus src/buildings/baukasten.js: braucht das Attribut „zusatz“). */
export function finishSurface(mat, { surf = 'polymer', kachel = 1, staerke = 1, farbe = 1, kanten = 0, spiegel = false, wetter = null } = {}) {
  const lay = ebene(surf).toFixed(1), f = (v) => (+v).toFixed(4);
  mat.userData.surf = surf; // auch für Einschläge und Geräusche
  mat.customProgramCacheKey = () => ['oberfl', lay, kachel, staerke, farbe, kanten, spiegel, wetter].join();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt;' + (wetter ? 'attribute vec4 zusatz; varying vec3 vOrt; varying vec4 vZus; varying float vZf;' : ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${wetter ? `vOrt=position; vZus=zusatz; vZf=${ZUFALL};` : ''}
        localP=position+${ZUFALL}*7.0; localN=normal;
        #ifdef USE_INSTANCING
          vL2V=mat3(modelViewMatrix)*mat3(instanceMatrix); vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
        #else
          vL2V=mat3(modelViewMatrix); vWelt=(modelMatrix*vec4(transformed,1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt; vec4 obF; vec3 obN;' + TEX_GLSL + (wetter ? WETTER_GLSL + 'float wHub=0.0, wRost=0.0, wLoch=0.0, wStaub=0.0;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        dreiachs(localP*${f(kachel)},localN,${lay},obF,obN);
        diffuseColor.rgb*=mix(vec3(1.0),obF.rgb,${f(farbe)});
        ${kanten ? `vec3 aN=abs(normalize(localN)); float kante=smoothstep(.12,.3,1.0-max(aN.x,max(aN.y,aN.z)))*smoothstep(.75,1.25,obF.r*obF.a)*${f(kanten)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.39),kante);` : ''}
        ${wetter ? `{ vec3 wa=abs(localN); vec2 wu=(wa.y>.75?vOrt.xz:wa.x>wa.z?vOrt.zy:vOrt.xy)+vec2(vZf*37.0,0.0); float wg=wf(wu*.62+vZf*9.0), wk=wf(wu*2.7+5.0), wi=vZus.x, oben=smoothstep(.3,.8,localN.y);
          float wu2=smoothstep(1.05,.0,vOrt.y+(wk-.5)*1.1)*(1.0-wi), wl=smoothstep(.45,.85,wn(vec2(wu.x*3.3+wk*.6,wu.y*.24+3.0)))*(1.0-oben)*(1.0-wi*.7);
          ${WETTER[wetter]} diffuseColor.rgb*=mix(.62,1.0,smoothstep(-.02,.28,vOrt.y+wi)); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*obF.a,.05,1.0);${kanten ? 'roughnessFactor=mix(roughnessFactor,.34,kante);' : ''}${wetter === 'rost' ? 'roughnessFactor=mix(roughnessFactor,.88,wRost);' : wetter === 'glas' ? 'roughnessFactor=mix(roughnessFactor+wStaub*.22,.95,wLoch);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${kanten ? 'metalnessFactor=max(metalnessFactor,kante);' : ''}${wetter === 'rost' ? 'metalnessFactor*=1.0-wRost;' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+normalize(vL2V[0])*obN.x*${f(staerke)}+normalize(vL2V[1])*obN.y*${f(staerke)}+normalize(vL2V[2])*obN.z*${f(staerke)});${wetter === 'putz' || wetter === 'beton' ? `
        { vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition),a=cross(Y,normal),b=cross(normal,X); float d=dot(X,a); vec2 h=clamp(vec2(dFdx(wHub),dFdy(wHub)),-.02,.02); normal=normalize(abs(d)*normal+sign(d)*(h.x*a+h.y*b)*exp(-length(vViewPosition)*.05)); }` : ''}`)
      .replace('#include <aomap_fragment>', wetter ? `#include <aomap_fragment>
        { float wo=mix(1.0,.30,vZus.x); ${wetter === 'glas' ? 'wo*=1.0-wLoch*.8;' : ''} reflectedLight.indirectDiffuse*=wo; reflectedLight.indirectSpecular*=wo; }` : '#include <aomap_fragment>');
    if (spiegel) mitSpiegelung(sh, 'vWelt');
  };
}
