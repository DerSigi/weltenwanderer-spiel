// Giftgas der Zone: eine echte Gasbank im Raum statt einer farbigen Wand. Der Sehstrahl jedes Bildpunkts wird außerhalb des
// sicheren Kreises schrittweise abgetastet; Rauschen lässt die Schwaden quellen, die Höhenkarte hält sie am Boden.
// Gezeichnet wird in halber Auflösung in grafik.js (Durchgang „gas“), Anzahl der Schritte je Stufe: STUFEN.gas.
import * as THREE from 'three';
import { WORLD_SIZE, WATER_LEVEL } from '../world/terrain.js';

/** Kachelbares 3D-Wolkenrauschen (64³, ein Kanal), Mittelwert etwa 0,5. */
function wolkenRauschen(N = 64) {
  const summe = new Float32Array(N * N * N); let zufall = 1234567;
  const naechste = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647;
  for (const [P, staerke] of [[4, 0.52], [8, 0.27], [16, 0.14], [32, 0.07]]) {
    const g = Float32Array.from({ length: P * P * P }, naechste), idx = new Int32Array(N * 2), f = new Float32Array(N);
    for (let i = 0; i < N; i++) { const v = i / N * P, a = Math.floor(v), t = v - a; idx[i * 2] = a; idx[i * 2 + 1] = (a + 1) % P; f[i] = t * t * (3 - 2 * t); }
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) {
      const z0 = idx[z * 2] * P, z1 = idx[z * 2 + 1] * P, y0 = idx[y * 2], y1 = idx[y * 2 + 1], fy = f[y], fz = f[z];
      const a = (z0 + y0) * P, b = (z0 + y1) * P, c = (z1 + y0) * P, d = (z1 + y1) * P;
      const w = (i) => (g[a + i] * (1 - fy) + g[b + i] * fy) * (1 - fz) + (g[c + i] * (1 - fy) + g[d + i] * fy) * fz;
      for (let x = 0; x < N; x++, o++) { const fx = f[x]; summe[o] += staerke * (w(idx[x * 2]) * (1 - fx) + w(idx[x * 2 + 1]) * fx); }
    }
  }
  const t = new THREE.Data3DTexture(Uint8Array.from(summe, v => Math.max(0, Math.min(255, ((v - 0.5) * 1.9 + 0.5) * 255))), N, N, N);
  t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Grobe Höhenkarte (128²) aus dem fertigen Geländenetz. */
function hoehenKarte(terrain, alt) {
  const N = 128, pos = terrain.geometry.attributes.position, M = Math.round(Math.sqrt(pos.count)), d = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = Math.round((i + 0.5) / N * (M - 1)), b = Math.round((j + 0.5) / N * (M - 1)); d[j * N + i] = Math.max(WATER_LEVEL, pos.getY(b * M + a));
  }
  alt?.dispose(); const t = new THREE.DataTexture(Uint16Array.from(d, THREE.DataUtils.toHalfFloat), N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export const GAS_GLSL = `
uniform sampler2D tH, tBoden; uniform highp sampler3D tWolke; uniform vec4 uGas; uniform float uWelt, uGasZeit;
float dichte(vec3 p, out float hoch){
  float r=length(p.xz-uGas.xy)-uGas.z, h=p.y-textureLod(tBoden,p.xz/uWelt+.5,0.).r;
  float a=textureLod(tWolke,p*.0062+vec3(uGasZeit*.006,-uGasZeit*.004,uGasZeit*.003),0.).r;
  float b=textureLod(tWolke,p*vec3(.021,.027,.021)+vec3(-uGasZeit*.011,-uGasZeit*.02,uGasZeit*.013),0.).r;
  float oben=10.+58.*a*a+30.*b; hoch=clamp(h/oben,0.,1.);
  return smoothstep(-2.5,5.,r+(b-.5)*13.)*smoothstep(1.,.6,hoch)*(.12+3.2*b*b*b+.75*a*a+1.3*b*smoothstep(0.,7.,r)*smoothstep(40.,14.,r)*smoothstep(.85,.25,hoch)); // vorne eine dichtere Front, damit die Grenze klar lesbar ist
}
void main(){
  float weit=textureLod(tH,vUv,0.).a; vec3 v=blick(vUv,.5); v/=-v.z; float lang=length(v), ende=min(weit*lang,1500.); vec3 r=mat3(uInvV)*v/lang;
  // Abschnitte des Strahls außerhalb des sicheren Kreises (etwas nach innen erweitert, weil der Rand quillt)
  vec2 o=uAuge.xz-uGas.xy; float R=max(uGas.z-10.,0.), qa=max(dot(r.xz,r.xz),1e-6), qb=dot(o,r.xz), qd=qb*qb-qa*(dot(o,o)-R*R), t0=ende, t1=ende;
  if(R>0. && qd>0.){ qd=sqrt(qd); t0=clamp((-qb-qd)/qa,0.,ende); t1=clamp((-qb+qd)/qa,0.,ende); }
  float von=0., bis=ende, k=(260.-uAuge.y)/(abs(r.y)<1e-5?1e-5:r.y); if(uAuge.y>260.) { von=k>0.?min(k,ende):ende; } else if(k>0.) bis=min(bis,k); // über 260 m liegt nirgends Gas
  float vorn=max(min(t0,bis)-von,0.), start=max(t1,von), L=min(vorn+max(bis-start,0.),900.); if(L<.05){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  ivec2 m4=ivec2(gl_FragCoord.xy)&3; float j=(float((m4.x*4+m4.y*5)&15)+.5)/16.; // wie bei der Umgebungsverdeckung: verschwindet im Weichzeichner
  vec3 c=vec3(0.); float T=1., tief=0., sonne=max(dot(r,uSonne),0.), hoch, hs;
  for(int i=0;i<GAS_N;i++){
    float s0=pow(float(i)/float(GAS_N),1.7)*L, s1=pow(float(i+1)/float(GAS_N),1.7)*L, s=mix(s0,s1,j), t=s<vorn?von+s:start+s-vorn; vec3 p=uAuge+r*t;
    float d=dichte(p,hoch)*uGas.w; if(d<.0008) continue;
    float schatten=exp(-(dichte(p+uSonne*7.,hs)*13.+dichte(p+uSonne*20.,hs)*18.)*uGas.w);
    vec3 farbe=mix(vec3(.050,.066,.007),vec3(.47,.50,.055),clamp(hoch*hoch*.3+schatten*.9,0.,1.))+vec3(.75,.62,.12)*pow(sonne,6.)*schatten*.45;
    float w=1.-exp(-d*(s1-s0)); c+=T*w*farbe; tief+=T*w*t; T*=1.-w; if(T<.012) break;
  }
  if(T<.999){ float g=1.-T; vec3 k=c/g; c=mix(k,nebel(k,v/lang*(tief/g)),.62)*g; }
  gl_FragColor=vec4(c,T<.012?0.:T);
}`;

/** Eigene Uniforms des Gas-Durchgangs. setzen({x,z,r}|null) je Bild, neueWelt(terrain) nach Kartenwechsel. */
export function createGas() {
  const u = { tBoden: { value: null }, tWolke: { value: wolkenRauschen() }, uGas: { value: new THREE.Vector4() }, uWelt: { value: 1 }, uGasZeit: { value: 0 } };
  return {
    uniforms: u, an: false,
    setzen(zone) { this.an = !!zone && !!u.tBoden.value; if (zone) u.uGas.value.set(zone.x, zone.z, Math.max(zone.r, 0), 0.034); },
    neueWelt(terrain) { u.tBoden.value = hoehenKarte(terrain, u.tBoden.value); u.uWelt.value = WORLD_SIZE; },
  };
}
