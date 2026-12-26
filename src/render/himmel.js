// Himmel: Farbverlauf, Wolken und die Landschaft am Horizont werden je Karte EINMAL in ein Rundbild gerechnet (stimmung.js sagt, wie).
// Im Spiel kostet der Himmel danach nur noch eine Texturabfrage. Die Wolken sind echte Volumen: Strahl durch zwei Kilometer Wolkenschicht, je Schritt Licht von der Sonne.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { stimmung, sonnenRichtung } from './stimmung.js';

/** Richtung zur Sonne. Wechselt mit der Karte: immer dieses Objekt benutzen, nie Zahlen daraus in einen Shader schreiben. */
export const SONNE = new THREE.Vector3(...sonnenRichtung(stimmung('insel').sonne));
const farbe = () => ({ value: new THREE.Color() });
/** Licht der Karte für alle Shader, die selbst beleuchten (Nebel, Partikel, Waffe in der Hand). Objekte werden geteilt. */
export const LICHT = { uSonneR: { value: SONNE }, uSonneF: farbe(), uHimmelF: farbe(), uDunstF: farbe(), uDunstS: farbe() };
/** Farbe des Dunstes in Richtung r: im Himmel und im Nebel dieselbe, damit das Land im Himmel ausläuft. */
export const DUNST_GLSL = `uniform vec3 uDunstF,uDunstS;
vec3 dunstFarbe(vec3 r, vec3 s){ float k=max(dot(r,s),0.0), a=dot(normalize(r.xz+1e-5),normalize(s.xz))*.5+.5; return mix(uDunstF,uDunstS,clamp(a*a*a*.55+k*k*k*k*.45,0.0,1.0))+uDunstS*pow(k,24.0)*.35; }`;

const ARTEN = ['berge', 'huegel', 'duenen', 'tafel', 'stadt', 'wald', 'vulkan'], LAGEN = 4;
let wolkenTex = null;
/** Kachelbares Rauschen im Raum: R = weiche Wolkenform, G = Blumenkohl (Abstand zu Zellkernen), B = feine Fetzen. */
function wolkenRauschen() {
  if (wolkenTex) return wolkenTex;
  const N = 48, d = new Uint8Array(N * N * N * 4), zuf = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
  const wert = (F, samen) => { const r = zuf(samen), g = new Float32Array(F * F * F).map(() => r()), out = new Float32Array(N * N * N), I = new Int32Array(N), J = new Int32Array(N), W = new Float32Array(N);
    for (let i = 0; i < N; i++) { const u = i / N * F, k = Math.floor(u), f = u - k; I[i] = k; J[i] = (k + 1) % F; W[i] = f * f * (3 - 2 * f); }
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const a = (Z, Y) => { const b = (Z * F + Y) * F; return g[b + I[x]] * (1 - W[x]) + g[b + J[x]] * W[x]; };
      const p = a(I[z], I[y]) * (1 - W[y]) + a(I[z], J[y]) * W[y], q = a(J[z], I[y]) * (1 - W[y]) + a(J[z], J[y]) * W[y]; out[o] = p * (1 - W[z]) + q * W[z]; } return out; };
  const zellen = (F, samen) => { const r = zuf(samen), P = new Float32Array(F * F * F * 3).map(() => r()), out = new Float32Array(N * N * N), s = F / N;
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const X = x * s, Y = y * s, Z = z * s, cx = X | 0, cy = Y | 0, cz = Z | 0; let m = 9;
      for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = ((((cz + c + F) % F) * F + (cy + b + F) % F) * F + (cx + a + F) % F) * 3, dx = cx + a + P[k] - X, dy = cy + b + P[k + 1] - Y, dz = cz + c + P[k + 2] - Z, l = dx * dx + dy * dy + dz * dz; if (l < m) m = l; }
      out[o] = 1 - Math.min(1, Math.sqrt(m)); } return out; };
  const a = wert(4, 11), b = wert(8, 12), c = wert(16, 13), e = zellen(4, 21), f = zellen(8, 22), g = zellen(16, 23);
  for (let i = 0; i < a.length; i++) { const w = e[i] * 0.6 + f[i] * 0.28 + g[i] * 0.12; d[i * 4] = (a[i] * 0.55 + b[i] * 0.3 + c[i] * 0.15) * 255; d[i * 4 + 1] = w * 255; d[i * 4 + 2] = (f[i] * 0.6 + g[i] * 0.4) * 255; d[i * 4 + 3] = 255; }
  const t = wolkenTex = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// Raumrauschen immer mit textureLod: Abfragen mit Ableitung in Schleifen übersetzt Windows (D3D) minutenlang.
// Rundbild: x = Himmelsrichtung, y = Wurzel der Höhe über dem Horizont (dort liegt die Landschaft, dort braucht es die Bildpunkte)
const RUNDBILD = `
precision highp sampler3D; varying vec2 vUv; uniform sampler3D uRausch; uniform vec3 uSonne,uZenit,uMitte,uLicht,uWolkeL,uWolkeS; uniform vec4 uWolken; uniform float uSamen,uBreite; ${DUNST_GLSL}
uniform vec4 uLageA[${LAGEN}],uLageB[${LAGEN}]; uniform vec3 uLageF[${LAGEN}]; uniform int uLagen;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+11.7; a*=.5; } return s; }
// ---------- Wolken ----------
const float UNTEN=1.25, OBEN=3.1, ERDE=900.0; // Kilometer; die Erde ist stärker gekrümmt als in echt, damit die Wolken in der Ferne zum Horizont sinken
float decke(vec2 p){ return textureLod(uRausch,vec3(p*.024+uSamen*.137,.31),0.).r*.5+textureLod(uRausch,vec3(p*.083-uSamen*.071,.77),0.).r*.5; }
float dichte(vec3 p, float h, bool fein){
  float m=decke(p.xz), c=smoothstep(1.0-uWolken.x-.10,1.0-uWolken.x+.22,m*1.55-.27); if(c<=.01) return 0.;
  float turm=mix(.35,1.0,c), prof=smoothstep(0.,.10,h)*smoothstep(turm,turm*.45,h); vec4 t=textureLod(uRausch,p*vec3(.31,.34,.31)+uSamen*.31,0.);
  float d=c*prof*(.45+t.r*.75)-(1.-t.g)*.62; if(fein&&d>-.1){ vec4 u=textureLod(uRausch,p*1.21+.4,0.); d-=(1.-u.g)*.20+(1.-u.b)*.11; }
  return max(d,0.)*uWolken.y*15.; }
float hoehe(vec3 p){ return (length(p+vec3(0.,ERDE,0.))-ERDE-UNTEN)/(OBEN-UNTEN); }
float kugel(vec3 r, float R){ float b=r.y*ERDE; return -b+sqrt(max(b*b+R*R-ERDE*ERDE,0.)); }
vec4 wolken(vec3 r, float wurf){ // Licht (vormultipliziert), a = Durchsicht
  float t0=kugel(r,ERDE+UNTEN), t1=kugel(r,ERDE+OBEN), T=1., sicht=smoothstep(70.,14.,t0); if(sicht<=0.) return vec4(0.,0.,0.,1.);
  const int N=44; float dt=(min(t1,t0+16.)-t0)/float(N), t=t0+dt*wurf, mu=dot(r,uSonne); vec3 L=vec3(0.);
  float ph=mix(.55*(1.-.49)/pow(1.49-1.4*mu,1.5),.62*(1.-.04)/pow(1.04+.4*mu,1.5),.6)+.12;
  for(int i=0;i<N;i++,t+=dt){ vec3 p=r*t; float h=hoehe(p), d=dichte(p,h,true); if(d<=.001) continue;
    float od=0.; for(int k=1;k<=5;k++){ float s=.05*float(k*k); vec3 q=p+uSonne*s; od+=dichte(q,hoehe(q),k<3)*.05*float(2*k-1); }
    float a=1.-exp(-d*dt), sonne=exp(-od*1.5)*.72+exp(-od*.32)*.28, puder=1.-.55*exp(-d*.9)*(1.-max(mu,0.));
    vec3 c=uWolkeL*sonne*puder*ph*1.5+mix(uWolkeS*.62,uWolkeS,smoothstep(0.,.9,h)); L+=T*a*c; T*=1.-a; if(T<.01) break; }
  vec3 fern=dunstFarbe(r,uSonne); float w=1.-sicht*.92; L=mix(L,fern*(1.-T),w*w); return vec4(L*sicht,mix(1.,T,sicht)); }
// ---------- Landschaft am Horizont ----------
float kante(int art, float a, float s, out float zell){ float x=a*57.2958; zell=0.; // Höhe 0..1
  if(art==0){ float v=0.,g=1.,u=x*.055+s*7.1,z=0.; for(int i=0;i<6;i++){ float n=1.-abs(n2(vec2(u,s+float(i)*3.7))*2.-1.); v+=g*n*n; z+=g; u*=2.07; g*=.48; } return pow(v/z,1.5)*1.25*(.55+.45*n2(vec2(x*.028+s,4.))); }
  if(art==1) return .35+.5*fb(vec2(x*.045+s*5.3,s))+.35*n2(vec2(x*.018+s*3.,9.))-.18+.035*n2(vec2(x*3.1,s));
  if(art==2) return .30+.55*n2(vec2(x*.06+s*3.3,2.))+.2*abs(sin(x*.13+s+2.*n2(vec2(x*.05,s))));
  if(art==3){ float n=fb(vec2(x*.055+s*4.7,s)), k=smoothstep(.47,.50,n)*.55+smoothstep(.56,.575,n)*.45; return .10+.14*n2(vec2(x*.2,s))+k*(.72+.05*n2(vec2(x*1.7,3.))); }
  if(art==4){ float g4=floor(x*.25), b=.9+1.1*h11(g4+s*17.), i=floor(x/b), q=h11(i+s*31.+g4*7.); zell=q; float gr=n2(vec2(x*.035+s*2.3,5.)); return .16+.28*q*(.5+gr)+step(.70,h11(i*3.1+s+g4))*gr*gr*.85; }
  if(art==5) return .52+.30*n2(vec2(x*.35+s*3.,1.))+.20*n2(vec2(x*2.3,s))+.12*n2(vec2(x*7.,s));
  return 0.; }
vec4 lage(int k, float az, float el, vec3 r){ vec4 A=uLageA[k],B=uLageB[k]; int art=int(A.x+.5); float fein=6.28318/uBreite, zell, z2, e=el*57.2958/A.y; float rand=1.; // B = [Dunst, Schnee, Mitte, halbe Breite]
  float da=az-B.z; da-=6.28318*floor(da/6.28318+.5); if(B.w<3.14) rand=smoothstep(B.w,B.w*.62,abs(da));
  float hk,hl,sicht=1.; vec3 c=uLageF[k], N;
  if(art==6){ float u=abs(da)/B.w; hk=max(0.,1.-smoothstep(0.,1.,pow(u,.62)))*1.02; hk=min(hk,.955+.02*n2(vec2(da*90.,1.))); hl=hk; float seite=dot(normalize(vec2(cos(az+sign(da)*1.2),sin(az+sign(da)*1.2))),normalize(uSonne.xz)); c*=.62+.38*smoothstep(-.6,.6,seite); float sch=smoothstep(.50,.62,e+(fb(vec2(da*46.,e*2.4))-.5)*.5); c=mix(c,vec3(.86,.89,.95)*(.62+.38*smoothstep(-.6,.6,seite)),sch*B.y); }
  else { hk=kante(art,az,A.z,zell)*rand; float d=art==4?fein:.0035; hl=kante(art,az+d,A.z,z2)*rand; float steil=clamp((hl-hk)*A.y/57.2958/d,-2.5,2.5);
    if(A.w>.5){ for(int i=0;i<3;i++){ float pa=az-(4.55+float(i)*.115), ph=(i==1?1.55:i==0?1.25:.8); float pk=ph*max(0.,1.-abs(pa)/(.075*ph)); if(pk>hk){ hk=pk; steil=-sign(pa)*1.6; } } }
    vec2 ta=vec2(-sin(az),cos(az)), zu=-vec2(cos(az),sin(az)); float innen=art<=1||art==3?(n2(vec2(az*160.+e*6.,e*9.+A.z))-.5)*1.3+(n2(vec2(az*430.-e*9.,e*22.))-.5)*.8:0.;
    N=normalize(vec3(ta.x*-(steil+innen)+zu.x*.6,.75,ta.y*-(steil+innen)+zu.y*.6)); float l=max(dot(N,uSonne),0.); c*=.42+.95*l; 
    if(art==3) c*=.80+.30*n2(vec2(az*4.,e*26.)); if(art==1||art==5) c*=.75+.5*n2(vec2(az*700.,e*30.)); if(art==4){ c*=.72+.5*zell; vec2 w=vec2(az*57.2958/.11,el*57.2958/.10); c*=1.-.22*step(.45,fract(w.x))*step(.4,fract(w.y)); }
    if(B.y>0.) c=mix(c,vec3(.84,.88,.95)*(.40+.75*l),B.y*smoothstep(.36,.60,e+(fb(vec2(az*70.,e*5.))-.5)*.55)); }
  float px=57.2958/A.y*fein*.9; float a=smoothstep(-px,px,hk-e)*step(.001,hk); 
  float du=clamp(B.x+(1.-B.x)*.72*exp(-max(e,0.)*6.),0.,1.); return vec4(mix(c*uLicht,dunstFarbe(r,uSonne),du),a); }
void main(){
  float az=(vUv.x-.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 r=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)); float mu=max(dot(r,uSonne),0.);
  vec3 dst=dunstFarbe(r,uSonne), c=mix(uMitte,uZenit,1.-exp(-r.y*2.4)); c=mix(c,dst,exp(-r.y*7.5)*.92);
  c+=uDunstS*(pow(mu,5.)*.16+pow(mu,40.)*.35+pow(mu,420.)*1.3);
  // Federwolken weit oben, vom Wind gekämmt
  if(uWolken.z>0.){ vec2 q=r.xz/(r.y+.13)*vec2(.55,1.45); q+=vec2(n2(q*.7+uSamen),n2(q*.7+5.))*.8; float f=fb(q*1.15+uSamen*3.1), s=fb(q*vec2(1.7,5.5)+f*2.); float z=smoothstep(1.02-uWolken.z*.62,1.25-uWolken.z*.45,f+s*.45)*smoothstep(.03,.22,r.y); c=mix(c,uWolkeL*(.92+.5*pow(mu,6.)),z*.55); }
  vec4 w=wolken(r,h21(gl_FragCoord.xy)); c=c*w.a+w.rgb;
  if(el<.35) for(int k=0;k<uLagen;k++){ vec4 l=lage(k,az,el,r); c=mix(c,l.rgb,l.a); }
  gl_FragColor=vec4(min(c,vec3(30.)),1.);
}`;

export function createHimmel() {
  const U = { ...LICHT, uSonne: { value: SONNE }, tRund: { value: null }, uNeutral: { value: 0.1 }, uHoch: { value: 0 }, uGrund: farbe(), showSunDisc: { value: 1 }, time: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: U,
    vertexShader: 'varying vec3 vR; void main(){ vR=(modelMatrix*vec4(position,1.0)).xyz-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z=gl_Position.w; }',
    fragmentShader: `varying vec3 vR; uniform sampler2D tRund; uniform vec3 uSonne,uSonneF,uGrund; uniform float uNeutral,uHoch,showSunDisc; ${DUNST_GLSL}
    void main(){ vec3 r=normalize(vR); float el=asin(clamp(r.y,-1.,1.)), mu=dot(r,uSonne);
      vec3 c=textureLod(tRund,vec2(atan(r.z,r.x)/6.2831853+.5,sqrt(max(el,0.)/1.5707963)),0.).rgb, d=dunstFarbe(r,uSonne);
      c+=uSonneF*180.*smoothstep(.99994,.99998,mu)*showSunDisc*smoothstep(2.6,1.2,dot(c,vec3(.333))/max(dot(uDunstS,vec3(.333)),.01));
      if(r.y<0.){ c=mix(d,uGrund,smoothstep(0.,-.12,r.y)*(1.-uHoch)); c=mix(c,mix(d*vec3(1.1,1.14,1.18),vec3(.26,.31,.36),smoothstep(0.,-.13,r.y)),uHoch); } // uHoch: hoch über dem Meer endet die See im Dunst statt an dunklem Boden
      // uNeutral: für die Umgebungskarte teils entfärbt, sonst werden Schatten und Metall zu blau
      gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722)))*vec3(1.045,1.,.93),uNeutral),1.); }` });
  const s = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); s.scale.setScalar(3200); s.frustumCulled = false;
  const R = { uRausch: { value: null }, uSonne: { value: SONNE }, uZenit: farbe(), uMitte: farbe(), uLicht: farbe(), uWolkeL: farbe(), uWolkeS: farbe(), uDunstF: LICHT.uDunstF, uDunstS: LICHT.uDunstS, uWolken: { value: new THREE.Vector4() }, uSamen: { value: 0 }, uBreite: { value: 2048 }, uLagen: { value: 0 },
    uLageA: { value: Array.from({ length: LAGEN }, () => new THREE.Vector4()) }, uLageB: { value: Array.from({ length: LAGEN }, () => new THREE.Vector4()) }, uLageF: { value: Array.from({ length: LAGEN }, () => new THREE.Color()) } };
  let ziel = null, quad = null, alt = true, st = stimmung('insel');
  /** Stimmung einer Karte übernehmen. Das Rundbild entsteht beim nächsten `malen`. */
  s.setze = (neu) => {
    st = neu; SONNE.set(...sonnenRichtung(st.sonne)); const [z, m, h, g] = st.himmel, k = st.hell;
    R.uZenit.value.set(z).multiplyScalar(k * 0.95); R.uMitte.value.set(m).multiplyScalar(k); LICHT.uDunstF.value.set(h).multiplyScalar(k * 0.86); LICHT.uDunstS.value.set(g).multiplyScalar(k * 1.02);
    LICHT.uSonneF.value.set(st.licht[0]).multiplyScalar(st.licht[1] * 0.29); LICHT.uHimmelF.value.set(m).lerp(new THREE.Color(h), 0.5).multiplyScalar(k * 0.95);
    R.uLicht.value.set(st.licht[0]).multiplyScalar(1.5); R.uWolkeL.value.set(st.wolken.ton[0]).multiplyScalar(1.45 * k); R.uWolkeS.value.set(st.wolken.ton[1]).multiplyScalar(1.2 * k);
    R.uWolken.value.set(st.wolken.menge, st.wolken.dicht, st.wolken.schleier, 0); R.uSamen.value = st.wolken.samen; U.uGrund.value.set(st.umland || '#2c3230').multiplyScalar(0.45);
    const L = st.ferne.slice(0, LAGEN); R.uLagen.value = L.length;
    L.forEach((l, i) => { const von = (l.von ?? 0) * Math.PI / 180, bis = (l.bis ?? 360) * Math.PI / 180; R.uLageA.value[i].set(ARTEN.indexOf(l.art), l.hoch, l.samen ?? 1, l.pyramiden ? 1 : 0); R.uLageB.value[i].set(l.dunst, l.schnee || 0, (von + bis) / 2, l.bis == null ? 9 : (bis - von) / 2); R.uLageF.value[i].set(l.farbe); });
    alt = true;
  };
  /** Rundbild zeichnen, falls sich Karte oder Größe geändert haben. In Streifen: Ein einzelner langer Auftrag könnte schwache Grafikkarten abbrechen lassen. */
  s.malen = (renderer, breite) => {
    if (!alt && ziel?.width >= breite) return false; // kleiner wird es erst mit der nächsten Karte, sonst ruckelt es, wenn die Automatik herunterschaltet
    if (ziel?.width !== breite) { ziel?.dispose(); ziel = new THREE.WebGLRenderTarget(breite, breite / 4, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
    quad ||= new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: RUNDBILD, uniforms: R, depthTest: false, depthWrite: false, toneMapped: false }));
    R.uRausch.value = wolkenRauschen(); R.uBreite.value = breite; const vorher = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; ziel.scissorTest = true;
    for (let i = 0, n = 8; i < n; i++) { ziel.scissor.set(i * breite / n, 0, breite / n, breite / 4); renderer.setRenderTarget(ziel); quad.render(renderer); }
    ziel.scissorTest = false; renderer.autoClear = auto; renderer.setRenderTarget(vorher); U.tRund.value = ziel.texture; alt = false; return true;
  };
  s.setze(st); return s;
}
