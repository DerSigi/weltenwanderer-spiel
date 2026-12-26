// Oberflächen-Shader: legt eine Textur-Ebene (src/render/texturen.js) dreiachsig im Raum des Objekts auf ein
// MeshStandardMaterial. So brauchen die Modelle keine UVs und Details bleiben fest am Objekt.
import { texUniforms, ebene } from '../render/texturen.js';
import { mitSpiegelung } from '../render/spiegelung.js';

export const TEX_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uTexC; uniform sampler2DArray uTexN; uniform vec4 uMittel[16];
// Dreiachsige Projektion: Farbe relativ zum Mittelwert, Rauheit relativ, Normalenversatz im Objektraum
void dreiachs(vec3 p, vec3 n, float lay, out vec4 farbe, out vec3 dn){
  vec3 w=pow(abs(n),vec3(5.0)); w/=w.x+w.y+w.z; farbe=vec4(0.0); dn=vec3(0.0); vec4 m=uMittel[int(lay)];
  vec3 px=dFdx(p), py=dFdy(p);
  if(w.x>.04){ vec4 t=textureGrad(uTexN,vec3(p.zy,lay),px.zy,py.zy); farbe+=w.x*vec4(textureGrad(uTexC,vec3(p.zy,lay),px.zy,py.zy).rgb/m.rgb,t.b/m.a); dn+=w.x*vec3(0.0,t.y*2.0-1.0,t.x*2.0-1.0); }
  if(w.y>.04){ vec4 t=textureGrad(uTexN,vec3(p.xz,lay),px.xz,py.xz); farbe+=w.y*vec4(textureGrad(uTexC,vec3(p.xz,lay),px.xz,py.xz).rgb/m.rgb,t.b/m.a); dn+=w.y*vec3(t.x*2.0-1.0,0.0,t.y*2.0-1.0); }
  if(w.z>.04){ vec4 t=textureGrad(uTexN,vec3(p.xy,lay),px.xy,py.xy); farbe+=w.z*vec4(textureGrad(uTexC,vec3(p.xy,lay),px.xy,py.xy).rgb/m.rgb,t.b/m.a); dn+=w.z*vec3(t.x*2.0-1.0,t.y*2.0-1.0,0.0); }
}
// Eine Lage mit fertigen Flächenkoordinaten (Gebäude)
void flaeche(vec2 u, vec2 dx, vec2 dy, float lay, out vec4 farbe, out vec3 dn){ vec4 m=uMittel[int(lay)], t=textureGrad(uTexN,vec3(u,lay),dx,dy); farbe=vec4(textureGrad(uTexC,vec3(u,lay),dx,dy).rgb/m.rgb,t.b/m.a); dn=vec3(t.xy*2.0-1.0,0.0); }`;
// Verwitterung der Gebäude. Die Geometrie bringt Meter-Koordinaten mit (uv, längs der Faser bzw. nach oben, siehe baukasten.js); vOrt = Ort im Modell
// (y = Höhe über dem Boden). vZus: x = innen (0,8 = beleuchteter Raum der Stadthäuser), y = Zufall je Bauteil, z = Bretterfläche, w = Hirnholz. wu = Meter auf der Fläche,
// wg/wk = großes und kleines Fleckenmuster über alle Flächen hinweg, wl = Laufspuren, wu2 = Spritzwasser, oben = Fläche zeigt nach oben.
const WETTER_GLSL = `
varying vec3 vOrt; varying vec4 vZus; varying vec2 vM; varying float vZf;
float wh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }
float wf(vec2 p){ return wn(p)*.52+wn(p*2.13+7.1)*.29+wn(p*4.7+3.3)*.19; }
vec2 brett(vec2 m){ float b=floor(m.x/.165); return vec2(b,(m.x-b*.165)/.165); }`;
const WETTER = {
  putz: `float am=wg*.8+wk*.2+wu2*.09+(wf(wu*9.0)-.5)*.10-wi*.05-.012-step(.7,abs(localN.y)), ab=smoothstep(.605,.620,am), rand=smoothstep(.555,.605,am)*(1.0-ab);
    vec2 zi=wu*vec2(3.9,12.6); zi.x+=.5*mod(floor(zi.y),2.0); vec2 zf=fract(zi); float fuge=smoothstep(.0,.05,min(zf.x,1.0-zf.x))*smoothstep(.0,.16,min(zf.y,1.0-zf.y)), zt=wh(floor(zi)+3.0);
    vec3 zc=mix(vec3(.30,.27,.235),mix(vec3(.17,.085,.060),vec3(.28,.155,.105),zt)*(.75+.5*wk),fuge);
    float ri=abs(wf(wu*.5+21.0)-.5+(wn(wu*13.0)-.5)*.035+(wn(wu*37.0)-.5)*.012), riss=smoothstep(.0045,.001,ri)*smoothstep(.46,.62,wk+wu2*.2);
    diffuseColor.rgb*=mix(1.0,.62,wl*.75)*mix(.74,1.10,wk); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.43,.33),wu2*.8);
    diffuseColor.rgb*=1.0+rand*.10; diffuseColor.rgb*=1.0-riss*.62; diffuseColor.rgb*=mix(vec3(1.0),vec3(.80,.73,.62),wi); diffuseColor.rgb=mix(diffuseColor.rgb,zc*mix(1.0,.6,wu2),ab); wHub=-ab*.016-(1.0-fuge)*ab*.010-riss*.006;`,
  beton: `float ri=abs(wf(wu*.8+11.0)-.5); float riss=smoothstep(.008,.001,ri)*smoothstep(.5,.65,wk); diffuseColor.rgb*=mix(1.0,.55,wl*.8)*mix(.75,1.15,wg); diffuseColor.rgb*=1.0-riss*.6;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.10,.05),smoothstep(.66,.8,wn(vec2(wu.x*2.3+5.0,wu.y*.3)))*.3); diffuseColor.rgb*=mix(1.0,.62,wu2); wHub=-riss*.006;`,
  holz: `if(vZus.z>.5){ vec2 bz=brett(wu); float bh=wh(vec2(bz.x,vZus.y*91.0)), sp=smoothstep(.0,.035,bz.y)*smoothstep(1.0,.965,bz.y); diffuseColor.rgb*=mix(.68,1.18,bh)*mix(.16,1.0,sp); wHub=-(1.0-sp)*.010+bh*.002; }
    if(vZus.w>.5){ float rr=length(wu)+.012*wn(wu*18.0); diffuseColor.rgb*=.62+.30*sin(rr*300.0)*smoothstep(.0,.03,rr)*exp(-length(vViewPosition)*.25)+.2*wk; }
    float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.10,1.02,.91),(.12+.45*wg)*(1.0-wi*.5)); diffuseColor.rgb*=mix(1.08,.66,wl*.6)*mix(.72,1.12,wk)*mix(1.0,.55,wu2*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.028),smoothstep(.62,.8,wg)*max(oben,wu2)*.5);`,
  stein: `if(vZus.z>.5){ float zr=floor(wu.y/.27+.12*wn(vec2(wu.x*.9,7.0))), zy=wu.y/.27+.12*wn(vec2(wu.x*.9,7.0))-zr, zb=.36+.22*wh(vec2(zr,5.0)), zx=wu.x/zb+wh(vec2(zr,9.0))*7.0, zi=floor(zx), zq=wh(vec2(zi,zr)); vec2 zd=vec2(min(zx-zi,1.0-zx+zi)*zb,min(zy,1.0-zy)*.27)+(wn(wu*14.0)-.5)*.012; float st=smoothstep(.004,.020,min(zd.x,zd.y));
      diffuseColor.rgb*=mix(.70,1.18,zq)*mix(vec3(1.0),vec3(1.06,.99,.90),wh(vec2(zr,zi))); diffuseColor.rgb=mix(diffuseColor.rgb*.45,diffuseColor.rgb,st); wHub=st*.016+zq*.004; }
    diffuseColor.rgb*=mix(1.05,.62,wl*.6)*mix(.70,1.15,wk)*mix(1.0,.62,wu2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.078,.040)*(.7+.6*wk),smoothstep(.54,.76,wg+.12*(wf(wu*7.0)-.5))*(.12+.5*oben+.3*wu2));`,
  stroh: `float na=exp(-length(vViewPosition)*.12), ha=wn(vec2(wu.x*170.0,wu.y*9.0+3.0*wn(wu*3.0))), hb=wn(vec2(wu.x*60.0+wu.y*22.0,wu.y*30.0)); diffuseColor.rgb*=mix(1.0,.38+.85*ha+.35*hb,.35+.65*na)*mix(.60,1.12,wk)*mix(.8,1.1,wg)*mix(1.0,.55,wu2); wHub=(ha*.006+hb*.004)*na;`,
  dach: `diffuseColor.rgb*=mix(.66,1.22,vZus.y)*mix(.62,1.12,wk); float mo=smoothstep(.54,.70,wg+(vZus.y-.5)*.12); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.070,.076,.040),vec3(.115,.11,.085),wk),mo*.65); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.25),smoothstep(.70,.78,wf(wu*5.0+4.0))*.35);`,
  // ---- Stadt (src/buildings/stadt.js) ----
  // Ziegelverband im Raum des Hauses, damit er über Pfeiler und Stürze durchläuft; Farbton je Haus
  klinker: `float kq=abs(localN.x)>.5?vOrt.z:vOrt.x, kn=exp(-length(vViewPosition)*.045); vec2 kb=vec2(kq,vOrt.y)/vec2(.225,.075); kb.x+=.5*mod(floor(kb.y),2.0); vec2 kf=fract(kb), ki=floor(kb);
    float ku=smoothstep(.0,.05,min(kf.x,1.0-kf.x))*smoothstep(.0,.14,min(kf.y,1.0-kf.y)), kz=wh(mod(ki,512.0)+floor(vZf*90.0)); ku=mix(.86,ku,kn);
    vec3 kt=vZf<.24?vec3(1.0):vZf<.42?vec3(1.12,1.22,1.12):vZf<.58?vec3(.66,.62,.66):vZf<.74?vec3(1.32,1.62,1.62):vZf<.88?vec3(.92,.80,.76):vec3(1.05,1.30,1.45);
    vec3 kc=diffuseColor.rgb*kt*mix(1.0,mix(.62,1.32,kz),.25+.75*kn)*mix(vec3(1.0),vec3(1.0,.86,.80),wh(mod(ki.yx,512.0))*kn);
    diffuseColor.rgb=mix(vec3(.225,.21,.185)*mix(.7,1.1,wk),kc,ku); diffuseColor.rgb*=mix(1.05,.60,wl*.7)*mix(.70,1.12,wg)*mix(1.0,.58,wu2); wHub=ku*.006*kn;`,
  // Hochhausfassade: Fensterraster 1,5 × 3,4 m ab Erdboden, je Haus Lochfassade oder Glasband. wFen = Glas
  fassade: `float kq=abs(localN.x)>.5?vOrt.z:vOrt.x, band=step(.55,vZf); vec2 kb=vec2(kq/1.5+.5,vOrt.y/3.4), kf=fract(kb), ki=floor(kb), kw=fwidth(kb)+.001; float nah=1.0-smoothstep(.12,.55,max(kw.x,kw.y));
    vec2 ka=mix(vec2(.17,.25),vec2(.035,.24),band), kc=mix(vec2(.83,.84),vec2(.965,.985),band); vec2 kg=smoothstep(ka-kw,ka+kw,kf)*(1.0-smoothstep(kc-kw,kc+kw,kf)); float fl=(kc.x-ka.x)*(kc.y-ka.y); wFen=mix(fl,kg.x*kg.y,nah)*step(abs(localN.y),.5);
    float kz=wh(ki+floor(vZf*60.0)), ks=wh(ki.yx+9.0), jal=step(1.0-ks*.75,(kf.y-ka.y)/(kc.y-ka.y))*step(.45,kz);
    vec3 innen=mix(vec3(.010,.013,.016),vec3(.045,.046,.044),kz*kz); innen=mix(innen,vec3(.20,.19,.165)*(.8+.2*sin(kf.y*220.0*nah)),jal*.75*nah+jal*.4*(1.0-nah)); innen*=mix(1.0,.45,smoothstep(.10,.0,kc.y-kf.y)*nah);
    float sprosse=smoothstep(.022,.012,abs(kf.x-.5))+smoothstep(.012,.006,abs(kf.y-mix(.56,.30,band))); innen=mix(innen,vec3(.055,.055,.052),clamp(sprosse,0.0,1.0)*nah);
    vec3 st=vZf<.18?vec3(1.0):vZf<.36?vec3(.62,.40,.31):vZf<.55?vec3(.80,.76,.66):vZf<.78?vec3(.30,.34,.37):vec3(.46,.43,.38);
    diffuseColor.rgb*=st*mix(1.0,.72,wl*.7)*mix(.78,1.08,wg)*(1.0-.35*smoothstep(.05,.0,abs(kf.y-.02))*nah); diffuseColor.rgb=mix(diffuseColor.rgb,innen,wFen); wHub=-wFen*.02*nah;`,
  // Straße und Gehweg: vOrt = Weltkoordinaten
  asphalt: `vec2 ap=vOrt.xz; float ag=wf(ap*.13), ak=wf(ap*1.9), ari=abs(wf(ap*.42+4.0)-.5+(wn(ap*9.0)-.5)*.03), ariss=smoothstep(.0055,.001,ari)*smoothstep(.46,.66,wn(ap*.09+2.0))*exp(-length(vViewPosition)*.05);
    vec2 fl=ap/vec2(7.0,11.0); float fz=wh(floor(fl)+3.0); vec2 fr=abs(fract(fl)-.5); float flick=step(.80,fz)*step(fr.x,.18+.22*fract(fz*17.0))*step(fr.y,.12+.26*fract(fz*31.0));
    diffuseColor.rgb*=mix(.72,1.22,ag)*mix(.86,1.12,ak)*mix(1.0,.62,flick); diffuseColor.rgb*=1.0-ariss*.5; diffuseColor.rgb*=1.0-.38*smoothstep(.62,.8,wf(ap*.55+12.0));
    float pf=wf(ap*vec2(.11,.13)+31.0), pk=max(fwidth(pf)*1.2,.006); wNass=smoothstep(.635,.635+pk,pf); float saum=max(wNass,smoothstep(.50,.635,pf)); diffuseColor.rgb*=mix(1.0,.42,saum); wRest=1.0-.62*saum; wHub=-ariss*.008*(1.0-wNass);`,
  gehweg: `vec2 ap=vOrt.xz, gp=ap/1.5, gf=fract(gp), gi=floor(gp); float gz=wh(mod(gi,512.0)+7.0), gfu=smoothstep(.0,.012,min(min(gf.x,1.0-gf.x),min(gf.y,1.0-gf.y))); float gn=exp(-length(vViewPosition)*.05); gfu=mix(.97,gfu,gn);
    float ri=abs(wf(ap*.7+gz*9.0)-.5), riss=smoothstep(.007,.002,ri)*step(.72,gz); diffuseColor.rgb*=mix(.80,1.12,gz)*mix(.72,1.12,wf(ap*.21))*mix(.45,1.0,gfu)*(1.0-riss*.5); diffuseColor.rgb*=1.0-.28*smoothstep(.66,.90,wf(ap*3.1+2.0)+.12*wn(ap*19.0))*gn;
    float pf=wf(ap*vec2(.14,.12)+77.0); wNass=smoothstep(.67,.68,pf); float saum=max(wNass,smoothstep(.54,.67,pf)); diffuseColor.rgb*=mix(1.0,.5,saum); wRest=1.0-.5*saum; wHub=-(1.0-gfu)*.008-riss*.004;`,
  // Wüstensand: Windrippeln, Mulden, Fußspuren · geharkter Kies: Bahnen, um einzelne Punkte zu Ringen gezogen (plan.boden.art)
  sand: `vec2 ap=vOrt.xz; float sn=exp(-length(vViewPosition)*.045), sg=wf(ap*.11), sw=wf(ap*.37+4.0); float rq=dot(ap,vec2(.80,.60))*7.5+wf(ap*.55)*9.0, ri=.5+.5*sin(rq*2.4+sin(rq*1.2)*.4), ra=smoothstep(.36,.60,wf(ap*.23+19.0));
    vec2 fp=ap/vec2(.62,.78), fi=floor(fp), ff=fract(fp)-.5-(vec2(wh(fi),wh(fi+7.0))-.5)*.4; float spur=step(.60,wh(fi+31.0))*smoothstep(.20,.08,length(ff*vec2(1.9,1.0)))*(1.0-ra*.8);
    diffuseColor.rgb*=mix(.84,1.14,sg)*mix(.92,1.08,sw)*(1.0-(1.0-ri)*ra*.27*sn)*(1.0-spur*.20*sn)*mix(1.0,.88+.24*wh(floor(ap*160.0)),sn*sn); wHub=(ri*ra*.020-spur*.016+sw*.02)*sn;`,
  kies: `vec2 ap=vOrt.xz; float sn=exp(-length(vViewPosition)*.05); vec2 kz=ap/9.0, ki=floor(kz), km=(ki+.5+(vec2(wh(ki+3.0),wh(ki+11.0))-.5)*.5)*9.0; float kd=length(ap-km), kr=1.3+1.3*wh(ki+5.0), ring=step(.45,wh(ki+17.0))*smoothstep(kr,kr-.02,kd);
    float bahn=mix(ap.x+.04*wn(ap*.8),kd,ring)/.13, rille=abs(fract(bahn)-.5)*2.0, korn=wh(floor(ap*95.0)), kg=wf(ap*.17); float naht=smoothstep(.0,.05,abs(kd-kr))*step(.45,wh(ki+17.0))+step(wh(ki+17.0),.45);
    diffuseColor.rgb*=mix(.90,1.10,kg)*mix(1.0,.80+.28*rille,sn)*mix(1.0,.86+.28*korn,sn)*mix(.86,1.0,mix(1.0,naht,sn)); wHub=(rille*.014+korn*.004)*sn;`,
  // ---- Gepflegte Bauten (src/buildings/orte/) ----
  sauber: `diffuseColor.rgb*=mix(.86,1.05,wg)*mix(.94,1.03,wk)*mix(1.0,.80,wu2*.7)*mix(1.0,.88,wl*.5);`,
  marmor: `vec2 mp=oben>.5?vOrt.xz:wu, mc=mp/vec2(.9), mf=fract(mc), mi=mod(floor(mc),512.0); float mn=exp(-length(vViewPosition)*.06), fu=smoothstep(.0,.010,min(min(mf.x,1.0-mf.x),min(mf.y,1.0-mf.y))), ad=abs(wf(mp*.9+wh(mi)*11.0)-.5+(wn(mp*6.0)-.5)*.05);
    diffuseColor.rgb*=mix(.90,1.05,wh(mi+3.0))*mix(1.0,.72,smoothstep(.035,.0,ad)*.6)*mix(.93,1.03,wk)*mix(1.0,mix(.62,1.0,fu),mn*step(.3,oben));`,
  kacheln: `float kq=abs(localN.x)>.5?vOrt.z:vOrt.x; vec2 kp=oben>.5?vOrt.xz/.3:vec2(kq/.2,vOrt.y/.1), kf=fract(kp), ki=mod(floor(kp),512.0); float kn=exp(-length(vViewPosition)*.10), kr=oben>.5?.018:.03, ku=smoothstep(.0,kr,min(kf.x,1.0-kf.x))*smoothstep(.0,oben>.5?kr:kr*2.0,min(kf.y,1.0-kf.y));
    diffuseColor.rgb*=mix(.93,1.04,wh(ki+3.0))*mix(1.0,mix(.55,1.0,ku),kn)*mix(.90,1.03,wk)*mix(.94,1.02,wg);`,
  quader: `float qk=abs(localN.x)>.5?vOrt.z:vOrt.x; vec2 qb=oben>.5?vOrt.xz/vec2(1.0,.62):vec2(qk/1.15,vOrt.y/.46); qb.x+=.5*mod(floor(qb.y),2.0); vec2 qf=fract(qb), qi=mod(floor(qb),512.0); float qn=exp(-length(vViewPosition)*.03), qu=smoothstep(.0,.020,min(qf.x,1.0-qf.x))*smoothstep(.0,.045,min(qf.y,1.0-qf.y)); qu=mix(1.0,mix(.93,qu,qn),max(oben,step(abs(localN.y),.5)));
    diffuseColor.rgb*=mix(.86,1.08,wh(qi+5.0))*mix(.80,1.06,wg)*mix(.92,1.05,wk)*mix(.55,1.0,qu)*mix(1.0,.74,wu2)*mix(1.0,.72,wl*.7); wHub=(qu-1.0)*.010*qn;`,
  parkett: `if(oben>.5){ vec2 pp=vOrt.xz/vec2(.11,.95); pp.y+=wh(vec2(floor(pp.x),3.0)); vec2 pf=fract(pp), pi=mod(floor(pp),512.0); float pn=exp(-length(vViewPosition)*.09); diffuseColor.rgb*=mix(.74,1.16,wh(pi))*mix(1.0,mix(.55,1.0,smoothstep(.0,.05,min(pf.x,1.0-pf.x))*smoothstep(.0,.008,min(pf.y,1.0-pf.y))),pn); } diffuseColor.rgb*=mix(.90,1.05,wg);`,
  stoff: `diffuseColor.rgb*=mix(.62,1.12,wg)*mix(.80,1.08,wk)*mix(1.0,.6,wu2*.8);`,
  // Lackiertes Blech: gleichmäßiger Lack, Straßenstaub unten, dünner Schmutzfilm
  lack: `float staub=smoothstep(.75,.05,vOrt.y+(wk-.5)*.35)*.55+wl*.10; diffuseColor.rgb*=mix(.94,1.04,wk); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.115,.088),staub*.7); wRest=1.0+staub*1.1;`,
  // Gestrichenes Holz: Farbe über der Maserung, an rauen Stellen bis aufs Holz abgewittert
  anstrich: `float ab=smoothstep(.70,.73,wf(wu*vec2(8.0,1.9)+vZus.y*40.0)+.16*(wu2-.3)+.12*(wg-.5)); diffuseColor.rgb*=mix(.80,1.08,wk)*mix(1.0,.74,wl*.6)*mix(1.0,.66,wu2*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.145,.105)*mix(.7,1.2,wk),ab); wRest=1.0+ab*.4; wHub=-ab*.002;`,
  rost: `wRost=smoothstep(.40,.60,wk*.5+wg*.42+wu2*.12+(vZus.y-.5)*.2+wl*.06); vec3 rf=mix(vec3(.055,.028,.017),vec3(.135,.064,.032),wf(wu*17.0)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(.7,1.0,wk),rf,wRost);`,
  // Scheiben: dunkler Raum dahinter (Rückwand, Boden, helle Kante), Staub, eingeschlagene Stücke
  glas: `wLoch=step(.62,vZus.y)*smoothstep(.40,.43,wn(wu*3.7+vZus.y*40.0)+.25*wn(wu*11.0));
    vec3 vr=normalize(vWelt-cameraPosition); vec2 rq=wu+vec2(dot(vr.xz,vec2(.8,-.6)),vr.y)*1.6/max(.35,abs(dot(normalize(vNormal),normalize(vViewPosition)))); float rm=.4+.6*wn(rq*1.3+vZus.y*30.0); rm*=smoothstep(-1.2,.6,rq.y-wu.y+.3);
    diffuseColor.rgb=mix(vec3(.012,.012,.011),vec3(.060,.055,.047),rm*rm); wStaub=.08+.5*wk*wk+.25*smoothstep(.25,.0,abs(fract(wu.y*1.0)-.0)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.185,.155),(1.0-wLoch)*wStaub*.55); diffuseColor.rgb*=1.0-wLoch*.6;`,
};
const ZUFALL = 'zufallObj()', ZUFALL_GLSL = `
float zufallObj(){ vec4 o=vec4(0.0,0.0,0.0,1.0);
  #ifdef USE_INSTANCING
    o=instanceMatrix*o;
  #endif
  return fract(sin(dot(floor((modelMatrix*o).xz*3.0),vec2(12.99,78.23)))*437.58); }`;

/** Von game/geraeteClient.js gesetzt: Räume mit ausgeschaltetem Licht und Fensterscheiben, die herausgeschossen sind (Quader in Weltkoordinaten). */
export const RAUM_MAX = 12, BRUCH_MAX = 40, raumU = { uDunkelN: { value: 0 }, uDunkelA: { value: new Float32Array(RAUM_MAX * 3) }, uDunkelB: { value: new Float32Array(RAUM_MAX * 3) }, uBruchN: { value: 0 }, uBruchA: { value: new Float32Array(BRUCH_MAX * 3) }, uBruchB: { value: new Float32Array(BRUCH_MAX * 3) } };
const DUNKEL_GLSL = `uniform int uDunkelN; uniform vec3 uDunkelA[${RAUM_MAX}], uDunkelB[${RAUM_MAX}];
float imDunkeln(vec3 p){ for(int i=0;i<${RAUM_MAX};i++){ if(i>=uDunkelN) break; if(all(greaterThan(p,uDunkelA[i]))&&all(lessThan(p,uDunkelB[i]))) return 1.0; } return 0.0; }
`;
/** Leuchtende Teile einer Lampe: gehen mit dem Raumlicht aus. */
export function lampenlicht(mat) {
  mat.customProgramCacheKey = () => 'lampenlicht';
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, raumU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;').replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
      #else
        vWelt=(modelMatrix*vec4(transformed,1.0)).xyz;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;\n' + DUNKEL_GLSL).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.0-.97*imDunkeln(vWelt);'); };
}

/** surf = Ebene, kachel = Wiederholungen je Meter, staerke = Normalenstärke, farbe = Anteil der Texturfarbe,
 *  kanten = blank geriebene Kanten (Metall), spiegel = Spiegelungen im Bildraum,
 *  wetter = Verwitterung (nur für Geometrie aus src/buildings/baukasten.js: braucht die Attribute uv in Millimetern und „zusatz“; kachel dort auch [quer, längs]). */
export function finishSurface(mat, { surf = 'polymer', kachel = 1, staerke = 1, farbe = 1, kanten = 0, spiegel = false, wetter = null } = {}) {
  const [KU, KV] = Array.isArray(kachel) ? kachel : [kachel, kachel];
  const lay = ebene(surf).toFixed(1), f = (v) => (+v).toFixed(4);
  mat.userData.surf = surf; // auch für Einschläge und Geräusche
  mat.customProgramCacheKey = () => ['oberfl', lay, kachel, staerke, farbe, kanten, spiegel, wetter].join();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, wetter ? raumU : null);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt;' + (wetter ? 'attribute vec4 zusatz; varying vec3 vOrt; varying vec4 vZus; varying vec2 vM; varying float vZf;' : '') + (wetter === 'glas' ? `uniform int uBruchN; uniform vec3 uBruchA[${BRUCH_MAX}], uBruchB[${BRUCH_MAX}];` : '') + ZUFALL_GLSL)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${wetter ? `vOrt=position; vZus=zusatz; vM=uv*.001; vZf=${ZUFALL};` : ''}
        localP=position+${ZUFALL}*7.0; localN=normal;
        #ifdef USE_INSTANCING
          vL2V=mat3(modelViewMatrix)*mat3(instanceMatrix); vWelt=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
        #else
          vL2V=mat3(modelViewMatrix); vWelt=(modelMatrix*vec4(transformed,1.0)).xyz;
        #endif
        ${wetter === 'glas' ? `for(int i=0;i<${BRUCH_MAX};i++){ if(i>=uBruchN) break; if(all(greaterThan(vWelt,uBruchA[i]))&&all(lessThan(vWelt,uBruchB[i]))) gl_Position=vec4(2.0,2.0,2.0,1.0); } /* zerschossene Scheibe */` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 localP; varying vec3 localN; varying mat3 vL2V; varying vec3 vWelt; vec4 obF; vec3 obN;' + TEX_GLSL + (wetter ? WETTER_GLSL + DUNKEL_GLSL + 'float wHub=0.0, wRost=0.0, wLoch=0.0, wStaub=0.0, wFen=0.0, wNass=0.0, wRest=1.0;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${wetter ? `vec2 wu=vM, tk=vec2(${f(KU)},${f(KV)}), tu=wu*tk+vZf*vec2(3.7,1.9); ${wetter === 'holz' ? 'if(vZus.z>.5){ float b=brett(wu).x; tu+=vec2(wh(vec2(b,3.0))*5.0,wh(vec2(b,vZus.y*50.0))*7.0); }' : ''} flaeche(tu,dFdx(wu)*tk,dFdy(wu)*tk,${lay},obF,obN);` : `dreiachs(localP*${f(kachel)},localN,${lay},obF,obN);`}
        diffuseColor.rgb*=mix(vec3(1.0),obF.rgb,${f(farbe)});
        ${kanten ? `vec3 aN=abs(normalize(localN)); float kante=smoothstep(.12,.3,1.0-max(aN.x,max(aN.y,aN.z)))*smoothstep(.75,1.25,obF.r*obF.a)*${f(kanten)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.39),kante);` : ''}
        ${wetter ? `{ vec2 ws=vec2(dot(vOrt,vec3(.720,.072,-.690)),dot(vOrt,vec3(-.380,.862,-.336)))+vZf*31.0; float wg=wf(ws*.62), wk=wf(ws*2.7+5.0), wi=vZus.x, oben=smoothstep(.3,.8,localN.y);
          float wu2=smoothstep(1.05,.0,vOrt.y+(wk-.5)*1.1)*(1.0-wi), wl=smoothstep(.45,.85,wn(vec2(wu.x*3.3+wk*.6,wu.y*.24+3.0)))*(1.0-oben)*(1.0-wi*.7);
          ${WETTER[wetter]} ${wetter === 'asphalt' || wetter === 'gehweg' || wetter === 'sand' || wetter === 'kies' ? '' : 'diffuseColor.rgb*=mix(.62,1.0,smoothstep(-.02,.28,vOrt.y+wi));'} }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*obF.a,.05,1.0);${kanten ? 'roughnessFactor=mix(roughnessFactor,.34,kante);' : ''}${wetter === 'rost' ? 'roughnessFactor=mix(roughnessFactor,.88,wRost);' : wetter === 'glas' ? 'roughnessFactor=mix(roughnessFactor+wStaub*.22,.95,wLoch);' : wetter === 'fassade' ? 'roughnessFactor=mix(roughnessFactor,.09,wFen);' : wetter === 'lack' || wetter === 'anstrich' ? 'roughnessFactor=min(roughnessFactor*wRest,.95);' : wetter === 'asphalt' || wetter === 'gehweg' ? 'roughnessFactor=mix(roughnessFactor*wRest,.05,wNass);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${kanten ? 'metalnessFactor=max(metalnessFactor,kante);' : ''}${wetter === 'rost' ? 'metalnessFactor*=1.0-wRost;' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${wetter ? `{ vec3 P0=dFdx(-vViewPosition),P1=dFdy(-vViewPosition); vec2 S0=dFdx(vM),S1=dFdy(vM); vec3 A=cross(P1,normal),B=cross(normal,P0), Tt=A*S0.x+B*S1.x, Bt=A*S0.y+B*S1.y; float dd=max(dot(Tt,Tt),dot(Bt,Bt)); if(dd>1e-20){ dd=inversesqrt(dd); normal=normalize(normal+(Tt*obN.x+Bt*obN.y)*dd*${f(staerke)}${wetter === 'fassade' ? '*(1.0-wFen)' : wetter === 'asphalt' || wetter === 'gehweg' ? '*(1.0-wNass)' : ''}); } }` : `normal=normalize(normal+normalize(vL2V[0])*obN.x*${f(staerke)}+normalize(vL2V[1])*obN.y*${f(staerke)}+normalize(vL2V[2])*obN.z*${f(staerke)});`}${['putz', 'beton', 'holz', 'anstrich', 'stroh', 'stein', 'klinker', 'fassade', 'asphalt', 'gehweg', 'quader', 'sand', 'kies'].includes(wetter) ? `
        { vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition),a=cross(Y,normal),b=cross(normal,X); float d=dot(X,a); vec2 h=clamp(vec2(dFdx(wHub),dFdy(wHub)),-.02,.02); if(abs(d)>1e-12) normal=normalize(abs(d)*normal+sign(d)*(h.x*a+h.y*b)*exp(-length(vViewPosition)*.05)); }` : ''}`)
      .replace('#include <opaque_fragment>', wetter ? 'if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<4000.0)) outgoingLight=diffuseColor.rgb*.3; outgoingLight=min(outgoingLight,vec3(14.0));\n#include <opaque_fragment>' : '#include <opaque_fragment>') // einzelne ungültige Bildpunkte würden im Bloom das ganze Bild verderben, die Sonne in einer Pfütze die Umgebungskarte
      .replace('#include <aomap_fragment>', wetter ? `#include <aomap_fragment>
        /* Räume: hell genug für die fast feste Belichtung in render/grafik.js */ { float dunkel=vZus.x>.5&&uDunkelN>0?imDunkeln(vWelt):0.0, wo=mix(1.0,.40,vZus.x)*(1.0-.5*dunkel); ${wetter === 'glas' ? 'wo*=1.0-wLoch*.8;' : ''} reflectedLight.indirectDiffuse*=wo*mix(vec3(1.0),vec3(1.25,1.0,.72),vZus.x); reflectedLight.indirectSpecular*=wo;
          float lampe=step(.72,vZus.x)*step(vZus.x,.88)*(1.0-dunkel); if(lampe>.5){ float hoch=dot(normal,normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz)), etage=floor((vOrt.y-.1)/3.4), alt=step(.78,vZus.x); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.8,1.58,1.26)*mix(.25+.03*hoch,.20+.11*hoch+.10*fract((vOrt.y-.1)/3.4)*(1.0-abs(hoch)),alt)*mix(1.35,mix(1.0,1.45,wh(vec2(etage,vZf*57.0))),alt); } } // Deckenlampen der Stadthäuser, ohne echte Lichtquellen
` : '#include <aomap_fragment>');
    // Haut: Licht läuft rötlich über die Schattengrenze. Stoff: Fasern am Rand fangen das Himmelslicht, Figuren wirken runder
    if (!wetter && surf === 'haut') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS>0
      { float hl=dot(normal,directLight.direction), hw=max(hl+.4,0.0)/1.4-max(hl,0.0); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.85,.26,.14)*directLight.color*max(hw,0.0)*.42; }
      #endif`);
    if (!wetter && surf === 'stoff') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float sr=1.0-clamp(dot(normal,geometryViewDir),0.0,1.0); reflectedLight.indirectDiffuse*=1.0+sr*sr*sr*1.1; }');
    if (spiegel) mitSpiegelung(sh, 'vWelt');
  };
}
