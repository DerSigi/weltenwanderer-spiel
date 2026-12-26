// Gemeinsames für alle Gleiter: Ripstop-Gewebe (durchscheinend, mit Kästchenstruktur), bedruckte Stoffe,
// Flächenfallschirm mit Kammern, Leinenkaskaden, Tragegurte und Steuerschlaufen.
import * as T from 'three';
import { finishSurface } from '../world/detail.js';

const mats = new Map(), bilder = new Map();
/** Druckbild für Stoff: malen(c, w, h) auf eigener Leinwand, je Schlüssel einmal. */
export function bild(key, w, h, malen, wiederholen = false) {
  if (bilder.has(key)) return bilder.get(key); if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; malen(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (wiederholen) t.wrapS = t.wrapT = T.RepeatWrapping; bilder.set(key, t); return t;
}
/** Gewebe: map = Druckbild, durch = Lichtdurchlass (0…1), kaestchen = Ripstop-Raster in Metern (0 = glatt). */
export function gewebe(key, { map = null, farbe = 0xffffff, rauh = 0.62, durch = 0.5, kaestchen = 0.011, surf = 'stoff', vertexColors = false } = {}) {
  if (mats.has(key)) return mats.get(key);
  const m = new T.MeshStandardMaterial({ color: farbe, map, roughness: rauh, metalness: 0, side: T.DoubleSide, vertexColors }); finishSurface(m, { surf, kachel: 2.2, staerke: surf === 'stoff' ? 0.4 : 0.05, farbe: 0.35 });
  const vor = m.onBeforeCompile, k0 = m.customProgramCacheKey; m.customProgramCacheKey = () => k0() + 'gewebe' + !!kaestchen; // Durchlass und Raster sind Uniforms, sonst übersetzt jeder Schirm eigene Shader
  m.onBeforeCompile = (sh) => { vor(sh); Object.assign(sh.uniforms, { uDurch: { value: durch * 0.318 }, uRaster: { value: kaestchen } }); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDurch,uRaster;');
    if (kaestchen) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `{ vec3 rn=abs(localN); vec2 rq=(rn.y>.55?localP.xz:rn.x>rn.z?localP.zy:localP.xy)/uRaster; vec2 rw=fwidth(rq), rl=smoothstep(vec2(.10)+rw,vec2(.02),abs(fract(rq)-.5)); float rs=max(rl.x,rl.y)*(1.0-smoothstep(.25,.7,max(rw.x,rw.y))); diffuseColor.rgb*=1.0-rs*.2; }\n#include <roughnessmap_fragment>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_SUN_LIGHTS>0
        { float gl=max(dot(-normal,sunLights[0].direction),0.0); reflectedLight.directDiffuse+=diffuseColor.rgb*(.35+.65*diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.05))*sunLights[0].color*gl*uDurch; }
      #endif`); };
  mats.set(key, m); return m;
}
/** Von jeder Bauart des Gewebes ein Stück, zum Vorzeichnen beim Laden (src/render/vorzeichnen.js) */
export function gewebeProben() {
  const geo = new T.PlaneGeometry(0.1, 0.1), l = []; geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); const druck = bild('probe', 4, 4, () => {});
  for (const surf of ['stoff', 'polymer']) for (const map of [null, druck]) for (const vertexColors of [false, true]) for (const kaestchen of [0, 0.011]) { const m = new T.Mesh(geo, gewebe(['probe', surf, !!map, vertexColors, kaestchen].join(), { surf, map, vertexColors, kaestchen })); m.castShadow = true; l.push(m); }
  return l;
}
/** Gestrichelte Naht (Zickzack-Doppelstich) auf der Leinwand. */
export function naht(c, pts, b = 5, farbe = 'rgba(235,232,220,.55)', grund = 'rgba(0,0,0,.28)') {
  const zug = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }; c.lineJoin = 'round';
  c.setLineDash([]); c.strokeStyle = grund; c.lineWidth = b; zug(); c.setLineDash([b * 1.1, b * 0.7]); c.strokeStyle = farbe; c.lineWidth = Math.max(1, b * 0.22); c.save(); c.translate(-b * 0.26, -b * 0.26); zug(); c.translate(b * 0.52, b * 0.52); zug(); c.restore(); c.setLineDash([]);
}
/** Falten und Gebrauchsspuren über ein Druckbild legen. */
export function gebraucht(c, w, h, menge = 60) { let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < menge; i++) { const x = r() * w, y = r() * h, l = (0.05 + r() * 0.2) * w, a = (r() - 0.5) * 1.2; c.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.03 + r() * 0.05})` : `rgba(0,0,0,${0.03 + r() * 0.06})`; c.lineWidth = 1 + r() * w / 160; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5 * Math.cos(a), y + l * 0.5 * Math.sin(a) + r() * 12, x + l * Math.cos(a), y + l * Math.sin(a)); c.stroke(); } }
/** Kammernähte, Querbahnen und Lastdreiecke eines Flächenschirms (u quer, v längs). */
export function schirmNaehte(c, w, h, zellen) {
  for (let i = 0; i <= zellen; i++) naht(c, [[w * i / zellen, 0], [w * i / zellen, h]], w / 170); for (const v of [0.04, 0.34, 0.66, 0.965]) naht(c, [[0, h * v], [w, h * v]], w / 260);
  for (let i = 1; i < zellen; i++) for (const v of [0.14, 0.42, 0.7]) { const x = w * i / zellen, y = h * v, b = w / zellen * 0.17, l = h * 0.09; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.moveTo(x - b, y - l); c.lineTo(x + b, y - l); c.lineTo(x + b * 0.2, y + l * 0.4); c.lineTo(x - b * 0.2, y + l * 0.4); c.fill(); }
}
const naehteBild = (zellen) => bild('naehte' + zellen, 1024, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); gebraucht(c, w, h, 90); schirmNaehte(c, w, h, zellen); });

/** Flächenfallschirm: Ober-/Untersegel mit gewölbten Kammern, offene Nase, Zwischenrippen.
 *  farbe(i) → Farbe der Kammer; oben/unten = fertige Gewebe (sonst Nahtbild × Kammerfarbe). */
export function fluegel({ mesh }, { zellen = 12, H = 2.55, AR = 2.9, halb = 2.0, tiefe = 1.36, dicke = 0.19, vor = 0.32, farbe = null, oben = null, unten = null } = {}) {
  const AM = Math.asin(halb / AR), JE = 5, N = zellen * JE, M = 14;
  const punkt = (s, u, ob, extra = 0) => { const a = s * AM, c = tiefe * (1 - 0.34 * s * s), b = Math.abs(Math.sin((s + 1) / 2 * zellen * Math.PI)), form = Math.sqrt(u) * (1 - u) * 2.6 + 0.02 * (1 - u), t = (ob ? 0.72 : -0.28) * dicke * form * (0.86 + 0.24 * b) * (1 - 0.35 * s * s) + (ob ? extra : -extra), r = AR + t; return [r * Math.sin(a), H + 0.35 - AR + r * Math.cos(a), -c * 0.45 + u * c - vor - 0.055 * b * Math.pow(1 - u, 4)]; };
  const netze = [], c = new T.Color();
  for (const ob of [true, false]) {
    const P = [], U = [], C = [], I = []; for (let z = 0; z < zellen; z++) for (let i = 0; i <= JE; i++) for (let j = 0; j <= M; j++) { const u = Math.pow(ob ? j / M : 0.035 + 0.965 * j / M, 1.4), q = (z + i / JE) / zellen; P.push(...punkt(q * 2 - 1, u, ob)); U.push(q, 1 - u); c.set(farbe ? farbe(z, ob) : 0xffffff); C.push(c.r, c.g, c.b); if (i && j) { const o = (z * (JE + 1) + i - 1) * (M + 1) + j - 1, b = o + M + 1; if (ob) I.push(o, o + 1, b, o + 1, b + 1, b); else I.push(o, b, o + 1, o + 1, b, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    netze.push(mesh(g, (ob ? oben : unten) || gewebe('kammern' + zellen + ob, { map: naehteBild(zellen), vertexColors: true, durch: ob ? 0.5 : 0.95 })));
  }
  // Rippen (Profilwände), sichtbar durch die offene Nase und an den Enden
  const P = [], I = []; for (let z = 0; z <= zellen; z++) for (let j = 0; j <= M; j++) { const u = Math.pow(j / M, 1.4), s = z / zellen * 2 - 1; P.push(...punkt(s, u, true), ...punkt(s, u, false)); if (j) { const o = (z * (M + 1) + j - 1) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(P, 3)); r.setIndex(I); r.computeVertexNormals(); netze.push(mesh(r, gewebe('rippen', { farbe: 0x7d7b72, durch: 0.35 })));
  return { netze, punkt };
}

export const GURTE = [[-0.22, 0.75, 0], [0.22, 0.75, 0]];
const LEINE = 0x2c2d2b;
/** Leinenkaskaden: je Seite drei Ebenen (A–C) und die Steuerleinen zur Hinterkante. */
export function leinen(k, f, zellen, farben = [0x7b2a20, 0x8d8a7c, 0x33404c]) {
  const h = zellen / 2; for (const e of [-1, 1]) { const G = GURTE[e < 0 ? 0 : 1];
    [0.1, 0.4, 0.68].forEach((u, r) => { const start = [G[0], G[1], G[2] + (r - 1) * 0.022]; for (let gr = 0; gr < 3; gr++) { const ri = [gr * 2 + 0.0001, gr * 2 + 1, gr * 2 + 2].map(n => n * e / h).filter(s => Math.abs(s) <= 1.001 && !(gr && Math.abs(s) * h < gr * 2 + 0.5)); const z = ri.map(s => f.punkt(s, u, false)), m = [0, 1, 2].map(i => start[i] + (z.reduce((a, p) => a + p[i], 0) / z.length - start[i]) * 0.66); k.stab('stoff', farben[r], start, m, 0.0032, 4); for (const p of z) k.stab('stoff', farben[r], m, p, 0.0024, 3); } });
    const griff = [e * 0.3, 0.6, -0.2], m = [e * 0.95, 1.95, 0.15]; k.stab('stoff', 0xb39a35, griff, [G[0] + e * 0.012, G[1] + 0.02, 0.03], 0.0032, 4); k.stab('stoff', 0xb39a35, [G[0] + e * 0.012, G[1] + 0.02, 0.03], m, 0.0032, 4); for (const s of [0.3, 0.5, 0.7, 0.9]) k.stab('stoff', 0xb39a35, m, f.punkt(e * s, 1, false), 0.0024, 3); }
}
/** Einzelne Leine zum nächstgelegenen Tragegurt. */
export function leine(k, p, farbe = LEINE, r = 0.0032) { for (const G of p[0] < -0.05 ? [GURTE[0]] : p[0] > 0.05 ? [GURTE[1]] : GURTE) k.stab('stoff', farbe, p, G, r, 4); }
/** Tragegurte mit Ringen, Schnallen und Steuerschlaufen; Ursprung = Gurtpunkt über den Schultern. */
export function tragegurte(ctx, k, farbe = 0x3f4131, schlaufe = 0xa8891f) {
  for (const G of GURTE) { const e = Math.sign(G[0]);
    for (const d of [-0.022, 0, 0.022]) k.riemen('stoff', farbe, [[G[0], G[1] - 0.012, d], [G[0] * 0.9, 0.56, d * 0.8], [G[0] * 0.75, 0.38, d * 0.35]], 0.018, 0.003, [0.25, 0, 0.97]);
    k.riemen('stoff', farbe, [[G[0] * 0.76, 0.4, 0], [G[0] * 0.62, 0.2, 0], [G[0] * 0.5, 0.05, 0]], 0.042, 0.004, [0.25, 0, 0.97]); for (const y of [0.36, 0.12]) k.box('stoff', 0xc9c4ac, 0.0062, 0.03, 0.036, G[0] * (0.5 + (y - 0.05) * 0.75), y, 0, 0, 0, -e * 0.17, 0.001);
    for (const d of [-0.022, 0, 0.022]) { k.torus('stahl', 0xb9bcbb, 0.011, 0.0026, G[0], G[1], d, 0, 0, 0, Math.PI * 2, 12); } k.torus('stahl', 0xa7aaa9, 0.03, 0.0045, G[0] * 0.79, 0.4, 0, 0, Math.PI / 2, 0, Math.PI * 2, 20);
    k.box('stahl', 0x8e9190, 0.007, 0.045, 0.05, G[0] * 0.56, 0.1, 0, 0, 0, -e * 0.17, 0.002); k.riemen('stoff', schlaufe, [[0, 0.6], [0.03, 0.55], [0.035, 0.48], [0, 0.445], [-0.035, 0.48], [-0.03, 0.55], [0, 0.6]].map(([x, y]) => [e * (0.3 + x), y, -0.2]), 0.024, 0.004, [0, 0, 1]);
    k.cyl('stahl', 0x9a2a1c, 0.013, 0.013, 0.012, G[0] * 0.72, 0.33, -0.022, 12, Math.PI / 2); }
  k.riemen('stoff', farbe, [[-0.105, 0.06, 0], [0, 0.035, 0], [0.105, 0.06, 0]], 0.04, 0.004, [0, 0, 1]); k.torus('stahl', 0xb0b3b2, 0.03, 0.006, 0, 0.015, 0, 0, Math.PI / 2, 0, Math.PI * 2, 18);
}

/** Gleiter zeigen oder verstecken. Beim Öffnen entfaltet er sich in 0,7 s aus dem Rucksack, statt fertig aufzutauchen. */
export function zeigeGleiter(g, an, dt, t) {
  g.visible = an; if (!an) { g.userData.offen = 0; return; }
  const k = g.userData.offen = Math.min(1, (g.userData.offen || 0) + dt / 0.7), e = 1 - Math.pow(1 - k, 3), breit = 0.12 + 0.88 * e + 0.09 * Math.sin(k * Math.PI) * k; // kurz überdehnt, dann ruhig
  g.scale.set(breit, 0.3 + 0.7 * Math.min(1, e * 1.25), breit); g.userData.update?.(t);
}
