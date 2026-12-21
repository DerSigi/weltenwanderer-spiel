// Blut: feiner Nebel und Tröpfchen beim Treffer, Spritzer-Abdrücke am Boden, langsam wachsende, nass glänzende Lachen.
// Tropfen fliegen im Shader (Partikel), der Aufprall wird einmal vorausberechnet. Flecken liegen in einem Ringpuffer.
import * as THREE from 'three';
import { Partikel, ART } from './effekte.js';
import { mitSpiegelung } from '../render/spiegelung.js';

const FLECK_MAX = 420, K = 256, SPALTEN = 4, ZEILEN = 2, R = Math.random, spanne = (a, b) => a + (b - a) * R();
const uZeit = { value: 0 };
let fleckTex = null;
/** Acht Formen: 0–2 Tropfen mit Zacken, 3–5 gerichtete Spritzer (Flugrichtung +X), 6–7 feiner Sprühnebel. RG = Normale, B = Dicke, A = Deckung. */
function fleckTextur() {
  if (fleckTex) return fleckTex; const W = K * SPALTEN, H = K * ZEILEN, d = new Uint8Array(W * H * 4), h = new Float32Array(K * K); let s = 7; const z = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); };
  const tupfer = (x, y, r, sx = 1, w = 0, staerke = 1) => { // weicher Metaball, gestreckt und gedreht
    const c = Math.cos(w), q = Math.sin(w), rr = r * Math.max(1, sx) * 2, x0 = Math.max(2, (x - rr) | 0), x1 = Math.min(K - 3, x + rr), y0 = Math.max(2, (y - rr) | 0), y1 = Math.min(K - 3, y + rr);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const u = ((i - x) * c + (j - y) * q) / (r * sx), v = (-(i - x) * q + (j - y) * c) / r, e = (u * u + v * v) * 0.45; if (e < 1) h[j * K + i] += staerke * (1 - e) ** 2 * 1.6; }
  };
  for (let n = 0; n < 8; n++) {
    h.fill(0); const M = K / 2;
    if (n < 3) { const r = z(34, 44); for (let i = 0; i < 9; i++) { const w = z(0, 6.28), a = z(0, r * 0.7); tupfer(M + Math.cos(w) * a, M + Math.sin(w) * a, r * z(0.4, 0.75)); }
      for (let i = 0, m = 14 + n * 5; i < m; i++) { const w = z(0, 6.28), l = r * z(1.1, 1.75); for (let k = 0; k < 6; k++) { const t = k / 5; tupfer(M + Math.cos(w) * l * (0.6 + 0.5 * t), M + Math.sin(w) * l * (0.6 + 0.5 * t), z(2.5, 6) * (1.2 - t * 0.7)); } if (z() < 0.7) tupfer(M + Math.cos(w) * l * z(1.35, 2), M + Math.sin(w) * l * z(1.35, 2), z(1.6, 4.5), z(1, 2.2), w); }
      for (let i = 0; i < 30; i++) { const w = z(0, 6.28), a = z(1.4, 2.9) * r; tupfer(M + Math.cos(w) * a, M + Math.sin(w) * a, z(0.9, 2.8), z(1, 1.8), w); } }
    else if (n < 6) { for (let b = 0, m = 5 + n; b < m; b++) { const w = z(-0.34, 0.34), a = z(-90, 70), x = M + a, y = M + Math.sin(w) * (a + 105) * 0.75, r = z(5, 17) * (1 - Math.abs(a) / 170); tupfer(x, y, r, z(1.5, 3), w); for (let k = 1; k < 6; k++) tupfer(x + Math.cos(w) * r * k * 1.15, y + Math.sin(w) * r * k * 1.15, r * (0.62 - k * 0.09), 1.6, w); tupfer(x + Math.cos(w) * r * 8.5, y + Math.sin(w) * r * 8.5, r * 0.22, 1.8, w); }
      for (let i = 0; i < 80; i++) { const w = z(-0.5, 0.5), a = z(-0.2, 1) ; tupfer(16 + a * 220, M + Math.sin(w) * (30 + a * 150), z(0.8, 3.2), z(1.2, 3.2), w); } }
    else for (let i = 0; i < 190; i++) { const w = z(0, 6.28), a = Math.pow(z(), 0.7) * 108; tupfer(M + Math.cos(w) * a, M + Math.sin(w) * a, 0.8 + Math.pow(z(), 5) * 8, z(1, 1.7), w); }
    const ox = (n % SPALTEN) * K, oy = (n / SPALTEN | 0) * K, f = v => { const t = Math.max(0, Math.min(1, (v - 0.42) / 0.5)); return t * t * (3 - 2 * t); }, dick = v => Math.min(1.35, Math.max(0, v - 0.42)) ** 0.5;
    for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) { const g = (a, b) => dick(h[Math.max(0, Math.min(K - 1, b)) * K + Math.max(0, Math.min(K - 1, a))]), v = h[y * K + x], nx = (g(x - 1, y) - g(x + 1, y)) * 2.2, ny = (g(x, y - 1) - g(x, y + 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = ((oy + y) * W + ox + x) * 4;
      d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = Math.min(1, dick(v)) * 255; d[i + 3] = f(v) * 255; }
  }
  const t = fleckTex = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const grund = { color: 0xffffff, metalness: 0, roughness: 0.1, transparent: true, depthWrite: false, polygonOffset: true };
// Farbe trocknet von dunklem Rot zu Braun, Glanz lässt nach
const FARBE = 'vec3 blutTon(float dicke,float alt){ return mix(mix(vec3(.115,.006,.004),vec3(.026,.0014,.0012),smoothstep(.15,.95,dicke)),vec3(.030,.009,.006),alt*.75); }';
function fleckMaterial() {
  const m = new THREE.MeshStandardMaterial({ ...grund, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.customProgramCacheKey = () => 'blutfleck';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFleck = { value: fleckTextur() }; sh.uniforms.uZeit = uZeit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFleck; uniform float uZeit; varying vec2 vU; varying float vAlt; varying vec3 vWelt; varying vec3 vTx; varying vec3 vTy;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvU=(uv+vec2(mod(aFleck.x,${SPALTEN}.0),floor(aFleck.x/${SPALTEN}.0)))/vec2(${SPALTEN}.0,${ZEILEN}.0); vAlt=smoothstep(8.0,aFleck.z,uZeit-aFleck.y); vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz; vTx=normalize((modelViewMatrix*instanceMatrix*vec4(1.0,0.0,0.0,0.0)).xyz); vTy=normalize((modelViewMatrix*instanceMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFleck; varying vec2 vU; varying float vAlt; varying vec3 vWelt; varying vec3 vTx; varying vec3 vTy; vec4 bl;' + FARBE)
      .replace('#include <color_fragment>', 'bl=texture2D(uFleck,vU); if(bl.a<.02) discard; diffuseColor=vec4(blutTon(bl.b,vAlt),bl.a*mix(.96,.86,vAlt));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.09,.62,vAlt)+(1.0-bl.b)*.12;')
      .replace('#include <normal_fragment_maps>', 'vec2 bn=(bl.rg*2.0-1.0)*(1.0-vAlt*.6); normal=normalize(normal+vTx*bn.x*.9+vTy*bn.y*.9);');
    mitSpiegelung(sh, 'vWelt');
  };
  return m;
}
// Lache: ein Gitter liegt einmal auf dem Boden, die Ausbreitung rechnet der Shader aus Startzeit und Dauer.
function lacheMaterial() {
  const m = new THREE.MeshStandardMaterial({ ...grund, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  m.customProgramCacheKey = () => 'blutlache';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uZeit = uZeit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLache; attribute vec4 aFluss; uniform float uZeit; varying vec4 vL; varying vec3 vWelt; varying vec4 vFl;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nfloat k=clamp((uZeit-aLache.z)/aLache.w,0.0,1.0); vL=vec4(aLache.xy,1.0-(1.0-k)*(1.0-k),aFluss.z); vFl=aFluss; vWelt=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vL; varying vec3 vWelt; varying vec4 vFl; float bHoehe; ${FARBE}
      float bh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float bn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+1.0),f.x),f.y); }
      float lache(vec2 q){ float s=vL.w, w=dot(q,vFl.xy); vec2 l=q-vFl.xy*w; float n=bn(q*2.1+s)*.55+bn(q*5.3+s*1.7)*.28+bn(q*13.0+s)*.10+bn(q*31.0)*.04; // läuft bergab
        float r=length(vec2(l.x,l.y)*(1.0+vFl.w*.5))+0.0; r=sqrt(r*r+w*w*(w>0.0?1.0/(1.0+vFl.w*1.6):1.0+vFl.w)); return (.12+.80*vL.z)*(.62+.72*n)-r; }`)
      .replace('#include <color_fragment>', 'bHoehe=lache(vL.xy); if(bHoehe<0.0) discard; float tief=smoothstep(0.0,.10,bHoehe); diffuseColor=vec4(blutTon(.25+.75*tief,0.0),smoothstep(0.0,.018,bHoehe)*.97);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.16,.045,tief);')
      .replace('#include <normal_fragment_maps>', // Rand wölbt sich durch die Oberflächenspannung
        'vec2 g=vec2(lache(vL.xy+vec2(.012,0.0))-bHoehe,lache(vL.xy+vec2(0.0,.012))-bHoehe)/.012; float rand=smoothstep(.055,0.0,bHoehe); vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(wn-vec3(g.x,0.0,g.y)*rand*.75+vec3(bn(vL.xy*9.0)-.5,0.0,bn(vL.xy*9.0+7.0)-.5)*.02); normal=normalize((viewMatrix*vec4(wn,0.0)).xyz);');
    mitSpiegelung(sh, 'vWelt');
  };
  return m;
}
const _n = new THREE.Vector3(), _t = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();

export class Blood {
  constructor(scene, groundAt) {
    this.scene = scene; this.groundAt = groundAt; this.drops = []; this.decals = []; this.pools = []; this.t = 0;
    this.p = new Partikel(scene, 480);
    const g = new THREE.PlaneGeometry(1, 1); this.daten = new THREE.InstancedBufferAttribute(new Float32Array(FLECK_MAX * 3), 3); g.setAttribute('aFleck', this.daten);
    this.flecken = new THREE.InstancedMesh(g, fleckMaterial(), FLECK_MAX); this.flecken.count = 0; this.flecken.frustumCulled = false; this.flecken.receiveShadow = true; this.flecken.renderOrder = 2; scene.add(this.flecken); this.i = 0;
    this.lachenMat = lacheMaterial(); this.fall = new Float32Array(96 * 7); this.fi = 0; // geplante Aufschläge: Zeit, x, y, z, Größe, Richtung x/z
  }
  /** Spritzer an einem Trefferpunkt; dir = Schussrichtung (Blut spritzt nach hinten weg). */
  spray(point, dir, count = 14, power = 1) {
    const p = this.p, { x, y, z } = point, dx = dir ? dir.x : 0, dy = dir ? dir.y : 0, dz = dir ? dir.z : 0;
    // feiner Nebel: kurz, dunkel, in Schussrichtung
    for (let i = 0, n = 4 + power * 4 | 0; i < n; i++) { const v = spanne(0.4, 4.2) * power; p.setze(x, y, z, dx * v + spanne(-0.6, 0.6), dy * v + spanne(-0.2, 0.7), dz * v + spanne(-0.6, 0.6), spanne(0.22, 0.5), 0.025, spanne(0.13, 0.3) * power, 6, 1.6, 0.155, 0.012, 0.010, spanne(0.34, 0.6), ART.RAUCH, 0, spanne(-2, 2)); }
    // kleiner Rückspritzer
    if (dir) for (let i = 0; i < 2; i++) p.setze(x, y, z, -dx * 1.4 + spanne(-0.5, 0.5), 0.4, -dz * 1.4 + spanne(-0.5, 0.5), spanne(0.18, 0.32), 0.02, 0.11, 7, 1, 0.17, 0.013, 0.01, 0.42, ART.RAUCH, 0, 1);
    for (let i = 0; i < count * 3; i++) { // Tröpfchen, nur die größeren hinterlassen Flecken
      const gross = i < count, a = gross ? 1 : 1.35, v = dir ? spanne(1.2, 6.5) * a : spanne(0.3, 1), vx = (dx * v + spanne(-1.3, 1.3)) * power, vy = (dy * v + spanne(-0.5, 2)) * power, vz = (dz * v + spanne(-1.3, 1.3)) * power;
      let T = spanne(0.35, 0.75); const r = gross ? spanne(0.005, 0.0125) : spanne(0.002, 0.005);
      if (gross) { // Flugbahn bis zum Boden: zweimal annähern
        let gy = this.groundAt(x, y + 0.3, z); for (let k = 0; k < 2; k++) { T = (vy + Math.sqrt(Math.max(0, vy * vy + 19.6 * Math.max(0.02, y - gy)))) / 9.8; if (k === 0) gy = this.groundAt(x + vx * T, y + 0.3, z + vz * T); }
        const o = this.fi * 7; this.fi = (this.fi + 1) % 96; this.fall.set([this.t + T, x + vx * T, gy, z + vz * T, r * spanne(9, 20), vx, vz], o);
      }
      p.setze(x, y, z, vx, vy, vz, T, r, r * 0.8, 0, 9.8, 0.10, 0.006, 0.005, 0.95, ART.TROPFEN, gross ? 0.007 : 0.012);
    }
  }
  _fleck(x, y, z, r, kachel, rx, rz) {
    const i = this.i; this.i = (i + 1) % FLECK_MAX; this.flecken.count = Math.max(this.flecken.count, i + 1); const e = Math.max(0.05, r * 0.6), h = this.groundAt;
    if (r > 0.05) _n.set(h(x - e, y + 0.3, z) - h(x + e, y + 0.3, z), 2 * e, h(x, y + 0.3, z - e) - h(x, y + 0.3, z + e)).normalize(); else _n.set(0, 1, 0); if (_n.y < 0.5) _n.set(0, 1, 0);
    _t.set(rx, 0, rz); if (_t.lengthSq() < 1e-4) { const w = R() * 6.283; _t.set(Math.cos(w), 0, Math.sin(w)); } _t.addScaledVector(_n, -_t.dot(_n)).normalize(); _b.crossVectors(_n, _t); const s = r * 2;
    this.flecken.setMatrixAt(i, _m.makeBasis(_t, _b, _n).scale(_s.set(s, s, s)).setPosition(_p.set(x, y, z).addScaledVector(_n, 0.006 + (i % 7) * 0.0006))); this.daten.setXYZ(i, kachel, this.t, spanne(50, 110));
    this.flecken.instanceMatrix.needsUpdate = this.daten.needsUpdate = true;
  }
  /** Fleck am Boden (x/z, ab Höhe y gesucht). */
  splat(x, y, z, r = 0.15) { this._fleck(x, this.groundAt(x, y, z), z, r * 1.7, r > 0.12 ? R() * 3 | 0 : R() < 0.7 ? R() * 3 | 0 : 6 + (R() * 2 | 0), 0, 0); }
  /** Blutlache, die über `dur` Sekunden auf `maxR` anwächst (langsames Verbluten). Schmiegt sich an den Boden und läuft bergab. */
  pool(x, y, z, maxR = 1.2, dur = 30) {
    const N = 13, W = maxR * 1.35, n = N * N, pos = new Float32Array(n * 3), la = new Float32Array(n * 4), fl = new Float32Array(n * 4), idx = [], h = this.groundAt, y0 = h(x, y, z); let gx = y0 - h(x + 0.5, y, z), gz = y0 - h(x, y, z + 0.5); const ge = Math.hypot(gx, gz) || 1, saat = R() * 40;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / (N - 1) * 2 - 1, v = j / (N - 1) * 2 - 1, k = j * N + i; let hy = h(x + u * W, y, z + v * W); if (Math.abs(hy - y0) > 0.6) hy = y0;
      pos.set([u * W, hy + 0.012, v * W], k * 3); la.set([u * W / maxR, v * W / maxR, this.t, dur], k * 4); fl.set([gx / ge, gz / ge, saat, Math.min(1, ge * 3)], k * 4); if (i && j) idx.push(k - N - 1, k - 1, k, k - N - 1, k, k - N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aLache', new THREE.BufferAttribute(la, 4)); g.setAttribute('aFluss', new THREE.BufferAttribute(fl, 4)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.lachenMat); m.position.set(x, 0, z); m.renderOrder = 3; m.receiveShadow = true; this.scene.add(m); this.decals.push(m);
    if (this.decals.length > 40) { const a = this.decals.shift(); this.scene.remove(a); a.geometry.dispose(); }
  }
  update(dt) {
    this.t += dt; uZeit.value = this.t; this.p.update(dt); const f = this.fall;
    for (let o = 0; o < f.length; o += 7) if (f[o] > 0 && f[o] <= this.t) { f[o] = 0; const r = f[o + 4], v = Math.hypot(f[o + 5], f[o + 6]), lang = v > 2.2 && r > 0.07; this._fleck(f[o + 1], f[o + 2], f[o + 3], lang ? r * 1.9 : r * 1.35, lang ? 3 + (R() * 3 | 0) : R() * 3 | 0, f[o + 5], f[o + 6]); }
  }
  clear() { for (const d of this.decals) { this.scene.remove(d); d.geometry.dispose(); } this.decals = []; this.drops = []; this.pools = []; this.flecken.count = this.i = 0; this.fall.fill(0); this.p.leeren(); }
}
