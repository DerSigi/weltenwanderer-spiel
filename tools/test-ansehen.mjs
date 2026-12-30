// Ansehen: jede Waffe und jedes Messer hat eine eigene, sauber endende Bewegung; Abbruch durch Schießen, Zielen, Nachladen, Hieb und Wechsel, im Sprint läuft sie weiter. Start: node tools/test-ansehen.mjs
import assert from 'node:assert/strict'; import * as THREE from 'three';
import { WAFFEN, Ansehen, ansehenTeilchen, ansehenTon } from '../src/game/ansehen.js'; import { WEAPON_IDS, waffenDef } from '../src/game/weapons.js'; import { MESSER } from '../src/weapons/messer.js'; import { pegel, pegelFuer } from '../src/weapons/flasche.js'; import { createEgoWaffe } from '../src/game/egoWaffe.js';
const ids = [...WEAPON_IDS, ...MESSER.map(m => 'messer:' + m.id)], U = 2 * Math.PI, voll = (w) => Math.abs(w / U - Math.round(w / U)) < 1e-9;
assert.deepEqual(Object.keys(WAFFEN).sort(), [...ids].sort(), 'genau ein Eintrag je Waffe und Messer');
assert.equal(new Set(Object.values(WAFFEN).map(w => JSON.stringify([w.lage, w.frei, w.teile]))).size, ids.length, 'keine zwei gleich');

// Spuren: Zeiten steigen und bleiben in der Dauer, Anfang und Ende sind die Ruhelage (ganze Drehungen zählen als Ruhe)
for (const [id, w] of Object.entries(WAFFEN)) {
  const spuren = { lage: w.lage, frei: w.frei, auf: w.auf, aufL: w.aufL, finger: w.finger, lauf: w.licht?.lauf, glut: w.licht?.glut, ...Object.fromEntries(Object.entries(w.teile || {}).map(([n, s]) => ['teil ' + n, s])) };
  for (const [n, s] of Object.entries(spuren)) { if (!s) continue; for (let i = 0; i < s.length; i++) { assert.ok(s[i].every(Number.isFinite) && s[i].length === s[0].length, `${id} ${n}`); assert.ok(i ? s[i][0] > s[i - 1][0] : s[i][0] >= 0, `${id} ${n}: Zeiten`); } assert.ok(s.at(-1)[0] <= w.d + 1e-9, `${id} ${n}: zu lang`); }
  assert.ok(w.lage[0].slice(1).every(v => !v) && w.lage.at(-1).slice(1).every(v => !v) && w.lage.at(-1)[0] === w.d, id + ': Lage');
  if (w.frei) { const e = w.frei.at(-1); assert.ok(w.frei[0].slice(1).every(v => !v) && e.slice(1, 4).every(voll) && e.slice(4).every(v => !v), id + ': frei'); assert.ok(w.um, id + ': Drehpunkt'); }
  if (w.auf) assert.equal(w.auf.at(-1)[1], 0, id + ': Hand zu'); for (const [n, s] of Object.entries(w.teile || {})) assert.ok(n === 'dreh' ? voll(s.at(-1)[1]) : s.at(-1)[1] === 0, `${id}: ${n}`);
  if (w.links && !id.startsWith('messer')) assert.equal(w.links.at(-1)[2], 'vorn', id); if (w.rechts) assert.equal(w.rechts.at(-1)[2], 'griff', id);
}
// Je seltener das Messer, desto länger und reicher
const RANG = ['common', 'uncommon', 'rare', 'epic', 'legendary'], reich = (m) => { const w = WAFFEN['messer:' + m.id]; return w.d + (w.frei ? 1 : 0) + (w.licht ? 1 : 0) + (w.teilchen ? 1 : 0); }, mittel = RANG.map(r => { const l = MESSER.filter(m => m.rarity === r); return l.reduce((s, m) => s + reich(m), 0) / l.length; });
for (let i = 1; i < 5; i++) assert.ok(mittel[i] > mittel[i - 1], 'Seltenheit ' + RANG[i]); for (const m of MESSER) if (m.rarity === 'legendary') { const w = WAFFEN['messer:' + m.id]; assert.ok(w.frei && w.licht && w.teilchen, m.id); }

// Durchlauf in der Ich-Ansicht: keine Sprünge, keine ungültigen Zahlen, am Ende alles in Ruhe
const camera = new THREE.PerspectiveCamera(); let teile = 0; const partikel = { setze(...a) { teile++; assert.ok(a.every(Number.isFinite)); } }, toene = [], sound = { click: (...a) => toene.push(a), beep: (...a) => toene.push(a), reloadStep: (a) => { assert.ok(['out', 'in', 'rack', 'slide', 'open', 'close', 'shell', 'brass', 'charge'].includes(a), 'Klang ' + a); toene.push(a); }, messer() {} };
const ego = createEgoWaffe({ camera, sound, partikel: () => partikel }), z = {}, lauf = (n, o = {}) => { for (let i = 0; i < n; i++) ego.update(1 / 60, Object.assign(z, { zielen: 0, sprint: 0, tempo: 0, laden: null, yaw: 0, pitch: 0 }, o)); };
const stand = () /* ohne Trommel: die steht nach einem Schuss eine Kammer weiter */ => { camera.updateMatrixWorld(true); const l = []; for (const o of [ego.waffe, ...['klinge', 'schenkel', 'magazin', 'schlitten', 'verschluss', 'laeufe'].map(n => ego.waffe.getObjectByName(n))]) if (o) l.push(...o.matrixWorld.elements); for (const h of [ego.haende.rechts]) l.push(...h.gruppe.position.toArray()); return l; }, weit = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
for (const id of ids) {
  ego.setWaffe(id, waffenDef(id), 30); lauf(120); const ruhe = stand(), w = WAFFEN[id]; teile = 0; toene.length = 0; assert.equal(ego.ansehen(), true, id); assert.equal(ego.ansehen(), false, 'läuft schon'); let vor = ego.waffe.getWorldPosition(new THREE.Vector3()), groesste = 0;
  for (let t = 0; t < w.d + 0.05; t += 1 / 60) { lauf(1); const s = stand(); assert.ok(s.every(Number.isFinite), id); groesste = Math.max(groesste, weit(s, ruhe)); const p = ego.waffe.getWorldPosition(new THREE.Vector3()); assert.ok(p.distanceTo(vor) < 0.09, `${id}: springt bei ${t.toFixed(2)} s um ${p.distanceTo(vor).toFixed(3)}`); vor = p; }
  assert.equal(ego.siehtAn, false, id); lauf(60); assert.ok(weit(stand(), ruhe) < 0.03, `${id}: endet nicht in Ruhe`); assert.ok(groesste > 0.2, id + ': bewegt sich kaum'); if (w.teilchen) assert.ok(teile > 3, id + ': Teilchen'); if (w.ton) assert.ok(toene.length, id + ': Ton');
}
// Abbruch mitten in der Bewegung
for (const id of ['donnerhahn', 'sternbrecher', 'doppelzorn', 'messer:kralle-purpurnebel', 'messer:falter-zuckerwatte', 'messer:dolch-tiefsee', 'messer:dolch-spinnenkeller']) for (const [name, tun, o] of [['Zielen', () => {}, { zielen: 1 }], ['Angriff', () => (id.startsWith('messer') ? ego.hieb('hieb') : ego.schuss()), {}], ['Nachladen', () => { if (!id.startsWith('messer')) ego.nachladen(waffenDef(id), 3); }, { laden: 0.1 }], ['Wechsel', () => ego.setWaffe('grenzer', waffenDef('grenzer'), 30), {}]]) {
  ego.setWaffe(id, waffenDef(id), 30); lauf(120); const ruhe = stand(); ego.ansehen(); lauf(130); assert.ok(ego.siehtAn); tun(); lauf(name === 'Wechsel' ? 30 : 20, o); assert.equal(ego.siehtAn, false, `${id}: ${name} bricht nicht ab`);
  if (name === 'Wechsel') { ego.setWaffe(id, waffenDef(id), 30); } lauf(150); assert.ok(weit(stand(), ruhe) < 0.03, `${id}: nach ${name} nicht in Ruhe`);
}
// Im Sprint: läuft bis zum Ende durch, die Waffe kommt so weit ins Bild wie im Stehen und geht danach in die Sprinthaltung zurück
for (const id of ids) {
  const S = { sprint: 1, tempo: 7.7 }, bild = (o) => { ego.setWaffe(null); lauf(40); ego.setWaffe(id, waffenDef(id), 30); lauf(150, o); const ruhe = stand(); assert.equal(ego.ansehen(), true, id + ': startet nicht'); lauf(Math.round(WAFFEN[id].d * 30), o); assert.ok(ego.siehtAn, id + ': bricht ab'); return [ruhe, stand()]; };
  const [, a] = bild({}); lauf(400); const [ruhe, b] = bild(S); assert.ok(weit(a, b) < 0.2, `${id}: im Sprint anders zu sehen`); lauf(Math.round(WAFFEN[id].d * 30) + 90, S); assert.equal(ego.siehtAn, false, id); assert.ok(weit(stand(), ruhe) < 0.03, id + ': nicht zurück in der Sprinthaltung');
  lauf(60, S); ego.ansehen(); lauf(20, S); lauf(20); assert.ok(ego.siehtAn, id + ': Anhalten bricht ab'); lauf(400);
}
// Wodkaflasche: wird beim Ansehen leer, danach kommt eine volle; bei Abbruch bleibt der Rest, nach einem Wechsel ist sie wieder voll. Der Inhalt behält in jeder Lage sein Volumen
{ const id = 'messer:wodkaflasche', stand = () => pegel(ego.waffe.getObjectByName('wodka').material).hoehe.value, kappe = () => ego.waffe.getObjectByName('kappe').visible; ego.setWaffe(id, waffenDef(id), 30); lauf(120); const voll = stand(); assert.ok(voll > 0.5 && kappe());
  ego.ansehen(); let min = 9, offen = 0; for (let t = 0; t < WAFFEN[id].d + 0.05; t += 1 / 60) { lauf(1); min = Math.min(min, stand()); if (!kappe()) offen += 1 / 60; } assert.ok(min < -1, 'nicht leer getrunken'); assert.ok(offen > 3, 'Kappe bleibt drauf'); lauf(120); assert.ok(Math.abs(stand() - voll) < 0.02 && kappe(), 'keine neue Flasche');
  ego.ansehen(); lauf(60 * 4.6); ego.hieb('hieb'); lauf(200); assert.ok(kappe() && stand() < voll - 0.2 && stand() > -1, 'Rest nach Abbruch'); ego.setWaffe('grenzer', waffenDef('grenzer'), 30); lauf(60); ego.setWaffe(id, waffenDef(id), 30); lauf(150); assert.ok(Math.abs(stand() - voll) < 0.02, 'nach dem Wechsel nicht voll');
  for (const o of [[0, 1, 0], [0, 0, 1], [0, 0, -1], [0, 0.6, -0.8]]) { let vor = -1.3; for (const s of [0, 0.1, 0.3, 0.5, 0.8, 1]) { const h = pegelFuer(s, new THREE.Vector3(...o)); assert.ok(h > vor && h <= 1.05, `Pegel ${o} ${s}: ${h}`); vor = h; } } }
for (const w of Object.values(WAFFEN)) for (const [, , , art] of w.teilchen || []) { teile = 0; ansehenTeilchen(partikel, art, { x: 0, y: 0, z: 0 }); assert.equal(teile, 1, 'Teilchen ' + art); }
assert.equal(new Ansehen().an, false); ansehenTon(null, 'fang'); console.log(`test-ansehen ok: ${WEAPON_IDS.length} Waffen, ${MESSER.length} Messer`); process.exit(0);
