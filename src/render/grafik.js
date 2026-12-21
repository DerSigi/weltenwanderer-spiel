// Zeichenweg des Spiels: HDR-Bild mit Kantenglättung → Nebel, Umgebungsverdeckung, Bloom, Bewegungsunschärfe,
// automatische Belichtung, Filmkurve, Farbstimmung und leichtes Kamerarauschen. Dazu Umgebungskarte für Spiegelungen
// und Sonne mit zwei Schattenkaskaden. Einzige Stelle, an der das Spiel gezeichnet wird: grafik.render(dt).
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ssrUniforms } from './spiegelung.js';
import { SONNE } from './himmel.js';

/** Qualitätsstufen. skala = Auflösung, msaa = Kantenglättung, ssr = Strahlschritte, gras = Grasdichte, umgebung = Kantenlänge der Umgebungskarte. */
export const STUFEN = {
  niedrig: { name: 'Niedrig', skala: 0.75, msaa: 0, schatten: 1024, weite: 90, ssr: 0, ao: 0, blur: 0, gras: 0.25, umgebung: 64, textur: 512 },
  mittel: { name: 'Mittel', skala: 1, msaa: 2, schatten: 2048, weite: 130, ssr: 14, ao: 6, blur: 0, gras: 0.55, umgebung: 128, textur: 512 },
  hoch: { name: 'Hoch', skala: 1, msaa: 4, schatten: 3072, weite: 170, ssr: 24, ao: 10, blur: 6, gras: 1, umgebung: 128, textur: 1024 },
  ultra: { name: 'Ultra', skala: 1.25, msaa: 4, schatten: 4096, weite: 230, ssr: 40, ao: 16, blur: 8, gras: 1.6, umgebung: 256, textur: 1024 },
};
const SPEICHER = 'ww-grafik';
export function geladeneStufe() { try { const s = localStorage.getItem(SPEICHER); return STUFEN[s] ? s : 'auto'; } catch (e) { return 'auto'; } }
/** Ebene für Dinge, die in der Umgebungskarte auftauchen (Gelände, Häuser, Himmel, Wasser). */
export const EBENE_UMGEBUNG = 1;

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const NEBEL = `
uniform mat4 uInvP; uniform mat4 uInvV; uniform vec3 uAuge; uniform vec3 uSonne; uniform float uDunst;
vec3 blick(vec2 uv,float d){ vec4 p=uInvP*vec4(uv*2.0-1.0,d*2.0-1.0,1.0); return p.xyz/p.w; }
vec3 nebel(vec3 c, vec3 vp){
  vec3 w=(uInvV*vec4(vp,1.0)).xyz-uAuge; float l=length(w); vec3 r=w/l; float k=.012, y=clamp(r.y*l*k,-30.0,30.0);
  float saeule=abs(y)<1e-3?1.0:(1.0-exp(-y))/y; float od=l*uDunst*exp(-max(uAuge.y,0.0)*k)*saeule;
  float f=1.0-exp(-od-l*uDunst*.12); float s=max(dot(r,uSonne),0.0);
  vec3 fc=mix(vec3(.46,.545,.63),vec3(1.1,.86,.62),pow(s,4.0)*.75+.12)*.9+vec3(1.0,.72,.42)*pow(s,24.0)*.6;
  return mix(c,fc,min(f,.97));
}`;
const pass = (frag, uniforms, defines = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false }));
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export function createGrafik(renderer, scene, camera, himmel) {
  let wahl = geladeneStufe(), stufe = wahl === 'auto' ? 'hoch' : wahl, Q = STUFEN[stufe];
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  const sonne = new SunLight(0xffe2bd, 5.4); sonne.position.copy(SONNE); sonne.castShadow = true;
  sonne.shadow.bias = -0.00012; sonne.shadow.normalBias = 0.045; sonne.shadow.radius = 1.6; scene.add(sonne);
  const fuell = new THREE.HemisphereLight(0xb9cbe0, 0x4a4536, 0.14); scene.add(fuell);
  for (const o of [sonne, fuell, himmel]) o.layers.enable(EBENE_UMGEBUNG); // sonst bliebe die Umgebungskarte schwarz (kein Himmel, kein Licht)

  // gemeinsame Uniforms (Objekte werden geteilt)
  const G = { tC: { value: null }, tD: { value: null }, tH: { value: null }, tAO: { value: null }, tB: { value: null }, tE: { value: null }, tW: { value: null },
    uInvP: { value: new THREE.Matrix4() }, uInvV: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uAuge: { value: new THREE.Vector3() }, uSonne: { value: SONNE },
    uDunst: { value: 0.00105 }, uPx: { value: new THREE.Vector2() }, uZeit: { value: 0 }, uDt: { value: 0.016 }, uSonneUv: { value: new THREE.Vector3() }, uVor: { value: new THREE.Matrix4() }, uSprung: { value: 1 }, uZiel: { value: 0 }, uUnter: { value: 0 } };
  const kopie = pass(`uniform sampler2D tC,tD; ${NEBEL}
    void main(){ float d=textureLod(tD,vUv,0.0).r; vec3 c=min(textureLod(tC,vUv,0.0).rgb,vec3(60.0)); if(d>=1.0){ gl_FragColor=vec4(c,5000.0); return; } vec3 v=blick(vUv,d); gl_FragColor=vec4(v.z<-1.2?nebel(c,v):c,-v.z); }`, G);
  const ao = pass(`uniform sampler2D tH; uniform mat4 uP; uniform vec2 uPx; ${NEBEL}
    vec3 ort(vec2 uv){ float z=textureLod(tH,uv,0.0).a; vec2 n=uv*2.0-1.0; return vec3((n.x+uP[2][0])/uP[0][0]*z,(n.y+uP[2][1])/uP[1][1]*z,-z); }
    void main(){ vec3 p=ort(vUv); if(-p.z>400.0){ gl_FragColor=vec4(1.0); return; }
      vec3 a=ort(vUv+vec2(uPx.x,0.0))-p,b=p-ort(vUv-vec2(uPx.x,0.0)),c=ort(vUv+vec2(0.0,uPx.y))-p,d=p-ort(vUv-vec2(0.0,uPx.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=clamp(-p.z*.09,.05,1.5), rs=R*uP[1][1]/-p.z*.5, w=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283, s=0.0;
      for(int i=0;i<AO_N;i++){ float k=(float(i)+.5)/float(AO_N), t=w+float(i)*2.4; vec3 q=ort(vUv+vec2(cos(t)*uPx.x/uPx.y,sin(t))*rs*sqrt(k))-p; float l=length(q); s+=max(dot(q,n)/max(l,1e-3)-.12,0.0)*smoothstep(R*1.6,R*.3,l); }
      gl_FragColor=vec4(pow(clamp(1.0-s*2.3/float(AO_N),0.0,1.0),1.35)); }`, G, { AO_N: 10 });
  const weich = pass(`uniform sampler2D tW,tH; uniform vec2 uPx; void main(){ float z=textureLod(tH,vUv,0.0).a,s=0.0,g=0.0; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)*uPx; float w=1.0/(.02+abs(textureLod(tH,u,0.0).a-z)/z); s+=textureLod(tW,u,0.0).r*w; g+=w; } gl_FragColor=vec4(s/g); }`, G);
  const ab = pass(`uniform sampler2D tW; uniform vec2 uPx; uniform float uZiel;
    void main(){ vec2 h=uPx; vec3 c=textureLod(tW,vUv+h*vec2(-1.,-1.),0.).rgb+textureLod(tW,vUv+h*vec2(1.,-1.),0.).rgb+textureLod(tW,vUv+h*vec2(-1.,1.),0.).rgb+textureLod(tW,vUv+h,0.).rgb; c=c*.125+textureLod(tW,vUv,0.).rgb*.5;
      if(uZiel>.5){ float l=max(c.r,max(c.g,c.b)); c*=1.0/(1.0+l*.06); } gl_FragColor=vec4(c,1.0); }`, G);
  const auf = pass(`uniform sampler2D tW; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=textureLod(tW,vUv+vec2(x,y)*uPx,0.).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(c/16.*.72,1.0); }`, G);
  auf.material.blending = THREE.CustomBlending; auf.material.blendSrc = auf.material.blendDst = THREE.OneFactor; auf.material.transparent = true;
  const mess = pass(`uniform sampler2D tW,tE; uniform float uDt,uSprung; void main(){ float s=0.,g=0.; for(int y=0;y<8;y++)for(int x=0;x<12;x++){ vec2 u=(vec2(x,y)+.5)/vec2(12.,8.); float w=1.-.7*length(u-.5); s+=log(max(dot(textureLod(tW,u,0.).rgb,vec3(.21,.72,.07)),.004))*w; g+=w; }
      float z=clamp(.30/exp(s/g),.42,2.6); float a=textureLod(tE,vec2(.5),0.).r; gl_FragColor=vec4(uSprung>.5?z:mix(a,z,1.-exp(-uDt*(z<a?2.6:1.3))),0.,0.,1.); }`, G);
  const ende = pass(`uniform sampler2D tC,tD,tH,tAO,tB,tE; uniform mat4 uVor; uniform vec3 uSonneUv; uniform float uZeit,uZiel,uUnter; uniform vec2 uPx; ${NEBEL}
    vec3 film(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
      return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
    float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 hol(vec2 uv){ return textureLod(tC,uv,0.).rgb; }
    void main(){ vec2 m=vUv-.5; float r2=dot(m,m); float d=textureLod(tD,vUv,0.).r; vec3 v=blick(vUv,d); vec3 c;
      vec2 ca=m*r2*.006; c=vec3(hol(vUv+ca).r,hol(vUv).g,hol(vUv-ca).b);
      #if BLUR_N>0
      if(-v.z>1.1){ vec4 q=uVor*(uInvV*vec4(v,1.)); vec2 g=(q.xy/q.w*.5+.5-vUv)*.42; g*=min(1.,.022/max(length(g),1e-5)); if(length(g)>.0008){ float w=1.,j=h1(gl_FragCoord.xy+uZeit); for(int i=1;i<BLUR_N;i++){ vec2 u=vUv+g*(float(i)-.5+j-.5)/float(BLUR_N); if(textureLod(tH,u,0.).a>1.1){ c+=hol(u); w+=1.; } } c/=w; } }
      #endif
      if(uZiel>.01 && -v.z<.42){ float s=smoothstep(.42,.16,-v.z)*uZiel*7.; vec3 k=c; for(int i=0;i<8;i++){ float t=float(i)*2.4; k+=hol(vUv+vec2(cos(t),sin(t))*uPx*s*sqrt(float(i+1)*.125)); } c=k/9.; }
      // leichtes Nachschärfen
      vec3 nb=(hol(vUv+vec2(uPx.x,0.))+hol(vUv-vec2(uPx.x,0.))+hol(vUv+vec2(0.,uPx.y))+hol(vUv-vec2(0.,uPx.y)))*.25; c=max(c+clamp(c-nb,-.18*c-.01,.18*c+.01)*.55,0.);
      if(d<1.){ c*=mix(1.,textureLod(tAO,vUv,0.).r,smoothstep(300.,60.,-v.z)*.92); if(v.z<-1.2) c=nebel(c,v); }
      if(uUnter>.5) c=mix(c*vec3(.35,.62,.62),vec3(.02,.09,.1),1.-exp(v.z*.16));
      // Lichtschein der Sonne durch Lücken
      if(uSonneUv.z>0.){ vec2 u=vUv,s=(uSonneUv.xy-vUv)/14.; float a=0.; for(int i=0;i<14;i++){ u+=s*(.7+.6*h1(gl_FragCoord.xy)); a+=step(2000.,textureLod(tH,clamp(u,0.,1.),0.).a); } c+=vec3(1.,.74,.46)*a/14.*uSonneUv.z*.34*exp(-length((uSonneUv.xy-vUv)*vec2(uPx.y/uPx.x,1.))*2.3); }
      vec3 b=textureLod(tB,vUv,0.).rgb; c=mix(c,b,.075);
      c*=textureLod(tE,vec2(.5),0.).r*1.28; c*=1.-r2*.62;
      c=film(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.90); // etwas entsättigt, kühle Schatten, warme Lichter
      c=mix(c*vec3(.95,1.0,1.045),c*vec3(1.03,1.,.955),smoothstep(.1,.75,l)); c=mix(c,c*c*(3.-2.*c),.16);
      c+=(h1(gl_FragCoord.xy+fract(uZeit*7.13)*311.)-.5)*.028*(1.-l*.7);
      gl_FragColor=vec4(c,1.); 
      #include <colorspace_fragment>
    }`, G, { BLUR_N: 6 });

  let bild, halb, aoA, aoB, kette = [], bel = [rt(1, 1), rt(1, 1)], breite = 0, hoehe = 0;
  function groesse() {
    const pr = Math.min(devicePixelRatio, 2) * Q.skala; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
    const v = renderer.getDrawingBufferSize(new THREE.Vector2()); breite = v.x; hoehe = v.y;
    for (const t of [bild, halb, aoA, aoB, ...kette]) t?.dispose();
    bild = rt(breite, hoehe, { depthBuffer: true, samples: Q.msaa, depthTexture: new THREE.DepthTexture(breite, hoehe, THREE.FloatType) });
    halb = rt(breite / 2, hoehe / 2); aoA = rt(breite / 2, hoehe / 2, { type: THREE.UnsignedByteType }); aoB = aoA.clone();
    kette = []; for (let i = 0, w = breite / 4, h = hoehe / 4; i < 6 && h > 4; i++, w /= 2, h /= 2) kette.push(rt(w, h));
    G.uSprung.value = 1;
  }
  const zeichne = (q, ziel) => { renderer.setRenderTarget(ziel); q.render(renderer); };

  // ---------- Umgebungskarte: die Welt um den Spieler für Spiegelungen und Umgebungslicht ----------
  const pmrem = new THREE.PMREMGenerator(renderer), umCam = new THREE.PerspectiveCamera(90, 1, 1.5, 5000); umCam.userData.umgebung = true; umCam.layers.set(EBENE_UMGEBUNG);
  let wuerfel, umZiel = null, seite = -1; const umOrt = new THREE.Vector3(Infinity, 0, 0), umMitte = new THREE.Vector3();
  const RICHT = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  function seiteZeichnen(i) {
    const [x, y, z, a, b, c] = RICHT[i]; umCam.position.copy(umMitte); umCam.up.set(a, b, c); umCam.lookAt(umMitte.x + x, umMitte.y + y, umMitte.z + z); umCam.updateMatrixWorld();
    const auto = renderer.shadowMap.autoUpdate, hp = himmel.position.clone(), sd = himmel.material.uniforms.showSunDisc, ss = ssrUniforms.uSSR.value;
    renderer.shadowMap.autoUpdate = false; himmel.position.copy(umMitte); sd.value = 0; ssrUniforms.uSSR.value = 0;
    renderer.setRenderTarget(wuerfel, i); renderer.clear(); renderer.render(scene, umCam);
    renderer.shadowMap.autoUpdate = auto; himmel.position.copy(hp); sd.value = 1; ssrUniforms.uSSR.value = ss;
  }
  function umgebungFertig() { const neu = pmrem.fromCubemap(wuerfel.texture); umZiel?.dispose(); umZiel = neu; scene.environment = neu.texture; scene.environmentIntensity = 1; }
  function umgebung(sofort) {
    if (!wuerfel || wuerfel.width !== Q.umgebung) { wuerfel?.dispose(); wuerfel = new THREE.WebGLCubeRenderTarget(Q.umgebung, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); seite = -1; umOrt.x = Infinity; }
    if (seite < 0 && umOrt.distanceTo(camera.position) > (scene.environment ? 14 : 0)) { umOrt.copy(camera.position); umMitte.copy(camera.position); umMitte.y += 7; /* über Dach und Büschen, damit ein Raum nicht die ganze Umgebung verdunkelt */ seite = 0; }
    if (seite < 0) return;
    if (sofort) { for (let i = 0; i < 6; i++) seiteZeichnen(i); umgebungFertig(); seite = -1; return; }
    if (seite < 6) seiteZeichnen(seite++); else { umgebungFertig(); seite = -1; } // eine Seite je Bild: kein Ruckeln
  }

  const vorVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), _s = new THREE.Vector3();
  let zeit = 0, langsam = 0, gemessen = 0, bilder = 0; const horcher = [];
  const grafik = {
    sonne, G, get stufe() { return stufe; }, get wahl() { return wahl; }, get qualitaet() { return Q; }, ziel: 0, unterWasser: false,
    onStufe(fn) { horcher.push(fn); fn(Q); },
    setStufe(w, merken = true) {
      if (w !== 'auto' && !STUFEN[w]) return; if (merken) { wahl = w; try { localStorage.setItem(SPEICHER, w); } catch (e) {} }
      stufe = w === 'auto' ? 'hoch' : w; Q = STUFEN[stufe]; anwenden(); for (const f of horcher) f(Q);
    },
    /** Nach Kartenwechsel: Umgebungskarte sofort neu aufnehmen. */
    neueWelt() { umOrt.x = Infinity; seite = -1; renderer.shadowMap.needsUpdate = true; },
    groesse,
    render(dt = 0.016, sofort = false) {
      zeit += dt; renderer.info.reset(); camera.updateMatrixWorld(); if (!bild) groesse();
      messen(dt);
      umgebung(sofort || !scene.environment);
      ssrUniforms.uVorbild.value = halb.texture; ssrUniforms.uSSR.value = G.uSprung.value ? 0 : Q.ssr;
      renderer.setRenderTarget(bild); renderer.clear(); renderer.render(scene, camera);
      G.uInvP.value.copy(camera.projectionMatrixInverse); G.uInvV.value.copy(camera.matrixWorld); G.uP.value.copy(camera.projectionMatrix); G.uAuge.value.setFromMatrixPosition(camera.matrixWorld);
      VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); G.uVor.value.copy(G.uSprung.value ? VP : vorVP);
      G.tC.value = bild.texture; G.tD.value = bild.depthTexture; G.uZeit.value = zeit % 60; G.uDt.value = dt; G.uZiel.value = 0;
      zeichne(kopie, halb); G.tH.value = halb.texture;
      if (Q.ao) { G.uPx.value.set(1 / halb.width, 1 / halb.height); zeichne(ao, aoA); G.tW.value = aoA.texture; zeichne(weich, aoB); G.tAO.value = aoB.texture; } else G.tAO.value = WEISS;
      let q = halb; kette.forEach((k, i) => { G.tW.value = q.texture; G.uPx.value.set(1 / q.width, 1 / q.height); G.uZiel.value = i ? 0 : 1; zeichne(ab, k); q = k; });
      G.tW.value = kette[Math.min(3, kette.length - 1)].texture; G.tE.value = bel[0].texture; zeichne(mess, bel[1]); bel.reverse(); G.tE.value = bel[0].texture;
      const auto = renderer.autoClear; renderer.autoClear = false;
      for (let i = kette.length - 1; i > 0; i--) { G.tW.value = kette[i].texture; G.uPx.value.set(1 / kette[i].width, 1 / kette[i].height); zeichne(auf, kette[i - 1]); }
      renderer.autoClear = auto; G.tB.value = kette[0].texture;
      _s.copy(SONNE).multiplyScalar(1000).add(G.uAuge.value).applyMatrix4(camera.matrixWorldInverse); const vorn = -_s.z / 1000; _s.applyMatrix4(camera.projectionMatrix);
      G.uSonneUv.value.set(_s.x * 0.5 + 0.5, _s.y * 0.5 + 0.5, Math.max(0, Math.min(1, vorn * 1.6 - 0.35))); G.uPx.value.set(1 / breite, 1 / hoehe); G.uZiel.value = grafik.ziel; G.uUnter.value = grafik.unterWasser ? 1 : 0;
      zeichne(ende, null);
      ssrUniforms.uVorVP.value.copy(VP); ssrUniforms.uVorBlick.value.copy(camera.matrixWorldInverse); vorVP.copy(VP); G.uSprung.value = 0;
    },
  };
  const WEISS = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WEISS.needsUpdate = true;
  function anwenden() {
    sonne.shadow.mapSize.set(Q.schatten, Q.schatten); sonne.shadow.camera.far = Q.weite; sonne.shadow.map?.dispose(); sonne.shadow.map = null;
    if (Q.ao) { ao.material.defines.AO_N = Q.ao; ao.material.needsUpdate = true; } ende.material.defines.BLUR_N = Q.blur; ende.material.needsUpdate = true;
    if (bild) groesse();
  }
  // Automatik: sinkt die Bildrate dauerhaft unter 45, eine Stufe herunter (nur bei Einstellung „Auto“)
  function messen(dt) {
    if (wahl !== 'auto' || dt <= 0 || dt > 0.5 || (typeof document !== 'undefined' && document.hidden)) return;
    gemessen += dt; bilder++; if (gemessen < 2) return; const fps = bilder / gemessen; gemessen = bilder = 0; langsam = fps < 45 ? langsam + 1 : 0;
    const namen = Object.keys(STUFEN), i = namen.indexOf(stufe); if (langsam >= 3 && i > 0) { langsam = -2; grafik.setStufe(namen[i - 1], false); }
  }
  anwenden(); addEventListener('resize', groesse);
  return grafik;
}
