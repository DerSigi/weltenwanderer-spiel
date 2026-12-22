// Messer: immer dabei, Schaden, Treffer von hinten, Reichweite auf dem Server, Nachricht an die anderen, Modelle. Start: node tools/test-messer.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GameServer } from '../src/net/gamelogic.js';
import { HIEBE, vonHinten, createNahkampf } from '../src/game/nahkampf.js';
import { MESSER, messerModell } from '../src/weapons/messer.js';
import { MESSER_IDS, cleanMesser, cleanKauf } from '../src/net/skinIds.js';
import { WEAPON_IDS, waffenDef, weaponModel } from '../src/game/weapons.js';

// Liste, Server-IDs, Modelle
assert.deepEqual(MESSER.map(m => m.id).sort(), [...MESSER_IDS].sort()); assert.equal(cleanMesser('gibtsnicht'), 'feldmesser'); assert.equal(cleanKauf(['messer:dolch-tiefsee']).length, 1);
assert.ok(!WEAPON_IDS.some(w => w.startsWith('messer')), 'Messer darf nicht als Beute erscheinen'); assert.ok(waffenDef('messer:dolch-tiefsee').nah); assert.equal(waffenDef('quatsch'), undefined);
for (const m of MESSER) {
  const g = weaponModel('messer:' + m.id), b = new THREE.Box3().setFromObject(g); let n = 0; assert.ok(g.userData.nah && g.getObjectByName('klinge'), m.id);
  g.traverse(o => { if (!o.isMesh) return; n += o.geometry.index.count / 3; for (const a of ['position', 'normal']) assert.ok(o.geometry.attributes[a].array.every(Number.isFinite), `${m.id}: ${a}`); });
  assert.ok(n < 10000, `${m.id}: ${n} Dreiecke`); assert.ok(b.max.y > 0.08 && b.max.y < 0.2 && b.min.y < -0.08, m.id);
}

// Von hinten: Opfer blickt nach -Z (yaw 0), Angreifer steht bei +Z dahinter
assert.equal(vonHinten(0, 2, 0, 0, 0), true); assert.equal(vonHinten(0, -2, 0, 0, 0), false); assert.equal(vonHinten(2, 0, 0, 0, 0), false);

// Ablauf eines Angriffs: ein Treffer je Hieb, Stich hat Vorrang, ohne Messer in der Hand passiert nichts
const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 1.6, 2); camera.updateMatrixWorld();
const gegner = { cur: new THREE.Vector3(0, 0, 0.5), yaw: Math.PI }, treffer = [], raus = [], stumm = { messer() {} }; let nah = true;
const kampf = createNahkampf({ me: { pos: new THREE.Vector3(0, 0, 2) }, camera, col: { raycast: () => null }, darf: () => true, strahl: (o, d, w) => nah && w > 1.5 ? { t: 1.5, r: gegner } : null, fahrzeuge: { strahl: () => null }, ego: { hieb() {}, ansehen() {} }, sound: stumm, senden: m => raus.push(m), getroffen: (r, dmg) => treffer.push(dmg), wand() {}, funken() {}, treffer() {} });
const lauf = (s, ...a) => { for (let i = 0; i < s * 60; i++) kampf.schritt(1 / 60, ...a); };
lauf(1, false, true, true); assert.equal(raus.length, 0);
lauf(0.45, true, true, false); assert.deepEqual(treffer, [HIEBE.hieb.dmg]); lauf(1, true, false, false); assert.equal(treffer.length, 1);
gegner.yaw = 0; lauf(0.5, true, true, true); assert.equal(treffer.at(-1), HIEBE.stich.ruecken); assert.equal(raus.at(-1).h, 1); lauf(1.5, true, false, false);
nah = false; lauf(0.4, true, true, false); assert.equal(treffer.length, 2, 'zu weit weg');

// Server: Reichweite, Höchstschaden, Weitergabe
const g = new GameServer(null), post = [], conn = (l) => ({ send: (m) => l?.push(m) }), ca = conn(), cb = conn(post);
const A = g.join(ca, 'A'), B = g.join(cb, 'B'), a = A?.id ? A : ca.player, b = B?.id ? B : cb.player;
Object.assign(a, { team: 1, inMatch: true, alive: true, state: { p: [0, 0, 0] } }); Object.assign(b, { team: 2, inMatch: true, alive: true, hp: 100, shield: 100, state: { p: [0, 0, 30] } }); g.phase = 'match';
g.handle(ca, { t: 'hit', target: b.id, dmg: 40, w: 'messer' }); assert.equal(b.hp + b.shield, 200, 'kein Messertreffer über 30 m');
b.state.p = [0, 0, 1.6]; g.handle(ca, { t: 'hit', target: b.id, dmg: 40, w: 'messer' }); assert.equal(b.hp + b.shield, 160);
g.handle(ca, { t: 'shot', w: 'messer', h: 1, a: [0, 1, 0], b: [0, 1, 1] }); const s = post.map(m => typeof m === 'string' ? JSON.parse(m) : m).find(m => m.t === 'shot'); assert.equal(s?.h, 1);
for (const art of ['hieb', 'stich']) { // von hinten reicht ein Treffer, auch gegen volles Leben und vollen Schild
  Object.assign(b, { alive: true, down: null, hp: 100, shield: 100 }); g.phase = 'match'; g.handle(ca, { t: 'hit', target: b.id, dmg: HIEBE[art].ruecken, w: 'messer' });
  assert.equal(b.alive && !b.down, false, `${art} in den Rücken schaltet aus`);
}
console.log(`test-messer ok: ${MESSER.length} Messer`); process.exit(0);
