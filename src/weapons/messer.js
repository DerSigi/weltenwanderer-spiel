// Messer: das hat man immer dabei (Taste 3 oder mit leeren Händen). Sieben Bauformen, zwölf Klingenmuster, daraus die Liste MESSER für Spind, Shop und Kisten.
// Eigene Entwürfe und Namen, Muster aus dem Shader, keine Bilder. Neues Messer: Eintrag in MESSER, ID in src/net/skinIds.js, Freischaltung in src/game/kosmetik.js.
// Gebaut wird in Millimetern mit der Klinge nach vorn (v) und der Schneide nach unten. Das fertige Modell steht in der Faust:
// Ursprung = oberes Griffende wie bei den Waffen (WEAPONS_CONTRACT.md), Klinge nach oben und leicht nach vorn, Schneide vorn.
import * as THREE from 'three';
import { toon } from '../world/materials.js';
import { werkbank, spiegel, linie } from './baukasten.js';

const NEIGUNG = 68 * Math.PI / 180; // Klinge aus der Waagerechten aufgerichtet

// ---------- Klingenmuster ----------
// f = Farben, rau/metall = Oberfläche, glsl setzt c (Farbe), r (Rauheit), m (Metall). q = Ort auf der Klinge in mm, l = Lage 0…1 bis zur Spitze.
const STAHL = [0xb9bcc0, 0x7e8388, 0xd8dadc];
const G = {
  blank: 'c=mix(A,B,.35*fb(vec2(q.x*.05,q.y*3.))); r=.2+.16*fb(vec2(q.x*.08,q.y*4.));',
  lack: 'c=A*(.85+.3*fb(q*.5)); r=.5; m=.25; float ab=smoothstep(.62,.8,fb(q*.16)+.25*(1.-smoothstep(0.,.1,kante))); c=mix(c,B,ab); r=mix(r,.3,ab); m=mix(m,1.,ab);',
  pixel: 'vec2 z=floor(q/3.2); float n=.6*vn(z*.23)+.4*vn(z*.6+7.); c=n<.42?A:n<.56?B:C; r=.62; m=.05;',
  rost: 'float n=fb(q*.07)+.35*fb(q*.4); float k=smoothstep(.56,.8,n); c=mix(A*.8,mix(B,C,fb(q*.8)),k); r=mix(.36,.92,k); m=mix(1.,.05,k);',
  damast: 'float w=q.y*.42+7.*fb(q*vec2(.022,.06))+1.6*fb(q*.16); float s=smoothstep(.3,.7,.5+.5*sin(w*4.2)); c=mix(B,A,s); r=mix(.42,.2,s);',
  verlauf: 'float g=clamp(l*1.08+.05*sin(q.y*.12)-.02,0.,1.)*3.; c=mix(mix(A,B,smoothstep(0.,1.,g)),mix(C,D,smoothstep(2.,3.,g)),smoothstep(1.,2.,g)); r=.19; m=.85;',
  nebel: 'vec2 w=vec2(fb(q*.03),fb(q*.03+9.)); float n=fb(q*.028+w*2.6), o=fb(q*.05+w*4.+3.); c=mix(A,B,smoothstep(.36,.6,n)); c=mix(c,C,smoothstep(.56,.74,o)); c=mix(c,D,smoothstep(.62,.8,n*o*2.)); r=.16; m=.85;',
  netz: 'vec2 z=q*.075; float a=1e3,b=1e3; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec2 e=floor(z)+vec2(i,j); float d=length(e+.5+.42*sin(6.28*h2(e))-z); if(d<a){b=a;a=d;}else b=min(b,d); } float k=smoothstep(.03,.075,b-a), rg=smoothstep(.02,.07,abs(fract(a*3.2)-.5)); c=mix(B,A*(.75+.5*fb(q*.2)),k*mix(1.,rg,.75)); r=mix(.6,.28,k); m=.7;',
  tiger: 'float w=q.x*.14+q.y*.09+1.9*fb(q*.05)+.5*fb(q*.2), s=smoothstep(.36,.52,.5+.5*sin(w*3.1)); s*=smoothstep(.0,.25,fb(q*.09+4.)-.18); c=mix(B,mix(A,C,fb(q*.06)),s); r=mix(.4,.17,s); m=.88;',
  anlass: 'float n=fb(q*.045+2.*fb(q*.03)), o=fb(q*.08+11.); c=mix(A,B,smoothstep(.36,.47,n)); c=mix(c,C,smoothstep(.5,.56,n)); c=mix(c,D,smoothstep(.6,.72,o)*.8); r=.22; m=.92;',
  diamant: `vec3 V=normalize(vViewPosition), R=reflect(-V,normalize(vNormal)); c=diamant(q,V,R,kN);
        // Kranz wie bei einem geschliffenen Stein: Rücken und Schneide tragen eine Reihe spitzer Facetten, dazwischen liegt die Tafel mit dem Blick ins Innere
        for(int i=0;i<2;i++){ float x=q.x/(i==0?17.:13.)+(i==0?.3:0.), z=abs(fract(x)-.5)*2., b=i==0?kante:1.-kante, t=i==0?.10+.24*z:.13+.27*z, d=t-b, w=max(fwidth(b),.004)*1.3; vec3 h=dH(vec3(floor(x+.5),float(i)*7.+2.,3.)); float in_=smoothstep(-w,w,d);
          vec3 k=dFarbe(.05+.8*dBlitz(h+b*.45,R,.9)); c=mix(c,mix(k,c,.3),in_); kN=mix(kN,(h-.5)*.7,in_); c+=vec3(.35,.5,.62)*(1.-smoothstep(0.,w*1.2,abs(d)))*.35; }
        c*=.82; r=.06; m=.5;`,
  eis: 'vec2 z=q*vec2(.09,.13); float a=1e3,b=1e3,t=0.; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec2 e=floor(z)+vec2(i,j); vec2 h=h2(e); float d=dot(abs(e+h-z),vec2(1.,.8)); if(d<a){b=a;a=d;t=h.x;}else b=min(b,d); } c=mix(A,B,t); c=mix(C,c,smoothstep(.02,.12,b-a)); r=.12+.3*t; m=.6;',
};
const MUSTER = {
  blank: { g: 'blank', f: STAHL }, satin: { g: 'blank', f: [0x8d9196, 0x5c6166, 0xc0c2c4] },
  schwarz: { g: 'lack', f: [0x1b1c1f, 0x9a9da1] }, pixel: { g: 'pixel', f: [0x2f3b26, 0x5a6137, 0x8b8560] },
  rost: { g: 'rost', f: [0x93918c, 0x6b3015, 0x9c5a27] }, damast: { g: 'damast', f: [0xc3c6ca, 0x3a3e44] },
  abendglut: { g: 'verlauf', f: [0xe9a82c, 0xe2563c, 0xc42f7e, 0x5a35c0] }, zuckerwatte: { g: 'verlauf', f: [0x58c4e8, 0x8a7bf0, 0xf06cc0, 0xffc27a] },
  tiefsee: { g: 'nebel', f: [0x07123c, 0x1450c8, 0x3aa8f0, 0xbfe6ff] }, purpur: { g: 'nebel', f: [0x1c0530, 0x7a1bc0, 0xd0309a, 0xffb0e0] }, gift: { g: 'nebel', f: [0x03240f, 0x0c8a3a, 0x46e06a, 0xd6ffb0] }, glut: { g: 'nebel', f: [0x120404, 0x9c1010, 0xf04a12, 0xffc060] },
  witwe: { g: 'netz', f: [0xa80f16, 0x0c0a0b] }, tiger: { g: 'tiger', f: [0xe0941c, 0x3a1c08, 0xffc84a] }, gold: { g: 'blank', f: [0xf0b83c, 0xb87a1c, 0xffe08a] },
  haerte: { g: 'anlass', f: [0x1d49b0, 0x2a86e0, 0xd2a040, 0x7a3aa0] }, blaudiamant: { g: 'diamant', f: [0x1d4470, 0x4e84b2, 0xb3d6f1, 0xffffff] }, eis: { g: 'eis', f: [0x9fd0ea, 0x4a86b8, 0xf2fbff] },
};
/**
 * Blauer Diamant: drei Scharen gerader Schnittkanten teilen die Fläche in unregelmäßige Splitter, darunter liegt eine zweite, feinere Lage (die Rückseite
 * des Steins, durch die Tafel gesehen). Jede Facette spiegelt eine andere Richtung und blitzt beim Drehen auf. q = Ort in mm, V = zum Auge, R = Spiegelrichtung, kn = Kippung der Facette.
 */
export const DIAMANT_GLSL = `vec3 dH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 dFacette(vec2 q,out float e){ vec3 a=vec3(dot(q,vec2(.50,.87)),dot(q,vec2(-.26,.97))*.8,dot(q,vec2(.90,-.44))*.62); a+=vec3(.9*sin(a.y*.31),.8*sin(a.z*.37+2.),.9*sin(a.x*.29+4.))*.3; vec3 f=abs(fract(a)-.5); e=.5-max(f.x,max(f.y,f.z)); return dH(floor(a)+17.); }
vec3 dFarbe(float h){ h=clamp(h,0.,1.); vec3 c=mix(vec3(.010,.052,.155),vec3(.065,.22,.46),smoothstep(.0,.3,h)); c=mix(c,vec3(.20,.43,.70),smoothstep(.3,.55,h)); c=mix(c,vec3(.46,.69,.90),smoothstep(.55,.8,h)); return mix(c,vec3(.86,.95,1.),smoothstep(.86,1.,h)); }
float dBlitz(vec3 h,vec3 R,float k){ return .5+.5*sin(6.2832*(h.x+dot(R,h*2.-1.)*k)); }
vec3 diamant(vec2 q,vec3 V,vec3 R,out vec3 kn){ float e,e2; vec3 h=dFacette(q*.085,e); vec2 p=q+(h.xy-.5)*16.+V.xy*7.; vec3 g=dFacette(p*.17+h.z*9.,e2); kn=(h-.5)*.8;
  float o=dBlitz(h+dot(q,h.yz-.5)*.012,R,1.1), u=dBlitz(g+dot(p,g.yz-.5)*.03,R,1.9), w=max(fwidth(e),.004), w2=max(fwidth(e2),.006); vec3 c=dFarbe(.02+.34*o+.52*u*u); c+=vec3(.5,.62,.72)*pow(u*(.4+.6*o),9.)*1.6; // Blitzer
  c=mix(c,c*1.35+vec3(.05,.09,.13),(1.-smoothstep(0.,w*1.6,e))*.8); c*=1.-.3*(1.-smoothstep(0.,w2*1.4,e2)); // helle Schnittkanten oben, dunkle darunter
  return c+(vec3(.5+.5*sin(g.z*40.+vec3(0.,2.1,4.2)))-.4)*.12*smoothstep(.8,1.,u); }`; // Hauch von Regenbogen in den Blitzern
const GLSL = `varying vec4 vK; float mR,mM; vec3 kN=vec3(0.); uniform vec3 uF[4],uLF,uLW;
vec2 h2(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y); }
float fb(vec2 p){ return .54*vn(p)+.28*vn(p*2.1+5.)+.18*vn(p*4.3+9.); }`;
const stoffe = new Map(), lichter = new WeakMap();
/** Licht auf der Klinge beim Ansehen, je Material: farbe (linear), wert = (Ort des Streifens 0…1, dessen Stärke, Glut im Muster). */
export function klingenLicht(mat) { let l = lichter.get(mat); if (!l) lichter.set(mat, l = { farbe: { value: new THREE.Color(0) }, wert: { value: new THREE.Vector3() } }); return l; }
function klingenStoff(id) {
  if (stoffe.has(id)) return stoffe.get(id);
  const d = MUSTER[id], farben = [0, 1, 2, 3].map(i => new THREE.Color(d.f[i] ?? d.f[d.f.length - 1]));
  const m = new THREE.MeshStandardMaterial({ color: farben[1], metalness: 1, roughness: 0.3 }); m.name = 'klinge-' + id;
  m.customProgramCacheKey = () => 'klinge-' + d.g;
  m.onBeforeCompile = function (sh) { // this = Material oder seine Kopie in der Ich-Ansicht
    const l = klingenLicht(this); sh.uniforms.uF = { value: farben }; sh.uniforms.uLF = l.farbe; sh.uniforms.uLW = l.wert;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL + (d.g === 'diamant' ? DIAMANT_GLSL : ''))
      .replace('#include <color_fragment>', `{ vec2 q=vK.xy; float l=vK.z, kante=fract(vK.w), r=.3, m=1.; vec3 c, A=uF[0],B=uF[1],C=uF[2],D=uF[3];
        ${G[d.g]}
        ${d.g === 'diamant' ? 'if(vK.w>1.5) c=mix(c,vec3(.62,.82,.97),.5);' : ''} if(vK.w>1.5 && ${d.g !== 'diamant'}){ float s=.5+.5*vn(vec2(q.x*4.,1.)); c=vec3(.78,.79,.8)*(.85+.15*s); r=.16+.1*s; m=1.; } // geschliffene Schneide bleibt blank
        diffuseColor.rgb=c; mR=r; mM=m; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mR,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mM*.92;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+kN);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (d.g === 'diamant' ? 'totalEmissiveRadiance+=diffuseColor.rgb*.1;' : '') + '{ float s=(vK.z-uLW.x)*8.; totalEmissiveRadiance+=uLF*uLW.y*exp(-s*s)*(.35+diffuseColor.rgb)+uLF*uLW.z*diffuseColor.rgb*(.12+1.4*dot(diffuseColor.rgb,vec3(.4))); }')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=1.35; reflectedLight.indirectDiffuse*=1.2;');
  };
  stoffe.set(id, m); return m;
}

// ---------- Klinge ----------
// Querschnitte vom Rücken (0) zur Schneide (1): [Lage, halbe Dicke (Anteil)]
const SCHLIFF = {
  flach: [[0, 0.86], [0.05, 1], [0.42, 1], [0.93, 0.13], [1, 0]],
  kehle: [[0, 0.86], [0.05, 1], [0.13, 1], [0.18, 0.55], [0.32, 0.55], [0.37, 1], [0.46, 1], [0.94, 0.13], [1, 0]],
  dolch: [[0, 0], [0.09, 0.2], [0.46, 1], [0.54, 1], [0.91, 0.2], [1, 0]],
};
/** ruecken/schneide = gleich viele Stützpunkte [v, y] vom Griff zur Spitze, dick = Dicke in mm. */
function klinge({ ruecken, schneide, dick, schliff = 'flach', fein = 6 }) {
  const S = linie(ruecken, fein), E = linie(schneide, fein), prof = SCHLIFF[schliff], n = S.length, pos = [], nor = [], k = [], idx = [], zwei = schliff === 'dolch';
  let L = 0; const weg = S.map((s, i) => { if (i) L += Math.hypot((s[0] + E[i][0] - S[i - 1][0] - E[i - 1][0]) / 2, (s[1] + E[i][1] - S[i - 1][1] - E[i - 1][1]) / 2); return L; });
  const breite = Math.max(...S.map((s, i) => Math.hypot(s[0] - E[i][0], s[1] - E[i][1])));
  const punkt = (i, [f, d], x) => { const b = Math.hypot(S[i][0] - E[i][0], S[i][1] - E[i][1]), t = dick / 2 * Math.min(1, 0.25 + 1.5 * b / breite); return new THREE.Vector3(x * d * t, S[i][1] + (E[i][1] - S[i][1]) * f, -(S[i][0] + (E[i][0] - S[i][0]) * f)); };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const streifen = (p, q, xp, xq, zone, aussen) => {
    const o = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const P = punkt(i, p, xp), Q = punkt(i, q, xq), i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      a.copy(punkt(i1, p, xp)).add(punkt(i1, q, xq)).sub(punkt(i0, p, xp)).sub(punkt(i0, q, xq)); b.subVectors(Q, P); if (b.lengthSq() < 1e-6) b.subVectors(punkt(i0, q, xq), punkt(i0, p, xp));
      c.crossVectors(a, b).normalize(); if (c.x * aussen[0] + c.y * aussen[1] < 0) c.negate();
      for (const [v, f] of [[P, p[0]], [Q, q[0]]]) { pos.push(v.x / 1000, v.y / 1000, v.z / 1000); nor.push(c.x, c.y, c.z); k.push(weg[i], (f - 0.5) * breite * (Math.hypot(S[i][0] - E[i][0], S[i][1] - E[i][1]) / breite), weg[i] / L, zone + Math.min(0.99, f)); }
      if (i) { const w = o + i * 2, um = a.crossVectors(b.fromArray(pos, (w - 1) * 3).sub(c.fromArray(pos, (w - 2) * 3)), new THREE.Vector3().fromArray(pos, w * 3).sub(c)).dot(b.fromArray(nor, w * 3)) < 0; um ? idx.push(w - 2, w, w - 1, w - 1, w, w + 1) : idx.push(w - 2, w - 1, w, w - 1, w + 1, w); }
    }
  };
  for (const x of [1, -1]) for (let j = 0; j < prof.length - 1; j++) streifen(prof[j], prof[j + 1], x, x, j === prof.length - 2 || (zwei && !j) ? 2 : 0, [x, 0]);
  if (!zwei) streifen(prof[0], prof[0], -1, 1, 0, [0, 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(idx); return g;
}

// ---------- Bauformen ----------
// f = { griff, holz?, metall } Farben und Werkstoffe des Griffs. Rückgabe: { klinge, dreh? } – dreh = Klinge klappt beim Ziehen um [v, y] auf.
const oval = (K, stoff, l, o) => K.huelle(stoff, l.map(([v, y, b, t, e = 2.6]) => ({ v, y, b, t, w: 90, e })), { n: 24, weich: 4, fase: 1.2, ...o });
const FORMEN = {
  feld(K, f) {
    oval(K, 'griff', [[-112, 0, 25, 30], [-100, 0, 24, 30], [-80, -0.6, 23, 27], [-55, 0.5, 24, 31], [-30, -0.4, 23, 27], [-8, 0, 24, 29]], { farbe: f.griff });
    for (const v of [-92, -76, -60, -44, -28]) oval(K, 'gummi', [[v - 2.4, 0, 24.6, 30], [v, 0, 26, 32], [v + 2.4, 0, 24.6, 30]], { farbe: f.griff, weich: 0, hell: 0.7 });
    K.platte('stahl', [[-7, 27, 3], [1, 25, 2], [1, -21, 2], [-7, -23, 3]], 15, { fase: 1.6, farbe: f.metall });           // Parierstange
    K.platte('stahl', [[-121, 13, 2], [-110, 15, 2], [-110, -15, 2], [-121, -13, 2]], 22, { fase: 2, farbe: f.metall });     // Knauf
    K.bolzen('loch', 0, 0, -116, 3.4, 22.6);
    return klinge({ dick: 5, schliff: 'kehle', ruecken: [[-3, 14], [35, 14.5], [75, 14.5], [105, 12], [124, 5.5], [136, -3]], schneide: [[-3, -13], [35, -14], [75, -14.5], [105, -13.5], [124, -9.5], [136, -3.4]] });
  },
  jagd(K, f) {
    oval(K, f.holz ? 'holz' : 'poly', [[-118, -5, 24, 34], [-104, -3.5, 26, 34], [-75, 0, 24, 28], [-45, 0.5, 26, 32], [-22, -0.5, 24, 27], [-7, 0, 24, 30]], { farbe: f.griff });
    K.platte('messing', [[-7, 20, 2], [-1, 20, 2], [-1, -22, 1], [5, -29, 3], [1, -33, 3], [-7, -26, 3]], 17, { fase: 1.8, farbe: f.metall });
    oval(K, 'messing', [[-125, -6, 22, 31], [-122, -6, 25.5, 35], [-117, -5, 25.5, 35]], { farbe: f.metall, weich: 0 });
    for (const v of [-88, -34]) K.beid(s => K.schraube(s * 12.4, 0, v, 3.6, s > 0 ? 'x' : '-x', 'stift', { stoff: 'messing', farbe: f.metall }));
    return klinge({ dick: 6, ruecken: [[-3, 16], [45, 16.5], [95, 17], [122, 14.5], [142, 7.2], [160, 4], [176, 2]], schneide: [[-3, -15], [45, -17], [95, -20], [122, -20], [142, -16], [160, -8.5], [176, 1.6]] });
  },
  klapp(K, f) {
    const umriss = [[-116, 3, 6], [-112, 13, 8], [-60, 11, 20], [-10, 15, 6], [3, 11, 6], [4, -10, 6], [-14, -15, 6], [-34, -10, 12], [-62, -14, 14], [-96, -10, 12], [-114, -12, 8]];
    K.beid(s => { K.platte('alu', umriss, 5.4, { x: s * 5.6, fase: 1.3, farbe: f.griff });
      K.platte('griff', [[-104, 5, 4], [-60, 5, 8], [-24, 8, 4], [-24, -6, 4], [-62, -9, 8], [-104, -6, 4]], 1.4, { x: s * 8.6, fase: 0.5, farbe: f.griff, hell: 0.65 });
      K.schraube(s * 8.3, 1, -5, 6, s > 0 ? 'x' : '-x', 'inbus', { farbe: f.metall }); for (const v of [-108, -20]) K.schraube(s * 8.3, v < -50 ? 1 : 3, v, 2.6, s > 0 ? 'x' : '-x', 'inbus', { farbe: f.metall }); });
    K.platte('stahl', [[-112, 11, 2], [-50, 8.5, 2], [-50, 4, 2], [-112, 4, 2]], 6, { fase: 0.4 });
    K.band('stahl', [[-112, 8, 5], [-80, 7, 6], [-58, 8, 4]], 1.4, 5, { x: 11.2, fase: 0.4, farbe: f.metall });              // Hosenclip
    K.platte('stahl', [[-4, -8, 2], [6, -9, 2], [4, -20, 2], [-3, -21, 3]], 4, { fase: 0.6, farbe: f.metall });              // Aufklapphebel
    return { g: klinge({ dick: 4.2, ruecken: [[-9, 10], [25, 12.5], [60, 11.5], [82, 8.5], [98, 2], [106, -4]], schneide: [[-9, -7], [25, -13], [60, -14], [80, -13.4], [96, -8.6], [106, -4.6]] }), dreh: [-5, 1] };
  },
  dolch(K, f) {
    oval(K, 'griff', [[-104, 0, 17, 18, 2], [-84, 0, 20, 22, 2], [-55, 0, 23, 26, 2], [-28, 0, 20, 22, 2], [-8, 0, 17, 19, 2]], { farbe: f.griff });
    for (let i = 0; i < 9; i++) { const v = -97 + i * 11, r = 10 + 2.2 * Math.sin((v + 104) / 96 * Math.PI); K.draht('stahl', Array.from({ length: 9 }, (_, j) => { const w = j / 8 * Math.PI * 2; return [Math.cos(w) * r, Math.sin(w) * (r + 1.2), v + j / 8 * 11]; }), 0.9, { farbe: f.metall, seg: 6 }); } // Drahtwicklung
    K.dreh('stahl', [[-124, 0], [-123, 6], [-117, 11], [-110, 11], [-105, 7], [-103, 9.5], [-101, 9.5], [-100, 0]], { farbe: f.metall });
    K.platte('stahl', [[-8, 34, 3], [-3, 36, 3], [1, 14, 4], [1, -14, 4], [-3, -36, 3], [-8, -34, 3]], 11, { fase: 2, farbe: f.metall });
    return klinge({ dick: 6.4, schliff: 'dolch', ruecken: [[-3, 12], [30, 12.5], [80, 11], [118, 7.5], [142, 3], [152, 0.2]], schneide: [[-3, -12], [30, -12.5], [80, -11], [118, -7.5], [142, -3], [152, -0.2]] });
  },
  falter(K, f) {
    const schenkel = (s, name) => { // zwei Griffhälften mit runden Fenstern; die untere klappt beim Ziehen herum
      const o = { fase: 1.2, farbe: f.griff, loecher: [-98, -80, -62, -44, -26].map(v => Array.from({ length: 10 }, (_, i) => [v + Math.cos(i / 5 * Math.PI) * 5.2, s * 8.2 + Math.sin(i / 5 * Math.PI) * 3.6])) };
      const bau = () => { K.platte('edel', [[-114, s * 2.2, 1], [2, s * 1.4, 2], [5, s * 8, 4], [0, s * 14.5, 4], [-60, s * 14, 20], [-114, s * 15.5, 4]], 12.5, o); K.beid(x => K.schraube(x * 6, s * 7, -3, 3.4, x > 0 ? 'x' : '-x', 'inbus', { farbe: f.metall })); };
      name ? K.gruppe(name, [0, s * 7, -3], bau) : bau();
    };
    schenkel(1); schenkel(-1, 'schenkel'); K.platte('stahl', [[-119, 8, 2], [-113, 9, 1], [-113, -10, 1], [-119, -9, 2]], 5, { fase: 1, farbe: f.metall }); // Riegel
    return { g: klinge({ dick: 3.8, schliff: 'kehle', ruecken: [[-6, 11], [30, 11], [68, 11], [88, 7], [104, 1.5], [114, -2.4]], schneide: [[-6, -11], [30, -11.5], [68, -12.5], [88, -11.5], [104, -7.5], [114, -3]] }), dreh: [-3, 7] };
  },
  kralle(K, f) {
    // Griff und Klinge liegen auf einem Bogen, am Ende ein Ring für den kleinen Finger
    oval(K, 'griff', [[-94, -9, 19, 22], [-78, -4, 22, 27], [-55, 1, 22, 28], [-30, 2, 23, 29], [-4, 0, 22, 28]], { farbe: f.griff });
    for (const v of [-66, -40]) K.beid(s => K.schraube(s * 10.7, v < -50 ? -1 : 1.6, v, 3.4, s > 0 ? 'x' : '-x', 'inbus', { farbe: f.metall }));
    K.lage({ y: -17, v: -109 }, () => K.dreh('stahl', [[-3.6, 11.5], [-3.6, 16.6], [-2.4, 18], [2.4, 18], [3.6, 16.6], [3.6, 11.5]], { achse: 'x', zu: true, seg: 36, farbe: f.metall }));
    K.platte('stahl', [[-6, 16, 3], [2, 15, 2], [2, -15, 2], [-6, -17, 3]], 14, { fase: 1.4, farbe: f.metall });
    return klinge({ dick: 5, fein: 8, ruecken: [[-3, 13], [24, 13.5], [50, 8.5], [72, -4], [87, -22], [94, -42]], schneide: [[-3, -13], [18, -13], [38, -15.5], [57, -22.5], [74, -32.5], [93.4, -43]] });
  },
  karambit(K, f) {
    // Kräftiger als die Kralle: durchgehender Erl mit zwei Griffschalen, Mulden für die Finger, großer Ring, breite Klinge mit tiefem Bogen
    const griff = [[-95, -4, 5], [-78, 6, 14], [-52, 13, 24], [-26, 15.5, 20], [-4, 15, 4], [-4, -15, 4], [-14, -17, 6], [-27, -10.5, 12], [-41, -15, 9], [-56, -10.5, 12], [-71, -16.5, 9], [-86, -14, 8], [-97, -19, 6]];
    K.platte('edel', griff.map(([v, y, r]) => [v, y + (y > 0 ? 1.5 : -1.5), r]), 6, { fase: 0.8, farbe: f.metall });
    K.beid(s => { K.platte('griff', griff, 7, { x: s * 6.4, fase: 2.4, farbe: f.griff });
      for (const [v, y] of [[-76, -4], [-48, 0.5], [-16, 0.5]]) K.schraube(s * 9.7, y, v, 3.6, s > 0 ? 'x' : '-x', 'inbus', { farbe: f.metall }); });
    K.lage({ y: -17, v: -109 }, () => K.dreh('edel', [[-4, 11.5], [-4, 17.4], [-2.6, 19], [2.6, 19], [4, 17.4], [4, 11.5]], { achse: 'x', zu: true, seg: 40, farbe: f.metall }));
    K.platte('edel', [[-5, 17, 3], [2, 16, 2], [2, -15, 2], [-5, -18, 3]], 15, { fase: 1.6, farbe: f.metall });
    return klinge({ dick: 5.4, fein: 9, ruecken: [[-3, 15], [22, 17], [47, 12.5], [69, 0], [86, -20], [94, -45]], schneide: [[-3, -12], [15, -11.5], [33, -15], [52, -24], [71, -36], [93.4, -46]] });
  },
};

// ---------- Liste ----------
const SCHWARZ = 0x26272a;
const M = (id, name, rarity, form, muster, desc, f = {}) => ({ id, name, rarity, form, muster, desc, f: { griff: SCHWARZ, metall: 0x55585c, ...f } });
export const MESSER = [
  M('feldmesser', 'Feldmesser', 'common', 'feld', 'satin', 'Schlicht, scharf, immer am Gürtel.', { griff: 0x3a3f30 }),
  M('feld-nachtwache', 'Feldmesser Nachtwache', 'common', 'feld', 'schwarz', 'Schwarz beschichtet, an den Kanten schon blank.'),
  M('feld-unterholz', 'Feldmesser Unterholz', 'uncommon', 'feld', 'pixel', 'Liegt es im Gras, findest du es nie wieder.', { griff: 0x4a4a32 }),
  M('jagd-dachbodenfund', 'Jagdmesser Dachbodenfund', 'uncommon', 'jagd', 'rost', 'Opas Messer. Rostig, aber es schneidet noch.', { holz: 1, griff: 0x6a4024, metall: 0x9a7a3c }),
  M('klapp-hosentasche', 'Klappmesser Hosentasche', 'uncommon', 'klapp', 'blank', 'Springt beim Ziehen mit einem Klack auf.', { griff: 0x3c4a5c }),
  M('jagd-wellenstahl', 'Jagdmesser Wellenstahl', 'rare', 'jagd', 'damast', 'Hundertmal gefaltet, keine zwei Wellen gleich.', { holz: 1, griff: 0x4a2a18, metall: 0xb98a3c }),
  M('klapp-haerteofen', 'Klappmesser Härteofen', 'rare', 'klapp', 'haerte', 'Blau und golden angelaufen, frisch aus der Glut.', { griff: 0x2a3550, metall: 0xc09a4a }),
  M('dolch-raureif', 'Dolch Raureif', 'rare', 'dolch', 'eis', 'Kalt genug, dass die Klinge knistert.', { griff: 0x2c4456, metall: 0xb8c4cc }),
  M('falter-quecksilber', 'Faltermesser Quecksilber', 'rare', 'falter', 'blank', 'Zwei Griffe, eine Klinge, viel Übung.', { griff: 0xa8abb0, metall: 0x3a3c40 }),
  M('jagd-dschungelkatze', 'Jagdmesser Dschungelkatze', 'epic', 'jagd', 'tiger', 'Goldene Streifen, die im Licht wandern.', { griff: 0x1e1a16, metall: 0xc8922c }),
  M('klapp-abendglut', 'Klappmesser Abendglut', 'epic', 'klapp', 'abendglut', 'Ein Sonnenuntergang zum Zuklappen.', { griff: 0x3a2740, metall: 0xd09a40 }),
  M('dolch-spinnenkeller', 'Dolch Spinnenkeller', 'epic', 'dolch', 'witwe', 'Rote Klinge, schwarze Fäden.', { griff: 0x18151a, metall: 0x3a3436 }),
  M('falter-giftkueche', 'Faltermesser Giftküche', 'epic', 'falter', 'gift', 'Grüner Dunst, der nie ganz stillsteht.', { griff: 0x2e3a30, metall: 0x5fbf6a }),
  M('kralle-wellenstahl', 'Krallenmesser Wellenstahl', 'epic', 'kralle', 'damast', 'Gebogen wie ein Schnabel, gefaltet wie Papier.', { griff: 0x40291c, metall: 0x8a8d92 }),
  M('dolch-tiefsee', 'Dolch Tiefsee', 'legendary', 'dolch', 'tiefsee', 'Tausend Meter Blau in einer Handbreit Stahl.', { griff: 0x101a34, metall: 0xc0c8d4 }),
  M('falter-zuckerwatte', 'Faltermesser Zuckerwatte', 'legendary', 'falter', 'zuckerwatte', 'Süß anzusehen, sonst nicht.', { griff: 0xd8b8d8, metall: 0x7a6cc0 }),
  M('kralle-purpurnebel', 'Krallenmesser Purpurnebel', 'legendary', 'kralle', 'purpur', 'Violetter Nebel, in Stahl gefangen.', { griff: 0x1e1428, metall: 0x8a7a9a }),
  M('kralle-vulkan', 'Krallenmesser Vulkan', 'legendary', 'kralle', 'glut', 'Unter der Oberfläche glüht es noch.', { griff: 0x1c1514, metall: 0x6a5a50 }),
  M('feld-goldrausch', 'Feldmesser Goldrausch', 'legendary', 'feld', 'gold', 'Völlig unpraktisch. Deshalb will es jeder.', { griff: 0x1a1a1c, metall: 0xe0aa38 }),
  M('karambit-creator', 'Creator-Karambit Blue Gem', 'legendary', 'karambit', 'blaudiamant', 'Aus einem einzigen blauen Diamanten geschliffen. In der Klinge schläft ein Drache.', { griff: 0x15171c, metall: 0x8dbbe0 }), // nur für ein Konto, siehe NUR_FUER in src/net/skinIds.js
];
export const messerById = (id) => MESSER.find(m => m.id === id) || MESSER[0];

const fertig = new Map();
/** Neues Modell eines Messers (Geometrien und Materialien gemeinsam). userData.nah = Nahkampf, Untergruppe 'klinge' klappt um die x-Achse auf. */
export function messerModell(id) {
  const d = messerById(id); let src = fertig.get(d.id);
  if (!src) {
    const K = werkbank({ toon }), r = FORMEN[d.form](K, d.f), geo = r.g || r, innen = K.fertig(d.name, {}), blatt = new THREE.Mesh(geo, klingenStoff(d.muster)), kg = new THREE.Group();
    blatt.castShadow = blatt.receiveShadow = true; kg.name = 'klinge'; if (r.dreh) { const [v, y] = r.dreh; kg.position.set(0, y / 1000, -v / 1000); geo.translate(0, -y / 1000, v / 1000); }
    kg.add(blatt); innen.add(kg); innen.name = 'messer'; innen.rotation.x = NEIGUNG; src = new THREE.Group(); src.add(innen);
    src.userData = { name: d.name, nah: true, form: d.form, klappt: !!r.dreh, muzzle: [0, 0.12, -0.05] }; fertig.set(d.id, src);
  }
  const g = src.clone(true); g.userData = { ...src.userData }; return g;
}
