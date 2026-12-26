// Wasser: Farbe je Karte aus render/stimmung.js. Tiefe kommt aus der Bodentextur (Ufer durchsichtig, tief dunkel), Spiegelung aus dem Bild (SSR) und der Umgebungskarte.
import * as THREE from 'three';
import { mitSpiegelung } from '../render/spiegelung.js';
import { BODEN_LESEN } from './gras.js';
import { LICHT } from '../render/himmel.js';

let wellen;
/** Kachelbare Wellen-Normalen: Summe vieler gerichteter Sinuswellen (nahtlos durch ganze Wellenzahlen). */
function wellenTextur() {
  if (wellen) return wellen;
  const N = 256, d = new Uint8Array(N * N * 4), W = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const k = 2 + 34 * r() ** 1.6, a = 0.5 + (r() - 0.5) * 2.6; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / k ** 0.92]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0, h = 0; for (const [a, b, p, q] of W) { const t = (a * x + b * y) / N * 6.283 + p, c = Math.cos(t) * q; dx += a * c; dy += b * c; h += Math.sin(t) * q; }
    const k = 0.05, l = Math.hypot(dx * k, dy * k, 1), i = (y * N + x) * 4; d[i] = (-dx * k / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy * k / l * 0.5 + 0.5) * 255; d[i + 2] = Math.max(0, Math.min(255, 128 + h * 40)); d[i + 3] = 255;
  }
  wellen = new THREE.DataTexture(d, N, N); wellen.wrapS = wellen.wrapT = THREE.RepeatWrapping; wellen.generateMipmaps = true; wellen.minFilter = THREE.LinearMipmapLinearFilter; wellen.magFilter = THREE.LinearFilter; wellen.anisotropy = 8; wellen.needsUpdate = true;
  return wellen;
}
/** farben = [flach, tief] */
export function createWasser(boden, [flach, tief]) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, transparent: true, depthWrite: true });
  const U = { uZ: { value: 0 }, uWellen: { value: wellenTextur() }, uBoden: { value: boden }, uWelt: { value: boden.userData.welt }, uFlach: { value: new THREE.Color(flach) }, uTief: { value: new THREE.Color(tief) }, uSonneR: LICHT.uSonneR, uSonneF: LICHT.uSonneF };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec3 uFlach,uTief,uSonneR,uSonneF; uniform float uZ; uniform sampler2D uWellen; vec3 wn; float schaum, tiefe; ${BODEN_LESEN}
      vec3 wl(vec2 p){ return texture2D(uWellen,p).rgb*2.0-1.0; }`)
      .replace('#include <color_fragment>', `
        vec2 p=vW.xz; float d=length(vW-cameraPosition), fern=smoothstep(20.0,500.0,d);
        vec3 a=wl(p*.043+uZ*vec2(.010,.007)), b=wl(p.yx*.117+uZ*vec2(-.021,.016)), c=wl(p*.39+uZ*vec2(.045,-.05)), g=wl(p.yx*.0091+uZ*.0022);
        wn=normalize(vec3((a.xy*.7+b.yx*.5*(1.0-smoothstep(60.0,300.0,d))+c.xy*.3*(1.0-smoothstep(8.0,60.0,d))+g.yx*.8)*mix(.20,.12,smoothstep(5.0,160.0,d)),1.0));
        float h=bodenHoehe(p); tiefe=max(-h,0.0); float rand=tiefe+(b.z*.10+a.z*.12)*.8;
        schaum=smoothstep(.16,.02,rand)*.75+smoothstep(.12,.0,abs(rand-.34-.09*sin(uZ*.9+a.z*4.0)))*smoothstep(.0,.35,c.z+b.z)*.4;
        schaum*=1.0-smoothstep(120.0,260.0,d); vec3 V=normalize(cameraPosition-vW);
        float weg=tiefe/max(V.y,.22); float dicht=1.0-exp(-weg*.62);
        diffuseColor.rgb=mix(uFlach,uTief,1.0-exp(-tiefe*.42)); // Sonne scheint durch die Wellenkämme
        { float kamm=clamp(.5+a.z*.5+g.z*.35,0.0,1.0), durch=pow(max(dot(-V,uSonneR),0.0),3.0)*.8+.25; diffuseColor.rgb+=uFlach*uSonneF*kamm*kamm*durch*.11*(1.0-fern*.6); } diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.74,.72),schaum);
        float fr=.02+.98*pow(1.0-max(dot(V,normalize(vec3(wn.x,wn.z,wn.y))),0.0),5.0);
        diffuseColor.a=clamp(max(dicht*.96,max(fr,schaum)),0.0,1.0)*smoothstep(-.02,.05,tiefe+.02);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.07,.24,smoothstep(40.0,700.0,length(vW-cameraPosition))),.8,schaum);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(wn.x,wn.z,wn.y,0.0)).xyz);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(40.0));');
    mitSpiegelung(sh, 'vW', 0.4, 'vec3(0.0,1.0,0.0)');
  };
  const w = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), mat); w.renderOrder = -5; w.userData.zeit = (t) => { U.uZ.value = t; };
  return w;
}

/** Land hinter der Kartengrenze bei Karten, die nicht am Meer liegen: weite Fläche mit Feldern und Flecken in der Farbe der Gegend (render/stimmung.js, `umland`). */
export function createUmland(farbe) {
  const mat = new THREE.MeshStandardMaterial({ color: farbe, roughness: 1, metalness: 0 });
  mat.customProgramCacheKey = () => 'umland';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; float uh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float un(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(uh(i),uh(i+vec2(1,0)),f.x),mix(uh(i+vec2(0,1)),uh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `{ vec2 p=vW.xz; vec2 q=(mat2(.91,.41,-.41,.91)*p+vec2(un(p*.006),un(p*.006+9.0))*90.0)/vec2(120.0,75.0); float feld=uh(floor(q)); vec2 r=abs(fract(q)-.5);
        diffuseColor.rgb*=mix(.72,1.28,feld)*mix(vec3(1.0),vec3(1.12,1.0,.80),step(.6,feld)); diffuseColor.rgb*=1.0-.4*smoothstep(.47,.49,max(r.x,r.y)); diffuseColor.rgb*=.72+.56*(un(p*.05)*.5+un(p*.31)*.3+un(p*1.7)*.2); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.2;');
  };
  return new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), mat);
}
