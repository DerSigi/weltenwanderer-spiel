// Modelle für das Geschehen der Runde (geschehenClient.js): Auftragsbrett, Portale, Händler, Kiste am Fallschirm, Tresor, Paket, Ziel.
// Jedes Modell ist eine Gruppe mit userData.schritt(t, dt, o, jetzt), solange es nah genug ist. Kein Modell bringt ein Echtzeitlicht mit.
import * as THREE from 'three';
import { bausatz, FARBEN as F } from '../items/bausatz.js';
import { gewebe } from '../vehicles/schirm.js';
import { createPortal } from './portal.js';
import { maleSymbol } from '../ui/symbolBild.js';
import { LIEFERUNG } from '../net/geschehenWerte.js';

export const PORTALFARBE = { station: 0x6fe0cf, haendler: 0xf3b45b, beuteportal: 0xb98cff };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- Portale (Fläche aus portal.js) ----------
/** Steinsockel mit Beschlägen, aus dem die Rückkehrstation ihr Portal hält: unten geschlossen, oben offen. */
function fassung(k, r, m, farbe) {
  const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI + (i - (n - 1) / 2) * 0.33, d = r + 0.17; k.box('karton', i % 2 ? 0x77746b : 0x6b6961, 0.37 * d * 0.92, 0.3, 0.44, Math.sin(a) * d, m + Math.cos(a) * d, 0, 0, 0, -a, 0.03); }
  for (const s of [-1, 1]) { const a = Math.PI + s * 1.52, d = r + 0.17, x = Math.sin(a) * d, y = m + Math.cos(a) * d; k.box('stahl', 0x8a7a55, 0.12, 0.36, 0.5, x, y, 0, 0, 0, -a, 0.014); k.cyl('stahl', 0x8a7a55, 0.05, 0.09, 0.26, x, y + 0.17, 0, 18); k.kugel('glut', farbe, 0.055, 1, 1, 1, x, y + 0.33, 0); for (const z of [-1, 1]) k.box('stahl', 0xa28c58, 0.2, 0.34, 0.05, -s * 0.0 + s * Math.sin(2.45) * d, m + Math.cos(2.45) * d, z * 0.215, 0, 0, s * -2.45, 0.012); }
  k.box('karton', 0x66645c, r * 2.3, 0.16, 1.6, 0, 0.02, 0, 0, 0, 0, 0.03); k.box('karton', 0x73716a, r * 1.7, 0.16, 1.1, 0, 0.16, 0, 0, 0, 0, 0.03);
}
const bau = (ctx, f) => { const k = bausatz(ctx), g = new THREE.Group(); f(k, g); k.into(g); return g; };
function mitPortal(ctx, art, b = 2.1, h = 2.7, y = 0.02) {
  const farbe = PORTALFARBE[art], g = art === 'station' ? bau(ctx, k => fassung(k, b / 2, y + h / 2, farbe)) : new THREE.Group(), p = createPortal({ farbe, breite: b, hoehe: h, funken: 46 }); p.position.y = y; g.add(p); g.userData.p = p; return g;
}

// ---------- Schilder ----------
const malen = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const zettel = new Map();
function zettelBild(art) {
  if (!zettel.has(art)) zettel.set(art, malen(512, 640, (c, w, h) => {
    c.fillStyle = '#cfd3bf'; c.fillRect(0, 0, w, h); let z = 5; const r = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(60,70,50,${r() * 0.05})`; c.beginPath(); c.arc(r() * w, r() * h, 6 + r() * 50, 0, 7); c.fill(); }
    c.fillStyle = '#1b3238'; c.textAlign = 'center'; c.font = '700 92px "Barlow Condensed",sans-serif'; c.fillText({ kopfgeld: 'KOPFGELD', lieferung: 'LIEFERUNG', tresor: 'TRESOR' }[art], w / 2, 116); c.fillRect(50, 146, w - 100, 7);
    maleSymbol(c, art, w / 2, 318, 270, '#1b3238', '#8c3420');
    c.fillRect(50, 486, w - 100, 4); c.font = '600 46px "Barlow Condensed",sans-serif'; c.fillText('Lohn für das ganze Team', w / 2, 552);
  })); return zettel.get(art);
}
function brett(ctx, o) {
  const g = bau(ctx, k => {
    for (const s of [-1, 1]) { k.box('holz', 0x5d4630, 0.1, 2.15, 0.1, s * 0.78, 1.05, 0, 0, 0, 0, 0.012); k.stab('holz', 0x4e3a27, [s * 0.78, 0.02, 0.42], [s * 0.78, 0.7, 0.03], 0.032); k.stab('holz', 0x4e3a27, [s * 0.78, 0.02, -0.42], [s * 0.78, 0.7, -0.03], 0.032); }
    for (let i = 0; i < 5; i++) k.box('holz', [0x7a5d3e, 0x6d5236, 0x836545][i % 3], 1.5, 0.215, 0.035, 0, 0.92 + i * 0.222, 0, 0, 0, (i % 2 ? 1 : -1) * 0.004, 0.007);
    for (const s of [-1, 1]) k.box('holz', 0x4a3725, 1.86, 0.03, 0.34, 0, 2.2, s * 0.14, s * 0.5, 0, 0, 0.006); k.box('stahl', 0x6a6c6c, 1.88, 0.02, 0.05, 0, 2.285, 0, 0, 0, 0, 0.004);
    k.rohr('stahl', 0x4b4c4c, [[0.78, 1.95, 0.05], [0.8, 2.0, 0.2], [0.8, 1.94, 0.27]], 0.011); k.cyl('stahl', 0x55534a, 0.05, 0.065, 0.03, 0.8, 1.93, 0.27, 12); k.cyl('glut', 0xffb45c, 0.04, 0.04, 0.12, 0.8, 1.855, 0.27, 12); k.cyl('stahl', 0x55534a, 0.055, 0.055, 0.02, 0.8, 1.785, 0.27, 12);
    for (const [x, y, a] of [[-0.52, 1.62, 0.06], [0.52, 1.2, -0.08], [0.5, 1.62, 0.03]]) k.box('karton', 0xb7a885, 0.24, 0.3, 0.004, x, y, 0.022, 0, 0, a, 0);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.7), new THREE.MeshStandardMaterial({ map: zettelBild(o.auftrag), roughness: 0.9, side: THREE.DoubleSide })); m.position.set(-0.02, 1.4, 0.026); m.rotation.z = -0.02; g.add(m); return g;
}

// ---------- Händler ----------
function haendler(ctx, o, werk) {
  const g = mitPortal(ctx, 'haendler'), stand = bau(ctx, k => {
    k.box('holz', 0x6b5136, 1.5, 0.05, 0.6, 0, 0.92, 0, 0, 0, 0, 0.012); for (const x of [-0.66, 0.66]) for (const z of [-0.22, 0.22]) k.box('holz', 0x553f2a, 0.07, 0.9, 0.07, x, 0.45, z, 0, 0, 0, 0.01); k.box('holz', 0x5f482f, 1.36, 0.04, 0.5, 0, 0.3, 0, 0, 0, 0, 0.01);
    k.box('stoff', 0x7c3b26, 1.54, 0.012, 0.5, 0, 0.951, 0.02, 0, 0, 0, 0.004); k.box('stoff', 0x7c3b26, 1.54, 0.34, 0.012, 0, 0.785, 0.31, 0, 0, 0, 0.004); k.box('stoff', 0xc79a4a, 1.545, 0.04, 0.014, 0, 0.64, 0.312, 0, 0, 0, 0.003);
    k.box('lack', 0x4e4a31, 0.44, 0.24, 0.3, -0.42, 0.44, 0, 0, 0.12, 0, 0.01); k.kissen('stoff', 0x6a5c3e, 0.22, 0.17, 0.17, 0.36, 0.44, 0.02, { e: 0.6 }); k.kissen('stoff', 0x54573c, 0.17, 0.2, 0.15, 0.1, 0.46, 0, { e: 0.6, saat: 3 });
    k.box('stoff', 0x59603f, 0.22, 0.09, 0.15, 0.48, 1.0, 0.02, 0, -0.3, 0, 0.02); k.druck('kreuzS', 0.08, 0.48, 1.047, 0.02, -Math.PI / 2, 0, -0.3); for (let i = 0; i < 3; i++) k.cyl('stahl', F.messing, 0.026, 0.026, 0.012 + i * 0.004, -0.02 + i * 0.065, 0.965, 0.15, 16);
    k.rohr('stahl', 0x4b4c4c, [[-0.68, 0.95, -0.2], [-0.68, 1.5, -0.2], [-0.62, 1.62, -0.12], [-0.55, 1.6, -0.06]], 0.012); k.cyl('glut', 0xffb45c, 0.05, 0.05, 0.14, -0.55, 1.5, -0.06, 14); k.cyl('stahl', 0x5a574c, 0.07, 0.03, 0.05, -0.55, 1.59, -0.06, 14); k.cyl('stahl', 0x5a574c, 0.06, 0.06, 0.02, -0.55, 1.425, -0.06, 14);
  }); stand.position.set(0, 0, 1.75); g.add(stand);
  const w = werk?.waffe?.(o.waren?.find(x => x.k === 'w')?.w); if (w) { w.traverse(m => { m.userData.fremd = true; }); w.position.set(-0.12, 0.99, 1.68); w.rotation.set(0, 0.25, Math.PI / 2 - 0.05, 'YXZ'); g.add(w); }
  const figur = werk?.haendler?.(); if (figur) { figur.wurzel.position.set(0.1, 0, 1.1); figur.wurzel.rotation.y = Math.PI; g.add(figur.wurzel); g.userData.figur = figur; } // Figuren blicken nach -Z, der Tisch steht bei +Z
  return g;
}

// ---------- Lieferung vom Himmel ----------
function schirm() {
  const g = new THREE.Group(), n = 16, R = 3.3, P = [], C = [], I = [], a = new THREE.Color(0xb5461f), b = new THREE.Color(0xd9d2bd), M = 7;
  for (let i = 0; i < n; i++) for (let u = 0; u <= 3; u++) for (let v = 0; v <= M; v++) { const w = (i + u / 3) / n * Math.PI * 2, q = v / M, d = Math.sin(q * 1.42) * R * (1 + 0.05 * Math.sin(u / 3 * Math.PI) * q), y = Math.cos(q * 1.42) * R * 0.72 - 0.12 * q * q * (1 - Math.sin(u / 3 * Math.PI)); P.push(Math.cos(w) * d, y, Math.sin(w) * d); (i % 2 ? a : b).toArray(C, C.length); }
  for (let i = 0; i < n; i++) for (let u = 0; u < 3; u++) for (let v = 0; v < M; v++) { const o = i * 4 * (M + 1) + u * (M + 1) + v; I.push(o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const s = new THREE.Mesh(geo, gewebe('lieferschirm', { durch: 0.55, vertexColors: true })); s.castShadow = true; g.add(s);
  const L = []; for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; L.push(Math.cos(w) * R * 0.99, 0.36 - 0.12, Math.sin(w) * R * 0.99, Math.cos(w) * 0.3, -3.6, Math.sin(w) * 0.3); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xcfc8b4 })));
  g.position.y = 4.85; return g;
}
const saeuleGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0);
/** Lichtsäule, von weitem zu sehen. */
function saeule(farbe, hoch, breit = 0.5) { const m = new THREE.Mesh(saeuleGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { f: { value: new THREE.Color(farbe) }, k: { value: 1 } }, vertexShader: 'varying float h; varying vec3 n,b; void main(){ h=uv.y; vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); b=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 f; uniform float k; varying float h; varying vec3 n,b; void main(){ float r=pow(abs(dot(n,b)),2.0); gl_FragColor=vec4(f*r*pow(1.0-h,1.5)*k,1.0); }' })); m.scale.set(breit, hoch, breit); m.renderOrder = 5; m.frustumCulled = true; return m; }
const RAUCH_FS = 'uniform vec3 f; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.0; float a=pow(max(0.0,1.0-d),1.4)*k; if(a<.004) discard; gl_FragColor=vec4(f,a); }';
/** Signalrauch: aufsteigende weiche Wolken. */
function rauch(farbe) {
  const n = 34, g = new THREE.BufferGeometry(), P = [], S = []; for (let i = 0; i < n; i++) { P.push(Math.random() - 0.5, i / n, Math.random() - 0.5); S.push(Math.random()); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 14);
  const u = { f: { value: new THREE.Color(farbe) }, t: { value: 0 }, h: { value: innerHeight || 720 } }, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `uniform float t,h; attribute float s; varying float k; void main(){ float z=fract(position.y+t*.045); vec3 p=vec3(position.x*(.5+z*4.5)+z*z*5.0, z*16.0, position.z*(.5+z*4.5)+sin(t*.4+s*9.0)*z); k=smoothstep(0.0,.06,z)*(1.0-z)*.5; vec4 q=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*q; gl_PointSize=min(h*(.7+z*4.6)*projectionMatrix[1][1]*.5/-q.z,h*.6); }`, fragmentShader: RAUCH_FS })); m.renderOrder = 6; m.userData.schritt = (t) => { u.t.value = t; u.h.value = innerHeight * Math.min(2, devicePixelRatio || 1); }; return m;
}
function abwurf(ctx) {
  const deckel = new THREE.Group(), wurzel = new THREE.Group(), g = new THREE.Group(), kiste = bau(ctx, k => {
    k.box('lack', 0x5b5f45, 1.5, 0.78, 0.95, 0, 0.5, 0, 0, 0, 0, 0.02); for (const y of [0.16, 0.5, 0.84]) for (const s of [-1, 1]) k.box('lack', 0x474a35, 1.54, 0.06, 0.03, 0, y, s * 0.48, 0, 0, 0, 0.008); for (const s of [-1, 1]) for (const z of [-1, 1]) k.box('stahl', 0x8e908f, 0.09, 0.8, 0.09, s * 0.73, 0.5, z * 0.455, 0, 0, 0, 0.012);
    for (const x of [-0.5, 0, 0.5]) k.box('holz', 0x6f5538, 0.14, 0.1, 1.05, x, 0.05, 0, 0, 0, 0, 0.01); for (const x of [-0.36, 0.36]) { k.riemen('stoff', 0xc4611c, [[x, 0.9, -0.485], [x, 0.12, -0.497]], 0.07, 0.008, [1, 0, 0], false); k.riemen('stoff', 0xc4611c, [[x, 0.9, 0.485], [x, 0.12, 0.497]], 0.07, 0.008, [1, 0, 0], false); }
    for (const s of [1, -1]) k.druck('truhe', 0.62, 0, 0.5, s * 0.4775, 0, s > 0 ? 0 : Math.PI, 0, 0xe4dcc0); for (const s of [-1, 1]) k.druck('warn', 0.7, s * 0.7525, 0.72, 0, 0, s * Math.PI / 2, 0);
  }); g.add(kiste, deckel); deckel.position.set(0, 0.89, -0.47);
  { const k = bausatz(ctx); k.box('lack', 0x5b5f45, 1.54, 0.09, 0.98, 0, 0.045, 0.47, 0, 0, 0, 0.02); for (const x of [-0.36, 0.36]) k.box('stoff', 0xc4611c, 0.07, 0.012, 0.99, x, 0.095, 0.47, 0, 0, 0, 0.003); for (const x of [-0.6, 0.6]) for (const z of [0.1, 0.84]) k.torus('stahl', 0x8e908f, 0.05, 0.012, x, 0.12, z, 0, 0.5); k.into(deckel); }
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3a22 })); lampe.position.set(0, 0.15, 0.47); deckel.add(lampe); const s = schirm(), r = rauch(0xd2562a), l = saeule(0xff7a3a, 110, 0.7); l.position.y = 1; r.position.y = 0.95; g.add(s, r, l); wurzel.add(g); let auf = 0;
  const himmel = createPortal({ farbe: PORTALFARBE.beuteportal, breite: 26, hoehe: 26, funken: 60, offen: 0 }); himmel.rotation.x = Math.PI / 2; himmel.position.set(0, LIEFERUNG.hoehe + 6, -13); himmel.children[1].visible = false; wurzel.add(himmel); // daraus fällt sie
  wurzel.userData.schritt = (t, dt, o, jetzt) => {
    const k = Math.min(1, Math.max(0, (jetzt - o.ab) / (o.landet - o.ab))), luft = k < 1, nach = (jetzt - o.landet) / 1000; g.visible = jetzt >= o.ab; const h = LIEFERUNG.hoehe * (1 - k); g.position.set(luft ? Math.sin(t * 0.7) * 1.2 * smooth(0, 0.15, 1 - k) : 0, h, 0);
    himmel.setze({ offen: smooth(-LIEFERUNG.warnung, -2500, jetzt - o.ab) * (1 - smooth(4000, 7000, jetzt - o.ab)) }); if (himmel.visible) himmel.update(t); g.rotation.set(luft ? Math.sin(t * 1.1) * 0.05 : 0, luft ? h * 0.012 : 0, luft ? Math.cos(t * 0.9) * 0.05 : 0);
    s.visible = nach < 3; if (!luft) { const z = smooth(0, 2.6, nach); s.position.y = 4.85 - z * 4.6; s.scale.set(1 + z * 0.25, Math.max(0.05, 1 - z * 0.93), 1 + z * 0.25); s.rotation.z = z * 0.12; s.position.x = z * 2.6; } else { s.position.set(0, 4.85, 0); s.scale.setScalar(1 + Math.sin(t * 2.3) * 0.015); }
    r.visible = !luft && !o.offen; if (r.visible) r.userData.schritt(t); l.visible = !o.offen; l.scale.y = luft ? 50 : 110; l.material.uniforms.k.value = luft ? 0.5 : 0.32; lampe.material.color.setHex(Math.sin(t * 7) > 0.2 ? 0xff3a22 : 0x3a0c08);
    auf += ((o.offen ? 1 : 0) - auf) * Math.min(1, dt * 4); deckel.rotation.x = -1.9 * auf;
  }; return wurzel;
}

// ---------- Tresor, Paket, Ziel ----------
function tresor(ctx) {
  const g = bau(ctx, k => {
    k.box('blech', 0x3d4448, 1.0, 1.25, 0.03, 0, 0.7, -0.42, 0, 0, 0, 0.01); for (const s of [-1, 1]) k.box('blech', 0x3d4448, 0.09, 1.25, 0.86, s * 0.455, 0.7, 0, 0, 0, 0, 0.014); for (const y of [0.115, 1.285]) k.box('blech', 0x3d4448, 1.0, 0.09, 0.86, 0, y, 0, 0, 0, 0, 0.014); k.box('blech', 0x2a2f32, 0.82, 0.03, 0.74, 0, 0.72, -0.03, 0, 0, 0, 0.004);
    for (const x of [-0.4, 0.4]) for (const z of [-0.32, 0.32]) k.cyl('stahl', 0x8b7a4e, 0.06, 0.045, 0.08, x, 0.035, z, 14); for (const y of [0.4, 1.0]) k.cyl('stahl', 0x9a9c9c, 0.03, 0.03, 0.2, -0.485, y, 0.45, 14);
  }), tuer = new THREE.Group(); tuer.position.set(-0.47, 0.7, 0.44); g.add(tuer);
  { const k = bausatz(ctx); k.box('blech', 0x465056, 0.94, 1.18, 0.1, 0.47, 0, 0, 0, 0, 0, 0.016); k.box('blech', 0x3a4348, 0.72, 0.94, 0.02, 0.47, 0, 0.055, 0, 0, 0, 0.008); k.cyl('stahl', 0xb3b5b5, 0.13, 0.12, 0.05, 0.47, 0.14, 0.085, 28, Math.PI / 2); k.cyl('stahl', 0x5a5c5c, 0.075, 0.07, 0.04, 0.47, 0.14, 0.125, 24, Math.PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.box('stahl', 0x222424, 0.006, 0.02, 0.004, 0.47 + Math.sin(a) * 0.105, 0.14 + Math.cos(a) * 0.105, 0.111, 0, 0, -a, 0); }
    k.cyl('stahl', 0xa98f52, 0.04, 0.04, 0.06, 0.47, -0.2, 0.09, 18, Math.PI / 2); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.4; k.stab('stahl', 0xb99c58, [0.47, -0.2, 0.13], [0.47 + Math.sin(a) * 0.17, -0.2 + Math.cos(a) * 0.17, 0.13], 0.014, 10); k.kugel('stahl', 0xb99c58, 0.024, 1, 1, 1, 0.47 + Math.sin(a) * 0.17, -0.2 + Math.cos(a) * 0.17, 0.13); } k.into(tuer); }
  const lampe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 14), new THREE.MeshBasicMaterial({ color: 0x5a1610 })); lampe.position.set(0, 1.375, 0); g.add(lampe); const l = saeule(0xff4030, 60, 0.4); l.position.y = 1.35; g.add(l); let auf = 0, sprueh = null;
  const fn = new THREE.BufferGeometry(); fn.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24 * 3), 3)); fn.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0.7), 1.5); sprueh = new THREE.Points(fn, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.8, 0.7), size: 0.022, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(sprueh);
  g.userData.schritt = (t, dt, o) => { const laut = o.laut && !o.offen; lampe.material.color.setHex(laut && Math.sin(t * 9) > 0 ? 0xff4a30 : 0x5a1610); l.visible = !!laut; l.material.uniforms.k.value = 0.2 + 0.18 * Math.sin(t * 9); auf += ((o.offen ? 1 : 0) - auf) * Math.min(1, dt * 2.2); tuer.rotation.y = -2.0 * auf;
    sprueh.visible = !!o.bohrt; if (o.bohrt) { const p = fn.attributes.position; for (let i = 0; i < p.count; i++) { const z = (t * 2.3 + i * 0.381) % 1, a = i * 2.4 + Math.floor(t * 2.3 + i * 0.381) * 1.7; p.setXYZ(i, Math.cos(a) * z * 0.45, 0.84 + Math.sin(a) * z * 0.3 - z * z * 0.7, 0.6 + z * 0.5); } p.needsUpdate = true; } }; return g;
}
function paket(ctx) {
  const g = bau(ctx, k => { k.box('karton', 0x9c7f58, 0.52, 0.36, 0.4, 0, 0.19, 0, 0, 0, 0, 0.012); k.riemen('stoff', 0x2b3a4a, [[-0.265, 0.02, 0], [-0.265, 0.375, 0], [0.265, 0.375, 0], [0.265, 0.02, 0]], 0.05, 0.006, [0, 0, 1], false); k.riemen('stoff', 0x2b3a4a, [[0, 0.02, -0.205], [0, 0.375, -0.205], [0, 0.375, 0.205], [0, 0.02, 0.205]], 0.05, 0.006, [1, 0, 0], false); k.druck('nr', 0.14, 0.14, 0.2, 0.2025, 0, 0, 0, 0x2b2018); k.box('stahl', F.messing, 0.06, 0.012, 0.07, 0, 0.384, 0, 0, 0, 0, 0.004); }), l = saeule(0xf0c060, 26, 0.22); l.position.y = 0.4; g.add(l);
  g.userData.schritt = (t, dt, o) => { g.visible = !o.getragen; l.material.uniforms.k.value = 0.3 + 0.08 * Math.sin(t * 2.6); }; return g;
}
function ziel(ctx) {
  const g = bau(ctx, k => { k.stab('stahl', 0x8f9192, [0, 0, 0], [0, 2.7, 0], 0.028, 12); k.cyl('stahl', 0x5c5e5e, 0.2, 0.16, 0.05, 0, 0.025, 0, 20); k.kugel('stahl', F.messing, 0.045, 1, 1, 1, 0, 2.72, 0); }), stoff = new THREE.PlaneGeometry(0.95, 0.6, 14, 6).translate(0.5, 0, 0), f = new THREE.Mesh(stoff, gewebe('zielfahne', { farbe: 0xc98a2e, durch: 0.4 })); f.position.y = 2.3; f.castShadow = true; g.add(f);
  const kreis = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.92, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.05, 0.4), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); kreis.position.y = 0.06; g.add(kreis); const l = saeule(0xf0c060, 60, 0.35); g.add(l); const P0 = stoff.attributes.position.clone();
  g.userData.schritt = (t) => { const p = stoff.attributes.position; for (let i = 0; i < p.count; i++) { const x = P0.getX(i); p.setZ(i, Math.sin(x * 5 - t * 5) * 0.09 * x); } p.needsUpdate = true; stoff.computeVertexNormals(); l.material.uniforms.k.value = 0.3; kreis.material.opacity = 0.4 + 0.2 * Math.sin(t * 3); }; return g;
}

/** Modell für den Ort o. werk = { waffe(id), haendler() } liefert fertige Modelle aus main.js. */
export function baueOrt(ctx, o, werk) {
  let g; if (o.art === 'brett') g = brett(ctx, o); else if (o.art === 'haendler') g = haendler(ctx, o, werk); else if (o.art === 'abwurf') g = abwurf(ctx); else if (o.art === 'tresor') g = tresor(ctx); else if (o.art === 'paket') g = paket(ctx); else if (o.art === 'ziel') g = ziel(ctx); else g = o.art === 'station' ? mitPortal(ctx, 'station', 2.2, 2.2, 0.42) : mitPortal(ctx, o.art, 2.6, 2.6, 0.35);
  const { p, figur } = g.userData; if (p) { let auf = 0; if (o.art === 'beuteportal') { const l = saeule(PORTALFARBE.beuteportal, 120, 0.8); g.add(l); g.userData.licht = l; }
    g.userData.schritt = (t, dt, q, jetzt) => { let soll = 1; if (q.art === 'beuteportal') { soll = jetzt < q.ab ? 0.12 + 0.05 * Math.sin(t * 6) : jetzt > q.bis - 1500 ? 0 : 1; g.userData.licht.material.uniforms.k.value = jetzt < q.ab ? 0.2 : 0.42; } else if (q.art === 'station') soll = q.bereit ? 1 : 0.55 + 0.04 * Math.sin(t * 1.4); auf += (soll - auf) * Math.min(1, dt * 3); p.setze({ offen: auf }); p.update(t); figur?.schritt(t, dt); }; }
  g.position.set(...o.p); g.rotation.y = o.y; return g;
}
/** Bodenbeute, die es nur hier gibt: Münzen und Reisepass. */
const klein = new Map();
export function kleinesModell(ctx, it) {
  const key = it.k === 'c' ? Math.min(9, 2 + Math.round(it.n / 12)) : 'p'; if (!klein.has(key)) klein.set(key, bau(ctx, k => {
    if (it.k === 'c') { const n = key; for (let i = 0; i < n; i++) { const a = i * 2.4, d = i < 3 ? 0.02 : 0.07 + (i % 3) * 0.03; k.cyl('stahl', i % 3 ? 0xc79a4a : 0xb98a3c, 0.042, 0.042, 0.009, Math.cos(a) * d, 0.006 + (i < 3 ? i * 0.0095 : 0), Math.sin(a) * d, 20, i < 3 ? 0 : 0.08, 0, 0); } k.kissen('stoff', 0x6d4a2c, 0.075, 0.06, 0.075, -0.11, 0.055, 0.03, { e: 0.8 }); k.torus('stoff', 0xc9b27a, 0.032, 0.006, -0.11, 0.108, 0.03, Math.PI / 2); return; }
    k.box('stoff', 0x7a2a24, 0.13, 0.016, 0.18, 0, 0.012, 0, 0, 0, 0, 0.004); k.box('karton', 0xe2d9c0, 0.122, 0.01, 0.172, 0.003, 0.012, 0, 0, 0, 0, 0.001); k.torus('stahl', 0xd9b45c, 0.034, 0.003, 0, 0.0205, -0.02, Math.PI / 2, 0, 0, Math.PI * 2, 28); k.box('stahl', 0xd9b45c, 0.012, 0.002, 0.045, 0, 0.0205, -0.02, 0, 0.6, 0, 0); k.box('stahl', 0xd9b45c, 0.07, 0.002, 0.008, 0, 0.0205, 0.045, 0, 0, 0, 0);
  })); return klein.get(key).clone(true);
}
