// Gras: echte Halme rund um die Kamera, komplett auf der Grafikkarte platziert. Höhe, Dichte und Farbe kommen aus
// einer Bodentextur, die zum Gelände-Netz passt; so kostet das Gras keine Rechenzeit im Spiel.
import * as THREE from 'three';
import { WORLD_SIZE } from './terrain.js';
import { wind } from '../nature/laub.js';

// Liest das Geländenetz punktgenau (gleiche Dreiecke wie PlaneGeometry). uBoden: Höhe, Grasdichte, Farbe (gepackt), –
export const BODEN_LESEN = `
uniform highp sampler2D uBoden;
vec3 bodenAt(vec2 xz, out vec3 farbe){
  ivec2 n=textureSize(uBoden,0); float w=float(n.x-1); vec2 g=clamp((xz/WELT+.5)*w,vec2(0.0),vec2(w-.001)); ivec2 i=ivec2(floor(g)); vec2 f=g-floor(g);
  vec4 a=texelFetch(uBoden,i,0), b=texelFetch(uBoden,i+ivec2(0,1),0), c=texelFetch(uBoden,i+ivec2(1,1),0), d=texelFetch(uBoden,i+ivec2(1,0),0);
  float h=f.x+f.y<1.0 ? a.x+(d.x-a.x)*f.x+(b.x-a.x)*f.y : c.x+(b.x-c.x)*(1.0-f.x)+(d.x-c.x)*(1.0-f.y);
  farbe=vec3(floor(a.z/65536.0),mod(floor(a.z/256.0),256.0),mod(a.z,256.0))/255.0;
  return vec3(h,mix(mix(a.y,d.y,f.x),mix(b.y,c.y,f.x),f.y),d.x-a.x);
}
float bodenHoehe(vec2 xz){ vec3 f; return abs(xz.x)>WELT*.5||abs(xz.y)>WELT*.5 ? -20.0 : bodenAt(xz,f).x; }`.replace(/WELT/g, () => 'uWelt').replace('uniform highp', 'uniform float uWelt;\nuniform highp');

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function bodenTextur(terrain, placed, pads) {
  const geo = terrain.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color, bo = geo.attributes.boden, n = Math.round(Math.sqrt(pos.count));
  const d = new Float32Array(n * n * 4);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), w = Math.max(0, 1 - bo.getX(i) * 1.35) * (1 - bo.getY(i)) * smooth(0.45, 0.1, bo.getZ(i)) * (1 - bo.getW(i)) * smooth(1.3, 2.4, y) * smooth(0.62, 0.86, nor.getY(i)) * smooth(130, 90, y);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    d[i * 4] = y; d[i * 4 + 1] = w; d[i * 4 + 2] = c(col.getX(i)) * 65536 + c(col.getY(i)) * 256 + c(col.getZ(i)); d[i * 4 + 3] = 1;
  }
  // unter Gebäuden wächst nichts
  const box = new THREE.Box3(), inv = new THREE.Matrix4(), p = new THREE.Vector3(), s = WORLD_SIZE / (n - 1);
  for (const g of placed) {
    g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); box.makeEmpty(); const b = new THREE.Box3();
    g.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); box.union(b); } });
    const r = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * g.scale.x + 1, x0 = g.position.x, z0 = g.position.z;
    for (let j = Math.max(0, Math.floor((z0 - r) / s + (n - 1) / 2)); j <= Math.min(n - 1, (z0 + r) / s + (n - 1) / 2); j++) for (let i = Math.max(0, Math.floor((x0 - r) / s + (n - 1) / 2)); i <= Math.min(n - 1, (x0 + r) / s + (n - 1) / 2); i++) {
      p.set(i * s - WORLD_SIZE / 2, g.position.y + 0.5, j * s - WORLD_SIZE / 2).applyMatrix4(inv);
      if (p.x > box.min.x - 0.3 && p.x < box.max.x + 0.3 && p.z > box.min.z - 0.3 && p.z < box.max.z + 0.3) d[(j * n + i) * 4 + 1] = 0;
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; t.userData = { welt: WORLD_SIZE }; return t;
}

function bueschel(halme, breit) { // Büschel aus gebogenen Halmen; uv.y = Höhe am Halm, uv.x = Zufall
  const P = [], U = [], I = []; let s = 11; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < halme; i++) {
    const a = r() * 6.283, R = Math.sqrt(r()) * 0.17 * breit, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.5 + r() * 0.6, w = (0.0045 + r() * 0.005) * breit, b = a + (r() - 0.5) * 2.4, k = h * (0.2 + r() * 0.65), f = r() * 6.283, q = P.length / 3, z0 = r();
    for (const [t, br] of [[0, 1], [0.4, 0.85], [0.75, 0.5]]) for (const sd of [-1, 1]) { P.push(x + Math.cos(b) * k * t * t + Math.cos(f) * w * br * sd, h * t * (1 - 0.18 * t), z + Math.sin(b) * k * t * t + Math.sin(f) * w * br * sd); U.push(z0, t); }
    P.push(x + Math.cos(b) * k, h * 0.82, z + Math.sin(b) * k); U.push(z0, 1);
    I.push(q, q + 1, q + 3, q, q + 3, q + 2, q + 2, q + 3, q + 5, q + 2, q + 5, q + 4, q + 4, q + 5, q + 6);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g;
}
export function createGras(boden, menge) {
  const gruppe = new THREE.Group(); gruppe.name = 'Gras';
  const ring = (reihen, abstand, halme, breit, innen) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide });
    const U = { uBoden: { value: boden }, uWelt: { value: boden.userData.welt }, uMitte: { value: new THREE.Vector2() }, uWind: wind, uMenge: { value: menge } }; const weite = reihen * abstand;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        ${BODEN_LESEN} uniform vec2 uMitte; uniform float uWind,uMenge; varying vec3 vGras; varying float vH;
        vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }`)
        .replace('#include <begin_vertex>', `
        vec2 zelle=vec2(float(gl_InstanceID%${reihen}),float(gl_InstanceID/${reihen})); vec2 feld=floor(uMitte/${abstand.toFixed(3)});
        zelle=feld+mod(zelle-feld,${reihen}.0)-${(reihen / 2).toFixed(1)}; vec2 zf=h2(mod(zelle,1024.0)), z2=h2(mod(zelle,1024.0)+71.0);
        vec2 ort=(zelle+zf)*${abstand.toFixed(3)}; vec3 bf; vec3 bo=bodenAt(ort,bf); float weg=distance(ort,uMitte);
        float fleck=sin(ort.x*.21+sin(ort.y*.17)*2.0)*sin(ort.y*.19+1.3)*.5+.5;
        float gr=step(z2.x,bo.y*uMenge*(.45+.75*fleck))*step(abs(ort.x),uWelt*.5-2.0)*step(abs(ort.y),uWelt*.5-2.0);
        gr*=smoothstep(${(weite * 0.5).toFixed(2)},${(weite * 0.36).toFixed(2)},weg)*smoothstep(${(innen * 0.72).toFixed(2)},${(innen + 0.01).toFixed(2)},weg+${innen ? '0.0' : '1.0'});
        float hoehe=(.24+.30*zf.x+.24*fleck)*gr*mix(.55,1.0,bo.y);
        float c1=cos(z2.y*6.283),s1=sin(z2.y*6.283); vec3 transformed=position; transformed.xz=mat2(c1,s1,-s1,c1)*transformed.xz; transformed.y*=hoehe; transformed.xz*=gr*(.6+hoehe);
        float bw=sin(uWind*1.7+ort.x*.35+ort.y*.27)*.5+sin(uWind*4.3+ort.x*1.7+zf.y*6.0)*.22; transformed.xz+=vec2(.8,.55)*(bw+.35)*uv.y*uv.y*hoehe*.42;
        vec2 fuss=ort+transformed.xz-cameraPosition.xz; float tritt=smoothstep(.75,.15,length(fuss))*step(abs(cameraPosition.y-bo.x-1.0),1.2); transformed.y*=1.0-tritt*.8; transformed.xz+=normalize(fuss+.001)*tritt*uv.y*.15;
        transformed+=vec3(ort.x,bo.x-.02,ort.y);
        vec3 trocken=vec3(.30,.245,.12), frisch=mix(vec3(.060,.088,.022),vec3(.105,.125,.038),zf.y);
        vGras=mix(mix(frisch,bf*vec3(1.05,1.12,.9),.45),trocken,smoothstep(.62,.98,uv.x+fleck*.12-.05)*.8); vH=uv.y;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGras; varying float vH;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb=vGras*mix(.32,1.35,vH);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_SUN_LIGHTS>0
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.2,1.25,.6)*directLight.color*pow(max(dot(-geometryViewDir,directLight.direction),0.0),3.0)*.55*vH;
        #endif`);
    };
    mat.customProgramCacheKey = () => `gras${reihen},${abstand},${innen}`;
    const m = new THREE.Mesh(bueschel(halme, breit), mat); m.geometry.instanceCount = reihen * reihen; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false;
    m.onBeforeRender = (r, s, cam) => { U.uMitte.value.set(cam.position.x, cam.position.z); mat.uniformsNeedUpdate = true; };
    return m;
  };
  gruppe.userData.dichte = (k) => { for (const c of [...gruppe.children]) { c.geometry.dispose(); c.material.dispose(); gruppe.remove(c); }
    const r = Math.round(150 * Math.sqrt(k) / 2) * 2, f = Math.round(150 * Math.sqrt(k) / 2) * 2;
    gruppe.add(ring(r, 44 / r, 9, 1, 0), ring(f, 150 / f, 7, 3.2, 17)); };
  gruppe.userData.dichte(1); return gruppe;
}
