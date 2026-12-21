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
float ssrTiefe(vec2 uv){ return texelFetch(uVorbild,ivec2(uv*vec2(textureSize(uVorbild,0))),0).a; }
vec3 ssrFarbe(vec2 uv, float rauh){ vec3 c=textureLod(uVorbild,uv,0.0).rgb; if(rauh>.06){ vec2 h=vec2(rauh*.05,rauh*.09); c=c*.32+.17*(textureLod(uVorbild,uv+h,0.0).rgb+textureLod(uVorbild,uv-h,0.0).rgb+textureLod(uVorbild,uv+vec2(h.x,-h.y),0.0).rgb+textureLod(uVorbild,uv+vec2(-h.x,h.y),0.0).rgb); } return min(c,vec3(12.0)); }
float ssrRand(vec2 uv){ vec2 r=smoothstep(vec2(0.0),vec2(.045),uv)*smoothstep(vec2(0.0),vec2(.045,.16),1.0-uv); return r.x*r.y; }
// Liefert die gespiegelte Farbe, a = Vertrauen (0 = kein Treffer). Der Strahl läuft gleichmäßig über das Bild (nicht durch den Raum):
// keine Streifen in der Nähe, keine Lücken in der Ferne. Ohne Treffer zählt, was im Bild in dieser Richtung liegt (Himmel, Berge).
vec4 spiegelbild(vec3 p, vec3 r, vec3 n, float rauh){
  if(uSSR<1) return vec4(0.0);
  vec4 A=uVorVP*vec4(p,1.0), D=uVorVP*vec4(r,0.0); if(A.w<=0.0) return vec4(0.0);
  float L=clamp(A.w*8.0,30.0,600.0); if(D.w<0.0) L=min(L,(A.w-.06)/-D.w);
  vec4 B=A+D*L; vec2 u0=A.xy/A.w*.5+.5, du=B.xy/B.w*.5+.5-u0; du+=vec2(lessThan(abs(du),vec2(1e-6)))*2e-6;
  vec2 g=(step(vec2(0.0),du)-u0)/du; float tm=clamp(min(g.x,g.y),0.0,1.0), i0=1.0/A.w, i1=1.0/B.w, zv=A.w, sv=0.0;
  vec4 fern=vec4(0.0); if(D.w>1e-4){ vec2 uv=D.xy/D.w*.5+.5; if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0&&ssrTiefe(uv)>A.w+L*.3) fern=vec4(ssrFarbe(uv,rauh),ssrRand(uv)); }
  for(int i=1;i<=uSSR;i++){
    float k=float(i)/float(uSSR), s=tm*k*sqrt(k), z=1.0/mix(i0,i1,s), o=ssrTiefe(min(u0+du*s,vec2(.9999))), d=z-o;
    // Treffer müssen vor der spiegelnden Fläche liegen, sonst spiegelt sich das Wasser streifig selbst
    vec3 h=cameraPosition+(p+r*(L*s*i1*z)-cameraPosition)*(o/z)-p;
    if(d>0.0 && d<abs(z-zv)*1.25+.12+z*.012 && dot(h,n)>.03+o*.006){
      float a=sv,b=s; for(int j=0;j<6;j++){ float m=(a+b)*.5; if(1.0/mix(i0,i1,m)>ssrTiefe(u0+du*m)) b=m; else a=m; }
      vec2 uv=u0+du*b, e=1.5/vec2(textureSize(uVorbild,0)); float g=.25+z*.03; // einzelne Halme ergäben schwarze Punkte: nur zusammenhängende Flächen spiegeln voll
      float v=step(abs(ssrTiefe(uv+vec2(e.x,0.0))-o),g)+step(abs(ssrTiefe(uv-vec2(e.x,0.0))-o),g)+step(abs(ssrTiefe(uv+vec2(0.0,e.y))-o),g)+step(abs(ssrTiefe(uv-vec2(0.0,e.y))-o),g);
      return mix(fern,vec4(ssrFarbe(uv,rauh),ssrRand(uv)),smoothstep(.9,3.0,v));
    }
    zv=z; sv=s;
  }
  return fern;
}`;
/** Bindet die Spiegelung in ein MeshStandardMaterial ein (in onBeforeCompile aufrufen). wPos = Weltposition im Fragment-Shader,
 *  flaeche = Weltnormale der glatten Grundfläche (ohne Wellen). */
export function mitSpiegelung(sh, wPos, grenze = 0.32, flaeche = 'normalize(rW-normalize(' + wPos + '-cameraPosition))') {
  Object.assign(sh.uniforms, ssrUniforms);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SSR_GLSL)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    if(material.roughness<${grenze.toFixed(3)}){
      vec3 rV=reflect(-geometryViewDir,normal), rW=normalize((vec4(rV,0.0)*viewMatrix).xyz);
      vec4 sb=spiegelbild(${wPos}+rW*.02,rW,${flaeche},material.roughness);
      radiance*=mix(vec3(1.0),vec3(.88,1.0,1.13),smoothstep(.3,.1,material.roughness)); // Himmel in glatten Flächen wieder blau (Umgebungskarte ist entfärbt)
      radiance=mix(radiance,sb.rgb,sb.a*smoothstep(${grenze.toFixed(3)},${(grenze * 0.6).toFixed(3)},material.roughness));
    }`);
}
