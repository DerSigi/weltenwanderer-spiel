// Emotes zu den deutschen Parodie-Skins (skins-promi-d.js, skins-promi-e.js), tragbar mit jedem Outfit.
// Aufbau wie in emotes.js: pose(parts, t), t = Sekunden seit Beginn, läuft endlos. Hände führt arm() zu Punkten am Oberkörper (siehe siegesposen.js).
// Requisiten (Pommes, Flasche, Handy …) hängt die Pose selbst an die Figur. grundhaltung() blendet sie aus, nach dem Emote verschwinden sie von allein.
import * as THREE from 'three';
import { bein, kopf } from './emotes.js';
import { arm, stand, weg, ab, zack, misch, klemm, HAENGT_R, HAENGT_L, HUEFTE_L, RAUS_L } from './siegesposen.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2;
const takt = (t, P) => ((t % P) + P) % P;
/** 0 → 1 → 0: an ab a, aus ab b, r = Dauer des Übergangs */
const fenster = (u, a, b, r = 0.25) => ab(u, a, a + r) * (1 - ab(u, b, b + r));

// ---------- Requisiten ----------
const FRIST = 300; // ms ohne neuen Aufruf, danach unsichtbar
const material = new Map();
const stoff = (farbe, rau = 0.7, metall = 0, extra = {}) => { const k = [farbe, rau, metall, JSON.stringify(extra)].join(); if (!material.has(k)) material.set(k, new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, metalness: metall, ...extra })); return material.get(k); };
const teil = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const gruppe = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const kasten = (x, y, z) => new THREE.BoxGeometry(x, y, z);
/** Requisite an ein Gelenk hängen (einmal je Figur gebaut) und für dieses Bild zeigen. */
function requisite(p, eltern, name, bauen) {
  let g = eltern.children.find((c) => c.userData.requisite === name);
  if (!g) {
    g = bauen(); g.userData.requisite = name; eltern.add(g); (p.hips.userData.requisiten ||= []).push(g);
    g.traverse((m) => { if (m.isMesh || m.isSprite) { m.castShadow = !!m.isMesh; m.onBeforeRender = m.onBeforeShadow = () => { if (performance.now() - g.userData.zeit > FRIST) g.visible = false; }; } });
  }
  g.visible = true; g.userData.zeit = performance.now(); return g;
}
/** Wurzel der Figur: Boden y = 0, dreht sich nicht mit der Hüfte. */
const wurzel = (p) => p.hips.parent;
const zeige = (o, k) => { o.visible = k > 0.01; o.scale.setScalar(Math.max(0.01, k)); };

const GOLD = () => stoff(0xe0a83a, 0.28, 0.9);
/** Buchstaben aus Balken, von vorn lesbar (Figur blickt nach -Z) */
function bauGig() {
  const d = 0.05, G = () => [teil(kasten(0.2, 0.05, d), GOLD(), 0, 0.12), teil(kasten(0.2, 0.05, d), GOLD(), 0, -0.12), teil(kasten(0.05, 0.29, d), GOLD(), -0.085, 0), teil(kasten(0.05, 0.12, d), GOLD(), 0.085, -0.06), teil(kasten(0.095, 0.045, d), GOLD(), 0.055, -0.005), teil(kasten(0.05, 0.06, d), GOLD(), 0.085, 0.085)], I = () => [teil(kasten(0.055, 0.29, d), GOLD()), teil(kasten(0.13, 0.045, d), GOLD(), 0, 0.122), teil(kasten(0.13, 0.045, d), GOLD(), 0, -0.122)];
  return gruppe(...[G, I, G].map((b, i) => { const g = gruppe(...b()); g.position.x = (1 - i) * 0.27; g.rotation.y = PI; return g; }));
}
function bauSterne() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.026 : 0.062; s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, steps: 1 }); geo.translate(0, 0, -0.007);
  return gruppe(...[0, 1, 2, 3, 4].map((i) => teil(geo, GOLD(), (2 - i) * 0.145, 0.05 - 0.0125 * (i - 2) ** 2)));
}
const POMMES = kasten(0.011, 0.085, 0.011);
function bauPommes() {
  const g = gruppe(teil(new THREE.CylinderGeometry(0.052, 0.034, 0.1, 18, 1, true), stoff(0xb8241c, 0.8, 0, { side: THREE.DoubleSide })), teil(new THREE.CylinderGeometry(0.034, 0.034, 0.004, 18), stoff(0xb8241c, 0.8), 0, -0.049, 0), teil(new THREE.CylinderGeometry(0.0525, 0.0475, 0.026, 18, 1, true), stoff(0xeceae2, 0.8), 0, 0.024, 0));
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.038 * Math.sqrt(i / 20), h = 0.035 + 0.022 * sin(i * 5.3); g.add(teil(POMMES, stoff(i % 3 ? 0xe0ac3c : 0xc88c2c, 0.6), cos(a) * r, h, sin(a) * r, sin(a) * 0.3, a, -cos(a) * 0.3)); }
  return g;
}
const SCHAUM = 54;
function bauFlasche() {
  const prof = [[0, 0], [0.04, 0], [0.043, 0.006], [0.043, 0.15], [0.036, 0.185], [0.019, 0.225], [0.0155, 0.29], [0.018, 0.293], [0.018, 0.303], [0.014, 0.305]].map(([x, y]) => new THREE.Vector2(x, y - 0.12));
  const g = gruppe(teil(new THREE.LatheGeometry(prof, 24), stoff(0x12301c, 0.12, 0.1)), teil(new THREE.CylinderGeometry(0.0445, 0.0445, 0.075, 24, 1, true), stoff(0xe8dcb8, 0.75), 0, -0.035, 0), teil(new THREE.CylinderGeometry(0.0175, 0.0375, 0.075, 20, 1, true), GOLD(), 0, 0.1, 0));
  return g;
}
const bauKorken = () => gruppe(teil(new THREE.CylinderGeometry(0.0135, 0.0115, 0.034, 12), stoff(0xc09a68, 0.9)), teil(new THREE.SphereGeometry(0.0165, 12, 8), stoff(0xc09a68, 0.9), 0, 0.02, 0));
const bauSchaum = () => { const k = new THREE.SphereGeometry(0.024, 8, 6), m = stoff(0xf6f0dc, 0.35); return gruppe(...Array.from({ length: SCHAUM }, () => teil(k, m))); };
const bauRufwellen = () => gruppe(...[0, 1, 2].map(() => teil(new THREE.TorusGeometry(0.1, 0.006, 6, 28), stoff(0xffe2a0, 0.5, 0, { transparent: true, opacity: 0.75, emissive: 0xc88a30, emissiveIntensity: 0.5 }))));
const bauHandy = () => gruppe(teil(kasten(0.158, 0.078, 0.009), stoff(0x141518, 0.35, 0.4)), teil(kasten(0.148, 0.069, 0.001), stoff(0x6fa6d8, 0.2, 0, { emissive: 0x3a6a9c, emissiveIntensity: 0.6 }), 0, 0, 0.005), teil(kasten(0.028, 0.03, 0.004), stoff(0x24262b, 0.3, 0.6), 0.058, 0.018, -0.006), teil(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 14), stoff(0x0a1420, 0.1, 0.3), 0.058, 0.018, -0.009, PI / 2), teil(new THREE.SphereGeometry(0.03, 10, 8), stoff(0xffffff, 1, 0, { emissive: 0xffffff, emissiveIntensity: 4 }), 0.05, 0.018, -0.02));
function bauFlieger() {
  const weiss = stoff(0xeef0f2, 0.4, 0.1), rot = stoff(0xb8261e, 0.5), grau = stoff(0x5a6068, 0.5, 0.4);
  return gruppe(teil(new THREE.CapsuleGeometry(0.026, 0.27, 4, 14), weiss, 0, 0, 0, PI / 2), teil(kasten(0.36, 0.006, 0.052), weiss, 0, -0.008, 0.01), teil(kasten(0.13, 0.005, 0.034), weiss, 0, 0.006, 0.145), teil(kasten(0.006, 0.07, 0.045), rot, 0, 0.045, 0.145), ...[-1, 1].map((s) => teil(new THREE.CylinderGeometry(0.0135, 0.0115, 0.045, 12), grau, s * 0.085, -0.022, -0.012, PI / 2)));
}

// ---------- Emotes ----------
/** GIG: Die Arme legen die Buchstaben G, I und G, darüber erscheinen sie in Gold. */
function gig(p, t) {
  const u = takt(t, 5.2), g1 = fenster(u, 0.1, 1.15), i = fenster(u, 1.3, 2.35), g2 = fenster(u, 2.5, 3.55), g = Math.max(g1, g2), fin = fenster(u, 3.75, 4.75), huepf = Math.max(0, sin(PI * klemm((u - 3.75) / 0.45)));
  stand(p, t, { b: 0.17 - 0.1 * i, tief: 0.03 * g + 0.05 * fin * (1 - huepf), gewicht: 0.01 });
  p.hips.position.x += 0.07 * g; p.hips.position.y += 0.14 * huepf; p.torso.rotation.z = 0.14 * g; p.torso.rotation.x += 0.05 * fin;
  const x = p.hips.position.x, b = 0.17 - 0.1 * i + 0.06 * fin, h = 0.13 * huepf; bein(p, -1, -b - x, -0.03, h, -h * 3); bein(p, 1, b - x, 0.02, h, -h * 3);
  const mix = (ruhe, G, I, F) => weg(weg(weg(ruhe, G, g), I, i), F, fin), w = 0.03 * sin(t * 11) * fin;
  arm(p, 1, mix(HAENGT_R, [0.02, 0.86, -0.04], [0.075, 0.88, -0.02], [0.47 + w, 0.7, -0.12]), [1, 0.35 * g - 0.3, 0]);
  arm(p, -1, mix(HAENGT_L, [-0.03, 0.17, -0.27], [-0.075, 0.88, -0.02], [-0.47 + w, 0.7, -0.12]), [-1, -0.25, 0.1]);
  kopf(p, 0.06 + 0.12 * fin, 0, -0.12 * g);
  const B = requisite(p, wurzel(p), 'gig', bauGig), weg_ = 1 - ab(u, 4.75, 5.0); B.position.set(0, 2.17 + 0.05 * huepf, 0);
  [0.25, 1.45, 2.65].forEach((a, k) => { zeige(B.children[k], zack(u, a, a + 0.3) * weg_ * (1 + 0.14 * fin * Math.abs(sin(t * 6)))); });
}
/** Most Muscular: tief Luft holen, Arme weit auf, dann vorn zusammenziehen und alles anspannen. */
function mostMuscular(p, t) {
  const u = takt(t, 5.4), hol = fenster(u, 0.15, 0.95, 0.35), k = zack(u, 1.0, 1.5) * (1 - ab(u, 4.6, 5.2)), nach = fenster(u, 2.7, 3.0, 0.2), beb = 0.006 * sin(t * 47) * k * (0.5 + 0.5 * sin(t * 3) ** 2);
  stand(p, t, { b: 0.2 + 0.02 * k, tief: 0.02 + 0.055 * k - 0.03 * hol - 0.03 * nach, vorR: 0.04 + 0.03 * k, vorL: -0.04 - 0.1 * k, gewicht: 0.006 });
  p.torso.rotation.x += 0.12 * hol - 0.36 * k + 0.12 * nach; p.torso.rotation.y = 0.22 * k * sin((u - 1.3) * 1.5); p.torso.rotation.z += beb;
  for (const a of [p.armL, p.armR]) { a.position.y += 0.022 * k + 0.012 * hol; a.position.z -= 0.03 * k; }
  const auf = 0.05 * nach;
  arm(p, 1, weg(weg(HAENGT_R, [0.5, 0.56, -0.02], hol), [0.062 + auf + beb, 0.21 + auf, -0.335], k), [1, misch(-0.4, 0.5, k), 0.05]);
  arm(p, -1, weg(weg(HAENGT_L, [-0.5, 0.56, -0.02], hol), [-0.062 - auf + beb, 0.21 + auf, -0.335], k), [-1, misch(-0.4, 0.5, k), 0.05]);
  kopf(p, 0.1 * hol + 0.06 * k + beb * 3, -p.torso.rotation.y * 0.6, beb * 4);
}
/** Zufriedenheitsgarantie: Hand aufs Herz, fünf Sterne, dann ein kräftiger Händedruck. */
function garantie(p, t) {
  const u = takt(t, 6), herz = fenster(u, 0.15, 2.2, 0.4), druck = fenster(u, 2.45, 4.9, 0.35), ver = fenster(u, 0.9, 1.35, 0.35), sch = 0.045 * sin((u - 2.8) * 11) * fenster(u, 2.8, 4.0, 0.15);
  stand(p, t, { b: 0.12, vorR: 0.02 - 0.12 * druck, gewicht: 0.008 }); p.torso.rotation.x += -0.2 * ver - 0.1 * druck; p.torso.rotation.y = 0.12 * herz + 0.22 * druck;
  arm(p, 1, weg(weg(HAENGT_R, [-0.06, 0.31, -0.2], herz), [0.12, 0.2 + sch, -0.47], druck), [1, -0.7, 0.2]);
  arm(p, -1, weg(HAENGT_L, [-0.13, 0.03, 0.19], Math.max(herz, druck)), [-1, -0.2, 0.6]);
  kopf(p, 0.02 - 0.12 * ver + 0.05 * sin((u - 2.8) * 5.5) * druck, -0.1 * druck, 0.09 * herz * (1 - ver) + 0.07 * druck);
  const S = requisite(p, wurzel(p), 'sterne', bauSterne), aus = 1 - ab(u, 5.2, 5.6); S.position.set(0, 2.08, 0);
  S.children.forEach((s, i) => { zeige(s, zack(u, 2.9 + i * 0.22, 3.15 + i * 0.22) * aus); s.rotation.y = PI * (1 - ab(u, 2.9 + i * 0.22, 3.4 + i * 0.22)) + 0.25 * sin(t * 2 + i); });
}
/** Frittenpause: Pommes aus der Tüte, kauen, zufrieden zurücklehnen. */
function frittenpause(p, t) {
  const B = 2.1, U = takt(t, B * 3 + 1.8), n = Math.floor(U / B), u = n < 3 ? U - n * B : 0, satt = fenster(U, B * 3 - 0.1, B * 3 + 1.4, 0.35), greif = n < 3 ? fenster(u, 0.1, 0.5, 0.3) : 0, mund = n < 3 ? fenster(u, 0.75, 1.3, 0.3) : 0, kau = (n < 3 ? fenster(u, 1.15, 2.0, 0.15) : 0) * sin(t * 15);
  stand(p, t, { b: 0.15, gewicht: 0.025, vorL: -0.05 }); p.torso.rotation.x += 0.13 * satt - 0.07 * mund; p.hips.position.z -= 0.03 * satt;
  const T = [-0.09, 0.17 - 0.03 * satt, -0.33], M = [0.095, 0.5, -0.235], ruhe = [0.17, 0.12, -0.3];
  arm(p, -1, T, [-1, -0.8, 0.1]); arm(p, 1, weg(weg(weg(ruhe, [-0.03, 0.29, -0.35], greif), M, mund), [0.12, 0.09, -0.2], satt), [1, -0.7, 0.1]);
  kopf(p, -0.16 * greif * (1 - mund) + 0.022 * kau + 0.2 * satt, 0.1 * greif, 0.06 * satt + 0.02 * kau);
  const tuete = requisite(p, p.torso, 'pommes', bauPommes); tuete.position.set(T[0] + 0.045, T[1] + 0.05, T[2] - 0.035); tuete.rotation.set(-0.12, 0, -0.1);
  const eine = requisite(p, p.torso, 'pommes-eine', () => gruppe(teil(POMMES, stoff(0xe0ac3c, 0.6)))), H = weg([-0.045, 0.255, -0.365], [0.012, 0.558, -0.165], ab(u, 0.75, 1.05)); eine.position.set(...H); eine.rotation.set(1.1 * mund, 0, 0.5 * mund); if (n > 2 || u < 0.42 || u > 1.22) eine.visible = false;
}
/** Korkenknall: Flasche schütteln, knallen lassen, Fontäne, Flasche hoch. */
const FLA = new THREE.Vector3(), OBEN = new THREE.Vector3();
function korkenknall(p, t) {
  const KNALL = 2.0, u = takt(t, 6), s = fenster(u, 0.3, 1.45, 0.2), ziel = ab(u, 1.5, 1.85), hoch = fenster(u, 3.7, 5.2, 0.4), end = ab(u, 5.5, 6), rueck = u > KNALL ? Math.exp(-(u - KNALL) * 6) : 0, sch = sin(t * 26) * s;
  stand(p, t, { b: 0.18, tief: 0.03 * s + 0.03 * rueck, vorL: -0.08, gewicht: 0.01 }); p.torso.rotation.x += -0.08 * s + 0.12 * ziel * (1 - end) + 0.05 * rueck; p.torso.rotation.y = 0.1 * sin(t * 13) * s;
  const mitte = weg(weg([0.05, 0.2 + 0.07 * sch, -0.34], [0.02, 0.27 - 0.03 * rueck, -0.34], ziel * (1 - end)), [0.27, 0.74 + 0.03 * sin(t * 7), -0.1], hoch), neig = misch(misch(0.15 + 0.12 * sch, -0.42, ziel * (1 - end)), 0.05, hoch), kipp = -0.18 * hoch - 0.2 * ziel * (1 - hoch) * (1 - end);
  const F = requisite(p, p.torso, 'flasche', bauFlasche); F.position.set(...mitte); F.rotation.set(neig, 0, kipp); OBEN.set(0, 1, 0).applyEuler(F.rotation);
  // Rechte Hand am Bauch der Flasche, linke am Hals, zum Schluss jubelt sie mit
  const an = (y, x) => { FLA.set(...mitte).addScaledVector(OBEN, y); return [FLA.x + x, FLA.y, FLA.z + 0.015]; };
  arm(p, 1, an(-0.05, 0.052), [1, -0.6, 0.2]); arm(p, -1, weg(an(0.05, -0.045), [-0.42, 0.72, -0.08], hoch), [-1, -0.6, 0.2]);
  kopf(p, 0.1 * ziel * (1 - end) + 0.18 * hoch - 0.12 * s, -0.12 * s + 0.1 * rueck, 0.05 * sin(t * 13) * s);
  const spitze = [mitte[0] + OBEN.x * 0.19, mitte[1] + OBEN.y * 0.19, mitte[2] + OBEN.z * 0.19], d = u - KNALL;
  const K = requisite(p, p.torso, 'korken', bauKorken); if (d < 0) { K.position.set(...spitze); K.rotation.copy(F.rotation); } else { K.position.set(spitze[0] + OBEN.x * 5 * d, spitze[1] + 5 * d - 4.9 * d * d, spitze[2] + OBEN.z * 5 * d); K.rotation.set(d * 17, 0, d * 9); if (d > 1.0) K.visible = u > 5.9; }
  const S = requisite(p, p.torso, 'schaum', bauSchaum), L = 0.62; S.children.forEach((b, i) => {
    const z = d - i / SCHAUM * L, runde = Math.floor(z / L), a = z - runde * L, start = z - a, kraft = Math.exp(-start * 1.1), q = (n) => sin(i * n + runde * 2.7), an_ = z > 0 && start < 2.6; b.visible = an_; if (!an_) return;
    const v = 2.6 * kraft + 0.5; b.position.set(spitze[0] + (OBEN.x * v + 0.32 * q(7.1)) * a, spitze[1] + (OBEN.y * v + 0.2 * q(3.3)) * a - 4.9 * a * a, spitze[2] + (OBEN.z * v + 0.32 * q(5.7)) * a); b.scale.setScalar((0.55 + 0.4 * q(9.1) ** 2) * (1 - 0.6 * a / L));
  });
}
/** Jachtruf: tief einatmen, durch die Hände rufen, dann mit Hand am Ohr auf Antwort warten. */
function jachtruf(p, t) {
  const u = takt(t, 5.6), ein = fenster(u, 0.1, 0.75, 0.3), ruf = fenster(u, 0.85, 2.7, 0.2), horch = fenster(u, 3.1, 4.8, 0.35), z = 0.007 * sin(t * 38) * ruf, tr = fenster(u, 0.1, 2.75, 0.35);
  stand(p, t, { b: 0.15, vorR: 0.03 + 0.06 * ruf, vorL: -0.03 - 0.1 * ruf, tief: 0.02 * ruf, gewicht: 0.012 }); p.torso.rotation.x += 0.14 * ein - 0.17 * ruf - 0.1 * horch; p.torso.rotation.y = 0.35 * sin((u - 0.9) * 1.7) * ruf - 0.3 * horch; p.torso.rotation.z += z + 0.08 * horch;
  arm(p, 1, weg(weg(HAENGT_R, [0.09, 0.525, -0.2 + z], tr), [0.19, 0.6, 0.0], horch), [1, -0.5 + 0.6 * horch, -0.15]); arm(p, -1, weg(weg(HAENGT_L, [-0.09, 0.525, -0.2 - z], tr), HUEFTE_L, horch), weg([-1, -0.5, -0.15], RAUS_L, horch));
  p.palmR.rotation.x = 0.3 * tr; p.palmL.rotation.x = 0.3 * tr;
  kopf(p, 0.16 * ein + 0.06 * ruf + z * 3, -0.55 * horch, z * 2 - 0.12 * horch);
  const R = requisite(p, p.torso, 'rufwellen', bauRufwellen); R.position.set(0, 0.565, -0.24); R.children.forEach((r, i) => { const a = takt(u * 1.5 + i / 3, 1); r.position.z = -0.5 * a; r.position.y = 0.1 * a; zeige(r, ruf * (0.45 + 1.7 * a) * ab(1 - a, 0, 0.3)); });
}
/** Spotter: Flugzeug entdeckt, mit dem Handy mitziehen, zwei Fotos, Gruß an den Piloten. */
function spotter(p, t) {
  const u = takt(t, 6.4), zeig = fenster(u, 0.1, 0.8, 0.3), foto = fenster(u, 1.0, 4.0, 0.35), gruss = fenster(u, 4.4, 5.8, 0.3), flug = klemm((u - 0.1) / 4.6), blick = misch(0.7, -0.7, ab(u, 0.6, 4.3)) * Math.max(zeig, foto), hoch = Math.max(zeig, foto);
  stand(p, t, { b: 0.17, tief: 0.02 * foto, vorR: 0.05, vorL: -0.05, gewicht: 0.012 }); p.torso.rotation.x += 0.17 * hoch; p.torso.rotation.y = blick * -0.55; p.torso.rotation.z = 0;
  const hy = 0.665;
  arm(p, 1, weg(weg(weg(HAENGT_R, [0.27, 0.8, -0.3], zeig), [0.105, hy - 0.012, -0.33], foto), weg([0.165, 0.605, -0.15], [0.3, 0.68, -0.3], ab(u, 5.1, 5.35)), gruss), [1, -0.8 + 0.5 * gruss, 0.1]);
  const L = weg(weg(HAENGT_L, [-0.105, hy - 0.012, -0.33], foto), [-0.2, 0.03, -0.25], gruss); arm(p, -1, L, [-1, -0.8, 0.1]);
  kopf(p, 0.28 * hoch - 0.02 * gruss, blick * -0.35, 0.1 * gruss);
  const H = requisite(p, p.torso, 'handy', bauHandy), da = ab(u, 0.95, 1.2) * (1 - ab(u, 5.7, 5.9)); H.position.set(L[0] + misch(0.03, 0.105, foto), L[1] + misch(0.02, 0.012, foto), L[2] - misch(0.05, 0.03, foto)); H.rotation.set(misch(-0.9, 0.32, foto), 0, 1.4 * (1 - foto)); // liegt in der linken Hand zeige(H, da);
  const blitz = [2.1, 3.3].some((a) => u > a && u < a + 0.09); H.children[4].visible = blitz;
  const F = requisite(p, wurzel(p), 'flieger', bauFlieger); F.position.set(misch(-1.1, 1.1, flug), 2.2 + 0.03 * sin(t * 2), -0.55); F.rotation.set(0, -PI / 2, 0.12 + 0.06 * sin(t * 1.7)); zeige(F, ab(flug, 0, 0.08) * (1 - ab(flug, 0.92, 1)));
}

export { requisite, wurzel, zeige, teil, gruppe, stoff, takt, fenster }; // auch für emotes-meme.js

export const EMOTES = [
  { id: 'frittenpause', name: 'Frittenpause', rarity: 'uncommon', desc: 'Der Gegner kann warten. Die Pommes werden kalt.', pose: frittenpause },
  { id: 'zufriedenheitsgarantie', name: 'Volle Zufriedenheit', rarity: 'uncommon', desc: 'Hand aufs Herz, fünf Sterne, kräftiger Händedruck.', pose: garantie },
  { id: 'jachtruf', name: 'Jachtruf', rarity: 'rare', desc: 'Man hört ihn bis zum Nachbarhafen, im übernächsten auch noch.', pose: jachtruf },
  { id: 'most-muscular', name: 'Most Muscular', rarity: 'epic', desc: 'Alles anspannen, was da ist. Und danach den Rest.', pose: mostMuscular },
  { id: 'korkenknall', name: 'Korkenknall', rarity: 'epic', desc: 'Schütteln, knallen, alle nass. So feiert man am Steg.', pose: korkenknall },
  { id: 'spotter', name: 'Spotter', rarity: 'epic', desc: 'Handy hoch, mitziehen, Doppelfoto. Zum Schluss ein Gruß ans Cockpit.', pose: spotter },
  { id: 'gig', name: 'GIG', rarity: 'legendary', desc: 'G, I, G. Wer es kennt, macht mit.', pose: gig },
];
