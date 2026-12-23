// Laub: Karten mit Blätterbüscheln (Textur-Atlas), im Wind bewegt, durchscheinend im Gegenlicht.
import { laubTextur } from '../render/texturen.js';

export const wind = { value: 0 };
const FELD = { Eiche: [0, 0.5], Birke: [0.5, 0.5], Kiefer: [0, 0], Busch: [0.5, 0] }; // Lage im Atlas (u, v)
const cache = new Map();
// Blüten nehmen vom Atlas nur Form und Helligkeit, die Farbe kommt von hier: [Farbe, Gegenlicht]
const BLUETE = { bluete: [0xf2bccb, 'vec3(1.25,1.0,1.02)'], 'bluete-rot': [0xb23a34, 'vec3(1.3,.8,.7)'], 'bluete-weiss': [0xe9e2d0, 'vec3(1.1,1.05,.9)'], 'bluete-gelb': [0xdca63a, 'vec3(1.3,1.1,.5)'] };
export function laubMaterial(T, art = 'laub') {
  if (cache.has(art)) return cache.get(art);
  const bl = BLUETE[art];
  const m = new T.MeshStandardMaterial({ color: bl ? bl[0] : 0xffffff, map: laubTextur, vertexColors: true, alphaTest: 0.36, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.66 });
  m.userData.laub = true; // weich: test-daecher prüft es nicht auf Kollision
  m.customProgramCacheKey = () => 'laub-' + art;
  m.onBeforeCompile = (sh) => {
    if (bl) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `vec4 blatt=texture2D(map,vMapUv); diffuseColor.a*=blatt.a; diffuseColor.rgb*=clamp(.42+dot(blatt.rgb,vec3(.33))*4.2,.42,1.25);`);
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 wo=instanceMatrix[3].xz;
      #else
        vec2 wo=vec2(0.0);
      #endif
      float wk=min(transformed.y*.06,1.0); transformed.x+=(sin(uWind*1.1+wo.x*.07+wo.y*.05)*.10+sin(uWind*3.1+transformed.y*1.3+transformed.x*2.0+wo.x)*.035)*wk; transformed.z+=(cos(uWind*.9+wo.x*.05)*.07+sin(uWind*3.7+transformed.z*2.3+wo.y)*.03)*wk;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.12; material.specularColor*=.6; material.specularColorBlended*=.6; // sonst spiegelt der Kronenrand den Himmel')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS>0
      { float gegen=pow(max(dot(-geometryViewDir,directLight.direction),0.0),2.0)*.8+.14; reflectedLight.directDiffuse+=diffuseColor.rgb*${bl ? bl[1] : 'vec3(1.35,1.3,.45)'}*directLight.color*gegen*.42; }
      #endif
      reflectedLight.indirectSpecular*=.12; reflectedLight.directSpecular*=.5;`);
  };
  cache.set(art, m); return m;
}
/** Laubkarten um die Triebspitzen. tips: [Punkt, Radius, Höhe], mitte = Kronenmitte (für runde Beleuchtung). */
export function laubGeometrie(T, rng, tips, mitte, art, karten, groesse, ton = 1) {
  const P = [], N = [], U = [], C = [], I = [], [u0, v0] = FELD[art]; const q = new T.Quaternion(), e = new T.Euler(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
  let weit = 0.1; for (const [t, r] of tips) weit = Math.max(weit, t.distanceTo(mitte) + r);
  for (const [t, r, h] of tips) for (let i = 0; i < karten; i++) {
    const w = rng() * 6.283, z = rng() * 2 - 1, s = Math.sqrt(1 - z * z), rad = r * (karten > 3 ? 0.35 + 0.5 * rng() : 0.3);
    c.set(t.x + Math.cos(w) * s * rad, t.y + z * h * 0.6, t.z + Math.sin(w) * s * rad);
    if (art === 'Kiefer') e.set(-1.35 + (rng() - 0.5) * 0.9, w, (rng() - 0.5) * 0.5, 'YXZ'); else e.set((rng() - 0.5) * 2.6, rng() * 6.283, (rng() - 0.5) * 2.6, 'YXZ');
    q.setFromEuler(e); const g = r * groesse * (0.8 + 0.4 * rng()); a.set(g, 0, 0).applyQuaternion(q); b.set(0, g, 0).applyQuaternion(q);
    const k = P.length / 3, tief = Math.min(1, c.distanceTo(mitte) / weit), hell = ton * (0.42 + 0.62 * tief + 0.18 * (rng() - 0.5)) * (0.82 + 0.2 * Math.max(0, (c.y - mitte.y) / weit)), warm = rng(), jx = (rng() - 0.5) * 0.5, jz = (rng() - 0.5) * 0.5;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = c.x + a.x * x + b.x * y, py = c.y + a.y * x + b.y * y, pz = c.z + a.z * x + b.z * y; P.push(px, py, pz);
      // Licht je Ast statt je Krone: Mischung aus Astmitte, Kronenmitte und Zufall je Karte (sonst wirkt der Baum wie eine Kugel)
      n.set((px - t.x) / r * 0.75 + (px - mitte.x) / weit * 0.8 + jx, (py - t.y) / h * 0.75 + (py - mitte.y) / weit * 0.7 + 0.42, (pz - t.z) / r * 0.75 + (pz - mitte.z) / weit * 0.8 + jz).normalize(); N.push(n.x, n.y, n.z);
      U.push(u0 + (x + 1) * 0.25 * 0.992 + 0.001, v0 + (y + 1) * 0.25 * 0.992 + 0.001); C.push(hell * (0.95 + 0.14 * warm), hell, hell * (0.96 - 0.1 * warm));
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
