// Prüft die Figurenanimation ohne Browser: Füße rutschen nicht, Gelenke springen nicht, im Stehen bewegt sich die Figur.
// node tools/test-animation.mjs
import * as THREE from 'three'; import { GELENKE, KNOCHEN } from '../src/characters/bausatz.js'; import { Leben } from '../src/characters/animation.js';
let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); };
function figur(waffe) {
  const root = new THREE.Group(), g = {};
  for (const n of KNOCHEN) { const [e, x, y, z] = GELENKE[n], p = g[n] = new THREE.Object3D(); p.position.set(x, y, z); p.userData.rest = p.position.clone(); (e ? g[e] : root).add(p); }
  g.handR = new THREE.Object3D(); g.handR.position.set(0, -0.27, 0); g.handR.userData.rest = g.handR.position.clone(); g.foreArmR.add(g.handR); if (waffe) g.handR.add(new THREE.Object3D());
  return { root, g };
}
/** Lässt eine Figur laufen und misst: Rutschen des Standfußes, größte Gelenkdrehung je Bild, tiefster Fuß. */
function lauf(lage, { waffe = true, sek = 6, ab = 1.5, dt = 1 / 60 } = {}) {
  const { root, g } = figur(waffe), L = new Leben(g, 5), alt = {}, v = new THREE.Vector3(), q = {}, r = { rutsch: 0, stand: 0, dreh: 0, wo: '', tief: 9, nan: false, regung: 0, L };
  let x = 0, z = 0, yaw = 0;
  for (let i = 1; i * dt < sek; i++) {
    const t = i * dt, l = { pose: 'idle', v: 0, dir: 0, yawv: 0, ...lage(t) }; yaw += l.yawv * dt; const a = yaw + l.dir, dx = -Math.sin(a) * l.v * dt, dz = -Math.cos(a) * l.v * dt; x += dx; z += dz;
    L.schritt(dt, { ...l, dx, dz, dy: 0, yaw }); L.pose(dt); root.position.set(x, 0, z); root.rotation.y = yaw; root.updateMatrixWorld(true);
    for (const n in g) { const k = g[n].quaternion; if (!Number.isFinite(k.x + k.w + g[n].position.y)) r.nan = true; if (q[n] && t > ab) { const w = q[n].angleTo(k); r.regung += w; if (w > r.dreh) { r.dreh = w; r.wo = n; } } q[n] = k.clone(); }
    for (const n of ['footL', 'footR']) { // Ballen des Fußes
      const p = g[n].localToWorld(v.set(0, -0.08, -0.12)).clone(); if (t > ab) { r.tief = Math.min(r.tief, p.y); if (alt[n] && p.y < 0.012 && alt[n].y < 0.012) { r.rutsch += Math.hypot(p.x - alt[n].x, p.z - alt[n].z); r.stand += dt; } } alt[n] = p; }
  }
  r.proSek = r.stand ? r.rutsch / r.stand : 0; return r;
}
for (const [was, l, o] of [['gehen 1,6 m/s', () => ({ pose: 'walk', v: 1.6 })], ['laufen 4,8 m/s', () => ({ pose: 'walk', v: 4.8 })], ['sprinten 7,6 m/s', () => ({ pose: 'run', v: 7.6 })], ['sprinten ohne Waffe', () => ({ pose: 'run', v: 7.6 }), { waffe: false }],
  ['ducken 2,4 m/s', () => ({ pose: 'crouchWalk', v: 2.4 })], ['seitwärts', () => ({ pose: 'walk', v: 3, dir: Math.PI / 2 })], ['rückwärts', () => ({ pose: 'walk', v: 3, dir: Math.PI })]]) {
  const r = lauf(l, o), v = l().v; pruef(!r.nan && r.stand > 0.3 && r.proSek < v * 0.12, was + ': Standfuß rutscht nicht', `${r.proSek.toFixed(2)} m/s bei ${v} m/s`); pruef(r.tief > -0.03, was + ': Fuß bleibt über dem Boden', r.tief.toFixed(3)); pruef(r.dreh < 0.5, was + ': keine Sprünge', `${r.dreh.toFixed(2)} rad je Bild (${r.wo})`);
}
for (const waffe of [true, false]) { const r = lauf(() => ({}), { waffe, sek: 60 }); pruef(!r.nan && r.regung > 20 && r.dreh < 0.25, (waffe ? 'mit' : 'ohne') + ' Waffe stehen: lebendig und ruhig', `Regung ${r.regung.toFixed(0)} rad, höchstens ${r.dreh.toFixed(2)} rad je Bild (${r.wo})`); }
{ const r = lauf(() => ({ yawv: 1.5 })); pruef(r.proSek < 0.12 && Math.abs(r.L.huefte) < 1.01, 'auf der Stelle drehen: Füße setzen um', `${r.proSek.toFixed(2)} m/s`); }
{ // Am Gleiter: Körper bleibt im Gurt und die Hände an den Steuerschlaufen, egal wie weit und wohin der Flug geht
  const { root, g } = figur(false), L = new Leben(g, 5), p = new THREE.Vector3(); let weg = 0, griff = 0;
  for (let i = 1; i < 600; i++) { const a = Math.sin(i / 90); L.schritt(1 / 60, { pose: i < 60 ? 'fall' : 'glide', dx: 0.1 * a, dz: -14 / 60, dy: -5 / 60, yaw: 0 }); L.pose(1 / 60); if (i < 90) continue; root.updateMatrixWorld(true); weg = Math.max(weg, Math.hypot(g.hips.position.x, g.hips.position.z)); for (const [n, s] of [['palmL', -1], ['palmR', 1]]) griff = Math.max(griff, g[n].getWorldPosition(p).distanceTo(new THREE.Vector3(s * 0.3, 1.9, -0.2))); }
  pruef(weg < 0.03 && griff < 0.12, 'Gleiten: Körper im Gurt, Hände an den Schlaufen', `Körper ${weg.toFixed(2)} m, Hände ${griff.toFixed(2)} m daneben`);
}
{ const P = ['idle', 'run', 'slide', 'crouch', 'prone', 'idle', 'aim', 'down', 'idle', 'fall', 'glide', 'idle', 'walk', 'dead'], r = lauf((t) => { const pose = P[Math.floor(t / 0.8) % P.length]; return { pose, v: { run: 7, slide: 6, walk: 4 }[pose] || 0 }; }, { sek: 0.8 * 14 * 2 }); pruef(!r.nan && r.dreh < 0.75, 'Haltungswechsel blenden weich über', `${r.dreh.toFixed(2)} rad je Bild (${r.wo})`); }
{ const { g } = figur(true), L = new Leben(g, 1), t0 = performance.now(), n = 20000; for (let i = 0; i < n; i++) { L.schritt(1 / 60, { pose: 'run', dx: 0, dz: -0.1, yaw: 0 }); L.pose(1 / 60); } console.log('Rechenzeit je Figur und Bild:', ((performance.now() - t0) / n * 1000).toFixed(1), 'µs'); }
console.log(offen ? `${offen} offen` : 'BESTANDEN'); process.exit(offen ? 1 : 0);
