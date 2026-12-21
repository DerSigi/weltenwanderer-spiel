// Spiegelungen im Bildraum (SSR): glatte Flächen (Wasser, Pfützen, Glas, polierter Boden) spiegeln das zuletzt
// gezeichnete Bild. Wo der Strahl nichts trifft, bleibt die Spiegelung der Umgebungskarte (Himmel, Berge, Häuser).
import * as THREE from 'three';

export const ssrUniforms = {
  uVorbild: { value: null },                    // letztes Bild (halbe Auflösung), Alpha = Abstand entlang der Blickachse
  uVorVP: { value: new THREE.Matrix4() }, uVorBlick: { value: new THREE.Matrix4() },
  uSSR: { value: 0 },                           // Anzahl Schritte, 0 = aus
};
export const SSR_GLSL = `
uniform sampler2D uVorbild; uniform mat4 uVorVP; uniform mat4 uVorBlick; uniform int uSSR;
// Liefert die gespiegelte Farbe, a = Vertrauen (0 = kein Treffer)
vec4 spiegelbild(vec3 p, vec3 r, float rauh){
  if(uSSR<1) return vec4(0.0);
  float z0=-(uVorBlick*vec4(p,1.0)).z, stufe=.12+z0*.018, weg=stufe*(.6+.8*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))));
  float vorher=0.0;
  for(int i=0;i<uSSR;i++){
    vec3 q=p+r*weg; vec4 c=uVorVP*vec4(q,1.0); if(c.w<=0.0) break;
    vec2 uv=c.xy/c.w*.5+.5; if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) break;
    float z=-(uVorBlick*vec4(q,1.0)).z, s=textureLod(uVorbild,uv,0.0).a, diff=z-s;
    if(diff>0.0 && diff<stufe*2.2+z*.02 && s>.9){
      float a=vorher,b=weg; // Treffer eingrenzen
      for(int k=0;k<5;k++){ float m=(a+b)*.5; vec3 h=p+r*m; vec4 d=uVorVP*vec4(h,1.0); uv=d.xy/d.w*.5+.5;
        if(-(uVorBlick*vec4(h,1.0)).z>textureLod(uVorbild,uv,0.0).a) b=m; else a=m; }
      vec2 rand=smoothstep(vec2(0.0),vec2(.09),uv)*smoothstep(vec2(0.0),vec2(.09),1.0-uv);
      return vec4(min(textureLod(uVorbild,uv,rauh*8.0).rgb,vec3(12.0)),rand.x*rand.y);
    }
    vorher=weg; weg+=stufe; stufe*=1.17;
  }
  return vec4(0.0);
}`;
/** Bindet die Spiegelung in ein MeshStandardMaterial ein (in onBeforeCompile aufrufen). wPos = Weltposition im Fragment-Shader. */
export function mitSpiegelung(sh, wPos, grenze = 0.32) {
  Object.assign(sh.uniforms, ssrUniforms);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SSR_GLSL)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    if(material.roughness<${grenze.toFixed(3)}){
      vec3 rV=reflect(-geometryViewDir,normal), rW=normalize((vec4(rV,0.0)*viewMatrix).xyz);
      vec4 sb=spiegelbild(${wPos}+rW*.02,rW,material.roughness);
      radiance=mix(radiance,sb.rgb,sb.a*smoothstep(${grenze.toFixed(3)},${(grenze * 0.6).toFixed(3)},material.roughness));
    }`);
}
