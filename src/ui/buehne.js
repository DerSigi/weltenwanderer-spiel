// 3D-Bühne der Lobby: Hangar im Abendlicht, nasser Betonboden, tief stehende Sonne im Tor, Dunst. Je Karte tritt eine eigene
// Kulisse an die Stelle des Hangars (Orte, Licht, Himmel und Boden stehen in kulissen.js).
// Zeichnet mit dem Renderer des Spiels (gemeinsame Texturen, Schatten und Programme, kein zweiter WebGL-Kontext) in
// eigene HDR-Ziele: Spiegelbild des Bodens → Szene → Lichtschein im Dunst → Bloom → Filmkurve. frei() gibt die Ziele zurück.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon, palette, mesh } from '../world/materials.js';
import { finishSurface } from '../world/detail.js';
import { ssrUniforms } from '../render/spiegelung.js';
import { bevel } from '../modelDetails.js';
import { buildGrenzer } from '../weapons/waffen.js';
import { HANGAR, KULISSEN, baueKulisse } from './kulissen.js';

const SONNE = new THREE.Vector3(...HANGAR.sonne).normalize(); // Richtung zur Sonne (wechselt mit der Kulisse)
const WARTE = 0.22, BLENDE = 0.3; // Sekunden: so lange muss eine Kartenwahl stehen, so lange dauert Ab- und Aufblenden
const TOR = { x: -0.8, z: -13, b: 9.4, h: 5.5 };               // Toröffnung
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const RAUSCH = `
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm2(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.13+vn(p*8.3+1.3)*.07; }`;
const quad = (frag, uniforms, extra = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }));
const ziel = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const FILM = `vec3 film(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }`;

/** Sammelt Einzelteile je Material und führt sie zu einem Mesh zusammen. */
function sammler() {
  const teile = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1);
  let basis = new THREE.Matrix4();
  return {
    ort(x, y, z, ry = 0) { basis = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); },
    /** Geometrie g mit Material mat an Ort x,y,z (Drehung rx,ry,rz) ablegen */
    t(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      g = g.index ? g.toNonIndexed() : g; m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), eins).premultiply(basis); g.applyMatrix4(m4);
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (!teile.has(mat)) teile.set(mat, []); teile.get(mat).push(g);
    },
    fertig(eltern) { for (const [mat, l] of teile) { eltern.add(mesh(mergeGeometries(l), mat)); for (const g of l) g.dispose(); } teile.clear(); },
  };
}
const kasten = (w, h, d, r = 0.02) => bevel(THREE, w, h, d, r);
const rohr = (r, l, n = 14) => new THREE.CylinderGeometry(r, r, l, n);
/** Trapezblech: Breite b, Höhe h, Wellen senkrecht */
function blech(b, h) {
  const s = new THREE.Shape(), t = 0.24, n = Math.round(b / t); s.moveTo(0, 0);
  const oben = []; for (let i = 0; i < n; i++) { const x = i * t; for (const [dx, y] of [[0, 0], [0.09, 0], [0.12, 0.04], [0.21, 0.04]]) oben.push([x + dx, y]); } oben.push([n * t, 0]);
  s.moveTo(oben[0][0], oben[0][1]); for (const [x, y] of oben) s.lineTo(x, y); for (const [x, y] of oben.reverse()) s.lineTo(x, y - 0.012);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(-n * t / 2, 0, 0); return g;
}

function hubschrauber(S, M) {
  const huelle = (pts, sx, sz) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 22); g.rotateZ(Math.PI / 2); g.scale(1, sx, sz); return g; };
  // Rumpf entlang X (Bug +X)
  S.t(M.rumpf, huelle([[0.01, -3.1], [0.55, -2.6], [0.92, -1.6], [1.0, 0], [1.0, -0.2], [0.98, 1.2], [0.5, 2.6], [0.2, 3.1], [0.01, 3.15]].map(([r, y]) => [r, -y]).reverse(), 1.05, 1.02), 0, 1.75, 0);
  S.t(M.rumpf, kasten(4.2, 1.1, 1.9, 0.25), -0.3, 1.45, 0);
  S.t(M.glas, huelle([[0.01, -1.3], [0.5, -1], [0.8, 0], [0.82, 0.6], [0.4, 1.1], [0.01, 1.2]], 0.95, 1.03), 2.0, 2.0, 0);
  S.t(M.rumpf, huelle([[0.12, -3], [0.2, -1], [0.42, 2.6], [0.6, 3.2], [0.01, 3.25]].map(([r, y]) => [r, y]).reverse().map(([r, y]) => [r, y]), 1.1, 0.9), -5.0, 2.2, 0, 0, Math.PI, 0);
  S.t(M.rumpf, kasten(1.1, 1.7, 0.12, 0.05), -7.9, 2.95, 0, 0, 0, -0.45); S.t(M.rumpf, kasten(0.7, 0.07, 2.4, 0.03), -7.3, 2.25, 0);
  S.t(M.rumpf, kasten(2.7, 0.62, 1.1, 0.2), -0.4, 2.98, 0); S.t(M.stahl, rohr(0.13, 0.9), -0.2, 3.55, 0); S.t(M.stahl, rohr(0.3, 0.2), -0.2, 3.85, 0);
  for (let i = 0; i < 4; i++) { const a = 0.5 + i * Math.PI / 2; for (let k = 0; k < 3; k++) S.t(M.stahl, kasten(1.75, 0.035, 0.34, 0.01), -0.2 + Math.cos(a) * (1.1 + k * 1.72), 3.87 - k * k * 0.055, -Math.sin(a) * (1.1 + k * 1.72), 0, a, -0.02 - k * 0.055); }
  for (let i = 0; i < 4; i++) S.t(M.stahl, kasten(0.09, 1.1, 0.02, 0.005), -8.2 + Math.cos(i * 1.57) * 0.5, 3.5 + Math.sin(i * 1.57) * 0.5, 0.2, 0, 0, i * 1.57 - 1.57);
  for (const [x, z] of [[1.7, 0], [-1.1, 1.1], [-1.1, -1.1]]) { S.t(M.gummi, rohr(0.3, 0.2, 20), x, 0.3, z, Math.PI / 2); S.t(M.stahl, rohr(0.06, 0.8), x, 0.75, z * 0.9, z * -0.3); }
  for (const z of [-0.99, 0.99]) { S.t(M.glas, kasten(0.62, 0.5, 0.05), -0.1, 1.95, z); S.t(M.glas, kasten(0.62, 0.5, 0.05), -1.1, 1.95, z); S.t(M.dunkel, kasten(1.6, 0.08, 0.3), 0.1, 0.95, z * 1.12); }
}
function hartkiste(S, M, b, h, t, mat = M.oliv) {
  S.t(mat, kasten(b, h * 0.7, t, 0.03), 0, h * 0.35, 0); S.t(mat, kasten(b, h * 0.27, t, 0.03), 0, h * 0.86, 0);
  for (let i = -2; i <= 2; i++) if (i) { S.t(mat, kasten(0.05, h * 0.62, t + 0.035, 0.012), i * b * 0.21, h * 0.34, 0); S.t(mat, kasten(0.05, h * 0.2, t + 0.035, 0.012), i * b * 0.21, h * 0.87, 0); }
  for (const x of [-0.31, 0.31]) S.t(M.stahl, kasten(0.09, 0.12, 0.03, 0.008), x * b, h * 0.71, t / 2 + 0.02);
  for (const x of [-1, 1]) S.t(M.dunkel, kasten(0.03, 0.05, t * 0.38, 0.01), x * (b / 2 + 0.025), h * 0.55, 0);
}
function holzkiste(S, M, b, h, t) {
  for (const z of [-1, 1]) for (let i = 0; i < 3; i++) S.t(M.holz, kasten(b, h / 3 - 0.012, 0.025, 0.004), 0, h * (i + 0.5) / 3, z * t / 2);
  for (const x of [-1, 1]) { for (let i = 0; i < 3; i++) S.t(M.holz, kasten(0.025, h / 3 - 0.012, t, 0.004), x * b / 2, h * (i + 0.5) / 3, 0); for (const z of [-1, 1]) S.t(M.holz, kasten(0.07, h, 0.03, 0.005), x * b * 0.36, h / 2, z * (t / 2 + 0.025)); }
  S.t(M.holz, kasten(b + 0.03, 0.025, t + 0.03, 0.005), 0, h, 0);
}
function palette_(S, M) { for (let i = 0; i < 7; i++) S.t(M.holz, kasten(1.2, 0.022, 0.1, 0.004), 0, 0.133, -0.36 + i * 0.12); for (const z of [-0.36, 0, 0.36]) S.t(M.holz, kasten(1.2, 0.1, 0.1, 0.006), 0, 0.06, z); }
function fass(S, M, mat) { S.t(mat, rohr(0.29, 0.88, 28), 0, 0.44, 0); for (const y of [0.02, 0.3, 0.58, 0.87]) S.t(mat, new THREE.TorusGeometry(0.29, 0.013, 6, 28), 0, y, 0, Math.PI / 2); S.t(M.stahl, rohr(0.03, 0.03), 0.17, 0.89, 0); }

/** karte() → ID der Karte, deren Kulisse gezeigt werden soll; ohne eigene Kulisse (auch „Zufällige Karte“) steht der Hangar. */
export function createBuehne(renderer, qualitaet = () => ({ msaa: 4, ssr: 24 }), karte = () => null) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const opt = (color, o) => toon(color, o);
  const M = {
    blech: opt(0x59636b, { surf: 'metall', metalness: 0.35, roughness: 0.62, kachel: 0.5, staerke: 0.5 }), stahl: opt(0x34393d, { surf: 'metall', metalness: 0.75, roughness: 0.5, kachel: 0.8, staerke: 0.5, kanten: 0.5 }),
    traeger: opt(0x3b3a36, { surf: 'metall', metalness: 0.4, roughness: 0.6, kachel: 0.6, staerke: 0.8 }), oliv: opt(0x474a35, { surf: 'polymer', roughness: 0.62, kachel: 1.4, staerke: 0.6 }), sandk: opt(0x7d6c50, { surf: 'polymer', roughness: 0.62, kachel: 1.4, staerke: 0.6 }),
    holz: opt(0x77613f, { surf: 'holz', kachel: 0.8, staerke: 1 }), plane: opt(0x3f4636, { surf: 'stoff', kachel: 1.6, staerke: 1.2, roughness: 0.8 }), dunkel: opt(0x16181a, { surf: 'polymer', roughness: 0.6 }), gummi: opt(0x121212, { surf: 'polymer', roughness: 0.9 }),
    rumpf: opt(0x2f342f, { surf: 'metall', metalness: 0.2, roughness: 0.5, kachel: 0.4, staerke: 0.35 }), glas: opt(0x0c1114, { surf: false, roughness: 0.12, metalness: 0.4 }), fassr: opt(0x6d2f22, { surf: 'metall', metalness: 0.3, roughness: 0.5, kachel: 1, staerke: 0.6, kanten: 0.6 }), fassb: opt(0x2f4250, { surf: 'metall', metalness: 0.3, roughness: 0.5, kachel: 1, staerke: 0.6, kanten: 0.6 }),
    wand: opt(0x6b6a64, { surf: 'beton', kachel: 0.4, staerke: 0.9, roughness: 0.85 }), gelb: opt(0xb98a24, { surf: 'metall', metalness: 0.2, roughness: 0.55, kachel: 1, staerke: 0.5, kanten: 0.5 }),
    lampe: new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 6, 6.6) }), rot: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 0.6, 0.3) }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 5.4, 2.8) }),
  };
  const S = sammler(), halle = new THREE.Group(); scene.add(halle);
  // ---------- Hangar ----------
  const L = -9, R = 8, H = 7.6, HI = 20;
  { const g = blech(R - L, H - TOR.h); S.t(M.blech, g, (L + R) / 2, TOR.h, TOR.z); }
  for (const [a, b] of [[L, TOR.x - TOR.b / 2], [TOR.x + TOR.b / 2, R]]) { S.t(M.blech, blech(b - a, TOR.h), (a + b) / 2, 0, TOR.z); S.t(M.wand, kasten(b - a, 1.1, 0.16), (a + b) / 2, 0.55, TOR.z + 0.1); }
  for (const x of [L, R]) { S.t(M.blech, blech(HI - TOR.z, H), x, 0, (HI + TOR.z) / 2, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2); S.t(M.wand, kasten(0.2, 1.1, HI - TOR.z), x, 0.55, (HI + TOR.z) / 2); }
  S.t(M.blech, kasten(R - L, 0.1, HI - TOR.z), (L + R) / 2, H + 0.05, (HI + TOR.z) / 2); S.t(M.blech, kasten(R - L, H, 0.1), (L + R) / 2, H / 2, HI);
  // Torrahmen, Laufschiene, aufgeschobene Torflügel
  for (const s of [-1, 1]) {
    const x = TOR.x + s * TOR.b / 2; S.t(M.traeger, kasten(0.24, TOR.h, 0.3), x + s * 0.12, TOR.h / 2, TOR.z + 0.12);
    S.t(M.blech, blech(1.7, TOR.h - 0.1), x + s * 0.35, 0.05, TOR.z + 0.34); for (const y of [0.1, 1.8, 3.6, TOR.h - 0.12]) S.t(M.traeger, kasten(1.75, 0.1, 0.06), x + s * 0.35, y, TOR.z + 0.4);
    for (let i = 0; i < 9; i++) S.t(i % 2 ? M.dunkel : M.gelb, kasten(0.26, 0.2, 0.32, 0.004), x + s * 0.12, 0.1 + i * 0.2, TOR.z + 0.12);
    S.t(M.rot, new THREE.SphereGeometry(0.06, 10, 8), x + s * 0.6, TOR.h + 0.45, TOR.z + 0.25);
  }
  S.t(M.traeger, kasten(TOR.b + 5, 0.3, 0.3), TOR.x, TOR.h + 0.15, TOR.z + 0.22); S.t(M.stahl, kasten(TOR.b + 5, 0.1, 0.14), TOR.x, TOR.h - 0.02, TOR.z + 0.42);
  // Binder, Pfosten, Rohre
  for (const z of [-9.5, -5, -0.5, 4, 9]) {
    for (const x of [L + 0.2, R - 0.2]) { S.t(M.traeger, kasten(0.3, H, 0.04), x, H / 2, z - 0.13); S.t(M.traeger, kasten(0.3, H, 0.04), x, H / 2, z + 0.13); S.t(M.traeger, kasten(0.04, H, 0.26), x, H / 2, z); }
    for (const y of [H - 0.15, H - 1.05]) S.t(M.traeger, kasten(R - L, 0.12, 0.14), (L + R) / 2, y, z);
    for (let i = 0; i < 14; i++) S.t(M.traeger, kasten(1.32, 0.06, 0.06), L + 0.6 + i * 1.21, H - 0.6, z, 0, 0, i % 2 ? 0.72 : -0.72);
  }
  for (const [x, y, r] of [[L + 0.35, 3.2, 0.09], [L + 0.35, 3.45, 0.05], [R - 0.35, 2.9, 0.07]]) S.t(M.stahl, rohr(r, 26), x, y, 2, Math.PI / 2);
  S.t(M.gelb, kasten(0.5, 0.8, 0.22), L + 0.35, 1.6, -7.2); S.t(M.stahl, kasten(0.6, 1.1, 0.26), R - 0.3, 1.7, -7.8);
  // Hängelampen
  for (const [x, z] of [[-5.6, -8], [4.6, -8], [-5.6, -1], [4.6, -1]]) { S.t(M.dunkel, kasten(0.22, 0.1, 1.5), x, 4.5, z); S.t(M.lampe, kasten(0.14, 0.03, 1.4, 0.005), x, 4.43, z); for (const d of [-0.6, 0.6]) S.t(M.dunkel, rohr(0.008, 3), x, 6, z + d, 0, 0, 0); }
  // ---------- Ausrüstung ----------
  const an = (x, z, ry, fn, y = 0) => { S.ort(x, y, z, ry); fn(); S.ort(0, 0, 0); };
  an(-3.35, -5.2, 0.32, () => palette_(S, M)); an(-3.35, -5.2, 0.32, () => hartkiste(S, M, 1.15, 0.5, 0.72), 0.145); an(-3.3, -5.22, 0.26, () => hartkiste(S, M, 1.05, 0.36, 0.6, M.sandk), 0.645);
  an(-4.65, -6.1, -0.2, () => holzkiste(S, M, 0.95, 0.55, 0.6)); an(-4.6, -6.12, 0.05, () => holzkiste(S, M, 0.8, 0.4, 0.5), 0.56); an(-2.35, -6.3, 0.9, () => holzkiste(S, M, 0.8, 0.4, 0.5));
  an(-6.3, -8.6, 0.1, () => { palette_(S, M); const g = new THREE.BoxGeometry(1.35, 1.35, 1.15, 14, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.sin(p.getX(i) * 9 + p.getZ(i) * 7) * 0.025 * (0.7 - y), o = y > 0.6 ? Math.sin(p.getX(i) * 5) * 0.05 : 0; p.setXYZ(i, p.getX(i) * (1 - (y + 0.67) * 0.09) + k, y + o, p.getZ(i) * (1 - (y + 0.67) * 0.09) + k); } g.computeVertexNormals(); S.t(M.plane, g, 0, 0.82, 0); for (const x of [-0.35, 0.35]) S.t(M.dunkel, kasten(0.05, 1.42, 1.22), x, 0.8, 0); });
  an(-7.5, -10.8, 0, () => fass(S, M, M.fassb)); an(-6.8, -11.1, 0, () => fass(S, M, M.fassr)); an(-7.2, -11.6, 0, () => fass(S, M, M.fassb));
  an(3.0, -6.4, -0.35, () => { hartkiste(S, M, 1.5, 0.55, 0.75); }); an(3.05, -6.4, -0.42, () => hartkiste(S, M, 0.9, 0.42, 0.6, M.sandk), 0.55); an(4.6, -5.6, 0.15, () => palette_(S, M));
  an(4.6, -5.6, 0.15, () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { S.ort(4.6 + (i - 0.5) * 0.62, 0.145 + j * 0.42, -5.6, 0.15); holzkiste(S, M, 0.56, 0.4, 0.7); } });
  an(5.9, -9.6, 0.3, () => fass(S, M, M.fassr)); an(6.5, -9.2, 0, () => fass(S, M, M.fassb)); an(2.2, -7.6, 0.4, () => { for (let i = 0; i < 2; i++) { S.t(M.oliv, kasten(0.17, 0.42, 0.34, 0.03), i * 0.23, 0.21, 0); S.t(M.oliv, kasten(0.03, 0.05, 0.22, 0.01), i * 0.23, 0.46, 0); S.t(M.stahl, rohr(0.03, 0.05), i * 0.23, 0.44, 0.13); } });
  // ---------- Vorfeld ----------
  S.ort(2.6, 0, -33, 2.75); hubschrauber(S, M); S.ort(0, 0, 0);
  for (const [x, z] of [[-13, -48], [13, -52]]) { S.t(M.stahl, rohr(0.12, 11), x, 5.5, z); S.t(M.stahl, kasten(2.2, 0.5, 0.3), x, 11, z); for (const d of [-0.7, 0, 0.7]) S.t(M.warm, kasten(0.5, 0.34, 0.05), x + d, 11, z + 0.18, 0.35); }
  for (const [x, z, m] of [[-9.5, -41, M.oliv], [-9.4, -41.2, M.fassr]]) { const oben = m === M.fassr; S.t(m, kasten(6, 2.5, 2.4, 0.05), x, oben ? 3.8 : 1.28, z, 0, 0.12); for (let i = 0; i < 20; i++) S.t(m, kasten(0.12, 2.2, 2.5, 0.02), x - 2.8 + i * 0.295, oben ? 3.8 : 1.28, z + 0.34 - i * 0.036, 0, 0.12); }
  for (let i = 0; i < 26; i++) { const x = -40 + i * 3.2; S.t(M.stahl, rohr(0.04, 2.6, 6), x, 1.3, -62); } for (let y = 0.4; y < 2.6; y += 0.5) S.t(M.stahl, rohr(0.012, 84, 5), 0, y, -62, 0, 0, Math.PI / 2);
  S.fertig(halle);
  // Gewehr auf der Kiste
  { const g = buildGrenzer({ THREE, toon, palette, mesh, rarityColor: 0x8a8f94 }); g.rotation.set(0, 1.25, Math.PI / 2); g.position.set(-3.3, 1.055, -5.1); halle.add(g); }
  // Berge und Baumreihen als Dunstsilhouetten
  for (const [z, h, f, k] of [[-150, 9, 0x1d2026, 0.02], [-260, 26, 0x2c2f38, 0.012]]) {
    const n = 160, pts = [new THREE.Vector2(-260, -2)]; for (let i = 0; i <= n; i++) { const x = -260 + i * 520 / n; pts.push(new THREE.Vector2(x, h * (0.35 + 0.4 * Math.sin(x * k + z) + 0.25 * Math.sin(x * k * 2.7 + 1) + 0.09 * Math.sin(x * 0.31) + (z > -200 ? 0.16 * Math.abs(Math.sin(x * 1.9 + Math.sin(x))) : 0)) + 2)); } pts.push(new THREE.Vector2(260, -2));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), new THREE.MeshBasicMaterial({ color: f })); m.position.z = z; halle.add(m);
  }
  const farbe = () => ({ value: new THREE.Color() }), HU = { uS: { value: SONNE }, uH1: farbe(), uH2: farbe(), uH3: farbe(), uWd: farbe(), uWl: farbe(), uGl: farbe(), uSo: farbe(), uWo: { value: 0.82 }, uSt: { value: 0 } };
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: HU,
    vertexShader: 'varying vec3 r; void main(){ r=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 r; uniform vec3 uS,uH1,uH2,uH3,uWd,uWl,uGl,uSo; uniform float uWo,uSt; ${RAUSCH} void main(){ vec3 d=normalize(r); float y=max(d.y,0.0), s=max(dot(d,uS),0.0);
      vec3 c=mix(uH1,uH2,smoothstep(0.0,.24,y)); c=mix(c,uH3,smoothstep(.2,.8,y));
      if(uSt>0.0){ vec2 g=vec2(atan(d.x,-d.z),d.y)*130.0, z=floor(g); float n=h1(z); c+=vec3(.8,.9,1.0)*uSt*step(.985,n)*smoothstep(.32,.05,length(fract(g)-.5))*fract(n*911.0)*smoothstep(.04,.25,y); }
      vec2 q=d.xz/(y+.12); float w=smoothstep(.36,.72,fbm2(q*vec2(.55,1.5)+3.0)+.12*vn(q*7.0)); vec3 wf=mix(uWd,uWl,pow(s,7.0)*.85+.12*(1.0-smoothstep(0.0,.3,y)));
      c=mix(c,wf,w*uWo*smoothstep(.02,.12,y)); c+=uGl*pow(s,60.0)*.6+uSo*smoothstep(.99915,.9996,s)*(1.0-w*.7); gl_FragColor=vec4(c*.5,1.0); }` })); scene.add(himmel);

  // ---------- Licht ----------
  const sonne = new THREE.DirectionalLight(); sonne.target.position.set(0, 0, 0); sonne.castShadow = true; scene.add(sonne, sonne.target);
  sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.03; sonne.shadow.radius = 2.2;
  // Führungslicht von vorn (großer Strahler neben der Kamera), zeichnet das Gesicht
  const fuehrung = new THREE.SpotLight(0xfff0e0, 185, 30, 0.42, 0.9, 1.8); let FW = 0.42; const FP = new THREE.Vector3(4.6, 4.2, 4.6), FZ = new THREE.Vector3(0, 0.9, -0.6);
  fuehrung.position.copy(FP); fuehrung.target.position.copy(FZ); fuehrung.castShadow = true; fuehrung.shadow.mapSize.set(1024, 1024); fuehrung.shadow.bias = -0.0008; fuehrung.shadow.normalBias = 0.02; fuehrung.shadow.radius = 2; Object.assign(fuehrung.shadow.camera, { near: 1, far: 22 }); scene.add(fuehrung, fuehrung.target);
  // Kantenlicht von schräg hinten (ohne Schatten), löst Schultern und Kopf vom Hintergrund
  const kante = new THREE.SpotLight(0xffb070, 210, 14, 0.5, 0.8, 1.8); kante.position.set(-3.4, 3.9, -3.6); kante.target.position.set(0, 1.35, 0); scene.add(kante, kante.target);
  // Lampen des Basislagers: Feuer und die Lampe des Ortes, an dem die Kamera gerade steht. Immer in der Szene, sonst müssten alle Shader neu übersetzt werden
  const feuer = new THREE.PointLight(0xff9a48, 0, 13, 1.8), lampe = new THREE.PointLight(0xffb870, 0, 11, 1.8); scene.add(feuer, lampe);
  // Leuchtflächen nur für die Umgebungskarte (weiche Glanzlichter auf Figur und Ausrüstung)
  const flaechen = new THREE.Group(); flaechen.visible = false; scene.add(flaechen);
  const flaeche = (x, y, z, b, h, r, g, bl) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, bl), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1.2, 0); flaechen.add(m); };
  flaeche(5, 3.6, 5.5, 3, 2.4, 5.5, 5, 4.4); flaeche(-6.5, 3, 4, 2, 3.4, 1.1, 1.7, 2.3); flaeche(-1, 6.6, 1.5, 6, 1.2, 1.7, 2.0, 2.3); flaeche(-7.8, 2.6, -3, 5, 1.6, 0.8, 1.2, 1.5);

  // ---------- Nasser Boden mit Spiegelbild ----------
  const U = { tSp: { value: null }, uSpM: { value: new THREE.Matrix4() }, uZeit: { value: 0 }, uMark: { value: 1 }, uNass: { value: 0 }, uRau: { value: new THREE.Vector2() }, uUfer: { value: -1e4 }, uWasser: farbe(), uWeg: farbe(), uWegB: { value: 0 } };
  const boeden = new Map(); // je Oberfläche ein Material, alle mit denselben Werten aus U
  function bodenMaterial(surf, kachel, staerke) {
  if (boeden.has(surf)) return boeden.get(surf);
  const bodenMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }); finishSurface(bodenMat, { surf, kachel, staerke }); boeden.set(surf, bodenMat);
  const obf = bodenMat.onBeforeCompile; bodenMat.customProgramCacheKey = () => 'lobbyboden' + surf;
  bodenMat.onBeforeCompile = (sh) => {
    obf(sh); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tSp; uniform mat4 uSpM; uniform float uZeit,uMark,uNass,uUfer,uWegB; uniform vec2 uRau; uniform vec3 uWasser,uWeg; float nass,see; ${RAUSCH}
      float strich(float a,float w){ return smoothstep(w+.012,w,abs(a)); }`)
      .replace('#include <roughnessmap_fragment>', `{ vec2 q=vWelt.xz; float f=fbm2(q*.42+vec2(3.3,1.9)); nass=smoothstep(.455,.53,f+uNass+.05*(obF.r-1.0)+(q.y<-13.0?.05*uMark:0.0)); see=smoothstep(.0,.35,uUfer-q.y+(fbm2(q*.22+9.0)-.5)*7.0);
        float farbeM=strich(abs(q.x+.8)-3.9,.055)*step(-13.0,q.y); vec3 fc=vec3(.42,.30,.08);
        float hz=step(abs(q.y+12.35),.32)*step(abs(q.x+.8),4.6); float str=step(.5,fract((q.x+q.y)*1.1)); fc=mix(fc,mix(vec3(.03),vec3(.45,.32,.08),str),hz); farbeM=max(farbeM,hz);
        vec2 fu=abs(fract(q/4.5+.5)-.5)*4.5; float fuge=strich(min(fu.x,fu.y),.011);
        farbeM*=uMark; fuge*=uMark; if(uWegB>0.0){ float wb=abs(q.x-.4+1.3*sin(q.y*.11))+(fbm2(q*.9)-.5)*1.6; diffuseColor.rgb=mix(uWeg*(.7+.5*obF.r),diffuseColor.rgb,smoothstep(uWegB-.35,uWegB+.35,wb)); }
        float ab=smoothstep(.42,.62,vn(q*7.0)*.55+vn(q*23.0)*.25+obF.r*.22); diffuseColor.rgb=mix(diffuseColor.rgb,fc,farbeM*ab*.8); diffuseColor.rgb*=1.0-fuge*.75; diffuseColor.rgb*=.78+.5*fbm2(q*1.3);
        if(uMark<.5) nass*=smoothstep(.5,2.4,length(q)); diffuseColor.rgb*=mix(.72,.34,nass); diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.0,.5,smoothstep(.0,.5,see+.5*smoothstep(1.6,.0,q.y-uUfer))),uWasser,see); nass=max(nass,see); }
        #include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(mix(uRau.x,uRau.y,vn(vWelt.xz*2.1))*obF.a,.055,nass),.055,1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vL2V[1]),nass*.965));
        if(see>.01){ vec2 q=vWelt.xz; float k=see/(1.0+length(vViewPosition)*.02); vec2 g=vec2(vn(q*vec2(1.1,2.6)+uZeit*.5)-vn(q*vec2(1.1,2.6)+uZeit*.5+vec2(.35,0)),vn(q*vec2(.9,2.2)-uZeit*.4)-vn(q*vec2(.9,2.2)-uZeit*.4+vec2(0,.35))); normal=normalize(normal+mat3(vL2V)*vec3(g.x,0.0,g.y)*.22*k); }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        { vec4 s=uSpM*vec4(vWelt,1.0); vec2 uv=s.xy/s.w; vec3 nW=normalize((vec4(normal,0.0)*viewMatrix).xyz); float ro=material.roughness; uv+=nW.xz*vec2(.16,.10)*(1.0-nass*.55);
          float lod=ro*8.5; vec3 c=vec3(0.0); float g=0.0; for(int i=-2;i<=2;i++){ float w=exp(-float(i*i)*.35); c+=min(textureLod(tSp,uv+vec2(0.0,float(i)*ro*.045),lod).rgb,vec3(mix(2.2,9.0,uMark)))*w; g+=w; } radiance=c/g; }`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=min(gl_FragColor.rgb,vec3(24.0)); // spiegelglatte Pfützen laufen sonst über das Zahlenformat hinaus (schwarze Punkte)');
  };
  return bodenMat;
  }
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), bodenMaterial('beton', 0.32, 0.55)); boden.geometry.rotateX(-Math.PI / 2); boden.receiveShadow = true; scene.add(boden);
  // Standmarken: aufgemalte Ecken und Kontaktschatten
  const markeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(-112, -66); x.lineTo(-112, -112); x.lineTo(-66, -112); x.stroke(); x.restore(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; })();
  const schattenTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(0.45, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const flach = new THREE.PlaneGeometry(1, 1); flach.rotateX(-Math.PI / 2);
  const kontaktMat = new THREE.MeshBasicMaterial({ map: schattenTex, transparent: true, depthWrite: false });
  const markeMat = (farbe, o) => new THREE.MeshStandardMaterial({ color: farbe, alphaMap: markeTex, transparent: true, opacity: o, depthWrite: false, roughness: 0.55 });
  const mMat = [markeMat(0xd89a34, 0.85), markeMat(0xb9bdbf, 0.5)];
  /** Standplatz: Gruppe an x,z mit Bodenmarkierung */
  function platz(eltern, x, z, gross) {
    const g = new THREE.Group(); g.position.set(x, 0, z); eltern.add(g);
    const a = new THREE.Mesh(flach, mMat[gross ? 0 : 1]); a.scale.setScalar(gross ? 1.5 : 1.15); a.position.y = 0.004; a.receiveShadow = true; a.renderOrder = 1; g.add(a);
    const k = new THREE.Mesh(flach, kontaktMat); k.scale.set(0.95, 1, 0.75); k.position.y = 0.006; k.renderOrder = 2; g.add(k); g.userData.kontakt = k; return g;
  }

  // ---------- Schwebeteilchen im Gegenlicht ----------
  const N = 260, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const h = (k) => { const s = Math.sin((i + 1) * k) * 43758.5; return s - Math.floor(s); }; sp.set([-5.5 + h(12.9) * 10, h(78.2) * 4, -12 + h(37.7) * 16], i * 3); }
  const staub = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uZeit: U.uZeit, uH: { value: 720 }, uFl: { value: 0 }, uTf: farbe() },
    vertexShader: 'uniform float uZeit,uH,uFl; varying float a; void main(){ vec3 p=position; float k=dot(p,vec3(1.7,2.3,.9)); p+=vec3(sin(uZeit*.21+k)*.5,mod(uZeit*(uFl>0.0?-uFl*(.8+.4*fract(k)):.03)+p.y,4.0)-p.y,cos(uZeit*.17+k*1.3)*.4); vec4 v=viewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uH*.009*(1.0+.6*sin(k*5.0))/-v.z,1.2,7.0); a=(uFl>0.0?.8:.5+.5*sin(uZeit*.9+k*9.0))*smoothstep(0.0,.5,p.y)*smoothstep(4.0,3.0,p.y); }',
    fragmentShader: 'varying float a; uniform vec3 uTf; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uTf*a*smoothstep(.5,.1,r)*.8,1.0); }' })); staub.frustumCulled = false; scene.add(staub);

  // ---------- Nachbearbeitung ----------
  const G = { tC: { value: null }, tD: { value: null }, tW: { value: null }, tV: { value: null }, tB: { value: null }, tS: { value: null }, uSM: { value: new THREE.Matrix4() }, uInvP: { value: new THREE.Matrix4() }, uInvV: { value: new THREE.Matrix4() }, uAuge: { value: new THREE.Vector3() }, uL: { value: SONNE }, uPx: { value: new THREE.Vector2() }, uZeit: U.uZeit, uErst: { value: 0 }, uVol: { value: 1 }, uAussen: { value: 0 }, uD0: farbe(), uD1: farbe(), uDs: { value: new THREE.Vector3() }, uVf: farbe(), uUn: { value: 5.5 }, uHell: { value: 1.12 }, uAn: { value: 1 } };
  const ORT = 'uniform mat4 uInvP,uInvV; uniform vec3 uAuge; vec3 ort(vec2 uv,float d){ vec4 p=uInvP*vec4(uv*2.0-1.0,d*2.0-1.0,1.0); return (uInvV*vec4(p.xyz/p.w,1.0)).xyz; }';
  const strahlen = quad(`precision highp sampler2DShadow; uniform sampler2D tD; uniform sampler2DShadow tS; uniform mat4 uSM; uniform vec3 uL; uniform float uZeit,uAussen; ${ORT} ${RAUSCH}
    void main(){ vec3 w=ort(vUv,textureLod(tD,vUv,0.0).r)-uAuge; float l=length(w); vec3 r=w/l; float e=min(l,34.0), s=e/22.0, t=s*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), a=0.0;
      for(int i=0;i<22;i++){ vec3 p=uAuge+r*t; vec4 q=uSM*vec4(p,1.0); float k=uAussen<.5&&p.z<-13.0?.75:(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0?texture(tS,vec3(q.xy,q.z-.001)):uAussen*.75);
        float n=.55+.9*vn(p.xz*.55+vec2(uZeit*.05,p.y*.8-uZeit*.03)); a+=k*n*exp(-max(p.y,0.0)*.10); t+=s; }
      float c=dot(r,uL), ph=.045+.8*pow(max(c,0.0),5.0)+1.1*pow(max(c,0.0),40.0); gl_FragColor=vec4(a*s*ph*.030,l,0.0,1.0); }`, G);
  const weich = quad(`uniform sampler2D tW; uniform vec2 uPx; void main(){ vec4 m=textureLod(tW,vUv,0.0); float s=0.0,g=0.0; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 c=textureLod(tW,vUv+vec2(x,y)*uPx,0.0).rg; float w=1.0/(.05+abs(c.y-m.g)/m.g); s+=c.x*w; g+=w; } gl_FragColor=vec4(s/g,m.g,0.0,1.0); }`, G);
  const ab = quad(`uniform sampler2D tW; uniform vec2 uPx; uniform float uErst; void main(){ vec2 h=uPx; vec3 c=(textureLod(tW,vUv-h,0.).rgb+textureLod(tW,vUv+h,0.).rgb+textureLod(tW,vUv+h*vec2(-1.,1.),0.).rgb+textureLod(tW,vUv+h*vec2(1.,-1.),0.).rgb)*.125+textureLod(tW,vUv,0.).rgb*.5; if(uErst>.5){ c=min(c,vec3(40.)); c/=1.+max(c.r,max(c.g,c.b))*.05; } gl_FragColor=vec4(c,1.); }`, G);
  const auf = quad(`uniform sampler2D tW; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=textureLod(tW,vUv+vec2(x,y)*uPx,0.).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(c/16.*.75,1.); }`, G, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const ende = quad(`uniform sampler2D tC,tD,tV,tB; uniform vec2 uPx; uniform vec3 uL,uD0,uD1,uDs,uVf; uniform float uZeit,uVol,uUn,uHell,uAn; ${ORT} ${RAUSCH} ${FILM}
    // Lichtschein liegt in einem Drittel der Auflösung vor: nur Nachbarn mit passender Entfernung mitteln, sonst fransen Kanten aus
    float licht(float d){ vec2 g=vec2(textureSize(tV,0)), p=vUv*g-.5, f=fract(p); ivec2 i=ivec2(floor(p)), m=ivec2(g)-1; float s=0.,w=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 c=texelFetch(tV,clamp(i+ivec2(x,y),ivec2(0),m),0).rg; float k=((x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+.002)/(.02+abs(c.y-d)/d); s+=c.x*k; w+=k; } return s/w; }
    float dist(vec2 u){ return length(ort(u,textureLod(tD,u,0.).r)-uAuge); }
    void main(){ vec2 m=vUv-.5; float r2=dot(m,m), d=dist(vUv); vec3 c=textureLod(tC,vUv,0.).rgb; vec2 ca=m*r2*.005; c.r=textureLod(tC,vUv+ca,0.).r; c.b=textureLod(tC,vUv-ca,0.).b;
      float un=smoothstep(10.5,34.,d)*uPx.y*uUn; // Schärfentiefe: Hintergrund leicht unscharf
      if(un>uPx.y*.6){ float w=1.; c=min(c,vec3(20.)); for(int i=0;i<18;i++){ float t=float(i)*2.4+h1(gl_FragCoord.xy)*.6; vec2 u=vUv+vec2(cos(t)*uPx.x/uPx.y,sin(t))*un*sqrt((float(i)+.5)/18.); if(dist(u)>10.){ c+=min(textureLod(tC,u,0.).rgb,vec3(20.)); w+=1.; } } c/=w; }
      vec3 r=normalize(ort(vUv,.5)-uAuge); float s=max(dot(r,uL),0.);
      if(d<320.){ float f=1.-exp(-max(d-uDs.x,0.)*uDs.y); c=mix(c,mix(uD0,uD1,pow(s,22.)),min(f,uDs.z)); } c+=vec3(.010,.013,.016)*(1.-exp(-d*.07));
      c+=licht(d)*uVf*(uVol>.5?1.:0.); c=mix(c,textureLod(tB,vUv,0.).rgb,.10);
      c*=uHell*(1.-r2*.75); c=film(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.90); c=mix(c*vec3(.90,1.,1.10),c*vec3(1.03,1.,.95),smoothstep(.04,.6,l)); c=mix(c,c*c*(3.-2.*c),.14);
      gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c))*uAn,1.);
    }`, G);
  // Letzter Schritt: Kanten glätten (Dunst und Unschärfe entstehen erst nach dem MSAA-Bild), dann feines Kamerarauschen
  const glatt = quad(FXAAShader.fragmentShader.replace('varying vec2 vUv;', `uniform float uZeit; ${RAUSCH}`).replace('gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );', 'gl_FragColor=ApplyFXAA(tDiffuse,resolution.xy,vUv); gl_FragColor.rgb+=(h1(gl_FragCoord.xy+fract(uZeit*7.13)*311.)-.5)*.022;'), { tDiffuse: { value: null }, resolution: G.uPx, uZeit: U.uZeit });
  const foto = quad(`uniform sampler2D tW; ${FILM} void main(){ vec4 c=textureLod(tW,vUv,0.); vec3 f=film(c.rgb/max(c.a,.001)*1.15); gl_FragColor=vec4(mix(f*12.92,1.055*pow(max(f,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,f)),c.a); }`, G);

  let bild = null, fertig, spiegel, vA, vB, kette = [], breite = 0, hoehe = 0, Q = qualitaet(); const _g = new THREE.Vector2();
  function groesse() {
    Q = qualitaet() || Q; renderer.getSize(_g);
    if (_g.x !== innerWidth || _g.y !== innerHeight) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); } // sonst hat der Zeichenweg des Spiels die Größe schon gesetzt
    renderer.getDrawingBufferSize(_g); const k = Math.min(1, 1920 / _g.x) * (Q.ssr ? 1 : 0.8); breite = Math.round(_g.x * k); hoehe = Math.round(_g.y * k);
    frei(); const n = Q.ssr ? 2 : 3;
    bild = ziel(breite, hoehe, { depthBuffer: true, samples: Q.msaa, depthTexture: new THREE.DepthTexture(breite, hoehe, THREE.FloatType) });
    fertig = ziel(breite, hoehe, { type: THREE.UnsignedByteType }); spiegel = ziel(breite / n, hoehe / n, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); vA = ziel(breite / 3, hoehe / 3); vB = ziel(breite / 3, hoehe / 3);
    for (let i = 0, w = breite / 2, h = hoehe / 2; i < 6 && h > 6; i++, w /= 2, h /= 2) kette.push(ziel(w, h));
    camera.aspect = innerWidth / innerHeight; staub.material.uniforms.uH.value = hoehe;
  }
  function frei() { for (const t of [bild, fertig, spiegel, vA, vB, ...kette]) { t?.depthTexture?.dispose(); t?.dispose(); } bild = null; kette = []; }

  // ---------- Kulisse der Karte ----------
  let jetzt, wunsch = null, seit = 0, blende = 1, kulisse = null, letzte = 0, trocken = false, vorn = 1, rueck = 1, gruppe = false; // trocken = der Boden spiegelt nur den Himmel (auf den unteren Stufen immer), vorn und rueck = Anteil von Führungs- und Kantenlicht
  const satz = (u, w) => u.value.setRGB(...w);
  /** Licht, Himmel, Dunst und Boden einer Kulisse einstellen (k = Eintrag aus kulissen.js, Hangar als Vorgabe) */
  function stimmung(k) {
    k = { ...HANGAR, ...k }; SONNE.set(...k.sonne).normalize(); sonne.color.set(k.licht[0]); sonne.intensity = k.licht[1]; kante.color.set(k.kante);
    const w = k.weite; sonne.position.copy(SONNE).multiplyScalar(w ? 70 : 34); Object.assign(sonne.shadow.camera, w ? { left: -w, right: w, bottom: -w * 0.5, top: w * 0.8, near: 1, far: 150 } : { left: -11, right: 11, bottom: -4, top: 10, near: 1, far: 56 }); sonne.shadow.camera.updateProjectionMatrix();
    ['uH1', 'uH2', 'uH3', 'uWd', 'uWl', 'uGl', 'uSo'].forEach((n, i) => satz(HU[n], k.himmel[i])); HU.uWo.value = k.wolken; HU.uSt.value = k.sterne;
    satz(G.uD0, k.dunst[0]); satz(G.uD1, k.dunst[1]); G.uDs.value.set(...k.dunst[2]); satz(G.uVf, k.strahlen); G.uAussen.value = w ? 1 : 0; G.uUn.value = k.unscharf; G.uHell.value = k.hell;
    const b = k.boden; boden.material = bodenMaterial(b.surf, b.kachel, b.staerke); boden.material.color.set(b.farbe); U.uMark.value = b.marken ? 1 : 0; U.uNass.value = b.nass; U.uRau.value.set(...b.rau); U.uUfer.value = b.ufer ?? -1e4; satz(U.uWasser, b.wasser || [0, 0, 0]); satz(U.uWeg, b.weg?.[1] || [0, 0, 0]); U.uWegB.value = b.weg?.[0] || 0;
    satz(staub.material.uniforms.uTf, k.teilchen); staub.material.uniforms.uFl.value = k.fall; scene.environmentIntensity = k.umgebung; vorn = k.fuehrung; rueck = k.rueck; kanteFest = k.kanteFest || null; feuer.intensity = 0; lampe.intensity = 0; for (const m of mMat) m.visible = !k.ohneMarken; drehe(); lichtstaerke();
  }
  /** Führungs- und Kantenlicht mit der Kamera um die Mitte drehen. Ein festes Kantenlicht (Portal) gilt nur, solange die Kamera zum Portal schaut, danach wandert es hinter die Figur. */
  let winkel = 0, kanteFest = null, schirm = false; const SP = new THREE.Vector3(-3.4, 2.1, 7.2), SZ = new THREE.Vector3(0, 3.5, 0); // Gleiter: Führungslicht von vorn links unten (rechts stünde im Shop das Zelt im Licht), hoch genug für den Schirm
  const KP = new THREE.Vector3(-3.4, 3.9, -3.6), KF = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
  function drehe(w = winkel) {
    winkel = w; fuehrung.position.copy(schirm ? SP : FP).applyAxisAngle(HOCH, w); fuehrung.target.position.copy(schirm ? SZ : FZ).applyAxisAngle(HOCH, w); fuehrung.angle = schirm ? 0.72 : FW;
    kante.position.copy(KP).applyAxisAngle(HOCH, w);
    if (kanteFest) { const a = Math.acos(Math.cos(w)); kante.position.lerp(KF.set(...kanteFest), 1 - THREE.MathUtils.smoothstep(a, 0.15, 1.1)); }
  }
  const lichtstaerke = () => { fuehrung.intensity = 185 * vorn * (schirm ? 2.6 : gruppe ? 2.5 : 1); kante.intensity = rueck * (gruppe ? 330 : 210); };
  function wechsle(id) {
    kulisse?.frei(); kulisse = null; jetzt = id; const k = KULISSEN[id];
    if (k) try { kulisse = baueKulisse(id, sammler); scene.add(kulisse.gruppe); } catch (e) { console.error(e); kulisse?.frei(); kulisse = null; }
    halle.visible = !kulisse; trocken = !!kulisse && k.boden.nass < -0.5 && k.boden.ufer == null; stimmung(kulisse ? k : HANGAR); umgebungAlt = true;
  }
  /** Gewünschte Kulisse verfolgen: kurz warten (Durchblättern), abblenden, umbauen, aufblenden */
  function verfolge(t) {
    const dt = Math.min(0.1, Math.max(0, t - letzte)); letzte = t; let id = karte(); if (!KULISSEN[id]) id = null;
    if (jetzt === undefined) { wechsle(wunsch = id); blende = 0; }
    if (id !== wunsch) { wunsch = id; seit = 0; } else seit += dt;
    if (wunsch !== jetzt && seit >= WARTE) { blende -= dt / BLENDE; if (blende <= 0) { wechsle(wunsch); blende = 0; } } else if (blende < 1) blende = Math.min(1, blende + dt / BLENDE);
    const b = Math.max(0, blende); G.uAn.value = b * b * (3 - 2 * b);
  }

  let pm = null, umZiel = null, umFoto = null, umgebungAlt = true, fotoAlt = true;
  function aufnahme(alt) {
    pm ||= new THREE.PMREMGenerator(renderer); const v = figuren.visible; figuren.visible = false; flaechen.visible = true; boden.visible = staub.visible = false; if (kulisse) kulisse.gruppe.visible = false; // draußen zählt der freie Himmel
    const neu = pm.fromScene(scene, 0.015, 0.1, 400, { size: 256, position: new THREE.Vector3(0, 1.2, 0.4) }); alt?.dispose();
    figuren.visible = v; flaechen.visible = false; boden.visible = staub.visible = true; if (kulisse) kulisse.gruppe.visible = !halle.visible; return neu;
  }
  function umgebung() { umgebungAlt = false; umZiel = aufnahme(umZiel); scene.environment = umZiel.texture; }
  /** fn() im Licht des Hangars ausführen: Vorschaubilder sehen auf jeder Karte gleich aus */
  function imHangar(fn) {
    const k = kulisse, i = jetzt; if (k) { k.gruppe.visible = false; halle.visible = true; stimmung(HANGAR); }
    if (fotoAlt) { fotoAlt = false; renderer.shadowMap.autoUpdate = true; umFoto = aufnahme(umFoto); } renderer.shadowMap.autoUpdate = false; scene.environment = umFoto.texture;
    try { return fn(); } finally { if (k) { k.gruppe.visible = true; halle.visible = false; stimmung(KULISSEN[i]); } scene.environment = umZiel?.texture || null; }
  }
  const figuren = new THREE.Group(); scene.add(figuren);
  const spKam = new THREE.PerspectiveCamera(), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), _r = new THREE.Vector3(), _f = new THREE.Color();
  const zeichne = (q, z) => { renderer.setRenderTarget(z); q.render(renderer); };
  /** Merkt sich den Zustand des gemeinsamen Renderers und stellt ihn danach wieder her. */
  function geschuetzt(fn) {
    const auto = renderer.autoClear, sa = renderer.shadowMap.autoUpdate, a = renderer.getClearAlpha(), ssr = ssrUniforms.uSSR.value; renderer.getClearColor(_f); ssrUniforms.uSSR.value = 0; renderer.autoClear = true;
    try { return fn(); } finally { renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sa; renderer.setClearColor(_f, a); ssrUniforms.uSSR.value = ssr; renderer.setRenderTarget(null); }
  }
  function render(t) {
    geschuetzt(() => {
      if (!bild) groesse(); U.uZeit.value = t % 600; renderer.setClearColor(0, 1); renderer.shadowMap.autoUpdate = true;
      verfolge(t); if (umgebungAlt) umgebung(); kulisse?.update?.(t);
      camera.updateMatrixWorld();
      // Spiegelbild: Kamera an der Bodenebene gespiegelt, Blick entsprechend nach oben
      camera.getWorldDirection(_r); spKam.position.set(camera.position.x, -camera.position.y, camera.position.z); spKam.lookAt(camera.position.x + _r.x, -camera.position.y - _r.y, camera.position.z + _r.z);
      spKam.projectionMatrix.copy(camera.projectionMatrix); spKam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); spKam.updateMatrixWorld();
      // seitlicher Versatz bleibt gleich, senkrechter Versatz kehrt sich um
      spKam.projectionMatrix.elements[9] *= -1; spKam.projectionMatrixInverse.copy(spKam.projectionMatrix).invert();
      U.uSpM.value.multiplyMatrices(BIAS, spKam.projectionMatrix).multiply(spKam.matrixWorldInverse);
      boden.visible = false; const ohne = kulisse && (trocken || !Q.ssr); if (ohne) kulisse.gruppe.visible = false; renderer.setRenderTarget(spiegel); renderer.render(scene, spKam); boden.visible = true; if (ohne) kulisse.gruppe.visible = true; U.tSp.value = spiegel.texture;
      renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(bild); renderer.render(scene, camera); renderer.autoClear = false;
      G.tC.value = bild.texture; G.tD.value = bild.depthTexture; G.uInvP.value.copy(camera.projectionMatrixInverse); G.uInvV.value.copy(camera.matrixWorld); G.uAuge.value.copy(camera.position);
      G.uVol.value = Q.ssr ? 1 : 0; G.tV.value = vA.texture;
      if (Q.ssr) { G.tS.value = sonne.shadow.map.depthTexture; G.uSM.value.copy(sonne.shadow.matrix); zeichne(strahlen, vA); G.tW.value = vA.texture; G.uPx.value.set(1 / vA.width, 1 / vA.height); zeichne(weich, vB); G.tV.value = vB.texture; }
      let q = bild; kette.forEach((k, i) => { G.tW.value = q.texture; G.uPx.value.set(1 / q.width, 1 / q.height); G.uErst.value = i ? 0 : 1; zeichne(ab, k); q = k; });
      for (let i = kette.length - 1; i > 0; i--) { G.tW.value = kette[i].texture; G.uPx.value.set(1 / kette[i].width, 1 / kette[i].height); zeichne(auf, kette[i - 1]); }
      G.tB.value = kette[0].texture; G.uPx.value.set(1 / breite, 1 / hoehe); zeichne(ende, fertig); glatt.material.uniforms.tDiffuse.value = fertig.texture; zeichne(glatt, null);
    });
  }
  /** Vorschaubild eines Modells als data:-URL. Steht dafür kurz weit neben der Bühne: gleiche Lichter, keine neuen Programme. */
  const FERN = 150, fotoKam = new THREE.PerspectiveCamera(24, 0.8, 0.1, 30);
  function fotografiere(obj, { W = 160, H = 200, fov, von, auf: ziel_ }) {
    if (jetzt === undefined) { wechsle(wunsch = KULISSEN[karte()] ? karte() : null); blende = 0; }
    return geschuetzt(() => imHangar(() => {
      renderer.setClearColor(0, 0);
      fotoKam.fov = fov; fotoKam.aspect = W / H; fotoKam.updateProjectionMatrix(); fotoKam.position.set(FERN + von[0], von[1], von[2]); fotoKam.lookAt(FERN + ziel_[0], ziel_[1], ziel_[2]);
      const x0 = obj.position.x; obj.position.x += FERN; scene.add(obj); boden.visible = staub.visible = himmel.visible = halle.visible = false;
      fuehrung.position.set(FERN + 3, 4.2, 6); fuehrung.target.position.set(FERN, 1, 0); fuehrung.angle = 0.9;
      const a = ziel(W, H, { depthBuffer: true, samples: 4 }), b = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
      renderer.setRenderTarget(a); renderer.render(scene, fotoKam); G.tW.value = a.texture; zeichne(foto, b);
      const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(b, 0, 0, W, H, px); a.dispose(); b.dispose();
      scene.remove(obj); obj.position.x = x0; boden.visible = staub.visible = himmel.visible = halle.visible = true; drehe();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      g.putImageData(img, 0, 0); return c.toDataURL();
    }));
  }
  return {
    scene, camera, figuren, platz, render, groesse, fotografiere, material: M,
    /** Führungs- und Kantenlicht für eine Gruppe aufziehen (breit = halbe Breite in m, tief = Mitte der Gruppe auf z); ohne Angabe wieder auf eine Figur */
    licht(breit = 0, tief = 0) {
      const w = Math.max(0.42, Math.atan((breit + 0.9) / 7.6)); FW = w; FZ.z = -0.6 + tief; gruppe = !!breit; lichtstaerke();
      kante.angle = breit ? 0.95 : 0.5; KP.set(breit ? -4.6 : -3.4, breit ? 4.6 : 3.9, breit ? -5.2 : -3.6); drehe(); kante.distance = breit ? 18 : 14; kante.target.position.set(0, 1.35, tief);
    },
    /** Führungslicht auf einen offenen Gleiter über der Figur richten */
    set schirm(an) { if (schirm !== an) { schirm = an; drehe(); lichtstaerke(); } },
    /** Texturen sind da: Umgebungskarte neu aufnehmen */
    neu() { umgebungAlt = fotoAlt = true; },
    get kulisse() { return jetzt; },
    /** Teile der Kulisse, z. B. portal und waffenplatz im Basislager (null, solange eine andere steht) */
    get teile() { return kulisse; }, feuer, lampe, kante, drehe,
    /** Grafikspeicher und Kulisse freigeben (beim Schließen der Lobby), render() legt beides wieder an */
    frei() { frei(); if (kulisse) { kulisse.frei(); kulisse = null; jetzt = undefined; } for (const l of [sonne, fuehrung]) { l.shadow.map?.depthTexture?.dispose(); l.shadow.map?.dispose(); l.shadow.map = null; } },
  };
}
