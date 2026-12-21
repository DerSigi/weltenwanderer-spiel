// Baukasten für die Waffenmodelle: Bauteile in Millimetern, gefräste Kanten, saubere Normalen, wenige Meshes.
// Achsen beim Bauen: x = rechts, y = oben, v = nach vorn (Mündung). Fertige Modelle sind in Metern, Lauf nach -Z.
//
// Alle festen Teile einer (Unter-)Gruppe landen in EINEM Mesh. Farbe und Kantenabrieb stecken in der Vertexfarbe (rgb, a),
// der Werkstoff in einem Vertexwert (Zeile in STOFFE). Der Shader liest Textur-Ebene, Rauheit, Metall und Griffmuster
// daraus ab. Dazu kommt je Waffe eine kleine 3D-Textur mit Umgebungsverdeckung (dunkle Fugen und Innenecken).
import * as THREE from 'three';
import { TEX_GLSL } from '../world/detail.js';
import { texUniforms, ebene } from '../render/texturen.js';

// Werkstoffe: Farbe, Textur-Ebene, Kacheln/m, Normalenstärke, Anteil Texturfarbe | Rauheit, Metall, Musterteilung (mm, 0 = glatt), Abrieb/Leuchten
const S = (farbe, surf, kachel, staerke, anteil, rauh, metall, muster = 0, abrieb = 0) => ({ farbe, surf, kachel, staerke, anteil, rauh, metall, muster, abrieb });
export const STOFFE = {
  stahl:   S(0x4b4c50, 'metall', 6, 0.22, 0.5, 0.46, 0.7, 0, 0.7),   // phosphatiert
  alu:     S(0x414447, 'metall', 9, 0.16, 0.35, 0.43, 0.45, 0, 0.6), // hart eloxiert
  brueniert: S(0x474b55, 'metall', 5, 0.18, 0.5, 0.27, 0.85, 0, 0.8), // tief brüniert, glänzend
  blank:   S(0x9b9a96, 'metall', 7, 0.3, 0.6, 0.27, 1, 0, 0.3),       // blanker Stahl
  edel:    S(0x8f8d88, 'metall', 7, 0.14, 0.2, 0.3, 1, 0, 0.35),   // gebürsteter Edelstahl
  poly:    S(0x3a3b3e, 'polymer', 17, 0.2, 0.3, 0.58, 0, 0, 0.2),      // glasfaserverstärkter Kunststoff
  griff:   S(0x353639, 'polymer', 17, 0.15, 0.3, 0.68, 0, 2.3, 0.15), // Kunststoff mit Griffstruktur
  gummi:   S(0x2a2a2b, 'polymer', 14, 0.3, 0.4, 0.86, 0, 0, 0.05),
  holz:    S(0x573520, 'holz', 3.2, 0.16, 0.9, 0.36, 0, 0, 0.12),     // geöltes Nussholz
  fisch:   S(0x40271a, 'holz', 3.2, 0.1, 0.7, 0.55, 0, 1.7, 0.1),     // Fischhaut (geschnittene Rauten)
  messing: S(0xb98a3c, 'metall', 9, 0.3, 0.6, 0.27, 1, 0, 0.1),
  kupfer:  S(0xa85c34, 'metall', 9, 0.3, 0.6, 0.33, 1, 0, 0.1),
  lack:    S(0xc8c8c4, 'polymer', 9, 0.1, 0.4, 0.55, 0, 0, 0),        // Markierungen, Lack
  loch:    S(0x050506, 'polymer', 9, 0, 0, 0.95, 0, 0, 0),            // Bohrungen
  glut:    S(0x6fe3e8, 'polymer', 9, 0, 0, 0.4, 0, 0, 2.6),           // leuchtet (Tritium, LED, Spulen)
};
const NAMEN = Object.keys(STOFFE), GLUT = NAMEN.indexOf('glut'), LOCH = NAMEN.indexOf('loch');
const stoffU = {
  uStA: { value: NAMEN.map(n => { const s = STOFFE[n]; return new THREE.Vector4(ebene(s.surf), s.kachel, s.staerke, s.anteil); }) },
  uStB: { value: NAMEN.map(n => { const s = STOFFE[n]; return new THREE.Vector4(s.rauh, s.metall, s.muster / 1000, s.abrieb); }) },
};
/** Verstärkung des Umgebungslichts auf Waffen: dunkle Metalle bleiben auch im Gegenlicht lesbar. 1 = physikalisch. */
export const waffenLicht = { value: 1.3 };
const _c = new THREE.Color();

// ---------- Oberfläche ----------
const FRAG = `
varying vec3 lP; varying vec3 lN; varying float vSt; varying mat3 vM; varying vec3 vAoP;
precision highp sampler3D; uniform sampler3D uAO; uniform vec3 uAoA; uniform float uLicht; uniform vec3 uAoB; uniform vec4 uStA[${NAMEN.length}]; uniform vec4 uStB[${NAMEN.length}];
vec4 oF; vec3 oN; float oAb; float oAO; float oMu;
${TEX_GLSL}
// Rautenmuster: Versatz der Normalen, Rückgabe = Höhe 0..1
float rauten(vec2 q, float t, out vec2 g){ q*=4.4429/t; float w=1.0-smoothstep(1.3,3.4,max(fwidth(q.x),fwidth(q.y))); vec2 s=sin(q); g=vec2(s.x*cos(q.y),cos(q.x)*s.y)*w; return mix(.5,.5+.5*cos(q.x)*cos(q.y),w); }
`;
function werkstoff(toon, ao, ort) {
  const m = toon(0xffffff, { surf: false, vertexColors: true, roughness: 0.5, metalness: 0 }).clone();
  m.customProgramCacheKey = () => 'waffe1';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms, stoffU, ao, { uLicht: waffenLicht, uOrt: { value: ort } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float stoff; uniform vec3 uOrt; varying vec3 lP; varying vec3 lN; varying float vSt; varying mat3 vM; varying vec3 vAoP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nlP=position+uOrt; lN=normal; vSt=stoff; vM=mat3(modelViewMatrix); vAoP=lP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
      .replace('#include <color_fragment>', `
        int st=int(vSt+.5); vec4 sA=uStA[st], sB=uStB[st]; vec3 gN=normalize(lN);
        // Maserung und Schliff laufen längs zum Lauf: Achsen y und z tauschen
        dreiachs(lP.xzy*sA.y,gN.xzy,sA.x,oF,oN); oN=oN.xzy*sA.z;
        diffuseColor.rgb*=vColor.rgb*mix(vec3(1.0),oF.rgb,sA.w); oMu=1.0;
        if(sB.z>0.0){ vec3 w=pow(abs(gN),vec3(6.0)); w/=w.x+w.y+w.z; vec2 g; float h=0.0;
          h+=w.x*rauten(lP.zy,sB.z,g); oN+=w.x*vec3(0.0,g.y,g.x)*.55; h+=w.y*rauten(lP.xz,sB.z,g); oN+=w.y*vec3(g.x,0.0,g.y)*.55; h+=w.z*rauten(lP.xy,sB.z,g); oN+=w.z*vec3(g.x,g.y,0.0)*.55;
          oMu=.55+.75*h; diffuseColor.rgb*=oMu; }
        vec3 q=(lP+gN*.0055-uAoA)*uAoB; float o1=texture(uAO,q).r, o2=texture(uAO,(lP+gN*.013-uAoA)*uAoB).r;
        oAO=1.0-clamp((o1-.36)*1.35+(o2-.12)*1.0,0.0,.93);
        float koernung=mix(1.0,oF.r*oF.a,.45)+.17*sin(lP.z*83.0+lP.y*131.0+2.0*sin(lP.z*37.0+lP.x*210.0))+.12*sin(lP.z*241.0-lP.y*173.0+lP.x*90.0); oAb=${GLUT}==st?0.0:vColor.a*sB.w*smoothstep(.86,1.42,koernung)*.9*smoothstep(.2,.75,oAO);
        diffuseColor.rgb=mix(diffuseColor.rgb,sB.y>.3?vec3(.46,.45,.43):diffuseColor.rgb*2.2+.012,oAb);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(sB.x*mix(1.0,oF.a,.8),sB.y>.3?.3:.42,oAb),.06,1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sB.y>.3?mix(sB.y,1.0,oAb):0.0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalize(vM[0])*oN.x+normalize(vM[1])*oN.y+normalize(vM[2])*oN.z);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(st==${GLUT}) totalEmissiveRadiance+=vColor.rgb*sB.w;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse*=oAO*uLicht; reflectedLight.indirectSpecular*=oAO*uLicht*mix(1.0,oAO,.5); reflectedLight.directDiffuse*=mix(1.0,oAO,.65); reflectedLight.directSpecular*=mix(1.0,oAO,.85);
        if(st==${LOCH}){ reflectedLight.indirectSpecular*=.15; reflectedLight.directSpecular*=.15; }`);
  };
  return m;
}
/** Leuchtpunkt eines Rotpunktvisiers: liegt optisch im Unendlichen und zeigt immer genau dorthin, wohin der Lauf zeigt. */
function punktMaterial(farbe, art) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uF: { value: new THREE.Color(farbe) }, uArt: { value: art } },
    vertexShader: 'varying vec3 vP; varying vec3 vA; varying vec3 vR; void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); vP=p.xyz; vA=mat3(modelViewMatrix)*vec3(0.0,0.0,-1.0); vR=mat3(modelViewMatrix)*vec3(1.0,0.0,0.0); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec3 vP; varying vec3 vA; varying vec3 vR; uniform vec3 uF; uniform float uArt;
      void main(){ vec3 a=normalize(vA), d=normalize(vP); float w=length(d-a*dot(d,a))/max(dot(d,a),.01), px=max(fwidth(w),1e-5);
        float k=1.0-smoothstep(.0012-px*.5,.0012+px,w); k+=.10*exp(-w*w/(.0034*.0034));
        if(uArt>.5){ float r=abs(w-.019)-.0006; k+=(1.0-smoothstep(-px*.4,px,r))*.8+.05*exp(-r*r*9e4); vec3 e=d-a*dot(d,a); vec3 R=normalize(vR), U=cross(a,R); float s=min(abs(dot(e,R)),abs(dot(e,U)));
          k+=(1.0-smoothstep(.0004,.0004+px,s))*step(.019,w)*step(w,.0245)*.8; }
        if(k<.002||dot(d,a)<.5) discard; gl_FragColor=vec4(uF*k*5.0,1.0); }`,
  });
}

// ---------- Umrisse ----------
/** Rechteck als Umriss [a,b,r]. */
export const eck = (a0, a1, b0, b1, r = 0) => [[a0, b0, r], [a1, b0, r], [a1, b1, r], [a0, b1, r]];
/** Umriss spiegeln (x → -x) und zu einem geschlossenen Querschnitt ergänzen. Punkte der rechten Hälfte von unten nach oben. */
export const spiegel = (p) => [...p, ...p.slice().reverse().filter(q => Math.abs(q[0]) > 1e-6).map(q => [-q[0], q[1], q[2]])];
const flaeche = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
// Ecken abrunden. Ergebnis: Punkte [a,b,kennung]; gleiche Kennung ≥ 0 = kleine Rundung (gilt als Kante)
function runden(p) {
  const out = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = p[i], a = p[(i + n - 1) % n], b = p[(i + 1) % n];
    if (!r) { out.push([x, y, -1]); continue; }
    let ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const dreh = Math.PI - Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))); if (dreh < 0.05) { out.push([x, y, -1]); continue; }
    const t = Math.min(r * Math.tan(dreh / 2), la * 0.49, lb * 0.49), rr = t / Math.tan(dreh / 2);
    const mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my) || 1, d = Math.hypot(t, rr), cx = x + mx / ml * d, cy = y + my / ml * d;
    const w0 = Math.atan2(y + ay * t - cy, x + ax * t - cx); let w1 = Math.atan2(y + by * t - cy, x + bx * t - cx) - w0;
    if (w1 > Math.PI) w1 -= 2 * Math.PI; if (w1 < -Math.PI) w1 += 2 * Math.PI;
    const klein = rr <= 1.6, k = Math.max(1, Math.ceil(dreh / (klein ? 1 : rr > 6 ? 0.3 : 0.42)));
    for (let j = 0; j <= k; j++) out.push([cx + Math.cos(w0 + w1 * j / k) * rr, cy + Math.sin(w0 + w1 * j / k) * rr, klein ? i : -1]);
  }
  return out;
}
function einruecken(p, f) {
  return p.map(([x, y], i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    let ux = x - a[0], uy = y - a[1], vx = b[0] - x, vy = b[1] - y; const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const s = f / Math.max(0.35, 1 + ux * vx + uy * vy); return [x - (uy + vy) * s, y + (ux + vx) * s];
  });
}
/** Weiche Linie durch Stützpunkte (Catmull-Rom), k Zwischenschritte. */
export function linie(p, k = 5) {
  const o = [], n = p.length, D = p[0].length;
  for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k, r = []; for (let q = 0; q < D; q++) r.push(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); o.push(r); } }
  o.push(p[n - 1].slice()); return o;
}

// Strichschrift für eingeprägte Beschriftungen (Raster 4 × 6)
const ZEICHEN = { A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '00 06 46|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '01 10 20 31 36', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '01 10 30 41 42 33 13 04 05 16 36 45', T: '20 26|06 46', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 24 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40', 0: '10 01 05 16 36 45 41 30 10|01 45', 1: '05 16 10|00 20', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 13|33 42 41 30 10 01', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 10 01', 6: '45 36 16 05 01 10 30 41 42 33 03', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '01 10 30 41 45 36 16 05 04 13 43', '-': '13 33', '.': '20 21', '/': '00 46', '×': '11 35|15 31', '•': '22 24' };

/** Neue Werkbank. bauen(name, daten) liefert am Ende die fertige Gruppe. */
export function werkbank({ toon }) {
  const gruppen = [{ name: null, o: [0, 0, 0], P: [], N: [], C: [], S: [], glas: [] }]; let G = gruppen[0];
  const stapel = [new THREE.Matrix4()], extra = []; const A = new THREE.Vector3(), B = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion();

  // Dreiecke übernehmen: P = Ecken in mm (x,y,z mit z = -v), F = 1 je Dreieck, das zu einer gebrochenen Kante gehört
  function teil(stoff, P, F, o = {}) {
    const nT = P.length / 9, M = stapel[stapel.length - 1]; const sN = NAMEN.indexOf(stoff); if (sN < 0) throw new Error('Werkstoff ' + stoff);
    if (o.form) for (let i = 0; i < P.length; i += 3) { const p = { x: P[i], y: P[i + 1], v: -P[i + 2] }; o.form(p); P[i] = p.x; P[i + 1] = p.y; P[i + 2] = -p.v; }
    let vol = 0; for (let i = 0; i < P.length; i += 9) vol += P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6]);
    const um = o.offen ? !!o.um : vol < 0;
    const X = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { A.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M); A.toArray(X, i); }
    if (um) for (let i = 0; i < X.length; i += 9) for (let k = 0; k < 3; k++) { const t = X[i + 3 + k]; X[i + 3 + k] = X[i + 6 + k]; X[i + 6 + k] = t; }
    // Flächengewichtete Normalen: große Flächen bleiben plan, gebrochene Kanten verlaufen weich dazwischen
    const fn = new Float32Array(nT * 3), fa = new Float32Array(nT), ecken = new Map(), key = new Array(nT * 3);
    for (let t = 0; t < nT; t++) {
      const i = t * 9; A.set(X[i + 3] - X[i], X[i + 4] - X[i + 1], X[i + 5] - X[i + 2]); B.set(X[i + 6] - X[i], X[i + 7] - X[i + 1], X[i + 8] - X[i + 2]); A.cross(B); fa[t] = A.length(); if (fa[t] < 1e-7) { fa[t] = 0; continue; } A.divideScalar(fa[t]).toArray(fn, t * 3);
      for (let k = 0; k < 3; k++) { const h = Math.round(X[i + k * 3] * 200) + ',' + Math.round(X[i + k * 3 + 1] * 200) + ',' + Math.round(X[i + k * 3 + 2] * 200); key[t * 3 + k] = h; const l = ecken.get(h); if (l) l.push(t); else ecken.set(h, [t]); }
    }
    const grenze = Math.cos((o.glatt ?? 32) * Math.PI / 180), weit = Math.cos(78 * Math.PI / 180);
    const f = o.farbe ?? STOFFE[stoff].farbe; _c.set(f); if (o.hell) _c.multiplyScalar(o.hell); const ab = o.abrieb ?? 1;
    for (let t = 0; t < nT; t++) {
      if (!fa[t]) continue; const nx = fn[t * 3], ny = fn[t * 3 + 1], nz = fn[t * 3 + 2], kante = F?.[t];
      for (let k = 0; k < 3; k++) {
        const l = ecken.get(key[t * 3 + k]); let sx = 0, sy = 0, sz = 0;
        for (let stufe = 0; stufe < 2 && !(sx || sy || sz); stufe++) for (const u of l) {
          if (!stufe && F?.[u]) continue; const d = nx * fn[u * 3] + ny * fn[u * 3 + 1] + nz * fn[u * 3 + 2];
          if (d > (kante ? weit : grenze)) { sx += fn[u * 3] * fa[u]; sy += fn[u * 3 + 1] * fa[u]; sz += fn[u * 3 + 2] * fa[u]; }
        }
        const L = Math.hypot(sx, sy, sz) || 1, i = t * 9 + k * 3;
        G.P.push((X[i] - G.o[0]) / 1000, (X[i + 1] - G.o[1]) / 1000, (X[i + 2] + G.o[2]) / 1000); G.N.push(sx / L, sy / L, sz / L); G.C.push(_c.r, _c.g, _c.b, kante ? ab : 0); G.S.push(sN);
      }
    }
  }
  // Umriss (mit Löchern) entlang einer Tiefe t0..t1 ausziehen. abb(a,b,t) → [x,y,z]
  function auszug(stoff, umriss, t0, t1, abb, o = {}) {
    const f0 = o.enden?.[0] ?? o.fase ?? 0.5, f1 = o.enden?.[1] ?? o.fase ?? 0.5, P = [], F = [];
    const ringe = [umriss, ...(o.loecher || [])].map((p, i) => { const q = flaeche(p) > 0 === (i === 0) ? p : p.slice().reverse(); return runden(q); });
    const z = (a, b, c, k) => { P.push(...a, ...b, ...c); F.push(k ? 1 : 0); };
    const kapp = [];
    for (const r of ringe) {
      const i0 = f0 ? einruecken(r, f0) : r, i1 = f1 ? einruecken(r, f1) : r; kapp.push([i0, i1]);
      const lagen = [...(f0 ? [[i0, t0]] : []), [r, t0 + f0], [r, t1 - f1], ...(f1 ? [[i1, t1]] : [])];
      for (let l = 0; l < lagen.length - 1; l++) for (let i = 0; i < r.length; i++) {
        const j = (i + 1) % r.length, [u, tu] = lagen[l], [w, tw] = lagen[l + 1]; if (tw - tu < 1e-6) continue;
        const k = (f0 && l === 0) || (f1 && l === lagen.length - 2) || (r[i][2] >= 0 && r[i][2] === r[j][2]);
        const a = abb(u[i][0], u[i][1], tu), b = abb(u[j][0], u[j][1], tu), c = abb(w[j][0], w[j][1], tw), d = abb(w[i][0], w[i][1], tw); z(a, b, c, k); z(a, c, d, k);
      }
    }
    for (const s of [0, 1]) {
      const c = kapp.map(k => k[s].map(p => new THREE.Vector2(p[0], p[1]))), alle = c.flat(), t = s ? t1 : t0;
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c[0], c.slice(1))) { const q = [i, j, k].map(n => abb(alle[n].x, alle[n].y, t)); s ? z(q[0], q[1], q[2]) : z(q[0], q[2], q[1]); }
    }
    teil(stoff, P, F, o);
  }

  const K = {
    /** Seitenprofil [[v,y,r],…], Breite b um x. */
    platte: (s, p, b, o = {}) => auszug(s, p, (o.x || 0) - b / 2, (o.x || 0) + b / 2, (a, c, t) => [t, c, -a], o),
    /** Querschnitt [[x,y,r],…] von v0 bis v1. */
    strang: (s, p, v0, v1, o = {}) => auszug(s, p, -v1, -v0, (a, b, t) => [a, b, t], { ...o, enden: o.enden && [o.enden[1], o.enden[0]] }),
    /** Draufsicht [[x,v,r],…] von y0 bis y1. */
    deckel: (s, p, y0, y1, o = {}) => auszug(s, p, y0, y1, (a, b, t) => [a, t, -b], o),
    kasten(s, x, y, v, b, h, l, o = {}) { const r = Math.min(o.fase ?? 0.5, h * 0.3, l * 0.3); K.platte(s, eck(v - l / 2, v + l / 2, y - h / 2, y + h / 2, o.r ?? r), b, { ...o, x, fase: Math.min(o.fase ?? 0.5, b * 0.3) }); },
    /** Drehteil. profil [[a,r],…] entlang achse ('v','x','-x','y','-y','-v'), um (x,y,v). zu = Ringprofil (Rohr), rf(a,w,r) = Radius ändern. */
    dreh(s, profil, o = {}) {
      const { x = 0, y = 0, v = 0, achse = 'v', seg = 24, zu = false, rf } = o, P = [], F = [], n = profil.length, vz = achse[0] === '-' ? -1 : 1, ax = achse[achse.length - 1];
      const ort = (i, k) => { const [a, r0] = profil[i], w = (k % seg) / seg * Math.PI * 2, r = rf ? rf(a, w, r0) : r0, c = Math.cos(w) * r, d = Math.sin(w) * r, q = a * vz; return ax === 'v' ? [x + c, y + d, -v - q] : ax === 'x' ? [x + q, y + d, -v + c] : [x + c, y + q, -v + d]; };
      for (let i = 0; i < (zu ? n : n - 1); i++) { const j = (i + 1) % n, da = Math.abs(profil[j][0] - profil[i][0]), dr = Math.abs(profil[j][1] - profil[i][1]), k = da > 0.05 && dr > 0.05 && Math.hypot(da, dr) < (o.kante ?? 1.7);
        for (let q = 0; q < seg; q++) { const a = ort(i, q), b = ort(i, q + 1), c = ort(j, q + 1), d = ort(j, q); if (profil[i][1] > 1e-6) { P.push(...a, ...b, ...c); F.push(k); } if (profil[j][1] > 1e-6) { P.push(...a, ...c, ...d); F.push(k); } } }
      teil(s, P, F, { glatt: 40, um: vz > 0, ...o });
    },
    /** Bolzen: Vollzylinder mit gebrochenen Kanten, Mitte (x,y,v), Länge l. */
    bolzen(s, x, y, v, r, l, achse = 'x', o = {}) { const f = o.fase ?? Math.min(0.5, r * 0.25), h = l / 2; K.dreh(s, [[-h, 0], [-h, r - f], [-h + f, r], [h - f, r], [h, r - f], [h, 0]], { seg: r < 3 ? 12 : r < 7 ? 18 : 28, ...o, x, y, v, achse }); },
    rohr(s, v0, v1, ra, ri, o = {}) { const f = o.fase ?? 0.5; K.dreh(s, [[v0, ri], [v0, ra - f], [v0 + f, ra], [v1 - f, ra], [v1, ra - f], [v1, ri]], { ...o, zu: true }); },
    /** Schraube auf einer Fläche; achse = Blickrichtung des Kopfes. art: 'inbus' | 'schlitz' | 'stift'. */
    schraube(x, y, v, r, achse, art = 'inbus', o = {}) {
      const h = o.h ?? 0.9, s = o.stoff || 'stahl';
      if (art === 'inbus') { const ri = r * 0.5; K.dreh(s, [[-1, r], [h - 0.4, r], [h, r - 0.4], [h, ri], [h - 1.3, ri], [h - 1.3, 0]], { seg: 18, abrieb: 1, ...o, x, y, v, achse, rf: (a, w, q) => q === ri ? ri / Math.cos(((w + 7) % (Math.PI / 3)) - Math.PI / 6) * 0.95 : q });
        K.dreh('loch', [[h - 1.25, ri * 0.93], [h - 1.25, 0]], { seg: 6, x, y, v, achse, offen: true }); K.dreh('loch', [[h - 1.25, 0], [h - 1.25, ri * 0.93]], { seg: 6, x, y, v, achse, offen: true }); }
      else { K.dreh(s, [[-1, r], [h - 0.35, r], [h, r - 0.45], [h, 0]], { seg: 16, abrieb: 1, ...o, x, y, v, achse });
        if (art === 'schlitz') { const q = achse[0] === '-' ? -1 : 1, d = (h - 0.05) * q, l = r * 1.5; achse.endsWith('x') ? K.lage({ x: x + d, y, v, rx: o.w ?? 0.5 }, () => K.kasten('loch', 0, 0, 0, 0.3, r * 0.3, l, { fase: 0 })) : K.lage({ x, y: y + d, v, ry: o.w ?? 0.5 }, () => K.kasten('loch', 0, 0, 0, r * 0.3, 0.3, l, { fase: 0 })); } }
    },
    /** Körper aus Querschnitten: {v,y,x?,b (Breite),t (Tiefe),w (Neigung in Grad),e (Rundung 2 = Ellipse … 8 = Kasten)}. Schnittebene steht senkrecht zur Führung; w = 0 heißt Tiefe zeigt nach vorn. */
    huelle(s, schnitte, o = {}) {
      const n = o.n ?? 24, q = o.weich ? linie(schnitte.map(c => [c.v, c.y, c.x || 0, c.b, c.t, c.w || 0, c.e || 3]), o.weich).map(a => ({ v: a[0], y: a[1], x: a[2], b: a[3], t: a[4], w: a[5], e: a[6] })) : schnitte, P = [], F = [], f = o.fase ?? 0.8;
      const ring = (c, m = 0, dv = 0, dy = 0) => { const r = [], w = (c.w || 0) * Math.PI / 180, e = 2 / (c.e || 3); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), px = Math.sign(sa) * Math.abs(sa) ** e * (c.b / 2 - m), pt = Math.sign(ca) * Math.abs(ca) ** e * (c.t / 2 - m); r.push([(c.x || 0) + px, c.y + pt * Math.sin(w) + dy, -(c.v + pt * Math.cos(w) + dv)]); } return r; };
      const rand = (c, d) => { const dv = c.v - d.v, dy = c.y - d.y, l = Math.hypot(dv, dy) || 1; return ring(c, f, dv / l * f, dy / l * f); };
      const R = [rand(q[0], q[1]), ...q.map(c => ring(c)), rand(q[q.length - 1], q[q.length - 2])];
      for (let l = 0; l < R.length - 1; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = l === 0 || l === R.length - 2; P.push(...R[l][i], ...R[l][j], ...R[l + 1][j], ...R[l][i], ...R[l + 1][j], ...R[l + 1][i]); F.push(k, k); }
      for (const [r, d] of [[R[0], 1], [R[R.length - 1], 0]]) for (let i = 1; i < n - 1; i++) { P.push(...r[0], ...(d ? r[i + 1] : r[i]), ...(d ? r[i] : r[i + 1])); F.push(0); }
      teil(s, P, F, { glatt: 50, ...o });
    },
    /** Blechstreifen entlang einer Linie in der Seitenansicht (Abzugsbügel, Haken). */
    band(s, p, b, d, o = {}) { const q = o.k === 0 ? p : linie(p, o.k ?? 5), l = [], r = []; q.forEach((c, i) => { const a = q[Math.max(0, i - 1)], e = q[Math.min(q.length - 1, i + 1)], x = e[0] - a[0], y = e[1] - a[1], m = Math.hypot(x, y), h = (c[2] ?? d) / 2; l.push([c[0] - y / m * h, c[1] + x / m * h]); r.push([c[0] + y / m * h, c[1] - x / m * h]); }); K.platte(s, [...l, ...r.reverse()], b, { fase: Math.min(0.6, d * 0.3), glatt: 45, ...o }); },
    /** Runder Draht durch Punkte [x,y,v]. */
    draht(s, p, r, o = {}) {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(a[0], a[1], -a[2])), !!o.ring, 'catmullrom', o.spannung ?? 0.5), o.k ?? p.length * 4, r, o.seg ?? 8, !!o.ring).toNonIndexed(); teil(s, Array.from(g.attributes.position.array), null, { glatt: 60, ...o });
      if (!o.ring) for (const [a, b] of [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]) { const k = new THREE.SphereGeometry(r, o.seg ?? 8, 4).toNonIndexed(), q = Array.from(k.attributes.position.array); for (let i = 0; i < q.length; i += 3) { q[i] += a[0]; q[i + 1] += a[1]; q[i + 2] -= a[2]; } teil(s, q, null, { glatt: 60, ...o }); }
    },
    /** Rohrmantel aus einem Querschnitt (gegen den Uhrzeigersinn, von vorn auf +x rechts gesehen), je Seite eine Platte mit Löchern. loecher(i) → [[v0,v1,s0,s1,r],…], s = Lage 0..1 quer. */
    mantel(s, q, v0, v1, d, loecher, o = {}) {
      const f = o.fase ?? 0.45, p = flaeche(q) > 0 ? q : q.slice().reverse();
      p.forEach((a, i) => { if (o.ohne?.includes(i)) return; const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, nx = dy, ny = -dx;
        const L = (loecher?.(i, l) || []).map(([a0, a1, s0, s1, r]) => eck(s0 * l, s1 * l, -a1, -a0, r ?? 2));
        auszug(s, eck(-f * 0.85, l + f * 0.85, -v1, -v0), -d, 0, (m, z, t) => [a[0] + dx * m + nx * t, a[1] + dy * m + ny * t, z], { ...o, fase: f, loecher: L }); });
    },
    /** Schiene mit Quernuten (10-mm-Teilung) auf Höhe y (Oberkante). */
    schiene(v0, v1, y, o = {}) {
      const s = o.stoff || 'alu', w = o.w || 0; const quer = (h0, h1) => [[-6.2, h0], [6.2, h0], [7.8, h1 - 4.4], [10.4, h1 - 2.2], [8.2, h1], [-8.2, h1], [-10.4, h1 - 2.2], [-7.8, h1 - 4.4]];
      const bau = () => { K.strang(s, [[-6.6, -(o.fuss ?? 7)], [6.6, -(o.fuss ?? 7)], [7.6, -3], [-7.6, -3]], v0, v1, { fase: 0.3, ...o }); const n = Math.floor((v1 - v0 + 5.2) / 10), rest = (v1 - v0 - (n * 10 - 5.2)) / 2; for (let i = 0; i < n; i++) K.strang(s, quer(-5, 0), v0 + rest + i * 10, v0 + rest + i * 10 + 4.8, { fase: 0.4, ...o }); };
      K.lage({ x: o.x || 0, y, rz: w }, bau);
    },
    /** Beschriftung auf einer Seitenfläche: seite 1 = rechts, -1 = links; (v,y) = linker unterer Anfang aus Sicht des Betrachters. */
    schrift(text, seite, x, y, v, h, o = {}) {
      const e = h / 6, d = (o.dick ?? 0.13) * h / 2, X = seite * (x + 0.12); let v0 = 0; const P = [];
      for (const z of text.toUpperCase()) { for (const zug of (ZEICHEN[z] || '').split('|')) { const p = zug.split(' ').filter(Boolean).map(a => [v0 + a[0] * e * 0.9, a[1] * e]);
          for (let i = 0; i < p.length - 1; i++) { let dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1]; const l = Math.hypot(dx, dy); dx *= d / l; dy *= d / l; const a = p[i], b = p[i + 1], q = [[a[0] - dx - dy, a[1] - dy + dx], [a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx]].map(c => [X, y + c[1], -(v + seite * c[0])]); P.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); } } v0 += e * (z === 'I' || z === '.' || z === '1' ? 3.6 : 5); }
      if (P.length) teil(o.stoff || 'lack', P, null, { hell: 0.4, ...o, offen: true });
    },
    /** Teile innerhalb von fn verschieben/drehen (rx, ry, rz im Modellraum). */
    lage({ x = 0, y = 0, v = 0, rx = 0, ry = 0, rz = 0 }, fn) { stapel.push(stapel[stapel.length - 1].clone().multiply(_m.compose(A.set(x, y, -v), _q.setFromEuler(_e.set(rx, ry, rz)), B.set(1, 1, 1)))); fn(); stapel.pop(); },
    beid(fn) { fn(1); fn(-1); },
    /** Bewegliche Untergruppe mit Drehpunkt [x,y,v]; Maße in fn bleiben im Waffenraum. */
    gruppe(name, o, fn) { const alt = G; G = { name, o, P: [], N: [], C: [], S: [], glas: [] }; gruppen.push(G); fn(); G = alt; },
    /** Dünnes Glas (Kreis: r, sonst b × h) senkrecht zum Lauf. */
    glas(x, y, v, b, h, o = {}) { G.glas.push({ x, y, v, b, h, r: o.r, farbe: o.farbe ?? 0x8fb0c4, dicht: o.dicht ?? 0.1 }); },
    leuchtpunkt(y, v, b, h, farbe = 0xff1c0a, art = 0) { extra.push({ y, v, b, h, farbe, art }); },
    /** Alles zusammenführen. */
    fertig(name, daten) {
      const root = new THREE.Group(); root.userData = { name, ...daten }; const ao = verdeckung(gruppen);
      for (const g of gruppen) {
        const ziel = g.name ? new THREE.Group() : root; if (g.name) { ziel.name = g.name; ziel.position.set(g.o[0] / 1000, g.o[1] / 1000, -g.o[2] / 1000); root.add(ziel); }
        if (g.P.length) { const m = new THREE.Mesh(packen(g), werkstoff(toon, ao, ziel.position.clone().multiplyScalar(g.name ? 1 : 0))); m.castShadow = m.receiveShadow = true; ziel.add(m); }
        for (const q of g.glas) { const geo = q.r ? new THREE.CircleGeometry(q.r / 1000, 28) : new THREE.PlaneGeometry(q.b / 1000, q.h / 1000); geo.translate((q.x - g.o[0]) / 1000, (q.y - g.o[1]) / 1000, -(q.v - g.o[2]) / 1000);
          const m = new THREE.Mesh(geo, toon(q.farbe, { surf: false, transparent: true, opacity: q.dicht, roughness: 0.04, metalness: q.dicht > 0.5 ? 0.9 : 0, depthWrite: false, side: THREE.DoubleSide, roh: true })); m.renderOrder = 2; ziel.add(m); }
      }
      for (const p of extra) { const geo = new THREE.PlaneGeometry(p.b / 1000, p.h / 1000); geo.translate(0, p.y / 1000, -p.v / 1000); const m = new THREE.Mesh(geo, punktMaterial(p.farbe, p.art)); m.name = 'punkt'; m.renderOrder = 3; root.add(m); }
      return root;
    },
  };
  return K;
}

// Ecken zusammenlegen → indizierte Geometrie
function packen({ P, N, C, S }) {
  const n = S.length, idx = new Uint32Array(n), finde = new Map(), von = [];
  for (let i = 0; i < n; i++) { const a = i * 3, k = Math.round(P[a] * 1e5) + ',' + Math.round(P[a + 1] * 1e5) + ',' + Math.round(P[a + 2] * 1e5) + ',' + Math.round(N[a] * 60) + ',' + Math.round(N[a + 1] * 60) + ',' + Math.round(N[a + 2] * 60) + ',' + S[i] + ',' + Math.round(C[i * 4] * 999) + ',' + Math.round(C[i * 4 + 2] * 999) + ',' + C[i * 4 + 3]; let j = finde.get(k); if (j === undefined) { j = von.length; finde.set(k, j); von.push(i); } idx[i] = j; }
  const m = von.length, p = new Float32Array(m * 3), q = new Int16Array(m * 3), c = new Uint16Array(m * 4), s = new Float32Array(m);
  von.forEach((i, j) => { for (let k = 0; k < 3; k++) { p[j * 3 + k] = P[i * 3 + k]; q[j * 3 + k] = Math.round(N[i * 3 + k] * 32767); } for (let k = 0; k < 4; k++) c[j * 4 + k] = Math.round(Math.min(1, C[i * 4 + k]) * 65535); s[j] = S[i]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('stoff', new THREE.BufferAttribute(s, 1));
  g.setIndex(new THREE.BufferAttribute(m < 65535 ? new Uint16Array(idx) : idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// Umgebungsverdeckung: Oberflächen in ein 4-mm-Raster eintragen und weichzeichnen
function verdeckung(gruppen) {
  const E = 0.004, R = 5, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const ort = (g, i, k) => g.P[i + k] + (k === 2 ? -g.o[2] : g.o[k]) / 1000;
  for (const g of gruppen) for (let i = 0; i < g.P.length; i += 3) for (let k = 0; k < 3; k++) { const w = ort(g, i, k); if (w < lo[k]) lo[k] = w; if (w > hi[k]) hi[k] = w; }
  const D = lo.map((l, k) => Math.ceil((hi[k] - l) / E) + 2 * R), [X, Y, Z] = D; let f = new Float32Array(X * Y * Z), h = new Float32Array(X * Y * Z);
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (const g of gruppen) for (let i = 0; i < g.P.length; i += 9) {
    for (let k = 0; k < 3; k++) { a[k] = (ort(g, i, k) - lo[k]) / E + R; b[k] = (ort(g, i + 3, k) - lo[k]) / E + R - a[k]; c[k] = (ort(g, i + 6, k) - lo[k]) / E + R - a[k]; }
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(...b), Math.hypot(...c), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2])) * 1.5));
    for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) f[((a[0] + b[0] * u / n + c[0] * w / n) | 0) + X * (((a[1] + b[1] * u / n + c[1] * w / n) | 0) + Y * ((a[2] + b[2] * u / n + c[2] * w / n) | 0))] = 1;
  }
  for (const s of [1, X, X * Y, 1, X, X * Y]) { const n = f.length - s; h.set(f); for (let i = s; i < n; i++) h[i] = (f[i - s] + f[i] * 2 + f[i + s]) / 4; [f, h] = [h, f]; }
  const d = new Uint8Array(f.length); for (let i = 0; i < d.length; i++) d[i] = Math.min(255, f[i] * 255);
  const t = new THREE.Data3DTexture(d, X, Y, Z); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return { uAO: { value: t }, uAoA: { value: new THREE.Vector3(...lo.map(l => l - R * E)) }, uAoB: { value: new THREE.Vector3(1 / (X * E), 1 / (Y * E), 1 / (Z * E)) } };
}
