// Schuss-Effekte: Mündungsfeuer, Pulverrauch, Leuchtspur, Hülsen, Einschläge mit Splittern, Funken und Einschusslöchern.
// Alles liegt in festen Puffern. Partikel bewegt der Vertex-Shader aus Startwerten und Zeit, pro Bild wird nur die Uhr gestellt.
// Gezeichnet wird ins HDR-Bild (Werte über 1 überstrahlen), Tone Mapping und Nebel folgen in src/render/grafik.js.
import * as THREE from 'three';
import { ssrUniforms } from '../render/spiegelung.js';
import { SONNE, LICHT } from '../render/himmel.js';
import { heightAt, WATER_LEVEL } from '../world/terrain.js';

const R = Math.random, spanne = (a, b) => a + (b - a) * R();

// ---------- Rauschtextur (kachelbar, R = Wolke, G = feine Wolke) ----------
let rauschTex = null;
function rauschen() {
  if (rauschTex) return rauschTex;
  const N = 128, d = new Uint8Array(N * N * 4), feld = (seed) => {
    const out = new Float32Array(N * N); let amp = 1, sum = 0;
    for (let f = 4; f <= 64; f *= 2, amp *= 0.55) {
      const g = new Float32Array(f * f); let s = seed * 977 + f; for (let i = 0; i < g.length; i++) { s = (s * 16807 + 11) % 2147483647; g[i] = s / 2147483647; }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % f, j1 = (j + 1) % f;
        out[y * N + x] += amp * ((g[j * f + i] * (1 - a) + g[j * f + i1] * a) * (1 - b) + (g[j1 * f + i] * (1 - a) + g[j1 * f + i1] * a) * b);
      }
      sum += amp;
    }
    let lo = 9, hi = -9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return out.map(v => (v - lo) / (hi - lo));
  };
  const a = feld(3), b = feld(8);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 3] = 255; }
  const t = rauschTex = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ---------- Partikel ----------
/** Partikelarten: SCHEIN, FLAMME, STRAHL, FUNKE und BLITZ leuchten (additiv), der Rest wird von der Sonne beleuchtet. */
export const ART = { RAUCH: 0, FLAMME: 1, FUNKE: 2, BROCKEN: 3, SCHEIN: 4, STRAHL: 5, TROPFEN: 6, RING: 7, FONTAENE: 8, BLITZ: 9, SPLITTER: 10, FEUERBALL: 11 };
const FELDER = 20; // Zahlen je Partikel
const P_VERT = `
uniform vec3 uSonneR; attribute vec4 aPos,aVel,aForm,aFarbe,aArt; uniform float uZeit; uniform vec3 uWind; uniform sampler2D uVorbild;
varying vec2 vQ; varying vec4 vF; varying vec4 vI; varying float vZ; varying vec3 vSonne; varying vec2 vDreh; varying float vNah;
void main(){
  float t=uZeit-aPos.w, k=t/aVel.w; int art=int(aArt.x+.5);
  gl_Position=vec4(2.0,2.0,2.0,1.0); vQ=vec2(0.0); vF=vec4(0.0); vI=vec4(0.0); vZ=1.0; vSonne=vec3(0.0); vDreh=vec2(1.0,0.0); vNah=1.0;
  if(k<0.0||k>=1.0) return;
  float zug=aForm.z, w=zug>.01?(1.0-exp(-zug*t))/zug:t; bool flach=art==7, strahl=art==5;
  vec3 p=aPos.xyz; vec3 v=vec3(0.0);
  if(!flach&&!strahl){ p+=aVel.xyz*w; v=aVel.xyz*exp(-zug*t); float f=aForm.w; if(zug>.01){ p.y-=f*(t-w)/zug; v.y-=f*w; } else { p.y-=.5*f*t*t; v.y-=f*t; } if(art==0||art==11) p+=uWind*t*smoothstep(0.0,.7,t); }
  float s=mix(aForm.x,aForm.y,1.0-(1.0-k)*(1.0-k)); vec4 mv=viewMatrix*vec4(p,1.0); vec2 q=position.xy; vQ=q; vF=aFarbe; vI=vec4(aArt.x,aArt.y,k,t);
  float H=max(float(textureSize(uVorbild,0).y)*2.0,360.0), px=-mv.z*2.0/(H*projectionMatrix[1][1]);
  if(flach){ vec3 n=normalize(aVel.xyz), a=normalize(abs(n.y)>.9?cross(n,vec3(1.0,0.0,0.0)):cross(n,vec3(0.0,1.0,0.0))), b=cross(n,a); mv=viewMatrix*vec4(p+n*.015+(a*q.x+b*q.y)*s,1.0); }
  else if(strahl){ vec3 a=(viewMatrix*vec4(aVel.xyz,0.0)).xyz; vec3 o=mv.xyz+a*(q.y*.5+.5); vec3 q3=cross(normalize(a),normalize(o)); float l=length(q3); mv.xyz=o+q3/max(l,.05)*q.x*s; vF.a*=smoothstep(.02,.4,l)*.9+.1; }
  else if(aArt.z>0.0){ vec3 a=(viewMatrix*vec4(v,0.0)).xyz; float l=length(a.xy); vec2 d=l>1e-4?a.xy/l:vec2(0.0,1.0); float len=max(s,l*aArt.z), br=max(s,px*.75); vF.a*=min(1.0,s/br*1.25); mv.xy+=d*q.y*len+vec2(-d.y,d.x)*q.x*br; }
  else { float w0=aArt.y*6.283+aArt.w*t, c=cos(w0), si=sin(w0); float br=max(s,px*.6); if(s<br) vF.a*=s/br; mv.xy+=mat2(c,si,-si,c)*q*br; vDreh=vec2(c,si); }
  vZ=-mv.z; vNah=smoothstep(.06,art==0?.55:.2,vZ); vSonne=(viewMatrix*vec4(uSonneR,0.0)).xyz; gl_Position=projectionMatrix*mv;
}`;
const P_FRAG = `
uniform sampler2D uVorbild,uRausch; uniform vec3 uSonneF,uHimmelF; varying vec2 vQ; varying vec4 vF; varying vec4 vI; varying float vZ; varying vec3 vSonne; varying vec2 vDreh; varying float vNah;
vec3 licht(vec3 n){ float l=clamp(dot(n,vSonne)*.6+.4,0.0,1.0)*(1.0-clamp((vI.x-floor(vI.x+.5))*2.5,0.0,1.0)); return uHimmelF*(.75+.25*n.y)+uSonneF*l; }
vec3 glut(float h){ return mix(mix(vec3(.55,.06,.01),vec3(1.0,.34,.06),smoothstep(0.0,.4,h)),vec3(1.0,.80,.48),smoothstep(.35,1.0,h)); }
void main(){
  int art=int(vI.x+.5); float k=vI.z, saat=vI.y, r=length(vQ), a=0.0; vec3 c=vF.rgb; bool hell=false;
  if(art==0||art==11){ // Rauch, Staub, Feuerball: weich, löst sich in Fetzen auf
    if(r>1.0) discard; vec2 u=vQ*.23+vec2(saat*7.3,saat*3.1); float n=texture2D(uRausch,u+vec2(0.0,-k*.05)).r, m=texture2D(uRausch,u*2.3+k*.07).g; float d=n*.68+m*.32;
    a=smoothstep(.02,.75,(1.0-r)*1.25+(d-.62)*1.35); a*=smoothstep(k*.75-.12,k*.75+.42,d+.12); 
    vec2 g=vec2(texture2D(uRausch,u+vec2(.03,0.0)).r-n,texture2D(uRausch,u+vec2(0.0,.03)).r-n)*3.2; vec2 q=vQ*.75-g; q=mat2(vDreh.x,vDreh.y,-vDreh.y,vDreh.x)*q; vec3 nn=normalize(vec3(q,sqrt(max(.05,1.0-dot(q,q)))));
    if(art==0){ a*=smoothstep(0.0,.06,k)*(1.0-k)*(1.0-k*.4); c*=licht(nn)*(.72+.42*d); }
    else { float h=clamp((d+.25-k*1.7)*1.5*(1.15-r*.5),0.0,1.0); a*=smoothstep(1.0,.55,k); c=mix(vec3(.055,.05,.045)*licht(nn),glut(h)*c*h*h,smoothstep(.02,.3,h)); }
  } else if(art==1){ // Feuerstern an der Mündung: Zungen in unregelmäßiger Länge, heißer Kern
    float w=atan(vQ.y,vQ.x), n=texture2D(uRausch,vec2(w*.159*3.0+saat*5.0,saat*9.0)).r, m=texture2D(uRausch,vQ*.6+saat*4.0).g, z=.22+.78*pow(n,2.2); n=n*.6+.4*texture2D(uRausch,vec2(w*.159+saat*2.0,saat)).r; z=.3+.75*pow(n,1.6); float d=r/z; if(r>1.0) discard;
    float h=clamp((1.0-smoothstep(.0,1.0,d))*(.35+1.05*m),0.0,1.0); a=1.0; c*=glut(h)*(h*.35+h*h*1.0)+vec3(1.0,.82,.55)*exp(-r*r*60.0)*1.5; hell=true;
  } else if(art==2){ float y=vQ.y*.5+.5; a=1.0; c*=glut(1.0-k*.8)*pow(y,1.6)*smoothstep(1.0,.25,abs(vQ.x))*smoothstep(1.0,.93,y)*(1.0-k*k); hell=true;
  } else if(art==3||art==10){ // Brocken und Holzsplitter
    float n=texture2D(uRausch,vQ*.12+saat*5.0).r; float e=art==3?r+n*.75-.35:max(abs(vQ.x)*(1.0+abs(vQ.y)*.8),abs(vQ.y))+n*.4-.2; if(e>.62) discard; a=smoothstep(.62,.5,e)*smoothstep(1.0,.8,k); c*=licht(normalize(vec3(vQ*.9,.55)))*(.55+n*.8);
  } else if(art==4){ a=1.0; float g=max(0.0,1.0-r); c*=(g*g*g*.55+exp(-r*r*9.0)*.45*g)*(1.0-k)*(1.0-k); hell=true;
  } else if(art==5){ // gerichtete Flamme: Hals an der Mündung, bauchig, ausgefranst
    float y=vQ.y*.5+.5, n=texture2D(uRausch,vec2(vQ.x*.22+saat*3.0,y*.45+saat*7.0)).r, m=texture2D(uRausch,vec2(vQ.x*.5+saat*8.0,y*.9+saat)).g;
    float br=(.16+.84*smoothstep(0.0,.42,y))*(1.0-smoothstep(.35,1.0,y+(m-.5)*.45))*(.55+.7*n); float x=abs(vQ.x)/max(br,.02); float h=(1.0-smoothstep(.1,1.0,x))*(1.0-y*.55); h*=.65+.6*m; h+=.35*exp(-pow((y-.16)*13.0,2.0))*(1.0-smoothstep(0.0,.6,x));
    a=1.0; c*=glut(h*.95)*(h*.3+h*h*1.4); hell=true;
  } else if(art==6){ // Tropfen mit Glanzlicht
    if(r>1.0) discard; vec3 n=vec3(vQ,sqrt(1.0-r*r)); a=smoothstep(1.0,.7,r)*smoothstep(1.0,.85,k); c=c*licht(n)+vec3(1.5,1.35,1.1)*pow(max(dot(normalize(n+vec3(0.0,0.0,.6)),normalize(vSonne+vec3(0.0,0.0,1.0))),0.0),40.0)*.8;
  } else if(art==7){ // Ring auf der Fläche (Wasserwelle, Druckwelle)
    float n=texture2D(uRausch,vQ*.35+saat).r; float g=(r-.82)*9.0; a=exp(-g*g)*(.45+.9*n)*(1.0-k)*(1.0-k); float g2=(r-.5)*5.0; a=a*.8+exp(-g2*g2)*.22*n*(1.0-k); c*=licht(vec3(0.0,.8,.5));
  } else if(art==8){ // Fontäne: aufsteigende Strähnen (Erde, Sand, Wasser)
    float y=vQ.y*.5+.5; float n=texture2D(uRausch,vec2(vQ.x*.42+saat*5.0,y*.22-k*.22+saat*3.0)).r, m=texture2D(uRausch,vec2(vQ.x*.9+saat,y*.7-k*.35)).g; float br=.22+.78*y; float x=abs(vQ.x)/br;
    a=smoothstep(1.0,.35,x)*smoothstep(0.0,.12,y)*smoothstep(.42+.5*y*y+k*.3,.72+.4*y+k*.3,n*.62+m*.5+.12)*(1.0-k*k); c*=licht(vec3(vQ.x*.6,.4,.6))*(.65+.5*m);
  } else if(art==9){ // Entladung der Energiewaffe: kühler Kern, feine Zacken
    if(r>1.0) discard; float w=atan(vQ.y,vQ.x), n=texture2D(uRausch,vec2(w*.159*4.0+saat*3.0,r*.35+saat*7.0)).g; float z=smoothstep(.045,0.0,abs(n-.5))*smoothstep(1.0,.15,r)*smoothstep(.04,.2,r); a=1.0; c=c*(z*1.3+exp(-r*r*22.0)*1.1)+vec3(1.0)*dot(c,vec3(.3))*exp(-r*r*90.0); hell=true; c*=1.0-k*.6; }
  // weiche Berührung mit der Szene: Tiefe des letzten Bildes (halbe Auflösung)
  vec2 gr=vec2(textureSize(uVorbild,0))*2.0; float weich=1.0; if(gr.x>4.0&&art!=3&&art!=10&&art!=2&&art!=7){ float s=textureLod(uVorbild,gl_FragCoord.xy/gr,0.0).a; if(s>.05) weich=clamp((s-vZ)/((art==0||art==8||art==11)?.35:.08)+(hell?.35:.12),0.0,1.0); }
  a*=vF.a*weich*vNah; if(a<.004) discard;
  gl_FragColor=vec4(c*a,hell?0.0:min(a,1.0));
}`;
const quad = () => new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
export class Partikel {
  constructor(scene, max = 1024) {
    this.max = max; this.i = 0; this.neu = 0; this.zeit = 0; this.ende = -1; this.voll = false; this.schatten = 0; // 1 = neue Partikel liegen im Schatten
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * FELDER), FELDER, 1); this.buf.setUsage(THREE.DynamicDrawUsage); this.d = this.buf.array;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad()); g.setIndex([0, 1, 2, 0, 2, 3]);
    ['aPos', 'aVel', 'aForm', 'aFarbe', 'aArt'].forEach((n, j) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, j * 4))); g.instanceCount = 0;
    this.u = { uZeit: { value: 0 }, uWind: { value: new THREE.Vector3(0.35, 0.12, 0.2) }, uRausch: { value: rauschen() }, uVorbild: ssrUniforms.uVorbild, uSonneR: LICHT.uSonneR, uSonneF: LICHT.uSonneF, uHimmelF: LICHT.uHimmelF };
    const m = new THREE.ShaderMaterial({ vertexShader: P_VERT, fragmentShader: P_FRAG, uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = 8; this.netz.visible = false; this.netz.matrixAutoUpdate = false; scene.add(this.netz);
  }
  /** Ein Partikel: Ort, Geschwindigkeit (bei STRAHL Richtung·Länge, bei RING Flächennormale), Leben (s), Größe Anfang/Ende (Radius m),
   *  Luftwiderstand, Fallbeschleunigung, Farbe (linear, HDR), Deckkraft, Art, Streckung (s Flugweg), Drehtempo, spaeter = Verzögerung (s). */
  setze(x, y, z, vx, vy, vz, leben, g0, g1, zug, fall, r, g, b, a, art, streck = 0, dreh = 0, spaeter = 0) {
    const d = this.d, o = this.i * FELDER;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = this.zeit + spaeter; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = leben; d[o + 8] = g0; d[o + 9] = g1; d[o + 10] = zug; d[o + 11] = fall;
    d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = a; d[o + 16] = art + this.schatten * 0.4; d[o + 17] = R(); d[o + 18] = streck; d[o + 19] = dreh;
    this.ende = Math.max(this.ende, this.zeit + spaeter + leben + 0.1); this.i = (this.i + 1) % this.max; this.neu++; if (this.i === 0) this.voll = true;
  }
  update(dt) {
    this.zeit += dt; this.u.uZeit.value = this.zeit;
    if (this.neu) { // Neue Partikel beginnen genau mit dem Bild, in dem sie zum ersten Mal zu sehen sind
      const n = Math.min(this.neu, this.max), a = (this.i - n + this.max) % this.max;
      for (let j = 0; j < n; j++) this.d[((a + j) % this.max) * FELDER + 3] += dt;
      if (a + n <= this.max) this.buf.addUpdateRange(a * FELDER, n * FELDER); else { this.buf.addUpdateRange(a * FELDER, (this.max - a) * FELDER); this.buf.addUpdateRange(0, (a + n - this.max) * FELDER); }
      this.buf.needsUpdate = true; this.neu = 0; this.netz.geometry.instanceCount = this.voll ? this.max : this.i;
    }
    this.netz.visible = this.zeit < this.ende;
    if (!this.netz.visible && this.i) { this.i = 0; this.voll = false; this.netz.geometry.instanceCount = 0; if (this.zeit > 600) { this.zeit = 0; this.ende = -1; } }
  }
  leeren() { this.d.fill(-1e6); this.buf.clearUpdateRanges(); this.buf.needsUpdate = true; this.i = this.neu = 0; this.voll = false; this.ende = -1; this.netz.visible = false; this.netz.geometry.instanceCount = 0; }
}

// ---------- Leuchtspuren ----------
const SPUR_MAX = 48;
const S_VERT = `attribute vec4 aA,aB,aC; uniform float uZeit; uniform sampler2D uVorbild; varying vec2 vQ; varying vec4 vF; varying float vE; varying float vK;
void main(){ float t=uZeit-aA.w; vec3 r=aB.xyz-aA.xyz; float L=length(r); r/=max(L,1e-4); float s0=0.0,s1=L,k; bool e=aC.w>.5; gl_Position=vec4(2.0,2.0,2.0,1.0); vQ=position.xy; vF=vec4(aC.rgb,1.0); vE=aC.w; vK=0.0;
  if(e){ k=t/.16; if(k>=1.0||k<0.0) return; } else { float v=520.0; s1=min(L,t*v+aB.w); s0=max(0.0,t*v-aB.w*.25); if(s0>=L||t<0.0) return; k=0.0; }
  vK=k; vec3 A=(viewMatrix*vec4(aA.xyz+r*s0,1.0)).xyz, B=(viewMatrix*vec4(aA.xyz+r*s1,1.0)).xyz; float n=-.06; if(A.z>n&&B.z>n) return; if(A.z>n) A=mix(A,B,(A.z-n)/(A.z-B.z)); if(B.z>n) B=mix(B,A,(B.z-n)/(B.z-A.z));
  float y=position.y*.5+.5; vec3 p=mix(A,B,y); vec3 q=normalize(cross(B-A,p)); float H=max(float(textureSize(uVorbild,0).y)*2.0,360.0), px=-p.z*2.0/(H*projectionMatrix[1][1]); float b=e?.02+k*.05:.011, bb=max(b,px*1.1); vF.a=b/bb*.6+.4*min(1.0,b/bb*4.0); p+=q*position.x*bb; gl_Position=projectionMatrix*vec4(p,1.0); }`;
const S_FRAG = `uniform sampler2D uRausch; varying vec2 vQ; varying vec4 vF; varying float vE; varying float vK;
void main(){ float x=abs(vQ.x), y=vQ.y*.5+.5; vec3 c;
  if(vE>.5){ float n=texture2D(uRausch,vec2(y*3.0+vF.r,vK*.4)).g; float g=exp(-x*x*5.0); c=vF.rgb*g*(1.0-vK)*(1.0-vK)*(.35+n)+vec3(.8,.93,1.0)*exp(-x*x*60.0)*6.0*pow(1.0-vK,5.0); }
  else c=(vF.rgb*exp(-x*x*3.5)+vec3(1.0,.9,.7)*length(vF.rgb)*.5*exp(-x*x*22.0))*pow(y,2.2)*smoothstep(1.0,.96,y);
  gl_FragColor=vec4(c*vF.a,0.0); }`;
class Spuren {
  constructor(scene, u) {
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(SPUR_MAX * 12).fill(-1e4), 12, 1); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad()); g.setIndex([0, 1, 2, 0, 2, 3]);
    ['aA', 'aB', 'aC'].forEach((n, j) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, j * 4))); g.instanceCount = SPUR_MAX;
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S_VERT, fragmentShader: S_FRAG, uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 9; this.netz.visible = false; scene.add(this.netz); this.i = 0; this.ende = -1; this.neu = 0;
  }
  setze(a, b, zeit, r, g, bl, energie, len) { const d = this.buf.array, o = this.i * 12; d[o] = a.x; d[o + 1] = a.y; d[o + 2] = a.z; d[o + 3] = zeit; d[o + 4] = b.x; d[o + 5] = b.y; d[o + 6] = b.z; d[o + 7] = len; d[o + 8] = r; d[o + 9] = g; d[o + 10] = bl; d[o + 11] = energie ? 1 : 0;
    this.i = (this.i + 1) % SPUR_MAX; this.neu++; this.ende = Math.max(this.ende, zeit + 0.2 + a.distanceTo(b) / 500); }
  update(zeit, dt) { if (this.neu) { for (let j = 1; j <= Math.min(this.neu, SPUR_MAX); j++) this.buf.array[((this.i - j + SPUR_MAX) % SPUR_MAX) * 12 + 3] += dt; this.neu = 0; this.buf.needsUpdate = true; } this.netz.visible = zeit < this.ende; }
}

// ---------- Einschusslöcher ----------
const LOCH_MAX = 160, T = 128;
let lochTex = null;
/** Acht Löcher als Farbe+Deckung, Normale und Rauheit/Metall: 0,1 Stein · 2,3 Holz · 4,5 Metall · 6 Erde · 7 Brandfleck. */
function lochTexturen() {
  if (lochTex) return lochTex;
  const W = T * 4, H = T * 2, C = new Uint8Array(W * H * 4), N = new Uint8Array(W * H * 4), O = new Uint8Array(W * H * 4), h = new Float32Array(T * T), rn = rauschen().image.data;
  const ra = (x, y, k = 0) => rn[(((y | 0) & 127) * 128 + ((x | 0) & 127)) * 4 + k] / 255, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  for (let n = 0; n < 8; n++) {
    const ox = (n % 4) * T, oy = (n >> 2) * T, s = n * 37 + 11;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const u = (x + 0.5) / T * 2 - 1, v = (y + 0.5) / T * 2 - 1, r = Math.hypot(u, v), w = Math.atan2(v, u) / 6.2832 + 0.5, z = ra(w * 128 * 2 % 128, s), z2 = ra(w * 128 * 5 % 128, s + 40, 1), f = ra(x * 1.7 + s, y * 1.7, 1), g = ra(x * 0.6 + s, y * 0.6 + s);
      let c = [0, 0, 0], a = 0, he = 0, ro = 0.9, me = 0;
      if (n < 2) { const kr = 0.16 + z * 0.62 + z2 * 0.2, lo = 0.17 + z2 * 0.09, k = st(kr, kr - 0.1, r), t = st(lo, lo * 0.55, r); he = -k * (0.35 + 0.5 * (1 - r / kr)) - f * 0.18 * k - t * 0.9; // Krater mit frischem Bruch
        const q = mix(0.34, 0.58, f) * mix(1, 0.5, st(kr * 0.95, lo, r)); c = [q, q * 0.96, q * 0.89].map(e => mix(e, 0.025, t)); a = Math.max(k, st(0.98, 0.3, r) * (0.1 + 0.34 * g)); }
      else if (n < 4) { const kr = 0.2 + z * 0.1, lo = 0.13, la = Math.abs(v) / (0.03 + 0.12 * z2) , faser = st(1, 0.4, la) * st(0.85 * (0.5 + z), 0.15, Math.abs(u)), k = Math.max(st(kr + 0.06, kr, r), faser), t = st(lo + 0.03, lo * 0.6, r); he = -k * 0.45 - t * 1.1 - ra(x * 0.4, y * 3, 1) * 0.25 * k; // Fasern reißen längs auf
        c = [0.62, 0.46, 0.29].map(e => mix(e * (0.7 + 0.5 * f), 0.02, t)); a = Math.max(k * 0.95, st(0.5, 0.2, r) * 0.35); }
      else if (n < 6) { const lo = 0.2 + z2 * 0.05, k = st(0.62, 0.3, r), t = st(lo + 0.02, lo - 0.05, r); he = -k * 0.55 + st(0.12, 0, Math.abs(r - 0.33)) * 0.3 - t; const bl = st(0.5 + z * 0.16, 0.36, r); // blanker, aufgeworfener Rand
        c = [0.66, 0.64, 0.60].map(e => mix(e * (0.75 + 0.35 * f), 0.012, t)); a = Math.max(bl, st(0.8, 0.35, r) * 0.4 * g); if (bl < 0.5) c = [0.05, 0.05, 0.05]; ro = mix(0.32, 0.9, t); me = bl * (1 - t); }
      else if (n === 6) { const kr = 0.36 + z * 0.4, k = st(kr, kr - 0.22, r), t = st(0.26, 0.06, r); he = -k * 0.8 - t * 0.7 + st(0.14, 0, Math.abs(r - kr)) * 0.45 + f * 0.35 * k; const q = mix(0.24, 0.11, st(0.5, 0, r)) * (0.65 + 0.7 * f); c = [q, q * 0.82, q * 0.62]; a = Math.max(k, st(0.95, 0.4, r) * 0.45 * st(0.35, 0.7, f)); }
      else { const t = st(0.2, 0.05, r); he = -st(0.3, 0.1, r) * 0.4; const q = 0.03 + 0.05 * f; c = [q, q, q * 1.05]; a = st(0.9, 0.05, r + (g - 0.5) * 0.5) * 0.85; ro = mix(0.8, 0.25, t); }
      h[y * T + x] = he; const i = ((oy + y) * W + ox + x) * 4, srgb = e => 255 * Math.pow(Math.max(0, Math.min(1, e)), 1 / 2.2);
      C[i] = srgb(c[0]); C[i + 1] = srgb(c[1]); C[i + 2] = srgb(c[2]); C[i + 3] = 255 * Math.min(1, a) * st(1, 0.9, r); O[i] = 255; O[i + 1] = ro * 255; O[i + 2] = me * 255; O[i + 3] = 255;
    }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const g = (a, b) => h[Math.max(0, Math.min(T - 1, b)) * T + Math.max(0, Math.min(T - 1, a))]; let nx = (g(x - 1, y) - g(x + 1, y)) * 5, ny = (g(x, y - 1) - g(x, y + 1)) * 5; const l = Math.hypot(nx, ny, 1), i = ((oy + y) * W + ox + x) * 4; N[i] = (nx / l * 0.5 + 0.5) * 255; N[i + 1] = (ny / l * 0.5 + 0.5) * 255; N[i + 2] = (1 / l * 0.5 + 0.5) * 255; N[i + 3] = 255; }
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return lochTex = { map: tex(C, true), normalMap: tex(N), orm: tex(O) };
}
class Loecher {
  constructor(scene) {
    const t = lochTexturen(), g = new THREE.PlaneGeometry(1, 1); this.kachel = new THREE.InstancedBufferAttribute(new Float32Array(LOCH_MAX * 2), 2); g.setAttribute('aKachel', this.kachel);
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aKachel;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 uK=(uv+aKachel)*vec2(.25,.5); vMapUv=uK; vNormalMapUv=uK; vRoughnessMapUv=uK; vMetalnessMapUv=uK;'); };
    m.customProgramCacheKey = () => 'einschussloch';
    this.netz = new THREE.InstancedMesh(g, m, LOCH_MAX); this.netz.setColorAt(0, new THREE.Color(1, 1, 1)); this.netz.count = 0; this.netz.frustumCulled = false; this.netz.receiveShadow = true; this.netz.renderOrder = 1; scene.add(this.netz); this.i = 0;
    this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3(); this.z = new THREE.Vector3(0, 0, 1);
  }
  setze(p, n, kachel, groesse, farbe) {
    const i = this.i; this.i = (i + 1) % LOCH_MAX; this.netz.count = Math.max(this.netz.count, i + 1);
    this.q.setFromUnitVectors(this.z, n); if (kachel < 2 || kachel > 3) this.q.multiply(this.q2.setFromAxisAngle(this.z, R() * 6.283));
    this.netz.setMatrixAt(i, this.m.compose(this.p.copy(p).addScaledVector(n, 0.004), this.q, this.s.setScalar(groesse))); this.netz.setColorAt(i, farbe); this.kachel.setXY(i, kachel % 4, kachel >> 2);
    this.netz.instanceMatrix.needsUpdate = this.netz.instanceColor.needsUpdate = this.kachel.needsUpdate = true;
  }
}

// ---------- Hülsen ----------
// r, l = Radius und Länge in Metern, k = Schulter (Flaschenhals)
const HUELSE = { '9mm': { r: 0.005, l: 0.0195 }, '44': { r: 0.0066, l: 0.033 }, 556: { r: 0.0048, l: 0.045, k: 1 }, 762: { r: 0.006, l: 0.0515, k: 1 }, 300: { r: 0.0068, l: 0.068, k: 1 }, '12g': { r: 0.0104, l: 0.062, schrot: 1 } };
const H_MAX = 40;
/** Drehteil mit Länge 1 und Radius 1 entlang Y. */
const drehteil = (pts, seg = 12) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); return g; };
class Huelsen {
  constructor(scene, boden) {
    this.boden = boden; const messing = new THREE.MeshStandardMaterial({ color: 0xc79a4b, metalness: 1, roughness: 0.27, side: THREE.DoubleSide }), rot = new THREE.MeshStandardMaterial({ color: 0x8e1712, metalness: 0, roughness: 0.42, side: THREE.DoubleSide });
    const rand = [[0, -0.5], [0.55, -0.5], [1.04, -0.5], [1.06, -0.46], [0.88, -0.43], [0.88, -0.4], [1, -0.37]];
    const netz = (g, m) => { const n = new THREE.InstancedMesh(g, m, H_MAX); n.count = 0; n.frustumCulled = false; n.castShadow = n.receiveShadow = true; scene.add(n); return n; };
    // 0 zylindrisch, 1 Flaschenhals, 2 Schrothülse (roter Mantel), 3 deren Messingboden
    this.netze = [netz(drehteil([...rand, [1, 0.5], [0.86, 0.5], [0.86, -0.3], [0, -0.3]]), messing), netz(drehteil([...rand, [0.98, 0.18], [0.68, 0.3], [0.68, 0.5], [0.56, 0.5], [0.56, 0.2], [0, 0.1]]), messing),
      netz(drehteil([[0.97, -0.3], [0.97, 0.44], [0.9, 0.5], [0.8, 0.47], [0.82, -0.1], [0, -0.1]]), rot), netz(drehteil([[0, -0.5], [1.06, -0.5], [1.07, -0.47], [1, -0.45], [1, -0.24], [0.9, -0.24]]), messing)];
    this.l = Array.from({ length: H_MAX }, () => ({ an: false, ruht: false, art: 0, n: 0, r: 0, l: 0, alter: 0, y: 0, takt: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3() })); this.i = 0; this.aktiv = false;
    this.m = new THREE.Matrix4(); this.s = new THREE.Vector3(); this.a = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.oben = new THREE.Vector3(0, 1, 0);
  }
  wirf(p, d, mun) {
    const def = HUELSE[mun]; if (!def) return; const h = this.l[this.i]; h.n = this.i; this.i = (this.i + 1) % H_MAX; const k = spanne(2.1, 3.1);
    h.an = true; h.ruht = false; h.art = def.schrot ? 2 : def.k ? 1 : 0; h.r = def.r; h.l = def.l; h.alter = 0; h.p.copy(p); h.v.copy(d).normalize().multiplyScalar(k); h.v.x += spanne(-0.3, 0.3); h.v.y += spanne(0.5, 1.2); h.v.z += spanne(-0.3, 0.3);
    this.a.copy(d).cross(this.oben).normalize(); h.q.setFromUnitVectors(this.oben, this.a.lengthSq() > 0.1 ? this.a : this.oben); h.w.set(spanne(-9, 9), spanne(-22, 22), spanne(-24, 24)); h.y = this.boden(p.x, p.y, p.z); h.takt = 0; this.aktiv = true;
  }
  update(dt) {
    if (!this.aktiv) return; let lebt = false; dt = Math.min(dt, 0.05); for (const n of this.netze) n.count = 0;
    for (const h of this.l) {
      if (!h.an) continue; h.alter += dt; if (h.alter > 25) { h.an = false; continue; } lebt = true;
      if (!h.ruht) {
        h.v.y -= 9.81 * dt; h.p.addScaledVector(h.v, dt); const w = h.w.length(); if (w > 1e-3) h.q.premultiply(this.q.setFromAxisAngle(this.a.copy(h.w).divideScalar(w), w * dt)).normalize();
        if ((h.takt = (h.takt + 1) % 4) === 0) h.y = this.boden(h.p.x, h.p.y, h.p.z);
        if (h.p.y < h.y + h.r && h.v.y < 0) {
          h.p.y = h.y + h.r; const auf = -h.v.y; h.v.y = auf * spanne(0.22, 0.42); h.v.x = h.v.x * 0.6 + spanne(-0.25, 0.25) * Math.min(1, auf); h.v.z = h.v.z * 0.6 + spanne(-0.25, 0.25) * Math.min(1, auf); h.w.multiplyScalar(0.55).x += spanne(-6, 6) * Math.min(1, auf);
          if (auf < 0.55) { h.ruht = true; const a = this.a.copy(this.oben).applyQuaternion(h.q).setY(0); if (a.lengthSq() < 1e-3) a.set(1, 0, 0); h.q.setFromUnitVectors(this.oben, a.normalize()); } // bleibt liegen
        }
      }
      const g = h.alter > 23 ? (25 - h.alter) / 2 : 1; this.m.compose(h.p, h.q, this.s.set(h.r * g, h.l * g, h.r * g)); const n = this.netze[h.art]; n.setMatrixAt(n.count++, this.m); if (h.art === 2) { const b = this.netze[3]; b.setMatrixAt(b.count++, this.m); }
    }
    for (const n of this.netze) if (n.count) n.instanceMatrix.needsUpdate = true; this.aktiv = lebt;
  }
}

// ---------- Mündungsfeuer je Waffenart: Größe, Länge der Flamme, Rauch, Licht ----------
const FEUER = { pistol: [0.62, 0.5, 0.6], revolver: [1.05, 0.85, 1.2], shotgun: [1.25, 1.15, 1.6], smg: [0.6, 0.5, 0.5], rifle: [0.95, 0.8, 0.7], lmg: [1.05, 0.9, 0.7], sniper: [1.35, 1.3, 1.5], energy: [0.8, 0.6, 0.3] };
const ALS_MUNITION = { '9mm': 'pistol', '44': 'revolver', '12g': 'shotgun', 556: 'rifle', 762: 'rifle', 300: 'sniper', cell: 'energy' };
// Staubfarbe, Brocken-Farbe, Loch-Kachel, Loch-Größe (m), Lochfarbe
const GRUND = {
  stein: { staub: [0.50, 0.47, 0.42], brocken: [0.42, 0.40, 0.36], loch: 0, gr: 0.17, farbe: 0xffffff }, holz: { staub: [0.42, 0.33, 0.23], brocken: [0.50, 0.35, 0.20], loch: 2, gr: 0.11, farbe: 0xffffff },
  metall: { staub: [0.30, 0.30, 0.30], brocken: [0.2, 0.2, 0.2], loch: 4, gr: 0.075, farbe: 0xffffff }, erde: { staub: [0.30, 0.23, 0.155], brocken: [0.13, 0.092, 0.058], loch: 6, gr: 0.24, farbe: 0xffffff },
  gras: { staub: [0.29, 0.235, 0.175], brocken: [0.095, 0.072, 0.048], loch: 6, gr: 0.2, farbe: 0xe8e0c8 }, sand: { staub: [0.62, 0.52, 0.37], brocken: [0.50, 0.41, 0.28], loch: 6, gr: 0.26, farbe: 0xffffff },
  schnee: { staub: [0.82, 0.87, 0.94], brocken: [0.80, 0.85, 0.92], loch: 6, gr: 0.24, farbe: 0xffffff },
};
const LOCH_TON = { sand: [3.2, 3.2, 3.0], schnee: [4.5, 5.6, 7.6] };

export function createEffekte({ scene, camera, col }) {
  const p = new Partikel(scene, 1400), spur = new Spuren(scene, p.u), loch = new Loecher(scene), farbe = new THREE.Color();
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), UNTEN = new THREE.Vector3(0, -1, 0);
  const boden = (x, y, z) => { const g = heightAt(x, z), f = col ? col.floorBelow(x, y + 0.25, z, 6) : null; return f != null && f > g - 0.3 ? f : g; };
  const huelsen = new Huelsen(scene, boden);
  const licht = new THREE.PointLight(0xffa552, 0, 11, 2); licht.castShadow = false; scene.add(licht); let hell = 0, lichtT = 0; // bleibt immer in der Szene: keine neuen Shader
  let schuss = 0; const _s = new THREE.Vector3();
  const schatten = (x, n) => { p.schatten = col && col.raycast(_s.copy(x).addScaledVector(n, 0.05), SONNE, 60) ? 1 : 0; };
  /** zwei Richtungen quer zu n */
  function quer(n) { if (Math.abs(n.y) < 0.95) _a.set(0, 1, 0); else _a.set(1, 0, 0); _a.cross(n).normalize(); _b.crossVectors(n, _a); }
  const e = {
    partikel: p, licht,
    /** Mündungsfeuer: pos/richtung in Weltkoordinaten. art = Klangart der Waffe (pistol, rifle, shotgun …) oder Munition. ego = eigene Waffe vor der Kamera. */
    feuer(pos, richtung, { energie = false, art = 'rifle', ego = false } = {}) {
      const F = FEUER[energie ? 'energy' : art] || FEUER[ALS_MUNITION[art]] || FEUER.rifle, g = F[0] * (ego ? 0.8 : 1) * spanne(0.8, 1.2), d = _d.copy(richtung).normalize(), x = pos.x, y = pos.y, z = pos.z; energie = energie || F === FEUER.energy;
      schatten(pos, d); quer(d); licht.position.copy(pos).addScaledVector(d, 0.18); lichtT = 0;
      if (energie) {
        licht.color.setRGB(0.32, 0.62, 1); hell = 26 * F[0];
        p.setze(x + d.x * 0.03, y + d.y * 0.03, z + d.z * 0.03, 0, 0, 0, 0.055, 0.17 * g, 0.24 * g, 0, 0, 5, 12, 26, 1, ART.BLITZ, 0, 0);
        p.setze(x, y, z, d.x * 0.42 * g, d.y * 0.42 * g, d.z * 0.42 * g, 0.045, 0.035 * g, 0.05 * g, 0, 0, 2, 7, 22, 1, ART.STRAHL);
        p.setze(x + d.x * 0.06, y + d.y * 0.06, z + d.z * 0.06, 0, 0, 0, 0.12, 0.5 * g, 0.55 * g, 0, 0, 0.5, 1.5, 3.6, 1, ART.SCHEIN);
        p.setze(x + d.x * 0.08, y + d.y * 0.08, z + d.z * 0.08, d.x * 0.8, d.y * 0.8 + 0.25, d.z * 0.8, spanne(0.5, 0.8), 0.03, 0.2, 3, 0, 0.42, 0.5, 0.62, ego ? 0.10 : 0.18, ART.RAUCH, 0, 0.8); return;
      }
      licht.color.setRGB(1, 0.62, 0.3); hell = 34 * F[0]; const H = 8.5;
      p.setze(x + d.x * 0.05 * g, y + d.y * 0.05 * g, z + d.z * 0.05 * g, 0, 0, 0, 0.034, 0.2 * g, 0.26 * g, 0, 0, H, H * 0.9, H * 0.8, 1, ART.FLAMME);
      const l = 0.55 * F[1] * spanne(0.75, 1.25); p.setze(x, y, z, d.x * l, d.y * l, d.z * l, 0.036, 0.1 * g, 0.13 * g, 0, 0, H * 1.1, H, H * 0.85, 1, ART.STRAHL);
      // seitliche Zungen am Mündungsfeuerdämpfer
      const zahl = R() < 0.3 ? 2 : 3 + (R() * 2 | 0), w0 = R() * 6.283;
      for (let i = 0; i < zahl; i++) { const w = w0 + i / zahl * 6.283 + spanne(-0.3, 0.3), c = Math.cos(w), s = Math.sin(w), q = spanne(0.09, 0.2) * g, v = q * spanne(0.6, 1.5); p.setze(x, y, z, (_a.x * c + _b.x * s) * q + d.x * v, (_a.y * c + _b.y * s) * q + d.y * v, (_a.z * c + _b.z * s) * q + d.z * v, 0.03, 0.055 * g, 0.075 * g, 0, 0, H * 0.7, H * 0.6, H * 0.5, 1, ART.STRAHL); }
      p.setze(x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, 0, 0, 0, 0.05, 0.7 * g, 0.75 * g, 0, 0, 1.5, 0.7, 0.24, 1, ART.SCHEIN);
      for (let i = 0, n = 2 + (R() * 4 * F[0] | 0); i < n; i++) { const v = spanne(5, 16); p.setze(x, y, z, d.x * v + spanne(-2, 2), d.y * v + spanne(-1.4, 2), d.z * v + spanne(-2, 2), spanne(0.05, 0.16), 0.0016, 0.001, 3, 6, 16, 12, 8, 1, ART.FUNKE, 0.012); }
      const rauch = Math.round(2 + 2 * F[2]); // Pulverrauch zieht nach vorn, bremst und verweht
      for (let i = 0; i < rauch; i++) { const v = spanne(0.6, 5) * (0.6 + 0.5 * F[1]), t = spanne(0.03, 0.18); p.setze(x + d.x * t, y + d.y * t, z + d.z * t, d.x * v + spanne(-0.35, 0.35), d.y * v + spanne(0, 0.5), d.z * v + spanne(-0.35, 0.35), spanne(0.55, 1.5), 0.035, spanne(0.22, 0.42) * (0.7 + 0.35 * F[2]), 5, -0.15, 0.5, 0.48, 0.45, (ego ? 0.24 : 0.36) * Math.min(1.4, 0.7 + 0.4 * F[2]), ART.RAUCH, 0, spanne(-0.9, 0.9)); }
    },
    /** Ausgeworfene Hülse. munition = Schlüssel aus AMMO ('9mm', '12g', '556' …). */
    huelse(pos, richtung, munition) {
      if (munition === 'cell') return; huelsen.wirf(pos, richtung, munition); _d.copy(richtung).normalize();
      p.setze(pos.x, pos.y, pos.z, _d.x * 0.7, _d.y * 0.7 + 0.2, _d.z * 0.7, 0.4, 0.012, 0.09, 4, 0, 0.5, 0.48, 0.45, 0.12, ART.RAUCH, 0, 1);
    },
    /** Einschlag. normale darf fehlen, dann wird sie von der Kamera aus gesucht. */
    treffer(punkt, normale, untergrund = 'stein') {
      const n = _n; let sicher = !!normale; if (normale) n.copy(normale).normalize();
      else { n.set(0, 1, 0); if (col && untergrund !== 'wasser' && untergrund !== 'koerper') { _d.copy(punkt).sub(camera.position); const w = _d.length(); if (w > 0.05 && w < 140) { const h = col.raycast(camera.position, _d.divideScalar(w), w + 0.4); if (h?.face && h.point.distanceTo(punkt) < 0.35) { n.copy(h.face.normal).normalize(); sicher = true; } } } }
      if (untergrund !== 'wasser' && normale == null || sicher) { _d.copy(camera.position).sub(punkt); if (normale == null && n.dot(_d) < 0) n.negate(); }
      const x = punkt.x + n.x * 0.01, y = punkt.y + n.y * 0.01, z = punkt.z + n.z * 0.01; schatten(punkt, n); quer(n);
      const streu = (v, s) => { const w = R() * 6.283, c = Math.cos(w) * s * R(), q = Math.sin(w) * s * R(); return _d.set(n.x * v + _a.x * c + _b.x * q, n.y * v + _a.y * c + _b.y * q, n.z * v + _a.z * c + _b.z * q); };
      if (untergrund === 'wasser') {
        p.setze(x, y, z, 0, 1, 0, 0.9, 0.05, 0.75, 0, 0, 0.5, 0.56, 0.58, 0.55, ART.RING); p.setze(x, y, z, 0, 1, 0, 1.4, 0.03, 1.2, 0, 0, 0.42, 0.48, 0.5, 0.35, ART.RING, 0, 0, 0.12);
        for (let i = 0; i < 3; i++) p.setze(x, y + spanne(0.1, 0.25), z, spanne(-0.4, 0.4), spanne(2.4, 4.6), spanne(-0.4, 0.4), spanne(0.45, 0.75), 0.08, 0.24, 1, 9.8, 0.62, 0.68, 0.7, 0.75, ART.FONTAENE, 0.11);
        for (let i = 0; i < 22; i++) { const v = streu(spanne(1.4, 4.4), 1.5); p.setze(x, y + 0.03, z, v.x, v.y, v.z, spanne(0.35, 0.8), spanne(0.005, 0.016), 0.004, 0.3, 9.8, 0.5, 0.56, 0.58, 0.8, ART.TROPFEN, 0.012); }
        for (let i = 0; i < 3; i++) { const v = streu(1, 0.7); p.setze(x, y + 0.1, z, v.x, v.y, v.z, spanne(0.4, 0.9), 0.07, 0.4, 2.5, 1.5, 0.6, 0.64, 0.66, 0.22, ART.RAUCH, 0, 0.5); } return;
      }
      if (untergrund === 'koerper') { for (let i = 0; i < 3; i++) { const v = streu(0.7, 0.8); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.25, 0.5), 0.03, 0.17, 4, 0, 0.26, 0.2, 0.18, 0.28, ART.RAUCH, 0, 1); } return; }
      const G = GRUND[untergrund] || GRUND.stein, s = G.staub, b = G.brocken, weich = untergrund === 'erde' || untergrund === 'gras' || untergrund === 'sand' || untergrund === 'schnee', metall = untergrund === 'metall', holz = untergrund === 'holz';
      const m = metall ? 0.35 : holz ? 0.55 : 1;
      for (let i = 0, z0 = metall ? 2 : 8; i < z0; i++) { const v = streu(spanne(0.5, i < 3 ? 6.5 : 3), 1.6); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.5, 1.5) * (0.6 + 0.4 * m), 0.05, spanne(0.28, 0.7) * (0.45 + 0.55 * m), 4.6, 0.3, s[0], s[1], s[2], spanne(0.45, 0.8) * (0.4 + 0.6 * m), ART.RAUCH, 0, spanne(-1, 1)); }
      if (weich) {
        for (let i = 0; i < 5; i++) { const v = streu(spanne(2.6, 5), 1.1); p.setze(x + n.x * 0.12, y + n.y * 0.12, z + n.z * 0.12, v.x, v.y, v.z, spanne(0.35, 0.65), 0.09, 0.26, 1.6, 9.8, b[0] * 1.25, b[1] * 1.25, b[2] * 1.25, 0.95, ART.FONTAENE, 0.09); }
        for (let i = 0; i < 26; i++) { const v = streu(spanne(1.4, 5.6), 2); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.4, 0.95), spanne(0.007, 0.028), 0.008, 0.4, 9.8, b[0], b[1], b[2], 1, ART.BROCKEN, 0, spanne(-14, 14)); }
        if (untergrund === 'gras') for (let i = 0; i < 7; i++) { const v = streu(spanne(1.2, 3), 1.2); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.6, 1.1), 0.02, 0.018, 2.2, 5, 0.1, 0.15, 0.035, 1, ART.SPLITTER, 0.0001, spanne(-9, 9)); }
      } else if (holz) {
        for (let i = 0; i < 16; i++) { const v = streu(spanne(1.5, 6), 1.6), f = spanne(0.7, 1.4); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.35, 0.8), spanne(0.0025, 0.006), 0.003, 1.2, 9.8, b[0] * f, b[1] * f, b[2] * f, 1, ART.SPLITTER, spanne(0.004, 0.012)); }
        for (let i = 0; i < 6; i++) { const v = streu(spanne(1, 3), 1.2); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.4, 0.7), spanne(0.006, 0.013), 0.008, 0.8, 9.8, b[0], b[1], b[2], 1, ART.BROCKEN, 0, spanne(-16, 16)); }
      } else {
        for (let i = 0, z0 = metall ? 4 : 16; i < z0; i++) { const v = streu(spanne(1.6, 6.5), 2); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.35, 0.85), spanne(0.004, 0.017), 0.005, 0.5, 9.8, b[0], b[1], b[2], 1, ART.BROCKEN, 0, spanne(-18, 18)); }
        for (let i = 0, z0 = metall ? 18 : 3; i < z0; i++) { const v = streu(spanne(1.5, 9), metall ? 5 : 3); p.setze(x, y, z, v.x, v.y, v.z, spanne(0.12, metall ? 0.55 : 0.2), 0.0022, 0.0012, 1.6, 9.8, 22, 17, 12, 1, ART.FUNKE, 0.02); }
        if (metall) { p.setze(x, y, z, 0, 0, 0, 0.045, 0.07, 0.09, 0, 0, 16, 13, 10, 1, ART.FLAMME); p.setze(x, y, z, 0, 0, 0, 0.07, 0.35, 0.4, 0, 0, 1.8, 1, 0.45, 1, ART.SCHEIN); }
      }
      if (sicher) { const t = LOCH_TON[untergrund]; if (t) farbe.setRGB(...t); else farbe.set(G.farbe); loch.setze(punkt, n, G.loch < 6 ? G.loch + (R() < 0.5 ? 1 : 0) : 6, G.gr * spanne(0.8, 1.25), farbe); }
    },
    /** Einschlag der Energiewaffe zusätzlich zu treffer(): kühles Aufglühen und Brandfleck. */
    glutfleck(punkt, normale) {
      const { x, y, z } = punkt; p.setze(x, y, z, 0, 0, 0, 0.09, 0.14, 0.22, 0, 0, 3, 8, 18, 1, ART.BLITZ); p.setze(x, y, z, 0, 0, 0, 0.22, 0.4, 0.5, 0, 0, 0.35, 1, 2.4, 1, ART.SCHEIN);
      if (normale) { farbe.set(0xffffff); loch.setze(punkt, _n.copy(normale).normalize(), 7, 0.2, farbe); }
    },
    leuchtspur(a, b, energie) {
      if (energie) spur.setze(a, b, p.zeit, 1.6, 5.2, 13, true, 0);
      else { const k = schuss++ % 3 === 0 ? 1 : 0.28; spur.setze(a, b, p.zeit, 13 * k, 6.6 * k, 2.3 * k, false, Math.min(9, a.distanceTo(b) * 0.5)); }
    },
    update(dt) {
      if (hell > 0) { licht.intensity = lichtT === 0 ? hell : hell * Math.exp(-lichtT * 42); lichtT += dt; if (licht.intensity < 0.05) licht.intensity = hell = 0; }
      huelsen.update(dt); p.update(dt); spur.update(p.zeit, dt);
    },
    leeren() { p.leeren(); spur.buf.array.fill(-1e4); spur.buf.needsUpdate = true; spur.ende = -1; spur.netz.visible = false; loch.netz.count = loch.i = 0; for (const h of huelsen.l) h.an = false; huelsen.aktiv = true; hell = licht.intensity = 0; },
  };
  return e;
}
/** Grobe Zuordnung für Aufrufer ohne Materialwissen: Untergrund aus einem Treffer der Kollision (Gelände oder Bauwerk). */
export function untergrundVon(punkt, imGelaende) {
  if (punkt.y < WATER_LEVEL + 0.1) return 'wasser'; if (!imGelaende) return 'stein';
  return punkt.y < WATER_LEVEL + 1.4 ? 'sand' : punkt.y > 118 ? 'schnee' : 'gras';
}
