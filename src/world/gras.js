// Gras: echte Halme rund um die Kamera. Die Wiese besteht aus Rasenstücken von 3 m (nah) und 9 m (fern); nur Stücke im
// Blickfeld werden gezeichnet, je Entfernungsstufe mit einem Aufruf. Höhe, Dichte und Farbe kommen aus einer Bodentextur, die
// zum Gelände-Netz passt. Mit der Entfernung werden Halme ausgedünnt und breiter, ohne sichtbare Stufen.
import * as THREE from 'three';
import { WORLD_SIZE } from './terrain.js';
import { wind } from '../nature/laub.js';
import { createFernwald } from '../nature/fernwald.js';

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

const STUECK = 3, NAH = 7, MITTE = 24, WEIT = 96, DICHTE = 420, D0 = 3.2; // Meter; Halme je m² direkt vor der Kamera
const dichteBei = (d) => Math.min(1, (D0 / Math.max(d, 0.01)) ** 1.55);
/** Rasenstück(e): je Halm Wurzel (x,z in 0..1), Rang (0..1 = Reihenfolge beim Ausdünnen), 4 Zufallswerte. felder² Stücke, glieder = Abschnitte je Halm. */
function rasen(anzahl, gesamt, felder, glieder) {
  let s = 4711; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, W = [];
  for (let i = 0; i < anzahl; i++) { // Halme stehen in Horsten
    const hx = r(), hz = r(), g = i % 3; W.push([g ? W[i - g][7] + (hx - 0.5) * 0.035 : hx, g ? W[i - g][8] + (hz - 0.5) * 0.035 : hz, i / gesamt, r(), r(), r(), r(), hx, hz]); if (g) { W[i][7] = W[i - g][7]; W[i][8] = W[i - g][8]; }
  }
  const nv = glieder * 2 + 1, n = anzahl * felder * felder, P = new Float32Array(n * nv * 3), U = new Float32Array(n * nv * 2), Z = new Uint8Array(n * nv * 4), F = new Uint8Array(n * nv * 4), I = new Uint32Array(n * (glieder * 2 - 1) * 3); let v = 0, k = 0;
  for (let fz = 0; fz < felder; fz++) for (let fx = 0; fx < felder; fx++) for (const w of W) {
    const q = v; for (let i = 0; i < nv; i++, v++) { P[v * 3] = w[0]; P[v * 3 + 1] = w[2]; P[v * 3 + 2] = w[1]; U[v * 2] = i === nv - 1 ? 0 : i & 1 ? 1 : -1; U[v * 2 + 1] = (i >> 1) / glieder; for (let j = 0; j < 4; j++) Z[v * 4 + j] = w[3 + j] * 255; F[v * 4] = fx; F[v * 4 + 1] = fz; }
    for (let i = 0; i < glieder - 1; i++) { const b = q + i * 2; I[k++] = b; I[k++] = b + 1; I[k++] = b + 3; I[k++] = b; I[k++] = b + 3; I[k++] = b + 2; }
    I[k++] = q + nv - 3; I[k++] = q + nv - 2; I[k++] = q + nv - 1;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * nv * 4), 4, true)); g.setAttribute('zufall', new THREE.BufferAttribute(Z, 4, true)); g.setAttribute('feld', new THREE.BufferAttribute(F, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.instanceCount = 0; return g;
}
const MAX = 220;
function halmMaterial(U) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      ${BODEN_LESEN} uniform vec2 uStueck[${MAX}]; uniform vec2 uMitte; uniform float uWind,uMenge,uWeite; attribute vec4 zufall,feld; varying vec3 vGras; varying float vH;
      float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <beginnormal_vertex>', `
      vec2 eck=uStueck[gl_InstanceID]+feld.xy, wu=position.xz; float hz=h1(mod(eck,512.0)); if(hz<.5) wu.x=1.0-wu.x; if(fract(hz*2.0)<.5) wu.y=1.0-wu.y; if(fract(hz*4.0)<.5) wu=wu.yx;
      vec2 ort=(eck+wu)*${STUECK.toFixed(1)}; float weg=distance(ort,uMitte), t=uv.y, winkel=zufall.x*6.283;
      vec3 bf; vec3 bo=bodenAt(clamp(ort,-uWelt*.5+1.0,uWelt*.5-1.0),bf);
      float fleck=wn(ort*.33+40.0), gross=wn(ort*.07+9.0), da=min(1.0,pow(${D0.toFixed(1)}/max(weg,.01),1.55));
      float an=step(fract(zufall.w*7.13+zufall.y*3.7),bo.y*uMenge*(.55+.9*fleck)*1.6)*step(abs(ort.x),uWelt*.5-2.0)*step(abs(ort.y),uWelt*.5-2.0);
      an*=smoothstep(da,da*.72,position.y)*smoothstep(uWeite,uWeite*.72,weg);
      float hoehe=(.05+.11*zufall.y+.24*fleck*fleck*(.5+.5*zufall.z)+.12*gross*gross)*mix(.45,1.0,bo.y)*an, aehre=step(.978,zufall.w)*step(.35,gross); hoehe*=1.0+aehre*.9;
      vec2 ri=vec2(cos(winkel),sin(winkel)), quer=vec2(-ri.y,ri.x); float bieg=hoehe*(.25+.75*zufall.z)*(1.0-aehre*.6);
      vec3 objectNormal=normalize(vec3(ri.x*-.38*(.4+t),1.0,ri.y*-.38*(.4+t))+vec3(quer.x,0.0,quer.y)*uv.x*.3);`)
      .replace('#include <begin_vertex>', `
      float br=(.0022+.0026*zufall.y)*(1.0+weg*.16)*(1.0-t*.72)*step(.001,an); if(aehre>.5) br*=t>.6?1.2:.45;
      float bw=sin(uWind*1.7+ort.x*.35+ort.y*.27)*.5+sin(uWind*4.3+ort.x*1.7+zufall.y*6.0)*.2;
      vec3 transformed=vec3(ort.x,bo.x-.012,ort.y); vec2 aus=ri*bieg*t*t+vec2(.8,.55)*(bw+.3)*t*t*hoehe*.45;
      vec2 fuss=ort-uMitte; float tritt=smoothstep(.55,.12,length(fuss))*step(abs(cameraPosition.y-bo.x-1.0),1.2);
      transformed.xz+=aus+quer*uv.x*br+normalize(fuss+.001)*tritt*t*.12; transformed.y+=hoehe*t*(1.0-.22*t*zufall.z)*(1.0-tritt*.8);
      vec3 grund=bf*mix(vec3(1.04,1.0,.80),vec3(.80,1.0,.80),wn(ort*.045)), trocken=vec3(.33,.275,.15);
      vGras=mix(grund*(.78+.5*zufall.y),trocken*(.7+.5*zufall.y),max(smoothstep(.84,.98,zufall.z+gross*.12-.06)*.7,aehre*.8)); vGras=mix(vGras,grund,smoothstep(12.0,45.0,weg)*.85); /* sonst glitzern einzelne Halme in der Ferne */ vGras*=mix(.92,1.18,wn(ort*.31+7.0)); vGras=mix(vec3(dot(vGras,vec3(.3,.6,.1))),vGras,.84)*.9; vH=mix(t,.72,smoothstep(8.0,45.0,weg));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGras; varying float vH;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vGras*mix(.26,1.34,vH);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.18*vH; material.specularColor*=vH; material.specularColorBlended*=vH; // sonst wird flach gesehenes Gras weiß')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS>0
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.2,1.2,.55)*directLight.color*(pow(max(dot(-geometryViewDir,directLight.direction),0.0),3.0)*.6+.06)*vH;
      #endif`);
  };
  return mat;
}
/** boden = Bodentextur, menge = Dichte der Karte. userData.dichte(k, weite) stellt die Qualitätsstufe ein. */
export function createGras(boden, menge) {
  const gruppe = new THREE.Group(); gruppe.name = 'Gras';
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), kugel = new THREE.Sphere(), zuletzt = new THREE.Matrix4(); let weite = WEIT;
  const mitte = new THREE.Vector2(), D = boden.image.data, bn = boden.image.width, bw = boden.userData.welt;
  let stufen = []; gruppe.add(createFernwald(boden, menge));
  const hoehe = (x, z) => { const i = Math.max(0, Math.min(bn - 1, Math.round((x / bw + 0.5) * (bn - 1)))), j = Math.max(0, Math.min(bn - 1, Math.round((z / bw + 0.5) * (bn - 1)))); return D[(j * bn + i) * 4]; };
  const sichtbar = (x, z, r) => { const h = hoehe(x, z); if (h < 0.4 - r) return false; kugel.center.set(x, h, z); kugel.radius = r * 1.45 + 1; return frustum.intersectsSphere(kugel); };
  const dazu = (s, x, z) => { if (s.n < MAX) s.liste[s.n++].set(x, z); };
  function sammeln(cam) { // Stücke im Blickfeld auf die drei Stufen verteilen
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (pv.equals(zuletzt)) return; zuletzt.copy(pv); frustum.setFromProjectionMatrix(pv);
    const cx = cam.matrixWorld.elements[12], cz = cam.matrixWorld.elements[14], G = STUECK * 3, n = Math.ceil(weite / G); mitte.set(cx, cz); for (const s of stufen) s.n = 0;
    const gx = Math.floor(cx / G), gz = Math.floor(cz / G);
    for (let ring = 0; ring <= n; ring++) for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i += Math.abs(j) === ring ? 1 : Math.max(1, ring * 2)) { // von innen nach außen
      const x = (gx + i + 0.5) * G, z = (gz + j + 0.5) * G, d = Math.hypot(x - cx, z - cz) - G * 0.71; if (d > weite || !sichtbar(x, z, G * 0.71)) continue;
      if (d > MITTE) { dazu(stufen[2], (gx + i) * 3, (gz + j) * 3); continue; }
      for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const ex = (gx + i) * 3 + a, ez = (gz + j) * 3 + b, mx = (ex + 0.5) * STUECK, mz = (ez + 0.5) * STUECK; if (sichtbar(mx, mz, STUECK * 0.71)) dazu(stufen[Math.hypot(mx - cx, mz - cz) - STUECK * 0.71 > NAH ? 1 : 0], ex, ez); }
    }
    for (const s of stufen) s.mesh.geometry.instanceCount = s.n;
  }
  const stoff = () => {
    const liste = Array.from({ length: MAX }, () => new THREE.Vector2()), uWeite = { value: WEIT };
    const mat = halmMaterial({ uBoden: { value: boden }, uWelt: { value: bw }, uMitte: { value: mitte }, uWind: wind, uMenge: { value: menge }, uWeite, uStueck: { value: liste } });
    mat.customProgramCacheKey = () => 'halme'; return { mat, liste, uWeite };
  };
  let alt = ''; const stoffe = []; // bleiben über alle Stufen, sonst wird der Shader bei jedem Wechsel neu übersetzt
  gruppe.userData.dichte = (k, w = k < 0.4 ? 55 : k < 0.8 ? 75 : WEIT) => {
    if (alt === (alt = k + '/' + w)) return; // andere Grafikwerte geändert
    for (const s of stufen) { s.mesh.geometry.dispose(); gruppe.remove(s.mesh); } zuletzt.elements.fill(0); weite = w;
    const voll = Math.round(DICHTE * k * STUECK * STUECK / 3) * 3;
    stufen = [[1, 1, 3], [dichteBei(NAH), 1, 2], [dichteBei(MITTE), 3, 1]].map(([anteil, felder, glieder], i) => {
      const { mat, liste, uWeite } = stoffe[i] ||= stoff(); uWeite.value = Math.max(WEIT, w); const s = { n: 0, liste };
      s.mesh = new THREE.Mesh(rasen(Math.max(3, Math.round(voll * anteil)), voll, felder, glieder), mat); s.mesh.frustumCulled = false; s.mesh.receiveShadow = true; s.mesh.castShadow = false;
      s.mesh.onBeforeRender = (r, sz, cam) => { sammeln(cam); mat.uniformsNeedUpdate = true; }; gruppe.add(s.mesh); return s;
    });
  };
  gruppe.userData.dichte(1); return gruppe;
}
