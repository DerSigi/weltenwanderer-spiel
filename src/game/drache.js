// Der Drache aus dem Creator-Karambit (Ansehen, ansehen.js Feld drache): Er schlüpft aus der Klinge, schreibt mit seinem Atem 蒼龍天翔
// („Der blaue Drache steigt zum Himmel auf“) in die Luft, umkreist die Schrift und verschwindet wieder in der Klinge.
// Alles im Raum der Kamera (Meter), nah genug vor dem Auge, damit keine Wand dazwischenkommt. Rein zur Anzeige, nur in der eigenen Ich-Ansicht.
// Der Kopf folgt einer vorab berechneten Bahn, der Körper läuft ihm auf derselben Bahn nach. Deshalb hängt jedes Bild nur von der Zeit ab.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ZEICHEN, BILD } from './drachenschrift.js';
import { DIAMANT_GLSL } from '../weapons/messer.js';

const { sin, cos, min, max, PI, exp, hypot } = Math, klemm = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sanft = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
/** Zeiten der Vorstellung in Sekunden nach Beginn des Ansehens. */
export const ZEIT = { raus: 1.15, schrift: [[2.15, 3.2], [3.3, 4.55], [4.8, 5.25], [5.35, 6.3]], rein: 7.95, zerfall: [8, 9.1], ende: 9.2 };
const FELD = 0.17, MITTE = new THREE.Vector3(-0.235, 0.035, -0.58), LANG = 1.05, DICK = 0.0165, RINGE = 96, SEITEN = 10, KOPF = 0.074, TAKT = 1 / 90;
/** Mitte der Klinge im Raum der Kamera, während die Hand stillhält (danach richtet sich die Bahn; Abweichungen gleicht update() aus). */
const KLINGE = new THREE.Vector3(0.1, 0.03, -0.36);

// ---------- Schrift ----------
const punktIn = (z, x, y, o) => o.set(MITTE.x + (z.feld[0] - 1 + x / 100) * FELD, MITTE.y + (1 - z.feld[1] - y / 100) * FELD, MITTE.z);
/** Fortschritt 0…1 eines Zeichens zur Zeit t */
const stand = (i, t) => klemm((t - ZEIT.schrift[i][0]) / (ZEIT.schrift[i][1] - ZEIT.schrift[i][0]));
/** Ort der Pinselspitze zur Zeit t nach o; true, wenn sie gerade aufsitzt. */
export function pinsel(t, o) {
  let i = 0; while (i < 3 && t > ZEIT.schrift[i][1] + 0.05) i++;
  const z = ZEICHEN[i], k = stand(i, t); let vor = null;
  for (const s of z.striche) {
    if (k < s[0][0]) { if (!vor) vor = s[0]; const f = sanft((k - vor[0]) / (s[0][0] - vor[0] || 1)); punktIn(z, vor[1] + (s[0][1] - vor[1]) * f, vor[2] + (s[0][2] - vor[2]) * f, o); return false; }
    for (let j = 1; j < s.length; j++) if (k <= s[j][0]) { const a = s[j - 1], b = s[j], f = (k - a[0]) / (b[0] - a[0] || 1); punktIn(z, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, o); return t >= ZEIT.schrift[i][0] && t <= ZEIT.schrift[i][1]; }
    vor = s[s.length - 1];
  }
  punktIn(z, vor[1], vor[2], o); return false;
}

// ---------- Bahn des Kopfes ----------
/** { p: Orte je TAKT ab ZEIT.raus, l: Bogenlänge dort } */
function baueBahn() {
  const n = Math.round((ZEIT.rein - ZEIT.raus) / TAKT), p = [], o = new THREE.Vector3(), a = new THREE.Vector3(), [t0, t1] = [ZEIT.schrift[0][0], ZEIT.schrift[3][1]];
  const kreis = (w, r, h, z) => z.set(KLINGE.x + cos(w) * r, KLINGE.y + h, KLINGE.z + sin(w) * r * 0.8); // um die Klinge herum
  const schreibt = (t, z) => { pinsel(klemm(t, t0, t1), z); z.x += 0.062 + 0.014 * sin(t * 5.3); z.y += 0.034 + 0.016 * sin(t * 4.1 + 1); z.z += 0.055 + 0.016 * sin(t * 6.1); return z; };
  // Rückweg: in weitem Bogen unter der Schrift hindurch, links hoch, oben herüber und zur Klinge
  const heim = new THREE.CatmullRomCurve3([schreibt(t1, new THREE.Vector3()), new THREE.Vector3(-0.3, -0.2, -0.5), new THREE.Vector3(-0.47, -0.06, -0.52), new THREE.Vector3(-0.42, 0.2, -0.56), new THREE.Vector3(-0.2, 0.245, -0.5), new THREE.Vector3(0.03, 0.2, -0.47), kreis(-0.6, 0.095, 0.08, new THREE.Vector3())]), tH = ZEIT.rein - 0.42;
  for (let i = 0; i <= n; i++) {
    const t = ZEIT.raus + i * TAKT;
    if (t < t0) { const k = (t - ZEIT.raus) / (t0 - ZEIT.raus), r = 0.085 * sanft(k * 2.2); kreis(-PI * 0.3 - k * PI * 3.1, r, -0.045 + 0.17 * k, o); if (k > 0.62) o.lerp(schreibt(t0, a), sanft((k - 0.62) / 0.38)); }
    else if (t <= t1) schreibt(t, o);
    else if (t < tH) heim.getPointAt(sanft((t - t1) / (tH - t1)) * 0.5 + (t - t1) / (tH - t1) * 0.5, o);
    else { const k = (t - tH) / (ZEIT.rein - tH); kreis(-0.6 - k * PI * 1.9, 0.095 * (1 - k * k), 0.08 - 0.09 * k, o); }
    p.push(o.clone());
  }
  // glätten: die Hast der einzelnen Striche wird zu einem Wiegen des Kopfes
  for (let r = 0; r < 4; r++) { const q = p.map(v => v.clone()), w = 7; for (let i = 1; i < n; i++) { const b = min(w, i, n - i); p[i].set(0, 0, 0); for (let j = -b; j <= b; j++) p[i].add(q[i + j]); p[i].multiplyScalar(1 / (2 * b + 1)); } }
  const l = [0]; for (let i = 1; i <= n; i++) l.push(l[i - 1] + p[i].distanceTo(p[i - 1])); return { p, l, n };
}

// ---------- Modell ----------
// Merkmal je Punkt: aA = (Art, a, b); Art 0 Schuppen (a längs, b Winkel), 1 Horn, 2 Auge, 3 Mähne (a = 0 Wurzel … 1 Spitze), 4 Maul innen, 5 Barteln, 6 Rückenkamm
const art = (g, k, a = () => 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, d = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { d[i * 3] = k; d[i * 3 + 1] = a(p.getX(i), p.getY(i), p.getZ(i)); d[i * 3 + 2] = k ? 0 : Math.atan2(p.getY(i), p.getX(i)); } g.setAttribute('aA', new THREE.BufferAttribute(d, 3)); return g; };
/** Schlauch aus Ringen [x, y, z, halbe Breite, halbe Höhe] */
function schlauch(ringe, n = 12) {
  const pos = [], idx = []; ringe.forEach(([x, y, z, a, b]) => { for (let i = 0; i < n; i++) { const w = i / n * 2 * PI; pos.push(x + cos(w) * a, y + sin(w) * b, z); } });
  for (let j = 0; j < ringe.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Spitz zulaufendes Horn, Haar oder Bein entlang einer Kurve */
function spitz(punkte, r0, r1 = 0.001, n = 8, seg = 10, platt = 1) {
  const k = new THREE.CatmullRomCurve3(punkte.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(k, seg, 1, n), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let j = 0; j <= seg; j++) { k.getPointAt(j / seg, c); const r = r0 + (r1 - r0) * (j / seg) ** 0.8; for (let i = 0; i <= n; i++) { const q = j * (n + 1) + i; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r); v.x *= platt; v.add(c); p.setXYZ(q, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
const beide = (f) => [f(1), f(-1)];
function baueKopf() { // Nase nach +z, Länge etwa 1
  const oben = [
    art(schlauch([[0, -0.02, -0.55, 0.2, 0.2], [0, 0.02, -0.35, 0.27, 0.26], [0, 0.05, -0.12, 0.29, 0.26], [0, 0.04, 0.08, 0.23, 0.2], [0, 0.0, 0.26, 0.165, 0.13], [0, -0.01, 0.44, 0.15, 0.105], [0, 0.01, 0.56, 0.165, 0.125], [0, 0, 0.65, 0.12, 0.09], [0, -0.02, 0.69, 0.02, 0.02]], 16), 0, (x, y, z) => z * 0.5),
    ...beide(s => art(spitz([[s * 0.13, 0.2, -0.18], [s * 0.2, 0.42, -0.42], [s * 0.3, 0.5, -0.8], [s * 0.3, 0.68, -1.15]], 0.055, 0.006), 1)), // Geweih mit einer Gabel
    ...beide(s => art(spitz([[s * 0.21, 0.44, -0.45], [s * 0.3, 0.64, -0.5], [s * 0.33, 0.82, -0.66]], 0.036, 0.004), 1)),
    ...beide(s => art(spitz([[s * 0.2, 0.17, 0.12], [s * 0.26, 0.27, -0.06], [s * 0.34, 0.36, -0.32]], 0.07, 0.004, 7, 8, 0.5), 3, (x, y, z) => klemm((0.12 - z) / 0.44))), // Brauen
    ...beide(s => art(spitz([[s * 0.25, 0.05, -0.3], [s * 0.42, 0.12, -0.45], [s * 0.52, 0.12, -0.7]], 0.075, 0.004, 7, 8, 0.45), 3, () => 0.4)), // Ohren
    ...beide(s => { const g = new THREE.SphereGeometry(0.058, 10, 8); g.scale(0.7, 0.8, 1.15); g.translate(s * 0.205, 0.12, 0.07); return art(g, 2); }),
    ...beide(s => { const g = new THREE.SphereGeometry(0.045, 8, 6); g.translate(s * 0.085, 0.085, 0.57); return art(g, 0); }), // Nüstern
    ...[0.62, 0.5, 0.38, 0.26].flatMap((z, i) => beide(s => { const g = new THREE.ConeGeometry(i ? 0.018 : 0.026, i ? 0.08 : 0.15, 5); g.rotateX(PI); g.translate(s * (i ? 0.13 : 0.085), i ? -0.12 : -0.13, z - 0.03); return art(g, 1); })),
  ];
  for (let i = 0; i < 17; i++) { const w = -0.5 + i / 16 * (PI + 1), c = cos(w), q = sin(w), l = 0.75 + 0.3 * sin(i * 2.4) + 0.25 * q; oben.push(art(spitz([[c * 0.2, q * 0.19, -0.36], [c * 0.4, q * 0.36 + 0.02, -0.62], [c * 0.42, q * 0.36 + 0.02, -0.7 - l * 0.6], [c * 0.34, q * 0.4 + 0.1, -0.75 - l]], 0.075, 0.003, 6, 9, 0.75), 3, (x, y, z) => klemm((-0.36 - z) / 1.2))); } // Mähne
  const unten = [
    art(schlauch([[0, 0, -0.1, 0.2, 0.09], [0, -0.02, 0.12, 0.165, 0.065], [0, -0.02, 0.38, 0.12, 0.05], [0, 0, 0.55, 0.095, 0.045], [0, 0.01, 0.6, 0.02, 0.02]], 12), 0, (x, y, z) => z * 0.5),
    art(schlauch([[0, 0.045, 0, 0.1, 0.02], [0, 0.04, 0.35, 0.07, 0.02], [0, 0.05, 0.5, 0.01, 0.01]], 8), 4),
    ...[0.52, 0.4, 0.28].flatMap((z, i) => beide(s => { const g = new THREE.ConeGeometry(0.016, i ? 0.06 : 0.11, 5); g.translate(s * (0.07 + i * 0.02), 0.07, z); return art(g, 1); })),
    ...[-0.06, 0, 0.06].map((x, i) => art(spitz([[x, -0.04, 0.4 - i % 2 * 0.1], [x * 1.5, -0.2, 0.32], [x * 2, -0.34, 0.1], [x * 2, -0.38, -0.15]], 0.04, 0.002, 6, 8), 3, (a, y) => klemm(-y / 0.38))), // Bart
  ];
  const barteln = beide(s => art(spitz([[s * 0.13, 0.03, 0.58], [s * 0.34, 0.1, 0.62], [s * 0.6, 0.02, 0.4], [s * 0.72, -0.12, 0], [s * 0.66, -0.02, -0.5], [s * 0.78, 0.1, -0.95]], 0.021, 0.004, 6, 34), 5, (x, y, z) => klemm((0.6 - z) / 1.55)));
  return [mergeGeometries([...oben, ...barteln]), mergeGeometries(unten)];
}
function baueBein() { // Schulter im Ursprung, Bauch nach -y, Kopf nach +z, außen +x
  const t = [art(spitz([[0, 0.1, 0], [0.45, -0.1, -0.2], [0.6, -0.55, -0.35]], 0.34, 0.17, 8, 6), 0, (x, y) => y), art(spitz([[0.6, -0.5, -0.38], [0.68, -0.85, 0.05], [0.7, -1.0, 0.35]], 0.17, 0.13, 8, 6), 0, (x, y) => y)];
  for (const [x, z] of [[-0.24, 0.42], [0, 0.55], [0.24, 0.42], [0.02, -0.42]]) t.push(art(spitz([[0.7, -1.0, 0.33], [0.7 + x * 1.2, -0.98, 0.33 + z * 0.8], [0.7 + x * 1.7, -1.25, 0.33 + z * 1.45]], 0.1, 0.008, 6, 7), 1));
  t.push(art(spitz([[0.6, -0.5, -0.4], [0.72, -0.4, -0.75], [0.8, -0.15, -1.1]], 0.13, 0.004, 6, 6, 0.6), 3, (x, y, z) => klemm((-z - 0.4) / 0.7))); return mergeGeometries(t);
}

const RAUSCH = `float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .54*vn(p)+.28*vn(p*2.1+5.)+.18*vn(p*4.3+9.); }
${DIAMANT_GLSL}
const vec3 TIEF=vec3(.010,.052,.155),BLAU=vec3(.065,.22,.46),HELL=vec3(.46,.69,.90);`; // Farben der Klinge (Muster blaudiamant), linear
const AUSGABE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const LEIB_V = `attribute vec3 aA; varying vec3 vA,vN,vP; uniform float uZeit;
void main(){ vA=aA; vec3 p=position; float w=aA.x>5.5?0.:aA.x>4.5?aA.y:aA.x>2.5&&aA.x<3.5?aA.y*.35:0.; // Barteln und Mähne wehen
  p+=vec3(sin(uZeit*4.6-w*7.+p.x*3.),cos(uZeit*3.9-w*6.+p.x*5.),0.)*w*.17; vec4 m=modelViewMatrix*vec4(p,1.); vP=m.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*m; }`;
const LEIB_F = `varying vec3 vA,vN,vP; uniform float uZeit,uDa; ${RAUSCH}
void main(){ vec3 n=normalize(vN),v=normalize(-vP); if(dot(n,v)<0.) n=-n; float licht=.3+.9*max(dot(n,normalize(vec3(-.45,.8,.5))),0.),rand=pow(1.-max(dot(n,v),0.),2.6); vec3 c; float k=vA.x;
  if(k<.5){ // Schuppen in versetzten Reihen, heller Bauch mit Querschildern
    vec2 q=vec2(vA.y*130.,vA.z*14./6.2832); q.y+=.5*mod(floor(q.x),2.); vec2 f=fract(q)-vec2(0.,.5); float r=length(vec2(f.x*.95,f.y*1.15)); float saum=smoothstep(.5,.78,r),z=h1(floor(q)+3.);
    vec3 h=dH(vec3(floor(q),5.)); float blitz=dBlitz(h,reflect(-v,n),1.6); // jede Schuppe ein geschliffener Stein
    c=dFarbe(.12+.3*z+.42*blitz*blitz)*(1.1-.8*saum)+vec3(.6,.75,.85)*pow(blitz,14.)*step(.6,z)+HELL*.22*smoothstep(.36,.5,r)*(1.-smoothstep(.5,.6,r)); c=mix(c,TIEF,.3*smoothstep(.4,.7,fb(vec2(vA.y*7.,vA.z))));
    float bauch=smoothstep(-.62,-.86,sin(vA.z)); c=mix(c,vec3(.42,.63,.82)*(.5+.45*smoothstep(.1,.35,abs(fract(vA.y*75.)-.5))),bauch); }
  else if(k<1.5) c=vec3(.8,.9,.97); else if(k<2.5) c=vec3(2.2,3.6,4.6); else if(k<3.5) c=mix(BLAU*.7,vec3(.55,.8,1.),vA.y*vA.y); else if(k<4.5) c=vec3(.9,1.6,2.2); else if(k<5.5) c=vec3(.45,.72,.95); else c=mix(TIEF*1.6,vec3(.34,.6,.85),vA.y*vA.y);
  c=c*licht*1.25+vec3(.3,.55,.8)*rand*.8+BLAU*.1; float s=max(dot(reflect(-normalize(vec3(-.45,.8,.5)),n),v),0.); c+=vec3(.5,.8,1.)*pow(s,24.)*.8;
  gl_FragColor=vec4(c,uDa);${AUSGABE}}`;
const SCHRIFT_F = `varying vec2 vUv; uniform sampler2D uBild; uniform vec4 uStand; uniform float uZeit,uDa,uWeg,uBlitz; ${RAUSCH}
void main(){ vec4 b=texture2D(uBild,vUv); bool re=vUv.x>.5,ob=vUv.y>.5; float st=re?(ob?uStand.x:uStand.y):(ob?uStand.z:uStand.w), e=(b.r-.5)*2., px=max(fwidth(e),.004), alt=st*1.03-b.g;
  float da=smoothstep(0.,.025,alt)*step(.0001,st), tinte=smoothstep(-px,px,e)*da, frisch=da*exp(-max(alt,0.)*11.)*step(st,.9999)+0.;
  vec2 q=vUv*13.; vec3 kn,V=normalize(vec3(sin(uZeit*.9)*.35,cos(uZeit*.7)*.3,1.)); vec3 c=diamant(vUv*210.,V,reflect(-V,vec3(0.,0.,1.)),kn)*.85; // derselbe Schliff wie auf der Klinge, das Licht wandert
  c=mix(c,TIEF*1.3,smoothstep(.13,.02,e)*.75); // dunkler Saum, damit die Schrift auch vor hellem Himmel steht
  c+=vec3(1.1,1.9,2.6)*frisch+vec3(.35,.6,.85)*uBlitz*(.6+.8*fb(q*.8-uZeit*2.));
  float r=fb(vUv*21.)*.72+(1.-vUv.y)*.28, z=uWeg*1.25-.12, bleibt=smoothstep(z-.01,z+.03,r), glut=smoothstep(z+.16,z+.02,r)*step(.001,uWeg); c+=vec3(1.1,1.9,2.6)*glut;
  float hof=pow(clamp(1.+e,0.,1.),3.)*da*(1.-tinte), a=tinte*bleibt*uDa;
  #ifdef TIEFE
  if(a<.45) discard;
  #endif
  vec3 schein=vec3(.05,.17,.4)*hof*(.55+1.5*frisch+uBlitz)*bleibt*uDa;
  gl_FragColor=vec4(c,1.);${AUSGABE} gl_FragColor=vec4(gl_FragColor.rgb*a+schein,a+hof*.32*bleibt*uDa); }`;

/**
 * Drache an eine Gruppe im Raum der Kamera hängen. update(t, da, klinge, teilchen): t = Sekunden seit Beginn des Ansehens, da = Deckkraft 0…1,
 * klinge = Mitte der Klinge in diesem Raum, teilchen(art, ort) wird für Funken gerufen (Ort in diesem Raum).
 */
export function createDrache(eltern) {
  const g = new THREE.Group(); g.name = 'drache'; eltern.add(g); const bahn = baueBahn(), ende = bahn.l[bahn.n], u = { uZeit: { value: 0 }, uDa: { value: 0 } };
  const stoff = new THREE.ShaderMaterial({ vertexShader: LEIB_V, fragmentShader: LEIB_F, uniforms: u, transparent: true, side: THREE.DoubleSide });
  const netz = (geo) => { const m = new THREE.Mesh(geo, stoff); m.frustumCulled = false; m.renderOrder = 6; return m; };
  // Schrift
  const bild = typeof document === 'undefined' ? null : new THREE.TextureLoader().load(BILD); if (bild) { bild.colorSpace = THREE.NoColorSpace; bild.generateMipmaps = false; bild.minFilter = THREE.LinearFilter; }
  const uS = { ...u, uBild: { value: bild }, uStand: { value: new THREE.Vector4() }, uWeg: { value: 0 }, uBlitz: { value: 0 } };
  const schrift = new THREE.Mesh(new THREE.PlaneGeometry(2 * FELD, 2 * FELD), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SCHRIFT_F, uniforms: uS, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  schrift.position.copy(MITTE); schrift.renderOrder = 5; schrift.frustumCulled = false; g.add(schrift);
  // Die Tinte noch einmal nur in die Tiefe: sonst hält der Zeichenweg sie für den Hintergrund und legt dessen Nebel darüber
  const tief = schrift.material.clone(); tief.uniforms = uS; tief.defines = { TIEFE: 1 }; tief.colorWrite = false; tief.depthWrite = true; const tiefe = new THREE.Mesh(schrift.geometry, tief); tiefe.frustumCulled = false; tiefe.renderOrder = 5.5; schrift.add(tiefe);
  // Kopf und Beine
  const [ko, ku] = baueKopf(), kopf = netz(ko), kiefer = netz(ku), bein = baueBein(), beine = [[0.2, 1], [0.2, -1], [0.58, 1], [0.58, -1]].map(([s, x]) => ({ s, x, m: netz(bein) }));
  kiefer.position.set(0, -0.15, 0.02); kopf.add(kiefer); g.add(kopf); for (const b of beine) g.add(b.m);
  // Leib: Ringe um die Mittellinie, dazu ein Kamm auf dem Rücken
  const nP = (RINGE + 1) * (SEITEN + 1), nG = nP + (RINGE + 1) * 2, pos = new Float32Array(nG * 3), nor = new Float32Array(nG * 3), aA = new Float32Array(nG * 3), idx = [];
  for (let j = 0; j <= RINGE; j++) {
    for (let i = 0; i <= SEITEN; i++) { const q = (j * (SEITEN + 1) + i) * 3; aA[q + 1] = j / RINGE * LANG; aA[q + 2] = i / SEITEN * 2 * PI; if (j && i) { const a = q / 3, b = a - 1, c = a - SEITEN - 1, d = c - 1; idx.push(d, c, b, c, a, b); } }
    const q = nP + j * 2; aA.set([6, 0, 0, 6, 1, 0], q * 3); if (j) idx.push(q - 2, q - 1, q, q - 1, q + 1, q);
  }
  const leibG = new THREE.BufferGeometry(); leibG.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); leibG.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); leibG.setAttribute('aA', new THREE.BufferAttribute(aA, 3)); leibG.setIndex(idx); g.add(netz(leibG));

  const M = Array.from({ length: RINGE + 1 }, () => new THREE.Vector3()), H = M.map(() => new THREE.Vector3()), T = M.map(() => new THREE.Vector3()), S = M.map(() => new THREE.Vector3()), dick = new Float32Array(RINGE + 1);
  const spitze = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), ab = new THREE.Vector3(), m4 = new THREE.Matrix4(), oben = new THREE.Vector3(0, 1, 0.15).normalize(); let rest = 0, vorT = 0, warm = 2;
  /** Ort auf der Bahn bei Bogenlänge l; an der Klinge folgt er ihrer wirklichen Lage. */
  function ort(l, z) {
    l = klemm(l, 0, ende); let a = 0, b = bahn.n; while (b - a > 1) { const m = a + b >> 1; bahn.l[m] <= l ? a = m : b = m; }
    z.lerpVectors(bahn.p[a], bahn.p[b], (l - bahn.l[a]) / (bahn.l[b] - bahn.l[a] || 1)); return z.addScaledVector(ab, max(1 - l / 0.5, 1 - (ende - l) / 0.5, 0));
  }
  const kopfWeg = (t) => { if (t >= ZEIT.rein) { const x = t - ZEIT.rein; return ende + x * 1.3 + x * x * 3.2; } // taucht immer schneller ein, ist weg, bevor das Messer wieder wirbelt
    const f = max(0, (t - ZEIT.raus) / TAKT), i = min(bahn.n - 1, f | 0); return bahn.l[i] + (bahn.l[i + 1] - bahn.l[i]) * (f - i); };
  g.visible = true;
  return {
    gruppe: g,
    aus() { if (warm > 0) return; g.visible = false; vorT = 0; },
    /** Jedes Bild, solange nichts läuft: zeichnet den Drachen am Anfang zweimal unsichtbar, damit die Programme schon übersetzt sind. */
    ruhe() { if (warm > 0) { warm--; u.uDa.value = 0; } else if (g.visible) g.visible = false; },
    update(t, da, klinge, teilchen) {
      const an = t > ZEIT.raus && t < ZEIT.ende && da > 0.01; g.visible = an; if (!an) { vorT = t; return; } warm = 0;
      const dt = klemm(t - vorT, 0, 0.1); vorT = t; u.uZeit.value = t; u.uDa.value = da; ab.subVectors(klinge, KLINGE);
      // Mittellinie: der Kopf voran, der Leib schlängelt auf derselben Bahn hinterher
      const L = kopfWeg(t), h = LANG / RINGE;
      for (let j = 0; j <= RINGE; j++) { const l = L - j * h, s = j / RINGE; ort(l, M[j]); const nah = klemm(l / 0.07) * klemm((ende - l) / 0.07); dick[j] = DICK * sanft(nah) * (s < 0.35 ? 0.66 + 0.34 * sanft(s / 0.35) : 1 - 0.93 * sanft((s - 0.35) / 0.65) ** 1.2);
        const wi = 0.017 * sanft(s * 5) * nah; M[j].y += sin(s * 15 - t * 6.5) * wi; M[j].z += cos(s * 12 - t * 5.2) * wi; }
      for (let j = 0; j <= RINGE; j++) { T[j].subVectors(M[max(0, j - 1)], M[min(RINGE, j + 1)]); if (T[j].lengthSq() < 1e-10) T[j].copy(j ? T[j - 1] : v.set(-1, 0, 0)); T[j].normalize(); }
      // Der Rücken zeigt am Kopf nach oben und dreht sich zum Schwanz hin ohne Sprünge mit
      const sitzt = pinsel(t, spitze), schreibt = sanft((t - ZEIT.schrift[0][0] + 0.25) / 0.25) * (1 - sanft((t - ZEIT.schrift[3][1]) / 0.3));
      w.copy(T[1]); if (schreibt > 0) w.lerp(v.subVectors(spitze, M[0]).normalize(), 0.8 * schreibt).normalize(); H[0].copy(oben);
      for (let j = 0; j <= RINGE; j++) { if (j) H[j].copy(H[j - 1]).addScaledVector(oben, 0.05); H[j].addScaledVector(T[j], -H[j].dot(T[j])); if (H[j].lengthSq() < 1e-6) H[j].set(0, 0, 1).addScaledVector(T[j], -T[j].z); H[j].normalize(); S[j].crossVectors(H[j], T[j]); }
      let q = 0; for (let j = 0; j <= RINGE; j++) for (let i = 0; i <= SEITEN; i++, q += 3) { const a = i / SEITEN * 2 * PI, c = cos(a), s = sin(a), r = dick[j], y = s < 0 ? 0.9 : 1.08; for (let k = 0; k < 3; k++) { const x = S[j].getComponent(k) * c + H[j].getComponent(k) * s * y; nor[q + k] = x; pos[q + k] = M[j].getComponent(k) + x * r; } }
      for (let j = 0; j <= RINGE; j++, q += 6) { const s = j / RINGE, quaste = sanft((s - 0.86) / 0.08), hoch = dick[j] * (0.85 + (j % 3 === 0 ? 0.95 : 0.1)) + quaste * 0.034 * (1.15 - (s - 0.86) / 0.14) * (j % 2 ? 1 : 0.6) * sanft(dick[j] / 0.001); for (let k = 0; k < 3; k++) { const o = M[j].getComponent(k), y = H[j].getComponent(k), z = T[j].getComponent(k); nor[q + k] = nor[q + 3 + k] = S[j].getComponent(k); pos[q + k] = o + y * dick[j] * 0.9; pos[q + 3 + k] = o + y * (dick[j] * 0.9 + hoch) - z * hoch * 0.9; } }
      leibG.attributes.position.needsUpdate = leibG.attributes.normal.needsUpdate = true;
      // Kopf: blickt beim Schreiben auf die Pinselspitze, das Maul geht dabei auf
      const kl = sanft(L / 0.09) * sanft((ende - L) / 0.05), bruell = exp(-(((t - ZEIT.schrift[3][1] - 0.55) / 0.3) ** 2)); kopf.visible = kl > 0.01;
      v.copy(oben).addScaledVector(w, -oben.dot(w)).normalize(); S[0].crossVectors(v, w); m4.makeBasis(S[0], v, w); kopf.quaternion.setFromRotationMatrix(m4); kopf.scale.setScalar(KOPF * max(kl, 0.001)); kopf.position.copy(M[0]).addScaledVector(w, KOPF * 0.42 * kl);
      kiefer.rotation.x = 0.12 + 0.3 * schreibt * (sitzt ? 1 : 0.7) + 0.5 * bruell + 0.03 * sin(t * 9);
      for (const b of beine) { const j = Math.round(b.s * RINGE), r = dick[j]; b.m.visible = r > 0.001; if (!b.m.visible) continue; m4.makeBasis(S[j], H[j], T[j]); b.m.quaternion.setFromRotationMatrix(m4); b.m.rotateX(0.5 * sin(t * 5 + b.s * 9 + b.x * 0.9) + 0.25); b.m.position.copy(M[j]).addScaledVector(S[j], b.x * r * 0.6).addScaledVector(H[j], -r * 0.35); b.m.scale.set(b.x * r * 1.5, r * 1.5, r * 1.5); }
      // Schrift
      uS.uStand.value.set(stand(0, t), stand(1, t), stand(2, t), stand(3, t)); uS.uWeg.value = klemm((t - ZEIT.zerfall[0]) / (ZEIT.zerfall[1] - ZEIT.zerfall[0])); uS.uBlitz.value = bruell * 1.3 + 0.12 * (0.5 + 0.5 * sin(t * 3)); schrift.visible = t > ZEIT.schrift[0][0] && t < ZEIT.zerfall[1];
      if (teilchen && da > 0.9) for (rest = min(rest + dt * 110, 8); rest >= 1; rest--) {
        if (sitzt) { teilchen('drache', spitze); v.copy(kopf.position).addScaledVector(w, KOPF * 0.55); teilchen('drachenatem', v.lerp(spitze, Math.random())); }
        else if (uS.uWeg.value > 0 && uS.uWeg.value < 0.9) teilchen('drachenasche', v.set(MITTE.x + (Math.random() - 0.5) * 2 * FELD, MITTE.y + (0.9 - uS.uWeg.value * 1.7 + (Math.random() - 0.5) * 0.5) * -FELD, MITTE.z + 0.01));
        else if (Math.random() < 0.25) teilchen('drache', M[Math.random() * RINGE * 0.8 | 0]);
      }
    },
  };
}
