// Zeichenweg des Spiels: HDR-Bild mit Kantenglättung → Nebel, Umgebungsverdeckung, Bloom,
// automatische Belichtung, Filmkurve, Farbstimmung und leichtes Kamerarauschen. Dazu Umgebungskarte für Spiegelungen
// und Sonne mit zwei Schattenkaskaden. Einzige Stelle, an der das Spiel gezeichnet wird: grafik.render(dt).
import { sichtbarFuer, vertreter } from './vorzeichnen.js';
import { messung } from '../game/messung.js';
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ssrUniforms } from './spiegelung.js';
import { SONNE, LICHT, DUNST_GLSL } from './himmel.js';
import { stimmung } from './stimmung.js';
import { createLuft } from './luft.js';
import { createGas, GAS_GLSL } from './gas.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { STUFEN, STANDARD, eigeneStufe, persoenlich, pruefeWert, farbMatrix, lies, merke } from './grafikWerte.js';

// Weiche Schattenkante ohne Zufallsmuster: 9 gewichtete Abfragen (5×5-Filter) statt der gedrehten Scheibe von three,
// deren Rauschen als Punktraster auf Waffe und Holz lag. Muss vor dem ersten Übersetzen der Materialien stehen.
{
  const K = 'shadowmap_pars_fragment', alt = THREE.ShaderChunk[K], a = alt.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), e = alt.indexOf(') * 0.2;', a);
  if (a > 0 && e > 0) THREE.ShaderChunk[K] = alt.slice(0, a) + `
    vec2 suv=shadowCoord.xy*shadowMapSize, sb=floor(suv+.5), st=suv+.5-sb; sb=(sb-.5)/shadowMapSize; vec2 sp=1.0/shadowMapSize;
    vec2 g0=4.0-3.0*st, g2=1.0+3.0*st, o0=((3.0-2.0*st)/g0-2.0)*sp, o1=((3.0+st)/7.0)*sp, o2=(st/g2+2.0)*sp;
    #define SN(x,y) texture(shadowMap,vec3(sb+vec2(x,y),shadowCoord.z))
    shadow=(g0.x*g0.y*SN(o0.x,o0.y)+7.0*g0.y*SN(o1.x,o0.y)+g2.x*g0.y*SN(o2.x,o0.y)+g0.x*7.0*SN(o0.x,o1.y)+49.0*SN(o1.x,o1.y)+g2.x*7.0*SN(o2.x,o1.y)+g0.x*g2.y*SN(o0.x,o2.y)+7.0*g2.y*SN(o1.x,o2.y)+g2.x*g2.y*SN(o2.x,o2.y))/144.0;
    #undef SN
    ` + alt.slice(e + 8);
}

export { STUFEN };
const SPEICHER = 'ww-grafik', SPEICHER_EIGEN = 'ww-grafik-eigen', SPEICHER_BILD = 'ww-bild', PUNKTE_MAX = 16e6; // mehr Bildpunkte sprengen den Grafikspeicher (4K mit 125 % = 13 Mio.)
export function geladeneStufe() { try { const s = localStorage.getItem(SPEICHER); return STUFEN[s] || s === 'eigene' ? s : 'auto'; } catch (e) { return 'auto'; } }
/** Ebene für Dinge, die in der Umgebungskarte auftauchen (Gelände, Häuser, Himmel, Wasser). */
export const EBENE_UMGEBUNG = 1;

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const NEBEL = `
uniform mat4 uInvP; uniform mat4 uInvV; uniform vec3 uAuge; uniform vec3 uSonne; uniform float uDunst; ${DUNST_GLSL}
vec3 blick(vec2 uv,float d){ vec4 p=uInvP*vec4(uv*2.0-1.0,d*2.0-1.0,1.0); return p.xyz/p.w; }
vec3 nebel(vec3 c, vec3 vp){
  vec3 w=(uInvV*vec4(vp,1.0)).xyz-uAuge; float l=length(w); vec3 r=w/l; float k=.012, y=clamp(r.y*l*k,-30.0,30.0);
  float saeule=abs(y)<1e-3?1.0:(1.0-exp(-y))/y; float od=l*uDunst*exp(-max(uAuge.y,0.0)*k)*saeule;
  float f=1.0-exp(-od-l*uDunst*.12); return mix(c,dunstFarbe(r,uSonne),min(f,.97));
}`;
const pass = (frag, uniforms, defines = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false }));
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export function createGrafik(renderer, scene, camera, himmel) {
  let wahl = geladeneStufe(), stufe = wahl === 'auto' ? 'hoch' : wahl, eigen = lies(SPEICHER_EIGEN) && eigeneStufe(lies(SPEICHER_EIGEN));
  const bildwerte = persoenlich(lies(SPEICHER_BILD)); // Geschmackssache: Bildfarben, Kamera, Bildrate (grafikWerte.js)
  const holeStufe = () => stufe === 'eigene' ? eigen ||= eigeneStufe() : STUFEN[stufe]; let Q = holeStufe();
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = typeof location !== 'undefined' && /[?&](shot|test)=/.test(location.search); // Fehlerabfrage hält jedes Übersetzen an
  const sonne = new SunLight(0xffe8cf, 5.6); sonne.position.copy(SONNE); sonne.castShadow = true;
  sonne.shadow.bias = -0.00012; sonne.shadow.normalBias = 0.045; sonne.shadow.radius = 3; scene.add(sonne);
  // Schattenkaskaden unabhängig vom Sichtfeld: es ändert sich beim Sprinten und Zielen, sonst flimmern die Kanten
  const schattenCam = new THREE.PerspectiveCamera(), kaskaden = sonne.shadow.updateMatrices.bind(sonne.shadow);
  sonne.shadow.updateMatrices = (licht, cam) => {
    if (!cam?.isPerspectiveCamera) return kaskaden(licht, cam);
    const fov = schattenFov(cam), s = schattenCam; if (s.fov !== fov || s.aspect !== cam.aspect) { s.fov = fov; s.aspect = cam.aspect; s.near = 0.5; s.far = cam.far; s.updateProjectionMatrix(); }
    s.matrixWorld.copy(cam.matrixWorld); s.matrixWorldInverse.copy(cam.matrixWorldInverse);
    einBild = false; // three fragt die Zahl vor diesem Aufruf für die Schattenkarte ab, danach für die Beleuchtung: die braucht immer beide
    const fern = sonne.shadow.getMatrix(1); if (nurNah) fernAlt.copy(fern); // ohne neues Schattenbild gilt auch die alte Lage
    kaskaden(licht, s); if (nurNah) fern.copy(fernAlt);
  };
  // Die ferne Kaskade (der Großteil aller Schatten-Zeichenaufrufe) wird nur jedes zweite Bild erneuert: Dort bewegt sich
  // in einem Bild nichts Sichtbares. Springt, dreht oder zoomt die Kamera, sofort wieder, sonst fehlte am Rand der Schatten.
  let nurNah = false, einBild = false; const fernAlt = new THREE.Matrix4(), fernOrt = new THREE.Vector3(), fernDrehung = new THREE.Quaternion(); let fernFov = 0, fernKarte = null;
  const schattenFov = (cam) => Math.min(120, Math.ceil(cam.fov / cam.zoom / 20) * 20);
  sonne.shadow.getViewportCount = () => einBild ? 1 : 2;
  function schattenPlanen(cam, alles) {
    const karte = sonne.shadow.map;
    nurNah = Q.schattenTakt > 1 && !alles && !nurNah && !!karte && karte === fernKarte && !renderer.shadowMap.needsUpdate && schattenFov(cam) === fernFov && cam.position.distanceToSquared(fernOrt) < 4 && cam.quaternion.angleTo(fernDrehung) < 0.12;
    einBild = nurNah;
    if (!nurNah) { fernKarte = karte; fernFov = schattenFov(cam); fernOrt.copy(cam.position); fernDrehung.copy(cam.quaternion); }
    if (karte) { karte.scissorTest = nurNah; karte.scissor.set(0, 0, karte.width / 2, karte.height); } // nur die nahe Hälfte löschen
  }
  // Kleinteile (Griffe, Latten, Töpfe) werfen in der fernen Kaskade keinen sichtbaren Schatten: weglassen spart tausende Aufrufe
  [0.05, 0.55].forEach((klein, i) => { const f = sonne.shadow.getFrustum(i), pruefen = THREE.Frustum.prototype.intersectsObject;
    f.intersectsObject = (o) => { if (!o.isInstancedMesh && !o.isSkinnedMesh) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = o.matrixWorld.elements; if (g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2]) < klein) return false; } return pruefen.call(f, o); }; });
  const fuell = new THREE.HemisphereLight(0xe6e2da, 0x6a5f4c, 0.32); scene.add(fuell);
  for (const o of [sonne, fuell, himmel]) o.layers.enable(EBENE_UMGEBUNG); // sonst bliebe die Umgebungskarte schwarz (kein Himmel, kein Licht)

  let st = stimmung('insel'); const luft = createLuft(scene); // treibende Blätter, Staub, Schnee

  // gemeinsame Uniforms (Objekte werden geteilt)
  const G = { tC: { value: null }, tD: { value: null }, tH: { value: null }, tAO: { value: null }, tB: { value: null }, tE: { value: null }, tW: { value: null },
    uInvP: { value: new THREE.Matrix4() }, uInvV: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uAuge: { value: new THREE.Vector3() }, uSonne: { value: SONNE }, uDunstF: LICHT.uDunstF, uDunstS: LICHT.uDunstS, uSonneF: LICHT.uSonneF,
    // Bildton der Karte (stimmung.js)
    uTonS: { value: new THREE.Vector3(1, 1, 1) }, uTonL: { value: new THREE.Vector3(1, 1, 1) }, uTon: { value: new THREE.Vector2(0.95, 0.2) },
    uDunst: { value: 0.00105 }, uPx: { value: new THREE.Vector2() }, uZeit: { value: 0 }, uDt: { value: 0.016 }, uSonneUv: { value: new THREE.Vector3() }, tGas: { value: null }, uImGas: { value: 0 }, uSprung: { value: 1 }, uZiel: { value: 0 }, uUnter: { value: 0 },
    // Bildwerte aus dem Menü, 1 bzw. 0 = unverändert
    uHell: { value: 1 }, uDunkel: { value: 0 }, uKontrast: { value: 1 }, uSatt: { value: 1 }, uTemp: { value: 0 }, uScharf: { value: 1 }, uBloom: { value: 1 }, uKorn: { value: 1 }, uRand: { value: 1 }, uSaum: { value: 1 }, uFarbe: { value: new THREE.Matrix3() }, uRoh: { value: 0 }, tFertig: { value: null } };
  const kopie = pass(`uniform sampler2D tC,tD; ${NEBEL}
    void main(){ float d=textureLod(tD,vUv,0.0).r; vec3 c=min(textureLod(tC,vUv,0.0).rgb,vec3(60.0)); if(d>=1.0){ gl_FragColor=vec4(c,5000.0); return; } vec3 v=blick(vUv,d); gl_FragColor=vec4(v.z<-1.2?nebel(c,v):c,-v.z); }`, G);
  const ao = pass(`uniform sampler2D tH; uniform mat4 uP; uniform vec2 uPx; ${NEBEL}
    vec3 ort(vec2 uv){ float z=textureLod(tH,uv,0.0).a; vec2 n=uv*2.0-1.0; return vec3((n.x+uP[2][0])/uP[0][0]*z,(n.y+uP[2][1])/uP[1][1]*z,-z); }
    void main(){ vec3 p=ort(vUv); if(-p.z>400.0){ gl_FragColor=vec4(1.0); return; }
      vec3 a=ort(vUv+vec2(uPx.x,0.0))-p,b=p-ort(vUv-vec2(uPx.x,0.0)),c=ort(vUv+vec2(0.0,uPx.y))-p,d=p-ort(vUv-vec2(0.0,uPx.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=clamp(-p.z*.09,.05,1.5), rs=R*uP[1][1]/-p.z*.5, s=0.0; ivec2 m4=ivec2(gl_FragCoord.xy)&3; float w=(float((m4.x*4+m4.y*5)&15)+.5)*.3927; // Muster wiederholt sich alle 4 Punkte und verschwindet im Weichzeichner
      for(int i=0;i<AO_N;i++){ float k=(float(i)+.5)/float(AO_N), t=w+float(i)*2.4; vec3 q=ort(vUv+vec2(cos(t)*uPx.x/uPx.y,sin(t))*rs*sqrt(k))-p; float l=length(q); s+=max(dot(q,n)/max(l,1e-3)-.12,0.0)*smoothstep(R*1.6,R*.3,l); }
      gl_FragColor=vec4(pow(clamp(1.0-s*2.1/float(AO_N),0.0,1.0),1.2)); }`, G, { AO_N: 10 });
  const weich = pass(`uniform sampler2D tW,tH; uniform vec2 uPx; void main(){ float z=textureLod(tH,vUv,0.0).a,s=0.0,g=0.0; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*uPx; float w=1.0/(.02+abs(textureLod(tH,u,0.0).a-z)/z); s+=textureLod(tW,u,0.0).r*w; g+=w; } gl_FragColor=vec4(s/g); }`, G);
  // Giftgas der Zone (gas.js), danach geglättet ohne über Tiefenkanten zu laufen
  const giftgas = createGas(), gas = pass(NEBEL + GAS_GLSL, { ...G, ...giftgas.uniforms }, { GAS_N: 24 });
  const gasWeich = pass(`uniform sampler2D tW,tH; uniform vec2 uPx; void main(){ float z=textureLod(tH,vUv,0.).a,g=0.; vec4 s=vec4(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*uPx; float w=1./(.03+abs(textureLod(tH,u,0.).a-z)/z); s+=textureLod(tW,u,0.)*w; g+=w; } gl_FragColor=s/g; }`, G);
  const ab = pass(`uniform sampler2D tW; uniform vec2 uPx; uniform float uZiel;
    void main(){ vec2 h=uPx; vec3 c=textureLod(tW,vUv+h*vec2(-1.,-1.),0.).rgb+textureLod(tW,vUv+h*vec2(1.,-1.),0.).rgb+textureLod(tW,vUv+h*vec2(-1.,1.),0.).rgb+textureLod(tW,vUv+h,0.).rgb; c=c*.125+textureLod(tW,vUv,0.).rgb*.5;
      if(uZiel>.5){ float l=max(c.r,max(c.g,c.b)); c*=1.0/(1.0+l*.06); } gl_FragColor=vec4(c,1.0); }`, G);
  const auf = pass(`uniform sampler2D tW; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=textureLod(tW,vUv+vec2(x,y)*uPx,0.).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(c/16.*.72,1.0); }`, G);
  auf.material.blending = THREE.CustomBlending; auf.material.blendSrc = auf.material.blendDst = THREE.OneFactor; auf.material.transparent = true;
  // Belichtung folgt dem Bild nur wenig und langsam: Wer aus einem Haus tritt, soll draußen dasselbe Licht sehen wie durch die Tür. Räume sind über ihr Material hell genug (detail.js, vZus.x).
  const mess = pass(`uniform sampler2D tW,tE; uniform float uDt,uSprung; void main(){ float s=0.,g=0.; for(int y=0;y<8;y++)for(int x=0;x<12;x++){ vec2 u=(vec2(x,y)+.5)/vec2(12.,8.); float w=1.-.7*length(u-.5); s+=log(max(dot(textureLod(tW,u,0.).rgb,vec3(.21,.72,.07)),.004))*w; g+=w; }
      float z=clamp(.74*pow(.30/exp(s/g)/.74,.3),.5,1.05); float a=textureLod(tE,vec2(.5),0.).r; gl_FragColor=vec4(uSprung>.5?z:mix(a,z,1.-exp(-uDt*.8)),0.,0.,1.); }`, G);
  const ende = pass(`uniform sampler2D tC,tD,tH,tAO,tB,tE,tGas; uniform float uImGas; uniform vec3 uSonneUv; uniform float uZeit,uZiel,uUnter,uHell,uDunkel,uKontrast,uSatt,uTemp,uScharf,uBloom,uKorn,uRand,uSaum,uRoh; uniform mat3 uFarbe; uniform vec2 uPx; uniform vec3 uTonS,uTonL,uSonneF; uniform vec2 uTon; ${NEBEL}
    vec3 film(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
      return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
    float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 hol(vec2 uv){ return textureLod(tC,uv,0.).rgb; }
    vec4 giftBei(float z){ vec2 gs=vec2(textureSize(tGas,0)),gp=vUv*gs-.5,gf=fract(gp); ivec2 gi=ivec2(floor(gp)); float gw=0.; vec4 s=vec4(0.);
      for(int i=0;i<4;i++){ ivec2 e=ivec2(i&1,i>>1),q=clamp(gi+e,ivec2(0),ivec2(gs)-1); float w=(e.x==1?gf.x:1.-gf.x)*(e.y==1?gf.y:1.-gf.y)/(.02+abs(texelFetch(tH,q,0).a-z)/z)+1e-5; s+=texelFetch(tGas,q,0)*w; gw+=w; } return s/gw; }
    void main(){ vec2 m=vUv-.5; float r2=dot(m,m); float d=textureLod(tD,vUv,0.).r; vec3 v=blick(vUv,d); vec3 c;
      vec2 ca=m*r2*.006*uSaum; c=vec3(hol(vUv+ca).r,hol(vUv).g,hol(vUv-ca).b);
      if(uZiel>.01 && -v.z<.42){ float s=smoothstep(.42,.16,-v.z)*uZiel*7.; vec3 k=c; for(int i=0;i<8;i++){ float t=float(i)*2.4; k+=hol(vUv+vec2(cos(t),sin(t))*uPx*s*sqrt(float(i+1)*.125)); } c=k/9.; }
      // leichtes Nachschärfen
      vec3 nb=(hol(vUv+vec2(uPx.x,0.))+hol(vUv-vec2(uPx.x,0.))+hol(vUv+vec2(0.,uPx.y))+hol(vUv-vec2(0.,uPx.y)))*.25; c=max(c+clamp(c-nb,-.12*c,.12*c)*.4*uScharf,0.);
      if(d<1.){ c*=mix(1.,textureLod(tAO,vUv,0.).r,smoothstep(300.,60.,-v.z)*.85); if(v.z<-1.2) c=nebel(c,v); }
      // Giftgas: vier Nachbarn aus dem halben Bild, nach Tiefe gewichtet (sonst Säume an Hauskanten)
      // Kantenpunkte sind durch die Kantenglättung aus Vorder- und Hintergrund gemischt: wieder trennen und jeden Teil mit seinem Gas belegen, sonst leuchten Dachkanten
      vec4 gift=vec4(0.,0.,0.,1.); if(uImGas>=0.){ float zn=d<1.?-v.z:5000.,zf=zn; vec2 fern=vec2(0.); for(int i=0;i<4;i++){ vec2 u=vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*uPx; float e=textureLod(tD,vUv+u,0.).r,z=e<1.?-blick(vUv+u,e).z:5000.; if(z>zf){ zf=z; fern=u; } }
        gift=giftBei(zn); vec3 davor=c*gift.a+gift.rgb;
        if(zf>zn*1.25+1.){ vec3 cf=hol(vUv+fern),cn=hol(vUv-fern),q=cf-cn; float k=clamp(dot(hol(vUv)-cn,q)/max(dot(q,q),1e-4),0.,1.); vec4 gf=giftBei(zf); davor=mix(cn*gift.a+gift.rgb,cf*gf.a+gf.rgb,k); }
        c=davor; }
      if(uUnter>.5) c=mix(c*vec3(.35,.62,.62),vec3(.02,.09,.1),1.-exp(v.z*.16));
      // Lichtschein der Sonne durch Lücken
      if(uSonneUv.z>0.){ vec2 u=vUv,s=(uSonneUv.xy-vUv)/14.; float a=0.; for(int i=0;i<14;i++){ u+=s*(.7+.6*h1(gl_FragCoord.xy)); a+=step(2000.,textureLod(tH,clamp(u,0.,1.),0.).a); } c+=uSonneF*.52*a/14.*uSonneUv.z*.34*gift.a*exp(-length((uSonneUv.xy-vUv)*vec2(uPx.y/uPx.x,1.))*2.3); }
      vec3 b=textureLod(tB,vUv,0.).rgb; c=mix(c,b*gift.a+gift.rgb,.075*uBloom); if(uImGas>0.) c*=mix(vec3(1.),vec3(.62,.74,.22),uImGas*smoothstep(.06,.5,r2)*.8);
      c*=textureLod(tE,vec2(.5),0.).r*1.72*uHell; c*=1.-r2*.62*uRand;
      c=film(c); float l=dot(c,vec3(.2126,.7152,.0722)); float gruen=smoothstep(.0,.22,min(c.r,c.g)-c.b)*step(c.r*.86,c.g)*gift.a; c=mix(vec3(l),c,uTon.x-.24*gruen)*(1.-.14*gruen); // Laub gedämpft, damit es neben Stein und Haut nicht giftig wirkt
      c*=mix(uTonS,uTonL,smoothstep(.04,.62,l)); c=mix(c,c*c*(3.-2.*c),uTon.y); // Schatten und Lichter im Ton der Karte
      c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSatt),0.)*(1.+uTemp*vec3(.14,.01,-.16)); c=clamp(uFarbe*c,0.,1.);
      c*=1.+uDunkel*1.5*exp(-8.*dot(c,vec3(.2126,.7152,.0722))); c=clamp(.18*pow(c/.18,vec3(uKontrast)),0.,1.); // Kontrast um mittleres Grau
      gl_FragColor=vec4(c,1.); 
      #include <colorspace_fragment>
      if(uRoh>.5) gl_FragColor=sRGBTransferOETF(gl_FragColor); // Zwischenbild für die schnelle Kantenglättung
      // Filmkorn erst im fertigen Bild (vorher lag es im linearen Raum und wurde in dunklen Flächen zum Punktraster)
      vec2 kp=gl_FragCoord.xy+floor(fract(uZeit*7.13)*311.); gl_FragColor.rgb+=(h1(kp)+h1(kp+57.3)-1.)*.011*uKorn*(1.-uRoh);
    }`, G);
  // Schnelle Kantenglättung (FXAA) auf dem fertigen Bild, das Filmkorn kommt danach
  const glatt = pass(FXAAShader.fragmentShader.replace('varying vec2 vUv;', 'uniform float uZeit,uKorn; float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }')
    .replace('gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );', 'gl_FragColor=ApplyFXAA(tDiffuse,resolution.xy,vUv); vec2 kp=gl_FragCoord.xy+floor(fract(uZeit*7.13)*311.); gl_FragColor.rgb+=(h1(kp)+h1(kp+57.3)-1.)*.011*uKorn;'), { tDiffuse: G.tFertig, resolution: G.uPx, uZeit: G.uZeit, uKorn: G.uKorn });

  let fertig = null, bild, halb, aoA, aoB, gasA, gasB, kette = [], bel = [rt(1, 1), rt(1, 1)], breite = 0, hoehe = 0;
  // Höchste Kantenglättung, die Farb- und Tiefenbild der Szene auf dieser Grafikkarte können
  const msaaMax = (() => { try { const gl = renderer.getContext(), m = (f) => Math.max(0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES)); return Math.min(renderer.capabilities.maxSamples, m(gl.RGBA16F), m(gl.DEPTH_COMPONENT32F)); } catch (e) { return 4; } })();
  function groesse() {
    const grund = Math.min(devicePixelRatio, 2) * Q.skala, pr = Math.min(grund, Math.sqrt(PUNKTE_MAX / Math.max(1, innerWidth * innerHeight)), renderer.capabilities.maxTextureSize / Math.max(1, innerWidth, innerHeight)); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
    const v = renderer.getDrawingBufferSize(new THREE.Vector2()); breite = v.x; hoehe = v.y;
    for (const t of [fertig, bild, halb, aoA, aoB, gasA, gasB, ...kette]) t?.dispose();
    bild = rt(breite, hoehe, { depthBuffer: true, samples: Math.min(Q.msaa, msaaMax), depthTexture: new THREE.DepthTexture(breite, hoehe, THREE.FloatType) });
    halb = rt(breite / 2, hoehe / 2); aoA = rt(breite / 2, hoehe / 2, { type: THREE.UnsignedByteType }); aoB = aoA.clone(); gasA = rt(breite / 2, hoehe / 2); gasB = gasA.clone();
    fertig = Q.fxaa ? rt(breite, hoehe, { type: THREE.UnsignedByteType }) : null;
    kette = []; for (let i = 0, w = breite / 4, h = hoehe / 4; i < 6 && h > 4; i++, w /= 2, h /= 2) kette.push(rt(w, h));
    G.uSprung.value = 1;
  }
  const zeichne = (q, ziel) => { renderer.setRenderTarget(ziel); q.render(renderer); };

  // ---------- Umgebungskarte: die Welt um den Spieler für Spiegelungen und Umgebungslicht ----------
  const pmrem = new THREE.PMREMGenerator(renderer), umCam = new THREE.PerspectiveCamera(90, 1, 1.5, 5000); umCam.userData.umgebung = true; umCam.layers.set(EBENE_UMGEBUNG);
  let umBereit = false, wuerfel, umZiel = null, seite = -1; const umOrt = new THREE.Vector3(Infinity, 0, 0), umMitte = new THREE.Vector3();
  const RICHT = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  function seiteZeichnen(i) {
    const [x, y, z, a, b, c] = RICHT[i]; umCam.position.copy(umMitte); umCam.up.set(a, b, c); umCam.lookAt(umMitte.x + x, umMitte.y + y, umMitte.z + z); umCam.updateMatrixWorld();
    const auto = renderer.shadowMap.autoUpdate, hp = himmel.position.clone(), sd = himmel.material.uniforms.showSunDisc, nt = himmel.material.uniforms.uNeutral, nw = nt.value, ss = ssrUniforms.uSSR.value;
    renderer.shadowMap.autoUpdate = false; himmel.position.copy(umMitte); sd.value = 0; nt.value = st.neutral; ssrUniforms.uSSR.value = 0;
    renderer.setRenderTarget(wuerfel, i); renderer.clear(); renderer.render(scene, umCam);
    renderer.shadowMap.autoUpdate = auto; himmel.position.copy(hp); sd.value = 1; nt.value = nw; ssrUniforms.uSSR.value = ss;
  }
  // Zwei gefilterte Karten: umAlt → umNeu wird in umMisch übergeblendet, damit das Umgebungslicht nie von einem Bild zum nächsten springt
  let umAlt = null, umNeu = null, umMisch = null, blende = 1; const BLENDE = 1.4, wuerfelQuad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tA: { value: null }, tN: { value: null }, uK: { value: 0 }, uMip: { value: 0 }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() } },
    fragmentShader: 'varying vec2 vUv; uniform samplerCube tA,tN; uniform float uK,uMip; uniform vec3 uX,uY,uZ; void main(){ vec3 r=uZ+uX*(vUv.x*2.-1.)+uY*(vUv.y*2.-1.); gl_FragColor=mix(textureLod(tA,r,uMip),textureLod(tN,r,uMip),uK); }' }));
  // Achsen der Würfelseiten, wie WebGL sie ablegt: [rechts, hoch, vorn] je Seite
  const SEITEN = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
  function mischen(k) {
    const u = wuerfelQuad.material.uniforms; u.tA.value = umAlt.texture; u.tN.value = umNeu.texture; u.uK.value = k;
    for (let m = 0; m < Math.max(1, umMisch.texture.mipmaps.length); m++) for (let i = 0; i < 6; i++) { const a = SEITEN[i]; u.uMip.value = m; u.uX.value.fromArray(a, 0); u.uY.value.fromArray(a, 3); u.uZ.value.fromArray(a, 6); umMisch.viewport.set(0, 0, umMisch.width >> m, umMisch.width >> m); renderer.setRenderTarget(umMisch, i, m); wuerfelQuad.render(renderer); }
  }
  function umgebungFertig(sofort) {
    if (umNeu && umNeu.width !== Math.max(256, Q.umgebung)) {
      for (const ziel of [umAlt, umNeu, umMisch]) ziel?.dispose();
      umAlt = umNeu = umMisch = null;
    }
    const hart = sofort || !umNeu;
    if (!hart) [umAlt, umNeu] = [umNeu, umAlt];
    umNeu = pmrem.fromCubemap(wuerfel.texture, umNeu);
    // Die Endpunkte liegen bereits gefiltert vor. Nur Zwischenbilder brauchen ein Mischziel.
    blende = hart ? 1 : 0;
    scene.environment = (hart ? umNeu : umAlt).texture;
    scene.environmentIntensity = 1.65; // Schatten hell genug, dass niemand darin verschwindet
    umBereit = true;
  }
  function umgebungAnlegen() {
    if (!wuerfel || wuerfel.width !== Q.umgebung) { wuerfel?.dispose(); wuerfel = new THREE.WebGLCubeRenderTarget(Q.umgebung, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); seite = -1; umOrt.x = Infinity; }
  }
  /** Aufnahmeort wählen: draußen 7 m über dem Kopf, nie im Haus. Unter einem Dach gilt die letzte Aufnahme weiter, weit weg davon (Einstieg im Haus) wird über dem Dach aufgenommen. */
  function ortWaehlen() {
    const weit = umOrt.distanceTo(camera.position); if (weit <= (umBereit ? 14 : 0)) return;
    const dach = grafik.dachUeber?.(camera.position) ?? null; if (dach !== null && umBereit && weit < 60) return;
    umOrt.copy(camera.position); umMitte.copy(camera.position); umMitte.y = dach === null ? umMitte.y + 7 : dach + 3; seite = 0;
  }
  function umgebung(sofort, dt = 0) {
    umgebungAnlegen();
    if (blende < 1 && dt > 0) {
      blende = Math.min(1, blende + dt / BLENDE);
      if (blende === 1) scene.environment = umNeu.texture;
      else {
        if (!umMisch) {
          const t = umNeu.texture;
          umMisch = new THREE.WebGLCubeRenderTarget(umNeu.width, { type: t.type, minFilter: t.minFilter, colorSpace: t.colorSpace, generateMipmaps: false, depthBuffer: false });
          umMisch.texture.mipmaps = t.mipmaps.slice();
          umMisch.texture.isPMREMTexture = true;
        }
        mischen(blende); scene.environment = umMisch.texture;
      }
    }
    if (seite < 0 && (blende >= 1 || sofort)) ortWaehlen();
    if (seite < 0) return;
    if (sofort) { for (let i = 0; i < 6; i++) seiteZeichnen(i); umgebungFertig(true); seite = -1; return; }
    if (seite < 6) seiteZeichnen(seite++); else { umgebungFertig(); seite = -1; } // eine Seite je Bild: kein Ruckeln
  }

  const VP = new THREE.Matrix4(), _s = new THREE.Vector3();
  let gasAnteil = 0, zeit = 0, langsam = 0, gemessen = 0, bilder = 0; const horcher = [], bildHorcher = [];
  const grafik = {
    sonne, G, get stufe() { return stufe; }, get wahl() { return wahl; }, get qualitaet() { return Q; }, get eigen() { return eigen; }, bildwerte, msaaMax, get aufloesung() { return [breite, hoehe]; }, ziel: 0, unterWasser: false, imGas: false,
    /** Setzt main.js: Höhe des obersten Dachs über einem Punkt, null unter freiem Himmel. */
    dachUeber: null,
    /** Giftgas außerhalb des Kreises {x, z, r}; null = keins. */
    setGas(zone) { giftgas.setzen(zone); },
    onStufe(fn) { horcher.push(fn); fn(Q); },
    setStufe(w, merken = true) {
      if (w !== 'auto' && w !== 'eigene' && !STUFEN[w]) return; if (w === 'eigene' && !eigen) { eigen = eigeneStufe(Q); if (merken) merke(SPEICHER_EIGEN, eigen); } // beim ersten Mal: Kopie dessen, was gerade läuft
      if (merken) { wahl = w; merke(SPEICHER, w); gemessen = bilder = langsam = 0; }
      stufe = w === 'auto' ? 'hoch' : w; Q = holeStufe(); anwenden(); luft.setze(st.luft, !Q.ao); for (const f of horcher) f(Q);
    },
    /** Einen Qualitätswert ändern: Daraus wird die Stufe „Eigene“ auf der Grundlage der gerade aktiven. */
    setWert(k, v) {
      eigen = eigeneStufe({ ...Q, [k]: v }); merke(SPEICHER_EIGEN, eigen); grafik.setStufe('eigene');
    },
    /** Persönlichen Wert (Bildfarben, Kamera, Bildrate) ändern, unabhängig von der Stufe. */
    setBild(k, v) { bildwerte[k] = pruefeWert(k, v, STANDARD[k]); merke(SPEICHER_BILD, bildwerte); bildSetzen(); for (const f of bildHorcher) f(bildwerte); },
    onBild(fn) { bildHorcher.push(fn); fn(bildwerte); },
    /** Lichtstimmung einer Karte (stimmung.js): Sonne, Himmel, Dunst, Bildton. Vor `neueWelt` aufrufen. */
    setStimmung(id) {
      st = stimmung(id); himmel.setze(st); luft.setze(st.luft, !Q.ao); sonne.position.copy(SONNE); sonne.color.set(st.licht[0]); sonne.intensity = st.licht[1]; fuell.color.set(st.fuell[0]); fuell.groundColor.set(st.fuell[1]); fuell.intensity = st.fuell[2];
      G.uDunst.value = 0.00105 * st.dunst; G.uTonS.value.fromArray(st.ton.schatten); G.uTonL.value.fromArray(st.ton.lichter); G.uTon.value.set(st.ton.satt, st.ton.kontrast); fernKarte = null;
    },
    /** Nach Kartenwechsel: Umgebungskarte sofort neu aufnehmen. */
    neueWelt(terrain) { if (terrain) giftgas.neueWelt(terrain); umOrt.x = Infinity; seite = -1; umBereit = false; renderer.shadowMap.needsUpdate = true; },
    groesse,
    /** Shader der Welt schon in der Lobby übersetzen (im Hintergrund, soweit der Treiber das kann): sonst steht das erste Bild lange still. */
    async vorwaermen() {
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return; // ohne Hintergrundübersetzung würde nur die Lobby stehen
      if (!bild) groesse();
      if (!scene.environment) { umgebungAnlegen(); renderer.setRenderTarget(wuerfel, 0); renderer.clear(); umgebungFertig(); umBereit = false; } // leere Umgebungskarte: gehört zum Shaderschlüssel
      renderer.setRenderTarget(bild); const fertig = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await fertig;
    },
    /** Alles einmal wirklich zeichnen (src/render/vorzeichnen.js), nur hinter einem Ladebild: übersetzt erst nebenher, dann steht das Bild kurz. muster = Dinge, die noch nicht in der Szene sind. */
    async vorzeichnen(muster) {
      if (!bild) groesse(); const extra = muster.filter(o => !o.parent); for (const o of extra) scene.add(o);
      try {
        await Promise.race([grafik.vorwaermen(), new Promise(f => setTimeout(f, 8000))]); // Spieler kommen und gehen inzwischen, darum die Liste erst danach
        sichtbarFuer(vertreter([scene]), () => { for (let i = 0; i < 2; i++) grafik.render(0, true); }); // zweimal: beim ersten Mal kennt der Schatten die Lampen noch nicht, und die gehören zum Shaderschlüssel
        for (const q of [gas, gasWeich, wuerfelQuad]) zeichne(q, gasB);
      } finally { for (const o of extra) if (o.parent === scene) scene.remove(o); grafik.neueWelt(); } // Umgebungslicht am richtigen Ort neu aufnehmen
    },
    render(dt = 0.016, sofort = false) {
      zeit += dt; renderer.info.reset(); camera.updateMatrixWorld(); if (!bild) groesse(); himmel.malen(renderer, Q.himmel);
      messen(dt);
      messung.teil('umgebung', true); umgebung(sofort || !umBereit, dt);
      ssrUniforms.uVorbild.value = halb.texture; ssrUniforms.uSSR.value = G.uSprung.value ? 0 : Q.ssr;
      schattenPlanen(camera, sofort); luft.update(dt, camera, grafik.dachUeber, hoehe);
      messung.teil('welt', true); renderer.setRenderTarget(bild); renderer.clear(); renderer.render(scene, camera); messung.teil('nach', true);
      G.uInvP.value.copy(camera.projectionMatrixInverse); G.uInvV.value.copy(camera.matrixWorld); G.uP.value.copy(camera.projectionMatrix); G.uAuge.value.setFromMatrixPosition(camera.matrixWorld);
      VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      G.tC.value = bild.texture; G.tD.value = bild.depthTexture; G.uZeit.value = zeit % 60; G.uDt.value = dt; G.uZiel.value = 0;
      zeichne(kopie, halb); G.tH.value = halb.texture;
      if (Q.ao) { G.uPx.value.set(1 / halb.width, 1 / halb.height); zeichne(ao, aoA); G.tW.value = aoA.texture; zeichne(weich, aoB); G.tAO.value = aoB.texture; } else G.tAO.value = WEISS;
      if (giftgas.an) { gas.material.uniforms.uGasZeit.value = zeit; G.uPx.value.set(1 / gasA.width, 1 / gasA.height); zeichne(gas, gasA); G.tW.value = gasA.texture; zeichne(gasWeich, gasB); }
      G.tGas.value = gasB.texture; const imGas = grafik.imGas ? 1 : 0; gasAnteil += (imGas - gasAnteil) * Math.min(1, dt * 2.5); G.uImGas.value = giftgas.an ? gasAnteil : -1;
      let q = halb; kette.forEach((k, i) => { G.tW.value = q.texture; G.uPx.value.set(1 / q.width, 1 / q.height); G.uZiel.value = i ? 0 : 1; zeichne(ab, k); q = k; });
      G.tW.value = kette[Math.min(3, kette.length - 1)].texture; G.tE.value = bel[0].texture; zeichne(mess, bel[1]); bel.reverse(); G.tE.value = bel[0].texture;
      const auto = renderer.autoClear; renderer.autoClear = false;
      if (bildwerte.bloom) for (let i = kette.length - 1; i > 0; i--) { G.tW.value = kette[i].texture; G.uPx.value.set(1 / kette[i].width, 1 / kette[i].height); zeichne(auf, kette[i - 1]); }
      renderer.autoClear = auto; G.tB.value = kette[0].texture;
      _s.copy(SONNE).multiplyScalar(1000).add(G.uAuge.value).applyMatrix4(camera.matrixWorldInverse); const vorn = -_s.z / 1000; _s.applyMatrix4(camera.projectionMatrix);
      G.uSonneUv.value.set(_s.x * 0.5 + 0.5, _s.y * 0.5 + 0.5, Math.max(0, Math.min(1, vorn * 1.6 - 0.35)) * bildwerte.strahlen); G.uPx.value.set(1 / breite, 1 / hoehe); G.uZiel.value = bildwerte.unschaerfe ? grafik.ziel : 0; G.uUnter.value = grafik.unterWasser ? 1 : 0;
      G.uRoh.value = fertig ? 1 : 0; zeichne(ende, fertig); if (fertig) { G.tFertig.value = fertig.texture; zeichne(glatt, null); } messung.ende();
      ssrUniforms.uVorVP.value.copy(VP); ssrUniforms.uVorBlick.value.copy(camera.matrixWorldInverse); G.uSprung.value = 0;
    },
  };
  const WEISS = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WEISS.needsUpdate = true;
  let vorher = null;
  function anwenden() {
    const neu = (...k) => !vorher || k.some((x) => vorher[x] !== Q[x]); // nur anfassen, was sich ändert: einzelne Regler sollen nicht das ganze Bild neu aufbauen
    sonne.shadow.camera.far = Q.weite; if (neu('schatten', 'weite')) { sonne.shadow.mapSize.set(Q.schatten, Q.schatten); sonne.shadow.map?.dispose(); sonne.shadow.map = null; }
    if (Q.ao && ao.material.defines.AO_N !== Q.ao) { ao.material.defines.AO_N = Q.ao; ao.material.needsUpdate = true; } if (gas.material.defines.GAS_N !== Q.gas) { gas.material.defines.GAS_N = Q.gas; gas.material.needsUpdate = true; }
    if (bild && neu('skala', 'msaa', 'fxaa')) groesse(); vorher = { ...Q };
  }
  function bildSetzen() {
    const b = bildwerte; G.uHell.value = b.helligkeit; G.uDunkel.value = b.schattenHell; G.uKontrast.value = b.kontrast; G.uSatt.value = b.saettigung; G.uTemp.value = b.temperatur; G.uScharf.value = b.schaerfe;
    G.uBloom.value = b.bloom; G.uKorn.value = b.korn; G.uRand.value = b.rand; G.uSaum.value = b.farbsaum; G.uFarbe.value.set(...farbMatrix(b.farbsehen));
  }
  // Automatik: sinkt die Bildrate dauerhaft unter den gewählten Wert (sonst 45), eine Stufe herunter (nur bei Einstellung „Auto“)
  function messen(dt) {
    if (wahl !== 'auto' || dt <= 0 || dt > 0.5 || (typeof document !== 'undefined' && document.hidden)) return;
    gemessen += dt; bilder++; if (gemessen < 2) return; const fps = bilder / gemessen; gemessen = bilder = 0; langsam = fps < Math.min(bildwerte.mindest, (bildwerte.grenze || 1e3) * 0.85) ? langsam + 1 : 0;
    const namen = Object.keys(STUFEN), i = namen.indexOf(stufe); if (langsam >= 3 && i > 0) { langsam = -2; grafik.setStufe(namen[i - 1], false); }
  }
  anwenden(); bildSetzen(); grafik.setStimmung('insel'); addEventListener('resize', groesse);
  return grafik;
}
