// Himmel: physikalische Streuung (three Sky) mit eigenen, beleuchteten Wolken und Schleierwolken.
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

export const SONNE = new THREE.Vector3(0.74, 0.60, 0.26).normalize();
const WOLKEN = `
  if(direction.y>0.0){
    vec2 q=direction.xz/(direction.y+.09); float zeit=time*.0016;
    vec2 u=q*.62+zeit; vec2 w=vec2(fbm(u*1.3+3.1,.7),fbm(u*1.3+9.7,.3));
    float d=fbm(u*1.5+w*.42,zeit*.4)*.62+.5*noise(u*.55+4.0);
    vec2 zurSonne=normalize(vSunDirection.xz)*.13;
    float d2=fbm((u+zurSonne)*1.5+w*.42,zeit*.4)*.62+.5*noise((u+zurSonne)*.55+4.0);
    float dichte=smoothstep(-.02,.62,d), dick=clamp(d,0.0,1.0);
    float licht=clamp(.55+(d-d2)*1.5,0.0,1.0)*exp(-dick*1.15);
    vec3 hell=mix(vec3(1.0,.86,.7),vec3(1.0,.97,.93),smoothstep(.0,.5,direction.y))*1.75, dunkel=mix(texColor,vec3(.3,.35,.42),.72);
    float saum=pow(max(cosTheta,0.0),9.0)*(1.0-dichte)*2.4;
    vec3 wf=mix(dunkel,hell,licht)+hell*saum*dichte;
    float fern=smoothstep(.015,.2,direction.y);
    texColor=mix(texColor,mix(texColor,wf,.25+.75*fern),dichte*.93*smoothstep(.0,.06,direction.y));
    vec2 z=q*vec2(.16,.62)+zeit*.6; float zi=smoothstep(.0,.95,fbm(z*1.4+fbm(z*.8,.2)*.5,.1)+.12)*(1.0-dichte)*.38*fern;
    texColor=mix(texColor,vec3(.98,.95,.92)*1.15,zi);
  }
  // Dunst am Horizont, darunter gedeckter Boden
  float hor=exp(-abs(direction.y)*9.0); vec3 dunst=mix(vec3(.66,.70,.735),vec3(1.06,.91,.73),pow(max(dot(normalize(direction.xz),normalize(vSunDirection.xz))*.5+.5,0.0),3.0))*.88;
  texColor=mix(texColor,dunst,hor*.72); if(direction.y<0.0) texColor=mix(texColor,vec3(.13,.13,.105),smoothstep(0.0,-.12,direction.y)*(1.0-uHoch)); if(direction.y<0.0) texColor=mix(texColor,mix(dunst*vec3(1.3,1.36,1.42),vec3(.26,.31,.36),smoothstep(0.0,-.13,direction.y)),uHoch); // uHoch: hoch über dem Meer endet die See im Dunst statt an dunklem Boden
  // uNeutral: für die Umgebungskarte entfärbt, sonst werden Schatten und Metall zu blau
  texColor=mix(texColor,vec3(dot(texColor,vec3(.2126,.7152,.0722)))*vec3(1.045,1.0,.93),uNeutral);
`;
export function createHimmel() {
  const s = new Sky(); s.scale.setScalar(3200); const m = s.material, u = m.uniforms;
  u.uNeutral = { value: 0.16 }; u.uHoch = { value: 0 }; m.fragmentShader = 'uniform float uNeutral, uHoch;\n' + m.fragmentShader.replace('// Clouds', WOLKEN + '\n// Clouds');
  u.turbidity.value = 5; u.rayleigh.value = 1.25; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8; u.cloudCoverage.value = 0;
  u.sunPosition.value.copy(SONNE).multiplyScalar(1000);
  return s;
}
