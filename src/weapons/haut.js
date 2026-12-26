// Oberflächen der Waffen-Skins. Je Satz ein Stück GLSL, das am Ende des Werkstoff-Shaders aus baukasten.js Farbe, Rauheit, Metall, Leuchten und Normale
// neu bestimmt. Form, Fugen (Umgebungsverdeckung) und Kantenabrieb der Waffe bleiben, damit man jede Waffe weiter erkennt. Keine Bilddateien.
// Die Waffe wird dafür nicht neu gebaut: weaponModel(id, auf, satz) tauscht nur die Materialien (satzMaterial). Aufsätze bekommen den Skin so von selbst.
import * as THREE from 'three';

/** Laufende Zeit aller Skins in Sekunden (Glut, Blitze, Atem). main.js zählt sie hoch, stehend ist alles ruhig. */
export const hautZeit = { value: 0 };
/** Welt, in der man gerade ist (Nummer in WELTEN), für den Satz „Zwischen den Welten“. */
export const hautWelt = { value: 0 };
export const WELTEN = { insel: 0, fjord: 1, mesa: 2, delta: 3, stadt: 4, viertel: 4, himeji: 5, luxor: 6, wiesn: 7, weisseshaus: 8, bank: 8, louvre: 8, reichstag: 8, grandcentral: 8, ahrweiler: 9, calvarienberg: 9, alcatraz: 10 };
export const WELT_ZAHL = 11;
const weltSicht = []; // h2 der gemeinsamen Materialien von „Zwischen den Welten“ (Waffen der anderen, Vorschau)
/** Karte gewechselt: „Zwischen den Welten“ zeigt sie überall. */
export function setzeWelt(karte) { hautWelt.value = WELTEN[karte] ?? 0; for (const h of weltSicht) h.y = h.z = hautWelt.value; }

const HILFE = `
uniform float uSkinZeit,uZier; uniform vec3 uFern[2]; uniform vec2 uLang; uniform vec4 uH1,uH2;
float hh(float x){ return fract(sin(x*127.1)*43758.5453); }
vec2 h22(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb3(vec3 p){ return .55*vn3(p)+.29*vn3(p*2.03+5.)+.16*vn3(p*4.1+11.); }
float lin_(float d,float w){ float f=fwidth(d); return 1.-smoothstep(w-f,w+f,abs(d)); }
// nächste Zelle: x Abstand zur Grenze, yz Zufall der Zelle, w Abstand zum Punkt
vec4 zelle(vec2 q){ vec2 g=floor(q),f=fract(q),mg,mr; float a=9.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 e=vec2(i,j),r=e+.15+.7*h22(g+e)-f; float d=dot(r,r); if(d<a){a=d;mr=r;mg=e;} }
  float b=9.; for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){ vec2 e=mg+vec2(i,j),r=e+.15+.7*h22(g+e)-f; vec2 u=r-mr; if(dot(u,u)>1e-4) b=min(b,dot(.5*(mr+r),normalize(u))); } return vec4(b,h22(g+mg+17.),sqrt(a)); }
// Funkeln: winzige Flitter, die je nach Blickrichtung aufblitzen
float flitter(vec3 p,vec3 V,float s,float anteil){ vec3 i=floor(p*s); float h=h13(i); vec3 k=normalize(vec3(h13(i+3.),h13(i+7.),h13(i+13.))-.5); float g=pow(abs(dot(k,V)),24.); return step(1.-anteil,h)*g; }
float karo(vec2 q){ vec2 a=abs(fract(q)-.5); return a.x+a.y-.5; }
// Wellenmuster (Seigaiha): 0 Linie … 1 Fläche
float wellen(vec2 q){ q/=15.; float J=floor(q.y*4.),d=.5; for(int k=0;k<2;k++){ float j=J-1.+float(k),v=.5*mod(j,2.); vec2 z=vec2(fract(q.x+v)-.5,q.y-j*.25); float a=length(z); if(a<.5){ d=a; break; } } float x=abs(fract(d*6.)-.5),w=fwidth(d*6.); return smoothstep(.07-w,.07+w,x); }
// Überlappende Schuppen, Spitze nach hinten: xy Ort in der Schuppe, z Abstand zur Schuppe davor (0 = direkt an ihrer Kante), w Zufall
vec4 schuppe(vec2 q){ q=vec2(q.y,-q.x); float J=floor(q.y*4.),da=.5; vec4 o=vec4(0.); for(int k=0;k<2;k++){ float j=J-1.+float(k),v=.5*mod(j,2.); vec2 z=vec2(fract(q.x+v)-.5,q.y-j*.25); float a=length(z); if(a<.5||k==1){ o=vec4(z,da,h22(vec2(floor(q.x+v),j)).x); break; } da=a-.5; } return o; }
vec3 regen(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
float dichte(vec3 q){ vec3 u=(q-uAoA)*uAoB; if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.)))) return 0.; return texture(uAO,u).r; }
`;

// Je Satz: setzt c (Farbe), r (Rauheit), m (Metall), e (Leuchten), kn (Kippung der Normalen im Raum der Waffe).
// Gegeben: p Ort in mm, q Ort auf der Fläche (längs, quer) in mm, n Normale, V Blickrichtung zum Auge, l Lage 0 hinten … 1 Mündung,
// z Zone (0 Metallkörper, 1 Griff, Schaft und Kunststoff, 2 blanke Teile), T Zeit, K Kraft beim Ansehen 0…1, L Lauf (eine Front wandert 0…1), S Schuss-Nachglühen 0…1, f Randlicht
const G = {
  yokai: `
    float w=fb3(p*.017+vec3(0.,0.,T*.012)), w2=fb3(p*.05+w*2.); vec3 gold=vec3(.83,.52,.16);
    if(z<.5){ float s=smoothstep(.47,.56,w); c=mix(vec3(.010,.008,.010),vec3(.17,.004,.004),s); float rd=lin_(w-.515,.0075); c=mix(c,gold,rd*.9); m=rd*.9; r=mix(.11,.28,rd);
      float st=step(.965,h13(floor(p*.8)))*smoothstep(.36,.47,w)*(1.-s); c=mix(c,gold*1.2,st*.8); m=max(m,st*.8); }
    else if(z<1.5){ float g=(1.-wellen(q*.5))*(1.-smoothstep(.10,.38,fwidth(q.x*.2))); float da=smoothstep(.35,.5,w2+.12); c=mix(vec3(.105,.004,.005),gold*.75,g*da*.8); m=g*da*.8; r=mix(.17,.3,g); }
    else { c=gold; m=1.; r=.24; }
    { float k=fb3(p*.03+vec3(0.,-T*.5,T*.2)); float ader=pow(1.-abs(k-.5)*2.,18.); float d=max(K,S*.7); e+=mix(vec3(1.6,.05,.02),vec3(.5,.12,1.9),smoothstep(.4,.6,w2))*ader*d*(z<.5?1.3:.5); }`,
  sternenkarte: `
    float w=fb3(p*.014); vec3 gold=vec3(.86,.62,.28);
    if(z<1.5){ c=mix(vec3(.004,.007,.035),vec3(.020,.022,.12),smoothstep(.35,.65,w)); c+=vec3(.05,.012,.09)*smoothstep(.55,.75,fb3(p*.02+9.)); m=.75; r=.26;
      vec2 a=q/(z<.5?24.:31.),g=floor(a),fr=fract(a); float li=0.,su=0.; vec2 A=.2+.6*h22(g);
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 o=vec2(i,j),B=o+.2+.6*h22(g+o); float d=length(fr-B),hb=h22(g+o+5.).x,tw=.65+.35*sin(T*(1.+3.*hb)+hb*40.); su+=(1.-smoothstep(.028+.03*hb,.05+.04*hb,d))*tw+.16*exp(-d*d*90.)*tw;
        if((i==0)!=(j==0)&&h22(min(g,g+o)*2.+max(g,g+o)).x>.58){ vec2 u=fr-A,v=B-A; float h=clamp(dot(u,v)/dot(v,v),0.,1.); li=max(li,lin_(length(u-v*h),.006)); } }
      vec2 k=q*1.7; vec2 s2=h22(floor(k)); float fein=step(.975,s2.x)*(1.-smoothstep(.15,.45,length(fract(k)-.5)));
      c=mix(c,gold*.7,li*.6); m=mix(m,1.,li); e+=vec3(.9,.95,1.2)*(su*(.55+2.4*K)+fein*.35*(.6+.4*sin(T*2.+s2.y*30.)))+gold*li*(.08+1.5*max(K,S)); }
    else { c=gold; m=1.; r=.22; }`,
  gewitterglas: `
    if(z<.5||z>1.5&&st==4){ vec3 o=vec3(0.); float d=1.; for(int i=0;i<5;i++){ vec3 a=p-V*(3.+float(i)*6.); float w=fb3(a*.03+vec3(T*.05,T*.03,-T*.12)*(1.+K*4.)+fb3(a*.05)*.8); w=smoothstep(.42,.72,w); o+=mix(vec3(.030,.045,.09),vec3(.26,.33,.50),w)*w*d*.45; d*=1.-w*.55; }
      c=vec3(.012,.018,.035)+o; m=.1; r=.05; float ph=floor(T*(1.3+K*7.)),hell=step(.72-.45*K,hh(ph))*exp(-fract(T*(1.3+K*7.))*5.); hell=max(hell,max(S,K*.35)); vec3 a=p-V*9.; float b=abs(fb3(a*vec3(.045,.045,.022)+hh(ph+3.)*40.)-.5); float zack=exp(-b*95.); e+=vec3(.55,.75,1.7)*(zack*3.2*hell+o*hell*1.6)+vec3(.05,.09,.2)*pow(f,3.); }
    else if(z<1.5){ c=vec3(.022,.026,.036)*(1.+.5*fb3(p*.2)); r=.5; m=.1; float x=abs(fract(q.x/19.)-.5); float ku=1.-smoothstep(.06,.075,x); c=mix(c,vec3(.68,.30,.14),ku); m=mix(m,1.,ku); r=mix(r,.27,ku); }
    else { c=vec3(.70,.31,.15); c=mix(c,vec3(.10,.33,.28),smoothstep(.56,.7,fb3(p*.09))*.6); m=.9; r=.3; }`,
  zirkus: `
    float sa=.5+.5*fb3(p*vec3(.5,.5,.07)); vec3 gold=vec3(.90,.60,.20);
    if(z<.5){ float x=q.x/30.,s=abs(fract(x)-.5)-.25,w=fwidth(x); float k=smoothstep(-w,w,s); vec3 rot=vec3(.20,.004,.014),cr=vec3(.010,.008,.030); c=mix(rot,cr,k)*sa; float ko=lin_(s,.022); c=mix(c,gold,ko); m=ko; r=mix(.72,.25,ko); c+=mix(vec3(.5,.04,.06),vec3(.09,.06,.28),k)*pow(f,2.5)*(1.-ko); }
    else if(z<1.5){ c=vec3(.040,.006,.060)*sa; vec2 a=q/17.; a.x+=.5*mod(floor(a.y),2.); vec2 b=fract(a)-.5; float w=atan(b.x,b.y),ra=length(b),so=.19*(.62+.38*cos(5.*w)); float k=1.-smoothstep(so-.02,so+.02,ra); c=mix(c,gold,k); m=k; r=mix(.7,.26,k); c+=vec3(.22,.05,.3)*pow(f,2.5)*(1.-k); e+=gold*k*K*1.2; }
    else { c=gold; m=1.; r=.2; } e+=gold*flitter(p,V,1.4,.03)*(1.+5.*K);`,
  roentgen: `
    // Durchleuchtung: Das Material ist durchsichtig, jede Lage der Waffe legt sich über die vorige, Kanten leuchten (alpha unten)
    float ra=pow(f,1.7); float ti=st==3||st==4?1.:st==10||st==11?2.:0.; c=vec3(.002,.008,.014); e=mix(vec3(.010,.060,.105),vec3(.42,.86,1.0),ra)*(.75+.25*sin(gl_FragCoord.y*1.7)); if(ti==1.) e=mix(vec3(.10,.24,.32),vec3(.8,1.05,1.1),ra); if(ti==2.) e=mix(vec3(.75,.30,.06),vec3(1.5,.85,.3),ra);
    float sc=exp(-pow((l-L)*26.,2.))*step(.001,L)*step(L,.999); e+=vec3(.35,1.5,1.3)*sc+vec3(.1,.5,.7)*S*.5; r=.2; m=0.; diffuseColor.a=clamp((ti>0.?.72:.27)+.70*ra+sc*.5-.10*K,0.,1.);`,
  spieluhr: `
    vec3 gold=vec3(.90,.62,.27); vec2 a=vec2(q.x/46.,q.y/40.); vec2 b=vec2(fract(a.x)-.5,a.y-.55); float ra=length(b*vec2(1.,.87)),wi=atan(b.y,b.x);
    float gui=.5+.5*sin(wi*36.+sin(ra*60.)*1.4);
    if(z<.5){ vec3 el=vec3(.62,.54,.40),pe=vec3(.006,.085,.11); float feld=smoothstep(.355,.345,ra); c=mix(pe,el,feld)*(.72+.42*gui); r=.09; m=.12; float li=max(lin_(ra-.35,.012),lin_(ra-.31,.005)); vec2 u=vec2(abs(b.x)-.5,b.y); float ra2=abs(length(u)-.12-.02*sin(wi*6.)); li=max(li,lin_(ra2,.010)*(1.-feld)); float bl=lin_(ra-.17-.075*abs(sin(wi*2.5)),.008)*feld; li=max(li,bl); c=mix(c,vec3(.38,.02,.05),step(ra,.17+.075*abs(sin(wi*2.5)))*feld*(.75)*(1.-bl)); c=mix(c,gold,li); m=mix(m,1.,li); r=mix(r,.22,li); }
    else if(z<1.5){ c=vec3(.006,.060,.080)*(.6+.7*(.5+.5*sin(q.x*.9+sin(q.y*.35)*2.))); r=.1; m=.15; float k=lin_(karo(q/24.),.011); vec2 y=fract(q/24.+.5)-.5; float pu=1.-smoothstep(.05,.07,length(y)); c=mix(c,gold,max(k,pu)); m=mix(m,1.,max(k,pu)); r=mix(r,.24,max(k,pu)); }
    else { c=gold; m=1.; r=.2; } e+=gold*K*.10*gui;`,
  drachenei: `
    float at=.5+.5*sin(T*1.7-l*3.); vec4 u=schuppe(q/(z<.5?25.:17.)); float a=length(u.xy),ho=smoothstep(0.,.20,u.z),ka=smoothstep(.40,.47,a),ir=dot(n,V);
    if(z<1.5){ c=mix(vec3(.002,.055,.040),vec3(.012,.23,.10),u.w*.55+.45*smoothstep(.1,.5,a)); c=mix(c,vec3(.02,.20,.34),pow(1.-clamp(ir,0.,1.),2.)*.7); if(z>.5) c=mix(c,vec3(.022,.010,.010),.80); c*=mix(.22,1.,ho); c=mix(c,vec3(.52,.36,.10),ka*(z<.5?.75:.30)); r=mix(.5,.20,ho); m=mix(.35,.8,ka); kn.y+=u.x*1.1; kn.z+=.35*smoothstep(.1,.5,a);
      float glu=(1.-smoothstep(0.,.10,u.z))*(.12+.22*at+2.6*max(K,S)); e+=vec3(1.5,.36,.04)*glu*smoothstep(.50,.68,fb3(p*.022+vec3(0.,0.,T*.05))+.05+.22*K); }
    else { c=vec3(.52,.36,.14); m=.95; r=.34; c*=.7+.5*fb3(p*.12); }`,
  startbahn: `
    float hoch=clamp((q.y+10.)/70.,0.,1.);
    if(z<.5){ c=vec3(.62,.64,.66)*(.92+.12*fb3(p*vec3(.4,.4,.03))); m=.88; r=.24; vec2 b=vec2(38.,26.),g=floor(q/b),u=abs(fract(q/b)-.5)*b; float fu=max(lin_(b.x*.5-u.x,.28),lin_(b.y*.5-u.y,.28)); vec2 ni=vec2(b.x*.5-u.x-2.6,b.y*.5-u.y-2.6); vec2 t=q/4.2; float re=min(abs(ni.x),abs(ni.y)); vec2 tn=(fract(t)-.5)*4.2; float ho=abs(ni.x)<abs(ni.y)?length(vec2(ni.x,tn.y)):length(vec2(tn.x,ni.y)); float nie=1.-smoothstep(.62,.95,ho); c*=mix(1.,.90+.16*h22(g).x,1.); c=mix(c,vec3(.03),fu*.8); c=mix(c,vec3(.80),nie*.8); kn+=n.x*vec3(0.); r=mix(r,.5,fu);
      float ba=abs(q.y-33.); float bl=1.-smoothstep(4.4,4.7,ba); c=mix(c,vec3(.015,.10,.42),bl); m=mix(m,.1,bl); float ro=1.-smoothstep(1.,1.25,abs(q.y-26.8)); c=mix(c,vec3(.62,.03,.02),ro); m=mix(m,.1,ro); vec2 fe=vec2((fract(q.x/9.)-.5)*9.,q.y-33.); float ov=length(max(abs(fe)-vec2(.7,1.1),0.))-1.1; float fen=(1.-smoothstep(-.1,.25,ov))*step(.12,l)*step(l,.86); c=mix(c,vec3(.01,.02,.04),fen); r=mix(r,.05,fen); e+=vec3(1.,.78,.42)*fen*(.25+1.3*K)*step(.35,h22(vec2(floor(q.x/9.),3.)).x); }
    else if(z<1.5){ float s=smoothstep(-.03,.03,abs(fract((q.x+q.y)/22.)-.5)-.25); float en=step(.80,fract(q.x/140.+.12)); vec3 gr=vec3(.045,.05,.06)*(.8+.5*fb3(p*.3)); vec3 wa=mix(vec3(.02),vec3(.85,.50,.01),s); c=mix(gr,wa,en); r=mix(.6,.38,en); m=0.; }
    else { c=vec3(.75); m=1.; r=.12; } e+=vec3(1.,.15,.05)*exp(-pow((l-fract(T*.7))*24.,2.))*K*.7;`,
  kommtwieder: `
    vec3 w=vec3(fb3(p*.045+T*.35),fb3(p*.045+7.+T*.3),fb3(p*.045+13.-T*.3))-.5; float fl=max(K,uH2.x);
    c=vec3(.50,.52,.55); m=1.; r=.085; kn=w*(.10+1.5*fl);
    if(fl<.98){ float ri=1.-fl; if(z<.5){ float x=q.x/44.,u=fract(x)-.5; float ko=smoothstep(.40,.425,abs(u)); float ry=sin(q.y*.40); c=mix(c,vec3(.055,.06,.07),ko*ri*.9); r=mix(r,.42,ko*ri); kn.y+=ry*.22*(1.-ko)*ri; kn.z-=u*.7*(1.-ko)*ri; float ku=lin_(length(vec2((abs(u)-.465)*44.,mod(q.y,14.)-7.))-1.5,.45); c=mix(c,vec3(.8),ku*ri); }
      else if(z<1.5){ float ry=sin(q.x*.60); c=mix(c,vec3(.035,.037,.042),ri*.94); r=mix(r,.33,ri); kn.z-=ry*.55*ri; } }
    float sc=exp(-pow((l-(.5+.5*sin(T*1.1)))*20.,2.)); e+=vec3(1.7,.03,.015)*sc*(.14+S*1.4)*step(z,.5)*(1.-fl)+vec3(.05,.07,.1)*pow(f,3.)*fl;`,
  himmel: `
    vec3 gold=vec3(.95,.66,.22);
    if(z<.5){ float g=fb3(p*vec3(.03,.03,.012)+2.); vec3 tu=mix(vec3(.003,.15,.18),vec3(.03,.42,.42),smoothstep(.35,.68,g)); c=tu; m=.35; r=.13; vec4 k=zelle(q/11.); float di=smoothstep(.50,.56,fb3(p*.018+4.)); vec3 nk=vec3(k.y-.5,k.z-.5,h22(k.yz*91.).x-.5); vec3 R=reflect(-V,normalize(n+nk*.9)); float bl=pow(.5+.5*sin(dot(R,vec3(7.,11.,5.))+k.y*20.),7.); vec3 dia=vec3(.42,.58,.66)*(.25+.6*k.z)+regen(k.y+dot(R,vec3(.6)))*.16; c=mix(c,dia,di); r=mix(r,.05,di); m=mix(m,.55,di); e+=di*(vec3(.75,.95,1.)*bl*(.75+2.*K)); float ra=lin_(fb3(p*.018+4.)-.53,.008); c=mix(c,gold,ra); m=mix(m,1.,ra); }
    else if(z<1.5){ vec2 a=q*.052,s=vec2(1.,1.732),A=mod(a,s)-s*.5,B=mod(a-s*.5,s)-s*.5; vec2 k=dot(A,A)<dot(B,B)?A:B; vec2 id=a-k; float d=.5-max(abs(k.x),dot(abs(k),vec2(.5,.866))); float sch=step(.66,h22(floor(id*3.+.5)).x); c=mix(vec3(.62,.62,.58),gold*.85,sch); m=sch; r=.28; float na=1.-smoothstep(.018,.035,d); c=mix(c,vec3(.02,.20,.22),na); }
    else { c=gold; m=1.; r=.17; } e+=vec3(1.,.95,.8)*flitter(p,V,1.1,.04)*(1.2+4.*K);`,
  nachtschicht: `
    vec3 gold=vec3(.92,.64,.24); float na=.5+.5*fb3(p*.55);
    if(z<.5){ c=vec3(.60,.57,.51)*(.76+.28*na); r=.46; m=0.; float bo=abs(q.y-22.-7.*sin(q.x*.075)); float nt=lin_(bo-13.,.35)*step(.45,fract(q.x/3.4)); c=mix(c,vec3(.55,.38,.12),nt); vec2 u=vec2(fract(q.x/9.)-.5,(q.y-22.-7.*sin((floor(q.x/9.)+.5)*9.*.075))/9.); float zei=0.; for(int i=0;i<3;i++){ float o=float(i-1)*1.05; vec2 v=u-vec2(0.,o); float d=length(v); float ra=.34-.07*abs(float(i-1)); if(d<ra){ zei=1.; vec3 k=normalize(vec3(v*2.6,1.)); float fa=floor((atan(v.y,v.x)+3.1416)/.785); vec3 R=reflect(-V,normalize(n+vec3(0.,k.y,-k.x)*.9)); float b=pow(.5+.5*sin(fa*2.4+dot(R,vec3(9.,7.,11.))),4.); vec3 f1=i==1?vec3(.80,.02,.04):vec3(.65,.75,.9); c=f1*(.25+.6*b); r=.06; m=.3; e+=f1*pow(b,3.)*(.9+2.5*K); } } }
    else if(z<1.5){ c=vec3(.012,.012,.014)*(.8+.4*na); r=.30; float s=abs(fract(q.x/34.)-.5); float ro=lin_(s-.05,.012),we=lin_(s-.11,.012); c=mix(c,vec3(.40,.01,.02),ro); c=mix(c,vec3(.02,.30,.34),we); e+=(vec3(1.6,.04,.16)*ro+vec3(.03,1.0,1.2)*we)*(.45+1.2*K); }
    else { c=mix(vec3(.75),gold,.55); m=1.; r=.12; }`,
  ausverkauft: `
    if(z<.5){ float t=l*1.25+.10*sin(q.y*.05)+.12*fb3(p*.012); vec3 a=vec3(.86,.12,.38),b=vec3(.42,.16,.72),d=vec3(.12,.45,.82),g=vec3(.95,.55,.20); c=mix(g,a,smoothstep(.05,.40,t)); c=mix(c,b,smoothstep(.45,.75,t)); c=mix(c,d,smoothstep(.8,1.15,t)); float ko=h13(floor(p*1.6)); c*=c*(.5+.8*ko)+.06; m=.65; r=.28+.2*ko; vec3 i=floor(p*1.6); kn=(vec3(h13(i+1.),h13(i+5.),h13(i+9.))-.5)*.75; e+=(c*1.4+.35)*flitter(p,V,1.6,.30)*(1.7+4.*K); }
    else if(z<1.5){ // geknüpfte Freundschaftsbänder
      float ba=floor(q.x/16.); vec2 u=vec2(mod(q.x,16.)-8.,q.y); vec2 kq=vec2(u.x,u.y+abs(u.x)*.9)/2.3; float re=floor(kq.y); float f1=hh(mod(re+floor(hh(ba)*5.),5.)+3.+floor(hh(ba+7.)*3.)*5.); vec3 k=regen(f1*1.7+.08*ba)*.72+.03; float kn2=1.-pow(abs(fract(kq.y)-.5)*2.,3.)*.6; float kx=1.-pow(abs(fract(kq.x)-.5)*2.,4.)*.35; c=k*k*kn2*kx*1.1; r=.85; m=0.; float s=smoothstep(7.2,7.7,abs(u.x)); c=mix(c,vec3(.02),s); }
    else { c=vec3(.92,.50,.40); m=1.; r=.2; e+=vec3(1.,.7,.6)*flitter(p,V,1.2,.08)*(1.+3.*K); }`,
  schwur: `
    vec3 gold=vec3(.92,.67,.28);
    if(z<.5){ vec4 k=zelle(q*vec2(.034,.048)); float b=k.x,bl=smoothstep(.060,.078,b); float h=k.y; vec3 g=h<.38?vec3(.005,.035,.36):h<.62?vec3(.34,.004,.012):h<.74?vec3(.62,.28,.012):h<.86?vec3(.004,.17,.13):vec3(.16,.30,.52); float s=.65+.5*fb3(p*.09+k.z*20.); c=mix(vec3(.030,.030,.034),g*s*.7,bl); r=mix(.42,.06,bl); m=mix(.8,0.,bl); float front=smoothstep(.0,.06,L-abs(l-.5)*1.3)*step(.001,L); e+=g*s*bl*(.20+.10*sin(T*1.1+k.z*9.)+2.6*max(K*front,S)+.5*K); kn=vec3(0.,k.y-.5,k.z-.5)*.16*bl; }
    else if(z<1.5){ c=vec3(.50,.49,.46)*(.92+.12*fb3(p*.05)); m=.25; r=.26; float x=abs(fract(q.x/52.)-.5)*52.; float li=max(lin_(x-24.,.5),lin_(x-21.5,.3)); vec2 u=vec2((fract(q.x/52.)-.5)*52.,q.y+2.); float kr=max(step(abs(u.x),1.3)*step(abs(u.y),8.),step(abs(u.y-2.),1.3)*step(abs(u.x),5.)); c=mix(c,gold,max(li,kr)); m=mix(m,1.,max(li,kr)); }
    else { c=gold; m=1.; r=.18; } e+=vec3(1.,.9,.6)*pow(f,3.)*K*.8;`,
  aldente: `
    float nu=0.; vec3 nk=vec3(0.);
    if(z<.5){ float hz=-1.; for(int i=0;i<3;i++){ float fi=float(i),wi=fi*1.15-.75; vec2 a=mat2(cos(wi),sin(wi),-sin(wi),cos(wi))*q; float o=fb3(vec3(a*vec2(.010,.004),fi*9.))*30.; float s=(a.y+o)/7.,u=fract(s)-.5,id=floor(s); if(hh(id+fi*31.)<.55) continue; float ro=sqrt(max(0.,1.-u*u*5.)),ho=ro+1.6*sin((a.x+hh(id)*90.)*.045+fi*2.1); if(ro>.02&&ho>hz){ hz=ho; c=mix(vec3(.62,.34,.07),vec3(.84,.58,.20),hh(id)*.6+.4*ro)*(.06+.94*ro)*(.62+.38*smoothstep(-1.,1.5,ho)); kn=n.x*n.x*vec3(0.,-sin(wi)*0.-cos(wi)*u*2.,sin(wi)*u*2.); } } if(hz<-.99) c=vec3(.16,.012,.006); r=.24; m=0.; nu=1.; }
    else if(z<1.5){ vec2 b=vec2(44.,34.),u=abs(fract(q/b)-.5)*b; float fu=max(lin_(b.x*.5-u.x,.35),lin_(b.y*.5-u.y,.35)); c=vec3(.56,.55,.52)*(.93+.1*h22(floor(q/b)).x); r=.42; m=.05; c=mix(c,vec3(.10),fu*.8); float st=1.-smoothstep(2.,2.3,abs(fract(q.x/88.)*88.-20.)); c=mix(c,vec3(.75,.16,.02),st); }
    else { c=vec3(.86,.42,.10); m=1.; r=.22; }
    // Tomatensoße läuft beim Ansehen von oben über alles
    float so=fb3(p*.035+vec3(0.,T*.10,0.))+.16*fb3(p*vec3(.09,.02,.09)); float ka=max(max(K,S*.45),.16*nu); float ho=clamp((p.y+60.)/150.,0.,1.); float k=smoothstep(.0,.05,ka*1.35+(ho-.75)*.55-so*.95+.10*step(.5,n.y)); vec3 su=mix(vec3(.17,.004,.002),vec3(.34,.018,.004),fb3(p*.12)); float ba=step(.80,h22(floor(q/6.)).x)*(1.-smoothstep(.16,.24,length((fract(q/6.)-.5)*vec2(1.,1.8)))); su=mix(su,vec3(.03,.16,.02),ba); c=mix(c,su,k); r=mix(r,.13,k); m*=1.-k; kn=mix(kn,vec3(0.,so-.5,fb3(p*.05)-.5)*.5,k);`,
  welten: `
    // Eine Front wandert über die Waffe: dahinter die alte, davor die neue Welt, dazwischen der Riss
    float W1=uH2.y,W2=uH2.z,fr=uH2.w; float gr=fr<.001?-1.:l+.07*(fb3(p*.03+T*.3)-.5)-(1.12-fr*1.24); int wi=int((gr>0.?W2:W1)+.5); vec3 gold=vec3(.86,.60,.24); float w=fb3(p*.02),w2=fb3(p*.07+3.);
    float zb=z<.5?1.:0.;
    if(wi==0){ c=mix(vec3(.17,.085,.04),vec3(.30,.17,.08),.5+.5*sin(q.y*1.3+fb3(p*vec3(.05,.05,.012))*18.)); float mo=smoothstep(.44,.58,w+.12*n.y); c=mix(c,mix(vec3(.03,.10,.012),vec3(.13,.24,.03),w2),mo); r=mix(.5,.95,mo); m=0.; }
    else if(wi==1){ vec4 k=zelle(q/15.); c=mix(vec3(.10,.33,.50),vec3(.62,.82,.92),k.y*.6+.3*w2); c=mix(vec3(.92,.97,1.),c,smoothstep(.0,.05,k.x)); r=.08+.2*k.z; m=.1; e+=vec3(.05,.22,.38)*(1.-smoothstep(.0,.10,k.x))*(.6+.4*sin(T+k.z*9.)); kn=vec3(0.,k.y-.5,k.z-.5)*.3; }
    else if(wi==2){ float s=q.y*.17+w*4.; c=mix(vec3(.42,.11,.035),vec3(.72,.36,.16),.5+.5*sin(s*2.2)); c=mix(c,vec3(.80,.62,.42),smoothstep(.86,.95,sin(s*.9))); c*=.8+.35*w2; r=.85; m=0.; kn.y+=.35*cos(s*2.2); }
    else if(wi==3){ float x=q.x/13.,u=fract(x)-.5,id=floor(x); c=mix(vec3(.10,.17,.03),vec3(.34,.38,.09),h22(vec2(id,2.)).x)*(.45+.75*sqrt(max(0.,1.-u*u*3.6))); float kn2=lin_(fract((q.y+30.*hh(id))/46.)-.5,.022); c=mix(c,vec3(.40,.33,.14),kn2); kn.z-=u*1.5; r=.38; m=0.; e+=vec3(.25,1.,.35)*step(.992,h13(floor(p*.5)))*(.5+.5*sin(T*2.+p.z*.3)); }
    else if(wi==4){ c=vec3(.022,.024,.032)*(1.+w2); m=.8; r=.25; vec2 a=q/vec2(24.,15.); float h=h22(floor(a)).x; float b=h<.5?abs(fract(a.y)-.5):abs(fract(a.x)-.5); float li=lin_(b,.035); vec3 ne=h<.3?vec3(1.6,.05,.75):h<.65?vec3(.05,1.1,1.6):vec3(1.5,.6,.05); e+=ne*li*(.55+.25*sin(T*2.5+h*30.)); }
    else if(wi==5){ c=mix(vec3(.010,.014,.075),vec3(.03,.045,.17),w); r=.14; m=.1; vec2 a=q/13.; vec2 g=floor(a),o=.25+.5*h22(g),u=fract(a)-o; float wa=atan(u.y,u.x)+h22(g+3.).x*6.,ra=length(u); float bl=.20+.055*cos(5.*wa); float k=(1.-smoothstep(bl-.015,bl+.015,ra))*step(.45,h22(g+9.).y); c=mix(c,mix(vec3(.90,.42,.52),vec3(.95,.78,.80),ra*4.),k); c=mix(c,gold,(1.-smoothstep(.03,.045,ra))*k); r=mix(r,.5,k); }
    else if(wi==6){ c=mix(vec3(.55,.36,.17),vec3(.74,.54,.29),w)*(.85+.25*w2); r=.8; m=0.; vec2 a=q/vec2(11.,14.),g=floor(a),u=fract(a)-.5; float h=h22(g).x,d; u.x*=.85; if(h<.2) d=abs(length(u)-.22); else if(h<.4) d=max(abs(u.x)-.05,abs(u.y)-.32); else if(h<.6) d=abs(u.y-.16*sin(u.x*14.)); else if(h<.8) d=abs(max(abs(u.x)*1.4+u.y,-u.y)-.22); else d=min(max(abs(u.x),abs(u.y+.1)-.22),abs(length(u-vec2(0.,.2))-.11)); float gl=(1.-smoothstep(.03,.06,d))*step(.45,h22(vec2(g.y,4.)).x); c=mix(c,gold,gl); m=gl; r=mix(r,.25,gl); }
    else if(wi==7){ vec2 a=vec2(q.x/26.+q.y/15.,q.x/26.-q.y/15.); float k=mod(floor(a.x)+floor(a.y),2.); c=mix(vec3(.78,.78,.75),vec3(.02,.22,.62),k); r=.38; m=0.; }
    else if(wi==8){ float s=abs(sin(p.z*.022+p.y*.03+7.*w+1.5*w2)); c=mix(vec3(.74,.72,.68),vec3(.52,.50,.47),w); float ad=1.-smoothstep(.0,.07,s); c=mix(c,gold,ad); m=ad; r=mix(.10,.22,ad); }
    else if(wi==9){ vec2 a=q/vec2(17.,9.); a.x+=.5*mod(floor(a.y),2.); vec2 u=fract(a); float ra=min(min(u.x,1.-u.x)*1.8,min(u.y,1.-u.y)); c=mix(vec3(.05,.055,.075),vec3(.13,.13,.17),h22(floor(a)).x); c*=smoothstep(.0,.12,ra)*.75+.25; r=.5; m=.1; float re=smoothstep(.60,.70,w); vec2 t=fract(q/6.5)-.5; float tr=(1.-smoothstep(.36,.44,length(t)))*re; c=mix(c,vec3(.16,.015,.10)*(1.-length(t-.12)),tr); r=mix(r,.2,tr); }
    else { c=mix(vec3(.24,.25,.25),vec3(.32,.33,.32),w2); float ro=smoothstep(.45,.62,w+.2*w2-.06); c=mix(c,mix(vec3(.20,.055,.018),vec3(.42,.16,.045),w2),ro); r=mix(.42,.95,ro); m=.7*(1.-ro); }
    if(z>1.5){ c=mix(c,gold,.8); m=1.; r=.22; e*=.2; } c*=mix(1.,.62,step(.5,z)*step(z,1.5));
    float ri=exp(-abs(gr)*75.)*step(.001,fr)*step(fr,.999); e+=mix(vec3(.15,.75,1.9),vec3(1.3,.5,1.9),.5+.5*sin(q.x*.1+T*5.))*ri*2.2; float ad=pow(1.-abs(fb3(p*.026+vec3(0.,0.,T*.06))-.5)*2.,30.); e+=vec3(.12,.40,1.3)*ad*(.35+.9*max(K,S));`,
};

const speicher = new WeakMap(), werte = new WeakMap();
/** Bewegliche Werte eines Materials (oder seiner Kopie in der Ich-Ansicht): h1 = Kraft, Lauf, Schuss, Weg (0 da … 1 aufgelöst), h2 = Schmelzen, Welt vorher, Welt nachher, Fortschritt. */
export function hautWerte(mat) { let w = werte.get(mat); if (!w) werte.set(mat, w = { h1: { value: new THREE.Vector4(0, 0, 0, 0) }, h2: { value: new THREE.Vector4(0, 0, 0, 0) } }); return w; }
/** Material eines Waffenteils für einen Satz. lang = [hinten, Mündung] in mm nach vorn. zier = Zierteil: Farbe bleibt, nur Auflösen und Schmelzen wirken. */
export function satzMaterial(mat, satz, lang, zier = false, fern = [0x808080, 0x808080]) {
  if (!G[satz] || !mat.isMeshStandardMaterial || !mat.customProgramCacheKey().startsWith('waffe')) return mat;
  let je = speicher.get(mat); if (!je) speicher.set(mat, je = new Map()); const k = satz + zier; if (je.has(k)) return je.get(k);
  const m = mat.clone(), schluessel = mat.customProgramCacheKey(); m.name = 'haut-' + satz; if (satz === 'roentgen' && !zier) { m.transparent = true; m.depthWrite = false; } m.customProgramCacheKey = () => 'haut-' + satz + schluessel;
  m.onBeforeCompile = function (sh, r) { // this = Material oder seine Kopie in der Ich-Ansicht
    mat.onBeforeCompile.call(this, sh, r); const w = hautWerte(this);
    Object.assign(sh.uniforms, { uSkinZeit: hautZeit, uH1: w.h1, uH2: w.h2, uLang: { value: new THREE.Vector2(...lang) }, uZier: { value: zier ? 1 : 0 }, uFern: { value: fern.map(c => new THREE.Color(c)) } });
    // Schmelzen: Die Waffe sackt zu einem Tropfen in der Hand zusammen
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uH2; uniform float uZier;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if(uH2.x>.001&&uZier>.5) transformed=position*(1.-smoothstep(.05,.45,uH2.x)); else if(uH2.x>.001){ vec3 o=position+uOrt, mi=vec3(0.,.055,-.12); float s=smoothstep(0.,1.,clamp(uH2.x*1.7-length(o-mi)*(-.9)-.45,0.,1.)); s=max(s,smoothstep(.55,1.,uH2.x)); vec3 d=o-mi; float ln=max(length(d),1e-4); vec3 k=mi+d/ln*vec3(.056,.046,.062)*(1.+.13*sin(o.z*60.+uH2.x*9.)+.08*sin(o.y*90.)); k.y-=.02*sin(s*3.14159); transformed=mix(o,k,s)-uOrt;
        #ifndef FLAT_SHADED
          vNormal=normalize(mix(vNormal,normalMatrix*normalize(k-mi),s));
        #endif
        }`);
    if (satz === 'roentgen' && !zier) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>\n', `#include <begin_vertex>
        if(uH2.w>.001){ int si=int(stoff+.5); vec4 a=si==0||si==13?vec4(0.,.030,-.035,.3):si==1||si==12||si==14?vec4(0.,.085,0.,.0):si==2?vec4(0.,.055,-.02,.15):si==3||si==4?vec4(0.,.018,.03,.45):si==7?vec4(0.,0.,.06,.2):si==10||si==11?vec4(-.05,.02,0.,.5):si==5?vec4(0.,-.012,0.,.4):vec4(0.); float s=clamp(uH2.w*1.5-a.w,0.,1.); transformed+=a.xyz*s*s*(3.-2.*s); }\n`);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', HILFE + 'void main() {')
      .replace('#include <normal_fragment_maps>', `
        vec3 hE=vec3(0.),hK=vec3(0.); { vec3 p=lP*1000.,n=gN,c=diffuseColor.rgb,e=vec3(0.),kn=vec3(0.),V=normalize(transpose(vM)*normalize(vViewPosition)); float r=roughnessFactor,m=metalnessFactor,T=uSkinZeit,K=uH1.x,L=uH1.y,S=uH1.z; float z=st<3?0.:(st>4&&st<10)?1.:st<12?2.:3.;
          vec2 q=abs(n.x)>.6?vec2(-p.z,p.y):abs(n.y)>.6?vec2(-p.z,p.x+22.):vec2(p.x+80.,p.y); float l=(-p.z-uLang.x)/(uLang.y-uLang.x), f=1.-clamp(abs(dot(n,V)),0.,1.);
          if(uH2.x>.3) oAO=1.; if(uZier<.5&&(z<2.5${satz === 'roentgen' ? '||true' : satz === 'kommtwieder' ? '||uH2.x>.3' : ''})){ ${G[satz]}
            c=mix(c,mix(c*1.9+.02,vec3(.55),m*.5),clamp(oAb,0.,1.)*${satz === 'roentgen' ? '0.' : '.55'}); }
          else if(uZier>.5){ if(st==14) e+=vColor.rgb*(vColor.rgb*2.2-2.1+2.6*K+2.*S); else if(st==12){ c=c*c*(1.35-.35*c); ${satz === 'drachenei' ? 'if(c.r>c.g*8.){ vec4 u=schuppe(vec2(-p.y,p.x)/6.); c*=mix(.25,1.25,smoothstep(0.,.2,u.z)); r=.22; m=.3; }' : ''} } }
          ${satz === 'roentgen' ? '' : '{ float fe=smoothstep(5.,13.,length(fwidth(lP))*1000.)*(1.-uZier); vec3 u=z>.5&&z<1.5?uFern[1]:uFern[0]; c=mix(c,u,fe*.85); e*=1.-fe*.8; kn*=1.-fe; r=mix(r,.5,fe); }'} // Weit weg flimmert das Muster: dort nur noch Farbe (dieselbe wie in waffeFern.js)
          if(uH1.w>.001){ float a=fb3(p*.05)*.72+.28*h13(floor(p*.6)); float w=uH1.w*1.04; if(a<w) discard; e+=mix(vec3(1.8,.9,.25),vec3(.3,.8,1.9),${['welten', 'kommtwieder', 'sternenkarte'].includes(satz) ? '1.' : '0.'})*(1.-smoothstep(0.,.07,a-w)); }
          diffuseColor.rgb=c; roughnessFactor=clamp(r,.05,1.); metalnessFactor=clamp(m,0.,1.); hE=e; hK=kn; }
        #include <normal_fragment_maps>`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hE;')
      .replace('#include <clearcoat_normal_fragment_begin>', 'normal=normalize(normal+vM*hK);\n#include <clearcoat_normal_fragment_begin>');
  };
  if (satz === 'welten') { const h = hautWerte(m).h2.value; h.y = h.z = hautWelt.value; weltSicht.push(h); }
  je.set(k, m); return m;
}
/** Kopie eines Skin-Materials mit eigenen beweglichen Werten (für Requisiten, die sich unabhängig von der Waffe auflösen). */
export function eigenesMaterial(mat) {
  if (!mat.name.startsWith('haut')) return mat; const m = mat.clone(), k = mat.customProgramCacheKey(); m.customProgramCacheKey = () => k; m.onBeforeCompile = function (sh, r) { mat.onBeforeCompile.call(this, sh, r); }; return m;
}
export const SATZ_GLSL = Object.keys(G);
